# Der Kommandant auf dem Torhaus: ein Mensch in Riefelharnisch, etwa siebeneinhalb Köpfe hoch (Scheitel bei 3,0). Offener Helm mit Rosshaar, Bart, Kettenhemd,
# geschobene Schultern, Handschuhe mit einzelnen Fingern, langer Mantel. Werkstoff "wappen" (Mantel, Helmbusch, Bahn) färbt das Spiel in der Farbe seines Spielers
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
from scipy.interpolate import PchipInterpolator as PI
HC=V(0,-.045,2.762); HK=1.04
SR,ER,GR=V(-.355,.03,2.31),V(-.560,.02,1.875),V(-.330,-.43,1.640); SL,EL,GL=V(.355,.03,2.31),V(.620,.10,1.890),V(.420,-.205,1.600)
AR=nor(V(.0,.085,1)); AL=nor(V(-.10,-.34,.62)); WR,WL=GR+V(-.035,.105,.030),GL+V(.035,.095,.045)
BEINE=[(-1,V(-.150,.0,1.44),V(-.195,-.055,.800),V(-.225,.005,.150),-.30),(1,V(.150,.0,1.44),V(.215,-.015,.805),V(.270,.085,.150),.42)] # Seite, Hüfte, Knie, Knöchel, Fuß nach außen
fz=lambda P:PI([p[0] for p in P],[p[1] for p in P]); at2=np.arctan2; hy=np.hypot
schale=lambda e,k,d:np.maximum(np.abs(e)-d,-k) # Blech der halben Dicke d, k>0 innen
def wulst(e,k,b=.010,h=.018,w=.012): return np.maximum(np.maximum(np.abs(e-.004)-h,np.abs(k-b)-w),-k)
# ---------- Kopf ----------
def hk(x,y,z): return (x-HC[0])/HK,(y-HC[1])/HK,(z-HC[2])/HK
def gesicht(x,y,z):
    X,Y,W=hk(x,y,z); a=np.abs(X); d=ell(X,Y-.01,W-.03,(.142,.175,.175)); d=su(d,ell(X,Y+.045,W+.085,(.100,.125,.110)),.05); d=su(d,ell(X,Y+.135,W+.150,(.045,.036,.034)),.03)
    d=su(d,ell(a-.080,Y+.112,W+.030,(.044,.044,.030)),.03); d=ss(d,ell(a-.054,Y+.182,W-.008,(.040,.040,.026)),.016); d=su(d,cap(a,Y,W,(.018,-.166,.034),(.100,-.128,.040),.021,.015),.018)
    d=su(d,cap(X,Y,W,(0,-.158,.022),(0,-.206,-.044),.013,.021),.014); d=su(d,ell(a-.019,Y+.186,W+.050,(.015,.018,.013)),.008); d=ss(d,ell(a-.011,Y+.196,W+.064,(.006,.010,.007)),.004)
    d=su(d,cap(X,Y,W,(-.030,-.158,-.100),(.030,-.158,-.100),.013),.010); d=ss(d,np.maximum(np.abs(W+.087)-.0035,np.maximum(a-.040,Y+.12)),.004)
    lid=np.abs(ell(a-.054,Y+.128,W-.006,(.033,.034,.026)))-.004; d=su(d,np.maximum(lid,-(np.abs(W-.004)-.0095+.10*np.maximum(a-.054,0))),.004)
    d=d+.0035*step(.006,.0,np.abs(W-.085-.012*s(X*30)))*(Y<-.1)+.003*step(.005,0,np.abs(hy(a-.058,(W+.075))-.062))*(a>.06)*(Y<-.05); d=su(d,cap(x,y,z,(0,.0,2.40),(0,-.01,2.62),.100,.105)/HK,.02); return (d+.0012*noise(X,Y,W,60,9))*HK
def augapfel(x,y,z): X,Y,W=hk(x,y,z); return ell(np.abs(X)-.054,Y+.127,W-.005,(.029,.030,.022))*HK
def pupille(x,y,z): X,Y,W=hk(x,y,z); return np.maximum(hy(np.abs(X)-.053,W-.005)-.0120,np.abs(Y+.155)-.0065)*HK
R_=np.random.RandomState(8); BK=2.4 # Bart und Busch in größerem Maß gerechnet, damit die Strähnen fein bleiben
def st(p,r,n,L,w,f=.1): return straehne(R_,(HC+HK*V(*p))*BK,V(*r),V(*n),L*BK*HK,w*BK*HK,f)
BART=[st((.108*s(w),-.035-.112*c(w),-.075-.030*c(w)),(.10*s(w),-.10*c(w)-.10,-1),(s(w),-c(w),0),.105+.075*c(w),.044) for w in np.linspace(-1.45,1.45,17)]+[st((.080*s(w),-.050-.112*c(w),-.120),(-.15*s(w),-.12*c(w),-1),(s(w),-c(w),0),.12+.075*c(w),.044) for w in np.linspace(-1.1,1.1,11)]+[st((.050*s(w),-.075-.104*c(w),-.128),(-.2*s(w),-.10,-1),(s(w),-c(w),0),.15+.06*c(w),.040) for w in np.linspace(-.9,.9,7)]
BART+=[st((sg*q,-.186+.35*q,-.068),(sg*.9,.10,-.42-.8*q),(0,-1,.2),.085,.026,.25) for sg in(-1,1) for q in(.008,.024,.040)]+[st((sg*q,-.166+.30*(q-.03),.038),(sg*1,.18,.10),(0,-1,.1),.050,.017,.0) for sg in(-1,1) for q in(.024,.048,.070)]
def bart(x,y,z): return zotten(x*BK,y*BK,z*BK,BART,3)/BK
BUSCH=[st((dx,.02+.20*s(w)*1.0,.045+.245*c(w)),(dx*4,.55+.30*c(w)+.35*w,.95*c(w)-.10-.40*w),(0,s(w),c(w)),.22+.12*w,.050,.75) for w in np.linspace(-.50,1.80,27) for dx in(-.018,.018)]
def busch(x,y,z): return zotten(x*BK,y*BK,z*BK,BUSCH,3)/BK
def helme(X,Y,W): t=cl((.02-W)/.22,0,1); return ell(X,Y-.012,W-.030,(.172,.208,.205))*(1-t)+t*(np.sqrt((X/(.172-.030*t))**2+((Y-.015)/(.206-.018*t))**2)-1)*.17-.075*t**2*step(-.02,.19,Y)-.012*t
OEFF=[(-.3,.066),(.052,.074),(.112,.066),(.136,.030),(.132,-.030),(.100,-.070),(.086,-.120),(.098,-.175),(.115,-.30),(-.3,-.30)] # Gesichtsöffnung: a, W
def helmk(X,Y,W): a=np.abs(X); o=np.where(Y<.02,poly(a,W,OEFF),.5); return np.minimum(o,W+.205-.10*step(.05,-.15,Y)*0+.045*step(.0,-.16,Y))
def helm_(x,y,z): # Kesselhelm mit Kamm, Backen und Nackenschirm, getriebene Riefen
    X,Y,W=hk(x,y,z); e=helme(X,Y,W); k=helmk(X,Y,W); a=np.abs(X); ph=at2(a,Y-.012); rf=step(.09,.16,W)*step(.245,.20,W); d=np.maximum(e+.006*rf*np.abs(s(ph*11)),-k); d=np.maximum(d,-(e+.026)) if 0 else d
    d=su(d,np.maximum(np.maximum(a-.010-.05*np.maximum(-(e-.040),0),e-.042),.055-W+.4*(Y<0)*0),.010); d=su(d,wulst(e,k,.008,.014,.010),.004)
    for i in range(3): w=W+.075+.042*i; d=su(d,np.maximum(np.maximum(np.abs(e-.004-.10*np.abs(w)*0)-.012,np.abs(w)-.007),.02-Y),.005) # Geschübe im Nacken
    return d*HK+hammer(x,y,z,.0016)+narben(x,y,z,12,5,[(-.2,.2),(-.26,.1),(2.75,3.0)],.10,.0035,.005)
