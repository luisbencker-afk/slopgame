# Gemalte Kartenbilder: python3 karten.py <Zielordner> <Motiv> [<Motiv> …]. Jedes Motiv ist eine Funktion, die Schichten von hinten nach vorn malt.
import numpy as np,sys,zlib
from scipy.ndimage import gaussian_filter as G,map_coordinates,gaussian_filter1d
from PIL import Image,ImageDraw,ImageFilter
W,H,SS=800,1200,2; Y,X=np.mgrid[0:H,0:W].astype(np.float32); u=X/W; v=Y/H
F=lambda *c: np.array(c,np.float32)
def misch(b,c,m): return b*(1-m[...,None])+c*m[...,None]
def rausch(fx,fy,okt=6,s=0):
    r=np.random.default_rng(s); o=np.zeros((H,W),np.float32); a=1; t=0
    for k in range(okt):
        nx,ny=int(fx*2**k)+3,int(fy*2**k)+3
        if nx>W or ny>H: break
        g=r.random((ny,nx)).astype(np.float32); o+=a*map_coordinates(g,[v*(ny-3)+1,u*(nx-3)+1],order=3 if k<4 else 1,mode='nearest'); t+=a; a*=.5
    return o/t
def warp(n,s,st): return map_coordinates(n,[Y+(rausch(3,4,4,s)-.5)*st*2,X+(rausch(3,4,4,s+1)-.5)*st*2],order=1,mode='reflect')
def bez(a,b,c,d,n=30):
    t=np.linspace(0,1,n)[:,None]; a,b,c,d=map(np.array,(a,b,c,d)); return a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
