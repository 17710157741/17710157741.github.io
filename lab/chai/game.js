"use strict";
const stock = [
  ["锻钢锤头", "每次重击的破坏力", 30, 5],
  ["防滑手套", "挥锤速度", 40, 4],
  ["冲击锤芯", "冲击范围", 65, 4],
  ["加长锤柄", "挥击距离", 35, 4],
];
const data = { cash: 0, order: 0, done: 0, items: [0, 0, 0, 0], muted: false };
try {
  const saved = JSON.parse(localStorage.chaiSave1 || "{}");
  // Preserve the active building when adding sites to the rotation.
  const previous = saved.siteCount || 5;
  if (previous < sites.length && saved.order>=previous && saved.site) {
    saved.order += (sites.length-previous)*Math.floor(saved.order/previous);
    saved.site.order = saved.order;
  }
  Object.assign(data, saved);
  data.siteCount = sites.length;
} catch {}
function save() {
  if (won) data.site = null;
  else if (stageNo === data.order)
    data.site = {
      order: stageNo,
      swings,
      wallet,
      holes: stage[4]>=6 ? bricks.map(b=>b.holes||0) : undefined,
      state: bricks.map((b) => (b.dead ? 0 : Math.max(1,Math.ceil(b.hp * 10000)))),
    };
  try {
    localStorage.chaiSave1 = JSON.stringify(data);
  } catch {}
}
function restore() {
  const s = data.site;
  if (!s || s.order !== stageNo || s.state?.length !== total) return;
  swings = s.swings;
  wallet = s.wallet;
  bricks.forEach((b, i) => {
    let hp = s.state[i] / 10000;
    if (!hp) unlink(b, false);
    else if (hp < b.hp - 0.0001) {
      b.hp = hp;
      if(s.holes?.[i])chipWall(b,b.p,0,s.holes[i]);else addCracks(b);
    }
  });
  fracture();
  if (remaining < total) checkIn = 0.05;
}
let paused = false,
  player = V(),
  heading = 0,
  pitch = 0,
  keys = {},
  hold = false,
  tap = false,
  action = null,
  walkTo = null,
  aim = null,
  drag = null,
  stick = null,
  moveX = 0,
  moveY = 0;
let bob = 0,
  speed = 0,
  clock = 0,
  shake = 0,
  punch = 0,
  freeze = 0,
  wallet = 0,
  flash = 0,
  scoreTime = 0,
  msgTime = 0,
  dirty = false,
  delay = 0,
  swings = 0,
  won = false;
const normal = V(0, 0, -1),
  centerRay = new T.Ray();
function notice(s, time = 1.6) {
  $("notice").textContent = s;
  msgTime = time;
}
function refresh() {
  $("money").textContent = data.cash;
  $("bar").style.width = (100 * (total - remaining)) / total + "%";
  $("pct").textContent = Math.floor((100 * (total - remaining)) / total) + "%";
  $("number").textContent = "工单 " + String(data.order + 1).padStart(2, "0");
  $("name").textContent = stage[0];
}
function earn(b) {
  const n = b.kind === "window" ? 1 : b.kind === "roof" ? 3 : 2;
  data.cash += n;
  wallet += n;
  dirty = true;
  flash += n;
  scoreTime = 1.08;
}
let audio,
  noiseBuffer,
  bus,
  thudTime = 0;
