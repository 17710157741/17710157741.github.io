"use strict";
const cocoa = "#a34519",
  darkChoc = "#622408",
  vanilla = "#ffd85a",
  tangerine = "#ff7029",
  fur = "#676683";
function swirl(p, c = cocoa, face = true) {
  const o = G(p);
  oval(o, c, 0, 0.205, 0, 0.569, 0.223, 0.521);
  oval(o, c, -0.03, 0.44, 0, 0.446, 0.223, 0.425).rotation.z = 0.082;
  oval(o, c, 0.01, 0.64, 0, 0.312, 0.194, 0.298).rotation.z = -0.109;
  oval(o, c, -0.032, 0.811, 0, 0.154, 0.231, 0.159).rotation.z = 0.565;
  oval(o, c, -0.144, 0.933, 0, 0.099, 0.156, 0.096).rotation.z = 1.04;
  if (face) {
    for (let s of [-1, 1]) {
      oval(o, paper, s * 0.157, 0.418, 0.407, 0.096, 0.127, 0.046);
      oval(o, ink, s * 0.157, 0.413, 0.444, 0.049, 0.072, 0.022);
      oval(o, paper, s * 0.142, 0.449, 0.467, 0.014);
    }
    line3(
      o,
      darkChoc,
      [
        [-0.093, 0.261, 0.522],
        [0, 0.21, 0.537],
        [0.09, 0.261, 0.522],
      ],
      0.024,
    );
  }
  return o;
}
function roll(p) {
  const o = G(p);
  cyl(o, paper, 0, 0, 0, 0.42, 0.42, 0.681);
  ring(o, "#efdad0", 0, 0.346, 0, 0.162, 0.042).rotation.x = PI / 2;
  cyl(o, "#854427", 0, 0.345, 0, 0.142, 0.142, 0.014);
  box(o, cream, 0.411, -0.073, 0.241, 0.021, 0.67, 0.614).rotation.y = -0.12;
  return o;
}
function plunge(p) {
  let o = G(p);
  cyl(o, "#d9893b", 0, 0.334, 0, 0.053, 0.058, 0.909);
  oval(o, "#ffe090", 0, 0.79, 0, 0.062, 0.047, 0.062);
  cyl(o, red, 0, -0.053, 0, 0.109, 0.385, 0.39);
  cyl(o, "#a72334", 0, -0.243, 0, 0.416, 0.416, 0.096);
  ring(o, red, 0, -0.198, 0, 0.395, 0.044).rotation.x = PI / 2;
  return o;
}
function rocket(p) {
  const a = G(p);
  cyl(a, red, 0, -0.26, 0, 0.275, 0.312, 0.4);
  cyl(a, vanilla, 0, -0.25, 0, 0.287, 0.298, 0.103);
  let top = swirl(a);
  top.position.y = -0.12;
  top.scale.setScalar(0.68);
  for (let s of [-1, 1])
    box(a, red, s * 0.31, -0.34, 0, 0.16, 0.3, 0.117, 0.05).rotation.z = s * 0.48;
  oval(a, tangerine, 0, -0.665, 0, 0.198, 0.398, 0.224);
  oval(a, vanilla, 0, -0.635, 0.069, 0.151, 0.28, 0.211);
  return a;
}
const hero = G(world),
  cart = G(hero),
  pilot = G(cart, 0, 1.26, -0.1),
  mask = G(pilot, 0, 0.747, 0.025),
  ears = [],
  wheels = [];
