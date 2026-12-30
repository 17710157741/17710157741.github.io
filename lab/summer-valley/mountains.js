// Coordinates are metres, north is -Z in the renderer.
// The ridge follows the painted snow line, measured in canvas UVs.
const skyline=[[0,.73],[.09,.755],[.18,.76],[.24,.777],[.295,.78],[.34,.803],[.379,.833],[.41,.822],[.429,.835],[.48,.82],[.55,.773],[.62,.79],[.68,.806],[.73,.833],[.75,.826],[.8,.795],[.86,.763],[.92,.736],[1,.77]]
const step=9,N=256,heights=new Float32Array((2*N+1)**2)
const sq=a=>a*a
function relief(x,z){
 const distance=Math.hypot(x,z)
 if(distance<197)return -1.3
 const noise=sin(x*.022+sin(z*.032))*cos(z*.026)+.43*sin(x*.073+z*.057)+.19*cos(z*.14-x*.096)
 const north=760+32*sin(x*.018)+17*cos(x*.047)
 const u=max(0,min(.999,.49+.917*x/north))
 let i=1
 while(skyline[i][0]<u)i++
 const [a,b]=skyline[i-1],[c,d]=skyline[i]
 const summit=(b+(d-b)*(u-a)/(c-a)-.49)*north/.73
 const spine=max(0,1-abs(z-north)/(z<north?557:360))
 const sides=115+83*sin(x*.008+z*.005)*cos(z*.009)+45*noise
 const main=spine*(summit+noise*min(31,abs(z-north)*.33))
 let h=max(15+noise*10,main,sides*ease((distance-275)/438)*(1-.98*ease((z-230)/340)*ease((650-abs(x))/210)))
 h+=max(0,distance-1340)*(.31+.09*sin(x*.016+z*.007))
 const lake=Math.hypot((x-40)/325,(z-1190)/185)
 h=h*(1-ease((1.28-lake)/.45))-22*ease((1.13-lake)/.46)+noise*5
 return -1.3+ease((distance-197)/84)*(h+1.3)
}
const land=new T.PlaneGeometry(2*N*step,2*N*step,N*2,N*2)
land.rotateX(-Math.PI/2)
const pos=land.attributes.position
for(let i=0;i<pos.count;i++){
 const h=relief(pos.getX(i),-pos.getZ(i))
 heights[i]=h;pos.setY(i,h)
}
function terrain(x,z){
 const a=x/step+N,b=N-z/step,i=Math.floor(a),j=Math.floor(b),k=i+j*(2*N+1)
 const p=a-i,q=b-j,w=2*N+1
 return p+q<=1?heights[k]*(1-p-q)+heights[k+1]*p+heights[k+w]*q:
 heights[k+w+1]*(p+q-1)+heights[k+1]*(1-q)+heights[k+w]*(1-p)
}
const landMat=new T.ShaderMaterial({
 uniforms:{picture:paint},side:T.DoubleSide,
 vertexShader:'varying vec3 site;void main(){site=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 site;uniform sampler2D picture;
 void main(){
 vec3 n=normalize(cross(dFdx(site),dFdy(site)));
 float dist=length(site-cameraPosition);
 float light=clamp(dot(n,normalize(vec3(-.6,.8,.25))),.0,1.);
 vec2 uv=site.xz*.011+site.y*vec2(.004,-.003)+.075*sin(site.zx*.14);
 vec2 brush=abs(fract(uv)*2.-1.);
 float ink=texture2D(picture,vec2(.01,.43)+brush*.16).g;
 ink=mix(ink,texture2D(picture,vec2(.2,.44)+.18*abs(fract(site.xz*.0023)*2.-1.)).g,.46);
 float alt=site.y+ink*49.+n.y*39.+sin(site.x*.048)*13.;
 vec3 grass=mix(vec3(.045,.29,.16),vec3(.59,.73,.19),ink);
 vec3 stone=mix(vec3(.026,.16,.31),vec3(.135,.41,.62),light);
 vec3 col=mix(grass,stone,smoothstep(74.,162.,alt));
 float snow=smoothstep(301.,310.,alt+27.*sin(uv.y*8.+uv.x*4.)+ink*24.);
 col=mix(col,vec3(1.,.876,.739),snow);
 col*=.56+.51*light+.19*ink;
 vec2 p=vec2(.49,.49)+(site.xy-vec2(0.,2.26))*vec2(.917,.73)/max(1.,-site.z);
 float front=smoothstep(130.,535.,dist)*smoothstep(165.,395.,-site.z)*(1.-smoothstep(770.,847.,-site.z));
 front*=smoothstep(0.,.09,min(p.x,1.-p.x))*(1.-smoothstep(155.,690.,length(cameraPosition)));
 col=mix(col,texture2D(picture,p).rgb*(.87+.2*light),front);
 col=mix(col,vec3(.41,.64,.78),smoothstep(280.,1830.,dist)*.92);
 col=mix(col,vec3(.55,.74,.85),smoothstep(1600.,2200.,dist));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
})
scene.add(new T.Mesh(land,landMat))
const lake=new T.Mesh(new T.PlaneGeometry(4600,4600),new T.ShaderMaterial({
 vertexShader:'varying vec3 r;void main(){r=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(r,1.);}',
 fragmentShader:`varying vec3 r;void main(){
 float streak=sin(r.z*3.+sin(r.x*.5)+1.4*cos(r.x*.23+r.z*.36))*cos(r.x*.11+r.z*.71+sin(r.x*.32-r.z));
 vec3 c=mix(vec3(.012,.22,.41)+vec3(.025,.11,.08)*sin(r.z*.33+sin(r.x*.08)+r.x*.03),vec3(.24,.74,.79),smoothstep(.59,.95,streak));
 gl_FragColor=vec4(mix(c,vec3(.49,.7,.81),smoothstep(160.,1350.,length(r-cameraPosition))),1.);
 #include <colorspace_fragment>
 }`
}))
lake.rotation.x=-Math.PI/2;lake.position.y=-.83;scene.add(lake)
// Fir stands above the valley and on the far shore.
const firs=[],firGeo=new T.ConeGeometry(1,1,6)
for(let i=0;i<25500;i++){
 const x=rand()*2700-1350,z=rand()*2700-1350,h=terrain(x,z)
 if(h<1||h>151||sin(x*.029)+cos(z*.044)+rand()<.31)continue
 firs.push([x,h,z,3+rand()*8])
}
const firMesh=new T.InstancedMesh(firGeo,new T.MeshLambertMaterial({fog:false}),firs.length)
const sapling=new T.Object3D()
firs.forEach(([x,h,z,size],i)=>{
 sapling.position.set(x,h+size*.35,-z);sapling.scale.set(size*.29,size,size*.29)
 sapling.updateMatrix();firMesh.setMatrixAt(i,sapling.matrix)
 firMesh.setColorAt(i,new T.Color(pick([0x276758,0x317961,0x4d936b,0x28655e])))
})
scene.add(firMesh)


