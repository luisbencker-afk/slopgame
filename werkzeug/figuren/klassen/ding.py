# Ausrüstung der Trupps (prototyp/js/ausruestung.js): zehn Waffen, acht Banner. Aufruf: FIGUR=ding DING=a_beil python3 form.py 1, dann dinge.py. Aufrecht um x=0, z von 0 bis 2,8
D=os.environ.get('DING','a_beil')
def rund(X,Y): return np.hypot(X,Y)
def stab(lo,hi,r=.055): # Holz mit Fasern und Knicken
    return lambda x,y,z: np.maximum(rund(x+.012*s(z*5),y+.010*s(z*7+1))-r-.006*s(np.arctan2(y,x)*5+z*3)-.004*noise(x,y,z,30,2),np.maximum(lo-z,z-hi))*.8
def wickel(lo,hi,r=.07): # Lederriemen, schräg gewickelt
    def f(x,y,z): t=((z*9+np.arctan2(y,x)/6.283)%1); return np.maximum(rund(x,y)-r-.020*(1-np.abs(t*2-1)**3),np.maximum(lo-z,z-hi))*.7
    return f
def ringe(l): return lambda x,y,z: np.minimum.reduce([box(rund(x,y)-r+.02,0*x,z-w,(.045,1,h),.012)-.0 for w,r,h in l])
def knauf(w,r=.12): return lambda x,y,z: np.minimum(ell(x,y,z-w,(r,r,r))+.016*np.abs(s(np.arctan2(y,x)*4)),cap(x,y,z,(0,0,w-r*.8),(0,0,w-r*1.9),.05,.006))
def kopf(w,k=1.2,yy=-.05): return lambda x,y,z: schaedel(x/k,(y-yy)/k,(z-w)/k)*k
def platte(d2,di,rand=.03): # Fläche aus 2D-Abstand mit geschliffener Kante
    return lambda x,y,z: (lambda k: np.maximum(k,np.abs(y)-di*cl(-k/rand,.12,1)))(d2(x,z))*.7
def kerb(f,n,B,seed=5): return lambda x,y,z: f(x,y,z)+narben(x,y,z,n,seed,B,.22,.008,.014)+hammer(x,y,z,.003)
def dorn(P,r): # flacher Dorn entlang einer Kurve, links und rechts gleich
    return lambda x,y,z: np.maximum(tube(np.abs(x),y,z,bez(P,28),lambda t:r*(1-t)**.75+.006)[0],np.abs(y)-r*.62)
RU=[[(0,-1),(0,1),(.6,.5)],[(-.5,-1),(0,1),(.5,-1)],[(0,-1),(0,1)],[(-.5,.4),(.5,-.4)],[(-.5,-1),(.5,1)],[(0,1),(.6,.4),(0,0)]]
def runen(x,z,orte,g): return np.minimum.reduce([linie((x-u)/g,(z-w)/g,RU[(i*k+k)%6])*g for i,(u,w) in enumerate(orte) for k in(1,3)])
if D=='a_beil':
    A=2.02
    def bf(x,z): X=x; w=z-A; r=np.hypot(X-.02,w*.86); k=.98-r; k=np.minimum(k,np.hypot(X-.10,w-.70)-.47); k=np.minimum(k,np.hypot(X-.06,w+.72)-.47); k=np.minimum(k,X+.05); q=np.arctan2(w,X); return -(k-.050*np.maximum(0,1-np.abs(((q*2.1+.3)%1)-.5)*9))
    def blatt(x,y,z):
        k=bf(x,z); d=np.maximum(k,np.abs(y)-cl(-k*.42,.010,.080)); r=np.hypot(x-.02,(z-A)*.86); d=np.maximum(d,-np.maximum(np.maximum(np.abs(r-.74)-.016,k+.07),.045-np.abs(y))); d=np.maximum(d,-np.maximum(runen(x,z,[(.34,A+.02),(.54,A+.20),(.54,A-.18)],.10)-.017,.040-np.abs(y))); return np.minimum(d,np.maximum(tube(x,y,z,bez([(-.02,0,A+.02),(-.30,0,A+.10),(-.55,0,A-.16)],24),lambda t:.13*(1-t)**.8+.006)[0],np.abs(y)-.06))
    T={'blatt':(kerb(blatt,34,[(0,.8),(-.09,.09),(A-.6,A+.6)]),[(-.62,1.06),(-.12,.12),(.9,3.2)],.0075,'silber'),'stab':(stab(.12,2.62),[(-.12,.12),(-.12,.12),(.1,2.64)],.009,'eiche'),'griff':(wickel(.25,.95),[(-.13,.13),(-.13,.13),(.2,1.0)],.007,'leder'),
     'ring':(eint(ringe([(A-.24,.115,.05),(A+.24,.115,.05),(.98,.10,.035),(.22,.10,.035)]),knauf(.10),kopf(A+.02,1.75,-.10),dorn([(0,0,A+.52),(0,0,A+.62),(0,0,A+.86)],.085)),[(-.25,.25),(-.32,.2),(-.15,2.92)],.0075,'bronze')}
