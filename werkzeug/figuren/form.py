# Modelliert eine Schildwache als gedrungene Miniatur aus Distanzfeldern. z oben, Blick nach -y, Höhe ohne Hörner etwa 2,7
import numpy as np, sys, time
from skimage.measure import marching_cubes
from concurrent.futures import ProcessPoolExecutor
F=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
c,s=np.cos,np.sin
def cl(a,b,d): return np.clip(a,b,d)
def su(a,b,k): h=cl(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k) # a minus b, weich
def si(a,b,k): return -su(-a,-b,k)
def step(a,b,x): t=cl((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ell(x,y,z,r): k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); return k0*(k0-1)/np.maximum(k1,1e-6)
def box(x,y,z,b,r=.02): q=[np.abs(a)-w+r for a,w in zip((x,y,z),b)]; return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(q[0],np.maximum(q[1],q[2])),0)-r
def cap(x,y,z,a,b,r0,r1=None):
    r1=r0 if r1 is None else r1; a,b=np.array(a,float),np.array(b,float); d=b-a; h=cl(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1)
    return np.sqrt((x-a[0]-d[0]*h)**2+(y-a[1]-d[1]*h)**2+(z-a[2]-d[2]*h)**2)-(r0+(r1-r0)*h)
def rot(a,b,w): return a*c(w)-b*s(w),a*s(w)+b*c(w)
def bez(P,n):
    t=np.linspace(0,1,n)[:,None]; P=[np.array(p,float) for p in P]
    while len(P)>1: P=[a*(1-t)+b*t for a,b in zip(P,P[1:])]
    return P[0]
def tube(x,y,z,pts,rad): # rad(t): Radius; liefert Abstand und Lage auf der Kurve
    d=np.full(x.shape,9.,np.float32); T=np.zeros(x.shape,np.float32); n=len(pts)
    for i,p in enumerate(pts):
        t=i/(n-1); e=np.sqrt((x-p[0])**2+(y-p[1])**2+(z-p[2])**2)-rad(t); m=e<d; d=np.where(m,e,d); T=np.where(m,t,T)
    return d,T
def linie(u,v,pts): # Abstand zu einem Linienzug in 2D
    d=np.full(u.shape,9.,np.float32)
    for a,b in zip(pts[:-1],pts[1:]):
        ex,ey=b[0]-a[0],b[1]-a[1]; h=cl(((u-a[0])*ex+(v-a[1])*ey)/(ex*ex+ey*ey+1e-9),0,1); d=np.minimum(d,np.hypot(u-a[0]-ex*h,v-a[1]-ey*h))
    return d
def curl(cx,cy,r,a0,turn,n=26): t=np.linspace(0,1,n); a=a0+turn*2*np.pi*t; q=r*(1-t)**.75+.004; return np.c_[cx+c(a)*q,cy+s(a)*q]
def ranke(u,v,k=1.): # Ornament: gespiegelte Ranken, 0..1 hoch
    a=np.abs(u); d=linie(a,v,np.r_[bez([(0,-.28*k),(.10*k,-.2*k),(.13*k,-.05*k),(.07*k,.04*k)],14),curl(.095*k,.095*k,.06*k,-2.2,-1.2)])
    d=np.minimum(d,linie(a,v,np.r_[bez([(.02*k,-.2*k),(.16*k,-.22*k),(.24*k,-.1*k)],12),curl(.19*k,-.06*k,.055*k,-.5,1.2)])); return np.minimum(d,linie(a,v,bez([(0,.02*k),(.02*k,.14*k),(0,.27*k)],8)))
def nieten(u,v,P,r): d=np.full(u.shape,9.,np.float32); 
def noise(x,y,z,f,seed=0): # billiges Rauschen aus Sinuswellen
    R=np.random.RandomState(seed); o=0
    for i in range(7): k=R.randn(3)*f; o=o+s(x*k[0]+y*k[1]+z*k[2]+R.rand()*6.28)
    return o/7
def narben(x,y,z,n,seed,B,L=.16,w=.007,tief=.012): # Kampfspuren: gerade Kerben im Bereich B
    R=np.random.RandomState(seed); o=np.zeros(x.shape,np.float32)
    for i in range(n):
        p=np.array([R.uniform(a,b) for a,b in B]); v=R.randn(3)*[1,.35,1]; v=v/np.linalg.norm(v)*L*R.uniform(.35,1); q=cap(x,y,z,p-v/2,p+v/2,0); o=np.maximum(o,np.maximum(0,1-q/(w*R.uniform(1,3.2)))*tief)
    return o
