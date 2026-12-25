# Speerträger: hoher Kammhelm, überlanger Spieß mit breitem Blatt, kleiner Rundschild am Arm, Schuppenrock
exec(open(os.path.join(os.path.dirname(_k),'bogen.py')).read().split('# --- Kopf')[0]) # gemeinsame Helfer (blatt, lokal, falte, hand, leder)
HR,HL=np.array([-1.04,-.44,1.22]),np.array([.92,-.56,1.24])
GS=einh(V(-.10,-.05,1)); GL=einh(V(.35,.10,.94)) # Spießachse, Griff am Schild
# --- Kopf
def _gl(x,y,z): # Glocke mit Nackenschirm
    a=np.abs(x); zz=z-Z; d=ell(a+.02,y-.02,zz-.03,(.385,.43,.44)); d=su(d,box(a*.92,y+.06,zz+.20,(.325,.34,.26),.12),.08); n=ell(x,y-.16,zz+.36,(.40,.42,.16)); return su(d,n,.08)
def _schl(x,z): # T-förmiger Sehschlitz, innen < 0
    a=np.abs(x); zz=z-Z; au=np.maximum(np.abs(zz+.020-(a-.17)*.32)-.088*(1-.55*cl(np.abs(a-.16)/.18,0,1)**2),np.abs(a-.170)-.155); sp=np.maximum(a-(.030+.075*step(-.12,-.50,zz)),zz+.05); return np.minimum(au,sp)
def helm(x,y,z):
    a=np.abs(x); zz=z-Z; d=_gl(x,y,z); vorn=step(.05,-.15,y); d=np.maximum(d,-(zz+.40+vorn*(.16*step(.30,.06,a)-.04))); e=_schl(x,z)
    d=su(d,np.maximum(np.maximum(d-.032,np.abs(e-.030)-.026),y+.05),.008) # Wulstrand um die Augen
    nas=np.maximum(np.maximum(a-(.034+.03*step(-.05,.25,zz)),d-.055),np.maximum(y,-(zz+.18))); 
    d=np.maximum(d,-np.maximum(e,y+.10)); d=su(d,nas,.012); br=np.abs(zz-.125-.42*np.maximum(a-.05,0)*step(.34,.1,a))-.026; d=su(d,np.maximum(np.maximum(d-.040,br),y-.0),.010)
    o=np.minimum(9,np.abs(np.hypot(y-.10,zz+.02)-.17)-.012); d=d+.016*step(.012,0,o)*(a>.25)+.016*step(.012,0,np.abs(np.hypot(y-.10,zz+.02)-.09)-.012)*(a>.25)
    d=np.maximum(d,-ell(x,y-.02,zz+.05,(.31,.35,.40))); return d+.030*np.maximum(0,noise(x,y,z,8,41)-.25)+hammer(x,y,z,.002)+narben(x,y,z,20,5,[(-.42,.42),(-.5,.1),(-.35+Z,.45+Z)],.2,.010,.013)
def gesicht(x,y,z): return ell(x,y-.04,z-Z+.04,(.27,.27,.36))
def augen(x,y,z): a=np.abs(x); return ell(a-.150,y+.225,z-Z+.018-(a-.15)*.40,(.092,.050,.040))
def _kamm(y,zz): # Kamm um die Glocke: Winkel (Stirn 2.35 bis Nacken -.75), Abstand, Außenrand
    th=np.arctan2(zz-.02,y-.06); return th,np.hypot(y-.06,zz-.02),np.interp(th,[-.75,.1,.9,1.6,2.1,2.35],[.98,1.02,1.08,1.02,.88,.74]),-.75,2.35
def kamm(x,y,z): # Rosshaar: fächerförmige Büschel mit gezacktem Rand
    zz=z-Z; th,r,R,w0,w1=_kamm(y,zz); q=th*5.4; R=R-.10*(1-(1-np.abs((q%1)-.5)*2)**.7)-.17*s(np.floor(q)*7.7)**4-.06*s(np.floor(q)*3.1)**2; u=cl((r-.46)/.4,0,1); dk=.070+.050*u-.022*np.abs(((q%1)-.5)*2)**2; d=np.maximum(np.maximum(np.abs(x)-dk,r-R),np.maximum(.42-r,np.maximum(w0-th,th-w1)*.5)); return (d+.018*np.abs(s(th*38+r*2))*(.5+u))*.75
