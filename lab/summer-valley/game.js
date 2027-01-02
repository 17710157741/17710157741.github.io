const skyWeights={value:new THREE.Vector3(1,0,0)}
const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.13,4900)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
world.append(renderer.domElement)
scene.fog=new T.Fog(0x95c6d6,125,555)
const sun=new T.DirectionalLight(0xffedc4,2.52)
sun.target.position.set(0,0,-29)
sun.position.set(43,64,3)
scene.add(sun,sun.target,new T.HemisphereLight(0xfffbef,0x91abbb,1.56))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-45,top:45,near:1,far:170})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048)
sun.shadow.bias=-.0002
sun.shadow.normalBias=.035
sun.shadow.radius=1.6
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
// Match the exact canvas framing on the first frame. The paint gives way
// along its own brush marks, keeping the vanishing point visible longest.
const opening=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 transparent:true,depthTest:false,depthWrite:false,
 uniforms:{picture:paint,extent:{value:new T.Vector2()},progress:{value:0}},
 vertexShader:`
  uniform vec2 extent;
  varying vec2 uvArt;
  void main(){uvArt=.5+.5*position.xy*extent;gl_Position=vec4(position.xy,0.,1.);}
 `,
 fragmentShader:`
  varying vec2 uvArt;
  uniform sampler2D picture;
  uniform float progress;
  void main(){
   vec2 p=uvArt;
   vec3 color=texture2D(picture,p).rgb;
   vec2 edge=min(p,1.-p);
   float margin=min(edge.x,edge.y);
   if(margin<0.) discard;
   float pigments=dot(textureLod(picture,p,3.).rgb,vec3(.37,.45,.18));
   vec2 d=(p-vec2(.5,.426))*vec2(.96,.84);
   float reveal=1.-length(d)*1.66;
   reveal=min(reveal,.12+margin*2.35);
   reveal+=.089*(pigments-.35)+.021*sin(32.*p.x+18.*p.y)+.018*sin(p.y*49.-23.*p.x);
   float mask=smoothstep(progress-.145,progress+.145,reveal);
   mask*=mix(1.,smoothstep(0.,.065,margin),smoothstep(-.19,.12,progress));
   gl_FragColor=vec4(color,mask);
   #include <colorspace_fragment>
  }
 `
}))
opening.frustumCulled=false;opening.renderOrder=10000;opening.visible=false;scene.add(opening)
function project(material,grass=false){
 material.customProgramCacheKey=()=>grass?'meadow':'painted'
 material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{picture:paint,develop:blend,clock:windClock,fields:plots,shadeMap:lightMap,aircraft:gliderLight,seasonWeights,solarRay})
 const shared='varying vec3 site; varying float upFace; uniform float clock; uniform vec4 seasonWeights;\n'
 shader.vertexShader=shared+shader.vertexShader.replace('#include <project_vertex>',(grass?'transformed.y*=1.-.78*seasonWeights.w; transformed.x+=.22*transformed.y*sin(transformed.z*.81+transformed.x*.38+clock*2.7);\n':'')+'#include <project_vertex>\nsite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; upFace=inverseTransformDirection(normalize(transformedNormal),viewMatrix).y;')
 shader.fragmentShader=shared+'uniform sampler2D picture,shadeMap,fields; uniform vec4 aircraft;uniform float develop;uniform vec3 solarRay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float depth=-site.z;
 vec2 p=vec2(.49,.49)+(site.xy-vec2(0.,2.26))*vec2(.917,.73)/max(.01,depth);
 float edge=smoothstep(.0,.21,min(min(p.x,p.y),min(1.-p.x,1.-p.y)))*step(.01,depth);
 vec3 ink=texture2D(picture,p).rgb;
 vec2 q=site.xz+.6*site.y;
 vec2 grain=abs(fract(q*.113)*2.-1.);
 float stroke=texture2D(picture,vec2(.16,.05)+grain*.15).g;
 outgoingLight*=.92+.19*stroke;
 float spring=seasonWeights.x,fall=seasonWeights.z,snow=seasonWeights.w;
 float track=0.;
 if(site.y<.012&&site.y>-.04&&diffuseColor.g>diffuseColor.r){
  vec2 field=abs(fract(site.xz*.021+grain*.015)*2.-1.);
  vec3 turf=texture2D(picture,vec2(.33,.433)+field*vec2(.13,.058)).rgb;
    float bands=sin(q.y*.37+1.4*sin(q.x*.64)+.31*q.x)+.74*cos(q.x*.65+q.y*1.4);
  vec2 ground=vec2(site.x,depth);
  vec2 bend=vec2(sin(ground.y*.095)+.47*sin(ground.x*.17),cos(ground.x*.067)+.39*sin(ground.y*.157));
  vec3 grassInk=texture2D(fields,.5+(ground+2.6*bend+.38*turf.rg)/512.).rgb;
  vec3 farm=grassInk*(.95+.13*stroke+.15*turf.g);
  outgoingLight*=mix(vec3(.32,.68,.67),vec3(1.19,1.08,.82),smoothstep(-.8,1.4,bands+.48*turf.g));
  outgoingLight*=vec3(.62)+.76*turf;
  outgoingLight*=.75+.27*smoothstep(.1,2.,abs(q.y+9.)-9.);
    float range=smoothstep(6.,33.,abs(site.x)+.22*abs(depth-34.));
  outgoingLight=mix(outgoingLight,farm,range*.88+.12);
  float path=abs(site.x-1.6*sin((depth-19.)*.089));
  float road=1.-smoothstep(.75,1.14,path+.28*(stroke-.55));
  track=road*(1.-smoothstep(130.,172.,abs(depth)))*(.53+.47*(1.-smoothstep(.02,.108,abs(path-.52+.047*stroke))));
  outgoingLight=mix(outgoingLight,vec3(.86,.64,.398)*(.79+.39*stroke),road*(1.-smoothstep(130.,172.,abs(depth))));
 }
 if(site.y<.12&&abs(site.x)<1.55&&depth>0.&&depth<19.3){
  float plank=floor(depth/.32+.5);
  vec2 wood=vec2(site.x*.213+.069*plank,depth*2.7+.09*sin(site.x*2.4+plank)+.028*stroke);
  vec2 strand=abs(fract(wood)*2.-1.);
  float fibre=texture2D(picture,vec2(.304,.159)+strand*vec2(.372,.053)).r;
  float thin=sin(depth*172.+plank*4.05+sin(2.4*site.x+plank)*2.1);
  outgoingLight*=.71+.21*fibre+.28*stroke+.033*thin*(1.-smoothstep(4.,13.,length(site-cameraPosition)));
 }
  if(abs(site.x)<1.64&&depth>0.&&depth<13.){
   vec3 moss=texture2D(picture,vec2(.037,.37)+.19*abs(fract(site.xz*.137+site.y*.13)*2.-1.)).rgb;
   float spots=smoothstep(.033,.368,moss.g);
   float shade=smoothstep(0.,2.8,depth)*(1.-smoothstep(3.,11.,depth+site.x*1.6));
   outgoingLight*=mix(vec3(1.),vec3(.18,.32,.38)+spots*.42,shade);
 }
  if(seasonWeights.y<.999){
   float tone=dot(outgoingLight,vec3(.29,.57,.14));
   float leaf=smoothstep(.004,.045,diffuseColor.g-diffuseColor.r);
   float top=smoothstep(.18,.67,upFace);
   float meadow=leaf*(1.-smoothstep(.22,.96,site.y));
   vec3 shoots=outgoingLight*vec3(.73,1.07,1.26)+tone*vec3(.057,.061,.132);
   vec3 hay=mix(vec3(.113,.057,.019),vec3(1.,.574,.086),smoothstep(.04,.67,tone));
   hay*=.83+.33*stroke;
   outgoingLight=mix(outgoingLight,shoots,spring*meadow);
   outgoingLight=mix(outgoingLight,hay,fall*meadow*.92);
   ${grass?`
    float flower=smoothstep(.17,.8,diffuseColor.r-diffuseColor.b)*smoothstep(.02,.19,diffuseColor.r-diffuseColor.g+.17);
    outgoingLight=mix(outgoingLight,vec3(1.,.49,.62)*(.73+.34*stroke),spring*flower);
    outgoingLight=mix(outgoingLight,vec3(.968,.366,.036),fall*flower*.72);
    float cover=.89;
   `:`
    float cover=top*(.77+.22*stroke);
    if(site.y<-.04)cover=max(cover,.78*smoothstep(-.02,.37,abs(upFace)));
    cover=max(cover,meadow*.92);
    if(site.y<.14&&abs(site.x)<1.54&&depth>0.&&depth<19.35)
       cover*=smoothstep(.48,1.,abs(site.x)+.33*stroke)*.85;
    cover*=1.-.48*track;
    cover*=smoothstep(-.82,-.67,site.y);
   `}
   vec3 powder=mix(vec3(.31,.462,.621),vec3(.951,.976,.992),smoothstep(.019,.75,tone+.21*stroke));
   powder+=vec3(.101,.07,.07)*(stroke-.45);
   outgoingLight=mix(outgoingLight,powder,snow*cover);
  }
  if(site.y<3.){
  vec2 ground=vec2(site.x,depth);
  vec2 mapUV=(ground+vec2(72.,40.))/144.;
  float area=smoothstep(0.,.068,min(min(mapUV.x,mapUV.y),min(1.-mapUV.x,1.-mapUV.y)));
  vec2 shade=texture2D(shadeMap,mapUV+vec2(.0011*sin(clock+q.y*2.),.0004*cos(clock-q.x))).rg;
  float leafShade=(1.-shade.r)*(.92-.43*stroke);
  float occlusion=(1.-shade.g)*.62+leafShade;
  outgoingLight*=mix(vec3(1.),vec3(.31,.53,.74),min(1.,area*occlusion*(1.-smoothstep(.32,3.,site.y))));
  vec2 shadow=ground-aircraft.xy+vec2(solarRay.x,-solarRay.z)*(aircraft.z-site.y)/max(.4,solarRay.y);
  vec2 heading=vec2(sin(aircraft.w),cos(aircraft.w));
  float along=dot(shadow,heading),across=abs(dot(shadow,vec2(heading.y,-heading.x)));

  float outline=max(max(across+.55*along-.49,-.41-along),-.18*across-along-.32);
  float blur=.037+.02*aircraft.z;
  float wingShade=(1.-smoothstep(-blur,blur,outline))*(1.-smoothstep(2.,11.,aircraft.z));
  outgoingLight*=mix(vec3(1.),vec3(.36,.44,.55),wingShade);
 }
 float fade=smoothstep(.0,1.,develop*1.35-.32*clamp(depth/35.,0.,1.));
 outgoingLight=mix(outgoingLight,ink,edge*(1.-fade));
 #include <opaque_fragment>`)
 }
 return material
}