hammer=lambda x,y,z,a=.0035: noise(x,y,z,30,3)*a+noise(x,y,z,70,4)*a*.5
Z=2.16 # Kopfmitte
def helm(x,y,z):
    z=z-Z; a=np.abs(x); f=step(.15,-.3,y)
    d=ell(x,y,z-.05,(.39,.42,.43)); w=.36-.10*step(-.05,-.46,z)
    kiel=box(a*.86-(y+.0)*-.0,y+.10-a*.42,z+.17,(w*.86,.31-.0,.30),.06); d=su(d,kiel,.07)
    d=np.maximum(d,-(z+.47+.12*f*(1-a*2.6)*-1)*1.0) if False else np.maximum(d,-(z+.40+f*(.13-a*.34)))
    # Stirnband mit Spitze, Nasensteg
    rand=np.abs(z-(.075+a*.26))-.045; d=np.where(True,su(d,np.maximum(d-.03,rand),.015),d)
    nas=np.maximum(np.maximum(a-(.035+.05*step(.05,.45,z)),d-.05),-(z+.30)); d=su(d,nas,.012)
    # Augen: böse Schlitze, dahinter hohl
    ez=z-(-.035+a*.30); auge=np.maximum(np.maximum(np.abs(ez)-(.040-.0*a),np.abs(a-.165)-.115),y+.12); d=ss(d,auge,.012)
    for i in range(5): d=ss(d,cap(a,y,z,(.075+i*.052,-.8,-.17-i*.0),(.075+i*.052,-.1,-.17),.0135) if False else np.maximum(np.maximum(np.abs(a-.075-i*.050)-.011,np.abs(z+.215-i*.012)-.085),y+.08),.008)
    r=np.abs(np.arctan2(x,.0001+np.abs(y))) # Rippen auf der Kuppel
    kamm=np.maximum(np.maximum(np.abs(x)-(.045),d-(.085+.095*np.abs(((np.arctan2(z,-y)/.36)%1)-.15)**.8)),-(z-.12)); d=su(d,kamm,.012)
    for o in(.17,.30): d=su(d,np.maximum(np.maximum(np.abs(a-o*(1-.25*step(.1,.5,z)))-.02,d-.028),-(z-.14-o*.1)),.012)
    saum=np.abs(z+.40+f*(.13-a*.34)-.035)-.035; d=su(d,np.maximum(d-.022,saum),.01)
    inn=ell(x,y,z-.02,(.32,.33,.42)); d=d+0*inn
    return d+hammer(x,y,z)+narben(x,y,z,34,5,[(-.42,.42),(-.5,.1),(-.35,.45)])
def horn(x,y,z):
    a=np.abs(x); P=bez([(.28,.02,Z+.10),(.70,.10,Z-.02),(1.10,.0,Z+.22),(.98,-.22,Z+.60),(.70,-.26,Z+.98)],64)
    d,t=tube(a,y,z,P,lambda t:.150*(1-t)**.62+.010); k=(t*15+.35*noise(a,y,z,6,2))%1; d=d-.020*k**1.6*(1-t*.8)+.004+.008*step(.05,.0,np.abs(noise(a,y,z,11,4)))*(t>.1)
    d=np.minimum(d,tube(a,y,z,P[:6],lambda t:.182-.020*abs(np.sin(t*9.4)))[0])
    for t0,sg in((.34,1),(.50,1),(.66,1)): # Dornen an der Außenseite
        q=P[int(t0*63)]; d=su(d,cap(a,y,z,q,q+np.array([.17*(1.1-t0),.02,-.13*(1.1-t0)]),.065*(1-t0*.6),.004),.03)
    return d
def tuch(x,y,z): # gewickeltes Halstuch: eine Fläche mit schräg laufenden, scharfen Falten und ausgefranstem Rand
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.06); v=step(-.3,1,c(th)); zz=z+.17*v; t=cl((2.0-zz)/.42,0,1); R=.37+.25*t**1.5+.03*s(t*3.14)
    f1=np.abs(s(zz*17+th*1.25+.7*s(th*2+.6)+.35*s(zz*9))); f2=np.abs(s(zz*31-th*1.9+1.1*s(th*1.5))); fa=.055*(1-f1)**1.3+.020*(1-f2)**1.5
    lo=1.655+.05*np.abs(((th*4.3)%1)-.5)*2+.03*s(th*7); d=np.abs(r-R-fa)-.022; d=np.maximum(np.maximum(d,zz-1.99),(lo-zz)); return d*.62