def kammschiene(x,y,z):
    zz=z-Z; th,r,R,w0,w1=_kamm(y,zz); d=np.maximum(np.maximum(np.abs(x)-.105,np.abs(r-.485)-.055),np.maximum(-.75-th,th-w1-.02)*.5); return su(d,np.maximum(np.maximum(np.abs(x)-.125,np.abs(r-.520)-.022),np.maximum(-.75-th,th-w1-.03)*.5),.008)+.022*step(.10,.03,np.abs(((th*3.2)%1)-.5))*(np.abs(x)<.085)
def lauf(U,W,P): # vorzeichenbehafteter Abstand zu einer Linie, Lage 0..1, Überstand am Ende
    d=np.full(U.shape,9.,np.float32); T_=np.zeros(U.shape,np.float32); S_=np.ones(U.shape,np.float32); n=len(P)-1
    for i in range(n):
        a,b=P[i],P[i+1]; ex,ey=b-a; h=cl(((U-a[0])*ex+(W-a[1])*ey)/(ex*ex+ey*ey),0,1); q=np.hypot(U-a[0]-ex*h,W-a[1]-ey*h); m=q<d; d=np.where(m,q,d); T_=np.where(m,(i+h)/n,T_); S_=np.where(m,np.sign((U-a[0])*ey-(W-a[1])*ex),S_)
    v=einh(P[-1]-P[-2]); u=einh(P[1]-P[0]); e=np.where(T_>.9,(U-P[-1][0])*v[0]+(W-P[-1][1])*v[1],-9); e=np.maximum(e,np.where(T_<.1,(P[0][0]-U)*u[0]+(P[0][1]-W)*u[1],-9)); return d*S_,T_,e
def bart(x,y,z): # ein schwerer, verfilzter Bart, unten in Spitzen zerfranst
    n,t,e=lauf(y,z,bez([(-.16,2.0),(-.50,1.96),(-.60,1.62),(-.50,1.22)],24)); A=.115-.03*t; B=.235+.05*s(t*2.6)-.06*t; w=np.arctan2(n/A,x/B); q=(np.sqrt((n/A)**2+(x/B)**2)-1)*np.minimum(A,B); u=x+.03*s(z*14); q=q+.050*falte(u*15+.6*s(z*7),1.2)+.018*falte(u*33-z*6,1.6); en=(1-t)*.85; return np.maximum(np.maximum(q,e),(.40*(1-zack(u/.115+.5,3))+.5*np.abs(x)-en+.02)*.45)*.75
# --- Rumpf
def _leib(x,y,z): t=cl((z-1.1)/.6,0,1); return (np.sqrt((x/(.44+.10*t))**2+((y+.02)/(.37+.05*t))**2)-1)*.42
def brust(x,y,z): # Bronzepanzer mit scharfem Grat und Bauchschienen
    a=np.abs(x); e=_leib(x,y,z); e=su(e,np.maximum(ell(a-.19,y+.24,z-1.56,(.25,.20,.20)),-1),.06); d=np.maximum(e,np.abs(z-1.45)-.40); d=np.maximum(d,-(z-1.86+.0)-9)
    for i in range(3): zi=1.36-.10*i-.10*a; b=np.maximum(np.maximum(e-.040+.030*cl((zi-z)/.10,0,1)*-1,np.abs(z-zi+.045)-.050),-9); d=su(d,b,.004); d=d+.014*step(.012,0,np.abs(z-zi-.006))
    d=su(d,np.maximum(np.maximum(e-.050,a-.030),np.maximum(y,np.abs(z-1.53)-.24)),.014); u=np.abs(np.hypot(a-.20,(z-1.585))-.105)-.014; d=np.where(y<0,d+.018*step(.014,0,u),d); return d+hammer(x,y,z,.0015)+narben(x,y,z,14,4,[(-.45,.45),(-.55,-.2),(1.1,1.8)],.2,.010,.013)
