# Plünderer: vorgebeugter Barbar mit Eisenmaske, Mähne, Fellkragen, riesiger schartiger Axt und Beutesack
hammer=lambda x,y,z,a=.0035: noise(x,y,z,22,3)*a*.2 # weniger Buckel: im kleinen Bild werden sie zu Flecken
# ---- Kopf
K0=V(0,-.47,1.96); KW=.05
def kl(x,y,z): Y,W=rot(y-K0[1],z-K0[2],-KW); return x,Y,W
def kp(p): Y,W=rot(p[1],p[2],KW); return V(p[0],Y+K0[1],W+K0[2])
def kr(v): Y,W=rot(v[1],v[2],KW); return V(v[0],Y,W)
def kopfform(a,y,z): # kantige Grundform aus Ebenen
    d=ell(a,y,z,(.37,.40,.44)); d=np.maximum(d,a*.80-y*.60-.375); d=np.maximum(d,a*.90+.0*y-z*.30-.375); d=np.maximum(d,a*.42-y*.86-.345); return np.maximum(d,-y*.80+z*.60-.375)
def auge(a,z): ez=z-(-.050+a*.42); u=a-.180; return np.maximum(np.maximum(ez-.050,-(ez+.085-.30*np.abs(u))),np.abs(u)-.138)
def glutaugen(x,y,z): x,y,z=kl(x,y,z); a=np.abs(x); g=kopfform(a,y,z); return np.maximum(np.maximum(auge(a,z)-.004,g+.050+.20*np.abs(z+.05-a*.42)),-g-.19)
def maske(x,y,z): # Eisenschädel: Brauenbalken, Nasenloch, Reißzähne
    x,y,z=kl(x,y,z); a=np.abs(x); g=kopfform(a,y,z); g=np.maximum(g,a*.62-y*.62-z*.48-.455) ; g=g+.030*step(.0,.05,np.maximum(np.abs(z+.02)-.10,0)*0+cl(.31-a,0,.05)*0)
    d=np.maximum(g,y-.02); zack=.045*np.abs(((a/.13+.5)%1)-.5)*2; d=np.maximum(d,-(z+.40-a*.42+zack)); d=np.maximum(d,z-.27+.10*np.abs(((x/.17+.3)%1)-.5))
    bz=z-(.020+a*.44); br=np.maximum(np.maximum(np.abs(bz-.040)-.052,g-.075+.75*np.abs(bz)),y+.02); d=su(d,np.maximum(br,-g-.04),.005) # Brauenbalken
    for i in range(3): d=np.maximum(d,-np.maximum(np.abs(a-.09-.09*i-.25*(bz-.04))-.007,np.maximum(.052-g,-1))) # Kerben im Balken
    d=np.maximum(d,-np.maximum(auge(a,z),-.17-g)) # Augenhöhlen, übergroß und tief
    na=np.maximum(np.maximum(a*.9+(z+.075)*.45-.040,-(z+.165)+.25*cl(.02-a,0,1)*2),.010-a); d=np.maximum(d,-np.maximum(na,-.10-g)); d=su(d,np.maximum(np.maximum(a-.022-.06*cl(-.02-z,0,.1),g-.030),np.maximum(-(z+.13),z-.09)),.004) # Nase
    mz=z+.268-a*a*1.1; mo=np.maximum(np.abs(mz)-.062,a-.235); d=np.maximum(d,-np.maximum(mo,-.11-g))
    li=np.maximum(np.maximum(np.abs(np.abs(mz)-.078)-.016,a-.25),np.maximum(g-.018,-g-.03)); d=su(d,li,.004)
    wa=np.maximum(np.maximum(np.abs(a-.315+.25*(z+.1))-.050,np.abs(z+.08)-.20),np.maximum(g-.022,-g-.03)); d=su(d,wa,.004)
    for i in range(3): d=np.maximum(d,-np.maximum(np.maximum(np.abs(z+.03+.065*i+.3*(a-.3))-.010,np.abs(a-.315+.25*(z+.1))-.034),y-.05))
    ri=linie(x,z,[(-.10,.29),(-.13,.20),(-.095,.15),(-.15,.09)]); d=np.maximum(d,-np.maximum(ri-.014,-.05-g))
    for px,pz in((.055,.19),(.17,.225),(.355,-.21),(.31,.10),(.265,.20)): d=np.minimum(d,np.maximum(np.hypot(a-px,z-pz)-.022,np.maximum(g-.030,-g)))
    return d+narben(x,y,z,9,11,[(-.35,.35),(-.45,-.2),(-.35,.3)],.24,.012,.016)
def zaehne(x,y,z):
    x,y,z=kl(x,y,z); a=np.abs(x); g=kopfform(a,y,z); g=np.maximum(g,a*.62-y*.62-z*.48-.455); mz=z+.268-a*a*1.1; d=np.full(x.shape,9.,np.float32)
    for i in range(9): # Reißzähne aus dem Blech
        u=-.216+.054*i; o=1 if i%2==0 else -1; L=(.135 if i in(2,6) else .080+.012*np.sin(i*2.3)); q=(mz*o+.062)/L; d=np.minimum(d,np.maximum(np.maximum(np.abs(x-u)*.92-.030*cl(1-q,0,1)**.8,np.maximum(-q*L-.02,(q-1)*L)),np.maximum(g-.050+.75*np.abs(x-u),-g-.035)))
    return d+.003*noise(x,y,z,50,3)
