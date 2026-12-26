// Shared by the browser and the fixed-step simulation checks. One world unit = one metre.
const Rapids = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const levels = [
    {
      name: "椰风浅湾",
      len: 224,
      par: 27,
      amp: 4.7,
      rate: 0.054,
      seed: 772,
      layout: "bmp>bs!bwm>ob!psm>bw",
    },
    {
      name: "蜜桃峡谷",
      len: 288,
      par: 35,
      amp: 6.4,
      rate: 0.062,
      seed: 233,
      layout: "bwm>sob!wpms>bw!pmws>pbms",
    },
    {
      name: "薄荷急流",
      len: 340,
      par: 42,
      amp: 7.8,
      rate: 0.068,
      seed: 699,
      layout: "bsmow>bp!mws>opbm!pwms>wsbmp",
    },
  ];
  levels.push(...(typeof module !== "undefined" ? require("./courses.js") : JetCourses));
  const regions = ["椰风海岸", "极光冰峡", "枫林灯会", "月夜菌谷", "熔岩群岛"];
  levels.forEach((l, i) => {
    l.region = Math.floor(i / 3);
    l.tempo = i < 3 ? 1 + i * 0.17 : [1, 1.06, 1.16, 1.24, 1.36][l.region];
  });
  function river(l, d) {
    if (l.bends) {
      // Equally spaced centreline offsets, interpolated with continuous tangents.
      const k = l.bends,
        n = k.length - 1,
        u = clamp(d / l.len, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(u)),
        f = u - i;
      const a = k[Math.max(0, i - 1)],
        b = k[i],
        c = k[i + 1],
        e = k[Math.min(n, i + 2)];
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)));
    }
    const t = d * l.rate;
    return l.amp * (Math.sin(t) + 0.235 * Math.sin(1.71 * t));
  }
  const slope = (l, d) => (river(l, d + 0.1) - river(l, d - 0.1)) * 5;
  const banks = 5.9;
  // Configuration shared by the raised ramp, the moving hazards and the renderer.
  const ramp = {
    start: -2.1,
    lip: 1.55,
    rise: 1.38,
    velocity: 16.9,
    gravity: 35,
    speed: 17.2,
    longSpeed: 26.4,
  };
  const wheel = { y: 4.22, reach: 4.43 };
  function build(index) {
    const l = levels[index],
      objects = [];
    let lane = 1,
      switches = 0;
    const add = (kind, d, x = 0) => objects.push({ kind, d, x, used: false, id: objects.length });
    if (l.sections) {
      for (const token of l.sections.join(" ").trim().split(/\s+/)) {
        const [, pos, kind, value] = token.match(/^(\d+)([a-zA-Z!>])(-?\d+)?$/);
        const d = Number(pos),
          x = Number(value || 0);
        if (kind === "F") {
          add("island", d + 13);
          objects.at(-1).dir = x;
          add("g", d + 9, x * 3.48);
          add("t", d + 19, x * 3.48);
          add("b", d + 5, -x * 3.48);
          add("a", d + 15, -x * 3.48);
        } else if (kind === "B") {
          add(">", d, x * 1.95);
          add("R", d + 9);
        } else if (kind === "J") {
          add(">", d, x * 1.95);
          add("o", d + 8, x * 1.7);
          add("o", d + 8, x * 4.27);
        } else if (kind === "C") {
          add("current", d + 6);
          objects.at(-1).dir = x;
        } else add(kind, d, x);
      }
      return objects.sort((a, b) => a.d - b.d);
    }
    const step = (l.len - 14) / l.layout.length;
    Array.from(l.layout).forEach((kind, i) => {
      const d = 10 + step * i;
      if (kind === "!") {
        add(kind, d);
        return;
      }
      if (kind === "b") {
        add("b", d, i === 0 ? -0.64 : lane * 1.95);
        return;
      }
      if (kind === ">") {
        add(">", d, lane * 1.85);
        return;
      }
      switches++;
      if (kind === "m") {
        add("m", d, -lane * (i === 1 ? 1.6 : 1.85));
      } else if (kind === "o") {
        add("o", d, -lane * (index === 0 && i === 1 ? 2.36 : 1.5));
        add("o", d, -lane * 4.12);
      } else if (kind === "p") {
        add("p", d, 0);
      } else if (kind === "s") {
        add("s", d, 0);
      } else if (kind === "w") {
        add("w", d, 0);
      }
      if (switches % 3 !== 0) lane *= -1;
    });
    // Beans suggest safe approaches. Their placement is independent of hazard movement.
    for (let i = 0; i < l.layout.length; i++) {
      const c = l.layout[i],
        d = 10 + i * step;
      if (c === "!" || c === "b" || c === ">") continue;
      const obj = objects.find((o) => Math.abs(o.d - d) < 0.001);
      const x =
        c === "o" || c === "m"
          ? -Math.sign(obj.x) * 2.1
          : c === "p" || c === "w"
            ? i % 2
              ? 3.9
              : -3.9
            : 0;
      add("b", d - step * 0.46, x);
    }
    // The three original courses have much wider spacing (up to 23.3 m
    // to the next hazard). Their ramps carry the rider through the full set.
    for (const jump of objects.filter((o) => o.kind === ">")) {
      jump.long = true;
      for (const o of objects) {
        const dist = o.d - jump.d;
        if (dist < 5 || dist > 26) continue;
        if (o.kind === "p") o.floating = true;
        if (o.kind === "b") {
          const t = (dist - ramp.lip) / ramp.longSpeed;
          o.air = ramp.rise + ramp.velocity * t - 0.5 * ramp.gravity * t * t;
        }
      }
    }
    return objects.sort((a, b) => a.d - b.d);
  }
  function fresh(index) {
    return {
      index,
      l: levels[index],
      objects: build(index),
      x: 0,
      d: 0,
      v: 0,
      dx: 0,
      y: 0,
      vy: 0,
      rot: 0,
      steer: 0,
      fuel: 100,
      lock: false,
      thrust: false,
      cool: 0,
      hp: 3,
      hit: 0,
      boost: 0,
      rampAt: null,
      airborne: false,
      longJump: false,
      energy: 0,
      turbo: 0,
      dirt: 0,
      stainSide: 1,
      splashes: 0,
      blasts: 0,
      time: 0,
      beans: 0,
      clocks: 0,
      savedClocks: 0,
      savedBeans: 0,
      riding: 0,
      eddy: 0,
      push: 0,
      cp: 0,
      result: "",
      events: [],
      hits: 0,
    };
  }
  function obstacle(o, time, index) {
    const phase = o.id * 1.42 + time * levels[index].tempo;
    if (o.kind === "X") return { x: 0, angle: phase * 0.94 };
    if (o.kind === "R") return { x: o.x, angle: -phase * 2.15 };
    if (o.kind === "P") {
      const u = (time + o.id * 0.73) % 4.4;
      const press = clamp(Math.min((u - 2.27) / 0.32, (4.4 - u) / 0.86), 0, 1);
      const bottom = 4.35 - 4.23 * press * press;
      return { x: o.x * 1.55, bottom, warning: u >= 1.43 && u < 2.55 };
    }
    if (o.kind === "K") {
      const u = (time + o.id * 0.49) % 3.8;
      const bite = clamp(Math.min((u - 1.6) / 0.43, (3.25 - u) / 0.84), 0, 1);
      return {
        x: o.x * (4.4 - bite * 2.85),
        bite,
        jaw: clamp(Math.min((u - 0.8) * 2.1, (2.21 - u) * 6), 0, 1),
        warning: u > 0.88 && u < 1.6,
      };
    }
    if (o.kind === "g") {
      const elapsed = (time + o.id * 0.83) % 3.6;
      return {
        x: o.x,
        warning: elapsed >= 1.43 && elapsed < 2.1,
        height: clamp(Math.min((elapsed - 2.1) * 6, (3.6 - elapsed) * 5), 0, 1),
      };
    }
    if (o.kind === "p") return { x: Math.sin(phase * 1.58) * 2.85, angle: phase * 1.58 };
    if (o.kind === "s") return { x: Math.sin(phase * 0.92) * 3.36, angle: phase };
    if (o.kind === "w") return { x: 0, angle: phase * 1.36 };
    return { x: o.x, angle: 0 };
  }
  function collide(o, s) {
    const dx = s.x - river(s.l, o.d),
      z = s.d - o.d;
    const { x, angle, bottom, height, bite } = obstacle(o, s.time, s.index);
    if (o.kind === "P")
      return (
        Math.abs(dx - x) < 4.03 && Math.abs(z) < 1.86 && s.y + 2.01 > bottom && s.y < bottom + 1.86
      );
    if (o.kind === "X") {
      if (Math.abs(z) > 1.21) return false;
      // Distance between each swept arm and the ring / rider in the wheel plane.
      for (let j = 0; j < 4; j++) {
        const a = angle + (j * Math.PI) / 2,
          c = Math.cos(a),
          b = Math.sin(a);
        for (const h of [0.46, 1.35]) {
          const y = s.y + h - wheel.y,
            along = clamp(dx * c + y * b, 0, wheel.reach);
          if (Math.hypot(dx - along * c, y - along * b) < (h < 1 ? 1.31 : 1.05)) return true;
        }
      }
      return false;
    }
    if (o.kind === "R")
      return Math.abs(dx - x) < (o.half || 5.88) + 0.7 && Math.abs(z) < 1.62 && s.y < 1.91;
    if (o.kind === "H")
      return Math.abs(z) < 5.85 && Math.abs(s.x - river(s.l, s.d)) > 3.78 && s.y < 1.23;
    if (o.kind === "K")
      return bite > 0.16 && Math.abs(z) < 1.61 && Math.abs(dx - x) < 1.94 && s.y < 1.32;
    if (o.kind === "g") return height > 0.26 && s.y < height * 3.4 && Math.hypot(dx - x, z) < 1.9;
    if (o.kind === "m") return s.y < 2.65 && Math.hypot(dx - x, z) < 2.17;
    if (o.kind === "o") return s.y < 1.62 && Math.hypot(dx - x, z) < 1.86;
    if (o.kind === "p")
      return (
        s.y < (o.floating ? 2.3 : 5.76 - Math.sqrt(4.62 ** 2 - x * x) + 1.16) &&
        Math.hypot(dx - x, z) < 1.82
      );
    if (o.kind === "s") return s.y < 1.58 && Math.abs(dx - x) > 1.59 && Math.abs(z) < 1.14;
    if (o.kind === "w" && s.y < 1.55) {
      const a = Math.cos(angle),
        b = Math.sin(angle);
      const pos = clamp(dx * a + z * b, -3.04, 3.04);
      return Math.hypot(dx - pos * a, z - pos * b) < 1.14;
    }
    return false;
  }
  const superDuration = 2.5,
    dirtDuration = 1.75,
    flight = 0.28;
  function launch(s) {
    if (s.result || s.turbo > 0 || s.energy < 100) return false;
    s.energy = 0;
    s.turbo = superDuration;
    s.blasts++;
    s.v = Math.max(s.v, 16);
    s.lock = false;
    s.fuel = 100;
    return true;
  }
  function charge(s, n) {
    if (s.turbo > 0 || s.energy >= 100) return;
    s.energy = Math.min(100, s.energy + n);
    if (s.energy === 100) s.events.push("charged");
  }
  function tick(s, touch, aim, dt) {
    if (s.result) return;
    s.time += dt;
    for (const key of ["hit", "boost", "cool", "dirt", "turbo", "riding", "eddy"])
      s[key] = Math.max(0, s[key] - dt);
    s.steer += (aim - s.steer) * (1 - Math.exp(-dt * 10));
    if (s.fuel <= 0) s.lock = true;
    if (s.fuel >= 32) s.lock = false;
    const superOn = s.turbo > 0,
      gas = superOn || (touch && !s.lock);
    if (gas && !s.thrust && s.cool <= 0) {
      s.v += 1.55;
      s.dx += s.steer * 2.85;
      s.cool = 0.31;
      s.events.push("jet");
    }
    s.thrust = gas;
    if (!superOn) s.fuel = clamp(s.fuel + (gas ? -22 : 47) * dt, 0, 100);
    const angle = Math.atan(slope(s.l, s.d)) * 0.75 + s.steer * 0.92;
    const drive = superOn ? 65 : gas ? 21 : 0;
    // Quadratic drag, steerable axial recoil and a weak guiding current.
    const flow = slope(s.l, s.d);
    const side = drive * Math.sin(angle) + 12 * s.steer * Math.min(1, s.v / 5);
    if (superOn || s.airborne || s.rampAt !== null) {
      // Follow the bend at high speed while retaining lateral control.
      const target = slope(s.l, s.d + s.v * 0.14) * s.v + s.steer * 12;
      s.dx += (target - s.dx) * (1 - Math.exp(-dt * 7));
    } else s.dx += (side + (flow * s.v - s.dx) * 1.3 - s.dx * 1.13) * dt;
    if (s.airborne || s.rampAt !== null) {
      // The launch belt supplies momentum even if the player releases the screen.
      // No water drag in flight. Limit range so the next ramp can still be caught.
      s.v = s.airborne && s.longJump ? ramp.longSpeed : superOn ? 18.5 : ramp.speed;
    } else {
      s.v += (drive * Math.cos(angle) - 0.135 * s.v * s.v - 0.22 * s.v) * dt;
      s.v = clamp(s.v, 0, superOn ? 21 : s.boost ? 20 : Math.max(14, s.v - 9 * dt));
    }
    s.push = 0;
    if (s.y < 0.3 && s.l.sections) {
      for (const o of s.objects) {
        if (Math.abs(o.d - s.d) > 6) continue;
        if (o.kind === "current") {
          s.push = o.dir;
          s.dx += o.dir * (superOn ? 4 : 14) * dt;
        } else if (o.kind === "v" && !superOn) {
          const dx = s.x - river(s.l, o.d) - o.x,
            dz = s.d - o.d;
          const pull = clamp(1 - Math.hypot(dx, dz) / 3.3, 0, 1);
          if (pull > 0) {
            if (!s.eddy) s.events.push("eddy");
            s.eddy = 0.4;
            s.dx += (-dx * 11 + dz * 8) * pull * dt;
            s.v *= Math.exp(-4.2 * pull * dt);
          }
        }
      }
    }
    if (s.riding > 0 && !superOn) s.v = Math.max(s.v, 17.4);
    s.x += s.dx * dt;
    s.d += s.v * dt;
    charge(s, s.v * dt * 1.25);
    s.rot += (angle - s.rot) * (1 - Math.exp(-dt * 8));
    const offset = s.x - river(s.l, s.d);
    if (Math.abs(offset) > banks - 1.08) {
      const side = Math.sign(offset);
      s.x = river(s.l, s.d) + (banks - 1.08) * side;
      const impact = (s.dx - flow * s.v) * side;
      if (impact > 2.6) {
        if (!s.airborne) s.v *= 0.76;
        s.events.push("bank");
      }
      s.dx = flow * s.v - side * Math.max(1.25, impact * 0.44);
    }
    if (s.rampAt !== null) {
      const offset = s.d - s.rampAt;
      s.y = ramp.rise * clamp((offset - ramp.start) / (ramp.lip - ramp.start), 0, 1);
      if (offset >= ramp.lip) {
        s.airborne = true;
        s.rampAt = null;
        s.vy = ramp.velocity;
        s.boost = 1.04;
        s.events.push("jump");
      }
    } else if (s.y > 0 || s.vy > 0) {
      const gravity = s.airborne ? ramp.gravity : 22;
      s.y += (s.vy - gravity * dt * 0.5) * dt;
      s.vy -= gravity * dt;
      if (s.y <= 0) {
        s.y = s.vy = 0;
        if (s.longJump) s.v = Math.min(s.v, superOn ? 21 : 17.2);
        s.airborne = false;
        s.longJump = false;
        s.events.push("land");
      }
    }
    for (const o of s.objects) {
      if (o.kind === "island" && Math.abs(o.d - s.d) < 13.3) {
        const edge = Math.abs(o.d - s.d) - 11.2;
        const radius = Math.sqrt(2.1 ** 2 - Math.max(0, edge) ** 2);
        const gap = s.x - river(s.l, s.d);
        if (Math.abs(gap) < radius) {
          const sign = Math.sign(gap) || Math.sign(s.steer) || 1;
          if (!o.used) {
            s.v *= 0.62;
            s.events.push("bank");
            o.used = true;
          }
          s.x = river(s.l, s.d) + radius * sign;
          s.dx = flow * s.v + sign * Math.max(0.2, (s.dx - flow * s.v) * sign);
        }
        continue;
      }
      if (o.used || o.d < s.d - 6 || o.d > s.d + 5) continue;
      const dx = s.x - river(s.l, o.d) - o.x,
        dz = s.d - o.d;
      if (o.kind === "!" && dz >= 0) {
        s.cp = o.d;
        s.savedClocks = s.clocks;
        s.savedBeans = s.beans;
        o.used = true;
        s.fuel = 100;
        s.hp = Math.min(3, s.hp + 1);
        s.events.push("check");
      } else if (o.kind === "t" && Math.hypot(dx, dz) < 1.72) {
        o.used = true;
        s.clocks++;
        s.events.push("clock");
      } else if (o.kind === "a" && Math.abs(dx) < 1.82 && Math.abs(dz) < 1.65 && s.y < 0.35) {
        o.used = true;
        s.riding = 0.81;
        s.fuel = Math.min(100, s.fuel + 16);
        s.events.push("surf");
      } else if (
        o.kind === "b" &&
        Math.hypot(dx, dz) < 1.57 &&
        (o.air ? Math.abs(s.y - o.air) < 1.65 : s.y < 1.6)
      ) {
        s.beans++;
        charge(s, 18);
        s.fuel = Math.min(100, s.fuel + 27);
        o.used = true;
        s.events.push("bean");
      } else if (
        o.kind === ">" &&
        Math.abs(dx) < 2.18 &&
        dz >= ramp.start &&
        dz <= ramp.lip &&
        !s.airborne &&
        s.y < 0.3 &&
        s.rampAt === null
      ) {
        s.rampAt = o.d;
        s.longJump = !!o.long;
        s.fuel = 100;
        s.v = Math.max(s.v, ramp.speed);
        o.used = true;
      } else if (o.kind === "m") {
        if (collide(o, s)) {
          o.used = true;
          s.dirt = dirtDuration;
          s.stainSide = dx > 0 ? -1 : 1;
          s.hits++;
          s.splashes++;
          s.events.push("mess");
        }
      } else if (s.hit === 0 && collide(o, s)) {
        s.riding = 0;
        s.airborne = false;
        s.longJump = false;
        s.rampAt = null;
        s.boost = 0;
        s.hp--;
        s.hits++;
        s.hit = 1.38;
        s.v = Math.max(s.v * 0.29, 2.4);
        s.vy = 3.45;
        s.dx = dx > 0 ? 4 : -4;
        o.used = true;
        s.events.push("hurt");
        if (!s.hp) {
          s.result = "lost";
          return;
        }
      }
    }
    if (s.d >= s.l.len) {
      s.result = "won";
      s.events.push("finish");
    }
  }
  function retry(s) {
    const t = fresh(s.index);
    t.time = s.time + 3;
    t.clocks = t.savedClocks = s.savedClocks;
    t.hits = s.hits;
    t.splashes = s.splashes;
    t.blasts = s.blasts;
    t.d = t.cp = s.cp;
    t.x = river(s.l, t.d);
    t.objects = s.objects.map((o) => ({ ...o, used: o.d <= t.d }));
    t.beans = t.savedBeans = s.savedBeans;
    return t;
  }
  // Timed pickups change the score, never the moving obstacles' simulation clock.
  const elapsedTime = (s) => Math.max(0, s.time - s.clocks * 2);
  const stars = (s) =>
    s.result === "won" ? 1 + Number(!s.hits) + Number(elapsedTime(s) <= s.l.par) : 0;
  return {
    levels,
    regions,
    ramp,
    wheel,
    elapsedTime,
    river,
    slope,
    clamp,
    banks,
    fresh,
    obstacle,
    tick,
    retry,
    stars,
    launch,
    superDuration,
    dirtDuration,
    flight,
  };
})();
if (typeof module !== "undefined") module.exports = Rapids;
