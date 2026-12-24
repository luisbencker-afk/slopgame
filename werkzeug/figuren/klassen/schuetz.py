# Wegelagerer: zugeschnürte Sackhaube mit Glutaugen, Eisenstirn, schwere Armbrust quer vor dem Leib, Bolzenköcher, Lumpenmantel
K0=V(0,-.30,2.05)
def lo(x,y,z): Y,W=rot(y-K0[1],z-K0[2],-.10); return x,Y,W
hoehe=[-.70,-.52,-.40,-.27,-.02,.18,.31,.39,.45,.56]; weite=[.80,.60,.33,.375,.40,.36,.26,.13,.10,.04]
def auge(a,W): ez=W-(-.045+a*.42); u=a-.170; return np.maximum(np.maximum(ez-.060,-(ez+.085-.30*np.abs(u))),np.abs(u)-.125)
def haube(x,y,z): # verrußtes Sackleinen, am Hals zugeschnürt, Falten laufen auf die Schnüre zu, Risse, Saum und Schopf in Fetzen
    R0=np.random.RandomState(6); Q=[]; X0,Y0,Z0=x,y,z
    for i in range(6): q=(i-2.5)/2.5; Q.append(straehne(R0,V(.06*q,-.22+.03*(i%2),2.46),V(.35+q*.55,1.0,.55-.35*abs(q)),V(q*.3,-.4,1),.62-.12*abs(q),.15,.55))
    for i in range(11): w=(i+.5)/11*2*np.pi; Q.append(straehne(R0,V(s(w)*.60,-c(w)*.52-.16,1.56-.04*c(w)),V(s(w)*.75,-c(w)*.75,-1),V(s(w),-c(w),.5),.36,.19,.05))
    zo=zotten(x,y,z,Q); x,y,z=lo(x,y,z); a=np.abs(x); th=np.arctan2(x,-y); r=np.hypot(x,y*.95); R=np.interp(z,hoehe,weite); am=np.interp(z,[-.7,-.40,-.24,.0,.2,.40,.56],[.09,.07,.045,.030,.055,.05,.03]); f=np.abs(s(th*3.5+.9*s(z*6+th)+.4)); R=R-am*(1-f)**1.6+am*.3
    d=np.maximum((r-R)*.62,-y*.92-.355); d=np.maximum(np.maximum(d,z-.56),-.54-z); d=np.maximum(d,-np.maximum(auge(a,z),y+.14))
    for P in([(.12,.33),(.17,.22),(.13,.14)],[(-.30,-.05),(-.25,-.18),(-.31,-.30)]): d=np.maximum(d,-np.maximum(linie(x,z,P)-.018,np.maximum(y,R-r-.06)))
    return np.minimum(d,zo)
def schnur(x,y,z): # Stricke an Hals und Schopf, Schopf aus Lappen
    X,Y,W=lo(x,y,z); r=np.hypot(X,Y*.95); th=np.arctan2(X,-Y); d=np.hypot(r-.345,np.abs(W+.385+.03*X)-.0)-.045; d=np.minimum(d,np.hypot(r-.130,W-.405)-.042); d=d-.010*np.abs(s(th*9+W*30)); d=np.minimum(d,np.minimum(cap(X,Y,W,(.10,-.33,-.40),(.17,-.46,-.66),.034,.028),cap(X,Y,W,(.10,-.33,-.40),(-.02,-.45,-.62),.034,.028))); return d