elif D=='a_saeufer':
    kl=lambda x,y,z: klinge(x/1.06+HR[0],y/1.06+HR[1],z/1.06+.42)*1.06; he=lambda x,y,z: heft(x/1.06+HR[0],y/1.06+HR[1],z/1.06+.42)*1.06
    def blut(x,y,z): w=z/1.06+.42-HR[2]-.30; return np.maximum(np.maximum(np.abs(x+.018*s(w*9))-.036-.012*s(w*17),np.abs(y)-.060),np.maximum(.08-w,w-KL*.72))
    T={'klinge':(kl,[(-.40,.40),(-.14,.14),(.9,2.85)],.0066,'silber'),'blut':(blut,[(-.11,.11),(-.08,.08),(.9,2.6)],.006,'glut'),'heft':(he,[(-.44,.44),(-.26,.16),(.08,1.3)],.0066,'bronze')}
elif D=='a_hammer':
    A=2.10
    def block(x,y,z):
        X,Y,W=x,y,z-A; b=.30+.06*step(.35,.62,np.abs(X)); d=np.maximum(np.maximum(np.abs(X)-.72,np.maximum(np.abs(Y),np.abs(W))-b),(np.abs(Y)+np.abs(W))*.707-b*1.18); d=np.maximum(d,-(np.abs(np.abs(X)-.40)-.022)*1.0-9*(np.maximum(np.abs(Y),np.abs(W))<b-.03)); q=np.maximum(np.abs(((W/.16)%1)-.5)*.16-.055,.70-np.abs(X)); return np.maximum(d,-np.maximum(-q,.675-np.abs(X)) if False else d)*.8
    def band(x,y,z): X,Y,W=x,y,z-A; m=np.maximum(np.maximum(np.abs(Y),np.abs(W))-.345,(np.abs(Y)+np.abs(W))*.707-.40); d=np.maximum(m,np.abs(np.abs(X)-.24)-.055); n=np.minimum.reduce([np.sqrt((np.abs(X)-.24)**2+(Y+.345)**2+(W-w)**2)-.034 for w in(-.2,0,.2)]); return np.minimum(np.minimum(d,n),dorn([(0,0,A+.28),(0,0,A+.42),(0,0,A+.62)],.12)(x,y,z))
    def blitz(x,y,z): r=linie(x,z-A,[(-.10,.22),(.05,.03),(-.05,-.01),(.10,-.22)]); q=np.minimum(r-.028,runen(x,z,[(-.53,A),(.53,A)],.13)-.022); return np.maximum(q,np.abs(y+.32)-.055)
    T={'block':(kerb(block,46,[(-.75,.75),(-.40,-.28),(A-.34,A+.34)]),[(-.8,.8),(-.44,.44),(1.68,2.52)],.0085,'silber'),'band':(band,[(-.36,.36),(-.44,.44),(1.70,2.80)],.008,'bronze'),'blitz':(blitz,[(-.70,.70),(-.42,-.24),(1.80,2.40)],.006,'licht'),'stab':(stab(.15,1.85,.07),[(-.14,.14),(-.14,.14),(.1,1.9)],.009,'eiche'),'griff':(wickel(.28,1.05,.085),[(-.14,.14),(-.14,.14),(.24,1.1)],.007,'leder'),'ring':(eint(ringe([(1.68,.15,.07),(1.10,.12,.035),(.24,.12,.04)]),knauf(.10,.14)),[(-.2,.2),(-.2,.2),(-.2,1.8)],.0075,'bronze')}
