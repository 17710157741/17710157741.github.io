// Name, hue, outline, number of girdle vertices, width, height, shape.
const stones = [
  ["海蓝宝", 187, "椭圆式", 16, 0.87, 1.05, 0],
  ["红宝石", 348, "枕形", 12, 0.94, 0.96, 1],
  ["祖母绿", 150, "阶梯式", 8, 0.81, 1.04, 2],
  ["紫水晶", 271, "水滴形", 16, 0.9, 1.04, 3],
  ["金绿柱石", 42, "圆明亮式", 20, 1, 1, 0],
  ["蓝宝石", 225, "六角形", 6, 1, 1.06, 0],
  ["粉碧玺", 325, "橄榄形", 16, 0.71, 1.1, 4],
  ["橄榄石", 83, "八角形", 8, 1, 1, 0],
  ["火欧泊", 17, "盾形", 10, 0.94, 1, 5],
  ["紫锂辉", 298, "长阶梯式", 8, 0.66, 1.1, 2],
  ["孔雀石", 169, "菱形", 8, 0.86, 1.06, 4],
  ["月光石", 206, "玫瑰式", 24, 1, 1, 0],
  ["蓝锆石", 199, "明亮式", 20, 0.9, 1.02, 0],
  ["石榴石", 356, "六角形", 6, 1, 1, 0],
  ["翠榴石", 135, "椭圆式", 18, 0.83, 1.06, 0],
  ["堇青石", 245, "八角形", 8, 0.9, 1.04, 0],
  ["黄钻", 48, "枕形", 16, 0.95, 0.94, 1],
  ["粉钻", 333, "圆明亮式", 24, 1, 1, 0],
];
const attrs = ["净度", "色泽", "切工"];
const TAU = Math.PI * 2,
  { sin, cos, min, max, abs, pow } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(v, b));
function poly(c, p, fill, line, width = 1) {
  c.beginPath();
  for (const [x, y] of p) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = width;
    c.strokeStyle = line;
    c.stroke();
  }
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star(c, x, y, r, col = "#fffce3") {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  poly(
    c,
    [
      [0, -1],
      [0.12, -0.14],
      [0.83, 0],
      [0.12, 0.14],
      [0, 1],
      [-0.12, 0.14],
      [-0.83, 0],
      [-0.12, -0.14],
    ],
    col,
  );
  c.restore();
}
const tint = (id, light = 58, alpha = 1) =>
  "hsla(" + stones[id][1] + ",95%," + light + "%," + alpha + ")";
