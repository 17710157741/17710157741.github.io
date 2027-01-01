"use strict";
// Per-storey contact and skylight masks, rebuilt only after structural changes.
const lightCanvas=canvas(768,768,()=>{}), coverage=canvas(768,768,()=>{});
const indirect=new T.CanvasTexture(lightCanvas);
indirect.flipY=false;
const lamps=[0,1,2].map(()=>{
  const lamp=new T.SpotLight(0xffdfaf,0,5.6,1.32,.68,2);
  harbour.add(lamp,lamp.target);
  return lamp;
});
function relight(){
  const g=coverage.getContext("2d"),out=lightCanvas.getContext("2d");
  g.clearRect(0,0,768,768);
  for(const b of grid.values()){
    const f=Math.floor(b.y/4);
    if(b.kind==="window"||b.kind==="stair"||b.box.min.y>f*storey+.65 && b.kind!=="roof")continue;
    const x=(f%2)*384+192+b.p.x*16,z=Math.floor(f/2)*384+272+b.p.z*16;
    g.globalCompositeOperation="lighter";
    g.fillStyle=b.kind==="roof"?"#00ff00":"#ff0000";
    if(b.round){
      g.beginPath();g.arc(x,z,4.5,0,tau);g.fill();
    }else g.fillRect(x-b.size.x*8,z-b.size.z*8,b.size.x*16+.4,b.size.z*16+.4);
  }
  out.fillStyle="#000";out.fillRect(0,0,768,768);
  out.globalCompositeOperation="lighter";
  for(const [blur,alpha] of [[2,.65],[10,.35]]){
    out.globalAlpha=alpha;out.filter="blur("+blur+"px)";out.drawImage(coverage,0,0);
  }
  out.globalAlpha=1;out.filter="none";out.globalCompositeOperation="source-over";
  indirect.needsUpdate=true;
  lamps.forEach((lamp,f)=>{
    const anchor=grid.get(key(4,f*4+3,6));
    lamp.intensity=anchor?.kind==="roof"?13:0;
    lamp.position.set(-.74,(f+1)*storey-.5,-8.88);
    lamp.target.position.set(-.74,f*storey,-8.88);
  });
}
function applyLightMap(mat){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.contactMap={value:indirect};
    shader.vertexShader="varying vec3 sitePosition;\n"+shader.vertexShader.replace("#include <project_vertex>",
      "sitePosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>");
    shader.fragmentShader="varying vec3 sitePosition;uniform sampler2D contactMap;\n"+shader.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float level=clamp(floor((sitePosition.y+.025)/3.72),0.,3.);
      vec2 local=(sitePosition.xz+vec2(12.,17.))/24.;
      vec2 uvSite=(clamp(local,.001,.999)+vec2(mod(level,2.),floor(level*.5)))*.5;
      vec2 oc=texture2D(contactMap,uvSite).rg;
      float heightSite=max(0.,sitePosition.y-level*3.72);
      float ao=1.-oc.r*.85*exp(-heightSite*3.3);
      reflectedLight.indirectDiffuse*=ao*mix(vec3(1.),vec3(.76,.67,.59),oc.g);
      reflectedLight.indirectSpecular*=ao;
      reflectedLight.directDiffuse*=.62+.38*ao;
    `);
  };
}
applyLightMap(stonePaving);
let environment;
function finishSurfaces(){
  if(environment)return;
  const panorama=tex(canvas(1024,512,(g,w,h)=>{
    g.drawImage(skyMap.image,0,0,w,h/2);
    const ramp=g.createLinearGradient(0,256,0,512);
    ramp.addColorStop(0,"#96aaba");ramp.addColorStop(.21,"#847d72");ramp.addColorStop(1,"#48443b");
    rect(g,ramp,0,256,w,256);
    for(let i=0;i<60;i++){
      const height=9+36*Math.sin(i*3.7)**2;
      rect(g,"#53606c",i*18,260-height,15,height);
      for(let j=0;j<height-6;j+=6)rect(g,"#93a2b3",i*18,263-height+j,12,2);
    }
  }));
  panorama.mapping=T.EquirectangularReflectionMapping;
  environment=panorama;
  glazing.envMap=panorama;
  glazing.reflectivity=.46;
  const grain=canvas(512,512,(g,w,h)=>{
    const im=g.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const v=128+55*(noise(i%512*.06,(i>>9)*.06)-.5)+61*(random()-.5)-(random()<.018?84:0);
      im.data.set([v,v,v,255],i*4);
    }
    g.putImageData(im,0,0);
  });
  const fine=new T.CanvasTexture(grain);
  fine.wrapS=fine.wrapT=T.RepeatWrapping;
  fine.repeat.set(3,3);
  for(const m of [limestone,terracotta,enamel,linen,fabric,harbourTile,timber,stonePaving]){
    const relief=fine.clone();
    if(m===stonePaving)relief.repeat.set(42,42);
    if(m===timber || m===harbourTile){
      const texture=m.map.clone();
      texture.colorSpace=T.NoColorSpace;
      m.bumpMap=texture;
    }else m.bumpMap=relief;
    m.bumpScale=m===timber?.002:.004;
    m.roughnessMap=relief;
    m.roughness=m===harbourTile?.52:m===timber?.94:1.55;
    m.envMapIntensity=.35;
  }
  for(const c of [bronze,brass,frameMetal]){
    const m=matte(c);m.metalness=.68;m.roughness=.36;m.roughnessMap=fine;
  }
}
function selectLighting(active){
  if(active)finishSurfaces();
  scene.environment=active?environment:null;
  if(active){
    sun.position.set(-12,13,10);
    sun.color.setHex(0xffebcc);sun.intensity=3.55;
    scene.children.find(o=>o.isHemisphereLight).intensity=.82;
  }
}

// Glancing views of the curtain wall pick up more sky than a head-on view.
glazing.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
    float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    diffuseColor.a=.23+.47*grazing;
    #include <opaque_fragment>
  `);
};
const rippleMap=tex(canvas(512,512,(g,w,h)=>{
  const im=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const level=145*noise(16*u,64*v,16)+74*noise(32*u,128*v,32)+35*noise(64*u,256*v,64);
    im.data.set([level,level,level,255],4*(x+y*w));
  }
  g.putImageData(im,0,0);
}),13,10);
rippleMap.colorSpace=T.NoColorSpace;
sea.material=new T.MeshStandardMaterial({color:0x28657b,roughness:.27,metalness:.31,
  bumpMap:rippleMap,bumpScale:.105,envMapIntensity:.91});
function viewLighting(time){
  const port=stage[4]>=6;
  if(port)rippleMap.offset.set(time*.009,time*.026);
  const covered=port && grid.get(key(Math.round(player.x/bay+4.5),
    4*Math.floor(player.y/storey)+3,Math.round(-player.z/bay)))?.kind==="roof";
  hammerLight.intensity+=((covered?1.18:3.05)-hammerLight.intensity)*.14;
  hammerLight.position.copy(sun.position).normalize().applyQuaternion(eye.quaternion.clone().invert());
}