elif D=='a_schild':
    def um(f): return lambda x,y,z: f(x*.72+.84,y*.72-.66,z*.72+.08)/.72
    G=[(-1.0,1.0),(-.62,.46),(0,2.6)]; T={'schild':(um(schild),G,.0115,'blau'),'beschlag':(um(beschlag),G,.0095,'silber'),'buckel':(um(buckel),[(-.62,.62),(-.66,.2),(.9,2.2)],.0078,'bronze')}
elif D=='a_bogen':
    BO=bez([(.55,0,2.72),(.12,0,2.52),(-.40,0,2.30),(-.62,0,1.40),(-.40,0,.50),(.12,0,.28),(.55,0,.08)],110); mi=BO[55]
    def arm(x,y,z): d,t=tube(x,y*1.0,z,BO,lambda t:.045+.058*(1-abs(t*2-1))**.6); return d-.010*np.abs(s(t*60))*(np.abs(t-.5)>.12)
    def spitz(x,y,z): w=np.abs(z-1.4); d,t=tube(x,y,w,bez([(.08,0,1.10),(.42,0,1.20),(.66,0,1.34),(.60,0,1.52)],30),lambda t:.085*(1-t)**.6+.008); return d-.012*((t*7)%1)
    def sehne(x,y,z): return cap(x,y,z,(BO[3][0],0,BO[3][2]),(BO[-4][0],0,BO[-4][2]),.012)
    def pf(x,y,z): return cap(x,y,z,(-.95,0,1.4),(.42,0,1.4),.024)
    def sp(x,y,z): u=x+1.30; return np.maximum(np.maximum(np.abs(z-1.4)-(u)*.36*(1-.0*u),-(u)),np.maximum(u-.36-.35*np.abs(z-1.4)*-1,np.abs(y)-.035))*.8
    def fed(x,y,z): w=np.abs(z-1.4); return np.maximum(np.maximum(np.abs(x-.24+w*.9)-.15,w-.13),np.abs(y)-.012)*.8-.004*np.abs(s(x*90))
    def griffe(x,y,z): X=x-mi[0]; return np.minimum(box(X,y,z-1.4,(.095,.095,.22),.03)+.010*np.abs(s(z*50)),np.minimum(*[np.maximum(rund(X,y)-.135,np.abs(z-w)-.035) for w in(1.14,1.66)]))
    T={'arm':(arm,[(-.80,.68),(-.14,.14),(0,2.8)],.0078,'eiche'),'spitz':(spitz,[(-.05,.80),(-.12,.12),(-.2,3.0)],.0078,'knochen'),'sehne':(sehne,[(.3,.62),(-.03,.03),(.05,2.75)],.006,'wappen'),'pf':(eint(pf),[(-1.0,.46),(-.04,.04),(1.34,1.46)],.006,'eiche'),'sp':(sp,[(-1.32,-.86),(-.06,.06),(1.2,1.6)],.005,'silber'),'fed':(fed,[(.0,.45),(-.03,.03),(1.24,1.56)],.005,'rot'),'griffe':(griffe,[(-.85,-.38),(-.16,.16),(1.05,1.75)],.007,'bronze')}
