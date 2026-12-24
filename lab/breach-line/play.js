(async () => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    set = (id, s) => {
      if ($(id).textContent !== String(s)) $(id).textContent = s;
    };
  const pad = (n) => String(n).padStart(2, "0"),
    clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  let view,
    g,
    mode = "home",
    menu = true,
    last = performance.now(),
    acc = 0,
    sceneTime = 0,
    yaw = 0.18,
    drag = null,
    hand = null,
    aim = null,
    boost = "",
    spent = new Set(),
    toast = 0,
    tip = "",
    lastLand = 0,
    cache = -1;
  const key = "breach-line-01",
    levels = Breach.stages;
  let save = { open: 0, stars: [], muted: false };
  try {
    Object.assign(save, JSON.parse(localStorage.getItem(key)) || {});
  } catch {}
  save.open = clamp(save.open | 0, 0, levels.length - 1);
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(save));
    } catch {}
  };
  let audio,
    buffers = {},
    voices = new Set();
  function enable() {
    if (save.muted) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        for (const n of ["launch", "blast", "rubble", "bolt", "take"]) {
          const f = n + ".wav";
          fetch(window.sounds?.[f] || f)
            .then((r) => r.arrayBuffer())
            .then((b) => audio.decodeAudioData(b))
            .then((b) => (buffers[n] = b))
            .catch(() => {});
        }
      }
      if (audio.state === "suspended") audio.resume();
    } catch {}
  }
  function play(name, vol, rate = 1, delay = 0) {
    if (!audio || !buffers[name] || save.muted || document.hidden) return;
    const s = audio.createBufferSource(),
      a = audio.createGain();
    s.buffer = buffers[name];
    a.gain.value = vol;
    s.playbackRate.value = rate;
    s.connect(a);
    a.connect(audio.destination);
    s.start(audio.currentTime + delay);
    voices.add(s);
    s.onended = () => {
      voices.delete(s);
      a.disconnect();
    };
  }
  function hush() {
    for (const v of voices) v.stop();
    voices.clear();
  }
  document.addEventListener("pointerdown", enable, true);
  const ctx = $("overlay").getContext("2d");
  function notice(s, seconds = 1.6) {
    tip = s;
    toast = g.time + seconds;
  }
  function event(name, p, d) {
    if (menu) return;
    view.effect(name, p, d);
    if (name === "launch") {
      play("launch", 0.73, 0.94);
      play("bolt", 0.41, 0.84, 0.43);
    }
    if (name === "blast") play("blast", d > 1 ? 0.62 : 0.79, d > 1 ? 0.82 : 1);
    if (name === "miss") notice("火箭弹飞出目标区");
    if (name === "land" && g.time - lastLand > 0.35) {
      play("rubble", clamp(d / 70000, 0.18, 0.52), 0.76 + Math.random() * 0.32);
      lastLand = g.time;
    }
    if (name === "down" && g.chain > 1) {
      play("take", 0.23, 1 + 0.055 * Math.min(9, g.chain));
      $("chain").animate(
        [
          { scale: 1.25, opacity: 0.2 },
          { scale: 1, opacity: 1 },
        ],
        { duration: 186 },
      );
    }
  }
  function start(i, preview = false) {
    hush();
    if (g) g.dispose();
    view.clear();
    menu = preview;
    mode = menu ? "home" : "play";
    hand = aim = drag = null;
    spent.clear();
    boost = "";
    cache = -1;
    yaw = 0.16;
    lastLand = -1;
    acc = sceneTime = 0;
    g = Breach.create(i, event);
    $("modal").hidden = true;
    $("game").hidden = menu;
    $("home").hidden = !menu;
    set("level", "任务 " + pad(save.open + 1) + "　" + levels[save.open].name);
    set(
      "record",
      "★ " + save.stars.reduce((sum, n) => sum + (n || 0), 0) + " / " + levels.length * 3,
    );
    set("round", "OP. " + pad(i + 1));
    set("mission", g.level.name);
    set("total", g.targets.length);
    set("audio", save.muted ? "音效关" : "音效开");
    set("chain", "");
    set("tip", "");
    for (const b of $("tools").children) {
      const unlock = { radar: 0, heavy: 1, drone: 2 }[b.dataset.do];
      b.dataset.lock = String(unlock > i);
      b.disabled = false;
      b.classList.remove("on");
      b.querySelector("small").textContent =
        unlock > i
          ? "第" + (unlock + 1) + "关"
          : { radar: "雷达", heavy: "重弹", drone: "无人机" }[b.dataset.do];
    }
    notice(i === 0 ? "点按发射　瞄准底层支柱" : "击倒所有红标守卫", 4.4);
    last = performance.now();
    view.render(g, 0, 0, menu, yaw, null);
    hud();
  }
  function hud() {
    if (menu) return;
    set("kills", g.down);
    if (cache !== g.ammo) {
      cache = g.ammo;
      set("ammo", g.ammo);
      $("bars").innerHTML =
        "<i></i>".repeat(g.ammo) + '<i class="empty"></i>'.repeat(g.level.ammo - g.ammo);
    }
    set("chain", g.chain > 1 && g.time - g.lastDown < 1.38 ? "×" + g.chain + " 连击" : "");
    set(
      "tip",
      g.down === g.targets.length
        ? "目标已清除"
        : g.time < toast
          ? tip
          : boost === "heavy"
            ? "重弹就绪　点击目标区域"
            : !g.ammo
              ? "正在确认倒塌结果"
              : g.time < g.fireAt
                ? "重新装填…"
                : "",
    );
    const w = innerWidth,
      h = innerHeight,
      k = Math.min(devicePixelRatio, 2),
      cv = $("overlay");
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
    }
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const b of view.boards) {
      const { x, y } = view.project(b.p);
      ctx.save();
      ctx.translate(x, y);
      if (g.time < g.scan) {
        ctx.strokeStyle = "#ffcc5d";
        ctx.lineWidth = 2;
        ctx.strokeRect(-11, -3, 22, 32);
        ctx.fillStyle = "#ff9d2166";
        ctx.fillRect(-10, -2, 20, 30);
      }
      ctx.fillStyle = "#ff502c";
      ctx.strokeStyle = "#371413";
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, -5);
      ctx.lineTo(0, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (aim) {
      ctx.save();
      ctx.translate(aim.x, aim.y);
      ctx.strokeStyle = boost ? "#ffc040" : "#fff";
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 3;
      ctx.lineWidth = 2;
      const r = g.time < g.fireAt ? 22 : 14;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(r - 5, 0);
        ctx.lineTo(r + 6, 0);
        ctx.stroke();
      }
      ctx.fillStyle = "#ff572d";
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }
  }
  const btn = (key, s, cls = "") =>
    '<button class="' + cls + '" data-do="' + key + '">' + s + "</button>";
  const main = (key, s) => btn(key, s, "primary");
  function modal(title, body, kind = "panel") {
    hand = drag = aim = null;
    mode = kind;
    $("panel").innerHTML = "<h2>" + title + "</h2>" + body;
    $("modal").hidden = false;
    $("panel").scrollTop = 0;
  }
  function pause() {
    if (mode !== "play") return;
    hush();
    modal(
      "行动暂停",
      "<p>" +
        g.level.name +
        "　/　剩余 " +
        g.ammo +
        " 发</p>" +
        main("resume", "继续行动") +
        btn("reset", "重新开始") +
        btn("sound", save.muted ? "开启音效" : "关闭音效") +
        btn("home", "返回主菜单"),
      "pause",
    );
  }
  function finish() {
    const stars = g.won
      ? 1 + Number(g.ammo >= 1) + Number(g.ammo >= Math.ceil(g.level.ammo * 0.35) && !g.assist)
      : 0;
    if (g.won) {
      save.stars[g.index] = Math.max(stars, save.stars[g.index] || 0);
      save.open = Math.max(save.open, Math.min(g.index + 1, levels.length - 1));
      persist();
      play("take", 0.67);
    }
    const done = g.won && g.index === levels.length - 1;
    modal(
      done ? "港区已清空" : g.won ? "行动成功" : "弹药耗尽",
      (g.won
        ? '<div class="score">' + "★".repeat(stars) + "☆".repeat(3 - stars) + "</div>"
        : "<p>试着炸开相邻的承重柱，让楼板砸向守卫。</p>") +
        "<p>" +
        g.level.name +
        '</p><div class="results"><p><b>' +
        g.down +
        " / " +
        g.targets.length +
        "</b>目标</p><p><b>" +
        g.broken +
        "</b>破坏构件</p><p><b>×" +
        g.peak +
        "</b>最高连击</p></div>" +
        (g.won
          ? done
            ? main("map", "选择关卡")
            : main("next", "下一关　" + levels[g.index + 1].name)
          : main("reset", "再试一次")) +
        (g.won ? btn("reset", "重新挑战") : btn("map", "选择关卡")) +
        btn("home", "主菜单"),
      "result",
    );
  }
  function action(id, el) {
    if (id === "sound") {
      save.muted = !save.muted;
      persist();
      if (save.muted) hush();
      else enable();
      el.textContent = save.muted ? "音效关" : "音效开";
      if (mode === "pause") {
        mode = "play";
        pause();
      }
      return;
    }
    if (id === "play") return start(save.open);
    if (id === "home") return start(save.open, true);
    if (id === "reset") return start(g.index);
    if (id === "next") return start(g.index + 1);
    if (id === "pause") return pause();
    if (id === "resume") {
      mode = "play";
      $("modal").hidden = true;
      last = performance.now();
      return;
    }
    if (id === "how")
      return modal(
        "行动手册",
        '<div class="desc"><p><b>点按发射</b>　点击建筑发射火箭弹，按住可拖动准星，松开发射。拖动右下角按钮可绕楼观察。</p><p><b>连锁倒塌</b>　拆掉底层承重柱，利用楼板倾覆、碎块撞击和油桶殉爆击倒所有红标守卫。最后一发打完会等待废墟落定。</p><p><b>每关支援</b>　雷达标记遮挡目标。第二关起可用重弹，第三关起可派无人机从上方攻击。各可用一次。</p><p><b>三星目标</b>　通关得一星，有余弹得两星。保留至少 35% 弹药且不用重弹和无人机可得三星。</p></div>' +
          main("home", "明白了"),
      );
    if (id === "map")
      return modal(
        "选择关卡",
        levels
          .map(
            (l, i) =>
              '<button data-do="level' +
              i +
              '" class="level" ' +
              (i > save.open ? "disabled" : "") +
              ">" +
              pad(i + 1) +
              "　" +
              l.name +
              "<span>" +
              (i > save.open ? "未解锁" : save.stars[i] ? "★".repeat(save.stars[i]) : "进入") +
              "</span></button>",
          )
          .join("") + btn("home", "主菜单"),
      );
    if (id.startsWith("level")) return start(+id.slice(5));
    if (mode !== "play" || spent.has(id) || g.down === g.targets.length) return;
    if (el.dataset.lock === "true") return notice(el.innerText.replace(/\s/g, "") + "解锁");
    if (id === "heavy") {
      boost = boost ? "" : "heavy";
      el.classList.toggle("on", !!boost);
      toast = 0;
      return;
    }
    if (id === "radar") {
      g.scan = g.time + 6;
      notice("雷达扫描　目标已标记");
      play("take", 0.52);
    }
    if (id === "drone") {
      const target = g.targets
        .filter((x) => !x.dead)
        .sort((a, b) => a.b.translation().y - b.b.translation().y)[0];
      const p = new THREE.Vector3().copy(target.b.translation());
      const from = p.clone().add(new THREE.Vector3(2, 18, -1));
      for (const a of [0, 0.9, -0.9, 1.95, -1.95, Math.PI]) {
        const dir = new THREE.Vector3(17 * Math.sin(a), 4, 17 * Math.cos(a));
        const source = p.clone().add(dir);
        const first = g.ray(source, dir.normalize().negate(), 19);
        if (first?.o === target) {
          from.copy(source);
          break;
        }
      }
      if (!g.launch(from, p, "drone")) return notice("装填中", 0.55);
    }
    spent.add(id);
    el.disabled = true;
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-do]");
    if (el && !el.disabled) action(el.dataset.do, el);
  });
  const field = $("field");
  function point(e) {
    return { x: e.clientX, y: e.clientY };
  }
  field.onpointerdown = (e) => {
    if (mode !== "play" || hand || drag || e.button !== 0) return;
    e.preventDefault();
    field.setPointerCapture(e.pointerId);
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY };
    aim = point(e);
  };
  field.onpointermove = (e) => {
    if (mode === "play" && (hand?.id === e.pointerId || (e.pointerType === "mouse" && !hand)))
      aim = point(e);
  };
  field.onpointerleave = () => {
    if (!hand) aim = null;
  };
  field.onpointercancel = () => {
    hand = aim = null;
  };
  field.onpointerup = (e) => {
    if (mode !== "play" || hand?.id !== e.pointerId) return;
    hand = null;
    aim = point(e);
    if (g.time < g.fireAt || g.down === g.targets.length) return;
    const { origin, target } = view.aim(aim.x, aim.y, g);
    if (g.launch(origin, target, boost || "normal")) {
      if (boost) {
        const b = document.querySelector('[data-do="heavy"]');
        b.classList.remove("on");
        b.disabled = true;
        spent.add(boost);
        boost = "";
      }
      toast = 0;
    }
    if (e.pointerType !== "mouse") aim = null;
  };
  const orbit = $("orbit");
  orbit.onpointerdown = (e) => {
    if (!hand) {
      drag = { id: e.pointerId, x: e.clientX, y: yaw };
      orbit.setPointerCapture(e.pointerId);
      aim = null;
    }
  };
  orbit.onpointermove = (e) => {
    if (drag?.id === e.pointerId)
      yaw = clamp(
        drag.y + ((drag.x - e.clientX) / Math.min(innerWidth, innerHeight)) * 2,
        -0.68,
        0.68,
      );
  };
  orbit.onpointercancel = orbit.onpointerup = () => (drag = null);
  window.onblur = pause;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.onkeydown = (e) => {
    if (e.key === "Escape") {
      if (mode === "play") pause();
      else if (mode === "pause") action("resume");
      else if (mode !== "home") action("home");
    }
    if (mode === "play" && ["ArrowRight", "ArrowLeft"].includes(e.key))
      yaw = clamp(yaw + (e.key === "ArrowRight" ? 0.065 : -0.065), -0.68, 0.68);
  };
  let prevDraw = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (document.hidden || (mode !== "home" && mode !== "play") || (menu && ms - prevDraw < 56))
      return;
    prevDraw = ms;
    const dt = clamp((ms - last) / 1000, 0, 0.12);
    last = ms;
    sceneTime += dt;
    if (!menu) {
      acc += dt;
      while (acc >= Breach.dt && g.won === null) {
        g.step();
        acc -= Breach.dt;
      }
    }
    view.render(g, sceneTime, dt, menu, yaw, aim);
    hud();
    if (g.won !== null) finish();
  }
  try {
    await RAPIER.init();
    view = buildView($("scene"));
    start(save.open, true);
    $("status").hidden = true;
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    set("status", "无法启动 3D 场景，请检查浏览器 WebGL 和 WebAssembly 支持。");
  }
})();