def kragen(x,y,z): # grober Fellkragen in breiten Spitzen
    d=leer(x)
    for i,(n,z0,R,L,w) in enumerate(((11,1.80,.36,.40,.17),(9,1.88,.30,.34,.16))):
        for j in range(n): g=(j+.5*(i%2))/n*2*np.pi+.2; o=V(np.sin(g)*1.30,-np.cos(g),0); d=d if np.cos(g)>.45 else blatt(d,x,y,z,o*R+V(0,.02,z0),o*.85+V(.12*np.cos(j*2.3),0,-.62),o*.4+V(0,0,1),L*(1+.15*np.sin(j*4.1)),w,-.10,.034,.30)
    return su(d,np.maximum(ell(x/1.2,y,z-1.78,(.42,.42,.15)),-y-.12),.03)+.012*np.abs(noise(x*1.0,y,z*.5,34,6))
def rock(x,y,z): # Schuppenrock: drei Reihen großer Schuppen
    th=np.arctan2(x,-y); d=np.full(x.shape,9.,np.float32); r=np.sqrt(x*x+(y*1.08)**2)
    for i in range(4):
        z1=1.10-i*.135; h=.235; n=17; q=th/(2*np.pi)*n+.5*(i%2); k=np.floor(q); u=q-k-.5; m=k%n; t=cl((z1-z)/h,-.2,1.3); R=.475+.055*i+.095*t; w=u*2*np.pi*R/n; hw=np.pi*R/n; e=r-R-.040*(1-(2*u)**2)-.012*s(m*4.1+i*2)*t
        unten=z1-h+.012*s(m*2.7+i)+.150*(np.abs(u)*2)**2.2; ka=np.minimum(hw*.95-np.abs(w),z-unten); p=np.maximum(np.maximum(np.maximum(e-.022,-e-.075),-ka),z-z1); p=su(p,np.maximum(np.maximum(np.abs(e-.016)-.022,ka-.024),np.maximum(-ka,z-z1)),.008); p=su(p,np.maximum(np.maximum(np.abs(e-.018)-.026,np.abs(w)-.012),np.maximum(-ka,z-z1)),.010); d=np.minimum(d,p)
    return d+narben(x,y,z,24,7,[(-1,1),(-.9,-.3),(.4,1.05)],.2,.009,.012)
def unterrock(x,y,z): # roter Stoff unter den Schuppen, vorn ein breites Tuch
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.08); t=cl((1.0-z)/.6,0,1.3); R=.42+.24*t+falte(th*6+.6*s(th*3),1.8)*.075*(.3+t); d=np.maximum(np.maximum(np.abs(r-R)-.026,z-.95),.34+.20*zack(th*3.1,3)-z)*.6
    e=r-(.590+.36*(1.10-z)); lo=.36+.55*np.abs(x)+.17*zack(x*11+.2,2); w=.135+.06*(1.1-z); q=np.maximum(np.maximum(np.abs(e-.020*s(x*30))-.026,np.abs(x)-w),np.maximum(np.maximum(z-1.10,(lo-z)*.8),y)); 
    for a_,b_,h_ in((-.07,.66,.07),(.09,.55,.09),(.03,.84,.035)): q=np.maximum(q,-(np.sqrt(((x-a_)/.026)**2+((z-b_)/h_)**2)-1)*.018)
    return np.minimum(d,q*.85)
def guertel(x,y,z):
    r=np.sqrt((x/.505)**2+(y/.445)**2); e=(r-1)*.46; W=z-1.115; d=np.maximum(np.abs(e)-.040,np.abs(W)-.085); d=su(d,np.maximum(np.abs(e-.012)-.040,np.abs(np.abs(W)-.066)-.018),.006); th=np.arctan2(x,-y); k=np.abs(((th/.30+.5)%1)-.5)*.30*.48; return d+.016*step(.012,0,np.abs(k+np.abs(W)*.8-.045)-.004)*(np.abs(W)<.045)