elif D in('a_koecher','a_glut'):
    PF=[(-.16,-.05,2.55,.10),(.02,-.14,2.72,.02),(.19,-.02,2.48,-.12),(-.05,.12,2.62,-.05),(.12,.14,2.66,.08)] if D=='a_koecher' else [(-.42,0,2.45,.30),(0,-.07,2.72,0),(.42,0,2.45,-.30)]
    if D=='a_koecher':
        def leib(x,y,z): r=.30+.045*step(.3,2,z); d=np.maximum(np.abs(rund(x,y)-r)-.03-.010*s(z*14+2*s(np.arctan2(y,x)*2)),np.maximum(.18-z,z-1.92)); d=np.minimum(d,np.maximum(rund(x,y)-r,np.abs(z-.2)-.04)); o=ranke(x,(z-1.05),1.5); return np.where(y<0,d-.022*step(.026,.010,o),d)*.8+narben(x,y,z,20,3,[(-.3,.3),(-.36,-.28),(.3,1.8)])
        def reif(x,y,z): r=rund(x,y); d=np.minimum.reduce([np.maximum(np.abs(r-q)-.045,np.abs(z-w)-h) for w,q,h in((.24,.315,.10),(1.86,.375,.09),(1.52,.36,.035))]); th=np.arctan2(y,x); n=np.minimum.reduce([np.hypot(np.abs(((th/.5236)+.5)%1-.5)*.5236*.36,np.hypot(z-w,r-q))-.030 for w,q in((.24,.36),(1.86,.42))]); return np.minimum(np.minimum(d,n),np.minimum(kopf(1.60,1.5,-.42)(x,y,z),cap(x,y,z,(0,0,.18),(0,0,-.10),.13,.01)))
        def schaft(x,y,z): return np.minimum.reduce([cap(x,y,z,(a*.6,b*.6,.4),(a+k*.5,b,w),.026) for a,b,w,k in PF])
        def feder(x,y,z):
            o=[]
            for i,(a,b,w,k) in enumerate(PF): X=x-a-k*.5+(w-z)*k*.25; Y=y-b; v=w-z; o+=[np.maximum(np.maximum(np.abs(v-.24)-.24+.5*np.abs(q),np.abs(q)-.115),np.abs(p)-.012)-.003*np.abs(s(z*80)) for p,q in(rot(X,Y,.5+i),rot(X,Y,2.07+i))]
            return np.minimum.reduce(o)*.8
        T={'leib':(leib,[(-.44,.44),(-.44,.44),(.1,1.96)],.009,'leder'),'reif':(reif,[(-.48,.48),(-.60,.48),(-.12,2.0)],.0085,'bronze'),'schaft':(schaft,[(-.35,.35),(-.3,.3),(1.8,2.8)],.007,'eiche'),'feder':(feder,[(-.42,.42),(-.36,.36),(1.9,2.8)],.006,'rot')}
    else:
        OR=[(-.62,.50),(0,0),(.62,-.50)]
        def al(f): return lambda x,y,z: np.minimum.reduce([(lambda q:f(q[0],y+.10*(i==1),q[1]))(rot(x,z-.55,k_)) for i,(_,k_) in enumerate(OR)]) # Drehpunkt unten, W läuft nach oben
        sf=lambda x,y,z: cap(x,y,z,(0,0,-.45),(0,0,1.45),.040); kp_=lambda x,y,z: np.maximum(np.maximum(np.maximum(np.abs(x)-.62*(2.05-z)*.62,1.42-z-.42*np.abs(x)*-1),z-2.06),np.abs(y)-.075*cl(1.1-np.abs(x)*3,.2,1))*.7
        def fl(x,y,z):
            o=[]
            for u,h,rr,f_ in((0,2.75,.17,0),(-.21,2.42,.12,2),(.22,2.34,.12,4)): t=cl((z-1.30)/(h-1.30),0,1); X=x-u*(.6+.5*t)-.07*s(z*8+f_)*t; o.append(np.maximum(np.maximum(rund(X,y+.0)-rr*(1-t)**.7*(.55+1.2*t*(1-t)*2),1.30-z),z-h))
            o=np.minimum.reduce(o); return np.maximum(o,-(np.maximum(np.abs(x)-.24*cl(2.0-z,0,1)-.0,-y-.0)+0*z+.0)*0-9)*.6
        fd=lambda x,y,z: np.minimum.reduce([np.maximum(np.maximum(np.abs(z+.16)-.24+.6*np.abs(q),np.abs(q)-.10),np.abs(p)-.014)-.003*np.abs(s(z*70)) for p,q in(rot(x,y,.4),rot(x,y,1.97))])*.8
        T={'schaft':(al(sf),[(-1.1,1.1),(-.18,.08),(.0,2.1)],.0085,'eiche'),'spitze':(al(kp_),[(-1.4,1.4),(-.22,.12),(1.6,2.7)],.007,'dunkel'),'flamme':(al(fl),[(-1.7,1.7),(-.32,.22),(1.55,3.35)],.0095,'glut'),'feder':(al(fd),[(-.45,.45),(-.24,.14),(.05,.70)],.0065,'rot'),'band':(lambda x,y,z:np.maximum(np.sqrt((x/2.0)**2+(y+.03)**2)-.13-.012*np.abs(s(z*60)),np.abs(z-.78)-.10)*.5,[(-.34,.34),(-.2,.16),(.64,.92)],.007,'leder')}
