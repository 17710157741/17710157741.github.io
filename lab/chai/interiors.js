"use strict";
// The fittings have independent hit boxes but follow the deck under their feet.
const brass=0xd7b375, walnut=0x663e2e, oceanBlue=0x145260;
const linen=matte(0xffe6bf,plasterMap), fabric=matte(0x397780,plasterMap);
const travelArt=matte(0xffffff,tex(canvas(1024,512,(g,w,h)=>{
  const ramp=g.createLinearGradient(0,0,0,512);
  ramp.addColorStop(0,"#30869c");ramp.addColorStop(.58,"#ffe7b0");ramp.addColorStop(.59,"#4cb1b3");ramp.addColorStop(1,"#13566a");
  rect(g,ramp,0,0,w,h);
  g.fillStyle="#ffb355";g.beginPath();g.arc(753,155,94,0,tau);g.fill();
  for(let j=0;j<3;j++){
    g.fillStyle=["#799a9a","#3e7781","#164758"][j];g.beginPath();g.moveTo(0,333);
    for(let i=0;i<=1024;i+=8)g.lineTo(i,263+34*j-84*Math.sin(i*.009+j*.6)-18*noise(i*.04,j));
    g.lineTo(w,332);g.fill();
  }
  for(let i=0;i<320;i++)rect(g,"#fff4",random()*w,333+random()*178,70*random(),2);
  for(const [x,y,s] of [[557,425,1],[831,368,.43],[352,356,.27]]){
    g.save();g.translate(x,y);g.scale(s,s);
    g.fillStyle="#fff6d8";g.beginPath();g.moveTo(0,-173);g.lineTo(-93,-16);g.lineTo(0,-16);g.fill();
    g.fillStyle="#e65e35";g.beginPath();g.moveTo(9,-140);g.lineTo(9,-16);g.lineTo(63,-16);g.fill();
    rect(g,"#0e3347",-100,-9,180,13);g.restore();
  }
  g.fillStyle="#fff8d8";g.font="bold 60px Microsoft YaHei";g.fillText("海 风 之 旅",48,96);
  g.font="26px Arial";g.fillText("E A S T   B A Y    /    0 7",52,141);
  weather(g,w,h,.29);
})));
const sailings=matte(0xffffff,tex(canvas(768,384,(g,w,h)=>{
  rect(g,"#112831",0,0,w,h);rect(g,"#1c5560",0,0,w,76);
  g.font="bold 39px Microsoft YaHei";g.fillStyle="#fff2cc";g.fillText("出发航班    DEPARTURES",33,54);
  for(let i=0;i<5;i++){
    const y=123+56*i;
    rect(g,"#48616a",24,y+12,716,2);
    g.font="32px Microsoft YaHei";g.fillStyle="#f2d89c";
    g.fillText(["08:45","09:20","10:15","11:30","13:10"][i],32,y);
    g.fillStyle="#f5f4e3";g.fillText(["南湾岛","白沙港","北海岸","青屿","东海湾"][i],219,y);
    g.fillText("A0"+(i+1),438,y);
    g.fillStyle=i?"#c5c8ca":"#70e1a3";g.fillText(i?"候船":"登船中",595,y);
  }
})));
const deskSigns=[lettering("售 票   TICKETS","#103942","#fff2c4",5),lettering("接 待   RECEPTION","#392924","#ffdaa2",6)];
const roomSigns=["301","302","201","202"].map(n=>lettering(n,"#392924","#ffcf83",2));
const finial=new T.CylinderGeometry(.16,.29,.26,16);
function shadeFoot(p,w,d){
  box(p,shadowPool,0,.013,0,w*1.52,.008,d*1.7).castShadow=false;
}
function fitOut(hotel){
  let serial=0;
  function item(f,x,z,w,h,d,type="fitting",lift=0){
    const i=serial++,pos=V(x,f*storey+lift+h/2,z);
    const m=addBay(i%28,f*4,9+Math.floor(i/28),type,V(w,h,d),pos,null);
    const b=bricks.at(-1);
    b.fitting=true;b.hp=type==="partition"?2.9:1.04;
    b.anchor=f?key(Math.round(x/bay+4.5),4*f-1,Math.round(-z/bay)):null;
    const root=group(m,0,-h/2,0);
    if(!lift)shadeFoot(root,w,d);
    return root;
  }
  function bench(f,x,z,side=0){
    const p=item(f,x,z,side?.63:2.08,.96,side?2.08:.63);
    p.rotation.y=side*pi/2;
    for(const s of [-1,1]){
      box(p,frameMetal,.83*s,.215,0,.065,.43,.48);
      box(p,frameMetal,.83*s,.65,-.245,.065,.61,.062).rotation.x=-.14;
      box(p,frameMetal,.83*s,.61,0,.069,.056,.55);
    }
    for(let j=0;j<5;j++)box(p,timber,0,.444,j*.114-.22,2.1,.059,.103);
    for(let j=0;j<4;j++)box(p,timber,0,.559+j*.111,-.212-j*.019,2.1,.097,.045);
  }
  function fern(f,x,z){const p=item(f,x,z,.59,1.31,.59);plant(p,0,0,0);
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      cyl(p,0xe8dfce,.251*Math.sin(a),.24,.251*Math.cos(a),.013,.39);
    }
    for(let j=0;j<3;j++)model(p,ball,0xda6432,j*.11-.11,1.1+j*.085,.12,.038,.105,.041).rotation.z=j-.8;
  }
  function sign(f,x,z,mat,w,h,top){
    const p=item(f,x,z,w,h,.115,"fitting",top);
    const signBlock=bricks.at(-1);
    if(z===-1.27) signBlock.parentKey=key(x<0?2:7,1,1);
    else {
      for(const s of [-1,1])cyl(p,frameMetal,w*.37*s,h+(3.36-top-h)/2,0,.016,3.36-top-h);
    }
    box(p,frameMetal,0,h/2,0,w,h,.098);
    box(p,mat,0,h/2,.055,w-.071,h-.066,.024);
  }
  function screen(f,x,z,length){
    const p=item(f,x,z,.15,3.35,length,"partition");
    box(p,hotel?walnut:oceanBlue,0,.4,0,.16,.8,length);
    box(p,limestone,0,.81,0,.23,.071,length);
    for(let i=0;i<13;i++)box(p,timber,0,2.09,(i-6)*length/13,.12,2.51,.067);
  }
  function desk(x,z){
    const p=item(0,x,z,2.38,1.04,.71);
    box(p,hotel?walnut:oceanBlue,0,.52,0,2.32,.93,.62);
    for(let i=0;i<25;i++)box(p,hotel?timber:enamel,(i-12)*.09,.52,.326,.047,.79,.055);
    box(p,brass,0,.099,0,2.35,.067,.66);
    box(p,limestone,0,1.01,0,2.46,.094,.79);
    box(p,deskSigns[+hotel],0,.59,.374,1.27,.244,.035);
    const pc=item(0,x-.49,z,.55,.49,.25,"fitting",1.059);
    bricks.at(-1).parentKey=key(bricks.at(-2).x,bricks.at(-2).y,bricks.at(-2).z);
    box(pc,frameMetal,0,.02,0,.33,.039,.22);
    box(pc,frameMetal,0,.17,0,.054,.31,.043);
    box(pc,0x263336,0,.322,0,.53,.321,.046).rotation.x=-.12;
    box(pc,0x709a9b,0,.32,-.028,.493,.28,.018).rotation.x=-.12;
    for(let j=0;j<4;j++)box(p,j%2?linen:timber,.6,1.079+j*.036,0,.31,.033,.25).rotation.y=.17*j;
    if(hotel){cyl(p,brass,.11,1.09,.15,.082,.062);model(p,ball,brass,.11,1.13,.15,.069,.048,.069);}
  }
  function suite(f,s){
    const x=s*3.84,z=-8.21;
    const p=item(f,x,z,1.66,1.14,2.14);
    box(p,walnut,0,.23,0,1.62,.36,2.07);
    box(p,walnut,0,.61,-1,1.68,1.14,.11);
    box(p,linen,0,.49,0,1.61,.24,2.02);
    box(p,fabric,0,.62,.34,1.65,.132,1.36);
    box(p,brass,0,.698,.82,1.64,.019,.19);
    const backing=item(f,x,-9.41,2.48,3.35,.15,"partition");
    box(backing,timber,0,1.68,0,2.48,3.36,.14);
    for(let i=-4;i<=4;i++)box(backing,walnut,i*.276,1.68,.083,.013,3.36,.024);
    box(backing,brass,0,1.32,.104,2.48,.026,.07);
    box(backing,stripLight,0,1.36,.098,2.46,.014,.046);
    box(backing,walnut,0,2.05,.11,1.42,.84,.062);
    box(backing,travelArt,0,2.05,.15,1.36,.78,.024);
    for(const side of [-1,1]){
      const light=item(f,x+side*1.04,-8.99,.37,1.18,.43);
      box(light,walnut,0,.26,0,.38,.52,.45);
      box(light,limestone,0,.535,0,.405,.039,.47);
      cyl(light,brass,0,.755,0,.027,.41);
      cyl(light,brass,0,.567,0,.137,.031);
      model(light,finial,stripLight,0,1,0,.61,1,.61);
    }
    const curtain=item(f,s*4.99,-7.68,.19,3.35,1.78,"partition");
    for(let k=0;k<12;k++)box(curtain,linen,.049*(k%2),1.68,k*.144-.8,.072,3.35,.176).rotation.y=(k%2?1:-1)*.52;
    for(const t of [-1,1])model(p,ball,linen,t*.4,.704,-.65,.398,.125,.246);
    const wall=item(f,x,-6.32,1.79,3.35,.16,"partition");
    box(wall,limestone,0,1.67,0,1.79,3.34,.16);
    box(wall,timber,0,1.16,.093,1.03,2.32,.062);
    box(wall,roomSigns[(f===2?0:2)+(s===1?1:0)],0,1.66,.135,.38,.187,.041);
    box(wall,bronze,.33,1.07,.15,.17,.036,.088);
    for(const t of [-1,1])box(wall,walnut,t*.54,1.17,.123,.051,2.35,.07);
    box(wall,walnut,0,2.35,.12,1.13,.062,.074);
  }
  if(!hotel){
    desk(-3.53,-3.39);screen(0,-1.69,-3.66,2.8);
    sign(0,-3.61,-4.91,sailings,2.69,1.34,1.42);
    bench(0,3.65,-4.32,-1);bench(0,3.65,-7.07,-1);
    fern(0,1.76,-2.36);fern(0,4.52,-8.59);
    for(const s of [-1,1]){
      bench(1,s*3.43,-8.89);
      sign(1,s*3.48,-9.41,s<0?travelArt:sailings,3.02,1.45,1.17);
      fern(1,s*4.85,-8.25);
      screen(1,s*1.72,-5.64,2.54);
      bench(1,s*3.44,-3.23);
    }
    sign(0,3.6,-1.27,travelArt,1.36,.74,1.41);
    sign(0,-3.71,-1.27,sailings,1.4,.74,1.41);
  }else{
    desk(3.43,-3.28);screen(0,1.76,-4.12,2.55);
    fern(0,4.81,-2.36);fern(0,-4.85,-2.38);
    const sofa=item(0,-4.07,-5.25,.84,1,2.41);
    box(sofa,walnut,0,.207,0,.81,.314,2.4);
    for(let i=-1;i<=1;i++){
      box(sofa,fabric,.02,.44,i*.8,.79,.19,.785);
      box(sofa,fabric,-.32,.703,i*.8,.19,.57,.79).rotation.z=.13;
    }
    for(const s of [-1,1]){
      suite(1,s);suite(2,s);
      const table=item(0,-2.92,-5.26+s*.58,.78,.5,.78);
      cyl(table,bronze,0,.23,0,.056,.46);cyl(table,walnut,0,.038,0,.24,.064);
      cyl(table,limestone,0,.474,0,.39,.066);
      fern(1,s*3.42,-.49);
    }
    sign(0,3.55,-4.46,travelArt,2.56,1.26,1.56);
  }
}

