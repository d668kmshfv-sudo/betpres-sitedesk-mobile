/* SiteDesk – úpravy tlačových šablón. Nemenia uložené údaje ani export Wordu. */
;(()=>{
'use strict'
const preview=window.showPdfPreview
if(preview)window.showPdfPreview=function(p){
 if(!p?.html)return preview.apply(this,arguments)
 let html=p.html
 if(html.includes('class="timesheet-page"')){
 html=html.replace('</head>',`<style>
 .timesheet-page{min-height:195mm}
 table.betpres-employee-timesheet-table{height:151mm}
 .betpres-employee-timesheet-table tbody :is(tr,td){height:8.7mm}
 .betpres-employee-timesheet-table tbody td.name strong{font-size:10px;line-height:1.04}
 .betpres-employee-timesheet-table td.name small{display:inline;margin:0 1mm;font-size:7px}
 .betpres-employee-timesheet-table td.name :is(.employee-reward,.worker-type-badge){margin:0;padding:0 .45mm;vertical-align:middle;line-height:1.1}
 </style></head>`)
 }
 if(html.includes('class="passport-page"')){
 const d=new DOMParser().parseFromString(html,'text/html'),pages=[...d.querySelectorAll('.passport-page')]
 const style=d.createElement('style')
 style.textContent='.passport-table :is(td,th){overflow-wrap:anywhere}.passport-table .material{width:46mm}.passport-table .manufacturer{width:30mm}.passport-table .use{width:43mm}.passport-table .status{width:32mm}.passport-table .person{width:auto}.passport-table td{padding:.75mm 1mm}'
 d.head.append(style)
 const rows=pages.flatMap(page=>[...page.querySelectorAll('tbody tr')])
 if(pages.length&&rows.length){
 const template=pages[0];pages.forEach(page=>page.remove())
 for(let i=0;i<rows.length;i+=8){
 const page=template.cloneNode(true)
 page.querySelector('tbody').replaceChildren(...rows.slice(i,i+8))
 const foot=page.querySelector('.page-foot')
 if(foot)foot.innerHTML=foot.innerHTML.replace(/Strana\s*\d+\s*\/\s*\d+/i,'Strana '+(1+i/8)+' / '+Math.ceil(rows.length/8))
 d.body.append(page)
 }
 }
 html='<!doctype html>'+d.documentElement.outerHTML
 }
 if(html.includes('class="defect-print-page"')){
 html=html.replace(/<div class="defect-photo-continuation">[^<]*<\/div>\s*(?=<div class="defect-print-photos"[^>]*>\s*<\/div>)/g,'')
 }
 return preview.call(this,{...p,html})
}
if(typeof acceptancePrintHtml!=='function')return
const original=acceptancePrintHtml
acceptancePrintHtml=function(x,options){
 if(options?.fullLists)return original(x,options)
 const d=new DOMParser().parseFromString(original(x,{fullLists:true}),'text/html')
 const style=d.createElement('style')
 style.textContent='.ap-content .ap-table td,.ap-content .ap-table th{padding:1mm 1.4mm}.ap-docs td,.ap-defects,.ap-appendix{overflow-wrap:anywhere}.ap-appendix{font:11px/1.35 Arial;color:#142a45}.ap-appendix h2{font-size:15px}.ap-appendix p{margin:0;padding:1.3mm;border-bottom:1px solid #d5dee6;white-space:pre-wrap}'
 d.head.append(style)
 const extra=[]
 function split(parent,selector,name,limit,maxChars){
 if(!parent)return
 const rows=[...parent.querySelectorAll(selector)]
 if(rows.length<=limit&&rows.every(r=>r.textContent.length<=maxChars))return
 const values=rows.map(r=>r.cells?[...r.cells].map(c=>c.textContent.trim()).join('   '):r.textContent.trim()).filter(Boolean)
 if(!values.length)return
 extra.push({name,values})
 const note='Pozri prílohu k protokolu · počet položiek '+values.length
 if(rows[0]?.cells){
 const row=rows[0];row.cells[0].colSpan=row.cells.length
 row.cells[0].textContent=note
 while(row.cells.length>1)row.deleteCell(1)
 rows.slice(1).forEach(r=>r.remove())
 }else parent.textContent=note
 }
 split(d.querySelector('.ap-section-title + table.ap-table'),'tr:has(td)','Dodatky k zmluve',4,90)
 split(d.querySelector('.ap-docs'),'tr','Odovzdané listinné doklady',6,85)
 split(d.querySelector('.ap-defects'),'div','Vady a nedorobky',12,90)
 const footer=d.querySelector('.ap-footer-note')
 if(footer)footer.textContent=extra.length?'Príloha k protokolu obsahuje úplné zoznamy uvedené na nasledujúcich stranách.':''
 const first=d.querySelector('.ap-page')
 for(const {name,values} of extra){
 let box,space=0
 for(const value of values){
 const parts=value.match(/[\s\S]{1,950}/gu)||[]
 for(const part of parts){
 const weight=part.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/50)),2)
 if(space<weight){
 const page=first.cloneNode(true),content=page.querySelector('.ap-content')
 box=d.createElement('div');box.className='ap-appendix'
 const h=d.createElement('h2');h.textContent='Príloha · '+name
 box.append(h);content.replaceChildren(content.querySelector('.ap-title'),box)
 d.body.insertBefore(page,d.body.querySelector('script'));space=41
 }
 const row=d.createElement('p');row.textContent=part;box.append(row);space-=weight
 }
 }
 }
 const titles=d.querySelectorAll('.ap-page .ap-title tr:first-child td:last-child')
 titles.forEach((cell,i)=>cell.textContent='str. '+(i+1)+'/'+titles.length)
 return '<!doctype html>'+d.documentElement.outerHTML
}
})()
