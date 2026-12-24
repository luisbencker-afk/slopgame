# Assassine: geduckt, Knochen-Halbmaske, zurückgestrichenes Haar, zwei Riesensicheln, langer geteilter Schal
exec(open(os.path.join(os.path.dirname(_k),'bogen.py')).read().split('# --- Kopf')[0]) # gemeinsame Helfer (blatt, lokal, falte, hand, leder)
HR,HL=np.array([-.98,-.42,1.50]),np.array([.96,-.66,.92])
SR,SL=V(-.40,-.10,1.52),V(.40,-.12,1.50); ER,EL=V(-.86,.04,1.16),V(.86,.00,1.12)
KR,KL2=V(-.50,-.42,.70),V(.50,-.20,.66); AR,AL=V(-.52,.04,.22),V(.62,.34,.22); ZR,ZL=einh(V(-.30,-1,0)),einh(V(.42,-1,0)) # Knie, Knöchel, Zehenrichtung
KO_=V(0,-.30,1.90); HS=1.18
def kopfl(x,y,z): X,Y,W=(x-KO_[0])/HS,(y-KO_[1])/HS,(z-KO_[2])/HS; Y,W=rot(Y,W,.10); return X,Y,W
def lauf(U,W,P): # vorzeichenbehafteter Abstand zu einer Linie, Lage 0..1, Überstand am Ende
    d=np.full(U.shape,9.,np.float32); T_=np.zeros(U.shape,np.float32); S_=np.ones(U.shape,np.float32); n=len(P)-1
    for i in range(n):
        a,b=P[i],P[i+1]; ex,ey=b-a; h=cl(((U-a[0])*ex+(W-a[1])*ey)/(ex*ex+ey*ey),0,1); q=np.hypot(U-a[0]-ex*h,W-a[1]-ey*h); m=q<d; d=np.where(m,q,d); T_=np.where(m,(i+h)/n,T_); S_=np.where(m,np.sign((U-a[0])*ey-(W-a[1])*ex),S_)
    v=einh(P[-1]-P[-2]); u=einh(P[1]-P[0]); e=np.where(T_>.9,(U-P[-1][0])*v[0]+(W-P[-1][1])*v[1],-9); e=np.maximum(e,np.where(T_<.1,(P[0][0]-U)*u[0]+(P[0][1]-W)*u[1],-9)); return d*S_,T_,e
# --- Kopf
def kopf(x,y,z):
    X,Y,W=kopfl(x,y,z); a=np.abs(X); d=ell(a+.02,Y-.02,W,(.27,.29,.32)); d=su(d,cap(a,Y,W,(.02,-.265,.035),(.20,-.19,.110),.048,.014),.02); d=ss(d,ell(a-.105,Y+.265,W-.005,(.100,.070,.058)),.015); d=su(d,box(a-.27,Y-.02,W+.03,(.03,.055,.075),.02),.02)
    return su(d,cap(X,Y,W,(0,.05,-.2),(0,.16,-.42),.15),.05)*HS
def augen(x,y,z): X,Y,W=kopfl(x,y,z); a=np.abs(X); return ell(a-.105,Y+.225,W-.004-(a-.1)*.42,(.082,.045,.032))*HS
def maske(x,y,z): # Knochenkiefer mit Zahnreihe und Wangendornen
    X,Y,W=kopfl(x,y,z); a=np.abs(X); d=ell(a+.045,Y-.0,W+.05,(.335,.345,.36)); d=su(d,cap(a,Y,W,(0,-.30,-.27),(.10,-.24,-.29),.06),.05); d=su(d,cap(a*1.5,Y,W,(0,-.325,.05),(0,-.345,-.05),.022),.03); o=np.where(a<.075,.045-1.35*a,-.056+.22*(a-.075)); d=np.maximum(np.maximum(d,W-o),np.maximum(-(W+.34),Y-.08)); d=np.maximum(d,-ell(X,Y-.02,W+.03,(.275,.30,.33)))
    m=np.abs(W+.185+a*a*2.2); d=ss(d,np.maximum(np.maximum(m-.012,a-.17),Y+.1),.006); z_=np.abs(((a/.072+.5)%1)-.5)*.072; d=ss(d,np.maximum(np.maximum(z_-.010,m-.055),np.maximum(a-.17,Y+.1)),.010); d=ss(d,np.maximum(linie(a,W,[(.020,-.045),(.050,-.110)])-.021,Y+.22),.008)
    for p,q,rr in(((.22,-.12,-.16),(.42,-.10,-.02),.055),): d=su(d,cap(a,Y,W,p,q,rr,.004),.03)
    return d*HS
