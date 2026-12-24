# Alchemist: Atemmaske mit Filtertrommeln, Destillierkessel auf dem Rücken, brennende Flasche in der erhobenen Rechten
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
def bund(*L): # mehrere Teile zu einem verbinden, jedes nur in seinen Grenzen gerechnet: (Funktion, Grenzen) …
    def f(x,y,z):
        d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
        for fn,g in L:
            sl=tuple(slice(*np.searchsorted(a,q)) for a,q in zip(ax,g))
            if d[sl].size: d[sl]=np.minimum(d[sl],fn(x[sl],y[sl],z[sl]))
        return d
    return f,[(min(g[i][0] for _,g in L),max(g[i][1] for _,g in L)) for i in range(3)]
def leder(x,y,z,a=.006): return a*(1-np.abs(noise(x,y,z,13,41))*2.2)-a*1.2*step(.05,0,np.abs(noise(x,y,z,19,42)))+a*.4*noise(x,y,z,55,43)
def spiegel(f): return lambda x,y,z:np.minimum(f(x,y,z,1),f(x,y,z,-1))
# --- Kopf
def haube0(x,y,z): return ell(x,y,z-Z+.02,(.40,.43,.42))
def haube(x,y,z): # Lederhaube, genäht, am Hals in Falten
    zz=z-Z; th=np.arctan2(x,-y); r=np.hypot(x,y*.98); d=haube0(x,y,z); t=step(-.18,-.55,zz); R=.375+.24*t; f=np.abs(s(zz*21+th*1.4+.8*s(th*2+1)+.4*s(zz*11))); f2=np.abs(s(zz*34-th*2.1+s(th*3)))
    hals=np.maximum(np.maximum(r-R-.06*(1-f)**1.2*step(-.12,-.3,zz)-.02*(1-f2)**1.5,zz+.12),-(zz+.56+.03*s(th*7))); d=su(d,hals*.65,.05); a=np.abs(x)
    n=np.abs(a-.235+.05*step(.1,.4,zz)); g=(y>-.3)|(zz>.15); d=np.where(g,d+.016*step(.014,0,n)-.012*step(.05,.02,n),d); st=np.maximum(np.maximum(n-.030,np.abs(((np.arctan2(zz,y)/.105)%1)-.5)*.105*.42-.007),haube0(x,y,z)-.022); d=np.where(zz>-.05,su(d,st,.006),d)
    return d-leder(x,y,z,.007)
def scheitel(x,y,z): # Nietband über den Scheitel, Stirnreif
    zz=z-Z; e=haube0(x,y,z); w=np.arctan2(zz,-y); d=np.maximum(np.maximum(np.abs(x)-.062,np.abs(e-.02)-.028),-zz+.05); d=su(d,np.maximum(np.maximum(np.abs(np.abs(x)-.054)-.012,np.abs(e-.03)-.030),-zz+.05),.006)
    q=((w/.27)%1-.5)*.27*.44; d=np.minimum(d,np.maximum(np.sqrt(x*x+q*q+(e-.05)**2)-.025,-zz+.05)); b=np.abs(zz-.17+.10*step(-.3,.35,y))-.042; d=su(d,np.maximum(np.abs(e-.018)-.026,b),.008); d=su(d,np.maximum(np.abs(e-.030)-.026,np.abs(b+.010)-.010),.005)
    q=ring(np.arctan2(x,-y),18,.42); d=np.minimum(d,np.sqrt(q*q+(b+.042)**2*1.0+(e-.046)**2)-.020); return d+hammer(x,y,z,.004)
AUG,ADIR=V(.178,-.375,Z+.015),V(.30,-.95,.02)
def maske(x,y,z): # kantige Bronzeplatte mit Brillenrohren, Blenden und Atemstutzen
    a=np.abs(x); zz=z-Z; e=ell(x,y+.02,zz+.09,(.415,.47,.40)); fl=.46*a-.89*y-.462; e=np.maximum(e,fl); un=.60*(-zz)-.80*y-.545; e=np.maximum(e,un)
    rand=np.maximum(np.maximum(zz-.135,-(zz+.44)),y+.10+.35*np.maximum(-zz-.05,0)); d=np.maximum(np.abs(e-.0)-.030,rand); d=su(d,np.maximum(np.abs(e-.018)-.026,np.maximum(rand,-rand-.040)),.008)
    # Wangenkerben und Nieten
    for i in range(3): d=ss(d,np.maximum(cap(a,0*y,zz,(.27+i*.018,0,-.10-i*.055),(.40,0,-.06-i*.055),.012),y+.05),.006)
    X,Y,W=lok(a,y,z,AUG,ADIR); r=np.hypot(X,Y); phi=np.arctan2(Y,X)
    d=su(d,dreh(r,W,[(.150,-.10),(.150,.03),(.128,.045),(.128,.075),(.142,.085),(.142,.125),(.125,.135)]),.010); d=ss(d,np.maximum(r-.100,-W+.035),.006); d=ss(d,np.maximum(np.abs(ring(phi,16,.142))-.009,np.maximum(np.abs(W-.105)-.030,-(r-.128))),.004)
    lid=np.maximum(np.maximum(r-.140,np.abs(W-.142)-.017),-(Y*.90-X*.44-.012)); d=su(d,lid,.006); d=su(d,np.maximum(np.maximum(r-.150,np.abs(W-.145)-.026),np.abs(Y*.90-X*.44-.022)-.013),.005)
    nas=np.maximum(np.maximum(a-(.022+.05*step(.0,.16,zz)),np.abs(e-.03)-.045),np.maximum(-zz-.12,zz-.16)); d=su(d,nas,.012)
    X,Y,W=lok(x,y,z,(0,-.43,Z-.235),(0,-.93,-.36)); r=np.hypot(X,Y); phi=np.arctan2(Y,X); m=dreh(r,W,[(.205,-.12),(.205,.03),(.185,.05),(.160,.055),(.160,.125),(.178,.135),(.178,.185),(.150,.200)]); m=ss(m,np.maximum(r-.128,-W+.13),.006)
    for k in range(-2,3): m=np.minimum(m,np.maximum(np.maximum(np.abs(X-k*.052)-.013,r-.14),np.abs(W-.165)-.022))
    m=su(m,np.maximum(np.maximum(np.abs(Y)-.016,r-.14),np.abs(W-.170)-.022),.005); m=np.minimum(m,niete(r,W,phi,10,.183,.040,.020)); m=ss(m,np.maximum(np.abs(ring(phi,14,.178))-.010,np.maximum(np.abs(W-.16)-.03,.165-r)),.004); d=su(d,m,.012)
    return d+hammer(x,y,z,.004)+narben(x,y,z,22,12,[(-.4,.4),(-.5,-.3),(Z-.4,Z+.12)],.16,.006,.010)
