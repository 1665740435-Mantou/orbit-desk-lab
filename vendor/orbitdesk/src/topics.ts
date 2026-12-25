import {z} from 'zod'
import {type HotBrand as Brand,type ID,type Kind,brands,hotPlatforms as platforms,fresh,target,stamp,accounts} from './model'
export const feeds={
 bl:{brand:'bl',source:'B Stand on the full list',url:'https://www.bilibili.com/v/popular/rank/all'},
 dy:{brand:'dy',source:'The twitching hot list',url:'https://www.douyin.com/hot'},
 fish:{brand:'fish',source:'Rendering Search for the Fish Home Page',url:'https://www.goofish.com/'},
 red:{brand:'red',source:'Search the heat · RedNotes',url:'https://soso.re/xiaohongshu'},
 blFeed:{brand:'bl',source:'Search the heat · B Standing lists',url:'https://soso.re/bilibili'},
 dyFeed:{brand:'dy',source:'Search the heat · Trembles',url:'https://soso.re/douyin'},
 redDaily:{brand:'red',source:'SocialToAI · RedNote Days',url:'https://socialtoai.com/zh/trending/xiaohongshu/'}
} as const
export type Feed=keyof typeof feeds
const item=z.object({
 rank:z.number().int().min(1).max(150),title:z.string().min(1).max(165).refine(t=>!!t.trim()&&!/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(t)),
 value:z.string().max(25).regex(/^(?:[\d.,A trillionwWkK+]+(?:Heat)?)?$/),ref:z.string().max(25),
 rise:z.number().min(-150).max(150).optional(),isNew:z.boolean().optional()
})
const shape=z.object({feed:z.enum(Object.keys(feeds) as [Feed,...Feed[]]),updated:z.number().min(0),time:z.number().positive(),
 rows:z.array(item).min(3).max(100)}).refine(x=>{
 const b=feeds[x.feed].brand
 return new Set(x.rows.map(t=>t.title)).size===x.rows.length&&new Set(x.rows.map(t=>t.rank)).size===x.rows.length&&
 x.rows.every(t=>b==='bl'?/^BV[a-zA-Z0-9]{10}$/.test(t.ref):b==='dy'?/^\d{3,18}$/.test(t.ref):!t.ref)&&
 (x.updated>0||['bl','dy','fish'].includes(x.feed))
})
export type Board=z.infer<typeof shape>
export type Boards=Partial<Record<Brand,Board>>
export type Topic=Board['rows'][number]
export type BoardEvent={brand:Brand,value:unknown,time:number}
export const radarDelay=30*60000
export const expiredBoard=(b:Board,now:number)=>b.time>now+900000||b.updated>now+900000||now-b.time>2*3600000||
 !!b.updated&&now-b.updated>(b.feed==='redDaily'?36:8)*3600000
