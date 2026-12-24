SV = dict(char='flix', name='Kaptan', lang='tr', tip={'macera': 1, 'arena': 1, 'bulmaca': 1}, seenHow=True, xp=900, tuy=2400, own=['flix', 'kick', 'flick', 'wu', 'buzul'], st={str(i): 3 for i in range(1, 8)}, wOwn=[0, 1, 2, 3, 4], sk={'flix': 0}, played=0)
def ilk(b, l, d):
    g = P(b, l, d); g.scan('01-acilis'); time.sleep(2.5); g.scan('02-odul'); print('dil', l, g.ev("()=>[document.documentElement.lang,FlixI18n.lang,localStorage.flixLegalLang]")); g.ev("()=>document.getElementById('daily').hidden=true"); g.scan('03-ana'); g.tap('#play'); g.scan('04-modlar'); g.tap('[data-m=macera]'); g.scan('05-bolumler'); g.tap('#lvGrid button'); g.scan('06-hedef'); g.end()
def ekranlar(b, l, d):
    g = P(b, l, d, 'flix_bomba1', SV); g.ev("()=>document.getElementById('daily').hidden=true")
    for q, n in (('#setBtn', '10-ayar'), ('#howBtn', '11-nasil'), ('#tuyBtn', '12-magaza'), ('#skinBtn', '13-kostum'), ('#pChip', '14-profil'), ('#dayBtn', '15-gunluk')):
        g.tap(q, 1); g.scan(n)
        if n == '11-nasil':
            for i in range(3): g.tap('#howNext', .5); g.scan('11-nasil%d' % (i + 2))
        g.ev("()=>document.querySelectorAll('.sheet,#how,#prof,#skins,#shop,#daily,#settings').forEach(e=>e.hidden=true)")
    g.tap('#play'); g.tap('#modes [data-m=arena]'); g.scan('16-arena'); g.end()
def sonuc(b, l, d):
    g = P(b, l, d, 'flix_bomba1', SV)
    g.ev("()=>{for(const i of ['daily','modes','levels'])document.getElementById(i).hidden=true;__fb.startGame('macera',{level:7,world:0});__fb.sim(110)}"); time.sleep(.5); g.ev("()=>{const G=__fb.G;for(const m of G.mons){m.spd0=1;}G.players[0].shieldT=99;__fb.sim(360)}"); g.scan('20-oyun')
    g.ev("()=>{const G=__fb.G,m=G.players[0];m.alive&&(G.door={x:Math.round(m.px),y:Math.round(m.py),open:true,m:{rotation:{y:0}}});__fb.sim(100)}"); g.p.wait_for_selector('#res:not([hidden])'); time.sleep(1.4); g.scan('21-sonuc'); g.tap('#resKart'); g.card('bolum')
    g.ev("()=>{document.getElementById('res').hidden=true;__fb.startGame('arena',{th:0});}")
    for r in range(3): g.ev("()=>{const G=__fb.G;__fb.sim(110);G.players[0].shieldT=0;G.players.forEach((p,i)=>{if(i!==0){p.alive=false;p.deadT=.01}});__fb.sim(150);}"); time.sleep(.3); g.ev("()=>{__fb.sim(75)}"); time.sleep(.3)
    g.p.wait_for_selector('#end:not([hidden])'); time.sleep(1.6); g.scan('22-mac-sonu'); g.tap('#endKart'); g.card('arena'); g.end()
STEPS = [ilk, ekranlar, sonuc]