def brust(x,y,z):
    zz=z-1.50; a=np.abs(x); d=ell(x,y+.02,zz,(.50,.40,.46)); d=su(d,np.maximum(ell(x,y+.05,zz-.03,(.46,.42,.36)),a*.6+ (y+.10)),.05)
    d=np.maximum(np.maximum(d,zz-.34),-(zz+.42)); d=su(d,np.maximum(np.maximum(d-.035,a-.028),y),.02); d=d+narben(x,y,z,20,4,[(-.45,.45),(-.45,-.2),(1.1,1.8)])
    u,v=x/1.0,zz-.05; o=ranke(u,v,1.15); d=np.where(y<0,d-.020*step(.017,.006,o),d)
    for i in range(3): b=np.abs(zz+.19+i*.085-.10*a*(1))-.012; d=np.where(y<.3,d+.022*step(.016,.0,b),d) # Bauchreifen
    d=su(d,np.maximum(d-.028,np.abs(zz-.255+.16*step(0,.4,.3-a)*(y<0))-.022),.01); return d+hammer(x,y,z)
def schaedel(x,y,z):
    a=np.abs(x); d=ell(x,y,z-.02,(.105,.10,.10)); d=su(d,box(x,y+.03,z+.085,(.058,.06,.05),.03),.03); d=su(d,cap(a,y,z,(.03,-.095,.022),(.095,-.06,.045),.017),.015)
    d=ss(d,ell(a-.042,y+.10,z+.012,(.030,.05,.027)),.008); d=ss(d,ell(a,y+.115,z+.056,(.012+.0,.03,.022)),.006)
    for i in range(4): d=ss(d,box(a-.007-i*.0155,y+.10,z+.108,(.0022,.03,.024),.001),.003)
    return ss(d,box(x,y+.10,z+.104,(.05,.024,.0022),.001),.003)
def guertel(x,y,z):
    zz=z-1.115; th=np.arctan2(x,-y); r=np.sqrt((x/.50)**2+(y/.44)**2); d=(r-1)*.46; d=np.maximum(np.abs(d)-.055,np.abs(zz)-.082); d=su(d,np.maximum(d-.016,np.abs(np.abs(zz)-.068)-.013),.006)
    q=np.abs((th*180/np.pi+360/14)%(360/7)-180/7)*np.pi/180*.48 if False else np.abs(((th/.224)+.5)%1-.5)*.224*.5; d=su(d,np.maximum(np.hypot(q,zz)-.028,np.abs((r-1)*.46)-.078),.008); return d
def schnalle(x,y,z):
    y=y+.485; zz=z-1.115; r=np.hypot(x,zz); d=np.maximum(np.abs(y)-.045,r-.175); d=su(d,np.maximum(np.abs(r-.158)-.020,np.abs(y+.01)-.062),.008)
    for i in range(12): w=i*np.pi/6; d=np.minimum(d,np.sqrt((x-.158*c(w))**2+(zz-.158*s(w))**2+(y+.068)**2)-.014)
    return su(d,schaedel(x/1.12,(y+.055)/1.12,(zz-.018)/1.12)*1.12,.012)
def schurz(x,y,z): # Lamellen in vier Reihen, nach unten weiter, mit Spitzen
    th=np.arctan2(x,-y); d=np.full(x.shape,9.,np.float32)
    for i in range(4):
        z1=1.10-i*.155; h=.285; n=13+i; q=(th/(2*np.pi)*n+.5*(i%2)); k=np.floor(q); u=(q-k-.5); m=k%n
        t=cl((z1-z)/h,-.2,1.3); R=.47+.12*i+.115*t; r=np.sqrt(x*x+(y*1.08)**2); w=u*2*np.pi*R/n; hw=np.pi*R/n
        jit=.018*s(m*2.7+i); unten=z1-h+jit+.105*(np.abs(u)*2)**1.4; e=r-R-.018*(1-(2*u)**2)-.014*s(m*4.1+i*2)*t
        kant=np.minimum(hw*.94-np.abs(w),z-unten); p=np.maximum(np.maximum(np.maximum(e-.020,-e-.085),-kant),z-z1); 
        reif=np.maximum(np.maximum(np.abs(e-.012)-.024,-kant),kant-.026); reif=np.maximum(reif,z-z1); grat=np.maximum(np.maximum(np.abs(e-.012)-.022,np.abs(w)-.010),np.maximum(-kant,z-z1))
        n1=np.sqrt(w*w+(z-(z1-.125))**2+(e-.024)**2)-.018; p=su(su(p,reif,.008),np.minimum(grat,n1),.006); d=np.minimum(d,p)
    vorn=np.maximum(np.abs(x)-(.135+.10*(1.1-z)),y); d=np.maximum(d,-vorn); return d+hammer(x,y,z,.004)+narben(x,y,z,46,7,[(-1,1),(-.95,-.3),(.35,1.05)],.2,.007,.013)
