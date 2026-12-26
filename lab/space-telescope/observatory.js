"use strict";
function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function galaxy(g, w, h, land) {
  const rng = randomStream(351),
    base = g.createLinearGradient(0, 0, 0, h);
  for (const [p, col] of land
    ? [
        [0, "#02081d"],
        [0.53, "#0e2450"],
        [0.74, "#215081"],
        [0.865, "#c58a91"],
        [1, "#122542"],
      ]
    : [
        [0, "#040619"],
        [0.6, "#080f21"],
        [1, "#030614"],
      ])
    base.addColorStop(p, col);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2350; i++) {
    const x = rng() * w,
      q = rng() + rng() + rng() - 1.5,
      y = (0.98 - (x / w) * 1.14 + q * 0.22) * h,
      r = (rng() ** 3 * 0.134 + 0.003) * Math.min(w, h);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, Math.abs(q) < 0.15 ? "#0809231a" : i % 4 ? "#5eafff14" : "#ffa3c71a");
    grad.addColorStop(1, "#282e6100");
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < Math.max(5000, Math.min((w * h) / 53, 26000)); i++) {
    let x = w * rng(),
      y = rng() < 0.57 ? h * rng() : h * (0.98 - (x / w) * 1.14 + (rng() + rng() - 1) * 0.25);
    let bright = rng() ** 34,
      s = (0.32 + bright * 1.74) * clamp(h / 800, 0.75, 1.3);
    g.globalAlpha = (0.16 + rng() * 0.82) * (land ? clamp((0.88 - y / h) * 3, 0, 1) : 1);
    g.fillStyle = ["#a2dcff", "#ffdbb0", "#d3e6ff", "#ffffff"][i % 4];
    if (bright > 0.9) {
      g.shadowBlur = 6;
      g.shadowColor = "#69bfff";
      g.fillRect(x - 3, y - 0.25, 6, 0.5);
      g.fillRect(x - 0.25, y - 4, 0.5, 8);
    }
    g.fillRect(x - s / 2, y - s / 2, s, s);
    g.shadowBlur = 0;
  }
  g.globalAlpha = 1;
  if (!land) return;
  for (let j = 0; j < 4; j++) {
    let y = 0;
    g.fillStyle = ["#324773", "#1a3055", "#0d1b36", "#030919"][j];
    g.beginPath();
    g.moveTo(0, h);
    for (let i = 0; i <= w + 2; i += 2) {
      y = 0.934 * y + (rng() - 0.5) * 0.011;
      let a =
        (0.77 +
          j * 0.052 +
          0.08 * Math.sin((i / w) * 4 + 7 * j + 0.3) +
          0.025 * Math.cos((i / w) * 21 + 4 * j) +
          y) *
        h;
      g.lineTo(i, a);
      if (j >= 2 && rng() > 0.58) {
        let size = (rng() ** 4 + 0.2) * h * (j - 1) * 0.05;
        for (let f = 0; f < 4; f++) {
          g.lineTo(i - size * (0.13 - f * 0.02), a - size * f * 0.19);
          g.lineTo(i, a - size * (0.45 + f * 0.19));
          g.lineTo(i + size * (0.13 - f * 0.02), a - size * f * 0.19);
        }
        g.lineTo(i, a);
      }
    }
    g.lineTo(w, h);
    g.fill();
  }
}
function makeScope() {
  const T = THREE,
    can = $("#instrument");
  if (!can.getContext("webgl2", { alpha: true, antialias: true, preserveDrawingBuffer: true }))
    return null;
  const renderer = new T.WebGLRenderer({
    canvas: can,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.012, 70);
  const scope = new T.Group();
  scene.add(scope);
  scope.rotation.order = "YXZ";
  scope.rotation.x = 0.41;
  scope.rotation.y = -0.89;
  function lamp(x, y, z, color, intensity) {
    let l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(new T.HemisphereLight(0xb3d6ff, 0x524060, 1.3));
  lamp(-4, 7, 3, 0xc2e7ff, 2.4);
  lamp(1, -2, 2, 0xec975a, 0.6);
  lamp(4, 3, -4, 0x83ccff, 4.2);
  const mat = (color, metalness = 0.42, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const metal = mat(0x41516b),
    black = mat(0x141c2c, 0.21),
    ivory = mat(0xe4eeff, 0.31, 0.26),
    golden = mat(0xd2984c, 0.49, 0.28),
    chrome = mat(0x8696a9, 0.52),
    rubber = mat(0x0b121e, 0.08),
    blue = mat(0x247eab);
  function mesh(geo, m, parent, x = 0, y = 0, z = 0) {
    let obj = new T.Mesh(geo, m);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function pole(parent, p, q, r, m, r2 = r, n = 64) {
    let v = new T.Vector3(...p),
      end = new T.Vector3(...q),
      d = end.clone().sub(v);
    const o = mesh(new T.CylinderGeometry(r2, r, d.length(), n), m, parent);
    o.position.copy(v.add(end).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  function band(a, b, r, m, r2 = r) {
    return pole(scope, [0, 0, a], [0, 0, b], r, m, r2);
  }
  function panel(x, y, z, w, h, d, m, parent = scope) {
    return mesh(new T.BoxGeometry(w, h, d), m, parent, x, y, z);
  }
  band(-2.39, 1.23, 0.56, ivory);
  for (const [a, b, r, m, r2] of [
    [-2.95, -2.32, 0.633, metal],
    [-2.96, -2.91, 0.65, black],
    [-2.41, -2.36, 0.652, golden],
    [-2.32, -2.27, 0.576, black],
    [-2.19, -2.17, 0.567, golden],
    [1.17, 1.24, 0.586, golden],
    [1.24, 1.46, 0.59, metal],
    [1.46, 1.62, 0.585, black, 0.4],
    [1.62, 1.71, 0.41, metal],
    [1.71, 1.74, 0.407, golden],
    [1.74, 2, 0.328, black],
    [2, 2.13, 0.342, chrome],
    [2.13, 2.22, 0.354, black],
    [2.22, 2.37, 0.236, metal],
    [2.37, 2.46, 0.268, golden],
    [2.46, 2.8, 0.312, black],
    [2.8, 2.84, 0.318, chrome],
    [2.84, 2.976, 0.349, rubber],
  ])
    band(a, b, r, m, r2);
  for (let k = 0; k < 15; k++) band(2.49 + k * 0.019, 2.499 + k * 0.019, 0.318, metal);
  for (let j of [-0.78, 0.53]) {
    band(j - 0.106, j + 0.106, 0.614, black);
    band(j - 0.077, j + 0.077, 0.622, metal);
    panel(0, -0.606, j, 0.44, 0.17, 0.22, black);
    for (const a of [-1, 1])
      pole(scope, [a * 0.604, 0, j], [a * 0.645, 0, j], 0.055, chrome, 0.055, 6);
  }
  panel(0, -0.71, -0.1, 0.45, 0.15, 1.96, metal);
  for (let j of [0.15, 0.77]) panel(0.12, 0.65, j, 0.1, 0.33, 0.13, metal);
  for (let [s, e, r, m] of [
    [-0.31, 0.89, 0.137, metal],
    [-0.46, -0.27, 0.168, black],
    [-0.28, -0.24, 0.148, golden],
    [0.89, 1.11, 0.102, black],
    [1.1, 1.23, 0.121, metal],
  ])
    pole(scope, [0.12, 0.84, s], [0.12, 0.84, e], r, m);
  pole(scope, [-0.62, 0, 1.9], [0.62, 0, 1.9], 0.068, chrome);
  for (let sign of [-1, 1]) {
    pole(scope, [sign * 0.46, 0, 1.9], [sign * 0.64, 0, 1.9], 0.143, black);
    pole(scope, [sign * 0.55, 0, 1.9], [sign * 0.59, 0, 1.9], 0.147, golden);
  }
  const lens = new T.MeshBasicMaterial({ color: 0xffffff });
  let glass = canvas(256, 256),
    g = glass.getContext("2d");
  galaxy(g, 256, 256, false);
  let rad = g.createRadialGradient(117, 126, 4, 126, 126, 128);
  rad.addColorStop(0, "#1c549f00");
  rad.addColorStop(0.75, "#0084b577");
  rad.addColorStop(0.93, "#41f1faca");
  rad.addColorStop(1, "#172a46");
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#cef7ff75";
  g.beginPath();
  g.ellipse(80, 48, 42, 12, -0.54, 0, tau);
  g.fill();
  lens.map = new T.CanvasTexture(glass);
  lens.map.colorSpace = T.SRGBColorSpace;
  mesh(new T.CircleGeometry(0.262, 96), lens, scope, 0, 0, 2.98);
  for (let [a, b, r, m] of [
    [-0.5, -1.25, 0.285, metal],
    [-1.2, -1.43, 0.398, black],
    [-1.34, -1.39, 0.404, golden],
    [-1.42, -1.79, 0.275, chrome],
    [-1.7, -1.99, 0.509, metal],
  ])
    pole(scene, [0, a, 0], [0, b, 0], r, m);
  pole(scene, [-0.41, -0.92, 0], [0.41, -0.92, 0], 0.292, black);
  pole(scene, [0.4, -0.92, 0], [0.47, -0.92, 0], 0.22, golden);
  for (let n = 0; n < 3; n++) {
    let a = (n * tau) / 3 + 0.26,
      l = (t) => [
        Math.cos(a) * (0.36 + t * 1.65),
        -1.83 - t * 4.2,
        Math.sin(a) * (0.36 + t * 1.65),
      ];
    for (let [s, e, r, m] of [
      [0, 1.8, 0.122, chrome],
      [0, 0.12, 0.17, black],
      [0.12, 0.15, 0.142, golden],
      [0.32, 0.38, 0.149, black],
    ])
      pole(scene, l(s), l(e), r, m);
    pole(scene, l(0.37), [0, -3.65, 0], 0.045, metal);
  }
  const axis = new T.Vector3(0, 0, 1).applyQuaternion(scope.quaternion),
    start = new T.Vector3();
  function size() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    start.set(0, 0.27, Math.max(10, 9.8 / camera.aspect));
  }
  function render(t) {
    let a = clamp(t / 0.69, 0, 1);
    a = a * a * (3 - 2 * a);
    let dist = start.z + (4.76 - start.z) * a - 2.05 * clamp((t - 0.69) / 0.31, 0, 1);
    let dir = start.clone().normalize().lerp(axis, a).normalize();
    camera.position.copy(dir.multiplyScalar(dist));
    camera.lookAt(0, (W / H < 1 ? 0.6 : -0.32) * (1 - a), 0);
    renderer.render(scene, camera);
    const p = axis.clone().multiplyScalar(2.98).project(camera);
    return [((p.x + 1) * W) / 2, ((1 - p.y) * H) / 2];
  }
  return { render, size, renderer };
}
const station = (() => {
  let scope,
    animating = false;
  const entry = $("#entry"),
    night = $("#night"),
    instr = $("#instrument");
  try {
    scope = makeScope();
  } catch (err) {
    console.warn(err.message);
  }
  function layout() {
    if (entry.hidden) return;
    const s = Math.min(devicePixelRatio, 1.7, 2100 / W);
    night.width = W * s;
    night.height = H * s;
    let g = night.getContext("2d");
    g.scale(s, s);
    galaxy(g, W, H, true);
    if (scope) {
      scope.size();
      scope.render(0);
    } else {
      let key = W < H ? "portrait" : "scope";
      instr.style.background =
        'url("' +
        (window.plates?.[key] || key + ".webp") +
        '") center bottom / ' +
        (W < H ? "100% 100%" : "cover") +
        " no-repeat";
    }
  }
  function enter() {
    if (animating) return;
    animating = true;
    clickSound(false);
    entry.classList.add("passing");
    window.startSurvey();
    const start = performance.now();
    function run(now) {
      const t = clamp(
        (now - start) / (matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 1950),
        0,
        1,
      );
      if (scope && t < 0.96) scope.render(t);
      else if (!scope) instr.style.transform = "scale(" + (1 + t * t * 4) + ")";
      const r = clamp((t - 0.74) / 0.26, 0, 1);
      $("#tunnel").style.opacity = clamp((t - 0.62) * 6, 0, 1);
      if (r > 0) {
        const pct = 100 * r * r;
        entry.style.maskImage =
          "radial-gradient(circle at center,transparent " + pct + "%,black " + (pct + 1.6) + "%)";
      }
      if (t < 1) requestAnimationFrame(run);
      else {
        entry.hidden = true;
        animating = false;
        $("#universe").inert = false;
      }
    }
    requestAnimationFrame(run);
  }
  function back() {
    entry.hidden = false;
    entry.classList.remove("passing");
    entry.style.maskImage = "";
    $("#tunnel").style.opacity = "0";
    instr.style.transform = "";
    layout();
  }
  $("#enter").onclick = enter;
  window.addEventListener("resize", layout);
  layout();
  return { back, scope };
})();
