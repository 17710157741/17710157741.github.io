"use strict";
const scene=(()=>{
const T=THREE,{PI,sin,cos,sqrt,abs,pow}=Math,tau=2*PI,V=T.Vector3;
const renderer=new T.WebGLRenderer({canvas:document.querySelector("#art"),antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setSize(672,1280,false);
const world=new T.Scene(),camera=new T.PerspectiveCamera(54,420/800,.1,65);
const materials=new Map(), sphere=new T.SphereGeometry(1,28,18), cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,32);
function material(col){if(col.isMaterial)return col;if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.58}));return materials.get(col)}
function obj(p,g,col,x=0,y=0,z=0){
 const m=g?new T.Mesh(g,material(col)):new T.Group();p.add(m);m.position.set(x,y,z);return m
}
const group=(p,x,y,z)=>obj(p,null,null,x,y,z);
function solid(p,g,col,x,y,z,a,b,d){const m=obj(p,g,col,x,y,z);m.scale.set(a,b,d);return m}
const ball=(p,col,...args)=>solid(p,sphere,col,...args),box=(p,col,...args)=>solid(p,cube,col,...args);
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
const top=slab(board,new T.MeshStandardMaterial({map:grain,roughness:.52}),round(12,10.6,.7),.16,.06);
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
const light=new T.DirectionalLight(0xffeed9,2.38);light.position.set(-5,9,4);world.add(light,new T.HemisphereLight(0xfffaff,0xffccb2,1.64));
const rim=new T.DirectionalLight(0xdefaff,1.65);rim.position.set(3,3,-6);world.add(rim);
const sides=[0,1,2,3].map(()=>group(world));
const ivory="#fff2c7",coal="#241b25",coral="#e44223",amber="#ff9a19",green="#0c9776";
function fruit(p,x,z){
 const m=group(p,x,0,z);shadow(m,2.3,1.9);ball(m,"#fdb513",0,.28,0,.73,.32,.73);
 cyl(m,"#fff0ad",0,.5,0,.69,.08);
 for(let j=0;j<9;j++){let a=tau*j/9;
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
const skin=texture(768,320,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);
 for(const [x,a]of [[0,"#092e45"],[.23,"#155574"],[.44,"#448ba0"],[.63,"#a4ced2"],[.78,"#ecf2e7"],[1,"#f8e6d4"]])g.addColorStop(x,a);
 fill(c,g,0,0,w,h);
 for(let i=0;i<11;i++){
 c.beginPath();let x=169+i*54;c.moveTo(x,0);
 for(let y=0;y<148;y+=6)c.lineTo(x+sin(i+y*.067)*10+y*.13,y);
 for(let y=150;y>=0;y-=6)c.lineTo(x+sin(i+y*.067)*10+y*.13+(150-y)*.2,y);
 c.fillStyle="#02193695";c.fill()}
 for(let j=0;j<38;j++)for(let i=0;i<61;i++){
 c.beginPath();c.arc(144+i*11+(j%2)*5,j*9,6.2,-1.05,1.05);
 c.strokeStyle="rgba(255,255,255,"+(.08+rand()*.32)+")";c.lineWidth=1.6;c.stroke();
 c.beginPath();c.arc(145+i*11+(j%2)*5,j*9,6.2,-1.05,1.05);c.strokeStyle="#053c5838";c.lineWidth=1;c.stroke()
 }
});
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
 obj(body,g,new T.MeshStandardMaterial({map:skin,side:T.DoubleSide,roughness:.36,metalness:.1}));
 const tail=group(body,1.27,0,0),fin="#356378";
 function flap(p,points,col,x,y,z){
 let s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));
 const f=slab(p,col,s,.038,.019);f.position.set(x,y,z);return f
 }
 for(const sign of [-1,1]){
 flap(tail,[[0,.07],[.28,.32*sign],[.76,.6*sign],[.69,.36*sign],[.39,0],[.01,-.062*sign]],fin,0,0,0);
 for(let j=0;j<4;j++)tube(tail,"#779a9e",.011,[[.07,.062,0],[.32,.062,-.14*sign],[.46+j*.08,.062,-(.07+j*.145)*sign]])
 }
 flap(body,[[0,0],[.39,.49],[.78,.22],[1,.04]],fin,-.75,.032,-.628);
 flap(body,[[0,0],[.46,-.24],[.31,.08]],fin,-.66,.08,.658);
 flap(body,[[0,0],[.5,-.17],[.4,.08]],fin,.38,0,.52);
 flap(body,[[0,0],[.6,-.24],[.45,-.04]],fin,-.72,.487,0);
 tube(head,"#274759",.022,[[-1.11,.16,-.54],[-.91,.413,-.1],[-1.02,.315,.35],[-1.13,.185,.51]]);
 tube(head,coal,.023,[[-1.735,.022,0],[-1.59,.188,.09],[-1.43,.235,.21]]);
 for(const [r,y,col]of [[.158,.287,"#0a1c30"],[.135,.32,"#e7b648"],[.105,.34,"#041525"]])ball(head,col,-1.304,y,-.132,r,.071,r);
 ball(head,"white",-1.334,.408,-.104,.032,.016,.032);
 function bend(a){
 const arr=g.attributes.position;
 for(let i=0;i<arr.count;i++){
 let f=Math.max(0,(pos[i*3]+.75)/2.04);arr.setZ(i,pos[i*3+2]+a*f*f)}
 arr.needsUpdate=true;g.computeVertexNormals();tail.position.z=a;tail.rotation.y=-a*1.35
 }
 return {root,body,bend,h:.51}
}