def haar(x,y,z): # straff nach hinten gezogen, hoher Knoten mit Ring, schwerer Schweif
    X,Y,W=kopfl(x,y,z); a=np.abs(X); d=ell(X,Y-.03,W-.03,(.292,.315,.335)); d=np.maximum(d,-(W-.15+.62*(Y+.12)*(Y>-.12)-.07*step(.08,0,a)+.12*step(.13,.25,a))); w=np.arctan2(X,W*.75-Y*.75+.55); d=d-.030*falte(w*23,1.6)
    # ein schwerer, flacher Schweif: steigt aus dem Ring, bricht nach hinten um und fällt in zerfransten Spitzen, zur Seite verweht
    n,t_,e=lauf(Y,W,bez([(.13,.28),(.14,.74),(.52,.86),(.74,.40),(.92,-.30)],34)); Xs=X+.42*t_**1.7; A=.105+.075*s(np.pi*np.minimum(t_*1.25,1)); B=.115+.12*t_; w=np.arctan2(n/A,Xs/B); q=(np.sqrt((n/A)**2+(Xs/B)**2)-1)*np.minimum(A,B); q=q+.050*falte(w*4+t_*2.2,1.3)*(.45+t_)+.016*falte(w*9-t_*3,1.6); en=(1-t_)*1.75; q=np.maximum(np.maximum(q,e),(.62*(1-zack(w*1.75+.4,4))-en+.02)*.35); d=np.minimum(d,q*.75)
    return d*HS
def ring(x,y,z): X,Y,W=kopfl(x,y,z); Y,W=Y-.15,W-.375; Y,W=rot(Y,W,.35); q=np.hypot(X,Y); return np.maximum(np.abs(q-.120-.02*np.abs(W)/.05)-.030,np.abs(W)-.055)*HS
# --- Schal
def schal(x,y,z): # Wickel und zwei lange, gegabelte Enden
    X,Y=x,y+.18; W=z-1.525+.16*(Y+.05); th=np.arctan2(X,-Y); r=np.hypot(X/1.12,Y); t=cl((.17-W)/.36,0,1); R=.275+.13*s(t*2.6)+.02; f=falte(W*13+th*1.1+.7*s(th*2),2)*.070+falte(W*21-th*1.7,2)*.025; d=np.maximum(np.abs(r-R-f)-.03,np.abs(W+.01-.03*s(th*3))-.185)*.6
    for P,Z_,hw,ph in((bez([(-.10,.12),(-.45,.40),(-.95,.40),(-1.15,.95),(-1.72,.80)],30),(1.66,1.95,1.55,2.05),(.13,.25),0),(bez([(.10,.12),(.30,.55),(.75,.55),(1.05,.90),(1.55,1.10)],30),(1.62,1.62,1.30,1.12),(.13,.24),1.7)):
        def g(x,y,z):
            n,t,e=lauf(x,y,P); zc=bez([(q,) for q in Z_],41)[:,0]; c_=np.interp(t,np.linspace(0,1,41),zc); h=hw[0]+(hw[1]-hw[0])*t; w=z-c_; f=.050*s(w*11+t*9+ph)*(.4+t)+.055*falte(w*7+ph+t*3,2)*t; u=w/h
            q=np.maximum(np.maximum(np.abs(n-f)-.026,(np.abs(w)-h)*.8),e); L=2.; en=(1-t)*L; return np.maximum(q,(.55*np.maximum(0,1-np.abs(u-.05)*2.2)+.30*zack(u*2+ph,3)-en)*.35)
            for a_,b_,l_ in((.42,.5,.035),(.58,-.35,.05),(.72,.45,.04),(.30,-.6,.03)): q=np.maximum(q,-(np.sqrt(((t-a_)/l_)**2+((u-b_)/.16)**2)-1)*.05)
            return np.maximum(q,(np.abs(u)-1+.30*step(.6,1,np.abs(((t*7+ph)%1)-.5)*2))*h*.7)*.65
        d=np.minimum(d,g(x,y,z))
    return d
