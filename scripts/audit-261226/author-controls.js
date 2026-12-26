 const finder=$('#author-search'),hits=$('#author-hits'),selectedBox=$('.author-selected');
 const mode=$('.author-mode select'),saved=$('.author-saved'),clear=$('.author-clear');
 const info=JSON.parse($('.author-tools').dataset.records),directory=new Map(),picked=new Set();
 const fold=s=>plain(s).replace(/[’'‘“”.]/g,'').replace(/[^\p{N}\p{L}]+/gu,' ').trim();
 for(const record of records){
  record.people=new Set();
  for(const chip of record.el.querySelectorAll('[data-author]')){
   const name=chip.dataset.author;
   if(!directory.has(name)){
    const variants=info[name]?.variants||[];
    directory.set(name,{name,variants,chips:[],search:fold([name,info[name]?.id,info[name]?.orcid,...variants].join(' '))});
   }
   directory.get(name).chips.push(chip);
   record.people.add(name);
   record.text+=' '+plain([name,...directory.get(name).variants].join(' '));
  }
 }
 const ranking=[...directory.values()].sort((a,b)=>b.chips.length-a.chips.length||compare(a.name,b.name));
 const storage='sourceaudit.26.12.26.authorStars.v1',stars=new Set();
 let tagged=false,limit=12,warning='';
 try{
  for(const n of JSON.parse(localStorage.getItem(storage)||'[]'))if(directory.has(n))stars.add(n);
 }catch{warning='Stars may only last until you close this page.'}
 const linked=new URLSearchParams(location.search).get('author');
 if(directory.has(linked))picked.add(linked);
 function authorMatch(r){
  if(tagged&&![...r.people].some(n=>stars.has(n)))return false;
  if(!picked.size)return true;
  if(mode.value==='all'){
   for(const n of picked)if(!r.people.has(n))return false;
   return true;
  }
  for(const n of picked)if(r.people.has(n))return true;
  return false;
 }
 function authorActive(){return tagged||picked.size||finder.value}
 function control(text,fn,cls){
  const b=document.createElement('button');
  b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b;
 }
 function star(name){
  const on=stars.has(name);
  const btn=control(on?'★':'☆',()=>{
   const wasHit=hits.contains(btn);
   if(on)stars.delete(name);else stars.add(name);
   try{
    const others=JSON.parse(localStorage.getItem(storage)||'[]').filter(n=>!directory.has(n));
    localStorage.setItem(storage,JSON.stringify([...others,...stars]));
    window.dispatchEvent(new CustomEvent('audit-starred',{detail:wrap}));
   }
   catch{warning='Stars are available for this session only.'}
   if(!stars.size)tagged=false;
   updateAuthors();
   const area=wasHit?hits:selectedBox;
   ([...area.querySelectorAll('.author-star')].find(b=>b.dataset.name===name)||finder).focus({preventScroll:true});
  },'author-star');
  btn.dataset.name=name;btn.setAttribute('aria-pressed',String(on));
  btn.title=(on?'Untag ':'Tag ')+name;btn.setAttribute('aria-label',btn.title);return btn;
 }
 function choose(name){
  const on=picked.has(name);
  if(on)picked.delete(name);else picked.add(name);
  for(const b of directory.get(name).chips)b.setAttribute('aria-pressed',String(!on));
  finder.value='';hits.hidden=true;limit=12;
  tagged=false;
  updateAuthors();
  finder.focus({preventScroll:true});
 }
 function card(person,selected){
  const {name,variants,chips}=person,row=document.createElement('div'),meta=info[name];
  row.className='author-card';
  const btn=control(name+(selected?'  ×':'  ·  '+fmt(chips.length)),()=>choose(name),'author-pick');
  btn.setAttribute('aria-pressed',String(picked.has(name)));
  btn.setAttribute('aria-label',(picked.has(name)?'Remove ':'Filter by ')+name+', '+chips.length+' papers');
  row.append(star(name),btn);
  if(meta){
   const hint=document.createElement('small');
   hint.textContent=[meta.id,meta.orcid?'ORCID '+meta.orcid:'',variants.length?'Also listed as '+variants.join(', '):'',meta?.note].filter(Boolean).join(' · ');
   if(meta?.url){
    const link=document.createElement('a');link.href=meta.url;link.target='_blank';link.rel='noopener';
    link.textContent='Source ↗';hint.append(' ',link);
    if(meta.earlier){
     const earlier=link.cloneNode();earlier.href=meta.earlier;earlier.textContent='Other record ↗';
     hint.append(' · ',earlier);
    }
   }
   if(meta.orcid){
    const a=document.createElement('a');a.href='https://orcid.org/'+meta.orcid;a.target='_blank';a.rel='noopener';a.textContent='ORCID ↗';hint.append(' ',a);
   }
   row.append(hint);
  }
  return row;
 }
 function suggest(){
  if(hits.hidden)return;
  const terms=fold(finder.value).split(' ').filter(Boolean);
  const found=ranking.filter(p=>terms.every(t=>(' '+p.search).includes(' '+t))&&(terms.length||!tagged||stars.has(p.name)));
  hits.replaceChildren();
  const count=document.createElement('small');
  count.textContent=terms.length?fmt(found.length)+' matching names':tagged?'Tagged authors':'Most frequently credited';
  hits.append(count);
  for(const p of found.slice(0,limit))hits.append(card(p,false));
  if(found.length>limit)hits.append(control('Show more names',()=>{limit+=30;suggest();hits.querySelectorAll('.author-pick')[limit-30].focus()},'author-next'));
  if(!found.length)hits.append('Try a surname or a shorter spelling.');
 }
 function renderAuthors(){
  saved.textContent='Tagged ('+stars.size+')';saved.disabled=!stars.size;
  saved.setAttribute('aria-pressed',String(tagged));
  clear.hidden=!authorActive();
  if(picked.size<2)mode.value='any';
  mode.disabled=picked.size<2;
  selectedBox.replaceChildren();
  for(const n of picked)selectedBox.append(card(directory.get(n),true));
  $('.author-feedback').textContent=warning;
  suggest();
 }
 function updateAuthors(){renderAuthors();refresh()}
 function resetAuthors(){
  for(const name of picked)for(const b of directory.get(name).chips)b.setAttribute('aria-pressed','false');
  picked.clear();tagged=false;mode.value='any';finder.value='';hits.hidden=true;limit=12;
  renderAuthors();
 }
 clear.onclick=()=>{resetAuthors();refresh()};
 saved.onclick=()=>{
  const next=!tagged;resetAuthors();tagged=next;hits.hidden=!tagged;updateAuthors();
 };
 mode.onchange=refresh;
 finder.oninput=()=>{limit=12;hits.hidden=false;renderAuthors();$('.bib-reset').disabled=false};
 finder.onclick=()=>{hits.hidden=false;suggest()};
 finder.onkeydown=e=>{
  if(e.key==='Enter'||e.key==='ArrowDown'){
   e.preventDefault();hits.hidden=false;suggest();
   const first=hits.querySelector('.author-pick');
   if(e.key==='Enter')first?.click();else first?.focus();
  }
 };
 $('.author-tools').addEventListener('keydown',e=>{if(e.key==='Escape'){hits.hidden=true;finder.focus()}});
 document.addEventListener('click',e=>{if(!e.composedPath().includes($('.author-tools')))hits.hidden=true});
 list.addEventListener('click',e=>{
  const chip=e.target.closest('[data-author]');
  if(!chip)return;
  choose(chip.dataset.author);
  $('.author-tools').scrollIntoView({block:'start'});
 });
 function syncTags(e){
  if(e.detail===wrap||e.type==='storage'&&e.key!==storage||e.type==='pageshow'&&!e.persisted)return;
  try{
   const current=JSON.parse(localStorage.getItem(storage)||'[]');
   stars.clear();for(const name of current)if(directory.has(name))stars.add(name);
   if(!stars.size)tagged=false;
   updateAuthors();
  }catch{}
 }
 for(const type of ['audit-starred','storage','pageshow'])window.addEventListener(type,syncTags);
 if(picked.size)for(const b of directory.get(linked).chips)b.setAttribute('aria-pressed','true');
 renderAuthors();
