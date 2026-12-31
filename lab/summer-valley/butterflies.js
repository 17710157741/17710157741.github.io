// Small summer visitors. Wings are hinged at the thorax, with a second
// fold towards the tip to let the leading edge turn before the hindwing.
function buildButterflies(){
 let seed=3013
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const {sin,cos,PI}=Math,tau=2*PI
 const positions=[],inks=[],hinges=[]
 const dark=0,base=1,rim=2,spot=3,vein=4
 function tri(a,b,c,ink,s){
  for(const p of [a,b,c]){
   positions.push(...p);inks.push(ink);hinges.push(s)
  }
 }
 for(const s of [-1,1]){
  const pt=(x,z,h=0)=>[s*x,h-.071*x*x,z]
  function foil(shape,cx,cz,dy,col){
   const center=pt(cx,cz,dy)
   for(let i=0;i<shape.length;i++){
    const a=shape[i],b=shape[(i+1)%shape.length]
    const edge=(p,scale)=>pt(cx+(p[0]-cx)*scale,cz+(p[1]-cz)*scale,dy)
    const p=edge(a,.82),q=edge(b,.82)
    tri(edge(a,1),p,q,dark,s);tri(q,edge(b,1),edge(a,1),dark,s)
    const v=p.map((v,k)=>v*.879+q[k]*.121)
    tri(center,p,v,vein,s);tri(center,v,q,i%3?col:rim,s)
   }
  }
  foil([[.03,.03],[.395,-.176],[.833,-.026],[.796,.19],[.741,.25],[.709,.392],
    [.616,.41],[.533,.538],[.443,.517],[.349,.596],[.213,.507],[.128,.412]],.318,.16,-.023,rim)
  foil([[.014,-.163],[.229,-.396],[.526,-.596],[.86,-.719],[.975,-.687],
    [1,-.563],[.967,-.316],[.883,-.143],[.738,-.014],[.501,.1],[.072,.106]],.372,-.147,.038,base)
  function freckle(x,z,w,h,y,ink){
   for(let i=0;i<7;i++){
    const dot=a=>pt(x+w*cos(a),z+h*sin(a),y)
    tri(pt(x,z,y),dot(i*tau/7),dot((i+1)*tau/7),ink,s)
   }
  }
  for(const [x,z,r] of [[.815,-.642,.025],[.913,-.601,.032],[.924,-.496,.035],[.911,-.392,.026],[.861,-.265,.03],[.822,-.178,.023]]){
   freckle(x,z,r,r*1.41,.054,spot)
  }
  freckle(.517,.33,.111,.095,-.008,dark)
  freckle(.517,.33,.068,.054,.005,spot)
  freckle(.532,.319,.035,.029,.012,base)
  // Two fine, clubbed antennae.
  tri([s*.013,0,-.209],[s*.036,.008,-.15],[s*.134,.105,-.395],dark,0)
  tri([s*.126,.1,-.378],[s*.145,.102,-.377],[s*.151,.119,-.436],dark,0)
 }
 // The abdomen tapers to a point. Use a faceted body so it also reads edge-on.
 const sections=[[-.286,.023],[-.225,.059],[-.18,.047],[-.066,.064],[.115,.046],[.397,.019],[.48,.002]]
 for(let j=1;j<sections.length;j++)for(let i=0;i<6;i++){
  const p=(n,a)=>[sections[n][1]*cos(a*PI/3),sections[n][1]*sin(a*PI/3),sections[n][0]]
  tri(p(j-1,i),p(j,i),p(j,i+1),dark,0)
  tri(p(j-1,i),p(j,i+1),p(j-1,i+1),dark,0)
 }
 const wing=new T.BufferGeometry()
 for(const [key,data,n] of [['position',positions,3],['pigment',inks,1],['hinge',hinges,1]]){
  wing.setAttribute(key,new T.Float32BufferAttribute(data,n))
 }
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:`
   attribute float pigment,hinge;
   varying vec3 brush;
   void main(){
    vec3 v=position;
    float flight=instanceColor.x;
    float species=instanceColor.y;
    if(abs(hinge)>.1){
     float turn=flight+.145*position.z*instanceColor.z+.09*abs(position.x)*flight;
     float flap=hinge*sin(turn),spread=cos(turn);
     v.xy=vec2(v.x*spread-v.y*flap,v.x*flap+v.y*spread);
    }
    vec3 ink=vec3(.013,.029,.042);
    vec3 base=vec3(.041,.47,.97),rim=vec3(.247,.91,.94);
    if(species>.5){base=vec3(1.,.345,.026);rim=vec3(1.,.735,.116);}
    if(species>1.5){base=vec3(1.,.977,.72);rim=vec3(1.,.817,.336);}
    brush=pigment<.5?ink:pigment<1.5?base:pigment<2.5?rim:pigment<3.5?vec3(1.,.961,.79):mix(base,ink,.74);
    brush*=.845+.19*cos(flight+.56*hinge);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   varying vec3 brush;
   void main(){
    gl_FragColor=vec4(gl_FrontFacing?brush:brush*vec3(.89,.875,.94),1.);
    #include <colorspace_fragment>
   }`
 })
 // Taller daisy heads above the low painted meadow give each butterfly a
 // precise landing place. Their stems and leaves share a single small mesh.
 const stems=[],colors=[],tint=new T.Color(),habitat=[]
 function petal(a,b,c,color){
  tint.set(color)
  for(const xyz of [a,b,c]){
   stems.push(...xyz);colors.push(tint.r,tint.g,tint.b)
  }
 }
 function daisy(x,z,bottom,h){
  const y=bottom+h,top=[x,y,-z],p=[x+.069,bottom,-z]
  const green=0x789534
  for(const d of [-1,1]){
   const a=[x+.012*d,y-.012,-z],b=[x+.069+.012*d,bottom,-z]
   petal(a,b,top,green);petal(b,top,p,green)
   petal([x+.031,y-.42,-z],[x+.058*d,y-.317,-z-.034],[x+.168*d,y-.231,-z],0x8dbb38)
  }
  const warm=rand()>.42
  for(let i=0;i<10;i++){
   const a=i*tau/10,point=(r,da,dy)=>[x+r*cos(a+da),y+dy,-z+r*sin(a+da)]
   const end=point(.108+rand()*.041,0,.002+rand()*.043),c=warm?0xffde48:0xfff4bf
   petal(top,point(.084,-.307,.01),end,c)
   petal(top,end,point(.084,.307,.01),c)
   petal([x,y+.033,-z],point(.045,0,.015),point(.045,tau/10,.015),0xec972c)
  }
 }
 function visitor(x,z,species,hill=false){
  const b=hill?terrain(x,z):0,h=hill?1.31:.617+rand()*.19
  daisy(x,z,b,h)
  habitat.push({x,z,bottom:b,h,species,period:6.42+rand()*5.28,offset:rand(),
   dir:rand()*tau,size:.105+rand()*.051,spread:.64+rand()*.96,lift:.82+rand()*1.14,
   beat:26+rand()*13,hill})
 }
 for(const [x,z,k] of [[-2.21,21.8,0],[2.21,23.1,1],[3.58,24.7,2],[-1.71,26.8,1],
  [-3.6,29.3,0],[3.8,31,0],[4.15,32.4,2],[.07,36,0],[-1.5,37.9,1],
  [3.69,43.8,2],[-1.63,47.9,0],[-3.72,48.9,2],[-2.94,58,1],[2.8,59,0],
  [-26.6,57.3,1],[-28.1,57.6,2],[-29,62,0],[-35,64,1]])visitor(x,z,k)
 for(const s of [-1,1])for(let i=0;i<6;i++){
  const z=-3+i*6.37,spine=2+5.23*sin(z*.057+.97)+.09*(z+17)
  visitor(-237+spine+s*3.97,z-320,i%2?2:1,true)
 }
 const flowers=new T.BufferGeometry()
 flowers.setAttribute('position',new T.Float32BufferAttribute(stems,3))
 flowers.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const plants=new T.Mesh(flowers,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true}))
 const group=new T.InstancedMesh(wing,material,habitat.length)
 studio.track('wing',[group])
 group.frustumCulled=false
 scene.add(plants,group)
 const o=new T.Object3D(),ink=new T.Color()
 return (seconds,u)=>{
  const day=(1-ease(skyWeights.value.z*1.45))*(1-ease(seasonWeights.value.w*1.13))
  const here=camera.position
  const nearby=Math.hypot(here.x,here.y,here.z+43)<82||Math.hypot(here.x+237,here.y-52,here.z-320)<87
  plants.visible=nearby&&seasonWeights.value.w<.95
  plants.material.opacity=1-ease(seasonWeights.value.w*1.1)
  group.visible=plants.visible&&day>.01&&u>.07
  if(!group.visible)return
  let count=0
  for(const a of habitat){
   const d=Math.hypot(here.x-a.x,here.y-a.bottom,here.z+a.z)
   const range=a.hill?56:34
   if(d>range)continue
   const cycle=(seconds/a.period+a.offset)%1
   const t=Math.min(1,cycle/.764),p=t*t*(3-2*t)*tau
   const flying=ease(t*10)*ease((1-t)*10)
   const phase=seconds*a.beat+a.dir
   const hover=sin(.5*p)
   const breeze=.23*sin(seconds*.561+a.dir)
   const arc=sin(p)*(a.spread+breeze)+.13*hover*sin(4*p)
   const side=(1-cos(p))*(.61-.37*breeze)+.18*hover*sin(2*p)
   const x=a.x+arc*cos(a.dir)-side*sin(a.dir)
   const z=a.z+arc*sin(a.dir)+side*cos(a.dir)
   const floor=a.hill?terrain(x,z):a.bottom
   const flutter=.12*sin(2.83*p)+.051*sin(phase*.37)+.067*cos(6*p)
   const y=floor+a.h+.037+hover*(a.lift+flutter-.37*breeze)
   const turn=a.dir+Math.atan2(.61*sin(p),a.spread*cos(p))
   const bank=flying*(.3+.16*sin(2*p))
   o.position.set(x,y,-z)
   o.rotation.set(.14+.24*flying*cos(p*.5),turn-PI*.5,bank,'YXZ')
   const fade=ease((range-d)/10)*ease((u-.07)*5)
   o.scale.setScalar(a.size*(a.hill?1.19:1)*day*fade)
   o.updateMatrix()
   const glide=.74+.26*sin(seconds*3.26+a.dir)
   const flap=.32+glide*(.81*sin(phase)+.13*cos(phase*2))
   const rest=.95+.26*sin(seconds*3.92+a.dir)
   ink.setRGB(rest+(flap-rest)*flying,a.species,cos(phase)*flying)
   group.setMatrixAt(count,o.matrix);group.setColorAt(count++,ink)
  }
  group.count=count
  group.instanceMatrix.needsUpdate=true
  if(count)group.instanceColor.needsUpdate=true
 }
}

