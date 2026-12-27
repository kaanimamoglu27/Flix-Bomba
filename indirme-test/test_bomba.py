#!/usr/bin/env python3
"""FLIX Bomba 1.4: real Chrome, real touches. Usage: python3 test_bomba.py <repo> <out> [tests]"""
import base64, json, pathlib, sys, threading, http.server, functools
from playwright.sync_api import sync_playwright
REPO, OUT = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
HERE = pathlib.Path(__file__).resolve().parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(REPO))); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/' % srv.server_port
res = []
def ok(c, t): res.append(bool(c)); print(('ok   ' if c else 'FAIL ') + t, flush=True)
DAY = "(()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()})()"
def save(**k):
    d = dict(char='flix', name='Kaptan', lang='tr', tip={'macera': 1, 'arena': 1, 'bulmaca': 1}, seenHow=True, xp=900, tuy=2400, own=['flix', 'kick', 'flick', 'wu', 'buzul'], st={str(i): 3 for i in range(1, 8)}, wOwn=[0, 1, 2, 3, 4], sk={'flix': 0}, played=0, bul=4, day={'last': 'BUGUN', 'n': 2}); d.update(k); return d
class G:
    def __init__(s, b, size=(390, 844), sv=None, native=None, lang='tr-TR', extra=''):
        s.ctx = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang, accept_downloads=True); s.errs = []
        if native is not None: s.ctx.add_init_script('window.__opt=%s;' % json.dumps(native) + (HERE / 'mock.js').read_text())
        if sv is not None: s.ctx.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('flix_bomba1',%s.replace('BUGUN',%s));}" % (json.dumps(json.dumps(sv)), DAY))
        if extra: s.ctx.add_init_script(extra)
        s.p = s.ctx.new_page(); s.p.set_default_timeout(60000); s.p.on('pageerror', lambda e: s.errs.append(str(e)))
        s.p.goto(BASE + ('app/www/index.html' if native is not None else 'index.html')); s.p.wait_for_function("window.__fb"); s.w(3500)
    def w(s, ms): s.p.wait_for_timeout(ms)
    def ev(s, j): return s.p.evaluate(j)
    def shot(s, n): s.p.screenshot(path=str(OUT / (n + '.png')))
    def tap(s, sel):  # a real touch at the middle of the button (some buttons pulse, so Playwright's own tap would wait for ever)
        l = s.p.locator(sel).first; l.wait_for(state='visible'); s.ev("(()=>{const e=document.querySelector(%s),r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)e.scrollIntoView({block:'center'})})()" % json.dumps(sel)); q = l.bounding_box()
        for _ in range(30):  # panels slide in: wait until the middle stands still
            s.w(200); o, q = q, l.bounding_box()
            if abs(o['x'] + o['width'] / 2 - q['x'] - q['width'] / 2) + abs(o['y'] + o['height'] / 2 - q['y'] - q['height'] / 2) < 2 and 0 < q['x'] + q['width'] / 2 < s.p.viewport_size['width'] and 0 < q['y'] + q['height'] / 2 < s.p.viewport_size['height']: break
        s.p.touchscreen.tap(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2)
    def at(s, sel): q = s.p.locator(sel).first.bounding_box(); return q['x'] + q['width'] / 2, q['y'] + q['height'] / 2
    def play(s, n=600): s.ev("()=>{__fb.sim(%d)}" % n)
    def close(s, t): ok(not s.errs, t + ': no page errors %s' % s.errs[:2]); s.ctx.close()
    # the game's own winning path: standing on the open door
    def macera(s, world=0, level=7, win=True, secs=6, left=None):
        s.ev("()=>{for(const i of ['daily','modes','levels'])document.getElementById(i).hidden=true;__fb.startGame('macera',{level:%d,world:%d});__fb.sim(110)}" % (level, world)); s.w(400)
        s.ev("()=>{const G=__fb.G;for(const m of G.mons){m.spd0=1;}; G.players[0].shieldT=99; __fb.sim(%d); %s}" % (secs * 60, 'G.time=%s;' % left if left else '')); s.w(300)
        s.ev("()=>{const G=__fb.G,m=G.players[0];" + ("m.alive&&(G.door={x:Math.round(m.px),y:Math.round(m.py),open:true,m:{rotation:{y:0}}});" if win else "m.alive=false;m.deadT=.01;") + "__fb.sim(100)}"); s.p.wait_for_selector('#res:not([hidden])')
    def arena(s, wins=3, loss=1, th=0):
        s.ev("()=>{document.getElementById('daily').hidden=true;__fb.startGame('arena',{th:%d});}" % th)
        for r in range(wins + loss):
            who = 1 if r < loss else 0
            s.ev("()=>{const G=__fb.G;__fb.sim(110);G.players[0].shieldT=0;G.players.forEach((p,i)=>{if(i!==%d){p.alive=false;p.deadT=.01}});__fb.sim(150);}" % who); s.w(300); s.ev("()=>{__fb.sim(75)}"); s.w(200)
        s.p.wait_for_selector('#end:not([hidden])')