def schnalle(x,y,z): # runde Platte mit Sonnenrad
    Y=y+.50; W=z-1.115; r=np.hypot(x,W); w=np.arctan2(W,x); d=np.maximum(np.abs(Y)-.030,r-.165); d=su(d,np.maximum(np.abs(r-.150)-.022,np.abs(Y+.015)-.042),.008); return su(d,schaedel(x/1.25,(Y+.030)/1.25,(W-.015)/1.25)*1.25,.012)
def schulter(x,y,z): # drei breite Bronzeschienen, jede mit Grat und Spitze
    d=leer(x); a=np.abs(x)
    for i in range(3):
        X,W=rot(a-.62-.085*i,z-1.70+.135*i,.28); R=(.300-.004*i,.335-.008*i,.290-.01*i); e=ell(X,y,W,R); ph=np.arctan2(y,X+.10); fl=.115*cl((.10-W)/.22,0,1.3)**2; sp=-.02+.10*step(.55,0,np.abs(ph)); k=W+sp; e=e-fl+.026*step(.16,.04,np.abs(((ph*2.6+.5)%1)-.5))*step(.02,.06,k); q=np.maximum(np.maximum(np.abs(e)-.024,-k*.85),-(X+.16)); q=su(q,np.maximum(np.maximum(np.abs(e-.012)-.030,np.abs(k-.024)-.022),-(X+.16)),.010); q=su(q,np.maximum(np.maximum(np.abs(e-.018)-.030,np.abs(y)-.020),np.maximum(-k*.85,-(X+.05))),.014); d=np.minimum(d,q)
    for yy,zz,L in((0,2.0,.34),(-.20,1.92,.24),(.20,1.92,.24)): d=su(d,cap(a,y,z,(.70,yy,zz-.06),(.80+.4*L,yy*1.5,zz+L*.8),.070,.004),.025)
    return d+hammer(x,y,z,.002)+narben(a,y,z,16,9,[(.6,1.2),(-.4,.1),(1.3,2.0)],.2,.010,.014)
# --- Arme
def _arme():
    for S_,H in((V(-.68,.0,1.60),HR),(V(.68,.0,1.60),HL)): yield S_,V(H[0]*1.04,.10,1.28),H+V(0,.11,.0),H
def aermel(x,y,z):
    d=leer(x)
    for S_,E,U,H in _arme():
        for A_,B_,r0,r1 in((S_,E,.165,.140),(E,U,.140,.100)):
            v=B_-A_; l=((x-A_[0])*v[0]+(y-A_[1])*v[1]+(z-A_[2])*v[2])/(v@v); d=su(d,(cap(x,y,z,A_,B_,r0,r1)-falte(l*8+.9*s(np.arctan2(y-A_[1],x-A_[0])*2),2)*.045)*.75,.03)
    return d
def schiene(x,y,z): # Armschienen aus vier langen Blättern
    d=leer(x)
    for S_,E,U,H in _arme():
        v=einh(U-E); L=np.linalg.norm(U-E); a=einh(np.cross(v,V(0,0,1))); b=np.cross(a,v); l=(x-E[0])*v[0]+(y-E[1])*v[1]+(z-E[2])*v[2]; r=np.sqrt(np.maximum((x-E[0])**2+(y-E[1])**2+(z-E[2])**2-l*l,0))
        for g in(.16,.90): d=np.minimum(d,np.maximum(np.abs(r-.150)-.030,np.abs(l-g*L)-.045))
        for w in np.arange(6)*1.0472: o=a*np.cos(w)+b*np.sin(w); d=blatt(d,x,y,z,U-v*.02+o*.135,-v+o*.08,o,L*1.15,.092,.0,.022,.45)
    return d
