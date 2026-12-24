// ===== v1.4: meydan okuma kartı =====
// Biten bölümün ya da maçın gerçek sonucu 1080x1350 resme çizilir (harita, süre, yıldız ya da raunt, oyuncunun karakteri) ve telefonun
// paylaşma penceresine gider (app/native/flix-share.js, window.FlixShare). Ödülü yoktur; sonuç ekranındaki reklam düğmelerinden ayrı durur.
let KART = null, kartBusy = false;
const tmTxt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');
// one frame of the real board, taken while it is still standing
function boardShot(w, h) {
  const c = new THREE.PerspectiveCamera(26, w / h, 0.5, 120), v = V3(), sh = sun.shadow.camera, X = COLS / 2 + 0.7, Z = ROWS / 2 + 0.7; let d = 12;
  const pts = []; for (const x of [-X, X]) for (const z of [-Z, Z]) pts.push([x, 0, z], [x, 1, z]);
  for (; d < 60; d += 0.5) { c.position.set(0, Math.sin(0.98) * d, Math.cos(0.98) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); if (pts.every((q) => { v.set(q[0], q[1], q[2]).project(c); return Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; })) break; }
  sun.target.position.set(0, 0, 0); sun.position.set(-6, 14, 7); sun.target.updateMatrixWorld();
  renderer.setPixelRatio(1); renderer.setSize(w * 2, h * 2, false); renderer.render(scene, c);
  const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, w, h); fitCamera(); renderer.render(scene, cam); return o;
}
function kartSet(id, k) { KART = null; const b = $(id + 'Kart'); b.hidden = !k; b.disabled = false; b.textContent = T('💥 Arkadaşına meydan oku', '💥 Challenge a friend'); if (!k) return; try { KART = Object.assign({ th: G.th, ch: SV.char, sk: SV.sk[SV.char] | 0, shot: boardShot(640, 640) }, k); } catch (e) { console.warn('kart', e); b.hidden = true; } }
async function drawKart(K) {
  const W = 1080, H = 1350, NAVY = '#022753', YEL = '#ffd41f', RED = '#e22511', hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const D = (px) => "400 " + px + "px 'Lilita One', 'Arial Black', sans-serif", B = (px) => '900 ' + px + 'px Nunito, system-ui, sans-serif';
  try { await Promise.all([document.fonts.load(D(60), 'BÖĞŞ'), document.fonts.load(B(30), 'öğş')]); } catch (e) {}
  const pic = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const [logo, hero] = await Promise.all([pic(document.querySelector('#home .top img').src), pic(portrait(K.ch, K.sk, 720))]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), TAU2 = Math.PI * 2; c.lineJoin = 'round';
  const fit = (t, px, max, f) => { c.font = f(px); while (c.measureText(t).width > max && px > 20) c.font = f(--px); return px; };
  const toon = (t, x, y, fill, lw) => { c.strokeStyle = NAVY; c.lineWidth = lw; c.strokeText(t, x, y + lw * 0.45); c.strokeText(t, x, y); c.fillStyle = fill; c.fillText(t, x, y); };
  const burst = (x, y, r1, r2, n, rot, fill) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU2, r = i % 2 ? r2 : r1 * (0.92 + 0.08 * Math.cos(i * 2.7)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = fill; c.fill(); };
  // comic page in the colours of the map: rays, halftone dots
  const sky = hex(K.th.sky); c.fillStyle = sky; c.fillRect(0, 0, W, H); c.save(); c.translate(560, 640); c.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 18; i++) { c.rotate(TAU2 / 18); c.beginPath(); c.moveTo(0, 0); c.lineTo(1300, -115); c.lineTo(1300, 115); c.fill(); } c.restore();
  c.fillStyle = 'rgba(2,39,83,.2)'; for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) { const r = 11 - y * 0.62; if (r > 0.6) { c.beginPath(); c.arc(x * 38 + (y % 2) * 19, y * 33 + 4, r, 0, TAU2); c.fill(); } }
  // title
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; if (logo) c.drawImage(logo, 54, 40, 150 * logo.width / logo.height, 150);
  c.save(); c.translate(236, 158); c.rotate(-0.035); c.font = D(136); toon('BOMBA', 0, 0, YEL, 22); c.restore();
  // the board, in a thick comic frame
  c.save(); c.translate(372, 610); c.rotate(-0.05); c.fillStyle = 'rgba(2,39,83,.35)'; c.beginPath(); c.roundRect(-312, -296, 652, 652, 44); c.fill(); c.fillStyle = NAVY; c.beginPath(); c.roundRect(-332, -322, 664, 664, 46); c.fill(); c.fillStyle = YEL; c.beginPath(); c.roundRect(-320, -310, 640, 640, 36); c.fill(); c.save(); c.beginPath(); c.roundRect(-306, -296, 612, 612, 26); c.clip(); c.drawImage(K.shot, -306, -296, 612, 612); c.restore();
  c.textAlign = 'center'; c.font = D(46); const rp = fit(K.where, 46, 560, D), rw = c.measureText(K.where).width + 56; c.fillStyle = NAVY; c.beginPath(); c.roundRect(-rw / 2 - 6, -360, rw + 12, 84, 24); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-rw / 2, -354, rw, 72, 20); c.fill(); c.fillStyle = NAVY; c.fillText(K.where, 0, -318 + rp * 0.34); c.restore();
  // blast with the result
  const bx = 822, by = 442; burst(bx, by + 10, 262, 176, 13, 0.1, NAVY); burst(bx, by, 244, 164, 13, 0.1, RED); burst(bx, by, 205, 140, 13, 0.3, '#ff8a1f'); burst(bx, by, 168, 118, 13, 0.12, '#fff3a0');
  c.textAlign = 'center'; c.fillStyle = NAVY; fit(K.label, 40, 210, D); c.fillText(K.label, bx, by - 46); fit(K.big, 124, 262, D); toon(K.big, bx, by + 58, RED, 16);
  if (K.stars) for (let i = 0; i < 3; i++) { const sx = 194 + i * 172, sy = 938 - (i === 1 ? 14 : 0), on = i < K.stars, st = (r) => { c.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j / 10 * TAU2, q = j % 2 ? r * 0.52 : r; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.closePath(); }; st(84); c.strokeStyle = NAVY; c.lineWidth = 22; c.stroke(); c.fillStyle = on ? YEL : '#dfe6f2'; c.fill(); }
  // the player's own character
  if (hero) { c.save(); c.shadowColor = 'rgba(2,39,83,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 14; c.drawImage(hero, 470, 480, 700, 700); c.restore(); }
  // dare
  c.fillStyle = NAVY; c.beginPath(); c.moveTo(0, 1106); c.lineTo(W, 1070); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.fillStyle = YEL; c.beginPath(); c.moveTo(0, 1096); c.lineTo(W, 1060); c.lineTo(W, 1072); c.lineTo(0, 1108); c.fill();
  c.textAlign = 'center'; c.fillStyle = YEL; fit(K.dare[0], 70, 980, D); c.fillText(K.dare[0], W / 2, 1176); c.fillStyle = '#fff'; fit(K.dare[1], 58, 980, D); c.fillText(K.dare[1], W / 2, 1244);
  c.fillStyle = '#bfe2ff'; fit(T('FLIX Bomba · Ücretsiz oyna · flixgamestudios.com', 'FLIX Bomba · Play free · flixgamestudios.com'), 33, 980, B); c.fillText(T('FLIX Bomba · Ücretsiz oyna · flixgamestudios.com', 'FLIX Bomba · Play free · flixgamestudios.com'), W / 2, 1308);
  return cv;
}
async function kartSend(e) { const b = e.currentTarget, K = KART; if (!K || kartBusy) return; kartBusy = true; AUD.play('ui'); b.disabled = true; let r = 'failed';
  try { if (window.FlixShare) r = await window.FlixShare.send(await drawKart(K), { game: 'bomba', title: 'FLIX Bomba', text: K.text }); } catch (er) { console.warn('kart', er); } kartBusy = false; b.disabled = false;
  if (r === 'failed') toast(T('Kart gönderilemedi, tekrar dene', 'Could not send the card, try again')); else if (r === 'saved') toast(T('Kart kaydedildi', 'Card saved')); }
