// FM tuning knob. Turning it moves the selection through the current queue.
// Rotation and detent handling follow the formal version's Transport.tsx.
import {SkipBack,SkipForward} from 'lucide-react'
import {useEffect,useLayoutEffect,useRef,type KeyboardEvent as Key,type PointerEvent as Point} from 'react'
import {prime,tick} from '../tick'

const mod=(n:number,m:number)=>((n%m)+m)%m
const two=(n:number)=>String(n).padStart(2,'0')

export function TuningKnob({total,value,select,name}:{total:number,value:number,select:(i:number)=>void,name:string}){
 const knob=useRef<HTMLDivElement>(null)
 const state=useRef({value,total,turn:0,select})
 const grip=useRef<null|{id:number,cx:number,cy:number,a:number,trail:number,step:number,base:number}>(null)
 const step=total>1?360/(total*Math.max(1,Math.ceil(12/total))):30
 const paint=(angle:number)=>knob.current?.style.setProperty('--turn',angle+'deg')
 // Read the newest position synchronously so fast wheel events do not repeat a step.
 function move(offset:number){
  const c=state.current
  if(c.total<2||!offset)return
  const index=mod(c.value+offset,c.total)
  if(index===c.value)return
  c.turn+=offset*step;c.value=index
  if(!grip.current)paint(c.turn)
  tick(Math.sign(offset));c.select(index)
 }
 const moveRef=useRef(move)
 useLayoutEffect(()=>{
  moveRef.current=move
  const c=state.current
  c.select=select
  let delta=value-c.value
  c.total=total
  if(delta){
   if(Math.abs(delta)>total/2)delta-=Math.sign(delta)*total
   c.turn+=delta*step;c.value=value
  }
  if(!grip.current)paint(c.turn)
 })
 useEffect(()=>{
  const el=knob.current
  if(!el)return
  let at=0,sum=0
  function roll(e:WheelEvent){
   if(e.ctrlKey||e.metaKey||e.altKey||!e.deltaY)return
   e.preventDefault()
   const now=performance.now()
   if(now-at>170||Math.sign(e.deltaY)!==Math.sign(sum))sum=0
   at=now;sum+=e.deltaY*(e.deltaMode===1?25:1)
   if(Math.abs(sum)>=40){moveRef.current(Math.sign(sum));sum=0}
  }
  el.addEventListener('wheel',roll,{passive:false})
  return ()=>el.removeEventListener('wheel',roll)
 },[])
 const angle=(x:number,y:number)=>Math.atan2(y,x)*180/Math.PI
 function down(e:Point<HTMLDivElement>){
  if(total<2||!e.isPrimary||e.button!==0)return
  const el=e.currentTarget,r=el.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2
  el.focus({preventScroll:true});el.setPointerCapture(e.pointerId);el.setAttribute('data-grip','');prime()
  grip.current={id:e.pointerId,cx,cy,a:angle(e.clientX-cx,e.clientY-cy),trail:0,step:0,base:state.current.turn}
 }
 function drag(e:Point<HTMLDivElement>){
  const g=grip.current
  if(!g||e.pointerId!==g.id)return
  const dx=e.clientX-g.cx,dy=e.clientY-g.cy
  if(Math.hypot(dx,dy)<6)return
  const next=angle(dx,dy)
  g.trail+=mod(next-g.a+180,360)-180;g.a=next
  const now=Math.round(g.trail/step)
  if(now!==g.step){const d=now-g.step;g.step=now;moveRef.current(d);state.current.turn=g.base+now*step}
  paint(g.base+g.trail)
 }
 function release(e:Point<HTMLDivElement>){
  if(!grip.current||e.pointerId!==grip.current.id)return
  grip.current=null;e.currentTarget.removeAttribute('data-grip');paint(state.current.turn)
 }
 function keys(e:Key<HTMLDivElement>){
  const d=({ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[e.key]
  if(!d)return
  e.preventDefault();e.stopPropagation();move(d)
 }
 return <div className="tuner">
  <div className="jog-drive" role="slider" tabIndex={total>1?0:-1} ref={knob} aria-label="Task Rotation" aria-valuemin={1} aria-valuemax={total} aria-valuenow={value+1} aria-valuetext={name}
   aria-disabled={total<2} title="Drag, scroll or switch tasks with the arrow key" onKeyDown={keys} onPointerDown={down} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
   <span className="knob-body" aria-hidden="true"><span className="index-ring"/><span className="dial-bed"/><span className="cap-shadow"/><span className="knurl"/><span className="knob-face"><span className="brushed-metal"/><span className="indicator"><b/></span></span></span>
  </div>
  <div className="tuner-read">
   <small key={value}>{name}</small>
   <div className="line">
    <button className="cap-key" disabled={total<2} aria-label="Previous" onClick={()=>move(-1)}><SkipBack size={13} fill="currentColor"/></button>
    <span className="digits"><b>{two(value+1)}</b><i>/</i>{two(total)}</span>
    <button className="cap-key" disabled={total<2} aria-label="Next" onClick={()=>move(1)}><SkipForward size={13} fill="currentColor"/></button>
   </div>
  </div>
 </div>
}
