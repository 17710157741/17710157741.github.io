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
scene.fog = new T.FogExp2("#ded8c7", 0.023);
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
  const sun = new T.DirectionalLight("#fff0d3", 2.24);
  sun.position.set(-11, 14, 9);
  s.add(new T.HemisphereLight("#e2efff", "#a98b69", 1.72), sun);
  return sun;
}
const sun = lights(scene);
lights(handScene);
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
  for (let i = -5; i <= 5; i++) {
    let h = 2 + random() * 11;
    box(q, pick([0x777878, 0x645e58, 0x85837a]), i * 7, h / 2, -25 - random() * 3, 6.97, h, 8);
    box(q, iron, i * 7, h + 0.13, -24, 7.2, 0.26, 7);
    for (let l = 0; l < h - 2; l += 2.9) box(q, iron, i * 7, l + 1.5, -20.3, 6, 1.32, 0.19);
  }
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
  [-12, -19, 16, -0.24],
  [21, -27, 20, 1],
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
for (let x of [-8, 8]) {
  let q = group(yard, x, 0, -12.4);
  cyl(q, 0x574538, 0, 4, 0, 0.125, 8);
  for (let y of [6.8, 7.5]) box(q, iron, 0, y, 0, 2, 0.095, 0.16);
}
for (let i = 0; i < 4; i++) {
  let y = i % 2 ? 6.9 : 7.6;
  const curve = new T.QuadraticBezierCurve3(
    V(-8, y, -12.4 + i * 0.22),
    V(0, y - 1.6, -12.4 + i * 0.22),
    V(8, y, -12.4 + i * 0.22),
  );
  model(yard, new T.TubeGeometry(curve, 24, 0.015, 4, false), iron, 0, 0, 0);
}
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
const tool = group(handScene),
  head = group(tool, 0, 0.46, 0);
const dark = matte(0x736d65, steelMap, 0.54, 0.32),
  silver = matte(0xffffff, steelMap, 0.43, 0.27);
const resin = matte(0xffa01b, concrete, 0.66),
  leather = matte(0x51483e, concrete),
  glove = matte(0xd19b5c, concrete);
const handle = cyl(tool, resin, 0, 0.18, 0, 0.024, 0.91);
handle.scale.z = 0.018;
cyl(tool, dark, 0, 0.279, 0, 0.026, 0.148);
for (let i = 0; i < 28; i++)
  cyl(tool, i === 25 ? resin : dark, 0, -0.224 + 0.012 * i, 0, 0.031, 0.0116);
for (let y of [0.196, 0.363, 0.55]) cyl(tool, dark, 0, y, 0, 0.03, 0.017);
const shape = new T.Shape();
for (let [i, [x, y]] of [
  [-6, -4],
  [-4, -6],
  [4, -6],
  [6, -4],
  [6, 4],
  [4, 6],
  [-4, 6],
  [-6, 4],
].entries())
  shape[i ? "lineTo" : "moveTo"](x * 0.011, y * 0.011);
shape.closePath();
const forged = new T.ExtrudeGeometry(shape, {
  depth: 0.304,
  bevelThickness: 0.009,
  bevelSize: 0.006,
  bevelSegments: 2,
});
forged.center();
forged.rotateY(pi / 2);
const uv = forged.attributes.uv;
for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.1, uv.getY(i) * 5.5);
model(head, forged, dark, 0, 0, 0);
for (let s of [-1, 1]) {
  model(head, forged, silver, s * 0.152, 0, 0, 0.19, 0.968, 0.968);
  model(head, forged, dark, s * 0.105, 0, 0, 0.042, 1.024, 1.024);
  model(head, forged, resin, s * 0.082, 0, 0, 0.072, 1.014, 1.014);
}
const stamp = tex(
  canvas(256, 128, (g) => {
    rect(g, "#383532", 0, 0, 256, 128);
    g.fillStyle = "#cec8b6";
    g.font = "900 57px Arial";
    g.fillText("5 KG", 60, 87);
    weather(g, 256, 128);
  }),
);
const plate = box(head, matte(0xffffff, stamp), 0, 0, 0.073, 0.12, 0.064, 0.003);
cyl(tool, leather, 0, -0.405, 0, 0.077, 0.494);
cyl(tool, matte(0xff7624, concrete), 0, -0.415, 0, 0.092, 0.408);
cyl(tool, silver, 0, -0.298, 0, 0.094, 0.048);
model(tool, ball, glove, 0.026, -0.058, 0, 0.059, 0.127, 0.072);
for (let i = 0; i < 4; i++) {
  let y = 0.026 - 0.042 * i;
  model(tool, ball, i < 2 ? glove : leather, -0.008, y, 0.028, 0.062, 0.025, 0.042).rotation.z =
    0.15;
  model(tool, ball, leather, -0.046, y, 0, 0.025, 0.025, 0.042);
}
model(tool, ball, glove, 0.023, 0.021, 0.054, 0.03, 0.081, 0.028).rotation.z = -0.66;
cyl(tool, leather, 0.014, -0.156, 0, 0.075, 0.08);
