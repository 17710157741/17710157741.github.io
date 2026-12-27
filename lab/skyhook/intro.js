"use strict";
// Dimensions belong to the fictional players. Both stand on y=0 for the comparison.
const HERO_HEIGHT = 2.27,
  RIVAL_HEIGHT = 1.83,
  EYE = 2.12;
const tall = group(scene, 0, 0, 7.04),
  uniform = group(tall),
  upperBody = group(uniform, 0, 1.176, 0);
const heroArms = createArms(tall);
const soleShadow = shadow(1.47, 0.72),
  castShadow = shadow(1.15, 2.7);
soleShadow.position.set(0, 0.01, 7.04);
castShadow.position.set(0.66, 0.009, 7.74);
castShadow.rotation.z = 0.74;
castShadow.material.opacity = 0.58;
function cloth(parent, material, rt, rb, y, h, depth) {
  const item = tube(parent, material, rt, rb, h, 0, y, 0, 36);
  item.scale.z = depth;
  return item;
}
const jersey = draw(1024, 512, (g, w, h) => {
  g.fillStyle = "#111217";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 512; y += 6)
    for (let x = 0; x < 1024; x += 6) {
      g.fillStyle = "#303038";
      g.fillRect(x + (y % 12) * 0.5, y, 2, 2);
    }
  for (let x of [256, 768]) {
    g.fillStyle = "#b1b8c5";
    g.beginPath();
    g.moveTo(x - 3, 0);
    g.lineTo(x + 65, h);
    g.lineTo(x - 65, h);
    g.fill();
    g.fillStyle = "#fcfeff";
    g.fillRect(x - 5, 0, 10, h);
  }
  g.strokeStyle = "#c1c6cf";
  g.lineWidth = 13;
  g.beginPath();
  g.moveTo(410, 0);
  g.lineTo(512, 68);
  g.lineTo(614, 0);
  g.stroke();
  g.textAlign = "center";
  for (let x of [0, 512, 1024]) {
    g.fillStyle = "#f8fafc";
    g.font = "italic 1000 65px Arial";
    g.fillText("ORBIT", x, 170);
    g.strokeStyle = "#f4f6fd";
    g.lineWidth = 7;
    g.fillStyle = "#a3aab7";
    g.font = "italic 1000 226px Arial";
    g.strokeText("32", x, 392);
    g.fillText("32", x, 392);
  }
});
const shirt = cloth(
  upperBody,
  new T.MeshStandardMaterial({ map: jersey }),
  0.255,
  0.183,
  0.334,
  0.655,
  0.671,
);
shirt.material = [shirt.material, sleeve, sleeve];
cloth(upperBody, silver, 0.185, 0.189, 0.03, 0.046, 0.738);
cloth(upperBody, sleeve, 0.197, 0.212, -0.065, 0.149, 0.761);
cloth(upperBody, playerSkin, 0.08, 0.096, 0.706, 0.157, 0.91);
cloth(upperBody, silver, 0.105, 0.116, 0.666, 0.02, 0.94);
const visage = group(upperBody, 0, 0.934, 0.017);
oval(visage, playerSkin, 0, -0.015, 0.001, 0.131, 0.163, 0.132);
oval(visage, playerSkin, 0, -0.077, 0.032, 0.112, 0.105, 0.111);
oval(visage, hair, 0, 0.059, -0.035, 0.134, 0.093, 0.132);
oval(visage, hair, 0, 0.046, -0.158, 0.085, 0.081, 0.082);
oval(visage, playerSkin, 0, -0.056, 0.139, 0.021, 0.023, 0.02);
oval(visage, hair, 0, -0.102, 0.13, 0.034, 0.005, 0.009);
const lens = mat(0x293147);
box(visage, silver, 0, -0.008, 0.144, 0.048, 0.015, 0.012);
for (let j = -4; j <= 4; j++) {
  let q = j / 4;
  oval(visage, hair, q * 0.109, 0.108 - q * q * 0.04, -0.003, 0.022, 0.045, 0.112 - 0.055 * q * q);
}

