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
AUD = """// FLIX SES: flix-ses.js (motor) + ses14.js (çalgılar ve besteler)
const AUD = {
  ses: FlixSes(Object.assign({ musicVol: 0.5, music: SV.music !== false, busy: () => G.state !== 'menu' && G.state !== 'matchEnd', fx: ['dum', 'tek', 'blast', 'crack', 'thud', 'oh', 'boing', 'swish', 'crash', 'clap', 'fuse'] }, BOMBA_KIT)), want: null,
  mus: { setIntensity(v) { AUD.ses.level(v >= 1 ? 1 : 0.5); } },
  init() { this.ses.wrapAds(window.FlixAds); this.ses.setMusic(!!SV.music); this.ses.unlock(); if (!this.began) { this.began = true; this.music(this.want || 'menu'); } },
  play(n) {
    if (!SV.sound) return; const s = this.ses, h = s.hit;
    switch (n) {
      case 'place': h('dum', 60, { v: 0.5, rate: 1.3 }); h('wind', 60, { v: 0.34, t: 0.06 }); h('fuse', 60, { v: 0.16, t: 0.12, rate: 1.3 }); break;
      case 'boom': h('blast', 60, { v: 0.75, j: 0.16 }); h('crack', 60, { v: 0.22, rate: 0.8, j: 0.2, t: 0.03 }); h('twang', s.deg(0, -1), { v: 0.2, t: 0.04, rv: 0.5, bend: 0.8 }); s.duck(0.35, 0.45); break;
      case 'pick': [0, 2, 4].forEach((d, i) => h('cimb', s.deg(d, 1), { v: 0.32, t: i * 0.055, rv: 0.3 })); break;
      case 'die': h('oh', 60, { v: 0.4, rate: 1.25, j: 0.1 }); h('fuse', 60, { v: 0.3, t: 0.12, rate: 0.8 }); h('twang', s.deg(2), { v: 0.3, t: 0.08, bend: 0.5 }); break;
      case 'ui': h('wind', 60, { v: 0.3 }); h('cimb', s.deg(1, 1), { v: 0.13 }); break;
      case 'kick': h('boing', 60, { v: 0.45, j: 0.15 }); h('tek', 60, { v: 0.4 }); break;
      case 'shield': h('cimb', s.deg(0, 1), { v: 0.32, rv: 0.6 }); h('cimb', s.deg(2, 1), { v: 0.3, t: 0.08, rv: 0.6 }); break;
      case 'dash': h('swish', 60, { v: 0.5, rate: 1.2 }); break;
      case 'freeze': [4, 3, 2, 1, 0].forEach((d, i) => h('cimb', s.deg(d, 2), { v: 0.22, t: i * 0.05, rv: 0.7 })); break;
      case 'zap': h('fuse', 60, { v: 0.45, rate: 2 }); h('twang', s.deg(4), { v: 0.36, bend: 0.4 }); break;
      case 'tick': h('wind', 60, { v: 0.6 }); h('tock', 60, { v: 0.35, t: 0.5 }); s.level(1); break;
      case 'go': s.sig('twang', { v: 0.34, o: 0, gap: 0.07 }); h('crash', 60, { v: 0.15, t: 0.35 }); break;
      case 'thud': h('thud', 60, { v: 0.6, j: 0.15 }); break;
      case 'win': s.duck(1.4, 0.2); s.sig('twang', { v: 0.36, o: 0 }); s.sig('cimb', { v: 0.32, o: 12 }); h('crash', 60, { v: 0.2, t: 0.55 }); h('clap', 60, { v: 0.4, t: 0.55, rv: 0.3 }); break;
      case 'lose': s.duck(1.2, 0.25); s.sig('twang', { v: 0.32, o: -12, gap: 0.16, flip: 1 }); break;
    }
  },
  music(kind) { this.want = kind; if (!kind) { this.ses.setMusic(false); return; } this.ses.setMusic(!!SV.music); this.ses.play(kind === 'menu' ? 'menu' : 'game'); this.ses.level(0.45); },
};
"""
LEAVE = """let leaving = false, lockUntil = 0;
async function leaveResult(go) { if (leaving) return; leaving = true; AUD.play('ui'); try { await maybeInter(); } finally { leaving = false; } go(); }
function lockResult(id) { lockUntil = performance.now() + 1000; const el = $(id); el.classList.add('lk'); setTimeout(() => el.classList.remove('lk'), 1000); }
for (const id of ['res', 'end']) $(id).addEventListener('click', (e) => { if (performance.now() < lockUntil || leaving) { e.stopPropagation(); e.preventDefault(); } }, true);
"""
def swap(s):
    i = s.index('const AUD = {'); j = s.index('\n};\n', i) + 4; return s[:i] + AUD + s[j:]
