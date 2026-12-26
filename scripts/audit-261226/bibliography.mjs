import {authorTools,byline} from './authors.mjs';
import {readFileSync} from 'node:fs';
import {publication,format,year} from './metadata.mjs';
import assert from 'node:assert/strict';

// Use each audit's own Chicago entry in both the website and the offline edition.
export function bibliography(html,groups,papers,types,strip){
 const citations=new Map();
 for(const match of html.matchAll(/<details class="arg [^"]+" id="arg-([^"]+)"[^>]*>([\s\S]*?)<\/details>/g)){
  const cite=match[2].match(/<p class="chi"><b>Cite \(Chicago\):<\/b>\s*([\s\S]+?)<\/p>/);
  assert(cite&&!citations.has(match[1]),'Check citation for '+match[1]);
  citations.set(match[1],cite[1].trim());
 }
 // Use stable sort keys so the offline checksum doesn't depend on the host locale.
 const normalize=s=>strip(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim();
 const headers=[],entries=[];
 let pos=0;
 for(const [label,codes] of groups){
  headers.push(`<li class="grp" data-pos="${pos++}" hidden>${label}</li>`);
  for(const k of codes){
   const citation=citations.get(k);
   assert(citation&&papers[k],k);
   citations.delete(k);
   const link=`<a class="citation" href="#arg-${k}">${citation}</a>`;
   const note=papers[k].sub;
   const type=format.get(k)||types[k]?.[0],source=publication.get(k),date=year.get(k);
   assert(type&&source&&date,'Missing bibliography data for '+k);
   const annotation=(note||'')+` <span class="bib-meta"><span>${source}</span> · <span>${type}</span> · <span>${date}</span></span>`;
   const alias=strip(papers[k].title).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
   entries.push({key:normalize(citation),html:`<li data-entry data-publication="${source}" data-format="${type}" data-year="${date}" data-alias="${alias}" data-pos="${pos++}">${link}<div class="annotation">${annotation}</div>${byline(k,citation)}</li>`});
  }
 }
 assert.equal(citations.size,0);
 assert.equal(entries.length,Object.keys(papers).length);
 entries.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 const exportButton='<button type="button" data-word aria-describedby="bib-help"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/></svg>Export Word</button>';
 const facet=(key,title)=>`<details class="bib-facet" data-key="${key}"><summary>${title}<span>All</span></summary><div class="bib-panel"><button type="button">Clear ${title.toLowerCase()}</button><div class="bib-choices"></div></div></details>`;
 return `<div id="bibliography-app">
 <div class="bib-controls">
  <label class="bib-find">Search bibliography<input type="search" class="bib-query" placeholder="Author, title or keyword" aria-controls="coveredList"></label>
  ${facet('publication','Publication type')}${facet('format','Document format')}${facet('year','Publication year')}
  <button type="button" class="bib-reset">Reset filters</button>
 </div>
 ${authorTools()}
 <div class="bib-result"><span><b class="bib-count" role="status"></b> papers</span><span>Choose multiple options in any filter.</span></div>
 <section class="bib-figure" aria-label="Distribution of selected papers">
  <div class="bib-figure-head">
   <label>Papers by <select id="bib-breakdown" aria-label="Chart breakdown"><option value="publication">Publication type</option><option value="format">Document format</option><option value="year">Publication year</option></select></label>
   <div role="group" aria-label="Chart style"><button type="button" data-view-mode="bars" aria-pressed="true">Bars</button><button type="button" data-view-mode="donut" aria-pressed="false">Donut</button><button type="button" data-view-mode="table" aria-pressed="false">Table</button></div>
  </div>
  <div class="bib-graph"></div>
 </section>
 <div class="bib-options"><h2>Chicago bibliography</h2>${exportButton}<label>Order by <select id="bib-order" aria-controls="coveredList"><option value="author">Author (A–Z)</option><option value="publication">Publication</option></select></label></div>
 <div id="bib-help">Word exports include only the selected citations, in the order shown. Summaries stay on this page.</div>
 <ol class="covered bibliography" id="coveredList" role="list">${entries.map(e=>e.html).join('')}${headers.join('')}</ol>
 <div class="bib-options bib-end"><h2>Chicago bibliography</h2>${exportButton}<a href="#bibliography-app">Back to filters ↑</a></div>
 <div class="bib-status" role="status"></div></div>`;
}

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/\r\n/g,'\n');
export const orderScript=read('explore.js').replace('// Author filters',()=>read('author-controls.js'));
export const bibliographyCSS=read('explore.css')+read('author-controls.css')+`
.bib-options{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap;margin:1.4rem 0 .5rem;font:600 .92rem/1.4 var(--sans);color:var(--navy)}
.bib-options select{margin-left:.4rem;border:1px solid var(--rule);border-radius:5px;padding:.42rem;font:400 .92rem var(--sans);color:inherit;background:var(--paper)}
ol.covered.bibliography{list-style:none;padding:0;margin:0 auto 2rem;--indent:clamp(1rem,4vw,3rem)}
ol.bibliography li[data-entry]{padding:1.1rem 0 1.1rem var(--indent);border-top:1px solid var(--rule);margin:0;break-inside:avoid;overflow-wrap:anywhere}
ol.bibliography a.citation{display:block;text-indent:calc(-1 * var(--indent));border:0;font:400 1.12rem/1.55 var(--serif);color:var(--navy)}
ol.bibliography a.citation:is(:hover,:focus-visible){text-decoration:underline;text-underline-offset:.2em}
ol.bibliography .annotation{margin-top:.45rem;font:400 .94rem/1.6 var(--sans);color:var(--muted)}
ol.bibliography .grp{margin:1.8rem 0 .65rem;font:600 .96rem/1.5 var(--sans);text-transform:none;letter-spacing:normal}
ol.bibliography:not(.by-publication) .grp,ol.bibliography [hidden]{display:none}
@media print{
 .bib-options label,ol.bibliography .doc-type{display:none}
 ol.bibliography li[data-entry]{padding:.45em 0 .45em .5in;border:none}
 ol.bibliography a.citation{font-size:12pt;color:black;text-indent:-.5in}
 ol.bibliography .annotation{font-size:10pt;color:#333}
}
`;
