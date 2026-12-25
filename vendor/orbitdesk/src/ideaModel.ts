import {accounts,events,fresh,normalize,target,uid,type Store,type ID,type Idea,type Direction,type Concept} from './model'
import {brief,describe,findProject} from './campaign'
import type {Campaign} from './model'
import {crew,personalTeam,type Agent} from './crew'
export type Source={label:string,title:string,url?:string,proposal?:string,job?:string}
export type StudioModal=
 |{type:'staffIdea',account:ID,idea?:string,seed?:string}
 |{type:'position',account:ID}
 |{type:'campaign',account:ID,previous?:Campaign,copy?:Campaign}
 |{type:'periods',account:ID,selected?:string}
 |{type:'detail',account:ID,idea:string}
 |{type:'brain',account:ID,seed?:Source}
 |{type:'topic',account:ID,initial?:Idea,from?:Source,choices?:ID[]}
 |{type:'decide',account:ID,idea:string}
 |{type:'match',account:ID,first?:string,scope?:string}
export type Stage=Idea['stage']
export const stageLabels={idea:'Ideas',candidate:'Candidates',confirmed:'Confirmed',archived:'On hold'} as const
export const blank=(title=''):Concept=>({title,hook:'',plan:'',materials:''})
export const assignee=(a:ID)=>personalTeam?(Object.keys(crew) as Agent[]).find(k=>crew[k].account===a):undefined

