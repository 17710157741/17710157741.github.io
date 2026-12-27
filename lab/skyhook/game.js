"use strict";
const ui = {};
for (const id of [
  "turn",
  "range",
  "flash",
  "hint",
  "clock",
  "us",
  "them",
  "meter",
  "green",
  "stick",
  "action",
  "skill",
  "dialog",
  "pause",
  "resume",
  "restart",
  "sound",
])
  ui[id] = $("#" + id);
const mobile = matchMedia("(pointer:coarse)").matches;
let record = 0,
  muted = false,
  audio;
try {
  record = +localStorage.skyHookWins || 0;
  muted = localStorage.skyHookMuted === "1";
} catch {}
function soundState() {
  ui.sound.classList.toggle("off", muted);
  ui.sound.setAttribute("aria-pressed", String(!muted));
}
soundState();
function wake() {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
  } catch {}
}
function beep(from, to, duration, volume, type = "sine", delay = 0) {
  if (!audio || muted) return;
  let t = audio.currentTime + delay,
    g = audio.createGain(),
    o = audio.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + duration);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + duration + 0.01);
}
function burst(vol, time, freq) {
  if (!audio || muted) return;
  let buf = audio.createBuffer(1, Math.floor(audio.sampleRate * time), audio.sampleRate),
    a = buf.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2;
  let s = audio.createBufferSource(),
    g = audio.createGain(),
    f = audio.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(f).connect(g).connect(audio.destination);
  s.start();
}
function bounce() {
  beep(154, 49, 0.16, 0.29);
  burst(0.23, 0.095, 380);
}
function swish() {
  burst(0.54, 0.44, 5100);
  beep(740, 1100, 0.164, 0.075);
  beep(1000, 1650, 0.2, 0.08, "sine", 0.107);
}
ui.sound.onclick = () => {
  muted = !muted;
  soundState();
  wake();
  beep(660, 870, 0.14, 0.12);
  try {
    localStorage.skyHookMuted = muted ? "1" : "0";
  } catch {}
};
const me = V(),
  bot = V(),
  basket = V(0, 3.05, 0),
  tmp = V(),
  keys = new Set();
const dist = (a, b = basket) => Math.hypot(a.x - b.x, a.z - b.z);
let points,
  offense,
  mode,
  time = 0,
  remaining,
  phase,
  active,
  paused = false,
  charge,
  dash,
  lock,
  cool,
  side,
  hop,
  reach,
  shot,
  notice,
  netTime = 0,
  rimTime = 0,
  step,
  botStep,
  botGoal,
  botPlan,
  drive,
  delay,
  tries,
  blocks,
  dunks,
  steals,
  defTime,
  botHand,
  glide,
  oldYaw,
  roll = 0,
  showHint,
  stun,
  swat;
let touchId = null,
  joyX = 0,
  joyY = 0,
  actionId = null;