def kappe(x,y,z): # Lederhaube mit Nahtgraten, dahinter dunkler Kopf in der Maske
    X,Y,W=kl(x,y,z); a=np.abs(X); g=kopfform(a,Y,W); d=g+.050+.12*step(-.02,-.12,Y); th=np.arctan2(Y,W+.1); d=np.where(Y>-.02,d-.014*step(.016,.004,np.abs(((th/.42)%1)-.5)*.42*.3)-.012*step(.018,.006,np.abs(a-.17)),d); return np.maximum(d,-(W+.38))+.004*noise(x,y,z,40,5)
def maehne(x,y,z): # Kamm aus Strähnen, nach hinten gekämmt
    R=np.random.RandomState(3); Q=[]
    for i in range(8):
        w=-.60+i*.37; b=V(0,s(w)*.38,c(w)*.42)
        for sx,L0 in((0,.50),(-.09,.36),(.09,.36)):
            A=b+V(sx,0,-abs(sx)*.4); r=V(sx*3.0,s(w)*.75+.42,c(w)*.95+.10); L=L0*(1-.10*abs(i-3)*.5); Q.append(straehne(R,kp(A),kr(r),kr(V(sx*6+R.randn()*.5,-.3,.1)),L*1.18,(.14 if sx else .15),.10 if i<4 else .35))
    return zotten(x,y,z,Q)
def bart(x,y,z):
    R=np.random.RandomState(5); Q=[]
    for j,(zz,L,n,o) in enumerate(((-.33,.36,4,.0),(-.37,.56,3,.03),(-.40,.72,2,.06))):
        for i in range(n):
            u=(i+.5)/n*2-1; A=V(u*(.33-.05*j),-.33+.24*u*u+o,zz+.10*u*u); Q.append(straehne(R,kp(A),V(-u*.10+u*.25*(j==0),-.30+.10*j,-1),V(u*.7,-1,.1),L*(1-.55*u*u),.20,.0))
    return zotten(x,y,z,Q)
ZO=[(-.17,1.50),(0,1.40),(.17,1.50)]
def bartring(x,y,z): # Hauer an der Maske
    d=np.full(x.shape,9.,np.float32)
    for sg in(-1,1):
        P=[kp(p) for p in bez([(sg*.27,-.20,-.24),(sg*.46,-.30,-.30),(sg*.52,-.42,-.10),(sg*.44,-.46,.10)],26)]; q,t=tube(x,y,z,P,lambda t:.066*(1-t)**.75+.005); d=np.minimum(d,q-.010*((t*9)%1)*(t<.55)+.004)
    return d
# ---- Fell, Rumpf
def kragenpunkt(th,el): return V(s(th)*c(el)*.80,-c(th)*c(el)*.50+.04,1.56+s(el)*.40+.30*(-c(th)*c(el)*.50)),nor(V(s(th)*c(el)/.70,-c(th)*c(el)/.47,s(el)/.37))
def fell(x,y,z):
    R=np.random.RandomState(8); Q=[]
    for j,(el,n,L,w) in enumerate(((-.22,14,.38,.19),(.12,14,.46,.19),(.50,12,.46,.18),(.90,8,.38,.16),(1.27,5,.34,.16))):
        for i in range(n):
            th=(i+.5*(j%2)+R.uniform(-.2,.2))/n*2*np.pi; A,N=kragenpunkt(th,el); ab=V(0,0,-1); T=nor(ab-N*(ab@N)); Q.append(straehne(R,A-N*.03,T+N*.62+V(s(th)*.12,0,0),N,L,w,.10))
    zz=z-.30*y; d=ell(x,y,zz-1.55,(.74,.45,.36)); d=np.maximum(d,1.42-zz); return np.minimum(d,zotten(x,y,z,Q))
def wams(x,y,z): # Lederstreifen, überlappend und genäht
    zz=z-1.36; th=np.arctan2(x,-(y+.02)); d=ell(x,y+.02,zz,(.54,.44,.56)); n=13; u=(th/(2*np.pi)*n+.18*s(zz*5))%1; d=d-.045*u**1.2-.012*step(.10,.03,np.abs(u-.86))-.010*np.maximum(0,s(zz*62))*(np.abs(u-.80)<.10)
    for h in(-.10,.06): d=d+.012*step(.014,.002,np.abs(zz-h-.02*s(th*n)))
    return np.maximum(np.maximum(d,z-1.70),1.0-z)+.006*noise(x,y,z,34,2)+narben(x,y,z,26,21,[(-.5,.5),(-.5,-.3),(1.1,1.6)],.18,.008,.016)
