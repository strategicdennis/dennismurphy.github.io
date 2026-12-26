
let P;
;(async()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const {kind,root,key}=document.body.dataset,params=new URLSearchParams(location.search);
const status=kind==='shared'?$('#matches'):$('#count');
status.textContent='Loading…';
const get=async url=>{let res=await fetch(root+url);if(!res.ok)throw Error('HTTP '+res.status);return res.json()};
const textNode=document.createElement('textarea');
function plain(s){s=String(s??'').replace(/<[^>]*>/g,'');if(!s.includes('&'))return s.toLowerCase();textNode.innerHTML=s;return textNode.value.toLowerCase()}
const fmt=n=>n.toLocaleString('en-US');
function paginate(count,size,page,go){
 for(const div of all('.pager')){
  div.replaceChildren();if(count<=size)continue;
  const pages=Math.ceil(count/size);
  function btn(label,p){const b=document.createElement('button');b.textContent=label;b.disabled=p<0||p>=pages;b.onclick=()=>{go(p);$('.pager').scrollIntoView()};div.append(b)}
  btn('Previous',page-1);
  const select=document.createElement('select');select.setAttribute('aria-label','Go to page');
  for(let i=0;i<pages;i++)select.add(new Option('Page '+(i+1)+' of '+pages,i));
  select.value=page;select.onchange=()=>{go(+select.value);$('.pager').scrollIntoView()};div.append(select);
  btn('Next',page+1)
 }
}
try{
 const {cat,seq}=key?JSON.parse($('#datum').textContent):await get('catalog.json');
 P=cat;
 const db=key?JSON.parse($('#datum').textContent).credits:await get('source-tags-v8.json');
 if(kind==='shared'){
  const shared=await get('shared.json');
  const records=shared.map((r,i)=>({...r,id:i+1,sort:plain(r.src),text:plain(r.src+' '+r.cites.map(c=>P[c.p].name+' '+c.w+' '+c.u).join(' '))})).sort((a,b)=>Number(!!a.probable)-Number(!!b.probable)||b.cites.length-a.cites.length||a.sort.localeCompare(b.sort));
  const filter=$('#filter');let filtered=records;
  function paint(p=0){
   status.textContent=fmt(filtered.length)+' of '+fmt(records.length)+' works';
   paginate(filtered.length,40,p,paint);
   $('#sharedRows').innerHTML=filtered.slice(p*40,p*40+40).map(r=>`<tr id="work-${r.id}"><td class="ssrc" data-label="Source">${r.src}${people.tags(null,r.id-1)}${r.probable?'<span class="prob">Probable</span>':''}<span class="cnt">${r.cites.length} papers</span><a class="jumpbtn" href="${root}all_sources.html?q=${encodeURIComponent(r.key)}">Show in audit</a></td><td data-label="Cited by"><ul>${r.cites.map(c=>`<li><a href="${P[c.p].url}#audit" class="ptag ${c.p}">${P[c.p].name}</a>, ${c.w}: ${c.u}</li>`).join('')}</ul></td></tr>`).join('')||'<tr><td colspan="2">No shared works match.</td></tr>'
  }
  function refreshShared(){
   const term=filter.value.toLowerCase().trim();
   filtered=records.filter(r=>people.match(null,r.id-1)&&r.text.includes(term));paint()
  }
  const people=sourcePeople(db,$('#sharedRows'),seq,shared,refreshShared);
  filter.oninput=refreshShared;refreshShared();return
 }
 const paper=$('#paperSel'),q=$('#q'),body=$('#rows'),filters=all('.sf[data-filter]'),tags=Object.keys(S);
 let filter=tags.includes(params.get('status'))?params.get('status'):'all';
 for(const k of seq)paper.add(new Option(plainName(P[k].name),k));
 function plainName(h){const e=document.createElement('span');e.innerHTML=h;return e.textContent}
 paper.value=key||(Object.hasOwn(P,params.get('paper'))?params.get('paper'):'all');
 q.value=params.get('q')||'';
 let token=0,renderID=0,matched=new Map(),page=0,expanded=false,exceptions=new Set(),showAll=false,timer,term='';
 const cache=new Map();
 async function block(n){
  if(!cache.has(n)){
   const request=get('data/'+n+'.json').catch(e=>{cache.delete(n);throw e});
   cache.set(n,request);if(cache.size>12)cache.delete(cache.keys().next().value)
  }
  return cache.get(n)
 }
 const total=seq.reduce((n,k)=>n+P[k].n,0);
 const people=sourcePeople(db,body,seq,null,trigger);
 function matches(r,k,j){
  if(!people.match(k,j))return false;
  if(filter!=='all'&&filter!==r.st)return false;
  if(!term)return true;
  const phrases=arr=>(arr||[]).map(x=>x[2]+' '+x[3]).join(' ').toLowerCase();
  return (plain(r.src)+' '+String(r.fn).toLowerCase()+' '+plain(r.use)+' '+plain(r.chk)+' '+P[k].name.toLowerCase()+' '+phrases(r.q)+' '+phrases(r.x)).includes(term)
 }
 const open=k=>exceptions.has(k)?!expanded:expanded;
 function entryRows(k,rows){
  let html='',pending='',i=0;
  for(const r of rows){
   if(r.sec){pending=r.sec;continue}
   if(r.fn===undefined)continue;
   i++;if(!matches(r,k,i-1))continue;
   if(pending){html+=' <tr class="section"><td colspan="5">'+pending+'</td></tr>';pending=''}
   const id='citation-'+String(i).padStart(3,'0');
   html+=rowHTML(r,people.tags(k,i-1)).replace('<tr ',`<tr id="${key?id:k+'-'+id}" `).replace('</td>',` <a class="cite" href="${P[k].url}#${id}" aria-label="Permanent link to entry ${i}">#</a></td>`)
  }
  return html
 }
 function fail(e){status.textContent='Some records could not load. Reload the page to retry. '+e.message}
 async function paint(progress=''){
  const version=++renderID,groups=seq.filter(k=>matched.has(k)),size=showAll?seq.length:25;
  page=Math.max(0,Math.min(page,Math.ceil(groups.length/size)-1));
  const n=groups.reduce((x,k)=>x+matched.get(k),0);
  status.textContent=`Showing ${fmt(n)} of ${fmt(total)} entries across ${fmt(groups.length)} ${groups.length===1?'paper':'papers'}`+progress;
  paginate(groups.length,size,page,p=>{page=p;paint().catch(fail)});
  const subset=groups.slice(page*size,(page+1)*size);
  const output=await Promise.all(subset.map(async k=>{
   const p=P[k],on=open(k),num=matched.get(k);
   const header=`<tr class="paperhead ${k}${on?'':' collapsed'}"><td colspan="5"><button type="button" class="ph-toggle" data-p="${k}" aria-expanded="${on}">${p.title}<small>${p.sub}${p.type?' · '+p.type:''} · ${num} ${num===1?'entry':'entries'}</small></button><a class="paperlink" href="${p.url}">Open paper →</a></td></tr>`;
   if(!on)return header;
   const batch=await block(p.part);
   return version===renderID?header+entryRows(k,batch[k]):''
  }));
  if(version!==renderID)return;
  body.innerHTML=output.join('')||'<tr><td colspan="5" class="empty">'+(progress?'Searching…':'No sources match. Clear the search or pick another filter.')+'</td></tr>';
  if(key&&/^#citation-\d+$/.test(location.hash)&&!term&&filter==='all')document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }
 function sync(){
  const url=new URL(location.href);
  for(const [name,v] of [['paper',key||paper.value==='all'?'':paper.value],['status',filter==='all'?'':filter],['q',q.value.trim()]])if(v)url.searchParams.set(name,v);else url.searchParams.delete(name);
  history.replaceState(null,'',url)
 }
 async function run(){
  const t=++token;renderID++;matched=new Map();exceptions.clear();page=0;showAll=false;
  term=q.value.toLowerCase().trim();expanded=paper.value!=='all'||filter!=='all'||!!term||people.active();
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  const candidates=paper.value==='all'?seq:[paper.value];
  for(const k of candidates){const size=people.active()?db.entries[k].reduce((sum,row,j)=>sum+Number((filter==='all'||filter===row[0])&&people.match(k,j)),0):filter==='all'?P[k].n:P[k].counts[tags.indexOf(filter)];if(size)matched.set(k,size)}
  if(!term)return paint();
  const parts=new Map();
  for(const k of matched.keys()){const n=P[k].part;if(!parts.has(n))parts.set(n,[]);parts.get(n).push(k)}
  matched.clear();const queue=[...parts];let done=0;
  status.textContent='Searching source entries…';body.replaceChildren();paginate(0,1,0,()=>{});
  const scan=async()=>{
   while(queue.length&&t===token){
    const [n,group]=queue.shift(),batch=await block(n);if(t!==token)return;
    for(const k of group){
     let j=0;const count=batch[k].filter(r=>r.fn!==undefined&&matches(r,k,j++)).length;
     if(count)matched.set(k,count)
    }
    done++;
    if(done===1||done%12===0)await paint(' · Searching '+Math.round(done/parts.size*100)+'%')
   }
  };
  await Promise.all(Array.from({length:5},scan));
  if(t===token)await paint()
 }
 function trigger(){clearTimeout(timer);sync();run().catch(fail)}
 paper.onchange=trigger;
 for(const b of filters)b.onclick=()=>{filter=b.dataset.filter;trigger()};
 q.oninput=()=>{clearTimeout(timer);token++;renderID++;timer=setTimeout(trigger,260)};
 q.onkeydown=e=>{if(e.key==='Enter')trigger()};
 body.onclick=async e=>{
  const b=e.target.closest('[data-p]');if(!b)return;
  const k=b.dataset.p;if(exceptions.has(k))exceptions.delete(k);else exceptions.add(k);
  await paint().catch(fail);body.querySelector('[data-p="'+k+'"]')?.focus({preventScroll:true})
 };
 function setOpen(on){expanded=on;showAll=on;exceptions.clear();page=0;return paint().catch(fail)}
 $('#openPapers').onclick=()=>setOpen(true);$('#closePapers').onclick=()=>setOpen(false);
 if(key)for(const b of all('[data-open]'))b.addEventListener('click',()=>setOpen(b.dataset.open==='1'));
 if(!key){
  const print=document.createElement('button');print.className='tool';print.textContent='Print all matching entries';
  print.onclick=async()=>{print.disabled=true;try{await setOpen(true);window.print()}finally{print.disabled=false}};
  $('.tabletools').append(print)
 }
 await run()
}catch(e){status.textContent='Unable to load the audit. Reload to retry. '+e.message}
})();
