const $ = (id) => document.getElementById(id);
const canvas = $("scene"),
  c = canvas.getContext("2d");
const realm = createRealm($("realm"));
$("stage").classList.toggle("spatial", !!realm);
$("stage").classList.toggle("fallback", !realm);
const palm = new Image();
if (!realm) palm.src = "palm.webp";
let W, left, wide, roadWidth, finalGrade, finalTitle;
const art = {};
if (!realm)
  for (const name of ["arch", "floor"]) {
    const img = new Image();
    img.src = name + ".webp";
    art[name] = img;
  }
let H,
  mode = "home",
  id = 0,
  now = 0,
  last = 0,
  archive = [],
  current,
  freePose = null,
  detachedAt = 0,
  lastReveal = -1,
  drag,
  acquired = 0,
  record = false,
  persist = true,
  fromBook = false,
  tab = "top",
  returnTo = "home";
const key = "gem-run.archive.v1";
try {
  const data = JSON.parse(localStorage.getItem(key) || "[]");
  if (Array.isArray(data))
    archive = data.filter(
      (a) =>
        Number.isInteger(a.id) &&
        stones[a.id] &&
        a.q?.length === 3 &&
        a.q.every(Number.isFinite) &&
        (a.id < 12 ||
          (Array.isArray(a.design) &&
            a.design.length === 3 &&
            a.design.every((v) => v === 0 || v === 1))) &&
        Number.isFinite(a.ct) &&
        Number.isFinite(a.seed),
    );
} catch {
  persist = false;
}
// Selection and the item being inspected are independent. Merely looking
// at an archived gem must never move the player's next level.
const nextCourse = (i) => (i + 1) % stones.length;
const rating = (g) => (!g ? 0 : flawless(g) ? 3 : grade(g) === "完美" ? 2 : 1);
const stars = (g) => "★".repeat(rating(g)) + "☆".repeat(3 - rating(g));
if (archive.length) id = nextCourse(archive.at(-1).id);
function resize() {
  let rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  H = max(700, (400 * rect.height) / rect.width);
  W = (H * rect.width) / rect.height;
  left = (400 - W) / 2;
  wide = W >= 735;
  roadWidth = min(realm ? 1.39 : 1.82, W / 416);
  let scale = min(2.8, (rect.width * Math.max(1.35, devicePixelRatio)) / W, 2400 / W);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  c.setTransform(scale, 0, 0, scale, -left * scale, 0);
  $("stage").classList.toggle("wide", wide);
  if (mode === "stop") road();
}
new ResizeObserver(resize).observe(canvas);
resize();
function show(page) {
  drag = null;
  mode = page;
  $("stage").dataset.page = mode;
  for (const el of document.querySelectorAll("section"))
    el.hidden = el.id !== page && !(page === "stop" && el.id === "run");
}
function score(g) {
  return g.q.reduce((a, b) => a + b) * 10 + g.ct;
}
function best(i) {
  return archive.filter((g) => g.id === i).sort((a, b) => score(b) - score(a))[0];
}
function kinds() {
  return new Set(archive.map((a) => a.id)).size;
}
function statHTML(g) {
  return g.q
    .map(
      (v, i) =>
        '<div class="stat ' +
        (v === 100 ? "full" : "") +
        '" style="--pct:' +
        v +
        '%">' +
        attrs[i] +
        "<strong>" +
        v +
        "</strong></div>",
    )
    .join("");
}
let workshop = 12,
  recipe = null;