def riemen(x,y,z): # Kreuzgurt mit Dornen und breiter Gürtel, schief
    th=np.arctan2(x,-(y+.02)); g=ell(x,y+.02,z-1.36,(.54,.44,.56))-.045; v=z-1.36-x*.75; d=np.maximum(np.maximum(np.abs(g)-.035,np.abs(v)-.062),np.maximum(z-1.74,1.0-z)); d=su(d,np.maximum(np.abs(g-.02)-.032,np.abs(np.abs(v)-.052)-.010),.005); d=np.maximum(d,1.02-z)
    q=(x/.15)%1-.5; d=np.where(y<0,su(d,np.maximum(np.hypot(q*.15,v)-.045+.9*(g-.03),-g),.006),d)
    r=(np.sqrt((x/.55)**2+(y/.47)**2)-1)*.50; b=z-1.09-.05*x; e=np.maximum(np.abs(r)-.045,np.abs(b)-.088); e=su(e,np.maximum(np.abs(r)-.062,np.abs(np.abs(b)-.074)-.012),.005); lo=np.hypot((((th/.21)%1)-.5)*.21*.5,b)-.018; e=np.maximum(e,-np.maximum(lo,-r)); return np.minimum(d,e)
def rockpunkt(th,z1): R=.55+.36*(1.10-z1); return V(s(th)*R,-c(th)*R*.92,z1),nor(V(s(th),-c(th),.30))
def rock(x,y,z): # zerrissene Stoffbahnen, scharfe Falten
    th=np.arctan2(x,-y); r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.08-z)/.62,0,1.2); n=15; q=th/(2*np.pi)*n; k=np.floor(q); u=q-k; R=.50+.30*t+.050*t*np.abs(((q*2+.3*s(z*9+k))%1)-.5)*2+.035*u*t; lo=.52+.08*s(k*2.7)+.10*np.abs(u-.5)*2+.035*np.abs(((q*5)%1)-.5)*2; spalt=(.035+.05*cl(t-.35,0,1)-np.minimum(u,1-u))*2*np.pi*R/n; spalt=np.where(t>.3,spalt,-9)
    d=np.abs(r-R)-.032; return np.maximum(np.maximum(np.maximum(d,z-1.08),lo-z),spalt)*.6
def schurzfell(x,y,z): # kurzer Fellschurz über dem Stoff, vorn offen
    R=np.random.RandomState(13); Q=[]
    for j,(z1,n,L,w) in enumerate(((.86,14,.34,.18),(1.03,13,.36,.18))):
        for i in range(n):
            th=(i+.5*j+R.uniform(-.2,.2))/n*2*np.pi; th=(th+np.pi)%(2*np.pi)-np.pi
            if abs(th)<.42: continue
            A,N=rockpunkt(th,z1); Q.append(straehne(R,A,V(N[0]*.55,N[1]*.55,-1),N,L,w,.05))
    return zotten(x,y,z,Q)
def fahne(x,y,z): # erbeutetes, zerfetztes Banner als Lendentuch
    r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.08-z)/.8,0,1.1); R=.60+.36*t+.030*np.abs(((x/.105+.5*s(z*4)*.4)%1)-.5)*2*(.3+t); lo=.30+.26*np.abs(((x/.17+.2)%1)-.5)+.03*s(x*35)+.25*np.maximum(0,x); k=np.minimum(.165+.06*t-np.abs(x)-.012*np.abs(s(z*21)),z-lo); d=np.maximum(np.maximum(np.abs(r-R)-.032,-k),np.maximum(z-1.06,y)); d=su(d,np.maximum(np.maximum(np.abs(r-R-.008)-.036,np.maximum(-k,k-.020)),np.maximum(z-1.06,y)),.004)
    ax=linie(x,z,[(-.10,.90),(.10,.62)]); ax=np.minimum(ax,linie(x,z,[(.10,.90),(-.10,.62)])); return np.maximum(d,-np.maximum(ax-.013,np.abs(r-R-.03)-.018))*.7
def kette2(x,y,z): # Fangzähne auf einer Schnur über dem Fell
    P=bez([(-.50,-.44,1.66),(-.38,-.78,1.30),(.30,-.78,1.22),(.52,-.44,1.62)],60); d=tube(x,y,z,P,lambda t:.024)[0]
    for i in (9,15,42,49):
        p=P[i]; k=i*2.399; L=.13+.075*abs(np.sin(k)); q,t=tube(x,y,z,bez([p+V(0,-.01,.035),p+V(.02*np.sin(k*3),-.06,-L*.4),p+V(.055*np.sin(k*2),-.03,-L)],12),lambda t:(.050+.010*np.sin(k))*(1-t)**.7+.004); d=np.minimum(d,np.maximum(q,np.abs(y-p[1]+.03)*.8-.030)-.006*(np.abs(t-.12)<.05))
    return d