def linse(x,y,z): # geschliffene Gläser
    X,Y,W=lok(np.abs(x),y,z,AUG,ADIR); r=np.hypot(X,Y); q=ring(np.arctan2(Y,X),8,1)/1; f=r*np.cos(np.arctan2(Y,X)%(pi/4)-pi/8); return np.maximum(np.maximum(r-.104,-W-.02),W-.095+.55*np.maximum(f-.030,0))
def filter_(x,y,z): # zwei schwere Filtertrommeln
    X,Y,W=lok(np.abs(x),y,z,(.235,-.415,Z-.265),(.70,-.48,-.40)); r=np.hypot(X,Y); phi=np.arctan2(Y,X)
    d=dreh(r,W,[(.085,-.10),(.085,.05),(.120,.06),(.150,.075),(.150,.110),(.134,.115),(.134,.140),(.146,.147),(.134,.155),(.134,.180),(.146,.187),(.134,.195),(.134,.220),(.146,.227),(.134,.235),(.134,.255),(.160,.262),(.160,.315),(.140,.335)])
    d=ss(d,np.maximum(np.maximum(np.abs(ring(phi,9,.092))-.016,np.abs(r-.090)-.032),-W+.29),.005); d=np.minimum(d,np.maximum(np.maximum(r*np.cos((phi%(pi/3))-pi/6)-.036,W-.360),-W)); d=ss(d,np.maximum(np.abs(ring(phi,12,.16))-.012,np.maximum(np.abs(W-.29)-.016,.148-r)),.004); return d+hammer(x,y,z,.003)
SCH=bez([(.36,-.22,Z-.16),(.66,-.36,Z-.10),(.78,.10,Z+.12),(.66,.50,Z+.05),(.36,.62,Z-.20)],70)
def schlauch(x,y,z): # Faltenschläuche von der Maske zum Kessel
    d,t=tube(np.abs(x),y,z,SCH,lambda t:.066); return d-.022*np.abs(s(t*pi*24))**.7+.010
def stutzen(x,y,z): # Schellen an den Schläuchen
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    for i in(2,24,46):
        X,Y,W=lok(a,y,z,SCH[i],SCH[i+1]-SCH[i-1]); r=np.hypot(X,Y); d=np.minimum(d,np.maximum(np.maximum(r-.105,.07-r),np.abs(W)-.030)); d=su(d,np.maximum(np.maximum(r-.114,.07-r),np.abs(np.abs(W)-.024)-.009),.004); d=np.minimum(d,box(X,Y-.115,W,(.030,.030,.022),.008))
    return d
# --- Rumpf
def rumpf0(x,y,z): zz=z-1.44; return su(ell(x,y+.02,zz,(.56,.44,.46)),ell(x,y-.02,zz-.20,(.62,.34,.24)),.08)
def rumpf(x,y,z): # Steppwams
    d=rumpf0(x,y,z); th=np.arctan2(x,-y)*.52; u,v=(th+z)/.115,(th-z)/.115; g=np.minimum(np.abs((u%1)-.5),np.abs((v%1)-.5))*.0813; d=d+.026*step(.040,0,g)-.012; kn=np.hypot(((u%1)-.5),((v%1)-.5))*.0813; d=d-.022*step(.016,.004,kn); return np.maximum(np.maximum(d,z-1.86),1.0-z)-.4*leder(x,y,z,.005)
def rock(x,y,z): # Mantelschöße, tiefe Falten
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.05); t=cl((1.12-z)/.75,0,1.1); w=th*9+.9*s(th*2+.5)+.5*s(z*5+th*3); f=np.abs(s(w*.5)); R=.50+.30*t**.85-(.02+.12*t)*(1-f)**1.6+.015*s(th*23+z*6)*t; lo=.34+.05*s(th*6+1)+.045*np.abs(((th*5.1)%1)-.5)*2
    d=(np.abs(r-R)-.026)*.6; d=np.maximum(np.maximum(d,z-1.12),lo-z); return np.maximum(d,-np.maximum(np.abs(x)-.16-.2*(1.1-z),y))
def schR(x,z): # Vorderfläche der Schürze: y-Lage
    t=cl((1.13-z)/.78,0,1.1); return t,-(np.sqrt(np.maximum((.545+.27*t)**2-x*x*.92,.02))+(.018+.045*t)*s(x*13+1.1*s(z*4)+.6)*1.0+.012*s(x*31+z*5)*t+.05*t**4)
LOCH=((-.20,.62,.042),(.16,.50,.030),(.24,.80,.022),(-.02,.44,.026))
def kante(x,z): # >0 innerhalb der Schürze
    w=np.where(z<1.13,.36+.10*cl((1.13-z)/.78,0,1),.335-.10*step(1.35,1.72,z)); lo=.335+.03*s(x*8+.5)+.022*np.abs(((x/.11)%1)-.5)*2; k=np.minimum(np.minimum(w+.008*s(z*17)-np.abs(x),z-lo),1.745+.03*np.abs(x)/.2-z)
    for px,pz,q in((.47,.50,.075),(-.46,.72,.055),(-.12,.33,.06)): k=np.minimum(k,np.hypot(x-px,(z-pz)*1.2)-q+.010*s((x+z)*70))
    return k
def schuerze(x,y,z):
    k=kante(x,z)
    for px,pz,q in LOCH: k=np.minimum(k,np.hypot(x-px,z-pz)-q+.008*s((x*1.3+z)*90))
    _,yf=schR(x,z); un=(np.abs(y-yf)-.020)*.72; ob=np.abs(rumpf0(x,y,z)-.030)-.022; d=np.where(z<1.13,un,np.where(y<0,ob,9)); m=step(1.20,1.06,z); d=np.where(y<0,ob*(1-m)+un*m,9)
    fal=np.abs(s(x*9+z*13*np.sign(x+.03)+s(z*7)))*step(1.30,1.45,z)*0; d=np.maximum(d,-k); d=d-leder(x,y,z,.007)+narben(x,y*0-.6,z,26,31,[(-.4,.4),(-.6,-.6),(.4,1.7)],.18,.006,.012)*(k>.05)
    return d
def saum(x,y,z): # aufgenähter Rand mit Nieten, Tasche auf dem Latz
    k=kante(x,z); _,yf=schR(x,z); m=step(1.20,1.06,z); e=(ell(x,y+.02,z-1.44,(.56,.44,.46))-.030)*(1-m)+(yf-y)*.75*m; e=np.where(y<0,e,9); k=k+.004*s(z*40+x*37); d=np.maximum(np.abs(e-.016)-.024,np.abs(k-.028)-.026); q=np.minimum(9,np.abs((((z*1.0+(np.abs(x)*(z<.45)))/.085)%1)-.5)*.085); d=np.minimum(d,np.sqrt(q*q+(k-.028)**2+(e-.040)**2)-.0165)
    X,W=x+.02,z-1.45; b=np.maximum(np.abs(X)-.155+.05*cl(-W-.05,0,1),np.maximum(W-.10,-W-.115-.03*(1-np.abs(X)/.15))); d=np.minimum(d,np.maximum(np.abs(e-.012)-.030,np.maximum(b,-b-.024))); return d
