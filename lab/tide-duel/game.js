// Common 60 Hz simulation. Coordinates are metres on the defender's island.
globalThis.Tide = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
    edge = 6.7,
    deck = 2.38,
    ladder = 2.94,
    rungs = Array.from({ length: 9 }, (_, i) => 0.2 + i * 0.271),
    railZ = -0.64,
    smokeTime = 4.5,
    other = (i) => 1 - i;
  const input = () => ({ dir: 0, low: false, x: 0, y: 1, fire: false, smoke: false, climb: false });
  function coast(side) {
    const walls = [];
    function add(k, x, y, w, h) {
      walls.push({ k, x, y: y + h / 2, w, h, on: true });
    }
    function bunker(x, rows = 7) {
      // Alternating masonry courses. The half bricks at the edges retain the same footprint.
      for (let row = 0; row < rows; row++) {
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
    const baseCount = walls.length;
    bunker(-4.83, 6);
    bunker(0, 4);
    bunker(4.83, 6);
    boxes(-2.04);
    boxes(2.04);
    for (const o of walls.slice(baseCount)) {
      o.upper = true;
      o.y += deck;
      o.on = false;
    }
    return {
      y: 0,
      tower: false,
      route: null,
      climbing: 0,
      smokes: 0,
      cloud: null,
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
    if (g.turn === 3 && !p.tower) enableTower(g);
    p.smokes = 1;
    p.cloud = null;
    const types = ["cash", "cup", "med", "cash", "cup", "med"];
    const shift = (g.turn - 1) % 3;
    p.loot = [-6.12, -4.24, -1.47, 1.66, 4.19, 6.18].map((x, i) => ({
      x,
      y: p.tower && (i === 1 || i === 4 || i === 3) ? deck : 0,
      k: types[(i + shift) % 6],
      taken: false,
    }));
    p.loot.push({
      x: p.tower ? (g.a ? -2.95 : 2.95) : g.turn % 2 ? 2.95 : -2.95,
      y: p.tower ? deck : 0,
      k: "smoke",
      taken: false,
    });
    p.pickup = null;
  }
  function enableTower(g) {
    for (const p of g.players) {
      p.tower = true;
      for (const w of p.walls) if (w.upper) w.on = true;
    }
  }
  // The HUD, keyboard and touch stick resolve the same action for each direction.
  function verticalActions(p, low = p.low) {
    const upstairs = p.y === deck;
    const atLanding = p.tower && upstairs && Math.abs(Math.abs(p.x) - ladder) <= 0.85;
    const descending = p.climbing < 0 || (upstairs && p.route != null);
    if (p.climbing) return { up: descending ? "" : "攀爬中", down: descending ? "攀爬中" : "" };
    return {
      up: p.tower && !upstairs ? (p.route != null ? "取消" : "上楼") : low ? "起身" : "",
      down: descending ? "取消" : atLanding ? "下楼" : low ? "起身" : "趴下",
    };
  }
  function obscured(p, t) {
    const c = p.cloud;
    return (
      !!c &&
      t - c.t >= 0.16 &&
      t - c.t < smokeTime - 0.25 &&
      Math.abs(c.x - p.x) < 2.06 &&
      Math.abs(c.y - p.y) < 0.8
    );
  }
  function move(g, p, def, dt) {
    if (p.cloud && g.t - p.cloud.t >= smokeTime) p.cloud = null;
    if (def.smoke && g.phase === "shoot" && !p.cloud && p.smokes > 0 && !p.climbing) {
      p.smokes--;
      p.cloud = { x: p.x, y: p.y, t: g.t };
    }
    if (!p.climbing) {
      if (def.climb && p.tower) {
        p.route = p.route !== null ? null : (p.x === 0 ? p.face : Math.sign(p.x)) * ladder;
        // A held thumb can remain down while auto-running to the ladder.
        p.routeHold = Math.sign(def.dir);
        def.low = false;
      } else if (p.route !== null) {
        if (!def.dir) p.routeHold = 0;
        if (def.low || (def.dir && Math.sign(def.dir) !== p.routeHold)) p.route = null;
      }
      if (p.route !== null && Math.abs(p.x - p.route) < 0.12) {
        p.x = p.route;
        p.vel = 0;
        p.route = null;
        p.climbing = p.y ? -1 : 1;
      }
    }
    p.low = def.low && !p.climbing && p.route === null;
    if (p.climbing) {
      p.y = clamp(p.y + (dt * p.climbing * deck) / 1.4, 0, deck);
      if (p.y === deck || p.y === 0) p.climbing = 0;
    } else {
      const dir = p.route !== null ? Math.sign(p.route - p.x) : def.dir;
      // Brake and reverse faster than acceleration, without changing top speed.
      const speed = dir * (p.low ? 1.38 : 3.85);
      const response = dir * p.vel < 0 ? 48 : Math.abs(speed) < Math.abs(p.vel) ? 40 : 24;
      p.vel += (speed - p.vel) * (1 - Math.exp(-dt * response));
      if (!dir && Math.abs(p.vel) < 0.035) p.vel = 0;
      if (Math.abs(p.vel) > 0.1) p.face = Math.sign(p.vel);
      const before = p.x;
      p.x = clamp(p.x + dt * p.vel, -edge, edge);
      if (p.x === before && Math.abs(p.x) === edge) p.vel = 0;
      p.walk += Math.abs(p.x - before) * (p.low ? Math.PI / 0.4 : 4.2);
    }
    if (!p.climbing) collect(g, p);
  }
  function collect(g, p) {
    for (const o of p.loot) {
      if (
        o.taken ||
        o.y !== p.y ||
        Math.abs(o.x - p.x) > 0.46 ||
        (Math.abs(p.vel) < 0.06 && o.k !== "smoke")
      )
        continue;
      o.taken = true;
      if (o.k === "smoke") p.smokes++;
      const n =
        o.k === "smoke" ? 1 : o.k === "cash" ? 35 : o.k === "cup" ? 15 : Math.min(20, 100 - p.hp);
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
  const penetration = {
    id: "pierce",
    name: "贯穿强化",
    type: "武器",
    unit: "穿墙保留",
    base: 67,
    delta: 4,
    woodBase: 84,
    woodDelta: 2,
  };
  function retained(material, level) {
    if (material === "stone") return penetration.base + penetration.delta * level;
    if (material === "wood") return penetration.woodBase + penetration.woodDelta * level;
    return 100;
  }
  const gear = [
    {
      id: "rifle",
      name: "狙击步枪",
      type: "武器",
      unit: "躯干伤害",
      base: 45,
      delta: 2,
      desc: "每级直击躯干 +2，四肢 +1。贯穿时按强化后的伤害衰减。",
    },
    {
      id: "bolt",
      name: "快速上膛",
      type: "武器",
      unit: "上膛提速",
      base: 0,
      delta: 4,
      desc: "每级缩短 4% 上膛时间，每轮仍有 3 发子弹。",
    },
    {
      id: "vest",
      name: "防弹背心",
      type: "护具",
      unit: "躯干减伤",
      base: 0,
      delta: 2,
      desc: "每级减少 2 点躯干和爆炸伤害。爆头仍会一击致命。",
    },
    {
      id: "pads",
      name: "战术护具",
      type: "护具",
      unit: "四肢减伤",
      base: 0,
      delta: 1,
      desc: "每级减少 1 点四肢伤害，穿墙或穿箱时也能防护。",
    },
    penetration,
  ];
  const prices = [80, 160, 300, 520, 850];
  const skins = [
    {
      name: "海岛斥候",
      price: 0,
      pattern: "林地迷彩",
      colors: ["#454632", "#818055", "#bcac7c", "#e5ae49"],
    },
    {
      name: "沙海猎手",
      price: 180,
      pattern: "沙丘条纹",
      colors: ["#70432e", "#c1844c", "#ffda94", "#ff9f3f"],
    },
    {
      name: "冰川守卫",
      price: 360,
      pattern: "冰川数码",
      colors: ["#32526a", "#85b6cb", "#f2faff", "#53eaff"],
    },
    {
      name: "余烬先锋",
      price: 580,
      pattern: "火山裂纹",
      colors: ["#301e28", "#ad272c", "#f46639", "#ffb046"],
    },
    {
      name: "深海夜航",
      price: 0,
      cups: 500,
      pattern: "深海波纹",
      colors: ["#131739", "#373389", "#8581fa", "#46ffe1"],
    },
    {
      name: "黑金统领",
      price: 1280,
      pattern: "鎏金斜纹",
      colors: ["#13171b", "#2c3038", "#545159", "#ffca55"],
    },
  ];
  function loadout(source) {
    const kit = { skin: Number.isInteger(source?.skin) && skins[source.skin] ? source.skin : 0 };
    for (const { id } of gear)
      kit[id] = Number.isInteger(source?.[id]) ? clamp(source[id], 0, prices.length) : 0;
    return kit;
  }
  function fresh(first = 0, tower = false, kits = [], cpu = -1) {
    const g = {
      a: first,
      cpu,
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
    g.players.forEach((p, i) => (p.kit = loadout(kits[i])));
    if (tower) enableTower(g);
    scatter(g);
    return g;
  }
  const smooth = (v) => {
    const t = clamp(v, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mix = (a, b, t) => a + (b - a) * t;
  function blendPoint(a, b, t) {
    return a.map((v, i) => mix(v, b[i], t));
  }
  // Both directions use the same height-based contacts, including replay frames.
  function climbPose(p, rest, base) {
    const q = (12 * p.y) / deck - 1,
      step = clamp(q, 0, 10);
    const turn = smooth(Math.min(q + 1, 11 - q));
    const level = (n) => (n <= 0 ? 0 : n >= 9 ? deck : rungs[n - 1] + 0.027);
    const support = clamp(step - 0.5, 0, 9),
      n = Math.floor(support);
    const floor = mix(level(n), level(n + 1), support - n);
    const side = p.face,
      sway = -side * Math.cos(step * Math.PI) * 0.043;
    const at = (x, y, z) => [p.x + x, base + floor + y, z];
    const hip = blendPoint(rest.hip, at(sway, 0.59, -0.125), turn);
    const chest = blendPoint(rest.chest, at(sway * 0.7, 1.027, -0.202), turn);
    const head = blendPoint(rest.head, at(sway * 0.58, 1.323, -0.265), turn);
    const legs = [],
      arms = [];
    // One side grips while the other recovers two rungs. Feet oppose hands.
    function contact(i, arm) {
      const start = 2 * Math.floor((step - i) / 2) + i;
      const t = clamp(step - start, 0, 1);
      const h = (k) =>
        arm ? (k < 5 ? rungs[k + 4] : Math.min(2.89, 2.368 + (k - 4) * 0.265)) : level(k);
      return { y: mix(h(start - 1), h(start + 1), smooth(t)), lift: Math.sin(t * Math.PI) };
    }
    for (let i = 0; i < 2; i++) {
      const sign = (2 * i - 1) * side;
      const foot = contact(i, false),
        hand = contact(1 - i, true);
      const ankle = [p.x + sign * 0.148, base + foot.y + 0.082, railZ + 0.124 + 0.145 * foot.lift];
      const rise = clamp((foot.y - floor + 0.14) / 0.38, 0, 1);
      const knee = at(
        sign * (0.154 + 0.116 * rise) + 0.4 * sway,
        0.29 + 0.25 * rise,
        railZ + 0.17 - 0.073 * rise,
      );
      legs.push([
        blendPoint(rest.legs[i][0], knee, turn),
        blendPoint(rest.legs[i][1], ankle, turn),
      ]);
      const release = smooth((floor - 1.55) / 0.68);
      const rail = smooth((hand.y - 2.33) / 0.3);
      const grip = blendPoint(
        [p.x + sign * (0.217 + 0.119 * rail), base + hand.y, railZ + 0.02 + hand.lift * 0.11],
        at(sign * 0.22, 0.93, railZ + 0.135),
        release,
      );
      const shoulder = at(sign * 0.206 + sway * 0.67, 1.025 + (grip[1] - chest[1]) * 0.14, -0.202);
      const elbow = [
        (grip[0] + shoulder[0]) / 2 + sign * (0.108 + 0.07 * hand.lift),
        (grip[1] + shoulder[1]) / 2 - 0.139,
        (grip[2] + shoulder[2]) / 2 + 0.155,
      ];
      arms.push([shoulder, elbow, grip].map((v, j) => blendPoint(rest.arms[i][j], v, turn)));
    }
    return { hip, chest, head, legs, arms, turn };
  }
  // Project the same pose for rendering, visibility and hit testing.
  function pose(p, local = false) {
    const f = p.face,
      y = local ? 0 : p.y || 0;
    const pt = (a, b, c = 0) => [p.x + a * f, b + y, c];
    const speed = Math.min(1, Math.abs(p.vel) / (p.low ? 0.74 : 3));
    const gait = Math.sin(p.walk),
      bob = Math.abs(gait) * speed * 0.055;
    const legs = [],
      arms = [];
    if (p.low) {
      // A planted elbow travels back exactly the distance covered by the body.
      const roll = gait * speed,
        push = Math.cos(2 * p.walk) * speed;
      const hip = pt(-0.1 + 0.018 * push, 0.235 + 0.022 * push, 0.053 * roll);
      const chest = pt(0.34 + 0.022 * push, 0.26 + 0.018 * push, -0.036 * roll);
      const head = pt(0.68 + 0.028 * push, 0.365 + 0.022 * push, -0.045 * roll);
      for (const j of [-1, 1]) {
        const phase = (p.walk / Math.PI + (j === 1 ? 1 : 0)) % 2;
        const lift = Math.max(0, -Math.sin(Math.PI * phase)) * speed;
        const draw = Math.max(0, Math.sin(Math.PI * phase)) * speed;
        const reach = (phase < 1 ? 1 - 2 * phase : 2 * smooth(phase - 1) - 1) * speed;
        const bend = (phase < 1 ? smooth(phase) : 2 - phase) * speed;
        const knee = pt(-0.55 + 0.28 * bend, 0.14 + 0.045 * draw, j * (0.125 + 0.337 * bend));
        const foot = pt(
          -0.97 + 0.4 * bend,
          0.105 + j * 0.012 + 0.118 * draw,
          j * (0.115 + 0.106 * bend),
        );
        legs.push([knee, foot]);
        const shoulder = pt(0.36 + 0.065 * reach, 0.29 + 0.035 * lift + 0.012 * push, j * 0.18);
        const elbow = pt(
          0.55 - 0.094 * speed + 0.2 * reach,
          0.093 + 0.104 * lift,
          j * (0.21 + 0.095 * speed - 0.044 * reach),
        );
        const hand = pt(
          0.81 + j * 0.1 - 0.057 * speed + 0.176 * reach,
          0.18 + 0.056 * lift - (j === 1 ? 0.072 * speed : 0),
          j * (0.1 + (j === 1 ? 0.177 : 0.018) * speed),
        );
        arms.push([shoulder, elbow, hand]);
      }
      return { hip, chest, head, legs, arms, roll };
    }
    const hip = pt(-0.075, 0.64 + bob),
      chest = pt(0.09, 1.05 + bob),
      head = pt(0.19, 1.365 + bob);
    for (const j of [-1, 1]) {
      const stride = gait * j * speed * 0.34;
      legs.push([
        pt(0.2 + j * 0.065 + stride * 0.42, 0.375 + bob + stride * 0.25, j * 0.145),
        pt(j * 0.2 + stride, 0.088 + Math.max(0, Math.cos(p.walk) * j) * 0.14 * speed, j * 0.115),
      ]);
      arms.push([
        pt(0.08, 1.086 + bob, j * 0.19),
        pt(0.2 + j * 0.12, 0.794 + bob, j * 0.26),
        pt(0.48 + j * 0.12, 1.04 + bob, j * 0.095),
      ]);
    }
    const rest = { head, hip, chest, legs, arms };
    return p.climbing ? climbPose(p, rest, y - p.y) : rest;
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
  // Exact contacts win, even when the head's extra margin overlaps a shoulder.
  const margin = { head: 0.085, body: 0.215, limb: 0.165 };
  function bodyHit(p, x, y, assist = false, wall = null) {
    let candidate = null, nearest = Infinity;
    for (const [a, b, r, t] of bodies(p)) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1),
        vx = x - a[0] - dx * u, vy = y - a[1] - dy * u,
        distance = Math.hypot(vx, vy), gap = distance - r;
      if (gap <= 0) return t;
      if (!assist || gap >= nearest || gap > margin[t] * (wall ? 0.5 : 1)) continue;
      // A near miss cannot bypass a wall or redirect a shot into a different material.
      const k = (gap + 0.005) / distance;
      if (cover(p, x - vx * k, y - vy * k)?.k !== wall?.k) continue;
      nearest = gap;
      candidate = t;
    }
    return candidate;
  }
  function aimHint(p, x, y, time) {
    if (p.concealed || obscured(p, time) || cover(p, x, y)) return null;
    return bodyHit(p, x, y, true);
  }
  function cover(p, x, y) {
    // Perspective from the firing island at 36 m. The cover plane sits 1 m in front.
    return p.walls.find(
      (w) => w.on && Math.abs(w.x - x) <= w.w / 2 + 0.006 && Math.abs(w.y - y) <= w.h / 2 + 0.006,
    );
  }
  // Examine every horizontal joint. Sections with their centre of mass past
  // the remaining supports pivot off the edge as a connected piece.
  function collapse(p, remove, slabs, floor) {
    const walls = p.walls.filter((w) => !!w.upper === !!floor);
    for (const o of walls)
      if (
        o.on &&
        o.k === "wood" &&
        o.y > floor + 0.9 &&
        !walls.some(
          (b) => b.on && b.k === "wood" && b.y < floor + 0.9 && Math.abs(o.x - b.x) < 0.94,
        )
      )
        remove(o);
    for (let row = 0; row < 7; row++) {
      const cut = floor + row * 0.26;
      const remaining = new Set(walls.filter((o) => o.on && o.k === "stone" && o.y > cut));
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
            for (const b of walls) {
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
    trail.push([p.x, p.vel, p.walk, p.face, p.low, p.y, p.climbing]);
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
    const pose = {
      x: lerp(0),
      vel: lerp(1),
      walk: lerp(2),
      face: a[3],
      low: a[4],
      y: lerp(5),
      climbing: a[6],
    };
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
      assist = g.cpu !== g.a && !obscured(p, g.t),
      // Evaluate against intact cover, before applying this shot's destruction.
      contact = w?.k === "fuel" ? null : bodyHit(p, x, y, assist, w),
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
        const d = Math.hypot(p.x - w.x, p.y);
        if (d < 2.35) damage = Math.round(46 - d * 13);
      } else if (hit === "wood") destroy(w);
      else {
        for (const [j, o] of p.walls.entries())
          if (
            o.k === "stone" &&
            !!o.upper === !!w.upper &&
            (o === w ||
              Math.hypot(o.x - x, (o.y - y) * 1.12) <
                (y - (w.upper ? deck : 0) < 0.49 ? 0.69 : 0.535) +
                  0.092 * Math.sin(j * 39 + g.id * 13))
          )
            destroy(o);
      }
      collapse(p, destroy, slabs, w.upper ? deck : 0);
    }
    const through = contact && w ? w.k : null;
    if (contact) {
      hit = contact;
      if (hit === "head") {
        damage = p.hp;
        g.players[g.a].heads++;
      } else damage = hit === "body" ? 45 : 28;
    }
    const weapon = g.players[g.a].kit;
    let blocked = 0,
      coverLoss = 0;
    if (damage && hit !== "head") {
      if (hit === "body") damage += 2 * weapon.rifle;
      if (hit === "limb") damage += weapon.rifle;
      if (through) {
        // Apply the material once to the upgraded hit, then resolve armor.
        const after = Math.round((damage * retained(through, weapon.pierce)) / 100);
        coverLoss = damage - after;
        damage = after;
      }
      blocked = Math.min(damage, hit === "limb" ? p.kit.pads : p.kit.vest * 2);
      damage -= blocked;
    }
    damage = Math.min(p.hp, damage);
    p.hp -= damage;
    g.ammo--;
    g.cd = (hit === "fuel" ? 1.38 : list.length ? 1.12 : 0.83) * (1 - weapon.bolt * 0.04);
    g.last = {
      id: ++g.id,
      x,
      y,
      hit,
      through,
      damage,
      blocked,
      coverLoss,
      list,
      slabs,
      t: g.t,
      side: 1 - g.a,
    };
    if (list.length) p.ruins.push(g.last);
    // Replay is a read-only timeline. Never resimulate the shot or the payout.
    if (!p.hp && contact) g.last = { ...g.last, track: tracks.get(p).slice() };
    if (!p.hp || g.ammo === 0) intermission(g);
  }
  function intermission(g) {
    g.phase = "review";
    g.left = g.last?.track ? reel.delay + reel.duration : 1.85;
    g.players[1 - g.a].vel = 0;
    g.players[1 - g.a].route = null;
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
            i.fire = i.smoke = i.climb = false;
            i.x = 0;
            i.y = 1;
            i.low = false;
            i.dir = 0;
          }
        }
      }
    } else {
      move(g, p, def, dt);
      record(p);
      if (g.phase === "hide") {
        if (g.left <= 0) {
          g.phase = "shoot";
          g.left = 14;
        }
      } else {
        g.aim = [clamp(atk.x, -7.7, 7.7), clamp(atk.y, -0.35, 4.65)];
        if (atk.fire && g.cd <= 0 && g.left > 0) shoot(g, ...g.aim);
        else if (g.left <= 0) {
          // A timeout ends play without replaying the previous successful shot.
          g.last = null;
          intermission(g);
        }
      }
    }
    atk.smoke = def.smoke = atk.climb = def.climb = atk.fire = def.fire = false;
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
      guess = 0,
      changeAt = 0,
      cloudAt = 0;
    return (g, i, dt) => {
      if (g.phase === "review" || g.phase === "end") return;
      const p = g.players[1 - g.a];
      if (turn !== g.turn) {
        turn = g.turn;
        next = 0;
        lastShot = -1;
        guess = 0;
        peek = false;
        changeAt = g.t + (p.y || Math.random() < 0.73 ? 0.25 : 4.7);
        cloudAt = g.t + 4.25 + Math.random() * 1.8;
      }
      if (role !== g.a) {
        if (p.smokes && !p.cloud && g.t >= cloudAt && !p.climbing && g.phase === "shoot") {
          i.smoke = true;
          cloudAt = g.t + 6;
          next = 0;
        }
        if (p.tower && (p.climbing || p.route !== null || g.t >= changeAt)) {
          if (!p.climbing && p.route === null) {
            i.climb = true;
            changeAt = g.t + 6.6 + Math.random() * 3;
          }
          i.low = false;
          i.dir = 0;
          next = 0;
          return;
        }
        if (g.t >= next || (g.id !== lastShot && g.phase === "shoot")) {
          lastShot = g.id;
          const options = p.walls.filter(
            (w) => w.on && w.y > p.y && w.y < p.y + 0.46 && w.k !== "fuel",
          );
          const chosen = options[Math.floor(Math.random() * options.length)];
          target = chosen ? chosen.x : Math.random() * 12 - 6;
          if (g.phase === "shoot" && Math.random() < 0.54)
            target = clamp(
              p.x + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2),
              -edge,
              edge,
            );
          const aid = p.loot.find(
            (o) => !o.taken && o.y === p.y && o.k === "med" && Math.abs(o.x - p.x) < 3,
          );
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
        const wall = p.walls.filter((w) => w.on && (w.y < 1.1 || w.upper));
        const bases = wall.filter((w) => w.k === "fuel" || (w.k === "stone" && w.y < 0.3));
        const pool = bases.length && Math.random() < 0.48 ? bases : wall;
        const w = pool[Math.floor(Math.random() * pool.length)];
        target = w?.x ?? guess;
        peek = w?.y ?? 0.8;
      }
      if (!obscured(p, g.t) && g.t < due - [0.65, 0.43, 0.28][level]) {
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
    gear,
    retained,
    prices,
    skins,
    loadout,
    deck,
    ladder,
    rungs,
    railZ,
    smokeTime,
    obscured,
    verticalActions,
    other,
    edge,
    clamp,
    input,
    pose,
    step,
    bot,
    cover,
    bodyHit,
    aimHint,
    rewards,
    rank,
    reel,
    replay,
  };
})();