def helmzier(x,y,z): # Bronze: Stirnreif mit Nieten, Rand der Öffnung, Hülse des Buschs
    X,Y,W=hk(x,y,z); e=helme(X,Y,W); k=helmk(X,Y,W); a=np.abs(X); B=W-.090-.020*step(0,.2,Y)*0-.030*np.maximum(.05-a,0)/.05*(Y<0); d=np.maximum(np.abs(e-.004)-.015,np.abs(B)-.0165); d=su(d,np.maximum(np.abs(e-.012)-.011,np.abs(np.abs(B)-.0135)-.0035),.003)
    ph=at2(X,-(Y-.012)); d=np.minimum(d,np.sqrt(ring(ph,22,.185)**2+B**2+(e-.019)**2)-.0068); d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.008)-.012,np.abs(k-.010)-.006),np.maximum(-k,np.maximum(Y-.02,W-.07))))
    st_=np.maximum(np.maximum(np.abs(X)-.026*cl(1.2-np.abs(W-.125)/.055,0,1),np.abs(e-.016)-.012),np.maximum(np.abs(W-.125)-.055,Y)); d=su(d,st_,.004); d=np.minimum(d,ell(a-.150,Y-.0,W-.03,(.034,.026,.026))); return np.minimum(d,np.maximum(np.maximum(a-.020,np.abs(e-.040)-.014),np.maximum(.10-W,-9)))*HK
# ---------- Rumpf ----------
BR=fz([(1.0,.345),(1.30,.325),(1.46,.292),(1.60,.262),(1.70,.250),(1.82,.278),(2.02,.332),(2.18,.342),(2.30,.300),(2.42,.185),(2.6,.13)]); TI=fz([(1.0,.265),(1.30,.245),(1.46,.216),(1.60,.186),(1.70,.176),(1.82,.196),(2.02,.232),(2.18,.224),(2.30,.186),(2.42,.150),(2.6,.12)]); VO=fz([(1.0,0),(1.6,0),(1.75,-.008),(2.05,-.026),(2.3,.0),(2.6,.02)])
def leib(x,y,z): w,t,v=BR(z),TI(z),VO(z); q=((np.abs(x)/w)**2.25+(np.abs(y-v)/t)**2.25)**(1/2.25); return (q-1)*np.minimum(w,t)*1.02
def harnk(x,y,z): a=np.abs(x); return np.minimum(np.minimum(ell(a-.400,y-.02,z-2.26,(.170,.30,.215)),z-1.700-.05*np.maximum(.10-a,0)*(y<0)*0),np.where(y<0,2.335-.40*np.maximum(.14-a,0)-z,2.40-z))
def harnisch(x,y,z): # Brust und Rücken: Mittelgrat, vom Gürtel aufgefächerte Riefen, gebörtelte Ränder
    a=np.abs(x); e=leib(x,y,z)-.026; k=harnk(x,y,z); psi=at2(a,z-1.46); f=step(.03,.07,a)*step(2.23,2.12,z)*step(1.73,1.80,z); e=e+.0085*f*np.abs(s(psi*19))**1.0; d=schale(e,k,.014); d=su(d,np.maximum(np.maximum(a-.006,e-.024),np.maximum(-k,y)),.022)
    d=su(d,wulst(e,k,.009,.020,.009),.004); W=z-2.205+.10*a; d=su(d,np.maximum(np.maximum(np.abs(e-.008)-.014,np.abs(W)-.006),-k),.004); return d+hammer(x,y,z,.0018)+narben(x,y,z,20,37,[(-.3,.3),(-.27,-.15),(1.75,2.3)],.13,.0035,.006)
def reifen(x,y,z): # Bauchreifen, nach unten weiter
    e=leib(x,y,z)-.030; d=np.full(x.shape,9.,np.float32)
    for i in range(5): z1=1.725-.060*i; W=z1-z+.022*np.abs(x)/.25*0; q=np.maximum(np.abs(e-.004-.16*(W-.03))-.0105,np.abs(W-.034)-.040); q=su(q,np.maximum(np.abs(e-.012)-.010,np.abs(W-.066)-.006),.004); d=np.minimum(d,q)
    return np.minimum(d,np.sqrt((np.abs(np.abs(x)-.17))**2+(e-.022)**2+(((z-1.425)/.060)%1*.060-.030)**2)-.010*(y<0))+hammer(x,y,z,.0015)
