// Decorative art for each look. Everything here is aria-hidden and carries no
// information the text beside it does not already say.
import {Aperture,Clapperboard,Disc3,PenTool,ScanLine} from 'lucide-react'
import {memo,useLayoutEffect,useRef,type CSSProperties} from 'react'
import {s,type Agent,type ID,type Page,type Task} from '../state'
import {glyphPaths,sprites} from './glyphs'
import {drawObservatory,mapHeight,mapWidth} from './observatory'

const art=(name:string)=>'./assets/themes/'+name+'.webp'
export const pageIndex=(p:Page)=>(['Today','Stories','Accounts','Team'] as const).indexOf(p)

export type Plate='eclipse'|'grok'|'dot'|'gemini'|'duet'
const scenic:Record<Plate,[string,string]>={eclipse:['eclipse','single'],grok:['speed','upper'],dot:['speed','lower'],gemini:['wave','upper'],duet:['wave','lower']}
export const accountPlate=(id:ID):Plate=>id==='bl2'?'grok':id==='dy1'||id==='dy2'?'dot':id==='red'?'gemini':id==='bl1'?'eclipse':'duet'
// Background plates are stock art. They never stand in for a post or a user's own media.
export function FilmStill({plate}:{plate:Plate}){
 const [file,part]=scenic[plate]
 return <span className={'film-still film-'+plate} aria-hidden="true"><span className={'film-frame '+part}><img draggable={false} alt="" src={art(file)}/></span></span>
}

// A task's own cover always wins: the picture should help recognise the content.
export function Still({t}:{t:Task}){
 if(t.asset)return <span className="film-still cover-still" aria-hidden="true"><img src={'./assets/'+(t.asset==='hero'?'debut':t.asset)+'.webp'} alt="" draggable={false}/></span>
 return <FilmStill plate={accountPlate(t.account)}/>
}

export function memberArt(who:Agent){
 if(s.look==='pixel')return <svg viewBox="0 0 21 21" shapeRendering="crispEdges">{sprites[who]}</svg>
 if(s.look==='ink')return <i className={'creature creature-'+who}><img src={art('creatures')} alt="" draggable={false}/></i>
 if(s.look==='cinema'){
  const Icon={grok:Clapperboard,dot:Disc3,gemini:PenTool}[who]
  return <><FilmStill plate={who}/><Icon className="cast" strokeWidth={2}/></>
 }
 return null
}

export function Lettering({text}:{text:string}){
 const chars=Array.from(text)
 if(s.look!=='pixel'||!chars.every(c=>glyphPaths[c]))return <>{text}</>
 return <span className="display-pixels"><span className="sr-only">{text}</span>
  <svg aria-hidden="true" viewBox={'0 0 '+(chars.length*16-3)+' 13'} fill="currentColor" shapeRendering="crispEdges">
   {chars.map((c,i)=><path key={i} d={glyphPaths[c]} transform={'translate('+(i*16)+' 0)'}/>)}
  </svg></span>
}

const Observatory=memo(function Observatory({dark}:{dark:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{const ctx=ref.current?.getContext('2d',{willReadFrequently:true});if(ctx)drawObservatory(ctx,dark)},[dark])
 return <div className="observatory"><canvas width={mapWidth} height={mapHeight} ref={ref}/>
  <div className="star-cells"><i/><i/><i/><i/></div><b className="shooting"/><div className="ripples"><i/><i/><i/></div><b className="beacon"/></div>
})

// Two eased slides, half a period apart, trace an ellipse using transforms only,
// so the planets never make the page repaint.
const orbits=[[380,58,38,5,'19s'],[280,40,26,3.5,'-13s'],[455,80,0,2.5,'31s']] as const
const Orbit=()=><div className="art-orbit">{orbits.map(([w,h,x,r,time],i)=>
 <span key={i} className="ring" style={{'--w':w+'px','--h':h+'px','--x':x+'px','--r':r+'px','--t':time.replace('-','')} as CSSProperties}><span className={'slide'+(time[0]==='-'?' back':'')}><i/></span></span>)}</div>
const Mist=()=><svg className="art-mist" viewBox="0 0 600 110" preserveAspectRatio="xMidYMax slice">
 <circle className="sun" cx="372" cy="42" r="21"/>
 <path className="ridge far" d="M0 92C80 80 130 36 196 58S300 84 356 50s96-22 140 6 80 8 140-18V110H0Z"/>
 <path className="ridge mid" d="M0 104C70 98 150 62 232 82s118 2 182-14 130 30 226-8V110H0Z"/>
 <path className="ridge near" d="M0 110C120 92 196 104 290 90s150 20 230 6 90-2 120-6v20Z"/>
</svg>
const Folio=()=><div className="art-folio"><span className="rules"/><span className="disc"/><span className="shaft"/></div>
const Nova=()=><div className="art-nova"><i/><i/><i/></div>
const Cinema=()=><div className="art-cinema"><span className="beam"/><span className="strip"><span/></span></div>
function Dial(){
 const i=pageIndex(s.page)
 return <div className="art-dial">
  <span className="scale"/><span className="needle" style={{left:(27+i*15)+'%'}}/>
  <span className="freq">FM <b key={i}>{(88.7+i*4.2).toFixed(1)}</b></span>
 </div>
}
const Ink=()=><div className="art-ink">
 <span className="paper-sun"/><img src={art('mountains')} alt="" draggable={false}/>
 <span className="migration">{[0,1,2].map(i=><svg key={i} viewBox="0 0 40 16" fill="currentColor"><path d="M21 15C16 7 7 6 0 8c7-6 15-5 20-1C24 2 32-1 40 1c-10 2-14 5-19 14Z"/></svg>)}</span>
</div>

// The strip behind each page title.
export function Scene(){
 const look=s.look
 return <div className="scene" aria-hidden="true">
  {look==='orbit'?<Orbit/>:look==='mist'?<Mist/>:look==='folio'?<Folio/>:look==='nova'?<Nova/>:
   look==='cinema'?<Cinema/>:look==='dial'?<Dial/>:look==='ink'?<Ink/>:<Observatory dark={s.theme==='dark'}/>}
 </div>
}

// Extra layer inside a task header.
export function HeadArt({t}:{t:Task}){
 if(s.look==='cinema'){
  if(t.id==='debut')return null
  return <span className="head-art still"><Still t={t}/></span>
 }
 if(s.look==='dial'){
  const n=s.tasks.indexOf(t)+1
  return <span className="head-art readout" aria-hidden="true"><i/>CH <b>{String(n).padStart(2,'0')}</b><em>{t.time}</em></span>
 }
 if(t.id==='debut')return null
 if(s.look==='ink')return <span className="head-art brush" aria-hidden="true"><img src={art('mountains')} alt="" draggable={false}/></span>
 return <span className="head-art glyph" aria-hidden="true"><i/><i/><i/></span>
}

export function emptyArt(){
 if(s.look==='cinema')return <Aperture size={30} strokeWidth={1.3}/>
 if(s.look==='dial')return <ScanLine size={28} strokeWidth={1.4}/>
 if(s.look==='pixel')return <svg width="34" height="34" viewBox="0 0 21 21" shapeRendering="crispEdges">{sprites.gemini}</svg>
 if(s.look==='ink')return <svg width="64" height="34" viewBox="0 0 132 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
  <path d="M27 40l37 11 40-11-18 18H45Z"/><path d="m48 45 17-28 17 29m-17-29v34M8 62h34m7 1 73-1"/></svg>
 return null
}
