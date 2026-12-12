"""v1.3.2 özgün ses: eski music.js (başka bir projeden gelen yarış müziği) yerine flix-ses.js + ses14.js. game.js, shell.html ve build.py'yi bir kez yamalar."""
import pathlib, sys
D = pathlib.Path(__file__).resolve().parent
def ed(f, pairs):
    p = D / f; s = p.read_text(encoding='utf-8')
    if 'FLIX SES' in s: print(f, 'zaten yamalı'); return
    for a, b in pairs:
        if callable(a): s = a(s); continue
        if s.count(a) != 1: sys.exit('%s: %d kez: %s' % (f, s.count(a), a[:80]))
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8'); print(f, 'tamam')
AUD = """// FLIX SES: flix-ses.js (motor) + ses14.js (besteler)
const AUD = {
  ses: FlixSes({ songs: BOMBA_SONGS, home: 'menu', musicVol: 0.5, music: SV.music !== false, fx: ['dum', 'tek', 'blast', 'thud', 'kalimba', 'bell', 'wood', 'oh', 'steam', 'boing', 'swish', 'glass', 'acid', 'tick2', 'brass', 'crash', 'marimba'] }), want: null,
  mus: { setIntensity(v) { AUD.ses.level(v >= 1 ? 1 : 0.5); } },
  init() { this.ses.wrapAds(window.FlixAds); this.ses.setMusic(!!SV.music); this.ses.unlock(); if (!this.began) { this.began = true; this.music(this.want || 'menu'); } },
  play(n) {
    if (!SV.sound) return; const s = this.ses, h = s.hit;
    switch (n) {
      case 'place': h('dum', 60, { v: 0.5, rate: 1.3 }); h('tick2', 60, { v: 0.3, t: 0.07 }); h('tock', 60, { v: 0.24, t: 0.17 }); break;
      case 'boom': h('blast', 60, { v: 0.75, j: 0.16 }); h('crack', 60, { v: 0.22, rate: 0.8, j: 0.2, t: 0.03 }); s.duck(0.35, 0.45); break;
      case 'pick': [0, 2, 4].forEach((d, i) => h('kalimba', s.deg(d, 1), { v: 0.34, t: i * 0.055, rv: 0.3 })); break;
      case 'die': h('oh', 60, { v: 0.4, rate: 1.25, j: 0.1 }); h('steam', 60, { v: 0.3, t: 0.12 }); h('boing', 60, { v: 0.3, t: 0.1, bend: 0.5 }); break;
      case 'ui': h('wood', 60, { v: 0.26 }); h('marimba', s.deg(1, 1), { v: 0.12 }); break;
      case 'kick': h('boing', 60, { v: 0.45, j: 0.15 }); h('tek', 60, { v: 0.4 }); break;
      case 'shield': h('bell', s.deg(0, 1), { v: 0.3, rv: 0.6 }); h('bell', s.deg(2, 1), { v: 0.28, t: 0.08, rv: 0.6 }); break;
      case 'dash': h('swish', 60, { v: 0.5, rate: 1.2 }); break;
      case 'freeze': [4, 3, 2, 1, 0].forEach((d, i) => h('glass', s.deg(d, 1), { v: 0.24, t: i * 0.05, rv: 0.6 })); break;
      case 'zap': h('acid', s.deg(4, 1), { v: 0.4, bend: 0.4 }); h('tek', 60, { v: 0.3 }); break;
      case 'tick': h('tick2', 60, { v: 0.5 }); h('tock', 60, { v: 0.35, t: 0.5 }); s.level(1); break;
      case 'go': s.sig('brass', { v: 0.3, o: 0, gap: 0.07 }); h('crash', 60, { v: 0.15, t: 0.23 }); break;
      case 'thud': h('thud', 60, { v: 0.6, j: 0.15 }); break;
      case 'win': s.duck(1.4, 0.2); s.sig('brass', { v: 0.34, o: 0 }); s.sig('marimba', { v: 0.36, o: 12 }); h('crash', 60, { v: 0.2, t: 0.36 }); h('clap', 60, { v: 0.4, t: 0.36, rv: 0.3 }); break;
      case 'lose': s.duck(1.2, 0.25); s.sig('brass', { v: 0.28, o: 0, gap: 0.16, flip: 1 }); break;
    }
  },
  music(kind) { this.want = kind; if (!kind) { this.ses.setMusic(false); return; } this.ses.setMusic(!!SV.music); this.ses.play(kind === 'menu' ? 'menu' : 'game'); this.ses.level(0.45); },
};
"""
def swap(s):
    i = s.index('const AUD = {'); j = s.index('\n};\n', i) + 4; return s[:i] + AUD + s[j:]
ed('game.js', [(swap, None), ("document.addEventListener('visibilitychange', () => { if (!AUD.ctx) return; if (document.hidden) { AUD.ctx.suspend(); if (G.state === 'play') setPause(true); } else AUD.ctx.resume(); });", "document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') setPause(true); }); // the engine stops the sound itself")])
ed('shell.html', [("const { MusicEngine } = (() => {\n@@MUSIC@@\nreturn { MusicEngine };\n})();", "/* FLIX SES */\n@@MUSIC@@")])
ed('build.py', [("strip(rd('music.js')).replace('{ TRACKS };','')", "rd('flix-ses.js')+rd('ses14.js')"), ("VER='1.3.1'", "VER='1.3.2' # FLIX SES")])
