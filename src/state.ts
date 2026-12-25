import { enter,leave,veil } from './transitions'
import { samplePast } from './sample'
import { blankBrief,currentProject,saveProject } from '../vendor/orbitdesk/src/campaign'
import { crew,type Agent } from '../vendor/orbitdesk/src/crew'
import { appendIdeas,approve,createIdea,withdraw,workRequest } from '../vendor/orbitdesk/src/ideaModel'
import { looks,type Look } from './looks'
import { accounts,empty,ids,target,uid,type ID,type Store,type Target } from '../vendor/orbitdesk/src/model'
export { accounts,crew,currentProject,ids,looks,uid }
export type { Agent,ID,Look }
export const names=(a:ID)=>accounts[a].name
export const people=Object.keys(crew) as Agent[]
export const owner=(a:ID)=>people.find(k=>crew[k].account===a)
export const videoIds=['red','bl1','bl2','dy2','dy1'] as const
export type VideoId=typeof videoIds[number]
export const aliases:Record<ID,string>={bl1:'Screening room',bl2:'Gorge observers',dy1:'Daily races',dy2:'Photo lab',red:'Mi’s taking notes',fish:'Cutting down the store',skillpay:'Tool store'}
export const handles:Record<ID,string>={bl1:'UID 7012',bl2:'UID 8291',dy1:'DY 5738',dy2:'DY 2066',red:'RED 3420',fish:'XY 9926',skillpay:'SP 4867'}
export const metrics:Record<ID,[string,string,string,string]>={bl1:['Fan count','38,451','Indented','1,706'],bl2:['Playbacks','48,290','Net followers','+286'],dy1:['End of airtime','32.8%','Share','243'],dy2:['End of airtime','43.1%','Play average','8.6 s'],red:['Exposures','35,126','Collection','1,256'],fish:['Number of consultations','34','Deal','¥ 1,280'],skillpay:['Orders','16','Net receipts','¥ 786']}
export const projects:Record<ID,string>={bl1:'Player profiles',bl2:'Mid and jungle',dy1:'Match recap',dy2:'Photo experiment · Metal Halo',red:'Lighting notes',fish:'Editing commissions',skillpay:'Tools and skills'}
export const angles=[
 ['Who left mid first?','Rewind six seconds from the river fight. What did the mid laner give up to get there?','Replay','Check the game clock, then trace both paths on the minimap.'],
 ['Who made the call?','Compare the jungle path and mid wave when both players turn toward river.','Two perspectives','Sync the camera angles. Without team comms, leave the caller unidentified.'],
 ['Was the roam worth it?','Pause on the next wave. Compare the missed CS with what the duo secured.','Trade-offs','Check CS, experience and objectives for both teams.'],
 ['What if mid had stayed?','Pause at the fork in the river and let viewers decide before revealing the play.','Decision point','Label the alternative as a hypothetical.'],
 ['Did a ward change the route?','Start with team vision. Then replay the same moment with the full map.','Vision check','Verify ward timing and pings before interpreting the rotation.']
]
export const letter=(index:number)=>String.fromCharCode(65+index)
export const wheelDefaults=()=>({volume:38,muted:false,sound:'Mechanical' as 'Mechanical'|'Wood'|'Crisp',compare:false,tool:'Business overview',group:'All',pool:true})
export const source='Match feed · 09:42 · Hot list number one 3'
export type Page='Today'|'Stories'|'Accounts'|'Team'
export type Scope=ID|'all'
export type Kind='Pitch'|'Review'|'Publish'|'Error'|'Report'|'Ideas'
export type View='list'|'board'|'focus'
export type Thread=Agent|'all'
export type Mode='Panel'|'Sequential'|'Two analysts and one editor'
export type Status='Draft'|'Sent'|'Returned'|'Failed'|'Stopped'|'Withdrawn'
export type Message={id:string,thread:Thread,who:Agent|'me',text:string,stamp:string,scope:string,ref?:string,turn:string,info?:string,targets:Agent[],state:Status}
export type Task={id:string,kind:Kind,account:ID,title:string,summary:string,time:string,project:string,projectId:string,done?:string,description?:string,archived?:boolean,asset?:'hero'|'a'|'b',custom?:boolean,origin?:string,draftId?:string}
export type Ticket={goal:string,deliver:string,use:string,never:string}
export type Draft={id:string,task:string,who:Agent,title:string,text:string,project:string,state:Status,time:string,reply?:string,choice:string,
 ticket?:Ticket,sentAt?:number,backAt?:number,verdict?:'Accept'|'Return'|'Give up'|'Reassignment',reason?:string,review?:{who:Agent,text:string,state:Status}}
