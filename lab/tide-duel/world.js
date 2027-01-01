// Everything on the islands is built from numbers, noise fields and vector paths.
function makeWorld(canvas) {
  const T = THREE,
    V = (...a) => new T.Vector3(...a),
    pi = Math.PI,
    tau = 2 * pi;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.04, 240);
  const clamp = Tide.clamp;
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
  const sky = new T.Mesh(
    new T.PlaneGeometry(495, 185.625),
    new T.MeshBasicMaterial({ map: skyline(), fog: false }),
  );
  scene.add(sky);
  const water = new T.Mesh(
    new T.PlaneGeometry(500, 210),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `uniform float t; varying vec3 wp;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){
 vec2 p=wp.xz*vec2(1.1,5.);vec3 v=normalize(wp-cameraPosition);
 float d=distance(wp,cameraPosition);
 float a=n(p*.47+vec2(.4,t*.54)),b=n(p*1.9+vec2(.2,-t*1.35)),c=n(p*5.3+t*.96);
 float h=.51*a+.3*b+.19*c;
 float nearIsland=min(length(vec2(wp.x*.37,wp.z)),length(vec2(wp.x*.37,wp.z+36.)));
 float shallow=1.-smoothstep(4.,12.,nearIsland+h*1.3);
 vec3 col=mix(vec3(.028,.275,.365),vec3(.11,.7,.71),shallow);
 col+=vec3(.4,.55,.55)*(h-.38)*.7;
 float refl=pow(1.-abs(v.y),12.)*.58;
 col=mix(col,vec3(.61,.78,.85),refl*h);
 float sun=exp(-pow(abs(v.x-.2+(a-.5)*.24)*5.,2.));
 col+=vec3(1.,.79,.45)*(sun*(.14+smoothstep(.59,.82,h)*1.3)+smoothstep(.752,.82,h)*.47);
 col=mix(col,vec3(.74,.82,.83),smoothstep(32.,123.,d));
 col+=vec3(.68)*smoothstep(.78,.96,b)*shallow;
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  water.rotation.x = -pi / 2;
  water.position.set(0, -0.55, -63);
  scene.add(water);
  scene.fog = new T.FogExp2(0xb9cdd0, 0.01);
  const hemi = new T.HemisphereLight(0xd7e9ff, 0xd3beaa, 1.52);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe1ad, 2.52);
  sun.position.set(9, 10, -7);
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight(0xc9dffe, 0.92);
  rim.position.set(-5, 3, 6);
  scene.add(rim);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    bottom: -8,
    top: 8,
    near: 0.1,
    far: 41,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  const mats = new Map(),
    geos = new Map();
  function material(col) {
    if (col.isMaterial) return col;
    if (!mats.has(col)) mats.set(col, new T.MeshStandardMaterial({ color: col, roughness: 0.82 }));
    return mats.get(col);
  }
  function geo(key, fn) {
    if (!geos.has(key)) geos.set(key, fn());
    return geos.get(key);
  }
  function group(parent = scene, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function add(g, shape, col, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
    const mesh = new T.Mesh(shape, material(col));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }
  const box = (g, col, x, y, z, w, h, d) =>
    add(
      g,
      geo("b", () => new T.BoxGeometry()),
      col,
      x,
      y,
      z,
      w,
      h,
      d,
    );
  const oval = (g, col, x, y, z, w, h = w, d = w) =>
    add(
      g,
      geo("o", () => new T.SphereGeometry(1, 16, 12)),
      col,
      x,
      y,
      z,
      w,
      h,
      d,
    );
  const cyl = (g, col, x, y, z, r, h, k = 1) =>
    add(
      g,
      geo("c" + k, () => new T.CylinderGeometry(k, 1, 1, 16)),
      col,
      x,
      y,
      z,
      r,
      h,
      r,
    );
  const up = V(0, 1, 0);
  function between(m, a, b) {
    const axis = V(...b).sub(V(...a));
    m.position.set(...a).addScaledVector(axis, 0.5);
    m.scale.y = axis.length();
    m.quaternion.setFromUnitVectors(up, axis.normalize());
    return m;
  }
  function rod(g, col, a, b, r, k = 1) {
    return between(cyl(g, col, 0, 0, 0, r, 1, k), a, b);
  }
  function cluster(root) {
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert(),
      bucket = new Map();
    root.traverse((m) => {
      if (!m.isMesh) return;
      const key = m.geometry.uuid + m.material.uuid;
      if (!bucket.has(key)) bucket.set(key, []);
      bucket.get(key).push(m);
    });
    for (const arr of bucket.values()) {
      if (arr.length < 2) continue;
      const m = new T.InstancedMesh(arr[0].geometry, arr[0].material, arr.length);
      arr.forEach((v, i) => {
        m.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, v.matrixWorld));
        v.removeFromParent();
      });
      m.receiveShadow = m.castShadow = true;
      root.add(m);
    }
  }
  function texture(kind) {
    const tex = map(
      384,
      384,
      (c, w, h) => {
        paintField(c, w, h, (x, y) => {
          let g = rnd() - 0.5,
            n = noise(x * 0.031, y * 0.031),
            detail = noise(x * 0.22, y * 0.22);
          let t = (n - 0.5) * 26 + (detail - 0.5) * 26 + g * 35;
          if (kind === "wood") {
            let u = x + noise(x * 0.018, y * 0.007) * 16;
            t = noise(u * 0.11, y * 0.011) * 44 + noise(u * 0.52, y * 0.013) * 47 + g * 22 - 52;
            return [135 + t, 86 + t * 0.78, 49 + t * 0.54];
          }
          if (kind === "sand") {
            t += g * 28 + 14 * Math.cos(y * 0.28 + n * 2) + noise(x * 0.009, y * 0.009) * 19;
            return [177 + t, 155 + t, 115 + t];
          }
          if (kind === "cloth") {
            let k = noise(x * 0.029 + n * 0.39, y * 0.02) * 0.63 + detail * 0.27 + g * 0.095;
            let base =
              k < 0.25
                ? [46, 47, 37]
                : k < 0.42
                  ? [86, 88, 64]
                  : k < 0.58
                    ? [132, 124, 91]
                    : [178, 156, 111];
            return base.map((v) => v + g * 34 + (x % 2 ? 7 : -7) + (y % 3 ? 3 : -4));
          }
          if (kind === "steel") {
            t -= n > 0.65 ? 40 : 0;
            return [162 + t, 44 + t * 0.46, 22 + t * 0.32];
          }
          t += noise(x * 0.008, y * 0.008) * 27 - 13 - (detail < 0.22 ? 48 : 0);
          return [134 + t, 130 + t, 117 + t];
        });
        if (kind === "stone" || kind === "wood") {
          for (let i = 0; i < 200; i++) {
            c.strokeStyle = rnd() > 0.5 ? "#fff1c328" : "#2416033c";
            c.lineWidth = rnd() * 3;
            c.beginPath();
            let x = rnd() * w,
              y = rnd() * h;
            c.moveTo(x, y);
            for (let j = 0; j < 5; j++) c.lineTo((x += rnd() * 5 - 2), (y += rnd() * 11));
            c.stroke();
          }
          const l = c.createLinearGradient(0, 0, 0, h);
          l.addColorStop(0, "#fff4d244");
          l.addColorStop(0.07, "#fff0");
          l.addColorStop(0.92, "#21150811");
          l.addColorStop(1, "#130e0755");
          c.fillStyle = l;
          c.fillRect(0, 0, w, h);
        }
      },
      true,
    );
    if (kind === "sand") tex.repeat.set(8, 5);
    return new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: kind === "sand" ? 0.07 : 0.02,
      roughness: 0.9,
    });
  }
  const sand = texture("sand"),
    wood = texture("wood"),
    stone = texture("stone"),
    camo = texture("cloth"),
    red = texture("steel");
  const ao = new T.MeshBasicMaterial({
    map: map(128, 128, (c) => {
      const a = c.createRadialGradient(64, 64, 1, 64, 64, 64);
      a.addColorStop(0, "#1b1308df");
      a.addColorStop(0.54, "#1b130871");
      a.addColorStop(1, "#1b130800");
      c.fillStyle = a;
      c.fillRect(0, 0, 128, 128);
    }),
    depthWrite: false,
    transparent: true,
  });
  function shade(g, x, z, w, d) {
    let m = add(
      g,
      geo("shade", () => new T.PlaneGeometry()),
      ao,
      x,
      0.012,
      z,
      w,
      d,
      1,
    );
    m.rotation.x = -pi / 2;
    m.castShadow = false;
    return m;
  }

  const frondMat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.39,
    map: map(256, 512, (c, w, h) => {
      for (let j of [-1, 1])
        for (let i = 0; i < 78; i++) {
          const y = 5 + i * 6.2,
            k = Math.sin(((y + 30) / 552) * pi) ** 0.66;
          const x = 128 + j * k * (83 + 42 * rnd());
          const g = c.createLinearGradient(128, y, x, y + 40);
          g.addColorStop(0, "#253d24");
          g.addColorStop(0.63, rnd() > 0.5 ? "#557125" : "#455e27");
          g.addColorStop(1, "#b5b640");
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(128, y);
          c.quadraticCurveTo(x, y + 21, x, y + 28 + 60 * rnd());
          c.quadraticCurveTo(x * 0.62 + 49, y + 35, 128, y + 13);
          c.fill();
        }
      c.lineWidth = 6;
      c.strokeStyle = "#72602b";
      c.beginPath();
      c.moveTo(128, 0);
      c.lineTo(128, 510);
      c.stroke();
    }),
  });
  function palm(g, x, z, h, bend) {
    let end = [x, 0, z];
    for (let i = 0; i < 12; i++) {
      let u = (i + 1) / 12,
        b = [x + bend * u * (1.55 - 0.55 * u), h * u, z + Math.sin(pi * u) * 0.27];
      rod(g, i % 2 ? 0x69543e : 0x806248, end, b, 0.039 * h * (1 - 0.59 * u), 0.86);
      end = b;
    }
    for (let i = 0; i < 16; i++) {
      const leaf = geo("leaf" + (i % 4), () => {
        const l = new T.PlaneGeometry(1, 1, 6, 12),
          pos = l.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          let a = pos.getX(j),
            t = 0.5 - pos.getY(j);
          pos.setXYZ(
            j,
            t,
            t * (1.12 - 0.18 * (i % 4)) - 1.25 * t * t - Math.abs(a) * 0.23,
            a * 0.53,
          );
        }
        l.computeVertexNormals();
        return l;
      });
      let r = (0.36 + rnd() * 0.23) * h;
      const m = add(g, leaf, frondMat, ...end, r, r, r);
      m.rotation.y = i * 2.39;
    }
  }
  function island(z, far) {
    const base = group(scene, 0, 0, z);
    if (far) base.rotation.y = pi;
    const g = group(base);
    // The ground dips into the sea beyond the playable sandbar.
    const ground = geo("beach", () => {
      const l = new T.PlaneGeometry(25, 15, 62, 38);
      l.rotateX(-pi / 2);
      const p = l.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          z = p.getZ(j),
          k = Math.max(0, Math.hypot(x / 11.2, z / 6.5) - 0.65);
        p.setY(j, -k * k * 5 + k * 0.25 * noise(x, z) + 0.011 * noise(4 * x, 4 * z) - 0.009);
      }
      l.computeVertexNormals();
      return l;
    });
    add(g, ground, sand);
    for (let j of [-1, 1]) {
      palm(g, j * 8.15, 1.75, 5.9, j * 1.04);
      palm(g, j * 9, -0.35, 4.2, -j * 0.98);
      palm(g, j * 6.7, 3.54, 4.4, j * 0.48);
      for (let i = 0; i < 34; i++) {
        let x = j * (7.2 + rnd() * 3.2),
          z = (rnd() - 0.5) * 5.8,
          k = 0.12 + rnd() * 0.54;
        const m = add(
          g,
          geo("rock", () => new T.DodecahedronGeometry(1, 0)),
          stone,
          x,
          0.045,
          z,
          k,
          k * 0.73,
          k * 0.77,
        );
        m.rotation.set(rnd() * 3, rnd() * 2, rnd() * 4);
      }
    }
    for (let j = 0; j < 285; j++) {
      let x = (rnd() - 0.5) * 19,
        z = (rnd() - 0.5) * 7,
        k = 0.008 + rnd() ** 3 * 0.063;
      if (Math.abs(x) < 6 && Math.abs(z) < 1.9) k *= 0.42;
      const m = add(g, geo("rock"), j % 2 ? 0x877861 : 0xb69b77, x, 0, z, k, k * 0.48, k * 0.63);
      m.rotation.y = rnd() * tau;
    }
    for (let j = 0; j < 100; j++) {
      let x = (rnd() - 0.5) * 18,
        z = (rnd() - 0.5) * 6;
      if (Math.abs(x) < 7.1 && z < 2.1) continue;
      for (let i = 0; i < 11; i++) {
        const a = rnd() * tau,
          h = 0.16 + rnd() * 0.69;
        const mesh = add(
          g,
          geo("grass", () => new T.ConeGeometry(1, 1, 3)),
          i % 2 ? 0x777638 : 0x505721,
          x,
          0.12,
          z,
          0.035,
          1,
          0.022,
        );
        between(mesh, [x, 0, z], [x + 0.43 * Math.cos(a), h, z + 0.43 * Math.sin(a)]);
      }
    }
    cluster(g);
    const layout = Tide.fresh().players[0].walls;
    const bricks = new T.InstancedMesh(
      geo("b", () => new T.BoxGeometry()),
      stone,
      layout.length + 80,
    );
    bricks.castShadow = bricks.receiveShadow = true;
    bricks.frustumCulled = false;
    bricks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    base.add(bricks);
    const props = layout.map((w) => {
      if (w.k === "stone") return null;
      const obj = group(base, w.x, w.y, -1);
      if (w.k === "wood") {
        box(obj, wood, 0, 0, 0, w.w - 0.016, w.h - 0.02, 0.72);
        const rail = 0x9d703f;
        for (let j of [-1, 1]) {
          box(obj, rail, j * 0.408, 0, 0, 0.085, 0.863, 0.85);
          for (const d of [-1, 1]) {
            box(obj, rail, 0, j * 0.389, d * 0.378, 0.79, 0.087, 0.059);
            box(obj, 0x563519, j * 0.17, 0, d * 0.361, 0.012, 0.73, 0.01);
          }
          box(obj, wood, 0, 0, j * 0.38, 0.126, 1.04, 0.053).rotation.z = 0.785;
        }
        cluster(obj);
      } else {
        cyl(obj, red, 0, 0, 0, 0.28, 0.91);
        cyl(obj, 0xdac997, 0, 0.05, 0, 0.283, 0.18);
        for (let i of [-0.42, -0.19, 0.21, 0.42]) cyl(obj, 0x49392a, 0, i, 0, 0.294, 0.033);
        for (let j of [-1, 1])
          box(obj, 0x402a21, 0, 0.05, j * 0.285, 0.105, 0.105, 0.01).rotation.z = 0.785;
        cluster(obj);
      }
      if (w.y < 0.46) shade(obj, 0, 0, 1.69, 1.56).position.y = -w.y + 0.018;
      return obj;
    });
    // Coastal signal platform. Recess the climbing rails behind the running lane.
    const tower = group(base),
      steel = 0x304044,
      rusty = 0x955335,
      gold = 0xefaa39,
      d = Tide.deck;
    {
      const z = -1.25;
      for (const x of [-6.83, -3.65, 0, 3.65, 6.83]) {
        box(tower, steel, x, 1.14, z, 0.125, 2.28, 0.15);
        for (const y of [0.15, 1.95]) box(tower, rusty, x, y, z, 0.21, 0.32, 0.2);
        for (const k of [-1, 1])
          box(tower, steel, x + 0.28 * k, 1.96, z, 0.074, 0.79, 0.091).rotation.z = -k * 0.84;
      }
    }
    for (const [x, w] of [
      [-5.22, 3.86],
      [0, 5.18],
      [5.22, 3.86],
    ]) {
      box(tower, wood, x, d - 0.084, -0.18, w, 0.165, 2.7);
      box(tower, steel, x, d - 0.099, -1.55, w, 0.22, 0.11);
      box(tower, rusty, x, d - 0.08, 1.18, w, 0.16, 0.054);
      for (let j = 0; j < w - 0.19; j += 0.32) {
        box(tower, gold, x + j - w / 2 + 0.1, d - 0.091, -1.615, 0.127, 0.175, 0.012).rotation.z =
          -0.42;
        box(tower, 0xc0ad86, x + j - w / 2 + 0.1, d - 0.07, 1.22, 0.04, 0.14, 0.026);
      }
    }
    for (const side of [-1, 1]) {
      const x = side * Tide.ladder;
      box(tower, wood, x, d - 0.084, -1.13, 0.7, 0.165, 0.8);
      for (const k of [-1, 1]) {
        box(tower, gold, x + k * 0.337, 1.47, Tide.railZ, 0.068, 2.94, 0.085);
        for (const y of [0.14, 2.24, 2.86])
          box(tower, steel, x + k * 0.337, y, Tide.railZ, 0.085, 0.134, 0.101);
      }
      for (let j = 0; j < Tide.rungs.length; j++)
        box(tower, j % 2 ? 0xa78a51 : gold, x, Tide.rungs[j], Tide.railZ, 0.639, 0.054, 0.084);
      for (const end of [6.16, 7.06]) {
        box(tower, steel, side * end, d + 0.46, -1.14, 0.051, 0.98, 0.061);
        box(tower, gold, side * end, d + 0.95, -1.14, 0.071, 0.11, 0.08);
      }
      for (const h of [0.42, 0.87]) box(tower, steel, 6.61 * side, d + h, -1.14, 0.94, 0.045, 0.06);
    }
    cluster(tower);
    // The grating slides into the adjacent deck as the climber passes.
    const hatches = [-1, 1].map((side) => {
      const hatch = group(tower, side * Tide.ladder);
      for (let j = 0; j < 9; j++)
        box(hatch, steel, 0, d - 0.045, -0.265 + j * 0.17, 0.7, 0.089, 0.126);
      box(hatch, gold, 0, d - 0.058, 1.15, 0.7, 0.119, 0.062);
      cluster(hatch);
      return hatch;
    });
    return { base, props, bricks, layout, tower, hatches };
  }
  const near = island(0, false),
    far = island(-36, true);
  const firingPoint = group();
  const firingSand = add(firingPoint, geo("beach"), sand);
  firingSand.position.z = 1.3;
  for (let j of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rock = add(
        firingPoint,
        geo("rock"),
        stone,
        j * (2.4 + i * 0.52),
        0.04,
        -1.9 - rnd() * 0.8,
        0.45,
        0.28,
        0.43,
      );
      rock.rotation.y = rnd() * tau;
    }
  }
  const graphite = 0x1b201f,
    strap = 0x484333,
    pack = 0x676044,
    boot = 0x40362a;
  const metal = new T.MeshStandardMaterial({ color: 0x353934, metalness: 0.45, roughness: 0.43 });
  // Rifle and optics in a local coordinate system pointing along +X.
  function rifle(g) {
    const r = group(g);
    box(r, graphite, -0.325, 0, 0, 0.23, 0.086, 0.057);
    box(r, metal, -0.025, 0.01, 0, 0.43, 0.105, 0.071);
    box(r, 0x4c513f, 0.196, 0.009, 0, 0.23, 0.073, 0.06);
    box(r, graphite, -0.079, -0.083, 0, 0.068, 0.142, 0.051).rotation.z = -0.19;
    box(r, pack, 0.053, -0.079, 0, 0.099, 0.132, 0.066).rotation.z = 0.12;
    rod(r, metal, [0.23, 0.023, 0], [0.697, 0.023, 0], 0.021);
    rod(r, graphite, [0.598, 0.023, 0], [0.834, 0.023, 0], 0.036);
    rod(r, graphite, [-0.215, 0.13, 0], [0.15, 0.13, 0], 0.035);
    rod(r, metal, [0.057, 0.13, 0], [0.16, 0.13, 0], 0.054);
    for (let x of [-0.14, 0.026]) box(r, graphite, x, 0.086, 0, 0.033, 0.081, 0.077);
    for (let j = 0; j < 8; j++) box(r, strap, 0.125 + j * 0.024, 0.057, 0, 0.014, 0.026, 0.076);
    cyl(r, graphite, -0.041, 0.171, 0, 0.033, 0.054);
    cluster(r);
    return r;
  }
  // Cloth profiles, plate carrier, webbing, pouches and helmet are generated at startup.
  function torso(g) {
    const geoBody = geo("jacket", () => {
      const l = new T.LatheGeometry(
        [
          [0.151, -0.11],
          [0.184, -0.04],
          [0.155, 0.09],
          [0.181, 0.215],
          [0.218, 0.395],
          [0.211, 0.469],
          [0.109, 0.52],
          [0.081, 0.536],
        ].map((p) => new T.Vector2(...p)),
        20,
      );
      l.scale(0.81, 1, 1.12);
      return l;
    });
    add(g, geoBody, camo);
    cyl(g, strap, 0, 0.014, 0, 0.194, 0.082).scale.z = 0.219;
    oval(g, 0x554f38, 0, 0.29, 0, 0.19, 0.268, 0.243);
    for (let j of [-1, 1]) {
      box(g, pack, 0, 0.49, j * 0.138, 0.22, 0.076, 0.064);
      box(g, strap, -0.122, 0.392, j * 0.147, 0.062, 0.28, 0.049).rotation.z = 0.15;
      box(g, strap, 0, 0.031, j * 0.217, 0.128, 0.145, 0.064);
      box(g, 0x797050, 0.13, 0.256, j * 0.085, 0.15, 0.19, 0.149);
      box(g, strap, 0.136, 0.307, j * 0.085, 0.162, 0.041, 0.15);
    }
    box(g, pack, -0.195, 0.297, 0, 0.16, 0.357, 0.33);
    oval(g, pack, -0.195, 0.442, 0, 0.094, 0.082, 0.165);
    box(g, camo, -0.28, 0.222, 0, 0.074, 0.196, 0.321);
    for (let j = 0; j < 5; j++)
      for (let n = -2; n <= 2; n++)
        box(g, strap, -0.282, 0.31 + j * 0.031, n * 0.063, 0.016, 0.017, 0.056);
    for (let j of [-1, 1]) {
      box(g, strap, -0.199, 0.295, 0.168 * j, 0.123, 0.025, 0.023);
      box(g, graphite, -0.225, 0.295, 0.184 * j, 0.038, 0.033, 0.016);
      box(g, camo, -0.147, 0.17, 0.211 * j, 0.098, 0.147, 0.089);
      box(g, strap, -0.147, 0.214, 0.214 * j, 0.106, 0.045, 0.096);
    }
    for (let j of [-1, 1]) {
      box(g, strap, -0.322, 0.239, j * 0.11, 0.018, 0.213, 0.029);
      box(g, metal, -0.33, 0.25, j * 0.11, 0.017, 0.041, 0.042);
    }
    rod(g, graphite, [-0.217, 0.4, -0.157], [-0.278, 0.813, -0.154], 0.009, 0.61);
    oval(g, 0x414130, 0, 0.531, 0, 0.156, 0.085, 0.16);
    cluster(g);
  }
  function helm(g, band) {
    oval(g, graphite, 0, -0.01, 0, 0.14, 0.181, 0.133);
    oval(g, camo, -0.016, 0.052, 0, 0.178, 0.149, 0.174);
    cyl(g, strap, -0.015, 0.021, 0, 0.178, 0.048).scale.z = 0.18;
    box(g, graphite, 0.134, 0.023, 0, 0.118, 0.034, 0.24);
    oval(g, 0x172b2e, 0.114, -0.015, 0, 0.066, 0.059, 0.145);
    box(g, metal, 0.15, 0.097, 0, 0.04, 0.08, 0.096);
    for (let j of [-1, 1]) {
      oval(g, 0x33352c, -0.016, -0.039, j * 0.135, 0.065, 0.09, 0.04);
      box(g, strap, -0.02, 0.067, j * 0.166, 0.161, 0.044, 0.025);
      box(g, band, -0.05, 0.072, j * 0.18, 0.067, 0.028, 0.007);
      rod(g, graphite, [-0.06, 0.02, j * 0.16], [0, -0.15, j * 0.12], 0.013);
    }
    box(g, band, -0.193, 0.038, 0, 0.007, 0.042, 0.118);
    for (let j of [-1, 1]) {
      for (let k = 0; k < 4; k++)
        box(g, metal, -0.06 + k * 0.032, 0.088, 0.173 * j, 0.021, 0.022, 0.014);
      rod(g, graphite, [-0.011, -0.051, 0.175 * j], [0.128, -0.104, 0.126 * j], 0.009);
    }
    cluster(g);
  }
  // One cached, procedurally painted fabric per outfit. No shared scenery materials are edited.
  const outfits = new Map();
  function outfit(id) {
    if (outfits.has(id)) return outfits.get(id);
    const colors = Tide.skins[id].colors;
    const tex = map(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = colors[1];
        ctx.fillRect(0, 0, w, h);
        let seed = 6387 + id;
        const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        if (id === 1 || id === 4) {
          for (let i = -5; i < 24; i++) {
            ctx.beginPath();
            ctx.strokeStyle = colors[i % 2 ? 0 : 2];
            ctx.lineWidth = 3 + rand() * 12;
            for (let x = 0; x <= 256; x += 4)
              ctx.lineTo(x, i * 16 + 12 * Math.sin(x * 0.049 + i) + 6 * Math.sin(x * 0.098 - i));
            ctx.stroke();
          }
        } else if (id === 2) {
          for (let i = 0; i < 180; i++) {
            ctx.fillStyle = colors[i % 3 ? 2 : 0];
            const x = Math.floor(rand() * 32) * 8,
              y = Math.floor(rand() * 32) * 8;
            ctx.fillRect(x, y, 32, 16);
            ctx.fillRect(x + 8, y - 8, 16, 32);
          }
        } else if (id === 3) {
          for (let i = 0; i < 130; i++) {
            const x = rand() * 280 - 12,
              y = rand() * 300 - 22;
            ctx.fillStyle = colors[i % 4 ? 0 : 2];
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + rand() * 42, y + rand() * 10);
            ctx.lineTo(x - 16, y + rand() * 76);
            ctx.fill();
          }
        } else {
          for (let i = -8; i < 10; i++) {
            ctx.strokeStyle = colors[i % 2 ? 0 : 2];
            ctx.lineWidth = 22;
            ctx.beginPath();
            ctx.moveTo(i * 32, 0);
            ctx.lineTo(i * 32 + 256, 256);
            ctx.stroke();
            if (i % 4 === 0) {
              ctx.strokeStyle = colors[3];
              ctx.lineWidth = 4;
              ctx.stroke();
            }
          }
        }
        for (let i = 0; i < 256; i += 3) {
          ctx.fillStyle = "#00000025";
          ctx.fillRect(i, 0, 1, 256);
          ctx.fillStyle = "#ffffff16";
          ctx.fillRect(0, i, 256, 1);
        }
      },
      true,
    );
    const fabric = new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.012,
      roughness: 0.8,
    });
    const paint = (color, shine = 0.12) =>
      new T.MeshStandardMaterial({ color, roughness: 0.49, metalness: shine });
    const palette = {
      fabric,
      dark: paint(colors[0]),
      panel: paint(colors[1]),
      trim: paint(colors[3], 0.38),
      bright: paint(colors[2]),
    };
    outfits.set(id, palette);
    return palette;
  }
  function soldier(band) {
    const root = group(),
      vest = group(root),
      head = group(root);
    torso(vest);
    helm(head, band);
    const gun = rifle(root);
    const make = (r, c, k) => cyl(root, c, 0, 0, 0, r, 1, k);
    const limbs = Array.from({ length: 2 }, () => ({
      leg: make(0.132, camo, 0.82),
      shin: make(0.112, camo, 0.69),
      pad: oval(root, strap, 0, 0, 0, 0.118, 0.125, 0.11),
      foot: oval(root, boot, 0, 0, 0, 0.167, 0.08, 0.091),
      cuff: make(0.087, boot, 1),
      arm: make(0.105, camo, 0.82),
      sleeve: make(0.087, camo, 0.74),
      elbow: oval(root, strap, 0, 0, 0, 0.088, 0.083, 0.086),
      shoulder: oval(root, camo, 0, 0, 0, 0.117, 0.127, 0.106),
      patch: oval(root, band, 0, 0, 0, 0.108, 0.04, 0.109),
      hand: oval(root, graphite, 0, 0, 0, 0.082, 0.084, 0.069),
    }));
    const shadow = shade(root, 0, 0, 1.62, 0.76);
    function update(p, raised = false, drop = 0) {
      const a = Tide.pose(p, true),
        f = p.face,
        turn = a.turn || 0,
        roll = a.roll || 0,
        yaw = (f * turn * pi) / 2;
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
      vest.position.set(...a.hip);
      vest.rotation.set(
        roll * 0.17,
        yaw + roll * 0.1,
        -f * (p.low ? 1.46 : mix(0.35, 0.17, turn)),
        "YXZ",
      );
      vest.scale.x = f;
      head.position.set(...a.head);
      head.scale.x = f;
      head.rotation.set(roll * 0.078, yaw, -f * mix(0.076, -0.13, turn), "YXZ");
      shadow.position.x = p.x;
      shadow.scale.x = p.low ? 2.54 : 1.55;
      shadow.visible = !p.climbing;
      const grip = a.arms[0][2];
      gun.scale.x = f;
      gun.rotation.set(0, 0, f * (p.low ? -0.054 + 0.048 * roll : mix(-0.18, 1.12, turn)));
      if (p.low) {
        gun.position.set(grip[0] + f * 0.083, grip[1] + 0.066, grip[2] - 0.055);
      } else {
        // Stow the rifle across the pack, leaving both hands free for the ladder.
        gun.position.set(
          mix(p.x + f * 0.51, a.hip[0] + f * 0.025, turn),
          mix(grip[1] + 0.045, a.hip[1] + 0.33, turn),
          turn * (a.hip[2] + 0.302),
        );
      }
      if (drop) {
        // Fold the rifle across the chest and let the limbs settle in local space.
        const lean = drop * drop;
        gun.position.x = mix(gun.position.x, p.x + f * 0.115, drop);
        gun.position.y = mix(gun.position.y, 0.88, drop);
        gun.position.z = lean * 0.36;
        gun.rotation.z = mix(gun.rotation.z, -f * 1.52, drop);
        gun.rotation.y = 0.35 * Math.sin(drop * pi);
        for (let i = 0; i < 2; i++) {
          const [k, h] = a.legs[i],
            [, e, m] = a.arms[i];
          const move = (point, x, y, z) => {
            point[0] = mix(point[0], p.x + f * x, drop);
            point[1] = mix(point[1], y, drop);
            point[2] = mix(point[2], z, drop);
          };
          const side = i ? 1 : -1;
          move(k, i ? 0.13 : -0.013, 0.355, 0.16 * side);
          move(h, i ? -0.06 : -0.04, 0.057, 0.21 * side);
          move(e, -0.02, 0.85, 0.3 * side);
          move(m, i ? 0.135 : 0.14, i ? 0.68 : 1.04, i ? 0.37 : -0.13);
        }
      }
      limbs.forEach((v, j) => {
        const [k, h] = a.legs[j],
          [s, e, m] = a.arms[j];
        if (raised) {
          m[1] = 1.145 + j * 0.065;
          m[0] = j ? 0.686 : 0.383;
          e[1] += 0.092;
        }
        between(v.leg, a.hip, k);
        between(v.shin, k, h);
        v.pad.position.set(...k);
        v.foot.position.set(...h);
        v.foot.rotation.set(0, yaw, p.low ? f * (h[1] - 0.1) * 2 : 0, "YXZ");
        v.foot.position.x += f * 0.041 * (1 - turn);
        v.foot.position.z -= turn * 0.042;
        between(
          v.cuff,
          h,
          V(...h)
            .lerp(V(...k), 0.36)
            .toArray(),
        );
        between(v.arm, s, e);
        between(v.sleeve, e, m);
        v.shoulder.position.set(...s);
        v.elbow.position.set(...e);
        v.hand.position.set(...m);
        v.patch.position.set(...s).lerp(V(...e), 0.39);
        v.patch.quaternion.copy(v.arm.quaternion);
      });
    }
    const parts = [];
    function register(node, gunPart = false) {
      if (node === gun) gunPart = true;
      if (node.isMesh) {
        const original = node.material;
        const is = (...colors) => colors.some((c) => material(c) === original);
        let key;
        if (original === camo) key = "fabric";
        else if (gunPart)
          key =
            original === metal
              ? "trim"
              : is(pack, 0x4c513f)
                ? "fabric"
                : is(strap)
                  ? "bright"
                  : "dark";
        else if (is(band, 0x172b2e, 0x797050)) key = "trim";
        else if (is(pack)) key = "panel";
        else if (is(0x554f38, strap, 0x33352c)) key = "dark";
        if (key) parts.push({ node, original, key });
      }
      for (const child of node.children) register(child, gunPart);
    }
    register(root);
    let dressed = -1;
    function wear(id = 0) {
      if (id === dressed) return;
      dressed = id;
      const palette = id ? outfit(id) : null;
      for (const { node, key, original } of parts)
        node.material = palette ? palette[key] : original;
    }
    return { root, update, head, gun, vest, wear };
  }
  const defender = soldier(0xce5025),
    hero = soldier(0xe1b23e);

  const parts = [];
  for (let i = 0; i < 42; i++) {
    const m = box(scene, stone, 0, 0, 0, 1, 1, 1);
    m.visible = false;
    parts.push(m);
  }
  const smokeTex = map(128, 128, (c) => {
    const l = c.createRadialGradient(64, 64, 0, 64, 64, 63);
    l.addColorStop(0, "#fff");
    l.addColorStop(0.32, "#ffffff99");
    l.addColorStop(1, "#fff0");
    c.fillStyle = l;
    c.fillRect(0, 0, 128, 128);
  });
  const mist = [];
  for (let i = 0; i < 21; i++) {
    const p = new T.Sprite(
      new T.SpriteMaterial({
        map: smokeTex,
        color: 0xffe2b9,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    scene.add(p);
    p.visible = false;
    mist.push(p);
  }
  // Debris is reconstructed from the persistent damage log, including on a late LAN frame.
  const part = new T.Object3D(),
    tint = new T.Color();
  function rebuild(isle, state, time, actor = state) {
    const { layout, bricks, props, tower } = isle;
    tower.visible = !!state?.tower;
    if (tower.visible)
      isle.hatches.forEach((h, i) => {
        const side = i ? 1 : -1;
        const active = actor?.climbing && Math.sign(actor.x) === side;
        const slide = active
          ? clamp(Math.min((actor.y - 0.32) / 0.38, (Tide.deck - actor.y) / 0.16), 0, 1)
          : 0;
        h.scale.x = 1 - 0.999 * slide;
        h.position.x = side * (Tide.ladder + 0.35 * slide);
        h.visible = slide < 1;
      });
    const history = state?.ruins?.filter((e) => e.t <= time) || [];
    const newest = history.at(-1),
      key = Number(tower.visible) + ":" + (newest ? newest.id + "@" + newest.t : "pristine");
    if (isle.settled === key) return;
    isle.settled = !newest || time - newest.t >= 1.8 ? key : null;
    const hits = [],
      sections = [];
    for (const ev of history) {
      for (const id of ev.list) hits[id] = ev;
      for (const slab of ev.slabs) for (const id of slab.ids) sections[id] = slab;
    }
    let count = 0;
    layout.forEach((w, i) => {
      if (w.upper && !tower.visible) {
        if (props[i]) props[i].visible = false;
        return;
      }
      const ev = hits[i],
        block = w.k === "stone";
      if (!block) {
        props[i].visible = !ev;
        if (!ev) return;
      }
      for (let j = 0; j < (block ? 1 : 6); j++) {
        const a = val(i, 17 + j),
          b = val(77 + j, i),
          c = val(i, j + 65);
        let x = w.x,
          y = w.y,
          z = -1,
          rx = 0,
          ry = 0,
          rz = (a - 0.5) * 0.032;
        part.scale.set(w.w - 0.009, w.h - 0.01, 0.36 + b * 0.018);
        tint
          .set(block ? 0xfff6e9 : w.k === "wood" ? 0xb5682b : 0x752c1e)
          .multiplyScalar(0.72 + a * 0.47);
        if (ev) {
          const sec = sections[i],
            power = ev.hit === "fuel" ? 1.5 : 1;
          let age = Math.max(0, time - ev.t - 0.045);
          let vx = ((a - 0.5) * 3 + Math.sign(x - ev.x) * 1.12) * power,
            vy = (1.1 + b * 3.3) * power,
            vz = (c - 0.53) * 4 * power;
          if (!block) {
            part.scale.set(0.28 + 0.33 * a, 0.045 + 0.045 * b, 0.127);
            x += (b - 0.5) * 0.74;
            y += c * 0.55 - 0.28;
          }
          if (sec) {
            // Pivot about the last intact support before the mortar comes apart.
            const t = clamp(age - 0.085, 0, 0.49);
            const theta = sec.dir * 5.2 * t * t,
              dx = w.x - sec.x,
              dy = w.y - sec.y;
            x = sec.x + dx * Math.cos(theta) - dy * Math.sin(theta);
            y = sec.y + dy * Math.cos(theta) + dx * Math.sin(theta) - 0.74 * t * t;
            rz = theta;
            z += t * (b - 0.58);
            age = Math.max(0, age - 0.575);
            vx = -sec.dir * (0.43 + 0.4 * b) + (a - 0.5) * 1.2;
            vy = -1.05 - c;
            vz = (c - 0.65) * 2.7;
          }
          const floor =
              (w.upper && Math.abs(x) < 6.95 && z > -1.55 ? Tide.deck : 0) + 0.044 + 0.11 * b,
            fall = (vy + Math.sqrt(Math.max(0, vy * vy + 19.6 * (y - floor)))) / 9.8;
          const dt = Math.min(fall, age),
            after = clamp(age - fall, 0, 0.32),
            spin = dt + after * 0.44;
          x += vx * (dt + after * 0.45);
          z += vz * (dt + after * 0.32);
          y = Math.max(floor, y + vy * dt - 4.9 * dt * dt) + after * (0.32 - after) * 4.9;
          rx = spin * (a - 0.43) * 10;
          ry = spin * (b - 0.36) * 9;
          rz += spin * (c - 0.6) * 12;
          const settled = clamp((age - 0.05) * 2.3, 0, 1);
          part.scale.multiplyScalar(1 - 0.31 * settled);
          tint.multiplyScalar(1 - 0.32 * settled);
        }
        part.position.set(x, y, z);
        part.rotation.set(rx, ry, rz);
        part.updateMatrix();
        bricks.setMatrixAt(count, part.matrix);
        bricks.setColorAt(count++, tint);
      }
    });
    bricks.count = count;
    bricks.instanceMatrix.needsUpdate = bricks.instanceColor.needsUpdate = true;
  }
  const supplies = group(near.base);
  const gold = new T.MeshStandardMaterial({
    color: 0xffb409,
    metalness: 0.43,
    roughness: 0.22,
    emissive: 0x8c4002,
  });
  const lootModels = ["cash", "cup", "med", "cash", "cup", "med", "smoke"].map((k) => {
    const stand = group(supplies),
      item = group(stand),
      color = { cash: 0x52ff97, cup: 0xffd435, med: 0xff5030, smoke: 0x62e6ff }[k];
    const shine = new T.Sprite(
      new T.SpriteMaterial({
        map: smokeTex,
        color,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    shine.scale.setScalar(1.13);
    stand.add(shine);
    const halo = add(
      stand,
      geo("circle", () => new T.RingGeometry(0.26, 0.289, 36)),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    halo.rotation.x = -pi / 2;
    if (k === "cash") {
      for (let j = -1; j < 2; j++) {
        box(item, 0x098449, 0, j * 0.063, 0, 0.49, 0.055, 0.26);
        box(item, 0x89f88b, 0, j * 0.063 + 0.021, 0, 0.47, 0.014, 0.254);
      }
      box(item, 0xffedb5, 0, 0, 0, 0.106, 0.208, 0.28);
      box(item, 0x165738, 0, -0.116, 0, 0.48, 0.052, 0.247).rotation.y = 0.26;
    } else if (k === "cup") {
      cyl(item, 0x492c1b, 0, -0.21, 0, 0.155, 0.078);
      cyl(item, gold, 0, -0.139, 0, 0.08, 0.102, 0.41);
      cyl(item, gold, 0, 0.021, 0, 0.07, 0.224, 2.38);
      cyl(item, gold, 0, 0.143, 0, 0.175, 0.038);
      cyl(item, 0x824008, 0, 0.165, 0, 0.146, 0.006);
      for (const s of [-1, 1])
        add(
          item,
          geo("handle", () => new T.TorusGeometry(0.09, 0.021, 6, 16)),
          gold,
          s * 0.153,
          0.047,
          0,
          0.98,
          1.05,
          1,
        );
    } else if (k === "smoke") {
      cyl(item, 0x263e42, 0, -0.035, 0, 0.142, 0.4);
      cyl(item, 0x53e6eb, 0, -0.028, 0, 0.146, 0.204);
      for (const s of [-1, 1]) cyl(item, 0xd1dad0, 0, s * 0.164 - 0.035, 0, 0.147, 0.024);
      cyl(item, 0x192f35, 0, 0.205, 0, 0.077, 0.105);
      box(item, 0x93abb0, 0.069, 0.254, 0, 0.235, 0.039, 0.096);
      box(item, 0x93abb0, 0.172, 0.12, 0, 0.041, 0.262, 0.064).rotation.z = 0.15;
    } else {
      box(item, 0xeaece1, 0, 0, 0, 0.48, 0.326, 0.208);
      box(item, 0x30291b, 0, 0.203, 0, 0.21, 0.076, 0.064);
      for (let s of [-1, 1])
        for (let i = 0; i < 2; i++)
          box(item, 0xc41c10, 0, 0, s * 0.107, i ? 0.22 : 0.075, i ? 0.075 : 0.22, 0.008);
    }
    cluster(item);
    return { k, stand, item, halo, shine };
  });
  function loot(p, time) {
    for (let i = 0; i < lootModels.length; i++) {
      const { stand, item, halo, shine, k } = lootModels[i];
      const o = p.loot.find((v, j) => v.k === k && (i < 3 ? j < 3 : j >= 3));
      const f = o?.taken && p.pickup?.x === o.x ? (time - p.pickup.t) / 0.37 : o?.taken ? 1 : 0;
      stand.visible = !!o && f < 1;
      if (!stand.visible) continue;
      const clear =
        k === "smoke" && o.y === Tide.deck && Math.abs(o.x - p.x) < 0.45
          ? clamp((p.y - 0.46) / 0.67, 0, 1)
          : 0;
      stand.position.set(o.x, o.y + 0.04, 0.5 - clear * 1.52);
      stand.scale.setScalar(1 - clear * 0.5);
      shine.position.set(0, 0.41, -0.22);
      item.position.y = 0.43 + 0.067 * Math.sin(time * 3.7 + i) + f * 0.91;
      item.rotation.y = 0.56 * Math.sin(time * 2.7 + i) + f * 5;
      item.scale.setScalar(1 - f * f);
      halo.scale.setScalar((1 - f) * (1 + 0.12 * Math.sin(time * 5 + i)));
    }
  }
  // Backlit smoke screens sit between islands and thin out as the scope opens.
  const curtain = group();
  const haze = map(128, 128, (ctx, w, h) =>
    paintField(ctx, w, h, (x, y) => {
      const density = noise(x / 24, y / 24) * 0.72 + noise(x / 7, y / 7) * 0.28;
      const falloff = clamp(1.02 - Math.hypot(x - 64, y - 64) / 61, 0, 1);
      return [
        220 + 35 * density,
        89 + density * 95,
        33 + density * 81,
        255 * clamp((density + 0.33) * falloff * 1.65, 0, 1),
      ];
    }),
  );
  for (let j = 0; j < 20; j++) {
    const cloud = new T.Sprite(
      new T.SpriteMaterial({ map: haze, depthWrite: false, transparent: true }),
    );
    curtain.add(cloud);
  }
  const screenFog = group(),
    vapour = map(128, 128, (ctx, w, h) =>
      paintField(ctx, w, h, (x, y) => {
        const n =
          noise(x / 27, y / 27) * 0.62 + noise(x / 10, y / 10) * 0.27 + noise(x / 4, y / 4) * 0.11;
        const a = clamp((1 - Math.hypot(x - 64, y - 64) / 63) * 1.48 + n * 0.55 - 0.28, 0, 1);
        return [155 + n * 83, 171 + n * 74, 176 + n * 73, Math.round(a * a * 255)];
      }),
    );
  for (let i = 0; i < 32; i++)
    screenFog.add(
      new T.Sprite(new T.SpriteMaterial({ map: vapour, transparent: true, depthWrite: false })),
    );
  function smoke(p, time, scope, show) {
    const c = p?.cloud;
    screenFog.visible = !!(show && c && time - c.t < Tide.smokeTime);
    if (!screenFog.visible) return;
    const t = time - c.t,
      size = clamp(0.19 + 4 * t, 0, 1),
      fade = clamp((Tide.smokeTime - t) * 2.65, 0, 1);
    screenFog.position.set(scope ? -c.x : c.x, c.y, scope ? -34.15 : -1.73);
    screenFog.children.forEach((v, i) => {
      const r = val(i, 42),
        u = (val(i, 61) + t * 0.19) % 1;
      const x = ((i % 8) - 3.5) * 0.51 + Math.sin(t * 1.37 + i) * 0.16;
      v.position.set(x * size, (0.15 + 1.53 * u) * size, (r - 0.5) * 0.57);
      v.material.opacity = fade * (scope ? 0.94 : 0.43) * (0.52 + 0.48 * Math.sin(pi * u));
      v.material.rotation = i + t * (r - 0.5) * 0.42;
      v.scale.setScalar(size * (1.9 + r * 0.91 + u * 0.36));
    });
  }
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tracer = rod(
    scene,
    new T.MeshBasicMaterial({ color: 0xff4531, transparent: true, opacity: 0.72 }),
    [0, 0, 0],
    [1, 1, 1],
    0.008,
  );
  const laser = oval(scene, new T.MeshBasicMaterial({ color: 0xff1900 }), 0, 0, 0, 0.048);
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: smokeTex,
      color: 0xff2500,
      depthTest: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(flare);
  const glow = new T.PointLight(0xff820c, 0, 5);
  scene.add(glow);
  // A second camera on the defending beach follows the recorded frame of impact.
  const slug = group();
  const hot = new T.MeshBasicMaterial({ color: 0xfff8cb });
  oval(slug, hot, 0, 0, 0, 0.023, 0.023, 0.072);
  rod(
    slug,
    new T.MeshBasicMaterial({ color: 0xffaa34, transparent: true, opacity: 0.85 }),
    [0, 0, -0.8],
    [0, 0, 0],
    0.0018,
    7,
  );
  const flash = new T.Sprite(
    new T.SpriteMaterial({
      map: smokeTex,
      color: 0xffaf38,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(flash);
  const dustLight = new T.PointLight(0xffaf49, 0, 1.8);
  scene.add(dustLight);
  const sparks = group();
  for (let i = 0; i < 32; i++) {
    const m = box(
      sparks,
      i % 3 ? hot : new T.MeshBasicMaterial({ color: 0xff9d31 }),
      0,
      0,
      0,
      0.009,
      0.009,
      0.08,
    );
    m.castShadow = false;
    const theta = i * 2.39996;
    m.speed = V(Math.cos(theta), Math.sin(theta), 0.4 + val(i, 76)).multiplyScalar(
      0.69 + val(33, i) * 2.1,
    );
  }
  function bulletCam(rep, p, last, fall) {
    const { t, body, wall, progress } = rep;
    const q = clamp(body / 0.53, 0, 1),
      release = q * q * (3 - 2 * q);
    const prone = p.low;
    const followX = prone ? p.x + 0.25 * p.face : p.x - 0.56 * p.face * Math.sin(fall);
    const focusX = mix(last.x, followX, release);
    const focusY = mix(Math.max(0.26, last.y), p.y + (prone ? 0.26 : 0.48), release);
    const angle = p.face * (reduceMotion ? 0.53 : 1.04 - 0.78 * progress);
    const dist =
      (reduceMotion ? 3.25 : 2.33 - 0.56 * clamp(t / 1.2, 0, 1) + release * 1.65) *
      Math.max(1, 0.75 / aspect);
    const aimZ = reduceMotion ? 0 : -0.34 * clamp(1 - t / 1.25, 0, 1);
    camera.fov = (2 * Math.atan(0.385 / Math.min(1, Math.max(0.75, aspect))) * 180) / pi;
    camera.position.set(
      focusX + dist * Math.sin(angle),
      focusY + 0.27 + release * 0.59,
      aimZ + dist * Math.cos(angle),
    );
    camera.lookAt(focusX, focusY, aimZ);
    slug.visible = body < 0;
    const z = -0.1 + (0.9 * (t - Tide.reel.impact)) / (Tide.reel.impact - Tide.reel.breach);
    slug.position.set(last.x, last.y, z);
    flash.visible = t < Tide.reel.impact + 0.24;
    flash.position.set(last.x, last.y, body < 0 ? z + 0.02 : 0.19);
    const bright = body < 0 ? 0.29 : Math.max(0, 1 - body / 0.065);
    flash.scale.setScalar(body < 0 ? 0.27 : 0.84 * bright);
    flash.material.opacity = bright;
    dustLight.position.set(last.x, last.y, body < 0 ? z : 0.32);
    dustLight.intensity = bright * (body < 0 ? 0.86 : 3.3);
    const chips = body < 0 && last.through;
    const dt = chips ? wall : body;
    sparks.visible = dt >= 0 && dt < 0.32;
    sparks.position.set(last.x, last.y, chips ? -0.8 : 0.18);
    if (sparks.visible)
      for (const m of sparks.children) {
        m.position.copy(m.speed).multiplyScalar(dt);
        m.position.y -= 2.2 * dt * dt;
        m.quaternion.setFromUnitVectors(V(0, 0, 1), m.speed.clone().normalize());
        m.scale.z = 0.085 * (1 - dt / 0.32);
      }
  }
  let width,
    height,
    aspect,
    frameTime = 0,
    slow = 0,
    quality = 1;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    aspect = width / height;
    renderer.setPixelRatio(
      Math.min(1.7, devicePixelRatio, 1536 / Math.max(width, height)) * quality,
    );
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
  }
  resize();
  window.addEventListener("resize", resize);
  const aimScale = (zoom) => Math.min(width, height) * (zoom ? 0.159 : 0.0605);
  let lastKey = "",
    lastLight = -1;
  const fill = new T.DirectionalLight(0xfff6e5, 1.9);
  fill.position.set(-2, 3, 4);
  scene.add(fill);
  function render(g, me, aim, t, zoom, skin, preview) {
    if (g && g.phase !== "end") {
      slow = t - frameTime > 0.046 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 14 && quality > 0.7) {
        quality *= 0.8;
        slow = 0;
        resize();
      }
    } else if (!g && quality !== 1) {
      quality = 1;
      resize();
    }
    frameTime = t;
    const rep = Tide.replay(g);
    const menu = !g,
      hide = g?.phase === "hide",
      sniper = !menu && me === g.a,
      scope =
        !rep &&
        sniper &&
        (g.phase === "shoot" ||
          (g.phase === "review" &&
            g.last &&
            (g.last.list.length || g.last.damage) &&
            g.t - g.last.t < 1.85)),
      review = g?.phase === "review" || g?.phase === "end",
      over = menu || (sniper && hide),
      defence = !over && !scope;
    const p = menu ? null : g.players[1 - g.a];
    const close = aspect < 0.85;
    const last = g?.last,
      age = rep ? (last.through ? rep.wall : rep.body) : last ? g.t - last.t : 9;
    let fall = 0;
    slug.visible = flash.visible = sparks.visible = false;
    dustLight.intensity = 0;
    const recoil = age < 0.28 ? Math.sin(11 * age) * Math.exp(-age * 10) * 0.19 : 0;
    curtain.visible = hide;
    if (hide) {
      const f = clamp(g.left * 2.7, 0, 1);
      curtain.position.z = sniper ? -32.8 : -4.8;
      curtain.children.forEach((v, i) => {
        const u = (t * 0.31 + val(i, 28)) % 1;
        v.position.set(
          ((i % 10) - 4.5) * 1.46 + Math.sin(t + i) * 0.32,
          0.15 + u * 1.45,
          -val(i, 31),
        );
        v.scale.set(6 + u * 1.2, 4.6 + u * 2.4, 1);
        v.material.rotation = t * 0.11 + i;
        v.material.opacity = (sniper ? 0.96 : 0.61) * f * (0.65 + 0.35 * Math.sin(pi * u));
      });
    }
    smoke(p, g?.t, scope, !review && !hide);
    hero.wear(menu ? skin : g.players[g.a].kit.skin);
    defender.wear(p?.kit.skin);
    fill.visible = !!preview;
    hero.root.visible = !scope && !rep;
    defender.root.visible = !over && !(scope && !review && (p.concealed || Tide.obscured(p, g.t)));
    const stand = { x: 0, walk: 0, vel: 0, face: 1, low: false };
    if (hero.root.visible) {
      hero.update(stand, menu);
      hero.head.rotation.y = -0.23 + 0.065 * Math.sin(t * 0.81);
      hero.vest.rotation.z = -0.13;
      hero.head.position.x = 0.084;
      hero.gun.position.set(0.475, 1.108, 0.066);
      hero.gun.rotation.z = 0.07;
      hero.root.rotation.y = over ? (menu ? (close ? 2.36 : 2.48) : 1.55) : pi * 1.5;
      if (menu) {
        hero.head.rotation.y = -0.12;
        hero.gun.position.set(0.475, 1.176, 0.006);
        hero.gun.rotation.z = 0.082;
      }
      hero.root.position.set(
        over ? 0 : 0.1,
        Math.sin(t * 1.8) * 0.008,
        over ? (menu ? 0 : -1.6) : -33.6,
      );
    }
    if (defender.root.visible) {
      const response = rep ? Math.max(0, rep.body) : age;
      const drop =
        review && last?.damage && !p.hp && !p.low ? clamp((response - 0.07) / 0.4, 0, 1) : 0;
      defender.update(rep?.pose || p, false, drop);
      if (scope) {
        defender.root.rotation.y = pi;
        defender.root.position.z = -36;
      }
      if (!review && last?.damage && age < 0.27) {
        const flinch = Math.sin((age * Math.PI) / 0.27);
        defender.vest.rotation.z += 0.105 * flinch * p.face;
        defender.head.rotation.z += 0.14 * flinch * p.face;
      }
      if (review && last?.damage) {
        const k = clamp(response * (rep ? 2.16 : 3.4), 0, 1);
        fall = p.low ? 0 : p.hp ? Math.sin(k * pi) * 0.18 : 1.536 * k * k * (2 - k);
        const angle = fall * p.face;
        defender.root.rotation.z = angle;
        defender.root.position.x = (scope ? -1 : 1) * p.x * (1 - Math.cos(angle));
        defender.root.position.y = -p.x * Math.sin(angle) + 0.19 * Math.sin(fall);
        if (p.low) defender.root.position.y = -0.065 * k;
        if (!p.hp) {
          defender.head.rotation.z += p.face * 0.35 * Math.sin(k * pi);
          defender.root.position.z += (scope ? -1 : 1) * 0.18 * k;
        }
      }
    }
    if (defender.root.visible) defender.root.position.y += (rep?.pose || p).y;
    near.base.visible = defence;
    far.base.visible = true;
    firingPoint.visible = over;
    if (defence) rebuild(near, p, rep ? last.t + rep.wall : g.t, rep?.pose || p);
    rebuild(far, menu ? null : scope || (sniper && hide) ? p : g.players[g.a], g?.t || 0);
    supplies.visible = defence && !sniper && !review;
    if (supplies.visible) loot(p, g.t);
    if (over) {
      camera.fov = menu ? (close ? 48 : 41) : 51;
      const z = menu ? (close ? 1.94 : 1.74) : 0.36;
      const center = menu ? (close ? -0.114 : -0.31 * aspect) : -0.27;
      camera.position.set(center, menu ? 1.3 : 1.52, z);
      camera.lookAt(center, menu ? (close ? 2.36 : -0.49) : -1.9, -25);
    } else if (scope) {
      const pulse =
        !reduceMotion &&
        last?.list.length &&
        Math.abs(aim.x - last.x) < 0.14 &&
        Math.abs(aim.y - last.y) < 0.14
          ? clamp(age * 5, 0, 1) * clamp((1.02 - age) * 3.1, 0, 1)
          : 0;
      const scale = aimScale(zoom) * (1 + pulse * (zoom ? 0.24 : 1.04));
      camera.fov = (2 * Math.atan(height / (2 * scale * 36)) * 180) / pi;
      const ax = -mix(aim.x, last?.x ?? aim.x, pulse),
        ay = mix(aim.y, Math.max(0.69, last?.y || 0), pulse) + recoil;
      camera.position.set(ax, ay, 0);
      camera.lookAt(ax, ay, -36);
      if (review && last.damage && !reduceMotion) {
        // Narrow first, then dolly through the breach to the impact point.
        const u = clamp((age - (last.hit === "fuel" ? 0.52 : 0.032)) / 0.54, 0, 1);
        const f = u * u * (3 - 2 * u);
        const z = 31.75 * f;
        const tx = -mix(last.x, p.x, f),
          ty = mix(last.y, p.y + (p.low ? 0.46 : 0.93), f);
        camera.fov = mix(camera.fov, close ? 50 : 34, f * f * f * f);
        camera.position.set(tx, ty + 0.61 * f, -z);
        camera.lookAt(tx, ty, -36);
      } else if (review && last.list.length) {
        camera.fov = (2 * Math.atan(height / (2 * aimScale(true) * 36)) * 180) / pi;
        camera.position.set(-last.x, Math.max(0.8, last.y), 0);
        camera.lookAt(-last.x, Math.max(0.8, last.y), -36);
      }
    } else {
      const dist = clamp(3.76 / aspect, p.tower ? 6.65 : 4.05, 9.3);
      camera.fov = close ? 50 : 47;
      const focus = p.x * (close ? 0.97 : 0.91);
      const lift = (p.tower ? 0.77 + p.y * 0.33 : 0) - (close ? 0.54 : 0.68);
      camera.position.set(focus, 2.1 + dist * 0.09 + lift, dist);
      camera.lookAt(focus * 0.98, 1.43 + lift, -0.11);
    }
    if (preview) {
      hero.root.rotation.y = preview.angle + 0.045 * Math.sin(t * 0.92);
      const side = Math.cos(hero.root.rotation.y);
      hero.root.position.set(-0.35 * side, 0, 0);
      const f = 3.45;
      camera.position.set(0, 1.25, f);
      camera.lookAt(0, 0.88, 0);
      const pixels = Math.min(preview.h / 2.01, preview.w / (1.85 + Math.abs(side) * 0.53));
      camera.fov = (2 * Math.atan(height / (2 * pixels * f)) * 180) / pi;
      camera.setViewOffset(
        width,
        height,
        width / 2 - preview.x,
        height / 2 - preview.y,
        width,
        height,
      );
    } else if (camera.view?.enabled) camera.clearViewOffset();
    if (rep) bulletCam(rep, p, last, fall);
    if (!rep && !reduceMotion && last?.list.length && age < 0.52) {
      const shake = (1 - age / 0.52) ** 2 * (last.hit === "fuel" ? 0.109 : 0.049);
      camera.position.x += Math.cos(age * 90) * shake;
      camera.position.y += Math.sin(age * 124) * shake;
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const skyYaw = rep
      ? Math.atan2(camera.position.x - mix(last.x, p.x, rep.progress), camera.position.z)
      : 0;
    sky.rotation.y = skyYaw;
    sky.position.set(
      camera.position.x - 139 * Math.sin(skyYaw),
      42.9 + camera.position.y,
      rep ? camera.position.z - 139 * Math.cos(skyYaw) : -152,
    );
    water.material.uniforms.t.value = t;
    const lightZ = scope ? -36 : 0;
    if (lightZ !== lastLight) {
      sun.position.set(6, 10, lightZ - 8);
      sun.target.position.set(0, 0, lightZ);
      sun.target.updateMatrixWorld();
      lastLight = lightZ;
    }
    tracer.visible = laser.visible = flare.visible = defence && g.phase === "shoot" && g.cd < 0.31;
    if (tracer.visible) {
      const [x, y] = g.aim;
      between(tracer, [0, 1.38, -34], [x, y, 0.15]);
      laser.position.set(x, y, 0.23);
      flare.position.copy(laser.position);
      flare.scale.setScalar(0.36 + 0.09 * Math.sin(t * 18));
    }
    // Reconstruct the same burst on each client from the shot index.
    const key =
      (rep ? (age < 0 ? "rewind" : "replay") : scope ? "F" : "N") +
      ":" +
      g?.turn +
      ":" +
      last?.id +
      ":" +
      !g;
    if (lastKey !== key) {
      lastKey = key;
      const walls = p?.walls;
      for (let j = 0; j < parts.length; j++) {
        const m = parts[j];
        m.visible = false;
        if (!last || !last.list.length || age < 0 || age > 1.8) continue;
        const w = walls[last.list[j % last.list.length]];
        const a = val(j, last.id),
          b = val(last.id, j),
          c = val(j * 3, 2);
        m.start = V(w.x + (a - 0.5) * 0.51, w.y + (b - 0.5) * 0.36, -1);
        m.vel = V((a - 0.5) * 4, 1.5 + c * 3, (b - 0.5) * 4);
        m.material = w.k === "wood" ? wood : w.k === "fuel" ? red : stone;
        m.scale.set(0.06 + c * 0.18, 0.05 + a * 0.12, 0.07 + b * 0.09);
        m.visible = true;
      }
    }
    for (const m of parts)
      if (m.visible) {
        if (age >= 1.8) {
          m.visible = false;
          continue;
        }
        m.position.copy(m.start).addScaledVector(m.vel, age);
        m.position.y = Math.max(0.083, m.position.y - 5.8 * age * age);
        if (scope) {
          m.position.x *= -1;
          m.position.z = -36 - m.position.z;
        }
        m.rotation.set(Math.min(age, 0.68) * m.vel.x * 6, m.vel.y * age, 1.4);
        m.scale.multiplyScalar(age > 1.44 ? 0.83 : 1);
      }
    const landed = last?.slabs?.length && age > 0.59 && age < 1.43;
    const boom = last?.hit === "fuel",
      dust = !!landed || (age >= 0 && age < 0.67 && last?.hit !== "miss");
    glow.intensity = dust && boom ? 145 * Math.max(0, 1 - 3 * age) : 0;
    if (dust) glow.position.set(scope ? -last.x : last.x, last.y, scope ? -34.15 : -0.35);
    for (let j = 0; j < mist.length; j++) {
      let m = mist[j];
      m.visible = dust;
      if (!dust) continue;
      if (landed) {
        const slab = last.slabs[j % last.slabs.length],
          u = (age - 0.59) / 0.84;
        const x = slab.x - slab.dir * (0.07 + val(j, 44) * 1.67) + (val(j, 31) - 0.5) * u;
        m.position.set(scope ? -x : x, 0.097 + val(j, 54) * u * 0.65, scope ? -34.4 : -0.47);
        m.material.color.set(0xdac6a6);
        m.scale.setScalar(0.24 + u * 1.31);
        m.material.opacity = 0.58 * (1 - u);
        continue;
      }
      const size = boom ? 2.5 : last.list.length ? 1 : 0.46;
      let x = last.x + (val(j, 23) - 0.5) * size * age * 4,
        y = last.y + age * val(j, 42) * size * 1.85;
      m.position.set(scope ? -x : x, y, scope ? -34.6 : -0.44);
      m.scale.setScalar((0.19 + age * 1.9) * size);
      m.material.opacity = (rep ? 0.23 : 0.65) * (1 - age / 0.67);
      m.material.color.set(
        boom && age < 0.29
          ? j % 2
            ? 0xffba24
            : 0xff5311
          : boom
            ? 0x594634
            : last.damage
              ? 0xf9e999
              : 0xd9c298,
      );
    }
    renderer.render(scene, camera);
  }
  return { render, aimScale };
}
