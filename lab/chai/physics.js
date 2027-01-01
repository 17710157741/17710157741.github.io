"use strict";
const sites = [
  ["旧泵房", 5, 1, 1, 0, 85],
  ["机修车间", 8, 1, 1.18, 1, 130],
  ["值班楼", 6, 2, 1.3, 2, 185],
  ["老砖厂", 9, 2, 1.5, 3, 240],
  ["调度中心", 7, 3, 1.7, 4, 320],
  ["自由女神像", 8, 2, 1.94, 5, 460],
  ["东岸客运站", 8, 2, 2.08, 6, 580],
  ["海岬酒店", 8, 3, 2.25, 7, 780],
];
let world,
  bricks = [],
  grid,
  loose = [],
  particles = [],
  smoke = [],
  remaining,
  total,
  wall,
  stage,
  stageNo,
  checkIn,
  finished,
  finishTime,
  damageScale = 1;
const rubbleMat = matte(0xd88663, concrete),
  roofMat = matte(0xbfbab4, concrete),
  glass = matte(0xffffff, glassMap, 0.34, 0.16);
const crackTex = tex(
  canvas(256, 256, (g, w, h) => {
    for (let i = 0; i < 11; i++) fissure(g, 128, 128, 3 + random() * 5, 119, random() * tau, 2);
  }),
);
const crackMat = new T.MeshBasicMaterial({
  map: crackTex,
  transparent: true,
  opacity: 0.93,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
const crackBox = new T.BoxGeometry(B + 0.001, H + 0.001, B + 0.001);
const key = (x, y, z) => x + 32 * z + 512 * y;
const dustMaterial = new T.SpriteMaterial({
  map: dustMap,
  transparent: true,
  depthWrite: false,
  color: 0xe9d5bd,
});
const toP = (x, y, z) => V((x - 5.5) * B, (y + 0.5) * H, -z * B);
const geoCache = new Map();
function geo(x, y, z, kind) {
  const id = kind + "_" + x + "_" + ((y % 16) + (y >= 16 ? 16 : 0)) + "_" + z;
  if (geoCache.has(id)) return geoCache.get(id);
  const g = new T.BoxGeometry(B, H, B),
    a = g.attributes.uv,
    cols = [];
  for (let i = 0; i < a.count; i++) {
    let face = i >> 2,
      inside =
        face === 3 ||
        (face === 4 && z !== 0) ||
        (face === 5 && z === 0) ||
        (face === 1 && x > 0) ||
        (face === 0 && x < 11);
    let shade = inside ? 0.26 : 1;
    // Ground contact darkening fades over the first two courses.
    if (y < 2) shade *= .58 + .21 * (y + (g.attributes.position.getY(i) > 0 ? 1 : 0));
    cols.push(shade, shade, shade);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  for (let i = 0; i < a.count; i++) {
    let face = i >> 2,
      u = a.getX(i),
      v = a.getY(i);
    if (kind === "wall") {
      let col = face === 0 ? z : face === 1 ? 11 - z : face === 5 ? 11 - x : x;
      a.setXY(
        i,
        (face === 4 && z === 0 && y < 8 ? col + u : (col % 4) + u) / 12,
        ((y % 8) + v) / 8,
      );
    } else if (kind === "window") a.setXY(i, ((x % 2) + u) / 2, ((y % 2) + v) / 2);
  }
  geoCache.set(id, g);
  return g;
}
function fixed(x, y, z, kind) {
  const p = toP(x,y,z), w=B, h=H,
    mat = kind === "window" ? glass : kind === "roof" ? roofMat : wall;
  const mesh = model(scene, geo(x, y, z, kind), mat, ...p.toArray());
  if (kind === "roof") {
    if (!z) {
      mesh.position.z += 0.055;
      mesh.scale.z = 1.16;
    }
  }
  if (kind === "window") {
    if (!z || z === stage[1] - 1) mesh.scale.z = 0.66;
    else mesh.scale.x = 0.66;
  }
  const col = world.createCollider(
    R.ColliderDesc.cuboid(w / 2, h / 2, w / 2)
      .setTranslation(p.x, p.y, p.z)
      .setFriction(0.68),
  );
  const block = {
    x,
    y,
    z,
    p,
    mesh,
    col,
    kind,
    hp: (kind === "window" ? 0.22 : kind === "roof" ? 1.3 : 1) * stage[3],
    box: new T.Box3().setFromCenterAndSize(p, V(w, h, w)),
  };
  dress(block);
  grid.set(key(x, y, z), block);
  bricks.push(block);
}
function generate(n) {
  clearStatic();
  for (const b of bricks) scene.remove(b.mesh);
  for (const obj of [...loose, ...particles, ...smoke]) scene.remove(obj.mesh);
  if (world) {
    for (let o of smoke) o.mesh.material.dispose();
    world.free();
    wall.map.dispose();
    wall.dispose();
  }
  world = new R.World(V(0, -9.81, 0));
  world.timestep = 1 / 60;
  world.numSolverIterations = 4;
  world.createCollider(
    R.ColliderDesc.cuboid(130, 0.3, 130).setTranslation(0, -0.3, 0).setFriction(0.78),
  );
  stageNo = n;
  stage = sites[n % sites.length];
  setSiteScale(stage[4]===5);
  shiftConditions(stage[4]>=5 ? 4 : stage[4]);
  harbourMode(stage[4]>=6);
  selectLighting(stage[4]>=6);
  damageScale = 1 + Math.floor(n / sites.length) * 0.11;
  removed.clear();
  grid = new Map();
  bricks = [];
  loose = [];
  particles = [];
  smoke = [];
  wall = stage[4]>=5 ? matte(0xe4cfae, concrete.clone()) : matte(0xffffff, facade(stage[4]));
  wall.vertexColors = true;
  wall.bumpMap = wall.map;
  wall.bumpScale = 0.022;
  const depth = stage[1];
  if (stage[4]===5) buildMonument();
  else if(stage[4]>=6) {buildHarbour(stage[4]===7);fitOut(stage[4]===7);}
  else for (let floor = 0; floor < stage[2]; floor++) {
    const inset = floor === 0 ? 0 : stage[4] === 3 ? 3 : floor === 2 ? 2 : 0;
    for (let z = 0; z < depth; z++)
      for (let x = inset; x < 12; x++) {
        const side = x === inset || x === 11;
        for (let y = 0; y < 8; y++) {
          const roof = y === 7;
          if (!roof && !side && z !== 0 && z !== depth - 1) continue;
          if (
            !roof &&
            !floor &&
            !z &&
            y <= 4 &&
            (x === 9 || x === 10 || (stage[4] === 1 && x >= 1 && x <= 3))
          )
            continue;
          if (!roof && floor === 0 && stage[4] === 3 && z === depth - 1 && x % 3 === 1 && y < 5)
            continue;
          const pane =
            y >= 2 &&
            y <= 5 &&
            (side
              ? z >= 2 && z < depth - 1 && z % 4 !== 0
              : x === 1 || x === 2 || (floor && (x === 8 || x === 9)));
          if (
            roof &&
            z > 0 &&
            z < depth - 1 &&
            !side &&
            x % 3 !== 0 &&
            z % 2 === 0 &&
            !(stage[4] === 4 && x === 2)
          )
            continue;
          fixed(x, y + floor * 8, z, roof ? "roof" : pane ? "window" : "wall");
        }
      }
  }
  total = remaining = bricks.length;
  checkIn = -1;
  finished = false;
  finishTime = 0;
  world.step();
  staticDirty = true;
}
function dust(p, amount) {
  for (let i = 0; i < amount && smoke.length < 56; i++) {
    const mesh = new T.Sprite(dustMaterial.clone());
    mesh.material.rotation = random() * tau;
    mesh.position.copy(p);
    scene.add(mesh);
    smoke.push({
      mesh,
      v: V(random() * 2 - 1, random() * 0.83, random() * 2 - 1),
      age: 0,
      life: 0.57 + random() * 0.95,
    });
  }
}
const chip = new T.DodecahedronGeometry(1, 0);
function chips(p, amount, dir, mat) {
  for (let i = 0; i < amount && particles.length < 165; i++) {
    let s = random() ** 2 * 0.086 + 0.015,
      mesh = model(
        scene,
        chip,
        mat || pick([rubbleMat, roofMat]),
        ...p.toArray(),
        s,
        s * (0.33 + random()),
        s * 0.64,
      );
    mesh.castShadow = false;
    const v = V(random() * 6 - 3, random() * 4, random() * 6 - 3).addScaledVector(
      dir,
      random() * 3,
    );
    particles.push({ mesh, v, age: 0, life: 1.04 + random() * 1.43 });
  }
}
function unlink(b, pay = true) {
  staticDirty = true;
  removed.add(key(b.x, b.y, b.z));
  grid.delete(key(b.x, b.y, b.z));
  b.dead = true;
  remaining--;
  scene.remove(b.mesh);
  if(b.cells)for(const c of b.cells)if(c.collider)world.removeCollider(c.collider,true);
  world.removeCollider(b.col, true);
  if (pay) earn(b);
}
function discard(obj) {
  scene.remove(obj.mesh);
  world.removeRigidBody(obj.body);
}
const rocks = Array.from({ length: 11 }, () => {
  const g = new T.BoxGeometry(1, 1, 1, 2, 2, 2),
    a = g.attributes.position,
    offset = new Map();
  for (let i = 0; i < a.count; i++) {
    let v = V().fromBufferAttribute(a, i),
      k = v.toArray().join();
    if (!offset.has(k))
      offset.set(
        k,
        v
          .clone()
          .multiplyScalar(0.78 + random() * 0.22)
          .add(rndVec(0.18)),
      );
    a.setXYZ(i, ...offset.get(k).toArray());
  }
  g.computeVertexNormals();
  return g;
});
function rigid(mesh, p, size, vel, rot, heavy) {
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, p.y, p.z)
      .setLinvel(...vel.toArray())
      .setAngvel(rot)
      .setLinearDamping(0.17)
      .setAngularDamping(0.47),
  );
  world.createCollider(
    R.ColliderDesc.cuboid(size.x * 0.485, size.y * 0.485, size.z * 0.485)
      .setDensity(1600)
      .setRestitution(0.12)
      .setFriction(0.75),
    body,
  );
  scene.add(mesh);
  mesh.position.copy(p);
  loose.push({ body, mesh, age: 0, heavy, prev: 0, scale: mesh.scale.clone() });
  if (loose.length > 150) {
    const stale = loose.findIndex((o) => o.age > 1.3 || !o.heavy);
    discard(loose.splice(Math.max(0, stale), 1)[0]);
  }
}
function rndVec(s) {
  return V((random() - 0.5) * s, (random() - 0.5) * s, (random() - 0.5) * s);
}
function destroy(b, dir, force) {
  unlink(b);
  const window = b.kind === "window";
  dust(b.p, window ? 1 : 3);
  chips(b.p, window ? 25 : 10, dir, window ? glass : b.size ? cement : b.kind === "copper" ? patina : null);
  if (window) {
    if(b.size)for(let i=0;i<12 && particles.length<155;i++){
      const p=b.p.clone().add(V((random()-.5)*b.size.x,(random()-.5)*b.size.y,(random()-.5)*b.size.z));
      const shard=model(scene,chip,glazing,...p.toArray(),.038+random()*.08,.14,.009);
      shard.rotation.y=random()*pi;
      particles.push({mesh:shard,v:rndVec(2.6).addScaledVector(dir,1.9),age:0,life:1.6});
    }
    return;
  }
  for (let i = 0; i < 4; i++) {
    let w = B * (0.34 + random() * 0.13),
      h = H * 0.43,
      d = B * (0.3 + random() * 0.32);
    const p = b.p
      .clone()
      .add(V(((i % 2) - 0.5) * w, (Math.floor(i / 2) - 0.5) * h, 0))
      .addScaledVector(dir, (i % 2 ? 1 : -1) * 0.12);
    const o = model(scene, pick(rocks), b.kind === "copper" ? patina : b.size ? pick([cement,roofMat]) : pick([rubbleMat, cement, roofMat]), 0, 0, 0, w, h, d);
    rigid(
      o,
      p,
      V(w, h, d),
      rndVec(2.2)
        .addScaledVector(dir, (i % 2 ? 1 : -1) * force * (0.42 + 0.54 * random()))
        .add(V(0, 1.49, 0)),
      rndVec(13),
      false,
    );
  }
}
function strike(hit) {
  const power = 1 + data.items[0] * 0.39,
    radius = 1.38 + data.items[2] * 0.249,
    dir = hit.direction;
  const center = hit.b.p.clone().lerp(hit.point, 0.25);
  let count = 0;
  for (const b of grid.values()) {
    let dist = b.p.distanceTo(center);
    if (b.kind === "copper" || b.size) {
      // Allow impacts to travel across neighbouring folds.
      dist = b.box.distanceToPoint(hit.point) + (b === hit.b ? 0 : .54);
    }
    if (dist > radius) continue;
    const impact = (power * (b === hit.b ? 1.32 : 1.91 * (1 - dist / radius))) / damageScale;
    if(b.size && b.kind==="wall"){
      if(impact<.25 || (b!==hit.b && b.box.distanceToPoint(hit.point)>.43))continue;
      chipWall(b,hit.point,impact*(b===hit.b?1:.42));
      b.hp=Math.max(.001,b.hp-impact);
      if(b.cells.filter(c=>c.piece.parent===b.mesh).length<=(b.legacy?7:24)){
        destroy(b,dir,4.2);count++;
      }
      continue;
    }
    b.hp -= impact;
    if (b.hp <= 0) {
      destroy(b, dir, 5.5);
      count++;
    } else if (!b.mesh.children.some((child) => child.material === crackMat)) {
      addCracks(b);
    }
  }
  chips(hit.point, 18, dir.clone().negate(), hit.b.kind==="copper" ? patina : hit.b.size ? (hit.b.kind==="window"?glazing:roofMat) : null);
  dust(hit.point, hit.b.kind==="window" ? 1 : 7);
  fracture();
  staticDirty = true;
  checkIn = 0.08;
  dirty = true;
  soundImpact(hit.b.kind, count);
}
// Support travels up intact masonry and across short spans. Floating clusters fall together.
function supports(all = false) {
  const held = new Set();
  if (!all && stage[4]>=6) harbourSupports(held);
  else if (!all) {
    for (let y = 0; y < stage[2] * 8; y++) {
      const row = [];
      for (const b of grid.values())
        if (b.y === y) {
          row.push(b);
          if (!y || held.has(key(b.x, y - 1, b.z))) held.add(key(b.x, y, b.z));
        }
      let reach = stage[4]===5 ? 0 : y % 8 === 7 ? 5 : y % 8 === 5 ? 2 : 0;
      for (let i = 0; i < reach; i++) {
        const near = [];
        for (let b of row) {
          const k = key(b.x, y, b.z);
          if (!held.has(k) && [1, -1, 32, -32].some((d) => held.has(k + d))) near.push(k);
        }
        for (let k of near) held.add(k);
      }
    }
  }
  let unsupported = [...grid.values()].filter((b) => !held.has(key(b.x, b.y, b.z)));
  if (!unsupported.length) return;
  // Square tear lines limit a single fragment's size, allowing sections to tumble independently.
  for (let b of unsupported) {
    if (b.dead) continue;
    let batch = [b],
      k = key(b.x, b.y, b.z),
      max = b.size ? 1 : b.kind === "roof" ? 3 : Math.min(3, 7 - (b.y % 8));
    let a = b.kind === "roof" ? (b.z === stage[1] - 1 ? -32 : 32) : 512;
    for (let i = 1; i < max; i++) {
      let o = grid.get(k + a * i);
      if (!o || held.has(k + a * i) || o.kind !== b.kind) break;
      batch.push(o);
    }
    const p = b.p.clone().lerp(batch.at(-1).p, 0.5),
      g = group(scene);
    for (let o of batch) {
      unlink(o);
      o.mesh.position.sub(p);
      g.add(o.mesh);
    }
    let s = V(B, a === 512 ? H * batch.length : H, a === 512 ? B : B * batch.length);
    if(b.size)s=b.size;
    if (b.kind === "copper") s = b.box.clone().union(batch.at(-1).box).getSize(V());
    const sign = b.kind==="copper" ? Math.sign(b.p.z-baseZ) : b.z === 0 ? 1 : b.z === stage[1] - 1 ? -1 : random() - 0.5;
    rigid(
      g,
      p,
      s,
      V((b.kind==="copper" ? b.p.x*.22 : (b.x - 5.5) * 0.12) + random() - 0.5, random() * 0.33, sign * (0.57 + random())),
      V(sign * (0.34 + random() * 1.5), random() - 0.5, (random() - 0.5) * 1.6),
      true,
    );
    if (random() < 0.18) dust(p, 1);
  }
  fracture();
  rumble(unsupported.length);
}
function simulate(dt) {
  if (checkIn >= 0 && (checkIn -= dt) < 0) {
    supports();
    if (!finished && remaining <= total * 0.22) {
      finished = true;
      finishTime = stage[4]===5 ? 5 : 2.8;
      supports(true);
      if (stage[4]===5) topple();
      resetInput();
    }
  }
  world.step();
  for (let i = loose.length - 1; i >= 0; i--) {
    const o = loose[i],
      p = o.body.translation(),
      v = o.body.linvel().y;
    o.mesh.position.copy(p);
    o.mesh.quaternion.copy(o.body.rotation());
    o.age += dt;
    if (o.prev < -2.9 && v > o.prev * 0.53) {
      dust(o.mesh.position, 2);
      thud(-o.prev);
      if (o.heavy && o.prev < -5 && stage[4]!==5) {
        chips(o.mesh.position, 9, V(0, 1, 0));
        loose.splice(i, 1);
        discard(o);
        continue;
      }
    }
    o.prev = v;
    if (o.age > 5.6 || p.y < -8) {
      discard(o);
      loose.splice(i, 1);
    } else if (o.age > 5) o.mesh.scale.copy(o.scale).multiplyScalar((5.6 - o.age) / 0.6);
  }
  for (let list of [smoke, particles])
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i],
        p = o.mesh.position;
      o.age += dt;
      p.addScaledVector(o.v, dt);
      if (list === smoke) {
        o.mesh.scale.setScalar(0.59 + o.age * 2.18);
        o.mesh.material.opacity = 0.54 * (1 - o.age / o.life) ** 2;
      } else {
        o.v.y -= 12 * dt;
        if (p.y < (o.floor||.048)) {
          p.y = o.floor||.048;
          o.v.y = Math.abs(o.v.y) * 0.33;
          o.v.x *= 0.66;
          o.v.z *= 0.66;
        }
        if (p.y > (o.floor||.05)) {
          o.mesh.rotation.x += dt * 6;
          o.mesh.rotation.z -= dt * 5;
        }
        if (o.life - o.age < 0.5) o.mesh.scale.multiplyScalar(0.92);
      }
      if (o.age >= o.life) {
        scene.remove(o.mesh);
        if (list === smoke) o.mesh.material.dispose();
        list.splice(i, 1);
      }
    }
}

