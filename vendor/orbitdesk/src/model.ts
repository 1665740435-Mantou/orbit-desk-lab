import {z} from 'zod'
import {areas} from './routes'
import {numberOf,uniqueRows,type Row} from './metrics'
export const publishIds=['bl1','bl2','dy1','dy2','red','fish'] as const
export const ids=[...publishIds,'skillpay'] as const
export type ID=typeof ids[number]
export const hotPlatforms=['bl','dy','red','fish'] as const
export type HotBrand=typeof hotPlatforms[number]
export const platforms=[...hotPlatforms,'skillpay'] as const
export type Brand=typeof platforms[number]
export const brands:Record<Brand,string>={bl:'Beep, beep, beep',dy:'Shake',red:'RedNote',fish:'The free fish',skillpay:'SkillPay'}
export const accounts:Record<ID,{brand:Brand,name:string,role:string,home:string,upload:string}>={
 bl1:{brand:'bl',name:'Bilibili',role:'Deeper test · People’s minds',home:'https://member.bilibili.com/platform/home',upload:'https://member.bilibili.com/platform/upload/video/frame'},
 bl2:{brand:'bl',name:'Bilibili 2',role:'LOL Trends',home:'https://member.bilibili.com/platform/home',upload:'https://member.bilibili.com/platform/upload/video/frame'},
 dy1:{brand:'dy',name:'Douyin',role:'The event information',home:'https://creator.douyin.com/',upload:'https://creator.douyin.com/creator-micro/content/upload'},
 dy2:{brand:'dy',name:'Douyin 2',role:'AI Video Presentation',home:'https://creator.douyin.com/',upload:'https://creator.douyin.com/creator-micro/content/upload'},
 red:{brand:'red',name:'RedNote',role:'AI Teaching',home:'https://creator.xiaohongshu.com/',upload:'https://creator.xiaohongshu.com/publish/publish'},
 skillpay:{brand:'skillpay',name:'SkillPay',role:'Pay the treasure · Skills sales',home:'https://skillpay.alipay.com/creator/orders',upload:'https://skillpay.alipay.com/creator/products'},
 fish:{brand:'fish',name:'The free fish',role:'Billing and delivery',home:'https://www.goofish.com/',upload:'https://www.goofish.com/publish'}
}
export const kinds=['content','order','lesson','tech','study'] as const
export type Kind=typeof kinds[number]
export const kindNames:Record<Kind,string>={content:'Distribution',order:'Billing Management',lesson:'AI Teaching',tech:'Technical projects',study:'Investment research'}
export const nouns:Record<Kind,string>={content:'Stories',order:'Orders',lesson:'Teaching and learning projects',tech:'Technical projects',study:'Research'}
export const cats:Record<Kind,string[]>={
 content:['The Electric Man','LOL Trends','Race Review','AI Active effects','Video Tutor','Case of billing','Other'],
 order:['Video Cut','CAD Cartography','Teaching and guidance','Active production','Skill Sales','Other services'],lesson:['One-on-one','Courses','Physical coaching','Information kit','Other teaching'],
 tech:['API Transit stations','Automation tools','Script Development','Subscription services','Other items'],
 study:['Gold Quantification','Stock studies','Other studies']
}
export const steps:Record<Kind,string[]>={
 content:['Draft','Scheduled','Published'],order:['Communication','Production','To be accepted','Done','Canceled'],lesson:['Consultation','Reservations made','Teaching','Done','Canceled'],
 tech:['Research','Under development','Online','Archived'],study:['To be verified','Echoing','Tracking','Archived']
}
export function dateStr(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function at(d:string,n=0){const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+n);return dateStr(t)}
export function stamp(ms:number){return new Date(ms).toLocaleString('en-US',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
export const money=(n:number)=>'¥'+n.toLocaleString('en-US',{maximumFractionDigits:2})
export const num=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:2})
export const pct=(n:number)=>(n>0?'+':'')+(n*100).toFixed(2)+'%'
export const uid=()=>crypto.randomUUID()
const date=z.string().regex(/^(\d{4}-\d\d-\d\d)?$/).refine(x=>!x||at(x)===x)
const num0=z.number().min(0).max(1e12)
const str=z.string().max(100000)
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const chan=z.enum(ids)
const media=z.array(z.string().max(1000)).max(200)
const targetSchema=z.object({account:chan.refine(k=>k!=='skillpay'),state:z.enum(['Draft','Scheduled','Published']),publishedAt:z.number().min(0).max(8640000000000000).optional(),title:str.nullable(),body:str.nullable(),files:media.nullable(),date:date.nullable(),link:str})
export type Target=z.infer<typeof targetSchema>
const transaction=z.object({id,date,amount:z.number().min(-1e12).max(1e12),note:str,cost:z.boolean().optional()}).refine(x=>!!x.date&&x.amount!==0&&(x.cost===undefined||x.cost===(x.amount<0)))
const series=z.array(z.tuple([date,z.number().positive().max(1e12)])).max(25000)
const study=z.object({symbol:str,source:str,prices:series,short:z.number().int().min(1).max(500),long:z.number().int().min(2).max(2000),bps:z.number().min(0).max(1000),initial:z.number().positive().max(1e12)})
const itemSchema=z.object({
 id,kind:z.enum(kinds),title:str,body:str,cat:str,state:str,due:date,account:chan.nullable(),client:str,
 price:num0,payments:z.array(transaction),files:media,targets:z.array(targetSchema).max(6),
 created:z.number(),updated:z.number(),related:str,ref:str,url:str,study:study.optional()
}).refine(r=>(r.kind!=='study'||(r.study&&r.study.short<r.study.long&&r.study.prices.every(([d],i)=>!!d&&(!i||d>r.study!.prices[i-1][0]))))&&(r.kind!=='content'||r.targets.length>0)&&steps[r.kind].includes(r.state)&&new Set(r.targets.map(t=>t.account)).size===r.targets.length&&r.title.trim().length>0)
export type Item=z.infer<typeof itemSchema>
export type Study=z.infer<typeof study>
const shotSchema=z.object({
 id,account:chan,time:z.number().min(0).max(8640000000000000),day:date.optional(),scheduled:z.boolean().optional(),source:z.enum(['Dashboard','Reports','Recorded']),period:str,note:str,area:z.enum(areas).optional(),
 metrics:z.array(z.object({key:str,raw:str,label:str,period:z.string().max(50).optional()})).max(120),
 rows:z.array(z.record(z.string().max(50),z.string().max(500))).max(3000)
})
export type Shot=z.infer<typeof shotSchema>
const ownerSchema=z.object({name:z.string().max(48),handle:z.string().max(40),seen:z.number().min(0).max(8640000000000000)})
export type Profile=z.infer<typeof ownerSchema>
// Cash is stored in integer fen. A source observation may stay pending with no real date or amount.
const lineSchema=z.object({
 id,account:chan.nullable(),itemId:z.string().max(80),date,cents:z.number().int().min(-1e14).max(1e14),
 status:z.enum(['posted','review','ignored']),source:z.enum(['Dashboard','Reports','Notes']),method:z.enum(['auto','manual','confirmed']),
 title:z.string().max(240),category:z.string().max(50),memo:z.string().max(500),serial:z.string().max(120),order:z.string().max(240),
 key:z.string().max(1400),reason:z.string().max(300),evidence:z.string().max(1200),shotId:z.string().max(80),created:z.number(),updated:z.number()
}).refine(x=>x.status!=='posted'||!!(x.date&&x.cents&&x.title.trim()))
export type BookLine=z.infer<typeof lineSchema>
const directionSchema=z.object({focus:z.string().trim().min(1).max(48),audience:z.string().trim().max(84),series:z.string().trim().max(120)})
export type Direction=z.infer<typeof directionSchema>
const concept=z.object({title:z.string().trim().min(1).max(160),hook:z.string().max(500),plan:z.string().max(3000),materials:z.string().max(900)})
export type Concept=z.infer<typeof concept>
const instant=z.number().int().min(0).max(8640000000000000)
// A period is an explicit editorial decision, independent from the long-term account profile.
export const angles=['Free Choice','Game Recipe','The story of the person','Hot alert','The actual lesson','Visual Short Film','Product cases'] as const
const briefSchema=z.object({
 id,account:chan,name:z.string().trim().min(1).max(64),start:date.refine(Boolean),end:date,
 intent:z.string().trim().max(480),audience:z.string().trim().max(84),form:z.string().trim().max(90),
 angle:z.enum(angles),requireAll:z.boolean().optional(),include:z.string().trim().max(240),exclude:z.string().trim().max(160),
 sources:z.array(z.enum(hotPlatforms)).min(1).max(4).refine(x=>new Set(x).size===x.length)
})
const campaignSchema=briefSchema.extend({jobs:z.array(id).max(2000).optional(),state:z.enum(['current','plan','past']),created:instant,updated:instant})
 .refine(p=>!p.end||p.start<=p.end)
