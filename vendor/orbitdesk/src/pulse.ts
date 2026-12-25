import {useEffect,useMemo,useRef,useState} from 'react'
import {at,brands,dateStr,accounts,hotPlatforms as platforms,stamp,type HotBrand as Brand,type ID,type Store} from './model'
import {onEvent,rpc,type Boot} from './bridge'
import {buildArchive,anomalies,accountIssues,ledgerSummary,fanWindow,cash,type Issue,type Archive} from './insights'
import {automaticKeys,minutes,type Signals} from './sync'
import {workspacePicks} from './discovery'
import {restoreBoards,restorePreferences,nextBoard,expiredBoard,radarDelay,type Preferences,type BoardEvent,type Boards} from './topics'

const read=(k:string)=>{try{return localStorage.getItem(k)}catch{return null}}
function stored(key:string,value:string){try{localStorage.setItem(key,value);return true}catch{return false}}
const boardKey='orbit.boards.1'
const seenKey='orbit.notified.1'
const interestKey='orbit.interests.1'
const ignoreKey='orbit.dismissed.1'
const syncKey='orbit.interval'
const hotKey='orbit.radar'
const noticesKey='orbit.alerts'
function remember(key:string):string[]{
 try{const data=JSON.parse(read(key)||'[]');return Array.isArray(data)?data.filter(x=>typeof x==='string').slice(-180):[]}catch{return []}
}
function append(key:string,values:string[]){
 const next=[...new Set([...remember(key),...values])].slice(-180)
 stored(key,JSON.stringify(next));return next
}
export function dailySummary(index:Archive,db:Store,day:string){
 const metrics=index.tracks.flatMap(t=>{
  const p=t.points.get(day)
  if(!p)return []
  return [{account:t.account,source:p.shot.source,area:p.shot.area,period:p.span,label:t.label,key:t.key,raw:p.raw,exact:p.exact,observed:p.time}]
 })
 return {day,version:1,metrics,cash:cash(db.items,day,day,db.book)}
}
type Args={db:Store,boot:Boot,signals:Signals,now:Date,tick:(d:Date)=>void,checking:ID|null,startBatch:(ids:ID[],automatic?:boolean)=>boolean,
 status:string,notify:(msg:string,err?:boolean)=>void,openAlerts:()=>void,hasModal:boolean,inlineIssues?:boolean}
