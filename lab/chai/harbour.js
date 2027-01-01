"use strict";
// Harbour buildings use metre-scale bays. Each slab, pier and glazing panel
// owns its trim so the finishes go with the structure during demolition.
const bay=1.48, storey=3.72, deck=.36, riser=(storey-deck)/3;
const harbour=group(scene), frameMetal=0x263e48, bronze=0xcf9850;
const plasterMap=tex(canvas(512,512,(g,w,h)=>{
  rect(g,"#ede9db",0,0,w,h);
  weather(g,w,h,.28);
  for(let i=0;i<6500;i++) rect(g,"#62564324",random()*w,random()*h,random()*2,1.3);
  for(let x of [44,468]) for(let y of [55,457]){
    g.fillStyle="#a49e90";g.beginPath();g.arc(x,y,4,0,tau);g.fill();
    rect(g,"#fff9",x-3,y+3,6,1);
  }
  rect(g,"#52493f55",0,0,w,2);
  rect(g,"#52493f44",0,0,2,h);
}));
const limestone=matte(0xfffaf0,plasterMap), enamel=matte(0x418c97,plasterMap,.33,.13),
  terracotta=matte(0xbb573e,plasterMap,.73), timber=matte(0xffffff,tex(canvas(512,512,(g,w,h)=>{
    rect(g,"#ab7146",0,0,w,h);
    for(let i=0;i<3300;i++) rect(g,pick(["#fcd59a24","#3d130e29"]),random()*w,random()*h,random()*128,random()*3);
    for(let y=0;y<512;y+=64) rect(g,"#482719",0,y,w,4);
  })));
limestone.bumpMap=plasterMap;limestone.bumpScale=.009;
const reflection=skyMap.clone();
reflection.mapping=T.EquirectangularReflectionMapping;
const glazing=new T.MeshPhongMaterial({color:0x80b6c8,transparent:true,opacity:.38,
  depthWrite:false,envMap:reflection,reflectivity:.59,combine:T.MixOperation,shininess:85});
const stripLight=new T.MeshBasicMaterial({color:0xfff1c6});
const stonePaving=matte(0xe4e4df,tex(canvas(512,512,(g,w,h)=>{
  rect(g,"#b2b1ad",0,0,w,h);weather(g,w,h,.46);
  for(let i=0;i<10000;i++) rect(g,"#35271a20",random()*w,random()*h,1.6,1.6);
  for(let i=0;i<512;i+=128){
    rect(g,"#564d454d",i,0,2,h);rect(g,"#514a414d",0,i,w,2);
    rect(g,"#fff4",0,i+2,w,1);
  }
}),12,12));
const plaza=box(harbour,stonePaving,0,-.11,0,42,.22,42);
const sea=box(harbour,0x437b91,0,-1.7,-28,200,.4,165);
for(let x=-20;x<=20;x+=2.5) {
  cyl(harbour,frameMetal,x,.52,-20,.045,1.04);
  box(harbour,glazing,x+1.25,.5,-20,2.48,.93,.025);
}
box(harbour,frameMetal,0,1.04,-20,43,.07,.07);
const bridge=group(harbour,16,0,-40);
bridge.rotation.y=-.23;
box(bridge,0x707d82,0,4,0,115,1.1,5);
for(const x of [-32,0,32]){
  box(bridge,0xb4bdbe,x,1,0,1.6,6,3);
  for(const s of [-1,1]){
    girder(bridge,0xe7ece8,V(x,23,0),V(x,3,s*2.7),.76,.9);
    for(let i=1;i<=9;i++) girder(bridge,0xe9ebde,V(x,23-i*.62,0),V(x+s*i*1.72,4.5,0),.067);
  }
}
const skyline=matte(0xffffff,tex(canvas(192,768,(g,w,h)=>{
  rect(g,"#667783",0,0,w,h);
  for(let j=0;j<28;j++)for(let i=0;i<6;i++)
    rect(g,pick(["#546a76","#bed0d6","#3b4f60","#8399a2","#a4b8c2"]),i*32+4,j*27+4,25,19);
})));
for(let i=0;i<32;i++){
  const h=4+random()**2*26,x=i*4-64,z=-62-random()*17;
  box(harbour,pick([0x8297a4,0xb6b8af,0x677a86]),x,h/2,z,3.8,h,6);
  box(harbour,skyline,x,h/2,z+3.03,2.85,h-.6,.08);
}
const shadowPool=new T.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false,
  map:tex(canvas(128,128,g=>{
    const radial=g.createRadialGradient(64,64,3,64,64,64);
    radial.addColorStop(0,"#17120eff");radial.addColorStop(1,"#17120e00");
    g.fillStyle=radial;g.fillRect(0,0,128,128);
  }))});