def stirn(x,y,z): # aufgenagelte Eisenplatte mit Zornfalte und Dorn, dazu Kieferspange
    x,y,z=lo(x,y,z); a=np.abs(x); g=np.maximum(ell(x,y,z+.0,(.425,.425,.44)),-y*.92-.385); g=np.maximum(g,a*.62-y*.78-.375); u=z-(.045+a*.40); d=np.maximum(np.maximum(g,-g-.07),np.maximum(-u,z-.275-.05*s(a*14))); d=np.maximum(d,y-.10); li=np.maximum(np.maximum(g-.035,-g-.05),np.maximum(np.abs(u-.030)-.030,y-.10)); d=su(d,li,.006)
    d=su(d,np.maximum(np.maximum(g-.035,-g-.05),np.maximum(a-.040,np.abs(z-.16)-.13)),.006); d=su(d,cap(x,y,z,(0,-.36,.22),(0,-.56,.40),.060,.006),.02)
    g=np.maximum((np.hypot(x,y*.95)-.425)*.9,-y*.92-.385); kz=z+.20-.16*a; ki=np.maximum(np.maximum(g-.012,-g-.09),np.maximum(np.maximum(kz-.045*np.abs(((a/.14+.5)%1)-.5)*4,-(z+.40-.10*a)),y-.02)) # Kieferplatte mit Zacken nach oben
    for q in(.055,.165): ki=np.maximum(ki,-np.maximum(np.maximum(np.abs(a-q)-.020,np.abs(z+.285)-.055),-g-.05))
    ki=su(ki,np.maximum(np.maximum(g-.045,-g-.05),np.maximum(np.abs(z+.375-.10*a)-.030,y-.02)),.006); d=np.minimum(d,ki)
    return d
def augen(x,y,z): x,y,z=lo(x,y,z); a=np.abs(x); return np.maximum(auge(a,z)+.030,np.maximum(-y-.275,y+.12))
def lappen(x,y,z): # roter Schal und zerrissener Umhang
    t=cl((1.80-z)/1.25,0,1.2); yy=.36+.34*t-(np.abs(x)/1.)**2*.40; b=.56+.26*t; fa=.13*(.3+t)*(np.abs(s(x*6.5+.8*s(z*3)+.5))**.7-.5); lo_=.52+.20*np.abs(((x/.30+.1)%1)-.5)*2+.10*s(x*4); d=(np.abs(y-yy-fa)-.038)*.55; d=np.maximum(np.maximum(d,np.abs(x)-b),np.maximum(z-1.84,lo_-z)); d=np.maximum(d,-(np.hypot(x-.35,z-.95)-.09-.02*s(x*50))) # Brandloch
    return d
def rumpf(x,y,z): # Lederwams, schräg gesteppt
    zz=z-1.38; d=ell(x,y,zz,(.50,.38,.52)); g=np.minimum(np.abs(((x*1.0+zz*.7)/.20)%1-.5),np.abs(((x*1.0-zz*.7)/.20)%1-.5))*.20; d=d+.018*step(.022,.0,g); d=np.maximum(np.maximum(d,z-1.76),1.0-z)
    r=(np.sqrt((x/.52)**2+(y/.43)**2)-1)*.47; b=z-1.06+.05*x; e=np.maximum(np.abs(r)-.05,np.abs(b)-.085); e=su(e,np.maximum(np.abs(r)-.068,np.abs(np.abs(b)-.070)-.018),.005); return np.minimum(d,e)
def blech(x,y,z,sg,G,n): # kantige, gestaffelte Platten mit Mittelgrat, Randleiste und Riss
    d=np.full(x.shape,9.,np.float32); a,zz=rot(sg*x-.62,z-1.70,.40); a,yy,zz=a/G,(y+.02)/G,zz/G; phi=np.arctan2(yy,a+.12); b=np.abs(yy)
    for i in range(n):
        X,W=a-.06*i,zz+.15*i; e=ell(X,yy,W,(.40,.42,.36)); e=np.maximum(e,X*.78+W*.62-.285); e=np.maximum(e,X*.55+b*.66+W*.51-.290); e=np.maximum(e,b*.72+W*.69-.300); e=np.maximum(e,W-.255); za=np.abs(((phi/.80+.5*i)%1)-.5)*2; k=W+.05+.10*za**1.6-.06*cl(X-.1,0,1); e=e-.10*cl((.12-W)/.2,0,1)**2; p=np.maximum(np.maximum(e-.015,-e-.13),np.maximum(-k*.8,-(X+.24))); ri=np.maximum(np.maximum(np.abs(e-.018)-.032,np.abs(k-.030)*.8-.026),-(X+.24)); gr=np.maximum(np.maximum(np.abs(e-.018)-.036,b-.034),np.maximum(-k*.8,-(X+.24))); d=np.minimum(d,su(su(p,ri,.005),gr,.005)*G)
    return np.maximum(d,-np.maximum(linie(yy,zz,[(-.20,.32),(-.16,.20),(-.22,.10),(-.17,.02)])-.020,-(a+.02)))
