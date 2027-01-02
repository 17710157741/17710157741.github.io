"use strict";
const scene=(()=>{
const T=THREE,{PI,sin,cos,sqrt,abs,pow}=Math,tau=2*PI,V=T.Vector3;
const renderer=new T.WebGLRenderer({canvas:document.querySelector("#art"),antialias:true,alpha:false,preserveDrawingBuffer:true});
let cameraReady=false,detail=2.6,slow=0,fast=0;
function resolution(){
 const w=Math.min(innerWidth,innerHeight*420/800)*devicePixelRatio;
 const scale=Math.min(detail,Math.max(1.8,Math.ceil(w/84)/5));
 if(renderer.domElement.width!==420*scale){renderer.setSize(420*scale,800*scale,false);
  if(cameraReady)renderer.render(world,camera)
 }
}
function quality(dt){
 if(dt<=0||dt>.35)return;
 slow=dt>.044?slow+1:Math.max(slow-2,0);
 fast=dt<.021?fast+1:0;
 if(slow>=14&&detail>1.2){
  detail=detail>2?1.8:1.2;slow=fast=0;resolution()
 }else if(fast>=140&&detail<2.6){
  detail=detail<1.8?1.8:2.6;slow=fast=0;resolution()
 }
}
resolution();addEventListener("resize",resolution);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const world=new T.Scene(),camera=new T.PerspectiveCamera(54,420/800,.1,65);
const materials=new Map(), sphere=new T.SphereGeometry(1,36,26),bead=new T.SphereGeometry(1,12,8), cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,32);
function material(col){if(col.isMaterial)return col;if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.58}));return materials.get(col)}
function obj(p,g,col,x=0,y=0,z=0){
 const m=g?new T.Mesh(g,material(col)):new T.Group();p.add(m);m.position.set(x,y,z);return m
}
const group=(p,x,y,z)=>obj(p,null,null,x,y,z);
function solid(p,g,col,x,y,z,a,b,d){const m=obj(p,g,col,x,y,z);m.scale.set(a,b,d);return m}
const ball=(p,col,...args)=>solid(p,Math.max(args[3],args[4],args[5])<.17?bead:sphere,col,...args),box=(p,col,...args)=>solid(p,cube,col,...args);
function cyl(p,col,x,y,z,r,h){return solid(p,cylinder,col,x,y,z,r,h,r)}
function tube(p,col,r,points){
 const spline=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
 return obj(p,new T.TubeGeometry(spline,Math.max(14,points.length*3),r,8,false),col)
}
function slab(p,col,shape,h,bevel=.04){
 const geom=new T.ExtrudeGeometry(shape,{steps:1,depth:h,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
 geom.rotateX(-PI/2);return obj(p,geom,col)
}
function round(w,h,r){
 let a=w/2,b=h/2;return new T.Shape().moveTo(-a+r,-b).lineTo(a-r,-b).quadraticCurveTo(a,-b,a,-b+r).lineTo(a,b-r).quadraticCurveTo(a,b,a-r,b).lineTo(-a+r,b).quadraticCurveTo(-a,b,-a,b-r).lineTo(-a,-b+r).quadraticCurveTo(-a,-b,-a+r,-b)
}
function texture(w,h,paint){
 const cvs=document.createElement("canvas");cvs.width=w;cvs.height=h;
 paint(cvs.getContext("2d"),w,h);const t=new T.CanvasTexture(cvs);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
let seed=312;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function fill(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
const grain=texture(1024,1024,(c,w,h)=>{
 fill(c,"#cd8547",0,0,w,h);
 for(let i=0;i<32;i++)fill(c,i%2?"#7f240f12":"#ffe67b14",0,i*32,w,32);
 for(let i=0;i<18500;i++){
 const y=rand()*h,x=rand()*1264-240;
 c.strokeStyle=rand()<.49?"#67311c":"#ffe6ad";
 c.globalAlpha=rand()*.19;c.lineWidth=.25+rand()*2.2;
 c.beginPath();for(let j=0;j<12;j++){const u=x+j*18;c.lineTo(u,y+4*cos(u*.009+y*.023)+2*sin(u*.023+y*.075)+rand())}c.stroke()
 }
 c.globalAlpha=1;
 for(let j=0;j<340;j++){
  const x=rand()*w,y=rand()*h;
  const dx=rand()*16-8,dy=rand()*126-38;
  for(let d=0;d<2;d++){
   c.strokeStyle=d?"#ffecb54a":"#57220e55";c.lineWidth=.5+rand()*.84;
   c.beginPath();c.moveTo(x+d,y);c.lineTo(x+d+dx,y+dy);c.stroke()
  }
 }
 c.globalAlpha=.35;c.lineWidth=7;c.strokeStyle="#64311c";c.beginPath();c.roundRect(24,24,976,976,42);c.stroke()
});
const tiles=texture(1280,1280,(c,w,h)=>{
 fill(c,"#718c88",0,0,w,h);
 for(let j=0;j<20;j++)for(let i=0;i<20;i++){
 let x=i*64,y=j*64;
 fill(c,(i+j)%2?"#79b3ae":"#c4d9c4",x,y,63,63);
 fill(c,"#fff5",x,y,63,1.4);fill(c,"#25484130",x,y+61,63,2)}
 for(let j=0;j<8000;j++)fill(c,"#39472f11",rand()*w,rand()*h,2,2)
});
const floor=box(world,new T.MeshStandardMaterial({map:tiles}),0,-.8,0,43,.2,43);
const board=group(world);
slab(board,"#783711",round(12,10.6,.7),.45,.09).position.y=-.59;
const top=slab(board,new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.008,roughness:.48}),round(12,10.6,.7),.16,.06);
top.position.y=-.22;
const geo=top.geometry,uv=geo.attributes.uv;
for(let i=0;i<uv.count;i++)uv.setXY(i,geo.attributes.position.getX(i)/12.2+.5,.5-geo.attributes.position.getZ(i)/10.8);
const shade=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,"#23090be0");g.addColorStop(.52,"#280c1290");g.addColorStop(1,"#250b0800");fill(c,g,0,0,128,128)
});
function shadow(p,w,h,x=0,z=0,alpha=.84,y=.015){
 const m=obj(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shade,transparent:true,opacity:alpha,depthWrite:false}),x,y,z);
 m.rotation.x=-PI/2;return m
}
shadow(board,19,17,0,.4,.86,-.68);
const light=new T.DirectionalLight(0xffe6c6,2.12);light.position.set(-5,9,-3);world.add(light,new T.HemisphereLight(0xfff6f0,0xffc7b1,1.32));
const rim=new T.DirectionalLight(0xc6eaff,1.05);rim.position.set(3,3,5);world.add(rim);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.1,far:26});
light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.023;light.shadow.bias=-.0002;
light.shadow.camera.updateProjectionMatrix();
const sides=[0,1,2,3].map(()=>group(world));
const ivory="#fff2c7",coal="#241b25",coral="#e44223",amber="#ff9a19",green="#0c9776";
function fruit(p,x,z){
 const m=group(p,x,0,z);shadow(m,2.3,1.9);ball(m,"#fdb513",0,.28,0,.73,.32,.73);
 cyl(m,"#fff0ad",0,.5,0,.69,.08);
 for(let j=0;j<9;j++){let a=tau*j/9;
 for(let k=0;k<5;k++){let u=a+k*.11+.11;ball(m,k%2?"#ffdf59":"#ffba21",.38*cos(u),.552,-.38*sin(u),.199,.011,.014).rotation.y=u}
 let slice=obj(m,new T.CircleGeometry(.586,10,a,.615),"#ffcf39",0,.55,0);slice.rotation.x=-PI/2}
 cyl(m,ivory,0,.55,0,.11,.015)
}
for(const i of [1,3]){
 const p=sides[i];fruit(p,-3.6,-2.62);fruit(p,-4.35,-1.69);
 for(let j=0;j<7;j++){
 let a=j*2.39,x=-3.29+.48*sin(a),z=-1.52+.53*cos(a);
 let l=ball(p,j%2?"#549537":"#78bb42",x,.15,z,.18,.086,.51);l.rotation.y=a;shadow(p,.7,1,x,z,.45)}
 for(let j=0;j<22;j++){let x=sin(j*3.1)*.52+3.46,z=2.18+cos(j*4.25)*.46;
 ball(p,j%4?coal:ivory,x,.068,z,.066,.073,.065);shadow(p,.23,.22,x,z)}
}
function eye(p,x,y,z,r){
 ball(p,ivory,x,y,z,r,r,r);
 ball(p,coal,x+.02,y+r*.49,z+r*.61,r*.71,r*.68,r*.61);
 ball(p,"white",x+r*.23,y+r*.99,z+r*.94,r*.19,r*.18,r*.18)
}
const skin=texture(1280,640,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);
 for(const [x,a]of [[0,"#07152b"],[.21,"#112d49"],[.4,"#28516c"],[.51,"#578194"],[.61,"#b5ccc8"],[.73,"#f9f3dc"],[1,"#e0be9b"]])g.addColorStop(x,a);
 fill(c,g,0,0,w,h);
 for(let i=0;i<14;i++){
  const x=232+i*75;
  c.beginPath();c.moveTo(x,0);
  for(let y=0;y<267;y+=5)c.lineTo(x+sin(i+y*.039)*17+y*.13,y);
  for(let y=267;y>=0;y-=5)c.lineTo(x+sin(i+y*.039)*17+y*.13+(267-y)*.23,y);
  c.fillStyle="#030f258c";c.fill()
 }
 for(let j=0;j<43;j++)for(let i=0;i<65;i++){
  const x=274+i*16+(j%2)*8,y=j*15;
  c.globalAlpha=(.28+.72*rand())*Math.min(1,(x-268)/95);
  c.beginPath();c.arc(x,y,10.5,-1.19,1.19);
  c.strokeStyle="#041b36a4";c.lineWidth=3.6;c.stroke();
  c.beginPath();c.arc(x-1,y-2,10.3,-1.19,.8);c.strokeStyle="#e1fffeb5";c.lineWidth=2.3;c.stroke()
 }
 c.globalAlpha=1;
 const gloss=c.createLinearGradient(0,165,18,404);
 for(const [k,v]of [[0,"#bbe9ff00"],[.44,"#c4faff18"],[.52,"#c4faff46"],[.58,"#ffffff15"],[1,"#badfff00"]])gloss.addColorStop(k,v);
 fill(c,gloss,0,0,w,h);
 for(let j=0;j<20000;j++)fill(c,j%2?"#ffffef37":"#01173331",rand()*w,rand()*h,1.9,1.7)
});
// Build five closed cross sections from the live fish's original rows.
function filletRig(root,body,skinMesh,base,cols,tail,head){
 const rig=group(root),chunks=[],edges=[0,12,21,30,39,46];
 const cross=texture(256,256,(c,w,h)=>{
  fill(c,"#ffe7c0",0,0,w,h);
  for(let n=-12;n<=12;n++){
   c.strokeStyle=n%2?"#fff7e2":"#efbd8e";c.lineWidth=n%2?7:2;
   c.beginPath();for(let x=0;x<=256;x+=3)c.lineTo(x,128+n*14+25*cos(x*.021+.55));c.stroke()
  }
  c.strokeStyle="#b87b4b";c.lineWidth=7;c.beginPath();c.arc(128,128,127,0,tau);c.stroke()
 });
 const flesh=new T.MeshStandardMaterial({map:cross,side:T.DoubleSide});
 const X=n=>base[3*(cols+1)*n];
 const section=skinMesh.geometry.clone();
 section.getAttribute("position").array.set(base);section.computeVertexNormals();
 for(let j=0;j<5;j++){
  const start=edges[j],end=edges[j+1],cx=(X(start)+X(end))*.5;
  const piece=group(rig),local=group(piece,-cx,0,0);
  const geom=section.clone();
  geom.setDrawRange(start*cols*6,(end-start)*cols*6);
  obj(local,geom,skinMesh.material);
  for(const n of [start,end]){
   if(n===0||n===46)continue;
   const radius=-base[n*(cols+1)*3+2];
   const cap=obj(local,new T.CircleGeometry(radius,36),flesh,X(n),0,0);
   cap.rotation.y=PI/2;cap.scale.y=.64
  }
  for(const part of body.children){
   if(part===skinMesh)continue;
   let px=part===head?-1.35:part===tail?1.27:part.position.x;
   if(px>=X(start)&&px<X(end))local.add(part.clone(true))
  }
  chunks.push({piece,cx})
 }
 const bits=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.48}),280);
 rig.add(bits);bits.castShadow=true;bits.receiveShadow=true;bits.frustumCulled=false;
 const pose=new T.Object3D();
 const seeds=Array.from({length:bits.count},(_,j)=>{
  bits.setColorAt(j,new T.Color(["#ffedcd","#fff5dd","#efceaa","#ffebc1","#ffeed6","#385268"][j%6]));
  return [rand()-.5,rand()-.5,rand(),rand(),rand()]
 });
 function slice(age,scale,yaw){
  rig.visible=age>=0;body.visible=!rig.visible;
  if(!rig.visible)return;
  rig.rotation.y=yaw;rig.scale.setScalar(scale);
  const beat=age/.148;
  for(let j=0;j<5;j++){
   const {piece,cx}=chunks[j],p=T.MathUtils.smoothstep(beat-Math.max(j-1,0),0,1.44);
   const dice=4+j*1.62;
   piece.visible=beat<dice;
   piece.position.set(cx+(j-2)*.201*p,.35*sin(PI*p)-.095*p+(j===4?-.24*p:0),.145*sin(j*4)*p);
   piece.rotation.set(.34*sin(j*2.7)*p,.17*cos(j*2.4)*p,(j%2?1:-1)*.84*p)
  }
  bits.count=0;
  for(let k=0;k<seeds.length;k++){
   const j=Math.floor(k/56),a=(beat-4-j*1.62)*.148;
   if(a<0)break;
   const [u,v,r,s,w]=seeds[k],speed=1-Math.exp(-a*5.2);
   const bounce=Math.max(0,3.8*a*(1+r)-14*a*a);
   const size=.07+.085*s;
   pose.position.set(chunks[j].cx+(j-2)*.2+u*(.42+.92*speed),-.474+size*.66+w*.11+bounce,v*(.66+1.65*speed));
   pose.rotation.set(u*6+speed*8,v*6,s*9+speed*4);pose.scale.set(size,size*.89,size*1.2);
   pose.updateMatrix();bits.setMatrixAt(k,pose.matrix);bits.count++
  }
  bits.instanceMatrix.needsUpdate=true
 }
 return slice
}
function fishModel(){
 const root=group(world),body=group(root),head=group(body);
 const pos=[],uv=[],idx=[],rows=46,cols=32;
 for(let i=0;i<=rows;i++){
 const t=i/rows,r=.79*pow(sin(t*PI),.74)*(1.23-.63*t)+.104*t;
 for(let j=0;j<=cols;j++){
 const a=j*tau/cols;
 pos.push(-1.75+3.04*t,r*.64*sin(a),-r*cos(a));
 uv.push(t,1-Math.min(j,cols-j)*2/cols);
 const k=i*(cols+1)+j;if(i<rows&&j<cols)idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
 }}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const skinMesh=obj(body,g,new T.MeshStandardMaterial({map:skin,bumpMap:skin,bumpScale:.012,side:T.DoubleSide,roughness:.27,metalness:.19}));
 const tail=group(body,1.27,0,0),fin="#1d3d56",fins=[];
 function flap(p,points,col,x,y,z){
 let s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));
 const f=slab(p,col,s,.038,.019);f.position.set(x,y,z);
 if(p===body)fins.push({mesh:f,x,y,z});
 if(p===body)for(let k=1;k<10;k++){
  const t=k/10,[u,v]=points[1],[a,b]=points[2];
  tube(f,"#537386",.006,[[.04,.061,0],[.5*(u+(a-u)*t),.061,-.6*(v+(b-v)*t)],[u+(a-u)*t,.061,-(v+(b-v)*t)]])
 }
 return f
 }
 for(const sign of [-1,1]){
  const finShape=new T.Shape().moveTo(-.06,.092*sign)
   .bezierCurveTo(.12,.12*sign,.38,.59*sign,.77,.62*sign)
   .bezierCurveTo(.76,.38*sign,.49,.16*sign,.435,0)
   .lineTo(-.055,0);
  slab(tail,fin,finShape,.048,.03);
  for(let j=0;j<8;j++)tube(tail,"#43647c",.006,[[.038,.077,0],[.23,.077,-(.018+j*.026)*sign],[.41+j*.04,.077,-(.04+j*.068)*sign]])
 }
 flap(body,[[0,0],[.39,.49],[.78,.22],[1,.04]],fin,-.75,.032,-.628);
 flap(body,[[0,0],[.46,-.24],[.31,.08]],fin,-.66,.08,.658);
 flap(body,[[0,0],[.5,-.17],[.4,.08]],fin,.38,0,.396);
 flap(body,[[0,0],[.6,-.24],[.45,-.04]],fin,-.72,.487,0);
 tube(head,"#274759",.022,[[-1.11,.16,-.54],[-.91,.413,-.1],[-1.02,.315,.35],[-1.13,.185,.51]]);
 tube(head,coal,.023,[[-1.735,.022,0],[-1.59,.188,.09],[-1.43,.235,.21]]);
 for(const [r,y,col]of [[.195,.299,"#09172a"],[.168,.33,"#ffcf79"],[.13,.37,"#041525"]])ball(head,col,-1.269,y,-.094,r,.071,r);
 ball(head,"white",-1.323,.439,-.063,.042,.018,.042);
 ball(head,"#a4f5ff",-1.208,.432,-.125,.019,.016,.019);
 tube(head,"#c2d5ce",.012,[[-1.09,.16,-.54],[-.883,.42,-.10],[-.997,.318,.35],[-1.11,.185,.51]]);
 const underside=head.clone(true);underside.scale.y=-1;head.add(underside);
 // Sweep the lifted half along an arc. Continue along its tangent at the head/fin
 // so rigid details stay attached and the other half stays flat on the board.
 const curveLen=.98;
 function frameAt(x){
  const dir=Math.sign(lift),s=Math.max(0,dir*x),curvature=Math.abs(lift)*1.48/curveLen;
  if(!s||curvature<.001)return {x,y:0,a:0};
  const u=Math.min(s,curveLen),angle=curvature*u;
  return {x:dir*(sin(angle)/curvature+(s-u)*cos(angle)),
          y:(1-cos(angle))/curvature+(s-u)*sin(angle),a:dir*angle}
 }
 let lift=0;
 function bend(a,t,q,m,attack,ring,home,evade,d,raise=0){
  lift=raise;body.userData.lift=raise;
  const arr=g.attributes.position;
  for(let n=0;n<=rows;n++){
   const start=n*(cols+1),x=pos[start*3],f=Math.max(0,(x+.75)/2.04);
   const p=frameAt(x),sn=sin(p.a),cs=cos(p.a);
   for(let j=start;j<=start+cols;j++){
    const y=pos[j*3+1];
    arr.setXYZ(j,p.x-y*sn,p.y+y*cs,pos[j*3+2]+a*f*f)
   }
  }
  for(const {mesh,x,y,z} of fins){
   const f=Math.max(0,(x+.75)/2.04),p=frameAt(x);
   mesh.position.set(p.x-y*sin(p.a),p.y+y*cos(p.a),z+a*f*f);
   mesh.rotation.set(0,-Math.atan(a*f*.98),p.a,"ZYX")
  }
  const front=frameAt(-1.26),rear=frameAt(1.27);
  head.rotation.z=front.a;
  head.position.set(front.x+1.26*cos(front.a),front.y+1.26*sin(front.a),0);
  tail.position.set(rear.x,rear.y,a);
  tail.rotation.set(0,-Math.atan(a*.98),rear.a,"ZYX");
  arr.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 }
 return {root,body,bend,h:.51,slice:filletRig(root,body,skinMesh,pos,cols,tail,head)}
}


