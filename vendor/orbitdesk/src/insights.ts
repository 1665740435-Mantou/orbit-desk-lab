import {totals,type BookLine,accounts,at,dateStr,ended,events,ids,kinds,shotDay,num,money,type Kind,type ID,type Item,type Shot,type Brand} from './model'
import {approx,numberOf,metric,isMoney,isRate,isDuration,type Datum} from './metrics'
import {areasCN} from './routes'
import {type Signals,needsAttention,describe} from './sync'

export type Point={day:string,raw:string,exact:number|null,time:number,shot:Shot,span:string}
export type Track={id:string,account:ID,label:string,key:string,where:string,period:string,kind:'total'|'window'|'single'|'sample',points:Map<string,Point>,latest:Point,prior?:Point}
export type Archive={tracks:Track[],days:string[],byId:Map<string,Track>}
export const lastDays=(day:string,count=7)=>Array.from({length:count},(_,i)=>at(day,i-count+1))
export const sourceName=(s:Shot)=>s.area?areasCN[s.area]:s.source
export const original=(m:Datum)=>m.label.replace(/ (Suspended value)$/,'').trim()||m.key
export const nativeKey=(m:Datum)=>metric(original(m))||m.key
export const signed=(v:number|null,format=num)=>v===null?'—':(v>0?'+':'')+format(v)
export const diff=(a:number|null,b:number|null)=>a==null||b==null?null:Math.round((a-b)*100000)/100000
export const valueAt=(t:Track|undefined,day:string)=>t?.points.get(day)?.exact??null
const ymd=(year:string,month:string,day:string)=>year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0')
const singleDate=(value:string)=>{
 const match=value?.trim().match(/^(\d{4})[-./year](\d{1,2})[-./month](\d{1,2}) day?(?:\s+00:00(?::00)?)?$/)
 if(!match)return ''
 const date=ymd(match[1],match[2],match[3])
 return at(date)===date?date:''
}
export function periodOf(m:Datum,s:Shot){
 const day=shotDay(s)
 const explicit=original(m).match(/^(Yesterday|Yesterday|Today|Today|Current month|This week|Last \d+[Days])/)?.[1]
 const span=explicit||m.period||s.period||'Not specified'
 const text=span.replace(/\s/g,'').replace(/^(?:Lately|Go on)/,'Last ').replace(/^Almost a week$/,'Last 7days').replace(/^Last (\d+) day$/,'Last $1days')
 if(/^(?:Today|Today|Yesterday|Yesterday|That day)$/.test(text))return {period:'Single day',day:/Yesterday/.test(text)?at(day,-1):day,span}
 const single=singleDate(text)
 if(single)return {period:'Single day',day:single,span}
 const range=text.match(/^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})(?:to|~|Present|—|-)(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})$/)
 if(range){
  const a=singleDate(range[1]),b=singleDate(range[2])
  if(a&&a===b)return {period:'Single day',day:b,span}
  if(a&&b&&a<b&&(b===day||b===at(day,-1))){
   const n=1+(Date.parse(b)-Date.parse(a))/86400000
   if(n<=365)return {period:'Last '+n+'days'+(b===day?' (As at)':' (Prior date)'),day,span}
  }
 }
 return {period:text,day,span}
}
export function validNumber(key:string,raw:string){
 const v=numberOf(raw)
 if(v==null||(!isRate(key)&&/[%％]/.test(raw)))return false
 if(isRate(key))return v>=0&&v<=100
 if(isMoney(key))return true
 if(isDuration(key))return v>=0
 return Number.isInteger(v)&&(v>=0||key==='Net followers')
}
export function buildArchive(shots:Shot[]):Archive{
 const byId=new Map<string,Track>(),days=new Set<string>()
 function add(s:Shot,m:Datum,rowDate?:string){
  const label=original(m),key=nativeKey(m),where=sourceName(s)+(rowDate?' · Daily':'')
  const {period,day,span}=rowDate?{period:'Single day',day:rowDate,span:rowDate}:periodOf(m,s)
  const exact=!approx(m.raw)&&validNumber(key,m.raw)?numberOf(m.raw):null
  const id=JSON.stringify([s.account,s.source,where,key,label,period])
  const point={day,raw:m.raw,exact,time:s.time,shot:s,span}
  const kind:Track['kind']=period==='Single day'?'single':/^(Last \d+days|Current month|This week)/.test(period)?'window':
   /^(Cumulative|All time|Total|History cumulative)$/.test(period)||/^(Total Playbacks|Total fans|Number sold|Notes|Number of communications|Number of works)$/.test(key)&&period==='Not specified'?'total':'sample'
  let t=byId.get(id)
  if(!t){t={id,account:s.account,label,key,where,period,kind,latest:point,points:new Map()};byId.set(id,t)}
  if(s.time>(t.points.get(day)?.time??-1))t.points.set(day,point)
  if(t.latest.day<day){t.latest=point;t.prior=undefined}
  else if(t.latest.day===day&&s.time>t.latest.time){t.prior=t.latest;t.latest=point}
  else if(t.latest.day===day&&s.time<t.latest.time&&s.time>(t.prior?.time??-1))t.prior=point
  days.add(day)
 }
 for(const shot of shots){
  for(const m of shot.metrics)add(shot,m)
  // Only genuine date-only report rows count. A publication date is not a reporting date.
  if(shot.source==='Reports')for(const row of shot.rows){
   if(row.ID||row.Title||row.Status||row.Reference||row.SettlementDate||!row.Date)continue
   const date=singleDate(row.Date)
   if(!date||date>shotDay(shot))continue
   for(const [label,raw] of Object.entries(row)){
    const key=metric(label)
    if(key&&numberOf(raw)!=null)add(shot,{key,raw,label},date)
   }
  }
 }
 const tracks=[...byId.values()].sort((a,b)=>b.latest.time-a.latest.time||a.label.localeCompare(b.label,'en-US'))
 return {tracks,byId,days:[...days].sort().reverse()}
}
export function movement(t:Track,day:string){
 const yesterday=at(day,-1),before=at(day,-2),base=at(day.slice(0,7)+'-01',-1)
 const value=(d:string)=>valueAt(t,d)
 const today=value(day),last=value(yesterday)
 const change=(a:string,b:string)=>diff(value(a),value(b))
 // One observation per local day. Missing or rounded endpoints never become zeros.
 return {today,last,base,delta:change(day,yesterday),yesterday:change(yesterday,before),
   week:change(day,at(day,-7)),month:change(day,base),
   trend:lastDays(day).map(d=>({day:d,point:t.points.get(d),v:value(d)}))}
}
export function formatMove(t:Track,n:number|null){
 return signed(n,isMoney(t.key)?money:num)+(n==null?'':isRate(t.key)?' Percentage points':isDuration(t.key)?' s':'')
}