def schulterblech(x,y,z): # links groß mit Dornen
    d=blech(x,y,z,1,1.05,3)
    for A,B in((V(.80,-.16,1.94),V(.98,-.40,2.28)),(V(.84,.14,1.94),V(1.06,.20,2.32)),(V(1.02,.0,1.72),V(1.40,-.04,1.90))): d=su(d,cap(x,y,z,A-(B-A)*.1,B,.085,.006),.015)
    return d
def rostblech(x,y,z): return blech(x,y,z,-1,.92,2) # rechts klein, erbeutet und verrostet
# ---- Armbrust: U nach vorn, S quer, T hoch
AF=nor(V(.10,-1,.13)); AS0=nor(np.cross(AF,V(0,0,1))); AT0=np.cross(AS0,AF); AS=AS0*np.cos(.40)+AT0*np.sin(.40); AT=np.cross(AS,AF); AP=V(-.08,-.70,1.36)
def ab(u,q,t): return AP+AF*u+AS*q+AT*t
def abk(x,y,z): r=(x-AP[0],y-AP[1],z-AP[2]); return tuple(r[0]*v[0]+r[1]*v[1]+r[2]*v[2] for v in(AF,AS,AT))
SP=1.12
def schaft(x,y,z):
    U,Q,W=abk(x,y,z); h=.075+.065*step(-.30,-.62,U); m=-.06*step(-.25,-.65,U); d=np.maximum(np.maximum(np.abs(Q)-.075,np.abs(W-m)-h),np.maximum(-U-.66,U-.64)); d=np.maximum(d,(np.abs(Q)+np.abs(W-m)-h-.045)*.7); d=np.maximum(d,-np.maximum(np.abs(Q)-.026,.050-W)); d=np.minimum(d,np.maximum(cap(U,Q,W,(-.24,0,-.05),(-.33,0,-.30),.060,.052),-9)); return d+.006*s(W*70+3*s(U*5))
def bogenarm(x,y,z): # Stahlbogen mit Dornen, Steigbügel, Beschläge
    U,Q,W=abk(x,y,z); q=np.abs(Q); t=q/SP; m=.50-.40*t**1.8+.10*step(.86,1.,t); d=np.maximum(np.maximum(np.abs(U-m)-.085*(1-.45*t),np.abs(W-.005)-.105*(1-.40*t)),q-SP); d=np.maximum(d,(np.abs(U-m)+np.abs(W)-.145*(1-.42*t)))*.8
    for k in(.30,.58,.84): u=.50-.40*k**1.8; d=su(d,cap(U,q,W,(u,k*SP,0),(u+.24-.06*k,k*SP+.10,.03),.052,.006),.015)
    d=np.minimum(d,np.maximum(np.maximum(np.abs(np.hypot(U-.74,Q)-.125)-.032,np.abs(W)-.035),-9)); 
    for u0 in(.42,.06,-.44): d=np.minimum(d,np.maximum(np.maximum(np.abs(Q)-.098,np.abs(W+.035*(u0<0))-.100-.035*(u0<0)),np.abs(U-u0)-.040))
    return np.minimum(d,cap(U,q,W,(-.02,.0,.02),(-.02,.16,.02),.038)) # Nuss