const skyDome=skies(paint,windClock)
scene.add(skyDome)
function river(x){return 9+15*sin(x*.047)*sin(x*.024)}
function wet(x,z){return abs(z-river(x))<10}
buildBridge()
const obstacles=[],distantObstacles=[]

seed=517;house(11.9,25);house(8.6,28);house(-9,55);house(-16,59)
for(let i=0;i<13;i++){
 tree(-17-rand()*14,21+rand()*13,6+rand()*6.3)
 tree(14+rand()*13,30+rand()*14,7+rand()*6)
}
tree(-12.4,21.8,8.2);tree(17.2,25,11)
for(let i=0;i<8;i++){
 tree(6+rand()*12,-3-rand()*8,8+rand()*6)
 tree(-7-rand()*10,-4-rand()*9,7+rand()*7)
}
for(let s of [-1,1])for(let i=0;i<56;i++){
 const a=s*(2.85+rand()*28)
 hedge(a,river(a)+10.55+rand()*1.8,.4+rand()*.94)
 if(i<21)hedge(a,river(a)-11,.85+rand()*.65)
}
for(let i=0;i<22;i++){
 hedge(-6.8-rand()*4,21+rand()*19,1+rand()*1.65)
 hedge(6.7+rand()*8,22+rand()*2,1.3*rand()+.32)
}
seed=917
// Meadows, outlying hamlets and forests on both banks
const ridges=[]
for(let i=0;i<58;i++){
 const a=i*2.4,r=86+rand()*111
 const x=sin(a)*r,z=cos(a)*r
 if(wet(x,z)||abs(z-river(x))<23||z>0&&abs(x)<39)continue
 if(i%4===0)for(let k=-1;k<=1;k++)house(x+k*7,z+rand()*6)
 else {
 const h=4+rand()*6
 if([[24,79],[53,65],[68,25],[57,-20],[10,-38],[-30,-23],[-36,17]].some(([u,v])=>Math.hypot(u-x,v-z)<40))continue
 ridges.push([x,z,h])
 rand();rand()
 for(let n=0;n<6;n++)hedge(x+rand()*21-10,z+rand()*10-5,4+rand()*5)
 }
 for(let j=0;j<13;j++)tree(x+rand()*26-13,z+rand()*20-10,4+rand()*10)
}
for(const [x,z] of [[-45,39],[62,52],[22,-48],[-35,-76],[81,-70],[-97,73]]){
 house(x,z);house(x+7,z+5)
 for(let k=0;k<8;k++)tree(x-7-rand()*6,z+rand()*17,5+rand()*7)
}

