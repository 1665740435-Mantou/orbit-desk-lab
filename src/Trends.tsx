import {useState} from 'react'
import { metrics,type ID } from './state'

// Mock series only. Counts sum to the seven-day example, followers show
// a closing balance and the duration/rate examples use equal daily samples.
const samples:Partial<Record<ID,number[][]>>={
 bl1:[[38014,38120,38186,38140,38220,38396,38451],[211,286,185,236,239,268,281]],
 bl2:[[5830,7310,6420,5720,7820,6490,8700],[30,33,47,39,48,40,49]],
 dy1:[[28.2,31.2,35,30,32,37,36.2],[22,34,42,27,35,30,53]],
 dy2:[[37.4,44.7,39.1,45.2,46.3,41.8,47.2],[7.6,8.1,8.5,8.2,9.1,9.2,9.5]],
 red:[[4020,5450,4810,3570,6730,5170,5376],[131,165,147,188,214,166,245]]
}
export function Trend({a,i,ok}:{a:ID,i:number,ok:boolean}){
 const [focus,pick]=useState(-1)
 const values=ok?samples[a]?.[i/2]:undefined
 const [label,total]=metrics[a].slice(i,i+2)
 const value=values?.[focus]
 const day=focus===6?'Today':focus===5?'Yesterday':(6-focus)+' Day by day'
 const text=value===undefined?total:label==='Net followers'?'+'+value:label==='End of airtime'?value.toFixed(1)+'%':label==='Play average'?value.toFixed(1)+' s':value.toLocaleString('en-US')
 const low=Math.min(...(values||[])),span=Math.max(...(values||[]))-low
 const points=values?.map((v,k)=>[8+k*25,62-52*(v-low)/span])
 const line=points?.map(([x,y],k)=>k?'C'+(x-13)+' '+points![k-1][1]+' '+(x-12)+' '+y+' '+x+' '+y:'M'+x+' '+y).join(' ')
 return <div className="metric">
 <small>{label} · {value===undefined?'Last  7 days':day}</small>
 <strong>{ok?text:'—'}</strong>
 <small>{ok?(value===undefined?'Platform original indicators · Example':'Data for the current date · Example'):'Data not available for the current period'}</small>
 {points&&<div className="spark" onPointerLeave={e=>{if(e.pointerType==='mouse')pick(-1)}}>
 <svg viewBox="0 0 166 76" aria-hidden="true">
  <defs><linearGradient id={'tint'+i} x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".24"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
  <path d={line+' L158 76 H8Z'} fill={'url(#tint'+i+')'}/>
  <path d={line} className="trace" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"/>
  {points.map(([x,y],k)=><circle key={k} cx={x} cy={y} r={k===focus?4:k===6?3:1.6} fill="currentColor"/>)}
  {focus>=0&&<path d={'M'+points[focus][0]+' 75 V'+points[focus][1]} stroke="currentColor" strokeDasharray="3 3"/>}
 </svg>
 <input type="range" min={0} max={6} step={1} aria-label={label+'Check day by day'} value={focus<0?6:focus} aria-valuetext={value===undefined?'Almost seven days '+total:day+' '+text}
 onFocus={()=>pick(focus<0?6:focus)} onChange={e=>pick(e.currentTarget.valueAsNumber)} onBlur={()=>pick(-1)}
 onPointerMove={e=>{if(e.pointerType!=='mouse'||e.buttons)return
 const box=e.currentTarget.getBoundingClientRect()
 pick(Math.max(0,Math.min(6,Math.round((e.clientX-box.left)/box.width*6))))}}/>
 </div>}
 </div>
}