def sehne(x,y,z):
    U,Q,W=abk(x,y,z); q=np.abs(Q); return np.minimum(cap(U,q,W,(.20,SP-.03,0),(-.02,.02,.095),.024),np.maximum(np.abs(q-SP+.04)-.04,np.hypot(U-.20,W)-.062))
def bolzen(x,y,z): # aufgelegter Bolzen und Köcherbolzen: Schaft, breite Spitze, rote Federn getrennt
    U,Q,W=abk(x,y,z); W=W-.105; return np.minimum(cap(U,Q,W,(.0,0,0),(.86,0,0),.028),np.maximum(np.maximum(np.abs(W)-.022-.02*step(.06,0,np.abs(Q)),np.abs(Q)-.115*cl((1.12-U)/.28,0,1)),.80-U)*.8)
KA,KB=V(-.22,.46,1.10),V(-.58,.40,2.02); KV=nor(KB-KA); BO=[(0,0,.44),(.10,.05,.36),(-.10,.04,.40),(.03,-.10,.34),(-.05,.12,.30)]
def koecher(x,y,z):
    X,Y,W=achse(x,y,z,KA,KV); L=np.linalg.norm(KB-KA); t=W/L; R=.150+.045*t; q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); d=np.maximum(q-R,np.abs(W-L/2)-L/2); d=np.maximum(d,-np.maximum(q-R+.045,L-.16-W))
    for k in(.10,.55,.94): d=np.minimum(d,np.maximum(q-R-.025,np.abs(t-k)*L-.038))
    v=z-1.40-x*.80; g=ell(x,y,z-1.38,(.52,.44,.56)); return np.minimum(d,np.maximum(np.maximum(np.abs(g)-.035,np.abs(v)-.060),np.maximum(z-1.80,1.05-z)))
def federn(x,y,z): # rote Bolzenfedern im Köcher
    X,Y,W=achse(x,y,z,KB,KV); d=np.full(x.shape,9.,np.float32)
    for i,(a,b,h) in enumerate(BO):
        X2,Y2,w=X-a-.12*a*W,Y-b,W; d=np.minimum(d,cap(X2,Y2,w,(0,0,-.2),(0,0,h+.03),.026)); X3,Y3=rot(X2,Y2,i*.7); f=np.maximum(np.minimum(np.maximum(np.abs(X3)-.024,np.abs(Y3)-.085),np.maximum(np.abs(Y3)-.024,np.abs(X3)-.085)),np.maximum(w-h+np.maximum(np.abs(X3),np.abs(Y3))*.7,h-.30+np.maximum(np.abs(X3),np.abs(Y3))*.7-w)); d=np.minimum(d,f)
    return d
# ---- Arme an der Armbrust
SR,ER=V(-.62,.0,1.62),V(-.94,.02,1.24); HRa=ab(-.29,0,-.20); SL,EL=V(.62,.0,1.60),V(.86,-.36,1.20); HLa=ab(.20,0,-.02)
def glied(x,y,z,A,B): v=B-A; L=np.linalg.norm(v); X,Y,W=achse(x,y,z,A,v); return W/L,np.hypot(X,Y),X,Y,W,L
def aermel(x,y,z): # Lumpenärmel mit scharfen Querfalten
    d=np.full(x.shape,9.,np.float32)
    for S,E,H in((SR,ER,HRa),(SL,EL,HLa)):
        for A,B,r0,r1 in((S,E,.185,.150),(E,H,.150,.100)): t,r,X,Y,W,L=glied(x,y,z,A,B); w=np.arctan2(Y,X); u=(W/.115+.25*s(w*2)+.2*w)%1; d=np.minimum(d,cap(x,y,z,A,B,r0,r1)-.030*u*(np.abs(t-.5)<.55)+.012)
    return d
