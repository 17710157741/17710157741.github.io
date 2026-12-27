"use strict";
// Surface fittings belong to their host blocks so a collapsing wall carries them with it.
let trim;
function lettering(text, bg, fg, wide = 3) {
  const map = tex(
    canvas(512, Math.round(512 / wide), (g, w, h) => {
      rect(g, bg, 0, 0, w, h);
      g.strokeStyle = fg;
      g.lineWidth = 5;
      g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = fg;
      g.font = "900 " + Math.floor(h * 0.65) + 'px "Microsoft YaHei",sans-serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, w / 2, h * 0.525, w * 0.88);
      for (let j = 0; j < 390; j++)
        rect(g, "#40281455", random() * w, random() * h, random() * 9, random() * 5);
      weather(g, w, h, 0.58);
    }),
  );
  return matte(0xffffff, map);
}
function details() {
  return {
    metal: matte(0x9ca9ab, steelMap, 0.66, 0.19),
    stain: matte(0xe38b55, steelMap),
    ivory: matte(0xe3dbc1, concrete),
    teal: matte(0x4e8882, concrete),
    pitch: matte(0x363735, concrete),
    sand: matte(0xf4af3c, concrete),
    foil: matte(0xd0d5c9, steelMap, 0.47, 0.23),
    red: matte(0xe14521, concrete),
    wood: matte(0xb78a58, concrete),
    signs: ["01 泵房", "02 机修", "03 值班", "04 窑房", "05 调度"].map((t, i) =>
      lettering(t, i % 2 ? "#9a2c15" : "#164b57", "#f2e7ca", 2.45),
    ),
    risk: lettering("当心触电", "#ffbd27", "#281c12", 2.4),
    nums: ["01", "02", "03", "04", "05"].map((t) => lettering(t, "#a6301a", "#fff3d4", 1.25)),
  };
}
function dress({ x, y, z, kind, mesh: p }) {
  const m = trim,
    f = Math.floor(y / 8),
    r = y % 8,
    edge = x === 0 || x === 11;
  if (z) {
    if (z === stage[1] - 1 && kind === "wall") services(p, x, y);
    if (kind === "roof" && edge) {
      box(p, m.metal, 0, 0.207, 0, 0.82, 0.078, B);
      box(p, m.stain, 0, -0.17, 0, 0.694, 0.052, B);
    }
    if (edge && kind === "window") {
      box(p, m.pitch, 0, 0.216, 0, 0.75, 0.056, 0.66);
      box(p, m.metal, 0, 0, 0.301, 0.78, 0.48, 0.052);
      if (r === 2) box(p, cement, 0, -0.238, 0, 1.31, 0.1, 0.66);
    }
    if (edge && z === 1) {
      const s = x === 0 ? -1 : 1;
      for (let j of [-0.13, 0.13]) cyl(p, m.stain, s * 0.408, 0, j, 0.033, H);
      box(p, m.metal, s * 0.405, 0.178, 0, 0.11, 0.056, 0.412);
    }
    return;
  }
  if (kind === "roof") {
    box(p, m.pitch, 0, 0.16, 0.35, B, 0.041, 0.067);
    box(p, m.foil, 0, 0.218, 0, B, 0.083, 0.82);
    box(p, m.stain, 0, -0.177, 0.331, B, 0.044, 0.058);
    box(p, m.metal, 0, -0.235, 0.356, B, 0.055, 0.08);
    if (x % 3 === 0) box(p, m.metal, 0, 0.011, 0.348, 0.084, 0.368, 0.032);
    if (x === 4 && f === stage[2] - 1) {
      for (let j of [-1, 1]) box(p, m.pitch, j * 0.24, 0.33, -0.04, 0.07, 0.29, 0.089);
      cyl(p, m.foil, 0, 0.72, -0.04, 0.126, 0.95);
      cyl(p, m.metal, 0, 1.13, -0.04, 0.177, 0.09);
      cyl(p, m.pitch, 0, 1.25, -0.04, 0.116, 0.16);
      cyl(p, m.foil, 0, 1.372, -0.04, 0.185, 0.111);
    }
    if (x === 8 && f === stage[2] - 1) {
      cyl(p, m.stain, 0, 0.483, -0.02, 0.205, 0.48);
      cyl(p, m.metal, 0, 0.696, -0.02, 0.242, 0.077);
      cyl(p, m.pitch, 0, 0.783, -0.02, 0.158, 0.15);
      cyl(p, m.foil, 0, 0.89, -0.02, 0.24, 0.062);
    }
    return;
  }
  if (kind === "window") {
    for (let s of [-1, 1]) {
      box(p, m.pitch, 0.316 * s, 0, 0.37, 0.036, H, 0.114);
      box(p, m.metal, 0.313 * s, 0, 0.448, 0.025, H, 0.035);
    }
    box(p, m.metal, 0, 0.228, 0.381, B, 0.039, 0.096);
    if (r === 2) box(p, cement, 0, -0.254, 0.484, B, 0.099, 0.472);
    if (r === 5) box(p, m.pitch, 0, 0.235, 0.418, B, 0.105, 0.258);
    if (!f && stage[4] !== 1 && r === 3)
      box(
        p,
        m.wood,
        0,
        0.046 + (x === 1 ? -0.056 : 0.056),
        0.57,
        B + 0.012,
        0.112,
        0.066,
      ).rotation.z = 0.166;
    return;
  }
  if (edge) {
    const side = x === 0 ? -1 : 1;
    const a = 0.192 * side;
    cyl(p, m.stain, a, 0, 0.418, 0.061, H + 0.002);
    cyl(p, m.foil, a, -0.17, 0.418, 0.074, 0.061);
    box(p, m.pitch, a, -0.17, 0.353, 0.145, 0.048, 0.077);
    if (!f && !y) box(p, m.metal, a, -0.129, 0.49, 0.15, 0.142, 0.27);
  }
  if (!f && (x === 8 || x === 11) && r < 5) {
    const s = x === 8 ? 1 : -1;
    box(p, m.pitch, s * 0.298, 0, 0.355, 0.072, 0.48, 0.126);
    if (r < 3) {
      box(p, m.sand, s * 0.24, 0, 0.39, 0.166, H, 0.04);
      for (let i of [-0.113, 0.113])
        box(p, m.pitch, s * 0.24, i, 0.417, 0.181, 0.106, 0.017).rotation.z = s * 0.52;
    }
  }
  if (!f && r === 5 && (x === 9 || x === 10)) {
    box(p, m.metal, 0, -0.19, 0.336, B, 0.106, 0.173);
    box(p, m.teal, 0, -0.05, 0.616, B, 0.062, 0.64).rotation.x = 0.12;
    box(p, m.pitch, 0, -0.091, 0.926, B, 0.088, 0.05);
    for (let i = -3; i < 4; i++)
      box(p, m.metal, i * 0.097, -0.02, 0.616, 0.024, 0.044, 0.62).rotation.x = 0.12;
  }
  if (!f && x === 8 && r === 4) {
    box(p, m.pitch, 0, 0, 0.362, 0.48, 0.405, 0.074);
    box(p, m.foil, 0, 0, 0.428, 0.431, 0.378, 0.087);
    box(p, m.risk, 0, 0.017, 0.477, 0.317, 0.14, 0.012);
  }
  if (x === 8 && !f && r < 4) for (let a of [-0.08, 0.06]) cyl(p, m.metal, a, 0, 0.369, 0.02, H);
  if (!f && x === 9 && r === 6) {
    box(p, m.pitch, 0.325, 0.01, 0.355, 1.12, 0.421, 0.058);
    box(p, m.signs[stage[4]], 0.325, 0.012, 0.391, 1.074, 0.391, 0.019);
  }
  if (x === 3) {
    if (!f && r === 4) {
      box(p, m.pitch, 0, 0, 0.35, 0.504, 0.398, 0.064);
      box(p, m.nums[stage[4]], 0, 0, 0.39, 0.465, 0.362, 0.023);
    }
    if (r === 2) {
      box(p, m.pitch, 0, 0, 0.36, 0.404, 0.37, 0.091);
      for (let j = -2; j <= 2; j++)
        box(p, m.foil, 0, j * 0.06, 0.424, 0.36, 0.033, 0.081).rotation.x = 0.33;
    }
  }
  if (r === 6 && (x === 1 || x === 2 || x === 7)) {
    if (x !== 7) box(p, cement, 0, -0.171, 0.37, B, 0.136, 0.207);
    else {
      box(p, m.pitch, 0, 0.084, 0.44, 0.113, 0.11, 0.23);
      box(p, m.metal, 0, 0.045, 0.583, 0.42, 0.216, 0.144).rotation.x = -0.51;
      box(p, m.ivory, 0, 0.006, 0.656, 0.363, 0.14, 0.028).rotation.x = -0.51;
    }
  }
  if (r === 6) {
    box(p, m.metal, 0, 0.195, 0.351, B, 0.021, 0.029);
    box(p, m.pitch, 0.181, 0.19, 0.36, 0.048, 0.056, 0.037);
  }
  if (f && x === 6 && r === 3) {
    box(p, m.ivory, 0, 0, 0.55, 0.98, 0.656, 0.435);
    cyl(p, m.pitch, -0.159, 0, 0.784, 0.231, 0.042).rotation.x = pi / 2;
    for (let i = -3; i <= 3; i++) box(p, m.foil, -0.159, i * 0.057, 0.813, 0.462, 0.015, 0.022);
    box(p, m.teal, 0.28, 0.18, 0.78, 0.2, 0.08, 0.019);
  }
}