// Short tabby coat. The map follows the longitudinal UVs of each mesh.
function coat(type){
 const map=texture(768,512,(c,w,h)=>{
  const tail=type==="tail", back=type==="back";
  const g=c.createLinearGradient(0,0,0,h);
  for(const [k,col] of (tail?[[0,"#fff4d8"],[.148,"#fff3d0"],[.155,"#e38827"],[.85,"#ee9531"],[1,"#c6581c"]]:
   [[0,"#ec8728"],[.43,"#f89d35"],[.57,"#ffa949"],[.72,"#ffd287"],[.75,"#fff1d2"],[1,"#fff8df"]]))g.addColorStop(k,col);
  fill(c,g,0,0,w,h);
  if(tail){
   for(let j=0;j<5;j++){
    c.fillStyle=j?"#ac491d":"#a43d18";c.beginPath();
    for(let k=0;k<=64;k++){let a=k*tau/64;c.lineTo(k*12,78+j*88+4*cos(2*a+j)+3*sin(5*a))}
    for(let k=64;k>=0;k--){let a=k*tau/64;c.lineTo(k*12,119+j*88+6*cos(3*a+j)+3*sin(6*a))}
    c.fill()
   }
  }else if(back){
   // Top-down mapping across the spine rather than a pinched pole.
   const warm=c.createRadialGradient(384,200,65,384,262,320);
   warm.addColorStop(0,"#de7221");warm.addColorStop(.64,"#f99e39");warm.addColorStop(.88,"#ffc273");warm.addColorStop(1,"#fff4d9");
   fill(c,warm,0,0,w,h);
   for(const side of [-1,1]){
    c.save();c.translate(384,0);c.scale(side,1);
    for(let n=0;n<6;n++){
     const y=70+n*57,len=[188,245,210,293,225,279][n];
     c.fillStyle=n%2?"#bf551c":"#b44b19";
     c.beginPath();c.moveTo(-2,y-14);
     c.bezierCurveTo(61,y-3,len*.64,y-42,len,y+57);
     c.bezierCurveTo(len*.68,y-2,len*.46,y+18,0,y+11);c.fill();
    }
    for(let n=0;n<3;n++){
     const x=324-13*n,y=274+n*50;
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-25,y+45,x-155,y+58);
     c.quadraticCurveTo(x-78,y+62,x+21,y+37);c.fill()
    }
    c.restore()
   }
  }else{
   // Long tapered tiger stripes on the two flanks.
   for(let i=0;i<16;i++){
    c.save();c.translate(i*48,0);c.rotate(.06*sin(i*2.9));
    const k=back?((i%3===0)?289:213):164;
    c.fillStyle="#b84c17";
    c.beginPath();c.moveTo(-14,-4);c.bezierCurveTo(-31,102,7,k*.74,-5,k);
    c.bezierCurveTo(32,k*.75,8,k*.45,14,-4);c.fill();
    c.restore()
   }
  }
  // Stroke color sampled from the underlying coat, for feathered stripe edges.
  const pix=c.getImageData(0,0,w,h).data;
  for(let n=0;n<58000;n++){
   const x=rand()*w|0,y=rand()*h|0,i=(y*w+x)*4,d=rand()*58-30;
   c.strokeStyle="rgba("+(pix[i]+d)+","+(pix[i+1]+d)+","+(pix[i+2]+d)+",0.48)";
   c.lineWidth=.55+rand()*1.7;c.beginPath();c.moveTo(x,y);
   c.lineTo(x+(.5-rand())*5+sin(x*.024+y*.022)*3,y+(tail?-1:1)*(2+rand()*15));c.stroke()
  }
 });
 return new T.MeshStandardMaterial({map,roughness:.92,bumpMap:map,bumpScale:.006})
}
function catModel(){
 const root=group(world),body=group(root),head=group(body,.36,.83,-1.88);
 const fur=coat("back"),face=coat("face"),cream="#fff3d8";
 // A single pear-shaped torso, broad across both haunches, tapering into shoulders.
 const g=new T.SphereGeometry(1,96,60),p=g.attributes.position;
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
  const width=1.49+.52*z+.26*cos(z*3-.94);
  const fold=Math.exp(-x*x*21)*Math.max(0,z);
  p.setXYZ(j,x*width,Math.max(-1.023,y*(1.12+.31*z)+.055*z-.215*fold),z*1.94-.46-.30*fold);
  g.attributes.uv.setXY(j,.5+.248*x*width,.5-.432*z);
  
 }
 const shade=[];
 for(let i=0;i<p.count;i++){
  const a=T.MathUtils.smoothstep(p.getY(i),-.82,.4);
  shade.push(1,.79+.21*a,.66+.34*a)
 }
 g.setAttribute("color",new T.Float32BufferAttribute(shade,3));fur.vertexColors=true;
 g.computeVertexNormals();
 obj(body,g,fur);
 const ears=[],eyes=[];
 head.scale.setScalar(1.09);ball(head,face,0,0,0,1.08,.94,.96);
 const shiny=new T.MeshStandardMaterial({color:"#231a18",roughness:.16});
 for(const j of [-1,1]){
  const ear=group(head,j*.65,.58,-.12);ears.push(ear);
  const shape=new T.Shape().moveTo(-.39,0).quadraticCurveTo(-.05,.95,.1,.79).quadraticCurveTo(.47,.37,.38,0).lineTo(-.39,0);
  const outer=slab(ear,"#ea8030",shape,.13,.087);outer.rotation.x=PI/2;
  const inner=slab(ear,"#ed9388",shape,.045,.02);inner.rotation.x=PI/2;inner.scale.set(.73,1,.75);inner.position.set(0,.084,.225);
  const eye=group(head,j*.446,.115,.795);eyes.push(eye);
  eye.rotation.y=j*.35;
  ball(eye,"#663417",0,0,0,.222,.265,.123);
  ball(eye,"#a5c96a",0,0,.03,.20,.245,.144);
  ball(eye,shiny,-.034,.01,.115,.119,.212,.088);
  ball(eye,"#ffffff",-.077,.116,.193,.055,.057,.03);
  ball(eye,cream,.014,.026,.206,.022,.021,.011);
  ball(head,cream,.199*j,-.193,.849,.328,.25,.185);
  for(let k=0;k<3;k++)tube(head,cream,.011,[[j*.34,-.19,.945],[j*.79,-.17-.09*k,1.01],[j*1.25,-.06-.22*k,.94]]);
  // Rear paws and tucked-in toes.
  const haunch=ball(body,face,j*.975,-.26,.45,.611,.64,.78);
  haunch.rotation.y=j*.15;
  const paw=group(body,j*1.06,-.779,.873);
  paw.rotation.y=.27*j;
  ball(paw,cream,0,0,.08,.428,.278,.519);
  for(let t=-1;t<=1;t++)ball(paw,cream,t*.204,-.04,.399-abs(t)*.04,.167,.214,.199);
 }
 ball(head,"#a74849",0,-.076,1.006,.125,.076,.071);
 for(let j of [-1,1])tube(head,"#813f2e",.017,[[0,-.14,1.025],[.06*j,-.217,1.038],[.179*j,-.214,1.043]]);
 const collar=group(body,.115,.22,-1.49);
 const band=obj(collar,new T.TorusGeometry(.932,.108,14,72),"#bc2930");
 band.rotation.x=.33;band.scale.set(.98,1,1);
 ball(collar,new T.MeshStandardMaterial({color:"#ecad3e",metalness:.29,roughness:.22}),1.024,.095,.16,.17,.188,.17);
 // Sweep round rings along a moving spine. Parallel transport prevents twists on curls.
 const count=52,sides=20,Tail=new T.BufferGeometry(),indices=[];
 const vert=new T.BufferAttribute(new Float32Array((count+1)*(sides+1)*3),3);
 const uv=new T.BufferAttribute(new Float32Array((count+1)*(sides+1)*2),2);
 const normal=new T.BufferAttribute(new Float32Array(vert.array.length),3);
 for(let n=0;n<=count;n++)for(let j=0;j<=sides;j++){
  let b=n*(sides+1)+j;uv.setXY(b,j/sides,n/count);
  if(j<sides&&n<count)indices.push(b,b+1,b+sides+1,b+1,b+sides+2,b+sides+1)
 }
 Tail.setAttribute("position",vert);Tail.setAttribute("normal",normal);Tail.setAttribute("uv",uv);Tail.setIndex(indices);
 const plume=obj(body,Tail,coat("tail"));plume.frustumCulled=false;
 const axis=new V(),n1=new V(),n2=new V(),r=new V(),center=new V();
 const spine=Array.from({length:53},()=>new V());
 const knots=Array.from({length:6},()=>new V());
 const curve=new T.CatmullRomCurve3(knots,false,"centripetal");
 const shadowDots=Array.from({length:9},()=>shadow(root,1.11,1.18,0,0,.32,-1.018));
 function bend(a,t,q,m,attack,ring,home,evade,d){
  head.rotation.x=-.54-.09*cos(t*1.7);
  head.rotation.y=.665+.21*sin(.95*t)-.22*q;
  head.rotation.z=-.085+.08*cos(t*2.3);
  head.position.y=.82+.032*sin(t*3.1)+q*.12;
  ears.forEach((v,j)=>v.rotation.z=(j?-.39:.39)+.17*pow(Math.max(0,sin(3*t+j*.65)),19));
  const blink=1-.92*pow(Math.max(0,sin(t*1.46+.95)),155);
  for(const eye of eyes)eye.scale.y=blink;
  // Tip lags the base.
  const phase=2.57*t+.22*sin(t*1.4);
  const sway=sin(phase),wave=sin(phase-1.24);
  const pull=Math.min(1,Math.max(0,q));
  let sx=.33+1.93*wave,sz=3.99-.71*wave*wave;
  let curl=.56*cos(phase-1.6);
  if(!attack&&!home){
   const land=T.MathUtils.smoothstep(d,.07,.63);
   sx+=(1.68-sx)*land;sz+=(3.41-sz)*land;curl*=1-land
  }
  const hide=pull;
  const retreat=[[-1.88,-.25,1.58], [1.69,.06,.57],[-.15,2.38,1.43],[-1.04,.62,.56],[.16,.03,.18],[2.18,1.46,1.2]][m];
  const bx=.18*sway;
  knots[0].set(0,.56,.67);
  knots[1].set(bx,.54,1.43);
  knots[2].set(.58*sway+.13,-.04,2.02);
  knots[3].set(sx*.45+.49*sway,-.62,2.68);
  knots[4].set(sx*.85+curl,-.715,sz-.41);
  knots[5].set(sx,-.545+.18*cos(phase-.9),sz);
  if(hide>0){
   const [ex,ey,ez]=retreat;
   for(let k=1;k<=5;k++){
    const u=k/5,flip=m===2;
    const dx=ex*(1-cos(u*1.75))+.57*sin(u*PI)*(m===0?-1:1);
    const dy=.56+(ey-.56)*u+(flip?.12:-.61)*sin(PI*u);
    const dz=.67+(ez-.67)*u+(flip?1.13:m===1?1.03:1.55)*sin(u*PI);
    knots[k].lerp(r.set(dx,dy,dz),hide)
   }
  }
  n1.set(1,0,0);
  for(let n=0;n<=count;n++){
   const u=n/count;
   curve.getPoint(u,center);spine[n].copy(center);curve.getTangent(u,axis);
   n2.crossVectors(axis,n1).normalize();n1.crossVectors(n2,axis).normalize();
   const cap=Math.max(0,(u-.923)/.077);
   const radius=(.261+.066*sin(u*PI)-.013*u)*sqrt(Math.max(.00001,1-cap*cap));
   for(let j=0;j<=sides;j++){
    const ang=j*tau/sides,b=n*(sides+1)+j;
    r.copy(n1).multiplyScalar(cos(ang)).addScaledVector(n2,sin(ang));
    vert.setXYZ(b,center.x+r.x*radius,center.y+r.y*radius,center.z+r.z*radius);
    r.multiplyScalar(sqrt(Math.max(0,1-cap*cap))).addScaledVector(axis,cap);
    normal.setXYZ(b,r.x,r.y,r.z)
   }
   if(n>=4&&(n-4)%6===0){
    const sh=shadowDots[(n-4)/6];
    sh.position.set(center.x,-root.position.y+.073,center.z);
    sh.material.opacity=.29/Math.max(1,(center.y+root.position.y)*2.65)
   }
  }
  normal.needsUpdate=vert.needsUpdate=true
 }
 return {root,body,bend,spine,h:1.045}
}