const presets:Record<ID,[string,string,string[]]>={
 bl1:['People who like to read games and contestants','Deep Recise, Player Grow, Classic Match',['A key option for a counterwind','The Path to Transformation of the Player','The game of vision in the finals']],
 bl2:['Players who focus on Heroes League and the game','The hot spot, the key band, the version',['The Dragons’ key decision','Details of the line to the right','The new version of hero selection']],
 dy1:['The audience who wanted to get to know the game quickly','Today’s game, watch the game, post-game report',['This week’s worthy match','What do you think of the post-election data','The tactical difference between the two teams']],
 dy2:['I’m a fan of creative shorts and visual effects','AI Short films, style experiments, effects comparison',['The light of the rainy city','The inkman is on the air','The static poster becomes a short film']],
 red:['I want to make the first step on my own AI New guy for the video','Physical training, a list of safe pits, tools to monitor',['Jean AI The characters on the video are consistent','A picture for a transport mirror','And the short video with dynamic subtitles']],
 fish:['Clients with specific production needs and needs assessment time frames','Description of services, delivery cases, next list',['Materials to prepare before editing commission','Momentum sample delivery standards','How to describe the need for change']],
 skillpay:['People who want to use intelligence to simplify duplication of work','Skills demonstration, use scene, hands-on guide',['Generate weekly reports from Platform reports','Batch of video material','Translating minutes into task lists']]
}
const general:[string,string,string[]]=['Someone who’s concerned about the account','Practical cases, experience sharing, common problems',['A common question','A full production process','First step of a rookie']]
const preset=(a:ID)=>personalTeam?presets[a]:general
export function direction(db:Store,a:ID):Direction{
 const [audience,series]=preset(a)
 return db.directions?.[a]||{focus:accounts[a].role,audience,series}
}
export function examples(db:Store,a:ID){
 const saved=db.directions?.[a]
 const custom=saved?[saved.focus,...saved.series.split(/[, , ,; ;／/|]+/)]:[]
 return [...new Set((saved?custom:preset(a)[2]).map(s=>s.trim()).filter(Boolean))].slice(0,5)
}
export const saveDirection=(db:Store,a:ID,x:Direction):Store=>({...db,directions:{...db.directions,[a]:x}})
export function createIdea(account:ID,x:Concept,stage:'idea'|'candidate'='idea',src?:Source,projectId?:string):Idea{
 const time=Date.now()
 return {...x,title:x.title.trim(),id:uid(),account,stage,...(projectId?{projectId}:{}),created:time,updated:time,history:[],source:src?.label.slice(0,220)||'Notes',url:src?.url||''}
}
export function getIdea(db:Store,id:string,a:ID){
 const v=db.ideas?.find(i=>i.id===id&&i.account===a)
 if(!v)throw Error('This option has been changed. Please re-choice. ')
 return v
}
const key=(s:string)=>s.trim().normalize('NFKC').replace(/\s+/g,'').toLowerCase()
function guard(list:Idea[],item:Idea){
 if(!item.title.trim())throw Error('Please write down the choice. ')
 if(item.stage!=='archived'&&list.some(i=>i.id!==item.id&&i.account===item.account&&i.projectId===item.projectId&&i.stage!=='archived'&&key(i.title)===key(item.title))){
  throw Error('The current group has the same name selected. Please change the title or open the original theme. ')
 }
}
export function appendIdeas(db:Store,add:Idea[]):Store{
 const list=[...db.ideas||[]]
 for(const x of add){
  if(x.history.length||!['idea','candidate'].includes(x.stage)||list.some(i=>i.id===x.id))throw Error('Please re-select the inspiration to be joined. ')
  if(x.projectId&&!findProject(db,x.account,x.projectId))throw Error('Please check the number and item of the selected item. ')
  guard(list,x);list.push(x)
 }
 return {...db,ideas:[...add,...db.ideas||[]]}
}
function update(db:Store,x:Idea):Store{
 guard(db.ideas||[],x)
 return {...db,ideas:db.ideas?.map(i=>i.id===x.id?{...x,updated:Math.max(i.updated+1,Date.now())}:i)}
}
export function revise(db:Store,old:Idea,c:Concept,stage:Exclude<Stage,'confirmed'>,projectId=old.projectId||''):Store{
 const x=getIdea(db,old.id,old.account)
 if(x.updated!==old.updated)throw Error('The selection has changed. Please restart. ')
 if(x.stage==='confirmed')throw Error('Please withdraw your confirmation and modify the selection. ')
 const {title,hook,plan,materials}=c
 if(projectId&&!findProject(db,x.account,projectId))throw Error('Please check the number and item of the selected item. ')
 return update(db,{...x,projectId:projectId||undefined,title:title.trim(),hook:hook.trim(),plan:plan.trim(),materials:materials.trim(),stage})
}
export function approve(db:Store,old:Idea,reason:string,due:string):Store{
 const x=getIdea(db,old.id,old.account)
 if(x.updated!==old.updated||x.stage!=='candidate'&&x.stage!=='idea')throw Error('The selection has been updated. Please check and confirm. ')
 if(x.history.length>=200)throw Error('Confirms that the record is full. Please make another choice. ')
 if(due&&(!/^\d{4}-\d\d-\d\d$/.test(due)||new Date(due+'T00:00:00Z').toISOString().slice(0,10)!==due))throw Error('Check the date. ')
 const {title,hook,plan,materials}=x
 const project=findProject(db,x.account,x.projectId)
 if(x.projectId&&!project)throw Error('Please check the items to which the theme belongs. ')
 const choice={title,hook,plan,materials,...(project?{project:brief(project)}:{}),time:Date.now(),focus:direction(db,x.account).focus,due,reason:reason.trim()}
 return update(db,{...x,stage:'confirmed',history:[...x.history,choice]})
}
export function withdraw(db:Store,old:Idea):Store{
 const x=getIdea(db,old.id,old.account),last=x.history.at(-1)
 if(x.stage!=='confirmed'||old.updated!==x.updated||!last)throw Error('The selection has changed. Please restart. ')
 return update(db,{...x,stage:'candidate',history:[...x.history.slice(0,-1),{...last,withdrawn:Date.now()}]})
}
function current(db:Store,old:Idea){
 const x=getIdea(db,old.id,old.account),choice=x.history.at(-1)
 if(x.stage!=='confirmed'||!choice||choice.time!==old.history.at(-1)?.time||x.history.length!==old.history.length)throw Error('Check and confirm the selection first. ')
 return {x,choice}
}
export function outline(x:Idea){
 const chosen=x.stage==='confirmed'?x.history.at(-1):null
 return [x.hook&&'Opening and entry points\n'+x.hook,x.plan&&'Elements\n'+x.plan,x.materials&&'Material required\n'+x.materials,chosen?.reason&&'Confirmation\n'+chosen.reason].filter(Boolean).join('\n\n')
}
const category:Record<ID,string>={bl1:'The Electric Man',bl2:'LOL Trends',dy1:'Race Review',dy2:'AI Active effects',red:'Video Tutor',fish:'Case of billing',skillpay:'Automation tools'}
export function makeContent(db:Store,old:Idea):Store{
 const {x,choice}=current(db,old)
 if(choice.itemId&&db.items.some(i=>i.id===choice.itemId))throw Error('The choice is already recorded. ')
 const a=x.account,tech=a==='skillpay'
 const item=fresh(tech?'tech':'content',choice.due)
 item.title=x.title;item.account=a;item.body=outline(x);item.url=x.url
 const format=choice.project?.angle
 item.cat=tech?(choice.project||db.directions?.[a]||!personalTeam?'Other items':category[a]):
  format?({'Game Recipe':'Race Review','The story of the person':'Other','Hot alert':'Other','The actual lesson':'Video Tutor','Visual Short Film':'Other','Product cases':'Case of billing','Free Choice':'Other'} as const)[format]:personalTeam&&!db.directions?.[a]?category[a]:'Other'
 if(!tech)item.targets=[target(a)]
 const history=[...x.history.slice(0,-1),{...choice,itemId:item.id}]
 return {...update(db,{...x,history}),items:[normalize(item),...db.items]}
}
export function agenda(db:Store){
 const linked=new Set(db.items.map(v=>v.id))
 const planned=(db.ideas||[]).flatMap(idea=>{
  const choice=idea.history.at(-1)
  if(idea.stage!=='confirmed'||!choice?.due||choice.itemId&&linked.has(choice.itemId))return []
  return [{r:null,idea,date:choice.due,account:idea.account,title:idea.title,done:false}]
 })
 return [...events(db.items),...planned].sort((x,y)=>x.date.localeCompare(y.date))
}
export function workRequest(x:Idea){
 const who=assignee(x.account),choice=x.history.at(-1)
 if(!who||x.stage!=='confirmed'||!choice)throw Error('Please check the names and questions first. ')
 const brief=['The boss has confirmed the choice“'+x.title+'”. ',choice.project?describe(choice.project):'Account orientation　'+choice.focus,choice.due&&'Planned date　'+choice.due,outline(x),'Please provide feedback on ideas, additional materials and questions to be decided. Do not upload or publish without my confirmation. '].filter(Boolean).join('\n\n')
 return {channel:'work' as const,who,seed:{title:x.title.slice(0,96),brief}}
}
export function linkWork(db:Store,old:Idea,jobId:string):Store{
 const {x,choice}=current(db,old)
 return update(db,{...x,history:[...x.history.slice(0,-1),{...choice,jobId}]})
}
