// Lavender farm on the south-facing saddle. Local x is east and z north.
function buildLavender(){
 const farm=new T.Group(),cx=-237,cz=-320
 farm.position.set(cx,0,-cz)
 const ground=(x,z)=>terrain(cx+x,cz+z)
 let seed=708
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const {sin,cos,PI}=Math
 const tint=new T.Color(),cube=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(.55,0)
 const temp=new T.Object3D(),vec=new T.Vector3(),v=[],colors=[]
 function block(x,y,z,w,h,d,c,roll=0,tilt=0,heading=0,geo=cube){
  temp.position.set(x,y,-z);temp.rotation.set(tilt,heading,roll,'YXZ')
  temp.scale.set(w,h,d);temp.updateMatrix()
  tint.set(c)
  let p=geo.attributes.position
  for(let i=0;i<(geo.index?geo.index.count:p.count);i++){
   vec.fromBufferAttribute(p,geo.index?geo.index.array[i]:i).applyMatrix4(temp.matrix)
   v.push(vec.x,vec.y,vec.z);colors.push(tint.r,tint.g,tint.b)
  }
 }
 const terracotta=0xc55a35,slate=0x343d38,honey=0xf5c384,plaster=0xffe6bc
 // Dry-stone terrace and a small square dovecote above the western wing.
 block(-1,49.8,-24,36,7.6,14,0xa18b69)
 block(-1,53.62,-24,36.3,.24,14.4,0xe5c490)
 for(let i=0;i<96;i++){
  block(-18.75+random()*35.5,50+random()*3.34,-16.97,.45+random()*1.14,.23+random()*.34,.15,i%3?0xb7a787:0x867862)
 }
 for(let i=0;i<19;i++){
  const rise=53.8-i*.39-45
  block(2,45+rise*.5,-16.7+i*.389,4.7,rise,.41,i%2?0xbda578:0xd9b991)
 }
 // Balustrade and sun-warmed stone edging, with jasmine trailing down the wall.
 for(const [a,b] of [[-18.7,-.57],[4.57,16.75]]){
  block((a+b)*.5,53.7,-17.29,b-a,.31,.71,0xad875a)
  block((a+b)*.5,54.46,-17.29,b-a,.17,.76,0xecc391)
  for(let i=0;i<=Math.floor((b-a)/.76);i++){
   const x=a+i*.76
   block(x,54.1,-17.29,.21,.78,.44,0xd3a170)
  }
  for(const x of [a,b]){
   block(x,54.04,-17.29,.64,1.12,.67,0xd5a36d)
   block(x,54.69,-17.29,.83,.21,.88,0xffdbaa)
  }
  for(let j=0;j<16;j++){
   const x=a+random()*(b-a),len=1+Math.floor(random()*4)
   for(let p=0;p<len;p++){
    block(x+.18*sin(p),54.08-.54*p,-16.96,.81+random()*.83,1,.97,p<2?0x739342:0x235a43,random(),0,0,stone)
    block(x+.29,54.12-.54*p,-16.41,.4,.32,.32,p%2?0xfb7f61:0xffe6ce,0,0,0,stone)
   }
  }
 }
 // Ease the lane into the staircase so neither bordering hedge crosses it.
 function lane(z,d=0){
  const bend=5.23*sin(z*.057+.97)+.09*(z+17)
  return 2+bend*(1-(1-ease((z+10)/7))*(1-ease((d-7)/16)))
 }
 for(const s of [-1,1])for(let i=0;i<34;i++){
  const b=-15.31+i*.438,a=lane(b)+s*(2.76+.52*random())
  block(a,ground(a,b)+.51,b,1.66,1.46,1.32,i%3?0x68934c:0x99ac49,random(),0,0,stone)
  block(a,ground(a,b)+1.08,b,.6,.51,.67,i%3?0xffbc53:0xffe991,0,0,0,stone)
 }
 function windowAt(x,y,z){
  block(x,y,z,1.34,2.1,.19,slate)
  block(x,y,z+.13,1.04,1.83,.12,0x275368)
  block(x,y,z+.22,.084,1.87,.07,honey)
  block(x,y+.27,z+.22,1.11,.083,.07,plaster)
  block(x,y-1.11,z+.11,1.66,.19,.52,0xc39d66)
  for(const s of [-1,1]){
   block(x+s*.935,y,z+.08,.51,2.08,.14,0x277069)
   for(const dy of [-.68,.74])block(x+s*.935,y+dy,z+.17,.52,.11,.08,0x164844)
  }
  for(let i=0;i<6;i++)block(x+i*.24-.58,y-.94+random()*.25,z+.47,.34,.45,.34,[0xf06e3a,0xffcb45,0x478543][i%3],random(),0,0,stone)
 }
 function roof(x,y,z,w,d){
  const half=d*.5+.62,angle=.49,span=half/Math.cos(angle)
  const peak=y+half*Math.tan(angle)
  for(let i=0;i<14;i++){
   block(x,y+i*(peak-y)/14,z,w,.25,d*(14-i)/14,plaster)
  }
  for(const s of [-1,1]){
   const at=(u,a)=>[x+u,peak-a*Math.sin(angle),z+s*a*Math.cos(angle)]
   block(...at(0,span/2),w+1,.31,span,terracotta,0,-s*angle)
   block(...at(0,span),w+1,.34,.27,0x84472d)
   for(let i=0;i<w*3;i++){
    block(...at(i/3-w*.5,span/2),.162,.38,span+.11,i%3?0xe38249:0xd56938,0,-s*angle)
   }
  }
  block(x,peak+.193,z,w+1.23,.257,.41,0xe89b62)
 }
 block(-5,57.5,-25,19,7.6,8.19,plaster)
 roof(-5,61.32,-25,19,8.19)
 for(const x of [-10.8,-7.2,-3.6,0]){
  windowAt(x,59.18,-20.88)
  if(x!==-3.6)windowAt(x,55.64,-20.88)
 }
 block(-3.6,55.5,-20.796,2.09,3.54,.21,slate)
 block(-3.6,55.37,-20.66,1.86,3.13,.11,0x32695c)
 block(-3.6,57.33,-20.46,2.85,.19,1.41,terracotta,0,-.2)
 block(1.6,63.68,-25.5,1.11,4.06,1.1,0xbf865f)
 block(1.6,65.8,-25.5,1.32,.37,1.32,0x98412a)
 block(-14.6,59.79,-24,5.08,12.14,5.4,0xffdda7)
 block(-14.6,65.83,-24,5.42,.3,5.78,slate)
 const cap=new T.ConeGeometry(4.53,3.54,4)
 block(-14.6,67.64,-24,1,1,1,terracotta,0,0,PI/4,cap)
 windowAt(-14.6,59.8,-21.25)
 for(let i=0;i<4;i++){
  const a=i*PI/2
  for(const offset of [-.68,.68]){
   block(-14.6+2.55*sin(a)+offset*cos(a),64.18,-24+2.7*cos(a)-offset*sin(a),.75,1.73,.18,0x323532,0,0,-a)
  }
 }
 for(const x of [-9,-3,2]){
  block(x,57.8,-29.12,1.37,2,.157,0x425755)
  block(x,57.8,-29.23,.083,2,.07,honey)
  block(x,58.12,-29.23,1.37,.083,.07,plaster)
 }
 for(const s of [-1,1]){
  block(-14.6+2.55*s,60,-24,.24,2.42,1.28,0x22666c)
 }
 // Timber-framed glazed potting shed.
 block(9.8,54.1,-24.4,8.97,.84,7.41,0xa98c63)
 block(9.8,56.11,-24.4,8.92,3.18,7.24,0x619c9e)
 for(let i=0;i<=6;i++){
  const x=5.34+i*1.48
  for(const s of [-1,1]){
   block(x,56.03,-24.4+s*3.68,.13,3.48,.13,slate)
   block(x,58.52,-24.4+s*1.92,.17,.22,4.42,slate,0,-s*.425)
   if(i<6){
    block(x+.74,58.52,-24.4+s*1.92,1.37,.11,4.19,i%2?0xb2d9d4:0x8bc4ce,0,-s*.425)
    block(x+.74,56.67,-24.4+s*3.73,1.49,.105,.12,honey)
   }
  }
 }
 block(9.8,59.45,-24.4,9.33,.24,.21,0x725336)
 for(const xx of [5.36,14.24]){
  for(let i=0;i<8;i++)block(xx,57.79+i*.18,-24.4,.15,.21,7.28*(8-i)/8,0x478986)
 }
 // Small beehives on timber stands and pairs of wind-shaped cypresses.
 for(let i=0;i<7;i++){
  const u=7.1+i*2.7,z=-12+sin(i*.67)*1.5,h=ground(u,z)
  block(u,h+.25,z,1.15,.62,1.05,0x795332)
  for(let j=0;j<3;j++){
   block(u,h+.73+j*.37,z,1.24,.35,.99,[0xffd24b,0xf5eed5,0xa6c8c0][(i+j)%3])
   block(u,h+.719+j*.37,z+.504,.46,.072,.118,slate)
  }
  block(u,h+1.717,z,1.52,.184,1.32,0x805136,0,-.08)
 }
 function cypress(x,z,H){
  const h=ground(x,z)-.39
  block(x,h+H*.24,z,.395,H*.51,.43,0x593c2c)
  for(let i=0;i<18;i++){
   const k=i/18,a=i*2.399,w=H*(.166-k*.089),off=w*random()*.49
   block(x+sin(a)*off,h+H*(.264+.704*k),z+cos(a)*off,w,H*.326,w,[0x125052,0x195d47,0x286f54,0x639447][Math.floor(k*3.4+random()*.58)],random()*.22-.11,0,a,stone)
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)cypress(side*(19.8+1.6*sin(i)), -15-i*5,7+random()*6)
  for(let i=0;i<4;i++)cypress(side*8.6+4,-49-i*5,6+random()*5)
 }
 for(const [a,b] of [[-5,-25],[-14,-24],[10,-24]])distantObstacles.push([cx+a,cz+b,a===-14?70:66,6])
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 // Snow picks out the tile courses, the glass roofs, the tops of the hives
 // and the windward faces of the cypresses. Keep the panes and shutters clear.
 const manor=new T.MeshLambertMaterial({vertexColors:true})
 manor.onBeforeCompile=shader=>{
  shader.uniforms.manorSeason=seasonWeights
  shader.vertexShader='uniform vec4 manorSeason;\n'+shader.vertexShader
   .replace('#include <color_vertex>',`
    #include <color_vertex>
    float frost=smoothstep(.15,.83,normal.y);
    float green=smoothstep(.02,.07,vColor.g-vColor.r);
    float speck=.46+.2*sin(position.x*1.6)+.28*cos(position.z*3.1+position.y*4.5);
    vColor.rgb=mix(vColor.rgb,vec3(.16,.274,.123)+speck*vec3(.29,.103,.015),manorSeason.z*green*.6);
    vColor.rgb=mix(vColor.rgb,vec3(.756,.84,.926)+.145*speck,manorSeason.w*frost);
   `)
 }
 farm.add(new T.Mesh(geometry,manor))
 // Lay the furrows over the actual triangulated hillside. The two sides of each
 // crown have distinct violet tones so rows stay readable in the distance.
 const position=[],hues=[],tris=[],wind=[],rise=[],dust=new T.Color()
 function pt(x,z,dy,shade,light,sway){
  position.push(x,ground(x,z)+dy,-z)
  dust.set(shade).multiplyScalar(light)
  hues.push(dust.r,dust.g,dust.b)
  wind.push(sway)
  rise.push(Math.max(0,dy-.16))
 }
 function join(start,width){
  for(let i=0;i<width-1;i++){
   const j=start+i
   tris.push(j,j+1,j+width,j+1,j+width+1,j+width)
  }
 }
 function spool(u){
  const n=position.length/3
  const center=lane(u)
  pt(center-1.6,u,.16,0xddb876,.98+random()*.12,0)
  pt(center+1.6,u,.16,0xffdd97,.92+random()*.12,0)
  if(u> -13)join(n-2,2)
 }
 for(let z=-13;z<=72;z++)spool(z)
 for(const side of [-1,1]){
  for(let row=0;row<17;row++){
   let active=false
   const base=5.1+row*3.93
   const heather=[0xad91ea,0x9278df,0x8879d7,0xb785de,0x846cdc][Math.floor(random()*5)]
   for(let j=0;j<=198;j++){
    const z=-71+j*.714
    const spine=lane(z,base)
    const x=spine+side*base+row*.16*sin(z*.079-.21*row)
    const r2=(x/70)**2+(z/72)**2
    const nearHouse=z< -9&&z> -39&&Math.abs(x)<24
    const crossing=(z>22+.23*x&&z<25+.23*x)
    if(r2>1+.038*sin(.17*x+z*.15)||nearHouse||crossing){
     active=false;continue
    }
    const start=position.length/3
    const h=.66+.365*random()+.09*sin(x+z)
    const t=.7+.47*random()+.17*sin(z*.41+x*.51)+.085*cos(z+x)
    const spread=1.31+random()*.37
    for(const [w,y,col,lum] of [[-1,-.17,0x39464d,.91],[-.84,.566,0x5d508b,.73],[-.53,.89,heather,.84],[0,1.05,heather,1.34],[.62,.94,heather,1.08],[.9,.52,0x5b547e,.87],[1,-.17,0x4d635b,.72]]){
     pt(x+w*spread,z,y*h+random()*.158,col,t*lum,h*Math.max(0,y)*.048)
    }
    if(active)join(start-7,7)
    active=true
   }
  }
 }
 // Small tapered spikes interrupt the edges of the taller rows.
 const limit=position.length/3
 for(let i=172;i<limit;i+=7){
  const j=i+(random()<.58?4:2),x=position[j*3],z=-position[j*3+2],h=position[j*3+1]-ground(x,z)
  for(let s=0;s<3;s++){
   const a=x+.59*random()-.295,b=z+.425*random()-.2
   const y=h-.16,c=position.length/3
   pt(a-.064,b,y,0x664a97,.81,.065)
   pt(a+.071,b+.04,y,0x957ad9,.98,.065)
   pt(a-.12,b,y+.22+.23*random(),s===2?0xffd9ff:0xdec7ff,1.04,.126)
   tris.push(c,c+1,c+2)
  }
 }
 const field=new T.BufferGeometry()
 field.setAttribute('position',new T.Float32BufferAttribute(position,3))
 field.setAttribute('color',new T.Float32BufferAttribute(hues,3))
 field.setAttribute('sway',new T.Float32BufferAttribute(wind,1))
 field.setAttribute('rise',new T.Float32BufferAttribute(rise,1))
 field.setIndex(tris)
 // An irregular field of small, often paired dabs gives flower rows a
 // berry-coloured base and highlights. Mipmaps blend it to a wash at altitude.
 const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d')
 atlas.width=atlas.height=256
 ctx.fillStyle='#777';ctx.fillRect(0,0,256,256)
 for(let i=0;i<2750;i++){
  const x=random()*256,y=random()*256,light=Math.floor(24+random()*223)
  const length=3+random()*10
  ctx.fillStyle='rgb('+light+','+light+','+light+')'
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y-length)
  ctx.lineTo(x+4,y-length*.74);ctx.lineTo(x+2,y+2);ctx.fill()
 }
 const flowers=new T.CanvasTexture(atlas)
 flowers.wrapS=flowers.wrapT=T.RepeatWrapping
 const clock={value:0}
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.seconds=clock
  shader.uniforms.flowers={value:flowers}
  shader.uniforms.farmSeason=seasonWeights
  shader.fragmentShader='varying vec3 localSite;uniform sampler2D flowers;uniform vec4 farmSeason;'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uvMark=localSite.xz+localSite.y*vec2(.27,.64);
   float mass=texture2D(flowers,uvMark*.029).r;
   float bud=texture2D(flowers,uvMark*.13).r;
   float violet=step(.02,outgoingLight.b-outgoingLight.g);
   vec3 tint=mix(vec3(.26,.46,.54),vec3(1.,.72,1.12),smoothstep(.2,.8,mass));
   vec3 shade=mix(vec3(.24,.26,.81),vec3(1.05,.95,1.21),smoothstep(.08,.72,bud));
   vec3 spikes=vec3(.34,.21,.22)*smoothstep(.69,.91,bud)*smoothstep(.28,.65,mass);
   outgoingLight=mix(outgoingLight*(.73+.4*bud),outgoingLight*(tint+shade)*.55+spikes,violet);
   float value=dot(outgoingLight,vec3(.29,.48,.23));
   float growth=smoothstep(.19,.62,mass+.32*bud-.06);
   vec3 sage=mix(vec3(.033,.098,.061),vec3(.238,.465,.17),smoothstep(.01,.47,value+.089*growth));
   vec3 first=mix(sage,vec3(.715,.396,.854),smoothstep(.33,.86,value+.25*bud));
   vec3 dried=mix(vec3(.092,.044,.035),vec3(.821,.376,.071),smoothstep(.01,.74,value+.127*growth));
   vec3 snow=mix(vec3(.206,.305,.435),vec3(.924,.963,1.),smoothstep(.03,.683,value+.147*growth));
   vec3 growing=mix(outgoingLight,first,violet);
   vec3 cut=mix(outgoingLight,dried,violet*.926);
   vec3 frozen=mix(outgoingLight,snow,.53+.47*violet);
   outgoingLight=growing*farmSeason.x+outgoingLight*farmSeason.y+cut*farmSeason.z+frozen*farmSeason.w;
   #include <opaque_fragment>`)
  shader.vertexShader='varying vec3 localSite;uniform float seconds;uniform vec4 farmSeason;attribute float sway,rise;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localSite=position;
    float harvest=dot(farmSeason,vec4(.22,0.,.61,.71));
    transformed.y-=harvest*rise;
    transformed.x+=sway*(1.-harvest)*sin(.42*position.x+.38*position.z+1.76*seconds);
   `)
 }
 farm.add(new T.Mesh(field,mat))
 scene.add(farm)
 return (seconds,u)=>{
  farm.visible=u>.05&&Math.hypot(camera.position.x-cx,-camera.position.z-cz)<505
  clock.value=seconds
 }
}



