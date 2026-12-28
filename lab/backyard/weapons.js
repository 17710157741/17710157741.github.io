"use strict";
// 武器模型使用独立的近景相机，切换横竖屏时保持手部比例。
const hands = new T.Scene(),
  eye = new T.PerspectiveCamera(54, 1, 0.01, 4);
const handLight = new T.DirectionalLight(0xffe6bc, 2.4);
handLight.position.set(-3, 4, 1);
hands.add(handLight, new T.HemisphereLight(0xfff5e1, 0x95684c, 1.8));
const handRig = group(hands),
  grip = group(rightArm, 0.09, -0.54, -0.245);
const brass = new T.MeshStandardMaterial({ color: 0xe8a948, metalness: 0.28, roughness: 0.36 }),
  ember = unlit(0x9dffdb),
  flightGold = unlit(0xffcb53);
const upAxis = V(0, 1, 0);
function stretchString(m, a, b) {
  m.position.copy(a).lerp(b, 0.5);
  m.scale.y = a.distanceTo(b);
  m.quaternion.setFromUnitVectors(upAxis, b.clone().sub(a).normalize());
}
function makeGear(parent, id, detail) {
  const g = group(parent),
    cord = [],
    loaded = group(g);
  const wood = 0x8b4721,
    wrap = 0x144841,
    dark = 0x4c291e;
  const stick = (a, b, r, c = wood) => bar(g, c, V(...a), V(...b), r, rod);
  function string(x, y, z) {
    const a = V(x, y, z),
      m = mesh(
        g,
        rod,
        id === 0 ? 0xffb636 : 0xffe3a8,
        0,
        0,
        0,
        id ? 0.0023 : 0.006,
        1,
        id ? 0.0023 : 0.006,
      );
    cord.push({ a, m });
  }
  stick([0, -0.165, 0], [0, -0.026, 0], 0.024, wrap);
  for (const y of [-0.164, -0.045]) stick([0, y, 0], [0, y + 0.016, 0], 0.027, brass);
  if (detail)
    for (let y = -0.14; y < -0.05; y += 0.014)
      stick([0, y, 0], [0, y + 0.005, 0], 0.0255, 0x287a61);
  if (id === 0) {
    stick([0, -0.05, 0], [0, 0.01, 0], 0.025);
    for (const s of [-1, 1]) {
      stick([0, -0.014, 0], [s * 0.085, 0.054, 0], 0.023);
      egg(g, wood, s * 0.085, 0.054, 0, 0.023);
      stick([s * 0.085, 0.054, 0], [s * 0.104, 0.145, 0], 0.021);
      stick([s * 0.097, 0.112, 0], [s * 0.103, 0.138, 0], 0.024, wrap);
      stick([s * 0.102, 0.138, 0], [s * 0.104, 0.148, 0], 0.024, brass);
      egg(g, brass, s * 0.104, 0.148, 0, 0.021, 0.01, 0.021);
      string(s * 0.101, 0.128, 0.004);
    }
    egg(g, brass, 0, 0.001, 0.02, 0.018, 0.018, 0.008);
    egg(g, wrap, 0, 0.001, 0.027, 0.011, 0.011, 0.005);
    egg(loaded, dark, 0, 0, 0.013, 0.043, 0.023, 0.009);
    egg(loaded, 0xb5b7a3, 0, 0, -0.004, 0.022);
  } else {
    const cross = id === 2;
    for (const s of [-1, 1]) {
      const limb = cross
        ? [
            [0, 0, -0.12],
            [s * 0.105, 0, -0.11],
            [s * 0.214, 0, -0.054],
            [s * 0.249, 0, -0.079],
          ]
        : [
            [0, -0.092, 0],
            [0, s * 0.164, -0.036],
            [0, s * 0.272, 0.009],
            [0, s * 0.36, 0.092],
            [0, s * 0.405, 0.075],
          ];
      for (let j = 1; j < limb.length; j++) {
        const a = limb[j - 1],
          b = limb[j],
          r = 0.022 - j * 0.003;
        stick(a, b, r, cross ? wrap : wood);
        egg(g, brass, ...b, r * 1.12);
        if (detail)
          stick([a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], 0.0035, cross ? ember : brass);
      }
      string(...limb.at(-1));
    }
    if (cross) {
      box(g, dark, 0, -0.032, 0.049, 0.075, 0.062, 0.5);
      box(g, brass, 0, -0.018, 0.034, 0.081, 0.013, 0.404);
      for (let s of [-1, 1]) box(g, wrap, s * 0.026, -0.004, 0.032, 0.018, 0.022, 0.416);
      for (let i = 0; i < 4; i++) box(g, brass, 0, -0.032, 0.176 + i * 0.03, 0.08, 0.066, 0.013);
      egg(g, ember, 0, 0.006, 0.246, 0.017, 0.013, 0.023);
    }
    const len = cross ? 0.47 : 0.58;
    bar(loaded, 0xb7773d, V(0, 0, -len), V(), 0.007, rod);
    bar(loaded, cross ? ember : brass, V(0, 0, -len), V(0, 0, -len - 0.063), 0.022, point);
    for (let i = 0; i < 3; i++) {
      let fin = group(loaded);
      fin.rotation.z = (i * tau) / 3;
      egg(fin, cross ? ember : 0xce5025, 0, 0.012, -0.056, 0.003, 0.013, 0.048);
    }
  }
  function draw(f) {
    const pos = loaded.position;
    pos.set(
      id === 0 ? -0.048 * f : id === 1 ? -0.024 : 0,
      id === 0 ? 0.128 - 0.041 * f : id === 1 ? 0.018 : 0.009,
      id === 0 ? 0.018 + 0.22 * f : id === 1 ? 0.093 + 0.206 * f : -0.069 + 0.226 * f,
    );
    for (let { a, m } of cord) stretchString(m, a, pos);
    loaded.visible = f > 0.14;
  }
  draw(0.65);
  return { g, draw };
}
const heldGear = rules.weapons.map((_, i) => makeGear(handRig, i, true));
const carriedGear = rules.weapons.map((_, i) => makeGear(grip, i, false));
grip.scale.setScalar(1.48);
grip.position.y -= 0.03;
// 护腕、手套、扣住握把的手指
bar(handRig, jacket, V(0.195, -0.32, 0.27), V(0.068, -0.15, 0.064), 0.074);
bar(handRig, 0x163e36, V(0.093, -0.183, 0.095), V(0.062, -0.14, 0.056), 0.067, rod);
bar(handRig, brass, V(0.081, -0.166, 0.081), V(0.075, -0.157, 0.072), 0.07, rod);
egg(handRig, 0x733e21, 0.043, -0.102, 0.021, 0.056, 0.065, 0.05);
for (let i = 0; i < 4; i++) {
  let finger = egg(
    handRig,
    0x92502a,
    -0.012,
    -0.062 - i * 0.025,
    0.016,
    0.034 - i * 0.002,
    0.015,
    0.025,
  );
  finger.rotation.z = -0.12;
}
egg(handRig, 0xb66c35, 0.016, -0.063, 0.043, 0.05, 0.021, 0.019).rotation.z = 0.39;

