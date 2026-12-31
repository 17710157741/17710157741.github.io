// Interpolate the three skies in linear space. Sky, water and light sources
// have their own reflections/emission and share the same live weights.
const lightRig=(()=>{
 let target=0,from,to,progress=1
 function choose(mode,instant=false){
  if(mode<0||mode>2)return
  target=mode
  from=skyWeights.value.clone()
  to=new T.Vector3(+(mode===0),+(mode===1),+(mode===2))
  progress=instant?1:0
  if(instant){skyWeights.value.copy(to);fog()}
 }
 function fog(){
  const {x:a,y:b,z:c}=skyWeights.value
  scene.fog.color.setRGB(.300*a+.653*b+.036*c,.565*a+.302*b+.056*c,.672*a+.266*b+.142*c)
 }
 function tick(dt){
  if(progress<1){
   progress=Math.min(1,progress+dt/1.82)
   skyWeights.value.lerpVectors(from,to,ease(progress))
  }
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
    sh.fragmentShader='uniform vec3 solarMix;\n'+sh.fragmentShader.replace('#include <colorspace_fragment>',`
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
      vec3 blue=rgb*vec3(.029,.074,.178)+val*vec3(.026,.043,.073);
      blue+=vec3(.003,.007,.024);
      blue=mix(blue,vec3(.041,.064,.175),haze*.58);
      gl_FragColor.rgb=day*solarMix.x+rose*solarMix.y+blue*solarMix.z;
     }
     #include <colorspace_fragment>`)
   }
  })
 }
 return {install,tick,choose,get mode(){return target},get ready(){return progress===1}}
})()
