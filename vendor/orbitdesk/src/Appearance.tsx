import {useEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {motion,AnimatePresence} from 'motion/react'
import {lookInfo,type Look} from './looks'
import {Moon,Sun,Monitor} from 'lucide-react'
import {rpc} from './bridge'

type Mode='system'|'light'|'dark'
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
const scheme=matchMedia('(prefers-color-scheme: dark)')
const isDark=(mode:Mode)=>mode==='dark'||mode==='system'&&scheme.matches
function readMode():Mode{
 try{
  const mode=localStorage.getItem('orbit.appearance')
  if(mode==='light'||mode==='dark')return mode
 }catch{}
 return 'system'
}
export function useAppearance(reduced:boolean){
 const [simple,setSimple]=useState(()=>{try{return localStorage.getItem('orbit.layout')!=='full'}catch{return true}})
 function layout(value:boolean){
  setSimple(value)
  try{localStorage.setItem('orbit.layout',value?'simple':'full')}catch{}
 }
 const [mode,choose]=useState(readMode),[dark,paint]=useState(()=>isDark(mode))
 const [look,skin]=useState<Look>(()=>lookInfo(document.documentElement.dataset.look).id)
 const current=useRef(mode),sequence=useRef(0),transition=useRef<ViewTransition|null>(null)
 const [systemQuiet,setQuiet]=useState(()=>motionPreference.matches)
 const quiet=systemQuiet||reduced
 useEffect(()=>{
  const sync=()=>setQuiet(motionPreference.matches)
  motionPreference.addEventListener('change',sync)
  return ()=>motionPreference.removeEventListener('change',sync)
 },[])
 const root=document.documentElement
 function apply(value:Mode){
  const night=isDark(value)
  root.dataset.theme=night?'dark':'light'
  choose(value);paint(night)
 }
 useEffect(()=>{
  const sync=()=>{if(current.current==='system')apply('system')}
  sync()
  scheme.addEventListener('change',sync)
  return ()=>scheme.removeEventListener('change',sync)
 },[])
 useEffect(()=>{void rpc('appearance',{theme:dark?'dark':'light',mode}).catch(()=>{})},[dark,mode])
 function change(next:Mode,from:HTMLElement){
  const s=++sequence.current
  current.current=next
  try{localStorage.setItem('orbit.appearance',next)}catch{}
  transition.current?.skipTransition()
  transition.current=null
  if(quiet||motionPreference.matches||!document.startViewTransition||isDark(next)===dark||document.hidden){
   delete root.dataset.reveal;apply(next);return
  }
  const r=from.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
  root.style.setProperty('--reveal-x',x+'px')
  root.style.setProperty('--reveal-y',y+'px')
  root.style.setProperty('--reveal-r',Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+'px')
  root.dataset.reveal='yes'
  try{
   const v=document.startViewTransition(()=>{if(s===sequence.current)flushSync(()=>apply(next))})
   transition.current=v
   void v.ready.catch(()=>{})
   void v.finished.catch(()=>{if(s===sequence.current)apply(next)}).finally(()=>{
    if(s===sequence.current){transition.current=null;delete root.dataset.reveal}
   })
  }catch{delete root.dataset.reveal;apply(next)}
 }
 function flip(from:HTMLElement){change(isDark(current.current)?'light':'dark',from)}
 function style(next:Look){
  if(next===look&&root.dataset.look===look&&!transition.current)return
  try{localStorage.setItem('orbit.look',next)}catch{}
  const s=++sequence.current
  transition.current?.skipTransition();transition.current=null
  const update=()=>{if(s!==sequence.current)return;root.dataset.look=next;skin(next);apply(current.current)}
  if(quiet||motionPreference.matches||!document.startViewTransition||document.hidden){delete root.dataset.reveal;update();return}
  root.dataset.reveal='palette'
  try{
   const v=document.startViewTransition(()=>flushSync(update))
   transition.current=v;void v.ready.catch(()=>{})
   void v.finished.catch(update).finally(()=>{if(s===sequence.current){transition.current=null;delete root.dataset.reveal}})
  }catch{delete root.dataset.reveal;update()}
 }
 return {mode,dark,change,flip,quiet,look,style,simple,layout}
}
type Theme=ReturnType<typeof useAppearance>
export function ThemeToggle({theme}:{theme:Theme}){
 const {dark,quiet}=theme,Icon=dark?Sun:Moon,title=dark?'Switch to Day Mode':'Switch to Night Mode'
 return <button className="icon-btn theme-toggle" title={title} aria-label={title} onClick={e=>theme.flip(e.currentTarget)}>
  <AnimatePresence initial={false}>
   <motion.span key={String(dark)} initial={{opacity:0,scale:.5,rotate:-45}} animate={{opacity:1,scale:1,rotate:0}}
    exit={{opacity:0,scale:.5,rotate:45}} transition={{duration:quiet?0:.32,ease:[.22,1,.32,1]}}><Icon size={18}/></motion.span>
  </AnimatePresence>
 </button>
}
const modes=[['system','System',Monitor],['light','Day',Sun],['dark','Night',Moon]] as const
export function LayoutSettings({theme}:{theme:Theme}){
 return <div className="setting layout-setting"><div><b>Interface Layout</b><small>{theme.simple?'Show common operations as a priority, while the rest is in more tools':'Expand all navigation and operation panels'}</small></div>
  <div className="appearance-choices" role="group" aria-label="Interface Layout">{[true,false].map(simple=>
   <button key={String(simple)} aria-pressed={theme.simple===simple} onClick={()=>theme.layout(simple)}>
    {theme.simple===simple&&<motion.i layoutId="layout-choice" transition={{type:'spring',stiffness:460,damping:40}}/>}
    {simple?'Simple':'Complete'}
   </button>)}</div>
 </div>
}
export function ThemeSettings({theme}:{theme:Theme}){
 return <div className="setting theme-setting"><div><b>Appearance Mode</b><small>{theme.dark?'Pure black background, low-light card':'Current Day Mode'}, Select to Save on-board</small></div>
  <div className="appearance-choices" role="group" aria-label="Appearance Mode">{modes.map(([m,label,Icon])=>
   <button key={m} aria-pressed={theme.mode===m} onClick={e=>theme.change(m,e.currentTarget)}>
    {theme.mode===m&&<motion.i layoutId="appearance" transition={{type:'spring',stiffness:460,damping:40}}/>}
    <Icon size={15}/>{label}
   </button>)}</div>
 </div>
}