elif D=='a_speer':
    def bl(x,z): w=z-1.55; b=.30*step(-.02,.28,w)*(1-cl((w-.22)/1.08,0,1))**.75; b=b-.028*((w*5.2)%1)**2*(w>.25); return np.maximum(np.abs(x)-b,np.maximum(-w,w-1.30))
    def spitze(x,y,z): k=bl(x,z); d=np.maximum(k,np.abs(y)-cl(.085-np.abs(x)*.25,.004,.1)); d=np.maximum(d,-np.maximum(np.abs(np.abs(x)-.055)-.010,np.maximum(.030-np.abs(y),np.maximum(1.75-z,z-2.4)))); return d*.75
    fl=dorn([(.03,0,1.58),(.40,0,1.56),(.58,0,1.80),(.44,0,2.10)],.105)
    def krone(x,y,z): r=rund(x,y); th=np.arctan2(y,x); h=1.30+.16*(1-np.abs(((th/1.0472)%1)-.5)*2)**1.5; return np.maximum(np.abs(r-.20-.10*(z-1.2))-.026,np.maximum(1.12-z,z-h))*.7
    def tb(x,y,z): t=cl((1.10-z)/.8,0,1); X=x-.10-.22*t-.05*s(z*8); return np.maximum(np.maximum(np.abs(y+.10-.05*s(x*22+z*5))-.018,np.abs(X)-.15-.05*t),np.maximum(.34+.10*np.abs(((x/.12)%1)-.5)-z,z-1.12))*.6
    T={'spitze':(kerb(spitze,26,[(-.3,.3),(-.1,-.03),(1.5,2.8)]),[(-.36,.36),(-.12,.12),(1.5,2.9)],.0068,'silber'),'fluegel':(eint(fl,krone,ringe([(1.52,.13,.10),(.20,.09,.05)]),knauf(.08,.09)),[(-.72,.72),(-.32,.32),(-.12,2.2)],.0078,'bronze'),'stab':(stab(.1,1.6,.058),[(-.12,.12),(-.12,.12),(.05,1.62)],.009,'eiche'),'griff':(wickel(.45,.95,.07),[(-.12,.12),(-.12,.12),(.4,1.0)],.007,'leder'),'tuch':(tb,[(-.3,.7),(-.2,0),(.3,1.15)],.0075,'rot')}
elif D=='a_sichel':
    def si2(x,z): a=np.hypot(x-.02,z-1.92)-.90; b=np.hypot(x+.17,z-1.74)-.74; k=np.maximum(a,-b); q=np.arctan2(z-1.92,x-.02); k=np.maximum(k,-np.where(q<-2.2,-1,np.minimum(q+.95,2.75-q))*.5); return k+.030*np.maximum(0,1-np.abs(((q*2.3)%1)-.5)*8)*(q<1.9)
    def bl(x,y,z): k=si2(x,z); b=np.hypot(x+.17,z-1.74)-.74; return np.maximum(k,np.abs(y)-cl(b*.34,.014,.060))*.75
    def ruecken(x,y,z): q=np.arctan2(z-1.92,x-.02); r=np.hypot(x-.02,z-1.92); d=np.hypot(r-.88,y)-.050; d=np.where((q>-.95)&(q<1.75),d,.3); o=[cap(x,y,z,(.02+.88*c(w),0,1.92+.88*s(w)),(.02+1.12*c(w+.22),0,1.92+1.12*s(w+.22)),.06,.005) for w in(-.35,.15,.65,1.15)]; return np.minimum(d,np.minimum.reduce(o))
    HA=(.52,1.16)
    def hd(f): return lambda x,y,z: (lambda X,W: f(X,y,W))(*rot(x-HA[0],z-HA[1],-.38))
    T={'blatt':(kerb(bl,30,[(-.8,.9),(-.06,-.02),(1,2.8)]),[(-.95,.98),(-.1,.1),(1.0,2.86)],.0072,'silber'),'ruecken':(ruecken,[(-.35,1.2),(-.1,.1),(1.0,3.0)],.0078,'bronze'),'griff':(hd(wickel(-1.02,-.12,.080)),[(.0,.8),(-.12,.12),(.0,1.2)],.007,'leder'),'ring':(hd(eint(ringe([(-.06,.13,.08),(-1.04,.12,.05)]),kopf(.04,1.5,-.08),knauf(-1.16,.12))),[(-.20,.85),(-.26,.18),(-.35,1.45)],.0075,'bronze')}
