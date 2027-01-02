"use strict";
const $=id=>document.getElementById(id);
function fit(){
 let w=innerWidth,h=innerHeight,k=Math.min(w/420,h/800);
 Object.assign($("box").style,{left:(w-420*k)/2+"px",top:(h-800*k)/2+"px",transform:"scale("+k+")"})
}
fit();addEventListener("resize",fit);
const stages=["小心猫尾巴","午餐保卫战","厨房大追捕","砧板大逃亡"];
const targets=["尾巴","苍蝇","小强","鲜鱼"],moves=["踩影子","拍苍蝇","打小强","下刀"];
const styles=[["闪电收尾","绕爪卷尾","翘尾跳","摆尾转身"],["侧飞急停","螺旋升空","倒挂翻飞","侧滚突围"],["横向急窜","原地旋风","后空翻","蛇形走位"],["左滚翻","右滚翻","腾空甩尾","回旋摆渡"]];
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
 wake();view("play");score=combo=best=perfect=round=won=0;life=3;phase="";stamina=100;cool=early=0;from=to=place();gesture=null;begin();
}
let shot=null,aimPointer=null,speed,motion,limit;
const cursor={x:210,y:400};
function aiming(){return attack&&state==="play"&&(phase==="live"||phase==="bonus")}
function showAim(x,y){
 cursor.x=x;cursor.y=y;
 const a=$("aim");a.hidden=false;a.className="";
 a.style.left=x+"px";a.style.top=y+"px"
}
function cancelAim(){
 const id=aimPointer;aimPointer=null;$("aim").hidden=true;
 if(id!==null&&$("hud").hasPointerCapture(id))$("hud").releasePointerCapture(id)
}
addEventListener("resize",cancelAim);
addEventListener("blur",cancelAim);
// A fish commits to each leap. Only its decision to take off uses the knife position.
const fallTime=.19;
let rival;
function spawnRival(){
 const side=Math.random()<.5?-1:1;
 return {
  pose:{x:side*1.76,z:Math.random()*1.7-.64,y:0,yaw:1.55+side*.41,roll:0,pitch:0,bend:0},
  leap:null,wait:.35+Math.random()*.38,rest:0,energy:2+Math.floor(round/3),last:Math.floor(Math.random()*4),
  alert:0,remaining:limit,misses:0,knife:null,splash:1,landX:0,landZ:0
 }
}
function leapAway(threat,counter=false){
 const r=rival,p=r.pose;
 const type=(r.last+1+Math.floor(Math.random()*3))%4;
 const sign=p.x>.27?-1:p.x<-.27?1:(threat?.x??0)>p.x?-1:1;
 const targetX=sign*(1.2+Math.random()*.74);
 const dz=counter?p.z:threat?threat.z-p.z:p.z;
 const targetZ=(dz>0?-1:1)*(.52+Math.random()*1.4);
 const heading=Math.atan2(targetZ-p.z,p.x-targetX);
 const turn=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw));
 r.leap={start:{...p},x:targetX,z:targetZ,turn,sign,type,age:0,
  rebound:!!threat&&!counter&&round>=3&&r.energy>1&&Math.random()<.38+.10*(round-3),
  duration:(threat?.365:.49)-round*.011+Math.random()*.043};
 r.last=type;r.alert=0;
 if(threat){
  r.energy--;
  tone(245,690,.15,.058,"triangle")
 }
}
function advanceFish(dt){
 const r=rival,p=r.pose;
 r.splash+=dt;
 if(!r.leap){
  r.rest=Math.max(0,r.rest-dt);r.wait-=dt;
  p.bend=.24*Math.sin(motion*8.6);
  p.roll=.12*Math.sin(motion*6);
  if(!r.rest){
   if(r.energy===0)r.energy=2+Math.floor(round/3);
   if(aimPointer!==null&&aiming()&&!$("aim").hidden){
    const threat=scene.boardPoint(cursor.x,cursor.y);
    r.alert=Math.hypot(p.x-threat.x,p.z-threat.z)<1.86?r.alert+dt:0;
    if(r.alert>.105)leapAway(threat)
   }else r.alert=0;
   if(!r.leap&&r.wait<=0)leapAway(null)
  }
  return
 }
 const l=r.leap,s=l.start;
 l.age+=dt;
 const u=clamp(l.age/l.duration),k=1-(1-u)**2.1,arc=4*u*(1-u);
 p.x=s.x+(l.x-s.x)*k;
 p.z=s.z+(l.z-s.z)*k+.41*Math.sin(2*Math.PI*u)*arc;
 p.y=[.79,1.26,.55,.98][l.type]*arc;
 p.yaw=s.yaw+l.turn*mix(u)+(l.type===2?l.sign*.9*arc:0);
 p.roll=s.roll*(1-u)+l.sign*(l.type===1?Math.PI*2*mix(u):[1.21,0,.49,2.1][l.type]*Math.sin(2*Math.PI*u));
 p.pitch=(l.type===3?.67:.28)*Math.sin(Math.PI*2*u);
 p.bend=s.bend*(1-u)+l.sign*.93*Math.sin(2*Math.PI*u);
 if(u===1){
  r.leap=null;r.rest=r.energy===0?1.12:.23-.015*round;
  r.wait=r.rest+.14+Math.random()*.31;r.splash=0;r.landX=p.x;r.landZ=p.z;
  p.roll=p.pitch=p.bend=0;
  if(l.rebound)leapAway({x:p.x,z:p.z},true)
 }
}
function pursue(dt){
 const r=rival;
 if(phase==="result"){
  if(success)chopping(time);
  if(time>.32)$("aim").hidden=true;
  if(time>(success?2.16:.93)){
   if(!life||round===6)finish();else begin()
  }
  return
 }
 const step=phase==="swing"?Math.max(0,Math.min(dt,fallTime-(time-dt))):dt;
 motion+=step;r.remaining=Math.max(0,r.remaining-step);
 advanceFish(step);
 if(phase==="swing"){
  if(time<fallTime)return;
  // Refresh only the raycast meshes. Rendering the hit or miss remains a single frame.
  drawHunt(true);
  const contact=scene.pick(3,shot.x,shot.y);
  Object.assign(shot,contact);
  if(shot.hit){resolveShot();return}
  r.knife=shot.point;r.misses++;phase="recover";time=0;smack();$("aim").className="no";
  call(shot.dodged?["侧身甩尾","翻滚脱身","急转折返","腾空摆尾"][r.last]:"切空了！");
  return
 }
 if(r.remaining<=0){shot=null;resolveShot();return}
 if(phase==="recover"&&time>=.245){
  shot=null;phase="live";time=0;cancelAim()
 }
 if(aiming()){
  const tired=!r.leap&&!r.energy;
  const word=tired?"好机会！":r.leap?"预判落点":moves[3];
  if($("call").textContent!==word)call(word,tired)
 }
}
function hunt(extra=false){
 cancelAim();shot=null;phase=extra?"bonus":"live";time=0;
 if(!extra)motion=Math.random()*32;
 speed=.68+.096*(round-1);
 limit=extra?2:6-.4*(round-1);
 if(kind===3){limit=7-.32*(round-1);rival=spawnRival()}else rival=null;
 call(extra?"追击！":moves[kind]);
 $("instruct").innerHTML=extra?"再拍一次　+180 分<small>这次拍空不扣心</small>":(kind?"点哪儿，打哪儿":"点尾巴或它的影子")+"<small>按住拖动瞄准，松手出击</small>";
 if(rival)$("instruct").innerHTML="趁鱼落地，点按下刀<small>长按拖动能诱它起跳，切空可继续追</small>";
 draw()
}
function fire(x,y){
 if(!aiming())return;
 wake();cancelAim();showAim(x,y);
 if(rival){
  const point=scene.boardPoint(x,y),p=rival.pose;
  // A near strike provokes a dodge only when the fish has recovered its footing.
  const dodged=!rival.leap&&!rival.rest&&Math.hypot(p.x-point.x,p.z-point.z)<2.19;
  if(dodged)leapAway(point);
  shot={x,y,point,dodged,reaction:limit-rival.remaining,extra:false}
 }else{
  shot=scene.pick(kind,x,y);shot.reaction=time;shot.extra=phase==="bonus"
 }
 phase="swing";time=0;
 tone(490,90,.13,.06,"triangle")
}
function resolveShot(){
 const extra=shot?.extra||phase==="bonus";
 success=!!shot?.hit;endingBeat=0;
 bonus=false;phase="result";time=0;cancelAim();
 if(shot){
  smack();showAim(shot.x,shot.y);$("aim").className=success?"yes":"no"
 }
 if(success){
  const precise=shot.reaction<.6;
  if(!extra){
   lastTrick=trick;combo++;won++;best=Math.max(combo,best);if(precise)perfect++;
   bonus=kind===1&&round%2===0
  }
  const points=extra?180:(precise?160:100)+Math.min(100,(combo-1)*20);
  score+=points;
  call(extra?"双连击！":precise?"神反应！":"命中！",true);
  $("instruct").innerHTML="+"+points+" 分<small>"+(bonus?"准备再拍一次！":Math.round(shot.reaction*1000)+" 毫秒")+"</small>";
  tone(480,1040,.22,.11,"triangle");tone(930,1530,.15,.07,"sine",.12)
 }else{
  if(!extra){life--;combo=0}
  call(shot?"打空了！":"时间到！");
  $("instruct").textContent=extra?"追击结束，不扣心":life?"还有 "+life+" 次机会":"机会用完了";
  tone(245,72,.25,.13,"triangle")
 }
 hud()
}
function tickHunt(dt){
 if(rival){pursue(dt);return}
 if(aiming()){
  if(time>=limit){resolveShot();return}
  motion+=dt*speed
 }else if(phase==="swing"){
  if(time>=.135)resolveShot()
 }else if(phase==="result"){
  if(!success||time>.38)motion+=dt*speed;
  if(time>.39)$("aim").hidden=true;
  if(time>.93){
   if(bonus){bonus=false;hunt(true)}
   else if(!life||round===6)finish();
   else begin()
  }
 }
}
function drawHunt(probe=false){
 const result=phase==="result",recover=phase==="recover";
 const fx=(result||recover)&&shot?time:-1;
 const drop=phase==="swing"?time/(rival?fallTime:.135):recover?1-clamp(time/.245):fx>=0?1-clamp((time-.22)/.48):0;
 const hop=fx>=0&&!success?Math.sin(Math.PI*clamp(time/.65)):0;
 const pull=result&&success&&!kind?mix(clamp(time/.18))*(1-mix(clamp((time-.38)/.52))):0;
 $("timer").hidden=rival?result:!aiming();
 if(!$("timer").hidden){
  const left=rival?rival.remaining:limit-time;
  $("timer").classList.toggle("urgent",left<1.3);
  $("timer").firstElementChild.style.transform="scaleX("+clamp(left/limit)+")"
 }
 if(rival&&aiming()&&!$("aim").hidden)rival.knife=scene.boardPoint(cursor.x,cursor.y);
 scene(kind,motion,pull,drop,false,fx,false,true,false,trick,0,result&&success&&kind!==0,{motion,hop,shot,rival,probe})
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
 bonus=false;round++;kind=level;trick=(lastTrick+1+Math.floor(Math.random()*3))%4;
 $("hud").classList.toggle("free",attack);$("power").hidden=attack;$("life").hidden=!attack;$("timer").hidden=!attack;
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
 const x=[-1.42,1.42,.64*dir,1.05*dir][trick];
 const z=[1.05,1.21,1.74,1.52][trick]*depth;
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
 $("result").innerHTML=attack&&kind===3?"刀落下时碰到鱼才算命中。<br>诱它起跳，再切落点。切空可追，超时扣心。":attack?"直接点目标，或按住拖到想打的位置再松手。<br>键盘用方向键瞄准，空格出手。":"攻击落下时点屏幕即可闪避。<br>每次消耗 25 体力，停手后自动恢复。<br>被击中后本局结束。";
 $("again").textContent="继续游戏";$("retry").hidden=false
}
function finish(){
 view("end");
 const old=data[key()]||{},clear=attack&&life>0,stars=clear?life:0;
 data[key()]={won:Math.max(won,old.won||0),score:Math.max(score,old.score||0),stars:Math.max(stars,old.stars||0)};save();
 $("tag").textContent=stages[level]+"　/　"+(attack?"出手":"闪避");
 $("title").textContent=!attack?"坚持了 "+won+" 回合":clear?(life===3?"毫发无伤！":"挑战成功！"):"差一点点！";
 $("result").innerHTML=(clear?"<span>"+"★".repeat(stars)+"☆".repeat(3-stars)+"</span>":"")+"<strong>"+score+" 分</strong>"+(attack?"神反应 ":"极限闪避 ")+perfect+" 次　·　最高 "+best+" 连击<br>"+(score>(old.score||0)?"刷新纪录！":"历史最高 "+data[key()].score+" 分");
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
 if(p)showAim(p.x,p.y);else $("aim").hidden=true;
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
  if(aiming()&&(aimPointer===e.pointerId||aimPointer===null&&e.pointerType==="mouse"&&!e.buttons))moveAim(e);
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
$("hud").onpointerleave=()=>{if(aiming()&&aimPointer===null)$("aim").hidden=true};
$("hud").oncontextmenu=e=>e.preventDefault();

document.onkeydown=e=>{
 if(aiming()&&e.code.startsWith("Arrow")){
  e.preventDefault();
  if(aimPointer===null)showAim(420*clamp((cursor.x+(e.code==="ArrowRight"?18:e.code==="ArrowLeft"?-18:0))/420),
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
 if(attack){tickHunt(dt);return}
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
