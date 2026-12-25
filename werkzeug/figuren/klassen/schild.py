# Söldner: eine Wand aus Schild mit Zinnen und Eisenfratze, dahinter ein halsloser Plattenträger mit Topfhelm und Streitkolben
# ---- Schild: X quer, Y vom Feind weg, W hoch
def sk(x,y,z): X,Y=rot(x-.17,y+.90,.13); Y,W=rot(Y,z-.97,-.05); return X,Y+.32*X*X,W
def rand(X,W): # >0 innen; oben Zinnen, unten Spitzen, Scharten
    a=np.abs(X); zi=np.abs(((X/.37+.5)%1)-.5)*2; o=.90+.16*step(.60,.42,zi); u=.93-.12*np.abs(((X/.37+.5)%1)-.5)*2; k=np.minimum(np.minimum(.76-a+.03*step(.2,.9,-W),o-W),W+u)
    for px,pw,q in((-.79,.42,.10),(.80,-.25,.11),(.42,1.09,.09),(-.78,-.55,.08)): k=np.minimum(k,np.hypot(X-px,(W-pw)*1.2)-q+.015*s(np.arctan2(W-pw,X-px)*5))
    return k
def brett(x,y,z,rot_):
    X,Y,W=sk(x,y,z); k=rand(X,W); j=np.floor(X/.19+.5); u=np.abs(X/.19+.5-j-.5)*.19*2; d=np.maximum(np.abs(Y+.012*s(j*2.1))-.050,-k); d=d+.020*step(.17,.19,u)+.006*s(X*150+3*noise(X,0*X,W,3,8)); m=np.abs(X)-.285; d=np.maximum(d,m if rot_ else -m); return d+narben(X,Y,W,16,6,[(-.7,.7),(-.07,-.04),(-.85,.8)],.42,.014,.026)
def bretter(x,y,z): return brett(x,y,z,False)
def streifen(x,y,z): return brett(x,y,z,True) # blutrot gestrichene Mitte
def beschlag(x,y,z): # Rahmen, Querbänder, Eisenfratze
    X,Y,W=sk(x,y,z); k=rand(X,W); a=np.abs(X); d=np.maximum(np.maximum(np.abs(Y)-.080,-k),k-.085)
    for w in(-.60,.70): d=np.minimum(d,np.maximum(np.maximum(np.abs(W-w)-.070,np.abs(Y)-.085),-k))
    for w in(-.60,.70):
        for q in(.19,.46): d=np.minimum(d,np.sqrt((a-q)**2+(W-w)**2+(Y+.080)**2)-.042)
    g=ell(X,Y+.02,W-.02,(.46,.29,.56)); g=np.maximum(g,a*.50-Y*.87-.225); g=np.maximum(g,-W*.45-Y*.89-.235); g=np.maximum(g,W*.62-Y*.78-.285); g=np.maximum(g,a*.93+np.abs(W)*.36-.45); f=np.maximum(g,Y); u=W-.02-(.08+a*.55)
    br=np.maximum(np.maximum(np.abs(u-.055)-.060,g-.085+.6*np.abs(u-.03)),np.maximum(Y,-g-.05)); f=su(f,br,.006); e=np.maximum(np.maximum(u,-(u+.170-.40*np.abs(a-.185))),np.abs(a-.185)-.130); f=np.maximum(f,-np.maximum(e,-.09-g))
    na=np.maximum(np.maximum(a-.040-.25*cl(.05-W,0,.2),np.abs(W-.0)-.13),np.maximum(g-.065,Y)); f=su(f,na,.005); m=W+.235+1.7*a*a; f=np.maximum(f,-np.maximum(np.maximum(np.abs(m)-.090,a-.225),-.09-g)); return np.minimum(d,f)
