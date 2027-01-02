// Flat sheets use the same coordinates on the folding table and in flight.
const paperNames=[...airPost.palette.map(a=>a[0]),'樱吹雪','白浪','星月','丹枫','墨竹','青瓷','小蜜蜂','锦鲤']
const wingArt=new Map()
function paintSheet(i){
 if(wingArt.has(i))return wingArt.get(i)
 const c=document.createElement('canvas')
 c.width=c.height=512
 const p=c.getContext('2d')
 p.scale(2,2)
 const tau=Math.PI*2
 function oval(x,y,w,h,a,color){
  p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,a,0,tau);p.fill()
 }
 function polygon(color,...v){
  p.fillStyle=color;p.beginPath()
  for(let n=0;n<v.length;n+=2)p.lineTo(v[n],v[n+1])
  p.closePath();p.fill()
 }
 function path(color,w,...v){
  p.lineWidth=w;p.strokeStyle=color;p.beginPath()
  for(let n=0;n<v.length;n+=2)p.lineTo(v[n],v[n+1])
  p.stroke()
 }
 function ground(a,b){
  const g=p.createLinearGradient(0,0,50,256)
  g.addColorStop(0,a);g.addColorStop(1,b);p.fillStyle=g;p.fillRect(0,0,256,256)
 }
 function star(x,y,r,color,points=4){
  const v=[]
  for(let j=0;j<points*2;j++){
   const a=tau*j/(points*2),d=j%2?r*.34:r
   v.push(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }
  polygon(color,...v)
 }
 function twig(){
  path('#713548',5,0,237,50,209,71,172,78,111)
  path('#553245',3,53,208,84,183,117,185)
 }
 function petals(x,y,r,col){
  for(let j=0;j<5;j++){
   const a=tau*j/5
   oval(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.58,r*.4,a,col)
  }
  oval(x,y,r*.2,r*.2,0,'#ffb62e')
 }
 if(i<4){
  const [,a,b,d]=airPost.palette[i]
  ground(a,a)
  polygon(b,0,256,27,201,128,222,230,201,256,256)
  polygon(d,0,256,27,201,37,248)
  polygon(d,256,256,230,201,219,248)
 }else if(i===4){
  ground('#fff5b0','#ff557c')
  for(let s=0;s<2;s++){
   p.save()
   if(s){p.translate(256,0);p.scale(-1,1)}
   twig();petals(58,203,25,'#fffbef');petals(93,182,21,'#ffd3e4');petals(69,145,14,'#de2a61')
   petals(99,99,19,'#fffada');petals(26,229,10,'#ffbeda');p.restore()
  }
 }else if(i===5){
  ground('#71fff7','#174b9a')
  const r=50
  for(let j=0;j<256/r*2+3;j++){
   for(let x=j%2?0:r;x<256+r;x+=2*r){
    const y=j*r*.52
    for(let k=0;k<8;k++){
     const ink=['#ecffd8','#00a4c7','#bbfff4','#1473b7','#0a559a','#158eb7','#1abdca','#104381']
     p.fillStyle=ink[k]
     p.beginPath();p.arc(x,y,r*(1-k/8),Math.PI,tau);p.fill()
    }
   }
  }
  polygon('#ff7040',0,251,48,229,128,232,208,229,256,251,256,260,0,260)
 }else if(i===6){
  ground('#15324c','#34268a')
  for(let j=0;j<73;j++)star((j*79)%256,(j*49+16)%256,1+(j%4),'#d0fff2')
  oval(82,159,38,38,0,'#ffdc69');oval(98,145,32,34,0,'#273075')
  for(const [x,y,r] of [[43,220,15],[158,108,14],[180,165,33],[215,226,16],[152,211,12]])star(x,y,r,'#fff4a8')
 }else if(i===7){
  ground('#ffec6e','#db3f26')
  for(const [x,y,r,a] of [[69,187,49,1.1],[167,121,26,-.46],[192,198,45,2.1],[101,116,22,-.41],[35,229,22,.58]]){
   p.save();p.translate(x,y);p.rotate(a);p.scale(r,r)
   polygon('#9e1234',0,-1,.19,-.37,.52,-.65,.42,-.01,.98,-.19,.67,.39,.17,.51,.08,.91,-.02,.52,-.63,.43,-1,-.12,-.41,-.09,-.46,-.69,-.19,-.36)
   path('#fda63d',.051,0,-.7,.04,.47);p.restore()
  }
 }else if(i===8){
  ground('#a8e8d1','#ffeac0')
  oval(177,154,33,33,0,'#ed5a44')
  for(let j=0;j<4;j++){
   const x=j*45+35
   path('#214f48',j===3?4:6,x+11,268,x-27,188,x+22,85)
   for(let k=0;k<4;k++){
    const a=1+k*.94
    oval(x-18+17*Math.cos(a),186+23*Math.sin(a),40,7,a,k%2?'#24685c':'#183e3c')
   }
  }
 }else if(i===9){
  ground('#b8eeed','#fffdee')
  for(let s=0;s<2;s++){
   p.save()
   if(s){p.translate(256,0);p.scale(-1,1)}
   path('#154c89',12,0,242,110,23)
   path('#154c89',5,0,240,114,221)
   path('#154c89',10,0,251,114,232)
   petals(77,186,37,'#194e94')
   petals(77,186,20,'#5cafca')
   petals(77,186,11,'#ebffff')
   for(const [x,y,a] of [[48,211,-.47],[108,140,-1.23],[95,119,-1.55],[106,208,.72],[118,64,-1.21]])
    oval(x,y,21,6,a,'#12548a')
   p.restore()
  }
 }else if(i===10){
  ground('#ffe185','#ffa824')
  for(let y=42;y<251;y+=58)polygon('#362741',0,y,128,y+23,256,y,256,y+24,128,y+47,0,y+24)
  for(const s of [-1,1])petals(128+s*61,188,28,'#fffcea')
 }else{
  ground('#f9ffdf','#ffefd2')
  for(const [x,y,r] of [[103,81,26],[63,179,35],[201,199,26],[118,202,18],[170,164,29],[34,234,16],[215,230,17],[149,86,17]]){
   oval(x,y,r,r*.79,x,'#fb432b')
   oval(x+r*.36,y-r*.6,r*.47,r*.34,y,'#2d3144')
  }
 }
 wingArt.set(i,c)
 return c
}
function applyPaper(mesh,skin){
 const mat=mesh.material,old=mat.map
 if(skin<4&&!old||old&&old.userData.sheet===skin)return
 const tex=skin>=4?new T.CanvasTexture(paintSheet(skin)):null
 if(tex){tex.userData.sheet=skin;tex.colorSpace=T.SRGBColorSpace}
 mat.map=tex
 if(!!tex!==!!old)mat.needsUpdate=true
 if(old)old.dispose()
}
const trailInks=[
 ['清风','#fffae9','#c9e8ff'],['紫藤','#efcdff','#b975ff'],['朝霞','#fff5a1','#ff704f'],['星河','#90faff','#ffdf68'],
 ['彩虹','#fb6258','#ffc345','#fff792','#62ebba','#6599ff','#ba83ff'],['落樱','#ffe5e9','#ff6b95'],['流火','#fff7a4','#ff5122'],
 ['霜晶','#e7ffff','#72beff'],['星芒','#fffdd1','#ffbd27'],['极光','#7dffdb','#d383ff'],['水墨','#fdf8dd','#133e42']
]
const hangar=(()=>{
 const $=find,panel=document.createElement('dialog')
 panel.id='foldingDesk';panel.setAttribute('aria-labelledby','foldingHeading')
 panel.innerHTML=`
 <section id="paperDesk">
 <header><div><small>PAINTED REALM　 /　 ATELIER</small><h2 id="foldingHeading">纸飞机工坊</h2></div>
 <button id="leaveDesk" aria-label="关闭工坊"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button></header>
 <figure id="paperView"><div id="foldName"></div><div id="foldPreview"></div></figure>
 <nav id="foldPages"><button id="foldSkins">机身</button><button id="foldTails">拖尾</button><small id="foldCount"></small></nav>
 <div id="foldChoices"></div>
 <footer><span id="foldHint" aria-live="polite"></span><button id="foldMail" hidden>去送信</button><button id="foldFly">继续飞行</button></footer>
 </section>`
 document.body.append(panel)
 let tail=false,letter=0
 function clear(){keys={};release();boosting=false}
 function close(){
  if(!panel.open)return
  panel.close();clear();last=performance.now()
  $('wardrobe')?.blur()
 }
 function open(){
  if(panel.open||phase!=='play'||airPost.opened||studio.active||mailFlight.busy||drawer.open||almanac.open)return
  clear();show(tail);panel.showModal();panel.scrollTop=0
 }
 const name=(i,t)=>t?(i<0?'无拖尾':trailInks[i][0]):paperNames[i]
 function glider(i){
  const c=document.createElement('canvas'),p=c.getContext('2d')
  c.width=c.height=512;p.scale(2,2)
  p.beginPath();p.moveTo(128,0);p.lineTo(256,256);p.lineTo(141,226);p.lineTo(128,256);p.lineTo(115,226);p.lineTo(0,256);p.closePath()
  p.clip();p.drawImage(paintSheet(i),0,0,256,256)
  function fold(color,...v){
   p.fillStyle=color;p.beginPath()
   for(let j=0;j<v.length;j+=2)p.lineTo(v[j],v[j+1])
   p.fill()
  }
  fold('#1a172928',128,0,141,226,256,256)
  fold('#442035ae',128,0,141,226,128,256)
  fold('#7a3a389a',128,0,115,226,128,256)
  fold('#fffbe566',128,0,115,226,106,223)
  fold('#fffbe55b',128,0,256,256,232,248)
  return c
 }
 function vapourArt(i){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 190 96');svg.setAttribute('aria-hidden','true')
  if(i<0){svg.innerHTML='<circle cx="95" cy="48" r="30" stroke-width="5"/><path d="m74 69 42-42" stroke-width="5"/>';return svg}
  const colors=trailInks[i].slice(1),lines=i===4?6:2
  for(let j=0;j<lines;j++){
   const offset=(j-(lines-1)/2)*(lines===2?16:6)
   const d='M1 '+(45+offset)+' Q46 '+(93+offset)+' 86 '+(45+offset)+' T189 '+(48+offset)
   const hue=colors[j%colors.length]
   svg.innerHTML+='<path d="'+d+'" stroke="'+hue+'" stroke-width="'+(i===4?7:i===10?16:10)+'" opacity=".92"/>'
   svg.innerHTML+='<path class="thread" d="'+d+'" stroke="#fffbea" stroke-width="2.6" stroke-dasharray="17 36"/>'
   if(i>0&&i!==4)for(let k=0;k<4;k++){
    const x=26+43*k,y=45+24*Math.sin(x/30)+offset*2
    svg.innerHTML+=i===5?'<ellipse fill="'+hue+'" stroke="none" cx="'+x+'" cy="'+y+'" rx="4" ry="8" transform="rotate(-36 '+x+' '+y+')"/>':'<path d="M'+x+' '+y+'l3 7 6 2-6 2-3 7-2-7-6-2 6-2Z" fill="'+hue+'" stroke="none"/>'
   }
  }
  return svg
 }
 function choose(i){
  if(!airPost.unlocked(i,tail)){
   letter=i-1
   $('foldHint').textContent=airPost.letters[letter].name+(tail?' · 获得金邮戳解锁':' · 送达信件解锁')
   $('foldMail').hidden=false
   return
  }
  airPost.equip(i,tail);preview()
 }
 function preview(){
  const {skin,trail}=airPost
  $('foldMail').hidden=true
  $('foldName').innerHTML='<b>'+name(skin,false)+'</b><small>'+name(trail,true)+(trail>0?'拖尾':'')+'</small>'
  const el=$('foldPreview')
  el.replaceChildren()
  if(trail>=0)el.append(vapourArt(trail))
  el.append(glider(skin))
  for(const b of $('foldChoices').children)b.setAttribute('aria-pressed',+b.dataset.item===(tail?trail:skin))
  $('foldHint').textContent=trail===0?'转弯或加速时，清风会掠过翼尖。':'已搭配 · '+name(skin,false)+'　/　'+name(trail,true)
 }
 function show(t){
  tail=t
  $('foldSkins').setAttribute('aria-pressed',!t);$('foldTails').setAttribute('aria-pressed',t)
  const grid=$('foldChoices');grid.replaceChildren()
  const items=t?[0,4,5,6,7,8,9,10,-1,1,2,3]:[0,4,5,6,7,8,9,10,11,1,2,3]
  $('foldCount').textContent='已解锁　'+items.filter(i=>airPost.unlocked(i,t)).length+' / '+items.length
  for(const i of items){
   const b=document.createElement('button'),locked=!airPost.unlocked(i,t),label=name(i,t)
   b.dataset.item=i
   b.innerHTML='<div></div><b>'+label+'</b>'
   b.firstChild.append(t?vapourArt(i):glider(i))
   b.setAttribute('aria-label',label+(locked?' · 查看解锁方法':''))
   if(locked){
    b.className='sealed'
    b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>')
   }
   b.onclick=()=>choose(i)
   grid.append(b)
  }
  preview()
 }
 $('foldSkins').onclick=()=>show(false);$('foldTails').onclick=()=>show(true)
 $('foldMail').onclick=()=>{close();airPost.open(letter)}
 $('foldFly').onclick=$('leaveDesk').onclick=close
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onclick=e=>{if(e.target===panel)close()}
 return {open,close,get opened(){return panel.open}}
})()
