# hand.py <ziel> : Kartenhand über dem Schlachtfeld, Ausgabe 2732x1536
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance,ImageChops
D='/tmp/claude-0/s/861974473491/scratchpad/hs/'; K='/home/user/slopgame/prototyp/assets/karten/'; F=2; W,H=1366*F,768*F
fo=lambda n,g:ImageFont.truetype(D+f'grenze-latin-{n}-normal.ttf',int(g)); im=Image.open; q=lambda *a:tuple(int(round(v*F)) for v in a)
def schrift(o,t,x,y,g,an='mm',c=(232,221,198),n=700,s=1.):
    f=fo(n,g); L=Image.new('L',o.size,0); ImageDraw.Draw(L).text((x,y),t,font=f,fill=255,anchor=an)
    for dy,b,v in((g*.05,g*.04,1),(g*.05,g*.24,1.9)): o.paste((3,2,2),(0,0),ImageChops.offset(L,0,int(dy)).filter(ImageFilter.GaussianBlur(b)).point(lambda p:min(240,int(p*v*s))))
    o.paste(c,(0,0),L)
R=im(D+'k-karte.png').convert('RGBA').crop((1046,318,1686,1218)) # 640x900, Karte sitzt bei 20,20
def karte(n,bild,name,preis,leben,schaden,text=None,hell=1.):
    o=Image.new('RGBA',R.size,(0,0,0,0)); w,h=R.size
    p=im(K+bild+'.jpg').convert('RGB'); k=860/900; p=p.crop((60,0,740,760)).resize((610,682),3); p=ImageEnhance.Color(p).enhance(.72); p=ImageEnhance.Brightness(p).enhance(.80); art=Image.new('RGB',(w,h),(8,6,5)); art.paste(p,(15,40))
    a=im(D+f'f-{n}-0.png').convert('RGBA'); a=a.crop(a.getbbox()); z=590/a.width; z=min(z,610/a.height*1.12); a=a.resize((int(a.width*z),int(a.height*z)),3); fx,fy=(w-a.width)//2,632-int(a.height*.93)
    al=Image.new('L',(w,h),0); al.paste(a.split()[3],(fx,fy)); fig=Image.new('RGB',(w,h)); fig.paste(a.convert('RGB'),(fx,fy)); m=np.asarray(p.resize((1,1),3),float)[0,0]; m=m/max(1,m.mean())
    c=np.asarray(ImageEnhance.Color(fig).enhance(.90),float)/255; Y,X=np.mgrid[0:h,0:w]; c=c**1.18*(.62+.38*m)*np.clip(1.12-.75*np.clip((Y-330)/330,0,1),0,2)[...,None]*np.clip(1.08-.35*np.abs(X/w-.42),0,2)[...,None]
    art=ImageEnhance.Brightness(art).enhance(.95); dun=al.filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(v*.62)); art.paste((4,3,3),(0,0),dun); art.paste(Image.fromarray((np.clip(c,0,1)*255).astype('uint8')),(0,0),al)
    v=np.asarray(art,float); g=np.clip((Y-470)/170,0,1)[...,None]; g=g*g*(3-2*g); v=v*(1-g)+np.array([9,7,6])*g; v*=(1-.55*np.clip((np.hypot((X-w/2)/w*1.5,(Y-330)/h*1.25)-.42)/.5,0,1))[...,None]; art=Image.fromarray(np.clip(v*hell,0,255).astype('uint8'))
    fe=Image.new('L',(w,h),0); ImageDraw.Draw(fe).rounded_rectangle((50,52,w-50,h-52),16,fill=255); o.paste(art,(0,0),fe); o.alpha_composite(R)
    if text: 
        schrift(o,name,w/2,672,58); [schrift(o,t,w/2,728+i*38,33,n=700,c=(196,184,160),s=.6) for i,t in enumerate(text)]
    else: schrift(o,name,w/2,706,74 if len(name)<13 else 64)
    schrift(o,str(preis),68,73,60,c=(238,208,142)); schrift(o,str(schaden),74,826,50); schrift(o,str(leben),w-74,826,50)
    return o
