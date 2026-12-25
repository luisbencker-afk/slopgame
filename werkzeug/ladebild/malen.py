import numpy as np,sys,os
MOTIV=os.environ.get('MOTIV','hirsch')
from scipy.ndimage import gaussian_filter as G,zoom,map_coordinates
from PIL import Image,ImageDraw,ImageFilter
W,H=1920,1080; rg=np.random.default_rng(11); Y,X=np.mgrid[0:H,0:W].astype(np.float32); u=X/W; v=Y/H; asp=W/H
def rausch(fx,fy,okt=6,s=0):
    r=np.random.default_rng(s); o=np.zeros((H,W),np.float32); a=1; t=0
    for k in range(okt):
        nx,ny=int(fx*2**k)+3,int(fy*2**k)+3
        if nx>W or ny>H: break
        g=r.random((ny,nx)).astype(np.float32); o+=a*map_coordinates(g,[v*(ny-3)+1,u*(nx-3)+1],order=3 if k<4 else 1,mode='nearest'); t+=a; a*=.5
    return o/t
def warp(n,s,st=60): return map_coordinates(n,[Y+(rausch(4,3,4,s)-.5)*st*2,X+(rausch(4,3,4,s+1)-.5)*st*2],order=1,mode='reflect')
def F(*c): return np.array(c,np.float32)
def misch(b,c,m): return b*(1-m[...,None])+c*m[...,None]
sx,sy=.60,.33
d=np.hypot((u-sx)*asp,(v-sy)*1.12)
wolken=warp(rausch(5,7,7,3),20,90); wolken=np.clip((wolken-.30)/.42,0,1)
licht=np.exp(-(d/.34)**1.35)
b=misch(np.ones((H,W,3),np.float32)*F(.020,.026,.030),F(.20,.13,.055),np.exp(-(d/.80)**1.6)); b=b+licht[...,None]*F(1.05,.66,.22)*.85+np.exp(-(d/.10)**2)[...,None]*F(1,.86,.55)*.55
b*=(.35+.95*wolken)[...,None]
# Strahlen
an=np.arctan2(v-sy,(u-sx)*asp); r1=np.random.default_rng(5).random(420); st=__import__('scipy.ndimage',fromlist=['x']).gaussian_filter1d(r1,1.6,mode='wrap'); st=(st-st.min())/np.ptp(st); s=np.interp((an+np.pi)/(2*np.pi)*420,np.arange(421),np.r_[st,st[0]]).astype(np.float32)
b+=((s**2.2)*np.exp(-d/.62)*np.clip(d/.18,0,1))[...,None]*F(.42,.27,.09)
# Der Riese im Dunst: Geweih, Schädel, Schultern
SS=2; im=Image.new('L',(W*SS,H*SS)); q=ImageDraw.Draw(im); cx,cy=sx*W,H*.435
def zug(p,w0,w1):
    n=len(p)
    for i in range(n-1):
        w=w0+(w1-w0)*(i/(n-1))**.8; (ax,ay),(bx,by)=p[i],p[i+1]; q.line([ax*SS,ay*SS,bx*SS,by*SS],fill=255,width=max(2,int(w*SS))); q.ellipse([(bx-w/2)*SS,(by-w/2)*SS,(bx+w/2)*SS,(by+w/2)*SS],fill=255)
def bez(a,b,c,d,n=40):
    t=np.linspace(0,1,n)[:,None]; a,b,c,d=map(np.array,(a,b,c,d)); return a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
for s_ in(1,-1) if MOTIV=='hirsch' else ():
    rr=np.random.default_rng(8 if s_>0 else 12); P=lambda x,y:(cx+s_*x,cy+y)
    st_=bez(P(26,-96),P(120,-120),P(330,-120),P(372,-330),60); st_=st_+np.c_[np.cumsum(rr.normal(0,.8,60)),np.cumsum(rr.normal(0,.8,60))]; zug(st_,30,5)
    for f,dx,dy,w in((.13,40,-150,17),(.30,26,-215,18),(.46,14,-250,17),(.62,-6,-225,14),(.80,-30,-96,9)):
        a=st_[int(f*59)]; dx+=rr.normal(0,8); dy*=rr.uniform(.85,1.12); e=(a[0]+s_*dx,a[1]+dy); z_=bez(tuple(a),(a[0]+s_*dx*1.5,a[1]+dy*.25),(a[0]+s_*dx*1.5,a[1]+dy*.7),e,26); zug(z_,w,2)
        if abs(dy)>180: b_=z_[13]; zug(bez(tuple(b_),(b_[0]+s_*26,b_[1]-12),(b_[0]+s_*36,b_[1]-40),(b_[0]+s_*30,b_[1]-78),16),w*.5,2)
