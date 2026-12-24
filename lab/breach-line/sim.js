// Metres, seconds, kilograms. Rigid bodies and ray tests run at a fixed 90 Hz.
globalThis.Breach = (() => {
  const R = RAPIER,
    T = THREE,
    vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    copy = (p) => vec().copy(p);
  const stages = [
    ["海关前哨", 7, ["ooo", "ooo", "ooo", " o "], 0],
    ["碎玻璃港", 7, ["oooo", "oggo", "goog", " oo "], 1],
    ["双子船坞", 7, ["oo oo", "og go", "oo oo", " g o ", " o o "], 0],
    ["悬挑仓楼", 7, [" oo ", "oooo", "oggo", "oooo", " oo "], 2],
    ["高架栈桥", 6, ["o   o", "o   o", "ooooo", "ogoog", "o   o"], 1],
    ["阶梯工厂", 6, ["oooo", "gooo", "goo ", "oo  ", "go  ", "o   "], 2],
    ["联运中枢", 7, ["oo oo", "og go", "ooooo", "gogog", " ooo ", "  o  "], 3],
    ["天际堡垒", 7, ["oo  oo", "og  go", "oo  oo", "oooooo", " oggo ", " oooo ", "  oo  "], 2],
  ].map(([name, ammo, rows, drums]) => ({ name, ammo, rows, drums }));
  const B = 3.36,
    H = 3.08,
    D = 3.3,
    A = 0.34,
    dt = 1 / 90;
  function create(index, fx = () => {}) {
    const level = stages[index],
      cols = level.rows[0].length;
    const world = new R.World({ x: 0, y: -9.81, z: 0 }),
      events = new R.EventQueue(true);
    world.timestep = dt;
    world.numSolverIterations = 6;
    let seed = index + 51;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const objects = new Set(),
      lookup = new Map(),
      floors = [],
      targets = [],
      rockets = [];
    const game = {
      level,
      index,
      width: cols * B,
      height: level.rows.length * H,
      objects,
      targets,
      rockets,
      world,
      time: 0,
      ammo: level.ammo,
      down: 0,
      chain: 0,
      peak: 0,
      lastDown: -5,
      broken: 0,
      shots: 0,
      fireAt: 0,
      lastImpact: -10,
      settle: 0,
      won: null,
      scan: 0,
      assist: 0,
    };
    function make(k, x, y, z, w, h, d, fixed = true, density = 2050) {
      const desc = fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic();
      const b = world.createRigidBody(
        desc.setTranslation(x, y, z).setLinearDamping(0.065).setAngularDamping(0.24),
      );
      const shape = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setDensity(density)
        .setRestitution(0.075)
        .setFriction(0.72);
      if (k !== "ground")
        shape
          .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
          .setContactForceEventThreshold(480);
      const c = world.createCollider(shape, b);
      const o = {
        k,
        x,
        y,
        z,
        w,
        h,
        d,
        b,
        c,
        fixed,
        life: 1,
        dead: false,
        hitAt: -1,
        top: y,
        seed: rand(),
      };
      objects.add(o);
      lookup.set(c.handle, o);
      return o;
    }
    make("ground", 0, -0.55, 0, 180, 1.1, 130);
    const xOf = (i) => (i - cols / 2) * B;
    let barrels = level.drums;
    for (let f = 0; f < level.rows.length; f++) {
      const row = level.rows[f],
        posts = [],
        slabs = [],
        walls = [];
      floors.push({ posts, slabs, walls });
      const filled = (i) => row[i] && row[i] !== " ";
      for (let i = 0; i <= cols; i++) {
        if (!filled(i) && !filled(i - 1)) continue;
        for (const z of [-1.22, 1.22]) {
          if (f && !floors[f - 1].slabs.some((s) => s.slot === i || s.slot === i - 1)) continue;
          const p = make("post", xOf(i), f * H + (H - A) / 2, z, 0.49, H - A - 0.006, 0.49);
          p.slot = i;
          posts.push(p);
        }
      }
      for (let i = 0; i < cols; i++) {
        if (!filled(i)) continue;
        const x = xOf(i + 0.5),
          s = make("slab", x, (f + 1) * H - A / 2, 0, B - 0.012, A, D);
        s.bridge = index === 4 && f === 2;
        s.slot = i;
        slabs.push(s);
        if (row[i] === "g") {
          const g = make(
            "glass",
            x,
            f * H + (H - A) / 2,
            1.26,
            B - 0.55,
            H - A - 0.02,
            0.088,
            true,
            670,
          );
          g.slot = i;
          walls.push(g);
        }
        if (f && !floors[f - 1].slabs.some((lower) => lower.slot === i)) continue;
        const drum = barrels > 0 && f < 3 && ((i + f + index) % 3 === 0 || (f === 2 && i === 0));
        if (drum) {
          make("fuel", x - 0.78, f * H + 0.594, 0.59, 0.78, 1.18, 0.78, false, 330);
          barrels--;
        }
        if ((i * 3 + f * 7 + index) % 5 === 0 && f < level.rows.length - 1 && !drum) continue;
        const target = make(
          "guard",
          x + (drum ? 0.56 : (rand() - 0.5) * 1.13),
          f * H + 0.86,
          (rand() - 0.5) * 0.8,
          0.59,
          1.71,
          0.56,
          false,
          145,
        );
        target.b.enableCcd(true);
        targets.push(target);
      }
    }
    function free(o) {
      if (!o?.fixed || o.gone || o.k === "ground") return;
      o.fixed = false;
      o.b.setBodyType(R.RigidBodyType.Dynamic, true);
      o.b.wakeUp();
      game.broken++;
    }
    function erase(o) {
      objects.delete(o);
      lookup.delete(o.c.handle);
      world.removeRigidBody(o.b);
      o.gone = true;
    }
    function smash(o) {
      if (o.gone) return;
      const pos = copy(o.b.translation()),
        rot = new T.Quaternion().copy(o.b.rotation()),
        v = copy(o.b.linvel());
      if (o.fixed) game.broken++;
      erase(o);
      fx("crack", pos, o);
      if (o.k === "glass") return;
      const n = o.k === "post" ? 4 : 2;
      for (let j = 0; j < n; j++) {
        const along = o.k === "post";
        const shift = ((j + 0.5) / n - 0.5) * (along ? o.h : o.w);
        const q = vec(along ? 0 : shift, along ? shift : 0, 0)
          .applyQuaternion(rot)
          .add(pos);
        const part = make(
          "debris",
          q.x,
          q.y,
          q.z,
          (along ? o.w : o.w / n) * 0.95,
          (along ? o.h / n : o.h) * 0.93,
          o.d * 0.95,
          false,
        );
        part.b.setRotation(rot, true);
        part.b.setLinvel(v, true);
        part.b.setAngvel(vec(rand() - 0.5, rand() - 0.5, rand() - 0.5), true);
      }
    }
    // Release unsupported bays from the bottom up. Adjacent spans can cantilever
    // a narrow overhang only while the load centroid stays inside the supports.
    function supports() {
      let below = null;
      for (const { posts, slabs, walls } of floors) {
        for (const p of posts)
          if (
            below &&
            !below.some((s) => s.fixed && !s.gone && (s.slot === p.slot || s.slot === p.slot - 1))
          )
            free(p);
        const live = posts.filter((p) => p.fixed && !p.gone);
        for (const s of slabs) {
          if (!s.fixed || s.gone) continue;
          const under = live.filter((p) => p.slot === s.slot || p.slot === s.slot + 1);
          const overhang =
            under.length === 2 &&
            under[0].slot === under[1].slot &&
            slabs.some(
              (t) =>
                t.fixed &&
                !t.gone &&
                Math.abs(t.slot - s.slot) === 1 &&
                live.filter((p) => p.slot === t.slot || p.slot === t.slot + 1).length === 4,
            );
          // The continuous bridge deck transfers load to the two end piers.
          const pier = (slot) =>
            live.some((p) => p.slot === slot && p.z > 0) &&
            live.some((p) => p.slot === slot && p.z < 0);
          const bridge =
            s.bridge &&
            slabs.length === cols &&
            slabs.every((t) => t.fixed && !t.gone) &&
            pier(0) &&
            pier(cols);
          if (under.length < 3 && !overhang && !bridge) free(s);
        }
        // Check each connected run of deck against the extremities of the bearing posts.
        for (let j = 0; j < slabs.length;) {
          const run = [slabs[j++]];
          if (!run[0].fixed || run[0].gone) continue;
          while (
            j < slabs.length &&
            slabs[j].fixed &&
            !slabs[j].gone &&
            slabs[j].slot === run.at(-1).slot + 1
          )
            run.push(slabs[j++]);
          const cx = run.reduce((a, s) => a + s.x, 0) / run.length;
          const base = live.filter((p) => p.slot >= run[0].slot && p.slot <= run.at(-1).slot + 1);
          if (!base.some((p) => p.x < cx - 0.02) || !base.some((p) => p.x > cx + 0.02))
            run.forEach(free);
        }
        for (const w of walls)
          if (!slabs.some((s) => s.slot === w.slot && s.fixed && !s.gone)) free(w);
        below = slabs;
      }
    }
    function hit(o) {
      if (o.dead) return;
      o.dead = true;
      game.down++;
      game.chain = game.time - game.lastDown < 1.6 ? game.chain + 1 : 1;
      game.lastDown = game.time;
      game.peak = Math.max(game.peak, game.chain);
      // The standing collider becomes a smaller torso, with four jointed bodies.
      // Preserve the original point velocity and pose so a moving deck carries the guard.
      const q = new T.Quaternion().copy(o.b.rotation()),
        v = copy(o.b.linvel()),
        p = copy(o.b.translation());
      o.c.setShape(new R.Cuboid(0.225, 0.494, 0.18));
      o.c.setTranslationWrtParent(vec(0, 0.35, 0));
      o.c.setDensity(245);
      o.b.setAngularDamping(1.05);
      o.b.setAngvel(vec(rand() * 4 - 2, rand() * 3, rand() * 6 - 3), true);
      for (const s of [-1, 1])
        for (const leg of [true, false]) {
          const root = leg ? vec(s * 0.135, -0.105, 0) : vec(s * 0.306, 0.395, 0);
          const local = leg ? vec(0, 0.35, 0) : vec(0, 0.239, -0.044);
          const u = copy(root).sub(local).applyQuaternion(q).add(p);
          const limb = make(
            leg ? "leg" : "arm",
            u.x,
            u.y,
            u.z,
            leg ? 0.207 : 0.16,
            leg ? 0.758 : 0.603,
            leg ? 0.248 : 0.207,
            false,
            leg ? 342 : 206,
          );
          limb.b.setRotation(q, true);
          limb.b.setLinvel(v, true);
          limb.b.setAngularDamping(2.4);
          const joint = world.createImpulseJoint(
            R.JointData.spherical(root, local),
            o.b,
            limb.b,
            true,
          );
          joint.setContactsEnabled(false);
        }
      fx("down", copy(o.b.translation()), o);
    }
    function burst(pos, power = 1, direct = null) {
      game.lastImpact = game.time;
      fx("blast", pos, power);
      const fuel = [],
        occluded = new Set();
      world.updateSceneQueries();
      for (const o of objects) {
        if (o.k === "ground" || o === direct || o.k === "glass") continue;
        const d = copy(o.b.translation()).sub(pos),
          dist = d.length();
        if (dist < 0.1 || dist > 7 * power) continue;
        const r = world.castRay(
          new R.Ray(pos, d.normalize()),
          dist,
          true,
          undefined,
          undefined,
          undefined,
          undefined,
          (c) => {
            const block = lookup.get(c.handle);
            return (
              block &&
              block !== direct &&
              block !== o &&
              (block.k === "post" || block.k === "slab" || block.k === "debris")
            );
          },
        );
        if (r) occluded.add(o);
      }
      for (const o of [...objects]) {
        if (o.k === "ground") continue;
        const dist =
          copy(o.c.projectPoint(pos, true).point).distanceTo(pos) * (occluded.has(o) ? 2.4 : 1);
        if (dist > 4.65 * power) continue;
        const force = Math.max(0, 1 - dist / (3.48 * power));
        if (o.k === "guard") {
          if (dist < 2.32 * power || o === direct) hit(o);
          else if (force > 0.06) o.b.wakeUp();
        } else if (o.k === "fuel") {
          if (dist < 2.85 * power) {
            fuel.push(copy(o.b.translation()));
            erase(o);
          }
        } else if (["slab", "post", "glass"].includes(o.k)) {
          const mult = { post: 1.55, slab: 0.83, glass: 4 }[o.k];
          o.life -= force * mult * power;
          if (o === direct || o.life <= 0 || (o.k === "post" && dist < 2.24 * power)) smash(o);
        }
      }
      supports();
      for (const o of objects) {
        if (o.fixed) continue;
        const p = copy(o.b.translation()),
          dir = copy(p).sub(pos),
          dist = dir.length();
        if (dist > 5.8 * power) continue;
        dir.y += 0.62;
        dir.normalize();
        const m = o.b.mass(),
          speed = Math.min(
            o.k === "leg" || o.k === "arm" ? 9 : 16,
            12 * power * (1 - dist / (5.8 * power)) ** 2 * (1200 / Math.max(40, m)) ** 0.35,
          );
        const point = copy(o.c.projectPoint(pos, true).point).lerp(p, 0.56);
        o.b.applyImpulseAtPoint(
          dir.multiplyScalar(m * speed * (occluded.has(o) ? 0.26 : 1)),
          point,
          true,
        );
      }
      for (const p of fuel) burst(p, 1.28);
    }
    const shotSpeed = 62;
    function launch(origin, goal, kind = "normal") {
      if (
        game.won !== null ||
        game.time < game.fireAt ||
        game.down === game.targets.length ||
        (!game.ammo && kind === "normal")
      )
        return false;
      game.fireAt = game.time + 0.76;
      game.settle = 0;
      game.shots++;
      if (kind === "normal") game.ammo--;
      else game.assist++;
      const p = copy(origin),
        v = copy(goal).sub(p),
        t = v.length() / shotSpeed;
      v.multiplyScalar(1 / Math.max(0.05, t));
      v.y += 4.905 * t;
      rockets.push({ p, v, kind, age: 0 });
      fx("launch", p, kind);
      return true;
    }
    function ray(p, d, len) {
      const r = world.castRay(new R.Ray(p, d), len, true);
      return r
        ? { pos: copy(p).addScaledVector(d, r.timeOfImpact), o: lookup.get(r.collider.handle) }
        : null;
    }
    function step() {
      if (game.won !== null) return;
      game.time += dt;
      for (const r of [...rockets]) {
        const delta = copy(r.v).multiplyScalar(dt);
        delta.y -= 4.905 * dt * dt;
        r.v.y -= 9.81 * dt;
        r.age += dt;
        const to = ray(r.p, copy(delta).normalize(), delta.length());
        if (to || r.age > 1.3 || r.p.z < -9) {
          rockets.splice(rockets.indexOf(r), 1);
          if (to) burst(to.pos, r.kind === "heavy" ? 1.43 : r.kind === "drone" ? 0.83 : 1, to.o);
          else fx("miss", r.p);
        } else {
          r.p.add(delta);
          fx("trail", r.p, r);
        }
      }
      world.step(events);
      const split = new Set(),
        barrels = new Set(),
        knock = new Set();
      let thump = 0,
        at = null;
      events.drainContactForceEvents((ev) => {
        const a = lookup.get(ev.collider1()),
          b = lookup.get(ev.collider2());
        if (!a || !b) return;
        const impulse = ev.totalForceMagnitude() * dt;
        for (const o of [a, b]) {
          if (o.k === "ground") continue;
          const dv = impulse / Math.max(1, o.b.mass());
          if (o.k === "guard" && !o.dead && dv > 2.65) knock.add(o);
          if (o.k === "fuel" && dv > 5.2) barrels.add(o);
          if (
            (o.k === "glass" && impulse > 650) ||
            (o.k === "post" && impulse > 17400) ||
            (o.k === "slab" && impulse > 53400)
          )
            split.add(o);
          if (impulse > thump && impulse > 1950) {
            thump = impulse;
            at = copy(o.b.translation());
          }
        }
      });
      if (at) fx("land", at, thump);
      knock.forEach(hit);
      for (const o of split) smash(o);
      if (split.size) supports();
      for (const o of barrels)
        if (!o.gone) {
          const p = copy(o.b.translation());
          erase(o);
          burst(p, 1.24);
        }
      for (const o of targets)
        if (!o.dead) {
          const p = o.b.translation(),
            q = o.b.rotation();
          o.top = Math.max(o.top, p.y);
          if (
            p.y < -0.5 ||
            (p.y < o.top - 1.6 && o.b.linvel().y > -1.35) ||
            1 - 2 * (q.x * q.x + q.z * q.z) < 0.43
          )
            hit(o);
        }
      if (!rockets.length && (game.down === targets.length || !game.ammo)) {
        const moving = [...objects].some(
          (o) => !o.fixed && !o.b.isSleeping() && o.b.linvel().y < -0.9,
        );
        game.settle += dt;
        if (
          game.down === targets.length
            ? game.time - Math.max(game.lastDown, game.lastImpact) > 1.65
            : game.settle > 6 || (game.settle > 2.65 && !moving)
        )
          game.won = game.down === targets.length;
      } else game.settle = 0;
    }
    world.updateSceneQueries();
    return Object.assign(game, {
      step,
      launch,
      ray,
      dispose() {
        events.free();
        world.free();
      },
    });
  }
  return { create, stages, dt };
})();