def zier(x,y,z): # blanke Zähne der Fratze, Dornen auf den Bändern
    X,Y,W=sk(x,y,z); a=np.abs(X); d=np.full(x.shape,9.,np.float32)
    for i,q in enumerate((-.17,-.06,.06,.17)):
        for o in(1,-1): v=(W+.235+1.7*q*q)*o; d=np.minimum(d,cap(X,Y,v,(q,-.15+.35*abs(q),.11),(q*.95,-.215+.35*abs(q),-.055 if o>0 else -.01),.055,.010))
    for w in(-.60,.70): d=np.minimum(d,cap(a,Y,W-w,(.325 if w<0 else .325,-.05,0),(.36,-.34,.03),.075,.006))
    return d
# ---- Helm
K0=V(0,-.16,2.14)
def lk(x,y,z): return x-K0[0],y-K0[1],z-K0[2]
def topf(a,y): return np.maximum(np.maximum(a,np.abs(y)),np.maximum((a+np.abs(y))*.74,(a*.5+np.abs(y)*.87)*1.02))
def schlitz(a,z): return np.maximum(np.abs(z+.01-.42*a)-.068,np.abs(a-.165)-.125)
def helm(x,y,z): # flacher, kantiger Topfhelm mit Zinnenkranz
    x,y,z=lk(x,y,z); a=np.abs(x); q=topf(a,y-.03); R=.360-.05*step(-.1,.36,z); d=np.maximum(q-R,np.abs(z)-.36); th=np.arctan2(x,-y)
    d=np.maximum(d,z*.93-y*.37-.36)
    for i in range(7): w=i/7*2*np.pi; L=.20+.09*c(w)+.05*(i%2); A=V(.29*s(w),.03-.29*c(w),.27+.0*L); d=su(d,cap(x,y,z,A,A+V(.10*s(w),-.10*c(w),L+.08),.072,.008),.012) # eiserne Dornenkrone
    st=np.maximum(np.maximum(np.abs(q-R)-.042,np.abs(z-.105-.42*a)-.045),y-.2); d=su(d,st,.005); d=su(d,np.maximum(np.maximum(np.abs(q-R)-.050,a-.042),np.maximum(np.abs(z+.06)-.30,y)),.005); d=su(d,np.maximum(np.abs(q-R)-.040,np.abs(z+.33)-.040),.005)
    d=np.maximum(d,-np.maximum(schlitz(a,z),np.maximum(y,-.15-(q-R))))
    for i in range(3): d=np.maximum(d,-np.maximum(np.maximum(np.abs(a-.10-.075*i)-.020,np.abs(z+.19-.03*i)-.075),np.maximum(y,-.06-(q-R))))
    return d
def augen(x,y,z): x,y,z=lk(x,y,z); a=np.abs(x); q=topf(a,y-.03)-.36; return np.maximum(np.maximum(schlitz(a,z)+.020,y),np.maximum(q+.055,-q-.17))
def busch(x,y,z): # rotes Rosshaar, nach hinten fallend
    R=np.random.RandomState(9); Q=[]
    for i in range(8): u=i/7*2-1; A=K0+V(u*.08,.10+.03*(i%2),.36-.03*abs(u)); Q.append(straehne(R,A,V(u*.55,1.,.40-.25*abs(u)),V(u*.5,.2,1),.78,.16,.95))
    return zotten(x,y,z,Q)
# ---- Rumpf
def harnisch(x,y,z): # Tonnenpanzer mit hoher, gezackter Halsberge
    a=np.abs(x); zz=z-1.44; d=ell(x,y,zz,(.60,.50,.58)); d=np.maximum(d,a*.55-y*.83-.400); d=np.maximum(np.maximum(d,z-1.80),1.02-z); d=su(d,np.maximum(np.maximum(d-.035,a-.040),y),.005)
    for w in(1.16,1.30): d=np.maximum(d,-np.maximum(np.abs(z-w+.10*a)-.012,-.03-d))
    r=np.hypot(x,(y+.02)*1.1); th=np.arctan2(x,-y); R=.44+.18*(z-1.74); ob=1.98-.07*np.abs(((th/np.pi*4)%1)-.5)*2-.10*step(.5,1.,c(th)); h=np.maximum(np.maximum(np.abs(r-R)-.045,z-ob),1.62-z); h=su(h,np.maximum(np.maximum(np.abs(r-R)-.070,np.abs(z-ob+.030)-.030),1.6-z),.005); return np.minimum(d,h)+narben(x,y,z,10,3,[(-.5,.5),(-.5,-.3),(1.1,1.8)],.3,.014,.018)
