"use strict";
const $ = (s) => document.querySelector(s),
  sky = $("#sky"),
  c = sky.getContext("2d", { alpha: false }),
  modal = $("#modal"),
  inside = $("#inside"),
  focusBar = $("#focus"),
  expBar = $("#exp");
const icons = {
  star: "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM20 2V7M17.5 4.5H22.5",
  book: "M5 3H20V21H5Q2 19 5 17H20M4 18V5Q4 3 6 3M8 3V11L11 9L14 11V3",
  help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12Q12 12.5 12 14M12 17V17.2",
  full: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  plus: "M4 12H20M12 4V20",
  minus: "M4 12H20",
  close: "M5 5L19 19M5 19L19 5",
  aim: "M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M12 1V6M12 18V23M1 12H6M18 12H23M12 12h.2",
  focus: "M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12",
  sun: "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4",
  cam: "M3 6H7L9 3H15L17 6H21Q22 6 22 8V19Q22 20 20 20H4Q2 20 2 19V8Q2 6 3 6ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13",
};
for (const el of document.querySelectorAll("[data-icon]"))
  el.insertAdjacentHTML(
    "afterbegin",
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      icons[el.dataset.icon] +
      '"/></svg>',
  );
const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  tau = Math.PI * 2,
  mint = "#87f4e3",
  gold = "#ffda8b",
  key = "space-observer-01";
let log = {},
  persist = true;
try {
  log = JSON.parse(localStorage.getItem(key)) || {};
} catch {
  persist = false;
}
let W,
  H,
  X,
  Y,
  R,
  dpr,
  target,
  img,
  layer,
  stars,
  dx,
  dy,
  z,
  frame,
  tracking = 0,
  shooting = 0,
  ready = false;
