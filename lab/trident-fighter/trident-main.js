
import { createScene, DEFAULT_PARAMS } from './scene.js?v=0.3.1'

import { createSound } from './sound.js?v=0.3.1'

import { MODE_NAMES } from './trident-system.js?v=0.3.1'

const $ = (id) => document.getElementById(id)
const sceneCanvas = $('scene'), sceneContext = sceneCanvas.getContext('2d')
const overlay = $('overlay'), context = overlay.getContext('2d')
const radar = $('radar').getContext('2d')
const params = { ...DEFAULT_PARAMS, trident: true, intro: false, enemies: 0, foeFire: false,
  wingmen: 0, weapons: false, crash: false, stunts: false, followPointer: false,
  view: 'chase', chaseDistance: 3, chaseAngle: 19, chaseSize: 0.19,
  altitude: 70, clouds: 0.3, bloom: 0.25, grain: 0.05, vignette: 0.2 }
const scene = createScene(params), game = scene.trident
const sound = createSound()
sound.setVolume(0.35)
sound.setRadio(false)
let started = false, paused = false, muted = false, lastTime = 0, frame = 0
let image, screenWidth = 0, screenHeight = 0
const keys = new Set()
const names = ['清除空中无人机', '登陆岛屿，摧毁炮台', '潜入深海，清除潜艇']
const weapons = { air: '机炮', land: '巨炮', sea: '鱼雷' }
const modeColors = { air: '#ffb264', land: '#b7dd7e', sea: '#80e5df' }

function resize() {
  screenWidth = innerWidth; screenHeight = innerHeight
  const ratio = Math.max(2, Math.ceil(screenWidth / 600))
  scene.resize(Math.round(screenWidth / ratio), Math.round(screenHeight / ratio))
  sceneCanvas.width = scene.width; sceneCanvas.height = scene.height
  overlay.width = screenWidth; overlay.height = screenHeight
  image = new ImageData(scene.width, scene.height)
}
addEventListener('resize', resize)
resize()

function clearInput() {
  keys.clear()
  Object.assign(game.input, { turn: 0, climb: 0, boost: false, lift: false, fire: false })
}
function start() {
  started = true; paused = false
  scene.restart(); clearInput()
  $('welcome').hidden = $('result').hidden = $('pause-panel').hidden = true
  $('hud').hidden = false
  $('game').focus()
  if (!muted) sound.unlock()
}
function pause(value = !paused) {
  if (!started || game.state.status !== 'playing') return
  paused = value; clearInput()
  $('pause-panel').hidden = !paused
  sound.pause(paused)
}
$('start').onclick = start
$('restart').onclick = start
$('restart-pause').onclick = start
$('resume').onclick = () => pause(false)
$('pause').onclick = () => pause()
$('help').onclick = () => pause(true)
$('view').onclick = () => { if (!paused) scene.toggleView() }
$('sound').onclick = () => {
  muted = !muted; sound.setOn(!muted)
  $('sound').textContent = `声音 ${muted ? '关' : '开'}`
  if (!muted) sound.unlock()
}

function keyDown(event) {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault()
  if (!started) { if (event.code === 'Enter') start(); return }
  if (event.repeat) return
  if (['KeyP','Escape','KeyH'].includes(event.code)) { pause(); return }
  if (paused || game.state.status !== 'playing') return
  if (!muted) sound.unlock()
  keys.add(event.code)
  if (event.code === 'KeyK') game.secondary()
  if (event.code === 'KeyC' || event.code === 'Space') scene.toggleView()
}
addEventListener('keydown', keyDown)
addEventListener('keyup', (event) => keys.delete(event.code))
addEventListener('blur', () => { if (started) pause(true) })
document.addEventListener('visibilitychange', () => { if (document.hidden && started) pause(true) })
sceneCanvas.addEventListener('contextmenu', (event) => event.preventDefault())
sceneCanvas.addEventListener('pointerdown', (event) => {
  if (!started || paused) return
  if (!muted) sound.unlock()
  if (event.button === 2) game.secondary()
  else keys.add('MouseFire')
  sceneCanvas.setPointerCapture(event.pointerId)
})
sceneCanvas.addEventListener('pointerup', () => keys.delete('MouseFire'))
sceneCanvas.addEventListener('pointercancel', () => keys.delete('MouseFire'))
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault(); button.setPointerCapture(event.pointerId)
    keyDown({ code: button.dataset.key, repeat: false, preventDefault() {} })
  })
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(name, () => keys.delete(button.dataset.key))
  }
}

