# Der Hirschkönig: Totengestalt im zerrissenen Mantel, Hirschschädel mit gewaltigem Geweih, schwarzes Eisen, Sichelstab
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

HO=V(0,-.30,2.60); HX=nor(V(0,-.90,-.44)); HS=1.55
GR,AR=V(-1.46,-.55,1.48),nor(V(-.07,-.05,1)); GL=V(1.42,-.66,1.62); SR,ER,WR=V(-.72,.02,2.02),V(-1.42,.16,1.66),GR+V(0,.18,.02); SL,EL,WL=V(.72,.02,2.02),V(1.40,.12,1.50),GL+V(-.02,.14,-.10)
def hl(x,y,z): X,Y,W=lok(x,y,z,HO,HX); return X/HS,Y/HS,W/HS # W Schnauze, Y oben
def hirsch(x,y,z): # Schädel: kantige Schnauze, riesige Höhlen, Nasenöffnung, Zähne
    X,Y,W=hl(x,y,z); a=np.abs(X); d=np.maximum(ell(X,Y,W+.02,(.235,.205,.26)),.80*a+.60*Y-.215); t=cl((W-.05)/.62,0,1); b=.185-.095*t-.030*s(t*pi); o=.115-.080*t; u=.135-.055*t; sn=np.maximum(np.maximum(a-b,np.maximum(Y-o,-Y-u)),np.maximum(.72*a+.70*(Y-o)-.72*b*.62,np.abs(W-.36)-.35)); d=su(d,sn,.03)
    d=su(d,cap(a,Y,W,(.10,.135,.03),(.215,.070,.20),.050,.036),.02); d=su(d,cap(a,Y,W,(.215,-.035,.12),(.130,-.055,.40),.036,.022),.02); d=ss(d,ell(a-.175,Y-.020,W-.155,(.088,.085,.098)),.008)
    d=ss(d,np.maximum(np.maximum(a-.060+.16*np.abs(W-.56),np.abs(W-.575)-.115),-Y+.0),.008); d=ss(d,np.maximum(a-.012,np.maximum(np.abs(W-.27)-.20,-Y+.045)),.008)
    kz=np.maximum(np.maximum(np.abs(((W/.062)%1)-.5)*.062-.010,Y+.075),np.abs(W-.40)-.26); d=ss(d,kz,.004)
    J=cap(a,Y,W,(.165,-.10,.02),(.045,-.205,.60),.038,.030); J=su(J,cap(a,Y,W,(.170,.0,-.04),(.165,-.11,.02),.040,.040),.02); J=su(J,np.maximum(cap(a,Y,W,(.140,-.120,.12),(.055,-.165,.58),.030,.026)+.018*np.abs(s(W*51)),-9),.01); return np.minimum(d,J)*HS*.92+.5*narben(x,y,z,10,3,[(-.3,.3),(-1.1,-.4),(2.3,2.9)],.2,.010,.016)
STG=[([(.17,-.12,2.84),(.42,.10,3.02),(1.05,.26,3.02),(1.45,.10,3.30)],.115,.092,5,5,.26),([(1.45,.10,3.30),(1.72,.00,3.50),(1.72,-.14,3.88),(1.44,-.22,4.34)],.092,.014,5,4,.26),([(.36,.0,2.95),(.44,-.38,2.95),(.52,-.72,3.10),(.46,-.84,3.42)],.074,.010,4,4,.24),([(.70,.16,3.02),(.66,.10,3.35),(.74,-.02,3.62),(.60,-.10,3.98)],.076,.010,4,4,.24),([(1.12,.18,3.10),(1.12,.10,3.42),(1.22,-.02,3.72),(1.08,-.12,4.16)],.078,.010,4,4,.24),([(1.58,.04,3.42),(1.86,-.02,3.44),(2.06,-.10,3.62),(2.10,-.16,3.92)],.066,.010,4,4,.24),([(.95,.22,3.02),(1.15,-.05,2.90),(1.34,-.30,2.90),(1.44,-.44,3.06)],.058,.010,4,4,.24)]
def geweih(x,y,z): d=np.minimum(wurzel(x,y,z,STG),wurzel(x,y,z,[([(-p[0],p[1],p[2]) for p in P],*q) for i,(P,*q) in enumerate(STG) if i!=3]+[([(-.70,.16,3.02),(-.66,.10,3.22),(-.72,.02,3.34),(-.70,.0,3.46)],.076,.012,4,4,.24)])); a=np.abs(x); return np.minimum(d,ell(a-.19,y+.13,z-2.86,(.155,.155,.075))+.02*np.abs(s(np.arctan2(y+.13,a-.19)*5)))
def augen(x,y,z): X,Y,W=hl(x,y,z); a=np.abs(X); return ell(a-.140,Y-.020,W-.160,(.070,.066,.074))*HS
def krone(x,y,z): # Bronzereif, Glocken an Ketten, Schulterspangen
    a=np.abs(x); X,Y,W=lok(x,y,z,(0,-.10,2.80),(0,-.12,1)); ph=np.arctan2(X,-Y); r=np.sqrt((X/.36)**2+(Y/.33)**2); e=(r-1)*.34; d=np.maximum(np.abs(e)-.034,np.abs(W)-.060); d=su(d,np.maximum(np.abs(e-.018)-.030,np.abs(np.abs(W)-.045)-.020),.005)
    for i in range(9): w=(i-4)*.52; C,S_=s(w),-c(w); d=su(d,dorn(X,Y,W,(C*.36,S_*.33,.03),(C*.45,S_*.42,.36+.10*(i%2==0)),.056),.012)
    for px,pz,py in((1.30,2.72,.14),(-1.36,2.62,.12)):
        G,Q_=np.hypot(x-px,y-py),z-pz; b=dreh(G,Q_,[(.165,-.20),(.150,-.16),(.105,-.04),(.090,.06),(.045,.12)]); b=np.maximum(b,-np.maximum(G-.115,Q_+.13)); b=np.minimum(b,np.hypot(G,Q_+.21)-.055); d=np.minimum(d,b)
    return d
