// Invented history, so the weekly report and the overdue reminder have something
// to show. It is kept apart from the drafts the boss creates.
import type { Agent,Draft } from './state'
export function samplePast():Draft[]{
 const row=(id:string,who:Agent,title:string,project:string,hours:number,verdict?:'Accept'|'Return',reason?:string):Draft=>{
  const sentAt=Date.now()-hours*3600e3
  const base={id:'past-'+id,task:'',choice:'Separate arrangements',who,title,project,text:title+' (Example record)',time:new Date(sentAt).toTimeString().slice(0,5),sentAt}
  return verdict?{...base,state:'Returned',backAt:sentAt+2*3600e3,reply:'Example Record, Text omitted. ',verdict,reason}:{...base,state:'Sent'}
 }
 return [
  row('g1','grok','First Show Pre-heated Short Script','Mid and jungle',120,'Accept'),
  row('g2','grok','The cover is on the third day of the race','Mid and jungle',96,'Return','Time code is not given anywhere'),
  row('g3','grok','Double-viewing back to the sample','Mid and jungle',49,'Accept'),
  row('d1','dot','First edition of the first photo-ring film','Photo experiment · Metal Halo',74,'Return','The landscape stays too long'),
  row('d2','dot','A, B Two editions of the headlines','Photo experiment · Metal Halo',50,'Accept'),
  row('m1','gemini','First draft of the Bubre Light Academy','A light of a lamp',75,'Accept'),
  row('m2','gemini','Lightspace Map','A light of a lamp',51,'Accept'),
  row('m3','gemini','Lighting pitches','A light of a lamp',20)
 ]
}
