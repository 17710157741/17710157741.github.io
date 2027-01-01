"use strict";
// Reusable Voronoi pieces. Build the closed shell only on a panel's first hit.
const mineral=matte(0x958a79,concrete), fractureSets=new Map();
function cutSet(base,legacy=false){
  const cols=legacy?6:12,rows=legacy?5:9;
  const id=Number(base)+2*Number(legacy);
  if(fractureSets.has(id))return fractureSets.get(id);
  const pts=[],cells=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const n=i+cols*j;
    pts.push([(i+.5+.33*Math.sin(n*61.41))*bay/cols-bay/2,
      (j+.5+.32*Math.cos(n*16.43))*riser/rows-riser/2]);
  }
  for(const [x,y] of pts){
    let poly=[[-bay/2,-riser/2],[bay/2,-riser/2],[bay/2,riser/2],[-bay/2,riser/2]];
    for(const [u,v] of pts){
      if(u===x&&v===y)continue;
      const d=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y);
      const next=[];
      poly.forEach((a,i)=>{
        const b=poly[(i+1)%poly.length],da=d(a),db=d(b);
        if(da<=0)next.push(a);
        if((da<=0)!==(db<=0))next.push(a.map((q,k)=>q+(b[k]-q)*da/(da-db)));
      });
      poly=next;
    }
    const shape=new T.Shape(poly.map(([u,v])=>new T.Vector2(u-x,v-y)));
    const geo=new T.ExtrudeGeometry(shape,{depth:.29,bevelEnabled:false});
    geo.translate(0,0,-.145);
    const uv=geo.attributes.uv,a=geo.attributes.position;
    const color=[];
    for(let i=0;i<uv.count;i++){
      const side=Math.abs(geo.attributes.normal.getZ(i))<.5;
      if(side){
        uv.setXY(i,(a.getX(i)+a.getY(i))*2,a.getZ(i)*3);
        color.push(.36,.34,.31);
      }else{
        uv.setXY(i,(a.getX(i)+x)/bay+.5,(a.getY(i)+y)/riser+.5);
        color.push(1,1,1);
      }
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(color,3));
    geo.computeBoundingBox();
    cells.push({geo,x,y,poly,lower:base && y<-.093});
  }
  // Match shared edges rather than neighbours that only touch at a corner.
  const edges=new Map();
  cells.forEach((c,i)=>{
    c.links=[];
    c.border=c.poly.some(([x,y])=>Math.abs(x)>bay/2-.0001||Math.abs(y)>riser/2-.0001);
    const keys=c.poly.map(q=>q.map(v=>v.toFixed(5)).join(","));
    keys.forEach((k,j)=>{
      const edge=[k,keys[(j+1)%keys.length]].sort().join("/");
      if(edges.has(edge)){
        const other=edges.get(edge);c.links.push(other);cells[other].links.push(i);
      }else edges.set(edge,i);
    });
  });
  fractureSets.set(id,cells);
  return cells;
}
function chipWall(b,point,amount,mask){
  if(!b.cells){
    b.mesh.clear();
    b.col.setEnabled(false);
    // Numeric masks belong to the old 30-piece layout.
    b.legacy=typeof mask==="number";
    b.cells=cutSet(b.y%4===0,b.legacy).map(c=>{
      const piece=group(b.mesh,c.x,c.y,0);
      model(piece,c.geo,c.lower?(stage[4]===7?terracotta:enamel):limestone,0,0,0);
      const collider=world.createCollider(R.ColliderDesc.cuboid(b.legacy?.105:.052,b.legacy?.092:.051,.135)
        .setTranslation(b.p.x+c.x,b.p.y+c.y,b.p.z));
      return {...c,piece,collider};
    });
    b.holes=b.legacy?0:"0".repeat(b.cells.length);
  }
  const pos=point.clone().sub(b.p);
  const removedAt=i=>b.legacy?(b.holes&(1<<i)):b.holes[i]==="1";
  const ranks=b.cells.map((c,i)=>({i,d:Math.hypot(c.x-pos.x,c.y-pos.y)}))
    .filter(({i})=>!removedAt(i)).sort((a,b)=>a.d-b.d);
  const count=b.legacy?Math.min(14,Math.max(3,Math.round(amount*4.8))):
    Math.min(46,Math.max(4,Math.round(amount*15)));
  const take=mask===undefined?ranks.slice(0,count):
    ranks.filter(({i})=>b.legacy?(mask&(1<<i)):mask[i]==="1");
  if(mask===undefined){
    const removed=new Set(take.map(t=>t.i)),connected=new Set();
    ranks.forEach(({i})=>{if(!removed.has(i)&&b.cells[i].border)connected.add(i)});
    for(const i of connected)for(const j of b.cells[i].links)
      if(!removed.has(j)&&!removedAt(j))connected.add(j);
    for(const t of ranks)if(!removed.has(t.i)&&!connected.has(t.i))take.push(t);
  }
  let flying=0;
  for(const {i} of take){
    const c=b.cells[i];
    if(b.legacy)b.holes|=1<<i;
    else b.holes=b.holes.slice(0,i)+"1"+b.holes.slice(i+1);
    b.mesh.remove(c.piece);
    world.removeCollider(c.collider,true);c.collider=null;
    if(mask===undefined){
      const p=V(c.x,c.y,0).add(b.p);
      const normal=Math.sign(pos.z)||1;
      p.z+=.17*normal;
      const velocity=rndVec(2.4).add(V((c.x-pos.x)*2,.66+(c.y-pos.y)*2,normal*(1.2+random()*2)));
      if(flying++<7){
        rigid(c.piece,p,b.legacy?V(.18,.15,.19):V(.104,.094,.24),velocity,rndVec(9),false);
      }else if(particles.length<150){
        const mesh=model(scene,c.geo,mineral,...p.toArray(),.91,.91,.38+random()*.55);
        mesh.castShadow=false;
        particles.push({mesh,v:velocity,age:0,life:1.75+random(),floor:Math.floor(b.y/4)*storey+.052});
      }
    }
  }
  // Aggregate and broken reinforcing bars follow the surviving edge.
  for(const c of b.cells){
    if(c.piece.parent!==b.mesh||c.chipped)continue;
    if(!take.some(({i})=>Math.hypot(c.x-b.cells[i].x,c.y-b.cells[i].y)<(b.legacy?.33:.17)))continue;
    c.chipped=true;
    const split=model(c.piece,unit,crackMat,0,0,0,.084,.079,.292);
    split.rotation.z=c.x*12;
    for(const [u,v] of c.poly){
      if(random()<.47)continue;
      const m=model(c.piece,chip,mineral,u-c.x,v-c.y,0,.024,.021,.142);
      m.rotation.z=random()*pi;
    }
    if(Math.abs(c.x)<.12 && Math.abs(c.y)>.16){
      const offset=-Math.sign(c.y)*.105;
      cyl(c.piece,iron,0,offset,0,.009,.29).rotation.z=.085;
    }
  }
}
function throughHole(b,point){
  if(!b.holes)return false;
  const x=point.x-b.p.x,y=point.y-b.p.y;
  let min=Infinity,idx=0;
  b.cells.forEach((c,i)=>{
    const d=(c.x-x)**2+(c.y-y)**2;
    if(d<min){min=d;idx=i;}
  });
  return b.legacy?!!(b.holes&(1<<idx)):b.holes[idx]==="1";
}