elif D=='a_zahn':
    KR=[(0,2.80,.27,0),(-.19,2.02,.16,-.14),(.20,2.16,.17,.12),(-.28,1.58,.12,-.34),(.30,1.62,.12,.36)]
    def eisk(x,y,z):
        o=[]
        for i,(u,w1,b,k) in enumerate(KR): X=x-u*.7-(z-1.05)*k*.55; w=cl((w1-z)/(w1-1.05),0,1); q=b*np.minimum(1,w*2.3)**.8; a_,b_=rot(X,y*1.5,.35+i); o.append(np.maximum(np.maximum(np.maximum(np.abs(a_),np.abs(b_)),(np.abs(a_)+np.abs(b_))*.76)-q,np.maximum(.95-z,z-w1)))
        return np.minimum.reduce(o)*.55+.016*np.abs(noise(x,y,z,9,7))
    T={'eis':(eisk,[(-.75,.75),(-.3,.3),(.93,2.84)],.0085,'eis'),'heft':(eint(dorn([(0,0,.98),(.26,0,.92),(.46,0,1.02),(.50,0,1.34)],.115),kopf(.98,1.7,-.10),knauf(.14,.14),ringe([(.84,.125,.05),(.28,.115,.04)])),[(-.66,.66),(-.32,.2),(-.14,1.42)],.0075,'silber'),'griff':(wickel(.26,.86,.085),[(-.14,.14),(-.14,.14),(.2,.9)],.007,'leder')}
