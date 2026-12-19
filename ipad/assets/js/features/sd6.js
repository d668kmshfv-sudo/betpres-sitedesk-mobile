/* SiteDesk – rozhranie smenoviek. Dáta spravuje existujúca evidencia. */
(()=>{
'use strict'
const panel=document.getElementById('workers')
if(!panel||typeof workerSheet!=='function'||typeof betpresTimesheet!=='function')return
const host=document.createElement('div')
host.id='sdShiftHost'
const root=host.attachShadow({mode:'open'})
root.innerHTML='<style>*{box-sizing:border-box}:host{--ink:#112444;--sub:#61728b;--blue:#125bd6;--pale:#e8f0fe;--bg:#f3f6fa;--card:white;--line:#e1e7ef;--rad:19px;margin:0;font:15px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink);font-variant-numeric:tabular-nums}:host[data-t="1"]{--bg:#f1f3ef;--ink:#1c342f;--blue:#106a59;--pale:#daf1e9;--line:#dce4df;--sub:#557269;--rad:10px}:host[data-t="2"]{--bg:#0e1929;--ink:#ecf4ff;--card:#1b2b40;--blue:#317aea;--sub:#b4c3d6;--line:#34485d;--pale:#274674;--rad:17px} .wrap{max-width:1330px;margin:auto;padding:0 32px}.row,.between,button,.tools,.stat{display:flex;align-items:center;gap:10px}.between{justify-content:space-between}header{background:var(--card);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5}header .wrap{height:74px}header b{font-size:20px;letter-spacing:-.7px}em{font-style:normal;color:var(--sub);font-weight:500}img{width:103px;padding:3px;background:white;border-radius:8px}header img{margin-right:9px}.demo,.pill{font-size:11px;font-weight:700;letter-spacing:.8px;padding:7px 10px;background:var(--pale);border-radius:8px}.layout{display:grid;grid-template-columns:198px minmax(0,1fr);gap:30px}aside{align-self:start;position:sticky;top:98px}nav{display:grid;gap:5px;margin-bottom:32px}button,input,textarea,select{font:inherit;color:inherit;border:0;border-radius:12px;padding:12px;background:transparent;min-width:0}button{font-weight:600;cursor:pointer;justify-content:center;transition:background .15s,transform .15s;font-size:14px}button:hover{background:var(--pale)}button:active{transform:scale(.97)}svg{width:19px;height:19px;flex-shrink:0;stroke-width:1.9}nav button{justify-content:start;padding:14px;color:var(--sub)}.active,.soft{background:var(--pale);color:var(--ink)}.primary,.primary:hover{color:white;background:var(--blue)}.primary:hover{filter:brightness(.93)}.full{width:100%}main{padding:30px 0 70px;min-width:0}h1,h2,h3,p{margin:0}h1{font-size:30px;letter-spacing:-1px}h2{font-size:18px;letter-spacing:-.4px}p,small{font-size:13px;color:var(--sub);line-height:1.5}small{font-size:12px}p{margin-top:5px}.tools{margin:20px 0;flex-wrap:wrap}.tools button{background:var(--card);border:1px solid var(--line)}.tools .active{color:white;background:var(--blue)}section,.stat{background:var(--card);border-radius:var(--rad);border:1px solid var(--line);padding:20px;min-width:0}section+section{margin-top:16px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0 16px}.stat{align-items:flex-start;flex-direction:column;gap:9px;justify-content:start;text-align:left}.stat strong{font-size:34px;letter-spacing:-1px}.stat .row{font-size:13px;color:var(--sub)}.stat svg{color:var(--blue)}.warn,.stat.warn svg{color:#d55632}:host[data-t="2"] .warn{color:#ff997f}.split{display:grid;grid-template-columns:1.22fr 1fr;gap:16px;align-items:start}.item{width:100%;text-align:left;justify-content:space-between;gap:10px;padding:16px 0;border-radius:0;border-top:1px solid var(--line);overflow-wrap:anywhere;line-height:1.4}.item small{display:block;font-weight:400;margin-top:3px}.item .pill{white-space:nowrap;letter-spacing:0;font-size:12px}.pill.warn{background:#ffebe3;color:#b43e1d}.item>span:first-child{flex:1;min-width:0}.sectiontitle{margin-bottom:13px}.link{font-size:13px;padding:6px;color:var(--sub)}.muted{color:var(--sub)}.bar{background:var(--bg);height:7px;border-radius:8px;margin:10px 0 14px;overflow:hidden}.bar i{display:block;height:100%;background:var(--blue);border-radius:8px}.model{padding:0;overflow:hidden}.model iframe{width:100%;height:220px;display:block;pointer-events:none}.model button{padding:16px;justify-content:space-between}.modulelist{display:grid;grid-template-columns:1fr 1fr;gap:10px}.modulelist button{border:1px solid var(--line);background:var(--card);justify-content:start;text-align:left;min-height:62px}.modulelist button:hover{background:var(--pale)}.modulelist svg{color:var(--blue)}.intro{margin:16px 0}.control{display:flex;align-items:center;gap:6px}.control button{font-size:20px;padding:6px 12px}.control input{width:55px;text-align:center;padding:9px 3px;appearance:textfield}input::-webkit-inner-spin-button{appearance:none}dialog{border:none;background:var(--card);color:var(--ink);border-radius:22px;padding:22px;width:min(470px,94vw);max-height:92dvh}dialog::backdrop{background:#081b3866;backdrop-filter:blur(4px)}form,#content{display:grid;gap:13px}#content{margin-top:16px}label{display:grid;gap:6px;font-size:13px;font-weight:600;min-width:0}input,select,textarea{width:100%;background:var(--bg);border:1px solid var(--line);font-size:16px;font-weight:400}input[type=search],.tools select,.tools input{background:var(--card);flex:1;min-width:135px}textarea{resize:vertical;min-height:80px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:9px}.note{font-size:13px;line-height:1.55;color:var(--sub);margin:14px 0}.empty{padding:26px 0;text-align:center}.mini{font-size:12px;padding:8px}.tag{border-radius:20px;background:var(--pale);padding:9px 12px;font-size:13px;font-weight:bold}.footline{border-top:1px solid var(--line);padding-top:14px;margin-top:14px}footer{display:none}#legacy{position:fixed;inset:0;background:var(--bg);z-index:9}.back{height:56px;padding:0 15px}.back button{background:var(--pale)}iframe{border:none}#legacy iframe{width:100%;height:calc(100dvh - 56px);background:white}#toast{position:fixed;bottom:95px;left:50%;transform:translateX(-50%);background:#112747;color:white;padding:13px 20px;z-index:11;border-radius:14px;max-width:90vw;width:max-content}#toast:empty{display:none}#big{width:100%;height:66dvh;border-radius:16px;margin-top:14px;background:white}.theme{padding:15px;justify-content:start;border:1px solid var(--line)}.theme i{width:30px;height:30px;border-radius:50%}body:has(#legacy:not([hidden])){overflow:hidden} @media(max-width:1050px){.layout{grid-template-columns:1fr}aside{display:none}footer{display:flex;position:fixed;bottom:0;background:var(--card);border-top:1px solid var(--line);width:100%;padding:8px 4px max(8px,env(safe-area-inset-bottom));z-index:6;justify-content:space-evenly}footer button{flex-direction:column;font-size:11px;gap:4px;padding:6px 1px;color:var(--sub);flex:1}footer .primary{max-width:56px;border-radius:18px}footer svg{width:22px;height:22px}main{padding-bottom:118px}} @media(max-width:740px){.wrap{padding:0 14px}header .wrap{height:58px}header b{font-size:16px}header img{width:77px;margin:0}.demo{font-size:0;padding:5px 8px}.demo:after{content:\'DEMO\';font-size:10px}header button{padding:6px}.split{grid-template-columns:1fr;gap:12px}main{padding-top:19px}h1{font-size:23px}h2{font-size:17px}.stats{grid-template-columns:1fr 1fr;gap:8px;margin:15px 0 12px}.stat{padding:13px;gap:5px}.stat strong{font-size:26px}.stat .row{font-size:12px;gap:6px}section{padding:15px}.modulelist{gap:7px}.modulelist button{font-size:13px;padding:11px 9px}.desktop{display:none}.tools{gap:6px;margin:13px 0}.tools button{padding:10px;font-size:13px}.item{font-size:14px}.item .pill{font-size:11px;padding:5px 7px}.back{padding:0 6px}.back b{font-size:12px}.back button{padding:9px}.back small{font-size:10px}#big{height:70dvh}.control{gap:4px}.control button{padding:5px 9px}.control input{width:45px}dialog{padding:16px}} @media(max-width:740px){.model iframe{height:200px}#big{height:67dvh}.stat{overflow-wrap:anywhere}#aptTools .between b{font-size:13px}#aptTools button.primary{flex-shrink:0}} #printList{display:none}.shortcuts,.filterrow,.seg,.zoomTools,#hint,.issueRow,.responsible,.issueMeta{display:flex;align-items:center;gap:7px}.shortcuts{flex-wrap:wrap;margin:0 0 18px}.seg{background:var(--bg);padding:4px;border-radius:14px;gap:2px}.seg button{padding:10px 13px}.seg .sel,.filterrow .active{background:var(--blue);color:white} body:has(.board) .wrap{max-width:1540px}.board{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(355px,1fr);gap:16px;align-items:start;margin-top:18px}.board>section{margin:0}.blueprint{position:sticky;top:88px;overflow:hidden}.zoomTools button{font-size:21px;padding:7px 10px;background:var(--bg)}#viewport{position:relative;overflow:hidden;height:clamp(270px,34vh,440px);touch-action:none;cursor:grab;background:#f8fafc;border:1px solid var(--line);border-radius:12px;margin:15px 0 0}#paper{position:absolute;top:0;left:0;user-select:none;background:white}#paper img,#overlay{position:absolute;inset:0;width:100%;height:100%;max-width:none;padding:0;border-radius:0}#paper img{pointer-events:none}#overlay g{cursor:pointer}#overlay polygon:hover{fill-opacity:.19}#unitStrip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}#unitStrip button{border:1px solid var(--line);padding:10px 1px}#hint{justify-content:space-between;font-size:14px;color:var(--sub)}#hint button{flex-shrink:0}.src,.listCount{display:block;color:var(--sub);margin-top:13px;font-size:12px}.issueRow{border-top:1px solid var(--line);padding:5px 0}.issueText{flex:1;flex-direction:column;align-items:stretch;min-width:0;text-align:left;overflow-wrap:anywhere;padding:10px 4px;gap:8px}.focused{background:var(--pale)}.issueMeta{justify-content:space-between;color:var(--sub)}.responsible{color:var(--blue);font-size:13px}.responsible svg{width:16px}.pinBtn{padding:10px}.filterrow{gap:2px;flex-wrap:wrap;margin:10px 0}.filterrow button{padding:10px 7px;font-size:13px}.issues input{margin-top:9px}.footline{margin-top:15px;flex-wrap:wrap}.boardTitle{flex-wrap:wrap} @media(max-width:850px){.board{display:block}.blueprint{position:static;margin-bottom:12px!important}#viewport{height:210px}.seg button{padding:10px;font-size:13px}.zoomTools{gap:3px}.zoomTools button{padding:6px 8px}.shortcuts{display:grid;grid-template-columns:1fr 1fr}.shortcuts button{font-size:13px;padding:11px 5px}#hint p{margin:10px 0}.floorbar{flex-wrap:wrap}.board section{padding:12px}.filterrow button{padding:10px 6px}} @media print{body:has(#printList table)>*:not(#printList){display:none!important}#printList{display:block;color:black;background:white}#printList table{width:100%;border-collapse:collapse;font:12px Arial;text-align:left}#printList :is(th,td){padding:8px;border:1px solid #bbb;overflow-wrap:anywhere}#printList tr{break-inside:avoid}} #mobileAdd{display:none}@media(max-width:850px){#mobileAdd:not(:empty){display:block;margin-bottom:10px}#mobileAdd button{width:100%}#viewport{height:clamp(152px,23vh,210px)}} .shiftNav,.shiftLinks{margin-top:18px}.shiftTools input{text-align:center}.shiftTools button{font-size:22px;width:44px;padding:8px}.shiftStats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}.shiftStats div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}.shiftStats strong{display:block;font-size:23px;margin-top:8px}.shiftStats small{color:var(--sub)}.noTeam{text-align:center;padding:32px 0}.noTeam svg{color:var(--blue);width:32px;height:32px}.noTeam button{margin:18px auto 0}.noTeam button svg{color:white;width:18px;height:18px}.person span{flex:1;min-width:0}.person b.soft{white-space:nowrap;padding:10px;border-radius:10px}.matrix{overflow:auto;max-height:58vh}.matrix table{border-spacing:0;font-size:14px}.matrix th,.matrix td{text-align:center;padding:4px;border-bottom:1px solid var(--line)}.matrix th:first-child{position:sticky;left:0;background:var(--card);text-align:left;min-width:116px;max-width:160px;overflow-wrap:anywhere;z-index:1}.matrix thead th{position:sticky;top:0;background:var(--card);z-index:2}.matrix thead th:first-child{z-index:3}.matrix button{min-width:42px;width:100%;padding:11px 6px}.weekend{background:var(--bg)}.choices{display:flex;gap:4px}.choices button{flex:1;padding:12px 4px}.back{background:var(--card);position:sticky;left:0;top:0;z-index:1;border-bottom:1px solid var(--line)}.back b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.back button{white-space:nowrap}aside{max-height:calc(100dvh - 92px);overflow-y:auto} @media(max-width:740px){.shiftStats{gap:6px}.shiftStats div{padding:12px 8px}.shiftStats strong{font-size:19px}.shiftStats small{font-size:11px}.shiftBody{padding:13px}.shiftBody h2{font-size:16px}.shiftNav button{padding:11px 9px}.person .tag{padding:8px}.shiftTools input{width:0}} main{padding:10px 0 42px}.wrap{padding:0 12px}.extra{margin:12px 0}.extra button{width:100%}.shiftStats div{min-width:0}.tag{white-space:nowrap}button{box-shadow:none}.noTeam p{margin:12px 0}.shiftLinks{flex-wrap:wrap} :host{display:block;color:#112444;}.item{display:flex;align-items:center}.control{flex-shrink:0}.shiftTools{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px}.shiftTools input{width:100%;margin:0;min-width:0;font-size:16px;text-align:center}.shiftTools button{min-height:44px}.shiftLinks{display:flex;flex-wrap:wrap;gap:8px}.shiftLinks button{flex:1 1 138px}.control input{font-size:16px}.control button{min-height:42px;min-width:40px}</style><div class="wrap"><main></main><dialog><div class="between"><h2 id="title"></h2><button class="soft" type="button" aria-label="Zavrieť">×</button></div><div id="content"></div></dialog></div>'
const $=s=>root.querySelector(s),dlg=$('dialog'),main=$('main')
$('dialog button').onclick=()=>dlg.close()
const api={todayISO,activeProject,attendanceHours,uid,sortBetpresEmployees,syncBetpresWorkerRow,ensureBetpresEmployeeRoster,betpresTimesheet:(m)=>betpresTimesheet(m,false)||{rows:[]},thpTimesheet:(m)=>thpTimesheet(m,false)||{rows:[]}}
let day=todayISO(),team=true,projectId,stamp=''
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=d=>d.split('-').reverse().join('. '),dateLabel=()=>new Date(day+'T12:00:00').toLocaleDateString('sk-SK',{weekday:'long',day:'numeric',month:'long'}),ico=()=>'',flash=t=>toast(t)
const btn=(label,action,cl='')=>'<button class="'+cl+'" data-action="'+esc(action)+'" type="button">'+label+'</button>',goBtn=(l,id,c)=>btn(l,'firms',c)
const heading=(t,s,b)=>'<div class="between"><div><h1>'+esc(t)+'</h1><p>'+esc(s)+'</p></div>'+b+'</div>',title=(t,b)=>'<div class="between sectiontitle"><h2>'+esc(t)+'</h2>'+b+'</div>'
function active(){return panel.classList.contains('active')&&host.getClientRects().length>0&&!panel.closest('[inert]')}
function permitted(){
 if(!active()||state.selectedProjectId!==projectId||document.getElementById('workerMonth').disabled)return false
 if(typeof cloudSessionUser==='function'&&cloudSessionUser()&&!['owner','editor'].includes(cloudConfig.currentRole))return false
 return true
}
function modal(t,s){if(!permitted())return flash('Úprava nie je dostupná. Skontroluj stavbu a oprávnenia.');$('#title').textContent=t;$('#content').innerHTML=s;dlg.showModal()}
function finish(t){save(t);dlg.close();window.queueDiaryReviewPublish?.(day);render()}
function move(n){day=addDaysISO(day,n);render()}
function original(mode){
 dlg.close();panel.classList.remove('sdQuick')
 const month=document.getElementById('workerMonth')
 if(month.value!==ym()){month.value=ym();month.dispatchEvent(new Event('change',{bubbles:true}))}
 setWorkerMode(mode)
}
function sheetDetails(mode){original(mode)}
function newPerson(){
 if(!permitted())return flash('Skontroluj oprávnenia na úpravu.')
 const m=document.getElementById('workerMonth')
 if(m.value!==ym()){m.value=ym();m.dispatchEvent(new Event('change',{bubbles:true}))}
 document.getElementById('addBetpresEmployee').click()
}
function companiesToday(){return (workerSheet(ym(),false)?.rows||[]).filter(x=>!isBetpresWorkerRow(x))}
function firmScreen(){
 const rows=companiesToday(),count=x=>Number(x.values?.[dn()])||0,total=rows.reduce((s,x)=>s+count(x),0),own=people().filter(x=>timeAt(x,dn())>0).length
 return heading('Stav pracovníkov',api.activeProject().name,'<span class=tag>'+(total+own)+' osôb</span>')+
 '<div class="between shiftNav"><div class=seg>'+btn('Firmy','firms','sel')+btn('Deň','daily')+btn('Mesiac','monthly')+'</div>'+btn('Dnes','today','soft')+'</div><div class="tools shiftTools">'+btn('‹','move(-1)')+'<input type=date aria-label="Obdobie" value="'+day+'">'+btn('›','move(1)')+'</div><section>'+title('Firmy na stavbe','<span class=tag>'+rows.length+' firiem</span>')+
 btn('<span>BETPRES<small>Otvoriť smenovky</small></span><b class=tag>'+own+' ›</b>','daily','item')+
 rows.map((x,i)=>'<div class=item><span>'+esc(workerRowLabel(x))+'</span>'+(x.hourlyLinked?btn(count(x)+' · Hodiny',"sheetDetails(\'companyHours\')",'soft'):'<div class=control>'+btn('−','less('+i+')','soft')+'<input type=number min=0 max=999 inputmode=numeric aria-label="'+esc(workerRowLabel(x))+'" data-count="'+i+'" value="'+count(x)+'">'+btn('+','more('+i+')','soft')+'</div>')+'</div>').join('')+'</section><div class=shiftLinks>'+btn('+ Pridať firmu','addFirm','primary')+btn('Zoznam firiem a tlač',"sheetDetails(\'companies\')",'soft')+'</div>'
}
function changeCount(i,v){
 const x=companiesToday()[i]
 if(!x||!permitted()||x.hourlyLinked||stamp!==fingerprint())return refresh()
 if(!Number.isInteger(v)||v<0||v>999)return render()
 ;(x.values??={})[dn()]=v;finish('Počet pracovníkov uložený')
}
function fingerprint(){return JSON.stringify([state.selectedProjectId,people().map(x=>[x.id,x.name,x.values,x.overtime,x.workerType]),companiesToday().map(x=>[x.id,x.name,x.alias,x.values?.[dn()]])])}
function refresh(){dlg.close();render();flash('Údaje sa zmenili. Skontroluj aktuálny stav.') }
function render(){
 projectId=state.selectedProjectId
 const out=team?firmScreen():shifts()
 main.innerHTML=out
 stamp=fingerprint()
}
function enter(){
 try{render();panel.classList.add('sdQuick');panel.scrollTop=0}
 catch(e){panel.classList.remove('sdQuick');console.warn('Smenovky',e)}
}
main.addEventListener('change',e=>{
 if(e.target.dataset.count!==undefined)return changeCount(+e.target.dataset.count,Number(e.target.value))
 if(e.target.value){day=e.target.value+(monthGrid&&!team?'-01':'');render()}
})
main.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.action
 if(!a)return
 if(stamp!==fingerprint())return refresh()
 const m=/^(editTime|shiftDate|move|shiftMonthBy|less|more)\((-?\d+)(?:,(\d+))?\)$/.exec(a)
 if(m){
 let i=+m[2]
 if(m[1]==='editTime')return permitted()?editTime(i,+m[3]):flash('Skontroluj oprávnenia na úpravu.')
 if(m[1]==='less'||m[1]==='more')return changeCount(i,(Number(companiesToday()[i].values?.[dn()])||0)+(m[1]==='more'?1:-1))
 return ({move,shiftDate,shiftMonthBy})[m[1]](i)
 }
 const detail=/^sheetDetails\('(companies|betpres|thp|companyHours|companyTimesheets)'\)$/.exec(a)
 if(detail)return original(detail[1])
 if(a==='addFirm'){
 if(!permitted())return flash('Skontroluj oprávnenia na úpravu.')
 const m=document.getElementById('workerMonth')
 if(m.value!==ym()){m.value=ym();m.dispatchEvent(new Event('change',{bubbles:true}))}
 setWorkerMode('companies')
 document.getElementById('addWorkerCompany').click()
 return
 }
 if(a==='newPerson()')return newPerson()
 if(a==='exportShifts()')return exportShifts()
 if(a==='firms')team=true
 if(a==='monthly'||a.startsWith('monthGrid=true')){team=false;monthGrid=true}
 if(a==='daily'||a.startsWith('monthGrid=false')){team=false;monthGrid=false}
 if(a==='today'||a.startsWith('day=api.todayISO')){day=todayISO();monthGrid=false}
 render()
})
let monthGrid=false
const ym=()=>day.slice(0,7),dn=()=>+day.slice(-2),daysCount=()=>new Date(+day.slice(0,4),+day.slice(5,7),0).getDate(),hrs=n=>n.toLocaleString('sk-SK',{maximumFractionDigits:2}),shiftDay=n=>ym()+'-'+String(n).padStart(2,'0')
function people(){
 return [...api.betpresTimesheet(ym()).rows,...api.thpTimesheet(ym()).rows.map(x=>({...x,workerType:'THP',separate:true}))]
}
const timeAt=(x,d)=>api.attendanceHours(x.values?.[d])+api.attendanceHours(x.overtime?.[d]),sumMonth=x=>Array.from({length:daysCount()},(_,i)=>timeAt(x,i+1)).reduce((a,b)=>a+b,0)
function shiftDate(n){day=shiftDay(n);monthGrid=false;render()}
function shiftMonthBy(n){let d=new Date(day+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+n);day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';render()}
function shifts(){
 let rows=people(),days=Array.from({length:daysCount()},(_,i)=>i+1),d=dn(),present=rows.filter(x=>timeAt(x,d)>0),sum=rows.reduce((a,x)=>a+sumMonth(x),0),label=new Date(day+'T12:00:00').toLocaleDateString('sk-SK',{month:'long',year:'numeric'})
 let out=heading('Smenovky',api.activeProject().name,rows.length?btn('+ Pracovník','newPerson()','primary'):'')+
 '<div class="between shiftNav"><div class=seg>'+goBtn('Firmy','workers')+btn('Deň','monthGrid=false;render()',!monthGrid?'sel':'')+btn('Mesiac','monthGrid=true;render()',monthGrid?'sel':'')+'</div>'+btn('Dnes','day=api.todayISO();monthGrid=false;render()','soft','calendar-days')+'</div>'+
 '<div class="tools shiftTools">'+btn('‹',monthGrid?'shiftMonthBy(-1)':'move(-1)')+'<input aria-label="Obdobie" type='+(monthGrid?'month':'date')+' value="'+(monthGrid?ym():day)+'">'+btn('›',monthGrid?'shiftMonthBy(1)':'move(1)')+'</div>'+
 '<div class=shiftStats>'+[['Prítomní',present.length+' / '+rows.length],['Hodiny za deň',hrs(present.reduce((a,x)=>a+timeAt(x,d),0))],['Za mesiac',hrs(sum)+' h']].map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
 '<section class=shiftBody>'+title(monthGrid?'Mesačný výkaz':'Dochádzka','<span class=tag>BETPRES</span>')
 if(!rows.length)out+='<div class=noTeam>'+ico('users')+'<h3>Pridaj pracovníka</h3><p>Vyber meno zo zoznamu alebo pridaj nového pracovníka.</p>'+btn('Pridať pracovníka','newPerson()','primary','plus')+'</div>'
 else if(monthGrid)out+='<div class=matrix><table><thead><tr><th>Pracovník</th><th>Spolu</th>'+days.map(n=>'<th>'+btn(n,'shiftDate('+n+')',n===d?'primary':'')+'</th>').join('')+'</tr></thead><tbody>'+rows.map((x,i)=>'<tr><th>'+esc(x.name||'Bez mena')+'</th><td><b>'+hrs(sumMonth(x))+'</b></td>'+days.map(n=>'<td class="'+(new Date(shiftDay(n)+'T12:00:00').getDay()%6===0?'weekend':'')+'">'+btn(timeAt(x,n)?hrs(timeAt(x,n)):esc(x.values[n]||'·'),'editTime('+i+','+n+')',timeAt(x,n)?'soft':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class=note>Posúvaj tabuľku do strán. Ťuknutím na bunku upravíš hodiny vrátane nadčasov.</p>'
 else out+=rows.map((x,i)=>'<button class="item person" data-action="editTime('+i+','+d+')"><b class=tag>'+esc(x.workerType||'R')+'</b><span>'+esc(x.name||'Bez mena')+'<small>'+hrs(sumMonth(x))+' h za mesiac'+(api.attendanceHours(x.overtime?.[d])?' · nadčas '+hrs(api.attendanceHours(x.overtime[d]))+' h':'')+'</small></span><b class=soft>'+(timeAt(x,d)?hrs(timeAt(x,d))+' h':esc(x.values[d]||'+ Hodiny'))+'</b></button>').join('')
 return out+'</section><div class="shortcuts shiftLinks">'+btn('Excel · CSV','exportShifts()','soft','download')+btn('Výkaz THP',"sheetDetails('thp')",'soft')+btn('Výkaz bez nadčasov',"sheetDetails('betpres')",'soft','files')+btn('Hodiny firiem',"sheetDetails('companyHours')",'soft','clock')+btn('Smenovky firiem',"sheetDetails('companyTimesheets')",'soft','building-2')+btn('Stav a tlač',"sheetDetails('companies')",'soft','printer')+'</div>'
}
function editTime(i,n){
 let x=people()[i],v=x.values[n]??'',o=x.overtime?.[n]??''
 modal(x.name||'Dochádzka','<form><b>'+fmt(shiftDay(n))+'</b><label>Odpracované hodiny<input name=h inputmode=decimal value="'+esc(v)+'" placeholder="0"></label><div class=choices>'+[8,9,10,'P','N','D'].map(t=>'<button type=button class=soft data-preset>'+t+'</button>').join('')+'</div><label>Nadčas navyše (h)<input name=ot inputmode=decimal value="'+esc(o)+'" placeholder="0"></label><button class=primary>Uložiť hodiny</button><button type=button data-clear>Vyčistiť polia</button></form>')
 $('#content form').onclick=e=>{const f=e.currentTarget.elements;if(e.target.hasAttribute('data-preset'))f.h.value=e.target.textContent;if(e.target.hasAttribute('data-clear'))f.h.value=f.ot.value=''}
 $('#content form').onsubmit=e=>{e.preventDefault();let a=e.target.elements,h=a.h.value.trim().replace(',','.').toUpperCase(),ot=a.ot.value.trim().replace(',','.'),code=['P','N','D'].includes(h)
 if((!code&&(!Number.isFinite(+h)||+h<0))||!Number.isFinite(+ot)||+ot<0||(code?+ot>0:+h + +ot>24))return alert('Skontroluj hodiny a nadčas. Spolu môže byť najviac 24 h. Pri kóde neprítomnosti nechaj nadčas prázdny.')
 if(!permitted()||stamp!==fingerprint())return refresh()
 let r=(x.separate?api.thpTimesheet(ym()):api.betpresTimesheet(ym())).rows.find(y=>y.id===x.id);if(!r)return refresh();r.values[n]=code||!h?h:+h;(r.overtime??={})[n]=ot?+ot:'';day=shiftDay(n);syncBetpresWorkerRow(ym());finish('Dochádzka uložená')}
}
function shiftsCSV(){
 const safe=v=>{let s=String(v??'');return '"'+(/^\s*[=+@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'}
 let days=Array.from({length:daysCount()},(_,i)=>i+1),rows=[['Stavba','Mesiac','Pracovník','Skupina','Hodiny',...days,'Spolu (h)']]
 for(let x of people()){
  for(let k of ['Bežné','Nadčas','Celkom']){
   let values=days.map(n=>k==='Celkom'?timeAt(x,n):k==='Nadčas'?x.overtime?.[n]:x.values?.[n])
   rows.push([api.activeProject().name,ym(),x.name,x.workerType||'R',k,...values.map(v=>v?String(v).replace('.',','):''),hrs(values.reduce((s,v)=>s+api.attendanceHours(v),0)).replace(/\s/g,'')])
  }
 }
 return '\uFEFF'+rows.map(row=>row.map(safe).join(';')).join('\r\n')
}
function exportShifts(){
 if(!people().length)return flash('Najprv pridaj pracovníka')
 let a=document.createElement('a'),u=URL.createObjectURL(new Blob([shiftsCSV()],{type:'text/csv;charset=utf-8'}))
 a.href=u;a.download='Smenovky_BETPRES_'+ym()+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}

const launch=document.createElement('button')
launch.type='button';launch.textContent='← Späť na smenovky';launch.id='sdOpenShifts';launch.onclick=()=>{
 const month=document.getElementById('workerMonth').value
 if(month&&month!==ym())day=month+'-01'
 enter()
}
panel.querySelector('.page-title').prepend(launch)
panel.prepend(host)
const style=document.createElement('style')
style.textContent='@media screen{html body #workers:has(#sdShiftHost) #mobileWorkerHome,html body #workers.sdQuick #sdOpenShifts{display:none!important}html body #workers:not(.sdQuick) #sdOpenShifts{background:#edf4ff!important;color:#1555c2!important;box-shadow:none!important}html body #workers:not(.sdQuick) #openMobileWorkerDay{display:none!important}}'
style.textContent+=`
@media screen and (max-width:800px){
html body.sitedesk-v3 #workers.active:not(.sdQuick)>:is(#workerCompaniesPanel,#betpresTimesheetPanel,#thpTimesheetPanel,#companyHoursPanel,#companyTimesheetsPanel):not(.hidden){display:block!important;max-width:100%;min-width:0;overflow:auto}
html body.sitedesk-v3 #workers.active:not(.sdQuick) :is(.worker-toolbar,.page-title .header-actions){display:flex!important;flex-wrap:wrap!important;gap:8px!important}
html body #workers.active:not(.sdQuick) .header-actions>.hidden{display:none!important}
html body #workers.active:not(.sdQuick) .worker-table-wrap{overflow:auto!important}
html body #workers.active:not(.sdQuick){padding-bottom:100px!important}
}`
document.head.append(style)
function openUnified(n,category){
 const month=document.getElementById('workerMonth').value||ym()
 const number=n||((month===ym())?dn():month===todayISO().slice(0,7)?Number(todayISO().slice(8)):1)
 day=month+'-'+String(Math.max(1,Math.min(number,new Date(+month.slice(0,4),+month.slice(5),0).getDate()))).padStart(2,'0')
 team=category==='companies';monthGrid=false
 enter()
 window.scrollTo({top:0,behavior:'auto'})
}
panel.addEventListener('click',e=>{
 const target=e.target.closest('[data-worker-open-day],[data-mobile-worker-open-mode],#openMobileWorkerDay')
 if(!target||!panel.classList.contains('active'))return
 const mode=target.dataset.mobileWorkerOpenMode||(target.dataset.workerOpenDay?'companies':selectedWorkerMode)
 if(!['companies','betpres'].includes(mode))return
 e.preventDefault();e.stopImmediatePropagation()
 openUnified(Number(target.dataset.workerOpenDay),mode)
},true)
const oldDay=window.openMobileWorkerDay
window.openMobileWorkerDay=(n,mode='companies')=>{
 if(!['companies','betpres'].includes(mode))return oldDay?.(n,mode)
 if(!panel.classList.contains('active'))showView('workers')
 openUnified(n,mode)
}

const check=()=>{if(panel.classList.contains('active'))enter();else{dlg.close();main.replaceChildren();panel.classList.remove('sdQuick')}}
new MutationObserver(records=>{if(records.some(r=>r.oldValue.split(' ').includes('active')!==panel.classList.contains('active')))check()}).observe(panel,{attributes:true,attributeFilter:['class'],attributeOldValue:true})
setInterval(()=>{if(active()&&!dlg.open&&!root.activeElement?.matches('input')&&stamp!==fingerprint())render()},1200)
check()
})()
