// Shadows are baked once in valley coordinates. The green channel is soft
// ambient occlusion, red carries the cast leaf patterns moving in the wind.
function valleyLight(){
 const image=document.createElement('canvas'),s=1024,ctx=image.getContext('2d')
 image.width=image.height=s
 ctx.fillStyle='#fff';ctx.fillRect(0,0,s,s)
 ctx.scale(s/144,s/144)
 ctx.translate(72,40)
 function shadow(x,z,w,h,opacity,col){
  if(x<-78||x>78||z<-46||z>110)return
  ctx.save();ctx.translate(x,z);ctx.scale(w,h)
  const grad=ctx.createRadialGradient(0,0,.01,0,0,1)
  grad.addColorStop(0,col+opacity+')');grad.addColorStop(.52,col+(opacity*.59)+')')
  grad.addColorStop(1,col+'0)')
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 ctx.globalCompositeOperation='multiply'
 for(const [a,b,h] of obstacles)shadow(a,b,3.8,3.3,.76,'rgba(255,0,255,')
 for(const [pos,w,h] of grove){
  const z=-pos.z
  if(pos.y<2)shadow(pos.x,z,w*.67,w*.53,.32,'rgba(255,0,255,')
  else if(pos.y>3)shadow(pos.x-pos.y*.68,z+pos.y*.5,w*.66,h*.91,.38,'rgba(0,255,255,')
 }
 const tex=new T.CanvasTexture(image)
 tex.flipY=false
 return tex
}
const lightMap={value:null},gliderLight={value:new THREE.Vector4(0,0,99,0)}
// The valley sits below a tall ridge. Follow an arc just above its silhouette
// at dawn and dusk, lower in winter. Water uses the same unit vectors.
const solarRay={value:new THREE.Vector3(0,1.28,-.36).normalize()}
const lunarRay={value:new THREE.Vector3(-.296,-.21,-.958).normalize()}
const starTurn={value:new THREE.Vector2(1,0)}
function updateEphemeris(){
 const a=2*Math.PI*sunPhase.value,u=-Math.sin(a),v=-Math.cos(a)
 const {x:spring,z:fall,w:winter}=seasonWeights.value
 const tilt=.105*spring+.185*fall+.39*winter
 solarRay.value.set(.537*u,.36+.92*v-tilt*(.13+.5*v),-.75+.39*v-tilt*.73*v).normalize()
 // Keep the harvest moon just above the peaks when seen from the bridge.
 lunarRay.value.set(-.296-.746*u,.12-(.331-.051*fall-.021*winter)*v,-.9-.058*v).normalize()
 // The night straddles midnight. Using sin and cos avoids a jump at 00:00.
 const sidereal=.82*u+.23*(spring-fall)
 starTurn.value.set(Math.cos(sidereal),Math.sin(sidereal))
}
// A seamless grain field for the clouds, lunar surface and polar light. Stars
// use a stereographic map, which keeps the zenith free of pinched seams.
function skyMaps(){
 let state=7172
 const rnd=()=> (state=state*16807%2147483647)/2147483647
 function texture(data,size,repeat){
  const map=new T.DataTexture(data,size,size,T.RedFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
  map.needsUpdate=true
  return {value:map}
 }
 const side=256,grain=new Uint8Array(side*side)
 for(const period of [32,16,8,4,2,1]){
  const n=side/period,mask=n-1,table=Float32Array.from({length:n*n},rnd)
  for(let y=0,k=0;y<side;y++){
   const j=Math.floor(y/period),v=y/period-j,b=v*v*(3-2*v),row=(j+1&mask)*n
   for(let x=0;x<side;x++,k++){
    const i=Math.floor(x/period),u=x/period-i,a=u*u*(3-2*u),next=i+1&mask
    grain[k]+=((1-b)*((1-a)*table[j*n+i]+a*table[j*n+next])+b*((1-a)*table[row+i]+a*table[row+next]))*(15.6*Math.sqrt(period))
   }
  }
 }
 const size=2048,stars=new Uint8Array(size*size)
 for(let i=0;i<19000;i++){
  const h=rnd(),a=rnd()*Math.PI*2,r=Math.sqrt(1-h*h),x=r*Math.sin(a),z=-r*Math.cos(a)
  const lat=x*.61-h*.77-z*.176
  if(i>=4700&&Math.abs(lat)>.22*rnd())continue
  const p=Math.round(size*(.5+.475*x/(1+h))),q=Math.round(size*(.5+.475*z/(1+h)))
  const d=rnd(),hero=d>.983&&i<4700
  const light=i<4700?.18+.82*d*d:.08+.45*d*d
  const radius=hero?12:d>.72?3:1
  for(let j=-radius;j<=radius;j++)for(let k=-radius;k<=radius;k++){
   const dist=j*j+k*k
   let glow=Math.exp(-dist*(hero?.48:.98))
   if(hero)glow+=.36*Math.exp(-dist*.044)*(j&&k ? .21 : 1)
   const pos=(q+j)*size+p+k
   stars[pos]=Math.min(255,stars[pos]+Math.round(255*glow*light))
  }
 }
 return {grain:texture(grain,side,true),stars:texture(stars,size,false)}
}
function skies(paint,clock){
 const dome=new T.Mesh(new T.SphereGeometry(4400,64,32),new T.ShaderMaterial({
  uniforms:{picture:paint,clock,skyWeights,seasonWeights,solarRay,lunarRay,starTurn,...skyMaps()},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  uniform sampler2D picture,stars,grain;
  uniform vec3 skyWeights,solarRay,lunarRay;
  uniform vec4 seasonWeights;
  uniform vec2 starTurn;
  uniform float clock;
  varying vec3 ray;
  float brush(vec2 p){return texture2D(grain,p).r;}
  const vec3 galaxy=vec3(.61,-.77,-.176);
  float comet(vec3 n){
   // Each passage has its own bearing. A narrow, fading tail follows the head.
   float age=mod(clock,8.5);
   if(age>1.42)return 0.;
   float k=floor(clock/8.5),a=2.4*mod(k,4.);
   vec3 base=vec3(sin(a),0.,-cos(a)),across=vec3(cos(a),0.,sin(a));
   vec3 dir=vec3(dot(n,across),n.y,dot(n,base));
   if(dir.z<.27)return 0.;
   vec2 track=vec2(-.83,-.4+.16*sin(k*3.71));
   vec2 p=dir.xy/dir.z-vec2(.52,.79+.13*cos(k*8.))-track*age;
   float t=-dot(p,track)/dot(track,track);
   float e=length(p+track*t);
   float tail=smoothstep(-.006,.002,t)*(1.-smoothstep(.0,.36,t));
   return ((1.-smoothstep(.0004,.0038,e))*tail+1.24*exp(-155.*length(p)))*smoothstep(.0,.12,age)*(1.-smoothstep(.84,1.42,age));
  }
  vec3 nocturne(vec3 n,float a,float h,float cloud){
   float winter=seasonWeights.w,fall=seasonWeights.z;
   float disk=.049+.01*fall;
   float m=length(n-lunarRay);
   vec3 c=mix(vec3(.108,.151,.315),vec3(.007,.017,.089),smoothstep(.0,.46,h));
   c=mix(c,vec3(.003,.004,.025),smoothstep(.37,.95,h));
   c+=vec3(.055,.016,.105)*max(0.,-.64*n.x+.34*n.z)*smoothstep(.05,.4,h);
   vec2 pole=mat2(starTurn,vec2(-starTurn.y,starTurn.x))*n.xz;
   vec2 p=.5+.475*pole/(1.+max(0.,h));
   float g=brush(p*3.64),b=brush(p*9.8);
   float lat=dot(vec3(pole.x,h,pole.y),galaxy)+.22*(g-.46);
   float band=exp(-19.*lat*lat);
   float dust=band*smoothstep(.15,.83,.49*g+.51*b);
   float channel=exp(-350.*lat*lat)*smoothstep(.29,.63,b);
   vec3 mist=mix(vec3(.012,.148,.312),vec3(.309,.114,.363),smoothstep(.36,.67,g));
   c+=mist*(.11*band+dust*(.86-.65*channel))*(.36+.84*brush(p*27.));
   // Long curtains of polar light with a slower lateral drift in the creases.
   float v=a+.046*clock;
   float lo=.175+.205*winter+(.068+.053*winter)*sin(v*3.)+.029*sin(7.*a-.088*clock)+.044*sin(2.*a);
   float lift=h-lo;
   float fold=a+.19*sin(4.*a+clock*.102)+lift*.275+.062*sin(a*7.+clock*.081);
   float lines=brush(vec2(fold*1.750704+.012*clock,lift*.29));
   float curtain=smoothstep(-.046,.043,lift)*exp(-6.8*max(0.,lift));
   curtain*=.32+smoothstep(.17,.5,lines)*lines*1.98;
   curtain*=.6+.34*sin(3.*a-.103*clock)+.14*sin(6.*v);
   curtain*=.5+.47*seasonWeights.y+1.6*winter;
   c+=mix(vec3(.013,.363,.27),vec3(.167,.052,.29),smoothstep(.065,.334,lift))*curtain*(1.-smoothstep(.67,.87,h));
   float star=texture2D(stars,p).r;
   float twinkle=.89+.23*sin(clock*1.7+g*35.+b*9.);
   c+=mix(vec3(.46,.79,1.4),vec3(1.38,1.12,.76),smoothstep(.38,.72,b))*(2.46*star*twinkle);
   c+=vec3(.64,.91,1.)*comet(n);
   c=mix(vec3(.075,.103,.207),c,smoothstep(.002,.176,h));
   c=mix(c,vec3(.062,.075,.195)+vec3(.08,.071,.103)*g,.41*cloud);
   vec3 tint=mix(vec3(.097,.175,.35),vec3(.344,.18,.059),fall);
   c+=tint*exp(-6.35*m)+(tint+vec3(.083,.145,.14))*exp(-31.*abs(m-disk+.002));
   if(m<disk+.004){
    vec3 right=normalize(cross(lunarRay,vec3(0.,1.,0.)));
    vec2 uv=vec2(dot(n,right),dot(n,cross(right,lunarRay)))/disk;
    float terrain=brush(uv*.193)*.7+brush(uv*.79)*.3;
    float edge=sqrt(max(0.,1.-dot(uv,uv)));
    float sea=smoothstep(.39,.55,terrain);
    vec3 rock=mix(vec3(.59,.673,.76),vec3(1.,.972,.836),.43+.56*sea);
    rock*=.88+.20*edge-.087*uv.x;
    rock*=mix(vec3(1.),vec3(1.09,.827,.531),fall);
    c=mix(c,rock,1.-smoothstep(disk-.0015,disk+.0012,m));
   }
   return c;
  }
  void main(){
   vec3 n=normalize(ray);
   float a=atan(n.x,-n.z),h=n.y,t=clock*.0028;
   // The primary cloud bank is projected directly from the unbroken brush
   // marks of the painting, with a second layer of high, slowly drifting wisps.
   float u=fract(.795775*a+.387-t*.45);
   float v=.849+.51*(h-.325)+.016*sin(a*7.+t*.67);
   float cloudline=min(.997,.837+abs(v-.837));
   vec2 atlas=vec2(.227+u*.665,cloudline);
   vec3 pigment=textureLod(picture,atlas,.62).rgb;
   vec3 west=textureLod(picture,atlas-vec2(.665,0.),.62).rgb;
   pigment=mix(pigment,west,smoothstep(.72,1.,u));
   float mask=smoothstep(.05,.46,pigment.r*1.6+pigment.g-pigment.b*.94);
   float horizon=smoothstep(.139,.369,h)*(1.-smoothstep(.924,.995,v));
   float cloud=mask*horizon;
   vec3 result=vec3(0.);
   if(skyWeights.z<.99999){
    float alignment=dot(n,solarRay);
    float spring=seasonWeights.x,fall=seasonWeights.z,winter=seasonWeights.w;
    vec2 stroke=vec2(.477465*a+.54*t,2.77*h+.15*sin(3.*a));
    float high=brush(stroke);
    float veil=smoothstep(.417,.646,high)*smoothstep(.34,.55,h)*(1.-smoothstep(.67,.96,h));
    if(skyWeights.x>.00001){
     float light=max(0.,alignment);
     float glow=pow(light,9.);
     vec3 blue=mix(vec3(.539,.798,.91),vec3(.017,.244,.543),smoothstep(.07,.71,h));
     blue=mix(blue,vec3(.012,.153,.391),smoothstep(.67,1.,h));
     blue+=vec3(.206,.168,.104)*veil;
     blue+=spring*vec3(.025,.083,.061);
     blue+=fall*mix(vec3(.27,.118,.016),vec3(.003,-.014,-.025),smoothstep(.02,.58,h));
     blue=mix(blue,vec3(.47,.666,.81)+.22*veil,(.29+.48*veil)*winter);
     vec3 ink=mix(pigment,vec3(1.,.945,.83),glow*.32);
     ink+=vec3(.097,.024,.002)*fall-vec3(.106,.038,-.049)*winter;
     vec3 c=mix(blue,mix(blue*.3+pigment*.7,ink,mask),horizon);
     c+=glow*vec3(.37,.218,.088)+vec3(1.,.83,.5)*pow(light,195.)*.49;
     result+=skyWeights.x*mix(c,vec3(1.7,1.52,1.29),smoothstep(.9982,.9988,light));
    }
    if(skyWeights.y>.00001){
     float d=distance(n,solarRay);
     float sun=exp(-2.87*d*d);
     float gild=exp(-7.3*d);
     // Dawn carries a cool violet shadow opposite the peach eastern light.
     float dawn=1.-smoothstep(-.2,.2,solarRay.x);
     vec3 low=mix(vec3(.91,.219,.119),vec3(.73,.385,.493),dawn);
     low=mix(low,vec3(1.,.528,.121)+vec3(.0,.194,.239)*dawn,sun);
     vec3 rose=mix(vec3(.337,.102,.276),vec3(.198,.166,.428),dawn);
     rose=mix(rose,vec3(1.,.24,.103)+vec3(.0,.185,.227)*dawn,sun);
     vec3 c=mix(low,rose,smoothstep(.035,.46,h));
     c=mix(c,vec3(.021,.017,.106)+vec3(.008,.066,.132)*dawn,smoothstep(.33,.86,h));
     c+=vec3(.43,.2,.11)*sun*veil;
     c+=vec3(.215,.094,.038)*smoothstep(.36,.67,high)*(1.-smoothstep(.23,.395,h));
     float light=smoothstep(.238,.834,pigment.r);
     vec3 shadow=mix(vec3(.093,.042,.147),vec3(.523,.078,.073),sun);
     vec3 ember=mix(vec3(.856,.183,.107),vec3(1.,.544,.134),sun);
     shadow=mix(shadow,vec3(.174,.115,.319)+vec3(.443,.108,.013)*sun,dawn);
     ember+=vec3(.073,.157,.243)*dawn;
     vec3 tint=mix(shadow,ember,light);
     // Gild only the lip of each painted stroke facing the setting sun.
     vec2 offset=vec2(.004,.003)*clamp(vec2(dot(solarRay.xz,vec2(cos(a),sin(a))),solarRay.y-h)*7.,-1.,1.);
     float adjacent=textureLod(picture,atlas+offset,2.1).r;
     adjacent=mix(adjacent,textureLod(picture,atlas+offset-vec2(.665,0.),2.1).r,smoothstep(.72,1.,u));
     float rim=smoothstep(.04,.31,pigment.r-adjacent);
     tint+=vec3(.93,.494,.108)*rim*(.29+sun*.92);
     tint+=vec3(.37,.198,.043)*(1.-smoothstep(.0,.62,abs(mask-.36)));
     c=mix(c,tint,cloud*.89);
     c*=vec3(1.)+fall*vec3(.115,-.058,-.147)+winter*vec3(-.05,.08,.28)+spring*vec3(.082,.009,.132);
     c+=vec3(1.,.556,.155)*gild+vec3(.235,.218,.124)*exp(-25.*abs(d-.048));
     // Keep the solar core brighter than its surrounding haze even while
     // the dusk contribution is fading into the much darker star field.
     vec3 disc=mix(vec3(2.81,1.73,.713),vec3(2.1,1.61,1.13),smoothstep(.045,.375,h));
     c=mix(c,disc,1.-smoothstep(.0462,.049,d));
     result+=skyWeights.y*c;
    }
    // Fine ice crystals refract a winter halo 22 degrees from the sun.
    // A spring rain bow is centred on the opposite point of the sphere.
    if(winter>.001){
     float halo=alignment-.927;
     vec3 edge=mix(vec3(.56,.82,1.),vec3(1.,.608,.317),smoothstep(-.009,.003,halo));
     float bow=smoothstep(-.023,-.003,halo)*(1.-smoothstep(.001,.008,halo));
     result+=edge*bow*winter*(.049+.169*high)*(1.-.73*cloud)*(1.-skyWeights.z);
    }
    if(spring>.001&&alignment<-.7){
     float arc=.744+alignment;
     vec3 refract=1.-smoothstep(vec3(.0),vec3(.016),abs(arc+vec3(.0,.011,.021)));
     float moisture=skyWeights.y*smoothstep(.04,.19,h)*(.33+.81*high);
     result+=refract*moisture*spring*.249;
    }
   }
   if(skyWeights.z>.00001)result+=skyWeights.z*nocturne(n,a,h,cloud);
   gl_FragColor=vec4(result,1.);
   #include <colorspace_fragment>
  }`
 }))
 dome.material.userData.ownLight=true
 // Let the land reject hidden fragments before running the sky shader.
 dome.renderOrder=90
 return dome
}
// Paint irregular pasture strips and hedges once, in world space. Gentle
// warping at sample time keeps their edges broken like the brush strokes.
function pastures(){
 const tile=document.createElement('canvas'),s=1024
 tile.width=tile.height=s
 const c=tile.getContext('2d')
 let seed=812
 function r(){seed=seed*16807%2147483647;return seed/2147483647}
 const colors=['#819e44','#aeb649','#9ac046','#d6c44c','#8ab051','#83af60','#8bac43','#d4ce69','#60985a','#bfd457','#72a847']
 c.fillStyle='#82a650';c.fillRect(0,0,s,s)
 c.translate(512,512);c.scale(2,2);c.rotate(-.172)
 for(let y=-340;y<340;){
  const h=14+r()*31
  for(let x=-360;x<360;){
   const w=19+r()*65
   c.fillStyle=colors[Math.floor(r()*colors.length)]
   c.fillRect(x,y,w+.5,h+.5)
   c.globalAlpha=.13
   for(let j=0;j<w*h*.086;j++){
    c.fillStyle=r()<.5?'#ffeda0':'#205b43'
    c.fillRect(x+r()*w,y+r()*h,.5+r()*6,.11+r()*.65)
   }
   c.globalAlpha=.48
   c.fillStyle=r()<.18?'#f8daa4':'#437b41'
   c.fillRect(x,y,w,.42+r()*.8)
   if(r()<.7)c.fillRect(x,y,.27+r()*.46,h)
   c.globalAlpha=1
   x+=w
  }
  y+=h
 }
 c.setTransform(2,0,0,2,512,512)
 for(const [a,b,size] of obstacles){
  c.save();c.translate(a,b);c.rotate(-.54)
  c.fillStyle='rgba(12,65,56,.41)'
  c.beginPath();c.ellipse(-size*.4,0,size*.58,size*.31,0,0,6.283);c.fill()
  c.restore()
 }
 // Tracks from the village follow the contours to the outlying cottages.
 for(const [a,b,h] of obstacles){
  if(abs(a)<18||h<3.5||h>5.6||abs(b-10)<25)continue
  if(r()<.72)continue
  c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a*.57,b+13,a*.41,b-7,0,b-.03*a)
  c.strokeStyle='rgba(255,230,174,.69)';c.lineWidth=.77;c.stroke()
 }
 const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
 return tex
}
const plots={value:null}