function yardSurface() {
  // One site-wide weathering pass, independent of the fine concrete material.
  const mask = tex(
    canvas(1536, 1536, (g, w, h) => {
      rect(g, "#f8f6ef", 0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(w / 72, w / 72);
      const wash = (x, z, r, d, col) => {
        g.save();
        g.translate(x, z);
        g.scale(r, d);
        const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        fade.addColorStop(0, col);
        fade.addColorStop(0.59, col + "62");
        fade.addColorStop(1, col + "00");
        rect(g, fade, -1, -1, 2, 2);
        g.restore();
      };
      for (let s of [-1, 1]) {
        for (let i = 0; i < 60; i++)
          wash(
            s * (random() * 2 + 7.13),
            random() * 18 - 8,
            random() * 2 + 0.45,
            random() * 2.2 + 0.65,
            pick(["#84643a", "#755635", "#826341", "#a68966", "#544334"]),
          );
        for (let i = 0; i < 24; i++)
          wash(
            s * (random() * 1.08 + 3.95),
            random() * 6 - 5,
            random() * 0.83 + 0.27,
            random() + 0.32,
            pick(["#88724c", "#aa8962", "#95663f"]),
          );
      }
      for (let i = 0; i < 51; i++)
        wash(
          random() * 10 - 5,
          random() * 0.74,
          0.21 + random() * 0.63,
          random() * 0.39 + 0.12,
          pick(["#745532", "#83633c", "#584933"]),
        );
      for (let i = 0; i < 30; i++)
        wash(
          random() * 13 - 6.5,
          random() * 10 + 1,
          0.4 + random() * 0.97,
          0.31 + random() * 0.62,
          pick(["#c9bba3", "#e5dbce", "#c6bdb0"]),
        );
      for (let i = 0; i < 8; i++) {
        g.save();
        g.translate(i % 2 ? -6.65 : 5.48, 1 + i * 0.7);
        g.rotate(i % 2 ? -1.26 : -0.58);
        for (let s of [-1, 1])
          for (let n = 0; n < 73; n++) {
            let q = s * 0.836 + Math.cos(n / 26) * 0.33,
              v = n * 0.154 - 4.1;
            rect(g, "#362a1b22", q - 0.16, v, 0.32, 0.156);
            stroke(g, "#342b2252", 0.072, q - 0.16, v, q, v + 0.08, q + 0.16, v);
          }
        g.restore();
      }
      g.restore();
    }),
  );
  mask.colorSpace = T.NoColorSpace;
  ground.aoMap = mask;
  ground.aoMapIntensity = 1;
  floor.geometry.setAttribute("uv1", floor.geometry.attributes.uv);
  const rubble = new T.DodecahedronGeometry(1, 0);
  const m = trim;
  for (let j = 0; j < 485; j++) {
    const x = (random() - 0.5) * 12,
      z = random() ** 2 * 1.6 + 0.34,
      r = 0.012 + random() ** 6 * 0.069;
    model(
      yard,
      rubble,
      pick([cement, m.stain, m.wood, m.pitch]),
      x,
      r * 0.36,
      z,
      r,
      r * 0.49,
      r * 0.72,
    ).rotation.y = random() * 6;
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 270; j++) {
      let q = random(),
        x = side * (7.6 + random() * 1.15),
        z = random() * 15 - 7,
        r = 0.035 + q ** 4 * 0.22;
      model(
        yard,
        rubble,
        pick([m.stain, cement, m.ivory, m.sand]),
        x,
        r * 0.42,
        z,
        r,
        r * 0.73,
        r * 0.83,
      ).rotation.z = random();
    }
    for (let i = 0; i < 62; i++) {
      let x = side * (3.74 + random() * 0.8),
        z = -5.4 + random() * 6.06;
      if (z < -3 && Math.sin(x + z) > 0.42) continue;
      for (let n = 0; n < 8; n++) {
        const a = random() * tau,
          h = random() * 0.388 + 0.06;
        const stalk = box(
          yard,
          pick([0x776526, 0x948347, 0x625e28, 0xabab61]),
          x + Math.cos(a) * 0.078,
          0.34 * h,
          z + Math.sin(a) * 0.078,
          0.026,
          h,
          0.012,
        );
        stalk.rotation.set(random() * 0.7, a, random() * 1.02);
      }
    }
  }
  const drain = group(yard, -2, 0.011, 2.01);
  drain.rotation.y = 0.07;
  box(drain, m.pitch, 0, 0, 0, 1.304, 0.014, 0.366);
  for (let i = 0; i < 29; i++)
    box(drain, m.metal, -0.614 + 0.044 * i, 0.011, 0, 0.022, 0.013, 0.342);
  for (let s of [-1, 1]) box(drain, m.foil, 0, 0.012, 0.17 * s, 1.3, 0.014, 0.016);
  for (let i = 0; i < 12; i++) {
    let x = i * 0.82 - 4.55;
    box(yard, m.sand, x, 0.003, 1.52, 0.62, 0.005, 0.051);
  }
}
function girder(p, c, a, b, r = 0.04, d = r) {
  const len = a.distanceTo(b),
    pos = a.clone().lerp(b, 0.5);
  const o = box(p, c, ...pos.toArray(), r, len, d);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}