function input() {
  const held = (...codes) => codes.some((code) => keys.has(code)) ? 1 : 0
  game.input.turn = held('KeyD','ArrowRight') - held('KeyA','ArrowLeft')
  game.input.climb = held('KeyW','ArrowUp') - held('KeyS','ArrowDown')
  game.input.boost = !!held('ShiftLeft','ShiftRight')
  game.input.lift = !!held('KeyE')
  game.input.fire = !!held('KeyJ','MouseFire')
}

function hud() {
  const state = game.state, mode = state.mode
  $('game').classList.toggle('cockpit-view', scene.camera.panel > 0.85)
  $('view').textContent = { chase: '跟随 C', cockpit: '舱内 C', top: '俯视 C' }[scene.view]
  document.documentElement.style.setProperty('--accent', modeColors[mode])
  $('mode').textContent = MODE_NAMES[mode]
  $('hull').textContent = Math.ceil(state.hp)
  $('energy').textContent = Math.round(state.energy)
  $('hull-fill').style.width = `${state.hp}%`
  $('energy-fill').style.width = `${state.energy}%`
  $('speed').textContent = String(Math.round(state.speed * 3.6)).padStart(3,'0')
  $('height').textContent = String(Math.round(Math.abs(scene.radar.me.z))).padStart(3,'0')
  $('height-label').textContent = mode === 'sea' ? '深度 M' : '高度 M'
  $('weapon').textContent = weapons[mode]
  $('cooldown').textContent = mode === 'land' && state.primaryCooldown > 0
    ? `巨炮装填 ${(state.primaryCooldown * 1.25).toFixed(1)}s`
    : state.weaponCooldown > 0 ? `装填 ${(state.weaponCooldown * 2.8).toFixed(1)}s`
      : mode === 'sea' ? '鱼雷就绪 K' : mode === 'land' ? '重炮就绪 K' : '导弹就绪 K'
  $('mission').textContent = names[Math.min(2,state.stage)]
  const active = game.targets.filter((t) => t.active)
  $('objective-count').textContent = `${active.filter((t) => t.dead).length} / 3`
  $('score').textContent = `${String(state.score).padStart(4,'0')} PT`
  for (const [i, step] of [...$('mission-progress').children].entries()) step.className = i < state.stage ? 'complete' : i === state.stage ? 'active' : ''
  $('notice').hidden = state.messageTime <= 0
  $('notice').textContent = state.message
  $('bottom-hint').textContent = mode === 'land' ? '自动前进 · W/↑ 起飞 · S 减速 · J 巨炮 · K 重型炮弹' : mode === 'sea' ? 'W/S 升潜 · A/D 转向 · E 冲出水面 · K 鱼雷' : 'W/S 升降 · A/D 转向 · Shift 加速 · J 射击 · K 导弹'
  if (state.status !== 'playing') {
    $('result').hidden = false
    $('result-title').textContent = state.status === 'won' ? '海陆空，全部肃清' : '载具失联'
    $('result-description').textContent = state.status === 'won'
      ? `击毁 ${state.destroyed} 个目标 · 自动变形 ${state.transitions} 次 · 行动用时 ${Math.round(state.elapsed)} 秒`
      : `已击毁 ${state.destroyed} 个目标。转向避开红色炮弹，用加速突破交火区域。`
    $('result-score').textContent = `${state.score} PT`
  }
}

function drawRadar() {
  const me = scene.radar.me, scale = 0.19
  radar.clearRect(0,0,180,180)
  for (let y = 0; y < 180; y += 6) for (let x = 0; x < 180; x += 6) {
    const wx = me.x + (x-90)/scale, wy = me.y + (y-90)/scale
    radar.fillStyle = game.waterAt(wx,wy) ? '#143a46' : '#50644e'
    radar.fillRect(x,y,6,6)
  }
  radar.strokeStyle = '#b4e3db33'; radar.lineWidth = 1
  for (const radius of [40,80]) { radar.beginPath(); radar.arc(90,90,radius,0,Math.PI*2); radar.stroke() }
  radar.beginPath();radar.moveTo(90,0);radar.lineTo(90,180);radar.moveTo(0,90);radar.lineTo(180,90);radar.stroke()
  for (const target of game.targets) {
    if (!target.active || target.dead) continue
    const x = 90 + (target.x-me.x)*scale, y = 90 + (target.y-me.y)*scale
    if (x < 4 || x > 176 || y < 4 || y > 176) continue
    radar.fillStyle = '#ff8063';radar.fillRect(x-2,y-2,5,5)
  }
  radar.save();radar.translate(90,90);radar.rotate(me.yaw)
  radar.fillStyle = '#e3f7ed';radar.beginPath();radar.moveTo(0,-6);radar.lineTo(-4,5);radar.lineTo(0,2);radar.lineTo(4,5);radar.closePath();radar.fill();radar.restore()
  radar.fillStyle = '#b4ded9';radar.font='9px sans-serif';radar.fillText('N',86,12)
}

