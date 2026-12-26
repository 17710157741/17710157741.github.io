// Faceted stone and its setting share one rotation. Local +Z points toward the viewer.
const atelier = (() => {
  const T = window.THREE;
  if (!T) return null;
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  });
  const renderer = gl
    ? new T.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true })
    : null;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.01, 30);
  camera.position.z = 10;
  const V = T.Vector3,
    holder = new T.Group();
  scene.add(holder);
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
  let modelKey = "";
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
  }
  // Centre the complete piece, including the metal behind the stone.
  const centres = [new V(0, 0.66, -1.02), new V(0, -0.61, -0.87), new V(0, 0.35, -1.29)];
  function render(ctx, g, x, y, r, yaw, pitch, t, pose, exporting = false) {
    const design = g.design?.length ? (g.id - 12) % 3 : -1;
    holder.position.set(0, 0, 0);
    if (pose) {
      holder.quaternion.copy(pose);
      const size = design < 0 ? 1.06 : [0.49, 0.57, 0.53][design];
      holder.scale.setScalar(size);
      if (design >= 0)
        holder.position.copy(centres[design]).multiplyScalar(-size).applyQuaternion(pose);
    } else {
      holder.rotation.set(pitch, yaw, 0);
      holder.scale.setScalar(mountScale(g));
    }
    if (!renderer) {
      holder.updateMatrix();
      return jewel(
        ctx,
        g,
        x + holder.position.x * r,
        y - holder.position.y * r,
        (r * holder.scale.x) / mountScale(g),
        holder.rotation.y,
        holder.rotation.x,
        t,
        holder.matrix.elements,
      );
    }
    cut(g);
    mount(g);
    const resolution = exporting ? 1080 : pose ? 640 : r <= 70 ? 256 : 540;
    if (surface.width !== resolution) renderer.setSize(resolution, resolution, false);
    const extent = pose ? 1.4 : design >= 0 ? 1.99 : 1.32;
    if (camera.right !== extent) {
      camera.left = camera.bottom = -extent;
      camera.right = camera.top = extent;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    const a = extent * r;
    ctx.drawImage(surface, x - a, y - a, 2 * a, 2 * a);
  }
  return { render, gpu: !!gl };
})();
