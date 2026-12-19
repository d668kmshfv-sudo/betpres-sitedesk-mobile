/* SiteDesk • presentation and navigation only */
(()=>{
'use strict'
const sidebar=document.getElementById('sidebar'),menu=document.getElementById('menuBtn')
if(!sidebar||!menu)return
const shapes={
 dashboard:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 quick:'M13 2 4 14h7l-1 8 10-13h-8z',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h1m4 0h1m-6 3h1',
 workers:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm4-3a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5v2',
 defects:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7v6m0 4h.01',
 siteMeetings:'M3 4h15v11H9l-6 4z M21 9v12l-5-3h-4',
 controlDays:'M9 5H5v16h14V5h-4M9 3h6v4H9z M8 14l3 3 5-6',
 billing:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6m-6 4h3',
 workStatements:'M3 6l2 2 3-4m3 2h10M3 13l2 2 3-4m3 2h10M4 20h2m5 0h10',
 investorStatements:'M3 4h18v16H3zM3 9h18M9 9v11m6-11v11M3 15h18',
 materialSamples:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
 handover:'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4',
 acceptance:'M14 2H5v20h14V7z M14 2v6h5M8 14l3 3 5-5',
 projects:'M3 21h18M6 21V3h9v18m0-12h5v12M9 7h3m-3 4h3m-3 4h3',
 companies:'M3 21h18M5 21V9l7-5 7 5v12m-9 0v-6h4v6M9 11h6',
 subcontractAdmin:'M3 5h18v13H3zM8 22h8m-4-4v4M7 9h10m-10 5h4',
 appearance:'M3 6h5m5 0h8M3 18h10m5 0h3M3 12h12m4 0h2M8 4h5v4H8zM13 16h5v4h-5zM15 10h4v4h-4z',
 cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 14 2 4 4 0 0 1-1 8z',
 data:'M4 15v6h16v-6M12 3v13m-5-5 5 5 5-5',
 documents:'M3 6V4h7l2 3h9v13H3zM3 10h18',
 mobileDiary:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 more:'M3 6h18M3 12h18M3 18h18',close:'M6 6l12 12M6 18 18 6',plus:'M12 4v16M4 12h16',
 cube:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',
 tasks:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2'
}
const icon=k=>'<svg aria-hidden="true" focusable="false" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+(shapes[k]||shapes.documents)+'"/></svg>'
const node=k=>sidebar.querySelector('[data-view="'+k+'"]')
function paint(){
 sidebar.querySelectorAll('button[data-view]').forEach(b=>{
 const el=b.querySelector('.nav-icon')
 if(!el||el.querySelector('svg'))return
 b.setAttribute('aria-label',b.lastElementChild.textContent.trim());el.innerHTML=icon(b.dataset.view)
 })
}
paint()
new MutationObserver(paint).observe(sidebar.querySelector('nav'),{childList:true,subtree:true})
document.querySelectorAll('#dashboard .site-hero-actions button[data-go]').forEach(b=>{let e=b.querySelector('span');if(e)e.innerHTML=icon(b.dataset.go)})
document.querySelectorAll('#dashboard .site-kpi-icon').forEach((e,i)=>e.innerHTML=icon(['workers','tasks','defects','billing','handover','acceptance'][i]))
menu.innerHTML=icon('more')
const brand=sidebar.querySelector('.site-brand'),close=document.createElement('button')
close.type='button';close.id='sdDismiss';close.setAttribute('aria-label','Zavrieť menu');close.innerHTML=icon('close')
close.onclick=()=>{sidebar.classList.remove('open');menu.focus({preventScroll:true})}
brand.append(close)
const name=document.createElement('b');name.className='sdName';name.textContent='SiteDesk';brand.querySelector('img')?.after(name)
const dock=document.createElement('nav');dock.id='sdDock';dock.setAttribute('aria-label','Rýchly prístup')
const links=[['dashboard','Prehľad'],['workers','Smenovky'],['quick','Pridať'],['defects','Vady'],['more','Menu']]
for(const [k,t] of links){
 const b=document.createElement('button');b.type='button';b.dataset.link=k;b.innerHTML=icon(k==='quick'?'plus':k)+'<span>'+t+'</span>'
 b.onclick=()=>{if(k==='more')menu.click();else if(node(k)&&!node(k).disabled&&node(k).getClientRects().length)node(k).click()}
 dock.append(b)
}
document.querySelector('.app-shell')?.append(dock)
function update(){
 const open=sidebar.classList.contains('open')
 menu.setAttribute('aria-expanded',String(open))
 for(const b of dock.children){
 const k=b.dataset.link,target=node(k)
 b.hidden=k!=='more'&&(!target||target.disabled||!target.getClientRects().length||getComputedStyle(target).visibility==='hidden')
 b.setAttribute('aria-current',target?.classList.contains('active')?'page':'false')
 }
}
new MutationObserver(update).observe(sidebar,{subtree:true,attributes:true,attributeFilter:['class','hidden','disabled','style']})
window.addEventListener('resize',update);window.addEventListener('load',update);update()
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('open'))close.click()})
})()

