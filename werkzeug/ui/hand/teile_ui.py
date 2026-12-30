# Bausteine für die Entwurfsbilder: Karten, Porträts, Rahmen ohne Fassungen, Leder
import re
D='/tmp/claude-0/s/861974473491/scratchpad/hs/'
s=open(D+'hand.py').read(); exec(s[:s.index('def lege')])
for a in (('speer','x_schloss','Speerträger',3,175,26),('bogen','x_bach','Bogenschütze',3,80,16),('assa','x_hexen','Assassine',3,110,22),('toten','w_ruhe','Totengräber',3,150,17),('wache','x_schloss','Schildwache',3,390,18)): karte(*a).save(D+f'ui/c-{a[0]}.png')
P=lambda n,b: karte(n,b,' ','','','').crop((50,66,590,606)).convert('RGB').resize((400,400),3).save(D+f'ui/p-{n}.jpg',quality=93)
for n,b in (('speer','x_schloss'),('bogen','x_bach'),('assa','x_hexen'),('toten','w_ruhe'),('wache','x_schloss'),('alch','mechthild'),('licht','s_reichweite'),('koloss','x_bach'),('wieder','w_ruhe'),('wolf','w_ruhe'),('hauptmann','x_schloss')): P(n,b)
r=np.asarray(R).copy(); h,w=r.shape[:2]; r[:, :w//2]=r[:, w//2:][:, ::-1]; r[h-150:]=r[:150][::-1]; Image.fromarray(r).save(D+'ui/rahmen.png')
im(D+'k-knopf.png').convert('RGBA').crop((1126,648,1606,888)).save(D+'ui/knopf.png'); im(D+'hand.png').convert('RGB').save(D+'ui/hand.jpg',quality=95)
f=Image.open(D+'../geist/seite/feld.jpg').convert('RGB'); print(f.size); f.save(D+'ui/feld.jpg',quality=95)
print([ (n,im(f'/home/user/slopgame/prototyp/assets/dinge/{n}.webp').size) for n in ('a_speer-2','a_hammer-3')])
