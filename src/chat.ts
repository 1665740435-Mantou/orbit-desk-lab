import { chunks,reply,type Envelope } from './engine'
import { delivered,items,ready,ticketOf,ticketText } from './dispatch'
import { briefLine,byId,close,crew,notifyReport,s,stamp,sync,toast,ui,uid,type Agent,type Draft,type Message,type Room,type Thread } from './state'
type Bridge={postMessage:(a:object)=>void,addEventListener:(k:string,f:(e:MessageEvent)=>void)=>void}
const native:Bridge|undefined=(window as any).chrome?.webview
export const hasCLI=!!native
export const terminal={id:'',text:'',running:false,selected:[] as Agent[],mode:'Panel' as Room['mode']}
export function endTerminal(cancel=false){
 if(terminal.id)native?.postMessage({terminalReply:terminal.id,tag:cancel?'cancel':'done',text:cancel?'This exercise is cancelled. ':'This round is over. '})
 terminal.id='';terminal.running=false;terminal.text='';sync(false)
}
const live=new Map<string,{take:(text:string)=>void,end:(ok:boolean)=>void}>()
native?.addEventListener('message',e=>{
 if(e.data?.room){if(!ui.dialog){s.thread='all';s.staffView='Studio';s.page='Team';sync()}return}
 if(e.data?.expired&&e.data.expired===terminal.id){endTerminal(true);if(ui.dialog==='Terminal request')close();return}
 if(e.data?.terminal){
   const text=String(e.data.text||'').trim()
   const actor=/Hope|dot/i.test(text)?'dot':/grok/i.test(text)?'grok':/gemini|Haki/i.test(text)?'gemini':null
   terminal.id=e.data.terminal
   if(/^\/ask\s/i.test(text)&&!actor){endTerminal(true);return}
   terminal.text=text.replace(/^\/(?:all|chain|review|ask)\s+/i,'')
   terminal.mode=/^\/chain\s/i.test(text)?'Sequential':/^\/review\s/i.test(text)?'Two analysts and one editor':'Panel'
   terminal.selected=actor&&/^\/ask\s/i.test(text)?[actor]:['grok','dot','gemini']
   sync(false);return
 }
 const {id,chunk,done,fail}=e.data
 const turn=live.get(id); if(!turn)return
 if(chunk)turn.take(String(chunk))
 if(done||fail)turn.end(!!done)
})
function ask(id:string,p:Envelope,take:(txt:string)=>void){
 return new Promise<boolean>(res=>{
 let ended=false
 const end=(ok:boolean)=>{if(ended)return;ended=true;live.delete(id);clearTimeout(limit);res(ok)}
 const limit=setTimeout(()=>end(false),15000)
 live.set(id,{take,end})
 if(ui.fail){ui.fail=false;setTimeout(()=>end(false),250);return}
 if(native){try{native.postMessage({id,packet:p})}catch{end(false)}return}
 const parts=chunks(reply(p))
 function tick(){if(ended)return;const part=parts.shift();if(part){take(part);setTimeout(tick,42)}else end(true)}
 setTimeout(tick,160)
 })
}
let running=''
export function stop(){
 const id=running;running='';ui.busy=false
 if(terminal.running)endTerminal(true)
 for(const [key,l] of live){native?.postMessage({cancel:key});l.end(false)}
 for(const m of s.messages)if(m.turn===id&&m.state==='Sent'&&m.who!=='me')m.state='Stopped'
 for(const d of s.drafts){if(d.state==='Sent')d.state='Stopped';if(d.review?.state==='Sent')d.review.state='Failed'}
 sync()
}
export const roomLog=(k:Thread)=>s.messages.filter(m=>m.thread===k)
export function contextFor(r:Room,k:Thread){
 if(r.sharing==='Attach Selected'){
 const t=byId(r.link);return t?briefLine(t):''
 }
 if(r.sharing==='Share the group’s last round of dialogue'){
 const log=roomLog(k),turns=new Map<string,number>()
 for(const m of log)if(m.state==='Returned'&&m.who!=='me')turns.set(m.turn,(turns.get(m.turn)||0)+1)
 const list=log.filter(m=>m.targets.length===r.members.length&&r.members.every(w=>m.targets.includes(w))&&turns.get(m.turn)===r.members.length)
 return list.filter(m=>m.turn===list.at(-1)?.turn).map(m=>(m.who==='me'?'I’m':crew[m.who].name)+' · '+m.text).join('\n').slice(0,2200)
 }
 return ''
}
export const formatScope=(r:Room)=>r.sharing+(r.members.length>1?' · '+r.mode:'')
/** A second employee looks over what came back; the author never reviews their own work. */
export async function askReview(d:Draft,who:Agent){
 if(ui.busy||who===d.who||!d.reply)return
 const turn=uid();running=turn;ui.busy=true
 d.review={who,text:'',state:'Sent'};close()
 const wanted=delivered(d)
 const ok=await ask(uid(),{role:who,query:'Review“'+d.title+'”',context:'',prior:[d.reply],final:false,check:{items:wanted.map(v=>v.name),missing:wanted.filter(v=>!v.text).map(v=>v.name)}},part=>{d.review!.text+=part;sync(false)})
 if(running!==turn)return
 running='';ui.busy=false;d.review!.state=ok&&d.review!.text?'Returned':'Failed';sync()
}
export async function sendTurn(draft?:Draft,fromTerminal=false){
 if(ui.busy||draft&&!['Draft','Failed','Stopped'].includes(draft.state))return
 const source=fromTerminal?terminal.id:''
 if(fromTerminal&&!source)return
 const thread:Thread=fromTerminal?(terminal.selected.length===1?terminal.selected[0]:'all'):draft?.who||s.thread
 const r:Room=fromTerminal?{members:terminal.selected,mode:terminal.mode,link:'',sharing:'This message only',text:terminal.text}:s.rooms[thread]
 const list=draft?[draft.who]:[...r.members]
 const query=draft?.text||r.text.trim()
 const context=draft?'':contextFor(r,thread)
 const mode=draft?'Panel':r.mode
 if(!query.trim()||!list.length||(!draft&&r.sharing!=='This message only'&&!context)||mode==='Two analysts and one editor'&&list.length!==3||draft&&!ready(draft))return
 const ticket=draft?ticketOf(draft):undefined,skip=!!draft&&ui.skip
 const scope=draft?'This mandate only':(source?'Terminal · ':'')+formatScope(r)
 const ref=draft?draft.task:r.sharing==='Attach Selected'?r.link:''
 const turn=uid();running=turn;ui.busy=true
 const msg=(who:Agent|'me',text:string,info?:string):Message=>({id:uid(),who,thread,text,turn,ref,targets:list,stamp:stamp(),scope,state:'Sent',info})
 const mine=msg('me',ticket?query+'\n\n'+ticketText(ticket):query,context)
 if(draft){ui.skip=false;Object.assign(draft,{ticket,state:'Sent',sentAt:Date.now(),backAt:undefined,verdict:undefined,review:undefined})}
 else if(source){terminal.running=true;s.page='Team';s.thread=thread;s.staffView='Studio'}
 else {r.text='';r.sharing='This message only'}
 s.messages.push(mine);close()
 async function run(w:Agent,prior:string[],final=false){
 if(running!==turn)return ''
 const m=msg(w,'',prior.length?'Received '+prior.length+' Precedence':'')
 s.messages.push(m);sync()
 const ok=await ask(m.id,{role:w,query,context,prior,final,deliver:ticket&&items(ticket),skip},part=>{m.text+=part;sync(false)})
 if(running!==turn)return ''
 m.state=ok&&m.text?'Returned':'Failed'
 if(source&&terminal.id===source)native?.postMessage({terminalReply:source,tag:crew[w].name,text:ok?m.text:'This simulation failed'})
 if(draft){draft.state=m.state;draft.reply=m.text;if(m.state==='Returned'){draft.backAt=Date.now();notifyReport(draft)}}
 sync()
 return m.state==='Returned'?crew[w].name+' · '+m.text:''
 }
 let done=0
 if(mode==='Sequential'){
 const prior:string[]=[]
 for(const w of list){const ans=await run(w,prior.slice());if(!ans)break;prior.push(ans);done++}
 }else if(mode==='Two analysts and one editor'){
 const prior=await Promise.all(list.slice(0,2).map(w=>run(w,[])))
 done=prior.filter(Boolean).length
 if(done===2&&await run(list[2],prior,true))done++
 }else done=(await Promise.all(list.map(w=>run(w,[])))).filter(Boolean).length
 if(running!==turn)return
 running='';ui.busy=false
 if(source&&terminal.id===source)endTerminal()
 if(!done)mine.state='Failed'
 if(done<list.length)toast('Returned '+done+' / '+list.length+', Failed or awaiting task not automatically re-reissued')
 else if(draft)toast(crew[draft.who].name+' Returned · Local Presentation')
 else sync()
}
