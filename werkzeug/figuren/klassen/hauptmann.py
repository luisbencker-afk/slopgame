# Der Eiserne Hauptmann: Heerführer in schwarzem Eisen, Halbmond am Helm, Henkersaxt, Kriegsfahne, erbeutete Helme an der Kette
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

GR,AR=V(-1.42,-.52,1.16),nor(V(-.12,-.06,1)); GL=V(1.36,-.52,1.20); SR,ER,WR=V(-.78,.02,1.72),V(-1.44,.10,1.40),GR+V(0,.18,.02); SL,EL,WL=V(.78,.02,1.72),V(1.42,.10,1.42),GL+V(0,.18,.02); HK=V(0,-.08,2.26)
def helmform(x,y,z): Y,W=y-HK[1],z-HK[2]; ph=np.arctan2(x,-Y); g=np.hypot(x*1.02,Y*.93)*np.cos(ph%(pi/4)-pi/8); return Y,W,g,dreh(g,W,[(.33,-.50),(.41,-.34),(.425,.04),(.395,.17),(.26,.40),(.08,.49)])
def helmh(x,y,z): # achtkantiger Topfhelm mit Sehschlitz, Brauenplatte und Zahngitter
    Y,W,g,d=helmform(x,y,z); a=np.abs(x); e=d; ez=W-(-.075+.40*(a-.18)); v=Y<-.05
    d=su(d,np.maximum(np.maximum(np.abs(e-.030)-.045,np.abs(ez-.135)-.055),Y+.02),.008); d=np.where(v,ss(d,np.maximum(np.maximum(np.abs(ez)-.072,np.abs(a-.205)-.150),np.maximum(Y+.10,-e-.16)),.008),d)
    d=su(d,np.maximum(np.maximum(a-.040-.05*step(-.1,-.5,W),e-.060),np.maximum(W-.10,Y)),.010)
    for i in range(3): d=np.where(v,ss(d,np.maximum(np.maximum(np.abs(a-.105-i*.080)-.024,np.abs(W+.315-.02*i)-.105),-e-.10),.006),d)
    for w0,h in((.075,.0),(-.47,.04)): d=su(d,np.maximum(np.maximum(np.abs(e-.018)-.040,np.abs(W-w0)-.045),np.where(w0>0,-Y-.18,-9)),.006)
    for i in range(4): d=su(d,np.maximum(np.abs(np.abs(ring(np.arctan2(x,-Y),8,1)*np.maximum(g,.08))*1.0)-.026,np.maximum(np.abs(e-.012)-.030,.10-W)),.006)
    return d+narben(x,y,z,14,5,[(-.4,.4),(-.6,-.35),(1.9,2.6)],.24,.010,.020)
def augen(x,y,z): return aug(x,y,z,(.205,-.345,2.182),(.150,.080,.075),.40)
def mond(x,y,z): # aufrechter Halbmond, Dorn, Schädel auf der Brust, Beschläge
    Y,W,g,e=helmform(x,y,z); Y2=y+.10; h1=np.hypot(x,W-.86); h2=np.hypot(x,W-1.05); d=np.maximum(np.maximum(h1-.66,.59-h2),np.abs(Y2)-.050-.10*np.maximum(.10-np.minimum(.66-h1,h2-.59),0)); d=su(d,np.maximum(np.maximum(np.abs(h1-.575)-.022,.62-h2),np.abs(Y2)-.075),.006); d=su(d,dorn(x,Y2,W,(0,0,.30),(0,-.02,.86),.085),.02); return np.minimum(d,np.maximum(np.maximum(np.abs(e-.030)-.050,np.abs(W-.27)-.050),-9))