else: # Banner: Stange, Querholz, zerschlissenes Tuch, Zeichen aus Metall
    ART={'a_zorn':('rot','schwerter','bronze'),'a_wacht':('blau','schild','silber'),'a_hast':('stroh','pfeile','dunkel'),'a_heil':('gruen','kelch','bronze'),'a_letzt':('violett','schaedel','knochen'),'a_allein':('stoff','mond','silber'),'a_beute':('leder','muenze','bronze'),'a_veteran':('wappen','sterne','dunkel')}
    FA,ZE,ZM=ART[D]; sd=list(ART).index(D)
    fy=lambda x,z:(lambda t:.075*(.25+t)*s(x*7.5+sd+1.2*s(z*2.1+sd))+.022*s(x*19+z*3)*t-.03)(cl((2.25-z)/1.7,0,1))
    def tuchb(x,y,z):
        t=cl((2.25-z)/1.7,0,1); lo=.46+.24*np.abs(((x/.46+.5)%1)-.5)*2+.05*s(x*21+sd)+.03*s(x*47); d=np.maximum((np.abs(y+.10-fy(x,z))-.024)*.7,np.maximum(np.abs(x+.03*s(z*5+sd))-.66,np.maximum(z-2.27,lo-z)))
        R=np.random.RandomState(sd+3)
        for i in range(6): u,w=R.uniform(-.55,.55),R.uniform(.6,1.1); d=np.maximum(d,-(np.hypot((x-u)*1.6,z-w)-R.uniform(.03,.065)))
        sa=np.abs(np.abs(x+.03*s(z*5+sd))-.60)-.012; return np.where(sa<.02,d-.012*step(.01,-.01,sa),d)
    def zei(x,z):
        w=z-1.50; a=np.abs(x)
        if ZE=='schwerter':
            o=[]
            for sg in(1,-1): X,W=rot(x*sg,w,.72); o+=[np.maximum(np.abs(X)-.052*cl((.62-W)/.2,0,1),np.abs(W-.10)-.52),box(X,0*X,W+.24,(.17,1,.035),.01),np.hypot(X,W+.50)-.06]
            return np.minimum.reduce(o)
        if ZE=='schild': d=np.maximum(np.maximum(w-.36,a-.34),np.hypot(a+.30,w-.10)-.66); return np.minimum(np.maximum(d,-(d+.055)),np.maximum(np.minimum(a,np.abs(w-.08))-.040,d))
        if ZE=='pfeile': return np.minimum.reduce([np.maximum(np.abs(w-q+a*.9)-.075,a-.38) for q in(.42,.16,-.10)])
        if ZE=='kelch': return np.minimum.reduce([np.maximum(np.abs(np.hypot(x,w-.24)-.24)-.05,w-.24),np.maximum(np.abs(w-.25)-.035,a-.33),np.maximum(a-.045,np.abs(w+.16)-.18),np.maximum(np.abs(w+.36)-.045,a-.22),np.hypot(x,w-.42)-.075*cl(1-(w-.42)*3,.2,1)])
        if ZE=='schaedel': return a*0+9
        if ZE=='mond': return np.minimum(np.maximum(np.hypot(x,w)-.40,-(np.hypot(x-.17,w-.07)-.33)),np.maximum(np.maximum(a-.17,0)*0+np.abs(x-.16)+np.abs(w-.05)-.11,-9))
        if ZE=='muenze': r=np.hypot(x,w); return np.minimum(np.abs(r-.34)-.055,np.minimum(np.maximum(np.abs(np.abs(x)+np.abs(w)-.17)-.035,0*x-1),r-.045))
        def st(u,v,g): q=np.arctan2(x-u,w-v); r=np.hypot(x-u,w-v); f=np.abs(((q/1.2566)+.5)%1-.5)*1.2566; return (r*c(f)+r*s(f)*1.1-g)*.7
        return np.minimum.reduce([st(0,.20,.21),st(-.26,-.17,.16),st(.26,-.17,.16)])
    def zeichen(x,y,z):
        Y=y+.14-fy(x,z)
        if ZE=='schaedel': k=3.3; return np.minimum(np.maximum(schaedel(x/k,(Y-.10)/k,(z-1.58)/k)*k,Y-.03),np.minimum.reduce([np.maximum(cap(x*sg,Y,z,(-.44,0,.98),(.44,0,1.30),.045),-9) for sg in(1,-1)]+[ell(np.abs(x)-.46,Y,np.abs(z-1.14)-.17,(.07,.06,.06))]))
        k=zei(x,z); return np.maximum(k,np.abs(Y)-.045*cl(.35-k*14,.2,1))*.7
    oben={'schwerter':dorn([(0,0,2.42),(0,0,2.60),(0,0,2.98)],.13),'schild':dorn([(0,0,2.44),(.16,0,2.56),(.20,0,2.72),(0,0,2.98)],.085),'pfeile':dorn([(0,0,2.42),(.20,0,2.52),(.42,0,2.60),(.60,0,2.86)],.10),'kelch':knauf(2.60,.15),'schaedel':kopf(2.60,1.9,0),'mond':dorn([(0,0,2.44),(.30,0,2.46),(.36,0,2.74),(.16,0,2.94)],.085),'muenze':lambda x,y,z:np.maximum(np.abs(np.hypot(x,z-2.68)-.16)-.05,np.abs(y)-.05),'sterne':eint(dorn([(0,0,2.42),(0,0,2.62),(0,0,2.98)],.10),dorn([(0,0,2.62),(.12,0,2.64),(.30,0,2.70)],.07))}[ZE]
    def quer(x,y,z): a=np.abs(x); return np.minimum(cap(x,y+.05,z,(-.72,0,2.30),(.72,0,2.30),.050)+.004*noise(x,y,z,30,2),9)
    def besch(x,y,z): a=np.abs(x); return np.minimum.reduce([oben(x,y,z),ringe([(2.42,.10,.05),(2.16,.095,.03),(.12,.09,.10)])(x,y,z),ell(a-.76,y+.05,z-2.30,(.085,.085,.085)),cap(a,y+.05,z,(.80,0,2.30),(.96,0,2.36),.055,.006)]+[np.maximum(np.abs(np.hypot(y+.05,z-2.30)-.075)-.020,np.abs(a-u)-.028) for u in(.18,.42,.60)])
    T={'tuch':(tuchb,[(-.74,.74),(-.30,.10),(.38,2.32)],.0095,FA),'zeichen':(zeichen,[(-.62,.62),(-.42,.06),(.88,2.04)],.0078,ZM),'stange':(eint(stab(.05,2.5,.052),quer),[(-.8,.8),(-.12,.1),(.0,2.52)],.0095,'eiche'),'besch':(besch,[(-1.0,1.0),(-.22,.22),(-.02,3.02)],.0085,'bronze' if ZM!='bronze' else 'silber')}
