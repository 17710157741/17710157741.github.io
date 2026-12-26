// Short interaction sounds synthesized on the device. All times are in audio seconds.
const sfx = (() => {
  const key = "gem-run.sound";
  let enabled = true,
    ctx,
    bus,
    noise,
    lastChip = -1,
    lastSwipe = -1;
  try {
    enabled = localStorage.getItem(key) !== "off";
  } catch {}
  const buttons = document.querySelectorAll(".sound");
  function sync() {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(enabled));
      button.title = button.ariaLabel = enabled ? "关闭音效" : "开启音效";
    }
  }
  function volume() {
    if (!bus) return;
    bus.gain.setTargetAtTime(enabled && !document.hidden ? 0.72 : 0, ctx.currentTime, 0.008);
  }
  function unlock() {
    if (!enabled) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio({ latencyHint: "interactive" });
        bus = ctx.createGain();
        bus.gain.value = 0.72;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 6;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.12;
        bus.connect(limiter).connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.6), ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch {
      ctx = null;
      bus = null;
    }
  }
  for (const name of ["pointerdown", "touchend", "keydown", "click"])
    document.addEventListener(name, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", volume);
  for (const button of buttons) {
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.3 9.3 0 0 1 0 13"/><path class="mute" d="m16 9 6 6m0-6-6 6"/></svg>';
    button.onclick = () => {
      enabled = !enabled;
      try {
        localStorage.setItem(key, enabled ? "on" : "off");
      } catch {}
      sync();
      unlock();
      volume();
      if (enabled) play("select");
    };
  }
  sync();
  // One-shot envelopes with no looping voices. The inharmonic partials mimic struck crystal.
  function pulse(f, end, amplitude, duration, at, attack = 0.004, air = false) {
    const source = air ? ctx.createBufferSource() : ctx.createOscillator(),
      gain = ctx.createGain();
    let node = source;
    if (air) {
      source.buffer = noise;
      node = ctx.createBiquadFilter();
      node.type = "bandpass";
      node.Q.value = 0.8;
      source.connect(node);
    }
    node.frequency.setValueAtTime(f, at);
    node.frequency.exponentialRampToValueAtTime(end, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(amplitude, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.00005, at + duration);
    node.connect(gain).connect(bus);
    source.start(at);
    source.stop(at + duration + 0.01);
  }
  function play(event, n = 0, special = false) {
    if (!enabled || !ctx || document.hidden) return;
    const t = ctx.currentTime;
    const glass = (hz, a, d, delay = 0) => {
      pulse(hz * 1.012, hz, a, d, t + delay);
      pulse(hz * 2.013, hz * 2.01, a * 0.34, d * 0.59, t + delay, 0.002);
      pulse(hz * 3.47, hz * 3.46, a * 0.14, d * 0.31, t + delay, 0.002);
    };
    const breeze = (f, end, a, d, attack) => pulse(f, end, a, d, t, attack, true);
    switch (event) {
      case "select":
        glass(826, 0.115, 0.22);
        break;
      case "start":
        breeze(430, 3400, 0.32, 0.49, 0.11);
        glass(585, 0.18, 0.61);
        glass(1175, 0.095, 0.47, 0.09);
        break;
      case "swipe":
        if (t - lastSwipe > 0.1) {
          breeze(720, 1840, 0.115, 0.145, 0.024);
          lastSwipe = t;
        }
        break;
      case "chip":
        if (t - lastChip < 0.045) break;
        lastChip = t;
        glass([989, 1180, 1476][n % 3] * (0.99 + Math.random() * 0.02), 0.135, 0.32);
        pulse(380, 193, 0.064, 0.08, t);
        break;
      case "gate":
        breeze(450, 2690, 0.28, 0.39, 0.045);
        pulse(240, 122, 0.24, 0.31, t);
        glass(585 + n * 26, 0.18, 0.67);
        glass(1170 + n * 52, 0.076, 0.51, 0.055);
        if (special) {
          pulse(1930, 1840, 0.115, 0.22, t);
          glass(902, 0.14, 0.56, 0.11);
        }
        if (n % 3 === 0) {
          breeze(710, 4250, 0.2, 0.54, 0.19);
          glass(1571, 0.105, 0.69, 0.15);
          glass(2354, 0.049, 0.65, 0.225);
        }
        break;
      case "shield":
        glass(784, 0.175, 0.53);
        pulse(490, 1568, 0.11, 0.44, t, 0.08);
        break;
      case "block":
        breeze(4600, 550, 0.4, 0.32, 0.008);
        glass(695, 0.15, 0.38);
        break;
      case "hurt":
        pulse(227, 65, 0.26, 0.34, t);
        breeze(2100, 190, 0.37, 0.31, 0.006);
        break;
      case "lift":
        breeze(270, 2100, 0.33, 0.57, 0.15);
        glass(490, 0.19, 0.92, 0.085);
        glass(1472, 0.066, 0.84, 0.19);
        break;
      case "toss":
        breeze(600, 2800, 0.24, 0.45, 0.118);
        break;
      case "score":
        glass([658, 831, 986][n], 0.19, 0.55);
        if (special) glass([1316, 1662, 1972][n], 0.088, 0.74, 0.075);
        break;
      case "rank":
        pulse(178, 93, 0.245, 0.47, t);
        breeze(640, 3070, 0.27, 0.54, 0.072);
        glass(494, 0.19, 0.93);
        glass(988, 0.11, 1.08, 0.055);
        if (n >= 2) glass(1482, 0.092, 1.18, 0.13);
        if (n === 3) glass(1976, 0.078, 1.28, 0.21);
        break;
    }
  }
  return { play };
})();
