// ---- Flix Bomba: the clock is the drummer. Tick-tock wood, sneaking plucks; the brass and the rolls come in as the fuse gets short ----
const BOMBA_SONGS = (() => {
  const A = ['0.0.4...3.4.7...', '6...4.3.4.......', '0.0.4...3.4.9...', '8.7.6...4.......'], B = ['7.6.7...4.......', '5.4.5...2.......', '3.2.3.4.5.4.3.2.', '4...6...8.......'], R = ['', '', '', ''];
  const clock = [{i: 'tick2', v: 0.26, pan: 0.3, p: ['x.......x.......']}, {i: 'tock', v: 0.26, pan: -0.3, p: ['....x.......x...']}];
  const CHD = [0, 0, 3, 4, 0, 5, 3, 4, 5, 3, 1, 4, 0, 5, 3, 4];
  return {
    menu: {g: 1.9, bpm: 96, root: 57, scale: 'har', sw: 0.2, bars: 16, ch: CHD, t: [...clock, {i: 'nylon', v: 0.3, c: 1, o: -12, p: ['0...4...0...4...', '0...4...2...1...']}, {i: 'marimba', i2: 'flute', v: 0.22, rv: 0.35, p: [...R, ...A, ...B, ...A]}, {i: 'snap', v: 0.14, rv: 0.3, p: ['............x...']}]},
    game: {bpm: 116, root: 57, scale: 'har', push: 0.22, sw: 0.08, bars: 16, ch: CHD, t: [...clock, {i: 'bass', v: 0.4, c: 1, o: -24, p: ['0..0..4.0..0..2.', '0..0..4.7.4.2.1.']}, {i: 'nylon', v: 0.22, c: 1, pan: -0.3, p: ['0.2.4.2.0.2.4.2.', '0.2.4.7.4.2.0.2.']}, {i: 'marimba', i2: 'saz', v: 0.23, rv: 0.25, p: [...A, ...R, ...B, ...A]}, {i: 'kick', v: 0.48, l: 0.25, p: ['x.....x.x.......', 'x.....x.x..x....']}, {i: 'snap', v: 0.22, rv: 0.2, L: 0.6, p: ['....x.......x...']}, {i: 'snare', v: 0.24, rv: 0.15, l: 0.55, p: ['....x..-....x.-o']}, {i: 'hat', v: 0.11, pan: 0.2, l: 0.35, p: ['o.x.o.x.o.x.oxx.']}, {i: 'brass', v: 0.16, c: 1, k: [0, 2, 4], rv: 0.25, len: 1.4, l: 0.65, p: ['x..x............', '........x..x..x.']}, {i: 'snare', v: 0.14, l: 0.82, p: ['-o-o-o-oxoxoxoxo']}]},
  };
})();
