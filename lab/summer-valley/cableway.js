// Distances are measured along the inclined tramway in horizontal metres.
// The line climbs from the forest to the west ridge with two counterbalanced cars.
function buildCableway(){
 const length=Math.hypot(94,354),nx=94/length,nz=354/length
 const global=(x,s)=>[-339+nz*x+nx*s,282-nx*x+nz*s]
 const piece=new T.Group()
 piece.position.set(-339,0,-282)
 piece.rotation.y=-Math.atan2(nx,nz)
 scene.add(piece)
 const cube=new T.BoxGeometry().toNonIndexed(),wheel=new T.CylinderGeometry(.5,.5,1,16).toNonIndexed()
 const lamps=carriageLights(),halos=lanternHalos(piece,14),platforms=[]
 const V=T.Vector3,transform=new T.Matrix4(),point=new V(),col=new T.Color(),up=new V(0,1,0)
 const q=new T.Quaternion(),r=new T.Euler()
 const dark=0x203640,steel=0x3e5960,glint=0x88afae,coal=0x18272e,scarlet=0xe2352a
 const wood=0x65392c,planks=0xb36a40,cream=0xffeca7,ice=0xfff9e3
 let vertices=[],tints=[]
 function emit(shape,pos,scale,orientation,tone){
  const data=shape.getAttribute('position')
  transform.compose(pos,orientation,scale)
  col.set(tone)
  for(let i=0;i<data.count;i++){
   point.fromBufferAttribute(data,i).applyMatrix4(transform)
   vertices.push(point.x,point.y,point.z);tints.push(col.r,col.g,col.b)
  }
 }
 function block(x,y,s,w,h,d,color,angle=0,geometry=cube,pitch=0){
  emit(geometry,new V(x,y,-s),new V(w,h,d),q.setFromEuler(r.set(pitch,0,angle)),color)
 }
 function warm(power,...args){
  const first=vertices.length
  block(...args)
  lamps.light(first,vertices.length,power)
 }
 function beam(a,b,width,tone){
  const from=new V(a[0],a[1],-a[2]),to=new V(b[0],b[1],-b[2])
  const dir=to.clone().sub(from)
  emit(cube,from.lerp(to,.5),new V(width,dir.length()+width*.14,width),q.setFromUnitVectors(up,dir.normalize()),tone)
 }
 function panel(c,...p){
  col.set(c)
  for(const i of (p.length===3?[0,1,2]:[0,1,2,2,3,0])){
   vertices.push(p[i][0],p[i][1],-p[i][2]);tints.push(col.r,col.g,col.b)
  }
 }
 function batch(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  lamps.apply(g)
  g.computeVertexNormals()
  vertices=[];tints=[]
  const mesh=new T.Mesh(g,lamps.material)
  piece.add(mesh)
  return mesh
 }
 // Cable clearance was sampled on both lines at 4 m intervals.
 const towers=[[0,57.4],[70,111],[146,155],[239,195],[300,226],[360,262]]
 function height(s){
  for(let i=1;i<towers.length;i++){
   const [a,y]=towers[i-1],[b,h]=towers[i]
   if(s<=b){
    const t=i===1?Math.max(0,(s-5)/(b-5)):(s-a)/(b-a)
    return y+t*(h-y)-.2*t*(1-t)*(b-a)
   }
  }
  return 263
 }
 const signs=[-1,1]
 for(const sign of signs){
  const a=5*sign
  for(let i=1;i<towers.length;i++){
   const start=towers[i-1][0],end=towers[i][0]
   for(let j=0;j<14;j++){
    const u=start+(end-start)*j/14,v=start+(end-start)*(j+1)/14
    beam([a,height(u),u],[a,height(v),v],.146,dark)
    const gap=s=>1.55*Math.min(1,s*.075,(360-s)*.075)
    beam([a,height(u)+gap(u),u],[a,height(v)+gap(v),v],.082,steel)
   }
  }
 }
 // Tapered trestle towers with sheaves and protective red caps.
 for(const [s,y] of towers.slice(1,-1)){
  const [tx,tz]=global(0,s),base=terrain(tx,tz)-3
  const n=Math.ceil((y-1-base)/5),h=(y-1-base)/n
  const width=k=>2.3-1.42*k/n
  for(const side of signs){
   for(const end of signs){
    const p0=[width(0)*side,base,s+width(0)*end],p1=[width(n)*side,y-1,s+width(n)*end]
    beam(p0,p1,.41,steel)
    const foot=terrain(...global(p0[0],p0[2]))-2
    block(p0[0],(base+4.3+foot)/2,p0[2],1.66,base+4.3-foot,1.66,0x899899)
   }
   for(let k=0;k<n;k++){
    const w=width(k),next=width(k+1),level=base+k*h
    const cross=k%2?-1:1
    const tint=k>=n-2?scarlet:glint
    beam([w*side,level,s-w*cross],[next*side,level+h,s+next*cross],.18,tint)
    beam([-w*cross,level,s+w*side],[next*cross,level+h,s+next*side],.18,tint)
    beam([-w,level,s+w*side],[w,level,s+w*side],.185,dark)
    beam([w*side,level,s-w],[w*side,level,s+w],.185,dark)
   }
   beam([0,y-6,s],[side*3.71,y-1.28,s],.43,steel)
   for(const delta of [-.86,.86]){
    block(5*side,y-.69+.48*delta,s+delta,1.21,.68,1.21,coal,Math.PI/2,wheel)
    block(5.36*side,y-.69+.48*delta,s+delta,.68,.11,.68,cream,Math.PI/2,wheel)
   }
   block(4.09*side,y-.7,s,.33,1.7,1.4,scarlet)
   block(4.52*side,y-.64,s,.15,.39,2.95,steel,.0,cube,.47)
   block(4.25*side,y-.64,s,.6,.35,.51,dark)
  }
  block(0,y-1.24,s,8.06,1.07,1.55,dark)
  block(0,y-.71,s,8.28,.18,1.66,glint)
  block(0,y+.34,s,2.1,2.22,1.2,steel)
  block(0,y+1.3,s,11.21,.48,.56,scarlet)
  distantObstacles.push([tx,tz,y+2,2])
 }
 batch()
 // Each timber terminal has open arrival bays and a separate waiting room.
 function terminal(s,upper){
  const deck=upper?252:48
  const inward=upper?1:-1
  const [cx,cz]=global(0,s+4*inward)
  distantObstacles.push([cx,cz,deck+21,13.1])
  const rear=s+8.9*inward
  const roof=deck+20
  // Shallow stepped outcrops key the platforms into the actual slope.
  // The final ring of vertices is embedded in the underlying land mesh.
  const N=48,rock=upper?[0x5e88af,0x6081a2,0x5a7fa6,0x7794ad]:[0x779566,0x75a16b,0x90a369,0x84a963]
  function ledge(i,j){
   const a=i*Math.PI*2/N,extra=(1+Math.sin(7*a+j*2))*.51
   const k=(j===0?1:j===1?1.09:1.72)+extra*j*.057
   const r=k/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))
   const x=r*Math.cos(a)*13.12,u=s+4*inward+r*Math.sin(a)*11.3
   const clear=upper&&u<s&&Math.abs(x)<8.1?3.5:0
   const y=j===2?terrain(...global(x,u))-5:deck-5.8-j*(1.16+extra*2.35)-clear
   return [x,y,u]
  }
  for(let i=0;i<N;i++){
   panel(upper?0xe7e2ca:0x90a651,ledge(i,0),ledge(i+1,0),[0,deck-5.8,s])
   const snow=upper?0xede9da:0x9dae52
   let a=ledge(i,1),b=ledge(i+1,1)
   panel(Math.sin(i*1.1)>.25?snow:rock[i%4],ledge(i+1,0),b,a)
   panel(snow,a,ledge(i,0),ledge(i+1,0))
   const cliff=(n,k)=>{
    const start=ledge(n,1),end=ledge(n,2),angle=n*2*Math.PI/N
    const t=k/5+.055*Math.sin(5.1*k+angle*7)
    const jitter=Math.sin(t*Math.PI)*Math.cos(6*angle-k*1.3)
    return start.map((v,j)=>v+t*(end[j]-v)+jitter*(j===1?1.31:.68))
   }
   for(let k=1;k<=5;k++){
    const c=cliff(i,k),d=cliff(i+1,k)
    const brush=Math.cos(i*1.7+k*1.6)+Math.sin(i*.68-k*.72)
    const tint=rock[brush>.67?3:brush<-.62?0:1]
    panel(tint,b,d,c)
    panel(brush>1.92&&k<4?snow:tint,c,a,b)
    a=c;b=d
   }
  }
  block(0,deck-3.15,rear,23,6,11,0x88796c)
  block(0,deck+5.4,rear,22.1,11.18,10,planks)
  block(0,deck+10.3,s+7.86*inward,21.94,1.04,11.83,wood)
  // Low aprons leave space for the cars descending into the station.
  block(0,deck-9,s+1.5*inward,21.94,5.6,8,0x756961)
  for(const side of signs){
   const lane=side*5,post=side*10.1
   block(lane,deck+4.8,s+3.89*inward,7.9,9.82,.48,coal)
   warm(.83,lane,deck+9.43,s+3.53*inward,7.5,.35,.36,cream)
   warm(.99,lane,deck+8.8,s+3.54*inward,1.32,.42,.3,0xffbb39)
   platforms.push([lane,deck+9.06,-s-3.1*inward,6.3,.51])
   block(post,deck-3.13,s,3.8,6.12,12.9,0x9e8d77)
   for(let j=1;j<=4;j++){
    block(post,deck-1.35*j,s,3.89,.12,12.98,0x716356)
    block(11.57*side,deck-1.35*j,rear,.14,.12,11,0x716356)
   }
   block(post,deck+.04,s,4.12,.48,13.21,0xc0ad8e)
   for(const step of [-4.6,-.3,3.68]){
    block(post,deck+5.1,s+step*inward,.67,10.3,.73,wood)
    beam([post,deck+6.84,s+step*inward],[post,deck+10.32,s+(step+3.02)*inward],.48,wood)
   }
   block(post,deck+10.18,s+4*inward,2.64,.63,19.5,0x422c2a)
   // Tall, blue-paned windows down both sides, with wooden shutters.
   for(let j=0;j<7;j++){
    const ws=s+(j*2.35-2.95)*inward
    block(11.04*side,deck+6,ws,.38,5.3,2.34,wood)
    const level=.695+.117*Math.cos(4*j+s)
    warm(level,11.26*side,deck+6,ws,.11,4.74,2.01,0x24485b)
    warm(level+.17,11.33*side,deck+7.56,ws,.08,1.48,2.01,0x6babba)
    if(j===1||j===5)platforms.push([11.74*side,deck+6,-ws,9,.48])
    block(11.4*side,deck+6,ws,.14,.16,2.23,cream)
    block(11.39*side,deck+3.52,ws,.6,.34,2.47,planks)
   }
   // Balcony rails and diagonal support braces.
   const middle=s+4*inward
   block(11.86*side,deck+.18,middle,2.5,.62,20,wood)
   for(let k=-9;k<=9;k++){
    block(12.96*side,deck+1.38,middle+k,.18,2,.19,planks)
    if(k%3===0)beam([10.25*side,deck-2.63,middle+k],[12.68*side,deck+.19,middle+k],.39,wood)
   }
   for(const dh of [.79,2.25])block(12.98*side,deck+dh,middle,.26,.25,19.75,wood)
   if(side===1)for(const end of signs){
    const face=middle+9.7*end
    panel(0xc49365,[-11,deck+10.6,face],[0,roof,face],[11,deck+10.6,face])
    block(0,deck+13.54,face+.08*end,.59,7.22,.16,wood)
    for(const dir of signs){
     block(dir*4.44,deck+12.07,face+.08*end,.54,3.34,.16,wood)
     warm(.63,dir*3.1,deck+12.33,face+.125*end,1.51,2.47,.15,steel)
     beam([dir*8.9,deck+10.8,face+.12*end],[0,deck+16.9,face+.12*end],.37,wood)
    }
    block(0,deck+10.7,face+.3*end,23,.81,.56,wood)
    // Ivory dial and clock hands.
    block(0,deck+14.28,face+.32*end,4.22,.31,4.22,dark,0,wheel,Math.PI/2)
    warm(.88,0,deck+14.28,face+.53*end,3.79,.19,3.79,cream,0,wheel,Math.PI/2)
    for(let j=0;j<12;j++){
     const a=j*Math.PI/6
     block(1.59*Math.sin(a),deck+14.28+1.59*Math.cos(a),face+.67*end,.14,.31,.14,wood,a)
    }
    beam([0,deck+14.28,face+.77*end],[1.13,deck+14.98,face+.77*end],.17,dark)
    beam([0,deck+14.28,face+.77*end],[-.65,deck+14.96,face+.77*end],.22,dark)
   }
   const tilt=-side*.648
   block(6.93*side,roof-5.22,middle,17.55,1.03,23.24,wood,tilt)
   block(7.21*side,roof-4.76,middle,17.77,.54,23.32,0xc35b3f,tilt)
   for(let j=-11;j<=11;j++){
    block(7.35*side,roof-4.52,middle+j,17.92,.17,.148,j%2?0xf6995f:0x934032,tilt)
   }
   if(upper){
    block(6.26*side,roof-3.23,middle+.29,14.9,.45,21.69,ice,tilt)
    for(let k=0;k<11;k++)block((11.12+Math.sin(k*2)) * side,roof-6.89-.76*Math.sin(k*2),middle-10+k*1.93,2.48,.46,1.8,ice,tilt)
   }
  }
  block(0,roof+.78,s+4*inward,1.15,.88,23.4,upper?ice:scarlet)
  block(0,deck-4.9,s,3.2,9.8,10,0x837564)
  block(0,deck+5,s-3.9*inward,.88,10.33,.81,wood)
  block(7.83,deck+16.35,s+10*inward,2.6,8.75,2.6,0x864432)
  block(7.83,deck+20.94,s+10*inward,3.05,.72,3.05,slateColor)
  const pole=deck+20
  block(-9.8,pole-3.2,s+8*inward,.21,14.2,.21,dark)
  panel(scarlet,[-9.8,pole+3.8,s+8*inward],[-9.8,pole+1.4,s+8*inward],[-14,pole+2.6,s+8*inward])
  batch()
 }
 const slateColor=0x3b4142
 terminal(0,false);terminal(360,true)
 // Enamel sides, panoramic glazing and thin ivory stripes.
 function cabin(side){
  const width=5.1,run=6.9
  const y=-7.65
  const corners=[[-1.88,-3.45],[1.88,-3.45],[2.55,-2.61],[2.55,2.61],[1.88,3.45],[-1.88,3.45],[-2.55,2.61],[-2.55,-2.61]]
  for(let i=0;i<8;i++){
   const [a,b]=corners[i],[c,d]=corners[(i+1)%8]
   const w=Math.hypot(a-c,b-d)
   const p=(u,v)=>[a+u*(c-a),y+v,b+u*(d-b)]
   const belt=(u,v,color,power=0)=>{
    const first=vertices.length
    panel(color,p(0,u),p(1,u),p(1,v),p(0,v))
    if(power)lamps.light(first,vertices.length,power)
   }
   belt(-2.51,-2.15,0x692b28)
   belt(-2.15,-.65,scarlet,.16)
   belt(-1.32,-1.01,cream)
   belt(-.65,.74,0x184255,.734)
   belt(.74,1.57,0x69adc0,.932)
   belt(1.57,1.94,scarlet)
   belt(1.94,2.17,ice)
   for(let k=0;k<Math.ceil(w/2.1);k++){
    const u=k/Math.ceil(w/2.1)
    beam(p(u,-.66),p(u,1.64),.134,dark)
   }
   for(const h of [-2.5,2.16])panel(h>0?ice:coal,p(0,h),p(1,h),[0,y+h,0])
  }
  block(0,y+2.34,0,width-.69,.4,run-.59,ice)
  block(0,y-2.58,0,width-.81,.29,run-.7,coal)
  for(const k of signs){
   beam([0,-1.45,.29],[0,y+2.78,k*2],.32,steel)
   block(0,-.52,k*.75,1.04,.62,1.04,coal,Math.PI/2,wheel)
   block(.34*side,-.52,k*.75,.56,.14,.56,cream,Math.PI/2,wheel)
  }
  block(0,-1.02,0,.49,.48,2.81,dark)
  block(0,-1.58,0,.41,1.03,.51,steel)
  block(0,y+2.67,0,.54,.42,4.43,dark)
  return batch()
 }
 const cars=[cabin(-1),cabin(1)]
 studio.track('lift',cars)
 return (seconds,u)=>{
  const active=Math.hypot(camera.position.x+292,camera.position.z+459)<761
  piece.visible=active
  if(!active)return
  const lit=halos.start()
  if(lit)for(const pos of platforms)halos.add(...pos)
  const t=(seconds%60)/30
  const f=1-Math.abs(1-t),phase=Math.max(0,Math.min(1,(f-.04)/.92))
  const travel=phase<.1?phase*phase/.18:phase>.9?1-(1-phase)*(1-phase)/.18:(phase-.05)/.9
  for(let i=0;i<2;i++){
   const s=(i?1-travel:travel)*360
   const car=cars[i]
   car.position.set(i?5:-5,height(s),-s)
   if(lit)halos.add(car.position.x,car.position.y-7.11,-s,10.4,.72)
   car.rotation.z=.014*Math.sin(seconds*1.8+i)*Math.sin(Math.PI*travel)
  }
 }
}
