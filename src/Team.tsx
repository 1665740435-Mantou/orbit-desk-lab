import { ArrowRight,ArrowUp,ArrowUpRight,ChevronDown,ChevronRight,FileText,Lock,MessageSquare,Plus,SendHorizontal,Settings2,Square,SquareTerminal,UsersRound } from 'lucide-react'
import { useLayoutEffect,useRef } from 'react'
import { contextFor,formatScope,hasCLI,roomLog,sendTurn,stop } from './chat'
import { duties,Avatar,Empty,Faces,Modal,PeoplePicker,StepButtons,Title } from './common'
import { week,why } from './dispatch'
import { byId,close,crew,currentProject,names,openTask,people,popup,room,s,stamp,sync,ui,whoFor,type Agent,type Message,type Mode,type Room as RoomState,type Thread } from './state'
const headings=['Studio','Staff Progress','Draft mandate','Weekly reports'] as const
const threadName=(w:Thread)=>w==='all'?'Multi-person collaboration':crew[w].name
export function Team(){
 const chat=s.staffView==='Studio',thread=chat?s.thread:s.member
 return <main className="team">
 <Title head="Team" sub="Collaboration and follow-up"><StepButtons label="Team View" items={[...headings]} active={s.staffView} choose={v=>{s.staffView=v as typeof s.staffView;sync()}}/><button className="ghost" onClick={()=>popup('Assign')}><Plus/>Assign</button></Title>
 <div className="teamgrid">
 <aside className="roster" data-glide=".member[aria-pressed=true]">
 <h4>{chat?'Session':'Check with the owner'}</h4>
 {(['all',...people] as Thread[]).map(k=>{
 const selected=k===thread
 return <button key={k} className="member" aria-pressed={selected} onClick={()=>{if(chat)room(k);else {s.member=k;sync()}}}>
 {k==='all'?<span className="everyone"><UsersRound size={18}/></span>:<Avatar who={k} size={34}/>}
 <div><strong>{k==='all'&&!chat?'All employees':threadName(k)}</strong><small>{k==='all'?'3 Staff':names(crew[k].account)+' · '+duties[k]}</small></div>
 {roomLog(k).some(m=>m.state==='Sent'&&m.who!=='me')&&<span className="dot ml"/>}</button>
 })}
 <div className="cli-help"><SquareTerminal/><b>{hasCLI?'Local CLI':'Offline demo'}</b><small>All three are illustrative roles, responding by local rules. No external model is connected. </small><button className="link" onClick={()=>popup('Command description')}>View Commands<ChevronRight/></button></div>
 </aside>
 {chat?<Chat key={thread}/>:s.staffView==='Staff Progress'?<Progress/>:s.staffView==='Weekly reports'?<Weekly/>:<Drafts/>}
 </div>
 </main>
}
function Progress(){
 return <section className="staff-panel">
 {people.filter(w=>s.member==='all'||w===s.member).map(w=>{
 const a=crew[w].account
 const drafts=s.drafts.filter(d=>d.who===w)
 const tasks=s.tasks.filter(t=>t.account===a&&!t.archived&&!t.custom)
 return <div className="staff-card" key={w}>
 <div className="line"><Avatar who={w} size={38}/><div><h3>{crew[w].name} <span className="duty">{duties[w]}</span></h3><small>{names(a)} · {currentProject(s.db,a)?.name}</small></div><button className="ghost ml" onClick={()=>room(w)}><MessageSquare/>Dialogue</button></div>
 <p>To be answered {drafts.filter(d=>d.state==='Sent').length}　Returned {drafts.filter(d=>d.state==='Returned').length}　Draft {drafts.filter(d=>d.state==='Draft').length}</p>
 {tasks.map(t=><button key={t.id} className="feed" onClick={()=>openTask(t.id)}><span>{t.time}</span><b>{t.title}</b><span className="ml">{t.done||t.summary}</span><ChevronRight/></button>)}
 {drafts.map(d=><button key={d.id} className="feed" onClick={()=>d.task?openTask(d.task):popup('Draft',d.id)}><span>{d.time}</span><b>{d.title}</b><span className="ml">{d.state}</span><ChevronRight/></button>)}
 </div>
 })}
 </section>
}
function Drafts(){
 const list=s.drafts.filter(t=>s.member==='all'||s.member===t.who)
 return <section className="staff-panel"><div className="line"><h2>Draft task and return</h2><span className="dim">{list.length}  entries</span></div>
 {list.map(d=><button className="draft-card" key={d.id} onClick={()=>popup('Draft',d.id)}>
 <div className="line"><Avatar who={d.who}/><b>{crew[d.who].name}</b><span>{d.project}</span><span className="ml">{d.time}</span><b className={d.state==='Failed'?'warning':'accent'}>{d.state}</b></div>
 <strong>{d.title}</strong><p>{d.reply||d.text}</p></button>)}
 {!list.length&&<Empty title="No drafts available" text="After the selection, the opening or the direct scheduling of the work, the draft will remain here. "><button className="ghost" onClick={()=>popup('Assign')}>Assign</button></Empty>}
 </section>
}
function Weekly(){
 const rows=week().filter(r=>s.member==='all'||s.member===r.who)
 const sum=(f:(r:typeof rows[number])=>number)=>rows.reduce((n,r)=>n+f(r),0)
 return <section className="staff-panel weekly">
 <div className="line"><h2>Lately 7 days</h2><span className="dim">An illustrative record</span></div>
 <p className="week-sum">Send {sum(r=>r.sent)} Single, return {sum(r=>r.back)} Take it {sum(r=>r.ok)} Single, back {sum(r=>r.returned.length)} Single, {sum(r=>r.late.length)} I didn’t return the list. </p>
 {rows.map(r=><div className="staff-card week" key={r.who} data-week={r.who}>
  <div className="line"><Avatar who={r.who} size={34}/><div><h3>{crew[r.who].name}</h3><small>{names(crew[r.who].account)}</small></div></div>
  <dl>{[['Send',r.sent],['Return',r.back],['Accept',r.ok],['Return',r.returned.length],['No, I didn’t',r.late.length]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  {r.returned.map(d=><button key={d.id} className="feed" onClick={()=>popup('Draft',d.id)}><b>{d.title}</b><span className="ml">Return: {d.reason}</span><ChevronRight/></button>)}
  {r.late.map(d=><button key={d.id} className="feed" onClick={()=>popup('Draft',d.id)}><b>{d.title}</b><span className="ml">{d.verdict==='Reassignment'?'Reassigned':d.verdict==='Give up'?'Withdrawn':why(d)}</span><ChevronRight/></button>)}
 </div>)}
 </section>
}
function ChatMessage({m}:{m:Message}){
 const me=m.who==='me'
 function capture(){
 if(m.who==='me'||!m.text.trim())return
 const w=m.who,a=crew[w].account,task=byId(m.ref||'')
 const ref=task?.account===a?task:undefined
 const id='chat-'+m.id
 if(!s.drafts.some(d=>d.id===id))s.drafts.unshift({id,who:w,choice:'Discussion follow-up',title:'Discussion follow-up · '+m.text.slice(0,22),project:ref?.project||currentProject(s.db,a)!.name,task:ref?.id||'',state:'Draft',time:stamp(),text:'Please return a copy of the first draft ready for review, in accordance with this recommendation. \n\n'+m.text})
 popup('Draft',id)
 }
 return <div className={'msg '+(me?'mine':'')}><Avatar who={m.who} size={32}/><div className="words">
 <div className="line"><b>{m.who==='me'?'I’m':crew[m.who].name}</b><small>{m.stamp} · {m.state==='Sent'&&!me?'Reply':m.state}</small></div>
 <div className="bubble">{m.text||(m.state==='Failed'?'No response received. ':m.state==='Stopped'?'Reply stopped. ':'Organisation…')}</div>
 {me&&<small>{m.targets.map(w=>crew[w].name).join(', ')} · {m.scope}</small>}
 {m.ref&&me&&<button className="link" onClick={()=>openTask(m.ref!)}>Back to the original content<ArrowUpRight/></button>}
 {me&&m.info&&<details><summary>Actual shared content</summary><p>{m.info}</p></details>}
 {!me&&m.state==='Returned'&&<div className="line wrap"><button className="link" onClick={capture}><FileText/>{s.drafts.some(d=>d.id==='chat-'+m.id)?'View Tasks':'Convert to Draft Task'}</button>{m.info&&<small>{m.info}</small>}</div>}
 {m.state==='Failed'&&!me&&<button className="link" onClick={()=>{const q=s.messages.find(x=>x.turn===m.turn&&x.who==='me');room(m.who as Agent);s.rooms[s.thread].text=q?.text||'';sync()}}>Try again separately after the original is retrieved</button>}
 </div></div>
}
function setMembers(r:RoomState,list:Agent[]){
 r.members=list
 if(list.length<3&&r.mode==='Two analysts and one editor'||list.length<2)r.mode='Panel'
 r.sharing='This message only'
 sync()
}
export function compose(){
 const r=s.rooms[s.thread];if(ui.busy)return
 const q=r.text.trim()
 if(!q)return
 const m=q.match(/^\/?(?:cli|cil)(?:\s+(.*))?$/i)
 if(m&&!m[1]||/^\/help$/i.test(q)){popup('Command description');return}
 if(m?.[1])r.text=m[1]
 if(/^\/(ask|all|chain|review)\s/i.test(r.text)){
 const [tag,...parts]=r.text.split(/\s+/),text=parts.join(' ')
 const who=whoFor(text)
 if(tag.toLowerCase()==='/ask'&&!who){ui.roomError='Please specify the employees you want to talk to. ';sync(false);return}
 const prev=s.thread
 s.thread=tag.toLowerCase()==='/ask'?who!:'all'
 const dest=s.rooms[s.thread]
 if(dest!==r&&dest.text.trim()){s.thread=prev;ui.roomError='The target session has not been completed. Please process the message first. ';sync(false);return}
 if(dest!==r)r.text=''
 setMembers(dest,s.thread==='all'?people.slice():[s.thread])
 dest.sharing='This message only';dest.mode=tag.toLowerCase()==='/chain'?'Sequential':tag.toLowerCase()==='/review'?'Two analysts and one editor':'Panel'
 dest.text=tag.toLowerCase()==='/ask'?text.replace(/^@?(grok(?:\s*bot)?|Hope|Haki|dot|gemini)\s+/i,''):text
 }
 const selected=s.rooms[s.thread]
 if(selected.members.length===0){popup('Collaboration Settings');return}
 if(selected.sharing!=='This message only'&&!contextFor(selected,s.thread)){ui.roomError='This group has not yet had a full conversation in the last round. Please adjust the scope of the sharing. ';sync(false);return}
 ui.roomError='';popup('Checking messages')
}
function Chat(){
 const r=s.rooms[s.thread],log=roomLog(s.thread),ref=useRef<HTMLDivElement>(null)
 const follow=useRef(true)
 const extent=log.reduce((n,m)=>n+m.text.length+(m.state==='Returned'?1:0),0)
 useLayoutEffect(()=>{if(follow.current&&ref.current)ref.current.scrollTop=ref.current.scrollHeight},[log.length,extent,ui.busy])
 const multi=s.thread==='all'
 return <section className="chat panel">
 <header><div className="line"><span className="signal"/><h2>{threadName(s.thread)}</h2><span className="dim">{hasCLI?'Local CLI Simulate':'Browser Simulation'}</span></div>
 <div className="line"><Faces list={r.members}/><button className="ghost" onClick={()=>popup('Collaboration Settings')}><Settings2/>{multi?'Participation and sharing':'Share Scope'}</button></div></header>
 <div ref={ref} className="messages" role="log" onScroll={e=>{const el=e.currentTarget;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<65}}>
 {!log.length?<div className="chat-zero"><div className="orbit-glyph mini" aria-hidden="true"><div><i/><i/><i/></div><SquareTerminal size={28}/></div><h2>{multi?'We’ll discuss this together':'and'+threadName(s.thread)+'Separate discussion'}</h2>
 <p>{multi?'Choose the participants and check what everyone sees before sending them. ':names(crew[s.thread as Agent].account)+' · Save dialogue records separately'}</p>
 {multi&&<PeoplePicker members={r.members} change={list=>setMembers(r,list)}/>}
 {multi&&r.members.length>1&&<div className="flow-setup"><StepButtons items={r.members.length>2?['Panel','Sequential','Two analysts and one editor']:['Panel','Sequential']} label="Modalities for this round of collaboration" active={r.mode} choose={mode=>{r.mode=mode as Mode;sync()}}/>
  <div className="line wrap" key={r.mode+r.members.join()} aria-live="polite">
  {r.members.map((m,i)=><span key={m}>{i>0&&(r.mode==='Sequential'||r.mode==='Two analysts and one editor'&&i===2?<ArrowRight size={14}/>:<Plus size={12}/>)}{crew[m].name}{i===2&&r.mode==='Two analysts and one editor'?'Final script':''}</span>)}
  </div></div>}
 <div className="line wrap suggestions">{(multi?['How can you start the first show?','Give me three twilights','Report on progress this week']:s.thread==='gemini'?['Give me three twilights','What’s on the cover?']:s.thread==='dot'?['What’s the first of the two?','Collating Data for the Week']:['How’s the first video coming?','Collating Data for the Week']).map(q=><button key={q} className="ghost" onClick={()=>{r.text=q;sync()}}>{q}</button>)}</div>
 </div>:log.map(m=><ChatMessage key={m.id} m={m}/>)}
 </div>
 <div className="composer">
 <div className="line wrap"><button className="link sub" onClick={()=>popup('Collaboration Settings')}><Lock/>{r.sharing}{r.sharing==='Attach Selected'?' · '+byId(r.link)?.title:''}<ChevronDown/></button>
 {multi&&r.members.length>1&&<button className="link sub" onClick={()=>popup('Collaboration Settings')}>{r.mode}<ChevronDown/></button>}
 <button className="link ml" onClick={()=>popup('Command description')}><SquareTerminal/>CLI</button></div>
 <div className="compose-line"><textarea aria-label="Collaboration Message" rows={2} maxLength={1800} value={r.text} placeholder="Enter Message or / Command, Enter Preview, Shift + Enter Line Break" onChange={e=>{r.text=e.target.value;ui.roomError='';sync()}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();compose()}}}/>
 {ui.busy?<button className="ghost" onClick={stop}><Square/>Stop</button>:<button className="primary" aria-label="Send" onClick={compose} disabled={!r.text.trim()}><ArrowUp/></button>}</div>
 {ui.roomError&&<p className="warning">{ui.roomError}</p>}
 </div>
 </section>
}
export function ChatDialog(){
 const r=s.rooms[s.thread],multi=s.thread==='all'
 if(ui.dialog==='Command description')return <Modal title="Collaboration Room Command"><p>Enter in search box cli or cil Enter the collaboration room. Only the following commands are identified here and the input will not be executed as a system command. </p>{['/ask Hope How’s the show coming out this week?','/all How do you change the metal halo?','/chain From the question to the cover, give your opinion in turn','/review What’s the opening choice for Shinino?'].map(cmd=><button className="cmd" key={cmd} onClick={()=>{r.text=cmd;room(s.thread)}}>{cmd}<ArrowUpRight/></button>)}<p>{hasCLI?'Desktop to start a limited local command line process for each participant. ':'The page preview uses the same set of local rules OrbitLab.exe It’s an independent command process. '}You can modify or cancel it before sending it. </p>
 <h4>From Windows Terminal Launch</h4><code className="quote">OrbitCLI.exe (Desktop Experiment Special)</code><p>Enter any command above the terminal and confirm it in the desktop prototype. Only this round of examples will be returned to the terminal. Enter /exit End. </p></Modal>
 if(ui.dialog==='Checking messages')return <Modal title="Checking for Current Messages" foot={<><button className="ghost" onClick={close}>Back Edit</button><button className="primary" disabled={ui.busy} onClick={()=>sendTurn()}>Confirm Simulation Send<SendHorizontal/></button></>}>
 <div className="line"><Faces list={r.members}/><b>{r.members.map(w=>crew[w].name).join(r.mode==='Sequential'?' → ':', ')}</b></div>
 <p>{formatScope(r)}</p>
 <div className="letterbody">{r.text}</div>{r.sharing!=='This message only'&&<p className="quote">{contextFor(r,s.thread)}</p>}
 <p>{r.mode==='Panel'?'Each participant will answer independently, and no one will see the response. ':r.mode==='Sequential'?'The latter will receive a response from everyone in front of this round. ':'The first two were analysed separately and finalized after the third received two comments. '}Only on-line. </p>
 <button className="link" onClick={()=>popup('Collaboration Settings')}>Adjust scope</button>
 </Modal>
 return <Modal title="Participants and scope of sharing" foot={<button className="primary" disabled={!r.members.length||r.sharing!=='This message only'&&!contextFor(r,s.thread)} onClick={()=>r.text.trim()?compose():close()}>{r.text.trim()?'Checking messages':'Done'}<ArrowRight/></button>}>
 {multi&&<PeoplePicker members={r.members} change={list=>setMembers(r,list)}/>}
 {r.members.length>1&&<>
 <label>Modalities of collaboration<select value={r.mode} onChange={e=>{r.mode=e.target.value as Mode;sync()}}><option>Panel</option><option>Sequential</option>{r.members.length===3&&<option>Two analysts and one editor</option>}</select></label>
 {r.mode!=='Panel'&&<div className="line wrap">{r.members.map((w,i)=><button key={w} disabled={!i} className="ghost" onClick={()=>{const a=r.members;a.splice(i,1);a.splice(i-1,0,w);sync()}}>{i+1}. {crew[w].name}{i>0&&' ‹ Move forward'}</button>)}</div>}
 </>}
 <label>Share Scope<select aria-label="Select Share Range" value={r.sharing} onChange={e=>{r.sharing=e.target.value as RoomState['sharing'];sync()}}><option>This message only</option><option>Attach Selected</option><option>Share the group’s last round of dialogue</option></select></label>
 {r.sharing==='Attach Selected'&&<label>Attached with Summary<select value={r.link} onChange={e=>{r.link=e.target.value;sync()}}>{s.tasks.filter(t=>!t.archived).map(t=><option key={t.id} value={t.id}>{names(t.account)} · {t.title}</option>)}</select></label>}
 {r.sharing!=='This message only'&&<p className="quote">{contextFor(r,s.thread)||'There’s no shared last round of information for this group of participants. '}</p>}
 <small>Unsicked employees will not receive messages. Only the contents listed in the preview will be shared. </small>
 </Modal>
}
