const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.13,4900)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
world.append(renderer.domElement)
scene.fog=new T.Fog(0xa7cfc2,110,310)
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

// Reproject the painting from the eye at the bridge entrance.
const paint={value:new T.Texture(art)},blend={value:0}
paint.value.colorSpace=T.SRGBColorSpace
function project(material){
 material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{picture:paint,develop:blend})
 shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nsite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
 shader.fragmentShader='varying vec3 site;uniform sampler2D picture;uniform float develop;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float depth=-site.z;
 vec2 p=vec2(.49,.49)+(site.xy-vec2(0.,2.26))*vec2(.917,.73)/max(.01,depth);
 float edge=smoothstep(.0,.21,min(min(p.x,p.y),min(1.-p.x,1.-p.y)))*step(.01,depth);
 vec3 ink=texture2D(picture,p).rgb;
 vec2 grain=fract((site.xz+site.y*vec2(.45,.87))*.051);
 vec3 stroke=texture2D(picture,vec2(.14,.08)+grain*.18).rgb;
 
 vec2 brushUV=fract((floor((site.xz+site.y*vec2(.45,.87))*26.)/26.)*.18);
 vec3 leafInk=texture2D(picture,vec2(.014,.443)+brushUV*vec2(.124,.167)).rgb;
 vec3 waterInk=texture2D(picture,vec2(.014,.075)+brushUV*vec2(.172,.169)).rgb;
 vec3 woodInk=texture2D(picture,vec2(.425,.215)+brushUV*.122).rgb;
 outgoingLight*=.79+.65*stroke.g;
 if(site.y<-.6)outgoingLight=mix(outgoingLight,waterInk,.46);
 else if(site.y>.4&&diffuseColor.g>diffuseColor.r*1.03)outgoingLight=mix(outgoingLight,leafInk*(.6+outgoingLight*1.5),.55);
 else if(abs(site.x)<1.55&&site.z<0.&&site.z>-19.4)outgoingLight=mix(outgoingLight,woodInk,.3);
 else if(site.y<.1)outgoingLight=mix(outgoingLight,texture2D(picture,vec2(.36,.421)+brushUV*.09).rgb,.29);
 
 float fade=smoothstep(.0,1.,develop*1.35-.32*clamp(depth/35.,0.,1.));
 outgoingLight=mix(outgoingLight,ink,edge*(1.-fade));
 #include <opaque_fragment>`)
 }
 return material
}
const skyDome=new T.Mesh(new T.SphereGeometry(4400,72,48),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{picture:paint},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D picture;varying vec3 ray;
 void main(){
 vec3 n=normalize(ray);
 float a=atan(n.x,-n.z);
 float f=abs(a);
 float u=.49+sign(a)*(.477-abs(mod(f*1.034,.954)-.477));
 float h=n.y/max(.01,length(n.xz));
 float v=.85+abs(mod(.78*h+.02,.28)-.14);
 v+=.015*sin(a*9.+h*5.);
 vec3 c=texture2D(picture,vec2(u,clamp(v,.49,.997))).rgb;
 c=mix(c,vec3(.41,.62,.65),1.-smoothstep(.05,.42,h));
 gl_FragColor=vec4(mix(c,vec3(.039,.34,.65),smoothstep(.52,.96,h)),1.);
 #include <colorspace_fragment>
 }`
}))
scene.add(skyDome)
function river(x){return 9+15*sin(x*.047)*sin(x*.024)}
function wet(x,z){return abs(z-river(x))<10}
dab(0,-.8,0,490,.2,490,0x127fb3)
for(let x=-242;x<=242;x+=2){
 const r=river(x)
 for(const side of [-1,1])dab(x,-.52,r+side*140,2.025,1,260,0x9ebd54)
 for(let j=0;j<24;j++)dab(x+rand()*2,-.69,r+rand()*20-10,.2+rand()*1.8,.01,.12,pick([0xa5eef1,0x3687ac,0x76d7dc]))
}

for(let i=0;i<61;i++){
 const z=i*.32
 dab(0,-.08,z,2.85+rand()*.14,.16,.309,pick([0xefbb8a,0xe4ac78,0xffcf96]))
 for(let j=0;j<4;j++)dab(rand()*2-1,.003,z+rand()*.22-.11,rand()*.75,.007,.024,0xc38963)
 if(i%5===0)for(let s of [-1,1]){
 dab(s*1.29,.17,z,.14,1.9,.15,0x754836)
 for(let y of [.46,.94])dab(s*1.29,y,z+.8,.065,.075,1.63,0xa26b47)
 dab(s*1.29,1.13,z,.16,.045,.18,0xffdca2)
 }
}

const obstacles=[]
function tree(x,z,h){
 obstacles.push([x,z,h])
 dab(x,h*.32,z,.16*h,h*.64,.14*h,0x393e38)
 for(let k=0;k<10;k++){
 const u=rand()
 dab(x+(rand()-.5)*h*.59,h*(.45+u*.44),z+rand()*h*.38,h*.51,h*.47,h*.51,pick(u>.54?[0x9ac547,0x5ba14a,0xbad85a]:[0x196254,0x216f55,0x12515a]),rand(),leaf,rand())
 }
 dab(x+1,.014,z,h,.04,h*.65,0x568b50,0,leaf)
}
function house(x,z){
 obstacles.push([x,z,5.6])
 dab(x,1.45,z,5,3,5,0xffedcd)
 dab(x,2.9,z,3.54,3.54,4.96,0xf5dfb9,.785)
 for(let s of [-1,1]){
 dab(x+s*1.45,4.06,z,4.32,.23,5.9,0xd7926c,-s*.785)
 dab(x+s*1.5,1.6,z-2.51,1.1,1,.1,0x285368)
 dab(x+s*1.5,1.6,z-2.6,.09,1,.1,0xfff5df)
 dab(x+s*2.35,1.5,z-2.52,.16,3,.14,0x613c31)
 }
 
 for(const height of [.25,2.77])dab(x,height,z-2.59,5.08,.16,.19,0x443832)
 for(const side of [-1,1]){
 dab(x+side*.77,1.53,z-2.59,.12,3,.18,0x443832)
 dab(x+side*1.4,4.03,z-3,4.32,.19,.16,0x473b3a,-side*.785)
 for(let j=0;j<4;j++)dab(x+side*2.52,1.48,z+j*1.6-2.4,.15,3,.13,0x493d34)
 }
 dab(x,1,z-2.55,1.05,2,.1,0x714732)
 dab(x,3.8,z-2.52,.85,.85,.12,0x234859)
 dab(x+1.6,4.7,z,.68,2,.63,0x784c38)
}

house(11.9,25);house(8.6,28);house(-9,55);house(-13,56)
for(let i=0;i<25;i++){
 tree(-12-rand()*11,20+rand()*12,6+rand()*7)
 tree(16+rand()*9,29+rand()*11,7+rand()*7)
}
// Meadows, outlying hamlets and forests on both banks
const ridges=[]
for(let i=0;i<58;i++){
 const a=i*2.4,r=86+rand()*111
 const x=sin(a)*r,z=cos(a)*r
 if(wet(x,z)||abs(z-river(x))<23||z>0&&abs(x)<39)continue
 if(i%4===0)for(let k=-1;k<=1;k++)house(x+k*7,z+rand()*6)
 else {
 const h=7+rand()*25
 if([[24,79],[53,65],[68,25],[57,-20],[10,-38],[-30,-23],[-36,17]].some(([u,v])=>Math.hypot(u-x,v-z)<40))continue
 ridges.push([x,z,h])
 dab(x,-2,z,55,h*2,53,pick([0x519881,0x619c71,0x88af69]),0,leaf,rand())
 }
 for(let j=0;j<13;j++)tree(x+rand()*26-13,z+rand()*20-10,4+rand()*10)
}
for(const [x,z] of [[-45,39],[62,52],[22,-48],[-35,-76],[81,-70],[-97,73]]){
 house(x,z);house(x+7,z+5)
 for(let k=0;k<8;k++)tree(x-7-rand()*6,z+rand()*17,5+rand()*7)
}
for(let i=0;i<32000;i++){
 const near=i<8500
 const x=near?rand()*60-30:rand()*430-215,z=near?rand()*115-36:rand()*430-215
 if(wet(x,z))continue
 if(abs(x-1.6*sin((z-19)*.089))<1.17)continue
 if(!near||i%3)dab(x,.004,z,near?rand()*3:rand()*9,.044,near?.56:2,pick([0xced956,0x86b54e,0xbada62,0x69aa55]),0,leaf,rand())
 else {
 const h=.17+rand()*.39
 dab(x,h/2,z,.05,h,.05,0x49864c,.17)
 dab(x,h,z,.19,.14,.18,pick([0xfffaf0,0xffc225,0xffed63,0xff8167]),rand(),leaf)
 }
}
for(let z=-190;z<190;z+=.6)if(!wet(0,z))dab(1.6*sin((z-19)*.089),.008,z,1.9+rand()*.3,.016,.68,0xefd595)
// Fence rails divide the lower meadows.
for(const s of [-1,1])for(let i=0;i<34;i++){
 const a=s*(5.6+sin(i*.18)),b=29+i*1.7
 dab(a,.41,b,.11,.86,.12,0x765435)
 for(const h of [.31,.72])dab(a,h,b+.85,.075,.09,1.78,0xb38a5b,0,box,-s*.105*cos(i*.18))
 for(let k=0;k<8;k++)dab(a+s*rand()*3,.23,b+rand()*1.7,.26,.48,.19,pick([0xffdb40,0xfff1a3,0xf5c62a]),rand(),leaf)
}
for(const [geo,list] of batches){
 const material=project(new T.MeshLambertMaterial())
 const cells=new Map()
 for(const item of list){
 const e=item[0].elements,key=Math.floor(e[12]/36)+','+Math.floor(e[14]/36)
 if(!cells.has(key))cells.set(key,[])
 cells.get(key).push(item)
 }
 for(const part of cells.values()){
 const m=new T.InstancedMesh(geo,material,part.length)
 part.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))})
 m.computeBoundingSphere();chunks.push(m);scene.add(m)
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
const route=[[0,2,36],[0,2,51],[24,8,79],[53,12,65],[68,6,25],[57,8,-20],[10,15,-38],[-30,8,-23],[-36,7,17]]
const rings=route.map(([x,y,d],i)=>{
 const group=new T.Group()
 group.position.set(x,y,-d)
 const prev=route[i-1]||[0,0,0]
 group.rotation.y=-Math.atan2(x-prev[0],d-prev[2])
 group.userData.normal=new T.Vector3(0,0,1).applyQuaternion(group.quaternion)
 group.add(new T.Mesh(new T.TorusGeometry(2.1,.085,7,64),new T.MeshBasicMaterial({color:0xffae19})))
 const petals=new T.InstancedMesh(leaf,new T.MeshBasicMaterial(),40)
 for(let j=0;j<40;j++){
 const a=j*Math.PI/20,o=new T.Object3D()
 o.position.set(2.1*cos(a),2.1*sin(a),0)
 o.scale.set(.36,.17,.22);o.rotation.z=a+.58;o.updateMatrix()
 petals.setMatrixAt(j,o.matrix);petals.setColorAt(j,new T.Color(j%2?0xfffbc2:0xffd534))
 }
 group.add(petals);scene.add(group);return group
})
const motes=new T.BufferGeometry()
motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:300},(_,i)=>rand()*[40,8,-240][i%3]-(i%3?0:20)),3))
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
 renderer.setPixelRatio(min(devicePixelRatio,1.4));renderer.setSize(innerWidth,innerHeight)
}
resize();onresize=resize
async function begin(){
 if(phase!=='still')return
 phase='loading';await art.decode();paint.value.image=await createImageBitmap(art,{imageOrientation:"flipY"});paint.value.needsUpdate=true
 phase='intro';time=0;last=performance.now()
 if(window.AudioContext)sound=new AudioContext()
 requestAnimationFrame(frame)
}
start.onclick=begin
if(start.dataset.pending)begin()

let y=2,yaw=0,pitch=0,roll=0,unlocked=false,stick=[0,0],age=0
const prevPos=new T.Vector3(),v=new T.Vector3()
onkeydown=e=>{
 keys[e.key.toLowerCase()]=true
 if(e.key==='Enter'||e.key===' ')begin()
 if(e.key.toLowerCase()==='r'&&phase==='play')fly()
}
onkeyup=e=>keys[e.key.toLowerCase()]=false
function release(){down=null;stick=[0,0]}
onblur=()=>{keys={};release()}
onpointerdown=e=>{if(phase==='play'&&e.target===renderer.domElement)down=[e.clientX,e.clientY]}
onpointermove=e=>{if(down)stick=[clamp((e.clientX-down[0])/73,1),clamp((down[1]-e.clientY)/73,1)]}
onpointerup=onpointercancel=release
let boosting=false
boost.onpointerdown=e=>{boosting=true;boost.setPointerCapture(e.pointerId)}
boost.onlostpointercapture=()=>boosting=false
home.onclick=()=>fly()
function fly(){
 phase='play';boost.hidden=home.hidden=tip.hidden=false
 time=x=yaw=pitch=roll=0;y=2;z=11;release()
}
function ease(v){v=max(0,min(1,v));return v*v*(3-2*v)}
function steer(dt){
 const key=(a,b)=>Number(!!(keys[a]||keys[b]))
 const turn=clamp(key('arrowright','d')-key('arrowleft','a')+stick[0],1)
 const lift=clamp(key('arrowup','w')-key('arrowdown','s')+stick[1],1)
 const smooth=1-Math.exp(-dt*5)
 roll+=(turn*.71-roll)*smooth
 pitch+=(lift*1.04-pitch)*smooth
 yaw+=roll*dt*1.85
 const cruise=ease((Math.hypot(x,z)-82)/175)
 const speed=(keys.shift||boosting?62:keys[' ']?2.5:8+24*cruise)*(.2+.8*ease(time/1.7))
 prevPos.set(x,y,-z)
 x+=sin(yaw)*cos(pitch)*dt*speed
 z+=cos(yaw)*cos(pitch)*dt*speed
 y+=sin(pitch)*dt*speed
 const radius=Math.hypot(x,z)
 if(radius>1600){
 const back=Math.atan2(-x,-z)-yaw
 yaw+=clamp(Math.atan2(sin(back),cos(back)),1.5)*dt*2
 }
 let ground=1.48
 for(const [a,b,h] of ridges){
 const d=Math.hypot(x-a,z-b)
 ground=max(ground,h*1.15+2-max(0,d-15)*.71)
 }
 for(const [a,b,h] of obstacles)ground=max(ground,(h+1.4)*ease((max(5,h*.54)+4-Math.hypot(x-a,z-b))/4))
 
 if(radius>190){
 for(const ahead of [0,6,14,24]){
 const ht=terrain(x+sin(yaw)*ahead,z+cos(yaw)*ahead)
 ground=max(ground,ht+5+14*(1-ease((ht-148)/28))*ease((ht+1)/7)-ahead*.32)
 }
 }
 y=min(690,max(y,ground))
 if(!unlocked&&z>=19&&prevPos.z>-19&&abs(x)<2.4){unlocked=true;chime()}
}
function goals(dt){
 if(unlocked)age+=dt
 const current=v.set(x,y,-z)
 for(const r of rings){
 r.visible=unlocked&&!r.userData.got
 if(!r.visible)continue
 r.scale.setScalar(ease(age/1.2))
 r.children[1].rotation.z+=dt*.42
 const n=r.userData.normal
 const a=n.dot(prevPos)-n.dot(r.position),b=n.dot(current)-n.dot(r.position)
 if(a*b<=0&&a!==b&&prevPos.clone().lerp(current,a/(a-b)).distanceTo(r.position)<2.15){
 r.visible=false;r.userData.got=true;score++;chime()
 }
 }
 const next=rings.find(r=>!r.userData.got)
 hud.hidden=phase!=='play'
 if(Math.hypot(x,z)>125){
 const area= Math.hypot(x,z)>1570?'返航边界':z>1000?'山后湖区':z>610?'雪山之巅':z>250?'雪山南坡':'夏山林海'
 hud.textContent=area+'　'+Math.round(y)+' m'
 return
 }
 if(!unlocked){hud.textContent=abs(x)>3||z>20?'回桥头再过桥解锁花环':'沿木桥飞向对岸';return}
 if(!next){hud.textContent='✿ 9 / 9　夏山漫游';return}
 const d=next.position,angle=Math.atan2(d.x-x,-d.z-z)-yaw
 const rel=Math.atan2(sin(angle),cos(angle))
 const dir=abs(rel)<.13?'↑':rel<0?'←':'→'
 hud.textContent='✿ '+score+'/9　'+dir+' '+Math.round(current.distanceTo(d))+' m'+(abs(d.y-y)>2?(d.y>y?' 升高':' 降低'):'')
}
function frame(now){
 const dt=min(phase==='intro'?.25:.12,(now-last)/1000);last=now;time+=dt
 if(phase==='intro'&&time>=8){start.hidden=true;fly()}
 const intro=phase==='intro',u=intro?ease((time-2.2)/5.8):1
 const spread=intro?ease((time-.64)/4.3):1
 if(intro){
 const w=min(innerWidth,innerHeight*.7962),h=w/.7962
 const dx=(innerWidth-w)*.5*(1-spread),dy=(innerHeight-h)*.5*(1-spread)
 renderer.domElement.style.clipPath='inset('+dy+'px '+dx+'px)'
 start.style.opacity=1-ease(time/1.95)
 start.style.background='transparent'
 blend.value=ease((time-1.1)/5.7)
 z=5.2+5.8*u*u*u;y=2
 }else{
 steer(dt);tip.hidden=time>5
 }
 goals(dt)
 const focal=.73*min(1,camera.aspect/.7962)*(1-spread)+(.76+.17*sin(u*Math.PI))*spread
 camera.fov=2*Math.atan(.5/focal)*180/Math.PI;camera.updateProjectionMatrix()
 const follow=pitch*.68-.32*ease((y-175)/240)
 camera.position.set(x-sin(yaw)*5.2*cos(follow),max(1.05,y+.26+1.24*u-4*sin(follow)),5.2*cos(yaw)*cos(follow)-z)
 camera.rotation.set(follow-.033*u,-yaw,-roll*.18,'YXZ')
 camera.position.y=max(camera.position.y,terrain(camera.position.x,-camera.position.z)+2)
 skyDome.position.copy(camera.position)
 plane.position.set(x,y+.045*sin(now*.003),-z)
 plane.rotation.set(pitch,-yaw,-roll,'YXZ')
 plane.scale.setScalar(intro?ease((time-5.3)/2):1)
 dust.visible=!intro;dust.position.x=sin(now*.0006)
 for(const m of chunks)m.visible=camera.position.distanceTo(m.boundingSphere.center)<m.boundingSphere.radius+320
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}