def blech(x,y,z,sg,G,n): # kantige, gestaffelte Platten mit Mittelgrat, Randleiste und Riss
    d=np.full(x.shape,9.,np.float32); a,zz=rot(sg*x-.62,z-1.70,.40); a,yy,zz=a/G,(y+.02)/G,zz/G; phi=np.arctan2(yy,a+.12); b=np.abs(yy)
    for i in range(n):
        X,W=a-.06*i,zz+.15*i; e=ell(X,yy,W,(.40,.42,.36)); e=np.maximum(e,X*.78+W*.62-.285); e=np.maximum(e,X*.55+b*.66+W*.51-.290); e=np.maximum(e,b*.72+W*.69-.300); e=np.maximum(e,W-.255); za=np.abs(((phi/.80+.5*i)%1)-.5)*2; k=W+.05+.10*za**1.6-.06*cl(X-.1,0,1); e=e-.10*cl((.12-W)/.2,0,1)**2; p=np.maximum(np.maximum(e-.015,-e-.13),np.maximum(-k*.8,-(X+.24))); ri=np.maximum(np.maximum(np.abs(e-.018)-.032,np.abs(k-.030)*.8-.026),-(X+.24)); gr=np.maximum(np.maximum(np.abs(e-.018)-.036,b-.034),np.maximum(-k*.8,-(X+.24))); d=np.minimum(d,su(su(p,ri,.005),gr,.005)*G)
    return np.maximum(d,-np.maximum(linie(yy,zz,[(-.20,.32),(-.16,.20),(-.22,.10),(-.17,.02)])-.020,-(a+.02)))
def schultern(x,y,z): # schwere Doppelschultern mit Eisenstacheln
    d=np.minimum(blech(x,y,z,1,1.16,3),blech(x,y,z,-1,1.16,3)); a=np.abs(x)
    for A,B in((V(.84,-.20,1.98),V(.92,-.36,2.20)),(V(.88,.0,2.0),V(1.0,.0,2.26)),(V(.84,.20,1.98),V(.92,.36,2.20))): d=su(d,cap(a,y,z,A-(B-A)*.2,B,.085,.008),.012)
    return d
def gepaeck(x,y,z): # Deckenrolle und Tornister
    y=y-.50; r=np.hypot(y-.10,z-1.70); w=np.arctan2(z-1.70,y-.10); sp=.012*np.abs(s(w*2+r*46)); d=np.maximum(r-.195+.020*np.abs(s(x*8+w)),np.abs(x)-.56-sp); d=np.maximum(d,-(np.maximum(np.abs(np.abs(x)-.30)-.045,.172-r))); d=np.minimum(d,np.maximum(np.abs(r-.180)-.030,np.abs(np.abs(x)-.30)-.036)); b=box(x,y-.02,z-1.30,(.36,.17,.26),.05); kl=box(x,y-.10,z-1.40,(.38,.14,.13),.03); return np.minimum(d,su(b+.012*np.abs(s(x*11+z*5)),kl,.01))
