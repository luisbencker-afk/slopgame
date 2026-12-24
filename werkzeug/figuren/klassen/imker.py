# Imker: breiter Flechthut mit Gitterschleier, aufgebrochener Bienenkorb auf dem Rücken, Rauchfass an der Kette, große Bienen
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
GR=V(-1.24,-.42,1.74); GL=V(1.02,-.52,1.16); SR,ER,WR=V(-.62,.02,1.60),V(-1.20,.10,1.42),GR+V(.0,.17,-.03); SL,EL,WL=V(.62,.02,1.60),V(1.06,.12,1.28),GL+V(.0,.17,.02)
HP=[(.0,.60),(.20,.585),(.34,.50),(.41,.34),(.47,.20),(.66,.12),(.98,-.03)]
def hut0(x,y,z): X,Y,W=x,y+.02,z-Z-.13; Y,W=rot(Y,W,.08); return np.hypot(X,Y),W,np.arctan2(X,-Y)
def hut(x,y,z): # grob geflochten, Rand ausgefranst
    r,W,phi=hut0(x,y,z); W=W+.05*s(phi*2+.6)*step(.4,1,r); d=linie(r,W,HP)-.030; L=np.where(r<.42,W*1.0,r); reihe=np.floor(L/.088); v=(L/.088)%1-.5; N=np.where(r<.5,18,30); u=phi/(2*pi)*N+.5*(reihe%2); b=np.abs(s(u*pi)); d=d-.030*(b**.7)*np.sqrt(np.maximum(1-(2*v)**2,0))+.012
    d=np.minimum(d,np.hypot(r-.985,W+.035)-.040-.018*np.abs(s(phi*17+6*W))); aus=np.full(x.shape,9.,np.float32)
    for p0,r0,q in((.95,1.04,.22),(-.85,1.03,.13),(-.15,1.05,.10),(1.75,.98,.12),(-1.9,1.0,.2),(3.0,1.0,.2),(-.55,.74,.055),(.42,.80,.045),(1.3,.70,.05)): aus=np.minimum(aus,np.hypot((phi-p0)*np.maximum(r,.2),r-r0)-q-.025*s(phi*31+r*40))
    return np.maximum(d,-aus)*.72+.012*step(.1,.4,noise(x,y,z,9,44))
def hutreif(x,y,z): # Eisenreif mit Dornen, Speichen über der Krempe
    r,W,phi=hut0(x,y,z); e=linie(r,W,HP); d=np.maximum(np.abs(e-.030)-.048,np.maximum(np.abs(W-.285)-.060,r-.50)); d=su(d,np.maximum(np.abs(e-.045)-.050,np.abs(np.abs(W-.285)-.048)-.018),.006); sp=np.maximum(np.maximum(np.abs(ring(phi+.39,8,1.)*np.maximum(r,.1))-.040,np.abs(e-.030)-.036),np.maximum(.42-r,r-.90)); d=su(d,sp,.006); d=np.minimum(d,np.sqrt((ring(phi+.39,8,1.)*r)**2+(r-.80)**2+(W-.125)**2)-.045)
    for i in range(8): w=i*pi/4; X,Y=r*s(phi),-r*c(phi); C,S_=np.sin(w),-np.cos(w); d=su(d,dorn(X,Y,W,(C*.44,S_*.44,.28),(C*.68,S_*.68,.52),.058),.015)
    return d+hammer(x,y,z,.006)
def band(x,y,z): # zerrissene Schärpe
    th=np.arctan2(x,-y); q=np.sqrt((x/.60)**2+(y/.55)**2); f=np.abs(s(z*30+th*1.5+s(th*2))); e=np.maximum(np.abs((q-1)*.57)-.050+.020*(1-f),np.abs(z-1.08)-.105); X=x-.26
    b=np.maximum(np.maximum(np.abs(X-.04*s(z*7))-.13-.05*(1.0-z),np.abs(np.hypot(x,y*1.05)-.67-.27*(1.08-z)-.02*s(x*30))-.030),np.maximum(z-1.05,.36+.24*np.abs(((x/.12)%1)-.5)*2-z)); return np.minimum(e,np.where(y<0,b,9))*.8
