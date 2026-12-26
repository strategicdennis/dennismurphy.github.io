// Small author directory shared by the online and offline source tables.
// A provisional credit is scoped to a single cited title, never just a surname.
function sourcePeople(db,body,scope,sharedRows,onChange){
 const shared=!!sharedRows, tools=document.createElement('div'), rows=shared?db.common:db.entries;
 const header=body.closest('.table-wrap');
 tools.className='sa-tools';
 header.before(tools);
 tools.innerHTML=`<div class="sa-head">
 <label>Look for<select class="sa-role"><option value="source">Cited authors &amp; organizations</option><option value="paper">Authors of citing papers</option></select></label>
 <label>Find a name<input class="sa-find" type="search" placeholder="Name, variant, ID or ORCID" autocomplete="off"></label>
 <button type="button" class="sa-starred" aria-pressed="false">Tagged</button>
 <label>Match<select class="sa-how"><option value="any">Any selected</option><option value="all">All selected</option></select></label>
 <label>Cited identity evidence<select class="sa-level"></select></label>
 <button type="button" class="sa-clear" hidden>Clear authors</button>
 </div>
 <div class="sa-picks"></div>
 <div class="sa-help">Select a name to filter. ★ saves it in this browser. Counts cover ${shared?'shared works':'audit entries'} before other filters.</div>
 <details><summary>How author matches work</summary>
 <p>Source tags come from the credit printed before a title or from a matching publication record. They include organizations and outlets. A row can cite several works. “All selected” looks for names in the same ${shared?'work':'row'}. For citing authors, all names must appear on one paper.</p>
 <p>“Byline only” keeps a short or ambiguous name attached to that title. It does not establish anyone’s identity. Other names can also be shared by different people. Some citations omit authors or shorten coauthor lists. An untagged entry may be an uncited claim, an update, or a source without a clear byline.</p>
 <p>Open the evidence line under a citation for its record IDs and sources. A byline can establish who was credited while still leaving namesakes unresolved. Identity evidence requires a work-specific link to a profile, affiliation, researcher identifier or corroborating publication history. A profile shown in search represents a candidate for that name. The row states what was supported for that work. Affiliation labels separate credits when the same name appears in different settings. A change of employer alone does not prove that two people are different.</p>
 <p>Evidence comes from publisher and institutional pages, Crossref DOI records, OpenAlex, arXiv, DBLP and linked researcher profiles. The audit compares titles and credited names. A shared surname alone cannot establish a match. Checks include recurring coauthors, affiliations and ORCIDs where available. An index may contain errors or list only some contributors.</p>
 <p>“Needs review” includes unresolved, incomplete and mixed citations. The “Some identity evidence” filter is a subset of those records. Uncited claims, updates, private notes and institutional credits have separate filters.</p>
 <p>IDs are stable tags for this edition. An ID for an ambiguous byline identifies the credit on that work. Counts refer to records before other filters. Multiple-source rows can have partial evidence. These labels are independent of the audit’s assessment of a claim.</p>
 </details>
 <div class="sa-message" role="status"></div><div class="sa-results" hidden></div>`;
 const $=s=>tools.querySelector(s),find=$('.sa-find'),role=$('.sa-role'),how=$('.sa-how'),
  clear=$('.sa-clear'),picks=$('.sa-picks'),results=$('.sa-results'),saved=$('.sa-starred'),message=$('.sa-message');
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const fmt=n=>n.toLocaleString('en-US'),fold=s=>s.normalize('NFKD').toLowerCase().replace(/[ł]/g,'l').replace(/\p{M}|[’'‘“.,”]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const review=(k,j)=>shared?db.commonReview[j]:db.reviews[k][j];
 const level=$('.sa-level');
 const labels=['No source cited','Update or explanatory note','Missing or unparsed byline','Short or ambiguous byline','Institution / outlet only','Name only','Matched within audit','External byline','Identity evidence for all people','Multiple sources · review','Private or unattributed note'];
 const countsByLevel=labels.map(()=>0);
 const partial=r=>r[0]!==8&&r.some((p,i)=>i>0&&db.proofs[p][2].length);
 let some=0;
 for(const list of (shared?[db.commonReview]:scope.map(k=>db.reviews[k])))for(const r of list){countsByLevel[r[0]]++;if(partial(r))some++}
 const total=countsByLevel.reduce((x,y)=>x+y,0);
 level.add(new Option('All records · '+fmt(total),''));
 const reviewable=r=>![0,1,4,8,10].includes(r[0]);
 const open=countsByLevel.reduce((s,n,i)=>s+(reviewable([i])?n:0),0);
 if(open)level.add(new Option('Needs review · '+fmt(open),'review'));
 if(some)level.add(new Option('Some identity evidence · '+fmt(some),'partial'));
 for(const i of [8,7,6,5,3,2,9,4,0,1,10])if(countsByLevel[i])level.add(new Option(labels[i]+' · '+fmt(countsByLevel[i]),String(i)));
 const reason=['The audit marks this as uncited.','This entry is an update or an explanatory note.','No reliable author tag could be extracted. The cited work may still have a byline.','At least one credit is incomplete or could refer to more than one person.','The identified credits are organizations or outlets. This does not rule out a personal byline.','A name was recorded without independent confirmation of identity.','A corresponding work in the audit supplies a byline.','An external record supports the byline. At least one identity needs further evidence.','Every indexed personal credit has evidence for this work.','This row groups several citations. Evidence applies only to the individual works shown.','The note identifies no public author.'];
 function external(target,url,text){
  if(!url)return;
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=text+' ↗';
  target.append(' ',a);
 }
 function showProof(el){
  if(el.children.length>1)return;
  const k=el.dataset.paper,j=+el.dataset.entry;
  const [s,...refs]=review(k,j);
  const summary=document.createElement('p');summary.textContent=reason[s];el.append(summary);
  const rendered=new Set();
  function person(i,verified,detail){
   rendered.add(i);
   const row=document.createElement('div');
   row.textContent=name(i)+' · '+db.ids[i]+' · '+(db.orgs[i]?'Institution / outlet':verified?'Identity supported':context(i)?'Provisional byline':'Identity unverified');
   if(detail){
    const [,link,aff,orcid,bio]=detail;
    if(aff)row.append(' · '+aff);
    external(row,db.evidence[link],'Author record');
    if(orcid)external(row,'https://orcid.org/'+orcid,orcid);
    external(row,db.evidence[bio],'Publication history');
   }
   el.append(row);
  }
  for(const r of refs){
   const [kind,url,ok,more,aux,credits,title]=db.proofs[r];
   const head=document.createElement('p');head.textContent=title+' · '+kind;
   external(head,db.evidence[url],'Work');external(head,db.evidence[aux],'OpenAlex');el.append(head);
   credits.forEach((i,pos)=>person(i,ok.includes(pos),more.find(x=>x[0]===pos)));
  }
  for(const i of shared?rows[j]:rows[k][j].slice(1))if(!rendered.has(i))person(i,false);
 }
 body.addEventListener('toggle',e=>{if(e.target.matches('.sa-evidence[open]'))showProof(e.target)},true);
 level.onchange=()=>{render();onChange()};
 const active=new Set(),storage='sourceaudit.26.12.26.authorStars.v1';
 const tag=i=>db.names[i].join('\n'),name=i=>db.names[i][0],context=i=>db.names[i][1];
 let starred=false,stars=new Set(),ranking=[],counts=new Map(),limit=12,volatile=false;
 function read(){
  if(volatile)return;
  try{const a=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(a))stars=new Set(a)}
  catch{volatile=true}
 }
 read();
 function count(ids){for(const i of ids)counts.set(i,(counts.get(i)||0)+1)}
 function prepare(){
  counts=new Map();
  if(shared){
   for(let j=0;j<rows.length;j++){
    const ids=role.value==='source'?rows[j]:new Set(sharedRows[j].cites.flatMap(c=>db.papers[c.p]));
    count(ids);
   }
  }else for(const k of scope){
   if(role.value==='source')for(const item of rows[k])count(item.slice(1));
   else for(const i of db.papers[k])counts.set(i,(counts.get(i)||0)+rows[k].length);
  }
  ranking=[...counts.keys()].map(i=>({i,words:' '+fold([name(i),db.ids[i],db.records[name(i)]?.orcid,...(!context(i)&&db.records[name(i)]?.variants||[])].join(' '))}));
  ranking.sort((a,b)=>counts.get(b.i)-counts.get(a.i)||Number(!!context(a.i))-Number(!!context(b.i))||name(a.i).localeCompare(name(b.i)));
 }
 function matches(ids){
  if(starred)return ids.some(i=>stars.has(tag(i)));
  if(!active.size)return true;
  if(how.value==='all'){for(const i of active)if(!ids.includes(i))return false;return true}
  return ids.some(i=>active.has(i));
 }
 function match(k,j){
  if(level.value!==''){
   const r=review(k,j);
   if(level.value==='partial'?!partial(r):level.value==='review'?!reviewable(r):r[0]!==Number(level.value))return false;
  }
  if(!active.size&&!starred)return true;
  if(role.value==='paper')return shared?sharedRows[j].cites.some(c=>matches(db.papers[c.p])):matches(db.papers[k]);
  return matches(shared?rows[j]:rows[k][j].slice(1));
 }
 function button(t,cls,fn){
  const el=document.createElement('button');el.type='button';el.textContent=t;el.className=cls;el.onclick=fn;return el;
 }
 function item(i,picked=false){
  const card=document.createElement('div'),n=name(i),work=context(i),record=!work&&db.records[n],
   starredHere=stars.has(tag(i)),num=counts.get(i),label=n+(work?' · Byline only':'');
  card.className='sa-card';
  const star=button(starredHere?'★':'☆','sa-star',()=>{
   read();
   if(starredHere)stars.delete(tag(i));else stars.add(tag(i));
   try{localStorage.setItem(storage,JSON.stringify([...stars]))}catch{volatile=true}
   const mustUpdate=starred;
   if(!ranking.some(x=>stars.has(tag(x.i))))starred=false;
   render();if(mustUpdate)onChange();
   window.dispatchEvent(new CustomEvent('audit-starred',{detail:tools}));
   ((picked?picks:results).querySelector('[data-star="'+i+'"]')||find).focus({preventScroll:true});
  });
  star.dataset.star=i;star.setAttribute('aria-pressed',String(starredHere));
  star.title=(starredHere?'Untag ':'Tag ')+label+(work?' · '+work:'');star.setAttribute('aria-label',star.title);
  const pick=button(label+(picked?'  ×':'  ·  '+fmt(num)),'sa-pick',()=>select(i));
  pick.setAttribute('aria-pressed',String(active.has(i)));
  pick.setAttribute('aria-label',(active.has(i)?'Remove ':'Filter by ')+n+(work?' · '+work:''));
  card.append(star,pick);
  const hint=document.createElement('small');
  hint.textContent=work||[record?.variants?'Also listed as '+record.variants.join(', '):'',record?.note].filter(Boolean).join(' · ');
  hint.append((hint.textContent?' · ':'')+db.ids[i]);
  if(record?.orcid){
   external(hint,'https://orcid.org/'+record.orcid,record.orcid);
   external(hint,record.proof,'ID source');
  }
  const url=!work&&(record?.url||db.links[i]);
  if(url){
   const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=record?.url?'Name record ↗':'Example work ↗';
   hint.append(' ',a);
   if(record?.earlier)external(hint,record.earlier,'Other record');
  }
  if(hint.textContent)card.append(hint);
  return card;
 }
 function suggest(){
  if(results.hidden)return;
  const terms=fold(find.value).split(' ').filter(Boolean);
  const list=ranking.filter(({i,words})=>terms.length?terms.every(t=>words.includes(' '+t)):!starred||stars.has(tag(i)));
  const head=document.createElement('small');
  head.textContent=terms.length?fmt(list.length)+' matching tags':starred?'Tagged names':'Most frequent credits';
  results.replaceChildren(head);
  for(const {i} of list.slice(0,limit))results.append(item(i));
  if(list.length>limit)results.append(button('Show more names','sa-more',()=>{
   const start=limit;limit+=30;suggest();results.querySelectorAll('.sa-pick')[start].focus();
  }));
  if(!list.length)results.append(' · Try a surname, a shorter spelling or the other author list.');
 }
 function render(){
  const total=ranking.reduce((v,{i})=>v+Number(stars.has(tag(i))),0);
  saved.disabled=!total;saved.textContent='Tagged ('+fmt(total)+')';saved.setAttribute('aria-pressed',String(starred));
  clear.hidden=!level.value&&!active.size&&!starred&&!find.value;
  if(active.size<2)how.value='any';
  how.disabled=active.size<2;
  picks.replaceChildren(...[...active].map(i=>item(i,true)));
  message.textContent=volatile?'Stars may only last for this session.':'';
  suggest();
 }
 function select(i){
  if(active.has(i))active.delete(i);else active.add(i);
  starred=false;find.value='';results.hidden=true;limit=12;render();onChange();find.focus({preventScroll:true});
 }
 function reset(){
  active.clear();starred=false;results.hidden=true;find.value='';limit=12;
 }
 role.onchange=()=>{reset();prepare();render();onChange()};
 how.onchange=onChange;
 clear.onclick=()=>{level.value='';reset();render();onChange()};
 saved.onclick=()=>{const next=!starred;reset();starred=next;results.hidden=!next;render();onChange()};
 find.oninput=()=>{results.hidden=false;limit=12;results.scrollTop=0;clear.hidden=!level.value&&!find.value&&!starred&&!active.size;suggest()};
 find.onclick=()=>{results.hidden=false;suggest()};
 find.onkeydown=e=>{
  if(e.key==='Enter'||e.key==='ArrowDown'){
   e.preventDefault();results.hidden=false;suggest();const first=results.querySelector('.sa-pick');
   if(e.key==='Enter')first?.click();else first?.focus();
  }
 };
 tools.addEventListener('keydown',e=>{if(e.key==='Escape'){results.hidden=true;find.focus()}});
 document.addEventListener('click',e=>{if(!e.composedPath().includes(tools))results.hidden=true});
 const resync=()=>{const refresh=starred;read();if(starred&&!ranking.some(({i})=>stars.has(tag(i)))){starred=false;results.hidden=true}render();if(refresh)onChange()};
 window.addEventListener('storage',e=>{if(e.key===storage)resync()});
 window.addEventListener('pageshow',e=>{if(e.persisted)resync()});
 window.addEventListener('audit-starred',e=>{if(e.detail!==tools)resync()});
 body.addEventListener('click',e=>{
  const b=e.target.closest('[data-credit]');
  if(!b)return;
  if(role.value!=='source'){reset();role.value='source';prepare()}
  select(+b.dataset.credit);tools.scrollIntoView({block:'start'});
 });
 function tags(k,j){
  const ids=shared?rows[j]:rows[k][j].slice(1);
  const result=review(k,j),state=result[0];
  const proof='<details class="sa-evidence" data-paper="'+esc(k||'')+'" data-entry="'+j+'"><summary>'+labels[state]+(partial(result)?' · Partial identity evidence':'')+'</summary></details>';
  if(!ids.length)return proof;
  const chip=i=>'<button type="button" data-credit="'+i+'" aria-pressed="'+(role.value==='source'&&active.has(i))+'"'+(context(i)?' title="'+esc(context(i))+'"':'')+'>'+esc(name(i))+(context(i)?' <small>· Byline only</small>':'')+'</button>';
  return '<div class="sa-tags">'+ids.slice(0,4).map(chip).join(' ')+(ids.length>4?'<details><summary>+'+(ids.length-4)+' more</summary>'+ids.slice(4).map(chip).join(' ')+'</details>':'')+'</div>'+proof;
 }
 prepare();render();
 return {tags,match,active:()=>!!level.value||!!active.size||starred,reset(){level.value='';reset();render()}};
}