def gravur(x,y,z): # aufgelegte Bronze: Ranken und Turm auf der Brust, Börtel am Harnisch
    e=leib(x,y,z)-.026; k=harnk(x,y,z); o=ranke(x*1.0,z-2.205,.62); d=np.maximum(hy(np.maximum(o-.0045,0),e-.016)-.0085,np.maximum(y,-(k-.026)))
    X,W=x,z-1.985; a=np.abs(X); t=np.maximum(a-.030,np.abs(W)-.050); t=np.minimum(t,np.maximum(a-.040,np.abs(W-.052)-.012)); t=np.minimum(t,np.maximum(np.minimum(a,np.abs(a-.031))-.0095,np.abs(W-.072)-.014)); t=np.maximum(t,-np.maximum(np.minimum(a-.011,9),W+.022)); r=np.abs(hy(X,W-.008)-.100)-.007; t=np.minimum(t,r); d=np.minimum(d,np.maximum(np.maximum(t,np.abs(e-.022)-.017),y)); return np.minimum(d,np.maximum(np.maximum(np.abs(e-.012)-.014,np.abs(k-.012)-.0055),-k))
def kragen(x,y,z): # Halsberge aus vier Folgen
    d=np.full(x.shape,9.,np.float32); r=hy(x*.94,y-.005+.10*(z-2.5))
    for i in range(4): z0=2.590-.050*i; W=z0-z+.045*np.abs(x)/.15*0+.04*step(-.2,.15,y)*0; R=.150+.018*i+(.42 if i==3 else .16)*W; q=np.maximum(np.abs(r-R)-.010,np.abs(W-.030)-(.052 if i==3 else .036)); q=su(q,np.maximum(np.abs(r-R-.006)-.010,np.abs(W+.002)-.007),.004); d=np.minimum(d,q)
    return d+hammer(x,y,z,.0012)
def ringe(u,v,e,k=.034): # Kettengeflecht auf einer Fläche: u,v Lage, e Abstand
    b=np.full(u.shape,9.,np.float32)
    for o in(0,1): p=(u/k+.5*o)%1-.5; q=(v/(k*.78)+.5*o)%1-.5; b=np.minimum(b,hy(hy(p*k,q*k*.78)-k*.43,e-.006+.34*q*k*(1 if o else -1))-.0052)
    return su(b,np.abs(e+.007)-.013,.005) # der Grund schließt die Löcher der Ringe, sonst lässt sich das Geflecht nicht verkleinern
def rockhemd(x,y,z): # Kettenrock, Saum in Zacken
    e=leib(x,y,z)-.018-.010*np.abs(s(at2(x,-y)*7))*step(1.4,1.1,z); th=at2(x,-y); lo=1.085+.030*np.abs(((th/.21)%1)-.5)*2; return np.maximum(ringe(th*.29,z,e),np.maximum(z-1.44,lo-z))
def halshemd(x,y,z): e=leib(x,y,z)-.004; return np.maximum(ringe(x+.3*y,z,e),2.12-z)
def aermel(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S_,E in((SR,ER),(SL,EL)): X,Y,W=lok(x,y,z,S_,E-S_,(0,1,.1)); n=np.linalg.norm(E-S_); e=hy(X,Y)-(.096-.020*cl(W/n,0,1)); d=np.minimum(d,np.maximum(ringe(at2(Y,X)*.085,W,e),np.maximum(-.05-W,W-n)))
    return d
TA=((.50,.135,1.440,1.080),(1.38,.125,1.440,1.130)) # Beintaschen: Winkel, halbe Breite, oben, unten
def taschek(x,y,z,t0,b,zo,zu): e=leib(x,y,z)-.046; w=(np.abs(at2(x,-y*1.12))-t0)*.305; return e,w,np.minimum(np.minimum(b-.16*(zo-z)-np.abs(w),zo-z),(z-zu-.42*np.abs(w))*.92)
def taschen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for T_ in TA: e,w,k=taschek(x,y,z,*T_); t=(T_[2]-z)/.082; e=e-.014*(t%1)+.05*w*w/T_[1]; q=schale(e,k,.0105); q=su(q,np.maximum(np.maximum(np.abs(w)-.005,e-.018),-k),.012); q=su(q,wulst(e,k,.008,.016,.008),.004); d=np.minimum(d,q)
    return d+hammer(x,y,z,.0015)+narben(x,y,z,12,7,[(-.35,.35),(-.35,-.15),(1.1,1.4)],.12,.0035,.005)
def taschenzier(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for T_ in TA:
        e,w,k=taschek(x,y,z,*T_); e=e-.014*(((T_[2]-z)/.082)%1); d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.010)-.012,np.abs(k-.011)-.0050),-k))
        for i in range(4): zz=T_[2]-.055-.082*i; d=np.minimum(d,np.sqrt((np.abs(w)-T_[1]+.040+.16*(T_[2]-zz))**2+(z-zz)**2+(e-.012)**2)-.0085+9*(k<.012))
    return d
def gurtw(x,y,z): return z-1.655+.20*x, leib(x,y,z)-.050
def gurt(x,y,z): # Schwertgurt, schräg zur linken Hüfte, dazu Tasche und Riemen
    W,e=gurtw(x,y,z); d=np.maximum(np.abs(e)-.011,np.abs(W)-.034); d=su(d,np.maximum(np.abs(e-.006)-.010,np.abs(np.abs(W)-.029)-.004),.003); l=np.maximum(np.maximum(np.abs(x+.055)-.017,np.abs(e-.016)-.008),np.maximum(np.abs(z-1.545)-.10,y)); d=np.minimum(d,l)
    X,Y,U=lok(x,y,z,V(-.262,-.105,1.555),(0,0,1),(.75,.62,0)); b=box(X,Y,U,(.062,.036,.070),.022); b=su(b,np.maximum(box(X,Y+.0,U-.028,(.067,.042,.048),.02),-9),.004); d=np.minimum(d,b); return d-leder(x*2,y*2,z*2,.0018)