def schleier(x,y,z): # Gitter vor dem Gesicht
    zz=z-Z; th=np.arctan2(x,-y); r=np.hypot(x,y+.02); R=.475+.10*step(-.25,-.62,zz)+.012*s(th*5); u=np.abs(((th/(2*pi)*16)%1)-.5)*2*pi/16*R; v=np.abs((((zz+.015*s(th*4))/.170)%1)-.5)*.170; g=np.minimum(np.hypot(u,r-R),np.hypot(v,r-R))-.024; g=np.minimum(g,np.maximum(np.abs(r-R)-.034,np.abs(zz+.50)-.045)); g=np.minimum(g,np.maximum(np.abs(r-R)-.034,np.abs(zz-.18)-.04)); return np.maximum(np.maximum(g,zz-.24),-zz-.56)
def kopfd(x,y,z): # dunkle Fratze hinter dem Gitter
    a=np.abs(x); zz=z-Z+.13; d=su(ell(x,y+.02,zz,(.31,.34,.36)),cap(a,y,zz,(.03,-.33,.03),(.22,-.26,.10),.055),.03); d=ss(d,ell(a-.125,y+.35,zz+.03,(.07,.08,.04)),.02); return su(d,cap(x,y,zz,(0,-.32,.02),(0,-.42,-.10),.03,.05),.02)
def augen(x,y,z): a=np.abs(x); zz=z-Z+.13; return np.maximum(ell(a-.150,y+.375,zz+.022-(a-.128)*.45,(.110,.055,.062)),zz-.030-(a-.15)*.45) # glimmende Augen
def cape(x,y,z): # zerfetzter Umhang: zwei Lagen Lumpen, vorn offen
    th=np.arctan2(x,-y); d=np.full(x.shape,9.,np.float32)
    for i,(z1,R0,R1,l,n) in enumerate(((1.66,.60,.98,1.18,2.6),(1.74,.50,.92,.62,3.4))):
        t=cl((z1-z)/l,0,1.1); r=np.hypot(x*.90,y*1.04); w=th*6.5+i*1.3+.9*s(th*2+i)+.5*s(z*5); f=np.abs(s(w)); R=R0+(R1-R0)*t**.8-(.03+.09*t)*(1-f)**1.4; za=np.abs(((th*n/2.0+.31*i+.05*s(z*17))%1)-.5)*2; riss=za**3.0*l*.62; lo=z1-l+riss+.07*np.abs(((th*7.3)%1)-.5)*2+.10*s(th*3.3+i*2); q=np.maximum(np.maximum((np.abs(r-R)-.034)*.62,z-z1),(lo-z)*.45); q=np.maximum(q,-brand(th*.8,z,((1.25,1.12,.07),(-1.3,1.25,.08),(1.75,.85,.12),(-1.9,.9,.12),(2.5,1.1,.13)))*.6); offen=np.maximum(np.abs(th)-(.72-.12*i)-.06*s(z*14+x*9),y); d=np.minimum(d,np.maximum(q,-offen*.5))
    kr=np.hypot(np.hypot(x*.92,y*1.05)-.52,z-1.67)-.085-.022*np.abs(s(th*7+z*14+s(th*3))); return np.minimum(d,kr)*.8
def panzer(x,y,z): # Schulterplatten, Armschienen
    return schulterp(x,y,z,.70,1.70,.26,1.02)
