import {unzipSync,strFromU8} from 'fflate'
import {matrix,pairs,uniqueRows,type Capture,type Row} from './metrics'
export function csv(text:string){
 const lines:string[][]=[];let row:string[]=[],cell='',quoted=false
 const head=text.split(/\r?\n/).slice(0,8).join('\n')
 const delimiter=['\t',',',';'].sort((a,b)=>head.split(b).length-head.split(a).length)[0]
 for(let i=0;i<=text.length;i++){
  const c=text[i]
  if(c==='"'){
    if(quoted&&text[i+1]==='"'){cell+='"';i++}
    else quoted=!quoted
  }else if(c===undefined||!quoted&&(c===delimiter||c==='\n'||c==='\r')){
   if(row.length<150)row.push(cell.replace(/^﻿/,'').trim().slice(0,500));cell=''
   if(c!==delimiter){if(row.some(Boolean))lines.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
   if(lines.length>=3100)break
  }else if(cell.length<501)cell+=c
 }
 return lines
}
function sheets(bytes:Uint8Array,uncertain:Map<string[],Set<number>>){
 let sum=0
 const unpack=unzipSync(bytes,{filter:f=>{
  if(!/^xl\/(workbook|styles|sharedStrings|worksheets\/sheet\d+)\.xml$/.test(f.name))return false
  sum+=f.originalSize;if(sum>35000000)throw Error('The unpressureed table is too large. Please import by monthly batch. ')
  return true
 }})
 function xml(k:string){
  const txt=strFromU8(unpack[k])
  if(/<!DOCTYPE/i.test(txt))throw Error('Table Structure Unusual. ')
  const d=new DOMParser().parseFromString(txt,'application/xml')
  if(d.querySelector('parsererror'))throw Error('Table format not recognized, save as CSV. ')
  return d
 }
 const date1904=!!unpack['xl/workbook.xml']&&/^(?:true|1)$/i.test(xml('xl/workbook.xml').getElementsByTagName('workbookPr')[0]?.getAttribute('date1904')||'')
 const percentages=new Set<number>()
 if(unpack['xl/styles.xml']){
  const sheet=xml('xl/styles.xml')
  const percentFormats=new Set(['9','10'])
  for(const format of Array.from(sheet.getElementsByTagName('numFmt'))){
   const pattern=(format.getAttribute('formatCode')||'').replace(/"[^"]*"|\\./g,'')
   if(pattern.includes('%'))percentFormats.add(format.getAttribute('numFmtId')||'-1')
  }
  const xf=sheet.getElementsByTagName('cellXfs')[0]
  if(xf)Array.from(xf.getElementsByTagName('xf')).forEach((el,i)=>{
   if(percentFormats.has(el.getAttribute('numFmtId')||''))percentages.add(i)
  })
 }
 const strings=unpack['xl/sharedStrings.xml']?Array.from(xml('xl/sharedStrings.xml').getElementsByTagName('si'),i=>i.textContent||''):[]
 const pages=Object.keys(unpack).filter(k=>k.includes('worksheets/')).slice(0,12).map(k=>{
  const lines:string[][]=[]
  for(const row of Array.from(xml(k).getElementsByTagName('row')).slice(0,3100)){
   const line:string[]=[],risky=new Set<number>()
   for(const c of Array.from(row.getElementsByTagName('c')).slice(0,150)){
    const col=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
    const ix=col?[...col].reduce((n,l)=>26*n+l.charCodeAt(0)-64,0)-1:line.length
    if(ix>200)continue
    const value=c.getElementsByTagName('v')[0]?.textContent||'',type=c.getAttribute('t')
    const x=type==='s'?strings[Number(value)]:type==='inlineStr'?c.getElementsByTagName('is')[0]?.textContent:value
    // A long numeric spreadsheet cell may already have lost significant digits. Text cells remain exact.
    if((!type||type==='n')&&/^\d{16,}(?:\.0*)?$|^\d.*[Ee]\+?\d+$/.test(value)||c.getElementsByTagName('f').length)risky.add(ix)
    line[ix]=(!type||type==='n')&&value&&Number.isFinite(+value)&&percentages.has(Number(c.getAttribute('s')||0))?String(Number((Number(value)*100).toPrecision(14)))+'%':(x||'').trim().slice(0,500)
   }
   const values=Array.from(line,x=>x||'')
   if(risky.size)uncertain.set(values,risky)
   lines.push(values)
  }
  return lines
 })
 return {pages,date1904}
}
export function parseReport(bytes:Uint8Array):Capture{
 const result:Capture={metrics:[],rows:[],period:'',ready:false}
 const uncertain=new Map<string[],Set<number>>()
 let pages:string[][][]=[],date1904=false
 if(bytes[0]===80&&bytes[1]===75)({pages,date1904}=sheets(bytes,uncertain))
 else{
  if(bytes[0]===208&&bytes[1]===207)throw Error('Please take the old edition XLS Save As XLSX or CSV. ')
  let text=''
  try{text=new TextDecoder(bytes[0]===255?'utf-16le':'utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('gb18030').decode(bytes)}
  pages=[csv(text)]
 }
 for(const lines of pages){
  const rows=matrix(lines,uncertain)
  if(rows.length){
   for(const r of rows){
    for(const key of ['Date','SettlementDate']){
     const val=r[key]
     if(val&&/^\d{5}(\.\d+)?$/.test(val)&&Number(val)>26000&&Number(val)<80000)r[key]=new Date(Math.floor((+val-25569+(date1904?1462:0))*86400)*1000).toISOString().replace('T',' ').slice(0,+val%1?19:10)
    }
    result.rows.push(r)
   }
  }else for(const row of lines.slice(0,150))for(const d of pairs(row))if(!result.metrics.some(m=>m.key===d.key))result.metrics.push(d)
 }
 result.rows=uniqueRows(result.rows).slice(0,3000)
 if(result.rows.length===1&&Object.keys(result.rows[0]).every(k=>!['Title','ID','Date','Status','OrderAmount','Reference','SettlementDate','Currency','ReviewNote','Direction'].includes(k))){
  for(const [key,raw] of Object.entries(result.rows[0]))result.metrics.push({key,raw,label:key});result.rows=[]
 }
 result.ready=!!(result.rows.length+result.metrics.length)
 return result
}
export function toCsv(rows:Row[]){
 const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r))))
 const quote=(s:string)=>'"'+(/^\s*[=+\-@]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 return '\uFEFF'+[keys,...rows.map(row=>keys.map(k=>(k==='ID'||k==='Reference'||k==='Order number')&&/^\d{15,}$|^0\d+$/.test(row[k])?"'"+row[k]:row[k]||''))].map(row=>row.map(quote).join(',')).join('\r\n')
}