FIT = """(sel)=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),bad=[];if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('outside '+[r.left,r.top,r.right,r.bottom].map(Math.round));if(e.scrollHeight>e.clientHeight+2)bad.push('scrolls '+e.scrollHeight+'/'+e.clientHeight);
 e.querySelectorAll('button').forEach(b=>{if(b.offsetParent&&b.scrollWidth>b.clientWidth+2)bad.push('cut: '+b.textContent);});return bad;}"""
CARD = "()=>new Promise(r=>{const o=FlixShare.send;FlixShare.send=async(c,k)=>{FlixShare.send=o;r([c.width,c.height,c.toDataURL('image/png'),k.text]);return 'cancelled'};document.querySelector('%s').click();})"
def card(g, sel, n):
    d = g.ev(CARD % sel); ok(d[0] == 1080 and d[1] == 1350, n + ': card 1080x1350, text: ' + d[3]); (OUT / ('kart-' + n + '.png')).write_bytes(base64.b64decode(d[2].split(',')[1]))
def first(b):
    for loc, want in [('tr-TR', 'tr'), ('de-DE', 'de'), ('pt-BR', 'en')]:
        g = G(b, lang=loc); ok(g.ev("()=>document.documentElement.lang") == want, 'first start %s opens in %s' % (loc, want)); g.shot('ilk-ana-' + loc[:2]); g.w(2500); g.shot('ilk-odul-' + loc[:2])
        if g.p.locator('#dayGo').is_visible(): g.tap('#dayGo'); g.w(400); g.tap('[data-close=daily]')
        g.w(300); g.tap('#play'); g.w(500); g.shot('ilk-mod-' + loc[:2]); g.tap('[data-m=macera]'); g.w(500); g.tap('#lvGrid button'); g.w(500); g.shot('ilk-hedef-' + loc[:2]); ok(g.ev("()=>document.querySelectorAll('#goalL li').length") == 4, 'first level explains the goal'); g.tap('#goalGo'); g.w(4500); g.shot('ilk-bolum-' + loc[:2]); g.close('first ' + loc)
