import { edge, clamp, duration, blades, pose, front, reach } from "./game.js";
const canvas = document.getElementById("scene"),
  c = canvas.getContext("2d");
const bg = new Image();
bg.src = "kitchen.webp";
const ink = "#15282a",
  cream = "#fff0cd",
  hot = "#eb4426";
let w, h, u, cx, cy, top, neck, board;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function resize() {
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  const d = Math.min(devicePixelRatio, 2, 2100 / Math.max(w, h));
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  c.setTransform(d, 0, 0, d, 0, 0);
  cx = w / 2;
  u = Math.min(w / 8.32, (h - 88) * 0.141);
  cy = Math.min(h * 0.746, h - (h < 540 ? 64 : 78) - u);
  top = h * 0.455;
  neck = Math.min(u * 1.83, w * 0.24);
}
export function worldX(x) {
  return clamp((x - cx) / u, -edge, edge);
}
export function touchPoint(x, y) {
  if (!u || canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
  return { pt: [(x - cx) / u, (cy - y) / u], unit: u };
}
function paint(fill, stroke = ink, width = 3) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke && width) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function poly(p, fill, stroke, width) {
  if (!p.length) return;
  c.beginPath();
  c.moveTo(...p[0]);
  for (const a of p.slice(1)) c.lineTo(...a);
  c.closePath();
  paint(fill, stroke, width);
}
function line(p, color, width = 2) {
  c.beginPath();
  c.moveTo(...p[0]);
  for (const a of p.slice(1)) c.lineTo(...a);
  paint(null, color, width);
}
function oval(x, y, a, b, fill, stroke, width = 3, tilt = 0) {
  c.beginPath();
  c.ellipse(x, y, a, b, tilt, 0, Math.PI * 2);
  paint(fill, stroke, width);
}
function path(d, fill, stroke = ink, width = 3) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function grad(y, a, b, z) {
  const g = c.createLinearGradient(0, y, 0, z);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function words(t, x, y, size, color = cream) {
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "1000 " + size + 'px "Microsoft YaHei",sans-serif';
  c.lineWidth = Math.max(3, size * 0.17);
  c.strokeStyle = ink;
  c.strokeText(t, x, y);
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function kitchen(t) {
  c.fillStyle = "#622e1e";
  c.fillRect(0, 0, w, h);
  if (bg.naturalWidth) {
    const bw = Math.max(w, h * 1.2);
    c.drawImage(bg, (w - bw) / 2, 0, bw, h);
  }
  c.fillStyle = grad(0, "#020a11a6", "#24080012", h * 0.62);
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < 29; j++) {
    const x = (j * 337.97 + t * 5) % w,
      y = top - ((j * 37.7 + t * (10 + (j % 17))) % top);
    oval(x, y, 0.8 + (j % 3), 0.9 + (j % 3), "#ffb84777", null);
  }
}
// Draw the chef from a rig in local coordinates; the cleaver rotates around the fist.
function chef(g, t, end) {
  const size =
    Math.max(0.26, Math.min(w / 446, (top - 48) / 251)) *
    (0.92 + Math.min(1, g.time / duration) * 0.12);
  const attack = g.attack,
    last = g.last;
  let swing = attack
    ? clamp((g.time - attack.start) / 0.16, 0, 1)
    : last
      ? Math.max(-1, 1 - (g.time - last.at) * 19) * clamp(1 - (g.time - last.at - 0.11) * 5, 0, 1)
      : 0;
  if (end) swing = 0;
  const surprised = g.outcome === "tofu" && end > 0.38;
  c.save();
  c.translate(cx, top + 9);
  c.scale(size, size);
  c.translate(g.x * 4, 3 * Math.sin(t * 4) + 4 - swing * 3);
  const skin = grad(-160, "#ffbb6c", "#e9743d", -60),
    shirt = grad(-110, "#fffcdd", "#dba886", 15);
  path("M-110 14 Q-115 -85 -67 -99 Q0 -139 67 -99 Q115 -85 110 14Z", shirt, ink, 5);
  path("M-98 8 L-76 -84 L-52 -59 L-58 13Z", "#b18670", null);
  line(
    [
      [-24, 16],
      [-24, -47],
      [52, -81],
    ],
    "#6c503e",
    3,
  );
  for (let a = 0; a < 2; a++) {
    line(
      [
        [-35, -29 + a * 23],
        [-12, -29 + a * 23],
      ],
      ink,
      4,
    );
    oval(-34, -29 + a * 23, 4, 4, "#e7b246");
  }
  path("M-68 -98 Q-29 -44 43 -60 L76 -81 L60 -111Z", hot);
  path("M19 -70 Q58 -47 90 -55 L65 -37 L77 -26 Q33 -29 17 -54Z", "#f4572e");
  c.save();
  c.translate(0, -125 + (surprised ? 10 : 0));
  c.rotate(swing * 0.06 + Math.sin(t * 3) * 0.018);
  for (const i of [-1, 1]) oval(i * 68, 6, 14, 20, "#f49451", ink, 4);
  oval(0, 2, 72, 60, skin, ink, 5);
  path("M-66 -21 Q-76 6 -59 17 L-55 -15 M66 -21 Q76 6 59 17 L55 -15", "#1c2525");
  path(
    "M-64 -46 C-106 -61 -85 -105 -44 -96 C-24 -133 25 -124 40 -99 C83 -109 106 -64 63 -45 L61 -32 L-61 -32Z",
    grad(-104, "#fff9e5", "#ebb58a", -42),
    ink,
    5,
  );
  path("M-64 -50 Q0 -63 64 -50 L65 -34 Q0 -48 -65 -34Z", "#da2f1e");
  path("M-43 -91 Q-40 -76 -31 -66 M36 -94 Q31 -75 29 -68 M3 -100 L1 -67", null, "#d7ad87", 4);
  for (const i of [-1, 1]) {
    c.save();
    c.scale(i, 1);
    oval(29, -9, 21, surprised ? 21 : 15, "#fff8df");
    oval(19 + i * g.x * 2, -7, 6, surprised ? 5 : 10, ink, null);
    oval(45, 12, 13, 6, "#ed5a37", null);
    path(
      surprised
        ? "M7 -34 Q29 -48 50 -30 L45 -38 Q21 -60 7 -39Z"
        : "M4 -16 Q35 -39 58 -31 L48 -24 L55 -20 L9 -7Z",
      ink,
      ink,
      3,
    );
    c.restore();
  }
  oval(0, 32, surprised ? 17 : 25, surprised ? 23 : 10, "#592021");
  oval(0, 37, 13, 5, "#ff7055", null);
  for (const i of [-1, 1]) {
    c.save();
    c.scale(i, 1);
    path("M-2 12 Q14 0 35 14 Q51 22 58 6 C65 39 15 38 -2 17Z", "#152627");
    c.restore();
  }
  oval(0, 7, 18, 12, "#ff9958");
  oval(-5, 3, 7, 3, "#ffd991", null);
  if (surprised) {
    words("!", 87, -40, 47, "#ffdc59");
  }
  c.restore();
  for (const i of [1, -1]) {
    c.save();
    c.scale(i, 1);
    const armed = i === -1 || attack?.special || (last?.special && g.time - last.at < 0.34);
    const s = armed ? swing : 0;
    const x = 99 + 12 * s,
      y = -35 - 55 * s;
    oval(88, -62, 31, 37, shirt, ink, 4, -0.54);
    line(
      [
        [94, -55],
        [x, y],
      ],
      ink,
      40,
    );
    line(
      [
        [94, -55],
        [x, y],
      ],
      "#f38c4a",
      32,
    );
    if (armed) {
      c.save();
      c.translate(x, y);
      const angle = (attack || last)?.lines[0][2] ?? 0;
      c.rotate(0.32 + s * 0.52 - i * Math.sin(angle) * Math.abs(s) * 0.42);
      path("M-6 15 L-7 -50 L7 -50 L6 15Z", "#873e29");
      const metal = grad(-122, "#f9ffff", "#78adaf", -41);
      path("M-46 -125 H9 V-40 H-43 Q-51 -77 -46 -125Z", metal, ink, 4);
      path("M-44 -122 L-39 -122 L-36 -43 H-42Z", "#fffbe2", null);
      path("M-37 -85 L6 -113 V-96 L-37 -69Z", "#f1fdffb0", null);
      oval(0, -114, 3, 3, ink, null);
      c.restore();
    }
    oval(x, y, 23, 19, skin, ink, 4);
    for (let j = -1; j < 2; j++)
      line(
        [
          [x + 7 * j, y + 6],
          [x + 7 * j, y + 14],
        ],
        "#aa4d2d",
        2,
      );
    c.restore();
  }
  c.restore();
}
function counter(g) {
  board = (y) => neck + ((edge * u - neck) * (y - top)) / (cy + u - top);
  const end = h + 10;
  const p = (d) => [
    [cx - neck - d, top],
    [cx + neck + d, top],
    [cx + board(end) + d, end],
    [cx - board(end) - d, end],
  ];
  poly(p(13), "#86381f", "#562719", 5);
  poly(p(5), "#ffd57c", "#fcbd5a", 3);
  poly(p(0), grad(top, "#e69b4c", "#fabc65", h), "#a65126", 2);
  c.save();
  c.clip();
  for (let j = -24; j <= 24; j++) {
    const a = j / 24;
    const x = (y) => cx + a * board(y);
    const strong = j % 6 === 0;
    line(
      [
        [x(top), top],
        [x(h), h],
      ],
      strong ? "#9644276b" : "#9e451d22",
      strong ? 2.5 : 1,
    );
    for (let f = 0; f < 3; f++) {
      const z = (((j * 7.33 + f * 10.4 + g.time * 0.59) % 1) + 1) % 1,
        y = top + z * z * (h - top);
      const len = (20 + f * 24) * (0.25 + z);
      line(
        [
          [x(y) + 3, y],
          [x(y + len / 2) + 4, y + len / 2],
          [x(y + len), y + len],
        ],
        f === 0 ? "#fff2a54a" : "#853e221c",
        1 + z * 2,
      );
    }
  }
  let shine = c.createRadialGradient(cx, top, 4, cx, top, h * 0.55);
  shine.addColorStop(0, "#ffe8988c");
  shine.addColorStop(1, "#ff9b3900");
  c.fillStyle = shine;
  c.fillRect(0, top, w, h);
  for (let i = 0; i < 5; i++) {
    const z = (((g.time * 0.45 + i / 5) % 1) + 1) % 1;
    const y = top + z * z * (h - top);
    for (let d of [-1, 1]) {
      const x = cx + d * (board(y) - 16);
      line(
        [
          [x - 6, y + 6],
          [x, y],
          [x + 6, y + 6],
        ],
        "#fff4b169",
        3,
      );
    }
  }
  if (g.time > duration - 3) {
    const y = top + Math.min(1, (g.time - duration + 3) / 3) * (cy + u - top);
    for (let i = -9; i < 9; i++)
      for (let j = 0; j < 2; j++) {
        c.fillStyle = (i + j) % 2 ? "#fdf2d3" : "#392620";
        c.fillRect(cx + (i * board(y)) / 9, y + j * 8, board(y) / 9 + 1, 8);
      }
  }
  c.restore();
}
// Round the material corners before generating depth rings. The same soft
// transform used for contact is applied to the front of the solid at z=0.
function rim(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[(i + points.length - 1) % points.length],
      b = points[i],
      d = points[(i + 1) % points.length];
    function toward(v) {
      const t = Math.min(0.39, 0.17 / (Math.hypot(v[0] - b[0], v[1] - b[1]) || 1));
      return [b[0] + (v[0] - b[0]) * t, b[1] + (v[1] - b[1]) * t];
    }
    const start = toward(a),
      end = toward(d);
    for (let j = 0; j <= 4; j++) {
      const t = j / 4,
        s = 1 - t;
      out.push([
        s * s * start[0] + 2 * s * t * b[0] + t * t * end[0],
        s * s * start[1] + 2 * s * t * b[1] + t * t * end[1],
      ]);
    }
  }
  return out;
}
function castShadow(g, unit, x) {
  const width = unit * Math.max(...g.poly.map((p) => Math.abs(p[0])));
  const z = g.soft.lift;
  c.save();
  c.translate(x - unit * 0.11, cy + unit * 0.91);
  c.scale(width * (1.46 + z * 0.13), unit * (0.36 + z * 0.06));
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#521b13c7");
  shadow.addColorStop(0.55, "#69281383");
  shadow.addColorStop(1, "#983b0d00");
  c.globalAlpha = clamp(1 - z * 0.6, 0.35, 1);
  oval(0, 0, 1, 1, shadow, null);
  c.restore();
}
function expression(points, p, hurt, t) {
  const [x, y] = points.reduce(
    ([x, y], [a, b]) => [x + a / points.length, y + b / points.length],
    [0, 0],
  );
  const clearance = Math.min(
    ...points.map(([a, b], i) => {
      const [u, v] = points[(i + 1) % points.length],
        len = Math.hypot(u - a, v - b);
      return len < 1e-6 ? Infinity : Math.abs((u - a) * (b - y) - (v - b) * (a - x)) / len;
    }),
  );
  const r = clamp(clearance * 1.14, 0.28, 1);
  c.save();
  c.transform(p.sx, 0, -p.lean, p.sy, 0, 0);
  c.translate(x, -y + (0.975 - p.sy - p.lift) / p.sy);
  c.scale(r, r);
  const blink = !hurt && t > 0 && t % 3.1 < 0.086;
  for (const i of [-1, 1]) {
    c.save();
    c.scale(i, 1);
    const blush = c.createRadialGradient(0.585, 0.118, 0, 0.585, 0.118, 0.218);
    blush.addColorStop(0, "#ff644993");
    blush.addColorStop(1, "#ff967200");
    oval(0.59, 0.12, 0.22, 0.16, blush, null);
    for (let n = 0; n < 3; n++)
      line(
        [
          [0.5 + n * 0.07, 0.145],
          [0.54 + n * 0.07, 0.067],
        ],
        "#ef7756",
        0.025,
      );
    if (hurt || blink)
      line(
        [
          [0.5, -0.19],
          [0.286, -0.08],
          [0.5, -0.01],
        ],
        ink,
        0.063,
      );
    else {
      oval(0.38, -0.09, 0.101, 0.172, "#302020", null);
      oval(0.381, -0.045, 0.067, 0.088, "#572d20", null);
      oval(0.35, -0.164, 0.041, 0.049, "#ffffff", null);
      oval(0.406, -0.054, 0.02, 0.02, "#ffe8b9", null);
      path("M.19 -.205 Q.42 -.27 .568 -.423 Q.535 -.261 .232 -.147Z", ink, ink, 0.028);
    }
    c.restore();
  }
  oval(0, 0.224, 0.15, hurt ? 0.225 : 0.135, "#611f1a", "#42241b", 0.035);
  oval(0, hurt ? 0.325 : 0.267, 0.105, hurt ? 0.091 : 0.065, "#ff7662", null);
  c.restore();
}
function block(points, x, y, unit, face, ang, p, hurt, time, world) {
  if (points.length < 3) return;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale(unit, unit);
  const border = rim(points);
  const half = Math.max(...points.map(([a]) => Math.abs(a)));
  const depth = (0.83 + 0.17 * Math.min(half, 1)) * p.sx;
  const shear = -0.64 - world * 0.21 + p.lean * 0.31;
  const project = ([a, b], z) => {
    const [px, py] = front([a, b], p);
    const dz = z * depth,
      perspective = 1 / (1 + dz * 0.17);
    // The middle depth ring lags behind the surface and bows under compression.
    const bow = 4 * z * (1 - z);
    return [
      (px + shear * dz + bow * (a * 0.03 - p.lean * 0.25)) * perspective,
      (-py - dz * (0.897 + (1 - p.sy) * 0.42) - bow * (0.038 - 0.23 * (1 - p.sy))) * perspective,
    ];
  };
  const rings = [0, 0.18, 0.5, 0.82, 1].map((z) => border.map((pt) => project(pt, z)));
  const near = rings[0],
    far = rings.at(-1);
  // Render the visible curved walls back to front, lit by their normals.
  const side = grad(-1.5, "#fbd99b", "#b26532", 1.02);
  const topLight = grad(-1.76, "#fff4c4", "#ffe5ae", 0.65);
  topLight.addColorStop(0.31, "#fffff6");
  poly(far, topLight, "#764326", 0.036);
  for (let i = 0; i < border.length; i++) {
    const j = (i + 1) % border.length;
    const a = near[i],
      b = near[j];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    if (dx * (far[i][1] - a[1]) - dy * (far[i][0] - a[0]) <= 0) continue;
    const light = clamp(-dx / (Math.hypot(dx, dy) || 1), 0, 1);
    const wall = [...rings.map((r) => r[i]), ...rings.map((r) => r[j]).reverse()];
    poly(wall, side, side, 0.012);
    c.globalAlpha = light ** 1.5;
    poly(wall, topLight, topLight, 0.012);
    c.globalAlpha = 1;
    if (Math.hypot(dx, dy) > 0.25) {
      c.save();
      c.clip();
      for (let k = 0; k < 19; k++) {
        const f = (0.321 + k * 0.618) % 1,
          z = (0.174 + k * 0.386) % 1;
        const at = project(
          [border[i][0] * (1 - f) + border[j][0] * f, border[i][1] * (1 - f) + border[j][1] * f],
          z,
        );
        oval(...at, 0.009 + (k % 4) * 0.006, 0.008 + (k % 4) * 0.004, "#af5a1829", null);
      }
      c.restore();
    }
  }
  const maxY = Math.max(...near.map((pt) => pt[1])),
    minY = Math.min(...near.map((pt) => pt[1]));
  const body = grad(minY, "#fffef1", hurt ? "#ec8255" : "#e6a558", maxY);
  body.addColorStop(0.19, "#fff9e4");
  body.addColorStop(0.71, hurt ? "#ffbb86" : "#ffebc5");
  body.addColorStop(0.91, hurt ? "#ff9864" : "#ffd88d");
  poly(near, body, "#975b30", 0.024);
  c.save();
  c.clip();
  const rimLight = grad(minY, "#fffffc", "#ffdc8999", maxY);
  rimLight.addColorStop(0.24, "#fffff3ac");
  rimLight.addColorStop(0.75, "#eab36264");
  poly(near, null, rimLight, 0.104);
  for (let i = 0; i < 84; i++) {
    const [a, b] = project([Math.sin(i * 37.25), Math.cos(i * 13.85)], 0);
    const size = 0.009 + (i % 5) * 0.0048;
    oval(a, b + 0.011, size, size * 0.8, "#ffffff7a", null);
    oval(a, b, size, size * 0.69, "#b4702426", null);
  }
  for (let i = 0; i < near.length; i++) {
    const a = near[i],
      b = near[(i + 1) % near.length];
    if (b[0] < a[0] - 0.12) {
      line([a, b], "#fffff5", 0.045);
      line(
        [
          [a[0], a[1] + 0.05],
          [a[0] * 0.63 + b[0] * 0.37, a[1] * 0.63 + b[1] * 0.37 + 0.05],
        ],
        "#ffffffd9",
        0.036,
      );
    }
  }
  if (face) expression(points, p, hurt, time);
  c.restore();
  // A curling green onion accent rides the upper surface.
  if (
    face &&
    points.length === 4 &&
    points.every(([a, b]) => Math.abs(a) > 0.995 && Math.abs(b) > 0.995)
  ) {
    const [a, b] = project([0.05, 1], 0.46);
    c.save();
    c.translate(a, b);
    oval(0, 0.025, 0.296, 0.073, "#9353194f", null);
    c.rotate(-0.16 + p.lean * 0.83 + 0.45 * (1 - p.sy));
    path(
      "M-.15 .018 Q-.23 -.245 .075 -.306 Q.36 -.35 .335 -.162 Q.28 -.26 .14 -.191 Q.02 -.11 .11 .01 Q0 .09 -.15 .018",
      "#7eaf1b",
      "#37501c",
      0.027,
    );
    path("M-.113 0 Q-.17 -.25 .106 -.272 Q-.055 -.195 -.005 -.024 Z", "#d5ed47", null);
    path("M-.24 .01 Q-.085 .09 .127 .01 Q.042 .145 -.24 .074Z", "#508520", "#34510d", 0.018);
    c.restore();
  }
  c.restore();
}