function drawOverlay() {
  context.clearRect(0,0,screenWidth,screenHeight)
  if (!started || paused) return
  const me = scene.radar.me, state = game.state
  const cx = screenWidth / 2
  const cockpit = scene.camera.cockpit
  const cy = screenHeight * (0.5 * (1 - cockpit) + 0.34 * cockpit)
  context.strokeStyle = '#e0eddfaa';context.lineWidth = 1
  context.beginPath();context.moveTo(cx-13,cy);context.lineTo(cx-5,cy);context.moveTo(cx+5,cy);context.lineTo(cx+13,cy);context.moveTo(cx,cy-5);context.lineTo(cx,cy+5);context.stroke()
  for (const target of game.targets) {
    if (!target.active || target.dead || (target.mode === 'sea') !== (state.mode === 'sea')) continue
    const projected = scene.projectPoint(target.x,target.y,target.z)
    if (!projected) continue
    const x = projected.x / scene.width * screenWidth, y = projected.y / scene.height * screenHeight
    if (x < 5 || x > screenWidth-5 || y < 5 || y > screenHeight-5) continue
    if (cockpit > 0.8 && y > screenHeight * (state.mode === 'sea' ? 0.72 : 0.6)) continue
    const size = Math.max(14,Math.min(65,projected.scale*20*screenWidth/scene.width))
    const locked = state.lock === target && state.locks > 0.55
    context.strokeStyle = locked ? '#ff634f' : '#f8cc77bb'
    context.setLineDash(locked ? [] : [5,7]);context.strokeRect(x-size,y-size,size*2,size*2);context.setLineDash([])
    context.fillStyle = locked ? '#ff8b79' : '#ffe0a6';context.font='10px sans-serif';context.textAlign='center'
    context.fillText(`${locked ? '已锁定 · K' : '目标'}  ${Math.round(Math.hypot(target.x-me.x,target.y-me.y))} m`,x,y-size-8)
  }
  const target = game.objective
  if (target) {
    const heading = Math.atan2(target.x-me.x,-(target.y-me.y))-me.yaw
    const error = Math.atan2(Math.sin(heading),Math.cos(heading))
    const x = cx + Math.max(-screenWidth*0.25,Math.min(screenWidth*0.25,error*screenWidth/3))
    context.fillStyle=modeColors[target.mode];context.textAlign='center';context.font='11px sans-serif'
    context.fillText(`${error < -0.15 ? '◀ ' : ''}${['空域','登陆点','潜航点'][Math.min(2,state.stage)]}  ${Math.round(Math.hypot(target.x-me.x,target.y-me.y))} m${error > 0.15 ? ' ▶' : ''}`,x,screenHeight-100)
    $('nav').textContent=`${error < 0 ? '左转' : '右转'} ${Math.round(Math.abs(error)*180/Math.PI)}° · ${target.mode === 'sea' ? '水下' : target.mode === 'land' ? '陆地' : '空中'}`
  }
  if (state.morph < 1) {
    context.fillStyle=`rgba(128,229,223,${(1-state.morph)*0.16})`;context.fillRect(0,0,screenWidth,screenHeight)
    context.fillStyle=modeColors[state.mode];context.textAlign='center';context.font='14px sans-serif'
    context.fillText('载具变形中',cx,screenHeight*0.73)
  }
}

function tick(now) {
  const dt = Math.min(0.05,(now-lastTime)/1000 || 0.016);lastTime=now
  if (started && !paused && game.state.status === 'playing') {
    input();scene.step(dt)
    sound.update(scene.audio)
    for (const event of scene.takeSounds()) sound.play(event)
  }
  image.data.set(scene.render());sceneContext.putImageData(image,0,0)
  if (started) {
    if (frame % 4 === 0) { hud();drawRadar() }
    drawOverlay()
  }
  frame++;requestAnimationFrame(tick)
}
$('loading').hidden=true
window.tridentGame={ scene, game, start, pause }
requestAnimationFrame(tick)
