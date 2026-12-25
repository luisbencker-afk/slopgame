# Wurzelkoloss: wandelndes Wurzelwerk um einen Glutkern, von Eisenbändern und Ketten gehalten
pi=np.pi; V=lambda *a:np.array(a,float)
def poly(u,v,P): # Abstand zu einem geschlossenen Vieleck, innen negativ
    d=np.full(u.shape,9.,np.float32); g=np.ones(u.shape,np.float32); n=len(P)
    for i in range(n):
        a,b=P[i],P[i-1]; ex,ey=b[0]-a[0],b[1]-a[1]; wx,wy=u-a[0],v-a[1]; h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9),0,1); d=np.minimum(d,np.hypot(wx-ex*h,wy-ey*h)); A,B,C=v>=a[1],v<b[1],ex*wy>ey*wx; g=np.where((A&B&C)|(~A&~B&~C),-g,g)
    return d*g
def dreh(r,w,P): return poly(r,w,[(-.3,P[0][1])]+list(P)+[(-.3,P[-1][1])]) # Drehkörper aus Umriss (r,w)
def lok(x,y,z,p,ax,ref=(0,0,1)): # eigenes Achsenkreuz: W entlang ax, Y möglichst nach ref
    w=np.array(ax,float); w/=np.linalg.norm(w); u=np.cross(ref,w); u/=np.linalg.norm(u); v=np.cross(w,u); q=(x-p[0],y-p[1],z-p[2]); return [q[0]*e[0]+q[1]*e[1]+q[2]*e[2] for e in(u,v,w)]
def ring(phi,n,r): return ((phi/(2*pi)*n)%1-.5)*2*pi*r/n # Bogenabstand zur nächsten von n Stellen
def niete(r,w,phi,n,R,w0,k): return np.sqrt(ring(phi,n,R)**2+(w-w0)**2+(r-R)**2)-k
def leder(x,y,z,a=.006): return a*(1-np.abs(noise(x,y,z,13,41))*2.2)-a*1.2*step(.05,0,np.abs(noise(x,y,z,19,42)))+a*.4*noise(x,y,z,55,43)
def spiegel(f): return lambda x,y,z:np.minimum(f(x,y,z,1),f(x,y,z,-1))
def faustk(x,y,z,G,ax=(0,0,1),k=1.): # Faust um eine Stange entlang ax, Finger mit versetzten Gelenken
    X,Y,W=lok(x,y,z,G,ax,(0,1,0)); X,Y,W=X/k,Y/k,W/k; d=su(ell(X-.01,Y-.09,W,(.150,.105,.185)),cap(X,Y,W,(0,.10,0),(0,.20,-.01),.115,.105),.05)
    for i in range(4):
        h=(.128,.042,-.044,-.122)[i]; q=(.052,.056,.053,.044)[i]; o=(.0,-.012,-.006,.010)[i]; P=[(.115,.075,h*.95),(.150,-.045,h+.004),(.060,-.150+o,h),(-.070,-.135+o,h-.008),(-.115,-.045,h-.010)]; f=9
        for j,(a,b) in enumerate(zip(P,P[1:])): g=cap(X,Y,W,a,b,q*(1.12-.06*j),q*(.94-.05*j)); f=np.minimum(f,g) if j else g
        d=su(d,f,.008)
    return su(d,su(cap(X,Y,W,(-.12,.06,.06),(-.135,-.09,.150),.062,.056),cap(X,Y,W,(-.135,-.09,.150),(-.02,-.175,.185),.055,.042),.01),.010)*k

def bund(*L): # mehrere Teile zu einem verbinden, jedes nur in seinen Grenzen gerechnet: (Funktion, Grenzen) …
    def f(x,y,z):
        d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
        for fn,g in L:
            sl=tuple(slice(*np.searchsorted(a,q)) for a,q in zip(ax,g))
            if d[sl].size: d[sl]=np.minimum(d[sl],fn(x[sl],y[sl],z[sl]))
        return d
    return f,[(min(g[i][0] for _,g in L),max(g[i][1] for _,g in L)) for i in range(3)]