export type Campaign=z.infer<typeof campaignSchema>
export type Brief=z.infer<typeof briefSchema>
const decision=concept.extend({time:instant,project:briefSchema.optional(),due:date,reason:z.string().max(700),focus:z.string().max(48),withdrawn:instant.optional(),itemId:id.optional(),jobId:id.optional()})
const ideaSchema=concept.extend({
 id,account:chan,projectId:id.optional(),stage:z.enum(['idea','candidate','confirmed','archived']),
 source:z.string().max(220),url:z.string().max(2048).refine(v=>!v||/^https:\/\/[^/\s]+/i.test(v)),
 created:instant,updated:instant,history:z.array(decision).max(200)
}).refine(v=>v.history.every((s,i)=>s.withdrawn!==undefined||(i===v.history.length-1&&v.stage==='confirmed'))
 &&(v.stage!=='confirmed'||v.history.length>0&&v.history.at(-1)?.withdrawn===undefined&&(['title','hook','materials','plan'] as const).every(k=>v[k]===v.history.at(-1)?.[k])))
export type Idea=z.infer<typeof ideaSchema>
const stateSchema=z.object({version:z.literal(1),campaigns:z.array(campaignSchema).max(4000).optional(),directions:z.partialRecord(chan,directionSchema).optional(),ideas:z.array(ideaSchema).max(15000).optional(),book:z.array(lineSchema).optional(),profiles:z.partialRecord(chan,ownerSchema).optional(),items:z.array(itemSchema),shots:z.array(shotSchema),names:z.partialRecord(chan,z.string().max(50)),reduced:z.boolean(),nickname:z.string().max(20)})
 .refine(s=>(!s.ideas||new Set(s.ideas.map(i=>i.id)).size===s.ideas.length)&&new Set(s.items.map(i=>i.id)).size===s.items.length&&(!s.book||new Set(s.book.map(x=>x.id)).size===s.book.length)&&new Set(s.shots.map(i=>i.id)).size===s.shots.length)
 .refine(db=>{
  const all=db.campaigns||[],owners=new Map(all.map(x=>[x.id,x.account])),active=all.filter(x=>x.state==='current')
  const jobs=all.flatMap(p=>p.jobs||[])
  return new Set(jobs).size===jobs.length&&owners.size===all.length&&new Set(active.map(x=>x.account)).size===active.length&&
   (db.ideas||[]).every(i=>(!i.projectId||owners.get(i.projectId)===i.account)&&
    i.history.every(h=>!h.project||h.project.account===i.account&&owners.get(h.project.id)===i.account&&(!h.project.end||h.project.start<=h.project.end))&&
    (i.stage!=='confirmed'||i.history.at(-1)?.project?.id===i.projectId))
 })
