import {accounts,at,dateStr,uid,type ID,type Item,type Shot,type Store,type BookLine} from './model'
import {isMoney,type Row} from './metrics'

const settled=['Received','NetReceipts','Receipts']
const priceKeys=[...settled,'Refunds','OrderAmount','Sales','Proceeds','Incentives to creativity','Projected income','Monthly charge','Custom charge']
const safeStatus=/^(?:Received|Deal’s been successful|Done|We’re in the book|Received|In the accounts|Successfully recorded|settled|Settlement successfully|Paid|Payment success|No refunds|Unrefundable|No refund required|Not requested|No after-sales|Success|Done|None)$/
export function fen(input:string){
 const v=input.normalize('NFKC').trim().match(/^(?:¥\s*)?([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?:\s* CNY)?$/)
 if(!v)return null
 const n=Number(v[2].replaceAll(',',''))*100+Number((v[3]||'').padEnd(2,'0'))
 return Number.isSafeInteger(n)&&n<=1e14?(v[1]==='-'?-n:n):null
}
export function receiptDate(input:string){
 const m=input.trim().match(/^(20\d\d)(?:[-/.year](\d{1,2})[-/.month](\d{1,2}) day?|(\d\d)(\d\d))(?:[ T](?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?$/)
 if(!m)return ''
 const d=[m[1],(m[2]||m[4]).padStart(2,'0'),(m[3]||m[5]).padStart(2,'0')].join('-')
 return at(d)===d?d:''
}
export function cleanSerial(input:string){
 const v=input.normalize('NFKC').trim()
 if(!/^[a-z0-9][a-z0-9_-]{2,99}$/i.test(v)||/^(?:0+|null|none|unknown|undefined|false|true|nan|test|n-a|\d+e[+-]?\d+|1[3-9]\d{9})$/i.test(v))return ''
 return v
}
function serialKey(a:ID|null,s:string){return (a?accounts[a].brand:'other')+'|'+s.toUpperCase()}
function orderKey(a:ID|null,s:string){return (a||'other')+'|'+s}
function groupBy<T>(rows:T[],key:(x:T)=>string){
 const out=new Map<string,T[]>()
 for(const r of rows){
  const k=key(r);if(!k)continue
  if(!out.has(k))out.set(k,[])
  out.get(k)!.push(r)
 }
 return out
}
const hasSource=(row:Row)=>priceKeys.some(key=>!!row[key])||!!(row.Reference&&row.ReviewNote)
function observe(row:Row,a:ID,today:string){
 const problems:string[]=[]
 const has=settled.filter(k=>row[k]),label=has[0]||priceKeys.find(k=>row[k])||''
 const amount=fen(row[label]||''),refund=fen(row.Refunds||'0')
 const date=receiptDate(row.SettlementDate||''),serial=cleanSerial(row.Reference||''),order=(row.ID||'').trim().slice(0,240)
 const invalidStatus=row.Status&&!safeStatus.test(row.Status)
 const unsafe=!!(row.ReviewNote||invalidStatus||row.Direction&&!/^(Income|Collections|Accounts|Check|Settlement)$/.test(row.Direction)||refund!==0||row.Payments)
 if(unsafe)problems.push(refund!==0?'In respect of refunds':invalidStatus?'Status As“'+row.Status.slice(0,20)+'”':row.ReviewNote||'Require confirmation of nature of transaction')
 if(row.Currency&&!/^(?:yuan|CNY|RMB| CNY|¥|￥)$/i.test(row.Currency))problems.push('Currency to verify')
 if(!has.length)problems.push('Uncollected amount')
 else if(amount===null||amount<=0)problems.push('Undefined positive amount')
 else if(has.some(k=>fen(row[k])!==amount))problems.push('Uneven amount received')
 if(!date||date>today)problems.push(date?'At date of account, in future':'Could not close temporary folder: %s')
 if(!serial||serial===order)problems.push(!serial?'We’re missing the effective flow number':'The stream number is the same as the order number')
 const flag=problems.join(' · ').slice(0,295)
 const title=(row.Title?.trim()||accounts[a].name+' · '+(label||'Collections')).slice(0,240)
 const evidence=[...priceKeys.filter(k=>row[k]).map(k=>k+' '+row[k].slice(0,40)),row.Currency,row.Direction,row.Status?.slice(0,40),row.SettlementDate?'SettlementDate '+row.SettlementDate.slice(0,40):row.Date?'Original Date '+row.Date.slice(0,40):'',order?'ID '+order:'',serial?'Reference '+serial:''].filter(Boolean).join(' · ').slice(0,1200)
 // The same receipt may reappear under a different title, in a later snapshot or in another file.
 const fingerprint=[date,amount,flag,refund]
 const key=JSON.stringify([a,serial.toUpperCase(),order,...fingerprint,...(flag?[row.Date?.slice(0,32),label,!serial&&!order?title:'',row.Status?.slice(0,20)]:[])])
 return {account:a,key,title,serial,order,date,cents:has.length&&amount&&amount>0?amount:0,reason:flag,evidence,
  disputed:unsafe||amount!==null&&amount<0||!!row.Currency&&!/^(?:yuan|CNY|RMB| CNY|¥|￥)$/i.test(row.Currency)}
}
function byOrder(items:Item[]){
 return groupBy(items,i=>i.kind==='order'&&i.ref?orderKey(i.account,i.ref):'')
}
function manualKey(account:ID|null,date:string,cents:number){return [account,date,cents].join('/')}
export function reconcile(db:Store,s:Shot,today=dateStr()):Store{
 if(s.source==='Recorded'||!s.rows.some(hasSource))return db
 const rows=s.rows.filter(hasSource).map(r=>observe(r,s.account,today))
 const book=(db.book||[]).map(l=>({...l})),orders=byOrder(db.items),known=new Set(book.map(l=>l.key))
 const history=groupBy(book,l=>l.serial?serialKey(l.account,l.serial):'')
 const byRef=groupBy(book,l=>l.order?orderKey(l.account,l.order):'')
 const batch=groupBy(rows,l=>l.serial?serialKey(l.account,l.serial):'')
 const manual=new Set<string>()
 for(const i of db.items)for(const p of i.payments)if(p.amount>0){
  for(const a of [i.account,...i.targets.map(t=>t.account)])manual.add(manualKey(a,p.date,Math.round(p.amount*100)))
 }
 for(const l of book)if(l.status==='posted'&&!l.serial)manual.add(manualKey(l.account,l.date,l.cents))
 const conflicting=new Set<string>()
 for(const [k,group] of batch){
  const distinct=new Set(group.map(r=>JSON.stringify([r.date,r.cents,r.reason])))
  if(distinct.size>1||new Set(group.map(r=>r.order).filter(Boolean)).size>1)conflicting.add(k)
 }
 let changed=false
 for(const row of rows){
  const sk=serialKey(row.account,row.serial),ok=orderKey(row.account,row.order)
  const copies=row.serial?history.get(sk)||[]:[],sameOrder=row.order?byRef.get(ok)||[]:[]
  const ref=row.order?orders.get(ok)||[]:[]
  const project=ref.length===1?ref[0]:undefined
  let reason=row.reason
  if(row.serial&&conflicting.has(sk))reason='The same stream of water has a different content in this particular detail. Check it out'
  if(known.has(row.key))continue
  const previous=copies.find(x=>x.status==='posted')
  if(previous){
   if(!reason&&previous.account===row.account&&previous.cents===row.cents&&previous.date===row.date&&(!row.order||!previous.order||previous.order===row.order))continue
   reason='Water flow has been recorded and account numbers, dates, amounts or status have changed'
  }else if(copies.some(x=>x.status==='ignored'||x.method==='confirmed'||x.account!==row.account||x.cents&&x.cents!==row.cents||x.date&&x.date!==row.date||x.reason.includes('Same water'))){
   reason='The current is recorded elsewhere and needs to be checked before it can be processed'
  }else if(sameOrder.some(x=>x.status==='posted'&&(!x.serial||!row.serial))){
   if(!row.disputed&&!row.serial)continue
   reason='The order is recorded in the record'
  }else if(!reason&&(project?.payments.some(p=>p.amount>0)||project?.state==='Canceled'||ref.length>1||manual.has(manualKey(row.account,row.date,row.cents))||manual.has(manualKey(null,row.date,row.cents)))){
   reason='Possible duplication with receipts for existing projects or cancellation of orders'
  }
  const now=Date.now()
  const {disputed,...fact}=row
  const next:BookLine={...fact,id:uid(),status:reason?'review':'posted',method:'auto',source:s.source,category:'Platform settlements',
   itemId:project?.id||'',memo:'',reason,shotId:s.id,created:now,updated:now}
  // A complete row supersedes a pending, incomplete observation of the same receipt, never a user decision.
  if(!reason)for(const earlier of new Set([...copies,...sameOrder])){
   if(earlier.account===row.account&&earlier.status==='review'&&earlier.method==='auto'&&(!earlier.serial||earlier.serial===row.serial)&&
     !earlier.reason.includes('Refunds')&&!earlier.reason.includes('The current is recorded')&&/Lack of validity|Uncollected/.test(earlier.reason)){
    earlier.status='ignored';earlier.reason='Followed by full flow of water';earlier.updated=now
   }
  }
  known.add(next.key);book.push(next);changed=true
  // A later row in the same file may spell out an order ID the first row omitted.
  if(next.serial){copies.push(next);history.set(sk,copies)}
  if(next.order){sameOrder.push(next);byRef.set(ok,sameOrder)}
 }
 return changed?{...db,book}:db
}
// Opening an older file or asking for a read-only review must not rewrite the workspace.
// Carry forward historical candidates in memory until the next real sync or user save.
export function withHistorical(initial:Store){
 if(initial.book!==undefined)return initial
 const shots=initial.shots.filter(s=>s.source!=='Recorded'&&s.rows.some(hasSource))
 if(!shots.length)return initial
 return shots.sort((a,b)=>a.time-b.time).reduce((v,s)=>reconcile(v,s),initial)
}
export function bookDelta(before:Store,after:Store){
 const old=new Set((before.book||[]).map(l=>l.id))
 const added=(after.book||[]).filter(l=>!old.has(l.id))
 const posted=added.filter(l=>l.status==='posted').length,review=added.filter(l=>l.status==='review').length
 return [posted?'Automatically '+posted+'  entries':'',review?'To be verified '+review+'  entries':''].filter(Boolean).join(' · ')
}
export function associate(db:Store):Store{
 if(!db.book?.length)return db
 const items=new Set(db.items.map(i=>i.id)),orders=byOrder(db.items)
 return {...db,book:db.book.map(l=>{
  if(l.method!=='auto'||!l.order)return !l.itemId||items.has(l.itemId)?l:{...l,itemId:''}
  const match=orders.get(orderKey(l.account,l.order))
  const itemId=match?.length===1?match[0].id:''
  return itemId===l.itemId?l:{...l,itemId}
 })}
}
export type CashEntry={title:string,category:string,account:ID|null,serial:string,memo:string,date:string,cents:number,itemId:string}
export function postEntry(db:Store,entry:CashEntry,base?:BookLine):Store{
 const book=db.book||[],old=base&&book.find(l=>l.id===base.id)
 if(base&&(!old||old.updated!==base.updated||old.status!==base.status))throw Error('The records have just changed. Please open the check again. ')
 if(!entry.title.trim())throw Error('Please complete the statement of income and expenditure. ')
 if(!entry.date||receiptDate(entry.date)!==entry.date||entry.date>dateStr())throw Error('Please fill in the date of receipt and expenditure that has occurred. ')
 if(!Number.isSafeInteger(entry.cents)||!entry.cents||Math.abs(entry.cents)>1e14)throw Error('Amounts greater than 0, Two decimals, maximum. ')
 if(entry.itemId&&!db.items.some(i=>i.id===entry.itemId))throw Error('Associated items removed, please re-select. ')
 const serial=cleanSerial(entry.serial)
 if(entry.serial.trim()&&!serial)throw Error('Check the stream number. Use full English letters, numbers, hyphens or underlined. ')
 if(serial&&book.some(l=>l.id!==base?.id&&l.status==='posted'&&serialKey(l.account,l.serial)===serialKey(entry.account,serial)))throw Error('Please use a separate refund number for the refund. ')
 if(old?.source!=='Notes'&&old&&old.account!==entry.account)throw Error('The platform details cannot be changed. ')
 const now=Date.now(),id=old?.id||uid()
 const line:BookLine={...entry,id,title:entry.title.trim(),memo:entry.memo.trim(),category:entry.category.trim()||'Other',serial,
  status:'posted',method:!old||old.source==='Notes'?'manual':'confirmed',source:old?.source||'Notes',reason:'',evidence:old?.evidence||'',
  shotId:old?.shotId||'',order:old?.order||'',key:old?.key||'manual/'+id,created:old?.created||now,updated:now}
 return {...db,book:[line,...book.filter(x=>x.id!==id)]}
}
export function changeStatus(db:Store,base:BookLine,status:'ignored'|'review'):Store{
 const current=db.book?.find(l=>l.id===base.id)
 if(!current||current.status!==base.status||current.updated!==base.updated)throw Error('Please refresh this record and then run it. ')
 return {...db,book:db.book!.map(l=>l.id===base.id?{...l,status,updated:Date.now(),method:l.source==='Notes'?'manual' as const:'confirmed' as const,
  reason:l.status==='posted'?'Re-confirmed pending confirmation':l.reason}:l)}
}
export function reported(shots:Shot[]){
 const groups=new Map<string,{s:Shot,key:string,raw:string,label:string,period:string}[]>()
 for(const s of [...shots].sort((a,b)=>b.time-a.time))for(const m of s.metrics){
  if(!isMoney(m.key))continue
  const period=m.period||s.period||'Page unsold',key=[s.account,m.key,period].join('/')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key)!.push({s,key:m.key,raw:m.raw,label:m.label,period})
 }
 return [...groups.values()]
}
