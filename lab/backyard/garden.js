"use strict";
const T = THREE,
  $ = (id) => document.getElementById(id),
  V = (...v) => new T.Vector3(...v),
  pi = Math.PI,
  tau = 2 * pi,
  sat = (x) => Math.min(1, Math.max(0, x)),
  mix = (a, b, t) => a + (b - a) * t;
let seed = 11797;
function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = (a) => a[Math.floor(rand() * a.length)];
const render = new T.WebGLRenderer({
  canvas: $("view"),
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.08, 134);
scene.background = new T.Color("#a9d8db");
scene.fog = new T.FogExp2(0xf3ddad, 0.024);
const light = new T.DirectionalLight("#fff0c1", 2.62),
  hemi = new T.HemisphereLight("#d8efff", "#a79676", 1.57);
scene.add(light, hemi);
light.position.set(-14, 12, -9);
light.castShadow = true;
light.shadow.bias = -0.00014;
light.shadow.radius = 2;
light.shadow.normalBias = 0.021;
Object.assign(light.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  near: 0.1,
  far: 53,
});
light.shadow.mapSize.set(2048, 2048);
const fill = new T.DirectionalLight("#ffecd8", 0.52);
fill.position.set(6, 7, 9);
scene.add(fill);
function texture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const square = new T.PlaneGeometry(1, 1),
  cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 14, 10),
  low = new T.IcosahedronGeometry(1, 0),
  rock = new T.DodecahedronGeometry(1, 0),
  stem = new T.CylinderGeometry(0.76, 1, 1, 9),
  rod = new T.CylinderGeometry(1, 1, 1, 12),
  point = new T.ConeGeometry(1, 1, 10);
const mats = new Map();
function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.89 }));
  return mats.get(c);
}
const unlit = (c) => new T.MeshBasicMaterial({ color: c });
function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  if (p) p.add(a);
  return a;
}
function mesh(p, g, c, x = 0, y = 0, z = 0, a = 1, b = a, d = a) {
  let m = new T.Mesh(g, mat(c));
  p.add(m);
  m.position.set(x, y, z);
  m.scale.set(a, b, d);
  m.castShadow = !m.material.transparent;
  m.receiveShadow = true;
  return m;
}
const box = (p, c, ...v) => mesh(p, cube, c, ...v),
  egg = (p, c, ...v) => mesh(p, sphere, c, ...v);
function bar(p, c, a, b, r, g = stem, d = r) {
  const mid = a.clone().lerp(b, 0.5),
    m = mesh(p, g, c, ...mid.toArray(), r, a.distanceTo(b), d);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
function gradientMap() {
  return texture(128, 128, (g) => {
    let f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, "#fff");
    f.addColorStop(0.4, "#ffffff8a");
    f.addColorStop(1, "#ffffff00");
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
  });
}
const soft = gradientMap(),
  shade = new T.MeshBasicMaterial({
    color: 0x160e12,
    map: soft,
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
  });
function shadow(p, x, z, w, d = w) {
  let a = mesh(p, square, shade, x, 0.021, z, w, d, 1);
  a.rotation.x = -pi / 2;
  return a;
}
function glow(p, c, x, y, z, w) {
  let m = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: c,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.62,
    }),
  );
  p.add(m);
  m.position.set(x, y, z);
  m.scale.setScalar(w);
  return m;
}
// Group repeated scenery by shape. Per-instance colour keeps the foliage varied.
function batch(p) {
  p.updateMatrixWorld(true);
  const bags = new Map();
  p.traverse((o) => {
    if (!o.isMesh) return;
    let plain = o.material.isMeshStandardMaterial && !o.material.map;
    let key = o.geometry.id + "/" + (plain ? "base" : o.material.id);
    if (!bags.has(key)) bags.set(key, { plain, objects: [] });
    bags.get(key).objects.push(o);
  });
  for (let { plain, objects } of bags.values()) {
    let first = objects[0],
      g = new T.InstancedMesh(
        first.geometry,
        plain ? mat(0xffffff) : first.material,
        objects.length,
      );
    objects.forEach((v, i) => {
      g.setMatrixAt(i, v.matrixWorld);
      if (plain) g.setColorAt(i, v.material.color);
    });
    g.castShadow = first.castShadow;
    g.receiveShadow = true;
    scene.add(g);
  }
  p.clear();
}
const field = group(null),
  pal = [0x57743a, 0x829449, 0x365735, 0x657835, 0x254930, 0x6a873f],
  bark = 0x5d4029;