def dorn(x,y,z,p,q,r): return cap(x,y,z,p,q,r,.005)
def schulterp(x,y,z,cx,cz,til,k=1.): # kantige Blechlagen mit Dornen
    a,W=rot((np.abs(x)-cx)/k,(z-cz)/k,til); y=y/k; d=np.full(x.shape,9.,np.float32); al=2*pi/8; U=a+.03; cut=-(a+.19); G=np.hypot(U,y*.92); ph=np.arctan2(y,U)
    for i in range(3):
        lo=(ph+al/2*(i%2)+al/2)%al-al/2; g=G*np.cos(lo); m=np.abs(lo)/(al/2); H=W+.120*i+.075*m**1.6-.06; D=.034*i; P=[(.0,.365),(.10,.345),(.250,.255),(.345,.09),(.405,-.075)] if i==0 else [(.27+D,.12),(.340+D,.06),(.415+D,-.085)]
        e=linie(g,H,P); q=su(e-.022,np.hypot(g-P[-1][0],H-P[-1][1])-.034,.008); f=(al/2-np.abs(lo))*np.maximum(G,.1); q=su(q,np.maximum(e-.038,f-.016),.006); d=np.minimum(d,np.maximum(q,cut))
    for w,h,l in((-1.35,.24,.24),(-.45,.26,.34),(.45,.26,.30)): C,S_=np.cos(w),np.sin(w); d=su(d,dorn(U,y,W,(.22*C,.24*S_,h),(.42*C,.46*S_,h+l),.066),.02)
    return d*k*.92+hammer(x,y,z,.007)+narben(np.abs(x),y,z,24,17,[(.5,1.2),(-.45,.0),(1.4,2.1)],.22,.010,.018)
def schienen(x,y,z,L,R=.150): # Armschienen, sechskantig, mit Wulst und Dornen nach außen
    d=np.full(x.shape,9.,np.float32)
    for E,H in L:
        X,Y,W=lok(x,y,z,E,H-E,(0,1,.1)); n=np.linalg.norm(H-E); phi=np.arctan2(Y,X); g=np.hypot(X,Y)*np.cos(phi%(pi/3)-pi/6); t=W/n; r=R+.05*step(.75,.0,t); q=np.maximum(np.abs(g-r)-.026,np.abs(t-.42)*n-.50*n)
        for t0 in(-.03,.42,.86): q=su(q,np.maximum(np.abs(g-r-.016)-.030,np.abs(t-t0)*n-.032),.006)
        u=np.array([np.sign(H[0]),-.25,.1]); 
        for t0 in(.15,.62): p=E+(H-E)*t0; q=su(q,dorn(x,y,z,p+u*.13,p+u*.36,.058),.015)
        d=np.minimum(d,q)
    return d+hammer(x,y,z,.006)
def kettenzug(x,y,z,P,g=.062,r=.028): # große Glieder entlang einer Punktfolge
    d=np.full(x.shape,9.,np.float32); P=np.array(P,float); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for i in range(len(P)-1):
        m=(P[i]+P[i+1])/2; v=P[i+1]-P[i]; l=np.linalg.norm(v)/2; b=l+.20; sl=tuple(slice(*np.searchsorted(a,(q-b,q+b))) for a,q in zip(ax,m))
        if not d[sl].size: continue
        X,Y,W=lok(x[sl],y[sl],z[sl],m,v,(.3,1,.2)); X,Y=rot(X,Y,.75+(i%2)*pi/2); d[sl]=np.minimum(d[sl],np.hypot(np.hypot(X,np.maximum(np.abs(W)-(l+r*1.1-g+.012),0))-g,Y)-r)
    return d
def glieder(P,l): # Kurve in gleich lange Glieder teilen
    P=np.array(P,float); s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(2,int(round(s_[-1]/l))); q=np.linspace(0,s_[-1],n+1); return np.c_[[np.interp(q,s_,P[:,i]) for i in range(3)]].T