for (let s of [-1, 1]) {
  oval(visage, playerSkin, 0.128 * s, -0.033, -0.006, 0.026, 0.037, 0.023);
  oval(visage, silver, 0.054 * s, -0.01, 0.128, 0.059, 0.038, 0.024);
  oval(visage, lens, 0.054 * s, -0.01, 0.134, 0.054, 0.032, 0.023);
  oval(visage, ice, 0.055 * s, -0.008, 0.156, 0.016, 0.009, 0.003);
  oval(visage, hair, 0.052 * s, -0.008, 0.158, 0.0065, 0.008, 0.003);
  rod(visage, silver, V(s * 0.091, -0.012, 0.122), V(s * 0.131, 0.007, -0.021), 0.008);
  oval(upperBody, playerSkin, s * 0.235, 0.608, 0, 0.089, 0.088, 0.091);
  const piping = mesh(
    upperBody,
    new T.TorusGeometry(0.098, 0.007, 8, 36),
    silver,
    s * 0.209,
    0.556,
    0,
  );
  piping.rotation.y = PI / 2;
  piping.rotation.x = s * 0.33;
  piping.scale.set(1.01, 1.16, 1);
  const hip = V(s * 0.118, 1.156, 0),
    knee = V(s * 0.177, 0.606, 0.051 + s * 0.045);
  const ankle = V(s * 0.23, 0.111, s * 0.101);
  const leg = link(tube(uniform, playerSkin, 0.076, 0.094, 1), hip, knee);
  const hem = hip.clone().lerp(knee, 0.76);
  link(tube(uniform, sleeve, 0.118, 0.123, 1), hip, hem);
  link(
    tube(uniform, silver, 0.119, 0.12, 1),
    hip.clone().lerp(knee, 0.65),
    hip.clone().lerp(knee, 0.709),
  );
  link(tube(uniform, ice, 0.119, 0.12, 1), hip.clone().lerp(knee, 0.728), hem);
  oval(uniform, playerSkin, knee.x, knee.y, knee.z, 0.077, 0.081, 0.08);
  link(tube(uniform, playerSkin, 0.043, 0.074, 1), knee, ankle);
  link(tube(uniform, ice, 0.053, 0.065, 1), knee.clone().lerp(ankle, 0.484), ankle);
  for (let v of [0.51, 0.58])
    link(
      tube(uniform, sleeve, 0.066, 0.066, 1),
      knee.clone().lerp(ankle, v),
      knee.clone().lerp(ankle, v + 0.035),
    );
  let shoe = group(uniform, ankle.x, 0, ankle.z);
  shoe.rotation.y = 0.27 * s;
  oval(shoe, sleeve, 0, 0.036, 0.048, 0.086, 0.036, 0.18);
  oval(shoe, ice, 0, 0.074, 0.053, 0.079, 0.049, 0.169);
  oval(shoe, silver, 0, 0.109, -0.005, 0.074, 0.068, 0.096);
  oval(shoe, sleeve, 0, 0.119, 0.074, 0.047, 0.021, 0.088).rotation.x = 0.4;
  for (let j = 0; j < 4; j++)
    rod(
      shoe,
      ice,
      V(-0.041, 0.146 - j * 0.008, 0.038 + j * 0.021),
      V(0.041, 0.146 - j * 0.008, 0.038 + j * 0.021),
      0.004,
    );
}
const opening = $("#opening"),
  comparison = $("#comparison"),
  mainLabel = $("#heroHeight"),
  rivalLabel = $("#rivalHeight");
const curve = (n) => {
  n = clamp(n);
  return n * n * (3 - 2 * n);
};
const gameFov = () => clamp(72 / camera.aspect ** 0.46, 54, 91);
let intro = false,
  introStart = null;