class Bild:
    def __init__(z,name,lx,ly,staerke=1.,strahlen=1.):
        z.s=zlib.crc32(name.encode())%9999; z.r=np.random.default_rng(z.s); z.lx,z.ly=lx,ly; d=np.hypot(X-lx,(Y-ly)*.92)/W; z.d=d
        w=np.clip((warp(rausch(3,6,7,z.s),z.s+1,70)-.30)/.42,0,1); b=np.ones((H,W,3),np.float32)*F(.018,.020,.024); b=misch(b,F(.20,.13,.055),np.exp(-(d/.75)**1.7)); b+=np.exp(-(d/.34)**1.4)[...,None]*F(1.05,.66,.22)*.80*staerke+np.exp(-(d/.10)**2)[...,None]*F(1,.86,.55)*.5*staerke; b*=(.35+.95*w)[...,None]
        an=np.arctan2(Y-ly,X-lx); q=gaussian_filter1d(z.r.random(360),1.5,mode='wrap'); q=(q-q.min())/np.ptp(q); z.b=b+((np.interp((an+np.pi)/(2*np.pi)*360,np.arange(361),np.r_[q,q[0]])**2.4)*np.exp(-d/.55)*np.clip(d/.14,0,1))[...,None].astype(np.float32)*F(.42,.27,.09)*strahlen
        z.neu()
    def neu(z): z.im=Image.new('L',(W*SS,H*SS)); z.q=ImageDraw.Draw(z.im)
    def poly(z,p,f=255): z.q.polygon([(x*SS,y*SS) for x,y in p],fill=f)
    def sym(z,cx,p): z.poly([(cx+x,y) for x,y in p]+[(cx-x,y) for x,y in p[::-1]])
    def kreis(z,x,y,a,b=None,f=255): b=b or a; z.q.ellipse([(x-a)*SS,(y-b)*SS,(x+a)*SS,(y+b)*SS],fill=f)
    def zug(z,p,w0,w1):
        for i in range(len(p)-1): w=w0+(w1-w0)*i/(len(p)-1); (a,c),(e,g)=p[i],p[i+1]; z.q.line([a*SS,c*SS,e*SS,g*SS],fill=255,width=max(2,int(w*SS))); z.kreis(e,g,w/2)
    def schicht(z,fern=0.,rand=1.,rau=0.,weich=.8,unten=None): # die gezeichnete Form einsetzen: fern 0 (vorn, schwarz) bis 1 (im Dunst)
        m=np.asarray(z.im.resize((W,H),Image.LANCZOS),np.float32)/255
        if rau: m=map_coordinates(m,[Y+(rausch(40,60,3,z.s+7)-.5)*rau*2,X+(rausch(40,60,3,z.s+8)-.5)*rau*2],order=1,mode='nearest')
        m=G(m,weich); dx,dy=z.lx-X,z.ly-Y; l=np.hypot(dx,dy)+1; kl=lambda t: map_coordinates(m,[Y+dy/l*t,X+dx/l*t],order=1,mode='nearest')
        hell=np.exp(-z.d/.42); tx=rausch(30,40,4,z.s+3); farb=(F(.013,.012,.012)+F(.10,.065,.030)*fern*(.4+1.2*hell[...,None]))*(.5+1.0*tx[...,None])
        k=(np.clip(m-kl(4),0,1)*1.0+np.clip(m-G(kl(15),4),0,1)*.30)*(.25+hell*1.25)*rand; farb=farb+k[...,None]*F(1.0,.60,.22)*(.55+.9*tx[...,None]); mm=m*(1-.35*fern)
        if unten: mm=mm*np.clip((unten[1]-Y)/(unten[1]-unten[0]),0,1)
        z.b=misch(z.b,farb,mm); z.neu(); return m
    def nebel(z,y,h,st=.6,s=0): n=np.clip((warp(rausch(2,9,6,z.s+40+s),z.s+41+s,50)-.38)/.32,0,1)*np.exp(-((Y-y)/h)**2); z.b=misch(z.b,F(.42,.28,.13)*(.25+.9*np.exp(-z.d/.40))[...,None],np.clip(n*st,0,.9))
    def glanz(z,x,y,a,b,w=1.,hof=30,farb=(1.6,1.1,.5)): z.b+=np.exp(-((X-x)/a)**2-((Y-y)/b)**2)[...,None]*F(*farb)*w+np.exp(-np.hypot(X-x,Y-y)/hof)[...,None]*F(.55,.24,.06)*w
    def flamme(z,x,y,h,w,k=9): # züngelndes Feuer: weiche Zungen, innen weiß, außen glut
        for stufe,(g,c,br) in enumerate(((1.,F(.85,.25,.03),1.),(.78,F(1.0,.52,.10),.72),(.50,F(1.3,1.0,.55),.42))):
            z.neu(); r=np.random.default_rng(z.s+int(x))
            for i in range(k):
                t=(i/(k-1)-.5)*2; hh=h*g*(1-.62*abs(t)**1.3)*r.uniform(.72,1.08); bw=w*br*.42; bx=x+t*w*.62*br; sp=bx-t*w*.34+r.normal(0,w*.10); a=bez((bx-bw,y),(bx-bw*1.1,y-hh*.45),(sp-bw*.5,y-hh*.6),(sp,y-hh),20); e=bez((sp,y-hh),(sp+bw*.25,y-hh*.55),(bx+bw*1.2,y-hh*.45),(bx+bw,y),20); z.poly([tuple(p) for p in a]+[tuple(p) for p in e]); z.kreis(bx,y,bw,bw*.55)
            m=np.asarray(z.im.resize((W,H),Image.LANCZOS),np.float32)/255; m=G(map_coordinates(m,[Y+(rausch(14,20,3,z.s+60+stufe)-.5)*16,X+(rausch(14,20,3,z.s+70+stufe)-.5)*20],order=1,mode='nearest'),2.2-stufe*.4); z.b=z.b*(1-m[...,None]*.55)+m[...,None]*c*(.75+.5*rausch(10,14,4,z.s+80)[...,None])
        z.neu(); z.b+=np.exp(-np.hypot(X-x,(Y-y+h*.4))/(h*.75))[...,None]*F(.55,.25,.06)*.55
    def boden(z,y0,amp,fern,gras=0):
        x=np.linspace(0,1,W); h=sum(.5**k*np.interp(x*(3*2**k),np.arange(3*2**k+2),z.r.random(3*2**k+2)-.5) for k in range(7)); y=y0+amp*h; z.poly([(0,H)]+[(i,y[i]) for i in range(W)]+[(W,H)])
        for _ in range(gras): i=int(z.r.integers(0,W)); l=5+z.r.random()**3*30; n=(z.r.random()-.4)*.8; z.q.line([(a*SS,c*SS) for a,c in((i,y[i]+4),(i+n*l*.4,y[i]-l*.55),(i+n*l*1.2,y[i]-l))],fill=255,width=int(1+z.r.random()*2.4),joint='curve')
        z.schicht(fern); return y
    def stein(z,x,y,g): a=np.sort(z.r.random(9))*2*np.pi; z.poly([(x+np.cos(t)*g*z.r.uniform(.72,1.05),y+np.sin(t)*g*.72*z.r.uniform(.72,1.05)) for t in a])
    def baum(z,x,y,h):
        z.poly([(x-h*.018,y),(x+h*.018,y),(x+h*.004,y-h),(x-h*.004,y-h)])
        for i in range(26): t=i/26; yy=y-h*(.16+.84*t); l=h*.20*(1-t)**.85*z.r.uniform(.7,1.15)+3; 
        for i in range(30):
            t=i/30; yy=y-h*(.14+.86*t); l=h*.19*(1-t)**.8+3
            for s_ in(1,-1): q=l*z.r.uniform(.65,1.15); z.poly([(x,yy-h*.022),(x+s_*q,yy+h*.032*z.r.uniform(.6,1.4)),(x+s_*q*.5,yy+h*.020),(x,yy+h*.012)])
    def fertig(z,pfad,palette,funken=90):
        b=np.clip(z.b,0,None); lin=b/(1+b*.42); o=(np.asarray(Image.fromarray((np.clip(lin,0,1)**(1/2.2)*255).astype(np.uint8)).filter(ImageFilter.ModeFilter(7)),np.float32)/255)**2.2; b=lin*.50+G(o,(.7,.7,0))*.50; r=z.r
        for _ in range(funken):
            ex,ey=r.random()*W,H*(.72-.70*r.random()); s_=.5+r.random()**4*3; x0,x1,y0,y1=int(max(ex-50,0)),int(min(ex+50,W)),int(max(ey-50,0)),int(min(ey+50,H)); g=np.hypot(X[y0:y1,x0:x1]-ex,Y[y0:y1,x0:x1]-ey); b[y0:y1,x0:x1]+=(np.exp(-(g/s_)**2)*1.1+np.exp(-g/(s_*3.4))*.13)[...,None]*F(1,.52,.14)*(.3+.7*r.random())
        bl=np.clip(b-.42,0,None); b=b+G(bl,(16,16,0))*.55+G(bl,(50,50,0))*.45; b*=(1-.60*np.clip(np.hypot((u-.5)*1.25,(v-.40)*1.05)/.72,0,1)**2.4)[...,None]
        lum=b.mean(2,keepdims=True); b=lum+(b-lum)*1.22; b=np.clip(b,0,None)@np.array(dict(bronze=[[1.05,-.01,-.01],[0,.86,.02],[0,0,.9]],silber=[[.42,.50,.62],[.30,.40,.46],[.15,.2,.5]],gold=[[1.06,.03,-.01],[0,.98,.02],[0,0,1]],geist=[[.20,.60,.56],[.22,.52,.46],[.1,.2,.8]],fluch=[[1.02,.07,.035],[.02,.16,.05],[0,0,.55]])[palette],np.float32); b=np.clip(b*1.55-.020,0,None); b=b*b/(b+.13); b=b/(1+b*.38)*1.22
        b*=(1-.86*np.clip((v-.56)/.30,0,1)**1.2)[...,None]; o=np.clip(b,0,1)**(1/2.2); o=o+(o-G(o,(1.4,1.4,0)))*.45+np.random.default_rng(1).normal(0,.009,(H,W,1)); Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(pfad,quality=84,optimize=True,progressive=True)