initGrove();
const surfaces = makeSurfaces();
const skyTex = texture(2048, 1024, clouds);
const sky = mesh(
  scene,
  new T.SphereGeometry(100, 48, 32),
  new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false }),
);
sky.castShadow = false;
const lawn = texture(1536, 1536, (g, w, h) => {
  g.fillStyle = "#647c3e";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18000; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() ** 3 * 77 + 4;
    let k = g.createRadialGradient(x, y, 0, x, y, r);
    k.addColorStop(0, pick(["#c7ae6340", "#1a381a8a", "#58862d55", "#a9bc6a42"]));
    k.addColorStop(1, "#64943700");
    g.fillStyle = k;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 242000; i++) {
    g.fillStyle = pick(["#36451e68", "#aadd494f", "#e4bf586e", "#58813077"]);
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 1.5, 1 + rand() * 3.5);
  }
});
const floor = mesh(scene, square, new T.MeshStandardMaterial({ map: lawn }), 0, 0, -6, 42, 42, 1);
floor.rotation.x = -pi / 2;
floor.castShadow = false;
const planks = relief(1024, 192, (u, v, n) => {
  const t = v + 0.12 * noise2(4 * u, 3 * v) + 0.04 * Math.sin(13 * u + v * 5);
  const knot = Math.hypot((u - 0.38) * 5, v - 0.6);
  return (
    174 +
    46 * noise2(8 * u, 108 * t) +
    18 * Math.sin(t * 152 + Math.exp(-knot * 6) * 70) +
    41 * (n - 0.5) +
    20 * noise2(34 * u, 43 * t) -
    88 * Math.exp(-knot * 17)
  );
});
function timber(color, vertical = false) {
  return new T.MeshStandardMaterial({
    ...(vertical ? surfaces.grain : planks),
    bumpScale: 0.036,
    color,
    roughness: 0.71,
  });
}
const oak = timber(0xb89069),
  rail = timber(0xe4cfb4, true),
  post = timber(0x876144, true);
