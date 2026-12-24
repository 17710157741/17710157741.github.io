// Painted over the 3D view, behind the controls. Both animations use simulation time.
const paintEffects = (() => {
  const layer = document.getElementById("effects"),
    ctx = layer.getContext("2d");
  const { clamp, dirtDuration, superDuration, flight } = Rapids;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tau = Math.PI * 2;
  const drips = [
    [-62, 24, 7, 30],
    [-38, 39, 12, 65],
    [-9, 40, 6, 36],
    [22, 40, 9, 83],
    [46, 27, 6, 44],
    [70, 8, 5, 26],
  ];
  // A rounded starburst, with lobes that stretch out into droplets.
  const stain = new Path2D(
    "M-85 4 Q-106 -6 -79 -12 Q-55 -16 -79 -42 Q-92 -61 -65 -48 Q-40 -29 -40 -56 Q-43 -91 -23 -64 Q-7 -37 13 -67 Q32 -91 30 -61 Q24 -40 57 -48 Q90 -58 67 -34 Q47 -12 87 -21 Q124 -24 91 -5 Q64 6 86 25 Q110 52 70 35 Q47 23 48 52 Q49 73 32 59 Q15 45 4 65 Q-4 78 -15 62 Q-25 46 -53 57 Q-82 68 -68 43 Q-56 26 -90 30 Q-118 27 -85 16 Q-71 10 -85 4Z",
  );
  function oval(x, y, w, h, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, tau);
    ctx.fill();
  }
  function spill(t, side, w, h) {
    const p = t / (dirtDuration - flight),
      open = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / 0.125), 3);
    const radius = Math.min(w * 0.00385, h * 0.0044);
    ctx.save();
    ctx.translate(w / 2 + side * Math.min(w, h) * 0.097, h * (0.422 + p * p * 0.19));
    ctx.scale(radius * side, radius);
    ctx.globalAlpha = Math.min(1, (1 - p) * 2.8) * 0.97;
    ctx.rotate(-0.09);
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4,
        r = (109 + ((i * 37) % 55)) * open;
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.79 + Math.pow(p, 2) * (18 + (i % 4) * 29);
      const b = 2 + ((i * 7) % 10);
      ctx.fillStyle = i % 3 ? "#7c3716" : "#a84f20";
      oval(x, y, b * 1.35, b, a);
      ctx.fillStyle = "#eda25b";
      oval(x - b * 0.3, y - b * 0.45, b * 0.45, b * 0.18, -0.44);
    }
    const scale = 0.2 + 0.8 * open + (reduced ? 0 : Math.sin(t * 23) * 0.13 * Math.exp(-t * 8));
    ctx.scale(scale, scale);
    ctx.fillStyle = "#783315";
    for (const [x, y, b, len] of drips) {
      const d = (0.12 + 0.9 * p) * len;
      ctx.beginPath();
      ctx.moveTo(x - 1.6 * b, y - 14);
      ctx.quadraticCurveTo(x, y, x - b * 0.81, y + d);
      ctx.arc(x, y + d, b * 0.81, Math.PI, 0, true);
      ctx.quadraticCurveTo(x, y, x + 1.6 * b, y - 14);
      ctx.fill();
      ctx.fillStyle = "#b9672d";
      oval(x - b * 0.27, y + d - 1, 0.2 * b, 0.41 * b);
      ctx.fillStyle = "#783315";
    }
    const brown = ctx.createRadialGradient(-12, -19, 8, 0, 0, 91);
    brown.addColorStop(0, "#b96026");
    brown.addColorStop(0.7, "#98431a");
    brown.addColorStop(1, "#713015");
    ctx.fillStyle = "#572411";
    ctx.translate(0, 3);
    ctx.fill(stain);
    ctx.translate(0, -3);
    ctx.fillStyle = brown;
    ctx.fill(stain);
    ctx.fillStyle = "#e48842";
    oval(-44, -27, 15, 4, -0.45);
    oval(-23, -35, 4, 3);
    oval(40, 18, 8, 4, -0.3);
    oval(55, 11, 3, 2);
    ctx.fillStyle = "#733213";
    oval(9, 24, 6, 4);
    oval(-32, 14, 4, 2);
    oval(30, -23, 3, 2);
    ctx.restore();
  }
  function rush(s, w, h) {
    const t = superDuration - s.turbo;
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.turbo * 4, t * 8);
    ctx.translate(w * 0.5, h * 0.46);
    ctx.scale(w, h);
    const glow = ctx.createRadialGradient(0, 0, 0.32, 0, 0, 0.7);
    glow.addColorStop(0, "#ffec3600");
    glow.addColorStop(0.82, "#ffb10060");
    glow.addColorStop(1, "#ff7413c9");
    ctx.fillStyle = glow;
    ctx.fillRect(-0.5, -0.46, 1, 1);
    if (!reduced)
      for (let i = 0; i < 48; i++) {
        const a = i * 2.4,
          r = 0.32 + 0.35 * ((t * 2.8 + i * 0.663) % 1);
        const x = Math.cos(a),
          y = Math.sin(a);
        ctx.fillStyle = i % 3 ? "#fffac591" : "#fffffff2";
        ctx.beginPath();
        ctx.moveTo(r * x, r * y);
        ctx.lineTo((r + 0.18) * x - 0.005 * y, (r + 0.18) * y + 0.005 * x);
        ctx.lineTo((r + 0.18) * x + 0.005 * y, (r + 0.18) * y - 0.005 * x);
        ctx.fill();
      }
    ctx.restore();
  }
  return (s, running) => {
    const t = dirtDuration - s.dirt - flight;
    const dirty = s.dirt > 0 && t >= 0;
    layer.hidden = !running || (!dirty && !s.turbo);
    if (layer.hidden) return;
    const w = innerWidth,
      h = innerHeight,
      k = Math.min(1.5, devicePixelRatio, 1440 / Math.max(w, h));
    if (layer.width !== Math.round(w * k) || layer.height !== Math.round(h * k)) {
      layer.width = Math.round(w * k);
      layer.height = Math.round(h * k);
    }
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (s.turbo) rush(s, w, h);
    if (dirty) spill(t, s.stainSide, w, h);
  };
})();
