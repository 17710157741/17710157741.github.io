// Paths in gem coordinates. The renderer and software previews share the same design.
function mountScale(g) {
  return !g.design?.length ? 1 : [0.53, 0.565, 0.51][(g.id - 12) % 3];
}
function ornament(g) {
  const [metal, halo, matte] = g.design;
  const [, , , n, w, h, shape] = stones[g.id],
    form = formOf(g.id);
  const parts = [];
  const loop = (fn, count = 48) =>
    Array.from({ length: count + 1 }, (_, i) => fn((i * TAU) / count));
  const wire = (points, r, kind = 0) => parts.push({ points, r, kind });
  const bead = (p, r, kind = 0) => wire([p], r, kind);
  function rim(a, d, z) {
    const shapeCoord = (x) => (shape === 1 ? Math.sign(x) * pow(abs(x), 0.7) : x);
    return [shapeCoord(sin(a)) * w * d, shapeCoord(cos(a)) * h * d, z];
  }
  wire(
    loop((a) => rim(a, 1.04, -0.055), n),
    0.088,
  );
  wire(
    loop((a) => rim(a, 0.85, -0.29), n),
    0.052,
  );
  for (let i = 0; i < 6; i++) {
    const a = (TAU * (i + 0.5)) / 6;
    wire([rim(a, 0.72, -0.39), rim(a, 1.04, -0.044), rim(a, 0.92, 0.19)], 0.045);
    bead(rim(a, 0.92, 0.19), 0.064);
  }
  if (halo !== undefined) {
    wire(
      loop((a) => rim(a, 1.18, -0.045), n * 2),
      0.044,
    );
    if (halo)
      for (let i = 0; i < 24; i++) {
        const a = (i * TAU) / 24;
        bead(rim(a, 1.14, 0.058), 0.101);
        bead(rim(a, 1.14, 0.109), 0.084, 1);
      }
    else {
      wire(
        loop((a) => rim(a, 1.09, 0.025), n),
        0.074,
      );
      for (let i = 0; i < 48; i++) bead(rim((i * TAU) / 48, 1.16, 0.024), 0.032);
    }
  }
  if (form === "项圈") {
    for (const d of [1, 1.11])
      wire(
        loop((a) => [1.69 * d * sin(a), 1.45 - 0.51 * d * cos(a), -1.24 + 1.16 * d * cos(a)]),
        d === 1 ? 0.083 : 0.048,
      );
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36;
      bead(
        [1.78 * sin(a), 1.45 - 0.54 * cos(a), -1.24 + 1.22 * cos(a)],
        i % 3 ? 0.054 : 0.082,
        i % 3 ? 0 : 1,
      );
    }
    wire(
      loop((a) => [0.18 * sin(a), 1.115 + 0.28 * cos(a), 0.045], 24),
      0.057,
    );
  } else if (form === "戒指") {
    for (const offset of [-0.12, 0, 0.12])
      wire(
        loop((a) => [1.28 * sin(a), -1 + 1.06 * cos(a) + offset, -1.07 + 0.98 * cos(a)]),
        offset ? 0.085 : 0.133,
      );
    for (const s of [-1, 1]) {
      wire(
        [
          [s * 0.82, 0.42, -0.19],
          [s * 1.12, 0.24, -0.36],
          [s * 1.28, -1, -1.07],
        ],
        0.082,
      );
      for (let i = 0; i < 5; i++)
        bead([s * (1.015 + 0.054 * i), 0.086 - 0.064 * i, -0.232 - 0.096 * i], 0.108, 1);
    }
  } else {
    for (const y of [-0.76, -0.55])
      wire(
        loop((a) => [1.83 * sin(a), y + 0.15 * cos(a), -1.42 + 1.36 * cos(a)]),
        0.093,
      );
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      const at = (u, y, r = 1) => [1.83 * sin(u) * r, y, -1.42 + 1.36 * cos(u) * r];
      const peak = at(a, i % 2 ? 0.72 : 1.41, 1.08);
      wire(
        [
          at(a - TAU / 12, -0.57),
          at(a - 0.17, 0.13),
          peak,
          at(a + 0.17, 0.13),
          at(a + TAU / 12, -0.57),
        ],
        0.062,
      );
      bead(peak, 0.123);
      bead([peak[0], peak[1] + 0.09, peak[2]], 0.084, 1);
      wire(
        loop((t) => at(a + sin(t) * 0.12, 0.28 * cos(t) - 0.15), 16),
        0.037,
      );
      bead(at(a, -0.135), 0.13, 1);
    }
  }
  return { parts, metal, matte };
}
// Satin and mirror finishes use different highlight widths in a generated studio reflection.
function metalTexture(T, silver, matte) {
  const el = document.createElement("canvas");
  el.width = el.height = 128;
  const ctx = el.getContext("2d"),
    grad = ctx.createLinearGradient(19, 0, 109, 128);
  const colors = silver
    ? [
        "#1a3058",
        "#839cc2",
        "#ffffff",
        "#57759b",
        "#172945",
        "#dceeff",
        "#ffffff",
        "#50617b",
        "#efffff",
      ]
    : [
        "#6b330d",
        "#ed942b",
        "#fffbd1",
        "#eea239",
        "#642408",
        "#ffbb42",
        "#fffad8",
        "#a04e09",
        "#ffe489",
      ];
  const stops = matte
    ? [0, 0.13, 0.22, 0.33, 0.47, 0.59, 0.72, 0.91, 1]
    : [0, 0.17, 0.22, 0.31, 0.48, 0.495, 0.64, 0.87, 1];
  stops.forEach((v, i) => grad.addColorStop(v, colors[i]));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  if (matte) {
    ctx.fillStyle = silver ? "#bccce383" : "#ecad5288";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i++) {
      ctx.fillStyle = i % 2 ? "#00000012" : "#ffffff12";
      ctx.fillRect(0, i, 128, 1);
    }
  }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function makeMount(T, holder) {
  const surfaces = new Map(),
    group = new T.Group();
  holder.add(group);
  let key = "";
  return (g) => {
    const next = g.design?.length ? [g.id, ...g.design].join("-") : "";
    if (key === next) return;
    key = next;
    for (const mesh of group.children) mesh.geometry.dispose();
    group.clear();
    if (!key) return;
    const { parts, metal, matte } = ornament(g);
    // Batch each material into one draw call.
    for (const kind of [0, 1]) {
      const code = kind ? 4 : metal + 2 * (matte || 0);
      if (!surfaces.has(code))
        surfaces.set(
          code,
          new T.MeshMatcapMaterial({
            matcap: metalTexture(T, kind || metal, matte && !kind),
            flatShading: !!kind,
            color: kind ? 0xd4faff : 0xffffff,
          }),
        );
      const coords = [],
        normals = [],
        indices = [];
      for (const part of parts) {
        if (part.kind !== kind) continue;
        const pts = part.points.map((v) => new T.Vector3(...v)),
          offset = coords.length / 3;
        const closed = pts[0].distanceTo(pts.at(-1)) < 0.0001;
        const geo =
          pts.length === 1
            ? new T.SphereGeometry(part.r, 8, 6).translate(...part.points[0])
            : new T.TubeGeometry(
                new T.CatmullRomCurve3(closed ? pts.slice(0, -1) : pts, closed),
                Math.max(8, pts.length * 2),
                part.r,
                8,
                closed,
              );
        coords.push(...geo.attributes.position.array);
        normals.push(...geo.attributes.normal.array);
        for (const i of geo.index.array) indices.push(i + offset);
        geo.dispose();
      }
      if (!coords.length) continue;
      const mesh = new T.BufferGeometry();
      mesh.setIndex(indices);
      mesh.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
      mesh.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      group.add(new T.Mesh(mesh, surfaces.get(code)));
    }
  };
}
function drawMount(c, item, x, y, r, yaw, pitch, project3D) {
  const { parts, metal, matte } = ornament(item);
  const project = ([u, v, z]) => {
    const d = z * cos(yaw) - u * sin(yaw);
    return [
      u * cos(yaw) + z * sin(yaw),
      -v * cos(pitch) + d * sin(pitch),
      v * sin(pitch) + d * cos(pitch),
    ];
  };
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.lineCap = c.lineJoin = "round";
  const lines = parts.map((p) => ({ ...p, pts: p.points.map(project3D || project) }));
  lines.sort((a, b) => a.pts[0][2] - b.pts[0][2]);
  const grad = c.createLinearGradient(-1.5, -1.4, 1.6, 1);
  (metal
    ? ["#678ab2", "#fff", "#7b95b6", "#e3f7ff", "#627eac", "#f8fbff"]
    : ["#7f4210", "#fff7c0", "#c86909", "#ffda65", "#a74d11", "#fff6a1"]
  ).forEach((col, i) => grad.addColorStop(i / 5, col));
  for (const { pts, r, kind } of lines) {
    c.beginPath();
    for (const [a, b] of pts) c.lineTo(a, b);
    if (pts.length === 1) {
      c.arc(...pts[0].slice(0, 2), r, 0, TAU);
      c.fillStyle = kind ? "#edffff" : grad;
      c.fill();
    } else {
      c.strokeStyle = grad;
      c.lineWidth = r * 2;
      c.stroke();
      c.strokeStyle = matte ? "#ffffff38" : "#ffffe8bb";
      c.lineWidth = r * 0.43;
      c.stroke();
    }
  }
  c.restore();
}