function catModel(){
 const root=group(world),body=group(root),head=group(body,-.63,.65,.36),fur="#ef8829",stripe="#af4819";
 ball(body,fur,.17,.1,-.38,1.35,.86,.98);
 for(let i=0;i<4;i++)ball(body,stripe,.18+i*.29,.908-i*i*.032,-.39,.082,.08,.28);
 for(let j of [-1,1]){
 const ear=group(head,j*.63,.67,-.23);ear.rotation.z=-j*.38;
 obj(ear,new T.ConeGeometry(.42,.89,18),fur);
 ball(ear,"#f38873",0,-.08,.135,.23,.33,.15);
 ball(body,ivory,-.61+j*.58,-.38,1.04,.34,.23,.35);
 ball(body,fur,-.61+j*.58,-.29,.69,.32,.28,.46)
 }
 ball(head,fur,0,0,0,1.04,.83,.83);
 for(let j of [-1,1]){
 ball(head,ivory,j*.208,-.201,.689,.36,.25,.19);eye(head,j*.414,.113,.752,.216);
 for(let k=0;k<3;k++)tube(head,ivory,.015,[[j*.34,-.24,.829],[j*.78,-.19-.08*k,.86],[j*1.17,-.09-.16*k,.81]]);
 ball(head,stripe,.21*j,.63,.459,.084,.162,.13)
 }
 ball(head,stripe,0,.606,.54,.088,.215,.12);
 ball(head,"#84382f",0,-.08,.873,.134,.09,.08);
 const pieces=[];
 for(let j=0;j<20;j++)pieces.push(ball(body,j>=16?ivory:j%5<2?stripe:fur,0,0,0,.228,.226,.237));
 function bend(a,t,q,m){
 head.rotation.x=-.58+q*.17;head.rotation.y=.57+.08*cos(t*3)-q*.32;head.rotation.z=-.08+q*.3;
 for(let j=0;j<20;j++){
 const u=j/19,lift=sin(u*PI/2);
 let x=.83+2.18*u,z=-.47+1.12*u+.46*sin(u*PI)+.17*lift*sin(t*4+u*5),y=-.37+.26*(1-u)**3;
 x-=q*lift*(1.71+u*.88);
 z+=q*lift*[-2.15,1,-1.47,-2.36][m];
 y+=q*lift*[.85,.55,1.76,.52][m];
 pieces[j].position.set(x,y,z);
 }}
 return {root,body,bend,h:.63}
}
function bugModel(fly){
 const root=group(world),body=group(root),wings=[],legs=[];
 if(fly){
 ball(body,"#204e5a",0,0,-.42,.58,.52,.79);ball(body,"#172337",0,.04,.16,.66,.57,.67);
 for(const j of [-1,1]){
 const eye=group(body,j*.405,.25,.47);
 ball(eye,"#b41e33",0,0,0,.385,.446,.379);
 ball(eye,coal,j*-.04,.17,.18,.23,.275,.27);
 ball(eye,ivory,-.075,.325,.335,.064,.076,.057);
 const wing=group(body,j*.25,.41,-.24);
 const mat=new T.MeshStandardMaterial({color:"#c8f5ff",transparent:true,opacity:.73,roughness:.21});
 ball(wing,mat,0,0,-.66,.35,.05,.79);
 for(const side of [-1,1])tube(wing,"#69a0ac",.016,[[0,.03,0],[side*.176,.05,-.62],[0,.044,-1.31]]);
 wings.push(wing)
 }
 }else{
 for(let i=0;i<8;i++)ball(body,i%2?"#7f361a":"#672814",0,.05,-.82+i*.19,.45+sin(i/7*PI)*.22,.31,.36);
 for(const j of [-1,1]){
 ball(body,"#b45022",j*.283,.223,-.302,.316,.21,.9).rotation.y=-j*.12;
 tube(body,"#dd8547",.024,[[.25*j,.382,-.88],[.31*j,.44,-.38],[.22*j,.421,.084]]);
 tube(body,coal,.023,[[j*.18,.24,.68],[.38*j,.74,1.18],[1.05*j,.34,1.76]]);
 eye(body,.248*j,.23,.725,.248)}
 ball(body,"#542020",0,.07,.576,.54,.32,.48)
 }
 for(let j of [-1,1])for(let i=0;i<3;i++){
 const l=group(body,j*.36,0,-.49+i*.41);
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
 const handle=group(p,.47,.02,2.19);
 for(let [color,z,r,h] of [["#6e8799",-.87,.16,.43],["#d69a4f",-.7,.192,.112],["#66311d",.09,.185,1.49],["#392621",.84,.208,.11]]){
 cyl(handle,color,0,0,z,r,h).rotation.x=PI/2
 }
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
 tube(p,"#214464",.68,[[0,1.44,.65],[.07,2.36,.63],[.18,4,1.3],[.23,7.88,3.8]]);
 cyl(p,"#3d6890",0,1.44,.65,.769,.44);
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


const actors=[catModel(),bugModel(true),bugModel(false),fishModel()],tools=[shoe(),racket(),shoe(true),knife()];
const contact=shadow(world,5,2.1),cast=shadow(world,3.55,3.84),smallShadow=shadow(world,2.35,.86);
function glow(color){return new T.MeshBasicMaterial({color,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide})}
const mark=obj(world,new T.RingGeometry(1.16,1.255,56),glow("#fffae3"));mark.rotation.x=-PI/2;
const chips=Array.from({length:16},(_,i)=>box(world,["#fff1c4","#ffcb2e","#b7e9ef"][i%3],0,0,0,.065,.09,.19));
let prev=-1;
function draw(i,t,q,d,alarm,fx,home,attack,ring,move=0,evade=0,hit=false){
 const fish=i===3,fly=i===1,cat=i===0;
 if(prev!==i){
 for(let j=0;j<4;j++)actors[j].root.visible=tools[j].visible=sides[j].visible=j===i;
 board.visible=i%2===1;floor.position.y=board.visible?-.8:-.106;prev=i}
 const {root,body,bend,h}=actors[i],tool=tools[i];
 const m=move%4;
 const z0=.56,x0=cat?.98:-.35;
 let x=cat?-1.35:x0,y=0,z=z0,rx=0,ry=cat?-.14:fish?-.19:-.62,rz=0;
 const arc=sin(evade*PI),back=evade>.001,spin=evade>.02?Math.min(1,evade*1.72):0;
 const strain=back?arc:q;
 
 if(home){
 x=cat?-1.15:fish?-1.46:-1.25;z=fly?1.18:.82;
 y=fly?.38+sin(t*4)*.26:0;
 ry+=sin(t*2)*.07;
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
 if(!home&&back){x-=[.4,.17,.43,.42][m]*arc;z+=[.32,-.64,.7,.34][m]*arc;ry+=[.18,-.34,.4,1.15][m]*sin(evade*tau);y=m===2?arc*.84:0;rz=m===1?arc*.23:0}
 smallShadow.visible=true;smallShadow.position.set(x+2.2*(1-q),.018,z+.74);smallShadow.material.opacity=.6*(1-q)
 }else smallShadow.visible=false;
 const squash=hit&&fx>=0?Math.max(0,1-fx*3.4):0;
 root.position.set(x,h*(1-squash*.57)+y,z);
 body.rotation.set(rx+(fish?.09*sin(t*4):0),ry,rz);
 body.scale.set(1+.15*squash,1-.56*squash+.018*cos(t*5),1+.12*squash);
 bend((.17+.54*strain)*sin(t*(back?24:5)),t,q,m);
 contact.position.set(x+.055+.19*y,.012,z-.03);
 contact.scale.set(cat?.81:fish?1:.58,cat?1.41:fish?1:1.04,1);contact.rotation.z=ry;contact.material.opacity=.89/(1+y*1.95);
 const u=home?0:Math.min(1,Math.max(0,d)),a=u*u*(3-2*u);
 let tx=(home?(fish?1.47:fly?1.66:1.83):1.89)*(1-a)+(x0+(fish?.02:0))*a,
 tz=(home?-1.68:-1.72)*(1-a)+(z0+(cat?.54:0))*a;
 const ty=(home?.21:1.18)*(1-a)+.086+.12*sin(t*3)*(1-a)+(fish?.645:0)*a+(fish?.43:fly?1:.59)*a*(hit?1:0);
 tool.position.set(tx+(fish?.26*a:0),ty,tz);
 tool.rotation.set(fish?-.09*(1-a):.04*(1-a),.62*(1-a)+(fish?-.26:.18)*a,fish?.93*a+.18:.036*cos(t*3));
 if(cat||i===2)tool.rotation.y=1.02*(1-a)+.45*a;
 if(fly){tool.rotation.x=-.07*(1-a);tool.rotation.y=.42*(1-a)}
 cast.position.set(tx+.17+ty*.2,.016,tz+.28);
 cast.rotation.z=tool.rotation.y;cast.material.opacity=.82/(1+ty*1.45);
 mark.visible=attack;mark.position.set(x0,.055,z0+(cat?.55:0));mark.material.color.set(ring?"#aaff3c":"#fff7d1");
 mark.scale.setScalar(ring?1+.045*cos(t*28):1);
 chips.forEach((v,j)=>{
 v.visible=fx>=0&&fx<.56;
 if(!v.visible)return;
 const f=fx/.56,b=j*2.39;
 v.position.set(x0+cos(b)*(.43+f*2.45),.23+sin(f*PI)*(.78+(j%4)*.43),z0+sin(b)*f*2.46);
 v.rotation.set(j+f*9,b,f*7);const s=1-f*f;v.scale.set(.067*s,.083*s,.214*s)
 });
 const punch=fx>=0?Math.max(0,1-fx*4):0;
 const lean=back?arc:0;
 camera.position.set(.13*sin(t*.9)+lean*1.44,.05+12.85+.22*lean,10.21+.28*lean);
 camera.lookAt(x*.2*lean+punch*.08*sin(t*96),.01,(home?0:.19)+.23*lean+punch*.14*cos(t*85));
 renderer.render(world,camera)
}
return draw
})();
