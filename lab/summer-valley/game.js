const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.04,130)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
world.append(renderer.domElement)
scene.fog=new T.Fog(0xc3e0cc,28,90)
const sun=new T.DirectionalLight(0xffefd0,2.1)
sun.position.set(-6,10,4)
scene.add(sun,new T.HemisphereLight(0xfffaff,0x9dbbc4,1.84))
const {sin,cos,abs,min,max}=Math, clamp=(x,n)=>max(-n,min(n,x))
let seed=97
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(rand()*a.length)]
const chunks=[]
const box=new T.BoxGeometry(),leaf=new T.DodecahedronGeometry(.55), batches=new Map()
function dab(x,y,z,w,h,d,color,angle=0,geo=box,turn=0){
 const obj=new T.Object3D()
 obj.position.set(x,y,-z);obj.scale.set(w,h,d);obj.rotation.set(0,turn,angle);obj.updateMatrix()
 if(!batches.has(geo))batches.set(geo,[])
 batches.get(geo).push([obj.matrix,color])
}
// Footbridge and water
dab(0,-.8,5,160,.2,32,0x209ac0)
for(let i=0;i<650;i++)dab(rand()*50-25,-.69,rand()*24,.2+rand()*2,.01,.12,pick([0xa5eef1,0x3687ac,0x76d7dc]))
for(let i=-8;i<61;i++){
 const z=i*.32
 dab(0,-.08,z,2.85+rand()*.14,.16,.309,pick([0xefbb8a,0xe4ac78,0xffcf96]))
 for(let j=0;j<4;j++)dab(rand()*2-1,.003,z+rand()*.22-.11,rand()*.75,.007,.024,0xc38963)
 if(i%5===0)for(let s of [-1,1]){
 dab(s*1.29,.17,z,.14,1.9,.15,0x754836)
 for(let y of [.46,.94])dab(s*1.29,y,z+.8,.065,.075,1.63,0xa26b47)
 dab(s*1.29,1.13,z,.16,.045,.18,0xffdca2)
 }
}
dab(0,-.35,155,220,.65,272,0x99bf55)
function tree(x,z,h){
 dab(x,h*.32,z,.16*h,h*.64,.14*h,0x594631)
 for(let k=0;k<10;k++){
 const u=rand()
 dab(x+(rand()-.5)*h*.59,h*(.45+u*.44),z+rand()*h*.38,h*.51,h*.47,h*.51,pick(u>.54?[0x9ac547,0x5ba14a,0xbad85a]:[0x196254,0x216f55,0x12515a]),rand(),leaf,rand())
 }
 dab(x+1,.014,z,h,.04,h*.65,0x568b50,0,leaf)
}
function house(x,z){
 dab(x,1.45,z,5,3,5,0xffe6b5)
 dab(x,2.9,z,3.54,3.54,4.96,0xf5dfb9,.785)
 for(let s of [-1,1]){
 dab(x+s*1.45,4.06,z,4.32,.23,5.9,0xc25a35,-s*.785)
 dab(x+s*1.5,1.6,z-2.51,1.1,1,.1,0x285368)
 dab(x+s*1.5,1.6,z-2.6,.09,1,.1,0xfff5df)
 dab(x+s*2.35,1.5,z-2.52,.16,3,.14,0x613c31)
 }
 dab(x,1,z-2.55,1.05,2,.1,0x714732)
 dab(x,3.8,z-2.52,.85,.85,.12,0x234859)
 dab(x+1.6,4.7,z,.68,2,.63,0x784c38)
}
for(let s of [-1,1]){
 for(let i=0;i<165;i++)tree(s*(13+rand()*46),20+rand()*235,4+rand()*10)
 for(let i=0;i<7;i++)house(s*(9+rand()*3),24+i*31+(s<0?14:0))
}
for(let i=0;i<21500;i++){
 const x=rand()*50-25,z=19+rand()*235
 if(abs(x-1.6*sin((z-19)*.089))<1.17)dab(x,.008,z,1,.016,.67,0xefd595,0,box,rand())
 else if(i%3)dab(x,.02,z,rand()*2,.04,.48,pick([0xced956,0x86b54e,0xbada62,0x69aa55]),0,leaf,rand())
 else {
 const h=.12+rand()*.39
 dab(x,h/2,z,.05,h,.05,0x49864c,.17)
 dab(x,h,z,.19,.14,.18,pick([0xfffaf0,0xffc225,0xffed63,0xff8167]),rand(),leaf)
 }
}
for(const [geo,list] of batches){
 const material=new T.MeshLambertMaterial()
 for(let startZ=-20;startZ<280;startZ+=20){
 const part=list.filter(([matrix])=>{const d=-matrix.elements[14];return d>=startZ&&d<startZ+20})
 if(!part.length)continue
 const m=new T.InstancedMesh(geo,material,part.length)
 chunks.push({m,startZ})
 part.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))})
 scene.add(m)
 }
}
const plane=new T.Group()
scene.add(plane)
for(const s of [-1,1]){
 for(const [vertices,color] of [
 [[0,0,-.78,.74*s,.13,.43,.09*s,0,.32],0xfffcde],
 [[0,0,-.78,.09*s,0,.32,0,-.22,.48],0xf0783f],
 [[.74*s,.13,.43,.53*s,.09,.398,.43*s,.075,-.077],0xff643c]]){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 plane.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide})))
 }
}
const rings=[0,-2.6,3.3,1,-4.2,-1,4.3,-3,0].map((x,i)=>{
 const group=new T.Group()
 group.position.set(x,1.97,-23-i*22)
 group.add(new T.Mesh(new T.TorusGeometry(1.63,.085,7,64),new T.MeshBasicMaterial({color:0xffae19})))
 const petals=new T.InstancedMesh(leaf,new T.MeshBasicMaterial(),40)
 for(let j=0;j<40;j++){
 const a=j*Math.PI/20,o=new T.Object3D()
 o.position.set(1.63*cos(a),1.63*sin(a),0)
 o.scale.set(.36,.17,.22);o.rotation.z=a+.58;o.updateMatrix()
 petals.setMatrixAt(j,o.matrix);petals.setColorAt(j,new T.Color(j%2?0xfffbc2:0xffd534))
 }
 group.add(petals);scene.add(group);return group
})
const motes=new T.BufferGeometry()
motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3600},(_,i)=>rand()*[40,8,-240][i%3]-(i%3?0:20)),3))
const dust=new T.Points(motes,new T.PointsMaterial({color:0xfffbc7,size:.065}))
scene.add(dust)
let phase='still',time=0,last=0,x=0,target=0,z=0,score=0,index=0,down=null,keys={},sound
function chime(){
 if(!sound)return
 const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime
 o.frequency.setValueAtTime(810,t);o.frequency.exponentialRampToValueAtTime(1620,t+.17)
 g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+.7)
 o.connect(g).connect(sound.destination);o.start();o.stop(t+.71)
}
function resize(){
 camera.aspect=innerWidth/innerHeight
 renderer.setPixelRatio(min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)
}
resize();onresize=resize
function begin(){
 if(phase!=='still')return
 phase='intro';time=0;last=performance.now()
 if(window.AudioContext)sound=new AudioContext()
 requestAnimationFrame(frame)
}
start.onclick=begin
if(start.dataset.pending)begin()
onkeydown=e=>{keys[e.key.toLowerCase()]=true;if(e.key==='Enter'||e.key===' ')begin()}
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{keys={};down=null}
onpointerdown=e=>{if(phase==='play')down=[e.clientX,target]}
onpointermove=e=>{if(down)target=clamp(down[1]+(e.clientX-down[0])*13/min(innerWidth,750),5)}
onpointerup=onpointercancel=()=>down=null
function statusText(){hud.textContent='✿　'+score+' / 9　 ·　'+Math.round(min(100,z/208*100))+'%'}
function fly(){
 if(phase==='done') {last=performance.now();requestAnimationFrame(frame)}
 phase='play';end.hidden=true;hud.hidden=tip.hidden=false
 time=x=target=score=index=0;z=10;down=null
 for(const r of rings){r.visible=true;r.scale.setScalar(1)}
 statusText()
}
function ease(v){v=max(0,min(1,v));return v*v*(3-2*v)}
function frame(now){
 const dt=min(phase==="intro"?0.5:.12,(now-last)/1000);last=now;time+=dt
 const intro=phase==='intro'
 if(intro){
 const a=ease(time/3.8),b=ease((time-1.6)/2.5)
 const scale=max(innerWidth/(min(innerHeight*.75,innerWidth)*.93),1.35)
 art.style.transform='translate(-50%,-50%) scale('+(1+(scale-1)*a)+') translateY('+(-3*a)+'%)'
 start.style.opacity=1-b
 z=10*ease((time-1)/5)
 if(time>=6){start.hidden=true;fly()}
 }else{
 const dir=Number(!!(keys.arrowright||keys.d))-Number(!!(keys.arrowleft||keys.a))
 if(dir)target=clamp(target+dir*dt*6,5)
 x+=(target-x)*(1-Math.exp(-dt*9));z+=dt*5.7
 const r=rings[index]
 if(r&&z>=-r.position.z){
 if(abs(r.position.x-x)<1.64){score++;chime();r.scale.setScalar(1.6)}
 index++
 }
 statusText();tip.hidden=time>4
 if(z>=208){
 phase='done';hud.hidden=true;end.hidden=false
 end.querySelector('h1').textContent=score===9?'圆满的夏天':'山谷来信'
 end.querySelector('p').textContent='穿过 '+score+' 道花环，飞越了夏山。'
 }
 }
 const u=phase==="intro"?ease((time-2)/4):1
 const wide=max(1,camera.aspect/1.6)
 camera.fov=2*Math.atan(.57/wide)*180/Math.PI;camera.updateProjectionMatrix()
 camera.position.set(x*.85+sin(time*.8)*(1-u)*.3,1.68+u*1.12+.05*sin(now*.002),5.2-z)
 camera.rotation.x=(.022-.104*u)/wide
 plane.position.set(x,1.9+.08*sin(now*.003),-z)
 plane.rotation.z=clamp((x-target)*.4,.58)
 plane.scale.setScalar(phase==="intro"?ease((time-3.8)/1.8):1)
 const w=max(innerWidth*1.11,innerHeight*.97)
 sky.style.height=innerHeight*1.25+"px"
 sky.style.width=w+'px'
 sky.style.top=(innerHeight*(.5+Math.tan(camera.rotation.x)*wide/1.14)-innerHeight*.025)+'px'
 sky.style.marginLeft=(-x*w*.004)+'px'
 dust.position.x=sin(now*.0006)
 rings.forEach((r,i)=>{r.rotation.z=now*.00037;r.visible=z< -r.position.z+3 && -r.position.z-z<64})
 for(const {m,startZ} of chunks)m.visible=startZ===140||startZ+25>z-7&&startZ<z+90
 renderer.render(scene,camera)
 if(phase!=='done')requestAnimationFrame(frame)
}