def schliesse(x,y,z): # Gürtelschloss und Beschläge
    W,e=gurtw(x,y,z); X=x; q=np.maximum(np.maximum(np.abs(X)-.056,np.abs(W)-.048),-np.maximum(np.abs(X)-.040,np.abs(W)-.031)); q=np.maximum(q,np.abs(e-.014)-.012); q=np.minimum(q,np.maximum(np.maximum(np.abs(X-.01)-.045,np.abs(W)-.0065),np.abs(e-.020)-.009)); d=np.maximum(q,y); th=at2(x,-y)
    d=np.minimum(d,np.sqrt(ring(th+.12,20,.27)**2+W**2+(e-.013)**2)-.0115+9*(np.abs(th)<.25)); return np.minimum(d,ell(x+.055,(y+leibv(1.445)),z-1.440,(.021,.014,.020)))
leibv=lambda z:float(TI(z))+.066
def bahnk(x,y,z): R=.052+.012*s(x*46+2)*step(1.5,1.2,z); e=leib(x,y,z)-R; b=.092+.03*(1.5-z); return e,np.minimum(b-np.abs(x),np.minimum(1.50-z,(z-.905-.55*np.abs(x))*.85))
def bahn(x,y,z): e,k=bahnk(x,y,z); return np.where(y<0,np.maximum(np.maximum(np.abs(e)-.009,-k),-y-9),9)*.85
def bahnzier(x,y,z): # Goldborte und aufgenähter Turm
    e,k=bahnk(x,y,z); d=np.maximum(np.maximum(np.abs(e-.004)-.010,np.abs(k-.014)-.007),-k); a=np.abs(x); W=z-1.175; t=np.minimum(np.maximum(a-.026,np.abs(W)-.055),np.maximum(a-.038,np.abs(W-.052)-.012)); t=np.minimum(t,np.maximum(np.minimum(a,np.abs(a-.030))-.0085,np.abs(W-.072)-.014)); t=np.maximum(t,-np.maximum(a-.010,W+.025)); return np.where(y<0,np.minimum(d,np.maximum(t,np.abs(e-.006)-.009)),9)*.85
# ---------- Schultern und Arme ----------
def schk(x,y,z): a,W=rot(np.abs(x)-.372,z-2.292,.16); r=ell(a,y-.015,W,(.190,.200,.176)); psi=at2(a,W); return a,W,r,psi,np.minimum(np.minimum((psi+.95)*.15,(2.02-psi)*.17),.180-np.abs(y-.015)-.050*step(.9,2.0,psi))
def schulter(x,y,z): # geschobene Schulter: jede Folge steht am unteren Rand etwas ab
    a,W,e,psi,k=schk(x,y,z); t=(psi+.95)/.325; saum=.020*np.abs(y-.015)/.15*0; f=(t-saum)%1; g=np.where(t<2.9,(t/2.9)*.9,f); e=e-.016*g; d=schale(e,k,.0115); d=su(d,wulst(e,k,.008,.015,.008),.004); d=su(d,np.maximum(np.maximum(np.abs(psi+.30-.0)*.16-.0075,np.abs(e-.030)-.040+.9*np.abs(y-.015)*.25),-k),.012)
    return d+hammer(x,y,z,.0016)+narben(np.abs(x),y,z,16,9,[(.3,.55),(-.18,.1),(2.15,2.45)],.11,.0035,.006)
def schulterzier(x,y,z): # Nieten je Folge, Bronzerand, Buckel mit Strahlen
    a,W,e,psi,k=schk(x,y,z); t=(psi+.95)/.325; e2=e-.016*np.where(t<2.9,(t/2.9)*.9,t%1); d=np.maximum(np.maximum(np.abs(e2-.008)-.0125,np.abs(k-.011)-.0045),-k); d=np.minimum(d,np.sqrt((((t%1)-.45)*.325*.16)**2+(np.abs(y-.015)-.125+.03*step(.8,1.9,psi))**2+(e2-.012)**2)-.0090+9*(t<3))
    p=(psi-.62)*.185; r=hy(p,y-.015); q=np.maximum(np.abs(e-.018)-.017,r-.054-.011*c(at2(p,y-.015)*8)); q=su(q,np.maximum(np.abs(e-.030)-.010,np.abs(r-.035)-.006),.004); return np.minimum(d,su(q,np.sqrt(r**2+(e-.030)**2)-.018,.006))
def armz(x,y,z):
    for S_,E,H in((SR,ER,WR),(SL,EL,WL)): yield (lok(x,y,z,S_,E-S_,(0,1,.1)),np.linalg.norm(E-S_),lok(x,y,z,E,H-E,(0,1,.1)),np.linalg.norm(H-E),E,H)
def armzeug(x,y,z): # Oberarmröhre, Ellbogenkachel mit Muschel, geriefte Unterarmröhre
    d=np.full(x.shape,9.,np.float32)
    for (X,Y,W),n,(U,Q,T_),m,E,H in armz(x,y,z):
        r=hy(X,Y); t=W/n; R=.100-.010*t; p=np.maximum(np.abs(r-R)-.010,np.abs(t-.64)*n-.115); p=su(p,np.maximum(np.abs(r-R-.004)-.012,np.abs(np.abs(t-.64)*n-.108)-.007),.004); d=np.minimum(d,p)
        r=hy(U,Q); ph=at2(Q,U); t=T_/m; R=.080+.014*s(cl(t,0,1)*3.0)-.026*t; e=r-R+.005*np.abs(s(ph*6))*step(.2,.3,t); p=np.maximum(np.abs(e)-.011,np.abs(t-.52)*m-.36*m); p=su(p,np.maximum(np.abs(e-.005)-.012,np.abs(np.abs(t-.52)*m-.355*m)-.008),.004); d=np.minimum(d,p)
        sg=np.sign(E[0]); A=nor(V(sg*.72,.62,.02)); k,w,h=lok(x,y,z,E,A,(0,0,1)); d=np.minimum(d,su(np.abs(ell(k,w,h,(.098,.105,.105)))-.011+9*(h<-.01),dorn(k,w,h,(0,0,.09),(0,0,.135),.032),.02))
        B=nor(V(sg*.86,-.50,.05)); k,w,h=lok(x,y,z,E,B,(0,0,1)); q=hy(k,w); f=at2(k,w); mu=np.maximum(np.abs(h-.098+.9*q*q)-.0095-.004*np.abs(s(f*4)),q-.098-.010*np.abs(s(f*4))); d=np.minimum(d,mu)
        for sc in(-1,1): X2=(W-n)*0+sc; q=np.maximum(np.abs(hy(X,Y)-.090)-.009,np.abs(W-n+.075)-.022) if sc<0 else np.maximum(np.abs(hy(U,Q)-.090)-.009,np.abs(T_-.072)-.022); d=np.minimum(d,q)
    return d+hammer(x,y,z,.0014)+narben(x,y,z,22,31,[(-.65,.65),(-.45,.15),(1.6,2.2)],.10,.0035,.005)
