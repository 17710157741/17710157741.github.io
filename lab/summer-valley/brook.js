// A bend of the stream, modelled in the same east/north coordinates as dab().
const brookTime = { value: 0 }
function updateBrook(seconds) { brookTime.value = seconds }

// Shared by the stream and lake. Mirror each light independently so that a
// change of hour fades one reflection into the next at its own sky position.
const waterSkylight = `
  uniform vec3 skyWeights,solarRay,lunarRay;
  uniform vec4 seasonWeights;
  vec3 waterHour(vec3 day,vec3 dusk,vec3 night){
    float dawn=1.-smoothstep(-.2,.2,solarRay.x);
    vec3 pearl=dusk*vec3(.817,1.31,1.67)+vec3(.004,.024,.059);
    return day*skyWeights.x+mix(dusk,pearl,dawn)*skyWeights.y+night*skyWeights.z;
  }
  float lightPath(vec3 ray,vec3 source,float wave,float crest) {
    float reach=length(ray.xz);
    vec2 h=ray.xz/max(reach,.001);
    vec2 along=source.xz/max(length(source.xz),.001);
    float crossWind=dot(h,vec2(-along.y,along.x));
    float across=crossWind+.098*(wave-.5);
    float dy=ray.y-source.y+.19*(wave-.5);
    float edge=across*across;
    float trail=1./(1.+112.*edge+7.*dy*dy);
    float stripe=1./(1.+420.*edge+14.*dy*dy);
    float disc=1.-smoothstep(.00045,.0034,edge+dy*dy);
    float shine=.17*trail+stripe*(.14+.92*crest)+disc*(.43+.4*crest);
    return shine*smoothstep(.57,.98,dot(h,along))*smoothstep(.1,.45,reach)*smoothstep(-.04,.05,source.y);
  }
  vec3 waterGlow(vec3 ray,float wave,float crest){
    vec3 glitter=vec3(0.);
    if(skyWeights.x+skyWeights.y>.001)glitter+=waterHour(vec3(.68,.675,.53),vec3(1.45,.643,.172),vec3(0.))*
      lightPath(ray,solarRay,wave,crest);
    if(skyWeights.z>.001)glitter+=skyWeights.z*vec3(.68,.796,1.)*
      lightPath(ray,lunarRay,wave,crest);
    return glitter;
  }
  // A fixed bank of ice forms on the shallows in winter. Let the moving
  // reflection show through thin patches. Frost turns opaque at the shore.
  vec3 freezeEdge(vec3 water,float shallows,vec3 fleck,float light) {
    float winter=seasonWeights.w;
    float sheet=shallows+.34*(fleck.r-.5)+.19*(fleck.g-.5)+.09*(fleck.b-.5);
    float front=sheet+.67*winter-1.11;
    float crystal=smoothstep(-.028,.002,front);
    float rime=1.-smoothstep(.002,.047,abs(front-.012));
    float powder=smoothstep(.12,.28,front+.16*(fleck.g-.5));
    vec3 clearIce=mix(vec3(.107,.361,.502),vec3(.475,.744,.836),fleck.r);
    vec3 ice=mix(clearIce,vec3(.743,.871,.948),powder);
    ice+=vec3(.31,.28,.19)*(rime+.26*fleck.b);
    ice*=waterHour(vec3(1.),vec3(1.07,.597,.476),vec3(.048,.116,.24));
    ice*=.68+.32*light;
    return mix(water,ice,smoothstep(.04,.44,winter)*crystal*(.76+.22*powder));
  }
`

