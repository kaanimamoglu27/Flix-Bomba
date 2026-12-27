exec((HERE / "tur_gun.py").read_text(encoding="utf-8"))
KEY='flix_bomba1'; OLD=dict(char='flix',name='Kaptan',lang='tr',tip={'macera':1,'arena':1,'bulmaca':1},seenHow=True,xp=900,tuy=30,games=9,own=['flix'],st={str(i):3 for i in range(1,8)},wOwn=[0],sk={'flix':0}); IDS=['kutu','oyun','kazan']; FIRST=100; BACK=150; DAYS=[]; VAL="()=>__fb.SV.tuy"
def READY(g): g.ev("()=>{setInterval(()=>{document.getElementById('daily').hidden=true},100)}"); time.sleep(1.5)
def FIRSTDO(g): g.ev("()=>{__fb.startGame('macera',{level:1,world:0});__fb.sim(110);const G=__fb.G,m=G.players[0];let n=0;for(let y=0;y<G.grid.length&&n<8;y++)for(let x=0;x<G.grid[0].length&&n<8;x++)if(G.grid[y][x]===2){n++;FlixGun.step('kutu')}}")
def MENU(g): g.ev("()=>__fb.goHome()")
def KART(g):
    g.ev("()=>{__fb.startGame('macera',{level:7,world:1});__fb.sim(110)}"); time.sleep(.5); g.ev("()=>{const G=__fb.G;for(const m of G.mons){m.spd0=1;}G.players[0].shieldT=99;__fb.sim(360);const m=G.players[0];m.alive&&(G.door={x:Math.round(m.px),y:Math.round(m.py),open:true,m:{rotation:{y:0}}});__fb.sim(100)}"); g.p.wait_for_selector('#res:not([hidden])'); time.sleep(1.4); g.tap('#resKart')
def kasa(b,l,d): # a real bomb next to a real crate counts; a dead end in the skins leads to the shop
    g=P(b,l,d,KEY,{**OLD,'games':0,'seenHow':False,'st':{}},S0%shift('2027-04-01')); g.ready(); print('   once',G(g)); g.ev("()=>{FlixGun._().old=0;__fb.startGame('macera',{level:1,world:0});__fb.sim(110);const G=__fb.G,p=G.players[0];p.shieldT=99;for(let i=0;i<6;i++){p.shieldT=99;__fb.placeBomb(p);__fb.sim(240)}}"); print('   kutu',G(g)); assert (G(g)['st'].get('kutu') or 0)>0
    g.ev("()=>__fb.goHome()"); time.sleep(.6); 
    if g.ev("()=>!!document.querySelector('.fgb')"): g.box(); time.sleep(.6)
    g.tap('#skinBtn'); g.ev("()=>{const a=[...document.querySelectorAll('#skins .lock,#skins [data-s]')];a[a.length-1].click()}"); time.sleep(.5); g.ev("()=>{const a=[...document.querySelectorAll('#skins button.big')];a[a.length-1].click()}"); time.sleep(.6); g.scan('14-yetmeyince'); assert g.ev("()=>!document.getElementById('shop').hidden"); g.end()
STEPS=[yeni,donen,eski,donemler,kart,kasa]