function bugModel(fly){
 const root=group(world),body=group(root),wings=[],legs=[];
 const shell=new T.MeshStandardMaterial({color:fly?"#125361":"#983b17",metalness:.28,roughness:.285});
 const facetMap=texture(256,128,(c,w,h)=>{
  fill(c,"#ba2346",0,0,w,h);
  for(let y=0;y<32;y++)for(let x=0;x<64;x++){
   c.beginPath();c.arc(x*4+(y%2)*2,y*4,1.74,0,tau);c.fillStyle=y<15?"#ee4858":"#942046";c.fill()}
 });
 if(fly){
 ball(body,shell,0,0,-.42,.58,.52,.79);
 for(let n=0;n<4;n++){
  const w=sqrt(1-(n*.172/.79)**2);ball(body,n%2?"#143142":"#206267",0,-.012,-.55-n*.161,w*.565,w*.53,.095)
 }
 ball(body,"#172337",0,.04,.16,.66,.57,.67);
 for(const j of [-1,1]){
 const eye=group(body,j*.405,.25,.47);
 ball(eye,new T.MeshStandardMaterial({map:facetMap,bumpMap:facetMap,bumpScale:.004,roughness:.22}),0,0,0,.385,.446,.379);
 ball(eye,coal,j*-.04,.17,.18,.23,.275,.27);
 ball(eye,ivory,-.075,.385,.31,.069,.076,.062);
 ball(eye,ivory,.046,.33,.396,.023,.024,.021);
 const wing=group(body,j*.25,.41,-.24);
 const mat=new T.MeshStandardMaterial({color:"#c8f5ff",transparent:true,opacity:.73,roughness:.21});
 ball(wing,mat,0,0,-.66,.35,.05,.79);
 for(const side of [-1,1])tube(wing,"#69a0ac",.016,[[0,.03,0],[side*.176,.05,-.62],[0,.044,-1.31]]);
 for(let z of [-.47,-.72,-.98])tube(wing,"#90c4c6",.008,[[-.287,.039,z],[0,.057,z-.16],[.287,.039,z]]);
 wings.push(wing)
 }
 }else{
 for(let i=0;i<8;i++)ball(body,i%2?"#7f361a":"#672814",0,.05,-.82+i*.19,.45+sin(i/7*PI)*.22,.31,.36);
 for(const j of [-1,1]){
 ball(body,shell,j*.283,.223,-.302,.316,.21,.9).rotation.y=-j*.12;
 tube(body,"#dd8547",.024,[[.25*j,.382,-.88],[.31*j,.44,-.38],[.22*j,.421,.084]]);
 tube(body,coal,.023,[[j*.18,.24,.68],[.38*j,.74,1.18],[1.05*j,.34,1.76]]);
 eye(body,.248*j,.23,.725,.248)}
 ball(body,"#542020",0,.07,.576,.54,.32,.48)
 }
 for(let j of [-1,1])for(let i=0;i<3;i++){
 const l=group(body,j*.36,0,-.49+i*.41);
 ball(l,coal,j*.46,.05,(i-1)*.172,.074,.074,.074);
 tube(l,coal,fly?.043:.052,[[0,0,0],[j*.46,.05,(i-1)*.172],[j*.62,fly?-.51:-.36,(i-1)*.34],[j*.78,fly?-.52:-.37,(i-1)*.39]]);legs.push(l)
 }
 return {root,body,h:fly?.59:.43,bend(a,t,q){
 wings.forEach((v,j)=>{v.rotation.y=(j? -1:1)*(.78+.18*sin(t*53));v.rotation.x=.22+.3*cos(t*52)});
 legs.forEach((l,j)=>l.rotation.y=sin(t*(q?36:14)+j*3.1)*(.12+q*.31))
 }}
}
function knife(){
 const p=group(world),s=round(1.38,2.52,.092),hole=new T.Path();
 hole.absarc(.432,1,.096,0,tau,false);s.holes.push(hole);
 const metal=texture(256,256,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,234,156);
 for(const [x,a]of [[0,"#8094aa"],[.28,"#d1e1ea"],[.44,"#ffffff"],[.59,"#b2c1ce"],[1,"#5e778d"]])g.addColorStop(x,a);
 fill(c,g,0,0,w,h);
 for(let i=0;i<450;i++)fill(c,rand()>.5?"#fff1":"#142b4411",0,rand()*256,256,.55)
 });
 const blade=slab(p,new T.MeshStandardMaterial({map:metal,metalness:.18,roughness:.21}),s,.085,.023);
 const g=blade.geometry,uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,g.attributes.position.getX(i)/1.44+.5,g.attributes.position.getZ(i)/2.59+.5);
 const edge=slab(p,"#f6fcff",round(.115,2.4,.022),.045,.014);edge.position.set(-.679,.041,0);
 for(let n=0;n<3;n++)box(p,"#627483",.421,.112,-.54+n*.065,.24-.045*n,.003,.026);
 const handle=group(p,.47,.02,2.19);
 for(let [color,z,r,h] of [["#6e8799",-.87,.16,.43],["#d69a4f",-.7,.192,.112],["#66311d",.09,.185,1.49],["#392621",.84,.208,.11]]){
 cyl(handle,color,0,0,z,r,h).rotation.x=PI/2
 }
 for(let z of [-.59,.73])cyl(handle,"#cf9653",0,0,z,.188,.027).rotation.x=PI/2;
 for(let j=0;j<3;j++)cyl(handle,"#ffc778",0,.188,-.38+j*.46,.055,.02);
 return p
}
function shoe(sandal=false){
 const p=group(world);
 for(let [col,h]of [["#6e251e",.05],[ivory,.17],[sandal?"#248893":"#e95233",.23]]){
 const part=slab(p,col,round(1.55,3,.72),.074,.042);part.position.y=h}
 if(sandal){
  ball(p,"#11a19b",0,.36,-.54,.797,.446,.998);
  for(let j=-1;j<2;j++)for(let k=0;k<3;k++){
   let x=j*.35,z=-.99+k*.35;
   ball(p,"#00444a",x,.371+.45*sqrt(1-x*x/.64-(z+.54)**2),z,.084,.026,.092)}
  return p
 }
 ball(p,"#db3820",0,.37,-.63,.8,.41,.92);
 for(let j=0;j<3;j++)tube(p,j===0?ivory:"#ffa13e",.046,[[-.734,.43,-.68+j*.2],[-.518,.65,-.73+j*.2],[0,.79,-.755+j*.2],[.52,.65,-.73+j*.2],[.734,.43,-.68+j*.2]]);
 ball(p,ivory,0,.41,.312,.57,.375,.972);
 cyl(p,ivory,0,.994,.654,.492,1.31);
 tube(p,"#214464",.68,[[0,1.44,.65],[.18,2.21,.88],[1.73,3.27,2.84],[4.9,5.4,8.88]]);
 cyl(p,"#44658c",0,1.44,.65,.772,.44);
 for(let y of [1.29,1.6])cyl(p,"#85a4ba",0,y,.65,.777,.021);
 cyl(p,"#223b62",0,1.694,.65,.701,.045);
 for(let j=0;j<20;j++){
  const a=j*PI/10;
  ball(p,"#ffd58c",.775*sin(a),1.365,.65+.775*cos(a),.046,.012,.02).rotation.y=a
 }
 for(let j=0;j<2;j++)cyl(p,"#f24b29",0,.98+j*.145,.501,.073);
 return p
}
function racket(){
 const p=group(world),frame=round(1.97,2.2,.43);
 frame.holes.push(round(1.77,2,.33));
 slab(p,"#17b494",frame,.071,.032);
 for(let j=-5;j<=5;j++){
 box(p,green,0,.032,j*.174,1.82-.14*(abs(j)===5),.041,.033);
 box(p,green,j*.156,.032,0,.033,.041,2-.1*(abs(j)===5))}
 cyl(p,green,0,0,2.24,.087,2.36).rotation.x=PI/2;
 cyl(p,"#fbac24",0,0,3.04,.169,1.16).rotation.x=PI/2;
 return p
}


