/* FLIX SES 2: the small sound engine of the Flix games. It holds no music: every game brings its own instruments (opt.ins),
   its own songs, metre and signature. Sounds are computed, never sampled; they are built in a Worker so the game never stops for them.
   const ses = FlixSes({ins: (H) => ({...}), sig: [0, 3, 7], songs: {menu: {...}}});  ses.unlock() on a tap;  ses.play('menu');  ses.hit('bell', ses.deg(4), {v: .3}); */
(function (root) {
  'use strict';
  // everything in LAB runs twice: here (small fallback builds) and inside the Worker, from its own source text
  function LAB() {
  const SR = 32000, TAU = Math.PI * 2, hz = (m) => 440 * Math.pow(2, (m - 69) / 12), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let rs = 12345; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647 * 2 - 1; };
  const make = (sec, fn) => { const n = Math.floor(sec * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(i / SR, i); const f = Math.min(n, 320); for (let i = 0; i < f; i++) a[n - 1 - i] *= i / f; return a; };
  const norm = (a, p) => { let m = 1e-6; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); const k = (p || 0.9) / m; for (let i = 0; i < a.length; i++) a[i] *= k; return a; };
  const exp = Math.exp, sin = Math.sin;
  const lp = (c) => { let y = 0; return (x) => (y += (x - y) * c); };                       // one-pole low-pass, c in 0..1
  const reson = () => { let a = 0, b = 0; return (x, f, q) => { const g = 2 * sin(Math.PI * Math.min(f, SR / 5) / SR); a += g * b; const h = x - a - b / q; b += g * h; return b / q; }; }; // band-pass (state variable)
  const table = (h) => { const t = new Float32Array(2049); for (let i = 0; i < 2049; i++) { let s = 0; for (let k = 0; k < h.length; k++) s += h[k] * sin(TAU * (k + 1) * i / 2048); t[i] = s; } return t; };
  const osc = (t) => { let p = 0; return (f) => { p += f / SR; p -= Math.floor(p); const x = p * 2048, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); }; };
  const sawH = (n) => Array.from({length: n}, (_, i) => 1 / (i + 1));
  // plucked string (Karplus-Strong), two strings per course like a baglama
  function string(f, sec, damp, dec, bright, cents) {
    const one = (ff) => { const N = SR / ff - damp, L = Math.ceil(N) + 2, b = new Float32Array(L), soft = lp(bright); for (let i = 0; i < L; i++) b[i] = soft(rnd()); let w = 0, last = 0; return () => { let r = w - N; if (r < 0) r += L; const i = r | 0, fr = r - i, x = b[i] * (1 - fr) + b[(i + 1) % L] * fr, y = (x * (1 - damp) + last * damp) * dec; last = x; b[w] = y; w = (w + 1) % L; return x; }; };
    const a = one(f), c = one(f * Math.pow(2, cents / 1200)); let d = 0; const q = [];
    return norm(make(sec, (t, i) => { q.push(c()); if (q.length > 150) q.shift(); d = a() + q[0] * 0.7; return d * Math.min(1, (sec - t) / 0.15); }));
  }
  const modal = (f, sec, parts, click) => norm(make(sec, (t) => { let s = 0; for (const [r, a, d] of parts) if (f * r < SR * 0.45) s += a * sin(TAU * f * r * t) * exp(-t * d); return s + (t < 0.006 ? rnd() * click * (1 - t / 0.006) : 0); }));
  // a voice: a buzzing throat through two moving formants (animals, people)
  function voice(sec, pitch, f1, f2, rough, breath) {
    const o = osc(table(sawH(26))), r1 = reson(), r2 = reson(); let jit = 0;
    return norm(make(sec, (t) => { const u = t / sec; jit += (rnd() - jit) * 0.02; const env = Math.min(1, u * 14) * Math.pow(1 - u, 0.6), x = o(pitch(u) * (1 + jit * rough)) * (rough > 0.5 ? 0.6 + 0.4 * Math.sign(sin(TAU * 55 * t)) : 1) + rnd() * breath; return (r1(x, f1(u), 5) * 1.4 + r2(x, f2(u), 7)) * env; }));
  }
  const mix = (a, b) => (u) => a + (b - a) * u, arc = (a, b, c) => (u) => u < 0.4 ? a + (b - a) * u / 0.4 : b + (c - b) * (u - 0.4) / 0.6;
  const burst = (sec, f, q, dec, sweep) => { const r = reson(); return norm(make(sec, (t) => r(rnd(), f * Math.pow(sweep || 1, t / sec), q) * exp(-t * dec) * Math.min(1, t * 900))); };
  const drop = (sec, f0, f1, k, dec, click) => { let p = 0; return norm(make(sec, (t) => { p += (f1 + (f0 - f1) * exp(-t * k)) / SR; return Math.tanh(1.6 * sin(TAU * p)) * exp(-t * dec) + (t < 0.004 ? rnd() * click : 0); })); };
  const add = (n, ...list) => { const a = new Float32Array(n); for (const [b, v, at] of list) { const o = Math.floor((at || 0) * SR); for (let i = 0; i < b.length && i + o < n; i++) a[i + o] += b[i] * v; } return norm(a); };

  // [builder(f), rendered at these midi notes]: the nearest one is re-pitched. No notes: an unpitched sound.
  const I = {
    saz: [(f) => string(f, 1.5, 0.28, 0.9965, 0.75, 5), [50, 62, 74]],
    nylon: [(f) => string(f, 1.6, 0.46, 0.996, 0.35, 2), [45, 57, 69]],
    koto: [(f) => string(f, 1.8, 0.16, 0.9975, 0.9, 1), [55, 67, 79]],
    banjo: [(f) => string(f, 0.7, 0.2, 0.986, 1, 3), [55, 67, 79]],
    marimba: [(f) => modal(f, 0.9, [[1, 1, 5], [3.93, 0.35, 14], [9.2, 0.12, 30]], 0.25), [48, 60, 72, 84]],
    kalimba: [(f) => modal(f, 1.3, [[1, 1, 3.4], [2.0, 0.1, 5], [5.42, 0.22, 11], [8.9, 0.08, 20]], 0.3), [60, 72, 84]],
    bell: [(f) => norm(make(1.8, (t) => sin(TAU * f * t + 2.2 * exp(-t * 5) * sin(TAU * f * 3.5 * t)) * exp(-t * 2.6) + 0.3 * sin(TAU * f * 2 * t) * exp(-t * 4))), [72, 84]],
    glass: [(f) => modal(f, 1.6, [[1, 1, 3], [2.76, 0.5, 5], [5.4, 0.3, 8], [8.9, 0.15, 12]], 0.1), [72, 84]],
    tine: [(f) => norm(make(1.5, (t) => (sin(TAU * f * t + 1.1 * exp(-t * 3) * sin(TAU * f * t)) + 0.25 * sin(TAU * f * 14 * t) * exp(-t * 18)) * exp(-t * 2.4) * Math.min(1, t * 400))), [48, 60, 72]],
    whistle: [(f) => { const r = reson(); let p = 0; return norm(make(0.75, (t) => { const u = t / 0.75; p += f * (1 - 0.05 * exp(-t * 45) + 0.009 * sin(TAU * 5.6 * t) * clamp(t * 5 - 0.6, 0, 1)) / SR; return (sin(TAU * p) + 0.12 * sin(TAU * 2 * p) + r(rnd(), f, 9) * 0.5) * Math.min(1, t * 40) * Math.pow(1 - u, 0.7); })); }, [72, 84]],
    flute: [(f) => { const r = reson(); let p = 0; return norm(make(0.9, (t) => { p += f * (1 + 0.006 * sin(TAU * 5 * t) * clamp(t * 4 - 0.5, 0, 1)) / SR; return (sin(TAU * p) + 0.32 * sin(TAU * 2 * p) + 0.12 * sin(TAU * 3 * p) + r(rnd(), f * 2, 4) * (0.35 + exp(-t * 30))) * Math.min(1, t * 25) * Math.pow(1 - t / 0.9, 0.5); })); }, [67, 79]],
    brass: [(f) => { const o = osc(table(sawH(16))), o2 = osc(table(sawH(16))), l = [0, 0]; return norm(make(0.7, (t) => { const c = clamp(0.04 + 0.5 * Math.min(1, t * 16) * exp(-t * 4.5), 0, 0.9), x = o(f) + o2(f * 1.005); l[0] += (x - l[0]) * c; l[1] += (l[0] - l[1]) * c; return Math.tanh(l[1]) * Math.min(1, t * 70) * exp(-t * 2.6); })); }, [55, 67]],
    bass: [(f) => { const o = osc(table(sawH(8))); let l = 0; return norm(make(0.9, (t) => { l += (o(f) - l) * (0.05 + 0.25 * exp(-t * 14)); return Math.tanh(1.5 * (l + 0.8 * sin(TAU * f * t))) * Math.min(1, t * 300) * exp(-t * 2.8); })); }, [33, 45]],
    acid: [(f) => { const o = osc(table(sawH(22))), r = reson(); return norm(make(0.35, (t) => Math.tanh(1.6 * r(o(f), 300 + 2600 * exp(-t * 16), 3.5) + 0.5 * sin(TAU * f * t)) * exp(-t * 7))); }, [36, 48]],
    pad: [(f) => { const T = table(sawH(9)), o = [osc(T), osc(T), osc(T)], a = lp(0.16), b = lp(0.16); return norm(make(3.6, (t) => b(a(o[0](f) + o[1](f * 1.006) + o[2](f * 0.9945))) * Math.min(1, t / 0.5) * Math.min(1, (3.6 - t) / 1.4)), 0.7); }, [48, 60]],
    choir: [(f) => { const T = table(sawH(14)), o = [osc(T), osc(T), osc(T)], r1 = reson(), r2 = reson(); return norm(make(3.6, (t) => { const v = 1 + 0.004 * sin(TAU * 4.7 * t), x = o[0](f * v) + o[1](f * 1.007) + o[2](f * 0.993 * v); return (r1(x, 640, 4) + 0.5 * r2(x, 1080, 6)) * Math.min(1, t / 0.6) * Math.min(1, (3.6 - t) / 1.4); }), 0.7); }, [55, 67]],
    didge: [(f) => { const o = osc(table(sawH(18))), r = reson(), r2 = reson(); return norm(make(1.9, (t) => { const x = o(f), w = 0.5 + 0.5 * sin(TAU * 2.6 * t); return (sin(TAU * f * t) * 0.7 + r(x, 350 + 700 * w, 5) + r2(x, 1500 + 500 * w, 8) * 0.5) * Math.min(1, t * 12) * Math.min(1, (1.9 - t) * 4); })); }, [36]],
    // drums and noises
    kick: [() => drop(0.32, 170, 46, 34, 11, 0.5)], boom: [() => drop(0.9, 110, 34, 16, 4.5, 0.3)], tom: [() => drop(0.4, 190, 92, 16, 9, 0.3)],
    dum: [() => add(SR * 0.4, [drop(0.4, 130, 72, 40, 9, 0.6), 1], [burst(0.05, 500, 2, 60), 0.25])],
    tek: [() => add(SR * 0.16, [modal(820, 0.14, [[1, 1, 42], [1.59, 0.7, 50], [2.3, 0.5, 60]], 1), 1], [burst(0.06, 3600, 2, 70), 0.6])],
    ka: [() => add(SR * 0.12, [modal(1150, 0.1, [[1, 1, 60], [1.7, 0.6, 70]], 1), 0.8], [burst(0.04, 5200, 2, 90), 0.5])],
    snare: [() => add(SR * 0.26, [drop(0.14, 260, 180, 40, 22, 0.3), 0.6], [burst(0.26, 3800, 0.8, 17), 0.8])],
    clap: [() => { const b = burst(0.2, 1500, 1.6, 26), c = burst(0.03, 1500, 1.4, 70); return add(SR * 0.25, [c, 0.7, 0], [c, 0.6, 0.011], [c, 0.7, 0.023], [b, 1, 0.034]); }],
    snap: [() => add(SR * 0.16, [burst(0.14, 2300, 6, 40), 1], [burst(0.02, 5500, 2, 120), 0.6])],
    hat: [() => { let l = 0; return norm(make(0.06, (t) => { const x = rnd(), y = x - l; l = x; return y * exp(-t * 75); })); }], ohat: [() => { let l = 0; return norm(make(0.32, (t) => { const x = rnd(), y = x - l; l = x; return y * exp(-t * 13); })); }],
    shaker: [() => { let l = 0; return norm(make(0.1, (t) => { const x = rnd(), y = x - l * 0.8; l = x; return y * sin(Math.PI * t / 0.1); })); }],
    wood: [() => modal(930, 0.12, [[1, 1, 45], [2.6, 0.4, 70]], 0.4)], wood2: [() => modal(690, 0.14, [[1, 1, 40], [2.6, 0.4, 65]], 0.4)],
    cow: [() => norm(make(0.3, (t) => Math.tanh(2 * (sin(TAU * 562 * t) + sin(TAU * 845 * t))) * exp(-t * 14)))],
    anvil: [() => modal(610, 0.9, [[1, 0.6, 7], [2.32, 1, 9], [4.1, 0.7, 12], [6.7, 0.5, 18]], 0.7)],
    crash: [() => { let l = 0; return norm(make(1.5, (t) => { const x = rnd(), y = x - l * 0.9; l = x; return y * exp(-t * 3.2); })); }],
    swish: [() => { const r = reson(); return norm(make(0.34, (t) => { const u = t / 0.34; return r(rnd(), 700 + 3000 * u, 1.6) * sin(Math.PI * Math.pow(u, 0.6)); })); }],
    air: [() => { const r = reson(); return norm(make(0.5, (t) => { const u = t / 0.5; return r(rnd(), 2600 - 1900 * u, 1.3) * sin(Math.PI * u); })); }],
    riser: [() => { const r = reson(); return norm(make(1.2, (t) => { const u = t / 1.2; return r(rnd(), 300 * Math.pow(14, u), 3) * u * u; })); }],
    boing: [() => { let p = 0; return norm(make(0.34, (t) => { p += (170 + 330 * (1 - exp(-t * 14)) + 60 * sin(TAU * 21 * t) * exp(-t * 7)) / SR; return (sin(TAU * p) + 0.3 * sin(TAU * 2 * p)) * exp(-t * 9) * Math.min(1, t * 500); })); }],
    thud: [() => add(SR * 0.24, [drop(0.22, 150, 62, 30, 16, 0.2), 1], [burst(0.1, 420, 1, 35), 0.5])],
    crack: [() => { const L = []; for (let i = 0; i < 9; i++) L.push([modal(900 + 2600 * Math.abs(rnd()), 0.3, [[1, 1, 18], [1.9, 0.6, 26], [3.1, 0.4, 34]], 0.6), 0.5 + 0.4 * rnd(), Math.abs(rnd()) * 0.13]); L.push([drop(0.25, 220, 60, 22, 13, 0.8), 1, 0]); L.push([burst(0.3, 2600, 0.8, 13), 0.7, 0]); return add(SR * 0.5, ...L); }],
    fire: [() => { const r = reson(); let g = 0; return norm(make(0.5, (t) => { if (Math.abs(rnd()) > 0.994) g = 1; g *= 0.985; return (r(rnd(), 900, 1) * 0.5 + rnd() * g) * Math.pow(1 - t / 0.5, 1.4); })); }],
    coin: [() => add(SR * 0.5, [modal(2093, 0.12, [[1, 1, 20], [2.7, 0.4, 30]], 0.3), 0.7], [modal(3136, 0.4, [[1, 1, 9], [2.7, 0.4, 16]], 0.2), 0.8, 0.05])],
    cash: [() => add(SR * 0.9, [burst(0.05, 2400, 2, 60), 0.6, 0], [burst(0.05, 1500, 2, 60), 0.6, 0.06], [modal(2637, 0.7, [[1, 1, 5], [2.01, 0.6, 7], [3.3, 0.4, 10]], 0.2), 1, 0.11], [modal(2637, 0.6, [[1, 1, 5], [2.01, 0.6, 7]], 0.2), 0.7, 0.2])],
    gavel: [() => add(SR * 0.5, [modal(410, 0.2, [[1, 1, 26], [2.4, 0.6, 40], [4.7, 0.3, 60]], 1), 1, 0], [drop(0.16, 210, 95, 40, 22, 0.4), 0.7, 0], [modal(410, 0.2, [[1, 1, 26], [2.4, 0.6, 40]], 1), 0.75, 0.17], [drop(0.16, 210, 95, 40, 22, 0.4), 0.5, 0.17])],
    blast: [() => { const l = lp(0.22); return add(SR * 1.6, [drop(1.2, 160, 28, 9, 3.2, 1), 1], [norm(make(1.6, (t) => l(rnd()) * exp(-t * 3.4))), 0.9], [burst(0.12, 3000, 0.7, 30), 0.6]); }],
    tock: [() => add(SR * 0.12, [modal(1480, 0.1, [[1, 1, 55], [2.2, 0.5, 80]], 0.8), 1])], tick2: [() => add(SR * 0.12, [modal(1980, 0.1, [[1, 1, 60], [2.2, 0.5, 90]], 0.8), 1])],
    steam: [() => { const r = reson(); return norm(make(0.7, (t) => r(rnd(), 4200, 0.8) * Math.min(1, t * 20) * Math.pow(1 - t / 0.7, 1.6))); }],
    crowd: [() => { const r = [reson(), reson(), reson()]; return norm(make(1.8, (t) => { const u = t / 1.8, n = rnd(); return (r[0](n, 620 + 160 * u, 2) + r[1](n, 1150 + 120 * sin(9 * t), 3) * 0.8 + r[2](n, 2600, 2) * 0.35) * Math.min(1, u * 7) * Math.pow(1 - u, 0.8) * (0.85 + 0.15 * sin(TAU * 7 * t)); })); }],
    // voices
    cat: [() => voice(0.5, arc(520, 820, 480), arc(500, 1000, 450), arc(1900, 1500, 1000), 0.06, 0.03)], dog: [() => { const b = voice(0.14, arc(260, 330, 170), mix(650, 420), mix(1400, 900), 0.4, 0.25); return add(SR * 0.4, [b, 1, 0], [b, 0.85, 0.19]); }],
    duck: [() => { const b = voice(0.16, arc(330, 300, 250), mix(950, 750), mix(1900, 1600), 0.8, 0.1); return add(SR * 0.42, [b, 1, 0], [b, 0.8, 0.2]); }], frog: [() => { const b = voice(0.12, mix(120, 210), mix(420, 800), mix(1200, 1700), 0.9, 0.05); return add(SR * 0.4, [b, 0.8, 0], [b, 1, 0.13]); }],
    roar: [() => voice(0.6, arc(110, 160, 80), arc(400, 750, 350), mix(1300, 800), 1, 0.5)], chick: [() => { const b = voice(0.09, mix(620, 480), mix(1200, 900), mix(2300, 1900), 0.2, 0.05); return add(SR * 0.45, [b, 0.8, 0], [b, 0.8, 0.12], [voice(0.2, arc(600, 820, 560), mix(1300, 1000), mix(2500, 2000), 0.2, 0.05), 1, 0.23]); }],
    squeak: [() => voice(0.2, arc(760, 1250, 900), mix(1100, 1500), mix(2500, 2900), 0.05, 0.05)], peng: [() => voice(0.34, arc(300, 420, 280), mix(800, 1000), mix(1700, 1500), 0.7, 0.15)],
    hey: [() => voice(0.3, arc(175, 240, 150), arc(520, 560, 380), arc(1700, 1950, 2200), 0.05, 0.05)], hey2: [() => voice(0.28, arc(270, 350, 240), arc(600, 650, 420), arc(1900, 2150, 2400), 0.04, 0.05)], yay: [() => voice(0.5, arc(330, 560, 430), arc(350, 850, 600), arc(2300, 1500, 2100), 0.04, 0.06)],
    oh: [() => voice(0.5, mix(250, 150), mix(520, 380), mix(950, 750), 0.04, 0.05)], beep: [() => norm(make(0.3, (t) => sin(TAU * 900 * t + 4 * sin(TAU * 23 * t) * exp(-t * 4)) * exp(-t * 6)))],
  };
  return {I, H: {SR, TAU, hz, clamp, rnd, make, norm, exp, sin, lp, reson, table, osc, sawH, string, modal, voice, mix, arc, burst, drop, add}};
  }
  const {I: BASE, H} = LAB(), {SR, hz, clamp, rnd, lp} = H;
  const SC = {maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], hic: [0, 1, 4, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], har: [0, 2, 3, 5, 7, 8, 11]};
  const CH = '0123456789abcdefghij';

  root.FlixSes = function (opt) {
    const I = Object.assign({}, BASE, opt.ins ? opt.ins(H) : {}), SIG = opt.sig || [0, 7, 12];
    const songs = opt.songs || {}; let C = null, out, musG, duckG, fxG, rev, revM, timer = 0, cur = null, curName = '', step = 0, next = 0, lev = 0.5, levT = 0.5, hush = false, musicOn = opt.music !== false, soundOn = opt.sound !== false, buf = {}, live = 0, last = {}, offline = false;
    const musVol = opt.musicVol || 0.5, fxVol = opt.fxVol || 0.8;
    function graph(c) {
      C = c; buf = {}; const lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(c.destination);
      out = c.createGain(); out.gain.value = 0.9; out.connect(lim); duckG = c.createGain(); duckG.connect(out); musG = c.createGain(); musG.gain.value = offline ? musVol : 0; musG.connect(duckG); fxG = c.createGain(); fxG.gain.value = fxVol; fxG.connect(out);
      const n = Math.floor(c.sampleRate * (opt.room || 1.2)), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k), l = lp(0.35); for (let i = 0; i < n; i++) d[i] = l(rnd()) * Math.pow(1 - i / n, 3.2); }
      rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.5; rev.connect(wet); wet.connect(out); revM = c.createGain(); revM.gain.value = offline ? musVol : 0; revM.connect(rev);
    }
    function ctx() { if (!C) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; try { graph(new A()); } catch (e) { C = null; } } return C; }
    // ---- the workshop: a Worker builds samples; where Workers are not allowed they are built one by one, only in calm moments
    let shop = null, shopBad = false, pump = 0; const asked = {}, raw = {};
    function openShop() {
      if (shop || shopBad || offline) return; try {
        const src = 'const L=(' + LAB + ')();const I=Object.assign({},L.I,(' + (opt.ins || (() => ({}))) + ')(L.H));onmessage=(e)=>{const [k,n,f]=e.data;try{const a=I[n][0](f);postMessage([k,a],[a.buffer])}catch(x){postMessage([k,null])}}';
        const u = URL.createObjectURL(new Blob([src], {type: 'text/javascript'})); shop = new Worker(u);
        shop.onmessage = (e) => { const [k, a] = e.data; if (a) raw[k] = a; };
        shop.onerror = () => { shop = null; shopBad = true; for (const k in asked) if (!raw[k]) { const q = asked[k]; delete asked[k]; todo.push(q); } slow(); };
      } catch (e) { shop = null; shopBad = true; }
    }
    const order = (n, m) => { const q = near(n, m), k = n + q; if (raw[k] || asked[k]) return; asked[k] = [n, q]; shop.postMessage([k, n, hz(q)]); };
    const todo = [], near = (name, m) => { const D = I[name]; let q = 0; if (D[1]) { q = D[1][0]; for (const x of D[1]) if (Math.abs(x - m) < Math.abs(q - m)) q = x; } return q; };
    const ready = (name, m) => !!raw[name + near(name, m)];
    const slow = () => { if (!pump) pump = setInterval(() => { if (!todo.length) { clearInterval(pump); pump = 0; } else warm(); }, 90); };
    function warm() { openShop(); if (shop) { while (todo.length) order(...todo.shift()); return; } if (opt.busy && opt.busy()) return; while (todo.length) { const [n, m] = todo.shift(); if (!ready(n, m)) { const q = near(n, m); raw[n + q] = I[n][0](hz(q)); return; } } }
    function wish(S) { for (const T of S.t) for (const i of [T.i, T.i2]) if (i) { if (!I[i][1]) todo.push([i, 60]); else for (const q of I[i][1]) todo.push([i, q]); } }
    function sample(name, m) { const D = I[name], note = near(name, m), k = name + note; if (!buf[k]) { const a = raw[k] || (raw[k] = D[0](hz(note))), b = C.createBuffer(1, a.length, SR); b.getChannelData(0).set(a); buf[k] = b; } return [buf[k], D[1] ? Math.pow(2, (m - note) / 12) : 1]; }
    // v volume, at time, pan -1..1, rv reverb send, len cut the note, rate extra speed, bend end speed factor
    function note(name, m, o, bus) { const vol = o.v === undefined ? 0.3 : o.v;
      if (!I[name] || (live > 70 && !offline) || (!offline && !ready(name, m || 60) && (bus === musG || shop || (opt.busy && opt.busy()) ? (bus === fxG && todo.push([name, m || 60]), true) : false))) return; const [b, r] = sample(name, m || 60), t = Math.max(C.currentTime, o.at || 0), s = C.createBufferSource(), g = C.createGain(); s.buffer = b; const rate = r * (o.rate || 1); s.playbackRate.setValueAtTime(rate, t); const d = b.duration / rate, e = o.len ? Math.min(o.len, d) : d;
      if (o.bend) s.playbackRate.exponentialRampToValueAtTime(rate * o.bend, t + e * 0.9);
      g.gain.setValueAtTime(vol, t); if (o.len && e < d) { g.gain.setValueAtTime(vol, t + e * 0.75); g.gain.linearRampToValueAtTime(0, t + e + 0.04); }
      let end = g; if (o.pan && C.createStereoPanner) { end = C.createStereoPanner(); end.pan.value = o.pan; g.connect(end); } s.connect(g); end.connect(bus); const nd = [s, g, end]; if (o.rv) { const w = C.createGain(); w.gain.value = o.rv; end.connect(w); w.connect(bus === musG ? revM : rev); nd.push(w); }
      live++; s.onended = () => { live--; nd.forEach((x) => { try { x.disconnect(); } catch (e2) {} }); }; s.start(t); if (o.len && e < d) s.stop(t + e + 0.06);
    }
    const bars = (S) => S.bars || Math.max(...S.t.map((t) => t.p.length));
    const chordAt = (S, st) => S.ch[Math.floor(st / (S.beat || 16)) % S.ch.length];
    function pitch(S, d) { const n = S.scale.length, o = Math.floor(d / n); return S.root + o * 12 + S.scale[d - o * n]; }
    function doStep(S, st, t, sd) {
      const bt = S.beat || 16, bar = Math.floor(st / bt), i = st % bt, ch = chordAt(S, st), pass = Math.floor(bar / bars(S)); t += i % 2 ? sd * (S.sw || 0) : 0;
      for (const T of S.t) {
        if (lev < (T.l || 0) || lev > (T.L === undefined ? 2 : T.L)) continue; const P = T.p[bar % T.p.length]; if (!P) continue; const c = P[i % P.length]; if (!c || c === '.' || c === ' ') continue;
        const fade = T.l ? clamp((lev - T.l) * 6 + 0.35, 0, 1) : 1, name = T.i2 && pass % 2 ? T.i2 : T.i, o = {at: t + (offline ? 0 : Math.random() * 0.004), v: T.v * fade * (S.g || 1), pan: T.pan, rv: T.rv, len: T.len ? T.len * sd : 0, bend: T.bend};
        if (c === 'x' || c === 'o' || c === '-') { o.v *= c === 'x' ? 1 : c === 'o' ? 0.55 : 0.28; note(name, 60, o, musG); continue; }
        const d = CH.indexOf(c); if (d < 0) continue; o.v *= S.acc ? (S.acc[i % S.acc.length] === 'x' ? 1 : 0.78) : i % 4 ? 0.86 : 1;
        if (T.k) for (const q of T.k) note(name, pitch(S, ch + q) + (T.o || 0), o, musG); else note(name, pitch(S, (T.c ? ch : 0) + d) + (T.o || 0), o, musG);
      }
    }
    const stepDur = (S) => 60 / (S.bpm * (1 + (S.push || 0) * lev)) / 4;
    function tick() {
      if (C && C.state === 'running') warm();
      if (!C || C.state !== 'running' || !cur || !musicOn || !soundOn || hush) return; lev += (levT - lev) * 0.12;
      if (next < C.currentTime - 0.3) next = C.currentTime + 0.08; while (next < C.currentTime + 0.22) { const sd = stepDur(cur); doStep(cur, step, next, sd); next += sd; step++; }
    }
    const fadeMusic = () => { if (musG && !offline) for (const g of [musG, revM]) g.gain.setTargetAtTime(cur && musicOn && soundOn && !hush ? musVol : 0, C.currentTime, 0.12); };
    const api = {
      unlock() { if (!soundOn || hush || !ctx()) return; if (C.state !== 'running') C.resume().catch(() => {}); if (!timer) timer = setInterval(tick, 60); fadeMusic(); },
      play(name) { if (curName === name) return; curName = name; cur = songs[name] || null; if (cur && typeof cur.scale === 'string') cur.scale = SC[cur.scale]; step = 0; if (cur) { wish(cur); if (opt.fx) for (const f of opt.fx) todo.push([f, 72], [f, 84]); } if (C) { next = C.currentTime + 0.12; fadeMusic(); } },
      stop() { curName = ''; cur = null; if (C) fadeMusic(); },
      level(x) { levT = clamp(x, 0, 1); },
      duck(sec, to) { if (!C) return; const g = duckG.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to === undefined ? 0.3 : to, t, 0.02); g.setTargetAtTime(1, t + (sec || 0.4), 0.18); },
      setMusic(on) { musicOn = !!on; if (C) fadeMusic(); }, setSound(on) { soundOn = !!on; if (C) { fadeMusic(); if (on) api.unlock(); } },
      hush(on) { hush = !!on; if (!C) return; fadeMusic(); if (on) C.suspend().catch(() => {}); else if (soundOn) C.resume().catch(() => {}); },
      // a scale note of what is playing now, on the current chord: effects stay in tune with the music
      deg(d, oct) { const S = cur || songs[opt.home] || Object.values(songs)[0]; if (typeof S.scale === 'string') S.scale = SC[S.scale]; const k = [0, 2, 4, 5], n = Math.floor(d / 4), r = d - n * 4; return pitch(S, (cur ? chordAt(S, Math.max(0, step - 3)) : 0) + k[r] + n * 7) + (oct || 0) * 12; },
      hit(name, m, o) { if (!soundOn || hush || !C || C.state !== 'running') return; o = o || {}; const now = C.currentTime, key = name + (m || 0) + (o.t || 0); if (last[key] !== undefined && now - last[key] < 0.03) return; last[key] = now; note(name, m, {...o, at: now + (o.t || 0), rate: (o.rate || 1) * (o.j ? 1 + (Math.random() - 0.5) * o.j : 1)}, fxG); },
      // this game's own signature; flip plays it backwards (a loss)
      sig(name, o) { o = o || {}; const S = cur || Object.values(songs)[0], r = S.root + (o.o === undefined ? 12 : o.o), g = o.gap || 0.11; const L = SIG.length - 1, Q = o.flip ? SIG.slice().reverse() : SIG; Q.forEach((s, i) => api.hit(name, r + s, {v: o.v || 0.4, t: (o.t || 0) + (opt.sigT ? opt.sigT[i] : i) * g, rv: 0.35, bend: o.flip && i === L ? 0.94 : 0})); },
      wrapAds(A) { if (!A || A.__ses) return; A.__ses = 1; for (const k of ['showInterstitial', 'showRewarded', 'interstitial', 'rewarded']) if (typeof A[k] === 'function') { const f = A[k]; A[k] = function () { let r; api.hush(true); try { r = f.apply(this, arguments); } catch (e) { api.hush(false); throw e; } if (r && r.then) r.then(() => api.hush(false), () => api.hush(false)); else api.hush(false); return r; }; } },
      stats: () => ({built: Object.keys(raw).length, todo: todo.length, shop: !!shop, live, state: C && C.state, song: curName, step, lev, hush, gain: musG && musG.gain.value}), ins: I,
      // render a song (or a script of effects) into an offline context: used for checking levels and for baking files
      render(c, name, nbars, level, script) { offline = true; graph(c); lev = levT = level; if (name) { cur = songs[name]; curName = name; if (typeof cur.scale === 'string') cur.scale = SC[cur.scale]; let t = 0.02; for (let s = 0; s < nbars * (cur.beat || 16); s++) { const sd = stepDur(cur); doStep(cur, s, t, sd); t += sd; } } if (script) { const st = C.state; const h = api.hit; api.hit = (n, m, o) => { o = o || {}; note(n, m, {...o, at: 0.01 + (o.t || 0)}, fxG); }; script(api); api.hit = h; } return c.startRendering(); },
      names: () => Object.keys(I), notes: (n) => I[n][1] || null,
    };
    // start building while the player is still looking at the menu: the home song first, then effects, then the rest
    if (root.document && !opt.lazy) setTimeout(() => { for (const n of [opt.home, 0, ...Object.keys(songs)]) { if (n === 0) { for (const f of opt.fx || []) todo.push([f, 72], [f, 84], [f, 60]); } else if (songs[n]) wish(songs[n]); } warm(); if (!shop) slow(); }, 200);
    if (root.document && !opt.noHide) document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) C.suspend().catch(() => {}); else if (soundOn && !hush) C.resume().catch(() => {}); });
    return api;
  };
})(typeof window !== 'undefined' ? window : globalThis);