ed('game.js', [(swap, None), ("document.addEventListener('visibilitychange', () => { if (!AUD.ctx) return; if (document.hidden) { AUD.ctx.suspend(); if (G.state === 'play') setPause(true); } else AUD.ctx.resume(); });", "document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') setPause(true); }); // the engine stops the sound itself"),
  # ads: only after the player taps a button of the result screen; those buttons wait 1 s (a thumb still mashing BOMB must not press them), and a double tap counts once
  ("const adScreen = (n) =>", LEAVE + "const adScreen = (n) =>"),
  ("$('resGo').addEventListener('click', async () => { AUD.play('ui'); await maybeInter(); G.opt.level++; startRound(); buildHud(); updHud(); });", "$('resGo').addEventListener('click', () => leaveResult(() => { G.opt.level++; startRound(); buildHud(); updHud(); }));"),
  ("$('resHome').addEventListener('click', async () => { AUD.play('ui'); await maybeInter(); goHome(); });", "$('resHome').addEventListener('click', () => leaveResult(goHome));"),
  ("$('again').addEventListener('click', async () => { AUD.play('ui'); await maybeInter(); if", "$('again').addEventListener('click', () => leaveResult(() => { if"), ("toMenu(); mmStart(q ? 'quick' : 'arena'); } });", "toMenu(); mmStart(q ? 'quick' : 'arena'); } }));"),
  ("$('toHome').addEventListener('click', async () => { AUD.play('ui'); await maybeInter(); goHome(); });", "$('toHome').addEventListener('click', () => leaveResult(goHome));"),
  # the arena used to stop closing with 15 cells left: two careful players could stay there for ever (a bot test ran 40 minutes). Now it closes completely
  ("G.sd = { order: spiral().slice(0, COLS * ROWS - 15), idx: 0,", "G.sd = { order: spiral(), idx: 0,"),
  ("const c = S.order[S.idx++]; S.t += S.step;", "const c = S.order[S.idx++]; S.t += S.order.length - S.idx < 15 ? 1.5 : S.step;"),
  ("if (p.alive && Math.round(p.px) === cx && Math.round(p.py) === cy) killPlayer(p); } }", "if (p.alive && Math.round(p.px) === cx && Math.round(p.py) === cy) { p.vest = false; killPlayer(p); } } } // a vest does not help under a stone: it left the player alive inside the wall"),
  # out of the round against the computer: do not make the player watch for two more minutes
  ("      G.time -= dt; if (AUD.mus", "      G.time -= dt; if (mode === 'arena' && !me0.alive && G.time > 15) G.time = 15; if (AUD.mus"),
  # the winner stood behind the result card: aim lower so the champion is seen above it
  ("camLook.set(STAGE.x + ox, h > w ? 0.75 : 0.95, 0);", "camLook.set(STAGE.x + ox, h > w ? (G.state === 'matchEnd' ? -1.95 : 0.75) : 0.95, 0);"),
  ("$('resRetry').className = win ? 'ghost' : 'big'; sheet('res', true);", "$('resRetry').className = win ? 'ghost' : 'big'; sheet('res', true); lockResult('res');"),
  ("show('end'); AUD.music('menu');", "$('pause').hidden = true; show('end'); lockResult('end'); AUD.music('menu');"),
])
ed('shell.html', [("const { MusicEngine } = (() => {\n@@MUSIC@@\nreturn { MusicEngine };\n})();", "/* FLIX SES */\n@@MUSIC@@"), ("</style>", "#res.lk button,#end.lk button{opacity:.55}#res button,#end button{transition:opacity .2s}\n@media (max-width:360px){#pfGrid .av{--s:38px!important}#pfStats{grid-template-columns:1fr 1fr 1fr 1.45fr 1fr}#pfStats b{font-size:13px}.chip:not(.wide) img{width:24px;height:24px}.chip:not(.wide){padding-right:3px;gap:3px}.chip:not(.wide) span{font-size:10px}#pChip{max-width:none;flex:1 1 0;padding-right:6px;gap:5px}#pChip b{font-size:11.5px}#pChip .av{--s:34px!important}.hbar .sp,#tuyBtn u{display:none}#tuyBtn{padding-right:12px}}\n</style>")])
ed('build.py', [("strip(rd('music.js')).replace('{ TRACKS };','')", "rd('flix-ses.js')+rd('ses14.js')"), ("VER='1.3.1'", "VER='1.3.2' # FLIX SES")])