function beginIntro() {
  reset();
  yawOffset = pitchOffset = 0;
  intro = true;
  introStart = null;
  document.body.classList.add("present");
  opening.hidden = false;
  tall.visible = soleShadow.visible = castShadow.visible = true;
  for (const a of myHands) a.root.visible = false;
  scene.add(ball);
}
function endIntro() {
  intro = false;
  tall.visible = soleShadow.visible = castShadow.visible = false;
  for (const a of myHands) a.root.visible = true;
  cpu.scale.setScalar(1);
  camera.fov = gameFov();
  camera.updateProjectionMatrix();
  opening.hidden = true;
  document.body.classList.remove("present");
  view(0);
  hud();
}
function placeTag(item, p) {
  p.project(camera);
  item.style.left = (p.x + 1) * 50 + "%";
  item.style.top = (1 - p.y) * 50 + "%";
}
function openingView(t) {
  if (t >= 5.45) {
    endIntro();
    return;
  }
  const wide = curve(t / 1.26),
    orbit = curve((t - 2.96) / 1.94),
    push = curve((t - 3.68) / 1.54);
  const settle = curve((t - 4.9) / 0.55);
  const turn = curve((t - 2.96) / 1.45);
  const gap = clamp(camera.aspect * 1.52, 1.47, 2.27);
  const mid = 7.04 - gap * 0.5,
    distBack = mix(camera.aspect < 0.93 ? 5.41 : 4.29, 6.17, wide);
  const crop = Math.max(3.69, (gap + 1.67) / camera.aspect);
  const angle = (1 - orbit) * PI * 0.5;
  camera.fov = mix((360 / PI) * Math.atan(crop / 12.34), gameFov(), curve((t - 3.4) / 1.84));
  camera.updateProjectionMatrix();
  const cx =
    distBack * Math.sin(angle) * (1 - push) + 0.69 * orbit * (1 - curve((t - 4.93) / 0.51));
  const cz = mix(mid + Math.cos(angle) * distBack, 7.04, push);
  camera.position.set(cx, 1.27 + 1.26 * orbit - 0.41 * curve((t - 5.15) / 0.3), cz);
  camera.lookAt(
    mix(0, bot.x * 0.135, orbit * (1 - push)),
    mix(1.16 + 0.285 * (1 - wide), 1.857, orbit) + 0.4 * push - 0.314 * settle,
    mix(mid, 4.14, orbit),
  );
  camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  const labelOpacity = curve((t - 0.79) / 0.45) * (1 - curve((t - 2.92) / 0.38));
  comparison.style.opacity = labelOpacity;
  $("#opening progress").value = t / 5.45;
  placeTag(mainLabel, V(0, HERO_HEIGHT + 0.052, 7.04));
  placeTag(rivalLabel, V(0, RIVAL_HEIGHT + 0.052, 7.04 - gap));
  const idle = 0.008 * Math.sin(3 * t);
  tall.rotation.y = mix(2.226, PI, turn);
  upperBody.position.y = 1.166 + idle;
  visage.rotation.y = mix(0.26, 0.061, turn);
  visage.rotation.x = 0.095 - 0.15 * turn;
  const walk = curve((t - 3.03) / 1.83);
  pose(
    -0.38 * walk,
    mix(7.04 - gap, 4.22, walk),
    mix(0.906, 0.134, walk),
    0,
    Math.sin(PI * walk * 4) * Math.sin(walk * PI),
    1 - walk,
    0.13 + 0.234 * walk,
    0.37,
    -1,
  );
  cpu.scale.setScalar(1);
  cpu.updateMatrixWorld(true);
  const cpuH = new T.Box3().setFromObject(head).max.y;
  cpu.scale.setScalar(mix(RIVAL_HEIGHT / cpuH, 1, walk));
  const bounce = clamp((t - 0.26) / 0.94);
  const dribble = (1 - Math.abs(2 * bounce - 1)) ** 2;
  let loc = V(-0.513, 1.429 + idle - 1.304 * dribble, 0.238);
  loc.lerp(V(-0.206, 1.842, 0.758), curve((t - 3.71) / 1.45));
  for (let a of heroArms) {
    const { hand, s } = a;
    if (s === -1) {
      hand.position.copy(loc).add(V(-0.062, 0.086, 0.008));
      hand.position.y = Math.max(0.96, hand.position.y);
      hand.rotation.set(2.11, -0.34, 0.62);
    } else {
      hand.position.set(0.344, 1.061 + idle, 0.2);
      hand.rotation.set(2.84, 0.22, -0.32);
      hand.position.lerp(loc.clone().add(V(0.134, 0, 0)), turn);
      hand.rotation.x -= turn * 1.9;
    }
    solveArm(a, V(0.245 * s, 1.784 + idle, 0), V(s, -0.29, -1), 0.68);
  }
  const ready = V(
    Math.min(0.283, Math.tan((gameFov() * PI) / 360) * camera.aspect * 0.364),
    -0.416 * Math.tan((gameFov() * PI) / 360) * 0.801 - 0.03,
    -0.801,
  );
  ball.position.copy(tall.localToWorld(loc)).lerp(camera.localToWorld(ready), settle ** 3);
  ballShadow.visible = true;
  ballShadow.position.set(ball.position.x, 0.012, ball.position.z);
  ballShadow.material.opacity = 0.68 * (1 - settle);
  uniform.visible = t < 5.2;
  visage.visible = t < 5.16;
  const blend = curve((t - 4.95) / 0.4);
  for (let a of heroArms) a.root.visible = t < 5.29;
  for (let a of myHands) a.root.visible = t >= 5.29;
  if (t > 4.95) {
    hands(camera.worldToLocal(ball.position.clone()), 1, 0, 1, false);
    for (const a of heroArms) {
      const target = myHands.find((r) => r.s === -a.s).hand;
      const to = tall.worldToLocal(target.getWorldPosition(V()));
      a.hand.position.lerp(to, blend);
      a.hand.quaternion.slerp(
        tall
          .getWorldQuaternion(new T.Quaternion())
          .invert()
          .multiply(target.getWorldQuaternion(new T.Quaternion())),
        blend,
      );
      solveArm(a, V(0.245 * a.s, 1.784 + idle, 0), V(a.s, -1, -0.27), a.s < 0 ? 1 : 0);
    }
  }
  ball.rotation.set(0.13 + dribble * 2, 0.24, 0.31);
}
$("#skip").onclick = () => {
  wake();
  endIntro();
};
$("#replay").onclick = beginIntro;
