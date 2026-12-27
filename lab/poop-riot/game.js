"use strict";
const moves = [
  ["便便弹", "噗叽！", "这味儿不对！", 1, 21],
  ["连环喷", "突突突！", "谁关一下阀门！", 1.45, 22],
  ["卷纸炮", "缠住了！", "我看不见啦！", 1.36, 23],
  ["马桶吸", "啵！", "我的屏幕啊！", 1.52, 25],
  ["喷气火箭", "升空！", "我要下班！", 1.85, 26],
  ["臭气旋风", "呼啦啦！", "晕屏了……", 1.96, 26],
  ["巨便天降", "轰隆！", "我成扁的了！", 2.08, 30],
  ["黄金大招", "黄金暴击！", "明天全员放假！", 3.24, 0],
];
const secrets = [
  [2, 3, "一键撕膜", "纸都撕破了！"],
  [3, 4, "吸盘飞船", "放我下来！"],
  [5, 6, "旋风压饼", "现在我是薄屏了！"],
];
const ui = {};
for (let id of [
  "stage",
  "combo",
  "tag",
  "zap",
  "speech",
  "guide",
  "sound",
  "book",
  "skills",
  "wash",
  "hint",
  "found",
  "stats",
  "secrets",
  "energy",
])
  ui[id] = $("#" + id);