def armzier(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for (X,Y,W),n,(U,Q,T_),m,E,H in armz(x,y,z):
        t=T_/m; R=.080+.014*s(cl(t,0,1)*3.0)-.026*t; e=hy(U,Q)-R; d=np.minimum(d,np.maximum(np.abs(e-.010)-.012,np.minimum(np.abs(t-.215),np.abs(t-.845))*m-.0055)); d=np.minimum(d,np.maximum(np.abs(hy(X,Y)-.095)-.012,np.abs(np.abs(W/n-.64)*n-.090)-.0045))
        sg=np.sign(E[0]); B=nor(V(sg*.86,-.50,.05)); k,w,h=lok(x,y,z,E,B,(0,0,1)); d=np.minimum(d,ell(k,w,h-.103,(.022,.022,.016))); q=hy(k,w); f=at2(k,w); d=np.minimum(d,np.maximum(np.abs(h-.098+.9*q*q)-.0125,np.abs(q-.094-.010*np.abs(s(f*4)))-.0055))
    return d
FK=.475
def finger(x,y,z): return np.minimum(faustk(x,y,z,GR,AR,FK),faustk(x,y,z,GL,AL,FK))
def handschuh(x,y,z): # Handrücken aus Folgen, Knöchelreihe, weiter Stulpen
    d=np.full(x.shape,9.,np.float32)
    for G_,A_,H,E in((GR,AR,WR,ER),(GL,AL,WL,EL)):
        X,Y,W=lok(x,y,z,G_,A_,(0,1,0)); X,Y,W=X/FK,Y/FK,W/FK; e=ell(X-.02,Y-.08,W,(.180,.150,.215)); q=np.maximum(np.abs(e-.018*((X/.11)%1))-.020,-(X+.03)-.5*np.maximum(Y-.05,0)); q=np.maximum(q,np.abs(W)-.200)
        for i in range(4): h=(.128,.042,-.044,-.122)[i]; q=su(q,ell(X-.150,Y+.045,W-h,(.048,.050,.044)),.012); q=np.minimum(q,np.maximum(np.abs(ell(X-.095,Y+.115,W-h,(.085,.080,.046)))-.012,-(X-.06)*1.0-.0*Y))
        d=np.minimum(d,q*FK); U,Q,T_=lok(x,y,z,H,E-H,(0,1,.1)); t=T_/.150; R=.058+.040*cl(t,0,1)**1.3; e=hy(U,Q)-R; p=np.maximum(np.abs(e+.004*np.abs(s(at2(Q,U)*5)))-.0095,np.abs(t-.46)*.150-.080); d=np.minimum(d,su(p,np.maximum(np.abs(e-.003)-.012,np.abs(t-.97)*.150-.007),.004))
    return d+hammer(x,y,z,.0012)
# ---------- Beine ----------
def beinz(x,y,z):
    for sg,H,K,A,w in BEINE: yield sg,lok(x,y,z,H,K-H,(0,1,0)),np.linalg.norm(K-H),lok(x,y,z,K,A-K,(0,1,0)),np.linalg.norm(A-K),K,A,w
def hose(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,(X,Y,W),n,(U,Q,T_),m,K,A,w in beinz(x,y,z): d=np.minimum(d,np.minimum(cap(X,Y,W,(0,0,0),(0,0,n),.125,.078),cap(U,Q,T_,(0,.01,0),(0,0,m),.075,.055)))
    return d+.004*np.abs(s(z*70+x*20))
OS=fz([(0,.142),(.3,.138),(.7,.112),(1,.096),(1.4,.09)]); US=fz([(-.2,.088),(0,.086),(.28,.100),(.6,.080),(.88,.060),(1.0,.066),(1.2,.07)])
def beinzeug(x,y,z): # Diechling mit Folgen, Kniebuckel mit Muschel, Beinröhre mit Schienbeingrat
    d=np.full(x.shape,9.,np.float32)
    for sg,(X,Y,W),n,(U,Q,T_),m,K,A,w in beinz(x,y,z):
        t=W/n; e=hy(X,Y)-OS(t); k=np.minimum(np.minimum((t-.30)*n,(.93-t)*n),.070-Y); e=e-.010*(((t-.30)/.10)%1)*(t<.60)+.0045*np.abs(s(at2(X,-Y)*8))*step(.62,.68,t); p=schale(e,k,.0115); p=su(p,np.maximum(np.maximum(np.abs(X)-.005,e-.018),np.maximum(-k,Y)),.014); p=su(p,wulst(e,k,.008,.016,.008),.004); d=np.minimum(d,p)
        t=T_/m; e=hy(U,Q-.012*s(cl(t,0,1)*3.1))-US(t); k=np.minimum((t-.10)*m,(.99-t)*m); p=schale(e,k,.0115); p=su(p,np.maximum(np.maximum(np.abs(U)-.004,e-.020),np.maximum(-k,Q)),.016); p=su(p,wulst(e,k,.008,.016,.008),.004); p=ss(p,np.maximum(np.maximum(np.abs(Q-.012)-.0028,-e-.004),-k),.003); d=np.minimum(d,p)
        a,b,h=x-K[0],y-K[1]+.012,z-K[2]; kn=ell(a,b,h,(.103,.112,.108)); p=np.maximum(np.abs(kn-.014*step(.05,0,np.abs(a)))-.0125,b-.045); p=su(p,np.maximum(np.maximum(np.abs(kn-.006)-.014,np.abs(np.abs(h)-.074)-.007),b-.045),.004); p=su(p,dorn(a,b,h,(0,-.10,0),(0,-.146,.006),.034),.022); d=np.minimum(d,p)
        for z0,r0 in((.104,.106),(-.100,.097)): d=np.minimum(d,np.maximum(np.maximum(np.abs(hy(a,b)-r0)-.0095,np.abs(h-z0)-.030),b-.05))
        B=nor(V(sg*1.,.10,.0)); k_,w_,h_=lok(x,y,z,K,B,(0,0,1)); q=hy(k_,w_); f=at2(k_,w_); d=np.minimum(d,np.maximum(np.abs(h_-.106+.8*q*q)-.009-.003*np.abs(s(f*4)),q-.088-.009*np.abs(s(f*4))))
    return d+hammer(x,y,z,.0015)+narben(x,y,z,26,13,[(-.35,.35),(-.18,.0),(.2,1.3)],.12,.0035,.006)
def beinzier(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,(X,Y,W),n,(U,Q,T_),m,K,A,w in beinz(x,y,z):
        B=nor(V(sg*1.,.10,.0)); k_,w_,h_=lok(x,y,z,K,B,(0,0,1)); q=hy(k_,w_); f=at2(k_,w_); d=np.minimum(d,np.minimum(ell(k_,w_,h_-.110,(.022,.022,.016)),np.maximum(np.abs(h_-.106+.8*q*q)-.012,np.abs(q-.085-.009*np.abs(s(f*4)))-.005)))
        t=T_/m; e=hy(U,Q-.012*s(cl(t,0,1)*3.1))-US(t); d=np.minimum(d,np.maximum(np.abs(e-.010)-.011,np.minimum(np.abs(t-.135),np.abs(t-.945))*m-.0050)); t=W/n; e=hy(X,Y)-OS(t); d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.012)-.012,np.abs(t-.905)*n-.005),Y-.06))
    return d