function buildBridge() {
  let state = 391
  const random = () => (state = state * 16807 % 2147483647) / 2147483647
  const sample = values => values[Math.floor(random() * values.length)]
  const signs = [-1, 1]

  // Limit the expensive ripples to the course of the river.
  const ribbon = new T.PlaneGeometry(486, 27, 243, 1)
  ribbon.rotateX(-Math.PI / 2)
  const pos = ribbon.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, pos.getX(i), -.7, pos.getZ(i) - river(pos.getX(i)))
  }
  const stream = new T.Mesh(ribbon, new T.ShaderMaterial({
    uniforms: { seconds: brookTime, picture: paint, develop: blend, skyWeights, seasonWeights, solarRay, lunarRay },
    vertexShader: `
      varying vec3 worldPoint;
      void main() {
        worldPoint=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 worldPoint;
      uniform float seconds, develop;
      uniform sampler2D picture;
      ${waterSkylight}

      float hash(vec2 p) {
        vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float wash(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      // Floating blossom petals and copper leaves turn in the current. Their
      // positions are defined in stream space, independent of the camera.
      vec3 drift(vec3 water,vec2 flow,float t,float close,float shade){
        vec2 uv=flow*vec2(1.31,1.67);
        vec2 cell=floor(uv);
        float id=hash(cell);
        vec2 d=fract(uv)-.5-.54*(vec2(id,hash(cell+7.13))-.5);
        float turn=id*19.+t*(.2+.63*id);
        vec2 v=vec2(cos(turn),sin(turn));
        vec2 p=vec2(dot(d,v),dot(d,vec2(-v.y,v.x)));
        float l=abs(p.x),width=abs(p.y);
        float leaf=1.-smoothstep(.135,.154,l+width*1.52-1.92*l*width);
        float petal=1.-smoothstep(.047,.069,length(p*vec2(.73,1.03)));
        float mid=1.-smoothstep(.002,.014,width);
        vec3 amber=mix(vec3(.63,.067,.013),vec3(1.,.51,.026),id)+mid*vec3(.41,.28,.08);
        vec3 blossom=mix(vec3(1.,.337,.49),vec3(1.,.914,.865),id);
        vec3 tint=(skyWeights.x+skyWeights.y*vec3(1.04,.63,.53)+skyWeights.z*vec3(.119,.186,.344))*(1.-shade*.33);
        water=mix(water,amber*tint,seasonWeights.z*leaf*close);
        return mix(water,blossom*tint,seasonWeights.x*petal*close);
      }
      void main() {
        vec2 p=worldPoint.xz*vec2(1.,-1.);
        float d=distance(cameraPosition,worldPoint);
        float t=seconds;
        float center=9.+15.*sin(p.x*.047)*sin(p.x*.024);
        float bank=10.-abs(p.y-center);
        vec2 flow=p-vec2(.61*t,.064*sin(.8*t+p.x)+.05*sin(.33*t+p.x*.47));
        float swell=wash(flow*vec2(.38,1.43));
        float eddy=wash((flow+vec2(.27*t,.11*t))*vec2(1.7,7.)+swell);
        float glint=wash(vec2(flow.x*2.7+.44*t,flow.y*19.+eddy*1.7+swell*2.8));
        float brush=wash(p*.65+eddy*.1);
        float shallow=1.-smoothstep(-.2,3.8,bank+1.25*(brush-.5));
        vec3 base=mix(vec3(.009,.128,.26),vec3(.008,.288,.53),swell*.77+brush*.42);
        base=mix(base,vec3(.029,.47,.473),shallow*.8);
        vec2 uv=vec2(.027,.062)+abs(fract((flow+eddy*.22)*vec2(.17,.23))-.5)*vec2(.324,.295);
        vec3 ink=texture2D(picture,uv).rgb;
        base=mix(base,ink,.37);
        float trough=wash((p-vec2(t*.13,0.))*vec2(.32,1.3)+vec2(.25*swell,.14*eddy));
        base*=mix(vec3(.33,.56,.64),vec3(1.08,1.19,1.15),smoothstep(.26,.64,trough));
        base+=vec3(.02,.068,.07)*smoothstep(.54,.67,swell);
        float grove=smoothstep(3.,7.,abs(p.x)+1.4*swell)*smoothstep(8.,16.,p.y+2.*eddy);
        float tuft=smoothstep(.42,.86,eddy);
        vec3 canopy=vec3(.007,.093,.132)+vec3(.01,.18,.09)*tuft;
        canopy=mix(canopy,vec3(.115,.224,.183)+vec3(.514,.128,.16)*tuft,seasonWeights.x);
        canopy=mix(canopy,vec3(.21,.071,.036)+vec3(.468,.185,.028)*tuft,seasonWeights.z);
        canopy=mix(canopy,vec3(.18,.365,.536)+vec3(.347,.36,.372)*tuft,seasonWeights.w);
        base=mix(base,canopy,grove*.55);
        base*=.69+.38*smoothstep(-1.,9.,p.y+1.5*brush);
        float bridge=1.-smoothstep(1.42,1.74,abs(p.x+.53+(eddy-.5)*.51));
        float shore=1.-smoothstep(.15,1.12,bank+.86*(swell-.5));
        float reflection=smoothstep(.45,.88,wash(p*vec2(.31,.09)+vec2(.17*eddy,.16*swell)));
        float shade=max(bridge,max(shore,.74*reflection));
        base*=mix(vec3(1.),vec3(.36,.53,.58),shade);
        float flecks=smoothstep(.695,.88,glint)*smoothstep(.44,.8,eddy);
        float lashes=smoothstep(.67,.75,eddy)*smoothstep(.28,.65,glint)*smoothstep(.43,.64,trough);
        float gold=smoothstep(.56,.8,glint)*smoothstep(.57,.74,swell)*smoothstep(2.,6.,p.x);
        base=mix(base,vec3(1.,.872,.5),gold*.38);
        float shimmer=smoothstep(.67,.8,eddy)*smoothstep(.31,.86,swell);
        float foam=(1.-smoothstep(.2,.52,abs(bank-.82*swell)))*smoothstep(.38,.76,glint);
        base=mix(base,vec3(.85,.96,.96),
            min(.94,(.117*shimmer+.57*flecks+.71*foam+.36*lashes)*(1.-shade*.61))*(1.-smoothstep(29.,92.,d)));
        vec3 ray=normalize(worldPoint-cameraPosition)*vec3(1.,-1.,1.);
        float streak=wash(vec2(flow.x*.67+.22*t,flow.y*8.+1.3*(swell-.5)));
        float crest=smoothstep(.57,.74,.54*streak+.29*glint+.17*eddy);
        float horizon=1.-smoothstep(.01,.94,ray.y);
        float exposed=1.-shade*.81;
        float close=1.-smoothstep(33.,105.,d);
        // An interrupted pale rim at the edge of each stroke.
        float lip=smoothstep(.62,.656,streak)*(1.-smoothstep(.668,.79,streak));
        base+=vec3(.168,.235,.201)*exposed*close*(lip*.6+crest*.97);
        // The long strokes look across the river from the bridge. Break up
        // their foreshortening while flying along the water at low altitude.
        float along=smoothstep(.44,.94,abs(ray.x));
        vec3 pool=mix(vec3(.019,.152,.236),vec3(.024,.447,.524),.7*swell+.3*brush);
        pool=mix(pool,canopy,.42*grove);
        base=mix(base,pool,along*.59*(1.-foam));
        float value=dot(base,vec3(.14,.46,.4));
        vec3 dusk=vec3(.033,.041,.108)+vec3(.482,.345,.471)*value;
        dusk+=vec3(.62,.211,.082)*horizon*exposed*(.27+.54*streak);
        dusk+=vec3(.39,.159,.05)*crest;
        vec3 night=vec3(.003,.008,.025)+vec3(.062,.177,.34)*value;
        night+=vec3(.021,.055,.091)*horizon*exposed+vec3(.067,.115,.16)*crest;
        base=waterHour(base,dusk,night);
        base+=waterGlow(ray,streak,crest)*exposed*mix(.48,.91,close);
        if(seasonWeights.x+seasonWeights.z>.001 && d<29.){
          base=drift(base,flow,t,1.-smoothstep(8.,29.,d),shade);
        }
        if(seasonWeights.w>.04 && bank<6.){
          vec3 flake=vec3(wash(p*.36),wash(p*1.73),wash(p*6.37));
          base=freezeEdge(base,1.-bank*.16,flake,exposed);
        }
        vec3 haze=waterHour(vec3(.264,.51,.654),vec3(.487,.239,.237),vec3(.034,.061,.14));
        base=mix(base,haze,smoothstep(92.,450.,d));

        // Keep the stream registered to the deck throughout the painting reveal.
        vec2 artUV=vec2(.49)+(worldPoint.xy-vec2(0.,2.26))*vec2(.917,.73)/max(.01,p.y);
        vec2 margin=min(artUV,1.-artUV);
        float edge=smoothstep(0.,.21,min(margin.x,margin.y))*step(.01,p.y);
        float fade=smoothstep(0.,1.,develop*1.35-.32*clamp(p.y/35.,0.,1.));
        base=mix(base,texture2D(picture,artUV).rgb,edge*(1.-fade));
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
      }`
  }))
  stream.material.userData.ownLight=true
  stream.renderOrder=4
  scene.add(stream)

  // Vary the width of the gravel bars independently of the bend. The upper
  // row overlaps the terrain tiles so there is no vertical lip at the shore.
  const bankVerts=[], bankTint=[]
  function patch(a,b,c,tint) {
    const color=new T.Color(tint)
    for (const p of [a,b,c]) {
      bankVerts.push(...p)
      bankTint.push(color.r,color.g,color.b)
    }
  }
  const bankWidth = (x,s) => 1.65+.54*Math.sin(.63*x+s)+.42*Math.cos(x*1.52-2*s)+.29*Math.sin(x*3.1)
  const grass=[0x538632,0x679332,0x81a438,0x588f46,0x99ac49]
  const ochre=[0xc6975e,0xecbd81,0xddb178,0xf5d697,0xd19c67]
  const shale=[0x487d71,0x4c715e,0x335d60,0x547b70]
  const plates=[0x95afb0,0x597789,0x67949c,0x527481,0xa7b0a7,0x91a6b0]
  const blades=[0x175e4b,0x28824c,0x73a744,0x98be45,0xb9c54a]
  const stone = new T.DodecahedronGeometry(.55)
  const points=stone.getAttribute('position')
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i)
    points.setXYZ(i,x+.17*y,Math.min(.33-.14*z,y+.13*x),z+.11*x)
  }
  stone.computeVertexNormals()
  for (const side of signs) {
    for(let x=-242;x<=242;x+=2)dab(x,-.52,river(x)+side*140,2,1,260,0x9ebd54)
    let prev
    for(let x=-243;x<=243;x+=.5){
      const edge=river(x)+side*10
      const w=bankWidth(x,side)
      const gravel=.5+.32*Math.cos(x*.63+side*.8)+.22*Math.sin(x*1.65+side)+.18*(random()-.5)
      const point=(k,y)=>[x,y,-edge+side*k]
      const section=[
        point(-1.85,-.051),
        point(-.56,Math.abs(x)<1.55?-.041:.014+random()*.051),
        point(.06+random()*.13,Math.abs(x)<1.55?-.04:.035-random()*.05),
        point(.42+w*.39,-.18-random()*.25),
        point(.49+w*.75,-.53-random()*.087),
        point(.65+w,-.88)
      ]
      if(prev){
        for(let i=0;i<5;i++){
          const tones = i===4?shale:i<=1?grass:gravel>.68-.12*(i-2)?ochre:i===3?shale:grass
          patch(section[i],section[i+1],prev[i+1],sample(tones))
          patch(section[i],prev[i+1],prev[i],sample(tones))
        }
      }
      prev=section
      if(Math.abs(x)<1.76||Math.abs(x)>62)continue
      // Loose groups of fractured slate and small chalk highlights.
      if(random()<.095 || (side===1 && (x===6.5||x===-9||x===-3.5))){
        const scale=.54+random()*.74
        for(let j=0;j<4;j++){
          const a=x+random()*1.35-.66, b=edge-side*(w*.82+.39+random()*.84)
          const size=scale*(j===0?1:.19+random()*.44)
          const y=-.69+.06*random()
          const turn=random()*.88-.44
          dab(a,y,b,1.62*size,.68*size,size,sample(plates),turn*.45,stone,turn)
          if(j===0){
            dab(a+.1,y+.21*size,b,1.07*size,.092*size,.91*size,gravel>.52?0xd4d8c6:0x77974e,turn*.45,stone,turn)
            dab(a-.3,-.683,b-side*size*.49,size*1.3,.018,.12,0xbde9dd,0,leaf,.056)
          }
        }
      }
      if(gravel>.5){
        for(let j=0;j<4;j++) {
          const s=.45+random()*.83
          dab(x+random()*.61-.3,-.55+random()*.12,edge-side*(w*.59+.45),s,.11,s*.72,
            sample(ochre),random()*.2-.1,stone,random()*.29)
        }
      }
      if(gravel>.62 && random()>.17)continue
      const b=edge-side*(.27+random()*.28)
      for(let j=0;j<4;j++)dab(x+random()*.64-.32,-.01-random()*.06,b+random()*.43-.23,
        .45+random()*.75,.12+random()*.2,.36+random()*.63,sample(blades),random()*.34-.17,leaf,random())
      if(random()>.54)continue
      for(let k=0;k<8;k++){
        const h=.19+random()*.53
        dab(x+random()*.46-.23,h*.31,b+side*random()*.32,.043,h,.07,
            sample(blades),random()*1.12-.56,leaf,random())
      }
      if(random()<.48)dab(x,.4,b,.16,.13,.16,sample([0xffdb56,0xfffae0]),.3,leaf)
    }
  }
  const shore=new T.BufferGeometry()
  shore.setAttribute('position',new T.Float32BufferAttribute(bankVerts,3))
  shore.setAttribute('color',new T.Float32BufferAttribute(bankTint,3))
  shore.computeVertexNormals()
  const strand=new T.InstancedMesh(shore,project(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})),1)
  strand.receiveShadow=true
  scene.add(strand)
  // A shallow camber, staggered board ends and sun-bleached grain.
  const height = z => .09*Math.sin(z*Math.PI/19.2)
  const boards = [0xffce95,0xe3aa74,0xb67853,0xefb779,0xd89767,0xffd69a]
  const moss = [0x456736,0x476446,0x5e953d,0x257343,0x8dbb49]
  for (let i=0;i<61;i++) {
    const z=i*.32, h=height(z)+random()*.018
    const width=2.91+random()*.16
    dab(random()*.062-.031,h-.086,z,width,.172,.295+random()*.016,
        sample(boards),0,box,random()*.007-.0035)
    dab(0,h-.036,z-.155,width-.06,.063,.008,0x5b3931)
    for (let j=0;j<7;j++) {
      const x=random()*2.2-1.1
      dab(x,h+.002,z+random()*.23-.115,.16+random()*.68,.006,.014+random()*.029,
        sample([0x94613c,0xffe6aa,0xe7a168,0x825339,0xffda94]),0,leaf,(random()-.5)*.064)
    }
    for (const side of signs) {
      dab(side*1.07,h+.005,z,.046,.017,.05,0x493c35,0,leaf)
      if (random()<.36) {
        for(let k=0;k<5;k++) {
          dab(side*(1.12+random()*.29),h+.011,z+random()*.18-.085,
              random()*.44+.09,.03,random()*.09+.06,sample(moss),0,leaf,random()*.38)
        }
      }
    }
  }
  // Sawn oak pilings, rope lashings and two long sets of slightly slack rails.
  const post = new T.CylinderGeometry(.56,.60,1,8)
  const cord = new T.CylinderGeometry(.5,.5,1,9)
  const bolt = cord
  const knots = [0xc38e5e,0x865538,0xa1714b,0xd1a270]
  const cable=drop => {
    const points=[]
    for(let i=0;i<=8;i++) {
      const u=i/8
      points.push(new T.Vector3(0,-drop*4*u*(1-u),-2.4*u))
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.031,6,false)
  }
  const highRope=cable(.15),lowRope=cable(.19)
  for(const side of signs) {
    const x=side*1.305
    dab(side*1.06,-.217,9.6,.19,.24,19.58,0x593a2d)
    for (let i=0;i<=8;i++) {
      const z=2.4*i,h=height(z),top=h+1.13+random()*.063
      dab(x,top-1.19,z,.155,2.38,.165,sample([0x744930,0x503b33,0x67432e]),0,post,random())
      dab(x,top+.001,z,.158,.014,.163,0xe4b683,0,post,.26)
      dab(x,top+.009,z,.081,.006,.089,0xc99766,0,post,.26)
      dab(x,-.47,z,.178,.44,.183,0x39463d,0,post)
      for (const level of [.48,.99]) {
        for(let j=0;j<3;j++)
          dab(x,h+level+.034*(j-1),z,.207,.031,.208,sample(knots),0,cord)
        dab(x-side*.103,h+level,z,.038,.03,.046,0x373c42,1.57,bolt)
        if(i===8) continue
        const wire=level>.5?highRope:lowRope
        dab(x,level+(h+height(z+2.4))*.5,z,1,1,1,level>.5?0xa06d47:0x815438,0,wire)
      }
      if(side===1)dab(0,-.34,z,3.19,.18,.21,0x553729)
      for (let j=0;j<8;j++) {
        const w=.055+random()*.063
        dab(x+random()*.27-.135,h+.065,z+random()*.28-.14,w,.09+random()*.23,w,
            sample(moss),random()*1.2-.6,leaf,random())
      }
    }
  }
}






