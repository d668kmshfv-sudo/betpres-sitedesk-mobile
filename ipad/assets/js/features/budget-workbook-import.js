/* Self-service Excel and CENKROS budget reader. Imported rows stay in their source order. */
(() => {
 "use strict";
 const MAX_FILE_BYTES=35*1024*1024;
 const MAX_ROWS=120000;
 const clean=value=>String(value??"").trim();
 const rounded=(value,digits=6)=>{
  const raw=clean(value).replace(/[\s\u00a0\u202f]/g,"").replace(",",".");
  if(!raw)return"";
  const number=Number(raw);
  if(!Number.isFinite(number))return clean(value);
  return String(Math.round((number+Number.EPSILON)*10**digits)/10**digits)
 };
 const numeric=value=>{
  const number=Number(clean(value).replace(/[\s\u00a0\u202f]/g,"").replace(",","."));
  return Number.isFinite(number)?number:0
 };
 const xml=text=>{
  const doc=new DOMParser().parseFromString(text,"application/xml");
  if(doc.getElementsByTagName("parsererror").length)throw new Error("Poškodená štruktúra Excelu.");
  return doc
 };
 const nodes=(root,name)=>[...root.getElementsByTagNameNS("*",name)];
 const value=(root,name)=>nodes(root,name)[0]?.textContent??"";
 const columnIndex=ref=>{
  const letters=/^[A-Z]+/i.exec(ref||"")?.[0]||"";
  let index=0;
  for(const letter of letters.toUpperCase())index=index*26+letter.charCodeAt(0)-64;
  return index-1
 };
 function readSheet(doc,shared){
  const rows=[];
  for(const rowNode of nodes(doc,"row")){
   const number=Number(rowNode.getAttribute("r"))||rows.length+1;
   if(number>MAX_ROWS)throw new Error("Excel má príliš veľa riadkov na bezpečný import.");
   const row=[];
   for(const cell of nodes(rowNode,"c")){
    const index=columnIndex(cell.getAttribute("r"));
    if(index<0||index>300)continue;
    const type=cell.getAttribute("t"),stored=value(cell,"v");
    row[index]=type==="s"?shared[Number(stored)]??"":type==="inlineStr"?nodes(cell,"t").map(node=>node.textContent).join(""):stored
   }
   rows[number-1]=row
  }
  return Array.from({length:rows.length},(_,index)=>rows[index]||[])
 }
 async function readCsv(file){
  if(file.size>MAX_FILE_BYTES)throw new Error("Súbor je väčší než 35 MB. Rozdeľ ho na menšie rozpočty.");
  const bytes=await file.arrayBuffer(),utf8=new TextDecoder("utf-8").decode(bytes),text=utf8.includes("\ufffd")?new TextDecoder("windows-1250").decode(bytes):utf8;
  const first=(text.split(/\r?\n/,1)[0]||"").replace(/^\ufeff/,"");
  const separator=first.includes(";")?";":first.includes("\t")?"\t":",";
  const rows=[];let row=[],cell="",quoted=false;
  for(let index=0;index<text.length;index++){
   const char=text[index],next=text[index+1];
   if(char==='"'){if(quoted&&next==='"'){cell+='"';index++}else quoted=!quoted}
   else if(char===separator&&!quoted){row.push(cell);cell=""}
   else if((char==='\r'||char==='\n')&&!quoted){if(char==='\r'&&next==='\n')index++;row.push(cell);if(row.some(value=>clean(value)))rows.push(row);if(rows.length>MAX_ROWS)throw new Error("CSV má príliš veľa riadkov na bezpečný import.");row=[];cell=""}
   else cell+=char
  }
  row.push(cell);if(row.some(value=>clean(value)))rows.push(row);
  if(rows[0]?.[0])rows[0][0]=rows[0][0].replace(/^\ufeff/,"");
  return rows
 }
 function coverPath(rows){
  const result=[];
  for(const label of ["Objekt:","Časť:","Úroveň 3:","Úroveň 4:"]){
   for(let index=0;index<Math.min(rows.length,100);index++){
    const cell=(rows[index]||[]).findIndex(value=>clean(value).toLocaleLowerCase("sk")===label.toLocaleLowerCase("sk"));
    if(cell<0)continue;
    const next=(rows[index+1]||[]).slice(cell+1,cell+6).map(clean).find(Boolean);
    if(next)result.push(next);
    break
   }
  }
  return result
 }
 function isCenkros(rows,header){
  const row=rows[header]||[],n=value=>clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  return ["pc","typ","kod","popis","mj","mnozstvo"].every((field,index)=>n(row[index+2])===field)
 }
 function eligible(rows,mapping,cenkros){
  const c=mapping.columns||{};
  if(c.description===undefined||c.contractQty===undefined||c.unitPrice===undefined)return false;
  let count=0;
  for(let index=mapping.headerRow+1;index<rows.length;index++){
   const row=rows[index]||[],type=clean(row[c.type]).toUpperCase();
   if(cenkros&&type!=="K"&&type!=="M")continue;
   if(clean(row[c.description])&&(clean(row[c.contractQty])||clean(row[c.unitPrice])||clean(row[c.unit])))count++;
   if(count>0)return true
  }
  return false
 }
 function coverTotal(rows){
  for(let index=0;index<Math.min(rows.length,85);index++){
   const row=rows[index]||[];
   if(!row.some(cell=>clean(cell).toLocaleLowerCase("sk")==="cena bez dph"))continue;
   const values=row.map(cell=>numeric(cell)).filter(number=>number>0);
   if(values.length)return Math.max(...values)
  }
  return null
 }
 async function read(file){
  if(!file||!file.name.toLowerCase().endsWith(".xlsx"))throw new Error("Vyber súbor .xlsx. Súbor .csv môžeš načítať samostatne.");
  if(file.size>MAX_FILE_BYTES)throw new Error("Súbor je väčší než 35 MB. Rozdeľ ho na menšie rozpočty.");
  const zip=await JSZip.loadAsync(file),workbookFile=zip.file("xl/workbook.xml"),relationsFile=zip.file("xl/_rels/workbook.xml.rels");
  if(!workbookFile||!relationsFile)throw new Error("Súbor nie je platný Excel .xlsx.");
  const workbook=xml(await workbookFile.async("text")),relations=xml(await relationsFile.async("text"));
  const paths=new Map(nodes(relations,"Relationship").map(node=>[node.getAttribute("Id"),node.getAttribute("Target")]));
  const stringsFile=zip.file("xl/sharedStrings.xml"),shared=stringsFile?nodes(xml(await stringsFile.async("text")),"si").map(node=>nodes(node,"t").map(text=>text.textContent).join("")):[];
  const sheets=[];
  for(const node of nodes(workbook,"sheet")){
   if(node.getAttribute("state")==="hidden"||node.getAttribute("state")==="veryHidden")continue;
   const target=paths.get(node.getAttribute("r:id")||node.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id"));
   if(!target)continue;
   const path=new URL(target,"https://budget.local/xl/workbook.xml").pathname.slice(1),sheetFile=zip.file(path);
   if(!sheetFile)continue;
   const rows=readSheet(xml(await sheetFile.async("text")),shared),headerRow=detectBudgetHeaderRow(rows),mapping=inferBudgetMapping(rows,headerRow),cenkros=isCenkros(rows,headerRow);
   const sheet={name:node.getAttribute("name")||`Hárok ${sheets.length+1}`,rows,mapping,cenkros,path:coverPath(rows),referenceTotal:coverTotal(rows),selected:false};
   sheet.eligible=eligible(rows,mapping,cenkros);
   sheet.selected=sheet.eligible;
   sheets.push(sheet)
  }
  if(!sheets.some(sheet=>sheet.eligible))throw new Error("V Exceli som nenašiel hárok s položkami, množstvom a jednotkovou cenou. Skontroluj export rozpočtu.");
  return{fileName:file.name,sheets,referenceTotal:sheets.find(sheet=>!sheet.eligible&&sheet.referenceTotal!==null)?.referenceTotal??null}
 }
 function section(description,code,level,sourceKey){
  return{id:uid("wbi"),pc:"",type:"D",code:code||"",description,unit:"",contractQty:"",unitPrice:"",contractTotal:"",sectionLevel:level,importSourceKey:sourceKey}
 }
 function parseSheet(sheet,fileName){
  const rows=sheet.rows,m=sheet.mapping,c=m.columns||{},result=[];
  for(let index=m.headerRow+1;index<rows.length;index++){
   const row=rows[index]||[],typeRaw=clean(row[c.type]).toUpperCase(),description=clean(row[c.description]),code=clean(row[c.code]),pc=clean(row[c.pc]),unit=clean(row[c.unit]);
   if(!description&&!code&&!pc)continue;
   if(sheet.cenkros&&!(["D","K","M"].includes(typeRaw)))continue;
   const quantity=rounded(row[c.contractQty],6),unitPrice=rounded(row[c.unitPrice],6),total=rounded(row[c.contractTotal],6);
   const isSection=typeRaw==="D"||(!unit&&!quantity&&!unitPrice&&!total&&!!description);
   if(!isSection&&!description)continue;
   const sourceKey=`${fileName}|${sheet.name}|${index+1}`;
   if(isSection){
    const rawLevel=sheet.cenkros?Number(row[46]):0;
    result.push(section(description||code,code,sheet.path.length+(Number.isInteger(rawLevel)&&rawLevel>=0?rawLevel:0),sourceKey));
    result[result.length-1].pc=pc;
    continue
   }
   if(!unit&&!quantity&&!unitPrice&&!sheet.cenkros)continue;
   result.push({id:uid("wbi"),pc,type:typeRaw||"K",code,description,unit,contractQty:quantity,unitPrice,contractTotal:total,sectionLevel:sheet.path.length,importSourceKey:sourceKey,sourceSheet:sheet.name})
  }
  return result
 }
 function selectedItems(workbook){
  if(!workbook)return[];
  const items=[],previous=[];
  for(const sheet of workbook.sheets.filter(row=>row.selected&&row.eligible)){
   const rows=parseSheet(sheet,workbook.fileName);
   if(!rows.length)continue;
   const path=sheet.path.length?sheet.path:(workbook.sheets.filter(row=>row.selected&&row.eligible).length>1?[sheet.name]:[]);
   let common=0;
   while(common<path.length&&path[common]===previous[common])common++;
   for(let level=common;level<path.length;level++){
    const title=path[level];
    items.push(section(title,title.split(/\s+-\s+/)[0],level,`${workbook.fileName}|path|${path.slice(0,level+1).join("/")}`))
   }
   items.push(...rows);
   previous.splice(0,previous.length,...path)
  }
  return items
 }
 function summary(items){
  const positions=items.filter(item=>item.type!=="D"),sections=items.length-positions.length;
  return{positions:positions.length,sections,total:Math.round(positions.reduce((sum,item)=>sum+(clean(item.contractTotal)!==""?numeric(item.contractTotal):numeric(item.contractQty)*numeric(item.unitPrice)),0)*100)/100}
 }
 function comparison(workbook,items){
  if(!workbook||workbook.referenceTotal===null||workbook.sheets.some(sheet=>sheet.eligible&&!sheet.selected))return null;
  const actual=summary(items).total,expected=Math.round(workbook.referenceTotal*100)/100;
  return{actual,expected,difference:Math.round((actual-expected)*100)/100}
 }
 window.BetpresBudgetWorkbook={read,readCsv,selectedItems,summary,comparison,parseSheet};
})();
