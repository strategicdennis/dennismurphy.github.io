'use strict';
(()=>{
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)),{kind,root}=document.body.dataset;
const menu=$('.menu');
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});
async function jump(){
 const id=location.hash.slice(1);if(!id)return;
 if(kind==='home'){
  const map=await fetch(root+'anchors.json').then(r=>r.json());
  if(Object.hasOwn(map,id))location.replace(map[id]);return
 }
 const el=document.getElementById(id);if(!el)return;
 for(let n=el;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
 if(el.classList.contains('reading'))el.querySelector('details')?.setAttribute('open','');
 el.scrollIntoView();
}
window.addEventListener('hashchange',jump);jump();
const filter=$('#filter'),entries=all('[data-entry]');let type='';
function run(){
 const word=filter?.value.trim().toLowerCase()||'';let shown=0;
 for(const el of entries){
  const hide=(type&&type!==el.dataset.type)||!el.dataset.search.includes(word);
  el.hidden=!!hide;if(!hide)shown++
 }
 for(const group of all('.covered .grp')){
  let entry=group.nextElementSibling;
  while(entry&&entry.hidden&&!entry.classList.contains('grp'))entry=entry.nextElementSibling;
  group.hidden=!entry||entry.classList.contains('grp')
 }
 $('#matches').textContent=shown.toLocaleString('en-US')+' of '+entries.length.toLocaleString('en-US')
}
if(entries.length&&!$('#bibliography-app')){
 for(const el of entries)el.dataset.search=(el.textContent+' '+(el.dataset.alias||'')).toLowerCase();
 filter.addEventListener('input',run);
 for(const b of all('[data-t]'))b.onclick=()=>{
  type=b.dataset.t;for(const x of all('[data-t]'))x.setAttribute('aria-pressed',String(x===b));run()
 };run()
}
async function show(btn,on){
 const el=btn.closest('.record');let panel=el.querySelector('.preview');
 btn.setAttribute('aria-expanded',String(on));btn.textContent=on?'Close':'Read here';
 if(panel){panel.hidden=!on;return}
 if(!on)return;
 panel=document.createElement('div');panel.className='preview prose';panel.textContent='Loading…';el.append(panel);
 try{
  const res=await fetch(el.querySelector('a').href);if(!res.ok)throw Error(res.status);
  const page=new DOMParser().parseFromString(await res.text(),'text/html');
  const part=page.getElementById(btn.dataset.frag);if(!part)throw Error('Missing section');
  panel.replaceChildren(...part.childNodes);panel.querySelector('details').open=true
 }catch{panel.textContent='Could not load this preview. Open the title above to read it.'}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-frag]');if(b)show(b,b.getAttribute('aria-expanded')!=='true')});
let operation=0;
for(const b of all('[data-open]'))b.onclick=async()=>{
 const open=b.dataset.open==='1',token=++operation;
 for(const d of all('main details'))d.open=open;
 const queue=all('.record:not([hidden]) [data-frag]');
 if(!open){for(const btn of all('[data-frag]'))show(btn,false);return}
 const ahead=async()=>{while(token===operation&&queue.length)await show(queue.shift(),true)};
 await Promise.all(Array.from({length:5},ahead))
};
if($('[data-print]'))$('[data-print]').onclick=()=>window.print();
let closed=[];
window.addEventListener('beforeprint',()=>{closed=all('main details:not([open])');for(const d of closed)d.open=true});
window.addEventListener('afterprint',()=>{for(const d of closed)d.open=false});
if(kind==='search'){
 const q=$('#lookup'),results=$('#results'),m=$('#matches');q.value=new URLSearchParams(location.search).get('q')||'';
 const link=$('.subtitle a');let index;
 function display(){
  const words=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  link.href=root+'all_sources.html?q='+encodeURIComponent(q.value.trim());
  const hits=words.length?index.filter(r=>words.every(w=>r.join(' ').toLowerCase().includes(w))):[];
  m.textContent=words.length?hits.length+' results':'Enter a name, title or subject.';
  results.replaceChildren();
  for(const [title,url,detail,group] of hits){
   let a=document.createElement('a');a.className='shelf';a.href=url;
   const b=document.createElement('strong'),p=document.createElement('span');
   b.textContent=title;p.textContent=group+' · '+detail;a.append(b,p);results.append(a)
  }
 }
 m.textContent='Loading the directory…';
 fetch(root+'search.json').then(r=>r.json()).then(v=>{index=v;display();q.oninput=display}).catch(()=>m.textContent='Directory unavailable. Reload to retry.')
}
})();