export type Fans={id:ID,value:number,track:Track,mode:'reported'|'difference'|'daily'}
export function fanWindow(archive:Archive,day:string,count=7):Fans[]{
 const fans:Fans[]=[]
 for(const id of ids){
  if(id==='skillpay')continue
  const list=archive.tracks.filter(t=>t.account===id&&t.latest.shot.source==='Dashboard'&&!t.latest.shot.note.includes('Manual Changes'))
  const reported=list.find(t=>t.key==='Net followers'&&t.period==='Last '+count+'days'&&valueAt(t,day)!=null)
  if(reported){
   fans.push({id,value:valueAt(reported,day)!,track:reported,mode:'reported'});continue
  }
  const total=list.find(t=>t.key==='Total fans'&&t.kind==='total'&&valueAt(t,day)!=null&&valueAt(t,at(day,-count))!=null)
  if(total){fans.push({id,value:diff(valueAt(total,day),valueAt(total,at(day,-count)))!,track:total,mode:'difference'});continue}
  const days=lastDays(day,count)
  const daily=list.find(t=>t.key==='Net followers'&&t.kind==='single'&&days.every(d=>valueAt(t,d)!=null))
  if(daily)fans.push({id,value:days.reduce((n,d)=>n+valueAt(daily,d)!,0),track:daily,mode:'daily'})
 }
 return fans
}
export function fanSummary(fans:Fans[],b?:Brand){
 const scope=fans.filter(x=>!b||accounts[x.id].brand===b)
 const mode=(['reported','difference','daily'] as const).find(m=>scope.some(x=>x.mode===m))
 const list=scope.filter(x=>x.mode===mode)
 const basis=mode==='reported'?'Net increase in the Platform':mode==='daily'?'Total one-day':'Total'
 return {count:list.length,value:list.length?list.reduce((n,x)=>n+x.value,0):null,accounts:list.map(x=>x.id),mode,basis}
}
export function monthPeriod(day:string){
 const start=day.slice(0,7)+'-01',prevEnd=at(start,-1),prevStart=prevEnd.slice(0,7)+'-01'
 const nowEnd=day.slice(-2),last=prevEnd.slice(-2)
 return {start,prevStart,prevEnd:prevStart.slice(0,8)+(nowEnd<last?nowEnd:last)}
}
export function cash(items:Item[],from:string,to:string,book:BookLine[]=[]){return totals(items,book,from,to)}
export function ledgerSummary(items:Item[],day:string,book:BookLine[]=[]){
 const {start,prevStart,prevEnd}=monthPeriod(day)
 const sums=(from:string,to:string)=>cash(items,from,to,book)
 const today=sums(day,day),last=sums(at(day,-1),at(day,-1)),prior=sums(at(day,-2),at(day,-2))
 const month=sums(start,day),previous=sums(prevStart,prevEnd)
 const week=lastDays(day).map(d=>({day:d,...sums(d,d)}))
 const index=new Map<string,BookLine[]>()
 for(const l of book)if(l.itemId&&l.status==='posted'){
  if(!index.has(l.itemId))index.set(l.itemId,[])
  index.get(l.itemId)!.push(l)
 }
 const subtotal=(rows:Item[],from:string,to:string)=>cash(rows,from,to,rows.flatMap(i=>index.get(i.id)||[]))
 const projects=items.map(item=>({item,...subtotal([item],start,day),all:subtotal([item],'',day)}))
   .filter(p=>p.lines).sort((a,b)=>b.net-a.net||b.received-a.received)
 const lines=events(items)
 const progress=kinds.map(kind=>{
  const group=items.filter(r=>r.kind===kind&&r.state!=='Canceled')
  const done=group.filter(ended).length
  return {kind,total:group.length,done,ongoing:group.length-done,late:lines.filter(l=>l.r.kind===kind&&l.date<day&&!l.done).length,
   ...subtotal(items.filter(r=>r.kind===kind),start,day)}
 })
 const categories=new Map<string,Item[]>()
 for(const row of items){
  const k=row.kind+'/'+row.cat
  if(!categories.has(k))categories.set(k,[])
  categories.get(k)!.push(row)
 }
 const directions=[...categories.values()].map(group=>({
   kind:group[0].kind,cat:group[0].cat,...subtotal(group,start,day),previous:subtotal(group,prevStart,prevEnd),active:group.filter(i=>!ended(i)).length
 })).filter(x=>x.lines||x.previous.lines).sort((a,b)=>b.net-a.net)
 return {month,previous,prevStart,prevEnd,today,last,prior,week,projects,progress,directions,
   late:lines.filter(l=>!l.done&&l.date<day).length}
}