armschienen=lambda x,y,z:schienen(x,y,z,[(ER,WR),(EL,WL)],.158)
def brustplatte(x,y,z): # verbeulter Harnisch mit Mittelgrat, darunter zwei Bauchreifen
    a=np.abs(x); e=ell(x,y+.04,z-1.42,(.52,.47,.47)); e=np.maximum(e,.50*a-.87*(y+.04)-.415); zz=z-1.42; k=np.minimum(np.minimum(.42-a,.27-zz-.0),zz+.17-.20*a); q=np.maximum(np.abs(e-.02)-.035,-k); q=su(q,np.maximum(np.maximum(np.abs(e-.035)-.040,np.abs(k-.024)-.022),-k),.006); q=su(q,np.maximum(np.maximum(np.abs(e-.03)-.045,a-.022),-k),.012)
    zz=z-1.215+.14*a; q=np.minimum(q,np.maximum(np.maximum(np.abs(e-.030+.25*zz)-.030,np.abs(zz)-.055),a-.44)); q=ss(q,cap(x,y,z,(.10,-.6,1.60),(.34,-.45,1.36),.022),.008); q=ss(q,cap(x,y,z,(.02,-.6,1.56),(.27,-.5,1.32),.018),.008); return np.where(y<0,q,9)*.9+hammer(x,y,z,.007)+narben(x,y,z,22,37,[(-.45,.45),(-.6,-.35),(1.15,1.7)],.24,.010,.018)
def reifen(x,y,z): # Eisenreifen am Korb
    X,Y,r,phi=kp(x,y,z); e=dreh(r,z,KP); d=9
    for z0 in(1.12,1.98): b=np.maximum(np.abs(e-.055)-.045,np.abs(z-z0)-.055); d=np.minimum(d,np.minimum(b,np.sqrt(ring(phi,10,.78)**2+(e-.10)**2+(z-z0)**2)-.040))
    return np.maximum(d,-bruch(x,y,z))+hammer(x,y,z,.006)
def schaedelchen(x,y,z): return np.minimum(totenkopf(x,y,z,(-.33,-.69,.98),1.45,-.35),totenkopf(x,y,z,(.55,-.60,1.00),1.1,.6))
def kittel(x,y,z): # Kittel mit tiefen Falten
    th=np.arctan2(x,-y); d=ell(x,y+.02,z-1.42,(.58,.48,.50)); f=np.abs(s(x*6+z*8*np.sign(x)+s(z*6))); d=np.maximum(d+.025*(1-f)**2,1.0-z); r=np.hypot(x,y*1.05); t=cl((1.10-z)/.80,0,1.05); w=th*5+.8*s(th*2+.9)+.4*s(z*4+1); f=np.abs(s(w)); R=.55+.30*t-(.03+.13*t)*(1-f)**1.5; za=np.abs(((th*2.3+.2)%1)-.5)*2; lo=.20+.36*za**2.4+.08*s(th*4+1)+.05*np.abs(((th*6.3)%1)-.5)*2; q=np.maximum(np.maximum((np.abs(r-R)-.034)*.6,z-1.10),(lo-z)*.6); q=np.maximum(q,-brand(th*.8,z,((-.55,.62,.085),(.70,.70,.06),(-1.2,.75,.07)))*.6); return su(d,q,.03)-leder(x,y,z,.009)+narben(x,y,z,24,23,[(-.9,.9),(-.9,-.4),(.3,1.1)],.26,.010,.020)
