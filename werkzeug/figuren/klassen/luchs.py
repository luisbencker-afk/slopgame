# Eisluchs: gedrungene Raubkatze mit Säbelzähnen, Backenbart, Pinselohren, Stummelschwanz und Eisdornen auf dem Rücken. Läufe, Tatzen und Bewegungen stammen vom Kriegswolf
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read()); _r=s
exec(open(os.path.join(os.path.dirname(_k),'wolf.py')).read().split('# --- BLEN'+'DER ---')[0])
K0=V(0,-.94,1.60); KW=.10
def leibfell(x,y,z):
    d=leib(x,y,z); th=np.arctan2(x,z-1.12); f=np.abs(s(th*7+1.6*s(y*3.2+th*2)+2.2*y)); d=d+.020*(1-f)**2-.012; R=np.random.RandomState(31); Q=[]
    for yy,zz in((-.42,.86),(-.16,.76),(.12,.80),(.40,.86)):
        for q in(-.16,.16): Q.append(straehne(R,V(q,yy,zz),V(q*1.2,.40,-.90),V(np.sign(q),0,-.4),.30,.26,.0))
    return np.minimum(d,zotten(x,y,z,Q))
def kopfform(a,X,Y,W):
    d=ell(a,Y-.04,W+.02,(.36,.34,.31)); d=su(d,ell(a-.115,Y+.33,W+.115,(.155,.17,.115)),.05); d=su(d,cap(a,Y,W,(0,-.26,.10),(0,-.44,-.02),.085,.070),.04); return su(d,cap(a,Y,W,(.05,-.28,.125),(.30,-.12,.235),.060,.050),.03)
def kopf(x,y,z): # runder Katzenschädel, kurze Schnauze mit Zornfalten, breite Pinselohren, eines zerfetzt
    X,Y,W=kl(x,y,z); a=np.abs(X); d=kopfform(a,X,Y,W)-.020*np.abs(s((Y*.8-W*.6+a*.5)*36))*step(-.20,-.32,Y)*step(.02,-.06,W)
    d=ss(d,np.maximum(ell(a-.170,Y+.285,W-.055,(.105,.12,.070)),W-.075-.60*(a-.17)),.010); d=np.maximum(d,-np.maximum(np.maximum(a-.014,Y+.30),W+.09)); d=su(d,np.maximum(box(X,Y+.47,W+.030,(.075,.045,.045),.02),(a*.8-W-.09)),.01)
    o=cap(a,Y,W,(.23,.17,.16),(.420,.24,.60),.175,.030); o=np.maximum(o,np.abs(Y-.13-.22*(W-.2))-.070); o=np.maximum(o,-np.maximum(cap(a,Y,W,(.250,.10,.24),(.385,.19,.50),.105,.020),Y-.13-.22*(W-.2)+.010)); o=np.maximum(o,-np.maximum(np.hypot(X+.44,W-.36)-.075,X)); return np.minimum(d,o)
def ruff(x,y,z): # Backenbart und Ohrpinsel
    R=np.random.RandomState(32); Q=[]
    for q in(-1,1):
        for i in range(5): Q.append(straehne(R,kp(V(q*(.27+.02*(i%2)),-.02+.05*(i%2),.12-.105*i)),kr(V(q*(1-.16*i),-.10,-.35-.28*i)),kr(V(q*.4,-1,.1)),.56+.05*i,.27,.05))
        Q.append(straehne(R,kp(V(q*.41,.19,.55)),kr(V(q*.30,.25,1)),kr(V(q,-.6,.1)),.42,.13,.0))
    return zotten(x,y,z,Q)