export type Pub={data:Target,active:boolean,check:'To be proofread'|'Open'|'Organisation'|'Recorded',identity:string}
export type Health='Normal'|'Login expired'|'Synchronising failed'|'No Permissions'|'Identity is not valid'
export type Plan={who:Agent,text:string}
type Position={today:string,content:string,tab:'Pending'|'Reviewed',view:View,category:string,collapsed:boolean}
export type Room={members:Agent[],mode:Mode,sharing:'This message only'|'Attach Selected'|'Share the group’s last round of dialogue',link:string,text:string}
type State={
 db:Store, page:Page,scope:Scope,pos:Record<Scope,Position>,profile:ID,theme:'dark'|'light',look:Look,quiet:boolean,
 tasks:Task[],notes:Record<string,string>,chosen:Record<string,string>,drafts:Draft[],past:Draft[],publication:Record<VideoId,Pub>,opened:Record<VideoId,string>,
 health:Record<ID,Health>,last:Record<ID,string>,at:Record<string,number>,
 ideaTitle:string,ideaBody:string,newAccount:VideoId,
 thread:Thread,rooms:Record<Thread,Room>,messages:Message[],assigned:Plan[],command:string,staffView:'Studio'|'Staff Progress'|'Draft mandate'|'Weekly reports',member:Thread,
 staged:Record<ID,string>,wheel:ReturnType<typeof wheelDefaults>
}
export const stamp=()=>new Date().toTimeString().slice(0,5)
export const storeKey='OrbitLab.evaluation.01'
export function entries<K extends string,V>(keys:readonly K[],init:(k:K)=>V){return Object.fromEntries(keys.map(k=>[k,init(k)])) as Record<K,V>}
export function init():State{
 let db=empty()
 const work=(id:ID,project:string)=>{db=saveProject(db,{...blankBrief(id),name:project},'current')}
 for(const a of ids)work(a,projects[a])
 const task=(id:string,kind:Kind,account:ID,title:string,summary:string,time:string,asset?:Task['asset'],description?:string):Task=>({id,kind,account,title,summary,time,asset,description,project:projects[account],projectId:currentProject(db,account)!.id})
 const tasks:Task[]=[
  task('debut','Pitch','bl2','Mid-jungle debut','Pick one of five angles','10:32','hero'),
  task('halo','Review','dy2','Two cuts of the title sequence','Choose a wide shot or a closer cut','10:16','a'),
  task('light','Publish','red','Lighting a metal prop','The curriculum has been submitted and the account number is to be reconciled','09:58','b'),
  task('sync','Error','dy1','Demo account offline','Reconnect to refresh','09:21'),
  task('weekly','Report','bl2','Weekly match report','Three recaps ready for review','09:05',undefined,'It’s this week 3 The double view collection is the largest and the audience asks again and again about the first wave of travel. It is suggested that a small map be kept next year, with a single frame to explain the choice. '),
  task('idea1','Ideas','bl2','Who gave up vision before the fight?','Replay notes','08:40','hero','Zoom in on the little map, and then compare it to the last 30 Seconds of view change. '),
  task('idea2','Ideas','red','Bounce light with a white card','RedNote · Photo hotwords','08:18','b','We’ll have to do a mirror paper match for the same angle. '),
  {...task('old','Ideas','dy2','Pacing a scene','Cover confirmation completed for the current period','Yesterday','a','Set a full second of contour at the beginning. '),done:'Rear'}
 ]
 const pub=entries<VideoId,Pub>(videoIds,id=>({active:id==='red',check:'To be proofread',identity:handles[id],data:{...target(id),title:({red:'Lighting a metal prop',bl1:'Metal-based symmetrical photodismantling',bl2:'A light. How to film the atmosphere of the game?',dy2:'Only one lamp for metal',dy1:'Three seconds to read the side light'})[id],body:id==='red'?'Turn off the top lamp and set the dark background. Move the light to the back side, turn the metal until a bright line appears on the edge. \n\n#Bululu Academy  #Filming technique':'From the light pad, background to reflective control, complete disassembly of a metal lumino. '}}))
 const pos=entries<Scope,Position>(['all',...ids],k=>({today:tasks.find(t=>(t.account===k||k==='all')&&!t.done&&t.kind!=='Ideas')?.id||'',content:tasks.find(t=>(t.account===k||k==='all')&&t.kind!=='Error'&&t.kind!=='Report')?.id||'',tab:'Pending',view:'list',category:'All',collapsed:false}))
 const rooms=entries<Thread,Room>(['all',...people],k=>({members:k==='all'?[]:[k],mode:'Panel',sharing:'This message only',link:'debut',text:''}))
 return {db,page:'Today',scope:'all',pos,profile:'bl2',theme:'dark',look:'orbit',quiet:false,tasks,notes:{},chosen:{},drafts:[],past:samplePast(),publication:pub,opened:entries(videoIds,()=>''),health:entries(ids,a=>a==='dy1'?'Login expired':'Normal'),last:entries(ids,a=>a==='dy1'?'Yesterday 21:38':'Today 09:42'),at:{},
 ideaTitle:'',ideaBody:'',newAccount:'bl2',thread:'all',rooms,messages:[],assigned:[],command:'',staffView:'Studio',member:'all',staged:entries(ids,()=>''),wheel:wheelDefaults()}
}
function restore(){
 try{
 const data=localStorage.getItem(storeKey)
 if(data){const s=JSON.parse(data) as State
  for(const m of s.messages)if(m.state==='Sent'&&m.who!=='me')m.state='Stopped'
  for(const d of s.drafts){if(d.state==='Sent')d.state='Stopped';if(d.review?.state==='Sent')d.review.state='Failed'}
  s.past??=samplePast()
  if(s.pos[s.scope]&&s.db.version===1&&s.rooms[s.thread]){
   s.wheel={...wheelDefaults(),...s.wheel}
   if(!looks.some(l=>l.id===s.look))s.look='orbit'
   const debut=s.tasks.find(t=>t.id==='debut')
   if(debut?.summary==='Two cut angles, until you decide')debut.summary='Pick one of five angles'
   return s
  }
 }
 }catch{}
 return init()
}
export let s=restore()
export const ui={dialog:'',arg:'',toast:'',err:'',search:'',idx:0,saving:true,undo:null as null|(()=>void),batch:[] as string[],filter:'',playing:'',drag:'',roomError:'',busy:false,fail:false,skip:false,toastId:0}
let rev=0
const callbacks=new Set<()=>void>()
export function subscribe(f:()=>void){callbacks.add(f);return ()=>{callbacks.delete(f)}}
export const version=()=>rev
export const reducedMotion=()=>s.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches
const emit=()=>callbacks.forEach(f=>f())
export function sync(save=true){
 if(save)try{localStorage.setItem(storeKey,JSON.stringify(s));ui.saving=true}catch{ui.saving=false}
 rev++;emit()
}
export function animate(kind:'page-next'|'page-prev'|'reveal'|'close',mutate:()=>void){
 if(reducedMotion())return mutate()
 if(kind==='close')return leave(mutate)
 if(kind==='reveal')return veil(mutate)
 mutate();enter(kind)
}
export function reset(){s=init();ui.batch=[];ui.undo=null;ui.fail=false;ui.skip=false;ui.busy=false;ui.toast='';ui.filter='';ui.dialog='';ui.playing='';sync()}
export function toast(text:string,undo?:()=>void){
 ui.toast=text;ui.undo=undo||null;const id=++ui.toastId;sync()
 window.setTimeout(()=>{if(ui.toastId===id){ui.toast='';ui.undo=null;sync(false)}},undo?9000:3300)
}
export const pos=()=>s.pos[s.scope]
export const byId=(id:string)=>s.tasks.find(t=>t.id===id)
export const contentTask=(t:Task)=>!['Report','Error'].includes(t.kind)
export const scoped=()=>s.tasks.filter(t=>s.scope==='all'||t.account===s.scope)
export const pending=(t:Task)=>!t.done&&!t.archived&&t.kind!=='Ideas'
export const queue=()=>scoped().filter(t=>pos().tab==='Pending'?pending(t):!!t.done&&!t.archived)
export const pool=()=>scoped().filter(t=>contentTask(t)&&!t.archived&&(pos().category==='All'||(pos().category==='Trends'&&t.asset==='hero')||(pos().category==='Pitches'&&['Pitch','Ideas'].includes(t.kind))||(pos().category==='Production'&&t.kind==='Review')||(pos().category==='Publish'&&t.kind==='Publish'))&&(!ui.filter||[t.title,t.project,names(t.account)].join('').includes(ui.filter)))
export const current=()=>{
 const t=byId(s.page==='Today'?pos().today:pos().content)
 if(!t||t.archived||s.scope!=='all'&&s.scope!==t.account)return
 return t
}
export const latest=(t:Task)=>s.drafts.find(d=>d.task===t.id)
export const briefLine=(t:Task)=>[names(t.account),t.project,t.title,t.summary].join(' · ')
export function popup(name='',arg=''){ui.dialog=name;ui.arg=arg;ui.err='';ui.search='';ui.idx=0;sync()}
export const close=()=>ui.dialog?animate('close',()=>popup()):popup()
const order:Page[]=['Today','Stories','Accounts','Team']
export function navigate(page:Page){
 const from=order.indexOf(s.page),to=order.indexOf(page)
 const go=()=>{s.page=page;ui.batch=[];ui.filter='';ui.playing='';popup()}
 if(from===to)go();else animate(to>from?'page-next':'page-prev',go)
}
export function switchScope(account:Scope){s.scope=account;if(account!=='all')s.profile=account;ui.batch=[];ui.filter='';ui.playing='';close()}
export function selectTask(t:Task,scroll=true){
 if(s.page==='Stories')pos().content=t.id
 else {pos().today=t.id;pos().tab=t.done?'Reviewed':'Pending'}
 pos().collapsed=false;ui.playing='';sync()
 if(scroll&&matchMedia('(max-width: 820px)').matches)requestAnimationFrame(()=>document.getElementById('detail')?.scrollIntoView({block:'start'}))
}
export function openTask(id:string){
 const t=byId(id);if(!t)return
 if(s.scope!=='all'&&t.account!==s.scope)s.scope=t.account
 if(t.archived){t.archived=false;toast('Restored from archive')}
 if(t.kind==='Ideas'){navigate('Stories');pos().category='All';pos().view='list'}else navigate('Today')
 selectTask(t)
}
export function room(w:Thread='all'){s.thread=w;s.staffView='Studio';navigate('Team')}
export function next(){
 const list=s.page==='Today'?queue():pool()
 const t=list.find(t=>t.id!==current()?.id&&pending(t))||list.find(t=>t.id!==current()?.id)
 if(t)selectTask(t)
 else {pos().today='';pos().collapsed=true;sync()}
}
export function saveDraft(task:Task,choice:string,who:Agent,text:string,title:string){
 if(task.done||latest(task)?.state==='Draft')return
 s.drafts.unshift({task:task.id,id:uid(),choice,project:task.project,state:'Draft',text,who,title,time:stamp()})
 task.done=choice;sync()
}
export function notifyReport(d:Draft){
 const account=crew[d.who].account
 const from=byId(d.task)
 if(!d.reply||s.tasks.some(t=>t.draftId===d.id))return
 const report:Task={kind:'Report',id:uid(),title:crew[d.who].name+' · '+d.title.slice(0,24),account,project:d.project,
 projectId:from?.projectId||s.db.campaigns?.find(c=>c.account===account&&c.name===d.project)?.id||'',
 time:stamp(),summary:'Remitted pending review',description:d.reply,origin:from?.id,draftId:d.id}
 s.tasks.unshift(report)
 for(const k of ['all' as const,account]){
 const p=s.pos[k];if(!p.today&&p.tab==='Pending'){p.today=report.id;p.collapsed=false}
 }
}
export function reopenTask(t:Task){
 const d=latest(t)
 if(!d||d.state==='Sent')return
 if(t.kind==='Pitch'){
 const idea=s.db.ideas?.find(x=>x.projectId===t.projectId&&x.title===d.title&&x.stage==='confirmed')
 if(idea)s.db=withdraw(s.db,idea)
 }
 if(d.state!=='Returned')d.state='Withdrawn'
 t.done=undefined;pos().tab='Pending';sync()
}
export function decide(t:Task){
 const variant=s.chosen[t.id]; if(!variant||t.done)return
 const data=angles[variant.charCodeAt(0)-65]
 if(!data)return
 const [title,hook,,plan]=data
 const idea=createIdea(t.account,{title,hook,plan,materials:'First video · '+source},'candidate',{label:source,title:t.title},t.projectId)
 const prior=s.db.ideas?.find(i=>i.projectId===t.projectId&&i.title===title)
 const next=prior?(prior.stage==='confirmed'?withdraw(s.db,prior):s.db):appendIdeas(s.db,[idea])
 const id=prior?.id||idea.id
 s.db=approve(next,next.ideas!.find(i=>i.id===id)!,s.notes[t.id]||'','')
 const req=workRequest(s.db.ideas!.find(i=>i.id===id)!)
 saveDraft(t,'Selected '+variant,req.who!,req.seed.brief,req.seed.title)
}
export function review(t:Task,revise=false){
 const v=s.chosen[t.id],note=s.notes[t.id]?.trim()
 if(!revise&&!v||revise&&!note)return
 const choice=revise?'Back to the modified':'Use '+v+' Version'
 saveDraft(t,choice,'dot',[t.project+' · '+t.title,choice+(!revise&&v?' ('+(v==='A'?'Panorama advanced':'Distance')+')':''),note||'Continue cutting by selected version and return to re-examining. '].join('\n'),t.title)
}
export const selectedTargets=()=>videoIds.filter(id=>s.publication[id].active)
export function issue(id:VideoId){
 const p=s.publication[id]
 if(p.identity!==handles[id]||s.health[id]==='Identity is not valid')return 'Identity is not valid'
 if(s.health[id]!=='Normal')return s.health[id]
 if(!p.data.title?.trim()||!p.data.body?.trim())return 'File Not Completed'
 return ''
}
export const eligible=()=>selectedTargets().filter(id=>!issue(id)&&!['Recorded','Open'].includes(s.publication[id].check))
export function changeHealth(id:ID,state:Health){
 s.health[id]=state
 if(state==='Normal')s.last[id]=stamp()
 if(videoIds.includes(id as VideoId)){
 const p=s.publication[id as VideoId]
 if(p.check==='Open')p.check='To be proofread'
 p.identity=state==='Identity is not valid'?(id==='bl1'?handles.bl2:id==='bl2'?handles.bl1:'Unknown Identity'):handles[id]
 }
 const existing=s.tasks.find(t=>t.account===id&&t.kind==='Error')
 if(state==='Normal'){if(existing)existing.done='Restored'}
 else{
 const partial={title:names(id)+(state==='Login expired'?'Login expired':state),summary:'Reconnect to refresh',done:undefined}
 if(existing)Object.assign(existing,partial)
 else {const p=currentProject(s.db,id)!;s.tasks.push({...partial,id:'error-'+id,kind:'Error',account:id,project:p.name,projectId:p.id,time:stamp()})}
 }
 sync()
}
export const splitExample='Let Hopper get the numbers for this week’s tremors, Grok Bot Let’s re-scalm the beginning of yesterday’s video. '
export const versionExample='Give this to Red B Make a copy of the station number'
export function whoFor(raw:string):Agent|undefined{
 return /Hope|dot/i.test(raw)?'dot':/Haki|gemini/i.test(raw)?'gemini':/grok/i.test(raw)?'grok':undefined
}
export function parsePlan(text:string){
 const chunks=text.split(/[, ,. ; ;\n, ]\s*(?=(?:Please|- Again|Jean|Excuse me)?\s*@?(?:Hope|Haki|grok|gemini|dot))/i).map(s=>s.trim()).filter(Boolean)
 const plans:Plan[]=[]
 for(const part of chunks){
 const who=whoFor(part)||(/Douyin 2/.test(part)?'dot':/RedNote/.test(part)?'gemini':/B\s*Stand by/i.test(part)?'grok':undefined)
 if(!who)return []
 plans.push({who,text:part.replace(/^(?:Please|- Again|Jean|Excuse me)?\s*@?(?:Hope|Haki|grok(?:\s*bot)?|gemini(?:\s*agent)?|dot)\s*/i,'')})
 }
 return plans
}
export function plan(raw:string){
 const q=raw.trim()
 if(!q)return
 const cmd=q.match(/^\/?(?:cil|cli|Studio)(?:\s+([\s\S]+))?$/i)
 if(cmd||/^\/(?:ask|all|chain|review)\s+/i.test(q)){
 const text=cmd?cmd[1]:q
 if(text&&s.rooms.all.text.trim()){ui.err='The contact room has not been finished. Please process it first. ';sync(false);return}
 if(text)s.rooms.all.text=text
 s.command='';room();return
 }
 if(/RedNote/.test(q)&&/B\s*Stand up/i.test(q)&&/Proposed|Version|Publish|Academy/.test(q)){popup('Distribution in natural languages');return}
 const list=parsePlan(q)
 if(!list.length){ui.err='Please write down the person or account, like ”Hop has the data on this week’s tremors.””. ';sync(false);return}
 s.assigned=list;popup('Split Tasks')
}
export function allocate(){
 if(!s.assigned.length||s.assigned.some(p=>!p.text.trim()))return
 for(const p of [...s.assigned].reverse()){
 const account=crew[p.who].account,project=currentProject(s.db,account)!.name
 s.drafts.unshift({id:uid(),task:'',choice:'Separate arrangements',title:p.text.slice(0,32),project,text:p.text,who:p.who,state:'Draft',time:stamp()})
 }
 s.assigned=[];s.command='';s.staffView='Draft mandate';s.member='all';navigate('Team')
}
export function changeOrder(from:string,to:string){
 const old=s.tasks.slice(),i=old.findIndex(t=>t.id===from),j=old.findIndex(t=>t.id===to)
 if(i<0||j<0||i===j)return
 const [row]=s.tasks.splice(i,1);s.tasks.splice(j,0,row)
 toast('Local order adjusted',()=>{const rank=(t:Task)=>old.includes(t)?old.indexOf(t):old.length;s.tasks.sort((a,b)=>rank(a)-rank(b));toast('Sort Undoed')})
}