def haende(x,y,z): return np.minimum(hand(x,y,z,HR,GS),hand(x,y,z,HL,GL))+leder(x,y,z,.6)
# --- Beine: Stoffhose, Lederstiefel, Bronzeschienen
def _fuss(x,y): return rot(np.abs(x)-.29,y,-.24)
def bein(x,y,z): a=np.abs(x); return cap(a,y,z,(.29,.02,.42),(.19,0,1.02),.165,.20)*.8-falte(z*15+.8*s(np.arctan2(y,a-.25)*2),2)*.03
def stiefel(x,y,z):
    a,q=_fuss(x,y); t=cl((q+.60)/.80,0,1); hw=.165*step(-.25,.40,t)**.8; H=.095+.22*step(.12,.85,t); f=np.maximum(np.abs(a)-hw*(1-.5*cl(z/H,0,1)**2.4),np.maximum(z-H,np.abs(q+.20)-.40))*.75; f=f+.014*falte(q*24+a*3,2)*step(.02,.12,z)*(t>.25)*(t<.8)
    r=np.hypot(a,q-.05); R=.155+.06*step(.15,.62,z); sch=np.maximum(r-R+.020*np.abs(s(z*26+np.arctan2(a,-q))),np.abs(z-.34)-.30); so=np.maximum(np.abs(a)-hw-.022,np.maximum(np.abs(z-.025)-.027,np.abs(q+.20)-.425))*.8; return np.maximum(np.minimum(su(f,sch,.04),so),-z)+leder(x,y,z,.7)
def beinschiene(x,y,z): # Schienbein mit Kniescheibe, Zehenkappe
    d=leer(x)
    for sg in(-1,1):
        def P(a,q,zz): A,B=rot(a,q,.24); return V(sg*(A+.29),B,zz)
        def D(a,q,zz): A,B=rot(a,q,.24); return V(sg*A,B,zz)
        d=blatt(d,x,y,z,P(0,-.205,.60),D(0,.02,-1),D(0,-1,0),.50,.150,.04,.024,.55); d=blatt(d,x,y,z,P(0,-.235,.48),D(0,-.12,1),D(0,-1,0),.34,.150,.10,.024,.5)
        for i in range(2): d=blatt(d,x,y,z,P(0,-.16-.16*i,.285-.085*i),D(0,-1,-.36),D(0,-.4,1),.30,.150-.015*i,-.05,.022,.60)
    return np.maximum(d,-z)
# --- Spieß
WS=1.62 # Beginn des Blatts über der Hand
def schaft(x,y,z): X,Y,W=achsen(HR,GS,x,y,z); return np.maximum(cap(X,Y,W,(0,0,-1.04),(0,0,WS+.05),.046),-9)-.006*np.abs(s(W*34+np.arctan2(Y,X)))*(np.abs(W)<.34)
def _bl(W): t=(W-WS)/.98; return t,.275*step(-.05,.24,t)*(1-cl((t-.22)/.78,0,1)**1.35)
def spiess(x,y,z): # breites Blatt mit Mittelgrat, Parierhaken und Tülle; unten ein Erdsporn
    X,Y,W=achsen(HR,GS,x,y,z); X,Y=rot(X,Y,-.12); a=np.abs(X); t,b=_bl(W); k=np.minimum((b-a)*.8,(1-t)*.98*.5); dk=.008+.030*step(0,.075,k); d=np.maximum(np.maximum(np.abs(Y)-dk,-k),np.maximum(WS-W,W-WS-.98)); d=d+.014*step(.012,.004,np.abs(a-b*.52)-.006)*(t>.12)*(t<.72); d=su(d,np.maximum(np.abs(Y)*.9+a*.55-.050*(1-.75*cl(t,0,1)),np.abs(t-.42)-.44),.012)
    h=tube(a,Y,W,bez([(.02,0,WS-.03),(.26,0,WS-.14),(.42,0,WS-.02),(.42,0,WS+.22)],24),lambda q:.060*(1-q)**.7+.004)[0]; d=su(d,np.maximum(h,np.abs(Y)-.034),.02); tu=np.maximum(np.hypot(X,Y)-.068-.012*(np.abs(((W/.10)%1)-.5)>.36),np.abs(W-WS+.13)-.17); d=np.minimum(d,tu)
    return np.minimum(d,cap(X,Y,W,(0,0,-.98),(0,0,-1.17),.065,.008))