// A woven play mat and a sunny floor for the cat.
function catRoom(){
 const room=sides[0];
 const timber=texture(1024,1024,(c,w,h)=>{
  for(let i=0;i<8;i++){
   const y=i*128;
   fill(c,["#bd6f3a","#cb8349","#d99559","#bb713d"][i%4],0,y,w,128);
   for(let j=0;j<820;j++){
    const x=rand()*w-143,yy=y+rand()*128;
    c.lineWidth=.6+rand()*2.2;c.strokeStyle=j%3?"#ffd39336":"#81391133";
    c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+76,yy+sin(yy*.04)*12,x+152,yy-7,x+246,yy);c.stroke()
   }
   fill(c,"#532716",0,y,w,2);fill(c,"#ffdf95",0,y+2,w,1.5);
   fill(c,"#693714",((i*3+1)*128)%w,y,2,128)
  }
 });
 timber.wrapS=timber.wrapT=T.RepeatWrapping;timber.repeat.set(3.2,3.2);
 const deck=box(room,new T.MeshStandardMaterial({map:timber,roughness:.65}),0,-.055,0,43,.104,43);
 const weave=texture(1536,1536,(c,w,h)=>{
  const g=c.createRadialGradient(660,740,112,768,768,768);
  g.addColorStop(0,"#62a898");g.addColorStop(.84,"#377b75");g.addColorStop(1,"#285961");fill(c,g,0,0,w,h);
  c.translate(768,768);
  for(let [r,wt,col] of [[753,26,"#eec582"],[733,6,"#fff2bb"],[702,3,"#d4d7a4"],[625,5,"#fbd99d"],[610,4,"#ffe7a7"]]){
   c.strokeStyle=col;c.lineWidth=wt;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  for(let j=0;j<44;j++){
   c.rotate(tau/44);c.fillStyle=j%2?"#fbe1a0":"#88bfaa";
   c.beginPath();c.ellipse(0,669,20,13,0,0,tau);c.fill();
   for(let k=0;k<4;k++){
    const a=PI*(k/4+.13);
    c.beginPath();c.ellipse(24*cos(a),666-24*sin(a),6,8,0,0,tau);c.fill()
   }
  }
  c.resetTransform();
  for(let k=0;k<1536;k+=3){fill(c,"#0c182b26",k,0,1.25,h);fill(c,"#fcffcf24",0,k,w,1.45)}
  for(let j=0;j<90000;j++)fill(c,j%2?"#0c202a23":"#ffeecd2c",rand()*w,rand()*h,2.1,3.7)
 });
 const mat=obj(room,new T.CylinderGeometry(1,1,.056,128),new T.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.006,roughness:1}),-1.42,.022,-.34);
 mat.scale.set(5.58,1,6.09);
 const ballGroup=group(room,-3.27,.605,3.54);
 ball(ballGroup,"#b73646",0,0,0,.549,.549,.549);
 for(let j=0;j<18;j++){
  const band=obj(ballGroup,new T.TorusGeometry(.541,.032,5,34),"#f26b64");
  band.rotation.set(j*.42,1.24*sin(j),j*1.72)
 }
 shadow(room,1.74,1.34,-3.20,3.54,.69,.067);
 tube(room,"#f3736b",.034,[[-3.36,.17,3.54],[-3.24,.108,3.97],[-2.98,.089,4.24],[-2.37,.092,4.33],[-2.14,.097,3.99],[-2.46,.097,3.91],[-2.26,.092,4.24],[-1.42,.09,4.52]]);
 const pool=texture(1024,1024,(c,w,h)=>{
  c.translate(w*.42,h*.46);c.rotate(-.43);
  c.filter="blur(18px)";
  for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)fill(c,"#ffedab",j*252,k*350,223,314)
 });
 const sun=obj(room,new T.PlaneGeometry(22,22),new T.MeshBasicMaterial({map:pool,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}),-.6,.062,-.82);
 sun.rotation.x=-PI/2;
 return deck
}
const timberFloor=catRoom();