// Attach chipped brick and aggregate only to newly exposed faces.
function fracture() {
  if(stage[4]>=6)return breakHarbourEdges();
  for (let b of grid.values()) {
    if (b.kind === "window" || b.kind === "copper") continue;
    for (let [x, y, z, dx, dy, dz] of [
      [1, 0, 0, B, 0, 0],
      [-1, 0, 0, -B, 0, 0],
      [0, 1, 0, 0, H, 0],
      [0, -1, 0, 0, -H, 0],
      [0, 0, 1, 0, 0, -B],
      [0, 0, -1, 0, 0, B],
    ]) {
      let k = key(b.x + x, b.y + y, b.z + z);
      if (!removed.has(k) || b.edges?.has(k)) continue;
      if (!b.edges) b.edges = new Set();
      b.edges.add(k);
      for (let j = 0; j < 7; j++) {
        let t = j / 6 - 0.5,
          s = 0.037 + random() * 0.1;
        const o = model(
          b.mesh,
          chip,
          pick([cement, rubbleMat, roofMat, rubbleMat]),
          x ? dx * 0.5 : t * 0.53,
          y ? dy * 0.49 : (x ? t : 0.34) * 0.42,
          z ? dz * 0.5 : 0.215 + random() * 0.04,
          s,
          s * 0.86,
          s * 0.67,
        );
        o.rotation.set(random(), random(), random());
        o.castShadow = false;
      }
    }
  }
}
let removed = new Set();