;(()=>{
 'use strict'
 const root=document.getElementById('defects'),get=id=>document.getElementById(id)
 if(!root||typeof filteredDefects!=='function'||typeof renderDefects!=='function')return
 const groups=get('defectCompanyGroups'),bar=root.querySelector('.defect-toolbar'),grid=bar.querySelector('.defect-filter-grid'),actions=bar.querySelector('.defect-selection-actions'),head=root.querySelector('.header-actions'),model=root.querySelector('.sd-model-bar')
 const el=(tag,cls,t)=>{const a=document.createElement(tag);a.className=cls;a.textContent=t||'';return a}
 const drawer=(title,cls)=>{const d=el('details',cls);d.append(el('summary','',title));return d}
 const more=drawer('Ďalšie možnosti','dvMore'),filters=drawer('Filtre','dvFilters'),batch=drawer('Výber a PDF','dvBatch')
 more.append(get('refreshMobileDefects'),get('recoverLocalDefects'));head.append(more)
 const quick=el('div','dvQuick'),tools=el('div','dvTools'),search=get('defectSearch').closest('label'),clear=el('button','ghost','Zrušiť filtre')
 clear.type='button';get('defectSearch').placeholder='Byt, firma, popis alebo číslo'
 filters.append(grid,clear)
 actions.prepend(get('exportSelectedDefectsPdf'));batch.append(actions)
 tools.append(search,filters,batch);bar.append(quick,tools)
 const modes=[['all','Všetky'],['open','Otvorené'],['late','Po termíne'],['done','Hotové']]
 let mode='all'
 const original=filteredDefects
 const pass=(x,k)=>k==='all'||(k==='late'?defectIsOverdue(x):defectIsClosed(x)===(k==='done'))
 filteredDefects=function(){return original().filter(x=>pass(x,mode))}
 for(const [key,name] of modes){
  const b=el('button','',name);b.type='button';b.dataset.mode=key;b.append(el('strong',''))
  b.onclick=()=>{mode=key;renderDefects()}
  quick.append(b)
 }
 const selects=[...grid.querySelectorAll('select')]
 clear.onclick=()=>{for(const s of selects)s.value='';get('defectSearch').value='';mode='all';renderDefects()}
 const sync=()=>{
  const rows=original()
  for(const b of quick.children){
   b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
   b.lastChild.textContent=rows.filter(x=>pass(x,b.dataset.mode)).length
  }
  const n=selects.filter(x=>x.value).length
  filters.firstChild.textContent=n?'Filtre · '+n:'Filtre'
  const count=Number(get('defectSelectedCount').textContent)
  batch.firstChild.textContent=count?'Výber a PDF · '+count:'Výber a PDF'
  root.classList.toggle('dvSelecting',batch.open||count>0)
  for(const g of groups.querySelectorAll('.defect-company-group')){
   const items=g.querySelectorAll('.defect-row')
   g.querySelector('.defect-company-head span').textContent=items.length+' '+(items.length===1?'záznam':items.length<5?'záznamy':'záznamov')
   for(const r of items){
    const status=r.querySelector('.defect-status'),main=r.querySelector('.defect-main'),num=r.querySelector('.defect-number'),meta=r.querySelector('.defect-meta'),edit=r.querySelector('[data-edit-defect]')
    if(!status||!main||!num||!edit||r.hasAttribute('data-dv'))continue
    r.dataset.dv='1'
    r.classList.toggle('dvLate',status.classList.contains('overdue'))
    const loc=main.querySelector('strong'),who=meta.querySelector('strong')
    if(who.textContent===g.querySelector('.defect-company-head strong').textContent)who.hidden=true
    const top=el('div','dvTop')
    top.append(loc,status);main.prepend(top)
    const due=num.querySelector('small');due.textContent=due.textContent==='bez termínu'?'Bez termínu':'Do '+due.textContent
    const del=r.querySelector('[data-delete-defect]'),d=drawer('•••','dvDelete')
    d.firstChild.setAttribute('aria-label','Ďalšie akcie pre '+num.querySelector('strong').textContent)
    del.before(d);d.append(del)
    edit.setAttribute('aria-label','Upraviť '+loc.textContent+' '+num.querySelector('strong').textContent)
    main.onclick=()=>edit.click()
   }
  }
 }
 batch.ontoggle=()=>root.classList.toggle('dvSelecting',batch.open||Number(get('defectSelectedCount').textContent)>0)
 new MutationObserver(sync).observe(groups,{childList:true})
 if(model){
 const toggle=model.querySelector('button')
 const switchView=()=>{const on=toggle.getAttribute('aria-expanded')==='true'&&!model.hidden;root.classList.toggle('dvModel',on);if(on&&toggle.textContent!=='← Zoznam vád')toggle.textContent='← Zoznam vád'}
 new MutationObserver(switchView).observe(model,{attributes:true,subtree:true,attributeFilter:['aria-expanded','hidden']});switchView()
 }
 root.classList.add('dvReady');sync()
})()

