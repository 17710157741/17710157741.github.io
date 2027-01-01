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
    stickTouch = null,
    networkTick = 0,
    pending = false,
    toast,
    deadline,
    prevPhase = "",
    lastFire = -1,
    lastRound = 0,
    difficulty = 1,
    opening = 0,
    towerStart = false;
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
  let profile = { fixed: false, travel: 1, sensitivity: 1, cups: 0, cash: 0, mute: false, lens: false };
  const saveKey = "tide-duel-profile";
  let oldProfile;
  try {
    const p = (oldProfile = JSON.parse(localStorage.getItem(saveKey)));
    if (
      p &&
      Number.isSafeInteger(p.cash) &&
      p.cash >= 0 &&
      Number.isSafeInteger(p.cups) &&
      p.cups >= 0
    )
      profile = {
        fixed: p.fixed !== false,
        travel: [0, 1, 2].includes(p.travel) ? p.travel : 1,
        sensitivity: [0, 1, 2].includes(p.sensitivity) ? p.sensitivity : 1,
        cash: p.cash,
        cups: p.cups,
        mute: !!p.mute,
        lens: !!p.lens,
      };
  } catch {}
  function restoreGear(p) {
    profile.kit = Tide.loadout(p?.kit);
    profile.owned = Tide.skins
      .map((s, i) => i)
      .filter(
        (i) =>
          i === 0 ||
          (Array.isArray(p?.owned) && p.owned.includes(i)) ||
          (Tide.skins[i].cups && profile.cups >= Tide.skins[i].cups),
      );
    if (!profile.owned.includes(profile.kit.skin)) profile.kit.skin = 0;
  }
  restoreGear(oldProfile);
  let saveWarning = false;
  function account(persist = true) {
    for (const [i, s] of Tide.skins.entries())
      if (s.cups && profile.cups >= s.cups && !profile.owned.includes(i)) profile.owned.push(i);
    $("arsenal").classList.toggle(
      "affordable",
      Tide.gear.some(({ id }) => profile.cash >= Tide.prices[profile.kit[id]]),
    );
    text("rank", Tide.rank(profile.cups).name + " · " + profile.cups + " 杯");
    text("bank", "金币 " + profile.cash.toLocaleString("zh-CN"));
    text("sound", profile.mute ? "音效关" : "音效开");
    $("sound").setAttribute("aria-pressed", String(!profile.mute));
    if (!persist) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify(profile));
    } catch {
      if (!saveWarning) {
        saveWarning = true;
        note("浏览器存储不可用，进度仅在本次页面有效");
      }
    }
  }
  account();
  let context,
    buffers = {},
    playing = new Set(),
    paid = false,
    picked = -1,
    matched = false;
  async function enable() {
    if (profile.mute) return;
    try {
      if (!context) {
        context = new AudioContext();
        for (const n of ["shot", "bolt", "hit", "boom", "wood", "take", "break", "groan"]) {
          const path = n + ".wav";
          fetch(window.embedded?.[path] || path)
            .then((r) => r.arrayBuffer())
            .then((b) => context.decodeAudioData(b))
            .then((b) => (buffers[n] = b))
            .catch(() => console.warn("音效加载失败", n));
        }
      }
      if (context.state !== "running") await context.resume();
    } catch {}
  }
  for (const name of ["pointerdown", "click", "keydown"])
    document.addEventListener(name, enable, true);
  function play(n, volume = 1, delay = 0, speed = 1) {
    if (profile.mute || !buffers[n] || document.hidden || context.state !== "running") return;
    const gain = context.createGain(),
      src = context.createBufferSource();
    src.buffer = buffers[n];
    src.playbackRate.value = speed;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(context.destination);
    playing.add(src);
    src.onended = () => {
      playing.delete(src);
      gain.disconnect();
    };
    src.start(context.currentTime + delay);
  }
  function quiet() {
    for (const src of playing) src.stop();
    playing.clear();
  }
  function toggle() {
    profile.mute = !profile.mute;
    account();
    if (profile.mute) quiet();
    else enable().then(() => play("bolt", 0.47));
  }
  $("sound").onclick = toggle;
  const expand = $("expand");
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen();
      if (matchMedia("(pointer:coarse)").matches)
        try {
          await screen.orientation.lock("landscape");
        } catch {}
    } catch {
      note("浏览器未允许全屏，可直接横握游玩");
    }
  };
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) screen.orientation?.unlock?.();
    text("expand", document.fullscreenElement ? "退出全屏" : "全屏");
  });
  function impact(s) {
    if (!s) return;
    play("shot", me === g.a ? 0.79 : 0.46);
    const fx = {
      stone: "break",
      wood: "wood",
      fuel: "boom",
      head: "hit",
      body: "hit",
      limb: "hit",
    }[s.hit];
    if (fx) play(fx, 0.84, 0.069, 0.966 + Math.random() * 0.065);
    if (s.through) play(s.through === "wood" ? "wood" : "break", 0.61, 0.026, 0.97);
    if (s.slabs.length || s.hit === "fuel") play("break", 0.58, 0.43, 0.78);
    if (s.damage && g.players[s.side].hp === 0) play("groan", 0.98, s.hit === "fuel" ? 0.32 : 0.21);
    if (me === g.a && g.ammo && g.phase === "shoot") play("bolt", 0.52, 0.52);
  }
  let layout, layoutTower;
  function unpack(m) {
    if (m.type === "start" || m.game.players[0].tower !== layoutTower) {
      layout = fresh(0, m.game.players[0].tower).players.map((p) => p.walls);
      layoutTower = m.game.players[0].tower;
    }
    m.game.players.forEach((p, i) => {
      p.walls = layout[i];
      for (const e of p.ruins) for (const id of e.list) p.walls[id].on = false;
    });
    return m.game;
  }
  function note(s) {
    clearTimeout(toast);
    text("msg", s);
    $("msg").hidden = false;
    toast = setTimeout(() => ($("msg").hidden = true), 2400);
  }
  const store = makeArmory(profile, account, note, play);
  window.addEventListener("storage", (e) => {
    if (e.key !== saveKey || !e.newValue) return;
    try {
      const latest = JSON.parse(e.newValue);
      if (
        !Number.isSafeInteger(latest.cash) ||
        !Number.isSafeInteger(latest.cups) ||
        latest.cash < 0 ||
        latest.cups < 0
      )
        return;
      profile.cash = latest.cash;
      profile.cups = latest.cups;
      profile.lens = !!latest.lens;
      if ([0, 1, 2].includes(latest.sensitivity)) profile.sensitivity = latest.sensitivity;
      restoreGear(latest);
      account(false);
      if (mode === "armory") store.refresh();
    } catch {}
  });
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
    resetStick();
    resetAim();
    held.clear();
    user.smoke = user.climb = user.fire = false;
    user.dir = 0;
    pending = false;
    for (const el of document.querySelectorAll("#commands .pressed"))
      el.classList.remove("pressed");
  }
  function home() {
    $("armory").hidden = true;
    quiet();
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
      '<div class="help"><p><b>隔海轮攻</b>　两人各有 100 点生命。先给防守方 3 秒趁烟雾找掩体，随后射手有 14 秒和 3 发子弹。命中后可以继续射击，打完三发或超时才换边。击杀对手直接获胜。</p><p><b>进攻</b>　左手推瞄准摇杆，轻推微调，推远快速转向，松开即停。右手也能滑动瞄准，轻点镜内可对准该处。按右侧金色按钮开火。右侧倍率键切换 2× / 5×，高倍镜慢滑可微调。瞄准露出的对手时会减速，青色准星提示身体，金色提示头部。擦边也能命中，暂停菜单可调灵敏度。爆头一击致命，穿墙也有效。基础装备命中躯干、四肢各扣 45、28 点，穿砖墙保留 67% 伤害，穿木箱保留 84%。军械库可强化贯穿，衰减后再扣护具减伤。打墙面能开洞，打偏一侧墙脚能推倒上半堵墙。红油桶能炸塌掩体，炸伤附近对手。</p><p><b>军械库</b>　对局结算时，奖励和拾取的金币会存入余额。强化装备后，单机和局域网都会使用新属性。皮肤仅改变外观。</p><p><b>防守</b>　左下摇杆左右移动，轻推慢走，推远快跑。下推趴下，回中再下推起身。右手可同时放烟或点姿势键趴下、起身和下楼。暂停菜单可调摇杆位置和行程。看到红线就换位！掩体损坏会保留。跑过物资就能拿到金币、奖杯，或回复最多 20 点生命。</p><p><b>烟雾弹</b>　每轮防守自带一枚，拾取蓝罐可补充。对手开镜后按烟雾弹或 E，在原地放烟 4.5 秒。烟雾遮挡视线，子弹仍能穿过。</p><p><b>双层哨站</b>　第 3 回合开放。上推摇杆（W 或 ↑）自动找梯子上楼。二楼靠近梯口时，下推（S 或 ↓）优先下楼，离开梯口则切换趴下或起身。自动走向梯子时，再推同一方向或左右移动可取消。二楼也有物资和可破坏掩体。</p><p>电脑用方向键或 WASD，空格开火或趴下，Z 变倍，Esc 菜单。12 回合后生命高者胜。</p></div>' +
        (profile.lens ? "<p>已装备琥珀瞄准镜</p>" : btn("lens", "解锁琥珀瞄准镜　$ 300")) +
        primary("home", "明白了"),
    );
  $("solo").onclick = () =>
    modal(
      "对战电脑",
      "<p>按奖杯选择对手，随机分配先手</p>" +
        primary("match", "快速匹配 · 电脑对手") +
        "<p>或指定难度和先手</p>" +
        btn("bot0", "新兵 · 练习瞄准") +
        btn("bot1", "老兵 · 标准对决") +
        btn("bot2", "精英 · 快速反击") +
        back,
    );
  function quick() {
    towerStart = false;
    const rank = Tide.rank(profile.cups);
    difficulty = rank.level;
    opening = Math.random() < 0.5 ? 0 : 1;
    matched = true;
    modal(
      "对手已匹配",
      '<div class="vs"><span>我方<b>' +
        rank.name +
        "</b>" +
        profile.cups +
        " 杯</span><em>VS</em><span>电脑<b>" +
        ["新兵", "老兵", "精英"][difficulty] +
        "</b>" +
        (opening ? "先狙击" : "先隐蔽") +
        "</span></div><p>你先" +
        (opening ? "隐蔽" : "狙击") +
        '</p><div class="matchbar"></div>' +
        btn("home", "取消匹配", "link"),
    );
    deadline = setTimeout(() => local(opening), 1900);
  }
  function chooseFirst(v) {
    matched = false;
    towerStart = false;
    difficulty = v;
    modal(
      "选择开局",
      "<p>每轮交换攻守，掩体不会复原。</p>" +
        btn("tower", "双层哨站　·　第 3 回合开启", "mapChoice") +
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
    begin(fresh(first, towerStart, [profile.kit], 1));
  }
  $("lan").onclick = () => {
    if (pub) {
      modal(
        "局域网真人对战",
        "<p>两台设备连入同一 Wi-Fi。用装有 Node.js 22 的 Windows 电脑下载并解压，双击「开始游戏.cmd」，保持窗口打开。</p><p>双方打开同一个主机地址，选择快速匹配。也可以创建房间，让朋友扫码加入。</p>" +
          (location.protocol === "file:"
            ? "<p>双人版随完整游戏包提供。</p>"
            : '<a class="cta" download="Tide-Duel-LAN.zip" href="tide-lan.zip?v=082">下载双人版 ZIP</a>') +
          back,
      );
      return;
    }
    modal(
      "局域网真人对战",
      "<p>连接同一台主机，优先匹配奖杯接近的玩家。</p>" +
        primary("queue", "快速匹配 · 真人") +
        btn("host", "创建房间") +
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
    ws.onopen = () => {
      if (ws === socket) send({ ...packet, cups: profile.cups, kit: profile.kit });
    };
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
      if (m.type === "waiting") {
        clearTimeout(deadline);
        modal(
          "正在寻找对手",
          '<div class="matchbar waiting"></div><p>正在匹配局域网真人，等待越久，奖杯范围越宽。</p><p>朋友打开下列地址，也选择快速匹配</p><p>' +
            (urls[0] || location.origin) +
            "</p>" +
            btn("home", "取消匹配"),
        );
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
        begin(unpack(m));
      }
      if (m.type === "frame") {
        g = unpack(m);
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
      room.auto ? "已匹配真人" : "房间号",
      (room.auto ? "<p>对手　" + Tide.rank(room.rival).name + " · " + room.rival + " 杯</p>" : "") +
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
  let replaySound = 0;
  function begin(state) {
    replaySound = 0;
    release();
    mode = "playing";
    paid = false;
    picked = -1;
    $("pickup").hidden = true;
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
        play("bolt", 0.38, 0, 1.17);
        user.x = 0;
        user.y = 0.94;
      }
      prevPhase = g.phase;
    }
    const o = g.players[me].pickup;
    if (o && o.t !== picked && g.t - o.t < 0.75) {
      picked = o.t;
      play("take", 0.55, 0, o.k === "med" ? 0.89 : o.k === "cup" ? 1.17 : 1);
      const n = $("pickup");
      n.hidden = false;
      n.dataset.kind = o.k;
      text(
        "pickup",
        o.k === "med" && !o.n
          ? "生命已满"
          : { smoke: "烟雾弹", med: "生命", cash: "金币", cup: "奖杯" }[o.k] + " +" + o.n,
      );
      n.getAnimations().forEach((a) => a.cancel());
      n.animate(
        [
          { opacity: 0, translate: "0 16px" },
          { opacity: 1, translate: "0 0", offset: 0.14 },
          { opacity: 1, offset: 0.7 },
          { opacity: 0, translate: "0 -28px" },
        ],
        { duration: 1060, fill: "forwards" },
      );
    }
    if (g.id !== lastRound) {
      impact(g.last);
      lastRound = g.id;
      pending = false;
    }
    if (g.last?.track) {
      const age = g.t - g.last.t - Tide.reel.delay;
      if (age >= 0 && replaySound < 1) {
        replaySound = 1;
        play("shot", 0.31, 0, 0.54);
      }
      if (age >= Tide.reel.breach && replaySound < 2) {
        replaySound = 2;
        if (g.last.through) play(g.last.through === "wood" ? "wood" : "break", 0.48, 0, 0.63);
      }
      if (age >= Tide.reel.impact && replaySound < 3) {
        replaySound = 3;
        play("hit", 0.98, 0, 0.56);
      }
      if (age >= Tide.reel.impact + 0.94 && replaySound < 4) {
        replaySound = 4;
        play("groan", 0.78, 0, 0.79);
      }
    }
    if (pending && g.t - lastFire > 1.3) pending = false;
  }
  const stickMode = () => (profile.fixed ? "摇杆位置　固定" : "摇杆位置　跟手");
  const stickRange = () => "摇杆行程　" + ["短", "标准", "长"][profile.travel];
  const sensitivity = () => "灵敏度　" + ["低", "中", "高"][profile.sensitivity];
  function pause() {
    if (mode !== "playing" || !g || g.outcome !== null) return;
    if (!$("modal").hidden) {
      resume();
      return;
    }
    release();
    paused = solo;
    if (paused) quiet();
    if (!solo) transmit();
    const kit = g.players[me].kit;
    modal(
      solo ? "对战暂停" : "退出房间？",
      "<p>" +
        (solo
          ? me === g.a
            ? "轻推摇杆或慢滑微调。准星亮起时可以开火，金色提示头部，青色提示身体。"
            : "左手推摇杆移动，上推上楼，下推趴下或在梯口下楼。右手可同时切换姿势或放烟。"
          : "双方仍在对战，打开菜单不会暂停计时。") +
        "</p>" +
        "<p>" +
        Tide.skins[kit.skin].name +
        "　·　步枪 " +
        (kit.rifle + 1) +
        " 级　快速上膛 " +
        (kit.bolt + 1) +
        " 级<br>贯穿 " +
        (kit.pierce + 1) +
        " 级　背心 " +
        (kit.vest + 1) +
        " 级　护具 " +
        (kit.pads + 1) +
        " 级</p>" +
        primary("resume", "继续对战") +
        '<div class="stick-settings">' +
        btn("stickMode", stickMode()) +
        btn("stickRange", stickRange()) +
        btn("sensitivity", sensitivity()) +
        "</div>" +
        btn("mute", profile.mute ? "开启音效" : "关闭音效") +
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
    const win = g.outcome === me,
      r = Tide.rewards(g, me),
      old = Tide.rank(profile.cups);
    if (!paid) {
      paid = true;
      profile.cash += r.cash;
      profile.cups += r.cups;
      account();
      play("take", 0.57, 0.14);
      if (win) play("take", 0.49, 0.89, 1.22);
    }
    const now = Tide.rank(profile.cups);
    const details =
      '<div class="score">' +
      [
        ["对局", "金币", "奖杯"],
        [win ? "胜利" : g.outcome === 2 ? "平局" : "参战", ...r.base],
        ["爆头 × " + g.players[me].heads, ...r.head],
        ["战场拾取", ...r.loot],
        ["合计", r.cash, r.cups],
      ]
        .map(
          ([label, a, b], i) =>
            '<div style="animation-delay:' +
            i * 0.16 +
            's"><span>' +
            label +
            "</span><b>" +
            (i ? "+" : "") +
            a +
            "</b><b>" +
            (i ? "+" : "") +
            b +
            "</b></div>",
        )
        .join("") +
      "</div><p>" +
      (old.tier < now.tier ? "晋升 · " : "") +
      now.name +
      "　" +
      profile.cups +
      " 杯　 /　金币 " +
      profile.cash +
      "</p>" +
      (profile.cups >= 500 && profile.cups - r.cups < 500
        ? "<p>达成 500 杯 · 已解锁深海夜航套装</p>"
        : "");
    modal(
      g.outcome === 2 ? "平局" : win ? "对战胜利" : "对战失利",
      "<p>第 " +
        g.turn +
        " 回合　·　剩余生命</p><div class='code'>" +
        g.players[me].hp +
        " ∶ " +
        g.players[1 - me].hp +
        "</div>" +
        details +
        (solo
          ? (matched ? primary("match", "继续匹配") : primary("restart", "再来一局")) +
            btn("switch", "换先手再战") +
            btn("armory", "前往军械库")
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
    if (id === "tower") {
      towerStart = !towerStart;
      const el = e.target.closest("button");
      el.setAttribute("aria-pressed", towerStart);
      el.textContent = towerStart ? "双层哨站　·　开局即开启" : "双层哨站　·　第 3 回合开启";
      return;
    }
    if (id === "armory") {
      home();
      mode = "armory";
      $("menu").hidden = true;
      store.open();
      return;
    }
    if (id === "lens") {
      if (profile.lens) return;
      if (profile.cash < 300) return note("金币不足，还差 " + (300 - profile.cash));
      profile.cash -= 300;
      profile.lens = true;
      account();
      play("take", 0.62);
      home();
      note("已装备琥珀瞄准镜");
      return;
    }
    if (id === "match") {
      if (mode === "end") {
        g = null;
        mode = "home";
        $("menu").hidden = false;
        $("game").hidden = true;
      }
      return quick();
    }
    if (id === "queue") return connect({ type: "queue" });
    if (id === "sensitivity") {
      profile.sensitivity = (profile.sensitivity + 1) % 3;
      e.target.closest("button").textContent = sensitivity();
      account();
      return;
    }
    if (id === "stickMode" || id === "stickRange") {
      if (id === "stickMode") profile.fixed = !profile.fixed;
      else profile.travel = (profile.travel + 1) % 3;
      e.target.closest("button").textContent = id === "stickMode" ? stickMode() : stickRange();
      account();
      return;
    }
    if (id === "mute") {
      toggle();
      e.target.textContent = profile.mute ? "开启音效" : "关闭音效";
      return;
    }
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
    user.smoke = user.climb = user.fire = false;
  }
  function hint() {
    return Tide.aimHint(g.players[1 - me], user.x, user.y, g.t);
  }
  function aim(dx, dy, point = false) {
    // Slow down over a visible target without pulling the sight or moving it on release.
    // Taps always map to the exact touched point, independent of sensitivity.
    const gain = point ? 1 : [0.7, 1, 1.35][profile.sensitivity] * (hint() ? 0.6 : 1);
    const unit = world.aimScale(zoom) / gain;
    user.x = clamp(user.x - dx / unit, -7.7, 7.7);
    user.y = clamp(user.y - dy / unit, -0.35, 4.65);
  }
  function fire() {
    if (!shootMode() || g.cd > 0 || pending || g.t - lastFire < 0.15) return;
    user.fire = true;
    lastFire = g.t;
    pending = true;
    if (!solo) transmit();
  }
  function crouch() {
    if (!hiding() || g.players[me].climbing) return;
    user.low = !user.low;
    if (!solo) transmit();
  }
  function magnify() {
    if (shootMode()) zoom = !zoom;
  }
  function tool(name) {
    if (!hiding()) return;
    if (name === "climb") {
      if (!g.players[me].tower || g.players[me].climbing) return;
      user.low = false;
    } else if ($(name).disabled || $(name).hidden) return;
    user[name] = true;
    if (!solo) transmit();
  }
  function vertical(down) {
    if (!hiding()) return;
    const p = g.players[me];
    if (p.climbing) return;
    const actions = Tide.verticalActions(p, user.low);
    const action = down ? actions.down : actions.up;
    if (!action) return;
    if (action === "趴下" || action === "起身") crouch();
    else tool("climb");
  }
  // Touch actions need to work even when another finger owns the primary pointer.
  for (const [id, act] of Object.entries({
    stance: () => vertical(true),
    smoke: () => tool("smoke"),
    zoom: magnify,
    fire,
  })) {
    const el = $(id);
    el.onpointerdown = (e) => {
      if (e.button !== 0 || el.disabled || !canPlay()) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add("pressed");
      act();
    };
    el.onpointerup =
      el.onlostpointercapture =
      el.onpointercancel =
        () => el.classList.remove("pressed");
    el.onclick = (e) => {
      if (!e.pointerType && e.detail === 0) act();
    };
    el.oncontextmenu = (e) => e.preventDefault();
  }
  const pad = $("pad"),
    stick = $("stick"),
    base = $("base"),
    knob = $("knob");
  // Keep the aim finger independent of swiping, zoom and fire.
  const aimStick = $("aimStick"), aimKnob = $("aimKnob");
  let aimTouch = null;
  function resetAim() {
    aimTouch = null;
    aimStick.classList.remove("engaged");
    aimKnob.style.transform = "";
  }
  aimStick.onpointerdown = (e) => {
    if (e.button !== 0 || !shootMode() || aimTouch) return;
    e.preventDefault();
    const r = DuelView.rect(aimStick);
    aimTouch = {
      id: e.pointerId,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      reach: r.width * 0.30,
      vx: 0, vy: 0,
    };
    aimStick.setPointerCapture(e.pointerId);
    aimStick.classList.add("engaged");
    steerAim(e);
  };
  function steerAim(e) {
    const s = aimTouch;
    if (e.pointerId !== s?.id) return;
    const pos = DuelView.point(e);
    const dx = pos.x - s.x, dy = pos.y - s.y;
    const length = Math.hypot(dx, dy);
    const range = s.reach * [0.73, 1, 1.3][profile.travel];
    const power = clamp((length - 4) / (range - 4), 0, 1);
    // A soft center keeps fine adjustments possible at high magnification.
    const gain = power * (0.17 + 0.83 * power) / Math.max(length, 1);
    s.vx = dx * gain;
    s.vy = dy * gain;
    const k = s.reach / Math.max(range, length);
    aimKnob.style.transform = "translate(" + dx * k + "px," + dy * k + "px)";
  }
  aimStick.onpointermove = steerAim;
  aimStick.onpointerup = aimStick.onpointercancel = aimStick.onlostpointercapture = (e) => {
    if (e.pointerId === aimTouch?.id) resetAim();
  };
  aimStick.oncontextmenu = (e) => e.preventDefault();
  function resetStick() {
    stickTouch = null;
    base.style.transform = "";
    knob.style.transform = "";
    stick.classList.remove("engaged", "moving-left", "moving-right", "moving-up", "moving-down");
  }
  function steer(e) {
    const s = stickTouch,
      pos = DuelView.point(e);
    let dx = pos.x - s.x,
      dy = pos.y - s.y;
    let length = Math.hypot(dx, dy);
    if (!profile.fixed && length > s.range) {
      const k = s.range / length;
      dx *= k;
      dy *= k;
      s.x = pos.x - dx;
      s.y = pos.y - dy;
      length = s.range;
    }
    const ax = Math.abs(dx),
      ay = Math.abs(dy);
    const isVertical = ay > ax * 1.52;
    const power = clamp((ax - 5) / (s.range - 5), 0, 1);
    // Keep an intentional diagonal run horizontal. A held gesture toggles only once.
    if (length < s.range * 0.28) s.latched = false;
    const trigger = isVertical && ay >= s.range * 0.68;
    const dir = isVertical ? 0 : Math.sign(dx) * power;
    s.dir = dir;
    user.dir = dir;
    if (trigger && !s.latched) {
      s.latched = true;
      vertical(dy > 0);
    }
    const k = length < 5 ? 0 : s.reach / Math.max(s.range, length);
    base.style.transform = "translate(" + (s.x - s.homeX) + "px," + (s.y - s.homeY) + "px)";
    knob.style.transform = "translate(" + dx * k + "px," + dy * k + "px)";
    stick.classList.toggle("moving-left", dir < 0);
    stick.classList.toggle("moving-right", dir > 0);
    stick.classList.toggle("moving-up", trigger && dy < 0);
    stick.classList.toggle("moving-down", trigger && dy > 0);
  }
  function beginStick(e) {
    const rect = DuelView.rect(stick),
      pos = DuelView.point(e);
    if (pos.x > pad.clientWidth * 0.53 || pos.y < pad.clientHeight * 0.31) return;
    const homeX = rect.left + rect.width / 2,
      homeY = rect.top + rect.height / 2;
    const inside = Math.hypot(pos.x - homeX, pos.y - homeY) <= rect.width * 0.56;
    if (!inside && profile.fixed) return;
    const reach = rect.width * 0.325;
    stickTouch = {
      id: e.pointerId,
      homeX,
      homeY,
      reach,
      range: reach * [0.73, 1, 1.3][profile.travel],
      x: inside ? homeX : pos.x,
      y: inside ? homeY : pos.y,
      dir: 0,
      latched: false,
    };
    pad.setPointerCapture(e.pointerId);
    stick.classList.add("engaged");
    steer(e);
    if (!solo) transmit();
  }
  pad.onpointerdown = (e) => {
    if (!canPlay() || drag || stickTouch || (!shootMode() && !hiding())) return;
    if (e.button === 2) {
      magnify();
      return;
    }
    if (e.button !== 0) return;
    e.preventDefault();
    if (hiding()) {
      beginStick(e);
      return;
    }
    pad.setPointerCapture(e.pointerId);
    const pos = DuelView.point(e);
    drag = {
      id: e.pointerId,
      x: pos.x,
      y: pos.y,
      start: e.timeStamp,
      sx: pos.x,
      sy: pos.y,
      move: false,
    };
  };
  for (const name of ["low", "climb"]) {
    const sector = $(name);
    sector.onpointerdown = pad.onpointerdown;
    sector.oncontextmenu = (e) => e.preventDefault();
    sector.onclick = (e) => {
      if (!e.pointerType && e.detail === 0) vertical(name === "low");
    };
  }
  pad.onpointermove = (e) => {
    if (e.pointerId === stickTouch?.id) {
      steer(e);
      return;
    }
    if (e.pointerId !== drag?.id) return;
    const pos = DuelView.point(e),
      x = pos.x,
      y = pos.y;
    if (Math.hypot(x - drag.sx, y - drag.sy) > 2.5) drag.move = true;
    if (shootMode() && drag.move) {
      const dx = x - drag.x,
        dy = y - drag.y;
      const speed =
        e.pointerType === "mouse"
          ? 1
          : (zoom ? 0.46 : 0.60) + 0.4 * clamp((Math.hypot(dx, dy) - 2) / 14, 0, 1);
      aim(dx * speed, dy * speed);
      drag.x = x;
      drag.y = y;
    }
  };
  pad.onpointerup =
    pad.onlostpointercapture =
    pad.onpointercancel =
      (e) => {
        if (e.pointerId === stickTouch?.id) {
          resetStick();
          user.dir = 0;
          if (!solo) transmit();
        }
        if (e.pointerId !== drag?.id) return;
        if (e.type === "pointerup" && !drag.move && e.timeStamp - drag.start < 300 && shootMode()) {
          const pos = DuelView.point(e),
            dx = pos.x - pad.clientWidth * 0.5,
            dy = pos.y - pad.clientHeight * 0.5;
          if (Math.hypot(dx, dy) <= Math.min(pad.clientHeight, pad.clientWidth) * 0.48) aim(dx, dy, true);
        }
        drag = null;
      };
  pad.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("resize", () => {
    resetAim();
    if (!stickTouch && !drag) return;
    drag = null;
    resetStick();
    user.dir = 0;
    if (!solo) transmit();
  });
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
        "KeyE",
        "KeyQ",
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
      if (e.code === "KeyW" || e.code === "ArrowUp") vertical(false);
      if (e.code === "KeyS" || e.code === "ArrowDown") vertical(true);
      if (e.code === "KeyQ") tool("climb");
      if (e.code === "KeyE") tool("smoke");
    }
  });
  window.onkeyup = (e) => held.delete(e.code);
  window.onblur = () => {
    quiet();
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
    user.dir = hiding() ? (stickTouch?.dir ?? dx) : 0;
    if (!shootMode()) return;
    if (dx || dy) aim(dx * dt * 365, dy * dt * 270);
    if (aimTouch && (aimTouch.vx || aimTouch.vy)) {
      const travel = Math.min(pad.clientWidth, pad.clientHeight) * (zoom ? 0.68 : 0.60) * dt;
      aim(aimTouch.vx * travel, aimTouch.vy * travel);
    }
  }
  function optic() {
    const w = pad.clientWidth,
      h = pad.clientHeight,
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
    const skin = g.players[me].kit.skin;
    const accent = skin ? Tide.skins[skin].colors[3] : null;
    arc(r + 4, profile.lens ? "#ffbb36" : accent || "#636965", profile.lens || accent ? 3 : 1.3);
    if (profile.lens) arc(r * 0.117, "#ffb21f", 1.6);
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
    ctx.fillStyle = profile.lens ? "#ffb21f" : accent || "#fa3011";
    ctx.fill();
    const zone = hint();
    if (zone) {
      // Four short, high-contrast arcs leave the center clear at 2x.
      const size = zone === "head" ? 7 : 9;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.26;
        ctx.moveTo(size * Math.cos(a), size * Math.sin(a));
        ctx.arc(0, 0, size, a, a + 1.05);
      }
      ctx.strokeStyle = "#061822bb";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = zone === "head" ? "#ffcf49" : "#62ffe1";
      ctx.lineWidth = 2.3;
      ctx.stroke();
    }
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
    head: "一击爆头",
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
    $("purse").hidden = atk || review;
    text("purse", "金币 $ " + g.players[me].cash + "　奖杯 " + g.players[me].cups);
    $("scope").hidden = !(shoot && atk);
    $("attack").hidden = $("scope").hidden;
    $("def").hidden = atk || review;
    const self = g.players[me],
      cloud = g.players[1 - g.a].cloud,
      seconds = cloud ? Math.max(0, Math.ceil(Tide.smokeTime - g.t + cloud.t)) : 0;
    $("commands").classList.toggle("guard", !atk && !review);
    $("smoke").disabled = !shoot || !self.smokes || !!self.cloud || !!self.climbing;
    $("smoke").classList.toggle("burning", !!self.cloud);
    text("charges", self.cloud ? "烟幕 " + seconds + "s" : "烟雾 ×" + self.smokes);
    const actions = Tide.verticalActions(self, user.low);
    $("climb").hidden = !actions.up;
    stick.classList.toggle("two-level", !!actions.up);
    $("climb").disabled = $("low").disabled = !!self.climbing;
    text("floor", actions.up);
    text("stanceName", actions.down || "攀爬中");
    $("stance").disabled = !!self.climbing || !actions.down;
    $("stance").classList.toggle("active", user.low || actions.down === "下楼");
    $("climb").classList.toggle("moving", actions.up === "取消" || self.climbing > 0);
    $("low").classList.toggle(
      "landing",
      actions.down === "下楼" || actions.down === "取消" || self.climbing < 0,
    );
    $("fire").classList.toggle("cool", pending || g.cd > 0);
    text("zoom", zoom ? "5×" : "2×");
    $("low").classList.toggle("active", user.low);
    const poseLabel = $("low").querySelector("span"),
      poseName = actions.down;
    if (poseLabel.textContent !== poseName) poseLabel.textContent = poseName;
    if (shoot && atk) optic();
    const last = g.last,
      rep = Tide.replay(g);
    const prefix = last?.through === "stone" ? "穿墙" : last?.through ? "穿箱" : "";
    const label =
      last?.hit === "head"
        ? prefix
          ? prefix + "爆头"
          : "一击爆头"
        : prefix
          ? prefix + "命中"
          : last?.slabs?.length
            ? "墙体坍塌"
            : names[last?.hit];
    const info = last
      ? label +
        (!last.damage && last.list.length > 1 ? " × " + last.list.length : "") +
        (last.damage ? "  −" + last.damage : "")
      : "";
    $("cinema").hidden = !rep;
    $("game").classList.toggle("replaying", !!rep);
    $("ret").classList.toggle("finisher", !!last?.track);
    if (rep) {
      $("elapsed").style.transform = "scaleX(" + rep.progress + ")";
      $("cinema").classList.toggle("strike", rep.body >= 0);
      text("verdict", last.hit === "head" ? label : prefix + "击杀");
      text(
        "resultLine",
        (atk ? "我方狙击" : "对手狙击") +
          "　/　" +
          (last.hit === "head" ? "一击致命" : names[last.hit]) +
          "　−" +
          last.damage,
      );
    }
    $("ret").hidden = !(review || (hide && (atk || !self.tower || (!self.climbing && !self.y))));
    text(
      "ret",
      hide
        ? Math.ceil(g.left)
        : review
          ? last && (last.damage || (last.list.length && g.t - last.t < 1.6))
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
            ? self.tower
              ? "双层哨站　·　留意二楼"
              : "烟雾散去后开镜　·　每轮三发"
            : seconds
              ? "烟幕 " + seconds + " 秒　·　可穿烟射击"
              : g.cd > 0
                ? "重新上膛　·　剩 " + g.ammo + " 发"
                : g.ammo === 3
                  ? "推杆或滑动瞄准　亮圈开火"
                  : "穿墙也能爆头　打墙脚可拆墙"
          : actions.down === "下楼"
            ? "梯口　↓ 下楼"
            : hide
              ? self.tower
                ? self.y === Tide.deck
                  ? "到梯口下推可下楼"
                  : "上推上楼　下推切换姿势"
                : "左右移动　下推趴下"
              : self.cloud
                ? "烟幕掩护中　小心穿烟射击"
                : self.climbing
                  ? "攀爬中　注意红线"
                  : "注意红线　及时躲避",
    );
    const reduced = last?.coverLoss
      ? (last.through === "stone" ? "砖墙" : "木箱") + "抵挡 " + last.coverLoss
      : "";
    const armor = last?.blocked ? "护具抵挡 " + last.blocked : "";
    const breakdown = [reduced, armor].filter(Boolean).join("　");
    const recent = last && g.t - last.t < (breakdown ? 1.42 : 1);
    text(
      "notice",
      recent ? (review ? breakdown : [info, breakdown].filter(Boolean).join("\n")) : "",
    );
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
    const preview = mode === "armory" ? store.preview() : null;
    world.render(g, me, user, ms / 1000, zoom, preview?.skin ?? profile.kit.skin, preview);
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