function lineCable(p, a, b, slack, r = 0.014) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= slack * 2;
  const curve = new T.QuadraticBezierCurve3(a, mid, b);
  model(p, new T.TubeGeometry(curve, 24, r, 4, false), 0x241c15, 0, 0, 0);
}
function fence() {
  const m = trim;
  const notice = lettering("施工重地  禁止入内", "#b1371b", "#fff1d2", 6);
  const stack = lettering("维修区", "#234451", "#efe2b4", 3);
  for (let s of [-1, 1]) {
    let q = group(yard, s * 9.58, 0, -1);
    q.rotation.y = (-s * pi) / 2;
    const body = s === 1 ? m.teal : m.stain;
    box(q, body, 0, 1.43, 0, 6.12, 2.72, 2.45);
    for (let i = 0; i < 40; i++) box(q, body, -2.95 + i * 0.15, 1.42, 1.253, 0.072, 2.51, 0.068);
    for (let y of [0.14, 2.74]) box(q, m.metal, 0, y, 1.26, 6.14, 0.135, 0.143);
    for (let i of [-1, 1]) {
      box(q, m.pitch, i * 3, 1.4, 1.24, 0.121, 2.69, 0.13);
      box(q, m.metal, i * 3.09, 1.42, 0, 0.049, 2.65, 0.043);
      for (let z of [-1, -0.4, 0.4, 1]) cyl(q, m.foil, i * 3.1, 1.42, z, 0.026, 2.57);
    }
    box(q, notice, 0.33, 1.73, 1.321, 2.77, 0.46, 0.046);
    box(q, stack, -2.21, 2.28, 1.322, 1.019, 0.348, 0.052);
    for (let y of [2.41, 3.54]) {
      for (let x = -13; x <= 13; x += 2.6) box(q, iron, x, y, -4.76, 0.062, 1.42, 0.074);
      box(q, iron, 0, y + 0.61, -4.77, 26, 0.057, 0.058);
    }
  }
  for (let i = 0; i < 5; i++) {
    let x = 4.88 + i * 0.53,
      z = 1.198 + 0.16 * Math.sin(i * 3),
      q = group(yard, x, 0, z);
    if (i === 2) continue;
    box(q, 0x232423, 0, 0.075, 0, 0.39, 0.15, 0.424);
    cyl(q, m.sand, 0, 0.714, 0, 0.046, 1.34);
    for (let j = 0; j < 4; j++) cyl(q, m.pitch, 0, 0.34 + j * 0.27, 0, 0.048, 0.114);
  }
  box(yard, hazard, 5.94, 1.15, 1.204, 2.39, 0.154, 0.083);
  for (let i = 0; i < 3; i++) {
    const q = group(yard, 5.11 + i * 0.71, 0, 0.33 - Math.sin(i * 0.94) * 0.39);
    cyl(q, i === 1 ? m.sand : m.red, 0, 0.54, 0, 0.325, 1.06);
    for (let y of [0.03, 0.34, 0.726, 1.05]) cyl(q, m.metal, 0, y, 0, 0.338, 0.043);
    cyl(q, m.ivory, 0, 0.53, 0, 0.33, 0.238);
    cyl(q, m.pitch, 0.149, 1.08, 0.087, 0.051, 0.041);
  }
}
function city() {
  const m = trim;
  const high = tex(
    canvas(512, 512, (g, w, h) => {
      rect(g, "#aa9f8c", 0, 0, w, h);
      for (let y = 0; y < 6; y++) {
        rect(g, "#827965", 0, y * 86, 512, 5);
        for (let i = 0; i < 8; i++) {
          let x = i * 64 + 6,
            Y = y * 86 + 12;
          rect(g, "#554c43", x, Y, 55, 59);
          for (let a = 0; a < 3; a++)
            for (let b = 0; b < 3; b++)
              rect(
                g,
                pick(["#46576a", "#334552", "#777f80", "#293945", "#4b5c68", "#394748"]),
                x + 2 + 17 * a,
                Y + 2 + 18 * b,
                16,
                16,
              );
        }
      }
      weather(g, w, h, 0.51);
    }),
  );
  const glazed = matte(0xfaf6e8, high);
  const depot = lettering("东港重工", "#203743", "#efebd8", 4);
  for (let quad = 0; quad < 4; quad++) {
    const q = group(yard);
    q.rotation.y = quad * pi * 0.5;
    for (let i = -3; i <= 3; i++) {
      let h = 6 + random() ** 2 * 15,
        x = i * 9,
        z = -29 - random() * 4;
      box(q, glazed, x, h / 2, z, 8.76, h, 9);
      box(q, m.pitch, x, h, z, 9.12, 0.31, 9.23);
      box(q, m.metal, x + 1, h + 0.71, z, 3.43, 1.27, 4.14);
      for (let j = 0; j < 3; j++) cyl(q, iron, x + 1.6 + j * 0.4, h + 1.6, z, 0.11, 2.86);
      for (let j = -1; j < 2; j++) box(q, m.foil, x + j * 4.25, h / 2, z + 4.54, 0.133, h, 0.16);
      if (i === 2) box(q, depot, x, h - 1.6, z + 4.65, 7, 1.75, 0.15);
    }
  }
  for (let i = 0; i < 3; i++) {
    let z = -17.84,
      x = 4.25 + i * 3.54,
      h = 8.24 + 2 * Math.cos(i);
    cyl(yard, m.ivory, x, h / 2, z, 1.68, h);
    for (let y of [h - 0.42, h - 2.37, 1.5, h * 0.44]) cyl(yard, m.stain, x, y, z, 1.7, 0.169);
    cyl(yard, m.teal, x, h - 0.94, z, 1.7, 0.86);
    cyl(yard, m.metal, x, h + 0.19, z, 1.48, 0.354);
    for (let l of [-1, 1])
      cyl(yard, m.metal, x + 0.49 + l * 0.192, h / 2, z + 1.71, 0.033, h + 1.78);
    for (let k = 0; k < h + 0.94; k += 0.359)
      box(yard, iron, x + 0.49, k, z + 1.71, 0.436, 0.034, 0.035);
  }
  for (let x of [-10.06, 2.44, 12.59]) {
    const f = group(yard, x, 0, -9.6);
    cyl(f, m.metal, 0, 3.93, 0, 0.074, 7.86);
    for (let t of [6.9, 7.59]) {
      box(f, iron, 0, t, 0, 2.11, 0.098, 0.142);
      for (let a of [-0.9, -0.35, 0.35, 0.9]) cyl(f, m.stain, a, t + 0.118, 0, 0.059, 0.213);
    }
    for (let j = 0; j < 3; j++) {
      box(f, iron, -0.57 + j * 0.57, 8.04, 0, 0.51, 0.45, 0.248);
      box(f, m.ivory, -0.57 + j * 0.57, 8.04, 0.132, 0.426, 0.381, 0.039);
    }
  }
  for (let y of [7.03, 7.72])
    for (let a of [-0.9, 0.35, 0.9]) {
      lineCable(yard, V(-10.06 + a, y, -9.6), V(2.44 + a, y, -9.6), 0.61 + a * 0.17);
      lineCable(yard, V(2.44 + a, y, -9.6), V(12.59 + a, y, -9.6), 0.44 + a * 0.092);
    }
}

