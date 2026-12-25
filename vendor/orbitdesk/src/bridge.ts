type Bridge={postMessage:(m:unknown)=>void,addEventListener:(t:string,f:(ev:{data:any})=>void)=>void}
const host=(window as any).chrome?.webview as Bridge|undefined
const pending=new Map<string,{resolve:Function,reject:Function}>()
const events=new Set<(key:string,value:any)=>void>()
host?.addEventListener('message',({data:m})=>{
 if(m.evt){for(const f of events)f(m.evt,m.data);return}
 const p=pending.get(m.id)
 if(p){pending.delete(m.id);if(m.error)p.reject(Error(m.error));else p.resolve(m.data)}
})
export function onEvent(f:(key:string,value:any)=>void){
 events.add(f);return ()=>{events.delete(f)}
}
export function rpc<T=boolean>(op:string,args:unknown={}):Promise<T>{
 return new Promise((resolve,reject)=>{
  if(!host){reject(Error('Please open in the Orbit Desk Desktop Application. '));return}
  const id=crypto.randomUUID()
  pending.set(id,{resolve,reject});host.postMessage({id,op,args})
 })
}
export interface Boot{qa?:boolean,raw:string|null,prior?:boolean,path:string,video:boolean,receipts?:import('./sync').Signals,known?:import('./model').ID[]}
export function choose(accept:string){
 return new Promise<File|undefined>(resolve=>{
  const i=document.createElement('input')
  i.type='file';i.accept=accept;i.onchange=()=>resolve(i.files?.[0]);i.oncancel=()=>resolve(undefined);i.click()
 })
}
export async function csvText(f:File){
 if(f.size>12000000)throw Error('The file is too big. Please import in batches. ')
 const b=await f.arrayBuffer()
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('gb18030').decode(b)}
}
