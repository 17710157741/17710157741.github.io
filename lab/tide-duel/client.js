(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  let world;
  try {
    world = makeWorld($("world"));
  } catch (e) {
    $("failure").hidden = false;
    console.error(e);
    return;
  }
  const { input, fresh, bot, step, clamp } = Tide;
  const pub = document.documentElement.hasAttribute("data-lab") || location.protocol === "file:";
  let g = null,
    me = 0,
    user = input(),
    ai = input(),
    brain = null,
    solo = true,
    paused = false,
    mode = "home",
    zoom = false,
    socket = null,
    room = null,
    urls = [],
    lastTime = performance.now(),
    acc = 0,
    lastTurn = -1,
    drag = null,
    dirPointer = 0,
    networkTick = 0,
    pending = false,
    toast,
    deadline,
    prevPhase = "",
    lastFire = -1,
    lastRound = 0,
    difficulty = 1,
    opening = 0;
  const held = new Set();
  const canvas = $("scope"),
    ctx = canvas.getContext("2d");
  const btn = (id, label, style = "") =>
    '<button data-cmd="' + id + '" class="' + style + '">' + label + "</button>";
  const primary = (id, label) => btn(id, label, "main"),
    back = btn("home", "返回主菜单", "link");
  const text = (id, val) => {
    if ($(id).textContent !== String(val)) $(id).textContent = val;
  };
  function note(s) {
    clearTimeout(toast);
    text("msg", s);
    $("msg").hidden = false;
    toast = setTimeout(() => ($("msg").hidden = true), 2400);
  }
  function modal(title, content) {
    $("modal").hidden = false;
    $("card").innerHTML = "<h2>" + title + "</h2>" + content;
    $("card").scrollTop = 0;
  }
  function dismiss() {
    $("modal").hidden = true;
    $("card").replaceChildren();
  }
  function release() {
    drag = null;
    dirPointer = 0;
    held.clear();
    user.fire = false;
    user.dir = 0;
    pending = false;
    $("left").classList.remove("active");
    $("right").classList.remove("active");
  }
  function home() {
    if (socket) {
      const s = socket;
      socket = null;
      s.close();
    }
    clearTimeout(deadline);
    room = null;
    release();
    g = null;
    paused = false;
    dismiss();
    mode = "home";
    $("menu").hidden = false;
    $("game").hidden = true;
    $("msg").hidden = true;
  }
  $("guide").onclick = () =>
    modal(
      "交战规则",
      '<div class="help"><p><b>隔海轮攻</b>　两人各有 100 点生命。先给防守方 4 秒找掩体，随后射手有 14 秒和 3 发子弹。打中人或用完子弹就换边。</p><p><b>进攻</b>　拖动准星，轻点画面可对准该处。点右下角开火，左下角切换倍率。头部 74、躯干 45、四肢 28。墙和木箱会破碎，红油桶能炸伤附近的对手。</p><p><b>防守</b>　按住左右键或横向拖动，点趴下切换姿势。看到红线就换位！掩体损坏会保留。</p><p>电脑用方向键或 WASD，空格开火或趴下，Z 变倍，Esc 菜单。12 回合后生命高者胜。</p></div>' +
        primary("home", "明白了"),
    );
  $("solo").onclick = () =>
    modal(
      "对战电脑",
      "<p>选择对手的反应速度和射击精度</p>" +
        btn("bot0", "新兵 · 练习瞄准") +
        primary("bot1", "老兵 · 标准对决") +
        btn("bot2", "精英 · 快速反击") +
        back,
    );
  function chooseFirst(v) {
    difficulty = v;
    modal(
      "选择开局",
      "<p>每轮结束交换攻守，掩体不会复原。</p>" +
        primary("first", "先手 · 狙击") +
        btn("second", "后手 · 隐蔽") +
        back,
    );
  }
  function local(first = 0) {
    solo = true;
    me = 0;
    ai = input();
    brain = bot(1, difficulty);
    begin(fresh(first));
  }
  $("lan").onclick = () => {
    if (pub) {
      modal(
        "局域网真人对战",
        "<p>两台设备连入同一 Wi-Fi。用装有 Node.js 22 的 Windows 电脑下载并解压，双击「开始游戏.cmd」，保持窗口打开。</p><p>电脑中选择创建房间，另一位玩家用手机扫描房间二维码加入。</p>" +
          (location.protocol === "file:"
            ? "<p>双人版随完整游戏包提供。</p>"
            : '<a class="cta" download="Tide-Duel-LAN.zip" href="tide-lan.zip">下载双人版 ZIP</a>') +
          back,
      );
      return;
    }
    modal(
      "局域网真人对战",
      "<p>双方连接同一个 Wi-Fi，房主先选攻守。</p>" +
        primary("host", "创建房间") +
        btn("join", "加入房间") +
        back,
    );
  };
  function join(code) {
    if (!/^\d{4}$/.test(code)) {
      note("请输入四位房间号");
      return;
    }
    connect({ type: "join", code });
  }
  function send(m) {
    if (socket?.readyState === 1) socket.send(JSON.stringify(m));
  }
  function connect(packet) {
    if (socket) return;
    solo = false;
    modal("连接房间中…", back);
    const ws = (socket = new WebSocket("ws://" + location.host + "/play"));
    deadline = setTimeout(() => {
      if (socket === ws && !room) {
        home();
        note("连接超时，请检查主机地址");
      }
    }, 6500);
    ws.onopen = () => send(packet);
    ws.onclose = () => {
      if (socket === ws) {
        home();
        note("与主机的连接已断开");
      }
    };
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      const m = JSON.parse(e.data);
      if (m.type === "error") {
        home();
        note(m.message);
      }
      if (m.type === "left") note("对方已离开，可重新邀请");
      if (m.type === "lobby") {
        clearTimeout(deadline);
        room = m;
        me = room.role;
        if (room.ended && g?.outcome != null) finish();
        else lobby();
      }
      if (m.type === "start") {
        room.ready = room.opponent = false;
        begin(m.game);
      }
      if (m.type === "frame") {
        g = m.game;
        if (g.outcome !== null) {
          release();
          finish();
        } else syncPhase();
      }
    };
  }
  function lobby() {
    release();
    mode = "lobby";
    g = null;
    $("game").hidden = true;
    $("menu").hidden = false;
    const url = urls[0] + "/?room=" + room.code;
    const intro =
      '<div class="code">' +
      room.code +
      "</div><p>你先" +
      (me === 0 ? "狙击" : "隐蔽") +
      "　·　" +
      (room.connected ? (room.opponent ? "对手已准备" : "对手已加入") : "等待对方加入") +
      "</p>";
    modal(
      "房间号",
      intro +
        (room.connected
          ? primary("ready", room.ready ? "取消准备" : "准备对战") +
            (!room.ready && !room.opponent ? btn("swap", "交换先手") : "")
          : urls.length
            ? '<img class="qr" src="/qr/' +
              room.code +
              '" alt="扫码加入"><p>朋友扫码或用浏览器打开<br><a id="invite" href="' +
              url +
              '">' +
              url +
              "</a></p>" +
              btn("copy", "复制邀请链接")
            : "<p>未发现局域网地址，请检查网络。</p>") +
        btn("home", "离开房间", "link"),
    );
  }
  async function copy() {
    const link = $("invite").href;
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(link);
      else {
        const tmp = document.createElement("textarea");
        tmp.value = link;
        document.body.appendChild(tmp);
        tmp.select();
        const ok = document.execCommand("copy");
        tmp.remove();
        if (!ok) throw Error();
      }
      note("已复制邀请链接");
    } catch {
      note("请长按邀请链接复制");
    }
  }
  function begin(state) {
    release();
    mode = "playing";
    g = state;
    user = input();
    paused = false;
    lastTurn = -1;
    prevPhase = "";
    acc = 0;
    lastTime = performance.now();
    dismiss();
    $("game").hidden = false;
    $("menu").hidden = true;
    syncPhase();
    hud();
  }
  function canPlay() {
    return mode === "playing" && !paused && $("modal").hidden && g && g.outcome === null;
  }
  function shootMode() {
    return canPlay() && me === g.a && g.phase === "shoot";
  }
  function hiding() {
    return canPlay() && me !== g.a && g.phase !== "review";
  }
  function syncPhase() {
    if (lastTurn !== g.turn) {
      release();
      user = input();
      lastTurn = g.turn;
      zoom = false;
      lastFire = -1;
      lastRound = g.id;
    }
    if (prevPhase !== g.phase) {
      if (g.phase === "review") {
        release();
        user.low = false;
      }
      if (g.phase === "shoot" && me === g.a) {
        user.x = 0;
        user.y = 0.94;
      }
      prevPhase = g.phase;
    }
    if (g.id !== lastRound) {
      lastRound = g.id;
      pending = false;
    }
    if (pending && g.t - lastFire > 1.3) pending = false;
  }
  function pause() {
    if (mode !== "playing" || !g || g.outcome !== null) return;
    if (!$("modal").hidden) {
      resume();
      return;
    }
    release();
    paused = solo;
    if (!solo) transmit();
    modal(
      solo ? "对战暂停" : "退出房间？",
      "<p>" +
        (solo ? "空格开火或趴下，Z 切换倍率" : "双方仍在对战，打开菜单不会暂停计时。") +
        "</p>" +
        primary("resume", "继续对战") +
        (solo ? btn("restart", "重新开始") : "") +
        btn("home", "退出对局", "link"),
    );
  }
  function resume() {
    dismiss();
    paused = false;
    lastTime = performance.now();
  }
  $("pause").onclick = pause;
  function finish() {
    mode = "end";
    const win = g.outcome === me;
    modal(
      g.outcome === 2 ? "平局" : win ? "对战胜利" : "对战失利",
      "<p>第 " +
        g.turn +
        " 回合　·　剩余生命</p><div class='code'>" +
        g.players[me].hp +
        " ∶ " +
        g.players[1 - me].hp +
        "</div>" +
        (solo
          ? primary("restart", "再来一局") + btn("switch", "换先手再战")
          : "<p>" +
            (room.opponent ? "对手已准备" : "等待双方准备") +
            "</p>" +
            primary("ready", room.ready ? "取消准备" : "再来一局") +
            (!room.ready && !room.opponent ? btn("swap", "交换先手") : "")) +
        back,
    );
  }
  document.addEventListener("click", (e) => {
    const id = e.target.closest("[data-cmd]")?.dataset.cmd;
    if (!id) return;
    if (id.startsWith("bot")) return chooseFirst(+id.slice(-1));
    if (id === "first" || id === "second") {
      opening = Number(id === "second");
      local(opening);
    }
    if (id === "restart") local(opening);
    if (id === "switch") local((opening = 1 - opening));
    if (id === "resume") resume();
    if (id === "home") home();
    if (id === "host")
      modal("选择房主先手", primary("sniper", "先手 · 狙击") + btn("guard", "后手 · 隐蔽") + back);
    if (id === "sniper" || id === "guard") connect({ type: "host", role: id === "sniper" ? 0 : 1 });
    if (id === "join") {
      modal(
        "加入房间",
        '<input autocomplete="off" id="code" maxlength="4" placeholder="房间号" inputmode="numeric" aria-label="房间号">' +
          primary("enter", "确认加入") +
          back,
      );
      $("code").focus();
    }
    if (id === "enter") join($("code").value.trim());
    if (id === "copy") copy();
    if (id === "ready" || id === "swap") send({ type: id });
  });

  function transmit() {
    if (!g || solo) return;
    send({ ...user, type: "input", turn: g.turn });
    user.fire = false;
  }
  function aim(dx, dy) {
    const unit = world.aimScale(zoom);
    user.x = clamp(user.x - dx / unit, -7.7, 7.7);
    user.y = clamp(user.y - dy / unit, -0.35, 3.8);
  }
  function fire() {
    if (!shootMode() || g.cd > 0 || pending || g.t - lastFire < 0.15) return;
    user.fire = true;
    lastFire = g.t;
    pending = true;
    if (!solo) transmit();
  }
  function crouch() {
    if (!hiding()) return;
    user.low = !user.low;
    if (!solo) transmit();
  }
  function magnify() {
    if (shootMode()) zoom = !zoom;
  }
  $("fire").onclick = fire;
  $("low").onclick = crouch;
  $("zoom").onclick = magnify;
  for (const d of [-1, 1]) {
    const el = $(d === -1 ? "left" : "right");
    el.onpointerdown = (e) => {
      if (!hiding()) return;
      e.preventDefault();
      dirPointer = d;
      el.setPointerCapture(e.pointerId);
      el.classList.add("active");
    };
    el.onpointerup =
      el.onlostpointercapture =
      el.onpointercancel =
        () => {
          if (dirPointer === d) dirPointer = 0;
          el.classList.remove("active");
        };
  }
  const pad = $("pad");
  pad.onpointerdown = (e) => {
    if (!canPlay() || drag || (!shootMode() && !hiding())) return;
    if (e.button === 2) {
      magnify();
      return;
    }
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      move: false,
      dir: 0,
    };
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    const x = e.clientX,
      y = e.clientY;
    if (Math.hypot(x - drag.sx, y - drag.sy) > 5) drag.move = true;
    if (shootMode() && drag.move) {
      aim((x - drag.x) * 1.1, (y - drag.y) * 1.1);
      drag.x = x;
      drag.y = y;
    }
    if (hiding()) {
      drag.dir = clamp((x - drag.sx) / 45, -1, 1);
      if (Math.abs(drag.dir) === 1) drag.sx = x - 45 * drag.dir;
    }
  };
  pad.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.move && shootMode()) aim(e.clientX - innerWidth * 0.5, e.clientY - innerHeight * 0.5);
    drag = null;
  };
  pad.onlostpointercapture = pad.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  pad.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("keydown", (e) => {
    if (e.target.id === "code" && e.code === "Enter") {
      join(e.target.value.trim());
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === "Escape" && !e.repeat) {
      if (mode === "playing") pause();
      else home();
      return;
    }
    if (!canPlay()) return;
    if (
      [
        "Space",
        "KeyA",
        "KeyD",
        "KeyW",
        "KeyS",
        "KeyZ",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(e.code)
    ) {
      e.preventDefault();
      held.add(e.code);
      if (e.repeat) return;
      if (e.code === "Space") {
        if (shootMode()) fire();
        else crouch();
      }
      if (e.code === "KeyZ") magnify();
    }
  });
  window.onkeyup = (e) => held.delete(e.code);
  window.onblur = () => {
    release();
    if (solo && canPlay()) pause();
    else if (!solo) transmit();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.onblur();
  });
  function control(dt) {
    const key = (a, b) => Number(held.has(a) || held.has(b));
    const dx = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
      dy = key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
    user.dir = hiding() ? dirPointer || dx || drag?.dir || 0 : 0;
    if (shootMode() && (dx || dy)) aim(dx * dt * 365, dy * dt * 270);
  }
  function optic() {
    const w = innerWidth,
      h = innerHeight,
      k = Math.min(2, devicePixelRatio),
      r = Math.min(w, h) * 0.476;
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) {
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
    }
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    const arc = (radius, col, line) => {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = col;
      ctx.lineWidth = line;
      ctx.stroke();
    };
    const grad = ctx.createRadialGradient(0, 0, r * 0.57, 0, 0, r + 2);
    grad.addColorStop(0, "#0000");
    grad.addColorStop(0.72, "#08131d2b");
    grad.addColorStop(0.96, "#031222b8");
    grad.addColorStop(1, "#040b10fa");
    ctx.fillStyle = grad;
    ctx.fillRect(-w, -h, 2 * w, 2 * h);
    arc(r, "#030609", 7);
    arc(r + 4, "#636965", 1.3);
    arc(r - 4, "#fff8c14f", 1);
    ctx.fillStyle = "#101416";
    for (let j = 0; j < 4; j++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(6, -0.65, r - 8, 1.3);
      ctx.fillRect(0.62 * r, -2, 0.38 * r, 4);
      for (let i = 1; i <= 8; i++) {
        const q = i % 2 ? 3 : 6;
        ctx.fillRect(i * 0.067 * r, -q, 1.3, 2 * q);
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, 2 * Math.PI);
    ctx.fillStyle = "#fa3011";
    ctx.fill();
    ctx.fillStyle = "#08171dbb";
    ctx.fillRect(-72, r * 0.61, 144, 21);
    ctx.font = "bold 11px monospace";
    ctx.fillStyle = "#fce8b6";
    ctx.textAlign = "center";
    ctx.fillText(
      "36 M   /   " +
        (zoom ? "5×" : "2×") +
        "   /   " +
        (user.x > 0 ? "L" : "R") +
        Math.abs(user.x).toFixed(1),
      0,
      r * 0.61 + 14,
    );
    ctx.fillStyle = "#131f23bb";
    ctx.fillRect(-0.46 * r, -r * 0.68, 0.92 * r, 6);
    ctx.fillStyle = "#ffc249";
    let a = (-user.x / 7.7) * 0.4 * r;
    ctx.fillRect(a - 5, -r * 0.68 - 2, 10, 10);
  }
  const names = {
    head: "头部命中",
    body: "躯干命中",
    limb: "四肢命中",
    stone: "墙体破损",
    wood: "木箱击破",
    fuel: "油桶引爆",
    miss: "未命中",
  };
  let oldAmmo = -1;
  function hud() {
    const atk = g.a === me,
      hide = g.phase === "hide",
      shoot = g.phase === "shoot",
      review = !shoot && !hide;
    for (const [id, p] of [
      ["my", g.players[me]],
      ["foe", g.players[1 - me]],
    ]) {
      text(id + "Hp", p.hp);
      $(id + "Bar").style.width = p.hp + "%";
    }
    text("clock", Math.max(0, Math.ceil(g.left)).toString().padStart(2, "0"));
    text("turn", String(g.turn).padStart(2, "0") + " / 12");
    text(
      "phase",
      review
        ? "本轮结束"
        : hide
          ? atk
            ? "对手隐蔽中"
            : "寻找掩体"
          : atk
            ? "我方狙击"
            : "对手狙击",
    );
    if (oldAmmo !== g.ammo) {
      oldAmmo = g.ammo;
      $("ammo").innerHTML = "<i></i>".repeat(g.ammo) + '<i class="empty"></i>'.repeat(3 - g.ammo);
    }
    $("scope").hidden = !(shoot && atk);
    $("attack").hidden = $("scope").hidden;
    $("def").hidden = atk || review;
    $("fire").classList.toggle("cool", pending || g.cd > 0);
    text("zoom", zoom ? "5×" : "2×");
    $("low").classList.toggle("active", user.low);
    const poseLabel = $("low").querySelector("span"),
      poseName = user.low ? "起身" : "趴下";
    if (poseLabel.textContent !== poseName) poseLabel.textContent = poseName;
    if (shoot && atk) optic();
    const last = g.last,
      info = last ? names[last.hit] + (last.damage ? "  −" + last.damage : "") : "";
    $("ret").hidden = !(review || hide);
    text(
      "ret",
      hide
        ? Math.ceil(g.left)
        : review
          ? last?.damage
            ? info
            : !g.ammo
              ? "弹药用尽"
              : "时间到"
          : "",
    );
    text(
      "tip",
      review
        ? g.players[1 - g.a].hp <= 0 || g.turn === 12
          ? "对战结束"
          : "即将交换攻守"
        : atk
          ? hide
            ? "等待开镜　·　每轮三发"
            : g.cd > 0
              ? "重新上膛"
              : "拖动瞄准　点右下角开火"
          : hide
            ? "左右移动　找掩体"
            : "注意红线　及时躲避",
    );
    text("notice", last && g.t - last.t < 1 && !review ? info : "");
  }
  let lastRender = -1;
  function loop(ms) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.2, (ms - lastTime) / 1000));
    lastTime = ms;
    if (paused || document.hidden) return;
    if (mode === "playing") {
      control(dt);
      if (solo) {
        acc += dt;
        while (acc >= 1 / 60 && g.outcome === null) {
          brain(g, ai, 1 / 60);
          step(g, user, ai, 1 / 60);
          acc -= 1 / 60;
          syncPhase();
        }
        if (g.outcome !== null) {
          release();
          finish();
        }
      } else if (ms - networkTick > 29) {
        transmit();
        networkTick = ms;
      }
      hud();
    }
    if ((!g || mode === "end") && ms - lastRender < ($("modal").hidden ? 50 : 300)) return;
    lastRender = ms;
    world.render(g, me, user, ms / 1000, zoom);
  }
  if (!pub) {
    fetch("/lan")
      .then((r) => r.json())
      .then((data) => {
        urls = data;
        if (mode === "lobby") lobby();
      })
      .catch(() => {});
    const code = new URLSearchParams(location.search).get("room");
    if (/^\d{4}$/.test(code)) {
      modal(
        "加入 " + code + " 号房",
        '<input type="hidden" id="code" value="' +
          code +
          '">' +
          primary("enter", "加入对战") +
          back,
      );
      history.replaceState(null, "", "/");
    }
  }
  requestAnimationFrame(loop);
})();
