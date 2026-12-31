// The camera borrows the live world while the glider holds position.
// Subjects are judged using their positions in the frame that is exposed.
const studio=(()=>{
 const $=find,view=$('finder'),panel=$('film'),lens=$('focalRange'),bar=$('lightBar')
 const icons=[
  '<circle cx="12" cy="12" r="4.4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  '<path d="M2 16h20m-16 4h12M6 16a6 6 0 0 1 12 0M12 2v4M3 7l3 3m12 0 3-3"/>',
  '<path d="M20 15a9 9 0 0 1-11-12A9.4 9.4 0 1 0 20 15zM17 3v6m-3-3h6"/>',
  '<path d="M2 18h20m-16 3h12M6 18a6 6 0 0 1 12 0M12 9V2m-3 3 3-3 3 3M3 9l2 2m14 0 2-2"/>'
 ].map(v=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+v+'</svg>')
 const hours=['晴昼','晚霞','星夜','晨曦']
 const scenes=[
  ['wing','花间蝶影',0,[-1.95,1.34,20.72],[-2.21,.58,21.8],50,8],
  ['deer','林边小鹿',0,[-56,2,61],[-56,1.1,70],52,37],
  ['lift','雪岭缆车',0,[-210,175,436],[-291,164,463],54,218],
  ['mill','风车夕照',1,[-17,9,49],[-32,8,67],57,89],
  ['rail','晚班列车',1,[154,76,198],[155,77,273],53,190],
  ['swan','天鹅归巢',1,[-56,2,1092],[-59,-.34,1104],45,44],
  ['bridge','桥上流萤',2,[0,2.4,-3],[0,2,17],63,43],
  ['tower','湖心灯火',2,[-25,48,1049],[-82,24,1177],56,255],
  ['dome','星空之眼',2,[504,123,-271],[582,110,-312],56,220]
 ].map(([id,name,mode,point,spot,fov,range])=>({id,name,mode,point,spot,fov,range}))
 const album={},prefix='summer-valley.lens.v1.',tracked={}
 for(const s of scenes)try{
  const o=JSON.parse(localStorage.getItem(prefix+s.id))
  if(o&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(o.url))album[s.id]=o
 }catch{}
 const total=()=>Object.keys(album).length
 const live=new THREE.Vector3(),location=new THREE.Vector3(),screen=new THREE.Vector3(),origin=new THREE.Vector3()
 const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion()
 let active=false,az=0,alt=0,drag=null,journey=null,subject=null,lock=null,anim=0,timer=0
 const fov=()=>82/Math.pow(4.5,+lens.value/100)
 const setFov=degrees=>{lens.value=Math.round(100*Math.log(82/degrees)/Math.log(4.5));labelZoom()}
 function labelZoom(){$('magnify').textContent=(65/fov()).toFixed(1)+'×'}
 let indicated=-1
 function setHour(i,immediate=false){lightRig.choose(i,immediate)}
 function indicate(i){
  if(i===indicated)return
  indicated=i
  $('timeOfDay').innerHTML=icons[i]+'<span>'+hours[i]+'</span>'
  $('timeOfDay').title=hours[i]+' · 切换到'+hours[(i+1)%4]+' · T'
  for(const [j,button] of [...$('times').children].entries())button.setAttribute('aria-pressed',j===i)
 }
 function nextHour(){setHour((lightRig.mode+1)%4)}
 $('times').innerHTML=hours.map((s,i)=>'<button aria-label="'+s+'" title="'+s+'">'+icons[i]+'<span>'+s+'</span></button>').join('')
 ;[...$('times').children].forEach((b,i)=>b.onclick=()=>setHour(i))
 $('timeOfDay').onclick=nextHour
 function toWorld(v,p){return v.set(p[0],p[1],-p[2])}
 function releaseInput(){release();drag=null;keys={};boosting=false}
 function count(){$('photoCount').textContent=total()+' / 9'}
 function enter(s=null){
  if(phase!=='play'||mailFlight.busy||drawer.open||airPost.opened)return
  releaseInput()
  active=true;subject=s;anim=0;timer=0;lock=null
  $('controls').hidden=true;view.hidden=false
  count()
  origin.copy(camera.position);rotation.copy(camera.quaternion)
  location.copy(origin)
  az=-camera.rotation.y;alt=camera.rotation.x
  if(s){
   toWorld(location,s.point)
   const [dx,h,dz]=s.spot
   az=Math.atan2(dx-location.x,dz+location.z)
   alt=Math.atan2(h-location.y,Math.hypot(dx-location.x,dz+location.z))
   if(s.id==='bridge')alt=.093
   yaw=az;pitch=roll=0
   setFov(Math.min(81,s.fov*(camera.aspect<.87?1.32:1)))
  }else setFov(camera.fov)
  view.classList.remove('matched')
  $('subjectHint').textContent=s?'寻找 · '+s.name:'拖动取景 · 滚轮或滑杆变焦'
 }
 function closeFilm(){
  panel.close();last=performance.now();releaseInput()
  $('exposure').removeAttribute('src')
 }
 function leave(){
  if(panel.open)closeFilm()
  active=false;view.hidden=true;$('controls').hidden=false
  releaseInput();plane.visible=true
  subject=null;lock=null
 }
 function depart(s){
  leave();clearGuide();mailFlight.end()
  controls.classList.remove('clean')
  setHour(s.mode)
  if(s.id==='wing'&&(almanac.season===3||seasonWeights.value.w>.08))almanac.transitionTo(0)
  if(s.id==='bridge'&&(almanac.season!==1||seasonWeights.value.y<.5))almanac.transitionTo(1)
  journey={id:'photo',point:s.point,name:s.name,subject:s}
  guide=journey;guideClock=0
  $('follow').hidden=false;tip.hidden=true
  $('guideLabel').textContent=s.name
 }
 function approachPhoto(dt){
  if(!journey||journey!==guide)return
  const p=journey.point
  guideClock+=dt
  const d=Math.hypot(x-p[0],z-p[2])
  $('guideLabel').textContent=journey.name+'　'+Math.round(d)+' m'
  if(d<(journey.subject.id==='wing'?1.5:5.5)&&Math.abs(y-p[1])<40){
   const s=journey.subject
   clearGuide();journey=null
   enter(s)
  }else if(guideClock>92)clearGuide()
 }
 function position(dt){
  if(!active)return
  anim=Math.min(1,anim+dt/(subject?1.28:.33))
  timer+=dt
  const step=dt*1.41*fov()/65
  az+=step*(Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)))
  alt=clamp(alt+step*(Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown))),1.48)
  const k=ease(anim)
  camera.rotation.set(alt,-az,0,'YXZ')
  camera.quaternion.slerp(rotation,1-k)
  camera.position.lerpVectors(origin,location,k)
  camera.fov+=(fov()-camera.fov)*k;camera.updateProjectionMatrix()
  skyDome.position.copy(camera.position)
  plane.visible=false;dust.visible=false
  for(const ring of rings)ring.visible=false
  gliderLight.value.z=99
 }
 // Check the view cone, size and intervening terrain. A passing train or
 // butterfly must actually be visible; reaching a GPS point never earns a shot.
 function visible(s,point){
  const dist=camera.position.distanceTo(point)
  if(dist>s.range||dist<.17)return false
  screen.copy(point).project(camera)
  if(screen.z< -1||screen.z>1||Math.abs(screen.x)>.79||Math.abs(screen.y)>.71)return false
  for(let i=1;i<15;i++){
   const k=i/15,c=camera.position
   if(terrain(c.x+(point.x-c.x)*k,-c.z-(point.z-c.z)*k)>c.y+(point.y-c.y)*k+.4)return false
  }
  return true
 }
 function framed(s){
  if(s.id==='bridge'&&seasonWeights.value.y<.5)return false
  const group=tracked[s.id]
  if(!group)return visible(s,toWorld(live,s.spot))
  if(s.id==='wing'||s.id==='swan'){
   const mesh=group[0]
   if(!mesh.visible||!mesh.parent.visible)return false
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,matrix)
    live.setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld)
    if(s.id==='swan')live.y+=.54
    if(visible(s,live))return true
   }
  }else for(const mesh of group){
   if(!mesh.visible||!mesh.parent.visible)continue
   live.setFromMatrixPosition(mesh.matrixWorld);live.y+=s.id==='rail'?3:s.id==='deer'?mesh.scale.x:-6
   if(visible(s,live))return true
  }
  return false
 }
 function evaluate(){
  if(!active)return
  let text=''
  lock=null
  if(anim<1||!lightRig.ready)text=subject?'寻找 · '+subject.name:'光线变换中'
  else{
   const candidates=subject?[subject,...scenes.filter(s=>s!==subject)]:scenes
   let nearby=null,wrong=null
   for(const s of candidates){
    if(camera.position.distanceTo(toWorld(live,s.spot))>s.range+12)continue
    if(!framed(s)){if(s===subject)nearby=s;continue}
    if(s.mode===lightRig.mode){lock=s;break}
    if(!wrong)wrong=s
   }
   if(lock)text='✦　'+lock.name+'　·　按下快门'
   else if(wrong)text=wrong.name+' · 切换到'+hours[wrong.mode]
   else if(nearby)text=({bridge:seasonWeights.value.y<.5?'流萤在夏夜出现 · 切换至夏季':'寻找 · 桥上流萤',rail:'等待列车入镜',wing:seasonWeights.value.w>.88?'雪天无蝶 · 切换至春季':'等待蝴蝶停落',lift:'等待吊厢经过',swan:'等待天鹅游近'})[nearby.id]||'寻找 · '+nearby.name
   else text=timer<5?'拖动取景 · 滚轮或滑杆变焦':'自由摄影 · 在手记里选择取景地'
  }
  view.classList.toggle('matched',!!lock)
  if($('subjectHint').textContent!==text)$('subjectHint').textContent=text
 }
 function record(s){
  const picture=renderer.domElement,c=document.createElement('canvas'),ratio=Math.min(1,940/Math.max(picture.width,picture.height))
  c.width=Math.floor(picture.width*ratio);c.height=Math.floor(picture.height*ratio)
  c.getContext('2d').drawImage(picture,0,0,c.width,c.height)
  const entry={url:c.toDataURL('image/webp',.86),date:new Date().toLocaleDateString('zh-CN'),season:almanac.name}
  album[s.id]=entry
  try{localStorage.setItem(prefix+s.id,JSON.stringify(entry));return true}catch{return false}
 }
 function print(s,url,note){
  $('shotList').hidden=true;$('printShot').hidden=false
  $('filmTitle').textContent=s?s.name:'自由摄影'
  const season=s?album[s.id]?.season:almanac.name
  $('rollCount').textContent=(season?season+' · ':'')+hours[s?s.mode:lightRig.mode]
  $('exposure').src=url
  $('photoStory').textContent=note
  $('saveShot').onclick=()=>{
   const a=document.createElement('a')
   a.href=url;a.download='飞入夏山 · '+$('filmTitle').textContent+' · '+Date.now()+'.'+url.slice(11,url.indexOf(';'))
   a.click()
  }
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
 }
 function take(){
  if(!active||panel.open)return
  renderer.render(scene,camera)
  evaluate()
  const url=renderer.domElement.toDataURL('image/png')
  let note='本张为自由摄影，点击「保存照片」即可下载。'
  if(lock){
   const saved=record(lock)
   note=saved?(total()===scenes.length?'九景已集齐。夏山的三种光线，都留在了你的手记里。':'已收进追光手记　·　'+total()+' / 9'):'本次会话已收录，浏览器存储不足，请下载照片。'
   count();chime()
  }
  releaseInput();print(lock,url,note)
 }
 function book(){
  if(!active)return
  releaseInput()
  $('filmTitle').textContent='追光手记'
  $('rollCount').textContent=total()+' / 9'
  $('shotList').hidden=false;$('printShot').hidden=true
  $('subjectGrid').innerHTML=scenes.map((s,i)=>{
   const shot=album[s.id]
   return '<article class="'+(shot?'collected':'')+'"><button class="negative '+(shot?'':'empty')+'" data-index="'+i+'" aria-label="'+(shot?'查看':'前往')+s.name+'"><img alt="" src="'+(shot?shot.url:'shot-'+s.id+'.webp')+'"><span>'+icons[s.mode]+hours[s.mode]+'</span><i>'+(shot?'✓':'0'+(i+1))+'</i></button><div><strong>'+s.name+'</strong><button class="takeMe" data-index="'+i+'">'+(shot?'重拍':'前往')+'</button></div></article>'
  }).join('')
  $('savePrint').hidden=total()!==scenes.length
  $('fieldHelp').textContent=total()===scenes.length?'九景已集齐，可以把自己的作品印成一张海报。':'选择取景地，纸飞机会带你前往。手记保留每处最新一张，拍齐九景可以下载海报。'
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
 }
 // A contact sheet is composed solely from the player's nine exposures.
 $('savePrint').onclick=async()=>{
  if(total()!==scenes.length)return
  const out=document.createElement('canvas'),p=out.getContext('2d')
  const pics=await Promise.all(scenes.map(async s=>{
   const img=new Image()
   img.src=album[s.id].url
   await img.decode();return img
  }))
  const tall=pics.filter(im=>im.width<im.height).length>4
  const w=tall?480:724,h=tall?647:462,margin=90,gap=28
  out.width=2*margin+3*w+2*gap
  out.height=3*(h+117)+370
  const side=out.width-margin,base=out.height-85
  p.fillStyle='#faf4df';p.fillRect(0,0,out.width,out.height)
  const print=(s,x,y,font,color,align='left')=>{
   p.font=font;p.fillStyle=color;p.textAlign=align;p.fillText(s,x,y)
  }
  const teal='#154349',rust='#a74726'
  print('S U M M E R   V A L L E Y     /     P H O T O   J O U R N A L',margin,89,'600 23px Georgia',rust)
  print('飞入夏山　·　追光手记',margin,204,'bold 83px SimSun,serif',teal)
  p.save();p.translate(side-79,144);p.rotate(-.16)
  for(const r of [74,81]){
   p.strokeStyle=rust;p.lineWidth=3;p.beginPath();p.arc(0,0,r,0,Math.PI*2);p.stroke()
  }
  print('夏 山',0,-9,'bold 30px SimSun,serif',rust,'center')
  print('09 / 09',0,33,'bold 29px Georgia',rust,'center')
  p.restore()
  pics.forEach((im,i)=>{
   const a=margin+(i%3)*(w+gap),b=272+Math.floor(i/3)*(h+117)
   const scale=Math.max(w/im.width,h/im.height)
   p.drawImage(im,(im.width-w/scale)/2,(im.height-h/scale)/2,w/scale,h/scale,a,b,w,h)
   print('0'+(i+1),a,b+h+54,'bold italic 33px Georgia',rust)
   print(scenes[i].name,a+60,b+h+55,'bold 33px SimSun,serif',teal)
   const season=album[scenes[i].id].season
   print((season?season+' · ':'')+hours[scenes[i].mode],a+w,b+h+52,'25px Microsoft YaHei,sans-serif',teal,'right')
  })
  p.fillStyle='#65827a';p.fillRect(margin,base-26,side-margin,2)
  print('晴昼　 /　 晚霞　 /　 星夜',margin,base+29,'26px Microsoft YaHei,sans-serif',teal)
  print(new Date().toLocaleDateString('sv-SE').replaceAll('-','.'),side,base+29,'bold 28px Georgia',rust,'right')
  const a=document.createElement('a')
  a.download='飞入夏山 · 我的九景海报.jpg';a.href=out.toDataURL('image/jpeg',.95);a.click()
 }
 $('subjectGrid').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const s=scenes[+b.dataset.index],shot=album[s.id]
  if(shot&&b.classList.contains('negative'))print(s,shot.url,'摄于 '+shot.date+'　·　追光手记')
  else depart(s)
 }
 function key(e){
  const k=e.key.toLowerCase()
  if(panel.open)return true
  if(phase!=='play'||drawer.open||airPost.opened||mailFlight.busy)return false
  if(k==='t'){if(!e.repeat)nextHour();return true}
  if(k==='c'&&!['aim','align'].includes(mailFlight.stage)){
   if(!e.repeat)active?leave():enter()
   return true
  }
  if(!active)return false
  if(k==='escape'){leave();return true}
  if(k===' '||k==='enter'){e.preventDefault();if(!e.repeat)take();return true}
  if(k==='m'){if(!e.repeat)book();return true}
  keys[k]=true
  return true
 }
 function init(){
  const el=renderer.domElement
  el.addEventListener('pointerdown',e=>{
   if(!active)return
   drag=[e.clientX,e.clientY,az,alt,e.pointerId]
   el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove',e=>{
   if(!active||!drag||e.pointerId!==drag[4])return
   const scale=fov()*.020/innerHeight
   az=drag[2]-(e.clientX-drag[0])*scale;alt=clamp(drag[3]+(e.clientY-drag[1])*scale,1.48)
  })
  el.addEventListener('lostpointercapture',()=>drag=null)
  el.addEventListener('wheel',e=>{
   if(!active)return
   e.preventDefault();lens.value=+lens.value-4*Math.sign(e.deltaY);labelZoom()
  },{passive:false})
  setHour(0,true)
 }
 lens.oninput=labelZoom
 $('cameraMode').onclick=()=>enter()
 $('leaveCamera').onclick=leave
 $('fieldBook').onclick=$('toRoll').onclick=book
 $('shutter').onclick=take
 $('closeFilm').onclick=$('retake').onclick=closeFilm
 panel.oncancel=e=>{e.preventDefault();closeFilm()}
 panel.onclick=e=>{if(e.target===panel)closeFilm()}
 return {init,key,enter,leave,position,evaluate,approachPhoto,setHour,indicate,depart,scenes,book,take,
  track:(id,items)=>tracked[id]=items,get active(){return active},get paused(){return panel.open},get match(){return lock?.id},get total(){return total()}}
})()