def kette(x,y,z): # Kettengeflecht vorn
    r=np.sqrt(x*x+(y*1.08)**2); R=.49+.40*(1.10-z); e=r-R; k=.062; best=np.full(x.shape,9.,np.float32)
    for o in(0,1):
        u=(x/k+.5*o)%1-.5; v=(z/(k*.8)+.5*o)%1-.5; q=np.hypot(u*k,v*k*.8); best=np.minimum(best,np.hypot(q-.0275,(e-.010+.35*(v*k*(1 if o else -1))))-.0085)
    d=np.minimum(best,np.abs(e+.012)-.012); return np.maximum(np.maximum(d,np.abs(x)-.30),np.maximum(np.maximum(y,z-1.10),.50-z+.2*np.abs(x)*0))
def latz(x,y,z):
    R=.555+.40*(1.10-z)+.012*s(x*55); r=np.sqrt(x*x+(y*1.08)**2); w=.105+.05*(1.1-z); lo=.435+.04*np.abs(((x/.075)%1)-.5)*2+.03*s(x*20)
    k=np.minimum(w-np.abs(x),z-lo); d=np.maximum(np.maximum(np.maximum(r-R-.018,R-r-.05),-k),np.maximum(z-1.06,y)); d=su(d,np.maximum(np.maximum(np.abs(r-R-.012)-.020,np.maximum(-k,k-.022)),np.maximum(z-1.06,y)),.006)
    kr=np.minimum(np.maximum(np.abs(x)-(.018+.012*np.abs(z-.80)/.15),np.abs(z-.78)-.165),np.maximum(np.abs(z-.83)-(.017+.014*np.abs(x)/.07),np.abs(x)-.072)); return su(d,np.maximum(np.maximum(np.abs(r-R-.022)-.022,kr),y),.007)
def schulter(x,y,z): # vier ausschwingende Platten, jede läuft in Dornen aus
    a=np.abs(x)-.58; zz=z-1.74; a,zz=rot(a,zz,.30); d=np.full(x.shape,9.,np.float32); phi=np.arctan2(y,a+.12)
    for i in range(4):
        cx,cz=.02+.075*i,.06-.150*i; R=(.36-.004*i,.38-.012*i,.34-.02*i); X,W=a-cx,zz-cz; n=5; u=phi/(2.5/n)+.5*(i%2); za=1-np.abs((u%1)-.5)*2; aus=step(2.1,1.2,np.abs(phi))
        fl=.115*cl((.13-W)/.24,0,1.4)**2*aus; e=ell(X,y,W,R)-fl*(1+.9*za**2); saum=.015-.150*za**1.7*aus-.02*i; k=W-saum
        cut=-(a+.17); dick=.020+.010*step(.05,0,k); p=np.maximum(np.maximum(np.maximum(e-dick,-e-.075),-k*.72),np.maximum(cut,-W-.32)); grat=np.maximum(np.maximum(np.abs(e-.018)-.026,np.abs((u%1)-.5)*.42-.010-.012*za),np.maximum(-k*.72,cut)); rim=np.maximum(np.maximum(np.abs(e-.012)-.030,np.abs(k-.030)*.72-.013),cut)
        q=su(su(p,grat,.014),rim,.012)
        if i==0: q=np.minimum(q,np.maximum(np.maximum(e,cut),-(W+.05)))
        d=np.minimum(d,q)
    return d+hammer(x,y,z,.004)+narben(np.abs(x),y,z,30,9,[(.5,1.3),(-.45,.1),(1.2,2.1)],.2,.008,.014)
def zier(x,y,z): # Bronzekamm der Schulter mit drei Dornen
    a=np.abs(x)-.60; zz=z-1.72; a,zz=rot(a,zz,.36); X,W=a-.02,zz-.05; e=ell(X,y,W,(.36,.37,.33)); d=np.maximum(np.abs(e-.02)-.030,np.abs(X+.155)-.040); d=np.maximum(d,-(W+.06))
    for yy,L in((-.21,.24),(0,.40),(.21,.24)):
        z0=.33*np.sqrt(max(0,1-(yy/.37)**2-.15)); d=su(d,tube(X,y,W,bez([(-.13,yy,z0-.02),(-.12,yy*1.15,z0+L*.55),(-.02,yy*1.45,z0+L)],12),lambda t:.070*(1-t)**.8+.006)[0],.035)
    for yy in(-.27,-.10,.10,.27): d=np.minimum(d,np.sqrt((X+.155)**2+(y-yy)**2+(W-.33*np.sqrt(max(0,1-(yy/.37)**2-.2))-.055)**2)-.024)
    return d
# Arme: rechts (x<0) Schwert, links (x>0) Schild
HR,HL=np.array([-.98,-.36,1.06]),np.array([.86,-.50,1.12])
def arm(x,y,z):
    d=9
    for S,H in((np.array([-.70,.0,1.62]),HR),(np.array([.70,.0,1.62]),HL)):
        E=np.array([H[0]*1.02,.10,1.30]); q=np.minimum(cap(x,y,z,S,E,.15,.13),cap(x,y,z,E,H+np.array([0,.12,.03]),.12,.105)); d=np.minimum(d,q)
    k=.05; u=np.abs(((z+y*.4)/k)%1-.5); return d-.010*np.abs(s((z*1.0-y*.7)*58))
