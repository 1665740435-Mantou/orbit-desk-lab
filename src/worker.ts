import { chunks,reply,type Envelope } from './engine'
declare const process:any
// One JSON request on stdin, one response streamed as JSON lines. No command parsing.
const send=(chunk:string)=>process.stdout.write(JSON.stringify({chunk})+'\n')
let input=''
process.stdin.setEncoding('utf8')
process.stdin.on('data',(s:string)=>{input+=s;if(input.length>16000)process.exit(1)})
process.stdin.on('end',async()=>{
 try{
 const packet=JSON.parse(input) as Envelope
 if(!['dot','grok','gemini'].includes(packet.role)||!packet.query?.trim()||!Array.isArray(packet.prior))throw Error()
 for(const chunk of chunks(reply(packet))){await new Promise(resolve=>setTimeout(resolve,42));send(chunk)}
 }catch{process.exitCode=1}
})