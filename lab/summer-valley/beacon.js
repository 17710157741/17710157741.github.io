// Lantern island. All placement calls below use east, height, north.
function buildBeacon(){
 const {sin,cos,PI}=Math
 const group=new T.Group()
 const chalk=0xffefcf,red=0xe45134,navy=0x203e4a,bronze=0xb46a32,sand=0xcfac76
 const square=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(.57,0)
 const temp=new T.Object3D(),vec=new T.Vector3(),rgb=new T.Color()
 // Collapse static surfaces into a single draw for each independently moving part.
 let pos=[],colors=[]
 function shape(x,y,z,w,h,d,c,roll=0,turn=0,geo=square,pitch=0){
  temp.position.set(x,y,-z);temp.rotation.set(pitch,turn,roll,'YXZ')
  temp.scale.set(w,h,d);temp.updateMatrix()
  rgb.set(c)
  const attr=geo.attributes.position
  for(let i=0;i<(geo.index?geo.index.count:attr.count);i++){
   vec.fromBufferAttribute(attr,geo.index?geo.index.array[i]:i).applyMatrix4(temp.matrix)
   pos.push(vec.x,vec.y,vec.z);colors.push(rgb.r,rgb.g,rgb.b)
  }
 }
 function batch(island=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  mat.customProgramCacheKey=()=>island?'beacon-island':'beacon-sail'
  mat.onBeforeCompile=s=>{
   // The building, quay, and shoreline bushes share a single batch.
   // Use local upward faces for snow and vertex pigments for the shrubs.
   const varying='varying vec3 islandMark;\n'
   if(island){
    s.uniforms.seasonWeights=seasonWeights
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float shrub=step(max(color.r,color.b)+.063,color.g);
     float patchHue=.51+.29*sin(.72*position.x+1.6*position.z)+.19*cos(position.y*3.1-position.x*1.35);
     islandMark=vec3(normal.y,shrub,patchHue);
    `)
    s.fragmentShader=varying+'uniform vec4 seasonWeights;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float upward=smoothstep(.04,.77,islandMark.x);
     float leaves=islandMark.y;
     float patchHue=islandMark.z;
     float tone=dot(outgoingLight,vec3(.23,.59,.18));
     vec3 flowers=mix(vec3(.154,.411,.13),vec3(.964,.42,.558),smoothstep(.41,.69,patchHue));
     vec3 auburn=mix(vec3(.523,.063,.029),vec3(.988,.571,.096),patchHue);
     float lit=.32+.68*smoothstep(.014,.56,tone);
     outgoingLight=mix(outgoingLight,flowers*lit,leaves*seasonWeights.x);
     outgoingLight=mix(outgoingLight,auburn*lit,leaves*seasonWeights.z);
     float cover=max(upward,leaves*(.85+.14*patchHue));
     vec3 snow=mix(vec3(.182,.323,.493),vec3(.928,.958,.991),smoothstep(.0,.48,tone+.21*islandMark.x));
     snow*=.84+.19*patchHue;
     outgoingLight=mix(outgoingLight,snow,cover*seasonWeights.w);
     #include <opaque_fragment>`)
   }
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float haze=smoothstep(80.,1010.,length(vViewPosition));
    outgoingLight=mix(outgoingLight,vec3(.39,.629,.77),haze*.94);
    #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(g,mat)
  group.add(mesh);pos=[];colors=[]
  return mesh
 }
 const a=-82,b=1177,y=Math.ceil(terrain(a,b))+4
 function drum(bottom,top,r0,r1,color){
  const g=new T.CylinderGeometry(r1,r0,top-bottom,24)
  shape(a,y+(top+bottom)*.5,b,1,1,1,color,0,0,g)
  g.dispose()
 }
 drum(-15,.2,9.32,8.35,0x435467)
 drum(.2,.72,8.6,8.6,0xdfc59a)
 drum(.72,2,6.45,6.13,navy)
 for(let i=0;i<5;i++){
  const r=6-i*.49,base=2+i*5.7
  drum(base,base+5.7,r,r-.49,i%2?red:chalk)
  for(let k=0;k<4;k++){
   const t=k*PI/2,u=sin(t),v=-cos(t)
   for(const [dist,w,h,col] of [[r-.24,1.26,2.38,0xc09873],[r-.11,.96,2.01,navy],[r-.035,.12,2.01,sand]]){
    shape(a+u*dist,y+base+2.96,b+v*dist,w,h,.25,col,0,t)
   }
   shape(a+u*r,y+base+1.93,b+v*r,1.44,.22,.59,sand,0,t)
  }
 }
 drum(30.5,31.9,3.54,4.76,navy)
 drum(31.9,32.4,5.04,5.04,0xe68c47)
 drum(32.4,33.15,3.09,3.09,navy)
 drum(33.15,37.88,2.59,2.59,0xffd469)
 drum(37.88,38.46,3.49,3.49,navy)
 drum(38.46,41.48,3.74,.35,red)
 drum(41.47,43.32,.16,.12,bronze)
 drum(43.32,43.84,.36,.19,sand)
 for(let i=0;i<24;i++){
  const theta=i*PI/12,u=sin(theta),v=-cos(theta)
  shape(a+4.81*u,y+33.12,b+4.81*v,.13,1.47,.13,navy)
  for(const h of [33.15,33.8])shape(a+4.78*u,y+h,b+4.78*v,1.33,.117,.13,navy,0,theta)
  if(i%3===0)shape(a+2.64*u,y+35.5,b+2.64*v,.26,4.84,.26,navy,0,theta)
  // Block courses on the stone footing.
  for(let j=0;j<12;j++){
   const r=8.38+.073*j,t=theta+j*.13
   shape(a+r*sin(t),y-.56-j*1.13,b-r*cos(t),r*.25,1.055,.25,
    [0x788987,0x969689,0x687a80,0x8e9a98][(i+j*i+2*j)%4],0,t)
  }
 }
 shape(a,y+2.78,b-6.02,2.27,3.89,.44,0x713b29)
 shape(a,y+4.8,b-6.2,3.1,.38,1.2,navy)
 // Keeper's cottage, lower terrace and a stone stair down to the dock.
 const cx=-63,cz=1177,cy=Math.ceil(terrain(cx,cz))+4
 shape(cx,cy-7,cz,15,14,10,0x45535b)
 for(let row=0;row<12;row++)for(const side of [-1,1]){
  for(const zWall of [false,true]){
   const half=zWall?7.53:5.03
   for(let j=-1;j<8;j++){
    const start=j*2.15-half+(row%2)*1.075
    const lo=Math.max(-half,start),hi=Math.min(half,start+2.06)
    if(hi-lo<.15)continue
    const hue=[0x889495,0xaf9980,0x6a8083,0x899083,0x737e79][(j+4+row*13+side)%5]
    shape(cx+(zWall?(hi+lo)/2:7.53*side),cy-.76-1.11*row,cz+(zWall?5.03*side:(hi+lo)/2),
      zWall?hi-lo:.18,1.04,zWall?.18:hi-lo,hue)
   }
  }
 }
 shape(cx,cy,cz,15.4,.51,10.4,sand)
 shape(cx,cy+2.74,cz,13.7,5.3,8.6,chalk)
 for(let i of [-1,1]){
  shape(cx,cy+6.71,cz+i*2.39,15.2,.53,5.86,0xc44525,0,0,square,-.55*i)
 }
 for(let i=0;i<14;i++)shape(cx,cy+5.4+.2*i,cz,13.7,.24,8.6-.61*i,chalk)
 for(const side of [-1,1]){
  shape(cx+6.85*side,cy+3,cz,.31,3,2,navy)
  shape(cx+7.035*side,cy+3,cz,.17,3,.12,sand)
  shape(cx+7.035*side,cy+3,cz,.17,.13,2,sand)
  shape(cx,cy+5.33,cz+4.4*side,14,.32,.35,0x56342b)
  for(const s of [-1,1]){
   shape(cx+7.38*side,cy+6.65,cz+s*2.39,.33,.41,5.86,0x56342b,0,0,square,-.55*s)
  }
  for(let i=0;i<24;i++){
   const k=i*.59-6.94,run=2.43+2.03*sin(i*9.735)
   shape(cx+k,cy+7.007+(2.39-run)*.614,cz+run*side,.22,.07,1.15,i%3?0xee8d5f:0xaf391b,0,0,square,-.55*side)
  }
 }
 for(let i=0;i<32;i++){
  const p=i/31,t=p*PI*.58
  shape(a+9*sin(t),y+.63-(y+.23-cy)*p,b-9*cos(t),.67,.43,2.38,0xc0ad8e,0,t)
  if(i%5===0)shape(a+10*sin(t),y+1.1-(y+.23-cy)*p,b-10*cos(t),.22,1.22,.22,navy)
 }
 for(let i=0;i<69;i++){
  const t=i*.831,s=6.9+2.7*sin(i*12.2)
  const u=cx+s*sin(t),v=cz+.9*s*cos(t)
  if(Math.abs(cx-u)<2.16||v>cz+2)continue
  const h=terrain(u,v)
  shape(u,h+.68,v,2.34,2.68+1.38*sin(t*4.),2.24,i%4?0x417652:0x88aa40,t,0,stone)
 }
 shape(cx,cy+1.89,cz-4.4,1.95,3.6,.33,navy)
 shape(cx+4.2,cy+7.61,cz+1.3,1.18,4,1.1,0x924539)
 shape(cx+4.2,cy+9.47,cz+1.3,1.42,.34,1.34,navy)
 shape(cx+4.2,cy+9.74,cz+1.3,1.55,.22,1.45,0xc17b59)
 flues.push([cx+4.2,cy+9.85,-cz-1.3])
 for(const i of [-1,1])for(const j of [1,-1]){
  shape(cx+i*4.12,cy+2.85,cz+j*4.36,2,2,.19,navy)
  shape(cx+i*4.12,cy+2.85,cz+j*4.48,.13,2,.12,chalk)
  shape(cx+i*4.12,cy+2.85,cz+j*4.48,2,.13,.12,chalk)
  shape(cx+i*6.6,cy+2.81,cz+j*4.38,.29,5.07,.23,navy)
 }
 for(let i=0;i<21;i++){
  const p=i/20
  shape(cx,cy*(1-p)+.49*p,cz-5.3-p*9,2.8,.59,.56,0xc39c73)
  for(const side of [-1,1]){
   if(i%4===0)shape(cx+1.36*side,cy*(1-p)+.49*p+.62,cz-5.3-p*9,.14,1.66,.14,navy)
   if(i===0){
    const length=Math.hypot(9,cy-.49),pitch=Math.atan2(cy-.49,9)
    for(const level of [-.29,1.42])
     shape(cx+1.36*side,(cy+.49)*.5+level,cz-9.8,.19,.19,length+.35,0x815338,0,0,square,pitch)
   }
  }
 }
 for(let i=0;i<36;i++){
  shape(cx,.43,1163-i*.57,3.2,.29,.54,i%3?0xab7752:0xdeae7d)
  if(i%6===0)for(let s of [-1,1])shape(cx+1.47*s,-.33,1163-i*.57,.28,3.21,.28,navy)
 }
 for(let i=0;i<65;i++){
  const u=-118+i*1.04,v=1164+6*sin(3.2+u*.121)+1.4*cos(i*.76)
  const h=terrain(u,v)
  if(h<-.62||Math.abs(cx-u)<2)continue
  shape(u,h,v,1.2+sin(i)*.45,1.32+sin(i*1.15),1.69,i%3?0x698f3f:0xb5ca48,i,0,stone)
 }
 // Heather gathers in wind-shaped clumps above the pale shingle.
 for(let i=0;i<16;i++){
  const u=-144+i*6.92,v=1176+7.82*sin(i*.36)+5.4*cos(i*2.8)
  for(let j=0;j<19;j++){
   const t=i*.81+2.403*j,r=Math.sqrt(j)*1.02
   const x=u+sin(t)*r,z=v+cos(t)*r*.58
   const h=terrain(x,z)
   if(h<1.6||Math.hypot(x-a,z-b)<10.3||Math.abs(x-cx)<8.7)continue
   const size=.68+.24*sin(j*3.56+i)
   shape(x,h+.23*size,z,size*1.34,size,size*1.12,[0x417652,0x88aa40,0x79a544][j%3],.3*sin(t),t,stone)
  }
 }
 batch(true)
 if(typeof distantObstacles!=='undefined')distantObstacles.push([a,b,y+44,6],[cx,cz,cy+10,8])
 const lamp=new T.Vector3(a,y+35.5,-b)
 // Keep the glass independent of the scene's dusk grading. Set each pane
 // just behind the timber muntins so the exterior frames remain visible.
 const panes=new T.InstancedMesh(square,new T.MeshBasicMaterial({color:0xffae51,transparent:true,depthWrite:false}),6)
 panes.material.userData.ownLight=true
 let pane=0
 for(const sign of [-1,1]){
  for(const s of [-1,1]){
   temp.position.set(cx+s*4.12,cy+2.85,-cz-sign*4.466)
   temp.scale.set(1.93,1.93,.031)
   temp.rotation.set(0,0,0);temp.updateMatrix()
   panes.setMatrixAt(pane++,temp.matrix)
  }
  temp.position.set(cx+sign*7.009,cy+3,-cz)
  temp.scale.set(.033,2.95,1.94);temp.updateMatrix()
  panes.setMatrixAt(pane++,temp.matrix)
 }
 group.add(panes)
 const lens=new T.Mesh(new T.CylinderGeometry(2.612,2.612,4.7,24,1,true),
   new T.MeshBasicMaterial({color:0xffdd80}))
 lens.material.userData.ownLight=true
 lens.position.copy(lamp);group.add(lens)
 const glow=new T.Sprite(new T.SpriteMaterial({color:0xffcb58,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}))
 glow.material.userData.ownLight=true
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [u,o] of [[0,1],[.095,.96],[.18,.54],[.39,.175],[1,0]])grad.addColorStop(u,'rgba(255,255,255,'+o+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 glow.material.map=new T.CanvasTexture(canvas)
 group.add(glow)
 // The centre of the moving shaft meets the lake 145 m from the tower.
 const angle=Math.atan2(lamp.y+.83,145)
 const beam=new T.Mesh(new T.CylinderGeometry(29,1.31,208,32,1,true),new T.ShaderMaterial({
  uniforms:{skyWeights},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,
  vertexShader:`
   varying float along;varying vec3 viewDir,sideNormal;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    along=uv.y;viewDir=p.xyz;sideNormal=normalMatrix*normal;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform vec3 skyWeights;varying float along;varying vec3 viewDir,sideNormal;
   void main(){
    float edge=abs(dot(normalize(viewDir),normalize(sideNormal)));
    float width=smoothstep(.02,.69,edge)*(.54+.46*edge);
    float reach=1.-smoothstep(.07,.99,along);
    float strength=dot(skyWeights,vec3(.063,.295,.496));
    gl_FragColor=vec4(1.,.719,.291,strength*width*reach/(1.+along*2.7));
   }`
 }))
 beam.material.userData.ownLight=true
 beam.rotation.z=-PI/2-angle;beam.position.set(104*cos(angle),-104*sin(angle),0)
 const swivel=new T.Group();swivel.position.copy(lamp);swivel.add(beam);group.add(swivel)
 function boat(x,z,angle,size,tint){
  const hull=new T.CylinderGeometry(1,.7,1,12)
  shape(0,.39,0,2.1,1.69,5.4,navy,0,0,hull)
  shape(0,1.19,0,2.14,.28,5.48,chalk,0,0,hull)
  shape(0,1.46,0,1.81,.22,4.76,bronze,0,0,hull)
  shape(0,8.7,0,.19,15,.19,navy)
  for(let side of [-1,1]){
   const h=side<0?15.6:12
   for(let j=0;j<6;j++){
    const u=j/6,v=(j+1)/6
    const front=k=>[.9*sin(k*PI),h-(h-1.88)*k,side*(.21+k*5.16)]
    const back=k=>[0,h-(h-2.2)*k,side*.18]
    const c=new T.Color(side===1?chalk:j===1||j===4?0xffebb2:tint)
    for(const pt of [front(u),front(v),back(u),back(u),front(v),back(v)]){
     pos.push(...pt);colors.push(c.r,c.g,c.b)
    }
   }
  }
  for(const s of [-1,1])shape(s*1.41,.11,1.21,.29,.04,8,0xade6d8,0,s*.14)
  const model=batch();model.scale.setScalar(size);model.position.set(x,-.78,-z);model.rotation.y=angle
  hull.dispose()
  if(typeof distantObstacles!=='undefined')distantObstacles.push([x,z,16*size,4*size])
  return model
 }
 const boats=[boat(-44,1132,-.92,.93,0xe65536),boat(-135,1118,1.15,1.23,0xffba24),boat(45,1217,.99,1.24,0x00a89a)]
 scene.add(group)
 return t=>{
  const d=camera.position.distanceTo(lamp)
  group.visible=d<1020
  if(!group.visible)return
  swivel.rotation.y=.78*t
  vec.subVectors(camera.position,lamp).normalize()
  glow.position.copy(lamp).addScaledVector(vec,2.91)
  const pulse=Math.pow(Math.max(0,vec.x*cos(.78*t)-vec.z*sin(.78*t)),8)
  const night=skyWeights.value.z+.67*skyWeights.value.y
  panes.visible=night>.001
  panes.material.opacity=night
  glow.scale.setScalar((16+Math.min(450,d)*.063)*(1+pulse*.41+night*.33))
  glow.material.opacity=.48+.31*pulse+.26*night
  for(const [i,boat] of boats.entries()){
   boat.rotation.z=sin(t*.89+i*3)*.06;boat.position.y=-.78+.092*cos(t*1.77+i)
  }
 }
}



