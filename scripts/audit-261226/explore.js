(function(){
'use strict';
// Minimal uncompressed ZIP for native DOCX output. Works offline, including file://.
function wordFile(entries){
 const encode=new TextEncoder();
 const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const ns='http://schemas.openxmlformats.org/';
 const escape=s=>s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const style='<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
 const size='<w:sz w:val="24"/><w:szCs w:val="24"/>';
 function run(node,italic=false){
  if(node.nodeType===3)return '<w:r><w:rPr>'+style+(italic?'<w:i/><w:iCs/>':'')+size+'</w:rPr><w:t xml:space="preserve">'+escape(node.nodeValue)+'</w:t></w:r>';
  return Array.from(node.childNodes,n=>run(n,italic||node.matches('i,em'))).join('');
 }
 const format='<w:pPr><w:spacing w:before="0" w:after="360" w:afterLines="150" w:line="276" w:lineRule="auto"/><w:ind w:left="720" w:hanging="720"/></w:pPr>';
 const paragraphs=entries.map(el=>'<w:p>'+format+run(el.querySelector('a.citation'))+'</w:p>').join('');
 const files={
  '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
  '_rels/.rels':`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
  'word/document.xml':`<w:document xmlns:w="${ns}wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`
 };
 const crcTable=Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  return n;
 });
 const local=[],central=[];
 let offset=0,dirSize=0;
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 for(const [path,xml] of Object.entries(files)){
  const name=encode.encode(path),data=encode.encode(header+xml);
  let crc=-1;
  for(const b of data)crc=(crc>>>8)^crcTable[(crc^b)&255];
  const meta=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0];
  const start=new Uint8Array([80,75,3,4,...meta,...name]);
  const end=new Uint8Array([80,75,1,2,20,0,...meta,0,0,0,0,0,0,0,0,0,0,...u32(offset),...name]);
  local.push(start,data);central.push(end);
  offset+=start.length+data.length;dirSize+=end.length;
 }
 const n=central.length;
 const footer=new Uint8Array([80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(dirSize),...u32(offset),0,0]);
 return new Blob([...local,...central,footer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function explore(){
 const wrap=document.getElementById('bibliography-app');
 if(!wrap)return;
 const $=s=>wrap.querySelector(s),all=s=>Array.from(wrap.querySelectorAll(s));
 const list=$('#coveredList'),order=$('#bib-order'),input=$('.bib-query');
 const original=[...list.children],grouped=original.slice().sort((a,b)=>a.dataset.pos-b.dataset.pos);
 const plain=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
 const records=original.filter(el=>el.hasAttribute('data-entry')).map(el=>({
  el,text:plain(el.querySelector('.citation').textContent+' '+el.querySelector('.annotation').textContent+' '+el.dataset.alias),...el.dataset
 }));
 const menus=all('.bib-facet'),fmt=n=>n.toLocaleString('en-US');
 const dimensions=['publication','format','year'];
 const buttons=all('[data-word]');
 let chosen=[],view='bars';
 const compare=(a,b)=>a.localeCompare(b,'en',{numeric:true});
 const values={};
 for(const key of dimensions){
  const menu=$('[data-key="'+key+'"]'),options=menu.querySelector('.bib-choices');
  values[key]=[...new Set(records.map(r=>r[key]))].sort((a,b)=>key!=='year'?compare(a,b):(+b||0)-(+a||0));
  for(const value of values[key]){
   const label=document.createElement('label'),box=document.createElement('input'),n=document.createElement('small');
   box.type='checkbox';box.value=value;box.dataset.dimension=key;
   label.append(box,document.createTextNode(value),n);
   options.append(label);
  }
  menu.querySelector('button').onclick=()=>{
   for(const box of options.querySelectorAll('input'))box.checked=false;
   refresh();
  };
  menu.addEventListener('toggle',()=>{if(menu.open)for(const other of menus)if(menu!==other)other.open=false});
 }
 document.addEventListener('click',e=>{for(const m of menus)if(!m.contains(e.target))m.open=false});
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape')for(const m of menus)if(m.open){m.open=false;m.querySelector('summary').focus()}});
 const boxes=all('[data-dimension]');
 const palette=['#166965','#315379','#a76524','#8671aa','#318aab','#bd5546','#728148','#8a566e','#587891','#b1953a','#26625c','#5667a2','#914627','#52876c'];
 function draw(){
  const chart=$('.bib-graph'),key=$('#bib-breakdown').value;
  const counts=new Map();
  for(const r of chosen)counts.set(r[key],1+(counts.get(r[key])||0));
  const rows=Array.from(counts).sort(([a,x],[b,y])=>key==='year'?(+b||0)-(+a||0):y-x||compare(a,b));
  chart.replaceChildren();chart.dataset.view=view;
  if(!rows.length){chart.textContent='No papers match. Try removing a filter.';return}
  const max=Math.max(...counts.values());
  const legend=document.createElement('div');
  legend.className='bib-legend';legend.tabIndex=0;
  legend.setAttribute('role','list');
  const stops=[];
  let running=0;
  for(const [label,n] of rows){
   const row=document.createElement('div');
   row.className='bib-row';row.setAttribute('role','listitem');
   const color=palette[values[key].indexOf(label)%palette.length];
   const fraction=n/chosen.length;
   stops.push(color+' '+running+'% '+(running+=100*fraction)+'%');
   row.style.setProperty('--series',color);
   row.style.setProperty('--length',100*n/max+'%');
   const name=document.createElement('span'),amount=document.createElement('b'),percent=document.createElement('span');
   name.textContent=label;amount.textContent=fmt(n);
   percent.textContent=fraction<.0005?'<0.1%':(100*fraction).toFixed(1)+'%';
   row.append(name,document.createElement('i'),amount,percent);
   legend.append(row);
  }
  if(view==='donut'){
   const donut=document.createElement('div');
   donut.className='bib-ring';donut.setAttribute('aria-hidden','true');
   donut.style.background='conic-gradient('+stops.join(',')+')';
   const center=document.createElement('b');
   center.textContent=fmt(chosen.length);donut.append(center);chart.append(donut);
  }
  chart.append(legend);
 }
 // Author filters
 function refresh(){
  const terms=plain(input.value).split(/\s+/).filter(Boolean);
  const filters={},counts={};
  for(const key of dimensions){
   const selected=boxes.filter(box=>box.dataset.dimension===key&&box.checked);
   filters[key]=new Set(selected.map(box=>box.value));
   counts[key]=new Map();
   const summary=$('[data-key="'+key+'"] summary span');
   summary.textContent=selected.length===0?'All':selected.length===1?selected[0].value:selected.length+' selected';
  }
  chosen=[];
  for(const r of records){
   const match=authorMatch(r)&&terms.every(term=>r.text.includes(term));
   const excluded=dimensions.filter(key=>filters[key].size&&!filters[key].has(r[key]));
   const show=match&&!excluded.length;
   if(r.el.hidden===show)r.el.hidden=!show;
   if(show)chosen.push(r);
   if(match)for(const key of dimensions){
    if(!excluded.length||(excluded.length===1&&excluded[0]===key)){
     const map=counts[key];
     map.set(r[key],1+(map.get(r[key])||0));
    }
   }
  }
  for(const box of boxes){
   const n=counts[box.dataset.dimension].get(box.value)||0;
   box.parentElement.querySelector('small').textContent=fmt(n);
  }
  let any=false;
  for(let i=grouped.length-1;i>=0;i--){
   const el=grouped[i];
   if(el.classList.contains('grp')){el.hidden=order.value!=='publication'||!any;any=false}
   else if(!el.hidden)any=true;
  }
  $('.bib-count').textContent=fmt(chosen.length)+' of '+fmt(records.length);
  for(const b of buttons){
   b.disabled=!chosen.length;
   b.title='Download '+fmt(chosen.length)+' citations without summaries';
  }
  $('.bib-reset').disabled=!input.value&&!authorActive()&&!boxes.some(b=>b.checked);
  $('.bib-status').textContent='';
  draw();
 }
 function sortList(){
  const byGroup=order.value==='publication';
  list.classList.toggle('by-publication',byGroup);
  list.replaceChildren(...(byGroup?grouped:original));
  refresh();
 }
 order.onchange=sortList;
 for(const box of boxes)box.onchange=refresh;
 input.addEventListener('input',refresh);
 $('.bib-reset').onclick=()=>{
  resetAuthors();
  input.value='';
  for(const b of boxes)b.checked=false;
  refresh();
 };
 $('#bib-breakdown').onchange=draw;
 for(const button of all('[data-view-mode]'))button.onclick=()=>{
  view=button.dataset.viewMode;
  for(const b of all('[data-view-mode]'))b.setAttribute('aria-pressed',String(b===button));
  draw();
 };
 for(const b of buttons)b.onclick=()=>{
  const entries=Array.from(list.querySelectorAll('li[data-entry]:not([hidden])'));
  if(!entries.length)return;
  try{
   const link=document.createElement('a');
   const url=URL.createObjectURL(wordFile(entries));
   link.href=url;link.download='Chicago-bibliography-'+entries.length+'.docx';
   document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
   $('.bib-status').textContent='Word export prepared for '+fmt(entries.length)+' '+(entries.length===1?'citation.':'citations.');
  }catch(e){
   $('.bib-status').textContent='Unable to prepare the Word file. Please retry.';
   console.error(e);
  }
 };
 sortList();
}
explore();

})();
