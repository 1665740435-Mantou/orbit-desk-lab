import {pairs,approx,resolveShown,numberOf,metric,matrix,uniqueRows, type Row,type Capture,type Datum} from './metrics'
export function visible(el:Element){
 const r=el.getBoundingClientRect()
 return r.width>0&&r.height>0&&(el as HTMLElement).checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true})!==false
}
export function text(el:Element){return ((el as HTMLElement).innerText??'').trim()}
function chunks(s:string){return s.split(/[\n\t]+/).map(t=>t.trim()).filter(Boolean)}
// The note manager renders unlabeled inline icons beside plain numbers. These
// fingerprints describe the verified icon geometry, not the order of columns.
// Unknown icons remain blank when the platform changes its design.
const noteIcons=new Map<string,string>([
 ['761/f78f1f91/1','Browse'],['1444/d245ea/0','Number of comments'],['777/c23a1c73/0','- I’m gonna give you a good one'],
 ['1768/2179d166/0','Collections'],['869/50106318/0','Shares']
])
const noteFields=new Set(['Browse','Read','Number of views','Playbacks','- I’m gonna give you a good one','Number of comments','Shares','Collections','Exposure'])
function noteLabel(stat:Element){
 const explicit=new Set<string>()
 for(const e of [stat,...stat.querySelectorAll('[aria-label],[title],img[alt]')]){
  const k=metric(e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('alt')||'')
  if(k&&noteFields.has(k))explicit.add(k)
 }
 if(explicit.size)return explicit.size===1?[...explicit][0]:''
 const svg=stat.querySelector('svg')
 if(!svg||!visible(svg)||svg.querySelectorAll('path').length!==1)return ''
 const path=svg.querySelector('path')?.getAttribute('d')||''
 if(path.length>2000)return ''
 let hash=5381
 for(let i=0;i<path.length;i++)hash=(Math.imul(hash,33)^path.charCodeAt(i))>>>0
 return noteIcons.get(path.length+'/'+hash.toString(16)+'/'+svg.querySelectorAll('circle').length)||''
}
function noteRow(card:Element){
 if(card.closest('aside,nav,dialog,form,[role=dialog],[class*=recommend i]'))return
 const heading=card.querySelector('.note-card__body .note-card__title')
 const when=card.querySelector('.note-card__body .note-card__time')
 if(!heading||!when||!visible(heading)||!visible(when))return
 const title=text(heading).replace(/\s+/g,' ').slice(0,150)
 const date=text(when).match(/20\d{2}[-/.year]\d{1,2}[-/.month]\d{1,2} day?(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?/)?.[0]
 if(!title||!date)return
 const row:Row={Title:title,Date:date},seen=new Set<string>()
 for(const stat of card.querySelectorAll('.note-card__row--stats .note-card__stat')){
  if(!visible(stat))continue
  const key=noteLabel(stat)
  if(!key)continue
  if(seen.has(key)){delete row[key];continue}
  seen.add(key)
  const raw=text(stat).normalize('NFKC').trim()
  const value=numberOf(raw)
  if(value!=null&&Number.isInteger(value)&&value>=0&&/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?[A trillionkKwW]?\+?$/.test(raw))row[key]=raw
 }
 return row
}
export function read(doc:Document,site:string):Capture{
 const empty={metrics:[],rows:[],period:'',ready:false}
 if(!doc.body)return empty
 const fish=site==='fish'
 const content=doc.querySelector('main,[role=main]')||doc.body
 const page=text(content).slice(0,110000)
 if(!page||(/Scan Login|Password Login|Cell phone number login|Text login|Clear login|Please log in first/.test(page)&&page.length<1600))return empty
 const range=/(?:Lately|Last |Go on)\s*\d+\s*[Days]|\d{4}[-./]\d{1,2}[-./]\d{1,2}\s*(?:to|~|Present|—|-)\s*\d{4}[-./]\d{1,2}[-./]\d{1,2}/g
 const selected=Array.from(content.querySelectorAll('[aria-selected=true],[aria-checked=true],[class*=active i],[class*=selected i],[class*=checked i]')).filter(visible).map(text)
  .find(x=>x.length<=32&&/^(?:(?:Lately|Last |Go on)\s*\d+\s*[Days]|Yesterday|Yesterday|Today|Today|This week|Current month|Cumulative|All time|20\d\d[-./].*)$/.test(x))
 const periods=[...new Set(page.match(range)||[])]
 const period=selected?.match(range)?.[0]||selected||((periods.length===1&&periods[0])||periods.find(x=>/^20/.test(x))||'')
 const metrics:Datum[]=[],rows:Row[]=[]
 const periodsByPanel=new Map<Element,string>()
 function periodNear(el:Element){
  const panel=el.closest('.income,.core-data,.do-video,.do-archive,[class*="data-block" i],[class*="data-panel" i],[class*="overview-panel" i],section')
  if(!panel)return ''
  if(!periodsByPanel.has(panel)){
   const choices=Array.from(panel.querySelectorAll('.select .text,.pop-menu .select,[aria-selected=true],[aria-checked=true],[role=combobox],.active,.selected,.is-active,[class*="date-range" i]'))
    .filter(visible).map(text).filter(s=>s.length<=40)
    .map(s=>s.match(range)?.[0]||(/^(?:Yesterday|Today|Current month|This week|Cumulative|All time)$/.test(s)?s:'')).filter(Boolean)
   const values=Array.from(new Set(choices))
   periodsByPanel.set(panel,values.length===1?values[0]:'')
  }
  return periodsByPanel.get(panel)||''
 }
 const add=(d:Datum)=>{if(!metrics.some(m=>m.key===d.key))metrics.push(d)}
 const selectors=fish?'[class*="order-item" i],[class*="orderItem" i],[class*="order-card" i],[class*="orderCard" i],[class*="order_list_item" i],[class*="order-list-item" i],[class*="trade-card" i],[class*="orderItemContainer" i]':'[class*="video-item" i],[class*="videoItem" i],[class*="article-item" i],[class*="note-item" i],[class*="noteItem" i],[class*="video-card" i],[class*="work-item" i],[class*="content-item" i],[class*="manuscript-item" i],[class*="data-row" i],[class*="article-card" i],[class*="note-card" i],[class*="video-manage-item" i],[class*="content-card" i],[class*="work-card" i],[class*="video_item" i],[class*="videoCard" i],[class*="noteCard" i]'
 const cards=Array.from(content.querySelectorAll(selectors)).filter(el=>(site!=='red'||!el.closest('.notes-container .note-card')||el.matches('.note-card'))&&visible(el)).slice(0,250)
 const tab=Array.from(content.querySelectorAll('table,[role=table],[role=grid],.arco-table,.el-table,.ant-table,.semi-table-container,[class*=table-container]')).filter(visible)
 for(const table of tab.slice(0,16)){
  const cells=Array.from(table.querySelectorAll('tr,[role=row],.arco-table-tr,.ant-table-row,.el-table__row,[class*=table-row]')).filter(visible).slice(0,501)
  const lines=cells.map(row=>Array.from(row.children).filter(visible).map(el=>text(el).replace(/\n/g,' ').slice(0,250)))
  rows.push(...matrix(lines))
 }
 const walker=doc.createTreeWalker(content,NodeFilter.SHOW_TEXT)
 let node:Node|null,i=0
 while((node=walker.nextNode())&&++i<14000){
  const t=node.nodeValue?.trim()||'',el=node.parentElement
  if(!t||!el||t.length>38||el.closest('table,[role=table],script,style,textarea,button[disabled],header,[contenteditable=true],nav,aside')||!visible(el))continue
  if(!metric(t)&&!pairs([t]).length)continue
  if(el.closest(selectors)||el.closest('[role=grid],.arco-table,.ant-table,.el-table,.semi-table-container'))continue
  let container:Element|null=el
  for(let level=0;level<5&&container;level++,container=container.parentElement){
   const value=text(container)
   if(value.length>130)break
   const lines=chunks(value).filter(v=>v!=='?'&&v!=='Annotations')
   const ix=lines.indexOf(t),key=metric(t)
   let found=pairs(lines).find(d=>d.key===key||(!key&&lines.length===1))
   if(!found&&key&&ix===1&&lines.length<=4&&numberOf(lines[0])!=null&&!/[%％]/.test(lines[0]))found={label:t,key,raw:lines[0]}
   if(found){
    if(approx(found.raw)){
     const elements=[container,...Array.from(container.querySelectorAll('[title],[aria-label]'))]
     for(const e of elements){
      if(!visible(e)||!text(e).includes(found.raw))continue
      const exact=resolveShown(found.raw,e.getAttribute('title')||'')||resolveShown(found.raw,e.getAttribute('aria-label')||'')
      if(exact){found={...found,raw:exact,label:found.label+' (Suspended value)'};break}
     }
    }
    const span=periodNear(el)
    if(span&&span!==period)found={...found,period:span}
    add(found);break
   }
  }
 }
 if(!cards.length&&!tab.length&&!metrics.length&&!rows.length&&!content.querySelector('nav,aside,header,[role=dialog]'))for(const p of pairs(chunks(page).slice(0,200)))add(p)
 for(const box of cards){
  if(!visible(box))continue
  if(site==='red'&&box.matches('.notes-container .note-card')&&box.querySelector('.note-card__body')){
   const note=noteRow(box)
   if(note)rows.push(note)
   continue
  }
  const val=text(box);if(val.length>1300)continue
  const title=box.querySelector('[class*="title" i],[class*="item-name" i],[class*="goodsName" i],[class*="goods-name" i],[class*="itemName" i],[class*="product-name" i],h3,h4')
  const row:Row={}
  if(title&&visible(title))row.Title=text(title).split('\n')[0]?.trim().slice(0,150)
  if(site.startsWith('bl')){
   for(const a of box.querySelectorAll<HTMLAnchorElement>('a[href]')){
    if(!visible(a))continue
    const bv=a.href.match(/^https:\/\/(?:www\.)?bilibili\.com\/video\/(BV[0-9a-zA-Z]{10})(?:[/?#]|$)/)?.[1]
    if(bv){row.ID=bv;break}
   }
  }
  const when=val.match(/20\d{2}[-/.year]\d{1,2}[-/.month]\d{1,2} day?(?:\s+\d{1,2}:\d{2})?/)?.[0];if(when)row.Date=when
  for(const d of pairs(chunks(val)))row[d.key]=d.raw
  for(const e of Array.from(box.querySelectorAll('[title],[aria-label],img[alt]')).slice(0,50)){
    if(!visible(e))continue
    const label=e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('alt')||''
    const key=metric(label),num=text(e)||text(e.parentElement||e)
    if(key&&num.length<24&&numberOf(num)!=null)row[key]=num
    for(const d of pairs([label]))if(!row[d.key])row[d.key]=d.raw
  }
  if(fish){
    const id=val.match(/Orders(?:Part)?No. No\s*[:: ]?\s*(\d{6,30})/)?.[1],cost=val.match(/(?:Pay(?:Amount|Section)?|Deal|OrderAmount|Total purchase order price|Total|Total)\s*[: :]?\s*[¥￥]?\s*([\d,]+(?:\.\d+)?)/)?.[1]
    // Cards can contain prices, payment dates and an order number too. Match entire labeled values only.
    const receipt=val.match(/(?:^|\n)\s*(?:Sellers take it|Received(?:Amount)?|Actual payments(?:Amount)?|Amount to be paid)\s*[: :]?\s*([￥¥]?\s*[+-]?[\d,]+(?:\.\d+)?\s* CNY?)(?=\s*(?:\n|$))/)
    const serial=val.match(/(?:^|\n)\s*(?:(?:Collections|Accounts|Settlement|Bills|Check|Transactions|Business|Platform)?Reference)\s*[: :]?\s*([a-zA-Z0-9_-]{3,100})(?=\s*(?:\n|$))/)
    const day=val.match(/(?:^|\n)\s*(?:Check|Collections|Settlement|Accounts)(?:Time|Date)\s*[: :]?\s*(20\d{2}[-/.year]\d{1,2}[-/.month]\d{1,2} day?(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)(?=\s*(?:\n|$))/)
    if(receipt)row.Received=receipt[1].replace(/^[¥￥]\s*|\s* CNY$/g,'').trim()
    if(serial)row.Reference=serial[1]
    if(day)row.SettlementDate=day[1]
    if(serial&&(!receipt||/Projected|Not yet accounted for|Refund|Refunds|Partial refunds|Refunds were successful|- Yes|After sale|Transactions closed|Canceled|Closed|To be paid/.test(val)))row.ReviewNote='Verification status or amount'
    const state=val.match(/Done|Deal’s been successful|Closed|To be delivered|To be received|Accounts payable|Refund|Transactions closed|Waiting for the seller to deliver|Buyer paid|The seller has delivered the goods|Refunds were successful|Refunds|Received|Received/)?.[0]
    if(id)row.ID=id;if(cost)row.OrderAmount=cost;if(state)row.Status=state
  }
  if((row.Title||row.ID||row.Reference)&&(Object.keys(row).some(k=>!['Title','Date','ID','Status'].includes(k))||fish&&row.ID&&row.Status))rows.push(row)
 }
 const safeRows=uniqueRows(rows).slice(0,500)
 return {metrics,rows:safeRows,period,ready:!!(metrics.length||safeRows.length)}
}
