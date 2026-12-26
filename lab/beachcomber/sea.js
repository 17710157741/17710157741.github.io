"use strict";
const tau = 2 * Math.PI,
  clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x)),
  mix = (a, b, t) => a + (b - a) * t;
const $ = (q) => document.querySelector(q);
function prng(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function sheet(w, h = w) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
}
function fetchArt(id) {
  return new Promise((ok, no) => {
    const a = new Image();
    a.onload = () => ok(a);
    a.onerror = no;
    a.src = window.assets?.[id] || id + ".webp";
  });
}
function edge(x, t) {
  return (
    0.554 +
    0.051 * Math.sin(x * 2.9 + 0.3) +
    0.024 * Math.sin(x * 6 - 1.6) +
    0.103 * Math.sin(t * 0.89 + x * 0.87 + 0.3 * Math.sin(x * 6 + t * 0.36)) +
    0.018 * Math.sin(t * 1.78 + 1.74 * x - 0.36) +
    0.012 * Math.sin(13 * x + t * 0.71)
  );
}
const glsl = `
precision highp float;
varying vec2 uv;
uniform float time,aspect,offset,evening;
uniform sampler2D field,sky,sand;
const float horizon=.195;
float n(vec2 p){return texture2D(field,p).r;}
float band(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
float edge(float x,float t){
return .554+.051*sin(x*2.9+.3)+.024*sin(x*6.-1.6)+.103*sin(t*.89+x*.87+.3*sin(x*6.+t*.36))+.018*sin(t*1.78+1.74*x-.36)+.012*sin(13.*x+t*.71);
}
void main(){
float t=time;
float y=uv.y;float x=(uv.x-.5)*aspect;
float landX=x+offset;
float sun=x-.22*min(aspect,1.3)+.045*offset;
vec3 col;
if(y<horizon){
  vec2 q=vec2(.503+x*.455+offset*.030+.002*sin(t*.08),y/horizon);
  col=texture2D(sky,q).rgb;
  float glow=length(vec2(sun,y-.116));
  col+=vec3(.09,.077,.055)*exp(-12.*glow);
  vec3 golden=col*vec3(1.,.73,.65)+vec3(.41,.1,.047)*smoothstep(.0,.2,y);
  golden=min(vec3(1.,.81,.58),golden*vec3(1.,.94,.83)+vec3(.8,.57,.24)*exp(-12.*glow));
  golden=mix(golden,vec3(1.,1.,.91),1.-smoothstep(.019,.022,glow));
  col=mix(col,golden,evening);
}else{
  float a=y-horizon;
  float d=.04+a/.374;
  float near=smoothstep(.04,.77,d);
  float u=x+offset;
  vec2 ground=vec2(u,1.1*(y-.52))*(1.07-.38*(y-.5));
  ground.x+=offset*(1.-(1.07-.38*(y-.5)));
  vec2 s=vec2(ground.x,ground.y*1.51);
  s+=vec2(.5,.52)+vec2(.05,.038)*(n(s*.8)-.5);
  vec3 beige=texture2D(sand,s*.97).rgb;
  float curve=edge(u,t);
  vec2 curl=vec2(u*.55,y*1.05-.026*t);
  float r=n(curl+vec2(.007*t,0.))-.5;
  float z=n(curl*3.1+vec2(-.021*t,.062*t))-.5;
  float jitter=.046*r+.019*z+.007*(n(curl*9.34+vec2(.082*t,.022*t))-.5);
  float front=curve-y+jitter;
  float wetline=.674+.051*sin(u*2.9+.3)+.024*sin(u*6.-1.6)+.014*(n(ground*1.6)-.5);
  float wet=1.-smoothstep(wetline-.01,wetline+.038,y);
  vec3 base=beige*(1.+.13*(n(ground*.63)-.5));
  float glitter=exp(-abs(sun)*6.);
  float mirror=wet*(1.-smoothstep(.0,.17,-front));
  vec3 damp=base*vec3(.70,.685,.65);
  damp=mix(damp,vec3(.66,.813,.878)+.072*r,mirror*(.32+.25*glitter));
  float flicker=texture2D(field,s*2.37).b;
  damp+=mirror*glitter*vec3(.43,.384,.34)*pow(flicker,5.);
  col=mix(base,damp,wet);
  if(front>-.012){
    vec2 p=vec2((x+offset*d)/d,-1./d*.83);
    float disturbance=n(vec2(u*1.35+.021*t,y*3.1-.071*t));
    p.y+=smoothstep(.023,.16,a)*(.058*(disturbance-.5)+.011*sin(u*16.+t));
    float h1=n(p*vec2(.39,.89)+vec2(.006*t,-.056*t));
    float h2=n(p*vec2(.91,2.1)+vec2(.018*t,.048*t)+.06*h1);
    float h3=n(p*vec2(1.27,5.9)+vec2(-.019*t,-.105*t)+.085*h2);
    float height=(h1*.54+h2*.31+h3*.15);
    float slope=(height-.5)*1.6;
    float chop=texture2D(field,p*vec2(.47,1.3)+vec2(.034*t,.06*t)+.06*h2).b;
float wave=sin(p.y*14.-t*1.87+4.*h1+sin(3.2*p.x+t*.63)*.87+1.6*h3)*smoothstep(.0,.12,a);
    float rip=n(p*vec2(4.1,10.3)+vec2(.018*t,.168*t)+h2*.16);
float fleck=n(vec2(p.x*8.9,p.y*3.2)+vec2(.036*t,-.059*t)+.18*disturbance);
float shine=rip*.39+h3*.19+h2*.08+.025*wave+.14*chop+.25*fleck;
    vec3 deep=mix(vec3(.054,.281,.439),vec3(.012,.524,.644),smoothstep(.0,.14,a));
    vec3 shallow=vec3(.038,.714,.704)+.18*(n(p*.49+height*.015)-.5);
    vec3 water=mix(deep,shallow,smoothstep(.027,.32,a));
    float clarity=(1.-smoothstep(.015,.23,front))*near;
    vec2 causticUV=p*vec2(.36,.44)+vec2(.009*t,-.014*t)+vec2(h1,h2)*.059;
    float caustic=1.-smoothstep(.06,.33,texture2D(field,causticUV).g);
    float spot=n(p*.36+vec2(.01*t,0.));
    water+=(.14*(spot-.5)+slope*.28+vec3(.25,.34,.34)*(rip-.5))*smoothstep(.0,.046,a);
    vec3 sandy=texture2D(sand,s+.021*vec2(h1,h2)).rgb;
    water=mix(water,sandy*vec3(.8,1.,1.)+vec3(-.06,.07,.095),.68*clarity);
    water+=vec3(.21,.22,.155)*caustic*(.35+.65*h2)*near;
    float shadow=band(wave+.87,.47)*.096;
    water-=shadow*vec3(.65,.39,.27)*(1.-clarity);
    float whitecap=smoothstep(.66,1.,wave)*smoothstep(.56,.86,rip+.06*h1)*.35;
    water=mix(water,vec3(.78,.97,1.),whitecap*(1.-clarity));
    float sunPath=exp(-abs(sun)*(10.+6.*d));
    float glint=(smoothstep(.705,.824,shine)*(.28+sunPath*.95)+pow(max(0.,rip),16.)*.31)*smoothstep(.0,.064,a);
    water+=vec3(1.,1.,.96)*glint+vec3(.215,.22,.21)*sunPath*(.32+evening*.68)*h3;
    float back=front+.017*r+.009*z;
    // Successive breakers come in from offshore. The broken crest dissipates in the wash.
    float travel=fract(.14165*t-.033+.013*sin(5.*u));
    float crestY=.244+.301*travel*travel+.017*sin(u*4.2+t*.94)+.024*h1+z*.019;
    float crest=(crestY-y)+.011*(disturbance-.5)+.007*(fleck-.5);
    float breaker=smoothstep(.02,.21,travel)*(1.-smoothstep(.74,1.,travel))*smoothstep(.015,.092,front);
    float roller=band(crest+.006,.021)*breaker;
    water*=1.-roller*.28;
    float crestFoam=(band(crest-.005,.009)+.57*band(crest-.019,.023))*breaker;
    float comb=texture2D(field,vec2(p.x*.65,p.y*1.41-.037*t)+h2*.06).g;
    float white=clamp(crestFoam*(1.41-comb)*smoothstep(.27,.59,rip+.19*(fleck-.5))*(.77+.39*chop),0.,.95);
    water=mix(water,vec3(.92,.983,1.),white);
    vec2 v=vec2(u*1.08,(y-curve*.48)*3.9-t*.026);
    v+=vec2(r,z)*.084;
    vec3 bubble=texture2D(field,v).rgb;
    vec3 fines=texture2D(field,v*2.64+vec2(.025*t,-.033*t)).rgb;
    float lace=1.-smoothstep(.12,.48,bubble.g+.18*fines.g);
    float spray=1.-smoothstep(.05,.46,fines.g);
    float density=clamp(1.38-back*17.+(bubble.r-.5)*1.83+z*1.84,0.,1.);
    float thread=band(back-.008,.01)+band(back-.032,.009)*.68;
    float foam=clamp(density*(.15+lace*.63+spray*.49+fines.b*.25)+thread*.7,0.,1.);
    foam+=smoothstep(.66,.89,bubble.r)*spray*.57*(1.-smoothstep(.05,.16,front));
    float lip=front+.005*(fines.b-.5)+.003*(bubble.g-.5);
    float remnants=band(back-.056,.032)*smoothstep(.52,.78,fines.r);
    foam+=remnants*.64;
    water=mix(water,vec3(.94,1.,1.)*(.87+.185*fines.b),clamp(foam+band(lip,.006),0.,1.));
    col*=1.-.25*band(lip+.0025,.005);
    col=mix(col,water,smoothstep(-.0015,.0015,lip));
  }
  col=mix(col,col*vec3(1.02,.755,.66)+vec3(.17,.04,.05)*(1.-near)+vec3(.49,.222,.065)*glitter*mirror,evening);
}
col*=1.-.16*dot(uv-.5,uv-.5);
gl_FragColor=vec4(col,1.);
}`;
function createSea(el, art) {
  const gl = el.getContext("webgl", {
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return fallback(el, art);
  const program = gl.createProgram();
  function attach(type, s) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, s);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(
    gl.VERTEX_SHADER,
    "attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}",
  );
  attach(gl.FRAGMENT_SHADER, glsl);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc = (k) => gl.getUniformLocation(program, k);
  let b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  let a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const [i, name] of ["field", "sky", "sand"].entries()) {
    let tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const w = i === 1 ? 2048 : 1024,
      h = i === 1 ? 512 : 1024,
      temp = sheet(w, h);
    temp.getContext("2d").drawImage(art[i], 0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, temp);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      i === 1 ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_T,
      i === 1 ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(loc(name), i);
  }
  const uniforms = ["time", "aspect", "offset", "evening"].map(loc);
  return (t, ratio, offset, eve) => {
    gl.viewport(0, 0, el.width, el.height);
    [t, ratio, offset, eve].forEach((v, i) => gl.uniform1f(uniforms[i], v));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
function fallback(el, art) {
  const c = el.getContext("2d");
  return (t, ratio, off, eve) => {
    const w = el.width,
      h = el.height;
    c.drawImage(art[2], 0, 0.36 * h, w, 0.64 * h);
    function line(diff) {
      c.beginPath();
      c.moveTo(0, h * 0.19);
      for (let x = 0; x <= w + 4; x += 3) {
        let q = (x - w * 0.5) / h + off;
        c.lineTo(
          x,
          h * (edge(q, t) + diff + 0.006 * Math.sin(67 * q + t) + 0.003 * Math.cos(151 * q)),
        );
      }
      c.lineTo(w, h * 0.19);
      c.closePath();
    }
    line(0.08);
    c.fillStyle = "#75533361";
    c.fill();
    let a = c.createLinearGradient(0, 0.19 * h, 0, 0.62 * h);
    a.addColorStop(0, "#106695");
    a.addColorStop(0.52, "#19bac0");
    a.addColorStop(1, "#93daca");
    line(0);
    c.fillStyle = a;
    c.fill();
    c.strokeStyle = "#fffa";
    c.lineWidth = 0.016 * h;
    c.stroke();
    c.save();
    c.clip();
    for (let i = 0; i < 480; i++) {
      let x = ((Math.sin(i * 53) + 1) * w) / 2,
        y = (0.2 + 0.49 * ((i * 0.043 + t * 0.044) % 1)) * h;
      c.fillStyle = "rgba(255,255,255," + (0.3 + 0.23 * Math.cos(t * 2 + i)) + ")";
      c.fillRect(x, y, h * 0.037, h * 0.002);
    }
    c.restore();
    c.drawImage(art[1], 0, 0, w, h * 0.195);
    c.fillStyle = "rgba(255,105,24," + eve * 0.24 + ")";
    c.fillRect(0, 0, w, h);
  };
}
