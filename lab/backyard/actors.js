"use strict";
// Bake rigid parts once per archetype, preserving separate joints for posing.
const skins = new Map(),
  paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
    ...surfaces.hide,
    bumpScale: 0.006,
  }),
  barkArmor = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.89,
    ...surfaces.rind,
    bumpScale: 0.018,
  }),
  flowerSkin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.66,
    ...surfaces.veins,
    bumpScale: 0.0026,
  });
function part(key, parent, make) {
  if (!skins.has(key)) {
    let p = group(null),
      pos = [],
      nor = [],
      col = [],
      uv = [],
      v = V(),
      m = new T.Matrix3();
    make(p);
    p.updateMatrixWorld(true);
    p.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry,
        a = g.attributes;
      m.getNormalMatrix(o.matrixWorld);
      const c = o.material.color;
      for (let i = 0; i < (g.index ? g.index.count : a.position.count); i++) {
        let j = g.index ? g.index.getX(i) : i;
        v.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld).toArray(pos, pos.length);
        v.fromBufferAttribute(a.normal, j).applyNormalMatrix(m).toArray(nor, nor.length);
        const ix = pos.length - 3,
          px = pos[ix],
          py = pos[ix + 1],
          pz = pos[ix + 2];
        const factor =
          0.8 +
          0.24 * noise2(Math.abs(px + 3) * 18, Math.abs(py + 3) * 28) +
          0.16 * Math.max(0, nor[nor.length - 2]);
        col.push(c.r * factor, c.g * factor, c.b * factor);
        if (g === leafGeo) uv.push(a.uv.getX(j), a.uv.getY(j));
        else if (key.startsWith("plant")) uv.push(0.22 + px * 0.43, 0.24 + py * 0.26);
        else uv.push(px * 1.6 + pz * 0.88, py * 1.56 + pz * 0.32);
      }
    });
    const geo = new T.BufferGeometry();
    for (let [name, array] of [
      ["position", pos],
      ["normal", nor],
      ["color", col],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(array, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    skins.set(key, geo);
  }
  return mesh(
    parent,
    skins.get(key),
    key.startsWith("plant") ? flowerSkin : key === "gardener" || key === "dirt" ? paint : barkArmor,
  );
}
const blossom = [0x6799ff, 0x4effef, 0x92be28, 0xff682a];
function flora(id, parent) {
  const root = group(parent),
    body = group(root);
  shadow(root, 0, 0, 1.8, 1.34);
  part("dirt", root, (p) => {
    mesh(p, rock, 0x6a4628, 0, 0.056, 0, 0.59, 0.147, 0.487);
    for (let i = 0; i < 11; i++) {
      let a = (tau * i) / 11;
      mesh(p, low, 0x9a7744, 0.475 * Math.sin(a), 0.067, 0.4 * Math.cos(a), 0.127, 0.074, 0.1);
    }
  });
  part("plant" + id, body, (p) => {
    for (let i = 0; i < 13; i++)
      leaf(
        p,
        pick([0x4c8f2f, 0x226a3a, 0x7ba929, 0x457c2d]),
        0,
        0.1,
        0,
        i * 2.39,
        1.36 - i * 0.045,
        0.52 + 0.21 * rand(),
        0.156,
      );
    const green = 0x488631;
    if (id === 0 || id === 3) {
      const high = id === 0 ? 0.89 : 1.04;
      bar(p, green, V(0, 0.1, 0), V(0, high, 0), 0.071);
      for (let i = 0; i < 7; i++)
        leaf(p, i % 2 ? 0x67a43b : 0x276940, 0, 0.18 + i * 0.06, 0, i * 2.39, 0.94, 0.46, 0.107);
      const top = group(p, 0, high, 0);
      if (id === 0) {
        egg(top, 0x284296, 0, 0, 0, 0.274, 0.261, 0.266);
        for (let i = 0; i < 24; i++) {
          let a = i * 2.39,
            h = 0.13 + i * 0.027;
          leaf(
            top,
            pick([0x85e2ff, 0x5479e5, 0x8263dc, 0x4da7fe]),
            0,
            -0.183,
            0,
            a,
            1.31 - i * 0.046,
            0.45 + h * 0.24,
            0.09,
          );
        }
        for (let i = 0; i < 11; i++)
          mesh(
            top,
            point,
            0xc0f4ff,
            Math.sin(i * 2.4) * 0.111,
            0.324,
            Math.cos(i * 2.4) * 0.107,
            0.046,
            0.314,
            0.048,
          );
      } else {
        egg(top, 0xc3350e, 0, 0.035, 0, 0.319, 0.353, 0.318);
        for (let i = 0; i < 19; i++)
          leaf(
            top,
            pick([0xf13d12, 0xff8421, 0xf6b117]),
            0,
            -0.216,
            0,
            i * 2.39,
            1.22 - i * 0.046,
            0.674,
            0.151,
          );
        for (let i = 0; i < 10; i++)
          egg(top, 0xffca36, Math.sin(i * 2.4) * 0.183, 0.264, Math.cos(i * 2.4) * 0.178, 0.102);
      }
    }
    if (id === 1) {
      for (let i = 0; i < 4; i++) {
        let a = i * 1.94,
          v = V(Math.sin(a) * 0.273, 0.713 + i * 0.125, Math.cos(a) * 0.259);
        bar(p, green, V(0, 0.072, 0), v, 0.028);
        egg(p, 0x4ce4dc, ...v.toArray(), 0.133, 0.182, 0.128);
        for (let j = 0; j < 6; j++)
          leaf(p, 0xdfffff, v.x, v.y + 0.105, v.z, (j * tau) / 6, 2.597, 0.311, 0.097);
      }
    }
    if (id === 2) {
      for (let i = 0; i < 25; i++) {
        const a = i * 2.4,
          b = i / 25,
          r = 0.56 - b * 0.42;
        const c = pick([0x6d8b27, 0x3e7732, 0xa5bc3e, 0x618b28]);
        let k = egg(p, c, r * Math.sin(a), 0.36 + b * 0.578, r * Math.cos(a), 0.17, 0.395, 0.224);
        k.rotation.set(0.41, a, 0, "YXZ");
        bar(
          p,
          0xf2da90,
          V(r * Math.sin(a), 0.53 + b * 0.578, r * Math.cos(a)),
          V((r + 0.169) * Math.sin(a), 0.851 + b * 0.578, (r + 0.169) * Math.cos(a)),
          0.067,
          point,
        );
      }
    }
  });
  return { root, body };
}
const amber = unlit(0xffcc4a),
  fire = unlit(0xff5816),
  coal = 0x221a1e;
function monster(type) {
  const root = group(scene),
    body = group(root),
    giant = type === "giant",
    guard = type === "guard";
  const skin = giant ? 0x846048 : type === "rush" ? 0x9d8c65 : 0x78836c;
  const coat = giant ? 0x473b30 : guard ? 0x433e49 : type === "rush" ? 0x8e482c : 0x3c5960;
  const limbs = [];
  shadow(root, 0, 0, 1.85, 1.21);
  part(type + "trunk", body, (p) => {
    egg(p, coat, 0, 1.177, 0, 0.341, 0.49, 0.259);
    egg(p, 0x42322b, 0, 0.857, 0, 0.291, 0.176, 0.231);
    egg(p, skin, 0, 1.646, 0.175, 0.273, 0.303, 0.263);
    // 分裂的树皮面甲、颧骨与枯枝状下颌
    mesh(p, rock, 0x443329, 0, 1.52, 0.316, 0.171, 0.143, 0.128);
    for (let s of [-1, 1]) {
      egg(p, coal, s * 0.105, 1.71, 0.398, 0.111, 0.063, 0.056).rotation.z = s * 0.32;
      mesh(p, rock, skin, s * 0.162, 1.613, 0.352, 0.098, 0.123, 0.082).rotation.z = -s * 0.48;
      bar(p, 0x60422d, V(0.006 * s, 1.732, 0.455), V(s * 0.236, 1.838, 0.318), 0.044);
      for (let j = 0; j < 5; j++) {
        const x = s * (0.018 + j * 0.037),
          y = 1.681 - j * 0.018;
        const tint = [0xa17849, 0x805733, 0x583f30, 0x705238, 0x93724f][j];
        const z = 0.441 - j * 0.009;
        bar(
          p,
          tint,
          V(x, y, z),
          V(x * 0.73, 1.44 + 0.025 * j + 0.031 * Math.sin(j * 12.33 + s), z + 0.025),
          0.029,
          point,
        );
        mesh(
          p,
          rock,
          tint,
          x * 1.16,
          1.825 + 0.035 * Math.cos(j),
          0.346 - j * 0.018,
          0.047,
          0.155,
          0.066,
        ).rotation.z = -s * 0.17;
      }
      for (let j = 0; j < 4; j++) {
        const x = s * (0.216 + j * 0.019);
        bar(
          p,
          0x5f482d,
          V(s * 0.18, 1.62, 0.21 - j * 0.046),
          V(x + 0.12 * s, 1.806 + 0.044 * j, 0.16 - j * 0.065),
          0.046,
          point,
        );
      }
      box(p, coat, s * 0.154, 1.08, 0.242, 0.11, 0.364, 0.051).rotation.z = s * 0.2;
      for (let j = 0; j < 4; j++)
        mesh(p, low, 0x3e3125, s * 0.06 * j, 1.877, 0.022, 0.126, 0.112, 0.171);
    }
    if (!giant) {
      for (let i = 0; i < 7; i++)
        leaf(p, 0x968340, 0, 1.886, 0.012, i * 2.39, 0.39 + 0.1 * i, 0.251, 0.064);
      for (let j = 0; j < 9; j++) {
        let a = j * 2.39,
          y = 1.27 + 0.11 * Math.cos(a);
        bar(
          p,
          0x685540,
          V(0.29 * Math.sin(a), y + 0.136, 0.205 * Math.cos(a)),
          V(0.31 * Math.sin(a + 0.35), y - 0.251, 0.26 * Math.cos(a + 0.35)),
          0.069,
          point,
        );
      }
      for (let side of [-1, 1])
        bar(p, 0x906645, V(0.18 * side, 1.84, 0.103), V(0.31 * side, 2.13, 0.052), 0.048, point);
    }
    if (guard || giant) {
      for (let s of [-1, 1]) {
        mesh(p, rock, 0x665144, s * 0.37, 1.404, -0.009, 0.279, 0.227, 0.28);
        for (let j = 0; j < 3; j++)
          bar(
            p,
            0xb9975c,
            V(s * (0.29 + j * 0.091), 1.496, 0),
            V(s * (0.35 + j * 0.16), 1.84 - j * 0.057, 0.007),
            0.071,
            point,
          );
      }
    }
    if (giant) {
      for (let s of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          mesh(
            p,
            rock,
            j % 2 ? 0x7b5131 : 0x51331f,
            s * (0.197 + j * 0.041),
            1.192 + j * 0.092,
            0.15,
            0.126,
            0.23,
            0.147,
          ).rotation.z = -s * 0.32;
        bar(p, 0x4a2d1b, V(s * 0.186, 1.83, 0.113), V(s * 0.462, 2.15, 0.048), 0.083);
        bar(p, 0x54311f, V(s * 0.44, 2.136, 0.048), V(s * 0.34, 2.484, 0.031), 0.067, point);
        bar(p, 0x855937, V(s * 0.362, 2.047, 0.048), V(s * 0.72, 2.36, 0.006), 0.058, point);
        bar(p, 0x6c4521, V(s * 0.262, 1.943, 0.077), V(s * 0.16, 2.204, 0.126), 0.046, point);
        for (let j = 0; j < 16; j++)
          mesh(
            p,
            low,
            pick(pal),
            s * (0.22 + 0.32 * rand()),
            1.593 + rand() * 0.082,
            rand() * 0.262 - 0.13,
            0.089,
            0.074,
            0.086,
          );
      }
      for (let j = 0; j < 30; j++) {
        let a = j * 2.39,
          y = 1.032 + (0.41 * (j % 5)) / 5;
        const s = j % 2 ? 1 : -1;
        const x = s * (0.12 + rand() * 0.126);
        mesh(
          p,
          rock,
          pick([0x784c2a, 0x483121, 0x935e2e]),
          x,
          y,
          0.213 + Math.sin(a) * 0.027,
          0.049,
          0.138,
          0.055,
        ).rotation.z = s * 0.48;
      }
      for (let s of [-1, 1]) {
        bar(p, 0x362119, V(0.015 * s, 1.743, 0.455), V(s * 0.299, 1.881, 0.288), 0.047);
        for (let j = 0; j < 7; j++) {
          let a = rand() * 0.29;
          leaf(
            p,
            pick([0x576727, 0x738126, 0x324828]),
            s * (0.203 + a),
            1.566,
            0.18,
            j * 1.63,
            0.69,
            0.228,
            0.057,
          );
        }
        for (let j = 0; j < 3; j++)
          bar(
            p,
            0xc1894b,
            V(s * (0.29 + j * 0.091), 2.073 + j * 0.078, 0.095),
            V(s * (0.276 + j * 0.075), 2.31 + j * 0.07, 0.078),
            0.031,
            point,
          );
      }
      for (let j = 0; j < 9; j++)
        mesh(
          p,
          point,
          0x543522,
          0.146 * Math.sin(j),
          1.504,
          0.342 + 0.024 * Math.cos(j),
          0.055,
          0.282,
          0.061,
        ).rotation.z = pi + 0.19 * Math.sin(j);
    }
  });
  for (let s of [-1, 1]) {
    egg(body, amber, s * 0.107, 1.705, 0.454, 0.061, 0.018, 0.019).rotation.z = s * 0.34;
    glow(body, 0xff9634, s * 0.107, 1.705, 0.475, 0.19);
    let leg = group(root, s * 0.167, 0.81, 0),
      arm = group(body, s * 0.374, 1.365, 0);
    part(type + "leg", leg, (p) => {
      bar(p, 0x393136, V(0, 0, 0), V(0, -0.421, 0.055), 0.145);
      bar(p, skin, V(0, -0.391, 0.06), V(0, -0.73, 0.014), 0.113);
      egg(p, 0x39251a, 0, -0.707, 0.082, 0.14, 0.12, 0.207);
      if (giant || guard) {
        for (let j = 0; j < 7; j++)
          mesh(
            p,
            rock,
            j % 2 ? 0x67452b : 0x452a17,
            Math.sin(j) * 0.103,
            -0.42 + 0.052 * Math.sin(5 * j),
            0.048 + 0.117 * Math.cos(j),
            0.068,
            0.235,
            0.09,
          ).rotation.z = -0.143 * Math.sin(j);
        for (let j = -1; j < 2; j++)
          mesh(p, rock, 0x775031, 0.087 * j, -0.723, 0.21, 0.062, 0.073, 0.127);
      }
    });
    part(type + "arm", arm, (p) => {
      const r = giant ? 0.201 : 0.111;
      bar(p, coat, V(), V(0, -0.364, 0.05), r);
      bar(p, skin, V(0, -0.326, 0.051), V(0, -0.661, 0.217), r * 1.1);
      egg(p, skin, 0, -0.656, 0.239, r * 1.18, r * 1.26, r * 1.27);
      for (let j = -1; j < 3; j++)
        bar(p, skin, V(0.05 * j, -0.706, 0.264), V(0.05 * j, -0.809, 0.346), 0.033);
      if (giant)
        for (let i = 0; i < 5; i++)
          mesh(
            p,
            rock,
            0x573822,
            Math.sin(i) * 0.152,
            -0.516,
            Math.cos(i) * 0.14 + 0.15,
            0.129,
            0.19,
            0.121,
          );
    });
    limbs.push({ arm, leg, s });
  }
  if (giant) {
    egg(body, fire, 0, 1.227, 0.296, 0.127, 0.148, 0.055);
    mesh(body, rock, amber, 0, 1.235, 0.342, 0.092, 0.102, 0.049);
    glow(body, 0xff761c, 0, 1.245, 0.424, 0.86);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4,
        s = Math.sin(a),
        c = Math.cos(a);
      bar(
        body,
        fire,
        V(s * 0.103, 1.233 + c * 0.108, 0.331),
        V(s * 0.169, 1.233 + c * 0.198, 0.287),
        0.008,
        point,
      );
    }
  }
  return { root, body, limbs };
}
function pose(m, t, lift = 0) {
  const giant = m.type === "giant",
    a = Math.sin(t),
    move = m.chewing ? 0 : 1;
  m.body.position.y = 0.045 * Math.abs(a) * move;
  m.body.rotation.set(0.095 + 0.052 * Math.sin(2 * t) + m.recoil * 0.19, 0, 0.061 * a);
  for (let { s, leg, arm } of m.limbs) {
    leg.rotation.x = s * a * 0.45 * move;
    leg.position.y = 0.81 + 0.088 * Math.max(0, s * a) * move;
    arm.rotation.z = s * (0.138 + lift * 0.43);
    arm.rotation.x = (giant ? 0.39 : 1.09) - s * a * 0.42 * move + lift * (giant ? 1.98 : 1.29);
  }
}
const hero = group(scene),
  torso = group(hero, 0, 1.018, 0),
  rightArm = group(torso, 0.327, 0.48, 0);
