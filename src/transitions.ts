// Movement is drawn on top of the live page, never on a snapshot of it, so a
// click made while something is still moving always lands.
const root=()=>document.documentElement
let timer=0

// The new page slides in from the side we are heading to (see motion.css).
export function enter(direction:string){
 const r=root()
 delete r.dataset.enter;void r.offsetWidth
 r.dataset.enter=direction
 clearTimeout(timer);timer=window.setTimeout(()=>delete r.dataset.enter,450)
}

// Theme and day/night changes apply at once; a veil in the old page colour then
// opens away. A popover, so that it also covers the open settings sheet.
export function veil(apply:()=>void){
 const from=getComputedStyle(root()).backgroundColor
 apply()
 document.querySelector('.veil')?.remove()
 const v=document.createElement('div')
 v.className='veil';v.popover='manual';v.setAttribute('aria-hidden','true');v.style.backgroundColor=from
 document.body.append(v);v.showPopover()
 v.addEventListener('animationend',()=>v.remove());window.setTimeout(()=>v.remove(),900)
}

// A closing sheet is played by a lifeless copy, so nothing has to wait for it.
export function leave(apply:()=>void){
 const sheet=document.querySelector<HTMLDialogElement>('dialog[open]')
 if(!sheet)return apply()
 const box=sheet.getBoundingClientRect(),copy=document.createElement('div')
 copy.className='leaving';copy.inert=true;copy.setAttribute('aria-hidden','true')
 copy.innerHTML=sheet.innerHTML
 copy.querySelectorAll('[id],[aria-label]').forEach(e=>{e.removeAttribute('id');e.removeAttribute('aria-label')})
 copy.querySelectorAll('video').forEach(v=>v.remove())
 Object.assign(copy.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'})
 apply()
 document.body.append(copy);window.setTimeout(()=>copy.remove(),200)
}
