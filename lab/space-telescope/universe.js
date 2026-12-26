"use strict";
(() => {
  const screen = $("#universe"),
    view = $("#view"),
    g = view.getContext("2d", { alpha: false }),
    deck = $("#deck");
  const seed = randomStream(3970),
    objects = [],
    textures = new Map(),
    progressKey = "scope-expedition-02";
  let progress = { xp: 0, seen: {}, time: 0 },
    storage = true;
  try {
    let p = JSON.parse(localStorage.getItem(progressKey));
    if (p?.seen && Number.isFinite(p.xp)) progress = p;
  } catch {
    storage = false;
  }
  const stages = [
    [0, 4],
    [25, 12],
    [100, 32],
    [360, 80],
    [1050, 180],
    [2650, 400],
  ];
  const level = () => stages.filter((s) => s[0] <= progress.xp).length,
    limit = () => stages[level() - 1][1];
  function save() {
    try {
      localStorage.setItem(progressKey, JSON.stringify(progress));
    } catch {
      storage = false;
    }
  }
  const data = [
    ["moon", "月球", "岩质卫星", 0, 0, "月海是古老熔岩铺成的暗色平原。", 0.5],
    ["mars", "火星", "岩质行星", 1.18, -0.34, "表面氧化铁让这颗行星带着红色。", 0.27],
    ["saturn", "土星", "气态巨行星", -0.98, -0.49, "光环由大量独立绕行的冰粒和碎块组成。", 0.52],
    ["earth", "地球", "岩质行星", 0.93, 0.77, "蓝色的海洋占据着这颗行星的大部分表面。", 0.79],
    ["jupiter", "木星", "气态巨行星", -0.84, 0.73, "明暗相间的云带沿着纬度延伸。", 0.53],
  ];
  for (const [id, name, type, x, y, fact, offset] of data)
    objects.push({
      id,
      name,
      type,
      x,
      y,
      fact,
      offset,
      gas: type.includes("气态"),
      r: id === "saturn" ? 0.157 : 0.226,
    });
  for (let t of catalog) {
    const [x, y] = [
      [0.08, -1.05],
      [-1.95, 0.4],
      [2.12, 0.52],
      [-0.12, 1.58],
      [-2.25, -1.42],
      [1.92, -1.54],
      [0.93, 2.25],
    ][t.i];
    objects.push({ ...t, x, y, deep: true, r: 0.315, fact: t.question });
  }
  for (let n = 0; n < 36; n++) {
    let x, y;
    do {
      x = seed() * 7.8 - 3.9;
      y = seed() * 5.6 - 2.8;
    } while (objects.some((o) => Math.hypot(o.x - x, o.y - y) < 0.46));
    let gas = n % 3 === 0;
    objects.push({
      name: "远星 " + (101 + n),
      id: "ds" + n,
      x,
      y,
      r: 0.084 + seed() * 0.083,
      gas,
      synthetic: true,
      type: gas ? "虚构气态行星" : "虚构岩质行星",
      seed: 810 + n,
      hue: Math.round(seed() * 360),
      fact: gas ? "试着靠近，沿着风带找旋涡。" : "放大表面，寻找撞击留下的痕迹。",
    });
  }
  const motes = Array.from({ length: 4700 }, () => [
    seed() * 10 - 5,
    seed() * 8 - 4,
    seed() ** 5,
    seed() > 0.8 ? "#ffd591" : "#c6e8ff",
  ]);
  function synth(o) {
    let n = 512,
      a = canvas(n, n),
      p = a.getContext("2d"),
      rnd = randomStream(o.seed);
    const grad = p.createLinearGradient(0, 0, 0, n);
    for (let i = 0; i <= 60; i++)
      grad.addColorStop(
        i / 60,
        "hsl(" + (o.hue + 18 * Math.sin(i / 6)) + " 44% " + (34 + rnd() * (o.gas ? 46 : 17)) + "%)",
      );
    p.fillStyle = grad;
    p.fillRect(0, 0, n, n);
    for (let j = 0; j < 3200; j++) {
      let x = rnd() * n,
        y = rnd() * n,
        r = rnd() ** 4 * 54 + 1;
      p.fillStyle = "hsla(" + (o.hue + 65 * rnd()) + " 60% " + (rnd() * 80 + 10) + "% / .18)";
      p.beginPath();
      p.ellipse(
        x,
        y,
        r,
        r * (o.gas ? 0.072 : 0.85),
        o.gas ? 0.07 * Math.sin(y) : rnd() * 5,
        0,
        tau,
      );
      p.fill();
    }
    return a;
  }
  function sphere(o, image) {
    const w = o.synthetic ? 384 : 1024,
      a = canvas(w, w),
      p = a.getContext("2d"),
      buf = canvas(w, 512),
      b = buf.getContext("2d");
    b.drawImage(image, 0, 0, w, 512);
    const src = b.getImageData(0, 0, w, 512).data,
      out = p.createImageData(w, w);
    for (let j = 0; j < w; j++) {
      let y = (j * 2) / w - 1,
        t = Math.floor((Math.asin(y) / Math.PI + 0.5) * 511);
      for (let i = 0; i < w; i++) {
        let x = (i * 2) / w - 1,
          r = x * x + y * y;
        if (r >= 1) continue;
        let z = Math.sqrt(1 - r),
          u = Math.floor(((Math.atan2(x, z) / tau + (o.offset ?? 0.5) + 1) % 1) * w),
          idx = 4 * (t * w + u),
          k = 4 * (j * w + i);
        let light = 0.105 + 1.23 * Math.pow(Math.max(0, z * 0.8 - x * 0.51 - y * 0.31), 0.69),
          haze = (1 - z) ** 3;
        for (let d = 0; d < 3; d++) out.data[k + d] = src[idx + d] * light + haze * [25, 49, 77][d];
        out.data[k + 3] = 255;
      }
    }
    p.putImageData(out, 0, 0);
    return a;
  }
  function texture(o) {
    if (!textures.has(o.id)) {
      if (o.synthetic) {
        if (textures.size > 20) {
          const k = [...textures.keys()].find((id) => id.startsWith("ds"));
          if (k) textures.delete(k);
        }
        textures.set(o.id, sphere(o, synth(o)));
      } else {
        const a = new Image();
        textures.set(o.id, null);
        a.onload = () => {
          textures.set(o.id, o.deep ? plate(a) : sphere(o, a));
          paint();
        };
        a.onerror = () => {
          textures.delete(o.id);
          notify("影像加载失败，请重新选取目标");
        };
        a.src = o.deep ? o.src : window.plates?.[o.id] || o.id + ".webp";
      }
    }
    return textures.get(o.id);
  }
  // Relief is stable in the coordinates of the projected disk, including at the tile boundaries.
  function hash(x, y, n) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(n, 16073);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, n) {
    const i = Math.floor(x),
      j = Math.floor(y);
    x -= i;
    y -= j;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    return (
      (hash(i, j, n) * (1 - x) + hash(i + 1, j, n) * x) * (1 - y) +
      (hash(i, j + 1, n) * (1 - x) + hash(i + 1, j + 1, n) * x) * y
    );
  }
  const tiles = new Map();
  function detail(o, i, j, l) {
    const k = [o.id, i, j, l].join(",");
    if (tiles.has(k)) return tiles.get(k);
    const size = 192,
      a = canvas(size, size),
      p = a.getContext("2d"),
      out = p.createImageData(size, size),
      s = objects.indexOf(o) * 141 + 77;
    const width = size + 2,
      field = new Float32Array(width * width);
    for (let y = -1; y <= size; y++)
      for (let x = -1; x <= size; x++) {
        let u = (x / size + i) / l,
          v = (y / size + j) / l,
          am = 0.52,
          h = 0;
        if (o.gas) {
          let sx = u * l,
            sy = v * l;
          const dx = sx - Math.floor(sx / 2) * 2 - 1,
            dy = sy - Math.floor(sy / 2) * 2 - 1;
          let spin = 4 * Math.max(0, 1 - dx * dx - dy * dy) ** 4;
          sx += dx * (Math.cos(spin) - 1) - dy * Math.sin(spin);
          sy += dy * (Math.cos(spin) - 1) + dx * Math.sin(spin);
          const wave =
            noise(sx * 2, sy * 2, s) +
            0.27 * noise(sx * 7, sy * 6, s) +
            0.09 * noise(sx * 13, sy * 15, s);
          const flow = sy + wave * 0.39;
          field[(y + 1) * width + x + 1] =
            Math.sin(flow * 18) * 19 +
            Math.sin(flow * 53) * 11 +
            Math.sin(flow * 97) * 5 +
            (noise(sx * 4, flow * 26, s) - 0.5) * 39;
          continue;
        }
        for (let f = 4; f <= l * 128; f *= 2) {
          h += am * (noise(f * u, f * v, s) - 0.5);
          am *= 0.64;
        }
        field[(y + 1) * width + x + 1] = h * 30 * l ** 0.62;
      }
    // Each crater occupies the same geographic footprint throughout the descent.
    if (!o.gas && o.id !== "earth")
      for (let step = 1; step <= l * 4; step *= 2) {
        const cell = (size * l) / step;
        for (
          let gx = Math.floor((i * step) / l) - 1;
          gx <= Math.floor(((i + 1) * step) / l) + 1;
          gx++
        )
          for (
            let gy = Math.floor((j * step) / l) - 1;
            gy <= Math.floor(((j + 1) * step) / l) + 1;
            gy++
          ) {
            const rnd = randomStream(Math.floor(1e8 * hash(gx, gy, s + step)));
            let a = (gx + rnd()) * cell - i * size,
              b = (gy + rnd()) * cell - j * size,
              r = (0.045 + rnd() ** 2 * 0.21) * cell;
            if (rnd() < 0.23 || r < 2) continue;
            let reach = r * 1.7;
            for (let y = Math.max(-1, Math.floor(b - reach)); y <= Math.min(size, b + reach); y++)
              for (
                let x = Math.max(-1, Math.floor(a - reach));
                x <= Math.min(size, a + reach);
                x++
              ) {
                let dist = Math.sqrt((x - a) ** 2 + (y - b) ** 2) / r;
                if (dist > 1.6) continue;
                let rim = 0.115 * Math.exp(-((dist - 1) ** 2) * 22);
                field[(y + 1) * width + x + 1] +=
                  r *
                  (rim - 0.25 * Math.max(0, 1 - dist * dist) + 0.055 * Math.exp(-dist * dist * 65));
              }
          }
      }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let h = (y + 1) * width + x + 1,
          m = 4 * (y * size + x);
        let dx = (field[h + 1] - field[h - 1]) * 1.15,
          dy = (field[h + width] - field[h - width]) * 1.15;
        let normal = (dx * 0.77 + dy * 0.45 + 0.53) / Math.sqrt(1 + dx * dx + dy * dy);
        let d = clamp(
          128 +
            (o.gas ? field[h] : (normal - 0.4) * (o.id === "earth" ? 64 : 122)) +
            18 * (hash(x + i * size, y + j * size, s) - 0.5),
          12,
          246,
        );
        out.data[m] = out.data[m + 1] = out.data[m + 2] = d;
        if (o.gas) {
          out.data[m] = clamp(d + 30, 0, 255);
          out.data[m + 1] = d + 6;
          out.data[m + 2] = d - 12;
        }
        out.data[m + 3] = 255;
      }
    p.putImageData(out, 0, 0);
    tiles.set(k, a);
    if (tiles.size > 84) tiles.delete(tiles.keys().next().value);
    return a;
  }
  let px = 0,
    py = 0,
    scale = 1,
    unit,
    cx,
    cy,
    ratio,
    backdrop,
    current = objects[0],
    lastTarget,
    lockTime = 0,
    active = false,
    anim,
    queued = false,
    toast,
    seenAt = 0,
    dragDist = 0;
  function layout() {
    ratio = Math.min(devicePixelRatio, 1.7, 2100 / W);
    view.width = W * ratio;
    view.height = H * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    cx = W / 2;
    cy = H * (W > H ? 0.458 : 0.47);
    unit = Math.min(W * 0.99, H * 0.91);
    if (active) paint();
  }
  function paint() {
    if (!queued && active) {
      queued = true;
      requestAnimationFrame(render);
    }
  }
  function nearest() {
    let min = Infinity,
      best;
    for (let o of objects) {
      let d = Math.hypot(px - o.x, py - o.y);
      if (d < min) {
        min = d;
        best = o;
      }
    }
    return best;
  }
  function point(o) {
    return [cx + (o.x - px) * unit * scale, cy + (o.y - py) * unit * scale, o.r * unit * scale];
  }
  function mark(x, y, r, color) {
    g.strokeStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.stroke();
  }
  function rings(x, y, r, front) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.27);
    g.scale(1, 0.285);
    const rnd = randomStream(87);
    for (let j = 0; j < 86; j++) {
      const w = 1.19 + j * 0.011;
      if (j >= 53 && j <= 57) continue;
      g.globalAlpha = 0.21 + rnd() * 0.61;
      g.strokeStyle = j < 18 ? "#8f8274" : j > 57 ? "#cbbaa0" : "#eedcbd";
      g.lineWidth = r * 0.012;
      g.beginPath();
      g.arc(0, 0, r * w, front ? 0 : Math.PI, front ? Math.PI : tau);
      g.stroke();
    }
    g.restore();
  }
  function drawObject(o, fast) {
    const [x, y, r] = point(o),
      max = o.id === "saturn" ? 2.2 : 1.04;
    if (o !== current && scale >= 0.86 && (x < 0 || y < 0 || x > W || y > H)) return;
    if (x + r * max < 0 || y + r * max < 0 || x - r * max > W || y - r * max > H) return;
    let a = r > 12 || o === current ? texture(o) : null;
    if (a) {
      if (o.deep) {
        g.save();
        g.globalCompositeOperation = "screen";
        let h = (r * a.height) / a.width;
        g.drawImage(a, x - r, y - h, r * 2, h * 2);
        g.restore();
      } else {
        if (o.id === "saturn") rings(x, y, r, false);
        g.drawImage(a, x - r, y - r, 2 * r, 2 * r);
        if (scale > 4 && o === current) {
          g.save();
          g.beginPath();
          g.arc(x, y, r - 1, 0, tau);
          g.clip();
          const l = 2 ** Math.max(0, Math.floor(Math.log2(scale / 5))),
            b = r / 2 / l;
          let budget = fast ? 2 : Infinity;
          g.globalCompositeOperation = o.gas ? "multiply" : "overlay";
          g.globalAlpha = Math.min(o.gas ? 0.78 : 0.91, (scale - 4) / 4);
          for (let i = Math.max(-2 * l, Math.floor(-x / b)); i < Math.min(2 * l, (W - x) / b); i++)
            for (
              let j = Math.max(-2 * l, Math.floor(-y / b));
              j < Math.min(2 * l, (H - y) / b);
              j++
            ) {
              if (fast && !tiles.has([o.id, i, j, l].join(",")) && budget-- <= 0) continue;
              let a = Math.round((x + i * b) * ratio),
                d = Math.round((y + j * b) * ratio);
              g.drawImage(
                detail(o, i, j, l),
                a / ratio,
                d / ratio,
                (Math.round((x + (i + 1) * b) * ratio) - a) / ratio,
                (Math.round((y + (j + 1) * b) * ratio) - d) / ratio,
              );
            }
          g.restore();
        }
        if (o.id === "saturn") rings(x, y, r, true);
      }
    } else {
      g.fillStyle = o.synthetic ? "hsl(" + o.hue + " 55% 78%)" : "#e0f9ff";
      g.beginPath();
      g.arc(x, y, Math.max(2, r * 0.16), 0, tau);
      g.fill();
    }
    if (!clean && o !== current && (!o.synthetic || scale > 0.48) && scale < 2.8) {
      g.font = "12px system-ui";
      g.fillStyle = o.synthetic ? "#bed5ea" : "#e9ffff";
      g.textAlign = "center";
      g.fillText(o.name, x, y + r + 18);
    }
  }

  const sites = [
    [1, 0, 0, "初见"],
    [3.2, -0.37, 0.17, "地貌分界"],
    [9, 0.19, -0.23, "撞击盆地"],
    [24, -0.11, -0.16, "山脊阴影"],
    [60, 0.076, 0.114, "环形坑群"],
    [150, -0.038, 0.018, "碎岩平原"],
    [350, 0.012, -0.014, "岩层纹理"],
  ];
  function siteName(o, i) {
    if (!i) return o.name;
    if (o.deep) return o.points[i - 1]?.[2];
    if (o.id === "earth")
      return ["", "陆海轮廓", "地貌色带", "山脉起伏", "大地纹理", "地形褶皱", "微观起伏"][i];
    return o.gas
      ? ["", "云带交界", "涡流区", "上层云团", "湍流纹理", "云层裂隙", "细密气流"][i]
      : sites[i][3];
  }
  function pins(o) {
    if (o.deep)
      return [
        [1, 0, 0],
        ...o.points.map(([x, y]) => [
          2,
          (x - 0.5) * 2,
          (y - 0.5) * 2 * (textures.get(o.id)?.height / textures.get(o.id)?.width || 1),
        ]),
      ];
    return sites;
  }
  function spot(o, i) {
    const [mag, u, v] = pins(o)[i];
    return [o.x + u * o.r, o.y + v * o.r, mag];
  }
  function discoverable(o) {
    const arr = pins(o).map(([m], i) => {
      const [x, y] = spot(o, i);
      return {
        x,
        y,
        m,
        i,
        d: Math.hypot(px - x, py - y) * unit * scale,
        seen: progress.seen[o.id + "_" + i],
      };
    });
    return arr;
  }
  function visible() {
    const a = discoverable(current);
    return a.find((p) => p.d < unit * 0.069 && scale >= p.m * 0.995);
  }
  function following(o) {
    let a = discoverable(o);
    return a.find((p) => !p.seen && p.m <= limit()) || a.find((p) => !p.seen);
  }
  let settle,
    dragging = false,
    stamp = 0,
    clean = false;
  function toggleClean() {
    clean = !clean;
    screen.classList.toggle("clean", clean);
    $("#clear").setAttribute("aria-pressed", String(clean));
    paint();
  }
  $("#clear").onclick = toggleClean;
  function render(now) {
    queued = false;
    if (!active) return;
    if (anim) {
      const f = clamp((now - anim.t) / anim.ms, 0, 1),
        t = f * f * (3 - 2 * f);
      px = anim.x * (1 - t) + anim.a * t;
      py = anim.y * (1 - t) + anim.b * t;
      scale = Math.exp(
        Math.log(anim.z) * (1 - t) + Math.log(anim.c) * t - Math.sin(Math.PI * t) * anim.pull,
      );
      if (f === 1) anim = null;
      else paint();
    }
    const fast = !!(anim || dragging || now < stamp);
    if (now < stamp && !anim) {
      clearTimeout(settle);
      settle = setTimeout(paint, 130);
    }
    let o = (current = nearest());
    if (!backdrop) {
      backdrop = canvas(1500, 1000);
      galaxy(backdrop.getContext("2d"), 1500, 1000, false);
    }
    let bw = Math.max(W, H * 1.5) * 1.36,
      bh = bw / 1.5;
    g.drawImage(
      backdrop,
      (W - bw) * 0.5 - px * 0.029 * bw,
      (H - bh) * 0.5 - py * 0.04 * bh,
      bw,
      bh,
    );
    let mag = unit * scale;
    for (let [x, y, r, col] of motes) {
      x = cx + (x - px) * mag;
      y = cy + (y - py) * mag;
      if (x < 0 || x > W || y < 0 || y > H) continue;
      g.globalAlpha = 0.35 + r * 0.65;
      g.fillStyle = col;
      g.fillRect(x, y, r * 1.6 + 0.7, r * 1.6 + 0.7);
    }
    g.globalAlpha = 1;
    for (let item of objects) drawObject(item, fast);
    const shade = g.createRadialGradient(
      cx,
      cy,
      unit * 0.33,
      cx,
      cy,
      Math.max(unit * 0.6, Math.hypot(cx, cy)),
    );
    shade.addColorStop(0, "#00000000");
    shade.addColorStop(0.85, "#02061182");
    shade.addColorStop(1, "#02050cf0");
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
    let [sx, sy, sr] = point(o),
      v = visible(),
      next = following(o),
      near = Math.hypot(sx - cx, sy - cy) < sr * 1.04;
    const q = next && next.m <= limit() ? next : null;
    if (!clean && q && !anim && q.d > unit * 0.069 && scale >= 0.74) {
      let dx = (q.x - px) * mag,
        dy = (q.y - py) * mag;
      const cut = Math.min(1, (unit * 0.35) / q.d),
        x = cx + dx * cut,
        y = cy + dy * cut;
      g.save();
      g.translate(x, y);
      g.strokeStyle = gold;
      g.lineWidth = 1.6;
      g.shadowBlur = 6;
      g.shadowColor = "#000";
      if (cut < 1) {
        g.rotate(Math.atan2(dy, dx));
        g.beginPath();
        g.moveTo(-6, -7);
        g.lineTo(3, 0);
        g.lineTo(-6, 7);
        g.stroke();
      } else {
        g.rotate(0.7854);
        g.strokeRect(-6, -6, 12, 12);
      }
      g.restore();
    }
    if (!clean) {
      g.save();
      g.translate(cx, cy);
      g.shadowColor = "#000";
      g.shadowBlur = 3;
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.fillStyle = "#f0ffffd6";
        g.fillRect(13, 0, 11, 1);
      }
      g.lineWidth = 1.2;
      mark(0, 0, 8, "#ffffffaa");
      if (v && !v.seen && lockTime) {
        g.beginPath();
        g.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + (tau * lockTime) / 2);
        g.strokeStyle = mint;
        g.lineWidth = 2;
        g.stroke();
      }
      g.restore();
    }
    if (lastTarget !== o) {
      lastTarget = o;
      lockTime = 0;
    }
    if (scale < 0.67) {
      $("#object").style.display = "none";
    } else $("#object").style.display = "";
    let source = o.synthetic
      ? "程序生成"
      : o.deep
        ? "哈勃影像"
        : scale > 4
          ? "想象近景 · 程序生成"
          : "数据贴图 · 模拟光照";
    let note = near ? o.fact : "拖动星空，或轻点天体前往";
    if (v?.i)
      note = o.deep
        ? o.points[v.i - 1][3]
        : siteName(o, v.i) +
          " · " +
          (o.gas
            ? "亮暗相间的条纹是模拟的大气流动。"
            : o.id === "earth"
              ? "近景细节来自程序推演。"
              : "斜照的光线让高低起伏更加明显。");
    $("#object").innerHTML =
      "<small>" + source + "　/　" + o.type + "</small><h2>" + o.name + "</h2><p>" + note + "</p>";
    $("#guide").textContent =
      (scale < 10 ? scale.toFixed(1) : Math.round(scale)) +
      "×　" +
      (anim
        ? "转向中…"
        : v && !v.seen
          ? "保持对准 · 正在辨认"
          : scale < 0.74
            ? "轻点天体，靠近观察"
            : q
              ? q.d < unit * 0.069
                ? "放大到 " + q.m + "× · " + siteName(o, q.i)
                : "对准金色标记 · " + siteName(o, q.i)
              : next
                ? "升至 Lv." + (level() + 1) + " 解锁更深视野"
                : "已完成探索 · 缩小寻找下一颗");
    $("#scale").value = (Math.log(scale / 0.23) / Math.log(limit() / 0.23)) * 1000;
    $("#record").textContent = o.deep ? "精拍" : "拍照";
    $("#center").textContent = q && q.i > 0 ? "寻迹" : "居中";
    const at = $("#attrib");
    if (scale < 0.67) {
      at.dataset.id = "";
      at.innerHTML =
        '示意星图 · <a href="https://esahubble.org/copyright/" target="_blank">ESA/Hubble</a> · Solar System Scope · CC BY 4.0 · 署名见帮助';
      return;
    }
    if (at.dataset.id !== o.id) {
      at.dataset.id = o.id;
      at.innerHTML = o.synthetic
        ? "虚构天体 · 固定种子生成"
        : o.deep
          ? '<a href="' +
            o.url +
            '" target="_blank" rel="noopener">' +
            o.credit +
            "</a> · CC BY 4.0"
          : '<a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · 球面投影与模拟细节';
    }
  }
  function notify(text) {
    clearTimeout(toast);
    $("#notice").textContent = text;
    $("#notice").classList.add("visible");
    toast = setTimeout(() => $("#notice").classList.remove("visible"), 3600);
  }
  function rank() {
    let l = level(),
      s = stages[l];
    $("#rank").innerHTML =
      "<b>Lv." + l + "</b><span>" + progress.xp + (s ? " / " + s[0] : "") + " XP</span>";
  }
  function award(id, xp, desc) {
    if (id && progress.seen[id]) return;
    if (id) progress.seen[id] = true;
    const prev = level();
    progress.xp += xp;
    rank();
    if (id || prev !== level()) save();
    if (prev !== level() || desc) {
      const message =
        (desc ? desc + "　+" + xp + " XP" : "") +
        (prev !== level() ? "　升至 Lv." + level() + " · 解锁 " + limit() + "×" : "");
      if (active) notify(message);
      if (id) clickSound(true);
    }
    paint();
  }
  let lastTick = performance.now(),
    seconds = 0,
    observed;
  setInterval(() => {
    const t = performance.now(),
      dt = Math.min(0.35, (t - lastTick) / 1000);
    lastTick = t;
    if (document.hidden || modal.open || !$("#entry").hidden || anim || dragging || t < stamp) {
      lockTime = 0;
      return;
    }
    let ok = false;
    if (active) {
      let o = current,
        v = visible(),
        [x, y, r] = point(o);
      ok = !!textures.get(o.id) && Math.hypot(x - cx, y - cy) < r * 0.97 && scale >= 0.72;
      let ident = v ? o.id + "_" + v.i : "";
      if (observed !== ident) {
        observed = ident;
        lockTime = 0;
      }
      if (ok && v && !v.seen) {
        lockTime += dt;
        paint();
        if (lockTime >= 2) {
          lockTime = 0;
          award(ident, v.i ? 22 : 30, "发现 " + siteName(o, v.i));
        }
      }
    } else if (!deck.hidden && target && ready) ok = metrics().aim;
    if (ok) {
      seconds += dt;
      if (seconds >= 1) {
        progress.time++;
        seconds -= 1;
        if (progress.time % 5 === 0) award(null, 1);
        if (progress.time % 10 === 0) save();
      }
    }
  }, 200);
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
  });
  function glide(a, b, c, ms = 780) {
    let pull = Math.min(
      Math.log(Math.min(scale, c) / 0.23),
      Math.log1p(Math.hypot(a - px, b - py) * Math.max(scale, c)),
    );
    anim = {
      x: px,
      y: py,
      z: scale,
      a,
      b,
      c: clamp(c, 0.23, limit()),
      ms,
      t: performance.now(),
      pull: Math.max(0, pull * 0.8),
    };
    paint();
  }
  function fly(o) {
    modal.close();
    glide(o.x, o.y, 1, 920);
  }
  function seek() {
    const p = following(current);
    if (p && p.m <= limit()) glide(p.x, p.y, Math.max(p.m * 1.05, 1));
    else glide(current.x, current.y, 1);
  }
  function adjust(s, x = cx, y = cy) {
    anim = null;
    if (s > limit() * 1.02 && level() < stages.length)
      notify(
        "达到 " + limit() + "× 上限 · 再获 " + (stages[level()][0] - progress.xp) + " XP 升级",
      );
    const old = scale;
    scale = clamp(s, 0.23, limit());
    px = clamp(px + ((x - cx) / unit) * (1 / old - 1 / scale), -4, 4);
    py = clamp(py + ((y - cy) / unit) * (1 / old - 1 / scale), -3, 3);
    stamp = performance.now() + 95;
    paint();
  }
  const fingers = new Map();
  function read() {
    const [a, b] = fingers.values();
    return b ? [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)] : [a.x, a.y, 0];
  }
  view.onpointerdown = (e) => {
    anim = null;
    if (!fingers.size) dragDist = 0;
    else dragDist = 100;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    view.setPointerCapture(e.pointerId);
    dragging = true;
  };
  view.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    const [x, y, d] = read();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    let [a, b, f] = read();
    if (d > 4 && f > 0) adjust((scale * f) / d, x, y);
    dragDist += Math.hypot(x - a, y - b);
    px = clamp(px + (x - a) / unit / scale, -4, 4);
    py = clamp(py + (y - b) / unit / scale, -3, 3);
    paint();
  };
  view.onpointerup =
    view.onpointercancel =
    view.onlostpointercapture =
      (e) => {
        if (!fingers.delete(e.pointerId) || fingers.size) return;
        dragging = false;
        paint();
        if (e.type !== "pointerup" || dragDist > 8) return;
        let hit = objects
          .map((o) => {
            let [x, y, r] = point(o);
            return { o, d: Math.hypot(e.clientX - x, e.clientY - y), r };
          })
          .sort((a, b) => a.d - b.d)
          .find((p) => p.d < Math.max(23, p.r * 1.13));
        if (hit && (scale < 0.82 || current !== hit.o)) fly(hit.o);
        else if (hit) {
          let a = px + (e.clientX - cx) / unit / scale,
            b = py + (e.clientY - cy) / unit / scale;
          glide(a, b, Math.min(limit(), scale * 1.65), 420);
        }
      };
  view.onwheel = (e) => {
    e.preventDefault();
    adjust(scale * Math.exp(-e.deltaY * 0.0019), e.clientX, e.clientY);
  };
  $("#scale").oninput = (e) => adjust(0.23 * Math.pow(limit() / 0.23, +e.target.value / 1000));
  $("#less").onclick = () => adjust(scale / 1.5);
  $("#more").onclick = () => adjust(scale * 1.5);
  $("#center").onclick = seek;

  function atlas(book = false) {
    let count = objects.filter((o) => progress.seen[o.id + "_0"]).length;
    show(
      book ? "探索日志　" + count + " / " + objects.length : "导航星图",
      "<p>" +
        (book
          ? "已观测 " +
            Math.floor(progress.time / 60) +
            " 分 " +
            (progress.time % 60) +
            " 秒　·　点击天体重访发现"
          : "位置为游戏编排。缩小到 0.23× 可自由穿行，点击下方名称也能直接前往。") +
        "</p>" +
        '<div class="actions"><button id="sweep">全景巡天</button><button id="photos">深空精拍日志 · ' +
        catalog.filter((o) => log[o.id]).length +
        "/7</button></div>" +
        objects
          .map((o, i) => {
            let got = pins(o).filter((_, j) => progress.seen[o.id + "_" + j]).length;
            let btn =
              '<button class="dest" data-id="' +
              i +
              '"><span>' +
              o.name +
              "</span><em>" +
              got +
              " / " +
              pins(o).length +
              "</em></button>";
            return (
              (i === 0
                ? '<h3>太阳系</h3><div class="destinations">'
                : i === 5
                  ? '</div><h3>深空 · 哈勃影像</h3><div class="destinations">'
                  : i === 12
                    ? '</div><h3>远星 · 程序生成</h3><div class="destinations">'
                    : "") + btn
            );
          })
          .join("") +
        "</div>",
    );
    $("#sweep").onclick = () => {
      modal.close();
      glide(0, 0, 0.23);
    };
    $("#photos").onclick = () => collection(true);
    for (let b of inside.querySelectorAll(".dest"))
      b.onclick = () => {
        const o = objects[+b.dataset.id];
        if (!book) {
          fly(o);
          return;
        }
        show(
          o.name + " · " + o.type,
          "<p>" +
            o.fact +
            '</p><div class="destinations">' +
            pins(o)
              .map(
                ([m], i) =>
                  '<button data-site="' +
                  i +
                  '">' +
                  (progress.seen[o.id + "_" + i] ? siteName(o, i) : "未发现") +
                  " <em>" +
                  m +
                  "×</em></button>",
              )
              .join("") +
            "</div><p>" +
            (o.synthetic
              ? "虚构天体。"
              : o.deep
                ? "在精拍模式中可了解哈勃影像的细节。"
                : "4× 以上的近景为程序生成的想象画面。") +
            '</p><div class="actions"><button id="again">返回日志</button><button id="revisit" class="primary">前往观测</button></div>',
        );
        $("#again").onclick = () => atlas(true);
        $("#revisit").onclick = () => fly(o);
        for (let b of inside.querySelectorAll("[data-site]"))
          b.onclick = () => {
            const [x, y, m] = spot(o, +b.dataset.site);
            if (m > limit()) {
              levels();
              return;
            }
            modal.close();
            glide(x, y, m, 1100);
          };
      };
  }
  function levels() {
    show(
      "观测等级　Lv." + level(),
      "<p>" +
        progress.xp +
        " XP　·　累计有效观测 " +
        progress.time +
        " 秒</p>" +
        stages
          .map(
            ([xp, v], i) =>
              '<p class="level"><em>Lv.' +
              (i + 1) +
              "</em><span>" +
              v +
              "×　" +
              ["天体全貌", "地表与云层", "局部地形", "环形坑群", "岩原与云隙", "细微纹理"][i] +
              "</span><span>" +
              (progress.xp >= xp ? "已解锁" : xp + " XP") +
              "</span></p>",
          )
          .join("") +
        "<p>在镜头里持续观看天体，每 5 秒获得 1 XP。对准一颗新天体保持 2 秒获得 30 XP，辨认局部特征获得 22 XP。首次精拍与完美精拍也有奖励。相同发现只奖励一次。</p>" +
        (!storage ? "<p>浏览器禁止存档，本次进度仅在页面打开期间保留。</p>" : ""),
    );
  }
  $("#rank").onclick = levels;
  $("#atlas").onclick = () => atlas();
  $("#journal").onclick = () => atlas(true);
  $("#tips").onclick = () =>
    show(
      "目镜使用指南",
      '<h3>寻找天体</h3><p>单指拖动星空，双指捏合、滚轮或底部滑杆改变倍率。轻点星球放大落点。想换一片天空，缩小或从星图选择目的地。</p><h3>发现与成长</h3><p>准星对准天体保持 2 秒，第一颗星就能解锁 12×。金色指示会带你寻找下一处特征，也可以点「寻迹」辅助瞄准。点顶部等级查看经验规则。</p><h3>哪些是真的？</h3><p>太阳系球体使用基于真实数据的贴图，光照与位置是模拟的。超过 4× 时加入想象的局部地形或云层。远星均由固定种子生成。深空观测使用处理后的哈勃影像，点「精拍」可调焦、曝光并查看科普标记。</p><p><a target="_blank" rel="noopener" href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> 与 <a target="_blank" rel="noopener" href="https://esahubble.org/copyright/">ESA/Hubble</a> · CC BY 4.0 · 已转码与模拟成像。</p>' +
        catalog.map((t) => credit(t)).join(""),
    );
  $("#record").onclick = () => {
    if (current.deep) {
      goto(current.i);
      return;
    }
    const img = canvas(view.width, view.height + Math.round(92 * ratio)),
      p = img.getContext("2d");
    p.fillStyle = "#061320";
    p.fillRect(0, 0, img.width, img.height);
    p.drawImage(view, 0, 0);
    p.scale(ratio, ratio);
    p.fillStyle = "white";
    p.font = "18px system-ui";
    p.fillText(current.name + "   ·   " + scale.toFixed(1) + "×   ·   Lv." + level(), 15, H + 28);
    p.fillStyle = mint;
    p.font = "11px system-ui";
    p.fillText(
      current.synthetic
        ? "程序生成的虚构天体"
        : "Solar System Scope · https://www.solarsystemscope.com/textures/",
      15,
      H + 51,
      W - 30,
    );
    p.fillText(
      "CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · 模拟画面",
      15,
      H + 72,
      W - 30,
    );
    const a = document.createElement("a");
    a.href = img.toDataURL();
    a.download = current.name + "-观测.png";
    a.click();
    clickSound(false);
    notify("已生成观测照片");
  };
  window.photoAward = (t, m) => {
    award("plate" + t.id, 16);
    if (m.score === 100) award("perfect" + t.id, 14);
  };
  function survey() {
    deck.inert = true;
    deck.hidden = true;
    screen.hidden = false;
    active = true;
    rank();
    layout();
    paint();
  }
  window.startSurvey = survey;
  window.photoMode = (i) => {
    active = false;
    screen.inert = true;
    screen.hidden = true;
    deck.hidden = false;
    deck.inert = false;
  };
  $("#leave").onclick = () => {
    save();
    active = false;
    screen.inert = true;
    screen.hidden = true;
    station.back();
  };
  $("#map").textContent = "返回目镜";
  $("#map").onclick = () => {
    const o = objects[5 + target.i];
    stop();
    survey();
    screen.inert = false;
    px = o.x;
    py = o.y;
    scale = 1;
    paint();
  };
  addEventListener("resize", () => {
    if (active) layout();
  });
  addEventListener("keydown", (e) => {
    if (!active || modal.open || screen.inert || e.target.matches("input")) return;
    const v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
      e.key
    ];
    if (v) {
      e.preventDefault();
      anim = null;
      px = clamp(px + (v[0] * 0.032) / scale, -4, 4);
      py = clamp(py + (v[1] * 0.032) / scale, -3, 3);
      paint();
    }
    if (e.key === "+" || e.key === "=") adjust(scale * 1.35);
    if (e.key === "-") adjust(scale / 1.35);
  });
})();
