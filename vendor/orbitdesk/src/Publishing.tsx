import React,{useState} from 'react'
import {roleFor} from './campaign'
import {ArrowUpRight,Check,CheckCircle2,ChevronRight,Layers3,Link2,ShieldCheck} from 'lucide-react'
import {motion} from 'motion/react'
import {useDesk} from './desk'
import {accounts,channel,dateStr,stamp,fresh,target,type ID,type Item,publishIds} from './model'
import {BrandIcon,Btn,Dialog,Field} from './ui'
import {ownerLabel} from './sync'
import {crew,personalTeam,type Agent} from './crew'
export type OpenTab={account:ID,id:string,time:number,state:'loading'|'open'|'login'|'challenge'|'failed'}
export const phaseName={loading:'Loading page',open:'Official page open',login:'Login required',challenge:'Waiting for authentication',failed:'Page could not be loaded'}
const operatorIds=personalTeam?(Object.keys(crew) as Agent[]).map(a=>crew[a].account):[]
const worker=(id:ID)=>personalTeam?Object.values(crew).find(c=>c.account===id)?.name:''
const version=(v:Item|undefined,id:ID)=>v?.targets.find(t=>t.account===id)
export function PublishModal({initial,account}:{initial?:string,account?:ID}){
 const d=useDesk()
 const [itemId,setItem]=useState(initial||'')
 const list=d.db.items.filter(r=>r.kind==='content'),item=list.find(r=>r.id===itemId)
 const [mark,finish]=useState<ID|null>(null),[link,url]=useState('')
 const [opening,toggle]=useState(false)
 const group=(r?:Item)=>r?r.targets.filter(t=>t.state!=='Published').map(t=>t.account):[]
 const [selected,set]=useState<ID[]>(()=>account?[account]:group(item))
 const [issue,warn]=useState('')
 const tabs=d.publishing
 const tab=(k:ID)=>tabs.find(t=>t.account===k)
 const same=(k:ID)=>!tab(k)||!item||tab(k)?.id===item.id
 const can=(k:ID)=>k!=='skillpay'&&(!item||!!version(item,k)&&version(item,k)?.state!=='Published')&&same(k)&&!d.profilesToCheck[k]&&d.signals[k]?.state!=='identity'
 const enabled=selected.filter(can),keys:ID[]=item?item.targets.map(t=>t.account):[...publishIds]
 const close=()=>d.show(null)
 const swap=(id:string)=>{const work=list.find(r=>r.id===id);setItem(id);set(group(work));finish(null);warn('')}
 async function open(){
  if(opening||!enabled.length||itemId&&!item)return
  toggle(true)
  try{
   const pages=enabled.map(account=>{
    const v=version(item,account),s=v&&item?channel(item,v):null
    return {account,id:item?.id||'',alias:d.name(account),lastOwner:ownerLabel(account,d.db.profiles?.[account]),title:s?.title||'',body:s?.body||''}
   })
   const result=await d.run<OpenTab[]>('publish',{action:'open',pages})
   if(result){warn('');set([])}
  }finally{toggle(false)}
 }
 async function save(){
  if(!mark||!item||d.busy)return
  const value=link.trim()
  if(value){
   try{
    const u=new URL(value)
    if(u.protocol!=='https:'||u.username||u.password)throw Error()
   }catch{warn('Use the complete link HTTPS Websites, or space. ');return}
  }
  if(await d.commit({...item,targets:item.targets.map(t=>t.account===mark?{...t,state:'Published',link:value,publishedAt:Date.now()}:t)},false,true)){
   finish(null);url('');warn('')
  }
 }
 return <Dialog title="Multiple accounts issued" kicker={tabs.length?tabs.length+' Official release page open':'Individual entries for accounts'} size="wide" close={close} footer={mark?
  <><Btn onClick={()=>{finish(null);warn('')}}>Returns account</Btn><Btn className="primary" disabled={d.busy} onClick={save} icon={CheckCircle2}>Confirmed released on the platform</Btn></>:
  <><span className="grow hint">Selected {enabled.length} Account</span><Btn onClick={close}>Collapse</Btn><Btn icon={Layers3} className="primary" disabled={opening||!enabled.length||!!itemId&&!item} onClick={open}>Open the selected release page</Btn></>}>
  {mark&&item?<div className="stack">
   <div className="row"><BrandIcon id={mark}/><div className="grow"><b>{accounts[mark].name} · {d.name(mark)}</b><small>{channel(item,version(item,mark)!).title}</small></div></div>
   <div className="hintbar"><ShieldCheck size={16}/><span>Register only when the platform confirms the release. This is a file and material version of the account, and the rest of the accounts are not affected. </span></div>
   <Field label="Link to the work" sub="Select Fill"><input data-focus placeholder="https://" value={link} onChange={e=>url(e.target.value)}/></Field>
   {issue&&<small role="alert" className="redtext">{issue}</small>}
  </div>:<div className="stack distribution">
   <Field label="Association content" sub="Optional"><select aria-label="Association content" value={itemId} onChange={e=>swap(e.target.value)}>
    <option value="">Open the official page directly</option>{list.map(r=><option key={r.id} value={r.id}>{r.title}　·　{r.targets.filter(t=>t.state==='Published').length}/{r.targets.length} Published</option>)}
   </select></Field>
   <div className="between wrap">
    <div className="row wrap dist-sets">
     {!item&&personalTeam&&<Btn className="small" onClick={()=>set(operatorIds.filter(can))}>Three operational numbers</Btn>}
     {!item&&<Btn className="small" onClick={()=>set(keys.filter(k=>k!=='fish'&&can(k)))}>Five video numbers</Btn>}
     {item&&<Btn className="small" onClick={()=>set(group(item).filter(can))}>All selected to be published</Btn>}
     <button className="textlink secondary" onClick={()=>set([])}>Clear Selection</button>
    </div>
    {item?<button className="textlink" onClick={()=>d.edit(item)}>Edit account version<ChevronRight size={14}/></button>:
     <button className="textlink" onClick={()=>{
      const draft=fresh('content')
      if(enabled.length)draft.targets=enabled.map(target)
      d.edit(draft)
     }}>{enabled.length?'Draft selected account number':'New Contents'}<ChevronRight size={14}/></button>}
   </div>
   <div className="dist-accounts">{keys.map(k=>{
    const t=tab(k),v=version(item,k),disabled=!can(k),checked=enabled.includes(k),profile=ownerLabel(k,d.db.profiles?.[k])
    const alias=d.name(k),slot=accounts[k].name,operator=worker(k)
    const status=!same(k)?'Other tasks are open':v?.state==='Published'?'Published and published':disabled?'Check your identity':t?phaseName[t.state]:d.signals[k]?.state==='expired'?'Re-entry required':d.signals[k]?.state==='challenge'?'Require Authentication':k==='fish'?'Free Fish Commodity Page':'Not opened'
    return <div key={k} className={'dist-row'+(checked?' checked':'')} data-channel={k}>
     <button className="row dist-pick" aria-pressed={checked} disabled={disabled} onClick={()=>set(checked?selected.filter(x=>x!==k):[...selected,k])}>
      <span className="dist-tick">{checked&&<motion.span initial={{scale:.6,opacity:0}} animate={{scale:1,opacity:1}}><Check size={14}/></motion.span>}</span>
      <BrandIcon id={k} size={32}/><span className="grow">
       <b className="ellipsis">{slot}{alias!==slot?' · '+alias:''}</b>
       <small className="ellipsis" title={profile?'Synchronise Account Last　'+profile:undefined}>{[operator,profile&&profile!==alias?profile:'',item&&v?channel(item,v).title:''].filter(Boolean).join('　·　')||roleFor(d.db,k)}</small>
      </span>
     </button>
     <div className="row dist-state">
      <small className={t?.state==='failed'||!same(k)||disabled&&v?.state!=='Published'?'attention':t?.state==='open'||v?.state==='Published'?'is-ok':''}>{status}</small>
      {t&&<button className="textlink" onClick={()=>d.run('publish',{action:'focus',account:k})}>Switch<ArrowUpRight size={14}/></button>}
      {item&&v&&v.state!=='Published'&&same(k)&&<button className="textlink" onClick={()=>{finish(k);url(v.link)}}>Registration and publication</button>}
      {v?.state==='Published'&&v.link&&<button className="textlink" onClick={()=>d.run('out',{url:v.link})}><Link2 size={15}/>Works</button>}
     </div>
    </div>
   })}</div>
   <div className="hintbar"><ShieldCheck size={16}/><span>Only the official web page is open. Please check the account number, select the document, fill in the document and submit it. {item?'Once it’s published, it can be registered here. ':'Relations and registration results can be replicated after the connection. '}The window is closed and the open tab is kept. </span></div>
   {tabs.length>0&&<small>Open for the first time in {stamp(Math.min(...tabs.map(t=>t.time)))}　·　{dateStr()}　·　Page status does not mean it is published. </small>}
  </div>}
 </Dialog>
}
