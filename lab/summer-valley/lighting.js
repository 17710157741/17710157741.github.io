// Interpolate the three skies in linear space. Sky, water and light sources
// have their own reflections/emission and share the same live weights.
const lightRig=(()=>{
 function choose(mode,instant=false){
  almanac.choose(mode,instant);fog()
 }
 function fog(){
  updateEphemeris()
  const {x:a,y:b,z:c}=skyWeights.value
  const mist=seasonWeights.value.w*.24+seasonWeights.value.x*.055,morn=sunPhase.value<.5?b:0
  scene.fog.color.setRGB((.30+mist)*a+.653*b+.036*c,(.565+mist*.6)*a+.302*b+.056*c+.117*morn,(.672+mist*.52)*a+.266*b+.142*c+.21*morn)
 }
 function tick(dt,real){
  almanac.tick(dt,real)
  fog()
 }
 function install(){
  const done=new Set()
  const keep=obj=>obj.traverse(o=>{if(o.material)o.material.userData.ownLight=true})
  keep(opening);keep(plane);keep(dust);rings.forEach(keep)
  scene.traverse(obj=>{
   const mat=obj.material
   if(!mat||done.has(mat)||mat.userData.ownLight||mat.isSpriteMaterial||mat.blending===T.AdditiveBlending)return
   done.add(mat)
   const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'-hours'
   mat.onBeforeCompile=function(sh,...args){
    prev.call(this,sh,...args)
    if(!sh.fragmentShader.includes('#include <colorspace_fragment>'))return
    sh.uniforms.solarMix=skyWeights
    sh.uniforms.valleyPhase=sunPhase
    sh.fragmentShader='uniform vec3 solarMix; uniform float valleyPhase;\n'+sh.fragmentShader.replace('#include <colorspace_fragment>',`
     {
      vec3 rgb=max(gl_FragColor.rgb,vec3(0.));
      float val=dot(rgb,vec3(.31,.53,.16));
      float dist=1./max(.00001,gl_FragCoord.w);
      float haze=smoothstep(80.,890.,dist);
      float sunFace=smoothstep(.085,.65,val);
      vec3 day=rgb*(.98+.055*sunFace);
      vec3 rose=rgb*mix(vec3(.71,.376,.47),vec3(1.34,.73,.41),sunFace);
      rose+=vec3(.048,.014,.038)*(.46+.54*sunFace);
      rose+=vec3(.115,.029,.008)*smoothstep(.2,.86,rgb.r);
      rose=mix(rose,vec3(.778,.353,.258),haze*.38);
      if(valleyPhase<.5)rose=rose*vec3(.88,1.21,1.48)+vec3(.004,.012,.038)*(1.+haze);
      vec3 blue=rgb*vec3(.029,.074,.178)+val*vec3(.026,.043,.073);
      blue+=vec3(.003,.007,.024);
      blue=mix(blue,vec3(.041,.064,.175),haze*.58);
      gl_FragColor.rgb=day*solarMix.x+rose*solarMix.y+blue*solarMix.z;
     }
     #include <colorspace_fragment>`)
   }
  })
 }
 return {install,tick,choose,get mode(){return almanac.mode},get ready(){return almanac.ready}}
})()