$('resKart').addEventListener('click', kartSend); $('endKart').addEventListener('click', kartSend);
// what the card says, only from the finished round
function kartRes(stars) { const m = G.mode, L = G.opt.level, win = G.resWin; if (m === 'macera') { const t = tmTxt((G.timeMax || 180) - Math.max(0, G.time)), map = T(G.th.n[0], G.th.n[1]), where = map + ' ' + T('· Bölüm', '· Level') + ' ' + L;
    return win ? { where, stars, label: T('SÜREM', 'MY TIME'), big: t, dare: [T('Bu bölümü geçtim!', 'I cleared this level!'), T('Sen daha hızlı bitirir misin?', 'Can you finish it faster?')], text: 'FLIX Bomba, ' + where + '. ' + T('Sürem', 'My time') + ': ' + t + '. ' + T('Sen daha hızlı bitirir misin?', 'Can you finish it faster?') }
      : { where, label: T('YANDIM', 'BLOWN UP'), big: T('BOM!', 'BOOM!'), dare: [T('Bu bölümü geçemedim.', 'I could not clear this level.'), T('Sen geçebilir misin?', 'Can you clear it?')], text: 'FLIX Bomba, ' + where + '. ' + T('Bu bölümü geçemedim.', 'I could not clear this level.') + ' ' + T('Sen geçebilir misin?', 'Can you clear it?') }; }
  if (m === 'bulmaca' && win) return { where: T('Bulmaca', 'Puzzle') + ' ' + L + ' / ' + PUZ.length, label: T('BULMACA', 'PUZZLE') + ' ' + L, big: T('TAMAM', 'SOLVED'), dare: [T('Bombam sayılıydı, yetti!', 'Few bombs, and enough!'), T('Sen çözebilir misin?', 'Can you solve it?')], text: 'FLIX Bomba, ' + T('Bulmaca', 'Puzzle') + ' ' + L + '. ' + T('Bombam sayılıydı, yetti!', 'Few bombs, and enough!') + ' ' + T('Sen çözebilir misin?', 'Can you solve it?') };
  return null; }
function kartEnd() { const me = G.players[0], o = G.players.slice(1).reduce((a, p) => Math.max(a, p.wins), 0), s = me.wins + ' - ' + o, map = T(G.th.n[0], G.th.n[1]); if (me.wins < WINS) return null;
  return { where: T('Arena · ', 'Arena · ') + map, label: T('ŞAMPİYON', 'CHAMPION'), big: s, dare: [T('Arenada son ayakta kalan benim!', 'Last one standing in the arena!'), T('Sen kaç raunt alırsın?', 'How many rounds can you win?')], text: 'FLIX Bomba, ' + map + ' ' + s + '. ' + T('Arenada son ayakta kalan benim!', 'Last one standing in the arena!') + ' ' + T('Sen kaç raunt alırsın?', 'How many rounds can you win?') }; }
