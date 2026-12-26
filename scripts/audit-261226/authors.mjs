import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// These files preserve credit order. Keep spelling corrections and identity
// decisions here, independent of citation formatting and bibliography sort.
const data=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const short=data('bylines.json'),full=data('full-bylines.json'),notes=data('name-records.json');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const overrides={
 "yln": {
  "Yi Zeng": "Yi Zeng · Virginia Tech"
 },
 "ygn": {
  "Yi Zeng": "Yi Zeng · Chinese Academy of Sciences"
 }
};
const aliases=new Map();
for(const [key,record] of Object.entries(notes)){
 for(const variant of record.variants||[]){
  if(variant==='Yi Zeng')continue; // affiliation is required
  assert(!aliases.has(variant),variant);
  aliases.set(variant,key);
 }
 if(record.url)assert(record.url.startsWith('https://'));
}
const index=new Map();
for(const [id,raw] of [...Object.entries(short),...Object.entries(full).map(([k,v])=>[k,v.names])]){
 assert(!index.has(id),id);
 const names=new Set();
 for(const name of raw){
  assert(name&&name.trim()===name&&!/et al$/.test(name),name);
  const key=overrides[id]?.[name]||aliases.get(name)||name;
  assert(key!=='Yi Zeng',id);
  assert(!names.has(key)||(id==='ypt'&&['Shaun Lindsay','Shuqiang Zhang'].includes(key)),key);
  names.add(key);
 }
 index.set(id,[...names]);
}
const distinct=new Set([...index.values()].flat());
for(const name of Object.keys(notes))assert(distinct.has(name),name);
assert.equal(index.size,1718);
assert.equal(distinct.size,3149);
assert.equal(Object.keys(full).length,36);

export {index as paperAuthors,notes as nameRecords,aliases as variants};
function role(id,i){
 if(['yfb','yjh','ylb'].includes(id))return 'Editor';
 if(i>=({vl:1,fw:2,zlp:2,zlq:2,zsg:1,zsj:1}[id]??Infinity))return 'Contributor';
 if(['yim','yke','yiq'].includes(id))return 'Issuer';
 if(id==='ia')return i===0?'Chair':'Writing team';
 return '';
}
function credits(id,render){
 const names=index.get(id);
 assert(names,id);
 if(!names.length)return '<span>No author listed</span>';
 const items=names.map((name,i)=>render(escape(name),role(id,i),name));
 return items.length<=5?items.join(' '):items.slice(0,4).join(' ')+
  ' <details class="more-credits"><summary>+'+(items.length-4)+' more</summary><div>'+items.slice(4).join(' ')+'</div></details>';
}

export function byline(id,citation){
 const info=full[id];
 assert.equal(!!info,citation.includes('et al.'),id);
 const tags=credits(id,(label,title)=>'<button type="button" data-author="'+label+'" aria-pressed="false">'+label+(title?' <small>· '+title+'</small>':'')+'</button>');
 const source=info?' <a target="_blank" rel="noopener" href="'+escape(info.url)+'">Byline source ↗</a>':'';
 return '<div class="author-line" aria-label="Byline" role="group">'+tags+source+'</div>';
}
export function authorLinks(id,url){
 if(!index.get(id).length)return '';
 return '<div class="author-line" role="group" aria-label="Filter bibliography by author">'+credits(id,(label,title,name)=>
  '<a href="'+url+'?author='+encodeURIComponent(name)+'">'+label+(title?' · '+title:'')+'</a>')+'</div>';
}
export const authorTools=`<section class="author-tools" aria-label="Author filters" data-records="${escape(JSON.stringify(notes))}">
 <div class="author-head">
  <label>Authors &amp; organizations<input type="search" id="author-search" autocomplete="off" placeholder="Find a name or spelling variant" aria-controls="author-hits"></label>
  <button type="button" class="author-saved" aria-pressed="false">Tagged (0)</button>
  <label class="author-mode">Match <select aria-label="Match authors"><option value="any">Any selected</option><option value="all">All selected</option></select></label>
  <button type="button" class="author-clear" hidden>Clear authors</button>
 </div>
 <div class="author-selected"></div>
 <div class="author-hints"><span>Select a name to filter papers. Use the star to tag authors on this device.</span>
 <details><summary>How names are counted</summary>
 <p>Counts show papers in the full bibliography, once per name per paper. Organizations, credited editors and contributors are included. A byline source links to the longer list for citations shortened with “et al.”</p>
 <p>Spelling variants are grouped when the publication record, affiliation or coauthors support a match. Search either spelling to see the shared entry. Identical names are grouped by default unless evidence points to different people or a flagged uncertainty. Tags identify bylines, not a verified head count.</p>
 <p>Stars are stored in this browser. Resetting the filters keeps your stars. Word exports include only the original citations.</p>
 </details></div>
 <div class="author-feedback" role="status"></div>
 <div id="author-hits" hidden></div>
</section>`;