def schuhe(x,y,z): # Eisenschuhe: sieben Folgen, lang und schmal wie ein Fuß
    d=np.full(x.shape,9.,np.float32)
    for sg,H,K,A,w in BEINE:
        a,b=rot(x-A[0],y-A[1],-w); b=b+.02; t=cl((.10-b)/.42,0,1.1); hw=.078+.016*s(cl(t,0,1)*2.6)-.055*step(.62,1.05,t); ho=.165*np.maximum(1-t,0)**1.15+.052; e=((np.abs(a)/hw)**2.3+(np.maximum(z,0)/ho)**2.1)**(1/2.2)-1; e=e*.062; e=np.maximum(e,np.maximum(b-.115,-(b+.345))); f=((b+.33)/.052)%1; q=e-.0075*(1-f)*(b<-.0); q=su(q,np.maximum(np.maximum(np.abs(a)-.004,e-.012),b),.010); q=np.maximum(q,.018-z)
        so=np.maximum(np.maximum(np.abs(a)-hw-.007,np.abs(z-.012)-.012),np.maximum(b-.120,-(b+.352))); d=np.minimum(d,np.minimum(q,so)); kn=np.maximum(np.abs(hy(a,b+.0)-.078)-.011,np.abs(z-.165)-.040); d=np.minimum(d,kn)
    return np.maximum(d,-z)+hammer(x,y,z,.0012)
# ---------- Mantel, Pelz, Gerät ----------
def mantelk(x,y,z):
    t=cl((2.42-z)/2.2,0,1.05); b=.300+.330*t**.75; u=x/b; m=.235+.215*t**.85-.150*np.abs(u)**2.6*(1-.35*t); f=.078*(.16+t)**.8*(1-1.4*(np.abs(s((u*10.5+1.1*s(u*3.1+z*.8)+.4)/2))**.7))+.020*(.2+t)*s(u*25+z*2.2); e=y-m-f; return e,np.minimum((b-np.abs(x)),np.minimum(2.40-z,(z-.215-.020*s(u*9+1)-.03*u*u)))
def mantel(x,y,z): e,k=mantelk(x,y,z); return np.maximum(np.abs(e)*.60-.0085,-k*.9)
def mantelsaum(x,y,z): e,k=mantelk(x,y,z); d=np.maximum(np.abs(e)*.60-.0135,np.abs(k-.040)*.9-.015); return np.maximum(np.maximum(d,-k*.9),z-2.15)
R2=np.random.RandomState(5); PK=1.7
PE=[straehne(R2,V(q*s(w)*1.12,.045-q*.80*c(w),zz)*PK,V(s(w)*1.0,-c(w),fa),V(s(w)*.3,-c(w)*.3,1),L*PK,.070*PK,.42) for q,zz,fa,L,n in((.165,2.490,.0,.125,21),(.200,2.470,-.15,.135,25),(.240,2.440,-.35,.140,27),(.275,2.395,-.6,.140,27)) for w in np.linspace(.80,2*pi-.80,n)]
def pelz(x,y,z): return np.minimum(zotten(x*PK,y*PK,z*PK,PE)/PK,np.maximum(ell(x,y-.06,z-2.42,(.290,.230,.070)),-(y+.03)))
def spange(x,y,z): # Scheiben am Kragen, dazwischen eine Kette
    a=np.abs(x); X,Y,W=lok(a,y,z,V(.205,-.190,2.318),(.45,-1,.42),(0,0,1)); r=hy(X,Y); d=np.maximum(r-.042,np.abs(W)-.014); d=su(d,np.maximum(np.abs(r-.036)-.006,np.abs(W-.010)-.010),.003); d=su(d,np.sqrt(r*r+(W-.012)**2)-.019,.006); P=glieder(bez([(-.185,-.215,2.305),(-.09,-.300,2.215),(.09,-.300,2.215),(.185,-.215,2.305)],40),.034); return np.minimum(d,kettenzug(x,y,z,P,.0125,.0055))
