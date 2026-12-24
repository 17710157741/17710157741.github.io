let race
const lanes=[-1,1]
const choose=()=>Math.random()<.5?-1:1
const finishAt=24
function makeRace(id){
 let gates=[],crystals=[],order=[]
 // Each attribute can reach 100 without depending on the random seed.
 for(let round=0;round<3;round++){
   const indices=[0,1,2]
   while(indices.length)order.push(indices.splice(Math.floor(Math.random()*indices.length),1)[0])
 }
 for(let i=0;i<9;i++){
   let at=3.1+2.72*i-.041*i*i,side=choose(),attr=order[i]
   if(i===0)side=-1
   gates.push({at,side,attr,bad:(attr+(choose()>0?1:2))%3})
   let path=i===0?side:choose()
   for(let j=0;j<3;j++)crystals.push({at:at-1.42+j*.27,side:path})
 }
 race={time:0,x:0,target:0,combo:0,gates,crystals,gem:{id,q:[40,40,40],seed:Math.random()*1000,ct:1},particles:[],notice:0,flash:0}
 renderStats()
 $('msg').textContent=''
 $('tutorial').textContent='‹　点按左右两侧或滑动换道　›'
}
function renderStats(){
 const {gem}=race
 $('stats').innerHTML=statHTML(gem)
 $('runner').textContent=stones[gem.id][0]+'　'+gem.ct.toFixed(2)+' ct'
}
function burst(x,y,col,n){
 for(let i=0;i<n;i++){
   let a=Math.random()*TAU,v=55+Math.random()*175
   race.particles.push({x,y,vx:cos(a)*v,vy:sin(a)*v-90,col,life:.35+Math.random()*.42})
 }
}
function step(dt){
 const s=race
 s.time+=dt
 s.x+=clamp(s.target-s.x,-dt*7,dt*7)
 $('length').style.width=100*min(1,s.time/finishAt)+'%'
 $('msg').style.opacity=clamp((s.notice-s.time)*4)
 if(s.time>3&&s.time<6)$('tutorial').textContent='选 +20 提升品质，三项满分即完美'
 else if(s.time>=6)$('tutorial').textContent=s.time>=22?'穿过终点，收入藏品册':'晶片　'+Math.round((s.gem.ct-1)*10)+' / 27'
 for(const obj of s.crystals){
   if(!obj.done&&obj.at<=s.time){
     obj.done=true
     if(obj.side*s.x>.36){
       s.gem.ct=+(s.gem.ct+.1).toFixed(2)
       burst(200+s.x*94,H*.79,'#ffec8a',7)
       renderStats()
     }
   }
 }
 for(const g of s.gates){
   if(!g.done&&g.at<=s.time){
     g.done=true
     if(s.target===0)s.target=-g.side
     const ok=g.side*s.x>0
     const k=ok?g.attr:g.bad,inc=ok?20:-15
     s.combo=ok?s.combo+1:0
     const delta=clamp(s.gem.q[k]+inc,0,100)-s.gem.q[k]
     s.gem.q[k]+=delta
     let color=ok?'#89ffde':'#ffa093'
     s.flash=s.time+.32;s.notice=s.time+1.15
     $('msg').style.color=color
     $('msg').textContent=attrs[k]+' '+(ok?'+':'')+delta+(s.combo>1?'　✦ '+s.combo+' 连击':'')
     burst(200+s.x*94,H*.78,color,28)
     renderStats()
   }
 }
 for(let p of s.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt}
 s.particles=s.particles.filter(p=>p.life>0)
 if(s.time>=finishAt)finish()
}
function road(){
 const s=race,h=H*.25,depth=H*.57
 // World coordinates projected from a fixed camera above the centre line.
 const scale=d=>1/(1+d*.64)
 const pt=(lane,d)=>[200+lane*188*scale(d),h+depth*scale(d)]
 const slab=(a,b,d,f,col,stroke)=>poly(c,[pt(a,d),pt(b,d),pt(b,f),pt(a,f)],col,stroke)
 const far=min(14,finishAt-s.time+2)
 const strip=(a,b,col)=>slab(a,b,-.55,far,col)
 strip(-1.07,1.07,'#102038')
 for(let i=Math.ceil(far/.42);i>=-2;i--){
   let d=i*.42-s.time%.42
   if(d<-.8||d>=far)continue
   let f=min(d+.413,far)
   for(let j=-2;j<2;j++){
    slab(j*.5+.003,j*.5+.498,d,f,(i+j+200)%2?'#35547a':'#2d4b71','#6086a233')
   }
   for(let side of lanes){
     slab(side*.94,side*1.04,d,f,i%2?'#b98a4a':'#745531')
     if(i%4===0){
       let [x,y]=pt(side*1.09,d),z=scale(d)
       c.save();c.translate(x,y);c.scale(z,z)
       poly(c,[[-11,0],[-8,-53],[0,-72],[8,-53],[11,0]],'#172746','#e8c680',2)
       glow(c,0,-58,42,'#ffb548dc');star(c,0,-58,13)
       c.restore()
     }
   }
   if(i%3===0)poly(c,[pt(-.1,d),pt(0,d+.1),pt(.1,d),pt(0,d+.22)],'#81ddff70')
 }
 for(let side of lanes){
   strip(.935*side,.953*side,'#fff4c0');strip(1.035*side,1.055*side,'#ffc866')
   strip(.87*side,.88*side,'#86d8e6');strip(.47*side,.48*side,'#b2eafa3d')
 }
 const fog=c.createLinearGradient(0,h,0,h+depth*.45)
 fog.addColorStop(0,'#52d7fe99');fog.addColorStop(1,'#52d7fe00')
 strip(-1.06,1.06,fog)
 let end=finishAt-s.time
 if(end<6){
   for(let i=0;i<12;i++)for(let j=0;j<2;j++)slab(i/6-1,(i+1)/6-1,end+j*.16,end+(j+1)*.16,(i+j)%2?'#fffbd6':'#071935')
   let z=scale(end)
   portal(200,pt(0,end)[1],z,0,'终　点','',true)
 }
 for(let g of s.gates.slice().reverse()){
   const d=g.at-s.time
   if(d<0||d>6.1)continue
   for(let lane of lanes){
     let ok=g.side===lane
     c.globalAlpha=clamp((6.1-d)*2)*(d>2.9?.6:1)
     portal(...pt(lane*.5,d),scale(d),ok?1:-1,attrs[ok?g.attr:g.bad],ok?'+20':'−15',false)
     c.globalAlpha=1
   }
 }
 for(let a of s.crystals){
   let d=a.at-s.time
   if(a.done||d>2.85||s.gates.some(g=>!g.done&&g.at<a.at))continue
   let [x,y]=pt(a.side*.5,d),z=scale(d)
   c.save();c.translate(x,y-18*z);c.scale(z*(.78+.22*sin(s.time*6+a.at)),z)
   glow(c,0,0,34,'#ffd44bd9')
   poly(c,[[0,-18],[11,0],[0,17],[-11,0]],'#ffb018','#fff2ab',2)
   poly(c,[[0,-17],[-10,0],[1,3]],'#fff9cd')
   poly(c,[[0,16],[11,0],[1,3]],'#ed7615')
   star(c,0,-12,7);c.restore()
 }
 const x=200+s.x*94,y=H*.82
 c.save();c.translate(x,y);c.scale(1,.27);glow(c,0,0,62,'#030920');c.restore()
 const beam=c.createLinearGradient(x,y,x,H)
 beam.addColorStop(0,tint(s.gem.id,74,.86));beam.addColorStop(1,tint(s.gem.id,55,0))
 poly(c,[[x-25,y-24],[x+25,y-24],[x+57,H],[x-57,H]],beam)
 glow(c,x,y-46,89,tint(s.gem.id,64,.78))
 const rad=36+2*s.gem.ct+clamp((s.flash-s.time)*4)*8
 jewel(c,s.gem,x,y-46+sin(s.time*7)*3,rad,.86*sin(s.time*2.35)+.14*s.x,.38+sin(s.time*3)*.16,s.time)
 for(const p of s.particles){star(c,p.x,p.y,min(5,p.life*15),p.col)}
}
function portal(x,y,z,sign,txt,delta,end){
 c.save();c.translate(x,y);c.scale(z,z)
 const light=end?'#ffde87':sign>0?'#64ffe1':'#ff857e'
 const solid=end?'#99602a':sign>0?'#007665':'#aa2847'
 let w=end?183:88, height=end?264:205
 const field=c.createLinearGradient(0,0,0,-height)
 field.addColorStop(0,light+'95');field.addColorStop(.4,solid+'51');field.addColorStop(1,solid)
 c.fillStyle=field;c.fillRect(-w,-height,w*2,height)
 for(let k of lanes){
   let a=k*w
   poly(c,[[a-5,0],[a-5,-height],[a,-height-22],[a+5,-height],[a+5,0]],solid,light,3)
   poly(c,[[a-11,1],[a-7,-23],[a+7,-23],[a+11,1]],'#493952','#ffdb95',2)
   star(c,a,-height+4,15,light)
 }
 c.fillStyle=light;c.fillRect(-w,-3,w*2,5)
 const top=-height
 poly(c,[[-w,top+8],[0,top-12],[w,top+8],[w,top+87],[0,top+104],[-w,top+87]],solid,light,4)
 poly(c,[[-w+6,top+13],[0,top-6],[w-6,top+13]],null,'#ffffff88',1.8)
 c.fillStyle='white';c.textAlign='center'
 c.font='900 38px "Microsoft YaHei",sans-serif';c.fillText(txt,0,top+(end?62:42))
 c.font='bold 48px Arial';c.fillText(delta,0,top+88)
 star(c,0,top-9,15)
 c.restore()
}
