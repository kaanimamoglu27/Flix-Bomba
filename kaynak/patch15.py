"""v1.4: meydan okuma kartı (kart15.js), resmî değerlendirme penceresi, mağazada yalnız fiyatı gelen ürünler. game.js, shell.html ve build.py'yi bir kez yamalar."""
import pathlib, sys
D = pathlib.Path(__file__).resolve().parent
def ed(f, pairs):
    p = D / f; s = p.read_text(encoding='utf-8')
    if 'FLIX KART' in s: print(f, 'zaten yamalı'); return
    for a, b in pairs:
        if s.count(a) != 1: sys.exit('%s: %d kez: %s' % (f, s.count(a), a[:80]))
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8'); print(f, 'tamam')
ed('game.js', [
  ("const VERSION = '1.3.1';", "const VERSION = '1.4'; // FLIX KART"),
  # rating prompt (app only, flix-review.js): every finished level or match counts, won or lost; asked while its result is still showing
  ("let leaving = false, lockUntil = 0;", "// rating prompt (app only, flix-review.js): every finished level or match counts, won or lost; asked while its result is still showing\nfunction reviewAsk(id) { if (!window.FlixReview) return; window.FlixReview.roundFinished(); window.FlixReview.maybeAsk(() => !$(id).hidden && !kartBusy && !leaving); }\nlet leaving = false, lockUntil = 0;"),
  ("AUD.play(won ? 'win' : 'lose');\n}", "AUD.play(won ? 'win' : 'lose'); reviewAsk('end');\n}"),
  ("sheet('res', true); lockResult('res');", "kartSet('res', kartRes(stars)); sheet('res', true); $('res').querySelector('.in').scrollTop = 0; lockResult('res'); reviewAsk('res');"),
  ("  G.state = 'matchEnd'; clearRound(); const me", "  G.state = 'matchEnd'; kartSet('end', kartEnd()); clearRound(); setTheme(0); const me"),
  # (setTheme(0) in endMatch: the winner's stage stood in front of the last map's sky)
  # shop: a product without a store price is not listed (Google Play has none yet); best value only when the store prices say so
  ("(NATIVE ? '…' : p.price);", "(NATIVE ? '' : p.price);\nconst SHOP_T0 = Date.now(), SHOP_WAIT = 10000; let shopT = 0;\nconst perF = (p) => (NATIVE ? (window.FlixNative && window.FlixNative.micros && window.FlixNative.micros(p.id)) || 0 : +p.price.slice(1)) / p.n;\nfunction bestPack(L) { if (L.length < 2 || L.some((p) => !perF(p))) return null; const s = L.slice().sort((a, b) => perF(a) - perF(b)); return perF(s[0]) < perF(s[1]) ? s[0] : null; }"),
  ("  if (hasIap()) PACKS.forEach((p, i) => { h += ", "  const sale = hasIap() ? PACKS.filter(priceOf) : [], best = bestPack(sale); PACKS.forEach((p, i) => { if (!sale.includes(p)) return; h += "),
  ("T(' tüy', ' feathers') + '</b><small>' + [", "T(' tüy', ' feathers') + '</b><small>' + (p === best ? '<em>' + T('En uygun', 'Best value') + '</em> ' : '') + ["),
  ("  if (hasIap() && (!NATIVE || window.FlixAds)) h +=", "  if (hasIap() && (!NATIVE || window.FlixAds) && (SV.noads || priceOf(NOADS))) h +="),
  ("  if (NATIVE && hasIap() && window.FlixNative.restore) h +=", "  if (NATIVE && hasIap() && !sale.length && !priceOf(NOADS)) { const wait = SHOP_T0 + SHOP_WAIT - Date.now(); clearTimeout(shopT); if (wait > 0) shopT = setTimeout(() => { if (!$('shop').hidden) renderShop(); }, wait + 50);\n    h += '<p class=\"nos\">' + (wait > 0 ? T('Mağaza yükleniyor…', 'Loading the store…') : T('Satın alma şu an açık değil. Tüyü maçlardan, bölümlerden ve günlük ödülden kazanabilirsin.', 'Purchases are not open right now. You can earn feathers from matches, levels and the daily reward.')) + '</p>'; }\n  if (NATIVE && hasIap() && window.FlixNative.restore) h +="),
  ("window.__fb = { setTheme,", "window.__fb = { relock: lockResult, setTheme,"),
  ("// ---------- loop ----------", (D / 'kart15.js').read_text(encoding='utf-8') + "\n// ---------- loop ----------"),
])
ed('shell.html', [
  # far from the two ad buttons: right under the result text, above the reward line
  ('<p id="resS" style="text-align:center"></p>', '<p id="resS" style="text-align:center"></p><button id="resKart" class="krt" hidden></button>'),
  ('<div id="endRows"', '<button id="endKart" class="krt" hidden></button><div id="endRows"'),
  ('#res.lk button,#end.lk button{', '/* FLIX KART */.krt{align-self:center;background:#fff;border:2px solid var(--navy);border-radius:999px;padding:7px 16px;min-height:40px;font-family:var(--body);font-weight:800;font-size:14px;color:var(--navy)}.krt[hidden]{display:none}.krt:disabled{opacity:.5}\n@media (max-height:620px){#endTitle{font-size:23px}#end .card{gap:5px;padding:8px 10px}#end .krt{min-height:34px;padding:4px 14px;font-size:13px}.erow{padding-top:3px;padding-bottom:3px}#end .rw{padding:4px 10px;font-size:17px}}@media (max-width:400px){#again{font-size:21px;padding:9px 8px;white-space:nowrap}}\n.nos{text-align:center}.prow small em{font-style:normal;font-weight:800;color:#fff;background:var(--red);border-radius:7px;padding:1px 7px}\n#res.lk button,#end.lk button{'),
  ('/* FLIX SES */', '@@SHARE@@\n/* FLIX SES */'),
])
ed('build.py', [("VER='1.3.2' # FLIX SES", "VER='1.4' # FLIX SES, FLIX KART"), ("'@@MUSIC@@':rd(", "'@@SHARE@@':rd('../app/native/flix-share.js'),'@@MUSIC@@':rd("), ("for k in ['@@INTRO@@',", "for k in ['@@SHARE@@','@@INTRO@@',")])
