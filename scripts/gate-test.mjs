import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pbkdf2Sync,randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const tmp=join(mkdtempSync(join(tmpdir(),'archive-gate-')),'demo');
const runner=fileURLToPath(new URL('./archive.mjs',import.meta.url));
const run=(...args)=>execFileSync(process.execPath,[runner,...args],{stdio:'pipe'});
run('init',tmp,'--demo');run('build',tmp);
process.chdir(tmp);
const read=f=>readFileSync(f,'utf8');
const {id,files}=JSON.parse(read('.private/release.json'));
const dest='releases/'+id+'/';
const server=new URL('../assets/server/package.json',import.meta.url);
const blobURL=pathToFileURL(createRequire(server).resolve('@vercel/blob')).href;
const {BlobPreconditionFailedError}=await import(blobURL);
process.env.ARCHIVE_SERVER_KEY=read('.private/server-key.txt').trim();
const source=read(dest+'api/unlock.js');
const mod=await import('data:text/javascript;base64,'+Buffer.from(source.replace("'@vercel/blob'","'"+blobURL+"'")).toString('base64'));
const js=read(dest+files[1]);
const payload=read('family-archive.html').match(/const raw=bytes\("([^"]+)"\)/)[1];
const salt=Buffer.from(js.match(/salt:bytes\('([^']+)'\)/)[1],'base64');
const ok=pbkdf2Sync(read('.private/password.txt').trim(),salt,600000,32,'sha256').toString('hex');
const wrong=randomBytes(32).toString('hex');
const rows=new Map();
const db={
 async read(k){return rows.get(k)||{attempts:[]}},
 async write(k,attempts,etag){
  if(rows.get(k)?.etag!==etag)throw new BlobPreconditionFailedError();
  rows.set(k,{attempts,etag:randomBytes(6).toString('hex')})
 }
};
const login=mod.handler(db);
async function attempt(proof,ip='192.0.2.1',method='POST',origin='https://example.test'){
 const headers={host:'example.test',origin,'x-real-ip':ip,'content-type':'application/json'};
 const res={setHeader(k,v){this[k]=v},end(data){this.data=data}};
 await login({headers,method,body:{proof}},res);
 if(res.statusCode!==200)assert(!res.data);
 else assert(res.data===payload);
 return res;
}
const check=async (expected,...args)=>assert.equal((await attempt(...args)).statusCode,expected);
await check(405,ok,undefined,'GET');
await check(403,ok,undefined,undefined,'https://other.test');
await check(400,'');
await check(503,ok,'');
for(let i=0;i<6;i++)await check(200,ok);
for(let i=0;i<5;i++)await check(401,wrong);
const blocked=await attempt(ok);
assert(blocked.statusCode===429 && Number(blocked['Retry-After'])>290);
await check(200,ok,'192.0.2.2');
const clock=Date.now;Date.now=()=>clock()+301000;
await check(200,ok);
Date.now=clock;
const group=await Promise.all(Array.from({length:6},()=>attempt(wrong,'2001:db8::1')));
assert.equal(group.filter(r=>r.statusCode===401).length,5);
assert.equal(group.filter(r=>r.statusCode===429).length,1);
console.log('Release equality, GET, cross-origin, malformed, no IP, successful refunds, limit, expiry, concurrent reservations and address isolation passed.');