def tasche(x,y,z): # Taschenblatt und Werkzeug
    e=np.where(y<0,ell(x,y+.02,z-1.44,(.56,.44,.46))-.030,9); X,W=x+.02,z-1.45; d=np.full(x.shape,9.,np.float32)
    for px,h,w,a in((-.09,.24,.018,.10),(-.01,.20,.026,-.05),(.08,.26,.016,-.16)):
        U,H=rot(X-px,W,a); d=np.minimum(d,np.maximum(np.hypot(U,(e-.030)*1.2)-w,np.maximum(H-h,-H))); d=np.minimum(d,np.maximum(np.hypot(U,H-h)-w*1.9,np.abs(e-.030)-.016)); d=ss(d,np.maximum(np.hypot(U,H-h)-w*.8,np.abs(e-.03)-.03),.003)
    return d
def traeger(x,y,z): # Schultergurte
    a=np.abs(x); e=rumpf0(x,y,z); m=np.abs(a-.27-.10*step(1.65,1.9,z))-.060; d=np.maximum(np.maximum(np.abs(e-.045)-.024,m),1.60-z); d=su(d,np.maximum(np.maximum(np.abs(e-.058)-.020,np.abs(m+.010)-.008),1.60-z),.004); return d-leder(x,y,z,.004)
# --- Gürtel und Phiolen
BR=(.60,.575)
def gurt(x,y,z):
    zz=z-1.125; r=np.sqrt((x/BR[0])**2+(y/BR[1])**2); d=np.maximum(np.abs((r-1)*.58)-.034,np.abs(zz)-.085); d=su(d,np.maximum(np.abs((r-1)*.58-.03)-.014,np.abs(np.abs(zz)-.068)-.012),.005)
    for w,_ in PH: # Schlaufen
        X,Y,W=ort(x,y,z,w); q=np.hypot(X,Y); d=np.minimum(d,np.maximum(np.abs(q-.082)-.014,np.abs(W-.0)-.036)); d=su(d,np.maximum(np.abs(q-.094)-.008,np.abs(np.abs(W)-.030)-.008),.003)
    return d-leder(x,y,z,.004)
PH=[(-1.62,0),(-1.22,1),(-.86,2),(-.50,0),(.50,1),(.86,0),(1.22,2),(1.62,1)] # Winkel, Form
def ort(x,y,z,w): R=1/np.sqrt((s(w)/BR[0])**2+(c(w)/BR[1])**2)+.105; X,Y=x-s(w)*R,y+c(w)*R; k=.09*s(w*7); X,W=rot(X,z-1.125,k); return X,Y,W
FORM=[[(.045,-.235),(.066,-.205),(.066,.075),(.046,.10),(.046,.135),(.058,.14),(.058,.155)],[(.060,-.255),(.108,-.215),(.118,-.150),(.098,-.075),(.056,-.03),(.046,.02),(.046,.115),(.060,.12),(.060,.140)],[(.118,-.245),(.122,-.215),(.055,-.02),(.046,.02),(.046,.115),(.060,.12),(.060,.140)]]
def phiole(x,y,z,arten,k):
    d=np.full(x.shape,9.,np.float32)
    for w,f in PH:
        if f not in arten: continue
        X,Y,W=ort(x,y,z,w); r=np.hypot(X,Y); phi=np.arctan2(Y,X); n=(8,6,5)[f]; ra=r*(1-(.10)*(1-np.cos((phi%(2*pi/n))-pi/n)/np.cos(pi/n)*.93)); d=np.minimum(d,dreh(r*np.cos((phi%(2*pi/n))-pi/n)*1.05,W,FORM[f])-.004)
    return d
phiolA=lambda x,y,z:phiole(x,y,z,(1,),0)
phiolB=lambda x,y,z:phiole(x,y,z,(0,2),0)
def stopfen(x,y,z): # Korken mit Kappe, Fußreif und Drahtbügel
    d=np.full(x.shape,9.,np.float32)
    for w,f in PH:
        X,Y,W=ort(x,y,z,w); r=np.hypot(X,Y); phi=np.arctan2(Y,X); e=dreh(r,W,FORM[f]); q=dreh(r,W,[(.062,.105),(.072,.115),(.072,.150),(.045,.158),(.045,.185),(.034,.20)]); q=ss(q,np.maximum(np.abs(ring(phi,8,.072))-.007,.060-r),.003); zb=(-.185,-.165,-.205)[f]
        q=np.minimum(q,np.maximum(np.abs(e-.006)-.015,np.abs(W-zb)-.020)); q=np.minimum(q,np.maximum(np.maximum(np.abs(e-.006)-.013,np.abs(ring(phi+pi/2+.0,4,1)*np.maximum(r,.04))-.011),np.maximum(W-.02,zb-W))); d=np.minimum(d,q)
    return d
def schloss(x,y,z): # Schnalle: Feuerzeichen im Zahnring
    X,Y,W=x,y+.635,z-1.115; r=np.hypot(X,W); phi=np.arctan2(W,X); g=.150+.018*step(-.25,.25,s(phi*12)); d=np.maximum(np.abs(Y)-.040,r-g); d=ss(d,np.maximum(r-.122,Y+.018),.006); tri=np.maximum(np.maximum(.866*np.abs(X)+.5*W-.052,-W-.052),-9); d=su(d,np.maximum(np.abs(tri+.010)-.013,np.abs(Y+.02)-.032),.004); d=np.minimum(d,np.maximum(np.maximum(np.abs(W-.004)-.009,np.abs(X)-.045),np.abs(Y+.02)-.028)); d=np.minimum(d,np.sqrt(ring(phi,8,.136)**2+(r-.136)**2+(Y+.040)**2)-.014); return d+hammer(x,y,z,.002)
