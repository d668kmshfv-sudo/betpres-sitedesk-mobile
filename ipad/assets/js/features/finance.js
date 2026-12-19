/* SiteDesk – prehľad financií. Všetky zápisy vykonávajú pôvodné formuláre. */
;(()=>{
'use strict'
const id=x=>document.getElementById(x),panel=id('billing'),sidebar=document.querySelector('#sidebar [data-view="billing"]')
if(!panel||!sidebar||typeof renderBilling!=='function'||typeof showView!=='function')return
const routes=['billing','workStatements','contracts','investorStatements'],labels=['Fakturácia','Súpisy prác','Zmluvy','Investor']
const enc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const amount=x=>Math.round(parseWorkNumber(x)*100),money=n=>n==null?'—':eur.format(n/100),total=(a,fn)=>a.reduce((s,x)=>s+fn(x),0)
const pct=(x,y)=>y>0?(100*x/y).toLocaleString('sk-SK',{maximumFractionDigits:1})+' %':'—'
const btn=(a,t,c='')=>'<button type="button" class="'+c+'" data-action="'+enc(a)+'">'+enc(t)+'</button>'
function overview(assignments,billings){
 const map=new Map()
 for(const a of assignments)map.set(a.companyId,{id:a.companyId,a,rows:[]})
 for(const b of billings){
  if(!map.has(b.companyId))map.set(b.companyId,{id:b.companyId,rows:[]})
  map.get(b.companyId).rows.push(b)
 }
 return Array.from(map.values(),x=>{
  const a=x.a,base=amount(a?.contractPrice),extra=total(a?.addenda||[],d=>amount(d.price)),used=total(x.rows,b=>amount(b.amount))
  x.rows.sort((p,q)=>String(q.month||'').localeCompare(String(p.month||'')))
  const fallback=amount(a?.billingContractPrice)||amount(x.rows.find(b=>amount(b.contractPrice)>0)?.contractPrice)
  const price=base>0?base+extra:fallback>0?fallback:null
  const byMonth=new Map()
  for(const b of x.rows)byMonth.set(b.month,(byMonth.get(b.month)||0)+amount(b.amount))
  return {...x,name:company(x.id)?.name||'Nepriradená firma',base,extra,used,price,byMonth,fromBilling:base<=0&&price!=null,left:price==null?null:price-used}
 }).sort((a,b)=>a.name.localeCompare(b.name,'sk'))
}
const host=document.createElement('div')
host.id='sdFinance'
panel.prepend(host)
const root=host.attachShadow({mode:'open'})
let selected=null,tab=0,search='',project=null,year=todayISO().slice(0,4),advanced=false
const css=()=>'<style>'+styles+'</style>'
function navigation(idx){return '<nav aria-label="Financie">'+labels.map((t,i)=>btn('tab'+i,t,i===idx?'on':'')).join('')+'</nav>'}
function choose(i){
 if(i===1){
  selectedWorkCompanyId=selected||''
  selectedWorkDocFilter=''
  selectedWorkItemIds.clear()
  lastWorkSelectionIndex=-1
 }
 tab=i;advanced=false
 if(i===2||i===0)showView('billing')
 else showView(routes[i])
}
function canWrite(){
 return !(typeof cloudSessionUser==='function'&&cloudSessionUser()&&!['owner','editor'].includes(cloudConfig.currentRole))
}
function data(){
 return overview(activeAssignments(),state.billings.filter(b=>b.projectId===state.selectedProjectId))
}
function meter(x){
 const width=x.price>0?Math.max(0,Math.min(100,x.used*100/x.price)):0
 return '<div class="meter"><i style="width:'+width+'%"></i></div>'
}
function hero(rows){
 const used=total(rows,r=>r.used),priced=rows.filter(r=>r.price!=null),cost=total(priced,r=>r.price),billed=total(priced,r=>r.used),left=cost-billed
 const missing=rows.length-priced.length,manual=rows.filter(r=>r.fromBilling).length
 return `<section class="hero"><div class="row"><div><small>Vyfakturované bez DPH · celá stavba</small><strong>${money(used)}</strong></div><b>${pct(billed,cost)}</b></div>${meter({price:cost,used:billed})}<div class="stats"><div><small>Zmluvy s dodatkami</small><b>${money(priced.length?cost:null)}</b></div><div><small>${left<0?'Nad zmluvou':'Zostáva fakturovať'}</small><b>${money(priced.length?Math.abs(left):null)}</b></div><div><small>Započítané dodatky</small><b>${money(total(priced,r=>r.fromBilling?0:r.extra))}</b></div></div>
 ${missing?'<p>Bez ceny · '+missing+' z '+rows.length+'. Percento a zostatok počítame len pri známych cenách.</p>':''}
 ${manual?'<p>Cena prevzatá z fakturácie · '+manual+'. Dodatky sa k nej nepripočítavajú.</p>':''}</section>`
}
function line(t,s,v,a=''){
 const tag=a?'button':'div'
 return '<'+tag+' class="row line"'+(a?' data-action="'+enc(a)+'"':'')+'><span>'+enc(t)+'<small>'+enc(s)+'</small></span><b>'+money(v)+'</b></'+tag+'>'
}
function detail(x){
 const a=x.a,editable=canWrite()&&a&&!id('addBillingBtn').disabled
 const invoices='<h3>História fakturácie</h3>'+ (x.rows.map((r,i)=>line(formatBillingMonth(r.month),billingRecordDescription(r)||r.billingDocumentLabel||'Bez popisu',amount(r.amount),editable?'edit'+i:'')).join('')||'<p>Zatiaľ bez fakturácie.</p>')
 const agreements='<h3>Zmluva a dodatky</h3>'+line(a?assignmentDocRef(a):'Bez priradenia',a?.scope||'',x.base||null,a&&canWrite()?'contract':'')+(a?.addenda||[]).map((d,i)=>line(assignmentAddendumLabel(d),d.name,amount(d.price),canWrite()?'extra'+i:'')).join('')+
 line(x.fromBilling?'Cena z fakturácie':'Cena s dodatkami','Bez DPH',x.price)
 return `<aside><div class="row"><h2>${enc(x.name)}</h2>${btn('back','Zavrieť')}</div><small>${enc(a?.scope||'')}</small>${meter(x)}
 ${line('Vyfakturované',pct(x.used,x.price),x.used)}
 ${line(x.left<0?'Nad zmluvou':'Zostáva',x.left==null?'Chýba zmluvná cena':'',x.left==null?null:Math.abs(x.left))}
 <div class="actions">${editable?btn('bill','+ Faktúra','primary')+btn('add','+ Dodatok')+btn('contract','Upraviť zmluvu'):''}${a?btn('tab1','Súpis prác'):''}</div>
 ${tab===2?agreements+invoices:invoices+agreements}
 ${a?.orders?.length?'<p>Samostatné objednávky nie sú zahrnuté v zmluvnej cene. Fakturácia zahŕňa všetky doklady firmy.</p>':''}</aside>`
}
function list(rows){
 const visible=rows.filter(x=>(x.name+' '+(x.a?.scope||'')+' '+(x.a?.contractNo||'')).toLocaleLowerCase('sk').includes(search.trim().toLocaleLowerCase('sk')))
 const months=Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0'))
 const bars=months.map(m=>total(visible,x=>x.byMonth.get(m)||0)),max=Math.max(1,...bars)
 const chart=tab===2?'':`<div class="row legend"><small>Fakturácia za rok ${year}</small><b>${money(total(bars,v=>v))}</b></div><div class="chart">${bars.map((v,i)=>'<button data-action="month'+i+'" title="'+money(v)+'" aria-label="'+months[i]+' · '+money(v)+'"><i style="height:'+Math.max(2,Math.round(v/max*52))+'px"></i>'+String(i+1).padStart(2,'0')+'</button>').join('')}</div>`
 const head=tab===2?['Firma','ZoD / obj.','Cena','Dodatky','Spolu']:['Firma','Vyfakturované','Zostáva',...months.map(m=>m.slice(-2)+'/'+year.slice(2))]
 const empty='<p>Žiadna firma v tomto výbere.</p>'
 const table='<div class="table"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+visible.map(x=>{
 const cells=tab===2?[enc(x.a?assignmentDocRef(x.a):'—'),money(x.base||null),money(x.extra),money(x.price)]:[money(x.used),money(x.left),...months.map(m=>money(x.byMonth.get(m)))]
 return '<tr class="'+(x.id===selected?'sel':'')+'"><th>'+btn('firm'+rows.indexOf(x),x.name)+'</th>'+cells.map(t=>'<td>'+t+'</td>').join('')+'</tr>'
 }).join('')+'</tbody></table></div>'
 const cards='<div class="cards">'+visible.map(x=>`<button class="company" data-action="firm${rows.indexOf(x)}"><span class="row"><span>${enc(x.name)}<small>${enc(x.a?.scope||'')}</small></span><b>${money(tab===2?x.price:x.used)} ›</b></span>${tab===2?'':meter(x)}<span class="row"><small>${tab===2?'Dodatky '+money(x.extra):pct(x.used,x.price)}</small><small>${tab===2?(x.fromBilling?'Cena z fakturácie':'S dodatkami'):(x.left==null?'Chýba cena':(x.left<0?'Nad zmluvou ':'Zostáva ')+money(Math.abs(x.left)))}</small></span></button>`).join('')+'</div>'
 return chart+(visible.length?cards+table:empty)
}
function render(){
 if(!panel.classList.contains('active'))return
 if(project!==state.selectedProjectId){selected=null;search='';project=state.selectedProjectId;year=todayISO().slice(0,4)}
 const rows=data(),x=rows.find(r=>r.id===selected)
 if(!x)selected=null
 const years=[...new Set([year,todayISO().slice(0,4),...rows.flatMap(r=>r.rows.map(b=>String(b.month||'').slice(0,4)))])].filter(y=>/^\d{4}$/.test(y)).sort().reverse()
 panel.classList.toggle('finNative',advanced)
 const old=root.querySelector('.table')?.scrollLeft||0,prev=root.querySelector('aside')?.scrollTop||0
 root.innerHTML=css()+`<div class="row"><div><h1>Financie</h1><small>${enc(activeProject()?.name)}</small></div>${canWrite()&&!advanced?(tab===2?btn('assign','+ Zmluva','primary'):btn('new','+ Faktúra','primary')):''}</div>
 ${advanced?'':hero(rows)}${navigation(tab)}
 <div class="row tools">${btn('advanced',advanced?'← Prehľad':'Podrobná fakturácia','link')}${tab===2||advanced?'':'<select aria-label="Rok grafu a tabuľky">'+years.map(y=>'<option '+(year===y?'selected':'')+'>'+y+'</option>').join('')+'</select>'}</div>
 ${advanced?'':'<div class="layout '+(x?'chosen':'')+'"><section><input type="search" aria-label="Hľadať firmu" placeholder="Firma, práca alebo číslo zmluvy" value="'+enc(search)+'"><div id="results">'+list(rows)+'</div></section>'+(x?detail(x):'')+'</div>'}`
 const input=root.querySelector('input')
 if(input)input.oninput=()=>{search=input.value;root.querySelector('#results').innerHTML=list(rows)}
 const picker=root.querySelector('select')
 if(picker)picker.onchange=()=>{year=picker.value;render()}
 const table=root.querySelector('.table');if(table)table.scrollLeft=old
 const side=root.querySelector('aside');if(side)side.scrollTop=prev
}
root.addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.action
 if(!action||!panel.classList.contains('active'))return
 if(project!==state.selectedProjectId)return render()
 const rows=data(),x=rows.find(r=>r.id===selected)
 if(action.startsWith('tab'))return choose(+action.slice(3))
 if(action.startsWith('firm'))selected=rows[+action.slice(4)]?.id
 else if(action==='back')selected=null
 else if(action==='advanced'){advanced=!advanced;selected=null;tab=0}
 else if(action.startsWith('month')){
  advanced=true;selected=null
  id('billingCompanyFilter').value='';id('billingSearch').value=search;id('billingYearFilter').value=year
  id('billingMonthFilter').value=year+'-'+String(+action.slice(5)+1).padStart(2,'0')
  renderBilling()
 }else{
  if(!canWrite())return
  if(action==='assign')return openAssignment()
  if(action==='new')return id('addBillingBtn').click()
  if(!x?.a)return
  if(action==='bill'&&!id('addBillingBtn').disabled)return openBillingEditor(null,{companyId:x.id,month:todayISO().slice(0,7)})
  if(action==='contract')return openAssignment(x.id)
  if(action==='add')return openAssignmentAddendum(x.a.id)
  if(action.startsWith('extra'))return openAssignmentAddendum(x.a.id,x.a.addenda[+action.slice(5)].id)
  if(action.startsWith('edit')&&!id('addBillingBtn').disabled)return openBillingEditor(x.rows[+action.slice(4)])
 }
 render()
 if(matchMedia('(max-width:800px)').matches)root.querySelector('aside')?.scrollIntoView({block:'start'})
})
const styles=`
:host{display:block;color:var(--sd-ink,#152b47);font:15px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums;min-width:0;max-width:100%}
*{box-sizing:border-box}h1,h2,h3{margin:0;letter-spacing:-.03em}h1{font-size:27px}h2{font-size:19px}h3{margin-top:20px;font-size:16px}
.row,.actions,nav{display:flex;align-items:center;justify-content:space-between;gap:8px}.row>*{min-width:0;overflow-wrap:anywhere}
button,input,select{font:600 14px system-ui;color:var(--sd-link,#1555c2);background:var(--sd-hover,#edf4ff);border:0;border-radius:11px;cursor:pointer;min-height:42px;padding:10px 12px}
button:hover{filter:brightness(.94)}input{font-size:16px;width:100%;font-weight:400;cursor:text;color:inherit;background:var(--sd-input,#f6f8fc);border:1px solid var(--sd-line,#dde6ef)}
.primary,.on{background:#155dd9;color:white}nav{background:var(--sd-line,#e3eaf5);padding:4px;border-radius:14px;gap:2px;flex-shrink:0}nav button{flex:1;background:transparent;color:inherit;padding:8px 2px}
.tools{margin:8px 0}.link{padding-left:0;background:transparent}small,p{font-weight:450;font-size:13px;color:var(--sd-muted,#576e86);display:block}
section,aside{background:var(--sd-surface,white);border:1px solid var(--sd-line,#dde6ef);border-radius:18px;padding:18px;min-width:0}
.hero{margin:15px 0;background:linear-gradient(112deg,#103565,#1557b1);color:white;border:none}.hero small,.hero p{color:#d8eaff}.hero p{margin:8px 0 0}.hero strong{display:block;font-size:clamp(22px,3vw,34px);letter-spacing:-1px}.hero .row b{font-size:21px;color:#9ff4e3}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.stats b{font-size:17px}
.meter{height:7px;background:var(--sd-line,#e6edf7);border-radius:9px;overflow:hidden;margin:11px 0}.meter i{height:100%;background:#286ee5;display:block}.hero .meter{background:#ffffff33}.hero i{background:#70e1cf}
.layout{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.chosen{grid-template-columns:minmax(0,1fr) minmax(320px,34%)}aside{scroll-margin:80px;max-height:73vh;overflow:auto;align-self:start}
.actions{flex-wrap:wrap;margin:15px 0}.actions button{flex:1 0 110px}
.line,.company{padding:13px 0;border-radius:0;text-align:left;border-top:1px solid var(--sd-line,#dde6ef);background:transparent;color:inherit;width:100%;font-size:14px}
.line b,.company b{white-space:nowrap}button.line span{color:var(--sd-link,#1555c2)}.company{display:block;font-size:16px}.line:hover,.company:hover{background:var(--sd-hover,#edf4ff)}
.cards{display:none}.table{overflow:auto;max-height:58vh;margin-top:8px}table{font:13px system-ui;width:100%;border-spacing:0;text-align:right;white-space:nowrap;color:inherit}th,td{padding:10px;border-bottom:1px solid var(--sd-line,#dde6ef)}thead th{position:sticky;top:0;background:var(--sd-hover,#edf4ff);z-index:2}th:first-child{text-align:left;position:sticky;left:0;background:var(--sd-surface,white)}thead th:first-child{z-index:3}tbody th{padding:0}th button{text-align:left;width:100%;background:none;max-width:210px;white-space:normal;overflow-wrap:anywhere}.sel,.sel th,tbody tr:hover,tbody tr:hover th{background:var(--sd-hover,#edf4ff)}
.legend{margin-top:12px}.chart{display:flex;align-items:end;gap:5px;margin:6px 0 14px}.chart button{min-width:0;flex:1;background:none;font-size:11px;padding:0 0 4px;display:grid;align-content:end;gap:5px;height:76px}.chart button:hover{background:var(--sd-hover,#edf4ff)}.chart i{display:block;background:#4181ed;border-radius:5px 5px 2px 2px}
@media(max-width:800px){.hero,aside,section{padding:14px}.stats{grid-template-columns:1fr 1fr}.stats div:last-child{grid-column:1/-1;display:flex;justify-content:space-between;border-top:1px solid #ffffff33;padding-top:8px}.stats b{font-size:14px}.hero small{font-size:12px}.table,.chosen>section{display:none}.cards{display:block}.chosen{grid-template-columns:1fr}aside{max-height:none;overflow:visible}nav button{font-size:12px}button{font-size:13px}.company{font-size:15px}.company small{font-size:12px}h1{font-size:24px}.chart{gap:3px}}
@media(max-width:360px){nav{display:grid;grid-template-columns:1fr 1fr}.stats b{font-size:13px}}
`
const style=document.createElement('style')
style.textContent=`
@media screen{
html body #sidebar.site-sidebar .site-nav button[data-view="billing"]{display:grid!important}
html body #sidebar.site-sidebar .site-nav button:is([data-view="workStatements"],[data-view="investorStatements"]){display:none!important}
html body.sitedesk-v3 #billing.active{display:block!important;max-width:100%;min-width:0}
html body.sitedesk-v3 #billing:not(.finNative)>:not(#sdFinance,#billingMismatchNotice){display:none!important}
html body .finSwitch{display:block;flex:none;margin:0 0 10px;grid-column:1/-1}
@media(max-width:800px){
html body.sitedesk-v3 #sidebar.site-sidebar .site-nav .nav-group:has([data-view="billing"]){display:block!important}
html body.sitedesk-v3 #workStatements.active,html body.sitedesk-v3 #investorStatements.active{display:block!important;height:auto!important;min-width:0!important;overflow:visible!important;padding-bottom:100px!important}
html body.sitedesk-v3 #investorStatements .investor-table-wrap,html body #billing .table-wrap{overflow:auto!important;max-width:100%!important}
html body.sitedesk-v3 #investorStatements :is(.investor-head,.investor-toolbar,.investor-head-actions){display:flex!important;flex-wrap:wrap;gap:8px}
html body.sitedesk-v3 #investorStatements .investor-summary{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important}
html body.sitedesk-v3 #investorStatements .investor-table :is(th,td){position:static!important}
html body.sitedesk-v3 #billing .billing-filter-panel{display:grid!important;grid-template-columns:1fr!important}
html body.sitedesk-v3 :is(#billingModal,#assignmentAddendumModal,#assignCompanyModal) .modal-actions{position:static!important}
}}
@media print{#sdFinance,.finSwitch{display:none!important}}`
document.head.append(style)
sidebar.lastElementChild.textContent='Financie'
sidebar.setAttribute('aria-label','Financie')
for(const i of [1,3]){
 const bar=document.createElement('div')
 bar.className='finSwitch'
 const target=bar.attachShadow({mode:'open'})
 target.innerHTML=css()+navigation(i)
 target.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.action;if(a&&+a.slice(3)!==i)choose(+a.slice(3))})
 id(routes[i]).prepend(bar)
}
const previous=showView
showView=function(view){
 if(!routes.includes(view)||view==='contracts')return previous(view)
 if(view==='billing'&&tab!==2)tab=0
 if(matchMedia('(max-width:800px)').matches){
  document.body.classList.remove('workers-focus-mode')
  document.body.classList.toggle('work-focus-mode',view==='workStatements')
  if(id('siteSectionTitle'))id('siteSectionTitle').textContent='Financie'
  document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active',el.id===view))
  document.querySelectorAll('.nav-btn').forEach(el=>el.classList.toggle('active',el===sidebar))
  id('sidebar').classList.remove('open')
  scheduleSiteDeskViewRender(view)
  window.scrollTo(0,0)
 }else previous(view)
 sidebar.classList.add('active')
 if(id('siteSectionTitle'))id('siteSectionTitle').textContent='Financie'
 if(view==='billing')render()
}
sidebar.addEventListener('click',()=>{tab=0;selected=null;advanced=false;search=''},true)
for(const form of ['billingForm','assignCompanyForm','assignmentAddendumForm']){
 id(form)?.addEventListener('submit',()=>queueMicrotask(render))
}
new MutationObserver(render).observe(id('billingTable'),{childList:true})
render()
})()