def totenkopf(x,y,z,p,k,w=0.): # Schädel mit großen Höhlen und schmalem Kiefer
    X,Y=rot(x-p[0],y-p[1],w); X,Y,W=X/k,Y/k,(z-p[2])/k; a=np.abs(X); d=ell(X,Y-.015,W-.035,(.108,.118,.098)); d=su(d,cap(a,Y,W,(.050,-.080,-.030),(.092,-.035,-.028),.024,.018),.015); d=su(d,box(X,Y+.055,W+.070,(.040,.042,.040),.02),.02); d=su(d,cap(a,Y,W,(.015,-.100,.034),(.085,-.072,.052),.020,.016),.010)
    d=ss(d,ell(a-.047,Y+.098,W-.002,(.036,.062,.033)),.006); d=ss(d,np.maximum(np.maximum(a-.016+.25*(W+.045),np.abs(W+.045)-.020),Y+.06),.005); d=np.minimum(d,np.maximum(box(X,Y+.045,W+.135,(.034,.045,.020),.012),-9)); return np.maximum(d,-np.maximum(np.maximum(np.abs(np.abs(X)-.014)-.0045,np.abs(W+.100)-.022),Y+.07))*k
def brand(x,z,L): # >0 außerhalb der Brandlöcher
    k=np.full(x.shape,9.,np.float32)
    for px,pz,q in L: k=np.minimum(k,np.hypot(x-px,(z-pz)*.8)-q+.018*s((x*1.3+z)*60)+.012*s((x-z)*85))
    return k
def wurzel(x,y,z,L,m=44,k0=.02): # verdrehte, gefurchte Stränge: (Punkte, r Anfang, r Ende, Furchen, Drall, Furchentiefe)
    d=np.full(x.shape,9.,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for pts,r0,r1,n,tw,ti in L:
        B=bez(pts,m); tt=np.linspace(0,1,m); R=r0+(r1-r0)*tt**1.15; M=max(r0,r1)*1.3+.05; I=tuple(slice(*np.searchsorted(a,(lo,hi))) for a,lo,hi in zip(ax,B.min(0)-M,B.max(0)+M))
        if min(i.stop-i.start for i in I)<2: continue
        X=np.stack([x[I],y[I],z[I]],-1); D=np.full(X.shape[:3],9.,np.float32); J=np.zeros(X.shape[:3],int)
        for i in range(m-1):
            v=B[i+1]-B[i]; h=cl(((X-B[i])@v)/(v@v),0,1); q=np.sqrt(((X-B[i]-h[...,None]*v)**2).sum(-1))-(R[i]+(R[i+1]-R[i])*h); e=q<D; D=np.where(e,q,D); J=np.where(e,i,J)
        Tg=np.gradient(B,axis=0); Tg/=np.linalg.norm(Tg,axis=1,keepdims=True); N1=np.cross(Tg,V(.31,.22,.93)); N1/=np.linalg.norm(N1,axis=1,keepdims=True)+1e-6; N2=np.cross(Tg,N1); o=X-B[J]; ph=np.arctan2((o*N2[J]).sum(-1),(o*N1[J]).sum(-1)); f=np.abs(s(ph*n/2+tt[J]*tw+.5*s(tt[J]*tw*2.3+n))); D=D+ti*R[J]*((1-f)**1.4-.25); d[I]=su(d[I],D,k0)
    return d
def lappen(X,Y,W,w,zo,zu,n,seed,L=()): # hängende, zerrissene Stoffbahn; Y = Dicke
    t=cl((zo-W)/(zo-zu),0,1.1); yy=.055*s(X/w*4.2+seed+.8*s(W*3+seed))*(.35+t); za=np.abs(((X/w*n*.5+seed*.37)%1)-.5)*2; lo=zu+(zo-zu)*(.36*za**2.2+.13*np.abs(s(seed*2+X/w*4.3))); d=np.maximum(np.maximum((np.abs(Y-yy)-.030)*.72,(np.abs(X)-w+.022*s(W*15+seed))*.8),np.maximum(W-zo,(lo-W)*.5)); return np.maximum(d,-brand(X,W,L)*.6) if L else d
def rockf(x,y,z,zo,zu,R0,dR,n,seed,riss=.35,dick=.036): # Rock oder Robe mit tiefen Falten und Rissen
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.05); t=cl((zo-z)/(zo-zu),0,1.08); f=np.abs(s(th*n/2+.8*s(th*2+seed)+.4*s(z*4))); R=R0+dR*t**.9-(.03+.13*t)*(1-f)**1.35; za=np.abs(((th*n/(4*pi)*1.0+seed*.31)%1)-.5)*2; lo=zu+(zo-zu)*riss*za**2.4+.06*np.abs(s(th*5.0+seed)); return np.maximum(np.maximum((np.abs(r-R)-dick)*.6,z-zo),(lo-z)*.6)
def aug(x,y,z,p,r,w): # böses Auge, gespiegelt; r = Halbachsen, w = Neigung
    a=np.abs(x)-p[0]; return np.maximum(ell(a,y-p[1],z-p[2]-a*w,r),(z-p[2]-a*w)-r[2]*.55)