def poly(p): q.polygon([((cx+x)*SS,(cy+y)*SS) for x,y in p],fill=255)
def sym(p): poly(p+[(-x,y) for x,y in p[::-1]])
def hirsch():
    sym([(0,-122),(36,-112),(58,-78),(60,-38),(44,2),(34,48),(26,92),(14,112),(0,116)])
    sym([(0,-30),(66,-18),(98,40),(150,66),(236,82),(318,128),(372,214),(398,340),(430,760),(0,760)])
    rr=np.random.default_rng(4)
    for k in range(46):
        s_=1 if k%2 else -1; x=60+rr.random()*300; y=60+x*.32+rr.random()*20; l=40+rr.random()*90; a=1.2+rr.random()*.5; poly([(s_*x,y+20),(s_*(x+16),y+26),(s_*(x+np.cos(a)*l),y-np.sin(a)*l*.8)])
def wolf():
    sym([(0,-150),(40,-162),(78,-196),(104,-300),(122,-330),(146,-240),(150,-150),(168,-96),(196,-40),(176,-36),(196,18),(166,14),(176,66),(140,56),(120,104),(92,96),(72,150),(50,196),(30,214),(0,220)])
    sym([(0,-60),(150,-70),(230,-30),(330,40),(420,150),(480,330),(520,760),(0,760)]); rr=np.random.default_rng(4)
    for k in range(190):
        s_=1 if k%2 else -1; t=rr.random(); x=150+t*330; y=-66+t**1.5*330+rr.random()*26; l=36+rr.random()*70; a=1.0-t*.7+rr.random()*.4; poly([(s_*(x-12),y+30),(s_*(x+14),y+38),(s_*(x+np.cos(a)*l),y-np.sin(a)*l*.7)])
def ahne():
    sym([(0,-196),(12,-150),(26,-152),(40,-206),(50,-146),(62,-140),(82,-190),(80,-110),(84,-60),(82,10),(66,66),(40,96),(0,108)])
    sym([(0,60),(62,84),(96,112),(150,104),(214,84),(280,102),(326,158),(346,228),(330,300),(352,420),(400,760),(0,760)])
    for a,l in((-.95,96),(-.62,84),(-.30,70)):
        for s_ in(1,-1): bx,by=250+a*20+(a+.95)*80,112+(a+.95)*70; poly([(s_*(bx-17),by+8),(s_*(bx+17),by+20),(s_*(bx+np.cos(a)*l),by+np.sin(a)*l)])
    for s_ in(1,-1): poly([(s_*70,-60),(s_*104,-150),(s_*150,-214),(s_*128,-120),(s_*84,-16)])
    poly([(-15,250),(15,250),(15,760),(-15,760)]); poly([(-120,236),(120,236),(136,216),(120,268),(-120,268),(-136,216)]); poly([(-13,140),(13,140),(13,240),(-13,240)]); poly([(-24,118),(24,118),(24,146),(-24,146)])
{'hirsch':hirsch,'wolf':wolf,'ahne':ahne}[MOTIV]()
rm=G(np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255,1.6)
tief=np.clip((v-.47)/.33,0,1); nebel=warp(rausch(4,8,6,31),33,70); m=rm*(1-tief**1.4)*np.clip(1.10-.75*np.clip((nebel-.45)/.3,0,1)*np.clip((v-.30)/.2,0,1),0,1)*.93
b=misch(b,F(.020,.014,.010),m)
kante=np.clip(G(rm,7)-rm,0,1)*0+np.clip(rm-G(rm,5),0,1); b+=(kante*(1-tief))[...,None]*F(.9,.55,.2)*.5
for s_ in(1,-1):
    ex,ey={'hirsch':(cx+s_*25,cy-28),'wolf':(cx+s_*62,cy-46),'ahne':(cx+s_*34,cy-34)}[MOTIV]; e=np.exp(-(((X-ex)/7.5)**2+((Y-ey-s_*(X-ex)*-.35)/3.6)**2)); g=np.exp(-np.hypot(X-ex,Y-ey)/26); b+=e[...,None]*F(1.6,1.15,.55)+g[...,None]*F(.55,.22,.05)