# --- Rumpf
def rumpfl(x,y,z): t=cl((z-.98)/.60,0,1); return x,y+.16*t-.04,t # nach vorn geneigt
def brust(x,y,z): # enges Lederwams aus schrägen, übereinander gewickelten Bahnen
    X,Y,t=rumpfl(x,y,z); rx=.255+.135*t; ry=.215+.055*t; e=(np.sqrt((X/rx)**2+(Y/ry)**2)-1)*ry; w=(z-1.0-.42*np.abs(X))/.125; k=w%1; d=np.maximum(e-.012-.040*(1-k),np.abs(z-1.27)-.33); d=d+.012*step(.10,0,k); d=su(d,np.maximum(np.maximum(e-.075,np.abs(X)-.030),Y),.015); return d*.85+hammer(x,y,z,.005)+narben(x,y,z,16,4,[(-.35,.35),(-.45,-.2),(1.0,1.55)],.2,.010,.014)
def gurt(x,y,z): # Kreuzgurt mit drei Wurfklingen, Gürtel
    X,Y,t=rumpfl(x,y,z); rx=.255+.135*t; ry=.215+.055*t; e=(np.sqrt((X/rx)**2+(Y/ry)**2)-1)*ry-.062; q=(X*.72+(z-1.28)*.69); d=np.maximum(np.maximum(np.abs(e)-.022,np.abs(q)-.050),np.abs(z-1.26)-.30); d=su(d,np.maximum(np.maximum(np.abs(e-.008)-.022,np.abs(np.abs(q)-.040)-.012),np.abs(z-1.26)-.30),.005)
    e=(np.sqrt((X/.30)**2+(Y/.26)**2)-1)*.27; W=z-1.0+.10*X; b=np.maximum(np.abs(e)-.035,np.abs(W)-.072); b=su(b,np.maximum(np.abs(e-.012)-.035,np.abs(np.abs(W)-.056)-.016),.006); return np.minimum(d,b)*.9
def klein(x,y,z): # Wurfklingen und Gürtelplatte
    d=leer(x)
    for i in range(3): px=-.14+.13*i; d=blatt(d,x,y,z,(px,-.405+.10*abs(px-.0)+.035*i,1.455-.135*i),(-.55,.05,-.80),(0,-1,.2),.25,.050,.0,.020,.45)
    return blatt(d,x,y,z,(0,-.29,1.10),(0,-.05,-1),(0,-1,0),.30,.125,.0,.026,.45)
def tuecher(x,y,z): # spitze Lendentücher vorn und hinten, hinten länger und geteilt
    d=leer(x)
    for sg in(-1,1):
        y0=(-.285 if sg<0 else .27); t=cl((.98-z)/.7,0,1.2); yy=y0+sg*(.12*t+.16*t*t); hw=.20+.05*t if sg<0 else .27+.10*t; f=(falte(x*13+t*1.5+sg,2)*.060)*(.3+t); lo=(.34+1.0*np.abs(x)+.10*zack(x*9,2)) if sg<0 else (.20+.10*zack(x*9+.3,5)+.9*np.abs(np.abs(x)-.20)-.06*(x<0)); q=np.maximum(np.maximum(np.abs(y-yy-f)-.024,np.abs(x)-hw),np.maximum(z-1.0,(lo-z)*.6))*.6
        for a_,b_ in((-.10,.62),(.12,.50),(.24,.66),(-.26,.55)): q=np.maximum(q,-(np.sqrt(((x-a_)/.024)**2+((z-b_)/.075)**2)-1)*.016)
        d=np.minimum(d,q)
    return d
