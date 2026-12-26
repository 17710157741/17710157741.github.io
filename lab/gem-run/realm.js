// All dimensions are in bridge space. A lane centre is 1.8 units from the axis.
function createRealm(canvas) {
  const T = window.THREE;
  if (!atelier?.gpu) return null;
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.12, 185);
  const V = T.Vector3,
    C = T.Color,
    pi = Math.PI,
    group = (parent = scene) => {
      const node = new T.Group();
      parent.add(node);
      return node;
    };
  let seed = 5943;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  scene.fog = new T.FogExp2(0x467c98, 0.016);
  const hemi = new T.HemisphereLight(0xccefff, 0x434177, 1.58);
  scene.add(hemi);
  function lamp(col, i, x, y, z) {
    const l = new T.DirectionalLight(col, i);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  lamp(0xffe6ba, 2.52, -6, 9, 4);
  const rim = lamp(0x66e7ff, 3.8, 4, 5, -9);
  const stone = new T.MeshPhongMaterial({ specular: 0x132339, shininess: 20, flatShading: true }),
    brass = new T.MeshMatcapMaterial({ matcap: metalTexture(T, false, false) }),
    lit = new T.MeshBasicMaterial(),
    enamel = new T.MeshPhongMaterial({ specular: 0x89ecff, shininess: 16, flatShading: true }),
    gem = new T.MeshPhongMaterial({
      specular: 0xffffff,
      shininess: 12,
      flatShading: true,
      emissive: 0x071932,
    });
  // World-space streaks run through the stone. Local axes keep the veins attached
  // when a section wraps back to the far end of the arcade.
  function finishMaterial(m, fragment, tag) {
    m.customProgramCacheKey = () => tag;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 localP,planP;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlocalP=position;planP=(instanceMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        `varying vec3 localP,planP;
      float fleck(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float grain(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fleck(b),fleck(b+vec2(1,0)),f.x),mix(fleck(b+vec2(0,1)),fleck(b+1.),f.x),f.y);}
      ` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          fragment + "\n#include <opaque_fragment>",
        );
    };
  }
  finishMaterial(
    stone,
    `
   vec2 p=planP.xy+mod(planP.z+10.,30.)*vec2(.57,.31);
   float layer=grain(p*.88)+.38*grain(p*3.)+.15*grain(p*10.);
   float seam=abs(layer-.82);
   vec3 tint=vec3(.08,.205,.28);
   outgoingLight*=.22+.75*layer;
   outgoingLight+=tint*pow(layer,4.)*.078;
   outgoingLight+=vec3(.022,.048,.077)*(1.-smoothstep(.0,.012+fwidth(layer),seam));
   outgoingLight*=.26+.74*smoothstep(-3.,2.,planP.y);
   outgoingLight+=.052*vec3(.16,.55,.91)*pow(.5+.5*sin(planP.y*1.6),6.);
 `,
    "basalt",
  );
  finishMaterial(
    gem,
    `
  float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
  float a=localP.y;
  vec2 p=vec2(atan(localP.z,localP.x)*7.,a*9.);
  float v=grain(p+vec2(0.,2.*sin(p.x*.72)));
  float bands=grain(p*vec2(.28,2.1));
  float frost=pow(.5+.5*sin(a*22.+p.x*.41),12.)*.36;
  vec3 dye=diffuseColor.rgb;
  outgoingLight=outgoingLight*(.15+.55*v+.24*bands)+dye*(.13+.28*bands+frost+rim*1.7);
  outgoingLight*=.25+smoothstep(-.1,.9,a);
  outgoingLight+=vec3(.23,.63,1.)*pow(max(a,0.),6.)*.77+rim*.09;
 `,
    "geode",
  );
  const flare = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `varying vec2 p;varying vec3 col;void main(){
    p=position.xy*2.;vec4 m=modelViewMatrix*instanceMatrix[3];col=instanceColor*(length(instanceMatrix[0].xyz)>18.?1.:1.-smoothstep(17.,56.,-m.z));
    m.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));m.z+=.17;
    gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 p;varying vec3 col;void main(){
    float d=length(p);
    gl_FragColor=vec4(col,(exp(-d*4.6)+exp(-d*11.)*.7)*smoothstep(0.,.42,1.-d));}`,
  });
  const glowPlane = new T.PlaneGeometry(1, 1);
  const block = new T.BoxGeometry(),
    pillar = new T.CylinderGeometry(1, 1, 1, 10),
    spire = new T.CylinderGeometry(0.02, 1, 1, 8),
    prism = new T.OctahedronGeometry(),
    rock = new T.DodecahedronGeometry(1, 0),
    hoop = new T.TorusGeometry(1, 0.018, 6, 56);
  const midnight = 0x192139,
    blue = 0x254661,
    gilt = 0xffedcd,
    bronze = 0xad7550,
    ivory = 0xffebad;
  // Bake static arrays into instanced meshes by material and geometry.
  function build(parent, plan) {
    const chunks = new Map(),
      tmp = new T.Object3D();
    function put(geo, mat, col, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
      const tag = geo.id + ":" + mat.id;
      if (!chunks.has(tag)) chunks.set(tag, { geo, mat, batch: [] });
      tmp.position.set(x, y, z);
      tmp.scale.set(sx, sy, sz);
      tmp.rotation.set(rx, ry, rz);
      tmp.updateMatrix();
      chunks.get(tag).batch.push([tmp.matrix.clone(), new C(col)]);
    }
    function rod(a, b, width, mat = brass, col = gilt) {
      const x = new V(...a),
        d = new V(...b).sub(x),
        mid = x.addScaledVector(d, 0.5);
      put(pillar, mat, col, ...mid.toArray(), width, d.length(), width);
      const m = chunks.get(pillar.id + ":" + mat.id).batch.at(-1)[0];
      tmp.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
      tmp.updateMatrix();
      m.copy(tmp.matrix);
    }
    function column(x, y, z, r, h) {
      put(pillar, stone, blue, x, y + h * 0.5, z, r, h, r);
      for (const [a, b, c] of [
        [0.035, 1.68, 0.07],
        [0.09, 1.37, 0.05],
        [0.14, 1.2, 0.018],
        [0.17, 1.04, 0.015],
        [0.8, 1.08, 0.015],
        [0.86, 1.23, 0.035],
        [0.92, 1.52, 0.08],
        [0.982, 1.69, 0.035],
      ])
        put(
          pillar,
          b === 1.52 || b === 1.68 ? stone : brass,
          b > 1.5 ? blue : gilt,
          x,
          y + h * a,
          z,
          r * b,
          h * c,
          r * b,
        );
      for (const s of [-1, 1])
        put(
          block,
          brass,
          gilt,
          x + s * r * 0.69,
          y + h * 0.5,
          z + r * 0.69,
          r * 0.17,
          h * 0.72,
          r * 0.17,
        );
    }
    plan(put, rod, column);
    for (const { geo, mat, batch } of chunks.values()) {
      const mesh = new T.InstancedMesh(geo, mat, batch.length);
      batch.forEach(([m, color], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, color);
      });
      parent.add(mesh);
    }
    return parent;
  }
  const advent = group(),
    gallery = group(),
    studio = group(),
    belt = group(advent),
    sky = group();
  const clock = { value: 0 },
    mist = { value: new C() },
    accent = { value: new C() },
    deep = { value: new C() };
  const baseUniforms = { clock, mist, accent, deep };
  function surface(parent, geo, fragment, extra = {}, transparent = false) {
    const mat = new T.ShaderMaterial({
      uniforms: { ...baseUniforms, ...extra },
      side: T.DoubleSide,
      transparent,
      depthWrite: !transparent,
      vertexShader: `varying vec3 world; varying vec2 st;
    void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:
        `varying vec3 world;varying vec2 st;uniform vec3 mist,accent,deep;uniform float clock;
    float line(float d,float w){return 1.-smoothstep(w,w+fwidth(d)*1.25,abs(d));}
    float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.987,78.372)))*42758.537);}
    float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 i=floor(p);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    ` + fragment,
    });
    const mesh = new T.Mesh(geo, mat);
    parent.add(mesh);
    return mesh;
  }
  surface(
    sky,
    new T.SphereGeometry(155, 24, 16),
    `
 void main(){
  vec3 d=normalize(world-cameraPosition);
  float h=smoothstep(-.08,.51,d.y);
  float ray=pow(max(0.,dot(d,normalize(vec3(.06,.13,-1.)))),66.);
  float fog=noise(d.xy*6.)+.45*noise(d.xy*13.+clock*.013);
  vec3 col=mix(mist,deep,h)+accent*(.07+.14*fog);
  col+=vec3(.84,.72,.48)*ray*(.41+.12*fog);
  col+=vec3(.25,.48,.7)*pow(.5+.5*sin(93.*(d.x-.23*d.y)+fog*8.),6.)*.13;
  gl_FragColor=vec4(col,1.);
 }`,
  );
  const pool = surface(
    sky,
    new T.PlaneGeometry(230, 194),
    `
 void main(){
  float z=world.z;
  float shine=noise(vec2(world.x*1.9,z*6.-clock*.9));
  vec3 col=mix(deep,accent,.19+.27*shine)+.32*pow(shine,8.);
  col+=vec3(.5,.55,.42)*exp(-abs(world.x)*.16)*shine;
  gl_FragColor=vec4(mix(col,mist,smoothstep(12.,94.,-z)),1.);
 }`,
  );
  pool.rotation.x = -pi / 2;
  pool.position.set(0, -5, -47);
  // Distant terraced observatory and hanging crystal.
  const citadel = group(sky);
  citadel.renderOrder = 4;
  build(citadel, (put, rod, column) => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const x = s * (7 + i * 3.9),
          z = -78 + rand() * 12,
          h = 10 + rand() * 16;
        column(x, -8, z, 2.12, h);
        put(spire, enamel, 0x155177, x, h - 3, z, 3.38, 11, 3.38);
        put(spire, brass, gilt, x, h + 3, z, 0.32, 4, 0.32);
        for (let j = 0; j < 3; j++)
          put(block, lit, ivory, x + (j - 1) * 0.84, h - 12, z + 2.03, 0.22, 2.8, 0.14);
      }
      for (let i = 0; i < 12; i++) {
        const x = s * (17 + rand() * 33),
          z = -90 + rand() * 26;
        put(rock, stone, 0x1e3852, x, -7, z, 9, 21 + rand() * 33, 10, 0, rand(), s * 0.18);
      }
    }
    for (let j = 0; j < 3; j++) put(hoop, brass, gilt, 0, 10, -61, 6 + j * 0.61, 6 + j * 0.61, 9);
    for (let i = 0; i < 32; i++) {
      let a = (i * TAU) / 32;
      put(
        prism,
        brass,
        gilt,
        sin(a) * 7.5,
        10 + cos(a) * 7.5,
        -61,
        0.21,
        i % 4 ? 0.68 : 2.1,
        0.3,
        0,
        0,
        -a,
      );
    }
    put(prism, lit, ivory, 0, 10, -61, 1.36, 3.8, 1.36);
    for (const s of [-1, 1])
      for (const q of [-1, 1]) rod([s * 2.35, 10, -61], [0, 10 + q * 4.85, -61], 0.15);
    put(glowPlane, flare, 0xffd69a, 0, 10, -58, 19, 32, 1);
    put(glowPlane, flare, 0x4e91a4, 0, 3, -58, 38, 12, 1);
  });
  const crystals = new T.LatheGeometry(
    [
      [0, 0],
      [0.8, 0.03],
      [1, 0.18],
      [0.88, 0.8],
      [0, 1],
    ].map((p) => new T.Vector2(...p)),
    6,
  );
  function garden(put, x, y, z, size, s) {
    put(glowPlane, flare, 0x376b9c, x, y + size * 0.36, z + size * 0.43, size * 2.7, size * 3, 1);
    for (let i = 0; i < 7; i++) {
      const tall = i === 0 ? 1.52 : 0.32 + 0.77 * rand(),
        r = size * (0.076 + 0.124 * rand());
      put(
        crystals,
        gem,
        [0x40bace, 0x6960dc, 0x266dbd, 0x9beee9, 0xa981e8][Math.floor(rand() * 5)],
        x + size * (rand() - 0.5) * 0.57,
        y,
        z + size * (rand() - 0.5) * 0.49,
        r,
        size * tall,
        r,
        rand() * 0.31,
        rand() * 3,
        s * (rand() - 0.45) * 0.94,
      );
    }
  }
  // Repeating arcades are offset from the deck to avoid cutting the camera.
  const cliff = group(belt);
  build(cliff, (put, rod, column) => {
    for (let i = 0; i < 12; i++)
      for (let s of [-1, 1]) {
        const z = 9 - 10 * i,
          part = i % 3;
        seed = 1425 + part * 33 + s * 6;
        const x = s * (9.6 + rand() * 4),
          level = -2 + rand() * 2.9;
        put(rock, stone, 0x273953, x, -7, z, 4.6, 7 + level, 6, 0, rand(), s * 0.24);
        for (let k = 0; k < 8; k++)
          put(
            rock,
            stone,
            k % 2 ? 0x223948 : 0x314969,
            x - 3 * s + sin(k * 5 + part),
            -3.8,
            z + cos(23 * k) * 4,
            1.42,
            2 + 1.6 * sin(part + k * 3),
            1.24,
            0,
            part + k,
            0.3 * s,
          );
        put(rock, stone, 0x273a57, x + s * 13, -2, z, 7, 10 + rand() * 17, 7, 0, rand(), s * 0.32);
        garden(put, x, level - 1.6, z, 3.3 + rand() * 4, s);
        column(s * 8, -6, z, 0.6, 15);
        garden(put, s * 6.23, -3.15, z - 5, 2.7 + 1.2 * sin(part * 3), s);
        put(glowPlane, flare, 0xffb84a, s * 8, 6, z - 4.5, 5, 6, 1);
        put(glowPlane, flare, 0x213961, s * 6, 0.2, z - 5, 4, 13, 1);
        put(block, stone, blue, s * 8, 9, z - 5, 2.8, 0.74, 10.05);
        put(block, brass, gilt, s * 8, 8.48, z - 5, 2.98, 0.17, 10.05);
        put(spire, enamel, 0x267c97, s * 8, 11.8, z, 1.24, 5.6, 1.24);
        put(prism, lit, ivory, s * 8, 14.55, z, 0.16, 0.52, 0.16);
        for (let side of [-1, 1]) {
          rod([s * 8, 5.55, z], [s * 8, 8.8, z + side * 3.9], 0.33, stone, blue);
          rod([s * 7.65, 5.55, z], [s * 7.65, 8.65, z + side * 3.9], 0.069);
        }
        rod([s * 8, 8.5, z - 5], [s * 8, 6.6, z - 5], 0.034);
        put(prism, lit, ivory, s * 8, 6, z - 5, 0.32, 0.72, 0.32);
        put(spire, brass, gilt, s * 8, 6.57, z - 5, 0.46, 0.54, 0.46);
      }
  });
  const deck = group(belt);
  build(deck, (put, rod, column) => {
    for (let i = 0; i < 24; i++)
      for (const s of [-1, 1]) {
        const z = 9 - 4 * i,
          x = s * 3.91;
        put(block, stone, blue, x, -0.16, z - 2, 0.46, 0.38, 4);
        put(block, brass, gilt, x - s * 0.17, 0.054, z - 2, 0.056, 0.037, 4);
        put(block, brass, bronze, x, 0.33, z - 2, 0.16, 0.086, 4);
        put(pillar, stone, midnight, x, 0.28, z, 0.205, 0.48, 0.205);
        put(pillar, brass, gilt, x, 0.54, z, 0.244, 0.09, 0.244);
        put(spire, brass, gilt, x, 0.73, z, 0.16, 0.35, 0.16);
        if (i % 2 === 0) {
          put(prism, lit, ivory, x, 0.97, z, 0.129, 0.32, 0.129);
          put(glowPlane, flare, 0xffab4b, x, 0.97, z + 0.16, 2.23, 2.58, 1);
          put(glowPlane, flare, 0x95623c, x * 0.91, 0.06, z, 1.93, 0.44, 1);
          for (let u of [-1, 1]) rod([x, 0.62, z], [x + u * 0.205, 1.05, z], 0.02);
          put(prism, brass, gilt, x, 1.35, z, 0.084, 0.173, 0.084);
        }
      }
  });
  const distance = { value: 0 },
    gatesZ = { value: 0 },
    glowA = { value: new C() },
    glowB = { value: new C() },
    runnerX = { value: 0 };
  const road = surface(
    advent,
    new T.PlaneGeometry(7.5, 106),
    `
 uniform float distanceRun,gatesZ,runnerX;uniform vec3 glowA,glowB;
 void main(){
  vec2 p=world.xz-vec2(0.,distanceRun);
  float x=abs(p.x),z=abs(mod(p.y+1.5,3.)-1.5);
  float tile=floor(p.y/3.);
  vec2 m=mat2(.84,.34,-.67,.88)*p;
  float l=noise(m*.64)+.25*noise(m*2.7)+.09*noise(m*8.);
  float v=abs(l-.68);
  float vein=(1.-smoothstep(.0,.009+fwidth(l),v))*.095;
  vec3 col=vec3(.037,.081,.155)+vec3(.079,.154,.221)*(l+vein)+vec3(.36,.43,.48)*vein;
  col*=1.-line(z,.012)*.74;
  col+=line(z-.032,.005)*.1;
  float border=abs(x-3.32),jewel=abs(z-.75)*.42+border;
  vec3 gold=mix(vec3(.43,.23,.12),vec3(1.,.84,.5),.5+.47*sin(p.y*1.6+x*6.));
  col=mix(col,deep*.55,(1.-smoothstep(.31,.33,border))*.79);
  col=mix(col,gold,max(line(border-.32,.023),line(border-.25,.009)));
  col=mix(col,gold,max(line(jewel-.25,.016),line(jewel-.18,.009)));
  col+=accent*.64*(1.-smoothstep(.06,.17,jewel));
  col=mix(col,gold*.76,max(line(x,.011),line(x+z*.55-.2,.015)));
  col+=accent*(.2+.22*sin(p.y*1.8))*exp(-abs(x-3.63)*4.);
  vec3 lamp=mix(glowA,glowB,smoothstep(-.35,.35,p.x));
  float delta=world.z-gatesZ;
  col+=lamp*exp(-abs(delta)*.42)*(.37+.21*l)*smoothstep(-.42,.25,delta);
  col+=lamp*exp(-abs(delta)*3.)*.45;
  float post=abs(mod(p.y+3.-l*.18,8.)-4.);
  col+=vec3(.49,.32,.16)*exp(-post*1.5)*pow(x/3.85,4.);
  col+=vec3(.13,.25,.36)*pow(.5+.5*cos(p.x*3.1+l*.52),18.)*smoothstep(.4,.83,l)*.48;
  float shadow=length(vec2(world.x-runnerX,world.z*.8));
  col*=.36+.64*smoothstep(.24,1.5,shadow);
  gl_FragColor=vec4(mix(col,mist,smoothstep(3.,80.,-world.z)),1.);
 }`,
    { distanceRun: distance, gatesZ, glowA, glowB, runnerX },
  );
  road.rotation.x = -pi / 2;
  road.position.set(0, 0, -42);

  // A pair of pointed arches is reused as each gate leaves the camera.
  function arch(parent) {
    const frame = group(parent),
      hue = { value: new C() };
    build(frame, (put, rod, column) => {
      for (const s of [-1, 1]) {
        column(s * 1.6, 0, 0, 0.117, 3.21);
        put(spire, brass, gilt, s * 1.6, 3.53, 0, 0.19, 0.68, 0.19);
        put(prism, lit, ivory, s * 1.6, 3.95, 0, 0.053, 0.167, 0.053);
        for (const [r, dy, w, mat, col] of [
          [1.61, 0.045, 0.155, stone, blue],
          [1.49, -0.09, 0.041, brass, gilt],
          [1.69, 0.2, 0.043, brass, gilt],
          [1.33, -0.24, 0.018, brass, gilt],
        ]) {
          let last;
          for (let j = 0; j <= 10; j++) {
            const a = (j * pi) / 20;
            const p = [
              s * r * cos(a),
              3.03 + dy + 1.12 * sin(a) + 0.56 * (1 - cos(a)),
              mat === brass ? 0.143 : 0,
            ];
            if (last) rod(last, p, w, mat, col);
            last = p;
          }
        }
        for (const [x, y, z] of [
          [0.42, 4.52, 0.205],
          [0.8, 4.26, 0.15],
          [1.18, 4.02, 0.105],
        ]) {
          put(prism, brass, gilt, s * x, y, 0.24, z * 0.55, z * 1.03, z * 0.36, 0, 0, -s * 0.75);
        }
        put(block, lit, ivory, s * 1.6, 1.58, 0.119, 0.024, 2.1, 0.024);
        rod([0, 4.19, 0.25], [s * 0.38, 4.68, 0.25], 0.045);
        rod([s * 0.38, 4.68, 0.25], [0, 5.25, 0.25], 0.045);
        put(block, brass, gilt, 0, 0.04, 0, 3.22, 0.065, 0.28);
      }
      put(prism, brass, gilt, 0, 4.72, 0.24, 0.315, 0.459, 0.15);
      put(prism, gem, 0x6dfaf3, 0, 4.72, 0.34, 0.188, 0.31, 0.16);
      put(prism, lit, ivory, 0, 5.27, 0.23, 0.06, 0.147, 0.06);
      put(glowPlane, flare, 0x8efbff, 0, 4.72, 0.47, 1.62, 1.62, 1);
    });
    const field = surface(
      frame,
      new T.PlaneGeometry(3.2, 4.72),
      `
    uniform vec3 hue;
    void main(){
     float x=abs(st.x-.5)*2.,y=st.y;
     float top=.6+.25*sqrt(1.-x*x)+.15*(1.-x);
     if(y>top)discard;
     float dist=min(top-y,min(1.-x,y));
     float fringe=exp(-19.*dist);
     float stream=pow(.5+.5*sin(49.*st.x+2.*sin(st.y*2.+clock)),5.)*.069;
     float motes=pow(max(0.,noise(vec2(st.x*30.,y*16.-clock*1.66))),12.);
     vec3 col=hue*(.245+.32*x+.14*sin(y*8.+clock)+stream+.58*fringe)+vec3(.02,.047,.097)+fringe*.28;
     col+=hue*.56*line(top-y-.055,.003)+motes*.43;
     gl_FragColor=vec4(col,.97-.3*pow(1.-y,3.));
    }`,
      { hue },
      true,
    );
    field.position.set(0, 2.36, -0.026);
    return { frame, hue };
  }
  const doors = Array.from({ length: 5 }, () => arch(advent));
  const loot = Array.from({ length: 10 }, () => {
    const spot = group(advent),
      chip = group(spot),
      trap = group(spot),
      ward = group(spot);
    build(chip, (put) => {
      put(prism, brass, gilt, 0, 0, 0, 0.24, 0.424, 0.24);
      put(prism, lit, 0xffed91, 0, 0.042, 0, 0.232, 0.456, 0.232, 0, 0.75);
      put(glowPlane, flare, 0xff9a27, 0, 0, 0, 1.6, 1.6, 1);
      put(hoop, brass, gilt, 0, 0, 0, 0.31, 0.31, 0.61, pi / 2);
    });
    build(trap, (put) => {
      put(pillar, stone, 0x52103a, 0, 0.02, 0, 0.67, 0.085, 0.38);
      put(pillar, lit, 0xff583f, 0, 0.084, 0, 0.57, 0.036, 0.32);
      for (let i = -1; i <= 1; i++) {
        put(
          crystals,
          enamel,
          0xff163d,
          0.25 * i,
          0,
          0,
          0.224,
          i ? 0.78 : 1.04,
          0.205,
          0,
          0.6,
          -i * 0.29,
        );
        put(prism, lit, 0xffbcc2, 0.325 * i, 0.42, 0.18, 0.029, 0.26, 0.036, 0, 0, -i * 0.29);
      }
    });
    build(ward, (put, rod) => {
      put(prism, enamel, 0x42caff, 0, 0, 0, 0.41, 0.53, 0.2);
      put(hoop, brass, gilt, 0, 0, 0, 0.412, 0.493, 0.81);
      put(prism, lit, 0xf5ffff, 0, 0, 0.2, 0.052, 0.247, 0.037);
      put(prism, lit, 0xf5ffff, 0, 0, 0.2, 0.169, 0.04, 0.038);
    });
    return { spot, chip, trap, ward };
  });
  // The selection carousel is a free-standing brass astrolabe above a fluted dais.
  const dial = group(gallery),
    wheel = group(dial);
  build(wheel, (put, rod) => {
    for (const r of [2.28, 2.36, 2.56])
      put(hoop, brass, gilt, 0, 0, 0, r, r, r === 2.36 ? 3.2 : 1.45);
    for (let i = 0; i < 64; i++) {
      const a = (i * TAU) / 64,
        major = !(i % 8);
      const radial = (r, t = 0) => [sin(a + t) * r, cos(a + t) * r, 0.08];
      if (major) {
        for (const s of [-1, 1]) {
          rod(radial(2.19), radial(2.48, s * 0.071), 0.024);
          rod(radial(2.48, s * 0.071), radial(2.84), 0.024);
          rod(radial(2.53, s * 0.081), radial(2.35, s * 0.28), 0.018);
        }
        put(prism, gem, 0x47eeef, ...radial(2.48), 0.116, 0.227, 0.11, 0, 0, -a);
        put(glowPlane, flare, 0x55bfdb, ...radial(2.48), 0.71, 0.71, 1);
      } else
        put(
          prism,
          i % 2 ? brass : lit,
          i % 2 ? gilt : ivory,
          ...radial(2.462),
          0.023,
          i % 2 ? 0.054 : 0.083,
          0.031,
          0,
          0,
          -a,
        );
    }
  });
  build(dial, (put) => {
    for (const [r, y, h, mat] of [
      [2.3, -3.39, 0.38, stone],
      [2.43, -3.2, 0.044, brass],
      [2.27, -3.12, 0.13, stone],
      [2.21, -3.04, 0.036, brass],
      [1.92, -2.985, 0.069, enamel],
      [1.84, -2.935, 0.032, brass],
      [1.8, -2.912, 0.025, stone],
    ])
      put(pillar, mat, mat === brass ? gilt : blue, 0, y, 0, r, h, r);
  });
  build(gallery, (put, rod, column) => {
    // Layer distant arcades behind the carousel, leaving a clear centre.
    for (let j = 0; j < 25; j++) {
      const a = pi * (j / 24 - 0.5);
      const x = sin(a) * 39,
        z = -cos(a) * 32 - 15,
        h = 6 + 2.6 * cos(a * 14) + 5 * cos(a);
      column(x, -7, z, 1.08, h + 7);
      put(spire, enamel, 0x346995, x, h + 3.4, z, 1.78, 7.8, 1.78);
      put(prism, lit, ivory, x, h + 7.6, z, 0.11, 0.5, 0.11);
      if (j) {
        const b = a - pi / 24;
        rod([x, 4, z], [sin(b) * 39, 4, -cos(b) * 32 - 15], 0.76, stone, blue);
        rod([x, 4.7, z], [sin(b) * 39, 4.7, -cos(b) * 32 - 15], 0.09, brass, gilt);
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const x = s * (4.7 + j * 3.1),
          z = -3 - j * 3;
        column(x, -7, z, 0.51, 18);
        put(glowPlane, flare, 0xffb557, x - s * 0.77, 2.44 + (j % 3), z + 0.25, 2.84, 4.36, 1);
        put(spire, brass, gilt, x - s * 0.77, 3.04 + (j % 3), z, 0.29, 0.47, 0.29);
        for (const dir of [-1, 1])
          rod(
            [x - s * 0.77, 1.66 + (j % 3), z],
            [x - s * 0.77 + dir * 0.32, 2.58 + (j % 3), z],
            0.024,
          );
        put(glowPlane, flare, 0x2567b0, x - s * 1.1, -0.4, z + 1, 6, 12, 1);
        garden(put, x, -4.7, z + 0.72, 2.2 + rand() * 2, s);
        put(rock, stone, blue, x, -6.8, z + 1, 2.1, 2.8, 3);
        rod([x - s * 0.77, 13, z], [x - s * 0.77, 3 + (j % 3), z], 0.021);
        put(prism, lit, ivory, x - s * 0.77, 2.44 + (j % 3), z, 0.177, 0.65, 0.177);
      }
      for (let i = 0; i < 7; i++) {
        const x = s * (8.4 + rand() * 14),
          z = -18 - rand() * 12;
        put(rock, stone, midnight, x, -6, z, 5, 8, 7);
        garden(put, x, -2, z, 4 + rand() * 2, s);
      }
    }
  });
  // Gallery of backlit tracery, gold mullions and illuminated specimen shelves.
  const glass = surface(
    studio,
    new T.PlaneGeometry(42, 25),
    `
 void main(){vec2 p=world.xy;float k=noise(p*.9)+.2*noise(p*6.);
  vec3 col=mix(vec3(.015,.048,.095),vec3(.028,.39,.45),.26*k+.63*exp(-abs(p.y-4.)*.24));
  vec2 bars=abs(fract(vec2(p.x+p.y*.63,p.x-p.y*.63)*.48)-.5);
  col*=smoothstep(.006,.026,min(bars.x,bars.y))*.92+.08;
  gl_FragColor=vec4(col,1.);}`,
  );
  glass.position.set(0, 1, -9);
  build(studio, (put, rod, column) => {
    for (let j = -5; j <= 5; j++) {
      const x = j * 3.85;
      column(x - 1.925, -6, -7, 0.215, 10);
      for (const s of [-1, 1]) {
        rod([x + s * 1.92, 3.5, -7], [x, 6, -7], 0.14, stone, blue);
        rod([x + s * 1.7, 3.5, -6.9], [x, 5.7, -6.9], 0.034);
      }
      put(hoop, brass, gilt, x, 3.8, -7, 1.12, 1.12, 2.1);
      put(prism, brass, gilt, x, 3.8, -7, 0.23, 0.76, 0.14);
      put(block, stone, midnight, x, -3.1, -6, 3.88, 5.1, 0.26);
      for (let i = 0; i < 2; i++) {
        const y = -0.52 - i * 1.75;
        put(block, stone, 0x503225, x, y, -5.7, 3.88, 0.17, 0.97);
        put(block, brass, gilt, x, y, -5.14, 3.88, 0.058, 0.06);
        for (let n = 0; n < 6; n++) {
          const X = x + (n - 2.5) * 0.566,
            r = 0.105 + rand() * 0.064;
          put(pillar, brass, gilt, X, y + 0.17, -5.6, r * 1.4, 0.15, r * 1.4);
          put(
            crystals,
            gem,
            [0x57ae82, 0x4255bb, 0xb36a84][n % 3],
            X,
            y + 0.23,
            -5.6,
            r,
            0.34 + rand() * 0.48,
            r,
          );
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 1.84,
        h = rand() * 3.5 + 1.26;
      rod([x, 10, -4], [x, h, -4], 0.021);
      put(spire, brass, gilt, x, h, -4, 0.32, 0.5, 0.32);
      put(prism, lit, ivory, x, h - 0.47, -4, 0.204, 0.48, 0.204);
      put(glowPlane, flare, 0xf5a258, x, h - 0.48, -3.7, 3, 3, 1);
    }
  });

  const specks = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 540; i++) pts.push((rand() - 0.5) * 35, rand() * 17 - 4, 9 - rand() * 54);
  specks.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const dust = new T.Points(
    specks,
    new T.PointsMaterial({
      color: 0xffe6a3,
      size: 0.047,
      opacity: 0.72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= 1.-smoothstep(.15,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>",
    );
  };
  scene.add(dust);
  const themes = [
    [0x276685, 0x217ea2, 0x061631, 0x83deff],
    [0x97566a, 0xab646b, 0x211432, 0xffb378],
    [0x236c72, 0x257777, 0x061f32, 0x7affcc],
    [0x564f93, 0x65459f, 0x110e33, 0xbd9bff],
  ];

  const gateColors = [0x087956, 0x8e133b, 0xb36714, 0x4168ac, 0x455975];
  sky.renderOrder = 5;
  cliff.renderOrder = 3;
  deck.renderOrder = 1;
  road.renderOrder = 1;
  let quality = 1,
    frames = 0,
    prevTime = 0;
  function display(page, index, t, state) {
    const ms = performance.now(),
      gap = ms - prevTime;
    prevTime = ms;
    if (gap > 29 && gap < 240) frames++;
    else frames = max(0, frames - 1);
    if (frames >= 18 && quality > 0.35) {
      quality *= 0.68;
      frames = 0;
    }
    const run = page === "run",
      home = page === "home";
    const limit = software
      ? run
        ? Math.max(226000, W * H * 0.46)
        : home
          ? Math.max(350000, W * H * 0.72)
          : 138000
      : Math.floor(1750000 * quality);
    const size = Math.min(
      devicePixelRatio,
      1.75,
      Math.sqrt(limit / (canvas.clientWidth * canvas.clientHeight)),
    );
    const width = Math.round(canvas.clientWidth * size),
      height = Math.round(canvas.clientHeight * size);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    const palette = themes[index % themes.length];
    clock.value = t;
    scene.background = new C(0x05162a);
    scene.fog.color.set(palette[0]);
    scene.fog.density = run ? 0.019 : home ? 0.026 : 0.009;
    mist.value.set(palette[0]).convertLinearToSRGB();
    accent.value.set(palette[1]).convertLinearToSRGB();
    deep.value.set(palette[2]).convertLinearToSRGB();
    rim.color.set(palette[3]);
    sky.visible = home || run;
    gallery.visible = home;
    advent.visible = run;
    studio.visible = !sky.visible;
    camera.aspect = W / H;
    camera.clearViewOffset();
    camera.fov = 55;
    camera.position.set(0.13 * sin(t * 0.4), 0.18 * cos(t * 0.32), 7.8);
    dust.position.set(0.34 * sin(0.25 * t), 0.5 * cos(0.44 * t), run ? t * 0.33 : 0);
    let projection = null;
    if (run) {
      const scale = (188 * roadWidth) / 3.6;
      const dist = (0.94 * H) / scale,
        travel = t * dist * 0.64;
      const sway = 0.34 * state.x;
      camera.fov = (2 * Math.atan(0.5 / 0.94) * 180) / pi;
      camera.position.set(sway, (0.57 * H) / scale, dist);
      camera.setViewOffset(W, H, -sway * scale, H * 0.25, W, H);
      distance.value = travel;
      runnerX.value = 1.8 * state.x;
      deck.position.z = travel % 8;
      cliff.position.z = travel % 30;
      citadel.visible = true;
      citadel.position.z = (6 * t) / finishAt;
      const high = clamp((0.373 * H) / scale, 3.8, 6.35);
      const pos = (lane, d) => {
        const z = 1 / (1 + 0.64 * d);
        return [200 + scale * ((lane * 3.6 - sway) * z + sway), H * (0.25 + 0.57 * z)];
      };
      projection = { pos, high: high * scale };
      for (const door of doors) door.frame.visible = false;
      const front = state.gates.find((g) => !g.done);
      gatesZ.value = -((front?.at ?? finishAt) - t) * dist * 0.64;
      glowA.value.set(0xffab42).convertLinearToSRGB();
      glowB.value.copy(glowA.value);
      for (const g of state.gates) {
        const d = g.at - t;
        if (d < -0.34 || d > 6.1 || (!g.done && g !== front)) continue;
        for (const side of lanes) {
          const { frame, hue } = doors[(g.done ? 2 : 0) + (side > 0 ? 1 : 0)];
          const option = g.options[g.side === side ? 0 : 1];
          const full = state.gem.q[option.k] === 100;
          hue.value
            .set(gateColors[option.value < 0 ? 1 : option.label ? option.choice + 2 : full ? 4 : 0])
            .convertLinearToSRGB();
          if (g === front) (side < 0 ? glowA : glowB).value.copy(hue.value);
          frame.visible = true;
          frame.position.set(side * 1.8, min(0, d) * high * 4, -d * dist * 0.64);
          frame.scale.set(1, high / 5, 1);
        }
      }
      const finish = doors[4];
      if (!front) {
        finish.frame.visible = true;
        finish.frame.position.set(0, 0, gatesZ.value);
        finish.frame.scale.set(2, high / 4, 1);
        finish.hue.value.copy(glowA.value);
      }
      let i = 0;
      for (const a of state.crystals) {
        const d = a.at - t;
        if (a.done || d > 3 || (front && front.at < a.at)) continue;
        const { spot, chip, trap, ward } = loot[i++];
        const pull = state.magnet === a.wave ? pow(clamp(1 - d / 0.78), 2) : 0;
        const x = 1.8 * (a.side + (state.x - a.side) * pull);
        spot.visible = true;
        spot.position.z = -d * dist * 0.64;
        chip.visible = !a.guard;
        ward.visible = a.guard;
        trap.visible = a.spike;
        trap.position.x = -a.side * 1.8;
        const obj = a.guard ? ward : chip;
        obj.position.set(x, 0.51 + 0.07 * sin(5 * t + a.at), 0);
        obj.rotation.y = a.guard ? 0.43 * sin(3 * t) : 3 * t + a.at;
        obj.scale.setScalar(clamp(50 / scale, 0.84, 1.2));
      }
      for (; i < loot.length; i++) loot[i].spot.visible = false;
    } else if (home) {
      citadel.position.z = -8;
      citadel.visible = false;
      const r = wide ? min(W * 0.165, 171) : min(133, H * 0.15);
      const z = ((H / 2 / Math.tan((camera.fov * pi) / 360)) * 2.56) / r;
      camera.position.set(0.36 * sin(t * 0.36), 0.22 * cos(t * 0.47), z);
      camera.setViewOffset(W, H, wide ? -W * 0.208 : 0, H * (wide ? 0.015 : 0.045), W, H);
      dial.position.set(camera.position.x, camera.position.y, 0);
      wheel.rotation.set(0.16 * sin(t * 0.58), 0.18 * cos(t * 0.48), 0.047 * t);
    }
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return projection;
  }
  return display;
}
