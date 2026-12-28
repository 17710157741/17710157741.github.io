const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const canEngage = (mode, targetMode) => mode === 'land' ? targetMode === 'air' || targetMode === 'land' : mode === targetMode
const canHit = (shot, targetMode) => shot.kind === 'shell' ? targetMode !== 'sea' : canEngage(shot.mode, targetMode)

function segmentDistance(point, start, end) {
  const dx = end.x - start.x, dy = end.y - start.y, dz = end.z - start.z
  const lengthSquared = dx * dx + dy * dy + dz * dz
  const t = lengthSquared ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy + (point.z - start.z) * dz) / lengthSquared, 0, 1) : 0
  return Math.hypot(point.x - start.x - dx * t, point.y - start.y - dy * t, point.z - start.z - dz * t)
}
const MODES = ['air', 'land', 'sea']
export const MODE_NAMES = { air: '空中 · 战机', land: '陆地 · 战车', sea: '水下 · 潜艇' }
export const seabedAt = (x, y) => -83 + Math.sin(x * 0.018) * 9 + Math.cos(y * 0.024) * 7 + Math.sin((x + y) * 0.041) * 4

export function createTridentSystem({ lead, groundAt, waterAt, sound }) {
  const input = { turn: 0, climb: 0, boost: false, lift: false, fire: false }
  const state = {
    mode: 'air', previous: 'air', morph: 1, hp: 100, energy: 100,
    speed: 72, score: 0, stage: 0, destroyed: 0, elapsed: 0,
    status: 'playing', message: '压低机头接近岛屿，接地后自动展开履带', messageTime: 8,
    weaponCooldown: 0, primaryCooldown: 0, gunPitch: 0.1, recoil: 0, lock: null, locks: 0, transitions: 0,
  }
  const targets = [], shots = [], effects = []
  const home = { x: lead().x, y: lead().y }
  let time = 0, gunDue = 0, secondaryDue = 0, immunity = 0, diveTime = 0
  let secondaryQueued = false

  function nearestSurface(water, x = home.x, y = home.y) {
    for (let radius = 30; radius < 700; radius += 18) {
      for (let n = 0; n < 32; n++) {
        const yaw = n * Math.PI / 16
        const px = x + Math.sin(yaw) * radius, py = y - Math.cos(yaw) * radius
        if (waterAt(px, py) !== water) continue
        if (waterAt(px + 16, py) !== water || waterAt(px - 16, py) !== water || waterAt(px, py + 16) !== water || waterAt(px, py - 16) !== water) continue
        return { x: px, y: py }
      }
    }
    return { x, y }
  }

  function spawnObjectives() {
    targets.length = 0
    for (let stage = 0; stage < 3; stage++) for (let i = 0; i < 3; i++) {
      const position = stage === 1 ? nearestSurface(false, home.x + (i - 1) * 125, home.y - 190)
        : stage === 2 ? nearestSurface(true, home.x + (i - 1) * 140, home.y + 120) : { x: home.x + (i - 1) * 120 + 100, y: home.y - 180 - i * 70 }
      const mode = MODES[stage]
      targets.push({ ...position, z: stage === 0 ? 65 + i * 10 : stage === 1 ? groundAt(position.x, position.y) + 5 : -30 - i * 8,
        mode, anchorX: position.x, anchorY: position.y, yaw: i, phase: i * 2.1,
        hp: 3, maxHp: 3, active: stage === 0, dead: false, attack: 3 + i, hit: 0, id: stage * 3 + i })
    }
  }

  function change(mode) {
    if (mode === state.mode) return
    state.previous = state.mode
    state.mode = mode
    state.morph = 0
    state.transitions++
    immunity = 0.65
    diveTime = mode === 'sea' ? 1.1 : 0
    const j = lead()
    j.trailLen = 0
    j.stunt = j.loop = -1
    effects.push({ x: j.x, y: j.y, z: j.z, t: 0, life: 0.7, kind: 'transform', size: 20 })
    state.message = { land: '战车自动前进 · 按 W / ↑ 起飞，S 减速。重炮可攻击高空目标', sea: '入水完成 · W 上浮 / S 下潜。鱼雷可锁定水下目标', air: '机翼展开 · 飞行模式就绪' }[mode]
    state.messageTime = 4
    sound(mode === 'sea' ? 'splash' : 'canopy')
  }

  function fire(secondary) {
    const j = lead(), target = state.lock
    const shell = state.mode === 'land'
    const torpedo = state.mode === 'sea'
    const kind = shell ? 'shell' : torpedo ? 'torpedo' : secondary ? 'missile' : 'bullet'
    let pitch = shell ? state.gunPitch : j.pitch
    let yaw = j.yaw
    const speed = shell ? (secondary ? 260 : 230) : torpedo ? (secondary ? 95 : 125) : secondary ? 220 : 330
    const muzzle = shell ? 8 + Math.cos(pitch) * 23 : torpedo ? 31 : 18
    const tube = torpedo ? (shots.filter(s => s.kind === 'torpedo').length & 1 ? -5 : 5) : 0
    const shot = { x: j.x + Math.sin(yaw) * muzzle + Math.cos(yaw) * tube,
      y: j.y - Math.cos(yaw) * muzzle + Math.sin(yaw) * tube,
      z: j.z + (shell ? 12.5 + Math.sin(pitch) * 23 : 2),
      speed, life: shell ? 7 : torpedo ? 9 : secondary ? 5 : 2.3, age: 0,
      friendly: true, mode: state.mode, kind, gravity: shell ? 28 : 0,
      homing: !shell && (secondary || torpedo) && target && state.locks > 0.55 ? target : null,
      damage: shell ? (secondary ? 7 : 4) : secondary ? 3 : torpedo ? 2 : 1,
      size: shell ? (secondary ? 8 : 6) : torpedo ? (secondary ? 4 : 3) : secondary ? 3 : 1.5,
      blastRadius: shell ? (secondary ? 58 : 40) : torpedo ? 25 : 0,
      trail: [], trailClock: 0 }
    const origin = { x: shot.x, y: shot.y, z: shot.z }
    if (shell || torpedo) {
      const clearance = shell ? 14 : 19
      shot.x += Math.sin(yaw) * Math.cos(pitch) * clearance
      shot.y -= Math.cos(yaw) * Math.cos(pitch) * clearance
      shot.z += Math.sin(pitch) * clearance
      shot.trail.push({ ...origin, age: 0 })
    }
    if (shell && target) {
      const flightTime = clamp(Math.hypot(target.x - shot.x, target.y - shot.y) / speed, 0.2, 5)
      const aim = target.mode === 'air' ? {
        x: target.anchorX + Math.sin((time + flightTime) * 0.32 + target.phase) * 30,
        y: target.anchorY + Math.cos((time + flightTime) * 0.32 + target.phase) * 30,
      } : target
      yaw = Math.atan2(aim.x - shot.x, -(aim.y - shot.y))
      shot.vx = (aim.x - shot.x) / flightTime
      shot.vy = (aim.y - shot.y) / flightTime
      shot.vz = (target.z - shot.z) / flightTime + shot.gravity * flightTime / 2
      pitch = Math.atan2(shot.vz, Math.hypot(shot.vx, shot.vy))
      state.gunPitch = pitch
    } else {
      shot.vx = Math.sin(yaw) * Math.cos(pitch) * speed
      shot.vy = -Math.cos(yaw) * Math.cos(pitch) * speed
      shot.vz = Math.sin(pitch) * speed
    }
    shots.push(shot)
    state.recoil = shell ? 1 : torpedo ? 0.35 : 0.12
    effects.push({ ...origin, t: 0, life: shell ? 0.24 : 0.12, kind: torpedo ? 'bubble' : 'muzzle', size: shell ? 15 : 4 })
    sound(shell ? 'blast' : torpedo || secondary ? 'missile' : 'gun')
  }

  function reset() {
    Object.assign(state, { hp: 100, energy: 100, stage: 0, score: 0, destroyed: 0, elapsed: 0,
      status: 'playing', mode: 'air', previous: 'air', morph: 1, transitions: 0, lock: null, locks: 0,
      weaponCooldown: 0, primaryCooldown: 0, gunPitch: 0.1, recoil: 0,
      message: '先清除空中无人机，再登陆岛屿、潜入深海', messageTime: 6 })
    Object.assign(lead(), { x: home.x, y: home.y, z: 70, yaw: 0.6, pitch: 0, roll: 0, yawRate: 0, vx: 0, vy: 0 })
    shots.length = effects.length = 0
    gunDue = secondaryDue = 0
    time = 0
    secondaryQueued = false
    diveTime = 0
    immunity = 2
    Object.assign(input, { turn: 0, climb: 0, boost: false, lift: false, fire: false })
    spawnObjectives()
  }

  function step(dt) {
    if (state.status !== 'playing') return
    time += dt
    state.elapsed += dt
    state.messageTime = Math.max(0, state.messageTime - dt)
    state.morph = Math.min(1, state.morph + dt / 0.8)
    immunity = Math.max(0, immunity - dt)
    gunDue = Math.max(0, gunDue - dt)
    secondaryDue = Math.max(0, secondaryDue - dt)
    state.weaponCooldown = secondaryDue / 2.8
    state.primaryCooldown = gunDue / (state.mode === 'land' ? 1.25 : state.mode === 'sea' ? 0.65 : 0.13)
    state.recoil = Math.max(0, state.recoil - dt * 5)
    const j = lead(), mode = state.mode
    const boosting = input.boost && state.energy > 0
    state.energy = clamp(state.energy + (boosting ? -22 : 13) * dt, 0, 100)
    const oldZ = j.z
    j.yawRate += (input.turn * (mode === 'air' ? 1.5 : 1.8) - j.yawRate) * Math.min(1, dt * 6)
    j.yaw += j.yawRate * dt
    j.roll += ((mode === 'air' ? j.yawRate * 0.42 : 0) - j.roll) * Math.min(1, dt * 5)
    let speed = mode === 'air' ? 72 : mode === 'sea' ? 40 : input.climb < 0 ? 16 : 42
    if (boosting) speed *= mode === 'air' ? 1.9 : 1.65
    const wantedPitch = mode === 'air' ? input.climb * 0.8 : mode === 'sea' ? input.climb * 0.5 : 0
    j.pitch += (wantedPitch - j.pitch) * Math.min(1, dt * 3)
    j.vx = Math.sin(j.yaw) * speed * Math.cos(j.pitch)
    j.vy = -Math.cos(j.yaw) * speed * Math.cos(j.pitch)
    j.x += j.vx * dt
    j.y += j.vy * dt
    const water = waterAt(j.x, j.y), ground = groundAt(j.x, j.y)
    if (mode === 'air') {
      j.z = Math.min(260, j.z + speed * Math.sin(j.pitch) * dt)
      if (immunity <= 0 && j.z < (water ? 0 : ground) + 5) {
        change(water ? 'sea' : 'land')
        j.z = water ? -3 : ground + 5
        j.pitch *= 0.4
      }
    } else if (mode === 'land') {
      j.z += (ground + 5 - j.z) * Math.min(1, dt * 12)
      if (input.climb > 0 || input.lift) { change('air'); j.z = ground + 22; j.pitch = 0.5 }
      else if (water && immunity <= 0) { change('sea'); j.z = -3 }
    } else {
      diveTime = Math.max(0, diveTime - dt)
      const verticalSpeed = diveTime > 0 ? -24 : input.lift ? 40 : input.climb * 27 - (j.z > -12 ? 13 : 0)
      j.z += verticalSpeed * dt
      j.z = Math.max(seabedAt(j.x, j.y) + 12, j.z)
      if (!water && immunity <= 0) { change('land'); j.z = ground + 5 }
      else if (j.z > 3 && immunity <= 0) { change('air'); j.z = 16; j.pitch = 0.55 }
    }
    state.speed = Math.abs(speed)
    state.rise = (j.z - oldZ) / dt
    let nearest = null, nearestDistance = Infinity
    for (const target of targets) {
      if (!target.active || target.dead || !canEngage(state.mode, target.mode)) continue
      const d = distance(target, j)
      const error = Math.abs(angle(Math.atan2(target.x - j.x, -(target.y - j.y)) - j.yaw))
      const range = state.mode === 'land' ? 1400 : 420
      if (d < range && error < (state.mode === 'land' ? 0.65 : 0.32) && d < nearestDistance) { nearest = target; nearestDistance = d }
    }
    state.locks = nearest === state.lock ? Math.min(1, state.locks + dt) : 0
    state.lock = nearest
    if (state.mode === 'land') {
      const aimPitch = nearest ? Math.atan2(nearest.z - j.z - 13, Math.hypot(nearest.x - j.x, nearest.y - j.y)) + 0.08 : 0.1
      state.gunPitch += (clamp(aimPitch, -0.15, 1.2) - state.gunPitch) * Math.min(1, dt * 6)
    }
    if (input.fire && gunDue <= 0) { fire(false); gunDue = state.mode === 'land' ? 1.25 : state.mode === 'sea' ? 0.65 : 0.13 }
    if (secondaryQueued && secondaryDue <= 0) { fire(true); secondaryDue = 2.8 }
    secondaryQueued = false

    for (const target of targets) {
      if (!target.active || target.dead) continue
      target.hit = Math.max(0, target.hit - dt)
      if (target.mode === 'air') {
        target.x = target.anchorX + Math.sin(time * 0.32 + target.phase) * 30
        target.y = target.anchorY + Math.cos(time * 0.32 + target.phase) * 30
        target.yaw = -time * 0.32 - target.phase
      }
      if (target.mode === 'sea') target.yaw += dt * 0.3
      target.attack -= dt
      const d = distance(j, target)
      if (canEngage(state.mode, target.mode) && target.attack <= 0 && d < 380) {
        const speed = target.mode === 'sea' ? 58 : 90
        shots.push({ x: target.x, y: target.y, z: target.z + 3,
          vx: (j.x - target.x) / d * speed, vy: (j.y - target.y) / d * speed,
          vz: (j.z - target.z) / d * speed, life: 6, age: 0, friendly: false,
          mode: target.mode, damage: 12, size: 2.5 })
        target.attack = 4.5
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i]
      shot.age += dt
      if (shot.homing && !shot.homing.dead) {
        const d = distance(shot.homing, shot) || 1
        const k = Math.min(1, dt * 7)
        shot.vx += ((shot.homing.x - shot.x) / d * shot.speed - shot.vx) * k
        shot.vy += ((shot.homing.y - shot.y) / d * shot.speed - shot.vy) * k
        shot.vz += ((shot.homing.z - shot.z) / d * shot.speed - shot.vz) * k
      }
      const previous = { x: shot.x, y: shot.y, z: shot.z }
      shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.z += shot.vz * dt
      shot.vz -= (shot.gravity || 0) * dt
      if (shot.kind === 'shell' || shot.kind === 'torpedo') {
        shot.trailClock -= dt
        if (shot.trailClock <= 0) {
          shot.trail.push({ ...previous, age: shot.age })
          shot.trailClock += shot.kind === 'torpedo' ? 0.065 : 0.04
        }
        const life = shot.kind === 'torpedo' ? 1.6 : 0.8
        while (shot.trail.length && shot.age - shot.trail[0].age > life) shot.trail.shift()
      }
      let hit = false
      if (shot.friendly) {
        for (const target of targets) {
          if (target.dead || !target.active || !canHit(shot, target.mode) || segmentDistance(target, previous, shot) > 22 + shot.size) continue
          hit = true
          for (const victim of targets) {
            if (victim.dead || !victim.active || !canHit(shot, victim.mode)) continue
            if (victim !== target && distance(victim, target) > (shot.blastRadius || 0)) continue
            victim.hp -= shot.damage; victim.hit = 0.2
            if (victim.hp <= 0) {
              victim.dead = true; state.destroyed++; state.score += 300
              state.hp = Math.min(100, state.hp + 8)
              sound('explosion')
            } else sound('hit')
          }
          effects.push({ x: target.x, y: target.y, z: target.z, t: 0, life: 0.65, kind: shot.kind === 'torpedo' ? 'bubble' : 'hit', size: shot.blastRadius || 14 })
          break
        }
      } else if (canEngage(state.mode, shot.mode) && segmentDistance(j, previous, shot) < 14) {
        if (immunity <= 0) { state.hp -= shot.damage; immunity = 0.5; sound('hit') }
        hit = true
      }
      if (hit || shot.age > shot.life) shots.splice(i, 1)
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].t += dt
      if (effects[i].t > effects[i].life) effects.splice(i, 1)
    }
    if (state.hp <= 0) { state.hp = 0; state.status = 'lost'; sound('explosion') }
    if (targets.filter((t) => t.active).every((t) => t.dead)) {
      state.stage++
      if (state.stage >= 3) { state.status = 'won'; state.score += Math.max(0, 1200 - Math.round(state.elapsed)) }
      else {
        for (const t of targets) t.active = t.mode === MODES[state.stage]
        state.message = state.stage === 1 ? '空域清理完成。跟随橙色导航，降落岛屿摧毁炮台' : '岛屿清理完成。跟随蓝色导航，潜入海中摧毁无人潜艇'
        state.messageTime = 8
      }
    }
  }
  reset()
  return { state, input, targets, shots, effects, reset, step, waterAt, groundAt, nearestSurface,
    secondary() { secondaryQueued = true }, change,
    get objective() { return targets.find((t) => t.active && !t.dead) },
  }
}