function setText(el, txt) {
  if (el.textContent !== txt) el.textContent = txt;
}
function say(msg, d = 1) {
  setText(ui.flash, msg);
  notice = d;
}
function held() {
  return mode === "play" && offense && charge >= 0;
}
function jump() {
  return Math.sin(PI * clamp(hop / 0.78));
}
function zone() {
  return dist(me) > 6.75 ? 2 : 1;
}
function canDunk() {
  return dist(me) < 2.13 && Math.abs(me.x) < 1.9;
}
function meter() {
  const x = (charge / 0.96) % 2;
  return x < 1 ? x : 2 - x;
}
function band() {
  return clamp(0.196 - 0.012 * dist(me) - (dist(me, bot) < 1.51 ? 0.024 : 0), 0.076, 0.17);
}
function clearControls() {
  look = null;
  keys.clear();
  joyX = joyY = 0;
  touchId = actionId = null;
  charge = -1;
  ui.stick.firstElementChild.style.transform = "";
}
function startTurn(mine, first = false) {
  clearControls();
  offense = mine;
  mode = "play";
  phase = 0;
  remaining = 14;
  charge = -1;
  dash = 0;
  cool = 0;
  lock = 0;
  hop = 0;
  reach = 0;
  drive = 0;
  glide = 0;
  step = 0;
  botStep = 0;
  stun = swat = 0;
  roll = 0;
  side = 1;
  active = !first;
  showHint = true;
  botHand = Math.random() > 0.5 ? 1 : -1;
  me.set(0, 0, mine ? 7.04 : 2.35);
  bot.set(mine ? -0.38 : 0, 0, mine ? 4.22 : 6.37);
  shot = null;
  oldYaw = mine ? 0 : PI;
  botPlan = Math.random();
  botGoal = botHand * (1.4 + Math.random() * 0.91);
  defTime = 1.6 + Math.random() * 1.25;
  if (first) notice = 0;
  else say(mine ? "我方进攻" : "轮到你防守", 0.88);
}
function reset() {
  points = [0, 0];
  tries = dunks = blocks = steals = 0;
  notice = 0;
  netTime = rimTime = 0;
  ui.dialog.hidden = true;
  paused = false;
  startTurn(true, true);
}
function pause(done = false) {
  if (paused) return;
  paused = true;
  clearControls();
  $("#label").textContent = "SKYHOOK　 /　 " + (done ? "FINAL" : "1 ON 1");
  $("h1").textContent = done
    ? (points[0] > points[1] ? "你赢了！" : "电脑获胜") + "　" + points.join(" : ")
    : "比赛暂停";
  $("#stat").textContent =
    "扣篮 " + dunks + "　封盖 " + blocks + "　抢断 " + steals + "　累计胜场 " + record;
  $("#guide").innerHTML =
    "<p>半场单挑，轮流进攻，每回合 14 秒。弧线外进球得 2 分，线内得 1 分，先得 7 分获胜。抢断或封盖直接获得球权。</p><p>摇杆或 WASD 移动，自动瞄准。拖动画面环顾，松手回正。按住投篮或空格，指针进绿区时松手。突破或 Shift 变向过人，进入篮下点扣篮。</p><p>防守时靠近持球人，看准举球时机点封盖或空格。对方运球时贴近按抢断或 Shift。按 P 暂停。</p>";
  ui.resume.textContent = done ? "再来一局" : "继续比赛";
  ui.restart.hidden = done;
  ui.dialog.hidden = false;
}
ui.pause.onclick = () => pause();
ui.resume.onclick = () => {
  if (mode === "end") reset();
  else {
    paused = false;
    ui.dialog.hidden = true;
  }
};
ui.restart.onclick = () => reset();
function finish(msg, delayTime = 1.28) {
  mode = "result";
  phase = 0;
  delay = delayTime;
  charge = -1;
  showHint = false;
  say(msg, delayTime);
}
function score(n, dunk) {
  points[offense ? 0 : 1] += n;
  if (dunk && offense) dunks++;
  netTime = 0.56;
  if (dunk) {
    rimTime = 0.45;
    bounce();
    burst(0.59, 0.28, 290);
  }
  swish();
  finish(
    (offense ? (dunk ? "暴扣！" : shot?.perfect ? "空心入网" : "命中") : "电脑命中") + "  +" + n,
    1.48,
  );
}
function actionDown() {
  if (paused || (mode !== "play" && mode !== "wind")) return;
  wake();
  active = true;
  showHint = false;
  look = null;
  if (offense) {
    if (charge >= 0) return;
    if (canDunk()) {
      mode = "dunk";
      phase = 0;
      dash = 0;
      shot = { from: me.clone(), side };
      beep(180, 580, 0.31, 0.077);
    } else charge = 0;
  } else if (!hop && !lock) {
    hop = 0.78;
    swat = 0.87;
    lock = 0.9;
    beep(170, 440, 0.24, 0.065);
  }
}
function actionUp() {
  if (!held() || paused) return;
  const timing = meter(),
    windowSize = band();
  const error = timing - 0.69,
    perfect = Math.abs(error) <= windowSize;
  shot = { n: zone(), perfect, error, side };
  mode = "release";
  phase = 0;
  charge = -1;
  dash = 0;
  showHint = false;
  if (!perfect) say(error < 0 ? "出手偏早" : "出手偏晚", 0.55);
}
function ability() {
  if (paused || mode !== "play" || cool > 0 || held() || hop) return;
  wake();
  active = true;
  showHint = false;
  if (offense) {
    side = -side;
    dash = 0.31;
    cool = 1.6;
    drive = Math.sign(joyX || +keys.has("KeyD") - keys.has("KeyA") || side);
    beep(900, 310, 0.15, 0.058, "triangle");
    burst(0.19, 0.16, 2200);
  } else {
    cool = 1.9;
    reach = 0.27;
    if (dist(me, bot) < 1.74 && stun <= 0 && phase > 0.74 && Math.abs(Math.sin(time * 8)) < 0.79) {
      steals++;
      shot = { snatch: true, from: ball.position.clone() };
      finish("抢断成功！");
      burst(0.5, 0.2, 600);
    } else {
      say(dist(me, bot) < 1.44 ? "没掏到球" : "再靠近一点", 0.58);
      stun = 0.34;
    }
  }
}
function stickMove(e) {
  if (touchId !== e.pointerId) return;
  const r = ui.stick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  const radius = r.width * 0.31,
    den = Math.max(radius, Math.hypot(x, y));
  joyX = x / den;
  joyY = y / den;
  ui.stick.firstElementChild.style.transform =
    "translate(" + joyX * radius + "px," + joyY * radius + "px)";
}
ui.stick.onpointerdown = (e) => {
  if (touchId != null || paused) return;
  wake();
  active = true;
  touchId = e.pointerId;
  ui.stick.setPointerCapture(touchId);
  stickMove(e);
};
ui.stick.onpointermove = stickMove;
ui.stick.onpointerup =
  ui.stick.onlostpointercapture =
  ui.stick.onpointercancel =
    (e) => {
      if (e.pointerId === touchId) {
        touchId = null;
        joyX = joyY = 0;
        ui.stick.firstElementChild.style.transform = "";
      }
    };
