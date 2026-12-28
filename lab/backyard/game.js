"use strict";
const P = rules.plants,
  buttons = [],
  sunsets = [0xffffff, 0xffb978, 0x6469ac];
const state = { level: 0, best: 0, muted: false, skill: 0, gear: 0 };
try {
  Object.assign(state, JSON.parse(localStorage.backyardV1 || "{}"));
} catch {}
state.skill = Math.max(0, Math.min(rules.weapons.at(-1).unlock, state.skill | 0));
state.gear = Math.max(0, Math.min(state.gear | 0, weaponRank()));
function save() {
  try {
    localStorage.backyardV1 = JSON.stringify(state);
  } catch {}
}
let audio, noise;
function wake() {
  if (state.muted) return;
  try {
    if (!audio) {
      audio = new AudioContext();
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      let a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    if (audio.state === "suspended") audio.resume();
  } catch {}
}
function sound(hz, to, time, vol, type = "sine", delay = 0) {
  if (!audio || state.muted) return;
  const g = audio.createGain(),
    t = audio.currentTime + delay;
  let s, f;
  if (type === "air") {
    s = audio.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    f = audio.createBiquadFilter();
    f.type = "lowpass";
    s.connect(f);
    f.connect(g);
  } else {
    s = f = audio.createOscillator();
    s.type = type;
    s.connect(g);
  }
  f.frequency.setValueAtTime(hz, t);
  f.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  g.connect(audio.destination);
  s.start(t);
  s.stop(t + time);
}
function boom(v = 1) {
  sound(92, 24, 0.71, 0.46 * v);
  sound(1450, 64, 1, 0.77 * v, "air");
}
let time = 0,
  tickTime = 0,
  mode = "menu",
  paused = false,
  direct = false,
  level = 0,
  mult = 1,
  selected = -1,
  raised = 0,
  heroPos = -1.52,
  goal = -1.52,
  heroShot = 0;
let dew,
  hp,
  energy,
  wave,
  elapsed,
  eventIndex,
  nextWave,
  giant = null,
  defeated = 0,
  sling = 0,
  bloomTime = 0,
  shock = 0,
  red = 0;
let msgTime = 0,
  alertTime = 0,
  focus = null,
  held = null,
  aimX = 0,
  aimY = 0,
  demo = [],
  enemies = [],
  things = [],
  fx = [],
  rocks = [],
  keys = {};
const ray = new T.Raycaster(),
  ndc = new T.Vector2(),
  plane = new T.Plane(V(0, 1, 0), 0);
const basicStone = mat(0x5d493b),
  ammo = blossom.map(unlit),
  slingMat = unlit(0xffed96);
const warning = new T.MeshBasicMaterial({
  color: 0xfd4615,
  transparent: true,
  opacity: 0.58,
  depthWrite: false,
});
const pulse = mesh(
  scene,
  new T.RingGeometry(0.97, 1, 80),
  new T.MeshBasicMaterial({
    color: 0x84ffde,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  }),
  0,
  0.18,
  4,
);
pulse.rotation.x = -pi / 2;
pulse.visible = false;
function msg(t, d = 2.2) {
  $("message").textContent = t;
  msgTime = d;
}
function shout(t, d = 2.2) {
  $("alert").textContent = t;
  alertTime = d;
}
function iconCards() {
  const display = new T.Scene(),
    c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  c.position.set(1, 1.8, 4);
  c.lookAt(0, 0.81, 0);
  display.add(hemi.clone(), light.clone());
  display.children[1].castShadow = false;
  render.setSize(196, 196, false);
  render.setClearColor(0, 0);
  for (let i = 0; i < 4; i++) {
    let a = flora(i, display);
    render.render(display, c);
    let btn = document.createElement("button");
    btn.className = "card";
    btn.innerHTML = '<img alt=""><small>' + P[i].cost + "</small><b>" + P[i].name + "</b>";
    btn.querySelector("img").src = render.domElement.toDataURL();
    btn.querySelector("img").draggable = false;
    $("cards").append(btn);
    buttons.push(btn);
    display.remove(a.root);
    bindPlantCard(btn, i, a.root);
  }
}
function resize() {
  let w = innerWidth,
    h = innerHeight;
  cancelDrag();
  cam.aspect = w / h;
  resizePlantView();
  render.setPixelRatio(Math.min(1.7, devicePixelRatio, Math.sqrt(1500000 / w / h)));
  render.setSize(w, h, false);
  cam.updateProjectionMatrix();
}
function season(i) {
  sky.material.color.setHex(sunsets[i]);
  scene.fog.color.setHex([0xc4d8df, 0xf5b18f, 0x607fa1][i]);
  scene.background.copy(scene.fog.color);
  light.color.setHex([0xfff0c1, 0xffbc74, 0x9ec1ff][i]);
  light.intensity = [3.05, 2.7, 1.65][i];
  hemi.intensity = [1.28, 1.18, 1][i];
  hemi.color.setHex([0xd8efff, 0xf9d9c9, 0x8e9def][i]);
  lamps.forEach((o) => (o.material.opacity = i === 2 ? 1 : 0.56));
}
function hud() {
  $("dew").textContent = Math.floor(dew);
  $("hp").textContent = Math.ceil(Math.max(0, hp));
  $("hpBar").style.width = 100 * sat(hp / rules.home) + "%";
  $("power").textContent = energy >= 100 ? "森潮" : Math.floor(energy) + "%";
  $("ult").style.setProperty("--q", energy + "%");
  $("ult").classList.toggle("ready", energy >= 100);
  buttons.forEach((b, i) => {
    b.classList.toggle("sel", i === selected);
    b.classList.toggle("low", P[i].cost > dew);
  });
  $("cancel").hidden = selected < 0;
}
function barFor(good = false) {
  let el = document.createElement("div");
  el.className = "mark" + (good ? " good" : "");
  el.innerHTML = "<i></i>";
  el.hidden = true;
  $("marks").append(el);
  return el;
}
function place(b, id, instant = false) {
  const a = flora(id, scene);
  a.root.position.set(b.x, 0, b.z);
  b.plant = {
    ...a,
    id,
    bed: b,
    hp: P[id].hp,
    max: P[id].hp,
    mark: barFor(true),
    cd: id === 1 ? 4 : 0.41,
    born: instant ? -2 : time,
    flinch: 0,
  };
  if (!instant) {
    dew -= P[id].cost;
    sound(290, 750, 0.23, 0.18, "triangle");
    burst(a.root.position, 0xb5e05a, 12);
    hud();
  }
}
function uproot(b) {
  if (!b.plant) return;
  b.plant.mark.remove();
  scene.remove(b.plant.root);
  b.plant = null;
  if (b === focus) unfocus();
}
function burst(p, c, n = 8, scale = 1) {
  for (let i = 0; i < n && fx.length < 165; i++) {
    let m = mesh(scene, low, c, p.x, p.y + 0.35, p.z, 0.035 + rand() * 0.064);
    m.castShadow = false;
    fx.push({
      m,
      v: V(rand() * 5 - 2.5, rand() * 4 + 1, rand() * 5 - 2.5).multiplyScalar(scale),
      age: 0,
      life: 0.36 + rand() * 0.47,
    });
  }
}
function spike(b) {
  for (let j = 0; j < 7; j++) {
    let m = mesh(
      scene,
      point,
      j % 2 ? 0x422718 : 0x9e582a,
      b.x + rand() * 1.76 - 0.88,
      0,
      b.z + rand() - 0.5,
      0.135,
      0.272,
      0.146,
    );
    m.rotation.z = (rand() - 0.5) * 0.8;
    fx.push({ m, thorn: true, age: 0, life: 0.46 + rand() * 0.36 });
  }
}
function stepFX(dt) {
  for (let j = fx.length - 1; j >= 0; j--) {
    let a = fx[j];
    a.age += dt;
    if (a.thorn) {
      a.m.scale.y = 1.53 * Math.sin(pi * sat(a.age / a.life));
      a.m.position.y = a.m.scale.y * 0.38;
      if (a.age >= a.life) {
        scene.remove(a.m);
        fx.splice(j, 1);
      }
      continue;
    }
    a.v.y -= 8 * dt;
    a.m.position.addScaledVector(a.v, dt);
    a.m.rotation.x += dt * 6;
    if (a.age > a.life * 0.6) a.m.scale.multiplyScalar(Math.exp(-dt * 8));
    if (a.age > a.life) {
      scene.remove(a.m);
      fx.splice(j, 1);
    }
  }
}
function spawn(type, lane, z = -14) {
  const big = type === "giant",
    d = big ? rules.giant : rules.enemies[type],
    s = big ? 3.72 : type === "guard" ? 1.21 : type === "rush" ? 0.79 : 0.96;
  const e = {
    ...monster(type),
    type,
    lane,
    s,
    hp: d.hp * mult,
    max: d.hp * mult,
    cd: 0,
    walk: rand() * 3,
    mark: barFor(),
    recoil: 0,
    chewing: false,
    dead: 0,
    chill: 0,
  };
  e.root.scale.setScalar(s);
  e.root.position.set(big ? 0 : rules.laneX[lane], 0, z);
  enemies.push(e);
  if (big) {
    giant = Object.assign(e, { intro: 3.3, throwCd: 4.7, slamCd: 8, wind: 0, foot: 0, phase: 1 });
    $("wave").hidden = true;
    $("bossbar").hidden = false;
    shout("林子里有什么东西……", 2.4);
    boom();
    shock = 0.19;
  }
  return e;
}
function clean() {
  cancelDrag();
  changeView(false);
  viewBlend = 0;
  backStep = 0;
  showGear();
  for (let b of beds) {
    uproot(b);
    b.danger = false;
  }
  for (let o of slats) {
    o.visible = true;
    o.rotation.z = 0;
  }
  for (let a of enemies) scene.remove(a.root);
  for (let a of [...things, ...fx, ...rocks]) scene.remove(a.m);
  for (let a of demo) scene.remove(a);
  enemies = [];
  rocks = [];
  things = [];
  fx = [];
  demo = [];
  giant = null;
  focus = held = null;
  keys = {};
  $("marks").replaceChildren();
  $("bossbar").hidden = $("overlay").hidden = $("manage").hidden = true;
  $("wave").hidden = false;
  paused = false;
  selected = -1;
  raised = shock = red = heroShot = bloomTime = 0;
  $("message").textContent = $("alert").textContent = "";
  $("damage").style.opacity = 0;
  pulse.visible = false;
}
function standby() {
  $("level").textContent = "‹　" + rules.sites[state.level][0] + "　›";
}
function menu() {
  mode = "menu";
  clean();
  season(state.level);
  standby();
  $("lobby").hidden = $("help").hidden = false;
  $("game").hidden = $("pause").hidden = true;
  heroPos = goal = -1.56;
  for (let [lane, row, id] of [
    [0, 0, 1],
    [0, 2, 0],
    [1, 1, 3],
    [2, 2, 0],
    [2, 0, 2],
    [3, 0, 1],
    [3, 2, 3],
  ])
    place(beds[lane * 4 + row], id, true);
  let m = spawn("giant", 1, -10);
  m.root.scale.setScalar(3.35);
  m.intro = 0;
  $("bossbar").hidden = true;
  shock = 0;
  for (let i of [0, 1, 2, 3]) spawn(i === 0 || i === 3 ? "guard" : "husk", i, -5.7 - rand() * 2);
}
function start(isBoss = false) {
  clean();
  wake();
  mode = "game";
  direct = isBoss;
  level = state.level;
  mult = rules.sites[level][1];
  season(level);
  time = 0;
  hp = rules.home;
  dew = rules.initial;
  energy = direct ? 66 : 0;
  wave = 0;
  elapsed = -rules.prepare;
  eventIndex = 0;
  defeated = 0;
  sling = 0;
  nextWave = 0;
  heroPos = goal = -1.52;
  $("lobby").hidden = $("help").hidden = true;
  $("game").hidden = $("pause").hidden = false;
  if (direct) {
    for (let i = 0; i < 4; i++) {
      place(beds[i * 4 + 1], i === 0 ? 3 : 0, true);
      if (i === 2 || i === 1) place(beds[i * 4 + 3], 2, true);
    }
    spawn("giant", 1, -17);
  } else {
    place(beds[4], 1, true);
    place(beds[5], 0, true);
    msg("拖植物到花圃 · 点守院人切视角", 7);
  }
  hud();
  syncWave();
}
function syncWave() {
  if (giant) {
    $("bigHp").style.width = sat(giant.hp / giant.max) * 100 + "%";
    return;
  }
  $("wave").textContent =
    elapsed < 0
      ? "准备 · " + Math.ceil(-elapsed) + " 秒"
      : nextWave > 0
        ? "休整 · " + Math.ceil(nextWave) + " 秒"
        : "第 " + (wave + 1) + " / 3 波";
}
function waves(dt) {
  if (giant) return;
  if (nextWave > 0) {
    if ((nextWave -= dt) <= 0) {
      wave++;
      elapsed = 0;
      eventIndex = 0;
      if (wave === rules.waves.length) spawn("giant", 1, -17);
    }
    return;
  }
  elapsed += dt;
  const list = rules.waves[wave];
  while (eventIndex < list.length && list[eventIndex][0] <= elapsed) {
    const [, l, t] = list[eventIndex++];
    spawn(t, l);
  }
  if (eventIndex === list.length && enemies.every((e) => e.dead)) {
    nextWave = 5;
    dew += 45;
    hp = Math.min(rules.home, hp + 25);
    hud();
    shout("守住了！露水 +45　家园 +25");
  }
}
function charge(n) {
  energy = Math.min(100, energy + n);
  hud();
}
function hurt(e, n) {
  if (!e || e.dead) return;
  const before = e.hp;
  e.hp -= n;
  if (e === giant) {
    const steps = Math.ceil((before * 4) / e.max) - Math.ceil((Math.max(0, e.hp) * 4) / e.max);
    if (steps > 0) train(steps * 2);
  }
  e.recoil = 1;
  if (e.hp > 0) return;
  e.dead = 0.001;
  defeated++;
  if (e === giant) {
    for (let follower of enemies)
      if (follower !== e && !follower.dead) {
        follower.dead = 0.001;
        defeated++;
        burst(follower.root.position, 0x77633b);
      }
    shock = 0.22;
    boom(1.5);
    unwarn();
    shout("巨灵倒下了！", 3);
  } else {
    train();
    dew += rules.enemies[e.type].bounty;
    charge(5);
    sound(317, 67, 0.29, 0.12, "triangle");
  }
  burst(e.root.position, 0x94a551, 12);
}
function damagePlant(p, n) {
  p.hp -= n;
  p.flinch = 1;
  if (p.hp <= 0) {
    burst(p.root.position, 0x7d9842);
    uproot(p.bed);
    sound(174, 38, 0.22, 0.11);
  }
}
function damageHome(n) {
  burst(V(heroPos, 1.02, 6), 0x935e33, 22, 1.19);
  hp -= n;
  const lost = Math.floor((1 - sat(hp / rules.home)) * slats.length);
  for (let j = 0; j < lost; j++) {
    const o = slats[(j * 7) % slats.length];
    if (o.visible && o.rotation.z === 0) {
      burst(o.position, 0xb17641, 11, 1.06);
      o.rotation.z = (j % 2 ? 1 : -1) * 0.86;
      o.visible = j % 3 === 0;
    }
  }
  red = 0.74;
  shock = 0.125;
  boom(0.72);
  hud();
  if (hp <= 0) finish(false);
}
function bloom() {
  const d = rules.bloom;
  if (energy < d.cost) {
    msg("击退怪物蓄能，满格后释放森潮");
    return;
  }
  if (giant?.dead) return;
  energy = 0;
  bloomTime = 1.13;
  for (let e of enemies)
    if (!e.dead) {
      hurt(e, d.damage);
      e.chill = d.stop;
    }
  for (let b of beds) if (b.plant) b.plant.hp = Math.min(b.plant.max, b.plant.hp + d.heal);
  hp = Math.min(rules.home, hp + d.repair);
  sound(183, 905, 0.8, 0.42, "triangle");
  sound(1470, 340, 1.38, 0.29, "air");
  shout("森潮 · 缠住敌人，修复家园");
  hud();
}
function projectile(from, e, id, weak = false) {
  let p = from.clone(),
    to = e.root.position.clone();
  to.y = e === giant ? e.root.scale.y * 1.235 : 1.04 * e.s;
  if (e === giant) to.z += 1.2;
  const m = mesh(
    scene,
    id === 3 ? rock : low,
    id < 0 ? slingMat : ammo[id],
    ...p.toArray(),
    id === 3 ? 0.18 : 0.105,
  );
  const weapon = rules.weapons[state.gear];
  if (id < 0 && state.gear > 0) {
    m.geometry = rod;
    m.material = state.gear === 1 ? flightGold : ember;
    m.scale.set(0.037, 0.63, 0.037);
    m.quaternion.setFromUnitVectors(upAxis, to.clone().sub(p).normalize());
  }
  const speed = id === 3 ? 13 : id === 0 ? 19 : weapon.speed;
  things.push({
    p,
    m,
    to,
    e,
    id,
    weak,
    weapon,
    t: 0,
    duration: Math.max(0.09, to.distanceTo(p) / speed),
  });
}
function shots(dt) {
  for (let i = things.length - 1; i >= 0; i--) {
    let a = things[i],
      { e, id, m, p, to } = a;
    if (!e.dead) {
      to.z = e.root.position.z + (giant === e ? 1.2 : 0);
      to.x = e.root.position.x;
    }
    a.t += dt / a.duration;
    m.position.lerpVectors(p, to, sat(a.t));
    m.position.y += Math.sin(pi * sat(a.t)) * (id === 3 ? 3.3 : 0.36);
    if (a.t < 1) {
      if (id === 3 && rand() < dt * 14) burst(m.position, 0xffb536, 1, 0.14);
      continue;
    }
    if (id === 3) {
      for (let target of enemies)
        if (
          !target.dead &&
          Math.hypot(target.root.position.x - to.x, target.root.position.z - to.z) <= P[id].radius
        )
          hurt(target, P[id].power);
      burst(to, 0xff9a27, 13);
      sound(390, 66, 0.27, 0.25, "air");
    } else {
      hurt(e, id < 0 ? a.weapon.power * (a.weak ? a.weapon.weak : 1) : P[id].power);
      burst(to, id === 0 ? 0x92d8ff : 0xffde90, 4);
      if (a.weak) {
        charge(3);
        sound(730, 1370, 0.137, 0.16);
      }
    }
    scene.remove(m);
    things.splice(i, 1);
  }
}
function plants(dt) {
  for (let b of beds) {
    let p = b.plant;
    if (!p) continue;
    p.cd -= dt;
    p.flinch *= Math.exp(-dt * 10);
    let d = P[p.id];
    if (p.id === 1 && p.cd <= 0) {
      dew += d.power;
      p.cd = d.delay;
      burst(p.root.position, 0x70fffb, 6);
      hud();
      sound(610, 956, 0.19, 0.04);
    }
    if ((p.id === 0 || p.id === 3) && p.cd <= 0) {
      let target = null,
        nearest = -99;
      for (let e of enemies) {
        if (e.dead || e.intro > 0) continue;
        const z = e.root.position.z;
        if (e !== giant && (z > b.z + 0.64 || Math.abs(e.lane - b.lane) > (p.id === 0 ? 0 : 1)))
          continue;
        if (z > nearest) {
          target = e;
          nearest = z;
        }
      }
      if (target) {
        p.cd = d.delay;
        p.flinch = 0.7;
        projectile(V(b.x, 1.2, b.z), target, p.id);
        sound(p.id === 0 ? 440 : 225, 93, 0.176, 0.057, "triangle");
      }
    }
  }
}

function unwarn() {
  for (let b of beds) b.danger = false;
  if (giant) giant.wind = 0;
}
function toss() {
  const p = V(2.07, 6.52, giant.root.position.z + 1);
  const m = mesh(scene, rock, 0x765040, ...p.toArray(), 0.64);
  mesh(m, low, fire, 0, 0.1, 0.76, 0.411);
  for (let j = 0; j < 8; j++)
    mesh(
      m,
      low,
      amber,
      0.56 * Math.sin(j * 2.39),
      0.72 * Math.cos(j * 2.39),
      0.51,
      0.121,
      0.11,
      0.214,
    );
  glow(m, 0xff6821, 0, 0, 0.11, 3.8);
  rocks.push({ m, p, t: 0 });
  shout("点击飞石拦截！", 2.45);
  sound(122, 42, 0.49, 0.35, "air");
}
function stones(dt) {
  for (let j = rocks.length - 1; j >= 0; j--) {
    let r = rocks[j];
    r.t += dt / 2.63;
    r.m.position.lerpVectors(r.p, V(0, 1.1, 6.4), r.t);
    r.m.position.y += Math.sin(pi * r.t) * 1.15;
    if (r.t > 0.1 && rand() < dt * 26) burst(r.m.position, 0xff742a, 1, 0.21);
    r.m.rotation.x += dt * 3.25;
    r.m.rotation.z += dt;
    if (r.t >= 1) {
      scene.remove(r.m);
      rocks.splice(j, 1);
      if (!giant.dead) damageHome(rules.giant.rockDamage);
    }
  }
}
function bossStep(e, dt) {
  let pos = e.root.position,
    d = rules.giant;
  if (e.intro > 0) {
    e.intro = Math.max(0, e.intro - dt);
    pos.y = -5.4 * sat((e.intro - 0.99) / 2.31) ** 2;
    if (!e.intro) {
      shout("瞄准胸口发光处，长按连射", 3.3);
      shock = 0.154;
      boom();
    }
    return;
  }
  if (e.chill > 0) return;
  if (e.phase === 1 && e.hp < e.max * 0.5) {
    e.phase = 2;
    shock = 0.13;
    boom();
    shout("巨灵狂暴 · 守住两翼！");
    spawn("rush", 0, -11);
    spawn("rush", 3, -11);
  }
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      if (e.attack === "rock") toss();
      else {
        boom();
        shock = 0.15;
        for (let b of beds)
          if (b.danger) {
            spike(b);
            burst(V(b.x, 0, b.z), 0xad8345, 10);
            if (b.plant) damagePlant(b.plant, d.smashDamage);
          }
        if (pos.z >= 3) damageHome(d.doorDamage);
      }
      unwarn();
    }
    return;
  }
  const factor = e.phase === 2 ? 1.32 : 1;
  if ((e.throwCd -= dt * factor) < 0) {
    e.throwCd = d.throwEvery;
    e.wind = 1.27;
    e.attack = "rock";
  } else if ((e.slamCd -= dt * factor) < 0) {
    e.slamCd = pos.z >= 3 ? 3 : d.smashEvery;
    e.wind = 1.52;
    e.attack = "slam";
    let front = beds.filter((b) => b.plant).sort((a, b) => a.z - b.z)[0];
    let row = e.phase === 2 && front && front.row === 3 && !e.swept ? 1 : (front?.row ?? 1);
    e.swept = row === 1;
    for (let b of beds) b.danger = b.row === row;
    shout("重击来袭 · 红色一排危险", 1.55);
  } else if (pos.z < 3.12) {
    let blocked = false;
    for (let b of beds)
      if (b.plant && Math.abs(b.x) < 2 && b.z >= pos.z && b.z - pos.z < 1.53) blocked = true;
    if (blocked) {
      e.slamCd = Math.min(e.slamCd, 1.55);
    } else {
      pos.z += dt * d.walk * factor;
      e.walk += dt * 2.7;
      if ((e.foot -= dt) < 0) {
        e.foot = 1.19;
        shock = 0.047;
        boom(0.38);
      }
    }
  }
}
function march(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    let e = enemies[i],
      big = e === giant,
      pos = e.root.position;
    e.recoil *= Math.exp(-dt * 12);
    if (e.dead) {
      e.dead += dt;
      e.root.rotation.x = -(big ? 1.43 : 1.55) * sat(e.dead / (big ? 1.47 : 0.47)) ** 1.8;
      if (big && e.dead > 1.46 && !e.fallen) {
        e.fallen = true;
        shock = 0.228;
        boom(1.7);
        for (let j = 0; j < 7; j++) burst(V(rand() * 5 - 2, 0, pos.z - j), 0xbe9b65, 15, 1.8);
      }
      if (e.dead > (big ? 3.5 : 0.75)) {
        scene.remove(e.root);
        e.mark.remove();
        enemies.splice(i, 1);
        if (big) {
          finish(true);
          return;
        }
      }
      continue;
    }
    e.chill = Math.max(0, e.chill - dt);
    if (big) {
      bossStep(e, dt);
      continue;
    }
    if (e.chill > 0) continue;
    let d = rules.enemies[e.type],
      plant = beds.find(
        (b) => b.lane === e.lane && b.plant && b.z >= pos.z && b.z - pos.z < 0.75,
      )?.plant;
    e.cd -= dt;
    e.chewing = !!plant || pos.z >= rules.door;
    if (!e.chewing) {
      pos.z += dt * d.speed * mult ** 0.35;
      e.walk += dt * d.speed * 5;
    } else if (e.cd <= 0) {
      e.cd = d.rate;
      if (plant) {
        if (plant.id === 2) hurt(e, P[2].power);
        damagePlant(plant, d.power * mult);
        sound(216, 63, 0.18, 0.13, "air");
      } else {
        damageHome(d.power * mult);
        if (mode !== "game") return;
      }
    }
  }
}
function project(v) {
  let p = v.clone().project(cam);
  return { x: ((1 + p.x) * innerWidth) / 2, y: ((1 - p.y) * innerHeight) / 2 };
}
function radius(v, s) {
  return (
    (innerHeight * s) /
    (Math.max(1, cam.position.distanceTo(v)) * 2 * Math.tan((cam.fov * pi) / 360))
  );
}
function near(x, y, v) {
  let a = project(v);
  return Math.hypot(a.x - x, a.y - y);
}
function fireAt(x, y, auto = false) {
  if (sling > 0 || paused || mode !== "game" || giant?.dead) return false;
  for (let r of rocks)
    if (!auto && near(x, y, r.m.position) < Math.max(50, radius(r.m.position, 1.5))) {
      burst(r.m.position, 0xf6c868, 29, 1.2);
      scene.remove(r.m);
      rocks.splice(rocks.indexOf(r), 1);
      charge(17);
      train();
      sling = 0.24;
      heroShot = 1;
      boom(0.49);
      shout("拦截成功！", 1);
      return true;
    }
  let target = null,
    min = Infinity,
    weak = false;
  for (let e of enemies)
    if (!e.dead && !(e.intro > 0)) {
      let big = e === giant,
        point = e.root.position
          .clone()
          .add(V(0, big ? e.root.scale.y * 1.235 : e.s * 1.13, big ? 1.27 : 0));
      let d = auto ? hero.position.distanceTo(point) : near(x, y, point);
      if (!auto && d > Math.max(big ? 56 : 33, radius(point, big ? 4.23 : e.s * 1.1))) continue;
      if (d < min) {
        min = d;
        target = e;
        weak = big && !auto && d < Math.max(31, radius(point, 1.07));
      }
    }
  if (!target) return false;
  const p =
    viewBlend > 0.8
      ? cam.localToWorld(V(0.23, -0.16, -1.16))
      : hero.position.clone().add(V(0.39, 1.48, -0.31));
  projectile(p, target, -1, weak);
  heroShot = 1;
  sling = rules.weapons[state.gear].rate;
  lastAim = target;
  if (state.gear === 0) sound(562, 92, 0.18, 0.16, "triangle");
  else if (state.gear === 1) {
    sound(340, 68, 0.29, 0.17, "triangle");
    sound(3300, 440, 0.22, 0.115, "air");
  } else {
    sound(840, 186, 0.084, 0.093, "triangle");
    sound(4400, 830, 0.105, 0.13, "air");
  }
  return true;
}
function choose(i) {
  if (cardDrag) {
    cancelDrag();
    return;
  }
  if (paused || mode !== "game" || giant?.dead) return;
  wake();
  unfocus();
  held = null;
  selected = selected === i ? -1 : i;
  if (selected >= 0 && dew < P[i].cost) {
    selected = -1;
    msg("还差 " + Math.ceil(P[i].cost - dew) + " 滴露水");
  } else if (selected >= 0) msg(P[i].tip, 4);
  else msg("");
  hud();
}
function unfocus() {
  focus = null;
  $("manage").hidden = true;
}
function manage(b) {
  const p = b.plant;
  if (!p) return;
  selected = -1;
  focus = b;
  hud();
  $("manage").hidden = false;
  $("manage").innerHTML =
    P[p.id].name +
    '　<button id="heal">浇水 15</button><button id="sell">回收 +' +
    Math.floor(P[p.id].cost * rules.recycle) +
    '</button><button id="dismiss">×</button>';
  $("heal").onclick = () => {
    if (!b.plant || p.hp >= p.max) {
      msg("植株健康");
      return;
    }
    if (dew < 15) {
      msg("需要 15 滴露水");
      return;
    }
    dew -= 15;
    p.hp = Math.min(p.max, p.hp + 136);
    burst(p.root.position, 0x6df7ff);
    sound(420, 820, 0.2, 0.13);
    unfocus();
    hud();
  };
  $("sell").onclick = () => {
    dew += Math.floor(P[p.id].cost * rules.recycle);
    uproot(b);
    hud();
  };
  $("dismiss").onclick = unfocus;
}
function bedAt(x, y, camera = cam) {
  ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  ray.setFromCamera(ndc, camera);
  const p = ray.ray.intersectPlane(plane, V());
  return p && beds.find((b) => Math.abs(p.x - b.x) <= 1.1 && Math.abs(p.z - b.z) <= 1);
}
function tapField(x, y) {
  if (paused || mode !== "game") return;
  wake();
  let b = bedAt(x, y);
  if (selected >= 0) {
    if (!b) {
      msg("点亮起的花圃种植");
      return;
    }
    if (b.plant) {
      manage(b);
      return;
    }
    plantSelected(b);
    return;
  }
  if (focus) {
    unfocus();
    return;
  }
  if (fireAt(x, y)) return;
  if (sling > 0) return;
  let actual = beds.find(
    (p) =>
      p.plant && near(x, y, V(p.x, 0.69, p.z)) < Math.max(20, radius(p.plant.root.position, 0.55)),
  );
  if (actual || b?.plant) manage(actual || b);
  else {
    goal = Math.max(-2.16, Math.min(2.16, 5.2 * (x / innerWidth - 0.5)));
    msg("点怪物射击，长按可连射", 1.3);
  }
}
function tick(dt) {
  if (paused) return;
  tickTime += dt;
  if (mode !== "game") return;
  time += dt;
  dew += dt * rules.income;
  sling = Math.max(0, sling - dt);
  heroShot *= Math.exp(-dt * 7);
  shock *= Math.exp(-dt * 5.7);
  red *= Math.exp(-dt * 3);
  if ((msgTime -= dt) <= 0) $("message").textContent = "";
  if ((alertTime -= dt) <= 0) $("alert").textContent = "";
  if (held !== null && selected < 0 && !focus) fireAt(aimX, aimY);
  if (keys.Space && !cardDrag) fireAt(0, 0, true);
  let dir = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  goal = Math.max(-2.14, Math.min(2.14, goal + dir * dt * 4));
  heroPos = mix(heroPos, goal, sat(dt * 5));
  waves(dt);
  march(dt);
  if (mode !== "game") return;
  stones(dt);
  if (mode !== "game") return;
  plants(dt);
  shots(dt);
  stepFX(dt);
  bloomTime = Math.max(0, bloomTime - dt);
  $("dew").textContent = Math.floor(dew);
  for (let i = 0; i < 4; i++) buttons[i].classList.toggle("low", dew < P[i].cost);
  syncWave();
}

