"use strict";
const T = THREE,
  $ = (s) => document.querySelector(s),
  V = (...v) => new T.Vector3(...v),
  PI = Math.PI,
  TAU = PI * 2;
const clamp = (n, l = 0, h = 1) => Math.max(l, Math.min(h, n)),
  mix = (a, b, t) => a + (b - a) * t;
let seed = 1123;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(61, 1, 0.02, 180);
scene.add(camera);
const renderer = new T.WebGLRenderer({ canvas: $("#view"), antialias: true, alpha: false });
function resize() {
  let w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  camera.fov = clamp(72 / camera.aspect ** 0.46, 54, 91);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(1760000 / w / h)));
  renderer.setSize(w, h, false);
}
resize();
addEventListener("resize", resize);
function draw(w, h, fn, repeat = false) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
const mat = (color) => new T.MeshStandardMaterial({ color, roughness: 0.7 });
const flat = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
const pic = (map, opacity = 1) =>
  new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false,
  });
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 20, 14),
  plane = new T.PlaneGeometry();
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function group(parent, ...v) {
  return add(parent, new T.Group(), ...v);
}
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  return add(parent, new T.Mesh(geo, m), x, y, z);
}
function box(p, m, x, y, z, w, h, d) {
  let o = mesh(p, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function oval(p, m, x, y, z, w, h, d) {
  let o = mesh(p, sphere, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function panel(p, m, x, y, z, w, h) {
  let o = mesh(p, plane, m, x, y, z);
  o.scale.set(w, h, 1);
  return o;
}
function tube(p, m, r1, r2, h, x = 0, y = 0, z = 0, n = 16) {
  return mesh(p, new T.CylinderGeometry(r1, r2, h, n), m, x, y, z);
}
const axis = V(0, 1, 0);
function link(obj, a, b) {
  obj.position.lerpVectors(a, b, 0.5);
  obj.scale.y = a.distanceTo(b);
  obj.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize());
  return obj;
}
function rod(p, m, a, b, r) {
  return link(tube(p, m, r, r, 1, 0, 0, 0, 8), a, b);
}
const hemi = new T.HemisphereLight(0xfff3ef, 0x99b5cf, 1.94);
scene.add(hemi);
const sun = new T.DirectionalLight(0xffcb96, 2.38);
sun.position.set(-7, 6, -5);
scene.add(sun);
const fill = new T.DirectionalLight(0xe4f6ff, 1.08);
fill.position.set(1, 3, 7);
scene.add(fill);
const skyMap = draw(6144, 1536, (g, w, h) => {
  let grad = g.createLinearGradient(0, 0, 0, h * 0.57);
  for (let [t, c] of [
    [0, "#1c498f"],
    [0.32, "#575bb1"],
    [0.57, "#be7bac"],
    [0.76, "#ff9779"],
    [0.94, "#ffdd9b"],
    [1, "#ffecaf"],
  ])
    grad.addColorStop(t, c);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 235; i++) {
    let x = rand() * w,
      y = 260 + rand() * 486;
    g.fillStyle = rand() < 0.44 ? "#ffe9b637" : "#99579c32";
    g.beginPath();
    g.ellipse(x, y, rand() * 202 + 20, rand() * 7 + 1, rand() * 0.064 - 0.032, 0, TAU);
    g.fill();
  }
  for (let x of [w * 0.5 - 397, w * 0.5 + 2400]) {
    let y = 603,
      r = 410,
      glow = g.createRadialGradient(x, y, 20, x, y, r);
    glow.addColorStop(0, "#fff5b4");
    glow.addColorStop(0.35, "#ffc15680");
    glow.addColorStop(1, "#ff8d4a00");
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = "#fffee0";
    g.beginPath();
    g.arc(x, y, 48, 0, TAU);
    g.fill();
  }
  for (let layer = 0; layer < 3; layer++) {
    let x = 0;
    while (x < w) {
      let b = (26 + rand() * 67) * (1 + 0.18 * layer),
        y = 795 + layer * 72 - (rand() ** 2 * 227 + 44);
      if (Math.abs(x - w * 0.5) < 155 || Math.abs(x - (w * 0.5 - 430)) < 99) y += 98;
      let color = ["#c37c8d", "#795e86", "#363d62"][layer];
      g.fillStyle = color;
      g.fillRect(x, y, b, h);
      g.fillRect(x + b * 0.18, y - 13, b * 0.65, 14);
      if (rand() < 0.37) {
        let a = 27 + rand() * 88;
        g.fillRect(x + b * 0.35, y - a, 3, a);
        g.fillStyle = "#ff7750";
        g.fillRect(x + b * 0.35, y - a, 3, 4);
      }
      g.fillStyle = "#ffbc873b";
      g.fillRect(x, y, b * 0.17, h);
      for (let j = x + 6; j < x + b - 8; j += 11 + layer * 2)
        for (let k = y + 8; k < 1100; k += 16 + layer * 4) {
          g.fillStyle =
            rand() < 0.27 ? ["#ffb57991", "#ffbd8791", "#ffdc9cd9"][layer] : "#131b4931";
          g.fillRect(j, k, 6 + layer, 7 + layer);
        }
      x += b + rand() * 6;
    }
  }
});
scene.background = new T.Color(0x1c498f);
const sky = mesh(scene, new T.CylinderGeometry(97, 97, 153, 128, 1, true), flat(0xffffff));
sky.material.map = skyMap;
sky.scale.x = -1;
const groundMap = draw(2048, 2048, (g, w, h) => {
  g.scale(128, 128);
  g.translate(8, 3);
  function line(a, b, c, d, color = "#f5ecd7", width = 0.052) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  }
  function arc(x, y, r, a = 0, b = TAU, fill = false) {
    g.beginPath();
    g.arc(x, y, r, a, b);
    if (fill) g.fill();
    else g.stroke();
  }
  g.fillStyle = "#14233a";
  g.fillRect(-8, -3, 16, 16);
  g.fillStyle = "#235267";
  g.fillRect(-7.49, -1.6, 14.98, 12.7);
  g.fillStyle = "#307885";
  arc(0, 0, 6.75, 0, PI, true);
  g.fillRect(-6.75, -1.6, 13.5, 1.61);
  g.fillStyle = "#bf522a";
  g.fillRect(-2.45, -1.6, 4.9, 5.8);
  g.fillStyle = "#db6b38";
  arc(0, 4.2, 1.8, 0, TAU, true);
  g.strokeStyle = "#ffefd5";
  g.lineWidth = 0.055;
  g.strokeRect(-2.45, -1.6, 4.9, 5.8);
  g.strokeRect(-7.48, -1.6, 14.96, 12.7);
  arc(0, 4.2, 1.8);
  arc(0, 0, 1.25, 0, PI);
  arc(0, 0, 6.75, 0, PI);
  for (let s of [-1, 1]) {
    line(6.75 * s, 0, 6.75 * s, -1.6);
    for (let i = 0; i < 4; i++) line(2.45 * s, 0.1 + i * 0.91, 2.66 * s, 0.1 + i * 0.91);
    for (let i = 0; i < 8; i++)
      line(7.6 * s, 1 + i * 0.43, 7.99 * s, 0.69 + i * 0.43, "#e1ac66", 0.15);
  }
  g.font = "italic 900 .58px Arial";
  g.textAlign = "center";
  g.fillStyle = "#fff3dacc";
  g.fillText("SKYHOOK", 0, -0.96);
  g.font = "italic 900 1.15px Arial";
  g.fillStyle = "#e2f5ee32";
  g.fillText("HIGH   ABOVE", 0, 9.5);
  for (let i = -8; i < 8; i += 0.5) line(i, -3, i, 13, "#15223735", 0.009);
  for (let i = -3; i < 13; i += 0.5) line(-8, i, 8, i, "#15223735", 0.009);
  let light = g.createRadialGradient(-4, -2, 0, -4, -2, 13);
  light.addColorStop(0, "#ff9b697a");
  light.addColorStop(1, "#ffc39400");
  g.fillStyle = light;
  g.fillRect(-8, -3, 16, 16);
  for (let i = 0; i < 155000; i++) {
    g.fillStyle = rand() < 0.5 ? "#0000001d" : "#ffffff21";
    g.fillRect(rand() * 16 - 8, rand() * 16 - 3, 0.007 + rand() * 0.014, 0.011);
  }
  for (let i = -8; i <= 8; i += 2) line(i, -3, i + 1.85, -0.62, "#14223e4a", 0.052);
  line(-8, -0.72, 8, -0.72, "#14223e4a", 0.054);
  line(0, -2.36, 2.87, 0.32, "#28203248", 0.21);
  line(1.59, 0.31, 3.51, 0.31, "#28203244", 0.074);
});
panel(scene, flat(0xffffff), 0, 0, 5, 16, 16).rotation.x = -PI / 2;
scene.children.at(-1).material.map = groundMap;
const steel = mat(0x16263a),
  white = flat(0xfff5dc),
  rimMat = mat(0xff4400),
  teal = flat(0x35edd1);
const wire = draw(
  48,
  80,
  (g, w, h) => {
    g.strokeStyle = "#182437b5";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, h);
    g.moveTo(w, 0);
    g.lineTo(0, h);
    g.stroke();
  },
  true,
);
wire.repeat.set(97, 11);
const boardAds = draw(2048, 100, (g, w, h) => {
  g.fillStyle = "#151b34";
  g.fillRect(0, 0, w, h);
  g.font = "italic 900 58px Arial";
  g.textAlign = "center";
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? "#ff8b4e" : "#55e7d4";
    g.fillText(i % 2 ? "RISE   //   1V1" : "SKYHOOK", 256 + i * 512, 72);
  }
});
for (let i = 0; i < 4; i++) {
  let f = group(scene, 0, 0, 5);
  f.rotation.y = (i * PI) / 2;
  box(f, steel, 0, 0.33, -8, 16, 0.66, 0.12);
  panel(f, pic(boardAds), 0, 0.365, -7.93, 16, 0.61);
  panel(f, pic(wire), 0, 1.66, -8, 16, 2.04);
  for (let j = -8; j <= 8; j += 2) box(f, steel, j, 1.42, -8, 0.048, 2.84, 0.048);
  box(f, steel, 0, 2.72, -8, 16, 0.041, 0.046);
  box(f, i % 2 ? teal : rimMat, 0, 0.68, -7.93, 16, 0.027, 0.02);
  for (let s of [-1, 1]) {
    let x = 5.8 * s;
    box(f, steel, x, 2.86, -8, 0.086, 5.72, 0.1);
    box(f, steel, x, 5.77, -8, 1.24, 0.51, 0.12);
    for (let j = -2; j < 3; j++)
      for (let k of [-1, 1])
        box(f, white, x + j * 0.224, 5.77 + k * 0.11, -7.927, 0.198, 0.18, 0.04);
  }
}
box(scene, steel, 0, 1.83, -2.14, 0.18, 3.66, 0.19);
box(scene, steel, 0, 3.36, -1.28, 0.14, 0.16, 1.74);
rod(scene, steel, V(0, 2.37, -2.14), V(0, 3.36, -0.65), 0.058);
box(scene, mat(0x20637a), 0, 1, -2.12, 0.42, 2, 0.48);
const board = draw(768, 464, (g, w, h) => {
  g.fillStyle = "#b9e8ff48";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#112237";
  g.lineWidth = 23;
  g.strokeRect(0, 0, w, h);
  g.lineWidth = 9;
  g.strokeStyle = "#fff9ed";
  g.strokeRect(17, 17, w - 34, h - 34);
  g.strokeRect(260, 207, 248, 184);
});
panel(scene, pic(board), 0, 3.45, -0.391, 1.83, 1.11);
box(scene, steel, 0, 2.91, -0.39, 1.85, 0.055, 0.06);
box(scene, rimMat, 0, 3.05, -0.301, 0.14, 0.05, 0.22);
const rim = mesh(scene, new T.TorusGeometry(0.23, 0.015, 10, 52), rimMat, 0, 3.05, 0);
rim.rotation.x = PI / 2;
const net = group(scene, 0, 3.05, 0);
for (let i = 0; i < 14; i++) {
  const pt = (j, k) =>
    V(
      Math.sin((TAU * (j + 0.5 * k)) / 14) * (0.225 - 0.016 * k),
      -0.075 * k,
      Math.cos((TAU * (j + 0.5 * k)) / 14) * (0.225 - 0.016 * k),
    );
  for (let k = 0; k < 6; k++)
    for (let dir of [0, -1]) rod(net, white, pt(i, k), pt(i + dir, k + 1), 0.0032);
}
const shMap = draw(128, 128, (g) => {
  let a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  a.addColorStop(0, "#09142adc");
  a.addColorStop(0.55, "#05113169");
  a.addColorStop(1, "#0c153000");
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
});
function shadow(w, d) {
  let m = panel(scene, pic(shMap), 0, 0.007, 0, w, d);
  m.rotation.x = -PI / 2;
  return m;
}
