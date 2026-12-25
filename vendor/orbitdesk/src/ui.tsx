import React,{useEffect,useRef,useId,useState} from 'react'
import {AnimatePresence,motion,useReducedMotion} from 'motion/react'
import {Check,ChevronRight,FolderOpen,File,Copy,X,Plus,Trash2, type LucideIcon,Video,PackageOpen,BookOpen,CodeXml,ChartCandlestick,ArrowUpRight,Inbox,CalendarDays} from 'lucide-react'
import {accounts,brands,kindNames,type ID,type Kind,type Brand,type Item,ended,dateStr,type Target} from './model'
import {useDesk} from './desk'
export const icons:Record<Kind,LucideIcon>={content:Video,order:PackageOpen,lesson:BookOpen,tech:CodeXml,study:ChartCandlestick}
export const ease=[.22,1,.32,1] as const
export const entrance={initial:{opacity:0,y:10},animate:{opacity:1,y:0},exit:{opacity:0,y:-5},transition:{duration:.33,ease}}
export function BrandIcon({id,size=34}:{id:ID|Brand,size?:number}){
 const b=id in accounts?accounts[id as ID].brand:id as Brand
 const note='M18.7 4H23a7.4 7.4 0 0 0 7 7.1v4.4a12.6 12.6 0 0 1-7-2.1v10a8.45 8.45 0 1 1-9.75-8.35v4.64A3.98 3.98 0 1 0 18.7 23z'
 return <span className={'brand '+b} style={{width:size,height:size,fontSize:size*.31}} aria-label={brands[b]}>
  {b==='bl'?<svg viewBox="0 0 36 36"><g fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><rect x="5" y="10" width="26" height="19.5" rx="5"/><path d="M11 5l5 5m9-5-5 5M12.5 18.5V22m11-3.5V22"/></g></svg>
  :b==='dy'?<svg viewBox="0 0 36 36">{['#22f2ef','#ff1756','#fff'].map((c,i)=><path key={c} d={note} fill={c} transform={['translate(-1.25,-1)','translate(1.2,1)',''][i]}/>)}</svg>
  :b==='skillpay'?<svg viewBox="0 0 36 36" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round"><path d="M24 11C20 6 10 9 11 14C12 19 25 16 25 22C25 28 14 29 10 24M18 6V9M18 27V30"/><path d="M27 8h5m-2.5-2.5v5" strokeWidth="1.6"/></svg>:b==='red'?<b>RedNote</b>:<b>The free fish</b>}
 </span>
}
export function Pill({kind,active}:{kind:string,active?:boolean}){return <span className={'pill '+(active?'positive':kind==='Canceled'?'muted':'')}>{kind}</span>}
export function Head({title,act,small}:{title:React.ReactNode,act?:React.ReactNode,small?:string}){
 return <div className="panel-head"><div className="row"><h3>{title}</h3>{small&&<span className="hint">{small}</span>}</div>{act}</div>
}
export function Blank({icon:Icon=Inbox,title,text,action}:{icon?:LucideIcon,title:string,text?:string,action?:React.ReactNode}){
 return <div className="blank"><span className="blank-icon"><Icon size={26}/></span><strong>{title}</strong>{text&&<p>{text}</p>}{action}</div>
}
export function Btn({children,icon:Icon,className='',...rest}:React.ButtonHTMLAttributes<HTMLButtonElement>&{icon?:LucideIcon}){
 return <button className={'btn '+className} type="button" {...rest}>{Icon&&<Icon size={16}/>}{children}</button>
}
export function Field({label,children,sub,className=''}:{label:React.ReactNode,children:React.ReactNode,sub?:string,className?:string}){
 return <label className={'field '+className}><span>{label}{sub&&<em>{sub}</em>}</span>{children}</label>
}
export function Dialog({children,title,kicker,close,size='normal',footer}:{children:React.ReactNode,title:React.ReactNode,kicker?:string,close:()=>void,size?:string,footer?:React.ReactNode}){
 const ref=useRef<HTMLDivElement>(null)
 const {quiet}=useDesk().theme,heading=useId()
 const [origin]=useState(()=>{
  const t=document.activeElement as HTMLElement|null
  if(!t||t.tagName==='BODY'||!t.getBoundingClientRect||t.closest('.dialog'))return {x:0,y:10}
  const r=t.getBoundingClientRect(),cap=(n:number)=>Math.max(-50,Math.min(50,n))
  return {x:cap((r.x+r.width/2-innerWidth/2)*.087),y:cap((r.y+r.height/2-innerHeight/2)*.087)}
 })
 useEffect(()=>{
  const before=document.activeElement as HTMLElement|null
  const el=ref.current!
  const focus=el.querySelector<HTMLElement>('[data-focus]')
  ;(focus||el).focus({preventScroll:true})
  const trap=(ev:KeyboardEvent)=>{
   if(ev.key!=='Tab'||!el.contains(document.activeElement))return
   const list=Array.from(el.querySelectorAll<HTMLElement>('input, button, select, textarea, a[href], [tabindex="0"]')).filter(x=>!x.matches(':disabled')&&x.offsetWidth>0)
   const curr=list.indexOf(document.activeElement as HTMLElement)
   if((ev.shiftKey&&curr<1)||(!ev.shiftKey&&curr===list.length-1)){ev.preventDefault();list[ev.shiftKey?list.length-1:0]?.focus()}
  }
  document.addEventListener('keydown',trap)
  return ()=>{document.removeEventListener('keydown',trap);if(before?.isConnected&&(el.contains(document.activeElement)||!document.activeElement?.closest('.dialog')))before.focus({preventScroll:true})}
 },[])
 return <motion.div className="shade" initial={quiet?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0,transition:{duration:quiet?0:.145,ease:'easeIn'}}} transition={{duration:quiet?0:.17}} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
  <motion.div className={'dialog '+size} ref={ref} role="dialog" aria-labelledby={heading} aria-modal tabIndex={-1}
   initial={quiet?false:{x:origin.x,y:origin.y,scale:.915}} animate={{x:0,y:0,scale:1}}
   exit={{x:origin.x*.34,y:origin.y*.34,scale:.967,transition:{duration:quiet?0:.15,ease:[.4,0,.8,.45]}}}
   transition={quiet?{duration:0}:{type:'spring',stiffness:420,damping:37,mass:.92}}>
   <div className="dialog-head"><div>{kicker&&<small>{kicker}</small>}<h2 id={heading}>{title}</h2></div><button className="icon-btn close" aria-label="Close" onClick={close}><X size={19}/></button></div>
   <div className="dialog-main">{children}</div>{footer&&<div className="dialog-foot">{footer}</div>}
  </motion.div>
 </motion.div>
}
export function Assets({files,onChange}:{files:string[],onChange:(value:string[])=>void}){
 const {run}=useDesk()
 return <div className="assets">
  {files.map((f,i)=><div className="file row" key={i}><File size={15}/><button className="ellipsis" title={f} onClick={()=>run('reveal',{file:f})}>{f.split('\\').pop()}</button>
  <button className="icon-btn" title="Unquote" onClick={()=>onChange(files.filter(x=>x!==f))}><X size={14}/></button></div>)}
  <Btn icon={FolderOpen} className="small ghost" onClick={async()=>{const added=await run<string[]>('files');if(added?.length)onChange([...new Set([...files,...added])])}}>Select Host File</Btn>
 </div>
}
export function EventRow({item,date,account,done,title,idea}:{item:Item|null,idea?:import('./model').Idea,date:string,account:ID|null,done:boolean,title:string}){
 const d=useDesk()
 if(!item)return idea?<button className="eventrow" onClick={()=>d.openStudio(idea.account,idea.id)}>
  <BrandIcon id={idea.account} size={30}/><div className="grow"><b className="ellipsis">{title}</b><small>{d.name(idea.account)} · Confirming the choice</small></div>
  <span className={date<dateStr()?'redtext':'subtle'}>{date<dateStr()?'Overdue · ':''}{date.slice(5)}</span>
 </button>:null
 const I=icons[item.kind]
 return <button className="eventrow" onClick={()=>d.edit(item,account||undefined)}>
  {account?<BrandIcon id={account} size={30}/>:<span className={'square '+item.kind}><I size={17}/></span>}
  <div className="grow"><b className="ellipsis">{title}</b><small>{account?d.name(account):kindNames[item.kind]} · {item.cat}</small></div>
  {done?<Check size={17} color="var(--green)"/>:<span className={date<dateStr()?'redtext':'subtle'}>{date<dateStr()?'Overdue · ':''}{date.slice(5)}</span>}
 </button>
}
export function Count({n,money=false}:{n:number,money?:boolean}){
 const span=useRef<HTMLSpanElement>(null),prev=useRef(0),reduce=useReducedMotion(),{db}=useDesk()
 const fmt=(v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:money?2:0})
 useEffect(()=>{
  const start=performance.now(),from=prev.current;prev.current=n;let id:number
  if(from===n||reduce||db.reduced){if(span.current)span.current.textContent=fmt(n);return}
  const step=(t:number)=>{const u=Math.min(1,(t-start)/540)
   if(span.current)span.current.textContent=fmt(from+(n-from)*(1-(1-u)**4))
   if(u<1)id=requestAnimationFrame(step)
  };id=requestAnimationFrame(step);return()=>cancelAnimationFrame(id)
 },[n,reduce,db.reduced])
 return <span>{money?'¥':''}<span ref={span}>{fmt(n)}</span></span>
}
export function Chart({series,alt,labels}:{series:number[],alt?:number[],labels?:string[]}){
 const id='plot'+useId().replace(/\W/g,''),[at,pick]=useState<number|null>(null)
 const all=[...series,...(alt||[])],lo=Math.min(...all),hi=Math.max(...all),span=hi-lo||1
 const x=(i:number)=>i*680/(series.length-1||1)+6,y=(v:number)=>147-123*(v-lo)/span
 const path=(arr:number[])=>arr.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ')
 const cursor=at==null||at>=series.length?series.length-1:at
 const date=labels?.[cursor]||''
 return <div className="plot" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();pick(Math.max(0,Math.min(series.length-1,Math.round((e.clientX-r.x)/r.width*(series.length-1)))))}}
 onPointerLeave={()=>pick(null)}>
  <div className="plot-values">{date}　<strong>{series[cursor]?.toLocaleString('en-US',{maximumFractionDigits:2})}</strong> {alt&&<span> / {alt[cursor]?.toFixed(2)}</span>}</div>
  <svg viewBox="0 0 692 166" preserveAspectRatio="none"><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--chart)" stopOpacity=".22"/><stop offset="1" stopColor="var(--chart)" stopOpacity="0"/></linearGradient></defs>
   {[24,65,106,147].map(v=><path key={v} d={'M6 '+v+'h680'} stroke="var(--chart-grid)" strokeDasharray="4 6"/>)}
   <path d={path(series)+'L686 164 L6 164 Z'} fill={'url(#'+id+')'}/>
   {alt&&<path d={path(alt)} stroke="var(--quiet)" strokeWidth="1.8" fill="none"/>}
   <motion.path initial={{pathLength:0}} animate={{pathLength:1}} transition={{duration:.72,ease}} d={path(series)} fill="none" stroke="var(--chart)" strokeWidth="2.5" strokeLinejoin="round"/>
   <path d={'M'+x(cursor)+' 7V157'} stroke="var(--accent-edge)" strokeDasharray="3 4"/>
   <circle cx={x(cursor)} cy={y(series[cursor])} r="4.7" stroke="white" strokeWidth="2" fill="var(--chart)"/>
  </svg>
  <div className="between hint"><span>{labels?.[0]}</span><span>{labels?.at(-1)}</span></div>
 </div>
}
