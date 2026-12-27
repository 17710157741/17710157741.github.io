"use strict";
const skin = mat(0x99533a),
  hair = mat(0x21182a),
  kit = mat(0xcd303e),
  dark = mat(0x142038),
  trim = mat(0xffdda1),
  shoe = mat(0xf8f8e9);
const playerSkin = mat(0xb36846),
  sleeve = mat(0x111217),
  silver = mat(0xbfc6ce),
  ice = mat(0xfafaff);
silver.metalness = 0.32;
silver.roughness = 0.38;
const ballMap = draw(1024, 512, (g, w, h) => {
  g.fillStyle = "#dd5412";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4)
    for (let x = 0; x < w; x += 4) {
      g.beginPath();
      g.arc(x + (y % 8 ? 2 : 0), y, 1.66, 0, TAU);
      g.fillStyle = rand() < 0.44 ? "#9e3214" : "#b8350f";
      g.fill();
      g.fillStyle = "#ffae5377";
      g.fillRect(x + (y % 8 ? 2 : 0), y - 1, 1.5, 1.2);
    }
  g.strokeStyle = "#241a20";
  g.lineWidth = 7;
  for (let fn of [
    (x) => 256,
    (x) => 256 + 159 * Math.sin((x * TAU) / w),
    (x) => 256 - 159 * Math.sin((x * TAU) / w),
  ]) {
    g.beginPath();
    for (let x = 0; x <= w; x++) g.lineTo(x, fn(x));
    g.stroke();
  }
  for (let x of [256, 768]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  g.fillStyle = "#2e1920";
  g.font = "italic 900 29px Arial";
  g.textAlign = "center";
  g.fillText("GOAT", 366, 212);
  g.font = "bold 11px Arial";
  g.fillText("S T R E E T", 366, 228);
});
const leather = new T.MeshStandardMaterial({
  map: ballMap,
  bumpMap: ballMap,
  bumpScale: 0.0018,
  roughness: 0.69,
});
const ball = mesh(scene, new T.SphereGeometry(0.12, 48, 32), leather);
const ballShadow = shadow(0.48, 0.38),
  cpuShadow = shadow(1.7, 0.92),
  longShadow = shadow(1.29, 2.4);
const cpu = group(scene),
  body = group(cpu),
  head = group(body, 0, 0.65, 0.046);