def schiene(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for H in(HR,HL):
        E=np.array([H[0]*1.02,.10,1.30]); W=H+np.array([0,.10,.03]); v=W-E; L=np.linalg.norm(v); v/=L; q=(x-E[0])*v[0]+(y-E[1])*v[1]+(z-E[2])*v[2]; r=np.sqrt(np.maximum((x-E[0])**2+(y-E[1])**2+(z-E[2])**2-q*q,0)); t=q/L
        R=.135+.045*step(.35,1.05,t)+.03*step(.25,-.1,t); p=np.maximum(np.abs(r-R)-.018,np.abs(q-L*.50)-L*.52)
        for g in(.0,.30,.58,1.0): p=su(p,np.maximum(np.abs(r-R-.012)-.022,np.abs(t-g)-.055),.006)
        d=np.minimum(d,p); e=ell(x-E[0],y-E[1]-.03,z-E[2],(.165,.165,.165)); e=su(e,cap(x,y,z,E,E+np.array([np.sign(H[0])*.10,.24,.05]),.07,.006),.05); d=np.minimum(d,e)
    return d+hammer(x,y,z,.003)
def faust(x,y,z,H,ax): # Finger um den Griff; ax = Griffachse
    X,Y,W=x-H[0],y-H[1],z-H[2]
    if ax=='x': X,W=W,-X
    d=np.full(x.shape,9.,np.float32)
    for i in range(4):
        h=W-(.098-i*.066); a=np.arctan2(Y,X); r=np.hypot(X,Y); k=.0405-.002*abs(i-1.2); q=np.hypot(r-.098-.010*np.abs(c(a*2)),h)-k; q=np.maximum(q,-(np.maximum(-Y-.03*0+(-.0),np.abs(X)-.0)*0+9*0) if False else q); q=q+.007*step(.12,.0,np.abs(np.abs(((a/1.05)%1)-.5)-.0)); d=su(d,q,.010)
    d=su(d,cap(X,Y,W,(.06,.10,.10),(.02,-.10,.135),.044,.036),.012); d=su(d,ell(X,Y-.10,W,(.115,.075,.135)),.03); return d
def haende(x,y,z): return np.minimum(faust(x,y,z,HR,'z'),faust(x,y,z,HL,'x'))
def stiefel(x,y,z):
    a=np.abs(x)-.29; a2,y2=rot(a,y,-.20); d=np.full(x.shape,9.,np.float32)
    for i in range(5): # Fußplatten von der Spitze zum Rist übereinander
        yy=-.40+.105*i; R=(.125+.022*i,.17,.125+.030*i); e=ell(a2,y2-yy,z-.05,R); p=np.maximum(e,(y2-yy)-.10); p=su(p,np.maximum(np.maximum(e-.036,np.abs(y2-yy-.070)-.022),-z),.005); p=su(p,np.maximum(np.maximum(e-.040,np.abs(a2)-.016),np.maximum((y2-yy)-.09,-z)),.012); p=np.minimum(p,np.sqrt((np.abs(a2)-R[0]*.80)**2+(y2-yy-.07)**2+(z-.05-R[2]*.50)**2)-.026); d=np.minimum(d,p)
    d=su(d,cap(a2,y2,z,(0,-.46,.09),(0,-.66,.17),.075,.006),.04); d=np.minimum(d,ell(a2,y2-.06,z-.10,(.165,.20,.17)))
    for i in range(3): # Beinröhre
        z0=.20+.135*i; r=np.hypot(a2,(y2-.05)*1.0); R=.165+.018*i+.045*cl((z-z0)/.16,0,1)**2; q=np.maximum(np.abs(r-R+.03)-.035,np.abs(z-z0-.085)-.095); d=np.minimum(d,su(q,np.maximum(np.abs(r-R)-.018,np.abs(z-z0-.165)-.016),.006))
    kn=ell(a2,y2+.15,z-.50,(.12,.075,.14)); d=su(d,su(kn,cap(a2,y2,z,(0,-.20,.52),(0,-.36,.60),.05,.005),.03),.01)
    sohle=np.maximum(ell(a2,y2+.17,z-.04,(.185,.38,.20)),np.abs(z-.026)-.028); return np.maximum(np.minimum(d,sohle),-z)+hammer(x,y,z,.003)
def bein(x,y,z): return cap(np.abs(x),y,z,(.24,.0,.45),(.18,0,1.05),.17,.2)
KL=1.62
def klinge(x,y,z): # breites Schlachtschwert mit Scharten und Runen
    X,Y,W=x-HR[0],y-HR[1],z-HR[2]-.30; b=.165+.045*step(.75,1.25,W)-.03*step(.1,.5,W); b=np.where(W>KL-.38,b*cl((KL-W)/.38,0,1)**.8,b); zk=((W*4.3+.35*s(W*7)+.4*(X>0))%1); b=b-.032*zk**2.2; b=np.maximum(b,0); h=np.abs(X)
    d=np.maximum(np.maximum(h-b,np.abs(Y)-(.052*(1-.80*step(.45,1,h/np.maximum(b,.01)))+.004)),np.maximum(-W,W-KL))
    for q,sg in((.12,1),(.12,-1),(.86,-1),(1.06,1)): d=su(d,np.maximum(tube(X*sg,Y*1.3,W,bez([(.12,0,q),(.25,0,q+.0),(.31,0,q+.20)],14),lambda t:.070*(1-t)+.004)[0],np.abs(Y)-.030),.02)
    rin=np.maximum(np.abs(X)-.048,np.maximum(-W+.06,W-KL*.74)); d=np.where(rin<.02,d+.020*step(.010,-.004,rin),d); ru=np.full(x.shape,9.,np.float32); Q=[[(0,-1),(0,1)],[(0,1),(.6,.4),(0,0)],[(0,-1),(0,1),(.6,.5)],[(-.5,-1),(.5,1)],[(0,-1),(0,1)],[(-.5,.4),(.5,-.4)],[(-.5,-1),(0,1),(.5,-1)]]
    for i in range(7):
        w0=.16+i*.155
        for L in(Q[i],Q[(i*3+1)%7]): ru=np.minimum(ru,linie(X/.045,(W-w0)/.052,L)*.047)
    return d*.75-.022*step(.011,.005,ru)*(rin<.0)*(np.abs(Y)>.01)+narben(X,Y,W,26,2,[(-.2,.2),(-.05,0),(.1,1.6)],.16,.006,.010)+hammer(x,y,z,.002)
def heft(x,y,z):
    X,Y,W=x-HR[0],y-HR[1],z-HR[2]; d=cap(X,Y,W,(0,0,-.24),(0,0,.24),.052); d=d-.006*np.abs(s(W*60+np.arctan2(Y,X)))
    a=np.abs(X); p=tube(a,Y,W,bez([(0,0,.27),(.16,0,.25),(.27,0,.27),(.31,0,.43)],22),lambda t:.066*(1-t)**.6+.010)[0]; d=np.minimum(d,p); d=np.minimum(d,schaedel(X/1.05,(Y+.045)/1.05,(W-.29)/1.05)*1.05)
    k=ell(X,Y,W+.31,(.085,.085,.095)); k=k+.012*np.abs(s(np.arctan2(Y,X)*4)); d=np.minimum(d,k); return np.minimum(d,cap(X,Y,W,(0,0,-.36),(0,0,-.47),.045,.004))
# Schild: vor der linken Seite, leicht gewölbt und geneigt
def sk(x,y,z): X,Y,W=x-.84,y+.70,z-1.10; X,Y=rot(X,Y,.30); Y=Y+(X*X)*.55+W*W*.05-.0; return X,Y,W
def umriss(X,W): # >0 innen, mit Scharten
    a=np.abs(X); X=X+0; o=.70-.20*step(.05,.0,a)*0-a*.10+.10*step(.30,.50,a)+.06*step(.10,0,a); u=.52*np.sqrt(cl((W+.98)/.95,0,1)); u=np.where(W>-.05,.52-.04*s(cl((W+.05)/.75,0,1)*3.1416),u*.985); k=np.minimum((o-W)*.9,(u-a)*.9)
    for px,pw,q in((-.36,.70,.075),(.53,.28,.085),(-.50,-.22,.065),(.36,-.55,.06)): k=np.minimum(k,np.hypot((X-px)*1.0,(W-pw)*1.3)-q+.012*np.sin((X+W)*60))
    return k
def schild(x,y,z):
    X,Y,W=sk(x,y,z); k=umriss(X,W); d=np.maximum(np.abs(Y)-.034,-k); g=np.abs(((X/.13)%1)-.5)*.13; d=d+.010*step(.012,.0,g)*(k>.08)
    holz=.006*s(X*160+3*noise(X,0*X,W,3,8))+.004*noise(X*6,0*X,W,9,9); return d+holz*(k>.08)+narben(X,Y,W,34,6,[(-.5,.5),(-.05,-.03),(-.8,.7)],.34,.010,.020)
def beschlag(x,y,z):
    X,Y,W=sk(x,y,z); k=umriss(X,W); d=np.maximum(np.maximum(np.abs(Y)-.062,-k),k-.078); d=su(d,np.maximum(np.maximum(np.abs(Y+.02)-.062,np.abs(k-.012)-.014),-k),.008); d=su(d,np.maximum(np.maximum(np.abs(Y+.02)-.058,np.abs(k-.070)-.010),-k),.008)
    a=np.abs(X); kn=np.abs(W*9.0); 
    for i in range(11):
        w=-.72+i*.13; u=np.sqrt(max(0,(w+.98)/.95))*.52*.985 if w<=-.05 else .52-.04*np.sin((w+.05)/.75*3.1416); d=np.minimum(d,np.sqrt((a-u+.045)**2+(W-w)**2+(Y+.066)**2)-.021)
    # Ranken, die vom Buckel ausgehen
    o=np.minimum(ranke(X,(W-.36),1.25),ranke(X,-(W+.36),1.25)); r=np.minimum(o,9); d=np.minimum(d,np.maximum(np.hypot(np.maximum(r-.008,0),(Y+.040))-.020,-(k-.05))); return d
def buckel(x,y,z): # Ahnenfratze: gehörnter Schädel im Ring
    X,Y,W=sk(x,y,z); r=np.hypot(X,W); d=np.maximum(np.abs(Y+.03)-.045,np.abs(r-.235)-.030); d=np.minimum(d,np.maximum(np.abs(Y+.02)-.04,r-.23)); 
    for i in range(16): w=i*np.pi/8; d=np.minimum(d,np.sqrt((X-.235*c(w))**2+(W-.235*s(w))**2+(Y+.078)**2)-.017)
    d=su(d,schaedel(X/1.7,(Y+.06)/1.7,(W-.03)/1.7)*1.7,.015); a=np.abs(X); h=tube(a,Y,W,bez([(.12,-.10,.10),(.25,-.13,.12),(.36,-.14,.22),(.30,-.16,.40)],22),lambda t:.050*(1-t)**.7+.006); return np.minimum(d,h[0]+.007*np.abs(s(h[1]*30)))
def umhang(x,y,z):
    t=cl((1.86-z)/1.6,0,1.2); b=.52+.42*t; yy=.34+.40*t**1.3+.10*t*t-(np.abs(x)/1.0)**2*.42*(1-.3*t); f=.055*(.3+t)*s(x*15+1.5*s(x*4+z))+.02*s(x*33+z*3); lo=.16+.12*np.abs(((x/.21)%1)-.5)*2+.06*s(x*9); d=(np.abs(y-yy-f)-.022)*.62; return np.maximum(np.maximum(d,np.abs(x)-b),np.maximum(z-1.84,lo-z))
def sockel(x,y,z): # Fels unter den Füßen
    r=np.hypot(x,y*1.05); w=np.arctan2(y,x); R=1.02+.05*s(w*5)+.035*s(w*13+1)-.35*(z+.02); d=np.maximum(r-R,np.maximum(z+.01,-.34-z)); k=np.abs(noise(x,y,z*2.2,5,21)); return (d+.085*np.abs(noise(x,y,z*1.6,8,22))*step(-.02,-.10,z)-.02*step(.03,.0,k)*(z<-.03)+.045*step(.05,0,np.abs(noise(x,y,0*z,6,23)))+.012*noise(x,y,z,34,24))*.75
T={ # Teil: (Feld, Grenzen, Schrittweite, Werkstoff)
'helm':(helm,[(-.56,.56),(-.68,.66),(Z-.68,Z+.74)],.0085,'silber'),'horn':(horn,[(-1.26,1.26),(-.46,.32),(Z-.22,Z+1.02)],.010,'bronze'),'tuch':(tuch,[(-.76,.76),(-.76,.7),(1.42,2.06)],.0085,'stoff'),
'brust':(brust,[(-.6,.6),(-.6,.5),(1.04,1.88)],.0085,'silber'),'guertel':(guertel,[(-.62,.62),(-.56,.56),(1.0,1.22)],.0085,'kupfer'),'schnalle':(schnalle,[(-.22,.22),(-.72,-.38),(.9,1.32)],.005,'bronze'),
'schurz':(schurz,[(-1.08,1.08),(-1.02,1.02),(.30,1.14)],.0095,'silber'),'kette':(kette,[(-.32,.32),(-.85,-.2),(.45,1.12)],.0062,'silber'),'latz':(latz,[(-.22,.22),(-.92,-.3),(.38,1.08)],.0068,'kupfer'),
'schulter':(schulter,[(-1.62,1.62),(-.66,.66),(.92,2.24)],.0095,'silber'),'zier':(zier,[(-1.1,1.1),(-.56,.56),(1.55,2.62)],.0095,'bronze'),'arm':(arm,[(-1.2,1.2),(-.6,.32),(.88,1.84)],.012,'dunkel'),
'schiene':(schiene,[(-1.32,1.28),(-.6,.5),(.86,1.56)],.009,'silber'),'haende':(haende,[(-1.22,1.10),(-.76,-.10),(.82,1.36)],.0075,'bronze'),'stiefel':(stiefel,[(-.70,.70),(-.80,.34),(-.01,.76)],.0095,'silber'),'bein':(bein,[(-.5,.5),(-.3,.3),(.2,1.3)],.016,'dunkel'),
'klinge':(klinge,[(-1.36,-.60),(-.46,-.26),(1.34,3.00)],.0062,'silber'),'heft':(heft,[(-1.36,-.60),(-.62,-.22),(.56,1.60)],.0072,'bronze'),'schild':(schild,[(.12,1.52),(-1.10,-.38),(.06,1.92)],.0095,'holz'),'beschlag':(beschlag,[(.12,1.52),(-1.12,-.38),(.06,1.92)],.0078,'silber'),'buckel':(buckel,[(.38,1.26),(-1.12,-.5),(.80,1.62)],.0062,'bronze'),'sockel':(sockel,[(-1.2,1.2),(-1.2,1.2),(-.38,.06)],.012,'fels'),'umhang':(umhang,[(-1.0,1.0),(-.4,1.1),(.04,1.88)],.012,'stoff')}
# Andere Figuren: klassen/<name>.py läuft in diesem Namensraum, darf alle Teile benutzen und setzt T neu
import os; _k=os.path.join(os.path.dirname(os.path.abspath(__file__)),'klassen',os.environ.get('FIGUR','schildwache')+'.py')
for _h in(os.path.join(os.path.dirname(_k),'_helfer.py'),): exec(compile(open(_h).read(),_h,'exec'))
if os.path.exists(_k): exec(compile(open(_k).read(),_k,'exec'))
def sauber(v,t,h): # lose Splitter und eingeschlossene Hohlräume weg, sie kosten nur Dreiecke
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k,l=connected_components(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(v),)*2),directed=False); lt=l[t[:,0]]
    vol=np.bincount(lt,np.einsum('ij,ij->i',v[t[:,0]],np.cross(v[t[:,1]],v[t[:,2]])),k); lo=np.full((k,3),1e9); hi=-lo; np.minimum.at(lo,l,v); np.maximum.at(hi,l,v); gr=(hi-lo).max(1)*h
    gut=(np.sign(vol)==np.sign(vol[np.argmax(np.abs(vol))]))&(gr>min(.035,gr.max()*.5)); t=t[gut[lt]]; u,i=np.unique(t,return_inverse=True); return v[u],i.reshape(-1,3).astype(t.dtype)