export type Store=z.infer<typeof stateSchema>
export function parseStore(raw:string){return stateSchema.parse(JSON.parse(raw))}
export function empty():Store{return {version:1,items:[],shots:[],names:{},nickname:'',reduced:false}}
export function target(account:ID):Target{if(account==='skillpay')throw Error('Please SkillPay The creators’ backstage management of the goods. ');return {account,state:'Draft',title:null,body:null,date:null,files:null,link:''}}
export function fresh(kind:Kind,due=''):Item{
 return {id:uid(),kind,title:'',cat:cats[kind][0],body:'',due,state:steps[kind][0],account:kind==='order'?'fish':kind==='lesson'?'red':null,client:'',price:0,payments:[],created:Date.now(),updated:Date.now(),related:'',ref:'',url:'',files:[],targets:kind==='content'?['bl1' as ID,'dy1' as ID].map(target):[],
 ...(kind==='study'?{study:{symbol:'',source:'',prices:[],short:5,long:20,bps:3,initial:10000}}:{})}
}
export function channel(r:Item,t:Target){return {title:t.title??r.title,body:t.body??r.body,date:t.date??r.due,files:t.files??r.files}}
export function normalize(r:Item){
 const saved={...r,title:r.title.trim(),updated:Date.now(),price:Math.round(r.price*100)/100,payments:r.payments.map(t=>({...t,amount:Math.round(t.amount*100)/100}))}
 if(r.kind==='content'){
  if(!r.targets.length)throw Error('Please select at least one account to publish. ')
  if(r.targets.some(t=>!channel(saved,t).title.trim()))throw Error('Platform title cannot be empty, you can resume connection by clicking. ')
  saved.state=r.targets.every(t=>t.state==='Published')?'Published':r.targets.some(t=>t.state!=='Draft')?'Scheduled':'Draft'
  saved.targets=r.targets.map(t=>t.state==='Published'?{...t,...channel(saved,t)}:t)
 }
 if(!saved.title)throw Error('Please fill out the name. ')
 if(saved.payments.some(p=>!p.date||!p.amount))throw Error('Please complete the date and amount of each receipt and expenditure. ')
 if((r.url&&!/^https:\/\/[^/\s]+/i.test(r.url))||r.targets.some(t=>t.link&&!/^https:\/\/[^/\s]+/i.test(t.link)))throw Error('Link needs to be https:// Start. ')
 if(r.study&&(!(r.study.short<r.study.long)||!r.study.initial))throw Error('Please check the initial funding and cycle, with short cycles smaller than long cycles. ')
 const result=itemSchema.safeParse(saved)
 if(!result.success)throw Error('Data error. Check date, number or length of text. ')
 return result.data
}
export const ended=(r:Item)=>['Published','Done','Canceled','Archived'].includes(r.state)
export const posted=(book:BookLine[]=[])=>book.filter(l=>l.status==='posted')
export function linked(r:Item,book:BookLine[]=[]){
 return book.filter(l=>l.status==='posted'&&(l.itemId===r.id||!l.itemId&&l.method==='auto'&&r.kind==='order'&&!!r.ref&&l.account===r.account&&l.order===r.ref))
}
export function totals(items:Item[],book:BookLine[]=[],from='',to='9999-12-31'){
 let inflow=0,outflow=0,lines=0
 function add(date:string,fen:number){
  if(!date||date<from||date>to)return
  lines++;if(fen>0)inflow+=fen;else outflow-=fen
 }
 for(const i of items)for(const p of i.payments)add(p.date,Math.round(p.amount*100))
 for(const l of book)if(l.status==='posted')add(l.date,l.cents)
 return {received:inflow/100,cost:outflow/100,net:(inflow-outflow)/100,lines}
}
export const income=(r:Item,book?:BookLine[])=>totals([r],linked(r,book)).received
export const balance=(r:Item,book?:BookLine[])=>r.state==='Canceled'?0:Math.max(0,Math.round((r.price-income(r,book))*100)/100)
export const spent=(r:Item,book?:BookLine[])=>totals([r],linked(r,book)).cost
export function overview(items:Item[],month=dateStr().slice(0,7),book:BookLine[]=[]){
 const {received,cost}=totals(items,book,month+'-01',month+'-31')
 return {received,cost,owed:Math.round(items.reduce((n,i)=>n+balance(i,book),0)*100)/100,pending:items.reduce((n,i)=>n+i.targets.filter(t=>t.state!=='Published').length,0),
 active:items.filter(i=>!ended(i)).length}
}
export function events(items:Item[]){
 return items.flatMap(r=>r.kind==='content'?r.targets.map(t=>({r,account:t.account as ID|null,date:channel(r,t).date,done:t.state==='Published',title:channel(r,t).title})):
 [{r,account:r.account,date:r.due,done:ended(r),title:r.title}]).filter(x=>x.date&&x.r.state!=='Canceled').sort((a,b)=>a.date.localeCompare(b.date))
}
export function fromRow(row:Row,account:ID,related=''){
 const sale=account==='fish'||account==='skillpay'
 const r=fresh(sale?'order':'content')
 r.title=row.Title||row.ID||'';r.account=account;r.related=related
 if(sale){
  r.ref=row.ID||'';r.price=Math.max(0,numberOf(row.OrderAmount||row.Sales||row.Received||'')||0)
  r.state=/Close|Cancel|^(?:Refunds|Refunds were successful|Full refund)$/.test(row.Status)?'Canceled':/Refunds|After sale/.test(row.Status)?'Communication':/Done|Success|Received|Paid/.test(row.Status)?'Done':'Communication'
  r.body=[row.Status,row.Date].filter(Boolean).join(' · ');r.cat=account==='skillpay'?'Skill Sales':'Other services'
  if(account==='skillpay'){r.body+='\nSkillPay Orders · Please reconcile net receipts and refunds in the accounts, and no further registration of the recorded amounts is required. ';if(!r.title)r.title='SkillPay Orders'}
 }else{r.targets=[target(account)]}
 return r
}
// A visible publication time (to the minute or finer) plus a full title can
// identify a work across snapshots when the creator site omits a stable ID.
export function workKey(s:Shot,r:Row){
 if(r.Reference||r.ID||s.account==='fish'||s.source!=='Dashboard'||s.area!=='works'||!r.Title||r.Title.length>=150||!r.Date||!/\d{1,2}:\d{2}/.test(r.Date))return ''
 return JSON.stringify([r.Title,r.Date])
}
export function allRows(shots:Shot[],aid:ID){
 const seen=new Set<string>(),rows:Row[]=[]
 for(const s of shots.filter(s=>s.account===aid).sort((a,b)=>b.time-a.time)){
  const next=new Set<string>()
  for(const r of s.rows){
   const k=workKey(s,r)
   if(!k||!seen.has(k))rows.push(r)
   if(k)next.add(k)
  }
  for(const k of next)seen.add(k)
 }
 if(aid==='skillpay'){
  const seenIds=new Set<string>()
  return uniqueRows(rows.filter(row=>{if(!row.ID||row.Reference)return true;if(seenIds.has(row.ID))return false;seenIds.add(row.ID);return true}))
 }
 return uniqueRows(rows)
}
export function shotDay(s:Shot){return s.day||dateStr(new Date(s.time))}
export function sameSnapshot(a:Shot,b:Shot){
 return a.account===b.account&&a.period===b.period&&a.source===b.source&&shotDay(a)===shotDay(b)&&JSON.stringify(a.metrics)===JSON.stringify(b.metrics)&&JSON.stringify(a.rows)===JSON.stringify(b.rows)
}
export function asPrice(s:string){return Number(s.replace(/[,¥￥\s]/g,''))}
export function pricesFrom(lines:string[][]){
 const header=lines.findIndex(row=>row.some(x=>/^(Date|Time|Transaction day|Date of transaction|date|time|timestamp)$/i.test(x))&&row.some(x=>/^(Disc|Collection of bid|Prices|close|price|Latest prices|adj close)$/i.test(x)))
 const di=header<0?0:lines[header].findIndex(x=>/^(Date|Time|Transaction day|Date of transaction|date|time|timestamp)$/i.test(x))
 const pi=header<0?1:lines[header].findIndex(x=>/^(Disc|Collection of bid|Prices|close|price|Latest prices|adj close)$/i.test(x))
 const map=new Map<string,number>()
 for(const row of lines.slice(header+1)){
   const m=row[di]?.match(/^(\d{4})[-./year]?(\d{1,2})[-./month]?(\d{1,2})(?: day|\s|T|$)/)
   const price=asPrice(row[pi]||'')
   if(!m||!Number.isFinite(price)||price<=0)continue
   const d=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')
   if(at(d)===d)map.set(d,price)
 }
 return [...map.entries()].sort(([a],[b])=>a.localeCompare(b))
}
export function backtest(s:Study){
 if(s.prices.length<s.long+2||s.short>=s.long||s.short<=0||s.initial<=0||!Number.isInteger(s.short)||!Number.isInteger(s.long)||s.bps<0||s.bps>1000)return null
 let holding=false,signal=false,nav=s.initial,peak=s.initial,drawdown=0,trades=0,sum=0,fast=0
 const curve:number[]=[],bench:number[]=[]
 const tape:{d:string,price:number,side:string}[]=[]
 for(let i=0;i<s.prices.length;i++){
  const [d,price]=s.prices[i]
  if(holding)nav*=price/s.prices[i-1][1]
  if(i===s.prices.length-1)signal=false
  if(signal!==holding){holding=signal;nav*=1-s.bps/10000;trades++;tape.push({d,price,side:holding?'Buy':'Sell'})}
  sum+=price-(s.prices[i-s.long]?.[1]||0)
  fast+=price-(s.prices[i-s.short]?.[1]||0)
  signal=i>=s.long-1&&fast/s.short>sum/s.long
  peak=Math.max(nav,peak);drawdown=Math.min(drawdown,nav/peak-1)
  curve.push(nav);bench.push(s.initial*price/s.prices[0][1])
 }
 return {curve,bench,drawdown,trades,tape,nav,ret:nav/s.initial-1,base:bench.at(-1)!/s.initial-1}
}