// Quarter-round concrete fascia returns with an inset brass reveal.
const returns=new Map();
function canopyEnd(m,s){
  if(!returns.has(s)){
    const curve=new T.Shape();
    curve.moveTo(-.74,-.74);curve.lineTo(.74,-.74);curve.lineTo(.74,.04);
    curve.absarc(.04,.04,.70,0,pi/2,false);curve.lineTo(-.74,.74);curve.closePath();
    const g=new T.ExtrudeGeometry(curve,{depth:.34,bevelSegments:3,bevelThickness:.012,bevelSize:.013,curveSegments:12});
    g.rotateX(-pi/2);g.translate(0,-.17,0);g.rotateY(s===1?pi/2:pi);
    returns.set(s,g);
  }
  m.clear();
  model(m,returns.get(s),limestone,0,0,0);
  model(m,returns.get(s),bronze,0,-.078,0,1.012,.13,1.012);
}
const harbourTile=matte(0xffffff,tex(canvas(512,512,(g,w,h)=>{
  rect(g,"#42656a",0,0,w,h);
  for(let i=0;i<12;i++)for(let j=0;j<8;j++){
    rect(g,pick(["#256975","#316974","#31707c","#337782"]),i*w/12,j*64,w/12-1.6,62.5);
    rect(g,"#ffffff34",i*w/12,j*64,w/12-2,1.6);
  }
  weather(g,w,h,.32);
})),.32,.1);
harbourTile.bumpMap=harbourTile.map;harbourTile.bumpScale=.009;
const blade=new T.PlaneGeometry(1,1,6,10);
for(let i=0;i<blade.attributes.position.count;i++){
  const a=blade.attributes.position,u=a.getX(i),v=a.getY(i)+.5;
  a.setXYZ(i,u*Math.sin(pi*v)**.73,v,.38*v*v-.13*Math.abs(u)*Math.sin(pi*v));
}
blade.computeVertexNormals();
const greens=[0x306842,0x679336,0x4c883e].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide}));
function tropical(p,x,y,z){
  for(let j=0;j<16;j++){
    const a=2.4*j,h=.59+.51*((j*7)%13)/13;
    const leaf=model(p,blade,greens[j%3],x+.074*Math.sin(a),y+.45,z+.074*Math.cos(a),.18+.04*(j%3),h,h);
    leaf.rotation.set(.16+.48*(j%4)/4,a,.12,"YXZ");
  }
  for(let j=0;j<3;j++){
    const end=V(x+j*.114-.12,y+1.23+j*.103,z+.13);
    girder(p,0x486736,V(x,y+.45,z),end,.013);
    model(p,ball,0xf17c24,...end.toArray(),.036,.123,.032).rotation.z=j-.86;
  }
}
function harbourApron(){
  for(const s of [-1,1]){
    box(harbour,0xe8b84c,s*1.52,.005,9.85,.082,.009,19.5);
    for(let i=0;i<5;i++){
      const x=s*(3.25+3.1*i);
      box(harbour,0xeeeada,x,.005,15,.063,.01,8);
      box(harbour,0xeeeada,x+1.55*s,.005,11,3.1,.01,.063);
    }
    for(let i=0;i<17;i++)box(harbour,iron,s*(i+.5),.007,2.1,.987,.015,.109);
  }
  for(let j=0;j<30;j++)box(harbour,0x7d8079,(j-15)*.29,.009,2.1,.038,.018,.112);
  for(let i=0;i<6;i++)box(harbour,0xf1dfae,0,.008,6+.35*i,2.15,.016,.18);
}
harbourApron();