function digger() {
  const m = trim,
    D = group(yard, -6.62, 0, -4.24);
  D.rotation.y = -1.38;
  D.scale.setScalar(0.9);
  const yellow = matte(0xffbf21, concrete),
    pane = matte(0x82a8bf, glassMap, 0.27, 0.25);
  for (let s of [-1, 1]) {
    const track = group(D, 0, 0, s * 0.888);
    box(track, m.pitch, 0, 0.444, 0, 3.396, 0.859, 0.5);
    for (let i = 0; i < 7; i++) {
      let x = i * 0.538 - 1.616;
      cyl(track, m.metal, x, 0.47, 0, 0.34, 0.546).rotation.x = pi / 2;
      cyl(track, m.pitch, x, 0.47, 0, 0.218, 0.574).rotation.x = pi / 2;
      cyl(track, m.foil, x, 0.47, 0, 0.115, 0.61).rotation.x = pi / 2;
    }
    for (let i = 0; i < 23; i++) {
      let x = i * 0.159 - 1.75;
      for (let y of [0.054, 0.86]) box(track, iron, x, y, 0, 0.149, 0.108, 0.62);
    }
  }
  cyl(D, m.metal, 0, 0.941, 0, 0.951, 0.42);
  box(D, yellow, -0.47, 1.56, 0, 3.23, 0.951, 2.1);
  box(D, m.pitch, -0.47, 1.215, 0, 3.36, 0.2, 2.18);
  box(D, m.metal, -1.34, 2, 0, 1.17, 0.23, 1.75);
  for (let i = 0; i < 9; i++) box(D, m.pitch, -1.84 + i * 0.12, 1.654, 1.055, 0.052, 0.372, 0.036);
  cyl(D, m.metal, -1.712, 2.34, -0.51, 0.086, 0.74);
  const cab = group(D, 0.283, 2.59, 0.523);
  box(cab, iron, 0, 0, 0, 1.52, 1.58, 1.215);
  box(cab, pane, 0, 0.02, 0, 1.537, 1.36, 1.233);
  for (let a of [-1, 1])
    for (let b of [-1, 1]) box(cab, m.pitch, a * 0.759, 0, b * 0.613, 0.076, 1.55, 0.069);
  box(cab, yellow, 0, 0.846, 0, 1.67, 0.147, 1.33);
  cyl(cab, 0xff7c18, -0.354, 1.028, 0.24, 0.086, 0.193);
  const v = (x, y) => V(x, y, -0.35);
  girder(D, yellow, v(0.69, 1.65), v(1.69, 3.93), 0.462, 0.52);
  girder(D, yellow, v(1.54, 3.81), v(3.43, 4.52), 0.447, 0.51);
  girder(D, yellow, v(3.36, 4.695), v(4.178, 0.619), 0.376, 0.39);
  girder(D, m.foil, v(0.974, 1.7), v(2.4, 4.11), 0.144, 0.79);
  girder(D, m.pitch, v(1.23, 1.74), v(1.919, 3.03), 0.184, 0.81);
  girder(D, m.foil, v(1.669, 4.08), v(3.564, 4.78), 0.132, 0.19);
  girder(D, m.metal, v(3.7, 4.314), v(4.406, 0.747), 0.116, 0.182);
  for (let p of [v(1.69, 3.87), v(3.39, 4.523), v(4.12, 0.715)])
    cyl(D, iron, ...p.toArray(), 0.124, 0.633).rotation.x = pi / 2;
  box(D, m.stain, 3.984, 0.43, -0.35, 1.01, 0.285, 1.268);
  box(D, m.pitch, 4.331, 0.62, -0.35, 0.258, 0.754, 1.29).rotation.z = 0.22;
  for (let i = 0; i < 6; i++) box(D, iron, 3.4, 0.258, -0.89 + i * 0.213, 0.36, 0.158, 0.099);
}
function furnish() {
  const before = seed;
  seed = 9214;
  trim = details();
  city();
  fence();
  digger();
  yardSurface();
  seed = before;
}

