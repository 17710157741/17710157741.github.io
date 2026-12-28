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
      let v = sat(y / (h * 0.5)),
        a = (x * 16) / w,
        b = 5 / (1.18 - v),
        r = 0;
      for (let f = 1; f <= 32; f *= 2) r += noise2(f * a, f * b) / f;
      let m = sat((r - 1.024) * 2.7) * sat((1 - v) * 9),
        haze = v ** 3;
      d[k++] = 15 + 238 * haze + m * (186 - 172 * haze);
      d[k++] = 82 + 151 * haze + m * (142 - 133 * haze);
      d[k++] = 143 + 65 * haze + m * (90 - 84 * haze);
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
      let t = rand() + 0.005 * (130 - y),
        l = 7 + rand() * 9;
      g.fillStyle =
        "hsl(" +
        (lighter ? 78 + 12 * rand() : 103 + 25 * rand()) +
        " 46% " +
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
