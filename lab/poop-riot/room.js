"use strict";
const T = THREE,
  $ = (s) => document.querySelector(s),
  V = (...v) => new T.Vector3(...v),
  PI = Math.PI,
  TAU = PI * 2;
const sat = (n) => Math.min(1, Math.max(0, n)),
  ease = (n) => {
    n = sat(n);
    return n * n * (3 - 2 * n);
  },
  mix = (a, b, t) => a + (b - a) * t;
let seed = 5567;
function rnd() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const renderer = new T.WebGLRenderer({ canvas: $("#stage"), antialias: true, alpha: true });
const world = new T.Scene(),
  cam = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 65);
world.background = new T.Color("#a7e9f5");
function light(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xb6b8eb, 1.96));
  const key = new T.DirectionalLight(0xffecd0, 2.18);
  key.position.set(-4, 8, 5);
  scene.add(key);
  const rim = new T.DirectionalLight(0xb6eeff, 1.93);
  rim.position.set(1, 4, -4);
  scene.add(rim);
}
light(world);
const materials = new Map();
function mat(c) {
  if (c.isMaterial) return c;
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.54 }));
  return materials.get(c);
}
function texture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const flat = (c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });
const pic = (map, opacity = 1) =>
  new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false,
  });
const G = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  if (parent) parent.add(g);
  g.position.set(x, y, z);
  return g;
};
function mesh(p, geo, c, x, y, z) {
  let o = new T.Mesh(geo, mat(c));
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 26, 18),
  plane = new T.PlaneGeometry();
