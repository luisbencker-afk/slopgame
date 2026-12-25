# Helfer für die Heere aus Winter, Sumpf und Ruinen, zum größten Teil aus koenig.py. Eine Figur holt sie mit: exec(open(os.path.join(os.path.dirname(_k),"_gestalt.py")).read())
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

def kristall(x,y,z,p,q,r,n=6,sp=.42,ref=(.2,1,.1)): # kantiger Eiszapfen oder Kristall von p nach q; die Spitze nimmt den Anteil sp ein
    p,q=np.array(p,float),np.array(q,float); l=np.linalg.norm(q-p); X,Y,W=lok(x,y,z,p,q-p,ref); al=2*pi/n; h=np.arctan2(Y,X); g=np.hypot(X,Y)*np.cos((h+al/2)%al-al/2); t=W/l; R=r*(.86+.30*cl(t/(1-sp),0,1))*cl((1.0-t)/sp,0,1); return np.maximum((g-R)*.86,-W-.02)
def kranz(x,y,z,L,**k): # viele Kristalle, jeder nur in seinem Fenster: (p, q, r) …
    d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for p,q,r in L:
        lo,hi=np.minimum(p,q)-r*1.4-.04,np.maximum(p,q)+r*1.4+.04; I=tuple(slice(*np.searchsorted(a,(u,o))) for a,u,o in zip(ax,lo,hi))
        if min(i.stop-i.start for i in I)>1: d[I]=np.minimum(d[I],kristall(x[I],y[I],z[I],p,q,r,**k))
    return d
def klaue(x,y,z,G,sg=1,k=1.,ab=0.): # offene, greifende Hand mit langen Fingern; sg=1 links
    d=ell(x-G[0],y-G[1]-.02,z-G[2],(.150*k,.150*k,.085*k)); L=[]
    for dx,dy,l in((-.13,-.08,.40),(-.045,-.15,.48),(.055,-.15,.46),(.14,-.07,.38)): dx*=sg; L.append(([G+V(dx*.7,dy*.5,.0)*k,G+V(dx*1.9,dy*1.5-.14,.14-ab)*k,G+V(dx*2.8,dy*1.6-.32,.06-ab)*k,G+V(dx*2.5,dy*1.5-.30,.10-l-ab)*k],.066*k,.012,3,2,.16))
    L.append(([G+V(-.10*sg,.04,.0)*k,G+V(-.30*sg,.02,.10)*k,G+V(-.42*sg,-.08,.0)*k,G+V(-.36*sg,-.14,-.24)*k],.066*k,.012,3,2,.16)); return su(d,wurzel(x,y,z,L),.02)
def quader(x,y,z,p,b,ax=(0,0,1),ref=(0,1,0),seed=0,r=.03,riss=.012): # behauener Stein: gebrochene Kanten, Risse
    X,Y,W=lok(x,y,z,p,ax,ref); d=box(X,Y,W,b,r); a=np.abs(np.array(b)); d=np.maximum(d,(np.abs(X)/a[0]+np.abs(Y)/a[1]+np.abs(W)/a[2]-2.42)*a.min()*.62); return d+.014*np.abs(noise(X,Y,W,9,seed))*2+riss*step(.05,0,np.abs(noise(X,Y,W,5,seed+7)))
