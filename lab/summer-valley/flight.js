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
 const sheet=[]
 for(let i=0;i<vertices.length;i+=3)sheet.push(.5+vertices[i]/1.58,1-(vertices[i+2]+.94)/1.43)
 paper.setAttribute('uv',new T.Float32BufferAttribute(sheet,2))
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
// World-space ribbons run along the paths of the two wingtips. Measure
// distance as well as age so the marks stay legible at sprint speed.
function wingVapour(){
 const length=42
 const shared={strength:{value:0},ink:{value:new T.Vector3()},edge:{value:new T.Vector3()},kind:{value:0},clock:{value:0}}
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
   uniforms:shared,transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:'varying vec2 p; void main(){p=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:`
    varying vec2 p;uniform float strength,kind,clock;uniform vec3 ink,edge;
    void main(){
     float x=p.x*2.-1.,d=abs(x),t=p.y*36.-clock*10.;
     float a=1.-smoothstep(.07,1.,d);
     vec3 col=mix(ink,edge,p.y*.82+.16*sin(t));
     if(kind==4.){
      col=.62+.38*cos(vec3(0.,-2.,-4.)+p.x*5.31);
      a=1.-smoothstep(.76,1.,d);
     }else if(kind==6.){
      col=mix(ink,edge,d);
      a*=.69+.31*sin(1.7*t+x*5.);
     }else if(kind==9.){
      col=mix(ink,edge,.5+.5*sin(t*.71+x*6.));
      a*=.61+.39*cos(11.*x-t*.66);
     }else if(kind==10.){
      col=mix(edge,ink,.56*smoothstep(.72,.86,d));
      a=(1.-smoothstep(.72,.87,d))*(.77+.22*cos(t*3.+x*14.));
     }else if(kind>=5.)a*=.27;
     else col=mix(col,vec3(1.,.96,.79),.72*pow(a,9.));
     gl_FragColor=vec4(col,a*(1.-p.y)*strength);
    }`
  }))
  mesh.frustumCulled=false;scene.add(mesh)
  return {s,mesh,positions,path:[],sequence:0}
 })
 let power=0,clock=0,prev=-2
 const point=new T.Vector3(),spot=new T.Vector3(),q=new T.Object3D()
 const sparks=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  uniforms:shared,transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   varying vec2 p;varying float seed;
   void main(){
    p=uv*2.-1.;seed=fract(float(gl_InstanceID)*.391);
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 p;varying float seed;uniform float kind,strength;uniform vec3 ink,edge;
   void main(){
    vec2 v=abs(p);float d=length(p);
    if(kind==5.)d+=.44*smoothstep(.37,.99,p.y)*(1.-v.x);
    if(kind==6.)d=length(vec2(p.x*2.7,p.y));
    if(kind==7.)d=abs(p.x)*1.6+abs(p.y);
    if(kind==8.)d+=5.*v.x*v.y;
    gl_FragColor=vec4(mix(mix(ink,edge,seed),vec3(1.),.43*(1.-d)),strength*(1.-smoothstep(.68,1.,d)));
   }`
 }),60)
 sparks.frustumCulled=false;scene.add(sparks)
 function toRGB(v,hex){v.set((hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255)}
 return (plane,fast,dt)=>{
  const suit=phase==='play'?airPost.trail:0
  const thrust=typeof boostPower==='number'?boostPower:fast?1:0
  const amount=mailFlight.busy||suit<0?0:suit?.97:fast?.76:0
  if(prev!==suit){
   prev=suit;shared.kind.value=suit
   const colors=trailInks[max(0,suit)]
   toRGB(shared.ink.value,parseInt(colors[1].slice(1),16))
   toRGB(shared.edge.value,parseInt(colors[2].slice(1),16))
   power=0
   tracks.forEach(t=>t.path.length=0)
  }
  clock+=dt;power+=(amount-power)*(1-Math.exp(-dt*5))
  shared.clock.value=clock;shared.strength.value=power
  let count=0
  plane.updateMatrixWorld()
  for(const track of tracks){
   const {s,mesh,positions,path}=track
   point.set(s*.768,.165,.48).applyMatrix4(plane.matrixWorld)
   const gap=path.length?path[0].point.distanceTo(point):0
   if(gap>max(16,dt*250)||studio.active)path.length=0
   const start=path[0]
   const steps=start?min(20,max(1,Math.ceil(gap/.27))):1
   for(let j=1;j<=steps;j++){
    const node=path.length>=length?path.pop():{point:new T.Vector3()}
    if(start)node.point.lerpVectors(start.point,point,j/steps)
    else node.point.copy(point)
    node.time=clock-dt*(1-j/steps)
    node.sample=track.sequence++%2===0
    path.unshift(node)
   }
   mesh.visible=!studio.active&&power>.008&&path.length>1
   if(!mesh.visible)continue
   let distance=0
   for(let i=0;i<length;i++){
    const p=path[min(path.length-1,i)],age=clock-p.time
    if(i>0&&i<path.length)distance+=path[i-1].point.distanceTo(p.point)
    const fade=max(0,1-age/(suit?.65:.33)-distance*.129)
    const size=[.044,.065,.065,.065,.144,.044,.128,.077,.059,.169,.087][suit]
    const width=size*fade*(1+thrust*.28)
    const arc=suit===9?.15*sin(distance*5-clock*4+s)*min(1,distance):0
    if(suit>=5&&suit<=8&&i<path.length&&p.sample&&fade>.03&&distance>.03){
     const seed=p.time*43+s*8,scale=(.061+sin(seed)**2*.052)*Math.sqrt(fade)
     spot.copy(p.point)
     spot.x+=.37*sin(seed)*min(distance,1.3)
     spot.y+=.34*cos(seed*2.4)*min(distance,1.3)-age*.51
     q.position.copy(spot);q.quaternion.copy(camera.quaternion)
     q.rotateZ(seed+age*7);q.scale.setScalar(scale)
     if(suit===5)q.scale.x*=.71
     q.updateMatrix();sparks.setMatrixAt(count++,q.matrix)
    }
    for(let j=0;j<2;j++){
     const off=i*6+j*3
     const offY=(2*j-1)*width+arc
     positions[off]=p.point.x+camera.matrixWorld.elements[4]*offY
     positions[off+1]=p.point.y+camera.matrixWorld.elements[5]*offY
     positions[off+2]=p.point.z+camera.matrixWorld.elements[6]*offY
    }
   }
   mesh.geometry.attributes.position.needsUpdate=true
  }
  sparks.count=count;sparks.visible=count>0
  if(count)sparks.instanceMatrix.needsUpdate=true
 }
}