function wake() {
  if (data.muted) return;
  try {
    if (!audio) {
      audio = new AudioContext();
      loadShout();
      bus = audio.createDynamicsCompressor();
      bus.connect(audio.destination);
      noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      let a = noiseBuffer.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = 2 * random() - 1;
    }
    if (audio.state === "suspended") audio.resume();
  } catch {}
}
function snd(freq, end, volume, len, type = "noise", when = 0) {
  if (!audio || data.muted) return;
  let now = audio.currentTime + when,
    src,
    g = audio.createGain(),
    f;
  if (type === "noise") {
    src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    f = audio.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = 1.25;
    src.connect(f);
    f.connect(g);
  } else {
    src = audio.createOscillator();
    src.type = type;
    src.connect(g);
    f = src;
  }
  f.frequency.setValueAtTime(freq, now);
  f.frequency.exponentialRampToValueAtTime(end, now + len);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(volume, now + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, now + len);
  g.connect(bus);
  if (type === "noise") src.start(now, Math.random()*.32);
  else src.start(now);
  src.stop(now + len);
}
function soundImpact(kind, n) {
  const glassHit = kind === "window", stone = kind === "roof";
  const variation = .94 + Math.random()*.12;
  if (kind==="copper") {
    for (const [freq,level,time] of [[171,.21,.39],[423,.12,.28],[908,.066,.19],[1750,.043,.12]])
      snd(freq*variation,freq*variation*.993,level,time,"sine");
  }
  // Short contact transient, masonry vibration, then debris only when a block breaks.
  snd(glassHit ? 8100 : stone ? 4200 : 2950, 1100, .52, .064);
  snd((stone ? 510 : 760)*variation, 195, glassHit ? .28 : .95, .19);
  if (!glassHit) {
    snd((stone ? 107 : 138)*variation, stone ? 82 : 106, .34, .18, "sine");
    snd(238*variation, 207, .115, .105, "sine");
    snd(1820*variation, 1730, .042, .086, "sine");
  }
  for (let j=0;j<Math.min(9,n*2);j++) {
    const delay=.041+Math.random()*.3;
    snd(1190+Math.random()*2400,460,.127,.098,"noise",delay);
    if (glassHit) {
      const f=2350+Math.random()*4200;
      snd(f,f*.98,.045,.16,"sine",delay);
    }
  }
}
function rumble(n) {
  shake = Math.max(shake, Math.min(0.13, n * 0.004));
  snd(361, 75, Math.min(.62,.27 + n * .004), 1.55);
  for (let j = 0; j < Math.min(n, 12); j++)
    snd(990, 160, 0.25, 0.4, "noise", 0.2 + random() * 0.91);
}
function thud(v) {
  if (clock < thudTime) return;
  thudTime = clock + 0.075;
  snd(720, 104, 0.056 * v, 0.36);
  snd(102, 36, 0.028 * v, 0.21, "sine");
}
function resetInput() {
  keys = {};
  hold = tap = false;
  walkTo = drag = null;
  releaseStick();
  moveX = moveY = 0;
  $("stick").firstElementChild.style.transform = "";
}
let overview = 0;
function start() {
  aim = null;
  freeze = 0;
  generate(data.order);
  const portrait = innerWidth < innerHeight;
  player.set(portrait ? -2.4 : -4.98, 1.62, portrait ? 9 : 7.6);
  if (stage[4]===5) player.set(-2.4,1.62,12);
  if(stage[4]>=6)player.set(-.74,1.62,portrait?12:10);
  heading = Math.atan2(player.x, player.z - 0.33);
  speed = 0;
  pitch = 0.055;
  overview = stage[4]>=5 ? 3.35 : stage[2] > 1 ? 1.92 : 0;
  wallet = 0;
  flash = scoreTime = msgTime = 0;
  won = dirty = false;
  action = null;
  shake = punch = 0;
  $("pop").textContent = $("notice").textContent = "";
  swings = 0;
  restore();
  resetInput();
  refresh();
  closePanel();
}
function panel(html) {
  resetInput();
  paused = true;
  $("panel").innerHTML = html;
  $("shade").hidden = false;
}
function closePanel() {
  paused = false;
  $("shade").hidden = true;
}
function shop() {
  panel(
    '<div class="end"><h2>工具铺</h2><b><i class="coin"></i>　' +
      data.cash +
      "</b></div><p>升级永久保留，下一锤立即生效。</p>" +
      stock
        .map(([name, desc, base, max], i) => {
          const lv = data.items[i],
            price = Math.round(base * (1 + lv * 0.66) ** 2),
            full = lv === max;
          return (
            '<div class="row"><div>' +
            name +
            '　<small style="display:inline;color:#ffca58">Lv.' +
            (1 + lv) +
            "</small><small>" +
            desc +
            " +" +
            [39, 22, 18, 19][i] * lv +
            '%</small></div><button class="yellow" data-buy="' +
            i +
            '" ' +
            (full || price > data.cash ? "disabled" : "") +
            ">" +
            (full ? "已满级" : '<i class="coin"></i> ' + price) +
            "</button></div>"
          );
        })
        .join("") +
      '<button id="back" class="wide yellow">' +
      (won ? "返回结算" : "继续拆除") +
      "</button>",
  );
  $("panel")
    .querySelectorAll("[data-buy]")
    .forEach(
      (el, i) =>
        (el.onclick = () => {
          let price = Math.round(stock[i][2] * (1 + data.items[i] * 0.66) ** 2);
          if (data.cash < price || data.items[i] === stock[i][3]) return;
          data.cash -= price;
          data.items[i]++;
          save();
          refresh();
          wake();
          snd(780, 1560, 0.22, 0.21, "sine");
          shop();
        }),
    );
  $("back").onclick = () => (won ? summary() : closePanel());
}
function pause() {
  panel(
    '<div class="end"><h2>' +
      stage[0] +
      '</h2><small>施工暂停</small></div><p>拆掉 78% 的结构，剩余建筑将整体坍塌。先拆墙脚更容易引发连锁反应。</p><p>点墙面自动走近并挥锤，拖动画面转向。拖动底部摇杆移动，轻点锤子挥击，按住连续敲击。电脑可用 WASD 移动，空格挥锤，B 打开工具铺。</p><div class="row">本次获得　+' +
      wallet +
      '<button id="mute">音效　' +
      (data.muted ? "关" : "开") +
      '</button></div><button class="wide" id="voice">' +
      '更换「八十」录音</button><button class="wide" id="listen">试听「八十」</button>' +
      (shout && shout!==defaultShout ? '<button class="wide" id="resetVoice">恢复内置录音</button>' : '') +
      '<button class="wide" id="home">回到工地入口</button><button class="wide yellow" id="back">继续施工</button>',
  );
  bindVoice();
  $("home").onclick = () => {
    player.set(0, 1.62, 6.42);
    heading = 0;
    pitch = 0.05;
    closePanel();
  };
  $("mute").onclick = () => {
    data.muted = !data.muted;
    save();
    wake();
    pause();
  };
  $("back").onclick = closePanel;
}
function summary() {
  panel(
    "<small>工单 " +
      String(stageNo + 1).padStart(2, "0") +
      '　/　拆除完成</small><h2 style="margin:12px 0">' +
      stage[0] +
      ' · 已清场</h2><div class="row">回收收益<b>+' +
      wallet +
      '</b></div><div class="row">完工奖金<b>+' +
      stage[5] +
      "</b></div><p>共挥锤 " +
      swings +
      " 次，拆除 " +
      total +
      ' 块建材。</p><button class="wide" id="more">工具铺　·　余额 ' +
      data.cash +
      '</button><button class="wide yellow" id="next">下一工地　' +
      sites[data.order % sites.length][0] +
      " →</button>",
  );
  $("next").onclick = start;
  $("more").onclick = shop;
}
function trace(x = innerWidth / 2, y = innerHeight / 2) {
  const dir = V((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight, 0.5)
    .unproject(eye)
    .sub(eye.position)
    .normalize();
  centerRay.set(eye.position, dir);
  let point = V(),
    best = null;
  for (let b of grid.values()) {
    if (!centerRay.intersectBox(b.box, point)||throughHole(b,point)) continue;
    const dist = point.distanceTo(player);
    if (!best || dist < best.dist) best = { point: point.clone(), dist, b, direction: dir };
  }
  return best;
}
function reach() {
  return 2.26 + data.items[3] * 0.43;
}
function goTo(hit) {
  if (!hit) {
    notice("对准建筑，拖动画面转向");
    return;
  }
  if (hit.point.y > player.y + reach() - 0.09) {
    notice("先拆低处，让上层坍塌");
    return;
  }
  walkTo = { p: hit.point.clone(), t: 0, b: hit.b };
}
function movePlayer(dx, dz, dt) {
  if(stage[4]>=6){
    const x=clamp(player.x+dx,-18,18),z=clamp(player.z+dz,-18,18);
    if(walkHarbour(x,player.z,0))player.x=x;
    if(walkHarbour(player.x,z,0))player.z=z;
    walkHarbour(player.x,player.z,dt);
    return;
  }
  const giant = stage[4]===5;
  let nx = giant ? clamp(player.x+dx,-19,19) : clamp(player.x + dx, -7.07, 7.07),
    nz = giant ? clamp(player.z+dz,baseZ-19,18) : clamp(player.z + dz, -9.6, 10.5);
  function valid(x, z) {
    if (giant) {
      for (const b of grid.values()) if (!b.y && b.box.distanceToPoint(V(x,1,z))<.26) return false;
      return true;
    }
    if (x > 4.44 && x < 7.32 && z > -0.31 && z < 1.53) return false;
    if (x < -5.02 && z < 0.22 && z > -6.68) return false;
    for (let b of grid.values())
      if (b.y < 4 && Math.abs(b.p.x - x) < B * 0.5 + 0.256 && Math.abs(b.p.z - z) < B * 0.5 + 0.256)
        return false;
    return true;
  }
  if (valid(nx, player.z)) player.x = nx;
  if (valid(player.x, nz)) player.z = nz;
}
function controls(dt) {
  let x = moveX + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let z = moveY + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (x || z) walkTo = null;
  if (
    !x &&
    !z &&
    (tap || hold) &&
    !walkTo &&
    !action &&
    aim &&
    aim.dist > reach() &&
    !finished &&
    !drag
  ) {
    goTo(aim);
    tap = false;
  }
  if (walkTo) {
    const d = walkTo.p.clone().sub(player),
      flat = Math.hypot(d.x, d.z),
      k = sat(dt * 12);
    let goal = Math.atan2(-d.x, -d.z),
      ang = goal - heading;
    heading += Math.atan2(Math.sin(ang), Math.cos(ang)) * k;
    pitch += (Math.atan2(d.y, flat) - pitch) * k;
    walkTo.t += dt;
    if (walkTo.b.dead || walkTo.t > (stage[4]>=5 ? 13 : 4.5)) {
      walkTo = null;
      notice("换个角度试试");
    } else if (
      aim &&
      aim.dist <= reach() - 0.08 &&
      walkTo.t > 0.26 &&
      Math.abs(Math.sin(ang)) < 0.055 &&
      aim.b === walkTo.b
    ) {
      tap = true;
      walkTo = null;
    } else if (d.length() > reach() - 0.11) z = -1;
    else if (Math.abs(Math.sin(ang)) < 0.021 || walkTo.t > 0.28) {
      tap = true;
      walkTo = null;
    }
  }
  let k = (dt * 3.86) / Math.max(1, Math.hypot(x, z));
  const ox = player.x,
    oz = player.z;
  movePlayer(
    (x * Math.cos(heading) + z * Math.sin(heading)) * k,
    (-x * Math.sin(heading) + z * Math.cos(heading)) * k, dt,
  );
  if (walkTo && z === -1 && walkTo.t > 0.22 && Math.hypot(player.x - ox, player.z - oz) < 0.004) {
    walkTo = null;
    tap = true;
  }
  speed += (Math.min(1, Math.hypot(x, z)) - speed) * sat(dt * 11);
  bob += dt * 10 * speed;
}
function update(dt) {
  clock += dt;
  controls(dt);
  shake *= Math.exp(-dt * 11);
  punch *= Math.exp(-dt * 11);
  eye.position.copy(player);
  eye.position.y += Math.sin(bob) * 0.036 * speed;
  eye.rotation.set(
    pitch + punch + shake * (random() - 0.5),
    heading + shake * (random() - 0.5),
    shake * 0.6 * (random() - 0.5),
    "YXZ",
  );
  eye.updateMatrixWorld();
  sky.position.copy(player);
  aim = trace();
  if (!walkTo && (!aim || aim.dist > reach())) aim = assist(aim);
  $("stick").hidden = finished;
  $("reticle").classList.toggle("near", !!aim && aim.dist <= reach());
  if (!action && !walkTo && (tap || hold) && !finished) {
    tap = false;
    action = { u: 0, speed: (1 + data.items[1] * 0.22) / 0.86 };
    swings++;
    snd(860, 245, .16, .22 / action.speed, "noise", .36 / action.speed);
  }
  let wind = 0,
    slam = 0;
  if (action) {
    const u = (action.u += action.speed * dt);
    // The second syllable peaks about 0.33 seconds into the bundled take.
    const rate = Math.max(1, .33 * action.speed / .55);
    const lead = shout === defaultShout ? .33 / rate : .17;
    if (!action.called && u >= .55 - lead * action.speed) {
      action.called = true;
      callOut(rate);
    }
    wind = Math.sin(pi * .5 * sat(u / .39)) * (1-sat((u-.39)/.16)**2);
    slam = u < 0.41 ? 0 : u < 0.55 ? ((u - 0.41) / 0.14) ** 2 : (1 - sat((u - 0.55) / 0.45)) ** 2;
    if (u >= 0.55 && !action.hit) {
      action.hit = true;
      if (aim && aim.dist <= reach()) {
        strike(aim);
        shake = 0.076;
        punch = 0.044;
        freeze = 0.048;
      } else if (!finished) {
        snd(410, 92, 0.18, 0.23);
        if (!hold) notice("对准墙面再出锤", 0.85);
      }
    }
    if (u >= 1) action = null;
  }
  const a=eye.aspect, small=sat((.98-a)/.56);
  const reachBack=wind*(1-slam), lateral=Math.min(.71,a*(.333-.057*small));
  const scale=Math.min(1,1.15*a);
  tool.scale.setScalar(scale);
  head.scale.setScalar(1+data.items[0]*.018);
  tool.position.set(
    lateral*(1-slam+(.14-.29*small)*reachBack)+.084*scale*slam+speed*.009*Math.sin(bob*.5),
    (-.158-.039*small)*(1-slam)+.255*reachBack+.017*slam+.008*speed*Math.cos(bob)+.003*Math.sin(clock*2.35),
    -1.13+.14*reachBack-.22*slam);
  tool.rotation.set(-.86+.25*small+.38*reachBack+.41*slam,
    -.745-.21*reachBack-.36*slam,-.075-.19*reachBack+.09*slam,"YXZ");
  if (dirty) {
    refresh();
    save();
    dirty = false;
  }
  if ((msgTime -= dt) <= 0) $("notice").textContent = "";
  if (scoreTime > 0) {
    scoreTime -= dt;
    $("pop").textContent = "+ " + flash + "  金币";
    $("pop").style.opacity = sat(scoreTime * 3);
    $("pop").style.top = 36 + scoreTime * 6 + "%";
  } else {
    flash = 0;
    $("pop").textContent = "";
  }
  $("tips").textContent = finished
    ? "正在清场…"
    : walkTo
      ? "正在靠近"
      : stage[4]>=6 && swings<4 ? "沿楼梯上楼　·　击碎承重柱"
      : stage[4]===5 && swings<4 ? "铜像高 46.05 米　·　敲击长袍下摆"
      : !swings
        ? "拖动摇杆移动　·　轻点挥锤"
        : swings < 4
          ? "长按连击　·　滑动画面转向"
          : !aim && !action && !drag
            ? "拖动转向，寻找剩余墙体"
            : "";
  if (finished) {
    const c = 1 - sat(finishTime / (stage[4]===5 ? 5 : 2.8)) ** (stage[4]===5 ? 42 : 5);
    const tall = stage[4]===5 ? 7 : stage[2];
    eye.position.lerp(stage[4]>=6 ? V(-8,8,eye.aspect<.7?19:14) : stage[4]===5 ? V(-22,16,eye.aspect<.7?45:61) : V(-5, 3 + tall * 1.35, 7 + tall * 1.2), c);
    const target = stage[4]===5 ? V(-9, 4+18*sat((finishTime-2)/2), baseZ) : V(0, 0.64 * tall, -stage[1] * 0.32);
    const rot = eye.quaternion.clone();
    eye.lookAt(target);
    eye.quaternion.slerp(rot, 1 - c);
    tool.position.y -= c;
  }
  if (overview > 0) {
    if (walkTo || drag || hold || tap || action || moveX || moveY || speed > 0.01 || finished)
      overview = 0;
    else {
      overview = Math.max(0, overview - dt);
      const k = sat(overview / 1.26),
        smooth = k * k * (3 - 2 * k);
      eye.rotation.x += (stage[2] - 1) * 0.177 * smooth;
      eye.position.z += smooth * (stage[2] === 3 ? 1.7 : 0.6);
      eye.position.y += smooth * 0.46;
      if(stage[4]>=6){
        tool.position.y-=smooth;
        const distance=Math.max(13,8.35/(eye.aspect*Math.tan(eye.fov*pi/360)));
        eye.position.lerp(V(-distance*.39,2.65,distance),smooth);
        eye.rotation.y=eye.rotation.y*(1-smooth)-smooth*Math.atan2(distance*.39,distance+4);
        eye.rotation.x=eye.rotation.x*(1-smooth)+smooth*(stage[2]*storey/2-2.65)/(distance+4);
      }
      if (stage[4]===5) {
        tool.position.y -= smooth;
        eye.position.lerp(V(-6,9,eye.aspect<.7?30:56),smooth);
        eye.rotation.set(eye.rotation.x*(1-smooth)+smooth*(eye.aspect<.7?.286:.196),
          eye.rotation.y*(1-smooth)-smooth*(eye.aspect<.7?.16:.097),0,"YXZ");
      }
      eye.updateMatrixWorld();
    }
  }
  $("reticle").hidden = finished || overview > 0.1;
  if (finished && !won && (finishTime -= dt) <= 0) {
    won = true;
    data.order++;
    data.cash += stage[5];
    save();
    summary();
  }
}
function size() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio, Math.sqrt(1760000 / w / h)));
  renderer.setSize(w, h, false);
  eye.aspect = handView.aspect = w / h;
  eye.fov = clamp(64 / (w / h) ** 0.38, 53, 85);
  eye.updateProjectionMatrix();
  handView.updateProjectionMatrix();
}
function releaseStick(e) {
  if (!stick || (e && e.pointerId !== stick.id)) return;
  clearTimeout(stick.timer);
  if (e?.type === "pointerup" && stick.mode === "wait") tap = true;
  if (stick.mode === "hammer") hold = !!keys.Space;
  stick = null;
  moveX = moveY = 0;
  $("stick").classList.remove("moving", "pounding");
  $("hit").style.transform = "";
}
function steer(e) {
  if (!stick || stick.id !== e.pointerId) return;
  const x = e.clientX - stick.x,
    y = e.clientY - stick.y,
    r = Math.hypot(x, y);
  if (stick.mode !== "move") {
    if (r < stick.dead) return;
    clearTimeout(stick.timer);
    if (stick.mode === "hammer") hold = !!keys.Space;
    stick.mode = "move";
    walkTo = null;
    tap = false;
    $("stick").classList.remove("pounding");
    $("stick").classList.add("moving");
  }
  const f = sat((r - 5) / stick.limit) / Math.max(1, r);
  moveX = x * f;
  moveY = y * f;
  $("hit").style.transform =
    "translate(" + moveX * stick.limit + "px," + moveY * stick.limit + "px)";
}
function bind() {
  addEventListener("resize", size);
  $("world").oncontextmenu = (e) => e.preventDefault();
  $("world").onpointerdown = (e) => {
    if (paused) return;
    const previewTarget = overview > 0 ? trace(e.clientX, e.clientY) : null;
    wake();
    walkTo = null;
    drag = { previewTarget, id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0 };
    e.target.setPointerCapture(e.pointerId);
  };
  $("world").onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.dist += Math.hypot(dx, dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.dist < 5) return;
    heading -= (dx * 2.7) / Math.max(620, innerWidth);
    pitch = clamp(pitch - (dy * 1.76) / Math.max(innerHeight, 470), -1.25, 1.54);
  };
  $("world").onpointerup = (e) => {
    if (drag && e.pointerId === drag.id) {
      if (drag.dist < 7 && !finished) {
        let hit = drag.previewTarget || trace(e.clientX, e.clientY);
        if (drag.previewTarget && hit.point.y > player.y + reach() - 0.09) {
          const b = grid.get(key(hit.b.x, 2, hit.b.z));
          if (b) hit = { b, point: b.box.clampPoint(player, V()) };
        }
        goTo(hit);
      }
      drag = null;
    }
  };
  $("world").onpointercancel = () => (drag = null);
  const pad = $("stick");
  pad.oncontextmenu = (e) => e.preventDefault();
  pad.onpointerdown = (e) => {
    if (stick || paused || finished || e.button !== 0) return;
    wake();
    const r = pad.getBoundingClientRect(),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    const center = Math.hypot(e.clientX - cx, e.clientY - cy) < 0.316 * r.width;
    stick = {
      id: e.pointerId,
      x: center ? e.clientX : cx,
      y: center ? e.clientY : cy,
      limit: r.width * 0.31,
      dead: Math.max(9, r.width * 0.088),
      mode: "wait",
    };
    pad.setPointerCapture(stick.id);
    stick.timer = setTimeout(() => {
      if (stick?.mode !== "wait" || paused) return;
      stick.mode = "hammer";
      hold = tap = true;
      pad.classList.add("pounding");
    }, 240);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = releaseStick;
  pad.onclick = (e) => {
    if (e.detail === 0 && !paused && !finished) {
      wake();
      tap = true;
    }
  };
  $("shop").onclick = shop;
  $("job").onclick = pause;
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    wake();
    if (e.code === "Escape") {
      if (paused) $("back")?.click();
      else pause();
      return;
    }
    if (paused) return;
    keys[e.code] = true;
    if (e.code === "KeyB") shop();
    if (e.code === "Space") {
      e.preventDefault();
      hold = tap = true;
    }
  });
  addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "Space") hold = false;
  });
  addEventListener("blur", resetInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetInput();
  });
}
function render() {
  if (staticDirty) bake();
  breeze(clock);
  viewLighting(clock);
  renderer.clear();
  renderer.render(scene, eye);
  renderer.clearDepth();
  renderer.render(handScene, handView);
}
let last,
  acc = 0,
  ready = false;
