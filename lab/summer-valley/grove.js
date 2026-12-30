// A segmented tree skeleton carries irregular clusters of leaf marks.
// The mask stores the local value of each mark, independent of the sun.
const grove=[],twig=new THREE.CylinderGeometry(.28,.5,1,6)
const windClock={value:0}
function branch(a,b,r,color){
 const delta=b.clone().sub(a)
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize())
 const matrix=new T.Matrix4().compose(a.clone().lerp(b,.5),q,new T.Vector3(r,delta.length()+.07,r))
 if(!batches.has(twig))batches.set(twig,[])
 batches.get(twig).push([matrix,color])
}
function tree(x,z,h){
 obstacles.push([x,z,h])
 const near=Math.hypot(x,z)<83, tint=rand()
 const root=new T.Vector3(x,-.1,-z)
 const joint=root.clone().add(new T.Vector3((rand()-.5)*.8,h*.34,(rand()-.5)*.8))
 const tip=joint.clone().add(new T.Vector3((rand()-.5)*.9,h*.44,(rand()-.5)*.9))
 branch(root,joint,h*.066,0x4b3b38)
 branch(joint,tip,h*.05,0x544235)
 const count=near?22:11
 for(let k=0;k<count;k++){
  const u=(k+.5)/count,theta=k*2.399+tint*4
  const spread=h*(.16+.124*rand())*Math.sqrt(1-u)
  const pos=new T.Vector3(x+spread*cos(theta),h*(.41+u*.53+rand()*.07),-z+spread*sin(theta))
  const size=h*(.32+.14*rand())*(near?.9:1.13)
  if(near&&k%3===0){
   const elbow=joint.clone().lerp(pos,.54);elbow.y-=.03*h
   branch(joint,elbow,h*.031,0x594337)
   branch(elbow,pos,h*.019,0x67503c)
  }
  grove.push([pos,size,size*(.62+rand()*.26),.05+.51*u+cos(theta)*.14+sin(theta)*.12+tint*.16,rand()])
 }
}
// Low, overlapping bushes break up the boundary between meadow and woods.
function hedge(x,z,h){
 for(let i=0;i<5;i++){
  const size=h*(.6+.6*rand())
  grove.push([new T.Vector3(x+(rand()-.5)*2*h,size*.36,-z+(rand()-.5)*h),size*1.6,size,.23+rand()*.51,rand()])
 }
}
function leafMask(){
 const area=document.createElement('canvas')
 area.width=area.height=512
 const ctx=area.getContext('2d')
 for(let j=0;j<4;j++){
  const cx=j%2*256+128,cy=Math.floor(j/2)*256+128
  const clusters=[]
  for(let i=0;i<43;i++){
   const a=rand()*6.28,r=Math.sqrt(rand())*89
   clusters.push([cos(a)*r,sin(a)*r,21+rand()*19])
  }
  clusters.sort((a,b)=>b[1]-a[1])
  for(const [x,y,r] of clusters){
   const value=82+rand()*90
   for(let i=0;i<74;i++){
    const a=rand()*6.28,d=Math.sqrt(rand())*r
    const px=x+d*cos(a),py=y+d*sin(a)
    if(abs(px)>117||abs(py)>117)continue
    ctx.save()
    ctx.translate(cx+px,cy+py)
    ctx.rotate(.58*sin(py*.11)+rand()*1.7-1.07)
    const grey=Math.round(value+rand()*58-25-sin(a)*26)
    ctx.fillStyle='rgb('+grey+','+grey+','+grey+')'
    const w=2+rand()*6
    ctx.beginPath();ctx.moveTo(-w,1);ctx.lineTo(-.5*w,-w*.49);ctx.lineTo(w*.9,-.38*w)
    ctx.lineTo(w,w*.05);ctx.lineTo(-.12*w,w*.53);ctx.closePath();ctx.fill()
    ctx.restore()
   }
  }
 }
 return new T.CanvasTexture(area)
}
function plantGrove(){
 const mask=leafMask()
 const geometry=new T.PlaneGeometry(1,1)
 const material=new T.ShaderMaterial({
  uniforms:{marks:{value:mask},clock:windClock,picture:paint,develop:blend},
  vertexShader:`
  varying vec2 uvMark; varying float value; varying vec3 site;
  uniform float clock;
  void main(){
   vec3 o=instanceMatrix[3].xyz;
   vec2 dims=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   float phase=o.x*.76+o.z*.18;
   vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
   vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
   site=o+right*position.x*dims.x+up*position.y*dims.y;
   site.x+=.018*dims.y*sin(clock*1.7+phase)*uv.y;
   vec4 eye=viewMatrix*vec4(site,1.);
   uvMark=(uv+vec2(floor(instanceColor.y*2.),floor(fract(instanceColor.y*2.)*2.)))*.5;
   value=instanceColor.x+.32*position.y+.09*position.x;
   gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`
  varying vec2 uvMark;varying float value;varying vec3 site;
  uniform sampler2D marks,picture;uniform float develop;
  void main(){
   vec4 mark=texture2D(marks,uvMark);
   if(mark.a<.48)discard;
   float t=value+(mark.r-.57)*.62;
   vec3 c=mix(vec3(.009,.042,.065),vec3(.014,.183,.126),smoothstep(.15,.43,t));
   c=mix(c,vec3(.118,.395,.116),smoothstep(.42,.66,t));
   c=mix(c,vec3(.62,.752,.146),smoothstep(.654,.934,t));
   c=mix(c,vec3(.95,.91,.46),smoothstep(.94,1.22,t));
   float d=distance(cameraPosition,site);
   c=mix(c,vec3(.28,.58,.68),smoothstep(27.,235.,d)*.84);
   vec2 p=vec2(.49,.49)+(site.xy-vec2(0.,2.26))*vec2(.917,.73)/max(.01,-site.z);
   float edge=smoothstep(.0,.21,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
   c=mix(c,texture2D(picture,p).rgb,edge*(1.-smoothstep(.05,.94,develop)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 material.map=mask;material.alphaTest=.49
 const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mask,alphaTest:.49,side:T.DoubleSide})
 shadow.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
   vec4 eye=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
   eye.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   vMapUv*=.5;
   gl_Position=projectionMatrix*eye;`)
 }
 const mesh=new T.InstancedMesh(geometry,material,grove.length)
 const m=new T.Matrix4(),c=new T.Color()
 grove.forEach(([pos,w,h,t,v],i)=>{
  mesh.setMatrixAt(i,m.makeScale(w,h,1).setPosition(pos));mesh.setColorAt(i,c.setRGB(t,v,0))
 })
 mesh.castShadow=true;mesh.customDepthMaterial=shadow
 scene.add(mesh)
}
function meadow(){
 const verts=[],colors=[]
 const C=new T.Color()
 function point(x,y,z,c){verts.push(x,y,-z);colors.push(c.r,c.g,c.b)}
 function blade(x,y,z,w,h,dx,dz,c){
  point(x-w,y,z,C.copy(c).multiplyScalar(.45));point(x+w,y,z+.01,C)
  point(x+dx,y+h,z+dz,c)
 }
 const shades=[0x72a63c,0xaac14a,0xf5df60,0x49894a,0xbbd848].map(c=>new T.Color(c))
 const petals=[0xfffcee,0xffd426,0xf98446,0xffed81].map(c=>new T.Color(c))
 for(let i=0;i<22500;i++){
  const x=rand()*63-31.5,z=rand()*90-5
  const path=abs(x-1.6*sin((z-19)*.089))
  if(wet(x,z)||path<1||z<19)continue
  const h=(.145+rand()*.35)*min(1,path-.75)
  const p=sin(x*1.63+sin(z*2.7))+.8*sin(z*.94-x*.7)
  const shade=p>.45?shades[1]:pick(shades)
  for(let j=0;j<4;j++)blade(x+rand()*.32,-.04,z+rand()*.3,.023,h*(.45+rand()*.55),(rand()-.34)*.21,(rand()-.5)*.24,shade)
  if(p>.63&&rand()<.74||rand()<.047||abs(x)>6&&abs(x)<9&&sin(z*.69)>.03){
   const H=h+.109
   blade(x,-.025,z,.016,H,.05,0,shades[3])
   const flower=p>1.3?petals[1]:pick(petals)
   for(let j=0;j<5;j++){
    const angle=j*1.256,size=.044+rand()*.076
    const a=cos(angle)*size,b=sin(angle)*size
    point(x+.05,H-.051,z,petals[1])
    point(x+.05+a-.46*b,H,z+b+.46*a,flower)
    point(x+.05+a+.46*b,H+.02,z+b-.46*a,flower)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const mat=project(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),true)
 const field=new T.InstancedMesh(geometry,mat,1)
 field.receiveShadow=true
 scene.add(field)
}



