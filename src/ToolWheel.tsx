import { ArrowRight,ArrowUpRight,ChevronRight,CornerDownLeft,LayoutGrid,Mouse,Rows3 } from 'lucide-react'
import { Modal } from './common'
import { s,sync } from './state'
import { SoundSwitch,Wheel } from './Wheel'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'

const groups:Record<string,string[]>={
 Business:['Business overview','Accounts receivable','Billing Management','SkillPay','Investment research'],
 Schedule:['Chile','Daily Archive'],
 Creative:['Video Studio','AI Teaching','Technical projects'],
 System:['Appearance','Examples']
}
const copy:Record<string,string[]>={
 Appearance:['Colors and Nights','Wheels','Dynamic Effects'],
 Examples:['Toggle Example Account','Simulation anomaly','Restore initial data']
}
const group=(name:string)=>Object.keys(groups).find(g=>groups[g].includes(name))!
type Tool=readonly [string,LucideIcon,string,string]
export function ToolWheel({tools,launch}:{tools:readonly Tool[],launch:(name:string)=>void}){
 const [grid,setGrid]=useState(false)
 const w=s.wheel,active=Object.hasOwn(groups,w.group)?w.group:'All'
 const list=tools.filter(([n])=>active==='All'||group(n)===active)
 const index=Math.max(0,list.findIndex(([n])=>w.tool===n))
 const [name,Icon,lines]=list[index]
 function selectGroup(g:string){
  w.group=g
  if(g!=='All'&&!groups[g].includes(w.tool))w.tool=groups[g][0]
  sync()
 }
 function show(n:string){w.tool=n;launch(n)}
 return <Modal title="More Tools" wide>
 <div className="tool-filter between">
  <div className="categories" data-glide="[aria-pressed=true]">{['All',...Object.keys(groups)].map(g=><button key={g} aria-pressed={active===g} onClick={()=>selectGroup(g)}>{g}</button>)}</div>
  <div className="line">
   <SoundSwitch/>
   <button className="i" title={grid?'Switch wheel':'Tiled All Tools'} aria-label={grid?'Switch wheel':'Toggle flat'} onClick={()=>setGrid(!grid)}>{grid?<Rows3/>:<LayoutGrid/>}</button>
  </div>
 </div>
 {grid?<div className="tool-grid">{list.map(([n,I])=><button key={n} onClick={()=>show(n)}><I/>{n}<ChevronRight className="ml"/></button>)}</div>:
 <Wheel key={active} variant="tool" label="Tools" value={index} focus
 rows={list.map(([n,I])=>({id:n,label:n,body:<><I size={19}/><strong>{n}</strong><small>{group(n)}</small></>}))}
 change={i=>{w.tool=list[i][0];sync()}} open={()=>show(name)}>
 <div className="tool-poster" key={name}>
  <div className="orbit-glyph" aria-hidden="true">
   <div><i/><i/><i/></div><Icon size={33}/>
  </div>
  <h3 aria-live="polite">{name}</h3>
  <ul>{(copy[name]||lines.split('｜')).map(item=><li key={item}>{item}</li>)}</ul>
  <button className="primary" onClick={()=>show(name)}>Open{name}<ArrowUpRight size={16}/></button>
 </div>
 </Wheel>}
 <div className="between more-footer"><small>Example of the current</small>
 {!grid&&<span className="line"><Mouse size={14}/>Scroll or drag <kbd>↑ ↓</kbd>Select <kbd><CornerDownLeft size={12}/></kbd>Open</span>}</div>
 </Modal>
}