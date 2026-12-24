// World coordinates: y increases upward, one unit is half a fresh block.
export const duration = 25,
  edge = 3.8,
  limit = 20;
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
export const other = (r) => (r === "chef" ? "tofu" : "chef");
const rand = () => Math.random() * 2 - 1;
export function area(p) {
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum) / 2;
}
function clip(p, dist) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      u = dist(a),
      v = dist(b);
    if (u >= 0) out.push(a);
    if (u >= 0 != v >= 0) out.push(a.map((x, j) => x + ((b[j] - x) * u) / (u - v)));
  }
  return out;
}
export function fresh() {
  return {
    time: -3,
    x: 0,
    v: 0,
    soft: { squash: 0, rate: 0, lean: 0, sway: 0, lift: 0, rise: 0 },
    poly: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    hp: 100,
    attack: null,
    ready: 0,
    boost: 0,
    evade: 0,
    dashEnd: -1,
    shots: 0,
    hits: 0,
    outcome: "",
    last: null,
  };
}
export const input = () => ({
  dir: 0,
  target: null,
  aim: 0,
  angle: 0,
  height: 0,
  fire: false,
  dash: false,
  special: false,
});
// A blade is [center x, center y, radians clockwise from vertical].
// Using a unit normal keeps the kerf constant, including for a horizontal slice.
export const reach = 1.44;
export function blades(b, special) {
  const { aim: x, height: y, angle: a } = b;
  if (!special) return [[x, y, a]];
  const dx = Math.cos(a),
    dy = -Math.sin(a);
  const gap = 0.65 + 0.33 * dx * dx;
  return [-gap, gap].map((d) => [x + dx * d, y + dy * d, a]);
}
export function swipe(from, to, pixelUnit) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  const tap = Math.hypot(dx, dy) * pixelUnit < 11;
  const angle = tap ? 0 : Math.atan2(dx * (dy < 0 ? -1 : 1), Math.abs(dy));
  let aim = (from[0] + to[0]) * 0.5,
    height = (from[1] + to[1]) * 0.5;
  // Pick the point on the swipe nearest the middle of the playable strip.
  // Strokes drawn entirely above/below it can still aim by x and inclination.
  if (!tap && Math.abs(dy) > Math.abs(dx) * 0.45 && from[1] * to[1] <= 0) {
    aim = from[0] - (from[1] * dx) / dy;
    height = 0;
  } else if (tap || Math.abs(height) > 1.15) height = 0;
  return { aim: clamp(aim, -edge, edge), height, angle };
}