def stulpen(x,y,z): # Eisenschienen mit drei Dornen, Ellenbogenkachel
    d=np.full(x.shape,9.,np.float32)
    for E,H in((ER,HRa),(EL,HLa)):
        t,r,X,Y,W,L=glied(x,y,z,E,H); q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); R=.185-.05*t; p=np.maximum(q-R,np.abs(t-.44)*L-.19); p=su(p,np.maximum(q-R-.026,np.abs(np.abs(t-.44)*L-.165)-.030),.005); d=np.minimum(d,p); sg=np.sign(E[0])
        for k in(.25,.62): o=E+(H-E)*k; d=su(d,cap(x,y,z,o+V(sg*.10,-.04,.04),o+V(sg*.30,-.10,.16),.055,.006),.012)
        d=su(d,cap(x,y,z,E+V(sg*.05,.06,-.02),E+V(sg*.20,.26,-.02),.120,.008),.02)
    return d
def haende(x,y,z): return np.minimum(griffhand(*achse(x,y,z,HRa,nor(AF*.25+AT))),griffhand(*(q/.95 for q in achse(x,y,z,HLa-AT*.03,AF)))*.95)
# ---- Unterleib
def rock(x,y,z): # Mantelschöße aus dicken Lederbahnen, vorn offen, gerissen
    th=np.arctan2(x,-y); r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.08-z)/.62,0,1.2); n=9; q=th/(2*np.pi)*n+.5; k=np.floor(q)%n; u=q-np.floor(q); R=.50+.34*t+.055*u*(.3+t)+.03*np.abs(s(q*np.pi*2))*t; lo_=.40+.10*s(k*2.3)+.12*np.abs(u-.45)*2; sp=np.where(t>.22,(.05+.10*cl(t-.3,0,1)-np.minimum(u,1-u))*2*np.pi*R/n,-9); d=np.maximum(np.maximum(np.abs(r-R)-.035,sp),np.maximum(z-1.08,lo_-z)); d=np.maximum(d,-(np.maximum(np.abs(x)-.17-.10*t,y))); d=np.where(np.abs(np.abs(u-.5)-.36)<.03,d+.012,d); return d*.6
def schurz(x,y,z): # roter Fetzen vorn, geflickt
    r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.08-z)/.8,0,1.1); R=.53+.26*t+.035*np.abs(((x/.13+.2)%1)-.5)*2*(.3+t); lo_=.36+.24*np.abs(((x/.20+.3)%1)-.5)-.22*x; k=np.minimum(.175+.05*t-np.abs(x),z-lo_); d=np.maximum(np.maximum(np.abs(r-R)-.034,-k),np.maximum(z-1.06,y)); return d*.7
def beute(x,y,z): # Schädel am Gürtel und Fangzähne an den Haubenschnüren
    u,v=rot(x-.42,y+.60,-.30); w=z-.86; d=schaedel(u/1.25,v/1.25,w/1.25)*1.25; d=np.maximum(d,np.abs(u)*.80-v*.45+w*.40-.128); d=np.minimum(d,cap(x,y,z,(.41,-.56,.94),(.38,-.46,1.08),.026))
    for A in((.17,-.46,-.66),(-.02,-.45,-.62)): p=V(A[0],A[1]*np.cos(.1)-A[2]*np.sin(.1)*1,A[2]*np.cos(.1))+K0; d=np.minimum(d,tube(x,y,z,bez([p+V(0,0,.05),p+V(.02,-.05,-.08),p+V(.05,-.01,-.20)],14),lambda t:.052*(1-t)**.7+.006)[0])
    return d
FU=((-1,-.34,.10,-.16),(1,.38,-.16,.20)) # Seite, x, y, Drehung: linker Fuß vorn
def je(x,y,z,f): return np.minimum.reduce([f(*rot(x-fx,y-fy,-w),z,sg) for sg,fx,fy,w in FU])
def hosen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,fx,fy,w in FU: t,r,X,Y,W,L=glied(x,y,z,V(sg*.20,0,1.02),V(fx,fy+.02,.42)); d=np.minimum(d,cap(x,y,z,V(sg*.20,0,1.02),V(fx,fy+.02,.42),.20,.155)-.026*((W/.12+.2*s(np.arctan2(Y,X)*2))%1))
    return d
