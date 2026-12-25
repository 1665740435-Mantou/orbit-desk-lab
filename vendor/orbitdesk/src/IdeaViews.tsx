import {useEffect,useRef,useState,type ReactNode,type PointerEvent as ReactPointer} from 'react'
import {AnimatePresence,motion,useMotionValue,useTransform} from 'motion/react'
import {ArrowRight,Check,ChevronLeft,ChevronRight,CircleCheck,Columns3,GalleryHorizontalEnd,GripVertical,Lightbulb,List,MousePointer2,Star} from 'lucide-react'
import {useDesk} from './desk'
import {ease} from './ui'
import {stamp,type Idea} from './model'
import {stageLabels,type Stage} from './ideaModel'
import {projectFor} from './campaign'
export const layouts=[['list','List',List],['board','Watch the board',Columns3],['focus','Roll the card',GalleryHorizontalEnd]] as const
export type Layout=typeof layouts[number][0]
export function storedLayout():Layout{
 try{
  const value=localStorage.getItem('orbit.studio.layout')
  if(value==='board'||value==='focus')return value
 }catch{}
 return 'list'
}
export function LayoutSwitch({value,set}:{value:Layout,set:(k:Layout)=>void}){
 const quiet=useDesk().theme.quiet
 return <div className="layout-switch" role="group" aria-label="Select a theme pool view">
  {layouts.map(([v,label,Icon],i)=><button title={label+' · Alt + '+(i+1)} key={v} aria-pressed={value===v} onClick={()=>set(v)}>
   {value===v&&<motion.i layoutId="idea-layout" transition={quiet?{duration:0}:{type:'spring',stiffness:460,damping:38}}/>}<Icon size={14}/>{label}
  </button>)}
 </div>
}
const columns=[['idea',Lightbulb],['candidate',Star],['confirmed',CircleCheck]] as const
type Lane=typeof columns[number][0]
type Move=(x:Idea,s:Exclude<Stage,'confirmed'>)=>void
type Capture={card:Idea,x:number,y:number,id:number,el:HTMLButtonElement,rect:DOMRect,started:boolean}
const spring={type:'spring' as const,stiffness:430,damping:37,mass:.98}
export function IdeaBoard({list,move,selected}:{list:Idea[],move:Move,selected:string}){
 const d=useDesk(),quiet=d.theme.quiet
 const [limit,more]=useState(18),[drag,setDrag]=useState<Capture|null>(null),[over,setOver]=useState<Lane|null>(null)
 const root=useRef<HTMLDivElement>(null),hold=useRef<Capture|null>(null),suppress=useRef('')
 const x=useMotionValue(0),y=useMotionValue(0)
 const tilt=useTransform(x,[-400,0,400],quiet?[0,0,0]:[-3,0,3])
 const open=(i:Idea)=>d.show({type:'detail',account:i.account,idea:i.id})
 const decide=(i:Idea)=>d.show({type:'decide',account:i.account,idea:i.id})
 const laneAt=(clientX:number,clientY:number)=>{
  const lanes=root.current?.querySelectorAll<HTMLElement>('[data-lane]')
  if(lanes)for(const el of lanes){
   const r=el.getBoundingClientRect()
   if(clientX>=r.left&&clientX<=r.right&&clientY>=r.top&&clientY<=r.bottom)return el.dataset.lane as Lane
  }
  return null
 }
 function down(e:ReactPointer<HTMLButtonElement>,card:Idea){
  if(!e.isPrimary||e.button!==0||d.busy||hold.current)return
  suppress.current=''
  if(card.stage==='confirmed')return
  const el=e.currentTarget
  el.setPointerCapture(e.pointerId)
  hold.current={card,id:e.pointerId,el,x:e.clientX,y:e.clientY,rect:el.getBoundingClientRect(),started:false}
 }
 function moving(e:ReactPointer){
  const h=hold.current
  if(!h||h.id!==e.pointerId)return
  const dx=e.clientX-h.x,dy=e.clientY-h.y
  if(!h.started){
   if(Math.hypot(dx,dy)<6)return
   h.started=true
   setDrag({...h})
  }
  const visible=root.current?.getBoundingClientRect()
  const left=Math.max(10,visible?.left||0),right=Math.min(innerWidth-10,visible?.right||innerWidth-10)
  x.set(Math.max(left-h.rect.left,Math.min(right-h.rect.right,dx)))
  y.set(Math.max(66-h.rect.top,Math.min(innerHeight-h.rect.top-106,dy)))
  setOver(laneAt(e.clientX,e.clientY))
 }
 function cancel(){
  const h=hold.current
  hold.current=null
  if(!h)return
  if(h.started)suppress.current=h.card.id
  if(h.el.hasPointerCapture(h.id))h.el.releasePointerCapture(h.id)
  setDrag(null);setOver(null)
 }
 function drop(e:ReactPointer){
  const h=hold.current
  if(!h||h.id!==e.pointerId)return
  const lane=laneAt(e.clientX,e.clientY)
  cancel()
  if(!lane||!h.started||lane===h.card.stage||d.busy||d.modal||d.ask)return
  if(lane==='confirmed'){decide(h.card);return}
  move(h.card,lane)
 }
 useEffect(()=>{
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&hold.current){e.preventDefault();e.stopImmediatePropagation();cancel()}}
  window.addEventListener('blur',cancel);window.addEventListener('keydown',escape,true)
  return()=>{window.removeEventListener('blur',cancel);window.removeEventListener('keydown',escape,true)}
 },[])
 useEffect(()=>{if(d.modal||d.ask)cancel()},[d.modal,d.ask])
 const rect=root.current?.getBoundingClientRect()
 return <>
  <div className="row board-hint"><MousePointer2 size={13}/>Click to see, drag to adjust progress. You need to confirm it after dragging to ” confirmed ”. </div>
  <div ref={root} className={'idea-board'+(drag?' holding':'')} onPointerMove={moving} onPointerUp={drop} onPointerCancel={cancel}>
   {columns.map(([stage,Icon])=>{
    const group=list.filter(i=>i.stage===stage)
    const lit=!!drag&&drag.card.stage!==stage&&over===stage
    return <div key={stage} className={'idea-lane'+(lit?' receiving':'')} data-lane={stage}>
     <div className="lane-heading"><Icon size={15}/><b>{stageLabels[stage]}</b><span>{group.length}</span>
      {lit&&<em>{stage==='confirmed'?'Check it out when you’re loose':'Unlock moving in'}</em>}</div>
     {!group.length&&<div className="lane-blank"><Icon size={20}/><span>{stage==='confirmed'?'Waiting for you to confirm the selection':stage==='candidate'?'And drag all the inspirations that you want to do here':'Recording ideas, or looking for a hot spot'}</span></div>}
     {group.slice(0,limit).map(i=>{
      const project=projectFor(d.db,i)
      return <motion.div key={i.id} className={'lane-card'+(drag?.card.id===i.id?' lifting':'')+(selected===i.id?' picked':'')}
       layout={quiet?false:'position'} layoutId={quiet?undefined:'lane-'+i.id} transition={spring}>
       <button className="board-tile" title={i.title} onPointerDown={e=>down(e,i)} onLostPointerCapture={cancel}
        onClick={e=>{if(e.detail&&suppress.current===i.id){suppress.current='';return}open(i)}}>
        <span className="tile-title">{stage!=='confirmed'&&<GripVertical size={15}/>}<b>{i.title}</b></span>
        {i.hook&&<span className="tile-hook">{i.hook}</span>}
        <span className="tile-byline ellipsis">{project?.name||i.source}</span>
       </button>
       <div className="between"><small>{stage==='confirmed'&&i.history.at(-1)?.due?'Planned '+i.history.at(-1)?.due:stamp(i.updated)}</small>
        {stage==='confirmed'?<button className="textlink" onClick={()=>open(i)}>View<ArrowRight size={12}/></button>:
         <button className="textlink" disabled={d.busy} onClick={()=>stage==='idea'?move(i,'candidate'):decide(i)}>
          {stage==='idea'?<><Star size={12}/>Candidature</>:<><Check size={13}/>Confirming the choice</>}</button>}
       </div>
      </motion.div>
     })}
     {group.length>limit&&<button className="textlink" onClick={()=>more(n=>n+18)}>Show More · {group.length-limit}</button>}
    </div>
   })}
   {drag&&rect&&<motion.div className="floating-topic" style={{x,y,rotate:tilt,left:drag.rect.left-rect.left,top:drag.rect.top-rect.top,width:drag.rect.width}}
    initial={quiet?false:{scale:.99}} animate={{scale:quiet?1:1.04}} transition={spring}><b>{drag.card.title}</b><small>{over==='confirmed'?'Get to the confirmation page when you’re loose':over?'Move to'+stageLabels[over]:'Just pull one in, and let go'}</small></motion.div>}
  </div>
 </>
}
function SwipeCard({children,go,can,id}:{children:ReactNode,go:(d:number)=>void,can:boolean,id:string}){
 const quiet=useDesk().theme.quiet
 const x=useMotionValue(0),tilt=useTransform(x,[-240,0,240],quiet?[0,0,0]:[-4,0,4])
 return <motion.article className="swipe-paper" key={id} style={{x,rotate:tilt}} drag={can?'x':false}
  dragConstraints={{left:0,right:0}} dragElastic={.67} dragMomentum={false} dragTransition={{bounceStiffness:465,bounceDamping:37}}
  onDragEnd={(_,info)=>{
   const off=info.offset.x
   if(Math.abs(off)>70||Math.abs(off)>28&&Math.abs(info.velocity.x)>530)go(off>0?-1:1)
  }}>{children}</motion.article>
}
export function FocusDeck({active,list,pick,children}:{active:Idea,list:Idea[],pick:(id:string)=>void,children:ReactNode}){
 const d=useDesk(),quiet=d.theme.quiet
 const [side,set]=useState(1)
 const index=list.findIndex(v=>v.id===active.id),total=list.length
 const root=useRef<HTMLDivElement>(null)
 function go(dir:number){
  if(total<2||d.modal||d.ask)return
  set(dir);pick(list[(index+dir+total)%total].id)
  const rect=root.current?.getBoundingClientRect()
  if(rect&&rect.top<45)root.current?.scrollIntoView({behavior:quiet?'instant':'smooth',block:'start'})
 }
 useEffect(()=>{
  const keyboard=(e:KeyboardEvent)=>{
   if(d.ask||d.modal||e.isComposing||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.keyCode===229)return
   if((e.target as Element)?.closest?.('input,textarea,select,[contenteditable],.studio-accounts,summary'))return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}
  }
  window.addEventListener('keydown',keyboard)
  return()=>window.removeEventListener('keydown',keyboard)
 })
 return <div className="focus-deck" ref={root}>
  <div className="deck-navigation">
   <button className="icon-btn" title="Previous" aria-label="Previous" disabled={total<2} onClick={()=>go(-1)}><ChevronLeft size={18}/></button>
   <b aria-live="polite">{String(index+1).padStart(2,'0')}<em> / {String(total).padStart(2,'0')}</em></b>
   <button className="icon-btn" title="Next" aria-label="Next" disabled={total<2} onClick={()=>go(1)}><ChevronRight size={18}/></button>
   <div className="deck-progress"><motion.i animate={{scaleX:(index+1)/total}} transition={quiet?{duration:0}:spring}/></div>
   <small>{total>1?'Drag right left or flip card with the arrow key':'There’s only one card at the moment'}</small>
  </div>
  <div className={'deck-stack'+(total>1?' layered':'')}>
   <AnimatePresence initial={false} mode="popLayout" custom={side}>
    <motion.div key={active.id} custom={side} className="deck-sheet"
     variants={{incoming:(n:number)=>({opacity:0,x:quiet?0:n*115,scale:quiet?1:.96,rotate:quiet?0:n*2}),
      settle:{opacity:1,x:0,rotate:0,scale:1},gone:(n:number)=>({opacity:0,x:quiet?0:-n*160,scale:quiet?1:.96,rotate:quiet?0:-n*4,transition:{duration:quiet?0:.18,ease}})}}
     initial="incoming" animate="settle" exit="gone" transition={quiet?{duration:0}:{...spring,stiffness:340}}>
     <SwipeCard go={go} id={active.id} can={total>1}>{children}</SwipeCard>
    </motion.div>
   </AnimatePresence>
  </div>
 </div>
}
