"use strict";
// 近景只含武器。镜头和场景分开渲染，以免武器穿进门廊。
const weaponScene = new T.Scene(),
  eye = new T.PerspectiveCamera(54, 1, 0.01, 4);
const keyLight = new T.DirectionalLight(0xffe6bc, 2.55),
  edgeLight = new T.DirectionalLight(0xffdda3, 2.2);
keyLight.position.set(-3, 4, 1);
edgeLight.position.set(1, 2, -2);
weaponScene.add(keyLight, edgeLight, new T.HemisphereLight(0xcfdff4, 0x95684c, 1.3));
const weaponRig = group(weaponScene),
  grip = group(rightArm, 0.09, -0.54, -0.245);
const brass = new T.MeshPhongMaterial({
    ...surfaces.metal,
    color: 0xe6b569,
    specular: 0xffe1ae,
    shininess: 27,
    bumpScale: 0.0011,
  }),
  walnut = new T.MeshStandardMaterial({
    ...surfaces.grain,
    bumpScale: 0.0018,
    color: 0xb4723f,
    roughness: 0.48,
  }),
  leather = new T.MeshStandardMaterial({
    ...surfaces.hide,
    bumpScale: 0.0016,
    color: 0x68422c,
    roughness: 0.72,
  }),
  greenHide = new T.MeshStandardMaterial({
    ...surfaces.hide,
    bumpScale: 0.0013,
    color: 0x254837,
    roughness: 0.74,
  }),
  steel = new T.MeshPhongMaterial({
    ...surfaces.metal,
    color: 0x626461,
    specular: 0xc2d5ee,
    shininess: 45,
    bumpScale: 0.0009,
  }),
  ember = unlit(0x9dffdb),
  flightGold = unlit(0xffcb53);
