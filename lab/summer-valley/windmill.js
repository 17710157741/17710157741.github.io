// Flour mill at the bend in the western meadow. Local +Z points towards the bridge.
function buildWindmill(){
 const cx=-32,cz=67,front=.73,pi=Math.PI,turn=pi*2
 const c=Math.cos(front),s=Math.sin(front)
 let state=2707
 const r=()=> (state=state*16807%2147483647)/2147483647
 const dark=0x49332b,oak=0x885336,beam=0x653d2c,iron=0x2d3938,ochre=0xc68746
 const plaster=0xffe6bc,tile=0xbd532e,teal=0x256163
 function piece(u,y,v,w,h,d,color,angle=0,tilt=0,geo=box){
  dab(cx+u*c+v*s,y,cz+u*s-v*c,w,h,d,color,tilt,geo,front+angle)
 }
 function polar(a,rad,y,w,h,d,color,tilt=0){
  piece(Math.sin(a)*rad,y,Math.cos(a)*rad,w,h,d,color,a,tilt)
 }
 function drum(y,bottom,top,h,color,n=24){
  piece(0,y,0,1,1,1,color,0,0,new T.CylinderGeometry(top,bottom,h,n))
 }
 obstacles.push([cx,cz,15.2])
 // Masonry plinth and the narrowing lime-washed tower.
 drum(.74,3.15,3.01,1.52,0x8b8776)
 drum(5.83,2.96,2.03,8.8,plaster)
 drum(1.48,3.08,3.06,.17,0xac9f87)
 drum(9.26,2.28,2.23,.17,beam)
 drum(9.83,2.145,2.095,.99,oak)
 for(let i=0;i<24;i++){
  const a=turn*(i+.5)/24
  polar(a,2.115,9.82,.095,1.02,.16,beam)
  for(let j=0;j<4;j++)polar(a+.042*(j%2),3.12-.033*j,.18+j*.36,.64+r()*.11,.26+r()*.055,.043,[0x99977e,0xb3a38b,0x6a726b,0xaaa18b][Math.floor(r()*4)])
 }
 for(let i=0;i<88;i++){
  const y=1.82+r()*7.32,a=(Math.floor(r()*24)+.5)*turn/24
  polar(a,(2.96-(y-1.43)*.10568)*.9915,y,.1+r()*.36,.054+r()*.095,.023,r()<.5?0xf3d4a3:0xffeecb)
 }
 // Door, two galleries of shuttered windows and window boxes.
 for(let i=0;i<6;i++){
  const a=i*turn/6
  if(i===0||i===3){
   polar(a,3.01,1.33,1.78,2.68,.17,dark)
   for(let j=-3;j<=3;j++)piece(j*.203,.998,(i===0?1:-1)*3.11,.193,1.97,.087,j%2?teal:0x276d6a)
   polar(a,3.15,2.31,1.39,.45,.05,0xf6b956)
   for(let j=-1;j<=1;j++)piece(j*.32,2.31,(i===0?1:-1)*3.2,.063,.49,.075,dark)
   for(const y of [.34,1.83])polar(a,3.19,y,1.49,.12,.1,iron)
   polar(a,3.12,2.73,2.12,.15,.95,oak)
   polar(a,3.33,.092,2.25,.19,.95,0xb4a38c)
  }
  for(const y of [2.83,6.85]){
   if(y<3&&i%3===0)continue
   const rad=2.98-(y-1.43)*.10568
   const pane=(u,v,w,h,d,col)=>piece(Math.sin(a)*rad+Math.cos(a)*u,y+v,Math.cos(a)*rad-Math.sin(a)*u,w,h,d,col,a)
   polar(a,rad,y,1.04,1.55,.18,dark)
   polar(a,rad+.1,y,.824,1.27,.064,0x224a54)
   polar(a,rad+.15,y,.063,1.34,.04,0xffdba6)
   polar(a,rad+.15,y+.16,.87,.07,.04,0xffdba6)
   for(const side of [-1,1]){
    pane(side*.697,0,.329,1.45,.16,teal)
    for(const dy of [-.54,.54])pane(side*.697,dy,.31,.076,.203,0x153b39)
   }
   polar(a,rad+.124,y-.78,1.31,.11,.44,oak)
   if(i%2)continue
   polar(a,rad+.223,y-.717,1.07,.21,.35,0x9d5534)
   for(let j=-3;j<=3;j++){
    const u=j*.147
    piece(Math.sin(a)*(rad+.36)+Math.cos(a)*u,y-.575,Math.cos(a)*(rad+.36)-Math.sin(a)*u,.23,.22,.21,0x538742,0,r(),leaf)
    piece(Math.sin(a)*(rad+.43)+Math.cos(a)*u,y-.49+r()*.06,Math.cos(a)*(rad+.43)-Math.sin(a)*u,.13,.14,.12,j%2?0xff6935:0xffe17a,0,r(),leaf)
   }
  }
 }
 // Plank balcony, handrail and angled braces.
 drum(4.09,3.68,3.68,.17,dark)
 for(let i=0;i<24;i++){
  const a=i*turn/24,b=a+pi/24
  polar(b,3.496,4.21,.89,.12,.58,i%3?oak:ochre)
  polar(a,3.55,4.61,.111,1.18,.104,beam)
  for(const y of [4.57,5.09]){
   polar(b,3.514,y,.962,.1,.11,oak)
  }
  if(i%2===0)polar(b,3.52,4.67,.092,.968,.066,dark,.986)
  if(i%2===0){
   const brace=new T.CylinderGeometry(.094,.087,1.33,5)
   brace.rotateX(.68)
   piece(3.08*Math.sin(a),3.54,3.08*Math.cos(a),1,1,1,beam,a,0,brace)
  }
 }
 // Terracotta cap with stepped courses, lapped wood and copper finial.
 drum(10.24,2.57,2.66,.25,dark)
 for(let i=0;i<7;i++){
  const base=2.77-i*.376
  drum(10.53+i*.331,base,base-.416,.375,i%3?tile:0xd66637,16)
 }
 drum(12.81,.271,.118,.414,iron,10)
 drum(13.13,.061,.061,.64,dark,8)
 piece(0,13.43,0,.294,.31,.29,ochre,0,0,leaf)
 const axle=new T.CylinderGeometry(.224,.224,2.34,12)
 axle.rotateX(pi/2)
 piece(0,9.71,3.13,1,1,1,iron,0,0,axle)
 // The moving sails share an instanced mesh, independent of the static shadow map.
 const sails=new T.Group(),parts=[]
 function plank(a,u,v,z,w,h,d,col,slant=0){
  const m=new T.Matrix4().makeRotationZ(a+slant)
  m.scale(new T.Vector3(w,h,d))
  m.setPosition(u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),z)
  parts.push([m,col])
 }
 for(let i=0;i<4;i++){
  const a=i*pi/2
  plank(a,0,3.15,.016,.195,6.31,.185,beam)
  plank(a,.083,3.2,.12,.042,6.07,.044,ochre)
  plank(a,1.17,4.11,0,.079,4.37,.095,beam)
  plank(a,.844,4.118,-.02,.059,4.32,.08,dark)
  for(let j=0;j<12;j++)plank(a,.566,1.983+j*.383,.012,1.43,.052,.098,oak)
  for(let j=0;j<10;j++){
   const h=2.15+j*.382
   plank(a,.47,h,.067,.78,.365,.036,j===8?0xcb5a30:j%3===1?0xfce6b8:0xfff1cc)
   plank(a,.81,h,.087,.051,.365,.026,0xf0cd91)
  }
  plank(a,.544,6.163,0,1.418,.116,.122,tile)
 }
 plank(0,0,0,.21,.81,.81,.3,dark,.7854)
 plank(0,0,0,.39,.523,.523,.135,ochre)
 plank(0,0,0,.49,.245,.245,.101,iron,.7854)
 const rotor=new T.InstancedMesh(box,new T.MeshLambertMaterial(),parts.length)
 parts.forEach(([m,tint],i)=>{rotor.setMatrixAt(i,m);rotor.setColorAt(i,new T.Color(tint))})
 sails.position.set(cx+s*4.16,9.71,-cz+c*4.16);sails.rotation.y=front
 sails.add(rotor);scene.add(sails)
 // Arcing split-rail fence. A path through the wheat leads to the front steps.
 for(let i=2;i<34;i++){
  const a=turn*i/36,b=a+pi/36
  if(abs(i-18)<2)continue
  polar(a,11.3,.46,.122,.95+r()*.22,.15,beam)
  if(i!==16&&i!==33)for(const y of [.37,.83])polar(b,11.26,y,1.98,.12,.083,oak)
 }
 for(let i=0;i<45;i++)piece(.47*Math.sin(i*.12),.018,3.5+i*.306,1.75+r()*.45,.041,.593,0xdaba80,r()*.2,0,leaf)
 const stalks=[],tones=[]
 function tuft(x,y,z,color){
  stalks.push(cx+x*c+z*s,y,-cz-x*s+z*c)
  const dye=new T.Color(color)
  tones.push(dye.r,dye.g,dye.b)
 }
 for(let i=0;i<5200;i++){
  const a=r()*turn,k=3.56+Math.sqrt(r())*7.52,u=k*Math.sin(a),v=k*Math.cos(a)
  if(abs(u-.47*Math.sin(v*.41))<1.17)continue
  const h=.55+.19*Math.sin(u*1.72+v*.39)+r()*.357
  for(const d of [-1,1]){
   tuft(u+d*.09,0,v,0x889043);tuft(u+d*.05,h*.8,v+.07,0xd6ac38);tuft(u+.09,h,v+.04,0xffe08a)
  }
 }
 const field=new T.BufferGeometry()
 field.setAttribute('position',new T.Float32BufferAttribute(stalks,3));field.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 // Spring blades, ripening heads, the short stubble left by a scythe and
 // finally just the frost-tipped ends poking through the snow.
 const crop=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 crop.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{crops:seasonWeights,wind:windClock})
  shader.vertexShader='uniform vec4 crops;uniform float wind;\n'+shader.vertexShader
   .replace('#include <color_vertex>',`
    #include <color_vertex>
    float grain=smoothstep(.15,.94,position.y);
    vec3 shoots=mix(vec3(.069,.21,.062),vec3(.67,.87,.174),grain);
    vec3 straw=mix(vec3(.21,.089,.027),vec3(.987,.597,.156),grain);
    vec3 frost=mix(vec3(.31,.344,.369),vec3(.89,.94,.98),grain);
    vColor.rgb=shoots*crops.x+vColor.rgb*crops.y+straw*crops.z+frost*crops.w;
   `)
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float rows=.5+.5*sin(position.x*1.41+position.z*1.57);
    transformed.y*=dot(crops,vec4(.71,1.,.32+.25*rows,.052+.073*rows));
    transformed.x+=.126*transformed.y*sin(.73*position.x+position.z*1.21+wind*1.46);
   `)
 }
 scene.add(new T.Mesh(field,crop))
 for(let i=0;i<102;i++){
  const u=(i%2?1:-1)*(1.02+r()*.517),v=3.7+r()*11.4
  piece(u,.194,v,.58,.46,.54,i%3?0x639447:0x92be4d,0,r(),leaf)
  piece(u,.396+r()*.056,v,.214,.203,.211,i%3?0xff7c45:0xfff6d5,0,r(),leaf)
 }
 return seconds=>{
  rotor.rotation.z=.54-seconds*.405-.033*Math.sin(seconds*.79)
  sails.visible=camera.position.distanceTo(sails.position)<430
 }
}