const leafGeo = (() => {
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= 7; i++) {
    let t = i / 7,
      w = Math.sin(t * pi) ** 0.72;
    for (let j = -1; j < 2; j++) {
      pos.push(w * j, t, 0.42 * Math.sin(t * pi) - 0.19 * Math.abs(j) * w);
      uv.push((j + 1) / 2, t);
    }
    if (i < 7)
      for (let j = 0; j < 2; j++) {
        let k = i * 3 + j;
        idx.push(k, k + 1, k + 3, k + 3, k + 1, k + 4, k + 3, k + 1, k, k + 4, k + 1, k + 3);
      }
  }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx.slice().filter((_, i) => i % 12 < 6));
  g.computeVertexNormals();
  // Mirrored faces carry their own normals.
  let a = g.toNonIndexed(),
    p = Array.from(a.attributes.position.array),
    n = Array.from(a.attributes.normal.array),
    tex = Array.from(a.attributes.uv.array);
  for (let i = tex.length - 2; i >= 0; i -= 2) tex.push(tex[i], tex[i + 1]);
  for (let i = p.length - 3; i >= 0; i -= 3) {
    p.push(p[i], p[i + 1], p[i + 2]);
    n.push(-n[i], -n[i + 1], -n[i + 2]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  return geo;
})();
function leaf(p, c, x, y, z, a, lean, length, width) {
  const o = mesh(p, leafGeo, c, x, y, z, width, length, length * 0.62);
  o.rotation.set(lean, a, 0, "YXZ");
  return o;
}
function tuft(p, x, z, s, flowers) {
  for (let i = 0; i < 8; i++)
    leaf(p, pick(pal), x, 0, z, i * 2.39, rand() * 1.25, s * (0.4 + rand() * 0.7), s * 0.13);
  if (flowers)
    for (let i = 0; i < 4; i++) {
      let a = i * 2.4,
        h = s * (0.88 + rand() * 0.45);
      let v = V(x + 0.24 * s * Math.sin(a), h, z + 0.24 * s * Math.cos(a));
      bar(p, 0x618439, V(x, 0, z), v, 0.011);
      const flower = group(p, ...v.toArray());
      flower.rotation.set(0.58 + Math.sin(i) * 0.45, a, 0, "YXZ");
      for (let j = 0; j < 7; j++) {
        const angle = (j * tau) / 7;
        const petal = mesh(flower, leafGeo, flowers, 0, 0, 0, s * 0.044, s * 0.146, s * 0.073);
        petal.rotation.set(1.48, angle, 0, "YXZ");
      }
      mesh(flower, rock, 0xd99029, 0, 0.009, 0, s * 0.052, s * 0.038, s * 0.052);
    }
}
for (let s of [-1, 1]) {
  for (let j = 0; j < 45; j++) {
    let x = s * (2 + rand() * 30),
      z = -19 - rand() * 9,
      h = 3 + rand() * 9;
    if (j < 18) {
      x = s * (9 + rand() * 9);
      z = 9 - rand() * 26;
    }
    mesh(field, stem, bark, x, h * 0.38, z, 0.18, h * 0.76, 0.18);
    for (let k = 0; k < 4; k++)
      mesh(
        field,
        point,
        pick([0x113f32, 0x2d5942, 0x28583c, 0x477246]),
        x,
        h * (0.45 + k * 0.145),
        z,
        h * (0.24 - 0.036 * k),
        h * 0.51,
        h * (0.23 - 0.031 * k),
      );
  }
  for (let j = 0; j < 7; j++) {
    let x = s * (7.6 + rand() * 2.9),
      z = 5 - 3.88 * j,
      h = 3.4 + rand() * 2.8;
    bar(field, bark, V(x, 0, z), V(x + s * 0.43, h, z), 0.38);
    for (let k = 0; k < 12; k++) {
      let a = k * 2.39,
        y = h + rand() * 2,
        r = 1.6 * rand(),
        v = V(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
      if (k % 2 === 0) bar(field, bark, V(x, h * 0.58, z), v, 0.15);
      mesh(field, rock, pick(pal), ...v.toArray(), 1.37, 0.93, 1.44);
    }
    shadow(field, x, z, 6, 6);
  }
  for (let j = 0; j < 50; j++) {
    let z = 6 - j * 0.416,
      x = s * 5.64,
      h = 1.05 + rand() * 0.18;
    box(field, rail, x, h * 0.5, z, 0.134, h, 0.36).rotation.x = 0.045 * Math.sin(j);
    mesh(field, point, 0xc3a876, x, h + 0.065, z, 0.202, 0.16, 0.202);
    if (j % 6 === 0) {
      box(field, post, x, 0.73, z, 0.25, 1.46, 0.25);
      box(field, rail, x, 1.49, z, 0.33, 0.111, 0.33);
      shadow(field, x, z, 1.3, 1);
    }
    tuft(
      field,
      x - s * (0.21 + rand() * 0.5),
      z,
      0.25 + rand() * 0.51,
      pick([0xffcc40, 0xff8456, 0xfff0cc, 0xa48ad7, 0]),
    );
    mesh(field, rock, pick(pal), x + s * 0.87, 0.4, z, 0.82, rand() + 0.48, 0.88);
  }
  for (let h of [0.38, 0.91]) box(field, post, s * 5.76, h, -4, 0.12, 0.1, 21);
  for (let i = 0; i < 17; i++) {
    box(
      field,
      pick([0x94836b, 0x9d9580, 0xb7af97]),
      s * 4.77,
      0.018,
      5.1 - 1.11 * i,
      0.6,
      0.046,
      1,
    ).rotation.y = (rand() - 0.5) * 0.167;
  }
}
wildGrass();
for (let x of [-5.55, 5.55]) {
  box(field, post, x, 2.24, -12, 0.29, 4.52, 0.29);
  box(field, oak, x, 4.54, -12, 0.46, 0.17, 0.46);
}
for (let i = 0; i < 22; i++) {
  let x = i * 0.51 - 5.4,
    y = 4.31 - 0.82 * (1 - (x / 5.6) ** 2);
  box(field, 0x533627, x, y, -12, 0.54, 0.028, 0.029).rotation.z = 0.055 * x;
  if (i % 2 === 0)
    mesh(
      field,
      point,
      pick([0xb44121, 0xf5c240, 0x477a7b]),
      x,
      y - 0.22,
      -12,
      0.23,
      0.47,
      0.049,
    ).rotation.z = pi;
}
// Porch and climbing roses
for (let i = 0; i < 48; i++) {
  const z = 5.95 + i * 0.296;
  const seam = 2.2 * Math.sin(i * 12.23);
  for (const s of [-1, 1]) {
    const len = 7 - seam * s;
    box(field, oak, seam + (s * len) / 2, 0.178, z, len - 0.012, 0.32, 0.289).rotation.y =
      s < 0 ? pi : 0;
    for (const px of [seam + s * 0.094, s * 3.79])
      for (const offset of [-0.085, 0.085])
        mesh(field, rod, 0x443a32, px, 0.338, z + offset, 0.014, 0.003, 0.014);
  }
}
const lamps = [],
  slats = [];
for (let s of [-1, 1]) {
  for (let j = 0; j < 11; j++)
    slats.push(box(scene, rail, s * (2.85 + j * 0.336), 0.77, 5.96, 0.104, 0.99, 0.105));
  box(field, oak, s * 4.57, 1.307, 5.96, 3.98, 0.134, 0.236);
  box(field, post, s * 2.71, 0.868, 5.96, 0.235, 1.19, 0.25);
  box(field, rail, s * 2.71, 1.48, 5.96, 0.33, 0.077, 0.32);
  for (let y of [1.57, 1.99]) box(field, 0x3e3224, s * 2.71, y, 5.96, 0.33, 0.08, 0.33);
  box(field, unlit(0xffdf83), s * 2.71, 1.78, 5.96, 0.25, 0.38, 0.25);
  for (let a of [-1, 1]) box(field, 0x392d21, s * 2.71 + 0.128 * a, 1.78, 6.09, 0.025, 0.42, 0.025);
  lamps.push(glow(scene, 0xffaf39, s * 2.71, 1.85, 6.16, 1.34));
  for (let i = 0; i < 5; i++) {
    let x = s * (3.25 + 0.46 * i);
    mesh(field, stem, 0xa44729, x, 1.58, 5.99, 0.224, 0.36, 0.225).rotation.z = pi;
    let g = group(field, x, 1.76, 5.99);
    tuft(g, 0, 0, 0.44, pick([0xff9e36, 0xee5768, 0xffcd46]));
  }
  for (let z of [6.45, 9.3]) {
    box(field, post, s * 5.03, 3.8, z, 0.364, 7.6, 0.36);
    box(field, rail, s * 5.03, 1, z, 0.46, 1.85, 0.46);
  }
}
for (let s of [-1, 1]) {
  for (let i = 0; i < 36; i++) {
    let h = 2 + i * 0.139;
    leaf(
      field,
      pick([0x184531, 0x345d31, 0x728a26]),
      s * (4.88 + 0.12 * Math.sin(i)),
      h,
      6.678,
      i * 1.72,
      1.81,
      0.346,
      0.113,
    );
  }
  for (let h of [2.26, 4.35, 5.93]) {
    box(field, oak, s * 5.03, h, 6.45, 0.456, 0.12, 0.49);
  }
  bar(field, post, V(s * 4.99, 4.77, 6.45), V(s * 3.47, 6.39, 6.45), 0.109, rod);
  box(field, post, s * 5.32, 6.57, 6.45, 3.75, 0.41, 0.38);
  for (let j = 0; j < 7; j++) {
    let x = s * (3.52 + j * 0.378),
      y = 5.92 - 0.26 * Math.sin(j / 2);
    bar(field, 0x301f0e, V(x, y, 6.51), V(x, 6.44, 6.51), 0.019);
    egg(field, unlit(0xffda73), x, y, 6.51, 0.081, 0.132, 0.081);
  }
}
// 远景的两道山脊分别受空气透视影响
for (let ridge = 0; ridge < 2; ridge++) {
  const geo = new T.PlaneGeometry(112, 22, 224, 28),
    pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      v = (pos.getY(i) + 11) / 22;
    let h = 0;
    for (let f = 1; f <= 32; f *= 2)
      h += noise2(72 + f * (x + 55) * 0.046, 13 + f * v * 1.52 + ridge * 5) / f;
    pos.setXYZ(i, x, -3 + v * (4 + 5 * ridge + 8.5 * h), -26 - ridge * 11 - v * 6 + h * 5);
  }
  geo.computeVertexNormals();
  const hill = mesh(
    scene,
    geo,
    new T.MeshStandardMaterial({ color: 0x516556, ...surfaces.rind, bumpScale: 0.21 }),
  );
  hill.castShadow = false;
}
grove(field);
batch(field);
const beds = [];
for (let lane = 0; lane < 4; lane++)
  for (let row = 0; row < 4; row++) {
    const x = rules.laneX[lane],
      z = rules.bedZ[row];
    let plot = mesh(
      scene,
      square,
      new T.MeshBasicMaterial({
        color: 0xffebad,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
      x,
      0.033,
      z,
      1.98,
      1.77,
      1,
    );
    plot.rotation.x = -pi / 2;
    const border = group(scene, x, 0.048, z);
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        box(border, 0xebe0a6, s * 0.86, 0.012, t * 0.84, 0.24, 0.036, 0.049);
        box(border, 0xebe0a6, s * 0.954, 0.012, t * 0.741, 0.048, 0.036, 0.236);
      }
    beds.push({ lane, row, x, z, plot, border, plant: null });
  }