const signs=[lettering("东 岸  ·  客 运 站","#204754","#fff4d1",5),lettering("海 岬  ·  酒 店","#593421","#ffe1a3",5)];
const planterShape=new T.CylinderGeometry(.31,.22,.46,18);
function plant(p,x,y,z) {
  model(p,planterShape,limestone,x,y+.23,z);
  cyl(p,0x382a1b,x,y+.46,z,.286,.025);
  tropical(p,x,y,z);
}
function harbourMode(active) {
  harbour.visible=active;
  floor.visible=!active;
  for(const m of siteScenery)m.visible=!active;
  if(!active)return;
  for(const {s} of exhaust)s.visible=false;
  scene.fog.density=.011;
  scene.fog.color.setHex(0xc9dce6);
  sun.position.set(-11,16,9);
  sun.shadow.camera.top=20;
  sun.shadow.camera.updateProjectionMatrix();
}
function bayPoint(x,z,y=0){return V((x-4.5)*bay,y,-z*bay)}
function addBay(x,y,z,kind,size,p,mat,round=false){
  const mesh=group(scene,...p.toArray());
  if(round)cyl(mesh,mat,0,0,0,size.x/2,size.y);
  else if(mat) box(mesh,mat,0,0,0,...size.toArray());
  const col=world.createCollider(R.ColliderDesc.cuboid(...size.clone().multiplyScalar(.49).toArray())
    .setTranslation(...p.toArray()).setFriction(.68));
  const b={x,y,z,kind,round,mesh,p,col,size,box:new T.Box3().setFromCenterAndSize(p,size),
    hp:stage[3]*({window:.21,pier:1.55,roof:1.18,stair:.8}[kind]||1)};
  bricks.push(b);grid.set(key(x,y,z),b);
  return mesh;
}
function buildHarbour(hotel) {
  const accent=hotel?terracotta:harbourTile;
  for(let f=0;f<stage[2];f++){
    const bottom=f*storey, top=bottom+storey;
    const inset=hotel?Math.min(f,1):0, front=hotel?f:0;
    const stairX=f===0?4:5;
    for(let x=inset;x<=9-inset;x++)for(let z=front;z<=7;z++){
      const stair=f<stage[2]-1 && x===stairX && z>=2 && z<=5;
      if(stair){
        const j=f?5-z:z-2, step=storey/16;
        const m=addBay(x,4*f+j,z,"stair",V(bay,storey/4,bay),bayPoint(x,z,bottom+(j+.5)*storey/4));
        if(f)m.rotation.y=pi;
        for(let i=0;i<4;i++){
          const h=(i-1)*step, d=(1.5-i)*bay/4;
          box(m,timber,0,h-step/2,d,bay,.23,bay/4);
          box(m,bronze,0,h-.02,d+bay/8,bay,.038,.03);
        }
        for(const s of [-1,1]){
          girder(m,frameMetal,V(.68*s,-.52,.74),V(.68*s,.41,-.74),.082,.17);
          girder(m,bronze,V(.68*s,.5,.74),V(.68*s,1.43,-.74),.055);
          cyl(m,frameMetal,.68*s,.47,0,.026,1);
        }
        continue;
      }
      const slab=addBay(x,4*f+3,z,"roof",V(bay,deck,bay),bayPoint(x,z,top-deck/2),limestone);
      box(slab,timber,0,-.19,0,bay,.03,bay);
      if(x%3===1)box(slab,stripLight,0,-.212,0,.073,.018,1.34);
      const edge=x===inset || x===9-inset;
      if(z===front||z===7)box(slab,hotel?bronze:enamel,0,-.066,z===front?.746:-.746,bay,.065,.028);
      if(edge)box(slab,hotel?bronze:enamel,x===inset?-.746:.746,-.066,0,.028,.065,bay);
      if(f<stage[2]-1 && (z===front||edge)){
        const rail=group(slab,0,deck/2,0);
        if(z!==front)rail.rotation.y=x===inset?-pi/2:pi/2;
        box(rail,glazing,0,.49,.66,bay,.95,.027);
        box(rail,frameMetal,0,1,.66,bay,.052,.054);
        box(rail,frameMetal,-.71,.5,.66,.04,1,.04);
      }
      if(f<stage[2]-1 && z===4 && (x===1||x===8))plant(slab,0,deck/2,0);
      if(!f && x===5 && !z)box(slab,signs[+hotel],-.74,.01,.99,3.25,.57,.11);
      if(z===front){
        box(slab,limestone,0,.052,.825,bay,.315,.19);
        box(slab,bronze,0,-.116,.84,bay,.036,.2);
        if(hotel && f<2 && (x===inset+1||x===8-inset)){
          box(slab,terracotta,0,.39,.31,1.42,.43,.58);
          for(let j=0;j<6;j++)
            model(slab,ball,j%2?0x698340:0x345634,j*.21-.55,.66,.33,.23,.22+random()*.22,.24);
        }
      }
      if(hotel && z===front+1 && (x===inset+1 || x===8-inset)){
        for(let l=-3;l<=3;l++){
          box(slab,timber,l*.192,-1.69,.39,.094,3.04,.34).rotation.y=.38;
        }
      }
      if(!hotel && z===front && edge)canopyEnd(slab,x===inset?-1:1);
      const pier=(z===front||z===7||z===4) && (edge||x===3||x===6);
      const facade=z===front+1 || z===7;
      const side=(hotel?edge:(x===1||x===8))&&z>front+1 && z<7;
      const door=facade && z!==7 && (x===4 || x===5);
      const core=(!f && z===5 && (x===2||x===7) && !hotel);
      if(!pier && !core && (!side && (!facade||(!hotel&&edge)||door)))continue;
      const solid=core||(!side && (x===2||x===7||z===7&&x===5));
      for(let j=0;j<3;j++){
        const kind=pier?"pier":solid?"wall":"window";
        const width=pier?.55:side?.14:bay, depth=pier?.55:side?bay:solid?.29:.12;
        const m=addBay(x,4*f+j,z,kind,V(width,riser,depth),bayPoint(x,z,bottom+(j+.5)*riser),
          pier?accent:solid?limestone:glazing,pier&&!hotel);
        if(pier){
          if(!j)box(m,shadowPool,0,-riser/2+.009,0,2.1,.005,2.1).castShadow=false;
          if(!j||j===2){
            const h=j?.455:-.32;
            if(hotel)box(m,bronze,0,h,0,.566,.074,.566);
            else cyl(m,bronze,0,h,0,.282,.076);
          }
          if(!j && !f && z===front && edge)plant(m,x===inset?.85:-.85,-riser/2,.32);
        } else if(solid){
          if(!j){
            box(m,accent,0,-.31,0,width+.014,.49,depth+.025);
            box(m,bronze,0,-.064,0,width+.023,.03,depth+.036);
            box(m,frameMetal,0,-.526,0,width+.02,.064,depth+.034);
          }
        } else {

          const frame=group(m);
          if(side)frame.rotation.y=pi/2;
          if(side && (z===front+2||z===6)){
            const end=z===6?-1:1;
            box(m,glazing,0,0,end*1.11,.12,riser,.74);
            if(j!==1)box(m,frameMetal,0,j===2?-.51:-.49,end*1.11,.16,.086,.74);
          }
          for(const s of [-1,1])box(frame,frameMetal,.719*s,0,0,.048,riser,.156);
          if(j!==1)box(frame,frameMetal,0,j===2?-.51:-.49,0,bay,.086,.16);
          if(!j && !side && z===7 && x!==4 && x!==5){
            box(m,timber,0,-.09,.61,1.4,.11,.5);
            for(const s of [-1,1])box(m,frameMetal,s*.55,-.34,.61,.07,.45,.37);
          }
        }
      }
    }
  }
}
function walkHarbour(x,z,dt) {
  const feet=player.y-1.62;
  let groundY=0;
  for(const b of grid.values()){
    const dx=Math.abs(x-b.p.x), dz=z-b.p.z;
    if(b.kind==="stair" || b.kind==="roof"){
      if(dx>bay/2 || Math.abs(dz)>bay/2)continue;
      const y=b.kind==="roof"?b.box.max.y:b.box.min.y+storey*.25*(.5+(b.y>=4?dz:-dz)/bay);
      if(y<=feet+.37)groundY=Math.max(groundY,y);
    }else if(b.holes && b.cells.filter(c=>c.piece.parent===b.mesh).length<(b.legacy?12:43))continue;
    else if(b.box.min.y<feet+1.78 && b.box.max.y>feet+.2 &&
      dx<b.size.x/2+.19 && Math.abs(dz)<b.size.z/2+.19)return false;
  }
  if(dt)player.y=1.62+Math.max(groundY,feet-8*dt);
  return true;
}

