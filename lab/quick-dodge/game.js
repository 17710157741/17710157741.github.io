"use strict";
const $=id=>document.getElementById(id);
function fit(){
 let w=innerWidth,h=innerHeight,k=Math.min(w/420,h/800);
 Object.assign($("box").style,{left:(w-420*k)/2+"px",top:(h-800*k)/2+"px",transform:"scale("+k+")"})
}
fit();addEventListener("resize",fit);
const stages=["小心猫尾巴","午餐保卫战","厨房大追捕","砧板大逃亡"];
const targets=["尾巴","苍蝇","小强","鲜鱼"],moves=["踩影子","拍苍蝇","打小强","下刀"];
const styles=[["闪电收尾","绕爪卷尾","翘尾跳","摆尾转身","藏尾后撤","弓背扫尾"],["侧飞急停","螺旋升空","倒挂翻飞","侧滚突围","直升俯冲","折线回旋"],["横向急窜","原地旋风","后空翻","蛇形走位","急刹变向","侧身跳"],["左滚翻","右滚翻","腾空甩尾","回旋摆渡","抬头避刀","翘尾避刀"]];
const roles=[["我当猫","我来踩影子"],["我当苍蝇","我来拍"],["我当小强","我来打"],["我当鱼","我当厨师"]];
let trick=0,lastTrick=3;
const clamp=x=>Math.min(1,Math.max(0,x)),mix=x=>x*x*(3-2*x);
let data={sound:true};try{Object.assign(data,JSON.parse(localStorage.getItem("quick-dodge-3d-v1")))}catch{}
const save=()=>{try{localStorage.setItem("quick-dodge-3d-v1",JSON.stringify(data))}catch{}};
let thumpAt=-1,bonus=false;
let level=3,kind=3,attack=false,state="home",phase="",time=0,clock=0,life,combo,best,perfect,score,round,won,delay,windowTime,impact,success,feedback,feints,scare,next;
const key=()=>level+"-"+Number(attack);
let audio;
function smack(){
 if(!audio||!data.sound)return;
 const t=audio.currentTime, buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.16),audio.sampleRate);
 const samples=buf.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(samples.length*.13));
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),v=audio.createGain();
 src.buffer=buf;filter.type="lowpass";filter.frequency.value=kind===1?4200:1450;
 v.gain.value=.45;src.connect(filter);filter.connect(v);v.connect(audio.destination);src.start(t);
 tone(kind===1?210:112,37,.21,.23,"triangle")
}
function wake(){
 if(!data.sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==="suspended")audio.resume()}catch{}
}
function tone(hz,end,len,vol=.09,type="sine",after=0){
 if(!audio||!data.sound)return;
 const t=audio.currentTime+after,o=audio.createOscillator(),v=audio.createGain();
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+len+.02)
}
function soundIcon(){
 $("wave").setAttribute("d",data.sound?"M20 11q5 5 0 10M24 7q9 9 0 18":"M20 12l8 8m-8 0 8-8");
 $("sound").setAttribute("aria-label",data.sound?"关闭音效":"开启音效")
}
$("sound").onclick=()=>{data.sound=!data.sound;save();wake();soundIcon();tone(690,1000,.13)};
function mode(){
 $("home").classList.toggle("cat",level===0);
 $("hud").classList.toggle("cat",level===0);
 $("name").textContent=stages[level];
 $("record").textContent="第 "+([3,0,1,2].indexOf(level)+1)+" / 4 关　"+(data[level+"-0"]?.won||0)+" 次闪避　"+(data[level+"-1"]?.stars?"★".repeat(data[level+"-1"].stars):"☆☆☆");
 $("dodge").innerHTML=roles[level][0]+"<small>无限生存</small>";
 $("strike").innerHTML=roles[level][1]+"<small>经典闯关</small>"
}
function select(n){level=(n+4)%4;kind=level;mode();wake();tone(480,650,.11)}
$("next").onclick=()=>select(level+1);$("prev").onclick=()=>select(level-1);
for(const id of ["dodge","strike"])$(id).onclick=()=>{attack=id==="strike";start()};
function view(v){
 state=v;$("layer").hidden=v==="home"||v==="play";$("home").hidden=v!=="home";$("hud").hidden=v==="home";$("sound").hidden=!$("layer").hidden
}
function call(word,hot=false){
 $("call").textContent=word;$("call").classList.toggle("hot",hot)
}
function hud(){
 $("life").textContent="♥".repeat(life)+"♡".repeat(3-life);
 $("points").textContent=String(score).padStart(4,"0");
 $("round").textContent=(!attack?"生存":targets[kind])+" · "+round+(!attack?"":" / 6");
 $("combo").innerHTML=combo>=2?"<span>"+combo+" 连击</span>":""
}
function start(){
 wake();view("play");last=performance.now();hotspot=null;chaseTime=pressure=totalHits=0;engaged=finished=false;score=combo=best=perfect=round=won=0;life=3;phase="";stamina=100;cool=early=0;from=to=place();gesture=null;begin();
}
let shot=null,aimPointer=null,speed,motion,limit;
const cursor={x:210,y:400};
function aiming(){return attack&&state==="play"&&(phase==="live"||phase==="bonus")}
function rememberPoint(x,y){
 cursor.x=x;cursor.y=y;cursor.active=true
}
function cancelAim(){
 const id=aimPointer;aimPointer=null;cursor.active=false;
 if(id!==null&&$("hud").hasPointerCapture(id))$("hud").releasePointerCapture(id)
}
addEventListener("resize",cancelAim);
addEventListener("blur",cancelAim);
const fallTime=.19;
let rival;
function spawnRival(extra){
 const side=Math.random()<.5?-1:1;
 return {
  pose:{x:kind===0?-1.15:side*1.76,z:kind===0?-.61:Math.random()*1.7-.64,
   y:kind===1?.56:0,yaw:kind===3?1.55+side*.41:kind===0?-.015:-.61,
   roll:0,pitch:0,bend:0,lift:0,curl:0},
  leap:null,wait:.35+Math.random()*.38,rest:0,energy:extra?1:Math.max(1,3+Math.floor(round/3)-pressure),
  last:Math.floor(Math.random()*6),alert:0,remaining:limit,extra,misses:0,tool:null,splash:1,landX:0,landZ:0
 }
}
function leapAway(threat,counter=false){
 const r=rival,p=r.pose;
 const fly=kind===1,fish=kind===3,cat=kind===0;
 let type=(r.last+1+Math.floor(Math.random()*5))%6;
 if(fish){
  // When the blade threatens one end, curl just that end away.
  const side=threat?.along??0;
  if(threat&&!counter&&Math.abs(side)>.51&&Math.random()<.8)type=side<0?4:5;
  else if(threat&&type>=4)type=(type+round)%4
 }
 const sign=p.x>.27?-1:p.x<-.27?1:(threat?.x??0)>p.x?-1:1;
 // Mix short sidesteps with long crosses so the opposite corner is not a guaranteed hit.
 const short=!counter&&round>=2&&Math.random()<.38;
 let targetX=sign*(short?.12+Math.random()*.76:fish?1.2+Math.random()*.74:1.55+Math.random()*.95);
 const dz=counter?p.z:threat?threat.z-p.z:p.z;
 let targetZ=(dz>0?-1:1)*(short?1.92+Math.random()*.42:.52+Math.random()*(fish?1.4:1.93));
 // After three nearby strikes, run along a flank instead of crossing the same spot.
 if(hotspot?.count>=3){
  const edge=hotspot.x>224?-1:hotspot.x<196?1:p.x>=0?1:-1;
  targetX=edge*(fish?1.89+Math.random()*.16:2.24+Math.random()*.22);
  targetZ=(p.z>0?-1:1)*(1.55+Math.random()*.55);
  if(cat){targetX=hotspot.x<186?.83:-1.45;type=targetX<0?4:3}
 }
 const heading=fish?Math.atan2(targetZ-p.z,p.x-targetX):Math.atan2(targetX-p.x,targetZ-p.z);
 const turn=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw));
 const fold=fish&&type>=4;
 r.leap={start:{...p},sidestep:cat&&hotspot?.count>=3,x:targetX,z:targetZ,turn,sign,type,age:0,
  rebound:!fold&&!!threat&&!counter&&round>=2&&r.energy>1&&Math.random()<.4+.085*(round-2),
  duration:fold?.82:cat?.39+Math.random()*.075:(threat?(fly?.32:.355):.435)-round*.01+Math.random()*.065};
 r.last=type;r.alert=0;
 if(threat){
  r.energy--;
  tone(fly?430:245,fly?1200:690,.15,.058,"triangle")
 }
}
function advanceRival(dt){
 const r=rival,p=r.pose;
 r.splash+=dt;
 if(!r.leap){
  r.rest=Math.max(0,r.rest-dt);r.wait-=dt;
  p.bend=.24*Math.sin(motion*8.6);
  p.roll=kind===0?0:.09*Math.sin(motion*6);
  if(kind===1)p.y=.56+.16*Math.sin(motion*7);
  if(!r.rest){
   if(r.energy===0)r.energy=Math.max(1,3+Math.floor(round/3)-pressure);
   if(aimPointer!==null&&aiming()&&cursor.active){
    r.alert+=dt;
    if(r.alert>.105){
     const threat=scene.pick(kind,cursor.x,cursor.y);
     if(threat.hit)leapAway({...threat.point,along:threat.along});
     r.alert=0
    }
   }else r.alert=0;
   if(!r.leap&&r.wait<=0)leapAway(null)
  }
  return
 }
 const l=r.leap,s=l.start,n=l.type;
 l.age+=dt;
 const u=clamp(l.age/l.duration),k=1-(1-u)**2.1,arc=4*u*(1-u),wave=Math.sin(2*Math.PI*u),spin=2*Math.PI*mix(u);
 if(kind===0){
  // Tail folds under the rump as the hips shift away from the foot.
  const a=mix(clamp(u/.32))*(1-mix(clamp((u-.59)/.41)));
  p.curl=a;p.x=(l.sidestep?s.x+(l.x-s.x)*k:s.x)+[.72,-.63,.43,.89,-.58,.53][n]*a;
  p.z=s.z-(n===4?.94:.44)*a;p.y=(n===2?.51:n===5?.23:0)*arc;
  const shelter=l.sidestep?(l.x<0?-.29:.28):-.015;
  p.yaw=s.yaw+(shelter-s.yaw)*k+[.14,-.27,.1,.49,-.33,.29][n]*wave*(l.sidestep?.23:1);
  p.pitch=(n===1?.16:-.075)*arc;
 }else if(kind===3&&n>=4){
  p.lift=(n===4?-1:1)*mix(clamp(u/.23))*(1-mix(clamp((u-.7)/.30)));
  // Brace against the planted half while drawing the threatened end inward.
  p.x=s.x-.34*p.lift*Math.cos(s.yaw);p.z=s.z+.34*p.lift*Math.sin(s.yaw);
  p.bend=.13*wave;p.roll=s.roll*(1-u)
 }else{
  p.x=s.x+(l.x-s.x)*k;p.z=s.z+(l.z-s.z)*k;
  p.yaw=s.yaw+l.turn*mix(u);p.roll=s.roll*(1-u);p.pitch=0;
  if(kind===3){
   p.z+=.41*wave*arc;p.y=[.79,1.26,.55,.98][n]*arc;
   p.yaw+=n===2?l.sign*.9*arc:0;
   p.roll+=l.sign*(n===1?spin:[1.21,0,.49,2.1][n]*wave);
   p.pitch=(n===3?.67:.28)*wave;p.bend=s.bend*(1-u)+l.sign*.93*wave
  }else if(kind===1){
   p.y=s.y+(.56-s.y)*u+(.18+[.08,1.33,.91,.56,1.51,.18][n])*arc;
   p.x+=n===1?.82*wave*arc:n===4?l.sign*.57*arc:0;
   p.z+=n===5?1.16*wave*arc:0;
   p.yaw+=n===1?spin:n===5?1.18*wave:0;
   p.roll+=n===2?spin:.53*wave;p.pitch=n===3?spin:.6*l.sign*arc
  }else{
   p.y=(n===2?1.42:n===5?.47:0)*arc;
   p.z+=n===4?1.34*wave*arc:0;p.x+=n===3?.84*Math.sin(u*4*Math.PI)*arc:0;
   p.yaw+=n===1?spin:(n===4?1.9:1.1)*wave;
   p.roll=n===2?spin:0;p.pitch=n===5?l.sign*1.5*arc:0
  }
 }
 if(u===1){
  r.leap=null;r.rest=r.energy===0?.73:.175-.013*round;
  r.wait=r.rest+.09+Math.random()*.22;r.splash=0;r.landX=p.x;r.landZ=p.z;
  p.roll=p.pitch=p.bend=p.curl=p.lift=0;
  if(l.rebound)leapAway({x:p.x,z:p.z},true)
 }
}
const chaseGoal=10,guardSize=5;
let chaseTime,engaged,pressure,finished,totalHits,hotspot;
const ready=()=>won>=guardSize&&chaseTime>=chaseGoal;
function showChase(){
 const open=ready(),done=finished;
 const remaining=Math.max(0,guardSize-won);
 const guard=$("guard");
 guard.classList.toggle("open",open);
 guard.querySelector("span").textContent=done?"挑战成功":open?"最后一击":"对手体力";
 for(let j=0;j<guard.children[1].children.length;j++){
  guard.children[1].children[j].classList.toggle("spent",j>=remaining)
 }
 const elapsed=Math.floor(chaseTime*10)/10;
 guard.querySelector("b").textContent="追击 "+elapsed.toFixed(1)+" 秒";
 $("round").textContent=targets[kind]+" · 命中 "+totalHits;
}
function chaseHint(){
 if(rival.extra)return "追加一拍　+180 分<small>这次超时不扣心</small>";
 if(ready())return "再中一次就赢！<small>看准它落地的瞬间</small>";
 if(won===guardSize)return "继续命中可重置时限<small>追满 10 秒后，再中一次就赢</small>";
 return (won?"再":"")+"命中 "+(guardSize-won)+" 次耗尽体力<small>"+(chaseTime>=chaseGoal?"已追满 10 秒，耗尽体力后再中一次":"追满 10 秒后，打出最后一击")+"</small>"
}
function pursue(dt){
 const r=rival;
 if(phase==="result"){
  const cutting=kind===3&&finished;
  if(cutting)chopping(time);
  if(!kind)motion+=dt;
  if(time>(cutting?2.16:finished||!life?.93:success?.48:.76)){
   if(finished||!life)finish();
   else if(bonus){bonus=false;hunt(true)}
   else begin()
  }
  return
 }
 const step=phase==="swing"?Math.max(0,Math.min(dt,fallTime-(time-dt))):dt;
 const before=chaseTime;
 if(engaged)chaseTime+=step;
 motion+=step*speed*(!kind&&r.rest?.3:1);
 r.remaining=Math.max(0,r.remaining-step);
 if(before<chaseGoal&&chaseTime>=chaseGoal&&!r.extra){
  $("instruct").innerHTML=chaseHint();
  if(ready())tone(680,1500,.2,.1,"triangle")
 }
 advanceRival(step);
 if(phase==="swing"){
  if(time<fallTime)return;
  drawHunt(true);
  Object.assign(shot,scene.pick(kind,shot.x,shot.y));
  if(shot.hit){resolveShot();return}
  r.tool=kind===3?shot.point:null;r.misses++;phase="recover";time=0;smack();
  if(!r.extra)r.remaining=Math.max(0,r.remaining-.35);
  call(hotspot.count>=3?"换个落点！":shot.dodged?styles[kind][r.last]:"打空了！");
  return
 }
 if(r.remaining<=0){shot=null;resolveShot();return}
 if(phase==="recover"&&time>=.245){
  shot=null;phase=r.extra?"bonus":"live";time=0;cancelAim()
 }
 if(aiming()){
  const tired=!r.leap&&!r.energy;
  const word=r.extra?"追击！":ready()?"最后一击！":tired?"好机会！":moves[kind];
  if($("call").textContent!==word)call(word,tired||ready())
 }
}
function hunt(extra=false){
 cancelAim();shot=null;phase=extra?"bonus":"live";time=0;
 const previous=engaged&&rival;
 if(!previous)motion=Math.random()*32;
 speed=kind===0?1.13+.075*round:1;
 limit=extra?2.25:5.4-.26*(round-1);
 rival=spawnRival(extra);
 if(previous){
  // Carry the current target across hits. Its next jump starts where the last one ended.
  const p=previous.pose;
  if(kind!==0)Object.assign(rival.pose,{x:p.x,z:p.z,yaw:p.yaw});
  else{rival.pose.x=Math.max(-1.45,Math.min(.83,p.x));rival.pose.yaw=p.yaw}
  rival.last=previous.last;
  if(kind===3)rival.tool=previous.tool;
  if(success&&!extra)leapAway(null)
 }
 call(extra?"追击！":ready()?"最后一击！":moves[kind],ready());
 $("instruct").innerHTML=chaseHint();
 draw()
}
function fire(x,y){
 if(!aiming())return;
 wake();engaged=true;cancelAim();rememberPoint(x,y);
 hotspot=hotspot&&Math.hypot(x-hotspot.x,y-hotspot.y)<35?
  {...hotspot,count:hotspot.count+1}:{x,y,count:1};
 const point=scene.boardPoint(x,y),p=rival.pose;
 const threat=scene.pick(kind,x,y);
 const close=kind===3&&Math.hypot(p.x-point.x,p.z-point.z)<2.19;
 const dodged=!rival.leap&&!rival.rest&&(close||threat.hit);
 if(dodged)leapAway({...point,along:threat.along});
 shot={x,y,point,dodged,finisher:ready(),reaction:limit-rival.remaining,extra:rival.extra};
 phase="swing";time=0;
 tone(490,90,.13,.06,"triangle")
}
function resolveShot(){
 const extra=rival.extra;
 success=!!shot?.hit;endingBeat=0;
 bonus=false;phase="result";time=0;cancelAim();
 if(shot){
  if(kind===3)rival.tool=shot.point;
  smack()
 }
 if(success){
  totalHits++;
  const precise=shot.reaction<.6;
  const pressing=!extra&&won===guardSize&&!shot.finisher;
  if(!extra){
   lastTrick=trick;combo++;best=Math.max(combo,best);if(precise)perfect++;
   if(shot.finisher&&ready()){finished=true;won++}
   else if(pressing)pressure=Math.min(3,pressure+1);
   else won++;
   bonus=kind===1&&!finished&&!pressing&&won%2===0
  }
  const points=extra?180:(precise?160:100)+Math.min(100,(combo-1)*20);
  score+=points;
  call(finished?"拿下！":extra?"双连击！":pressing?"追击！":"体力 −1",true);
  $("instruct").innerHTML="+"+points+" 分<small>"+(finished?chaseTime.toFixed(1)+" 秒完成":bonus?"准备再拍一次！":pressing?"已重置追击时限":extra?"追加成功":"继续追击！")+"</small>";
  tone(480,1040,.22,.11,"triangle");tone(930,1530,.15,.07,"sine",.12)
 }else{
  if(!extra){life--;combo=0}
  call("时间到！");
  $("instruct").textContent=extra?"追击结束，不扣心":life?"进度保留，还有 "+life+" 次机会":"机会用完了";
  tone(245,72,.25,.13,"triangle")
 }
 hud()
}
function drawHunt(probe=false){
 const result=phase==="result",recover=phase==="recover";
 const fx=(result||recover)&&shot?time:-1;
 const drop=phase==="swing"?time/fallTime:recover?1-clamp(time/.245):fx<0?0:
   finished?1-clamp((time-.22)/.48):1-clamp((time-.08)/.37);
 const pull=result&&success&&!kind?mix(clamp(time/.18))*(1-mix(clamp((time-.38)/.52))):0;
 showChase();
 $("timer").hidden=result;
 if(!result){
  $("timer").dataset.left=(Math.ceil(rival.remaining*10)/10).toFixed(1)+" 秒";
  $("timer").classList.toggle("urgent",rival.remaining<1.3);
  $("timer").firstElementChild.style.transform="scaleX("+clamp(rival.remaining/limit)+")"
 }
 if(aiming()&&cursor.active&&(kind===3||aimPointer===null))rival.tool=scene.boardPoint(cursor.x,cursor.y);
 scene(kind,motion,pull,drop,false,fx,false,true,false,rival.last,0,result&&success&&kind!==0&&(kind!==3||finished),{shot,rival,probe,recoil:result&&success&&!finished?Math.sin(Math.PI*clamp(time/.46)):0})
}
const cost=25;
let stamina,cool,early,chain,style,from,to,endingBeat,perfectDodge;
const place=()=>({x:-.27,z:.42,yaw:-.31});
function energy(){
 const low=stamina<cost;
 $("power").classList.toggle("low",low);
 $("power").querySelector("span").textContent=low?"体力恢复中":"体力";
 $("power").querySelector("strong").textContent=Math.floor(stamina)+" / 100";
 $("track").firstElementChild.style.transform="scaleX("+stamina/100+")"
}
function begin(){
 bonus=false;round=attack?won+1:round+1;kind=level;trick=(lastTrick+1+Math.floor(Math.random()*5))%6;
 $("hud").classList.toggle("free",attack);$("guard").hidden=!attack;$("power").hidden=attack;$("life").hidden=!attack;$("timer").hidden=!attack;
 $("hud").classList.remove("danger");
 if(attack){hud();hunt();return}
 from=to;early=0;perfectDodge=false;
 const difficulty=Math.min(1,(round-1)/18);
 chain=round%5===0||round>=10&&round%5===1;
 style=chain?2:round%3===0?1:0;
 windowTime=(chain?.53:.68)-difficulty*.19+(round===1?.19:0);
 feints=!chain&&(round===3||round>4&&Math.random()<.31)?1:0;
 if(round%8===0&&!chain)feints=2;
 scare=0;
 $("instruct").innerHTML=round===1?"攻击落下时，点屏幕闪避<small>每次消耗 25 体力，停手自动恢复</small>":chain?"小心追击！<small>看准落点，点一下就能躲开</small>":"看准时机，轻点任意处<small>提前闪避也会消耗体力</small>";
 hud();energy();hold(round===1?1.06:chain?.13:.49)
}
function hold(base){
 phase="hold";time=0;delay=base+Math.random()*(chain?.08:.58);
 call(chain?"追击！":style?"蓄力…":"准备")
}
function cue(){
 time=0;
 if(feints){phase="fake";feints--;scare=.34+Math.random()*.14;call("？");tone(205,145,.13,.06,"triangle")}
 else{
  phase="live";call("闪！",true);$("hud").classList.add("danger");
  tone(720,1260,.105,.1,"triangle");
  if(early>.17)settle(true)
 }
}
function act(direction){
 if(attack||state!=="play"||phase==="result")return;
 wake();
 if(early>.13&&phase!=="live")return;
 if(stamina<cost){
  tone(135,85,.09,.08);
  $("instruct").innerHTML="体力不足<small>攒够 25 点就能再次闪避</small>";return
 }
 stamina-=cost;cool=.35;energy();
 if(Number.isInteger(direction))trick=direction;
 if(phase==="live"){settle(true);return}
 early=.30;tone(280,550,.14,.08,"triangle");
 $("instruct").innerHTML="提前闪避　−25<small>攻击落下时再点一次</small>"
}
function landing(){
 const dir=from.x>0?-1:1,depth=from.z>0?-1:1;
 if(kind===3&&trick>=4)return {...from};
 const x=[-1.42,1.42,.64*dir,1.05*dir,1.26*dir,.89*dir][trick];
 const z=[1.05,1.21,1.74,1.52,1.64,.96][trick]*depth;
 return {x,z,yaw:from.yaw+dir*(trick===2?2.45:1.04)+.35*Math.sin(round*4)}
}
function settle(good){
 const reaction=Math.round(time*1000);
 // Count a contact-frame tap as a success, even just after the blade lands.
 perfectDodge=good&&time>=windowTime-.16;
 success=good;impact=time;phase="result";time=0;early=0;endingBeat=0;
 $("hud").classList.remove("danger");
 if(good){
  to=landing();lastTrick=trick;combo++;won++;best=Math.max(combo,best);if(perfectDodge)perfect++;
  const points=(perfectDodge?180:100)+Math.min(100,(combo-1)*20);score+=points;
  feedback=styles[kind][trick];
  $("instruct").innerHTML=(perfectDodge?"极限闪避":reaction+" 毫秒")+"　+"+points+" 分<small>"+(combo%5===0?"连续躲开 "+combo+" 次！":"体力 −25")+"</small>";
  tone(kind===1?270:380,kind===1?1300:955,.2,.1,"triangle");tone(950,1520,.14,.07,"sine",.16)
 }else{
  life=0;combo=0;feedback="被击中！";
  $("instruct").innerHTML=(stamina<cost?"体力不足":"慢了一步")+"<small>成功闪避 "+won+" 次</small>";
  tone(260,62,.36,.15,"triangle");tone(100,40,.24,.1,"sawtooth")
 }
 thumpAt=good?.13:0;
 if(kind===1)tone(195,330,.18,.033,"sawtooth");
 if(!kind&&!good){tone(470,850,.15,.07,"triangle",.19);tone(850,410,.23,.08,"triangle",.32)}
 hud();call(feedback,good)
}
function chopping(age){
 const beat=Math.min(12,Math.floor(age/.148));
 if(beat>endingBeat){endingBeat=beat;smack();tone(164+beat*8,72,.084,.085,"triangle")}
}
function pause(){
 if(state!=="play")return;
 cancelAim();gesture=null;view("pause");$("tag").textContent=stages[level];$("title").textContent="歇一会儿";
 $("result").innerHTML=attack?"命中 5 次耗尽体力，追满 10 秒后再命中一次获胜。<br>首次出手开始计时，暂停和结算不计时。<br>打空减 0.35 秒，超时扣心，命中进度保留。":"攻击落下时点屏幕即可闪避。<br>每次消耗 25 体力，停手后自动恢复。<br>被击中后本局结束。";
 $("again").textContent="继续游戏";$("retry").hidden=false
}
function finish(){
 view("end");
 const old=data[key()]||{},clear=attack&&finished&&chaseTime>=chaseGoal&&life>0,stars=clear?life:0;
 data[key()]={won:Math.max(won,old.won||0),score:Math.max(score,old.score||0),stars:Math.max(stars,old.stars||0)};save();
 $("tag").textContent=stages[level]+"　/　"+(attack?"出手":"闪避");
 $("title").textContent=!attack?"坚持了 "+won+" 回合":clear?(life===3?"毫发无伤！":"挑战成功！"):"差一点点！";
 $("result").innerHTML=(clear?"<span>"+"★".repeat(stars)+"☆".repeat(3-stars)+"</span>":"")+"<strong>"+score+" 分</strong>"+(attack?"追击 "+chaseTime.toFixed(1)+" 秒<br>":"")+(attack?"神反应 ":"极限闪避 ")+perfect+" 次　·　最高 "+best+" 连击<br>"+(score>(old.score||0)?"刷新纪录！":"历史最高 "+data[key()].score+" 分");
 next=clear;$("again").textContent=clear?level===2?"回到第一关":"下一关":"再来一次";$("retry").hidden=!clear;
 tone(clear?520:300,clear?1200:140,.45,.12,"triangle")
}
$("again").onclick=()=>{if(state==="pause"){view("play");last=performance.now()}else{if(next)select(level+1);start()}};
$("retry").onclick=start;$("pause").onclick=pause;
$("back").onclick=()=>{view("home");kind=level;mode()};
let gesture=null;
function locate(e){
 const r=$("art").getBoundingClientRect();
 const x=(e.clientX-r.left)*420/r.width,y=(e.clientY-r.top)*800/r.height;
 return x>=0&&y>=0&&x<=420&&y<=800?{x,y}:null
}
function moveAim(e){
 const p=locate(e);
 if(p)rememberPoint(p.x,p.y);else cursor.active=false;
 return p
}
$("hud").onpointerdown=e=>{
 if(e.button||!e.isPrimary||e.target.closest("#pause"))return;
 e.preventDefault();$("hud").setPointerCapture(e.pointerId);
 if(attack){
  if(aiming()&&aimPointer===null){aimPointer=e.pointerId;moveAim(e);wake()}
  return
 }
 if(phase!=="live"){act();return}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
 act()
};
$("hud").onpointermove=e=>{
 if(attack){
  if(aiming()&&aimPointer===e.pointerId)moveAim(e);
  return
 }
 if(gesture?.id!==e.pointerId||time>.43||phase!=="result")return;
 const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
 if(Math.hypot(x,y)<13)return;
 trick=lastTrick=Math.abs(x)>Math.abs(y)?(x<0?0:1):(y<0?2:3);
 to=landing();call(styles[kind][trick],true);gesture=null
};
$("hud").onpointerup=e=>{
 if(e.pointerId===aimPointer){
  const pos=locate(e);cancelAim();
  if(pos)fire(pos.x,pos.y);
  return
 }
 if(e.pointerId===gesture?.id){$("hud").onpointermove(e);gesture=null}
};
$("hud").onpointercancel=$("hud").onlostpointercapture=e=>{
 if(e.pointerId===aimPointer)cancelAim();
 if(e.pointerId===gesture?.id)gesture=null
};
$("hud").oncontextmenu=e=>e.preventDefault();

