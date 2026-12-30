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
