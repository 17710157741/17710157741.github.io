// A pair of mute swans and their three cygnets. Local +X is the bill,
// +Y is up. Their swimming loop is clear of the quay and the sailboats.
function buildSwans(){
 const {sin,cos,atan2,PI}=Math
 const root=new T.Group(),clock={value:0}
 root.position.set(-59,-.83,-1104)
 scene.add(root)
 const draw=new T.Object3D(),v=new T.Vector3(),rgb=new T.Color()
 const eggshell=0xfff9e4,black=0x171d24
 function bird(chick,count){
  const white=chick?0xd4cbb9:eggshell
  const pos=[],tints=[],indices=[]
  const ball=new T.SphereGeometry(1,10,7)
  function vertex(p,c){
   pos.push(p.x,p.y,p.z)
   rgb.set(c);tints.push(rgb.r,rgb.g,rgb.b)
  }
  function plume(x,y,z,w,h,d,c,roll=0,turn=0,taper=0){
   draw.position.set(x,y,z);draw.rotation.set(0,turn,roll,'YXZ')
   draw.scale.set(w,h,d);draw.updateMatrix()
   const first=pos.length/3,points=ball.attributes.position
   for(let i=0;i<points.count;i++){
    v.fromBufferAttribute(points,i)
    const k=1+taper*v.x
    v.y*=k;v.z*=k
    vertex(v.applyMatrix4(draw.matrix),c)
   }
   for(const i of ball.index.array)indices.push(first+i)
  }
  // Long keeled breast and swept tail.
  plume(-.08,.111,0,.634,.276,.314,white,0,0,.23)
  plume(-.534,.235,0,.35,.105,.164,white,-.24,0,.71)
  for(const s of [-1,1]){
   const w=chick?.82:1
   plume(-.17,.251,.162*s,.48,.171*w,.158,white,-.155,s*.19,.28)
   // The raised primaries overlap the grey-blue undersides of each wing.
   for(let k=0;k<6;k++){
    const c=chick?[0xb3ada0,0xcac1b2,0xe5dccb][k%3]:
      [0xbcced3,0xe8eddf,eggshell,0xe4ebe5,0xfffcf0,0xfff6db][k]
    plume(-.331+.043*k,.224+.035*k*w,s*(.259-.022*k),.357-.016*k,.065,.078,
      c,-(.133+.035*k)*w,-s*.162,.52)
   }
   for(let k=0;k<4;k++){
    plume(.027-.055*k,.21+.034*k,s*(.285-.007*k),.207,.059,.046,
     k%2?white:chick?0xc1b9ad:0xe9efe9,-.08-.12*k,-s*.127,.25)
   }
  }
  // Sweep tapering cross-sections along an S instead of hinging separate
  // cylinders. Cygnets still have a much shorter and thicker-looking neck.
  const h=chick?.617:.953
  const curve=new T.CatmullRomCurve3([
   [.34,.174],[.508,.348],[chick?.466:.447,h*.65],[chick?.45:.384,h*.827],[.47,h*.971],[.624,h]
  ].map(([x,y])=>new T.Vector3(x,y,0)))
  const first=pos.length/3
  for(let i=0;i<=20;i++){
   const f=i/20,p=curve.getPointAt(f),n=curve.getTangentAt(f)
   const radius=.073+.113*(1-f)**4+.019*f**6
   for(let j=0;j<10;j++){
    const a=PI*.2*j
    v.set(p.x-n.y*cos(a)*radius,p.y+n.x*cos(a)*radius,sin(a)*radius)
    vertex(v,white)
    if(i===20)continue
    const k=first+i*10+j,l=first+i*10+(j+1)%10
    indices.push(k,l,k+10,l,l+10,k+10)
   }
  }
  plume(.621,h,0,.155,.118,.112,white,-.126)
  const bill=chick?0x64635a:0xf07821
  plume(.783,h-.065,0,.135,.041,.064,bill,-.374,0,-.17)
  plume(.78,h-.089,0,.128,.018,.062,chick?0x43413c:0xc64b1c,-.342)
  plume(.897,h-.109,0,.029,.019,.046,black,-.31)
  plume(.74,h-.018,0,.049,chick?.046:.064,.08,black,-.22)
  for(const s of [-1,1]){
   plume(.706,h-.017,s*.084,.061,.024,.021,black,-.39,s*.24)
   plume(.672,h+.005,s*.103,.026,.027,.014,black)
   plume(.68,h+.013,s*.115,.006,.006,.004,eggshell)
   plume(.816,h-.06,.05*s,.019,.006,.008,black,-.3)
  }
  ball.dispose()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  g.setIndex(indices);g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
   shader.uniforms.swimTime=clock
   shader.vertexShader='uniform float swimTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float t=.69*swimTime+instanceMatrix[3].x*.42;
    float neck=smoothstep(.33,.75,position.y)*smoothstep(.19,.42,position.x);
    float bend=neck*(.042+.27*pow(max(0.,sin(t)),6.));
    mat2 dip=mat2(cos(bend),-sin(bend),sin(bend),cos(bend));
    transformed.xy=dip*(transformed.xy-vec2(.43,.42))+vec2(.43,.42);
    transformed.z+=neck*.083*sin(t*1.63);
   `)
  }
  const flock=new T.InstancedMesh(g,mat,count)
  flock.frustumCulled=false;root.add(flock)
  return flock
 }
 const adults=bird(false,2),young=bird(true,3)
 const patch=new T.PlaneGeometry(6.6,4.8)
 patch.rotateX(-PI/2);patch.translate(-.55,0,0)
 const waves=new T.InstancedMesh(patch,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{seconds:clock},
  vertexShader:`
   varying vec2 p;varying float phase;varying vec3 eye;
   void main(){
    p=position.xz;phase=instanceMatrix[3].x*.63;
    vec3 cam=cameraPosition-(modelMatrix*instanceMatrix[3]).xyz;
    eye=cam*mat3(instanceMatrix)/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 p;varying float phase;varying vec3 eye;uniform float seconds;
   vec2 mirrorPoint(float x,float h){
    return (vec2(x,0.)*eye.y+h*eye.xz)/max(.01,eye.y+h);
   }
   float lineDistance(vec2 point,vec2 start,vec2 end){
    vec2 d=end-start;
    return length(point-start-d*clamp(dot(point-start,d)/max(.001,dot(d,d)),0.,1.));
   }
   void main(){
    float t=seconds+phase;
    vec2 q=p+.021*vec2(sin(p.y*13.+t),cos(19.*p.x-t));
    float d=length(q*vec2(1.,1.62));
    float shade=1.-smoothstep(.34,.78,d);
    float along=.54-q.x;
    float wing=abs(q.y)-.24-.29*along;
    float lead=1.-smoothstep(.011,.078,abs(d-.612));
    float vWake=1.-smoothstep(.016,.095,abs(wing+.034*sin(10.*q.x-2.*t)));
    vWake*=smoothstep(.24,1.,along)*(1.-smoothstep(1.3,4.,along));
    float ring=abs(fract((d-.128*t)*2.65)-.5);
    float eddy=(1.-smoothstep(.017,.13,ring))*(1.-smoothstep(.65,1.52,d));
    float rim=(.58*lead+.64*vWake+.38*eddy)*(.76+.23*sin(27.*q.x+t));
    // Smear the mirror image along the view ray, breaking it at each ripple.
    float water=sin(21.*q.y+17.*q.x-1.6*t)+.47*sin(44.*q.y-39.*q.x+1.1*t);
    vec2 drift=q+.066*water;
    float breast=lineDistance(drift*vec2(.69,1.),vec2(-.04,0.),mirrorPoint(-.06,.31)*vec2(.69,1.));
    float neck=lineDistance(drift,mirrorPoint(.46,.22),mirrorPoint(.56,.91));
    float glimmer=(1.-smoothstep(.056,.18,neck))*.19+(1.-smoothstep(.19,.41,breast))*.31;
    glimmer*=(.73+.26*water)*(1.-smoothstep(1.21,2.38,length(q)));
    vec3 c=mix(vec3(.005,.037,.078),vec3(.768,.908,.866),smoothstep(.01,.19,rim));
    c=mix(c,vec3(.927,.866,.69),smoothstep(.01,.115,glimmer)*(1.-shade));
    gl_FragColor=vec4(c,min(.72,shade*.58+rim+glimmer));
    #include <colorspace_fragment>
   }`
 }),5)
 waves.frustumCulled=false
 root.add(waves)
 const offsets=[.77,-.32,-1,-1.43,-1.87],sizes=[1.57,1.44,.78,.67,.73]
 const models=[adults,young,waves]
 studio.track('swan',[adults])
 for(const mesh of models)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return function swanStep(seconds,u){
  root.visible=u>.08&&camera.position.distanceToSquared(root.position)<240*240
  if(!root.visible)return
  clock.value=seconds
  for(let i=0;i<5;i++){
   const a=(seconds-18)*.142+offsets[i]+.037*sin(seconds*.52+i)
   const x=5.28*sin(a),north=-3.64*cos(a)+.21*sin(i*.9+seconds*.39)
   const heading=atan2(3.64*sin(a),5.28*cos(a))+.047*sin(seconds*.67+i)
   const size=sizes[i]
   draw.position.set(x,.012,-north);draw.rotation.set(0,heading,0,'YXZ')
   draw.scale.setScalar(size);draw.updateMatrix()
   waves.setMatrixAt(i,draw.matrix)
   draw.position.y=.019*sin(2.26*seconds+i)
   draw.rotation.z=.021*sin(1.77*seconds+i*3)
   draw.rotation.x=.025*cos(1.32*seconds+i)
   draw.updateMatrix()
   if(i<2)adults.setMatrixAt(i,draw.matrix)
   else young.setMatrixAt(i-2,draw.matrix)
  }
  for(const mesh of models)mesh.instanceMatrix.needsUpdate=true
 }
}