def sw(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def klinge(x,y,z): # Anderthalbhänder, Spitze auf dem Stein
    X,Y,W=sw(x,y,z); u=-W-.190; b=np.minimum(.060-.016*cl(u/1.36,0,1),np.maximum(1.385-u,0)*.42); a=np.abs(X); d=np.maximum(np.maximum((a-b)*.8,np.abs(Y)-.0165*cl(1-a/np.maximum(b,.004),0,1)-.0045),np.maximum(-u,u-1.40)); d=d+.0055*step(.017,.011,a)*step(.90,.84,u)*step(-.01,.03,u); return d+narben(X,Y,-W,16,3,[(-.06,.06),(-.02,.02),(.3,1.5)],.07,.0025,.004)
def gefaess(x,y,z): # Kreuzstange mit Knospen, Knauf mit Turm
    X,Y,W=sw(x,y,z); a=np.abs(X); w=W+.172+.35*np.maximum(a-.08,0)**1.5; d=np.maximum(np.maximum(np.abs(w)-.016-.006*step(.12,.19,a),np.abs(Y)-.017),a-.200); d=su(d,ell(a-.200,Y,W+.187,(.026,.024,.026)),.008); d=su(d,box(X,Y,W+.172,(.036,.030,.030),.008),.008); r=hy(X,W-.196); k=np.maximum(r-.056,np.abs(Y)-.030+.18*r); k=su(k,np.maximum(np.abs(r-.044)-.006,np.abs(Y)-.030),.004); k=su(k,np.maximum(r-.018,np.abs(Y)-.034),.004); d=np.minimum(d,k)
    # Mundblech, Ortband und Ringe der Scheide
    X,Y,W=sch(x,y,z); e=np.maximum(np.abs(X)*.42,np.abs(Y))+.0*X
    for w0,h in((.055,.040),(.36,.018),(.93,.075)): d=np.minimum(d,np.maximum(np.sqrt((X/.058)**2+(Y/.030)**2)*.034-.034,np.abs(W-w0)-h))
    k=hy(X,W+.045); d=np.minimum(d,np.maximum(np.abs(X)-.150,hy(Y,W+.010)-.017)); d=np.minimum(d,ell(X,Y,W+.165,(.040,.032,.040))); return d
AS=-AL
def sch(x,y,z): return lok(x,y,z,GL+AS*.135,AS+V(.04,.10,-.10),(1,.3,0))
def leders(x,y,z): # Griff, Scheide, Hornriemen
    X,Y,W=sw(x,y,z); d=np.maximum(np.sqrt((X/1.15)**2+Y**2)-.0235-.0030*np.abs(s(W*85+at2(Y,X)))-.004*step(.10,.0,np.abs(W)),np.abs(W)-.165); X,Y,W=sch(x,y,z); r=np.sqrt((X/.050)**2+(Y/.024)**2)*.027-.027; d=np.minimum(d,np.maximum(r,np.abs(W-.50)-.50)); d=np.minimum(d,np.maximum(hy(X,Y)-.021-.003*np.abs(s(W*85)),np.abs(W+.075)-.085))
    P=bez([(-.235,-.165,1.665),(-.300,-.130,1.62),(-.335,-.01,1.52),(-.325,.105,1.505)],24); return np.minimum(d,tube(x,y,z,P,lambda t:.0095)[0])
HP=bez([(-.300,-.150,1.330),(-.375,-.110,1.300),(-.420,.010,1.335),(-.395,.130,1.500)],40)
def horn_(x,y,z): d,t=tube(x,y,z,HP,lambda t:.050*(1-t)**.75+.012); return d+.0025*np.abs(s(t*34))-.004*(t<.05)
def hornzier(x,y,z): # Schallrand, Ring und Mundstück
    d=np.full(x.shape,9.,np.float32); P=[V(*p) for p in HP]
    for i,h in((1,.013),(17,.011),(37,.014)): X,Y,W=lok(x,y,z,P[i],P[i+1]-P[i-1],(0,0,1)); r=.050*(1-i/39)**.75+.012; d=np.minimum(d,np.maximum(np.abs(hy(X,Y)-r-.002)-.0085,np.abs(W)-h))
    return d
T={'gesicht':(gesicht,[(-.19,.19),(-.30,.19),(2.42,3.0)],.0042,'haut'),'augapfel':(augapfel,[(-.10,.10),(-.23,-.14),(2.73,2.81)],.0028,'knochen'),'pupille':(pupille,[(-.09,.09),(-.24,-.17),(2.73,2.80)],.0016,'dunkel'),'bart':(bart,[(-.22,.22),(-.36,.10),(2.34,2.86)],.0038,'fell'),
'helm':(helm_,[(-.24,.24),(-.29,.33),(2.50,3.10)],.0046,'silber'),'helmzier':(helmzier,[(-.25,.25),(-.30,.26),(2.52,3.10)],.0038,'bronze'),'busch':(busch,[(-.20,.20),(-.22,.62),(2.40,3.42)],.0058,'wappen'),
'harnisch':(harnisch,[(-.42,.42),(-.32,.30),(1.66,2.44)],.0050,'silber'),'reifen':(reifen,[(-.38,.38),(-.31,.30),(1.40,1.80)],.0050,'silber'),'gravur':(gravur,[(-.42,.42),(-.32,.30),(1.66,2.44)],.0042,'bronze'),'kragen':(kragen,[(-.30,.30),(-.30,.28),(2.32,2.64)],.0048,'silber'),
'rockhemd':(rockhemd,[(-.40,.40),(-.34,.34),(1.04,1.46)],.0046,'dunkel'),'halshemd':(halshemd,[(-.40,.40),(-.30,.28),(2.10,2.54)],.0050,'dunkel'),'aermel':(aermel,[(-.74,.76),(-.12,.22),(1.76,2.42)],.0050,'dunkel'),'taschen':(taschen,[(-.44,.44),(-.36,.30),(1.04,1.47)],.0050,'silber'),'taschenzier':(taschenzier,[(-.44,.44),(-.36,.30),(1.04,1.47)],.0042,'bronze'),
'gurt':(gurt,[(-.38,.38),(-.32,.30),(1.40,1.80)],.0050,'leder'),'schliesse':(schliesse,[(-.36,.36),(-.34,.29),(1.40,1.78)],.0040,'bronze'),'bahn':(bahn,[(-.13,.13),(-.42,-.12),(.88,1.52)],.0050,'wappen'),'bahnzier':(bahnzier,[(-.13,.13),(-.42,-.12),(.88,1.52)],.0040,'bronze'),
'schulter':(schulter,[(-.66,.66),(-.24,.27),(1.98,2.56)],.0050,'silber'),'schulterzier':(schulterzier,[(-.66,.66),(-.24,.27),(1.98,2.56)],.0042,'bronze'),'armzeug':(armzeug,[(-.74,.80),(-.42,.26),(1.60,2.22)],.0052,'silber'),'armzier':(armzier,[(-.74,.80),(-.42,.24),(1.60,2.22)],.0045,'bronze'),
'finger':(finger,[(-.47,.57),(-.56,-.05),(1.44,1.78)],.0040,'leder'),'handschuh':(handschuh,[(-.55,.62),(-.56,.06),(1.42,1.86)],.0045,'silber'),'hose':(hose,[(-.38,.42),(-.18,.20),(.08,1.46)],.0090,'dunkel'),'beinzeug':(beinzeug,[(-.38,.42),(-.23,.22),(.12,1.34)],.0056,'silber'),'beinzier':(beinzier,[(-.36,.40),(-.20,.20),(.12,1.30)],.0048,'bronze'),'schuhe':(schuhe,[(-.48,.60),(-.42,.26),(-.01,.23)],.0048,'silber'),
'mantel':(mantel,[(-.66,.66),(-.10,.62),(.16,2.42)],.0078,'wappen'),'saum':(mantelsaum,[(-.66,.66),(-.10,.62),(.16,2.20)],.0064,'bronze'),'pelz':(pelz,[(-.48,.48),(-.30,.46),(2.18,2.66)],.0055,'fell'),'spange':(spange,[(-.27,.27),(-.34,-.12),(2.16,2.40)],.0034,'bronze'),
'klinge':(klinge,[(-.42,-.24),(-.64,-.40),(.0,1.50)],.0036,'silber'),'gefaess':(gefaess,[(-.58,.82),(-.56,.52),(.40,1.92)],.0052,'bronze'),'leders':(leders,[(-.42,.80),(-.50,.50),(.40,1.86)],.0056,'leder'),'horn':(horn_,[(-.49,-.22),(-.24,.20),(1.22,1.54)],.0042,'knochen'),'hornzier':(hornzier,[(-.49,-.22),(-.24,.20),(1.22,1.54)],.0036,'bronze')}
# Griff und Kreuzstange gehören zum Schwertarm, die Scheide zum Körper: zwei Teile je Werkstoff
def _nur(f,li): return lambda x,y,z:np.maximum(f(x,y,z),(x if li else -x)+.0 if 0 else (0.10-x if li else x+.10))
_g,_l=T.pop('gefaess'),T.pop('leders'); T['gefaess']=(_nur(gefaess,0),[(-.58,-.09),(-.56,-.30),(1.40,1.92)],.0036,'bronze'); T['griff']=(_nur(leders,0),[(-.42,-.24),(-.50,-.36),(1.44,1.84)],.0034,'leder'); T['scheidenzier']=(_nur(gefaess,1),[(.20,.90),(-.56,.62),(.40,1.92)],.0046,'bronze'); T['scheide']=(_nur(leders,1),[(.20,.90),(-.50,.62),(.40,1.86)],.0050,'leder')
T['riemen']=(lambda x,y,z:tube(x,y,z,bez([(-.235,-.165,1.665),(-.300,-.150,1.62),(-.390,-.06,1.52),(-.400,.105,1.505)],24),lambda t:.0095)[0],[(-.44,-.20),(-.20,.14),(1.46,1.70)],.0050,'leder')
# --- BLENDER ---
AN=dict(gesicht='kopf',augapfel='kopf',pupille='kopf',bart='kopf',helm='kopf',helmzier='kopf',busch='kopf',harnisch='rumpf',reifen='huefte',gravur='rumpf',kragen='rumpf',rockhemd='huefte',aermel='arm',halshemd='rumpf',taschen='huefte',taschenzier='huefte',gurt='huefte',schliesse='huefte',bahn='huefte',bahnzier='huefte',schulter='arm',schulterzier='arm',armzeug='arm',armzier='arm',finger='arm',handschuh='arm',hose='bein',beinzeug='bein',beinzier='bein',schuhe='bein',mantel='mantel',saum='mantel',pelz='rumpf',spange='rumpf',klinge='armR',gefaess='armR',griff='armR',scheide='huefte',scheidenzier='huefte',horn='huefte',hornzier='huefte',riemen='huefte')
GEW=dict(gesicht=1.5,augapfel=.08,pupille=.04,bart=1.8,helm=1.6,helmzier=.9,busch=1.6,harnisch=2.0,reifen=1.0,gravur=1.0,kragen=.6,rockhemd=.6,aermel=.35,halshemd=.3,taschen=.9,taschenzier=.6,gurt=.5,schliesse=.5,bahn=.35,bahnzier=.3,schulter=1.6,schulterzier=1.0,armzeug=1.7,armzier=.7,finger=1.2,handschuh=1.5,hose=.2,beinzeug=1.9,beinzier=.6,schuhe=1.1,mantel=1.5,saum=.5,pelz=1.5,spange=.7,klinge=.35,gefaess=.6,griff=.2,scheide=.3,scheidenzier=.5,horn=.3,hornzier=.2,riemen=.1)
KLEIN=(); SICHT=1
KNOCHEN=dict(huefte=((0,0,1.45),None),rumpf=((0,0,1.68),'huefte'),kopf=((0,.01,2.56),'rumpf'),armR=((-.355,.03,2.31),'rumpf'),handR=((-.33,-.43,1.64),'armR'),armL=((.355,.03,2.31),'rumpf'),beinR=((-.150,0,1.44),'huefte'),beinL=((.150,0,1.44),'huefte'),mantel=((0,.24,2.38),'rumpf'))
def HIEB(t): # Befehl: das Schwert hebt sich und weist nach vorn, dann kehrt es auf den Stein zurück
    a=e(0,.30,t)-e(.66,1,t); return {'huefte':((0,0,6*a),o3),'rumpf':((-3*a,0,8*a),o3),'kopf':((3*a,0,-8*a),o3),'armR':((-74*a,0,-10*a),(0,0,.02*a)),'armL':((4*a,0,0),o3),'mantel':((6*a,0,0),o3)}
CLIPS=dict(Stehen=(120,lambda t:{'rumpf':((.5*S(tau*t),0,.6*S(tau*t+.4)),(0,0,.006*S(tau*t))),'kopf':((-.8*S(tau*t),0,11*S(tau*t+1)+3*S(2*tau*t)),o3),'armR':((-.5*S(tau*t),0,-.6*S(tau*t+.4)),(0,0,-.006*S(tau*t))),'armL':((.7*S(tau*t+.3),0,0),o3),'mantel':((1.5+1.5*S(tau*t),0,1.0*S(tau*t+.7)),o3)}))