def b_burg(): # Bruchsteine: geborstener Turm, im Licht schweben die Steine an ihren Platz
    z=Bild('burg',430,330); r=z.r
    z.baum(90,640,250); z.baum(170,650,190); z.baum(700,640,270); z.baum(640,655,170); z.schicht(.75); z.nebel(600,60,.7)
    kante=[(210,250),(232,250),(232,226),(262,226),(262,250),(290,250),(290,232),(318,244),(330,290),(306,326),(330,366),(356,378),(346,430),(388,462),(380,510),(420,540),(470,548),(498,520),(520,470),(548,452),(552,400),(574,392),(580,350),(604,350),(604,328),(628,328),(628,350),(650,350)]
    z.poly([(196,760)]+kante+[(668,760)]); m=z.schicht(.10,1.15,rau=3)
    for zeile in range(24):
        yy=262+zeile*21
        for k in range(15): x0=196+k*34+(zeile%2)*17; z.q.line([x0*SS,yy*SS,x0*SS,(yy+21)*SS],fill=255,width=3)
        z.q.line([190*SS,yy*SS,680*SS,yy*SS],fill=255,width=3)
    f=np.asarray(z.im.resize((W,H),Image.LANCZOS),np.float32)/255; z.neu(); z.b=z.b*(1-(f*m*.55)[...,None]); z.b+=(np.roll(f,2,0)*m*np.exp(-z.d/.30)*.16)[...,None]*F(1,.6,.24)
    for x,y in((258,330),(256,470),(606,470)): z.poly([(x-7,y+30),(x+7,y+30),(x+7,y),(x,y-10),(x-7,y)]); 
    z.schicht(.55,.2)
    for k in range(20):
        t=(k+r.random())/20; x=436+r.uniform(-1,1)*(34+96*t**.7); y=505-t*330; z.stein(x,y,(30-15*t)*r.uniform(.55,1.15))
    z.schicht(.05,1.6,rau=1.5); z.nebel(590,46,.55,3)
    for k in range(70): x=150+r.random()*520; z.stein(x,668-52*np.exp(-((x-430)/150)**2)+r.random()*60,9+r.random()*26)
    z.boden(700,40,0,240); z.schicht(0); return z,'bronze'
