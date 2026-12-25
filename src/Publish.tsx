import { ArrowRight,ArrowUpRight,Check,CheckCircle2,ChevronRight,ExternalLink,ShieldCheck } from 'lucide-react'
import { Brand,media,Modal } from './common'
import { aliases,byId,close,eligible,handles,issue,names,next,openTask,popup,s,selectedTargets,stamp,sync,toast,ui,videoIds,type VideoId } from './state'
function toggle(id:VideoId){
 const p=s.publication[id]
 p.active=!p.active
 const t=byId('light')!
 if(!selectedTargets().length||selectedTargets().some(k=>s.publication[k].check!=='Recorded'))t.done=undefined
 sync()
}
function update(id:VideoId,key:'title'|'body',value:string){
 const p=s.publication[id];p.data[key]=value
 if(p.check!=='Recorded')p.check='To be proofread'
 sync()
}
function Targets(){
 return <div className="targets">{videoIds.map(id=>{
 const p=s.publication[id]
 return <button key={id} aria-pressed={p.active} aria-label={'Distribution to'+names(id)} onClick={()=>toggle(id)}><Brand id={id} size={20}/>{names(id)}<span className="tick"><Check/></span></button>
 })}</div>
}
function Copy({id,preview=false}:{id:VideoId,preview?:boolean}){
 const {data,check,identity}=s.publication[id],err=issue(id),sent=check==='Recorded'
 const blocked=!!err&&err!=='File Not Completed'
 return <div className="version" data-slot={id}>
 <div className="line head"><Brand id={id} size={25}/><div><b>{names(id)}</b><small>{aliases[id]} · {handles[id]}</small></div><span className={'state ml '+(err||check==='Organisation'?'redish':sent?'green':'')}>{err||check}</span></div>
 {blocked&&<p className="warning">{identity!==handles[id]?'Current '+identity+', Not in line with the target. ':'Last sync successful '+s.last[id]+'. '}The account number has been suspended. <button className="link" onClick={()=>popup('Account Status',id)}>Check ID</button></p>}
 {preview?<div className="preview-text"><b>{data.title||'Missing title'}</b><p>{data.body||'Missing Text'}</p></div>:
 <><label>Title<input aria-label={names(id)+'Title'} value={data.title??''} maxLength={160} readOnly={sent} onChange={e=>update(id,'title',e.target.value)}/></label>
 <label>Script<textarea rows={3} aria-label={names(id)+'Script'} value={data.body??''} maxLength={6000} readOnly={sent} onChange={e=>update(id,'body',e.target.value)}/></label></>}
 {sent?<div className="success"><CheckCircle2/>Registered Manually · Local simulation</div>:check==='Open'?<button className="ghost" disabled={!!err} onClick={()=>popup('Results of registration',id)}>Registration{names(id)}Result<ChevronRight/></button>:check==='Organisation'?<span className="warning">Simulation release failed, text saved, can be re-tested separately. </span>:null}
 </div>
}
function Copies({preview=false}:{preview?:boolean}){
 return <div className="copies">{selectedTargets().map(id=><Copy key={id} {...{id,preview}}/>)}</div>
}
export function Publish(){
 const chosen=selectedTargets(),n=chosen.length
 // Once a page has been opened, recording its result is what is left to do.
 const waiting=chosen.find(id=>s.publication[id].check==='Open'&&!issue(id)),more=eligible().length
 const finished=!!n&&chosen.every(id=>s.publication[id].check==='Recorded')
 return <>
 <section className="copy">
 <div className="line sect"><h3>Distribution of accounts</h3><span>Selected {n}  items</span><button className="link ml" onClick={()=>popup('Original')}>Look at the original<ArrowUpRight/></button></div>
 <Targets/>
 <Copies/>
 {!n&&<p className="quote">Select the account number to be verified. Unticking the check will keep the respective titles, files and progress. </p>}
 </section>
 <footer className="bar">{finished?<><span className="dim">The selected account numbers are registered</span><button className="primary" onClick={next}>Next<ArrowRight/></button></>:<>
 <button className="link sub" onClick={next}>Next<ArrowRight/></button>
 {waiting?<div className="line wrap">{!!more&&<button className="ghost" onClick={()=>popup('Distribution Preview')}>Preview {more}  items</button>}<button className="primary" onClick={()=>popup('Results of registration',waiting)}>Registration{names(waiting)}Result<ArrowRight/></button></div>:
 <button className="primary" disabled={!n} onClick={()=>popup('Distribution Preview')}>Preview distribution · {n} Account<ArrowRight/></button>}</>}</footer>
 </>
}
export function PublishDialog(){
 const id=ui.arg as VideoId, page=ui.dialog
 if(page==='Original')return <Modal title="Hakimi’s original"><img className="original" src={media('b')} alt="Metal Light Special"/><h3>A light shows a metal sense</h3><p>Set the dark background and light from the side. Lock the cell phone and turn the metal slowly. The contours are separated from the background. </p></Modal>
 if(page==='Results of registration'){
 const mark=(ok:boolean)=>{
 const p=s.publication[id];if(p.check!=='Open'||issue(id)||!p.active)return
 p.check=ok?'Recorded':'Organisation'
 if(ok){p.data.state='Published';p.data.publishedAt=Date.now()}
 if(selectedTargets().every(k=>s.publication[k].check==='Recorded'))byId('light')!.done='Recorded'
 close();toast(names(id)+(ok?'Simulated Registered':'Simulation failed. Other account progress maintained'))
 }
 return <Modal title="Results of individual registration" foot={<><button className="ghost" onClick={()=>mark(false)}>Log Failed</button><button className="primary" onClick={()=>mark(true)}>Simulations published and registered</button></>}>
 <div className="line"><Brand id={id}/><div><b>{names(id)} · {aliases[id]}</b><small>{handles[id]}</small></div></div><h3>{s.publication[id].data.title}</h3><p>Only the results of the exercise are registered here. </p>
 </Modal>}
 const parse=page==='Distribution in natural languages',ready=eligible()
 function preview(){
 if(parse){for(const id of videoIds)s.publication[id].active=id==='red'||id==='bl1'
 s.command='';openTask('light');return}
 if(!ready.length)return
 for(const k of eligible()){s.publication[k].check='Open';s.opened[k]=stamp()}
 close();toast('Simulated Open '+ready.length+' One release page, still to be registered manually')
 }
 return <Modal wide title={parse?'Prepare two draft accounts':'Distribution Preview'} foot={<><button className="ghost" onClick={close}>Back</button><button className="primary" disabled={!parse&&!ready.length} onClick={preview}>{parse?'Use these two targets':'Simulate Open '+ready.length+' Post Page'}<ExternalLink/></button></>}>
 {parse?<><p>I recognize ”a light that shows the metal. ” B One copy each, with priority given to the text already written. </p><div className="copies"><Copy id="red" preview/><Copy id="bl1" preview/></div></>:
 <><div className="outcome"><ShieldCheck/><span>Check accounts and text. Only simulate the opening of an official page of an available account, not the transfer of files, and not the automatic registration of successful entries. </span></div><Copies preview/></>}
 </Modal>
}