BE=lambda x,y,z:np.maximum(ell(x,y+.02,z-1.46,(.68,.52,.54)),.50*np.abs(x)-.87*(y+.02)-.470)
def brust(x,y,z): # Harnisch mit Grat, darunter drei Bauchreifen
    a=np.abs(x); e=BE(x,y,z); W=z-1.46; k=np.minimum(np.minimum(.60-a,.36-W),W+.10-.18*a); q=np.maximum(np.abs(e-.02)-.040,-k); q=su(q,np.maximum(np.maximum(np.abs(e-.040)-.040,np.abs(k-.028)-.026),-k),.008); q=su(q,np.maximum(np.maximum(np.abs(e-.045)-.045,np.abs(a-.30*step(.1,.36,W)-0)-.024),-k),.010)
    for i in range(2): w=W+.155+.13*i-.17*a; q=np.minimum(q,np.maximum(np.maximum(np.abs(e-.030+.30*w)-.034,np.abs(w)-.070),a-.60))
    return np.where(y<.12,q,np.maximum(np.abs(e)-.03,np.abs(W)-.34))*.9+narben(x,y,z,16,37,[(-.55,.55),(-.65,-.35),(1.2,1.8)],.28,.011,.020)
def bronze(x,y,z): # Schädel auf der Brust, Gürtelschloss, Fahnenspitze
    d=totenkopf(x,y,z,(0,-.60,1.56),1.75); X,W=x,z-1.10; Y=y+.68; r=np.hypot(X,W); g=r*np.cos(np.arctan2(W,X)%(pi/4)-pi/8); q=np.maximum(np.abs(Y)-.05,g-.175); q=ss(q,np.maximum(g-.135,Y+.02),.006); q=np.minimum(q,np.maximum(np.maximum(np.hypot(X,W-.01)-.110,.085-np.hypot(X,W-.050)),np.abs(Y+.02)-.05)); return np.minimum(d,q)
def fahnenzier(x,y,z): X,Y,W=lok(x,y,z,FA0,FAX); d=dreh(np.hypot(X,Y),W,[(.03,2.52),(.085,2.58),(.075,2.68),(.03,2.72)]); q=np.maximum(np.maximum(np.abs(X)+.36*np.abs(W-2.90)-.115+.10*np.maximum(W-2.90,0),np.abs(Y)-.035),np.abs(W-2.92)-.24); return np.minimum(d,q*.8)
def guertel(x,y,z): e=(np.sqrt((x/.69)**2+(y/.62)**2)-1)*.65; W=z-1.10; d=np.maximum(np.abs(e)-.045,np.abs(W)-.100); return su(d,np.maximum(np.abs(e-.025)-.034,np.abs(np.abs(W)-.080)-.022),.006)-leder(x,y,z,.005)
def tassetten(x,y,z): # sechs schwere Hüftplatten in zwei Lagen
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.05); d=np.full(x.shape,9.,np.float32); a=np.abs(th)
    for i,(t0,l,w0) in enumerate(((.66,.62,.27),(1.40,.58,.29),(2.15,.56,.29))):
        for j in(0,1):
            zo=1.08-.24*j; zu=zo-l*.62; R=.66+.30*(1.08-z)+.030*(1-j)+.02; w=(a-t0)*R; b=w0-.03*j*-1; e=r-R+.05*(np.abs(w)/b)**2; k=np.minimum(np.minimum(b-np.abs(w),zo-z),(z-zu-.45*np.abs(w))*.9); p=np.maximum(np.abs(e)-.030,-k); p=su(p,np.maximum(np.maximum(np.abs(e-.018)-.036,np.abs(k-.030)-.026),-k),.006); p=su(p,np.maximum(np.maximum(np.abs(e-.022)-.036,np.abs(w)-.022),-k),.010); d=np.minimum(d,p)
    return d*.9+narben(x,y,z,22,7,[(-.9,.9),(-.95,-.4),(.5,1.05)],.25,.010,.018)
def rock(x,y,z): return rockf(x,y,z,1.10,.30,.60,.26,9,.4,.30)-leder(x,y,z,.005)
def bahn(x,y,z): # roter Waffenrock
    R=.72+.30*(1.10-z); return np.where(y<0,lappen(x,np.hypot(x,y*1.05)-R,z,.23,1.10,.20,3,1.2,((.09,.55,.045),)),9)*.9
def umhang(x,y,z): # zerrissener Mantel
    t=cl((1.98-z)/1.8,0,1.1); yy=.50+.46*t**.8-(np.abs(x)/1.2)**2*.30; return lappen(x,(y-yy)*.92,z,.78+.36*t,1.98,.10,5,.7,((.55,.75,.09),(-.70,.55,.11),(-.25,.95,.06)))*.9
