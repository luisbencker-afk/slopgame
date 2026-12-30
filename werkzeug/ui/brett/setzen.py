# setzen.py <brett.png> <faktor> <ziel> : Figuren, Schrift und Schlachtfeld dazu
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance,ImageChops
b,F,ziel=sys.argv[1],float(sys.argv[2]),sys.argv[3]; D='/tmp/claude-0/s/861974473491/scratchpad/hs/'; W,H=int(1366*F),int(768*F); q=lambda *a:tuple(int(round(v*F)) for v in a)
brett=Image.open(b).convert('RGBA'); feld=Image.open(D+'../geist/seite/feld.jpg').convert('RGB'); o=Image.new('RGB',(W,H),(24,14,10)); o.paste(feld.resize(q(1366,584),3),q(0,6)); o=o.convert('RGBA')
s=brett.split()[3]; sh=Image.new('RGBA',(W,H),(0,0,0,0)); sh.putalpha(ImageChops.offset(s,0,int(9*F)).filter(ImageFilter.GaussianBlur(9*F)).point(lambda v:int(v*.75))); o.alpha_composite(sh)
def oval(l,cx,cy,rx,ry,v=255): ImageDraw.Draw(l).ellipse(q(cx-rx,cy-ry,cx+rx,cy+ry),fill=v)
MX=[82,218,354,490,626]
for x in(MX[1],MX[3]): # grüner Schein: passt zu einer Fusion
    m=Image.new('L',(W,H),0); oval(m,x,657,60,72); g=Image.new('RGBA',(W,H),(96,240,80,0)); g.putalpha(m.filter(ImageFilter.GaussianBlur(7*F))); GR=g
o.alpha_composite(brett)
def grund(cx,cy,rx,ry,hell,dunkel):
    y,x=np.mgrid[0:H,0:W]; d=np.clip(np.hypot((x/F-cx)/rx,(y/F-cy+ry*.25)/ry),0,1)[...,None]; c=np.array(hell)*(1-d)+np.array(dunkel)*d; m=Image.new('L',(W,H),0); oval(m,cx,cy,rx,ry); i=Image.fromarray(np.dstack([c,np.full((H,W),255.)]).astype('uint8'),'RGBA')
    sch=Image.new('L',(W,H),0); oval(sch,cx,cy,rx-3,ry-3); sch=sch.filter(ImageFilter.GaussianBlur(4*F)); i=Image.composite(i,ImageEnhance.Brightness(i.convert('RGB')).enhance(.25).convert('RGBA'),sch); i.putalpha(m); o.alpha_composite(i)
def figur(n,cx,cy,rx,ry,breit,dy,raus=True,sperr=()):
    a=Image.open(D+f'f-{n}-0.png').convert('RGBA'); a=a.crop(a.getbbox()); k=breit*F/a.width; a=a.resize((int(a.width*k),int(a.height*k)),3); r=ImageEnhance.Color(a.convert('RGB')).enhance(1.35); r=ImageEnhance.Brightness(r).enhance(1.12); r.putalpha(a.split()[3]); l=Image.new('RGBA',(W,H),(0,0,0,0)); l.paste(r,(int(cx*F-a.width/2),int((cy+dy)*F)))
    m=Image.new('L',(W,H),0); oval(m,cx,cy,rx,ry); 
    if raus: ImageDraw.Draw(m).rectangle(q(cx-rx-34,0,cx+rx+34,cy-6),fill=255); ImageDraw.Draw(m).rectangle(q(cx-90,713,cx+90,768),fill=0)
    for sx,sy,sr in sperr: oval(m,sx,sy,sr,sr,0)
    al=ImageChops.multiply(l.split()[3],m.filter(ImageFilter.GaussianBlur(.5*F))); sd=Image.new('RGBA',(W,H),(0,0,0,0)); sd.putalpha(ImageChops.multiply(ImageChops.offset(al,int(3*F),int(5*F)).filter(ImageFilter.GaussianBlur(4*F)),m).point(lambda v:int(v*.8))); o.alpha_composite(sd); l.putalpha(al); o.alpha_composite(l)
