"use strict";
const species = [
  ["日落扇贝", "扇形的壳上有从铰合处向外散开的放射肋。", "fan", "ffeece", "bc4a28", 5, 0],
  ["紫口蛤", "像一枚小小的紫水彩，壳上的细线一圈圈向外生长。", "clam", "fff3da", "653453", 4, 0],
  ["旋纹螺", "顺着褐色的纹路看，能找到螺壳最初生长的起点。", "snail", "f9eacf", "924724", 4, 0],
  ["珊瑚海星", "海星属于棘皮动物。拍张照，留它在浅水里。", "star", "ffbb55", "bf3711", 12, 0],
  ["金斑宝螺", "光滑的外壳上散着琥珀色的小斑点。", "cowrie", "fff2d6", "9d4b14", 5, 1],
  ["白玉扇贝", "浅色贝壳上的凹槽里还嵌着细沙。", "fan", "fffdf3", "bf9575", 7, 1],
  ["花纹蛤", "沙面上的小孔，是它把水管伸出沙子的地方。", "clam", "f8dda6", "643921", 6, 1],
  ["桃色月亮螺", "圆鼓鼓的螺壳上，粉色的螺层绕向中心。", "snail", "ffdfcd", "cb6447", 5, 1],
  ["红岩蟹", "在潮水和湿沙之间横着跑的小家伙。", "crab", "ff9951", "9c2c14", 8, 0],
  ["蓝纹泳蟹", "最后一对足像小桨，适合在水里游动。", "crab", "93dfeb", "165579", 11, 1],
  ["紫海星", "低潮时才露出身影，五条腕上布满细小的棘。", "star", "ffaacc", "76285e", 15, 2],
  ["金丝鹦鹉螺", "壳面有火焰般的金色条纹，是浪花带来的礼物。", "snail", "fff2c3", "bf6917", 14, 2],
].map(([name, note, kind, light, dark, cm, rare], i) => ({
  name,
  note,
  kind,
  light,
  dark,
  cm,
  rare,
  i,
}));
const colors = (s) => [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16));
function shell(s) {
  const w = 256,
    pic = sheet(w),
    c = pic.getContext("2d");
  if (s.kind === "crab") {
    crab(c, s);
    return pic;
  }
  const im = c.createImageData(w, w),
    hi = colors(s.light),
    lo = colors(s.dark),
    rnd = prng(901 + s.i);
  function sample(x, y) {
    let a = Math.atan2(y, x),
      r = Math.hypot(x, y),
      shade,
      paint,
      gloss = 0;
    if (s.kind === "fan") {
      let v = y + 0.77,
        u = x,
        l = Math.hypot(v, u),
        b = Math.atan2(u, v),
        rib = Math.cos(b * 48),
        flute = Math.cos(b * 24);
      let rad = 1.6 - 0.41 * b * b + 0.025 * flute + 0.012 * rib;
      if (l > rad || Math.abs(b) > 1.035) return;
      let q = l / rad;
      shade =
        0.65 +
        0.35 * Math.sin(q * 2.7) +
        0.09 * Math.sin(b * 24) +
        0.045 * rib +
        0.034 * Math.cos(l * 165) -
        0.15 * b;
      paint =
        0.25 +
        0.45 * q +
        0.16 * Math.cos(b * 6 + 0.5) +
        0.12 * flute +
        0.09 * Math.sin(l * 22 + 3 * b) +
        0.046 * Math.sin(l * 67);
      gloss = Math.max(0, flute) ** 5 * 41 + Math.max(0, rib) ** 9 * 23;
      if (q > 0.96) paint *= 0.44;
    } else if (s.kind === "star") {
      let h = Math.cos(5 * a + 1.24 + 0.4 * r),
        arm = 0.39 + 0.56 * Math.pow((1 + h) * 0.5, 3.8);
      let v = r / arm;
      if (v > 1) return;
      shade = 1.14 - 0.35 * v * v - 0.22 * Math.sin(5 * a + 1.24) * v - 0.12 * (x + y);
      paint = 0.67 + 0.14 * Math.sin(r * 68) + 0.17 * v;
      if (rnd() < 0.086) gloss = 107;
    } else if (s.kind === "snail") {
      x *= 1.08;
      y *= 1.06;
      r = Math.hypot(x, y);
      a = Math.atan2(y, x);
      let h = 0.897 + 0.07 * Math.cos(a + 0.41);
      if (r > h) return;
      let n = Math.log(Math.max(0.001, r) / h) * 1.12 - (a + Math.PI) / tau,
        whorl = n - Math.floor(n);
      let curve = Math.sqrt(Math.max(0, 4 * whorl * (1 - whorl))) * clamp((1 - r / h) * 6);
      shade = 0.59 + 0.46 * curve - 0.2 * (x + y) + 0.04 * Math.sin(n * 257);
      paint =
        0.25 +
        0.26 * Math.cos(a * 18 + whorl * 2.2 + Math.sin(a * 7)) +
        0.13 * Math.cos(a * 39 + whorl * 2) +
        0.18 * whorl;
      if (s.i === 11) paint = 0.15 + 0.78 * Math.max(0, Math.sin(24 * a + 4 * whorl));
      gloss = 46 * Math.pow(curve, 6) * Math.max(0, -x - y);
    } else {
      const cow = s.kind === "cowrie";
      let X = x / (cow ? 0.64 : 0.91),
        Y = y / (cow ? 0.96 : 0.68);
      r = Math.hypot(X, Y);
      if (r > 1) return;
      let l = Math.hypot(x + 0.22, y + 0.53);
      let k = Math.sqrt(1 - r * r);
      shade = 0.36 + 0.74 * k - 0.23 * (x + y);
      paint = cow
        ? 0.2 +
          0.51 *
            Math.max(
              0,
              Math.sin(36 * x + 3 * Math.sin(y * 21)) * Math.cos(29 * y + 1.8 * Math.sin(x * 27)) +
                0.27,
            )
        : 0.38 +
          0.23 * Math.cos(l * 20 + Math.sin(14 * a)) +
          0.16 * Math.sin(a * 13 + l * 6) +
          0.14 * Math.sin(l * 111);
      if (!cow) shade += 0.082 * Math.cos(l * 129);
      gloss = (cow ? 160 : 60) * Math.exp(-25 * ((X + 0.3) ** 2 + 1.6 * (Y + 0.51) ** 2));
    }
    return [clamp(paint), shade, gloss];
  }
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const vals = sample((i - 128) / 128, (j - 128) / 128);
      if (!vals) continue;
      let [p, d, f] = vals,
        k = (j * w + i) * 4,
        h = (rnd() - 0.5) * 24 + f;
      for (let b = 0; b < 3; b++) im.data[k + b] = mix(hi[b], lo[b], p) * d + h;
      im.data[k + 3] = 255;
    }
  c.putImageData(im, 0, 0);
  if (s.kind === "star")
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 13; i++) {
        let r = 15 + i * 8,
          a = (tau * j) / 5 - 0.248 - r * 0.00063;
        c.fillStyle = "#ffedbbbc";
        c.beginPath();
        c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3.4 - i * 0.19, 0, tau);
        c.fill();
      }
  return pic;
}
function crab(c, s) {
  let a = "#" + s.light,
    b = "#" + s.dark,
    rnd = prng(s.i + 101);
  function knob(x, y, w, h, t) {
    c.save();
    c.translate(x, y);
    c.rotate(t);
    c.scale(w, h);
    let g = c.createRadialGradient(-0.26, -0.46, 0.01, 0, 0, 1.15);
    g.addColorStop(0, "#ffecbc");
    g.addColorStop(0.21, a);
    g.addColorStop(0.76, b);
    g.addColorStop(1, "#481c11");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 1, 0, tau);
    c.fill();
    c.restore();
  }
  c.translate(128, 128);
  for (let sign of [1, -1]) {
    c.save();
    c.scale(sign, 1);
    for (let i = 0; i < 4; i++) {
      let x = 96 - i * 6,
        y = i * 31 - 19;
      c.lineWidth = 7;
      c.lineCap = "round";
      c.strokeStyle = b;
      c.beginPath();
      c.moveTo(29, i * 13 - 20);
      c.lineTo(x, y);
      c.lineTo(x + 14 - i * 8, y + 30);
      c.stroke();
      knob((x + 33) * 0.5, y * 0.7, 34, 7, i * 0.19 - 0.06);
      knob(x + 6 - i * 4, y + 11, 15, 4, 1.21 + i * 0.25);
    }
    knob(54, -32, 41, 12, -0.54);
    knob(73, -61, 24, 17, -0.55);
    knob(61, -82, 7, 23, -0.76);
    knob(43, -66, 22, 6, -0.12);
    knob(24, -43, 6, 12, 0);
    c.fillStyle = "#170f0b";
    c.beginPath();
    c.arc(24, -49, 7, 0, tau);
    c.fill();
    c.fillStyle = "#fff";
    c.fillRect(22, -53, 3, 3);
    c.restore();
  }
  knob(0, 3, 68, 51, 0);
  for (let i = 0; i < 92; i++) {
    let x = rnd() * 110 - 55,
      y = rnd() * 68 - 34;
    c.fillStyle = "#fff3c568";
    c.beginPath();
    c.arc(x, y, rnd() * 2.9, 0, tau);
    c.fill();
  }
}
const icons = species.map(shell);
function palm(w, h, shadow) {
  const a = sheet(w, h),
    c = a.getContext("2d"),
    rnd = prng(shadow ? 126 : 221);
  function frond(x, y, theta, len) {
    c.save();
    c.translate(x, y);
    c.rotate(theta);
    c.scale(len, len);
    c.lineWidth = 0.014;
    c.strokeStyle = "#263c15";
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(0.47, -0.15, 1, 0.19);
    c.stroke();
    for (let i = 0; i < 74; i++) {
      let t = (i + 1) / 76,
        v = -0.3 * t + 0.49 * t * t,
        r = (0.05 + 0.19 * Math.sin(Math.PI * t) ** 0.65) * (1.12 - 0.33 * rnd());
      for (const side of [-1, 1]) {
        if (rnd() < 0.07) continue;
        let dx = 0.09 + 0.09 * rnd(),
          dy = r * side;
        c.beginPath();
        c.moveTo(t, v);
        c.quadraticCurveTo(t + dx * 0.6, v + dy * 0.39, t + dx, v + dy + 0.058);
        c.quadraticCurveTo(t + dx * 0.27, v + dy * 0.38, t - 0.013, v + 0.003);
        c.fillStyle = shadow
          ? "#241f19"
          : "hsl(" + (77 + rnd() * 23) + " 54% " + (9 + rnd() * 23) + "%)";
        c.fill();
      }
    }
    c.restore();
  }
  if (shadow)
    for (let f = 0; f < 6; f++)
      frond(-w * 0.03, h * 1.03, -1.69 + f * 0.33, w * (0.43 + 0.56 * rnd()));
  else
    for (let f = 0; f < 5; f++)
      frond(-w * 0.15, -h * 0.13, -0.29 + f * 0.33, w * (0.61 + 0.34 * rnd()));
  return a;
}
