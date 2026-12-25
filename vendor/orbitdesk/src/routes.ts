export const areas=['home','data','works','sold','seller','payments','products'] as const
export type Area=typeof areas[number]
export const areasCN:Record<Area,string>={home:'Account First Page',data:'Data centre',works:'Works management',sold:'I sold it',seller:'Seller Center',payments:'SkillPay Collections',products:'SkillPay Commodities'}
export type Route=Area|'public'|'outside'|'login'|'challenge'
export type Menu='data'|'works'|'sold'|'seller'|'payments'|'products'
export const domains:Record<string,string>={bl1:'member.bilibili.com',bl2:'member.bilibili.com',dy1:'creator.douyin.com',dy2:'creator.douyin.com',red:'creator.xiaohongshu.com',fish:'www.goofish.com',skillpay:'skillpay.alipay.com'}
export function classify(site:string,u:URL):Route {
 if(!domains[site]||u.protocol!=='https:'||u.host!==domains[site]||u.username||u.password)return 'outside'
 let route=u.pathname+(u.hash.startsWith('#/')?u.hash.substring(1):'')
 try{route=decodeURIComponent(route).replace(/\/+/g,'/').toLowerCase().split('?')[0].replace(/\/+$/,'')||'/'}catch{return 'outside'}
 if(/(?:captcha|verify|challenge|security|risk)/.test(route))return 'challenge'
 if(/(?:login|passport|oauth|register|signin|authoriz|password)/.test(route))return 'login'
 if(/(?:chat|message|\/im(?:\/|$)|setting|address|pay|cashier|contact|customer|comment|feedback|\/search|notice|\/item|\/user|buyer|bought|buyorder|detail|edit|delete|create\/|submit|refund|express|deliver|logistics|privacy|private|wallet|profile|account\/bind|withdraw|invoice|settle|export|download)/.test(route))return 'outside'
 for(const [k,v] of u.searchParams){
  if(/^(?:token|code|ticket|access_token|auth_code|redirect_uri|password|orderId|itemId|userId|action|redirect|next|goto|targetUrl)$/i.test(k))return 'outside'
  if(/^(?:tab|type|role|page|view|mode|name|tradeRole|orderType|tradeType|identity|side|route)$/i.test(k)&&/buy|bought|purchase|chat|address|message|pay|refund|I’ll buy it|Buyer|Buy|detail|edit|login/i.test(v))return 'outside'
 }
 if(site==='skillpay'){
  if(u.hash||u.search||u.pathname!==route)return 'outside'
  return route==='/creator/orders'?'payments':route==='/creator/products'?'products':'outside'
 }
 if(site==='fish'){
  if(route==='/')return 'public'
  if(/^\/(?:sold|sell-orders?|my-sold|order(?:s)?\/(?:sold|sell|seller)|seller\/order(?:s)?|trade\/sold)(?:\/list)?$/.test(route))return 'sold'
  if(/^\/(?:personal|my|seller|order(?:s)?|order-list|trade)(?:\/(?:list|home|order|orders|order-list|center))?$/.test(route))return 'seller'
  return 'outside'
 }
 if(site==='red'&&!u.search&&!u.hash&&route==='/statistics/account/v2')return 'data'
 if(route==='/'||/^(?:\/(?:creator-micro|new|creator|platform|console))?\/(?:home|index|dashboard)(?:\/index)?$/.test(route)||/^\/(?:creator-micro|new|creator|platform|console)$/.test(route))return 'home'
 if(/^\/(?:(?:creator-micro|new|creator|platform|console)\/)?(?:data(?:-up|-center|-analysis|center|analysis)?|analysis|statistics|statistic|analytics|insights?|studio\/data)(?:\/[a-z_-]+){0,4}$/.test(route))return 'data'
 if(/^\/(?:(?:creator-micro|new|creator|platform|console)\/)?(?:upload-manager|note-manager|note-management|content-manager|content-manage|manage|manuscript|works?|video-manager|publish\/manage|note\/manage|content\/(?:manage|list|video|post|manager)|archive\/(?:list|manage))(?:\/[a-z_-]+){0,3}$/.test(route))return 'works'
 return 'outside'
}
