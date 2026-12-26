async function startWalk(art) {
  const T = THREE,
    renderer = new T.WebGLRenderer({ canvas: sea, antialias: false });
  const world = createBay(renderer, art),
    { scene, camera, shore, ground, tide } = world;
  const island = landscape(world);
  let budget = 1130000;
  function layout() {
    W = innerWidth;
    H = innerHeight;
    aspect = W / H;
    camera.aspect = aspect;
    camera.fov = aspect < 0.85 ? 78 : 66;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, Math.sqrt(budget / W / H)));
    renderer.setSize(W, H, false);
    dpr = Math.min(devicePixelRatio, 2);
    play.width = W * dpr;
    play.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  layout();
  addEventListener("resize", layout);
  const start = { x: 0, z: 3.64, yaw: 1.04, pitch: -0.305 },
    state = { ...start };
  const V = (...v) => new T.Vector3(...v),
    up = V(0, 1, 0),
    rnd = prng(83182);
  const len = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const plane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ball = new T.SphereGeometry(1, 14, 9);
  function mesh(group, geometry, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, mat);
    group.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function ell(group, mat, x, y, z, w, h, d) {
    const m = mesh(group, ball, mat, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function plastic(color) {
    return new T.MeshPhongMaterial({ color, shininess: 27 });
  }
  function smudge() {
    const c = sheet(96),
      g = c.getContext("2d"),
      grad = g.createRadialGradient(48, 48, 3, 48, 48, 48);
    grad.addColorStop(0, "#2c1400f7");
    grad.addColorStop(0.63, "#32170387");
    grad.addColorStop(1, "#48200800");
    g.fillStyle = grad;
    g.fillRect(0, 0, 96, 96);
    return new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    });
  }
  const shadow = smudge(),
    sand = plastic(0xc3955e),
    hole = plastic(0x422a13),
    eye = plastic(0x11151c);
  const bubble = new T.MeshPhongMaterial({
    color: 0xcaf7ff,
    transparent: true,
    opacity: 0.61,
    shininess: 90,
  });
  const ring = new T.TorusGeometry(0.36, 0.14, 9, 24).rotateX(-Math.PI / 2);
  const models = species.map((s) => {
    const body = new T.Group();
    if (s.kind === "crab") {
      const carapace = plastic(s.i === 8 ? 0xdb4014 : 0x187599),
        pincer = plastic(s.i === 8 ? 0xff6623 : 0x49b8cb);
      ell(body, carapace, 0, 0.32, 0, 0.55, 0.3, 0.43);
      for (let sign of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          let z = i * 0.175 - 0.3,
            h = 0.3 + i * 0.018;
          ell(body, carapace, sign * 0.59, h, z, 0.3, 0.055, 0.053).rotation.z = sign * 0.28;
          ell(body, pincer, sign * 0.92, h * 0.65, z, 0.056, 0.29, 0.037).rotation.z = sign * 0.53;
        }
        ell(body, pincer, sign * 0.65, 0.33, 0.51, 0.22, 0.175, 0.28);
        ell(body, carapace, sign * 0.51, 0.34, 0.72, 0.07, 0.08, 0.19).rotation.y = -sign * 0.44;
        ell(body, eye, sign * 0.22, 0.52, 0.32, 0.064, 0.08, 0.057);
      }
    } else {
      const pixels = icons[s.i].getContext("2d").getImageData(0, 0, 256, 256).data;
      let shape = new T.PlaneGeometry(2, 2, 32, 32).rotateX(-Math.PI / 2);
      const p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          z = p.getZ(i),
          r = Math.hypot(x, z);
        let height = 0.55 * Math.sqrt(Math.max(0, 1 - r * r));
        if (s.kind === "fan") height *= 0.82 + 0.14 * Math.cos(38 * Math.atan2(x, z + 0.77));
        if (s.kind === "star") height = 0.33 * (1 - 0.82 * r);
        if (s.kind === "cowrie") height = 0.8 * Math.sqrt(Math.max(0, 1 - 1.91 * x * x - z * z));
        let coverage = 0;
        for (let a = -12; a <= 12; a += 6)
          for (let b = -12; b <= 12; b += 6) {
            const u = Math.round(127.5 * (1 + x) + a),
              v = Math.round(127.5 * (1 + z) + b);
            if (u >= 0 && u < 256 && v >= 0 && v < 256 && pixels[4 * (u + v * 256) + 3] > 100)
              coverage++;
          }
        p.setY(i, (height * Math.max(0, coverage - 10)) / 15);
      }
      shape.computeVertexNormals();
      let map = new T.CanvasTexture(icons[s.i]);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const mat = new T.MeshPhongMaterial({
        map,
        alphaTest: 0.32,
        side: T.DoubleSide,
        shininess: 32,
      });
      mesh(body, shape, mat);
      // The underside tapers into the wet sand.
      let base = mesh(body, shape, mat);
      base.scale.y = -0.32;
    }
    return body;
  });
  function addFind(x, z, id, type) {
    const root = new T.Group(),
      body = models[id].clone();
    scene.add(root);
    root.add(body);
    let r = (id === 3 || id === 10 ? 0.235 : 0.18) * (0.95 + 0.22 * rnd());
    let dark = mesh(root, plane, shadow, -0.078, 0.026, 0.072);
    dark.scale.setScalar(1.15);
    if (type === 1) {
      ell(root, hole, 0, 0.031, 0, 0.39, 0.069, 0.39);
      mesh(root, ring, sand, 0, 0.04);
      for (let j = 0; j < 12; j++)
        ell(
          root,
          sand,
          0.51 * Math.sin(j * 2.39),
          0.057,
          0.51 * Math.cos(j * 2.39),
          0.125,
          0.09 * rnd(),
          0.096,
        );
    }
    body.rotation.y = type === 2 ? -0.15 : rnd() * tau;
    root.scale.setScalar(r);
    items.push({
      root,
      body,
      x,
      z,
      id,
      type,
      baseX: x,
      r,
      seed: rnd() * tau,
      cm: (species[id].cm * (0.53 + rnd() * 0.85)).toFixed(1),
      bubbles: type === 1 ? [0, 1, 2].map(() => ell(root, bubble, 0, 0, 0, 0.1, 0.1, 0.1)) : [],
    });
  }
  addFind(2.42, 2.4, 0, 0);
  addFind(3.76, 1.66, 3, 0);
  addFind(3.55, 3.98, 8, 2);
  addFind(4.4, 2.88, 1, 1);
  function spawn(id) {
    for (let tries = 0; tries < 50; tries++) {
      const x = rnd() * 46 - 23,
        z = shore(x) + rnd() * 6.35 - 0.38;
      if (
        len(state, { x, z }) < 3.6 ||
        island.solids.some((b) => len(b, { x, z }) < b.r + 0.83) ||
        items.some((b) => len(b, { x, z }) < 1.38)
      )
        continue;
      addFind(x, z, id, species[id].kind === "crab" ? 2 : id === 6 || id === 1 ? 1 : 0);
      return;
    }
  }
  for (let id of [10, 11, ...Array(4).fill([0, 5, 8, 1, 3, 4, 0, 7, 9, 6, 2, 1]).flat()]) spawn(id);

  const stick = $("#stick"),
    take = $("#take"),
    low = $("#low"),
    target = $("#target"),
    keys = new Set();
  $("#walkUI").hidden = false;
  $("#beach").classList.add("walking");
  let sx = 0,
    sy = 0,
    stickId = null,
    near,
    goal,
    crouch = false,
    height = 1.55,
    step = 0,
    pace = 0,
    visible = [],
    refill = [];
  function setLow(v) {
    crouch = v;
    low.textContent = v ? "站起" : "蹲下";
    low.setAttribute("aria-pressed", String(v));
  }
  low.onclick = () => setLow(!crouch);
  function setStick(x = 0, y = 0) {
    let max = stick.clientWidth * 0.33,
      f = Math.max(max, Math.hypot(x, y));
    sx = x / f || 0;
    sy = y / f || 0;
    stick.firstElementChild.style.transform = "translate(" + sx * max + "px," + sy * max + "px)";
  }
  function joystick(e) {
    if (stickId !== e.pointerId) return;
    const b = stick.getBoundingClientRect();
    setStick(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2);
  }
  stick.onpointerdown = (e) => {
    if (stickId !== null) return;
    goal = null;
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    joystick(e);
  };
  stick.onpointermove = joystick;
  stick.onlostpointercapture =
    stick.onpointerup =
    stick.onpointercancel =
      (e) => {
        if (stickId === e.pointerId) {
          stickId = null;
          setStick();
        }
      };
  function resetInput() {
    keys.clear();
    stickId = drag = goal = null;
    setStick();
  }
  addEventListener("blur", resetInput);
  document.addEventListener("visibilitychange", resetInput);
  panel.addEventListener("close", resetInput);
  $("#home").onclick = () => {
    resetInput();
    Object.assign(state, start);
    setLow(false);
    height = 1.55;
    tip("回到金贝湾入口", 1700);
  };
  function act(p) {
    if (!p || !items.includes(p.o)) return tip("低头看看附近的沙滩，靠近后再试试", 2100);
    if (p.d > 2.9) {
      goal = p.o;
      tip("正在靠近　·　移动或转头可取消", 1600);
      return;
    }
    if (p.wet) return tip("等浪退一点再试试", 1700);
    let o = p.o;
    takeFind(p, p.x, p.y);
    if (!items.includes(o)) {
      scene.remove(o.root);
      near = null;
      visible = visible.filter((q) => q.o !== o);
      refill.push({ at: clock + 8 + rnd() * 6, id: o.id });
    }
  }
  take.onclick = () => act(near);
  addEventListener("keydown", (e) => {
    if (panel.open) return;
    if (/^Arrow/.test(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    wake();
    if (e.code === "KeyC") setLow(!crouch);
    if (e.code === "KeyE" && !resting) act(near);
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  play.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    goal = null;
    play.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch };
  };
  play.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    let x = e.clientX - drag.x,
      y = e.clientY - drag.y;
    if (Math.hypot(x, y) < 5 && !drag.moved) return;
    drag.moved = true;
    const rate = 2.63 / Math.max(420, Math.min(W, H));
    state.yaw = drag.yaw - x * rate;
    state.pitch = clamp(drag.pitch + y * rate, -1.54, 1.31);
  };
  play.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved && !resting) {
      let x = e.clientX,
        y = e.clientY;
      let hit = visible
        .map((p) => ({ p, r: Math.hypot(x - p.x, y - p.y) }))
        .filter((a) => a.r < Math.max(27, a.p.sz * 0.65))
        .sort((a, b) => a.r - b.r)[0];
      if (hit) act(hit.p);
      else if (y > H * 0.46) tip("拖动转头，点贝壳或冒泡的小洞", 1700);
    }
    drag = null;
  };
  play.onpointercancel = play.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  // Reuse a short trail of depressions, washed away when the wave reaches them.
  function soleMap() {
    const c = sheet(80, 144),
      g = c.getContext("2d");
    for (const [offset, color] of [
      [3, "#fff2c687"],
      [0, "#542c1266"],
    ]) {
      g.fillStyle = color;
      g.filter = "blur(1.7px)";
      function part(x, y, a, b, ang = 0) {
        g.beginPath();
        g.ellipse(x, y + offset, a, b, ang, 0, tau);
        g.fill();
      }
      part(39, 112, 18, 23);
      part(42, 54, 24, 26, 0.36);
      part(52, 82, 10, 26, 0.16);
      for (let i = 0; i < 5; i++) part(19 + 11 * i, 17 + i * i * 0.77, 7 - i * 0.78, 9 - i * 0.93);
    }
    return new T.CanvasTexture(c);
  }
  const sole = soleMap();
  let footprints = Array.from({ length: 26 }, () => {
    const mark = mesh(
      scene,
      plane,
      new T.MeshBasicMaterial({
        map: sole,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    mark.visible = false;
    return mark;
  });
  let feet = 0;
  function footfall(x, z) {
    const h = ground(x, z);
    if (h < tide(x, z, clock)) {
      world.uniforms.splash.value.set(x, z, clock);
      fx("water");
      return;
    }
    let mark = footprints[feet++ % footprints.length],
      sign = feet % 2 ? 1 : -1;
    x += sign * 0.104 * Math.cos(state.yaw);
    z += sign * 0.104 * Math.sin(state.yaw);
    mark.visible = true;
    mark.userData.start = clock;
    const y = ground(x, z);
    mark.position.set(x, y + 0.005, z);
    mark.scale.set(0.084 * sign, 1, 0.158);
    mark.quaternion.setFromUnitVectors(
      up,
      V((y - ground(x + 0.04, z)) * 25, 1, (y - ground(x, z + 0.04)) * 25).normalize(),
    );
    mark.rotateY(-state.yaw - sign * 0.098);
  }
  function move(dt) {
    const key = (a, b) => +(keys.has(a) || keys.has(b));
    let u = sx + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft");
    let v = -sy + key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown");
    let speed = crouch ? 1.31 : keys.has("ShiftLeft") || keys.has("ShiftRight") ? 4.7 : 2.56;
    const mag = Math.max(1, Math.hypot(u, v));
    if (u || v) goal = null;
    if (goal) {
      let dx = goal.x - state.x,
        dz = goal.z - state.z,
        d = Math.hypot(dx, dz);
      let angle = Math.atan2(dx, -dz) - state.yaw;
      state.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-9 * dt));
      state.pitch = mix(state.pitch, -Math.atan2(height, d), 1 - Math.exp(-8 * dt));
      if (d <= 1.79) goal = null;
      else v = 1;
    }
    let dx = ((u * Math.cos(state.yaw) + v * Math.sin(state.yaw)) * speed * dt) / mag,
      dz = ((u * Math.sin(state.yaw) - v * Math.cos(state.yaw)) * speed * dt) / mag;
    let x = clamp(state.x + dx, -26, 26),
      z = shore(x) + clamp(state.z + dz - shore(x), -4.1, 10.6);
    for (let b of island.solids) {
      const d = Math.hypot(x - b.x, z - b.z),
        margin = b.r + 0.23;
      if (d < margin && d > 0.0001) {
        x = b.x + ((x - b.x) * margin) / d;
        z = b.z + ((z - b.z) * margin) / d;
        if (goal) {
          goal = null;
          tip("前面有障碍，换个方向试试", 1700);
        }
      }
    }
    const dist = Math.hypot(x - state.x, z - state.z);
    if (Math.abs(x) <= 26.001 && z - shore(x) >= -4.101 && z - shore(x) <= 10.601 && dist < 0.62) {
      state.x = x;
      state.z = z;
    }
    if (Math.floor((step + dist * 4.05) / 3) > Math.floor(step / 3)) footfall(state.x, state.z);
    for (let m of footprints) {
      if (!m.visible) continue;
      const { x, y, z } = m.position;
      if (tide(x, z, clock) > y || clock - m.userData.start > 22) m.visible = false;
      m.material.opacity = clamp((22 - clock + m.userData.start) / 5);
    }
    step += dist * 4.05;
    pace = mix(pace, clamp(dist * 25), 1 - Math.exp(-10 * dt));
    height = mix(height, crouch ? 0.68 : 1.55, 1 - Math.exp(-9 * dt));
    camera.position.set(
      state.x,
      Math.max(0.39, ground(state.x, state.z) + height + Math.sin(step) * 0.024 * pace),
      state.z,
    );
    camera.rotation.set(state.pitch, -state.yaw, 0.006 * Math.cos(step * 0.5) * pace, "YXZ");
    camera.updateMatrixWorld();
  }
  function finds() {
    visible = [];
    near = null;
    const focal = (H * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
    for (let o of items) {
      let { root, body, z, type, r, seed } = o;
      if (type === 2) o.x = o.baseX + 0.44 * Math.sin(seed + clock * 1.63);
      let x = o.x,
        d = len(state, o);
      root.visible =
        d < 12.5 &&
        ((x - state.x) * Math.sin(state.yaw) - (z - state.z) * Math.cos(state.yaw) > -0.55 ||
          d < 1.5);
      if (!root.visible) continue;
      let h = ground(x, z);
      root.position.set(x, h + 0.006, z);
      root.quaternion.setFromUnitVectors(
        up,
        V((h - ground(x + 0.04, z)) * 25, 1, (h - ground(x, z + 0.04)) * 25).normalize(),
      );
      if (type === 2) {
        body.position.y = 0.045 * Math.sin(clock * 20 + seed);
        body.rotation.z = 0.074 * Math.sin(clock * 15 + seed);
      }
      if (type === 1) {
        body.visible = !!o.dug;
        body.scale.setScalar(0.68);
        body.position.y = 0.1;
        o.bubbles.forEach((b, j) => {
          let a = (seed + clock * 0.61 + j / 3) % 1;
          b.position.set(0.13 * Math.sin(a * 7 + j), a * 1.72, 0.1 * Math.cos(j));
          b.scale.setScalar(0.12 * Math.sin(a * Math.PI));
        });
      }
      let pos = V(x, h + r * 0.24, z),
        dist = pos.distanceTo(camera.position);
      pos.project(camera);
      if (pos.z > 1 || pos.z < -1 || Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1) continue;
      if (
        island.solids.some((b) => {
          let a = ((b.x - state.x) * (x - state.x) + (b.z - state.z) * (z - state.z)) / (d * d);
          return (
            a > 0 &&
            a < 1 &&
            Math.hypot(mix(state.x, x, a) - b.x, mix(state.z, z, a) - b.z) < b.r * 0.84
          );
        })
      )
        continue;
      const p = {
        o,
        x: W * (1 + pos.x) * 0.5,
        y: H * (1 - pos.y) * 0.5,
        d,
        sz: clamp((focal * 2 * r) / dist, 28, 125),
        wet: tide(x, z, clock) > h + 0.058,
      };
      p.score = Math.hypot(pos.x, pos.y) + d * 0.112 + (p.wet ? 0.28 : 0);
      visible.push(p);
      if (d <= 2.9 && (!near || p.score < near.score)) near = p;
    }
    let label = near
      ? near.wet
        ? "等待退潮"
        : near.o.type === 1 && !near.o.dug
          ? "冒泡的沙洞"
          : species[near.o.id].name
      : "";
    if (target.textContent !== label) target.textContent = label;
    if (near) {
      target.style.left = clamp(near.x, 60, W - 60) + "px";
      target.style.top = near.y - near.sz * 0.52 - 32 + "px";
    }
    const verb = near
      ? species[near.o.id].kind === "star"
        ? "拍照"
        : ["拾取", "挖沙", "夹蟹"][near.o.type]
      : "互动";
    if (take.textContent !== verb) take.textContent = verb;
    take.classList.toggle("ready", !!near && !near.wet);
    if (refill.length && refill[0].at < clock) spawn(refill.shift().id);
  }
  $("#help").onclick = () =>
    show(
      "金贝湾 · 自由探索",
      "<h3>走到海边</h3><p>左下摇杆控制方向，在空白处滑动转头。向上滑可以低头，蹲下后可以贴近沙滩。房子图标可回到起点。</p><h3>发现与收集</h3><p>轻点远处的贝壳能自动走近。对准附近的目标点互动，或直接点它。用小铲挖两次冒泡的洞，用蟹钳夹住螃蟹，给海星拍照。工具不对时会先自动换工具。浪花盖住目标时，请等它退去。</p><h3>电脑操作</h3><p>WASD 或方向键行走，按住 Shift 加速，按住鼠标拖动转头。C 蹲下，E 互动，数字 1–3 切换工具。图鉴保存在当前浏览器。</p>",
    );
  let slow = 0;
  function frame(ms) {
    if (last && ms - last > 43 && ms - last < 1600) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow >= 14 && budget > 440000) {
      budget = Math.round(budget * 0.62);
      slow = 0;
      layout();
    }
    const dt = last ? clamp((ms - last) / 1000, 0, 0.098) : 0.016;
    last = ms;
    clock += dt;
    if (panel.open) resetInput();
    sunset = mix(sunset, day, 1 - Math.exp(-2.2 * dt));
    move(dt);
    world.update(clock, sunset);
    island.update(clock);
    finds();
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    if (!resting) effects();
    let wave = Math.sin(clock * 0.91 + 0.36 * state.x - 0.43 * shore(state.x));
    if (audio && sound) {
      surf.gain.setTargetAtTime(0.153 + 0.112 * wave, audio.currentTime, 0.12);
      filter.frequency.setTargetAtTime(930 + 510 * wave, audio.currentTime, 0.18);
    }
    let status =
      Math.cos(clock * 0.91 + 0.36 * state.x - 0.43 * shore(state.x)) > 0 ? "海浪涌来" : "潮水渐退";
    if ($("#tide").textContent !== status) $("#tide").textContent = status;
    requestAnimationFrame(frame);
  }
  frame(performance.now());
  started = true;
  $("#loading").hidden = true;
  tip(
    matchMedia("(pointer:coarse)").matches
      ? "左侧摇杆移动　·　滑动画面转头　·　点贝壳拾取"
      : "WASD 移动　·　拖动转头　·　C 蹲下　·　E 互动",
    5300,
  );
}