function oval(p, c, x, y, z, w, h = w, d = w) {
  let obj = mesh(p, sphere, c, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}
const geoCache = new Map();
function shape(key, create) {
  if (!geoCache.has(key)) geoCache.set(key, create());
  return geoCache.get(key);
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  if (!r) {
    let o = mesh(p, cube, c, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  r = Math.min(w / 2, h / 2, d / 2, r);
  const geo = shape("b" + [w, h, d, r], () => {
    const a = new T.BoxGeometry(w, h, d, 6, 6, 6);
    const b = a.attributes.position,
      n = a.attributes.normal;
    for (let i = 0; i < b.count; i++) {
      let v = V().fromBufferAttribute(b, i),
        u = v.clone(),
        sizes = V(w, h, d).multiplyScalar(0.5);
      for (let k of ["x", "y", "z"]) {
        let s = Math.sign(v[k]),
          z = Math.abs(v[k] / sizes[k]);
        u[k] = s * Math.max(0, sizes[k] - r) * Math.min(z * 3, 1);
        v[k] = s * Math.max(0, z * 3 - 1);
      }
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      u.addScaledVector(v, r);
      b.setXYZ(i, u.x, u.y, u.z);
    }
    return a;
  });
  return mesh(p, geo, c, x, y, z);
}
function cyl(p, c, x, y, z, a, b, h, n = 32) {
  let geo = shape("c" + [a, b, h, n], () => new T.CylinderGeometry(a, b, h, n));
  return mesh(p, geo, c, x, y, z);
}
function ring(p, c, x, y, z, r, w) {
  return mesh(
    p,
    shape("r" + [r, w], () => new T.TorusGeometry(r, w, 10, 36)),
    c,
    x,
    y,
    z,
  );
}
function rod(p, c, a, b, r) {
  let v = b.clone().sub(a),
    center = a.clone().lerp(b, 0.5);
  let o = cyl(p, c, ...center.toArray(), r, r, 1, 14);
  o.scale.y = v.length();
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return o;
}
function panel(p, c, x, y, z, w, h) {
  let o = mesh(p, plane, c, x, y, z);
  o.scale.set(w, h, 1);
  return o;
}
function line3(p, c, points, r) {
  let path = new T.CatmullRomCurve3(points.map((q) => V(...q)));
  return mesh(p, new T.TubeGeometry(path, 24, r, 9), c, 0, 0, 0);
}
const soft = texture(128, 128, (g) => {
  let a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  a.addColorStop(0, "#1c1837");
  a.addColorStop(0.55, "#1c183785");
  a.addColorStop(1, "#1c183700");
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
});
function shadow(p, x, z, w, d, a = 0.56, y = 0.012) {
  let o = panel(p, pic(soft, a), x, y, z, w, d);
  o.rotation.x = -PI / 2;
  return o;
}
const ink = "#18213c",
  navy = "#263860",
  gold = "#ffb122",
  red = "#f33937",
  cream = "#fff0cc",
  paper = "#fffdf9",
  brown = "#823310",
  rubber = "#342032",
  blue = "#1b83ce",
  metal = "#adcae0",
  mint = "#27cab6";
function lettering(p, txt, c, x, y, z, w, h, size = 126) {
  const logo = texture(512, 160, (g) => {
    g.fillStyle = c;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "1000 " + size + "px Arial, Microsoft YaHei";
    g.fillText(txt, 256, 86, 488);
  });
  return panel(p, pic(logo), x, y, z, w, h);
}
const room = G(world);
const windows = texture(3072, 1024, (g, w, h) => {
  let sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#41b4f1");
  sky.addColorStop(0.68, "#b3edff");
  sky.addColorStop(1, "#f9f1ce");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#fffc";
  for (let i = 0; i < 30; i++) {
    let x = w * rnd(),
      y = 140 + rnd() * 506;
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      g.ellipse(x + j * 37, y, 46, 16 + rnd() * 40, 0, 0, TAU);
      g.fill();
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w;) {
      let a = 62 + 124 * rnd(),
        y = 489 + 131 * layer + 249 * rnd();
      g.fillStyle = ["#a2d8ec", "#78bddd", "#5896c2"][layer];
      g.fillRect(x, y, a, h);
      g.fillRect(x + a * 0.1, y - 22, a * 0.56, 22);
      g.fillStyle = "#4573ac42";
      g.fillRect(x + a * 0.71, y, a * 0.29, h);
      for (let i = x + 10; i < x + a * 0.69; i += 21)
        for (let k = y + 13; k < h; k += 31) {
          g.fillStyle = rnd() > 0.25 ? "#d0effb87" : "#568db326";
          g.fillRect(i, k, 11, 15);
        }
      x += a + 12;
    }
  }
});
panel(room, pic(windows), 0, 4.35, -4.88, 30, 10);
for (let x = -15; x <= 15; x += 2.5) box(room, "#557699", x, 4, -4.76, 0.115, 10, 0.12);
for (let y of [1.01, 4.52, 7.99]) box(room, "#6286a2", 0, y, -4.73, 31, 0.117, 0.16);
box(room, "#4280a3", 0, 0.52, -4.71, 31, 1.09, 0.22);
box(room, "#a8def1", 0, 1.12, -4.58, 31, 0.12, 0.43);
box(room, "#1b436b", 0, 0.08, -4.55, 31, 0.16, 0.12);
for (let j = 0; j < 6; j++) {
  const o = box(room, "#8dc1d5", 0, 5.23 + j * 0.245, -4.49, 31, 0.058, 0.33);
  o.rotation.x = -0.58;
}
const floor = texture(1536, 1024, (g, w, h) => {
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 16; j++) {
      g.fillStyle = ["#6097b2", "#548cae", "#5c91ad", "#5d95b2"][Math.floor(rnd() * 4)];
      g.fillRect(i * 64, j * 64, 64, 64);
      for (let k = 0; k < 64; k += 3) {
        g.fillStyle = "#11305906";
        if ((i + j) % 2) g.fillRect(i * 64 + k, j * 64, 1, 64);
        else g.fillRect(i * 64, j * 64 + k, 64, 1);
      }
    }
  g.fillStyle = "#ffeed840";
  for (let i = -1; i < 12; i++) {
    g.beginPath();
    g.moveTo(20 + i * 170, 0);
    g.lineTo(170 + i * 170, 0);
    g.lineTo(40 + i * 170, 435);
    g.lineTo(-110 + i * 170, 435);
    g.fill();
  }
});
panel(room, new T.MeshBasicMaterial({ map: floor }), 0, 0, 3.38, 24, 16).rotation.x = -PI / 2;
function fern(x, z, k) {
  let f = G(room, x, 0, z);
  f.scale.setScalar(k);
  shadow(f, 0, 0, 1.85, 1.2);
  cyl(f, cream, 0, 0.35, 0, 0.365, 0.261, 0.7);
  cyl(f, "#773d23", 0, 0.71, 0, 0.334, 0.334, 0.025);
  ring(f, paper, 0, 0.712, 0, 0.351, 0.036).rotation.x = PI / 2;
  for (let i = 0; i < 17; i++) {
    let a = i * 2.39,
      b = 0.2 + rnd() * 0.53,
      y = 0.86 + rnd();
    let target = V(Math.sin(a) * b, y + 0.42, Math.cos(a) * b),
      start = V(0, 0.64, 0);
    rod(f, "#1c9968", start, target, 0.018);
    let v = target.clone().sub(start),
      leaf = oval(
        f,
        ["#169b60", "#65c74b", "#139d7d"][i % 3],
        ...target.toArray(),
        0.12,
        0.54,
        0.104,
      );
    leaf.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  }
}
function cabinet(x, z) {
  shadow(room, x, z, 2.8, 1.58);
  box(room, "#487398", x, 0.82, z, 1.46, 1.64, 0.86, 0.06);
  for (let i = 0; i < 3; i++) {
    let y = 0.33 + i * 0.51;
    box(room, "#78a5ba", x, y, z + 0.45, 1.35, 0.47, 0.057, 0.032);
    box(room, navy, x, y + 0.08, z + 0.51, 0.45, 0.087, 0.07, 0.03);
    box(room, cream, x, y - 0.1, z + 0.487, 0.26, 0.085, 0.02);
  }
  for (let i = 0; i < 6; i++)
    box(
      room,
      [red, "#f6c347", navy, mint][i % 4],
      x - 0.49 + i * 0.177,
      2.04,
      z,
      0.156,
      0.79,
      0.53,
      0.012,
    );
}
for (let x of [-7, 6.45, -1.34]) cabinet(x, -3.94);
for (let [x, z, k] of [
  [-5.09, -3.56, 1.44],
  [4.92, -3.76, 1.51],
  [-2.65, -4.12, 0.97],
  [7.28, -2.62, 1.58],
])
  fern(x, z, k);
const furniture = G(world);
function table() {
  let d = G(furniture);
  shadow(d, 0, 0, 5.3, 1.8);
  for (let s of [-1, 1]) {
    box(d, "#456087", 1.45 * s, 0.61, 0, 0.13, 1.23, 0.84, 0.05);
    box(d, navy, 1.45 * s, 0.067, 0, 0.28, 0.126, 1.18, 0.04);
  }
  box(d, "#976049", 0, 0.84, 0, 2.94, 0.64, 0.18);
  box(d, "#d78446", 0, 1.16, 0, 3.78, 0.18, 1.2, 0.06);
  box(d, "#ffc671", 0, 1.27, 0, 3.84, 0.086, 1.25, 0.04);
  let monitor = G(d, -0.28, 1.32, -0.12);
  box(monitor, navy, 0, 0.036, 0, 0.69, 0.07, 0.36, 0.032);
  box(monitor, ink, 0, 0.36, 0, 0.11, 0.67, 0.085);
  box(monitor, ink, 0, 0.817, 0, 1.38, 0.85, 0.132, 0.064);
  box(monitor, "#5d97dd", 0, 0.84, 0.068, 1.244, 0.711, 0.024);
  for (let i = 0; i < 6; i++)
    box(
      monitor,
      i < 4 ? gold : red,
      -0.48 + 0.18 * i,
      0.57 + 0.024 * i,
      0.089,
      0.12,
      0.11 + i * 0.052,
      0.02,
    );
  lettering(monitor, "KPI", "#ffffff", 0, 1.065, 0.098, 0.76, 0.19);
  monitor.rotation.y = 0.23;
  for (let j = 0; j < 12; j++)
    box(d, paper, 1.18, 1.34 + j * 0.035, 0, 0.65, 0.025, 0.79).rotation.y = (rnd() - 0.5) * 0.24;
  let cup = G(d, -1.32, 1.33, 0.16);
  cyl(cup, red, 0, 0.182, 0, 0.15, 0.13, 0.36);
  ring(cup, red, 0.154, 0.173, 0, 0.109, 0.032);
  return d;
}
const desk = table();
desk.position.set(1.63, 0, -3.52);
function cooler() {
  const c = G(room, -3.98, 0, -2.12);
  shadow(c, 0, 0, 1.58, 1.03);
  box(c, "#e6f4f4", 0, 0.719, 0, 0.76, 1.437, 0.72, 0.082);
  box(c, navy, 0, 1, 0.36, 0.576, 0.435, 0.047);
  for (let s of [-1, 1])
    box(c, s === 1 ? red : blue, s * 0.129, 1.08, 0.424, 0.093, 0.13, 0.15, 0.021);
  cyl(c, blue, 0, 1.555, 0, 0.315, 0.135, 0.26);
  box(c, "#2baae7", 0, 1.988, 0, 0.679, 0.79, 0.64, 0.23);
  for (let y of [1.76, 2.17]) cyl(c, "#63def8", 0, y, 0, 0.36, 0.36, 0.067);
}
cooler();
function clockProp() {
  const c = G(room, 3.96, 3.44, -4.32);
  cyl(c, ink, 0, 0, 0, 0.49, 0.49, 0.124, 54).rotation.x = PI / 2;
  cyl(c, cream, 0, 0, 0.068, 0.431, 0.431, 0.031, 54).rotation.x = PI / 2;
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6;
    box(c, ink, 0.353 * Math.sin(a), 0.353 * Math.cos(a), 0.091, 0.028, 0.074, 0.01).rotation.z =
      -a;
  }
  rod(c, ink, V(0, 0, 0.111), V(0.003, 0.302, 0.111), 0.023);
  rod(c, ink, V(0, 0, 0.111), V(0, -0.249, 0.111), 0.031);
  oval(c, red, 0, 0, 0.11, 0.043);
}
clockProp();
