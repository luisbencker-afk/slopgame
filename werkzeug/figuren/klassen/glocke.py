# Glöckner: massiger kahler Mönch, gesprungene Riesenglocke im Joch auf dem Rücken, Klöppelhammer, Zugseil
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
GR,AR=V(-1.16,-.46,1.10),V(-.24,-.10,1.); AR/=np.linalg.norm(AR); GL=V(1.10,-.42,1.42); OL=V(1.16,.30,3.36); AL=OL-GL; AL/=np.linalg.norm(AL)
SR,ER,WR=V(-.66,.04,1.60),V(-1.18,.12,1.32),GR+V(.0,.17,.02); SL,EL,WL=V(.66,.04,1.60),V(1.20,.14,1.24),GL+V(.0,.17,-.04)
def kopf(x,y,z): # vernarbter Büßerschädel, tiefe Höhlen, Mund aufgerissen hinter dem Gitter
    a=np.abs(x); zz=z-Z; d=ell(x,y+.02,zz-.06,(.325,.36,.36)); d=su(d,box(x,y+.10,zz+.20,(.24,.23,.17),.08),.08); d=su(d,cap(a,y,zz,(.02,-.400,.030),(.26,-.27,.165),.070,.048),.02); d=su(d,cap(a,y,zz,(.17,-.30,-.09),(.28,-.16,-.12),.065,.05),.03)
    d=ss(d,ell(a-.135,y+.38,zz+.030,(.088,.17,.055)),.012); d=su(d,cap(x,y,zz,(0,-.37,.05),(0,-.455,-.045),.036,.052),.02); d=ss(d,ell(x,y+.40,zz+.19,(.17,.20,.10)),.02); d=ss(d,cap(a,y,zz,(.02,-.44,-.09),(.02,-.36,-.03),.018),.01)
    d=su(d,ell(a-.335,y-.02,zz+.01,(.045,.075,.11)),.02); d=ss(d,cap(a,y,zz,(.21,-.30,-.02),(.24,-.26,-.16),.022),.02)
    for p,q in(((-.12,-.44,.30),(-.30,-.28,.02)),((-.20,-.40,.22),(-.27,-.36,.16)),((.05,-.44,.36),(.20,-.34,.17)),((.02,-.30,.40),(-.10,-.05,.46))): d=ss(d,cap(x,y,zz,p,q,.018),.012)
    f=np.abs(s(zz*30+a*9)); d=d+.010*(1-f)**2*(zz>.10)*(y<-.1); return su(d,cap(x,y,z,(0,.05,1.6),(0,.0,2.0),.22),.05)
def bart(x,y,z): # dünne, verfilzte Strähnen unter dem Gitter
    zz=z-Z; d=np.full(x.shape,9.,np.float32)
    for i,(px,l,w) in enumerate(((-.21,.34,.050),(-.12,.56,.062),(-.02,.44,.055),(.07,.68,.066),(.17,.40,.052),(.24,.26,.042))):
        yy=-.40+px*px*2.5; P=bez([(px*.9,yy+.08,-.32),(px*1.15,yy-.34,-.36-l*.2),(px*.8+.05*(-1)**i,yy-.46,-.40-l*.6),(px*.9-.05*(-1)**i,yy-.36,-.36-l)],30); q,T=tube(x,y,zz,P,lambda t:w*(1-t)**.55*min(1,.7+t)+.004); d=su(d,q+.016*np.abs(s(np.arctan2(y-yy+.2,x-px)*3+T*16))*(1-T),.006)
    return d
