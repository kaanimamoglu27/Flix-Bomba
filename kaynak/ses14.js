// ---- Flix Bomba: five beats to the bar, because a fuse never waits for four. Surf guitar, cimbalom, a wound-up clock ----
const BOMBA_KIT = (() => {
  const ins = ({make, norm, modal, string, sin, exp, TAU, SR, rnd, lp, reson, osc, table, sawH, drop, burst, add}) => ({
    twang: [(f) => { const a = string(f, 1.1, .25, .994, .85, 3); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = Math.tanh(a[i] * 1.6) * (.62 + .38 * sin(TAU * 7.5 * t)); } return norm(a); }, [45, 53, 61, 69, 77]],
    cimb: [(f) => norm(make(1, (t) => { let s = 0; for (const [k, v, d] of [[1, 1, 4], [1.003, .8, 4.4], [2.01, .5, 7], [3.02, .35, 10], [5.1, .2, 18]]) s += v * sin(TAU * f * k * t) * exp(-t * d); return s * Math.min(1, t * 900); })), [57, 67, 77]],
    wind: [() => add(SR * .1, [modal(2650, .05, [[1, 1, 130], [1.5, .6, 150]], .9), 1], [modal(1750, .05, [[1, 1, 120], [2.3, .4, 150]], .9), .7, .035])],
    fuse: [() => { const r = reson(); let g = 0; return norm(make(.8, (t) => { if (rnd() > .97) g = 1; g *= .985; return (r(rnd(), 5200, 1) * .5 + rnd() * g * .7) * sin(Math.PI * t / .8); })); }],
    upr: [(f) => { const o = osc(table([1, .6, .35, .2, .1])), l = lp(.16); return norm(make(.5, (t) => (l(o(f * (1 + .02 * exp(-t * 50)))) + .1 * rnd() * exp(-t * 90)) * exp(-t * 6) * Math.min(1, t * 300))); }, [33, 41, 49]],
  });
  const clock = [{i: 'wind', v: .2, pan: .3, p: ['x.o.x.o.x.o.x.o.x.o.']}, {i: 'tock', v: .24, pan: -.3, p: ['x.......x...........', 'x.......x.......x...']}];
  return {ins, sig: [0, 1, 4, 7, 8], sigT: [0, 1, 2, 3, 5], home: 'menu', songs: {
    menu: {g: 2.1, bpm: 104, root: 57, scale: 'har', beat: 20, acc: 'x.....x.....x...x...', bars: 4, ch: [0, 0, 1, 4], t: [...clock, {i: 'upr', v: .4, c: 1, o: -24, p: ['0.....0.....4...6...']}, {i: 'twang', v: .22, rv: .5, p: ['0.....1.....2...1...', '0...................', '3.....2.....1...0...', '6...................']}, {i: 'cimb', v: .1, c: 1, rv: .5, pan: .35, o: 12, p: ['', '............4.2.0.2.']}]},
    game: {g: 1.4, bpm: 132, root: 57, scale: 'har', beat: 20, acc: 'x.....x.....x...x...', push: .24, bars: 8, ch: [0, 0, 5, 4, 0, 0, 1, 4], t: [...clock, {i: 'upr', v: .46, c: 1, o: -24, p: ['0.....0.....4...6...', '0.....0.....2...1...']}, {i: 'cimb', v: .17, c: 1, pan: -.3, l: .2, p: ['0.2.4.2.4.7.4.2.4.2.', '0.2.4.2.4.6.4.2.4.2.']}, {i: 'twang', v: .25, rv: .3, p: ['7.....6.7.8.7.......', '4...................', '5.....4.5.7.5.......', '4.......6...........', '7.....6.7.9.8.......', '7.......4...........', '5.4.3.2.1...........', '6.......8...........']}, {i: 'kick', v: .48, l: .25, p: ['x.....x.....x.......']}, {i: 'snap', v: .24, rv: .2, L: .65, p: ['............x...x...']}, {i: 'snare', v: .26, rv: .1, l: .6, p: ['....o...x...o...x.oo']}, {i: 'fuse', v: .12, pan: .2, l: .7, p: ['x.........x.........']}]},
  }};
})();
