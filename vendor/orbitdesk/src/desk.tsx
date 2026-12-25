import {createContext,useContext,useState,useRef,useEffect} from 'react'
import {reconcile,bookDelta,associate,withHistorical} from './ledger'
import type {StudioModal} from './ideaModel'
import {personalTeam,type Agent} from './crew'
import {useAppearance} from './Appearance'
import {usePulse} from './pulse'
import type {OpenTab} from './Publishing'
import {type Store,type Kind,type Item,type ID,type Profile,type BookLine,type Shot,parseStore,normalize,fresh,accounts,sameSnapshot,uid} from './model'
import {onEvent,rpc,choose,type Boot} from './bridge'
import {filterPay} from './skillpay'
import {parseReport} from './reports'
import {type Capture} from './metrics'
import {type Signals,type Signal,checkOwner,ownerLabel,automaticShot,alreadyLatest,connected,needsAttention,success as synced,automaticKeys,withReading} from './sync'
export type Page='studio'|'team'|'trends'|'archive'|'home'|'accounts'|'calendar'|'settings'|'finance'|Kind
export type Modal=StudioModal|{type:'cash',line?:BookLine,account?:ID,title?:string}|{type:'bookImport',account?:ID}|{type:'publish',itemId?:string,account?:ID}|{type:'edit',item:Item,focus?:ID}|{type:'alerts'|'interests'|'search'|'compare'|'new'|'help'|'look'|'sync'|'templates'}|{type:'shot',shot:Shot}|{type:'name',account:ID}
type Note={text:string,err:boolean,key:string}
type Ask={title:string,copy:string,ok:string,danger:boolean,action:()=>void}
function createDesk(initial:Store,boot:Boot){
 const [db,set]=useState(initial),store=useRef(initial)
 const theme=useAppearance(db.reduced)
 const [bookView,setBookView]=useState<{tab:string,account:ID|'all'|'other',month:string}>({tab:'Revenue and expenditure',account:'all',month:''})
 const [page,go]=useState<Page>('home'),[account,select]=useState<ID>('bl1')
 const [studio,setStudio]=useState<{account:ID,idea:string,step:number}>(()=>{
  let a:ID=personalTeam?'bl2':'bl1'
  try{const saved=localStorage.getItem('orbit.studio.account');if(saved&&Object.hasOwn(accounts,saved))a=saved as ID}catch{}
  return {account:a,idea:'',step:0}
 })
 const [taskJump,jump]=useState<{id:string,who:Agent}|null>(null)
 function openTeam(id:string,who:Agent){jump({id,who});nav('team')}
 function openStudio(a:ID=studio.account,idea=''){
  try{localStorage.setItem('orbit.studio.account',a)}catch{}
  setStudio(prev=>({account:a,idea,step:prev.step+1}));nav('studio')
 }
 const [modal,show]=useState<Modal|null>(null),[ask,setAsk]=useState<Ask|null>(null)
 const [note,setNote]=useState<Note|null>(null),[status,setStatus]=useState('Saved on-board')
 const [checking,setChecking]=useState<ID|null>(null),[incoming,queue]=useState<Shot[]>([]),[failed,fail]=useState<ID[]>([])
 const [busy,setBusy]=useState(false)
 const [signals,signal]=useState<Signals>(boot.receipts||{})
 const [profilesToCheck,reviewProfiles]=useState<Partial<Record<ID,{profile:Profile,duplicate:boolean}>>>({})
 const quarantined=useRef(new Set<ID>(Object.values(boot.receipts||{}).filter(s=>s?.state==='identity').map(s=>s!.account)))
 const [publishing,setPublishing]=useState<OpenTab[]>([])
 const publishingRef=useRef<OpenTab[]>([])
 const [batchKeys,markBatch]=useState<ID[]>([])
 const [onView,changeOnView]=useState(()=>localStorage.getItem('syncOnView')!=='off')
 function toggleOnView(){localStorage.setItem('syncOnView',onView?'off':'on');changeOnView(!onView)}
 const [startup,setStartup]=useState(()=>localStorage.getItem('syncOnOpen')!=='off')
 function toggleStartup(){localStorage.setItem('syncOnOpen',startup?'off':'on');setStartup(!startup)}
 const [now,tick]=useState(()=>new Date())
 const [undo,setUndo]=useState<Store|null>(null)
 const [draft,setDraft]=useState<Item|null>(()=>{
  try{return JSON.parse(localStorage.getItem('unfinished')||'null') as Item|null}catch{return null}
 })
 const saving=useRef(false),writes=useRef(Promise.resolve()),pending=useRef(0)
 const active=useRef(new Set<ID>())
 const [track,setTrack]=useState('')
 function inspectTrack(id:string){setTrack(id);nav('archive')}
 const autoBatch=useRef(false)
 
 function notify(text:string,err=false){setNote({text,err,key:uid()})}
 function error(e:unknown){notify(e instanceof Error?e.message:String(e),true)}
 function run<T=boolean>(op:string,args?:unknown,success?:string){
  const payload=op==='platform'&&args&&typeof args==='object'&&'account' in args?{...args,alias:name(args.account as ID),lastOwner:ownerLabel(args.account as ID,store.current.profiles?.[args.account as ID])}:args
  return rpc<T>(op,payload).then(x=>{if(success&&x)notify(success);return x}).catch(e=>{error(e);return undefined})
 }
 function copy(text:string){if(text)void run('copy',{text},'Copyed to clipboard');else notify('This field is empty',true)}
 function confirm(title:string,copy:string,ok:string,action:()=>void,danger=true){setAsk({title,copy,ok,action,danger})}
 function nav(p:Page,a?:ID){if(a)select(a);go(p);show(null)}
 function name(a:ID){return db.names[a]||db.profiles?.[a]?.name||accounts[a].name}
 function openBook(tab='Revenue and expenditure',key?:ID){
  setBookView({account:key||'all',tab,month:''});nav('finance')
 }
 function serial<T>(action:()=>Promise<T>){
  pending.current++;saving.current=true;setBusy(true)
  const done=()=>{if(!--pending.current){saving.current=false;setBusy(false)}}
  const result=writes.current.then(action)
  writes.current=result.then(done,done)
  return result
 }
 async function persist(next:Store,message?:string,remember=false,auto?:Shot){
  setStatus('Saving…')
  try{
   const raw=JSON.stringify(associate(next))
   if(raw.length>12500000)throw Error('Data levels exceed the maximum, please export backups and clear old reports. ')
   const clean=parseStore(raw)
   await rpc('save',{raw:JSON.stringify(clean)})
   try{localStorage.setItem('orbitHasWorkspace','1')}catch{}
   if(auto)setUndo(old=>old?{...reconcile(withReading(old,auto),auto),profiles:clean.profiles}:old)
   else setUndo(remember?store.current:null)
   store.current=clean;set(clean);setStatus('Saved on-board')
   if(message)notify(message)
   return true
  }catch(e){setStatus('Save Failed');error(e);return false}
 }
 function save(next:Store,message?:string,remember=false,replace=false){
  const base=store.current
  return serial(async()=>{
   let value=replace?withHistorical(next):next
   if(!replace&&store.current!==base){
    const cur=store.current
    const ids=new Set(base.shots.map(s=>s.id))
    const arrived=cur.shots.filter(s=>!ids.has(s.id)&&!next.shots.some(n=>n.id===s.id))
    value={...next,book:next.book===base.book?cur.book:next.book,shots:next.shots===base.shots?cur.shots:[...arrived,...next.shots],
      campaigns:next.campaigns===base.campaigns?cur.campaigns:next.campaigns,
      directions:next.directions===base.directions?cur.directions:next.directions,ideas:next.ideas===base.ideas?cur.ideas:next.ideas,
      items:next.items===base.items?cur.items:next.items,names:next.names===base.names?cur.names:next.names,
      profiles:next.profiles===base.profiles?cur.profiles:next.profiles,nickname:next.nickname===base.nickname?cur.nickname:next.nickname,reduced:next.reduced===base.reduced?cur.reduced:next.reduced}
   }
   return persist(value,message,remember)
  })
 }
 async function transactStudio(transform:(current:Store)=>Store,message?:string){
  return serial(async()=>{
   try{return await persist(transform(store.current),message)}
   catch(e){error(e);return false}
  })
 }
 async function transactBook(transform:(current:Store)=>Store,message:string){
  return serial(async()=>{
   try{return await persist(transform(store.current),message,true)}
   catch(e){error(e);return false}
  })
 }
 async function automatic(data:{account:ID,area:NonNullable<Shot['area']>,raw:string,token:string,batch:boolean,profileOnly?:boolean,owner?:Pick<Profile,'name'|'handle'>}){
  let state='error'
  try{
   const shot=data.profileOnly?null:automaticShot(data.account,data.area,data.raw)
   if(shot&&data.batch&&autoBatch.current)shot.scheduled=true
   state=await serial(async()=>{
    const cur=store.current,key=data.account
    const {profile,conflict,duplicate}=checkOwner(cur,key,data.owner)
    if(conflict&&profile){
     quarantined.current.add(key)
     reviewProfiles(old=>({...old,[key]:{profile,duplicate:!!duplicate}}))
     return 'identity'
    }
    if(quarantined.current.has(key)){
     if(!profile||profile===cur.profiles?.[key])return 'identity'
     quarantined.current.delete(key);reviewProfiles(old=>({...old,[key]:undefined}))
    }
    const same=!shot||alreadyLatest(cur,shot)
    const previous=cur.profiles?.[key]
    const updated=profile&&profile!==previous&&(!previous||previous.name!==profile.name||previous.handle!==profile.handle||profile.seen-previous.seen>=3600000)
    const next=updated?{...cur,profiles:{...cur.profiles,[key]:profile}}:cur
    if(same||!shot){
     if(updated&&!await persist(next))return 'error'
     return 'same'
    }
    const counted=reconcile(withReading(next,shot),shot)
    const delta=bookDelta(cur,counted)
    const ok=await persist(counted,undefined,false,shot)
    if(ok&&delta&&!latest.current.modal&&!latest.current.ask)notify(accounts[key].name+' · '+delta)
    return ok?'saved':'error'
   })
   if(shot&&(state==='saved'||state==='same')&&!data.batch&&!latest.current.modal&&!latest.current.ask){
    notify(accounts[shot.account].name+(state==='saved'?' Saved Automatically':' The data is up to date'))
   }
  }catch(e){error(e)}
  finally{void rpc('acknowledge',{token:data.token,state}).catch(error)}
 }
 function confirmProfile(key:ID){
  const next=profilesToCheck[key],prev=store.current.profiles?.[key]
  if(!next||next.duplicate||prev?.handle&&next.profile.handle&&prev.handle!==next.profile.handle)return
  confirm('Confirmed change of name of the account?','The new data will be counted with the original work and indicators. ','Confirm name change',async()=>{
   const cur=store.current
   if(!await save({...cur,profiles:{...cur.profiles,[key]:{...next.profile,handle:next.profile.handle||prev?.handle||''}}},'Account name updated'))return
   quarantined.current.delete(key);reviewProfiles(old=>({...old,[key]:undefined}))
   signal(old=>({...old,[key]:undefined}));startBatch([key])
  })
 }
 function discard(){localStorage.removeItem('unfinished');setDraft(null)}
 function edit(item:Item,focus?:ID){
  const open=()=>{discard();show({type:'edit',item,focus})}
  if(draft)confirm('There is an unsaved draft','Continues to replace the last draft that was stored. Cancel it and restore the draft in the overview. ','Draft Replace',open)
  else open()
 }
 function newItem(k:Kind,due=''){edit(fresh(k,due))}
 async function commit(item:Item,close=true,preserveDraft=false){
  try{
   const value=normalize(item),current=store.current
   if(value.ref&&value.kind==='order'&&current.items.some(x=>x.kind==='order'&&x.id!==value.id&&x.ref===value.ref&&x.account===value.account))throw Error('The platform’s order number is in the account book. ')
   if(await save({...current,items:[value,...current.items.filter(x=>x.id!==value.id)]},'Saved'+(value.kind==='content'?' · '+value.targets.length+' Organisation':''))){
    if(!preserveDraft)discard();if(close)show(null)
    return value
   }
  }catch(e){error(e)}
 }
 function remove(item:Item){
  confirm('Remove this record?',item.title+' The original files are not affected. ','Remove',async()=>{
   const v=store.current
   if(await save({...v,items:v.items.filter(i=>i.id!==item.id).map(i=>i.related===item.id?{...i,related:''}:i)},'Record removed',true)){discard();show(null)}
  })
 }
 function createShot(a:ID,c:Capture,source:Shot['source'],note:string):Shot{
  return {id:uid(),account:a,time:Date.now(),metrics:c.metrics||[],rows:c.rows||[],source,note,period:c.period||''}
 }
 async function importFile(a:ID,file?:File){
  try{
   const f=file??await choose('.xlsx,.csv,.tsv,.txt');if(!f)return
   if(!/\.(xlsx|csv|tsv|txt)$/i.test(f.name))throw Error('Please choose CSV, TSV, TXT or XLSX Reports. ')
   if(f.size>15000000)throw Error('File greater than 15 MB, Split the report, please. ')
   const report=parseReport(new Uint8Array(await f.arrayBuffer()))
   const val=a==='skillpay'?filterPay(report):report
   if(!val.ready)throw Error('No identifiable header is found. Use a report with a title, date, play or order amount. ')
   show({type:'shot',shot:createShot(a,val,'Reports',f.name)})
  }catch(e){error(e)}
 }
 async function accept(shot:Shot){
  const ok=await serial(async()=>{
   const cur=store.current
   if(cur.shots.some(x=>sameSnapshot(x,shot))){notify('The same data was saved on the same day and not repeated');return true}
   const next=reconcile({...cur,shots:[shot,...cur.shots]},shot)
   const message=['Saved to '+name(shot.account),bookDelta(cur,next)].filter(Boolean).join(' · ')
   const result=await persist(next,message)
   if(result&&page==='finance'){
    const added=(next.book||[]).slice(cur.book?.length||0)
    const month=added.find(x=>x.status==='posted')?.date.slice(0,7)
    setBookView(v=>({tab:added.some(x=>x.status==='review')?'To be verified':added.length?'Revenue and expenditure':v.tab,month:month||v.month,account:shot.account}))
   }
   return result
  })
  if(!ok)return
  const rest=incoming.filter(a=>a.id!==shot.id)
  queue(rest);select(shot.account);if(page!=='finance')go('accounts')
  show(rest.length||failed.length||checking?{type:'sync'}:null)
 }
 function dropShot(s:Shot){
  confirm('Delete this data record?','Only removes this data snapshot. The generated account details and the platform raw data are kept. ','Delete',async()=>{
   const cur=store.current
   if(await save({...cur,shots:cur.shots.filter(a=>a.id!==s.id)},'Record removed',true))show(null)
  })
 }
 const refreshable=connected(db,signals,boot.known)
 function startBatch(keys:ID[],automatic=false){
  const skipped=keys.filter(k=>publishingRef.current.some(t=>t.account===k))
  if(skipped.length){
   keys=keys.filter(k=>!skipped.includes(k))
   if(!automatic)notify('Skipped '+skipped.length+' An account that opens the release page, the rest is updated as normal')
  }
  if(!keys.length||runningBatch.current)return false
  if(!navigator.onLine){if(!automatic)notify('Currently offline, local data is retained');return false}
  autoBatch.current=automatic;runningBatch.current=keys[0];markBatch(keys)
  setChecking(keys[0]);fail(f=>f.filter(k=>!keys.includes(k)))
  rpc('batch',{accounts:keys,scheduled:automatic}).catch(e=>{error(e);setChecking(null)}).finally(()=>{
   autoBatch.current=false;runningBatch.current=null;markBatch([]);setChecking(null)
  })
  return true
 }
 function sync(){
  show({type:'sync'})
  if(refreshable.length&&!checking)startBatch(refreshable)
 }
 const runningBatch=useRef<ID|null>(null)
 const viewAttempts=useRef(new Map<ID,number>())
 function syncOne(key:ID){
  if(runningBatch.current){notify(batchKeys.includes(key)?'This round already contains this account number':'Other accounts are synchronizing. Try again later');return}
  startBatch([key])
 }
 useEffect(()=>{
  if(page!=='accounts'||!onView||boot.qa&&localStorage.getItem('qaSyncOnView')!=='1'||checking||!navigator.onLine||publishing.some(t=>t.account===account))return
  const s=signals[account]
  const delay=120000
  const elapsed=s?Date.now()-s.time:Infinity
  if(elapsed>=0&&elapsed<delay||performance.now()-(viewAttempts.current.get(account)??-Infinity)<delay||!automaticKeys(db,signals,boot.known).includes(account))return
  const timer=setTimeout(()=>{if(startBatch([account],true))viewAttempts.current.set(account,performance.now())},780)
  return ()=>clearTimeout(timer)
 },[page,account,onView,checking,signals[account]?.state,publishing.some(t=>t.account===account)])

 const latest=useRef({modal,ask})
 latest.current={modal,ask}
 const pulse=usePulse({db,boot,now,tick,signals,status,notify,startBatch,checking,openAlerts:()=>show({type:'alerts'}),hasModal:!!modal||!!ask,inlineIssues:theme.simple&&page==='home'})
 useEffect(()=>{
  const timer=window.setInterval(()=>tick(new Date()),60000)
  const stop=onEvent((event,data)=>{
   if(event==='checking')setChecking(data||null)
   if(event==='publishing'){publishingRef.current=data;setPublishing(data)}
   if(event==='automatic')void automatic(data)
   if(event==='closedPortal'){
    const k=data.account as ID
    active.current.delete(k)
    signal(old=>{
     if(!['publishing','paused','following','outside','loading','login'].includes(old[k]?.state||''))return old
     return {...old,[k]:old[k]?.state==='login'?{...old[k]!,state:'expired'}:data.receipt||undefined}
    })
   }
   if(event==='progress'){
    const item=data as Signal,key=item.account
    if(!Object.hasOwn(accounts,key))return
    if(!item.batch)active.current.add(key)
    signal(old=>({...old,[key]:item}))
    if(needsAttention(item)&&(item.batch||item.state==='error'||item.state==='blocked'))fail(f=>[...new Set([...f,key])])
    else if(synced(item)||['off','login','empty','checking'].includes(item.state))fail(f=>f.filter(x=>x!==key))
   }
   if(event==='quit'){
    if(saving.current){void rpc('stay');notify('Saved. Please close later');return}
    if(['topic','position','brain','decide','staffIdea','campaign'].includes(latest.current.modal?.type||'')||latest.current.modal?.type==='edit'||latest.current.modal?.type==='shot'||latest.current.modal?.type==='cash'||latest.current.ask){
     void rpc('stay');confirm('Close Orbit Desk?','Unsaved current item, selection of topics, platform data and bookbook changes will be lost. The edited draft business is now available on the server. ','Close',()=>void rpc('quit'),false)
    }else void rpc('quit')
   }
   if(event==='capture'){
    const acc=data.account as ID
    if(!accounts[acc])return
    if(quarantined.current.has(acc)||checkOwner(store.current,acc,data.owner).conflict){
     notify('Check the login number first if the current account does not match the record. ',true);return
    }
    let cap:Capture|undefined
    try{cap=JSON.parse(data.raw)}catch{}
    if(!cap?.ready){
     notify('No identifiable indicators have been found. Open the data centre and load it and save it automatically. ',true)
     return
    }
    const shot=createShot(acc,cap,'Dashboard',accounts[acc].name+' · Visible data')
    queue(a=>[shot,...a.filter(x=>!sameSnapshot(x,shot))])
    if(!data.batch&&!latest.current.modal&&!latest.current.ask)show({type:'shot',shot})
    else if(!data.batch)notify('Backstage data is here. Check the box at the top right corner')
   }
  })
  void rpc('ready').then(()=>rpc<OpenTab[]>('publish',{action:'list'})).then(t=>{publishingRef.current=t;setPublishing(t)}).catch(error)
  // An empty, first-run view can be open just before the local file becomes available.
  const recheck=async()=>{
   if(boot.raw!==null||saving.current||store.current!==initial||latest.current.modal||latest.current.ask)return
   try{
    if(await rpc<boolean>('recheck')&&!saving.current&&store.current===initial&&!latest.current.modal&&!latest.current.ask)location.reload()
   }catch{setStatus('Please read the host data again')}
  }
  window.addEventListener('focus',recheck)
  const retry=window.setTimeout(recheck,2800)
  const localOnly=sessionStorage.getItem('localReload')==='yes'
  sessionStorage.removeItem('localReload')
  const initialSync=window.setTimeout(()=>{
   if(!localOnly&&localStorage.getItem('syncOnOpen')!=='off'&&!runningBatch.current){
    const keys=automaticKeys(store.current,boot.receipts||{},boot.known).filter(k=>!active.current.has(k))
    startBatch(keys,true)
   }
  },1450)
  return ()=>{clearInterval(timer);clearTimeout(initialSync);clearTimeout(retry);window.removeEventListener('focus',recheck);stop()}
 },[])
 useEffect(()=>{if(note){const t=window.setTimeout(()=>setNote(null),note.err?6500:3400);return()=>clearTimeout(t)}},[note])
 return {db,theme,boot,page,nav,studio,openStudio,transactStudio,openTeam,taskJump,jump,openBook,bookView,setBookView,transactBook,account,select,name,modal,show,ask,setAsk,confirm,note,notify,setNote,error,run,copy,save,busy,undo,status,now,
 edit,newItem,commit,remove,discard,draft,setDraft,importFile,accept,dropShot,createShot,pulse,track,inspectTrack,startBatch,checking,incoming,failed,queue,fail,refreshable,sync,signals,startup,toggleStartup,onView,toggleOnView,profilesToCheck,confirmProfile,batchKeys,syncOne,publishing}
}
export function useCreateDesk(initial:Store,boot:Boot){
 const [start]=useState(()=>withHistorical(initial))
 return createDesk(start,boot)
}
export type Controller=ReturnType<typeof createDesk>
export const Context=createContext<Controller>(null!)
export function useDesk(){return useContext(Context)}
