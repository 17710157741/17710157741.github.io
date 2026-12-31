// Star Ridge. Build all architecture in local metres around the meridian, then
// batch the passive masonry, the armillary and the telescope as separate meshes.
function buildObservatory(){
 const {sin,cos,PI}=Math,tau=2*PI
 const root=new T.Group(),cx=582,cz=-312,base=Math.ceil(terrain(cx,cz))+3
 root.rotation.y=-2.08
 root.position.set(cx,base,-cz)
 root.updateMatrixWorld()
 scene.add(root)
 const cream=0xffefd0,ivory=0xfffbdf,stone=0xbba17e,shade=0x637b84
 const brass=0xe6a24b,gold=0xffcf6e,yellow=0xffe994,dark=0x1e3548,glass=0x295a71
 const teal=0x187883,sea=0x2a9599,copper=0x46b1a3,patina=0x135360
 const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1)
 const bud=new T.IcosahedronGeometry(1,0)
 const scratch=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3()
 const tint=new T.Color(),normalM=new T.Matrix3()
 let xyz=[],rgb=[],normals=[],indices=[],lighting=[],seed=1305
 let lamp=0,masonry=true
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const material=new T.ShaderMaterial({
  vertexColors:true,uniforms:{picture:paint,skyWeights},side:T.DoubleSide,
  vertexShader:`
    varying vec3 localPos,baseTint,litNormal,here;
    attribute vec4 finish;
    varying vec4 surface;
    void main(){
      localPos=position; baseTint=color; here=(modelMatrix*vec4(position,1.)).xyz;
      surface=finish;
      litNormal=normalize(mat3(modelMatrix)*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 localPos,baseTint,litNormal,here;
    varying vec4 surface;
    uniform sampler2D picture;
    uniform vec3 skyWeights;
    void main(){
      vec3 n=normalize(litNormal);
      vec3 cam=cameraPosition-here;
      vec2 dab=abs(fract(localPos.xz*.052+localPos.y*vec2(.033,.087))*2.-1.);
      float dry=texture2D(picture,vec2(.332,.58)+dab*.184).g;
      vec3 light=normalize(vec3(-.25,.78,.55));
      float side=dot(n,light)+.12*(dry-.45);
      vec3 sun=mix(vec3(.48,.58,.67),vec3(1.08,1.04,.96),smoothstep(-.02,.37,side));
      sun+=.12*max(0.,side);
      vec3 c=baseTint*(sun*(.945+.12*dry));
      float gleam=pow(max(0.,dot(n,normalize(light+normalize(cam)))),24.);
      c+=vec3(.39,.29,.12)*gleam;
      c=mix(c,vec3(.32,.566,.72),smoothstep(80.,1015.,length(cam))*.89);
      // Share the valley palette, then recover the copper, glass and lamps.
      float val=dot(c,vec3(.31,.53,.16));
      float haze=smoothstep(80.,660.,1./max(.00001,gl_FragCoord.w));
      float sunFace=smoothstep(.085,.65,val);
      vec3 day=c*(.98+.055*sunFace);
      vec3 rose=c*mix(vec3(.71,.376,.47),vec3(1.34,.73,.41),sunFace);
      rose+=vec3(.048,.014,.038)*(.46+.54*sunFace);
      rose+=vec3(.115,.029,.008)*smoothstep(.2,.86,c.r);
      rose=mix(rose,vec3(.778,.353,.258),haze*.38);
      vec3 blue=c*vec3(.029,.074,.178)+val*vec3(.026,.043,.073)+vec3(.003,.007,.024);
      vec3 moon=vec3(-.295722,.451101,-.842055);
      float facing=max(0.,dot(n,moon));
      float rim=pow(1.-clamp(dot(n,normalize(cam)),0.,1.),2.5);
      float silver=pow(max(0.,dot(n,normalize(moon+normalize(cam)))),24.);
      blue+=surface.b*(vec3(.018,.19,.234)*facing+vec3(.105,.32,.418)*rim*(.36+.7*facing)
                    +vec3(.34,.485,.554)*silver);
      blue+=surface.g*vec3(.89,.406,.084)*(.16+.27*facing+.36*rim+.25*gleam);
      blue=mix(blue,vec3(.041,.064,.175),haze*.58);
      c=day*skyWeights.x+rose*skyWeights.y+blue*skyWeights.z;
      float emission=(.54*skyWeights.y+skyWeights.z)*(1.-haze*.9);
      // Amber through the windows, reflected onto the limestone portico.
      vec3 p=localPos;
      float spill=0.;
      if(surface.a>.5){
        float drum=length(p.xz);
        float arc=cos(18.*atan(p.x,p.z+.00001));
        float distanceWall=drum-15.35;
        spill=(.76+.24*arc)/(1.+.147*distanceWall*distanceWall+.048*(p.y-7.)*(p.y-7.));
        vec3 porch=(p-vec3(0.,3.8,17.4))*vec3(.27,.37,.19);
        spill+=1.46/(1.+dot(porch,porch));
        vec3 west=(p-vec3(-22.,16.75,6.))*.183;
        spill+=1.22/(1.+dot(west,west));
      }
      float gradient=.72+.31*dry+.22*cos(p.y*.77);
      c+=emission*vec3(1.,.419,.097)*surface.r*gradient;
      c+=emission*spill*vec3(.224,.083,.012)*(.23+.77*baseTint.r);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 })
 material.userData.ownLight=true
 function pack(object){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('finish',new T.Uint8BufferAttribute(lighting,4,true))
  g.setIndex(indices)
  const mesh=new T.Mesh(g,material)
  object.add(mesh)
  xyz=[];rgb=[];normals=[];indices=[];lighting=[]
  return mesh
 }
 function shape(geo,x,y,z,w,h,d,c,rotation=0,tilt=0,roll=0){
  scratch.position.set(x,y,z);scratch.scale.set(w,h,d)
  if(typeof rotation==='number')scratch.rotation.set(tilt,rotation,roll,'YXZ')
  else scratch.quaternion.copy(rotation)
  scratch.updateMatrix()
  normalM.getNormalMatrix(scratch.matrix)
  const {position,normal}=geo.attributes
  tint.set(c)
  const warm=c===yellow?255:Math.round(255*lamp)
  const metal=c===gold||c===brass?255:0
  const roof=c===teal||c===copper||c===sea?255:c===patina?114:0
  const first=xyz.length/3
  if(geo.index)for(const j of geo.index.array)indices.push(first+j)
  for(let j=0;j<position.count;j++){
   if(!geo.index)indices.push(first+j)
   v.fromBufferAttribute(position,j).applyMatrix4(scratch.matrix)
   n.fromBufferAttribute(normal,j).applyMatrix3(normalM).normalize()
   xyz.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);rgb.push(tint.r,tint.g,tint.b)
   lighting.push(warm,metal,roof,masonry?255:0)
  }
  if(geo!==cube&&geo!==ball&&geo!==bud)geo.dispose()
 }
 const boxAt=(...args)=>shape(cube,...args)
 function dot(x,y,z,r,c){shape(r<.5?bud:ball,x,y,z,r,r,r,c)}
 function disk(x,z,y0,y1,bottom,top,c,k=44){
  shape(new T.CylinderGeometry(top,bottom,y1-y0,k),x,(y0+y1)/2,z,1,1,1,c)
 }
 function tube(x,y,z,r,w,c,yaw=0,tilt=PI/2,arc=tau){
  const sections=r<2?18:r<9?32:44
  shape(new T.TorusGeometry(r,w,4,Math.ceil(sections*arc/tau),arc),x,y,z,1,1,1,c,yaw,tilt)
 }
 function wall(x,z,r,a,y,w,h,d,c){
  boxAt(x+r*sin(a),y,z+r*cos(a),w,h,d,c,a)
 }
 function guard(x,z,r,y,h,count){
  tube(x,y+h,z,r,.102,brass)
  tube(x,y+.41*h,z,r,.067,dark)
  for(let i=0;i<count;i++){
   const a=tau*i/count
   wall(x,z,r,a,y+h*.51,.145,h+.17,.145,dark)
   if(i%3===0)dot(x+r*sin(a),y+h+.1,z+r*cos(a),.173,gold)
  }
 }
 function clearance(x,z,maxY,r){
  const p=new T.Vector3(x,maxY,z).applyMatrix4(root.matrixWorld)
  distantObstacles.push([p.x,-p.z,p.y,r])
 }
 // A stepped, buttressed drum resting on the slope.
 disk(0,0,-28,-4,34,32,shade)
 disk(0,0,-4,-1.23,32.2,32,stone)
 disk(0,0,-1.23,-.76,32.5,32.5,patina)
 disk(0,0,-.76,-.07,33.1,33.1,cream)
 disk(0,0,-.07,.04,32.5,32.5,0xe7c791)
 for(let i=0;i<48;i++){
  const a=tau*i/48
  wall(0,0,32.27,a,-9.6,.88,17.4,1.26,0x897d6a)
  wall(0,0,32.41,a,-2.61,1.28,2.7,.67,cream)
 }
 // Weathered stones and low scrub soften the foot of the retaining wall.
 for(let i=0;i<49;i++){
  const a=tau*(i+.33*random())/49
  const x=34*sin(a),z=34*cos(a)
  const p=new T.Vector3(x,0,z).applyMatrix4(root.matrixWorld)
  const ground=terrain(p.x,-p.z)-base
  const rise=Math.min(8.7,Math.max(1.7,-ground*.46))*(.62+random()*.48)
  const r=2.7+random()*2.2
  shape(bud,x,ground,z,r,rise,r*.88,[0x728785,0x627f82,0x8c9990][i%3],a,.18)
  for(let j=0;j<5;j++){
   const y=ground+rise*(.42+.33*random())
   const f=.84+random()*1.75
   shape(bud,x+5*random()-2.5,y,z+5*random()-2.5,f*1.15,f,f,
     [0x36796b,0x5c9858,0x578848,0x96b845,0x6da862][j],a,.17)
  }
 }
 for(let j=0;j<12;j++){
  const a=(j+.375)*tau/12
  lamp=j%3===1?0:.24
  wall(0,0,32.86,a,-8.19,2.96,5.6,.26,0x2d4d57)
  lamp=0
  wall(0,0,33.08,a,-8.19,.25,5.6,.27,stone)
  for(const yy of [-5.5,-8.2,-11.03])wall(0,0,33.08,a,yy,3.16,.24,.25,stone)
 }
 clearance(0,0,2.1,33)
 guard(0,0,32.35,.04,1.07,96)
 // The compass and radiating floor inlay continue around the structure.
 for(let i=0;i<32;i++){
  const a=tau*i/32
  wall(0,0,24,a,.07,.111,.032,15.1,stone)
  wall(0,0,29.3,a,.09,i%4?.14:.43,.046,i%4?1.52:3.47,patina)
 }
 for(const r of [17,22,28,30.7])tube(0,.068,0,r,.099,r===28?teal:stone)
 // Main tower, clockwork band, rows of vaulted windows.
 disk(0,0,0,1.1,16.3,16.3,shade)
 disk(0,0,1.1,1.5,16.6,16.6,stone)
 disk(0,0,1.5,15.6,15.3,15.3,cream)
 disk(0,0,15.6,16.3,15.4,16.54,stone)
 disk(0,0,16.3,17.1,16.66,16.66,ivory)
 disk(0,0,17.1,17.93,15.65,15.65,patina)
 disk(0,0,17.93,18.55,15.9,15.9,brass)
 disk(0,0,18.55,19.5,15.34,15.34,dark)
 guard(0,0,16.25,17.1,1.31,72)
 for(let i=0;i<18;i++){
  const a=i*tau/18,piers=a+PI/18
  wall(0,0,15.16,piers,8.48,.91,14.01,.92,ivory)
  for(const yy of [2.4,14.68])wall(0,0,15.26,piers,yy,1.25,1.2,1.07,stone)
  const r=15.28
  wall(0,0,r,a,8.1,2.93,8.16,.25,dark)
  const brightness=.76+.21*cos(i*2.65)
  lamp=brightness
  wall(0,0,r+.11,a,8.18,2.31,7.77,.16,glass)
  lamp=0
  wall(0,0,r+.24,a,8.49,.16,8.83,.16,brass)
  for(const yy of [6.9,9.76,12.12])wall(0,0,r+.25,a,yy,2.83,.14,.145,brass)
  wall(0,0,15.47,a,4.0,3.54,.48,.74,stone)
  lamp=brightness*.59
  shape(new T.CylinderGeometry(1.481,1.481,.24,16),r*sin(a),12.14,r*cos(a),1,1,1,dark,a,PI/2)
  lamp=0
  tube((r+.11)*sin(a),12.14,(r+.11)*cos(a),1.46,.125,brass,a,0,PI)
  dot((r+.19)*sin(a),12.85,(r+.19)*cos(a),.286,gold)
 }
 // Entry portico and stair.
 for(let i=0;i<7;i++)boxAt(0,.15+i*.132,23.38-i*.81,9,.29+i*.264,.85,0xf2daac)
 boxAt(0,1.05,17,9.1,1,3.8,cream)
 for(const x of [-3.88,3.88]){
  disk(x,18.17,1.52,7.85,.44,.44,ivory,12)
  disk(x,18.17,1.52,2.36,.63,.63,stone,12)
 }
 boxAt(0,4.68,15.62,5.2,6.52,.62,0x623b32)
 boxAt(0,4.62,15.99,.16,6.33,.16,gold)
 lamp=.88
 for(const x of [-1.23,1.23])boxAt(x,5.31,15.95,1.88,3.5,.18,glass)
 lamp=0
 boxAt(0,7.96,16.82,10.38,.67,5.4,cream)
 for(const s of [-1,1])boxAt(2.57*s,9.27,16.77,5.98,.53,5.9,patina,0,0,-s*.415)
 shape(new T.CylinderGeometry(3,3,.32,3),0,8.94,19.5,1.68,1,.46,ivory,0,-PI/2)
 dot(0,8.94,19.72,.47,gold)
 // Copper shutter halves. Leave the slot open along the sight line.
 const scopeYaw=1.19
 function cupola(x,z,y,r,panels,slot){
  const angle=(tau-slot)/panels
  for(let k=0;k<panels;k++){
   const a=scopeYaw+slot*.5+angle*k
   const paint=[sea,copper,sea,teal][k%4]
   shape(new T.SphereGeometry(r,3,9,0,angle+.001,0,PI/2),x,y,z,1,1,1,paint,a+PI/2)
   tube(x,y,z,r,.15,k===0?gold:patina,a-PI/2,0,PI/2)
  }
  if(slot)tube(x,y,z,r,.17,gold,scopeYaw-slot*.5-PI/2,0,PI/2)
  tube(x,y,z,r,.31,brass)
  for(let j=1;j<=2;j++){
   const phi=j*.456
   const band=new T.TorusGeometry(r*cos(phi),.106,5,52,tau-slot)
   shape(band,x,y+r*sin(phi),z,1,1,1,teal,scopeYaw-slot*.5-PI/2,PI/2)
  }
 }
 cupola(0,0,19.52,15.17,22,.55)
 shape(new T.SphereGeometry(13.71,28,12,0,tau,0,PI/2),0,19.52,0,1,1,1,dark)
 disk(0,0,34.38,34.99,2.18,1.68,brass)
 dot(0,35.63,0,.89,gold)
 clearance(0,0,36.69,16.4)
 // A brass refractor, inclined across the eastern edge of the roof.
 pack(root)
 masonry=false
 const altitude=.473
 const barrel=new T.Group()
 barrel.rotation.set(PI/2-altitude,scopeYaw,0,'YXZ')
 barrel.position.y=19.48
 root.add(barrel)
 for(const [lo,hi,r0,r1,c] of [
  [11,15,2.28,2.64,dark],[15,17,2.77,2.77,brass],[17,25,2.37,2.98,patina],
  [17.36,17.77,2.64,2.64,gold],[20,20.56,2.86,2.86,brass],[23.16,23.74,3.03,3.03,gold],
  [25,28.11,3.47,3.54,brass],[27.68,28.47,3.79,3.79,gold],[28.47,28.61,3.28,3.28,dark],
  [28.61,28.73,2.86,2.86,0x136b97]
 ])disk(0,0,lo,hi,r0,r1,c,28)
 shape(ball,-.91,28.736,.97,1.32,.08,.72,0x90eeed)
 dot(-1.64,28.79,-.23,.29,ivory)
 pack(barrel)
 masonry=true
 clearance(21,8.48,36.84,7.71)
 // West wing houses the rotating brass orrery.
 const ox=-22,oz=6
 disk(ox,oz,0,7.7,7.5,7.15,ivory)
 disk(ox,oz,7.7,8.43,7.8,7.8,teal)
 disk(ox,oz,8.43,8.83,7.94,7.94,cream)
 for(let j=0;j<12;j++){
  lamp=j%4===1?.06:.53
  wall(ox,oz,7.23,j*PI/6,4.49,1.61,4.68,.37,dark)
 }
 lamp=0
 guard(ox,oz,7.6,8.83,.87,32)
 disk(ox,oz,8.81,10.12,3,2.1,patina)
 disk(ox,oz,10.12,10.51,2.36,2.36,brass)
 clearance(ox,oz,23.7,8.2)
 const armillary=new T.Group()
 armillary.position.set(ox,16.75,oz)
 root.add(armillary)
 pack(root)
 masonry=false
 lamp=.14
 tube(0,0,0,6.42,.27,brass,0,.16)
 tube(0,0,0,5.82,.21,gold,.3,1.24)
 tube(0,0,0,5.56,.19,gold,1.19,-.37)
 tube(0,0,0,5.6,.19,gold,2.32,.25)
 shape(new T.SphereGeometry(1.86,16,12),0,0,0,1,1,1,yellow)
 dot(5.5,2.25,0,.66,copper)
 boxAt(0,0,0,.21,14.7,.21,brass)
 dot(0,7.54,0,.52,gold)
 pack(armillary)
 masonry=true
 lamp=0
 // Auxiliary dome is offset behind the terrace.
 disk(15,-14,0,8.8,7.41,7.33,cream)
 for(let i=0;i<13;i++){
  lamp=i%4===0?.08:.48
  wall(15,-14,7.24,i*tau/13,4.52,1.7,4.51,.49,glass)
 }
 lamp=0
 disk(15,-14,8.8,9.44,7.84,7.84,patina)
 cupola(15,-14,9.44,7.33,14,0)
 dot(15,17.01,-14,.56,brass)
 clearance(15,-14,17.8,8.4)
 // Ground-level planters follow the rim of the observatory.
 for(let j=0;j<32;j++){
  const a=tau*j/32
  if(j===0||j>20&&j<29||j>8&&j<16)continue
  const x=26*sin(a),z=26*cos(a)
  disk(x,z,.02,.78,1.64,1.86,stone,10)
  for(let i=0;i<12;i++){
   const vx=x+2*random()-1,vz=z+2*random()-1
   const yy=1.04+.83*random()
   shape(bud,vx,yy,vz,.78,.72,.69,i%3?0x4e9851:0x84a937)
   dot(vx,yy+.58,vz,.326,i%2?0xffba39:0xfff0cf)
  }
 }
 pack(root)
 // One soft, depth-tested halo for the orrery's little central sun.
 const halo=new T.Mesh(new T.PlaneGeometry(17,17),new T.ShaderMaterial({
  uniforms:{skyWeights},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 offset;
   void main(){
    vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
    centre.xy+=position.xy;offset=uv*2.-1.;
    gl_Position=projectionMatrix*centre;
   }`,
  fragmentShader:`
   uniform vec3 skyWeights;varying vec2 offset;
   void main(){
    float r=dot(offset,offset);
    float strength=.52*skyWeights.y+skyWeights.z;
    gl_FragColor=vec4(1.,.595,.215,strength*(.38*exp(-r*5.7)+.39*exp(-r*17.)));
   }`
 }))
 halo.material.userData.ownLight=true
 halo.position.copy(armillary.position)
 root.add(halo)
 return function observatoryStep(seconds,u){
  root.visible=u>.08&&camera.position.distanceToSquared(root.position)<1020*1020
  if(!root.visible)return
  halo.visible=skyWeights.value.x<.999
  armillary.rotation.y=seconds*.31+.55
  armillary.rotation.z=.27
 }
}