def wimpel(x,y,z): # rote Wicklung mit zwei flatternden Enden unter dem Blatt
    X,Y,W=achsen(HR,GS,x,y,z); w=np.arctan2(Y,X); d=np.maximum(np.hypot(X,Y)-.078-.022*np.abs(s(W*40+w)),np.abs(W-WS+.42)-.10)
    for L,ph,q0 in((.62,0,-.40),(.46,1.8,-.46)): u=-X; f=.06*s(u*9+ph)+.02; c_=WS+q0-.30*u-.25*u*u; hw=.085+.05*u/L; v=(W-c_)/hw; e=u-L+.16*(1-np.abs(np.abs(v)-.5)*2); d=np.minimum(d,np.maximum(np.maximum(np.abs(Y-f)-.024,(np.abs(W-c_)-hw)*.8),np.maximum(-u,e*.6))*.75)
    return d
# --- Schild: klein, rund, gewölbt, am linken Unterarm
def sk(x,y,z): X,Y,W=x-1.0,y+.80,z-1.22; X,Y=rot(X,Y,.42); Y,W=rot(Y,W,-.08); r=np.hypot(X,W); return X,Y+.42*r*r-.02,W,r
def schild(x,y,z): # Holzbohlen mit Kerben
    X,Y,W,r=sk(x,y,z); g=np.abs(((X/.155)%1)-.5)*.155; return np.maximum(np.abs(Y)-.034,r-.44)+.016*step(.014,.0,g)+.008*np.abs(s(X*70+3*noise(X,0*X,W,3,8)))+narben(X,Y,W,14,6,[(-.4,.4),(-.05,-.03),(-.4,.4)],.34,.012,.020)
def beschlag(x,y,z): # Rand, Speichen, spitzer Buckel
    X,Y,W,r=sk(x,y,z); w=np.arctan2(W,X); d=np.maximum(np.abs(Y)-.058,np.abs(r-.430)-.048); d=su(d,np.maximum(np.abs(Y+.02)-.060,np.abs(np.abs(r-.430)-.034)-.014),.008); d=d+.016*step(.10,.03,np.abs(((w/(2*np.pi)*12)%1)-.5))*(np.abs(r-.43)<.024)
    q=np.abs((((w/(2*np.pi)*4+.5)%1)-.5)*2*np.pi/4*r); sp=np.maximum(np.maximum(q-.028-.10*(r-.20)*(r-.2)*4,np.abs(Y+.02)-.042),np.abs(r-.27)-.17); d=su(d,sp,.012); bu=np.maximum(np.abs(Y+.03)-.045,r-.185); h=cl(1-r/.16,0,1); bu=su(bu,np.maximum(-Y-.05-.24*h**1.25-.02*np.abs(s(w*4))*(h<.9),np.maximum(r-.16,Y))*.6,.012); return np.minimum(d,bu)