def trophaee(x,y,z): # Schädel und Knochen am Gürtel
    u,v=rot(x+.44,y+.66,.35); w_=z-.84; d=schaedel(u/1.25,v/1.25,w_/1.25)*1.25; d=np.maximum(d,np.abs(u)*.80-v*.45+w_*.40-.128); d=np.maximum(d,np.abs(u)*.35-v*.62+w_*.70-.150); d=np.maximum(d,np.abs(u)-.112); d=d+.012*step(.007,.001,np.abs(u-.012*s(w_*70)))*(w_>.05)+.008*noise(x,y,z,40,9)+.006*noise(x,y,z,14,2)+.6*narben(u,v,w_,9,71,[(-.12,.12),(-.14,-.08),(-.05,.14)],.12,.006,.02); d=np.minimum(d,cap(x,y,z,(-.43,-.62,.95),(-.38,-.50,1.10),.016))
    for o,L in((.44,.30),(.52,.24)):
        A,B=V(o,-.55+.10*(o-.44)*10*.6,1.0),V(o+.03,-.62+.10*(o-.44)*6,1.0-L); d=np.minimum(d,cap(x,y,z,A,B,.022,.019))
        for q in(A,B):
            for e in(-1,1): d=su(d,np.sqrt((x-q[0]-e*.022)**2+(y-q[1])**2+(z-q[2])**2)-.027,.008)
    return d
# ---- Schultern und Arme
SR,ER,HR2=V(-.72,-.08,1.62),V(-1.10,.02,1.36),V(-.97,-.46,1.12)
SL,EL,HL2=V(.72,-.08,1.60),V(1.02,-.24,1.22),V(.60,-.66,1.42)
def glied(x,y,z,A,B): v=B-A; L=np.linalg.norm(v); v=v/L; q=(x-A[0])*v[0]+(y-A[1])*v[1]+(z-A[2])*v[2]; X,Y,W=x-A[0]-q*v[0],y-A[1]-q*v[1],z-A[2]-q*v[2]; return q/L,np.sqrt(X*X+Y*Y+W*W),X,Y,W,L
def fleisch(x,y,z): # nackte Arme: kantig geschnittene Muskeln
    d=np.full(x.shape,9.,np.float32)
    for S,E,H in((SR,ER,HR2),(SL,EL,HL2)):
        sg=np.sign(S[0]); m=cap(x,y,z,S,E,.165,.115); M=(S+E)/2; m=su(m,ell(x-M[0],y-M[1]+.055,z-M[2],(.135,.125,.15)),.025); m=su(m,ell(x-M[0]-sg*.03,y-M[1]-.075,z-M[2],(.125,.105,.16)),.022)
        f=su(cap(x,y,z,E,H,.120,.082),cap(x,y,z,E+(H-E)*.15+V(sg*.045,-.01,.03),E+(H-E)*.62,.092,.05),.018); m=su(m,f,.02); d=np.minimum(d,m)
    return d+.004*noise(x,y,z,24,6)+narben(x,y,z,40,31,[(-1.25,1.2),(-.5,-.05),(1.1,1.75)],.2,.008,.014)
def binden(x,y,z): # Lederwickel um Unterarm und Handgelenk, schräg geschichtet
    d=np.full(x.shape,9.,np.float32)
    for E,H,a,b in((ER,HR2,.30,.95),(EL,HL2,.72,.98)):
        t,r,X,Y,W,L=glied(x,y,z,E,H); w=np.arctan2(W,X); u=(t*L/.062+w/(2*np.pi)+.2*s(w*2))%1; d=np.minimum(d,np.maximum(np.abs(r-.128+.030*t-.026*u)-.024,np.maximum(a-t,t-b)*L))
    for S,E in((SR,ER),(SL,EL)): t,r,*_,L=glied(x,y,z,S,E); d=np.minimum(d,np.maximum(np.abs(r-.165)-.024,np.abs(np.abs(t-.70)-.075)*L-.022))
    return d
def stulpe(x,y,z): # gestohlene Armschiene links, verbeult, mit Klinge
    t,r,X,Y,W,L=glied(x,y,z,EL,HL2); w=np.arctan2(W,-Y); R=.150-.015*t+.03*step(.25,.0,t); d=np.maximum(np.abs(r-R)-.018,np.abs(t-.36)*L-.17-.018*s(w*5)); d=su(d,np.maximum(np.abs(r-R-.014)-.018,np.abs(np.abs(t-.36)*L-.140-.018*s(w*5))-.017),.004)
    for o in(-.09,.03,.15): p=EL+(HL2-EL)*(.36+o); d=su(d,cap(x,y,z,p+V(.10,-.04,-.08),p+V(.25,-.10,-.17),.042,.004),.012)
    return d+hammer(x,y,z,.007)
