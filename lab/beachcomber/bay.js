"use strict";
function createBay(renderer, art) {
  const T = THREE,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.035, 550);
  camera.rotation.order = "YXZ";
  const fog = (scene.fog = new T.FogExp2(0xc1e1ea, 0.0086));
  const hemi = new T.HemisphereLight(0xfffcf6, 0xb09274, 1.36),
    sun = new T.DirectionalLight(0xfff3d9, 2.18);
  sun.position.set(0.66, 1, -0.82);
  scene.add(hemi, sun);
  function tex(img, wrap = T.RepeatWrapping) {
    const t = new T.Texture(img);
    t.wrapS = t.wrapT = wrap;
    t.needsUpdate = true;
    t.anisotropy = 2;
    return t;
  }
  const shadeMap = sheet(2048),
    shade = shadeMap.getContext("2d");
  shade.fillStyle = "white";
  shade.fillRect(0, 0, 2048, 2048);
  shade.translate(1024, 512);
  shade.scale(25.6, 51.2);
  const uniforms = {
    clock: { value: 0 },
    dusk: { value: 0 },
    field: { value: tex(art[0]) },
    skyMap: { value: tex(art[1], T.MirroredRepeatWrapping) },
    sandMap: { value: tex(art[2], T.MirroredRepeatWrapping) },
    shadeMap: { value: tex(shadeMap, T.ClampToEdgeWrapping) },
  };
  function shore(x) {
    return 0.76 * Math.sin(0.285 * x) + 0.32 * Math.sin(0.52 * x) - 0.009 * x * x;
  }
  function ground(x, z) {
    const d = z - shore(x);
    return (
      0.096 * d +
      0.032 * Math.sin(1.43 * x + 0.49 * z) * Math.sin(z * 1.6) +
      0.012 * Math.cos(2.4 * z - 0.6 * x) +
      Math.max(0, d - 6) *
        (0.11 + 0.06 * Math.sin(0.41 * x + 0.22 * z) + 0.039 * Math.cos(z * 0.62))
    );
  }
  function tide(x, z, t) {
    return (
      0.128 * Math.sin(t * 0.91 + 0.36 * x - 0.43 * z + 0.22 * Math.sin(x * 1.31)) +
      0.036 * Math.sin(0.94 * x - 1.6 * z + t * 1.35) +
      0.022 * Math.cos(2.14 * x + 0.78 * z + t * 1.9)
    );
  }
  uniforms.shadeMap.value.flipY = false;
  uniforms.splash = { value: new T.Vector3(0, 0, -10) };
  const gl = `
uniform float clock,dusk;uniform vec3 splash;
uniform sampler2D field,skyMap,sandMap,shadeMap;
varying vec3 wp;
varying float floorY;
float n(vec2 p){return texture2D(field,p).r;}
float shore(float x){return .76*sin(.285*x)+.32*sin(.52*x)-.009*x*x;}
float terrain(vec2 p){
  float x=p.x,z=p.y,d=z-shore(x);
  return .096*d+.032*sin(1.43*x+.49*z)*sin(z*1.6)+.012*cos(2.4*z-.6*x)+max(0.,d-6.)*(.11+.06*sin(.41*x+.22*z)+.039*cos(z*.62));
}
float wave(vec2 p){
  float t=clock,x=p.x,z=p.y;
  return .128*sin(t*.91+.36*x-.43*z+.22*sin(x*1.31))+.036*sin(.94*x-1.6*z+t*1.35)+.022*cos(2.14*x+.78*z+t*1.9);
}
vec3 skyColor(vec3 ray){
  vec3 sun=normalize(mix(vec3(.66,.83,-.82),vec3(.69,.136,-.83),dusk));
  float h=max(.0,ray.y),s=max(.0,dot(ray,sun));
  vec2 cuv=ray.xz/(h+.055)*.061+vec2(.55+clock*.00051,.4);
  float cloud=smoothstep(.54,.734,n(cuv)+.055*n(cuv*4.1))*(1.-smoothstep(.41,.89,h));
  vec3 blue=mix(vec3(.785,.903,.943),vec3(.056,.443,.772),pow(h,.51));
  vec3 clr=mix(blue,vec3(.99,.994,1.),cloud*.91*smoothstep(.02,.17,h));
  vec3 clouds=texture2D(skyMap,vec2(.5+atan(ray.x,-ray.z)*.31831+clock*.00037,clamp(.076+1.66*h,.076,.99))).rgb;
  clr=mix(clr,clouds,.93*smoothstep(.002,.059,h)*(1.-smoothstep(.41,.57,h)));
  clr+=vec3(.39,.34,.22)*pow(s,23.);
  vec3 duskSky=mix(vec3(1.,.627,.406),vec3(.166,.254,.49),smoothstep(.0,.63,h));
  duskSky+=vec3(.45,.27,.15)*cloud+vec3(.6,.32,.11)*pow(s,25.);
  clr=mix(clr,duskSky,dusk);
  return mix(clr,vec3(1.,1.,.92),smoothstep(.99964,.99983,s));
}
vec3 haze(vec3 color,float d){
 return mix(color,mix(vec3(.723,.87,.934),vec3(.946,.69,.553),dusk),1.-exp(-d*d*.000054));
}
`;
  function custom(geo, vert, frag, extra = {}) {
    let material = new T.ShaderMaterial({
      uniforms,
      vertexShader:
        gl + "void main(){" + vert + ";gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}",
      fragmentShader: gl + "void main(){" + frag + "}",
      ...extra,
    });
    let obj = new T.Mesh(geo, material);
    obj.frustumCulled = false;
    scene.add(obj);
    return obj;
  }
  const sky = custom(
    new T.SphereGeometry(356, 40, 22),
    "wp=position+cameraPosition",
    "gl_FragColor=vec4(skyColor(normalize(wp-cameraPosition)),1.);",
    { side: T.BackSide, depthWrite: false },
  );
  sky.renderOrder = 3;
  function grid(w, h, cols, rows, cz) {
    const plane = new T.PlaneGeometry(w, h, cols, rows);
    plane.rotateX(-Math.PI / 2);
    plane.translate(0, 0, cz);
    return plane;
  }
  const beach = custom(
    grid(96, 50, 268, 142, 3),
    "wp=position;wp.y=terrain(wp.xz)",
    `
 vec2 p=wp.xz;
 float dist=length(wp-cameraPosition);
 float h=terrain(p);
 float salt=n(p*.36);
 float wet=1.-smoothstep(.153,.239,h+.027*(salt-.5));
 float sheen=wet*(1.-smoothstep(.0,.225,h-wave(p)));
 vec2 uv=p*.276+.042*n(p*.044);
 vec3 c=texture2D(sandMap,uv).rgb*.66+texture2D(sandMap,p*.934+salt*.006).rgb*.34;
 float speck=texture2D(field,p*.281).b;
 float grain=texture2D(field,p*.19+.3).b;
 c+=.091*(salt-.5)+.22*(speck-.5)+.25*(n(p*.045)-.5);
 float ripple=sin(p.x*3.+p.y*23.+6.*n(p*.16)+3.*salt);
 c*=.992+.023*ripple;
 vec3 viewDir=normalize(cameraPosition-wp);
 float fres=pow(1.-max(viewDir.y,0.),3.);
 vec3 sky=vec3(0.);
 if(sheen>.0)sky=skyColor(reflect(-viewDir,normalize(vec3(.012*ripple,1.,.043*salt))));
 vec3 damp=c*vec3(.63,.654,.664);
 damp=mix(damp,sky,(.18+.64*fres)*sheen);
 damp+=smoothstep(.79,.99,grain)*.3*sheen;
 c=mix(c,damp,wet);
 float shadow=texture2D(shadeMap,p/vec2(80.,40.)+vec2(.5,.25)).r;
 c*=mix(vec3(.49,.572,.71),vec3(1.035,1.,.986),shadow);
 float dry=smoothstep(1.5,2.8,h+.9*(salt-.5)+.45*(grain-.5));
 c=mix(c,vec3(.24,.34,.113)*(1.+.68*(salt-.5)+.4*(speck-.5)),dry);
 c*=mix(vec3(1.),vec3(1.05,.704,.567),dusk);
 gl_FragColor=vec4(haze(c,dist),1.);
`,
  );
  const water = custom(
    grid(104, 27, 282, 133, -5),
    "wp=position;wp.z-=pow(max(0.,-12.-wp.z),2.)*5.;wp.x+=sign(wp.x)*pow(max(0.,abs(wp.x)-31.),2.)*.52;floorY=terrain(wp.xz);wp.y=wave(wp.xz)+.065*sin(wp.z*1.9-clock*1.51+sin(wp.x*.54))*smoothstep(.0,2.,-floorY)",
    `
 vec2 p=wp.xz;float t=clock;
 float dist=length(cameraPosition-wp);
 vec3 eye=normalize(cameraPosition-wp);
 float dep=max(0.,wp.y-terrain(p));
 float a=n(p*.064+vec2(.005*t,-.041*t));
 float b=n(p*.197+vec2(.016*t,.027*t)+a*.068);
 float f=n(p*vec2(.34,.61)+vec2(-.017*t,-.07*t)+vec2(b,a)*.076);
 vec2 slope=vec2(n(p*.34+vec2(t*.03,.08)+.083*a)-.5,f-.5);
 slope+=vec2(.38*(a-.5),.64*(b-.5));
 vec3 normal=normalize(vec3(slope.x*.48+.035*sin(p.x*2.+t),1.,slope.y*.65+.067*cos(p.y*1.9-t*1.5)));
 vec3 light=normalize(mix(vec3(.66,.83,-.82),vec3(.69,.136,-.83),dusk));
 float fres=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
 vec3 refl=reflect(-eye,normal);
 float spec=pow(max(0.,dot(refl,light)),185.);
 vec3 deep=mix(vec3(.028,.505,.604),vec3(.009,.186,.344),smoothstep(1.,6.,dep));
 vec3 water=mix(vec3(.123,.776,.725)+.21*(a-.5),deep,smoothstep(.22,1.75,dep));
 float clarity=1.-smoothstep(.01,.65,dep);
 float caustic=1.-smoothstep(.035,.38,texture2D(field,p*.096+slope*.097-.016*t).g);
 vec3 bottom=texture2D(sandMap,p*.27+slope*.06).rgb*vec3(.82,.99,1.14);
 water=mix(water,bottom,clarity*.68);
 water+=vec3(.23,.27,.22)*caustic*smoothstep(0.,.26,dep)*(1.-smoothstep(.35,1.4,dep));
 water+=.15*(f-.5)+.1*(a-.5);
 water*=mix(vec3(1.),vec3(.88,.661,.62),dusk);
 water=mix(water,skyColor(refl),.078+.62*fres);
 water+=vec3(1.,.972,.84)*spec*.96;
 float lip=dep+(a-.5)*.045+(b-.5)*.022;
 vec2 v=p*.27+vec2(slope.x,b)*.09-vec2(.004,.024)*t;
 vec3 foam=texture2D(field,v).rgb,small=texture2D(field,v*2.7+.036*t).rgb;
 float lace=1.-smoothstep(.0,.56,foam.g);
 float froth=clamp(.19+lace*.79+small.b*.44-.33*small.g,0.,1.);
 float rim=1.-smoothstep(.004,.024,lip);
 float white=clamp((1.09-lip*8.+1.06*(foam.r-.5)+1.2*(b-.5))*froth+rim,0.,1.);
 float ridge=sin(1.57*p.y-t*1.52+1.23*a+sin(.52*p.x+t*.27)*.73);
 float crest=smoothstep(.59,.99,ridge)*smoothstep(.09,.28,dep)*(1.-smoothstep(.37,1.36,dep));
 white=max(white,crest*clamp((.69+f-.46)*froth*1.67,0.,1.));
 float age=t-splash.z;
 float pulse=length(p-splash.xy)-age*.87;
 float circle=(1.-smoothstep(.0,.046,abs(pulse+.043*(a-.5))))*(1.-smoothstep(.12,1.31,age));
 white=max(white,circle*.66);
 water*=1.-.19*crest;
 vec3 foamLight=mix(vec3(.965,.997,1.),vec3(1.,.813,.713),dusk);
 water=mix(water,foamLight*(.86+.17*small.b),white);
 water*=.83+.17*texture2D(shadeMap,p/vec2(80.,40.)+vec2(.5,.25)).r;
 gl_FragColor=vec4(haze(water,dist),clamp(.24+dep*2.3+white*.69,.0,1.));
`,
    { transparent: true, side: T.DoubleSide, depthWrite: false, forceSinglePass: true },
  );
  water.renderOrder = 2;
  const fogDay = new T.Color(0xc1e1ea),
    fogDusk = new T.Color(0xf5b289),
    sunDay = new T.Color(0xfff6e1),
    sunDusk = new T.Color(0xff9556);
  function update(t, d) {
    uniforms.clock.value = t;
    uniforms.dusk.value = d;
    fog.color.copy(fogDay).lerp(fogDusk, d);
    sun.color.copy(sunDay).lerp(sunDusk, d);
    hemi.intensity = 1.42 - 0.48 * d;
  }
  return { scene, camera, shade, ground, shore, tide, update, uniforms, renderer };
}
