import { ChevronsLeftRight,Pause,Play,RotateCcw } from 'lucide-react'
import { useEffect,useRef,useState } from 'react'
import { episode,media,Modal } from './common'
import { close,review,s,ui,byId,toast } from './state'

// The two local demo cuts share their 24 fps, 3-second timeline. Scrubbing
// seeks both decoders and stops the clock before showing a particular frame.
export function Wipe(){
 const first=useRef<HTMLVideoElement>(null),second=useRef<HTMLVideoElement>(null)
 const [split,move]=useState(50),[frame,show]=useState(0),[playing,mark]=useState(false)
 const task=byId(ui.arg)!
 const [ready,prepared]=useState(false)
 useEffect(()=>{
  const a=first.current!,b=second.current!
  let raf=0,last=0,stable=0
  function loaded(){
   if(a.readyState<3||b.readyState<3||raf)return
   // During first decoder startup canplay may fire in the middle of several
   // very expensive paints. Wait for a short stable interval after both.
   const start=performance.now()
   function paint(now:number){
    if(now-last>30)stable=now
    last=now
    if(now-stable>65||now-start>800){prepared(true);return}
    raf=requestAnimationFrame(paint)
   }
   raf=requestAnimationFrame(paint)
  }
  a.addEventListener('canplay',loaded);b.addEventListener('canplay',loaded);loaded()
  return ()=>{cancelAnimationFrame(raf);a.removeEventListener('canplay',loaded);b.removeEventListener('canplay',loaded)}
 },[])
 function stop(){first.current?.pause();second.current?.pause();mark(false)}
 function seek(v:number){
  stop()
  first.current!.currentTime=second.current!.currentTime=v/24
  show(v)
 }
 async function toggle(){
  if(!ready)return
  const a=first.current!,b=second.current!
  if(playing){stop();return}
  if(a.ended||b.ended||a.currentTime>2.955)seek(0)
  try{await Promise.all([a.play(),b.play()]);if(!a.paused&&!b.paused)mark(true)}
  catch{if(a.isConnected){stop();close();toast('The screen is not available for the moment, so you can go back to the side preview. ')}}
 }
 useEffect(()=>{
  if(!playing)return
  const a=first.current!,b=second.current!
  let handle=0
  function end(){stop();show(71)}
  function update(_:number,info:VideoFrameCallbackMetadata){
   show(Math.min(71,Math.round(info.mediaTime*24)))
   if(!b.seeking&&Math.abs(b.currentTime-a.currentTime)>.055)b.currentTime=a.currentTime
   handle=a.requestVideoFrameCallback(update)
  }
  a.addEventListener('ended',end);b.addEventListener('ended',end)
  handle=a.requestVideoFrameCallback(update)
  return ()=>{a.cancelVideoFrameCallback(handle);a.removeEventListener('ended',end);b.removeEventListener('ended',end)}
 },[playing])
 return <Modal wide title="Slide comparison"
 foot={<><button className="link" onClick={close}>Back to the manuscript</button>{['A','B'].map(v=><button className="ghost" key={v} onClick={()=>{s.chosen[task.id]=v;close();review(task)}}>Use {v} Version</button>)}</>}>
 <div className="wipe">
 <video muted onError={()=>{close();toast('Video B Cannot initialise Evolution’s mail component')}} ref={second} playsInline preload="auto" src={episode('B')} style={{backgroundImage:'url("'+media('b')+'")'}}/>
 <video muted onError={()=>{close();toast('Video A Cannot initialise Evolution’s mail component')}} ref={first} playsInline preload="auto" src={episode('A')} style={{backgroundImage:'url("'+media('a')+'")',clipPath:'inset(0 '+(100-split)+'% 0 0)'}}/>
 <b>A　Panorama advanced</b><b>B　Distance</b>
 <i style={{left:split+'%'}}><ChevronsLeftRight size={21}/></i>
 <input data-focus aria-label="Organisation" aria-valuetext={'A Version '+split+'%'} type="range" min={0} max={100} value={split} onChange={e=>move(e.target.valueAsNumber)} onKeyDown={e=>{if(e.key===' '){e.preventDefault();if(!e.repeat)void toggle()}}}/>
 </div>
 <div className="line transport">
 <button className="i" disabled={!ready} aria-label={playing?'Pause Contrast':'Synchronise Play'} onClick={toggle}>{playing?<Pause/>:<Play/>}</button>
 <input disabled={!ready} aria-label="Header Frame Position" type="range" min={0} max={71} step={1} value={frame} onChange={e=>seek(e.target.valueAsNumber)}/>
 <small>{ready?String(frame+1).padStart(2,'0')+' / 72 frames':'Loading…'}</small>
 <button className="i" title="Centre and return to the frame" aria-label="Reset Contrast" onClick={()=>{move(50);seek(0)}}><RotateCcw/></button></div>
 <small>Drag the image to see the difference, drag the progress bar to check the frame. Only draft feedback is generated when used. </small>
 </Modal>
}