function jewel(c, item, x, y, r, yaw, pitch, clock, orientation) {
  if (atelier?.gpu && r > 25) {
    atelier.render(c, item, x, y, r, yaw, pitch, clock);
    for (let i = 0; i < 3; i++) {
      let a = clock * 0.26 + i * 2.08,
        f = pow(max(0, sin(clock * 3 + i * 2.1)), 7);
      if (f < 0.01) continue;
      let sx = x + cos(a) * r * 0.69,
        sy = y + sin(a) * r * 0.83;
      glow(c, sx, sy, r * 0.28 * f, "#fffae7cc");
      star(c, sx, sy, r * 0.26 * f);
    }
    return;
  }
  // CPU inspection uses the same rotation matrix as the WebGL mesh (screen Y points down).
  const project3D =
    orientation &&
    (([u, v, z]) => {
      const a = orientation,
        s = Math.hypot(a[0], a[1], a[2]);
      return [
        (u * a[0] + v * a[4] + z * a[8]) / s,
        -(u * a[1] + v * a[5] + z * a[9]) / s,
        (u * a[2] + v * a[6] + z * a[10]) / s,
      ];
    });
  if (item.design?.length) {
    r *= mountScale(item);
    drawMount(c, item, x, y, r, yaw, pitch, project3D);
  }
  const { id, q, seed } = item;
  const [, hue, , n, w, h, shape] = stones[id],
    [clear, color, cut] = q;
  const sat = (id === 11 ? 44 : 96) * (0.27 + 0.0073 * color);
  const icy = id === 11 ? 16 : 0,
    shine = clear / 100;
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.lineJoin = "round";
  const noise = (i) => sin(i * 45.53 + seed * 3.1);
  function project(u, v, z) {
    if (project3D) return project3D([u, -v, z]);
    const X = u * cos(yaw) + z * sin(yaw),
      Z = z * cos(yaw) - u * sin(yaw);
    return [X, v * cos(pitch) - Z * sin(pitch), v * sin(pitch) + Z * cos(pitch)];
  }
  function point(i, t, z) {
    let a = ((i + (shape === 2 ? 0.5 : 0)) * TAU) / n,
      u = sin(a),
      v = -cos(a);
    if (shape === 1 || shape === 2) {
      const f = shape === 1 ? 0.7 : 0.37;
      u = Math.sign(u) * pow(abs(u), f);
      v = Math.sign(v) * pow(abs(v), f);
    }
    if (shape === 3) u *= 0.85 + 0.44 * v;
    if (shape === 4) u *= 1 - 0.76 * v * v;
    if (shape === 5) u *= 1 - 0.42 * v;
    let size = t * (1 + noise(i % n) * 0.0015 * (100 - cut));
    return project(u * w * size, v * h * size, z);
  }
  const rings = [
    [0.001, -0.8],
    [0.72, -0.34],
    [1, -0.045],
    [1, 0.035],
    [0.82, 0.24],
    [0.53, 0.37],
  ];
  const faces = [];
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      let a = point(i, ...rings[k]),
        b = point(i + 1, ...rings[k]),
        d = point(i, ...rings[k + 1]),
        e = point(i + 1, ...rings[k + 1]);
      if (k === 2 || (shape === 2 && k === 4)) faces.push([[a, b, e, d], i + k * n, k]);
      else if (i % 2) faces.push([[a, b, d], i + k * n, k], [[d, b, e], i + k * n + 0.5, k]);
      else faces.push([[a, b, e], i + k * n, k], [[a, e, d], i + k * n + 0.5, k]);
    }
  }
  // Virtual pavilion facets seen through the table.
  for (let i = 0; i < n; i++) {
    let a = point(i, 0.53, 0.37),
      b = point(i + 1, 0.53, 0.37),
      d = point(i + 0.5, 0.265, 0.37),
      e = point(i + 1.5, 0.265, 0.37);
    faces.push(
      [[a, b, d], i, 6],
      [[b, e, d], i + 0.35, 6],
      [[d, e, project(0, 0, 0.37)], i + 0.65, 6],
    );
  }
  faces.sort((a, b) => a[2] - b[2]);
  const palette = (shift, l, alpha = 1) =>
    "hsla(" + (hue + shift) + "," + sat + "%," + clamp(l + icy, 5, 100) + "%," + alpha + ")";
  for (let [points, i, k] of faces) {
    const [a, b, d] = points;
    if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0) continue;
    const j = (i * TAU) / n,
      light = sin(3 * j + yaw * 4 + pitch * 2 + k * 1.72 + noise(i) * 0.45);
    let base = 43 + light * 25 + sin(i * 14 + yaw * 5) * 17;
    const spec = pow(max(0, cos(j + pitch * 2 + yaw * 2.7 + 0.75 + k * 0.14)), 24);
    if (k === 2) base = 69 + light * 26;
    if (k === 6) base = 42 + light * 14 + cos(i * 13.4 + yaw * 4) * 12;
    const l = base * (0.62 + shine * 0.38) + spec * 40 * shine;
    const hueShift = sin(i * 2.8 + pitch) * 17;
    let fill = palette(hueShift, l);
    if (r > 49) {
      fill = c.createLinearGradient(a[0], a[1], d[0], d[1]);
      fill.addColorStop(0, palette(hueShift, l + 14));
      fill.addColorStop(1, palette(-hueShift, l - 11));
    }
    poly(c, points, fill, palette(0, l + 26, 0.75), 0.007);
  }
  if ((orientation ? orientation[10] : cos(yaw) * cos(pitch)) > 0) {
    const table = Array.from({ length: n }, (_, i) => point(i, 0.53, 0.37));
    const g = c.createLinearGradient(-0.2, -0.45, 0.3, 0.6);
    g.addColorStop(0, "#ffffff70");
    g.addColorStop(0.4, "#ffffff09");
    g.addColorStop(1, palette(0, 20, 0.26));
    poly(c, table, g, "#ffffff8c", 0.01);
    for (let i = 0; i < Math.floor((100 - clear) / 6); i++) {
      const a = point(i * 2.36, 0.41 * noise(i + 2), 0.38);
      poly(
        c,
        [a, [a[0] + 0.06, a[1] + 0.08], [a[0] - 0.04, a[1] + 0.05], [a[0] - 0.1, a[1] + 0.15]],
        "#1829428c",
        "#eee8",
        0.008,
      );
    }
  }
  c.restore();
  if (r > 20) {
    for (let i = 0; i < 3; i++) {
      const p = point((i * 3 + 1) % n, 0.86, 0.21);
      let f = pow(max(0, sin(clock * 3 + i * 2)), 6);
      if (p[2] > -0.15 && f > 0.015) {
        glow(c, x + r * p[0], y + r * p[1], r * 0.32 * f, "#ffffffab");
        star(c, x + r * p[0], y + r * p[1], r * 0.28 * f * (cut / 100 + 0.2));
      }
    }
  }
}
function bestGem(id) {
  return {
    id,
    q: [100, 100, 100],
    seed: id + 1,
    ct: 3,
    ...(id >= 12 ? { design: [0, 1, 0] } : {}),
  };
}
function flawless(g) {
  return grade(g) === "完美" && g.ct === 3.7;
}
function grade(g) {
  const s = g.q.reduce((a, b) => a + b);
  return s === 300 ? "完美" : s >= 270 ? "卓越" : s >= 225 ? "上乘" : s >= 180 ? "精良" : "粗粝";
}
function preview(g) {
  let el = document.createElement("canvas");
  el.width = el.height = 192;
  jewel(
    el.getContext("2d"),
    g,
    96,
    formOf(g.id) === "项圈" ? 120 : formOf(g.id) === "戒指" ? 73 : 98,
    g.design ? 68 : 78,
    -0.43,
    formOf(g.id) === "戒指" ? -0.26 : 0.33,
    1,
  );
  return el.toDataURL();
}
