import { ArrowRight,ArrowUpRight,Check,CircleAlert,RotateCcw,SendHorizontal,UserCheck } from 'lucide-react'
import { useState,type ReactNode } from 'react'
import { askReview } from './chat'
import { Avatar,Modal } from './common'
import { accept,delivered,findDraft,followUp,sendBack,ticketOf,ticketText,unaccept } from './dispatch'
import { close,crew,names,openTask,people,popup,s,sync,ui,type Agent,type Draft,type Task,type Ticket } from './state'

const labels:[keyof Ticket,string][]=[['goal','Objective'],['deliver','Give back what'],['use','Available information'],['never','Nothing']]

export function TicketView({d}:{d:Draft}){
 const t=ticketOf(d)
 return <dl className="ticket read" aria-label="Sending notes">{labels.map(([k,label])=><div key={k}><dt>{label}</dt><dd>{t[k]||'Not completed'}</dd></div>)}</dl>
}
export function TicketForm({d}:{d:Draft}){
 const t=ticketOf(d)
 return <div className="ticket" role="group" aria-label="Sending notes">{labels.map(([k,label])=><label key={k}>{label}{k==='deliver'&&<small>We’ll split up with the ”Don”</small>}
  <textarea aria-label={label} rows={2} maxLength={400} value={t[k]} onChange={e=>{d.ticket={...ticketOf(d),[k]:e.target.value};sync()}}/></label>)}</div>
}

/** A returned piece of work: was everything handed in, and do we take it? */
export function Delivery({t,skip}:{t:Task,skip:ReactNode}){
 const d=findDraft(t.draftId!)
 if(!d)return <><section className="copy"><div className="quote">{t.description}</div></section><footer className="bar">{skip}</footer></>
 // Work sent before tickets existed has no items to check against.
 const parts=d.ticket?delivered(d):[],lack=parts.filter(v=>!v.text),reviewing=d.review?.state==='Sent'
 return <>
 <section className="copy delivery">
  {parts.length?<div className={'tally '+(lack.length?'short':'')}>{lack.length?<CircleAlert/>:<Check/>}<div>
   <h3>{lack.length?'Return '+(parts.length-lack.length)+' / '+parts.length+'  items':parts.length+' I’ve returned the item'}</h3>
   <span>{t.done?t.done+(d.reason?' · '+d.reason:''):lack.length?'Not available“'+lack.map(v=>v.name).join('”“')+'”':'Just check if it’s all there. You decide if it’ll be okay. '}</span></div></div>:null}
  {parts.length?<dl className="checks">{parts.map(v=><div key={v.name} className={v.text?'':'miss'}><dt>{v.name}</dt><dd>{v.text||'No return'}</dd></div>)}</dl>:null}
  {lack.length===parts.length&&<div className="quote">{d.reply}</div>}
  {d.review&&<div className="second" aria-live="polite"><div className="line"><Avatar who={d.review.who}/><b>{crew[d.review.who].name} Review</b><small>{reviewing?'Review ongoing':d.review.state}</small></div>
   <p>{d.review.text||(reviewing?'Reading the draft…':'No review opinion received this time. ')}</p></div>}
  <div className="line wrap">
   {!t.done&&<button className="link" disabled={ui.busy} onClick={()=>popup('Please review',d.id)}><UserCheck/>{d.review?'Re-review':'Request another review'}</button>}
   <button className="link" onClick={()=>popup('Draft',d.id)}>Reconcile original task<ArrowUpRight/></button>
   {t.origin&&<button className="link ml" onClick={()=>openTask(t.origin!)}>Back to the original content<ArrowUpRight/></button>}
  </div>
  {!t.done&&<label className="note-label">Reasons for return<small>{lack.length?'If you do not fill in, return it as a missing item':'You must fill it in when you return it'}</small>
   <textarea className="note" aria-label="Reasons for return" rows={2} maxLength={700} placeholder="For example, the time code is not given…" value={s.notes[t.id]||''} onChange={e=>{s.notes[t.id]=e.target.value;sync()}}/></label>}
 </section>
 <footer className="bar">{skip}{t.done?d.verdict==='Accept'?<div className="line wrap"><button className="link" onClick={()=>unaccept(t,d)}><RotateCcw/>Undo the take</button><button className="ghost" onClick={()=>followUp(t,d)}>Generate follow-up draft<ArrowRight/></button></div>:<span className="dim">But look back at ”processed”</span>:lack.length?
  <div className="line wrap"><button className="ghost" onClick={()=>accept(t,d)}>Take it as it is</button><button className="primary" onClick={()=>sendBack(t,d)}>Back to completion<ArrowRight/></button></div>:
  <div className="line wrap"><button className="ghost" onClick={()=>sendBack(t,d)}>Back to supplement</button><button className="primary" onClick={()=>accept(t,d)}>Accept<Check/></button></div>}</footer>
 </>
}

export function ReviewDialog(){
 const d=findDraft(ui.arg)!,others=people.filter(w=>w!==d.who)
 const [who,setWho]=useState<Agent>(others[0])
 return <Modal title="Request another review" foot={<><button className="ghost" onClick={close}>Cancel</button><button className="primary" disabled={ui.busy} onClick={()=>askReview(d,who)}>Confirm Simulation Send<SendHorizontal/></button></>}>
  <div className="who-pick">{others.map(w=><button key={w} aria-pressed={who===w} onClick={()=>setWho(w)}><Avatar who={w}/><div><strong>{crew[w].name}</strong><small>{names(crew[w].account)}</small></div><span className="tick"><Check/></span></button>)}</div>
  <p>The draft is {crew[d.who].name} It’s written. It can’t be reviewed by itself. {crew[who].name} We’ll get it: </p>
  <div className="letterbody">{ticketText(ticketOf(d))+'\n\n[Return content]\n'+d.reply}</div>
  <small>Only local presentation seats. No real employee or platform connected. </small>
 </Modal>
}
