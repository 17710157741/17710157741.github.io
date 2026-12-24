const $=id=>document.getElementById(id)
const canvas=$('scene'),c=canvas.getContext('2d')
const palm=new Image()
palm.src='palm.webp'
let H,mode='home',id=0,now=0,last=0,archive=[],current,spin=0,drag,acquired=0,record=false,persist=true,fromBook=false,tab='top',returnTo='home'
const key='gem-run.archive.v1'
try{
 const data=JSON.parse(localStorage.getItem(key)||'[]')
 if(Array.isArray(data))archive=data.filter(a=>Number.isInteger(a.id)&&stones[a.id]&&a.q?.length===3&&a.q.every(Number.isFinite)&&Number.isFinite(a.ct)&&Number.isFinite(a.seed))
}catch{persist=false}
function resize(){
 let rect=canvas.getBoundingClientRect()
 H=400*rect.height/rect.width
 let scale=min(3,rect.width*devicePixelRatio/400)
 canvas.width=400*scale;canvas.height=H*scale;c.setTransform(scale,0,0,scale,0,0)
}
new ResizeObserver(resize).observe(canvas)
resize()
function show(page){
 drag=null;mode=page
 for(const el of document.querySelectorAll('section'))el.hidden=el.id!==page&&!(page==='stop'&&el.id==='run')
}
function score(g){return g.q.reduce((a,b)=>a+b)*10+g.ct}
function best(i){return archive.filter(g=>g.id===i).sort((a,b)=>score(b)-score(a))[0]}
function kinds(){return new Set(archive.map(a=>a.id)).size}
function statHTML(g){return g.q.map((v,i)=>'<div class="stat '+(v===100?'full':'')+'">'+attrs[i]+'<strong>'+v+'</strong></div>').join('')}
function home(){
 show('home');spin=0
 const b=best(id)
 $('name').textContent=stones[id][0]
 $('type').textContent=stones[id][2]+'　·　'+(b?'最佳 '+grade(b)+' '+b.ct.toFixed(2)+' ct':'尚未收藏')
 $('shelf').querySelector('span').textContent=kinds()+'/'+stones.length
 $('dots').innerHTML=stones.map((_,i)=>'<i class="'+(id===i?'on':'')+'"></i>').join('')
}
function change(v){id=(id+v+stones.length)%stones.length;home()}
function start(){makeRace(id);show('run');last=performance.now()}
function pause(){if(mode==='run')show('stop')}
function resume(){if(mode==='stop'){show('run');last=performance.now()}}
function finish(){
 const g=race.gem
 g.time=Date.now();g.no=archive.length+1
 const b=best(g.id)
 record=!b||score(g)>score(b)
 archive.push(g)
 try{localStorage.setItem(key,JSON.stringify(archive));persist=true}catch{persist=false}
 inspect(g,true)
}
function inspect(g,fresh){
 fromBook=!fresh
 current=g;id=g.id;acquired=fresh?now:now-2;spin=0
 show('result')
 $('medal').textContent=flawless(g)?'✦　满克拉完美收藏　✦':fresh?(record?'✦　品种新纪录　✦':'✦　已收入藏品册　✦'):'珍 藏　/　'+String(g.no).padStart(4,'0')
 $('prize').textContent=stones[id][0]
 $('rank').textContent=grade(g)+'　·　'+g.ct.toFixed(2)+' ct　·　'+stones[id][2]
 $('values').innerHTML=statHTML(g)
 $('info').textContent=persist?'左右拖动鉴赏　·　'+(fresh?'晶片 '+Math.round((g.ct-1)*10)+' / 27　·　已入册':new Date(g.time).toLocaleDateString('zh-CN')):'存储不可用，本局仅临时保留，请保存晒图'
}
function book(which){
 if(mode!=='collection')returnTo=mode==='result'&&!fromBook?'result':'home'
 show('collection');tab=which
 $('summary').textContent=kinds()+' / '+stones.length+' 种　·　共 '+archive.length+' 颗　·　完美 '+archive.filter(g=>grade(g)==='完美').length+' 颗'
 $('storage').textContent=persist?'保存在本机浏览器，清除站点数据会丢失藏品':'本机存储不可用，关闭后可能丢失藏品'
 for(let name of ['top','all'])$(name).className=which===name?'active':''
 const list=which==='top'?stones.map((_,i)=>best(i)||bestGem(i)):archive.slice().reverse()
 const grid=$('grid');grid.replaceChildren();grid.scrollTop=0
 if(!list.length){grid.innerHTML='<p style="grid-column:1/-1">完成第一次跑酷，收藏你的第一颗宝石。</p>';return}
 let n=0
 function more(){
   const end=min(list.length,n+36)
   while(n<end){
     const g=list[n++],btn=document.createElement('button')
     btn.className=!g.no?'empty':grade(g)==='完美'?'perfect':''
     const pic=new Image();pic.alt='';pic.src=preview(g)
     const label=document.createElement('span')
     label.textContent=g.no?grade(g)+' '+g.ct.toFixed(2)+' ct':'前往收集'
     btn.append(pic,stones[g.id][0],label)
     btn.onclick=()=>{id=g.id;g.no?inspect(g,false):home()}
     grid.append(btn)
   }
 }
 more();grid.onscroll=()=>{if(grid.scrollTop+grid.clientHeight>=grid.scrollHeight-100)more()}
}
function palmScene(ctx,g,centerY,angle,t,size,enter=1){
 const top=centerY-400*.46
 if(palm.naturalWidth)ctx.drawImage(palm,0,top,400,400)
 const mask=ctx.createLinearGradient(0,top,0,top+400)
 for(const [p,col] of [[0,'#061222'],[.18,'#06122200'],[.72,'#06122200'],[1,'#061222']])mask.addColorStop(p,col)
 ctx.fillStyle=mask;ctx.fillRect(0,top-1,400,402)
 ctx.save();ctx.translate(198,centerY+68);ctx.scale(1,.24);glow(ctx,0,0,95,'#4e1706ed');ctx.restore()
 let y=centerY-(1-enter)*175
 glow(ctx,200,y,148,tint(g.id,60,.75))
 jewel(ctx,g,200,y,size,angle,.27+sin(t*.72)*.08,t)
 for(let i=0;i<16;i++)star(ctx,200+sin(7*i)*121,centerY+cos(23*i)*98,2.1+sin(t*3+i*8)*2,'#ffecb3')
}
function resultScene(){
 c.fillStyle='#061222';c.fillRect(0,0,400,H)
 let t=clamp((now-acquired)/.85),enter=1-pow(1-t,3)
 c.save();c.translate(0,(1-enter)*H*.6)
 palmScene(c,current,H*.425,spin-.3+sin(now*.79)*.33,now,66+current.ct*3,enter)
 c.restore()
}
async function poster(){
 const g=current
 try{await palm.decode()}catch{$('info').textContent='场景加载失败，请刷新重试';return}
 const el=document.createElement('canvas'),p=el.getContext('2d')
 el.width=1200;el.height=1800;p.scale(3,3)
 p.fillStyle='#061222';p.fillRect(0,0,400,600)
 palmScene(p,g,230,spin-.3+sin(now*.79)*.33,now,73+g.ct*2)
 p.strokeStyle='#cfae68';p.lineWidth=.8;p.strokeRect(12,12,376,576)
 p.strokeRect(16,16,368,568)
 p.textAlign='center'
 const label=(title,y,font,color='#ffdfa1')=>{p.fillStyle=color;p.font=font;p.fillText(title,200,y)}
 label(flawless(g)?'✦　满克拉完美收藏　✦':'✦　 G E M　 R U N　 ✦',49,'bold 13px Georgia')
 label(stones[g.id][0],94,'bold 34px SimSun, serif','#fff8e4')
 label(grade(g)+'　·　'+g.ct.toFixed(2)+' ct　·　'+stones[g.id][2],432,'bold 21px Georgia, serif')
 label(g.q.map((v,i)=>attrs[i]+' '+v).join('　'),476,'bold 16px sans-serif','#ecf5ff')
 label('NO. '+String(g.no).padStart(4,'0')+'　 /　'+new Date(g.time).toLocaleDateString('zh-CN'),519,'14px Georgia')
 label('宝石跑酷　·　17710157741.github.io',557,'13px sans-serif','#abc7da')
 const img=$('poster').querySelector('img'),link=$('poster').querySelector('a')
 link.href=img.src=el.toDataURL();link.download='宝石跑酷-'+stones[g.id][0]+'-'+g.no+'.png'
 $('poster').showModal()
}
function intro(){
 const v=c.createLinearGradient(0,0,0,H)
 v.addColorStop(0,'#0010268a');v.addColorStop(.28,'#031c3891');v.addColorStop(.48,'#04133626');v.addColorStop(.79,'#041326ea');v.addColorStop(1,'#031328fc')
 c.fillStyle=v;c.fillRect(0,0,400,H)
 c.save();c.translate(200,H*.46)
 const radius=min(130,H*.167)
 c.scale(radius/130,radius/130)
 glow(c,0,0,186,'#02112d');glow(c,0,0,135,tint(id,47,.88))
 for(let i=0;i<3;i++){
   c.strokeStyle=['#ffe9bfa6','#ffe9bf61','#ffeead6e'][i];c.lineWidth=i===0?1.3:.7
   c.beginPath();c.arc(0,0,[116,120,134][i],0,TAU);c.stroke()
 }
 c.save();c.rotate(now*.085)
 for(let i=0;i<72;i++){
   c.rotate(TAU/72);c.fillStyle='#ffe2a69e';c.fillRect(-.65,122,1.3,i%3?3:8)
   if(!(i%9)){poly(c,[[0,108],[7,124],[0,143],[-7,124]],'#102c49','#ffd883',1.2);star(c,0,124,7)}
 }
 c.restore()
 jewel(c,bestGem(id),0,4*sin(now*1.6),88,-.36+sin(now*.72)*.53,.39+.24*cos(now*.87),now)
 c.restore()
 for(let i=0;i<48;i++){
   let x=200+195*sin(i*7.9+now*.04),y=H-((i*175.24+now*(8+i%6))%H)
   star(c,x,y,1.9+1.6*sin(i+now*2),i%2?'#fce299':'#cfefff')
 }
}
function frame(ms){
 const dt=clamp((ms-last)/1000,0,.065);last=ms
 if(mode!=='stop')now+=dt
 if(mode==='run')step(dt)
 if(mode!=='stop'&&mode!=='collection'){
  c.clearRect(0,0,400,H)
  if(mode==='home')intro()
  if(mode==='run')road()
  if(mode==='result')resultScene()
 }
 requestAnimationFrame(frame)
}
function move(side){if(mode==='home')change(side);else if(mode==='run')race.target=side;else if(mode==='result')spin+=side*.35}
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,spin}
 if(mode==='run')move(e.clientX<canvas.getBoundingClientRect().left+canvas.clientWidth/2?-1:1)
}
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 let diff=e.clientX-drag.x
 if(mode==='result')spin=drag.spin+diff*.017
 if(mode==='run'&&abs(diff)>15){move(Math.sign(diff));drag.x=e.clientX}
}
canvas.onpointerup=e=>{
 if(drag&&mode==='home'&&abs(e.clientX-drag.x)>32)change(e.clientX<drag.x?1:-1)
 drag=null
}
canvas.onpointercancel=()=>drag=null
document.addEventListener('keydown',e=>{
 if($('poster').open)return
 if(['ArrowLeft','ArrowRight','a','A','d','D'].includes(e.key)){
  e.preventDefault();if(!e.repeat||mode==='result')move(['ArrowLeft','a','A'].includes(e.key)?-1:1)
 }
 if(e.repeat)return
 if(e.key==='Escape'){
  if(mode==='run')pause();else if(mode==='stop')resume();else if(mode==='collection')$('close').click();else home()
 }
 if(e.code==='Space'&&mode==='run'){e.preventDefault();pause()}
 else if((e.code==='Space'||e.code==='Enter')&&e.target===document.body){
  e.preventDefault();if(mode==='home'||mode==='result')start();else if(mode==='stop')resume()
 }
})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
for(const [name,fn] of Object.entries({start,prev:()=>change(-1),next:()=>change(1),pause,resume,leave:home,again:start,back:home,export:poster,dismiss:()=>$('poster').close(),shelf:()=>book('top'),book:()=>book(fromBook?tab:'top'),top:()=>book('top'),all:()=>book('all'),close:()=>returnTo==='result'?show('result'):home()}))$(name).onclick=fn
home();requestAnimationFrame(frame)
