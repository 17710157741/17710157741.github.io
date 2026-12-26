(() => {
  const $ = (id) => document.getElementById(id);
  if (typeof World === "undefined") {
    $("error").hidden = false;
    return;
  }
  const { fresh, levels, tick, retry, stars, clamp } = Rapids;
  let mode = "home",
    records = [],
    index = 0,
    s,
    muted = false,
    context,
    sounds = {},
    last = 0,
    acc = 0,
    msg = "",
    until = 0,
    held = null,
    origin = 0,
    span = 0,
    swipeY = 0,
    steer = 0,
    tapped = 0,
    started = false,
    nextPuff = 0,
    elapsed = 0;
  const keys = new Set();
  try {
    const save = JSON.parse(localStorage.getItem("puff-rapids-v1") || "{}");
    records = save.records || [];
    index = levels[save.index] ? save.index : 0;
    muted = !!save.muted;
  } catch {}
  function save() {
    try {
      localStorage.setItem("puff-rapids-v1", JSON.stringify({ records, index, muted }));
    } catch {}
  }
  const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
  const playing = new Map();
  const clips = ["puff", "super", "splat", "splash", "pop"];
  // Start loading at the menu so the first gesture can also be the first blast.
  const bytes = clips.map((n) =>
    fetch(window.embedded?.[n] || n + ".wav?v=040")
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null),
  );
  function unlock() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      clips.forEach((n, i) =>
        bytes[i].then((raw) => {
          if (raw)
            context.decodeAudioData(
              raw,
              (buf) => {
                sounds[n] = buf;
                if (n === "super" && mode === "run" && s.turbo > 0) resumeJet();
              },
              () => {},
            );
        }),
      );
    }
    if (context.state === "suspended" || context.state === "interrupted") context.resume();
  }
  function quiet(name) {
    for (const [a, id] of playing)
      if (!name || id === name) {
        a.stop();
        playing.delete(a);
      }
  }
  function sound(n, pitch = 1, vol = 0.43, offset = 0) {
    if (muted || !sounds[n] || offset >= sounds[n].duration) return;
    const a = context.createBufferSource(),
      gain = context.createGain();
    a.buffer = sounds[n];
    a.playbackRate.value = pitch;
    gain.gain.value = vol;
    a.connect(gain);
    gain.connect(context.destination);
    playing.set(a, n);
    a.onended = () => playing.delete(a);
    a.start(0, offset);
  }
  function resumeJet() {
    if (mode === "run" && s.turbo > 0) sound("super", 1, 0.82, Rapids.superDuration - s.turbo);
  }
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  function audio() {
    $("soundBtn").innerHTML = icon(muted ? "mute" : "sound");
    $("soundBtn").ariaLabel = muted ? "开启声音" : "静音";
  }
  $("soundBtn").onclick = () => {
    muted = !muted;
    if (muted) quiet();
    else resumeJet();
    audio();
    save();
    sound("pop");
  };
  audio();
  function text(el, val) {
    if (el.textContent !== val) el.textContent = val;
  }
  function time(t) {
    const centis = Math.round(t * 100);
    return Math.floor(centis / 6000) + ":" + ((centis % 6000) / 100).toFixed(2).padStart(5, "0");
  }
  function clear() {
    keys.clear();
    held = null;
    steer = tapped = 0;
    $("drag").style.display = "none";
  }
  function home(i = index) {
    index = (i + levels.length) % levels.length;
    mode = "home";
    s = fresh(index);
    save();
    clear();
    $("home").hidden = false;
    $("game").hidden = $("modal").hidden = true;
    const r = records[index];
    text($("atlas"), "全部水道 · " + levels.length);
    text($("level"), String(index + 1).padStart(2, "0") + "　" + s.l.name);
    text(
      $("best"),
      r
        ? "★".repeat(r.stars) + "　最佳 " + time(r.best)
        : s.l.len + " 米　·　" + (["轻松", "进阶", "挑战"][index] || Rapids.regions[s.l.region]),
    );
  }
  function hint(str, duration = 1.1) {
    msg = str;
    until = s.time + duration;
  }
  function start(revive = false) {
    s = revive ? retry(s) : fresh(index);
    mode = "run";
    clear();
    started = false;
    nextPuff = 0;
    until = -1;
    $("home").hidden = $("modal").hidden = true;
    $("game").hidden = false;
    $("hp").innerHTML = icon("heart").repeat(3);
    $("progress")
      .querySelectorAll("i")
      .forEach((i) => i.remove());
    for (const o of s.objects)
      if (o.kind === "!") {
        const mark = document.createElement("i");
        mark.style.left = (o.d / s.l.len) * 100 + "%";
        $("progress").append(mark);
      }
    $("mission").hidden = !s.l.sections;
    paint();
    sound("pop");
  }
  function dialog(title, content, items) {
    $("card").classList.remove("atlas");
    $("modal").hidden = false;
    $("card").innerHTML =
      "<h2>" +
      title +
      "</h2>" +
      content +
      items
        .map(([name], i) => '<button class="' + (i ? "minor" : "go") + '">' + name + "</button>")
        .join("");
    $("card")
      .querySelectorAll("button")
      .forEach((b, i) => (b.onclick = () => items[i][1]()));
    $("card").scrollTop = 0;
  }
  function end() {
    mode = "end";
    clear();
    if (s.result === "won") {
      const n = stars(s),
        r = records[index];
      records[index] = {
        stars: Math.max(n, r?.stars || 0),
        best: Math.min(r?.best || Infinity, Rapids.elapsedTime(s)),
        clocks: Math.max(s.clocks, r?.clocks || 0),
      };
      save();
      dialog(
        "冲线成功！",
        '<div class="stars">' +
          "★".repeat(n) +
          "☆".repeat(3 - n) +
          "</div><p>" +
          s.l.name +
          "　" +
          time(Rapids.elapsedTime(s)) +
          (s.l.sections ? "<br>时钟气球 " + s.clocks + "/3　已减 " + 2 * s.clocks + " 秒" : "") +
          "<br>吃豆 " +
          s.beans +
          "　碰撞 " +
          s.hits +
          "<br>超级屁 " +
          s.blasts +
          " 次　糊屏 " +
          s.splashes +
          " 次" +
          "</p><small>通关、零碰撞、" +
          s.l.par +
          " 秒内完成各得一星</small>",
        [
          [
            index === levels.length - 1 ? "再游椰风浅湾" : "下一条水道",
            () => {
              index = (index + 1) % levels.length;
              save();
              start();
            },
          ],
          ["重玩", () => start()],
          ["选水道", () => home()],
        ],
      );
    } else {
      dialog(
        "泳圈漏气了！",
        "<p>已漂流 " +
          Math.floor(s.d) +
          " 米　·　吃豆 " +
          s.beans +
          "</p><small>" +
          (s.cp ? "从补给点继续将加时 3 秒" : "松手回气，用短喷调整方向") +
          "</small>",
        [
          [s.cp ? "从补给点继续" : "重新挑战", () => start(!!s.cp)],
          ...(s.cp ? [["从头开始", () => start()]] : []),
          ["选水道", () => home()],
        ],
      );
    }
  }
  function resume() {
    mode = "run";
    $("modal").hidden = true;
    last = performance.now();
    resumeJet();
  }
  function pause() {
    if (mode !== "run") return;
    mode = "pause";
    quiet();
    clear();
    dialog(
      "暂停漂流",
      "<p>" +
        s.l.name +
        " · " +
        Math.floor(s.d) +
        " 米</p>" +
        (s.l.tip ? "<small>" + s.l.tip + "</small>" : "") +
        "<p>按住放屁，左右拖动转向<br>吃豆蓄能，满能量上划放超级屁</p>",
      [
        ["继续漂流", resume],
        ["重新开始", () => start()],
        ["选水道", () => home()],
      ],
    );
  }
  $("guide").onclick = () =>
    dialog(
      "漂流指南",
      '<div class="guide"><p><b>按住放屁</b>　向后喷气，泳圈向前冲。左右拖动转向，轻点可短喷。</p><p><b>松手回气</b>　滑行回气。绿豆能补气，黄色跳台可以飞越障碍。</p><p><b>超级屁</b>　前进和吃豆都能蓄能，攒满后向上划或点右下角按钮，连续喷射 2.5 秒。</p><p><b>小心便便</b>　撞上会糊屏，影响零碰撞评分。红色障碍扣一颗心，绿色补给门回血并存下进度。</p><p><b>第 4 关起</b>　每关有 3 个时钟气球，每个减 2 秒。蓝色冲浪带加速，分流岛两侧都能走。横向白箭头会推着你走，逆向拖动可抵消。</p><p><b>水上机关</b>　红圈水柱冒泡后会喷发，避开或等它落下。紫色漩涡会拖慢泳圈，超级屁能冲破吸力。</p><p><b>飞越刺辊</b>　对准黄台，起飞后松手也能飞过刺辊。空中拖动可瞄准下一座跳台。</p><p><b>第 7 关起</b>　双侧刺栏走中间。压机黄灯预警，红灯从旁边过。风车要看刺臂方向，鳄鱼张嘴后会扑向水道。</p><p>电脑用空格喷气，A / D 转向，Shift 放超级屁，Esc 暂停。</p></div>',
      [
        [
          "知道了",
          () => {
            $("modal").hidden = true;
          },
        ],
      ],
    );
  function courseMap() {
    const total = levels.reduce((n, _, i) => n + (records[i]?.stars || 0), 0);
    const clocks = levels.reduce((n, _, i) => n + (records[i]?.clocks || 0), 0);
    const card = $("card");
    dialog("水道地图", "", []);
    card.classList.add("atlas");
    card.innerHTML =
      "<header><b>水道地图</b><span>★ " +
      total +
      "/" +
      levels.length * 3 +
      "　时钟 " +
      clocks +
      "/" +
      levels.filter((l) => l.sections).length * 3 +
      '</span><button aria-label="关闭地图">×</button></header>';
    card.querySelector("button").onclick = () => {
      $("modal").hidden = true;
    };
    Rapids.regions.forEach((name, region) => {
      const section = document.createElement("div");
      section.className = "area area" + region;
      section.innerHTML = "<h3>" + name + "</h3>";
      levels.forEach((l, i) => {
        if (l.region !== region) return;
        const row = document.createElement("button"),
          r = records[i],
          n = r?.stars || 0;
        row.className = "route" + (index === i ? " selected" : "");
        const points = Array.from(
          { length: 64 },
          (_, k) =>
            (k * 1.1).toFixed(1) + "," + (15 + 1.23 * Rapids.river(l, (k * l.len) / 63)).toFixed(1),
        ).join(" ");
        row.innerHTML =
          "<em>" +
          String(i + 1).padStart(2, "0") +
          "</em><span>" +
          l.name +
          "<small>" +
          l.len +
          " m · " +
          l.par +
          ' 秒</small></span><svg viewBox="-3 0 76 30"><polyline points="' +
          points +
          '"/></svg><span class="rank">' +
          "★".repeat(n) +
          "☆".repeat(3 - n) +
          "<small>" +
          (l.sections ? "时钟 " + (r?.clocks || 0) + "/3" : r ? time(r.best) : "未通关") +
          "</small></span>";
        row.onclick = () => {
          home(i);
          sound("pop");
        };
        section.append(row);
      });
      card.append(section);
    });
    card.scrollTop = Math.max(
      0,
      card.querySelector(".selected").offsetTop - card.clientHeight * 0.46,
    );
  }
  $("atlas").onclick = courseMap;
  $("prev").onclick = () => home(index - 1);
  $("next").onclick = () => home(index + 1);
  $("start").onclick = () => start();
  $("stop").onclick = pause;
  function fire() {
    if (mode !== "run" || !started || !Rapids.launch(s)) return;
    quiet("puff");
    resumeJet();
    hint("超级屁！", 0.85);
    nextPuff = s.time + 0.29;
    paint();
  }
  $("super").onpointerdown = (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    if (s.energy === 100) fire();
    else if (!s.turbo && started) hint("前进和吃豆都能蓄能");
  };
  $("super").onclick = (e) => {
    if (!e.detail) fire();
  };
  const pad = $("game");
  pad.onpointerdown = (e) => {
    if (mode !== "run" || held !== null || e.target.closest("button") || e.button > 0) return;
    e.preventDefault();
    held = e.pointerId;
    pad.setPointerCapture(held);
    started = true;
    tapped = 0.098;
    origin = e.clientX;
    swipeY = e.clientY;
    span = Math.min(106, innerWidth * 0.215);
    const drag = $("drag");
    $("hint").classList.toggle("upper", e.clientY > innerHeight - 172);
    Object.assign(drag.style, {
      display: "block",
      left: clamp(origin, span + 12, innerWidth - span - 12) + "px",
      top: clamp(e.clientY, 95, innerHeight - 104) + "px",
      width: 2 * span + "px",
    });
    drag.firstChild.style.left = "50%";
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== held) return;
    if (s.energy < 100) swipeY = e.clientY;
    else {
      swipeY = Math.max(swipeY, e.clientY);
      if (swipeY - e.clientY > Math.min(68, innerHeight * 0.1)) fire();
    }
    steer = clamp((e.clientX - origin) / span, -1, 1);
    if (Math.abs(steer) === 1) origin = e.clientX - steer * span;
    $("drag").firstChild.style.left = 50 + steer * 43 + "%";
  };
  pad.onpointerup =
    pad.onlostpointercapture =
    pad.onpointercancel =
      (e) => {
        if (held !== e.pointerId) return;
        held = null;
        steer = 0;
        $("drag").style.display = "none";
      };
  pad.oncontextmenu = (e) => e.preventDefault();
  window.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape" && !e.repeat) {
      if (mode === "home" && !$("modal").hidden) $("modal").hidden = true;
      else if (mode === "pause") resume();
      else pause();
      return;
    }
    if (mode !== "run") return;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (!e.repeat) fire();
      return;
    }
    if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW"].includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
      if (["Space", "ArrowUp", "KeyW"].includes(e.code)) {
        started = true;
        if (!e.repeat) tapped = 0.096;
      }
    }
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = pause;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  function paint() {
    paintEffects(s, mode === "run");
    const active = s.turbo > 0,
      ready = s.energy === 100;
    const power = $("super");
    power.classList.toggle("running", active);
    power.classList.toggle("ready", ready);
    power.style.setProperty(
      "--level",
      (active ? (s.turbo / Rapids.superDuration) * 100 : s.energy) + "%",
    );
    text(
      $("energy"),
      active
        ? (Math.ceil(s.turbo * 10) / 10).toFixed(1) + " 秒"
        : ready
          ? "点击释放"
          : Math.floor(s.energy) + "%",
    );
    const pct = clamp(s.d / s.l.len, 0, 1);
    $("done").style.width = pct * 100 + "%";
    $("fill").style.width = s.fuel + "%";
    $("fill").style.background = s.lock || s.fuel < 20 ? "#ff9251" : "";
    text($("power"), s.lock ? "回气中" : Math.round(s.fuel) + "%");
    text($("clock"), time(Rapids.elapsedTime(s)));
    if (s.l.sections) {
      const fork = s.objects.find((o) => o.kind === "island" && o.d - s.d < 43 && o.d - s.d > 12);
      $("mission").classList.toggle("fork", !!fork);
      text(
        $("mission"),
        fork
          ? fork.dir < 0
            ? "← 抢时钟　┃　冲浪加速 →"
            : "← 冲浪加速　┃　抢时钟 →"
          : s.l.name + "　·　时钟 " + s.clocks + "/3　·　目标 " + s.l.par + " 秒",
      );
    }
    text($("score"), String(s.beans));
    Array.from($("hp").children).forEach((el, i) => el.classList.toggle("gone", i >= s.hp));
    $("flash").style.opacity = clamp((s.hit - 1.04) * 2.8, 0, 1);
    const ahead = s.objects.find(
      (o) => !o.used && o.d > s.d && o.d - s.d < 24 && ["P", "X", "H", "K", "R"].includes(o.kind),
    );
    let warning = "";
    if (ahead && !s.airborne && s.rampAt === null) {
      const a = Rapids.obstacle(ahead, s.time, index);
      if (ahead.kind === "P" && (a.warning || a.bottom < 2.1))
        warning = ahead.x > 0 ? "← 左侧避开刺板" : "右侧避开刺板 →";
      if (ahead.kind === "K" && (a.warning || a.bite > 0.1))
        warning = ahead.x > 0 ? "鳄鱼突袭！往左躲" : "鳄鱼突袭！往右躲";
      if (ahead.kind === "H") warning = "两岸有刺　走中间";
      if (ahead.kind === "X") warning = "注意旋转刺臂";
      if (ahead.kind === "R") warning = "对准黄台飞过刺辊";
    }
    text(
      $("hint"),
      !started
        ? s.l.tip || "按住放屁推进　左右拖动转向"
        : warning
          ? warning
          : s.lock
            ? "气用光啦，松手回气"
            : until > s.time
              ? msg
              : s.push
                ? s.push > 0
                  ? "横流向右　→"
                  : "←　横流向左"
                : s.time < 3.6
                  ? "吃绿豆补气，攒能量放超级屁"
                  : ready
                    ? "上划或点闪电释放超级屁"
                    : s.fuel < 20
                      ? "松手回气"
                      : "",
    );
  }
  function step(dt) {
    if (mode !== "run" || !started) return;
    const down =
      held !== null || keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW") || tapped > 0;
    const angle =
      (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
      (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    const wasFlying = s.dirt > Rapids.dirtDuration - Rapids.flight;
    tick(s, down, angle || steer, dt);
    if (wasFlying && s.dirt <= Rapids.dirtDuration - Rapids.flight) {
      quiet("puff");
      sound("splat", 1, 0.98);
      nextPuff = s.time + 0.29;
    }
    tapped -= dt;
    for (const event of s.events) {
      if (event === "clock") {
        sound("pop", 1.82, 0.76);
        hint("时钟气球　−2 秒", 1);
      }
      if (event === "surf") {
        sound("splash", 1.3, 0.55);
        hint("冲浪加速！", 0.85);
      }
      if (event === "eddy") {
        sound("splash", 0.65, 0.5);
        hint("卷入漩涡！", 0.84);
      }
      if (event === "charged") {
        sound("pop", 1.58, 0.67);
        hint("蓄满啦！上划或点闪电", 1.2);
      }
      if (event === "mess") {
        hint("便便糊脸！", 0.95);
      }
      if (event === "hurt") {
        sound("splash", 0.84);
        hint("撞到了！  −1 ♥");
        World.splash(s);
      }
      if (event === "jump") {
        hint("起飞！空中可转向", 0.78);
        sound("pop", 1.45);
      }
      if (event === "bean") sound("pop", 1.26);
      if (event === "check") {
        sound("pop", 0.86);
        hint("补给点　回满气量  +1 ♥");
      }
      if (event === "land" || event === "bank") {
        sound("splash", 1.13, 0.25);
        World.splash(s);
      }
      if (event === "finish") {
        sound("splash");
        World.splash(s, true);
      }
    }
    s.events.length = 0;
    if (s.thrust && !s.turbo && s.time >= nextPuff && !s.result) {
      sound("puff", 0.86 + Math.random() * 0.32, 0.72);
      nextPuff = s.time + 0.48;
    }
    if (s.result) {
      quiet("super");
      mode = "arrive";
      elapsed = 0;
      clear();
    }
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.1, (ms - last) / 1000));
    last = ms;
    if (mode === "pause" || mode === "end") return;
    acc += dt;
    while (acc >= 0.01) {
      step(0.01);
      acc -= 0.01;
    }
    if (mode !== "home") paint();
    if (mode === "arrive" && (elapsed += dt) > 0.84) end();
    World.render(s, mode, ms / 1000, dt);
  }
  home();
  requestAnimationFrame(frame);
})();