def beide(L): return L # Felder rechnen mit |x|, die Listen gelten also für beide Seiten
KO=V(0,-.62,2.16)
STAMM=[([(.34*s(w),.02-.30*c(w),.78),(.74*s(w+.25),-.02-.52*c(w+.25),1.15),(.80*s(w-.2),-.02-.58*c(w-.2),1.62),(.55*s(w+.1),.10-.36*c(w+.1),2.18)],.135,.115,5,7+i%3,.34) for i,w in enumerate((-2.75,-2.1,-1.5,-1.02,-.66,.62,1.0,1.5,2.1,2.75))]+[([(-.70,-.20,1.80),(-.25,-.66,1.62),(.10,-.66,1.30),(.62,-.22,1.02)],.095,.060,5,9,.34),([(.60,-.30,1.75),(.30,-.62,1.55),(.12,-.62,1.25),(-.30,-.34,.95)],.070,.050,5,9,.34)]
NACKEN=[([(.0,.05,2.10),(.45,.10,2.42),(.90,.05,2.20),(1.02,.0,1.72)],.27,.20,6,5,.30),([(.10,-.30,2.02),(.50,-.38,2.22),(.85,-.25,2.0),(1.05,-.05,1.65)],.16,.12,5,8,.34)]
def stamm(x,y,z): return su(wurzel(x,y,z,STAMM),wurzel(np.abs(x),y,z,[]) if 0 else nacken(x,y,z),.03)
def nacken(x,y,z): return spieg(x,y,z,NACKEN)
def spieg(x,y,z,L): # dieselben Stränge links und rechts
    return np.minimum(wurzel(x,y,z,L),wurzel(x,y,z,[([(-p[0],p[1],p[2]) for p in P],*q) for P,*q in L]))
def innen(x,y,z): # dunkles Holz: Rückwand, abgebrochene Äste
    d=np.maximum(ell(x,y-.06,z-1.45,(.60,.46,.66)),-(y+.02)); A=[([(-.30,.20,2.3),(-.45,.42,2.75),(-.95,.40,2.95),(-.88,.30,3.55)],.125,.012,5,6,.32),([(-.62,.40,2.86),(-.85,.55,3.0),(-1.20,.50,3.05),(-1.42,.42,3.32)],.070,.008,4,5,.3),([(.25,.22,2.3),(.30,.50,2.8),(.62,.55,2.98),(.55,.45,3.40)],.115,.012,5,6,.32),([(.75,.15,2.28),(1.0,.35,2.55),(1.32,.35,2.62),(1.42,.30,3.02)],.095,.010,4,6,.32),([(-.80,.15,2.25),(-1.10,.30,2.40),(-1.45,.30,2.42),(-1.60,.22,2.72)],.085,.010,4,6,.32),([(.40,.50,2.88),(.30,.65,3.05),(.12,.62,3.20),(.06,.55,3.42)],.060,.008,4,5,.3)]
    return np.minimum(d,wurzel(x,y,z,A))
def kern(x,y,z): # Glut hinter den Wurzeln
    n=np.abs(noise(x,y,z,7,3)); return ell(x,y+.06,z-1.42,(.60,.44,.60))-.05*n*2+.03
