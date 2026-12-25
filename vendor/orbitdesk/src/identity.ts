// Only consider the creator's own identity panel, never followers, buyers, comments or works.
import {text,visible} from './collector'
export type Owner={name:string,handle:string}
export function validName(raw:string){
 const s=raw.trim()
 if(!s||s.length>48||/[\n\r\t<>＠@]|\d{11,}|Cell phone number|Login|Exit|Authentication of real names|Registration|Authentication code|Click Copy|Messages|Creative Centre|Security Centre|^\d+days|^(?:Accounts|Nick|Homepage|Author|Fans|User|Mine|Attention|Home Page|Settings|Data centre|Input|--)$/.test(s))return ''
 return s
}
export function validHandle(raw:string){
 const s=raw.trim()
 return /^[a-z0-9][a-z0-9_.-]{1,39}$/i.test(s)&&!/^1[3-9]\d{9}$/.test(s)?s:''
}
export function identity(doc:Document,key:string):Owner|undefined{
 if(!['bl1','bl2','dy1','dy2','red','fish'].includes(key))return
 const nodes=(root:ParentNode,selector:string)=>[...root.querySelectorAll<HTMLElement>(selector)].filter(e=>visible(e)&&!e.closest('article,form,table,dialog,[role=dialog],[class*=comment i],[class*=fan-rank i],[class*=video-item i]'))
 const one=(root:ParentNode,selector:string)=>{
  const names=new Set(nodes(root,selector).map(e=>validName(text(e))).filter(Boolean))
  return names.size===1?[...names][0]:''
 }
 let name='',handle=''
 if(key==='fish'){
  // Only the signed-in header link without a seller ID belongs to the current user.
  const owners=nodes(doc,'[class*="user-order-container"] a[href]').filter(a=>{
   const url=new URL((a as HTMLAnchorElement).href,doc.URL)
   return url.origin===doc.location.origin&&/^\/personal\/?$/.test(url.pathname)&&!url.search&&!url.hash
  })
  if(owners.length===1)name=one(owners[0],'[class^="nick--"],[class*=" nick--"]')
 }else if(key.startsWith('bl')){
  name=one(doc,'.cc-header-v2__user .nickname,.cc-header-v2__username,.cc-header-v2__user-name,.cc-header-v2 .user-name,.cc-header-v2 .nick-name,.up-info .up-name,.up-info__name')
  const own=nodes(doc,'.cc-header-v2__avatar[href],.cc-header-v2__user a[href],.up-info a[href]')
  const ids=new Set(own.map(e=>(e as HTMLAnchorElement).href.match(/^https:\/\/space\.bilibili\.com\/(\d{2,18})(?:[/?#]|$)/)?.[1]).filter(Boolean))
  if(ids.size===1)handle=validHandle([...ids][0]||'')
 }else if(key.startsWith('dy')){
  // Douyin's CSS suffixes change. Bind the name to the visible creator handle in the same panel.
  const cards=nodes(doc,'[class*="header-"],[class*="user-info"],[class*="account-info"],[class*="userInfo"]')
   .filter(el=>text(el).length<450&&/Queue\s*[:: ]/.test(text(el))).sort((a,b)=>text(a).length-text(b).length)
  for(const c of cards){
   const m=text(c).match(/Queue\s*[:: ]\s*([A-Za-z0-9._-]{2,40})(?![A-Za-z0-9._-])/)
   if(!m)continue
   const nick=one(c,'[class^="name-"],[class*=" user-name"],[class*="nickname" i],.user-name,.name')
   handle=validHandle(m[1])
   if(nick){name=nick;break}
  }
 }else{
  name=one(doc,'.user-info .name-box,.user-info .user-name,.user-info .nickname')||one(doc,'.account-name')
  const profile=nodes(doc,'.user-info,.account-info').find(el=>/The RedNote\s*[:: ]/.test(text(el)))
  handle=validHandle(profile&&text(profile).match(/The RedNote\s*[:: ]\s*([\w.-]{2,40})/)?.[1]||'')
 }
 if(name||handle)return {name,handle}
}

// A generic avatar link has no UID. Only the creator center's own top-bar shortcut can
// request the second read. The native reader never navigates to a URL supplied by a post.
export function ownSpaceLink(doc:Document,site:string){
 if(site!=='bl1'&&site!=='bl2')return false
 const links=Array.from(doc.querySelectorAll<HTMLAnchorElement>('.cc-header-v2 .cc-header-v2__user a.cc-header-v2__avatar[href]'))
  .filter(a=>visible(a)&&!a.closest('article,table,form,dialog,[role=dialog],[class*=comment i],[class*=video-item i]'))
 return links.length===1&&links[0].href==='https://space.bilibili.com/'
}
export function ownSpace(doc:Document,host:string):Owner|undefined{
 if(!doc.body||doc.readyState==='loading'||doc.location.origin!=='https://'+host||doc.location.search||doc.location.hash)return
 const match=doc.location.pathname.match(/^\/([1-9]\d{1,17})\/?$/)
 if(!match||!validHandle(match[1]))return
 if([...doc.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true],input[type=password],iframe[src*=captcha i]')].some(visible))return
 const headers=[...doc.querySelectorAll('.space-header .header-upinfo')].filter(visible)
 if(headers.length!==1)return
 const h=headers[0]
 // Only the owner has profile editing controls and the visitor preview. Ignore all
 // recommendations, comments and video credits elsewhere on the page.
 if(!h.querySelector('.header-sign .editable .editable-input')||!h.querySelector('.toutu-editor')||
    !/Visitors’ perspective|Change of head image/.test(text(h)))return
 const nick=[...h.querySelectorAll('.upinfo__main .upinfo-detail__top .nickname')].filter(visible)
 if(nick.length!==1)return
 const name=validName(text(nick[0]))
 return {name,handle:match[1]}
}
