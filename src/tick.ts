import {s} from './state'

// Synthesise a short detent. Each material has a body resonance, a bright
// transient, and a lighter return as the spring locks into the next notch.
type Material=typeof s.wheel.sound
const profiles:Record<Material,number[]>={
 Mechanical:[670,1630,3220,.0065,.27,.0062],
 Wood:[433,887,1770,.010,.17,.009],
 Crisp:[1180,2600,4080,.012,.12,.004]
}
function detent(ctx:AudioContext,kind:Material){
 const [low,mid,high,tail,grit,rebound]=profiles[kind]||profiles['Mechanical']
 const hz=ctx.sampleRate, buffer=ctx.createBuffer(1,Math.ceil(hz*.063),hz)
 const out=buffer.getChannelData(0),tau=2*Math.PI
 let seed=81,prev=0
 function strike(t:number){
  if(t<0)return 0
  seed=seed*16807%2147483647
  const noise=seed/1073741824-1,edge=noise-prev
  prev=noise
  return (1-Math.exp(-t*9500))*(
   Math.exp(-t/tail)*(.48*Math.sin(tau*low*t)+.21*Math.sin(tau*mid*t))+
   Math.exp(-t/.0028)*.32*Math.sin(tau*high*t)+
   Math.exp(-t/.0013)*grit*edge)
 }
 for(let i=0;i<out.length;i++){
  const t=i/hz
  out[i]=(strike(t)+.33*strike((t-rebound)*.87))*Math.min(1,(out.length-i)/160)
 }
 return buffer
}
let ctx:AudioContext|undefined
const samples=new Map<Material,AudioBuffer>()
let last=-Infinity
export function prime(){
 if(!s.wheel.volume||s.wheel.muted||!window.AudioContext)return
 try{
  if(!ctx)ctx=new AudioContext({latencyHint:'interactive'})
  if(ctx.state==='suspended'&&navigator.userActivation.hasBeenActive)void ctx.resume().catch(()=>{})
 }catch{/* A disabled audio device must never block selection. */}
}
export function tick(dir=0,preview=false){
 const {sound,muted,volume}=s.wheel
 if(muted||!volume||!Number.isFinite(volume))return
 prime()
 const c=ctx
 if(!c||c.state==='suspended'&&!navigator.userActivation.hasBeenActive||(!preview&&performance.now()-last<42))return
 last=performance.now()
 try{
  let buffer=samples.get(sound)
  if(!buffer){buffer=detent(c,sound);samples.set(sound,buffer)}
  const voice=c.createBufferSource(),gain=c.createGain()
  voice.buffer=buffer
  voice.playbackRate.value=dir<0?.953:dir>0?1.027:1
  gain.gain.value=Math.min(1,volume/100)*.73
  voice.connect(gain).connect(c.destination)
  voice.onended=()=>{voice.disconnect();gain.disconnect()}
  voice.start()
 }catch{/* Silent fallback for unavailable audio backends. */}
}