const trunk = tube(body, kit, 0.239, 0.176, 0.52, 0, 0.25, 0, 28);
trunk.scale.z = 0.676;
tube(body, dark, 0.19, 0.207, 0.22, 0, -0.02, 0).scale.z = 0.76;
tube(body, trim, 0.195, 0.195, 0.042, 0, 0.063, 0).scale.z = 0.776;
tube(body, skin, 0.082, 0.084, 0.162, 0, 0.51, 0);
tube(body, trim, 0.114, 0.11, 0.027, 0, 0.511, 0).scale.z = 0.88;
const number = draw(192, 212, (g, w, h) => {
  g.fillStyle = "#fff4ca";
  g.textAlign = "center";
  g.font = "900 33px Arial";
  g.fillText("WEST", 96, 39);
  g.font = "italic 900 148px Arial";
  g.fillText("07", 91, 168);
});
panel(body, pic(number), 0, 0.29, 0.166, 0.266, 0.295).rotation.x = 0.075;
oval(head, skin, 0, 0.005, 0.01, 0.147, 0.175, 0.136);
oval(head, skin, 0, -0.054, 0.046, 0.128, 0.115, 0.115);
oval(head, hair, 0, 0.099, -0.005, 0.177, 0.142, 0.159);
for (let i = 0; i < 34; i++) {
  let a = i * 2.4,
    r = 0.14 * Math.sqrt(i / 34);
  oval(
    head,
    hair,
    Math.cos(a) * r,
    0.154 + 0.065 * (1 - r / 0.14) + 0.02 * rand(),
    Math.sin(a) * r,
    0.055,
    0.057,
    0.055,
  );
}
tube(head, trim, 0.166, 0.163, 0.044, 0, 0.081, 0, 26).scale.z = 0.965;
oval(head, skin, 0, -0.054, 0.162, 0.024, 0.021, 0.017);
oval(head, hair, 0, -0.107, 0.145, 0.038, 0.006, 0.007);
const limbs = [];
for (let s of [-1, 1]) {
  oval(head, skin, s * 0.14, -0.024, 0.02, 0.026, 0.046, 0.028);
  oval(head, shoe, s * 0.056, -0.011, 0.141, 0.032, 0.018, 0.012);
  oval(head, hair, s * 0.056, -0.009, 0.152, 0.013, 0.018, 0.009);
  oval(head, white, s * 0.06, -0.005, 0.161, 0.004, 0.004, 0.003);
  oval(head, hair, s * 0.059, 0.023, 0.146, 0.046, 0.01, 0.01).rotation.z = s * 0.24;
  const arm = tube(cpu, skin, 0.053, 0.077, 1),
    fore = tube(cpu, skin, 0.038, 0.059, 1),
    palm = group(cpu);
  oval(palm, skin, 0, 0, 0, 0.064, 0.089, 0.039);
  for (let j = 0; j < 4; j++)
    oval(
      palm,
      skin,
      (j - 1.5) * 0.026,
      0.082,
      0.008,
      0.015,
      0.062 - Math.abs(j - 1.5) * 0.009,
      0.016,
    ).rotation.z = (1.5 - j) * 0.16;
  oval(palm, skin, -s * 0.058, 0.028, 0, 0.019, 0.051, 0.023).rotation.z = s * 0.53;
  const shoulder = oval(cpu, skin, 0, 0, 0, 0.082, 0.088, 0.083),
    elbow = oval(cpu, skin, 0, 0, 0, 0.058, 0.06, 0.06);
  const thigh = tube(cpu, dark, 0.112, 0.119, 1),
    shin = tube(cpu, skin, 0.051, 0.086, 1),
    sock = tube(cpu, shoe, 0.056, 0.073, 1),
    knee = oval(cpu, skin, 0, 0, 0, 0.085, 0.081, 0.083);
  const foot = group(cpu);
  oval(foot, shoe, 0, 0.077, 0.054, 0.084, 0.071, 0.168);
  oval(foot, dark, 0, 0.041, 0.054, 0.088, 0.04, 0.173);
  box(foot, kit, 0, 0.084, 0.115, 0.161, 0.029, 0.064);
  limbs.push({ s, arm, fore, palm, shoulder, elbow, thigh, shin, sock, knee, foot });
}
function pose(x, z, face, jump, stride, attack, lift, dribble, handSide) {
  cpu.position.set(x, jump, z);
  cpu.rotation.y = face;
  let hips = 0.945 + 0.067 * lift + 0.022 * Math.abs(stride) - 0.084 * (1 - attack) * (1 - lift);
  body.position.y = hips;
  body.rotation.x = 0.16 * (1 - lift);
  head.rotation.x = -0.19 - lift * 0.27;
  for (let { s, arm, fore, palm, shoulder, elbow, thigh, shin, sock, knee, foot } of limbs) {
    let hip = V(s * 0.113, hips, 0),
      ankle = V(
        s * (0.29 - 0.13 * lift),
        0.105 + 0.14 * Math.max(0, stride * s),
        s * (stride * 0.24 + 0.078) - 0.13 * jump,
      );
    let leg = V(s * 0.231, hips * 0.52, 0.162 + 0.11 * s * stride - 0.115 * lift);
    link(thigh, hip, leg);
    link(shin, leg, ankle);
    link(sock, leg.clone().lerp(ankle, 0.5), ankle);
    knee.position.copy(leg);
    foot.position.copy(ankle);
    foot.position.y -= 0.105;
    foot.rotation.y = s * 0.22;
    const a = V(0.224 * s, hips + 0.435, 0.066),
      e = V(s * (0.46 - 0.18 * lift), hips + 0.26 + 0.48 * lift, 0.214);
    let wrist = V(s * (0.672 - 0.42 * lift), hips + 0.405 + 0.665 * lift, 0.265);
    if (attack) {
      let on = s === handSide;
      wrist.set(
        s * mix(on ? 0.42 : 0.49, 0.118, lift),
        mix(on ? 1.27 - 0.37 * dribble : 1.04, 2.064, lift),
        mix(on ? 0.32 : 0.17, 0.37, lift),
      );
      e.set(
        s * (0.325 - 0.12 * lift),
        mix(1.23 - 0.13 * dribble, 1.745, lift),
        0.214 + 0.19 * lift,
      );
    }
    link(arm, a, e);
    link(fore, e, wrist);
    palm.position.copy(wrist);
    palm.rotation.set(attack ? (1 - lift) * 1.94 : 0.03, 0, -s * 0.3);
    elbow.position.copy(e);
    shoulder.position.copy(a);
  }
  cpuShadow.position.set(x, 0.01, z);
  longShadow.position.set(x + 0.53, 0.009, z + 0.54);
  longShadow.rotation.z = 0.72;
  cpuShadow.material.opacity = 1 - jump * 0.55;
  longShadow.material.opacity = 0.6;
}
// Both cameras use the same metre-scale shoulder, elbow, wrist and finger rig.
const upperLength = 0.414,
  lowerLength = 0.382,
  shoulderWidth = 0.49;