let firstPerson = false,
  viewBlend = 0,
  backStep = 0;
function weaponRank() {
  return rules.weapons.filter((w) => w.unlock <= state.skill).length - 1;
}
function showGear() {
  const next = rules.weapons[weaponRank() + 1],
    name = rules.weapons[state.gear].name;
  $("weapon").innerHTML =
    name + "<small>" + (next ? state.skill + " / " + next.unlock : "已满级") + "</small>";
  $("weapon").title = next ? "下一级 · " + next.name : "点击换武器";
  for (let i = 0; i < heldGear.length; i++)
    heldGear[i].g.visible = carriedGear[i].g.visible = i === state.gear;
}
function train(n = 1) {
  const old = weaponRank();
  if (old === rules.weapons.length - 1) return;
  state.skill = Math.min(rules.weapons.at(-1).unlock, state.skill + n);
  if (weaponRank() > old) {
    state.gear = weaponRank();
    msg("解锁并装备 · " + rules.weapons[state.gear].name, 3);
    [440, 660, 880].forEach((f, i) => sound(f, f * 1.06, 0.21, 0.12, "sine", i * 0.102));
  }
  save();
  showGear();
}
function swapWeapon() {
  if (paused || mode !== "game") return;
  wake();
  const rank = weaponRank();
  if (!rank) {
    msg("再获 " + (rules.weapons[1].unlock - state.skill) + " 点熟练度解锁藤木弓");
    return;
  }
  state.gear = (state.gear + 1) % (rank + 1);
  showGear();
  save();
  sound(260, 620, 0.1, 0.1, "triangle");
  msg("已装备 · " + rules.weapons[state.gear].name, 1.1);
}
function changeView(first) {
  held = null;
  firstPerson = first;
  $("perspective").textContent = first ? "第三人称" : "第一人称";
}
function switchView() {
  if (paused || mode !== "game") return;
  wake();
  unfocus();
  if (selected >= 0) choose(selected);
  changeView(!firstPerson);
  sound(340, firstPerson ? 740 : 180, 0.18, 0.09, "triangle");
  msg(firstPerson ? "按住敌人连射 · 点空地移动" : "点守院人进入第一人称", 2);
}
const picker = new T.Raycaster();
function pickedGardener(x, y) {
  if (!hero.visible || firstPerson || raised > 0.1) return false;
  picker.setFromCamera(new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight), cam);
  return picker.intersectObject(hero, true).some(({ object }) => {
    if (object.material.transparent) return false;
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  });
}
function drawHands(t) {
  const r = $("reticle");
  r.hidden = viewBlend < 0.9 || mode !== "game";
  grip.rotation.set(-rightArm.rotation.x + 0.15, 0, -0.24);
  if (viewBlend < 0.5) return;
  const aspect = cam.aspect,
    id = state.gear;
  eye.aspect = aspect;
  eye.updateProjectionMatrix();
  const f = sat(1 - sling / rules.weapons[id].rate);
  const draw = f < 0.1 ? 1 - f * 10 : T.MathUtils.smoothstep(f, 0.1, 0.91);
  heldGear[id].draw(draw);
  const size = Math.min(1, aspect * 1.32);
  const lift = sat((viewBlend - 0.5) * 2);
  const x = Math.min(0.29, 0.176 * aspect) * (id === 2 ? 0.63 : 1);
  const tx = held === null ? 0.5 : aimX / innerWidth,
    ty = held === null ? 0.5 : aimY / innerHeight;
  handRig.position.set(
    x + 0.007 * Math.sin(t * 1.9) + (tx - 0.5) * 0.045,
    -0.16 -
      0.042 * (1 - size) +
      0.006 * Math.sin(t * 2.7) +
      heroShot * 0.035 -
      (1 - lift) * 0.62 +
      (0.5 - ty) * 0.054,
    -0.8 + heroShot * 0.07,
  );
  handRig.scale.setScalar(size);
  handRig.rotation.set(
    (id === 0 ? -0.14 : 0.04) + heroShot * 0.18 + (0.5 - ty) * 0.32,
    x * 0.75 + (0.5 - tx) * 0.65,
    id === 2 ? -0.038 : id === 1 ? -0.24 : -0.15,
  );
  r.style.left = tx * 100 + "%";
  r.style.top = ty * 100 + "%";
  r.style.width = r.style.height = 21 + heroShot * 16 + "px";
  render.autoClear = false;
  render.clearDepth();
  render.render(hands, eye);
  render.autoClear = true;
}
$("perspective").onclick = switchView;
$("weapon").onclick = swapWeapon;
