// Copied from OrbitDesk/src/Observatory.ts for the pixels theme.
// Paint one logical pixel per cell. Sky, ridges, trees, water and the dome are
// authored independently. The scene only repaints on a day/night change.
export const mapWidth=352,mapHeight=108
export function drawObservatory(ctx:CanvasRenderingContext2D,dark:boolean){
 const w=mapWidth,h=mapHeight
 ctx.clearRect(0,0,w,h)
 let seed=45792
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const roll=(n:number)=>Math.floor(rnd()*n)
 type Pt=[number,number]
 function rect(c:string,x:number,y:number,a=1,b=1){
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))
 }
 function line(c:string,x:number,y:number,x2:number,y2:number,thick=1){
  const n=Math.max(1,Math.abs(x2-x),Math.abs(y2-y))
  for(let i=0;i<=n;i++)rect(c,x+(x2-x)*i/n,y+(y2-y)*i/n,thick,thick)
 }
 const tint=(day:string,night:string)=>dark?night:day
 const sky=dark?['#000000','#070e1c','#111e35','#18294b','#263761','#454879','#715986','#a66c92','#e9988c','#ffc18b']:
 ['#f5f4e9','#e6ede8','#c5e6e2','#9ed8d7','#89cecf','#a2dad4','#c1e7d8','#e3eacb','#fbe7be','#ffdea9']
 const sea=dark?['#554f81','#32416c','#27365e','#17294e','#122038','#0b1629','#091124','#050a13','#000000']:
 ['#85c5c8','#8bcfd4','#96d4d2','#9ad9d4','#a5dbd6','#bce4d8','#d1e9de','#edf1e7','#f5f4e9']
 const haze=dark?['#2a3556','#564c78','#725883','#c47f91','#f7aa98']:['#e8f2de','#f6f3d6','#fff3d7','#fff2d4','#ffe0b9']
 const ink=tint('#183844','#070f22'),pine=tint('#245256','#111d36'),leaves=tint('#2b7369','#1e3450')
 const darkRock=tint('#215260','#131c38'),sunSide=tint('#89b5a0','#714f6f')
 const ivory=tint('#fff9d8','#ffe9ac'),gold=tint('#ffad52','#ffae61'),lit=tint('#fff9dc','#ffc874')
 const moon=tint('#ffac61','#ffedb9')
 const ry=76
 function band(cols:string[],from:number,to:number){
  for(let y=from;y<to;y++){
   const f=(y-from)*(cols.length-1)/(to-from),j=Math.floor(f)
   rect(cols[j],0,y,w)
   const k=f-j
   for(let x=0;x<w;x++)if(((x+y)%2===0?k>.3:k>.8)&&rnd()<(k+.1)*.67)rect(cols[j+1],x,y)
  }
 }
 band(sky,0,ry+1);band(sea,ry,h)
 function circle(c:string,x:number,y:number,r:number,cut=r){
  for(let a=-r;a<=cut;a++){const b=Math.round(Math.sqrt(r*r-a*a));rect(c,x-b,y+a,2*b+1)}
 }
 for(let i=0;i<92;i++){
  const x=roll(336),y=1+roll(49)
  if(!dark&&roll(4))continue
  const c=roll(7)===1?lit:tint('#ffffff',['#637899','#536691','#a7bbca'][roll(3)])
  rect(c,x,y)
  if(i%14===0){rect(c,x-1,y,3);rect(c,x,y-1,1,3);rect(ivory,x,y)}
 }
 // Do not paint the sky across the entire page. The sun, clouds and reflection
 // share a horizon and the wooded hill masks the eastern shore.
 const sx=163,sy=45
 circle(moon,sx,sy,15)
 if(dark){
  for(const [x,y,r] of [[-9,-5,3],[8,6,2],[-3,10,1],[-9,3,1],[6,-9,2]])circle('#ffdaa0',sx+x,sy+y,r)
 }else{
  rect('#ffca7c',sx-10,sy+9,21);rect('#ffc678',sx-13,sy+6,27)
 }
 function cloud(x:number,y:number,n:number,v:number){
  const pale=haze[v],s=haze[Math.max(0,v-1)]
  rect(pale,x,y,n);rect(pale,x-8,y+2,Math.round(n*.42));rect(s,x+3,y-1,n-6)
  for(let j=0;j<6;j++){
   const a=3+roll(n*.54),b=2+roll(5),offset=roll(4)
   rect(s,x+a,y-b+offset,Math.max(4,Math.min(n-a-4,roll(10)+4)),Math.max(1,b-offset))
  }
  rect(pale,x+n-3,y-2,10);rect(pale,x+n+10,y-2,3)
 }
 cloud(80,49,31,3);cloud(112,40,23,2);cloud(134,54,36,4);cloud(188,28,33,1);cloud(222,43,24,2);cloud(274,25,38,1);cloud(255,12,19,0)
 function ridge(pts:Pt[],base:number,c:string,s:string,hi:string,jitter=2){
  let prev=0
  for(let k=0;k<pts.length-1;k++){
   const [x1,y1]=pts[k],[x2,y2]=pts[k+1]
   for(let x=x1;x<x2;x++){
    const z=(x-x1)/(x2-x1)
    prev=Math.max(-jitter,Math.min(jitter,prev+roll(3)-1))
    const t=Math.round(y1+(y2-y1)*z+prev*.6)
    if(t<base)rect(c,x,t,1,base-t)
    if(y2<y1){
     const len=Math.min(base-t,1+Math.round((y1-y2)*.35*z)+roll(3))
     rect(s,x,t,1,len)
     if(roll(3)===0)rect(hi,x,t,1,roll(2)+1)
    }else if(!roll(5))rect(s,x,t,1,2)
   }
  }
 }
 ridge([[0,70],[83,64],[99,58],[105,59],[130,47],[143,58],[153,57],[169,63],[185,49],[193,51],[208,38],[222,47],[226,43],[242,56],[284,56],[302,45],[330,51],[352,39]],76,tint('#78b1b4','#6a557f'),tint('#a3cdbe','#a7708a'),tint('#ffedc5','#e99c99'))
 ridge([[0,70],[83,66],[109,56],[120,62],[125,60],[146,69],[175,66],[191,63],[208,50],[214,51],[232,40],[251,53],[263,55],[272,41],[316,49],[352,39]],76,tint('#468a98','#393f71'),tint('#61a7a9','#625585'),tint('#9acabb','#99729f'))
 ridge([[0,64],[72,54],[92,55],[108,64],[122,65],[143,74],[174,76],[205,63],[218,61],[245,46],[269,61],[328,27],[352,29]],76,tint('#316472','#233158'),tint('#428090','#374b76'),tint('#68b1ba','#496181'))
 // Low trees, broken coastline and the tiny lights of a distant village.
 for(let i=0;i<164;i++){
  const x=52+roll(189),y=Math.round(76-Math.abs(x-sx)*.09),n=roll(5)+1
  if(y<75){rect(pine,x,y-n,1,n+76-y);rect(pine,x-1,y-1,4,77-y)}
  if(x>183&&x<226&&!roll(4))rect(roll(2)?gold:ivory,x,y+1,roll(2)+1)
 }
 for(let y=76;y<108;y++){
  const dx=(y-76)*.45
  for(let n=0;n<13;n++){
   const x=roll(w),a=roll(12)+1,idx=Math.max(0,Math.min(7,Math.round((y-76)/4)+(roll(3)-1)))
   rect(sea[idx],x,y,a)
  }
  if(y<102){
   const c=y<82?lit:y<89?gold:tint('#ffcd80','#ad7280')
   for(let k=0;k<(101-y)/6;k++)rect(roll(3)?c:ivory,sx-dx+roll(dx*2+7)-5,y,1+roll(7))
  }
  if(y<87){for(let i=0;i<3;i++)rect(tint('#b7e2d6','#987296'),95+roll(145),y,roll(11))}
 }
 // Observatory perched on a stepped basalt headland.
 const outline:Pt[]=[[150,108],[180,99],[190,93],[207,92],[213,83],[227,80],[234,69],[242,67],[247,60],[264,60],[274,64],[297,61],[312,65],[352,57]]
 ridge(outline,h,ink,darkRock,sunSide)
 for(let j=0;j<34;j++){
  const x=224+roll(104),y=74+roll(32)
  line(darkRock,x,y,x-2-roll(7),y+6+roll(5),1+roll(4))
  if(!roll(3))line(sunSide,x,y,x-2,y+3)
 }
 function fir(x:number,y:number,size:number,c:string,shine?:string){
  rect(c,x,y-size,1,size)
  for(let b=3;b<size*.94;b++){
   const z=b/size,span=Math.ceil((.05+z*.17)*size*(.43+.55*(b%5)/4)),ty=y-size+b
   rect(c,x-span,ty,span*2+1)
   if(roll(3)===0)rect(c,x+span,ty+1,roll(3))
   if(roll(3)===0)rect(c,x-span-1,ty+1,2)
   if(shine&&!roll(3))rect(shine,x-span,ty,1+roll(2))
  }
 }
 for(let i=0;i<49;i++){
  const x=212+roll(139)
  fir(x,x<231?84:x<250?70:66,7+roll(21),pine,leaves)
 }
 for(let i=0;i<15;i++)fir(217+roll(64),82,8+roll(16),ink,pine)
 const deep=tint('#275164','#1b2846'),side=tint('#49969a','#405476'),face=tint('#f9edc3','#a6a5ab'),bright=tint('#ffffed','#ffe6bf'),rim=tint('#eba15b','#d38964')
 rect(ink,250,55,44,11);rect(ink,258,40,33,24)
 rect(side,260,41,29,21);rect(face,260,42,11,17)
 rect(rim,260,43,3,16);rect(deep,281,43,8,19)
 circle(ink,274,41,17,1)
 circle(side,274,41,15,1)
 circle(face,272,41,13,0)
 for(let i=-13;i<=0;i++){
  const a=Math.round(Math.sqrt(169-i*i))
  rect(bright,272-a,41+i,Math.min(4,a+1))
  rect(rim,272-a-1,41+i)
 }
 // Recessed slot and telescope.
 line(ink,261,35,271,26,3);line(deep,266,36,274,29,3)
 line(ink,249,20,265,33,6);line(side,249,20,266,33,4);line(bright,249,20,266,33)
 line(ink,247,24,253,17,3);line(rim,247,23,252,17,2)
 rect(ink,256,41,37,3);rect(rim,257,41,17);rect(side,275,41,17)
 for(let i=0;i<5;i++){
  rect(ink,261+i*6,47,4,7)
  rect(i===4?rim:lit,262+i*6,48,2,4)
  rect(ink,261+i*6,49,4)
 }
 rect(ink,254,57,40,2);rect(side,254,57,18)
 rect(deep,241,54,15,10);rect(ink,239,53,18,3);rect(rim,240,53,16)
 rect(lit,244,58,8,3);rect(ink,247,58,1,4);rect(ink,241,51,1,3)
 rect(deep,294,51,15,12);rect(ink,293,49,17,3);rect(gold,298,55,2,3);rect(gold,303,55,2,3)
 rect(ink,302,32,1,18);rect(ink,299,39,7);rect('#ef7d60',302,32,2,2)
 for(let i=0;i<40;i++){
  const x=234+roll(92),y=64+roll(7)
  rect(ink,x,y,roll(9)+1,2)
  if(i%3===0)rect(sunSide,x,y,roll(5)+1)
 }
 // Bridge the trunks of the west island to a stepped waterline.
 for(let x=54;x<=111;x++){
  const base=82+Math.round(Math.cos(x*.41)*.8)-Math.max(0,Math.floor((x-98)*.72))
  if(base>75)rect(ink,x,75,1,base-75)
  if(x<100)rect(leaves,x,base,1,1)
 }
 rect(ink,71,81,28,3);rect(ink,82,84,14,2);rect(darkRock,88,86,10);rect(darkRock,98,83,6)
 for(const v of [[228,82,24],[318,75,40],[311,78,26],[254,85,19],[300,87,28],[330,80,54],[346,86,68],[211,95,24],[193,99,14],[256,107,38],[278,115,45],[324,121,55],[78,83,20],[89,83,21],[101,81,15],[94,85,12]])fir(v[0],v[1],v[2],ink,leaves)
 // Ordered transparency around the vignette leaves the outer screen pure paper.
 const mask=ctx.getImageData(0,0,w,h)
 const dither=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const raw=Math.max(0,Math.min(1,(x-3-8*Math.sin(y*.08))/106,(w-x)/24,(h-y)/9,y/7))
  const opacity=raw*raw*(3-2*raw)
  mask.data[(y*w+x)*4+3]=Math.min(255,Math.max(0,Math.round((opacity*.81+(opacity*16>dither[y%4*4+x%4] ? .19 : 0))*255)))
 }
 ctx.putImageData(mask,0,0)
}
