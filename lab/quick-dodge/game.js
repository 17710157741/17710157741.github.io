"use strict";
const $=id=>document.getElementById(id);
function fit(){
 let w=innerWidth,h=innerHeight,k=Math.min(w/420,h/800);
 Object.assign($("box").style,{left:(w-420*k)/2+"px",top:(h-800*k)/2+"px",transform:"scale("+k+")"})
}
fit();addEventListener("resize",fit);
const stages=["小心猫尾巴","午餐保卫战","厨房大追捕","砧板大逃亡"];
const targets=["尾巴","苍蝇","小强","鲜鱼"],verbs=["收尾巴","飞走","快溜","翻身"],moves=["踩影子","拍苍蝇","打小强","下刀"];
const styles=[["闪电收尾","绕爪卷尾","翘尾跳","摆尾转身"],["侧飞急停","螺旋升空","倒挂翻飞","侧滚突围"],["横向急窜","原地旋风","后空翻","蛇形走位"],["左滚翻","右滚翻","腾空甩尾","回旋摆渡"]];
const roles=[["我当猫","我来踩影子"],["我当苍蝇","我来拍"],["我当小强","我来打"],["我当鱼","我当厨师"]];
let trick=0,lastTrick=3;
const clamp=x=>Math.min(1,Math.max(0,x)),mix=x=>x*x*(3-2*x);
let data={sound:true};try{Object.assign(data,JSON.parse(localStorage.getItem("quick-dodge-3d-v1")))}catch{}
const save=()=>{try{localStorage.setItem("quick-dodge-3d-v1",JSON.stringify(data))}catch{}};
let thumpAt=-1,bonus=false;
let level=3,kind=3,attack=false,state="home",phase="",time=0,clock=0,life,combo,best,perfect,score,round,won,delay,windowTime,impact,success,feedback,feints,late,scare,next;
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
 wake();view("play");score=combo=best=perfect=round=won=0;life=3;phase="";begin();
}
function begin(){
 bonus=false;round++;kind=level;trick=(lastTrick+1+Math.floor(Math.random()*3))%4;
 const difficulty=Math.min(1,(round-1)/ (attack?7:14));
 windowTime=(attack?.74:.63)-difficulty*.245-(kind===3?0:kind*.038)+(round===1?.18:0);
 feints=round===1?0:Math.random()<.30+kind*.14+difficulty*.31?1:0;
 if(round===3||round===5)feints=1;
 if(kind===2&&round>=5&&Math.random()<.6)feints=2;
 scare=0;
 $("instruct").innerHTML=(attack?"等"+(kind?"它":"尾巴")+"进圈，点一下！":"看到「闪！」点一下！")+"<small>"+(attack?(kind?"小心半路折返，别拍空":"只踩地上的影子，别惊动猫咪"):"点按自动闪避，划动自选方向")+"　·　全屏可点</small>";
 $("hit").textContent=attack?moves[kind]:verbs[kind];hud();
 hold(round===1?1.45:kind===2?.35:.61)
}
function hold(base){phase="hold";time=0;delay=base+Math.random()*(kind===1?.68:kind===2?.9:1.04);call(attack?"瞄准圈内…":"稳住…")}
function cue(){
 time=0;
 if(attack&&!feints&&phase==="hold"){phase="approach";return}
 if(feints){phase="fake";feints--;scare=.28+Math.random()*.17;call("？");tone(205,145,.13,.06,"triangle")}
 else{phase="live";call(attack?(kind===3?"切！":kind?"拍！":"踩！"):"闪！",true);tone(720,1260,.105,.1,"triangle")}
}
function act(direction){
 if(Number.isInteger(direction)&&!attack&&phase==="live")trick=direction;
 if(state!=="play")return;
 if(phase==="bonus"){
  score+=180;phase="result";time=0;impact=0;thumpAt=.13;success=late=true;
  hud();call("双连击！",true);$("instruct").innerHTML="额外奖励　+180 分<small>这手速，服了！</small>";
  tone(620,1720,.25,.12,"triangle");return
 }
 if(phase==="result")return;
 wake();const good=phase==="live"&&time<=windowTime;
 settle(good,phase==="fake"?"上当了！":"太早啦！")
}
function settle(good,bad){
 const precise=good&&(attack?time<.31:time<.29);
 const reaction=Math.round(time*1000);
 success=good;late=phase==="live";impact=time;phase="result";time=0;
 if(good){
 lastTrick=trick;bonus=kind===1&&round>=2&&round%2===0;combo++;won++;best=Math.max(combo,best);if(precise)perfect++;
 const points=(precise?160:100)+Math.min(100,(combo-1)*20);score+=points;
 feedback=bonus?"准备再点！":!attack?styles[kind][trick]:precise?"神反应！":attack?"得手！":"躲开啦！";
 $("combo").innerHTML="";
 $("instruct").innerHTML=reaction+" 毫秒　+"+points+" 分<small>"+(combo>1?combo+" 连击！":attack?"干净利落！":"好险，差一点！")+"</small>";
 tone(kind===1?270:380,kind===1?1300:955,.2,.1,"triangle");tone(950,1520,.14,.07,"sine",.16)
 }else{
 life--;combo=0;feedback=bad;
 $("instruct").innerHTML=(late?"等不及啦，下次快一点":"先看清，再点！")+"<small>"+(life?"还有 "+life+" 次机会":"机会用完了")+"</small>";
 tone(260,62,.36,.15,"triangle");tone(100,40,.24,.1,"sawtooth")
 }
 thumpAt=attack&&late&&!success?-1:!attack&&!late?.62:.13;
 if(kind===1)tone(195,330,.18,.033,"sawtooth");
 if(!kind&&!good){tone(470,850,.15,.07,"triangle",.19);tone(850,410,.23,.08,"triangle",.32)}
 hud();call(feedback,good);
}
function pause(){
 if(state!=="play")return;
 view("pause");$("tag").textContent=stages[level];$("title").textContent="歇一会儿";
 $("result").innerHTML=attack?"等目标真正进入圈内再点。<br>看到问号要忍住！":"看到「闪！」点按，或向左、右、上、下划动选择动作。<br>问号是假动作，忍住别点！";
 $("again").textContent="继续游戏";$("retry").hidden=false
}
function finish(){
 view("end");
 const old=data[key()]||{},clear=attack&&life>0,stars=clear?life:0;
 data[key()]={won:Math.max(won,old.won||0),score:Math.max(score,old.score||0),stars:Math.max(stars,old.stars||0)};save();
 $("tag").textContent=stages[level]+"　/　"+(attack?"出手":"闪避");
 $("title").textContent=!attack?"坚持了 "+won+" 回合":clear?(life===3?"毫发无伤！":"挑战成功！"):"差一点点！";
 $("result").innerHTML=(clear?"<span>"+"★".repeat(stars)+"☆".repeat(3-stars)+"</span>":"")+"<strong>"+score+" 分</strong>神反应 "+perfect+" 次　·　最高 "+best+" 连击<br>"+(score>(old.score||0)?"刷新纪录！":"历史最高 "+data[key()].score+" 分");
 next=clear;$("again").textContent=clear?level===2?"回到第一关":"下一关":"再来一次";$("retry").hidden=!clear;
 tone(clear?520:300,clear?1200:140,.45,.12,"triangle")
}
$("again").onclick=()=>{if(state==="pause"){view("play");if(phase==="bonus")time=0;else if(phase!=="result")hold(.6)}else{if(next)select(level+1);start()}};
$("retry").onclick=start;$("pause").onclick=pause;
$("back").onclick=()=>{view("home");kind=level;mode()};
let gesture=null;
$("hud").onpointerdown=e=>{
 if(e.button||!e.isPrimary||e.target.closest("#pause"))return;
 e.preventDefault();$("hud").setPointerCapture(e.pointerId);
 if(attack||phase!=="live"){act();return}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
 act()
};
$("hud").onpointermove=e=>{
 if(gesture?.id!==e.pointerId||time>.43||phase!=="result")return;
 const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
 if(Math.hypot(x,y)<13)return;
 trick=lastTrick=Math.abs(x)>Math.abs(y)?(x<0?0:1):(y<0?2:3);
 if(!bonus)call(styles[kind][trick],true);gesture=null
};
$("hud").onpointerup=e=>{
 if(e.pointerId===gesture?.id){$("hud").onpointermove(e);gesture=null}
};
$("hud").onpointercancel=()=>gesture=null;
$("hit").onclick=e=>{if(e.detail===0)act()};
document.onkeydown=e=>{
 if(e.repeat)return;
 if(state==="play"&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.code)){
 e.preventDefault();act(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].indexOf(e.code));return
 }
 if(e.code==="Escape"){if(state==="pause")$("again").click();else pause()}
 if(e.code==="Space"){e.preventDefault();if(state==="play")act();else if(state==="home")$("dodge").click();else $("again").click()}
 if(state==="home"&&["ArrowRight","ArrowLeft"].includes(e.code))select(level+(e.code==="ArrowRight"?1:-1))
};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
function tick(dt){
 time+=dt;
 if(phase==="hold"&&time>delay)cue();
 if(phase==="approach"&&time>.19)cue();
 if(phase==="fake"&&time>scare)hold(.27);
 if(phase==="live"&&time>=windowTime)settle(false,"慢了一步！");
 if(phase==="result"&&thumpAt>=0&&time>=thumpAt){smack();thumpAt=-1}
 if(phase==="result"&&bonus&&time>.88){
  bonus=false;phase="bonus";time=0;call("再点！",true);
  $("instruct").innerHTML="追加挑战　再点一下！<small>额外 180 分，错过不扣心</small>";
  tone(970,1550,.14);return
 }
 if(phase==="bonus"&&time>.59){if(attack&&round===6)finish();else begin();return}
 if(phase==="result"&&time>1.08){if(!life||(attack&&round===6))finish();else begin()}
}
function draw(){
 const home=state==="home",fake=phase==="fake",live=phase==="live";
 let d=.035*Math.sin(clock*4),q=0,fx=-1,a=false,ring=false;
 if(home){d+=.05*Math.sin(clock*2)}
 else{
 q=attack?.91:0;
 if(phase==="approach")q=.91-.64*mix(clamp(time/.19));
 else if(fake){
 const bounce=Math.sin(Math.PI*time/scare);
 if(attack)q-=(kind===2?.35:.28)*bounce;else d+=.36*bounce
 }else if(phase==="bonus"){q=0;d=.6*mix(time/.6);a=true;ring=attack}
 else if(live){
 a=true;ring=attack;
 const v=time/windowTime;
 if(attack)q=.27*(1-mix(clamp(v*4)))+.12*Math.sin(v*Math.PI*2);else d=.07+.54*v*v
 }else if(phase==="result"){
 const strike=mix(clamp(time/.145)),lift=mix(clamp((time-.43)/.48));
 d=(attack?0:late?.07+.54*(impact/windowTime)**2:0)*(1-strike)+strike*(1-lift);
 let flee=attack?!success:success;
 if(attack&&kind===0&&success)flee=true;
 q=flee?mix(clamp(time/.113)):0;
 if(attack&&!late)q=.91;
 if(!attack&&!late){q=Math.sin(Math.PI*clamp(time/.55));d=mix(clamp((time-.5)/.14))*(1-mix(clamp((time-.7)/.35)))}
 if(attack&&success&&kind!==0)q=.91*mix(clamp((time-.64)/.4));
 if(attack&&late&&!success)d=.15*Math.sin(Math.PI*clamp(time/.54));
 if(!attack&&success)q*=1-mix(clamp((time-.61)/.42));

 if(!attack&&!success&&kind===0)q=.68*mix(clamp((time-.12)/.12))*(1-mix(clamp((time-.7)/.34)));
 fx=attack&&late&&!success?-1:time-(!attack&&!late?.62:.13)
 }}
 const resolving=!home&&phase==="result";
 const flee=resolving&&(attack?!success:success&&late);
 const evade=flee?clamp(time/1.055):0;
 if(!home&&attack&&kind===0&&resolving&&success)q=mix(clamp(time/.125));

 scene(kind,clock,q,d,a,fx,home,!home&&attack,ring,trick,evade,resolving&&late&&(attack?success:!success)&&kind!==0)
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
