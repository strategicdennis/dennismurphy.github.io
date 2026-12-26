// A row may contain several works. Never sum per-author matches to count rows.
import assert from 'node:assert/strict';
export function validateIdentities(db){
 const {ids,names,entries,common,proofs,reviews,commonReview,papers,bibliography,orgs}=db;
 const get=n=>names.findIndex(([v,t])=>!t&&v===n);
 assert.equal(ids.length,names.length);
 assert.equal(new Set(ids).size,names.length);
 assert(ids.every(v=>/^sa-[a-f0-9]{16}$/.test(v)));
 assert.equal(new Set(papers.yln).has(get('Yi Zeng · Virginia Tech')),true);
 assert(papers.ygn.includes(get('Yi Zeng · Chinese Academy of Sciences')));
 assert(!papers.ygn.includes(get('Yi Zeng · Virginia Tech')));
 assert(!papers.yln.includes(get('Yi Zeng · Chinese Academy of Sciences')));
 assert.equal(get('Yi Zeng'),-1);
 for(const n of ['David Kahn','Lauren Kahn','Herman Kahn'])assert(get(n)>=0);
 const audit=Object.keys(entries).flatMap(k=>{
  assert.equal(entries[k].length,reviews[k].length);
  return entries[k].map((row,i)=>[row.slice(1),reviews[k][i]]);
 });
 assert.equal(audit.length,68589);
 assert.equal(common.length,commonReview.length);
 const shared=common.map((ids,i)=>[ids,commonReview[i]]);
 const cited=Object.entries(papers).map(([k,a])=>[a,bibliography[k]===undefined?[5]:[5,bibliography[k]]]);
 const groups=[['audit',audit],['shared',shared],['papers',cited]];
 for(const [name,group]of groups){
  const confirmed=new Set(),people=new Set(),scoped=new Set(),organizations=new Set();
  let all=0,some=0,linked=0,assignments=0,untagged=0,tagged=0,byline=0,external=0,partials=0;
  const stats=Array(11).fill(0);
  for(const [ids,[status,...refs]]of group){
   stats[status]++;
   const supported=new Set();
   if(refs.some(ref=>proofs[ref][1]>=0))external++;
   for(const ref of refs){
    const [,url,ok,details,aux,credits]=proofs[ref];
    for(const l of [url,aux,...details.flatMap(d=>[d[1],d[4]])])assert(l===-1||db.evidence[l]?.startsWith('https://'));
    const block=credits||ids;
    for(const i of block)assert(ids.includes(i));
    for(const j of ok){
     const i=block[j];assert.ok(names[i]&&!orgs[i]);
     assert(url>=0||details.some(d=>d[0]===j&&d[4]>=0));
     supported.add(i);
    }
   }
   if(ids.length)tagged++;
   else untagged++;
   const persons=ids.filter(i=>!orgs[i]);
   if(persons.length)byline++;
   for(const i of ids){
    assert(names[i]);
    if(orgs[i])organizations.add(i);
    else if(names[i].length>1)scoped.add(i);
    else people.add(i);
   }
   for(const i of supported)confirmed.add(i);
   assignments+=persons.length;
   linked+=supported.size;
   if(status===8)assert(persons.length>0&&persons.length===supported.size);
   if(status===8||name==='papers'&&persons.length&&persons.length===supported.size)all++;
   else if(supported.size)some++;
   if(refs.some(ref=>proofs[ref][2].length))partials++;
  }
  assert.equal(partials,all+some);
  console.log(name,JSON.stringify({stats,tagged,untagged,byline,all,some,external,linked,assignments,confirmed:confirmed.size,full:people.size,scoped:scoped.size,orgs:organizations.size}));
 }
}