def augen(x,y,z): a=np.abs(x); zz=z-Z; return ell(a-.130,y+.290,zz+.030-(a-.13)*.35,(.076,.052,.046))
def eisen(x,y,z): # Nagelkrone, Riemen und Maulkorb
    a=np.abs(x); zz=z-Z; e=ell(x,y+.02,zz-.06,(.335,.36,.36)); b=np.abs(zz-.235+.10*(y+.02))-.055; d=np.maximum(np.abs(e-.020)-.040,b)
    for i in range(9):
        w=i*2*pi/9; C,S_=np.sin(w),-np.cos(w); z0=.235-.10*(S_*.34+.02); d=su(d,dorn(x,y,zz,(C*.33,S_*.36-.02,z0),(C*.48,S_*.52-.02,z0+.24+.05*(i%2)),.050),.012)
    m=ell(x,y+.05,zz+.20,(.305,.415,.235)); m=np.maximum(m,.40*a-.92*(y+.05)-.405); r=np.maximum(np.maximum(np.abs(m)-.028,y+.02),zz+.075-.25*a); f=np.maximum(a-.185,np.abs(zz+.205)-.105+.12*a); r=np.maximum(r,-f); r=su(r,np.maximum(np.maximum(np.abs(m-.012)-.034,np.abs(f-.016)-.018),y+.1),.006)
    for k in range(3): r=np.minimum(r,np.maximum(np.maximum(np.abs(a-.075*k)-.017,np.abs(m)-.030),np.maximum(np.abs(zz+.205)-.13,y+.2)))
    r=su(r,np.maximum(np.maximum(np.abs(zz+.205)-.015,np.abs(m)-.022),np.maximum(a-.2,y+.2)),.004); st=np.maximum(np.maximum(np.abs(ell(x,y+.02,zz,(.345,.37,.40)))-.030,np.abs(y+.08+.25*zz)-.045),np.maximum(np.abs(zz-.03)-.22,.2-a)); r=np.minimum(r,st)
    for px,pz in((.235,-.12),(.235,-.29)): r=np.minimum(r,np.sqrt((a-px)**2+(zz-pz)**2+(y+.345)**2)-.034)
    return np.minimum(d,r)+hammer(x,y,z,.006)
def kutte(x,y,z): # zerrissene, angesengte Kutte
    th=np.arctan2(x,-y); d=ell(x,y+.05,z-1.34,(.68,.58,.56)); d=su(d,ell(x,y-.02,z-1.62,(.70,.42,.28)),.10); f=np.abs(s(x*5+z*9*np.sign(x)+1.2*s(z*6))); d=d+.030*(1-f)**2.2*step(1.75,1.4,z); d=np.maximum(d,.98-z)
    r=np.hypot(x,y*1.06); t=cl((1.10-z)/.95,0,1.05); w=th*5.5+.8*s(th*2+.6)+.35*s(z*4); f=np.abs(s(w)); R=.62+.26*t-(.03+.14*t)*(1-f)**1.3; za=np.abs(((th*2.23+.13)%1)-.5)*2; lo=.10+.34*za**2.2+.10*np.abs(s(th*3.1+1))+.05*np.abs(((th*6.1)%1)-.5)*2; q=np.maximum(np.maximum((np.abs(r-R)-.036)*.6,z-1.10),(lo-z)*.7); q=np.maximum(q,-brand(th,z,((-.95,.62,.10),(.80,.72,.075),(1.9,.6,.12),(-2.3,.7,.12),(-.45,.80,.05)))*.6)
    return su(d,q,.03)-leder(x,y,z,.009)+narben(x,y,z,26,23,[(-.9,.9),(-.9,-.4),(.2,1.1)],.26,.010,.020)
def kragen(x,y,z): # Kapuzenkragen in groben Falten, spitz auslaufend
    th=np.arctan2(x,-y); r=np.hypot(x*.86,y*1.05); z=z+.16*step(-.2,1,c(th)); t=cl((1.98-z)/.56,0,1.1); R=.36+.40*t**.8+.02*s(t*9); f=np.abs(s(z*11+th*1.1+.7*s(th*2+.5))); fa=.075*(1-f)**1.2*(1-.6*t); lo=1.60+.20*(np.abs(((th*1.43+.2)%1)-.5)*2)**1.6-.16+.05*s(th*5); return np.maximum(np.maximum(np.abs(r-R-fa)-.036,z-1.95),lo-z)*.62-leder(x,y,z,.004)
def strick(x,y,z): # breiter Riemen
    th=np.arctan2(x,-y); zz=z-1.07; e=(np.sqrt((x/.655)**2+((y+.02)/.615)**2)-1)*.62; d=np.maximum(np.abs(e)-.040,np.abs(zz)-.095); return su(d,np.maximum(np.abs(e-.02)-.034,np.abs(np.abs(zz)-.078)-.020),.006)-leder(x,y,z,.006)
