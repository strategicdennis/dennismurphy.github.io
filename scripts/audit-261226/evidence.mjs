// Freeze the external evidence used by this edition. Builds never depend on
// network access. Match records to works before considering personal identity.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(new URL(f+'.json',import.meta.url),'utf8'));
const {profiles,byline}=read('verified');
const papers=read('publications');
const full=read('full-bylines');
const compact=t=>t.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const base=n=>n.split(' · ')[0];
const family=n=>compact(base(n).replace(/,? (?:Jr\.?|III|IV)$/,'').split(' ').at(-1));
function valid(id){
 if(!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id))return false;
 const digits=id.replaceAll('-','');
 const check=(12-[...digits.slice(0,15)].reduce((x,d)=>(x+Number(d))*2%11,0))%11;
 return digits[15]===String(check===10?'X':check);
}
export function evidence({resolve,org,records,guard,works}){
 const index=new Map(),internal=new Map(),links=[],linkIds=new Map();
 const idFor=url=>{
  if(!url)return -1;
  if(!linkIds.has(url)){guard(url);linkIds.set(url,links.length);links.push(url)}
  return linkIds.get(url);
 };
 const key=(title,n)=>family(n)+'|'+compact(title);
 const profilesByWork=new Map(),registry=new Map();
 for(const [n,rec] of Object.entries(profiles)){
  const {titles,...person}=rec;
  if(person.orcid)assert(valid(person.orcid),n);
  for(const url of [person.url,person.proof])if(url)guard(url);
  records[n]={...records[n],...person};
  for(const t of titles||[])profilesByWork.set(n+'|'+compact(t),rec.url);
 }
 function add(title,people,url,verified=[],more=[],kind='Publisher',paper=''){
  if(!people?.length||compact(title).length<6)return;
  const k=key(title,people[0]),map=paper?internal:index;
  if(!map.has(k))map.set(k,[]);
  const data={people,url,verified,more,kind,paper,title};
  if(url)guard(url);
  map.get(k).push(data);
 }
 for(const [t,[ns,url,ok]]of Object.entries(byline))add(t,ns.map(resolve),url,ok);
 for(const [t,[ns,url]]of Object.entries(works))add(t,ns.map(resolve),url,[] ,[],'Byline');
 for(const [t,ns,url,details,kind,aux] of papers){
  const people=ns.map(resolve);
  if(new Set(people).size!==people.length)continue;
  if(aux)guard(aux);
  const ok=[],more=[];
  for(const [j,profile,affiliation,orcid,verified]of details){
   assert(people[j]);
   if(orcid)assert(valid(orcid),orcid);
   if(verified){
    ok.push(j);
    if(!org(people[j])&&profile){
     if(!registry.has(people[j]))registry.set(people[j],[]);
     registry.get(people[j]).push({profile,orcid,url});
    }
   }
   more.push([j,idFor(profile),affiliation,orcid]);
  }
  add(t,people,url,ok,more,kind);
  if(aux&&index.has(key(t,people[0])))index.get(key(t,people[0])).at(-1).aux=aux;
 }
 // Searchable identifiers are candidates until a particular citation matches.
 for(const [n,refs]of registry){
  if(['John Chen','Yi Zeng'].includes(n))continue;
  const person=records[n]||{},oids=new Set(refs.map(x=>x.orcid).filter(Boolean));
  if(person.orcid)oids.add(person.orcid);
  if(oids.size>1)continue;
  const ref=refs.find(x=>x.orcid)||refs[0];
  if(!person.url&&new Set(refs.map(x=>x.profile)).size===1)person.url=ref.profile;
  if(!person.orcid&&ref.orcid){person.orcid=ref.orcid;person.proof=ref.url}
  if(person.url||person.orcid)records[n]=person;
 }
 function paper(t,ns,k){
  if(!ns?.length)return;
  add(t,ns,full[k]?.url,[],[],'Audit bibliography',k);
 }
 // Repeated full credits in the audit can restore an abbreviated byline.
 // They never qualify as independent corroboration.
 function collect(src,clean,split){
  const m=src.match(/^([^<“”;]{3,190}), (?:“|"|<i>)([^”"<;]{18,200})/);
  if(!m||/\bet al\b/i.test(m[1]))return;
  const ns=split(m[1]).map(resolve);
  if(!ns.length||ns.some(n=>org(n)||!n.includes(' ')||/^\w\. |^(?:Yi Zeng|John Chen)$/.test(n))||
    ns.length!==m[1].split(/,?\s+(?:&amp;|&|and)\s+|,\s+/).length)return;
  const t=clean(m[2]);
  if(!internal.has(key(t,ns[0])))add(t,ns,null,[],[],'Repeated byline','repeat');
  else if(internal.get(key(t,ns[0])).every(v=>v.paper==='repeat'))add(t,ns,null,[],[],'Repeated byline','repeat');
 }
 function match(title,ns,src='',isPaper=false){
  if(!ns.length||!title)return;
  const k=key(title,ns[0]),local=internal.get(k)||[],ext=index.get(k)||[];
  const compatible=m=>ns.every(x=>m.people.some(n=>family(n)===family(x)&&
     (!x.includes(' ')||compact(resolve(x))===compact(n)||compact(resolve(x))===compact(base(n)))));
  const candidates=ext.filter(compatible);
  const doi=src.match(/\b10\.\d{4,9}\/[^\s<>"”]+/i)?.[0]?.toLowerCase().replace(/[.,;)]+$/,'');
  const ar=src.match(/\barxiv\s*:?\s*(\d{4}\.\d{4,5})/i)?.[1];
  const usable=candidates.filter(m=>!(m.kind==='arXiv'&&ar&&!m.url.endsWith('/'+ar))&&
    !(doi&&['Crossref','OpenAlex'].includes(m.kind)&&!m.url.toLowerCase().endsWith('/'+doi)));
  const choose=arr=>new Set(arr.map(x=>x.people.map(n=>compact(base(n))).join('|'))).size===1?arr[0]:null;
  // Prefer an explicit identifier. If bylines differ, a conflicting record
  // cannot promote a bare surname. Never resolve an identity from frequency.
  const exact=usable.filter(m=>ar&&m.url.endsWith('/'+ar)||doi&&m.url.toLowerCase().endsWith('/'+doi));
  const rank=m=>Number(m.kind==='Publisher')*1000+m.verified.length*2+m.more.length+Number(!!m.aux);
  const hit=choose((exact.length?exact:usable).sort((a,b)=>rank(b)-rank(a)))||
    (!isPaper&&!usable.length&&choose(local.filter(compatible)));
  if(!hit)return;
  if(hit.paper==='repeat'&&ns.every(x=>x.includes(' ')))return;
  return hit;
 }
 function proof(hit,title,ns){
  const checked=[],extra=[];
  for(const [j,n]of ns.entries()){
   if(org(n))continue;
   const pos=hit?.people.indexOf(n)??-1;
   const bio=profilesByWork.get(n+'|'+compact(title));
   const detail=hit?.more.find(x=>x[0]===pos);
   if(bio||hit?.verified.includes(pos))checked.push(j);
   if(detail||bio)extra.push([j,detail?.[1]??-1,detail?.[2]||'',detail?.[3]||'',idFor(bio)]);
  }
  if(!hit&&!checked.length)return;
  return [hit?.kind||'Profile',idFor(hit?.url),checked,extra,idFor(hit?.aux)];
 }
 return {paper,collect,match,proof,links};
}