def b_wurf(): # Gerüchte am Feuer: drei Vermummte, dahinter der Wald
    z=Bild('feuer',400,470,.62,.45); r=z.r
    for x,h in((40,560),(130,470),(215,400),(600,420),(690,520),(772,600)): z.baum(x,650,h)
    z.schicht(.62,.7); z.nebel(560,80,.75)
    for x,h in((-10,760),(96,640),(716,690),(812,800)): z.baum(x,690,h)
    z.schicht(.22,.9); z.nebel(610,50,.5,5)
    def hocker(x,s_,g):
        P=lambda p:[(x+s_*a*g,690+(b-690)*g) for a,b in p]
        z.poly(P([(-96,694),(-104,640),(-96,570),(-78,512),(-52,470),(-30,446),(-40,424),(-44,396),(-34,366),(-52,330),(-14,344),(20,360),(40,384),(50,412),(46,428),(34,424),(36,446),(26,462),(40,486),(48,530),(62,560),(104,572),(118,590),(112,640),(122,694)]))
        z.zug([tuple(p) for p in P([(14,494),(48,540),(98,520),(122,506)])],24*g,12*g)
        z.zug([tuple(p) for p in P([(118,694),(124,506),(132,330)])],8*g,6*g); z.zug([tuple(p) for p in bez(P([(132,334)])[0],P([(134,292)])[0],P([(104,284)])[0],P([(102,314)])[0],14)],8*g,4*g)
        for k in range(7): a=-96+k*30; z.poly(P([(a,690),(a+26,690),(a+10+k%3*5,712)]))
    hocker(168,1,1.10); hocker(632,-1,1.02); z.schicht(0,1.7,rau=2)
    x=400; z.poly([(x-92,640),(x-84,560),(x-66,500),(x-38,470),(x-34,436),(x-30,404),(x-6,356),(x+8,362),(x+28,402),(x+34,436),(x+38,470),(x+66,500),(x+84,560),(x+92,640)]); z.schicht(.30,.5,rau=2)
    for s_ in(1,-1): z.glanz(400+s_*10,424,4.5,2.6,.55,12)
    for x,y in((168+36*1.10,690-286*1.10),(632-36*1.02,690-286*1.02)): z.glanz(x,y,4.5,2.6,.6,12)
    z.boden(676,24,.06,160)
    for a,b,w in((330,668,20),(352,684,24),(450,686,22),(474,664,20)): z.zug([(a,b),(400+(400-a)*.35,640)],w,w*.7)
    z.schicht(0,1.5); z.flamme(400,656,215,64)
    for k in range(11): z.stein(292+k*21.6,694+8*np.sin(k),15)
    z.schicht(0,1.4); return z,'bronze'
