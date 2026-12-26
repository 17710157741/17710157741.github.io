let race;
const lanes = [-1, 1],
  finishAt = 24;
// Trail codes relative to the reference lane of each gate:
// = straight, x opposite lane, > crossing in, < crossing out, z slalom.
const courses = [
  ["碧水长桥", "LLRRLRRLL", "=========", "", "", "左右滑动或按 ← → 选门，收集金色晶片"],
  ["绯红回廊", "RLLRLRLRR", "==x=x==x=", "", "", "晶片和正号门会分道，吃完记得换回来"],
  ["翡翠岩窟", "LRRLRLLRL", "=x==>x=>=", "247", "1", "蓝盾可挡一次扣减，躲开红色尖刺"],
  ["暮光岔道", "RLRRLLRLR", "=>x==><x=", "2358", "17", "跟随折返的晶片，留意最后一道换向"],
  ["鎏金栈道", "LLRLRRLRL", "x=>x>=>x>", "2368", "15", "连过三道正号门，下一组晶片自动吸附"],
  ["深蓝断层", "RLRLRLLRR", "=>x><x>=>", "13579", "26", "护盾能抵挡红刺，撞刺会打断连击"],
  ["蔷薇弯道", "LRLLRRLRL", ">x>=<x>x<", "235678", "14", "晶片开始连续变道，提前看准下一道门"],
  ["风蚀山脊", "RLLRLRRLR", "=z>x=>z<x", "234679", "15", "折返晶片需要连换两次道"],
  ["熔火峡谷", "LRLRRLRLL", "x><z>>x>z", "1235689", "47", "吸附生效时也要避开红刺"],
  ["紫晶迷阵", "RRLRLLRLR", ">zx>z<x>z", "23456789", "14", "连击能帮你吸取难追的晶片"],
  ["孔雀秘径", "LRRLLRLRL", "x>z<xz>zx", "123456789", "36", "保持连击，保留护盾应对最后冲刺"],
  ["月影之巅", "RLRLRLRLR", ">zxz<z>zz", "123456789", "25", "取舍双收益门，冲刺满克拉"],
  ["星河金坊", "LRLRLLRRL", "=>x=zx><=", "23569", "14", "选项圈、镶法与光泽，打造第一件首饰"],
  ["赤霞指环", "RRLLRLLRL", ">x>z<z=x>", "134679", "25", "搭配金银戒托，留意品质加成"],
  ["森之王庭", "LLRRLRLRR", "z=>>x<z>x", "1245689", "36", "锻造王冠，优先补足最低属性"],
  ["暮星金坊", "RLRRLRLLR", "xzz>x=z<>", "12356789", "25", "重跑可换款，已收藏的首饰会保留"],
  ["日冕指环", "LRLLRRLLR", "z>xz<z>zx", "123456789", "36", "比较增量，别浪费溢出的分数"],
  ["玫瑰王庭", "RRLRLLRLR", "z>zx<zz>z", "123456789", "25", "集齐八种粉钻王冠，挑战满星"],
].map(([name, gates, trail, spikes, shields, tip]) => ({
  name,
  gates,
  trail,
  spikes,
  shields,
  tip,
}));
const courseLabel = (i) => "第 " + (i + 1) + " 关　·　" + courses[i].name;
const spinAngle = (time) => (time * TAU) / 10 - 0.33;
const forms = ["项圈", "戒指", "王冠"];
const formOf = (id) => (id < 12 ? "" : forms[(id - 12) % 3]);
const crafts = [
  ["黄金", "白银"],
  ["包镶", "群镶"],
  ["镜面", "磨砂"],
];
const designName = (g) => g.design?.map((v, k) => crafts[k][v]).join(" · ") || "";
const titleOf = (id) => stones[id][0] + formOf(id);
function foundation(id) {
  const q = Array(3).fill(id >= 12 ? 28 : 40);
  if (id >= 6)
    for (const g of archive)
      if (g.id === id) g.q.forEach((v, k) => (q[k] = max(q[k], clamp(v, 0, 100))));
  return q;
}
function gateOptions(id, i, attr, bad) {
  const stage = id >= 12 && i % 3 === 1 ? Math.floor(i / 3) : -1;
  const gain = id < 6 ? 20 : id < 15 ? 10 : 7;
  if (stage >= 0) {
    const mount =
      stage === 0
        ? ["金", "银"].map((m) => m + ["项圈", "戒托", "冠架"][(id - 12) % 3])
        : crafts[stage];
    return [0, 1].map((n) => {
      const choice = (id + i + n) % 2;
      return { k: n ? bad : attr, value: 4, stage, choice, label: mount[choice] };
    });
  }
  const both = id >= 12 || (id >= 6 ? i !== 0 && i !== 5 : id >= 3 && [1, 4, 7].includes(i));
  const other = both ? (i === 2 ? gain - 2 : gain + 2) : -15;
  return [
    { k: attr, value: gain },
    { k: both && i === 2 ? attr : bad, value: other },
  ];
}
function makeRace(id) {
  const level = courses[id],
    gates = [],
    crystals = [];
  const patterns = {
    "=": [1, 1, 1],
    x: [-1, -1, -1],
    ">": [-1, -1, 1],
    "<": [1, 1, -1],
    z: [1, -1, 1],
  };
  const initial = foundation(id);
  // Keep the shard trail learnable while changing which stat is offered on a repeat visit.
  const shift = id < 6 ? 0 : archive.filter((g) => g.id === id).length % 3;
  for (let i = 0; i < 9; i++) {
    const u = i / 8,
      at = 3.1 + 18.9 * (u + (0.1 + 0.018 * min(id, 11)) * u * (1 - u));
    const side = level.gates[i] === "L" ? -1 : 1;
    const attr = (id + shift + Math.floor(i / 3) + i * (id % 2 ? 2 : 1)) % 3;
    const gap = at - (gates.at(-1)?.at || 0);
    gates.push({ at, side, options: gateOptions(id, i, attr, (attr + (i % 2) + 1) % 3) });
    const span = min(2.42, gap);
    patterns[level.trail[i]].forEach((dir, j) => {
      crystals.push({
        side: dir * side,
        at: at - span * (0.723 - 0.202 * j),
        wave: i,
        slot: j,
        spike: j === 1 && level.spikes.includes(i + 1),
        guard: j === 1 && level.shields.includes(i + 1),
      });
    });
  }
  race = {
    time: 0,
    x: 0,
    target: 0,
    combo: 0,
    gates,
    crystals,
    magnet: -1,
    shield: false,
    gem: {
      id,
      q: initial.slice(),
      ...(id >= 6 ? { initial } : {}),
      ...(id >= 12 ? { design: [] } : {}),
      seed: Math.random() * 1000,
      ct: 1,
      chips: 0,
    },
    particles: [],
    notice: 0,
    flash: 0,
  };
  $("level").textContent = courseLabel(id);
  $("stage").style.setProperty("--course-color", tint(id, 47, 0.15));
  $("magnet").hidden = $("shield").hidden = true;
  renderStats();
  $("msg").textContent = "";
  $("tutorial").textContent =
    id === 0
      ? "‹　点按左右两侧或滑动换道　›"
      : id >= 6
        ? "通关保留各项最高分，重跑接着打磨"
        : level.tip;
}
function renderStats() {
  const { gem } = race;
  $("stats").innerHTML = statHTML(gem);
  $("runner").textContent = titleOf(gem.id) + "　" + gem.ct.toFixed(2) + " ct";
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
function notice(s, text, color, duration = 0.88) {
  s.notice = s.time + duration;
  $("msg").style.color = color;
  $("msg").textContent = text;
  $("msg").style.opacity = 1;
}
function collect(s, obj) {
  obj.done = true;
  const x = 200 + s.x * 94 * roadWidth;
  const contact = obj.side * s.x;
  // Attraction only moves shards. Spikes stay dangerous in the other lane.
  if (obj.spike && contact < -0.36) {
    burst(x, H * 0.78, "#ff5364", 16);
    if (s.shield) {
      s.shield = false;
      sfx.play("block");
      notice(s, "护盾抵挡尖刺", "#91deff");
    } else {
      sfx.play("hurt");
      s.combo = 0;
      const loss = min(20, Math.round((s.gem.ct - 1) * 100));
      s.gem.ct = +(s.gem.ct - loss / 100).toFixed(2);
      notice(s, loss ? "撞刺 −" + (loss / 100).toFixed(2) + " ct" : "撞刺 · 连击中断", "#ffad9a");
    }
  }
  if (contact > 0.36 || s.magnet === obj.wave) {
    sfx.play(obj.guard ? "shield" : "chip", obj.slot);
    s.gem.chips++;
    s.gem.ct = +(s.gem.ct + 0.1).toFixed(2);
    burst(x, H * 0.79, obj.guard ? "#70deff" : "#ffec8a", 8);
    if (obj.guard) {
      s.shield = true;
      notice(s, "获得护盾", "#92e9ff", 0.72);
    }
  }
  $("shield").hidden = !s.shield;
  renderStats();
}
function passGate(s, g) {
  g.done = true;
  if (s.target === 0) s.target = -g.side;
  const choice = g.options[g.side * s.x > 0 ? 0 : 1];
  const { k, value, label, stage } = choice,
    ok = value > 0,
    blocked = !ok && s.shield;
  if (label) s.gem.design[stage] = choice.choice;
  if (blocked) s.shield = false;
  s.combo = ok ? s.combo + 1 : 0;
  sfx.play(blocked ? "block" : ok ? "gate" : "hurt", s.combo, !!label);
  const delta = clamp(s.gem.q[k] + (blocked ? 0 : value), 0, 100) - s.gem.q[k];
  s.gem.q[k] += delta;
  const nextWave = s.gates.indexOf(g) + 1;
  s.magnet = s.combo && s.combo % 3 === 0 && nextWave < s.gates.length ? nextWave : -1;
  $("magnet").hidden = s.magnet === -1;
  $("shield").hidden = !s.shield;
  const color = ok ? "#89ffde" : blocked ? "#98deff" : "#ffa093";
  s.flash = s.time + 0.32;
  notice(
    s,
    blocked
      ? "护盾抵挡扣分"
      : (label ? label + "　" : "") +
          attrs[k] +
          (ok && !delta ? " 已满" : " " + (ok ? "+" : "") + delta) +
          (s.combo > 1 && !label ? "　✦ " + s.combo + " 连击" : ""),
    color,
    1.05,
  );
  burst(200 + s.x * 94 * roadWidth, H * 0.78, color, 28);
  renderStats();
}
function step(dt) {
  const s = race;
  s.time += dt;
  s.x += clamp(s.target - s.x, -dt * 7, dt * 7);
  $("length").style.width = 100 * min(1, s.time / finishAt) + "%";
  $("msg").style.opacity = clamp((s.notice - s.time) * 4);
  if (s.time > 3 && s.time < 6 && s.gem.id === 0)
    setLabel($("tutorial"), "选 +20 提升品质，三项满分即完美");
  else if (s.time >= (s.gem.id === 0 ? 6 : 3))
    setLabel(
      $("tutorial"),
      s.time >= 22
        ? "穿过终点，收入藏品册"
        : (s.gem.design?.length ? designName(s.gem) + "　｜　" : "") +
            "晶片 " +
            s.gem.chips +
            " / 27",
    );
  const front = s.gates.find((g) => !g.done);
  if (front && s.gem.id >= 3 && front.options.every((o) => o.value > 0)) {
    const stage = front.options[0].stage;
    if (stage !== undefined) {
      const title = ["材质", "镶法", "光泽"][stage];
      const choices = front.options.find((o) => o.choice === recipe?.[stage]);
      setLabel(
        $("tutorial"),
        choices
          ? "目标" + title + "　✦ " + choices.label
          : "选择" + title + "　·　" + (designName(s.gem) || titleOf(s.gem.id)),
      );
    } else {
      setLabel(
        $("tutorial"),
        lanes
          .map((side) => {
            const { k, value } = front.options[side === front.side ? 0 : 1],
              v = s.gem.q[k];
            return attrs[k] + " " + v + (v === 100 ? " 已满" : " → " + min(v + value, 100));
          })
          .join("　｜　"),
      );
    }
  }
  for (const obj of s.crystals) if (!obj.done && obj.at <= s.time) collect(s, obj);
  for (const g of s.gates) if (!g.done && g.at <= s.time) passGate(s, g);
  for (let p of s.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 380 * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  if (s.time >= finishAt) finish();
}
function spikes(x, y, z) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  glow(c, 0, -18, 56, "#f8153dc4");
  poly(
    c,
    [
      [-45, -2],
      [0, -14],
      [45, -2],
      [0, 9],
    ],
    "#3d1124",
    "#ff685e",
    2,
  );
  for (let j of [-1, 1, 0]) {
    const base = j * 23,
      tip = j * 29,
      h = j ? -35 : -55;
    poly(
      c,
      [
        [base - 13, 0],
        [tip, h],
        [base + 13, 0],
        [base, 4],
      ],
      "#600b26",
      "#ff8674",
      1.8,
    );
    poly(
      c,
      [
        [base - 12, 0],
        [tip, h],
        [base, -9],
      ],
      "#ff364c",
    );
    poly(
      c,
      [
        [base, -9],
        [tip, h],
        [base + 4, -13],
      ],
      "#fff2d6",
    );
  }
  c.restore();
}
function shieldIcon(x, y, z) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  glow(c, 0, 0, 46, "#52d4ff");
  poly(
    c,
    [
      [0, -23],
      [20, -16],
      [17, 7],
      [0, 23],
      [-17, 7],
      [-20, -16],
    ],
    "#145aaa",
    "#c2faff",
    2.5,
  );
  poly(
    c,
    [
      [0, -20],
      [0, 18],
      [-14, 6],
      [-17, -14],
    ],
    "#3fceff",
  );
  star(c, 0, -2, 14, "white");
  c.restore();
}
function road() {
  const s = race,
    h = H * 0.25,
    depth = H * 0.57,
    b = 188 * roadWidth;
  const scale = (d) => 1 / (1 + d * 0.64);
  const view = realm?.("run", s.gem.id, s.time, s);
  const pt = view?.pos || ((lane, d) => [200 + lane * b * scale(d), h + depth * scale(d)]);
  if (!view) {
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
    fog.addColorStop(0, tint(s.gem.id, 80, 0.92));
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
          tint(s.gem.id, 72),
          trim,
          3,
        );
        glow(c, 0, -49, 55, tint(s.gem.id, 60, 0.75));
        star(c, 0, -50, 20);
        c.restore();
      }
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
      const opt = g.options[g.side === side ? 0 : 1];
      const full = opt.value > 0 && s.gem.q[opt.k] === 100;
      const bonus = full ? "已满" : opt.value > 0 ? "+" + opt.value : "−15";
      c.globalAlpha = g === front ? 1 : 0.33 * clamp(5.4 - d);
      portal(
        ...pt(side * 0.5, d),
        scale(d),
        opt.value < 0 ? -1 : opt.label ? (opt.choice === 0 ? 2 : 3) : full ? 4 : 1,
        opt.label ? (recipe?.[opt.stage] === opt.choice ? "✦ " : "") + opt.label : attrs[opt.k],
        opt.label ? attrs[opt.k] + bonus : bonus,
        false,
        g === front,
      );
      c.globalAlpha = 1;
    }
  }
  for (let i = s.crystals.length - 1; i >= 0; i--) {
    const a = s.crystals[i];
    let d = a.at - s.time;
    if (a.done || d > 2.9 || (front && front.at < a.at)) continue;
    const pull = s.magnet === a.wave ? pow(clamp(1 - d / 0.78), 2) : 0;
    let [x, y] = pt((a.side + (s.x - a.side) * pull) * 0.5, d),
      z = scale(d) * (wide ? 1.32 : 1);
    if (view) {
      glow(c, x, y - 24 * z, z * 46, a.guard ? "#41c3ffa6" : "#ffb52194");
      star(c, x + z * 4, y - z * 37, z * (5 + sin(7 * s.time + i) * 4), "#fffadd");
      continue;
    }
    if (a.spike) spikes(pt(-a.side * 0.5, d)[0], y, z);
    if (a.guard) {
      shieldIcon(x, y - 23 * z, z);
      continue;
    }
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
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 15;
    const beam = c.createLinearGradient(a, y - 24, a, H);
    beam.addColorStop(0, tint(s.gem.id, 74, 0.45));
    beam.addColorStop(1, tint(s.gem.id, 47, 0));
    c.beginPath();
    c.moveTo(a - 8, y - 32);
    c.quadraticCurveTo(a + i * 23, y + 8, x + i * 40 + (s.x - s.target) * 105, H);
    c.quadraticCurveTo(a + i * 23 + 7, y + 6, a + 8, y - 32);
    c.fillStyle = beam;
    c.fill();
  }
  for (let i = 0; i < 27; i++) {
    const k = (i * 0.217 + s.time * 1.6) % 1;
    star(c, x + sin(7 * i) * k * 65, y + k * (H - y), 3 * (1 - k));
  }
  c.restore();
  glow(c, x, y - 46, 105, tint(s.gem.id, 64, 0.78));
  const rad = (39 + 2 * s.gem.ct + clamp((s.flash - s.time) * 4) * 8) * (wide ? 1.19 : 1);
  if (s.shield || s.magnet >= 0) {
    c.save();
    c.translate(x, y - rad - 6);
    if (s.shield) {
      c.beginPath();
      c.arc(0, 0, rad * 1.22, 0, TAU);
      c.strokeStyle = "#81f6ff";
      c.lineWidth = 2.2;
      c.fillStyle = "#60d4ff25";
      c.shadowColor = "#4bc8ff";
      c.shadowBlur = 14;
      c.fill();
      c.stroke();
    }
    if (s.magnet >= 0) {
      c.rotate(s.time * 2.7);
      for (let j = 0; j < 3; j++) {
        c.rotate(TAU / 3);
        c.beginPath();
        c.arc(0, 0, rad * 1.36, 0, 1.18);
        c.strokeStyle = "#ffdf87";
        c.lineWidth = 2.4;
        c.stroke();
        star(c, rad * 1.36, 0, 8);
      }
    }
    c.restore();
  }
  jewel(
    c,
    s.gem,
    x,
    y - rad - 6 + sin(s.time * 7) * 3,
    rad,
    spinAngle(s.time),
    0.31 + sin(s.time * 0.86) * 0.09,
    s.time,
  );
  for (const p of s.particles) star(c, p.x, p.y, min(5, p.life * 15), p.col);
}
function portal(x, y, z, sign, txt, delta, end, active = true) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  const [light, solid] =
    end || sign === 2
      ? ["#ffde87", "#98520d"]
      : sign === 3
        ? ["#c5edff", "#375ca4"]
        : sign === 4
          ? ["#c1cbd9", "#485362"]
          : sign > 0
            ? ["#64ffe1", "#007668"]
            : ["#ff857e", "#a41850"];
  const w = (end ? 192 : 96) * roadWidth,
    height = realm
      ? clamp(0.373 * H, (3.8 * 188 * roadWidth) / 3.6, (6.35 * 188 * roadWidth) / 3.6) *
        (end ? 1.25 : 1)
      : (end ? 0.46 : 0.37) * H;
  if (!realm) {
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
  } else if (active) {
    glow(c, 0, -height * 0.82, w * 0.44, light + "88");
    star(c, 0, -height * 0.944, 8 + sin(race.time * 5) * 3);
  }
  if (active) {
    c.textAlign = "center";
    c.shadowColor = "#00142b";
    c.shadowBlur = 6;
    c.fillStyle = "white";
    let size = min(w * 0.41, height * 0.146);
    c.font = "900 " + size + 'px "Microsoft YaHei",sans-serif';
    c.fillText(txt, 0, -height * (end ? 0.47 : 0.517), w * 1.41);
    c.fillStyle =
      sign === 2
        ? "#ffe298"
        : sign === 3
          ? "#d5f3ff"
          : sign === 4
            ? "#cad8e5"
            : sign > 0
              ? "#b8ffdb"
              : "#ffe6d4";
    c.font = "900 " + size * (sign >= 2 ? 0.98 : 1.4) + "px Georgia,Microsoft YaHei,sans-serif";
    c.fillText(delta, 0, -height * 0.333, w * 1.49);
  }
  c.restore();
}