def augen(x,y,z): X,Y,W=kl(x,y,z); a=np.abs(X); return np.maximum(ell(a-.168,Y+.262,W-.045,(.060,.046,.034)),W-.058-.60*(a-.17))
def maske(x,y,z): # Eisenplatte über Stirn und Nase, mit Dornen
    X,Y,W=kl(x,y,z); a=np.abs(X); g=kopfform(a,X,Y,W); b=np.interp(Y,[-.50,-.38,-.26,-.05,.16],[.07,.095,.26,.37,.16]); r_=np.maximum(np.maximum(a-b,np.maximum(-Y-.47,Y-.16)),.02+.45*a-W-.20*step(-.24,-.36,Y)); d=np.maximum(np.maximum(g-.034,-g-.03),r_); d=su(d,np.maximum(np.maximum(g-.058,-g-.03),np.abs(r_+.026)-.026),.006)
    d=np.maximum(d,-(ell(a-.170,Y+.285,W-.045,(.110,.14,.050)))); 
    for p,q,k in(((0,-.30,.15),(0,-.42,.40),.060),((0,-.10,.27),(0,-.18,.62),.070),((.17,-.04,.27),(.24,-.10,.52),.055)): d=su(d,cap(a,Y,W,p,q,k,.008),.012)
    return d
def maul(x,y,z): X,Y,W=kl(x,y,z); a=np.abs(X); d=np.maximum(ell(a,Y+.26,W+.235,(.150,.20,.085)),-9); return d
def zaehneO(x,y,z):
    X,Y,W=kl(x,y,z); a=np.abs(X); P=bez([(.125,-.42,-.15),(.150,-.52,-.38),(.150,-.46,-.66)],8); d=np.full(x.shape,9.,np.float32)
    for i,(p,q) in enumerate(zip(P,P[1:])): d=np.minimum(d,cap(a,Y,W,p,q,.070*(1-i/7.6)+.008,.070*(1-(i+1)/7.6)+.008))
    for i in range(2): d=np.minimum(d,cap(a,Y,W,(.028+.045*i,-.47,-.17),(.028+.045*i,-.48,-.25),.026,.008))
    return d
def kiefer(x,y,z): X,Y,W=kl(x,y,z); a=np.abs(X); d=su(ell(a,Y+.25,W+.385,(.140,.195,.075)),cap(a,Y,W,(.13,-.02,-.20),(.11,-.24,-.38),.075,.060),.04); return d
def zaehneU(x,y,z):
    X,Y,W=kl(x,y,z); a=np.abs(X); d=cap(a,Y,W,(.075,-.40,-.37),(.085,-.43,-.22),.038,.009)
    for i in range(2): d=np.minimum(d,cap(a,Y,W,(.105,-.30+.10*i,-.33),(.110,-.30+.10*i,-.23),.030,.010))
    return d
def maehne(x,y,z):
    R=np.random.RandomState(33); Q=[]; b=nor(np.cross(NV,V(1,0,0))); b=b if b[2]>0 else -b
    for j,(w,n,L,r) in enumerate(((.42,9,.44,.25),(.16,10,.52,.30))):
        for i in range(n): th=(i+.5*(j%2))/n*2*np.pi; N=V(1,0,0)*s(th)+b*c(th); A=NA+NV*w+N*r; Q.append(straehne(R,A,N*.60-NV*.85,N,L*(1+.10*c(th)),.30,.10))
    return zotten(x,y,z,Q)
def stummel(x,y,z):
    R=np.random.RandomState(34); Q=[]; d,_=tube(x,y,z,bez([(0,.82,1.18),(.02,1.12,1.34),(.06,1.26,1.20)],16),lambda t:.120-.02*t)
    for i in range(6): w=i*1.05; Q.append(straehne(R,V(.04+.05*c(w),1.18,1.26+.05*s(w)),V(.3*c(w),.9,.3*s(w)-.25),V(c(w),.2,s(w)),.34,.20,.1))
    return np.minimum(d,zotten(x,y,z,Q))
