// A bend of the stream, modelled in the same east/north coordinates as dab().
const brookTime = { value: 0 }
function updateBrook(seconds) { brookTime.value = seconds }

function buildBridge() {
  let state = 391
  const random = () => (state = state * 16807 % 2147483647) / 2147483647
  const sample = values => values[Math.floor(random() * values.length)]
  const signs = [-1, 1]

  // Limit the expensive ripples to the course of the river.
  const ribbon = new T.PlaneGeometry(486, 23, 243, 1)
  ribbon.rotateX(-Math.PI / 2)
  const pos = ribbon.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, pos.getX(i), -.7, pos.getZ(i) - river(pos.getX(i)))
  }
  const stream = new T.Mesh(ribbon, new T.ShaderMaterial({
    uniforms: { seconds: brookTime, picture: paint, develop: blend },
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
      void main() {
        vec2 p=worldPoint.xz*vec2(1.,-1.);
        float d=distance(cameraPosition,worldPoint);
        float t=seconds;
        float center=9.+15.*sin(p.x*.047)*sin(p.x*.024);
        float bank=10.-abs(p.y-center);
        vec2 flow=p-vec2(.48*t,.035*sin(.8*t+p.x));
        float swell=wash(flow*vec2(.38,1.43));
        float eddy=wash((flow+vec2(.27*t,.11*t))*vec2(1.7,7.)+swell);
        float glint=wash(vec2(flow.x*2.7+.44*t,flow.y*19.+eddy*1.7+swell*2.8));
        float brush=wash(p*.65+eddy*.1);
        float shallow=1.-smoothstep(-.2,3.8,bank+1.25*(brush-.5));
        vec3 base=mix(vec3(.009,.128,.26),vec3(.008,.288,.53),swell*.77+brush*.42);
        base=mix(base,vec3(.029,.47,.473),shallow*.8);
        vec2 uv=vec2(.027,.062)+abs(fract((flow+eddy*.22)*vec2(.17,.23))-.5)*vec2(.324,.295);
        vec3 ink=texture2D(picture,uv).rgb;
        base=mix(base,ink,.31);
        float grove=smoothstep(3.,7.,abs(p.x)+1.4*swell)*smoothstep(8.,16.,p.y+2.*eddy);
        base=mix(base,vec3(.007,.093,.132)+vec3(.01,.18,.09)*smoothstep(.42,.86,eddy),grove*.68);
        base*=.69+.38*smoothstep(-1.,9.,p.y+1.5*brush);
        float bridge=1.-smoothstep(1.42,1.74,abs(p.x+.53+(eddy-.5)*.51));
        float shore=1.-smoothstep(.15,1.12,bank+.86*(swell-.5));
        float reflection=smoothstep(.45,.88,wash(p*vec2(.31,.09)+vec2(.17*eddy,.16*swell)));
        float shade=max(bridge,max(shore,.74*reflection));
        base*=mix(vec3(1.),vec3(.36,.53,.58),shade);
        float flecks=smoothstep(.65,.85,glint)*smoothstep(.41,.78,eddy);
        float shimmer=smoothstep(.67,.8,eddy)*smoothstep(.31,.86,swell);
        float foam=(1.-smoothstep(.2,.52,abs(bank-.82*swell)))*smoothstep(.38,.76,glint);
        base=mix(base,vec3(.85,.96,.96),
            min(.94,(.18*shimmer+.67*flecks+.58*foam)*(1.-shade*.61))*(1.-smoothstep(29.,92.,d)));
        base=mix(base,vec3(.36,.62,.65),smoothstep(66.,300.,d));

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
  scene.add(stream)

  // Rounded stones break up the grass line. A second rank of smaller stones
  // projects beyond the first, each with a little crest where the flow splits.
  const stone = new T.IcosahedronGeometry(.535,1)
  const slate = [0x537881,0x798f91,0x7d9696,0xa2aea4,0xb7bbb0,0x829eaa]
  const blades = [0x175e4b,0x28824c,0x73a744,0x98be45,0xb9c54a]
  for (let x = -242; x <= 242; x += 2) {
    for (const side of signs) {
      const bank = river(x) + side*10
      dab(x,-.52,bank+side*130,2.025,1,260,0x9ebd54)
      const close = Math.abs(x) < 52
      const count = close ? 4 : 2
      for (let i = 0; i < count; i++) {
        const a=x+random()*2-1
        if (Math.abs(a)<1.55) continue
        const reach = random()**3 * (close ? 2.2 : 1)
        const b=bank-side*(.25+reach)
        const w=.33+random()*1.32
        const h=.42+random()*.66
        const y=-.54-reach*.12
        dab(a,y,b,w,h,.55+random()*.99,sample(slate),random()*.46-.23,close ? stone : leaf,random()*2)
        if (!close) continue
        if (reach>.48) {
          dab(a-.3,-.688,b-side*.46,w*.89,.021,.17,0xc0eadd,0,leaf,.08)
        } else {
          dab(a,-.045,bank+side*.12,w*1.18,.24,.83,sample(blades),0,leaf,random()*.56)
          if (random()>.62) continue
          for (let k=0;k<6;k++) {
            const h=.22+random()*.54
            dab(a+random()*.38-.19,h*.31,bank+side*random()*.32,.043,h,.07,
              sample(blades),random()*.95-.48,leaf,random())
          }
          if (random()<.58) dab(a,.4,bank,.16,.13,.16,sample([0xffdb56,0xfffae0]),.3,leaf)
        }
      }
    }
  }

  // A shallow camber, staggered board ends and sun-bleached grain.
  const height = z => .09*Math.sin(z*Math.PI/19.2)
  const boards = [0xf3bd86,0xe3aa74,0xc58b61,0xe6ac78,0xe6aa71,0xf7ca91]
  const moss = [0x456736,0x476446,0x5e953d,0x257343,0x8dbb49]
  for (let i=0;i<61;i++) {
    const z=i*.32, h=height(z)+random()*.018
    const width=2.91+random()*.16
    dab(random()*.062-.031,h-.086,z,width,.172,.295+random()*.016,
        sample(boards),0,box,random()*.007-.0035)
    dab(0,h-.036,z-.155,width-.06,.063,.008,0x98603f)
    for (let j=0;j<7;j++) {
      const x=random()*2.2-1.1
      dab(x,h+.002,z+random()*.23-.115,.16+random()*.68,.006,.014+random()*.029,
        sample([0xbd8054,0xffda97,0xe7a168,0xa66843,0xefbf8a]),0,leaf,(random()-.5)*.064)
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