// Peripheral set dressing keeps the middle of each play area clear.
function kitchenDetails(){
 const steel=new T.MeshStandardMaterial({color:"#8399a2",metalness:.22,roughness:.27});
 const plate=group(sides[1],-3.1,0,2.95);
 shadow(plate,4.46,4.46);
 cyl(plate,"#9eb1a2",0,.092,0,1.58,.15);
 cyl(plate,"#fff8dd",0,.197,0,1.68,.112);
 obj(plate,new T.TorusGeometry(1.59,.096,9,64),"#fff5de",0,.28,0).rotation.x=PI/2;
 obj(plate,new T.TorusGeometry(1.41,.016,8,64),"#3a8b86",0,.269,0).rotation.x=PI/2;
 for(let j=0;j<3;j++){
  const cookie=group(plate,.6*cos(j*2.2),.36+j*.17,.59*sin(j*2.2));
  cookie.rotation.x=j*.08;
  cyl(cookie,"#9c4822",0,.015,0,.718,.18);
  ball(cookie,"#e19041",0,.084,0,.734,.144,.737);
  for(let k=0;k<11;k++){
   let a=k*2.4,r=.19+.36*(k/11);
   const chip=ball(cookie,"#532c20",cos(a)*r,.209-r*.1,sin(a)*r,.07,.057,.091);chip.rotation.y=a
  }
 }
 for(const i of [1,3]){
  const p=sides[i];
  const linen=texture(256,256,(c,w,h)=>{
   fill(c,"#fff6dc",0,0,w,h);
   for(let j=0;j<12;j++){
    fill(c,"#ba3d39a1",j*22,0,11,h);fill(c,"#b73331a1",0,j*22,w,11)
   }
   for(let j=0;j<128;j++){fill(c,"#fff3",j*2,0,1,h);fill(c,"#39131722",0,j*2,w,1)}
  });
  const towel=box(p,new T.MeshStandardMaterial({map:linen,roughness:1}),-4.77,-.575,-6.69,5.55,.12,4.43);
  towel.rotation.y=.42;
  for(let j=0;j<3;j++){
   let x=2.74+j*.62,z=-6.93+sin(j*3.86)*.52;
   const tomato=group(p,x,-.16,z);
   tomato.rotation.x=sin(j*12.3)*.51;
   ball(tomato,new T.MeshStandardMaterial({color:j===1?"#c42213":"#fe3820",roughness:.28}),0,0,0,.53,.52,.53);
   for(let k=0;k<5;k++){const a=tau*k/5;ball(tomato,"#387336",.12*sin(a),.502,.12*cos(a),.068,.038,.193).rotation.y=a}
   shadow(p,1.64,1.34,x,z,.78,-.684)
  }
 }
 const drain=group(sides[2],-3.05,.014,-2.62);
 for(let [r,c,h] of [[1.13,"#3e5a62",.02],[1.08,steel,.037],[.94,"#37404a",.048],[.86,steel,.055]]){
  cyl(drain,c,0,h*.5,0,r,h)
 }
 for(let j=0;j<3;j++)for(let n=0;n<9;n++){
  let a=n*tau/9+.24*j;
  cyl(drain,"#29373c",sin(a)*(.26+j*.216),.061,cos(a)*(.26+j*.216),.065+j*.012,.012)
 }
 for(let j of [-1,1])cyl(drain,"#c1d9e3",j, .047,0,.037,.021);
 const crumbs=sides[2];
 for(let k=0;k<17;k++){
  const x=2.94+sin(k*2.7)*rand()*.84,z=2.66+cos(k*.45)*rand()*.64;
  const g=obj(crumbs,new T.DodecahedronGeometry(.034+rand()*.082,0),k%2?"#b65b24":"#e19845",x,.078,z);
  g.rotation.y=k
 }
 const water=new T.MeshPhysicalMaterial({color:"#bbe4ee",transparent:true,opacity:.43,roughness:.14,clearcoat:1});
 for(const scene of [3,2]){
  for(let k=0;k<15;k++){
   let x=scene===3?-1.35+sin(k*4.29)*1.46:-3.24+sin(k*4.29)*.65,z=scene===3?2.36+cos(k*.74)*.49:-.5+cos(k*.74)*.94;
   const r=.038+pow(rand(),2)*.105;
   shadow(sides[scene],r*3,r*2.6,x+.02,z+.02,.65);
   ball(sides[scene],water,x,.026,z,r,.57*r,r*.83);
   ball(sides[scene],"#fffcf2",x-r*.36,r*.47+.019,z-.19*r,r*.152,r*.09,r*.126)
  }
 }
}
kitchenDetails();