def glockenkette(x,y,z):
    d=kettenzug(x,y,z,glieder([(1.30,.16,3.14),(1.30,.14,2.80)],.150),.055,.027)
    d=np.minimum(d,kettenzug(x,y,z,glieder([(-1.36,.16,3.18),(-1.36,.12,2.70)],.150),.055,.027)); return d
def ketten(x,y,z): return kettenzug(x,y,z,glieder(bez([(-.66,-.52,1.98),(-.40,-.92,1.40),(.42,-.90,1.34),(.66,-.52,1.92)],50),.180),.072,.034)
RE=lambda x,y,z:ell(x,y+.02,z-1.66,(.56,.44,.56))
def rippen(x,y,z): # Rippenpanzer aus schwarzem Eisen, Dornenschultern, Halsberge
    a=np.abs(x); e=RE(x,y,z); d=np.maximum(np.abs(e-.030)-.045,np.maximum(a-.060,y)); d=np.maximum(d,np.maximum(z-2.05,1.20-z))
    for i in range(5): W=z-1.90+.155*i+.30*a*a-.10*a; q=np.maximum(np.maximum(np.abs(e-.038)-.044,np.abs(W)-.046+.03*a),np.maximum(y-.10,a-.62)); d=su(d,q,.012)
    return np.minimum(d,schulterp(x,y,z,.72,2.06,.36,1.18))
def robe0(x,y,z): return np.minimum(rockf(x,y,z,1.62,.04,.44,.52,11,.9,.42),np.maximum(RE(x,y,z),1.3-z))-leder(x,y,z,.004)
def robe1(x,y,z): return rockf(x,y,z,1.30,.03,.44,.36,9,2.3,.16) # rot darunter
def mantel(x,y,z): t=cl((2.06-z)/2.0,0,1.1); yy=.42+.50*t**1.2-(np.abs(x)/1.2)**2*.42; return lappen(x,(y-yy)*.92,z,.74+.40*t,2.06,.06,6,1.9,((.60,.80,.10),(-.62,.62,.12),(.10,1.0,.07),(-.35,1.25,.06)))*.9
def bahn(x,y,z): R=.60+.36*(1.40-z); return np.where(y<0,lappen(x,np.hypot(x,y*1.05)-R,z,.24,1.36,.10,3,.5,((.08,.62,.05),(-.10,.92,.04))),9)*.9
def guertel(x,y,z): e=(np.sqrt((x/.555)**2+(y/.525)**2)-1)*.54; W=z-1.34; d=np.maximum(np.abs(e)-.045,np.abs(W)-.085); return su(d,np.maximum(np.abs(e-.025)-.032,np.abs(np.abs(W)-.066)-.020),.006)
def schaedelg(x,y,z): return np.minimum(np.minimum(totenkopf(x,y,z,(0,-.66,1.34),1.65),totenkopf(x,y,z,(-.42,-.60,1.12),1.30,-.5)),totenkopf(x,y,z,(.44,-.58,1.08),1.30,.55))
R_=np.random.RandomState(11)
PE=[straehne(R_,V(.46*s(w),-.36*c(w)+.05,2.18),V(s(w),-c(w),-.55),V(s(w)*.4,-c(w)*.4,1),.60+.10*(i%2),.20,.45) for i,w in enumerate(np.linspace(.70,2*pi-.70,18))]+[straehne(R_,V(.34*s(w),-.26*c(w)+.05,2.32),V(s(w),-c(w),-.18),V(s(w)*.4,-c(w)*.4,1),.44,.18,.4) for w in np.linspace(.60,2*pi-.60,13)]
def pelz(x,y,z): return np.minimum(zotten(x,y,z,PE),su(np.hypot(np.hypot(x*.86,y)-.32,z-2.2)-.13,cap(x,y,z,(0,.05,2.1),(0,-.18,2.62),.22,.16),.05))
def arme(x,y,z): # verdorrte Arme
    return wurzel(x,y,z,[([SR,SR*.6+ER*.4+V(0,.05,0),ER+V(.0,.06,.04),ER],.150,.115,5,5,.30),([ER,ER*.6+WR*.4,WR*.8+ER*.2,WR],.115,.085,5,4,.30),([SL,SL*.6+EL*.4+V(0,.05,0),EL+V(.0,.06,.04),EL],.150,.115,5,5,.30),([EL,EL*.6+WL*.4,WL*.8+EL*.2,WL],.115,.085,5,4,.30)])