# ---- Arme
SR,ER,HRa=V(-.68,.0,1.64),V(-1.08,.06,1.30),V(-1.04,-.42,1.24); SL,EL,HLa=V(.68,.0,1.62),V(1.0,-.22,1.26),V(.45,-.66,1.10); KV=nor(V(-.10,-.16,1))
def glied(x,y,z,A,B): v=B-A; L=np.linalg.norm(v); X,Y,W=achse(x,y,z,A,v); return W/L,np.hypot(X,Y),X,Y,W,L
def aermel(x,y,z): # Lumpenärmel mit scharfen Querfalten
    d=np.full(x.shape,9.,np.float32)
    for S,E,H in((SR,ER,HRa),(SL,EL,HLa)):
        for A,B,r0,r1 in((S,E,.20,.165),(E,H,.165,.12)): t,r,X,Y,W,L=glied(x,y,z,A,B); w=np.arctan2(Y,X); u=(W/.115+.25*s(w*2)+.2*w)%1; d=np.minimum(d,cap(x,y,z,A,B,r0,r1)-.030*u*(np.abs(t-.5)<.55)+.012)
    return d
def armzeug(x,y,z): # kantige Armschienen, Ellenbogendorn
    d=np.full(x.shape,9.,np.float32)
    for E,H in((ER,HRa),(EL,HLa)):
        t,r,X,Y,W,L=glied(x,y,z,E,H); q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); R=.215-.03*t; p=np.maximum(q-R,np.abs(t-.46)*L-.20); p=su(p,np.maximum(q-R-.030,np.abs(np.abs(t-.46)*L-.170)-.034),.005); sg=np.sign(E[0]); d=np.minimum(d,su(p,cap(x,y,z,E+V(sg*.05,.06,-.02),E+V(sg*.20,.30,-.02),.145,.008),.02))
    return d
def haende(x,y,z): return np.minimum(griffhand(*(q/1.12 for q in achse(x,y,z,HRa,KV)))*1.12,griffhand(*achse(x,y,z,HLa,V(0,0,1))))
KW=1.02
def kolben(x,y,z): # acht Schlagblätter mit Zacken
    X,Y,W=achse(x,y,z,HRa,KV); w=W-KW; r=np.hypot(X,Y); th=np.arctan2(Y,X); u=np.abs(((th/(2*np.pi)*7)%1)-.5)*2*np.pi/7*r; p=.30-.55*np.abs(w-.02)-.05*step(.03,.0,np.abs(np.abs(w-.02)-.13)); d=np.maximum(np.maximum(u-.034,r-p),np.abs(w)-.27)*.8; d=np.minimum(d,np.maximum(r-.125+.12*np.abs(w),np.abs(w)-.30)); d=np.minimum(d,cap(X,Y,w,(0,0,.2),(0,0,.52),.075,.006)); return np.minimum(d,np.maximum(r-.095+.12*np.abs(W+.42),np.abs(W+.42)-.09))
def stiel(x,y,z): X,Y,W=achse(x,y,z,HRa,KV); r=np.hypot(X,Y); u=(W/.085+np.arctan2(Y,X)/(2*np.pi))%1; return np.maximum(r-.058-.016*u*(np.abs(W)<.36),np.maximum(W-KW,-W-.42))
# ---- Unterleib
def rock(x,y,z): # schwere Stoffbahnen
    th=np.arctan2(x,-y); r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.10-z)/.70,0,1.2); n=9; q=th/(2*np.pi)*n; k=np.floor(q)%n; u=q-np.floor(q); R=.56+.28*t+.055*u*(.3+t)+.03*np.abs(s(q*np.pi*2))*t; lo_=.36+.07*s(k*2.3)+.10*np.abs(u-.45)*2; sp=np.where(t>.22,(.04+.07*cl(t-.3,0,1)-np.minimum(u,1-u))*2*np.pi*R/n,-9); return np.maximum(np.maximum(np.abs(r-R)-.036,sp),np.maximum(z-1.10,lo_-z))*.6
