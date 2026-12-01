(function(){
 "use strict";
 const root=document.getElementById("investorStatements");
 if(!root)return;
 const $=id=>document.getElementById(id);
 const html=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
 const euro=new Intl.NumberFormat("sk-SK",{style:"currency",currency:"EUR"});
 const decimal=new Intl.NumberFormat("sk-SK",{maximumFractionDigits:6});
 const amount=value=>euro.format(Number(value)||0);
 const qtext=value=>decimal.format(Number(value)||0);
 const numeric=(value,precision=4)=>{
  const raw=String(value??"").trim().replace(/[\s\u00a0\u202f]/g,"").replace(",",".");
  if(!raw)return 0;
  if(!new RegExp(`^\\d+(?:\\.\\d{1,${precision}})?$`).test(raw))return null;
  const result=Number(raw);return Number.isFinite(result)&&result<1e12?result:null
 };
 const quantity=value=>Math.round(value*1000000)/1000000;
 let selectedMonth=todayMonthValue(),search="",editingItemId="",linkItemId="",importRows=[],importMapping=null,importFileName="",importWorkbook=null,importActiveSheet=-1,pendingTransfer=null,statusText="";

 function ensureState(){if(!Array.isArray(state.investorBudgets))state.investorBudgets=[];if(!Array.isArray(state.investorStatements))state.investorStatements=[]}
 function budget(){ensureState();return state.investorBudgets.find(row=>row.projectId===state.selectedProjectId)||null}
 function items(){return budget()?.items||[]}
 function statement(period=selectedMonth){ensureState();return state.investorStatements.find(row=>row.projectId===state.selectedProjectId&&row.period===period)||null}
 function periodQuantity(itemId,period=selectedMonth){return Number(statement(period)?.quantities?.[itemId]||0)}
 function otherQuantity(itemId){return state.investorStatements.filter(row=>row.projectId===state.selectedProjectId&&row.period!==selectedMonth).reduce((sum,row)=>sum+Number(row.quantities?.[itemId]||0),0)}
 function earlierQuantity(itemId){return state.investorStatements.filter(row=>row.projectId===state.selectedProjectId&&row.period<selectedMonth).reduce((sum,row)=>sum+Number(row.quantities?.[itemId]||0),0)}
 function contractQty(item){return numeric(item.contractQty,6)??0}
 function unitPrice(item){return numeric(item.unitPrice,6)??0}
 function contractAmount(item){const explicit=numeric(item.contractTotal,6);return explicit!==null&&String(item.contractTotal??"").trim()?explicit:contractQty(item)*unitPrice(item)}
 function validPeriod(value){return /^\d{4}-(0[1-9]|1[0-2])$/.test(value)}
 function showStatus(message,error=false){statusText=message;const node=$("investorStatus");node.textContent=message;node.dataset.tone=error?"error":"neutral"}
 function openDialog(id){const node=$(id);if(!node.open)node.showModal()}
 function closeDialog(id){const node=$(id);if(node.open)node.close()}
 function currentBudget(){
  let row=budget();
  if(!row){row={id:uid("ib"),projectId:state.selectedProjectId,items:[],createdAt:new Date().toISOString()};state.investorBudgets.push(row)}
  return row
 }
 function currentStatement(){
  let row=statement();
  if(!row){row={id:uid("is"),projectId:state.selectedProjectId,period:selectedMonth,quantities:{},imports:{},createdAt:new Date().toISOString()};state.investorStatements.push(row)}
  if(!row.quantities||typeof row.quantities!=="object")row.quantities={};
  if(!row.imports||typeof row.imports!=="object")row.imports={};
  return row
 }
 function saveChange(message){save(message);render()}
 function rowAmounts(item){
  const contract=contractQty(item),price=unitPrice(item),previous=earlierQuantity(item.id),current=periodQuantity(item.id),all=previous+current;
  return{contract,price,previous,current,all,remaining:Math.max(0,contract-all),contractAmount:contractAmount(item),previousAmount:previous*price,currentAmount:current*price,allAmount:all*price,remainingAmount:Math.max(0,contractAmount(item)-all*price)}
 }
 function render(){
  ensureState();
  const project=activeProject();
  $("investorProjectName").textContent=project?.name||"Vyber stavbu";
  $("investorMonth").value=selectedMonth;
  $("investorSearch").value=search;
  if(statusText)showStatus(statusText);else $("investorStatus").textContent="Investorský súpis je oddelený od súpisov subdodávok. Prepojenie položiek aj prenos množstiev si vyberáš sám.";
  const all=items(),visible=all.filter(item=>!search||[item.pc,item.code,item.description].some(value=>String(value||"").toLocaleLowerCase("sk").includes(search)));
  $("investorRowCount").textContent=`${visible.length} z ${all.length} položiek`;
  let contractTotal=0,previousTotal=0,currentTotal=0,builtTotal=0,remainingTotal=0;
  for(const item of all){if(String(item.type||"").toUpperCase()==="D")continue;const row=rowAmounts(item);contractTotal+=row.contractAmount;previousTotal+=row.previousAmount;currentTotal+=row.currentAmount;builtTotal+=row.allAmount;remainingTotal+=row.remainingAmount}
  $("investorContractTotal").textContent=amount(contractTotal);
  $("investorPreviousTotal").textContent=amount(previousTotal);
  $("investorCurrentTotal").textContent=amount(currentTotal);
  $("investorBuiltTotal").textContent=amount(builtTotal);
  $("investorRemainingTotal").textContent=amount(remainingTotal);
  $("investorEmpty").hidden=all.length>0;
  $("investorRows").innerHTML=visible.map(item=>{
   const row=rowAmounts(item),section=String(item.type||"").toUpperCase()==="D",links=Array.isArray(item.links)?item.links:[];
   return `<tr class="${section?"investor-section":""}" data-section-level="${section?Math.min(5,Number(item.sectionLevel)||0):""}">
    <td>${html(item.pc||"")}</td><td>${html(item.type||"K")}</td><td class="investor-code">${html(item.code||"")}</td><td class="investor-description"><span>${html(item.description||"")}</span><button type="button" data-investor-edit="${html(item.id)}" title="Upraviť položku">Upraviť</button></td><td>${html(item.unit||"")}</td>
    <td class="num">${section?"":qtext(row.contract)}</td><td class="num">${section?"":amount(row.price)}</td><td class="num">${section?"":amount(row.contractAmount)}</td>
    <td class="num investor-current-col">${section?"":`<input type="text" inputmode="decimal" data-investor-quantity="${html(item.id)}" value="${html(String(row.current))}" aria-label="Množstvo tento mesiac: ${html(item.description)}">`}</td><td class="num investor-current-col">${section?"":amount(row.currentAmount)}</td>
    <td class="num">${section?"":qtext(row.previous)}</td><td class="num">${section?"":amount(row.previousAmount)}</td>
    <td class="num">${section?"":qtext(row.all)}</td><td class="num">${section?"":amount(row.allAmount)}</td><td class="num investor-remaining">${section?"":qtext(row.remaining)}</td><td class="num investor-remaining">${section?"":amount(row.remainingAmount)}</td>
    <td>${section?"":`<button type="button" class="investor-link-button" data-investor-link="${html(item.id)}">${links.length?links.length+" väzieb":"+ Priradiť"}</button>`}</td>
   </tr>`
  }).join("")
 }
 function updateQuantity(input){
  const item=items().find(row=>row.id===input.dataset.investorQuantity);if(!item)return;
  const next=numeric(input.value,6),maximum=contractQty(item)-otherQuantity(item.id);
  if(next===null||next<0||next>maximum+.0000005){showStatus(next===null?"Zadaj nezáporné číslo s najviac šiestimi desatinnými miestami.":`Pre položku ${item.code||item.description} zostáva v ostatných mesiacoch najviac ${qtext(Math.max(0,maximum))} ${item.unit||""}.`,true);input.value=String(periodQuantity(item.id));return}
  const row=currentStatement();row.quantities[item.id]=quantity(next);row.updatedAt=new Date().toISOString();
  showStatus(`Množstvo položky ${item.code||item.description} za ${selectedMonth} bolo uložené.`);
  saveChange("Investorský súpis: množstvo bolo uložené.")
 }
 function editItem(id=""){
  editingItemId=id;const item=items().find(row=>row.id===id),form=$("investorItemForm");
  $("investorItemTitle").textContent=item?"Upraviť položku":"Nová položka";
  for(const name of ["pc","type","code","unit","description","contractQty","unitPrice"])form.elements[name].value=item?.[name]??(name==="type"?"K":name==="contractQty"||name==="unitPrice"?"0":"");
  $("investorItemError").hidden=true;$("investorItemDelete").hidden=!item;
  openDialog("investorItemDialog")
 }
 function submitItem(event){
  event.preventDefault();const form=$("investorItemForm"),data=Object.fromEntries(new FormData(form)),name=String(data.description||"").trim(),qty=numeric(data.contractQty,6),price=numeric(data.unitPrice,6),error=$("investorItemError");
  if(!name||qty===null||price===null){error.textContent="Vyplň popis, platné množstvo a jednotkovú cenu.";error.hidden=false;return}
  const prior=editingItemId?state.investorStatements.filter(row=>row.projectId===state.selectedProjectId).reduce((sum,row)=>sum+Number(row.quantities?.[editingItemId]||0),0):0;
  if(data.type!=="D"&&qty+0.0005<prior){error.textContent=`Zmluvné množstvo nemôže byť nižšie než už vykázaných ${qtext(prior)}.`;error.hidden=false;return}
  const target=editingItemId?items().find(row=>row.id===editingItemId):null;
  const update={pc:String(data.pc||"").trim(),type:data.type==="D"?"D":"K",code:String(data.code||"").trim(),unit:String(data.unit||"").trim(),description:name,contractQty:String(qty),unitPrice:String(price),contractTotal:String(qty*price)};
  if(target)Object.assign(target,update);else currentBudget().items.push({id:uid("ii"),...update,links:[]});
  closeDialog("investorItemDialog");showStatus(target?"Investorská položka bola upravená.":"Investorská položka bola pridaná.");saveChange("Investorský súpis: položka bola uložená.")
 }
 function deleteItem(){
  const item=items().find(row=>row.id===editingItemId);if(!item)return;
  const used=state.investorStatements.some(row=>row.projectId===state.selectedProjectId&&Math.abs(Number(row.quantities?.[item.id]||0))>.0005);
  if(used){$("investorItemError").textContent="Položku s vykázanými množstvami nemožno vymazať."; $("investorItemError").hidden=false;return}
  if(!confirm(`Vymazať investorskú položku ${item.code||item.description}? Táto zmena sa nedotkne súpisu subdodávky.`))return;
  const target=budget();target.items=target.items.filter(row=>row.id!==item.id);
  closeDialog("investorItemDialog");showStatus("Investorská položka bola vymazaná.");saveChange("Investorská položka bola vymazaná.")
 }
 function csvRows(text){
  const firstLine=String(text).split(/\r?\n/,1)[0]||"",separator=firstLine.includes(";")?";":",",rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const char=text[i],next=text[i+1];if(char==='"'){if(quoted&&next==='"'){cell+='"';i++}else quoted=!quoted}else if(char===separator&&!quoted){row.push(cell);cell=""}else if((char==="\r"||char==="\n")&&!quoted){if(char==="\r"&&next==="\n")i++;row.push(cell);if(row.some(value=>String(value).trim()))rows.push(row);row=[];cell=""}else cell+=char}
  row.push(cell);if(row.some(value=>String(value).trim()))rows.push(row);return rows
 }
 function importCandidates(){return importWorkbook?BetpresBudgetWorkbook.selectedItems(importWorkbook):(importRows.length&&importMapping?parseBudgetItemsFromMapping(importRows,importMapping,importFileName):[])}
 function activateImportSheet(index){
  const sheet=importWorkbook?.sheets[index];if(!sheet)return;
  importActiveSheet=index;importRows=sheet.rows;importMapping=sheet.mapping
 }
 function renderImportSheets(){
  const box=$("investorImportSheets");box.hidden=!importWorkbook;
  if(!importWorkbook){box.innerHTML="";return}
  const sheets=importWorkbook.sheets;
  box.innerHTML=`<strong>Objekty a časti · vybraných ${sheets.filter(sheet=>sheet.selected).length} z ${sheets.filter(sheet=>sheet.eligible).length}</strong><small>Rekapitulácia sa neimportuje ako položky. Označ hárky, ktoré chceš pridať. „Mapovať“ zobrazí stĺpce konkrétneho hárku.</small><div class="budget-sheet-list">${sheets.map((sheet,index)=>`<div class="budget-sheet-entry ${sheet.eligible?"":"budget-sheet-ineligible"}"><label><input type="checkbox" data-investor-sheet="${index}" ${sheet.selected?"checked":""} ${sheet.eligible?"":"disabled"}><span>${html(sheet.path.join(" › ")||sheet.name)}</span></label>${sheet.eligible?`<button type="button" data-investor-active-sheet="${index}" class="${index===importActiveSheet?"active":""}">Mapovať</button>`:`<small>Bez položiek</small>`}</div>`).join("")}</div>`
 }
 function renderImport(){
  renderImportSheets();
  const labels=budgetFieldLabels(),head=importRows[importMapping?.headerRow||0]||[],count=Math.max(...importRows.slice(0,Math.min(importRows.length,300)).map(row=>row.length),0),options='<option value="">— nepoužiť —</option>'+Array.from({length:count},(_,index)=>`<option value="${index}">${columnLetters(index)} – ${html(head[index]||"Stĺpec "+(index+1))}</option>`).join("");
  $("investorImportMapping").innerHTML=importRows.length?`<label>Riadok hlavičky<select data-investor-header>${importRows.slice(0,Math.min(300,importRows.length)).map((row,index)=>`<option value="${index}" ${index===importMapping.headerRow?"selected":""}>${index+1}: ${html(row.slice(0,6).join(" | ").slice(0,90))}</option>`).join("")}</select></label>${Object.entries(labels).map(([field,label])=>`<label>${html(label)}<select data-investor-field="${field}">${options}</select></label>`).join("")}`:"";
  $("investorImportMapping").querySelectorAll("[data-investor-field]").forEach(select=>select.value=String(importMapping.columns?.[select.dataset.investorField]??""));
  const candidates=importCandidates(),stats=BetpresBudgetWorkbook.summary(candidates),check=BetpresBudgetWorkbook.comparison(importWorkbook,candidates),existing=new Set(items().map(row=>row.importSourceKey).filter(Boolean)),duplicates=candidates.filter(row=>existing.has(row.importSourceKey)).length;
  $("investorImportInfo").textContent=`${importFileName||"Súbor"}: ${stats.positions} položiek, ${stats.sections} oddielov · ${amount(stats.total)} bez DPH. ${check?`Rekapitulácia: ${amount(check.expected)}; rozdiel: ${amount(check.difference)}. `:""}${duplicates?`${duplicates} už importovaných riadkov sa preskočí. `:""}Existujúce položky a vykázané množstvá zostanú zachované.`;
  $("investorImportPreview").innerHTML=candidates.length?`<strong>Náhľad prvých riadkov v pôvodnom poradí</strong>${candidates.slice(0,18).map(row=>`<div class="${row.type==="D"?"budget-preview-section":""}" data-section-level="${Math.min(5,Number(row.sectionLevel)||0)}"><b>${html(row.code||row.pc||"")}</b><span>${html(row.description)}</span>${row.type==="D"?"":`<small>${html(row.contractQty||"0")} ${html(row.unit||"")} × ${html(row.unitPrice||"0")} €</small>`}</div>`).join("")}`:"";
  $("investorImportConfirm").disabled=!candidates.length||importMapping.columns?.description===undefined||duplicates===candidates.length
 }
 async function readImport(file){
  if(!file)return;
  importFileName=file.name;
  try{
   if(file.name.toLowerCase().endsWith(".xlsx")){
    importWorkbook=await BetpresBudgetWorkbook.read(file);
    activateImportSheet(importWorkbook.sheets.findIndex(sheet=>sheet.selected));
   }else{importWorkbook=null;importActiveSheet=-1;importRows=await BetpresBudgetWorkbook.readCsv(file)}
   if(!importRows.length)throw new Error("Súbor je prázdny.");
   if(!importWorkbook)importMapping=inferBudgetMapping(importRows,detectBudgetHeaderRow(importRows));renderImport()
  }catch(error){importWorkbook=null;importActiveSheet=-1;renderImportSheets();importRows=[];importMapping=null;$("investorImportInfo").textContent=`Súbor sa nepodarilo načítať: ${error.message||error}`;$("investorImportMapping").innerHTML="";$("investorImportPreview").innerHTML="";$("investorImportConfirm").disabled=true}
 }
 function confirmImport(){
  const parsed=importCandidates(),invalid=parsed.find(row=>row.type!=="D"&&(numeric(row.contractQty,6)===null||numeric(row.unitPrice,6)===null));
  if(!parsed.length||invalid){$("investorImportInfo").textContent=invalid?`Skontroluj číselné stĺpce pri položke ${invalid.code||invalid.description}.`:"Najprv načítaj položky.";return}
  const known=new Set(items().map(row=>row.importSourceKey).filter(Boolean)),fresh=parsed.filter(row=>!row.importSourceKey||!known.has(row.importSourceKey));
  if(!fresh.length){$("investorImportInfo").textContent="Všetky vybrané riadky už boli importované. Duplicitné položky sa nepridajú.";return}
  const comparison=BetpresBudgetWorkbook.comparison(importWorkbook,parsed);
  if(comparison&&Math.abs(comparison.difference)>0.05&&!confirm(`Súčet položiek sa od rekapitulácie líši o ${amount(comparison.difference)}. Skontroloval si hárky a mapovanie. Pokračovať v importe?`))return;
  if(!confirm(`Pridať ${fresh.length} investorských riadkov zo súboru ${importFileName}? Existujúce položky a mesačné množstvá zostanú zachované.`))return;
  const target=currentBudget();fresh.forEach(row=>{const section=row.type==="D",qty=section?0:numeric(row.contractQty,6)||0,price=section?0:numeric(row.unitPrice,6)||0,total=section?0:numeric(row.contractTotal,6),normalizedPrice=price===0&&qty>0&&total!==null&&total>0?Math.round(total/qty*1000000)/1000000:price;target.items.push({id:uid("ii"),pc:row.pc||"",type:row.type||"K",code:row.code||"",description:row.description||"",unit:row.unit||"",contractQty:section?"":String(qty),unitPrice:section?"":String(normalizedPrice),contractTotal:section?"":String(total!==null&&String(row.contractTotal||"").trim()?total:qty*normalizedPrice),sectionLevel:row.sectionLevel,importSourceKey:row.importSourceKey||"",sourceSheet:row.sourceSheet||"",links:[]})});
  target.importFileName=importFileName;target.updatedAt=new Date().toISOString();closeDialog("investorImportDialog");showStatus(`Pridaných ${fresh.length} investorských riadkov s pôvodným členením. Prepojenie na subdodávku je voliteľné.`);saveChange("Investorský súpis bol načítaný.")
 }
 function companies(){
  const ids=new Set(state.assignments.filter(row=>row.projectId===state.selectedProjectId).map(row=>row.companyId));
  return state.companies.filter(row=>ids.has(row.id)).sort((a,b)=>a.name.localeCompare(b.name,"sk"))
 }
 function sourceItems(companyId){
  const sources=state.workStatements.filter(row=>row.projectId===state.selectedProjectId&&row.companyId===companyId).sort((a,b)=>String(b.period||"").localeCompare(String(a.period||"")));
  const source=sources[0]?.items||state.workBudgets.filter(row=>row.projectId===state.selectedProjectId&&row.companyId===companyId).at(-1)?.items||[];
  const unique=new Map();
  for(const item of source){if(String(item.type||"").toUpperCase()==="D"||!String(item.description||"").trim())continue;const key=String(item.budgetItemId||item.id||"");if(key&&!unique.has(key))unique.set(key,{key,code:item.code||item.pc||"",description:item.description||"",unit:item.unit||"",contractQty:item.contractQty||""})}
  return [...unique.values()]
 }
 function renderLinkSources(){
  const companyId=$("investorLinkCompany").value,sources=sourceItems(companyId);
  $("investorLinkSource").innerHTML=sources.length?sources.map(item=>`<option value="${html(item.key)}">${html(item.code)} · ${html(item.description)} (${html(item.unit)})</option>`).join(""):'<option value="">Najprv priprav súpis tejto firmy</option>'
 }
 function renderLinks(){
  const item=items().find(row=>row.id===linkItemId);if(!item)return;
  $("investorLinkTarget").textContent=`${item.code||""} ${item.description||""}`;
  $("investorExistingLinks").innerHTML=(item.links||[]).length?(item.links||[]).map((link,index)=>`<div class="investor-existing-link"><span>${html(state.companies.find(row=>row.id===link.companyId)?.name||"Firma")} · ${html(sourceItems(link.companyId).find(row=>row.key===link.sourceKey)?.description||link.sourceKey)} · × ${qtext(link.ratio||1)}</span><button type="button" data-investor-unlink="${index}">Odobrať</button></div>`).join(""):"<p>Táto položka zatiaľ nie je priradená k subdodávke.</p>"
 }
 function openLinks(itemId){
  linkItemId=itemId;const listed=companies();
  $("investorLinkCompany").innerHTML=listed.map(row=>`<option value="${html(row.id)}">${html(row.name)}</option>`).join("");
  $("investorLinkRatio").value="1";$("investorLinkError").hidden=true;renderLinkSources();renderLinks();openDialog("investorLinkDialog")
 }
 function addLink(){
  const item=items().find(row=>row.id===linkItemId),companyId=$("investorLinkCompany").value,sourceKey=$("investorLinkSource").value,ratio=numeric($("investorLinkRatio").value),error=$("investorLinkError");
  if(!item||!companyId||!sourceKey||ratio===null||ratio<=0){error.textContent="Vyber firmu a položku, zadaj kladný prepočet množstva.";error.hidden=false;return}
  if(!Array.isArray(item.links))item.links=[];
  if(item.links.some(row=>row.companyId===companyId&&row.sourceKey===sourceKey)){error.textContent="Táto väzba už existuje.";error.hidden=false;return}
  const usedElsewhere=items().find(other=>other.id!==item.id&&(other.links||[]).some(link=>link.companyId===companyId&&link.sourceKey===sourceKey));
  if(usedElsewhere){error.textContent=`Táto položka firmy je už priradená k ${usedElsewhere.code||usedElsewhere.description}. Inak by sa jej množstvo započítalo dvakrát.`;error.hidden=false;return}
  item.links.push({companyId,sourceKey,ratio});error.hidden=true;renderLinks();showStatus("Položky sú prepojené. Množstvá sa zatiaľ nepreniesli.");saveChange("Investorská položka bola prepojená.")
 }
 function removeLink(index){
  const item=items().find(row=>row.id===linkItemId);if(!item?.links?.[index])return;
  item.links.splice(index,1);renderLinks();showStatus("Väzba bola odstránená. Vykázané množstvá zostali nezmenené.");saveChange("Väzba investorského súpisu bola odstránená.")
 }
 function openTransfer(){
  const listed=companies();$("investorTransferCompany").innerHTML=listed.map(row=>`<option value="${html(row.id)}">${html(row.name)}</option>`).join("");
  $("investorTransferDirection").value="toInvestor";$("investorTransferRows").innerHTML="";$("investorTransferMessage").textContent="";$("investorTransferConfirm").disabled=true;pendingTransfer=null;openDialog("investorTransferDialog")
 }
 function sourceKey(item){return String(item.budgetItemId||item.id||"")}
 function previewTransfer(){
  const companyId=$("investorTransferCompany").value,direction=$("investorTransferDirection").value,main=state.workStatements.find(row=>row.projectId===state.selectedProjectId&&row.companyId===companyId&&row.period===selectedMonth),message=$("investorTransferMessage");
  pendingTransfer=null;$("investorTransferConfirm").disabled=true;$("investorTransferRows").innerHTML="";
  if(!companyId||!main){message.textContent="Pre túto firmu a mesiac ešte nie je súpis v hlavnej aplikácii. Najprv ho otvor v časti Súpis prác.";return}
  if(direction==="toSubcontract"&&main.status==="billed"){message.textContent="Súpis firmy je už fakturovaný. Prenos do neho je zablokovaný.";return}
  const candidates=items().filter(item=>String(item.type||"").toUpperCase()!=="D"&&(item.links||[]).some(link=>link.companyId===companyId)),changes=[],blocked=[],seenTargets=new Set();
  for(const item of candidates){
   const links=(item.links||[]).filter(link=>link.companyId===companyId);
   if(direction==="toInvestor"){
    const matches=links.map(link=>({link,matches:(main.items||[]).filter(source=>sourceKey(source)===link.sourceKey&&String(source.type||"").toUpperCase()!=="D")}));
    if(matches.some(row=>row.matches.length!==1)){blocked.push(item.code||item.description);continue}
    const incoming=quantity(matches.reduce((sum,row)=>sum+(Number(parseWorkNumber(row.matches[0].currentQty))||0)*Number(row.link.ratio||1),0)),existing=periodQuantity(item.id),marks=statement()?.imports?.[item.id]||{},prior=Number(marks[companyId]||0),first=Object.keys(marks).length===0&&marks[companyId]===undefined,proposed=quantity(first?incoming:existing-prior+incoming);
    if(proposed<0||proposed+otherQuantity(item.id)>contractQty(item)+.0005){blocked.push(item.code||item.description);continue}
    changes.push({investorItemId:item.id,before:existing,after:proposed,incoming,sourceKey:"",sourceItemId:"",label:item.code||item.description})
   }else{
    if((item.links||[]).length!==1||links.length!==1){blocked.push(item.code||item.description);continue}
    const target=(main.items||[]).filter(source=>sourceKey(source)===links[0].sourceKey&&String(source.type||"").toUpperCase()!=="D");
    if(target.length!==1||seenTargets.has(links[0].sourceKey)){blocked.push(item.code||item.description);continue}
    seenTargets.add(links[0].sourceKey);
    const source=target[0],before=Number(parseWorkNumber(source.currentQty))||0,after=quantity(periodQuantity(item.id)/Number(links[0].ratio||1)),limit=String(source.contractQty??"").trim()?Number(parseWorkNumber(source.contractQty)):Infinity,previous=state.workStatements.filter(row=>row.id!==main.id&&row.projectId===main.projectId&&row.companyId===companyId).reduce((sum,row)=>sum+(row.items||[]).filter(other=>sourceKey(other)===links[0].sourceKey).reduce((total,other)=>total+(Number(parseWorkNumber(other.currentQty))||0),0),0);
    if(after<0||previous+after>limit+.0005){blocked.push(item.code||item.description);continue}
    changes.push({investorItemId:item.id,before,after,incoming:0,sourceKey:links[0].sourceKey,sourceItemId:source.id,label:item.code||item.description})
   }
  }
  const label=direction==="toInvestor"?"investorského súpisu":"súpisu subdodávky";
  message.textContent=!candidates.length?"Žiadna investorská položka nie je prepojená s vybranou firmou.":blocked.length?`${blocked.length} položiek sa nedá jednoznačne preniesť alebo by prekročili zmluvné množstvo: ${blocked.slice(0,4).join(", ")}. Oprav väzby alebo množstvá.`:`Náhľad prenosu ${changes.length} položiek do ${label}. Hodnoty sa zmenia až po potvrdení.`;
  $("investorTransferRows").innerHTML=changes.map(row=>`<div><span>${html(row.label)}</span><strong>${qtext(row.before)} → ${qtext(row.after)}</strong></div>`).join("");
  if(!blocked.length&&changes.length){pendingTransfer={projectId:state.selectedProjectId,month:selectedMonth,companyId,direction,mainId:main.id,changes};$("investorTransferConfirm").disabled=false}
 }
 function confirmTransfer(){
  const plan=pendingTransfer;if(!plan||plan.projectId!==state.selectedProjectId||plan.month!==selectedMonth)return;
  if($("investorTransferCompany").value!==plan.companyId||$("investorTransferDirection").value!==plan.direction){showStatus("Výber prenosu sa zmenil. Zobraz nový náhľad.",true);pendingTransfer=null;$("investorTransferConfirm").disabled=true;return}
  const main=state.workStatements.find(row=>row.id===plan.mainId&&row.projectId===plan.projectId&&row.companyId===plan.companyId&&row.period===plan.month);
  if(!main||plan.direction==="toSubcontract"&&main.status==="billed"){showStatus("Súpis sa medzitým zmenil. Zobraz nový náhľad.",true);pendingTransfer=null;$("investorTransferConfirm").disabled=true;return}
  for(const change of plan.changes){
   const current=plan.direction==="toInvestor"?periodQuantity(change.investorItemId):Number(parseWorkNumber((main.items||[]).find(row=>row.id===change.sourceItemId)?.currentQty));
   if(Math.abs(current-change.before)>.0005){showStatus("Množstvá sa medzitým zmenili. Zobraz nový náhľad.",true);pendingTransfer=null;$("investorTransferConfirm").disabled=true;return}
  }
  previewTransfer();
  if(!pendingTransfer||JSON.stringify(pendingTransfer.changes)!==JSON.stringify(plan.changes)){showStatus("Podklad prenosu sa zmenil. Skontroluj nový náhľad.",true);return}
  if(!confirm(`Potvrdiť prenos ${plan.changes.length} položiek za ${plan.month}? Predošlé mesiace zostanú nezmenené.`))return;
  if(plan.direction==="toInvestor"){
   const target=currentStatement();
   for(const change of plan.changes){target.quantities[change.investorItemId]=change.after;if(!target.imports[change.investorItemId])target.imports[change.investorItemId]={};target.imports[change.investorItemId][plan.companyId]=change.incoming}
   target.updatedAt=new Date().toISOString()
  }else{
   for(const change of plan.changes){const row=(main.items||[]).find(item=>item.id===change.sourceItemId);row.currentQty=String(change.after)}
   main.updatedAt=new Date().toISOString()
  }
  pendingTransfer=null;closeDialog("investorTransferDialog");showStatus(`Prenesených ${plan.changes.length} položiek za ${plan.month}.`);saveChange("Množstvá boli prenesené po potvrdení náhľadu.")
 }
 root.addEventListener("change",event=>{if(event.target.matches("[data-investor-quantity]"))updateQuantity(event.target)});
 root.addEventListener("click",event=>{const edit=event.target.closest("[data-investor-edit]"),link=event.target.closest("[data-investor-link]");if(edit)editItem(edit.dataset.investorEdit);if(link)openLinks(link.dataset.investorLink)});
 $("investorNewItem").addEventListener("click",()=>editItem());
 $("investorItemForm").addEventListener("submit",submitItem);
 $("investorItemDelete").addEventListener("click",deleteItem);
 $("investorImportOpen").addEventListener("click",()=>{importRows=[];importMapping=null;importFileName="";importWorkbook=null;importActiveSheet=-1;renderImportSheets();$("investorImportFile").value="";$("investorImportMapping").innerHTML="";$("investorImportPreview").innerHTML="";$("investorImportInfo").textContent="Nové položky sa pridajú k existujúcim. Doterajšie množstvá zostanú uložené.";$("investorImportConfirm").disabled=true;openDialog("investorImportDialog")});
 $("investorImportFile").addEventListener("change",event=>void readImport(event.target.files?.[0]));
 $("investorImportSheets").addEventListener("change",event=>{const index=Number(event.target.dataset.investorSheet),sheet=importWorkbook?.sheets[index];if(!sheet)return;sheet.selected=event.target.checked;if(!importWorkbook.sheets[importActiveSheet]?.selected){const next=importWorkbook.sheets.findIndex(row=>row.selected);if(next>=0)activateImportSheet(next)}renderImport()});
 $("investorImportSheets").addEventListener("click",event=>{const button=event.target.closest("[data-investor-active-sheet]");if(!button)return;activateImportSheet(Number(button.dataset.investorActiveSheet));renderImport()});
 $("investorImportMapping").addEventListener("change",event=>{if(event.target.matches("[data-investor-header]")){importMapping.headerRow=Number(event.target.value);importMapping=inferBudgetMapping(importRows,importMapping.headerRow)}else if(event.target.matches("[data-investor-field]")){const field=event.target.dataset.investorField;if(event.target.value==="")delete importMapping.columns[field];else importMapping.columns[field]=Number(event.target.value)}if(importWorkbook?.sheets[importActiveSheet])importWorkbook.sheets[importActiveSheet].mapping=importMapping;renderImport()});
 $("investorImportConfirm").addEventListener("click",confirmImport);
 $("investorLinkCompany").addEventListener("change",renderLinkSources);
 $("investorLinkAdd").addEventListener("click",addLink);
 $("investorExistingLinks").addEventListener("click",event=>{const button=event.target.closest("[data-investor-unlink]");if(button)removeLink(Number(button.dataset.investorUnlink))});
 $("investorTransferOpen").addEventListener("click",openTransfer);
 $("investorTransferPreview").addEventListener("click",previewTransfer);
 $("investorTransferConfirm").addEventListener("click",confirmTransfer);
 ["investorTransferCompany","investorTransferDirection"].forEach(id=>$(id).addEventListener("change",()=>{pendingTransfer=null;$("investorTransferConfirm").disabled=true;$("investorTransferRows").innerHTML="";$("investorTransferMessage").textContent="Zobraz nový náhľad."}));
 $("investorMonth").addEventListener("change",event=>{if(validPeriod(event.target.value)){selectedMonth=event.target.value;pendingTransfer=null;render()}});
 $("investorPrevMonth").addEventListener("click",()=>{selectedMonth=shiftMonth(selectedMonth,-1);render()});
 $("investorNextMonth").addEventListener("click",()=>{selectedMonth=shiftMonth(selectedMonth,1);render()});
 $("investorSearch").addEventListener("input",event=>{search=event.target.value.trim().toLocaleLowerCase("sk");render()});
 document.querySelectorAll("[data-investor-close]").forEach(button=>button.addEventListener("click",()=>button.closest("dialog")?.close()));
 window.renderInvestorStatements=render;
})();