export type Issue={key:string,title:string,detail:string,time:number,id?:ID,track?:Track,action:'auth'|'sync'|'inspect'|'hot'|'storage'|'network'}
export function anomalies(index:Archive,day:string):Issue[]{
 const out:Issue[]=[]
 for(const t of index.tracks){
  const p=t.latest
  if(p.day<at(day,-1)||p.day>day)continue
  const v=p.exact
  const add=(title:string,detail:string)=>out.push({key:'value|'+t.id+'|'+p.day+'|'+title,id:t.account,title,detail:t.where+' · '+t.period+' · '+detail,time:p.time,track:t,action:'inspect'})
  if(t.account==='skillpay'&&t.key.startsWith('Page'))continue
  if(!validNumber(t.key,p.raw)){add(t.label+' Value exceeded range','Original value v '+p.raw+', Excluded from incremental calculations. ');continue}
  if(v===null||isRate(t.key)||isDuration(t.key)||isMoney(t.key)||t.key==='Net followers'||/Current month|This week/.test(t.period))continue
  const previous=valueAt(t,at(p.day,-1))
  const intraday=t.prior?.exact??null
  const sudden=(x:number|null)=>x!==null&&x>=100&&(v<=x*.4||v>=x*3)
  const before=sudden(previous)?previous:sudden(intraday)?intraday:null
  if(before!==null){
   add(t.label+(v<before?' It’s a clear drop':' Rapid up'),(before===previous?'The day before yesterday':'Last time')+'From '+num(before)+' Change to '+num(v)+'. Please check the platform and statistical cycle. ')
  }
 }
 return out.sort((a,b)=>b.time-a.time)
}
export function accountIssues(signals:Signals):Issue[]{
 return ids.flatMap(id=>{
  const s=signals[id]
  if(!s||!needsAttention(s))return []
  const auth=['expired','blocked','challenge','identity'].includes(s.state)
  const names:Record<string,string>={identity:'Account ID changed',expired:'Login invalid',blocked:'Platform access restrictions',challenge:'Require Authentication',failed:'Reading Failed',missing:'Available data not read',error:'Save Failed',partial:'Some pages not updated'}
  return [{key:'signal|'+id+'|'+s.state+'|'+dateStr(new Date(s.time||0)),id,title:names[s.state]||'Sync anomaly',detail:describe(s),time:s.time,action:auth?'auth' as const:'sync' as const}]
 })
}
