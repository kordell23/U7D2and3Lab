// Santa Anna's ghost jump scare. Drawn in code (no image files) with a synthesized scream.
// One quick flash only (no strobing). Sound plays if the device isn't muted.
(function () {
  let ctx = null;
  function audio() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch (e) { ctx = null; }
    return ctx;
  }
  // Browsers only allow sound after the person has clicked something, so warm up on the first click.
  ["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, () => audio(), { once: true, capture: true }));

  function scream(ac) {
    const t = ac.currentTime;
    const out = ac.createGain(); out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.9, t + 0.04);
    out.gain.setValueAtTime(0.9, t + 1.2);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    // distortion for grit
    const shaper = ac.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 512) - 1; curve[i] = Math.tanh(x * 4); }
    shaper.curve = curve; shaper.connect(out);
    const band = ac.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1400; band.Q.value = 0.9; band.connect(shaper);
    // shrieking voices
    [0, 7, -5, 12].forEach((detune, i) => {
      const o = ac.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(420 + i * 37, t);
      o.frequency.exponentialRampToValueAtTime(980 + i * 60, t + 0.25);
      o.frequency.exponentialRampToValueAtTime(760 + i * 40, t + 1.9);
      o.detune.value = detune * 10;
      const lfo = ac.createOscillator(); lfo.frequency.value = 7 + i; const lg = ac.createGain(); lg.gain.value = 38;
      lfo.connect(lg); lg.connect(o.frequency);
      const g = ac.createGain(); g.gain.value = 0.22; o.connect(g); g.connect(band);
      o.start(t); lfo.start(t); o.stop(t + 2.2); lfo.stop(t + 2.2);
    });
    // breathy noise
    const len = ac.sampleRate * 2.2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = buf; const ng = ac.createGain(); ng.gain.value = 0.35; n.connect(ng); ng.connect(band); n.start(t);
    // cannon-like boom underneath
    const b = ac.createOscillator(); b.type = "sine"; b.frequency.setValueAtTime(140, t); b.frequency.exponentialRampToValueAtTime(38, t + 0.6);
    const bg = ac.createGain(); bg.gain.setValueAtTime(1.0, t); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    b.connect(bg); bg.connect(comp); b.start(t); b.stop(t + 1);
  }

  const SVG = `
<svg viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="sk" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#f4efe2"/><stop offset=".6" stop-color="#cfc6b2"/><stop offset="1" stop-color="#7d7565"/></radialGradient>
    <radialGradient id="eye" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2c0"/><stop offset=".25" stop-color="#ff3b1f"/><stop offset="1" stop-color="#ff3b1f" stop-opacity="0"/></radialGradient>
    <radialGradient id="aura" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#9fe6c4" stop-opacity=".35"/><stop offset="1" stop-color="#9fe6c4" stop-opacity="0"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
    <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a4a"/><stop offset="1" stop-color="#05070d"/></linearGradient>
  </defs>
  <ellipse cx="200" cy="250" rx="210" ry="260" fill="url(#aura)"/>
  <!-- ghostly wisps -->
  <path d="M70 380 C40 450 90 470 60 520 L340 520 C310 470 360 450 330 380 Z" fill="#bfe9d6" opacity=".18" filter="url(#blur)"/>
  <!-- coat and shoulders -->
  <path d="M40 520 C40 430 90 380 150 365 L250 365 C310 380 360 430 360 520 Z" fill="url(#coat)"/>
  <path d="M160 362 L200 430 L240 362 Z" fill="#7a1010"/>
  <path d="M150 365 L200 440 L250 365" fill="none" stroke="#c8a13c" stroke-width="5"/>
  <!-- epaulettes -->
  <g fill="#d4ad45"><ellipse cx="95" cy="392" rx="52" ry="16"/><ellipse cx="305" cy="392" rx="52" ry="16"/></g>
  <g stroke="#b88a2a" stroke-width="4">
    <path d="M52 398 v26 M62 400 v28 M72 402 v30 M82 403 v30 M92 404 v30 M102 404 v30 M112 403 v28 M122 401 v26 M132 399 v22"/>
    <path d="M268 399 v22 M278 401 v26 M288 403 v28 M298 404 v30 M308 404 v30 M318 403 v30 M328 402 v30 M338 400 v28 M348 398 v26"/>
  </g>
  <circle cx="200" cy="455" r="6" fill="#d4ad45"/><circle cx="200" cy="485" r="6" fill="#d4ad45"/>
  <!-- skull -->
  <path d="M200 120 C120 120 105 190 112 240 C116 270 128 288 140 300 L146 340 C150 356 170 372 200 372 C230 372 250 356 254 340 L260 300 C272 288 284 270 288 240 C295 190 280 120 200 120 Z" fill="url(#sk)"/>
  <path d="M128 262 C142 250 160 252 170 262" stroke="#8d846f" stroke-width="3" fill="none"/>
  <path d="M272 262 C258 250 240 252 230 262" stroke="#8d846f" stroke-width="3" fill="none"/>
  <!-- eye sockets -->
  <path d="M132 214 C140 186 178 184 186 206 C192 226 180 248 160 250 C140 252 126 236 132 214 Z" fill="#0b0705"/>
  <path d="M268 214 C260 186 222 184 214 206 C208 226 220 248 240 250 C260 252 274 236 268 214 Z" fill="#0b0705"/>
  <circle cx="160" cy="220" r="22" fill="url(#eye)"/><circle cx="240" cy="220" r="22" fill="url(#eye)"/>
  <circle cx="160" cy="220" r="5" fill="#fff6d0"/><circle cx="240" cy="220" r="5" fill="#fff6d0"/>
  <!-- angry brow ridge -->
  <path d="M126 196 L186 214 M274 196 L214 214" stroke="#6f6656" stroke-width="7" stroke-linecap="round"/>
  <!-- nose -->
  <path d="M200 252 C190 266 186 280 194 286 L200 280 L206 286 C214 280 210 266 200 252 Z" fill="#0b0705"/>
  <!-- gaping mouth -->
  <path d="M150 302 C160 296 240 296 250 302 C258 340 236 372 200 372 C164 372 142 340 150 302 Z" fill="#120403"/>
  <g fill="#ece4d0">
    <path d="M156 302 l10 0 l-4 16 z"/><path d="M170 300 l11 0 l-5 18 z"/><path d="M185 299 l12 0 l-6 20 z"/><path d="M203 299 l12 0 l-6 20 z"/><path d="M219 300 l11 0 l-5 18 z"/><path d="M234 302 l10 0 l-5 16 z"/>
    <path d="M166 352 l10 0 l-5 -14 z"/><path d="M182 358 l11 0 l-5 -16 z"/><path d="M200 360 l11 0 l-5 -16 z"/><path d="M216 356 l10 0 l-5 -14 z"/>
  </g>
  <!-- cracks -->
  <path d="M232 132 l-8 22 l10 12 l-6 18" stroke="#6f6656" stroke-width="2.5" fill="none"/>
  <!-- bicorne hat -->
  <path d="M40 168 C90 92 160 70 200 70 C240 70 310 92 360 168 C320 150 270 142 200 142 C130 142 80 150 40 168 Z" fill="#0a0a0c"/>
  <path d="M40 168 C80 150 130 142 200 142 C270 142 320 150 360 168" fill="none" stroke="#c8a13c" stroke-width="6"/>
  <path d="M58 150 C100 100 160 82 200 82 C240 82 300 100 342 150" fill="none" stroke="#c8a13c" stroke-width="3" opacity=".7"/>
  <!-- tricolor cockade -->
  <circle cx="200" cy="112" r="22" fill="#1d6b35"/><circle cx="200" cy="112" r="14" fill="#f4efe2"/><circle cx="200" cy="112" r="7" fill="#b3182a"/>
  <!-- plume -->
  <path d="M206 92 C230 40 280 30 300 44 C270 46 246 66 228 96 Z" fill="#e9e3d6" opacity=".9"/>
</svg>`;

  let busy = false;
  function play() {
    if (busy) return; busy = true;
    const ac = audio(); if (ac) { try { scream(ac); } catch (e) {} }
    const el = document.createElement("div");
    el.className = "scare";
    el.innerHTML = `<div class="scare-fig">${SVG}</div>`;
    document.body.append(el);
    setTimeout(() => el.classList.add("out"), 2100);
    setTimeout(() => { el.remove(); busy = false; }, 2700);
  }
  window.Scare = { play };
})();
