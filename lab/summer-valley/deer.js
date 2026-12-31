// A small herd at the western orchard. The earth under the grass is level
// here. Each animal has its own articulated skeleton and a single skin.
function buildDeer(){
 const herd=new T.Group(),animals=[],sides=[-1,1]
 scene.add(herd)
 const V=T.Vector3,C=T.Color,pi=Math.PI,turn=2*pi
 const coat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const cream=0xffe6b5,mane=0x663b2a,hoof=0x302533
 const shade=document.createElement('canvas')
 shade.width=shade.height=64
 const pen=shade.getContext('2d'),f=pen.createRadialGradient(32,32,1,32,32,32)
 f.addColorStop(0,'rgba(22,38,33,.93)');f.addColorStop(.54,'rgba(22,38,33,.54)');f.addColorStop(1,'rgba(22,38,33,0)')
 pen.fillStyle=f;pen.fillRect(0,0,64,64)
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,opacity:.65}),25)
 shadows.frustumCulled=false;herd.add(shadows)
 const shadow=new T.Object3D()
 let stamp=0
 function footfall(x,z,yaw,length,width){
  shadow.position.set(x,.015,-z);shadow.rotation.y=yaw
  shadow.scale.set(length,1,width);shadow.updateMatrix()
  shadows.setMatrixAt(stamp++,shadow.matrix)
 }
 function deer(x0,z0,yaw0,size,kind,phase){
  const buck=kind===2,fawn=kind===0
  const brown=buck?0xad5930:fawn?0xdf8040:0xc46b35
  const dark=buck?0x78371f:0x944326,flank=buck?0xc27b43:0xd99152
  const bones=[],pos=[],rgb=[],idx=[],joints=[],weights=[]
  function bone(parent){
   const b=new T.Bone()
   b.slot=bones.length;bones.push(b)
   if(parent)parent.add(b)
   return b
  }
  // Loft a series of elliptical cross sections. Each section gives the
  // distance along the spine, vertical offset and two transverse radii.
  function loft(part,p,q,sections,color,n=10){
   const v=new V(...p),dir=new V(...q).sub(v),length=dir.length()
   dir.normalize()
   const up=Math.abs(dir.y)>.92?new V(1,0,0):new V(0,1,0)
   const across=new V().crossVectors(dir,up).normalize()
   up.crossVectors(across,dir)
   let previous=-1
   for(const [u,y,h,w] of sections){
    const first=pos.length/3
    for(let i=0;i<n;i++){
     const a=turn*i/n,b=Math.cos(a),s=Math.sin(a)
     const pt=v.clone().addScaledVector(dir,length*u).addScaledVector(up,y+h*b).addScaledVector(across,w*s)
     const c=new C(typeof color==='function'?color(u,b,s):color)
     pos.push(pt.x,pt.y,pt.z);rgb.push(c.r,c.g,c.b)
     joints.push(part.slot,0,0,0);weights.push(1,0,0,0)
     if(previous>=0){
      const j=(i+1)%n
      idx.push(previous+i,previous+j,first+i,first+i,previous+j,first+j)
     }
    }
    previous=first
   }
  }
  function oval(b,x,y,z,w,h,d,c,n=8){
   loft(b,[x-w,y,z],[x+w,y,z],[[0,0,0,0],[.15,0,h*.74,d*.74],[.5,0,h,d],[.85,0,h*.74,d*.74],[1,0,0,0]],c,n)
  }
  function taper(b,p,q,r1,r2,c){
   loft(b,p,q,[[-.03,0,0,0],[0,0,r1,r1],[1,0,r2,r2],[1.04,0,0,0]],c,6)
  }
  const base=bone(),body=bone(base),neck=bone(body),head=bone(neck),tail=bone(body)
  loft(body,[-.82,0,0],[.685,0,0],[
   [0,.054,.04,.05],[.049,.021,.173,.16],[.14,.005,.243,.212],[.25,0,.245,.211],
   [.38,-.019,.232,.203],[.54,-.04,.258,.22],[.72,-.03,.291,.232],
   [.84,-.008,.324,.215],[.932,-.004,.26,.166],[1,.025,.115,.096]
  ],(u,b)=>b<-.77?cream:b<-.36?flank:b>.95?dark:u<.065?cream:brown,16)
  loft(tail,[0,0,0],[-.215,-.04,0],[[0,0,.04,.04],[.45,0,.064,.071],[1,0,0,0]],(u,b)=>b<.22?cream:dark)
  tail.position.set(-.718,.144,0)
  loft(neck,[-.143,0,0],[.822,0,0],[
   [0,0,.12,.12],[.18,0,.236,.181],[.45,.013,buck?.21:.162,.133],
   [.74,.012,.124,.107],[.934,.01,.115,.103],[1,.02,.078,.065]
  ],(u,b)=>b<-.44?(u>.63?cream:buck?mane:flank):b>.87?dark:brown,12)
  neck.position.set(.447,.043,0)
  head.position.x=.767
  if(fawn)head.scale.setScalar(1.11)
  // High cheekbone, fine tapered muzzle, chin and broad velvet nose.
  loft(head,[-.132,0,0],[.428,0,0],[
   [0,.003,.055,.061],[.18,.019,.132,.113],[.37,.0,.151,.125],
   [.57,-.031,.127,.106],[.76,-.069,.093,.083],[.96,-.099,.077,.081],[1,-.101,.061,.061]
  ],(u,b)=>b<-.55||u>.86&&b<.3?cream:b>.6?dark:brown,12)
  oval(head,.408,-.085,0,.057,.049,.081,0x231e22)
  oval(head,.35,-.163,0,.084,.026,.067,cream)
  const ears=[]
  for(const sign of sides){
   oval(head,.111,.023,.104*sign,.072,.054,.022,flank)
   oval(head,.128,.018,.119*sign,.046,.039,.018,0x291e21)
   oval(head,.14,.026,.135*sign,.009,.009,.005,0xfff8d5,6)
   oval(head,.154,.074,.098*sign,.041,.013,.012,cream,6)
   const ear=bone(head);ears.push(ear)
   ear.position.set(-.044,.096,.092*sign)
   loft(ear,[0,0,0],[-.139,.165,sign*.209],[
    [0,0,.022,.018],[.37,.008,.072,.042],[.65,.006,.071,.036],[1,0,.004,.004]
   ],(u,b,s)=>u>.79?mane:s*sign>.36?cream:b>.1?brown:dark,8)
   if(buck){
    // A brow tine and two upper forks grow from each sweeping beam.
    const A=[-.027,.108,.078*sign],B=[-.077,.294,.154*sign]
    const D=[-.23,.444,.272*sign],E=[-.22,.662,.332*sign],F=[-.133,.8,.303*sign]
    taper(head,A,B,.041,.034,mane);taper(head,B,D,.036,.027,0x865434)
    taper(head,D,E,.029,.018,0xad8153);taper(head,E,F,.018,.001,0xe7bd7d)
    taper(head,B,[.084,.473,.179*sign],.025,.001,0xd5a36d)
    taper(head,D,[-.071,.63,.272*sign],.021,.001,0xeac690)
    taper(head,E,[-.35,.786,.371*sign],.019,.001,0xdba873)
   }
   if(fawn){
    for(let j=0;j<12;j++){
     const u=j/11,x=-.565+u*.927,y=.073+.078*(j%2)+.018*Math.cos(4*j)
     const w=(.208+.02*u)*Math.sqrt(1-((y+.015)/.257)**2)
     oval(body,x,y,w*sign,.03,.021,.019,cream,5)
    }
   }
  }
  const legs=[]
  for(const sign of sides)for(const fore of [true,false]){
   const thigh=bone(base),shin=bone(base),cannon=bone(base),foot=bone(base)
   const r=fore?.119:.172
   loft(thigh,[-.11,0,0],[1.08,0,0],[
    [0,0,r*.58,.07],[.22,0,r,.097],[.53,0,r*.89,.079],[.85,0,.063,.056],[1,0,.048,.045]
   ],(u,b)=>b<-.52&&u>.4?flank:brown,10)
   loft(shin,[-.05,0,0],[1.06,0,0],[[0,0,.056,.046],[.35,0,.06,.05],[.79,0,.033,.031],[1,0,.044,.035]],flank,8)
   loft(cannon,[-.05,0,0],[1.04,0,0],[[0,0,.043,.039],[.32,0,.026,.025],[.79,0,.026,.023],[1,0,.036,.03]],u=>u>.32?dark:flank,8)
   oval(foot,.021,.063,0,.039,.061,.037,flank)
   loft(foot,[-.026,0,0],[.106,0,0],[[0,.039,.031,.023],[.4,.046,.044,.041],[1,.023,.02,.031]],hoof,7)
   legs.push({thigh,shin,cannon,foot,fore,sign})
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.SkinnedMesh(geo,coat)
  mesh.add(base)
  // Geometry is modelled in joint coordinates, so the bind transforms are
  // identities and every branch rotates around its anatomical pivot.
  const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
  mesh.bind(skeleton,new T.Matrix4());mesh.scale.setScalar(size)
  mesh.frustumCulled=false;herd.add(mesh)
  function segment(part,x,y,z,toX,toY){
   part.position.set(x,y,z)
   part.rotation.z=Math.atan2(toY-y,toX-x)
   part.scale.x=Math.hypot(toY-y,toX-x)
  }
  animals.push(t=>{
   const clock=t-11,beat=clock*.56+phase
   const rate=fawn?.157:buck?.071:.108,R=fawn?.63:.73
   const d=rate*(clock+(sin(beat)-sin(phase))/.56)
   const yaw=yaw0+d/R,x=x0+R*(sin(yaw)-sin(yaw0)),z=z0+R*(cos(yaw0)-cos(yaw))
   mesh.position.set(x,-.018,-z);mesh.rotation.y=yaw
   const step=d/(.603*size),motion=(1+cos(beat))*.5
   const lift=ease((cos(.388*clock+phase)+.22)*1.71)
   const bodyY=1.006+.011*sin(4*pi*step)*motion+.006*sin(beat*3.1)
   body.position.y=bodyY
   neck.rotation.set(0,lift*(.29*sin(beat*1.72)-.126),-.868+1.97*lift+.031*sin(beat*4.16),'YXZ')
   head.rotation.z=-1.05+(.997*lift)-neck.rotation.z+.045*sin(beat*5.8)
   head.rotation.y=.076*sin(beat*3.6)
   tail.rotation.z=.56+.59*Math.pow(Math.max(0,cos(beat*2.7)),13)
   ears.forEach((ear,i)=>ear.rotation.y=.106*cos(beat*2.8+i*7)+.42*Math.pow(Math.max(0,sin(beat*3.9+i)),17))
   footfall(x-.36*size,z+.23*size,yaw,2.77*size,1.08*size)
   for(const {thigh,shin,cannon,foot,fore,sign} of legs){
    const cycle=(step+(sign>0?.5:0)+(fore?.25:0)+phase*.2+100)%1
    const swing=ease((cycle-.66)/.34),high=sin(pi*swing)*motion
    const stride=.603*(.33-cycle+swing)
    const hip=fore?.432:-.563,offset=sign*(fore?.128:.125)
    const toe=(fore?.483:-.572)+stride,ankle=.091+.141*high
    const knee=(fore?.4:-.455)+stride*.23+(fore?-.03:.093)*high
    const ky=(fore?.625:.607)+.062*high
    const hock=(fore?.462:-.61)+stride*.51+(fore?.113:.029)*high
    const hy=(fore?.377:.35)+.128*high
    segment(thigh,hip,bodyY+.004,offset,knee,ky)
    segment(shin,knee,ky,offset,hock,hy)
    segment(cannon,hock,hy,offset,toe,ankle)
    foot.position.set(toe,ankle-.091,offset)
    foot.rotation.z=-.42*high
    footfall(x+(toe*cos(yaw)+offset*sin(yaw))*size,z+(toe*sin(yaw)-offset*cos(yaw))*size,yaw,.36*size,.20*size)
   }
  })
 }
 deer(-58.71,69.8,-.25,1.19,2,.56)
 deer(-56.58,67.7,-.45,.64,0,1.24)
 deer(-53.11,69.48,pi+.13,1.04,1,2.74)
 deer(-55.45,74.35,pi-.37,.96,1,4.24)
 deer(-50.05,71.09,pi+.51,.68,0,5.58)
 // A feathered patch of clover and wildflowers blends into the open field.
 const blades=[],colors=[]
 let seed=341
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const shades=[0x92a937,0xb5c546,0xd3cd60,0x809538,0xb4bd47,0xe6d86c].map(v=>new C(v))
 const flowers=[0xffe684,0xfffcdb,0xd6c6ff].map(v=>new C(v))
 function tri(a,b,c,tone,base=1){
  blades.push(...a,...b,...c)
  const {r,g,b:l}=tone
  colors.push(r*base,g*base,l*base,r*base,g*base,l*base,r,g,l)
 }
 for(let i=0;i<3300;i++){
  const r=rnd(),angle=rnd()*turn,x=-55+13*Math.sqrt(r)*cos(angle),z=-70+11*Math.sqrt(r)*sin(angle)
  const patch=.51+.24*sin(x*2+z)+.21*cos(z*2.7-x*.81)
  const h=(.058+.126*rnd()+.108*patch)*ease((1-r)*1.97)
  if(h<.018)continue
  for(let j=0;j<4;j++){
   const a=j*1.57+angle,u=.033*cos(a),v=.033*sin(a)
   tri([x-u,-.026,z-v],[x+u,-.026,z+v],[x+u*3.1,h*(.53+.67*rnd()),z+v*3.1+.024],shades[Math.floor(6*rnd())],.53)
  }
  if(rnd()<patch*.42&&h>.119){
   const y=h*1.24,w=.029+.046*rnd()
   tri([x-.009,0,z],[x+.009,0,z],[x+.019,y,z],shades[3])
   const tone=flowers[patch>.74?1:rnd()<.33?2:0]
   for(let j=0;j<5;j++){
    const a=turn*j/5
    tri([x+.019,y,z],[x+.019+w*cos(a),y+.025,z+w*sin(a)],[x+.019+w*cos(a+1.12),y+.046,z+w*sin(a+1.12)],tone)
   }
  }
 }
 const bed=new T.BufferGeometry()
 bed.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 bed.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const meadow=new T.Mesh(bed,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 herd.add(meadow)
 studio.track('deer',herd.children.filter(m=>m.isSkinnedMesh))
 return (elapsed,u)=>{
  herd.visible=u>.88&&Math.hypot(camera.position.x+56,camera.position.y,camera.position.z+70)<134
  if(!herd.visible)return
  const {x:bud,z:gold,w:ice}=seasonWeights.value
  meadow.scale.y=1-.92*ice
  meadow.material.color.setRGB(1+.73*gold-.16*bud,1-.28*gold,1-.32*gold+.35*bud)
  meadow.visible=ice<.94
  stamp=0
  for(const update of animals)update(elapsed)
  shadows.instanceMatrix.needsUpdate=true
 }
}
