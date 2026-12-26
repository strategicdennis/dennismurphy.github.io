import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const source=fs.readFileSync(process.argv[2],'utf8');
const expected=process.argv[1].endsWith('revise.mjs')
 ? 'cabd46665b0561c5f8e248b76995f59da3b0e149f4bd666f3f1c92882ecc5179'
 : '8d3f095c4e12bd6a64d160625f27cf09a65cd56f846d109df911b8348cb51972';
assert.equal(createHash('sha256').update(source).digest('hex'),expected);
const [a,j]=source.split('<script>');
export const markup=a, script=j;
const cut=(s,x,y)=>{const start=s.indexOf(x), end=s.indexOf(y,start+1);assert(start>=0&&end>start,x);return s.slice(start,end)};
export {cut};
const raw=j.slice(0,j.indexOf('function fnCount'));
const groups=cut(j.slice(j.indexOf('function coveredList')), 'const groups=', 'const seen=');
const order=cut(j.slice(j.indexOf('function tally')), 'const order=', 'const tot=');
export const {P,S,B,DOCTYPE,DOCTYPE_ORDER,data,SHARED,seq,collections}=vm.runInNewContext(raw+groups+order+';({P,S,B,DOCTYPE,DOCTYPE_ORDER,data,SHARED,seq:order,collections:groups})',Object.create(null),{timeout:90000});
export const strip=s=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#(?:39|x27);/g,"'").replace(/\s+/g,' ').trim();
export const sect={}, items={},intro={},between={};
for(const match of a.matchAll(/<details class="(?:sec(?: prose)?|about)" id="([^"]+)">/g)){
 const k=match[1],st=match.index, bodyStart=a.indexOf('</summary>',st)+10;
 const end=a.slice(bodyStart).search(/<details class="(?:sec(?: prose)?|about)" id=|<footer>|<div class="tally"/);
 assert(end>0);
 const body=a.slice(bodyStart,bodyStart+end);
 sect[k]=body.slice(0,body.lastIndexOf('</details>')).trim();
 let last=0;
 items[k]=[];
 for(const m of sect[k].matchAll(/<details class="(?:sub(?: prov)?|arg [^"]+)"[^>]*>[\s\S]*?<\/details>/g)){
  const content=m[0],header=cut(content,'<summary>','</summary>').slice(9);
  const pre=sect[k].slice(last,m.index).trim();
  if(!last)intro[k]=pre;
  else if(pre)between[k]=pre;
  items[k].push({content,header,title:strip(header),pre});
  last=m.index+content.length;
 }
 if(last)assert(!sect[k].slice(last).trim(),k)
}
export const keys=items.arguments.map(x=>x.content.match(/id="arg-([^"]+)"/)[1]);
export const rows=Object.fromEntries(keys.map(k=>[k,[]]));
for(const r of data)if(!r.paper)rows[r.p].push(r);
