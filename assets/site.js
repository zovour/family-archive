const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const index=xs=>new Map(xs.map(o=>[o.id,o]));
const {people,ties,media,stories,sources,journeys,questions,context}=data;
const P=index(people),S=index(stories),M=index(media),R=index(sources),J=index(journeys);
const names=(ids)=>ids.map(id=>esc(P.get(id).name)).join(' · ');
const date=p=>[p.born,p.died].filter(Boolean).join('–')||'';
const life=p=>p.born&&!p.died?'b. '+p.born:p.died&&!p.born?'d. '+p.died:date(p);
const sorted=[...stories].sort((a,b)=>b.year-a.year);
const now=new Date().getFullYear();
const stops=journeys.flatMap(t=>t.stops).sort((a,b)=>a.year-b.year);
const years=[...new Set([...people.flatMap(p=>[p.born,p.died]),...stories.map(s=>s.year),...stops.map(s=>s.year),now].filter(Boolean))].sort((a,b)=>a-b);
const dialog=document.querySelector('dialog'),book=$('book');
const hint=t=>'<div class="label">'+esc(t)+'</div>';
const blank=t=>'<p class="empty">'+esc(t)+'</p>';
const tag=s=>'<small class="tag '+s+'">'+s+'</small>';
const page=(k,t)=>hint(k)+'<h1>'+esc(t)+'</h1>';
const card=(id,sub='')=>'<button class="person" data-person="'+id+'"><b>'+esc(P.get(id).name)+'</b><small>'+esc(sub||[life(P.get(id)),P.get(id).branch].filter(Boolean).join(' · '))+'</small></button>';
const list=xs=>'<div class="cards">'+xs.join('')+'</div>';
const link=(url,name)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>';
const refs=ids=>ids.map(id=>{
 const r=R.get(id);
 return '<div class="source">'+(r.url?link(r.url,r.title):'<b>'+esc(r.title)+'</b>')+'<small>'+esc(r.detail)+'</small></div>';
}).join('');
const picture=id=>'<button class="photo" data-photo="'+id+'"><img alt="'+esc(M.get(id).caption)+'" src="'+data.images[id]+'"><small>'+esc(M.get(id).caption)+' ⤢</small></button>';
const article=s=>'<button class="story" data-story="'+s.id+'">'+hint([s.year,s.place].filter(Boolean).join(' · '))+'<b>'+esc(s.title)+'</b><span>'+esc(s.text.slice(0,148))+(s.text.length>148?'…':'')+'</span>'+tag(s.status)+'</button>';
const nav={home:'Chronicle',tree:'Tree',stories:'Stories',people:'People',time:'Timeline',places:'Journeys',sources:'Records',research:'Research'};
const neighbours=id=>ties.filter(t=>t.from===id||t.to===id).map(t=>({
 id:t.from===id?t.to:t.from,role:t.kind==='partner'?'Partner':t.from===id?'Child':'Parent',t
}));
const uncertain=t=>['unverified','probable'].includes(t.status);
function path(from,to){
 const queue=[[{id:from}]],seen=new Set([from]);
 for(const chain of queue){
  const last=chain.at(-1);
  if(last.id===to)return chain.map(n=>(n.role?'<small>↓ '+n.role+' · '+n.t.status+'</small>':'')+card(n.id)).join('');
  for(const n of neighbours(last.id)){
   if(seen.has(n.id)||uncertain(n.t))continue;
   seen.add(n.id);queue.push([...chain,n]);
  }
 }
 return blank('No path through documented or family-reported links.');
}
let stack=[],reading=sorted;
function panel(kind,id,push=true){
 pause();
 if(push)stack.push([kind,id]);
 $('back').hidden=stack.length<2;
 let title='',html='';
 if(kind==='person'){
  const p=P.get(id);
  title=p.name;
  const tied=neighbours(id).map(n=>card(n.id,n.role+' · '+n.t.status));
  const related=sorted.filter(s=>s.people.includes(id));
  html=hint([life(p),p.branch,p.alias].filter(Boolean).join(' · '))+'<p>'+esc(p.bio)+'</p>'+
    (p.portrait?picture(p.portrait):'')+'<a class="jump" href="#tree/'+id+'">Center tree here →</a>'+
    list(tied)+(related.length?'<h3>Stories</h3>'+list(related.map(article)):'')+'<h3>Evidence</h3>'+refs(p.refs);
 }else if(kind==='story'){
  const s=S.get(id);title=s.title;
  const group=reading.includes(s)?reading:sorted,i=group.indexOf(s);
  html=hint([s.year,s.place].filter(Boolean).join(' · '))+tag(s.status)+'<p class="prose">'+esc(s.text)+'</p>'+
    (s.media||[]).map(picture).join('')+list(s.people.map(id=>card(id)))+
    '<a class="jump" href="#time/'+s.year+'">Family in '+s.year+' →</a>'+refs(s.refs)+
    '<div class="line">'+(i?'<button data-turn="'+group[i-1].id+'">← Previous</button>':'')+
    '<small>'+(i+1)+' of '+group.length+'</small>'+(group[i+1]?'<button data-turn="'+group[i+1].id+'">Next →</button>':'')+'</div>';
 }else{
  const m=M.get(id);title='From the album';
  html='<div class="zoom"><img id="enlarged" alt="'+esc(m.caption)+'" src="'+data.images[id]+'"></div><button id="magnify">Zoom in</button><p>'+esc(m.caption)+'</p>'+refs(m.refs);
 }
 $('sheet').innerHTML='<h2 id="heading">'+esc(title)+'</h2>'+html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
$('back').onclick=()=>{stack.pop();panel(...stack.at(-1),false)};
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{stack=[]};
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 for(const kind of ['person','story','photo'])if(b.dataset[kind])panel(kind,b.dataset[kind]);
 if(b.dataset.turn){stack.pop();panel('story',b.dataset.turn)}
 if(b.id==='magnify')b.textContent=$('enlarged').classList.toggle('large')?'Fit image':'Zoom in';
 if(b.classList.contains('jump'))dialog.close();
});
function chronicle(){
 const feature=sorted.find(s=>s.media?.length)||sorted[0];
 book.innerHTML=page('The private collection',data.title)+'<p>'+esc(data.subtitle)+'</p>'+
 '<section class="feature"><div>'+hint(feature?'From the archives · '+feature.year:'The first generation')+
 '<h2>'+esc(feature?.title||P.get(data.root).name)+'</h2><p>'+esc(feature?.text||P.get(data.root).bio)+'</p>'+
 (feature?'<button class="primary" data-story="'+feature.id+'">Read the story →</button>':card(data.root))+'</div>'+
 (feature?.media?.length?picture(feature.media[0]):'<img class="emblem" alt="" src="'+esc(document.querySelector('.mast img').src)+'">')+'</section>'+
 '<div class="links">'+[['tree','The family tree',people.length+' people'],['time','Time machine','Travel by year'],['places','Family journeys',journeys.length+' routes'],['research','Open questions',questions.length+' leads']].map(([id,t,s])=>'<a href="#'+id+'">'+t+'<small>'+s+' →</small></a>').join('')+'</div>';
}
function tree(id){
 if(!P.has(id))id=data.root;
 const family=neighbours(id),parents=family.filter(n=>n.role==='Parent'&&!uncertain(n.t));
 const siblings=[...new Set(parents.flatMap(n=>neighbours(n.id).filter(r=>r.role==='Child'&&r.id!==id&&!uncertain(r.t)).map(r=>r.id)))];
 function row(label,nodes){
  return nodes.length?'<section class="generation">'+hint(label)+list(nodes.map(n=>card(n.id,n.role+' · '+n.t.status)))+'</section>':'';
 }
 const options=selected=>people.map(p=>'<option value="'+p.id+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 book.innerHTML=page('Kinship','Family tree')+'<label>Center on <select id="focus">'+options(id)+'</select></label>'+
 row('Parents',parents)+'<section class="focus">'+card(id)+'</section>'+
 row('Partners',family.filter(n=>n.role==='Partner'&&!uncertain(n.t)))+
 (siblings.length?hint('Siblings and half siblings')+list(siblings.map(x=>card(x))):'')+
 row('Children',family.filter(n=>n.role==='Child'&&!uncertain(n.t)))+
 row('Connections under review',family.filter(n=>uncertain(n.t)))+
 '<h2>How are they connected?</h2><div class="line"><select id="from" aria-label="From">'+options(data.root)+'</select><select id="to" aria-label="To">'+options(data.root===id?(parents[0]?.id||people.at(-1).id):id)+'</select></div><div class="chain" id="chain"></div>';
 $('focus').onchange=()=>location.hash='tree/'+$('focus').value;
 const solve=()=>{$('chain').innerHTML=path($('from').value,$('to').value)};
 $('from').onchange=$('to').onchange=solve;solve();
}
function browse(type){
 const storiesPage=type==='stories';
 book.innerHTML=page('The index',nav[type])+'<div class="line"><input id="find" type="search" aria-label="Search" placeholder="Search names, dates or words…">'+
 (storiesPage?'<button id="random">Surprise me</button>':'')+'</div><section id="results"></section>';
 const render=()=>{
  const terms=$('find').value.toLowerCase().trim().split(/\s+/);
  const match=(...fields)=>terms.every(t=>fields.join(' ').toLowerCase().includes(t));
  let html;
  if(storiesPage){
   reading=sorted.filter(s=>match(s.title,s.text,s.year,s.place,s.status,...s.people.map(id=>P.get(id).name),...s.refs.map(r=>R.get(r).title)));
   const album=[...new Set(reading.flatMap(s=>s.media||[]))];
   $('random').disabled=!reading.length;
   html=(album.length?'<div class="album">'+album.map(picture).join('')+'</div>':'')+
    (reading.length?list(reading.map(article)):blank('No matching stories.'));
  }else if(type==='people'){
   const matches=people.filter(p=>match(p.name,p.alias,p.branch,p.bio,life(p))).sort((a,b)=>a.name.localeCompare(b.name));
   html=matches.length?list(matches.map(p=>card(p.id))):blank('No matching profiles.');
  }else{
   const found=sources.filter(s=>match(s.title,s.detail,s.id));
   html=(found.length?refs(found.map(s=>s.id)):blank('No matching records.'))+
    '<h3>Illustration and geography</h3>'+link('https://publicdomainreview.org/collection/sylva-britannica/','J. G. Strutt · Sylva Britannica')+' · '+link('https://github.com/topojson/world-atlas','Natural Earth via World Atlas');
  }
  $('results').innerHTML=html;
 };
 $('find').oninput=render;
 if(storiesPage)$('random').onclick=()=>panel('story',reading[Math.floor(Math.random()*reading.length)].id);
 render();
}
function research(){
 book.innerHTML=page('The evidence','Research notes')+
 questions.map(q=>'<section><h3>'+esc(q.title)+'</h3><p>'+esc(q.next)+'</p>'+list(q.people.map(id=>card(id)))+refs(q.refs)+'</section>').join('')+
 '<h2>Relationship evidence</h2>'+ties.map(t=>'<details><summary>'+esc(P.get(t.from).name)+' · '+t.kind+' of '+esc(P.get(t.to).name)+' '+tag(t.status)+'</summary><p>'+esc(t.note)+'</p>'+refs(t.refs)+'</details>').join('');
}
function timeline(request){
 const first=years[0];
 book.innerHTML=page('Timeline','Family time machine')+
 '<form id="choose" class="line"><button type="button" id="minus" aria-label="Previous year">−</button><input type="number" inputmode="numeric" aria-label="Year" required min="'+first+'" max="'+now+'" id="year"><button type="button" id="plus" aria-label="Next year">+</button><button>Go</button></form>'+
 '<div class="dots">'+years.map(y=>'<button data-year="'+y+'">'+y+'</button>').join('')+'</div><div id="result"></div>';
 let year;
 const show=y=>{
  year=y;$('year').value=y;$('minus').disabled=y===first;$('plus').disabled=y===now;
  document.querySelectorAll('[data-year]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.year===y));
  const alive=people.filter(p=>p.born&&p.born<=y&&y<=(p.died||(p.living?now:p.lastSeen||p.born)));
  const events=sorted.filter(s=>s.year===y);
  const c=[...context].sort((a,b)=>b.year-a.year).find(x=>x.year<=y);
  $('result').innerHTML=(c?'<section>'+hint('Historical context · '+c.year)+'<p>'+esc(c.text)+'</p>'+link(c.url,'Source')+'</section>':'')+
    list(events.map(article))+'<h2 aria-live="polite">Alive in '+y+' · '+alive.length+'</h2><p>Ages use calendar years. Places show the last recorded stop through this year. Profiles with incomplete dates may be missing.</p>'+
    list(alive.map(p=>{
     const last=stops.findLast(s=>s.year<=y&&s.people.includes(p.id));
     return card(p.id,(y===p.born?'Born this year':'Age '+(y-p.born))+(last?' · '+last.place+' · '+last.kind+' '+last.year:''));
    }));
  history.replaceState(null,'','#time/'+y);
 };
 $('choose').onsubmit=e=>{e.preventDefault();show(+$('year').value)};
 $('minus').onclick=()=>show(year-1);$('plus').onclick=()=>show(year+1);
 document.querySelectorAll('[data-year]').forEach(b=>b.onclick=()=>show(+b.dataset.year));
 show(Number.isInteger(+request)&&+request>=first&&+request<=now?+request:sorted[0]?.year||now);
}
let ticker;
function pause(){
 clearInterval(ticker);ticker=null;
 if($('play')){$('play').textContent='▶ Play';$('map').classList.remove('sailing')}
}
function places(request,number){
 const trip=J.get(request)||journeys[0];
 book.innerHTML=page('The family atlas','Family journeys');
 if(!trip){book.innerHTML+=blank('Add a dated journey to see it here.');return}
 const rows=trip.stops;
 let i=rows[Number(number)]?Number(number):0;
 book.innerHTML+='<select aria-label="Journey" id="trip">'+journeys.map(j=>'<option value="'+j.id+'" '+(j===trip?'selected':'')+'>'+esc(j.name)+'</option>').join('')+'</select>'+
 '<div class="route"><div><svg id="map" role="img"><defs><path id="earth" fill-rule="evenodd" d="COASTLINE_DATA"/></defs><g id="frame"></g></svg>'+
 '<div class="line"><button id="prev" aria-label="Previous stop">←</button><button id="play">▶ Play</button><button id="next" aria-label="Next stop">→</button></div><div class="dots">'+
 rows.map((r,k)=>'<button data-stop="'+k+'">'+r.year+'<small>'+esc(r.place)+'</small></button>').join('')+'</div></div><div id="caption" aria-live="polite"></div></div><p>Lines connect dated records. Exact routes and dates of moves may be unknown.</p>';
 function show(k){
  i=k;const r=rows[i],a=rows[Math.max(0,i-1)],b=i?r:rows[1]||r;
  const x=(a.lon+180)*3,y=(90-a.lat)*3,v=(90-b.lat)*3;
  let u=(b.lon+180)*3;
  if(Math.abs(x-u)>540)u+=u>x?-1080:1080;
  const w=Math.max(9,1.4*Math.abs(x-u),3.4*Math.abs(y-v));
  const map=$('map');
  map.setAttribute('viewBox',[(x+u-w)/2,(y+v-w/2)/2,w,w/2].join(' '));
  map.setAttribute('aria-label',a.place+' → '+b.place);
  const dot=(x,y,active)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(active?.017:.011)*w+'" fill="'+(active?'#fbac74':'#ffe5af')+'" stroke="#13271f" stroke-width="'+w*.004+'"/>';
  $('frame').innerHTML=[-1080,0,1080].map(d=>'<use href="#earth" x="'+d+'" fill="#536549" stroke="#bead78" stroke-width="'+w*.0015+'"/>').join('')+
   '<path class="leg" pathLength="1" fill="none" stroke="#efb47b" stroke-width="'+w*.006+'" stroke-dasharray="'+(i?'1':'.015 .014')+'" d="M'+x+' '+y+' Q'+((x+u)/2+(v-y)*.12)+' '+((y+v)/2-Math.abs(x-u)*.22)+' '+u+' '+v+'"/>'+dot(x,y,!i)+dot(u,v,!!i);
  $('caption').innerHTML=hint('Stop '+(i+1)+' of '+rows.length+' · '+r.year+' · '+r.kind)+'<h2>'+esc(r.place)+'</h2><p>'+esc(r.note)+'</p>'+list(r.people.map(id=>card(id)))+
  (r.story?article(S.get(r.story)):'')+'<a class="jump" href="#time/'+r.year+'">Family in '+r.year+' →</a>'+refs(r.refs);
  $('prev').disabled=!i;$('next').disabled=i===rows.length-1;$('play').disabled=rows.length===1;
  document.querySelectorAll('[data-stop]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.stop===i));
  history.replaceState(null,'','#places/'+trip.id+'/'+i);
 }
 const jump=k=>{pause();show(k)};
 $('prev').onclick=()=>jump(i-1);$('next').onclick=()=>jump(i+1);
 $('trip').onchange=()=>location.hash='places/'+$('trip').value;
 document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>jump(+b.dataset.stop));
 $('play').onclick=()=>{
  if(ticker)return pause();
  $('map').classList.add('sailing');$('play').textContent='Ⅱ Pause';
  show((i+1)%rows.length);
  ticker=setInterval(()=>i===rows.length-1?pause():show(i+1),5400);
 };
 show(i);
}
function navigate(){
 pause();if(dialog.open)dialog.close();reading=sorted;
 let [view,id,step]=location.hash.slice(1).split('/');
 if(!Object.hasOwn(nav,view))view='home';
 document.querySelector('nav').innerHTML=Object.entries(nav).map(([k,t])=>'<a href="#'+k+'"'+(view===k?' aria-current="page"':'')+'>'+t+'</a>').join('');
 if(view==='home')chronicle();
 else if(view==='tree')tree(id);
 else if(view==='time')timeline(id);
 else if(view==='places')places(id,step);
 else if(view==='research')research();
 else browse(view);
 scrollTo(0,0);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('hashchange',navigate);navigate();