export function nextBoard(e:BoardEvent,old?:Board):Board|undefined{
 if(!e.value||typeof e.value!=='object')return
 const sample=shape.safeParse({...e.value,time:e.time})
 if(!sample.success||feeds[sample.data.feed].brand!==e.brand||expiredBoard(sample.data,e.time))return
 const result=sample.data
 if(!old||old.feed!==result.feed||e.time-old.time>86400000||e.brand==='fish')return result
 const prev=new Map(old.rows.map(row=>[row.ref||row.title,row.rank]))
 for(const row of result.rows){
  const rank=prev.get(row.ref||row.title)
  row.isNew=rank===undefined
  if(rank!==undefined)row.rise=rank-row.rank
 }
 return result
}
export function restoreBoards(raw:string|null){
 const boards:Boards={}
 try{
  const obj=JSON.parse(raw||'{}')
  for(const b of platforms){
   const value=shape.safeParse(obj?.[b])
   if(value.success&&feeds[value.data.feed].brand===b)boards[b]=value.data
  }
 }catch{}
 return boards
}
export function originalLink(b:Brand,t:Topic){
 if(b==='bl'&&/^BV[a-zA-Z0-9]{10}$/.test(t.ref))return 'https://www.bilibili.com/video/'+t.ref
 if(b==='dy'&&/^\d{3,18}$/.test(t.ref))return 'https://www.douyin.com/hot/'+t.ref
 if(b==='red')return 'https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(t.title)
 if(b==='fish')return 'https://www.goofish.com/search?q='+encodeURIComponent(t.title)
 return feeds[b].url
}
export const interests=[
 {id:'game',name:'Heroes League',keys:'Heroes League LOL LPL LCK Demarsia World race Faker Electric competition MSI Gorge Uzi TheShy T1Troops EDG BLG Heroes Union Hand-by-Step The game of the clouds The competition The summoner Hero league The contestants are going to the game',
  suggestion:'A key decision is captured, short video first speaks the results, long video to complete the turn and the evidence. ',cat:'LOL Trends',targets:['bl2','dy1','bl1']},
 {id:'ai',name:'AI Teaching',keys:'AI Artificial intelligence Large Model Video Generation Vincent Image Hint Smart body Digital Machine learning AIGC It’s a dream Colin Sora Gemini GPT Seedance DeepSeek Generating',
  suggestion:'First, you put the finished product on display, then you show input, the operation and a failure case, and you break it into a presentation and a lesson. ',cat:'Video Tutor',targets:['red','dy2']},
 {id:'video',name:'Video Cut',keys:'Cut Shoot Special effects Active effects Clip Transport mirror Transform Turn around Palette Follow Later production Take a picture Film Video Tutor Photography Skills teaching',
  suggestion:'Recreate a shot with your own material, and mark the cut-off steps and the time-consuming, as a stand-off example. ',cat:'Case of billing',targets:['dy2','red']},
 {id:'cad',name:'CAD Cartography',keys:'CAD Cartography Mechanical Chart Plane Construction plans Chart 3D Modelling Building Design Indoor design',
  suggestion:'Make a graphic comparison case to write input files, deliver specifications and modify the scope. ',cat:'Case of billing',targets:['fish','red']},
 {id:'lesson',name:'Teaching and guidance',keys:'High Study University physics English IV English VI End of period review Learning methods Course guidance',
  suggestion:'Choose a point where you can get the wrong idea, and use the original question and self-testing exercises. ',cat:'Video Tutor',targets:['red','fish']},
 {id:'tech',name:'Technical projects',keys:'Programming Open Source Developer Automation Python JavaScript Software development API Code Data analysis Smart Assistant',
  suggestion:'Draw a repeatable demand, make a minimum demonstration, record call costs and validate results. ',cat:'Automation tools',targets:[]},
] as const
export type Lane=typeof interests[number]['id']
export type Preferences={extra:string,enabled:Lane[]}
export const defaultInterests:Preferences={extra:'',enabled:interests.map(x=>x.id)}
export function restorePreferences(raw:string|null):Preferences{
 try{
  const obj=JSON.parse(raw||'null')
  if(typeof obj?.extra==='string'&&Array.isArray(obj?.enabled))
    return {extra:obj.extra.slice(0,160),enabled:interests.filter(k=>obj.enabled.includes(k.id)).map(k=>k.id)}
 }catch{}
 return defaultInterests
}
const tokens=(s:string)=>[...new Set(s.normalize('NFKC').split(/[\s,, ;; , \n]+/).filter(x=>x&&x.length<=32))].slice(0,45)
function matches(title:string,key:string){
 const at=title.toLowerCase().indexOf(key.toLowerCase())
 if(at<0)return false
 // Avoid accidental English substrings ("AI" inside "rain").
 if(/^[a-z]+$/i.test(key)&&key.length<=4)return !/[A-Za-z]/.test(title[at-1]||'')&&!/[A-Za-z]/.test(title[at+key.length]||'')
 return true
}
export type Pick={project?:string,brand:Brand,board:Board,topic:Topic,peers:{brand:Brand,topic:Topic}[],reason:string,score:number,name:string,idea:string,targets:ID[],kind:Kind,category:string,signature:string}
export function ideas(boards:Boards,prefs:Preferences,now:number){
 const custom=tokens(prefs.extra)
 const list=interests.filter(x=>prefs.enabled.includes(x.id)).map(k=>({...k,tokens:tokens(k.keys)}))
 const active=platforms.flatMap(brand=>{
  const board=boards[brand]
  if(!board||expiredBoard(board,now))return []
  return board.rows.map(topic=>({brand,board,topic,title:topic.title.normalize('NFKC'),slug:topic.title.replace(/[\s, . !??!#｜|]+/g,'').toLowerCase()}))
 })
 const output:Pick[]=[]
 for(const row of active){
  const {brand,board,topic,title,slug}=row
  const extra=custom.filter(x=>matches(title,x))
  const groups=list.map(l=>({lane:l,hits:l.tokens.filter(key=>matches(title,key))})).filter(x=>x.hits.length)
   .sort((a,b)=>b.hits.length-a.hits.length)
  const hit=groups[0]
  if(!hit&&!extra.length)continue
  const peers=slug.length>=4?active.filter(x=>x.brand!==brand&&x.slug===slug).map(x=>({brand:x.brand,topic:x.topic})):[]
  const multiple=!!peers.length
  const category=hit?.lane.cat||'Other'
  const name=hit?.lane.name||'Custom Concern'
  const why=['Hit“'+[...new Set([...extra,...(hit?.hits||[])])].slice(0,3).join(', ')+'”']
  if(brand!=='fish')why.push('List Number 1 '+topic.rank+' Send')
  if(multiple)why.push(peers.map(x=>brands[x.brand]).join(', ')+'Same subject')
  if(topic.rise&&topic.rise>0)why.push('Up '+topic.rise+' bits')
  if(topic.isNew)why.push('This is a new game')
  const score=extra.length*80+Math.min(hit?.hits.length||0,3)*18+(multiple?14:0)+(brand==='fish'?0:Math.max(0,21-topic.rank))+
   Math.min(16,Math.max(0,topic.rise||0))+(topic.isNew?5:0)
  const targets:ID[]=hit?[...hit.lane.targets]:[brand==='bl'?'bl1':brand==='dy'?'dy1':brand]
  output.push({brand,board,topic,peers,reason:why.join(' · '),name,score,targets,category,
   kind:hit?.lane.id==='tech'?'tech':'content',idea:hit?.lane.suggestion||'Check the source and refine a question that suits your account audience. ',
   signature:slug.length>=4?'topic|'+slug:brand+'|'+(topic.ref||slug)})
 }
 const taken=new Set<string>()
 return output.sort((a,b)=>b.score-a.score||a.topic.rank-b.topic.rank).filter(p=>{
  if(taken.has(p.signature))return false
  taken.add(p.signature);return true
 })
}
export function makeDraft(brand:Brand,board:Board,topic:Topic,suggestion?:Pick){
 const draft=fresh(suggestion?.kind||'content')
 draft.title=topic.title.slice(0,110)
 draft.cat=suggestion?.category||'Other'
 draft.url=originalLink(brand,topic)
 if(draft.kind==='content'){
  const ids:ID[]=suggestion?.targets.length?suggestion.targets:[brand==='bl'?'bl1':brand==='dy'?'dy1':brand]
  draft.targets=ids.map(target)
 }
 draft.body=[suggestion?.project?'Check the hotspots and update the current observations. ':suggestion?.idea||'You can tell me about it from your own perspective. ','','Selected sources　'+feeds[board.feed].source+' · '+stamp(board.time),
 suggestion?.reason||'',draft.url,...(suggestion?.peers||[]).filter(x=>x.brand!==brand).map(x=>brands[x.brand]+'　'+originalLink(x.brand,x.topic)),'','Facts and material authorization to be verified','',draft.kind==='tech'?'Verification steps and actual costs':'Your own perspective and production steps'].join('\n')
 return draft
}