# --- Arme
SR,ER,WR=V(-.68,.02,1.64),V(-1.20,.06,1.58),V(-1.27,-.16,1.93); FA=V(-.20,-.10,1.); FA/=np.linalg.norm(FA); FC=WR+FA*.40
SL,EL,WL=V(.70,.02,1.62),V(1.02,.10,1.30),V(.97,-.36,1.14)
def aermel(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S,E,H in((SR,ER,WR),(SL,EL,WL)):
        q=np.minimum(cap(x,y,z,S,E,.185,.160),cap(x,y,z,E,E*.45+H*.55,.150,.085)); d=np.minimum(d,q)
    f=np.abs(s((z*1.2-y*.8+np.abs(x)*1.5)*17+2*noise(x,y,z,4,51))); g=np.abs(s((z*.6+y+np.abs(x)*.9)*29+1.5*noise(x,y,z,5,52))); return (d-.050*(1-f)**1.3-.016*(1-g)**1.5+.02)*.7
def stulpe0(x,y,z,E,H): X,Y,W=lok(x,y,z,E,H-E,(0,1,.1)); return np.hypot(X,Y),np.arctan2(Y,X),W/np.linalg.norm(H-E)
def stulpen(x,y,z): # weite Lederstulpen
    d=np.full(x.shape,9.,np.float32)
    for E,H in((ER,WR),(EL,WL)):
        r,phi,t=stulpe0(x,y,z,E,H); L=np.linalg.norm(H-E); R=.128+.085*step(.95,.10,t)-.016*(np.abs(s(t*8+phi*1.0+s(phi*2))))**2; q=np.maximum(np.abs(r-R)-.024,np.abs(t-.56)*L-.50*L); nn=np.abs(ring(phi+.4,3,R)); q=q-.012*step(.035,.012,nn)+.02*step(.010,0,nn); d=np.minimum(d,q)
    return d*.85-leder(x,y,z,.005)
def reif(x,y,z): # Metallrand der Stulpen
    d=np.full(x.shape,9.,np.float32)
    for E,H in((ER,WR),(EL,WL)):
        r,phi,t=stulpe0(x,y,z,E,H); L=np.linalg.norm(H-E); w=(t-.08)*L; q=np.maximum(np.abs(r-.222)-.022,np.abs(w)-.036); q=su(q,np.maximum(np.abs(r-.235)-.020,np.abs(np.abs(w)-.030)-.010),.004); q=np.minimum(q,niete(r,w,phi,10,.243,0,.020)); w=(t-.80)*L; q=np.minimum(q,np.maximum(np.abs(r-.142)-.022,np.abs(w)-.028)); d=np.minimum(d,q)
    return d+hammer(x,y,z,.003)
FING=[(-2.85,1.22),(-2.24,1.36),(-.90,1.36),(-.30,1.22)] # vorn bleibt die Plakette frei
def finger(phi,p0,p1,R,n=4): return [(R(p)*s(p)*c(phi),R(p)*s(p)*s(phi),-R(p)*c(p)) for p in np.linspace(p0,p1,n)]
def handR(x,y,z): # Handschuh greift die Flasche von unten
    X,Y,W=lok(x,y,z,FC,FA,(0,1,0)); d=su(ell(X,Y,W+.325,(.150,.150,.085)),cap(X,Y,W,(0,0,-.34),(0,0,-.46),.125,.115),.05)
    for i,(ph,en) in enumerate(FING+[(1.35,1.20)]):
        P=finger(ph,.42,en+.35,lambda p:.345); k=.066-.003*abs(i-1.5)+(.008 if i==4 else 0); f=9
        for j,(a,b) in enumerate(zip(P,P[1:])): g=cap(X,Y,W,a,b,k*(1.10-.07*j),k*(.98-.07*j)); f=np.minimum(f,g) if j else g
        d=su(d,f,.018)
    pa=np.arccos(cl(-W/np.sqrt(X*X+Y*Y+W*W+1e-6),-1,1)); m=(W>-.30)&(X*X+Y*Y>.02)
    for p0 in(.70,1.04,1.36): d=np.where(m,d+.016*step(.030,.004,np.abs(pa-p0))-.007*step(.075,.035,np.abs(pa-p0)),d) # Lederfalten an den Gelenken
    for ph,_ in FING+[(1.35,0)]: n=np.abs((np.arctan2(Y,X)-ph+pi)%(2*pi)-pi)*.33; d=np.where(m,d+.012*step(.010,.002,n)-.004*step(.028,.014,n),d) # Naht
    return d-leder(x,y,z,.006)
def handL(x,y,z): # Faust um den Flaschenhals: kantige Finger mit Gelenken
    X,Y,W=x-GL[0],y-GL[1],z-GL[2]; phi=np.arctan2(Y,X); r=np.hypot(X,Y); g=r*np.cos((phi+.35)%(pi/3)-pi/6); d=np.full(x.shape,9.,np.float32); fug=np.abs((phi+.35)%(pi/3)-0); fug=np.minimum(fug,pi/3-fug)*.15
    for i in range(4):
        k=(.043,.046,.044,.037)[i]; h=W-(.118,.036,-.046,-.120)[i]-.012*s(phi*1+i); q=[np.abs(g-.122)-k*.95,np.abs(h)-k*.86]; f=np.sqrt(np.maximum(q[0]+.022,0)**2+np.maximum(q[1]+.022,0)**2)+np.minimum(np.maximum(q[0],q[1])+.022,0)-.022; f=f-.008*step(.030,.012,np.abs(fug-.022))+.014*step(.008,0,fug); d=su(d,f,.006)
    d=su(d,cap(X,Y,W,(-.12,.02,.10),(-.06,-.15,.165),.050,.040),.012); return su(d,box(X-.01,Y-.13,W,(.115,.075,.150),.05),.035)-leder(x,y,z,.006)
GL=V(.95,-.50,1.10)
def knoechel(x,y,z): # Bronzeplättchen auf den Fingern
    X,Y,W=lok(x,y,z,FC,FA,(0,1,0)); d=np.full(x.shape,9.,np.float32)
    for ph,en in FING:
        for p,g in((.80,.052),(1.18,.044)):
            q=V(*finger(ph,p,p+.1,lambda p:.345,2)[0]); U,O,A=lok(X,Y,W,q*1.17,q,(0,0,1)); b=np.maximum(np.maximum(np.abs(U)-g,np.abs(O)-g*1.15),(np.abs(U)+np.abs(O))-g*1.6); d=np.minimum(d,np.maximum(b,np.abs(A+.9*(U*U)*4)-.020)); d=np.minimum(d,np.sqrt(U*U+O*O+(A-.020)**2)-.016)
    U,O=rot(x-GL[0],y-GL[1],-.45); A=z-GL[2]; f=np.abs(O+.172-.0-U*U*2.2); b=np.maximum(np.maximum(np.abs(U)-.082,np.abs(A)-.150),np.abs(U)*.8+np.abs(A)-.175); q=np.maximum(b,f-.016); q=su(q,np.maximum(np.maximum(b,-b-.020),f-.028),.005); q=su(q,np.maximum(np.maximum(np.abs(np.abs(A+U*U*4)-.045)-.009,b),f-.026),.005); d=np.minimum(d,q)
    for u,a in((-.05,.10),(.05,.10),(-.05,-.10),(.05,-.10)): d=np.minimum(d,np.sqrt((U-u)**2+(A-a)**2+(O+.190-u*u*2.2)**2)-.017)
    return d
# --- Brandflasche
FP=[(.13,-.285),(.235,-.215),(.300,-.06),(.305,.06),(.250,.165),(.150,.235),(.100,.285),(.092,.47),(.130,.48),(.130,.54),(.105,.555)]
def fl(x,y,z): X,Y,W=lok(x,y,z,FC,FA,(0,1,0)); return X,Y,W,np.hypot(X,Y),np.arctan2(Y,X)
def flasche(x,y,z):
    X,Y,W,r,phi=fl(x,y,z); d=dreh(r,W,FP); g=np.abs(s(phi*6+W*5.5))*(np.abs(W+.03)<.25); d=d+.030*(1-g)**2.0*step(.22,.12,np.abs(W+.02))-.004
    return d*.85-.006*noise(x,y,z,9,61)
def korb(x,y,z): # Bronzekorb und Schädelplakette
    X,Y,W,r,phi=fl(x,y,z); e=dreh(r,W,FP); d=np.maximum(np.abs(e-.012)-.022,np.abs(np.abs(W-.09)-.0)-.034); d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.014)-.024,np.abs(ring(phi+.52,4,1)*np.maximum(r,.05))-.030),np.abs(W-.03)-.29)); d=su(d,np.maximum(np.abs(e-.028)-.018,np.abs(np.abs(W-.09)-.028)-.008),.004)
    d=np.minimum(d,np.maximum(np.abs(e-.016)-.026,np.abs(W-.285)-.030)); d=np.minimum(d,np.maximum(dreh(r,W,FP)-.022+.010*step(-.2,.2,s(phi*12)),np.abs(W-.51)-.060)); d=np.minimum(d,np.maximum(np.abs(e-.012)-.020,np.abs(W-.395)-.016)); d=np.minimum(d,niete(r,W,phi,14,.325,.09,.017)); U,O,A=lok(X,Y,W,(-.02,-.318,.045),(-.06,-1,.05)); q=np.hypot(U,O); d=np.minimum(d,np.maximum(q-.128+.010*step(-.2,.2,s(np.arctan2(O,U)*10)),np.abs(A)-.030)); d=ss(d,np.maximum(q-.098,-A+.012),.005); d=np.minimum(d,schaedel(U/.86,-(A-.030)/.86,(O-.016)/.86)*.86); return d+hammer(x,y,z,.002)