FA0=V(.80,.52,1.20); FAX=nor(V(.12,.06,1))
def fahne(x,y,z): X,Y,W=lok(x,y,z,FA0,FAX); return lappen(X-.10,Y+.10,W,.50,2.36,1.02,3,2.1,((-.18,1.62,.07),(.22,1.85,.05)))
def stangen(x,y,z): X,Y,W=lok(x,y,z,FA0,FAX); r=np.hypot(X,Y)*np.cos(np.arctan2(Y,X)%(pi/3)-pi/6); d=np.maximum(r-.050,np.abs(W-1.2)-1.40); return np.minimum(d,np.maximum(np.hypot(Y+.07,W-2.36)-.048,np.abs(X-.10)-.60))
def axs(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def stiel(x,y,z): X,Y,W=axs(x,y,z); r=np.hypot(X,Y)*np.cos(np.arctan2(Y,X)%(pi/4)-pi/8); return np.maximum(r-.066-.012*step(.05,0,np.abs(((W/.34)%1)-.5)*.34),np.abs(W-.40)-1.40)
def axt(x,y,z): # einseitige Henkersaxt, schartig, mit Haken und Dorn
    X,Y,W=axs(x,y,z); u,w=-X,W-1.34; P=[(.0,.17),(.22,.20),(.40,.44),(.56,.70),(.72,.40),(.80,.06),(.77,-.30),(.64,-.66),(.46,-.98),(.38,-.56),(.22,-.24),(.0,-.17)]; f=poly(u,w,P)
    for p,q,r in((.80,.24,.055),(.74,-.42,.070),(.60,.66,.04)): f=np.maximum(f,r-np.hypot(u-p,w-q))
    d=np.maximum(f,np.abs(Y)-.080*cl(1.12-u/.80,0,1)-.006); d=su(d,np.maximum(np.maximum(np.abs(f+.17)-.022,.02-u),np.abs(Y)-.085*cl(1.2-u/.80,0,1)),.008); d=np.maximum(d,.075-np.hypot(u-.30,w+.02))
    b=poly(-u,w,[(.0,.14),(.20,.11),(.50,.16),(.34,-.02),(.18,-.10),(.0,-.14)]); d=np.minimum(d,np.maximum(b,np.abs(Y)-.075*cl(1.1+u/.5,0,1)-.005)); g=np.maximum(np.maximum(np.abs(X),np.abs(Y))-.115,np.abs(w)-.21); d=np.minimum(d,g); d=np.minimum(d,dorn(X,Y,w,(0,0,.18),(0,0,.66),.080)); d=np.minimum(d,np.maximum(np.hypot(X,Y)-.10,np.abs(W+.94)-.08)); return np.minimum(d,dorn(X,Y,W,(0,0,-.98),(0,0,-1.12),.07))*.85+narben(u*1.0,Y,w,16,3,[(.1,.7),(-.08,.08),(-.7,.5)],.3,.010,.012)
def trophaeen(x,y,z): # zwei erbeutete Helme an der Kette
    k=.62; d=np.full(x.shape,9.,np.float32)
    for p,w in(((1.30,-.56,.60),.35),((1.70,-.40,.80),-.7)): X,Y=rot((x-p[0])/k,(y-p[1])/k,w); d=np.minimum(d,helm(X,Y,(z-p[2])/k+Z)*k)
    d=np.minimum(d,kettenzug(x,y,z,glieder([GL+V(0,0,.30),GL+V(0,0,-.32)],.155))); return np.minimum(d,kettenzug(x,y,z,glieder([GL+V(.02,0,-.10),(1.62,-.42,1.06)],.150)))
def faeuste(x,y,z): # Panzerfäuste
    d=np.minimum(faustk(x,y,z,GR,AR,1.32),faustk(x,y,z,GL,(0,0,1),1.32))
    for G,A_ in((GR,AR),(GL,V(0,0,1))): X,Y,W=lok(x,y,z,G,A_,(0,1,0)); d=np.minimum(d,np.maximum(np.abs(box(X-.02,Y-.13,W,(.17,.13,.24),.05))-.020,-Y+.02))
    return d
def aermel(x,y,z): return np.minimum(np.minimum(cap(x,y,z,SR,ER,.21,.18),cap(x,y,z,ER,WR,.17,.13)),np.minimum(cap(x,y,z,SL,EL,.21,.18),cap(x,y,z,EL,WL,.17,.13)))-.014*np.abs(s((z*1.2-y*.6+np.abs(x))*26))
R_=np.random.RandomState(4)
PELZ=[straehne(R_,V(.50*s(w),-.40*c(w)+.04,2.02),V(s(w),-c(w),-.42),V(s(w)*.4,-c(w)*.4,1),.46+.08*(i%2),.19,.45) for i,w in enumerate(np.linspace(.62,2*pi-.62,17))]+[straehne(R_,V(.40*s(w),-.33*c(w)+.02,2.10),V(s(w),-c(w),-.10),V(s(w)*.4,-c(w)*.4,1),.38,.18,.4) for w in np.linspace(.75,2*pi-.75,13)]
def pelz(x,y,z): return np.minimum(zotten(x,y,z,PELZ),np.hypot(np.hypot(x*.86,y)-.40,z-2.0)-.12)
def stiefel(x,y,z): # Eisenschuhe aus kantigen Platten
    a=(np.abs(x)-.38)/1.12; a,y=rot(a,y/1.12,-.24); d=np.full(x.shape,9.,np.float32)
    for i in range(3): yy=-.44+.17*i; e=poly(np.abs(a),z,[(-.3,-.1),(.205,-.1),(.205,.10),(.14,.20+.05*i),(.05,.235+.055*i),(-.3,.235+.055*i)]); p=np.maximum(e,np.abs(y-yy)-.115+.35*np.maximum(z-.05,0)*(i==0)); p=su(p,np.maximum(e-.026,np.abs(y-yy-.085)-.026),.006); d=np.minimum(d,p)
    d=su(d,dorn(a,y,z,(0,-.50,.10),(0,-.74,.19),.075),.03); r=np.hypot(a,y-.04); g=r*np.cos(np.arctan2(a,-(y-.04))%(pi/4)-pi/8); d=np.minimum(d,dreh(g,z,[(.17,.05),(.19,.30),(.235,.62),(.235,.70),(.15,.72)])); d=su(d,np.maximum(np.abs(g-.225)-.030,np.abs(z-.64)-.040),.006); kn=np.maximum(ell(a,y+.17,z-.70,(.15,.10,.19)),-9); d=su(d,su(kn,dorn(a,y,z,(0,-.24,.72),(0,-.46,.80),.055),.02),.01); return np.maximum(d,.0-z)
armeisen,AG=bund((lambda x,y,z:schienen(x,y,z,[(ER,WR),(EL,WL)],.170),[(-1.98,1.96),(-.80,.62),(1.02,1.86)]),(axt,[(-2.42,-.78),(-.86,-.20),(.02,3.20)]),(trophaeen,[(1.00,2.06),(-1.04,-.02),(.20,1.66)]))
panzer,PG=bund((lambda x,y,z:schulterp(x,y,z,.76,1.84,.30,1.32),[(-1.86,1.86),(-.80,.80),(1.12,2.98)]),(brust,[(-.74,.74),(-.72,.56),(1.02,1.88)]))
bronzet,BG=bund((bronze,[(-.24,.24),(-.86,-.36),(.88,1.80)]),(fahnenzier,[(1.00,1.36),(.52,.86),(3.60,4.42)]))
T={'helm':(helmh,[(-.54,.54),(-.74,.60),(1.66,2.84)],.0085,'silber'),'augen':(augen,[(-.38,.38),(-.46,-.24),(2.06,2.32)],.0080,'glut'),'mond':(mond,[(-.74,.74),(-.70,.56),(2.40,3.60)],.0085,'bronze'),'pelz':(pelz,[(-1.22,1.22),(-.96,1.10),(1.34,2.36)],.0100,'fell'),
'panzer':(panzer,PG,.0105,'silber'),'zier':(bronzet,BG,.0090,'bronze'),'guertel':(guertel,[(-.80,.80),(-.74,.74),(.96,1.24)],.0095,'leder'),'tassetten':(tassetten,[(-1.08,1.08),(-1.02,1.02),(.42,1.12)],.0100,'silber'),'rock':(rock,[(-.96,.96),(-.94,.94),(.24,1.14)],.0110,'stoff'),'bahn':(bahn,[(-.34,.34),(-1.12,-.50),(.16,1.12)],.0095,'rot'),
'umhang':(umhang,[(-1.24,1.24),(-.10,1.20),(.06,2.02)],.0120,'rot'),'fahne':(fahne,[(.36,1.66),(-.10,1.30),(2.00,3.76)],.0095,'rot'),'stange':(stangen,[(.44,1.80),(-.10,1.30),(.90,3.92)],.0100,'eiche'),'stiel':(stiel,[(-1.72,-1.20),(-.78,-.36),(.10,3.02)],.0095,'eiche'),
'armeisen':(armeisen,AG,.0100,'silber'),'faeuste':(faeuste,[(-1.80,1.74),(-.96,.02),(.76,1.60)],.0090,'dunkel'),'aermel':(aermel,[(-1.70,1.68),(-.70,.32),(1.0,1.98)],.0120,'dunkel'),'stiefel':(stiefel,[(-.86,.86),(-1.04,.38),(-.01,.94)],.0100,'silber'),'sockel':(lambda x,y,z:sockel(x/1.25,y/1.25,z)*1.0,[(-1.5,1.5),(-1.5,1.5),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(helm='kopf',augen='kopf',mond='kopf',pelz='rumpf',panzer='rumpf',zier='rumpf',guertel='huefte',tassetten='huefte',rock='huefte',bahn='huefte',umhang='mantel',fahne='rumpf',stange='rumpf',stiel='armR',armeisen='arm',faeuste='arm',aermel='arm',stiefel='bein')
GEW=dict(helm=1.8,augen=.1,mond=.8,pelz=1.6,panzer=2.6,zier=.9,guertel=.3,tassetten=1.4,rock=.5,bahn=.4,umhang=1.0,fahne=.6,stange=.3,stiel=.2,armeisen=3.0,faeuste=1.0,aermel=.2,stiefel=1.2)
KLEIN=('aermel',)
KNOCHEN=dict(armR=((-.78,.02,1.72),'rumpf'),armL=((.78,.02,1.72),'rumpf'),kopf=((0,0,1.95),'rumpf'),beinR=((-.34,0,.95),'huefte'),beinL=((.34,0,.95),'huefte'))
def schritt(t,A,mehr,v=.95,l=.62): # Gang ohne Durchtauchen: Fuß wird um den Betrag angehoben, den Spitze oder Ferse sinken würde
    a=A*S(tau*t); q=math.radians(abs(a)); h=l*math.sin(q)-v*(1-math.cos(q))+.01; P={'beinR':((a,0,0),(0,0,h+.05*max(0,math.cos(tau*t)))),'beinL':((-a,0,0),(0,0,h+.05*max(0,-math.cos(tau*t))))}; P.update(mehr); return P
def HIEB(t): # Axt heben, wuchtig nach vorn schlagen
    a=e(0,.38,t)-e(.38,.54,t); w=e(.38,.54,t)-e(.70,1,t)
    return {'huefte':((0,0,10*a-10*w),(0,-.06*w,0)),'rumpf':((-10*a+14*w,0,14*a-18*w),o3),'kopf':((6*a-8*w,0,-10*a+12*w),o3),'armR':((34*a-46*w,0,0),(0,0,.10*a)),'armL':((-10*a+6*w,0,0),o3),'mantel':((3+8*w,0,0),o3)}
CLIPS=dict(Laufen=(36,lambda t:schritt(t,15,{'huefte':(o3,(0,0,.02*abs(S(tau*t)))),'rumpf':((4,2.5*S(tau*t),-6*S(tau*t)),o3),'kopf':((-4,0,4*S(tau*t)),o3),'armR':((-7*S(tau*t),0,0),(0,0,.07)),'armL':((8*S(tau*t),0,0),o3),'mantel':((8+4*S(2*tau*t),0,0),o3)},l=.80)))
