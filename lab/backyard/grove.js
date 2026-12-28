"use strict";
// Fractal sky, bark, foliage sprays and ivy are painted at startup from a fixed seed.
let lattice;
function initGrove() {
  lattice = Float32Array.from({ length: 65536 }, rand);
}
function noise2(x, y) {
  let a = x | 0,
    b = y | 0,
    h = x - a,
    k = y - b;
  h *= h * (3 - 2 * h);
  k *= k * (3 - 2 * k);
  const n = (x, y) => lattice[(x & 255) + 256 * (y & 255)];
  return mix(mix(n(a, b), n(a + 1, b), h), mix(n(a, b + 1), n(a + 1, b + 1), h), k);
}
function clouds(g, w, h) {
  let im = g.createImageData(w, h),
    d = im.data;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const angle = (tau * x) / w,
        alt = Math.max(0, pi * (0.5 - y / h));
      const height = Math.sin(alt),
        radius = (3.9 * Math.cos(alt)) / (0.16 + height);
      const a = 32 + Math.cos(angle) * radius,
        b = 32 + Math.sin(angle) * radius;
      let r = 0;
      if (y < h / 2) for (let f = 1; f <= 32; f *= 2) r += noise2(f * a, f * b) / f;
      let m = sat((r - 0.926) * 2.52) * sat(height * 6),
        haze = (1 - height) ** 3;
      const sun = Math.pow(sat(0.8 * Math.cos(angle - 5.8) * Math.cos(alt) + 0.6 * height), 18);
      d[k++] = 51 + 160 * haze + m * (185 - 165 * haze) + sun * 104;
      d[k++] = 105 + 122 * haze + m * (135 - 119 * haze) + sun * 86;
      d[k++] = 158 + 79 * haze + m * (84 - 77 * haze) + sun * 59;
      d[k++] = 255;
    }
  g.putImageData(im, 0, 0);
}
function sprays(lighter) {
  const map = texture(256, 256, (g, w, h) => {
    for (let j = 0; j < 1250; j++) {
      let a = rand() * tau,
        r = Math.pow(rand(), 0.62) * 117,
        x = 128 + Math.sin(a) * r,
        y = 128 + Math.cos(a) * r;
      let t = rand() + 0.004 * (130 - y),
        l = 3.2 + rand() * 7.8;
      g.fillStyle =
        "hsl(" +
        (lighter ? 80 + 17 * rand() : 100 + 24 * rand()) +
        " 38% " +
        Math.floor((lighter ? 36 : 24) + 21 * t) +
        "%)";
      g.beginPath();
      g.ellipse(x, y, l, l * (0.28 + rand() * 0.32), a + rand(), 0, tau);
      g.fill();
    }
  });
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, alphaTest: 0.47, roughness: 0.86 });
}
function grove(field) {
  const canopy = [sprays(false), sprays(true)];
  const conifer = texture(256, 256, (g, w, h) => {
    for (let i = 0; i < 35; i++) {
      let a = rand() * tau,
        t = rand() * 0.46 + 0.42;
      let x = 128 + Math.sin(a) * 120 * t,
        y = 112 + Math.cos(a) * 99 * t;
      for (let j = 0; j < 38; j++) {
        let u = j / 38;
        g.strokeStyle = pick(["#224832", "#336438", "#435e36", "#1c4329", "#508139"]);
        for (let s of [-1, 1]) {
          let X = mix(128, x, u),
            Y = mix(97, y, u);
          g.lineWidth = 2 + rand() * 2.2;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + s * (6 + rand() * 12), Y + 20 * rand() + 11);
          g.stroke();
        }
      }
    }
  });
  const needles = new T.MeshStandardMaterial({ map: conifer, side: T.DoubleSide, alphaTest: 0.54 });
  const trunk = new T.MeshStandardMaterial({
    map: texture(128, 512, (g, w, h) => {
      g.fillStyle = "#63402a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2100; i++) {
        g.fillStyle = pick(["#9c7d574d", "#170d0a4b", "#78553429"]);
        g.fillRect(rand() * w, rand() * h, rand() * 6, rand() * 120);
      }
    }),
  });
  for (let o of field.children) {
    if (o.geometry === stem && o.material === mat(bark)) o.material = trunk;
    if (o.geometry === point && o.scale.y > 1.41) {
      const p = o.position,
        s = o.scale;
      s.x *= 0.71;
      s.z *= 0.71;
      for (let i = 0; i < 5; i++) {
        let a = (tau * i) / 5,
          r = 0.76 * s.x;
        let m = mesh(
          field,
          square,
          needles,
          p.x + Math.sin(a) * r,
          p.y - s.y * 0.14,
          p.z + Math.cos(a) * r,
          s.x * 2.35,
          s.y * 1.14,
          1,
        );
        m.rotation.set(-0.37, a, 0.31 * rand(), "YXZ");
      }
      s.y *= 0.57;
      s.x *= 0.8;
      s.z *= 0.8;
    }
    if (o.geometry === rock && o.scale.x < 2 && o.position.y > 0.3) {
      const p = o.position,
        s = o.scale,
        high = p.y > 2;
      for (let i = 0; i < 6; i++) {
        let a = (i * tau) / 6;
        let y = rand() - 0.36;
        const m = mesh(
          field,
          square,
          canopy[y > 0.03 ? 1 : 0],
          p.x + Math.sin(a) * s.x * 0.82,
          p.y + y * s.y,
          p.z + Math.cos(a) * s.z * 0.82,
          s.x * 1.71,
          s.y * 1.94,
          1,
        );
        m.rotation.set(-0.36, a, rand() * 0.88, "YXZ");
      }
      s.multiplyScalar(0.71);
    }
  }
  // 林下灌木遮住地平线，留出院子中央的进攻通道。
  for (let side of [-1, 1]) {
    for (let n = 0; n < 58; n++) {
      const x = side * (11 + rand() * 5),
        z = 5 - n * 0.55;
      const m = mesh(
        field,
        square,
        canopy[n % 2],
        x,
        0.8 + rand(),
        z,
        5 + rand() * 4,
        5 + rand() * 5,
        1,
      );
      m.rotation.y = -side * (0.4 + rand() * 0.84);
    }
  }
  const far = group(field);
  for (let i = 0; i < 34; i++) {
    let x = i * 1.42 - 23,
      z = -22 - rand() * 7,
      h = rand() * 4 + 1;
    if (Math.abs(x) < 4.4) h *= 0.54;
    mesh(far, stem, trunk, x, h * 0.45, z, 0.13, h, 0.13);
    for (let j = 0; j < 5; j++)
      mesh(
        far,
        square,
        canopy[j % 2],
        x + rand() * 2 - 1,
        h + rand() * 3,
        z,
        3.8,
        4,
        1,
      ).rotation.y = (rand() - 0.5) * 1.5;
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 41; i++) {
      let x = s * (4.88 + rand() * 0.51),
        z = 5 - i * 0.45;
      for (let j = 0; j < 6; j++) {
        const y = rand() * 0.45 + 0.23,
          a = j * 2.39;
        const m = mesh(
          field,
          low,
          pick([0xffdb44, 0xff7832, 0xfef1bc]),
          x + 0.082 * Math.cos(a),
          y,
          z + 0.081 * Math.sin(a),
          0.053,
          0.052,
          0.059,
        );
      }
    }
}
