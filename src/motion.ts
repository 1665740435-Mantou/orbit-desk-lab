// Shared motion helpers: the gliding selection pill, pointer light and reveal origin.
import {reducedMotion} from './state'

// A container marked data-glide="<selector>" draws one pill behind the matching
// child (see motion.css). The pill springs to the new child when selection moves.
export function placeGliders(){
 for(const box of document.querySelectorAll<HTMLElement>('[data-glide]')){
  const on=box.querySelector<HTMLElement>(box.dataset.glide!)
  if(!on||!on.offsetWidth){box.removeAttribute('data-gliding');continue}
  // Sum layout offsets up to the container: entrance animations can make a wrapper
  // the offsetParent, and offsets (unlike client rects) ignore their transforms.
  const at=[0,0,on.offsetWidth,on.offsetHeight]
  for(let el:HTMLElement|null=on;el&&el!==box;el=el.offsetParent as HTMLElement|null){at[0]+=el.offsetLeft;at[1]+=el.offsetTop}
  const key=at.join()
  const shown=box.hasAttribute('data-gliding')
  if(shown&&box.dataset.at===key)continue
  ;['--gx','--gy','--gw','--gh'].forEach((name,i)=>box.style.setProperty(name,at[i]+'px'))
  box.dataset.at=key
  // The first placement jumps into position. Only later moves animate.
  box.dataset.gliding=shown?'live':'set'
 }
}

const lit='.angle,.clip,.tile,.version,.metrics>div,.draft-card,.staff-card,.concept,.story-head'
export function initMotion(){
 let frame=0,last:PointerEvent|undefined,held:HTMLElement|null=null
 const queue=()=>requestAnimationFrame(placeGliders)
 window.addEventListener('resize',queue)
 // Local component state (tool wheel, dialogs) can change without a store update.
 document.addEventListener('click',queue)
 document.fonts?.ready.then(queue)
 if(!matchMedia('(pointer: fine)').matches)return
 document.addEventListener('pointermove',e=>{
  last=e
  if(frame||reducedMotion())return
  frame=requestAnimationFrame(()=>{
   frame=0
   const el=(last!.target as Element).closest?.<HTMLElement>(lit)||null
   if(held&&held!==el){held.style.removeProperty('--px');held.style.removeProperty('--py')}
   held=el
   if(!el)return
   const r=el.getBoundingClientRect(),x=last!.clientX-r.left,y=last!.clientY-r.top
   el.style.setProperty('--mx',x+'px');el.style.setProperty('--my',y+'px')
   el.style.setProperty('--px',(x/r.width*2-1).toFixed(3));el.style.setProperty('--py',(y/r.height*2-1).toFixed(3))
  })
 },{passive:true})
}

// The day/night and theme reveals grow out of whatever was clicked.
export function revealFrom(e:{clientX:number,clientY:number,currentTarget:Element}){
 const r=e.currentTarget.getBoundingClientRect()
 const x=e.clientX||r.left+r.width/2,y=e.clientY||r.top+r.height/2
 const root=document.documentElement.style
 root.setProperty('--vx',x+'px');root.setProperty('--vy',y+'px')
}
