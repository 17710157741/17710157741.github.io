// Coordinates use north-positive z, as in the flight controls.
// A route brings the plane upwind of its address. Only the player posts it.
const mailFlight=(()=>{
 const $=find,controls=$('controls'),dispatch=$('dispatch'),wind=$('wind')
 const zone=$('dial').querySelector('i'),needle=$('dial').querySelector('b')
 let index=-1,stage='free',job,leg,via,clock=0,precision=false,deflection=0,focus=0,zoom=0,stageTime=0
 let paper,particles,pieces,origin,goal,aimPoint,pivot,look,attitude,arrival,trailClock=0,lastPaint=0
 const isHeld=()=>['align','aim','send','reply'].includes(stage)
 const isBusy=()=>stage==='send'||stage==='reply'
 const delta=a=>Math.atan2(sin(a),cos(a))
 function init(){
  airPost.repaint()
  origin=new T.Vector3();goal=new T.Vector3();aimPoint=new T.Vector3();look=new T.Vector3()
  pivot=new T.Object3D();attitude=new T.Quaternion()
  // Folded paper envelope with a contrasting flap and a red wax seal.
  paper=new T.Group()
  const geo=new T.BufferGeometry(),verts=[],colors=[]
  function fold(a,b,c,hex){
   verts.push(...a,...b,...c)
   const paint=new T.Color(hex)
   for(let j=0;j<3;j++)colors.push(paint.r,paint.g,paint.b)
  }
  const bl=[-.54,-.34,0],br=[.54,-.34,0],tl=[-.54,.34,0],tr=[.54,.34,0]
  fold(tl,bl,[0,-.08,.04],0xe9b585);fold(br,tr,[0,-.08,.04],0xf3cb90)
  fold(bl,br,[0,.08,.07],0xffedc4);fold(tl,tr,[0,-.11,.105],0xfff9df)
  for(let i=0;i<14;i++){
   const at=a=>[.07*cos(a*.449),.067*sin(a*.449)-.08,.111]
   fold([0,-.08,.112],at(i),at(i+1),0xbc3c20)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  paper.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
  paper.visible=false
  scene.add(paper)
  // Reuse a single instanced pool for pigment trails and the landing flourish.
  particles=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({fog:false}),116)
  particles.frustumCulled=false;particles.visible=false;scene.add(particles)
  pieces=Array.from({length:116},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))
  arrival=new T.Vector3()
 }
 let cursor=0
 function mote(pos,vx,vy,vz,size,age,hue){
  const k=cursor++%pieces.length,bit=pieces[k]
  bit.p.copy(pos);bit.v.set(vx,vy,vz);bit.size=size;bit.ttl=bit.life=age;bit.hue=hue
 }
 function burst(){
  for(let i=0;i<75;i++){
   const a=i*2.4,r=4+7*(.5+.5*cos(a*7))
   mote(goal,cos(a)*r,5+7*sin(a*4),sin(a)*r,.22+.18*cos(a)**2,1.3+.6*cos(a)**2,[0xffd76b,0xfffaeb,0xe68c47,0xfff3a5][i%4])
  }
 }
 const paints=[[0xffffee],[0xf0dcff,0xd193fa,0xbda2ff],[0xff9063,0xffdf7c,0xfffaf3],[0x9fe5ff,0xfffbdf,0xffce68]]
 let tint
 function stepMotes(dt){
  const skin=airPost.trail
  if(skin>0&&skin<=3&&phase==='play'&&!studio.active&&!isBusy()){
   trailClock+=dt
   if(trailClock>=.034){
    trailClock%=.034
    for(const s of [-1,1]){
     const a=++lastPaint*2.399
     arrival.set(s*.743,.16,.48).applyQuaternion(plane.quaternion).add(plane.position)
     mote(arrival,s*.23*sin(a),.3*cos(a),.27*sin(a*3),.038+.026*sin(a)**2,.47,paints[skin][lastPaint%3])
    }
   }
  }
  if(!tint)tint=new T.Color()
  let n=0
  for(const bit of pieces){
   if(bit.life<=0)continue
   bit.life-=dt
   const age=bit.ttl-bit.life
   bit.p.addScaledVector(bit.v,dt)
   bit.v.y-=dt*(bit.size>.2?7:.72)
   const size=bit.size*ease(bit.life/bit.ttl)
   pivot.position.copy(bit.p)
   pivot.rotation.set(age*5.2+n,age*4.4,n*.17+age*7)
   pivot.scale.set(size,.55*size,size*1.72)
   pivot.updateMatrix()
   particles.setMatrixAt(n,pivot.matrix)
   particles.setColorAt(n++,tint.set(bit.hue))
  }
  particles.count=n;particles.visible=!studio.active&&n>0
  if(n){particles.instanceMatrix.needsUpdate=true;particles.instanceColor.needsUpdate=true}
 }
 function change(next){
  stage=next;clock=0
  dispatch.hidden=!['fly','align','aim'].includes(next)
  wind.hidden=next!=='aim'
  $('receipt').hidden=next!=='reply'
  controls.classList.toggle('delivering',isHeld())
  controls.classList.toggle('openLetter',isBusy())
  if(next==='aim'||next==='send')controls.classList.remove('clean')
  if(next==='aim')dial()
 }
 function end(reset=false){
  if(reset===true){
   focus=zoom=0
   if(pieces)for(const bit of pieces)bit.life=0
  }
  if(guide===leg)clearGuide()
  index=-1;job=null;leg=null;via=[]
  change('free')
  if(paper)paper.visible=false
  keys={};boosting=false;release()
 }
 function start(i){
  end();clearGuide()
  index=i;job=airPost.letters[i];stageTime=0
  goal.set(job.target[0],job.target[1],-job.target[2])
  aimPoint.copy(goal)
  // Put the envelope on the near side of the facade.
  const [a,b,c]=job.point
  arrival.set(a,b,-c).sub(goal).normalize()
  goal.addScaledVector(arrival,[7,9,21][i])
  via=[]
  if(i===1&&z<295)via.push([-308,107,305],[-248,203,461])
  if(i===2&&x<210&&z>75)via.push([340,172,-99])
  leg={id:'post',point:via.shift()||job.point}
  change('fly');guide=leg
  controls.classList.remove('clean')
  tip.hidden=true
  $('stamp').hidden=true
  showCourse()
 }
 function showCourse(){
  const target=stage==='fly'?job.point:job.target
  const dx=target[0]-x,dz=target[2]-z,angle=delta(Math.atan2(dx,dz)-yaw)
  const dist=Math.hypot(dx,dz,target[1]-y)
  let hint=guide===leg?'领航中':(abs(angle)<.14?'↑':angle<0?'←':'→')+(abs(target[1]-y)<35?'':target[1]>y?'升高':'降低')
  if(stage==='align')hint='对准投递点'
  if(stage==='aim')hint=job.wind
  $('mailRoute').textContent=job.name+'　'+hint+(stage==='fly'?' '+Math.round(dist)+' m':'')
  $('mailGuide').textContent=stage==='fly'?(guide===leg?'手动':'领航'):'离开'
 }
 function manual(){
  if(isBusy()||index<0)return
  if(guide===leg)clearGuide()
  change('fly');stageTime=-2.2;showCourse()
 }
 function motion(dt,input){
  if(index<0)return false
  if(input&&!isBusy()&&(guide===leg||isHeld()))manual()
  if(!isHeld())return false
  // Smooth capture into an upwind glide. Keep all input available to leave it.
  const [a,b,c]=job.point
  const k=1-Math.exp(-dt*2.2)
  x+=clamp((a-x)*k,27*dt);z+=clamp((c-z)*k,27*dt)
  y+=clamp((b-y)*k,36*dt)
  const turn=delta(Math.atan2(aimPoint.x-x,-aimPoint.z-z)-yaw)
  yaw+=clamp(turn*k*1.48,2.1*dt)
  pitch+=(-.1-pitch)*k
  roll+=(clamp(turn,.39)-roll)*k
  return true
 }
 function dial(){
  const t=clock*2*Math.PI/job.duration
  const cursor=.5-.47*cos(t+(index===2?.35*sin(2*t):0))
  const center=.5+(.065*index)*sin(t*.72)
  deflection=cursor-center
  zone.style.width=(100*job.width)+'%';zone.style.left=(100*center)+'%'
  needle.style.left=(cursor*100)+'%'
  $('dropMail').classList.toggle('inRange',abs(deflection)<=job.width/2)
 }
 function drop(){
  if(stage!=='aim'||drawer.open||airPost.opened)return
  precision=abs(deflection)<=job.width/2
  origin.copy(plane.position)
  paper.position.copy(origin);paper.visible=true
  change('send');boosting=false;keys={};release()
 }
 function update(dt){
  if(index<0)return false
  clock+=dt;stageTime+=dt
  if(stage==='fly'){
   const [a,,c]=leg.point
   const dist=Math.hypot(a-x,c-z)
   const auto=guide===leg
   if(auto&&leg.point!==job.point&&dist<34)leg.point=via.shift()||job.point
   if(!auto){leg.point=job.point;via=[]}
   const [u,h,w]=job.point
   if(stageTime>0&&Math.hypot(u-x,w-z)<(auto?14:38)&&abs(h-y)<(auto?70:85)){
    clearGuide();change('align')
   }
  }else if(stage==='align'){
   const [a,b,c]=job.point
   if(clock>1.3&&Math.hypot(a-x,b-y,c-z)<3&&abs(delta(Math.atan2(aimPoint.x-x,-aimPoint.z-z)-yaw))<.09)change('aim')
  }else if(stage==='aim')dial()
  else if(stage==='send'&&clock>=2.15){
   paper.visible=false;burst();chime()
   change('reply')
   airPost.delivered(index,precision)
  }
  if(!dispatch.hidden)showCourse()
  hud.textContent=stage==='fly'?(guide===leg?(innerWidth<600?'拖动接管':'拖动接管 · Shift 加速'):'靠近投递点'):'画境空邮'
  return true
 }
 function render(dt){
  if(!paper)return
  focus+=((isHeld()?1:0)-focus)*(1-Math.exp(-dt*3.1))
  if(focus>.002){
   // Frame the address above the glider and follow the released envelope.
   zoom=stage==='send'?ease(clock/2.15):stage==='reply'?1:zoom*Math.exp(-dt*5)
   camera.position.y+=focus*(innerHeight<480?1.32:1.85)
   look.copy(aimPoint)
   look.y-=camera.position.distanceTo(aimPoint)*(.074+zoom*.055)
   attitude.copy(camera.quaternion)
   camera.lookAt(look)
   camera.quaternion.slerp(attitude,1-focus)
   if(zoom>.001){
    camera.fov-=zoom*13*min(1,camera.aspect);camera.updateProjectionMatrix()
    plane.scale.setScalar(1-ease(zoom*3))
   }
  }
  if(stage==='send'){
   const p=Math.min(1,clock/2.15),wave=sin(p*Math.PI)
   paper.position.lerpVectors(origin,goal,p*p*(2-p))
   paper.position.y+=wave*(4.4+index*1.35)
   const sway=wave*(2.5*sin(p*6.28)+deflection*10)*min(1,camera.aspect)
   paper.position.x+=sway*cos(yaw);paper.position.z+=sway*sin(yaw)
   paper.quaternion.copy(camera.quaternion)
   paper.rotateZ(.44*sin(8*p)+wave*deflection)
   paper.rotateX(.33*cos(11*p))
   paper.scale.setScalar((.73+wave*2.55)*(1-ease((p-.88)/.12)))
   for(let j=0;j<2;j++)mote(paper.position,sin(24*clock+j*3)*1.6,.6,cos(19*clock+j)*1.5,.12+wave*.07,.7,precision?0xffdb69:0xfffada)
  }
  stepMotes(dt)
 }
 $('dropMail').onclick=drop
 $('mailExit').onclick=end
 $('mailGuide').onclick=()=>{
  if(guide===leg||isHeld())manual()
  else{clearGuide();guide=leg;stageTime=0;showCourse()}
 }
 return {init,start,end,motion,update,render,drop,get index(){return index},get stage(){return stage},get busy(){return isBusy()}}
})()

