let race;
const lanes = [-1, 1];
const choose = () => (Math.random() < 0.5 ? -1 : 1);
const finishAt = 24;
function makeRace(id) {
  let gates = [],
    crystals = [],
    order = [];
  // Each attribute can reach 100 without depending on the random seed.
  for (let round = 0; round < 3; round++) {
    const indices = [0, 1, 2];
    while (indices.length)
      order.push(indices.splice(Math.floor(Math.random() * indices.length), 1)[0]);
  }
  for (let i = 0; i < 9; i++) {
    let at = 3.1 + 2.72 * i - 0.041 * i * i,
      side = choose(),
      attr = order[i];
    if (i === 0) side = -1;
    gates.push({ at, side, attr, bad: (attr + (choose() > 0 ? 1 : 2)) % 3 });
    let path = i === 0 ? side : choose();
    for (let j = 0; j < 3; j++) crystals.push({ at: at - 1.42 + j * 0.27, side: path });
  }
  race = {
    time: 0,
    x: 0,
    target: 0,
    combo: 0,
    gates,
    crystals,
    gem: { id, q: [40, 40, 40], seed: Math.random() * 1000, ct: 1 },
    particles: [],
    notice: 0,
    flash: 0,
  };
  renderStats();
  $("msg").textContent = "";
  $("tutorial").textContent = "‹　点按左右两侧或滑动换道　›";
}
function renderStats() {
  const { gem } = race;
  $("stats").innerHTML = statHTML(gem);
  $("runner").textContent = stones[gem.id][0] + "　" + gem.ct.toFixed(2) + " ct";
}
function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) {
    let a = Math.random() * TAU,
      v = 55 + Math.random() * 175;
    race.particles.push({
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v - 90,
      col,
      life: 0.35 + Math.random() * 0.42,
    });
  }
}
function step(dt) {
  const s = race;
  s.time += dt;
  s.x += clamp(s.target - s.x, -dt * 7, dt * 7);
  $("length").style.width = 100 * min(1, s.time / finishAt) + "%";
  $("msg").style.opacity = clamp((s.notice - s.time) * 4);
  if (s.time > 3 && s.time < 6) $("tutorial").textContent = "选 +20 提升品质，三项满分即完美";
  else if (s.time >= 6)
    $("tutorial").textContent =
      s.time >= 22 ? "穿过终点，收入藏品册" : "晶片　" + Math.round((s.gem.ct - 1) * 10) + " / 27";
  for (const obj of s.crystals) {
    if (!obj.done && obj.at <= s.time) {
      obj.done = true;
      if (obj.side * s.x > 0.36) {
        s.gem.ct = +(s.gem.ct + 0.1).toFixed(2);
        burst(200 + s.x * 94 * roadWidth, H * 0.79, "#ffec8a", 7);
        renderStats();
      }
    }
  }
  for (const g of s.gates) {
    if (!g.done && g.at <= s.time) {
      g.done = true;
      if (s.target === 0) s.target = -g.side;
      const ok = g.side * s.x > 0;
      const k = ok ? g.attr : g.bad,
        inc = ok ? 20 : -15;
      s.combo = ok ? s.combo + 1 : 0;
      const delta = clamp(s.gem.q[k] + inc, 0, 100) - s.gem.q[k];
      s.gem.q[k] += delta;
      let color = ok ? "#89ffde" : "#ffa093";
      s.flash = s.time + 0.32;
      s.notice = s.time + 1.15;
      $("msg").style.color = color;
      $("msg").textContent =
        attrs[k] + " " + (ok ? "+" : "") + delta + (s.combo > 1 ? "　✦ " + s.combo + " 连击" : "");
      burst(200 + s.x * 94 * roadWidth, H * 0.78, color, 28);
      renderStats();
    }
  }
  for (let p of s.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 380 * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  if (s.time >= finishAt) finish();
}
function road() {
  const s = race,
    h = H * 0.25,
    depth = H * 0.57,
    b = 188 * roadWidth;
  const scale = (d) => 1 / (1 + d * 0.64);
  const pt = (lane, d) => [200 + lane * b * scale(d), h + depth * scale(d)];
  const far = min(16, finishAt - s.time + 2.6);
  const z0 = scale(far),
    start = h + depth * z0;
  const stone = art.floor;
  // Project narrow rows of the stone texture. The repeat is tied to world time.
  poly(c, [pt(-1.06, far), pt(1.06, far), pt(1.06, -0.6), pt(-1.06, -0.6)], "#10223d");
  if (stone.naturalWidth) {
    const step = 1.12;
    for (let y = start; y < H; y += step) {
      const z = (y - h) / depth;
      const d = (1 / z - 1) / 0.64;
      const v = 1 - (((s.time + d + 2) / 1.44) % 1);
      const dh = (1 / z - 1 / (z + step / depth)) / 0.64 / 1.44;
      let sw = b * z * 1.065;
      c.drawImage(
        stone,
        0,
        v * stone.height,
        stone.width,
        max(1, min(1 - v, dh) * stone.height),
        200 - sw,
        y,
        2 * sw,
        step + 0.74,
      );
    }
  }
  const fog = c.createLinearGradient(0, start, 0, h + depth * 0.56);
  fog.addColorStop(0, "#a0eaffdb");
  fog.addColorStop(1, "#4ba5ff00");
  poly(c, [pt(-1.06, far), pt(1.06, far), pt(1.06, -0.6), pt(-1.06, -0.6)], fog);
  for (let side of lanes) {
    poly(
      c,
      [pt(side * 1.06, far), pt(side * 1.06, -0.6), pt(side * 1.09, -0.6), pt(side * 1.09, far)],
      "#0b2031",
    );
    for (let j = 12; j >= 0; j--) {
      let d = j * 1.28 - (s.time % 1.28);
      if (d < -0.48 || d > far) continue;
      let [x, y] = pt(side * 1.075, d),
        z = scale(d);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      const trim = c.createLinearGradient(-9, 0, 9, 0);
      ["#6b361e", "#ffd379", "#fff5ac", "#875224", "#ffd58a"].forEach((col, i) =>
        trim.addColorStop(i / 4, col),
      );
      poly(
        c,
        [
          [-14, 0],
          [-8, -13],
          [-6, -35],
          [0, -51],
          [6, -35],
          [8, -13],
          [14, 0],
        ],
        trim,
        "#502f16",
      );
      poly(
        c,
        [
          [-9, -34],
          [0, -71],
          [9, -34],
          [0, -23],
        ],
        "#ffe48c",
        trim,
        3,
      );
      glow(c, 0, -49, 55, "#ffb22bad");
      star(c, 0, -50, 20);
      c.restore();
    }
  }
  const end = finishAt - s.time,
    front = s.gates.find((g) => !g.done);
  if (!front) {
    const [x, y] = pt(0, end);
    portal(x, y, scale(end), 0, "终 点", "", true);
  }
  for (const g of s.gates.slice().reverse()) {
    const d = g.at - s.time;
    if (d < 0 || d > 5.4) continue;
    for (const side of lanes) {
      const ok = g.side === side;
      c.globalAlpha = g === front ? 1 : 0.33 * clamp(5.4 - d);
      portal(
        ...pt(side * 0.5, d),
        scale(d),
        ok ? 1 : -1,
        attrs[ok ? g.attr : g.bad],
        ok ? "+20" : "−15",
        false,
        g === front,
      );
      c.globalAlpha = 1;
    }
  }
  for (const a of s.crystals) {
    let d = a.at - s.time;
    if (a.done || d > 2.9 || (front && front.at < a.at)) continue;
    let [x, y] = pt(a.side * 0.5, d),
      z = scale(d) * (wide ? 1.32 : 1);
    c.save();
    c.translate(x, y - 17 * z);
    c.scale(z * (0.78 + 0.22 * sin(s.time * 6 + a.at)), z);
    glow(c, 0, 0, 43, "#ffd44bd9");
    poly(
      c,
      [
        [0, -20],
        [13, 0],
        [0, 19],
        [-13, 0],
      ],
      "#ffac18",
      "#fff4b1",
      1.8,
    );
    poly(
      c,
      [
        [0, -20],
        [-13, 0],
        [-5, 4],
      ],
      "#fff9cd",
    );
    poly(
      c,
      [
        [0, 19],
        [13, 0],
        [-5, 4],
      ],
      "#d96712",
    );
    poly(
      c,
      [
        [0, 19],
        [3, 0],
        [-5, 4],
      ],
      "#ffed64",
    );
    poly(
      c,
      [
        [0, -20],
        [3, 0],
        [13, 0],
      ],
      "#ffdc45",
    );
    star(c, -2, -13, 9);
    c.restore();
  }
  const x = 200 + s.x * b * 0.5,
    y = H * 0.82;
  c.save();
  c.translate(x, y);
  c.scale(1, 0.27);
  glow(c, 0, 0, 84, "#030920");
  c.restore();
  const beam = c.createLinearGradient(x, y - 12, x, H);
  beam.addColorStop(0, tint(s.gem.id, 74, 0.46));
  beam.addColorStop(1, tint(s.gem.id, 55, 0));
  for (let i = -2; i <= 2; i++) {
    let l = x + 14 * i;
    poly(
      c,
      [
        [l - 6, y - 30],
        [l + 6, y - 30],
        [l + 21 * i + 3, H],
        [l + 21 * i - 4, H],
      ],
      beam,
    );
  }
  for (let i = 0; i < 36; i++) {
    const k = (i * 0.217 + s.time * 1.9) % 1;
    star(c, x + sin(7 * i) * k * 76, y + k * (H - y), 3 * (1 - k));
  }
  glow(c, x, y - 46, 105, tint(s.gem.id, 64, 0.78));
  const rad = (39 + 2 * s.gem.ct + clamp((s.flash - s.time) * 4) * 8) * (wide ? 1.19 : 1);
  jewel(
    c,
    s.gem,
    x,
    y - rad - 6 + sin(s.time * 7) * 3,
    rad,
    0.69 * sin(s.time * 2.35) + 0.14 * s.x,
    0.38 + sin(s.time * 3) * 0.16,
    s.time,
  );
  for (const p of s.particles) star(c, p.x, p.y, min(5, p.life * 15), p.col);
}
function portal(x, y, z, sign, txt, delta, end, active = true) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  const light = end ? "#ffde87" : sign > 0 ? "#64ffe1" : "#ff857e";
  const solid = end ? "#98520d" : sign > 0 ? "#007668" : "#a41850";
  const w = (end ? 192 : 96) * roadWidth,
    height = (end ? 0.46 : 0.37) * H;
  const field = c.createLinearGradient(0, 0, 0, -height);
  field.addColorStop(0, light + "dc");
  field.addColorStop(0.21, solid + "51");
  field.addColorStop(0.55, solid + "ed");
  field.addColorStop(0.95, "#07193b");
  c.beginPath();
  c.moveTo(-w * 0.86, 0);
  c.lineTo(-w * 0.86, -height * 0.55);
  c.quadraticCurveTo(-w * 0.82, -height * 0.75, 0, -height * 0.93);
  c.quadraticCurveTo(w * 0.82, -height * 0.75, w * 0.86, -height * 0.55);
  c.lineTo(w * 0.86, 0);
  c.closePath();
  c.fillStyle = field;
  c.fill();
  for (let j = 0; j < 21; j++) {
    let u = (race.time * 0.74 + j * 0.247) % 1;
    star(c, w * 0.74 * sin(j * 8.75), -height * 0.47 * u, 3.8 * (1 - u), light);
  }
  c.fillStyle = light;
  c.fillRect(-w * 0.85, -3, w * 1.7, 4);
  if (art.arch.naturalWidth) c.drawImage(art.arch, -w, -height, 2 * w, height);
  if (active) {
    c.textAlign = "center";
    c.shadowColor = "#00142b";
    c.shadowBlur = 6;
    c.fillStyle = "white";
    let size = min(w * 0.41, height * 0.146);
    c.font = "900 " + size + 'px "Microsoft YaHei",sans-serif';
    c.fillText(txt, 0, -height * (end ? 0.47 : 0.517));
    c.fillStyle = sign > 0 ? "#b8ffdb" : "#ffe6d4";
    c.font = "900 " + size * 1.4 + "px Georgia";
    c.fillText(delta, 0, -height * 0.333);
  }
  c.restore();
}