def schulter(x,y,z): # je zwei schmale Klingenplatten mit Dorn
    d=leer(x)
    for S_ in(SR,SL):
        sg=np.sign(S_[0])
        for i,(el,L,w) in enumerate(((.05,.40,.15),(.62,.34,.14))):
            for f in(-.75,0,.75): o=V(sg*np.cos(f)*np.cos(el),np.sin(f)*np.cos(el),np.sin(el)); q=V(-sg*np.cos(f)*np.sin(el)*-1,-np.sin(f)*np.sin(el)*-1,-np.cos(el)); q=V(sg*np.cos(f)*np.sin(el),np.sin(f)*np.sin(el),-np.cos(el)); d=blatt(d,x,y,z,S_+o*V(.17,.19,.18),q+o*.45,o,L,w,.05,.022,.45)
    return d
# --- Glieder
def arm(x,y,z): # sehnige nackte Arme
    d=leer(x)
    for S_,E,H in((SR,ER,HR),(SL,EL,HL)):
        v=E-S_; d=np.minimum(d,su(cap(x,y,z,S_,E,.125,.090),cap(x,y,z,S_+v*.30+V(0,-.05,.02),S_+v*.68+V(0,-.05,.02),.085,.075),.03)); d=su(d,cap(x,y,z,E,H+V(0,.10,0),.095,.075),.03); d=su(d,cap(x,y,z,S_+v*.45+V(0,.055,0),E+V(0,.03,0),.07,.05),.02)
    return d+.004*noise(x,y,z,25,3)
def schiene(x,y,z): # Unterarmklingen: drei Blätter um den Arm
    d=leer(x)
    for E,H in((ER,HR),(EL,HL)):
        U=H+V(0,.12,0); v=einh(U-E); L=np.linalg.norm(U-E); sg=np.sign(E[0]); a=einh(np.cross(v,V(0,0,1)))*1.; b=np.cross(a,v); l=(x-E[0])*v[0]+(y-E[1])*v[1]+(z-E[2])*v[2]; r=np.sqrt(np.maximum((x-E[0])**2+(y-E[1])**2+(z-E[2])**2-l*l,0)); 
        for g in(.22,.86): d=np.minimum(d,np.maximum(np.abs(r-.118)-.026,np.abs(l-g*L)-.038))
        for w in np.arange(5)*1.2566: o=a*np.cos(w)+b*np.sin(w); d=blatt(d,x,y,z,U-v*.02+o*.105,-v+o*.10,o,L*1.02+(.16 if o[0]*sg>.75 else 0),.078,.0,.020,.5)
    return d
def haende(x,y,z): return np.minimum(hand(x,y,z,HR,GR),hand(x,y,z,HL,GL))+leder(x,y,z,.6)
def bein(x,y,z):
    d=leer(x)
    for sg,K,A in((-1,KR,AR),(1,KL2,AL)):
        H=V(sg*.16,.06,.95)
        for a,b,r0,r1 in((H,K,.185,.095),(K,A,.105,.095)):
            v=b-a; l=((x-a[0])*v[0]+(y-a[1])*v[1]+(z-a[2])*v[2])/(v@v); d=su(d,(cap(x,y,z,a,b,r0,r1)-falte(l*8+noise(x,y,z,5,9)*2.4,1.8)*.075)*.8,.03)
    return d
def stiefel(x,y,z):
    d=leer(x)
    for A,Zr,K in((AR,ZR,KR),(AL,ZL,KL2)):
        X,Y=x-A[0],y-A[1]; q=X*Zr[0]+Y*Zr[1]; a=np.abs(X*-Zr[1]+Y*Zr[0]); t=cl((q+.14)/.66,0,1); hw=.125*(1-.85*t**2.6)+.012*s(t*3); Hh=.24-.20*step(.12,.85,t); lo=0*t; f=np.maximum(np.maximum(a-hw*(1-.45*cl((z-lo)/np.maximum(Hh-lo,.03),0,1)**2),np.abs(q-.19)-.34),np.maximum(z-Hh,lo-z))*.7; f=f+.014*falte(q*26,2)*step(.0,.14,z)*(t<.8)
        v=K-A; sch=cap(x,y,z,A,A+v*.55,.115,.150); l=((x-A[0])*v[0]+(y-A[1])*v[1]+(z-A[2])*v[2])/(v@v); sch=sch-.022*np.abs(s(l*16+np.arctan2(X,-Y)*.8))**.6; sch=np.maximum(sch,(l-.58)*np.linalg.norm(v)); d=np.minimum(d,su(f,sch*.8,.03))
    return np.maximum(d,-z)+leder(x,y,z,.7)