let save = { muted: false, unlocked: [], best: 0, hits: 0 };
try {
  Object.assign(save, JSON.parse(localStorage.poopRiot1 || "{}"));
} catch {}
function persist() {
  try {
    localStorage.poopRiot1 = JSON.stringify(save);
  } catch {}
}
let audio, noise;
function wake() {
  if (save.muted) return;
  try {
    if (!audio) {
      audio = new AudioContext();
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      let a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1;
    }
    if (audio.state === "suspended") audio.resume();
  } catch {}
}
function tone(hz, to, time, vol, type = "sine", delay = 0) {
  if (!audio || save.muted) return;
  let now = audio.currentTime + delay,
    amp = audio.createGain(),
    o = audio.createOscillator();
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(vol, now + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + time);
  o.type = type;
  o.frequency.setValueAtTime(hz, now);
  o.frequency.exponentialRampToValueAtTime(to, now + time);
  o.connect(amp).connect(audio.destination);
  o.start(now);
  o.stop(now + time + 0.01);
}
function hiss(freq, dur, vol, delay = 0) {
  if (!noise || save.muted) return;
  let a = audio.createGain(),
    src = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    t = audio.currentTime + delay;
  src.buffer = noise;
  src.loop = true;
  f.type = "lowpass";
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(170, t + dur);
  a.gain.setValueAtTime(vol, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(a).connect(audio.destination);
  src.start(t, Math.random());
  src.stop(t + dur);
}
function fart(strength) {
  for (let j = 0; j < strength; j++)
    tone(
      155 + Math.random() * 45 - j * 4,
      42 + Math.random() * 27,
      0.107,
      0.18,
      "sawtooth",
      j * 0.042,
    );
  hiss(480, 0.32, 0.6);
}
function splosh(big) {
  tone(big ? 91 : 207, 34, big ? 0.72 : 0.308, 0.58);
  hiss(2900, 0.37, 0.74);
  for (let j = 0; j < 8; j++)
    tone(158 + Math.random() * 493, 112, 0.087, 0.164, "sine", Math.random() * 0.158);
}
function model(index, p) {
  let g = G(p);
  if (index === 0 || index === 6 || index === 7) {
    let m = swirl(g, index === 7 ? "#ffb20e" : cocoa);
    m.position.y = -0.478;
    if (index === 6 || index === 7) {
      for (let i of [-1, 1]) {
        let n = oval(g, index === 6 ? red : paper, i * 0.574, 0.09, -0.156, 0.129, 0.394, 0.071);
        n.rotation.z = -i * 0.65;
      }
      if (index === 7) {
        ring(g, vanilla, 0, 0.626, 0, 0.376, 0.05).rotation.x = PI / 2;
      }
    }
  }
  if (index === 1)
    for (let i = -1; i <= 1; i++) {
      let b = swirl(g);
      b.position.set(i * 0.336, i ? -0.38 : -0.117, 0.12 * i);
      b.scale.setScalar(0.594);
    }
  if (index === 2) {
    roll(g);
    g.rotation.z = -0.49;
  }
  if (index === 3) {
    plunge(g);
    g.rotation.z = -0.61;
  }
  if (index === 4) {
    rocket(g);
    g.rotation.z = -0.55;
  }
  if (index === 5) {
    for (let i = 0; i < 5; i++) {
      let n = ring(
        g,
        i % 2 ? "#b4e33d" : "#62bb22",
        0,
        i * 0.179 - 0.42,
        0,
        0.061 + i * 0.099,
        0.102,
      );
      n.rotation.x = 1.43;
      n.rotation.y = 0.118 * i;
    }
    let b = swirl(g);
    b.scale.setScalar(0.62);
    b.position.set(0.03, -0.27, 0.329);
  }
  return g;
}
function icons() {
  let s = new T.Scene(),
    c = new T.OrthographicCamera(-0.83, 0.83, 0.83, -0.83, 0.1, 12);
  s.background = null;
  c.position.set(0.34, 1.31, 5);
  c.lookAt(0, 0.01, 0);
  light(s);
  renderer.setSize(196, 196, false);
  renderer.setClearColor(0, 0);
  moves.forEach(([name], i) => {
    let icon = model(i, s);
    if (i === 2) icon.rotation.z = -0.73;
    renderer.render(s, c);
    const button = document.createElement("button");
    button.className = "skill";
    button.innerHTML = "<em>" + (i + 1) + '</em><img alt=""><span>' + name + "</span>";
    button.querySelector("img").src = renderer.domElement.toDataURL();
    button.onclick = () => attack(i);
    ui.skills.append(button);
    s.remove(icon);
  });
}
icons();
const buttons = [...ui.skills.children];
const effects = G(world),
  shots = Array.from({ length: 8 }, (_, i) => model(i, effects));
for (let i = 0; i < 6; i++) shots.push(model(0, effects));
const vortex = G(effects),
  golden = G(effects);
for (let i = 0; i < 14; i++) {
  const a = ring(
    vortex,
    i % 3 === 0 ? vanilla : i % 2 ? "#83d23e" : "#c3ee56",
    0,
    0.12 + i * 0.22,
    0,
    0.546 + i * 0.063,
    0.044 + (i % 3) * 0.033,
  );
  a.rotation.x = 1.57 + Math.sin(i) * 0.27;
  a.rotation.y = 0.04 * i;
}
for (let i = 0; i < 8; i++) {
  const b = swirl(golden, i % 2 ? vanilla : "#ff9711");
  b.position.set(Math.sin(i * 0.785) * 1.62, 0, Math.cos(i * 0.785) * 1.62);
  b.scale.setScalar(0.54);
}
const stars = G(effects);
function star(p, c) {
  const geo = shape("star", () => {
    const path = new T.Shape();
    for (let j = 0; j < 10; j++) {
      let a = j * 0.628319,
        r = j % 2 ? 0.103 : 0.23;
      path[j ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
    }
    path.closePath();
    return new T.ExtrudeGeometry(path, {
      depth: 0.04,
      bevelThickness: 0.015,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
  });
  return mesh(p, geo, c, 0, 0, 0);
}
for (let j = 0; j < 4; j++) {
  let a = star(stars, flat(0xffe834));
  a.position.set(Math.sin((j * PI) / 2) * 1.14, 0, Math.cos((j * PI) / 2) * 1.14);
}
const stamps = G(world),
  debris = G(world);
const bits = [],
  puddles = [];
const rainColors = ["#fc4e6f", "#ffa925", "#f9f23e", "#8cdc29", "#37c7f7", "#cf7afd"];
let portrait, span, aspect, heroX, heroZ, bossX, bossZ, aimY, baseZoom, tilt;
function layout() {
  let w = innerWidth,
    h = innerHeight;
  aspect = w / h;
  portrait = aspect < 0.89;
  let top = $("header").getBoundingClientRect().bottom + 10,
    bottom = $("footer").getBoundingClientRect().top - 9;
  let available = Math.max(0.35, (bottom - top) / h);
  tilt = portrait ? 0.45 : 0.249;
  const vertical = portrait ? 6.37 : 4.76;
  span = Math.max(portrait ? 6.06 : 9.55, (aspect * vertical) / available);
  let viewHeight = span / aspect;
  cam.left = -span / 2;
  cam.right = span / 2;
  cam.top = viewHeight / 2;
  cam.bottom = -viewHeight / 2;
  aimY = 1.94 + ((bottom + top - h) * 0.5 * viewHeight) / h / Math.cos(tilt);
  baseZoom = 1;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(1760000 / w / h)));
  renderer.setSize(w, h, false);
  heroX = portrait ? -1.31 : -2.57;
  heroZ = portrait ? 1.87 : 0.44;
  bossX = portrait ? 1.08 : 2.41;
  bossZ = portrait ? -1.28 : -0.06;
  hero.position.set(heroX, 0, heroZ);
  hero.rotation.y = portrait ? 1.21 : 1.027;
  hShadow.position.set(heroX, 0.012, heroZ);
  desk.position.x = portrait ? -0.38 : 1.53;
  desk.position.z = portrait ? -3.51 : -3.29;
}
function hideFX() {
  for (let m of effects.children) m.visible = false;
}
function at(o, p, size = 1, angle = 0) {
  o.visible = true;
  o.position.copy(p);
  o.scale.setScalar(size);
  o.rotation.set(0, 0, angle);
  return o;
}
function spill(pos, c, size) {
  let p = G(stamps, pos.x, 0.024 + Math.random() * 0.012, pos.z);
  oval(p, c, 0, 0, 0, 0.69 * size, 0.019, 0.53 * size);
  for (let j = 0; j < 8; j++) {
    let a = j * 2.39;
    oval(
      p,
      c,
      Math.sin(a) * size * 0.62,
      0.003,
      Math.cos(a) * size * 0.5,
      0.166 * size,
      0.019,
      0.15 * size,
    );
  }
  puddles.push(p);
  if (puddles.length > 7) stamps.remove(puddles.shift());
}
function scatter(pos, c, n = 21, kind = 0) {
  for (let j = 0; j < n; j++) {
    let color = kind === 2 ? rainColors[j % 6] : kind === 1 ? paper : j % 4 ? c : darkChoc;
    let size = 0.05 + Math.random() * 0.1;
    const o = kind
      ? box(
          debris,
          color,
          ...pos.toArray(),
          kind === 1 ? 0.37 : 0.11,
          0.026,
          kind === 1 ? 0.52 : 0.19,
        )
      : oval(debris, color, ...pos.toArray(), size, size * 0.91, size);
    let v = V((Math.random() - 0.5) * 8, Math.random() * 5 + 0.8, (Math.random() - 0.5) * 6);
    bits.push({ o, v, age: 0, kind });
  }
}
function tickBits(dt) {
  for (let j = bits.length - 1; j >= 0; j--) {
    let b = bits[j];
    b.age += dt;
    b.v.y -= (b.kind ? 7.2 : 13.6) * dt;
    b.o.position.addScaledVector(b.v, dt);
    if (b.o.position.y <= 0.06) {
      b.o.position.y = 0.056;
      b.v.y = Math.abs(b.v.y) * 0.31;
      b.v.x *= 0.67;
      b.v.z *= 0.67;
    }
    if (b.o.position.y > 0.1) {
      b.o.rotation.x += dt * 6.6;
      b.o.rotation.z += dt * 4.86;
    }
    if (b.age > 1.17) b.o.scale.multiplyScalar(Math.exp(-dt * 5));
    if (b.age > 1.97) {
      debris.remove(b.o);
      bits.splice(j, 1);
    }
  }
}
let elapsed = 0,
  sceneTime = 0,
  move = -1,
  previous = -1,
  queued = -1,
  energy = 0,
  combo = 0,
  comboLeft = 0,
  shake = 0,
  flash = 0,
  voice = 0,
  banner = 0,
  events = new Set(),
  secret = -1,
  water = 0,
  first = true;
function once(name, t, fn) {
  if (elapsed >= t && !events.has(name)) {
    events.add(name);
    fn();
  }
}
function message(text, dur = 1.73) {
  ui.tag.textContent = text;
  banner = dur;
}
function speak(text, dur = 1.6) {
  ui.speech.textContent = text;
  voice = dur;
}
function sync() {
  buttons.forEach((b, i) => {
    b.classList.toggle("active", move === i);
    b.classList.toggle("next", queued === i);
  });
  buttons[7].classList.toggle("ready", energy >= 100);
  ui.energy.querySelector("i").style.width = energy + "%";
  ui.energy.querySelector("b").textContent = energy + "%";
  ui.found.textContent = save.unlocked.length + "/3";
  ui.sound.classList.toggle("off", save.muted);
  ui.sound.setAttribute("aria-pressed", String(!save.muted));
  const hint =
    queued !== -1
      ? "下一招 · " + moves[queued][0]
      : energy === 100
        ? "大招就绪！点黄金大招"
        : move >= 0
          ? moves[move][0] + "　·　可预选下一招"
          : first
            ? "点下方招式开炮！"
            : "最高连击 × " + save.best;
  ui.hint.textContent = hint;
}
function attack(i) {
  if (ui.guide.open || i < 0 || i > 7) return;
  wake();
  if (i === 7 && energy < 100) {
    message("还差 " + (100 - energy) + "% 臭气！", 1.24);
    tone(242, 112, 0.18, 0.13);
    return;
  }
  if (move >= 0) {
    queued = i;
    sync();
    return;
  }
  secret = secrets.findIndex(([a, b]) => previous === a && i === b && comboLeft > 0);
  if (i === 7) energy = 0;
  first = false;
  elapsed = 0;
  events.clear();
  move = i;
  queued = -1;
  voice = 0;
  banner = 0;
  ui.tag.textContent = "";
  if (secret !== 0) bandage.visible = false;
  if (secret !== 1) suction.visible = false;
  hat.visible = false;
  if (secret >= 0) {
    if (!save.unlocked.includes(secret)) {
      save.unlocked.push(secret);
      persist();
    }
    message("隐藏技 · " + secrets[secret][2], 1.6);
    tone(371, 950, 0.31, 0.16, "triangle");
  }
  fart(i === 7 ? 13 : i === 1 ? 9 : 5);
  sync();
}
function strike(origin, sz = 1, shade = cocoa, last = true) {
  splosh(sz > 1.1);
  flash = 0.52;
  shake = 0.118 * sz;
  if (last) {
    const name = secret >= 0 ? secrets[secret][3] : moves[move][2];
    speak(name, 1.47);
  }
  combo++;
  comboLeft = 3.48;
  save.hits++;
  save.best = Math.max(save.best, combo);
  persist();
  if (last) energy = Math.min(100, energy + moves[move][4]);
  ui.combo.querySelector("b").textContent = combo;
  ui.zap.textContent = moves[move][1];
  scatter(origin, shade, Math.round(20 * sz), move === 7 ? 2 : 0);
  if ([0, 1, 6, 7].includes(move)) mark(shade, sz * 0.89);
  if (last && move !== 2 && move !== 3) spill(V(bossX - 0.47, 0.04, bossZ + 0.32), shade, sz);
  if (last && sz > 1.1) scatter(V(1, 1.58, -2.61), paper, 12, 1);
  sync();
}
function clean() {
  move = previous = queued = secret = -1;
  energy = combo = comboLeft = shake = flash = 0;
  first = true;
  hideFX();
  resetProps();
  debris.clear();
  stamps.clear();
  bits.length = puddles.length = 0;
  ui.tag.textContent = "";
  water = 0.71;
  wake();
  hiss(5500, 0.86, 0.54);
  tone(511, 150, 0.624, 0.154);
  speak("洗干净了？继续开会！");
  sync();
}
function position(el, p, offset = 0) {
  p.project(cam);
  const half = el.offsetWidth / 2 + 6;
  el.style.left =
    Math.max(half, Math.min(innerWidth - half, innerWidth * (0.5 + 0.5 * p.x))) + "px";
  el.style.top = innerHeight * (0.5 - 0.5 * p.y) + offset + "px";
}
function path(m, a, b, t, arc, size, spin = 0) {
  if (t < 0 || t >= 1) return;
  const p = a.clone().lerp(b, t);
  p.y += 4 * t * (1 - t) * arc;
  at(m, p, size * (0.82 + 0.18 * t), spin * t);
}
function animate(dt) {
  let t = elapsed,
    i = move,
    idle = sceneTime;
  let h = 0,
    back = 0,
    turn = 0,
    tiltBack = 0,
    squash = 0,
    recoil = 0,
    focus = 0,
    roll = 0,
    spinFace = 0;
  const start = V(heroX + 1.23, 1.67, heroZ + 0.55),
    end = V(bossX - 0.48, 2.52, bossZ + 0.68);
  if (portrait) start.set(heroX + 0.93, 1.64, heroZ + 0.14);
  hideFX();
  if (i >= 0) {
    const duration = moves[i][3];
    focus = Math.sin(PI * sat(t / duration));
    recoil = Math.sin(PI * sat(t / 0.376));
    if (i === 0) {
      path(shots[0], start, end, t / 0.432, 0.59, 0.78, -4.97);
      once("hit", 0.432, () => strike(end));
      let r = sat((t - 0.432) / 0.562);
      back = 0.67 * Math.sin(r * PI);
      tiltBack = -0.56 * Math.sin(PI * r);
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) {
        const u = t - j * 0.133,
          d = 0.33;
        let target = end.clone().add(V(0, Math.sin(j * 7.6) * 0.5, Math.cos(j * 6.92) * 0.26));
        path(shots[j + 8], start, target, u / d, 0.32 + 0.1 * (j % 3), 0.47, -5);
        once("pop" + j, j * 0.133, () => tone(218, 66, 0.105, 0.17, "square"));
        once("h" + j, j * 0.133 + d, () => strike(target, 0.57, cocoa, j === 5));
      }
      recoil = 0.65 * Math.abs(Math.sin(t * 23)) * sat((1 - t) * 4);
      if (t > 0.33) {
        back = 0.46 * Math.abs(Math.sin((t - 0.33) * 21)) * focus;
        tiltBack = -back;
        spinFace = 0.27 * Math.sin(t * 32) * focus;
      }
    } else if (i === 2) {
      path(shots[2], start, end, t / 0.408, 0.743, 1.14, -7);
      once("hit", 0.408, () => {
        bandage.visible = true;
        strike(end, 0.85, cream);
        scatter(end, paper, 14, 1);
      });
      let u = sat((t - 0.408) / 0.77);
      turn = TAU * ease(u);
      h = 0.37 * Math.sin(PI * u);
    } else if (i === 3) {
      if (t < 0.383) {
        path(shots[3], start, end, t / 0.383, 0.239, 0.91, 1.39);
      }
      once("hit", 0.383, () => {
        suction.visible = true;
        strike(end, 0.78, red);
        tone(255, 940, 0.28, 0.218);
      });
      let u = sat((t - 0.38) / 1.07);
      back = -0.69 * Math.sin(u * PI) * Math.sin(u * PI * 2);
      spinFace = 0.33 * Math.sin(u * PI * 4) * Math.sin(PI * u);
      if (secret === 0)
        once("rip", 0.893, () => {
          bandage.visible = suction.visible = false;
          scatter(end, paper, 24, 1);
          tone(386, 1350, 0.325, 0.174);
        });
    } else if (i === 4) {
      path(shots[4], start, end, t / 0.457, 0.36, 0.91, -1.47);
      once("hit", 0.457, () => {
        strike(end, 1.31);
        hiss(2300, 1.29, 0.62);
      });
      let u = sat((t - 0.457) / 1.14);
      h = (secret === 1 ? 2.36 : 1.76) * Math.sin(PI * u);
      turn = TAU * ease(u) * (secret === 1 ? 2 : 1);
      roll = 0.39 * Math.sin(PI * 2 * u);
      if (h > 0.1) {
        const jet = at(shots[4], V(bossX, h - 0.19, bossZ), 0.97);
        jet.rotation.z = 0;
        once("puff" + Math.floor(u * 12), 0, () => scatter(jet.position, vanilla, 4, 2));
      }
      once("land", 1.61, () => {
        bounceFX();
        suction.visible = false;
      });
    } else if (i === 5) {
      let u = sat((t - 0.23) / 1.57),
        p = V().lerpVectors(start, V(bossX, 0, bossZ), ease(t / 0.58));
      const whirl = at(vortex, p, Math.sin(PI * u) ** 0.44);
      whirl.rotation.y = t * 11;
      turn = TAU * 4 * ease(u);
      h = 0.51 * Math.sin(u * PI);
      roll = 0.33 * Math.sin(t * 15) * focus;
      once("hit", 0.54, () => {
        strike(end, 1.21, mint);
        hiss(2670, 1.44, 0.65);
      });
      once("paper", 1.037, () => scatter(V(bossX, 2, bossZ), paper, 19, 1));
    } else if (i === 6) {
      const drop = sat((t - 0.339) / 0.49),
        raise = sat((t - 1.42) / 0.51);
      const impact = Math.sin(sat((t - 0.828) / 1.17) * PI) ** 0.42;
      squash = 0.76 * impact;
      turn = secret === 2 ? TAU * 3 * ease(t / 1.94) : 0;
      if (t > 0.22 && t < 1.93) {
        const size = (portrait ? 1.86 : 2.2) * (1 - raise) + 0.34;
        const y = (1 - drop * drop) * 5.5 + 3.26 * (1 - squash) + 0.46 * size;
        at(shots[6], V(bossX, y, bossZ), size).rotation.x = -0.19;
      }
      once("up", 0.22, () => tone(1374, 119, 0.633, 0.169));
      once("hit", 0.828, () => strike(end, 1.83));
      once("hat", 1.919, () => {
        hat.visible = true;
        tone(225, 740, 0.2, 0.13);
      });
    } else if (i === 7) {
      const u = sat((t - 0.47) / 2.39);
      let sun = V().lerpVectors(start, V(bossX, 2, bossZ), ease(t / 0.76));
      at(golden, sun, 1.25 * Math.sin(u * PI) ** 0.42);
      golden.rotation.y = t * 7.1;
      turn = TAU * 4 * ease(u);
      h = 1.07 * Math.sin(u * PI);
      roll = 0.41 * Math.sin(t * 12) * focus;
      for (let j = 0; j < 6; j++) {
        const k = t - 0.15 - j * 0.259;
        path(shots[8 + j], start, end, k / 0.48, 0.85 + Math.sin(j) * 0.45, 0.76, 5);
        once("smack" + j, 0.63 + j * 0.259, () => strike(end, 0.69, vanilla, false));
      }
      const drop = sat((t - 1.78) / 0.57);
      if (t > 1.78 && t < 2.8)
        at(shots[7], V(bossX, 8.2 - 6 * drop * drop, bossZ), 2.825 * (1 - ease((t - 2.37) / 0.43)));
      once("end", 2.35, () => {
        strike(end, 2.2, vanilla);
        scatter(end, vanilla, 61, 2);
        hat.visible = true;
      });
      squash = 0.66 * Math.sin(PI * sat((t - 2.35) / 0.8));
    }
  }
  function bounceFX() {
    shake = 0.16;
    splosh(true);
    scatter(V(bossX, 0.1, bossZ), cocoa, 12);
  }
  const jolt = flash / 0.52;
  hero.position.z = heroZ;
  cart.position.x = -0.19 * recoil;
  cart.rotation.x = -0.206 * recoil;
  turret.rotation.x = -0.32 - 0.33 * recoil;
  ammo.visible = move < 0 || elapsed > 0.54;
  pilot.position.y = 1.266 + Math.sin(idle * 3.4) * 0.036;
  mask.rotation.z = Math.sin(idle * 2) * 0.048 - 0.18 * recoil;
  mask.rotation.y = -0.37 + 0.072 * Math.sin(idle * 2.4);
  ears.forEach((o, j) => (o.rotation.x = 0.22 * Math.sin(idle * 4 + j)));
  boss.position.set(bossX + back, h, bossZ);
  boss.rotation.set(tiltBack, -0.49 + turn, roll - 0.18 * jolt);
  boss.scale.set(1 + squash * 0.29, 1 - squash, 1 + squash * 0.29);
  bShadow.position.set(bossX + back, 0.012, bossZ);
  bShadow.material.opacity = 0.67 - h * 0.2;
  tv.rotation.z = 0.049 * Math.sin(idle * 2.64) + spinFace - 0.26 * jolt;
  tv.rotation.x = -0.081 + 0.037 * Math.sin(idle * 2.9);
  tv.position.y = 1.31 + 0.046 * Math.sin(idle * 3.18);
  crown.visible = !hat.visible && !bandage.visible;
  crown.position.y = 0.851 + jolt * 0.238;
  tie.rotation.x = -0.159 - jolt * 1.12 - 0.33 * focus;
  for (const { s, arm } of arms) {
    arm.rotation.z = s * (0.22 + 0.112 * Math.sin(idle * 4.46) + 1.28 * focus + 1.11 * jolt);
    arm.rotation.x = -0.13 - 0.162 * Math.sin(3 * idle);
  }
  const dizzy = flash > 0.118 || squash > 0.23 || Math.abs(roll) > 0.27;
  for (const { bar, brow, cross, s } of eyes) {
    cross.visible = dizzy;
    bar.visible = brow.visible = !dizzy;
    bar.scale.y = (idle % 3.5 < 0.114 ? 0.09 : 0.84) + focus * 0.28;
    brow.rotation.z = s * (0.38 - 0.926 * focus);
    bar.material = brow.material = focus > 0.27 ? aqua : glow;
  }
  mouth.scale.y =
    0.027 + 0.109 * sat(jolt + focus * 0.6) + (voice > 0 ? 0.036 * (1 + Math.sin(idle * 23)) : 0);
  moustache.rotation.z = 0.146 * Math.sin(idle * 6) * focus;
  if (dizzy) {
    at(stars, V(bossX + back, h + (1 - squash) * 3.94, bossZ));
    stars.rotation.y = idle * 4.3;
  }
  let zoom =
    (1 -
      (i === 6 ? 0.12 * focus : 0) +
      focus * (portrait ? 0.005 : 0.048) -
      h * 0.097 -
      Math.max(0, back) * 0.07) *
    baseZoom;
  cam.zoom = zoom;
  cam.updateProjectionMatrix();
  let tx = focus * bossX * 0.285 + Math.max(0, back) * 0.43 + shake * (Math.random() - 0.5),
    ty = aimY + shake * (Math.random() - 0.5) + h * 0.32;
  cam.position.set(tx, ty + 18 * Math.sin(tilt), 18 * Math.cos(tilt));
  cam.lookAt(tx, ty, 0);
  cam.updateMatrixWorld();
  ui.zap.style.opacity = sat(flash * 5);
  if (flash > 0) position(ui.zap, V(bossX - 0.46, 3.69 + (1 - jolt) * 0.32, bossZ), -7);
  ui.speech.hidden = voice <= 0 || flash > 0 || focus > 0.28;
  if (!ui.speech.hidden) {
    position(ui.speech, V(bossX, 3.79, bossZ), -14);
    if (portrait && innerHeight < 680)
      ui.speech.style.top =
        Math.max(
          parseFloat(ui.speech.style.top),
          $("header").getBoundingClientRect().bottom + ui.speech.offsetHeight + 6,
        ) + "px";
  }
  ui.combo.style.opacity = comboLeft > 0 ? 1 : 0;
  if (i >= 0 && t >= moves[i][3]) {
    previous = move;
    move = -1;
    let next = queued;
    queued = -1;
    sync();
    if (next >= 0) attack(next);
  }
}
ui.sound.onclick = () => {
  save.muted = !save.muted;
  persist();
  sync();
  wake();
  tone(420, 820, 0.14, 0.12);
};
ui.wash.onclick = clean;
ui.book.onclick = () => {
  ui.stats.textContent = "累计命中 " + save.hits + " 次　最高连击 × " + save.best;
  ui.secrets.innerHTML = secrets
    .map(
      ([a, b, title], i) =>
        "<div>" +
        moves[a][0] +
        " → " +
        moves[b][0] +
        "　<b>" +
        (save.unlocked.includes(i) ? "✓ " + title : "？？？") +
        "</b></div>",
    )
    .join("");
  ui.guide.showModal();
};
$("#close").onclick = $("#back").onclick = () => ui.guide.close();
addEventListener("keydown", (e) => {
  if (e.repeat || ui.guide.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (/^[1-8]$/.test(e.key)) attack(+e.key - 1);
  if (e.code === "Space") {
    e.preventDefault();
    attack(0);
  }
  if (e.code === "KeyR") clean();
});
ui.stage.onclick = (e) => {
  const center = boss.localToWorld(V(0, 1.9, 0)).project(cam);
  const dist = Math.hypot(
    e.clientX - innerWidth * (0.5 + 0.5 * center.x),
    e.clientY - innerHeight * (0.5 - 0.5 * center.y),
  );
  if (dist < (2.1 * innerWidth * cam.zoom) / span) attack(0);
};
const washFX = document.createElement("div");
washFX.style.cssText =
  "position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent,#acffff 28%,#fff 60%,transparent);opacity:0";
ui.stage.after(washFX);
addEventListener("resize", layout);
Promise.allSettled([...document.images].map((img) => img.decode())).then(layout);
sync();
layout();
voice = 4;
function step(dt) {
  if (ui.guide.open) return;
  elapsed += dt;
  sceneTime += dt;
  comboLeft = Math.max(0, comboLeft - dt);
  if (!comboLeft) combo = 0;
  shake *= Math.exp(-dt * 12);
  flash = Math.max(0, flash - dt);
  voice -= dt;
  banner -= dt;
  if (banner <= 0 && ui.tag.textContent) ui.tag.textContent = "";
  if (water > 0) {
    water = Math.max(0, water - dt);
    washFX.style.opacity = String(Math.sin((PI * water) / 0.71) * 0.88);
    washFX.style.transform = "translateY(" + (1 - water / 0.355) * 92 + "%)";
  }
  tickBits(dt);
  animate(dt);
}
let lastTime;
function frame(now) {
  const dt = lastTime === undefined ? 0 : Math.min(0.075, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  if (!document.hidden && !ui.guide.open) {
    step(dt);
    renderer.render(world, cam);
    $("#fill").hidden = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