def lunte(x,y,z): # Lappen im Hals, hängt über
    X,Y,W,r,phi=fl(x,y,z); d=np.maximum(r-.088-.020*np.abs(s(phi*4+W*20)),np.abs(W-.58)-.075); P=bez([(.02,-.05,.62),(.16,-.12,.70),(.20,-.15,.45),(.16,-.18,.30)],26); q,t=tube(X,Y,W,P,lambda t:.050+.030*t); d=su(d,q+.016*np.abs(s(np.arctan2(Y-P[-1][1],X-P[-1][0])*3+t*14)),.02); return np.maximum(d,.31+.03*s(X*70)-W)*.8
def flamme(x,y,z): # verdrehter Kern mit tiefen Furchen, Zungen lösen sich entlang des Dralls
    X,Y,W,_,_=fl(x,y,z); X,Y,W=X/1.42,Y/1.42,(W-.56)/1.20+.56; u=cl((W-.53)/.74,0,1); X0=X-.075*s(u*6.0)*u**.6; Y0=Y-.03*s(u*5+1)*u; r=np.hypot(X0,Y0); phi=np.arctan2(Y0,X0); g=1-np.abs(s(phi*3-u*7.5+.6*s(u*7)))**.7; g2=1-np.abs(s(phi*5-u*12+1))**.8
    R=.70*u**.55*(1-u)**1.55*(.30+.62*g+.14*g2)+.003; d=np.maximum((r-R)*.50,np.maximum(.535-W,W-1.268)*.8)
    for w,h,l,a in((-2.7,.58,.46,.125),(-1.7,.56,.34,.105),(-.8,.60,.42,.120),(.2,.57,.52,.135),(1.2,.60,.40,.120),(2.4,.58,.50,.125),(-2.2,.74,.30,.085),(-.2,.78,.32,.080)):
        l=l*1.25; tt=np.linspace(0,1,70); w2=w+1.5*tt; ab=(.045+(a+.03)*np.sin(np.minimum(tt*2.6,pi/2))+.05*tt**3-.055*np.sin(tt*pi)**2*(tt>.5))*1.0; B=np.c_[ab*np.cos(w2),ab*np.sin(w2),h+l*tt]; e,T=tube(X,Y,W,B,lambda t:.050*(1-t)**1.05+.002); q=np.clip((T*69).astype(int),0,69); quer=np.abs(-(X-B[q,0])*np.sin(w2[q])+(Y-B[q,1])*np.cos(w2[q])); d=su(d,e+.75*quer-.004,.008)
    return d*1.05
# --- linke Hand: Kolben, kopfüber am Hals gehalten
def kolben(x,y,z):
    X,Y,W=x-GL[0],y-GL[1],z-GL[2]; r=np.hypot(X,Y); phi=np.arctan2(Y,X); n=7; return dreh(r*np.cos((phi%(2*pi/n))-pi/n)*1.06,W,[(.190,-.56),(.215,-.53),(.210,-.48),(.095,-.23),(.075,-.16),(.075,.22),(.10,.23),(.10,.265)])-.006
def kolbenband(x,y,z):
    X,Y,W=x-GL[0],y-GL[1],z-GL[2]; r=np.hypot(X,Y); phi=np.arctan2(Y,X); d=np.maximum(np.abs(r-.200)-.030,np.abs(W+.475)-.026); d=np.minimum(d,niete(r,W,phi,9,.228,-.475,.018)); d=np.minimum(d,dreh(r,W,[(.112,.215),(.118,.225),(.118,.285),(.085,.30),(.060,.33),(.060,.36)])); d=ss(d,np.maximum(np.abs(ring(phi,12,.118))-.008,.106-r),.003); e=dreh(r,W,[(.190,-.56),(.215,-.53),(.210,-.48),(.095,-.23),(.075,-.16),(.075,.22)]); sp=np.minimum(np.abs(((phi/(2*pi)*7+W*3.2)%1)-.5),np.abs(((phi/(2*pi)*7-W*3.2)%1)-.5))*2*pi/7*np.maximum(r,.05); d=np.minimum(d,np.maximum(np.maximum(np.hypot(e-.004,sp)-.014,W+.20),-W-.50)); return np.minimum(d,np.maximum(np.abs(r-.105)-.024,np.abs(W+.215)-.024))
# --- Schultern
def platten(x,y,z,sg):
    a=x*sg-.66; W=z-1.735; a,W=rot(a,W,.38 if sg>0 else -.10); phi=np.arctan2(y,a+.16); return a,y,W,phi
