// A nine-span viaduct around the spur east of the pass. Distances along the
// railway are in metres of arc length, positive offsets face the meadow.
function railClearance(a,c,altitude,floor){
 const distance=Math.hypot(a-190,480-c),gap=abs(distance-210)
 if(gap>32)return floor
 const s=210*Math.atan2(a-190,480-c)
 if(s< -211||s>223)return floor
 const portal=abs(s)>156
 const arch=s-36*Math.round(s/36)
 // At low altitude the slipstream draws both wings clear of the masonry.
 if(!portal&&altitude<65){
  const width=Math.sqrt(13*13-Math.max(0,altitude-54)**2)
  const shift=(clamp(arch,width)-arch)*ease((21-gap)/16)
  if(shift){
   x=190+distance*sin((s+shift)/210)
   z=480-distance*cos((s+shift)/210)
  }
  return floor
 }
 const end=max(-186-s,s-198,0)
 const roof=portal?89:85
 return max(floor,roof*ease((32-gap)/26)*ease((25-end)/17))
}
function buildRail(){
 const radius=210,level=76,stonework=new T.Group()
 const at=(s,h,o=0)=>[190+(radius+o)*Math.sin(s/radius),h,-480+(radius+o)*Math.cos(s/radius)]
 let state=507
 const random=()=>((state=state*16807%2147483647)/2147483647)
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const cube=new T.BoxGeometry().toNonIndexed(),round=new T.CylinderGeometry(.5,.5,1,14).toNonIndexed()
 const wheel=round.clone().rotateX(Math.PI/2)
 let points=[],colors=[]
 const color=new T.Color(),matrix=new T.Matrix4(),v=new T.Vector3(),euler=new T.Euler()
 function shade(hex,count){
  color.set(hex)
  for(let i=0;i<count;i++) colors.push(color.r,color.g,color.b)
 }
 function block(x,y,z,w,h,d,c,rotation=0,geom=cube,rz=0){
  matrix.makeRotationFromEuler(euler.set(0,rotation,rz,'YXZ')).scale(v.set(w,h,d)).setPosition(x,y,z)
  const p=geom.getAttribute('position')
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix)
   points.push(v.x,v.y,v.z)
  }
  shade(c,p.count)
 }
 function masonry(s,h,o,w,t,d,c){
  block(...at(s,h,o),w,t,d,c,s/radius)
 }
 function panel(a,b,c,d,hex){
  points.push(...a,...b,...c,...a,...c,...d)
  shade(hex,6)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  points=[];colors=[]
  return new T.Mesh(g,material)
 }
 const blocks=[0xb89777,0xc3a17d,0xc6ac88,0xb58c6a,0xd1ae8d,0xb29478]
 const stone=()=>blocks[Math.floor(random()*blocks.length)]
 const slate=0x5c5b54,steel=0x394550,cream=0xf6dfb4
 for(let i=-4;i<=4;i++){
  const center=36*i
  for(let j=0;j<25;j++){
   const point=(k,r,d)=>at(center+r*Math.cos(Math.PI*k/25),55+r*Math.sin(Math.PI*k/25),d)
   const top=(k,d)=>at(center+17*Math.cos(Math.PI*k/25),74.3,d)
   // Barrel vault and dressed limestone voussoirs, with larger keystones.
   panel(point(j,15,-3.3),point(j,15,3.3),point(j+1,15,3.3),point(j+1,15,-3.3),j%3===0?0x65585a:0x73605c)
   for(const side of [-1,1]){
    const face=3.12*side,rim=3.3*side
    panel(point(j,16.9,face),top(j,face),top(j+1,face),point(j+1,16.9,face),0xb6977d)
    const outer=j===12?18:17
    panel(point(j,15,rim),point(j,outer,rim),point(j+1,outer,rim),point(j+1,15,rim),j===12?cream:j%2?0xd1ad88:0xe9ceac)
    panel(point(j,outer,rim),point(j,outer,face),point(j+1,outer,face),point(j+1,outer,rim),0x897360)
    if(j%2===0)panel(point(j,15,rim+side*.01),point(j,17,rim+side*.01),point(j+.048,17,rim+side*.01),point(j+.048,15,rim+side*.01),0x776659)
   }
  }
 }
 for(let s=-162;s<=162;s+=36){
  const [x,,z]=at(s,0)
  const base=Math.min(54,terrain(x,-z)-10)
  const full=55-base
  masonry(s,base+full*.5,0,6,full,6.6,0xb2937c)
  masonry(s,64.6,0,2.1,19.3,6.32,0xc7ab92)
  masonry(s,55,0,6.65,1.43,7.05,0xe5ccab)
  masonry(s,54,0,6.5,.57,6.95,0x806860)
  for(const side of [-1,1]){
   for(let j=0;j<full-2;j+=1.38){
    const y=52.8-j
    masonry(s,y,side*3.302,5.9,.12,.02,0x8e7564)
    for(let k=0;k<2;k++)masonry(s+2.55*(random()-.5)+k*.97,y-.66,side*3.316,.56+random()*1.34,.9,.025,stone())
   }
   masonry(s,64.7,3.24*side,2.48,18.55,.29,0x927966)
   masonry(s,64.7,3.41*side,1.92,18.55,.09,0xccab85)
   masonry(s,73.6,3.43*side,2.94,.76,.44,0xf2dab4)
  }
 }
 for(const side of [-1,1]){
  const end=side<0?-186:198
  for(let s=162;s<Math.abs(end);s+=3){
   masonry(side*(s+1.5),39,0,3.13,71,6.6,0xad8d70)
  }
  // Twin stone portals. The cuttings extend into the existing hillside.
  for(const z of [-1,1]){
   masonry(end,58,4.14*z,11,52,2.25,slate)
   masonry(end-side*5.8,80,4*z,.93,8,2.42,0xdcd1aa)
  }
  masonry(end,84.2,0,12,2.93,11,slate)
  masonry(end,85.8,0,12.6,.6,11.67,0xd2c6af)
  masonry(end-side*5.86,83.4,0,1.16,1.41,10,0xe8cda4)
  masonry(end+side*.8,79.7,0,1,8.35,7,0x18202b)
 }
 for(let s=-186;s<198;s+=3){
  masonry(s+1.5,74.55,0,3.13,.91,7.11,0xf0d4ad)
  masonry(s+1.5,75.32,0,3.14,.86,6.74,slate)
  for(const side of [-1,1]){
   masonry(s+1.5,75.86,side*1.14,3.06,.22,.21,steel)
   masonry(s+1.5,76.66,side*3.16,3.09,.15,.15,steel)
   masonry(s,76.15,side*3.16,.16,1.34,.18,steel)
  }
  for(const j of [.28,1.37,2.44])masonry(s+j,75.77,0,.33,.13,3.5,0x765844)
 }
 stonework.add(finish());scene.add(stonework)
 const cars=[]
 for(let i=0;i<5;i++){
  const red=0xc33028,roof=0x283443
  block(0,1.26,0,13,.63,4,0x303038)
  for(const side of [-1,1]){
   for(const x of [-5,-3.25,3.25,5]){
    block(x,.77,side*1.34,1.57,1.57,.63,roof,0,wheel)
    block(x,.77,side*1.68,1.22,1.22,.13,red,0,wheel)
    block(x,.77,side*1.77,.4,.4,.1,cream,0,wheel)
   }
   block(0,1.63,side*2.03,12.8,.22,.14,0xffcb6b)
  }
  if(i){
   block(0,3,0,12.4,3.28,3.94,red)
   block(0,4.83,0,12.82,.52,4.23,roof)
   block(0,5.18,0,12.23,.33,3.46,0x586371)
   for(const side of [-1,1]){
    block(0,3.47,side*1.98,12.25,1.8,.07,cream)
    for(let k=-3;k<=3;k++){
     block(k*1.63,3.47,side*2.04,1.27,1.42,.09,0x1d3c4e)
     block(k*1.63,3.94,side*2.1,1.19,.33,.05,0x6bb2bd)
    }
   }
  }else{
   block(-4.3,3.28,0,3.5,3.55,4,red)
   block(-4.3,5.14,0,4.14,.54,4.33,roof)
   for(const side of [-1,1]){
    block(-4.34,3.92,side*2.05,2.33,1.72,.1,cream)
    block(-4.34,3.92,side*2.13,2.06,1.5,.1,steel)
   }
   block(1.41,2.94,0,2.94,8.28,2.94,red,0,round,Math.PI/2)
   for(let x=-2;x<6;x+=1.82)block(x,2.94,0,3.04,.23,3.04,0xffc954,0,round,Math.PI/2)
   block(4.4,5.06,0,1.08,2,1.08,roof,0,round)
   block(4.4,6.04,0,1.59,.48,1.59,roof,0,round)
   block(5.58,2.94,0,2.73,.54,2.73,roof,0,round,Math.PI/2)
   block(5.91,3.22,0,.8,.42,.8,0xffdf8d,0,round,Math.PI/2)
  }
  cars.push(finish())
 }
 for(const car of cars)scene.add(car)
 const steam=new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  vertexShader:`
   varying vec2 coord;
   void main(){
    vec4 center=modelViewMatrix*instanceMatrix[3];
    coord=position.xy;
    center.xy+=coord*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 coord;
   void main(){
    float r=length(coord)+.044*sin(8.*coord.x-11.*coord.y)+.066*cos(9.*coord.x+6.*coord.y);
    float density=1.-smoothstep(.15,1.,r);
    gl_FragColor=vec4(1.,.985,.935,.29*density);
   }`
 })
 const puffs=new T.InstancedMesh(new T.PlaneGeometry(2,2),steam,32)
 scene.add(puffs);puffs.frustumCulled=false
 const o=new T.Object3D()
 return t=>{
  const active=Math.hypot(camera.position.x-190,camera.position.z+270)<688
  stonework.visible=puffs.visible=active
  // Each leg starts and ends inside a cutting, so the turn is hidden.
  const leg=Math.floor(t/24),dir=leg%2===0?1:-1
  const head=dir*((t-leg*24)*23-276)+6
  cars.forEach((car,i)=>{
   const s=head-dir*13.4*i
   car.visible=active&&s>-186&&s<198
   car.position.set(...at(s,level));car.rotation.y=s/radius+(dir<0?Math.PI:0)
  })
  for(let i=0;i<puffs.count;i++){
   const age=(i/puffs.count+t*.43)%1
   const s=head+dir*(4.4-age*45)
   const scale=(s<-178||s>190||head<-181||head>197)?0:Math.pow(Math.sin(Math.PI*age),.56)*(4.7+1.6*Math.cos(i*13.4))
   o.position.set(...at(s,level+6.6+age*14+age*2.5*Math.sin(i*28.5),age*2.5+Math.sin(age*12)*1.16))
   o.rotation.set(i,age,i*.76)
   o.scale.set(scale*1.38,scale,scale);o.updateMatrix();puffs.setMatrixAt(i,o.matrix)
  }
  puffs.instanceMatrix.needsUpdate=true
 }
}

