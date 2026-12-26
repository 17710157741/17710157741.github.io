const World = (() => {
  const T = THREE,
    { river, slope, clamp, banks, obstacle } = Rapids;
  const canvas = document.querySelector("canvas"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 125);
  const sky = new T.HemisphereLight(0xfffcf5, 0xffdbed, 1.93),
    sun = new T.DirectionalLight(0xfff5dc, 2.13);
  sun.position.set(-5, 9, 5);
  scene.add(sky, sun);
  const mats = new Map(),
    shapes = new Map(),
    v = (...p) => new T.Vector3(...p);
  function group(parent = scene, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function mat(color) {
    if (!mats.has(color)) mats.set(color, new T.MeshLambertMaterial({ color }));
    return mats.get(color);
  }
  function shape(key, create) {
    if (!shapes.has(key)) shapes.set(key, create());
    return shapes.get(key);
  }
  function mesh(p, geometry, color, x, y, z, a = 1, b = 1, d = 1) {
    const m = new T.Mesh(geometry, color.isMaterial ? color : mat(color));
    m.position.set(x, y, z);
    m.scale.set(a, b, d);
    p.add(m);
    return m;
  }
  const ball = (p, color, x, y, z, a, b = a, d = a, n = 12) =>
    mesh(
      p,
      shape("s" + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.7))),
      color,
      x,
      y,
      z,
      a,
      b,
      d,
    );
  const box = (p, color, x, y, z, a, b, d) =>
    mesh(
      p,
      shape("cube", () => new T.BoxGeometry()),
      color,
      x,
      y,
      z,
      a,
      b,
      d,
    );
  const tube = (p, color, x, y, z, r, h, k = 1, n = 14) =>
    mesh(
      p,
      shape("c" + n + ":" + k, () => new T.CylinderGeometry(k, 1, 1, n)),
      color,
      x,
      y,
      z,
      r,
      h,
      r,
    );
  function ring(p, color, x, y, z, r, thick, u = 24) {
    const m = mesh(
      p,
      shape("t" + thick / r + ":" + u, () => new T.TorusGeometry(1, thick / r, 10, u)),
      color,
      x,
      y,
      z,
      r,
      r,
      r,
    );
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function rod(p, color, start, end, r, k = 1, n = 10) {
    const a = v(...start),
      b = v(...end),
      mid = a.clone().lerp(b, 0.5),
      axis = b.sub(a);
    const m = tube(p, color, ...mid.toArray(), r, axis.length(), k, n);
    m.quaternion.setFromUnitVectors(v(0, 1, 0), axis.normalize());
    return m;
  }
  const mergedMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Batch the rigid parts of a prop into a single draw call. Animated pivots remain independent.
  function bake(g) {
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert(),
      xyz = [],
      normal = [],
      rgb = [],
      idx = [];
    const pt = v(),
      mx = new T.Matrix4(),
      nm = new T.Matrix3();
    g.traverse((m) => {
      if (!m.isMesh) return;
      const geo = m.geometry,
        { position, normal: n } = geo.attributes,
        offset = xyz.length / 3,
        co = m.material.color;
      mx.multiplyMatrices(inv, m.matrixWorld);
      nm.getNormalMatrix(mx);
      for (let i = 0; i < position.count; i++) {
        pt.fromBufferAttribute(position, i).applyMatrix4(mx);
        xyz.push(pt.x, pt.y, pt.z);
        pt.fromBufferAttribute(n, i).applyNormalMatrix(nm);
        normal.push(pt.x, pt.y, pt.z);
        rgb.push(co.r, co.g, co.b);
      }
      if (geo.index) for (const i of geo.index.array) idx.push(i + offset);
      else for (let i = 0; i < position.count; i++) idx.push(offset + i);
    });
    const geo = new T.BufferGeometry();
    for (const [name, arr] of [
      ["position", xyz],
      ["color", rgb],
      ["normal", normal],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
    geo.setIndex(idx);
    geo.userData.baked = true;
    g.clear();
    mesh(g, geo, mergedMat, 0, 0, 0);
    return g;
  }
  const lemon = 0xffcd24,
    ivory = 0xfff5d6,
    orange = 0xff8a21,
    red = 0xf14044,
    dark = 0x20243d,
    blue = 0x12528e,
    mint = 0x22edbf;
  const boat = group(),
    raft = group(boat),
    body = group(boat, 0, 0.43, 0.01),
    head = group(body, 0, 0.96, -0.24),
    tail = group(body, 0, 0.44, 0.55);
  function mascot() {
    const fur = 0xf89531,
      cream = 0xfff3cf,
      ginger = 0xc7642a;
    ring(raft, 0xf16a17, 0, 0.25, 0, 0.9, 0.293, 48);
    ring(raft, lemon, 0, 0.365, 0, 0.89, 0.32, 48);
    tube(raft, 0x24b8c5, 0, 0.23, 0, 0.86, 0.29);
    ring(raft, ivory, 0, 0.255, 0, 1.175, 0.031, 48);
    for (let i = 0; i < 4; i++) {
      let a = Math.PI * 0.25 + (i * Math.PI) / 2;
      const b = group(raft);
      b.rotation.y = a;
      const seg = mesh(
        b,
        shape("band", () => new T.TorusGeometry(0.89, 0.328, 14, 9, 0.48)),
        ivory,
        0,
        0.365,
        0,
      );
      seg.rotation.x = Math.PI / 2;
      seg.rotateZ(-0.24);
      const handle = group(b, 0.9, 0.695, 0);
      rod(handle, blue, [0, 0, -0.17], [0, 0.105, -0.14], 0.053);
      rod(handle, blue, [0, 0, 0.17], [0, 0.105, 0.14], 0.053);
      rod(handle, blue, [0, 0.105, -0.14], [0, 0.105, 0.14], 0.055);
    }
    bake(raft);
    const torso = group(body);
    ball(torso, fur, 0, 0.49, 0.042, 0.6, 0.607, 0.645, 20);
    ball(torso, cream, 0, 0.415, -0.234, 0.538, 0.52, 0.486, 20);
    for (const i of [-1, 1]) {
      ball(torso, fur, i * 0.53, 0.46, -0.26, 0.205, 0.211, 0.432, 16).rotation.x = 0.32;
      ball(torso, cream, i * 0.55, 0.36, -0.61, 0.189, 0.173, 0.205);
      ball(torso, cream, i * 0.415, 0.28, 0.45, 0.217, 0.132, 0.24);
    }
    ring(torso, 0xff382e, 0, 0.838, -0.045, 0.551, 0.113, 28);
    for (const i of [-1, 1])
      ball(torso, red, i * 0.13, 0.805, 0.64, 0.115, 0.098, 0.275).rotation.y = i * 0.44;
    bake(torso);
    // Curled tail and a white tip.
    for (let j = 0; j < 9; j++) {
      const a = j * 0.34 - 0.74;
      ball(
        tail,
        j < 6 ? fur : cream,
        0.26 * Math.cos(a) - 0.17,
        0.23 * Math.sin(a) + 0.21,
        0.19 + j * 0.014,
        0.143 - j * 0.005,
        undefined,
        undefined,
        10,
      );
    }
    bake(tail);
    ball(head, fur, 0, 0.46, 0, 0.837, 0.722, 0.746, 28);
    for (const i of [-1, 1]) {
      const ear = group(head, i * 0.525, 1, 0.02);
      ear.rotation.z = -i * 0.36;
      tube(ear, fur, 0, 0.064, 0, 0.323, 0.59, 0.22, 14);
      ball(ear, fur, 0, 0.346, 0, 0.083);
      tube(ear, 0xed7765, 0, 0.096, -0.102, 0.213, 0.445, 0.07).scale.z = 0.114;
      ball(head, cream, i * 0.27, 0.228, -0.439, 0.49, 0.304, 0.325, 20);
      ball(head, 0xf47d55, i * 0.535, 0.284, -0.557, 0.139, 0.074, 0.046);
      ball(head, dark, i * 0.347, 0.492, -0.672, 0.085, 0.118, 0.053, 16);
      ball(head, 0xffffff, i * 0.368, 0.53, -0.717, 0.03);
      ball(head, cream, i * 0.368, 0.689, -0.626, 0.098, 0.048, 0.045).rotation.z = i * 0.22;
    }
    ball(head, dark, 0, 0.183, -0.74, 0.178, 0.133, 0.056, 16);
    ball(head, 0xfe657e, 0, 0.117, -0.794, 0.104, 0.123, 0.051, 16);
    for (const i of [-1, 1]) ball(head, cream, 0.127 * i, 0.299, -0.682, 0.193, 0.129, 0.143, 18);
    ball(head, dark, 0, 0.38, -0.788, 0.124, 0.084, 0.093, 16);
    ball(head, 0x8e8190, -0.03, 0.41, -0.872, 0.035, 0.016, 0.009);
    const goggles = group(head, 0, 0.904, -0.542);
    goggles.rotation.x = 0.52;
    for (const i of [-1, 1]) {
      ball(goggles, 0x104770, i * 0.262, 0, 0, 0.297, 0.21, 0.115, 20);
      ball(goggles, 0x20dbe4, i * 0.262, 0.005, -0.05, 0.244, 0.16, 0.09, 18);
      ball(goggles, 0xeaffff, i * 0.26 - 0.062, 0.061, -0.133, 0.096, 0.026, 0.014).rotation.z =
        -0.42;
    }
    const strap = mesh(
      head,
      shape("strap", () => new T.TorusGeometry(0.773, 0.061, 9, 38, Math.PI * 1.35)),
      0x186095,
      0,
      0.766,
      0,
    );
    strap.scale.y = 0.891;
    strap.rotation.x = Math.PI / 2 + 0.11;
    strap.rotateZ(-0.175 * Math.PI);
    bake(head);
  }
  mascot();
  let root,
    parts = [],
    items = [],
    water,
    level,
    seed,
    menu = true,
    aspect = 1;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function leaf(p, x, y, z, angle, length, width, height, col) {
    const arm = group(p, x, y, z);
    arm.rotation.y = angle;
    const m = mesh(
      arm,
      shape("leaf", () => {
        const g = new T.BufferGeometry();
        g.setAttribute(
          "position",
          new T.Float32BufferAttribute(
            [
              0, 0, 0, 0.41, 0.42, -0.22, 0.47, 0.54, 0, 0.41, 0.42, 0.22, 0.79, 0.32, -0.13, 0.79,
              0.4, 0, 0.79, 0.32, 0.13, 1, 0, 0,
            ],
            3,
          ),
        );
        g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 4, 2, 5, 2, 3, 5, 5, 3, 6, 4, 5, 7, 5, 6, 7]);
        g.computeVertexNormals();
        return g;
      }),
      col,
      0,
      0,
      0,
      length,
      height,
      width,
    );
    return m;
  }
  function palm(p, x, y, z, size, tilt) {
    const g = group(p, x, y, z);
    g.scale.setScalar(size);
    let last = [0, 0, 0];
    for (let j = 1; j <= 6; j++) {
      const next = [(tilt * j * j) / 36, j * 0.69, 0];
      rod(g, j % 2 ? 0xa05636 : 0xc2723c, last, next, 0.245 - j * 0.012, 0.82, 8);
      last = next;
    }
    for (let a = 0; a < 9; a++)
      leaf(
        g,
        ...last,
        a * 2.4,
        2 + rand() * 1.04,
        2.34,
        1.05 + rand() * 1.6,
        [0x39b956, 0x81d630, 0x12a76b][a % 3],
      );
    for (let i = -1; i < 2; i++)
      ball(g, 0x8e4924, tilt + i * 0.255, 4.08, 0.24, 0.21, 0.255, 0.21, 7);
  }
  function bush(g, x, y, z) {
    for (let a = 0; a < 6; a++)
      leaf(g, x, y, z, a * 2.4, 1.06, 1.6, 0.7 + rand() * 1.4, a % 2 ? 0x1dbc81 : 0x5bcf35);
    if (rand() < 0.69) {
      const c = rand() < 0.5 ? 0xff4672 : 0xff9e12;
      for (let j = 0; j < 5; j++)
        ball(
          g,
          c,
          x + Math.cos(j * 1.257) * 0.23,
          y + 0.8 + Math.sin(j * 1.257) * 0.23,
          z,
          0.174,
          0.165,
          0.111,
          7,
        );
      ball(g, lemon, x, y + 0.82, z + 0.093, 0.166, 0.166, 0.166, 7);
    }
  }
  // Each region has its own skyline, shoreline and river palette.
  const biomes = [
    null,
    [0x68bbdf, 0xeaffff, 0x679fd2, 0xecfcff, 0xd4efff, 0x188cbe, 0x65eaff],
    [0xd26837, 0xffac20, 0xa54436, 0xff7629, 0xffdb9e, 0x148797, 0x74edba],
    [0x52519a, 0x7667d9, 0x303076, 0xdb59fc, 0x8687e5, 0x1440ac, 0x22efe3],
    [0x5d4460, 0x302336, 0x59344b, 0xff6023, 0xffb572, 0x0e657c, 0x58dad0],
  ];
  function landmark(g, x, y, z, area, side) {
    const h = 1.6 + rand() * 2.2;
    if (area === 1) {
      tube(g, 0x195d70, x, y + h * 0.33, z, 0.18, h * 0.75);
      for (let j = 0; j < 3; j++) {
        tube(g, 0x278aaa, x, y + h * (0.38 + j * 0.22), z, h * (0.36 - j * 0.055), h * 0.51, 0, 8);
        tube(g, 0xe9fbff, x, y + h * (0.46 + j * 0.22), z, h * (0.31 - j * 0.05), h * 0.43, 0, 8);
      }
    } else if (area === 2) {
      tube(g, 0x72393b, x, y + h * 0.37, z, 0.22, h * 0.88);
      for (let i = 0; i < 5; i++)
        ball(
          g,
          [0xf54822, 0xff7814, 0xffbf22][i % 3],
          x + Math.cos(i * 2) * 0.86,
          y + h * 0.81 + i * 0.27,
          z + Math.sin(i * 2) * 0.82,
          1.34,
          0.9,
          1.32,
          8,
        );
      const ox = x - side * 1.52;
      rod(g, dark, [x, y + h * 0.69, z], [ox, y + h * 0.69, z], 0.05);
      ball(g, red, ox, y + h * 0.69 - 0.56, z, 0.42, 0.57, 0.42);
      for (const dy of [-1.06, -0.1]) tube(g, lemon, ox, y + h * 0.69 + dy, z, 0.29, 0.12);
      tube(g, red, ox, y + h * 0.69 - 1.3, z, 0.06, 0.42);
    } else if (area === 3) {
      const col = rand() < 0.52 ? 0xff47b7 : 0x32efed;
      tube(g, 0xe6c6ff, x, y + h * 0.41, z, 0.35, h * 0.88, 0.72, 10);
      ball(g, col, x, y + h * 0.84, z, 1.58, 0.85, 1.58);
      ring(g, 0xfef1ff, x, y + h * 0.8, z, 1.5, 0.087);
      for (let a = 0; a < 6; a++)
        ball(
          g,
          ivory,
          x + Math.sin(a * 1.05) * 1.24,
          y + h * 0.84 + 0.49,
          z + Math.cos(a * 1.05) * 1.24,
          0.21,
          0.16,
          0.21,
          7,
        );
    } else {
      for (let j = -1; j < 2; j++) {
        const a = h * (0.55 + rand() * 0.65);
        tube(g, 0x412b46, x, y + a * 0.5, z + j * 0.96, 0.79, a, 0.8, 6);
        tube(g, 0xff5616, x, y + a, z + j * 0.96, 0.64, 0.19, 1, 6);
        ball(g, lemon, x, y + a + 0.55 + rand(), z + j * 0.96, 0.12, 0.19, 0.12, 6);
      }
    }
  }
  function terrain(start, end, index) {
    const g = group(root),
      palette = biomes[level.region],
      ground = palette?.[0] ?? [0xffb464, 0xff8877, 0x70ccab][index];
    for (let s of [-1, 1]) {
      for (let d = start; d < end; d += 2) {
        const point = (d, a) => [river(level, d) + s * a, -d];
        const [x, z] = point(d + 1, banks + 0.34);
        const [x1, z1] = point(d, banks + 0.34),
          [x2, z2] = point(d + 2, banks + 0.34);
        const len = Math.hypot(x2 - x1, 2);
        const angle = -Math.atan((x2 - x1) / 2);
        const ridge = group(g, (x1 + x2) / 2, 0.05, z);
        ridge.rotation.y = angle;
        box(ridge, ground, s * 4.85, -0.59, 0, 10.28, 1.72, len + 1.6);
        box(ridge, palette?.[1] ?? 0xffdf8f, s * 0.43, 0.21, 0, 1.37, 0.56, len + 0.38);
        rod(g, d % 4 ? ivory : 0xff593f, [x1, 0.45, z1], [x2, 0.45, z2], 0.247, 1, 10);
        if (d % 4 === 0) {
          const h = 1.2 + rand() * 2.75;
          tube(g, ground, x + s * 5, h * 0.25, z, 3.54, h, 1, 8);
          tube(
            g,
            palette?.[1] ?? (index === 1 ? 0xffc241 : 0x83d830),
            x + s * 5,
            h * 0.75,
            z,
            3.69,
            0.49,
            0.96,
            8,
          );
          if (palette) landmark(g, x + s * 3, h * 0.75, z, level.region, s);
          else {
            if (rand() < 0.64)
              palm(g, x + s * 3, h * 0.75, z, 0.63 + rand() * 0.63, -s * (0.47 + rand() * 1.4));
            bush(g, x + s * 1.4, 0.51, z);
          }
          const hill = 2.6 + rand() * 6.4;
          tube(
            g,
            palette?.[2] ?? (index === 2 ? 0x289e90 : 0xff9461),
            x + s * 12,
            hill * 0.38,
            z,
            5,
            hill,
            0.77,
            9,
          );
          ball(g, palette?.[3] ?? 0x34bf6b, x + s * 12, hill * 0.87, z, 4.14, 1.2, 4.14, 9);
          if (!palette && rand() < 0.52) bush(g, x + s * 0.95, 0.48, z - 1.6);
        } else if (rand() < 0.43) {
          ball(g, palette?.[1] ?? 0xffe6ac, x + s * 0.88, 0.58, z, 0.63, 0.49, 0.46, 7);
        }
      }
    }
    bake(g);
    parts.push({ g, start, end });
  }
  function makeWater() {
    // River coordinates stay in world units so bends, foam and speed lines agree.
    const geo = new T.BufferGeometry(),
      pts = [],
      uv = [],
      indices = [];
    for (let d = -28, i = 0; d <= level.len + 50; d++, i++) {
      for (const s of [-1, 1]) {
        pts.push(river(level, d) + s * 6.86, 0, -d);
        uv.push(s * 6.86, d);
      }
      if (i) {
        const k = i * 2;
        indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.userData.baked = true;
    const palette = biomes[level.region];
    const rgb = (hex) => new T.Color(hex).convertLinearToSRGB();
    const shader = new T.ShaderMaterial({
      uniforms: {
        clock: { value: 0 },
        deep: { value: rgb(palette?.[5] ?? (level.seed === 699 ? 0x05b0c2 : 0x04a3e6)) },
        shallow: { value: rgb(palette?.[6] ?? 0x2eebe3) },
        haze: { value: rgb(palette?.[4] ?? 0xcaf0fa) },
      },
      vertexShader: `varying vec2 p;varying float dist; void main(){p=uv;vec4 a=modelViewMatrix*vec4(position,1.);dist=-a.z;gl_Position=projectionMatrix*a;}`,
      fragmentShader: `
 uniform float clock;uniform vec3 deep,shallow,haze;varying vec2 p;varying float dist;
 void main(){
 float x=p.x,y=p.y,t=clock;
 float f=sin(y*4.1+t*1.4+sin(x*2.65-y*.74))+sin(x*3.6+.7*t+sin(y*3.2))+sin(7.*y+t+sin(2.6*x));
 float k=abs(x)+.066*f;
 vec3 col=mix(deep,shallow,smoothstep(.2,6.1,k)*.89+.08*sin(.63*y+1.9*x+t)+.042*f);
 col+=.115*(1.-smoothstep(.02,.16,abs(f-.3)))*smoothstep(.1,.76,sin(.73*y-1.2*x+t));
 col=mix(col,vec3(.86,1.,1.),smoothstep(2.39,2.8,f)*.92+smoothstep(5.62,5.83,k)*.9);
 gl_FragColor=vec4(mix(col,haze,smoothstep(18.,68.,dist)),1.);
 }`,
    });
    water = mesh(root, geo, shader, 0, 0, 0);
  }

  function arch(g, finish) {
    for (let side of [-1, 1]) {
      const x = side * 5.45;
      tube(g, blue, x, 2.52, 0, 0.19, 5.25);
      for (let j = 0; j < 4; j++) tube(g, ivory, x, 1.22 + j, 0, 0.202, 0.42);
      tube(g, red, x, 0.42, 0, 0.47, 0.74);
      ball(g, lemon, x, 5.33, 0, 0.39);
    }
    box(g, finish ? red : mint, 0, 4.78, 0, 11.02, 1.2, 0.39);
    if (finish) {
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 2; j++)
          box(
            g,
            (i + j) % 2 ? ivory : dark,
            (i - 9.5) * 0.54,
            4.52 + j * 0.54,
            0.21,
            0.54,
            0.54,
            0.068,
          );
    } else {
      for (let i = -5; i <= 5; i++) {
        const a = group(g, i * 0.93, 4.86, 0.224);
        for (let j of [-1, 1])
          box(a, ivory, j * 0.147, 0, 0, 0.195, 0.57, 0.084).rotation.z = j * 0.67;
      }
    }
    for (let i = 0; i < 20; i++)
      box(g, finish ? (i % 2 ? ivory : dark) : mint, (i - 9.5) * 0.54, 0.032, 0, 0.49, 0.038, 0.62);
    bake(g);
  }
  function bumper(g) {
    tube(g, 0xb63768, 0, 0.546, 0, 1.01, 1.2, 0.9);
    tube(g, red, 0, 1.12, 0, 0.99, 0.47);
    tube(g, 0xff8826, 0, 1.38, 0, 0.75, 0.16);
    ring(g, ivory, 0, 0.82, 0, 0.943, 0.087);
    for (let j = 0; j < 9; j++) {
      const h = group(g);
      h.rotation.y = (j * Math.PI * 2) / 9;
      rod(h, ivory, [0.97, 0.45, 0], [1.26, 0.45, 0], 0.154, 0.025, 7);
    }
    for (let j of [-1, 1])
      box(g, ivory, 0, 1.467, 0, 0.99, 0.055, 0.22).rotation.y = (j * Math.PI) / 4;
  }
  // Three stacked coils and a curled tip. Use the same model for the flying splat.
  function poop(m) {
    const cocoa = 0x8c411c;
    ball(m, 0x632811, 0, 0.28, 0, 1.52, 0.56, 1.27, 24);
    ball(m, cocoa, 0, 0.54, 0, 1.49, 0.56, 1.25, 24).rotation.z = 0.075;
    ball(m, 0xa65223, -0.05, 1.14, 0, 1.21, 0.55, 1.06, 22).rotation.z = -0.08;
    ball(m, 0xb05a23, 0.03, 1.69, 0, 0.85, 0.48, 0.73, 20).rotation.z = 0.18;
    const curve = new T.CatmullRomCurve3([
      v(-0.2, 1.68, 0),
      v(0.19, 1.98, 0),
      v(0.14, 2.24, 0),
      v(-0.17, 2.46, 0),
      v(-0.29, 2.68, 0),
    ]);
    for (let i = 0; i < 14; i++) {
      const u = i / 14,
        a = curve.getPoint(u),
        b = curve.getPoint((i + 1) / 14);
      rod(
        m,
        0xb05a23,
        a.toArray(),
        b.toArray(),
        0.55 * (1 - u),
        Math.max(0.04, 1 - 1 / (14 - i)),
        16,
      );
      ball(m, 0xb05a23, ...a.toArray(), 0.544 * (1 - u));
    }
    for (const j of [-1, 1]) {
      ball(m, ivory, j * 0.46, 1.27, 0.96, 0.31, 0.39, 0.15, 16);
      ball(m, 0x28142a, j * 0.414, 1.24, 1.095, 0.147, 0.216, 0.082);
      ball(m, 0xffffff, j * 0.414 - 0.032, 1.33, 1.172, 0.055);
      box(m, 0x461e17, j * 0.52, 1.64, 1.02, 0.54, 0.113, 0.09).rotation.z = j * 0.37;
      ball(m, 0xe47544, j * 0.8, 0.91, 0.94, 0.16, 0.08, 0.064);
    }
    ball(m, 0x341224, 0, 0.72, 1.18, 0.34, 0.22, 0.11);
    ball(m, 0xff7159, 0, 0.62, 1.28, 0.2, 0.09, 0.045);
    ball(m, 0xf5a760, -0.39, 1.92, 0.5, 0.19, 0.069, 0.065).rotation.z = 0.45;
  }
  const missile = group(),
    payload = group(missile, 0, -1.2, 0);
  poop(payload);
  bake(payload);
  missile.visible = false;
  const magenta = 0xd71f6c,
    plum = 0x6a225e,
    cyan = 0x00ddeb;
  function tooth(g, start, end, size = 0.19) {
    rod(g, ivory, start, end, size, 0.04, 8);
  }
  function machinery(g, m, o) {
    const fixed = group(g);
    if (o.kind === "P") {
      for (const side of [-1, 1]) {
        const x = side * 5.86;
        tube(fixed, orange, x, 3.8, 0, 0.32, 7.6);
        for (let i = 0; i < 4; i++) tube(fixed, dark, x, 1.3 + i * 1.65, 0, 0.36, 0.25);
        ball(fixed, lemon, x, 7.55, 0, 0.44);
        box(fixed, blue, x, 0.37, 0, 1.08, 0.75, 2.52);
      }
      box(fixed, orange, 0, 7.42, 0, 11.8, 0.61, 0.8);
      for (let j = -5; j <= 5; j++)
        box(fixed, dark, j, 7.42, 0.43, 0.39, 0.61, 0.08).rotation.z = 0.39;
      const x = o.x * 1.55;
      tube(fixed, blue, x, 6.99, 0, 0.75, 1.18);
      tube(fixed, lemon, x, 6.44, 0, 0.84, 0.21);
      box(fixed, 0xcb275b, x, 0.028, 0, 6.56, 0.04, 2.13);
      for (let j = -3; j <= 3; j++)
        box(fixed, orange, x + j, 0.062, 0, 0.31, 0.03, 2).rotation.y = 0.34;
      box(m, plum, 0, 1.25, 0, 6.55, 1.09, 2.32);
      box(m, magenta, 0, 1.39, 0, 6.66, 0.68, 2.4);
      box(m, cyan, 0, 0.79, 0, 6.72, 0.18, 2.43);
      for (let j = -4; j <= 4; j++) {
        ball(m, lemon, j * 0.72, 1.42, 1.22, 0.094);
        for (let z of [-0.66, 0.66]) tooth(m, [j * 0.72, 0.74, z], [j * 0.72, 0.02, z], 0.314);
      }
      bake(fixed);
      const piston = tube(g, 0xb0cddd, x, 0, 0, 0.38, 1);
      const lamp = group(g, x, 7.36, 0.55);
      box(lamp, dark, 0, 0, 0, 2.12, 0.87, 0.27);
      const leds = [-1, 0, 1].map((j) => ball(lamp, mint, j * 0.61, 0, 0.155, 0.235, 0.235, 0.13));
      return (a) => {
        m.position.y = a.bottom;
        piston.scale.y = Math.max(0.12, 6.65 - (a.bottom + 1.79));
        piston.position.y = 6.65 - piston.scale.y * 0.5;
        const material = mat(a.warning ? lemon : a.bottom < 2.1 ? red : mint);
        for (const led of leds) led.material = material;
      };
    }
    if (o.kind === "X") {
      const y = Rapids.wheel.y;
      for (const side of [-1, 1]) {
        rod(fixed, blue, [side * 5.96, 0, -0.96], [side * 5.96, y, -0.96], 0.22);
        rod(fixed, orange, [side * 5.96, y, -0.96], [0, y, -0.96], 0.22);
        ball(fixed, lemon, side * 5.96, y, -0.96, 0.32);
      }
      bake(fixed);
      for (let j = 0; j < 4; j++) {
        const arm = group(m);
        arm.rotation.z = (j * Math.PI) / 2;
        box(arm, plum, 2.37, 0, 0, 4, 0.72, 0.72);
        box(arm, magenta, 2.37, 0, 0.26, 4, 0.64, 0.39);
        box(arm, lemon, 4.27, 0, 0, 0.32, 0.82, 0.92);
        for (let i = 0; i < 5; i++) {
          const x = 1 + i * 0.66;
          for (let side of [-1, 1]) tooth(arm, [x, side * 0.34, 0], [x, side * 0.77, 0], 0.17);
          ball(arm, ivory, x, 0, 0.45, 0.095);
        }
      }
      for (const [z, r, color] of [
        [0.06, 0.94, dark],
        [0.52, 0.79, lemon],
        [0.64, 0.52, orange],
        [0.82, 0.31, ivory],
      ])
        rod(m, color, [0, 0, z - 0.28], [0, 0, z], r, 1, 16);
      m.position.y = y;
      return (a) => (m.rotation.z = a.angle);
    }
    if (o.kind === "R") {
      const half = 5.86;
      rod(m, plum, [-half, 0, 0], [half, 0, 0], 0.71, 1, 18);
      for (let j = -6; j <= 6; j++) {
        const x = j * 0.83;
        rod(m, j % 2 ? magenta : red, [x - 0.375, 0, 0], [x + 0.375, 0, 0], 0.75, 1, 16);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3,
            at = (r) => [x, r * Math.sin(a), r * Math.cos(a)];
          tooth(m, at(0.72), at(1.19), 0.239);
        }
      }
      for (let side of [-1, 1]) {
        const x = side * 5.62;
        box(fixed, dark, x, 0.61, 0, 0.58, 1.96, 1.68);
        ball(fixed, lemon, x, 1.62, 0, 0.36);
      }
      bake(fixed);
      m.position.y = 0.69;
      return (a) => (m.rotation.x = a.angle);
    }
    if (o.kind === "H") {
      for (let side of [-1, 1]) {
        const point = (z) => river(level, o.d - z) - river(level, o.d) + 5.49 * side;
        for (let j = -5; j <= 5; j++) {
          const x = point(j);
          box(m, magenta, x, 0.5, j, 0.92, 0.89, 1.17);
          box(m, plum, x, 0.13, j, 1.01, 0.22, 1.15);
          tooth(m, [x - side * 0.43, 0.56, j], [x - side * 1.06, 0.56, j], 0.24);
          tooth(m, [x, 0.94, j], [x, 1.36, j], 0.2);
        }
      }
    }
    if (o.kind === "K") {
      const green = 0x5cae20,
        lime = 0x9add30;
      const jaw = group(g);
      // The snout points downriver and lunges across one side of the channel.
      ball(m, green, 0, -0.02, -0.75, 1, 0.62, 1.52);
      ball(m, 0xebe371, 0, 0.04, 0.48, 0.96, 0.27, 1.13);
      ball(m, 0xcc3f48, 0, 0.23, 0.56, 0.82, 0.14, 0.95);
      ball(jaw, green, 0, 0.11, 0.44, 0.98, 0.44, 1.24);
      ball(jaw, lime, 0, 0.32, 0.63, 0.94, 0.33, 1);
      for (let side of [-1, 1]) {
        ball(jaw, green, 0.48 * side, 0.61, -0.12, 0.41, 0.42, 0.46);
        ball(jaw, ivory, 0.48 * side, 0.72, 0.123, 0.272, 0.31, 0.286);
        ball(jaw, dark, 0.46 * side, 0.7, 0.38, 0.119, 0.172, 0.07);
        ball(jaw, 0x26502d, 0.34 * side, 0.52, 1.29, 0.108, 0.073, 0.088);
        for (let j = 0; j < 4; j++) {
          const x = side * (0.78 - j * 0.05),
            z = 0.22 + j * 0.34;
          tooth(m, [x, 0.2, z], [x, 0.55, z], 0.127);
          tooth(jaw, [x, -0.06, z + 0.1], [x, -0.41, z + 0.1], 0.13);
        }
      }
      for (let i = -1; i <= 1; i++)
        tooth(jaw, [i * 0.38, 0.01, 1.48], [i * 0.38, -0.38, 1.5], 0.146);
      bake(jaw);
      const target = ring(g, lemon, 1.55 * o.x, 0.1, 0, 1.45, 0.09);
      return (a, t) => {
        target.visible = a.warning;
        target.scale.setScalar(1.36 + 0.19 * Math.sin(t * 16));
        m.position.y = 0.07 + a.bite * 0.34;
        m.rotation.y = -o.x * 0.85;
        jaw.position.copy(m.position);
        jaw.position.y += 0.36;
        jaw.rotation.set(-a.jaw * 0.74, m.rotation.y, 0, "YXZ");
      };
    }
  }
  function prop(o) {
    const g = group(root, river(level, o.d), 0, -o.d),
      m = group(g);
    const k = o.kind;
    const animate = "PXKRH".includes(k) ? machinery(g, m, o) : null;
    if (k === "t") {
      ball(m, 0xff8822, 0, 0, 0, 0.79, 0.85, 0.66, 18);
      ring(m, lemon, 0, 0, 0.48, 0.64, 0.095).rotation.x = 0;
      ball(m, ivory, 0, 0, 0.53, 0.6, 0.6, 0.17, 16);
      box(m, dark, 0, 0.16, 0.71, 0.084, 0.37, 0.05);
      box(m, dark, 0.124, -0.072, 0.705, 0.34, 0.075, 0.05).rotation.z = -0.49;
      ball(m, red, 0, 0, 0.74, 0.075);
      tube(m, 0xf5472b, 0, -0.89, 0, 0.14, 0.23, 0.22);
      tube(m, ivory, 0, -1.26, 0, 0.025, 0.59);
      ball(m, 0xffffff, -0.33, 0.6, 0.35, 0.12, 0.075, 0.07);
    } else if (k === "a") {
      box(m, 0x005987, 0, 0.07, 0, 3.35, 0.17, 4.7);
      box(m, 0x00d6ee, 0, 0.18, 0, 3.09, 0.08, 4.52);
      for (const side of [-1, 1]) {
        box(m, mint, side * 1.53, 0.225, 0, 0.14, 0.11, 4.5);
        for (let i = -1; i <= 1; i++)
          box(m, ivory, side * 0.59, 0.25, i * 1.23, 1.52, 0.07, 0.39).rotation.y = -side * 0.55;
      }
    } else if (k === "current") {
      for (let j = -5; j <= 5; j += 2) {
        const x = river(level, o.d + j) - river(level, o.d);
        for (let i = -2; i <= 2; i++)
          for (const side of [-1, 1]) {
            box(m, 0x147fc1, x + i * 2, 0.035, -j + side * 0.4, 0.26, 0.046, 1.14).rotation.y =
              -o.dir * side * 0.73;
            box(m, ivory, x + i * 2, 0.07, -j + side * 0.4, 0.2, 0.04, 1.08).rotation.y =
              -o.dir * side * 0.73;
          }
      }
    } else if (k === "v") {
      tube(m, 0x5c31b9, 0, 0.022, 0, 2.52, 0.06, 1, 32);
      tube(m, 0x331269, 0, 0.06, 0, 1.35, 0.04, 1, 28);
      for (let i = 0; i < 34; i++) {
        const a = i * 0.34,
          r = 0.35 + 0.064 * i;
        box(
          m,
          i % 3 ? 0xf6cfff : 0xcb7dff,
          r * Math.sin(a),
          0.112,
          r * Math.cos(a),
          r * 0.37,
          0.07,
          0.145,
        ).rotation.y = a - 0.14;
      }
      ring(m, 0x8841f8, 0, 0.05, 0, 2.53, 0.125);
    } else if (k === "g") {
      const base = group(g, o.x);
      tube(base, 0x102e5d, 0, 0.06, 0, 1.08, 0.17);
      ring(base, red, 0, 0.22, 0, 1.06, 0.16);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        box(base, lemon, 1.07 * Math.sin(a), 0.36, 1.07 * Math.cos(a), 0.3, 0.09, 0.21).rotation.y =
          a;
      }
      bake(base);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          h = 2.1 + 0.77 * Math.sin(3 * i);
        const x = 0.65 * Math.sin(a),
          z = 0.65 * Math.cos(a);
        tube(m, 0x82e8ff, x, h / 2, z, 0.24, h, 0.55, 7);
        ball(m, ivory, x, h, z, 0.24, 0.31, 0.24, 7);
        ball(m, 0x9befff, x * 1.25, h + 0.6, z * 1.25, 0.13, 0.16, 0.13, 7);
      }
      tube(m, 0x21c1ff, 0, 1.6, 0, 0.66, 3.2, 0.69);
      ball(m, 0xebffff, 0, 3.19, 0, 0.54, 0.32, 0.54);
    } else if (k === "island") {
      const at = (z) => river(level, o.d - z) - river(level, o.d);
      for (let i = -11; i <= 11; i++) {
        tube(m, 0xad6d43, at(i), 0.18, i, 1.16, 0.62, 0.97, 10);
        tube(m, 0x75cd3a, at(i), 0.55, i, 1.14, 0.2, 1, 10);
        if (i % 4 === 0) {
          ball(m, 0x259764, at(i), 0.69, i, 0.78, 0.57, 0.72, 8);
          ball(m, 0x9eee2c, at(i) + 0.33, 0.88, i, 0.47, 0.42, 0.49, 8);
        }
      }
      tube(m, blue, at(11), 1.26, 11, 0.12, 1.87);
      box(m, 0x09365c, at(11), 2.04, 11, 2.32, 1.05, 0.23);
      for (const side of [-1, 1])
        for (const k of [-1, 1])
          box(m, lemon, at(11) + side * 0.65, 2.04 + k * 0.16, 11.15, 0.62, 0.14, 0.09).rotation.z =
            -side * k * 0.62;
    }
    if (k === "!") arch(m, false);
    if (k === "b") {
      // Two overlapping lobes form a glossy, curved gas bean.
      ball(m, 0x6bb624, -0.157, 0, 0, 0.244, 0.421, 0.24).rotation.z = 0.76;
      ball(m, 0xb1f328, 0.109, 0.13, 0.01, 0.35, 0.29, 0.26);
      ball(m, 0xd4ff46, -0.15, 0.016, 0.045, 0.244, 0.391, 0.23).rotation.z = 0.76;
      ball(m, 0xffffff, 0.083, 0.231, 0.254, 0.105, 0.047, 0.03);
      ring(m, lemon, 0, 0.03, 0, 0.58, 0.047).rotation.x = 0;
    }
    if (k === "m") {
      poop(m);
      ring(g, 0xffeda5, o.x, 0.055, 0, 1.57, 0.05);
    }
    if (k === "o") bumper(m);
    if (k === ">") {
      const { start, lip, rise } = Rapids.ramp;
      const length = Math.hypot(lip - start, rise);
      m.rotation.x = Math.atan2(rise, lip - start);
      m.position.y = rise / 2 - 0.09;
      m.position.z = -(lip + start) / 2;
      box(m, orange, 0, -0.09, 0, 4.22, 0.37, length);
      box(m, lemon, 0, 0.127, 0, 4.04, 0.08, length);
      for (let side of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          box(m, ivory, side * 0.68, 0.191, i * 1.14, 1.63, 0.068, 0.36).rotation.y = -side * 0.52;
        box(m, red, side * 2, 0.18, 0, 0.2, 0.24, length);
        for (let j = 0; j < 4; j++)
          box(m, ivory, side * 2, 0.31, j * 0.91 - 1.42, 0.213, 0.047, 0.39);
      }
    }
    if (k === "s") {
      for (let side of [-1, 1]) {
        const arm = group(m, side * 6.86, 0.68, 0);
        box(arm, red, 0, 0, 0, 8.85, 1.43, 0.88);
        box(arm, 0x98275e, 0, -0.53, 0, 8.85, 0.29, 0.96);
        for (let j = 0; j < 9; j++)
          box(arm, ivory, side * (j - 4) * 0.97, 0.1, 0.465, 0.355, 1, 0.079).rotation.z =
            -side * 0.47;
        tube(arm, 0xd73256, -side * 4.4, 0.05, 0, 0.32, 1.72);
      }
    }
    if (k === "w") {
      tube(m, 0x942967, 0, 0.58, 0, 0.655, 1.24);
      tube(m, red, 0, 1.13, 0, 0.72, 0.44);
      tube(m, lemon, 0, 1.39, 0, 0.51, 0.1);
      rod(m, red, [-3, 0.66, 0], [3, 0.66, 0], 0.356);
      for (let side of [-1, 1]) {
        ball(m, 0xff9a22, side * 3, 0.66, 0, 0.5);
        for (let j = 0; j < 3; j++)
          rod(
            m,
            ivory,
            [side * (0.91 + j * 0.72), 0.66, 0],
            [side * (1.28 + j * 0.72), 0.66, 0],
            0.372,
          );
      }
    }
    if (k === "p") {
      if (!o.floating) {
        const support = group(g);
        for (let j of [-1, 1]) {
          tube(support, blue, 5.73 * j, 2.9, 0, 0.182, 5.9);
          ball(support, orange, 5.73 * j, 5.83, 0, 0.31);
        }
        box(support, lemon, 0, 5.77, 0, 11.5, 0.32, 0.38);
        bake(support);
      }
      ball(m, red, 0, 0, 0, 1.14, 1.18, 1.14, 16);
      ring(m, ivory, 0, 0, 0, 1.087, 0.097);
      for (let j of [-1, 1])
        box(m, dark, j * 0.315, 0.418, 0.995, 0.42, 0.12, 0.19).rotation.z = j * 0.42;
    }
    if (k !== "!") bake(m);
    const cord = k === "p" && !o.floating ? tube(g, blue, 0, 0, 0, 0.099, 1) : null;
    return { g, m, cord, animate };
  }
  const clouds = group();
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const g = group(clouds, Math.cos(a) * 53, 6 + (i % 4) * 3, Math.sin(a) * 53);
    for (let j = -2; j < 3; j++)
      ball(g, 0xfffdfa, j * 2.22, 0, 0, 2.92, 1.1 + Math.cos(j * 0.85) * 2, 2.6, 9);
  }
  bake(clouds);
  clouds.children[0].material = new T.MeshBasicMaterial({ color: 0xffffff, fog: false });
  function load(s) {
    if (root) {
      root.traverse((m) => {
        if (m.geometry?.userData.baked) m.geometry.dispose();
      });
      water.material.dispose();
      scene.remove(root);
    }
    root = group();
    level = s.l;
    seed = level.seed;
    parts = [];
    document.body.dataset.level = s.index;
    document.body.dataset.region = level.region;
    clouds.children[0].material.color.setHex(
      [0xffffff, 0xf6ffff, 0xffedc9, 0x7761bc, 0xffb889][level.region],
    );
    scene.fog = new T.Fog(
      biomes[level.region]?.[4] ?? [0xb4e9fb, 0xffe6d4, 0xc0ebe5][s.index],
      15,
      64,
    );
    makeWater();
    for (let i = -20; i < level.len + 36; i += 20) terrain(i, i + 20, s.index);
    items = s.objects.map(prop);
    const end = group(root, river(level, level.len), 0, -level.len);
    arch(end, true);
  }
  function size() {
    const w = innerWidth,
      h = innerHeight;
    aspect = w / h;
    camera.aspect = aspect;
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio, 1550 / Math.max(w, h)));
    renderer.setSize(w, h, false);
  }
  size();
  window.addEventListener("resize", size);
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x005987,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  const shadow = ball(scene, shadowMat, 0, 0.025, 0, 1.23, 0.019, 1.24, 21);
  const wake = group(),
    wakeMat = new T.MeshBasicMaterial({
      color: 0xe9ffff,
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
      side: T.DoubleSide,
    });
  for (const side of [-1, 1]) {
    const geometry = new T.BufferGeometry(),
      points = [],
      idx = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 15,
        x = side * (0.98 + Math.sin(a * 1.92) * 0.55),
        z = a * 3.85 - 0.24;
      points.push(x, 0.07, z, x - side * (0.18 * (1 - a) + 0.018), 0.07, z);
      if (i) {
        const j = i * 2;
        idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    }
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setIndex(idx);
    mesh(wake, geometry, wakeMat, 0, 0, 0);
  }
  const smoke = group();
  ball(smoke, 0xffffff, 0, 0, 0, 1, 0.97, 0.99, 8);
  ball(smoke, 0xffffff, 0.68, 0.22, 0.07, 0.63, 0.66, 0.65, 7);
  ball(smoke, 0xffffff, -0.55, -0.33, 0.2, 0.77, 0.71, 0.75, 7);
  ball(smoke, 0xffffff, -0.18, 0.66, -0.16, 0.65, 0.7, 0.68, 7);
  bake(smoke);
  scene.remove(smoke);
  const puffGeo = smoke.children[0].geometry;
  const effects = [];
  for (let i = 0; i < 88; i++) {
    const p = ball(scene, [0xbbf534, 0xe3ff63, 0x96ed27, 0xdfffd9][i % 4], 0, 0, 0, 1, 1, 1, 8);
    p.visible = false;
    effects.push({ p, life: 0 });
  }
  let cursor = 0,
    lastD = 0,
    emit = 0;
  const colors = [0xff3769, 0xffcf19, 0xa7fb00, 0x2cebff, 0xffffff];
  function burst(x, y, z, kind, ax = 0, az = 1) {
    const f = effects[cursor++ % effects.length],
      hot = kind === "turbo",
      gas = kind === "gas" || hot,
      party = kind === "party";
    const jitter = () => Math.random() - 0.5;
    f.p.geometry = gas ? puffGeo : shape("s8");
    f.p.material = mat(
      hot
        ? [0xff6116, 0xffb20a, 0xffed23, 0xfffbc3][cursor % 4]
        : gas
          ? [0xb3ed21, 0xcaff29, 0xe4ff5c][cursor % 3]
          : party
            ? colors[cursor % 5]
            : 0xe5ffff,
    );
    f.p.position.set(x + jitter() * 0.25, y, z);
    f.p.visible = true;
    f.life = 1;
    f.size = hot
      ? 0.3 + Math.random() * 0.22
      : gas
        ? 0.155 + Math.random() * 0.154
        : party
          ? 0.11
          : 0.056 + Math.random() * 0.085;
    f.vel = v(
      gas ? ax * 4 + jitter() * 1.6 : party ? jitter() * 11 : ax,
      gas ? 0.58 + Math.random() : party ? Math.random() * 9 + 2 : Math.random() * 3.5 + 0.47,
      gas ? az * 4 + jitter() : party ? jitter() * 10 : az,
    );
    f.gravity = gas ? 0 : party ? 12 : 11;
    f.rate = hot ? 2.65 : gas ? 1.66 : party ? 0.59 : 2.41;
    f.kind = kind;
  }
  function splash(s, win) {
    for (let i = 0; i < (win ? 65 : 19); i++)
      burst(
        s.x,
        win ? 1.74 : 0.32,
        -s.d,
        win ? "party" : "foam",
        (Math.random() - 0.5) * 8,
        Math.random() * 4 - 2,
      );
  }
  function render(s, mode, t, dt) {
    const home = mode === "home";
    if (level !== s.l) load(s);
    const tall = aspect < 0.83;
    const d = s.d,
      x = s.x,
      base = river(level, d),
      flow = slope(level, d);
    const look = Math.atan(flow) * 0.64;
    const strength = Math.min(1, s.turbo * 3.5, (Rapids.superDuration - s.turbo) * 6);
    if (home) {
      camera.fov = 42;
      const range = aspect > 1.12 ? Math.max(5.98, 7.88 / aspect) : Math.max(10.3, 5.47 / aspect);
      const large = aspect > 1.12;
      const focus = large ? -1.31 : 0;
      camera.position.set(focus, 1.08 + range * 0.28, range * 0.959);
      camera.lookAt(focus, 1.11, 0);
    } else {
      camera.fov =
        clamp(54 + (1 - aspect) * 38, 49, 78) + (s.boost > 0 ? 5 * s.boost : 0) + strength * 8;
      const lift = clamp(s.y / 5.46, 0, 1);
      const r = (tall ? 9.8 : 8.2) + lift * 1.3;
      const px = x * 0.94 + base * 0.06;
      const lineX = river(level, d - r * Math.cos(look));
      const camX = clamp(px - Math.sin(look) * r, lineX - 5, lineX + 5);
      camera.position.set(camX, (tall ? 6.65 : 5.54) + s.y * 0.83, -d + r * Math.cos(look));
      const angle = (tall ? 0.327 : 0.399) + lift * 0.038;
      camera.lookAt(px, camera.position.y - r * Math.tan(angle), -d);
    }
    camera.updateProjectionMatrix();
    const u = (Rapids.dirtDuration - s.dirt) / Rapids.flight;
    missile.visible = u < 1 && !home && mode !== "arrive";
    if (missile.visible) {
      // A parabolic throw crossing the field of view, reaching the lens at u=1.
      const distance = 8.7 - 7.5 * u;
      const half = distance * Math.tan((camera.fov * Math.PI) / 360);
      missile.position.set(
        s.stainSide * half * Math.min(0.6, aspect) * (0.34 - 0.16 * u),
        half * (-0.15 + 0.29 * u + 0.38 * Math.sin(u * Math.PI)),
        -distance,
      );
      missile.position.applyQuaternion(camera.quaternion).add(camera.position);
      missile.quaternion.copy(camera.quaternion);
      missile.rotateZ(s.stainSide * (0.15 + u * 6.28));
      missile.scale.setScalar(Math.min(aspect, 1) * 0.82);
    }
    clouds.position.set(x, 0, -d);
    for (const p of parts) p.g.visible = p.start < d + 64 && p.end > d - 16;
    water.material.uniforms.clock.value = t;
    for (let i = 0; i < s.objects.length; i++) {
      const o = s.objects[i],
        { g, m, cord, animate } = items[i];
      g.visible =
        o.d - d < 58 &&
        o.d - d >
          (o.kind === "island"
            ? -16
            : o.kind === "current" || o.kind === "H"
              ? -9
              : home
                ? -10
                : s.airborne
                  ? -7
                  : -2.4) &&
        (!o.used || ["!", ">", "island", "a", "g", "R", "H", "K", "X", "P"].includes(o.kind));
      if (!g.visible) continue;
      const a = obstacle(o, home ? t : s.time, s.index);
      m.position.x = a.x;
      if (animate) animate(a, t);
      else if (o.kind === "g") {
        m.position.y = 0.23;
        m.scale.y = a.height || (a.warning ? 0.19 + 0.08 * Math.sin(t * 21) : 0.014);
      } else if (o.kind === "v") m.rotation.y = t * 2.7;
      else if (o.kind === "current") m.position.x = (((t * 1.65) % 1) - 0.5) * 0.8 * o.dir;
      else if (o.kind === "t") {
        m.position.y = 1.55 + 0.16 * Math.sin(3 * t + o.id);
        m.rotation.z = 0.14 * Math.sin(t * 2);
      } else if (o.kind === "b") {
        m.position.y = (o.air || 0) + 1 + 0.13 * Math.sin(t * 3 + o.id);
        m.rotation.y = t * 1.9 + o.id;
      } else if (o.kind === "m") {
        m.position.y = 0.07 + 0.085 * Math.sin(3 * t + o.id);
        m.rotation.y = 0.19 * Math.sin(t * 2.7 + o.id);
        m.rotation.z = 0.05 * Math.cos(4 * t + o.id);
      } else if (o.kind === "w") m.rotation.y = a.angle;
      else if (o.kind === "p") {
        if (o.floating) {
          m.position.y = 1.1;
          continue;
        }
        m.position.y = 5.76 - Math.sqrt(4.62 ** 2 - a.x ** 2);
        cord.position.copy(m.position).lerp(v(0, 5.76, 0), 0.5);
        cord.rotation.z = Math.asin(a.x / 4.62);
        cord.scale.y = 4.62;
      }
    }
    const speed = s.v / 12;
    boat.position.set(x, s.y + 0.049 * Math.sin(t * 4.6), -d);
    boat.rotation.order = "YXZ";
    boat.rotation.y = home ? Math.PI - 0.42 + Math.sin(t * 0.73) * 0.21 : -s.rot;
    boat.rotation.z = home ? 0.045 * Math.sin(t * 2.13) : -s.steer * 0.19 + 0.028 * Math.sin(t * 6);
    boat.rotation.x = home
      ? 0.027 * Math.cos(t * 2)
      : 0.072 * speed +
        (s.rampAt !== null ? 0.29 : clamp(s.vy * 0.023, -0.34, 0.31)) +
        (s.thrust ? 0.036 * Math.sin(t * 22) : 0);
    if (s.eddy) boat.rotation.y += s.eddy * 0.67 * Math.sin(14 * t);
    if (s.push) boat.rotation.z += s.push * 0.13;
    if (s.hit > 0) boat.rotation.z += 0.34 * Math.sin(16 * s.hit) * Math.pow(s.hit / 1.38, 4);
    boat.visible = true;
    body.rotation.x = home ? 0 : -0.07 * speed - (s.thrust ? 0.16 : 0);
    body.scale.y = 1 + 0.03 * Math.sin(t * 5) + (s.thrust ? 0.04 * Math.sin(t * 21) : 0);
    head.rotation.y = home ? 0.26 + Math.sin(t * 1.25) * 0.153 : -s.steer * 0.49;
    head.rotation.x = (home ? 0.114 : 0) + 0.044 * Math.sin(t * 3);
    tail.rotation.z = Math.sin(t * (s.thrust ? 22 : 8)) * 0.45;
    wake.visible = !home && s.y < 0.2 && speed > 0.18;
    wake.position.set(x, 0, -d);
    wake.rotation.y = -Math.atan2(s.dx, Math.max(1, s.v));
    wake.scale.z = clamp(speed, 0.08, 1.3);
    wakeMat.opacity = 0.46 + 0.14 * Math.sin(t * 17);
    shadow.position.set(x, 0.04, -d);
    shadow.scale.set(1.18, 0.012, 1.16);
    shadowMat.opacity = 0.32 - Math.min(s.y, 5.46) * 0.032;
    if (home !== menu || Math.abs(lastD - s.d) > 5) {
      for (const f of effects) {
        f.p.visible = false;
        f.life = 0;
      }
      menu = home;
    }
    lastD = d;
    emit += dt;
    if (emit > 0.029) {
      if (s.thrust && mode === "run") {
        const sn = Math.sin(s.rot),
          cs = Math.cos(s.rot);
        const count = Math.min(7, Math.ceil(emit / (s.turbo > 0 ? 0.014 : 0.036)));
        for (let j = 0; j < count; j++)
          burst(
            x - sn * 0.94 - (j * s.dx * emit) / count,
            0.92 + s.y,
            -d + cs * 0.94 + (j * s.v * emit) / count,
            s.turbo > 0 ? "turbo" : "gas",
            -sn,
            cs,
          );
      }
      emit = 0;
      if (s.y < 0.2 && (speed > 0.14 || home))
        for (let j of [-1, 1])
          burst(x + 0.84 * j, 0.17, -d + 0.34, "foam", j * (home ? 0.58 : 1.55), 2.1);
    }
    for (const f of effects)
      if (f.life > 0) {
        f.life -= dt * f.rate;
        f.p.position.addScaledVector(f.vel, dt);
        f.vel.y -= dt * f.gravity;
        f.p.visible = f.life > 0 && f.p.position.y > 0;
        const r = f.size * Math.max(0, Math.sin(Math.PI * f.life * 0.93)) ** 0.45;
        f.p.scale.set(r, f.kind === "party" ? r * 0.48 : r, r);
        f.p.rotation.x = t * 10;
      }
    renderer.render(scene, camera);
  }
  return { render, splash, load };
})();