const hShadow = shadow(world, 0, 0, 3.54, 2.14, 0.68);
box(cart, "#167277", 0, 0.39, 0, 1.67, 0.334, 1.61, 0.14);
box(cart, mint, 0, 0.565, 0, 1.823, 0.157, 1.666, 0.072);
for (let s of [-1, 1]) {
  for (let j of [-1, 1]) {
    let wheel = G(cart, s * 0.747, 0.343, j * 0.493);
    cyl(wheel, ink, 0, 0, 0, 0.346, 0.346, 0.22).rotation.z = PI / 2;
    cyl(wheel, gold, s * 0.124, 0, 0, 0.227, 0.227, 0.062).rotation.z = PI / 2;
    cyl(wheel, navy, s * 0.17, 0, 0, 0.078, 0.078, 0.036, 6).rotation.z = PI / 2;
    wheels.push(wheel);
  }
}
box(cart, "#fefffa", 0, 1.19, -0.661, 1.47, 1.189, 0.551, 0.113);
box(cart, "#b3e1ec", 0, 1.805, -0.661, 1.522, 0.126, 0.599, 0.048);
oval(cart, paper, 0, 1.053, 0.091, 0.863, 0.614, 0.937);
let seat = ring(cart, "#37d5bb", 0, 1.352, 0.091, 0.777, 0.103);
seat.rotation.x = PI / 2;
seat.scale.y = 1.087;
oval(pilot, mint, 0, 0.312, 0, 0.458, 0.516, 0.406);
oval(pilot, cream, 0, 0.252, 0.32, 0.281, 0.321, 0.143);
oval(mask, fur, 0, 0.178, 0.014, 0.61, 0.523, 0.506);
for (let s of [-1, 1]) {
  let ear = G(mask, s * 0.461, 0.51, 0);
  ear.rotation.z = -s * 0.51;
  ears.push(ear);
  oval(ear, ink, 0, 0.06, 0, 0.194, 0.279, 0.135);
  oval(ear, "#ffb197", 0, 0.056, 0.076, 0.124, 0.189, 0.088);
  oval(mask, ink, s * 0.266, 0.17, 0.395, 0.248, 0.18, 0.124).rotation.z = -s * 0.25;
  oval(mask, paper, s * 0.217, 0.209, 0.496, 0.121, 0.133, 0.066);
  oval(mask, ink, s * 0.191, 0.22, 0.555, 0.077, 0.096, 0.039);
  oval(mask, paper, s * 0.165, 0.262, 0.588, 0.023);
  oval(mask, cream, s * 0.097, 0.001, 0.49, 0.181, 0.126, 0.111);
  oval(mask, "#ff927a", s * 0.399, 0.034, 0.441, 0.081, 0.036, 0.027);
  rod(pilot, fur, V(s * 0.36, 0.478, 0.094), V(s * 0.489, 0.174, 0.521), 0.12);
  oval(pilot, gold, s * 0.49, 0.185, 0.529, 0.145, 0.154, 0.167);
}
oval(mask, ink, 0, 0.053, 0.602, 0.089, 0.059, 0.049);
oval(mask, "#fff6d8", -0.02, 0.081, 0.64, 0.023, 0.013, 0.013);
oval(mask, "#572541", 0, -0.089, 0.523, 0.088, 0.069, 0.052);
oval(mask, "#fc5d65", 0, -0.111, 0.556, 0.071, 0.032, 0.029);
oval(mask, gold, 0, 0.471, 0, 0.622, 0.291, 0.517);
oval(mask, tangerine, 0.012, 0.401, 0.286, 0.601, 0.062, 0.436);
box(mask, tangerine, 0, 0.624, 0, 0.104, 0.312, 0.896, 0.051);
ring(mask, cream, 0, 0.572, 0.512, 0.125, 0.02);
oval(mask, ink, 0, 0.572, 0.507, 0.126, 0.128, 0.021);
lettering(mask, "R", "#ffffff", 0, 0.568, 0.539, 0.17, 0.175, 151);
for (let i = 0; i < 8; i++) {
  oval(
    cart,
    i % 2 ? ink : fur,
    -0.72 - i * 0.124,
    1.08 + i * 0.094,
    -0.322,
    0.196,
    0.181 + i * 0.007,
    0.164,
  );
}
const turret = G(cart, 0, 1.165, 0.677);
for (let [z, r, h, c] of [
  [0.06, 0.428, 0.6, mint],
  [0.446, 0.345, 0.581, gold],
  [0.721, 0.391, 0.181, tangerine],
  [0.854, 0.422, 0.161, ink],
  [0.946, 0.312, 0.032, darkChoc],
]) {
  cyl(turret, c, 0, 0, z, r, r, h).rotation.x = PI / 2;
}
const ammo = swirl(turret);
ammo.position.set(0, 0.01, 1.225);
ammo.scale.setScalar(0.479);
ammo.rotation.x = PI / 2;
for (let s of [-1, 1]) {
  cyl(turret, "#178b96", s * 0.398, 0, 0.08, 0.23, 0.23, 0.147).rotation.z = PI / 2;
  cyl(turret, vanilla, s * 0.473, 0, 0.08, 0.112, 0.112, 0.034, 6).rotation.z = PI / 2;
}
const boss = G(world),
  chair = G(boss),
  seatBody = G(chair, 0, 1.001, 0),
  tv = G(seatBody, 0, 1.31, 0);
