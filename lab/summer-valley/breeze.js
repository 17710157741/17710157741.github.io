// Each gust occupies a world-space volume that wraps at the far edge,
// so petals, leaves and snow pass the glider even in a steep bank.
function buildBreeze(){
 let state=47329
 const random=()=> (state=state*16807%2147483647)/2147483647
 function billboards(count,source,vertex,fragment){
  const attrs=[],dims=[],uv=[],index=[]
  for(let i=0;i<count;i++){
   const pos=source(i),seeds=[random(),random(),random()]
   for(let j=0;j<4;j++){
    attrs.push(...pos);dims.push(...seeds)
    uv.push(j===0||j===3?-1:1,j<2?-1:1)
   }
   const k=i*4
   index.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  for(const [key,data,size] of [['position',attrs,3],['grain',dims,3],['uv',uv,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  const head='varying vec2 p; varying vec4 tint; uniform float clock; uniform vec4 seasonWeights; uniform vec3 skyWeights;\n'
  const mat=new T.ShaderMaterial({
   uniforms:{clock:windClock,seasonWeights,skyWeights},transparent:true,depthWrite:false,
   vertexShader:head+'attribute vec3 grain; void main(){p=uv;'+vertex+'}',
   fragmentShader:head+'void main(){'+fragment+'\n#include <colorspace_fragment>\n}'
  })
  mat.userData.ownLight=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)
  return mesh
 }
 const drift=billboards(1620,()=>[random()*40,random()*30,random()*40],`
   float seed=grain.x*72.;
   float t=clock*(1.28+grain.y)+seed;
   float snow=seasonWeights.w;
   vec3 c=vec3(40.,30.,40.);
   vec3 swing=vec3(clock*.85+sin(t)*.55,-clock*(.52+grain.y*.68+.38*snow)+cos(t)*.26,sin(t*.61)*1.12);
   vec3 offset=mod(position+swing-cameraPosition,c)-.5*c;
   vec3 spot=cameraPosition+offset;
   float dist=length(offset);
   vec4 eye=viewMatrix*vec4(spot,1.);
   float mask=smoothstep(.86,3.8,dist)*(1.-smoothstep(11.,16.,dist));
   float lowland=1.-smoothstep(10.,24.,spot.y);
   lowland*=1.-smoothstep(109.,184.,length(spot.xz));
   mask*=smoothstep(-.19,.67,spot.y);
   float autumn=seasonWeights.z,blossom=seasonWeights.x;
   float leaf=lowland*(blossom+.82*autumn)*(1.-smoothstep(.41,.52,grain.z));
   vec3 fleck=mix(vec3(1.,.345,.471),vec3(1.,.916,.877),grain.y);
   fleck=mix(fleck,mix(vec3(.86,.057,.006),vec3(1.,.592,.024),grain.y),autumn);
   vec3 tone=skyWeights.x*vec3(1.)+skyWeights.y*vec3(1.,.64,.52)+skyWeights.z*vec3(.178,.247,.48);
   float a=t*.66;
   vec2 petals=mat2(cos(a),-sin(a),sin(a),cos(a))*vec2(uv.x*(.47+.46*sin(t)),uv.y);
   float size=(.044+.053*grain.z+.043*autumn)*(.66+grain.y*.6);
   eye.xy+=mix(petals*size,uv*(.017+.023*grain.x+dist*.0013),snow);
   tint=vec4(mix(fleck,vec3(1.,1.,1.26),snow)*tone,mask*(leaf+snow*.79));
   gl_Position=projectionMatrix*eye;
  `,`
   float r=dot(p,p);
   float lobe=abs(p.x)+p.y*.37;
   float leaf=1.-smoothstep(.65,.97,r+.55*lobe-.3+smoothstep(.64,1.,p.y)*(1.-abs(p.x))*1.22);
   float points=sin(5.*atan(p.y,p.x));
   leaf=mix(leaf,1.-smoothstep(.53,.69,r+.26*points),seasonWeights.z);
   float a=mix(leaf,(1.-smoothstep(.05,.94,r)),seasonWeights.w);
   gl_FragColor=vec4(tint.rgb*(.93+.18*p.x),tint.a*a);
  `)
 const smoke=billboards(flues.length*10,i=>flues[Math.floor(i/10)],`
   float life=fract(clock*(.175+.055*grain.z)+grain.x);
   float phase=grain.y*6.283;
   vec3 v=position+vec3(life*life*2.83+.24*life*sin(phase+clock),4.01*life,life*.73*sin(phase+clock*.71));
   vec4 eye=viewMatrix*vec4(v,1.);
   eye.xy+=uv*(.171+life*1.52);
   float haze=smoothstep(.0,.105,life)*(1.-smoothstep(.07,1.,life));
   haze*=1.-smoothstep(45.,187.,length(eye.xyz));
   tint=vec4(vec3(.99,.961,.887)*skyWeights.x+vec3(.971,.696,.575)*skyWeights.y+vec3(.263,.332,.414)*skyWeights.z,
    haze*(seasonWeights.w+.43*seasonWeights.z)*.46);
   gl_Position=projectionMatrix*eye;
  `,`
   gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.015,.87,dot(p,p))));
  `)
 return ()=>{
  const {y:summer,z:fall,w:winter}=seasonWeights.value
  drift.visible=summer<.999&&(winter>.001||camera.position.y<35&&Math.hypot(camera.position.x,camera.position.z)<200)
  smoke.visible=fall+winter>.001&&camera.position.y<200
 }
}
