// Collect the panes after cottages and the mill have populated the valley.
// All positions below use the same east/north axes as dab().
function buildFireflies(){
 const wood=[],glass=[],centers=[],params=[],types=[],uv=[],tri=[]
 const obj=new T.Object3D(),clock={value:0},uniforms={clock,skyWeights,seasonWeights}
 let seed=73923
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 function matrix(x,y,z,w,h,d,angle=0,roll=0){
  obj.position.set(x,y,-z);obj.rotation.set(0,angle,roll,'YXZ')
  obj.scale.set(w,h,d);obj.updateMatrix()
  return obj.matrix.clone()
 }
 // One batch for stationary light pools, the glow in the air and moving insects.
 function sprite(x,y,z,kind,radius,bright,tone){
  const n=centers.length/3,phase=r()*6.283
  for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   centers.push(x,y,-z);uv.push(a,b)
   params.push(radius,bright,tone,phase);types.push(kind)
  }
  tri.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 function pane(m,strength,tone,size){
  const e=m.elements
  glass.push([m,[strength,tone,r()*6.28]])
  sprite(e[12],e[13],-e[14],1,size,strength*.46,tone)
 }
 // These are the glass tints in cottages.js and windmill.js. Reuse the
 // original transform to keep every pane behind its muntins and shutters.
 const tint=new Set([0x2d5668,0x1b4054,0x1d3a4b,0x213c43,0x224a54])
 for(const [m,col] of batches.get(box)){
  if(!tint.has(col))continue
  const p=m.elements,loft=col===0x1d3a4b
  if(r()<(loft?.33:.19)&&Math.hypot(p[12]-11.9,p[14]+25)>4)continue
  const side=col===0x2d5668
  const inset=side?new T.Vector3(1.19,.99,.99):new T.Vector3(.99,.99,1.19)
  pane(m.clone().scale(inset),(.65+r()*.33)*(loft?.76:1),r(),1.42)
 }
 // The manor on the far hillside is built in its own local coordinate system.
 for(const x of [-10.8,-7.2,-3.6,0,-14.6]){
  for(const y of x===-14.6?[59.8]:x===-3.6?[59.18]:[55.64,59.18]){
   const z=x===-14.6?-341.12:-340.75
   pane(matrix(-237+x,y,z,1.03,1.82,.15),.76+r()*.2,r(),2.15)
  }
 }
 for(const x of [-9,-3,2])pane(matrix(x-237,57.8,-349.12,1.34,1.97,.176),.73,r(),2.06)
 // Oak posts, pegged arms, a hooked bail and a small copper-clad roof.
 function lantern(x,z,facing,base=0,low=false,terrace=false){
  const dx=Math.cos(facing),dz=Math.sin(facing),reach=low?0:.56
  const height=low?1.462:base+(terrace?2.54:2.08)
  const oak=0x714931,iron=0x36403d,copper=0xac6c39
  function part(u,y,v,w,h,d,col,roll=0){
   const m=matrix(x+u*dx-v*dz,y,z+u*dz+v*dx,w,h,d,facing,roll)
   wood.push([m,col])
   return m
  }
  if(!low){
   part(0,(height+base+.85)*.5,0,.135,height-base+.93,.145,oak)
   part(0,base+.24,0,.207,.55,.204,iron)
   part(0,base+.52,0,.224,.069,.214,copper)
   part(.287,height+.681,0,.9,.119,.146,oak)
   part(.184,height+.45,0,.561,.084,.093,oak,.77)
   part(0,height+.873,0,.186,.073,.178,copper)
   part(reach,height+.509,0,.036,.235,.047,iron)
   for(const y of [.577,.775])part(0,height+y,0,.161,.048,.161,iron)
  }else part(0,1.197,0,.187,.246,.191,oak)
  const wick=part(reach,height,0,.284,.369,.283,0xf5c886)
  glass.push([wick.clone().scale(new T.Vector3(1.027,1.018,1.027)),[1,.74,r()*6.28]])
  for(const s of [-1,1])for(const q of [-1,1]){
   part(reach+s*.15,height,q*.15,.029,.383,.03,iron)
  }
  for(const s of [-1,1])part(reach,height+s*.207,0,.356,.053,.357,iron)
  for(let i=0;i<4;i++)part(reach,height+.251+i*.046,0,.421-.086*i,.048,.422-.086*i,i===0?iron:copper)
  const a=x+dx*reach,b=z+dz*reach
  sprite(a,height,b,1,1.55,1,.65)
  if(low){
   sprite(a,.075,b,3,2.38,.79,.64)
   sprite(a,height,b,4,.87,.82,.59)
  }else sprite(a,base+(terrace?.04:.051),b,2,terrace?2.32:2.84,.85,.7)
 }
 for(const side of [-1,1]){
  const face=side===1?Math.PI:0
  lantern(side*1.305,0,face,0,true)
  lantern(side*1.305,19.2,face,0,true)
  lantern(side*2.51,-3.85,face)
  lantern(-236+side*2.95,-338.35,face,53.74,false,true)
 }
 for(const [z,s] of [[29,-1],[43,1],[56,-1],[72,1],[87,-1],[-10,1],[-27,-1]]){
  lantern(1.6*Math.sin((z-19)*.089)+s*2.34,z,s>0?Math.PI:0)
 }
 for(const [x,z,a] of [[6.5,24.3,3.8],[-8,51.2,.03],[-26,62,1.3],[-32,57,0],[-41,69,2.38],[24,-38,0]]){
  lantern(x,z,a)
 }
 const frame=new T.InstancedMesh(box,new T.MeshLambertMaterial(),wood.length)
 for(const [i,[m,c]] of wood.entries()){
  frame.setMatrixAt(i,m);frame.setColorAt(i,new T.Color(c))
 }
 frame.castShadow=true;frame.receiveShadow=true
 scene.add(frame)
 function emissive(vertexShader,fragmentShader){
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
   transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  mat.userData.ownLight=true
  return mat
 }
 const panes=new T.InstancedMesh(box,emissive(`
  uniform float clock;uniform vec3 skyWeights;
  varying vec2 cell;varying vec3 warmth;
  void main(){
   vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
   // Kitchen windows begin to light at slightly different points in dusk.
   float dusk=dot(skyWeights.yz,vec2(.73,1.));
   float wake=.04+.21*fract(instanceColor.z);
   float lit=smoothstep(wake,wake+.52,dusk)*(.31+.69*dusk);
   float nearHome=1.-smoothstep(145.,355.,-p.z);
   float flicker=.973+.027*sin(clock*1.9+instanceColor.z);
   vec3 tint=mix(vec3(.99,.48,.16),vec3(1.,.86,.52),instanceColor.y);
   warmth=tint*instanceColor.x*lit*flicker*nearHome;
   cell=vec2(uv.x,position.y+.5);
   gl_Position=projectionMatrix*p;
  }`,`
  varying vec2 cell;varying vec3 warmth;
  void main(){
   vec2 offset=cell-vec2(.45,.58);
   float candle=.59+.21*smoothstep(.04,.77,cell.y)+.33*exp(-7.*dot(offset,offset));
   float edge=1.-.23*pow(abs(cell.x*2.-1.),3.);
   gl_FragColor=vec4(warmth*candle*edge,1.);
  }`),glass.length)
 for(const [i,[m,values]] of glass.entries()){
  panes.setMatrixAt(i,m);panes.setColorAt(i,new T.Color(...values))
 }
 scene.add(panes)
 // Bands follow the damp banks, hedge lines and flowers with gaps between swarms.
 function swarm(x,z,rx,rz,count,slope=false){
  for(let i=0;i<count;i++){
   const angle=r()*6.283,dist=Math.sqrt(r())
   const a=x+Math.sin(angle)*dist*rx,b=z+Math.cos(angle)*dist*rz
   if(!slope&&Math.abs(a)<1.17&&b<22)continue
   const bottom=slope?terrain(a,b)+1.4:wet(a,b)?-.36:.43
   sprite(a,bottom+.25+2.04*r()*r(),b,0,.149+r()*.119,.57+r()*.43,r())
  }
 }
 for(const s of [-1,1]){
  swarm(s*6.6,16.9,5.6,6.32,58)
  swarm(s*15,6.3,14,7,48)
  swarm(s*4.9,33,3.68,13.2,68)
  swarm(s*13,54,10,12,57)
  swarm(s*6.4,74,7.1,14.4,47)
  swarm(s*24,-8,14,9,47)
  swarm(-237+s*28,-301,24,44,106,true)
 }
 swarm(-32,67,16,14,105)
 const geo=new T.BufferGeometry()
 for(const [name,data,size] of [['position',centers,3],['uv',uv,2],['settings',params,4],['kind',types,1]]){
  geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
 }
 geo.setIndex(tri)
 const light=new T.Mesh(geo,emissive(`
  uniform float clock;uniform vec3 skyWeights;
  attribute vec4 settings;attribute float kind;uniform vec4 seasonWeights;
  varying vec2 p;varying float type;varying vec3 hue;varying vec2 world;
  void main(){
   p=uv;type=kind;
   float t=settings.w+clock*(.74+.34*settings.z);
   vec3 pos=position;
   float rad=settings.x;
   float lit=dot(skyWeights.yz,vec2(.59,1.))*settings.y;
   if(kind<.5){
    pos+=vec3(.69*sin(.76*t+position.z)+.21*cos(1.31*t),
      .245*sin(1.37*t+position.x)+.131*cos(t*.85),
      .632*cos(t*.68+position.x)+.22*sin(1.54*t));
    float beat=.5+.5*sin(2.44*t+position.x+.76*cos(t+position.z));
    lit*=smoothstep(.06,.53,1.-skyWeights.x)*(.064+.936*smoothstep(.13,.96,beat));
    lit*=dot(seasonWeights,vec4(.34,1.,.21,0.));
    hue=mix(vec3(.54,1.,.38),vec3(1.,.83,.24),settings.z);
   }else{
    hue=mix(vec3(1.,.43,.095),vec3(1.,.66,.25),settings.z);
    lit*=.97+.03*sin(t*2.2);
   }
   if(kind>3.5){
    // Intersect the eye-to-virtual-lamp ray with the river surface. The light
    // breaks into longer, thinner flecks when seen from just above the water.
    vec2 dir=pos.xz-cameraPosition.xz;
    float height=max(.1,cameraPosition.y+.7);
    float slope=length(dir)/height;
    vec2 along=dir/max(.001,length(dir));
    pos.xz=cameraPosition.xz+dir*(height/(height+pos.y+.70));
    pos.xz+=along*p.y*min(4.5,.87+.51*slope)+vec2(-along.y,along.x)*rad*p.x;
    pos.y=-.693;
   }else if(kind>1.5)pos.xz+=p*rad;
   world=pos.xz;
   vec4 q=modelViewMatrix*vec4(pos,1.);
   if(kind<.5){
    lit*=smoothstep(.2,1.85,-q.z)*(1.-smoothstep(27.,67.,-q.z));
    rad=max(rad,-q.z*.0095);
   }else{
    lit*=1.-smoothstep(90.,243.,-q.z);
    if(kind<1.5)q.z+=.24;
   }
   if(kind<1.5)q.xy+=rad*p;
   gl_Position=projectionMatrix*q;
   hue*=lit;
  }`,`
  varying vec2 p;varying float type;varying vec3 hue;varying vec2 world;
  uniform float clock;
  void main(){
   float d=dot(p,p);
   if(d>1.)discard;
   if(type<.5){
    float halo=.38*exp(-5.3*d)+.66*exp(-43.*d);
    vec3 core=vec3(1.5,1.35,1.)*exp(-110.*d);
    gl_FragColor=vec4(hue*(core+halo),1.);
   }else if(type<1.5){
    gl_FragColor=vec4(hue*(.35*exp(-5.*d)+.51*exp(-44.*d)),1.);
   }else{
    if(type>3.5){
     float band=sin(77.*world.y+clock*2.+3.*sin(world.x*3.+clock))*sin(world.y*23.-1.4*clock);
     float shine=smoothstep(.15,.83,band);
     float line=p.x+.13*sin(world.y*17.-clock)+.08*cos(31.*world.y+clock);
     float shimmer=(.17+shine*.87)*exp(-9.*line*line-3.7*p.y*p.y);
     gl_FragColor=vec4(hue*shimmer*(1.-smoothstep(.55,1.,d)),1.);
     return;
    }
    if(type>2.5&&abs(world.x)>1.466&&world.y<0.&&world.y> -19.2)discard;
    float pool=.52*exp(-3.43*d)*(1.-smoothstep(.59,1.,d));
    gl_FragColor=vec4(hue*pool,1.);
   }
  }`))
 light.material.side=T.DoubleSide
 light.material.forceSinglePass=true
 light.renderOrder=3
 scene.add(light)
 return (seconds,u)=>{
  clock.value=seconds
  panes.visible=light.visible=u>.04&&skyWeights.value.x<.999
 }
}