def kopf(x,y,z): # Fratze aus Holz: Brauenwulst, tiefe Höhlen, gesplittertes Maul
    X,Y,W=x,y-KO[1],z-KO[2]; Y,W=rot(Y,W,-.10); a=np.abs(X); g=np.maximum(a,.80*a-.62*Y-.02); d=np.maximum(np.maximum(ell(X,Y-.06,W,(.47,.42,.50)),.62*a-.80*Y-.345),.35*W*np.sign(W)-.70*Y-.36); f=np.abs(s(a*17+1.3*s(W*6)+W*3)); d=d+.030*(1-f)**1.5
    d=su(d,cap(a,Y,W,(.03,-.40,.045),(.40,-.20,.27),.095,.060)+.016*np.abs(s(a*22+W*9)),.02); d=ss(d,ell(a-.195,Y+.36,W-.010-.35*(a-.195),(.165,.22,.115)),.012); d=su(d,cap(X,Y,W,(0,-.36,.10),(0,-.47,-.10),.05,.085),.03); d=ss(d,ell(a-.045,Y+.52,W+.125,(.022,.06,.030)),.008)
    m=np.maximum(np.abs(W+.265+.16*a*a-.045*np.abs(((a/.115)%1)-.5)*2)-.085,a-.335); d=ss(d,np.maximum(m,Y+.12),.012); d=su(d,cap(a,Y,W,(.36,-.16,-.05),(.33,-.20,-.36),.09,.08),.05); d=ss(d,cap(X,Y,W,(.10,-.55,.40),(-.02,-.40,.16),.020),.01)
    return np.minimum(d,spieg(X,Y,W,[([(.32,.0,.30),(.52,-.05,.52),(.80,-.10,.50),(.82,-.22,.86)],.090,.008,4,6,.3),([(.33,-.12,-.36),(.50,-.42,-.42),(.52,-.66,-.22),(.40,-.72,.04)],.080,.008,4,5,.25)]))
def glutaugen(x,y,z): X,Y,W=x,y-KO[1],z-KO[2]; Y,W=rot(Y,W,-.10); a=np.abs(X); return np.maximum(ell(a-.195,Y+.235,W-.010-.35*(a-.195),(.145,.085,.100)),W-.065-.35*(a-.195))
def maulglut(x,y,z): X,Y,W=x,y-KO[1],z-KO[2]; Y,W=rot(Y,W,-.10); return ell(X,Y+.12,W+.29,(.32,.14,.13))
def zaehne(x,y,z):
    X,Y,W=x,y-KO[1],z-KO[2]; Y,W=rot(Y,W,-.10); d=np.full(x.shape,9.,np.float32)
    for px,sg,l in((-.26,1,.15),(-.15,1,.20),(-.04,1,.15),(.09,1,.21),(.21,1,.16),(-.20,-1,.18),(-.09,-1,.14),(.03,-1,.20),(.15,-1,.15),(.27,-1,.16)): q=-.36+px*px*1.4; w0=-.265-.16*px*px; d=np.minimum(d,cap(X,Y,W,(px,q,w0+sg*.095),(px*.96,q-.03,w0+sg*.095-sg*l),.042,.006))
    return d
AR1=[([(.92,.0,2.0),(1.50,.10,1.85),(1.62,.02,1.35),(1.42,-.30,.92)],.24,.16,6,6,.30),([(1.40,-.28,1.02),(1.38,-.38,.85),(1.36,-.46,.72),(1.34,-.50,.62)],.21,.23,6,2,.26)]
FI=[([(1.18,-.52,.66),(1.02,-.80,.62),(.98,-1.00,.36),(1.06,-.98,.09)],.105,.014,4,4,.28),([(1.32,-.60,.62),(1.26,-.98,.62),(1.26,-1.16,.34),(1.30,-1.10,.08)],.110,.014,4,4,.28),([(1.48,-.56,.62),(1.62,-.88,.60),(1.66,-1.02,.34),(1.62,-.96,.08)],.105,.014,4,4,.28),([(1.52,-.40,.66),(1.80,-.42,.60),(1.86,-.52,.34),(1.80,-.56,.10)],.090,.014,4,4,.28)]
AR2=[([(1.0,-.18,2.02),(1.62,-.28,1.86),(1.36,-.06,1.40),(1.56,-.46,.82)],.115,.085,5,7,.34),([(.98,.18,1.95),(1.42,.40,1.78),(1.78,.12,1.32),(1.26,-.22,.86)],.115,.085,5,7,.34)]
def arme(x,y,z): return su(spieg(x,y,z,AR1),spieg(x,y,z,FI),.04)
def arme2(x,y,z): return spieg(x,y,z,AR2)
BE1=[([(.34,.05,1.02),(.50,.0,.75),(.52,-.05,.45),(.50,-.08,.14)],.26,.27,6,4,.28)]+[([(.50+.10*s(w),-.06-.10*c(w),.30),(.50+.26*s(w),-.06-.28*c(w),.24),(.50+.38*s(w),-.06-.42*c(w),.12),(.50+.52*s(w),-.06-.56*c(w),.055)],.115,.030,4,3,.28) for w in(-.75,-.05,.65,1.5,2.5,3.7)]
def beine(x,y,z): return np.maximum(spieg(x,y,z,BE1),-z)
def eisen(x,y,z): # zwei gesprengte Eisenbänder mit Dornen, Kette quer
    d=np.full(x.shape,9.,np.float32)
    for z0,a,b,nk in((1.02,.76,.66,.18),(1.93,.90,.66,-.16)):
        W=z-z0-nk*x; e=(np.sqrt((x/a)**2+((y-.0)/b)**2)-1)*min(a,b)*1.05; q=np.maximum(np.abs(e)-.042,np.abs(W)-.095); q=su(q,np.maximum(np.abs(e-.022)-.036,np.abs(np.abs(W)-.078)-.024),.006)
        if z0>1.5: q=np.maximum(q,-np.maximum(np.abs(x)-.62,y))
        for i in range(10):
            w=i*2*pi/10+.3; C,S_=np.sin(w),-np.cos(w)
            if z0>1.5 and S_<0 and abs(C*a)<.70: continue
            q=su(q,dorn(x,y,z,(C*a,S_*b,z0+nk*C*a),(C*(a+.27),S_*(b+.27),z0+nk*C*a+.05),.070),.012)
        d=np.minimum(d,q)
    return np.minimum(d,kettenzug(x,y,z,glieder(bez([(-.86,-.34,1.30),(-.50,-.98,.98),(.30,-1.0,.86),(.84,-.30,1.16)],50),.185),.075,.035))