def achsel(x,y,z): # gestohlene Schulterplatten rechts, ausgebrochen, mit Dornen
    a,zz=rot(-x-.70,z-1.72,.42); d=np.full(x.shape,9.,np.float32); phi=np.arctan2(y,a+.10)
    for i in range(3):
        X,W=a-.045*i,zz+.14*i; R=(.33+.01*i,.37-.01*i,.30); e=ell(X,y,W,R); e=np.maximum(e,(X*.80+W*.60-.285)); e=np.maximum(e,(X*.62+np.abs(y)*.60+W*.50-.30)); za=np.abs(((phi/.62+.5*i)%1)-.5)*2; k=W+.01+.055*za**1.5*(1+.6*s(i*3+phi*4))-.07*cl(X-.1,0,1); fl=.10*cl((.12-W)/.2,0,1)**2; e=e-fl; p=np.maximum(np.maximum(e-.012,-e-.13),np.maximum(-k*.8,-(X+.24))); rim=np.maximum(np.maximum(np.abs(e-.016)-.026,np.abs(k-.024)*.8-.017),-(X+.24)); gr=np.maximum(np.maximum(np.abs(e-.016)-.022,np.abs(((phi/.62+.5*i+.5)%1)-.5)*.62*.36-.010),np.maximum(-k*.8,-(X+.24))); q=su(su(p,rim,.004),gr,.005); n=np.hypot(((phi/.62+.5*i)%1-.5)*.62*.33,(k-.085))-.022; q=np.minimum(q,np.maximum(np.maximum(n,np.abs(e-.02)-.030),-(X+.2))); d=np.minimum(d,q)
    b=np.hypot(y+.23,zz-.02+.3*(a-.2))-.052-.02*s(np.arctan2(zz,y+.23)*5); d=np.maximum(d,-np.maximum(b,-a)) # Ausbruch
    return d+hammer(x,y,z,.006)+.004*noise(x,y,z,11,12)+narben(x,y,z,24,41,[(-1.2,-.5),(-.5,.1),(1.4,2.1)],.24,.009,.018)
def dornen(x,y,z): # Hauer auf der Schulter
    d=np.full(x.shape,9.,np.float32)
    for (px,py,pz),(qx,qy,qz) in(((-.80,-.17,1.94),(-.93,-.42,2.22)),((-.82,.06,1.98),(-1.02,.06,2.34)),((-1.0,-.06,1.80),(-1.36,-.12,1.96)),((-.95,-.25,1.72),(-1.20,-.48,1.80))):
        A,B=V(px,py,pz),V(qx,qy,qz); M=(A+B)/2+V(-.06,-.02,-.05); q,t=tube(x,y,z,bez([A,M,B],18),lambda t:.066*(1-t)**.8+.005); d=np.minimum(d,q-.010*((t*6)%1)*(t<.5)); d=np.minimum(d,cap(x,y,z,A-(B-A)*.10,A+(B-A)*.06,.086,.076))
    return d
VA=nor(V(.045,-.02,1)); VS=nor(V(-.10,.62,.80))
def pranken(x,y,z): return np.minimum(griffhand(*achse(x,y,z,HR2,VA)),griffhand(*achse(x,y,z,HL2,VS)))+.003*noise(x,y,z,40,7)
# ---- Axt: X zur Schneide, W am Stiel hoch
AH=1.18
def axt(x,y,z): X,Y,W=achse(x,y,z,HR2,VA); return -X,Y,W
BG,BH=1.07,1.27
def blattform(X,W): # >0 innen, Maße vor Vergrößerung BG
    X=X/BG; w=(W-AH)/BH; r=np.hypot(X+.10,w*.92); k=.70-r; k=np.minimum(k,np.hypot(X-.20,w-.47)-.345-.0*X); k=np.minimum(k,np.hypot(X-.13,w+.50)-.375); k=np.minimum(k,X+.02); k=np.where(np.abs(w)>.62,-.1,k)
    for a,q,sp in((.42,.075,.9),(-.08,.095,1.1),(-.47,.06,.8),(.17,.04,.7),(-.28,.045,1.)): # Scharten in der Schneide
        cx,cw=-.10+.72*np.cos(a),.72*np.sin(a)/.92; u,v=rot(X-cx,w-cw,-a); k=np.minimum(k,(np.abs(v)*sp-(u+q))*.75)
    return k*BG,r
def blatt(x,y,z):
    X,Y,W=axt(x,y,z); k,r=blattform(X,W); w=(W-AH)/BH; Xo=X; X=X/BG; di=.066-.030*step(.05,.30,X); d=np.maximum(np.abs(Y)-di,-k); d=np.maximum(d,(r-.600)*BG)
    d=np.maximum(d,-(np.hypot(X-.30,w-.02)-.040)); ri=np.minimum(linie(X,w,[(.34,.03),(.42,.10),(.45,.06),(.62,.12)]),linie(X,w,[(.42,.10),(.47,.20)])); d=np.maximum(d,-np.maximum(ri-.008,.012-np.abs(Y)))
    for a,b in(((.16,-.13),(.42,-.36)),((.16,.12),(.38,.36)),((.40,-.20),(.52,-.10))): d=np.maximum(d,-np.maximum(linie(X,w,[a,b])-.012,di-.014-np.abs(Y)))
    d=su(d,np.maximum(np.maximum(np.abs(Y)-di-.014,-k),np.maximum(np.abs(k-.030)-.016,r-.565)),.004); d=np.maximum(d,-np.maximum(np.maximum(np.abs(r-.545)-.008,.060-k),di-.012-np.abs(Y)))
    for a_ in(-.20,.0,.20): d=np.minimum(d,np.sqrt((X+.10-.49*np.cos(a_))**2+(w*.92-.49*np.sin(a_))**2+(np.abs(Y)-di+.004)**2)-.024) # Nieten
    X=Xo; w=W-AH; au=box(X,Y,w,(.085,.090,.155),.012); d=su(d,au,.012); dorn=tube(X,Y*1.0,w,bez([(-.05,0,.02),(-.24,0,.05),(-.40,0,-.10)],16),lambda t:.082*(1-t)**.8+.004)[0]; dorn=np.maximum(dorn,np.abs(Y)*.8+np.abs(0*X)-.045); d=np.minimum(d,dorn)
    return d*.85+hammer(x,y,z,.003)+narben(X,Y,w,40,51,[(-.1,.5),(-.06,-.03),(-.5,.5)],.26,.009,.016)
