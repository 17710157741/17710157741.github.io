// Keep the glider steerable even during a sprint. The short pulse is
// independent of frame rate. A held key feeds the same thrust envelope.
let boostPower=0,boosting=false
const thrust=(()=>{
 const button=find('boost'),readout=find('flightSpeed')
 let pressed=0,pulse=0,pointer=null,speed=0,wind
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function start(){
  if(phase!=='play'||studio.active||almanac.open||['aim','align','send','reply'].includes(mailFlight.stage))return
  pressed=elapsed;pulse=0
 }
 function finish(){
  if(pressed>0&&elapsed-pressed<.25&&!guide)pulse=.84
  pressed=0
 }
 function cancel(){
  pulse=pressed=boostPower=0
  pointer=null;boosting=false
  if(wind)wind.visible=false
  if(!readout.hidden){button.classList.remove('rushing');readout.hidden=true}
 }
 button.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  e.preventDefault();button.setPointerCapture(e.pointerId)
  pointer=e.pointerId;boosting=true;start()
 }
 button.onpointerup=e=>{
  if(e.pointerId===pointer){finish();pointer=null;boosting=false}
 }
 button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===pointer)cancel()}
 button.oncontextmenu=e=>e.preventDefault()
 function update(dt){
  const block=['aim','align','send','reply'].includes(mailFlight.stage)||keys[' ']
  if(block)pulse=0
  pulse=Math.max(0,pulse-dt)
  const desired=block?0:(boosting||keys.shift||pulse>0)?1:0
  boostPower+=(desired-boostPower)*(1-Math.exp(-dt*(desired?5.7:4.7)))
  if(boostPower<.001)boostPower=0
 }
 function flight(cruise){
  const base=keys[' ']?2.5:8+24*cruise
  const top=60+28*cruise
  speed=(base+(top-base)*boostPower)*(.2+.8*ease(time/1.7))
  return speed
 }
 function init(){
  if(reduced)return
  // Small streaks around the edge of the view leave the centre clear.
  const g=new T.BufferGeometry(),verts=[],idx=[]
  for(let i=0;i<60;i++){
   const k=i*4
   for(const [a,b] of [[0,-1],[0,1],[1,1],[1,-1]])verts.push(a,b,i)
   idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx)
  const mat=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,side:T.DoubleSide,
   uniforms:{clock:windClock,power:{value:0},bend:{value:0}},
   vertexShader:`
    uniform float clock,power,bend;
    varying float shade;
    void main(){
     float n=position.z,angle=n*2.39996;
     float u=fract(n*.618+clock*(.87+.33*sin(n*14.23)));
     vec2 d=vec2(cos(angle),sin(angle));
     float p=.49+.94*u+position.x*.23*power;
     vec2 site=d*p+vec2(-d.y,d.x)*position.y*.0017*u;
     site.x+=bend*.22;
     shade=power*u*(1.-position.x)*(.32+.14*sin(n*1.72));
     gl_Position=vec4(site,0.,1.);
    }`,
   fragmentShader:`varying float shade;void main(){gl_FragColor=vec4(.8,.94,1.,shade);}`
  })
  wind=new T.Mesh(g,mat);wind.renderOrder=5000;wind.frustumCulled=false;wind.visible=false
  scene.add(wind)
 }
 function show(){
  if(studio.active||almanac.open||phase!=='play'||mailFlight.busy){cancel();return}
  const lit=boostPower>.085
  if(readout.hidden===lit){button.classList.toggle('rushing',lit);readout.hidden=!lit}
  const label=guide?'领航加速':Math.round(speed)+' m/s'
  if(lit&&label!==readout.textContent)readout.textContent=label
  if(wind){
   wind.visible=lit
   wind.material.uniforms.power.value=boostPower
   wind.material.uniforms.bend.value=roll
  }
 }
 return {start,finish,cancel,update,flight,init,show,get zoom(){return reduced?0:boostPower}}
})()
