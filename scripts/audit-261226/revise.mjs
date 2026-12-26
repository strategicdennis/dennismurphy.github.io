// The original snapshot is checksum-pinned by parse.mjs. Identify the papers by ID,
// not title, surname, document type or position in the other lists.
import {markup,script,items,keys,seq,collections,rows,SHARED,P,S,B,DOCTYPE,DOCTYPE_ORDER,data,strip} from './parse.mjs';
import {bibliography,bibliographyCSS,orderScript} from './bibliography.mjs';
import fs from 'node:fs';
import {compileCredits} from './source-index.mjs';
import assert from 'node:assert/strict';
const withdrawn=new Set(['H','S','K','M']);
assert.deepEqual(keys.slice(0,4),[...withdrawn]);
assert.deepEqual([...collections[0][1]],[...withdrawn]);
const keep=k=>!withdrawn.has(k);
// One-based surname occurrences in reading order on the pinned input after removing
// the individual audits and bibliographies. Count linked mentions too. Keep namesakes,
// co-authorships and references to other publications intact.
const reviewed={
 H:new Set([1,5,6,7,32,34,35,36,37,38,39,40,41,44,45,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,75,76,77,78,79,80,82,90,91,92,93,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,111,112,113,117,119,120,121,122,123,124,125,126,131,133,134,135,136,137,138,140,141,142,143,144,146,147,149,150,153,155,156,157,158,159,160,165,169,171,172,173,174,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,216,217,218,219,220,221,222,223,224,225,226,227,228,229,230,244,245,246,255,256,260,267,268,269,271,282,283,285,286,288,289,291,293,310,312,318,325,326,366,367,368,369,370,371,380,394,395,396,397,398,399,400,401,402,403,404,405,406,407,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423,424,425,426,427,428,429,434,435,450,487]),
 S:new Set([1,5,6,7,8,9,10,11,22,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,40,41,42,43,44,45,46,47,48,49,50,51,52,53,55,56,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,87,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,144,145,146,147,148,149,150,151,155,156,157,158,159,160,161,163,164,165,166,167,168,169,170,171,172,173,174,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,195,196,197,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,223,225,226,227,228,229,230,231,232,233,234,235,236,237,239,240,241,243,244,245,246,247,248,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,268,274,275,276,277,281,282,284,296,297,299,300,301,304,307,309,313,314,315,318,319,324,331,337,338,344,345,346,347,348,349,350,351,355,356,357,359,364,365,366,367,368,369,370,371,372,373,374,375,376,377,378,379,380,381,382,383,384,385,386,387,388,389,390,391,392,393,394,395,408,409,410,411,412,423,433,434,435,436,441,442,443,444,445]),
 K:new Set([1,4,5,6,7,9,14,15,16,88,89,91,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,118,119,120,121,123,124,125,126,127,128,129,130,131,132,134,135,136,137,138,139,140,143,146,147,148,149,150,151,157,158,160,161,162,163,164,165,168,171,173,175,176,177,178,179,180,184,185,186,187,188,189,202,203,204,205,209,216,217,218,219,220,221,222,225,233,237,238,239,241,242,243,264,267,275,278,279,304,309,310,311,312,313,318,322,323,325,326,327,330,338,339,340,350,353,384,388,389,391,397,398,402,403,405,406,407,408,449,457,458,459,460,462,466,470,476,477,490,492,498,502,503,504,505,506,507,510,511,512,513,514,515,518,519,520,521,524,537,538,539,540,541,542,543,553,556,600,602,605,606,609,610,611,615,616,648,688,689,690,691,696,697,699,701,702,704,705,706,707,708,709,710,711,713,714,715,716,717,718,719,720,721,729,732,733,743,744,754,755,756,757,758,823,825,840,841,843,848,849,850,853,916,917,918,924,925,928,930,932,1048,1049,1082,1084,1085,1086,1087,1091,1094,1109,1111,1202,1225,1226,1227,1228,1229,1230,1231,1252,1253,1254,1295,1296,1297,1298,1299,1300,1301,1302,1303,1304,1305,1306,1307,1308,1309,1310,1311,1312,1313,1314,1315,1316,1317,1318,1319,1321,1322,1390,1567]),
 M:new Set([1,2,3,4,6,7,8,9,13,20,22,23,24,25,27,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,49,50,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,131,132,134,135,136,137,138,139,140,141,142,143,144,146,147,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,167,168,169,170,171,173,174,175,176,179,180,182,184,185,186,187,189,190,191,192,193,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,214,215,216,217,218,219,221,223,224,225,227,229,233,234,235,245,246,248,249,253,254,256,257,258,259,260,262,263,266,268,271,278,282,283,284,285,286,287,288,289,305,306,307,308,309,311,312,313,314,315,316,317,318,319,320,327,328,329,330,331,332,336,337,338,339,340,341,342,343,344,345,346,347,348,349,350,351,352,353,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,375,376,377,378,379,380,381,382,383,384,385,386,387,388,389,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423,424,425,426,429]),
};
const count={};
let area='',context=0,tagged=0,changed=0;
const labels={H:'prediction',S:'early warning',K:'oversight',M:'data separation'};
const byName={Harris:'H',Sharp:'S',Kim:'K',Myers:'M'};
const annotate=(name,left,right,linked=false)=>{
 const k=byName[name]; count[k]=(count[k]||0)+1;
 if(linked)tagged++;else context++;
 if(!linked&&!reviewed[k].has(count[k]))return name;
 changed++;
 return '[['+k+']]';
};
function prose(input){
 if(!/Harris|Sharp|Kim|Myers|#arg-[HSKM]\b/.test(input))return input;
 const tokens=/<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>|\b(?:Harris|Sharp|Kim|Myers)\b/g;
 return describe(input.replace(tokens,(match,at,text)=>{
  const link=match.match(/href=["']#arg-([HSKM])["']/);
  if(match.startsWith('<')&&!link)return match;
  const name=link?P[link[1]].name:match;
  const left=text.slice(Math.max(0,at-135),at),right=text.slice(at+match.length,at+match.length+140);
  return annotate(name,left,right,!!link)
 }))
}
let body=markup;
for(const group of ['arguments','fix','notes','additions']){
 const drop=items[group].filter(it=>group==='arguments'?/id="arg-[HSKM]"/.test(it.content):/class="[hskm]"/.test(it.header));
 assert.equal(drop.length,4);
 for(const it of drop)body=body.replace(it.content,'');
}
let bib=0;
body=body.replace(/<li(?: [^>]*)?>(?:(?!<\/?li\b)[\s\S])*?<a class="ref-a" href="#arg-[HSKM]">See the audit<\/a><\/li>/g,m=>{assert(m.includes('Unpublished working paper'));bib++;return ''});
assert.equal(bib,139);
body=body.replace(/The dashboard also carries an unpublished working paper by an author named Kim, <a href="#arg-K">“Before the Crisis”<\/a>[^<]*?share an author\. /,'')
 .replace('the PDF page for papers without printed numbers (Kim). For Kim, which uses author–date citations, the locator is the page where the cited author and year appear within the section named.', 'the PDF page for papers without printed numbers. For author–date citations, the locator is the page where the cited author and year appear within the section named.')
 .replace('footnotes for Harris, Sharp, Myers, the','footnotes for the')
 .replace('sections for Kim and pages for the Center','pages for the Center')
 .replace('four working papers, the eighteen chapters','the eighteen chapters')
 .replaceAll('seven hundred twenty-two papers','seven hundred eighteen papers')
 .replace('By document type, the 1,722 papers','By document type, the 1,718 papers')
 .replace('80 working papers or drafts','76 working papers or drafts');
const positions=[...body.matchAll(/<details class="(?:sec(?: prose)?|about)" id="([^"]+)">/g)];
let out=body.slice(0,positions[0].index);
for(const [i,m] of positions.entries()){
 area=m[1];
 out+=prose(body.slice(m.index,positions[i+1]?.index))
}
const retained=Object.fromEntries(Object.entries(P).filter(([k])=>keep(k)));
for(const [k,v] of Object.entries(retained)){area='p/'+k;for(const f of ['name','title','sub'])v[f]=prose(v[f])}
const remaining=data.filter(r=>keep(r.p));
const stats={ok:0,fix:0,bad:0,unk:0};
for(const r of remaining){
 area='r/'+r.p;
 for(const f of ['use','chk','sec'])if(r[f])r[f]=prose(r[f]);
 if(r.fn!==undefined)stats[r.st]++;
 delete r.p;
}
const common=SHARED.map(r=>({...r,cites:r.cites.filter(c=>keep(c.p))})).filter(r=>new Set(r.cites.map(c=>c.p)).size>=2);


function describe(s){
 // Trim redundant attributions and comparisons of identities. Retain the claims,
 // locators and source assessments in the cumulative research notes.
 return s
 .replaceAll('[[H]]’s “The Problem of Prediction”, audited here,','[[H]]')
 .replaceAll("[[H]]'s “The Problem of Prediction”, audited here,",'[[H]]')
 .replace(/, a working paper whose author shares a name with co-author Benjamin N\. Harris \([^)]*\)/g,'')
 .replace(/; the report’s audit notes that \[\[H\]\] shares a surname with co-author Benjamin N\. Harris and did not establish whether they are the same person/g,'')
 .replace(/ Its author shares a surname with a co-author of the report; whether they are the same person isn’t established\./g,'')
 .replaceAll(' (nothing on the dashboard establishes whether this is the [[K]] of the working paper on oversight above)','')
 .replaceAll(', and nothing on the dashboard establishes whether the [[K]] of the working paper [[K]] is the same person','')
 .replaceAll('Dan Kim is not the [[K]] whose firebreaks open the second family, nor the author of','Dan Kim is not the author of')
 .replaceAll(' or the [[K]] of the five firebreaks, both taken up below',', discussed below')
 .replace(/the dashboard does carry an unpublished working paper by Eunji Emily \[\[K\]\] on human oversight of nuclear AI, which the post doesn't mention/g,'the post does not mention a working paper on human oversight of nuclear AI')
 .replaceAll('cited by [[S]], [[K]], Herzog, and Horowitz (TNSR)','cited by Herzog and Horowitz (TNSR)')
 .replaceAll("[[M]]'s and [[K]]'s working papers",'[[M]] and [[K]]')
 .replaceAll("[[S]]'s and [[K]]'s working papers",'[[S]] and [[K]]')
 .replaceAll('[[K]], whose chapter on generative models in nuclear operations','[[K]] on generative models in nuclear operations, which')
 .replace(/(\[\[[HSKM]\]\])['’]s (?:working paper|paper|chapter|article|essay)\b(?!s)/g,'$1')
 .replace(/(\[\[[HSKM]\]\]), (?:an unpublished (?:working )?paper(?: dated Sept(?:ember|\.) 10, 2026| on (?:AI and nuclear early warning|nuclear early warning|human oversight|separating conventional and nuclear data|keeping conventional and nuclear data apart|the American system))?|a working paper(?: of September 2026)?)(?=[,;.( ](?:\s|\(|$))/g,'$1')
 .replaceAll('[[H]] (working paper, September 2026)','[[H]]')
 .replace(/(?:[Tt]he )?(?:unpublished )?working paper (?:on AI and nuclear early warning by )?(\[\[[HSKM]\]\])/g,'$1')
 .replace(/(\[\[[HSKM]\]\])(?:, audited here,|, audited here(?=\))| here\b)/g,'$1')
 .replace(/(\[\[[HSKM]\]\])(['’]s audit) here/g,'$1$2')
 .replace(/(?:[Tt]he )?\[\[([HSKM])\]\]/g,(m,k,i,t)=>{
   const initial=/^The /.test(m)||!i||/(?:[.!?]\s+|<(?:p|li|h\d|strong|b)>\s*)$/.test(t.slice(Math.max(0,i-30),i));
   return (initial?'The ':'the ')+labels[k]+' draft';
 });
}
assert.equal(context,2759);
assert.equal(tagged,200);
assert.equal(changed,1333);
assert.equal(remaining.filter(r=>r.fn!==undefined).length,68589);
assert.equal(common.length,7112);
const note='<p class="byline">Four working papers have been set aside pending publication. References to drafts on prediction, early warning, oversight and data separation preserve their arguments in the research notes. Dated counts in those notes reflect the collection at the time of analysis.</p>';
out=out.replace('<details class="about"',note+'\n<details class="about"');
const listing=bibliography(out,collections.slice(1),retained,DOCTYPE,strip);
out=out.replace('</style>',()=>bibliographyCSS+'</style>')
 .replace('<ol class="covered" id="coveredList"></ol>',()=>listing);
assert(out.includes('id="bib-order"'));
const safe=v=>JSON.stringify(v).replaceAll('<','\\u003c');
let tail=script.slice(script.indexOf('let cur=null;'));
const start=tail.indexOf('const groups=',tail.indexOf('function coveredList')),end=tail.indexOf('const seen=',start);
assert(start>0&&end>start);
const summary=tail.indexOf("const s=document.querySelector('#papers-covered>summary')",end);
assert(summary>end);
tail=(tail.slice(0,start)+'const groups='+safe(collections.slice(1))+';\n  '+'const seen=new Set();\n'+orderScript+'\n'+tail.slice(summary))
 .replaceAll("'H','S','K','M',",'').replaceAll("r.p==='K'||",'');
const asset=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const credits=compileCredits(out,remaining,common);
const directory='const AUDIT_NAMES='+safe(credits)+';\n// End credit data\n';
const offline=`
const rowNo=new WeakMap(),offsets={},sharedNo=new WeakMap();
for(const r of data)if(r.fn!==undefined){
 const j=offsets[r.p]||0;rowNo.set(r,j);offsets[r.p]=j+1;
}
SHARED.forEach((r,j)=>sharedNo.set(r,j));
const auditPeople=sourcePeople(AUDIT_NAMES,tbody,Object.keys(P),null,render);
const commonPeople=sourcePeople(AUDIT_NAMES,document.getElementById('sharedRows'),Object.keys(P),SHARED,renderShared);
`;
function patch(from,to){
 assert(tail.includes(from),from);
 tail=tail.replace(from,()=>to);
}
patch('function rowHTML(r){',"function rowHTML(r,credit=''){");
patch('${r.src}</span></td>','${r.src}</span>${credit}</td>');
patch("function narrowed(){return ","function narrowed(){return auditPeople.active() || ");
patch("const sig=paper+","const sig=String(auditPeople.active())+'|'+paper+");
patch("if(paper!=='all' && r.p!==paper) continue;","if(paper!=='all' && r.p!==paper) continue;\n    if(!auditPeople.match(r.p,rowNo.get(r)))continue;");
patch('html+=rowHTML(x.row);','html+=rowHTML(x.row,auditPeople.tags(x.row.p,rowNo.get(x.row)));');
patch('const rows=[...SHARED].sort','const rows=[...SHARED].filter(r=>commonPeople.match(null,sharedNo.get(r))).sort');
patch('${r.src}${r.probable?', '${r.src}${commonPeople.tags(null,sharedNo.get(r))}${r.probable?');
patch('q.value=b.dataset.key;', 'auditPeople.reset();q.value=b.dataset.key;');
patch('tally(); render(); renderShared();',directory+asset('source-people.js')+offline+'tally(); render(); renderShared();');
out=out.replace('</style>',()=>asset('source-people.css')+'</style>');
const revised=out+'<script>'+script.slice(0,script.indexOf('const P ='))+
 'const P = '+safe(retained)+';\nvar DOCTYPE='+safe(Object.fromEntries(Object.entries(DOCTYPE).filter(([k])=>keep(k))))+
 ';\nvar DOCTYPE_ORDER='+safe(DOCTYPE_ORDER)+';\nconst data = '+safe(remaining)+';\nconst SHARED = '+safe(common)+';\n'+tail;
assert(!/arg-[HSKM]\b/.test(revised));
assert(!/The Problem of Prediction|The Firewall Problem|Before the Crisis|AI and Nuclear Early Warning/.test(revised));
console.log({stats,shared:common.length,context,tagged,changed});
fs.writeFileSync(process.argv[3],revised);