def stiefel(x,y,z):
    def f(a,Y,z,sg):
        w=.150-.22*cl(-Y-.28,0,.3)**1.3; h=.25+.55*cl(Y+.16,-.30,.0)+.25*cl(Y+.16,0,.2); d=np.maximum(np.maximum(np.abs(a)-w,np.maximum(-Y-.50,Y-.17)),z-h); d=np.maximum(d,np.abs(a)*.7+z*.7-.7*(w+h)+.05); so=np.maximum(np.maximum(np.abs(a)-w-.028,np.maximum(-Y-.53,Y-.20)),np.abs(z-.032)-.034); d=su(d,so,.008); r=np.hypot(a,Y); u=((z/.10+.25*s(np.arctan2(a,-Y)*2+sg))%1); d=su(d,np.maximum(r-.170-.030*u-.04*step(.3,.6,z),np.abs(z-.34)-.26),.02); return d
    return np.maximum(je(x,y,z,f),-z)
def schienen(x,y,z): # Schienbeinplatten mit Kniedorn, Zehenkappe
    def f(a,Y,z,sg):
        g=np.maximum(np.hypot(a,Y)-.255-.04*step(.25,.6,z),np.abs(a)*.62-Y*.78-.235); d=np.maximum(np.maximum(g,-g-.07),np.maximum(Y+.03,np.maximum(z-.66+.5*np.abs(a),.17+.35*np.abs(a)-z))); d=su(d,np.maximum(np.maximum(g-.030,-g-.05),np.maximum(np.abs(a)-.028,np.maximum(np.abs(z-.42)-.24,Y))),.006); d=su(d,cap(a,Y,z,(0,-.24,.60),(0,-.46,.72),.070,.006),.02)
        w=.170-.22*cl(-Y-.28,0,.3)**1.3; h=.275+.55*cl(Y+.16,-.30,.0); k=np.maximum(np.maximum(np.abs(a)-w,np.maximum(-Y-.54,Y+.28)),np.maximum(z-h,.05-z)); return np.minimum(d,np.maximum(k,np.abs(a)*.7+z*.7-.7*(w+h)+.045))
    return je(x,y,z,f)