def gliederkette(x,y,z): # Kette zum Joch, zweite Kette quer über dem Bauch
    A=glieder([OL+V(0,.40,.10),OL+V(.0,.02,.02),GL+AL*.2,GL-AL*.75],.160); d=kettenzug(x,y,z,A); B=glieder(np.array([(a_*1.0,-.70*np.sqrt(max(0,1-(a_/.80)**2))-.05,.98-.30*(1-(a_/.62)**2)) for a_ in np.linspace(-.62,.55,40)]),.150); d=np.minimum(d,kettenzug(x,y,z,B)); q=np.maximum(np.abs(np.hypot(y-.70,z-3.54)-.175)-.045,np.abs(x-.95)-.07); return np.minimum(d,q)
def schaedelchen(x,y,z): return np.minimum(totenkopf(x,y,z,(-.40,-.72,.86),1.35,-.45),totenkopf(x,y,z,(.46,-.68,.92),1.15,.55))
def aermel(x,y,z): # Ärmel, am Ellbogen abgerissen
    d=np.full(x.shape,9.,np.float32)
    for S_,E,H in((SR,ER,WR),(SL,EL,WL)): v=(H-E)/np.linalg.norm(H-E); q=su(cap(x,y,z,S_,E,.215,.205),cap(x,y,z,E,E+v*.12,.205,.215),.04); w=(x-E[0])*v[0]+(y-E[1])*v[1]+(z-E[2])*v[2]; q=np.maximum(q,w-.10-.05*s(np.arctan2(y-E[1],x-E[0])*5)); d=np.minimum(d,q)
    f=np.abs(s((z*1.3+np.abs(x)*1.2-y)*12+1.8*noise(x,y,z,3,51))); return (d-.045*(1-f)**1.3+.01)*.75
SL_=[(ER,WR),(EL,WL)]
def panzer(x,y,z): # Schultern, Armschienen, Bauchreif mit Dornen
    return schulterp(x,y,z,.64,1.76,.34,1.10)
armschienen=lambda x,y,z:schienen(x,y,z,SL_,.150)
def bauch(x,y,z): # genietete Bauchplatte aus Reifen
    e=ell(x,y+.05,z-1.34,(.68,.58,.56)); d=np.full(x.shape,9.,np.float32)
    for i in range(3):
        zz=z-1.235-.125*i+.10*np.abs(x)*(1-.4*i); k=np.minimum(.075-np.abs(zz),.52-np.abs(x)); q=np.maximum(np.abs(e-.045+.25*zz)-.028,-k); q=su(q,np.maximum(np.abs(e-.055+.25*zz)-.032,np.abs(zz+.058)-.020),.006); q=np.maximum(q,-(.52-np.abs(x))); d=np.minimum(d,q); d=np.minimum(d,np.sqrt((np.abs(x)-.44)**2+(zz-.01)**2+(e-.075)**2)-.034)
    return np.where(y<0,d,9)*.9+hammer(x,y,z,.006)+narben(x,y,z,20,27,[(-.5,.5),(-.75,-.4),(1.1,1.6)],.24,.010,.018)
def haende(x,y,z):
    d=np.minimum(faustk(x,y,z,GR,AR,1.18),faustk(x,y,z,GL,AL,1.18)); d=np.minimum(d,np.minimum(cap(x,y,z,GR+V(0,.14,0),ER,.105,.12),cap(x,y,z,GL+V(0,.14,-.02),EL,.105,.12))); return d-leder(x,y,z,.006)
