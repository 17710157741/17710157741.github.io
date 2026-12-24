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
  function unlock() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      for (const n of ["puff", "splash", "pop"]) {
        if (location.protocol === "file:" || window.embedded) continue;
        fetch(n + ".wav")
          .then((r) => r.arrayBuffer())
          .then((x) => context.decodeAudioData(x))
          .then((x) => (sounds[n] = x))
          .catch(() => {});
      }
    }
    if (context.state === "suspended") context.resume();
  }
  function sound(n, pitch = 1, vol = 0.43) {
    if (muted) return;
    if (location.protocol === "file:" || window.embedded) {
      const a = new Audio(window.embedded?.[n] || n + ".wav");
      a.volume = vol;
      a.playbackRate = pitch;
      a.play().catch(() => {});
      return;
    }
    if (!sounds[n]) return;
    const a = context.createBufferSource(),
      gain = context.createGain();
    a.buffer = sounds[n];
    a.playbackRate.value = pitch;
    gain.gain.value = vol;
    a.connect(gain);
    gain.connect(context.destination);
    a.start();
  }
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  function audio() {
    $("soundBtn").innerHTML = icon(muted ? "mute" : "sound");
    $("soundBtn").ariaLabel = muted ? "开启声音" : "静音";
  }
  $("soundBtn").onclick = () => {
    muted = !muted;
    audio();
    save();
    sound("pop");
  };
  audio();
  function text(el, val) {
    if (el.textContent !== val) el.textContent = val;
  }
  function time(t) {
    return Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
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
    text($("level"), "0" + (index + 1) + "　" + s.l.name);
    text(
      $("best"),
      r
        ? "★".repeat(r.stars) + "　最佳 " + time(r.best)
        : s.l.len + " 米　·　" + ["轻松", "进阶", "挑战"][index],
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
    s.objects
      .filter((o) => o.kind === "!")
      .forEach(
        (o, i) => ($("progress").querySelectorAll("i")[i].style.left = (o.d / s.l.len) * 100 + "%"),
      );
    paint();
    sound("pop");
  }
  function dialog(title, content, items) {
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
        best: Math.min(r?.best || Infinity, s.time),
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
          time(s.time) +
          "<br>吃豆 " +
          s.beans +
          "　碰撞 " +
          s.hits +
          "</p><small>通关、零碰撞、" +
          s.l.par +
          " 秒内完成各得一星</small>",
        [
          [
            index === 2 ? "再游椰风浅湾" : "下一条水道",
            () => {
              index = (index + 1) % 3;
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
  }
  function pause() {
    if (mode !== "run") return;
    mode = "pause";
    clear();
    dialog(
      "暂停漂流",
      "<p>" +
        s.l.name +
        " · " +
        Math.floor(s.d) +
        " 米</p><p>按住放屁，左右拖动转向<br>松手回气，吃豆补气</p>",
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
      '<div class="guide"><p><b>按住放屁</b>　向后喷气，泳圈向前冲。左右拖动转向，轻点可短喷。</p><p><b>松手回气</b>　靠惯性滑行。吃绿豆补气，冲上黄色跳台飞越障碍。</p><p><b>守住三颗心</b>　避开红色障碍。通过绿色补给门回一颗心并存下进度。</p><p>电脑用空格喷气，方向键或 A / D 转向，Esc 暂停。</p></div>',
      [
        [
          "知道了",
          () => {
            $("modal").hidden = true;
          },
        ],
      ],
    );
  $("prev").onclick = () => home(index - 1);
  $("next").onclick = () => home(index + 1);
  $("start").onclick = () => start();
  $("stop").onclick = pause;
  const pad = $("game");
  pad.onpointerdown = (e) => {
    if (mode !== "run" || held !== null || e.target.closest("button") || e.button > 0) return;
    e.preventDefault();
    held = e.pointerId;
    pad.setPointerCapture(held);
    started = true;
    tapped = 0.098;
    origin = e.clientX;
    span = Math.min(106, innerWidth * 0.215);
    const drag = $("drag");
    $("hint").classList.toggle("upper", e.clientY > innerHeight - 172);
    Object.assign(drag.style, {
      display: "block",
      left: clamp(origin, span + 12, innerWidth - span - 12) + "px",
      top: clamp(e.clientY, 95, innerHeight - 35) + "px",
      width: 2 * span + "px",
    });
    drag.firstChild.style.left = "50%";
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== held) return;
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
      if (mode === "pause") resume();
      else pause();
      return;
    }
    if (mode !== "run") return;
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
    const pct = clamp(s.d / s.l.len, 0, 1);
    $("done").style.width = pct * 100 + "%";
    $("fill").style.width = s.fuel + "%";
    $("fill").style.background = s.lock || s.fuel < 20 ? "#ff9251" : "";
    text($("power"), s.lock ? "回气中" : Math.round(s.fuel) + "%");
    text($("clock"), time(s.time));
    text($("score"), String(s.beans));
    Array.from($("hp").children).forEach((el, i) => el.classList.toggle("gone", i >= s.hp));
    $("flash").style.opacity = clamp((s.hit - 1.04) * 2.8, 0, 1);
    text(
      $("hint"),
      !started
        ? "按住放屁推进　左右拖动转向"
        : s.lock
          ? "气用光啦，松手回气"
          : until > s.time
            ? msg
            : s.time < 3.6
              ? "松手滑行回气　吃绿豆补气"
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
    tick(s, down, angle || steer, dt);
    tapped -= dt;
    for (const event of s.events) {
      if (event === "hurt") {
        sound("splash", 0.84);
        hint("撞到了！  −1 ♥");
        World.splash(s);
      }
      if (event === "jump") {
        hint("起飞！");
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
    if (s.thrust && s.time >= nextPuff) {
      sound("puff", 0.8 + Math.random() * 0.38, 0.36);
      nextPuff = s.time + 0.51;
    }
    if (s.result) {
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