EI=[(V(sg*(.06+.10*(i%2)),-.34+.24*i,1.42-.03*i),V(sg*(.20+.24*(i%2)),-.16+.30*i,(2.12,2.30,2.02,1.92,1.66)[i]+.05*sg),.105-.008*i) for i in range(5) for sg in(-1,1)]+[(V(sg*.34,-.30,1.36),V(sg*.80,-.20,1.86),.10) for sg in(-1,1)]+[(V(sg*.36,-.08,1.24),V(sg*.86,.12,1.52),.085) for sg in(-1,1)]
def eis(x,y,z): return kranz(x,y,z,EI,sp=.75)
def geschirr(x,y,z): # Eisenband um die Brust, gesprengte Kette
    b=leib(x,y,z); d=np.maximum(np.abs(b-.030)-.045,np.abs(y+.02+.10*(z-1.1))-.080); d=su(d,np.maximum(np.abs(b-.05)-.045,np.abs(np.abs(y+.02+.10*(z-1.1))-.066)-.020),.006); return np.minimum(d,kettenzug(x,y,z,glieder(bez([(.42,-.04,1.02),(.56,-.06,.80),(.50,.04,.50)],30),.17),.062,.030))
T={'leibfell':(leibfell,[(-.70,.70),(-.82,1.20),(.40,1.66)],.0105,'pelz'),'halsfell':(halsfell,[(-.36,.36),(-1.14,.08),(.90,1.86)],.012,'pelz'),'maehne':(maehne,[(-1.0,1.0),(-1.10,.60),(.50,2.20)],.010,'pelz'),
'kopf':(kopf,[(-.56,.56),(-1.52,-.40),(1.10,2.48)],.009,'pelz'),'ruff':(ruff,[(-1.10,1.10),(-1.50,-.40),(.50,2.90)],.0095,'stoff'),'augen':(augen,[(-.30,.30),(-1.32,-1.06),(1.50,1.78)],.008,'licht'),'maske':(maske,[(-.40,.40),(-1.60,-.60),(1.36,2.36)],.0085,'dunkel'),'maul':(maul,[(-.20,.20),(-1.46,-.92),(1.18,1.54)],.0085,'rot'),'zaehneO':(zaehneO,[(-.26,.26),(-1.60,-1.20),(.74,1.58)],.008,'knochen'),
'kiefer':(kiefer,[(-.26,.26),(-1.44,-.76),(1.02,1.56)],.0085,'pelz'),'zaehneU':(zaehneU,[(-.18,.18),(-1.50,-1.0),(1.08,1.50)],.008,'knochen'),'eis':(eis,[(-1.02,1.02),(-.62,1.24),(.96,2.52)],.0095,'eis'),'geschirr':(geschirr,[(-.72,.72),(-.36,.24),(.40,1.72)],.0095,'silber'),
'vorn':(vorn,[(-.72,.72),(-.90,.34),(-.01,1.30)],.010,'pelz'),'hinten':(hinten,[(-.74,.74),(.10,1.46),(-.01,1.32)],.010,'pelz'),'krallenV':(krallenV,[(-.56,.56),(-.98,-.48),(-.01,.14)],.008,'eis'),'krallenH':(krallenH,[(-.56,.56),(.26,.84),(-.01,.14)],.008,'eis'),'stummel':(stummel,[(-.36,.42),(.60,1.66),(.90,1.60)],.010,'stoff'),'sockel':(lambda x,y,z:sockel(x/1.1,y/1.1,z),[(-1.3,1.3),(-1.3,1.3),(-.38,.06)],.013,'fels')}
# --- BLENDER ---
import sys as _y,os as _o; exec(open(_o.path.join(_o.path.dirname(_o.path.abspath(_y.argv[0])),'klassen','wolf.py')).read().split('# --- BLEN'+'DER ---')[1]) # Knochen und Bewegungen des Wolfs
AN=dict(leibfell='huefte',halsfell='rumpf',maehne='rumpf',kopf='kopf',ruff='kopf',augen='kopf',maul='kopf',maske='kopf',zaehneO='kopf',kiefer='kiefer',zaehneU='kiefer',eis='huefte',geschirr='huefte',vorn='arm',hinten='bein',krallenV='arm',krallenH='bein',stummel='schwanz')
GEW=dict(leibfell=1.4,halsfell=.1,maehne=1.6,kopf=2.0,ruff=1.5,augen=.12,maul=.12,maske=.9,zaehneO=.8,kiefer=.4,zaehneU=.4,eis=1.0,geschirr=.9,vorn=1.3,hinten=1.3,krallenV=.3,krallenH=.3,stummel=.6)