// Glazed sauce dish, scallion rings, sliced tomato and chilli around the board.
function garnish(){
 const p=sides[3];
 const bowl=group(p,-2.75,.04,-4.18);
 shadow(bowl,2.77,2.64,.08,.14,.93);
 const ceramic=new T.MeshStandardMaterial({color:"#fef5dd",roughness:.19});
 const rim=obj(bowl,new T.LatheGeometry([[0,0],[.55,.01],[.73,.11],[.88,.42],[.91,.54],[.84,.56],[.78,.41],[.58,.22],[0,.14]].map(([x,y])=>new T.Vector2(x,y)),64),ceramic);
 for(let [r,h] of [[.806,.48],[.875,.558],[.824,.39]]){
  obj(bowl,new T.TorusGeometry(r,.018,8,64),"#183c78",0,h,0).rotation.x=PI/2
 }
 cyl(bowl,new T.MeshStandardMaterial({color:"#501809",roughness:.14}),0,.37,0,.754,.06);
 for(let n=0;n<11;n++){
  let a=n*2.39,r=.23+.37*rand();
  ball(bowl,"#f8deb4",r*cos(a),.412,r*sin(a),.03,.013,.064).rotation.y=n
 }
 const red=new T.MeshStandardMaterial({color:"#ca190b",roughness:.22});
 for(let j=0;j<2;j++){
  const wedge=group(p,2.58+.93*j,.04,-4.04+.48*j);
  shadow(wedge,2.42,2.23);
  cyl(wedge,red,0,.118,0,.685,.24);
  cyl(wedge,"#ff6742",0,.25,0,.648,.035);
  for(let n=0;n<3;n++){
   const pocket=group(wedge);pocket.rotation.y=n*tau/3;
   ball(pocket,"#de2510",0,.272,.344,.298,.018,.213);
   for(let k=-2;k<=2;k++)ball(pocket,"#ffb24c",k*.094,.293,.386-.021*k*k,.028,.011,.061).rotation.y=k*.29
  }
  ball(wedge,"#ffe1a0",0,.27,0,.135,.022,.107)
 }
 const chilli=group(p,2.39,.16,3.54);
 tube(chilli,red,.141,[[-.55,0,.57],[-.29,.025,.5],[.18,.06,.24],[.51,.03,-.21],[.59,.01,-.44]]);
 tube(chilli,"#395c1c",.06,[[.58,0,-.44],[.71,.06,-.6],[.96,.07,-.76]]);
 ball(chilli,"#56831b",.585,.018,-.441,.143,.126,.112);
 ball(chilli,red,-.64,0,.56,.27,.11,.11);
 for(let j=0;j<12;j++){
  const x=-2.85+.9*sin(j*3.4),z=3.46+.47*cos(j*4);
  const scallion=obj(p,new T.TorusGeometry(.098+rand()*.04,.039,6,16),j%3?"#448924":"#aae076",x,.055,z);
  scallion.rotation.set(1.47+.24*sin(j),.13*cos(j),j);
  shadow(p,.44,.49,x,z,.52)
 }
}
garnish();
// Small particles take different ballistic arcs, then settle on the surface.
const splash=new T.InstancedMesh(bead,new T.MeshStandardMaterial({roughness:.21}),46);
world.add(splash);splash.frustumCulled=false;
const dropPose=new T.Object3D();
const droplets=Array.from({length:46},(_,j)=>{
 splash.setColorAt(j,new T.Color(["#faffff","#ffedbf","#b8eaed","#e9fcff"][j%4]));
 return [rand()*tau,.46+rand()*1.25,rand()*.13,.027+rand()*.043]
});
function spray(x,z,age){
 splash.visible=age>=0&&age<.76;
 if(!splash.visible)return;
 droplets.forEach(([a,r,lag,size],j)=>{
  const u=Math.max(0,age-lag),h=Math.max(0,u*(5.2*r-13*u)),travel=r*(1-Math.exp(-4*u));
  const s=size*(1-T.MathUtils.smoothstep(u,.42,.63))*(age>=lag?1:0);
  dropPose.position.set(x+travel*cos(a)*1.5,.04+h,z+travel*sin(a));
  dropPose.scale.set(s,h>0?s*1.53:s*.5,s);dropPose.rotation.z=cos(a)*u;
  dropPose.updateMatrix();splash.setMatrixAt(j,dropPose.matrix)
 });
 splash.instanceMatrix.needsUpdate=true
}