// Glazing carries no floor loads. A broken stair flight loses the steps above it.
function harbourSupports(held){
  for(let f=0;f<stage[2];f++){
    const y=f*4;
    for(let j=0;j<3;j++)for(const [k,b] of grid){
      if(b.y!==y+j||b.kind==="stair")continue;
      if(b.fitting){if(!b.parentKey && (b.anchor===null||held.has(b.anchor)))held.add(k);continue;}
      if(!b.y || held.has(k-512))held.add(k);
    }
    for(const [k,b] of grid)if(b.parentKey && held.has(b.parentKey))held.add(k);
    const slab=[];
    for(const [k,b] of grid)if(b.y===y+3 && b.kind==="roof"){
      slab.push(k);
      if(held.has(k-512)&&grid.get(k-512).kind!=="window")held.add(k);
    }
    for(let i=0;i<3;i++){
      const span=slab.filter(k=>[1,-1,32,-32].some(d=>held.has(k+d)));
      for(const k of span)held.add(k);
    }
    if(f<stage[2]-1){
      const x=4+f;
      if(f && !held.has(key(x,y-1,f?5:2)))continue;
      for(let j=0;j<4;j++){
        const k=key(x,y+j,f?5-j:2+j);
        if(!grid.has(k))break;
        held.add(k);
      }
    }
  }
}
function addCracks(b){
  const layer=new T.Mesh(b.kind==="copper"?b.mesh.geometry:b.round?cylinder:b.size?unit:crackBox,crackMat);
  if(b.size)layer.scale.copy(b.size).multiplyScalar(1.004);
  if(b.round){layer.scale.x*=.5;layer.scale.z*=.5;}
  if(b.kind!=="copper")layer.rotation.z=random()>.5?pi:0;
  b.mesh.add(layer);
}


