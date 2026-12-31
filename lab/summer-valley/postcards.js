const valleyStops=[
 {id:'bridge',name:'木桥花径',note:'木板上的树影晃了晃，夏天从桥的那一头开始。',point:[0,3,26],radius:7,height:11},
 {id:'mill',name:'风车花丘',note:'风从金黄的花田跑过，白风帆慢慢转了一圈。',point:[-22,8.5,56],radius:17,height:21},
 {id:'balloon',name:'彩云气球节',note:'从吊篮旁往下看，那条溪水细得像一根蓝线。',point:[55,48,142],radius:30,height:29},
 {id:'rail',name:'云上列车',note:'一缕白烟越过石拱，红色车厢从山腰慢慢驶过。',point:[154,54,273],radius:32,height:37},
 {id:'ridge',name:'雪山垭口',note:'绕过最后一道蓝色雪脊，冰湖忽然在眼前亮了起来。',point:[0,376,775],radius:92,height:94},
 {id:'beacon',name:'湖心灯塔',note:'落在湖上的光，给每只远行的纸飞机指了路。',point:[-62,34,1154],radius:48,height:49}
]
const postKey='summer-valley.postmarks.v1'
const find=q=>document.getElementById(q)
const postBook=find('postBook'),drawer=find('drawer'),stamp=find('stamp'),bookTitle=find('bookTitle')
let earned={},guide=null,guideClock=0,latestStop=null,stampTime=0,activeStop=null,approach=null
try{earned=JSON.parse(localStorage.getItem(postKey))||{}}catch{}
const countCards=()=>valleyStops.filter(s=>earned[s.id]).length
function updateCount(){find('countCards').textContent=countCards()+' / 6'}
function clearGuide(){guide=null;approach=null;find('follow').hidden=true}
function flyTowards(s){
 mailFlight.end()
 guide=s;guideClock=0
 approach=s.id==='rail'?[149,52,232]:null
 if(s.id==='bridge'&&!unlocked&&(abs(x)>2||z>=19||z<5))approach=[0,5,-12]
 closeDrawer()
 controls.classList.remove('clean')
 find('follow').hidden=false
 tip.hidden=true
}
function closeDrawer(){
 if(!drawer.open)return
 drawer.close();keys={};release();boosting=false
 last=performance.now();postBook.blur()
}
function earnCard(s){
 if(earned[s.id])return
 latestStop=s
 earned[s.id]=Date.now()
 try{localStorage.setItem(postKey,JSON.stringify(earned))}catch{}
 updateCount()
 const all=countCards()===6
 stamp.innerHTML='<img alt="" src="view-'+s.id+'.webp"><div><small>'+(all?'收集完成 · 6 / 6':'收到明信片 · '+countCards()+' / 6')+'</small><strong>'+s.name+'</strong></div>'
 stampTime=all?4.7:3.1;stamp.hidden=false
 stamp.style.opacity=1
 if(s.id!=='bridge')chime()
}
function visit(dt){
 if(phase!=='play')return
 stampTime-=dt
 if(stampTime<=0)stamp.hidden=true
 else if(stampTime<.5)stamp.style.opacity=ease(stampTime*2)
 for(const s of valleyStops){
  const [a,b,c]=s.point
  const gap=Math.hypot(x-a,z-c),near=gap<s.radius&&abs(y-b)<s.height
  const arrived=s.id==='bridge'?unlocked:near
  if(arrived)earnCard(s)
  if(guide===s){
   guideClock+=dt
   const distance=Math.hypot(gap,y-b)
   find('guideLabel').textContent=s.name+'　'+Math.round(distance)+' m'
   const reached=s.id==='rail'?gap<6&&abs(y-b)<11:near
   if((!approach&&reached&&(s.id!=='bridge'||unlocked))||guideClock>92)clearGuide()
  }
 }
}
function guidedMotion(dt){
 if(guide.id==='bridge'&&!unlocked&&z>=19)approach=[0,5,-12]
 if(approach&&Math.hypot(x-approach[0],z-approach[2])<8&&abs(y-approach[1])<10)approach=null
 const [a,b,c]=!unlocked&&abs(x)<2&&z>=10&&z<19?[0,2,25]:(approach||guide.point)
 const dx=a-x,dz=c-z,range=Math.hypot(dx,dz)
 const delta=Math.atan2(dx,dz)-yaw
 const turn=Math.atan2(sin(delta),cos(delta))
 const dy=b-y,tilt=clamp(Math.atan2(dy,max(range,3)),1.02)
 const fast=boosting||keys.shift
 const speed=min(fast?72:56,max(7,range*(fast?.65:.37)))
 const travel=max(1.6,speed*max(.08,cos(turn)))*dt
 const bank=clamp(turn,.65)
 roll+=(bank-roll)*(1-Math.exp(-5*dt))
 pitch+=(tilt-pitch)*(1-Math.exp(-3.1*dt))
 yaw+=clamp(turn*2.35,1.52)*dt
 x+=sin(yaw)*cos(tilt)*travel
 z+=cos(yaw)*cos(tilt)*travel
 y+=clamp(dy*1.6,Math.max(8,Math.abs(sin(tilt))*speed,Math.abs(dy)*.38))*dt
}
function refreshBook(){
 activeStop=null
 const n=countCards()
 bookTitle.textContent='夏山明信片'
 find('pages').innerHTML=valleyStops.map((s,i)=>
  '<button class="print '+(earned[s.id]?'visited':'')+'" data-index="'+i+'"><img alt="" src="view-'+s.id+'.webp">'+
  '<div><b>'+s.name+'</b><small>'+(earned[s.id]?'已抵达':'去探索')+'</small></div></button>').join('')
 find('footnote').textContent=n===6?'六处风景，装订成册。':'飞近地标收集明信片。选一张，查看航线。'
 find('overview').hidden=false;find('focusCard').hidden=true
 find('albumProgress').textContent=n+' / 6'
 find('cancelFlight').hidden=!guide
}
function viewCard(s){
 activeStop=s
 find('overview').hidden=true;find('focusCard').hidden=false
 bookTitle.textContent=s.name
 find('cardPicture').src='view-'+s.id+'.webp'
 find('cardNote').textContent=s.note
 find('download').hidden=!earned[s.id]
 find('toStop').textContent=earned[s.id]?'再飞一次':'带我飞过去'
 find('stampDate').textContent=earned[s.id]?dateOf(s):'尚未抵达'
}
function openBook(){
 if(phase!=='play'||drawer.open||airPost.opened||mailFlight.busy)return
 refreshBook();drawer.showModal()
 keys={};release();boosting=false
}
function dateOf(s){return new Date(earned[s.id]).toLocaleDateString('sv-SE').replaceAll('-','.')}
async function saveCard(){
 const s=activeStop
 if(!s||!earned[s.id])return
 const photo=find('cardPicture')
 await photo.decode()
 const page=document.createElement('canvas'),p=page.getContext('2d')
 page.width=1440;page.height=1024
 p.fillStyle='#fff9e8';p.fillRect(0,0,1440,1024)
 p.drawImage(photo,40,40,1360,765)
 p.fillStyle='#19454a';p.font='bold 54px "Microsoft YaHei",sans-serif';p.fillText(s.name,62,899)
 p.font='30px "Microsoft YaHei",sans-serif';p.fillText(s.note,63,964)
 p.translate(1276,897);p.rotate(-.16);p.strokeStyle=p.fillStyle='#b95231'
 p.lineWidth=3;p.beginPath();p.arc(0,0,94,0,2*Math.PI);p.stroke()
 p.lineWidth=1;p.beginPath();p.arc(0,0,87,0,2*Math.PI);p.stroke()
 p.textAlign='center';p.font='bold 22px serif';p.fillText('飞 入 夏 山',0,-32)
 p.font='bold 23px monospace';p.fillText(dateOf(s),0,7)
 p.font='15px Georgia';p.fillText('SUMMER VALLEY',0,42)
 const a=document.createElement('a');a.download='飞入夏山 · '+s.name+'.png';a.href=page.toDataURL();a.click()
}
postBook.onclick=openBook
find('closeBook').onclick=closeDrawer
find('backBook').onclick=refreshBook
find('cancelFlight').onclick=()=>{clearGuide();closeDrawer()}
find('stopGuide').onclick=clearGuide
find('pages').onclick=e=>{const target=e.target.closest('button');if(target)viewCard(valleyStops[+target.dataset.index])}
find('toStop').onclick=()=>flyTowards(activeStop)
find('download').onclick=saveCard
stamp.onclick=()=>{if(latestStop){openBook();viewCard(latestStop)}}
drawer.oncancel=e=>{e.preventDefault();if(activeStop)refreshBook();else closeDrawer()}
drawer.onclick=e=>{if(e.target===drawer)closeDrawer()}
updateCount()

