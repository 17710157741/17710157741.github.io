"use strict";
const T = THREE,
  R = RAPIER,
  $ = (s) => document.getElementById(s),
  V = (...x) => new T.Vector3(...x),
  pi = Math.PI,
  tau = 2 * pi,
  sat = (x) => Math.min(1, Math.max(0, x)),
  clamp = (x, l, h) => Math.max(l, Math.min(h, x)),
  pick = (a) => a[Math.floor(random() * a.length)];
let seed = 999;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const table = Float32Array.from({ length: 65536 }, random);
function noise(x, y, n = 256) {
  let i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j;
  a *= a * (3 - 2 * a);
  b *= b * (3 - 2 * b);
  const l = i & (n - 1),
    r = (i + 1) & (n - 1),
    t = (j & (n - 1)) * 256,
    u = ((j + 1) & (n - 1)) * 256;
  return (
    (table[t + l] * (1 - a) + table[t + r] * a) * (1 - b) +
    (table[u + l] * (1 - a) + table[u + r] * a) * b
  );
}
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  draw(g, w, h);
  return c;
}
function tex(c, n = 1, m = n) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(n, m);
  t.anisotropy = 4;
  return t;
}
function rect(g, c, ...args) {
  g.fillStyle = c;
  g.fillRect(...args);
}
function stroke(g, c, w, ...xy) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  g.stroke();
}
function weather(g, w, h, amount = 1) {
  const img = g.getImageData(0, 0, w, h),
    d = img.data;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k += 4) {
      const v =
        ((random() - 0.5) * 53 +
          37 * (noise(x * 0.22, y * 0.22) - 0.5) +
          47 * (noise(x * 0.044, y * 0.044) - 0.5) +
          39 * (noise(x * 0.012, y * 0.012) - 0.5)) *
        amount;
      d[k] += v;
      d[k + 1] += v;
      d[k + 2] += v;
    }
  g.putImageData(img, 0, 0);
}
function fissure(g, x, y, w, len, dir, depth = 1) {
  let a = dir;
  for (let i = 0; i < 10; i++) {
    a = dir + (random() - 0.5) * 1.58;
    let X = x + Math.cos(a) * len * 0.12,
      Y = y + Math.sin(a) * len * 0.12;
    stroke(g, "#f1e7d654", w + 1, x + 1, y + 1, X + 1, Y + 1);
    stroke(g, "#281e19cf", w, x, y, X, Y);
    if (depth && random() < 0.18) fissure(g, x, y, w * 0.55, len * 0.58, a + 0.8, depth - 1);
    x = X;
    y = Y;
    w *= 0.89;
  }
}
const B = 0.66,
  H = 0.48,
  U = 128,
  F = 96;
