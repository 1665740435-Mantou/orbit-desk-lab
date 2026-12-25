import { CalendarCheck,ChevronDown,Clapperboard,FlaskConical,LayoutGrid,Moon,Search,Settings2,SquareTerminal,Sun,Undo2,UsersRound,X } from 'lucide-react'
import { useEffect,useLayoutEffect,useSyncExternalStore,type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { Accounts } from './Accounts'
import { endTerminal,sendTurn,terminal } from './chat'
import { Faces,Logo,media,Modal } from './common'
import { Dialogs } from './Dialogs'
import { Content,move,switchView,Today } from './Inbox'
import { initMotion,placeGliders,revealFrom } from './motion'
import { animate,close,crew,navigate,popup,pos,s,subscribe,sync,ui,version } from './state'
import { Lettering,pageIndex } from './themes/art'
import { Team } from './Team'
import './ui.css'
import './theme.css'
import './wheel.css'
import './interactions.css'
import './themes.css'
import './motion.css'
import './dispatch.css'
const pages=[['Today',CalendarCheck,Today],['Stories',Clapperboard,Content],['Accounts',LayoutGrid,Accounts],['Team',UsersRound,Team]] as const
// Retain just the three small decoded covers. No movie or external requests at startup.
const posters=['hero','a','b'].map(k=>{const img=new Image();img.src=media(k as 'hero'|'a'|'b');return img})
window.requestIdleCallback(()=>{for(const poster of posters)poster.decode().catch(()=>{})},{timeout:700})
function key(e:KeyboardEvent){
 if(e.isComposing||e.defaultPrevented)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
 e.preventDefault();if(!e.repeat)ui.dialog==='Search'?close():popup('Search');return
 }
 if(ui.dialog)return
 if(e.key==='Escape'){
 if(document.fullscreenElement)return
 if(ui.playing){ui.playing='';sync(false);return}
 if(s.page==='Stories'&&pos().view!=='list'){switchView('list');return}
 if(['Today','Stories'].includes(s.page)){pos().collapsed=true;sync()}
 return
 }
 if((e.target as HTMLElement)?.matches('textarea,input,select,video,[contenteditable]')||e.metaKey||e.ctrlKey||e.shiftKey)return
 if(s.page==='Stories'&&e.altKey&&['1','2','3'].includes(e.key)){e.preventDefault();switchView((['list','board','focus'] as const)[Number(e.key)-1]);return}
 if(s.page==='Stories'&&pos().view==='board'||s.page==='Team'||s.page==='Accounts')return
 if(s.page==='Stories'&&pos().view==='focus'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);return}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
 e.preventDefault();move(e.key==='ArrowUp'?-1:1);(document.activeElement as HTMLElement)?.blur()
 }else if(e.key==='Enter'&&pos().collapsed&&!(e.target as HTMLElement).closest('button')){pos().collapsed=false;sync()}
}
initMotion()
function App(){
 useSyncExternalStore(subscribe,version)
 useEffect(()=>{window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
 useLayoutEffect(()=>{
 const doc=document.documentElement;doc.dataset.theme=s.theme;doc.dataset.look=s.look;doc.classList.toggle('quiet',s.quiet)
 },[s.theme,s.look,s.quiet])
 // Measure after the DOM settles, and once more for dialogs that open in an effect.
 useLayoutEffect(()=>{placeGliders();const f=requestAnimationFrame(placeGliders);return()=>cancelAnimationFrame(f)})
 const Page=pages.find(v=>v[0]===s.page)![2]
 return <>
 <header className="top"><div className="nav-inner">
 <div className="identity"><button className="wordmark" aria-label="Orbit Desk First Page" onClick={()=>navigate('Today')}><Logo/><b><Lettering text="Orbit Desk"/></b></button>
 <button className="demo" onClick={()=>popup('Examples')} title="Examples"><FlaskConical size={13}/>Demo data</button></div>
 <nav aria-label="Main Navigator" style={{'--nav-i':pageIndex(s.page)} as CSSProperties}><span className="nav-glide"/>{pages.map(([page,I])=><button key={page} aria-current={s.page===page?'page':undefined} onClick={()=>navigate(page)}><I/>{page}</button>)}<button aria-expanded={ui.dialog==='More'} onClick={()=>popup('More')}>More<ChevronDown size={14}/></button></nav>
 <div className="utilities"><button className="find" aria-label="Search or enter a command" onClick={()=>popup('Search')}><Search/><span>Search or enter a command</span><kbd>Ctrl K</kbd></button>
 <button className="i theme" aria-label="Toggle Day and Night" title="Toggle Day and Night" onClick={e=>{revealFrom(e);animate('reveal',()=>{s.theme=s.theme==='dark'?'light':'dark';sync()})}}>{s.theme==='dark'?<Sun/>:<Moon/>}</button>
 <button className="i" aria-label="Appearance" title="Appearance" onClick={()=>popup('Appearance')}><Settings2/></button></div>
 </div></header>
 <Page/>
 {!ui.saving&&<p className="storage-err">Local saving failed. Please don’t close for a while. </p>}
 {terminal.id&&<div className="terminal-in"><SquareTerminal/>Main terminal{terminal.running?' · In rehearsal':<><button className="link" disabled={ui.busy} onClick={()=>popup('Terminal request')}>Check terminal messages</button><button aria-label="Deny terminal message" className="i" onClick={()=>endTerminal(true)}><X/></button></>}</div>}
 {ui.dialog==='Terminal request'?<Modal title="From this computer CLI Messages" foot={<><button className="ghost" onClick={()=>{endTerminal(true);close()}}>Reject</button><button className="primary" disabled={ui.busy||!terminal.text.trim()} onClick={()=>sendTurn(undefined,true)}>Confirm the drill</button></>}>
 <div className="line"><Faces list={terminal.selected}/><b>{terminal.selected.map(w=>crew[w].name).join(', ')}</b></div><p>{terminal.mode} · This message only</p>
 <div className="letterbody">{terminal.text}</div>
 <p>Only confirm on your own sponsored terminal request. This round of sample responses will be displayed simultaneously in this window and at the end of the launch request. </p>
 </Modal>:<Dialogs key={ui.dialog+ui.arg}/>}
 {ui.toast&&!ui.dialog&&<div className="toast" role="status" key={ui.toastId}>{ui.toast}{ui.undo&&<button className="link" onClick={()=>ui.undo?.()}><Undo2/>Undo</button>}<button className="i" aria-label="Hide Hints" onClick={()=>{ui.toast='';sync(false)}}><X size={14}/></button></div>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
