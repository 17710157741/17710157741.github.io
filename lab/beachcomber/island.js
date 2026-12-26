"use strict";
function landscape(world) {
  const T = THREE,
    { ground, shore, scene, shade, uniforms } = world,
    V = (x, y, z) => new T.Vector3(x, y, z),
    rnd = prng(8254),
    rand = (l, h) => mix(l, h, rnd());
  const solids = [],
    moving = [],
    up = V(0, 1, 0);
  const batchMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  batchMat.onBeforeCompile = (shader) => {
    shader.uniforms.grit = uniforms.field;
    shader.vertexShader =
      "varying vec3 surface;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n surface=position;",
      );
    shader.fragmentShader =
      "varying vec3 surface; uniform sampler2D grit;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 s=surface.xz+surface.y*vec2(.48,1.35);
 vec3 noise=texture2D(grit,s*.26).rgb;
 float zone=texture2D(grit,s*.087).r;
 float light=texture2D(grit,s*1.6).r;
 float speck=texture2D(grit,s*.52).b;
 float m=clamp(.65*(noise.r-.5)+.78*(zone-.5)+.66*(light-.5)+.34*(speck-.5),-.7,.68);
 diffuseColor.rgb*=1.+m;
 `,
      );
  };
  // Batch the procedural vegetation, sunshades and stone into static geometry.
  let pos = [],
    colors = [];
  function C(s) {
    return new T.Color(s);
  }
  function tri(a, b, c, col, tint = 1) {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const { r, g, b: bl } = col;
    colors.push(r, g, bl, r * tint, g * tint, bl * tint, r * tint, g * tint, bl * tint);
  }
  function quad(a, b, c, d, col, shade = 1) {
    tri(a, b, c, col, shade);
    tri(a, c, d, col, shade);
  }
  function flush() {
    if (!pos.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    let obj = new T.Mesh(geo, batchMat);
    scene.add(obj);
    pos = [];
    colors = [];
  }
  function pole(a, b, r, s, col, n = 8) {
    const axis = b.clone().sub(a).normalize(),
      u = axis
        .clone()
        .cross(Math.abs(axis.y) > 0.96 ? V(0, 0, 1) : up)
        .normalize(),
      v = axis.clone().cross(u);
    const p = (q) => u.clone().multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q));
    for (let i = 0; i < n; i++) {
      let l = p((i * tau) / n),
        m = p(((i + 1) * tau) / n);
      quad(
        a.clone().addScaledVector(l, r),
        a.clone().addScaledVector(m, r),
        b.clone().addScaledVector(m, s),
        b.clone().addScaledVector(l, s),
        col,
        0.89,
      );
    }
  }
  function contact(x, z, w, h, amount = 1) {
    shade.save();
    shade.translate(x, z);
    shade.scale(w, h);
    let a = shade.createRadialGradient(0, 0, 0, 0, 0, 1);
    a.addColorStop(0, "rgba(0,0,0," + amount + ")");
    a.addColorStop(0.58, "rgba(0,0,0," + amount * 0.7 + ")");
    a.addColorStop(1, "#0000");
    shade.fillStyle = a;
    shade.fillRect(-1, -1, 2, 2);
    shade.restore();
  }
  const project = (p, h) => [p.x - (p.y - h) * 0.66, p.z + (p.y - h) * 0.82];
  function cast(a, b, c, d, h, t = 0.66) {
    shade.fillStyle = "rgba(0,0,0," + t + ")";
    shade.beginPath();
    for (let p of [a, b, c, d]) shade.lineTo(...project(p, h));
    shade.fill();
  }
  function shadowLine(a, b, w, h) {
    shade.lineWidth = w;
    shade.strokeStyle = "#000a";
    shade.beginPath();
    shade.moveTo(...project(a, h));
    shade.lineTo(...project(b, h));
    shade.stroke();
  }
  function block(x, z, r) {
    solids.push({ x, z, r });
  }
  const stone = [0, 1, 2].map((n) => new T.DodecahedronGeometry(1, n).attributes.position);
  function rock(x, z, r, high, deep = false) {
    const rockGeo = stone[r < 0.49 || z > shore(x) + 9 ? 0 : r < 1.6 ? 1 : 2];
    let floor = deep ? -0.38 : ground(x, z) - r * 0.14;
    let v = [],
      angle = rand(0, tau),
      fac = rand(3, 8);
    let col = C(["#8b7967", "#756859", "#8a8171", "#b09b7d", "#6d6960"][Math.floor(rnd() * 5)]);
    for (let j = 0; j < rockGeo.count; j++) {
      let p = V(rockGeo.getX(j), rockGeo.getY(j), rockGeo.getZ(j));
      let a =
        1 +
        0.1 * Math.sin(p.x * fac + angle) * Math.cos(p.z * 6) +
        0.06 * Math.sin(7 * p.y + angle);
      p.applyAxisAngle(up, angle);
      p.x = x + (p.x * a + 0.19 * p.y) * r;
      p.z = z + p.z * a * r * 0.86;
      p.y = floor + (p.y * a * 0.94 + 0.02) * high;
      v.push(p);
      if (j % 3 === 2) {
        let h = (v[j].y + v[j - 1].y + v[j - 2].y) / 3;
        tri(
          v[j - 2],
          v[j - 1],
          v[j],
          col.clone().multiplyScalar(rand(0.78, 1.14) * (h < 0.28 ? 0.54 : 0.98)),
        );
      }
    }
    if (!deep && r > 0.3) {
      block(x, z, 0.91 * r);
      contact(x, z, r * 1.6, r * 1.48);
      contact(x - 0.27 * high, z + 0.34 * high, r * 1.23, r * 1.1);
    }
  }
  function palm(x, z, h, bend, seed) {
    let base = ground(x, z),
      start = V(x, base - 0.17, z),
      last = start;
    const point = (t) =>
      V(x + Math.sin(t * 2.7) * 0.29 + t * t * bend * 0.45, base + t * h, z - t * bend);
    const sections = Math.round(4.7 * h);
    for (let i = 0; i < sections; i++) {
      let a = i / sections,
        b = (i + 1) / sections;
      let next = point(b),
        r = (0.178 + 0.095 * Math.exp(-a * 16) - 0.064 * a) * (h / 6) ** 0.5;
      pole(
        last,
        next,
        r * 1.08,
        r,
        C(i >= sections - 3 ? "#798039" : "#98795a").multiplyScalar(rand(0.64, 1.21)),
        8,
      );
      shadowLine(last, next, r * 2, base);
      last = next;
    }
    contact(x, z, 0.69, 0.69);
    block(x, z, 0.32);
    const trunk = point(1.33 / h);
    block(trunk.x, trunk.z, 0.215);
    let origin = last;
    for (let k = 0; k < 15; k++) {
      let a = seed + k * 2.4,
        dir = V(Math.cos(a), 0, Math.sin(a)),
        side = V(-dir.z, 0, dir.x),
        len = rand(2, 3.8) * Math.sqrt(h / 6),
        rise = 1.42 - 0.104 * k,
        drop = 0.81 + 0.027 * k;
      let center = (t) =>
        origin
          .clone()
          .addScaledVector(dir, len * t)
          .addScaledVector(up, len * (rise * t - drop * t * t));
      const color = C(
        ["#97af2f", "#95ac3c", "#739334", "#66882a", "#76912b", "#586f22"][Math.floor(k / 3)],
      ).multiplyScalar(rand(0.61, 1.16));
      let m = 23;
      for (let j = 0; j < m; j++) {
        const t = j / m,
          l = center(t),
          n = center((j + 1) / m),
          w = 0.028 * (1 - t) + 0.008;
        quad(
          l.clone().addScaledVector(side, -w),
          l.clone().addScaledVector(side, w),
          n.clone().addScaledVector(side, w),
          n.clone().addScaledVector(side, -w),
          color,
        );
        const span = len * (0.052 + 0.147 * Math.sin(t * Math.PI) ** 0.58) * (1 - t * 0.37);
        for (let sign of [-1, 1]) {
          if (rnd() < 0.062) continue;
          const root = center((j + rand(0.73, 1.1)) / m);
          const tip = l
            .clone()
            .addScaledVector(side, sign * span * rand(0.79, 1.18))
            .addScaledVector(dir, len * (0.11 + 0.074 * t))
            .addScaledVector(up, -span * rand(0.43, 1.13));
          const mid = l
            .clone()
            .lerp(tip, 0.57)
            .addScaledVector(up, span * 0.22);
          const edge = mid.clone().addScaledVector(dir, len * 0.024);
          const shadeColor = color.clone().multiplyScalar(rand(0.69, 1.17));
          quad(l, root, edge, mid, shadeColor, 1.12);
          tri(mid, edge, tip, shadeColor, 0.72);
          cast(l, root, edge, tip, base, 0.43);
        }
      }
    }
    for (let i = 0; i < 6; i++)
      pole(
        origin.clone().add(V(rand(-0.24, 0.24), -0.27, rand(-0.24, 0.24))),
        origin,
        0.109,
        0.081,
        C("#80632a"),
        6,
      );
  }
  function plant(x, z, size, n) {
    let o = V(x, ground(x, z) - 0.06, z);
    contact(x, z, 0.9 * size, 0.9 * size, 0.67);
    for (let i = 0; i < n; i++) {
      let a = i * 2.4 + x,
        b = rand(0.45, 1.24) * size,
        h = rand(0.47, 1.45) * size;
      let dir = V(Math.cos(a), 0, Math.sin(a)),
        side = V(-dir.z, 0, dir.x);
      let m = o
        .clone()
        .addScaledVector(dir, 0.44 * b)
        .addScaledVector(up, h * 0.69);
      let end = o
        .clone()
        .addScaledVector(dir, b)
        .addScaledVector(up, h * rand(0.39, 1));
      let col = C(rnd() > 0.5 ? "#88a538" : "#4e852f").multiplyScalar(rand(0.46, 1.37));
      for (let k of [-1, 1]) {
        let v = m
          .clone()
          .addScaledVector(side, k * b * 0.117)
          .addScaledVector(up, -0.07 * b);
        tri(o, m, v, col, 0.81);
        tri(v, m, end, col, 1.12);
      }
    }
  }
  function parasol(x, z, r, color) {
    const y = ground(x, z);
    block(x, z, 0.21);
    pole(V(x, y - 0.05, z), V(x, y + 2.55, z), 0.052, 0.04, C("#b68b53"));
    const top = V(x, y + 2.56, z);
    const brim = (a) => V(x + Math.sin(a) * r, y + 1.98, z + Math.cos(a) * r);
    for (let j = 0; j < 16; j++) {
      const a = brim((j * tau) / 16),
        b = brim(((j + 1) * tau) / 16);
      const col = C(j % 2 ? color : "#fff4d8");
      tri(top, a, b, col);
      quad(
        a,
        b,
        b.clone().addScaledVector(up, -0.13),
        a.clone().addScaledVector(up, -0.13),
        col,
        0.8,
      );
      cast(top, a, b, top, y, 0.88);
      pole(
        top.clone().addScaledVector(up, -0.045),
        a.clone().addScaledVector(up, -0.035),
        0.012,
        0.011,
        C("#c6b58c"),
        4,
      );
    }
    for (let side of [-1, 1]) {
      const X = x + side * 0.77,
        Z = z - 0.67,
        Y = ground(X, Z),
        pt = (i, h, b) => V(X + i, Y + h, Z + b);
      contact(X, Z, 0.61, 1.34, 0.83);
      block(X, Z, 0.41);
      block(X, Z - 0.64, 0.36);
      block(X, Z + 0.64, 0.36);
      for (let i of [-0.35, 0.35]) {
        pole(pt(i, 0.33, -0.94), pt(i, 0.33, 0.36), 0.035, 0.035, C("#a17a4c"));
        pole(pt(i, 0.33, 0.36), pt(i, 0.97, 0.94), 0.034, 0.034, C("#a17a4c"));
        for (let j of [-0.63, 0.24])
          pole(pt(i, -0.08, j), pt(i, 0.33, j), 0.041, 0.041, C("#bf9968"));
      }
      for (let n = 0; n < 10; n++) {
        const l = -0.35 + 0.07 * n,
          q = l + 0.07,
          col = C(n % 2 ? color : "#ffffe5");
        quad(pt(l, 0.33, -0.94), pt(l, 0.33, 0.36), pt(q, 0.33, 0.36), pt(q, 0.33, -0.94), col);
        quad(pt(l, 0.33, 0.36), pt(l, 0.97, 0.94), pt(q, 0.97, 0.94), pt(q, 0.33, 0.36), col);
      }
    }
  }
  for (let [x, z, r, c] of [
    [11, 5.3, 1.87, "#e06534"],
    [-8.8, 7.2, 1.73, "#249997"],
    [-20, 4.4, 1.79, "#ee8749"],
    [23, 0.8, 1.65, "#37aeb4"],
  ])
    parasol(x, z, r, c);
  for (let [x, z, h, b] of [
    [6.6, 6.35, 6.45, 3.6],
    [7.9, 6.95, 5.6, 1.18],
    [-5, 9, 7.1, 3.1],
    [-13, 4.61, 6.6, 3],
    [16.4, 3.53, 7.45, 3.5],
    [19.1, 2.1, 5.1, 1.71],
  ]) {
    palm(x, z, h, b, rand(0, 4));
    for (let i = 0; i < 6; i++)
      plant(x + rand(-0.67, 0.67), z + rand(0.1, 1.2), rand(0.29, 0.64), 18);
  }
  flush();
  for (let i = -9; i <= 9; i++) {
    let x = i * 3.65 + rand(-1, 1);
    palm(x, shore(x) + rand(10.2, 15), rand(4.5, 8.3), rand(0.35, 2.7), rand(0, 7));
    if (i % 4 === 0) flush();
  }
  for (let i = 0; i < 490; i++) {
    let x = rand(-39, 39),
      d = rand(11, 24);
    plant(x, shore(x) + d, rand(0.6, 1.8) * (d > 14 ? 1.6 : 1), 18);
    if (!(i % 100)) flush();
  }
  for (let [x, r] of [
    [-25, 4.3],
    [-15, 1.8],
    [-6.3, 1.3],
    [13.2, 1.05],
    [21, 2.2],
    [27, 4.2],
  ]) {
    const z = shore(x) - 0.54;
    flush();
    rock(x, z, r, r * rand(0.78, 1.31));
    for (let i = 0; i < 20; i++) {
      let a = rand(0, tau),
        d = rand(0.85, 2.07) * r,
        w = r * rand(0.07, 0.53);
      rock(x + Math.cos(a) * d, z + Math.sin(a) * d, w, w * rand(0.65, 1.34));
    }
  }
  for (let i = 0; i < 330; i++) {
    let x = rand(-33, 33),
      z = shore(x) + rand(10.8, 19.5),
      r = rand(0.16, 1.24);
    rock(x, z, r, r * rand(0.6, 1.55));
  }
  flush();
  for (let i = 0; i < 1850; i++) {
    let x = rand(-31, 31),
      d = rand(-1.5, 9),
      z = shore(x) + d;
    let r = rand(0.009, 0.048) * (d < 4 ? 0.82 : 1.25);
    let o = V(x, ground(x, z), z),
      col = C(["#956b52", "#af9d82", "#f5e3b8", "#f4e3c9"][i % 4]);
    let tip = o.clone().addScaledVector(up, r * 0.5);
    for (let j = 0; j < 5; j++) {
      const v = (j) =>
        V(x + Math.cos((j * tau) / 5) * r, o.y - 0.009, z + Math.sin((j * tau) / 5) * r * 0.69);
      tri(v(j + 1), v(j), tip, col, 0.8);
    }
    contact(x, z, r * 1.32, r, 0.7);
  }
  flush();
  // Distant headlands have their own elevation and parallax.
  for (let [x, z, r, h] of [
    [-68, -45, 29, 14],
    [-32, -86, 24, 7],
    [93, -38, 26, 13],
    [56, -60, 14, 6],
    [9, 78, 43, 21],
    [-65, 32, 28, 20],
  ]) {
    let p = (i, j) => {
      let a = (i * tau) / 64,
        u = j / 15,
        t = r * (1 - u) * (0.99 + 0.12 * Math.sin(a * 7));
      return V(
        x + t * Math.cos(a),
        -1 +
          h *
            (1 - (1 - u) ** 1.43) *
            (0.8 +
              0.24 * Math.sin(a * 4 + u * 6) * (1 - u) +
              0.098 * Math.cos(a * 11 + u * 9) * (1 - u) +
              0.06 * Math.sin(16 * a) * Math.cos(30 * u) * (1 - u)),
        z + t * Math.sin(a),
      );
    };
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 15; j++) {
        let col = C(j === 0 ? "#aa9972" : j < 3 ? "#63724d" : "#3b6b46").multiplyScalar(
          rand(0.72, 1.21),
        );
        quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col);
      }
  }
  flush();
  const boat = new T.Group();
  scene.add(boat);
  function addBoat(geo, color, x, y, z) {
    let part = new T.Mesh(geo, new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    part.position.set(x, y, z);
    boat.add(part);
    return part;
  }
  let hull = addBoat(new T.CylinderGeometry(1, 0.67, 0.68, 24), "#f8f2d5", 0, 0.23, 0);
  hull.scale.set(3.35, 1, 1.18);
  addBoat(new T.CylinderGeometry(0.047, 0.06, 7, 8), "#675441", 0, 3.93, 0);
  for (let i of [-1, 1]) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [i * 0.12, 1, 0, i * (i < 0 ? 2.54 : 2.08), 1, 0, i * 0.12, i < 0 ? 7.34 : 6.37, 0],
        3,
      ),
    );
    geo.computeVertexNormals();
    addBoat(geo, i < 0 ? "#fffae9" : "#fff2cb", 0, 0, 0);
  }
  boat.rotation.y = -0.49;
  moving.push((t) => {
    boat.position.set(16 + Math.sin(t * 0.023) * 4, 0.16 * Math.sin(0.82 * t), -43);
    boat.rotation.z = 0.042 * Math.sin(t * 0.89);
  });
  uniforms.shadeMap.value.needsUpdate = true;
  return { solids, update: (t) => moving.forEach((f) => f(t)) };
}
