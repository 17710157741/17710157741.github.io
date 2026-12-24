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
    function bunker(x) {
      // Alternating masonry courses. The half bricks at the edges retain the same footprint.
      for (let row = 0; row < 7; row++) {
        const stagger = row % 2,
          step = 0.36;
        for (let j = 0; j < 6 + stagger; j++) {
          const start = Math.max(0, j - stagger * 0.5),
            end = Math.min(6, j + 1 - stagger * 0.5);
          add("stone", x + step * ((start + end) / 2 - 3), row * 0.26, step * (end - start), 0.26);
        }
      }
    }
    function boxes(x) {
      add("wood", x - 0.48, 0, 0.94, 0.88);
      add("wood", x + 0.48, 0, 0.94, 0.88);
      add("wood", x, 0.88, 0.94, 0.88);
    }
    boxes(-5.83);
    bunker(-3.1);
    bunker(0.08);
    bunker(3.49);
    boxes(5.96);
    add("fuel", -1.56, 0, 0.58, 0.91);
    add("fuel", 4.92, 0, 0.56, 0.91);
    return {
      walls,
      ruins: [],
      loot: [],
      pickup: null,
      cash: 0,
      cups: 0,
      heads: 0,
      healed: 0,
      x: 0,
      low: false,
      hp: 100,
      vel: 0,
      face: side ? 1 : -1,
      walk: 0,
      steps: 0,
    };
  }
  function scatter(g) {
    const p = g.players[1 - g.a];
    const types = ["cash", "cup", "med", "cash", "cup", "med"];
    const shift = (g.turn - 1) % 3;
    p.loot = [-6.12, -4.24, -1.47, 1.66, 4.19, 6.18].map((x, i) => ({
      x,
      k: types[(i + shift) % 6],
      taken: false,
    }));
    p.pickup = null;
  }
  function collect(g, p) {
    for (const o of p.loot) {
      if (o.taken || Math.abs(o.x - p.x) > 0.46 || Math.abs(p.vel) < 0.06) continue;
      o.taken = true;
      const n = o.k === "cash" ? 35 : o.k === "cup" ? 15 : Math.min(20, 100 - p.hp);
      if (o.k === "cash") p.cash += n;
      if (o.k === "cup") p.cups += n;
      if (o.k === "med") {
        p.hp += n;
        p.healed += n;
      }
      p.pickup = { k: o.k, n, t: g.t, x: o.x };
    }
  }
  function rewards(g, i) {
    const p = g.players[i],
      win = g.outcome === i,
      draw = g.outcome === 2;
    const base = win ? [152, 103] : draw ? [60, 25] : [30, 0];
    return {
      base,
      head: [p.heads * 50, p.heads * 40],
      loot: [p.cash, p.cups],
      cash: base[0] + p.cash + p.heads * 50,
      cups: base[1] + p.cups + p.heads * 40,
    };
  }
  function rank(n) {
    const tier = [0, 200, 500, 1000, 1800, 3000].filter((x) => n >= x).length - 1;
    return {
      name: ["列兵", "下士", "中士", "上尉", "少校", "上校"][tier],
      tier,
      level: tier < 1 ? 0 : tier < 3 ? 1 : 2,
    };
  }
  function fresh(first = 0) {
    const g = {
      a: first,
      phase: "hide",
      left: 3,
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
    scatter(g);
    return g;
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
  // Examine every horizontal joint. Sections with their centre of mass past
  // the remaining supports pivot off the edge as a connected piece.
  function collapse(p, remove, slabs) {
    for (const o of p.walls)
      if (
        o.on &&
        o.k === "wood" &&
        o.y > 0.9 &&
        !p.walls.some((b) => b.on && b.k === "wood" && b.y < 0.9 && Math.abs(o.x - b.x) < 0.94)
      )
        remove(o);
    for (let row = 0; row < 7; row++) {
      const cut = row * 0.26;
      const remaining = new Set(p.walls.filter((o) => o.on && o.k === "stone" && o.y > cut));
      while (remaining.size) {
        const component = [remaining.values().next().value];
        remaining.delete(component[0]);
        for (const a of component)
          for (const b of remaining) {
            const dx = Math.abs(a.x - b.x) - (a.w + b.w) / 2,
              dy = Math.abs(a.y - b.y);
            if ((dy < 0.01 && dx < 0.01) || (dy < 0.27 && dx < -0.01)) {
              component.push(b);
              remaining.delete(b);
            }
          }
        let lo = Infinity,
          hi = -Infinity,
          mass = 0,
          moment = 0,
          base = Infinity;
        for (const a of component) {
          mass += a.w;
          moment += a.x * a.w;
          base = Math.min(base, a.y - 0.13);
          if (a.y > cut + 0.14) continue;
          if (row === 0) {
            lo = Math.min(lo, a.x - a.w / 2);
            hi = Math.max(hi, a.x + a.w / 2);
          } else
            for (const b of p.walls) {
              if (!b.on || b.k !== "stone" || Math.abs(b.y - cut + 0.13) > 0.01) continue;
              const l = Math.max(a.x - a.w / 2, b.x - b.w / 2),
                r = Math.min(a.x + a.w / 2, b.x + b.w / 2);
              if (l + 0.02 < r) {
                lo = Math.min(lo, l);
                hi = Math.max(hi, r);
              }
            }
        }
        const mid = moment / mass;
        if (mid < lo - 0.025 || mid > hi + 0.025 || (mass > 2.7 && hi - lo < 0.25)) {
          const pivot = lo === Infinity ? mid : mid < (hi + lo) / 2 ? lo : hi;
          slabs.push({
            x: pivot,
            y: base,
            dir: mid < pivot ? 1 : -1,
            ids: component.map((a) => p.walls.indexOf(a)),
          });
          component.forEach(remove);
        }
      }
    }
  }
  // Keep the last quarter-second of poses outside live network frames.
  const tracks = new WeakMap();
  function record(p) {
    let trail = tracks.get(p);
    if (!trail) {
      trail = [];
      tracks.set(p, trail);
    }
    trail.push([p.x, p.vel, p.walk, p.face, p.low]);
    if (trail.length > 16) trail.shift();
  }
  const reel = { delay: 0.86, breach: 0.48, impact: 1.15, duration: 3.16 };
  function replay(g) {
    if (!g?.last?.track) return null;
    const t = g.t - g.last.t - reel.delay;
    if (t < 0) return null;
    const { track } = g.last;
    const f = clamp(track.length - 1 + (t - reel.impact) * 12, 0, track.length - 1);
    const i = Math.floor(f),
      a = track[i],
      b = track[Math.ceil(f)];
    const lerp = (k) => a[k] + (b[k] - a[k]) * (f - i);
    const pose = { x: lerp(0), vel: lerp(1), walk: lerp(2), face: a[3], low: a[4] };
    return {
      t,
      pose,
      wall: (t - reel.breach) * 0.28,
      body: (t - reel.impact) * 0.28,
      progress: clamp(t / reel.duration, 0, 1),
    };
  }
  function shoot(g, x, y) {
    const p = g.players[1 - g.a],
      w = cover(p, x, y),
      list = [],
      slabs = [];
    const destroy = (o) => {
      if (o.on) {
        o.on = false;
        list.push(p.walls.indexOf(o));
      }
    };
    let hit = "miss",
      damage = 0;
    if (w) {
      hit = w.k;
      if (hit === "fuel") {
        for (const o of p.walls) if (Math.hypot(o.x - w.x, (o.y - w.y) * 0.86) < 1.7) destroy(o);
        const d = Math.abs(p.x - w.x);
        if (d < 2.35) damage = Math.round(46 - d * 13);
      } else if (hit === "wood") destroy(w);
      else {
        for (const [j, o] of p.walls.entries())
          if (
            o.k === "stone" &&
            (o === w ||
              Math.hypot(o.x - x, (o.y - y) * 1.12) <
                (y < 0.49 ? 0.69 : 0.535) + 0.092 * Math.sin(j * 39 + g.id * 13))
          )
            destroy(o);
      }
      collapse(p, destroy, slabs);
    }
    const contact = hit === "fuel" ? null : bodyHit(p, x, y);
    const through = contact && w ? w.k : null;
    if (contact) {
      hit = contact;
      if (hit === "head") {
        damage = p.hp;
        g.players[g.a].heads++;
      } else damage = hit === "body" ? (through ? 30 : 45) : through ? 19 : 28;
    }
    damage = Math.min(p.hp, damage);
    p.hp -= damage;
    g.ammo--;
    g.cd = hit === "fuel" ? 1.38 : list.length ? 1.12 : 0.83;
    g.last = { id: ++g.id, x, y, hit, through, damage, list, slabs, t: g.t, side: 1 - g.a };
    if (list.length) p.ruins.push(g.last);
    // Replay is a read-only timeline. Never resimulate the shot or the payout.
    if (!p.hp && contact) g.last = { ...g.last, track: tracks.get(p).slice() };
    if (!p.hp || g.ammo === 0) intermission(g);
  }
  function intermission(g) {
    g.phase = "review";
    g.left = g.last?.track ? reel.delay + reel.duration : 1.85;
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
          scatter(g);
          g.ammo = 3;
          g.left = 3;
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
      collect(g, p);
      record(p);
      if (g.phase === "hide") {
        if (g.left <= 0) {
          g.phase = "shoot";
          g.left = 14;
        }
      } else {
        g.aim = [clamp(atk.x, -7.7, 7.7), clamp(atk.y, -0.35, 3.8)];
        if (atk.fire && g.cd <= 0 && g.left > 0) shoot(g, ...g.aim);
        else if (g.left <= 0) {
          // A timeout ends play without replaying the previous successful shot.
          g.last = null;
          intermission(g);
        }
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
          const aid = p.loot.find((o) => !o.taken && o.k === "med" && Math.abs(o.x - p.x) < 3);
          if (p.hp < 85 && aid && Math.random() < 0.66) target = aid.x;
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
        const bases = wall.filter((w) => w.k === "fuel" || (w.k === "stone" && w.y < 0.3));
        const pool = bases.length && Math.random() < 0.48 ? bases : wall;
        const w = pool[Math.floor(Math.random() * pool.length)];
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
  return {
    fresh,
    other,
    edge,
    clamp,
    input,
    pose,
    step,
    bot,
    cover,
    bodyHit,
    rewards,
    rank,
    reel,
    replay,
  };
})();