// A damped shear spring lags behind the feet. Compression widens and deepens
// the block by equal factors, preserving volume. Gravity handles lost support.
function spring(g, dt, previousV, dashing) {
  const s = g.soft,
    dv = g.v - previousV;
  const stride = Math.sin(g.time * 11);
  const goal = 0.058 * stride + (dashing ? 0.13 : 0);
  if (g.time > 0 && !s.lift && Math.floor(g.time * 1.75) > Math.floor((g.time - dt) * 1.75)) {
    s.rise = 2.16;
    s.rate -= 1.42;
  }
  s.sway += -dv * 0.79 + (-370 * s.lean - 10 * s.sway - 5.3 * g.v) * dt;
  s.lean = clamp(s.lean + s.sway * dt, -0.31, 0.31);
  s.rate += Math.abs(dv) * 0.19 + (490 * (goal - s.squash) - 11 * s.rate) * dt;
  s.squash = clamp(s.squash + s.rate * dt, -0.17, 0.235);
  if (s.lift > 0 || s.rise > 0) {
    s.rise -= 27 * dt;
    s.lift += s.rise * dt;
    if (s.lift <= 0) {
      s.lift = 0;
      s.rate += Math.min(4, -s.rise * 0.78);
      s.rise = s.rise < -2 ? -s.rise * 0.24 : 0;
    }
  }
}
export function pose(g) {
  const s = g.soft,
    sy = 1 - s.squash;
  const sx = 1 / Math.sqrt(sy);
  // The near wall resists the upper edge when the base stops at the lane limit.
  // Keep the entire front face inside the smallest phone viewport.
  let lean = s.lean;
  for (const [a, b] of g.poly) {
    const arm = b + 0.65;
    if (arm <= 0) continue;
    const x = g.x + a * sx;
    lean = clamp(lean, Math.min(0, (-4.06 - x) / arm), Math.max(0, (4.06 - x) / arm));
  }
  return { sx, sy, lean, lift: s.lift };
}
export function front([x, y], p) {
  return [x * p.sx + (y + 0.65) * p.lean, (y + 1) * p.sy - 1 + p.lift];
}
export function cut(g, x, angle, y = 0) {
  const offset = g.x,
    p = pose(g);
  const nx = Math.cos(angle),
    ny = -Math.sin(angle);
  const d = (pt) => {
    const [a, b] = front(pt, p);
    return (a + offset - x) * nx + (b - y) * ny;
  };
  // Intersect the finite blade segment with the actual moving convex face.
  let enter = -reach,
    exit = reach;
  const face = g.poly.map((pt) => front(pt, p));
  for (let i = 0; i < face.length; i++) {
    const a = face[i],
      b = face[(i + 1) % face.length];
    const ux = b[0] - a[0],
      uy = b[1] - a[1];
    const cross = ux * (y - a[1]) - uy * (x - offset - a[0]),
      slope = ux * nx + uy * ny;
    if (Math.abs(slope) < 1e-8) {
      if (cross < 0) return;
    } else if (slope > 0) enter = Math.max(enter, -cross / slope);
    else exit = Math.min(exit, -cross / slope);
    if (enter > exit) return;
  }
  const parts = [clip(g.poly, (pt) => d(pt) - 0.045), clip(g.poly, (pt) => -d(pt) - 0.045)];
  const sign = area(parts[0]) >= area(parts[1]) ? -1 : 1;
  if (sign === 1) parts.reverse();
  const hp = area(parts[0]) * 25;
  if (g.hp - hp < 0.04) return;
  const xs = parts[0].map((pt) => pt[0]),
    shift = (Math.max(...xs) + Math.min(...xs)) / 2;
  const bottom = Math.min(...parts[0].map((pt) => pt[1])) + 1;
  const half = (Math.max(...xs) - Math.min(...xs)) / 2;
  g.x = clamp(offset + shift * p.sx + bottom * p.lean, -edge + half, edge - half);
  g.poly = parts[0].map(([u, v]) => [u - shift, v - bottom]);
  g.soft.lift += bottom * p.sy;
  g.hp = hp;
  return { poly: parts[1], x: offset, sign, p, dx: nx * sign, dy: ny * sign };
}
export function step(g, c, t, dt) {
  if (g.outcome) return;
  g.time += dt;
  const now = g.time;
  if (now < 0) {
    spring(g, dt, 0, false);
    t.dash = c.fire = c.special = false;
    return;
  }
  const progress = now / duration;
  const half = Math.max(...g.poly.map((p) => Math.abs(p[0])));
  const direction = t.dir || Math.sign((t.target ?? g.x) - g.x);
  if (t.dash && now >= g.evade) {
    g.evade = now + 3.4;
    g.dashEnd = now + 0.16;
    g.dashDir = direction || (g.x > 0 ? -1 : 1);
  }
  t.dash = false;
  const fast = now < g.dashEnd;
  const speed = fast ? 10.8 : 2.9;
  const dx = fast
    ? g.dashDir * speed * dt
    : t.dir
      ? t.dir * speed * dt
      : clamp((t.target ?? g.x) - g.x, -speed * dt, speed * dt);
  const previous = g.x;
  g.x = clamp(g.x + dx, -edge + half, edge - half);
  const previousV = g.v;
  g.v = (g.x - previous) / dt;
  spring(g, dt, previousV, fast);
  if (fast && !t.dir) t.target = g.x;
  if (!g.attack && (c.fire || c.special) && now >= g.ready) {
    const special = c.special && now >= g.boost;
    const delay = 0.57 - 0.25 * progress + (special ? 0.1 : 0);
    const lines = blades(c, special);
    g.attack = { lines, start: now, at: now + delay, special };
    g.shots++;
    g.ready = now + 1.23 - progress * 0.46;
    if (special) g.boost = now + 5;
  }
  c.fire = c.special = false;
  if (g.attack && now >= g.attack.at) {
    const before = g.hp,
      pieces = [];
    for (const [x, y, a] of g.attack.lines) {
      const fragment = cut(g, x, a, y);
      if (fragment) pieces.push(fragment);
    }
    if (pieces.length) {
      g.hits++;
      g.soft.rate += 4.65;
      g.soft.sway -= pieces[0].sign * 3.2;
      g.soft.rise = 2.5;
    }
    g.last = { ...g.attack, at: now, lost: before - g.hp, pieces };
    g.attack = null;
  }
  if (g.hp <= limit) g.outcome = "chef";
  else if (now >= duration) g.outcome = "tofu";
}
export function bot(role, level = 1) {
  const b = input();
  let next = 0.45,
    react = 0,
    seen = null;
  return (g) => {
    const now = g.time;
    if (now < 0) return b;
    if (role === "chef" && now >= next && now >= g.ready) {
      b.angle = rand() * [0.86, 1.1, 1.32][level];
      b.height = clamp(Math.max(...g.poly.map((p) => p[1])) * 0.5 - 0.5 + rand() * 0.23, -1, 1);
      const lead = g.v * (0.14 + 0.077 * level);
      b.aim = clamp(g.x + lead + rand() * [1.76, 1.17, 0.5][level], -edge, edge);
      b.special = now > 2 && now >= g.boost && Math.random() < [0.23, 0.58, 0.9][level];
      b.fire = true;
      next = now + [1.75, 1.29, 0.89][level] + Math.random() * 0.32;
    }
    if (role === "tofu") {
      if (now > next) {
        next = now + 0.55 + Math.random() * 0.8;
        b.target = rand() * 3;
      }
      const a = g.attack;
      if (a && seen !== a) {
        seen = a;
        react = now + [0.42, 0.24, 0.17][level] + rand() * 0.1;
      }
      if (a && now >= react) {
        react = Infinity;
        if (Math.random() < [0.45, 0.8, 0.95][level]) {
          const maxMove = (a.at - now) * 2.9;
          let best = -1e9;
          for (const dir of [-1, 0, 1]) {
            const dash = dir && g.evade <= now && level > 0 && Math.random() < 0.54;
            const dest = clamp(g.x + dir * (maxMove + (dash ? 1.12 : 0)), -2.8, 2.8);
            const score =
              Math.min(
                ...a.lines.map(([x, y, a]) => {
                  const dx = dest - x,
                    dy = Math.max(...g.poly.map((p) => p[1])) * 0.5 - 0.5 - y;
                  return Math.max(
                    Math.abs(dx * Math.cos(a) - dy * Math.sin(a)),
                    Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) - reach,
                  );
                }),
              ) -
              Math.abs(dest) * 0.09;
            if (score > best) {
              best = score;
              b.target = dest;
              b.dash = !!dash;
            }
          }
          next = a.at + 0.08;
        }
      }
    }
    return b;
  };
}
