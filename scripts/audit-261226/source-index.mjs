import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {paperAuthors,nameRecords,variants} from './authors.mjs';

const works=JSON.parse(readFileSync(new URL('source-works.json',import.meta.url),'utf8'));
const clean=s=>s.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&nbsp;',' ').replaceAll('&quot;','"').replace(/&#(?:39|x27);/g,"'").replace(/\s+/g,' ').trim();
const fold=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}|['’]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const org=new Map(Object.entries({
 'The White House':'White House','US Department of Defense':'U.S. Department of Defense',TC260:'National Technical Committee 260 on Cybersecurity of Standardization Administration of China',CAC:'Cyberspace Administration of China',CRS:'Congressional Research Service',NTIA:'National Telecommunications and Information Administration',DoD:'U.S. Department of Defense','Department of Defense':'U.S. Department of Defense',
 GAO:'U.S. Government Accountability Office',NIST:'National Institute of Standards and Technology',
 'U.S. Bureau of Industry and Security':'U.S. Department of Commerce, Bureau of Industry and Security',
 'Bureau of Industry and Security':'U.S. Department of Commerce, Bureau of Industry and Security',
 DARPA:'Defense Advanced Research Projects Agency',CISA:'Cybersecurity and Infrastructure Security Agency',
 'U.S. Department of Commerce, Bureau of Industry and Security':'U.S. Department of Commerce, Bureau of Industry and Security',
 'State Council Information Office':'State Council Information Office of the People’s Republic of China',
 'State Council':'State Council of the People’s Republic of China','The State Council':'State Council of the People’s Republic of China',
 'U.S. Government Accountability Office':'U.S. Government Accountability Office'
}));
const organizations=new Set(('G42|L3Harris|Z2Data|Rise8|Ai2|ISC2|TOP500|G-7|HK01|C2PA|Council on Foreign Relations|Joint Chiefs of Staff|Ministry of Commerce|Cyberspace Administration of China|BIS|Stanford HAI|Reuters|Anthropic|OpenAI|Xinhua|Bloomberg|NVIDIA|Microsoft|Brookings|NATO|DeepMind|Alphabet|Google|CNBC|Apple|IBM|Meta|OpenAI|Amazon|RAND|RAND Corporation|BAE Systems|DeepSeek|DeepSeek-AI|ByteDance|Hugging Face|Lockheed Martin|Nvidia|Epoch AI|Newsweek|Intel|Tencent|Huawei|Xiaomi|Wikipedia|Axios|Politico|CNN|BBC|CSET|CSIS|NBR|IMF|OECD|ICRC|UNESCO|CFR|UNIDIR|SIPRI|NSCAI|IISS|IARPA|NNSA|NATO|CNA|NPR|TSMC|ASML|AI Now|Graphika|DeepSeek AI|TechCrunch|METR|TechInsights|SemiAnalysis|TrendForce|AMD|OpenPhil|GovAI|OpenAI Research|Airbus|CrowdStrike|Baidu|Palantir|Anduril|Alibaba|SAP|Google DeepMind|Mandiant|TikTok|Gartner|Frontier Model Forum|United Nations|Associated Press|The Economist|The Guardian|The Verge|Financial Times|New York Times|The New York Times|Washington Post|The Washington Post|Wall Street Journal|The Wall Street Journal|Defense News|People’s Daily|China Daily|South China Morning Post|Foreign Affairs|Foreign Policy|MIT Technology Review|Foreign Policy Research Institute|Semiconductor Industry Association|Special Competitive Studies Project|ChinaTalk|War on the Rocks|G7|G20|GPAI|The Register|Wired|WIRED|Nature|Science|The Hill|The Diplomat|Open Philanthropy|Our World in Data').split('|'));
const isOrg=n=>organizations.has(n)||org.has(n)||/^(?:U\.S\.|UK |EU |Office of |Ministry of |Department of |Bureau of |House |Senate |National |Center for |Centre for |Joint Chiefs |People’s Liberation Army|Congressional |State Council|United States |World Bank|European |International Committee|PRC |UN |North Atlantic Treaty )|\b(?:Institute|Foundation|Commission|Committee|Bureau|Association|University|Center|Centre|Project|Laboratory|Ministry|Administration|Agency|Council|Department|Alliance|Forum|Bank|Academy|Embassy|Board|Task Force|Working Group|Initiative|Team|Organization|Organisation|Press|News|Times|Journal|Review|Magazine|Gazette|Reporters|Research Service|Group|Observatory|Corporation|Technologies|Command|Authority|Government|Parliament|Network|Consortium|Secretariat|Congress|Court|Army|Navy|Air Force|Committee on .+)$/i.test(n);
const normOrg=n=>org.get(n)||({'Nvidia':'NVIDIA','The New York Times':'New York Times','The Washington Post':'Washington Post','The Wall Street Journal':'Wall Street Journal','DeepSeek AI':'DeepSeek-AI'})[n]||n;
const checked=JSON.parse(readFileSync(new URL('source-variants.json',import.meta.url),'utf8'));
const aliases=new Map([...variants].map(([raw,n])=>[fold(raw),n]));
for(const [key,rec] of Object.entries(checked))for(const v of rec.variants)aliases.set(fold(v),key);
const printed=new Set([...paperAuthors.values()].flat());
const byFull=new Map();
for(const n of printed)byFull.set(fold(n),n);
const resolve=n=>aliases.get(fold(n))||byFull.get(fold(n))||n;
const family=n=>fold(n.split(' · ')[0].replace(/ (?:Jr\.?|III|IV)$/,'')).split(' ').at(-1);
const titleIndex=new Map();
function register(title,people,url){
 if(!people?.length)return;
 const text=fold(title);
 if(text.length<6)return;
 const head=family(people[0]);
 const key=head+'|'+text.split(' ')[0];
 if(!titleIndex.has(key))titleIndex.set(key,[]);
 titleIndex.get(key).push({text,people,url});
}
function requirePublicURL(s){
 const url=new URL(s);
 assert(url.protocol==='https:'&&!url.username&&!url.password,'Expected a public HTTPS citation');
 for(const key of url.searchParams.keys())assert(!/signature|credential|token|x-amz-|x-goog-|expires|^sig$|^key$/i.test(key),'Temporary or signed link in source directory');
}
for(const rec of Object.values({...checked,...nameRecords})){
 if(rec.url)requirePublicURL(rec.url);
 if(rec.earlier)requirePublicURL(rec.earlier);
}
for(const [t,[names,url]] of Object.entries(works)){
 requirePublicURL(url);
 register(t,names.map(resolve),url);
}
const knownFull=/^(?:[A-Z]\.|[A-Z]\.\s?[A-Z]\.)\s+/;
const invalid=/^(?:A |An |In |From |The (?:author|paper|report|article|first|second|same|source|claim|link|other|two|three)|Since |[Nn]o |[Nn]ot |[Aa]s |[Tt]his |[Ss]ee |[Cc]ited |Uncited|Named\b|Linked|Earlier |Original |Quoted|Translation|Statement|Draft |Reference|Notes?\b|Text\b|Footnote|For |One |Two |Three |Four |Five |Data |Both |Various |Multiple |Other |Chapter |Section |Appendix |Table |Figure |Example|Source |Explanatory |Executive Order|Public Law|Title |Article |Interview|Personal |Private |Report |Press release|Authors?\b|Internal |Conversation|Comments |Annual |Memorandum|Unpublished |Speech |Letter |Testimony |Hearing |Treaty |Protocol |Resolution |National Security Memorandum|Presidential |Part |Anonymous |Unnamed|Unidentified|Same |Chapter |Correction|Update |Transcript |Abstract|Conference |Working paper|Survey |Link |Simulations?|Document |Slides?|Email |Briefing |Emphasis |Page |Box |Bill |Question |Claim |Description|News report|Summary |Website|Blog post|Official |Research note|Panel |Book |First |Second |Third |Fourth |Related |Date |Based on |Also |General |Here |According |Only |Separate |Collected |Written |Prepared |Patent |Dataset |Issue |Event |Authors’|Ibid|Id\.|Ibid\.)/i;
function splitCredit(raw){
 let h=clean(raw).replace(/^(?:Linked|Named(?: in the text)?|Cited|See also|Among them|See|Also|and|with|trans\.|in)[: ]+ */i,'')
  .replace(/\s*\((?:chair|ed\.?|eds\.?|trans\.?|editor|authors?|lead author|translator|[\u3400-\u9fff·]+)\)/gi,'')
  .replace(/(?:,?\s+(?:et al\.?|eds?\.?|trans\.?|editors?|translators?|tr\.|chair|comp\.|dir\.))+$/i,'').trim();
 if(org.has(h)||organizations.has(h))return [h];
 if(!h||h.length>360||/[“”"<>?!;:：=\/\d]/.test(h.replace(/G[720]|80,000 Hours/g,''))||invalid.test(h))return [];
 if(isOrg(h)&&!h.includes(',')&&!h.includes(' & '))return [h];
 if(/^(?:U\.S\. |UK |National |Office of |Department of |Ministry of |Bureau of |PRC |European )/.test(h)&&h.length<108&&!h.includes(' & '))return [h];
 if(/^[^,]+, (?:reports?|remarks|speeches|speech|letter|article|release|statement|notice|press|interview|transcript|announcement|testimony|annual|address|opening|written|published|briefing|chapter|cited|as |on |in |quoted|online|undated|via |which |who |summary|original|translation|position|draft|workshop|policy|white paper|op[ -]ed|readout|blog|post|delivered|preprint)\b/.test(h))return [];
 const a=h.split(/,?\s+(?:&|and)\s+|,\s+/);
 return a.filter(n=>{
  if(!n||n.length>105||invalid.test(n)||/[()[\]{}]/.test(n))return false;
  if(/(?:’s|'s)$/.test(n)||/^(?:The|Tech|AI|Center|Intelligence|Science|Technology|Strategic|University|Government|War|Global|Annual|International|Artificial|Law|General|Risk|Analysis|Defense|Security|Office|Economic|National|United|Trust|New|Safety|Affairs|Data|Test|Policy|Rights|Development|Regional|Industry|Military|Program|Engineering|Institute|Commerce|History|Management|Team|Regulation|Computing|Services|Information|Markets|Research|Systems|Labor|Trade|Energy|Communications|Innovation|Manufacturing|Oversight|Peace|Foreign|Company|Transport|Corporation|Budget|Arms)$/.test(n))return false;
  if(isOrg(n))return /^[\p{Lu}]/u.test(n);
  if(printed.has(n))return true;
  if(n.length<2||n.length>51||/\b(?:Journal|Report|Uncited|Vol|Memo|Council|Act|edition|Ministry|Review|Research|Discussion|Issue|Page|Times|News|University|Section|Studies|Press|Strategy|Directive|Anon|Series|Agreement|In|On|By|At|From|AI|Security|China|US|Of|Bill|Policy|Book|United|States|Washington|New York|Test|Economist|Encyclopedia|Treaty|Conference|Reuters|London|Beijing|Tokyo|Jan|Feb|Mar|Apr|May|June|July|Aug|Sep|Sept|Oct|Nov|Dec)\b/i.test(n)&&!/^May$/.test(n))return false;
  return /^(?:(?:[Dd]e(?:l| la)?|[Vv][ao]n|[Dd]a|[Dd]i|[Aa]l|[Ll]e|[Ll]a|[Vv]on der|[Dd]os) )?[\p{Lu}][\p{L}’'.\-]*(?: (?:[\p{Lu}][\p{L}’'.\-]*|de|del|van|von|der|la|da|d’[\p{L}]+)){0,4}$/u.test(n);
 });
}
function parse(src){
 // A quoted claim inside an uncited note is not a publication title.
 if(/^(?:Uncited|Since publication|No source|Not cited|Source not printed|Explanatory note|Author[’']s)/i.test(src.trim()))return [];
 const parts=[];
 for(let segment of src.replaceAll('&amp;','&').replace(/&#\d+;/g,' ').split(/;\s+(?=[\p{Lu}])/u)){
  if(/^(?:Uncited|Since publication|No source|Explanatory|Author[’']s|Not cited|[““"‘]|<i>)/i.test(segment))continue;
  segment=segment.replace(/^(?:Linked|Named|Cited) (?:\([^)]{0,180}\)|in the text)\s*:\s*/i,'');
  const match=segment.match(/^(.{1,360}?),\s+(?:“|"|<i>)([^“”"<]{2,240})/);
  const leading=clean(segment).split(', ')[0];
  const known=leading.length<100&&(org.has(leading)||organizations.has(leading)||printed.has(leading)&&leading.includes(' ')&&leading!=='John Chen');
  if(!match||known&&match[1].includes(', ')&&!/ (?:&|and) /.test(match[1])&&!org.has(match[1])){
   // Some institutional references use an unquoted description instead of a title.
   if(known&&segment.includes(', '))parts.push([normOrg(leading),'']);
   else if(/^[^,]{2,58}, (?:eds?\., )?[\u3400-\u9fff]{2,}/.test(segment))for(const n of splitCredit(leading))parts.push([resolve(n),n.includes(' ')?'':clean(segment).slice(0,120)]);
   continue;
  }
  const [,head,title]=match;
  if(/(?:<i>|<\/i>|“|”|[“”"])/.test(head))continue;
  const a=splitCredit(head.replace(/\s*\((?:1[89]|20)\d{2}[a-z]?\)$/,'').replace(/, (?:Directive|Instruction|DoD Directive) \d.*$/,'').replace(/, (?:Office of the Spokesperson|Bureau of East Asian and Pacific Affairs)$/,''));
  if(!a.length){
   if(known)parts.push([normOrg(leading),'']);
   continue;
  }
  const text=clean(title).replace(/[.,; ]+$/,'');
  const norm=fold(text);
  const candidates=titleIndex.get(family(a[0])+'|'+norm.split(' ')[0])||[];
  const found=candidates.filter(r=>(r.text===norm||(Math.min(r.text.length,norm.length)>=(r.url?10:18)&&
    (norm.startsWith(r.text+' ')||r.text.startsWith(norm+' '))))&&
    a.every(x=>r.people.some(y=>family(x)===family(y)&&(!x.includes(' ')||fold(resolve(x))===fold(y)||fold(y).endsWith(' '+fold(x))))) );
  const hits=new Map(found.map(x=>[x.people.join('|'),x]));
  if(hits.size===1){
   const record=found[0];
   for(const n of record.people)parts.push([n,'',record.url]);
   continue;
  }
  for(const name of a){
   const n=resolve(name);
   if(isOrg(n))parts.push([normOrg(n),'']);
   else if(printed.has(n)&&n.includes(' ')&&!['Yi Zeng','John Chen'].includes(n))parts.push([n,'']);
   else if(n.includes(' ')&&!knownFull.test(n)&&!/^([Vv]an|[Vv]on|[Dd]e|[Dd]a|[Dd]el|[Dd]i|[Ll]e|[Ll]a|[Aa]l) /.test(n)&&n!=='Yi Zeng'&&n!=='John Chen')parts.push([n,'']);
   else parts.push([n,organizations.has(text)||/^(?:Breaking Defense|The Diplomat|Foreign Affairs|Foreign Policy|Defense One|Semianalysis|The New York Times|Fortune|The Atlantic|Politico|Washington Post|CNBC)$/i.test(text)?clean(segment).slice(0,145):text]);
  }
 }
 return parts;
}

export function compileCredits(html,all,shared){
 for(const [,id,body] of html.matchAll(/<details class="arg [^"]+" id="arg-([^"]+)"[^>]*>([\s\S]*?)<\/details>/g)){
  const citation=body.match(/<p class="chi"><b>Cite \(Chicago\):<\/b>\s*([\s\S]+?)<\/p>/)?.[1];
  const title=citation?.match(/\. (?:“|<i>)([^”<]+)/)?.[1];
  if(title)register(clean(title),paperAuthors.get(id));
 }
 const names=[],keys=new Map(),papers={},entries={},common=[],links={};
 function add(n,scope,url){
  const key=n+'\n'+(scope?fold(scope):'');
  if(!keys.has(key)){keys.set(key,names.length);names.push(scope?[n,scope]:[n])}
  const i=keys.get(key);
  if(url&&!links[i])links[i]=url;
  return i;
 }
 for(const [k,people] of paperAuthors){
  papers[k]=people.map(n=>add(n,''));entries[k]=[];
 }
 const extract=r=>[...new Set(parse(r.src).map(v=>add(...v)))];
 let current;
 for(const r of all){
  if(r.paper)current=r.paper;
  if(r.fn!==undefined)entries[r.p??current].push([r.st,...extract(r)]);
 }
 for(const r of shared)common.push(extract(r));
 assert.equal(Object.values(entries).flat().length,68589);
 assert.equal(common.length,7112);
 return {names,papers,entries,common,links,records:{...checked,...nameRecords}};
}