function progressLine(i) {
  const p = foundation(i);
  return p.every((v) => v === 100)
    ? "三项已满　·　挑战 3.70 ct"
    : "续磨　" + p.map((v, k) => attrs[k] + " " + v).join("　");
}
function home() {
  recipe = null;
  show("home");
  freePose = null;
  const b = best(id);
  $("course").textContent = courseLabel(id) + "　" + stars(b);
  $("start").textContent = "开始第 " + (id + 1) + " 关";
  $("tip").textContent =
    id >= 6 && !b
      ? (id >= 12 ? "三道加工门，" : "") + "多次通关累计品质，三项满分即完美"
      : courses[id].tip;
  $("name").textContent = titleOf(id);
  $("type").textContent =
    id >= 6 && b
      ? progressLine(id)
      : stones[id][2] +
        "　·　" +
        (b ? "最佳 " + grade(b) + " " + b.ct.toFixed(2) + " ct" : "尚未收藏");
  $("shelf").querySelector("span").textContent = kinds() + "/" + stones.length;
  $("dots").innerHTML = stones
    .map((_, i) => '<i class="' + (id === i ? "on" : "") + '"></i>')
    .join("");
}
function change(v) {
  sfx.play("select");
  id = (id + v + stones.length) % stones.length;
  home();
}
function start() {
  sfx.play("start");
  makeRace(id);
  $("rule").innerHTML =
    (id >= 6 ? "通关后保留各项最高分，克拉每局重计。<br>" : "") +
    (id >= 12 ? "加工门决定材质、镶法、光泽。<br>" : "");
  show("run");
  last = performance.now();
}
function challenge(i, goal = null) {
  recipe = goal;
  id = i;
  start();
}
function advance() {
  challenge(fromBook ? current.id : nextCourse(current.id));
}
function pause() {
  if (mode === "run") show("stop");
}
function resume() {
  if (mode === "stop") {
    show("run");
    last = performance.now();
  }
}
function finish() {
  if (mode !== "run") return;
  const g = race.gem;
  g.time = Date.now();
  g.no = archive.length + 1;
  const b = best(g.id);
  record = !b || score(g) > score(b);
  archive.push(g);
  if (g.design) workshop = g.id;
  recipe = null;
  try {
    localStorage.setItem(key, JSON.stringify(archive));
    persist = true;
  } catch {
    persist = false;
  }
  id = nextCourse(g.id);
  inspect(g, true);
}
function inspect(g, fresh) {
  fromBook = !fresh;
  current = g;
  const stone = stones[g.id],
    next = nextCourse(g.id);
  acquired = now;
  lastReveal = -1;
  freePose = null;
  sfx.play("lift");
  show("result");
  finalTitle = flawless(g)
    ? "✦　满克拉完美收藏　✦"
    : fresh
      ? record
        ? "✦　品种新纪录　✦"
        : "✦　已收入藏品册　✦"
      : "珍 藏　/　" + String(g.no).padStart(4, "0");
  $("prize").textContent = titleOf(g.id);
  $("craftLabel").textContent = designName(g);
  $("retry").textContent =
    g.id < 6 ? "重跑本关" : grade(g) === "完美" ? (g.design ? "换个款式" : "重跑本关") : "继续打磨";
  $("retry").hidden = !fresh;
  $("again").textContent = fresh
    ? (next === 0 ? "第 1 关" : "下一关") + " · " + stones[next][0]
    : "挑战第 " + (g.id + 1) + " 关";
  $("again").title = fresh ? "第 " + (next + 1) + " 关　" + stones[next][0] : "挑战 " + stone[0];
  $("back").textContent = fresh ? "‹　选关" : "‹　返回";
  finalGrade = grade(g) + "  ·  " + g.ct.toFixed(2) + " ct  ·  " + stone[2];
  $("values").classList.toggle("gains", !!g.initial);
  $("values").innerHTML = attrs
    .map(
      (name) =>
        '<div class="score"><span>' + name + "</span><i><em></em></i><strong>0</strong></div>",
    )
    .join("");
  reveal(0);
  $("info").textContent = persist
    ? stars(g) +
      "　·　" +
      (fresh
        ? g.initial && grade(g) !== "完美"
          ? "保留各项最高分　·　再跑可续磨"
          : "第 " + (g.id + 1) + " 关　·　晶片 " + g.chips + " / 27"
        : "收藏于　" + new Date(g.time).toLocaleDateString("zh-CN"))
    : "存储不可用，本局仅临时保留，请保存晒图";
}
function variants(i) {
  const found = Array(8).fill(null);
  for (const g of archive)
    if (g.id === i) {
      const code = parseInt(g.design.join(""), 2);
      if (!found[code] || score(g) > score(found[code])) found[code] = g;
    }
  return found.map((g, n) => g || { ...bestGem(i), design: [n >> 2, (n >> 1) & 1, n & 1] });
}
$("workshop").onchange = () => {
  workshop = Number($("workshop").value);
  book("studio");
};
function book(which) {
  if (mode !== "collection") {
    const selected = mode === "result" ? current.id : id;
    if (selected >= 12) workshop = selected;
  }
  if (mode !== "collection") returnTo = mode === "result" && !fromBook ? "result" : "home";
  show("collection");
  if (realm) {
    c.clearRect(left, 0, W, H);
    realm("collection", id, now);
  }
  tab = which;
  const catalog = which === "studio";
  $("starGuide").hidden = which === "all";
  $("workshop").hidden = !catalog;
  if (catalog) {
    $("workshop").replaceChildren(
      ...stones.slice(12).map((_, k) => {
        const i = k + 12,
          owned = variants(i).filter((v) => v.no).length;
        return new Option(
          "第 " + (i + 1) + " 关　" + titleOf(i) + "　" + owned + " / 8",
          i,
          false,
          i === workshop,
        );
      }),
    );
  }
  $("starGuide").textContent = catalog
    ? "点未收藏的款式挑战，按提示选加工门"
    : "★ 通关　 ★★ 完美　 ★★★ 完美且 3.70 ct";
  $("grid").classList.toggle("courses", which === "top");
  const records = stones.map((_, i) => best(i));
  $("summary").textContent =
    kinds() +
    " / " +
    stones.length +
    " 种　·　共 " +
    archive.length +
    " 颗　·　完美 " +
    archive.filter((g) => grade(g) === "完美").length +
    " 颗　·　★ " +
    records.reduce((total, g) => total + rating(g), 0) +
    " / " +
    stones.length * 3;
  $("storage").textContent = persist
    ? "保存在本机浏览器，清除站点数据会丢失藏品"
    : "本机存储不可用，关闭后可能丢失藏品";
  for (let name of ["top", "studio", "all"]) $(name).className = which === name ? "active" : "";
  if (catalog)
    $("summary").textContent =
      "首饰款式　" +
      new Set(archive.filter((g) => g.design).map((g) => g.id + "-" + g.design.join(""))).size +
      " / 48";
  const list = catalog
    ? variants(workshop)
    : which === "top"
      ? records.map((g, i) => g || bestGem(i))
      : archive.slice().reverse();
  const grid = $("grid");
  grid.replaceChildren();
  grid.scrollTop = 0;
  if (!list.length) {
    grid.innerHTML = '<p style="grid-column:1/-1">完成第一次跑酷，收藏你的第一颗宝石。</p>';
    return;
  }
  let n = 0;
  function more() {
    const end = min(list.length, n + 36);
    while (n < end) {
      const g = list[n++],
        btn = document.createElement("button");
      btn.className = !g.no ? "empty" : grade(g) === "完美" ? "perfect" : "";
      const pic = new Image();
      btn.style.setProperty("--stone-light", tint(g.id, 59, g.no ? 0.23 : 0.12));
      pic.alt = "";
      pic.src = preview(g);
      const label = document.createElement("span");
      label.textContent = g.no ? grade(g) + " " + g.ct.toFixed(2) + " ct" : "尚未收藏";
      btn.append(
        pic,
        catalog ? crafts[0][g.design[0]] + " · " + crafts[1][g.design[1]] : titleOf(g.id),
        label,
      );
      if (catalog)
        label.textContent = crafts[2][g.design[2]] + " · " + (g.no ? grade(g) : "去打造");
      btn.onclick = () => (g.no ? inspect(g, false) : challenge(g.id, catalog ? g.design : null));
      if (which === "top") {
        const card = document.createElement("article"),
          badge = document.createElement("small"),
          play = document.createElement("button");
        badge.textContent = stars(g.no ? g : null);
        btn.prepend(badge);
        btn.title = (g.no ? "鉴赏" : "挑战") + stones[g.id][0];
        play.className = "challenge";
        play.textContent =
          g.no && g.id >= 6 && grade(g) !== "完美"
            ? "续磨第 " + (g.id + 1) + " 关"
            : "挑战第 " + (g.id + 1) + " 关";
        play.onclick = () => challenge(g.id);
        card.append(btn, play);
        grid.append(card);
      } else grid.append(btn);
    }
  }
  more();
  grid.onscroll = () => {
    if (grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 100) more();
  };
}
function palmScene(ctx, g, centerY, angle, t, size, enter = 1) {
  const top = centerY - 400 * 0.46;
  if (palm.naturalWidth && location.protocol !== "file:") ctx.drawImage(palm, 0, top, 400, 400);
  const mask = ctx.createLinearGradient(0, top, 0, top + 400);
  for (const [p, col] of [
    [0, "#061222"],
    [0.18, "#06122200"],
    [0.72, "#06122200"],
    [1, "#061222"],
  ])
    mask.addColorStop(p, col);
  ctx.fillStyle = mask;
  ctx.fillRect(0, top - 1, 400, 402);
  ctx.save();
  ctx.translate(198, centerY + 68);
  ctx.scale(1, 0.24);
  glow(ctx, 0, 0, 95, "#4e1706ed");
  ctx.restore();
  let y = centerY - (1 - enter) * 175;
  glow(ctx, 200, y, 148, tint(g.id, 60, 0.75));
  jewel(ctx, g, 200, y, size, angle, 0.27 + sin(t * 0.72) * 0.08, t);
  for (let i = 0; i < 16; i++)
    star(
      ctx,
      200 + sin(7 * i) * 121,
      centerY + cos(23 * i) * 98,
      2.1 + sin(t * 3 + i * 8) * 2,
      "#ffecb3",
    );
}
function setLabel(el, value) {
  if (el.textContent !== value) el.textContent = value;
}
function reveal(age) {
  const done = age >= 4.22;
  // Crossing a threshold plays one sound even at a variable frame rate.
  if (done && lastReveal < 4.22) sfx.play("rank", rating(current));
  else if (!done) {
    for (let i = 0; i < 3; i++) {
      const end = 1.63 + i * 0.93;
      if (lastReveal < end && age >= end) sfx.play("score", i, current.q[i] === 100);
    }
    if (!freePose && lastReveal < 3.13 && age >= 3.13) sfx.play("toss");
  }
  lastReveal = age;
  $("rotate").hidden = !done && !freePose;
  setLabel($("rotate"), freePose ? "↺　回到掌心" : "⟳　360° 拖动鉴赏");
  setLabel($("replay"), done ? "↻　重新检视" : "跳过检视");
  setLabel($("medal"), done ? finalTitle : "✦　宝 石 鉴 定　✦");
  setLabel($("rank"), done ? finalGrade : "");
  $("rank").classList.toggle("revealed", done);
  $("result").classList.toggle("settled", done);
  for (let i = 0; i < 3; i++) {
    const row = $("values").children[i],
      f = clamp((age - 0.96 - i * 0.93) / 0.67);
    const val = current.q[i],
      n = Math.floor(val * (1 - pow(1 - f, 3)));
    row.style.opacity = clamp(f * 3.6);
    row.style.transform = "translate3d(" + (1 - f) * -7 + "%,0,0)";
    row.querySelector("em").style.width = n + "%";
    const gain = val - current.initial?.[i];
    setLabel(row.lastChild, String(n) + (f >= 1 && gain > 0 ? "  +" + gain : ""));
    row.classList.toggle("locked", f >= 1);
    row.classList.toggle("perfect", f >= 1 && val === 100);
  }
}
$("replay").onclick = () => {
  freePose = null;
  const replay = now - acquired >= 4.22;
  acquired = replay ? now : now - 4.6;
  lastReveal = -1;
  if (replay) sfx.play("lift");
  reveal(now - acquired);
};
function turnGem(dx, dy) {
  if (!freePose) {
    freePose = atelier.pose();
    detachedAt = now;
    sfx.play("select");
  }
  const angle = Math.hypot(dx, dy);
  if (angle) {
    // Premultiply in camera space. A vertical swipe still tilts toward the finger
    // after turning the gem upside down, with no poles or angle limits.
    const axis = new THREE.Vector3(dy, dx, 0).normalize();
    freePose.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle)).normalize();
  }
}
$("rotate").onclick = () => {
  if (freePose) {
    freePose = null;
    sfx.play("select");
  } else turnGem(0, 0);
};
function resultScene() {
  const age = now - acquired;
  realm?.("result", current.id, now);
  reveal(age);
  const x = wide ? left + W * 0.27 : 200,
    y = wide ? H * 0.455 : H * 0.348,
    r =
      (wide ? min(W * 0.138, H * 0.188) : min(W * 0.243, H * 0.112)) * (0.96 + current.ct * 0.017);
  c.save();
  glow(c, x, y, 2.4 * r, tint(current.id, 52, 0.27));
  for (let i = 1; i < 40; i++)
    star(
      c,
      left + W * (0.5 + 0.49 * sin(48 * i)),
      H - ((91 * i + now * (7 + (i % 9))) % H),
      1.85 + 1.6 * sin(i + now * 2),
      "#fbdb90aa",
    );
  if (atelier) {
    const f = clamp((now - detachedAt) / 0.32);
    atelier.render(c, current, x, y, r, 0, 0, now, age, freePose, f * f * (3 - 2 * f));
    for (let i = 0; i < 3; i++) {
      let f = pow(clamp(1 - abs(age - 1.63 - i * 0.93) * 4), 2);
      if (f > 0) {
        glow(c, x, y, r * 1.35, tint(current.id, 75, f * 0.54));
        star(c, x + r * cos(i * 3) * 0.52, y - r * 0.53, r * 0.35 * f);
      }
    }
    if (age > 4 && age < 5.55) {
      const t = (age - 4) / 1.55;
      for (let i = 0; i < (grade(current) === "完美" ? 54 : 22); i++) {
        let a = i * 2.39,
          b = r * (0.4 + pow(t, 0.6) * (1.2 + (i % 8) / 5));
        star(
          c,
          x + cos(a) * b,
          y + sin(a) * b + t * t * r * 0.8,
          (1 - t) * ((i % 5) + 3),
          "#ffdf95",
        );
      }
    }
  } else {
    c.translate(x - 200, 0);
    palmScene(c, current, y, sin(age * 2) * 0.49, now, r * 0.7, clamp(age / 0.8));
  }
  c.restore();
}
async function poster() {
  const g = current;
  try {
    if (!realm && !g.design) await palm.decode();
  } catch {
    $("info").textContent = "场景加载失败，请刷新重试";
    return;
  }
  const el = document.createElement("canvas"),
    p = el.getContext("2d");
  el.width = 1200;
  el.height = 1800;
  p.scale(3, 3);
  p.fillStyle = "#061222";
  p.fillRect(0, 0, 400, 600);
  if (freePose) {
    glow(p, 200, 246, 164, tint(g.id, 53, 0.34));
    atelier.render(p, g, 200, 246, 120, 0, 0, now, undefined, freePose);
  } else if (g.design) {
    glow(p, 200, 234, 167, tint(g.id, 53, 0.34));
    for (let i = 0; i < 32; i++)
      star(p, 200 + sin(i * 7.9) * 143, 240 + cos(i * 13.7) * 123, 1 + (i % 3), "#ffe4ac");
    const band = formOf(g.id) === "戒指";
    jewel(
      p,
      g,
      200,
      band ? 202 : formOf(g.id) === "项圈" ? 279 : 242,
      103,
      band ? -0.57 : -0.22,
      band ? -0.25 : 0.34,
      now,
    );
  } else if (realm) {
    p.save();
    p.beginPath();
    p.rect(20, 103, 360, 301);
    p.clip();
    glow(p, 200, 220, 180, tint(g.id, 51, 0.36));
    atelier.render(p, g, 200, 211, 85, 0, 0, now, 5);
    const fade = p.createLinearGradient(0, 317, 0, 404);
    fade.addColorStop(0, "#06122200");
    fade.addColorStop(1, "#061222");
    p.fillStyle = fade;
    p.fillRect(20, 317, 360, 87);
    p.restore();
  } else palmScene(p, g, 230, -0.3 + sin(now * 0.79) * 0.33, now, 73 + g.ct * 2);
  p.strokeStyle = "#cfae68";
  p.lineWidth = 0.8;
  p.strokeRect(12, 12, 376, 576);
  p.strokeRect(16, 16, 368, 568);
  p.textAlign = "center";
  const label = (title, y, font, color = "#ffdfa1") => {
    p.fillStyle = color;
    p.font = font;
    p.fillText(title, 200, y);
  };
  label(flawless(g) ? "✦　满克拉完美收藏　✦" : "✦　 G E M　 R U N　 ✦", 49, "bold 13px Georgia");
  label(titleOf(g.id), 94, "bold 34px SimSun, serif", "#fff8e4");
  if (g.design) label(designName(g), 400, "bold 16px sans-serif", "#ffdc91");
  label(
    grade(g) + "　·　" + g.ct.toFixed(2) + " ct　·　" + stones[g.id][2],
    432,
    "bold 21px Georgia, serif",
  );
  label(g.q.map((v, i) => attrs[i] + " " + v).join("　"), 476, "bold 16px sans-serif", "#ecf5ff");
  label(
    "NO. " +
      String(g.no).padStart(4, "0") +
      "　 /　" +
      new Date(g.time).toLocaleDateString("zh-CN"),
    519,
    "14px Georgia",
  );
  label("宝石跑酷　·　17710157741.github.io", 557, "13px sans-serif", "#abc7da");
  const img = $("poster").querySelector("img"),
    link = $("poster").querySelector("a");
  link.href = img.src = el.toDataURL();
  link.download = "宝石跑酷-" + titleOf(g.id) + "-" + g.no + ".png";
  $("poster").showModal();
}
function intro() {
  realm?.("home", id, now);
  const v = c.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, "#0010268a");
  v.addColorStop(0.24, "#03132981");
  v.addColorStop(0.32, "#0413380a");
  v.addColorStop(0.49, "#04133602");
  v.addColorStop(0.58, "#04133619");
  v.addColorStop(0.68, "#030e22cb");
  v.addColorStop(0.79, "#041326ea");
  v.addColorStop(1, "#031328fc");
  c.fillStyle = v;
  c.fillRect(left, 0, W, H);
  c.save();
  if (wide && realm) {
    const shade = c.createLinearGradient(left, 0, left + W * 0.59, 0);
    shade.addColorStop(0, "#020e25c4");
    shade.addColorStop(0.59, "#03122e94");
    shade.addColorStop(1, "#020e2500");
    c.fillStyle = shade;
    c.fillRect(left, 0, W * 0.59, H);
  }
  c.translate(wide ? left + W * 0.708 : 200, H * (wide ? 0.485 : 0.455));
  const radius = wide ? min(W * 0.165, 171) : min(133, H * 0.15);
  c.scale(radius / 130, radius / 130);
  glow(c, 0, 0, 129, "#031329dc");
  glow(c, 0, 0, 128, tint(id, 47, 0.48));
  if (!realm) {
    c.strokeStyle = "#ffe19c9c";
    c.lineWidth = 0.95;
    for (const rr of [117, 126]) {
      c.beginPath();
      c.arc(0, 0, rr, 0, TAU);
      c.stroke();
    }
  }
  jewel(
    c,
    id >= 12 ? best(id) || bestGem(id) : bestGem(id),
    0,
    4 * sin(now * 1.6) + (formOf(id) === "项圈" ? 23 : formOf(id) === "戒指" ? -16 : 0),
    id >= 12 ? 74 : 94,
    -0.36 + sin(now * 0.72) * 0.53,
    (formOf(id) === "戒指" ? -0.24 : 0.27) + 0.16 * cos(now * 0.87),
    now,
  );
  c.restore();
  for (let i = 0; i < 48; i++) {
    let x = 200 + W * 0.49 * sin(i * 7.9 + now * 0.04),
      y = H - ((i * 175.24 + now * (8 + (i % 6))) % H);
    star(c, x, y, 1.9 + 1.6 * sin(i + now * 2), i % 2 ? "#fce299" : "#cfefff");
  }
}
function frame(ms) {
  const dt = clamp((ms - last) / 1000, 0, 0.14);
  last = ms;
  if (mode !== "stop") now += dt;
  if (mode === "run") {
    const ticks = Math.ceil(dt * 60);
    for (let n = 0; n < ticks && mode === "run"; n++) step(dt / ticks);
  }
  if (mode !== "stop" && mode !== "collection") {
    c.clearRect(left, 0, W, H);
    if (mode === "home") intro();
    if (mode === "run") road();
    if (mode === "result") resultScene();
  }
  requestAnimationFrame(frame);
}
function move(side) {
  if (mode === "home") change(side);
  else if (mode === "run") {
    if (race.target !== side) sfx.play("swipe");
    race.target = side;
  } else if (mode === "result") turnGem((side * Math.PI) / 12, 0);
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  if (mode === "run")
    move(e.clientX < canvas.getBoundingClientRect().left + canvas.clientWidth / 2 ? -1 : 1);
};
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  let diff = e.clientX - drag.x;
  if (mode === "result") {
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(diff, dy) < 3) return;
    const sensitivity =
      Math.PI / Math.max(98, Math.min(canvas.clientWidth * 0.44, canvas.clientHeight * 0.25, 245));
    turnGem(diff * sensitivity, dy * sensitivity);
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved = true;
  }
  if (mode === "run" && abs(diff) > 15) {
    move(Math.sign(diff));
    drag.x = e.clientX;
  }
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (drag && mode === "home" && abs(e.clientX - drag.x) > 32) change(e.clientX < drag.x ? 1 : -1);
  drag = null;
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
document.addEventListener("keydown", (e) => {
  if ($("poster").open) return;
  if (mode === "result" && ["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
    e.preventDefault();
    turnGem(0, ["ArrowUp", "w", "W"].includes(e.key) ? -Math.PI / 12 : Math.PI / 12);
    return;
  }
  if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat || mode === "result") move(["ArrowLeft", "a", "A"].includes(e.key) ? -1 : 1);
  }
  if (e.repeat) return;
  if (e.key === "Escape") {
    if (mode === "run") pause();
    else if (mode === "stop") resume();
    else if (mode === "collection") $("close").click();
    else if (mode === "result" && fromBook) book(tab);
    else home();
  }
  if (e.code === "Space" && mode === "run") {
    e.preventDefault();
    pause();
  } else if ((e.code === "Space" || e.code === "Enter") && e.target === document.body) {
    e.preventDefault();
    if (mode === "home") start();
    else if (mode === "result") advance();
    else if (mode === "stop") resume();
  }
});
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
for (const [name, fn] of Object.entries({
  start,
  prev: () => change(-1),
  next: () => change(1),
  pause,
  resume,
  leave: home,
  restart: start,
  again: advance,
  retry: () => challenge(current.id),
  back: () => (fromBook ? book(tab) : home()),
  export: poster,
  dismiss: () => $("poster").close(),
  shelf: () => book("top"),
  book: () => book(fromBook ? tab : "top"),
  top: () => book("top"),
  studio: () => book("studio"),
  all: () => book("all"),
  close: () => (returnTo === "result" ? show("result") : home()),
}))
  $(name).onclick = fn;
home();
requestAnimationFrame(frame);