# Bergketten mit Nebel dazwischen
def kette(basis,amp,s,rau,hell,f,burg=False):
    r=np.random.default_rng(s+{'hirsch':0,'ahne':100,'wolf':207}[MOTIV]); x=np.linspace(0,1,W); h=np.zeros(W); a=1
    for k in range(9): n=int(f*2**k)+3; h+=a*np.interp(x*(n-3)+1,np.arange(n),r.random(n)-.5); a*=rau
    y=(basis-amp*h)*H; k=Image.new('L',(W*2,H*2)); qq=ImageDraw.Draw(k); fen=[]
    if burg:
        ox=int(W*.395); g=y[ox-90:ox+110].min()+18; y=np.minimum(y,g+10+(np.maximum(np.abs(np.arange(W)-ox-10)-90,0)/60)**2*34)
        for dx,w,hh,sp in((-96,20,60,0),(-70,15,92,34),(-46,34,56,0),(-14,26,124,52),(16,40,74,0),(44,18,104,40),(66,34,50,0),(98,16,70,28)):
            x0=ox+dx; qq.rectangle([x0*2,(g-hh)*2,(x0+w)*2,(max(g,y[min(W-1,max(0,x0)):min(W,x0+w)].max())+6)*2],fill=255)
            if sp: qq.polygon([((x0-4)*2,(g-hh)*2),((x0+w+4)*2,(g-hh)*2),((x0+w/2)*2,(g-hh-sp)*2)],fill=255)
            else:
                for z in range(0,w-4,9): qq.rectangle([(x0+z)*2,(g-hh-5)*2,(x0+z+5)*2,(g-hh)*2],fill=255)
            if hh>60: fen+=[(x0+w/2,g-hh+16+14*j) for j in range(2)]
    qq.polygon([(0,H*2)]+[(i*2,y[i]*2) for i in range(W)]+[(W*2,H*2)],fill=255); return np.asarray(k.resize((W,H),Image.LANCZOS),np.float32)/255,y,fen
for basis,amp,s,rau,c,f,bu,nb in((.60,.16,3,.52,(.115,.078,.040),5,False,.55),(.70,.15,17,.52,(.060,.046,.032),4,True,.50),(.83,.15,23,.50,(.028,.026,.024),3,False,.42)):
    k,y,fen=kette(basis,amp,s,rau,None,f,bu); t=np.clip((Y-y[None,:])/(H*.20),0,1); fels=rausch(40,26,4,s+50); farb=F(*c)*(.72+.55*fels[...,None]); nah=np.exp(-((u-sx)/.30)**2); farb=farb+(nah*np.exp(-np.clip(Y-y[None,:],0,None)/9))[...,None]*F(.34,.20,.07)*nb
    b=misch(b,farb,k)
    for fx,fy in fen: b+=np.exp(-(((X-fx)/1.8)**2+((Y-fy)/3)**2))[...,None]*F(1.3,.75,.25)+np.exp(-np.hypot(X-fx,Y-fy)/16)[...,None]*F(.16,.08,.02)
    ne=np.clip((warp(rausch(3,10,6,s+80),s+81,80)-.36)/.34,0,1)*t*np.exp(-((v-basis-.12)/.11)**2); b=misch(b,F(.40,.27,.125)*(.35+.9*np.exp(-((u-sx)/.34)**2))[...,None],np.clip(ne*nb*1.35,0,.85))