function limbShape(p, vertices, radii, material, ratio = 1) {
  const path = new T.CatmullRomCurve3(vertices.map((v) => V(...v)));
  const geo = new T.TubeGeometry(path, 30, 1, 16, false),
    pos = geo.attributes.position;
  for (let j = 0; j <= 30; j++) {
    const t = j / 30,
      center = path.getPointAt(t),
      k = t * (radii.length - 1),
      index = Math.min(radii.length - 2, Math.floor(k));
    const radius = mix(radii[index], radii[index + 1], k - index);
    for (let i = 0; i <= 16; i++) {
      const n = j * 17 + i,
        offset = V().fromBufferAttribute(pos, n).sub(center).multiplyScalar(radius);
      offset.z *= ratio;
      pos.setXYZ(n, center.x + offset.x, center.y + offset.y, center.z + offset.z);
    }
  }
  geo.computeVertexNormals();
  return mesh(p, geo, material);
}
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
  const wood = walnut,
    wrap = greenHide,
    dark = leather;
  const stick = (a, b, r, c = wood) => bar(g, c, V(...a), V(...b), r, rod);
  function string(x, y, z) {
    const a = V(x, y, z),
      m = mesh(
        g,
        rod,
        id === 0 ? 0xd79c4f : 0xede2c5,
        0,
        0,
        0,
        id ? 0.0023 : 0.006,
        1,
        id ? 0.0023 : 0.006,
      );
    cord.push({ a, m });
  }
  if (id !== 2 || !detail) {
    const butt = detail ? -0.45 : -0.165;
    stick([0, butt, 0], [0, -0.026, 0], 0.024, wrap);
    for (const y of [butt, -0.045]) stick([0, y, 0], [0, y + 0.013, 0], 0.027, brass);
    if (detail) {
      for (let i = 0; i < 15; i++) {
        const y = -0.05 - 0.019 * i;
        stick([-0.001, y, 0], [0.001, y - 0.018, 0], 0.0255, i % 3 ? greenHide : leather);
      }
      for (let y of [-0.055, -0.142, -0.152, -0.248])
        stick([0, y, 0], [0, y + 0.003, 0], 0.027, brass);
    }
  }
  if (id === 0) {
    stick([0, -0.05, 0], [0, 0.01, 0], 0.025);
    for (const s of [-1, 1]) {
      limbShape(
        g,
        [
          [0, -0.026, 0],
          [s * 0.022, 0.002, 0],
          [s * 0.073, 0.041, 0],
          [s * 0.093, 0.079, 0],
          [s * 0.104, 0.145, 0],
        ],
        [0.018, 0.025, 0.02, 0.017, 0.021],
        wood,
        0.87,
      );
      if (detail)
        for (let k = 0; k < 4; k++) {
          let a = V(s * (0.096 + k * 0.001), 0.091 + k * 0.005, 0);
          bar(
            g,
            k % 2 ? leather : brass,
            a,
            a.clone().add(V(s * 0.001, 0.004, 0)),
            0.019 + k * 0.0006,
            rod,
          );
        }
      stick([s * 0.097, 0.112, 0], [s * 0.103, 0.138, 0], 0.024, wrap);
      stick([s * 0.102, 0.138, 0], [s * 0.104, 0.148, 0], 0.024, brass);
      egg(g, brass, s * 0.104, 0.148, 0, 0.021, 0.01, 0.021);
      string(s * 0.101, 0.128, 0.004);
    }
    egg(g, brass, 0, 0.001, 0.02, 0.018, 0.018, 0.008);
    egg(g, steel, 0, 0.001, 0.027, 0.011, 0.011, 0.005);
    box(g, brass, 0, 0.001, 0.032, 0.011, 0.002, 0.001).rotation.z = 0.51;
    egg(loaded, dark, 0, 0, 0.013, 0.043, 0.023, 0.009);
    egg(loaded, steel, 0, 0, -0.004, 0.022);
    if (detail)
      for (const s of [-1, 1]) {
        egg(loaded, brass, s * 0.03, 0, 0.019, 0.0046, 0.0046, 0.002);
        for (let j = -2; j < 3; j++)
          box(
            loaded,
            0xcead7a,
            0.009 * j,
            s * (0.015 - 0.00062 * j * j),
            0.02 - 0.00028 * j * j,
            0.005,
            0.0015,
            0.0014,
          );
      }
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
      limbShape(
        g,
        limb,
        cross ? [0.024, 0.02, 0.013, 0.008] : [0.021, 0.019, 0.015, 0.011, 0.005],
        cross ? steel : wood,
        0.73,
      );
      const tip = limb.at(-1);
      egg(g, brass, ...tip, 0.009);
      if (detail) {
        const edge = limb.map(([x, y, z], i) => [x, y, z + 0.014 - 0.003 * i]);
        limbShape(g, edge, [0.0035, 0.002, 0.0015], brass);
      }
      string(...limb.at(-1));
    }
    if (cross) {
      box(g, wood, 0, -0.032, 0.049, 0.075, 0.062, 0.5);
      if (detail) {
        limbShape(
          g,
          [
            [0, -0.03, 0.168],
            [0, -0.04, 0.28],
            [0, -0.064, 0.4],
            [0, -0.094, 0.53],
          ],
          [0.036, 0.039, 0.037, 0.046],
          wood,
        );
        for (let i = 0; i < 7; i++) {
          const z = 0.31 + i * 0.014;
          bar(
            g,
            i % 3 ? leather : brass,
            V(0, -0.046 - i * 0.003, z),
            V(0, -0.049 - i * 0.003, z + 0.013),
            0.04,
            rod,
          );
        }
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++) egg(g, brass, s * 0.036, -0.02, -0.102 + i * 0.064, 0.006);
      }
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
const heldGear = rules.weapons.map((_, i) => makeGear(weaponRig, i, true));
const carriedGear = rules.weapons.map((_, i) => makeGear(grip, i, false));
grip.scale.setScalar(1.48);
grip.position.y -= 0.03;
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
function drawWeapon(t) {
  const r = $("reticle");
  r.hidden = viewBlend < 0.9 || mode !== "game";
  grip.rotation.set(-rightArm.rotation.x + 0.15, 0, -0.24);
  if (viewBlend < 0.5) return;
  const aspect = cam.aspect,
    id = state.gear;
  keyLight.color.copy(light.color);
  keyLight.intensity = light.intensity * 0.9;
  edgeLight.color.copy(hemi.color);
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
  weaponRig.position.set(
    x + 0.007 * Math.sin(t * 1.9) + (tx - 0.5) * 0.045,
    (id === 0 ? -0.193 : -0.158) -
      0.042 * (1 - size) +
      0.006 * Math.sin(t * 2.7) +
      heroShot * 0.035 -
      (1 - lift) * 0.62 +
      (0.5 - ty) * 0.054,
    -0.8 + heroShot * 0.07,
  );
  weaponRig.scale.setScalar(size);
  weaponRig.rotation.set(
    (id === 0 ? -0.14 : 0.04) + heroShot * 0.18 + (0.5 - ty) * 0.32,
    x * 0.75 + (0.5 - tx) * 0.65,
    id === 2 ? -0.038 : id === 1 ? -0.24 : -0.15,
  );
  r.style.left = tx * 100 + "%";
  r.style.top = ty * 100 + "%";
  r.style.width = r.style.height = 21 + heroShot * 16 + "px";
  render.autoClear = false;
  render.clearDepth();
  render.render(weaponScene, eye);
  render.autoClear = true;
}
$("perspective").onclick = switchView;
$("weapon").onclick = swapWeapon;