function facade(index) {
  return tex(
    canvas(U * 12, F * 8, (g, w, h) => {
      rect(g, "#baab92", 0, 0, w, h);
      for (let row = 0; row < 32; row++)
        for (let col = -1; col < 24; col++) {
          let x = col * 64 + (row % 2) * 32,
            y = row * 24;
          rect(g, "#695342", x, y, 62, 23);
          rect(
            g,
            pick(["#a85337", "#b76542", "#9b4e34", "#bc6c4a", "#a55740", "#ae6048"]),
            x + 0.7,
            y + 1.6,
            61,
            21,
          );
          rect(g, "#ffc39951", x + 1, y + 2, 61, 1);
        }
      let wall = g.getImageData(0, 0, w, h),
        d = wall.data;
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          let n =
            noise(x * 0.008, y * 0.008) * 0.54 +
            0.25 * noise(x * 0.031, y * 0.034) +
            0.14 * noise(x * 0.11, y * 0.1) +
            0.07 * random();
          let strength = n + Math.abs(x / w - 0.53) * 0.19 + Math.abs(y / h - 0.48) * 0.26;
          let mark = Math.hypot((x - w * 0.5) / 255, (y - h * 0.53) / 238);
          if (strength < (mark < 1 ? 0.842 : index === 1 ? 0.36 : 0.75)) {
            let col =
              y > h - 129
                ? [85, 99, 94]
                : [
                    [214, 204, 182],
                    [192, 181, 160],
                    [171, 188, 182],
                    [193, 163, 126],
                    [205, 202, 193],
                  ][index];
            let f =
              (n - 0.5) * 47 +
              (strength > 0.723 ? -48 : 0) -
              37 * noise(x * 0.093, 12) * sat((y - h + 112) / 112);
            for (let j = 0; j < 3; j++) d[i + j] = col[j] + f;
          }
        }
      g.putImageData(wall, 0, 0);
      for (let k = 0; k < 200; k++) {
        let x = random() * w;
        rect(g, "#2d190811", x, 0, random() * 9, random() ** 3 * 511);
      }
      for (let i = 0; i < 24; i++)
        fissure(
          g,
          random() * w,
          random() * h,
          random() * 2 + 1,
          60 + 80 * random(),
          random() * tau,
        );
      let shade = g.createLinearGradient(0, 0, 0, h);
      for (let [t, c] of [
        [0, "#2c2016a0"],
        [0.09, "#301e100d"],
        [0.7, "#19150400"],
        [1, "#1b140c88"],
      ])
        shade.addColorStop(t, c);
      rect(g, shade, 0, 0, w, h);
      g.save();
      g.translate(w * 0.5, h * 0.516);
      g.rotate(-0.108);
      g.strokeStyle = "#ae2715";
      g.lineWidth = 16;
      g.beginPath();
      g.ellipse(0, 0, 188, 179, 0.07, 0.07, 6.4);
      g.stroke();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "900 252px SimHei, Microsoft YaHei, sans-serif";
      g.fillStyle = "#b6220e";
      g.fillText("拆", -1, 4);
      for (let i = 0; i < 350; i++) {
        let a = random() * tau,
          r = 171 + random() * 32;
        rect(g, "#b62316c4", Math.cos(a) * r, Math.sin(a) * r, random() * 5, random() * 5);
      }
      for (let i = 0; i < 10; i++) {
        let a = random() * pi;
        rect(g, "#981d0caf", Math.cos(a) * 188, Math.sin(a) * 179, random() * 3 + 1, random() * 43);
      }
      g.restore();
      for (let i = 0; i < 11000; i++)
        rect(g, "#51433830", random() * w, random() * h, random() * 4, random() * 5);
      weather(g, w, h, 0.86);
    }),
  );
}
const concrete = tex(
  canvas(512, 512, (g, w, h) => {
    rect(g, "#ae9f8d", 0, 0, w, h);
    for (let i = 0; i < 2300; i++) {
      let x = random() * w,
        y = random() * h,
        s = random() ** 3 * 7;
      rect(g, pick(["#453a2b44", "#f6f3dd66", "#1a150e44"]), x, y, s + 1, s);
    }
    weather(g, w, h, 1.05);
  }),
);
const groundMap = tex(
  canvas(1024, 1024, (g, w, h) => {
    rect(g, "#9b9080", 0, 0, w, h);
    for (let i = 0; i < 35000; i++) {
      let x = random() * w,
        y = random() * h,
        s = random() ** 6 * 4;
      rect(g, pick(["#e3dbbf69", "#39271c77", "#60554966"]), x, y, s + 1, s);
    }
    for (let i = 0; i < 2; i++) {
      stroke(g, "#53453794", 3, 512 * i, 0, 512 * i, h);
      stroke(g, "#53453794", 3, 0, i * 512, w, i * 512);
      for (let j = 0; j < 6; j++)
        fissure(g, 512 * i, random() * h, 3, 200 * random(), random() * 2 - 1);
    }
    for (let i = 0; i < 5; i++) {
      g.save();
      g.translate(random() * w, random() * h);
      g.rotate(-0.46);
      for (let j = 0; j < 30; j++) rect(g, "#261e181a", 0, 10 * j, 46, random() * 9);
      g.restore();
    }
    weather(g, w, h, 0.79);
  }),
  12,
);
const steelMap = tex(
  canvas(512, 256, (g, w, h) => {
    rect(g, "#797875", 0, 0, w, h);
    for (let i = 0; i < 1000; i++) {
      let x = random() * w,
        y = random() * h;
      stroke(
        g,
        pick(["#29292975", "#eeeeee65"]),
        random() * 1.7,
        x,
        y,
        x + random() * 80,
        y + random() * 8,
      );
    }
    for (let i = 0; i < 7; i++) rect(g, "#f9f5ee44", 0, random() * h, w, random() * 2);
    weather(g, w, h, 0.77);
  }),
);
const glassMap = tex(
  canvas(256, 256, (g, w, h) => {
    rect(g, "#333635", 0, 0, w, h);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        let x = i * 128,
          y = j * 128,
          k = g.createLinearGradient(0, 0, 32, h);
        k.addColorStop(0, "#a4bfcb");
        k.addColorStop(0.52, "#49616a");
        k.addColorStop(0.53, "#34414a");
        k.addColorStop(1, "#172021");
        rect(g, "#161617", x + 2, y + 2, 124, 124);
        rect(g, k, x + 7, y + 7, 113, 111);
        rect(g, "#daae7e", x + 2, y + 125, 125, 2);
        for (let l = 0; l < 20; l++)
          rect(g, "#e1e7ec11", x + random() * 108 + 7, y + 7, random() * 5, random() * 110);
      }
    weather(g, w, h, 0.46);
  }),
);
const striped = tex(
  canvas(512, 128, (g, w, h) => {
    rect(g, "#e9a629", 0, 0, w, h);
    for (let i = -1; i < 6; i++) stroke(g, "#201e1a", 55, i * 128 + 65, 0, i * 128, h);
    weather(g, w, h);
  }),
);
const skyMap = tex(
  canvas(2048, 512, (g, w, h) => {
    const im = g.createImageData(w, h),
      d = im.data;
    for (let y = 0, j = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = y / h,
          u = x / w,
          a = u * 16,
          b = 5 / (1.3 - v);
        let f =
          noise(a, b, 16) * 0.5 +
          noise(a * 2, b * 2, 32) * 0.27 +
          noise(a * 4, b * 4, 64) * 0.13 +
          noise(a * 8, b * 8, 128) * 0.07 +
          noise(a * 16, b * 16, 256) * 0.03;
        const detail = 0.032 * noise(32 * a, 32 * b) + 0.01 * noise(64 * a, 64 * b);
        const n = f + detail,
          t = sat((n - 0.477) * 7) * sat((1 - v) * 5),
          s = v ** 2.5;
        const rim =
          sat(1 - Math.abs(n - 0.57) * 7) * 26 +
          (noise(a * 3, b * 6) - 0.4) * 41 +
          (noise(23 * a, 23 * b) - 0.5) * 15;
        d[j++] = 28 + 215 * s + t * (172 - 173 * s + rim);
        d[j++] = 81 + 151 * s + t * (128 - 138 * s + rim * 0.88);
        d[j++] = 123 + 96 * s + t * (87 - 109 * s + rim * 0.65);
        d[j++] = 255;
      }
    g.putImageData(im, 0, 0);
  }),
);
skyMap.wrapT = T.ClampToEdgeWrapping;
const dustMap = tex(
  canvas(128, 128, (g, w, h) => {
    const im = g.createImageData(w, h),
      d = im.data;
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++) {
        let i = (x + y * w) * 4;
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] =
          255 * sat(1 - Math.hypot(x - 64, y - 64) / 64) ** 1.5 * (noise(x / 14, y / 14) + 0.51);
      }
    g.putImageData(im, 0, 0);
  }),
);