for(let i=0;i<240;i++){
 const a=rand()*214-107,b=95+rand()*98
 if(abs(a)>6||b>166)tree(a,b,3+rand()*10)
}
for(let i=0;i<4300;i++){
 const x=rand()*180-90,z=rand()*188-90
 if(wet(x,z)||abs(x-1.6*sin((z-19)*.089))<1.38)continue
 dab(x,-.012,z,.5+rand()*2,.036,rand()*.88,pick([0xced956,0x86b54e,0xbada62,0x69aa55]),0,leaf,rand())
}
for(let z=-190;z<190;z+=.4)if(!wet(0,z)){
 const a=1.6*sin((z-19)*.089)
 
 for(let i=0;i<3;i++)dab(a+rand()*2.2-1.1,-.011,z,.03+rand()*.13,.035,rand()*.13,0xc59f76,0,leaf,rand())
}
meadow()
// Fence rails divide the lower meadows.
for(const s of [-1,1])for(let i=0;i<34;i++){
 const a=s*(5.6+sin(i*.18)),b=29+i*1.7
 dab(a,.41,b,.11,.86,.12,0x765435)
 for(const h of [.31,.72])dab(a,h,b+.85,.075,.09,1.78,0xb38a5b,0,box,-s*.105*cos(i*.18))
 if(i%6===1)hedge(a+s*1.3,b,1.05)
}
// Blossom trees flank the bend, clear of the main path and camera marks.
const orchardSeed=seed
for(const [a,b,h] of [[-8.3,25.9,6.6],[9.2,38,7.35],[-9.5,44,6.8],[13,50,5.8],[-18,48,5.2],[-39,63,8.35],[13.2,68,6.5]])tree(a,b,h,true)
seed=orchardSeed
const millStep=buildWindmill()
lightMap.value=valleyLight();plots.value=pastures()
plantGrove()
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
 m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();chunks.push(m);scene.add(m)
 }
}

