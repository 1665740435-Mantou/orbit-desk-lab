// Handing work out and taking it back: the four-part ticket, the completeness
// check, overdue reminders and the weekly tally.
import { close,crew,popup,s,source,stamp,sync,toast,uid,type Agent,type Draft,type Task,type Ticket } from './state'

export const LATE=4*3600e3
export const items=(t:Ticket)=>t.deliver.split(/[, , ,;; \n]+/).map(v=>v.trim()).filter(Boolean)

export function ticketOf(d:Draft):Ticket{
 if(d.ticket)return d.ticket
 if(d.choice.startsWith('Selected'))return {goal:'A reviewable version of the production programme by selected topics',deliver:'Development of ideas, additional materials, expected delivery time',use:d.project+' Project description, video of the premiere, hotspot source ('+source+')',never:'No release, no transfer material; no time code and data without verification can be concluded'}
 if(d.choice.startsWith('Use')||d.choice==='Back to the modified')return {goal:'Keep changing the picture, as the boss says',deliver:'We’ve changed the place, the description, and the boss’s confirmation',use:'A, B Two sample pieces and comments on the present review',never:'not publishing;not changing the direction of the already established version'}
 return {goal:d.title,deliver:'Practices, materials required, next steps',use:d.project+' Project information',never:'No publication, no money; no boss first'}
}
export function ready(d:Draft){const t=ticketOf(d);return !!d.text.trim()&&!!t.goal.trim()&&items(t).length>0}
export const ticketText=(t:Ticket)=>['[Sending notes]','Objective: '+t.goal,'Return: '+items(t).join(', ')+' (Each individual line is written as ”Project: Content””)','Available information: '+(t.use.trim()||'Use only this article'),'Can’t do it: '+(t.never.trim()||'No additional restrictions')].join('\n')

/** What came back, split by the item names the ticket asked for. */
export function delivered(d:Draft){
 const wanted=items(ticketOf(d)),parts:Record<string,string>={}
 let open=''
 for(const line of (d.reply||'').split('\n')){
  const m=line.match(/^\s*([^:: ]{1,24})[:: ]\s*(.*)$/)
  if(m&&wanted.includes(m[1].trim())){open=m[1].trim();parts[open]=m[2]}
  else if(open)parts[open]+='\n'+line
 }
 return wanted.map(name=>({name,text:(parts[name]||'').trim()}))
}

const all=()=>[...s.drafts,...s.past]
export const findDraft=(id:string)=>all().find(d=>d.id===id)

const lost=(d:Draft)=>d.state==='Failed'||d.state==='Stopped'||d.state==='Sent'&&!!d.sentAt&&Date.now()-d.sentAt>LATE
/** Sent work that has not come back and that nobody has dealt with yet. */
export const chase=()=>all().filter(d=>!d.verdict&&lost(d)&&(s.scope==='all'||crew[d.who].account===s.scope))
export const why=(d:Draft)=>d.state==='Failed'?'Sending failed, no return':d.state==='Stopped'?'The stop is stopped. No return':'Send '+Math.floor((Date.now()-d.sentAt!)/3600e3)+' I didn’t return it in hours'

export const late=(d:Draft)=>d.state==='Failed'?'Failed':d.state==='Stopped'?'Stop':Math.floor((Date.now()-d.sentAt!)/3600e3)+' hours overdue'

export function week(){
 const since=Date.now()-7*864e5,list=all().filter(d=>d.sentAt&&d.sentAt>=since)
 return (Object.keys(crew) as Agent[]).map(who=>{
  const mine=list.filter(d=>d.who===who)
  return {who,sent:mine.length,back:mine.filter(d=>d.state==='Returned').length,ok:mine.filter(d=>d.verdict==='Accept').length,
   returned:mine.filter(d=>d.verdict==='Return'),late:mine.filter(d=>lost(d)||d.verdict==='Give up'||d.verdict==='Reassignment')}
 })
}

// A new round is always a fresh draft: nothing goes out until it is previewed.
const again=(d:Draft,text:string):Draft=>({id:uid(),task:d.task,choice:d.choice,project:d.project,who:d.who,title:d.title,ticket:{...ticketOf(d)},state:'Draft',time:stamp(),text})

export function accept(t:Task,d:Draft){d.verdict='Accept';d.reason=undefined;t.done='Received';t.summary='I’m back. I’m taking it';sync()}
export function unaccept(t:Task,d:Draft){d.verdict=undefined;t.done=undefined;t.summary='Remitted pending review';sync()}
// The next step after taking a piece of work, with a ticket of its own.
export function followUp(t:Task,d:Draft){
 let next=s.drafts.find(v=>v.task===t.id&&v.state==='Draft')
 if(!next){next={...again(d,[t.title,d.reply,s.notes[t.id]].filter(Boolean).join('\n').slice(0,5200)),task:t.id,choice:'Follow-up scheduled',ticket:undefined};s.drafts.unshift(next);sync()}
 popup('Draft',next.id)
}
export function sendBack(t:Task,d:Draft){
 const lack=d.ticket?delivered(d).filter(v=>!v.text).map(v=>v.name):[]
 const reason=s.notes[t.id]?.trim()||(lack.length?'Not available“'+lack.join('”“')+'”':'')
 if(!reason){toast('Please write down the reasons for the return');document.querySelector<HTMLTextAreaElement>('.note')?.focus();return}
 d.verdict='Return';d.reason=reason;t.done='Returned';t.summary='Returned. Returned'
 const next=again(d,('Please update the previous edition: '+reason+'\n\n'+d.text.replace(/^Please update the previous edition: .*\n+/,'')).slice(0,5200))
 s.drafts.unshift(next);popup('Draft',next.id)
}
export function redispatch(d:Draft){const next=again(d,d.text);d.verdict='Reassignment';s.drafts.unshift(next);popup('Draft',next.id)}
export function drop(d:Draft){d.verdict='Give up';d.state='Withdrawn';close()}
