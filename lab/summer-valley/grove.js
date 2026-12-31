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
function tree(x,z,h,blossom=false){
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
   branch(elbow,elbow.clone().lerp(pos,.74),h*.019,0x67503c)
  }
  grove.push([pos,size,size*(.62+rand()*.26),.05+.51*u+cos(theta)*.14+sin(theta)*.12+tint*.16,rand(),blossom?.93:tint])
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
  uniforms:{marks:{value:mask},clock:windClock,picture:paint,develop:blend,seasonWeights},
  vertexShader:`
  varying vec2 uvMark; varying float value; varying vec3 site;varying float species;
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
   species=instanceColor.z;
   gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`
  varying vec2 uvMark;varying float value;varying vec3 site;
  uniform sampler2D marks,picture;uniform float develop;uniform vec4 seasonWeights;varying float species;
  void main(){
   vec4 mark=texture2D(marks,uvMark);
   if(mark.a<.48)discard;
   float t=value+(mark.r-.57)*.62;
   vec3 c=mix(vec3(.009,.042,.065),vec3(.014,.183,.126),smoothstep(.15,.43,t));
   c=mix(c,vec3(.118,.395,.116),smoothstep(.42,.66,t));
   c=mix(c,vec3(.62,.752,.146),smoothstep(.654,.934,t));
   c=mix(c,vec3(.95,.91,.46),smoothstep(.94,1.22,t));
   if(seasonWeights.y<.999){
    float light=smoothstep(.04,.89,t);
    vec3 bud=mix(vec3(.019,.083,.086),vec3(.28,.65,.131),light);
    bud+=vec3(.51,.32,.27)*smoothstep(.69,1.13,t);
    vec3 blossom=mix(vec3(.103,.04,.087),vec3(.88,.306,.451),smoothstep(-.05,.71,t));
    blossom=mix(blossom,vec3(1.,.839,.803),smoothstep(.43,.88,t+.08*mark.r));
    bud=mix(bud,blossom,smoothstep(.61,.72,species+.047*mark.r));
    vec3 red=mix(vec3(.068,.021,.036),vec3(.731,.084,.013),light);
    vec3 gold=mix(vec3(.071,.064,.033),vec3(.988,.49,.038),light);
    vec3 maple=mix(gold,red,smoothstep(.32,.68,species+.105*mark.r));
    maple+=vec3(.38,.244,.041)*smoothstep(.58,1.,t);
    maple=mix(c*vec3(1.11,.75,.66),maple,smoothstep(.08,.27,species));
    vec3 pine=mix(vec3(.012,.06,.085),vec3(.154,.3,.354),light);
    vec3 frost=mix(vec3(.364,.526,.71),vec3(1.,.976,.921),smoothstep(.34,.9,t));
    float snow=smoothstep(.255,.608,t+.224*(mark.r-.42)+.146*species);
    c=seasonWeights.x*bud+seasonWeights.y*c+seasonWeights.z*maple+seasonWeights.w*mix(pine,frost,snow);
   }
   float d=distance(cameraPosition,site);
   c=mix(c,vec3(.28,.58,.68),smoothstep(26.,438.,d)*.79);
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
 grove.forEach(([pos,w,h,t,v,s=.12+v*.39],i)=>{
  mesh.setMatrixAt(i,m.makeScale(w,h,1).setPosition(pos));mesh.setColorAt(i,c.setRGB(t,v,s))
 })
 mesh.castShadow=true;mesh.customDepthMaterial=shadow
 scene.add(mesh)
}
function meadow(){
 // Paint a small set of clumps in one atlas. Vary only the placement and scale
 // of the clumps in the world so the flowers sway with their own stems.
 const atlas=document.createElement('canvas')
 atlas.width=atlas.height=768
 const ctx=atlas.getContext('2d')
 let state=373
 const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 function stroke(x,y,dx,dy,w,tone){
  const k=w/Math.hypot(dx,dy),u=dy*k,v=-dx*k
  ctx.fillStyle=tone
  ctx.beginPath();ctx.moveTo(x,y)
  ctx.lineTo(x+dx*.38+u,y+dy*.38+v)
  ctx.lineTo(x+dx+u*.44,y+dy+v*.44)
  ctx.lineTo(x+dx-u*.4,y+dy-v*.4)
  ctx.lineTo(x+dx*.56-u*.94,y+dy*.56-v*.94)
  ctx.closePath();ctx.fill()
 }
 const greens=['#498c47','#739e42','#a2c34d','#b2cc48','#d0db61','#e0e874']
 for(let j=0;j<16;j++){
  ctx.save();ctx.translate(j%4*192,Math.floor(j/4)*192)
  const kind=Math.floor(j/4)
  for(let n=0;n<57;n++){
   const x=22+r()*148,h=(1-Math.abs(x-90)/166)*(.38+r()*.62)
   stroke(x,187,(r()-.5)*34,-h*(kind?116:159),1.8+r()*4,greens[Math.floor(r()*5.96)])
  }
  const count=kind?3+Math.floor(6*r()):0
  for(let n=0;n<count;n++){
   const x=29+r()*133,y=27+r()*62,size=8+r()*13
   stroke(x-7,187,7,y-190,1.98,'#5e8e44')
   stroke(x-4,y+50,(r()-.5)*47,-29,5,'#93b942')
   const white=kind===2||r()<.13,accent=kind===3&&n<3
   for(let p=0;p<7;p++){
    const a=6.28*(p+r()*.28)/7
    stroke(x,y,size*cos(a),size*.55*sin(a)-size*.18,size*.34,
     accent?(p%2?'#ff8b4b':'#ffb25d'):white?(p%2?'#fff5ce':'#fffcef'):(p%2?'#ffce17':'#ffe64f'))
   }
   stroke(x-size*.32,y,size*.71,-1,size*.24,white?'#ffb41b':'#f49317')
  }
  ctx.restore()
 }
 const tex=new T.CanvasTexture(atlas)
 tex.colorSpace=T.SRGBColorSpace
 const verts=[],colors=[],uv=[],indices=[]
 function clump(x,z,w,h,angle,kind,tint){
  const dx=w*cos(angle)*.5,dz=w*sin(angle)*.5
  const i=verts.length/3,cell=Math.floor(r()*4)
  const u=cell*.25+.003,v=(3-kind)*.25+.003
  verts.push(x-dx,-.037,-z-dz,x+dx,-.037,-z+dz,x+dx,h,-z+dz,x-dx,h,-z-dz)
  uv.push(u,v,u+.244,v,u+.244,v+.244,u,v+.244)
  indices.push(i,i+1,i+2,i,i+2,i+3)
  for(let j=0;j<4;j++){
   const k=tint*(j<2?.64:1.13)
   colors.push(k,k,k)
  }
 }
 for(let i=0;i<13700;i++){
  const near=i<8300,x=(r()-.5)*(near?22:63),z=18+r()*(near?45:68)
  const path=abs(x-1.6*sin((z-19)*.089))
  if(wet(x,z)||path<1.12||z<19)continue
  const patch=.72*sin(z*.56+.98*cos(x*.62))+.56*cos(.83*x+.29*z)+.27*sin(x*1.5-z*1.4)
  const stripe=abs(x)>5.8&&abs(x)<9.7
  const blooms=patch+r()*.89+(stripe?.57:0)>.93
  const kind=blooms?(sin(z*.42+x*.35)>.68?2:r()<.13?3:1):0
  const h=(.27+r()*.24)*(kind?1.29:.87)*min(1,path-.65)
  const angle=(r()-.5)*2.86,tint=.88+.16*patch+r()*.19
  clump(x,z,kind?.92:1.08,h,angle,kind,tint)
  if(r()<.59)clump(x+.09,z+.07,1.05,h*.82,angle+1.57,0,tint)
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(indices)
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.computeVertexNormals()
 const mat=project(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:tex,alphaTest:.39}),true)
 // Shade the upward-facing canopy uniformly from either side of a clump.
 const compile=mat.onBeforeCompile
 mat.onBeforeCompile=shader=>{
  compile(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\ndiffuseColor.rgb/=mix(.21,1.,diffuseColor.a);').replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\nnormal=normalize(viewMatrix[1].xyz);')
 }
 const field=new T.InstancedMesh(geometry,mat,1)
 field.receiveShadow=false
 scene.add(field)
}