def schulter2(x,y,z,sg): # drei kantige Blechringe, genietet, von Säure angefressen
    a,y,W,phi=platten(x,y,z,sg); d=np.full(x.shape,9.,np.float32); al=2*pi/8; U=a+.03; cut=-(a+.19); G=np.hypot(U,y*.92); ph=np.arctan2(y,U)
    for i in range(3):
        lo=(ph+al/2*(i%2)+al/2)%al-al/2; g=G*np.cos(lo); m=np.abs(lo)/(al/2); H=W+.115*i-.05*m**1.6; D=.030*i
        P=[(.06,.345),(.235,.265),(.335,.10),(.395,-.055)] if i==0 else [(.27+D,.12),(.335+D,.06),(.400+D,-.065)]
        e=linie(g,H,P)-.018; e=e+.006*step(.25,.5,noise(a,y,W,17,90+i)); ku=np.hypot(g-P[-1][0],H-P[-1][1]); q=su(e,ku-.030,.008); f=(al/2-np.abs(lo))*np.maximum(G,.1)
        q=su(q,np.maximum(linie(g,H,P)-.032,f-.014),.006); u_=np.abs(lo)*G; A=P[-1]; B=P[-2]; nx=A[0]+(B[0]-A[0])*.42+.022; nz=A[1]+(B[1]-A[1])*.42+.008
        q=np.minimum(q,np.sqrt((u_-.085)**2+(g-nx)**2+(H-nz)**2)-.022); d=np.minimum(d,np.maximum(q,cut))
    return d*.92+hammer(x,y,z,.006)+narben(x*sg,y,z,34,17,[(.5,1.1),(-.45,.0),(1.4,2.05)],.2,.007,.014)
def schulterkappe(x,y,z,sg): # Bronzekappe mit Bolzen
    a,y,W,phi=platten(x,y,z,sg); U=a+.03; al=2*pi/8; ph=np.arctan2(y,U); G=np.hypot(U,y*.92); g=G*np.cos((ph+al/2)%al-al/2); d=np.maximum(linie(g,W,[(0,.375),(.06,.365),(.165,.315)])-.024,-(a+.19)); d=su(d,np.hypot(g-.165,W-.318)-.030,.006); d=np.minimum(d,np.maximum(G*np.cos((ph%(pi/3))-pi/6)-.062,np.abs(W-.40)-.035)); return np.minimum(d,np.sqrt(ring(ph,8,.115)**2+(G-.115)**2+(W-.368)**2)-.017)+hammer(x,y,z,.003)
schulterkappen=spiegel(schulterkappe)
schultern=spiegel(schulter2)
# --- Kessel auf dem Rücken
KC=(0,.82); KP=[(.34,.84),(.50,.93),(.585,1.10),(.605,1.50),(.575,1.76),(.47,1.95),(.35,2.02),(.33,2.14),(.43,2.24),(.525,2.40),(.525,2.52),(.44,2.68),(.28,2.82),(.185,2.90),(.165,3.02)]
def kk(x,y,z): X,Y=x-KC[0],y-KC[1]; r=np.hypot(X,Y); return X,Y,r,np.arctan2(X,-Y),dreh(r,z,KP)
def kessel(x,y,z): # genietete Bleche mit Dellen
    X,Y,r,phi,e=kk(x,y,z); d=e+.030*noise(x,y,z,5.5,71)-.004; n=np.where(z>2.14,8,6); q=((phi/(2*pi)*n)%1-.5)*2*pi*np.maximum(r,.08)/n; d=d-.016*step(.006,-.006,np.abs(q)-.036)*(z>.95)*(z<2.86); v=((z/.105)%1-.5)*.105; ab=np.abs(np.abs(q)-.019)
    d=np.minimum(d,np.where((z>.98)&(z<2.80)&(np.abs(z-2.08)>.10),np.sqrt(ab**2+v**2+(e-.018)**2)-.0165,9)); return d+hammer(x,y,z,.006)+narben(x,y,z,40,13,[(-.6,.6),(.2,1.4),(1,2.8)],.2,.007,.012)
def reifen(x,y,z): # Bänder, Halsring, Deckelflansch
    X,Y,r,phi,e=kk(x,y,z); d=np.full(x.shape,9.,np.float32)
    for z0,h,R,n in((1.06,.05,.575,20),(1.70,.05,.590,20),(2.08,.075,.335,14),(2.46,.040,.525,22),(2.90,.030,.185,8)):
        b=np.maximum(np.abs(e-.014)-.026,np.abs(z-z0)-h); b=su(b,np.maximum(np.abs(e-.026)-.026,np.abs(np.abs(z-z0)-h+.010)-.011),.005); b=np.minimum(b,niete(r,z,phi,n,R+.048,z0,.021)); d=np.minimum(d,b)
    return d+hammer(x,y,z,.004)
HAL=np.r_[bez([(0,.82,2.94),(-.02,.82,3.20),(.10,.80,3.42),(.46,.78,3.30)],26),bez([(.46,.78,3.30),(.84,.76,3.17),(1.06,.70,2.86),(1.07,.64,2.30),(1.05,.62,1.86)],44)[1:]]
def hals(x,y,z): # Schwanenhals, verjüngt, mit gelöteten Ringen
    d,t=tube(x,y,z,HAL,lambda t:.170-.085*t**.8); k=(t*9)%1; return d-.020*step(.10,.05,np.abs(k-.5))+.010*noise(x,y,z,8,75)+hammer(x,y,z,.005)