def results(b):
    for size, tag, lang in [((320, 568), 'kucuk', 'tr'), ((390, 844), 'orta', 'en'), ((430, 932), 'buyuk', 'tr')]:
        g = G(b, size, save(lang=lang)); g.macera(0, 8, True, 8); g.w(1300); g.shot('sonuc-bolum-' + tag); bad = g.p.evaluate(FIT, '#res .in'); ok(not [x for x in bad if 'scroll' not in x], 'level result fits %s %s' % (size, bad)); ok(g.p.locator('#resKart').is_visible(), 'share button on a cleared level'); card(g, '#resKart', 'bolum-' + tag)
        k, a = g.p.locator('#resKart').bounding_box(), g.p.locator('#resAd').bounding_box(); ok(not a or a['y'] - k['y'] - k['height'] >= 30, 'share button keeps away from the ad button (%s px)' % (a and round(a['y'] - k['y'] - k['height'])))
        with g.p.expect_download() as d: g.tap('#resKart')
        ok(d.value.suggested_filename == 'flix-bomba.png', 'web: picture downloaded'); ok(g.p.locator('#res').is_visible(), 'result stays open')
        g.macera(1, 12, False, 5); g.w(1300); g.shot('sonuc-kayip-' + tag); card(g, '#resKart', 'kayip-' + tag)
        g.arena(3, 1, 4 if tag == 'buyuk' else 2); g.w(1500); g.shot('mac-sonu-' + tag); bad = g.p.evaluate(FIT, '#end .card'); ok(not bad, 'match end fits %s %s' % (size, bad)); ok(g.p.locator('#endKart').is_visible(), 'share button after a won match'); card(g, '#endKart', 'arena-' + tag); g.close('results ' + tag)
    for ch, w in (('buzul', 1), ('kick', 3)):
        g = G(b, (390, 844), save(char=ch, sk={ch: 5}, skOwn={ch: [0, 5]})); g.macera(w, 20, True, 10, 60); g.w(1200); card(g, '#resKart', 'karakter-' + ch); g.close(ch)
    g = G(b, (390, 844), save()); g.ev("()=>{for(const p of __fb.G.players);__fb.startGame('arena',{th:0})}")
    for r in range(3): g.ev("()=>{const G=__fb.G;__fb.sim(110);G.players.forEach((p,i)=>{if(i!==2){p.alive=false;p.deadT=.01}});__fb.sim(230);}"); g.w(300)
    g.p.wait_for_selector('#end:not([hidden])'); g.w(1200); g.shot('mac-sonu-kayip'); ok(not g.p.locator('#endKart').is_visible(), 'lost match: no champion card'); g.close('lost match')
