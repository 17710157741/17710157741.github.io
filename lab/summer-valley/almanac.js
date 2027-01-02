// The year advances independently of the hour. A trip to sunset for a
// photograph shouldn't turn a spring orchard into a winter one.
const seasonWeights={value:new THREE.Vector4(0,1,0,0)},sunPhase={value:.5}
const almanac=(()=>{
 const $=id=>document.getElementById(id)
 const daySeconds=90,seasonSeconds=daySeconds*2
 const rates=[0,1,3,12],hours=['晴昼','晚霞','星夜','晨曦'],times=[.5,.75,0,.25]
 const seasons=['春','夏','秋','冬'],notes=[
  '桥畔樱花初绽，粉色花瓣随溪水漂向远处。',
  '向日葵迎着阳光，夜里木桥边有流萤。',
  '红枫染遍山谷，风车旁的田地迎来丰收。',
  '屋顶积雪，炉烟升起，入夜去雪岭看极光。'
 ]
 const emblems=[
  '<path d="M12 9C5 1 19 1 12 9ZM9 11C-1 8 4 19 10 14M14 11C24 7 22 18 14 14M11 15C3 23 17 24 13 15"/><circle cx="12" cy="12" r="2"/>',
  '<path d="M4 20Q8 14 15 9M6 17C2 4 13 7 20 3C20 16 15 21 6 17Z"/>',
  '<path d="M12 22V12m0 6-7 1 1-3-4-5 5 1 1-5 2 2 2-7 2 7 2-2 1 5 5-1-4 5 1 3-7-1Z"/>',
  '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4m10 12-1-4 4-1M7 18l1-4-4-1m16-2-4-1 1-4"/>'
 ].map(v=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+v+'</svg>')
 const panel=$('seasonPanel'),toggles=[$('calendar'),$('cameraSeason')]
 let watching=false,paused=false,returnToLens=false
 let year=1.25,day=.5,rate=1,mode=0,season=1,dayJump=null,yearJump=null,display=''
 const basis=i=>new THREE.Vector4(+(i===0),+(i===1),+(i===2),+(i===3))
 function fill(el,labels,values,callback){
  labels.forEach((v,i)=>{
   const b=document.createElement('button')
   b.innerHTML=v;b.onclick=()=>callback(values[i]);el.append(b)
  })
 }
 function select(group,i){
  for(const [j,b] of [...$(group).children].entries())b.setAttribute('aria-pressed',j===i)
 }
 function releaseKeys(){keys={};release();boosting=false}
 function toggle(open=panel.hidden){
  if(open&&(phase!=='play'||drawer.open||airPost.opened||studio.paused||mailFlight.busy||['aim','align'].includes(mailFlight.stage)))return
  panel.hidden=!open;releaseKeys()
  for(const b of toggles)b.setAttribute('aria-expanded',open)
  panel.classList.toggle('forCamera',studio.active)
  display='';render()
 }
 function transitionTo(i,instant=false){
  if(i<0||i>3||!Number.isInteger(i))return
  year=i+.5
  yearJump=instant?null:{t:0,from:seasonWeights.value.clone(),to:basis(i)}
  refresh()
 }
 function choose(i,instant=false){
  if(i<0||i>3||!Number.isInteger(i))return
  const dest=times[i],arc=(dest-day+1.5)%1-.5
  dayJump=instant||Math.abs(arc)<.00001?null:{t:0,from:day,arc:arc===-.5?.5:arc,mode:i}
  if(!dayJump)day=dest
  refresh()
 }
 // No discontinuity at winter/spring or midnight. Cross-fade just the
 // neighbouring seasons around each boundary, keeping long plateaux.
 const before=new THREE.Vector4(),after=new THREE.Vector4()
 function refresh(){
  const f=year%1,base=Math.floor(year)
  season=base
  if(yearJump)seasonWeights.value.lerpVectors(yearJump.from,yearJump.to,ease(yearJump.t))
  else{
   const i=f<.5?(base+3)%4:base,j=(i+1)%4
   before.set(0,0,0,0).setComponent(i,1)
   after.set(0,0,0,0).setComponent(j,1)
   seasonWeights.value.lerpVectors(before,after,ease(((f<.5?f:f-1)+.17)/.34))
  }
  sunPhase.value=day
  const noon=Math.min(day,1-day),d=ease((noon-.25)/.07),n=ease((.25-noon)/.06)
  skyWeights.value.set(d,1-d-n,n)
  mode=dayJump?dayJump.mode:n>.5?2:d>.5?0:day<.5?3:1
  render()
 }
 function render(){
  const minute=Math.floor(day*1440)
  const status=[minute,season,mode,rate,studio.active,guide?.id==='photo'].join('.')
  if(display===status)return
  display=status
  const pad=v=>String(v).padStart(2,'0')
  const stamp=pad(Math.floor(minute/60))+':'+pad(minute%60)
  const label=seasons[season],mark=emblems[season]
  if(watching){$('watchLabel').textContent=label+' · '+hours[mode]+'　'+stamp;return}
  for(const b of toggles){
   if(b.dataset.season!==String(season)){
    b.dataset.season=season
    b.innerHTML=mark+label+'<time></time><svg aria-hidden="true" viewBox="0 0 14 14"><path d="m3 9 4-4 4 4"/></svg>'
   }
   b.querySelector('time').textContent=stamp
   b.setAttribute('aria-label',label+'季 '+stamp+' · 四季时钟')
  }
  studio.indicate(mode)
  if(panel.hidden)return
  $('dialTime').textContent=label+' · '+stamp
  $('seasonNote').textContent=notes[season]
  select('seasonSteps',season);select('hourSteps',[3,0,1,2].indexOf(mode));select('paceSteps',rates.indexOf(rate))
  $('clockNote').textContent=studio.active?'取景时定格时间，继续飞行后按所选速度流转。':
    guide?.id==='photo'?'取景领航时暂时定格，继续飞行后恢复。':
    rate?'昼夜 '+daySeconds/rate+' 秒　·　一季 '+(rate===1?'3 分钟':seasonSeconds/rate+' 秒')+'　·　一年 '+4*seasonSeconds/rate/60+' 分钟':'时间已定格，选取速度即可恢复流转。'
 }
 function tick(dt,real=dt){
  if(phase!=='play')return
  if(watching&&paused)return
  const locked=studio.active||guide?.id==='photo'
  const advance=watching?(dayJump||yearJump?0:real*12):locked?0:real*rate
  if(dayJump){
   dayJump.t=Math.min(1,dayJump.t+dt/1.82)
   day=(dayJump.from+dayJump.arc*ease(dayJump.t)+1)%1
   if(dayJump.t===1){day=times[dayJump.mode];dayJump=null}
  }else day=(day+advance/daySeconds)%1
  if(yearJump){
   yearJump.t=Math.min(1,yearJump.t+dt/2.5)
   if(yearJump.t===1)yearJump=null
  }else year=(year+advance/seasonSeconds)%4
  refresh()
 }
 function key(e){
  const k=e.key.toLowerCase()
  if(watching){
   if(k===' '||k==='enter'){e.preventDefault();if(!e.repeat)hold(!paused);return true}
   if(k==='escape'||k==='y'||k==='c'){if(!e.repeat)finish(k==='c');return true}
   return !['w','a','s','d','arrowup','arrowdown','arrowright','arrowleft'].includes(k)
  }
  if(k==='y'){if(!e.repeat)toggle();return true}
  if(panel.hidden)return false
  if(k==='escape'){toggle(false);return true}
  if(k==='t'){if(!e.repeat)studio.setHour((mode+1)%4);return true}
  if(['m','c','p','h','r','g','l'].includes(k)){toggle(false);return false}
  return true
 }
 fill($('seasonSteps'),seasons.map((s,i)=>'<img src="season-'+i+'.webp" alt=""><b>'+s+'</b>'),[0,1,2,3],i=>transitionTo(i))
 fill($('hourSteps'),['晨曦','晴昼','晚霞','星夜'],[3,0,1,2],i=>studio.setHour(i))
 fill($('paceSteps'),['定格','1×','3×','12×'],rates,r=>{rate=r;render()})
 for(const b of toggles)b.onclick=()=>toggle()
 $('clockClose').onclick=()=>toggle(false)
 function hold(on){
  paused=on
  $('pauseWatch').setAttribute('aria-label',on?'继续时间':'暂停时间')
  $('pauseWatch').querySelector('path').setAttribute('d',on?'m8 5 10 7-10 7Z':'M8 5v14m8-14v14')
 }
 $('watchSeasons').onclick=()=>{
  toggle(false)
  returnToLens=studio.active
  if(!returnToLens)studio.enter()
  if(!studio.active)return
  watching=true;hold(false)
  $('finder').hidden=true;$('timeLapse').hidden=false
  display='';refresh()
 }
 function finish(frame){
  watching=false;releaseKeys()
  $('timeLapse').hidden=true;$('finder').hidden=false
  if(!returnToLens&&!frame)studio.leave()
  display='';render()
 }
 $('pauseWatch').onclick=()=>hold(!paused)
 $('snapWatch').onclick=()=>finish(true)
 $('endWatch').onclick=()=>finish(false)
 window.addEventListener('pointerdown',e=>{
  if(panel.hidden||panel.contains(e.target)||toggles.some(b=>b.contains(e.target)))return
  toggle(false)
  if(e.target===renderer.domElement)e.stopPropagation()
 },true)
 return {tick,choose,transitionTo,key,get open(){return !panel.hidden},get ready(){return !dayJump&&!yearJump},
   get mode(){return mode},get rate(){return rate},get season(){return season},get name(){return seasons[season]},get hour(){return hours[mode]}}
})()
