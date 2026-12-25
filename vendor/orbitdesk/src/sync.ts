import {validHandle,validName,type Owner} from './identity'
import {filterPay,payFields,productFields} from './skillpay'
import {areas,areasCN,type Area} from './routes'
import {type Shot,type ID,type Store,sameSnapshot,uid,accounts,stamp,dateStr,shotDay,workKey} from './model'
import {numberOf,type Capture,terms,approx,isRate,isMoney,isDuration} from './metrics'
export type Signal={account:ID,state:string,area:Area|'',time:number,metrics:number,rows:number,batch:boolean}
export type Signals=Partial<Record<ID,Signal>>
export const needsAttention=(s?:Signal)=>!!s&&['identity','blocked','challenge','error','failed','expired','missing','partial'].includes(s.state)
export const running=(s?:Signal)=>!!s&&['loading','checking','following','saving','paging'].includes(s.state)
export const success=(s?:Signal)=>s?.state==='saved'||s?.state==='same'||(s?.state==='appOnly'||s?.state==='redAccess')&&!!(s.metrics||s.rows)
export function describe(s?:Signal){
 if(!s)return 'AutoSync after login'
 const states:Record<string,string>={
  redAccess:'The Red Book ”Account Overview” is open',appOnly:'The order is for free fish App View, personal page indicators are still synchronized',identity:'Current account number is not in line with last identified. It has been suspended. Please check the login number',loading:'Waiting for official page',login:'Waiting for sweep login',expired:'The platform requires login for updates, and the records kept are still accessible',challenge:'Please complete the authentication in the official window',blocked:'Platform access restricted. Please view it using the default browser',
  checking:'Checking page numbers',paging:'Recognized '+s.rows+' Script, reading next page',following:s.account==='skillpay'?'Checking receipt and commodity pages':s.account==='fish'?'Searching for sales orders':'Checking data and pages',saving:'Saving to Host',paused:'AutoSync paused',
  outside:'Current page is not synchronised',publishing:'Is being released, skipping',off:'Cleared Login',error:'Unable to save. Check your memory',failed:'Page Load Failed, Please try again',
  partial:'Part of page was not read successfully, previous indicators and details retained',empty:'Platform display is not available',missing:s.account==='skillpay'?'Open collection orders or commodity management pages and wait for page loading':s.account==='fish'?'Open ”I sold” and save it automatically when data are available':'Open the data centre and save it automatically when data are available',
  saved:'Saved Automatically',same:'The data is up to date'
 }
 return states[s.state]||'Waiting for sync'
}
export function signalInfo(s:Signal){
 return [describe(s),success(s)&&s.metrics>0?s.metrics+' Indicators':'',success(s)&&s.rows>0?s.rows+' Detail':'',running(s)?'':stamp(s.time)].filter(Boolean).join(' · ')
}
export function connected(db:Store,signals:Signals,known:ID[]=[]){
 const recorded=db.shots.filter(s=>s.source==='Dashboard').map(s=>s.account)
 const prior=known.filter(k=>Object.hasOwn(accounts,k)&&(!signals[k]||['saved','same','empty','missing','failed','partial','appOnly','redAccess'].includes(signals[k]?.state||'')))
 return [...new Set([...recorded,...prior])].filter(k=>signals[k]?.state!=='off')
}
export const intervals=[0,15,30,60,120,240]
export function minutes(value:string|null){return value!==null&&intervals.includes(+value)?+value:60}
export function automaticKeys(db:Store,signals:Signals,known?:ID[]){
 return connected(db,signals,known).filter(id=>!['off','expired','challenge','blocked','paused','login','identity','publishing','error'].includes(signals[id]?.state||'')&&!running(signals[id]))
}
export function automaticShot(account:ID,area:Area,raw:string,time=Date.now()):Shot{
 if(!Object.hasOwn(accounts,account)||!areas.includes(area)||(account==='fish')!==['seller','sold'].includes(area)||(account==='skillpay')!==['payments','products'].includes(area))throw Error('Could not confirm account number of data page, not saved. ')
 const c=JSON.parse(raw) as Capture
 if(!c.ready||typeof c.period!=='string'||c.period.length>50||!Array.isArray(c.metrics)||!Array.isArray(c.rows)||!(c.rows.length||c.metrics.length)||c.rows.length>500||c.metrics.length>120)throw Error('No indicators found. ')
 if(account==='skillpay'){
  const fields=area==='payments'?payFields:productFields
  if(c.metrics.some(m=>!fields.includes(m.key)||m.period!==undefined)||!['','Today','Last 7days','Last 30days','All time','Current Page'].includes(c.period)||
     (area==='products'&&c.rows.length))throw Error('SkillPay Data pages do not match indicators. ')
  const only=filterPay(c)
  if(!only.ready||only.metrics.length!==c.metrics.length||only.rows.length!==c.rows.length)throw Error('No readable SkillPay Indicators. ')
  c.rows=only.rows
 }
 const keys=new Set<string>()
 for(const m of c.metrics){
  if(!Object.hasOwn(terms,m.key)||typeof m.raw!=='string'||typeof m.label!=='string'||m.label.length>45||m.period!==undefined&&(typeof m.period!=='string'||m.period.length>50)||numberOf(m.raw)===null||keys.has(m.key))throw Error('Incomplete or duplicated indicators not automatically saved. ')
  keys.add(m.key)
 }
 for(const row of c.rows){
  if(!row||!Object.keys(row).length||!Object.entries(row).every(([k,v])=>(Object.hasOwn(terms,k)||['Title','ID','Status','Date','OrderAmount','Reference','SettlementDate','Currency','Direction','ReviewNote'].includes(k))&&typeof v==='string'&&v.length<=240))throw Error('Pages with unrecognised columns, not automatically saved. ')
 }
 return {id:uid(),time,day:dateStr(new Date(time)),account,source:'Dashboard',metrics:c.metrics,rows:c.rows,period:c.period,area,note:areasCN[area]+' · AutoSync'}
}
// A scheduled observation is the most recent daily reading of its own page and period.
// Existing/manual records are immutable. Keep previous readings if a metric or work disappeared.
export function withReading(cur:Store,shot:Shot):Store{
 if(!shot.scheduled)return {...cur,shots:[shot,...cur.shots]}
 const fields=new Set(shot.metrics.map(m=>[m.key,m.period,m.label].join('|')))
 function retainSpike(s:Shot){
  return s.metrics.some(m=>{
   const raw=shot.metrics.find(next=>next.key===m.key&&next.label===m.label&&next.period===m.period)?.raw
   if(!raw||m.key==='Net followers'||approx(m.raw)||approx(raw)||isRate(m.key)||isDuration(m.key)||isMoney(m.key))return false
   const prev=numberOf(m.raw),v=numberOf(raw)
   return prev!==null&&v!==null&&prev>=100&&(v<=prev*.4||v>=prev*3)
  })
 }
 const refs=new Set(shot.rows.map(r=>r.Reference||r.ID||workKey(shot,r)).filter(Boolean))
 return {...cur,shots:[shot,...cur.shots.filter(s=>!(s.scheduled&&s.account===shot.account&&s.area===shot.area&&s.source===shot.source&&
  s.period===shot.period&&shotDay(s)===shotDay(shot)&&s.time<=shot.time&&
  s.metrics.every(m=>fields.has([m.key,m.period,m.label].join('|')))&&!retainSpike(s)&&
  (s.rows.every(r=>refs.has(r.Reference||r.ID||workKey(s,r)))&&s.rows.length<=refs.size||JSON.stringify(s.rows)===JSON.stringify(shot.rows))))]}
}
function canonical(s:Shot){
 const metrics=s.metrics.map(({key,raw,label,period})=>({key,raw,label,period})).sort((a,b)=>a.key.localeCompare(b.key))
 const rows=s.rows.map(row=>Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b)))).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))
 return {...s,metrics,rows}
}
export function alreadyLatest(db:Store,shot:Shot){
 const prev=db.shots.find(s=>s.account===shot.account&&s.source==='Dashboard'&&s.period===shot.period&&(s.area===shot.area||!s.area&&!s.note.includes('Include manual changes')))
 return !!prev&&sameSnapshot(canonical(prev),canonical(shot))
}
export function metricPeriod(s:Shot,key:string){
 return s.metrics.find(m=>m.key===key)?.period||s.period||'Not specified'
}
export function latestSections(shots:Shot[]){
 const found=new Set<string>()
 const panels:Shot[]=[]
 for(const s of shots){
  if(!s.metrics.length)continue
  const key=s.area||'other'
  if(found.has(key))continue
  if(!s.area&&s.source==='Dashboard'&&shots.some(x=>x.area&&x.metrics.length)&&s.time<shots.find(x=>x.area&&x.metrics.length)!.time)continue
  found.add(key);panels.push(s)
 }
 const order=['payments','products','home','data','seller','sold','works']
 return panels.sort((a,b)=>order.indexOf(a.area||'')-order.indexOf(b.area||''))
}
export function splitPeriods(s:Shot){
 const parts=new Map<string,Shot['metrics']>()
 for(const m of s.metrics){
  const key=m.period||s.period||'Not specified'
  if(!parts.has(key))parts.set(key,[])
  parts.get(key)!.push(m)
 }
 return [...parts]
}
export function checkOwner(db:Store,account:ID,raw?:Owner){
 const old=db.profiles?.[account]
 if(!raw||!['bl1','bl2','dy1','dy2','red','fish'].includes(account))return {profile:old,conflict:false}
 const name=validName(typeof raw.name==='string'?raw.name:''),handle=validHandle(typeof raw.handle==='string'?raw.handle:'')
 if(!name&&!handle)return {profile:old,conflict:false}
 const profile={name,handle,seen:Date.now()}
 const conflict=!!old&&(handle&&old.handle?handle!==old.handle:!!(name&&old.name&&name!==old.name))
 const duplicate=!!handle&&Object.entries(db.profiles||{}).some(([other,p])=>other!==account&&accounts[other as ID]?.brand===accounts[account].brand&&p?.handle===handle)
 if(conflict||duplicate)return {profile,conflict:true,duplicate}
 return {profile:{name:name||old?.name||'',handle:handle||old?.handle||'',seen:Date.now()},conflict:false}
}
export function ownerLabel(a:ID,profile?:Owner){
 return profile?[profile.name,profile.handle&&(a.startsWith('bl')?'UID ':a==='red'?'The RedNote ':'Queue ')+profile.handle].filter(Boolean).join(' · '):''
}