const fmt=(t:number)=>new Date(t).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false})
export function usePulse(args:Args){
 const {db,boot,now,signals,tick,notify,checking,status}=args
 const today=dateStr(now)
 const index=useMemo(()=>buildArchive(db.shots),[db.shots])
 const cashflow=useMemo(()=>ledgerSummary(db.items,today,db.book),[db.items,today,db.book])
 const fans=useMemo(()=>fanWindow(index,today),[index,today])
 const warnings=useMemo(()=>anomalies(index,today),[index,today])
 const [period,setPeriod]=useState(()=>minutes(read(syncKey)))
 const [radar,setRadar]=useState(()=>read(hotKey)!=='off')
 const [desktop,setDesktop]=useState(()=>read(noticesKey)!=='off')
 const [online,net]=useState(navigator.onLine)
 const [next,setNext]=useState(()=>Date.now()+period*60000)
 const [boards,setBoards]=useState<Boards>(()=>restoreBoards(read(boardKey)))
 const [prefs,setPrefs]=useState(()=>restorePreferences(read(interestKey)))
 const [loading,fetching]=useState(false)
 const [missed,setMissed]=useState<Partial<Record<Brand,number>>>({})
 const [archFailure,setArchFailure]=useState(false)
 const [dismissed,ignore]=useState<string[]>(()=>remember(ignoreKey))
 const [discovered,updatePicks]=useState<string[]>([])
 const lock=useRef(false),live=useRef(boards),guesses=useRef(0)
 const due=useRef(Math.min(Date.now()+radarDelay,...platforms.map(b=>(boards[b]?.time||0)+radarDelay)))
 const [nextHot,dueChanged]=useState(due.current)
 const picks=useMemo(()=>workspacePicks(db,boards,prefs,now.getTime()),[boards,prefs,now,db.campaigns])
 const newPicks=useMemo(()=>{const current=new Set(picks.map(p=>p.signature));return discovered.filter(k=>current.has(k))},[discovered,picks])
 const accountProblems=useMemo(()=>accountIssues(signals),[signals])
 const issues:Issue[]=[...accountProblems,...warnings]
 if(status==='Save Failed'||archFailure)issues.unshift({key:'storage|'+today,title:status==='Save Failed'?'Failed to save host':'Daily summary not written',
  detail:'Please check your space and archive and read the records again. ',time:now.getTime(),action:'storage'})
 if(!online)issues.unshift({key:'offline|'+today,title:'Current Offline',detail:'Checks the due updates continue after networking, and local data can still be viewed. ',time:now.getTime(),action:'network'})
 if(radar&&online)for(const b of platforms){
  const board=boards[b],miss=missed[b]
  if(!miss&&(!board||!expiredBoard(board,now.getTime())))continue
  issues.push({key:'radar|'+b+'|'+today,title:brands[b]+(miss?'Hot read failed':'Hotspots Expired'),
    time:miss||board?.time||0,action:'hot',detail:board?'Last Read From '+stamp(board.time)+', Keep for the look. ':'Not yet obtained, you can try again later. '})
 }
 const unread=issues.filter(x=>!dismissed.includes(x.key))
 const eligible=automaticKeys(db,signals,boot.known)
 const scheduleText=!online?'Offline, waiting for the connection':checking?'Updating '+(db.names[checking]||accounts[checking].name):!period?'TimeSync Closed':
   eligible.length?'Next Sync '+fmt(next)+' · '+eligible.length+' Account':'Waiting for syncable accounts'
 const params=useRef(args)
 params.current=args
 function savePref(key:string,value:string){if(!stored(key,value))notify('This setting is effective. Cannot write local preferences. ',true)}
 function changePeriod(n:number){setPeriod(n);setNext(Date.now()+n*60000);savePref(syncKey,String(n))}
 function changeRadar(value:boolean){
  setRadar(value);savePref(hotKey,value?'on':'off')
  if(value)due.current=0
  else updatePicks([])
 }
 function changeDesktop(value:boolean){setDesktop(value);savePref(noticesKey,value?'on':'off')}
 function changePrefs(value:Preferences){setPrefs(value);savePref(interestKey,JSON.stringify(value))}
 function dismiss(keys:string[]){ignore(append(ignoreKey,keys))}
 function clearNew(){updatePicks([])}
 function scheduleAfterBatch(){setNext(Date.now()+period*60000)}
 function announce(kind:'trend'|'issue'){
  if(desktop)void rpc('notify',{kind}).catch(()=>{})
 }
 async function refreshRadar(manual=false){
  if(lock.current||!navigator.onLine){if(manual)notify(lock.current?'Reading hotspots':'We’re offline. We can still see the hot spots');return}
  lock.current=true;fetching(true);guesses.current=0
  const began=Date.now(),before=live.current
  try{
   await rpc('radar')
   const success=guesses.current
   const failed=platforms.filter(b=>live.current[b]===before[b])
   setMissed(Object.fromEntries(failed.map(b=>[b,Date.now()])))
   const current=workspacePicks(params.current.db,live.current,prefs,Date.now()).filter(x=>x.board.time>=began-1000)
   const known=new Set(remember(seenKey))
   const fresh=current.filter(x=>!known.has(x.signature))
   append(seenKey,current.map(p=>p.signature))
   if(fresh.length){
    updatePicks(old=>[...new Set([...old,...fresh.map(x=>x.signature)])].filter(k=>current.some(x=>x.signature===k)))
    if(!params.current.hasModal)notify('Found '+fresh.length+' A related hotspot · '+fresh[0].name+'“'+fresh[0].topic.title.slice(0,26)+'”')
    announce('trend')
   }else if(manual)notify(success?'Updated '+success+' A hot spot source':'Hotspots are not available for the time being. Last record is kept',!success)
  }catch(e){
   if(manual)notify(e instanceof Error?e.message:'Hot read failed',true)
   if(!manual)setMissed(Object.fromEntries(platforms.map(b=>[b,Date.now()])))
  }finally{
   lock.current=false;fetching(false)
   due.current=Date.now()+(guesses.current?radarDelay:10*60000)
   dueChanged(due.current)
  }
 }
 useEffect(()=>{
  const wake=()=>{net(navigator.onLine);tick(new Date())}
  const back=()=>{due.current=0;wake()}
  const stop=onEvent((event,data)=>{
   if(event==='pulse')wake()
   if(event==='openAlerts'&&!params.current.hasModal)params.current.openAlerts()
   if(event==='board'){
    const e=data as BoardEvent
    if(!e||!platforms.includes(e.brand)||!Number.isFinite(e.time))return
    const b=nextBoard(e,live.current[e.brand])
    if(!b)return
    guesses.current++
    const next={...live.current,[e.brand]:b}
    live.current=next;setBoards(next)
    if(!stored(boardKey,JSON.stringify(next)))notify('Hotspot loaded, local cache write failed. ',true)
   }
  })
  window.addEventListener('focus',wake);window.addEventListener('online',back);window.addEventListener('offline',wake)
  return ()=>{stop();window.removeEventListener('focus',wake);window.removeEventListener('online',back);window.removeEventListener('offline',wake)}
 },[])
 const [ready,begin]=useState(false)
 useEffect(()=>{
  const localOnly=sessionStorage.getItem('localReload')==='yes'
  if(localOnly){due.current=Date.now()+radarDelay;dueChanged(due.current)}
  const id=setTimeout(()=>begin(true),2200)
  return()=>clearTimeout(id)
 },[])
 const autoBusy=useRef(false)
 useEffect(()=>{
  const clock=Date.now()
  if(!online||!ready)return
  if(period&&clock>=next&&!checking&&!autoBusy.current){
   autoBusy.current=true
   try{
    if(eligible.length)params.current.startBatch(eligible,true)
    setNext(clock+period*60000)
   }finally{autoBusy.current=false}
  }
  if(radar&&(!boot.qa||read(hotKey)==='on')&&clock>=due.current&&!lock.current)void refreshRadar()
 },[now,ready,online,period,radar,next,checking])
 const warned=useRef(new Set<string>())
 const keys=unread.map(x=>x.key).join('\n')
 useEffect(()=>{
  if(!ready||!keys)return
  const id=setTimeout(()=>{
   const fresh=unread.filter(x=>!warned.current.has(x.key))
   if(!fresh.length)return
   for(const item of fresh)warned.current.add(item.key)
   const top=fresh[0]
   if(!params.current.hasModal&&!params.current.inlineIssues)notify((top.id?(db.names[top.id]||accounts[top.id].name)+' · ':'')+top.title+(fresh.length>1?' Wait '+fresh.length+'  items':'')+', Available at the reminder centre. ',true)
   announce('issue')
  },950)
  return()=>clearTimeout(id)
 },[ready,keys])
 // One signed-in observation per account, source, period and metric per day.
 // Regenerate today's portable rollup and any amended dates from the primary file.
 const written=useRef(new Map<string,string>()),prev=useRef<Store|null>(null)
 const [rebuild,renew]=useState(0)
 const attempt=useRef(0)
 useEffect(()=>{
  if(!db.shots.length&&!db.items.length&&!db.book?.length&&!prev.current)return
  if(status!=='Saved on-board')return
  const batch=new Set<string>()
  const prior=prev.current
  const changed=(s:Store)=>s.items.flatMap(i=>i.payments.map(p=>p.date)).concat((s.book||[]).filter(l=>l.status==='posted').map(l=>l.date))
  if(prior){
   for(const d of changed(prior))if(d<=today)batch.add(d)
   const existing=new Set(db.shots.map(s=>s.id))
   for(const s of prior.shots)if(!existing.has(s.id)){
    for(const date of buildArchive([s]).days)if(date<=today)batch.add(date)
   }
  }
  for(const d of changed(db))if(d<=today)batch.add(d)
  for(const d of index.days)if(d<=today)batch.add(d)
  const timer=setTimeout(async()=>{
   const seq=++attempt.current
   try{
    for(const day of batch){
     if(seq!==attempt.current)break
     const raw=JSON.stringify(dailySummary(index,db,day))
     if(written.current.get(day)===raw)continue
     await rpc('archive',{day,raw})
     written.current.set(day,raw)
    }
    if(seq===attempt.current){setArchFailure(false);prev.current=db}
   }catch{setArchFailure(true)}
  },650)
  return()=>{clearTimeout(timer);attempt.current++}
 },[db,today,rebuild,status])
 function rebuildArchive(){written.current.clear();renew(x=>x+1)}
 return {today,index,cashflow,fans,issues,unread,dismiss,period,changePeriod,radar,changeRadar,desktop,changeDesktop,online,
  next,nextHot,scheduleText,scheduleAfterBatch,loading,boards,prefs,changePrefs,picks,missed,newPicks,clearNew,refreshRadar,rebuildArchive}
}