document.onkeydown=e=>{
 if(aiming()&&e.code.startsWith("Arrow")){
  e.preventDefault();
  if(aimPointer===null)rememberPoint(420*clamp((cursor.x+(e.code==="ArrowRight"?18:e.code==="ArrowLeft"?-18:0))/420),
    800*clamp((cursor.y+(e.code==="ArrowDown"?18:e.code==="ArrowUp"?-18:0))/800));
  return
 }
 if(e.repeat)return;
 if(state==="play"&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.code)){
 e.preventDefault();act(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].indexOf(e.code));return
 }
 if(e.code==="Escape"){if(state==="pause")$("again").click();else pause()}
 if(e.code==="Space"){e.preventDefault();if(aiming()&&aimPointer===null)fire(cursor.x,cursor.y);else if(state==="play")act();else if(state==="home")$("dodge").click();else $("again").click()}
 if(state==="home"&&["ArrowRight","ArrowLeft"].includes(e.code))select(level+(e.code==="ArrowRight"?1:-1))
};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
function tick(dt){
 time+=dt;
 if(attack){pursue(dt);return}
 if(phase!=="result"||success){
  early=Math.max(0,early-dt);
  const rest=Math.max(0,dt-cool);cool=Math.max(0,cool-dt);
  if(stamina<100&&rest){stamina=Math.min(100,stamina+rest*14);energy()}
 }
 if(phase==="hold"&&time>=delay)cue();
 if(phase==="fake"&&time>=scare)hold(.19);
 if(phase==="live"&&time>=windowTime+.145)settle(false);
 if(phase==="result"){
  if(thumpAt>=0&&time>=thumpAt){smack();thumpAt=-1}
  if(!success&&kind===3)chopping(time);
  if(time>=(success?1.06:kind===3?2.34:1.24)){if(!success)finish();else begin()}
 }
}
function draw(){
 if(state==="home"){scene(kind,clock,0,0,false,-1,true,false,false);return}
 if(attack){drawHunt();return}
 const live=phase==="live",result=phase==="result";
 const plunge=s=>.06+.94*clamp(s/windowTime)**1.48;
 let d=.035*Math.sin(clock*4),q=0,fx=-1;
 if(phase==="fake")d=.44*Math.sin(Math.PI*time/scare);
 if(live)d=plunge(time);
 if(result){
  const strike=mix(clamp(time/.145)),lift=mix(clamp((time-.34)/.58));
  d=(plunge(impact)*(1-strike)+strike)*(1-lift);
  if(success)q=mix(clamp(time/.113))*(1-mix(clamp((time-.61)/.42)));
  if(!success&&kind===0)q=.68*mix(clamp(time/.12))*(1-mix(clamp((time-.7)/.34)));
  fx=time-(success?.13:0)
 }
 const evade=result&&success?clamp(time/1.055):0;
 scene(kind,clock,q,d,live,fx,false,false,false,trick,evade,result&&!success,null,
  {from,to,early,style,perfectDodge,clearance:result?1-mix(clamp(time/.145)):1,waiting:phase==="hold"?clamp(time/delay):1})
}
let last=performance.now();
function frame(now){
 const elapsed=(now-last)/1000;
 if(state==="play"||state==="home")scene.quality(elapsed);
 const dt=Math.max(0,Math.min(.11,elapsed));last=now;
 if(state==="play"&&document.querySelector("lab-switcher")?.shadowRoot?.querySelector("dialog[open]"))pause();
 if(state==="home"||state==="play"){
 clock+=dt;if(state==="play")tick(dt);draw()
 }
 requestAnimationFrame(frame)
}
mode();soundIcon();requestAnimationFrame(frame);