function tick(dt) {
  if (paused) return;
  if (freeze > 0) {
    freeze -= dt;
    return;
  }
  acc += dt * (finished && stage[4]!==5 && finishTime > 1.3 ? 0.67 : 1);
  while (acc >= 1 / 60 && !paused) {
    acc -= 1 / 60;
    simulate(1 / 60);
    update(1 / 60);
    if (freeze > 0) {
      acc = 0;
      break;
    }
  }
}
function frame(t) {
  let dt = last ? Math.min((t - last) / 1000, 0.079) : 0.017;
  last = t;
  if (!paused && !document.hidden) {
    tick(dt);
    render();
  }
  requestAnimationFrame(frame);
}
async function init() {
  await R.init();
  size();
  bind();
  start();
  update(0);
  render();
  $("loading").hidden = true;
  ready = true;
  requestAnimationFrame(frame);
}
init().catch((e) => {
  console.error(e);
  $("loading").lastElementChild.textContent = "加载失败，请使用支持 WebGL 的浏览器";
});

function assist(direct) {
  const ray = new T.Ray(player, eye.getWorldDirection(V()));
  let best = direct,
    min = hold ? 1.36 : 0.77;
  for (let b of grid.values()) {
    if (b.p.distanceTo(player) > reach() + 0.37) continue;
    const target = b.box.clampPoint(ray.closestPointToPoint(b.p, V()), V());
    if(throughHole(b,target))continue;
    const offset = ray.distanceToPoint(target);
    const dist = player.distanceTo(target);
    if (dist <= reach() && offset < min && ray.direction.dot(target.clone().sub(player)) > 0.22) {
      min = offset;
      best = { b, point: target, direction: ray.direction, dist };
    }
  }
  return best;
}

