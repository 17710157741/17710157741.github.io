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
function skies(paint,clock){
 return new T.Mesh(new T.SphereGeometry(4400,64,32),new T.ShaderMaterial({
  uniforms:{picture:paint,clock},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  uniform sampler2D picture;uniform float clock;varying vec3 ray;
  void main(){
   vec3 n=normalize(ray);
   float a=atan(n.x,-n.z),h=n.y;
   float t=clock*.0028;
   float light=dot(n,normalize(vec3(.64,.57,-.56)));
   float glow=pow(max(0.,light),9.);
   vec3 blue=mix(vec3(.539,.798,.91),vec3(.017,.244,.543),smoothstep(.07,.71,h));
   blue=mix(blue,vec3(.012,.153,.391),smoothstep(.67,1.,h));
   // Project the unbroken cloud bank from the picture in the direction
   // of the bridge. In other directions use the sky colours above the peaks.
   float u=fract(.795775*a+.387-t*.45);
   float feather=smoothstep(.72,1.,u);
   float v=.849+.51*(h-.325)+.016*sin(a*7.+t*.67);
   float cloudline=min(.997,.837+abs(v-.837));
   float horizon=smoothstep(.139,.369,h);
   vec3 c=textureLod(picture,vec2(.227+u*.665,cloudline),.62).rgb;
   vec3 west=textureLod(picture,vec2(.227+(u-1.)*.665,cloudline),.62).rgb;
   c=mix(c,west,feather);
   float mask=smoothstep(.05,.46,c.r*1.6+c.g-c.b*.94);
   vec3 ink=mix(c,vec3(1.,.945,.83),glow*.32);
   vec3 cloud=mix(blue*.3+c*.7,ink,mask);
   c=mix(blue,cloud,horizon*(1.-smoothstep(.924,.995,v)));
   c+=glow*vec3(.37,.218,.088);
   c+=vec3(1.,.83,.5)*pow(max(light,0.),195.)*.49;
   c=mix(c,vec3(1.,.98,.8),smoothstep(.9982,.9988,light));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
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



