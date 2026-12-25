import { Columns2,ArrowRight,ArrowUpRight,Check,ChevronRight,FileCheck2,Flame,History,Maximize2,Play,RotateCcw,TriangleAlert,Undo2 } from 'lucide-react'
import { useLayoutEffect,useRef } from 'react'
import { arc,Avatar,Brand,Empty,episode,media,Note } from './common'
import { AnglePicker } from './Angles'
import { Publish } from './Publish'
import { Delivery } from './Delivery'
import { items,ticketOf } from './dispatch'
import { HeadArt } from './themes/art'
import { angles,changeHealth,crew,current,decide,latest,names,navigate,next,openTask,owner,pool,popup,pos,queue,reopenTask,review,s,saveDraft,selectTask,source,sync,toast,ui,type Task } from './state'
function Head({t,focus}:{t:Task,focus:boolean}){
 const w=owner(t.account)
 const enter=()=>{pos().content=t.id;pos().view='focus';pos().category='All';navigate('Stories')}
 return <div className={'story-head '+(t.id==='debut'?'hero':'')}>
 <HeadArt t={t}/>
 {t.id==='debut'&&<img className="cover" src={arc} draggable={false} alt="Mid-jungle is at the premiere · Example Cover"/>}
 <div className="line crumbs"><Brand id={t.account} size={21}/><b>{names(t.account)}</b><span className="slash">/</span><button className="crumb" onClick={()=>popup('Phased',t.account)}>{t.project}</button></div>
 {!['Error','Report'].includes(t.kind)&&!focus&&<button className="i enlarge" aria-label="Focus mode" title="Focus mode" onClick={enter}><Maximize2/></button>}
 <h2>{t.title}</h2>
 <div className="line signature">{w?<><Avatar who={w} size={22}/><b>{crew[w].name}</b></>:<b>Orbit Desk</b>}<span>{t.id==='debut'?'Submitted '+angles.length+' angles':t.summary}</span><em>·</em><span>{t.time}</span></div>
 {t.id==='debut'&&!t.done&&<Source/>}
 </div>
}
function Source(){
 return <button className="source" onClick={()=>popup('Source')}><Flame size={17}/><b>Source</b><span>{source.split(' · ')[0]}</span><em>·</em><span>Trending #3</span><em>·</em><span>09:42</span><ChevronRight size={15}/></button>
}
function Skip({t}:{t:Task}){
 const n=(s.page==='Today'?queue():pool()).filter(item=>item.id!==t.id).length
 return n?<button className="link sub" onClick={next}>Next<ArrowRight size={16}/></button>:<span/>
}
function Topic({t}:{t:Task}){
 return <>
 <section className="copy topic">
 <AnglePicker t={t}/>
 <label className="note-label topic-note"><span>Additional requirements</span><Note task={t} hint="Add a source, timestamp or detail to keep…"/></label>
 </section>
 <footer className="bar"><Skip t={t}/><div className="line confirm-line"><small>Edit before assigning</small><button className="primary" aria-label="Create draft" onClick={()=>{s.chosen[t.id]||='A';decide(t)}}><span className="active-key" key={s.chosen[t.id]}>{s.chosen[t.id]||'A'}</span>Create draft<ArrowRight/></button></div></footer>
 </>
}
function Clip({t,v}:{t:Task,v:string}){
 const playing=ui.playing===v
 const a=v==='A'
 return <div className={'clip '+(s.chosen[t.id]===v?'on':'')}>
 <div className="reel">
 {playing?<video controls autoPlay playsInline preload="auto" src={episode(v)} aria-label={'Video '+v} onEnded={e=>e.currentTarget.pause()}/>:<button aria-label={'Play '+v+' Version'} onClick={()=>{ui.playing=v;sync(false)}}><img src={media(a?'a':'b')} alt={v+' Board Header'}/><span className="play"><Play fill="white" size={18}/></span><small>0:03</small></button>}
 </div>
 <button className="angle take" aria-label={'Use '+v+' Version and Generate Draft'} onClick={()=>{if(t.done)return;s.chosen[t.id]=v;review(t)}}>
 <span className="line"><span className="letter">{v}</span><b>{a?'Panorama advanced':'Distance'}</b></span>
 <span className="desc">{a?'The first frame is the subject, and we move forward. ':'Pulling away from the high light and finally discovering the shape. '}</span>
 <span className="pick">Use {v} <ArrowRight size={15}/></span>
 </button>
 </div>
}
function Audit({t}:{t:Task}){
 return <>
 <section className="copy">
 <div className="line sect"><h3>Compare opening</h3><button className="link ml" aria-label="Slide comparison" onClick={()=>{ui.playing='';popup('Slide comparison',t.id)}}><Columns2/>Slide comparison</button><button className="link" onClick={()=>popup('Version Record',t.id)}><History/>Versions and Comments</button></div>
 <div className="options">{['A','B'].map(v=><Clip key={v} {...{t,v}}/>)}</div>
 <label className="note-label">Note to the editor <small>Required when returning a cut</small><Note task={t} hint="For example, keep the first frame and move it closer and slow…"/></label>
 </section>
 <footer className="bar"><span className="dim">Use or return draft only, confirm before sending</span><button className="link sub" onClick={()=>{if(!s.notes[t.id]?.trim()){toast('Please write where you need to change it');document.querySelector<HTMLTextAreaElement>('.note')?.focus()}else review(t,true)}}><Undo2/>Back to the modified</button></footer>
 </>
}
function PostDecision({t}:{t:Task}){
 const d=latest(t),draft=d?.state==='Draft'
 return <>
 <section className="copy">
 <div className="outcome"><FileCheck2/><div><h3>{t.done}</h3><span className={draft?'ticket-line':undefined}>{draft?'Generates draft task, not yet sent. Request return: '+items(ticketOf(d!)).join(', ')+'. ':d?.state||'The decision is saved in the Example Workspace. '}</span></div><button className="link ml" onClick={()=>popup('Version Record',t.id)}><History/>Records</button></div>
 {d&&<><div className="line sect"><Avatar who={d.who}/><b>Here {crew[d.who].name}</b><span>{names(crew[d.who].account)}</span></div>
 {t.kind==='Review'&&d.state==='Draft'?<textarea aria-label="Draft feedback" maxLength={3000} className="letterbody" rows={5} value={d.text} onChange={e=>{d.text=e.target.value;sync()}}/>:<div className="letterbody">{d.text}</div>}{d.reply&&<p className="quote">{d.reply}</p>}</>}
 {t.id==='debut'&&<Source/>}
 {d&&!draft&&d.state!=='Sent'&&<div className="line wrap"><button className="link" onClick={()=>reopenTask(t)}><RotateCcw/>Choose again</button></div>}
 </section>
 {/* A draft is not sent yet, so reviewing it is the next step, not moving on. */}
 {draft?<footer className="bar"><div className="line"><Skip t={t}/><button className="link sub" onClick={()=>{reopenTask(t);selectTask(t,false)}}><RotateCcw/>Choose again</button></div><button className="primary" onClick={e=>{if(e.detail<2)popup('Draft',d!.id)}}>Check draft<ArrowRight/></button></footer>:
 <footer className="bar"><span className="dim">{s.page==='Today'?'But look back at ”processed”':'Sync with Today'}</span><div className="line wrap">{d&&<button className="ghost" onClick={()=>popup('Draft',d.id)}>{d.state==='Returned'?'View Return':'Check draft'}<ArrowUpRight/></button>}<button className="primary" onClick={next}>Next<ArrowRight/></button></div></footer>}
 </>
}
function Other({t}:{t:Task}){
 const w=owner(t.account),error=t.kind==='Error'
 return <>
 <section className="copy">
 {error?<><div className="outcome issue"><TriangleAlert/><div><h3>{s.health[t.account]}</h3><span>Last sync successful · {s.last[t.account]}</span></div></div>
 <p>The update and distribution of the account has been suspended, and the rest of the accounts are not affected. </p></>:
 <><h3>{t.kind==='Report'?'Report Body':'Inspiring notes'}</h3><div className="quote">{t.description}</div>
 {t.id==='weekly'&&<button className="link" onClick={()=>openTask('debut')}>View this selection<ArrowUpRight/></button>}
 {t.draftId&&<div className="line wrap"><button className="link" onClick={()=>popup('Draft',t.draftId!)}>Reconcile original task<ArrowUpRight/></button>{t.origin&&<button className="link ml" onClick={()=>openTask(t.origin!)}>Back to the original content<ArrowUpRight/></button>}</div>}
 <label className="note-label">Additional observations<Note task={t} hint="What should the editor check next?"/></label></>}
 </section>
 <footer className="bar"><Skip t={t}/>{error?<button className="primary" onClick={()=>changeHealth(t.account,'Normal')}>Simulates restoration sync</button>:<div className="line wrap">{t.kind==='Report'&&<button className="ghost" onClick={()=>{t.done='Read';sync()}}>Mark as Read</button>}
 {w?<button className="primary" onClick={()=>saveDraft(t,'Follow-up scheduled',w,[t.title,t.description,s.notes[t.id]].filter(Boolean).join('\n'),t.title)}>Generate follow-up draft<ArrowRight/></button>:<button className="primary" onClick={()=>{t.done='Rear';sync()}}>Confirming stay</button>}</div>}</footer>
 </>
}
export function Decision({focus=false}:{focus?:boolean}){
 const t=current(),ref=useRef<HTMLDivElement>(null)
 const key=s.page+'-'+s.scope+'-'+t?.id+'-'+focus
 useLayoutEffect(()=>{if(ref.current)ref.current.scrollTop=s.at[key]||0},[key])
 if(!t||pos().collapsed)return <div className="detail blank"><Empty title={t?'Details are closed':'No To-dos Currently'} text={t?'Select a left task, or press Enter Continue. ':'Unfinished input reserved. '}>{t?<button className="ghost" onClick={()=>selectTask(t)}>Keep it going</button>:<button className="ghost" onClick={()=>navigate('Stories')}>View Contents</button>}</Empty></div>
 return <article className={'detail '+(focus?'focused':'')} id="detail" aria-label="Task details" key={key}>
 <div className="decision" ref={ref} onScroll={e=>{s.at[key]=e.currentTarget.scrollTop}}>
 <Head t={t} focus={focus}/>
 {t.kind==='Publish'?<Publish/>:t.kind==='Report'&&t.draftId?<Delivery t={t} skip={<Skip t={t}/>}/>:t.done?<PostDecision t={t}/>:t.kind==='Pitch'?<Topic t={t}/>:t.kind==='Review'?<Audit t={t}/>:<Other t={t}/>}
 </div>
 </article>
}