T={'haube':(eint(haube),[(-1.0,1.0),(-1.16,.74),(1.08,2.92)],.009,'fell'),'stirn':(stirn,[(-.48,.48),(-1.0,-.10),(1.56,2.56)],.008,'dunkel'),'augen':(augen,[(-.34,.34),(-.66,-.38),(1.82,2.30)],.008,'glut'),'schnur':(schnur,[(-.44,.44),(-.92,.20),(1.30,2.58)],.0085,'leder'),
'lappen':(lappen,[(-.96,.96),(-.30,1.0),(.24,1.88)],.010,'rot'),'rumpf':(rumpf,[(-.64,.64),(-.56,.56),(.94,1.80)],.010,'leder'),'rostblech':(rostblech,[(-1.16,-.30),(-.56,.52),(1.10,2.12)],.009,'kupfer'),'schulterblech':(schulterblech,[(.30,1.46),(-.68,.58),(.98,2.40)],.0095,'dunkel'),
'schaft':(schaft,[(-.40,.40),(-1.46,.14),(.96,1.74)],.009,'eiche'),'bogenarm':(bogenarm,[(-1.36,1.36),(-1.70,-.10),(.82,2.0)],.009,'silber'),'sehne':(sehne,[(-1.20,1.20),(-1.16,-.50),(.84,1.96)],.008,'knochen'),'bolzen':(bolzen,[(-.26,.26),(-1.86,-.56),(1.34,1.76)],.008,'dunkel'),
'koecher':(koecher,[(-.90,.64),(-.56,.78),(.90,2.16)],.0095,'leder'),'federn':(federn,[(-1.04,-.30),(.10,.66),(1.76,2.56)],.008,'rot'),
'aermel':(aermel,[(-1.18,1.12),(-1.06,.26),(.92,1.86)],.010,'stoff'),'stulpen':(stulpen,[(-1.28,1.20),(-.98,.36),(.92,1.64)],.009,'dunkel'),'haende':(haende,[(-.40,.40),(-1.12,-.10),(.90,1.66)],.0085,'leder'),
'rock':(rock,[(-1.06,1.06),(-1.0,1.0),(.24,1.12)],.010,'stoff'),'schurz':(schurz,[(-.34,.34),(-.96,-.3),(.24,1.10)],.009,'rot'),'beute':(beute,[(-.12,.66),(-.98,-.32),(.60,1.56)],.008,'knochen'),
'hosen':(hosen,[(-.62,.62),(-.42,.36),(.26,1.24)],.011,'stoff'),'stiefel':(stiefel,[(-.66,.66),(-.80,.42),(-.01,.66)],.0095,'leder'),'schienen':(schienen,[(-.74,.74),(-.90,.34),(.0,.80)],.009,'dunkel'),'sockel':T['sockel']}
# --- BLENDER ---
AN=dict(haube='kopf',stirn='kopf',augen='kopf',schnur='kopf',lappen='rumpf',rumpf='rumpf',rostblech='rumpf',schulterblech='rumpf',schaft='arme',bogenarm='arme',sehne='arme',bolzen='arme',koecher='rumpf',federn='rumpf',aermel='arme',stulpen='arme',haende='arme',rock='huefte',schurz='huefte',beute='huefte',hosen='bein',stiefel='bein',schienen='bein')
GEW=dict(haube=2.4,stirn=1.5,augen=.15,schnur=.6,lappen=1.4,rumpf=.5,rostblech=.7,schulterblech=1.6,schaft=.6,bogenarm=1.5,sehne=.3,bolzen=.3,koecher=.6,federn=.7,aermel=.9,stulpen=1.0,haende=.8,rock=1.0,schurz=.4,beute=.5,hosen=.4,stiefel=.7,schienen=.8)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.20,1.80),'rumpf'),arme=((0,-.02,1.60),'rumpf'))
def STEHEN(t): return {'rumpf':((1.2*S(tau*t),0,2.0*S(tau*t)),(0,0,.010*S(tau*t))),'kopf':((-1*S(tau*t),0,7*S(tau*t+1)),o3),'arme':((1.5*S(tau*t+.5),0,0),o3)}
def LAUFEN(t): return {'huefte':((5,3*S(tau*t),4*S(tau*t)),(0,0,.045*abs(S(tau*t)))),'rumpf':((5,-3*S(tau*t),-6*S(tau*t)),o3),'kopf':((-8,0,4*S(tau*t)),o3),'beinR':((22*S(tau*t),0,0),(0,0,.05*max(0,math.cos(tau*t)))),'beinL':((-22*S(tau*t),0,0),(0,0,.05*max(0,-math.cos(tau*t)))),'arme':((6+3*S(2*tau*t),0,4*S(tau*t)),o3)}
def HIEB(t): # anlegen, zielen, abdrücken: harter Rückstoß, dann absetzen
    z=e(0,.28,t)-e(.72,1,t); r=e(.44,.48,t)-e(.50,.74,t); return {'huefte':((0,0,-6*z),(0,.10*r,-.04*z)),'rumpf':((4*z-10*r,0,-4*z),o3),'kopf':((3*z-4*r,-8*z,5*z),o3),'arme':((-13*z-16*r,0,2*z),(0,.03*z+.16*r,.06*z)),'beinR':((9*z+4*r,0,0),o3),'beinL':((-7*z,0,0),o3)}
CLIPS=dict(Stehen=(72,STEHEN),Laufen=(30,LAUFEN))