const bShadow = shadow(world, 0, 0, 3.32, 1.92, 0.67);
cyl(chair, metal, 0, 0.58, 0, 0.09, 0.119, 0.82);
for (let i = 0; i < 5; i++) {
  let ang = (i * TAU) / 5,
    x = 0.714 * Math.sin(ang),
    z = 0.714 * Math.cos(ang);
  rod(chair, ink, V(0, 0.29, 0), V(x, 0.158, z), 0.075);
  oval(chair, ink, x, 0.115, z, 0.105, 0.122, 0.103);
}
box(chair, "#48365c", 0, 0.91, -0.071, 1.474, 0.234, 1.17, 0.102);
box(chair, "#372650", 0, 1.524, -0.529, 1.466, 1.484, 0.224, 0.111).rotation.x = -0.17;
box(seatBody, navy, 0, 0.447, 0, 1.116, 1.066, 0.71, 0.24);
box(seatBody, paper, 0, 0.49, 0.312, 0.519, 0.865, 0.113, 0.054);
for (let s of [-1, 1]) {
  let lapel = box(seatBody, "#405281", 0.285 * s, 0.53, 0.352, 0.222, 0.869, 0.092, 0.03);
  lapel.rotation.z = -s * 0.34;
  oval(seatBody, navy, s * 0.318, 0.061, 0.335, 0.245, 0.21, 0.497);
  rod(seatBody, navy, V(s * 0.345, 0.059, 0.584), V(s * 0.363, -0.582, 0.706), 0.167);
  oval(seatBody, ink, s * 0.363, -0.59, 0.841, 0.234, 0.18, 0.337);
  box(seatBody, "#f8cb7d", s * 0.363, -0.566, 0.941, 0.383, 0.082, 0.084, 0.026);
}
const tie = G(seatBody, 0, 0.794, 0.437);
box(tie, red, 0, -0.345, 0, 0.166, 0.612, 0.072, 0.036);
box(tie, red, 0, -0.62, 0, 0.134, 0.134, 0.066, 0.027).rotation.z = PI / 4;
box(tie, "#d22745", 0, -0.04, 0.01, 0.196, 0.166, 0.113, 0.044);
box(tv, ink, 0, 0.153, 0, 1.884, 1.429, 1.214, 0.22);
box(tv, "#8e9dc4", 0, 0.16, 0.105, 1.893, 1.407, 1.108, 0.215);
box(tv, "#232040", 0, 0.196, 0.572, 1.693, 1.149, 0.293, 0.143);
const screen = box(tv, flat(0x30294b), 0, 0.211, 0.68, 1.521, 0.97, 0.139, 0.069);
const face = G(tv, 0, 0.184, 0.768),
  eyes = [],
  arms = [];
const glow = flat(0xffdf7e),
  danger = flat(0xff5655),
  aqua = flat(0x62ffe4);