def beinschiene(x,y,z): # Kniedorn und Schienbeinplatte
    d=leer(x)
    for K,A,Zr in((KR,AR,ZR),(KL2,AL,ZL)):
        v=einh(A-K); o=einh(Zr-v*(Zr@v)); d=blatt(d,x,y,z,K+o*.125+v*.04,v,o,.50,.130,.0,.022,.55); d=blatt(d,x,y,z,K+o*.180+v*.19,-v+o*.02,o,.48,.165,.10,.024,.5)
    for sg,K in((-1,KR),(1,KL2)): H=V(sg*.17,.04,.98); v=einh(K-H); o=einh(V(sg*.45,-1,.9)-v*(V(sg*.45,-1,.9)@v)); o2=einh(V(sg,-.1,.2)-v*(V(sg,-.1,.2)@v)); d=blatt(d,x,y,z,H+o*.175+v*.05,v+o*.04,o,.56,.165,.0,.026,.50); d=blatt(d,x,y,z,H+o2*.175+v*.02,v+o2*.10,o2,.46,.150,.0,.026,.50)
    return d
# --- Sicheln: Griffachse und Ebene je Hand, Kurve in der Ebene (u quer, w längs des Griffs)
GR,QR=einh(V(-.10,-.10,1)),V(-1,-.25,0); GL,QL=einh(V(.34,-.22,.92)),V(1,.0,-.35)
SI=bez([(0,.10),(.10,.45),(.66,.62),(.60,1.45),(-.34,1.62)],36)
def sichel(x,y,z,H,G,Q):
    U,N,W=achsen(H,G,x,y,z,Q); n,t,e=lauf(U,W,SI); b=.060+.105*step(.0,.35,t); b=b*cl((1-t)/.42,0,1)**.75+.002; za=(t*7)%1; aus=b+0*t; inn=b*.9-.055*step(.55,1,za)*step(.10,.2,t)*step(.80,.62,t); k=np.minimum(aus-n,inn+n) # außen die Schneide, innen Kerben
    dk=.008+.034*step(0,.085,k); d=np.maximum(np.maximum(-k*.8,np.abs(N)-dk),e); d=d+.016*step(.012,.003,np.abs(n+b*.10)-.012)*(t>.08)*(t<.72)*(np.abs(N)>.02); d=su(d,np.maximum(cap(U,N,W,(.10,0,.24),(-.22,0,.44),.075,.004),np.abs(N)-.03),.02); return d
def klingen(x,y,z): return np.minimum(sichel(x,y,z,HR,GR,QR),sichel(x,y,z,HL,GL,QL))+narben(x,y,z,24,3,[(-1.7,1.8),(-.8,-.3),(.6,2.9)],.2,.010,.012)
def griffe(x,y,z):
    d=leer(x)
    for H,G,Q in((HR,GR,QR),(HL,GL,QL)):
        U,N,W=achsen(H,G,x,y,z,Q); d=np.minimum(d,cap(U,N,W,(0,0,-.24),(0,0,.16),.050)-.010*np.abs(s(W*42+np.arctan2(N,U)))); d=np.minimum(d,box(U,N,W-.17,(.115,.060,.035),.012)); d=np.minimum(d,cap(U,N,W,(0,0,-.22),(.03,0,-.42),.070,.005))
    return d