def guertel(x,y,z): # Doppelgurt mit prallen Soldbeuteln
    r=(np.sqrt((x/.58)**2+(y/.50)**2)-1)*.53; d=np.full(x.shape,9.,np.float32)
    for b in(z-1.10-.05*x,z-1.02+.10*x): e=np.maximum(np.abs(r)-.050,np.abs(b)-.060); d=np.minimum(d,su(e,np.maximum(np.abs(r)-.066,np.abs(np.abs(b)-.046)-.018),.005))
    for px,py,q in((-.50,-.36,1.),(-.62,.10,.85),(.30,.52,1.)): X,Y,W=(x-px)/q,(y-py)/q,(z-.90)/q; th=np.arctan2(X,Y); rr=np.hypot(X,Y); R=np.interp(W,[-.17,-.13,-.02,.07,.10,.15],[.02,.13,.155,.075,.06,.11]); d=np.minimum(d,np.maximum(rr-R+.018*np.abs(s(th*4))*step(-.12,.05,W),np.abs(W+.01)-.16)*.6*q)
    return d
FU=((-1,-.40,.12,-.22),(1,.40,-.06,.22))
def je(x,y,z,f): return np.minimum.reduce([f(*rot(x-fx,y-fy,-w),z,sg) for sg,fx,fy,w in FU])
def hosen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,fx,fy,w in FU: t,r,X,Y,W,L=glied(x,y,z,V(sg*.20,0,1.02),V(fx,fy+.02,.42)); d=np.minimum(d,cap(x,y,z,V(sg*.20,0,1.02),V(fx,fy+.02,.42),.23,.185)-.026*((W/.12+.2*s(np.arctan2(Y,X)*2))%1))
    return np.maximum(d,.02-np.abs(x)) # Beine getrennt lassen: feld.py teilt bei x=0, offene Hüllen stülpt es um
def beinzeug(x,y,z): # Plattenschuhe und Beinröhren in Stufen
    def f(a,Y,z,sg):
        d=np.full(a.shape,9.,np.float32)
        for i in range(4): yy=-.40+.13*i; e=np.maximum(np.maximum(np.abs(a)-.135-.022*i,z-.17-.045*i),np.maximum((np.abs(a)+z)*.72-.200-.048*i,np.maximum(-Y+yy-.10,Y-yy-.08))); e=np.maximum(e,(z*.6-Y*.8)-.42-.0*i); d=np.minimum(d,e)
        r=np.maximum(topf(np.abs(a),Y),0); 
        for i in range(2): z0=.24+.22*i; d=np.minimum(d,su(np.maximum(r-.200-.022*i,np.abs(z-z0-.10)-.13),np.maximum(r-.228-.022*i,np.abs(z-z0-.205)-.030),.005))
        kn=np.maximum(np.maximum(r-.275,np.abs(a)*.66-Y*.75-.225),np.abs(z-.66)-.13); return np.minimum(d,su(kn,cap(a,Y,z,(0,-.24,.67),(0,-.44,.74),.075,.008),.015))
    return np.maximum(je(x,y,z,f),-z)