GC=(0,.70); GP=[(.10,3.16),(.30,3.12),(.40,3.02),(.435,2.86),(.46,2.60),(.52,2.32),(.63,2.08),(.76,1.92),(.86,1.82),(.86,1.75),(.80,1.72)]
RISS=[(.60,1.68),(.74,1.90),(.50,2.06),(.72,2.24),(.52,2.42),(.68,2.60),(.56,2.80),(.64,2.92)]
def glocke0(x,y,z,art):
    z=z-.18
    X,Y=x-GC[0],y-GC[1]; r=np.hypot(X,Y); phi=np.arctan2(X,-Y); P=[p for p in GP[::-1]]; e=dreh(r,z,P); d=e if art==0 else np.full(x.shape,9.,np.float32)
    for z0,h in((1.79,.030),(2.02,.022),(2.10,.022),(2.72,.024),(2.93,.022)): d=d if art==0 else np.minimum(d,np.maximum(np.abs(e-.012)-.028,np.abs(z-z0)-h))
    u=ring(phi,10,.50); v=z-2.41; bog=np.maximum(np.abs(u)-.085,np.where(v>.10,np.hypot(u,v-.10)-.085,np.abs(v)-.20)); d=d if art==0 else np.minimum(d,np.maximum(np.abs(e-.008)-.026,np.abs(bog)-.018)); kr=np.minimum(np.maximum(np.abs(u)-.018,np.abs(v+.02)-.115),np.maximum(np.abs(v-.02)-.018,np.abs(u)-.055)); d=d if art==0 else np.minimum(d,np.maximum(np.abs(e-.008)-.024,kr))
    d=np.maximum(d,-poly(r,z,[(-.3,1.6),(.74,1.6),(.70,1.85),(.55,2.05),(.42,2.35),(.34,2.9),(-.3,2.95)])); ri=linie(phi*.75,z,[(-a,b) for a,b in RISS]); d=np.maximum(d,(.052*cl((2.98-z)/1.0,.25,1.2)-ri)*.8)
    for px,q in((-1.35,.12),(1.05,.075)): d=np.maximum(d,q+.02*s(phi*40)-np.hypot((phi-px)*.86,z-1.72))
    if art==0: d=d+.014*step(.15,.5,noise(x,y,z,11,77))+narben(x,y,z,50,78,[(-.8,.8),(-.2,.6),(1.7,3.1)],.3,.010,.020)
    for w in(0,pi/2) if art else(): X2,Y2=rot(X,Y,w); d=np.minimum(d,np.maximum(np.abs(np.hypot(X2,z-3.20)-.115)-.040,np.abs(Y2)-.045))
    return d*.8+hammer(x,y,z,.007)+.012*noise(x,y,z,6,71)
glocke=lambda x,y,z:glocke0(x,y,z,0)
glzier=lambda x,y,z:glocke0(x,y,z,1)
def joch(x,y,z): # grobe Balken
    z=z-.18
    a=np.abs(x); d=9; g=.012*np.abs(s((x*(z>3.2)+z*(z<=3.2)*.0+y*3)*24+2*noise(x,y*3,z*.5,4,9)))
    X,Y,W=lok(a,y,z,(.94,.52,2.20),(.05,.0,1)); d=box(X,Y,W,(.085,.095,1.20),.02); d=np.minimum(d,box(x,y-.70,z-3.36+.05*a*a*-1,(1.26,.105,.105),.02)); d=np.minimum(d,box(a-.92,y-.60,z-3.30,(.09,.20,.08),.02)); X,Y,W=lok(a,y,z,(.72,.62,3.12),(1,0,-1.1)); d=np.minimum(d,box(X,Y,W,(.055,.060,.30),.015)); d=np.minimum(d,box(x,y-.62,z-1.20,(.98,.07,.09),.02))
    return d+g+narben(x,y*0,z,40,33,[(-1.2,1.2),(0,0),(1.1,3.4)],.25,.010,.018)
def beschlag2(x,y,z): # Eisen an Joch und Hammer
    z=z-.18
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    for q in(box(a-1.12,y-.70,z-3.42,(.055,.130,.135),.015),box(a-.30,y-.70,z-3.375,(.055,.130,.135),.015),box(a-.965,y-.52,z-2.55,(.110,.120,.055),.015),box(a-.915,y-.52,z-1.35,(.110,.120,.055),.015)): d=np.minimum(d,q)
    for p in((.30,.565,3.375),(1.12,.565,3.42),(.965,.395,2.55),(.915,.395,1.35)): d=np.minimum(d,np.sqrt((a-p[0])**2+(y-p[1])**2+(z-p[2])**2)-.038)
    for xx,h,l in((-.62,.36,-.10),(.0,.44,0),(.62,.36,.10),(-.95,.30,-.22),(.95,.30,.22)): d=su(d,dorn(x,y,z,(xx,.68,3.44),(xx+l,.62,3.46+h),.070),.02)
    for zz,l in((2.95,.34),(2.05,.30)): d=np.minimum(d,dorn(a,y,z,(1.0,.52,zz),(1.0+l,.46,zz+.12),.064))
    return d+hammer(x,y,z,.006)
