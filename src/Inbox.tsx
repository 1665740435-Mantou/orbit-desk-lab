import { GalleryVertical,List,Archive,ArrowDown,ArrowUp,ArrowUpRight,ChartNoAxesColumn,ChevronLeft,ChevronRight,GripVertical,Minimize2,Plus,Search,SlidersHorizontal,Sparkles,TriangleAlert } from 'lucide-react'
import { Fragment,useLayoutEffect,useRef } from 'react'
import { layouts } from '../vendor/orbitdesk/src/IdeaViews'
import { SoundSwitch,Wheel } from './Wheel'
import { Avatar,Badge,Brand,Empty,Faces,media,ScopePicker,Title } from './common'
import { chase,late,why } from './dispatch'
import { Still } from './themes/art'
import { TuningKnob } from './themes/Dial'
import { Decision } from './Decision'
import { changeOrder,crew,current,ids,names,owner,pending,plan,pool,popup,pos,queue,room,s,scoped,selectTask,switchScope,sync,toast,ui,type Task,type View } from './state'
export const dateCaption=()=>new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})
function Row({t,batch=false}:{t:Task,batch?:boolean}){
 const who=owner(t.account)
 const active=current()?.id===t.id&&!pos().collapsed
 return <div className={'row-wrap '+(active?'active':'')} data-kind={t.kind}>
 {batch&&<input type="checkbox" aria-label={'Batch Selection'+t.title} checked={ui.batch.includes(t.id)} onChange={e=>{ui.batch=e.target.checked?[...ui.batch,t.id]:ui.batch.filter(k=>k!==t.id);sync(false)}}/>}
 <button className="row" aria-pressed={active} onClick={()=>selectTask(t)} data-task={t.id}>
 {s.look==='dial'&&!batch&&<em className="ch" aria-hidden="true">{String(s.tasks.indexOf(t)+1).padStart(2,'0')}</em>}
 {batch&&t.asset?<img className={'thumb '+t.asset} src={media(t.asset)} alt=""/>:s.look==='cinema'&&t.kind!=='Error'&&t.kind!=='Report'?<span className="row-still"><Still t={t}/><Brand id={t.account} size={22}/></span>:t.kind==='Error'?<span className="pending-icon"><TriangleAlert size={20}/></span>:t.kind==='Report'?<span className="pending-icon report"><ChartNoAxesColumn size={21}/></span>:<Brand id={t.account} size={36}/>}
 <span className="row-copy"><strong>{t.title}</strong><span className="meta">{names(t.account)}<em>·</em>{who?crew[who].name:'Sync alert'}</span></span>
 <Badge t={t}/>
 </button></div>
}
function Command(){
 return <div className="quick">
 <div className="line"><Sparkles size={17}/><b>Assign</b><button className="link ml" onClick={()=>popup('Assign')}>Examples<ArrowUpRight size={14}/></button></div>
 <div className="prompt"><textarea aria-label="I’m gonna have to work on a word" placeholder="Assign a task or enter a command…" rows={2} value={s.command} maxLength={1800} onChange={e=>{s.command=e.target.value;ui.err='';sync()}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();plan(s.command)}}}/>
 <button aria-label="Resolution" disabled={!s.command.trim()} onClick={()=>plan(s.command)}><ArrowUp size={17}/></button></div>
 {ui.err&&<small className="warning">{ui.err}</small>}
 </div>
}
function ListBox({list,content=false}:{list:Task[],content?:boolean}){
 const ref=useRef<HTMLDivElement>(null),key=s.page+'/'+s.scope+'/'+(content?pos().category:pos().tab)
 useLayoutEffect(()=>{if(ref.current)ref.current.scrollTop=s.at[key]||0},[key])
 const waiting=!content&&pos().tab==='Pending'&&chase().length>0
 return <div ref={ref} onScroll={e=>{s.at[key]=e.currentTarget.scrollTop}} className="rows" key={key} aria-label="_Other Organiser" data-glide=".row-wrap.active">
 {list.length?list.map((t,index)=><Fragment key={t.id}>{!content&&pos().tab==='Pending'&&index>0&&['Error','Report'].includes(t.kind)&&!['Error','Report'].includes(list[index-1].kind)&&<div className="row-divider"><span>Updates</span></div>}<Row t={t} batch={content}/></Fragment>):waiting?null:<p className="empty slim dim">{content?'No content to qualify. Try a new screening. ':pos().tab==='Reviewed'?'No records yet':'It’s all done. We can switch accounts. '}</p>}
 </div>
}
// Sent work that never came back stays on screen, outside the scrolling list, until it is dealt with.
function Chase(){
 const missing=pos().tab==='Pending'?chase():[]
 if(!missing.length)return null
 return <div className="chase" role="group" aria-label="Quick">{missing.map(d=><button key={d.id} data-chase={d.id} title={crew[d.who].name+' · '+why(d)} onClick={()=>popup('Draft',d.id)}>
  <Avatar who={d.who} size={22}/><b>{d.title}</b><small>{late(d)}</small></button>)}</div>
}
// Which account needs attention, without opening the account picker.
function Pulse(){
 const waiting=ids.map(id=>[id,s.tasks.filter(t=>t.account===id&&pending(t)).length] as const).filter(v=>v[1])
 if(!waiting.length)return null
 return <div className="pulse" role="group" aria-label="Accounts pending">{waiting.map(([id,n])=>{
  const label=names(id)+' '+n+' Item to be addressed'
  return <button key={id} aria-pressed={s.scope===id} title={s.scope===id?'Returns all accounts':label} aria-label={label} onClick={()=>switchScope(s.scope===id?'all':id)}><Brand id={id} size={21}/><b>{n}</b></button>
 })}</div>
}
function ListDial({list}:{list:Task[]}){
 const at=Math.max(0,list.findIndex(t=>t.id===current()?.id))
 return <TuningKnob total={list.length} value={at} name={list[at].title} select={i=>selectTask(list[i],false)}/>
}
export function Today(){
 const list=queue(),pendingCount=scoped().filter(pending).length
 function choose(tab:'Pending'|'Reviewed'){
 pos().tab=tab;pos().today=queue()[0]?.id||'';pos().collapsed=false;ui.playing='';sync()
 }
 return <main className="today">
 <Title head="Today" sub={dateCaption()}><Pulse/><ScopePicker/><button className="ghost meet" onClick={()=>room()}><Faces/><span>Studio</span><ArrowUpRight size={15}/></button></Title>
 <div className="split">
 <aside className="inbox"><div className="inbox-tabs" data-glide="[aria-pressed=true]">
 <button aria-pressed={pos().tab==='Pending'} onClick={()=>choose('Pending')}>Pending<span key={pendingCount}>{pendingCount}</span></button>
 <button aria-pressed={pos().tab==='Reviewed'} onClick={()=>choose('Reviewed')}>Reviewed</button>
 <button className="i ml" onClick={()=>popup('Filter To-dos')} title="View by Type" aria-label="View by Type"><SlidersHorizontal size={16}/></button>
 </div>
 <ListBox list={list}/><Chase/>{s.look==='dial'&&list.length>0&&<ListDial list={list}/>}<Command/></aside>
 <Decision/>
 </div>
 </main>
}
export function switchView(view:View){
 pos().view=view;pos().collapsed=false;ui.playing=''
 if(!pool().some(t=>t.id===pos().content))pos().content=pool()[0]?.id||''
 sync()
}
function Board({items}:{items:Task[]}){
 function lane(t:Task){return t.done?3:t.kind==='Publish'?2:t.kind==='Review'?1:0}
 return <div className="board" onDragEnd={()=>{ui.drag='';sync(false)}}>
 {['Pitch','Production','Ready','Reviewed'].map((title,i)=>{
 const list=items.filter(t=>lane(t)===i)
 return <section key={title}><div className="line col-title"><span className={'dot tone'+i}/><h3>{title}</h3><span>{list.length}</span></div>
 {list.map((t,index)=><div key={t.id} data-tile={t.id} className={'tile '+(t.id===ui.drag?'drag':'')} draggable onDragStart={e=>{ui.drag=t.id;e.dataTransfer.setData('text/plain',t.id);e.dataTransfer.effectAllowed='move';sync(false)}}
 onDragOver={e=>{if(list.some(x=>x.id===ui.drag)&&ui.drag!==t.id){e.preventDefault();e.currentTarget.classList.add('drop')}}}
 onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))e.currentTarget.classList.remove('drop')}}
 onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drop');if(list.some(x=>x.id===ui.drag))changeOrder(ui.drag,t.id);ui.drag='';sync(false)}}>
 <button className="tile-btn" onClick={()=>{selectTask(t,false);switchView('focus')}}>
 {t.asset&&<img src={media(t.asset)} alt="" draggable={false}/>}
 <span className="line"><Brand id={t.account} size={20}/>{names(t.account)}<GripVertical className="ml"/></span>
 <strong>{t.title}</strong><span className="meta">{t.summary}</span></button>
 <footer><Badge t={t}/><button className="i ml" aria-label={'Move up'+t.title} disabled={index===0} onClick={()=>changeOrder(t.id,list[index-1].id)}><ArrowUp/></button><button className="i" aria-label={'Move down'+t.title} disabled={index===list.length-1} onClick={()=>changeOrder(t.id,list[index+1].id)}><ArrowDown/></button></footer>
 </div>)}
 {!list.length&&<p className="quote">Nothing yet</p>}</section>
 })}
 </div>
}
export function move(dir:number){
 const list=s.page==='Today'?queue():pool()
 if(!list.length)return
 const ix=list.findIndex(t=>t.id===current()?.id)
 const t=list[ix<0?0:(ix+dir+list.length)%list.length];selectTask(t,false)
 requestAnimationFrame(()=>document.querySelector('[data-task="'+t.id+'"]')?.scrollIntoView({block:'nearest'}))
}
function batchArchive(){
 const matched=pool().filter(t=>ui.batch.includes(t.id))
 matched.forEach(t=>t.archived=true);ui.batch=[]
 pos().content=pool()[0]?.id||''
 toast('Archived '+matched.length+' Article',()=>{matched.forEach(t=>t.archived=false);toast('Unfiled')})
}
function Ideas({items}:{items:Task[]}){
 const selected=items.findIndex(t=>t.id===current()?.id),index=Math.max(0,selected)
 return <aside className="inbox idea-picker">
  <div className="between"><h3>Pitches</h3><div className="line"><SoundSwitch/>
   <button className="link" onClick={()=>{s.wheel.pool=false;sync()}}><List size={15}/>Batch Collation</button></div></div>
  <Wheel variant="idea" label="Pitch" value={index} change={i=>selectTask(items[i],false)} open={()=>selectTask(items[index])}
  rows={items.map(t=>({id:t.id,label:t.title,body:<>
   {t.asset?<img className={'thumb '+t.asset} src={media(t.asset)} alt=""/>:<Brand id={t.account} size={34}/>}
   <span className="row-copy"><strong>{t.title}</strong><span className="meta">{names(t.account)}<em>·</em>{t.done||t.kind}</span></span>
   </>}))}
  />
  <small>{items.length===1?'The current account has only one option. ':'Scrolling to switch the theme and clicking on the middle to see details. '}</small>
 </aside>
}
export function Content(){
 const list=pool(),view=pos().view,inPool=pos().category==='Pitches'
 return <main className={'content mode-'+view}>
 <Title head="Stories" sub="Selection, production and distribution of topics"><ScopePicker/><button className="ghost" onClick={()=>{if(s.scope!=='all'&&s.scope!=='fish'&&s.scope!=='skillpay')s.newAccount=s.scope;popup('New Imaging')}}><Plus/>New Imaging</button></Title>
 <div className="toolbar line wrap">
 <div className="categories" data-glide="[aria-pressed=true]">{['All','Trends','Pitches','Production','Publish'].map(v=><button key={v} aria-pressed={v===pos().category} onClick={()=>{pos().category=v;ui.filter='';ui.batch=[];switchView(view)}}>{v}</button>)}</div>
 <button className="i ml" aria-label="Archive records" title="Archive records" onClick={()=>popup('Archive records')}><Archive/></button>
 <div className="seg" data-glide="[aria-pressed=true]">{layouts.map(([v,label,I],index)=><button key={v} title={'Alt + '+(index+1)} aria-pressed={view===v} onClick={()=>switchView(v)}><I/>{v==='focus'?'Article by article':label}</button>)}</div>
 </div>
 {view==='list'?<div className="split">
 {inPool&&list.length>0&&s.wheel.pool?<Ideas items={list}/>:<aside className="inbox">
 {inPool&&<button className="link start-picker" onClick={()=>{ui.batch=[];ui.filter='';s.wheel.pool=true;switchView('list')}}><GalleryVertical/>Browse angles</button>}
 {ui.batch.length?<div className="line bulk"><button className="link" onClick={()=>{ui.batch=[];sync(false)}}>Cancel</button><span>{ui.batch.length}  items</span><button className="ghost ml" onClick={batchArchive}>Batch Archive</button></div>:<div className="filter"><Search/><input aria-label="Filter Contents" placeholder="Filtered by title, account or project" value={ui.filter} onChange={e=>{ui.filter=e.target.value;switchView(view)}}/></div>}
 <ListBox list={list} content/>
 </aside>}{list.length?<Decision/>:<Empty title="No content matches"/>}
 </div>:view==='board'?<><p className="tip">Drag or sort arrows in the same column, only change the priority of the machine. </p><Board items={list}/></>:!list.length?<Empty title="No content matches"/>:
 <div className="immersive"><div className="focusbar">
 <button className="i" aria-label="Previous" onClick={()=>move(-1)}><ChevronLeft/></button>
 <b>{list.findIndex(t=>t.id===current()?.id)+1} / {list.length}</b>
 <button className="i" aria-label="Next" onClick={()=>move(1)}><ChevronRight/></button>
 <button className="link" onClick={()=>switchView('list')}><Minimize2/>Exit Article by Article</button>
 </div><Decision focus/></div>}
 </main>
}
