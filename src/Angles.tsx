import { Check,Columns2,GalleryVertical,Mouse } from 'lucide-react'
import { angles,letter,s,sync,type Task } from './state'
import { SoundSwitch,Wheel } from './Wheel'
import { tick } from './tick'

const lines=[
 ['M34 64 H103 Q127 64 137 44 T169 19 L216 19','M75 85 L116 85 Q135 85 150 66 L190 30'],
 ['M32 76 C86 76 84 27 131 27 S184 61 213 61','M32 19 C76 19 98 66 145 66 L213 60'],
 ['M43 35 H85 V21 H131 V44 H184 V25 H216','M42 67 H77 V55 H120 V69 H181 V54 H216'],
 ['M28 45 H109 Q130 45 143 31 T176 19 H215','M109 45 Q130 45 143 60 T176 76 H215'],
 ['M37 72 Q79 72 88 42 Q105 3 172 19 Q196 27 209 46','M37 72 H133 Q156 72 179 54 L209 46']
]
export function Tactics({i}:{i:number}){
 const marker=[[135,47],[161,38],[131,44],[109,45],[134,62]][i]
 return <svg className="strategy" aria-hidden="true" viewBox="0 0 250 94" fill="none">
 <defs>
 <pattern id="matrix" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="currentColor" opacity=".4"/></pattern>
 <radialGradient id="field"><stop stopColor="currentColor" stopOpacity=".34"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></radialGradient>
 </defs>
 <rect width="250" height="94" fill="url(#matrix)"/>
 <g transform={'translate('+marker.join(' ')+')'}>
 <circle r="47" fill="url(#field)"/>
 <circle r="29" stroke="currentColor" opacity=".27" strokeDasharray="3 4"/>
 <circle r="17" stroke="currentColor" opacity=".4"/>
 <path d="M-34 0h6M28 0h6M0 28v6M0 -34v6" stroke="currentColor" opacity=".6"/>
 </g>
 <path d={lines[i][1]} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" opacity=".6" strokeLinecap="round"/>
 <path className="trace" pathLength={1} d={lines[i][0]} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
 <circle className="target-pt" cx={marker[0]} cy={marker[1]} r="4.5" fill="var(--ink)" stroke="var(--a)" strokeWidth="2"/>
 </svg>
}
export function AnglePicker({t}:{t:Task}){
 const picked=s.chosen[t.id]||'A',ix=Math.max(0,angles.findIndex((_,i)=>letter(i)===picked))
 const [title,summary,tag]=angles[ix]
 const w=s.wheel
 function change(i:number){s.chosen[t.id]=letter(i);sync()}
 return <>
 <div className="line sect wheel-head"><h3>Story angle</h3>
 {!w.compare&&<span className="wheel-hint"><Mouse size={14}/>Scroll or drag</span>}
 <div className="line ml">
 {!w.compare&&<SoundSwitch/>}
 <button className="link compare-mode" onClick={()=>{w.compare=!w.compare;sync()}}>{w.compare?<><GalleryVertical size={15}/>Browse angles</>:<><Columns2 size={15}/>Compare</>}</button></div>
 </div>
 {w.compare?<div className="options compare-list">{angles.map(([name,desc,kind],i)=>
 <button className="angle" key={name} aria-pressed={ix===i} aria-label={'Select '+letter(i)+' '+name} onClick={()=>{if(i!==ix)tick(i-ix);change(i)}}>
 <span className="line"><span className="letter">{letter(i)}</span><span className="tag">{kind}</span><span className="radio"><Check size={13}/></span></span>
 <strong>{name}</strong><span className="desc">{desc}</span></button>)}</div>:
 <Wheel variant="angle" label="Story angle" value={ix} change={change}
 rows={angles.map(([name],i)=>({id:letter(i),label:'Select '+letter(i)+' '+name,body:<><span className="keycap">{letter(i)}</span><strong>{name}</strong><Check className="confirmed" size={15}/></>}))}>
 <aside className="concept" key={ix} aria-label={title+' · Example diagram'}>
 <Tactics i={ix}/>
 <div className="concept-caption" aria-live="polite"><strong>{tag}</strong><p>{summary}</p></div>
 </aside>
 </Wheel>}
 </>
}