function slice([a, b, angle], progress, kind) {
  const x = cx + u * a,
    y = cy - b * u;
  const preview = kind === "aim",
    danger = kind === "danger";
  const color = preview ? "#006058" : danger ? "#dd311f" : "#84fff3";
  c.save();
  if (danger) {
    const startX = cx + (a * neck) / edge,
      z = progress * progress;
    const xt = startX + (x - startX) * z,
      yt = top + (y - top) * z;
    poly(
      [
        [startX - 2, top],
        [startX + 2, top],
        [x + u * 0.14, y],
        [x - u * 0.14, y],
      ],
      "#fa512843",
      null,
    );
    c.save();
    c.translate(xt, yt);
    c.rotate(angle);
    c.shadowColor = "#12fff7";
    c.shadowBlur = 14;
    const size = u * reach * (0.32 + 0.68 * z);
    line(
      [
        [0, -size],
        [0, size],
      ],
      "#14dacc",
      8,
    );
    line(
      [
        [0, -size],
        [0, size],
      ],
      "#ffffff",
      3,
    );
    c.restore();
  }
  c.translate(x, y);
  c.rotate(angle);
  const len = u * reach;
  const pts = [
    [0, -len],
    [0, len],
  ];
  if (preview || danger) {
    c.setLineDash(preview ? [6, 5] : [10, 6]);
    line(pts, "#fff8dd", 5);
    line(pts, color, 2.7);
    c.setLineDash([]);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(1, sign);
      poly(
        [
          [-6, len + 7],
          [0, len - 2],
          [6, len + 7],
        ],
        color,
        cream,
        1.6,
      );
      c.restore();
    }
  } else {
    c.globalAlpha = 1 - progress;
    line(pts, color, 14);
    line(pts, "#fff", 5);
  }
  c.restore();
}
function trace(b) {
  if (!b.stroke) return;
  const pixels = (pt) => [cx + pt[0] * u, cy - pt[1] * u];
  const a = pixels(b.stroke.from),
    z = pixels(b.stroke.to);
  c.save();
  c.shadowColor = "#23fff2";
  c.shadowBlur = 10;
  line([a, z], "#007e7ac9", 7);
  line([a, z], "#f0ffde", 3);
  oval(...a, 4, 4, cream, ink, 1.4);
  oval(...z, 8, 8, "#9dfff452", "#edffeb", 2);
  c.restore();
}
function soup(z) {
  c.save();
  c.translate(cx, cy + u * (1 - z));
  c.scale(u * z, u * z);
  oval(0, 0.82, 1.3, 0.22, "#46171260", null);
  path("M-1.48 -.32 Q-1.36 1.04 0 .91 Q1.36 1.04 1.48 -.32Z", "#8e2417", ink, 0.06);
  oval(0, -0.32, 1.48, 0.57, "#ec6733", ink, 0.07);
  oval(0, -0.26, 1.38, 0.46, "#9b451c", null);
  for (let i = 0; i < 8; i++) {
    const x = Math.cos(i * 2.4) * (i < 4 ? 1 : 0.6),
      y = -0.3 + Math.sin(i * 2.4) * 0.26;
    c.fillStyle = cream;
    c.fillRect(x - 0.17, y - 0.125, 0.32, 0.25);
    oval(x, y - 0.07, 0.092, 0.044, "#73bc42", null);
  }
  c.restore();
}
export function draw(g, b, role, t, end) {
  if (w !== canvas.clientWidth || h !== canvas.clientHeight) resize();
  c.lineJoin = c.lineCap = "round";
  const age = g.last ? g.time - g.last.at + end : 10;
  const hurt = age < 0.24 && g.last.lost > 0;
  c.save();
  if (hurt && !reduced) c.translate(Math.sin(age * 123) * 3, 0);
  kitchen(t);
  chef(g, t, end);
  counter(g);
  const x = cx + g.x * u;
  const win = g.outcome === "tofu";
  const z = clamp(end * 1.8, 0, 1);
  const soft = pose(g);
  if (!end) castShadow(g, u, x);
  if (g.dashEnd > 0 && g.dashEnd > g.time && !end) {
    for (let j = 0; j < 8; j++)
      line(
        [
          [x, cy + u * (j / 5 - 0.8)],
          [x - g.dashDir * (1.6 + (j % 3) * 0.45) * u, cy + u * (j / 5 - 0.8)],
        ],
        "#fcfff5aa",
        4,
      );
  }
  if (!end) block(g.poly, x, cy, u, true, 0, soft, hurt, g.time, g.x);
  else if (win) {
    block(
      g.poly,
      x + (cx - x) * z,
      cy - (cy - top + u * 0.5) * z - Math.sin(z * Math.PI) * h * 0.18,
      u * (1 - 0.46 * z),
      true,
      z * Math.PI * 2,
      soft,
      false,
      g.time,
      g.x,
    );
  } else soup(Math.min(1, end * 3));
  if (age < 0.7) {
    for (const p of g.last.pieces)
      block(
        p.poly,
        cx + u * (p.x + (p.dx * 4.2 + p.sign * 0.95) * age),
        cy + u * (age * age * 9 - age * (2.1 + p.dy * 3.1)),
        u,
        false,
        p.sign * age * 4,
        p.p,
        false,
        g.time,
        p.x,
      );
    if (g.last.lost)
      for (let i = 0; i < 15; i++) {
        const xx = x + Math.sin(i * 47) * u * age * 5,
          yy = cy + u * (age * age * 9 - age * (3 + (i % 5)));
        c.fillStyle = "#fff5cd";
        c.fillRect(xx, yy, u * 0.094, u * 0.094);
      }
    if (age < 0.17) for (const l of g.last.lines) slice(l, age / 0.17, "hit");
    if (!end)
      words(
        g.last.lost ? "−" + g.last.lost.toFixed(1) + "%" : "闪避！",
        clamp(x, 65, w - 65),
        cy - 1.7 * u - age * 36 - (role === "chef" ? 26 : 0),
        clamp(u * 0.45, 21, 38),
        g.last.lost ? "#ffdd62" : "#8cffe8",
      );
  }
  if (!end && role === "chef" && b.preview && (!g.attack || b.stroke)) {
    for (const blade of blades(b, b.armed)) slice(blade, 0, "aim");
    trace(b);
  }
  if (!end && g.attack)
    for (const l of g.attack.lines)
      slice(l, (g.time - g.attack.start) / (g.attack.at - g.attack.start), "danger");
  if (end > 0.51)
    words(
      win ? "逃出生天！" : "开饭啦！",
      cx,
      win ? cy : top + 16,
      clamp(u * 0.68, 32, 63),
      "#ffdf64",
    );
  c.restore();
}