const wheelShape = new THREE.TorusGeometry(0.164, 0.019, 7, 26);
function services(p, x, y) {
  const m = trim,
    t = stage[4],
    pump = t === 0 || t === 3,
    r = y % 8;
  if (x <= 2 || x >= 11 || y >= 8) return;
  const bus = pump ? m.red : m.teal;
  if (r === 5) {
    for (let dy of [-0.08, 0.129]) {
      cyl(p, dy < 0 ? bus : m.metal, 0, dy, 0.45, dy < 0 ? 0.069 : 0.049, B).rotation.z = pi / 2;
      cyl(p, m.foil, -0.224, dy, 0.45, dy < 0 ? 0.092 : 0.069, 0.046).rotation.z = pi / 2;
    }
    box(p, m.pitch, -0.224, 0, 0.353, 0.049, 0.46, 0.046);
  }
  if (pump && r === 2) {
    cyl(p, m.teal, 0, -0.116, 0.49, 0.108, B).rotation.z = pi / 2;
    cyl(p, m.metal, 0.259, -0.116, 0.49, 0.134, 0.059).rotation.z = pi / 2;
  }
  if (pump && [4, 6, 8].includes(x) && r < 5) {
    cyl(p, bus, 0, 0, 0.451, 0.082, H);
    cyl(p, m.foil, 0, -0.179, 0.451, 0.102, 0.056);
    box(p, m.pitch, 0, -0.179, 0.365, 0.122, 0.062, 0.105);
    if (r === 3) {
      cyl(p, m.metal, 0, 0, 0.53, 0.093, 0.239).rotation.x = pi / 2;
      model(p, wheelShape, m.red, 0, 0, 0.681);
      for (let n = 0; n < 3; n++)
        box(p, m.red, 0, 0, 0.676, 0.032, 0.311, 0.024).rotation.z = (n * pi) / 3;
      cyl(p, m.foil, 0, 0, 0.695, 0.036, 0.043).rotation.x = pi / 2;
    }
    if (r === 4) {
      cyl(p, m.pitch, 0, 0, 0.546, 0.118, 0.123).rotation.x = pi / 2;
      cyl(p, m.ivory, 0, 0, 0.615, 0.101, 0.027).rotation.x = pi / 2;
      box(p, m.red, 0.018, 0.02, 0.634, 0.014, 0.114, 0.008).rotation.z = -0.66;
    }
  }
  if (!pump && [3, 4, 5, 7].includes(x) && r < 5) {
    box(p, m.pitch, 0, 0, 0.415, 0.636, H, 0.231);
    box(p, x === 7 ? m.teal : m.foil, 0, 0, 0.552, 0.59, H, 0.054);
    if (r === 2) box(p, m.risk, 0, 0.059, 0.587, 0.377, 0.17, 0.028);
    if (r === 3) {
      box(p, m.pitch, 0, 0.024, 0.588, 0.438, 0.25, 0.023);
      for (let n = -1; n < 2; n++)
        cyl(p, n === 0 ? m.sand : m.red, n * 0.13, 0.039, 0.612, 0.035, 0.038).rotation.x = pi / 2;
    }
    if (r === 1 || r === 4)
      for (let k = -2; k <= 2; k++) box(p, m.metal, 0, 0.049 * k, 0.585, 0.393, 0.019, 0.016);
  }
  if (x === 9 && r === 4) box(p, m.signs[t], 0.03, 0.026, 0.356, 0.78, 0.316, 0.044);
}
function shiftConditions(i) {
  const [sunlight, power, fog, skyTint, angle, breath] = [
    [0xffe0b0, 3.09, 0xf6e5c9, 0xffffff, 0, 1.29],
    [0xfff0d7, 2.51, 0xdbe6ee, 0xeafaff, 1.7, 1.48],
    [0xfff7f0, 1.76, 0xc0cddb, 0xd1dde8, 3.6, 1.69],
    [0xffbe83, 3.26, 0xfbc9a0, 0xffd0ad, 2.53, 1.21],
    [0xffe6c6, 2.7, 0xd9e1eb, 0xe9f7ff, 5, 1.68],
  ][i];
  sun.color.setHex(sunlight);
  sun.intensity = power;
  scene.fog.color.setHex(fog);
  scene.background.setHex(fog);
  sky.material.color.setHex(skyTint);
  sky.rotation.y = angle;
  scene.children.find((o) => o.isHemisphereLight).intensity = breath;
}

const exhaust = [];
function addPlume(x, y, z) {
  for (let j = 0; j < 12; j++) {
    const m = new THREE.SpriteMaterial({
      map: dustMap,
      transparent: true,
      opacity: 0.38,
      color: 0xfff2d9,
      depthWrite: false,
    });
    const s = new THREE.Sprite(m);
    exhaust.push({ s, x, y, z, t: j / 12 });
    scene.add(s);
  }
}
function breeze(time) {
  for (const { s, x, y, z, t } of exhaust) {
    const f = (t + time * 0.067 + x * 0.037) % 1,
      spread = 2.1 + f * 7.7;
    s.position.set(
      x + f * f * 10 + Math.sin(11 * f + time * 0.42) * f,
      y + 0.3 + f * 8,
      z + f * 2.7,
    );
    s.scale.set(spread, spread * 1.14, 1);
    s.material.rotation = 3 * t + f * 3;
    s.material.opacity = 0.6 * (1 - f) * sat(19 * f);
  }
}
