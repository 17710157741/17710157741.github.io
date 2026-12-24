import { fresh, bot, step, other, input, clamp, duration, edge, swipe } from "./game.js";
import { draw, worldX, touchPoint } from "./draw.js";
const $ = (id) => document.getElementById(id);
const lab = document.documentElement.hasAttribute("data-lab");
const opt = $("options"),
  arena = $("arena"),
  scene = $("scene"),
  panel = $("panel");
let role = "tofu",
  level = 1,
  lan = false,
  socket = null,
  room = null,
  game = null,
  b = input(),
  ai,
  paused = false,
  ending = 0,
  toastTimer,
  drag = null,
  queued = null,
  mode = "",
  addr = [],
  timer;
let muted = false,
  ctx;
const sound = {};
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
$("audio").innerHTML = icon("sound");
document.addEventListener("pointerdown", () => {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    for (const n of ["swing", "hit", "dash"])
      fetch(n + ".wav")
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => (sound[n] = decoded))
        .catch(() => {});
  }
  if (ctx.state === "suspended") ctx.resume();
});
function play(n) {
  if (!sound[n] || muted) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  gain.gain.value = 0.5;
  source.buffer = sound[n];
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}
$("audio").onclick = () => {
  muted = !muted;
  $("audio").innerHTML = icon(muted ? "mute" : "sound");
  $("audio").ariaLabel = muted ? "取消静音" : "静音";
  if (!muted) play("swing");
};
const name = (r) => (r === "tofu" ? "豆腐" : "厨师");
const button = (id, label, style = "btn") =>
  '<button class="' + style + '" data-id="' + id + '">' + label + "</button>";