def flansch(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i in(20,44,62):
        X,Y,W=lok(x,y,z,HAL[i],HAL[i+1]-HAL[i-1],(0,1,.01)); r=np.hypot(X,Y); R=.170-.085*(i/(len(HAL)-1))**.8; q=np.maximum(r-R-.050,np.abs(W)-.034); q=ss(q,np.maximum(np.abs(W)-.007,R+.03-r),.004); phi=np.arctan2(Y,X); q=np.minimum(q,np.maximum(np.hypot(ring(phi,6,R+.03),r-R-.028)-.017,np.abs(W)-.052)); d=np.minimum(d,q)
    # Manometer rechts neben dem Kopf
    X,Y,W=lok(x,y,z,(-.70,.42,2.33),(-.22,-.97,.08)); r=np.hypot(X,Y); phi=np.arctan2(Y,X); q=dreh(r,W,[(.15,-.06),(.165,-.04),(.165,.04),(.145,.055)]); q=ss(q,np.maximum(r-.128,-W+.015),.005); q=np.minimum(q,np.maximum(np.maximum(np.abs(ring(phi,10,.108))-.006,np.abs(r-.108)-.017),np.abs(W-.015)-.012)); q=np.minimum(q,cap(X,Y,W,(0,0,.025),(-.07,.07,.025),.016,.004)); q=np.minimum(q,np.sqrt(X*X+Y*Y+(W-.025)**2)-.026); q=np.minimum(q,niete(r,W,phi,8,.165,0,.018)); d=np.minimum(d,q)
    return np.minimum(d,tube(x,y,z,bez([(-.70,.45,2.20),(-.72,.52,1.96),(-.60,.62,1.86),(-.40,.70,1.84)],24),lambda t:.040+.012*(int(t*23)%8==0))[0])
def kuehler(x,y,z): # Kühlmantel links hinten, darum die Rohrwendel
    X,Y=x-1.05,y-.62; r=np.hypot(X,Y); phi=np.arctan2(Y,X); d=dreh(r,z,[(.10,.72),(.155,.78),(.155,1.72),(.20,1.74),(.20,1.80),(.12,1.86)]); return np.minimum(d,niete(r,z,phi,9,.200,1.77,.018))+hammer(x,y,z,.004)
def wendel(x,y,z):
    X,Y=x-1.05,y-.62; r=np.hypot(X,Y); phi=np.arctan2(Y,X); p=.125; v=((z/p-phi/(2*pi))%1-.5)*p; d=np.hypot(r-.195,v)-.042; d=np.maximum(d,np.abs(z-1.26)-.44); d=np.minimum(d,tube(x,y,z,bez([(.90,.52,1.0),(.75,.55,.9),(.60,.62,.95),(.45,.7,1.0)],20),lambda t:.045)[0]); return d*.9+hammer(x,y,z,.003)
def gestell(x,y,z): # Eisenrahmen aus Kantholzprofilen, Ofentür hinten
    a=np.abs(x); d=9
    for p,b in(((.40,.40,1.38),(.042,.030,.60)),((.40,.84,.80),(.048,.46,.034)),((0,1.26,.80),(.45,.048,.034)),((0,.44,.80),(.45,.04,.034))): d=np.minimum(d,box(a-p[0] if p[0] else x,y-p[1],z-p[2],b,.010))
    for yy in(.55,.85,1.15): d=np.minimum(d,np.sqrt((a-.448)**2+(y-yy)**2+(z-.80)**2)-.024)
    for xx in(.0,.2,.36): d=np.minimum(d,np.sqrt((a-xx)**2+(y-1.308)**2+(z-.80)**2)-.024)
    X,Y,r,phi,e=kk(x,y,z); U=np.arctan2(X,Y)*.6; H=z-1.35; b=np.maximum(np.maximum(np.abs(U)-.19,np.abs(H)-.17),(np.abs(U)+np.abs(H))-.31); t=np.maximum(np.abs(e-.03)-.024,b); t=su(t,np.maximum(np.abs(e-.045)-.030,np.maximum(b,-b-.034)),.005)
    for k in range(-2,3): t=ss(t,np.maximum(np.maximum(np.abs(U-k*.045)-.012,np.abs(H+.02)-.075),-e+.02),.004)
    t=np.minimum(t,np.maximum(np.maximum(np.abs(np.abs(H)-.10)-.024,np.abs(U+.20)-.085),np.abs(e-.055)-.032)); t=np.minimum(t,np.maximum(np.hypot(U-.17,(e-.10)*.8)-.022,np.abs(H)-.07)); return np.minimum(d,np.where(y>.9,t,9))*.9+hammer(x,y,z,.005)
# --- Füße
def fuss(x,y,z): a=np.abs(x)-.30; a,y=rot(a,y,-.22); return a,y
def stiefel2(x,y,z):
    a,y=fuss(x,y,z); d=su(ell(a,y+.16,z-.10,(.185,.36,.17)),su(cap(a,y,z,(0,-.02,.18),(0,.04,.62),.170,.205),ell(a,y+.10,z-.22,(.165,.24,.16)),.05),.05); f=np.abs(s(z*26+y*9+1.2*s(a*9)+noise(x,y,z,4,81)*2)); d=d-.036*(1-f)**1.4*step(.16,.28,z)*step(-.42,-.2,y); d=np.maximum(np.maximum(d,z-.66),.05-z)
    return d*.8-leder(x,y,z,.006)
def sohle(x,y,z):
    a,y=fuss(x,y,z); u=np.maximum(np.abs(a)-(.20-.05*step(-.3,-.62,y)-.02*step(-.1,.1,y)),0*a-9); e=np.maximum(np.sqrt((a/.205)**2+((y+.17)/.41)**2)*.25-.25,np.abs(z-.05)-.050); e=ss(e,np.maximum(np.abs(((y/.085)%1)-.5)*.085-.012,z-.035),.004); e=ss(e,np.maximum(np.abs(y+.02)-.07,z-.045),.006)
    kap=np.maximum(np.abs(ell(a,y+.16,z-.10,(.195,.375,.185)))-.020,np.maximum(y+.29-.10*np.abs(a)/.18,.05-z)); kap=su(kap,np.maximum(np.maximum(np.abs(ell(a,y+.16,z-.10,(.195,.375,.185))-.016)-.022,np.abs(y+.305-.10*np.abs(a)/.18)-.018),.05-z),.006); kap=su(kap,np.maximum(np.maximum(np.abs(ell(a,y+.16,z-.10,(.195,.375,.185))-.014)-.024,np.abs(a)-.020),np.maximum(y+.30,.06-z)),.008)
    ek=ell(a,y+.16,z-.10,(.195,.375,.185)); w=np.arctan2(z-.08,a); kap=np.minimum(kap,np.maximum(np.sqrt(((w/.45+.5)%1-.5)**2*.45**2*.03+(y+.305-.10*np.abs(a)/.18)**2+(ek-.036)**2)-.017,.07-z))
    return np.minimum(e,kap)+hammer(x,y,z,.007)+narben(a,y,z,30,19,[(-.2,.2),(-.55,-.3),(.05,.3)],.14,.007,.014)+.010*step(.2,.5,noise(x,y,z,12,84))
def schuhriemen(x,y,z):
    a,y=fuss(x,y,z); d=np.full(x.shape,9.,np.float32)
    for z0 in(.33,.50):
        yy=y-.0-.05*(z0-.2); r=np.hypot(a,yy); R=.205+.03*(z0-.33)/.2; zz=z-z0-.10*yy; d=np.minimum(d,np.maximum(np.abs(r-R)-.022,np.abs(zz)-.036)); b=np.maximum(np.maximum(np.abs(a-.03)-.058,np.abs(zz)-.055),np.abs(yy+R+.012)-.026); b=ss(b,np.maximum(np.maximum(np.abs(a-.03)-.034,np.abs(zz)-.030),yy+R+.016),.004); b=np.minimum(b,np.maximum(np.maximum(np.abs(a-.03)-.008,np.abs(zz)-.04),np.abs(yy+R+.02)-.024)); d=np.minimum(d,b)
    return d
T={}
T['haube']=(*bund((haube,[(-.70,.70),(-.70,.70),(Z-.62,Z+.46)])),0.01,'stoff')
T['kopfeisen']=(*bund((scheitel,[(-.50,.50),(-.54,.54),(Z-.02,Z+.52)]),(filter_,[(-.68,.68),(-.80,-.24),(Z-.62,Z-.06)])),0.0085,'silber')
T['maske']=(*bund((maske,[(-.50,.50),(-.80,.02),(Z-.50,Z+.22)])),0.008,'bronze')
T['linse']=(*bund((linse,[(-.36,.36),(-.58,-.26),(Z-.14,Z+.16)])),0.008,'glut')
T['schlauch']=(*bund((schlauch,[(-.86,.86),(-.44,.74),(Z-.36,Z+.16)])),0.0095,'dunkel')
T['wams']=(*bund((rumpf,[(-.72,.72),(-.56,.52),(.96,1.90)]),(rock,[(-.92,.92),(-.92,.92),(.26,1.16)])),0.011,'stoff')
T['schuerze']=(*bund((schuerze,[(-.52,.52),(-1.02,-.10),(.28,1.82)])),0.0095,'leder')
T['riemen']=(*bund((saum,[(-.52,.52),(-1.04,-.10),(.28,1.84)]),(traeger,[(-.50,.50),(-.60,.50),(1.56,1.94)]),(gurt,[(-.84,.84),(-.82,.70),(1.00,1.25)])),0.0085,'holz')
T['phiolA']=(*bund((phiolA,[(-.88,.88),(-.84,.18),(.82,1.32)])),0.008,'glut')
T['phiolB']=(*bund((phiolB,[(-.88,.88),(-.84,.18),(.82,1.32)])),0.008,'glas')
T['stopfen']=(*bund((stopfen,[(-.90,.90),(-.86,.20),(.84,1.40)]),(schloss,[(-.20,.20),(-.74,-.56),(.92,1.31)])),0.008,'bronze')
T['aermel']=(*bund((aermel,[(-1.46,1.26),(-.50,.34),(.96,2.02)])),0.011,'stoff')
T['stulpen']=(*bund((stulpen,[(-1.52,1.30),(-.58,.36),(.90,2.02)]),(handL,[(.70,1.24),(-.78,-.26),(.86,1.36)])),0.0095,'leder')
T['armreif']=(*bund((reif,[(-1.52,1.34),(-.60,.38),(.98,2.02)]),(kolbenband,[(.68,1.24),(-.78,-.22),(.56,1.50)]),(knoechel,[(.70,1.10),(-.82,-.40),(.90,1.36)])),0.0085,'bronze')
T['handR']=(*bund((handR,[(-1.84,-.92),(-.66,.26),(1.80,2.50)])),0.0085,'leder')
T['flasche']=(*bund((flasche,[(-1.74,-1.00),(-.62,.16),(2.00,2.92)]),(flamme,[(-2.02,-1.00),(-.72,.28),(2.74,3.78)])),0.0085,'glut')
T['korb']=(*bund((korb,[(-1.76,-.98),(-.66,.18),(2.00,2.96)]),(knoechel,[(-1.86,-.90),(-.70,.24),(1.80,2.50)])),0.008,'bronze')
T['lunte']=(*bund((lunte,[(-1.72,-1.02),(-.56,.10),(2.54,3.08)])),0.0085,'stoff')
T['kolben']=(*bund((kolben,[(.70,1.22),(-.76,-.24),(.50,1.42)])),0.0085,'glas')
T['eisen']=(*bund((schultern,[(-1.36,1.36),(-.62,.62),(1.12,2.18)]),(gestell,[(-.52,.52),(.28,1.56),(.72,2.02)]),(kuehler,[(.80,1.30),(.36,.88),(.68,1.90)])),0.01,'silber')
T['kessel']=(*bund((kessel,[(-.68,.68),(.14,1.50),(.80,3.06)]),(hals,[(-.22,1.20),(.46,1.04),(1.82,3.56)]),(wendel,[(.40,1.32),(.34,.90),(.78,1.74)])),0.011,'kupfer')
T['reifen']=(*bund((reifen,[(-.68,.68),(.14,1.50),(.98,2.98)]),(flansch,[(-.94,1.24),(.26,1.04),(1.76,3.56)]),(stutzen,[(-.86,.86),(-.50,.74),(Z-.36,Z+.22)]),(schulterkappen,[(-1.0,1.0),(-.3,.3),(1.85,2.24)])),0.0095,'bronze')
T['stiefel']=(*bund((stiefel2,[(-.66,.66),(-.68,.36),(.0,.70)])),0.01,'leder')
T['sohle']=(*bund((sohle,[(-.70,.70),(-.76,.40),(-.01,.40)])),0.009,'bronze')
T['sockel']=(sockel,[(-1.2,1.2),(-1.2,1.2),(-.38,.06)],.013,'fels')
# --- BLENDER ---
AN=dict(haube='kopf',kopfeisen='kopf',maske='kopf',linse='kopf',schlauch='rumpf',wams='rumpf',schuerze='huefte',riemen='huefte',phiolA='huefte',phiolB='huefte',stopfen='huefte',aermel='arm',stulpen='arm',armreif='arm',handR='handR',flasche='handR',korb='handR',lunte='handR',kolben='armL',eisen='rumpf',kessel='rumpf',reifen='rumpf',stiefel='bein',sohle='bein')
GEW=dict(haube=.6,kopfeisen=1.4,maske=1.8,linse=.1,schlauch=.6,wams=.9,schuerze=.8,riemen=.8,phiolA=.3,phiolB=.4,stopfen=1.0,aermel=.4,stulpen=1.0,armreif=1.0,handR=.9,flasche=1.4,korb=1.2,lunte=.2,kolben=.2,eisen=2.0,kessel=2.0,reifen=1.9,stiefel=.4,sohle=.6)
KLEIN=('lunte','linse')
KNOCHEN=dict(armR=((-.68,.02,1.64),'rumpf'),handR=((-1.27,-.16,1.93),'armR'))
def HIEB(t): # ausholen über die Schulter, werfen, durchschwingen
    a=e(0,.36,t)-e(.36,.52,t); w=e(.36,.52,t)-e(.66,1,t)
    return {'huefte':((0,0,-12*a+14*w),(0,.05*a-.09*w,-.03*w)),'rumpf':((-10*a+14*w,0,-14*a+18*w),o3),'kopf':((6*a-8*w,0,12*a-14*w),o3),'armR':((-24*a+58*w,0,0),o3),'handR':((-30*a+42*w,0,0),o3),'armL':((14*a-18*w,0,0),o3),'beinR':((10*a-10*w,0,0),o3),'beinL':((-10*a+10*w,0,0),o3)}