def bau(n):
    f,g,h,m=T[n]; h*=F; t=time.time(); ax=[np.arange(a,b+h,h,dtype=np.float32) for a,b in g]; X,Y,W=np.meshgrid(*ax,indexing='ij'); d=np.asarray(f(X,Y,W),np.float32); d=np.pad(d,1,constant_values=.5)
    if not(d.min()<0): return n,None,None,m,'LEER'
    v,t3,_,_=marching_cubes(d,0); v,t3=sauber(v,t3,h); from scipy.ndimage import map_coordinates as mc
    G=np.stack([mc(d,(v+e).T,order=1,mode='nearest')-mc(d,(v-e).T,order=1,mode='nearest') for e in np.eye(3)],1); l=np.linalg.norm(G,axis=1)+1e-6; N=G/l[:,None]; l=np.maximum(l/(2*h),.35); f=lambda q:mc(d,(v+N*q/h).T,order=1,mode='nearest')/l/abs(q)
    tief=np.minimum(cl(f(.028),0,1),.25+.75*cl(f(.075),0,1)); kante=cl(1+f(-.022),0,1) # Vertiefung dunkel, Kante blank
    if np.einsum('ij,ij->i',v[t3[:,0]],np.cross(v[t3[:,1]],v[t3[:,2]])).sum()>0: t3=t3[:,::-1] # je nach Fassung von skimage zeigen die Flächen nach innen oder außen; unten wird noch einmal gedreht
    a=np.stack([tief,kante],1).astype(np.float32); v=(v-1)*h+np.array([a for a,_ in g]); return n,(v.astype(np.float32),a),t3[:,::-1].astype(np.int32),m,f'{len(t3)//1000}k {time.time()-t:.1f}s'
if __name__=='__main__':
    nur=sys.argv[2].split(',') if len(sys.argv)>2 else list(T); alt=dict(np.load('teile.npz')) if len(sys.argv)>2 else {}
    with ProcessPoolExecutor(3) as P:
        for n,v,t3,m,i in P.map(bau,nur):
            print(n,i,end=' | ')
            if v is not None: alt[n+'|v'],alt[n+'|a'],alt[n+'|t'],alt[n+'|m']=v[0],v[1],t3,m
    np.savez('teile.npz',**alt); print()