const back = button("home", "‹ 返回主菜单", "link back");
function note(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2400);
}
function home() {
  if (socket) {
    const s = socket;
    socket = null;
    s.close();
  }
  panel.replaceChildren();
  clearTimeout(timer);
  room = game = null;
  paused = false;
  ending = 0;
  drag = null;
  $("modal").hidden = arena.hidden = true;
  $("menu").hidden = false;
  $("menu").className = "";
  mode = "home";
  opt.innerHTML =
    '<div class="brand">后厨大对决</div><h1>豆腐<span>快跑<small>!</small></span></h1>' +
    (lab
      ? button("solo", icon("robot") + "对战电脑", "btn primary") +
        button("download", icon("people") + "局域网双人版")
      : button("lan", icon("people") + "局域网双人", "btn primary") +
        button("solo", icon("robot") + "对战电脑")) +
    button("help", "ⓘ　玩法说明", "link");
}
function page(title, body) {
  $("menu").className = "sub";
  opt.innerHTML = '<div class="brand">豆腐快跑</div><h2>' + title + "</h2>" + body + back;
  opt.scrollTop = 0;
}
function choose() {
  mode = "choose";
  page(
    lan ? "选择房主角色" : "选择你的角色",
    (lan
      ? "<p>朋友加入后将扮演另一方</p>"
      : '<div class="chips">' +
        ["入门", "标准", "高手"].map((l, i) => button("level" + i, l, "difficulty")).join("") +
        "</div>") +
      button("tofu", "当豆腐 · 躲刀", "btn primary") +
      button("chef", "当厨师 · 切豆腐") +
      "<p>豆腐坚持 25 秒，剩余超过 20% 即胜。</p>",
  );
  opt
    .querySelectorAll(".difficulty")
    .forEach((el, i) => el.setAttribute("aria-pressed", String(level === i)));
}
function help() {
  page(
    "后厨生存指南",
    "<p><b>豆腐</b>　左右拖动或按 A / D 躲开刀气。按空格或点冲刺快速滑开。切中后保留较大的一块。</p><p><b>厨师</b>　在豆腐前划线，松手沿线切。轻点直切。点「双刀」再划线，同时切两刀。电脑可用方向键瞄准，1 / 2 / 3 选角度，J 出刀，空格双刀。</p><p>25 秒内将豆腐切到 20% 或以下，厨师胜。否则豆腐胜。</p>",
  );
}
function send(m) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(m));
}
function connect(msg) {
  if (socket) return;
  page("正在连接…", "");
  const s = (socket = new WebSocket("ws://" + location.host + "/play"));
  timer = setTimeout(() => {
    if (socket === s && !room) {
      home();
      note("无法连接，请检查主机地址");
    }
  }, 6500);
  s.onopen = () => send(msg);
  s.onclose = () => {
    if (s === socket) {
      home();
      note("与主机的连接已断开");
    }
  };
  s.onmessage = (e) => {
    if (s !== socket) return;
    const m = JSON.parse(e.data);
    if (m.type === "error") {
      home();
      note(m.message);
    }
    if (m.type === "left") note("对手已离开，可以重新邀请");
    if (m.type === "lobby") {
      clearTimeout(timer);
      room = m;
      role = m.role;
      if (m.ended && game?.outcome) {
        if (mode === "end") finish();
      } else lobby();
    }
    if (m.type === "start") begin(m.game);
    if (m.type === "frame") game = m.game;
  };
}
function lobby() {
  panel.replaceChildren();
  mode = "lobby";
  game = null;
  arena.hidden = true;
  $("menu").hidden = false;
  $("modal").hidden = true;

  page(
    '房间号 <strong class="code">' + room.code + "</strong>",
    "<p>你是" +
      name(role) +
      "　·　" +
      (room.connected ? "对方是" + name(other(role)) : "等待朋友加入") +
      "</p>" +
      (room.connected
        ? "<p>" +
          (room.opponent ? "对方已准备" : "对方尚未准备") +
          "</p>" +
          button("ready", room.ready ? "取消准备" : "准备开战", "btn primary") +
          (!room.ready && !room.opponent ? button("swap", "互换角色") : "")
        : (addr.length ? '<img class="qr" alt="扫码加入房间" src="/qr/' + room.code + '">' : "") +
          '<p>同一局域网扫码加入，或访问下方地址<br>选择「加入房间」输入房间号</p><span id="address"></span>' +
          button("copy", "复制邀请链接", "btn primary")),
  );
  if ($("address")) $("address").innerText = addr.join("\n") || "未找到局域网地址，请检查网络";
}
async function copy() {
  if (!addr.length) return note("未找到局域网地址");
  const url = addr[0] + "/?room=" + room.code;
  try {
    if (navigator.clipboard) await navigator.clipboard.writeText(url);
    else {
      const a = document.createElement("textarea");
      a.value = url;
      document.body.append(a);
      a.select();
      const ok = document.execCommand("copy");
      a.remove();
      if (!ok) throw Error();
    }
    note("已复制邀请链接");
  } catch {
    $("address").innerText = url;
    note("请长按地址复制");
  }
}
function join() {
  const code = $("number").value.trim();
  if (!/^\d{4}$/.test(code)) return note("请输入 4 位房间号");
  connect({ type: "join", code });
}
function startSolo() {
  ai = bot(other(role), level);
  begin(fresh());
}
function begin(g) {
  if (lan) {
    room.ready = false;
    room.opponent = false;
  }
  opt.replaceChildren();
  panel.replaceChildren();
  mode = "play";
  game = g;
  paused = false;
  ending = 0;
  b = input();
  drag = null;
  queued = null;
  $("menu").hidden = $("modal").hidden = true;
  arena.hidden = false;
  $("actions").innerHTML =
    (role === "tofu"
      ? '<div class="hint"><b>豆腐</b> 左右拖动躲刀 <span> A / D </span></div>'
      : '<div class="hint"><b>厨师</b><em id="prompt">划线切豆腐</em></div>') +
    '<button id="power" class="power"></button>';
  $("power").onpointerdown = (e) => {
    e.preventDefault();
    power();
  };
  $("power").onclick = (e) => {
    if (!e.detail) power();
  };
  lastFrame = performance.now();
  lastSlash = lastHit = lastBoost = -1;
}
function dialog(html) {
  panel.innerHTML = html;
  $("modal").hidden = false;
  panel.scrollTop = 0;
}
function quit() {
  if (!game || game.outcome) return;
  if (!lan) paused = true;
  resetInput();
  dialog(
    "<h2>" +
      (lan ? "退出房间？" : "已暂停") +
      "</h2>" +
      (lan ? "<p>联机对局仍在进行，退出后本局结束。</p>" : "") +
      button("resume", "继续游戏", "btn primary") +
      button("home", "退出对局"),
  );
}
function finish() {
  const win = role === game.outcome;
  dialog(
    '<div class="brand">' +
      name(role) +
      "视角 · " +
      (lan ? "双人对战" : "对战电脑") +
      "</div><h2>" +
      (win ? "你赢了！" : "惜败！") +
      "</h2><p>" +
      (game.outcome === "tofu" ? "豆腐成功冲出后厨！" : "厨师端上了豆腐汤！") +
      "<br>剩余 " +
      game.hp.toFixed(1) +
      "%　·　命中 " +
      game.hits +
      " / " +
      game.shots +
      " 刀</p>" +
      (lan && room.opponent ? "<p>对方已准备再战</p>" : "") +
      button(
        lan ? "ready" : "retry",
        lan ? (room.ready ? "取消准备" : "准备再战") : "再来一局",
        "btn primary",
      ) +
      (!lan || (!room.ready && !room.opponent) ? button("swap", "互换角色") : "") +
      button("home", "返回主菜单", "link"),
  );
}
$("leave").onclick = quit;
document.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const id = el.dataset.id;
  if (!id) return;
  if (id.startsWith("level")) {
    level = +id.at(-1);
    choose();
    return;
  }
  switch (id) {
    case "home":
      home();
      break;
    case "help":
      help();
      break;
    case "download":
      page(
        "局域网双人版",
        "<p>两台设备连上同一 Wi-Fi。用装有 Node.js 22 的 Windows 电脑下载并解压，双击「开始游戏.cmd」，保持窗口打开。</p>" +
          "<p>在电脑弹出的游戏里创建房间，另一位玩家用手机扫描房间二维码加入。</p>" +
          '<a class="btn primary" href="tofu-lan.zip" download="TofuDuel-LAN.zip" style="border-radius:12px;text-decoration:none">下载双人版 ZIP</a>',
      );
      break;
    case "lan":
      lan = true;
      page(
        "局域网双人",
        "<p>两台设备连接同一局域网</p>" +
          button("host", "创建房间", "btn primary") +
          button("join", "加入房间"),
      );
      break;
    case "solo":
      lan = false;
      choose();
      break;
    case "host":
      choose();
      break;
    case "tofu":
    case "chef":
      role = id;
      lan ? connect({ type: "host", role }) : startSolo();
      break;
    case "join":
      page(
        "加入房间",
        '<input id="number" aria-label="房间号" inputmode="numeric" placeholder="4 位房间号" maxlength="4">' +
          button("enter", "确认加入", "btn primary"),
      );
      $("number").focus();
      break;
    case "enter":
      join();
      break;
    case "copy":
      copy();
      break;
    case "ready":
      send({ type: "ready" });
      break;
    case "swap":
      if (lan) send({ type: "swap" });
      else {
        role = other(role);
        startSolo();
      }
      break;
    case "retry":
      startSolo();
      break;
    case "resume":
      paused = false;
      $("modal").hidden = true;
      break;
  }
});
function active() {
  return game && !game.outcome && !paused && $("modal").hidden;
}
function sync() {
  if (lan && game) {
    const { aim, height, angle, dir, target, fire, special, dash } = b;
    send({ aim, height, angle, dir, target, fire, special, dash, type: "input" });
    b.fire = b.special = b.dash = false;
  }
}
function strike(special = !!b.armed) {
  if (!active() || game.time < 0 || (special && game.time < game.boost)) return;
  if (game.time < game.ready) {
    // A thumb can release slightly before the cooldown indicator reaches zero.
    if (game.ready - game.time <= 0.14)
      queued = { aim: b.aim, height: b.height, angle: b.angle, special };
    return;
  }
  b.special = special;
  b.fire = true;
  b.armed = false;
  b.preview = false;
  queued = null;
  sync();
}
function power(keyboard = false) {
  if (!active() || game.time < 0) return;
  if (role === "chef") {
    if (game.time < game.boost) return;
    if (keyboard) strike(true);
    else {
      b.armed = !b.armed;
      b.preview = b.armed || drag !== null;
    }
    return;
  }
  if (game.time < game.evade) return;
  b.dash = true;
  sync();
  if (lan) b.target = null;
}
function resetInput() {
  b.dir = 0;
  b.target = null;
  drag = null;
  queued = null;
  b.stroke = null;
  b.preview = false;
  b.fire = b.dash = b.special = false;
  sync();
}
scene.onpointerdown = (e) => {
  if (!active() || drag !== null) return;
  scene.setPointerCapture(e.pointerId);
  drag = e.pointerId;
  queued = null;
  if (role === "chef") {
    const { pt } = touchPoint(e.clientX, e.clientY);
    b.stroke = { from: pt, to: pt };
    b.preview = true;
  }
  track(e);
};
function track(e) {
  if (!active()) return;
  if (role === "chef") {
    if (drag === e.pointerId && b.stroke) {
      const { pt, unit } = touchPoint(e.clientX, e.clientY);
      b.stroke.to = pt;
      Object.assign(b, swipe(b.stroke.from, pt, unit));
    } else if (drag === null && e.pointerType === "mouse" && !queued) {
      b.aim = worldX(e.clientX);
      b.preview = true;
    }
  } else if (drag === e.pointerId) b.target = worldX(e.clientX);
}
scene.onpointermove = track;
scene.onpointerup = (e) => {
  if (e.pointerId !== drag) return;
  track(e);
  drag = null;
  b.stroke = null;
  if (role === "chef") {
    b.preview = false;
    strike();
  }
};
scene.onpointercancel = scene.onlostpointercapture = (e) => {
  if (e.pointerId === drag) resetInput();
};
scene.oncontextmenu = (e) => e.preventDefault();
window.onblur = () => {
  if (active()) {
    resetInput();
    if (!lan) quit();
  }
};
window.onkeydown = (e) => {
  if (e.key === "Enter" && e.target.id === "number") return join();
  if (e.key === "Escape" && active()) return quit();
  if (e.key === "Escape" && game && !game.outcome && !$("modal").hidden) {
    paused = false;
    $("modal").hidden = true;
    return;
  }
  if (!active() || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.code;
  if (["Space", "ArrowLeft", "ArrowRight"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === "Space") power(true);
  if (["KeyA", "ArrowLeft", "KeyD", "ArrowRight"].includes(k)) {
    b.target = null;
    b.dir = k === "KeyA" || k === "ArrowLeft" ? -1 : 1;
    sync();
  }
  if (role === "chef") {
    if (/^Digit[123]$/.test(k)) {
      b.angle = ((+k.at(-1) - 2) * Math.PI) / 4;
      b.height = 0;
      b.preview = true;
    }
    if (k === "KeyJ") strike();
  }
};
window.onkeyup = (e) => {
  if (
    (b.dir === 1 && ["KeyD", "ArrowRight"].includes(e.code)) ||
    (b.dir === -1 && ["KeyA", "ArrowLeft"].includes(e.code))
  ) {
    b.dir = 0;
    sync();
  }
};
let endWidth = 0,
  endHeight = 0,
  lastFrame = 0,
  lastSync = 0,
  lastHit = -1,
  lastSlash = -1,
  lastBoost = -1;
function labelFor(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}
function frame(ms) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (ms - lastFrame) / 1000);
  lastFrame = ms;
  if (!game || paused) return;
  if (mode === "end" && scene.clientWidth === endWidth && scene.clientHeight === endHeight) return;
  const g = game;
  if (!g.outcome) {
    if (role === "chef" && b.dir) {
      b.aim = clamp(b.aim + b.dir * dt * 5, -edge, edge);
      b.preview = true;
    }
    if (queued && g.time >= g.ready) {
      const command = queued;
      queued = null;
      Object.assign(b, command);
      strike(command.special);
    }
    if (lan) {
      if (ms - lastSync > 30) {
        sync();
        lastSync = ms;
      }
    } else
      while (dt > 0 && !g.outcome) {
        const h = Math.min(dt, 1 / 60),
          cpu = ai(g);
        step(g, role === "chef" ? b : cpu, role === "chef" ? cpu : b, h);
        dt -= h;
      }
  }
  if (g.attack && lastSlash !== g.shots) {
    play("swing");
    lastSlash = g.shots;
  }
  if (g.hits > 0 && lastHit !== g.hits) {
    play("hit");
    lastHit = g.hits;
  }
  if (g.dashEnd > 0 && lastBoost !== g.dashEnd) {
    play("dash");
    lastBoost = g.dashEnd;
  }
  const now = Math.max(0, g.time);
  labelFor("hp", "豆腐 " + g.hp.toFixed(1) + "%");
  $("fill").style.width = g.hp + "%";
  $("fill").style.background = g.hp < 40 ? "#ff8b4a" : "";
  labelFor("clock", "剩 " + Math.ceil(Math.max(0, duration - now)) + " 秒");
  const cd = (role === "chef" ? g.boost : g.evade) - now;
  const label = role === "chef" ? (b.armed ? "取消双刀" : "双刀") : "冲刺";
  labelFor("power", label + (cd > 0 ? " " + (Math.ceil(cd * 10) / 10).toFixed(1) : ""));
  $("power").classList.toggle("cool", cd > 0);
  $("power").classList.toggle("armed", !!b.armed);
  if (role === "chef") {
    $("power").setAttribute("aria-pressed", String(!!b.armed));
    const wait = g.ready - now;
    labelFor(
      "prompt",
      wait > 0
        ? "收刀 " + (Math.ceil(wait * 10) / 10).toFixed(1) + " 秒"
        : b.stroke
          ? "松手出刀"
          : b.armed
            ? "划线使出双刀"
            : "划线切豆腐",
    );
  }
  const call =
    g.time < 0
      ? Math.ceil(-g.time) +
        "<small>" +
        (role === "chef" ? "厨师 · 沿任意角度划线出刀" : "你是豆腐 · 坚持 25 秒") +
        "</small>"
      : now < 0.46
        ? "开战！"
        : "";
  if ($("call").innerHTML !== call) $("call").innerHTML = call;
  if (g.outcome && !ending) {
    ending = ms;
    $("modal").hidden = true;
  }
  draw(g, b, role, ms / 1000, ending ? (ms - ending) / 1000 : 0);
  endWidth = scene.clientWidth;
  endHeight = scene.clientHeight;
  if (ending && ms - ending > 1550 && mode === "play") {
    mode = "end";
    finish();
  }
}
home();
if (!lab) {
  fetch("/lan")
    .then((r) => r.json())
    .then((list) => {
      addr = list;
      if (mode === "lobby") lobby();
    })
    .catch(() => {});
  const invite = new URLSearchParams(location.search).get("room");
  if (/^\d{4}$/.test(invite)) {
    lan = true;
    page(
      "加入 " + invite + " 号房",
      '<input type="hidden" id="number" value="' +
        invite +
        '">' +
        button("enter", "加入对战", "btn primary"),
    );
    history.replaceState(null, "", "/");
  }
}
requestAnimationFrame(frame);