def krallen(x,y,z): # linke Klaue, greifend
    d=ell(x-GL[0],y-GL[1]-.02,z-GL[2],(.150,.150,.085)); L=[]
    for dx,dy,h,l in((-.13,-.08,.02,.40),(-.045,-.15,.03,.48),(.055,-.15,.03,.46),(.14,-.07,.02,.38)): L.append(([GL+V(dx*.7,dy*.5,.0),GL+V(dx*1.9,dy*1.5-.14,.14),GL+V(dx*2.8,dy*1.6-.32,.06),GL+V(dx*2.5,dy*1.5-.30,.10-l)],.066,.010,3,2,.16))
    L.append(([GL+V(-.10,.04,.0),GL+V(-.30,.02,.10),GL+V(-.42,-.08,.0),GL+V(-.36,-.14,-.24)],.066,.010,3,2,.16)); return su(d,wurzel(x,y,z,L),.02)
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def stab(x,y,z): X,Y,W=st(x,y,z); return wurzel(X,Y,W,[]) if 0 else np.maximum(np.hypot(X,Y)-.062-.012*np.abs(s(np.arctan2(Y,X)*2.5+W*7)),np.abs(W-.02)-1.38)
def sichel(x,y,z): # breite Sichelklinge nach außen, Gegenhaken, Schädelfassung
    X,Y,W=st(x,y,z); u,w=-X,W-1.22; h1=np.hypot(u-.16,w+.36); h2=np.hypot(u-.28,w+.50); f=np.maximum(np.maximum(h1-.78,.63-h2),-u-.02); f=np.maximum(f,-(w+.80)); 
    for p,q,r in((.80,.02,.045),(.62,.22,.05)): f=np.maximum(f,r-np.hypot(u-p,w-q))
    k=.78-h1; d=np.maximum(f,np.abs(Y)-.012-.30*np.minimum(np.maximum(k,0),.16)); b=poly(-u,w,[(.0,.12),(.18,.08),(.40,.24),(.30,-.04),(.16,-.12),(.0,-.14)]); d=np.minimum(d,np.maximum(b,np.abs(Y)-.045)); g=np.maximum(np.hypot(X,Y)*np.cos(np.arctan2(Y,X)%(pi/3)-pi/6)-.100,np.abs(w+.02)-.24); d=np.minimum(d,g); d=np.minimum(d,dorn(X,Y,w,(0,0,.18),(0,0,.58),.075)); return np.minimum(d,dorn(X,Y,W,(0,0,-1.22),(0,0,-1.42),.085))*.85