for (let s of [-1, 1]) {
  let eye = G(face, s * 0.338, 0.094, 0);
  let bar = box(eye, glow, 0, 0, 0, 0.142, 0.293, 0.028, 0.014);
  let brow = box(eye, glow, 0, 0.196, 0.006, 0.374, 0.076, 0.034, 0.016);
  let cross = G(eye);
  for (let i of [-1, 1])
    box(cross, danger, 0, 0, 0, 0.338, 0.076, 0.033, 0.015).rotation.z = i * 0.78;
  eyes.push({ eye, bar, brow, cross, s });
  let arm = G(seatBody, s * 0.492, 0.738, 0);
  arms.push({ s, arm });
  rod(arm, navy, V(), V(s * 0.193, -0.447, 0.05), 0.148);
  rod(arm, navy, V(s * 0.193, -0.447, 0.05), V(s * 0.235, -0.487, 0.43), 0.125);
  rod(arm, paper, V(s * 0.235, -0.487, 0.43), V(s * 0.247, -0.495, 0.507), 0.124);
  oval(arm, metal, s * 0.247, -0.501, 0.617, 0.158, 0.15, 0.167);
  oval(arm, paper, s * 0.157, -0.433, 0.67, 0.077, 0.081, 0.091);
  box(chair, "#2d284b", s * 0.709, 1.093, 0.053, 0.187, 0.091, 0.91, 0.042);
  box(chair, ink, s * 0.709, 0.997, 0.02, 0.082, 0.212, 0.084, 0.04);
  rod(tv, ink, V(s * 0.149, 0.77, 0), V(s * 0.439, 1.231, -0.053), 0.026);
  oval(tv, red, s * 0.439, 1.231, -0.053, 0.071);
  for (let j = 0; j < 4; j++) box(tv, ink, s * 0.948, 0.136 + j * 0.11, 0.03, 0.021, 0.051, 0.435);
}
const mouth = oval(face, glow, 0, -0.216, 0, 0.176, 0.034, 0.023);
const moustache = G(tv, 0, 0.055, 0.806);
for (let s of [-1, 1]) {
  oval(moustache, "#120d26", 0.174 * s, 0, 0, 0.203, 0.07, 0.092).rotation.z = -0.31 * s;
  line3(
    moustache,
    "#120d26",
    [
      [s * 0.21, -0.03, 0],
      [s * 0.377, -0.053, 0],
      [s * 0.49, 0.039, 0],
    ],
    0.04,
  );
}
const crown = G(tv, 0, 0.854, 0.132);
cyl(crown, gold, 0, 0.096, 0, 0.28, 0.223, 0.204);
for (let i = 0; i < 6; i++) {
  let a = (i * TAU) / 6,
    x = 0.238 * Math.cos(a),
    z = 0.238 * Math.sin(a);
  cyl(crown, gold, x, 0.231, z, 0.016, 0.119, 0.187, 6);
  oval(crown, vanilla, x, 0.333, z, 0.047);
}
oval(crown, red, 0, 0.113, 0.267, 0.056);
lettering(tv, "B O S S", "#202e4c", 0, -0.452, 0.678, 0.568, 0.094, 145);
const sticky = G(tv),
  hat = swirl(sticky);
hat.scale.setScalar(0.65);
hat.position.set(0.03, 0.81, 0.194);
const suction = plunge(sticky);
suction.scale.setScalar(0.91);
suction.position.set(-0.243, 0.244, 1.027);
suction.rotation.x = 1.34;
const bandage = G(sticky);
for (let i = 0; i < 6; i++)
  box(
    bandage,
    i % 2 ? paper : "#f3e7d0",
    0,
    -0.342 + i * 0.195,
    0.117,
    1.96,
    0.237,
    1.41,
    0.112,
  ).rotation.z = i % 2 ? 0.073 : -0.06;
const splats = G(sticky);
function resetProps() {
  for (let obj of [hat, suction, bandage]) obj.visible = false;
  splats.clear();
}
resetProps();
function mark(color = cocoa, scale = 1) {
  const blob = G(
    splats,
    (Math.random() > 0.5 ? 1 : -1) * (0.33 + Math.random() * 0.37),
    -0.22 + 0.88 * Math.random(),
    0.817 + splats.children.length * 0.009,
  );
  blob.scale.setScalar(scale);
  oval(blob, color, 0, 0, 0, 0.19, 0.162, 0.047);
  for (let j = 0; j < 8; j++) {
    let a = j * 2.39;
    oval(
      blob,
      color,
      0.154 * Math.sin(a),
      0.141 * Math.cos(a),
      0,
      0.056,
      0.066 + Math.random() * 0.123,
      0.024,
    ).rotation.z = -a;
  }
  oval(blob, color, 0, -0.183, 0, 0.047, 0.224, 0.041);
  if (splats.children.length > 6) splats.remove(splats.children[0]);
}