const plane=paperGlider(),flockStep=summerFlight()
scene.add(plane)
const confetti=scatterPetals(),vapour=wingVapour()
const route=[[0,2,36],[0,2,51],[24,8,79],[53,12,65],[68,6,25],[57,8,-20],[10,15,-38],[-30,8,-23],[-36,7,17]]
const rings=route.map(([x,y,d],i)=>{
 const group=new T.Group()
 group.position.set(x,y,-d)
 const prev=route[i-1]||[0,0,0]
 group.rotation.y=-Math.atan2(x-prev[0],d-prev[2])
 group.userData.normal=new T.Vector3(0,0,1).applyQuaternion(group.quaternion)
 group.add(new T.Mesh(new T.TorusGeometry(2.1,.043,7,80),new T.MeshBasicMaterial({color:0xffae19})))
 const petals=new T.InstancedMesh(leaf,new T.MeshBasicMaterial(),40)
 for(let j=0;j<40;j++){
 const a=j*Math.PI/20,o=new T.Object3D()
 const r=2.1+.043*sin(j*4.6)
 o.position.set(r*cos(a),r*sin(a),.04*cos(j))
 o.scale.set(.254+.13*sin(j*1.6),.10,.14);o.rotation.z=a+1.02;o.updateMatrix()
 petals.setMatrixAt(j,o.matrix);petals.setColorAt(j,new T.Color(j%2?0xfffbc2:0xffd534))
 }
  group.add(petals)
 const halo=new T.Mesh(new T.PlaneGeometry(5.4,5.4),new T.ShaderMaterial({
  uniforms:{clock:windClock},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float clock;
  void main(){
   float a=atan(p.y,p.x);
   float d=abs(length(p)-2.1);
   float x=exp(-11.*d)*(.48+.19*sin(4.*a-clock*2.));
   float sparkle=pow(max(0.,cos(15.*a+clock*.83)),32.)*exp(-48.*abs(length(p)-2.24-.136*sin(7.*a+clock)));
   gl_FragColor=vec4(1.,.72,.24,x+sparkle);
  }`
 }))
 group.add(halo);scene.add(group);return group
})
const motes=new T.BufferGeometry()
motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:300},(_,i)=>rand()*[40,8,-240][i%3]-(i%3?0:20)),3))
const dust=new T.Points(motes,new T.PointsMaterial({color:0xfffbc7,size:.065}))
scene.add(dust)
let landmarks=[],elapsed=0
let phase='still',time=0,last=0,x=0,z=0,score=0,down=null,keys={},sound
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
 phase='loading'
 if(document.readyState==='loading')await new Promise(resolve=>window.addEventListener('DOMContentLoaded',resolve,{once:true}))
 await art.decode();paint.value.image=await createImageBitmap(art,{imageOrientation:"flipY"});paint.value.needsUpdate=true
 studio.init()
 thrust.init()
 landmarks=[buildBalloons(),buildRail(),buildBeacon(),buildLavender(),buildCableway(),buildObservatory(),buildFireflies(),buildButterflies(),buildSwans(),buildDeer(),buildHarvest(),buildBreeze()]
 landmarks.push(buildWildlife())
 lightRig.install()
 mailFlight.init()
 phase='intro';time=0;last=performance.now()
 if(window.AudioContext)sound=new AudioContext()
 requestAnimationFrame(frame)
}
start.onclick=begin
if(start.dataset.pending)begin()

let y=2,yaw=0,pitch=0,roll=0,unlocked=false,stick=[0,0],age=0
const prevPos=new T.Vector3(),v=new T.Vector3()
onkeydown=e=>{
 if(hangar.opened){
  if(e.key.toLowerCase()==='g'&&!e.repeat)hangar.close()
  return
 }
 if(almanac.key(e))return
 if(studio.key(e))return
 if(e.key.toLowerCase()==='p'&&!e.repeat&&!drawer.open){
  if(mailFlight.stage==='reply')mailFlight.end()
  airPost.opened?airPost.close():airPost.open()
  return
 }
 if(airPost.opened)return
 if(mailFlight.busy){
  if(mailFlight.stage==='reply'&&e.key==='Escape')mailFlight.end()
  return
 }
 if(e.key.toLowerCase()==='m'&&!e.repeat){drawer.open?closeDrawer():openBook();return}
 if(drawer.open)return
 if(e.key.toLowerCase()==='g'&&!e.repeat){find('wardrobe').click();return}
 if(e.key==='Shift'&&!e.repeat)thrust.start()
 if(e.key.toLowerCase()==='f'&&!e.repeat)mailFlight.drop()
 if(e.key==='Escape'&&mailFlight.index>=0){mailFlight.end();return}
 if(e.key==='Escape')clearGuide()
 if(e.key===' '&&phase==='play'){e.preventDefault();if(guide)clearGuide()}
 keys[e.key.toLowerCase()]=true
 if(e.key.toLowerCase()==='h'&&!e.repeat)viewMode.click()
 if(e.key==='Enter'||e.key===' ')begin()
 if(e.key.toLowerCase()==='r'&&phase==='play')fly()
}
onkeyup=e=>{
 if(e.key==='Shift'&&keys.shift)thrust.finish()
 keys[e.key.toLowerCase()]=false
}
function release(){down=null;stick=[0,0]}
onblur=()=>{keys={};release();thrust.cancel()}
onpointerdown=e=>{if(!studio.active&&phase==='play'&&e.target===renderer.domElement)down=[e.clientX,e.clientY,e.pointerId]}
onpointermove=e=>{if(down&&e.pointerId===down[2])stick=[clamp((e.clientX-down[0])/73,1),clamp((down[1]-e.clientY)/73,1)]}
onpointerup=onpointercancel=e=>{if(down&&e.pointerId===down[2])release()}
let bankView=0
find('wardrobe').onclick=()=>{
 if(phase!=='play'||mailFlight.busy||studio.active||['align','aim'].includes(mailFlight.stage))return
 thrust.cancel();hangar.open()
}
home.onclick=()=>fly()
viewMode.onclick=()=>controls.classList.toggle('clean')
function fly(){
 thrust.cancel()
 mailFlight.end(true)
 find('lightBar').hidden=false
 find('postOffice').hidden=false
 phase='play';postBook.hidden=viewMode.hidden=boost.hidden=home.hidden=tip.hidden=false
 clearGuide();stampTime=0;stamp.hidden=true;time=x=yaw=pitch=bankView=roll=0;y=2;z=11;release()
}
function ease(v){v=max(0,min(1,v));return v*v*(3-2*v)}
function steer(dt){
 const key=(a,b)=>Number(!!(keys[a]||keys[b]))
 const turn=clamp(key('arrowright','d')-key('arrowleft','a')+stick[0],1)
 const lift=clamp(key('arrowup','w')-key('arrowdown','s')+stick[1],1)
 prevPos.set(x,y,-z)
 thrust.update(dt)
 if(mailFlight.motion(dt,turn||lift))return
 if(guide&&(turn||lift))clearGuide()
 if(guide)guidedMotion(dt)
 else {
 const smooth=1-Math.exp(-dt*5)
 roll+=(turn*.71-roll)*smooth
 pitch+=(lift*1.04-pitch)*smooth
 yaw+=roll*dt*1.85
 const cruise=ease((Math.hypot(x,z)-82)/175)
 const speed=thrust.flight(cruise)
 x+=sin(yaw)*cos(pitch)*dt*speed
 z+=cos(yaw)*cos(pitch)*dt*speed
 y+=sin(pitch)*dt*speed
 }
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
  for(const [a,b,h,r,base] of distantObstacles){
  if(base!==undefined&&y<base-1.6)continue
  const gap=Math.hypot(a-x,b-z)-r
  if(gap<8)ground=max(ground,(h+2)*ease(1-gap/8))
 }
 if(z>228&&z<398&&x>-12&&x<392)ground=railClearance(x,z,max(y,ground),ground)
 y=min(690,max(y,ground))
 if(!unlocked&&z>=19&&prevPos.z>-19&&abs(x)<2.4){unlocked=true;chime()}
}
function goals(dt){
 if(unlocked)age+=dt
 const current=v.set(x,y,-z)
 for(const r of rings){
 r.visible=unlocked&&!r.userData.got
 if(!r.visible)continue
 r.scale.setScalar(ease(max(age/.64,(z-19.)*.14)))
 r.children[1].rotation.z+=dt*.42
 const n=r.userData.normal
 const a=n.dot(prevPos)-n.dot(r.position),b=n.dot(current)-n.dot(r.position)
 if(a*b<=0&&a!==b&&prevPos.clone().lerp(current,a/(a-b)).distanceTo(r.position)<2.15){
 r.visible=false;r.userData.got=true;score++;chime();confetti.launch(current,yaw)
 }
 }
 const next=rings.find(r=>!r.userData.got)
 hud.hidden=phase!=='play'
 visit(dt)
 studio.approachPhoto(dt)
 if(mailFlight.update(dt))return
 if(guide){hud.textContent='拖动或按方向键接管';return}
 if(Math.hypot(x,z)>125){
 const area= Math.hypot(x,z)>1570?'返航边界':Math.hypot(x+237,z+320)<139?'薰衣草庄园':Math.hypot(x-582,z+312)<157?'星岭天文台':Math.hypot(x+290,(z-470)*.46)<136?'雪岭缆车线':z>1000?'山后湖区':z>610?'雪山之巅':z>250?'雪山南坡':'画境林海'
 hud.textContent=area+'　'+Math.round(y)+' m'
 return
 }
 if(!unlocked){hud.textContent=abs(x)>3||z>20?'回桥头再过桥解锁花环':'沿木桥飞向对岸';return}
 if(!next){hud.textContent='✿ 9 / 9　画境漫游';return}
 const d=next.position,angle=Math.atan2(d.x-x,-d.z-z)-yaw
 const rel=Math.atan2(sin(angle),cos(angle))
 const dir=abs(rel)<.13?'↑':rel<0?'←':'→'
 hud.textContent='✿ '+score+'/9　'+dir+' '+Math.round(current.distanceTo(d))+' m'+(abs(d.y-y)>2?(d.y>y?' 升高':' 降低'):'')
}
document.addEventListener('visibilitychange',()=>{last=performance.now();keys={};release();thrust.cancel()})
function frame(now){
 if(studio.paused||drawer.open||airPost.opened||hangar.opened||document.hidden){last=now;thrust.cancel();requestAnimationFrame(frame);return}
 const real=max(0,(now-last)/1000)
 const dt=min(phase==='intro'?.36:.18,real);last=now;time+=dt
 if(phase==='intro'&&time>=8){
  renderer.domElement.style.clipPath='none';blend.value=1;start.hidden=true;find('signature').hidden=true;fly()
 }
 lightRig.tick(dt,real)
 elapsed+=dt
 const intro=phase==='intro',u=intro?ease((time-2.96)/5.04):1
 const spread=intro?ease((time-.38)/4.7):1
 opening.visible=intro&&time<4.64
 if(intro){
 const mark=find('signature')
 const show=ease((time-4.45)/1.13),fade=ease((time-6.64)/1.03)
 mark.hidden=show===0||fade===1
 mark.style.opacity=show*(1-fade)
 mark.style.transform='translate(-50%,'+(9-9*show-6*fade)+'px)'
 const w=min(innerWidth,innerHeight*.7962),h=w/.7962
 const dx=(innerWidth-w)*.5*(1-spread),dy=(innerHeight-h)*.5*(1-spread)
 renderer.domElement.style.clipPath='inset('+dy+'px '+dx+'px)'
 start.style.opacity=1-ease(time/.42)
 start.style.background='transparent'
 blend.value=.71+.29*ease((time-.46)/3.96)
 // Keep the lens ahead of the terrain grid line at zero while framing the canvas.
 z=5.28+.3*spread+5.42*u*u*u;y=2
 }else{
 const count=max(1,Math.ceil(dt/.04))
 for(let i=0;i<count&&!studio.active&&!almanac.open;i++){steer(dt/count);goals(dt/count)}
 tip.hidden=time>10.5||!!guide||mailFlight.index>=0
 if(!tip.hidden){
  const touch=matchMedia('(pointer:coarse)').matches
  const hint=time<4?'方向键或拖动控制飞行':time<7?(touch?'轻点加速键冲刺 · 按住持续加速':'轻按 Shift 冲刺 · 按住持续加速'):(touch?'点纸飞机换装 · 点相机拍照':'G 更换外观　·　C 取景拍照')
  if(tip.textContent!==hint)tip.textContent=hint
 }
 }
 if(intro)goals(dt)
 const focal=.73*min(1,camera.aspect/.7962)*(1-spread)+(.76+.17*sin(u*Math.PI))*spread+.088*sin(spread*Math.PI)
 if(opening.visible){
  opening.material.uniforms.extent.value.set(camera.aspect/art.naturalWidth*art.naturalHeight/focal*.73,.73/focal)
  opening.material.uniforms.progress.value=-.26+time*.34
 }
 thrust.show()
 camera.fov=2*Math.atan(.5/focal)*180/Math.PI+thrust.zoom*8;camera.updateProjectionMatrix()
 const valleyBelow=y-terrain(x+sin(yaw)*88,z+cos(yaw)*88)
 const tilt=.07*ease((y-140)/140)+.48*ease((valleyBelow-18)/216)-.53*ease((-valleyBelow-4)/63)
 bankView+=(tilt-bankView)*(1-Math.exp(-dt*3.1))
 const follow=max(-1.04,pitch*.68-bankView*(1.-abs(pitch)*.52))
 camera.position.set(x-sin(yaw)*5.2*cos(follow),max(1.05,y+.26+1.24*u-4*sin(follow)),5.2*cos(yaw)*cos(follow)-z)
 camera.rotation.set(follow-.033*u,-yaw,-roll*.18,'YXZ')
 camera.position.y=max(camera.position.y,terrain(camera.position.x,-camera.position.z)+2)
 skyDome.position.copy(camera.position)
 plane.position.set(x,y+.045*sin(now*.003),-z)
 plane.rotation.set(pitch-.54*min(0,bankView),-yaw,-roll,'YXZ')
 plane.scale.setScalar(intro?ease((time-5.3)/2):1)
 mailFlight.render(dt)
 studio.position(dt)
 confetti.step(dt)
 vapour(plane,!intro&&(boostPower>.15||abs(roll)>.44&&y>9),dt)
 dust.visible=!intro&&!studio.active&&seasonWeights.value.y>.36;dust.position.x=sin(now*.0006)
 for(const m of chunks)m.visible=camera.position.distanceTo(m.boundingSphere.center)<m.boundingSphere.radius+540
 millStep(elapsed)
 for(const animate of landmarks)animate(elapsed,u)
 flockStep(elapsed,u);gliderLight.value.set(x,z,studio.active||plane.scale.x<.6?99:y,yaw);windClock.value=elapsed;updateBrook(elapsed)
 renderer.render(scene,camera)
 studio.evaluate()
 requestAnimationFrame(frame)
}










