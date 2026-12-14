(()=>{
 const el=id=>document.getElementById(id);
 const pass=el('pass'), submit=el('submit'), msg=el('message'),toggle=el('toggle');
 toggle.onclick=()=>{
  pass.type=pass.type==='password'?'text':'password';
  toggle.textContent=pass.type==='password'?'Show':'Hide';
 };
 const bytes=text=>Uint8Array.from(atob(text),v=>v.charCodeAt(0));
 el('unlock').onsubmit=async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;msg.textContent='';submit.textContent='Unlocking…';
  let bundle;
  try {
   const subtle=crypto.subtle;
   const password=await subtle.importKey('raw',new TextEncoder().encode(pass.value.trim()),'PBKDF2',false,['deriveKey','deriveBits']);
   // Online gate begins. This salt is independent of the archive encryption salt.
   const material=await subtle.deriveBits({name:'PBKDF2',salt:bytes('LOGIN_SALT'),iterations:600000,hash:'SHA-256'},password,256);
   const proof=Array.from(new Uint8Array(material),v=>v.toString(16).padStart(2,'0')).join('');
   const r=await fetch('/api/unlock',{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({proof})});
   if(r.status===429){
    const seconds=Math.max(1,Number(r.headers.get('Retry-After'))||300);
    msg.textContent='Too many attempts. Try again in '+Math.ceil(seconds/60)+' min.';
    submit.disabled=false;submit.textContent='Unlock archive';pass.value='';return;
   }
   if(r.status===401)throw new DOMException('Invalid password','OperationError');
   if(!r.ok)throw Error('Archive unavailable');
   const raw=bytes(await r.text());
   // Online gate ends.
   const key=await subtle.deriveKey({name:'PBKDF2',salt:raw.slice(0,16),iterations:600000,hash:'SHA-256'},password,{name:'AES-GCM',length:256},false,['decrypt']);
   const plain=await subtle.decrypt({name:'AES-GCM',iv:raw.slice(16,28)},key,raw.slice(28));
   if(typeof DecompressionStream==='undefined'){
    msg.textContent='Open this archive in an up-to-date version of Safari, Chrome or Firefox.';
    submit.disabled=false;submit.textContent='Unlock archive';pass.value='';return;
   }
   const stream=new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'));
   bundle=await new Response(stream).json();
  }catch(err){
   msg.textContent=err.name==='OperationError'?'That password didn’t unlock the archive. Try again.':'Could not open the archive. Check your connection and reload.';
   pass.select();submit.disabled=false;submit.textContent='Unlock archive';return;
  }
  pass.value='';
  const style=el('gateCSS');style.textContent=bundle.css;
  document.body.innerHTML=bundle.body;
  const app=document.createElement('script');app.textContent=bundle.code;
  document.body.appendChild(app);app.remove();
  const lock=()=>{document.body.replaceChildren();location.reload()};
  el('lock').hidden=false;el('lock').onclick=lock;
  window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
  let timer;
  const delay=()=>{clearTimeout(timer);timer=setTimeout(lock,30*60*1000)};
  for(const event of ['pointerdown','keydown','scroll','wheel'])window.addEventListener(event,delay,{passive:true});
  delay()
 };
})();