T={'helm':(helm,[(-.56,.56),(-.62,.68),(Z-.62,Z+.62)],.009,'bronze'),'gesicht':(gesicht,[(-.3,.3),(-.3,.36),(1.72,2.5)],.012,'dunkel'),'augen':(augen,[(-.27,.27),(-.32,-.14),(2.06,2.26)],.008,'glut'),'kamm':(kamm,[(-.18,.18),(-.90,1.24),(1.30,3.36)],.009,'blau'),'kammschiene':(kammschiene,[(-.18,.18),(-.60,.72),(1.70,2.80)],.009,'silber'),
'bart':(bart,[(-.60,.60),(-.92,-.1),(1.02,2.10)],.0085,'fell'),'brust':(brust,[(-.62,.62),(-.58,.52),(1.02,1.88)],.009,'dunkel'),'kragen':(kragen,[(-1.0,1.0),(-.86,.86),(1.34,2.10)],.010,'fell'),'rock':(rock,[(-.86,.86),(-.82,.82),(.42,1.14)],.009,'silber'),'unterrock':(unterrock,[(-.90,.90),(-1.0,.86),(.26,1.12)],.010,'blau'),
'guertel':(guertel,[(-.62,.62),(-.56,.56),(1.0,1.24)],.0085,'leder'),'schnalle':(schnalle,[(-.24,.24),(-.74,-.42),(.90,1.32)],.008,'bronze'),'schulter':(schulter,[(-1.36,1.36),(-.60,.60),(1.10,2.36)],.0095,'dunkel'),'aermel':(aermel,[(-1.32,1.24),(-.60,.36),(1.0,1.86)],.010,'stoff'),'schiene':(schiene,[(-1.42,1.30),(-.60,.50),(.98,1.60)],.0085,'dunkel'),'haende':(haende,[(-1.32,1.20),(-.76,-.24),(.98,1.50)],.0085,'leder'),
'bein':(bein,[(-.56,.56),(-.3,.3),(.24,1.26)],.012,'stoff'),'stiefel':(stiefel,[(-.70,.70),(-.76,.34),(-.01,.68)],.009,'leder'),'beinschiene':(beinschiene,[(-.76,.76),(-.86,.10),(-.01,.96)],.0085,'dunkel'),
'schaft':(schaft,[(-1.34,-.80),(-.66,-.22),(.02,2.98)],.0085,'eiche'),'spiess':(spiess,[(-1.78,-.62),(-.72,-.24),(-.10,3.92)],.0085,'silber'),'wimpel':(wimpel,[(-2.0,-.90),(-.90,-.20),(1.80,2.80)],.009,'blau'),'schild':(schild,[(.42,1.60),(-1.2,-.30),(.70,1.74)],.009,'eiche'),'beschlag':(beschlag,[(.40,1.64),(-1.32,-.30),(.66,1.78)],.0085,'silber'),'sockel':T['sockel']}
T['gesicht']=(T['gesicht'][0],T['gesicht'][1],.012,'dunkel'); T['kammschiene']=(*T['kammschiene'][:3],'dunkel')
zus('brust','schulter'); zus('kammschiene','gesicht')
# --- BLENDER ---
AN=dict(augen='kopf',kamm='kopf',kammschiene='kopf',bart='kopf',kragen='rumpf',rock='huefte',unterrock='huefte',aermel='arm',beinschiene='bein',schaft='handR',spiess='handR',wimpel='handR')
KNOCHEN=dict(handR=((-1.04,-.34,1.24),'armR'))
GEW=dict(helm=3.92,augen=0.19,kamm=2.29,bart=0.79,kragen=1.57,rock=3.27,unterrock=1.54,guertel=0.83,schnalle=0.58,aermel=0.88,schiene=1.35,haende=1.22,bein=0.69,stiefel=1.88,beinschiene=1.09,schaft=0.71,spiess=1.79,wimpel=0.67,schild=0.6,beschlag=1.59,brust=4.5,kammschiene=0.88)
KLEIN=('bein','schnalle')
def HIEB(t): # ausholen, weiter Stich nach vorn
    z_=e(0,.35,t)-e(.45,.60,t); h=e(.42,.58,t)-e(.75,1,t); return {'huefte':((0,0,0),(0,.10*z_-.28*h,0)),'rumpf':((6*h,0,-16*z_+14*h),(0,0,0)),'armR':((0,0,0),(0,.22*z_-.35*h,.12*h)),'handR':((78*h+30*z_,0,0),(0,0,0))}
def lauf_(t): # wie der gemeinsame Lauf, aber angehoben und mit ruhigerem Waffenarm: nichts schlägt in den Boden
    w=S(tau*t); q=math.cos(tau*t); return {'huefte':((3,3*w,5*w),(0,0,.045+.055*abs(w))),'rumpf':((3,-3*w,-8*w),o3),'kopf':((-5,0,5*w),o3),'beinR':((17*w,0,0),(0,0,.06*max(0,q))),'beinL':((-17*w,0,0),(0,0,.06*max(0,-q))),'armR':((-9-6*w,0,0),(0,0,.03)),'armL':((6*w,0,0),o3),'mantel':((10+5*S(2*tau*t),0,0),o3)}
CLIPS=dict(Laufen=(30,lauf_))