def ads(b):
    # SV.played = 2: the next press on a result button is the one that brings an interstitial
    for sel, how in [('#resGo', 'level'), ('#resHome', 'level'), ('#again', 'arena'), ('#toHome', 'arena')]:
        g = G(b, (390, 844), save(played=2), native={'prices': {}}); (g.macera(0, 3, True, 4) if how == 'level' else g.arena(3, 0)); x, y = g.at(sel); g.ev("()=>{__still=true}"); g.w(300)
        lk = g.ev("(async()=>{const S=__fb.SV.played,id='%s'.slice(1),box=id.startsWith('res')?'res':'end',e=document.getElementById(id);__fb.relock(box);for(let i=0;i<5;i++){e.click();await new Promise(r=>setTimeout(r,120));}return [S,__fb.SV.played]})()" % sel) if g.ev("()=>!!__fb.relock") else [0, 0]; ok(lk[0] == lk[1], sel + ': presses during the first second are ignored'); g.w(700)
        ok(not g.ev("()=>document.querySelector('#flixAdGate')||__log.some(x=>x[0]==='ad')"), sel + ': mashing as the result appears does nothing'); g.w(5000); ok(not g.ev("()=>__log.some(x=>x[0]==='ad')"), sel + ': no interstitial by itself in 5 s')
        g.ev('()=>{const n=Date.now.bind(Date);Date.now=()=>n()+130000}'); g.p.touchscreen.tap(5, 5); g.w(1500); g.p.touchscreen.tap(5, 5); g.w(300)  # warm up the touch pipeline
        g.p.touchscreen.tap(x, y); g.p.touchscreen.tap(x, y); g.w(250); g.shot('reklam-perdesi-' + sel[1:]); g.w(2200); L = g.ev("()=>__log"); ok(sum(k == 'ad' for k, *_ in L) == 1, sel + ' double tap: one interstitial after the cover'); d = [e[2] for e in g.ev('()=>__ev') if e[0] == 'pointerdown'][-2:]; print(sel, 'tap gap', d[1] - d[0], 'ms, ad after', [x[2] - d[1] for x in L if x[0] == 'ad'], 'ms'); ok(d[1] - d[0] < 700, sel + ': the two taps were a fast double tap'); ok(g.ev("()=>__adTaps") == 0, sel + ' double tap: no tap landed on the ad'); g.ev("()=>{__still=false}"); g.w(4000)
        st = g.ev("()=>[__fb.G.state,__fb.MM.on,__fb.G.opt.level]"); ok({'#resGo': st[2] == 4 and st[0] in ('intro', 'play'), '#resHome': st[0] == 'menu', '#again': st[1] or st[0] != 'matchEnd', '#toHome': st[0] == 'menu'}[sel], sel + ' then goes on: %s' % st); g.close('ads ' + sel)
    g = G(b, (390, 844), save(played=2), native={'prices': {}}); g.macera(0, 3, True, 4); g.w(1300); x, y = g.at('#resGo'); g.ev("()=>{__still=true}"); g.w(400)
    g.ev("()=>{window.__mash=(x,y,ms)=>new Promise(r=>{const t0=performance.now(),i=setInterval(()=>{const e=document.elementFromPoint(x,y)||document.body;if(e.tagName!=='CANVAS'&&e.id!=='touch')for(const [C,k] of [[PointerEvent,'pointerdown'],[PointerEvent,'pointerup'],[MouseEvent,'click']])e.dispatchEvent(new C(k,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:7}));if(performance.now()-t0>ms){clearInterval(i);r()}},90)})}"); g.ev('()=>__mash(%d,%d,4500)' % (x, y))  # the page's own clock: the machine's touch pipeline has pauses of over a second
    g.w(300); print(g.ev('()=>[__log,__adTaps,performance.now()]')); ok(g.ev("()=>__adTaps") == 0 and not g.ev("()=>__log.some(x=>x[0]==='ad')"), 'tapping without a pause: the ad is skipped, nothing is clicked'); g.close('ads mash')
    g = G(b, (390, 844), save(played=0), native={'prices': {}}); g.macera(0, 3, True, 4); g.w(1200); g.tap('#resAd'); g.w(400); ok(g.ev("()=>__log.some(x=>x[0]==='ad'&&x[1]==='rewarded')"), 'rewarded ad only from its own button'); g.w(2500); t0 = g.ev("()=>__fb.SV.played=2"); x, y = g.at('#resGo'); g.p.touchscreen.tap(x, y); g.w(3500); ok(g.ev("()=>__log.filter(x=>x[0]==='ad').length") == 1, 'no interstitial right after a rewarded ad'); g.close('rewarded')
