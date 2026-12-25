import { ChartNoAxesCombined,Check,ChevronDown,ChevronRight,Clapperboard,Layers,Lightbulb,Send,Sparkle,TriangleAlert,X } from 'lucide-react'
import { useEffect,useRef,type ReactNode } from 'react'
import { BrandIcon as Brand } from '../vendor/orbitdesk/src/ui'
import { emptyArt,Lettering,memberArt,Scene } from './themes/art'
import { close,crew,names,people,popup,s,sync,ui,type Agent,type Kind,type Task } from './state'
export { BrandIcon as Brand } from '../vendor/orbitdesk/src/ui'
export function Logo(){
 return <svg className="planet" aria-hidden="true" viewBox="0 0 48 48" width="38" height="38" fill="none">
 <defs><radialGradient id="ball" cx=".25" cy=".15" r=".82"><stop stopColor="#fff"/><stop offset=".54" stopColor="var(--a)"/><stop offset="1" stopColor="var(--shadow-color)"/></radialGradient></defs>
 <g transform="rotate(-33 24 24)">
 <ellipse cx="24" cy="24" rx="24" ry="7.8" stroke="var(--a)" strokeWidth="1.6"/>
 <circle cx="24" cy="24" r="15.5" fill="url(#ball)"/>
 <path d="M9 29Q20 36 39 29" stroke="var(--bg)" strokeWidth="3"/>
 <path d="M0 24A24 8 0 0 0 48 24" stroke="var(--ink)" strokeWidth="1.8"/>
 </g><path d="M35 1Q35 7.7 42 8Q35 8.3 35 15Q34.7 8.3 28 8Q34.7 7.8 35 1Z" fill="var(--ink)"/>
 </svg>
}
export const duties={grok:'The game plan',dot:'Short film production',gemini:'Graphics operations'}
export function Avatar({who,size=26}:{who:Agent|'me',size?:number}){
 const themed=who==='me'?null:memberArt(who)
 if(themed)return <span style={{width:size,height:size}} className={'avatar art member-'+who} aria-hidden="true">{themed}</span>
 return <span style={{width:size,height:size}} className={'avatar '+who} aria-hidden="true"><svg viewBox="0 0 32 32" fill="none">
 {who==='grok'?<g fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M7 20a9.9 9.9 0 0 1 14-13M25 12A9.9 9.9 0 0 1 11 25"/><path fill="currentColor" stroke="none" d="M27 4 16.6 18.7l-6.7 3.7L16 14.5zM5 28l5-9 5.5-3z"/></g>:who==='gemini'?<path d="M16 3Q17 14 29 16Q18 17.5 16 29Q14 17.5 3 16Q14 14 16 3" fill="currentColor"/>:who==='dot'?<g fill="currentColor">{[10,16,22].map((x,i)=><rect key={x} x={x-1.9} rx={1.9} y={i===1?6:10} width={3.8} height={i===1?20:12}/>)}</g>:<g stroke="currentColor" strokeWidth="2"><circle cx="16" cy="12" r="5"/><path d="M6 27a10 9 0 0 1 20 0"/></g>}
 </svg></span>
}
export const Faces=({list=people}:{list?:Agent[]})=><span className="faces">{list.map(w=><Avatar key={w} who={w}/>)}</span>
export function ScopePicker(){return <button className="ghost scope" aria-label="Toggle account number" onClick={()=>popup('Toggle account number')}>{s.scope==='all'?<Layers/>:<Brand id={s.scope} size={20}/>}{s.scope==='all'?'All Accounts':names(s.scope)}<ChevronDown size={14}/></button>}
export function Title({head,sub,children}:{head:string,sub?:string,children?:ReactNode}){return <div className="titlebar"><div className="line"><h1><Lettering text={head}/>{s.look==='ink'&&<span className="seal" aria-hidden="true">Star<br/>Track</span>}</h1>{sub&&<span className="subtitle">{sub}</span>}</div><Scene/><div className="line tools">{children}</div></div>}
export function Modal({title,children,foot,wide=false}:{title:string,children:ReactNode,foot?:ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
 const d=ref.current!,last=document.activeElement as HTMLElement
 d.showModal();(d.querySelector('[data-focus]') as HTMLElement)?.focus()
 return ()=>{d.close();last?.focus({preventScroll:true})}
 },[])
 return <dialog ref={ref} className={wide?'wide':''} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="sheet">
 <header><h2>{title}</h2><button className="i" aria-label="Close" onClick={close}><X/></button></header>
 <div className="body">{children}{ui.err&&<p className="warning" role="alert">{ui.err}</p>}</div>
 {foot&&<footer>{foot}</footer>}
 </div></dialog>
}
export const kinds:Record<Kind,[string,typeof Lightbulb,string]>={'Pitch':['Pitch',Lightbulb,'blue'],'Review':['In review',Clapperboard,'orange'],'Publish':['Ready',Send,'green'],'Report':['Unread',ChartNoAxesCombined,'purple'],'Error':['Open',TriangleAlert,'redish'],'Ideas':['Ideas',Sparkle,'blue']}
export function Badge({t}:{t:Task}){const [kind,,tone]=kinds[t.kind],label=t.kind==='Report'&&t.draftId?'Pending review':kind;return <span className={'badge '+(t.done?'muted':tone)}>{t.done?'Reviewed':label}</span>}
export function Empty({title,text,children}:{title:string,text?:string,children?:ReactNode}){
 return <div className="empty"><div className="empty-mark">{emptyArt()||<Check size={26}/>}</div><h2>{title}</h2>{text&&<p>{text}</p>}{children}</div>
}
export function Note({task:t,hint}:{task:Task,hint:string}){
 return <textarea className="note" aria-label="Additional observations" placeholder={hint} maxLength={700} rows={2} value={s.notes[t.id]||''} onChange={e=>{s.notes[t.id]=e.target.value;sync()}}/>
}
export function StepButtons({items,active,choose,label}:{items:string[],active:string,choose:(v:string)=>void,label:string}){
 return <div className="seg" role="group" aria-label={label} data-glide="[aria-pressed=true]">{items.map(v=><button key={v} aria-pressed={v===active} onClick={()=>choose(v)}>{v}</button>)}</div>
}
export function DraftLink({id,title}:{id:string,title:string}){
 return <button className="link" onClick={()=>popup('Draft',id)}>{title}<ChevronRight/></button>
}
export function PeoplePicker({members,change}:{members:Agent[],change:(members:Agent[])=>void}){
 return <div className="who-pick">{people.map(w=><button key={w} aria-pressed={members.includes(w)} onClick={()=>change(members.includes(w)?members.filter(k=>k!==w):[...members,w])}><Avatar who={w}/><div><strong>{crew[w].name}</strong><small>{names(crew[w].account)}</small><span className="duty">{duties[w]}</span></div><span className="tick"><Check/></span></button>)}</div>
}
export const arc='./assets/debut.webp'
export const media=(id:Task['asset'])=>id==='hero'?arc:'./assets/'+id+'.webp'
export const episode=(id:string)=>'./assets/'+id.toLowerCase()+'.mp4'