def lege(o,c,cx,cy,b,dreh,schein=False,heb=1):
    c=c.resize((int(b*F*640/600),int(b*F*900/600)),3).rotate(dreh,3,True); x,y=int(cx*F-c.width/2),int(cy*F-c.height/2); al=c.split()[3]
    pad=80; S=Image.new('L',(c.width+2*pad,c.height+2*pad),0); S.paste(al,(pad,pad))
    o.paste((0,0,0),(x-pad+int(5*heb),y-pad+int(12*heb)),S.filter(ImageFilter.GaussianBlur(9*heb)).point(lambda v:int(v*.75)))
    if schein:
        for r,v in((22,.50),(6,.75)): o.paste((206,150,72),(x-pad,y-pad),S.filter(ImageFilter.GaussianBlur(r)).point(lambda p:min(255,int(p*v))))
    o.paste(c,(x,y),c)
feld=im(D+'../geist/seite/feld.jpg').convert('RGB').resize((int(W*1.32),int(584*F*1.32)),3); o=Image.new('RGB',(W,H),(12,8,7)); o.paste(feld,(-int(W*.24),-20*F))
v=np.asarray(o,float); Y,X=np.mgrid[0:H,0:W]; u=np.clip((Y/H-.66)/.34,0,1); u=u*u*(3-2*u); t=np.clip((.11-Y/H)/.11,0,1)*.75; v=v*((1-u*.90)*(1-t))[...,None]+np.array([7,5,5])*(u)[...,None]; o=Image.fromarray(np.clip(v,0,255).astype('uint8'))
# oben: nur Schrift
x=24*F; schrift(o,'Etappe 5/11',x,26*F,25*F,'lm')
gr=(168,156,134)
for a,b,cx in(('Burg','100',190),('Gold','57',292),('Trupps','5/8',384)): schrift(o,a,cx*F,27*F,17*F,'lm',gr); schrift(o,b,(cx+fo(700,17*F).getlength(a)/F+7)*F,26*F,22*F,'lm')
for a,cx,c in(('Karte',1020,gr),('Fusionen',1090,gr),('1×',1190,(238,208,142)),('2×',1226,gr),('4×',1262,gr),('Menü',1306,gr)): schrift(o,a,cx*F,27*F,18*F,'lm',c)
schrift(o,'Nächste Welle',24*F,72*F,20*F,'lm',(238,208,142))
for i,(n,t) in enumerate((('koloss','Wurzelkoloss'),('wieder','Wiedergänger'),('wolf','Wölfe'))): schrift(o,t,24*F,(98+i*24)*F,18*F,'lm')
schrift(o,'Blutmond, Nacht',24*F,(98+72+3)*F,16*F,'lm',(206,92,64))
# Hand
karten=[('speer','x_schloss','Speerträger',3,175,26),('bogen','x_bach','Bogenschütze',3,80,16),('toten','w_ruhe','Totengräber',3,150,17),('licht','s_reichweite','Laternenträger',3,115,5),('alch','mechthild','Alchemist',3,75,15)]
MX=683-20
for i,k in enumerate(karten):
    if i==2: continue
    d=i-2; lege(o,karte(*k,hell=.92),MX+d*150+(18 if d>0 else -18),634+abs(d)**1.7*8,166,-d*4.2)
lege(o,karte(*karten[2],text=('Erweckt Gegner, die in','seiner Nähe fallen.')),MX,552,232,0,True,2)
# Reserve links, Knopf rechts
schrift(o,'Reserve 2/7',28*F,662*F,18*F,'lm',gr)
for i in range(2):
    c=karte(*(('assa','x_hexen','',3,110,22) if i==0 else karten[0])).crop((50,120,590,660)).resize((62*F,62*F),3); x,y=(28+i*70)*F,684*F; o.paste(c.convert('RGB'),(x,y)); ImageDraw.Draw(o).rectangle((x,y,x+62*F,y+62*F),outline=(120,86,48),width=3)
B=im(D+'k-knopf.png').convert('RGBA').crop((1126,648,1606,888)); s=B.split()[3].filter(ImageFilter.GaussianBlur(14)); bx,by=int(1150*F-30),int(566*F); o.paste((0,0,0),(bx,by+14),s.point(lambda p:int(p*.8))); o.paste(B,(bx,by),B); schrift(o,'Welle beginnen',(bx+240),(by+118),27*F)
for a,b,y in(('Neu würfeln','1 Gold',704),('Einfrieren','',734)): schrift(o,a,1150*F+0,y*F,20*F,'lm'); b and schrift(o,b,1262*F,(y+.5)*F,18*F,'lm',(238,208,142))
o.save(sys.argv[1])