const actors=[catModel(),bugModel(true),bugModel(false),fishModel()],tools=[shoe(),racket(),shoe(true),knife()];
const contact=shadow(world,5,2.1),cast=shadow(world,3.55,3.84);
const chips=Array.from({length:16},(_,i)=>box(world,["#fff1c4","#ffcb2e","#b7e9ef"][i%3],0,0,0,.065,.09,.19));
world.traverse(o=>{
 if(o.isMesh&&!o.material.transparent){
  o.receiveShadow=true;
  o.castShadow=o!==floor&&o!==top&&o!==timberFloor&&o.geometry!==bead
 }
});
let prev=-1;
function draw(i,t,q,d,alarm,fx,home,attack,ring,move=0,evade=0,hit=false,free=null,defense=null){
 const fish=i===3,fly=i===1,cat=i===0;
 if(prev!==i){
 for(let j=0;j<4;j++)actors[j].root.visible=tools[j].visible=sides[j].visible=j===i;
 board.visible=i%2===1;floor.visible=!cat;floor.position.y=board.visible?-.8:-.106;prev=i}
 const {root,body,bend,h}=actors[i],tool=tools[i];
 const m=move%4;
 let raise=0;
 const z0=cat?2.74:.56,x0=cat?.53:-.35;
 let x=cat?-1.15:x0,y=0,z=cat?-.61:z0,rx=0,ry=cat?-.015:fish?-.19:-.62,rz=0;
 const arc=sin(evade*PI),back=evade>.001,spin=evade>.02?Math.min(1,evade*1.72):0;
 const strain=back?arc:q;
 
 if(home){
 x=cat?-1.15:fish?-.91:-1.25;z=cat?-.61:fly?1.18:.82;
 y=fly?.38+sin(t*4)*.26:0;
 ry+=sin(t*2)*(cat?.022:.07);if(fish)ry=-.38+.09*sin(t*1.7);
 }else if(free){
  const p=free.rival.pose;
  x=p.x;y=p.y;z=p.z;ry=p.yaw;rx=p.roll;rz=p.pitch;
  q+=p.curl;raise=p.lift;
  if(free.recoil){
   const kick=free.recoil;
   y+=kick*(fish?.36:cat?.08:.27);
   rz+=kick*(fish?.28:cat?.06:.52);
   if(fish)rx+=kick*.55
  }
 }else if(!cat){
 x-=q*(fish?1.73:2.05);z+=q*.81;y+=fly?q*.92+.28:0;
 if(back){
 let k=Math.min(1,evade*6)*(1-Math.max(0,(evade-.69)/.31));k=k*k*(3-2*k);
 x=x0+k*[-1.54,1.9,.2,-.55][m];z=z0+k*[.68,-.54,-2.36,2.05][m];
 if(fish){
 y=Math.max(0,4*evade*(1-evade))*[.95,.89,1.81,1.18][m];
 rx=(m===0?1:m===1?-1:0)*tau*spin;
 rz=(m===2?tau*spin:sin(t*22)*.42*arc);
 ry+=(m===3?tau*spin:sin(evade*tau)*.44);
 }else if(fly){
 y=.28+arc*[1.63,1.24,2.26,1.69][m];
 x+=.38*sin(tau*evade)*arc;rx=m===2?tau*spin:arc*.55;ry+=m===1?tau*spin:arc*sin(evade*tau)*1.58;rz=m===3?-tau*spin:arc*(m?-.82:.93)
 }else{
 y=m===2?1.82*arc:0;
 ry+=m===0?arc*-1.94:m===1?spin*tau:sin(evade*PI*3)*1.2;
 if(m===3)x+=1.04*sin(evade*PI*4)*arc;
 if(m===2)rx=tau*spin
 }
 }}
 if(cat){
 if(!home&&back){x-=[.27,.09,.16,.28][m]*arc;z-=[.21,.13,.06,.33][m]*arc;ry+=[-.15,.17,.1,.36][m]*sin(evade*tau);y=m===2?arc*.3:0;rz=m===1?arc*.08:0}
 }
 if(defense){
  const {from,to,early}=defense;
  const jump=sin(early/.30*PI);
  if(!cat){
   const travel=T.MathUtils.smoothstep(evade,0,.83);
   x=from.x+(to.x-from.x)*travel;
   z=from.z+(to.z-from.z)*travel;
   const yaw=from.yaw+(to.yaw-from.yaw)*travel;
   if(fish){
    ry=yaw+(m===3?tau*spin:sin(evade*tau)*.44);
    rx+=.54*jump;rz+=jump*.28;
    if(m===2)rz=-tau*spin;
    y+=jump*.57+.08*abs(sin(t*4))+.92*sin(PI*Math.min(1,evade*1.75));
   }else{
    ry+=yaw;rx+=jump*.6;
    if(fly)y+=.14*sin(t*4)+.76*jump;
    else{x+=sin(t*12)*.17*jump;z+=.4*jump}
    if(back&&m===3)x+=sin(evade*tau*2)*arc*.7
   }
  }else q+=.78*jump;
  if(move>=4&&back){
   if(fish){
    x=from.x;z=from.z;ry=from.yaw;rx=rz=y=0;
    raise=(move===4?-1:1)*T.MathUtils.smoothstep(evade,0,.17)*(1-T.MathUtils.smoothstep(evade,.53,.9))
   }else if(cat){
    x+=(move===4?-.5:.6)*arc;z-=move===4?.76*arc:0;
    y=move===5?.42*arc:0;ry+=.32*sin(evade*tau)
   }else if(fly){
    y=.28+arc*(move===4?2.45:.41);rx=.28*arc;ry=from.yaw+(move===4?-.54:1.41)*sin(evade*tau);
    rz=.61*arc;if(move===5)z+=1.36*arc*sin(evade*tau)
   }else{
    y=move===4?0:.58*arc;ry=from.yaw+(move===4?2.23:-.8)*sin(evade*tau);
    if(move===4)z+=1.14*arc*sin(evade*tau);
    rz=move===5?1.52*arc:0
   }
  }
 }
 const size=fish?(home?1.32:free?1.13:1.36):1;
 const cutting=fish&&hit&&fx>=0;
 if(cutting){y=0;rx=rz=0}
 const squash=hit&&!fish&&fx>=0?Math.max(0,1-fx*3.4):0;
 root.position.set(x,h*size*(1-squash*.57)+y,z);
 body.rotation.set(rx+(fish?.09*sin(t*4):0),ry,rz);
 body.scale.set(1+.15*squash,1-.56*squash+.018*cos(t*5),1+.12*squash).multiplyScalar(size);
 if(fish)actors[i].slice(cutting?fx:-1,size,ry);
 const flex=free?.rival?.pose.bend??((fish?.24+.67*strain:.17+.54*strain)*sin(t*(back?24:5)));
 bend(raise?flex*.16:flex,t,q,move,attack,ring,home,evade,d,raise);
 if(free?.probe){root.updateMatrixWorld(true);return}
 const shift=-.83*size*raise;
 contact.position.set(x+.055+.19*y+shift*cos(ry),cat?.071:.012,z-.03-shift*sin(ry));
 contact.scale.set(cat?1.06:fish?size*(1-.46*abs(raise)):.58,cat?2.37:fish?size:1.04,1);contact.rotation.z=ry;contact.material.opacity=(cutting?.49:.89)/(1+y*1.95);
 const u=home?0:Math.min(1,Math.max(0,d)),a=u*u*(3-2*u);
 let tx=(home?(fish?1.47:fly?1.66:1.83):1.89)*(1-a)+(x0+(fish?.02:0))*a,
 tz=(home?-1.68:-1.72)*(1-a)+(z0+(cat?.54:0))*a;
 if(cat){
  tx=2.46*(1-a)+1.35*a;
  tz=-.36*(1-a)+(attack?2.96:3.26)*a
 }
 let ty=(home?.21:1.18)*(1-a)+.086+.12*sin(t*3)*(1-a)+(fish?.645:0)*a+(fish?.43:fly?1:.59)*a*(hit?1:0);
 tool.position.set(tx+(fish?.26*a:0),ty,tz);
 if(fish){
  // Keep the spine up and the grip pointing down the screen, even during recovery.
  tool.rotation.set(0,0,PI/2-.055);
  if(home){tx=1.85;ty=1.16;tz=-1.05;tool.position.set(tx,ty,tz)}
 }else tool.rotation.set(.04*(1-a),.62*(1-a)+.18*a,.036*cos(t*3));
 if(cat||i===2)tool.rotation.y=1.02*(1-a)+1.19*a;
 if(cat&&fx>=0&&fx<.34)tool.rotation.z+=.08*sin(fx*19);
 if(fly){tool.rotation.x=-.07*(1-a);tool.rotation.y=.42*(1-a)}
 const point=free?.shot?.point;
 if(free){
  // Align the cutting edge, sole or swatter face with the release ray.
  tx=cat?3.9:4.63;ty=1.46;tz=cat?-1.42:-3.1;
  const hover=free.rival.tool;
  if(fish){tx=.06;tz=-.8;ty=2.44}
  if(hover){
   const offset=new V(fish?-.68:0,.02,cat||i===2?-.61:0).applyEuler(tool.rotation);
   tx=hover.x-offset.x;tz=hover.z-offset.z;
   ty=1.79-offset.y
  }
  if(point){
   const offset=new V(fish?-.68:0,fish?.04:.02,cat||i===2?-.61:0).applyEuler(tool.rotation);
   tx+=(point.x-offset.x-tx)*a;tz+=(point.z-offset.z-tz)*a;
   ty+=(point.y-offset.y-ty)*a+.64*sin(a*PI)
  }
  tool.position.set(tx,ty,tz)
 }
 if(defense){
  const {from,to,waiting,style}=defense;
  const wind=sin(PI*waiting)*(1-a);
  const track=T.MathUtils.smoothstep(evade,.41,.98);
  const reachEnd=fish&&move>=4?(move===4?-1.7:1.9)*(1-track):0;
  const targetX=cat?.55:T.MathUtils.lerp(from.x,to.x,track)+reachEnd*cos(from.yaw);
  const targetZ=cat?2.75:T.MathUtils.lerp(from.z,to.z,track)-reachEnd*sin(from.yaw);
  const side=cat?1:T.MathUtils.lerp(from.x>0?-1:1,to.x>0?-1:1,track);
  const offset=new V(fish?-.68:0,.02,cat||i===2?-.61:0).applyEuler(tool.rotation);
  const reach=cat?1.81:style===2?1.22:1.88;
  tx=targetX-offset.x+side*(reach+.24*wind)*(1-a)-reachEnd*cos(from.yaw)*(1-a);
  tz=targetZ-offset.z-(cat?2.69:1.62)*(1-a)+reachEnd*sin(from.yaw)*(1-a);
  ty=.068-offset.y+(1-a)*((cat?.8:1.25)+(style===1?.96:.44)*wind)+(fly&&hit?1.19*a:0);
  // Stay above the moving surface through the last input frame.
  const surface=fish?1.39:fly?1.5:cat?.32:.93;
  ty+=surface*defense.clearance*(.4+.6*a);
  tool.position.set(tx,ty,tz)
 }
 if(cutting&&fx>.055){
  const beat=fx/.148;
  const cut=Math.min(11,Math.floor(beat));
  const next=beat%1;
  const across=[-.96,-.36,.23,.83,-1.7,-1.27,-.82,-.36,.08,.56,.95,1.37,1.66];
  const local=T.MathUtils.lerp(across[cut],across[cut+1],T.MathUtils.smoothstep(next,0,1))*size;
  const lift=sin(PI*next)*Math.max(0,Math.min(1,12-beat));
  const retreat=T.MathUtils.smoothstep(beat,12,14);
  tool.rotation.set(0,0,PI/2-.055);
  const offset=new V(-.68,.04,0).applyEuler(tool.rotation);
  tx=x+local*cos(ry)-offset.x+retreat*2;
  tz=z-local*sin(ry)-offset.z-retreat*1.6;
  ty=.045-offset.y+1.48*lift+retreat*1.86;
  tool.position.set(tx,ty,tz)
 }
 cast.position.set(tx+.17+ty*.2,cat?.071:.016,tz+.28);
 cast.rotation.z=tool.rotation.y;cast.material.opacity=.82/(1+Math.max(0,ty)*1.45);
 chips.forEach((v,j)=>{
 v.visible=fx>=0&&fx<.56&&(!free||free.shot?.hit||j%4===0);
 if(!v.visible)return;
 const f=fx/.56,b=j*2.39;
 v.position.set((point?.x??(defense&&!cat?tx:x0))+cos(b)*(.13+f*2.45),(point?.y??0)+.23+sin(f*PI)*(.78+(j%4)*.43),(point?.z??(defense&&!cat?tz:z0))+sin(b)*f*2.46);
 v.rotation.set(j+f*9,b,f*7);const s=1-f*f;v.scale.set(.067*s,.083*s,.214*s)
 });
 if(fish&&free?.rival&&!cutting) spray(free.rival.landX,free.rival.landZ,free.rival.splash);
 else spray(x,z,fish&&!home?(evade>.63?(evade-.63)*1.26:fx):-1);
 const punch=(!free||cutting)&&fx>=0?Math.max(0,1-fx*4):0;
 const lean=back?arc:0;
 const focus=fish&&defense?.29:0,zoom=defense?(defense.perfectDodge?.88:.38)*lean:0;
 camera.position.set((free?0:.13*sin(t*.9))+lean*.74,12.9+(fish?1.56:0)-zoom,10.21-(fish?2.62:0)+.28*lean-zoom);
 camera.lookAt(x*(focus+.07*lean)+punch*.08*sin(t*96),.01,(home?0:.19)+z*focus+.23*lean+punch*.14*cos(t*85));
 cameraReady=true;renderer.render(world,camera)
}
// Test against the last displayed 3D pose. Tolerance only affects scoring, never the chosen point.
const picker=new T.Raycaster(),ndc=new T.Vector2();
draw.boardPoint=(x,y)=>{
 picker.setFromCamera(ndc.set(x/210-1,1-y/400),camera);
 const ray=picker.ray;
 return ray.at(-ray.origin.y/ray.direction.y,new V())
};
draw.pick=(i,x,y)=>{
 const {body,spine}=actors[i];
 const castAt=(px,py)=>picker.setFromCamera(ndc.set(px/210-1,1-py/400),camera);
 let hit=false,along=0,height=i===0?.073:0;
 if(spine){
  const p=new V(),screen=new V();
  function near(){
   screen.copy(p).project(camera);
   return Math.hypot((screen.x+1)*210-x,(1-screen.y)*400-y)<18
  }
  for(let n=13;n<spine.length&&!hit;n++){
   p.copy(spine[n]).applyMatrix4(body.matrixWorld);
   hit=near();
   const h=p.y-height;p.x+=h*5/9;p.z+=h/3;p.y=height;
   hit=hit||near()
  }
 }else{
  for(let j=-1;j<8&&!hit;j++){
   const angle=j*PI/4,r=j<0?0:i===3?5:6;
   castAt(x+r*cos(angle),y+r*sin(angle));
   const surface=picker.intersectObject(body,true)[0];
   if(surface){
    if(i===3){
     const local=body.worldToLocal(surface.point.clone());
     along=local.x;
     const lift=body.userData.lift;
     if(abs(lift)>.38&&along*Math.sign(lift)>.15)continue
    }
    hit=true;height=Math.max(0,surface.point.y)
   }
  }
 }
 castAt(x,y);
 const ray=picker.ray;
 const point=ray.at((height-ray.origin.y)/ray.direction.y,new V());
 if(!hit&&i%2===1&&(abs(point.x)>6||abs(point.z)>5.3))ray.at((-.8-ray.origin.y)/ray.direction.y,point);
 return {hit,point,x,y,along}
};
draw.quality=quality;
return draw
})();
