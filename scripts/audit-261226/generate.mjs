import {validateIdentities} from './verify-identities.mjs';
import {authorLinks} from './authors.mjs';
import {orderScript} from './bibliography.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {markup as a,script as j,cut,strip,sect,items,intro,between,keys,seq,P,S,B,DOCTYPE,DOCTYPE_ORDER,data,rows,SHARED,collections} from './parse.mjs';
const dest=process.argv[3], here=path.dirname(fileURLToPath(import.meta.url));
const ed='sourceaudit26.12.26', base='/technologyandsecurity/', R=base+ed+'/', H=base+ed+'.html', arc='https://github.com/strategicdennis/dennismurphy.github.io/releases/download/sourceaudit-2026-12-26-r8/sourceaudit26.12.26.html';
const list=[
 ['papers-covered','papers_covered','Papers covered','Filter, chart and export 1,718 Chicago citations.'],
 ['how','methodology','How the audit works','Review the checks, status labels and limitations.'],
 ['byPaper','results_by_paper','Results by paper','Compare citation counts and findings.'],
 ['examined','examined','Examined, but not audited','Read summaries of 19 additional works.'],
 ['arguments','arguments','The papers’ arguments','Explore arguments, evidence and methods.'],
 ['themes','themes','Common threads','Follow 45 themes across the literature.'],
 ['disagree','disagreements','Where the papers disagree','Compare competing interpretations.'],
 ['authors','authors','Authors','Find 196 author profiles and 3 provisional memos.'],
 ['institutions','institutions','Institutions','Browse 72 frequently cited institutions.'],
 ['sources','all_sources','All sources','Search 68,589 entries and filter by status.'],
 ['shared','shared_sources','Shared sources','Trace works cited by multiple papers.'],
 ['fix','priority_fixes','What to fix first','Review the most important issues in each paper.'],
 ['notes','textual_issues','Smaller textual issues','Find citation slips and typos in 1,709 papers.'],
 ['additions','suggested_additions','Possibly useful additions','Explore further reading for 1,708 papers.']
];
const urls=Object.fromEntries(list.map(([id,file])=>[id,R+file+'.html'])), titles=Object.fromEntries(list.map(([id,,t])=>[id,t]));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const slug=t=>strip(t).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').slice(0,52).replace(/^_|_$/g,'');
const num=n=>n.toLocaleString('en-US');
const save=(u,s)=>{assert(u.startsWith(base));let f=path.join(dest,u.slice(1));fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const paper={},codes={},target={...urls,'provisional-authors':urls.authors+'#provisional-authors','doctype-note':urls.arguments+'#doctype-note',tally:urls.byPaper,coveredList:urls['papers-covered']};
const cat={},stats={ok:0,fix:0,bad:0,unk:0},st=Object.keys(stats);
const used=new Set();
function unique(dir,t,i){
 let stem=R+dir+'/'+(slug(t)||'item'), url=stem+'.html';
 if(used.has(url))url=stem+'_'+i+'.html';
 assert(!used.has(url));used.add(url);return url
}
keys.forEach((k,i)=>{
 const it=items.arguments[i],code=it.content.match(/class="arg ([^"]+)"/)[1].toLowerCase();
 assert(!codes[code]);codes[code]=k;
 const url=unique('papers',P[k].title,i+4);
 target['arg-'+k]=url+'#arg-'+k;
 paper[k]={url,arguments:it};
 const counts=[0,0,0,0];
 for(const r of rows[k])if(r.fn!==undefined){assert(st.includes(r.st));counts[st.indexOf(r.st)]++;stats[r.st]++}
 cat[k]={...P[k],url,counts,type:DOCTYPE[k]?.[0]||'',n:counts.reduce((x,y)=>x+y,0)};
});
for(const id of ['fix','notes','additions'])for(const it of items[id]){
 const k=codes[it.header.match(/class="([^"]+)"/)[1]];assert(k&&!paper[k][id]);paper[k][id]=it;it.key=k;
}
for(const it of items.examined){const id=it.content.match(/id="([^"]+)"/)[1];target[id]=urls.examined+'#'+id}
for(const id of ['q','count','paperSel','rows','openPapers','closePapers'])target[id]=urls.sources;
target.sharedRows=urls.shared;target.typeFilter=target.toggleArgs=urls.arguments;
// Preserve links in prose and embedded HTML, including original fragment identifiers.
let references=0;
function rewrite(s){return s.replace(/href=(["'])#([^"'<> ]+)\1/g,(_,q,id)=>{assert(target[id],'Unmapped link '+id);references++;return 'href="'+target[id]+'"'})}
const banner=cut(a,'<h1>','<details class="about"'),footer=cut(a,'<footer>','</footer>')+'</footer>';
const fonts=cut(a,'<link rel="preconnect"','<style>');
const originalCSS=cut(a,'<style>','</style>').slice(7);
const lib=x=>fs.readFileSync(path.join(here,x),'utf8');
save(R+'edition.css',originalCSS+'\n'+lib('edition.css'));
save(R+'edition.js',lib('edition.js'));
save(R+'explore.js',orderScript);
const helper=cut(j,'function fnCount','const tbody=')+'\n'+cut(j,'function rowHTML','function narrowed');
save(R+'sources.js','const S='+JSON.stringify(S)+',B='+JSON.stringify(B)+';\n'+helper+'\n'+lib('source-people.js')+'\n'+lib('sources.js'));
const credits=JSON.parse(cut(j,'const AUDIT_NAMES=',';\n// End credit data').slice('const AUDIT_NAMES='.length));
validateIdentities(credits);
save(R+'source-tags-v8.json',JSON.stringify(credits));
assert.equal(credits.common.length,SHARED.length);
function paperCredits(k){
 const names={},links={},records={},ids={},orgs={},proofs={},evidence={},entries=credits.entries[k];
 const audit=credits.reviews[k];
 for(const [, ...refs]of audit)for(const r of refs){
  const p=proofs[r]=credits.proofs[r];
  for(const ref of [p[1],p[4],...p[3].flatMap(x=>[x[1],x[4]])])if(ref>=0)evidence[ref]=credits.evidence[ref];
 }
 const use=i=>{
  const rec=credits.names[i];assert(rec);
  names[i]=rec;ids[i]=credits.ids[i];if(credits.orgs[i])orgs[i]=1;
  if(credits.links[i])links[i]=credits.links[i];
  if(credits.records[rec[0]])records[rec[0]]=credits.records[rec[0]];
 };
 credits.papers[k].forEach(use);
 entries.forEach(row=>row.slice(1).forEach(use));
 assert.deepEqual(entries.map(row=>row[0]),Array.from(rows[k].filter(r=>r.fn!==undefined),r=>r.st));
 return {ids,orgs,proofs,evidence,reviews:{[k]:audit},names,links,records,entries:{[k]:entries},papers:{[k]:credits.papers[k]}};
}
const pages=new Map(), links=new Set();
const anchor=(url,t,cls='')=>`<a class="${cls}" href="${url}">${t}</a>`;
const menu=list.map(([id,,t])=>anchor(urls[id],t)).join('');
const search=`<form class="global" action="${R}search.html"><label class="sr" for="lookup">Search the collection</label><input name="q" id="lookup" placeholder="Search papers, themes, authors and institutions" type="search" required><button>Search</button></form>`;
const nav=`<div class="mast"><div class="bar">${anchor(H,'<span class="book" aria-hidden="true"></span> Source audit','brand')}<span class="edition">26 DEC 2026</span><div class="links">${anchor(urls['papers-covered'],'Papers') }${anchor(urls.themes,'Themes')}${anchor(urls.sources,'Sources')}${anchor(R+'search.html','Search')}</div><details class="menu"><summary>Sections</summary><nav>${menu}${anchor(base+'sourceaudit.html','All editions')}</nav></details></div></div>`;
const tools=`<div class="tools"><button data-open="1">Expand all</button><button data-open="0">Collapse all</button><button data-print>Print</button></div>`;
function page(url,title,body,{parent='',id='',kind='',key='',tool=false,extra='',desc=''}={}){
 assert(!pages.has(url),url);
 const crumb=`<div class="crumb">${anchor(H,'Overview')}${parent?' / '+anchor(urls[parent],titles[parent]):''} / ${parent?'Reading view':esc(title)}</div>`;
 const pageHTML=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Source audit · 26 December 2026</title>${fonts}<link rel="stylesheet" href="${R}edition.css?bib=8">
<script defer src="${R}edition.js${id==='papers-covered'?'?bib=4':''}"></script>${extra}</head>
<body data-root="${R}" data-kind="${kind}" data-key="${key}"><a href="#main" class="skip">Skip to content</a>${nav}
<main id="main" class="wrap">${url===H?'':crumb+'<h1>'+esc(title)+'</h1>'}${desc?'<p class="subtitle">'+desc+'</p>':''}${tool?tools:''}
${rewrite(body)}
${footer}<div class="foot">${anchor(H,'Edition overview')}${anchor(urls.how,'Methodology')}${anchor(arc,'Download single-file HTML')}${anchor(base+'sourceaudit.html','All editions')}</div></main></body></html>`;
 for(const m of pageHTML.matchAll(/(?:href|src|action)="(\/technologyandsecurity\/[^"]+)"/g))links.add(m[1]);
 const ids=new Set([...pageHTML.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]));
 pages.set(url,ids);save(url,pageHTML)
}
const total=Object.values(stats).reduce((a,b)=>a+b,0);
assert.equal(total,68589);assert.equal(keys.length,1718);assert.equal(new Set(keys).size,1718);assert.equal(SHARED.length,7112);
const tally=`<div class="metrics">${st.map(k=>`<a href="${urls.sources}?status=${k}"><strong>${num(stats[k])}</strong><span><i class="dot ${k}"></i>${S[k]}</span></a>`).join('')}</div>`;
const shelves=[['Research collection',0,4],['Literature analysis',4,7],['People and organizations',7,9],['Source auditing',9,14]];
const home=`<section class="hero"><div class="eyebrow">Research collection &nbsp; / &nbsp; 26 December 2026</div><h1>AI, nuclear risk,<br>and geopolitics</h1><p>Explore <b>1,718 papers</b> and the checks behind <b>68,589 source entries</b>.</p>${search}<div class="under">${anchor(urls.sources,'Search inside source entries →')}</div></section>
${tally}
<div class="shelves">${shelves.map(([label,b,e])=>`<section><h2>${label}</h2>${list.slice(b,e).map(([id,,t,d])=>anchor(urls[id],`<strong>${t}</strong><span>${d}</span>`,'shelf')).join('')}</section>`).join('')}</div>
<details class="about prose context"><summary>Scope and introduction</summary>${banner.replace(/<h1>(.*?)<\/h1>/,'<h2>$1</h2>')}</details>`;
page(H,'AI, nuclear risk, and geopolitics',home,{kind:'home'});
save(R+'anchors.json',JSON.stringify(target));
page(base+'sourceaudit.html','Source audit editions',`<section class="prose"><h2>26 December 2026</h2><p>AI, nuclear risk, and geopolitics · 1,718 papers · 68,589 source entries</p><p>${anchor(H,'Browse the multipage edition →')}</p><p>${anchor(arc,'Download the revised single-file dashboard')}</p><h2>Change log</h2><p>This edition separates the original dashboard into linked pages and loads source records on demand. Four working papers have been set aside pending publication in both the online and offline editions. The research notes retain their arguments with general attributions. Papers covered includes an annotated Chicago bibliography, filters, charts and Word export.</p></section>`);
const filter=`<div class="filterline"><input class="search" id="filter" type="search" placeholder="Filter this list" aria-label="Filter this list"><span role="status" id="matches"></span></div>`;
const panel=(id,html,opts={})=>page(urls[id],titles[id],html,{id,...opts});
const summary=(label,h)=>h?`<details class="about context prose"><summary>${label}</summary>${h}</details>`:'';
panel('how','<article class="prose">'+sect.how+'</article>');
panel('examined','<article class="prose">'+sect.examined+'</article>',{tool:true});
const index=[];
function indexRow(t,u,detail,group){index.push([strip(t),u,strip(detail),group])}
for(const [id,,t,d] of list)indexRow(t,urls[id],d,'Section');
let n=0;
for(const [label,cs] of collections){
 for(const k of cs){
  const p=cat[k];assert(p&&!p.group);p.group=strip(label);
  n++;
  indexRow(p.title,p.url,p.sub+' · '+p.group+' · '+p.type,'Paper')
 }
}
assert.equal(n,keys.length);
const listing=sect['papers-covered'];
assert.equal((listing.match(/class="citation"/g)||[]).length,keys.length);
target['bibliography-app']=urls['papers-covered']+'#bibliography-app';
panel('papers-covered',listing.replace('class="bib-query"','id="filter" class="bib-query"').replace('class="bib-count"','id="matches" class="bib-count"'),{extra:'<script defer src="'+R+'explore.js?bib=8"></script>'});
panel('byPaper',tally+filter+`<div class="tally-wrap"><table class="tally-table"><thead><tr><th>Paper</th><th>Entries</th>${st.map(k=>'<th>'+S[k]+'</th>').join('')}</tr></thead><tbody>${seq.map(k=>`<tr data-entry><th scope="row">${anchor(cat[k].url,cat[k].name)}</th>${[cat[k].n,...cat[k].counts].map((v,i)=>'<td>'+anchor(urls.sources+'?paper='+encodeURIComponent(k)+(i?'&amp;status='+st[i-1]:''),num(v))+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`);

const short=(s,n=240)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
const section=(id,s)=>`<section id="${id}" class="reading prose">${s}</section>`;
function row(u,t,d='',part='',type=''){
 return `<div class="record" data-entry data-type="${esc(type)}"><div>${anchor(u,t,'recordlink')}${d?'<p>'+esc(d)+'</p>':''}</div>${part?'<button type="button" class="view" aria-expanded="false" data-frag="'+part+'">Read here</button>':''}</div>`;
}
for(const id of ['themes','authors','institutions']){
 const group=items[id];let h=summary('Introduction and scope',intro[id])+filter;
 const groupName={themes:'Theme',authors:'Author',institutions:'Institution'}[id];
 for(const [i,it] of group.entries()){
  let title=it.title,dis=id==='themes'&&i===45;
  let url=dis?urls.disagree:unique(id,id==='themes'?String(i+1).padStart(2,'0')+'_'+title.replace(/^\d+\.\s*/, ''):title,i);
  const abstract=short(strip(it.content.match(/<p(?: [^>]*)?>([\s\S]*?)<\/p>/)?.[1]||''));
  if(i&&it.pre)h+=it.pre;
  it.page=url;
  const prov=it.content.includes('class="sub prov"');
  h+=row(url,esc(title),abstract,'memo');
  indexRow(title,url,abstract,prov?'Provisional author':groupName);
  page(url,title,section('memo',it.content.replace('<details ','<details open '))+anchor(urls[id],'← '+titles[id],'back'),{parent:id,tool:true,desc:prov?'Provisional memo':''})
 }
 panel(id,h,{tool:true,kind:'directory'})
}
let shard={},size=0,part=0,count=0;
const flush=()=>{if(size){save(R+'data/'+part+'.json',JSON.stringify(shard));shard={};size=0;part++}};
function adjust(r){
 const v={...r};
 for(const k of ['src','use','chk','sec','u','w'])if(typeof v[k]==='string')v[k]=rewrite(v[k]);
 return v
}
for(const k of keys){
 const block=rows[k].map(adjust),len=JSON.stringify(block).length;
 if(size+len>790000)flush();
 cat[k].part=part;shard[k]=block;size+=len;count+=block.length;
}
flush();assert.equal(count,data.length-keys.length);
const shared=SHARED.map(r=>({...adjust(r),cites:r.cites.map(c=>{assert(cat[c.p]);return adjust(c)})}));
save(R+'shared.json',JSON.stringify(shared));
save(R+'catalog.json',JSON.stringify({cat,seq}));
const extra=`<script defer src="${R}sources.js?v=8"></script>`;
const pager=`<div class="pager"></div>`;
const audit=sect.sources.replace('<div class="table-wrap">',pager+'<div class="table-wrap">')+pager;
panel('sources',audit,{kind:'sources',extra,desc:'Choose a paper or search the full audit. A collection-wide text search scans every source file. Results appear as they arrive.'});
panel('shared',sect.shared.replace('<div class="table-wrap">',filter+pager+'<div class="table-wrap">').replace('<div class="prose">',pager+'<div class="prose">'),{kind:'shared',extra});
const tabs=['arguments','fix','notes','additions'];
for(const [i,k] of keys.entries()){
 const p=cat[k],parts=tabs.filter(id=>paper[k][id]);
 const chips=parts.map(id=>anchor(p.url+'#'+id,id==='arguments'?'Argument':titles[id])).join('')+anchor(p.url+'#audit','Source audit ('+p.n+')');
 let h=`<div class="paperlinks">${chips}</div>${authorLinks(k,urls['papers-covered'])}`;
 for(const id of parts){
  const it=paper[k][id];
  h+=section(id,(id==='arguments'?'':'<h2>'+titles[id]+'</h2>')+it.content.replace('<details ',id==='arguments'?'<details open ':'<details '));
 }
 const paperAudit=audit.replace(/<label class="selwrap"[\s\S]*?<\/label>\s*<span class="sep"[^>]*><\/span>/,'<select id="paperSel" hidden></select>');
 h+=' <section id="audit"><h2>Source audit</h2>'+anchor(urls.sources+'?paper='+k,'View in all sources →')+paperAudit+'</section>';
 h+=`<div class="foot">${i?anchor(cat[keys[i-1]].url,'← Previous paper'):''}${anchor(urls['papers-covered'],'All papers')}${i+1<keys.length?anchor(cat[keys[i+1]].url,'Next paper →'):''}</div>`;
 const datum=JSON.stringify({cat:{[k]:p},seq:[k],credits:paperCredits(k)}).replaceAll('<','\\u003c');
 page(p.url,strip(p.title),h,{parent:'papers-covered',desc:p.sub+' · '+esc(p.group),tool:true,kind:'paper',key:k,extra:'<script type="application/json" id="datum">'+datum+'</script>'+extra});
}
for(const id of tabs){
 const args=id==='arguments';
 let h=args?summary('How to read the summaries and document types',intro.arguments.split('<p class="toggle-row">')[0])+`<div id="typeFilter" class="type-filter"><button class="chip tf" aria-pressed="true" data-t="">All types (1718)</button>${DOCTYPE_ORDER.map(t=>{let n=keys.filter(k=>cat[k].type===t).length;return n?`<button class="chip tf" data-t="${esc(t)}" aria-pressed="false">${t} (${n})</button>`:''}).join('')}</div>`:'';
 h+=filter;
 for(const [i,it] of items[id].entries()){
  let k=args?keys[i]:it.key,p=cat[k];
  h+=row(p.url+'#'+id,esc(args?strip(p.title):it.title),args?strip(it.header.split('class="arg-thesis">')[1]||p.sub):strip(p.title),id,p.type);
 }
 panel(id,h,{tool:true,kind:'directory'})
}
save(R+'search.json',JSON.stringify(index));
page(R+'search.html','Search the collection',search+'<p class="subtitle">Find papers, topics, authors, institutions and sections. '+anchor(urls.sources,'Search inside citation checks →')+'</p><p id="matches" role="status"></p><div id="results"></div>',{kind:'search'});
for(const link of links){
 const [url,fragment]=link.split('?')[0].split('#');
 if(!pages.has(url))assert(fs.existsSync(path.join(dest,url.slice(1))),link);
 if(fragment)assert(pages.get(url)?.has(fragment),link)
}
for(const url of Object.values(target)){
 const [p,id]=url.split('#');assert(pages.has(p)&&(!id||pages.get(p).has(id)),url)
}
for(const k of keys){
 const p=cat[k],html=fs.readFileSync(path.join(dest,p.url.slice(1)),'utf8');
 for(const id of tabs)if(paper[k][id])assert(html.includes(rewrite(paper[k][id].content.replace('<details ',id==='arguments'?'<details open ':'<details '))),k+' '+id)
}
// Validate the reading pages and shared works against the parsed original.
for(const id of ['themes','authors','institutions'])for(const it of items[id]){
 const html=fs.readFileSync(path.join(dest,it.page.slice(1)),'utf8');
 assert(html.includes(rewrite(it.content.replace('<details ','<details open '))),it.title)
}
const sharedFile=fs.readFileSync(path.join(dest,R.slice(1),'shared.json'),'utf8');
assert.equal(sharedFile,JSON.stringify(shared));
assert.equal(pages.size,2051);
assert.equal(new Set(seq).size,1718);
assert.deepEqual(st.map(k=>stats[k]),[59175,6438,127,2849]);
let verified=0;
for(let i=0;i<part;i++){
 const file=JSON.parse(fs.readFileSync(path.join(dest,R.slice(1),'data',i+'.json')));
 for(const [k,blocks] of Object.entries(file)){
  assert.equal(cat[k].part,i);assert.equal(JSON.stringify(blocks),JSON.stringify(rows[k].map(adjust)));verified+=blocks.filter(r=>r.fn!==undefined).length
 }
}
assert.equal(verified,total);
console.log({pages:pages.size,links:links.size,part,verified,stats,shared:shared.length,sections:Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.length]))});
