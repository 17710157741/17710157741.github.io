"use strict";
// Coordinates are shared between the survey and the deep-sky camera.
const optics = (() => {
  const dust = new Image(),
    patches = new Map();
  const ramp = (a, b, v) => {
    let t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  dust.src = window.plates?.dust || "dust.webp";
  function bloom(ctx, x, y, r, rgb, alpha) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (let [f, a] of [
      [0, 1],
      [0.12, 0.52],
      [0.35, 0.17],
      [0.68, 0.041],
      [1, 0],
    ])
      glow.addColorStop(f, "rgba(" + rgb + "," + a * alpha + ")");
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function light(ctx, x, y, size, color, spikes = false) {
    bloom(ctx, x, y, size * 6.6, color, 0.6);
    bloom(ctx, x, y, size * 1.9, color, 0.96);
    ctx.fillStyle = "#fffcf2";
    ctx.beginPath();
    ctx.arc(x, y, size * 0.31, 0, tau);
    ctx.fill();
    if (spikes) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.2);
      for (let a = 0; a < 4; a++) {
        const ray = ctx.createLinearGradient(0, 0, size * 3, 0);
        ray.addColorStop(0, "#e1edffa6");
        ray.addColorStop(1, "#e8ffff00");
        ctx.fillStyle = ray;
        ctx.fillRect(0, -0.36, size * 3, 0.72);
        ctx.rotate(Math.PI * 0.5);
      }
      ctx.restore();
    }
  }
  function patch(i, j, k) {
    // A small deterministic atlas also bounds memory on wide and high-DPI screens.
    const id = (Math.imul(i, 7) + Math.imul(j, 11) + Math.imul(k, 5)) & 15;
    if (patches.has(id)) return patches.get(id);
    let rnd = randomStream(87931 + id * 1973);
    const tile = canvas(544, 544),
      p = tile.getContext("2d");
    p.translate(16, 16);
    for (let n = 0; n < 1150; n++) {
      let x = rnd() * 512,
        y = rnd() * 512,
        s = rnd() ** 8;
      const col = ["149,196,255", "207,218,255", "255,206,164", "166,216,255", "255,248,240"][
        n % 5
      ];
      if (s > 0.968) {
        light(p, x, y, 1 + rnd() * 1.34, col, s > 0.996);
        continue;
      }
      p.fillStyle = "rgba(" + col + "," + (0.16 + s * 0.62 + rnd() * 0.23) + ")";
      p.beginPath();
      p.arc(x, y, 0.31 + s * 0.51, 0, tau);
      p.fill();
    }
    patches.set(id, tile);
    return tile;
  }
  function sky(ctx, ox, oy, m, zoom) {
    ctx.save();
    ctx.fillStyle = "#02040a";
    ctx.fillRect(0, 0, W, H);
    if (dust.naturalWidth) {
      let w = 13 * m,
        h = 9 * m;
      ctx.globalAlpha = 1 - 0.77 * ramp(1.05, 4.2, zoom);
      for (let i = Math.floor(0.5 - ox / w); i <= Math.floor(0.5 + (W - ox) / w); i++)
        for (let j = Math.floor(0.5 - oy / h); j <= Math.floor(0.5 + (H - oy) / h); j++) {
          ctx.save();
          ctx.translate(ox + i * w, oy + j * h);
          ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
          ctx.drawImage(dust, -w / 2, -h / 2, w + 0.35, h + 0.35);
          ctx.restore();
        }
    }
    ctx.globalCompositeOperation = "lighter";
    // Successive layers reveal fainter stars without changing the positions of existing ones.
    for (let k = -4; k <= 10; k++) {
      const span = m * 2 ** -k;
      if (span < 175 || span > 1480) continue;
      ctx.globalAlpha =
        ramp(175, 405, span) * (1 - ramp(625, 1480, span)) * (1 - 0.65 * ramp(1.8, 5, zoom)) * 0.78;
      const pad = span / 32;
      for (let i = Math.floor((-ox - pad) / span); i <= Math.floor((W - ox + pad) / span); i++)
        for (let j = Math.floor((-oy - pad) / span); j <= Math.floor((H - oy + pad) / span); j++)
          ctx.drawImage(
            patch(i, j, k),
            ox + i * span - pad,
            oy + j * span - pad,
            span + pad * 2,
            span + pad * 2,
          );
    }
    ctx.restore();
  }
  // Preserve the measured plate in the centre and extend its diffuse colour into the surrounding sky.
  function plate(image) {
    const w = image.naturalWidth,
      h = image.naturalHeight,
      layer = canvas(w, h),
      p = layer.getContext("2d");
    p.drawImage(image, 0, 0);
    const dim = 288,
      tmp = canvas(dim, dim),
      t = tmp.getContext("2d");
    t.drawImage(image, 0, 0, dim, dim);
    const pixels = t.getImageData(0, 0, dim, dim);
    let noise = canvas(32, 32),
      q = noise.getContext("2d"),
      rnd = randomStream(471);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        q.fillStyle = "rgba(0,0,0," + rnd() + ")";
        q.fillRect(x, y, 1, 1);
      }
    let field = canvas(dim, dim),
      f = field.getContext("2d");
    for (let s of [6, 15, 32]) {
      f.globalAlpha = 0.53;
      f.drawImage(noise, 0, 0, s, s, 0, 0, dim, dim);
    }
    let turbulence = f.getImageData(0, 0, dim, dim).data;
    for (let y = 0; y < dim; y++)
      for (let x = 0; x < dim; x++) {
        let i = (x + y * dim) * 4,
          a = Math.abs((2 * x) / dim - 1),
          b = Math.abs((2 * y) / dim - 1),
          n = turbulence[i + 3] / 255;
        let r = (a ** 3 + b ** 3) ** (1 / 3);
        let lum = Math.max(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2]) / 255;
        let edge = r + (0.62 - n) * 0.54 - (lum - 0.26) * 0.22;
        pixels.data[i + 3] =
          255 * (1 - ramp(0.47, 1.08, edge)) * (1 - ramp(0.84, 1, Math.max(a, b)));
      }
    t.putImageData(pixels, 0, 0);
    p.globalCompositeOperation = "destination-in";
    p.drawImage(tmp, 0, 0, w, h);
    const cloud = canvas(384, 384),
      b = cloud.getContext("2d");
    b.filter = "blur(19px)";
    b.drawImage(layer, 57, 57, 270, 270);
    b.filter = "none";
    b.globalCompositeOperation = "destination-in";
    const fade = b.createRadialGradient(192, 192, 0, 192, 192, 192);
    fade.addColorStop(0, "#0002");
    fade.addColorStop(0.38, "#0009");
    fade.addColorStop(0.56, "#000");
    fade.addColorStop(1, "#0000");
    b.fillStyle = fade;
    b.fillRect(0, 0, 384, 384);
    layer.cloud = cloud;
    return layer;
  }
  function mist(ctx, a, x, y, r, strength) {
    let h = (r * a.height) / a.width;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha *= strength;
    ctx.drawImage(a.cloud, x - 2.34 * r, y - 2.34 * h, 4.68 * r, 4.68 * h);
    ctx.restore();
  }
  return { sky, plate, dust, light, mist, bloom, ramp };
})();
