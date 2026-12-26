"use strict";
const play = $("#play"),
  ctx = play.getContext("2d"),
  sea = $("#sea"),
  panel = $("#panel"),
  inside = $("#body"),
  tools = [...document.querySelectorAll("[data-tool]")];
let W,
  H,
  dpr,
  aspect,
  renderSea,
  clock = 2.76,
  last = 0,
  painted = -1,
  phase = -1,
  offset = 0,
  tool = 0,
  day = 0,
  sunset = 0,
  collection = {},
  persist = true,
  sound = true,
  drag = null,
  items = [],
  prints = [],
  spray = [],
  flights = [],
  birds = [],
  palmLeaf,
  palmShade,
  marks = [],
  rng = prng(71839),
  hintTimer,
  toastTimer,
  started = false;
const storeKey = "golden-tide-v1";
try {
  let old = JSON.parse(localStorage.getItem(storeKey));
  if (old?.collection) {
    collection = old.collection;
    sound = old.sound;
    day = sunset = old.day;
  }
} catch {
  persist = false;
}
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ collection, sound, day }));
  } catch {
    persist = false;
  }
}
const dataURL = icons.map((a) => a.toDataURL());
function counts() {
  let all = Object.values(collection);
  $("#total").textContent = all.reduce((a, b) => a + b.n, 0);
  $("#count").textContent = all.length + "/12";
}
function tip(msg, d = 3600) {
  $("#tip").textContent = msg;
  $("#tip").classList.remove("fade");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => $("#tip").classList.add("fade"), d);
}
function toast(msg) {
  $("#haul").textContent = msg;
  $("#haul").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#haul").classList.remove("show"), 2350);
}
function settings() {
  $("#sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="' +
    (sound ? "M16 8Q20 12 16 16M19 5Q26 12 19 19" : "M16 9L22 15M22 9L16 15") +
    '"/></svg>';
  $("#sound").setAttribute("aria-pressed", String(sound));
  $("#sun").innerHTML =
    '<svg viewBox="0 0 24 24">' +
    (day
      ? '<circle cx="12" cy="12" r="5"/><path d="M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5"/>'
      : '<path d="M2 16H22M5 20H19M6 16A6 6 0 0 1 18 16M12 2V6M3 7L5 9M21 7L19 9"/>') +
    "</svg>";
  $("#sun").setAttribute("aria-pressed", String(!!day));
}
let resting = false;
$("#rest").onclick = () => {
  resting = !resting;
  $("#beach").classList.toggle("resting", resting);
  $("#rest").setAttribute("aria-label", resting ? "恢复界面" : "隐藏界面看海");
  $("#rest").title = resting ? "恢复界面" : "隐藏界面看海";
  $("#rest path").setAttribute(
    "d",
    resting
      ? "M3 9H9V3M21 9H15V3M3 15H9V21M21 15H15V21"
      : "M3 9V4H9M15 4H21V9M3 15V20H9M15 20H21V15",
  );
};
let audio, master, surf, filter, noise;
function wake() {
  if (!sound) return;
  try {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = 0.55;
      master.connect(audio.destination);
      noise = audio.createBuffer(2, audio.sampleRate * 6, audio.sampleRate);
      for (let i = 0; i < 2; i++) {
        let b = noise.getChannelData(i);
        for (let j = 0; j < b.length; j++) b[j] = Math.random() * 2 - 1;
      }
      let src = audio.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      surf = audio.createGain();
      surf.gain.value = 0.1;
      filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 720;
      filter.Q.value = -3;
      src.connect(filter).connect(surf).connect(master);
      src.start();
      let low = audio.createBiquadFilter();
      low.frequency.value = 172;
      let level = audio.createGain();
      level.gain.value = 0.42;
      src.connect(low).connect(level).connect(master);
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
function fx(what) {
  if (!audio || !sound) return;
  let t = audio.currentTime,
    amp = audio.createGain(),
    f = audio.createBiquadFilter(),
    source = audio.createBufferSource();
  source.buffer = noise;
  f.type = "bandpass";
  f.frequency.value = what === "dig" ? 530 : 1340;
  f.Q.value = 1.6;
  amp.gain.setValueAtTime(0.32, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + 0.31);
  source.connect(f).connect(amp).connect(master);
  source.start(t);
  source.stop(t + 0.32);
  if (what === "pick" || what === "rare") {
    let osc = audio.createOscillator(),
      g = audio.createGain();
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(what === "rare" ? 1260 : 760, t + 0.09);
    g.gain.setValueAtTime(0.086, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.4);
  }
}
document.addEventListener("pointerdown", wake, { capture: true });
document.addEventListener("visibilitychange", () => {
  last = 0;
  if (!audio) return;
  if (document.hidden) audio.suspend();
  else if (sound) wake();
});
$("#sound").onclick = () => {
  sound = !sound;
  if (sound) wake();
  if (master) master.gain.setTargetAtTime(sound ? 0.55 : 0, audio.currentTime, 0.045);
  settings();
  save();
};
$("#sun").onclick = () => {
  day = 1 - day;
  settings();
  save();
};
function choose(i, show = true) {
  tool = i;
  tools.forEach((b, j) => {
    b.classList.toggle("selected", j === i);
    b.setAttribute("aria-pressed", String(j === i));
  });
  if (show)
    tip(
      [
        "点贝壳拾取，遇到海星可拍照记录",
        "找冒泡的小孔，连续点两次挖开",
        "等浪退后，瞄准横着跑的小螃蟹",
      ][i],
    );
}
tools.forEach((b, i) => (b.onclick = () => choose(i)));
function add(type, x, y, id) {
  let s = species[id],
    angle = (rng() - 0.5) * (type === 2 ? 0.62 : tau),
    sz = 0.84 + rng() * 0.37;
  items.push({
    type,
    x,
    y,
    id,
    angle,
    sz,
    cm: (s.cm * sz).toFixed(1),
    seed: rng() * 90,
    dug: 0,
    born: clock,
  });
}
function setup() {
  for (let i = -1; i <= 1; i++) {
    let a = i + 1;
    add(0, i + 0.16, 0.745, [5, 0, 2][a]);
    add(1, i + 0.34, 0.64, [6, 1, 7][a]);
    add(0, i + 0.49, 0.567, [2, 3, 5][a]);
    add(2, i + 0.735, 0.688, [8, 8, 9][a]);
    add(0, i + 0.9, 0.59, [4, 2, 4][a]);
    add(0, i + 0.55, 0.752, [0, 4, 0][a]);
  }
  for (let i = 0; i < 770; i++)
    marks.push({
      x: rng() * 3 - 1,
      y: 0.438 + rng() * 0.59,
      s: rng() ** 4 * 6 + 0.45,
      al: rng(),
      a: rng() * 6,
    });
}
function wash() {
  for (let k = -1; k <= 1; k++) {
    let group = items.filter((o) => Math.floor(o.x) === k);
    if (group.length >= 6) continue;
    let roll = Math.random(),
      type = roll < 0.52 ? 0 : roll < 0.82 ? 1 : 2;
    if (!group.some((o) => o.type === 1)) type = 1;
    else if (!group.some((o) => o.type === 2)) type = 2;
    let set = [
      [0, 2, 3, 4, 5, 7],
      [1, 6, 7, 2, 5],
      [8, 8, 8, 9],
    ][type];
    let id = set[Math.floor(Math.random() * set.length)];
    if (type !== 2 && Math.random() < 0.17) id = type === 1 ? 11 : 10;
    for (let n = 0; n < 45; n++) {
      let x = k + 0.08 + Math.random() * 0.84,
        y = 0.512 + Math.random() * 0.192;
      if (group.every((o) => Math.hypot((o.x - x) * Math.max(0.5, aspect), o.y - y) > 0.105)) {
        add(type, x, y, id);
        break;
      }
    }
  }
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  aspect = W / H;
  dpr = Math.min(devicePixelRatio, 2, 2560 / Math.max(W, H));
  const ratio = Math.min(1.65, devicePixelRatio, Math.sqrt(1500000 / W / H));
  play.width = Math.round(W * dpr);
  play.height = Math.round(H * dpr);
  sea.width = Math.round(W * ratio);
  sea.height = Math.round(H * ratio);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  painted = -1;
}
function tideY(x) {
  return edge(x * aspect + offset * aspect, clock);
}
function locationOf(o) {
  let crab = o.type === 2;
  let u =
      o.x -
      offset +
      (crab ? 0.063 * Math.sin(clock * 1.14 + o.seed) + 0.016 * Math.sin(clock * 3.1 + o.seed) : 0),
    y = o.y + (crab ? 0.022 * Math.cos(clock * 0.8 + o.seed) : 0);
  let wet = tideY(u - 0.5) - y;
  let sz =
    clamp(Math.min(W, H) * 0.087, 44, 79) *
    o.sz *
    (crab ? 1.32 : 1) *
    (o.id === 3 || o.id === 10 ? 1.28 : 1) *
    (o.type === 1 ? 0.83 : 1);
  return { x: u * W, y: y * H, wet, sz };
}
function oval(x, y, w, h, ang, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, ang, 0, tau);
  ctx.fill();
}
function drawHole(o, p) {
  let { x, y, sz } = p,
    r = sz * (o.dug ? 0.31 : 0.15);
  ctx.save();
  ctx.translate(x, y);
  let fill = ctx.createRadialGradient(0, -r * 0.25, 0, 0, 0, r * 1.4);
  for (let [n, color] of [
    [0, "#2c2016"],
    [0.47, "#573b20"],
    [0.65, "#99612c"],
    [0.76, "#ebc185"],
    [0.88, "#a3744088"],
    [1, "#75523300"],
  ])
    fill.addColorStop(n, color);
  oval(0, 0, r * 1.5, r, 0, fill);
  for (let j = 0; j < 20; j++) {
    let a = j * 7.7 + o.seed;
    oval(
      Math.cos(a) * r * (1.15 + 0.37 * Math.sin(j)),
      Math.sin(a) * r * 0.8,
      r * 0.13,
      r * 0.08,
      a,
      j % 3 ? "#8f5b2b9e" : "#ffe6b4",
    );
  }
  if (o.dug) {
    ctx.drawImage(icons[o.id], -0.25 * sz, -0.32 * sz, 0.51 * sz, 0.46 * sz);
  }
  for (let i = 0; i < 4; i++) {
    let t = (clock * 0.54 + o.seed + i * 0.26) % 1;
    let u = Math.sin(i * 17 + t * 4) * r * 0.7,
      v = -t * sz * 0.61;
    ctx.globalAlpha *= 1 - t * 0.37;
    let b = sz * (0.067 + 0.028 * Math.sin(i + o.seed));
    oval(u, v, b, b, 0, "#d3fff969");
    ctx.strokeStyle = "#fffbecdd";
    ctx.lineWidth = 1.15;
    ctx.stroke();
    oval(u - b * 0.33, v - b * 0.35, b * 0.29, b * 0.26, 0, "white");
  }
  ctx.restore();
}
function drawItem(o) {
  const p = locationOf(o),
    { x, y, wet, sz } = p;
  if (x < -100 || x > W + 100 || wet > (sz / H) * 0.68 + 0.021) return;
  ctx.save();
  ctx.globalAlpha = clamp((clock - o.born) * 2);
  if (wet > -(sz / H + 0.027)) {
    ctx.beginPath();
    for (let i = -1; i <= 1.05; i += 0.05) {
      let u = x + i * sz;
      let shore = tideY(u / W - 0.5) * H + 0.004 * H * Math.sin(i * 9 + clock * 3);
      ctx.lineTo(u, shore);
    }
    ctx.lineTo(x + sz, y + sz * 1.6);
    ctx.lineTo(x - sz, y + sz * 1.6);
    ctx.clip();
  }
  if (o.type === 1) {
    drawHole(o, p);
    ctx.restore();
    return;
  }
  ctx.translate(x, y);
  ctx.scale(1, 0.82);
  ctx.rotate(o.angle + (o.type === 2 ? 0.063 * Math.sin(clock * 9) : 0));
  ctx.shadowColor = "#492409a6";
  ctx.shadowOffsetX = sz * -0.062 * dpr;
  ctx.shadowOffsetY = sz * 0.073 * dpr;
  ctx.shadowBlur = sz * 0.075 * dpr;
  ctx.drawImage(icons[o.id], -sz * 0.5, -sz * 0.5, sz, sz);
  ctx.shadowColor = "transparent";
  if (species[o.id].rare && Math.sin(o.seed + clock * 2.7) > 0.79) {
    ctx.fillStyle = "#fffeed";
    let r = sz * 0.18 * Math.pow(Math.sin(o.seed + clock * 2.7), 10);
    ctx.translate(sz * 0.18, -sz * 0.23);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.fill();
  }
  ctx.restore();
}
function flecks(x, y, water) {
  for (let j = 0; j < 23; j++) {
    let a = Math.random() * tau,
      d = 12 + Math.random() * 48;
    spray.push({
      x,
      y,
      vx: Math.cos(a) * d * 2.7,
      vy: -35 - Math.random() * 130,
      d: Math.random() * 2.2 + 1,
      born: clock,
      water,
    });
  }
}
function hit(x, y) {
  if (resting) return;

  let pick = items
    .map((o) => {
      let p = locationOf(o);
      return { ...p, o, d: Math.hypot(p.x - x, p.y - y) };
    })
    .sort((a, b) => a.d - b.d)
    .find((p) => p.d < Math.max(28, p.sz * 0.57));
  if (!pick || pick.wet > Math.min(0.03, (pick.sz / H) * 0.32)) {
    let water = y / H < tideY(x / W - 0.5);
    if (y / H < 0.2) return;
    if (water) {
      flecks(x, y, true);
      fx("water");
      tip("等浪花退去，再看看沙滩上留下了什么", 2300);
    } else {
      prints.push({ x: x / W + offset, y: y / H, t: clock, kind: tool === 1 ? "hole" : "mark" });
      flecks(x, y, false);
      fx("dig");
      if (tool === 1) tip("试着挖冒泡的小孔", 2100);
    }
    return;
  }
  takeFind(pick, x, y);
}
function takeFind(pick, x, y) {
  let o = pick.o;
  if (o.type !== tool) {
    choose(o.type, false);
    tip(
      ["已换成拾取，轻点一下收集", "已换小铲，点冒泡的地方挖沙", "已换蟹钳，趁它没跑远再点一下"][
        o.type
      ],
    );
    return;
  }
  flecks(x, y, false);
  if (o.type === 1 && !o.dug) {
    o.dug = 1;
    fx("dig");
    tip("找到了！再挖一下", 2900);
    return;
  }
  let s = species[o.id],
    prior = collection[o.id],
    newBest = prior && +o.cm > prior.best;
  collection[o.id] = { n: (prior?.n || 0) + 1, best: Math.max(prior?.best || 0, +o.cm) };
  items.splice(items.indexOf(o), 1);
  if ($("#walkUI").hidden)
    prints.push({
      x: pick.x / W + offset,
      y: pick.y / H,
      t: clock,
      kind: o.type === 1 ? "hole" : "mark",
    });
  flights.push({ x: pick.x, y: pick.y, sz: pick.sz, id: o.id, t: clock });
  fx(s.rare === 2 ? "rare" : "pick");
  toast((!prior ? "新发现　" : newBest ? "新纪录　" : "") + s.name + "　" + o.cm + " cm");
  tip(
    s.kind === "star"
      ? "已拍照记录，让海星回到海里"
      : s.kind === "crab"
        ? "已记录并放生　·　等待下一波海浪"
        : "收进小桶了　·　沿着水线寻找更多",
    2400,
  );
  save();
  counts();
}
function panTo(v) {
  offset = clamp(v, -1, 1);
  painted = -1;
}
play.onpointerdown = (e) => {
  if (drag) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, v: offset, moved: false };
  play.setPointerCapture(e.pointerId);
};
play.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  let dx = e.clientX - drag.x;
  if (Math.abs(dx) > 7) drag.moved = true;
  if (drag.moved) panTo(drag.v - dx / W);
};
play.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (!drag.moved && Math.abs(e.clientY - drag.y) < 18) hit(e.clientX, e.clientY);
  drag = null;
};
play.onpointercancel = play.onlostpointercapture = (e) => {
  if (e.pointerId === drag?.id) drag = null;
};
addEventListener("keydown", (e) => {
  if (panel.open) return;
  if ($("#walkUI").hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
    panTo(offset + (e.key === "ArrowLeft" ? -0.13 : 0.13));
  if (["1", "2", "3"].includes(e.key)) choose(+e.key - 1);
});

function coast() {
  let x = ((0.71 - offset * 0.061 + clock * 0.00055) % 1) * W,
    y = H * (0.225 + 0.0017 * Math.sin(clock * 1.95));
  ctx.save();
  ctx.translate(x, y);
  let k = clamp(H * 0.052, 21, W * 0.07);
  ctx.scale(k, k);
  ctx.rotate(0.032 * Math.sin(clock * 2));
  ctx.globalAlpha = 0.93;
  ctx.fillStyle = "#594a40";
  ctx.beginPath();
  ctx.moveTo(-0.52, 0);
  ctx.lineTo(0.48, -0.02);
  ctx.lineTo(0.31, 0.07);
  ctx.lineTo(-0.32, 0.08);
  ctx.fill();
  ctx.lineWidth = 0.014;
  ctx.strokeStyle = "#615742";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -1.02);
  ctx.stroke();
  ctx.fillStyle = "#fff9e6";
  ctx.beginPath();
  ctx.moveTo(-0.036, -1);
  ctx.lineTo(-0.44, -0.06);
  ctx.lineTo(-0.027, -0.079);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f9e3b4";
  ctx.beginPath();
  ctx.moveTo(0.04, -0.85);
  ctx.quadraticCurveTo(0.29, -0.61, 0.39, -0.07);
  ctx.lineTo(0.04, -0.08);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    oval(0.1 * Math.sin(clock * 2 + i * 21), 0.12 + i * 0.063, 0.38 - i * 0.058, 0.014, 0, "#fffa");
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    let u = (((clock * 0.005 + 0.46 + i * 0.035 + 1 - offset * 0.06) % 1.3) - 0.13) * W;
    let q = H * (0.104 + 0.026 * Math.sin(clock * 0.41 + 4 * i));
    let r = clamp(0.015 * H, 5, 14) * (1 - i * 0.11);
    ctx.beginPath();
    ctx.moveTo(u - r, q + r * 0.35 * Math.sin(3 * clock + i));
    ctx.quadraticCurveTo(u - 0.29 * r, q - 0.48 * r, u, q + 0.12 * r);
    ctx.quadraticCurveTo(u + 0.38 * r, q - 0.55 * r, u + r, q + r * 0.33 * Math.sin(3 * clock + i));
    ctx.strokeStyle = "#30434fbc";
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }
}
function ground() {
  for (let o of marks) {
    let x = o.x - offset;
    if (x < 0 || x > 1 || o.y < tideY(x - 0.5)) continue;
    let a = x * W,
      b = o.y * H,
      k = o.s * clamp(W / 1110, 0.62, 1.35) * 0.86;
    oval(a - k * 0.27, b + k * 0.51, k * 1.14, k * 0.68, o.a, "#63360e62");
    ctx.save();
    ctx.translate(a, b);
    ctx.rotate(o.a);
    let col = ctx.createLinearGradient(-k, 0, k, k);
    col.addColorStop(0, o.al > 0.65 ? "#dec7a6" : o.al > 0.36 ? "#cfaf80" : "#fff0c8");
    col.addColorStop(0.9, o.al > 0.65 ? "#6c4a31" : "#94734a");
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      let b = (i * tau) / 7,
        r = k * (0.87 + 0.28 * Math.sin(i * 12.3 + o.a * 3));
      ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r * (0.5 + 0.23 * o.al));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  prints = prints.filter((o) => clock - o.t < 17 && o.y > tideY(o.x - 0.5 - offset));
  for (let p of prints) {
    let x = (p.x - offset) * W,
      y = p.y * H,
      r = p.kind === "hole" ? 21 : 12;
    ctx.globalAlpha = Math.max(0, 1 - (clock - p.t) / 17);
    let a = ctx.createRadialGradient(x + 2, y - 2, 2, x, y, r * 1.4);
    for (let [n, color] of [
      [0, "#87522e9f"],
      [0.56, "#9b682f87"],
      [0.68, "#ffe59788"],
      [1, "#b67e4100"],
    ])
      a.addColorStop(n, color);
    oval(x, y, r * 1.5, r * 0.95, 0, a);
  }
  ctx.globalAlpha = 1;
  for (let item of items) drawItem(item);
}
function foreground() {
  ctx.save();
  let w = clamp(W * 0.43, 235, 590);
  ctx.globalAlpha = 0.31 - day * 0.06;
  ctx.drawImage(
    palmShade,
    -w * (0.18 + offset * 0.13) + Math.sin(clock * 0.68) * 6,
    H - w * 0.57,
    w,
    w * 0.57,
  );
  ctx.globalAlpha = 0.17;
  ctx.translate(W, H);
  ctx.scale(-1, 1);
  ctx.drawImage(palmShade, -w * (0.26 - offset * 0.14), -w * 0.41, w * 0.76, w * 0.41);
  ctx.restore();
  ctx.save();
  let ww = clamp(W * 0.234, 135, 440);
  ctx.translate(W + ww * (0.08 + offset * 0.14), 0);
  ctx.scale(-1, 1);
  ctx.rotate(0.027 * Math.sin(clock * 0.93));
  ctx.drawImage(palmLeaf, 0, 0, ww, ww * 0.84);
  ctx.restore();
}
function effects() {
  spray = spray.filter((p) => clock - p.born < 0.48);
  for (let p of spray) {
    let q = clock - p.born;
    ctx.globalAlpha = clamp(1 - q * 2.15);
    oval(
      p.x + p.vx * q,
      p.y + p.vy * q + 358 * q * q,
      p.d,
      p.d * 0.82,
      0,
      p.water ? "#eeffff" : "#e0ae6b",
    );
  }
  ctx.globalAlpha = 1;
  flights = flights.filter((f) => clock - f.t < 0.84);
  for (let f of flights) {
    let b = $("#bucket").getBoundingClientRect(),
      t = clamp((clock - f.t) / 0.84),
      p = t * t,
      sz = f.sz * (1 + 1.17 * Math.sin(t * Math.PI) - 0.77 * p);
    let x = mix(f.x, b.x + b.width * 0.5, p),
      y = mix(f.y, b.y + 11, p) - Math.sin(t * Math.PI) * H * 0.22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.48);
    ctx.shadowBlur = 23;
    ctx.shadowColor = "#392f1c5e";
    ctx.shadowOffsetY = 12;
    ctx.drawImage(icons[f.id], -sz * 0.5, -sz * 0.5, sz, sz);
    ctx.restore();
  }
}
function loop(ms) {
  const dt = last ? Math.min(0.25, (ms - last) / 1000) : 0;
  last = ms;
  clock += dt;
  sunset += (day - sunset) * Math.min(1, dt * 2.2);
  let f = Math.floor((clock * 0.89 + 0.12) / tau);
  if (phase !== f) {
    if (phase >= 0) wash();
    phase = f;
  }
  let surge = Math.sin(clock * 0.89 + 0.5);
  $("#tide").textContent = Math.cos(clock * 0.89) > 0.1 ? "海浪涌来" : "潮水渐退";
  if (audio && sound) {
    surf.gain.setTargetAtTime(0.168 + 0.14 * surge, audio.currentTime, 0.12);
    filter.frequency.setTargetAtTime(930 + 510 * surge, audio.currentTime, 0.18);
  }
  if (ms - painted > 31 || painted < 0) {
    renderSea(clock, aspect, offset * aspect, sunset);
    painted = ms;
  }
  ctx.clearRect(0, 0, W, H);
  coast();
  ground();
  foreground();
  if (sunset > 0.005) {
    ctx.fillStyle = "rgba(201,80,7," + sunset * 0.075 + ")";
    ctx.fillRect(0, H * 0.195, W, H * 0.805);
  }
  effects();
  requestAnimationFrame(loop);
}
function show(title, html) {
  $("#panel h2").textContent = title;
  inside.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function book(id) {
  let n = Object.keys(collection).length;
  if (id === undefined) id = species.find((s) => collection[s.i])?.i;
  let s = species[id];
  show(
    "海岸图鉴　" + n + "/12",
    (s
      ? '<div id="detail"><img src="' +
        dataURL[id] +
        '"><div><h3>' +
        s.name +
        "</h3><p>" +
        ["常见", "少见", "珍稀"][s.rare] +
        "　·　最大 " +
        collection[id].best.toFixed(1) +
        " cm</p><p>" +
        s.note +
        "</p></div></div>"
      : "<p>捡贝壳、挖沙洞、用蟹钳捉蟹，记录海边的每一次发现。</p>") +
      '<div class="grid">' +
      species
        .map(
          (v) =>
            '<button class="' +
            (collection[v.i] ? (v === s ? "chosen" : "") : "locked") +
            '"><img alt="" src="' +
            dataURL[v.i] +
            '">' +
            (collection[v.i] ? v.name : "待发现") +
            "<small>" +
            (collection[v.i]
              ? "遇见 " + collection[v.i].n + " 次"
              : v.kind === "crab"
                ? "横行的螃蟹"
                : [1, 6, 11].includes(v.i)
                  ? "冒泡的洞"
                  : "退浪后的沙滩") +
            "</small></button>",
        )
        .join("") +
      "</div>",
  );
  inside.querySelectorAll(".grid button").forEach(
    (el, i) =>
      (el.onclick = () => {
        if (collection[i]) book(i);
        else el.animate([{ opacity: 0.32 }, { opacity: 1 }], { duration: 380 });
      }),
  );
}
$("#book").onclick = () => book();
$("#bucket").onclick = () => {
  let all = species.filter((s) => collection[s.i]);
  show(
    "我的小桶",
    "<p>" +
      (all.length ? "已记录的海星和螃蟹都会放回海里。" : "小桶还是空的，退潮后去捡一枚贝壳吧。") +
      (!persist ? " 浏览器限制存储，本次记录只在当前页面保留。" : "") +
      "</p>" +
      all
        .map(
          (s) =>
            '<div class="list"><img src="' +
            dataURL[s.i] +
            '">' +
            s.name +
            "<span>最大 " +
            collection[s.i].best.toFixed(1) +
            " cm　 × " +
            collection[s.i].n +
            "</span></div>",
        )
        .join("") +
      '<p></p><button class="primary" id="more">查看图鉴</button>',
  );
  $("#more").onclick = () => book();
};
$("#help").onclick = () =>
  show(
    "金贝湾 · 赶海指南",
    "<h3>沿着水线走</h3><p>左右拖动寻找新的沙滩。退浪后会露出更多贝壳和小洞，下一波海浪还可能带来新的发现。轻点右上角的太阳，能切换日落与白昼。点四角形图标可收起操作栏，静静看海。</p><h3>三种工具</h3><p>用手拾取露出的贝壳，给海星拍照。切到小铲，在冒泡的沙洞连点两次。对准横着跑的小螃蟹，轻点蟹钳工具后再点它。点错工具时会自动切到需要的那一种。</p><h3>收藏回忆</h3><p>图鉴中可以查看每种发现的最大尺寸。记录保存在当前浏览器。键盘左右键可移动，数字 1、2、3 切换工具。</p>",
  );
$("#close").onclick = () => panel.close();
panel.onclick = (e) => {
  if (e.target === panel) {
    let b = panel.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      panel.close();
  }
};
async function start() {
  settings();
  counts();
  choose(0, false);
  const art = await Promise.all(["current", "weather", "grains"].map(fetchArt));
  const params = { alpha: false, antialias: false, preserveDrawingBuffer: false };
  if (sea.getContext("webgl2", params) || sea.getContext("webgl", params)) {
    await startWalk(art);
    return;
  }
  resize();
  renderSea = createSea(sea, art);
  palmLeaf = palm(620, 520, false);
  palmShade = palm(690, 410, true);
  let a = sheet(690, 410),
    g = a.getContext("2d");
  g.filter = "blur(5px)";
  g.drawImage(palmShade, 0, 0);
  g.globalCompositeOperation = "destination-in";
  let fade = g.createLinearGradient(0, 0, 0, 410);
  fade.addColorStop(0, "#0000");
  fade.addColorStop(0.27, "#0009");
  fade.addColorStop(0.65, "#000");
  g.fillStyle = fade;
  g.fillRect(0, 0, 690, 410);
  palmShade = a;
  setup();
  started = true;
  $("#loading").hidden = true;
  addEventListener("resize", resize);
  tip("未启用 WebGL，当前为平面模式　·　左右滑动", 6200);
  requestAnimationFrame(loop);
}
start().catch((e) => {
  console.error(e.message || e);
  $("#loading").textContent = "海滩加载失败，点此重试";
  $("#loading").onclick = () => location.reload();
});
