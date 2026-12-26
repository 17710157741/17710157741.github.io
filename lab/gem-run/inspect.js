// Real-time inspection rig. Local +Z points toward the viewer.
// Each digit follows its own joint chain, with cross-sections transported
// along the chain so the leather deforms continuously at the knuckles.
const atelier = (() => {
  const T = window.THREE;
  if (!T) return null;
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  });
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const software =
    info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const renderer = gl
    ? new T.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true })
    : null;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.01, 30);
  camera.position.z = 10;
  const V = T.Vector3,
    rig = new T.Group(),
    hand = new T.Group(),
    holder = new T.Group();
  scene.add(rig);
  rig.add(hand, holder);
  // Cylinder UVs follow the moving seams. Shared grain supplies diffuse and relief maps.
  function leatherMap(palm) {
    const page = document.createElement("canvas");
    page.width = 512;
    page.height = 1024;
    const g = page.getContext("2d");
    const raw = g.createImageData(512, 1024);
    let seed = 127;
    for (let p = 0; p < raw.data.length; p += 4) {
      seed = (seed * 16807) % 2147483647;
      let k = (seed % 55) - 22;
      raw.data.set([46 + k * 0.8, 54 + k * 0.8, 73 + k, 255], p);
    }
    g.putImageData(raw, 0, 0);
    const stroke = (color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    };
    for (let i = 0; i < 512; i += 256) {
      g.beginPath();
      g.moveTo(i + 20, 0);
      g.lineTo(i + 20, 1024);
      stroke("#131422", 12);
      stroke("#8b8276", 3);
      g.setLineDash([10, 8]);
      stroke("#e5b973", 3);
      g.setLineDash([]);
      for (let j of palm ? [180, 420, 670, 823] : [148, 400, 733]) {
        g.beginPath();
        g.moveTo(i + 20, j);
        g.quadraticCurveTo(i + 135, j + 74, i + 276, j);
        stroke("#131626", 11);
        stroke("#866344", 4);
        stroke("#ffd58d", 1.8);
      }
      if (palm) {
        for (let j of [570, 886]) {
          g.beginPath();
          g.moveTo(i + 142, j - 86);
          g.lineTo(i + 230, j);
          g.lineTo(i + 142, j + 86);
          g.lineTo(i + 54, j);
          g.closePath();
          g.fillStyle = "#132237";
          g.fill();
          stroke("#c39857", 5);
          g.beginPath();
          g.moveTo(i + 142, j - 65);
          g.lineTo(i + 163, j);
          g.lineTo(i + 142, j + 65);
          g.lineTo(i + 121, j);
          g.closePath();
          g.fillStyle = "#f8c677";
          g.fill();
        }
      }
    }
    const texture = new T.CanvasTexture(page);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = T.RepeatWrapping;
    return new T.MeshPhongMaterial({
      map: texture,
      bumpMap: texture,
      bumpScale: 0.0018,
      specular: 0x404863,
      shininess: 19,
      side: T.DoubleSide,
    });
  }
  const leather = leatherMap(false),
    hide = leatherMap(true);
  const onyx = new T.MeshPhongMaterial({
    color: 0x101324,
    specular: 0x9497ad,
    shininess: 40,
    side: T.DoubleSide,
  });
  const gold = new T.MeshPhongMaterial({
    color: 0xdf9840,
    specular: 0xffe6ae,
    shininess: 48,
    side: T.DoubleSide,
  });
  const lining = new T.MeshPhongMaterial({
    color: 0x136b79,
    specular: 0x9fe6d9,
    shininess: 50,
    side: T.DoubleSide,
  });
  scene.add(new T.HemisphereLight(0xffecc9, 0x405791, 1.05));
  function light(color, intensity, x, y, z) {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xffdda0, 2.2, -4, 7, 3);
  light(0x5dcbff, 3.8, 1, 1, -3);
  light(0xfba257, 1.1, 5, 0, 1);
  const bounce = new T.PointLight(0x83fffc, 1.15, 3);
  holder.add(bounce);
  const parts = [];
  // Profiles are [distance along curve, radius, depth, material].
  function sweep(closed, open, profile) {
    const seg = 24,
      geo = new T.BufferGeometry(),
      size = (seg + 1) * profile.length;
    const p = new T.BufferAttribute(new Float32Array(size * 3), 3);
    geo.setAttribute("position", p);
    let uv = [];
    for (let [t] of profile) for (let j = 0; j <= seg; j++) uv.push(j / seg, t);
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const indices = [];
    for (let i = 1; i < profile.length; i++) {
      geo.addGroup(indices.length, seg * 6, profile[i][3] || 0);
      for (let j = 0; j < seg; j++) {
        let a = (i - 1) * (seg + 1) + j,
          b = a + 1;
        indices.push(a, b, a + seg + 1, b, b + seg + 1, a + seg + 1);
      }
    }
    geo.setIndex(indices);
    // Merge adjacent strips with the same material.
    geo.groups = geo.groups.reduce((groups, g) => {
      let last = groups[groups.length - 1];
      if (last?.materialIndex === g.materialIndex) last.count += g.count;
      else groups.push(g);
      return groups;
    }, []);
    const mesh = new T.Mesh(geo, [open ? leather : hide, gold, onyx, lining]);
    mesh.frustumCulled = false;
    hand.add(mesh);
    const chain = closed.map((a) => new V(...a));
    const curve = new T.CatmullRomCurve3(chain);
    const update = (finger) => {
      if (open) chain.forEach((v, i) => v.fromArray(closed[i]).lerp(new V(...open[i]), finger));
      let normal = new V(0, 0, 1);
      profile.forEach(([u, w, h], i) => {
        const center = curve.getPoint(u),
          dir = curve.getTangent(u);
        const axis = normal.clone().cross(dir).normalize();
        normal = dir.clone().cross(axis).normalize();
        for (let j = 0; j <= seg; j++) {
          const a = (j * TAU) / seg,
            v = center
              .clone()
              .addScaledVector(axis, cos(a) * w)
              .addScaledVector(normal, sin(a) * (h || w));
          p.setXYZ(i * (seg + 1) + j, v.x, v.y, v.z);
        }
      });
      p.needsUpdate = true;
      geo.computeVertexNormals();
      const norm = geo.attributes.normal;
      for (let i = 0; i < size; i += seg + 1) {
        const v = new V()
          .fromBufferAttribute(norm, i)
          .add(new V().fromBufferAttribute(norm, i + seg))
          .normalize();
        for (let j of [i, i + seg]) norm.setXYZ(j, v.x, v.y, v.z);
      }
    };
    update(0);
    if (open) parts.push(update);
  }
  sweep(
    [
      [2.45, -6.8, -0.52],
      [1.64, -2.66, -0.72],
      [1.22, -1.96, -0.82],
      [0.58, -1.24, -0.88],
      [0.12, -0.52, -0.85],
    ],
    null,
    [
      [0, 0.82, 0.67],
      [0.21, 0.69, 0.56],
      [0.28, 0.6, 0.51],
      [0.3, 0.72, 0.56, 1],
      [0.32, 0.72, 0.56, 1],
      [0.33, 0.68, 0.55, 2],
      [0.39, 0.67, 0.54, 3],
      [0.4, 0.72, 0.57, 1],
      [0.425, 0.72, 0.57, 1],
      [0.44, 0.63, 0.49, 1],
      [0.452, 0.61, 0.47, 2],
      [0.46, 0.635, 0.48, 1],
      [0.47, 0.635, 0.48, 1],
      [0.48, 0.58, 0.43, 2],
      [0.55, 0.65, 0.41],
      [0.62, 0.77, 0.45],
      [0.75, 0.93, 0.49],
      [0.82, 0.94, 0.46],
      [0.9, 0.87, 0.39],
      [0.95, 0.77, 0.34],
      [0.99, 0.53, 0.2],
      [1, 0.01, 0.01],
    ],
  );
  function finger(closed, open, r, ring = false) {
    let profile = [
      [0, 0.84],
      [0.12, 1.05],
      [0.21, 1],
      [0.28, 0.94],
      [0.3, 0.98],
      [0.32, 1],
      [0.338, 0.925],
      [0.36, 0.98],
      [0.39, 0.99],
      [0.44, 0.93],
      [0.51, 0.91],
      [0.58, 0.87],
      [0.62, 0.91],
      [0.65, 0.89],
      [0.666, 0.83],
      [0.69, 0.86],
      [0.71, 0.89],
      [0.75, 0.9],
      [0.8, 0.89],
      [0.85, 0.88],
      [0.91, 0.79],
      [0.96, 0.6],
      [0.988, 0.36],
      [1, 0.004],
    ];
    if (ring)
      profile.splice(
        8,
        4,
        [0.38, 1.03, 1],
        [0.395, 1.09, 1],
        [0.42, 1.09, 1],
        [0.435, 1.05, 2],
        [0.5, 1.045, 3],
        [0.515, 1.09, 1],
        [0.54, 1.09, 1],
        [0.55, 0.91, 1],
      );
    else profile.splice(16, 0, [0.699, 0.92, 1], [0.711, 0.92, 1]);
    sweep(
      closed,
      open,
      profile.map(([u, f, m]) => {
        let taper = 1.15 - 0.19 * u + (r > 0.3 ? 0.45 : 0) * pow(1 - u, 2);
        return [u, r * f * taper, r * f * taper * 0.91, m];
      }),
    );
  }
  // Ulnar side to index, then opposing thumb.
  finger(
    [
      [0.12, -1.59, -0.84],
      [-0.54, -1.84, -0.43],
      [-0.66, -1.62, 0.06],
      [-0.16, -1.41, 0.23],
    ],
    [
      [0.12, -1.59, -0.84],
      [-0.66, -1.76, -0.65],
      [-1.06, -1.62, -0.3],
      [-1.25, -1.44, 0.19],
    ],
    0.192,
  );
  finger(
    [
      [0.07, -1.23, -0.88],
      [-0.78, -1.16, -0.59],
      [-0.93, -1.04, 0.073],
      [-0.25, -0.98, 0.39],
    ],
    [
      [0.07, -1.23, -0.88],
      [-0.85, -1.27, -0.67],
      [-1.42, -1.17, -0.28],
      [-1.65, -0.91, 0.24],
    ],
    0.219,
    true,
  );
  finger(
    [
      [0.16, -0.87, -0.95],
      [-0.81, -0.68, -0.67],
      [-1.015, -0.46, -0.12],
      [-0.44, -0.59, 0.19],
    ],
    [
      [0.16, -0.87, -0.95],
      [-0.85, -0.76, -0.73],
      [-1.44, -0.57, -0.39],
      [-1.67, -0.28, 0.13],
    ],
    0.233,
  );
  finger(
    [
      [0.63, -0.69, -0.88],
      [-0.1, -0.11, -0.86],
      [-0.77, 0.35, -0.51],
      [-0.48, 0.31, 0.11],
    ],
    [
      [0.63, -0.69, -0.88],
      [-0.24, -0.32, -0.96],
      [-0.84, -0.11, -0.64],
      [-1.38, 0.05, -0.21],
    ],
    0.234,
    true,
  );
  finger(
    [
      [1.46, -1.49, -0.8],
      [1.35, -0.84, 0.13],
      [1.02, -0.47, 0.43],
      [0.39, -0.22, 0.32],
    ],
    [
      [1.46, -1.49, -0.8],
      [1.62, -0.96, 0.06],
      [1.68, -0.22, 0.44],
      [1.52, 0.46, 0.39],
    ],
    0.316,
  );
  const material = new T.ShaderMaterial({
    uniforms: {
      pigment: { value: new T.Color() },
      purity: { value: 1 },
      facets: { value: 12 },
      variation: { value: 0 },
      span: { value: new T.Vector2() },
    },
    side: T.DoubleSide,
    vertexShader: `
    varying mat3 room;
    varying vec3 pos, N, V;
    void main(){
      room=mat3(modelViewMatrix);pos=position;N=normal;V=vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying mat3 room;
    varying vec3 pos, N, V;
    uniform vec3 pigment;
    uniform float purity,facets,variation;
    uniform vec2 span;
    // Reflections of the two soft boxes, rim strip, windows and dark flags in the atelier.
    float soft(float d,float w){return 1.-smoothstep(w*.72,w,abs(d));}
    vec3 studio(vec3 v){
      float a=dot(v.xy,vec2(.80,.60)),b=dot(v.xy,vec2(-.60,.80));
      float key=soft(b-.56,.23)*soft(a+.21,.58);
      float rim=soft(a-.75,.095)*soft(b,.54)+soft(a+.83,.055)*soft(b+.1,.44);
      float sky=smoothstep(-.5,.85,v.y);
      float tiles=soft(sin(9.*v.x+2.*v.z),.56)*soft(v.y+.52,.16);
      return vec3(.08,.14,.23)*(.35+sky)+vec3(1.,.98,.93)*key*1.65+
      vec3(.63,.91,1.)*rim*2.7+vec3(1.,.76,.49)*tiles*1.26+
      vec3(.25,.58,1.)*pow(max(0.,v.z),9.)*.8;
    }
    void main(){
      vec3 eye=normalize(V),n=normalize(N);
      if(dot(n,eye)<0.)n=-n;

      vec3 ray=refract(-eye,n,.535);
      vec3 hit=pos;
      vec3 light=vec3(0.);
      float slice=6.2831853/facets;
      float path=0.;
      // Follow reflection through the pavilion. Recompute the azimuth after each bounce.
      for(int i=0;i<4;i++){
        bool lower=ray.z<0.;
        vec2 probe=(hit.xy+ray.xy*(.84-.5*length(hit.xy)))/span;
        float offset=lower?0.:.5;
        float az=(floor(atan(probe.y,probe.x)/slice+.5-offset)+offset)*slice;
        vec2 radial=vec2(cos(az),sin(az));
        vec3 plane=vec3(radial/span,lower?-1.24:1.55);
        float d=(.98-dot(hit,plane))/max(.12,dot(ray,plane));
        if(!lower&&ray.z>.05&&hit.z+ray.z*d>.37){
          plane=vec3(0.,0.,1.);d=(.37-hit.z)/ray.z;
        }
        hit+=ray*clamp(d,.015,1.58);
        path+=clamp(d,.015,1.58);
        ray=reflect(ray,normalize(plane));
        vec3 sampleDir=normalize(room*(ray+.24*hit));
        light+=studio(sampleDir)*(.65-.114*float(i));
      }
      vec3 reflected=normalize(room*reflect(-eye,n));
      vec3 window=studio(normalize(reflected+room*pos*.37/length(room[0])));
      float slope=1.-clamp(dot(n,eye),0.,1.);
      float edge=pow(slope,2.4);
      float value=dot(light,vec3(.26,.59,.15));
      vec3 pigment2=mix(pigment.brg,pigment.gbr,smoothstep(-.9,.9,pos.x));
      vec3 body=mix(pigment,pigment2,.009+.036*smoothstep(.15,1.,value));
      vec3 color=body*(.16+.63*light+.44*value)*exp(-.09*path);
      color+=sqrt(body)*max(0.,value-.49)*.47;
      color+=vec3(.67,.87,1.)*pow(max(0.,value-.97),2.)*.74;
      float frost=1.-purity;
      float vein=smoothstep(.96,1.,sin(pos.x*39.+sin(pos.y*17.+variation)*3.+pos.y*14.));
      color=mix(color,vec3(.18,.24,.34)+body*.22,frost*(.36+vein*.23));
      color+=window*(.047+.42*edge)+edge*vec3(.21,.32,.4);
      // A sharp highlight crossing the table; highlight rolloff retains the stone's hue.
      vec3 point=normalize(room*pos);
      float sheen=dot(normalize(reflected+.28*point),normalize(vec3(-.44,.55,.72)));
      color+=pow(max(0.,sheen),60.)*.73;
      color=1.-exp(-color*1.56);
      gl_FragColor=vec4(pow(clamp(color,0.,1.),vec3(.94)),1.);
    }`,
  });
  const stone = new T.Mesh(new T.BufferGeometry(), material);
  holder.add(stone);
  const mount = gl ? makeMount(T, holder) : null;
  let modelKey = "",
    previous = -1;
  function cut(g) {
    const id = g.id,
      [, hue, , n, w, h, shape] = stones[id],
      quality = g.q[2],
      key = [id, ...g.q, g.seed].join("/");
    if (modelKey === key) return;
    modelKey = key;
    const verts = [];
    function v(i, d, z) {
      let a = ((i + (shape === 2 ? 0.5 : 0)) * TAU) / n,
        x = sin(a),
        y = cos(a);
      if (shape === 1 || shape === 2) {
        let e = shape === 1 ? 0.7 : 0.37;
        x = Math.sign(x) * pow(abs(x), e);
        y = Math.sign(y) * pow(abs(y), e);
      }
      if (shape === 3) x *= 0.85 - 0.44 * y;
      if (shape === 4) x *= 1 - 0.76 * y * y;
      if (shape === 5) x *= 1 + 0.42 * y;
      let size = d * (1 + 0.0014 * (100 - quality) * sin((i % n) * 45.53 + g.seed * 3.1));
      return [x * w * size, y * h * size, z];
    }
    const rings = [
      [0, -0.8, 0],
      [0.69, -0.32, 0.5],
      [1, -0.05, 0],
      [1, 0.035, 0],
      [0.82, 0.24, 0.5],
      [0.54, 0.37, 0],
      [0, 0.37, 0],
    ];
    for (let k = 1; k < rings.length; k++)
      for (let i = 0; i < n; i++) {
        const at = (j, t) => v(j + (shape === 2 ? 0 : rings[t][2]), rings[t][0], rings[t][1]);
        const A = at(i, k - 1),
          B = at(i + 1, k - 1),
          C = at(i, k),
          D = at(i + 1, k);
        if (k > 1) verts.push(...A, ...C, ...B);
        if (k < 6) verts.push(...B, ...C, ...D);
      }
    stone.geometry.dispose();
    stone.geometry = new T.BufferGeometry();
    stone.geometry.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    stone.geometry.computeVertexNormals();
    const u = material.uniforms;
    u.pigment.value.setHSL(
      hue / 360,
      (id === 11 ? 0.33 : 0.98) * (0.61 + 0.0039 * g.q[1]),
      id === 11 ? 0.71 : id === 1 || id === 13 ? 0.455 : 0.521,
    );
    u.purity.value = g.q[0] / 100;
    u.span.value.set(w, h);
    u.facets.value = n;
    u.variation.value = g.seed;
    bounce.color.copy(u.pigment.value);
  }
  // In software-only browser panes draw the actual deformed mesh with a
  // small CPU depth buffer. The same joint poses drive both render paths.
  const cpu = gl ? null : surface.getContext("2d");
  const pixels = cpu?.createImageData(400, 464),
    depth = cpu && new Float32Array(400 * 464);
  function fallback(ctx, g, x, y, r, t, free) {
    if (surface.width !== 400) {
      surface.width = 400;
      surface.height = 464;
    }
    scene.updateMatrixWorld();
    const meshPoint = new V(),
      norm = new V(),
      mat = new T.Matrix3();
    const buffer = pixels.data;
    const colors = [
      [49, 58, 77],
      [227, 161, 70],
      [25, 24, 44],
      [29, 123, 128],
    ];
    const layer = (objects) => {
      buffer.fill(0);
      depth.fill(-Infinity);
      for (let m of objects) {
        const a = m.geometry.attributes,
          ix = m.geometry.index.array,
          points = [];
        mat.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < a.position.count; i++) {
          meshPoint.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld);
          norm.fromBufferAttribute(a.normal, i).applyMatrix3(mat);
          points.push([
            160 + meshPoint.x * 60,
            152 - meshPoint.y * 60,
            meshPoint.z,
            0.42 + max(0, norm.dot(keyLight)) * 0.82 + abs(norm.x) * 0.18,
            94 * pow(max(0, norm.dot(highlight)), 22),
          ]);
        }
        for (const group of m.geometry.groups) {
          const col = colors[group.materialIndex];
          for (let j = group.start; j < group.start + group.count; j += 3) {
            const a = points[ix[j]],
              b = points[ix[j + 1]],
              d = points[ix[j + 2]];
            const dx = b[0] - a[0],
              dy = b[1] - a[1],
              ex = d[0] - a[0],
              ey = d[1] - a[1],
              det = dx * ey - dy * ex;
            if (det >= -0.0001) continue;
            const minX = max(0, Math.floor(min(a[0], b[0], d[0]))),
              maxX = min(399, max(a[0], b[0], d[0]));
            const minY = max(0, Math.floor(min(a[1], b[1], d[1]))),
              maxY = min(463, max(a[1], b[1], d[1]));
            for (let v = minY; v <= maxY; v++)
              for (let u = minX; u <= maxX; u++) {
                const l = ((u - a[0]) * ey - (v - a[1]) * ex) / det,
                  f = ((v - a[1]) * dx - (u - a[0]) * dy) / det,
                  w = 1 - l - f;
                if (l < 0 || f < 0 || w < 0) continue;
                const i = v * 400 + u,
                  z = w * a[2] + l * b[2] + f * d[2];
                if (z < depth[i]) continue;
                depth[i] = z;
                let light = w * a[3] + l * b[3] + f * d[3],
                  shine = w * a[4] + l * b[4] + f * d[4];
                for (let k = 0; k < 3; k++) buffer[4 * i + k] = light * col[k] + shine;
                buffer[4 * i + 3] = 255;
              }
          }
        }
      }
      cpu.putImageData(pixels, 0, 0);
      ctx.drawImage(
        surface,
        x - (160 * r) / 60,
        y - (152 * r) / 60,
        (400 * r) / 60,
        (464 * r) / 60,
      );
    };
    const keyLight = new V(-0.4, 0.74, 0.46).normalize(),
      highlight = new V(-0.25, 0.44, 0.89).normalize();
    if (hand.visible) layer(hand.children.slice(0, -1));
    const pos = holder.getWorldPosition(new V());
    jewel(
      ctx,
      g,
      x + pos.x * r,
      y - pos.y * r,
      (holder.scale.x / mountScale(g)) * r,
      holder.rotation.y + rig.rotation.y,
      holder.rotation.x + rig.rotation.x,
      t,
      free ? holder.matrixWorld.elements : null,
    );
    if (hand.visible) layer(hand.children.slice(-1));
  }
  // Rotate around the centre of the whole setting, not the stone at its front.
  const centres = [new V(0, 0.66, -1.02), new V(0, -0.61, -0.87), new V(0, 0.35, -1.29)];
  const lastPose = new T.Quaternion(),
    offset = new V();
  function render(ctx, g, x, y, r, yaw, pitch, t, age, free, blend = 1) {
    cut(g);
    mount?.(g);
    const held = age !== undefined,
      baseRadius = r;
    // Once the glove is out of frame, spend the render budget on the facets.
    const solo = free && blend === 1;
    const resolution = solo
      ? held
        ? 640
        : 1080
      : held
        ? min(software ? 896 : 1536, max(768, Math.round(r * 11)))
        : r <= 70
          ? 256
          : 540;
    if (renderer && surface.width !== resolution) renderer.setSize(resolution, resolution, false);
    const extent = solo ? 1.4 : held ? 4.7 : g.design?.length ? 1.99 : 1.32;
    if (camera.right !== extent) {
      camera.left = camera.bottom = -extent;
      camera.right = camera.top = extent;
      camera.updateProjectionMatrix();
    }
    hand.visible = held;
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    holder.position.set(0, 0, 0);
    holder.rotation.set(pitch, yaw, 0);
    holder.scale.setScalar((held ? 0.78 : 1) * mountScale(g));
    if (held && (!free || blend < 1)) {
      const ease = (v) => {
        v = clamp(v);
        return v * v * (3 - 2 * v);
      };
      const windowed = (a, b, c, d) => ease((age - a) / (b - a)) - ease((age - c) / (d - c));
      const lift = ease(age / 0.77),
        turn = windowed(0.74, 1.56, 1.72, 2.45),
        reverse = windowed(1.86, 2.67, 2.8, 3.46);
      const toss = clamp((age - 3.13) / 0.84),
        arc = 4 * toss * (1 - toss),
        open = 1 - ease((age - 0.33) / 0.44) + windowed(3.08, 3.41, 3.68, 4.04);
      const catchIt = windowed(3.89, 4.05, 4.08, 4.44);
      const focus = windowed(0.65, 1.4, 2.66, 3.12) + ease((age - 4.1) / 0.58) * 0.6;
      if (abs(previous - open) > 0.001) {
        parts.forEach((move) => move(open));
        previous = open;
      }
      rig.position.set(
        0.56 * (1 - lift) - 0.13 * turn + 0.1 * reverse,
        -2.4 * (1 - lift) - 0.23 * catchIt + 0.035 * sin(t * 1.9),
        0,
      );
      rig.rotation.set(
        0.16 * turn - 0.19 * reverse + 0.06 * sin(t),
        -0.61 * turn + 0.53 * reverse + 0.11 * sin(t * 0.9) + 0.32 * sin(yaw),
        -0.48 * (1 - lift) + 0.29 * turn - 0.32 * reverse + 0.05 * sin(t * 0.92),
      );
      holder.position.set(-0.18 * arc, 0.96 * arc, 0.05);
      holder.rotation.set(
        (formOf(g.id) === "戒指" ? -0.14 : 0.23) + 0.23 * turn - 0.32 * reverse + toss * TAU,
        yaw -
          (formOf(g.id) === "戒指" ? 0.54 : 0.15) +
          0.37 * turn -
          0.51 * reverse +
          0.16 * sin(t * 1.17),
        -0.26 * arc,
      );
      hand.rotation.z = 0.16 * arc;
      hand.position.y = -0.44 * arc;
      r *= 1 + 0.14 * focus;
    }
    if (free) {
      // Detach from the idle wrist pose so even a rear or underside view stays still.
      hand.visible = held && blend < 1;
      if (hand.visible) hand.position.y -= blend * 5;
      hand.position.z = -blend * 2;
      rig.position.multiplyScalar(1 - blend);
      rig.quaternion.slerp(new T.Quaternion(), blend);
      holder.quaternion.copy(rig.quaternion).invert().multiply(free);
      const size = g.design?.length ? [0.49, 0.57, 0.53][(g.id - 12) % 3] : 1.06;
      // Cancel the wrist's breathing scale during inspection.
      r += (baseRadius - r) * blend;
      holder.scale.setScalar(holder.scale.x * (1 - blend) + size * blend);
      const centre = g.design?.length ? centres[(g.id - 12) % 3] : null;
      offset.set(0, 0, 0);
      if (centre) offset.copy(centre).multiplyScalar(-size).applyQuaternion(holder.quaternion);
      holder.position.lerp(offset, blend);
    } else {
      hand.position.z = 0;
      if (held) lastPose.copy(rig.quaternion).multiply(holder.quaternion);
    }
    if (!renderer) return fallback(ctx, g, x, y, r, t, free);
    renderer.render(scene, camera);
    const a = extent * r;
    ctx.drawImage(surface, x - a, y - a, 2 * a, 2 * a);
  }
  return { render, gpu: !!gl, pose: () => lastPose.clone() };
})();