def armeisen(x,y,z): # Schellen mit Dornen, abgerissene Ketten
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    X,Y,W=lok(a,y,z,(1.50,-.17,1.13),(-.40,-.60,-.75)); r=np.hypot(X,Y); q=np.maximum(np.abs(r-.255)-.040,np.abs(W)-.110); q=su(q,np.maximum(np.abs(r-.280)-.036,np.abs(np.abs(W)-.088)-.026),.006); ph=np.arctan2(Y,X)
    for i in range(6): w=i*pi/3; q=su(q,dorn(X,Y,W,(.26*c(w),.26*s(w),0),(.52*c(w),.52*s(w),0),.070),.012)
    d=np.minimum(d,q); return np.minimum(d,np.minimum(kettenzug(x,y,z,glieder([(1.76,-.24,1.10),(1.88,-.26,.62)],.175),.070,.034),kettenzug(x,y,z,glieder([(-1.74,-.26,1.12),(-1.92,-.28,.74)],.175),.070,.034)))
def schaedelw(x,y,z): # verschluckte Schädel
    d=np.full(x.shape,9.,np.float32)
    for p,k,w in(((.60,-.60,1.50),1.75,.55),((-.56,-.64,1.12),1.60,-.45),((.98,-.36,2.20),1.55,.6)): d=np.minimum(d,totenkopf(x,y,z,p,k,w))
    return d
R_=np.random.RandomState(7)
MO=[straehne(R_,V(sg*(.30+.62*u),-.12-.20*s(u*3)+.10*(j-1),2.50-.36*u),V(sg*.5,-.7+.6*j,-.7),V(0,-.2,1),.30,.23,.45) for sg in(-1,1) for u in(.0,.35,.7,1.0) for j in(0,1)]
def moos(x,y,z): return zotten(x,y,z,MO)
def lumpen(x,y,z): # rote Fetzen erbeuteter Fahnen
    d=np.where(y<0,lappen(x+.02,np.hypot(x,y*1.12)-(.80+.10*(1.0-z)),z,.32,1.00,.14,3,.6,((.10,.52,.05),)),9)
    return d