function markHP(obj, v, show) {
  let el = obj.mark;
  el.hidden = !show;
  if (!show) return;
  const p = project(v);
  el.style.left = p.x + "px";
  el.style.top = p.y + "px";
  el.firstChild.style.width = sat(obj.hp / obj.max) * 100 + "%";
}
let lastAim = null;
const motes = Array.from({ length: 54 }, () =>
  mesh(scene, low, amber, rand() * 12 - 6, rand() * 3, rand() * 16 - 11, 0.016),
);
function paintFrame(dt) {
  const menuMode = mode === "menu",
    narrow = cam.aspect < 0.82,
    t = tickTime;
  const planting = selected >= 0,
    cinema = giant && giant.intro > 0 && !menuMode ? Math.sin((giant.intro / 3.3) * pi) : 0;
  const blendSpeed = cardDrag ? 22 : 9;
  raised = mix(raised, planting ? 1 : 0, 1 - Math.exp(-dt * blendSpeed));
  const homeX = heroPos * 0.21;
  let width = Math.min(1, cam.aspect / 0.9);
  cam.fov = mix(narrow ? 76 : Math.max(47, 60 - 5 * cam.aspect), plantingCam.fov, raised);
  cam.updateProjectionMatrix();
  const z = narrow
    ? Math.max(12.54, 3.12 + 4.03 / (cam.aspect * Math.tan((cam.fov * pi) / 360)))
    : 13.34;
  const close = giant && !menuMode ? sat((giant.root.position.z + 10) / 14) : 0;
  const high = plantingCam.position.y;
  const sh = menuMode || planting ? 0 : shock;
  cam.position.set(
    mix(homeX, 0, raised) + sh * (rand() - 0.5),
    mix((narrow ? 4.91 : 4.02) + 0.031 * Math.sin(t * 1.7) - cinema * 1.41, high, raised) +
      sh * (rand() - 0.5),
    mix(z, plantingCam.position.z, raised),
  );
  cam.lookAt(
    mix(menuMode ? Math.sin(t * 0.23) * 0.38 : 0, 0, raised),
    mix(
      (menuMode ? (narrow ? 2.54 : 3.77) : narrow ? 1.67 : 1.55) +
        cinema * 2.7 +
        close * (narrow ? 1.2 : 3),
      0.15,
      raised,
    ),
    mix(-5.1, 0, raised),
  );
  hero.position.set(heroPos, 0.34, narrow ? Math.max(8.3, z - 5.3) : 7.73);
  hero.scale.setScalar(narrow ? 1.18 : 1);
  hero.rotation.y = -heroPos * 0.094;
  viewBlend = mix(viewBlend, firstPerson && !planting ? 1 : 0, 1 - Math.exp(-dt * blendSpeed));
  if (viewBlend > 0.001) {
    const ease = viewBlend * viewBlend * (3 - 2 * viewBlend);
    const eyePos = hero.position
      .clone()
      .add(V(0, 1.89 * hero.scale.y + 0.021 * Math.sin(t * 2.7), -0.06));
    // 守院人遇到贴门的敌人时后撤，给两侧留出视野。
    let closest = -10;
    for (const enemy of enemies)
      if (enemy !== giant && !enemy.dead) closest = Math.max(closest, enemy.root.position.z);
    const viewFov = Math.max(66, Math.min(116, (2 * Math.atan(0.76 / cam.aspect) * 180) / pi));
    const reach = 4.05 / (cam.aspect * Math.tan((viewFov * pi) / 360));
    backStep = mix(backStep, Math.max(0, closest + reach + 0.28 - eyePos.z), 1 - Math.exp(-dt * 5));
    eyePos.z += backStep;
    const yaw = Math.atan2(eyePos.x, eyePos.z - 3.4);
    const pitch = giant
      ? 0.052 + close * 0.22 + cinema * 0.068 - 0.18 * sat((closest - 2) / 3.3)
      : -0.109;
    const facing = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    cam.position.lerp(eyePos, ease);
    cam.quaternion.slerp(facing, ease);
    cam.fov = mix(cam.fov, viewFov, ease);
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld();
  sky.position.copy(cam.position);
  hero.visible = raised < 0.67 && viewBlend < 0.51;
  torso.rotation.set(
    0.039 * Math.sin(t * 1.9) - heroShot * 0.109,
    0.12 * Math.sin(t * 0.95),
    0.02 * Math.sin(t * 1.73),
  );
  rightArm.rotation.x = 0.33 + heroShot * 1.14 + 0.084 * Math.sin(2 * t);
  if (heroShot > 0.06 && lastAim)
    torso.rotation.y +=
      Math.atan2(heroPos - lastAim.root.position.x, hero.position.z - lastAim.root.position.z) *
      Math.sqrt(heroShot);
  pulse.visible = bloomTime > 0;
  if (pulse.visible) {
    pulse.scale.setScalar(0.3 + (1.13 - bloomTime) * 18);
    pulse.material.opacity = bloomTime;
  }
  updatePreview();
  for (let b of beds) {
    b.plot.visible = planting || b.danger;
    b.border.visible = planting && !b.plant;
    if (b.plot.visible) {
      b.plot.material.color.setHex(b.danger ? 0xff2711 : b.plant ? 0x172b24 : 0xffeec5);
      b.plot.material.opacity = b.danger
        ? 0.46 + Math.sin(14 * t) * 0.22
        : b.plant
          ? 0.08
          : 0.29 + Math.sin(t * 5) * 0.064;
    }
    if (cardDrag?.bed === b) {
      b.plot.material.color.setHex(b.plant ? 0xff4034 : b.danger ? 0xff6913 : 0x64ff83);
      b.plot.material.opacity = 0.55;
    }
    const p = b.plant;
    if (!p) continue;
    p.body.rotation.set(p.flinch * 0.352, 0, Math.sin(t * 2.9 + b.x + b.z) * 0.059);
    p.root.scale.setScalar(menuMode ? 1 : 1 - (1 - sat((time - p.born) * 3.3)) ** 3);
    markHP(p, V(b.x, 1.64, b.z), !menuMode && p.hp < p.max);
  }
  motes.forEach((m, i) => {
    m.position.y = 1.6 + Math.sin(i * 45 + t * 0.46) * 1.41;
    m.scale.setScalar((state.level === 2 ? 0.017 : 0.008) * (1 + Math.sin(t * 1.52 + i)));
  });
  for (let e of enemies) {
    let giantMode = e === giant;
    const up = giantMode ? (e.wind > 0 ? sat(e.wind * 2) : 0.04) : e.chewing ? sat(e.cd * 0.81) : 0;
    pose(e, menuMode ? t * 1.77 + e.lane : e.walk + 0.156 * Math.sin(t * 3), up);
    if (giantMode) e.root.scale.setScalar(menuMode ? (narrow ? 3.99 : 3.35) : narrow ? 4.41 : e.s);
    markHP(
      e,
      e.root.position.clone().add(V(0, 2.38 * e.s, 0)),
      !menuMode && !e.dead && !giantMode && e.hp < e.max,
    );
  }
  $("damage").style.opacity = red;
  windTime.value = t;
  render.render(scene, cam);
  drawWeapon(t);
}
function modal(html) {
  cancelDrag();
  paused = true;
  held = null;
  keys = {};
  $("overlay").hidden = false;
  $("dialog").innerHTML = html;
}
function resume() {
  paused = false;
  $("overlay").hidden = true;
}
function help() {
  modal(
    "<h2>" +
      (mode === "menu" ? "守院手册" : "休息一下") +
      '</h2><p>拖动底部植物到花圃，绿框内松手种植，拖回卡栏取消。也可以点选植物再点花圃。露水随时间补充，露铃兰能加快积累。点已种下的植物可以浇水或回收。</p><p>点击守院人或按 V 切换视角。按住敌人连射，点空地左右移动。击退敌人、拦截飞石各获 1 点熟练度，巨灵每损失四分之一生命再获 2 点。累计 6 / 18 点解锁藤木弓 / 萤火连弩。点左上角武器名切换。</p><p>巨兽出现后，瞄准胸口，点飞石拦截。右下森潮充满后，点击缠住敌人并修复家园。</p><p>键盘 1–4 选种，A / D 移动，空格自动射击最近的敌人，E 释放森潮。</p><button id="back" class="gold">' +
      (mode === "menu" ? "知道了" : "继续守家") +
      "</button>" +
      (mode !== "menu" ? '<button id="home">返回门廊</button>' : ""),
  );
  $("back").onclick = resume;
  if ($("home")) $("home").onclick = menu;
}
function finish(win) {
  if (mode !== "game") return;
  mode = "end";
  held = null;
  if (win) {
    sound(426, 870, 0.52, 0.24, "triangle");
    state.best = Math.max(state.best, level + 1);
    save();
  } else boom();
  modal(
    "<h2>" +
      (win ? "守住了后院！" : "门廊失守") +
      "</h2><p>" +
      rules.sites[level][0] +
      "　·　" +
      (direct ? "巨兽挑战" : "庭院守卫") +
      "<br>击退 " +
      defeated +
      " 只怪物　·　坚持 " +
      Math.floor(time) +
      " 秒</p><p>" +
      (win
        ? "家园还剩 " + Math.ceil(hp) + " 点耐久。"
        : "试试在靠近树林的一排种铁叶莲，再用焰球花覆盖两列。") +
      '</p><button class="gold" id="again">' +
      (win ? "下一庭院" : "再试一次") +
      '</button><button id="home">返回门廊</button>',
  );
  $("again").onclick = () => {
    if (win) {
      state.level = (level + 1) % 3;
      save();
    }
    start(direct);
  };
  $("home").onclick = menu;
}
$("start").onclick = () => start(false);
$("bossMode").onclick = () => start(true);
$("level").onclick = () => {
  state.level = (state.level + 1) % 3;
  standby();
  season(state.level);
  save();
};
$("help").onclick = $("pause").onclick = help;
$("sound").classList.toggle("off", state.muted);
$("sound").onclick = () => {
  state.muted = !state.muted;
  save();
  wake();
  sound(430, 790, 0.2, 0.11);
  $("sound").classList.toggle("off", state.muted);
};
$("cancel").onclick = () => choose(selected);
$("ult").onclick = bloom;
$("view").onpointerdown = (e) => {
  if (paused || cardDrag || e.button !== 0) return;
  if (
    (mode === "menu" || mode === "game") &&
    selected < 0 &&
    pickedGardener(e.clientX, e.clientY)
  ) {
    if (mode === "menu") start(false);
    switchView();
    return;
  }
  if (mode !== "game") return;
  const shoot = selected < 0 && !focus;
  aimX = e.clientX;
  aimY = e.clientY;
  tapField(aimX, aimY);
  if (shoot && !focus) {
    held = e.pointerId;
    $("view").setPointerCapture(held);
  }
};
$("view").onpointermove = (e) => {
  if (held === e.pointerId) {
    aimX = e.clientX;
    aimY = e.clientY;
  }
};
$("view").onlostpointercapture =
  $("view").onpointerup =
  $("view").onpointercancel =
    () => (held = null);
$("view").oncontextmenu = (e) => e.preventDefault();
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Escape") {
    if (paused && mode !== "end") resume();
    else if (selected >= 0) choose(selected);
    else if (mode === "game") help();
    return;
  }
  if (paused || mode !== "game") return;
  keys[e.code] = true;
  wake();
  if (e.code === "Space") {
    e.preventDefault();
    fireAt(0, 0, true);
  }
  if ("1234".includes(e.key)) choose(+e.key - 1);
  if (e.code === "KeyE") bloom();
  if (e.code === "KeyV") switchView();
});
addEventListener("keyup", (e) => (keys[e.code] = false));
addEventListener("blur", () => {
  cancelDrag();
  held = null;
  keys = {};
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused && mode === "game") help();
});
addEventListener("resize", resize);
let last;
function frame(now) {
  let dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
  last = now;
  if (!paused && !document.hidden) {
    for (let left = dt; left > 0; left -= 1 / 60) tick(Math.min(left, 1 / 60));
    paintFrame(dt);
  }
  requestAnimationFrame(frame);
}
iconCards();
resize();
menu();
paintFrame(0.01);
$("loading").hidden = true;
requestAnimationFrame(frame);