function canvas(w, h) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(devicePixelRatio, 2, 2500 / Math.max(W, H));
  sky.width = W * dpr;
  sky.height = H * dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mobile = W <= 720,
    wide = H <= 520 && W > H;
  X = W * (W > 950 && W / H > 1.2 ? 0.55 : 0.5);
  Y = wide ? H * 0.45 : mobile ? H * 0.49 : H * 0.455;
  R = wide
    ? Math.min(H * 0.31, W * 0.29)
    : mobile
      ? Math.min(W * 0.414, H * 0.266)
      : Math.min(H * 0.327, W * 0.307);
  stars = canvas(Math.round(W * dpr * 1.35), Math.round(H * dpr * 1.35));
  let g = stars.getContext("2d"),
    w = stars.width / dpr,
    h = stars.height / dpr,
    seed = 992;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  g.scale(dpr, dpr);
  g.fillStyle = "#030713";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 370; i++) {
    const x = rnd() * w,
      y = h * (0.96 - (x / w) * 0.86 + (rnd() + rnd() - 1) * 0.52),
      r = (0.01 + rnd() ** 3 * 0.25) * w;
    const a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, i % 3 ? "#1e61900d" : "#7a4aa50c");
    a.addColorStop(1, "#0c193000");
    g.fillStyle = a;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < (w * h) / 185; i++) {
    let x = rnd() * w,
      y = rnd() * h,
      t = rnd() ** 6,
      r = 0.23 + t * 0.89;
    g.fillStyle = ["#a4d5ff", "#bde3ff", "#fed3ac", "#fff"][Math.floor(rnd() * 4)];
    g.globalAlpha = 0.16 + rnd() * 0.68;
    if (t > 0.97) {
      g.shadowColor = "#7dc6ff";
      g.shadowBlur = 6;
      g.fillRect(x - 3, y - 0.28, 6, 0.56);
      g.fillRect(x - 0.28, y - 4, 0.56, 8);
    }
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
    g.shadowBlur = 0;
  }
  requestDraw();
}
function plate(image) {
  const w = image.naturalWidth,
    h = image.naturalHeight,
    l = canvas(w, h),
    g = l.getContext("2d");
  g.drawImage(image, 0, 0);
  g.globalCompositeOperation = "destination-in";
  g.scale(w / 2, h / 2);
  const fade = g.createRadialGradient(1, 1, 0, 1, 1, 1);
  fade.addColorStop(0, "black");
  fade.addColorStop(0.64, "black");
  fade.addColorStop(0.82, "#000b");
  fade.addColorStop(1, "#0000");
  g.fillStyle = fade;
  g.fillRect(0, 0, 2, 2);
  return l;
}
function band(el, v, r) {
  let min = +el.min,
    max = +el.max;
  for (let [p, sign] of [
    ["lo", -1],
    ["hi", 1],
  ])
    el.style.setProperty(
      "--" + p,
      "calc(" +
        ((v - min + sign * r) / (max - min)) * 100 +
        "% + " +
        (7.5 - (15 * (v - min + sign * r)) / (max - min)) +
        "px)",
    );
}
function goto(i, restore) {
  if (window.photoMode) window.photoMode(i);
  stop();
  modal.close();
  target = i === 3 && restore?.ir ? infrared : catalog[i];
  ready = false;
  $("#spectrum").hidden = i !== 3;
  $("#spectrum").textContent = target.ir ? "红外  ⇄  切换可见光" : "可见光  ⇄  切换红外";
  dx = restore?.dx ?? target.x;
  dy = restore?.dy ?? target.y;
  z = restore?.z ?? 1;
  focusBar.value = restore?.f ?? (i === 0 ? 44 : 50);
  expBar.value = restore?.e ?? (i === 0 ? 3 : 4);
  band(focusBar, target.f, 4);
  band(expBar, target.e, 0.47);
  $("#number").textContent = "观测任务  0" + (i + 1) + " / 07";
  $("#name").textContent = target.name;
  $("#info").textContent = target.code + " · " + target.group;
  $("#question").textContent = target.question;
  $("#credit").innerHTML =
    '<a href="' +
    target.url +
    '" target="_blank" rel="noopener">' +
    target.credit +
    '</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 模拟取景';
  const next = (img = new Image());
  img.onload = () => {
    if (img !== next) return;
    layer = plate(img);
    ready = true;
    requestDraw();
  };
  img.onerror = () => {
    if (img === next) {
      $("#hint").textContent = "载入失败，点此重试";
      $("#hint").style.pointerEvents = "auto";
      $("#hint").onclick = () => {
        $("#hint").style.pointerEvents = "";
        $("#hint").onclick = null;
        goto(i);
      };
    }
  };
  img.src = target.src;
  requestDraw();
}
function metrics() {
  let f = +focusBar.value,
    e = +expBar.value,
    df = Math.abs(f - target.f),
    de = e - target.e,
    d = Math.hypot(dx, dy) * z;
  let aim = d < 0.075,
    focused = df <= 4,
    lit = de === 0;
  let score =
    100 -
    Math.round(
      Math.min(36, Math.max(0, d - 0.02) * 110) +
        Math.min(36, df * 1.65) +
        Math.min(28, Math.abs(de) * 8),
    );
  return { ir: !!target.ir, f, e, df, de, d, aim, focused, lit, score, dx, dy, z };
}
function optical({ df, de }, scale) {
  return (
    "blur(" +
    Math.min(13, Math.pow(df / 10, 1.52) * 1.25) * scale +
    "px) brightness(" +
    clamp(Math.pow(1.34, de), 0.12, 4) +
    ")"
  );
}
// Older mobile browsers do not implement CanvasRenderingContext2D.filter.
function expose(g, source, m, scale, x, y, w, h) {
  if ("filter" in g) {
    g.filter = optical(m, scale);
    g.drawImage(source, x, y, w, h);
    return;
  }
  let reduced = source;
  if (m.df > 3) {
    let width = Math.max(24, Math.round(w / (1 + m.df * 0.31)));
    reduced = canvas(width, Math.round((width * h) / w));
    reduced.getContext("2d").drawImage(source, 0, 0, reduced.width, reduced.height);
  }
  let power = clamp(Math.pow(1.34, m.de), 0.12, 4);
  g.save();
  for (let i = 0; i < power; i++) {
    g.globalAlpha = Math.min(1, power - i);
    g.drawImage(reduced, x, y, w, h);
    g.globalCompositeOperation = "lighter";
  }
  g.restore();
}
function ring(x, y, r, color, start = 0, end = tau) {
  c.beginPath();
  c.arc(x, y, r, start, end);
  c.strokeStyle = color;
  c.stroke();
}
function line(x, y, x1, y1, color) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x1, y1);
  c.strokeStyle = color;
  c.stroke();
}
function requestDraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function draw(time) {
  frame = 0;
  if (!target || $("#deck").hidden) return;
  if (tracking) {
    let t = clamp((time - tracking.start) / 650, 0, 1);
    dx = tracking.x * (1 - t) ** 3;
    dy = tracking.y * (1 - t) ** 3;
    if (t === 1) tracking = 0;
    else requestDraw();
  }
  const m = metrics(),
    p = shooting ? clamp((time - shooting.start) / shooting.duration, 0, 1) : 0;
  c.drawImage(stars, (-0.175 + 0.1 * dx) * W, (-0.175 + 0.1 * dy) * H, 1.35 * W, 1.35 * H);
  const S = R * z * 2,
    tx = X + dx * S,
    ty = Y + dy * S;
  if (ready) {
    let w = S * (target.i === 0 ? 1.69 : target.i === 1 ? 1.18 : 1.32),
      h = (w * layer.height) / layer.width;
    c.save();
    c.globalCompositeOperation = "screen";
    expose(c, layer, m, dpr, tx - w / 2, ty - h / 2, w, h);
    c.restore();
  }
  const readyShot = m.aim && m.focused && m.lit;
  c.save();
  c.translate(X, Y);
  ring(0, 0, R, "#c7f5ff50");
  ring(0, 0, R + 9, "#b3e4ff18");
  for (let i = 0; i < 180; i++) {
    let a = (i * tau) / 180,
      b = i % 15 === 0 ? 13 : i % 5 === 0 ? 7 : 3;
    line(
      Math.cos(a) * (R + 2),
      Math.sin(a) * (R + 2),
      Math.cos(a) * (R + 2 + b),
      Math.sin(a) * (R + 2 + b),
      i % 15 ? "#bce3f259" : "#c3fffcd0",
    );
  }
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    ring(0, 0, R - 5, "#caffffa6", -0.055, 0.055);
    line(R - 18, 0, R - 6, 0, "#e1fffdae");
    line(10, 0, 24, 0, "#fff");
    line(24, 0, 35, 0, "#ffffff60");
  }
  ring(0, 0, 6, m.aim ? mint : "#ffffffcf");
  c.restore();
  if (!m.aim && !shooting) {
    const a = Math.atan2(dy, dx),
      r = Math.min(R * 0.84, S * Math.hypot(dx, dy));
    c.save();
    c.translate(X + r * Math.cos(a), Y + r * Math.sin(a));
    c.rotate(a);
    c.lineWidth = 2;
    c.shadowBlur = 5;
    c.shadowColor = "#000";
    if (m.d > 0.42) {
      for (let q of [-1, 1]) line(-6, 8 * q, 3, 0, gold);
    } else {
      c.rotate(Math.PI / 4);
      c.strokeStyle = gold;
      c.strokeRect(-7, -7, 14, 14);
    }
    c.restore();
  }
  $("#mag").textContent = z.toFixed(1) + "×";
  $("#fv").textContent = m.f;
  $("#ev").textContent = m.e + " s";
  $("#fv").style.color = m.focused ? mint : gold;
  $("#ev").style.color = m.lit ? mint : gold;
  $("#status").textContent = shooting
    ? "正在叠加影像  " + Math.round(p * 100) + "%"
    : m.aim
      ? "✦  已锁定  /  " + target.code
      : "";
  $("#hint").textContent = !ready
    ? "正在接收影像…"
    : shooting
      ? "曝光中  " + Math.round(p * 100) + "%  ·  点击停止"
      : !m.aim
        ? m.d > 0.42
          ? "朝箭头反方向拖动星空，或点右侧 ⊕ 寻星"
          : "拖动星空，让金色菱形对准中心"
        : !m.focused
          ? "调焦至青色刻度，让星点变清晰"
          : !m.lit
            ? m.de > 0
              ? "高光过亮，减少曝光"
              : "暗部细节不足，增加曝光"
            : "已合焦 · 按下快门记录星光";
  $("#hint").style.color = readyShot || shooting ? mint : gold;
  $("#snap").disabled = !ready;
  const action = m.d > 0.16 ? "寻星" : "拍摄";
  if (!shooting && $("#snap").lastChild.textContent !== action)
    $("#snap").lastChild.textContent = action;
  if (shooting) {
    c.lineWidth = 3;
    ring(X, Y, R, mint, -Math.PI / 2, tau * p - Math.PI / 2);
    c.lineWidth = 1;
    if (p > 0.89) {
      c.fillStyle = "rgba(236,255,255," + (p - 0.89) * 5 + ")";
      c.fillRect(0, 0, W, H);
    }
    if (p >= 1) {
      finish(m);
    } else requestDraw();
  }
}