def schneide(x,y,z): X,Y,W=axt(x,y,z); k,r=blattform(X,W); d=np.maximum(np.maximum(np.abs(Y)-.052+.040*step(.575,.70,r),-k),(.590-r)*BG); return d*.8+narben(X,Y,W-AH,40,52,[(.45,.80),(-.05,-.01),(-.65,.65)],.13,.006,.012)
def stiel(x,y,z):
    X,Y,W=axt(x,y,z); X=X-.018*s(W*3.1); w=np.arctan2(Y,X); r=np.hypot(X,Y); f=.052+.008*s(W*7)+.007*np.abs(s(w*3+W*2.5))+.004*s(w*11+W*4); return np.maximum(np.maximum(r-f,W-1.46),-W-.70)
def wickel(x,y,z): # Lederband am Stiel, Riemen am Axtkopf
    X,Y,W=axt(x,y,z); r=np.hypot(X-.018*s(W*3.1),Y); w=np.arctan2(Y,X); u=(W/.052+w/(2*np.pi))%1; d=np.maximum(np.abs(r-.060-.018*u)-.018,np.minimum(np.abs(W)-.25,np.abs(W-.90)-.075)); w2=W-AH; kr=np.maximum(np.minimum(linie(X,w2,[(-.10,-.13),(.11,.13)]),linie(X,w2,[(-.10,.13),(.11,-.13)]))-.024,np.abs(np.abs(Y)-.094)-.018); return np.minimum(d,kr)
def beschlagaxt(x,y,z): X,Y,W=axt(x,y,z); r=np.hypot(X-.018*s(W*3.1),Y); d=np.maximum(np.abs(r-.055)-.034,np.minimum(np.abs(W-AH-.20)-.030,np.abs(W-AH+.20)-.030)); d=np.minimum(d,np.maximum(r-.085+.10*np.abs(W+.66),np.abs(W+.66)-.07)); d=np.minimum(d,cap(X,Y,W,(0,0,-.70),(0,0,-.86),.050,.004)); return np.minimum(d,cap(X,Y,W,(0,0,1.44),(0,0,1.62),.055,.004))
# ---- Sack
SM=V(.46,.50,1.74)
def sack(x,y,z):
    X,Y,W=x-SM[0],y-SM[1],z-SM[2]; X,W=rot(X,W,.16); w=np.arctan2(Y,X); t=cl((W+.55)/1.15,0,1); R=.53*np.sqrt(np.maximum(1-((t-.36)/.70)**2,.0))*(t<.36)+.53*(1-.58*step(.36,.88,t))*(t>=.36)+.16*step(.90,1,t); f1=np.abs(s(w*4.5+.7*s(W*5)+.6)); f2=np.abs(s(w*9+1.3*s(W*4))); o=step(.35,.95,t); R=R-.060*(1-f1)**2*(.25+o)-.022*(1-f2)**2*(.4+o); r=np.hypot(X,Y*1.12); d=np.maximum(np.maximum(r-R,W-.60),-W-.56)
    for (px,py,pz),b,q in(((.36,-.18,.02),(.15,.10,.13),.6),((.15,-.36,-.16),(.12,.09,.15),.9),((.34,.2,-.2),(.14,.14,.1),.3)): u,v=rot(X-px,Y-py,q); u,v2=rot(u,W-pz,.5); d=su(d,box(u,v,v2,b,.02),.09) # Kanten der Beute drücken durch
    d=np.maximum(d,-np.maximum(r-.20,.42-W)) # offene Mündung
    u,v=X-.22,W-.08; e=np.maximum(np.abs(u)-.10,np.abs(v)-.085); d=np.where(Y<0,d-.012*step(.006,-.004,e)-.012*step(.012,.004,np.abs(e-.012))*(s((X+W)*110)>0),d); return d*.65+.005*noise(x,y,z,36,14)
def strick(x,y,z): # Seil von der Faust über die Schulter um den Sack, verdrillt
    P=np.r_[bez([HL2-VS*.26,HL2,HL2+VS*.35,V(.56,-.16,1.96),V(.52,.10,2.08)],40)]; d,t=tube(x,y,z,P,lambda t:.036); X,Y,W=x-SM[0],y-SM[1],z-SM[2]; X,W=rot(X,W,.16); r=np.hypot(X,Y*1.12); w=np.arctan2(Y,X); e=np.hypot(r-.262,W-.36-.02*s(w*2))-.036; d=d-.012*np.abs(s(t*75)); e=e-.012*np.abs(s(w*17+(W-.36)*30));     sk=sack(x,y,z)/.65-.012; zz=W+.10
    for a_,b_ in((.75,.55),(-.75,.55),(0,-1)): # Netz aus Stricken
        q=X*a_+zz*b_*1.0 if b_>0 else zz+.12*s(w); q=q/np.hypot(a_,b_) if b_>0 else q; f=np.hypot(sk,q)-.030-.008*np.abs(s((X-Y+zz)*38)); e=np.minimum(e,np.maximum(f,W-.34))
    return np.minimum(d,e)
