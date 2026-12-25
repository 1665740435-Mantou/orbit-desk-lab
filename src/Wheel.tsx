import { ChevronDown,ChevronUp,Volume2,VolumeX } from 'lucide-react'
import { useLayoutEffect,useRef,type PointerEvent as Point,type ReactNode } from 'react'
import { s,sync } from './state'
import { prime,tick } from './tick'

const mod=(n:number,m:number)=>(n%m+m)%m
function distance(a:number,b:number,count:number){
 const gap=mod(a-b,count)
 return gap>count/2?gap-count:gap
}
function reduced(){return s.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches}
export function SoundSwitch(){
 const w=s.wheel,off=w.muted||w.volume===0
 return <button className="i sound" title={off?'Turn on the wheel':'Silent Wheel · Adjust Volume in Appearance Settings'} aria-label="Wheels" aria-pressed={!off} onClick={()=>{
  w.muted=!off;if(!w.volume)w.volume=38
  if(off)tick(0,true)
  sync()
 }}>{off?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>
}
export function SoundSettings(){
 const w=s.wheel
 return <section className="sound-settings">
  <div className="between"><div className="line"><SoundSwitch/><b>Wheels</b></div>
  <div className="seg">{(['Mechanical','Wood','Crisp'] as const).map(k=><button key={k} aria-pressed={w.sound===k} onClick={()=>{w.sound=k;sync();tick(0,true)}}>{k}</button>)}</div></div>
  <div className="line volume"><input aria-label="Wheel Volume" type="range" min="0" max="100" value={w.volume} onChange={e=>{w.volume=e.currentTarget.valueAsNumber;w.muted=!w.volume;sync();tick()}}/><output>{w.muted?'Mute':w.volume+'%'}</output><button className="link" disabled={w.muted||!w.volume} onClick={()=>tick(0,true)}>Try it</button></div>
 </section>
}
type PickerProps={
 label:string,rows:{id:string,label:string,body:ReactNode}[],value:number,
 change:(next:number)=>void,open?:()=>void,variant:'angle'|'tool'|'idea',
 focus?:boolean,children?:ReactNode
}
// Only the nearest index is React state. Move the cylinder between detents
// using compositor transforms so a fast swipe never re-renders on every frame.
export function Wheel({label,rows,value,change,open,variant,focus,children}:PickerProps){
 const ref=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null)
 const n=rows.length,side=Math.min(Math.floor(n/2),variant==='angle'?2:3)
 const r=useRef({pos:value,index:value,frame:0,delta:0,at:0,dirty:false,
  grab:null as null|{id:number,y:number,origin:number,unit:number,v:number,lastY:number,time:number}})
 const state=r.current
 function paint(at:number){
  const root=ref.current
  if(!root)return
  state.pos=at
  const visible=side+.52
  for(const [i,item] of Array.from(root.querySelectorAll<HTMLButtonElement>('.wheel-item')).entries()){
   const d=distance(i,at,n),a=Math.abs(d)
   // A two-tool group has only one neighbour. Keep it on a bounded track.
   const pos=n===2?i-at:d
   const y=pos*(1-.017*Math.min(9,a*a))
   const op=Math.min(1,Math.max(0,(visible-a)*1.9),n%2===0&&n>2?Math.max(0,(n/2-a)*2.3):1)
   item.style.opacity=String(op*Math.max(.34,1-.175*a))
   item.style.transform='translate3d(0,'+(100*y-50)+'%,0) rotateX('+(-pos*8.5)+'deg) scale('+(1-Math.min(.14,.029*a))+')'
   item.style.visibility=op<.02?'hidden':'visible'
  }
  root.style.setProperty('--tick-offset',String((at%1)*100))
 }
 function glide(goal:number){
  cancelAnimationFrame(state.frame)
  const start=state.pos,span=goal-start
  if(reduced()||Math.abs(span)<.003){paint(mod(goal,n));return}
  const begin=performance.now(),duration=Math.min(240,170+Math.abs(span)*29)
  const draw=(now:number)=>{
   const f=Math.min(1,Math.max(0,(now-begin)/duration))
   if(f===1){paint(mod(goal,n));return}
   const a=f-1
   paint(start+span*(1+2.1*a**3+1.1*a*a))
   state.frame=requestAnimationFrame(draw)
  }
  state.frame=requestAnimationFrame(draw)
 }
 function choose(k:number,animate=true,way=0){
  const prev=state.index,index=mod(k,n)
  if(animate){
   let diff=n===2?index-state.pos:distance(index,state.pos,n)
   if(way&&diff*way<0&&Math.abs(diff)>.8&&n===3)diff+=Math.sign(way)*n
   glide(state.pos+diff)
  }
  if(index===prev)return
  const items=ref.current!.querySelectorAll<HTMLButtonElement>('.wheel-item')
  const follow=ref.current!.contains(document.activeElement)
  state.index=index
  tick(way||distance(index,prev,n))
  change(index)
  if(follow){items[index].style.visibility='visible';items[index].focus({preventScroll:true})}
 }
 function step(dir:number){
  if(n>1)choose(state.index+dir,true,dir)
 }
 const stepRef=useRef(step)
 useLayoutEffect(()=>{
  stepRef.current=step
  if(value!==state.index){
   cancelAnimationFrame(state.frame);state.index=value;paint(value)
  }
 })
 const ids=rows.map(v=>v.id).join('|')
 useLayoutEffect(()=>{
  paint(value)
  state.index=value;state.grab=null;state.dirty=false
  const el=surface.current!
  function wheel(e:WheelEvent){
   if(n<2||e.ctrlKey||e.metaKey||e.altKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
   e.preventDefault()
   if(state.grab)return
   const now=performance.now(),dy=e.deltaY
   if(now-state.at>170||Math.sign(dy)!==Math.sign(state.delta))state.delta=0
   state.at=now
   if(e.deltaMode!==0||Math.abs(dy)>=53){state.delta=0;stepRef.current(Math.sign(dy));return}
   state.delta+=dy
   if(Math.abs(state.delta)>=46){state.delta=0;stepRef.current(Math.sign(dy))}
  }
  el.addEventListener('wheel',wheel,{passive:false})
  if(focus&&el.closest('dialog[open]'))ref.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
  return ()=>{cancelAnimationFrame(state.frame);el.removeEventListener('wheel',wheel)}
 },[ids])
 function down(e:Point<HTMLDivElement>){
  if(e.button!==0||!e.isPrimary)return
  prime()
  state.dirty=false
  if(n<=1)return
  const button=(e.target as HTMLElement).closest('button')||e.currentTarget
  button.setPointerCapture(e.pointerId)
  state.grab={id:e.pointerId,y:e.clientY,origin:state.pos,unit:ref.current!.querySelector('button')!.offsetHeight,v:0,lastY:e.clientY,time:e.timeStamp}
 }
 function drag(e:Point<HTMLDivElement>){
  const g=state.grab
  if(!g||e.pointerId!==g.id)return
  const dy=g.y-e.clientY
  if(!state.dirty&&Math.abs(dy)<5)return
  state.dirty=true
  cancelAnimationFrame(state.frame)
  const pos=n===2?Math.max(0,Math.min(1,g.origin+dy/g.unit)):g.origin+dy/g.unit
  g.v=.55*g.v+.45*(g.lastY-e.clientY)/Math.max(8,e.timeStamp-g.time)
  g.lastY=e.clientY;g.time=e.timeStamp
  paint(reduced()?Math.round(pos):pos)
  choose(Math.round(pos),false,Math.sign(g.v))
 }
 function up(e:Point<HTMLDivElement>){
  const g=state.grab
  if(!g||e.pointerId!==g.id)return
  state.grab=null
  if(!state.dirty)return
  const momentum=n===2||e.type!=='pointerup'||reduced()||e.timeStamp-g.time>70?0:Math.max(-1.2,Math.min(1.2,g.v*29/g.unit))
  choose(Math.round(state.pos+momentum),true,Math.sign(momentum))
 }
 return <div ref={surface} className={'wheel-deck '+variant+'-deck'}>
 <div className="tumbler" data-count={n} aria-label={label} role="group" onKeyDown={e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.nativeEvent.isComposing)return
  if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  if(e.key==='Home'||e.key==='End')choose(e.key==='Home'?0:n-1)
  else step(({ArrowDown:1,ArrowUp:-1,ArrowLeft:-1,ArrowRight:1,PageDown:Math.min(n-1,3),PageUp:-Math.min(n-1,3)} as Record<string,number>)[e.key])
 }}>
 <div className="cylinder" ref={ref} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onClickCapture={e=>{if(state.dirty&&e.detail){state.dirty=false;e.preventDefault();e.stopPropagation()}}}>
 <div className="wheel-lens" aria-hidden="true"/><i className="notches" aria-hidden="true"/>
 {rows.map(({label,id,body},i)=><button key={id} type="button" data-wheel-id={id} aria-pressed={i===value}
   aria-label={label} tabIndex={i===value?0:-1} data-focus={focus&&i===value?'':undefined}
   className={'wheel-item '+(variant==='angle'?'angle':'')}
   onClick={e=>{
    e.currentTarget.focus({preventScroll:true})
    if(i===state.index){if(open)open();else change(i)}
    else choose(i)
   }}>{body}</button>)}
 </div>
 {n>1&&<div className="wheel-arrows">
  <button className="i" aria-label={'Previous'+label} onClick={()=>step(-1)}><ChevronUp size={16}/></button>
  <span><b>{String(value+1).padStart(2,'0')}</b><em>/</em>{String(n).padStart(2,'0')}</span>
  <button className="i" aria-label={'Next'+label} onClick={()=>step(1)}><ChevronDown size={16}/></button>
 </div>}
 </div>
 {children}
 </div>
}