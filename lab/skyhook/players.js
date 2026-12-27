"use strict";
const skin = mat(0x99533a),
  hair = mat(0x21182a),
  kit = mat(0xcd303e),
  dark = mat(0x142038),
  trim = mat(0xffdda1),
  shoe = mat(0xf8f8e9);
const playerSkin = mat(0xb36846),
  sleeve = mat(0x0d2038);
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
  g.fillText("SKY", 366, 212);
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
const myHands = [];
for (let s of [-1, 1]) {
  let hand = group(camera),
    arm = tube(camera, sleeve, 0.046, 0.072, 1),
    band = tube(camera, teal, 0.049, 0.052, 1);
  oval(hand, playerSkin, 0, 0.03, 0, 0.055, 0.084, 0.03);
  oval(hand, playerSkin, -s * 0.028, 0.012, -0.008, 0.038, 0.06, 0.031);
  for (let j = 0; j < 4; j++) {
    const finger = group(hand, s * (j - 1.5) * 0.026, 0.082, 0);
    finger.rotation.z = s * (1.55 - j) * 0.18;
    const r = 0.014 - (j === 3 ? 0.002 : 0),
      h = [0.09, 0.099, 0.088, 0.071][j];
    oval(finger, playerSkin, 0, 0.022, -0.007, r, 0.039, r).rotation.x = -0.29;
    oval(finger, playerSkin, 0, h * 0.72, -0.028, r * 0.93, h * 0.35, r * 0.95).rotation.x = -0.65;
  }
  oval(hand, playerSkin, -s * 0.064, 0.04, -0.03, 0.019, 0.062, 0.021).rotation.set(
    -0.86,
    0,
    s * 0.77,
  );
  myHands.push({ s, hand, arm, band });
}
function hands(center, grip, action, side, guard) {
  const f = Math.tan((camera.fov * PI) / 360),
    rx = Math.min(0.497, f * camera.aspect * 0.4);
  for (let { s, hand, arm, band } of myHands) {
    let on = s === side;
    let free = V(s * rx * (1.18 - 0.8 * action), (-0.94 + 1.27 * action) * f * 0.54, -0.54);
    let base = V(s * rx, (-0.74 + 0.88 * action) * f * 0.62, -0.62);
    const hold = center.clone().add(V(s * 0.095, on ? -0.085 : -0.036, 0.068));
    if (!guard) {
      base.lerp(hold, on ? grip : grip * action);
      base.y = Math.max(base.y, -0.92 * f * 0.67);
    } else base.copy(free);
    hand.position.copy(base);
    hand.rotation.set(-0.29 - 0.5 * action, -s * (0.55 + grip * 0.42), s * (on ? 0.09 : 0.27));
    if (guard) hand.rotation.set(-0.21, -s * 0.22, s * 0.16);
    let wrist = V(0, -0.032, 0).applyEuler(hand.rotation).add(base);
    let origin = V(s * (0.21 + rx * 0.36), -0.39, -0.07);
    link(arm, origin, wrist);
    link(band, origin.clone().lerp(wrist, 0.79), origin.clone().lerp(wrist, 0.89));
  }
}