def aermel(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S_,E,H in((SR,ER,WR),(SL,EL,WL)): d=np.minimum(d,np.minimum(cap(x,y,z,S_,E,.20,.18),cap(x,y,z,E,E*.4+H*.6,.18,.11)))
    f=np.abs(s((z*1.2-y*.8+np.abs(x)*1.4)*14+1.5*noise(x,y,z,3,51))); return (d-.045*(1-f)**1.3)*.75
def handschuh(x,y,z): # lange Handschuhe mit breiter Stulpe
    d=np.minimum(faustk(x,y,z,GR,(0,0,1),1.2),faustk(x,y,z,GL,(.15,-.25,1),1.2))
    for E,H in((ER,WR),(EL,WL)):
        X,Y,W=lok(x,y,z,E,H-E,(0,1,.1)); L=np.linalg.norm(H-E); r=np.hypot(X,Y); t=W/L; R=.115+.115*step(.95,.12,t); q=np.maximum(np.abs(r-R+.012*np.abs(s(t*7+np.arctan2(Y,X))))-.030,np.abs(t-.55)*L-.48*L); q=np.minimum(q,np.maximum(np.abs(r-R-.004)-.044,np.abs(t-.12)*L-.035)); d=np.minimum(d,q)
    return d*.88-leder(x,y,z,.005)
def stiefel(x,y,z):
    a=np.abs(x)-.30; a,y=rot(a,y,-.22); f=np.abs(s(z*20+y*7+s(a*9))); d=su(ell(a,y+.18,z-.10,(.195,.39,.18)),cap(a,y,z,(0,-.02,.18),(0,.03,.55),.18,.21),.06)+.03*(1-f)**1.5*step(.14,.26,z); e=np.maximum(np.sqrt((a/.215)**2+((y+.18)/.43)**2)*.28-.28,np.abs(z-.05)-.05); return np.minimum(np.maximum(d,.05-z),e)*.85
KC=(0,.86); KP=[(.0,.78),(.52,.78),(.66,.92),(.735,1.25),(.745,1.70),(.71,2.15),(.62,2.55),(.46,2.88),(.24,3.08),(.0,3.14)]
def kp(x,y,z): X,Y=x-KC[0],y-KC[1]; return X,Y,np.hypot(X,Y),np.arctan2(X,-Y)
BC=V(.60,.42,2.66) # Bruchstelle
def bruch(x,y,z): q=np.sqrt(((x-BC[0])/.95)**2+((y-BC[1])/1.0)**2+((z-BC[2])/1.05)**2); w=np.arctan2(z-BC[2],x-BC[0]); return q-.40-.045*s(w*5+1)-.03*s(w*11)
def korb(x,y,z): # Strohwülste, schräg umwickelt; oben links aufgebrochen
    X,Y,r,phi=kp(x,y,z); e=dreh(r,z,KP); p=.155; zz=z+phi/(2*pi)*p; v=((zz/p)%1-.5); k=np.floor(zz/p); prof=np.sqrt(np.maximum(1-(2*v)**2,0)); u=phi*6.5+v*1.3+k*1.1; seil=np.abs(s(u)); d=e-.062*prof**.8+.036+.022*(1-seil)**1.5+.010*np.abs(s(phi*31+v*9)); d=np.maximum(d,-(e+.10)); d=np.maximum(d,-bruch(x,y,z)); tor=np.hypot(X,(z-1.15)*1.0)-.17; return np.maximum(d,-np.where(Y>0,tor,9))*.72
def hexa(u,v,p): # Abstand zur Wabenwand
    a=np.stack([(u/p)%1-.5,(v/(p*1.732))%1-.5]); b=np.stack([(u/p+.5)%1-.5,(v/(p*1.732)+.5)%1-.5]); f=lambda q:np.maximum(np.abs(q[0]),.5*np.abs(q[0])+.866*np.abs(q[1]*1.732)); return (.5-np.minimum(f(a),f(b)))*p
SCH=((.78,.34,2.74,.40,.46,.10),(.55,.60,2.90,.42,.44,-.12),(.92,.64,2.60,.30,.40,.2))
def tafel(x,y,z,i): px,py,pz,a,b,w=SCH[i]; X,Y=rot(x-px,y-py,-.35); X,W=rot(X,z-pz,w); th=np.arctan2(W/b,X/a); q=(np.hypot(X/a,W/b)-1-.07*s(th*4+i)-.05*s(th*9+2*i))*min(a,b)*.85; return X,Y,W,q
def waben(x,y,z): # Wabentafeln in der Bruchstelle
    d=np.full(x.shape,9.,np.float32)
    for i in range(3): X,Y,W,q=tafel(x,y,z,i); h=hexa(X,W,.150); w=np.maximum(np.maximum(q,np.abs(Y)-.060),h-.024); d=np.minimum(d,np.minimum(w,np.maximum(q,np.abs(Y)-.018))); d=np.minimum(d,np.maximum(np.abs(q+.015)-.022,np.abs(Y)-.062))
    return d*.8
def honig(x,y,z): # Honig in den Zellen, zähe Nasen am Korb und an den Waben
    d=np.full(x.shape,9.,np.float32)
    for i in range(3): X,Y,W,q=tafel(x,y,z,i); d=np.minimum(d,np.maximum(np.maximum(q+.03,np.abs(Y)-.045+.03*s(X*17+i)*s(W*13)),-1))
    for px,pz,l,w in((.42,2.46,.62,.070),(.60,2.36,.88,.085),(.76,2.30,.50,.065)):
        P=[]; 
        for t in np.linspace(0,1,36): zz=pz-l*t; R=np.interp(zz,[k[1] for k in KP],[k[0] for k in KP])+.045; ph=np.arcsin(min(.98,px/.74))*1.0; P.append((np.sin(ph)*R,KC[1]-np.cos(ph)*R,zz))
        q,t=tube(x,y,z,P,lambda t:w*(.62+.25*np.cos(t*5))+.05*max(0,t-.8)*3*(w/.08)); d=su(d,q,.03)
    
    for a,b,r0,r1 in(((.84,.27,2.44),(.86,.25,1.98),.060,.030),((.86,.25,1.98),(.86,.25,1.93),.055,.062),((.66,.24,2.42),(.66,.21,2.16),.050,.026),((1.02,.34,2.50),(1.04,.31,2.20),.050,.026),((1.04,.31,2.18),(1.04,.31,2.14),.046,.050)): d=su(d,cap(x,y,z,a,b,r0,r1),.02)
    return d
def fass0(x,y,z): return x-GR[0],y-GR[1]+.02,z-.80
def fass(x,y,z): # Rauchfass mit Zackenkrone
    X,Y,W=fass0(x,y,z); r=np.hypot(X,Y); phi=np.arctan2(Y,X); rr=r*np.cos((phi+pi/8)%(pi/4)-pi/8); d=dreh(rr,W,[(.10,-.34),(.13,-.30),(.09,-.25),(.24,-.17),(.29,-.02),(.29,.05),(.25,.09),(.25,.13),(.20,.24),(.10,.36),(.05,.44)]); d=su(d,np.maximum(np.abs(rr-.295)-.028,np.abs(W-.045)-.038),.008); f=np.abs(ring(phi+pi/8,8,.24)); d=ss(d,np.maximum(np.maximum(f-.040,np.abs(W+.075)-.065),.14-r),.008); d=ss(d,np.maximum(np.maximum(f-.026,np.abs(W-.19)-.045),.10-r),.008); d=np.maximum(d,-np.maximum(rr-.17,np.abs(W+.02)-.13)); d=np.minimum(d,np.maximum(np.abs(np.hypot(X,W-.49)-.065)-.024,np.abs(Y)-.030))
    for i in range(3): w=i*2*pi/3+.5; q=cap(X,Y,W,(.10*c(w),.10*s(w),-.30),(.20*c(w),.20*s(w),-.44),.045,.022); d=np.minimum(d,q)
    return d+hammer(x,y,z,.005)
def feuer(x,y,z): # Glut im Rauchfass
    X,Y,W=fass0(x,y,z); return np.maximum(np.hypot(X,Y)-.20-.02*s(np.arctan2(Y,X)*6),np.abs(W+.02)-.14)
def kette2(x,y,z): # wenige große Glieder
    d=np.full(x.shape,9.,np.float32); X,Y=x-GR[0],y-GR[1]+.02
    for i in range(6):
        W=z-1.345-i*.125; a,b=(X,Y) if i%2 else (Y,X); d=np.minimum(d,np.hypot(np.hypot(a,np.maximum(np.abs(W)-.035,0))-.052,b)-.025)
    d=np.minimum(d,np.minimum(cap(X,Y,z,(0,0,1.45),(0,0,2.06),.045),np.hypot(np.hypot(X,z-2.10)-.075,Y)-.032)); return d
BI=((V(1.14,-.56,1.70),V(-.50,-.82,.22),1.25),(V(-1.08,.10,3.00),V(-.35,-.90,.20),1.45)) # Ort, Blickrichtung, Größe
def hornisse(x,y,z,i): p,ax,k=BI[i]; X,Y,W=lok(x,y,z,p,ax); return X/k,Y/k,W/k,k # W vorn, Y oben
def hleib(X,Y,W): q=cl(-W-.05,0,1); Y2=Y+.10*q+.95*q*q; X2=X*1.0; r=np.hypot(X2,Y2)*np.cos(np.arctan2(Y2,X2)%(pi/4)-pi/8); return poly(r,W,[(-.3,-.56),(.03,-.56),(.095,-.44),(.150,-.30),(.140,-.18),(.05,-.08),(-.3,-.08)])*.8
def hornissen(x,y,z,art): # 0 Leib, Stachel, Flügel; 1 Glutstreifen und Augen
    d=np.full(x.shape,9.,np.float32)
    for i in range(2):
        X,Y,W,k=hornisse(x,y,z,i); a=np.abs(X); leib=hleib(X,Y,W); v=np.abs(((W+.03)/.130)%1-.5)
        if art: q=np.minimum(np.maximum(np.maximum(leib+.004,v*.130-.032),W+.10),ell(a-.082,Y-.050,W-.285+.25*(a-.08),(.034,.052,.055)))
        else:
            q=leib+.028*step(.34,.22,v); q=np.minimum(q,tube(X,Y,W,bez([(0,-.27,-.50),(0,-.36,-.62),(0,-.52,-.66),(0,-.70,-.58)],24),lambda t:.052*(1-t)+.004)[0]) # Stachel
            th_=ell(X,Y-.02,W-.05,(.135,.130,.150)); th_=np.maximum(th_,.6*a+.8*Y-.115); q=np.minimum(q,th_); q=np.minimum(q,np.maximum(ell(X,Y-.01,W-.26,(.120,.110,.085)),.75*a+.66*(W-.26)-.085)); q=np.minimum(q,tube(a,Y,W,bez([(.05,-.06,.31),(.13,-.12,.38),(.02,-.17,.44)],14),lambda t:.032*(1-t)+.006)[0]); q=np.minimum(q,tube(a,Y,W,bez([(.04,.09,.30),(.09,.24,.36),(.17,.20,.52)],14),lambda t:.022*(1-t*.5))[0])
            for w0 in(-.06,.05,.15): K_=(.25,.06,w0*2.0); q=np.minimum(q,np.minimum(cap(a,Y,W,(.09,-.05,w0),K_,.030,.026),cap(a,Y,W,K_,(.31,-.24,w0*2.9),.028,.006)))
            for w,l,b in((1.02,.66,.13),(1.70,.46,.095)):
                U,H=a-.05,W-.02; A,B=U*np.sin(w)-H*np.cos(w),U*np.cos(w)+H*np.sin(w); t=cl(A/l,0,1); br=b*(1.75*t**.55*(1-t)**.75+.004)-.022*np.abs(s(A*30))*t; fl=Y-.10-1.15*A+.65*A*A; ad=np.minimum(np.minimum(np.abs(B),np.abs(B-.45*b*t)),np.abs(br-np.abs(B))); q=np.minimum(q,np.maximum(np.maximum(np.abs(B)-br,np.abs(fl)*.72-.013-.012*step(.030,.010,ad)),np.maximum(-A,A-l))*.75)
        d=np.minimum(d,q*k)
    return d*.9
leiber=lambda x,y,z:hornissen(x,y,z,0)
streifen=lambda x,y,z:hornissen(x,y,z,1)
def schloss(x,y,z): # Wabenschnalle
    X,Y,W=x+.04,y+.61,z-1.10; h=np.maximum(np.abs(W),.5*np.abs(W)+.866*np.abs(X)); d=np.maximum(np.abs(Y)-.045,h-.165); d=ss(d,np.maximum(np.maximum(hexa(X,W,.125)*-1+.018,h-.135),Y+.012),.005); return d
E_,G_=bund((panzer,[(-1.62,1.56),(-.70,.60),(.92,2.46)]),(brustplatte,[(-.50,.50),(-.66,-.10),(1.06,1.74)]),(reifen,[(-.92,.92),(-.04,1.78),(1.00,2.12)]))
T={'hut':(hut,[(-1.10,1.10),(-1.10,1.06),(Z-.16,Z+.86)],.0100,'stroh'),'hutreif':(hutreif,[(-.92,.92),(-.92,.90),(Z+.0,Z+.78)],.0095,'silber'),'band':(band,[(-.76,.76),(-.94,.66),(.30,1.24)],.0100,'gruen'),'schleier':(schleier,[(-.64,.64),(-.66,.62),(Z-.60,Z+.27)],.0085,'silber'),'kopf':(kopfd,[(-.36,.36),(-.50,.36),(Z-.56,Z+.26)],.0100,'holz'),'augen':(augen,[(-.30,.30),(-.48,-.26),(Z-.26,Z-.02)],.0080,'glut'),'honig':(honig,[(.10,1.26),(-.10,.94),(1.36,3.34)],.0100,'glut'),
'cape':(cape,[(-1.18,1.18),(-1.0,1.04),(.36,1.80)],.0105,'stoff'),'kittel':(kittel,[(-.96,.96),(-.92,.92),(.10,1.92)],.0110,'leder'),'panzer':(E_,G_,.0100,'silber'),'schaedel':(schaedelchen,[(-.60,.76),(-.98,-.38),(.70,1.22)],.0080,'knochen'),'aermel':(aermel,[(-1.44,1.30),(-.44,.32),(1.04,1.84)],.0110,'leder'),'handschuh':(handschuh,[(-1.52,1.36),(-.86,.42),(.84,2.06)],.0090,'stoff'),'stiefel':(stiefel,[(-.74,.74),(-.80,.34),(-.01,.70)],.0100,'stoff'),
'korb':(korb,[(-.86,.86),(.02,1.72),(.74,3.24)],.0110,'stroh'),'waben':(waben,[(.04,1.34),(.0,1.0),(2.06,3.42)],.0095,'bronze'),'fass':(fass,[(-1.58,-.90),(-.78,-.10),(.32,1.40)],.0085,'bronze'),'feuer':(feuer,[(-1.50,-.98),(-.70,-.18),(.60,.96)],.0100,'glut'),'kette':(*bund((kette2,[(-1.38,-1.10),(-.58,-.30),(1.24,2.24)]),(armschienen,[(-1.62,1.62),(-.74,.50),(.92,2.10)])),.0090,'silber'),
'leiber':(leiber,[(-2.30,2.20),(-1.50,1.30),(.60,3.95)],.0105,'dunkel'),'streifen':(streifen,[(-1.50,1.70),(-1.20,1.2),(1.00,3.50)],.0105,'glut'),'sockel':(sockel,[(-1.2,1.2),(-1.2,1.2),(-.38,.06)],.013,'fels')}
# --- BLENDER ---
AN=dict(hut='kopf',band='rumpf',schleier='kopf',kopf='kopf',augen='kopf',honig='rumpf',feuer='fass',cape='rumpf',kittel='huefte',aermel='arm',handschuh='arm',stiefel='bein',schaedel='huefte',panzer='rumpf',hutreif='kopf',korb='rumpf',waben='rumpf',fass='fass',kette='arm',leiber='hand',streifen='hand')
GEW=dict(hut=2.2,band=.8,schleier=1.8,kopf=.3,augen=.1,honig=.7,feuer=.2,cape=1.4,kittel=1.0,aermel=.4,handschuh=1.2,stiefel=.5,schaedel=.6,panzer=2.6,hutreif=1.4,korb=2.0,waben=1.4,fass=1.0,kette=.7,leiber=1.4,streifen=.6)
KLEIN=('kopf',)
# handR trägt hier die fliegende Biene (x<0), die andere sitzt auf dem linken Arm
KNOCHEN=dict(handR=((-1.08,.10,3.00),'rumpf'),armR=((-.62,.02,1.60),'rumpf'),fass=((-1.24,-.44,1.74),'armR'))
def HIEB(t): # Rauchfass zurückschwingen und nach vorn schleudern
    a=e(0,.36,t)-e(.36,.54,t); w=e(.36,.54,t)-e(.68,1,t)
    return {'huefte':((0,0,10*a-12*w),(0,0,-.02*w)),'rumpf':((-6*a+9*w,0,10*a-14*w),o3),'kopf':((4*a-5*w,0,-8*a+10*w),o3),'armR':((28*a-34*w,0,0),o3),'fass':((30*a-48*w,0,0),o3),'armL':((-8*a+10*w,0,0),o3),'handR':((14*w,0,0),(0,-.45*w,-.12*w))}