T={'stamm':(stamm,[(-1.42,1.42),(-.86,.80),(.60,2.74)],.0105,'eiche'),'innen':(innen,[(-1.74,1.56),(-.10,.86),(.78,3.60)],.0110,'holz'),'kern':(kern,[(-.68,.68),(-.62,.48),(.76,2.10)],.0110,'glut'),'kopf':(kopf,[(-1.06,1.06),(-1.50,-.04),(1.52,3.12)],.0095,'eiche'),'augen':(glutaugen,[(-.40,.40),(-1.06,-.50),(1.96,2.40)],.0085,'glut'),'maul':(maulglut,[(-.40,.40),(-1.02,-.50),(1.66,2.10)],.0095,'glut'),'zaehne':(zaehne,[(-.36,.36),(-1.14,-.74),(1.62,2.16)],.0080,'knochen'),
'arme':(arme,[(-2.02,2.02),(-1.32,.46),(.02,2.34)],.0110,'eiche'),'arme2':(arme2,[(-1.92,1.92),(-.70,.60),(.62,2.24)],.0100,'holz'),'beine':(beine,[(-1.14,1.14),(-.76,.68),(-.01,1.36)],.0110,'eiche'),'eisen':(eisen,[(-1.24,1.24),(-1.14,.98),(.76,2.24)],.0100,'silber'),'armeisen':(armeisen,[(-2.10,2.10),(-.72,.44),(.50,2.16)],.0100,'silber'),
'schaedel':(schaedelw,[(-.86,1.26),(-1.0,-.10),(.78,2.46)],.0095,'knochen'),'moos':(moos,[(-1.46,1.46),(-.92,.62),(1.62,2.78)],.0100,'gruen'),'lumpen':(lumpen,[(-.44,.44),(-1.06,-.50),(.08,1.04)],.0100,'rot'),'sockel':(lambda x,y,z:sockel(x/1.45,y/1.45,z),[(-1.75,1.75),(-1.75,1.75),(-.38,.06)],.015,'fels')}
# --- BLENDER ---
AN=dict(stamm='rumpf',innen='rumpf',kern='rumpf',kopf='kopf',augen='kopf',maul='kopf',zaehne='kopf',arme='arm',arme2='arm',beine='bein',eisen='rumpf',armeisen='arm',schaedel='rumpf',moos='rumpf',lumpen='rumpf')
GEW=dict(stamm=2.4,innen=1.1,kern=.4,kopf=2.0,augen=.3,maul=.1,zaehne=.4,arme=2.4,arme2=.8,beine=1.6,eisen=1.5,armeisen=1.2,schaedel=.7,moos=1.0,lumpen=.6)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.26,2.15),'rumpf'),armR=((-.98,.0,2.0),'rumpf'),armL=((.98,.0,2.0),'rumpf'),beinR=((-.40,.02,.95),'huefte'),beinL=((.40,.02,.95),'huefte'))
def schritt(t,A,mehr,v=.95,l=.62): # Gang ohne Durchtauchen: Fuß wird um den Betrag angehoben, den Spitze oder Ferse sinken würde
    a=A*S(tau*t); q=math.radians(abs(a)); h=l*math.sin(q)-v*(1-math.cos(q))+.01; P={'beinR':((a,0,0),(0,0,h+.05*max(0,math.cos(tau*t)))),'beinL':((-a,0,0),(0,0,h+.05*max(0,-math.cos(tau*t))))}; P.update(mehr); return P
def HIEB(t): # beide Arme hochreißen, auf den Boden schmettern
    a=e(0,.42,t)-e(.42,.56,t); w=e(.42,.56,t)-e(.72,1,t)
    return {'huefte':(o3,(0,.04*a-.05*w,0)),'rumpf':((-12*a+7*w,0,0),(0,0,.05*w)),'kopf':((10*a-6*w,0,0),o3),'armR':((-105*a-14*w,0,0),(0,0,.10*w)),'armL':((-98*a-14*w,0,0),(0,0,.10*w))}
CLIPS=dict(Stehen=(80,lambda t:{'rumpf':((1.2*S(tau*t),0,1.2*S(tau*t)),(0,0,.012+.012*S(tau*t))),'kopf':((-1.5*S(tau*t),0,7*S(tau*t+1)),o3),'armR':((-3+2*S(tau*t+.6),0,0),(0,0,.05)),'armL':((-3+2*S(tau*t+.3),0,0),(0,0,.05))}),Laufen=(44,lambda t:schritt(t,15,{'huefte':(o3,(0,0,.02+.02*abs(S(tau*t)))),'rumpf':((1,4*S(tau*t),-5*S(tau*t)),(0,0,.05)),'kopf':((0,-3*S(tau*t),5*S(tau*t)),o3),'armR':((-9-9*S(tau*t),0,0),(0,0,.14)),'armL':((-9+9*S(tau*t),0,0),(0,0,.14))},l=.66)))
