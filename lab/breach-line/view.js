function buildView(canvas) {
  const T = THREE,
    pi = Math.PI,
    tau = 2 * pi,
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    copy = (p) => V().copy(p),
    clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  let seed = 9107;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mix = (a, b, u) => a + (b - a) * u;
  const noiseTable = Float32Array.from({ length: 65536 }, rnd);
  const val = (i, j) => noiseTable[(i & 255) + 256 * (j & 255)];
  function noise(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return mix(mix(val(a, b), val(a + 1, b), u), mix(val(a, b + 1), val(a + 1, b + 1), u), v);
  }
  function map(w, h, paint, repeat = false) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    const c = el.getContext("2d");
    paint(c, w, h);
    const tx = new T.CanvasTexture(el);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 4;
    if (repeat) tx.wrapS = tx.wrapT = T.RepeatWrapping;
    return tx;
  }
  function paintField(c, w, h, fn) {
    const d = c.createImageData(w, h);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = fn(x, y);
        d.data[k++] = a[0];
        d.data[k++] = a[1];
        d.data[k++] = a[2];
        d.data[k++] = a[3] ?? 255;
      }
    c.putImageData(d, 0, 0);
  }
  function skyline() {
    return map(2048, 768, (c, w, h) => {
      const horizon = h * 0.733;
      paintField(c, w, h, (x, y) => {
        const height = clamp(1 - y / horizon, 0, 1),
          v = Math.pow(height, 0.53);
        const halo = Math.exp(-((x - 1144) ** 2 + (y - horizon + 58) ** 2) / 41000);
        const nx = x * 0.003 + noise(x * 0.007, y * 0.008) * 0.35,
          ny = y * 0.014;
        const n =
          noise(nx, ny) * 0.53 +
          noise(nx * 3, ny * 3) * 0.26 +
          noise(nx * 6, ny * 6) * 0.13 +
          noise(nx * 15, ny * 15) * 0.055 +
          noise(nx * 35, ny * 35) * 0.025;
        const cloud = clamp((n - 0.425) * 5, 0, 0.98) * clamp(height * 17, 0, 1);
        const light = clamp(1.5 - n * 1.45 + halo * 0.6, 0.36, 1);
        const j = (rnd() - 0.5) * 4;
        return [
          mix(246 - 229 * v, 252 * light, cloud) + halo * 96 + j,
          mix(230 - 131 * v, 244 * light, cloud) + halo * 54 + j,
          mix(197 - 57 * v, 224 * light, cloud) + halo * 14 + j,
        ];
      });
      for (let q = 0; q < 3; q++) {
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x < w; x += 2) {
          let n =
            noise(x * 0.006, 8 + q) * 61 + noise(x * 0.021, 4 + q) * 15 + noise(x * 0.094, 1) * 5;
          let ridge =
            Math.pow(Math.abs(Math.cos(x * 0.0083 + q * 1.8)), 0.42) * n * (q === 0 ? 1.4 : 0.75);
          c.lineTo(x, horizon + 6 * q - ridge + 4);
        }
        c.lineTo(w, h);
        c.fillStyle = ["#8095a155", "#6b87937a", "#406b7777"][q];
        c.fill();
      }
      const sun = c.createRadialGradient(1144, horizon - 58, 5, 1144, horizon - 58, 190);
      sun.addColorStop(0, "#fffde6");
      sun.addColorStop(0.15, "#ffedab9e");
      sun.addColorStop(0.5, "#ffd28b34");
      sun.addColorStop(1, "#ffca7900");
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fffff6";
      c.beginPath();
      c.arc(1144, horizon - 58, 11, 0, tau);
      c.fill();
    });
  }

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.autoClear = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.1, 360);
  scene.fog = new T.FogExp2(0xe4d3bb, 0.011);
  scene.background = new T.Color(0x9ab8cd);
  const hemi = new T.HemisphereLight(0xfff8ec, 0xb6b8bf, 1.58),
    sun = new T.DirectionalLight(0xffdfae, 2.52);
  sun.position.set(-16, 28, 12);
  sun.target.position.set(0, 6, 0);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 0.5,
    far: 78,
  });
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00015;
  const sky = new T.Mesh(
    new T.PlaneGeometry(596, 223.5),
    new T.MeshBasicMaterial({ map: skyline(), fog: false }),
  );
  scene.add(sky);
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 14),
    ball = new T.SphereGeometry(1, 12, 9);
  const plain = new T.MeshStandardMaterial({ roughness: 0.79 }),
    metal = new T.MeshStandardMaterial({ metalness: 0.28, roughness: 0.56 });
  function surface(mode) {
    const tex = map(
      384,
      384,
      (c, w, h) => {
        paintField(c, w, h, (x, y) => {
          const a =
            32 * noise(x * 0.031, y * 0.027) +
            15 * noise(x * 0.167, y * 0.189) +
            24 * rnd() +
            29 * noise(x * 0.011, y * 0.005);
          const v =
            mode === "ground"
              ? 79 + a * 0.85 - (x < 3 || y < 3 ? 38 : 0)
              : 132 +
                a +
                (x % 96 < 2 ? -14 : 0) +
                14 * noise(x * 0.11, y * 0.003) -
                (rnd() < 0.017 ? 49 : 0);
          return [v + 3, v + 1, v - 5];
        });
        c.fillStyle = "#302a2540";
        for (let x = 45; x < w; x += 96)
          for (let y = 53; y < h; y += 137) {
            c.beginPath();
            c.arc(x, y, 3, 0, tau);
            c.fill();
          }
        if (mode === "ground")
          for (let j = 0; j < 52; j++) {
            c.fillStyle = "#4b403325";
            c.fillRect(rnd() * w, rnd() * h, rnd() * 45, 1.1);
          }
      },
      true,
    );
    if (mode === "ground") tex.repeat.set(28, 20);
    return new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.043,
      roughness: 0.91,
    });
  }
  const concrete = surface("wall"),
    glass = new T.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.66,
      roughness: 0.21,
      metalness: 0.15,
      depthWrite: false,
    }),
    deck = new T.Mesh(cube, surface("ground"));
  deck.position.y = -0.51;
  deck.scale.set(180, 1, 130);
  deck.receiveShadow = true;
  scene.add(deck);
  const stripe = new T.MeshStandardMaterial({
    map: map(256, 32, (c) => {
      c.fillStyle = "#e49a24";
      c.fillRect(0, 0, 256, 32);
      c.transform(1, 0, -0.55, 1, 0, 0);
      c.fillStyle = "#22272a";
      for (let i = 0; i < 320; i += 64) c.fillRect(i, 0, 29, 32);
    }),
  });
  const dummy = new T.Object3D(),
    color = new T.Color();
  function batches(parent, dynamic) {
    const pool = new Map();
    function draw(shape, mat, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      const key = shape.id + "-" + mat.id;
      let m = pool.get(key);
      if (!m) {
        m = new T.InstancedMesh(shape, mat, dynamic ? 1800 : 4096);
        m.frustumCulled = false;
        m.castShadow = dynamic && mat !== glass;
        m.receiveShadow = true;
        m.count = 0;
        parent.add(m);
        pool.set(key, m);
      }
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz);
      dummy.updateMatrix();
      if (base) dummy.matrix.premultiply(base);
      if (m.count >= m.instanceMatrix.count) throw Error("Instance budget exceeded");
      m.setMatrixAt(m.count, dummy.matrix);
      m.setColorAt(m.count++, color.set(col));
    }
    let base = null;
    return {
      draw,
      at(matrix) {
        base = matrix;
      },
      clear() {
        for (const m of pool.values()) m.count = 0;
      },
      flush() {
        for (const m of pool.values())
          m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      },
    };
  }
  const env = batches(scene, false),
    D = batches(scene, true),
    box = (...a) => env.draw(cube, plain, ...a),
    pole = (...a) => env.draw(round, plain, ...a);
  const coal = 0x202c32,
    rust = 0xa85827,
    orange = 0xe28927,
    sand = 0xc4b49f;
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 206 - 103,
      z = -58 - rnd() * 66,
      w = 4 + rnd() * 11,
      h = 5 + rnd() ** 2 * 20;
    box([0x4c6170, 0x405562, 0x6b797c, 0x728287][i % 4], x, h / 2, z, w, h, w * 0.66);
    for (let j = 1; j < h / 2; j++) box(0x283941, x, 2 * j, z + w * 0.33, w * 0.94, 0.74, 0.15);
    for (let j = -2; j <= 2; j++)
      box(0x7d8c91, x + j * w * 0.166, h / 2, z + w * 0.34, 0.17, h, 0.26);
    box(0x394751, x, h + 0.78, z, w * 0.5, 1.56, w * 0.4);
    if (i % 2) pole(0x45535b, x, h + 1, z, 0.16, 4, 0.16);
  }
  function crane(x, z, h, s) {
    const paint = 0xa45b27,
      ink = 0x404a4c;
    for (const d of [-1, 1]) box(paint, x + d * 0.64, h / 2, z, 0.2, h, 0.28);
    for (let j = 0; j < h - 1; j += 1.38)
      box(paint, x, j + 0.7, z, 0.14, 1.86, 0.13, 0, 0, Math.floor(j / 1.38) % 2 ? 0.73 : -0.73);
    for (let j of [0, 1.15]) box(paint, x + s * 4, h + j, z, 24, 0.21, 0.6);
    for (let j = -8; j < 16; j++)
      box(paint, x + s * (j + 0.5), h + 0.55, z, 0.11, 1.52, 0.11, 0, 0, j % 2 ? 0.74 : -0.74);
    box(ink, x - 6.2 * s, h + 0.5, z, 3.8, 2, 2);
    box(0xe0b57c, x + s, h - 0.55, z, 2.25, 1.85, 1.78);
    box(ink, x + s, h - 0.4, z + 1, 1.8, 0.96, 0.16);
    box(paint, x, h + 2.25, z, 0.31, 5, 0.31);
    for (let d of [-1, 1]) {
      const n = d < 0 ? 6 : 14;
      box(
        ink,
        x + (s * d * n) / 2,
        h + 2.82,
        z,
        Math.hypot(n, 3.6),
        0.065,
        0.08,
        0,
        0,
        -s * d * Math.atan(3.6 / n),
      );
    }
    box(ink, x + 12 * s, h - 4, z, 0.05, 8, 0.055);
    box(orange, x + 12 * s, h - 8, z, 0.43, 0.69, 0.36);
  }
  crane(-16, -11, 19, 1);
  crane(23, -17, 24, -1);
  crane(-42, -23, 27, 1);
  for (let i = -9; i <= 9; i++) {
    const x = i * 6;
    box(0x736f62, x, 0.76, -10, 5.95, 1.52, 1);
    if (Math.abs(x) < 8) continue;
    for (let j = 0; j < 2 + (i % 2); j++) {
      const c = [0x284c60, 0x965039, 0x4f6054][Math.abs(i + j) % 3];
      box(c, x, 1.18 + 2.4 * j, -6, 5.8, 2.34, 2.3);
      for (let n = -8; n <= 8; n++) box(c, x + n * 0.317, 1.18 + 2.4 * j, -4.8, 0.115, 2.16, 0.14);
    }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (10 + j * 3.5);
      env.draw(cube, concrete, 0xdacdc1, x, 0.48, 5, 3.46, 0.96, 0.87);
      env.draw(cube, stripe, 0xffffff, x, 0.65, 5.442, 3.38, 0.26, 0.02);
    }
    for (let z = 0; z < 18; z++) box(0xe3aa4d, s * 8.15, 0.003, z - 3, 0.12, 0.012, 0.66);
  }
  for (let i = 0; i < 100; i++) {
    const a = rnd() * tau,
      r = 5 + rnd() * 9;
    box(
      0x82786c,
      Math.cos(a) * r,
      0.025,
      Math.sin(a) * r,
      0.04 + rnd() * 0.23,
      0.03 + rnd() * 0.11,
      0.15,
      0,
      a,
      0.13,
    );
  }
  for (let i = -12; i < 12; i++) box(0xe9a633, i * 1.6, 0.005, 3.15, 1.2, 0.01, 0.14);
  env.flush();
  const obj = new T.Object3D(),
    unit = V(1, 1, 1);
  const part = (...a) => D.draw(cube, plain, ...a),
    steel = (...a) => D.draw(cube, metal, ...a),
    tube = (...a) => D.draw(round, metal, ...a),
    orb = (...a) => D.draw(ball, plain, ...a);
  const boards = [],
    shards = [];
  function buildObjects(g) {
    D.clear();
    boards.length = 0;
    for (const o of g.objects) {
      if (o.k === "ground") continue;
      const { w, h, d, k } = o,
        p = o.b.translation(),
        q = o.b.rotation();
      obj.matrix.compose(p, obj.quaternion.copy(q), unit);
      D.at(obj.matrix);
      if (k === "leg") {
        part(0x272d32, 0, 0.03, 0, 0.2, 0.685, 0.26);
        part(0x13181a, 0, -0.309, 0.045, 0.211, 0.156, 0.37);
        part(0x353837, 0, 0.027, 0.123, 0.16, 0.17, 0.08);
        continue;
      }
      if (k === "arm") {
        part(0x434743, 0, 0.062, 0, 0.163, 0.456, 0.24);
        part(0x943521, 0, 0.159, 0, 0.173, 0.147, 0.246);
        part(0x262b2c, 0, -0.17, 0.085, 0.168, 0.143, 0.323, 0.5);
        continue;
      }
      if (k === "guard") {
        const red = o.dead ? 0x56372f : 0xd43a1e;
        if (!o.dead) {
          const dir = copy(p).sub(camera.position),
            distance = dir.length();
          const first = g.ray(camera.position, dir.normalize(), distance + 0.25);
          if (g.time < g.scan || first?.o === o || first?.o?.k === "glass")
            boards.push({ p: V(p.x, p.y + 1.15, p.z), o });
        }
        if (!o.dead)
          for (const s of [-1, 1]) {
            part(0x272d32, s * 0.145, -0.452, 0, 0.2, 0.685, 0.26, 0, 0, s * 0.105);
            part(0x13181a, s * 0.172, -0.76, 0.045, 0.211, 0.156, 0.37);
            part(0x353837, s * 0.161, -0.43, 0.123, 0.16, 0.17, 0.08);
            part(0x434743, s * 0.29, 0.242, 0, 0.167, 0.432, 0.24, 0, 0, 0.19 * s);
            part(red, s * 0.31, 0.34, 0, 0.17, 0.13, 0.255, 0, 0, 0.19 * s);
            part(0x33383a, s * 0.227, 0.09, 0.15, 0.19, 0.15, 0.36, 0.19, 0, -s * 0.2);
          }
        part(0x222829, 0, 0.192, 0, 0.47, 0.657, 0.355);
        part(red, 0, 0.301, 0.139, 0.455, 0.376, 0.122);
        part(coal, 0, 0.154, -0.231, 0.411, 0.531, 0.234);
        if (!o.dead) {
          part(0x11191c, 0, 0.19, 0.286, 0.83, 0.104, 0.12, 0, 0, -0.24);
          part(0x2a2923, 0, 0.067, 0.286, 0.107, 0.173, 0.116, 0, 0, -0.21);
        }
        orb(0x1a2327, 0, 0.643, 0.01, 0.186, 0.23, 0.18);
        orb(red, 0, 0.748, 0.01, 0.222, 0.145, 0.22);
        part(0xffb646, 0, 0.652, 0.177, 0.307, 0.068, 0.036);
        part(0x242527, 0, 0.706, 0.176, 0.43, 0.05, 0.101);
        continue;
      }
      if (k === "fuel") {
        tube(0xb72313, 0, 0, 0, 0.405, h, 0.405);
        for (let j of [-0.54, -0.22, 0.22, 0.54]) tube(0x4b3329, 0, j, 0, 0.419, 0.042, 0.419);
        tube(0xfad68a, 0, 0, 0, 0.412, 0.322, 0.412);
        part(0x201e1c, 0, 0, 0.415, 0.18, 0.18, 0.01, 0, 0, 0.785);
        continue;
      }
      if (k === "glass") {
        D.draw(cube, glass, 0x4e92ae, 0, 0, 0, w, h, d);
        for (let s of [-1, 0, 1]) steel(0x28373d, s * w * 0.49, 0, 0.05, 0.062, h, 0.091);
        steel(0x28373d, 0, 0.31, 0.05, w, 0.071, 0.11);
        continue;
      }
      const shade =
        k === "debris" ? 0xb8aa98 : o.life < 0.7 ? 0xc1b3a5 : o.seed < 0.49 ? 0xe4e1d8 : 0xfff8ef;
      D.draw(cube, concrete, shade, 0, 0, 0, w, h, d);
      if (o.life < 0.94 && k !== "glass") {
        for (let j = 0; j < 4; j++)
          part(
            0x474039,
            (j - 1.6) * 0.064,
            (j % 2) * 0.034,
            d / 2 + 0.011,
            0.018,
            0.21,
            0.01,
            0,
            0,
            j % 2 ? 0.54 : -0.43,
          );
      }
      if (k === "post") {
        for (const s of [-1, 1]) {
          steel(0x545450, 0, s * (h / 2 - 0.078), 0, w + 0.105, 0.15, d + 0.105);
          part(orange, 0, s * (h / 2 - 0.195), 0, w + 0.018, 0.081, d + 0.018);
          steel(0x685b4b, s * 0.178, 0, 0.25, 0.026, h - 0.42, 0.031);
        }
        if (o.z > 0) {
          part(0x6b655a, 0, -0.57, 0.252, 0.36, 0.53, 0.024);
          for (let n = 0; n < 3; n++)
            part(orange, 0, -0.78 + n * 0.17, 0.269, 0.34, 0.09, 0.012, 0, 0, 0.31);
        }
      }
      if (k === "slab") {
        if (o.bridge) {
          for (const s of [-1, 1]) {
            steel(0x683e2b, 0, -0.335, s * 1.52, w, 0.48, 0.108);
            steel(0x412f29, 0, -0.575, s * 1.52, w, 0.083, 0.237);
            for (let i = -1; i <= 1; i++)
              steel(0xa36737, i * 0.96, -0.338, s * 1.629, 0.061, 0.455, 0.079);
          }
        }
        steel(0x494945, 0, -h / 2 + 0.033, d * 0.5, w - 0.02, 0.088, 0.054);
        for (let s of [-1, 1]) steel(0x49443b, s * w * 0.41, 0.02, d * 0.5, 0.076, 0.184, 0.023);
        if (o.seed > 0.58)
          D.draw(cube, stripe, 0xe2c197, 0, 0.028, d * 0.5 + 0.013, 1.57, 0.14, 0.021);
        if (o.y > g.height - 0.6) {
          for (const s of [-1, 1]) steel(0x773f22, s * w * 0.448, 0.62, 1.41, 0.054, 0.96, 0.054);
          for (const y of [0.68, 1.06]) part(0xd8862d, 0, y, 1.41, w, 0.055, 0.052);
        }
      }
    }
    D.at(null);
    for (const r of g.rockets) {
      const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), copy(r.v).normalize());
      obj.matrix.compose(r.p, q, unit);
      D.at(obj.matrix);
      tube(0x4a5229, 0, 0, 0, 0.123, 0.84, 0.123);
      tube(0xffcb43, 0, -0.4, 0, 0.126, 0.11, 0.126);
      orb(0xffe682, 0, -0.63, 0, 0.115, 0.39, 0.115);
    }
    D.at(null);
    for (const a of shards) {
      const pos = a.p;
      D.draw(
        cube,
        a.glass ? metal : concrete,
        a.glass ? 0x9fe0f0 : 0xc2b7ac,
        pos.x,
        pos.y,
        pos.z,
        a.size,
        a.size * 0.52,
        a.size * (a.glass ? 0.08 : 0.79),
        a.roll,
        a.roll * 0.79,
        0,
      );
    }
    D.flush();
  }

  // Viewmodel uses a separate projection so the launcher's sights stay in the thumb-safe area.
  const weapon = new T.Scene(),
    eye = new T.PerspectiveCamera(51, 1, 0.02, 8),
    gun = new T.Group();
  weapon.add(gun, new T.HemisphereLight(0xfff9ea, 0x787777, 1.3));
  const key = new T.DirectionalLight(0xffdfae, 3.8);
  key.position.set(-4, 7, -4);
  weapon.add(key);
  const bodyMat = new T.MeshStandardMaterial({
    map: concrete.map,
    bumpMap: concrete.map,
    bumpScale: 0.005,
    color: 0x566338,
    roughness: 0.6,
    metalness: 0.26,
  });
  const black = new T.MeshStandardMaterial({ color: 0x222925, metalness: 0.54, roughness: 0.39 });
  const worn = new T.MeshStandardMaterial({ color: 0x665b43, roughness: 0.82 });
  const yellow = new T.MeshStandardMaterial({ color: 0xe4ab32, roughness: 0.61 });
  const silver = new T.MeshStandardMaterial({ color: 0x757770, roughness: 0.45, metalness: 0.38 });
  function hardware(geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    gun.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function ring(z, l, r, m, r2 = r) {
    const a = hardware(new T.CylinderGeometry(r2, r, l, 48), m, 0, 0, z);
    a.rotation.x = -pi / 2;
    return a;
  }
  function bit(m, x, y, z, w, h, d) {
    const a = hardware(cube, m, x, y, z);
    a.scale.set(w, h, d);
    return a;
  }
  ring(-1.04, 1.27, 0.161, bodyMat);
  ring(-1.69, 0.105, 0.177, black);
  ring(-1.63, 0.02, 0.181, silver);
  ring(-1.54, 0.07, 0.165, yellow);
  ring(-1.395, 0.025, 0.165, yellow);
  for (const z of [-1.17, -1.1, -0.82, -0.79, -0.56]) ring(z, 0.041, 0.178, black);
  for (let z = -0.76; z < -0.54; z += 0.026) ring(z, 0.018, 0.17, worn);
  ring(-0.46, 0.13, 0.184, black);
  ring(-0.528, 0.015, 0.186, silver);
  bit(black, 0, 0.165, -1.52, 0.083, 0.05, 0.22);
  for (let s of [-1, 1]) {
    bit(black, s * 0.057, 0.244, -1.58, 0.017, 0.127, 0.046).rotation.z = s * 0.087;
    bit(silver, s * 0.057, 0.308, -1.58, 0.017, 0.009, 0.046);
    bit(black, s * 0.134, 0.1, -1.15, 0.059, 0.11, 0.21);
    bit(worn, s * 0.144, 0.144, -1.15, 0.036, 0.027, 0.093);
  }
  bit(black, 0, 0.211, -1.58, 0.013, 0.096, 0.029);
  bit(yellow, 0, 0.266, -1.58, 0.012, 0.018, 0.02);
  bit(black, 0, 0.157, -0.949, 0.118, 0.043, 0.245);
  for (let i = 0; i < 7; i++) bit(silver, 0, 0.185, -1.04 + i * 0.028, 0.12, 0.02, 0.013);
  const label = map(512, 128, (c, w, h) => {
    c.fillStyle = "#2a3128";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#d6c784";
    c.font = "bold 44px monospace";
    c.fillText("RKT / 07", 20, 53);
    c.font = "bold 26px monospace";
    c.fillText("BL-42   002596", 20, 100);
    for (let i = 0; i < 45; i++) c.fillRect(306 + i * 4, 24, 1 + rnd() * 3, 78);
  });
  hardware(
    new T.PlaneGeometry(0.31, 0.084),
    new T.MeshStandardMaterial({ map: label }),
    -0.144,
    0.084,
    -1.324,
  ).rotation.set(-pi / 2, -0.12, -pi / 2);
  const hand = hardware(ball, worn, -0.175, -0.06, -0.88);
  hand.scale.set(0.112, 0.127, 0.224);
  for (let i = 0; i < 4; i++) {
    const m = hardware(ball, worn, -0.156, 0.009, -1.04 + i * 0.078);
    m.scale.set(0.075, 0.112, 0.053);
    m.rotation.z = -0.42;
  }
  const grip = hardware(round, black, -0.31, -0.27, -0.67);
  grip.rotation.z = -0.63;
  grip.rotation.x = -0.8;
  grip.scale.set(0.134, 0.49, 0.134);
  const cloudTex = map(96, 96, (ctx, w, h) =>
    paintField(ctx, w, h, (x, y) => {
      const r = Math.hypot(x - 48, y - 48) / 48;
      return [
        255,
        255,
        255,
        255 * Math.max(0, 1 - r * r) ** 2 * (0.46 + 0.64 * noise(x / 10, y / 10)),
      ];
    }),
  );
  const motes = Array.from({ length: 112 }, () => {
    const p = new T.Sprite(
      new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false }),
    );
    scene.add(p);
    p.visible = false;
    return p;
  });
  const flash = new T.PointLight(0xff7c1d, 0, 11);
  scene.add(flash);
  let burstT = 0,
    kick = 0,
    shake = 0,
    cursor = 0,
    landT = 0;
  function puff(p, v, size, life, type) {
    const a = motes[cursor++ % motes.length];
    a.visible = true;
    a.position.copy(p);
    a.velocity = v;
    a.base = size;
    a.age = 0;
    a.life = life;
    a.kind = type;
    a.material.rotation = rnd() * tau;
  }
  function effect(name, p, data) {
    if (name === "launch") {
      kick = 1;
      return;
    }
    if (name === "trail") {
      if (rnd() < 0.6) puff(p, V(0.11, 0.38, 0), 0.43, 0.68, "trail");
      return;
    }
    if (name === "crack") {
      const glass = data.k === "glass";
      for (let j = 0; j < (glass ? 32 : 11); j++) {
        const v = V(rnd() - 0.5, rnd() - 0.24, rnd() - 0.42).multiplyScalar(5.2);
        if (shards.length >= 160) shards.shift();
        shards.push({
          p: copy(p).add(V((rnd() - 0.5) * data.w, (rnd() - 0.5) * data.h, (rnd() - 0.5) * data.d)),
          v,
          glass,
          size: 0.08 + rnd() * (glass ? 0.29 : 0.16),
          roll: rnd() * 5,
          age: 0,
        });
      }
      for (let j = 0; j < 4; j++)
        puff(p, V(rnd() - 0.5, rnd() * 1.8, rnd() - 0.5), 1 + rnd() * 1.55, 1.4, "dust");
    }
    if (name === "land" && landT <= 0) {
      landT = 0.095;
      shake = Math.max(shake, Math.min(0.37, data / 95000));
      for (let i = 0; i < 5; i++)
        puff(p, V((rnd() - 0.5) * 4, rnd() * 1.6, rnd() * 1.8), 1 + rnd() * 2, 1.12, "dust");
    }
    if (name === "blast") {
      shake = 0.94;
      burstT = 0.36;
      flash.position.copy(p);
      flash.position.z += 1;
      for (let i = 0; i < 36; i++) {
        const v = V(rnd() - 0.5, rnd() - 0.28, rnd() - 0.38)
          .normalize()
          .multiplyScalar(3 + rnd() * 7);
        puff(
          p,
          v,
          i < 12 ? 2.54 : 0.16,
          i < 12 ? 0.42 : 0.43 + rnd() * 0.4,
          i < 12 ? "fire" : "spark",
        );
      }
      for (let i = 0; i < 15; i++)
        puff(p, V((rnd() - 0.5) * 4, rnd() * 3, rnd() * 3), 2 + rnd() * 1.6, 1.62, "smoke");
    }
  }
  function particles(dt) {
    for (let i = shards.length - 1; i >= 0; i--) {
      const a = shards[i];
      a.age += dt;
      a.v.y -= 9.81 * dt;
      a.p.addScaledVector(a.v, dt);
      if (a.p.y < a.size * 0.35) {
        a.p.y = a.size * 0.35;
        a.v.y *= -0.29;
        a.v.x *= 0.66;
        a.v.z *= 0.66;
      }
      a.roll += dt * a.v.length() * 2;
      if (a.age > 3) a.size *= Math.exp(-dt * 5);
      if (a.age > 3.74) shards.splice(i, 1);
    }
    burstT = Math.max(0, burstT - dt);
    flash.intensity = 850 * (burstT / 0.36) ** 3;
    landT -= dt;
    for (const p of motes)
      if (p.visible) {
        p.age += dt;
        const u = p.age / p.life;
        if (u > 1) {
          p.visible = false;
          continue;
        }
        const flame = p.kind === "fire",
          spark = p.kind === "spark",
          smoke = p.kind === "smoke";
        if (spark) p.velocity.y -= 9.81 * dt;
        p.position.addScaledVector(p.velocity, dt);
        p.position.y = Math.max(0.04, p.position.y);
        p.material.color.set(
          flame
            ? u < 0.27
              ? 0xfff7a2
              : u < 0.6
                ? 0xff9425
                : 0xb7390b
            : spark
              ? 0xffbe53
              : smoke
                ? 0x635b50
                : p.kind === "dust"
                  ? 0xb2a28a
                  : 0xfdf4df,
        );
        p.material.blending = flame || spark ? T.AdditiveBlending : T.NormalBlending;
        p.material.opacity = (spark || flame ? 1.52 : smoke ? 0.44 : 0.51) * (1 - u);
        const s = p.base * (spark ? 1 : 0.45 + 1.09 * u);
        p.scale.set(s, s * (spark ? 0.45 : 1), s);
      }
  }
  let W,
    Ht,
    angle = 0,
    quality = 1,
    slow = 0;
  const raycaster = new T.Raycaster();
  function resize() {
    W = innerWidth;
    Ht = innerHeight;
    camera.aspect = eye.aspect = W / Ht;
    eye.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio, 1570 / Math.max(W, Ht)) * quality);
    renderer.setSize(W, Ht, false);
  }
  resize();
  window.addEventListener("resize", resize);
  function aim(x, y, g) {
    raycaster.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / Ht) * 2 }, camera);
    const { origin, direction } = raycaster.ray;
    const result = g.ray(origin, direction, 68);
    const target = result?.pos || copy(origin).addScaledVector(direction, -origin.z / direction.z);
    return {
      target,
      origin: copy(origin)
        .addScaledVector(direction, 1.35)
        .add(V(0.27, -0.4, 0)),
    };
  }
  function render(g, time, dt, menu, yaw, pointer) {
    if (!menu) {
      slow = dt > 0.052 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 18 && quality > 0.7) {
        quality *= 0.82;
        slow = 0;
        resize();
      }
    }
    particles(dt);
    const a = W / Ht,
      portrait = a < 0.82;
    angle = menu ? 0.34 + 0.07 * Math.sin(time * 0.28) : yaw;
    const vh = Math.max(
      (g.height + 1.6) / (menu ? 0.6 : portrait ? 0.59 : 0.66),
      (g.width + 2.55) / (a * (portrait ? 0.93 : 0.88)),
    );
    const dist = Math.max(29, vh * 1.05);
    const tx = menu && !portrait ? -vh * 0.21 * a : 0,
      ty = g.height * 0.49;
    const offset = V(tx * Math.cos(angle), ty, -tx * Math.sin(angle));
    camera.fov = (Math.atan((0.5 * vh) / dist) * 360) / pi;
    camera.position
      .set(dist * Math.sin(angle), ty + dist * 0.083, dist * Math.cos(angle))
      .add(V(offset.x, 0, offset.z));
    camera.lookAt(offset);
    if (!menu && shake > 0.015) {
      camera.rotation.z += shake * 0.009 * Math.cos(time * 63);
      camera.position.y += shake * 0.115 * Math.sin(time * 77);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.rotation.y = angle;
    sky.position.copy(camera.position).add(V(-145 * Math.sin(angle), 52, -145 * Math.cos(angle)));
    const scale = Math.min(1, a / 0.68);
    gun.scale.setScalar(scale);
    const dx = pointer ? pointer.x / W - 0.5 : 0,
      dy = pointer ? pointer.y / Ht - 0.5 : 0;
    gun.rotation.set(
      -0.046 - dy * 0.106 + kick * 0.15,
      (portrait ? 0.118 : 0.204) - dx * 0.16,
      -0.07,
    );
    gun.position.set(
      (portrait ? 0.383 : Math.min(0.92, 0.54 * a)) * scale,
      -(portrait ? 0.643 : 0.72) * scale + Math.sin(time * 1.7) * 0.006 * scale - kick * 0.033,
      -0.21 * scale + kick * 0.154,
    );
    gun.position.x += dx * 0.049;
    kick *= Math.exp(-dt * 9);
    shake *= Math.exp(-dt * 5);
    buildObjects(g);
    renderer.clear();
    renderer.render(scene, camera);
    if (!menu) {
      renderer.clearDepth();
      renderer.render(weapon, eye);
    }
  }
  function project(v) {
    const c = copy(v).project(camera);
    return { x: (1 + c.x) * W * 0.5, y: (1 - c.y) * Ht * 0.5 };
  }
  function clear() {
    shards.length = 0;
    for (const p of motes) p.visible = false;
    kick = burstT = shake = 0;
  }
  return { render, aim, effect, project, boards, clear };
}