;(()=>{
 const modal=document.getElementById('defectModal'),card=modal?.querySelector('.modal-card')
 if(!card)return
 const vv=window.visualViewport,mq=matchMedia('(max-width:950px)')
 let frame,timers=[]
 function position(){
  const field=document.activeElement
  const typing=mq.matches&&!modal.classList.contains('hidden')&&modal.contains(field)&&field.matches('textarea,input:not([type=date],[type=file],[type=hidden],[type=checkbox])')
  const h=vv?.height||innerHeight,top=vv?.offsetTop||0
  modal.toggleAttribute('data-dk-typing',typing)
  modal.style.setProperty('--dk-h',h+'px')
  modal.style.setProperty('--dk-y',top+'px')
  modal.style.setProperty('--dk-pad',Math.round(h*.38)+'px')
  if(!typing)return
  const r=field.getBoundingClientRect(),box=card.getBoundingClientRect()
  const lo=Math.max(box.top,top),hi=Math.min(box.bottom,top+h)
  if(hi>lo)card.scrollTop+=r.top+r.height/2-(lo+(hi-lo)*.51)
 }
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(position)}
 function settle(){timers.forEach(clearTimeout);queue();timers=[100,330,600].map(ms=>setTimeout(queue,ms))}
 modal.addEventListener('focusin',settle)
 modal.addEventListener('focusout',settle)
 modal.addEventListener('input',queue)
 vv?.addEventListener('scroll',queue,{passive:true})
 vv?.addEventListener('resize',queue,{passive:true})
 window.addEventListener('resize',queue,{passive:true})
 new MutationObserver(records=>{
  if(records.some(r=>r.oldValue?.split(' ').includes('hidden')!==modal.classList.contains('hidden'))){
   if(!modal.classList.contains('hidden'))card.scrollTop=0
   settle()
  }
 }).observe(modal,{attributes:true,attributeFilter:['class'],attributeOldValue:true})
 queue()
})()
