import {mkdirSync,writeFileSync,readFileSync,copyFileSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve,relative,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {randomBytes,pbkdf2Sync,createHash,createHmac,createCipheriv,createDecipheriv} from 'node:crypto';
import assert from 'node:assert/strict';
import {blank,validate} from './model.mjs';

const [command,folder,arg]=process.argv.slice(2);
const root=fileURLToPath(new URL('../',import.meta.url));
const asset=file=>join(root,'assets',file);
const read=file=>readFileSync(file,'utf8');
const get=name=>read(asset(name)).replaceAll('\r\n','\n');
const json=object=>JSON.stringify(object,null,2)+'\n';
const sha=s=>createHash('sha256').update(s).digest('base64');
const die=s=>{throw Error(s)};
const dir=resolve(folder||'.');
const priv=join(dir,'.private');
const local=name=>join(priv,name);
const write=(file,data)=>writeFileSync(file,data,{mode:0o600});
const kdf=(s,salt)=>pbkdf2Sync(s,salt,600000,32,'sha256');
const keyFor=(secret,proof)=>createHmac('sha256',secret).update('archive:'+proof).digest();
const b64=b=>Buffer.from(b,'base64');
const names=id=>['public/index.html','public/unlock-'+id+'.js','public/tree.svg','api/unlock.js','package.json','package-lock.json','vercel.json'];
function seal(key,bytes){
 const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);
 return Buffer.concat([nonce,cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);
}
function open(key,bytes){
 const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
 decipher.setAuthTag(bytes.subarray(-16));
 return Buffer.concat([decipher.update(bytes.subarray(12,-16)),decipher.final()]);
}
function init(){
 if(arg&&arg!=='--demo')die('Only --demo is supported at initialization');
 if(existsSync(dir))die('Choose a new project directory. Existing files were left alone.');
 mkdirSync(dir,{recursive:true,mode:0o700});
 write(join(dir,'.gitignore'),'*\n');
 mkdirSync(local('media'),{recursive:true,mode:0o700});
 write(local('password.txt'),randomBytes(20).toString('base64url')+'\n');
 write(local('server-key.txt'),randomBytes(32).toString('hex')+'\n');
 if(arg==='--demo'){
  copyFileSync(asset('demo.json'),local('archive.json'));
  copyFileSync(asset('oak.webp'),local('media/oak.webp'));
 }else write(local('archive.json'),json(blank));
 console.log('Created '+dir+'. Edit .private/archive.json. Password saved in .private/password.txt.');
}
function packageFor(data){
 const code='(()=>{\nconst data=JSON.parse('+JSON.stringify(JSON.stringify(data))+');\n'+get('site.js').replace('COASTLINE_DATA',()=>get('land.txt').trim())+'\n})();';
 return {body:get('body.html'),css:get('site.css'),code};
}
function release(bundle,password,secret){
 const salt=randomBytes(16),loginSalt=randomBytes(16);
 const raw=Buffer.concat([salt,seal(kdf(password,salt),gzipSync(JSON.stringify(bundle)))]);
 const blob=raw.toString('base64');
 const id=createHash('sha256').update(raw).digest('hex').slice(0,16);
 const proof=kdf(password,loginSalt).toString('hex');
 const boxed=seal(keyFor(secret,proof),raw).toString('base64');
 const gate=get('gate/index.html').replace('OAK_IMAGE','data:image/webp;base64,'+readFileSync(asset('oak.webp')).toString('base64')).replace('APPHASH',sha(bundle.code)).replace('unlock.js','unlock-'+id+'.js');
 const script=get('gate/unlock.js').replace('LOGIN_SALT',loginSalt.toString('base64'));
 const icon=get('tree.svg');
 const files=[gate,script,icon,get('server/unlock.js').replace('SEALED_BYTES',boxed),get('server/package.json'),get('server/package-lock.json'),get('server/vercel.json')];
 const dest=join(dir,'releases',id);
 mkdirSync(join(dest,'api'),{recursive:true});
 mkdirSync(join(dest,'public'));
 files.forEach((contents,i)=>{
  if([password,proof,secret.toString('hex'),blob].some(s=>contents.includes(s)))die('Unexpected private value in release');
  write(join(dest,names(id)[i]),contents);
 });
 const image='data:image/svg+xml;base64,'+Buffer.from(icon).toString('base64');
 const js=script.replace(/   \/\/ Online gate begins[\s\S]+?\/\/ Online gate ends\./,()=> '   const raw=bytes("'+blob+'");')
  .replace('innerHTML=bundle.body;', 'innerHTML=bundle.body.replaceAll("/tree.svg","'+image+'");');
 assert(!js.includes('fetch(')&&js.includes(blob)&&!js.includes('</script>'));
 const html=gate.replaceAll('/tree.svg',image).replace("script-src 'self'", "script-src 'sha256-"+sha(js)+"'").replace("connect-src 'self'", "connect-src 'none'").replace(/<script src="[^"]+" defer><\/script>/,'').replace('</body>',()=>'<script>'+js+'</script></body>');
 assert(html.includes(blob)&&!html.includes('src="/')&&!html.includes(password));
 write(join(dir,'family-archive.html'),html);
 write(local('release.json'),json({id,files:names(id),hashes:files.map(sha)}));
 if(blob.length>4400000)console.warn('Large archive. Reduce media before deploying to Vercel. The offline copy is usable.');
 console.log('Offline copy at '+join(dir,'family-archive.html')+'\nServer release only at '+dest);
}
async function verify(bundle,password,secret,origin){
 const {id,hashes}=JSON.parse(read(local('release.json')));
 assert(/^[a-f0-9]{16}$/.test(id));
 const dest=join(dir,'releases',id);
 const files=names(id),entries=readdirSync(dest,{recursive:true});
 assert(entries.length===9&&entries.every(f=>!lstatSync(join(dest,f)).isSymbolicLink()),'Unexpected files in release');
 const contents=files.map(f=>read(join(dest,f)));
 assert(contents.every((s,i)=>sha(s)===hashes[i]),'Release changed after build');
 const [gate,script,,api]=contents;
 const loginSalt=b64(script.match(/salt:bytes\('([^']+)'\)/)[1]);
 const sealed=b64(api.match(/Buffer.from\('([^']+)','base64'\)/)[1]);
 const proof=kdf(password,loginSalt).toString('hex');
 assert.throws(()=>open(keyFor(secret,'invalid'),sealed));
 const raw=open(keyFor(secret,proof),sealed);
 const actual=JSON.parse(gunzipSync(open(kdf(password,raw.subarray(0,16)),raw.subarray(16))));
 const offline=read(join(dir,'family-archive.html'));
 assert(JSON.stringify(actual)===JSON.stringify(bundle),'Rebuild after changes');
 assert(gate.includes(sha(actual.code))&&offline.includes(raw.toString('base64'))&&offline.includes(sha(actual.code)));
 if(origin){
  const u=new URL(origin);
  assert(origin===u.origin&&u.protocol==='https:','Use the authorized HTTPS origin with no path or trailing slash');
  for(let i=0;i<3;i++){
   const r=await fetch(origin+files[i].slice(6).replace('/index.html','/'),{redirect:'error'});
   assert(r.ok&&sha(await r.text())===hashes[i],'Live site differs from this release');
  }
  const login=p=>fetch(origin+'/api/unlock',{method:'POST',redirect:'error',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({proof:p})});
  const bad=await login(randomBytes(32).toString('hex'));
  assert(bad.status===401&&!(await bad.text()),'Expected a rejection. Stop and check configuration or rate limits.');
  const good=await login(proof);
  assert(good.ok&&good.headers.get('cache-control')?.includes('no-store')&&await good.text()===raw.toString('base64'),'Live unlock verification failed');
  console.log('Online release and login verified.');
 }
 console.log('Verified seven release files, encryption, offline payload and current project data.');
}
async function main(){
 if(!folder||!['init','check','build','verify'].includes(command))die('Use node archive.mjs init|check|build|verify PROJECT [--demo or HTTPS-origin]');
 const rel=relative(root,dir);
 if(!rel||!(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)))die('Keep the private project outside the installed skill.');
 if(command==='init')return init();
 if(arg&&command!=='verify')die('Unexpected extra argument');
 const data=validate(JSON.parse(read(local('archive.json'))),local('media'));
 console.log(data.people.length+' profiles, '+data.stories.length+' stories, '+data.sources.length+' sources.');
 if(command==='check')return;
 const password=read(local('password.txt')).trim(),key=read(local('server-key.txt')).trim();
 if(password.length<20||!/^[a-f0-9]{64}$/.test(key))die('Use a long random password and a 32-byte hexadecimal server key');
 const bundle=packageFor(data),secret=Buffer.from(key,'hex');
 if(command==='build')release(bundle,password,secret);
 await verify(bundle,password,secret,arg);
}
main().catch(e=>{console.error(e instanceof SyntaxError?'Invalid JSON. Check your project file.':e.message);process.exitCode=1});
