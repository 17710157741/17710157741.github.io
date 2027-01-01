"use strict";
// Reuse the sculpted sections between rounds. Each origin is its rigid body's centre.
const patina = matte(0x74bca7, concrete, .67, .22),
  seam = matte(0x38766e, concrete, .77, .16),
  gilt = new T.MeshStandardMaterial({color:0xffbd36, emissive:0x9d4806, metalness:.32, roughness:.38});
patina.bumpMap = concrete;
patina.bumpScale = .018;
let monument, sections;
function sculpt() {
  const root = new T.Group(), parts = [];
  function part(x,y,z,w,h,d) {
    const pivot = group(root,x,y,z);
    parts.push({pivot, size:V(w,h,d), center:V(x,y,z)});
    return group(pivot,-x,-y,-z);
  }
  function oval(p,x,y,z,w,h,d,c=patina) {
    return model(p,ball,c,x,y,z,w,h,d);
  }
  function taper(p,a,b,r,s,c=patina) {
    const v=b.clone().sub(a);
    const m=model(p,new T.CylinderGeometry(s,r,v.length(),20),c,...a.clone().lerp(b,.5).toArray());
    m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());
    return m;
  }
  // Loft the robe over asymmetric rings, twisting the pleats around the knee.
  function drape(p,rows) {
    const pos=[],uv=[],idx=[], n=96;
    rows.forEach(([y,w,d,x,turn],j)=>{
      for(let i=0;i<=n;i++) {
        const a=tau*i/n, t=a+turn;
        const f=1+.065*Math.sin(13*t)+.035*Math.sin(19*t+.8)+.035*Math.sin(7*t);
        pos.push(x+w*f*Math.sin(a),y,d*f*Math.cos(a));
        uv.push(3*i/n,y*.48);
        const k=j*(n+1)+i;
        if(j && i) idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    model(p,g,patina,0,0,0);
    for(const [y,w,d,x] of [rows[0],rows.at(-1)])
      model(p,cylinder,seam,x,y,0,w,.035,d);
  }
  const body=part(0,5.25,0,2,2.5,1.56);
  drape(body,[[4,1,.85,.1,.42],[4.38,.94,.8,.08,.56],[5.3,1.16,.94,0,.9],[6,1.3,.81,0,1.2],[6.38,1.02,.64,0,1.29],[6.55,.47,.45,0,1.3]]);
  for(let i=0;i<5;i++){
    const path=new T.CatmullRomCurve3([V(-1.09,5.44-i*.23,.37),V(-.45,5.53-i*.25,.9),V(.43,5.92-i*.21,.92),V(1,6.37-i*.13,.47),V(.96,6.21-i*.14,-.38)]);
    model(body,new T.TubeGeometry(path,24,.13,9,false),patina,0,0,0);
  }
  const head=part(0,7.4,0,1.26,1.95,1.25);
  cyl(head,patina,0,6.67,0,.41,.69);
  oval(head,0,7.42,-.13,.77,.94,.71,seam);
  oval(head,0,7.32,.22,.59,.79,.55);
  for(const s of [-1,1]){
    oval(head,s*.235,7.41,.719,.135,.037,.04,seam);
    oval(head,s*.24,7.5,.7,.21,.057,.085).rotation.z=-s*.12;
    oval(head,s*.58,7.31,.2,.11,.21,.12);
    for(let i=0;i<4;i++) oval(head,s*(.57+i*.049),7.52-i*.16,.33-i*.127,.14,.42,.18).rotation.z=s*.43;
  }
  taper(head,V(0,7.14,.79),V(0,7.52,.72),.102,.045);
  oval(head,0,6.98,.735,.15,.035,.038,seam);
  cyl(head,seam,0,7.98,0,.805,.32);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    box(head,patina,.8*Math.sin(a),7.98,.8*Math.cos(a),.105,.32,.068).rotation.y=a;
  }
  for(const y of [7.82,8.15]) cyl(head,patina,0,y,0,.86,.084);
  for(let i=-3;i<=3;i++){
    const a=i*.49;
    taper(head,V(.65*Math.sin(a),7.94+.23*Math.cos(a),0),V(1.75*Math.sin(a),7.94+1.52*Math.cos(a),-.19),.14,.009);
  }
  const arm=part(-1.63,7.68,0,.62,3.54,.66);
  taper(arm,V(-1.08,5.85,0),V(-1.5,6.92,0),.68,.46);
  taper(arm,V(-1.48,6.8,0),V(-1.85,9.37,0),.36,.222);
  oval(arm,-1.85,9.36,.05,.31,.39,.32);
  const torch=part(-1.85,10.32,0,.88,1.7,.88);
  const stem=(y,h,r,s,c)=>taper(torch,V(-1.85,y,0),V(-1.85,y+h,0),r,s,c);
  stem(9,.93,.125,.23,seam);
  stem(9.86,.42,.23,.62);
  stem(10.24,.09,.67,.67,seam);
  stem(10.32,.26,.42,.32);
  for(let i=0;i<12;i++) cyl(torch,patina,-1.85+.56*Math.sin(i*pi/6),10.46,.56*Math.cos(i*pi/6),.028,.29);
  stem(10.58,.05,.61,.61);
  oval(torch,-1.85,10.93,0,.36,.48,.34,gilt);
  taper(torch,V(-1.85,11,0),V(-1.57,11.86,0),.32,.008,gilt);
  taper(torch,V(-2,10.9,0),V(-2.27,11.57,0),.22,.005,gilt);
  const book=part(1.35,5.13,.64,1.03,1.99,1);
  taper(book,V(1,6,0),V(1.54,4.46,.31),.48,.57);
  const tablet=group(book,1.29,5.34,1);
  tablet.rotation.set(-.27,-.32,-.33);
  box(tablet,seam,0,0,0,1.05,1.74,.22);
  box(tablet,patina,0,0,.12,.95,1.63,.042);
  for(let i=0;i<4;i++) oval(book,1.24,4.6+i*.09,1.32,.26,.071,.11);
  sections=parts;
  return root;
}
function buildMonument() {
  if(!monument) {
    monument=sculpt();
    statueScale = 46.05 / new T.Box3().setFromObject(monument,true).max.y;
    monument.scale.setScalar(statueScale);
  }
  for(const {pivot,center} of sections) {
    monument.add(pivot);
    pivot.position.copy(center);
    pivot.rotation.set(0,0,0);
    pivot.scale.setScalar(1);
  }
  monument.position.set(0,0,baseZ);
  for(let y=0;y<8;y++)
    for(let x=0;x<24;x++) addPanel(x,y);
}
function topple() {
  for(const {pivot,center,size} of sections) {
    pivot.scale.setScalar(statueScale);
    rigid(pivot,center.clone().multiplyScalar(statueScale).add(monument.position),size.clone().multiplyScalar(statueScale),
      V(-center.y*1.04,-.4,center.y*.45),V(.26,.12,.53),false);
  }
  dust(V(0,1,baseZ),12);
}

// One world unit is a metre. Keep the 1.62 m eye height and hammer reach unchanged.

let statueScale;
const baseZ = -5.5;
const originalRepeat = groundMap.repeat.clone();
const siteScenery = scene.children.filter(o => o.isInstancedMesh);
const perimeter = group(scene);
for (let side=0;side<4;side++) {
  const edge = group(perimeter,0,0,baseZ);
  edge.rotation.y = side*pi/2;
  for(let i=-3;i<=3;i++) {
    const x=i*6;
    box(edge,iron,x,.08,21,.58,.16,.58);
    model(edge,new T.CylinderGeometry(.07,.24,.74,12),0xef6226,x,.53,21);
    cyl(edge,0xffffff,x,.56,21,.16,.13);
  }
  box(edge,hazard,0,.012,20,42,.02,.28);
}
function setSiteScale(giant) {
  perimeter.visible = giant;
  for(const m of siteScenery) m.position.z = giant ? -50 : 0;
  for(const {s} of exhaust) s.visible = !giant;
  scene.fog.density = giant ? .004 : .0245;
  floor.scale.setScalar(giant ? 5 : 1);
  groundMap.repeat.copy(originalRepeat).multiplyScalar(floor.scale.x);
  eye.far = giant ? 500 : 152;
  eye.updateProjectionMatrix();
  sky.scale.setScalar(giant ? 3 : 1);
  sun.position.set(-14,9,8.6).multiplyScalar(giant ? 9 : 1);
  Object.assign(sun.shadow.camera,giant ?
    {left:-48,right:48,top:98,bottom:-30,far:300} :
    {left:-14,right:14,top:15,bottom:-13,far:48});
  sun.shadow.camera.updateProjectionMatrix();
}

// The lower robe is a hollow shell. Separate panels share the same fold profile
// as the torso and split vertically as their support is knocked away.
const panels = [];
function robePanel(x,y) {
  const id=y*24+x;
  if (panels[id]) return panels[id];
  const positions=[],uv=[],indices=[];
  for(let j=0;j<=4;j++) {
    const t=(y+j/4)/8;
    for(let i=0;i<=4;i++) {
      const a=tau*(4*x+i)/96, u=a+.42*t*t;
      const f=1+.065*Math.sin(13*u)+.035*Math.sin(19*u+.8)+.035*Math.sin(7*u);
      positions.push(statueScale*(.1*t+(1.72-.72*t)*f*Math.sin(a)),
        statueScale*4*t,baseZ+statueScale*(1.39-.54*t)*f*Math.cos(a));
      uv.push(i/4,j/4);
      const k=j*5+i;
      if(j && i) indices.push(k-6,k-5,k,k-6,k,k-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox.clone(),p=bounds.getCenter(V());
  geometry.translate(-p.x,-p.y,-p.z);
  return panels[id]={geometry,p,bounds};
}
const copperSkin=patina.clone();
copperSkin.side=T.DoubleSide;
function addPanel(x,y) {
  const {geometry,p,bounds}=robePanel(x,y), size=bounds.getSize(V());
  const mesh=model(scene,geometry,copperSkin,...p.toArray());
  const col=world.createCollider(R.ColliderDesc.cuboid(...size.multiplyScalar(.47).toArray())
    .setTranslation(...p.toArray()).setFriction(.68));
  const b={x,y,z:0,p,mesh,col,kind:"copper",hp:stage[3],box:bounds};
  grid.set(key(x,y,0),b);
  bricks.push(b);
}
