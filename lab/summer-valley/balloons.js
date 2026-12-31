// Sewn panels over a tapered envelope. Each gores' seams dip inward.
function buildBalloons(){
 const patterns=[
  [0xc54330,0xed6946,0xffbc53,0xffefb5],
  [0x1e6f80,0x459995,0xf5b544,0xffe6b6],
  [0xc77532,0xfbad43,0xef7849,0xffefc6],
  [0x654e80,0xb36178,0xe88955,0xffe9ad]
 ]
 const group=new T.Group()
 scene.add(group)
 const layout=[[61,44,152,1,0],[89,65,191,.82,1],[107,45,158,.62,2],[49,85,221,.72,3],[264,100,296,1.08,0],[-192,67,-101,.87,2],[-239,98,-138,1,1]]
 const fleet=[]
 const lampMaterial=new T.MeshBasicMaterial({color:0xffdc84})
 lampMaterial.userData.ownLight=true
 const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const halos=lanternHalos(group,layout.length)
 // The lower panels transmit more light than the crown. Each burner has a
 // different cycle, keyed to its mooring position instead of a new material.
 linen.onBeforeCompile=shader=>{
  shader.uniforms.flameTime=windClock
  shader.uniforms.fireSky=skyWeights
  shader.vertexShader='uniform float flameTime;varying float heat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=flameTime*.58+modelMatrix[3].x*.295;
   float pulse=smoothstep(-.4,.91,sin(phase));
   float flicker=.95+.039*sin(phase*11.)+.022*sin(phase*27.);
   float dy=position.y-6.-pulse*1.7;
   heat=(.53+.48*pulse)*flicker*exp(-dy*dy*.011);
  `)
  shader.fragmentShader='uniform vec3 fireSky;varying float heat;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
   vec3 cloth=sqrt(max(vColor.rgb,vec3(0.)));
   float power=fireSky.y*.49+fireSky.z;
   vec3 flame=vec3(1.,.62,.31)*(.32+cloth*.87);
   gl_FragColor.rgb+=power*(heat*flame+vec3(.16,.105,.065)*cloth);
   #include <fog_fragment>`)
 }
 const thread=new T.LineBasicMaterial({color:0x684634})
 const basket=new T.BoxGeometry(1,1,1),kerosene=new T.OctahedronGeometry(.52)
 const wicker=new T.MeshLambertMaterial({color:0xa96a3d})
 const bands=new T.MeshLambertMaterial({color:0x543520})
 const radii=[[1.35,3.55],[1.35,4],[1.8,4.5],[3.5,6.45],[4.3,7.36],[5,8.2],[5.3,8.68],[6.68,10.94],[7.28,12.46],[7.45,13.2],[7.62,14.2],[7.67,15.1],[7.59,16.21],[7.42,16.96],[6.77,18.3],[6.26,19.1],[5,20.36],[3.4,21.28],[1.92,21.68],[.85,21.83],[0,21.86]]
 const balloonGeos=patterns.map((palette,style)=>{
  const geometry=new T.BufferGeometry(),positions=[],colors=[],faces=[]
  for(let k=0;k<16;k++){
   const tone=(k+style)%4
   for(let j=0;j<radii.length-1;j++){
    const sel=(j===0||j===19)?0:(j===4||j===8||j===12)?2:(j===5||j===11)?3:
     (j===9||j===10)?(tone%2?1:0):(tone===0?3:tone===2?0:1)
    const col=new T.Color(palette[sel])
    const offset=positions.length/3
    for(let b=0;b<=5;b++){
     const a=(k+b/5)*Math.PI/8
     for(let m=j;m<=j+1;m++){
      const [radius,height]=radii[m],gore=sin(Math.PI*b/5)
      const r=radius*(.984+.025*gore)
      const value=(.78+.22*gore)*(.84+.19*m/20)
      positions.push(r*cos(a),height,r*sin(a))
      colors.push(col.r*value,col.g*value,col.b*value)
     }
     if(b){const i=offset+b*2;faces.push(i-2,i-1,i,i,i-1,i+1)}
    }
   }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces);geometry.computeVertexNormals();return geometry
 })
 const ropes=[]
 for(let a=0;a<8;a++){
  const theta=a*Math.PI/4
  ropes.push(1.34*cos(theta),3.7,1.34*sin(theta),.91*cos(theta),.72,.91*sin(theta))
  if(a<4)ropes.push((a%2?1:-1)*.68,.74,(a>1?1:-1)*.68,(a%2?1:-1)*.68,2.52,(a>1?1:-1)*.68)
 }
 const cords=new T.BufferGeometry()
 cords.setAttribute('position',new T.Float32BufferAttribute(ropes,3))
 for(const [a,b,c,scale,style] of layout){
  const rig=new T.Group()
  rig.add(new T.Mesh(balloonGeos[style],linen),new T.LineSegments(cords,thread))
  function boxAt(width,height,y,mat){
   const part=new T.Mesh(basket,mat)
   part.position.y=y;part.scale.set(width,height,width);rig.add(part)
  }
  boxAt(1.56,1.14,.29,wicker);boxAt(1.61,.14,-.2,bands);boxAt(1.69,.2,.79,bands);boxAt(1.07,.23,2.52,bands)
  const flame=new T.Mesh(kerosene,lampMaterial)
  flame.position.y=3.12;rig.add(flame)
  group.add(rig)
  const obstacle=[a,c,b+22*scale,8*scale,b-.6]
  distantObstacles.push(obstacle)
  fleet.push({a,b,c,scale,rig,flame,obstacle})
 }
 return (t,u)=>{
  const lit=halos.start()
  for(const {a,b,c,scale,rig,flame,obstacle} of fleet){
   const h=t*.31+c
   rig.position.set(a+3*cos(.46*h),b+1.85*sin(h),-c+1.5*sin(.41*h))
   rig.rotation.z=.034*sin(.65*h)
   rig.scale.setScalar(scale*ease(u*1.9))
   const burn=ease((sin(t*.58+rig.position.x*.295)+.4)/1.31)
   flame.scale.set(.64,.55+.68*(.5+.5*sin(h*4.))+.66*burn*(1-skyWeights.value.x),.64)
   if(lit){
    const r=rig.scale.x,angle=rig.rotation.z
    halos.add(rig.position.x-3.12*r*sin(angle),rig.position.y+3.12*r*cos(angle),rig.position.z,(4.5+3.2*burn)*r,.78+.6*burn)
   }
   obstacle[0]=rig.position.x;obstacle[1]=-rig.position.z
   obstacle[2]=rig.position.y+22*scale;obstacle[4]=rig.position.y-.6
  }
 }
}


