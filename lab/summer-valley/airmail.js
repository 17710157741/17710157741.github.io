// The post office shares the painting's palette. A ticket is only stamped
// when the envelope has landed, independently of the sightseeing album.
const airPost=(()=>{
 const $=find,office=$('office'),controls=$('controls')
 const letters=[
  {id:'lavender',name:'薰衣草庄园',head:'一只迟到的蜜蜂',to:'给南坡的养蜂人',body:'有只蜜蜂搭着我的面粉车到了风车下。把这枝花捎给你吧，它一路都停在花上。',from:'磨坊的阿禾',reply:'它认得回家的路。你瞧，紫色花垄上最忙的那一只就是它。',wind:'微风',width:.32,duration:3.8,point:[-224,75,-302],target:[-241,60,-343],sun:'#ffe2a1',sky:'#edbc85',hill:'#9584af',ink:'#65497b'},
  {id:'cable',name:'雪岭缆车站',head:'第一班缆车',to:'给山顶站的爸爸',body:'我数过啦，红车厢从杉树林里钻出来，要过四根柱子才到家。明早留个靠窗的位置给我。',from:'山脚的小满',reply:'靠窗的座位留好了。太阳一照到屋顶，我就把第一班车开下山。',wind:'山风',width:.24,duration:3.1,point:[-199,275,586],target:[-245,264,636],sun:'#fff1be',sky:'#8fc4cf',hill:'#498696',ink:'#215567'},
  {id:'observatory',name:'星岭天文台',head:'灯塔以东的星星',to:'给天文台的姐姐',body:'昨晚有颗星星在灯塔上闪了三下。我也把灯转了三圈。它会知道我在打招呼吗？',from:'湖心岛的守灯人',reply:'我在望远镜旁也看见了你的灯。今晚我们一起，等那颗星星先眨眼。',wind:'阵风',width:.18,duration:2.8,point:[506,125,-270],target:[582,109,-312],sun:'#ffda86',sky:'#32496b',hill:'#456479',ink:'#102e45'}
 ]
 const palette=[
  ['麦穗白','#fff9df','#efb779','#f14c28','#a83c25'],
  ['薰衣草','#fff6eb','#c4a8f4','#9658ce','#613f95'],
  ['赤霞雪','#fff5d6','#f9a159','#cf2925','#7c1828'],
  ['星河蓝','#d5faff','#528bb6','#163f75','#ffb33e']
 ]
 const key='summer-valley.airmail.v1'
 let marks=[0,0,0],skin=0,selected=0,trail=0
 const unlocked=(i,tail=false)=>Number.isInteger(i)&&i>=(tail?-1:0)&&i<=(tail?10:11)&&(i<=0||i>3||marks[i-1]>=(tail?2:1))
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data&&Array.isArray(data.marks)){
   marks=marks.map((_,i)=>[1,2].includes(data.marks[i])?data.marks[i]:0)
   if(unlocked(data.skin))skin=data.skin
   // Earlier versions coupled a gold postmark to its paper colour.
   trail=unlocked(data.trail,true)?data.trail:skin>0&&skin<4&&marks[skin-1]===2?skin:0
  }
 }catch{}
 function count(){return marks.filter(Boolean).length}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({marks,skin,trail}))}catch{}
  $('postOffice').querySelector('i').hidden=count()===3
 }
 function stampArt(i){
  const l=letters[i]
  const detail=[
   '<path fill="#eee2ff" d="M5 69L32 44 14 69zm24 0 7-25 2 25zm28 0L42 44 66 66v3z"/><path fill="#fff5d6" d="M24 33h16v13H24z"/><path fill="#8f4844" d="M20 34l11-10 14 10zM28 37h5v9h-5z"/><path fill="#2c5d4a" d="M15 45l5-25 4 25zm30 0 4-28 4 28z"/>',
   '<path fill="#fff5da" d="M5 33L17 21 29 36 48 15 67 35 48 25 44 34 39 29 28 41 16 28z"/><path stroke="#203c45" stroke-width="2" d="M4 28L67 10M32 20v12"/><rect x="19" y="30" width="27" height="22" rx="6" fill="#c73a24"/><path fill="#ffefc1" d="M22 34h9v9h-9zm12 0h9v9h-9z"/>',
   '<path fill="#ffdc8c" d="M23 15l2 5 5 2-5 2-2 5-2-5-5-2 5-2zm28 13 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM14 37h2v2h-2zM32 25h2v2h-2z"/><path fill="#fff3cd" d="M20 50h32v18H20z"/><path fill="#67b6af" d="M17 51a19 19 0 0138 0z"/><path fill="#f3b257" d="M31 38L45 22l6 5-14 16zm-14 13h38v3H17z"/><path fill="#17384b" d="M25 57h4v8h-4zm9 0h4v8h-4zm9 0h4v8h-4z"/>'
  ][i]
  return '<svg class="etch" viewBox="0 0 72 88" aria-hidden="true"><rect x="2" y="2" width="68" height="84" fill="#fffae9" stroke="#fff9e9" stroke-width="4" stroke-dasharray="4 3"/><path fill="'+l.sky+'" d="M6 6h60v70H6z"/><circle cx="49" cy="21" r="10" fill="'+l.sun+'"/><path fill="'+l.hill+'" d="M6 36L17 21 28 35 48 15 66 34V72H6z"/><path fill="'+l.ink+'" d="M6 40Q22 52 38 44T66 37V72H6z"/>'+detail+'<path fill="'+l.ink+'" d="M6 68h60v14H6z"/><text x="36" y="78" fill="#fff1d2" font-size="8" text-anchor="middle" font-family="Georgia" letter-spacing="1.1">PR　0'+(i+1)+'</text></svg>'
 }
 function repaint(){
  const attr=plane.children[0].geometry.getAttribute('color')
  if(!attr.userDataOriginal)attr.userDataOriginal=attr.array.slice()
  applyPaper(plane.children[0],skin)
  if(!skin)attr.array.set(attr.userDataOriginal)
  else if(skin>=4){
   for(let j=0;j<attr.count;j++){
    const face=Math.floor(j/3)%6
    const k=[1,.94,1,.43,.83,1.3][face]*(j<18?1:.87)*[1,.98,.92][j%3]
    attr.setXYZ(j,k,k,k)
   }
  }
  else{
   const colors=palette[skin],tint=new T.Color()
   for(let j=0;j<attr.count;j++){
    const face=Math.floor(j/3)%6
    tint.set(colors[[1,2,3,4,2,4][face]]).multiplyScalar((j<18?1:.9)*[1,.98,.85][j%3])
    attr.setXYZ(j,tint.r,tint.g,tint.b)
   }
  }
  attr.needsUpdate=true
  $('postOffice').querySelector('i').hidden=count()===3
 }
 function hangar(){
  $('liveries').innerHTML=palette.map(([title,a,b,c,d],j)=>{
   const locked=j&&!marks[j-1]
   const label=title+(locked?' · 送达'+letters[j-1].name+'解锁':'')
   return '<button aria-label="'+label+'" title="'+label+'" data-skin="'+j+'" aria-pressed="'+(skin===j)+'" '+(locked?'disabled':'')+'><svg viewBox="0 0 48 36"><path d="M2 28L24 2 46 28 27 24 24 34 21 24Z" fill="'+a+'" stroke="'+d+'" stroke-width=".8"/><path d="M2 28L24 2 21 24Z" fill="'+b+'"/><path d="M24 2L27 24 24 34 21 24Z" fill="'+d+'"/><path d="M2 28L11 17 10 26zm44 0L37 17 38 26z" fill="'+c+'"/></svg></button>'
  }).join('')
  $('paintName').textContent=skin>=4?paperNames[skin]:palette[skin][0]
  $('paintHint').textContent=marks.every(n=>n===2)?'三枚金邮戳已集齐 · 可在外观里搭配拖尾':'送达解锁配色，投中金色区再获专属拖尾。'
 }
 function display(i){
  selected=i
  const l=letters[i]
  $('deliveryCount').textContent='已送 '+count()+' / 3'
  $('inbox').innerHTML=letters.map((s,j)=>'<button data-mail="'+j+'" aria-pressed="'+(i===j)+'">'+stampArt(j)+'<div><em>AIR　0'+(j+1)+'</em><b>'+s.name+'</b><small>'+(marks[j]===2?'✦ 金邮戳':marks[j]?'已送达':s.wind+' · 待投递')+'</small></div></button>').join('')
  $('letterHead').textContent=l.head
  $('mailPhoto').src='view-'+l.id+'.webp'
  $('dear').textContent=l.to
  $('letterBody').textContent=l.body
  $('signOff').textContent='—— '+l.from
  $('mailInfo').textContent=l.wind+'　约 '+Math.round(Math.hypot(x-l.point[0],z-l.point[2]))+' m'
  $('accept').textContent=mailFlight.index===i?'重新领航':marks[i]?'再送一次':'领信出发'
  hangar()
 }
 function open(i){
  if(phase!=='play'||drawer.open||office.open||mailFlight.busy)return
  const next=marks.indexOf(0)
  display(i??(mailFlight.index>=0?mailFlight.index:next>=0?next:selected))
  office.showModal();office.scrollTop=0;keys={};release();boosting=false
 }
 function close(){
  office.close();last=performance.now();keys={};release();boosting=false;$('postOffice').blur()
 }
 function delivered(i,gold){
  const l=letters[i],old=marks[i]
  marks[i]=Math.max(old,gold?2:1)
  skin=i+1
  if(marks[i]===2)trail=i+1
  save();repaint()
  $('replySeal').innerHTML=stampArt(i)
  $('replyHead').textContent=l.name+'的回信'
  $('replyNote').textContent=l.reply
  $('deliveryMark').textContent=(gold?'✦ 金邮戳':'已送达')+'　'+palette[skin][0]+(marks[i]===2?' · 拖尾已启用':' · 配色已换上')
  $('nextLetter').textContent=count()===3?'返回邮局':'下一封信'
  $('receipt').hidden=false
  controls.classList.add('openLetter')
 }
 $('nextLetter').onclick=()=>{mailFlight.end();open()}
 $('carryOn').onclick=()=>mailFlight.end()
 $('liveries').onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  skin=+button.dataset.skin;repaint();save();hangar()
 }
 $('inbox').onclick=e=>{const b=e.target.closest('button');if(b){display(+b.dataset.mail);$('inbox').children[selected].focus({preventScroll:true})}}
 $('postOffice').onclick=()=>open()
 $('closeOffice').onclick=close
 office.oncancel=e=>{e.preventDefault();close()}
 office.onclick=e=>{if(e.target===office)close()}
 $('accept').onclick=()=>{close();mailFlight.start(selected)}
 function equip(i,tail){
  if(!unlocked(i,tail))return
  if(tail)trail=i
  else{skin=i;repaint()}
  save()
 }
 return {letters,palette,repaint,delivered,open,close,equip,unlocked,get opened(){return office.open},get trail(){return trail},get skin(){return skin}}
})()

