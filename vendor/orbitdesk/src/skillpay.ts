import {type Row,type Capture,type Datum,uniqueRows,numberOf,metric,receiptFields,matrix} from './metrics'
import {text,visible} from './collector'
export const payFields=['Payments','Receipts','Refunds','NetReceipts']
export const productFields=['Number of commodities on this page','This page is on sale','This page is being reviewed','This page is off','Draft page','This page is not adopted']
const stateNames=['Sales','Audited','Down','Draft','Not approved']
const money=/^[￥¥]?\s*[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\s* CNY?$/
const tidy=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').replace(/[: :]$/,'')
const allowedStatus=/^(?:Settlement successfully|We’re in the book|Received|In the accounts|Deal’s been successful|settled|Refunds|Partial refunds|Refunds were successful|Closed|Refund|Refund failed|Unrefundable|Paid|Payment success|Received|Pending|Done|No refunds|No refund required|Not requested|No after-sales|After sale|In the process of applying for a refund|Request for refunds|Denied|None)$/
export function safePayRow(row:Row){
 const r:Row=receiptFields(row)
 if(row.ID&&/^[a-zA-Z0-9_-]{6,64}$/.test(row.ID)&&!/^1[3-9]\d{9}$/.test(row.ID))r.ID=row.ID
 if(row.Title&&row.Title.length<=100&&!/[\n\r@]|1[3-9]\d{9}|Buyer|Login Name|Transaction number|Mailbox|Phone|Cell phone number/.test(row.Title))r.Title=row.Title
 if(row.Date&&/^20\d\d[-./year]\d{1,2}[-./month]\d{1,2} day?(?:\s+\d\d?:\d\d(?::\d\d)?)?$/.test(row.Date))r.Date=row.Date
 if(row.Status&&allowedStatus.test(row.Status))r.Status=row.Status
 else if(row.Reference&&row.Status)r.ReviewNote="Transaction status unknown"
 if(row.Payments&&/^(?:\d{1,3}(?:,\d{3})+|\d+) entries?$/.test(row.Payments))r.Payments=row.Payments
 for(const key of ['OrderAmount','Receipts','Refunds','NetReceipts','Received','Projected income','Proceeds']){
  const v=row[key]||(key==='OrderAmount'&&(r.ID||r.Title)?row.Sales:'')
  if(v&&money.test(v)&&numberOf(v)!=null)r[key]=v
  else if(v&&row.Reference)r.ReviewNote='Undefined amount format'
 }
 return r
}
export function filterPay(c:Capture):Capture{
 const metrics=c.metrics.filter(m=>[...payFields,...productFields].includes(m.key)&&metric(m.label)===m.key)
 const rows=c.rows.map(safePayRow).filter(r=>Object.keys(r).length>=2&&(!!(r.Reference&&r.ReviewNote)||Object.keys(r).some(k=>/Amount|Proceeds/.test(k)||k==='Payments'&&!!r.Date)))
 return {...c,metrics,rows,ready:!!(metrics.length+rows.length)}
}
const elements=(el:ParentNode,sel:string)=>[...el.querySelectorAll<HTMLElement>(sel)].filter(visible)
function orders(doc:Document){
 const rows:Row[]=[]
 for(const table of elements(doc,'table,[role=table],[role=grid]')){
  const lines=elements(table,'tr,[role=row]')
  const cells=(line:HTMLElement)=>[...line.children].filter(visible).map(text)
  const header=lines.find(line=>cells(line).some(c=>/^(?:Amount paid|Received|Amounts recorded|Amount to be paid|Actual amount received|NetReceipts|Receipts)(?:\( CNY\))?$/.test(tidy(c))))
  if(!header)continue
  const names=cells(header).map(tidy),price=names.indexOf('Amount paid'),item=names.indexOf('Commodities'),date=names.indexOf('Payment times')
  if(names.some(x=>/^(?:Received|Amounts recorded|Amount to be paid|Actual amount received|NetReceipts|Receipts)(?:\( CNY\))?$/.test(x))){
   // Use only an explicitly labeled merchant receipt. The combined column below contains a private transaction number.
   const records=matrix([names,...lines.filter(l=>l!==header).slice(0,500).map(cells).filter(c=>c.length===names.length)])
   for(const raw of records){
    const r=safePayRow(raw)
    if(r.Reference&&r.ReviewNote||(r.Reference||r.ID||r.Title||r.SettlementDate)&&Object.keys(r).some(k=>k.endsWith('Amount')))rows.push(r)
   }
   continue
  }
  if(item<0||price<0||date<0)continue
  const order=names.findIndex(s=>/^Order number(\/Pay for the Treasure Number)?$/.test(s)),status=names.indexOf('Refund status')
  for(const tr of lines.slice(0,501)){
   const vals=cells(tr)
   if(vals.length!==names.length||tr===header)continue
   const parts=(vals[order]||'').split(/[\n／/]+/).map(x=>x.trim()).filter(Boolean)
   // Never persist a combined ID, a buyer account or the Alipay transaction number.
   const id=order>=0&&(parts.length===2||names[order]==='Order number')?parts[0]:''
   const row=safePayRow({ID:id,Title:vals[item].split('\n')[0].trim(),Date:vals[date].replace(/\s+/g,' '),
    OrderAmount:vals[price],Status:vals[status]||''})
   if((row.ID||row.Title&&row.Date)&&row.OrderAmount)rows.push(row)
  }
 }
 return uniqueRows(rows).slice(0,500)
}
export function readPay(doc:Document,page:'payments'|'products'):Capture{
 const empty:Capture={metrics:[],rows:[],ready:false,period:''}
 const main=doc.querySelector('main,[role=main]')||doc.body
 const pageText=text(main)
 if(/Loading(?:Commodities|Orders)|(?:Commodities|Orders)Loading Failed|Confirming login status|No match found/.test(pageText)||
    elements(doc,'dialog[open],[role=dialog],[aria-modal=true],input[type=password]').length)return empty
 const metrics:Datum[]=[]
 if(page==='products'){
  // Only count visible product cards with a recognised status, never a filter or a blank list.
  const values=elements(main,'tr,[role=row],article,[class*="product-card" i],[class*="productCard" i],[class*="product-item" i],[class*="productItem" i]')
    .filter(el=>!el.closest('header,nav,aside,form')&&!el.querySelector('tr,article,[role=row]'))
    .map(el=>text(el).split(/[\n\t]+/).map(tidy))
    .filter(lines=>lines.some(v=>/Buy-out|Subscriptions|CommoditiesID|^P\d{6,}/.test(v))&&lines.filter(v=>stateNames.includes(v)).length===1)
  if(values.length){
   for(const [i,k] of productFields.entries()){
    const n=!i?values.length:values.filter(v=>v.includes(stateNames[i-1])).length
    metrics.push({key:k,label:k,raw:String(n)})
   }
  }
  return {metrics,rows:[],period:'Current Page',ready:!!metrics.length}
 }
 const lines=pageText.split(/[\n\t]+/).map(tidy).filter(Boolean),head=lines.indexOf('Overview of operations')
 if(head<0||!lines.includes('Order management')&&!/Order management/.test(doc.title))return empty
 const end=lines.findIndex((s,i)=>i>head&&/^(All orders|After sale\d*|List of orders|Processing of applications for refunds)$/.test(s))
 const panel=lines.slice(head+1,end>head?end:head+25)
 for(const key of payFields){
  const i=panel.indexOf(key)
  const raw=(i>=0?panel[i+1]:panel.find(x=>x.startsWith(key))?.slice(key.length))||''
  if(i>=0&&i!==panel.lastIndexOf(key))continue
  if(!(key==='Payments'?/^(?:\d{1,3}(?:,\d{3})+|\d+) entries?$/.test(raw):money.test(raw))||numberOf(raw)===null)continue
  metrics.push({key,label:key,raw})
 }
 const periods=elements(main,'[aria-selected=true],[aria-pressed=true],[data-state=active],.active,.is-active,.selected,button[class*=active],button[class*=selected]')
  .map(el=>tidy(text(el))).filter(x=>/^(Today|Last 7days|Last 30days|All)$/.test(x))
 const period=new Set(periods).size===1?(periods[0]==='All'?'All time':periods[0]):''
 const rows=orders(doc)
 return {metrics,rows,period,ready:!!(metrics.length||rows.length)}
}