T={'bretter':(bretter,[(-.70,1.04),(-1.22,-.58),(-.0,2.14)],.009,'holz'),'streifen':(streifen,[(-.22,.56),(-1.10,-.68),(-.0,2.14)],.009,'rot'),'beschlag':(beschlag,[(-.70,1.04),(-1.40,-.58),(-.0,2.14)],.009,'dunkel'),'zier':(zier,[(-.34,.68),(-1.42,-.76),(.24,1.84)],.009,'silber'),
'helm':(helm,[(-.50,.50),(-.66,.40),(1.70,2.90)],.0085,'dunkel'),'augen':(augen,[(-.34,.34),(-.56,-.12),(2.0,2.40)],.008,'glut'),'busch':(busch,[(-.62,.62),(-.26,1.02),(1.60,2.98)],.010,'rot'),
'panzer':(eint(harnisch,schultern),[(-1.42,1.42),(-.74,.66),(.92,2.34)],.010,'dunkel'),'gepaeck':(gepaeck,[(-.62,.62),(.26,.92),(.98,1.96)],.010,'leder'),
'aermel':(aermel,[(-1.32,1.24),(-.90,.32),(.88,1.90)],.010,'stoff'),'armzeug':(armzeug,[(-1.46,1.40),(-.86,.48),(.86,1.60)],.010,'silber'),'haende':(haende,[(-1.32,.66),(-.88,-.22),(.88,1.52)],.009,'leder'),
'kolben':(kolben,[(-1.50,-.78),(-.92,-.18),(.64,2.80)],.009,'silber'),'stiel':(stiel,[(-1.32,-.86),(-.70,-.24),(.76,2.30)],.009,'eiche'),
'rock':(rock,[(-1.0,1.0),(-.94,.94),(.22,1.14)],.010,'stoff'),'guertel':(guertel,[(-.84,.72),(-.62,.72),(.68,1.24)],.009,'leder'),'hosen':(hosen,[(-.72,.72),(-.42,.38),(.26,1.26)],.012,'stoff'),'beinzeug':(beinzeug,[(-.86,.86),(-.76,.44),(-.01,.84)],.0095,'dunkel'),'sockel':T['sockel']}
# --- BLENDER ---
AN=dict(bretter='armL',streifen='armL',beschlag='armL',zier='armL',helm='kopf',augen='kopf',busch='kopf',panzer='rumpf',gepaeck='rumpf',aermel='arm',armzeug='arm',haende='hand',kolben='handR',stiel='handR',rock='huefte',guertel='huefte',hosen='bein',beinzeug='bein')
GEW=dict(bretter=1.0,streifen=.5,beschlag=3.0,zier=.6,helm=2.0,augen=.12,busch=1.0,panzer=2.8,gepaeck=.7,aermel=.5,armzeug=.9,haende=.7,kolben=1.2,stiel=.2,rock=.8,guertel=.7,hosen=.2,beinzeug=1.4)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.10,1.80),'rumpf'),handR=((-1.04,-.36,1.26),'armR'),armR=((-.68,0,1.64),'rumpf'),armL=((.68,0,1.62),'rumpf'))
def STEHEN(t): return {'rumpf':((1.0*S(tau*t),0,1.2*S(tau*t)),(0,0,.010*S(tau*t))),'kopf':((-1*S(tau*t),0,7*S(tau*t+1)),o3),'armR':((3*S(tau*t+.6),0,0),o3),'armL':((-.8*S(tau*t),0,-1.0*S(tau*t)),o3)}
def LAUFEN(t): return {'huefte':((3,3.5*S(tau*t),3*S(tau*t)),(0,0,.05*abs(S(tau*t)))),'rumpf':((3,-3*S(tau*t),-5*S(tau*t)),o3),'kopf':((-5,0,3*S(tau*t)),o3),'beinR':((16*S(tau*t),0,0),(0,0,.06*abs(S(tau*t))+.04*max(0,math.cos(tau*t)))),'beinL':((-16*S(tau*t),0,0),(0,0,.06*abs(S(tau*t))+.04*max(0,-math.cos(tau*t)))),'armR':((-12*S(tau*t),0,0),o3),'armL':((-7,0,2*S(tau*t)),(0,-.05,.09+.03*S(2*tau*t)))}
def HIEB(t): # Schildstoß, dann der Kolben über die Schildkante
    p=e(0,.16,t)-e(.20,.40,t); a=e(.04,.36,t)-e(.40,.54,t); b=e(.40,.54,t)-e(.70,1,t); return {'huefte':((4*p+4*b,0,-10*p+8*a-12*b),(0,-.12*p-.10*b,-.03*(p+b))),'rumpf':((6*p-10*a+14*b,0,-8*p+8*a-12*b),o3),'kopf':((-6*p+6*a-10*b,0,8*p-8*a+12*b),o3),'armR':((-105*a+4*b,0,-10*a+14*b),o3),'handR':((30*a+46*b,0,0),o3),'armL':((-14*p+5*a-17*b,0,9*a+12*b),(.08*(a+b),-.20*p+.08*a,.16*p+.05*a+.20*b)),'beinR':((-8*p+8*b,0,0),(0,0,.07*p+.07*b)),'beinL':((7*p-7*b,0,0),(0,0,.07*p+.05*b))}
CLIPS=dict(Stehen=(72,STEHEN),Laufen=(30,LAUFEN))