def st(x,y,z): X,Y,W=lok(x,y,z,GR,AR,(0,1,0)); return X,Y,W
def stiel(x,y,z): X,Y,W=st(x,y,z); r=np.hypot(X,Y)*np.cos(np.arctan2(Y,X)%(pi/4)-pi/8); return np.maximum(r-.066-.012*step(.05,0,np.abs(((W/.30)%1)-.5)*.3),np.abs(W-.18)-.98)+.008*noise(x*3,y*3,z*.6,9,5)
def kloeppel(x,y,z): # Hammerkopf wie ein Glockenklöppel, quer auf dem Stiel
    X,Y,W=st(x,y,z); W=W-1.16; X,Y=rot(X,Y,.12); r=np.hypot(Y,W); r2=np.hypot(Y,W)*np.cos((np.arctan2(W,Y)+pi/8)%(pi/4)-pi/8); d=poly(r2,X,[(-.3,-.46),(.235,-.46),(.255,-.43),(.255,-.29),(.17,-.20),(.15,.0),(.17,.18),(.225,.27),(.225,.36),(.12,.47),(-.3,.52)]); d=ss(d,np.maximum(np.abs(X+.36)-.018,.225-r2),.006); d=su(d,np.maximum(np.maximum(r2-.215,np.abs(X)-.075),-9),.01); d=np.minimum(d,np.maximum(np.hypot(X,Y)-.105,np.abs(W+.27)-.07)); d=np.minimum(d,np.sqrt(X*X+ring(np.arctan2(W,Y)+pi/8,4,.2)**2+(r-.21)**2)-.05)
    d=np.minimum(d,totenkopf(X,Y,W,(-.02,-.215,.0),1.95)); d=np.minimum(d,dorn(X,Y,W,(-.02,.0,.18),(-.02,.0,.52),.085))
    X,Y,W=st(x,y,z); d=np.minimum(d,np.maximum(np.hypot(X,Y)-.10,np.abs(W+.76)-.06)); return d+hammer(x,y,z,.008)+narben(x,y,z,26,14,[(-2,-1.1),(-.95,-.4),(1.9,2.6)],.2,.010,.016)
def latz2(x,y,z): # roter Behang mit Glockenzeichen, unten zerrissen
    e=ell(x,y+.05,z-1.34,(.70,.60,.56)); r=np.hypot(x,y*1.06); R=.665+.27*cl((1.10-z)/.95,0,1)+.022*s(x*19+z*2); m=step(1.16,1.02,z); q=np.where(y<0,(np.abs(e-.045)-.028)*(1-m)+(np.abs(r-R)-.026)*m,9); X=x-.05; w=.20+.05*cl(1.1-z,0,1); lo=.22+.20*np.abs(((x/.17)%1)-.5)*2+.08*s(x*14); k=np.minimum(w-np.abs(X),np.minimum(z-lo,1.10-z)); k=np.minimum(k,brand(x,z,((-.05,.55,.045),(.17,.92,.04)))); return np.maximum(q,-k)*.8
def zeichen(x,y,z): # Bronze: Borten und Glocke auf dem Behang
    e=ell(x,y+.05,z-1.34,(.70,.60,.56)); r=np.hypot(x,y*1.06); R=.665+.27*cl((1.10-z)/.95,0,1)+.022*s(x*19+z*2); m=step(1.16,1.02,z); q=np.where(y<0,(e-.062)*(1-m)+(r-R-.02)*m,9); X=x-.05; w=.20+.05*cl(1.1-z,0,1); lo=.36; b=np.maximum(np.abs(np.abs(X)-w+.022)-.022,np.maximum(lo+.12-z,z-.98)); H=z-.76; g=poly(np.abs(X),H,[(-.3,-.14),(.135,-.14),(.135,-.10),(.085,-.03),(.075,.07),(.03,.13),(-.3,.13)]); g=np.minimum(g,np.hypot(X,H-.155)-.035); g=np.minimum(g,np.hypot(X,H+.17)-.038); return np.maximum(np.abs(q)-.028,np.minimum(b,g))*.85
def schuhe(x,y,z): # Sandalenstiefel
    a=np.abs(x)-.32; a,y=rot(a,y,-.22); d=su(ell(a,y+.20,z-.09,(.19,.40,.17)),cap(a,y,z,(0,-.02,.18),(0,.02,.5),.17,.18),.06); e=np.maximum(np.sqrt((a/.215)**2+((y+.20)/.45)**2)*.28-.28,np.abs(z-.045)-.045)
    for yy in(-.44,-.26): d=su(d,np.maximum(ell(a,y+.20,z-.09,(.225,.43,.205)),np.abs(y-yy)-.045),.006)
    return np.minimum(np.maximum(d,.05-z),e)-leder(x,y,z,.005)