// Bake intact surfaces and chipped edges into a handful of draw calls between impacts.
// Keep the original objects for precise bounds and detach them when the bonds fail.
let staticDirty = true,
  fixedBatches = [];
function clearStatic() {
  for (const batch of fixedBatches) {
    scene.remove(batch);
    batch.geometry.dispose();
  }
  fixedBatches = [];
}
const shadedMaterials=new Map();
function shaded(mat){
  if(!shadedMaterials.has(mat)){
    const copy=mat.clone();
    copy.vertexColors=true;
    applyLightMap(copy);
    shadedMaterials.set(mat,copy);
  }
  return shadedMaterials.get(mat);
}
function bake() {
  if(stage[4]>=6)relight();
  staticDirty = false;
  clearStatic();
  const groups = new Map();
  const intact = [...grid.values()];
  if (stage[4]===5 && !finished) intact.push({mesh:monument});
  for (const b of intact) {
    scene.remove(b.mesh);
    b.mesh.updateMatrixWorld(true);
    b.mesh.traverse((o) => {
      if (!o.isMesh) return;
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(o);
    });
  }
  for (const [mat, objects] of groups) {
    const geo = new T.BufferGeometry(),
      v = V(),
      normal = new T.Matrix3();
    let total = 0,
      indexCount = 0;
    const shadeInterior=stage[4]>=6 && mat.isMeshStandardMaterial && !mat.transparent;
    for (const o of objects) {
      const g = o.geometry;
      total += g.attributes.position.count;
      indexCount += g.index ? g.index.count : g.attributes.position.count;
    }
    const idx = new Uint32Array(indexCount),
      pos = new Float32Array(total * 3),
      nor = new Float32Array(total * 3),
      colors = new Float32Array(total * 3),
      uv = new Float32Array(total * 2);
    let k = 0,
      j = 0;
    for (const o of objects) {
      const g = o.geometry,
        a = g.attributes;
      normal.getNormalMatrix(o.matrixWorld);
      const length = a.position.count;
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[j++] = k + g.index.array[i];
      else for (let i = 0; i < length; i++) idx[j++] = k + i;
      for (let i = 0; i < length; i++) {
        v.fromBufferAttribute(a.position, i)
          .applyMatrix4(o.matrixWorld)
          .toArray(pos, (i + k) * 3);
        if(shadeInterior){
          const h=(v.y+.02)%storey;
          const depth=sat((-v.z-.65)/2.4)*sat((v.z+11)/1.8);
          const occlusion=1-.29*Math.exp(-Math.abs(h)*4)-.16*Math.exp(-Math.abs(storey-deck-h)*4);
          const light=occlusion*(1-.18*depth);
          const j=(i+k)*3;
          colors[j]=light*1.04;colors[j+1]=light;colors[j+2]=light*(1-.09*depth);
        }
        v.fromBufferAttribute(a.normal, i)
          .applyNormalMatrix(normal)
          .toArray(nor, (i + k) * 3);
      }
      uv.set(a.uv.array, k * 2);
      if(a.color && shadeInterior){
        for(let l=0;l<a.color.array.length;l++)colors[k*3+l]*=a.color.array[l];
      }else if (a.color) colors.set(a.color.array, k * 3);
      k += length;
    }
    geo.setIndex(new T.BufferAttribute(idx, 1));
    for (const [name, arr, size] of [
      ["position", pos, 3],
      ["normal", nor, 3],
      ["uv", uv, 2],
    ])
      geo.setAttribute(name, new T.BufferAttribute(arr, size));
    if (mat.vertexColors||shadeInterior) geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    let m = model(scene, geo, shadeInterior?shaded(mat):mat, 0, 0, 0);
    if (mat === crackMat) m.castShadow = false;
    if(mat===glazing||mat===shadowPool)m.castShadow=false;
    fixedBatches.push(m);
  }
}
