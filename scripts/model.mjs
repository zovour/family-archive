import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {join} from 'node:path';

export const blank = {
 title:'Our Family Archive',subtitle:'',root:'',people:[],sources:[],ties:[],stories:[],
 media:[],journeys:[],context:[],questions:[]
};
export function validate(data,mediaDir){
 const must=(ok,why)=>assert(ok,why);
 const text=s=>typeof s==='string'&&s.trim().length;
 const ids={};
 const year=y=>Number.isInteger(y)&&y>0&&y<=new Date().getFullYear();
 const status=s=>['documented','reported','probable','unverified'].includes(s);
 const url=u=>{if(!text(u))return false;let x;try{x=new URL(u)}catch{return false}return x.protocol==='https:'&&!x.username&&!x.password};
 const list=(arr,label)=>must(Array.isArray(arr)&&arr.length>0,label+' must be a nonempty list');
 must(text(data.title),'Missing archive title');
 for(const k of Object.keys(blank)){
  if(Array.isArray(blank[k]))must(Array.isArray(data[k]),'Missing array '+k);
 }
 for(const k of ['people','sources','media','stories','journeys']){
  ids[k]=new Set();
  for(const {id} of data[k]){
   must(typeof id==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(id)&&!ids[k].has(id),'Invalid or repeated ID in '+k);
   ids[k].add(id);
  }
 }
 must(ids.people.has(data.root),'Choose a root person in archive.json');
 function links(xs,k,where){
  list(xs,where+' '+k);
  for(const x of xs)must(ids[k].has(x),'Missing '+k+' reference in '+where);
 }
 const refs=o=>links(o.refs,'sources',o.id||o.kind||'entry');
 for(const s of data.sources)must(text(s.title)&&(s.url===undefined||url(s.url))&&(text(s.detail)||s.url),'A source needs a title and detail or an HTTPS URL');
 for(const p of data.people){
  if(p.portrait!==undefined)links([p.portrait],"media",p.id);
  must(text(p.name),'Missing person name');
  refs(p);
  for(const key of ['born','died','lastSeen'])if(p[key]!=null)must(year(p[key]),'Invalid '+key+' for '+p.id);
  must(p.living===undefined||typeof p.living==='boolean','living must be boolean');
  must(!(p.living&&p.died)&&(!p.died||!p.born||p.died>=p.born)&&(!p.lastSeen||((!p.born||p.lastSeen>=p.born)&&(!p.died||p.lastSeen<=p.died))),'Conflicting lifespan for '+p.id);
 }
 const edges=new Map(),seen=new Set();
 for(const t of data.ties){
  refs(t);links([t.from,t.to],'people','relationship');
  must(t.from!==t.to&&['parent','partner'].includes(t.kind)&&status(t.status),'Invalid relationship');
  const key=t.kind+':'+(t.kind==='partner'?[t.from,t.to].sort():[t.from,t.to]).join('/');
  must(!seen.has(key),'Duplicate relationship '+key);seen.add(key);
  if(t.kind==='parent')edges.set(t.from,[...(edges.get(t.from)||[]),t.to]);
 }
 const done=new Set(),path=new Set();
 function visit(id){
  if(done.has(id))return;
  must(!path.has(id),'Parent cycle at '+id);
  path.add(id);for(const next of edges.get(id)||[])visit(next);path.delete(id);done.add(id);
 }
 for(const id of ids.people)visit(id);
 const images={};
 must(lstatSync(mediaDir).isDirectory(),'Use a local media directory');
 for(const m of data.media){
  refs(m);
  must(text(m.caption)&&typeof m.file==='string'&&/^[a-zA-Z0-9_-]+\.(webp|jpe?g|png)$/i.test(m.file),'Media must use a local JPEG, PNG or WebP filename and caption');
  const file=join(mediaDir,m.file);
  must(lstatSync(file).isFile(),'Use a regular media file');
  const b=readFileSync(file);
  const mime=b[0]===255&&b[1]===216?'jpeg':b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'?'webp':'';
  must(mime&&m.file.toLowerCase().replace(/\.jpg$/,'.jpeg').endsWith('.'+mime),'Invalid media signature for '+m.id);
  images[m.id]='data:image/'+mime+';base64,'+b.toString('base64');
 }
 for(const s of data.stories){
  refs(s);links(s.people,'people',s.id);
  must(text(s.title)&&text(s.text)&&year(s.year)&&status(s.status),'Invalid story '+s.id);
  if(s.media!==undefined){must(Array.isArray(s.media),'media must be an array');if(s.media.length)links(s.media,'media',s.id)}
 }
 for(const trip of data.journeys){
  list(trip.stops,'Journey stops');must(text(trip.name),'Missing journey name');
  let previous=0;
  for(const stop of trip.stops){
   refs(stop);links(stop.people,'people',trip.id);
   must(year(stop.year)&&stop.year>=previous&&text(stop.place)&&text(stop.kind)&&text(stop.note),'Check stop and year order in '+trip.id);
   previous=stop.year;
   must(Number.isFinite(stop.lat)&&Math.abs(stop.lat)<=90&&Number.isFinite(stop.lon)&&Math.abs(stop.lon)<=180,'Check coordinates in '+trip.id);
   if(stop.story!==undefined)links([stop.story],'stories',trip.id);
  }
 }
 for(const q of data.questions){refs(q);links(q.people,'people','question');must(text(q.title)&&text(q.next),'Incomplete question')}
 for(const c of data.context)must(year(c.year)&&url(c.url)&&text(c.text),'Invalid historical context');
 return {...data,images};
}
