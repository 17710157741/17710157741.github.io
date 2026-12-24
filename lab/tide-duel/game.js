// Common 60 Hz simulation. Coordinates are metres on the defender's island.
globalThis.Tide = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
    edge = 6.7,
    other = (i) => 1 - i;
  const input = () => ({ dir: 0, low: false, x: 0, y: 1, fire: false });
  function coast(side) {
    const walls = [];
    function add(k, x, y, w, h) {
      walls.push({ k, x, y: y + h / 2, w, h, on: true });
    }
    function bunker(x, n = 3) {
      for (let j = 0; j < n; j++)
        for (let row = 0; row < 3; row++)
          add("stone", x + 0.68 * (j - (n - 1) / 2), row * 0.56, 0.68, 0.56);
    }
    function boxes(x) {
      add("wood", x - 0.48, 0, 0.94, 0.88);
      add("wood", x + 0.48, 0, 0.94, 0.88);
      add("wood", x, 0.88, 0.94, 0.88);
    }
    boxes(-5.83);
    bunker(-3.1);
    bunker(0.08, 3);
    bunker(3.49);
    boxes(5.96);
    add("fuel", -1.56, 0, 0.58, 0.91);
    add("fuel", 4.92, 0, 0.56, 0.91);
    return { walls, x: 0, low: false, hp: 100, vel: 0, face: side ? 1 : -1, walk: 0, steps: 0 };
  }
  function fresh(first = 0) {
    return {
      a: first,
      phase: "hide",
      left: 4,
      turn: 1,
      ammo: 3,
      cd: 0,
      t: 0,
      players: [coast(0), coast(1)],
      aim: [0, 1],
      id: 0,
      last: null,
      outcome: null,
    };
  }
  // Project the same pose for rendering, visibility and hit testing.
  function pose(p) {
    const f = p.face,
      x = p.x,
      l = p.low ? 1 : 0,
      s = Math.min(1, Math.abs(p.vel) / 3);
    const gait = Math.sin(p.walk),
      bob = Math.abs(gait) * s * 0.055;
    const pt = (a, b, c = 0) => [x + a * f, b, c];
    const hip = l ? pt(-0.1, 0.235) : pt(-0.075, 0.64 + bob);
    const chest = l ? pt(0.34, 0.26) : pt(0.09, 1.05 + bob);
    const head = l ? pt(0.68, 0.365) : pt(0.19, 1.365 + bob);
    const legs = [],
      arms = [];
    for (const j of [-1, 1]) {
      const stride = gait * j * s * 0.34;
      const foot = l
        ? pt(-0.97, 0.105 + j * 0.012, j * 0.115)
        : pt(j * 0.2 + stride, 0.088 + Math.max(0, Math.cos(p.walk) * j) * 0.14 * s, j * 0.115);
      const knee = l
        ? pt(-0.55, 0.14, j * 0.125)
        : pt(0.2 + j * 0.065 + stride * 0.42, 0.375 + bob + stride * 0.25, j * 0.145);
      legs.push([knee, foot]);
      const shoulder = l ? pt(0.36, 0.29, j * 0.18) : pt(0.08, 1.086 + bob, j * 0.19);
      const elbow = l ? pt(0.55, 0.093, j * 0.21) : pt(0.2 + j * 0.12, 0.794 + bob, j * 0.26);
      const hand = l
        ? pt(0.81 + j * 0.1, 0.18, j * 0.1)
        : pt(0.48 + j * 0.12, 1.04 + bob, j * 0.095);
      arms.push([shoulder, elbow, hand]);
    }
    return { head, hip, chest, legs, arms };
  }
  function bodies(p) {
    const { head, hip, chest, legs, arms } = pose(p);
    const list = [
      [head, head, 0.191, "head"],
      [hip, chest, 0.217, "body"],
    ];
    for (const [a, b] of legs) list.push([hip, a, 0.124, "limb"], [a, b, 0.102, "limb"]);
    for (const [a, b, c] of arms) list.push([a, b, 0.093, "limb"], [b, c, 0.091, "limb"]);
    return list;
  }
  function bodyHit(p, x, y) {
    for (const [a, b, r, t] of bodies(p)) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) <= r) return t;
    }
    return null;
  }
  function cover(p, x, y) {
    // Perspective from the firing island at 36 m. The cover plane sits 1 m in front.
    return p.walls.find(
      (w) => w.on && Math.abs(w.x - x) <= w.w / 2 + 0.006 && Math.abs(w.y - y) <= w.h / 2 + 0.006,
    );
  }
  function shoot(g, x, y) {
    const p = g.players[1 - g.a],
      w = cover(p, x, y),
      list = [];
    function destroy(o) {
      if (!o?.on) return;
      o.on = false;
      list.push(p.walls.indexOf(o));
    }
    let hit = "miss",
      damage = 0;
    if (w) {
      hit = w.k;
      if (hit === "fuel") {
        for (const o of p.walls) if (Math.hypot(o.x - w.x, o.y - w.y) < 1.55) destroy(o);
        const distance = Math.abs(p.x - w.x);
        if (distance < 2) damage = Math.round(46 - 14 * distance);
      } else if (hit === "wood") destroy(w);
      else
        for (const o of p.walls)
          if (o.k === "stone" && Math.hypot(o.x - w.x, o.y - w.y) < 0.8) destroy(o);
      // Unsupported stones and crates fall away.
      for (const o of [...p.walls].sort((a, b) => a.y - b.y)) {
        if (
          o.on &&
          o.y - o.h / 2 > 0.05 &&
          !p.walls.some(
            (b) =>
              b.on &&
              Math.abs(b.y + b.h / 2 - o.y + o.h / 2) < 0.05 &&
              Math.abs(o.x - b.x) < (o.w + b.w) / 2 - 0.02,
          )
        )
          destroy(o);
      }
    } else {
      hit = bodyHit(p, x, y) || "miss";
      damage = { head: 74, body: 45, limb: 28 }[hit] || 0;
    }
    p.hp = Math.max(0, p.hp - damage);
    g.ammo--;
    g.cd = 0.83;
    g.last = { id: ++g.id, x, y, hit, damage, list, t: g.t, side: 1 - g.a };
    if (damage || !g.ammo) intermission(g);
  }
  function intermission(g) {
    g.phase = "review";
    g.left = 1.85;
    g.players[1 - g.a].vel = 0;
  }
  function step(g, one, two, dt) {
    if (g.outcome !== null) return;
    g.t += dt;
    g.left -= dt;
    g.cd = Math.max(0, g.cd - dt);
    const [atk, def] = g.a ? [two, one] : [one, two],
      p = g.players[1 - g.a];
    if (g.phase === "review") {
      if (g.left <= 0) {
        if (!p.hp || g.turn >= 12) {
          const diff = g.players[0].hp - g.players[1].hp;
          g.outcome = diff === 0 ? 2 : diff > 0 ? 0 : 1;
          g.phase = "end";
          g.left = 0;
        } else {
          g.a = 1 - g.a;
          g.phase = "hide";
          g.turn++;
          g.ammo = 3;
          g.left = 4;
          g.aim = [0, 1];
          g.last = null;
          for (const i of [one, two]) {
            i.fire = false;
            i.x = 0;
            i.y = 1;
            i.low = false;
            i.dir = 0;
          }
        }
      }
    } else {
      p.low = def.low;
      p.vel += (def.dir * (p.low ? 1.38 : 3.85) - p.vel) * (1 - Math.exp(-dt * 16));
      if (Math.abs(p.vel) > 0.1) p.face = Math.sign(p.vel);
      p.walk += dt * Math.abs(p.vel) * 4.2;
      p.x = clamp(p.x + dt * p.vel, -edge, edge);
      if (g.phase === "hide") {
        if (g.left <= 0) {
          g.phase = "shoot";
          g.left = 14;
        }
      } else {
        g.aim = [clamp(atk.x, -7.7, 7.7), clamp(atk.y, -0.35, 3.8)];
        if (atk.fire && g.cd <= 0 && g.left > 0) shoot(g, ...g.aim);
        else if (g.left <= 0) intermission(g);
      }
    }
    atk.fire = def.fire = false;
  }
  // The CPU only targets exposed body segments. Otherwise it investigates intact cover.
  function bot(role, level) {
    let turn = 0,
      next = 0,
      target = 0,
      due = 0,
      peek = false,
      tracked = false,
      lastShot = -1,
      guess = 0;
    return (g, i, dt) => {
      if (g.phase === "review" || g.phase === "end") return;
      const p = g.players[1 - g.a];
      if (turn !== g.turn) {
        turn = g.turn;
        next = 0;
        lastShot = -1;
        guess = 0;
        peek = false;
      }
      if (role !== g.a) {
        if (g.t >= next || (g.id !== lastShot && g.phase === "shoot")) {
          lastShot = g.id;
          const options = p.walls.filter((w) => w.on && w.y < 0.46 && w.k !== "fuel");
          const chosen = options[Math.floor(Math.random() * options.length)];
          target = chosen ? chosen.x : Math.random() * 12 - 6;
          if (g.phase === "shoot" && Math.random() < 0.54)
            target = clamp(
              p.x + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2),
              -edge,
              edge,
            );
          peek = Math.random() < [0.14, 0.36, 0.5][level];
          next = g.t + 1.5 + Math.random() * 2.9;
        }
        i.low = peek && Math.abs(target - p.x) < 0.45;
        i.dir = Math.abs(target - p.x) < 0.14 ? 0 : Math.sign(target - p.x);
        return;
      }
      if (g.phase !== "shoot") return;
      if (lastShot !== g.id) {
        lastShot = g.id;
        due = g.t + [3.1, 2.52, 2.17][level] + Math.random() * 0.55;
        tracked = false;
        const wall = p.walls.filter((w) => w.on && w.y < 1.1);
        const w = wall[Math.floor(Math.random() * wall.length)];
        target = w?.x ?? guess;
        peek = w?.y ?? 0.8;
      }
      if (g.t < due - [0.65, 0.43, 0.28][level]) {
        const { head, hip, chest } = pose(p);
        const choices = [head, chest, hip].filter((pt) => !cover(p, pt[0], pt[1]));
        if (choices.length) {
          const pt = choices[Math.random() < (level === 2 ? 0.55 : 0.2) ? 0 : choices.length - 1];
          const noise = () => (Math.random() - 0.5) * [0.56, 0.31, 0.16][level];
          guess = pt[0];
          target = pt[0] + noise();
          peek = pt[1] + noise();
          tracked = true;
        } else if (!tracked && Math.abs(guess) > 0.05 && cover(p, guess, 0.7)) {
          target = guess;
          peek = 0.7;
        }
      }
      const k = 1 - Math.exp(-dt * 7);
      i.x += (target - i.x) * k;
      i.y += (peek - i.y) * k;
      if (g.t >= due) i.fire = true;
    };
  }
  return { fresh, other, edge, clamp, input, pose, step, bot, cover, bodyHit };
})();