armeisen,AG=bund((lambda x,y,z:schienen(x,y,z,[(ER,WR),(EL,WL)],.150),[(-1.98,1.96),(-.86,.66),(1.24,2.14)]),(lambda x,y,z:faustk(x,y,z,GR,AR,1.22),[(-1.80,-1.10),(-.94,-.14),(1.14,1.84)]),(sichel,[(-2.62,-1.00),(-.86,-.28),(.02,3.36)]))
panzer,PG=bund((rippen,[(-1.72,1.72),(-.74,.74),(1.14,3.10)]),(guertel,[(-.68,.68),(-.64,.64),(1.22,1.46)]))
T={'hirsch':(hirsch,[(-.48,.48),(-1.56,.20),(1.62,3.06)],.0085,'knochen'),'geweih':(geweih,[(-2.20,2.20),(-.94,.42),(2.62,4.40)],.0095,'knochen'),'augen':(augen,[(-.40,.40),(-.78,-.30),(2.30,2.80)],.0080,'glut'),'krone':(krone,[(-1.60,1.50),(-.66,.42),(2.34,3.34)],.0090,'bronze'),'glockenkette':(glockenkette,[(-1.50,1.44),(.0,.30),(2.58,3.34)],.0095,'silber'),'brustkette':(ketten,[(-.86,.86),(-1.04,-.34),(1.20,2.16)],.0095,'silber'),
'pelz':(pelz,[(-1.24,1.24),(-1.06,1.20),(1.34,2.84)],.0100,'fell'),'panzer':(panzer,PG,.0105,'silber'),'robe':(robe0,[(-1.10,1.10),(-1.06,1.06),(.02,2.24)],.0115,'stoff'),'unterrock':(robe1,[(-.94,.94),(-.92,.92),(.01,1.34)],.0115,'rot'),'mantel':(mantel,[(-1.26,1.26),(-.10,1.20),(.02,2.10)],.0120,'rot'),'bahn':(bahn,[(-.34,.34),(-1.24,-.42),(.06,1.40)],.0095,'rot'),
'schaedel':(schaedelg,[(-.66,.68),(-.92,-.34),(.80,1.66)],.0085,'knochen'),'arme':(arme,[(-1.70,1.68),(-.70,.40),(1.32,2.24)],.0100,'holz'),'krallen':(krallen,[(.92,1.94),(-1.32,-.40),(1.12,1.88)],.0085,'knochen'),'stab':(stab,[(-1.70,-1.24),(-.70,-.40),(.10,2.92)],.0095,'eiche'),'armeisen':(armeisen,AG,.0100,'silber'),'sockel':(lambda x,y,z:sockel(x/1.25,y/1.25,z),[(-1.5,1.5),(-1.5,1.5),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(hirsch='kopf',geweih='kopf',augen='kopf',krone='kopf',glockenkette='kopf',brustkette='rumpf',pelz='rumpf',panzer='rumpf',robe='huefte',unterrock='huefte',mantel='mantel',bahn='huefte',schaedel='huefte',arme='arm',krallen='armL',stab='armR',armeisen='arm')
GEW=dict(hirsch=1.8,geweih=2.4,augen=.1,krone=1.0,glockenkette=.35,brustkette=.7,pelz=1.6,panzer=2.6,robe=1.3,unterrock=.6,mantel=.9,bahn=.4,schaedel=.7,arme=.5,krallen=1.0,stab=.2,armeisen=1.8)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.05,2.35),'rumpf'),armR=((-.72,.02,2.02),'rumpf'),armL=((.72,.02,2.02),'rumpf'),mantel=((0,.40,2.04),'rumpf'))
def HIEB(t): # Sichel weit ausholen, mähen
    a=e(0,.40,t)-e(.40,.56,t); w=e(.40,.56,t)-e(.72,1,t)
    return {'huefte':(o3,(0,-.05*w,.06*(a+w))),'rumpf':((-7*a+10*w,0,20*a-26*w),(0,0,.0)),'kopf':((-6*a+12*w,0,-14*a+16*w),o3),'armR':((22*a-40*w,0,12*a-10*w),(0,0,.12*(a+w))),'armL':((-16*a+14*w,0,0),o3),'mantel':((3+6*w,0,0),o3)}
CLIPS=dict(Stehen=(84,lambda t:{'rumpf':((1.0*S(tau*t),0,1.2*S(tau*t)),(0,0,.012*S(tau*t))),'kopf':((2*S(tau*t),2*S(tau*t+.5),7*S(tau*t+1)),o3),'armR':((1.5*S(tau*t+.6),0,0),(0,0,.03)),'armL':((-3+3*S(tau*t+.3),0,0),o3),'mantel':((1.5+1.5*S(tau*t),0,0),o3)}),Laufen=(48,lambda t:{'huefte':((0,2.2*S(tau*t),4*S(tau*t)),(0,0,.045+.03*abs(S(tau*t)))),'rumpf':((4,1.5*S(tau*t),-7*S(tau*t)),o3),'kopf':((-3+2*S(2*tau*t),0,4*S(tau*t)),o3),'armR':((-5*S(tau*t),0,0),(0,0,.10)),'armL':((7*S(tau*t),0,0),o3),'mantel':((6+3*S(2*tau*t),0,0),o3)}))
