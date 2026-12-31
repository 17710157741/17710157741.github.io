const flues=[]
// Local +u points along the gable, +v towards the rear of the chalet.
function house(x,z){
 const landmark=x===11.9&&z===25, shed=x===8.6&&z===28
 const detailed=Math.hypot(x,z)<80
 // Keep decoration independent of the random sequence for meadows and flight obstacles.
 let state=(Math.floor((x+231)*1039)+Math.floor((z+213)*3221))>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const style=landmark?0:shed?2:Math.floor(random()*4)
 const [lime,frame,shutter,tile,litTile,shadowTile]=[
  [0xffedcd,0x293832,0x28655d,0xda8963,0xf6b582,0xb66045],
  [0xf8d9a8,0x523e32,0x34615b,0xb65f42,0xd99061,0x904635],
  [0xb4d5ca,0x293e41,0x396587,0x576a65,0x869287,0x364650],
  [0xf6e5c4,0x403635,0x886141,0xc57859,0xecab76,0x9d553c]
 ][style]
 const angle=landmark?-.99:shed?-.34:.9*(random()-.5)+(z<0?Math.PI:0)
 const scale=landmark?1:shed?.64:x===-13?.65:.74+random()*.2
 const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
 function part(u,y,v,w,h,d,color,tilt=0,geo=box){
  dab(x+c*u-s*v,y*scale,z+s*u+c*v,w*scale,h*scale,d*scale,color,tilt,geo,angle)
 }
 obstacles.push([x,z,5.75*scale])
 // Low plinth, limestone walls, and a square on its point beneath the rafters.
 part(0,1.49,0,4.8,3.04,4.8,lime)
 part(0,3,0,2.4*Math.SQRT2,2.4*Math.SQRT2,4.782,lime,Math.PI/4)
 part(0,.15,0,4.99,.41,4.96,0x756d59)
 part(0,.37,0,5,.11,4.99,frame)
 const pair=[-1,1]
 for(const sign of pair){
  // Dark eaves and short breaks in the bands of warm terracotta.
  const roll=-sign*Math.PI/4
  part(1.42*sign,3.98,0,4.1,.19,5.76,frame,roll)
  part(1.42*sign,4.101,0,4.13,.089,5.83,tile,roll)
  const count=detailed?25:5
  for(let i=0;i<count;i++){
   const run=.23+random()*.69,t=.19+run*.37+random()*(2.5-run*.72)
   part(sign*t,5.594-t,(random()-.5)*5.45,run,.015+.009*random(),.07+.22*random(),i%3?litTile:shadowTile,roll)
  }
  part(2.84*sign,2.55,0,.135,.18,5.84,frame)
  part(2.416*sign,2.73,0,.09,.55,4.82,0x8c8070)
  for(const v of [-2.38,0,2.38])part(sign*2.409,1.65,v,.16,2.69,.16,frame)
  for(const v of [-1.17,1.17]){
   part(sign*2.468,1.59,v,.12,1.23,1.15,frame)
   part(sign*2.536,1.62,v,.049,.95,.93,0x2d5668)
   part(sign*2.58,1.62,v,.04,.97,.061,0xffdb9f)
   if(detailed){
    part(sign*2.59,1.52,v,.05,.058,.97,0xecc593)
    part(sign*2.58,1.008,v,.35,.105,1.28,frame)
    for(const dir of pair)part(sign*2.47,1.59,v+dir*.783,.09,1.18,.37,shutter)
   }
  }
  for(const face of pair){
   part(sign*1.41,3.945,face*2.882,4.084,.225,.134,frame,roll)
   part(sign*1.46,3.215,face*2.411,.125,.86,.125,frame)
   part(sign*.674,2.24,face*2.428,.14,3.7,.126,frame)
   part(sign*1.49,1.59,face*2.422,1.12,1.31,.123,frame)
   part(sign*1.49,1.59,face*2.504,.93,1.07,.05,0x1b4054)
   part(sign*1.49,1.72,face*2.536,.94,.062,.047,0xe9c291)
   part(sign*1.49,1.59,face*2.544,.073,1.1,.059,0xe9c291)
   if(detailed)part(sign*2.194,1.58,face*2.449,.29,1.31,.096,shutter)
  }
  part(0,2.75,sign*2.453,4.92,.217,.164,frame)
  part(0,3.58,sign*2.407,1.28,1.49,.136,frame)
  part(0,3.62,sign*2.494,.993,1.1,.074,0x1d3a4b)
  part(0,3.62,sign*2.548,.09,1.1,.078,0xeec691)
  part(0,4.80,sign*2.41,.148,1.04,.114,frame)
 }
 part(0,5.526,0,.26,.206,5.94,shadowTile)
 part(0,5.635,0,.18,.052,6,litTile)
 const flue=landmark?-1.27:1.41
 flues.push([x+c*flue-s*.81,5.98*scale,-z-s*flue-c*.81])
 part(flue,4.967,.81,.54,1.846,.62,0x977762)
 part(flue,5.74,.81,.655,.14,.71,frame)
 part(flue,5.909,.81,.717,.13,.766,0xd49871)
 part(0,1.17,-2.475,1.19,2.26,.17,frame)
 part(0,1.11,-2.582,.878,2.077,.106,shutter)
 part(0,1.69,-2.65,.6,.51,.039,0x213c43)
 part(.297,1.092,-2.69,.103,.119,.088,0xf6bc52)
 part(0,.156,-2.72,1.45,.31,.52,0x9e8d6e)
 part(0,.071,-3.09,1.74,.15,.424,0xcbb994)
 if(!detailed)return
 // Projecting gallery on the main house and geraniums near the lower panes.
 if(landmark||style===1){
  part(0,2.726,-2.894,3.62,.21,1.12,frame)
  for(const dir of pair)part(dir*1.683,1.406,-3.24,.148,2.81,.16,frame)
  for(let i=-6;i<=6;i++)part(i*.259,3.144,-3.341,.124,.691,.118,shutter)
  part(0,3.51,-3.34,3.566,.113,.153,frame)
  part(0,3.58,-3.34,3.61,.043,.183,0xdab487)
 }
 for(const sign of pair){
  part(sign*1.49,.961,-2.627,1.384,.215,.355,0x854934)
  for(let i=0;i<8;i++){
   const u=sign*1.49+(i-3.5)*.167,y=1.04+random()*.147
   part(u,y,-2.729,.326,.244,.315,i%3?0x357342:0x719038,random(),leaf)
   part(u,y+.102,-2.811,.146,.159,.124,i%3?0xf96844:0xffe2a2,random(),leaf)
  }
  for(let i=0;i<7;i++){
   const h=.14+random()*.395
   part(sign*(2.65+random()*.46),h*.43,random()*4-2,.672,h,.833,i%2?0x739045:0x3e7048,random(),leaf)
  }
 }
}