const armCloth = draw(256, 512, (g, w, h) => {
  g.fillStyle = "#191a1e";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = rand() < 0.5 ? "#ffffff0e" : "#0000001e";
    g.fillRect(rand() * w, rand() * h, 2, 4);
  }
  g.strokeStyle = "#36373d";
  g.lineWidth = 3;
  for (let x = 0; x < w; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 13, 300);
    g.lineTo(x + 12, h);
    g.stroke();
  }
  for (let y of [195, 238, 281]) {
    g.beginPath();
    g.moveTo(0, y - 57);
    g.lineTo(w / 2, y);
    g.lineTo(w, y - 57);
    g.lineWidth = y === 195 ? 12 : 5;
    g.strokeStyle = y === 195 ? "#bdc1c9" : "#757a82";
    g.stroke();
  }
});
const lowerFabric = new T.MeshStandardMaterial({ map: armCloth, roughness: 0.65 });
function createArms(parent) {
  const arms = [];
  for (let s of [-1, 1]) {
    const root = group(parent),
      hand = group(root);
    const upper = tube(root, playerSkin, 0.054, 0.074, 1),
      elbow = oval(root, sleeve, 0, 0, 0, 0.056, 0.056, 0.056);
    const arm = tube(root, lowerFabric, 0.039, 0.056, 1, 0, 0, 0, 24),
      band = tube(root, silver, 0.042, 0.044, 1),
      stripe = tube(root, ice, 0.041, 0.042, 1);
    const cuff = tube(root, sleeve, 0.056, 0.061, 1);
    const wristCap = oval(root, playerSkin, 0, 0, 0, 0.039, 0.036, 0.038);
    const fingers = [];
    oval(hand, playerSkin, 0, 0.03, 0, 0.055, 0.084, 0.03);
    oval(hand, playerSkin, -s * 0.028, 0.012, -0.008, 0.038, 0.06, 0.031);
    for (let j = 0; j < 4; j++) {
      const finger = group(hand, s * (j - 1.5) * 0.026, 0.082, 0);
      fingers.push(finger);
      finger.rotation.z = s * (1.55 - j) * 0.18;
      const r = 0.014 - (j === 3 ? 0.002 : 0),
        h = [0.09, 0.099, 0.088, 0.071][j];
      oval(finger, playerSkin, 0, 0.022, -0.007, r, 0.039, r).rotation.x = -0.29;
      oval(finger, playerSkin, 0, h * 0.72, -0.028, r * 0.93, h * 0.35, r * 0.95).rotation.x =
        -0.65;
    }
    oval(hand, playerSkin, -s * 0.064, 0.04, -0.03, 0.019, 0.062, 0.021).rotation.set(
      -0.86,
      0,
      s * 0.77,
    );
    arms.push({ root, s, hand, upper, arm, band, stripe, cuff, elbow, wristCap, fingers });
  }
  return arms;
}
const myHands = createArms(camera);
function solveArm(rig, shoulder, pole, grasp) {
  const { hand, arm, band, stripe, upper, elbow, cuff, wristCap, fingers } = rig;
  const wrist = V(0, -0.045, 0).applyEuler(hand.rotation).add(hand.position);
  let dir = wrist.clone().sub(shoulder);
  let reach = clamp(dir.length(), 0.082, upperLength + lowerLength - 0.0001);
  dir.normalize();
  let adjacent = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach);
  const height = Math.sqrt(Math.max(0, upperLength ** 2 - adjacent ** 2));
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const bend = elbow.position
    .copy(shoulder)
    .addScaledVector(dir, adjacent)
    .addScaledVector(pole, height);
  const end = shoulder.clone().addScaledVector(dir, reach);
  hand.position.add(end.clone().sub(wrist));
  wristCap.position.copy(end);
  link(upper, shoulder, bend);
  link(cuff, shoulder.clone().lerp(bend, 0.68), bend);
  link(arm, bend, end);
  const along = (u) => bend.clone().lerp(end, u);
  link(band, along(0.782), along(0.866));
  link(stripe, along(0.897), along(0.925));
  for (let i = 0; i < 4; i++) fingers[i].rotation.x = 0.15 - grasp * 0.4;
}
function hands(center, grip, action, side, guard, contact = null, w = 0, dribble = 0, follow = 0) {
  const f = Math.tan((camera.fov * PI) / 360),
    span = clamp(f * camera.aspect * 0.53, 0.21, 0.418);
  for (let rig of myHands) {
    const { s, hand } = rig;
    const on = s === side;
    const shoulder = V((s * shoulderWidth) / 2, -0.282, -0.045);
    const free = V(s * span, -0.48 * f * 0.72, -0.773);
    const target = V(s * 0.14, 0.16 * f, -0.803);
    const base = free.lerp(target, action);
    if (follow > 0) base.lerp(V(s * (on ? 0.152 : 0.246), 0.216 * f, -0.852), follow);
    if (guard) {
      base.x *= 1.08;
      if (contact && w > 0) {
        const point = contact.clone().multiplyScalar(0.815 / -contact.z);
        point.x += s * 0.077;
        point.y -= 0.036;
        base.lerp(point, w);
      }
    } else {
      const hold = center.clone().add(V(s * 0.095, on ? -0.074 : -0.026, 0.061));
      hold.y = Math.max(hold.y, -0.61 * f);
      if (dribble > 0 && on) hold.y += clamp(dribble * 8) * 0.111;
      base.lerp(hold, on ? grip : grip * clamp(action * 1.52));
    }
    hand.position.copy(base);
    let palmTurn = grip * (on ? 1 : action);
    hand.rotation.set(
      -0.27 - 0.44 * action - 0.86 * clamp(dribble * 4) * (on ? 1 : 0),
      -s * (0.28 + palmTurn * 0.73),
      s * (on ? 0.12 : 0.29),
    );
    if (follow > 0) hand.rotation.x -= follow * (on ? 1.52 : 0.48);
    if (guard) hand.rotation.set(-0.23, -s * 0.29, s * 0.13);
    solveArm(rig, shoulder, V(s * 0.83, -1, 0.27), palmTurn);
  }
}