T={'kopf':(kopf,[(-.44,.44),(-.80,.24),(1.38,2.40)],.009,'haut'),'augen':(augen,[(-.28,.28),(-.70,-.44),(1.78,2.06)],.008,'glut'),'maske':(maske,[(-.56,.56),(-.90,-.1),(1.42,1.98)],.008,'knochen'),'haar':(haar,[(-1.0,.60),(-.74,1.20),(1.30,3.10)],.010,'stoff'),
'ring':(ring,[(-.24,.24),(-.36,.12),(2.18,2.52)],.008,'bronze'),'schal':(schal,[(-1.80,1.66),(-.76,1.36),(.92,2.34)],.0110,'violett'),'brust':(brust,[(-.52,.52),(-.56,.36),(.92,1.62)],.009,'dunkel'),'gurt':(gurt,[(-.50,.50),(-.56,.36),(.86,1.60)],.0085,'dunkel'),'klein':(klein,[(-.42,.42),(-.60,-.2),(.70,1.56)],.008,'silber'),'tuecher':(tuecher,[(-.46,.46),(-.70,.70),(.12,1.02)],.010,'stoff'),
'schulter':(schulter,[(-.92,.92),(-.56,.36),(1.0,1.92)],.009,'dunkel'),'arm':(arm,[(-1.12,1.12),(-.72,.20),(.80,1.72)],.011,'haut'),'schiene':(schiene,[(-1.26,1.26),(-.72,.36),(.76,1.60)],.0085,'silber'),'haende':(haende,[(-1.24,1.24),(-.96,-.20),(.66,1.76)],.0085,'leder'),
'bein':(bein,[(-.74,.80),(-.66,.50),(.12,1.18)],.011,'stoff'),'stiefel':(stiefel,[(-.86,.96),(-.66,.60),(-.01,.60)],.0085,'leder'),'beinschiene':(beinschiene,[(-.90,.90),(-.94,.44),(.10,1.24)],.0085,'dunkel'),
'klingen':(klingen,[(-1.94,2.20),(-1.0,-.2),(.50,3.24)],.0095,'silber'),'griffe':(griffe,[(-1.2,1.24),(-.84,-.24),(.76,1.76)],.0085,'bronze'),'sockel':T['sockel']}
zus('brust','gurt','schulter')
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',maske='kopf',haar='kopf',ring='kopf',schal='rumpf',brust='rumpf',klein='rumpf',tuecher='huefte',beinschiene='bein',klingen='hand',griffe='hand')
KNOCHEN=dict(kopf=((0,-.22,1.62),'rumpf'),armR=((-.40,-.10,1.52),'rumpf'),handR=((-.96,-.32,1.44),'armR'),armL=((.40,-.12,1.50),'rumpf'))
GEW=dict(kopf=1.37,augen=0.23,maske=2.0,haar=3.08,ring=0.38,schal=2.33,klein=0.38,tuecher=0.92,arm=0.79,schiene=1.31,haende=1.24,bein=1.25,stiefel=1.51,beinschiene=1.55,klingen=2.86,griffe=0.4,brust=2.77)
KLEIN=('klein','augen')
def HIEB(t): # ducken, abspringen, dann beide Sicheln über Kreuz nach vorn
    a=e(0,.30,t)-e(.34,.50,t); h=e(.36,.52,t)-e(.72,1,t); hoch=S(math.pi*min(1,max(0,(t-.20)/.36)))
    return {'huefte':((0,0,-10*a+8*h),(0,-.22*h,.40*hoch)),'rumpf':((-10*a+16*h,0,-14*a+10*h),(0,0,0)),'kopf':((8*a-14*h,0,10*a-8*h),(0,0,0)),
     'armR':((-48*a+34*h,0,-14*a+38*h),(0,-.10*h,0)),'handR':((-18*a+52*h,0,0),(0,0,0)),'armL':((-22*a+48*h,0,16*a-34*h),(0,-.10*h,.12*h)),
     'beinR':((-14*hoch,0,0),(0,0,0)),'beinL':((16*hoch,0,0),(0,0,0))}
def lauf_(t): # geduckter Lauf, etwas angehoben, damit die gespreizten Füße nicht in den Boden schlagen
    w=S(tau*t); q=math.cos(tau*t); return {'huefte':((5,2.5*w,6*w),(0,0,.045+.075*abs(w))),'rumpf':((6,-2*w,-10*w),o3),'kopf':((-10,0,5*w),o3),'beinR':((17*w,0,0),(0,0,.07*max(0,q))),'beinL':((-17*w,0,0),(0,0,.07*max(0,-q))),'armR':((-12*w,0,0),o3),'armL':((12*w,0,0),o3)}
CLIPS=dict(Laufen=(24,lauf_))
