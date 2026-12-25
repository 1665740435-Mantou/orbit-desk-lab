import { Archive,ArrowRight,ArrowUpRight,BookMarked,BookOpen,CalendarDays,ChartNoAxesCombined,Check,ChevronRight,Clapperboard,FlaskConical,FolderKanban,HandCoins,Palette,Receipt,RotateCcw,Search,Send,SquareTerminal,Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { Wipe } from './Wipe'
import { SoundSettings } from './Wheel'
import { ToolWheel } from './ToolWheel'
import { AccountDialog } from './Accounts'
import { revealFrom } from './motion'
import { sendTurn,stop } from './chat'
import { Avatar,Brand,Empty,kinds,Modal,StepButtons } from './common'
import { PublishDialog } from './Publish'
import { aliases,allocate,animate,byId,close,crew,currentProject,handles,ids,looks,names,navigate,openTask,owner,people,plan,popup,pos,reset,room,s,scoped,source,splitExample,stamp,sync,ui,uid,versionExample,videoIds,type Agent,type Page,type Task,type VideoId } from './state'
import { ChatDialog } from './Team'
import { ReviewDialog,TicketForm,TicketView } from './Delivery'
import { drop,findDraft,ready,redispatch,why } from './dispatch'
const toolbox=[
 ['Business overview',ChartNoAxesCombined,'This month’s receipt ¥ 2,860｜Platform estimate of revenue ¥ 621｜The free fish deal ¥ 1,280','Maintenance of sub-calibres in the business overview, with no estimated turnover to take into account actual receipts. '],
 ['Accounts receivable',Receipt,'This month’s receipt ¥ 2,860｜Current month cost ¥ 760｜Net income ¥ 2,100','Only the fictional numbers are displayed. Book entries, reconciliations, reconciliations and export remain on the official version. '],
 ['Chile',CalendarDays,'10:30 Mid-jungle debut｜14:00 Halo Review｜18:00 Curriculum proofreading','Local demo schedule.'],
 ['Daily Archive',Archive,'Yesterday · Platform snapshot 5 Grandpa｜Today · Data to be completed','The historical platform records are still managed in official form. '],
 ['Billing Management',HandCoins,'The free fish · Cut Commission｜To be delivered 2 Single｜To be accepted 1 Single','Maintain stand-alone billings and delivery entrances. '],
 ['SkillPay',BookMarked,'Skills orders 16  entries｜Net receipts ¥ 786','Not included in the books of income and expenditure, according to stand-alone business statistics. '],
 ['AI Teaching',BookOpen,'A light of a lamp｜3 Operational Steps','Retention of the original entry for content and curriculum management. '],
 ['Technical projects',FolderKanban,'Interactive Orbit Desk Prototype｜Milestones · Interactive Authentication','Formal development and version update to be selected. '],
 ['Investment research',ChartNoAxesCombined,'Observation List｜Simulate Recup｜Study notes','Simulation gains are not included in operating income. '],
 ['Video Studio',Clapperboard,'Projects · Photo experiment｜Video A / B','View the sample in content. The clips and the material submission are not connected. '],
 ['Appearance',Palette,'',''],['Examples',FlaskConical,'','']
] as const
function openTool(name:string){if(['Appearance','Examples'].includes(name))popup(name);else popup('Tools',name)}
function Tool(){
 const name=ui.arg,found=toolbox.find(t=>t[0]===name)!
 if(ui.dialog==='More')return <ToolWheel tools={toolbox} launch={openTool}/>
 return <Modal title={name+' · Example'}>{found[2].split('｜').map(item=><div className="quote" key={item}>{item}</div>)}<p>{found[3]}</p>
 {name==='Video Studio'&&<button className="ghost" onClick={()=>openTask('halo')}>Look at the headlines</button>}
 <button className="link" onClick={()=>popup('More')}>Returns more tools</button></Modal>
}
function SearchBox(){
 const q=ui.search.trim(),match=(str:string)=>str.toLowerCase().replace(/\s+/g,'').includes(q.toLowerCase().replace(/\s+/g,''))
 const list:{name:string,tag:string,do:()=>void}[]=[]
 function add(name:string,tag:string,action:()=>void,extra=''){if(match(name+tag+extra))list.push({name,tag,do:action})}
 add('Open the collaboration room','CLI',()=>room(),'cil cli Multiple Dialogue')
 add('Assign','Command',()=>popup('Assign'))
 for(const p of ['Today','Stories','Accounts','Team'] as Page[])add(p,'Navigation',()=>navigate(p))
 for(const t of s.tasks)if(!t.archived)add(t.title,names(t.account)+' · '+t.kind,()=>openTask(t.id),t.project+(owner(t.account)?crew[owner(t.account)!].name:''))
 for(const k of ids)add(names(k),'Accounts',()=>{s.profile=k;navigate('Accounts')},handles[k]+aliases[k])
 for(const w of people)add(crew[w].name,'Individual dialogue',()=>room(w),w)
 for(const d of s.drafts)add(d.title,d.state,()=>popup('Draft',d.id))
 add('More Tools','Wheel',()=>popup('More'))
 add('Wheels','Appearance',()=>popup('Appearance'),'Sound Volume Mute')
 for(const [name] of toolbox)add(name,'More Tools',()=>openTool(name))
 if(q&&(!list.length||/^(?:Jean|Help me|Please|Take it|cli\s|cil\s|\/)/i.test(q)))list.unshift({name:'Parsing“'+q+'”',tag:'Assign',do:()=>{s.command=q;plan(q)}})
 useEffect(()=>{document.getElementById('pick-'+ui.idx)?.scrollIntoView({block:'nearest'})},[ui.idx])
 return <Modal title="Shortcut Command">
 <div className="filter"><Search/><input data-focus aria-label="Search Workspace" placeholder="Account, task, tool, or input cli…" value={ui.search} onChange={e=>{ui.search=e.target.value;ui.idx=0;ui.err='';sync(false)}} onKeyDown={e=>{
 if(e.nativeEvent.isComposing)return
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();ui.idx=(ui.idx+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;sync(false)}
 if(e.key==='Enter'&&!e.repeat){e.preventDefault();list[ui.idx]?.do()}
 }}/></div>
 <div className="results">{list.map((v,i)=><button id={'pick-'+i} className={'cmd '+(ui.idx===i?'chosen':'')} key={i} onClick={v.do}><span>{v.name}</span><small className="ml">{v.tag}</small><ChevronRight/></button>)}</div>
 <small>↑ ↓ Select　Enter Open　Esc Close</small>
 </Modal>
}
function Settings(){
 if(ui.dialog==='Appearance')return <Modal title="Appearance"><div className="between"><b>Show Mode</b><StepButtons label="Show Mode" items={['In the night','Day']} active={s.theme==='dark'?'In the night':'Day'} choose={v=>{const theme=v==='Day'?'light' as const:'dark' as const;if(theme===s.theme)return;revealFrom({clientX:0,clientY:0,currentTarget:document.activeElement!});animate('reveal',()=>{s.theme=theme;sync()})}}/></div>
 <div className="tool-grid looks">{looks.map(l=><button key={l.id} aria-pressed={s.look===l.id} title={l.caption} onClick={e=>{if(s.look===l.id)return;revealFrom(e);animate('reveal',()=>{s.look=l.id;sync()})}}><span className="orb" style={{background:'linear-gradient(135deg,'+l.swatches.join(',')+')'}}/><span className="look-name">{l.name}<small>{l.title}</small></span>{s.look===l.id&&<Check className="ml"/>}</button>)}</div>
 <SoundSettings/>
 <label className="line"><input type="checkbox" checked={s.quiet} onChange={e=>{s.quiet=e.target.checked;sync()}}/>Reduce dynamic effects</label>
 <small>Each theme has its own image, membership and transition effects. When the dynamic effects are reduced, the image is still, the switch is rolled and the position is directly positioned. </small>
 <button className="link" onClick={()=>popup('Examples')}>Examples<ChevronRight/></button></Modal>
 if(ui.dialog==='Reset Confirmation')return <Modal title="Reset Local Example?" foot={<><button className="ghost" onClick={close}>Cancel</button><button className="primary" onClick={()=>{stop();reset()}}>Confirm example of replacement</button></>}><p>The current prototype is reset to input, task log, dialogue and distribution status. The track is not affected 1.9. </p></Modal>
 return <Modal title="Examples">
 <div className="outcome"><FlaskConical/><span>Independent Local Prototype · Example data. No access to official accounts, accounts, models or distribution platforms. </span></div>
 <button className="cmd" onClick={()=>{s.scope='bl1';s.profile='bl1';pos().today='';pos().tab='Pending';navigate('Today')}}>Check for no to-do account · Bilibili<ChevronRight className="ml"/></button>
 <button className="cmd" onClick={()=>popup('Account Status',s.profile)}>Failed to simulate login expired, without permission or synchronisation<ChevronRight className="ml"/></button>
 <button className="cmd" onClick={()=>{ui.fail=!ui.fail;sync(false)}}>Next simulation sent failed{ui.fail&&<Check className="ml"/>}</button>
 <button className="cmd" onClick={()=>{ui.skip=!ui.skip;sync(false)}}>Next submission missing one{ui.skip&&<Check className="ml"/>}</button>
 <button className="cmd" onClick={()=>popup('Command description')}><SquareTerminal/>Roger CLI Collaboration</button>
 <button className="cmd" onClick={()=>popup('Reset Confirmation')}><RotateCcw/>Reset Example Data</button>
 <small>{ui.saving?'Example exists in local storage of this window. ':'This is not sustainable. Please don’t close it for now. '} Ctrl + K Search, ↑ ↓ Toggle Tasks, Esc Collapse. </small></Modal>
}
function Arrange(){
 if(ui.dialog==='Assign')return <Modal title="I’m gonna have to work on a word" foot={<button className="primary" disabled={!s.command.trim()} onClick={()=>plan(s.command)}>Parsing command<ArrowRight/></button>}>
 <textarea rows={4} data-focus aria-label="Task Command" maxLength={1800} value={s.command} onChange={e=>{s.command=e.target.value;ui.err='';sync()}} placeholder="Write down the account numbers, the employees and what to do…"/>
 <h4>Click for trial</h4>
 {[splitExample,versionExample,'cli'].map(c=><button key={c} className="cmd" onClick={()=>{s.command=c;ui.err='';sync()}}>{c}<ArrowUpRight className="ml"/></button>)}
 <small>Local rules parsing, preview drafts first. </small></Modal>
 return <Modal title={'Split '+s.assigned.length+' One mission'} foot={<><button className="ghost" onClick={()=>popup('Assign')}>Back Modify</button><button className="primary" disabled={!s.assigned.length||s.assigned.some(p=>!p.text.trim())} onClick={allocate}>Save {s.assigned.length} Draft</button></>}>
 {s.assigned.map((v,i)=><div className="plan" key={i}><div className="line"><Avatar who={v.who}/><select aria-label={'Tasks '+(i+1)+' Officer-in-Charge'} value={v.who} onChange={e=>{v.who=e.target.value as Agent;sync()}}>{people.map(w=><option key={w} value={w}>{crew[w].name} · {names(crew[w].account)}</option>)}</select><button className="i ml" aria-label="_Other Organiser" onClick={()=>{s.assigned.splice(i,1);sync()}}><Trash2/></button></div>
 <textarea aria-label={'Tasks '+(i+1)+' Text'} rows={2} maxLength={1400} value={v.text} onChange={e=>{v.text=e.target.value;sync()}}/></div>)}
 <p>Separately saves the accounts. After generation, each account is selected to confirm whether or not to simulate the distribution. </p></Modal>
}
function DraftDialog(){
 const d=findDraft(ui.arg)!,old=s.past.includes(d)
 const preview=ui.dialog==='Confirm Send',can=!old&&!d.verdict&&['Draft','Failed','Stopped'].includes(d.state)
 const report=s.tasks.find(t=>t.draftId===d.id)
 // Old work that never came back can be sent again or written off.
 const stuck=old&&!d.verdict&&d.state==='Sent'
 return <Modal wide title={preview?'Confirm this message':d.state+' · Task details'} foot={preview?<><button className="ghost" onClick={()=>popup('Draft',d.id)}>Back Edit</button><button className="primary" disabled={ui.busy||!can||!ready(d)} onClick={()=>sendTurn(d)}>Confirm Simulation Send<Send/></button></>:<>
 <button className="link" onClick={()=>room(d.who)}>Individual dialogue<ArrowUpRight/></button>
 {stuck&&<><button className="ghost" onClick={()=>drop(d)}>Pull this off</button><button className="primary" onClick={()=>redispatch(d)}>Reassign<ArrowRight/></button></>}
 {can&&<button className="primary" disabled={!ready(d)||ui.busy} onClick={()=>popup('Confirm Send',d.id)}>{d.state==='Failed'?'Retry after checking':'Preview Send'}<ArrowRight/></button>}
 {d.state==='Returned'&&!d.verdict&&report&&<button className="primary" onClick={()=>openTask(report.id)}>Review<ArrowRight/></button>}</>}>
 <div className="line"><Avatar who={d.who} size={36}/><div><b>Receiver · {crew[d.who].name}</b><small>{names(crew[d.who].account)} · {d.project}</small></div></div>
 <b>{d.title}</b>
 {stuck&&<p className="warning">{why(d)}</p>}
 {d.verdict&&<p className="quote">{d.verdict==='Accept'?'Received':d.verdict==='Return'?'Returned: '+d.reason:d.verdict==='Reassignment'?'Reassigned':'Withdrawn'}</p>}
 {!preview&&can?<><TicketForm d={d}/><label className="note-label">Text<textarea aria-label="Task Body" rows={5} value={d.text} maxLength={5200} onChange={e=>{d.text=e.target.value;sync()}}/></label></>:<>{(preview||d.ticket)&&<TicketView d={d}/>}<div className="letterbody">{d.text}</div></>}
 {d.reply&&<p className="quote">{d.reply}</p>}
 <small>Only local presentation seats. No real employee or platform connected. </small>
 </Modal>
}


function Records(){
 const t=byId(ui.arg)
 if(ui.dialog==='Source')return <Modal title="Source">
 <div className="line"><Brand id="bl2"/><h3>New Mid-jungle team finishes the show</h3></div><p>{source}</p><div className="quote">This article matches the ”Nino Partner Watch”. The example of the flashback only indicates that the group completes the first show, and that it has to check the video, the time code for the first support and the line of action. </div><p>The draft task will retain the source and phase out of the time. </p></Modal>
 if(ui.dialog==='Filter To-dos')return <Modal title="To-dos by type">{Object.keys(kinds).map(k=>{const list=scoped().filter(t=>t.kind===k&&!t.done&&!t.archived);return k==='Ideas'?null:<button key={k} className="cmd" disabled={!list.length} onClick={()=>openTask(list[0].id)}>{k}<span className="ml">{list.length}</span></button>})}</Modal>
 if(ui.dialog==='Archive records')return <Modal title="Archive records">{s.tasks.some(t=>t.archived)?s.tasks.filter(t=>t.archived).map(t=><button key={t.id} className="cmd" onClick={()=>openTask(t.id)}>{t.title}<span className="ml">Restore and View</span></button>):<Empty title="No archive yet"/>}</Modal>
 if(ui.dialog==='New Imaging'){
 function save(){
 if(!s.ideaTitle.trim())return
 const account=s.newAccount,p=currentProject(s.db,account)!
 const t:Task={id:uid(),kind:'Ideas',custom:true,account,title:s.ideaTitle.trim(),summary:'Notes',description:s.ideaBody||'Additional points to be made',project:p.name,projectId:p.id,time:stamp()}
 s.tasks.unshift(t);s.ideaTitle=s.ideaBody='';openTask(t.id)
 }
 return <Modal title="New Imaging" foot={<button className="primary" disabled={!s.ideaTitle.trim()} onClick={save}>Save to Select Pool</button>}>
 <label>Accounts<select value={s.newAccount} onChange={e=>{s.newAccount=e.target.value as VideoId;sync()}}>{videoIds.map(id=><option key={id} value={id}>{names(id)} · {currentProject(s.db,id)?.name}</option>)}</select></label>
 <label>Pitch<input data-focus placeholder="Record an inspiration" maxLength={100} value={s.ideaTitle} onChange={e=>{s.ideaTitle=e.target.value;sync()}}/></label><label>Entry point<textarea rows={4} maxLength={1400} value={s.ideaBody} onChange={e=>{s.ideaBody=e.target.value;sync()}}/></label></Modal>
 }
 return <Modal title="Versions and Comments">
 <h3>{t?.title}</h3>
 {t?.id==='halo'&&<><p className="quote">Hope · First draft　The landscape stays too long. </p><p className="quote">I’m · First round　Please keep the full contours and give us another programme from the microblank. </p><p className="quote">Hope · Revision　A Panorama advanced, B We’re pulling out. We’re going to have to do two different editions 3 s. </p></>}
 {s.drafts.filter(d=>d.task===ui.arg).slice().reverse().map(d=><div key={d.id} className="quote"><b>{d.time} · I’m · {d.choice} · {d.state}</b><p>{d.text}</p>{d.reply&&<p>{crew[d.who].name} · {d.reply}</p>}</div>)}
 </Modal>
}
export function Dialogs(){
 const d=ui.dialog
 if(!d)return null
 if(d==='Slide comparison')return <Wipe/>
 if(d==='Search')return <SearchBox/>
 if(['More','Tools'].includes(d))return <Tool/>
 if(['Appearance','Examples','Reset Confirmation'].includes(d))return <Settings/>
 if(['Toggle account number','Account Status','Phased','Long-term orientation'].includes(d))return <AccountDialog/>
 if(['Collaboration Settings','Checking messages','Command description'].includes(d))return <ChatDialog/>
 if(['Distribution Preview','Distribution in natural languages','Results of registration','Original'].includes(d))return <PublishDialog/>
 if(['Draft','Confirm Send'].includes(d))return <DraftDialog/>
 if(d==='Please review')return <ReviewDialog/>
 if(['Assign','Split Tasks'].includes(d))return <Arrange/>
 return <Records/>
}