def mechthild(): # Beide Hände voll: die Geisterfrau hält in jeder Hand ein Feuer, hinter ihr brennt die Burg
    z=Bild('mechthild',400,300); r=z.r
    for dx,w,h,sp in((-330,60,150,0),(-262,44,250,70),(-214,90,130,0),(-120,50,190,60),(90,50,210,60),(142,90,140,0),(236,46,270,76),(284,70,150,0)):
        x=400+dx; z.poly([(x,680),(x,600-h),(x+w,600-h),(x+w,680)]); z.poly([(x-7,600-h),(x+w+7,600-h),(x+w/2,600-h-sp)]) if sp else [z.poly([(x+k,600-h),(x+k,588-h),(x+k+11,588-h),(x+k+11,600-h)]) for k in range(0,w-8,20)]
    z.schicht(.70,.8,unten=(500,668)); z.nebel(560,110,.95)
    z.sym(400,[(0,186),(26,192),(46,214),(56,250),(58,292),(70,330),(96,352),(132,366),(158,392),(170,440),(150,470),(128,440),(118,480),(128,560),(156,660),(190,780),(0,780)])
    for s_ in(1,-1):
        z.zug([tuple(p) for p in bez((400+s_*132,392),(400+s_*196,440),(400+s_*232,452),(400+s_*246,392))],52,30); z.poly([(400+s_*a,b) for a,b in((150,404),(200,452),(246,440),(262,410),(250,520),(232,580),(214,530),(196,610),(176,540),(156,570),(140,470))]); z.kreis(400+s_*248,382,19,15)
        for k in range(4): z.zug([(400+s_*(232+k*11),380),(400+s_*(224+k*15),356-(k in(1,2))*6)],9,5)
    for k in range(9): a=-1.0+k*.25; z.poly([(400+np.sin(a)*46-7,206+abs(a)*22),(400+np.sin(a)*46+7,206+abs(a)*22),(400+np.sin(a)*(78+(k%2)*14),200-np.cos(a)*(44+(k%2)*22))])
    m=z.schicht(.06,1.5,rau=2,unten=(560,740)); z.neu(); z.sym(400,[(0,212),(24,222),(36,256),(34,296),(18,330),(0,342)]); g=G(np.asarray(z.im.resize((W,H),Image.LANCZOS),np.float32)/255,3); z.neu(); z.b=misch(z.b,F(.006,.005,.005),g*.9)
    for k in range(16): t=(k/15-.5)*2; z.zug([(400+t*52,380),(400+t*92,560),(400+t*140,740)],2.2,3.4)
    f=np.asarray(z.im.resize((W,H),Image.LANCZOS),np.float32)/255; z.neu(); z.b+=(f*m*np.exp(-z.d/.36)*np.clip((720-Y)/200,0,1))[...,None]*F(.30,.17,.06)
    for s_ in(1,-1): z.glanz(400+s_*15,268,7.5,3.4,1.1,20); z.flamme(400+s_*248,366,190,46,7)
    z.nebel(640,60,.6,9); return z,'geist'
if __name__=='__main__':
    for n in sys.argv[2:]: z,p=globals()[n](); z.fertig(f'{sys.argv[1]}/{n}.jpg',p); print(n,flush=True)