def beute(x,y,z): # Schwertgriff und Kelch ragen heraus (Bronze)
    X,Y,W=x-SM[0],y-SM[1],z-SM[2]; X,W=rot(X,W,.16); a,w=rot(X+.10,W-.60,-.28); d=np.maximum(np.hypot(a,Y)-.034-.008*np.abs(s(w*70)),np.abs(w-.20)-.17); d=np.minimum(d,box(a,Y,w-.05,(.17,.030,.032),.008)); d=np.minimum(d,np.maximum(np.maximum(np.abs(a)+np.abs(w-.42),np.abs(Y)+np.abs(w-.42))-.075,-9))
    a,w=rot(X-.12,W-.56,.45); r=np.hypot(a,Y+.04); R=.030+.085*step(.12,.30,w)+.05*step(.06,.0,w); k=np.maximum(np.abs(r-R)-.018 if False else r-R-.012*np.abs(s(np.arctan2(Y+.04,a)*4)),np.abs(w-.18)-.19); k=np.maximum(k,-np.maximum(r-.085,.22-w)); return np.minimum(d,k)
def beute2(x,y,z): # Rand eines gestohlenen Schildes hinter dem Sack
    X,Y,W=x-.72,y-.62,z-1.86; X,W=rot(X,W,-.35); r=np.hypot(X,W); n=np.abs(((np.arctan2(X,W)/(2*np.pi)*14)%1)-.5); d=np.maximum(np.abs(Y+.3*r*r)-.045,r-.47); d=su(d,np.maximum(np.abs(Y+.3*r*r)-.068,np.abs(r-.445)-.032),.005); return np.minimum(d,np.sqrt((n*2.7)**2*.1+(r-.445)**2+(Y+.06+.045)**2)-.022)+hammer(x,y,z,.006)
# ---- Beine
FX=(-.36,.36)
def fuss(x,y,z): a=np.abs(x)-.42; return rot(a,y+.06*np.sign(-x)*0+(.10*(x>0)-.02),-.26)
def treter(x,y,z): # Lederstiefel, kantig, mit Sohle und Eisenspitze
    a,Y=fuss(x,y,z); w=.150-.22*cl(-Y-.28,0,.3)**1.3; h=.27+.55*cl(Y+.16,-.30,.0)+.25*cl(Y+.16,0,.2); d=np.maximum(np.maximum(np.abs(a)-w-.02*s(z*9),np.maximum(-Y-.50,Y-.17)),z-h); d=np.maximum(d,(np.abs(a)*.7+z*.7-.7*(w+h)+.05)); d=np.maximum(d,(z*.75-Y*.66-.40)); so=np.maximum(np.maximum(np.abs(a)-w-.028,np.maximum(-Y-.53,Y-.20)),np.abs(z-.030)-.032); d=su(d,so,.008); d=d-.012*step(.014,.003,np.abs(Y+.22+.12*z))
    r=np.hypot(a,Y-.0); d=su(d,np.maximum(r-.165-.03*step(.3,.6,z),np.abs(z-.36)-.28),.04); return np.maximum(d,-z)+.006*noise(x,y,z,30,16)+narben(a,Y,z,18,61,[(-.18,.18),(-.5,-.1),(0,.4)],.14,.008,.014)
def kappen(x,y,z): # Eisenspitzen mit Dorn, dazu eine gestohlene Kniekachel links
    a,Y=fuss(x,y,z); w=.168-.22*cl(-Y-.28,0,.3)**1.3; h=.285+.55*cl(Y+.16,-.30,.0); d=np.maximum(np.maximum(np.abs(a)-w-.012,np.maximum(-Y-.535,Y+.30+.05*np.abs(s(a*18)))),np.maximum(z-h,.045-z)); d=np.maximum(d,(np.abs(a)*.7+z*.7-.7*(w+h)+.045)); d=su(d,cap(a,Y,z,(0,-.50,.11),(0,-.70,.21),.056,.004),.015)
    kn=np.maximum(np.maximum(ell(a,Y+.09,z-.62,(.17,.17,.20)),a*.6-Y*.75-.215),-a*.6-Y*.75-.215); kn=np.maximum(np.maximum(kn,-kn-.05),Y+.10); kn=su(kn,cap(a,Y,z,(0,-.23,.64),(0,-.42,.72),.052,.004),.012); return np.where(x>0,np.minimum(d,kn),d)+hammer(x,y,z,.006)
def fellbein(x,y,z): # Fellstulpen, gerichtet nach unten
    R=np.random.RandomState(17); Q=[]
    for sg in(-1,1):
        for j,(z1,n,L,r) in enumerate(((.38,7,.27,.17),(.56,7,.29,.185))):
            for i in range(n): th=(i+.5*j)/n*2*np.pi; A=V(sg*.42+s(th)*r,-c(th)*r+.02-.10*(sg>0),z1); Q.append(straehne(R,A,V(s(th)*.45,-c(th)*.45,-1),V(s(th),-c(th),.3),L,.155,.0))
    return zotten(x,y,z,Q)
