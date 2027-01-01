"use strict";
const renderer = new T.WebGLRenderer({
  canvas: $("world"),
  antialias: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.autoClear = false;
const scene = new T.Scene(),
  eye = new T.PerspectiveCamera(63, 1, 0.045, 152),
  handView = new T.PerspectiveCamera(55, 1, 0.01, 8),
  handScene = new T.Scene();
scene.background = new T.Color("#dedecf");
scene.fog = new T.FogExp2("#f6e5c9", 0.0245);
const colors = new Map(),
  unit = new T.BoxGeometry(),
  cylinder = new T.CylinderGeometry(1, 1, 1, 16),
  ball = new T.SphereGeometry(1, 12, 10);
function matte(color, map, roughness = 0.91, metalness = 0) {
  if (color.isMaterial) return color;
  if (map) return new T.MeshStandardMaterial({ color, map, roughness, metalness });
  if (!colors.has(color)) colors.set(color, new T.MeshStandardMaterial({ color }));
  return colors.get(color);
}
function group(p, x = 0, y = 0, z = 0) {
  let obj = new T.Group();
  p.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function model(parent, geo, mat, x, y, z, w = 1, h = 1, d = 1) {
  const obj = new T.Mesh(geo, matte(mat));
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
const box = (p, c, ...a) => model(p, unit, c, ...a),
  cyl = (p, c, x, y, z, r, h) => model(p, cylinder, c, x, y, z, r, h, r);
function lights(s) {
  const sun = new T.DirectionalLight("#ffe0b0", 3.09);
  sun.position.set(-14, 9, 8.6);
  s.add(new T.HemisphereLight("#c9e2ff", "#caab8d", 1.29), sun);
  return sun;
}
const sun = lights(scene);
const hammerLight=lights(handScene);
Object.assign(sun.shadow.camera, {
  left: -14,
  right: 14,
  top: 15,
  bottom: -13,
  near: 0.5,
  far: 48,
});
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.016;
const sky = new T.Mesh(
  new T.SphereGeometry(119, 48, 32, 0, tau, 0, pi * 0.517),
  new T.MeshBasicMaterial({ map: skyMap, side: T.BackSide, fog: false }),
);
scene.add(sky);
const yard = group(scene),
  cement = matte(0xb9b7ac, concrete),
  hazard = matte(0xffffff, striped),
  ground = matte(0xffffff, groundMap);
ground.bumpMap = groundMap;
ground.bumpScale = 0.021;
const floor = new T.Mesh(new T.PlaneGeometry(72, 72), ground);
floor.rotation.x = -pi / 2;
floor.receiveShadow = true;
scene.add(floor);
const rust = 0x87513a,
  iron = 0x394244,
  ochre = 0xc08937;
function truss(parent, n) {
  const s = group(parent);
  for (let x of [-0.56, 0.56])
    for (let z of [-0.56, 0.56]) box(s, ochre, x, n / 2, z, 0.085, n, 0.085);
  for (let i = 0; i < n; i++)
    for (let axis = 0; axis < 4; axis++) {
      let face = group(s);
      face.rotation.y = (axis * pi) / 2;
      box(face, ochre, 0, i, 0.56, 1.14, 0.053, 0.056);
      box(face, ochre, 0, i + 0.5, 0.56, 0.052, 1.49, 0.045).rotation.z = (i % 2 ? 1 : -1) * 0.84;
    }
  return s;
}
for (let j = 0; j < 4; j++) {
  let q = group(yard);
  q.rotation.y = (j * pi) / 2;
  for (let i = -9; i <= 9; i++) {
    let x = i * 1.6;
    box(q, i % 4 ? 0x576364 : 0x626963, x, 1.2, -14, 1.6, 2.4, 0.15);
    box(q, iron, x - 0.8, 1.3, -13.9, 0.077, 2.6, 0.18);
    for (let f = -0.7; f < 0.78; f += 0.16) box(q, 0x697273, x + f, 1.2, -13.905, 0.06, 2.4, 0.051);
  }
  for (let i = -4; i <= 4; i++) {
    let x = i * 3.1;
    box(q, cement, x, 0.37, -12, 3, 0.74, 0.57);
    box(q, hazard, x, 0.48, -11.7, 2.98, 0.239, 0.04);
  }
  for (let i = 0; i < 100; i++) {
    let x = random() * 24 - 12,
      z = -11.2 + random() * 1.34;
    box(q, cement, x, 0.048, z, 0.045 + random() * 0.29, 0.09 + random() * 0.12, 0.21).rotation.set(
      random(),
      random(),
      random(),
    );
    for (let n = 0; n < 3; n++)
      box(
        q,
        pick([0x6a622b, 0x948454, 0x60602c]),
        x + n * 0.07,
        0.12,
        z,
        0.035,
        0.23 + random() * 0.41,
        0.029,
      ).rotation.z = random() * 1.8 - 0.9;
  }
  for (let i = -4; i < 5; i++) box(q, 0xd4a045, i * 2, 0.004, -8.92, 1.47, 0.007, 0.08);
}
for (let [x, z, height, rot] of [
  [-9, -23, 12, -0.18],
  [20, -23, 14, -0.34],
  [-18, 23, 17, 1.4],
]) {
  let p = group(yard, x, 0, z);
  p.rotation.y = rot;
  truss(p, height);
  let jib = truss(p, 23);
  jib.position.set(-5, height, 0);
  jib.rotation.z = -pi / 2;
  box(p, 0xffac20, 0.8, height - 1, 0.28, 1.5, 2, 1.5);
  box(p, iron, 0.8, height - 0.89, 1.05, 1.3, 1.3, 0.05);
  box(p, cement, -4, height - 0.2, 0, 2, 2, 1.3);
  box(p, ochre, 0, height + 1.7, 0, 0.26, 3.8, 0.26);
  for (let a of [-5, 9, 17]) {
    let o = box(p, iron, a * 0.5, height + 2, 0, 0.036, Math.hypot(a, 3), 0.038);
    o.rotation.z = Math.atan2(a, 3);
  }
  box(p, iron, 10, height - 4, 0, 0.035, 8, 0.035);
  box(p, ochre, 10, height - 8, 0, 0.39, 0.61, 0.34);
}
for (let x of [9, 12, 34, -23]) {
  let y = 14 + random() * 9;
  cyl(yard, 0x8e5846, x, y / 2, -29, 0.94, y);
  cyl(yard, iron, x, y, -29, 0.975, 0.22);
  for (let offset of [2.4, 8.2]) cyl(yard, iron, x, y - offset, -29, 1.076, 0.12);
  if (x === 9 || x === 12) addPlume(x, y, -29);
  for (let i = 0; i < 4; i++) cyl(yard, 0xe6dcc8, x, y - 1 - i * 2.7, -29, 0.95, 1.33);
}
for (let s of [-1, 1]) {
  for (let i = 0; i < 7; i++) {
    let x = s * (7.6 + random() * 1.3),
      z = i * 2.3 - 7;
    box(yard, 0x181916, x, 0.04, z, 0.53, 0.08, 0.54);
    model(yard, new T.CylinderGeometry(0.062, 0.225, 0.66, 16), 0xe85916, x, 0.38, z);
    model(yard, new T.CylinderGeometry(0.121, 0.15, 0.12, 16), 0xffffff, x, 0.439, z);
  }
  for (let y = 0; y < 4; y++) box(yard, cement, s * 8, 0.18 + y * 0.37, -6, 2.4, 0.35, 1.35);
}
furnish();
// Batch the fixed scenery by geometry and material.
yard.updateMatrixWorld(true);
const batches = new Map();
yard.traverse((o) => {
  if (o.isMesh) {
    let key = o.material.id + "|" + o.geometry.id;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(o);
  }
});
for (let objects of batches.values()) {
  const m = new T.InstancedMesh(objects[0].geometry, objects[0].material, objects.length);
  objects.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld));
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
}
scene.remove(yard);
yard.clear();
batches.clear();
const tool=group(handScene), head=group(tool);
// The striking faces and haft share a rigid, perpendicular joint.
const haftMap=tex(canvas(256,1024,(g,w,h)=>{
  const im=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x+6*Math.sin(y*.009+x*.018)+9*noise(x*.023,y*.004);
    const v=19*Math.sin(u*.39)+12*Math.sin(u*1.3)+23*(random()-.5);
    const i=4*(y*w+x);
    im.data.set([179+v,119+v*.85,66+v*.59,255],i);
  }
  g.putImageData(im,0,0);
  for(let i=0;i<750;i++)rect(g,"#4d250e25",random()*w,random()*h,random()*2,random()*72);
}));
const oak=matte(0xfff0d9,haftMap,.65);
oak.bumpMap=haftMap;oak.bumpScale=.0006;
const forgeMap=tex(canvas(768,320,(g,w,h)=>{
  rect(g,"#454b50",0,0,w,h);
  for(let i=0;i<22500;i++)rect(g,pick(["#11161b38","#a4aaad30"]),random()*w,random()*h,random()*4,random()*2);
  for(let i=0;i<450;i++){
    const x=random()*w,y=random()*h;
    stroke(g,"#f1e7d34a",random()*1.7,x,y,x+random()*48,y+random()*10-5);
  }
  weather(g,w,h,.32);
}));
const forgedSteel=matte(0xffffff,forgeMap,.48,.56),
  polished=matte(0xe4e8ec,steelMap,.32,.61);
forgedSteel.bumpMap=forgeMap;forgedSteel.bumpScale=.00043;
handScene.environment=skyMap.clone();
handScene.environment.mapping=T.EquirectangularReflectionMapping;
const haft=model(tool,new T.CylinderGeometry(.032,.039,1.29,32),oak,0,-.685,0);
haft.scale.z=.81;
for(const [y,r,h,mat] of [[-.113,.041,.092,forgedSteel],[-.158,.042,.009,polished],[-.078,.047,.021,polished]]){
  cyl(tool,mat,0,y,0,r,h).scale.z=r*.87;
}
const bevelProfile=[[.071,.054],[.053,.079],[-.053,.079],[-.071,.054],[-.071,-.054],[-.053,-.079],[.053,-.079],[.071,-.054]];
function forgeBand(x1,x2,s1,s2,mat){
  const pos=[],uv=[];
  for(let j=0;j<8;j++){
    for(const [end,k] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      const [z,y]=bevelProfile[(j+k)%8],s=end?s2:s1,x=end?x2:x1;
      pos.push(x,y*s,z*s);
      if(x1===x2)uv.push(.5+z*s/.15,.5+y*s/.17);
      else uv.push(.5+x/.41,.5+(j%4===1?z:y)*s/.19);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  model(head,geo,mat,0,0,0);
}
const rings=[[-.203,0],[-.203,.916],[-.194,1],[-.167,1],[-.143,.949],[-.092,1.035],[.092,1.035],[.143,.949],[.167,1],[.194,1],[.203,.916],[.203,0]];
for(let i=1;i<rings.length;i++)forgeBand(rings[i-1][0],rings[i][0],rings[i-1][1],rings[i][1],i<=3||i>=9?polished:forgedSteel);
const weightInk=tex(canvas(512,192,(g,w,h)=>{
  g.textAlign="center";g.textBaseline="middle";g.font="900 142px Arial";
  g.fillStyle="#101416";g.fillText("80KG",256,108);
  g.fillStyle="#f1deab";g.fillText("80KG",256,103);
  for(let i=0;i<750;i++)g.clearRect(random()*w,random()*h,random()*5,random()*3);
}));
model(head,new T.PlaneGeometry(.178,.068),new T.MeshStandardMaterial({map:weightInk,transparent:true,depthWrite:false}),0,0,.074);