ui.action.onpointerdown = (e) => {
  if (actionId !== null) return;
  actionId = e.pointerId;
  ui.action.setPointerCapture(actionId);
  actionDown();
};
ui.action.onpointerup = (e) => {
  if (actionId === e.pointerId) {
    actionId = null;
    actionUp();
  }
};
ui.action.onpointercancel = ui.action.onlostpointercapture = (e) => {
  if (actionId === e.pointerId) {
    actionId = null;
    charge = -1;
  }
};
ui.skill.onpointerdown = ability;
let look = null,
  yawOffset = 0,
  pitchOffset = 0;
const surface = $("#view");
surface.onpointerdown = (e) => {
  if (paused || look || mode !== "play" || held()) return;
  look = { x: e.clientX, y: e.clientY, id: e.pointerId };
  surface.setPointerCapture(e.pointerId);
};
surface.onpointermove = (e) => {
  if (look?.id !== e.pointerId) return;
  yawOffset = clamp(((look.x - e.clientX) / innerWidth) * 1.72, -1.23, 1.23);
  pitchOffset = clamp(((e.clientY - look.y) / innerHeight) * 1.88, -1.07, 0.58);
};
surface.onpointerup =
  surface.onpointercancel =
  surface.onlostpointercapture =
    (e) => {
      if (look?.id === e.pointerId) look = null;
    };
addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  if (intro) {
    if (["Space", "Enter", "Escape", "KeyW", "KeyS", "KeyD", "KeyA"].includes(e.code)) {
      wake();
      endIntro();
      e.preventDefault();
    }
    return;
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    if (!paused) pause();
    else if (mode !== "end") ui.resume.click();
    return;
  }
  if (paused) return;
  keys.add(e.code);
  if (/^Key[WASD]$|^Arrow/.test(e.code)) {
    wake();
    active = true;
  }
  if (e.code === "Space") actionDown();
  if (e.code.startsWith("Shift")) ability();
});
addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Space") actionUp();
});
addEventListener("blur", () => {
  if (active && !paused) pause();
  else clearControls();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && active) pause();
});
function approach(v, x, z, speed) {
  let dx = x - v.x,
    dz = z - v.z,
    d = Math.hypot(dx, dz),
    t = Math.min(d, speed) / (d || 1);
  v.x += dx * t;
  v.z += dz * t;
  return d * t;
}
function boundary(v) {
  v.x = clamp(v.x, -6.8, 6.8);
  v.z = clamp(v.z, 0.79, 10.62);
}
function move(dt) {
  const key = (a, b) => +(keys.has(a) || keys.has(b));
  const x = joyX + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
    z = joyY + key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
  const speed = ((stun > 0 ? 1.32 : 4.15) * dt) / Math.max(1, Math.hypot(x, z));
  if ((mode === "play" && !held()) || mode === "wind") {
    const yaw = oldYaw,
      right = dash > 0 ? drive * 4.85 * dt : x * speed,
      forward = dash > 0 ? -7 * dt : z * speed;
    me.x += Math.cos(yaw) * right + Math.sin(yaw) * forward;
    me.z += Math.cos(yaw) * forward - Math.sin(yaw) * right;
    step += Math.hypot(right, forward) * 3.9;
    glide = mix(glide, clamp(Math.abs(x) + Math.abs(z)), 0.15);
    roll = mix(roll, clamp(-right * 1.6, -0.064, 0.064), 0.17);
    boundary(me);
  }
  let walked = 0;
  if (offense && mode === "play" && active) {
    let gap = dist(me);
    const follow = clamp(1 - 1.37 / gap, 0, 1);
    walked = approach(
      bot,
      me.x * follow + 0.26 * Math.sin(phase * 2),
      Math.max(2.42, me.z * follow),
      dt * (dash > 0 ? 0.48 : 2.48),
    );
  }
  if (!offense && mode === "play") {
    if (phase > 0.74) {
      let driveIn = botPlan < 0.49;
      let tx = phase < defTime ? botGoal : driveIn ? botGoal * 0.46 : -botGoal * 0.4;
      let tz = phase < defTime ? 5.39 : driveIn ? 1.55 : botPlan < 0.78 ? 4.95 : 7.13;
      walked = approach(bot, tx, tz, dt * (driveIn ? 2.45 : 1.88));
      if (phase > defTime + (driveIn ? 1.59 : 1.35) || remaining < 1.6) {
        mode = "wind";
        phase = 0;
        showHint = false;
        say("起跳封盖！", 0.7);
      }
    }
  }
  botStep += walked * 4.6;
  const gap = dist(me, bot);
  const clearance = offense ? 1.13 : 1.43;
  if (gap < clearance && gap > 0.001 && mode !== "dunk") {
    if (
      offense &&
      dash <= 0 &&
      phase > 0.7 &&
      bot.z > 2.32 &&
      bot.z < 2.56 &&
      Math.abs(me.x - bot.x) < 0.7
    )
      showHint = true;
    const push = (clearance - gap) / gap;
    if (!offense || dash <= 0) {
      me.x += (me.x - bot.x) * push;
      me.z += (me.z - bot.z) * push;
      boundary(me);
    } else {
      bot.x -= (me.x - bot.x) * push;
      bot.z -= (me.z - bot.z) * push;
    }
  }
}
function launch() {
  const from = ball.getWorldPosition(V());
  scene.attach(ball);
  let miss = !shot.perfect;
  const end = basket.clone();
  if (miss) {
    let a = shot.error < 0 ? 1 : -1;
    end.z += a * 0.205;
    end.x += 0.105 * shot.side;
  }
  const duration = 0.46 + dist(from, end) * 0.091;
  const v = end.clone().sub(from).divideScalar(duration);
  v.y += 4.905 * duration;
  Object.assign(shot, { from, end, v, duration });
  mode = "flight";
  phase = 0;
  burst(0.19, 0.155, 3800);
}
function airborne() {
  const { v, from, duration } = shot,
    t = Math.min(phase, duration);
  ball.position.copy(from).addScaledVector(v, t);
  ball.position.y -= 4.905 * t * t;
  ball.rotation.x -= 0.119;
  if (phase >= duration) {
    if (shot.perfect) score(shot.n, false);
    else {
      rimTime = 0.35;
      beep(388, 193, 0.312, 0.13, "triangle");
      burst(0.45, 0.16, 1300);
      finish("打铁了", 1.22);
    }
  }
}
function resolve(dt) {
  time += dt;
  phase += dt;
  notice -= dt;
  netTime = Math.max(0, netTime - dt);
  rimTime = Math.max(0, rimTime - dt);
  hop = Math.max(0, hop - dt);
  lock = Math.max(0, lock - dt);
  dash = Math.max(0, dash - dt);
  cool = Math.max(0, cool - dt);
  reach = Math.max(0, reach - dt);
  swat = Math.max(0, swat - dt);
  stun = Math.max(0, stun - dt);
  if (mode === "play") {
    if (!active) phase = 0;
    else remaining -= dt;
    if (remaining <= 0) {
      finish("进攻超时");
      return;
    }
    if (held()) {
      charge += dt;
      if (charge > 3.74) actionUp();
    }
    if (phase > 3.9) showHint = false;
    move(dt);
  } else if (mode === "wind") {
    move(dt);
    if (phase >= 0.78) {
      const gap = dist(me, bot);
      if (gap <= 2.18 && swat > 0 && swat < 0.835) {
        blocks++;
        burst(0.72, 0.19, 360);
        beep(149, 49, 0.18, 0.27);
        shot = { from: ball.position.clone(), blocked: true };
        finish("大帽！", 1.33);
      } else {
        const contested = gap < 1.77;
        shot = {
          n: dist(bot) > 6.75 ? 2 : 1,
          perfect: Math.random() < (contested ? 0.37 : dist(bot) < 3 ? 0.83 : 0.66),
          side: botHand,
          error: Math.random() - 0.5,
        };
        launch();
      }
    }
  } else if (mode === "release") {
    if (phase >= 0.195) launch();
  } else if (mode === "dunk") {
    let t = clamp(phase / 0.5);
    me.lerpVectors(shot.from, V(0, 0, 0.57), t * t * (3 - 2 * t));
    if (phase >= 0.51) {
      scene.attach(ball);
      ball.position.copy(basket);
      shot.end = basket.clone();
      shot.perfect = true;
      score(1, true);
    }
  } else if (mode === "flight") airborne();
  else if (mode === "result") {
    if (shot?.snatch) {
      let got = camera.localToWorld(V(0.16, -0.18, -0.67));
      ball.position.lerpVectors(shot.from, got, clamp(phase * 3.6));
    } else if (shot?.end) {
      let t = phase;
      ball.position.copy(shot.end);
      ball.position.y += shot.perfect ? -3 * t - 4.9 * t * t : 2 * t - 4.9 * t * t;
      ball.position.x += t * (shot.perfect ? 0.28 : 1.7);
      ball.position.z += t * (shot.perfect ? 0.22 : 1.18);
      if (ball.position.y < 0.12) {
        let v = shot.perfect ? -3 : 2;
        const land = (v + Math.sqrt(v * v + 19.6 * (3.05 - 0.12))) / 9.8;
        if (!shot.hitGround) {
          shot.hitGround = true;
          bounce();
        }
        let elapsed = t - land,
          speed = (9.8 * land - v) * 0.61;
        while (elapsed > (2 * speed) / 9.8 && speed > 0.18) {
          elapsed -= (2 * speed) / 9.8;
          speed *= 0.61;
        }
        ball.position.y = 0.12 + Math.max(0, elapsed * speed - 4.9 * elapsed * elapsed);
      }
    } else if (shot?.blocked) {
      ball.position.copy(shot.from).addScaledVector(V(3, 3.3, 1), phase);
      ball.position.y = Math.max(0.12, ball.position.y - phase * phase * 5);
    }
    if (phase > delay) {
      if (Math.max(...points) >= 7) {
        mode = "end";
        if (points[0] > points[1]) {
          record++;
          try {
            localStorage.skyHookWins = record;
          } catch {}
        }
        pause(true);
      } else startTurn(!offense);
    }
  }
}
function view(dt) {
  const dunk = mode === "dunk" || (mode === "result" && shot?.from && !shot.v && shot.end);
  const dunkClock = mode === "dunk" ? phase : phase + 0.51;
  const slam = dunk ? Math.sin(PI * clamp(dunkClock / 1.06)) : 0;
  const release =
    mode === "release"
      ? clamp(phase / 0.19)
      : mode === "flight" && offense
        ? 1 - clamp(phase / 0.52)
        : 0;
  const lift = held() ? clamp(charge * 2.7) * 0.67 : release;
  const leap =
    mode === "release"
      ? Math.sin(phase * 6) * 0.43
      : mode === "flight" && offense
        ? 0.397 * Math.cos(clamp(phase / 0.29) * PI * 0.5)
        : 0;
  const followRim = !offense && shot?.end && mode === "result";
  const targetYaw =
    offense || followRim ? Math.atan2(me.x, me.z) : Math.atan2(me.x - bot.x, me.z - bot.z);
  let diff = !offense && mode === "flight" ? 0 : targetYaw - oldYaw;
  oldYaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-13 * dt));
  const pos = camera.position;
  pos.set(me.x, EYE + slam * 0.99 + leap + jump() * 0.62 + Math.sin(step) * 0.025 * glide, me.z);
  let pitch = offense
    ? Math.atan2(2.07 - pos.y, Math.max(dist(me), 2.6)) - 0.054
    : Math.atan2(1.59 - pos.y, dist(me, bot));
  if (offense && dist(me) < 4.4) pitch += 0.39 * clamp((4.4 - dist(me)) / 3.42);
  if (!offense && mode === "wind") {
    const look = Math.atan2(ball.position.y - pos.y, Math.max(0.7, dist(me, ball.position)));
    pitch = mix(pitch, look + 0.095, clamp(phase / 0.59));
  }
  if (mode === "flight") {
    let focus = clamp(phase * 5) * clamp((shot.duration - phase) * 6);
    if (offense) pitch += focus * 0.331;
    else {
      let u = clamp(phase / shot.duration);
      const toRim = Math.atan2(me.x, me.z);
      let angle = toRim - oldYaw;
      const pan = clamp((u - 0.065) / 0.58);
      oldYaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * pan * 16));
      pitch =
        mix(pitch, Math.atan2(3.05 - pos.y, dist(me)), clamp(u * 3.2)) + 0.62 * Math.sin(PI * u);
    }
  }
  if (followRim) pitch = Math.atan2(3.05 - pos.y, dist(me));
  if (dunk) pitch = mix(pitch, 0.36 - 0.87 * clamp((dunkClock - 0.37) / 0.38), slam);
  if (!look || mode !== "play") {
    pitchOffset *= Math.exp(-dt * 12);
    yawOffset *= Math.exp(-dt * 12);
  }
  camera.rotation.set(pitch + pitchOffset, oldYaw - yawOffset, roll, "YXZ");
  camera.updateMatrixWorld();
  sky.position.copy(pos);
  let wind =
    mode === "wind"
      ? clamp(phase / 0.65)
      : !offense && mode === "flight"
        ? 1 - clamp(phase / 0.42)
        : 0;
  let contend = offense ? clamp((3.45 - dist(me, bot)) * 0.42 + 0.13 + lift * 0.61) : wind;
  let cpuUp = offense ? release * 0.345 : wind * 0.28;
  let face = offense ? Math.atan2(me.x - bot.x, me.z - bot.z) : Math.atan2(-bot.x, -bot.z);
  let drib = Math.sin(time * 8),
    wave = 1 - Math.abs(drib);
  pose(
    bot.x,
    bot.z,
    face,
    cpuUp,
    Math.sin(botStep) * 0.88,
    offense ? 0 : 1,
    contend,
    wave,
    botHand,
  );
  cpu.visible = !(dunk && dist(me, bot) < 0.88);
  let own = offense && (mode === "play" || mode === "release" || mode === "dunk");
  let cpuOwn = !offense && (mode === "play" || mode === "wind" || (mode === "result" && !shot));
  const f = Math.tan((camera.fov * PI) / 360),
    edge = Math.min(0.283, f * camera.aspect * 0.364);
  const dribble =
    active && mode === "play" && !held() ? Math.pow(1 - Math.abs(Math.sin(time * 5.36)), 1.24) : 0;
  let center = V(edge * side, -0.416 * f * 0.801 - 0.012 - 0.018 * wave, -0.801);
  if (Math.abs(pitchOffset) + Math.abs(yawOffset) > 0.005) {
    center
      .applyEuler(new T.Euler(pitch, oldYaw, roll, "YXZ"))
      .applyQuaternion(camera.quaternion.clone().invert());
  }
  const floorY = (0.12 - pos.y - 0.801 * Math.sin(pitch)) / Math.cos(pitch);
  center.y = mix(center.y, floorY, dribble);
  let gather = mode === "release" ? 0.67 + 0.33 * release : lift;
  center.lerp(V(0.079 * side, 0.146 * f, -0.683), gather);
  if (mode === "release") center.lerp(V(0.045 * side, 0.193 * f, -0.817), release);
  let power = offense ? gather : Math.max(jump(), reach * 2.79);
  if (own) {
    if (ball.parent !== camera) camera.add(ball);
    if (mode === "dunk") {
      const loc = camera.worldToLocal(V(0, 3.54 - clamp((phase - 0.39) / 0.12) * 0.49, 0));
      center
        .lerp(V(0.094 * side, 0.16, -0.76), clamp(phase / 0.23))
        .lerp(loc, clamp((phase - 0.19) / 0.29));
      power = clamp(phase / 0.3);
    }
    ball.position.copy(center);
    ball.rotation.set(0.13 + time * 0.32, 0.24 + time * 0.31, 0.31);
  } else if (cpuOwn) {
    if (ball.parent !== scene) scene.add(ball);
    ball.position
      .set(botHand * 0.42, 0.14 + Math.abs(drib) * 0.992, 0.403)
      .lerp(V(0, 2.119, 0.476), wind);
    ball.position.applyAxisAngle(axis, face).add(cpu.position);
    ball.rotation.x = time * 3;
  } else if (ball.parent !== scene) scene.attach(ball);
  let contact = null,
    weight = 0;
  if (!offense && (mode === "wind" || shot?.blocked) && swat > 0) {
    const target = camera.worldToLocal(ball.position.clone());
    if (target.z < -0.35) {
      contact = target;
      weight = clamp((0.9 - swat) * 6) * clamp(swat * 5);
      if (shot?.blocked) weight *= clamp(1 - phase * 8);
    }
  }
  if (shot?.snatch) hands(camera.worldToLocal(ball.position.clone()), 1, 1, 1, false);
  else
    hands(
      center,
      own ? 1 : 0,
      power,
      side,
      !offense,
      contact,
      weight,
      dribble,
      mode === "flight" && offense ? curve(release) : 0,
    );
  ballShadow.visible = !own;
  if (!own) {
    ballShadow.position.set(ball.position.x, 0.012, ball.position.z);
    ballShadow.material.opacity = clamp(1.23 - ball.position.y * 0.25);
  }
  net.scale.y = 1 + 0.44 * netTime * Math.sin(netTime * 15);
  net.rotation.z = netTime * 0.33 * Math.sin(netTime * 12);
  rim.position.y = 3.05 + 0.048 * rimTime * Math.sin(rimTime * 48);
  const beat = offense ? 5.36 : 8;
  if (
    active &&
    mode === "play" &&
    !held() &&
    Math.floor((time * beat) / PI) !== Math.floor(((time - dt) * beat) / PI)
  )
    bounce();
}
function posHeight() {
  return "视线 " + camera.position.y.toFixed(2) + " m";
}
function hud() {
  setText(ui.us, points[0]);
  setText(ui.them, points[1]);
  setText(ui.clock, Math.ceil(Math.max(0, remaining)).toString().padStart(2, "0"));
  ui.clock.style.color = remaining < 4 ? "#ff814a" : "white";
  setText(ui.turn, offense ? "进攻" : "防守");
  $("#status i").style.background = offense ? "var(--a)" : "var(--b)";
  const height = posHeight();
  setText(
    ui.range,
    mode === "dunk" || hop > 0 || mode === "release" || !active
      ? height
      : offense
        ? canDunk()
          ? "篮下"
          : zone() === 2
            ? "两分区"
            : "一分区"
        : "距离 " + dist(me, bot).toFixed(1) + " m",
  );
  setText(
    ui.action.firstElementChild,
    offense ? (canDunk() ? "扣篮" : held() ? "松手" : "投篮") : "封盖",
  );
  setText(ui.skill.firstElementChild, cool > 0 ? cool.toFixed(1) : offense ? "突破" : "抢断");
  ui.skill.classList.toggle("cool", cool > 0);
  ui.flash.style.opacity = clamp(notice * 6);
  ui.meter.hidden = !held();
  if (held()) {
    ui.green.style.left = (0.69 - band()) * 100 + "%";
    ui.green.style.width = 200 * band() + "%";
    ui.meter.lastElementChild.style.left = meter() * 100 + "%";
  }
  const check = offense && dist(me, bot) < 1.19 && me.z < 4.2;
  ui.hint.hidden = mode !== "play" || (!showHint && !check && !held() && !canDunk() && offense);
  setText(
    ui.hint,
    offense
      ? canDunk()
        ? "已到篮下 · 点按扣篮"
        : held()
          ? "指针进入绿区时松手"
          : check
            ? mobile
              ? "中路被挡 · 点突破变向"
              : "中路被挡 · 按 Shift 突破"
            : mobile
              ? "左侧摇杆移动 · 按住投篮，绿区松手"
              : "WASD 移动　·　按住空格，绿区松手"
      : dist(me, bot) > 2.18
        ? "向前贴近持球人"
        : "看准举球时机，起跳封盖",
  );
}
beginIntro();
let last = 0;
function frame(ms) {
  const impact =
    (mode === "dunk" && phase > 0.34) ||
    (mode === "wind" && phase > 0.6 && swat > 0.1 && dist(me, bot) <= 2.18) ||
    (mode === "result" && phase < 0.13 && (shot?.blocked || (shot?.end && !shot?.v)));
  const dt = (last ? Math.min(0.09, (ms - last) / 1000) : 0.016) * (impact ? 0.44 : 1);
  last = ms;
  if (intro) {
    introStart ??= ms;
    openingView((ms - introStart) / 1000);
    renderer.render(scene, camera);
  } else if (!paused) {
    resolve(dt);
    view(dt);
    hud();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