# Zusammengefasst nach Werkstoff und Knochen, damit das Spiel nur 20 Teile bekommt
T={'kopf':(eint(maske,kappe),[(-.50,.50),(-1.06,.10),(1.44,2.48)],.0085,'dunkel'),'glutaugen':(glutaugen,[(-.42,.42),(-.98,-.44),(1.72,2.14)],.008,'glut'),'hauer':(eint(zaehne,bartring),[(-.66,.66),(-1.08,-.42),(1.45,2.24)],.008,'knochen'),'haar':(eint(maehne,bart),[(-.70,.70),(-1.26,.84),(.76,3.08)],.010,'rot'),
'fell':(fell,[(-1.34,1.34),(-1.06,1.10),(.86,2.34)],.010,'fell'),'gurt':(eint(wams,riemen),[(-.68,.68),(-.66,.60),(.95,1.78)],.009,'leder'),'schmuck':(eint(kette2,trophaee,dornen),[(-1.44,.66),(-.86,.22),(.62,2.42)],.0085,'knochen'),
'rock':(rock,[(-.98,.98),(-.92,.92),(.26,1.10)],.0095,'stoff'),'schurzfell':(schurzfell,[(-1.14,1.14),(-1.12,1.12),(.30,1.20)],.010,'fell'),'fahne':(fahne,[(-.30,.30),(-.96,-.4),(.22,1.08)],.008,'rot'),
'fleisch':(fleisch,[(-1.34,1.28),(-.80,.32),(.96,1.90)],.0095,'haut'),'binden':(binden,[(-1.34,1.28),(-.80,.30),(.92,1.80)],.0085,'leder'),'stulpe':(stulpe,[(.60,1.36),(-.74,.04),(.98,1.60)],.008,'silber'),'achsel':(achsel,[(-1.36,-.40),(-.52,.52),(1.14,2.12)],.0085,'silber'),'pranken':(pranken,[(-1.24,.86),(-.90,-.24),(.88,1.68)],.008,'leder'),
'blatt':(eint(blatt,schneide,beschlagaxt),[(-1.72,-.42),(-.66,-.32),(.20,3.20)],.008,'silber'),'stiel':(eint(stiel,wickel),[(-1.20,-.70),(-.68,-.28),(.36,2.64)],.008,'holz'),
'sack':(eint(sack,strick),[(-.34,1.20),(-.96,1.20),(1.02,2.46)],.010,'stoff'),'beute':(eint(beute,beute2),[(.0,1.26),(.25,.76),(1.34,3.00)],.008,'bronze'),
'treter':(treter,[(-.80,.80),(-.76,.40),(-.01,.72)],.009,'leder'),'kappen':(kappen,[(-.84,.84),(-.90,-.04),(-.01,.90)],.008,'silber'),'fellbein':(fellbein,[(-.94,.94),(-.70,.54),(.02,.74)],.010,'fell'),'sockel':T['sockel']}
# --- BLENDER ---
AN=dict(glutaugen='kopf',kopf='kopf',hauer='kopf',haar='kopf',fell='rumpf',gurt='rumpf',schmuck='rumpf',rock='huefte',schurzfell='huefte',fahne='huefte',fleisch='arm',binden='arm',stulpe='armL',achsel='rumpf',pranken='hand',blatt='handR',stiel='handR',sack='mantel',beute='mantel',treter='bein',kappen='bein',fellbein='bein')
GEW=dict(glutaugen=.15,kopf=2.8,hauer=1.0,haar=1.9,fell=1.9,gurt=.6,schmuck=1.4,rock=.6,schurzfell=1.3,fahne=.4,fleisch=.6,binden=.6,stulpe=.5,achsel=1.3,pranken=1.0,blatt=1.6,stiel=.5,sack=1.1,beute=.8,treter=.5,kappen=.6,fellbein=.8)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.22,1.82),'rumpf'),handR=((-1.0,-.36,1.14),'armR'),armR=((-.72,-.08,1.62),'rumpf'),armL=((.72,-.08,1.60),'rumpf'),mantel=((.5,.05,2.0),'rumpf'))
def HIEB(t): # weit über die Schulter ausholen, dann den ganzen Körper in den Hieb werfen
    a=e(0,.36,t)-e(.36,.52,t); b=e(.36,.52,t)-e(.70,1,t); return {'huefte':((-4*a+8*b,0,18*a-22*b),(0,.05*a-.16*b,-.05*b)),'rumpf':((-14*a+18*b,0,14*a-20*b),o3),'kopf':((10*a-14*b,0,-20*a+22*b),o3),'armR':((-88*a+18*b,0,-10*a+10*b),o3),'handR':((34*a+42*b,0,0),o3),'armL':((-6*a+8*b,0,0),o3),'beinR':((-14*a+16*b,0,0),o3),'beinL':((8*a-16*b,0,0),o3),'mantel':((-4*a+10*b,0,0),o3)}
