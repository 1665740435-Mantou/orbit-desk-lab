import {accounts,at,dateStr,hotPlatforms,uid,type Brief,type Campaign,type ID,type Store,type Idea} from './model'

// Changing the current project is always a user action. Dates are editorial planning dates.
export const stateName={current:'Current period',plan:'Planned',past:'Prior period'}
export const projectList=(db:Store,a:ID)=>(db.campaigns||[]).filter(x=>x.account===a)
 .sort((x,y)=>Number(y.state==='current')-Number(x.state==='current')||y.start.localeCompare(x.start)||y.updated-x.updated)
export const currentProject=(db:Store,a:ID)=>db.campaigns?.find(p=>p.account===a&&p.state==='current')
export const findProject=(db:Store,a:ID,id?:string)=>id?db.campaigns?.find(p=>p.account===a&&p.id===id):undefined
export const projectFor=(db:Store,i:Idea)=>i.stage==='confirmed'?i.history.at(-1)?.project:findProject(db,i.account,i.projectId)
export const roleFor=(db:Store,a:ID)=>currentProject(db,a)?.name||db.directions?.[a]?.focus||accounts[a].role
export const period=(p:Brief)=>p.start+(p.end?' to '+p.end:' Get up')
export const projectTitle=(p:Campaign)=>stateName[p.state]+' · '+p.name+' ('+p.start+')'
export const scopeOf=(db:Store,a:ID)=>currentProject(db,a)?.id||'*'
export const inScope=(i:Idea,scope:string)=>scope==='*'||(i.projectId||'')===scope
export function brief(p:Campaign):Brief{
 const {state,created,updated,jobs,...b}=p
 return {...b,sources:[...b.sources]}
}
export function blankBrief(account:ID,today=dateStr(),copy?:Campaign):Brief{
 const start=copy?.end&&copy.end>=today&&copy.end<'9999-12-31'?at(copy.end,1):today
 return {...(copy?brief(copy):{account,name:'',intent:'',audience:'',form:'',angle:'Free Choice',include:'',exclude:'',sources:[...hotPlatforms]}),id:uid(),start,end:''}
}
export function describe(p:Brief){
 return ['Current project　'+p.name+' ('+period(p)+')',p.intent&&'Focus for the period　'+p.intent,
  p.audience&&'This is the audience　'+p.audience,[p.angle==='Free Choice'?'':p.angle,p.form].filter(Boolean).join(' · '),
  p.include&&(p.requireAll?'And I’m concerned　':'Focus on the subject　')+p.include,p.exclude&&'Avoid the subject　'+p.exclude].filter(Boolean).join('\n')
}
function verify(db:Store,b:Brief,previous?:Campaign){
 const v=db.campaigns?.find(p=>p.id===b.id)
 if((!previous&&v)||(previous&&(!v||v.account!==b.account||previous.id!==v.id||v.updated!==previous.updated)))throw Error('The project has changed. Please reopen. ')
 const valid=(s:string)=>/^\d{4}-\d\d-\d\d$/.test(s)&&at(s)===s
 if(!b.name.trim())throw Error('Please fill in the name of the project for the current period. ')
 if(!valid(b.start)||b.end&&!valid(b.end))throw Error('Check current date. ')
 if(b.end&&b.start>b.end)throw Error('End date cannot be earlier than start date. ')
 if(!b.sources.length)throw Error('Please select at least one hot spot source. ')
}
export function saveProject(db:Store,b:Brief,state:Campaign['state'],previous?:Campaign,expected?:string):Store{
 verify(db,b,previous)
 const old=currentProject(db,b.account)
 if(expected!==undefined&&expected!==(old?.id||''))throw Error('Current project is switched, please re-check. ')
 const now=Date.now(),updated=Math.max(now,(previous?.updated||0)+1)
 const value:Campaign={...b,...(previous?.jobs?{jobs:previous.jobs}:{}),name:b.name.trim(),state,created:previous?.created??now,updated}
 const list=(db.campaigns||[]).filter(p=>p.id!==b.id).map(p=>
  state==='current'&&p.state==='current'&&p.account===b.account?{...p,state:'past' as const,updated:Math.max(now,p.updated+1)}:p)
 return {...db,campaigns:[value,...list]}
}
export function editProjectState(db:Store,project:Campaign,state:Campaign['state'],expected?:string){
 return saveProject(db,brief(project),state,project,expected)
}
// Only the local task reference is retained. Replies and credentials aren't copied to the business database.
export function rememberTask(db:Store,a:ID,projectId:string,job:string):Store{
 const p=findProject(db,a,projectId)
 if(!p||!job||db.campaigns?.some(c=>c.jobs?.includes(job)))throw Error('Could not close temporary folder: %s. ')
 return {...db,campaigns:db.campaigns?.map(x=>x.id===p.id?{...x,jobs:[...x.jobs||[],job],updated:Math.max(x.updated+1,Date.now())}:x)}
}
export function taskProject(db:Store,a:ID,job:string){
 const assigned=db.campaigns?.find(p=>p.account===a&&p.jobs?.includes(job))
 if(assigned)return assigned.id
 for(const idea of db.ideas||[]){
  if(idea.account!==a)continue
  const old=idea.history.find(h=>h.jobId===job)
  if(old)return old.project?.id||''
 }
 return ''
}
export function periodStatus(p:Brief,day=dateStr()){
 return p.end&&p.end<day?'Due':p.start>day?'Not started':p.end===day?'Due today':''
}
export function words(text:string){
 return [...new Set(text.normalize('NFKC').split(/[\s,, , ;; |｜/／#]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))]
}
let segmenter:Intl.Segmenter|undefined
const skipWords=new Set(words('We’re This What How’s that Once Together Everybody The audience Introduction Newcomer Today Series Video Next Projects Planned Stories Current period Shoot Topic A week Every day Share Attention Some Do it Pitch Hot Trends Live min Academy Retrospective One Works Column Introduction After First Second About Analysis Practice'))
export function inferTerms(text:string){
 const clean=text.normalize('NFKC').toLowerCase()
 if(!Intl.Segmenter)return words(clean).filter(s=>!skipWords.has(s)).slice(0,10)
 segmenter??=new Intl.Segmenter('zh',{granularity:'word'})
 const list=Array.from(segmenter.segment(clean)).filter(x=>x.isWordLike).map(x=>x.segment)
 return [...new Set(list.filter(s=>s.length>1&&!skipWords.has(s)&&!/^(\d+|Article.Period|.min|.{1,2}days)$/.test(s)))].slice(0,12)
}
export function projectTerms(p:Brief){
 const exact=words(p.include)
 return exact.length?exact:inferTerms(p.name+' '+p.intent.slice(0,96))
}
export function includesWord(haystack:string,term:string){
 const title=haystack.normalize('NFKC').toLowerCase(),key=term.normalize('NFKC').toLowerCase()
 if(!key)return false
 if(!/^[a-z0-9]+$/i.test(key))return title.includes(key)
 // Do not match AI in 'rain', T1 in T10 or CAD in 'arcade'. Check every occurrence.
 const edge=/^[a-z]+$/.test(key)?/[a-z]/i:/[a-z0-9]/i
 let i=title.indexOf(key)
 while(i>=0){
  if(!edge.test(title[i-1]||'')&&!edge.test(title[i+key.length]||''))return true
  i=title.indexOf(key,i+1)
 }
 return false
}
export const displayTerm=(v:string)=>v.match(/^[a-z0-9]{1,4}$/)?v.toUpperCase():v
