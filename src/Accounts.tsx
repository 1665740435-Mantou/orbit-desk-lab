import { ArrowRight,ArrowUpRight,Check,ChevronRight,History,Layers,MessageSquare,Settings2,TriangleAlert } from 'lucide-react'
import { blankBrief,currentProject,editProjectState,projectList,saveProject } from '../vendor/orbitdesk/src/campaign'
import { direction,saveDirection } from '../vendor/orbitdesk/src/ideaModel'
import { Trend } from './Trends'
import { Avatar,Brand,Modal,Title } from './common'
import { aliases,changeHealth,close,crew,handles,ids,metrics,names,openTask,owner,pending,popup,room,s,switchScope,sync,toast,ui,type Health,type ID } from './state'
export function Accounts(){
 const a=s.profile,w=owner(a),h=s.health[a],ok=h==='Normal',project=currentProject(s.db,a)!,dir=direction(s.db,a)
 const editorial=a!=='skillpay'&&a!=='fish'
 return <main className="accounts">
 <Title head="Accounts" sub="5 A creative account · 2 1 business entrance"><button className="ghost" onClick={()=>popup('Account Status',a)}><Settings2/>Simulate Synchronization Status</button></Title>
 <div className="accountgrid">
 <aside className="roster" data-glide=".member[aria-pressed=true]">{ids.map(k=><div key={k}>
 {(k===ids[0]||k==='fish')&&<h4>{k==='fish'?'Operational tools':'Account Matrix'}</h4>}
 <button className="member" data-profile={k} aria-pressed={k===a} onClick={()=>{s.profile=k;sync()}}>
 <Brand id={k} size={35}/><div><strong>{names(k)}</strong><small>{aliases[k]}</small></div>
 {s.health[k]==='Normal'?<ChevronRight className="ml"/>:<TriangleAlert className="ml orange"/>}
 </button></div>)}</aside>
 <section className="profile panel" key={a}>
 <div className="line wrap"><Brand id={a} size={44}/><div><h2>{names(a)}</h2><small>{aliases[a]} · {handles[a]}</small></div>
 {w&&<button className="ghost ml" onClick={()=>room(w)}><Avatar who={w} size={21}/>{crew[w].name}<MessageSquare/></button>}</div>
 <div className="line wrap"><span className={ok?'green':'orange'}>{ok?'Sync normal':h}</span><span className="dim">Last sync successful · {s.last[a]}</span><button className="link ml" onClick={()=>popup('Account Status',a)}>Check ID<ChevronRight/></button></div>
 <div className="metrics">{[0,2].map(i=><Trend key={a+i+h} a={a} i={i} ok={ok}/>)}</div>
 {editorial?<><div className="between"><h3>Business orientation</h3><button className="link" onClick={()=>popup('Long-term orientation',a)}>Edit</button></div><p>{dir.focus} · {dir.audience}</p>
 <div className="between"><h3>Current project</h3><button className="link" onClick={()=>popup('Phased',a)}><History/>Manage phasing</button></div>
 <div className="quote"><b>{project.name}</b><p>{project.intent||dir.series}</p></div>
 <h3>Relevant</h3>
 {s.tasks.filter(t=>t.account===a&&!t.archived).map(t=><button key={t.id} className="feed" onClick={()=>openTask(t.id)}><b>{t.title}</b><span className="ml">{t.done||t.kind}</span><ChevronRight/></button>)}
 </>:<><h3>{a==='fish'?'I’m not gonna have to do that':'SkillPay Commodities and receipts'}</h3><p>The transaction and collection operations are maintained in the official version. </p><button className="ghost" onClick={()=>popup('Tools',a==='fish'?'Billing Management':'SkillPay')}>View business examples<ArrowUpRight/></button></>}
 </section></div></main>
}
export function AccountDialog(){
 const a=ui.arg as ID,modal=ui.dialog
 if(modal==='Toggle account number')return <Modal title="Toggle account number"><button className="cmd" onClick={()=>switchScope('all')}><Layers/>All Accounts{s.scope==='all'&&<Check className="ml"/>}</button>
 {ids.map(k=><button key={k} className="cmd" data-scope={k} onClick={()=>switchScope(k)}><Brand id={k} size={26}/><b>{names(k)}</b><span>{handles[k]}</span>{s.tasks.some(t=>t.account===k&&pending(t))&&<span className="accent">Pending {s.tasks.filter(t=>t.account===k&&pending(t)).length}</span>}{k===s.scope?<Check className="ml"/>:<small className="ml">{aliases[k]}</small>}</button>)}</Modal>
 if(modal==='Account Status')return <Modal title="Simulate Account Status">
 <div className="line"><Brand id={a}/><b>{names(a)} · {aliases[a]}</b><span>{handles[a]}</span></div>
 <p>Last sync successful · {s.last[a]}. Simulation anomalies do not empty existing texts or access platforms. </p>
 {(['Normal','Login expired','Synchronising failed','No Permissions','Identity is not valid'] as Health[]).map(v=><button key={v} className="cmd" onClick={()=>{changeHealth(a,v);close()}}>{v}{s.health[a]===v&&<Check className="ml"/>}</button>)}</Modal>
 const pr=currentProject(s.db,a)!
 const dir=direction(s.db,a)
 if(modal==='Long-term orientation')return <Modal title="Edit Long-Term Direction" foot={<button className="primary" onClick={()=>{s.db=saveDirection(s.db,a,{...dir,focus:s.staged[a]?.trim()||dir.focus});s.staged[a]='';close()}}>Save to Example</button>}>
 <label>{names(a)}<input aria-label="Long-term orientation" maxLength={120} value={s.staged[a]||''} placeholder={dir.focus} onChange={e=>{s.staged[a]=e.target.value;sync()}}/></label></Modal>
 const key='new-'+a,name=s.notes[key]?.trim()
 function save(){
 if(!name)return
 s.db=saveProject(s.db,{...blankBrief(a),name},'current');s.notes[key]=''
 close();toast('Current period changed, original selection and mandate retention of current item')
 }
 return <Modal title={names(a)+' · Phased projects'} foot={<button className="primary" disabled={!name} onClick={save}>Set as New<ArrowRight/></button>}>
 {projectList(s.db,a).map(c=><button key={c.id} className="cmd" disabled={c.id===pr.id} onClick={()=>{s.db=editProjectState(s.db,c,'current');sync()}}><div><b>{c.name}</b><small>{c.start} Get up</small></div><span className="ml">{c.id===pr.id?'Current period':'_Other Organiser'}</span></button>)}
 <label>Name of new issue<input aria-label="Name of new issue" maxLength={80} placeholder="For example, the game of vision in the finals" value={s.notes[key]||''} onChange={e=>{s.notes[key]=e.target.value;sync()}}/></label>
 <p>Toggles new inspirations to a new issue. Previous selections, confirmations and sources are still the same. </p></Modal>
}