f_=lambda n,g:ImageFont.truetype(D+n+'.ttf',int(g*F))
def text(t,cx,cy,g,n='grenze-latin-800-normal',oben=(255,246,214),unten=(255,206,104),rand=3.2,rc=(38,14,4),bogen=0,links=False):
    f=f_(n,g); L=Image.new('L',(W,H),0); R=Image.new('L',(W,H),0); an='lm' if links else 'mm'; ImageDraw.Draw(L).text(q(cx,cy),t,font=f,fill=255,anchor=an); ImageDraw.Draw(R).text(q(cx,cy),t,font=f,fill=255,anchor=an,stroke_width=max(1,int(rand*F)))
    if bogen:
        A,B=np.asarray(L).copy(),np.asarray(R).copy(); y0,y1=int((cy-g)*F),int((cy+g)*F)
        for i in range(max(0,int((cx-80)*F)),min(W,int((cx+80)*F))):
            v=int(round(((i/F-cx)/72)**2*bogen*F)); A[y0:y1,i]=np.roll(A[y0:y1,i],v); B[y0:y1,i]=np.roll(B[y0:y1,i],v)
        L,R=Image.fromarray(A),Image.fromarray(B)
    if rand: S=ImageChops.offset(R,0,int(1.8*F)).filter(ImageFilter.GaussianBlur(1.2*F)); o.paste((10,4,2),(0,0),S); o.paste(rc,(0,0),R)
    v=np.clip((np.arange(H)/F-(cy-g*.36))/(g*.72),0,1)[:,None,None]; o.paste(Image.fromarray(np.broadcast_to(np.array(oben)*(1-v)+np.array(unten)*v,(H,W,3)).astype('uint8').copy()),(0,0),L)
braun=dict(oben=(66,30,12),unten=(48,20,8),rand=0)
G=dict(braun=((226,150,70),(74,30,14)),gruen=((150,196,96),(20,54,28)),lila=((172,126,214),(44,20,70)),blau=((120,176,236),(18,36,92)),rot=((236,140,96),(92,20,14)))
for x,k,n,t,w,dy in zip(MX,('braun','gruen','lila','blau','rot'),('speer','bogen','toten','licht','alch'),('Speerträger','Bogenschütze','Totengräber','Laternenträger','Alchemist'),(134,134,132,126,130),(-78,-80,-78,-76,-76)):
    grund(x,657,50,62,*G[k]); figur(n,x,657,50,62,w,dy,True,((x-42,606,20.5),))
    if k in('gruen','blau'): # schmaler Lichtring statt Edelstein
        m=Image.new('L',(W,H),0); oval(m,x,657,59,71); oval(m,x,657,55.5,67.5,0); ImageDraw.Draw(m).rectangle(q(x-90,714,x+90,768),fill=0); oval(m,x-42,606,21,21,0)
        for r,v in((5,.95),(1,.8)): g=Image.new('RGBA',(W,H),(120,250,96,0)); g.putalpha(m.filter(ImageFilter.GaussianBlur(r*F)).point(lambda p:int(p*v))); o.alpha_composite(g)
    text(t,x,730,20 if len(t)<13 else 17.5,'grenze-latin-700-normal',bogen=6,**braun); text('3',x-42,606,27,oben=(255,255,255),unten=(255,240,205),rand=2.8)
grund(892,642,26,29,*G['rot']); figur('assa',892,642,26,29,72,-37,False)
w=Image.open('/home/user/slopgame/prototyp/assets/ui/wuerfel.webp').convert('RGBA'); w=w.resize((int(50*F),int(50*F*w.height/w.width)),3); o.alpha_composite(w,(int(790*F-w.width/2),int(643*F-w.height/2))); text('1',814,672,21,oben=(255,255,255),unten=(255,240,205),rand=2.8)
text('Welle',1257,657,36,'grenze-latin-800-normal',rand=3,rc=(48,4,2)); text('beginnen',1257,688,30,'grenze-latin-800-normal',rand=3,rc=(48,4,2))
hell=dict(oben=(250,236,204),unten=(238,214,166),rand=1.6)
text('Etappe 5/11',84,22,24,**hell); text('100',209,22,24,**hell); text('57',303,22,24,**hell); text('+16',333,23,17,oben=(196,236,150),unten=(160,214,116),rand=1.6); text('5/8',421,22,24,**hell)
for x,t in((1183,'1×'),(1230,'2×'),(1276,'4×')): text(t,x,22,20,**(dict(oben=(66,30,12),unten=(48,20,8),rand=0) if x==1183 else dict(oben=(214,190,148),unten=(190,162,118),rand=0)))
text('Nächste Welle',123,97,23,'grenze-latin-800-normal',**braun)
for j,(n,t,k) in enumerate((('koloss','Wurzelkoloss','gruen'),('wieder','Wiedergänger','blau'),('wolf','Wölfe','braun'))):
    y=123+j*36; grund(40,y,14,14,*G[k]); figur(n,40,y,14,14,38,-17,False); text(t,64,y,19,'grenze-latin-700-normal',links=True,**braun)
text('Blutmond, Nacht',123,223,16,'grenze-latin-700-normal',oben=(142,26,12),unten=(120,18,8),rand=0)
o.convert('RGB').save(ziel)