function breakHarbourEdges(){
  for(const b of grid.values()){
    if(b.fitting||b.kind==="window"||b.kind==="stair")continue;
    for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      const k=key(b.x+dx,b.y+dy,b.z+dz);
      if(!removed.has(k)||b.edges?.has(k))continue;
      if(!b.edges)b.edges=new Set();
      b.edges.add(k);
      const old=bricks.find(o=>key(o.x,o.y,o.z)===k);
      if(!old||old.kind==="window"||old.kind==="stair"||old.box.distanceToPoint(b.p)>Math.max(...b.size.toArray())*.54)continue;
      const v=b.size;
      for(let j=0;j<9;j++){
        const s=.049+random()*.109,t=(j-4)*.109;
        const m=model(b.mesh,pick(rocks),pick([cement,roofMat,limestone]),
          dx?v.x*.49*dx:t*v.x,dy?v.y*.49*dy:(dx?t:.32)*v.y,
          dz?-v.z*.49*dz:(dy?.32:random()-.5)*v.z,s,s*.86,s*1.12);
        m.rotation.set(random(),random(),random());
      }
      if(b.kind==="pier" && dy)for(const side of [-1,1])
        cyl(b.mesh,iron,side*.12,dy*.63,.08,.019,.43).rotation.z=side*.16;
    }
  }
}
// Batch the distant bridge and skyline once, independently of building damage.
harbour.updateMatrixWorld(true);
const distantBatches=new Map();
harbour.traverse(m=>{
  if(!m.isMesh)return;
  const id=m.material.id+"-"+m.geometry.id;
  if(!distantBatches.has(id))distantBatches.set(id,[]);
  distantBatches.get(id).push(m);
});
for(const list of distantBatches.values()){
  if(list.length<2)continue;
  const instances=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((m,i)=>{instances.setMatrixAt(i,m.matrixWorld);m.removeFromParent()});
  harbour.add(instances);
}
distantBatches.clear();
