/* SiteDesk – 3D navigácia v evidencii vád. */
(()=>{
'use strict'
const demo=document.currentScript.hasAttribute('data-preview')
const label=(f,i)=>'B'+f+'.'+String((f-2)*15+i).padStart(2,'0')
const units=[2,3,4].flatMap(f=>Array.from({length:15},(_,j)=>label(f,j+1)))
function unit(s){
 const m=String(s||'').toUpperCase().match(/(?:^|[^A-Z0-9])B\s*([234])\s*[.,-]\s*(\d{1,2})(?!\d)/)
 const u=m?'B'+m[1]+'.'+m[2].padStart(2,'0'):''
 return units.includes(u)?u:''
}
function mount(parent,app){
 const host=document.createElement('div')
 parent.prepend(host)
 const root=host.attachShadow({mode:'open'}),q=s=>root.querySelector(s)
 root.innerHTML=`<style>
 :host{display:block;color:#112444;margin:12px 0 20px;font:14px system-ui,-apple-system,sans-serif;min-width:0}
 *{box-sizing:border-box}button,select,.file{appearance:none;cursor:pointer;font-size:14px;font-family:inherit;font-weight:600;background:#eff4fc;border:0;border-radius:11px;color:#153966;padding:11px 13px;min-height:40px}
 button:hover,.file:hover{background:#dce9fc}button.on,.primary{color:white;background:#125bd6}button:disabled{opacity:.5;cursor:default}
 .flex,.bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bar{justify-content:space-between;margin-bottom:12px}
 .grid{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(290px,1fr);gap:14px;align-items:start}
 section{background:white;border:1px solid #dfe6ef;border-radius:18px;padding:16px;min-width:0}
 h2,p{margin:0}h2{font-size:19px;letter-spacing:-.4px}small,.hint{color:#60728a;font-size:12px;line-height:1.55}.hint{margin:9px 0}
 .stage{position:relative;background:linear-gradient(#ecf2fa,#fafcff);border-radius:14px;overflow:hidden}
 canvas{display:block;cursor:grab;width:100%;height:clamp(265px,36vh,430px);touch-action:none}canvas:active{cursor:grabbing}
 .stage button{position:absolute;right:9px;top:9px;background:white;font-size:18px}
 .units{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.units button{padding:7px 1px;display:grid;align-content:center;gap:2px}
 .units span{font-size:11px}.warn{color:#ab420b;background:#ffeddd}.list{max-height:62vh;overflow:auto}
 .issue{display:grid;text-align:left;width:100%;gap:6px;padding:13px 3px;border-top:1px solid #e1e7ef;background:transparent;border-radius:0;white-space:normal;overflow-wrap:anywhere;font-size:14px}
 .issue b{color:#125bd6}.issue small{font-weight:500}.issue:hover{background:#f4f7fc}
 .file{font-size:12px;display:inline-flex;align-items:center}.foot{margin-top:12px}.foot small{flex:1}
 select{width:100%;appearance:auto;margin:10px 0;font-size:16px;font-weight:400}.empty{padding:20px 4px;color:#60728a}
 @media(max-width:900px){.grid{grid-template-columns:minmax(0,1fr)}section{padding:12px}canvas{height:228px}.list{max-height:none}button{padding:9px;font-size:13px}.units button{font-size:12px}.bar{gap:8px}}
 @media print{:host{display:none!important}}
 </style><div class="grid"><section><div class="bar"><h2>Objekt B</h2><div id="floors" class="flex"></div></div>
 <div class="stage"><canvas aria-label="Otočný 3D model objektu B"></canvas><button id="reset" title="Obnoviť pohľad">↺</button></div>
 <p class="hint">Potiahni pre otočenie. Vyber byt v modeli alebo podľa čísla. Oranžová označuje otvorené vady.</p>
 <div class="units"></div><div class="flex foot"><small id="source"></small><label class="file">Načítať GLB<input type="file" accept=".glb" hidden></label></div></section>
 <section id="detail"><div class="bar"><h2 id="scope"></h2><button class="primary" id="add">＋ Pridať vadu</button></div><div class="bar"><button id="all">Celé podlažie</button><button id="plan">Pôdorys</button></div>
 <div class="flex" id="filters"></div><select aria-label="Filtrovať podľa firmy"></select><div class="list"></div></section></div>`
 let f=2,chosen='',filter='open',firm='',angle=-.29,tilt=.57,hit=[],pickPixel=null,markers={},geometry=[],detailed=false,revision='',drag=null,raf=0,stopped=false
 const canvas=q('canvas'),ctx=canvas.getContext('2d'),source=q('#source')
 function button(t,action,cl=''){const b=document.createElement('button');b.type='button';b.textContent=t;b.className=cl;b.onclick=action;return b}
 const points=[[8,6],[16,6],[24,6],[24,0],[24,-6],[16,-6],[8,-6],[0,-6],[-8,-6],[-16,-6],[-24,-6],[-24,0],[-24,6],[-16,6],[-8,6]]
 function schematic(){
 const a=[]
 function box(x,y,z,w,h,d,id,color){
 const v=Array.from({length:8},(_,k)=>[x+(k&1?w:-w)/2,y+(k&2?h:0),z+(k&4?d:-d)/2])
 ;[[0,1,3,2],[5,4,6,7],[0,2,6,4],[1,5,7,3],[2,3,7,6]].forEach((face,k)=>a.push([face.map(j=>v[j]),id,color,k]))
 }
 for(let l=1;l<=5;l++){
 const y=3.6*(l-1)
 box(0,y,0,l===5?44:57,.3,l===5?13:19,'','#c1ccda')
 if(l===1||l===5){box(0,y+.3,0,l===1?54:42,2.7,l===1?17:12,'','#a1b6c8');continue}
 box(0,y+.3,0,39,2.9,5.7,'','#c6d1de')
 points.forEach(([x,z],i)=>{
 const u=label(l,i+1)
 box(x,y+.3,z,7.8,3,5.8,u,'#ecf1f7')
 const side=z>=0?1:-1
 for(const a of [-2,1.6])box(x+a,y+1,z+side*2.94,1.9,1.7,.1,u,'#64869e')
 if(z)box(x,y+.45,z+side*3.35,5,.24,1.3,u,'#cbd6da')
 })
 }
 return a
 }
 const simple=schematic()
 function parse(buf){
 const dv=new DataView(buf),len=dv.getUint32(12,true),start=28+len
 if(dv.getUint32(0,true)!==0x46546c67||len>1500000||start>buf.byteLength)throw Error()
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),a=[],seen=new Set()
 function array(id,index=false){
 const v=doc.accessors[id],b=doc.bufferViews[v.bufferView],n=v.count*(index?1:3)
 if(!Number.isInteger(n)||n<0||n>500000||v.componentType!==(index?5123:5126)||v.type!==(index?'SCALAR':'VEC3'))throw Error()
 return new (index?Uint16Array:Float32Array)(buf,start+(b.byteOffset||0)+(v.byteOffset||0),n)
 }
 for(const node of doc.nodes){
 if(node.mesh==null)continue
 const l=node.extras?.fl,id=node.extras?.id
 if(!Number.isInteger(l)||l<1||l>5||!Number.isInteger(id)||id<0||id>15)throw Error()
 const u=id?label(l,id):''
 if(u)seen.add(u)
 const p=doc.meshes[node.mesh].primitives[0],pos=array(p.attributes.POSITION),colors=array(p.attributes.COLOR_0),idx=array(p.indices,true)
 if(idx.length%3||idx.length/3+a.length>90000||pos.length!==colors.length)throw Error()
 const xyz=[]
 for(let k=0;k<pos.length;k+=3){let v=[pos[k],pos[k+1],pos[k+2]];if(!v.every(x=>Number.isFinite(x)&&Math.abs(x)<100))throw Error();xyz.push(v)}
 for(let j=0;j<idx.length;j+=3){
 let v=[xyz[idx[j]],xyz[idx[j+1]],xyz[idx[j+2]]]
 if(v.includes(undefined))throw Error()
 const col=[0,1,2].map(k=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,colors[3*idx[j]+k])))))
 a.push([v,u,col,0,l])
 }
 }
 if(!units.every(x=>seen.has(x)))throw Error()
 return a
 }
 function show(g){geometry=g;detailed=true;source.textContent='Medická · objekt B · GLB · výber 2.–4. NP';draw()}
 source.textContent='Orientačná schéma · 2.–4. NP. Podrobný model otvor zo súboru Medicka_Objekt_B.glb.'
 const input=q('input')
 input.onchange=async()=>{const file=input.files[0];if(!file)return
 try{if(file.size>12000000)throw Error();const buf=await file.arrayBuffer();show(parse(buf));cache(buf)}catch{alert('Vyber súbor Medicka_Objekt_B.glb. Pôvodný pohľad zostal zachovaný.')}input.value=''}
 function cache(buf){
 try{let r=indexedDB.open('sd-model-b-local',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('model')
 r.onsuccess=()=>{const db=r.result,s=db.transaction('model',buf?'readwrite':'readonly').objectStore('model')
 if(buf)s.put(buf,'B');else{let v=s.get('B');v.onsuccess=()=>{try{if(v.result&&!detailed&&!stopped)show(parse(v.result))}catch{}}}db.close()}
 }catch{}
 }
 if(app.src)fetch(app.src).then(r=>r.arrayBuffer()).then(b=>{if(!stopped&&!detailed)show(parse(b))}).catch(()=>{})
 else cache()
 function draw(){
 cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||stopped)return
 const dpr=drag?1:Math.min(devicePixelRatio,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr)
 const c=Math.cos(angle),s=Math.sin(angle),a=Math.sin(tilt),b=Math.cos(tilt),scale=Math.min((w-28)/(60*Math.abs(c)+24*Math.abs(s)),(h-34)/((60*Math.abs(s)+24*Math.abs(c))*a+(f?f*3.5:19)*b))
 const project=([x,y,z])=>[w/2+(x*c-z*s)*scale,h/2+((x*s+z*c)*a-(y-(f?f*1.6:8))*b)*scale,(x*s+z*c)*b+(y-(f?f*1.6:8))*a]
 const live=detailed
 const faces=[]
 for(const [v,u,color,k,l] of live?geometry:simple){
 const level=l||Number(u[1])||Math.round(v[0][1]/3.6)+1
 if(f&&level>f)continue
 let pts=v.map(project),depth=pts.reduce((sum,p)=>sum+p[2],0)/pts.length
 faces.push([depth,pts,u,color,k])
 }
 faces.sort((x,y)=>x[0]-y[0]);hit=[]
 const W=canvas.width,H=canvas.height
 const pixels=live?ctx.createImageData(W,H):null,zbuf=live?new Float32Array(W*H).fill(-Infinity):null
 const ids=live?new Uint8Array(W*H):null
 pickPixel=live?(x,y)=>units[ids[Math.floor(y*dpr)*W+Math.floor(x*dpr)]-1]:null
 function raster(p,col,u){
  const [[x,y,z],[x2,y2,z2],[x3,y3,z3]]=p
  const dx=x2-x,dy=y2-y,ex=x3-x,ey=y3-y,det=dx*ey-dy*ex
  if(Math.abs(det)<.0001)return
  const left=Math.max(0,Math.floor(Math.min(x,x2,x3)*dpr)),right=Math.min(W-1,Math.ceil(Math.max(x,x2,x3)*dpr)),top=Math.max(0,Math.floor(Math.min(y,y2,y3)*dpr)),bottom=Math.min(H-1,Math.ceil(Math.max(y,y2,y3)*dpr))
  const tint=u&&u===chosen?[18,98,220]:markers[u]?[244,115,20]:null
  const uid=units.indexOf(u)+1,r=tint?col[0]*.35+tint[0]*.65:col[0],g=tint?col[1]*.35+tint[1]*.65:col[1],b=tint?col[2]*.35+tint[2]*.65:col[2]
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const X=(i+.5)/dpr-x,Y=(j+.5)/dpr-y,m=(X*ey-Y*ex)/det,n=(dx*Y-dy*X)/det
   if(m<0||n<0||m+n>1)continue
   const depth=z+m*(z2-z)+n*(z3-z),k=j*W+i
   if(depth<=zbuf[k])continue
   ids[k]=uid;zbuf[k]=depth;pixels.data[4*k]=r;pixels.data[4*k+1]=g;pixels.data[4*k+2]=b;pixels.data[4*k+3]=255
  }
 }
 for(const [,p,u,color,k] of faces){
 if(live){raster(p,color,u);continue}
 ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)ctx.lineTo(p[j][0],p[j][1]);ctx.closePath()
 ctx.fillStyle=color;ctx.fill()
 if(!live&&k!==4){ctx.fillStyle=k===2||k===3?'#14345633':'#14345612';ctx.fill()}
 if(u&&(chosen===u||markers[u])){ctx.fillStyle=chosen===u?'#1262dfaa':'#ef731488';ctx.fill()}
 if(u&&(!f||+u[1]===f))hit.push([p,u])
 }
 if(live)ctx.putImageData(pixels,0,0)
 if(f)points.forEach(([x,z],i)=>{
 let u=label(f,i+1),[px,py]=project([x,(live?3:3.6)*f+.3,z])
 ctx.beginPath();ctx.arc(px,py,w<460?9:12,0,2*Math.PI);ctx.fillStyle=chosen===u?'#125bd6':markers[u]?'#bc490c':'#233e59';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.3;ctx.stroke()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.font='bold '+(w<460?10:12)+'px system-ui';ctx.fillText(u.slice(-2),px,py)
 hit.push([[[px-11,py-11],[px+11,py-11],[px+11,py+11],[px-11,py+11]],u])
 })
 })
 }
 function pick(u){chosen=u;f=+u[1];filter='open';firm='';refresh();if(q('#detail').getBoundingClientRect().top>innerHeight-100)q('#detail').scrollIntoView({block:'center',behavior:'smooth'})}
 function reset(){angle=-.29;tilt=f?.62:.29;draw()}
 q('#reset').onclick=reset
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]}
 canvas.onpointermove=e=>{if(!drag||!e.isPrimary)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)<5)return;angle=drag[2]+dx*.012;tilt=Math.min(1.48,Math.max(.09,drag[3]+dy*.009));draw()}
 canvas.onpointercancel=()=>{drag=null;draw()}
 canvas.onpointerup=e=>{
 if(!drag||!e.isPrimary)return
 let click=Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5;drag=null;draw();if(!click)return
 let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 for(let k=hit.length-1;k>=0;k--){const [p,u]=hit[k];let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}
 if(inside){pick(u);return}}
 const result=pickPixel?.(x,y);if(result)pick(result)
 }
 function dataRows(){return app.rows().filter(x=>x.type!=='Porušenie BOZP'&&unit(x.location))}
 function signature(rows){return JSON.stringify(rows.map(x=>[x.id,x.location,x.status,x.dueDate,x.companyId,x.description,app.company(x.companyId)]))}
 function refresh(){
 const all=dataRows()
 revision=signature(all);markers={}
 for(const x of all)if(!app.closed(x)){const key=unit(x.location);markers[key]=(markers[key]||0)+1}
 q('#floors').replaceChildren(...[0,2,3,4].map(l=>button(l?l+'. NP':'Celok',()=>{f=l;chosen='';firm='';reset();refresh()},f===l?'on':'')))
 q('.units').replaceChildren(...units.filter(u=>!f||+u[1]===f).map(u=>{
 const b=button(u,()=>pick(u),chosen===u?'on':markers[u]?'warn':'')
 if(markers[u]){let n=document.createElement('span');n.textContent=markers[u]+' otv.';b.append(n)}
 return b
 }))
 const scoped=all.filter(x=>chosen?unit(x.location)===chosen:!f||+unit(x.location)[1]===f)
 const options=new Map(scoped.map(x=>[x.companyId||'-',app.company(x.companyId)]))
 if(!options.has(firm))firm=''
 q('select').replaceChildren(new Option('Všetky firmy',''),...Array.from(options,([id,t])=>new Option(t,id)))
 q('select').value=firm
 q('#scope').textContent=chosen||(f?f+'. NP':'Byty 2.–4. NP')
 q('#all').hidden=!chosen;q('#add').disabled=!chosen
 q('#plan').hidden=!app.plan||!f
 q('#all').parentElement.style.display=chosen||app.plan&&f?'flex':'none'
 const base=scoped.filter(x=>!firm||(x.companyId||'-')===firm)
 const matches=(x,k)=>k==='all'||(k==='done')===app.closed(x)
 q('#filters').replaceChildren(...[['open','Otvorené'],['done','Hotové'],['all','Všetky']].map(([k,t])=>button(t+' '+base.filter(x=>matches(x,k)).length,()=>{filter=k;refresh()},filter===k?'on':'')))
 const list=q('.list');list.replaceChildren()
 base.filter(x=>matches(x,filter)).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999')).forEach(x=>{
 const b=button('',()=>app.edit(x,unit(x.location)),'issue')
 for(const [tag,t] of [['small',x.location+' · '+x.status],['span',x.description],['b',app.company(x.companyId)+' · '+(x.dueDate?x.dueDate.split('-').reverse().join('. '):'Bez termínu')]]){const el=document.createElement(tag);el.textContent=t;b.append(el)}
 list.append(b)
 })
 if(!list.children.length){const el=document.createElement('div');el.className='empty';el.textContent=chosen?'V tomto výbere nie sú vady.':'Vyber byt v modeli alebo podľa čísla.';list.append(el)}
 draw()
 }
 q('#add').onclick=()=>{if(chosen)app.edit(null,chosen)}
 q('#plan').onclick=()=>app.plan?.(f,chosen)
 q('#all').onclick=()=>{chosen='';firm='';refresh()}
 q('select').onchange=e=>{firm=e.target.value;refresh()}
 if(units.includes(app.initial)){chosen=app.initial;f=+chosen[1]}
 const observer=new ResizeObserver(draw);observer.observe(canvas)
 const timer=setInterval(()=>{if(!host.isConnected||!app.active()){stop();return}if(signature(dataRows())!==revision)refresh()},550)
 function stop(){stopped=true;clearInterval(timer);observer.disconnect();cancelAnimationFrame(raf);host.remove()}
 refresh()
 return {stop,refresh}
}
if(demo){window.attachModelIssues=mount;return}
const panel=document.getElementById('defects'),add=document.getElementById('addDefectBtn')
if(!panel||!add||typeof openDefectEditor!=='function')return
const bar=document.createElement('div'),target=document.createElement('div'),toggle=document.createElement('button')
toggle.type='button';toggle.textContent='3D model · Objekt B'
toggle.style.cssText='background:#125bd6!important;color:white!important;border:0!important;border-radius:12px!important;font:600 14px system-ui!important;padding:12px 16px!important;cursor:pointer'
bar.style.cssText='margin:10px 0;max-width:100%'
bar.append(toggle,target)
panel.querySelector('.page-title').after(bar)
const style=document.createElement('style');style.textContent='@media print{#defects .sd-model-bar{display:none!important}}';bar.className='sd-model-bar';document.head.append(style)
let current=null,project=''
function eligible(){return /medick/i.test(activeProject()?.name||'')&&panel.classList.contains('active')}
function close(){current?.stop();current=null;toggle.textContent='3D model · Objekt B';toggle.setAttribute('aria-expanded','false')}
function check(){if(!eligible()||project!==state.selectedProjectId)close();bar.hidden=!eligible()}
toggle.onclick=()=>{
 if(current)return close()
 if(!eligible())return
 project=state.selectedProjectId
 current=mount(target,{
 active:()=>eligible()&&project===state.selectedProjectId,
 rows:()=>state.defects.filter(x=>x.projectId===project),
 closed:x=>defectIsClosed(x),company:id=>company(id)?.name||'Nepriradená firma',
 edit:(x,u)=>{
 if(!eligible()||state.selectedProjectId!==project||add.disabled||!panel.getClientRects().length)return
 if(x&&!state.defects.some(y=>y.id===x.id&&y.projectId===project))return
 if(x)openDefectEditor(x.id)
 else{add.click();if(!document.getElementById('defectModal').classList.contains('hidden')){const field=document.getElementById('defectLocation');field.value=u;field.dispatchEvent(new Event('input',{bubbles:true}))}}
 }
 })
 toggle.textContent='Zavrieť 3D · Zoznam vád';toggle.setAttribute('aria-expanded','true')
}
new MutationObserver(check).observe(panel,{attributes:true,attributeFilter:['class']})
document.getElementById('globalProject')?.addEventListener('change',()=>setTimeout(check,0))
setInterval(()=>{if(panel.classList.contains('active'))check()},1200)
check()
})()
