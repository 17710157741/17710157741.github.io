// Folded glider, warm red wingtips and narrow sunlit edges.
function paperGlider(){
 const g=new T.Group(),vertices=[],colors=[]
 function face(a,b,c,col){
  vertices.push(...a,...b,...c)
  const tint=new T.Color(col)
  for(const light of [1,.98,.85])colors.push(tint.r*light,tint.g*light,tint.b*light)
 }
 const tip=[0,.03,-.94],keel=[0,-.17,.48]
 for(const s of [-1,1]){
  const wing=[s*.79,.165,.49],fold=[s*.079,0,.32],middle=[0,.018,.245]
  const outer=[s*.622,.136,.185],inner=[s*.571,.114,.438]
  face(tip,outer,fold,s>0?0xffefc6:0xfff9df)
  face(outer,inner,fold,s>0?0xe5a16e:0xfcc187)
  face(outer,inner,wing,0xf14c28)
  face(tip,fold,keel,s>0?0xc55330:0xf7a450)
  face(tip,middle,fold,0xffdd94)
  face(tip,wing,[s*.77,.198,.46],0xffedb5)
 }
 const paper=new T.BufferGeometry()
 paper.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 paper.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.add(new T.Mesh(paper,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 return g
}
// A flock wheels above the meadow. Each bird glides between short beats.
function summerFlight(){
 const birds=new T.Group(),flock=[]
 const mat=new T.MeshBasicMaterial({color:0x274551,side:T.DoubleSide})
 for(let i=0;i<8;i++){
  const bird=new T.Group(),wings=[]
  for(const s of [-1,1]){
   const geo=new T.BufferGeometry()
   const p=[0,0,-.14,.3*s,.11,-.16,.33*s,.08,.08,0,0,-.14,.33*s,.08,.08,0,0,.26,.3*s,.11,-.16,.33*s,.08,.08,.75*s,0,.2]
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   const wing=new T.Mesh(geo,mat)
   bird.add(wing);wings.push(wing)
  }
  birds.add(bird);flock.push({bird,wings})
 }
 scene.add(birds)
 return (t,u)=>{
  birds.visible=u>.08
  flock.forEach(({bird,wings},i)=>{
   const a=t*.133+i*.097
   bird.position.set(12+35*sin(a)-i*1.1,14+i*.59+sin(2.5*a+i*4)*1.8,-86+24*cos(a)+cos(i*13.4)*7)
   bird.rotation.set(.04,-a-1.57,.16*sin(a))
   const flap=.055+.47*sin(t*9.2+i*1.8)*ease(1.8*sin(t*1.8+i*2))
   wings[0].rotation.z=-flap;wings[1].rotation.z=flap
   bird.scale.setScalar(ease(u*2))
  })
 }
}
// Petals retain their momentum when a wreath breaks apart.
function scatterPetals(){
 const count=64, shard=new T.OctahedronGeometry(1,0)
 const mesh=new T.InstancedMesh(shard,new T.MeshBasicMaterial(),count)
 const dummy=new T.Object3D(),origin=new T.Vector3(),dir=new T.Vector3()
 const bits=Array.from({length:count},(_,i)=>{
  mesh.setColorAt(i,new T.Color([0xffdb46,0xffef99,0xffae33,0xfffcdd][i%4]))
  return [6.283*i/count,Math.sin(i*31.15),Math.sin(i*3.48)]
 })
 mesh.frustumCulled=false;mesh.visible=false
 scene.add(mesh)
 let t=2
 return {
  launch(p,angle){origin.copy(p);dir.set(sin(angle),0,-cos(angle));t=0},
  step(dt){
   t+=dt
   mesh.visible=!studio.active&&t<1.46
   if(!mesh.visible)return
   bits.forEach(([a,k,w],i)=>{
    const b=a+t*(.84+w*.47),r=(1.74+.28*k)*(1-.59*ease(t/.68))+t*.46
    dummy.position.copy(origin).addScaledVector(dir,t*(3.25+2.5*w))
    dummy.position.x+=r*cos(b)*dir.z;dummy.position.z-=r*cos(b)*dir.x
    dummy.position.y+=r*sin(b)+t*(.64+k*.5)-t*t*.78
    dummy.rotation.set(3.82*t+a,7*t+w,b)
    dummy.scale.set(.078,.033,.014).multiplyScalar((1-.97*ease(t/1.46))*(1+w*.32))
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
   })
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}
// Two short vapour ribbons reveal turns when gliding quickly.
function wingVapour(){
 const length=23
 const dyes=[[.99,.97,.82],[.8,.51,1.],[1.,.51,.22],[.26,.84,1.]]
 const tracks=[-1,1].map(s=>{
  const positions=new Float32Array(length*6),uv=[],idx=[]
  for(let i=0;i<length;i++){
   uv.push(0,i/(length-1),1,i/(length-1))
   const k=i*2
   if(i>0)idx.push(k-2,k-1,k,k-1,k+1,k)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
   uniforms:{strength:{value:0},ink:{value:new T.Vector3()}},transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:'varying vec2 p; void main(){p=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform float strength;uniform vec3 ink;void main(){float core=sin(p.x*3.14159);float a=core*(1.-p.y)*strength;gl_FragColor=vec4(mix(ink,vec3(1.,.99,.89),.72*pow(max(0.,core),11.)),a);}'
  }))
  mesh.frustumCulled=false;scene.add(mesh)
  return {s,mesh,positions,path:[]}
 })
 let power=0,clock=0
 const point=new T.Vector3()
 return (plane,fast,dt)=>{
  const suit=phase==='play'?airPost.trail:0
  const amount=mailFlight.busy?0:suit?.85:fast?.61:0
  clock+=dt;power+=(amount-power)*(1-Math.exp(-dt*5))
  plane.updateMatrixWorld()
  for(const {s,mesh,positions,path} of tracks){
   point.set(s*.768,.165,.48).applyMatrix4(plane.matrixWorld)
   if(path.length&&path[0].point.distanceTo(point)>14)path.length=0
   path.unshift({point:point.clone(),time:clock})
   if(path.length>length)path.pop()
   mesh.visible=!studio.active&&power>.008&&path.length>1
   if(!mesh.visible)continue
   mesh.material.uniforms.strength.value=power
   mesh.material.uniforms.ink.value.fromArray(dyes[suit])
   for(let i=0;i<length;i++){
    const p=path[min(path.length-1,i)],age=clock-p.time
    const width=(suit?.045:.016)*max(0,1-age/(suit?.42:.25))
    for(let j=0;j<2;j++){
     const off=i*6+j*3
     positions[off]=p.point.x;positions[off+1]=p.point.y+(2*j-1)*width;positions[off+2]=p.point.z
    }
   }
   mesh.geometry.attributes.position.needsUpdate=true
  }
 }
}