def native(b):
    PR = {'bomba_tuy_1000': ['₺34,99', 34990000], 'bomba_tuy_3500': ['₺99,99', 99990000], 'bomba_tuy_7000': ['₺179,99', 179990000], 'bomba_tuy_16000': ['₺349,99', 349990000], 'bomba_noads': ['₺99,99', 99990000]}
    for share, want in (('ok', None), ('cancel', None), ('fail', 'gönderilemedi')):
        g = G(b, (390, 844), save(), native={'prices': PR, 'share': share}); g.macera(0, 7, True, 5); g.w(1200); g.tap('#resKart'); g.p.wait_for_function('__sent.length'); g.w(500); s = g.ev("()=>[__file&&[__file.path,__file.directory,__file.data.slice(0,8)],__sent[0]]"); ok(s[0] and s[0][0] == 'flix-bomba.png' and s[0][2] == 'iVBORw0K' and s[1]['files'] == ['file:///cache/flix-bomba.png'] and 'indir/bomba/' in s[1]['text'], 'native share sheet (%s): %s' % (share, s[1]['text']))
        t = g.ev("()=>{const e=document.getElementById('toast');return e.classList.contains('show')?e.textContent:''}"); ok((want in t) if want else t == '', share + ' -> message %r' % t); ok(not g.ev("()=>__log.some(x=>x[0]==='ad')"), 'sharing opens no ad'); g.shot('paylas-' + share); g.close('share ' + share)
    for lang in ('tr', 'en'):
        for size, tag in (((320, 568), 'kucuk'), ((430, 932), 'buyuk')):
            g = G(b, size, save(lang=lang), native={'prices': PR}); g.tap('#tuyBtn'); g.w(700); g.shot('magaza-%s-%s' % (tag, lang)); t = g.ev("()=>document.getElementById('shopRows').innerText"); ok(g.ev("()=>document.querySelectorAll('#shopRows .prow').length") == 7 and t.count('En uygun') + t.count('Best value') == 1 and '₺349,99' in t and ('geri yükle' in t or 'Restore' in t), 'shop: 5 products with store prices, free ad, restore, one true best value'); bad = [x for x in g.p.evaluate(FIT, '#shop .in') if 'scroll' not in x]; ok(not bad, 'shop fits %s' % bad); g.close('shop')
        g = G(b, (320, 568), save(lang=lang), native={'prices': {}, 'platform': 'android'}); g.w(8000); g.tap('#tuyBtn'); g.w(600); g.shot('magaza-urun-yok-' + lang); t = g.ev("()=>document.getElementById('shopRows').innerText"); print(t); ok('açık değil' in t or 'not open' in t, 'no products: explained'); ok(g.ev("()=>[...document.querySelectorAll('#shopRows [data-s]')].map(e=>e.dataset.s).join()") == 'ad,rest', 'no products: nothing sellable'); g.close('no products')
    RV = "localStorage.setItem('flix_review_v1',JSON.stringify({rounds:9,days:3,day:'x',sessions:4,asks:[],ver:'',wait:0}));"
    for how in ('res', 'end', 'endloss'):
        g = G(b, (390, 844), save(), native={'prices': PR}, extra=RV); g.w(1000); ok(not g.ev("()=>__log.some(x=>x[0]==='review')"), 'no rating window on launch')
        if how == 'res': g.macera(0, 5, True, 4)
        elif how == 'end': g.arena(3, 0)
        else:
            g.ev("()=>__fb.startGame('arena',{th:0})")
            for r in range(3): g.ev("()=>{const G=__fb.G;__fb.sim(110);G.players.forEach((p,i)=>{if(i!==2){p.alive=false;p.deadT=.01}});__fb.sim(230);}"); g.w(200)
        g.w(3500); L = g.ev("()=>__log"); ok(sum(k == 'review' for k, *_ in L) == 1 and not any(k == 'ad' for k, *_ in L), 'rating window once on the %s screen, no ad' % how); g.shot('yorum-' + how); g.close('review ' + how)
    g = G(b, (390, 844), save(), native={'prices': PR}, extra=RV)
    g.ev("()=>{FlixShare.send=()=>{__log.push(['open',1,performance.now()]);return new Promise(r=>setTimeout(()=>{__log.push(['closed',1,performance.now()]);r('sent')},6000))};const t=setInterval(()=>{const e=document.getElementById('end');if(!e.hidden&&!e.classList.contains('lk')){clearInterval(t);document.getElementById('endKart').click()}},30)}")
    g.arena(3, 0); g.p.wait_for_function("__log.some(x=>x[0]==='closed')"); L = g.ev("()=>__log"); print(L); o = [x[2] for x in L if x[0] == 'open'][0]; c = [x[2] for x in L if x[0] == 'closed'][0]; ok(not any(x[0] == 'review' and o < x[2] < c for x in L), 'no rating window over the share sheet'); g.close('review+share')
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for t in (first, results, ads, native):
        if len(sys.argv) > 3 and t.__name__ not in sys.argv[3:]: continue
        try: t(b)
        except Exception as e: ok(False, t.__name__ + ' crashed: ' + str(e)[:600])
    b.close()
print('%d/%d passed' % (sum(res), len(res))); (OUT / 'ozet.txt').write_text('%d/%d passed' % (sum(res), len(res)))