const jacket = 0x25685c,
  hair = 0x402619,
  skinTone = 0xbe7c4c,
  hatColor = 0xd7a24a;
part("gardener", torso, (p) => {
  egg(p, jacket, 0, 0.232, 0, 0.369, 0.434, 0.247);
  egg(p, skinTone, 0, 0.87, -0.044, 0.264, 0.316, 0.242);
  egg(p, hair, 0, 0.941, 0.039, 0.281, 0.284, 0.239);
  for (let i = 0; i < 11; i++)
    egg(
      p,
      hair,
      Math.sin(i * 2.4) * 0.221,
      0.812,
      Math.cos(i * 2.4) * 0.172 + 0.05,
      0.088,
      0.149,
      0.106,
    );
  for (let s of [-1, 1]) {
    bar(p, 0x713b24, V(s * 0.197, 0.57, -0.112), V(s * 0.21, 0.184, 0.198), 0.051);
    bar(p, 0x254058, V(0.158 * s, 0, 0), V(0.203 * s, -0.834, 0.051), 0.158);
    egg(p, 0x553320, 0.205 * s, -0.888, -0.046, 0.164, 0.149, 0.239);
  }
  egg(p, 0xc24c20, 0, 0.591, 0.001, 0.319, 0.093, 0.239);
  box(p, 0xaf451d, 0.17, 0.418, 0.235, 0.12, 0.368, 0.06).rotation.z = 0.28;
  box(p, 0x754622, 0, 0.137, 0.274, 0.493, 0.517, 0.184);
  box(p, 0xa76533, 0, 0.21, 0.368, 0.499, 0.26, 0.092);
  box(p, 0xe89c38, 0, 0.137, 0.433, 0.076, 0.073, 0.035);
  const hat = group(p, 0, 1.09, -0.022);
  hat.rotation.z = -0.064;
  mesh(hat, stem, hatColor, 0, 0.106, 0, 0.328, 0.26, 0.326);
  mesh(hat, rod, 0x964825, 0, 0.048, 0, 0.335, 0.072, 0.336);
  egg(hat, hatColor, 0, 0, 0, 0.506, 0.052, 0.509);
  for (let j = 0; j < 4; j++)
    mesh(
      hat,
      new T.TorusGeometry(0.35 + j * 0.041, 0.007, 4, 36),
      0xb17833,
      0,
      0.03,
      0,
    ).rotation.x = pi / 2;
  leaf(hat, 0x6b9828, 0.278, 0.037, 0.13, 1.01, 0.57, 0.317, 0.071);
  bar(p, jacket, V(-0.318, 0.463, 0), V(-0.423, 0.04, -0.085), 0.132);
  bar(p, skinTone, V(-0.417, 0.05, -0.085), V(-0.33, 0.16, -0.374), 0.091);
});
bar(rightArm, jacket, V(0, 0, 0), V(0.11, -0.341, 0), 0.119);
bar(rightArm, skinTone, V(0.11, -0.332, 0), V(0.09, -0.539, -0.234), 0.092);
egg(rightArm, 0x83522c, 0.09, -0.545, -0.245, 0.094);
shadow(hero, 0, 0, 1.5, 1.2).position.y = 0.354;
