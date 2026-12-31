// Paint-space ridge samples. All world lengths are metres, north is -Z.
const terrain=(()=>{
 const skyline=[[0,.73],[.09,.755],[.18,.76],[.24,.777],[.295,.78],[.34,.803],[.379,.833],[.41,.822],[.429,.835],[.48,.82],[.55,.773],[.62,.79],[.68,.806],[.73,.833],[.75,.826],[.8,.795],[.86,.763],[.92,.736],[1,.77]]
 const N=256,step=9,w=2*N+1,extent=N*step,heights=new Float32Array(w*w)
 let seed=2178
 const rng=()=> (seed=seed*16807%2147483647)/2147483647
 const tile=new Float32Array(65536)
 for(let i=0;i<tile.length;i++)tile[i]=rng()*2-1
 function noise(x,z,scale,periodX=256,periodZ=periodX){
   x/=scale;z/=scale
   const i=Math.floor(x),j=Math.floor(z),p=ease(x-i),q=ease(z-j)
   const x0=i&(periodX-1),x1=(i+1)&(periodX-1),z0=(j&(periodZ-1))*256,z1=((j+1)&(periodZ-1))*256
   return (1-q)*((1-p)*tile[z0+x0]+p*tile[z0+x1])+q*((1-p)*tile[z1+x0]+p*tile[z1+x1])
 }
 const lerp=(a,b,t)=>a+(b-a)*t
 function relief(x,z){
   const distance=Math.hypot(x,z)
   if(distance<178)return -1.3
   const broad=noise(x,z,210),hill=noise(x,z,91),detail=noise(x,z,44),rock=noise(x,z,18)
   const north=762+38*noise(x,230,110)+20*noise(x,15,51)
   const u=max(0,min(.999,.49+.917*x/north))
   let i=1
   while(skyline[i][0]<u)i++
   const [a,b]=skyline[i-1],[c,d]=skyline[i]
   const summit=(lerp(b,d,(u-a)/(c-a))-.49)*north/.73
   const spine=max(0,1-abs(z-north)/(z<north?545:342))
   // Folded spurs on both flanks taper to the original crest.
   const gullies=x+.13*z+hill*13+detail*5+rock*2
   const fold=1.1-abs(noise(gullies,z*.46,85))*1.6-.75*abs(noise(gullies,z*.35,36))
   const main=spine*(summit+(fold*61+8*rock-18)*ease(abs(z-north)/119))
   const east=126+87*broad+49*hill+18*detail+5*rock
   let h=max(15+hill*8+detail*5,main,east*ease((distance-235)/465)*(1-ease((z-240)/325)*ease((700-abs(x))/300)))
   // Distinct near foothills and distant glaciated spires beyond the lake.
   h+=ease((distance-1380)/510)*(222+104*noise(x,z,381)+82*broad+37*fold+46*hill+15*detail+5*rock)
   const coast=Math.hypot((x-30)/360,(z-1180)/211)+.13*hill+.066*detail+.022*rock
   h=lerp(h,min(h,(coast-1.)*80),ease((1.49-coast)/.53))
   const island=20-24*Math.hypot((x+87)/105,(z-1200)/39)+7*detail
   h=max(h,island,-24)
   const toe=194+14*detail+7*hill+4*rock
   return -1.3+ease((distance-toe)/98)*(h+1.3)
 }
 const land=new T.PlaneGeometry(2*extent,2*extent,N*2,N*2)
 land.rotateX(-Math.PI/2)
 const pos=land.attributes.position
 for(let i=0;i<pos.count;i++){
   const h=relief(pos.getX(i),-pos.getZ(i))
   heights[i]=h;pos.setY(i,h)
 }
 land.computeVertexNormals()
 function height(x,z){
   const a=x/step+N,b=N-z/step,i=Math.floor(a),j=Math.floor(b),k=i+j*w
   const p=a-i,q=b-j
   return p+q<=1?heights[k]*(1-p-q)+heights[k+1]*p+heights[k+w]*q:
      heights[k+w+1]*(p+q-1)+heights[k+1]*(1-q)+heights[k+w]*(1-p)
 }
 // Propagate skylight occlusion from the west. A soft edge avoids triangle seams.
 const shade=new Float32Array(w*w),depth=new Uint8Array(w*w)
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const k=i+j*w,h=heights[k]
   const previous=i>0?lerp(shade[k-1],shade[k-1+(j<w-1?w:0)],.31):h
   shade[k]=max(h,previous-step*.74)
   depth[k]=max(0,min(255,230+h*9))
 }
 for(let k=0;k<shade.length;k++)shade[k]=ease((shade[k]-heights[k])/11)
 land.setAttribute('shade',new T.BufferAttribute(shade,1))
 const shores=new T.DataTexture(depth,w,w,T.RedFormat)
 shores.magFilter=shores.minFilter=T.LinearFilter;shores.needsUpdate=true
 // A mipmapped, continuous brush field for rock, meadow and ripple variation.
 const colors=new Uint8Array(512*512*4)
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   const k=4*(i+j*512),x=i*.5,z=j*.5
   let strength=.48,value=0
   for(let f=4;f<=256;f*=2){value+=strength*noise(x*f,z*f,256,f);strength*=.57}
   colors[k]=128+121*value
   colors[k+1]=128+119*(.62*noise(x*32,z*32,256,32)+.38*noise(x*128,z*128,256,128))
   colors[k+2]=128+118*(.65*noise(x*16,z*128,256,16,128)+.35*noise(x*64,z*256,256,64,256))
   colors[k+3]=255
 }
 const weave=new T.DataTexture(colors,512,512)
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 weave.generateMipmaps=true;weave.minFilter=T.LinearMipmapLinearFilter;weave.magFilter=T.LinearFilter;weave.needsUpdate=true
 const landMat=new T.ShaderMaterial({
   uniforms:{picture:paint,brush:{value:weave}},
   vertexShader:`
    varying vec3 site,slope;attribute float stand;varying float canopy; attribute float shade; varying float shadow;
    void main(){site=position;slope=normal;shadow=shade;canopy=min(1.,stand);
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    varying vec3 site,slope;varying float canopy;varying float shadow;uniform sampler2D picture,brush;
    void main(){
      vec3 n=normalize(slope);
      float dist=length(site-cameraPosition);
      vec3 wash=texture2D(brush,site.xz*.00083).rgb;
      vec2 uv=site.xz+site.y*vec2(.16,.27)+wash.rg*16.;
      vec3 mark=texture2D(brush,uv*.0031).rgb;
      vec3 grit=texture2D(brush,uv*.022).rgb;
      float ink=.56*mark.r+.27*mark.g+.17*grit.b;
      float light=dot(n,normalize(vec3(-.84,.77,.32)))+.34*(ink-.5);
      float sun=smoothstep(.03,.77,light)*(1.-shadow*.89);
      float cloud=.61+.39*smoothstep(.29,.64,wash.r);
      vec3 fir=mix(vec3(.016,.11,.119),vec3(.09,.36,.19),sun);
      vec3 meadow=mix(vec3(.058,.223,.171),vec3(.55,.728,.194),sun);
      vec3 lower=mix(fir,meadow,smoothstep(.26,.65,ink+.16*(n.y-.75)));
      lower=mix(lower,fir*.61,smoothstep(.02,.46,canopy)*.82); lower=mix(lower,vec3(.79,.734,.45),.8*(1.-smoothstep(.2,2.4,site.y))*smoothstep(600.,870.,-site.z));
      // The shortest strokes run across the cliff, while broad veins follow the fold.
      // Keep the rock coordinates independent of the global paint projection.
      vec2 slab=vec2(site.x+.21*site.z,site.y+.41*site.z-.26*site.x);
      slab=mix(slab,site.xz*vec2(1.,.92)+site.y*vec2(.28,-.12),.38)+wash.rg*18.;
      slab+=mark.rg*4.8+grit.rg*.67;
      vec2 facets=vec2(site.x+.52*site.z,site.y*.91-.28*site.x-.48*site.z);
      vec3 flakes=texture2D(brush,facets*vec2(.0038,.0076)).rgb;
      vec3 vein=texture2D(brush,slab*vec2(.0013,.00081)).rgb;
      vec3 chip=texture2D(brush,(slab+7.*vein.rr)*vec2(.007,.005)).rgb;
      float tooth=texture2D(brush,slab*.077).b;
      // Use individual opaque marks taken from the canvas's left-hand summit.
      vec2 sampleUV=abs(2.*fract(slab*vec2(.0021,.0018)+wash.gr*.28+vein.gr*.032)-1.);
      vec3 pigment=texture2D(picture,vec2(.281,.646)+sampleUV*vec2(.226,.147)).rgb;
      float ivory=smoothstep(.22,.57,pigment.r);
      float cleft=.26*vein.g+.14*vein.b+.19*mark.g+.14*chip.g+.08*tooth+.19*flakes.g;
      float ledge=smoothstep(.452,.487,cleft+.16*(n.x-.15));
      float splinter=smoothstep(.575,.613,chip.g+.31*(tooth-.5));
      float face=dot(n,normalize(vec3(-.8,.65,.23)))+.41*(cleft-.5);
      float direct=smoothstep(.12,.29,face)*(1.-shadow*.86);
      vec3 stone=mix(vec3(.015,.083,.177),vec3(.052,.227,.403),direct);
      stone+=vec3(.044,.094,.1)*ledge+vec3(.027,.062,.074)*splinter;
      stone*=.83+.41*vein.r;
      float belt=site.y+83.*(1.-n.y)+61.*(wash.r-.5)+29.*(cleft-.5);
      vec3 col=mix(lower,stone,smoothstep(103.,164.,belt));
      // Warm blocky snow interrupted by shaded gullies and exposed blue rock.
      float line=site.y+107.*(n.y-.74)+113.*(ink-.51)+56.*(wash.g-.53)-sun*27.+93.*(cleft-.5);
      float snow=smoothstep(236.,242.,line+63.*ivory-29.*(1.-ledge)+66.*(flakes.r-.5));
      float streak=ivory*smoothstep(158.,219.,line);
      vec3 ice=mix(vec3(.246,.452,.606),vec3(1.,.836,.691),smoothstep(.15,.43,face+.3*ivory)*(1.-shadow*.87));
      ice+=vec3(.071,.12,.128)*splinter;
      ice*=.85+.22*flakes.g+.08*smoothstep(.55,.65,flakes.b);
      col=mix(col,ice,max(snow,streak*.82));
      col*=(.73+.25*ink+.13*grit.g+.12*chip.g+.14*tooth)*(.27+.73*cloud);
      // Cast the viaduct's stone piers and open arches onto the hillside.
      if(site.y<78. && site.x>20. && site.x<474. && site.z< -236. && site.z> -380.){
       vec2 p=site.xz-vec2(190.,-480.);
       vec2 ray=normalize(vec2(-.84,.32));
       float b=dot(p,ray);
       float discriminant=b*b-dot(p,p)+44100.;
       if(discriminant>0.){
        float shadowWeight=0.;
        for(int i=0;i<2;++i){
         float t=-b+(i==0?-1.:1.)*sqrt(discriminant);
         vec2 hit=p+t*ray;
         float angle=210.*atan(hit.x,hit.y);
         float dy=site.y+.857*t;
         float arc=length(vec2(mod(angle+18.,36.)-18.,max(0.,dy-55.)));
         float stone=max(smoothstep(13.,16.,arc),smoothstep(158.,161.,abs(angle)));
         float span=smoothstep(-188.,-185.,angle)*(1.-smoothstep(197.,200.,angle));
         shadowWeight=max(shadowWeight,span*stone*smoothstep(-5.,3.,t)*(1.-smoothstep(74.,79.,dy)));
        }
        col*=mix(vec3(1.),vec3(.39,.55,.72),shadowWeight);
       }
      }

      // Preserve the artist's snow shapes from the bridge, revealing relief on approach.
      vec2 p=vec2(.49,.49)+(site.xy-vec2(0.,2.26))*vec2(.917,.73)/max(1.,-site.z);
      float front=smoothstep(175.,515.,dist)*smoothstep(165.,362.,-site.z)*(1.-smoothstep(770.,847.,-site.z));
      front*=smoothstep(0.,.09,min(p.x,1.-p.x))*(1.-smoothstep(110.,608.,length(cameraPosition)));
      col=mix(col,texture2D(picture,p).rgb*(.87+.2*sun),front);
      float mist=1.-exp(-dist*.00058);
      col=mix(col,vec3(.334,.599,.79),mist*(1.-front*.69));
      col=mix(col,vec3(.584,.772,.855),smoothstep(1300.,2700.,dist));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
 })
  const canopy=new Float32Array(w*w)
 land.setAttribute('stand',new T.BufferAttribute(canopy,1))
 // Share attributes but cull ranges outside the frustum, even on mobile.
 for(let tz=0;tz<w-1;tz+=64)for(let tx=0;tx<w-1;tx+=64){
  const cell=new T.BufferGeometry(),indices=new Uint32Array(64*64*6)
  let bottom=Infinity,top=-Infinity
  for(let j=0;j<=64;j++){
   const k=(tz+j)*w+tx
   if(j<64)indices.set(land.index.array.subarray((k-tz-j)*6,(k-tz-j+64)*6),j*64*6)
   for(let i=0;i<=64;i++){bottom=min(bottom,heights[k+i]);top=max(top,heights[k+i])}
  }
  for(const name in land.attributes)cell.setAttribute(name,land.attributes[name])
  cell.setIndex(new T.BufferAttribute(indices,1))
  cell.boundingSphere=new T.Sphere(new T.Vector3((tx+32-N)*step,(top+bottom)/2,(tz+32-N)*step),Math.hypot(step*32,step*32,(top-bottom)/2))
  scene.add(new T.Mesh(cell,landMat))
 }
 const lake=new T.Mesh(new T.PlaneGeometry(4600,4600),new T.ShaderMaterial({
   uniforms:{brush:{value:weave},basin:{value:shores},seconds:{value:0}},
   vertexShader:'varying vec3 r;void main(){r=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(r,1.);}',
   fragmentShader:`
    varying vec3 r;uniform sampler2D brush,basin;uniform float seconds;
    void main(){
      vec3 v=cameraPosition-r;
      float dist=length(v);
      float shallow=texture2D(basin,.5+r.xz/4617.).r;
      vec3 wash=texture2D(brush,r.xz*.0014).rgb;
      vec3 wave=texture2D(brush,r.xz*vec2(.0031,.0097)+wash.rg*.081+vec2(.001,.002)*seconds).rgb;
      float ripple=texture2D(brush,r.xz*vec2(.017,.041)+vec2(.006,-.012)*seconds).b;
      // Reflected shoreline and sky, broken up into long moving brush marks.
      vec3 wind=texture2D(brush,r.xz*vec2(.00091,.00104)+wash.gr*.01+vec2(.001,-.00066)*seconds).rgb;
      float Fresnel=1.-abs(v.y)/max(dist,.1);
      vec2 reflected=r.xz-v.xz/max(1.,v.y)*61.+(wave.rg-.5)*18.+(wind.b-.5)*84.;
      float isLand=smoothstep(.82,.974,texture2D(basin,.5+reflected/4617.).r);
      vec3 c=mix(vec3(.007,.103,.207),vec3(.015,.359,.51),smoothstep(.21,.81,wash.r));
      c=mix(c,vec3(.043,.573,.505),smoothstep(.28,.906,shallow));
      c*=.81+.21*wave.g+.22*wind.b;
      c=mix(c,vec3(.012,.139,.23),isLand*(.38+.32*Fresnel));
      float slash=smoothstep(.574,.626,wind.b+.28*(wave.b-.46));
      c+=vec3(.079,.175,.176)*slash*(.41+wind.r);
      c=mix(c,vec3(.52,.755,.855),Fresnel*Fresnel*(.32+wash.g));
      float glint=wave.b*.72+.28*ripple;
      float path=pow(max(0.,dot(normalize(v),normalize(vec3(.34,.79,.64)))),16.);
      c=mix(c,vec3(1.,.94,.76),smoothstep(.632-.09*path,.772-.119*path,glint)*(.5+.47*path));
      c=mix(c,vec3(.88,.965,.935),smoothstep(.694,.735,wind.b+.26*(wave.r-.5))*(.31+.64*path));
      c=mix(c,vec3(.49,.7,.81),smoothstep(269.,1850.,dist));

      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }))
 lake.onBeforeRender=()=>{lake.material.uniforms.seconds.value=performance.now()/1000}
 lake.rotation.x=-Math.PI/2;lake.position.y=-.83;scene.add(lake)
 // Evergreen clusters. Atlas encodes light on each bough and gaps in the crown.
 const atlas=document.createElement('canvas')
 atlas.width=512;atlas.height=256
 const ctx=atlas.getContext('2d')
 for(let t=0;t<4;t++){
   const cx=t*128+64
   ctx.fillStyle='#414141'
   ctx.fillRect(cx-2,14,4,236)
   for(let j=0;j<45;j++){
     const y=206-j*4.4,s=j%2===0?-1:1,w=(.43+rng()*.56)*(y*.22+9)
     const value=Math.floor(53+128*rng()+42*(1-y/240)-s*22)
     ctx.fillStyle='rgb('+value+','+value+','+value+')'
     ctx.beginPath();ctx.moveTo(cx-3*s,y-15)
     for(let q=1;q<=8;q++)ctx.lineTo(cx+s*w*q/8,y-14+q*2.7+rng()*8)
     for(let q=8;q>=0;q--)ctx.lineTo(cx+s*w*q/8,y+1+rng()*9+q*1.1)
     ctx.fill()
   }
 }
 const boughs=new T.CanvasTexture(atlas)
 const stands=[]
 for(let i=0;i<4300;i++){
   const a=rng()*3200-1600,b=rng()*3200-1600
   if(height(a,b)>174||noise(a,b,85)<-.42)continue
   for(let j=0;j<22;j++){
     const x=a+(rng()-.5)*68,z=b+(rng()-.5)*68,h=height(x,z)
     if(h<1||h>151+noise(x,z,113)*17)continue
     const size=(3+Math.pow(rng(),1.72)*12)*(1-.24*ease(h/140))
     const tint=rng()
     // Keep the new buildings and fields clear without reseeding the valley.
     if(((x+237)/83)**2+((z+320)/89)**2<1||Math.hypot(x-582,z+312)<44)continue
     if(Math.hypot(x+339,z-282)<24||Math.hypot(x+321,z-350)<7||Math.hypot(x+302,z-423)<7)continue
     stands.push([x,h-.1,-z,size,tint])
   }
 }
 // A windswept copse marks the island when looking down over the pass.
 for(let i=0;i<124;i++){
   const x=-79+rng()*73-36,z=1202+rng()*32-16,h=height(x,z)
   if(h>2)stands.push([x,h-.1,-z,6+12*rng(),rng()*.7])
 }
 // Bake soft crown shadows at the scale of the terrain grid.
 
 for(const [x,h,z,size] of stands){
   const i=Math.round((x+size*.23)/step+N),j=Math.round(z/step+N)
   canopy[i+j*w]+=size*.033
 }
 
 const forest=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 forest.instanceCount=stands.length
 forest.setAttribute('trunk',new T.InstancedBufferAttribute(new Float32Array(stands.flatMap(a=>a.slice(0,4))),4))
 forest.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(stands.map(a=>a[4])),1))
 const trees=new T.Mesh(forest,new T.ShaderMaterial({
  uniforms:{atlas:{value:boughs}},side:T.DoubleSide,
  vertexShader:`
    attribute vec4 trunk;attribute float tint;
    varying vec2 uvTree;varying vec3 colorTree;varying float fog;
    void main(){
      vec3 v=cameraPosition-trunk.xyz;
      float dist=length(v);
      vec3 right=normalize(vec3(v.z,.0001,-v.x));
      vec3 branch=trunk.xyz+trunk.w*(right*position.x*.57+vec3(0.,uv.y-.078,0.));
      uvTree=vec2((floor(tint*4.)+uv.x)*.25,uv.y);
      colorTree=mix(vec3(.006,.091,.083),vec3(.132,.367,.138),tint)*(.34+1.08*uv.y);
      fog=.52*smoothstep(100.,520.,dist)+.48*smoothstep(460.,1300.,dist);
      gl_Position=projectionMatrix*viewMatrix*vec4(branch,1.);
    }`,
  fragmentShader:`
   varying vec2 uvTree;varying vec3 colorTree;varying float fog;
   uniform sampler2D atlas;
   void main(){
     vec4 branch=texture2D(atlas,uvTree);
     if(branch.a<.39)discard;
     gl_FragColor=vec4(mix(colorTree*(.19+1.31*branch.r),vec3(.324,.562,.662),fog),1.);
     #include <colorspace_fragment>
   }`
 }))
 trees.frustumCulled=false;scene.add(trees)

 return height
})()