# Klippe vorn mit Gras
x=np.linspace(0,1,W); r=np.random.default_rng(2); h=sum(.5**k*np.interp(x*(6*2**k),np.arange(6*2**k+2),r.random(6*2**k+2)-.5) for k in range(6))
y=(.885+.075*np.clip((x-.42)/.25,0,1)**1.3+.045*np.clip((.10-x)/.1,0,1)*-1+.018*h)*H; k=Image.new('L',(W*2,H*2)); qq=ImageDraw.Draw(k); qq.polygon([(0,H*2)]+[(i*2,y[i]*2) for i in range(W)]+[(W*2,H*2)],fill=255)
for _ in range(2600):
    i=r.integers(0,W); l=6+r.random()**3*44; n=(r.random()-.35)*.9; p=[(i,y[i]+4),(i+n*l*.4,y[i]-l*.55),(i+n*l*1.2,y[i]-l)]; qq.line([(a*2,c*2) for a,c in p],fill=255,width=int(1+r.random()*2.4),joint='curve')
vorn=np.asarray(k.resize((W,H),Image.LANCZOS),np.float32)/255
def farbig(b): return b
bg=np.clip(b,0,None); lin=bg/(1+bg*.42); im8=Image.fromarray((np.clip(lin,0,1)**(1/2.2)*255).astype(np.uint8)).filter(ImageFilter.ModeFilter(9)); ol=(np.asarray(im8,np.float32)/255)**2.2; b=lin*.42+G(ol,(.8,.8,0))*.58
# Figur
if len(sys.argv)>2:
    fg=Image.open(sys.argv[2]).convert('RGBA'); fg=fg.crop(fg.getbbox()); hh=int(H*.37); fg=fg.resize((int(fg.width*hh/fg.height),hh),Image.LANCZOS); a=np.asarray(fg,np.float32)/255; px=int(W*.215-fg.width/2); py=int(y[int(W*.215)]+26-hh)
    al=a[...,3]; c=a[...,:3]**2.2*F(1.0,.92,.80); z=b[py:py+hh,px:px+fg.width]; hof=G(np.pad(al,60),24)[60:-60,60:-60]; b[py:py+hh,px:px+fg.width]=z*(1-al[...,None])+c*al[...,None]
b=misch(b,F(.010,.010,.010)*(.6+rausch(60,40,3,9)[...,None])+(np.exp(-np.clip(Y-y[None,:]+12,0,None)/10)*np.exp(-((u-.52)/.30)**2))[...,None]*F(.17,.10,.035),vorn)
bod=np.clip((warp(rausch(3,9,6,140),141,90)-.40)/.35,0,1)*np.exp(-((v-.95)/.05)**2)*.20; b=misch(b,F(.27,.18,.085),bod)
# Glutfunken
for _ in range(230):
    ex,ey=r.random()*W,H*(1-r.random()**1.5*.95); s_=.5+r.random()**4*3.2; x0,x1,y0,y1=int(max(ex-60,0)),int(min(ex+60,W)),int(max(ey-60,0)),int(min(ey+60,H)); g=np.hypot(X[y0:y1,x0:x1]-ex,(Y[y0:y1,x0:x1]-ey)); b[y0:y1,x0:x1]+=(np.exp(-(g/s_)**2)*1.1+np.exp(-g/(s_*3.4))*.13)[...,None]*F(1,.52,.14)*(.3+.7*r.random())
bl=np.clip(b-.42,0,None); b=b+G(bl,(22,22,0))*.55+G(bl,(70,70,0))*.45
vg=1-.62*np.clip(np.hypot((u-.5)*1.12,(v-.46)*1.05)/.72,0,1)**2.4; b*=vg[...,None]; lum=b.mean(2,keepdims=True); b=lum+(b-lum)*1.22; b=np.clip(b,0,None)@np.array({'hirsch':[[1.06,-.03,-.01],[0,.93,.02],[0,0,1]],'ahne':[[.20,.58,.62],[.22,.52,.50],[.1,.2,.8]],'wolf':[[1.02,.07,.035],[.02,.16,.05],[0,0,.55]]}[MOTIV],np.float32); b=np.clip(b*1.55-.020,0,None); b=b*b/(b+.13); b=b*F(1.04,.98,.90)/(1+b*.38)*1.22
o=np.clip(b,0,1)**(1/2.2); o=o+(o-G(o,(1.6,1.6,0)))*.45+rg.normal(0,.010,(H,W,1)); Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(sys.argv[1])