const pointers = new Map();
function hand() {
  const [a, b] = pointers.values();
  if (!a) return null;
  if (!b) return { ...a, span: 0 };
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) };
}
function move(x, y) {
  tracking = 0;
  dx = clamp(dx + x / (2 * R * z), -1, 1);
  dy = clamp(dy + y / (2 * R * z), -1, 1);
  requestDraw();
}
function zoom(v, x = X, y = Y) {
  if (shooting) return;
  let old = z;
  z = clamp(v, 0.6, 3.5);
  move((x - X) * (1 - z / old), (y - Y) * (1 - z / old));
}
sky.onpointerdown = (e) => {
  if (shooting) return;
  tracking = 0;
  sky.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
};
sky.onpointermove = (e) => {
  if (!pointers.has(e.pointerId) || shooting) return;
  let prev = hand();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  let now = hand();
  if (prev.span > 8) zoom((z * now.span) / prev.span, prev.x, prev.y);
  move(now.x - prev.x, now.y - prev.y);
};
sky.onlostpointercapture =
  sky.onpointercancel =
  sky.onpointerup =
    (e) => pointers.delete(e.pointerId);
sky.onwheel = (e) => {
  e.preventDefault();
  zoom(z * Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY);
};
$("#up").onclick = () => zoom(z + 0.2);
$("#down").onclick = () => zoom(z - 0.2);
$("#aim").onclick = () => {
  if (!shooting) {
    tracking = { start: performance.now(), x: dx, y: dy };
    requestDraw();
  }
};
focusBar.oninput = expBar.oninput = requestDraw;
let audio;
function clickSound(high) {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    osc.frequency.value = high ? 1100 : 320;
    osc.frequency.exponentialRampToValueAtTime(high ? 740 : 60, t + 0.085);
    gain.gain.setValueAtTime(0.046, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(t + 0.18);
  } catch {}
}
function stop() {
  shooting = tracking = 0;
  pointers.clear();
  focusBar.disabled = expBar.disabled = false;
  $("#snap").lastChild.textContent = "拍摄";
  requestDraw();
}
// Some mobile browsers suppress the synthetic click following a sky drag.
$("#snap").addEventListener(
  "touchend",
  (event) => {
    event.preventDefault();
    const touch = event.changedTouches[0];
    if (touch && $("#snap").contains(document.elementFromPoint(touch.clientX, touch.clientY)))
      $("#snap").click();
  },
  { passive: false },
);
$("#snap").onclick = () => {
  if (shooting) {
    stop();
    return;
  }
  if (!ready) return;
  let m = metrics();
  if (m.d > 0.16) {
    $("#aim").click();
    return;
  }
  tracking = 0;
  clickSound(false);
  shooting = { start: performance.now(), duration: 820 + m.e * 170 };
  focusBar.disabled = expBar.disabled = true;
  $("#snap").lastChild.textContent = "停止";
  requestDraw();
};
function count() {
  let n = catalog.filter((t) => log[t.id]).length;
  $("#count").textContent = n + "/7";
  return n;
}
function finish(m) {
  stop();
  clickSound(true);

  window.photoAward?.(target, m);
  let saved = !log[target.id] || log[target.id].score < m.score;
  if (saved) log[target.id] = m;
  try {
    localStorage.setItem(key, JSON.stringify(log));
  } catch {
    persist = false;
  }
  count();
  result(target, m, saved ? "已更新最佳" : "已保留历史最佳");
}
function show(title, html) {
  $("#modal h2").textContent = title;
  inside.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function credit(t) {
  return (
    '<div class="caption"><a target="_blank" rel="noopener" href="' +
    t.url +
    '">ESA/Hubble · ' +
    (t.plateId || t.id) +
    "</a> · " +
    t.credit +
    ' · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 转码、裁切与模拟成像</div>'
  );
}
function print(t, m, source, withLabel) {
  let w = 1280,
    h = Math.round((w * source.naturalHeight) / source.naturalWidth),
    out = canvas(w, h + (withLabel ? 228 : 0)),
    g = out.getContext("2d");
  g.fillStyle = "#06101b";
  g.fillRect(0, 0, w, out.height);
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  const mag = Math.max(1, m.z) * (1 + Math.max(Math.abs(m.dx), Math.abs(m.dy)) * 2.2);
  const crop = (v, size) => clamp((size - size * mag) / 2 + v * size * mag, size - size * mag, 0);
  expose(g, source, m, 2, crop(m.dx, w), crop(m.dy, h), w * mag, h * mag);
  g.restore();
  if (withLabel) {
    g.fillStyle = "white";
    g.font = "bold 40px sans-serif";
    g.fillText(t.name + "   " + t.code, 36, h + 62);
    g.fillStyle = mint;
    g.font = "23px sans-serif";
    g.fillText(
      "太空望远镜模拟器    /    " +
        t.type +
        "    /    约 " +
        t.dist +
        " 光年    /    " +
        m.score +
        " 分    /    模拟曝光 " +
        m.e +
        " s",
      36,
      h + 108,
    );
    g.fillStyle = "#d2e0ed";
    g.font = "18px sans-serif";
    g.fillText(t.credit, 36, h + 154, w - 72);
    g.fillText(
      t.url + "   ·   已裁切及模拟成像   ·   https://creativecommons.org/licenses/by/4.0/",
      36,
      h + 194,
      w - 72,
    );
  }
  return out;
}
$("#spectrum").onclick = () => {
  if (!shooting) goto(3, { ...metrics(), ir: !target.ir });
};
function result(t, m, reason) {
  t = m.ir ? infrared : catalog[t.i];
  show(
    t.name + "　" + t.code + (t.i === 3 ? (m.ir ? " · 红外" : " · 可见光") : ""),
    '<div class="result"><div><div class="photo"><img alt="' +
      t.name +
      '" id="plate">' +
      t.points
        .map(
          ([x, y], j) =>
            '<button class="pin" style="left:' +
            x * 100 +
            "%;top:" +
            y * 100 +
            '%">' +
            (j + 1) +
            "</button>",
        )
        .join("") +
      '</div><div class="actions"><button id="compare">查看我的成片</button><button id="save">保存照片 ↓</button></div></div><article><div class="quality"><strong>' +
      m.score +
      " 分</strong> " +
      reason +
      '</div><p class="sub">' +
      t.type +
      "　约 " +
      t.dist +
      ' 光年</p><p id="advice"></p><h3 id="feature"></h3><p id="detail"></p><div class="sub" id="tip">点编号探索 · 点照片放大查看</div></article></div><div class="actions"><button id="retry">重新观测</button><button id="next" class="primary"></button></div>' +
      credit(t),
  );
  $("#advice").textContent =
    (!persist ? "浏览器不允许存档，记录仅保留在本次游戏。" : "") +
    (m.score === 100
      ? "完美观测！星点清晰，亮区和暗部都保留了细节。"
      : "改进建议　" +
        [
          m.d > 0.02 ? "精确居中" : "",
          m.df ? "调焦至 " + t.f : "",
          m.de ? "曝光改为 " + t.e + " 秒" : "",
        ]
          .filter(Boolean)
          .join(" · "));
  let pins = [...inside.querySelectorAll(".pin")];
  pins.forEach(
    (b, j) =>
      (b.onclick = () => {
        pins.forEach((p) => p.classList.toggle("selected", p === b));
        $("#feature").textContent = t.points[j][2];
        $("#detail").textContent = t.points[j][3];
      }),
  );
  pins[0].click();
  const ref = new Image(),
    pic = $("#plate"),
    compare = $("#compare"),
    save = $("#save");
  let mine = false,
    shot;
  compare.disabled = save.disabled = true;
  ref.onload = () => {
    compare.disabled = save.disabled = false;
  };
  ref.src = pic.src = t.src;
  const box = pic.parentElement;
  function center(e) {
    const rect = box.getBoundingClientRect();
    pic.style.transformOrigin =
      clamp((100 * (e.clientX - rect.x)) / rect.width, 0, 100) +
      "% " +
      clamp((100 * (e.clientY - rect.y)) / rect.height, 0, 100) +
      "%";
  }
  pic.onpointermove = (e) => {
    if (box.classList.contains("enlarge")) center(e);
  };
  pic.onclick = (e) => {
    center(e);
    box.classList.toggle("enlarge");
  };
  compare.onclick = () => {
    box.classList.remove("enlarge");
    mine = !mine;
    if (!shot) shot = print(t, m, ref, false).toDataURL("image/jpeg", 0.94);
    pic.src = mine ? shot : t.src;
    pins.forEach((p) => (p.hidden = mine));
    compare.textContent = mine ? "看哈勃影像" : "查看我的成片";
    $("#tip").textContent = mine
      ? "模拟成片 · 调焦 " + m.f + " · 曝光 " + m.e + " 秒"
      : "点编号探索 · 点照片放大查看";
  };
  save.onclick = () => {
    const a = document.createElement("a");
    a.download = t.name + "-" + m.score + ".png";
    a.href = print(t, m, ref, true).toDataURL();
    a.click();
  };
  $("#retry").onclick = () => goto(t.i, m);
  let n;
  for (let j = 1; j <= catalog.length; j++) {
    let v = catalog[(t.i + j) % catalog.length];
    if (!log[v.id]) {
      n = v;
      break;
    }
  }
  $("#next").textContent = n ? "下一站 · " + n.name : "全图鉴 · 查看日志";
  $("#next").onclick = () => (n ? goto(n.i) : collection(true));
}
function collection(book) {
  if (shooting) stop();
  const n = count(),
    perfect = catalog.filter((t) => log[t.id]?.score === 100).length;
  show(
    book ? "观测日志　" + n + " / 7" : "深空星图",
    "<p>" +
      (book
        ? (n === 7 ? "全部观测完成！" : "点亮所有天体，记录每一站的最佳照片。") +
          "　完美观测 " +
          perfect +
          " / 7" +
          (!persist ? "　当前为临时记录" : "")
        : "选择任意目标，望远镜会转向它所在的天区。") +
      '</p><div class="grid">' +
      catalog
        .map(
          (t) =>
            '<button class="tile"><img alt="" src="' +
            t.src +
            '"><i>' +
            (log[t.id] ? log[t.id].score + " 分" : book ? "去观测" : t.code) +
            "</i><div>" +
            t.name +
            "<em>" +
            t.type +
            "</em></div></button>",
        )
        .join("") +
      "</div>" +
      catalog
        .map(
          (t) =>
            '<div class="caption">' +
            t.name +
            " · " +
            credit(t).replace('<div class="caption">', "").replace("</div>", "") +
            "</div>",
        )
        .join(""),
  );
  inside.querySelectorAll(".tile").forEach(
    (el, i) =>
      (el.onclick = () => {
        let t = catalog[i];
        if (book && log[t.id]) result(t, log[t.id], "历史最佳");
        else goto(i);
      }),
  );
}
function help() {
  if (shooting) stop();
  show(
    "观测指南",
    "<h3>01　找到目标</h3><p>拖动星空，让金色菱形进入准星。目标移出圆环时，箭头指向它所在的方向。右侧的定位键可以自动居中。用双指、滚轮或加减键放大细节。</p><h3>02　让星光清晰</h3><p>把两个滑块移到青色区域。焦点越准，星点越小。第 4 站还能切换可见光和红外影像。曝光时间过短看不清暗处，过长会丢失亮处的层次。试试不同参数，按拍摄记录这次观测。居中、调焦和曝光都会影响评分。导出的成片按天体原图比例取景，缩小到 1 倍以下时保留完整画幅。</p><h3>03　读懂影像</h3><p>拍摄后点编号探索哈勃影像，也能切换到自己的模拟成片、保存图片。日志在本机浏览器保留各目标的最高分和参数。</p><h3>这些颜色是肉眼能看到的吗？</h3><p>暗处的人眼不容易分辨色彩。这里使用哈勃团队发布的处理后影像，多种滤镜拍到的信号可以映射为不同颜色。周围星空、视场、焦点和曝光是游戏模拟，时间已加速，分数只表示游戏里的完成度。</p><h3>当前影像</h3>" +
      credit(target),
  );
}
$("#map").onclick = () => collection(false);
$("#log").onclick = () => collection(true);
$("#help").onclick = help;
$("#close").onclick = () => modal.close();
$("#full").hidden = !document.fullscreenEnabled;
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen().catch(() => {});
onkeydown = (e) => {
  if (
    $("#deck").inert ||
    modal.open ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    (e.target.matches("input,button") &&
      [" ", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
  )
    return;
  if (e.key === " ") {
    e.preventDefault();
    if (!e.repeat) $("#snap").click();
    return;
  }
  if (shooting) return;
  let v = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowDown: [0, 9], ArrowUp: [0, -9] }[e.key];
  if (v) move(...v);
};
window.addEventListener("resize", resize);
count();
resize();
$("#deck").hidden = true;
