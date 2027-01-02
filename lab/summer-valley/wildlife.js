// North is positive z in flight coordinates. Every tracking point is attached
// to the chest, including when a rabbit leaves the ground.
const wildlifeScenes=[
 {id:'rabbit',name:'花径跳兔',point:[.92,1.02,24.8],spot:[1.14,.46,27.9],mode:0,fov:36,range:15,season:0,hint:'等小兔跃过花径'},
 {id:'fox',name:'林间赤狐',point:[-21,1.18,81.7],spot:[-21.23,.78,86],mode:1,fov:38,range:28,season:2,hint:'等赤狐探出头来'},
 {id:'duck',name:'湖湾野鸭',point:[-51.2,.72,1106],spot:[-53,-.42,1112],mode:3,fov:34,range:32,season:1,hint:'等野鸭游过晨光'},
 {id:'goat',name:'雪岭岩羊',point:[-84.2,314.8,657.3],spot:[-87,314.12,663],mode:0,fov:36,range:43,season:3,hint:'寻找山脊上的弯角'}
]

function buildWildlife(){
 const V=T.Vector3,pi=Math.PI,{sin,cos}=Math,sides=[-1,1]
 const coal=0x251d25,ivory=0xfff3db,dusk=0x643a32
 const habitats=[],fur=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const bit=new T.Object3D(),color=new T.Color(),local=new V()
 const shadowPlane=new T.PlaneGeometry(1,1).rotateX(-pi/2)
 const cloth=document.createElement('canvas')
 cloth.width=cloth.height=64
 const pen=cloth.getContext('2d'),wash=pen.createRadialGradient(32,32,1,32,32,32)
 for(const [x,a] of [[0,.78],[.52,.47],[1,0]])wash.addColorStop(x,'rgba(22,27,42,'+a+')')
 pen.fillStyle=wash;pen.fillRect(0,0,64,64)
 const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cloth),transparent:true,depthWrite:false,opacity:.81})
 const balls=[new T.SphereGeometry(1,8,6),new T.SphereGeometry(1,14,10)]
 function group(id){
  const root=new T.Group(),track=[],steps=[],site=wildlifeScenes.find(a=>a.id===id)
  root.name=id;scene.add(root)
  studio.track(id,track)
  habitats.push({root,steps,center:new V(site.spot[0],site.spot[1],-site.spot[2])})
  return {root,track,steps}
 }
 // Assemble all the articulated volumes of an individual in one draw.
 function model(zone,length,width){
  const pts=[],inks=[],ice=[],tris=[],boneIds=[],strength=[],joints=[]
  function joint(parent,x=0,y=0,z=0){
   const b=new T.Bone()
   b.slot=joints.length;joints.push(b)
   if(parent)parent.add(b)
   b.position.set(x,y,z);return b
  }
  const base=joint()
  function push(part,v,c){
   pts.push(v.x,v.y,v.z)
   const seasonal=Array.isArray(c)
   color.set(seasonal?c[0]:c);inks.push(color.r,color.g,color.b)
   if(seasonal)color.set(c[1])
   ice.push(color.r,color.g,color.b)
   boneIds.push(part.slot,0,0,0);strength.push(1,0,0,0)
  }
  function oval(b,x,y,z,w,h,d,c,roll=0,turn=0,taper=0){
   const geo=balls[+(w+h+d>.28)],start=pts.length/3,vertex=geo.attributes.position
   bit.position.set(x,y,z);bit.rotation.set(0,turn,roll,'YXZ')
   bit.scale.set(w,h,d);bit.updateMatrix()
   for(let i=0;i<vertex.count;i++){
    local.fromBufferAttribute(vertex,i)
    const k=1+local.x*taper
    local.y*=k;local.z*=k
    push(b,local.applyMatrix4(bit.matrix),c)
   }
   for(const i of geo.index.array)tris.push(i+start)
  }
  // Loft variable profiles in x,y, with depth along the transverse axis.
  function loft(b,profile,c,n=10){
   for(let i=0;i<profile.length;i++){
    const [x,y,z,ry,rz]=profile[i]
    const before=profile[Math.max(0,i-1)],after=profile[Math.min(i+1,profile.length-1)]
    const a=Math.atan2(after[1]-before[1],after[0]-before[0])
    const offset=pts.length/3
    for(let j=0;j<n;j++){
     const v=cos(j*2*pi/n),w=sin(j*2*pi/n)
     local.set(x-ry*v*sin(a),y+ry*v*cos(a),z+w*rz)
     push(b,local,typeof c==='function'?c(i,v,w):c)
     if(!i)continue
     const p=offset+j,q=offset+(j+1)%n
     tris.push(p-n,q-n,p,p,q-n,q)
    }
   }
  }
  function eyes(b,x,y,z,r){
   for(const s of sides){
    oval(b,x,y,s*z,r,r*1.07,r*.62,coal)
    oval(b,x+.28*r,y+.36*r,s*(z+.54*r),r*.21,r*.21,r*.14,0xffffff)
   }
  }
  function finish(move){
   const g=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(inks,3)
   g.setIndex(tris)
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   g.setAttribute('color',attr)
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(boneIds,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(strength,4))
   g.computeVertexNormals()
   const mesh=new T.SkinnedMesh(g,fur)
   mesh.add(base)
   mesh.bind(new T.Skeleton(joints,joints.map(()=>new T.Matrix4())),new T.Matrix4())
   mesh.frustumCulled=false;zone.root.add(mesh);zone.track.push(mesh)
   const shade=new T.Mesh(shadowPlane,shadowMat);zone.root.add(shade)
   let last=-1
   const seasonal=inks.some((c,i)=>c!==ice[i])
   function place(x,y,z,bearing,size,lift,ground=y){
    mesh.rotation.y=bearing;mesh.scale.setScalar(size)
    mesh.position.set(x,y+size*lift,-z)
    shade.rotation.y=bearing;shade.scale.set(length*size,1,width*size)
    shade.position.set(x,ground+.016,-z)
    return shade
   }
   zone.steps.push(t=>{
    const f=seasonWeights.value.w
    if(seasonal&&Math.abs(f-last)>.003){
     for(let i=0;i<inks.length;i++)attr.array[i]=inks[i]+f*(ice[i]-inks[i])
     attr.needsUpdate=true;last=f
    }
    move(t,place)
   })
  }
  return {base,joint,oval,loft,eyes,finish}
 }
 const rabbits=group('rabbit')
 function rabbit(x,z,size,k){
  const {base,joint,oval,loft,eyes,finish}=model(rabbits,1.15,.66)
  const tan=k?[0xc9996b,0xf6f2e3]:[0xad7c5b,0xd3dce2],pale=k?[0xffddaa,ivory]:[0xe9c9ad,ivory]
  const head=joint(base,.21,.103),ears=[],paws=[]
  oval(base,-.045,0,0,.313,.208,.172,tan,-.19,0,-.16)
  oval(base,.084,-.062,0,.204,.149,.153,pale,.28)
  oval(base,-.345,.025,0,.083,.086,.084,ivory)
  oval(head,.046,.017,0,.177,.167,.154,tan,-.06,0,-.05)
  for(const a of sides){
   const ear=joint(head,.008,.149,a*.064)
   ears.push(ear)
   oval(ear,-.025,.148,0,.047,.186,.057,tan,.166)
   oval(ear,.007,.16,0,.023,.139,.04,0xf2a493,.166)
   oval(ear,-.056,.301,0,.029,.044,.038,dusk,.16)
   oval(head,.163,-.043,a*.06,.089,.073,.072,pale)
   oval(head,.15,.103,a*.086,.044,.015,.022,pale,-.39)
   oval(base,-.159,-.062,a*.088,.147,.171,.098,tan,.38)
   const front=joint(base,.137,-.074,a*.093),back=joint(base,-.214,-.155,a*.111)
   oval(front,.026,-.074,0,.051,.115,.049,pale,.23)
   oval(front,.075,-.167,0,.088,.042,.054,ivory)
   oval(back,.085,-.082,.0,.155,.05,.059,pale)
   paws.push([front,back])
  }
  eyes(head,.151,.033,.119,.034)
  oval(head,.241,-.006,0,.024,.021,.029,0x964f52)
  oval(head,.204,-.083,0,.046,.04,.055,ivory)
  finish((t,place)=>{
   const cycle=t+k*4.29
   const p=(cycle%8)/4,q=p%1
   const edge=ease(q*2.35),flight=sin(pi*edge)
   const pos=(p<1?edge:1-edge)-.5
   const turn=(p<1?0:1)+(p<1?1:-1)*ease((q-.73)/.26)
   const facing=(turn-.5)*(-pi+.6)-pi/2
   place(x+pos*.445,0,z+.11*sin(p*pi),facing,size,.282+flight*.285)
   base.rotation.z=.273*sin(2*pi*edge)
   head.rotation.set(0,.29*sin(cycle*1.76)-.22,-.13+.182*cos(cycle*3.4)-.51*ease((q-.42)*7)*ease((.8-q)*9),'YXZ')
   ears.forEach((b,i)=>b.rotation.set((i?1:-1)*(.22+.12*cos(cycle*2)),-.36,.127+.61*flight+.29*Math.pow(Math.max(0,sin(cycle*4+i)),10)))
   for(const [front,back] of paws){front.rotation.z=.75*flight;back.rotation.z=-1.38*flight}
  })
 }
 rabbit(.61,27.76,.93,0);rabbit(1.79,28.28,.78,1)
 const foxes=group('fox')
 function fox(x,z,size,k){
  const {base,joint,oval,loft,eyes,finish}=model(foxes,2.4,.94)
  const rust=[0xdf5c1f,0xd98743],gold=[0xff8a30,0xf1ad69],black=0x38252b
  const head=joint(base,.38,.237),tail=joint(base,-.48,.055),ears=[]
  loft(base,[[-.55,0,0,.04,.037],[-.44,0,0,.192,.157],[-.29,.007,0,.204,.169],[-.05,0,0,.174,.151],[.25,-.016,0,.203,.157],[.378,.04,0,.163,.136],[.414,.14,0,.103,.119]],(j,b)=>b<-.68?ivory:b>.33?rust:gold,14)
  oval(base,.299,.058,0,.19,.272,.157,rust,-.27)
  oval(base,.408,.021,0,.138,.232,.144,ivory,-.27)
  loft(tail,[[0,0,0,.051,.053],[-.13,-.09,0,.096,.088],[-.37,-.258,0,.162,.151],[-.574,-.303,0,.15,.124],[-.731,-.281,0,.114,.11],[-.89,-.21,0,.08,.08],[-1.064,-.096,0,0,0]],j=>j>3?ivory:rust,14)
  loft(head,[[-.176,.022,0,.067,.067],[-.092,.013,0,.182,.148],[.06,.02,0,.207,.19],[.165,-.002,0,.139,.127],[.259,-.034,0,.091,.091],[.373,-.062,0,.055,.057]],(j,b)=>b<-.28?ivory:b>.54?rust:gold,16)
  for(const s of sides){
   const ear=joint(head,-.011,.105,.114*s);ears.push(ear)
   loft(ear,[[.015,-.03,0,.065,.09],[0,.089,.024*s,.069,.081],[-.02,.205,.065*s,.033,.041],[-.016,.26,.073*s,0,0]],(i,b,w)=>i>1?black:b<-.6?0xffbe94:b<0?ivory:rust)
   oval(head,.06,-.061,s*.138,.163,.078,.072,ivory,.18,s*.32,.19)
   oval(head,.132,.093,s*.128,.041,.016,.024,ivory,-.45,.31*s)
   for(const front of [true,false]){
    const a=front?.284:-.382,b=s*.102,h=.052*s
    oval(base,a,-.077,b,front?.088:.153,.19,.081,rust,front?.15:-.39)
    loft(base,[[a,-.137,b,.059,.067],[a+(front?0:-.029),-.211,b,.053,.051],[a+h,-.314,b,.044,.044],[a+h,-.481,b,.026,.037]],j=>j>0?black:rust)
    oval(base,a+h+.031,-.488,b,.078,.045,.054,black)
   }
  }
  eyes(head,.169,.035,.126,.032)
  oval(head,.373,-.048,0,.044,.035,.054,coal)
  finish((t,place)=>{
   const q=t*.97+k*2
   place(x,0,z,k?-2.41:-.43,size,.537)
   const listen=.5+.5*cos(q*.97)
   head.rotation.set(.135*sin(q*2),k?.89*listen:-.89*listen,-.04-.28*sin(q*1.47),'YXZ')
   ears.forEach((ear,j)=>ear.rotation.x=(.21+.28*Math.pow(Math.max(0,sin(q*3.31+j)),12))*(j?1:-1))
   tail.rotation.set(0,.61*sin(q*1.62+k),.02+.125*sin(q*1.17),'YXZ')
  })
 }
 fox(-21.74,86,1.16,0);fox(-20.33,85.88,.8,1)
 const ducks=group('duck')
 function duck(k){
  const chick=k>=2,drake=k===0
  const {base,joint,oval,loft,eyes,finish}=model(ducks,1.3,.85)
  const plume=drake?0xb1b5b4:chick?0xf9cb52:0xb47744
  const head=joint(base,.21,.206)
  oval(base,-.045,.019,0,.393,.207,.212,plume,.094,0,.26)
  oval(base,-.32,.1,0,.212,.059,.128,drake?coal:plume,-.31,0,.63)
  oval(base,.161,.102,0,.177,.196,.183,drake?0x853726:plume,-.22)
  oval(base,.198,.204,0,.117,.086,.129,drake?ivory:plume)
  const cap=drake?[0x036455,0x125959]:chick?0xffdf71:0x9b6938
  oval(head,.022,.111,0,.164,.155,.147,cap)
  oval(head,.005,.193,0,.132,.096,.112,drake?0x005346:chick?0x9e632c:0x70472e)
  oval(head,.206,.065,0,.121,.043,.081,0xcd6321,-.152)
  oval(head,.207,.084,0,.132,.036,.089,chick?0xff8a30:0xffc337,-.144)
  for(const s of sides){
   if(!drake)oval(head,.007,.132,s*.119,.112,.025,.024,0x744024,.02,0)
   oval(base,-.095,.084,.144*s,.266,.114,.082,chick?0xf7b03a:drake?0x73767a:0x794731,-.19,-s*.208)
   for(let j=0;j<4;j++)oval(base,-.156+.026*j,.033+.028*j,s*(.19+.005*j),.164,.033,.023,
    chick?0xffe684:[ivory,0x364572,0x3159a6,ivory][j],-.27,-.211*s,.43)
  }
  eyes(head,.085,.134,.129,.027)
  const ring=new T.Mesh(new T.RingGeometry(.966,1,50).rotateX(-pi/2),new T.MeshBasicMaterial({color:0xb7e6f4,transparent:true,opacity:.6,depthWrite:false}))
  ducks.root.add(ring)
  finish((t,place)=>{
   const a=t*.247-k*.585
   const x=-53+2.17*sin(a),z=1112-1.42*cos(a)
   const size=chick?.654:1.26
   const heading=Math.atan2(1.42*sin(a),2.17*cos(a))
   place(x,-.83,z,heading,size,.05+.017*sin(a*8),-.83)
   base.rotation.z=.049*sin(6.6*a)
   head.rotation.set(0,.39*sin(a*4.85),-.043-1.2*Math.pow(Math.max(0,cos(3.88*a)),11),'YXZ')
   const u=(t*.93+k*.37)%1
   ring.position.set(x,-.804,-z);ring.scale.setScalar(size*(.32+.34*u));ring.material.opacity=.57*(1-u)
  })
 }
 for(let i=0;i<5;i++)duck(i)
 const ibex=group('goat')
 function goat(x,z,size,k){
  const {base,joint,oval,loft,eyes,finish}=model(ibex,2.52,1.38)
  const coat=[0x945f3d,0xb29979],cream=[0xdfb57c,0xf6e9d3]
  oval(base,0,0,0,.784,.391,.281,coat)
  oval(base,.017,-.168,0,.645,.251,.254,cream)
  oval(base,-.723,.181,0,.142,.08,.063,cream,-.66)
  oval(base,.48,.221,0,.287,.469,.223,coat,-.365)
  const head=joint(base,.657,.524)
  loft(head,[[-.156,0,0,.07,.07],[-.018,.006,0,.201,.18],[.153,-.014,0,.173,.147],[.32,-.115,0,.114,.11],[.413,-.144,0,.096,.09]],
   (j,b)=>b<-.34||j>2?cream:coat)
  oval(head,.391,-.137,0,.064,.048,.1,dusk,-.29)
  oval(head,.21,-.202,0,.048,.12,.064,dusk,.16)
  for(const s of sides){
   oval(head,-.093,.052,s*.208,.149,.061,.071,cream,-.46,s*.77)
   const horn=joint(head,0,.124,.08*s);if(k)horn.scale.setScalar(.43)
   const axis=[]
   for(let i=0;i<=24;i++){
    const a=2.06*i/24,r=(.091-.076*i/24)*(i%2?.925:1.05)
    axis.push([.63*(cos(a)-1)+.213*sin(a),.83*sin(a),s*(.22*i/24),r,r*.88])
   }
   loft(horn,axis,i=>i%2===0?0x5c4a3e:0x392c2b)
   for(const front of [true,false]){
    const a=front?.493:-.528,b=s*.149
    const h=terrain(x+a*(k?-size:size),z-b)-terrain(x,z)
    oval(base,a,-.155,b,front?.149:.212,.276,.137,coat,front?.05:-.47)
    const end=-.937+h/size
    loft(base,[[a,-.215,b,.103,.08],[a-(front?0:.059),-.452,b,.086,.076],[a,-.71,b,.055,.047],[a,end,b,.057,.058]],j=>j>1?dusk:coat)
    oval(base,a+.021,end,b,.102,.069,.077,coal)
   }
  }
  eyes(head,.157,.017,.142,.034)
  finish((t,place)=>{
   const h=terrain(x,z)
   const pad=place(x,h,z,k?-2.94:-.224,size,.979)
   pad.rotation.x=.066
   head.rotation.y=(k?.49:-.58)*(.67+.66*sin(.58*t+k))
   head.rotation.z=-.143+.15*sin(t*.71)-.55*Math.pow(Math.max(0,sin(.47*t+k)),8)
  })
 }
 goat(-88.03,663.2,1.01,0);goat(-85.82,662.68,.68,1)
 for(const ball of balls)ball.dispose()
 return function wildlifeStep(t,u){
  for(const {root,steps,center} of habitats){
   root.visible=u>.62&&camera.position.distanceToSquared(center)<135*135
   if(root.visible)for(const step of steps)step(t)
  }
 }
}

