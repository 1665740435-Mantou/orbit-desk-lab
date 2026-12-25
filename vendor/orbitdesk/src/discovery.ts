import {accounts,brands,hotPlatforms,stamp,type Brief,type ID,type Store,type HotBrand} from './model'
import {expiredBoard,feeds,ideas,interests,originalLink,type Board,type Boards,type Pick,type Preferences,type Topic} from './topics'
import {displayTerm,includesWord,inferTerms,projectTerms,words,currentProject} from './campaign'
import {personalTeam} from './crew'
import type {Source} from './ideaModel'

const domain:Record<ID,string>={
 bl1:'game',bl2:'game',dy1:'game',dy2:'ai video',red:'ai video',fish:'cad video lesson',skillpay:'tech ai'
}
const extra:Partial<Record<ID,string>>={bl2:'Banding Diagonal Fight Da Lung The German cup',bl1:'Banding The competition Right After the race Career',dy1:'The race After the race Before the race'}
const labels:Record<HotBrand,string>={bl:'B Stand',dy:'Shake',red:'RedNote',fish:'The free fish'}
type Row={brand:HotBrand,topic:Topic,board:Board,signature:string}
export function boardRows(boards:Boards,now:number,allowed:readonly HotBrand[]=hotPlatforms){
 return allowed.flatMap(brand=>{
  const board=boards[brand]
  if(!board||expiredBoard(board,now))return []
  return board.rows.map(topic=>{
   const slug=topic.title.normalize('NFKC').replace(/[\s, . !??!#｜|·]+/g,'').toLowerCase()
   return {brand,topic,board,signature:slug.length>=4?'topic|'+slug:brand+'|'+(topic.ref||slug)}
  })
 })
}
export const rankText=(b:HotBrand,t:Topic)=>b==='fish'?'Recommended Search':'Article '+t.rank+' Send'
export function asSource(row:Row,why?:string):Source{
 const {board,topic,brand}=row
 return {title:topic.title,label:[feeds[board.feed].source,rankText(brand,topic),stamp(board.time)+' Read',why].filter(Boolean).join(' · '),url:originalLink(brand,topic)}
}
function matchRules(db:Store,a:ID,project?:Brief){
 const brand=accounts[a].brand
 if(project)return {allow:project.sources,terms:projectTerms(project),avoid:words(project.exclude)}
 const custom=db.directions?.[a]
 const terms=custom?inferTerms(custom.focus+' '+custom.series):personalTeam?words(interests.filter(i=>domain[a].split(' ').includes(i.id)).map(x=>x.keys).join(' ')+' '+(extra[a]||'')):[]
 return {allow:brand==='skillpay'?hotPlatforms:[brand],terms,avoid:[]}
}
export type Lead=Row&{score:number,hits:string[],peers:{brand:HotBrand,topic:Topic}[],reason:string}
export function relevant(db:Store,a:ID,boards:Boards,now:number,project=currentProject(db,a) as Brief|undefined):Lead[]{
 const {allow,terms,avoid}=matchRules(db,a,project)
 if(!terms.length)return []
 const rows=boardRows(boards,now,allow).filter(row=>!avoid.some(t=>includesWord(row.topic.title,t)))
 const groups=new Map<string,Row[]>()
 for(const r of rows){
  const group=groups.get(r.signature)
  if(group)group.push(r)
  else groups.set(r.signature,[r])
 }
 const out:Lead[]=[]
 for(const [signature,group] of groups){
  let best:Lead|undefined
  for(const row of group){
   const {brand,topic}=row
   const hits=terms.filter(w=>includesWord(topic.title,w)).map(displayTerm)
   if(!hits.length||project?.requireAll&&hits.length!==terms.length)continue
   const peers=Array.from(new Map(group.filter(p=>p.brand!==brand).map(p=>[p.brand,{brand:p.brand,topic:p.topic}])).values())
   const rise=brand==='fish'?0:Math.max(0,topic.rise||0)
   const reason=['Hit“'+hits.slice(0,3).join(', ')+'”',peers.length?peers.map(p=>labels[p.brand]).join(', ')+'Same subject':'',
    rise?'Up '+rise+' bits':brand!=='fish'&&topic.isNew?'New Top':''].filter(Boolean).join(' · ')
   const score=Math.min(hits.length,5)*80+(brand===accounts[a].brand?12:0)+peers.length*8+
    (brand==='fish'?0:Math.max(0,23-topic.rank)+Math.min(13,rise)+(topic.isNew?4:0))
   if(!best||best.score<score)best={...row,signature,score,hits,reason,peers}
  }
  if(best)out.push(best)
 }
 return out.sort((x,y)=>y.score-x.score||y.board.time-x.board.time||x.topic.rank-y.topic.rank)
}
export function pickFor(p:Brief,row:Lead):Pick{
 const {topic,signature,brand,board,reason,score,peers}=row
 return {brand,topic,board,peers,reason:rankText(brand,topic)+' · '+reason,score,
  name:'Current period · '+p.name,project:p.id,
  idea:[p.angle!=='Free Choice'&&p.angle,p.form,p.intent||'Check the original source and select an entry point for this period. '].filter(Boolean).join(' · '),
  targets:[p.account],kind:p.account==='skillpay'?'tech':'content',category:p.account==='skillpay'?'Other items':'Other',
  signature:p.id+'|'+signature}
}
// General interest results remain a separate discovery lane. They must not suggest a
// fixed default account when its owner has already selected a period-specific brief.
export function workspacePicks(db:Store,boards:Boards,prefs:Preferences,now:number){
 const projects=db.campaigns?.filter(p=>p.state==='current')||[]
 const base=ideas(boards,prefs,now)
 if(!projects.length)return base
 const direct=projects.flatMap(p=>relevant(db,p.account,boards,now,p).map(r=>pickFor(p,r)))
  .sort((x,y)=>y.score-x.score||x.topic.rank-y.topic.rank)
 const seen=new Set(direct.flatMap(v=>[v.topic,...v.peers.map(s=>s.topic)]))
 const used=new Set(projects.map(p=>p.account))
 const more=base.flatMap(p=>{
  if(seen.has(p.topic))return []
  const targets=p.targets.filter(a=>!used.has(a))
  return !targets.length&&p.targets.length?[]:[{...p,targets}]
 })
 return [...direct,...more]
}
export function sourcesInfo(p:Brief|undefined,boards:Boards,time:number,a:ID){
 const b=accounts[a].brand
 const selected:readonly HotBrand[]=p?p.sources:b==='skillpay'?hotPlatforms:[b]
 const valid=selected.filter(k=>boards[k]&&!expiredBoard(boards[k]!,time))
 return {selected,valid,count:valid.reduce((n,b)=>n+boards[b]!.rows.length,0),source:valid.map(k=>brands[k]).join(', ')}
}
