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
   const type=types[k]?.[0];
   const annotation=(note||'')+(type?` <span class="doc-type">${type}</span>`:'');
   const alias=strip(papers[k].title).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
   entries.push({key:normalize(citation),html:`<li data-entry data-alias="${alias}" data-pos="${pos++}">${link}<div class="annotation">${annotation}</div></li>`});
  }
 }
 assert.equal(citations.size,0);
 assert.equal(entries.length,Object.keys(papers).length);
 entries.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 return `<div class="bib-options"><span>Chicago bibliography</span><label>Order by <select id="bib-order" aria-controls="coveredList"><option value="author">Author (A–Z)</option><option value="publication">Publication</option></select></label></div>
<ol class="covered bibliography" id="coveredList" role="list">${entries.map(e=>e.html).join('')}${headers.join('')}</ol>`;
}

function setupOrder(){
 const order=document.getElementById('bib-order');
 if(!order)return;
 const list=document.getElementById('coveredList');
 const alpha=Array.from(list.children);
 const publications=alpha.slice().sort((a,b)=>Number(a.dataset.pos)-Number(b.dataset.pos));
 function arrange(){
  const grouped=order.value==='publication';
  list.classList.toggle('by-publication',grouped);
  list.replaceChildren(...(grouped?publications:alpha));
  for(const header of list.querySelectorAll('.grp'))header.hidden=!grouped;
  list.closest('main')?.querySelector('#filter')?.dispatchEvent(new Event('input'));
 }
 order.addEventListener('change',arrange);
 if(order.value==='publication')arrange();
}
export const orderScript=';('+setupOrder.toString().replace(/\r\n/g,'\n')+')();';

export const bibliographyCSS=`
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
