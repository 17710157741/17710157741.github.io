// The gardens on the two banks of the lane. Each species is one instanced
// mesh. Its local origin is at soil level, +z faces the bridge.
function buildHarvest(){
 let seed=60917
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 const {sin,cos,PI}=Math,tau=PI*2
 const groups=Array.from({length:4},()=>({root:new T.Group(),growth:{value:0},marks:[],models:[]}))
 const shape=new T.Object3D(),p=new T.Vector3(),axis=new T.Vector3(0,1,0),tint=new T.Color()
 const round=new T.SphereGeometry(1,14,9),bud=new T.IcosahedronGeometry(1,0)
 const tube=new T.CylinderGeometry(1,1,1,7),cone=new T.CylinderGeometry(.02,1,1,8)
 let points=[],inks=[]
 function point(v,color,shade=1){
  points.push(...v)
  tint.set(color)
  inks.push(tint.r*shade,tint.g*shade,tint.b*shade)
 }
 function face(a,b,c,color,shade=1){
  point(a,color,shade);point(b,color,shade);point(c,color,shade)
 }
 function tile(a,b,c,d,ink,shade=1){
  face(a,b,c,ink,shade);face(c,d,a,ink,shade)
 }
 function add(geo,col){
  shape.updateMatrix()
  const attr=geo.attributes.position,idx=geo.index
  for(let i=0;i<(idx?idx.count:attr.count);i++){
   p.fromBufferAttribute(attr,idx?idx.array[i]:i).applyMatrix4(shape.matrix)
   points.push(p.x,p.y,p.z)
   tint.set(col)
   inks.push(tint.r,tint.g,tint.b)
  }
 }
 function oval(x,y,z,w,h,d,c,geo=round,roll=0,tilt=0,turn=0){
  shape.position.set(x,y,z);shape.scale.set(w,h,d)
  shape.rotation.set(tilt,turn,roll,'YXZ')
  add(geo,c)
 }
 function rod(a,b,w,col,geo=tube){
  const delta=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a))
  shape.position.fromArray(a).addScaledVector(delta,.5)
  shape.scale.set(w,delta.length(),w)
  shape.quaternion.setFromUnitVectors(axis,delta.normalize())
  add(geo,col)
 }
 function species(index,breeze=0){
  const geo=new T.BufferGeometry(),garden=groups[index],list=[]
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(inks,3))
  geo.computeVertexNormals()
  points=[];inks=[]
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  material.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{growth:garden.growth,seconds:windClock,breeze:{value:breeze}})
   sh.vertexShader='uniform float growth,seconds,breeze;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
    vec2 bed=instanceMatrix[3].xz;
    float offset=.22*fract(dot(bed,vec2(.749,.427)));
    float k=smoothstep(offset,.78+offset,growth);
    vec3 transformed=position*k;
    transformed.x+=breeze*transformed.y*transformed.y*sin(dot(bed,vec2(.93,.51))+seconds*1.72);
   `)
  }
  garden.models.push({geo,list,material})
  return (x,z,scale,turn,shadow=0)=>{
   shape.position.set(x,0,-z);shape.scale.setScalar(scale)
   shape.rotation.set(0,turn,0);shape.updateMatrix()
   list.push(shape.matrix.clone())
   if(shadow)garden.marks.push([x,z,scale*shadow])
  }
 }
 // Upright folded leaves and six overlapping cup-shaped tepals.
 function blade(y,a,w,length,h,col,droop=0){
  const pt=(d,t,k)=>[d*sin(a)+t*cos(a),y+k,d*cos(a)-t*sin(a)]
  const base=pt(0,0,0),tip=pt(length,0,h-droop),mid=pt(.54*length,0,.8*h+.018)
  for(const s of [-1,1]){
   const edge=pt(length*.45,w*s,.66*h-.28*droop)
   face(base,edge,mid,col,.85);face(edge,tip,mid,col)
  }
 }
 const tulips=[]
 for(const [red,pink] of [[0xd83860,0xff8393],[0xff8167,0xffd0a6],[0xf5b626,0xffed81],[0xd478ae,0xffc7e5]]){
  rod([0,0,0],[0,.716,0],.017,0x559036)
  for(let j=0;j<4;j++)blade(.11*j,j*2.39,.084,.26,.55-j*.061,j%2?0x74ad48:0x438645)
  for(let j=0;j<6;j++){
   const a=j*PI/3,b=j%2?.86:1,h=j%2?.037:0
   const q=(d,t,y)=>[b*(sin(a)*d+cos(a)*t),y+.69,b*(cos(a)*d-sin(a)*t)]
   const base=q(.025,0,0),mid=q(.127,0,.133),tip=q(.092,0,.259+h)
   for(const s of [-1,1]){
    const edge=q(.083,s*.095,.135),lip=q(.069,s*.062,.222+h)
    face(base,edge,mid,red);tile(mid,edge,lip,tip,j%2?pink:red)
   }
  }
  tulips.push(species(0,.039))
 }
 // A ring of lanced petals surrounds a raised chocolate seed disc.
 rod([0,0,0],[0,1.63,0],.03,0x617b31)
 for(let i=0;i<8;i++)blade(.21+i*.161,2.4*i,.168,.52-i*.022,.132+.034*cos(i),i%2?0x71a532:0x428134,.22-.08*sin(i))
 const ray=(a,d,h)=>[d*cos(a),1.64+d*sin(a)*.954+h*.3,h*.954-d*sin(a)*.3]
 for(let i=0;i<21;i++){
  const a=i*tau/21,h=i%2?.027:-.017
  const base=ray(a,.124,0),tip=ray(a+.065,.291+r()*.053,h)
  for(const s of [-1,1])face(base,ray(a+.197*s,.226,h+.031),tip,s<0?0xffbe15:0xffe738)
 }
 // Two shallow slopes give the disk depth without a full sphere per flower.
 for(let j=0;j<16;j++){
  const a=j*tau/16,b=a+tau/16,u=ray(a,.178,.018),v=ray(b,.178,.018)
  const k=ray(a,.14,.061),l=ray(b,.14,.061)
  face(ray(0,0,-.074),u,v,j%2?0x8e8522:0x56661f)
  tile(u,v,l,k,0x6a4626);face(k,l,ray(0,0,.091),0x6e411e)
  face(k,l,ray(a+.19,.091,.081),j%2?0xb5721e:0xd08b2c)
  face(ray(a-.066,.063,.083),ray(a+.189,.063,.083),ray(a,.041,.088),0xb57836)
 }
 const sunflowers=species(1,.018)
 // The beds follow the curve of the wooden fences, with gaps at the gates.
 const beds=[[-4.15,24.45,7],[4.32,26.98,7],[-4.45,34.34,9],[4.51,38.2,6],
  [-3.76,47.87,6],[3.62,53.35,7],[-4.67,63.4,8],[6.9,68,7],
  [-23.8,53,6],[-20,58,8],[-41.5,53.6,6],[-11.2,46,5]]
 for(const [x,z,n] of beds){
  const s=Math.sign(x)
  for(let j=0;j<n;j++){
   const a=x+s*.32*sin(z*.259+j*.43),b=z+j*.72
   for(let i=-2;i<=2;i++){
    const k=(i+2+Math.floor(z))%4
    tulips[k](a+i*.366+r()*.19,b+r()*.28,.79+r()*.42,r()*tau,Math.abs(a)>10?.41:0)
    if(i!==-2&&j<n-1)tulips[k](a+i*.38-.04,b+.31+r()*.19,.73+r()*.36,r()*tau)
   }
   for(let i=-1;i<=1;i++){
    if(i&&r()<.21)continue
    const side=s*i
    sunflowers(a+i*.58+r()*.17,b+r()*.28,.87+.25*r()+.125*side,-.58*s+(r()-.5)*1.76,Math.abs(a)>10?.57:0)
   }
  }
 }
 // Furrowed squash with curved stems and leaves.
 const pumpkins=[]
 for(const [dark,light] of [[0xd65215,0xff8920],[0xd67a15,0xffb636],[0x9b4721,0xef681a]]){
  const rind=(i,j)=>{
   const a=tau*i/32,t=j*PI/8,R=sin(t)*(i%4?.51:.447)
   return [sin(a)*R,.366+.397*cos(t)-(j===0?.139:j===8?-.062:0),cos(a)*R]
  }
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
   tile(rind(i,j),rind(i+1,j),rind(i+1,j+1),rind(i,j+1),i%4===0?dark:light,1.07-j*.053)
  }
  rod([0,.631,0],[-.062,.845,.025],.068,0x75532a)
  rod([-.062,.84,.025],[-.165,.903,.028],.049,0x637332)
  blade(.782,1.27,.14,.356,.045,0x658033,.16)
  pumpkins.push(species(2))
 }
 // A twisted band at each end of a rolled bale. The cut straw follows
 // a spiral on the circular ends instead of a uniformly coloured disc.
 const baleEnd=(a,d,x)=>[x,.664+d*cos(a),d*sin(a)]
 for(let j=0;j<24;j++){
  const a=j*tau/24,b=a+tau/24
  tile(baleEnd(a,.68,-.813),baleEnd(b,.68,-.813),baleEnd(b,.68,.813),baleEnd(a,.68,.813),j%3?0xe8a842:0xffce6a)
  for(let i=0;i<13;i++){
   const t=a+.26*r(),x=(r()-.5)*1.6
   face(baleEnd(t,.686,x),baleEnd(t+.04,.686,x),baleEnd(t+.11+r()*.13,.688,x+.064-r()*.133),
    i%2?0xc27c29:0xffde87)
  }
  for(const x of [-.51,.51])tile(baleEnd(a,.692,x),baleEnd(b,.692,x),baleEnd(b,.692,x+.05),baleEnd(a,.692,x+.05),0x6d4c35)
  for(const x of [-.813,.813]){
   face(baleEnd(a,0,x),baleEnd(a,.68,x),baleEnd(b,.68,x),0xeeb452)
   for(let i=0;i<4;i++){
    const k=i*.15+.042+.15*j/24,t=x*1.007
    tile(baleEnd(a,k,t),baleEnd(b,k+.006,t),baleEnd(b,k+.045,t),baleEnd(a,k+.033,t),j%4?0xbb7826:0xd48b33)
   }
  }
 }
 const bale=species(2)
 for(const [x,z,a,size,n=0] of [[-4.1,26,-.34,1.06,7],[4.42,32,-.53,.91,4],[-4,43,.76,1.2,4],[3.47,54,-.58,.89],
    [-22,55,.26,1.27],[-23.34,56.7,.26,1.28],[-38.8,53,.84,1.13],[-38.05,51.43,.57,.97],[-13.43,44.1,.38,1.18]]){
  bale(x,z,size,a,1.28)
  for(let j=0;j<n;j++){
   const s=Math.sign(x)
   const px=x+s*(j<4?j*.78-1.11:(j-4)*.79-.91),pz=z-(j<4?1.12:1.75)+r()*.19
   pumpkins[(j+1)%3](px,pz,(j<4?.81:.61)+r()*.22,r()*tau,.69)
  }
 }
 // Two sizes of woolly hat and scarf on the snow figures.
 const figures=[]
 for(const [red,gold] of [[0xc73327,0xffbc41],[0x126272,0xff963e]]){
  const snow=0xfffbf3,coal=0x202c38
  oval(0,.494,0,.645,.642,.633,0xdbeaf0)
  oval(0,1.17,0,.482,.49,.453,0xeaf3fa)
  oval(0,1.806,0,.405,.414,.393,snow)
  for(const s of [-1,1]){
   oval(s*.147,1.853,.36,.042,.053,.027,coal,bud)
   oval(s*.237,1.761,.315,.054,.032,.019,0xf19678,bud,0,0,.71*s)
   const elbow=[s*.777,1.37,.083],end=[s*.998,1.64,.124]
   rod([s*.314,1.225,0],elbow,.039,0x754532)
   rod(elbow,end,.031,0x533a31)
   rod([s*.864,1.486,.1],[s*1.03,1.478,.129],.024,0x754532)
  }
  for(let i=-2;i<3;i++)oval(.069*i,1.657+i*i*.015,.367-.004*i*i,.018,.018,.019,coal,bud)
  for(let i=0;i<3;i++)oval(.034,1.327-.163*i,i===1?.451:.423,.049,.048,.042,coal,bud)
  rod([0,1.78,.349],[-.088,1.749,.772],.084,0xff872b,cone)
  oval(.04,2.15,0,.39,.295,.382,red,round,-.125)
  oval(.094,2.464,0,.118,.123,.114,snow)
  oval(.031,2.049,0,.437,.093,.426,red,tube,-.113)
  oval(.031,2.04,0,.443,.022,.43,gold,tube,-.113)
  oval(0,1.531,0,.407,.132,.401,red,round,.085)
  for(let i=0;i<9;i++){
   const x=-.22-.013*i
   oval(x,1.49-i*.066,.326+.063*sin(i*.36),.197,.084,.096,i===5||i===7?gold:red,box,-.17)
  }
  for(let i=0;i<5;i++)oval(-.405+.04*i,.895,.34,.023,.09,.024,red,box,.041*i)
  figures.push(species(3))
 }
 // Windblown branch skirts with an uneven mantle of snow.
 oval(0,.36,0,.116,.75,.115,0x734732,tube)
 for(let k=0;k<5;k++)for(let i=0;i<11;i++){
  const a=tau*i/11+k*2.42,b=a+tau/11
  const span=1.03-.157*k,h=.54+.48*k
  const tip=[0,h+1.01,0],q=(t,d,y)=>[sin(t)*span*d,h+y,cos(t)*span*d]
  const pts=[q(a,1,0),q((a+b)*.5,.971,-.164),q(b,1,0)]
  for(let j=0;j<2;j++)face(tip,pts[j],pts[j+1],j?0x265749:0x163c3a)
  const y=.16+.25*r(),d=1.083-y
  face([0,h+1.126,0],q(a,d,y),q(b,d+.116,y-.082),i%2?0xd4e7f2:0xf5fcff)
 }
 const spruce=species(3)
 for(const [x,z,k,hats] of [[-4.04,25.17,1.03,'pair'],[4.41,33.84,.77,'red'],[-4.28,49.34,.83,'blue'],
   [-23.88,55.06,1.08,'red'],[-39,52,.87,'blue'],[3.39,61.65,.86,'']]){
  const s=Math.sign(x)
  if(hats==='pair'||hats==='red')figures[0](x,z,k,-s*.55,1.19)
  if(hats==='pair'||hats==='blue')figures[1](x+s*1.22*k,z-.63*k,k*.63,-s*.84,.98)
  spruce(x+1.11*s,z+1.83,1.056*k,.23,1.27)
  spruce(x+2.01*s,z+.98,.695*k,.72,1.31)
 }
 for(const garden of groups){
  for(const {geo,list,material} of garden.models){
   const mesh=new T.InstancedMesh(geo,material,list.length)
   list.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.computeBoundingSphere()
   garden.root.add(mesh)
  }
  // Baked sunlight cannot cast shadows for temporary props. A soft patch
  // under the contact point keeps heavier objects seated as they emerge.
  if(garden.marks.length){
   const mat=new T.ShaderMaterial({
    uniforms:{growth:garden.growth},transparent:true,depthWrite:false,
    vertexShader:`
     uniform float growth;
     varying vec2 mark;
     void main(){
      mark=position.xy;
      vec2 bed=instanceMatrix[3].xz;
      float offset=.22*fract(dot(bed,vec2(.749,.427)));
      float k=smoothstep(offset,.78+offset,growth);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(k*position,1.);
     }`,
    fragmentShader:`
     varying vec2 mark;
     void main(){gl_FragColor=vec4(.078,.102,.164,.51*(1.-smoothstep(.19,1.,length(mark))));}`
   })
   const pad=new T.InstancedMesh(new T.PlaneGeometry(2,2),mat,garden.marks.length)
   garden.marks.forEach(([x,z,k],i)=>{
    shape.position.set(x,.023,-z);shape.scale.set(k,k*.85,1);shape.rotation.set(-PI/2,0,0)
    shape.updateMatrix();pad.setMatrixAt(i,shape.matrix)
   })
   garden.root.add(pad)
  }
  scene.add(garden.root)
 }
 return (t,u)=>{
  const c=camera.position
  const nearby=ease((178-Math.hypot(c.x+12,c.y,c.z+46))/50)*ease((u-.16)*2)
  groups.forEach((g,i)=>{
   g.growth.value=nearby*seasonWeights.value.getComponent(i)
   g.root.visible=g.growth.value>.0001
  })
 }
}