E_,G_=bund((panzer,[(-1.72,1.72),(-.74,.60),(.92,2.56)]),(bauch,[(-.60,.60),(-.82,-.20),(1.06,1.66)]))
T={'kopf':(kopf,[(-.42,.42),(-.56,.42),(Z-.62,Z+.46)],.0080,'haut'),'augen':(augen,[(-.26,.26),(-.40,-.20),(Z-.10,Z+.06)],.0080,'glut'),'bart':(bart,[(-.40,.40),(-.98,-.20),(Z-1.10,Z-.24)],.0080,'holz'),'korb':(eisen,[(-.62,.62),(-.70,.62),(Z-.50,Z+.58)],.0085,'silber'),
'kutte':(kutte,[(-1.0,1.0),(-.96,.96),(.04,1.94)],.0110,'leder'),'kragen':(kragen,[(-1.06,1.06),(-1.02,.88),(1.10,1.98)],.0100,'stoff'),'riemen':(strick,[(-.76,.76),(-.74,.70),(.94,1.20)],.0090,'holz'),'ketten':(gliederkette,[(-.80,1.40),(-.98,.94),(.44,3.80)],.0100,'silber'),'schaedel':(schaedelchen,[(-.68,.76),(-1.0,-.46),(.58,1.10)],.0080,'knochen'),
'panzer':(E_,G_,.0100,'silber'),'aermel':(aermel,[(-1.46,1.46),(-.44,.46),(.96,1.92)],.0110,'leder'),'haende':(haende,[(-1.50,1.46),(-.80,.30),(.80,1.76)],.0085,'haut'),
'glocke':(glocke,[(-.96,.96),(-.26,1.66),(1.84,3.40)],.0110,'dunkel'),'glockenzier':(glzier,[(-.98,.98),(-.28,1.68),(1.84,3.58)],.0105,'bronze'),'joch':(joch,[(-1.32,1.32),(.30,.88),(1.12,3.74)],.0110,'eiche'),'beschlag':(beschlag2,[(-1.44,1.44),(.32,.88),(1.44,4.14)],.0100,'silber'),'stiel':(stiel,[(-1.60,-.86),(-.70,-.28),(.24,2.28)],.0090,'eiche'),'kloeppel':(*bund((kloeppel,[(-2.06,-.84),(-1.10,-.10),(.26,2.86)]),(armschienen,[(-1.72,1.72),(-.74,.50),(.92,1.70)])),.0100,'silber'),
'latz':(latz2,[(-.28,.38),(-1.02,-.40),(.18,1.14)],.0085,'violett'),'schuhe':(schuhe,[(-.74,.74),(-.82,.34),(-.01,.60)],.0095,'stoff'),'sockel':(sockel,[(-1.2,1.2),(-1.2,1.2),(-.38,.06)],.013,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',bart='kopf',korb='kopf',kutte='huefte',kragen='rumpf',riemen='huefte',ketten='rumpf',schaedel='huefte',panzer='rumpf',aermel='arm',haende='arm',glocke='glocke',glockenzier='glocke',joch='rumpf',beschlag='rumpf',stiel='armR',kloeppel='arm',latz='huefte',schuhe='bein')
GEW=dict(kopf=1.3,augen=.1,bart=.7,korb=1.6,kutte=1.5,kragen=.8,riemen=.3,ketten=1.2,schaedel=.6,panzer=2.6,aermel=.5,haende=1.0,glocke=1.6,glockenzier=1.6,joch=.6,beschlag=.9,stiel=.2,kloeppel=1.4,latz=.4,schuhe=.5)
KLEIN=('riemen',)
KNOCHEN=dict(glocke=((0,.70,3.48),'rumpf'))
def HIEB(t): # Hammer ausholen, über die Schulter an die Glocke, Glocke schwingt nach
    a=e(0,.34,t)-e(.34,.50,t); w=e(.34,.50,t)-e(.66,1,t); g=e(.48,.56,t)*(1-e(.6,1,t))*S(tau*(t-.48)*3.2)
    return {'huefte':((0,0,10*a-12*w),(0,0,-.03*w)),'rumpf':((6*a-7*w,0,12*a-16*w),o3),'kopf':((-4*a+6*w,0,-6*w),o3),'armR':((24*a-62*w,0,0),o3),'armL':((8*a-14*w,0,0),o3),'glocke':((4*g,16*g,0),o3)}
