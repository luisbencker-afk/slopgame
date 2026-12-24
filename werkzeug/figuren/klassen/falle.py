# Fallensteller: Jäger mit Bärenschädel und Geweih, riesiges Fangeisen in beiden Händen, zwei weitere auf dem Rücken
exec(open(os.path.join(os.path.dirname(_k),"toten.py")).read().split("T={'maske'")[0]) # gemeinsame Helfer: bahn, zacken, zotteln, hand, gesicht, web, narbung ...
FE=np.array([0,-.86,1.10]) # Mitte des Fangeisens
HA=(np.array([-.80,-.80,1.12]),np.array([.80,-.80,1.12])); EB=(np.array([-1.00,.0,1.16]),np.array([1.00,.0,1.16]))
def eisen(X,Y,W,A,B,nz=4,k=1.): # aufgerissenes Fangeisen: zwei kantige Bügel, große Zähne stehen gegeneinander, seitlich die Gelenke
    a,b=np.abs(X)/A,np.abs(W)/B; r=np.maximum(np.maximum(a,b),(a+b)*.70); q=(r-1)*np.where(a>b,A,B); Yv=Y+.40*np.abs(W); d=box(q,Yv,0*X,(.058*k,.060*k,.1),.012); d=su(d,np.maximum(np.abs(q-.045*k)-.026*k,np.abs(Yv)-.078*k),.008); d=np.minimum(d*.9,np.maximum(np.maximum(np.abs(X)-.20*A,np.abs(b-1)*B-.085*k),np.abs(Yv)-.075*k))
    for sg in(-1,1):
        for i in range(nz+(sg<0)):
            p=(i-(nz-1+(sg<0))/2)*1.62*A/(nz+.4); rand=B*min(1,1/.70-abs(p)/A); L=rand*(.98 if sg>0 else .86); t=cl((rand-W*sg)/L,0,1.2); d=np.minimum(d,np.maximum(np.maximum(np.abs(X-p*(1-.06*t))-.098*k*(1-t),np.abs(Yv+.05*t)+.42*np.abs(X-p)-.052*k*(1-.75*t)),W*sg-rand)*.85)
    g=np.maximum(np.maximum(np.abs(np.abs(X)-A-.01),np.abs(W)),(np.abs(np.abs(X)-A-.01)+np.abs(W))*.7071); return np.minimum(d,np.minimum(np.maximum(g-.115*k,np.abs(Y)-.085*k),np.maximum(g-.055*k,np.abs(Y)-.125*k)))
def vorn(x,y,z): Y,W=rot(y-FE[1],z-FE[2],.10); return x,Y,W
def fangeisen(x,y,z):
    X,Y,W=vorn(x,y,z); d=eisen(X,Y,W,.60,.50); a=np.abs(X); f=np.minimum(cap(a,Y,W,(.62,.03,0),(.80,.06,.23),.045),cap(a,Y,W,(.62,.03,0),(.80,.06,-.23),.045)); f=np.minimum(f,cap(a,Y,W,(.80,.06,-.23),(.80,.06,.23),.050)); return np.minimum(np.minimum(d,f),kette_(x,y,z))+hammer(x,y,z,.006)+narben(x,y,z,40,3,[(-.6,.6),(-1.1,-.8),(.5,1.7)],.16,.008,.014)
def teller(x,y,z): # Achteck mit Schädel als Gürtelplatte
    X,Y,W=x,y+.54,z-1.13; d=np.maximum(np.maximum(np.maximum(np.abs(X),np.abs(W)),(np.abs(X)+np.abs(W))*.7071)-.165,np.abs(Y)-.045); return np.minimum(d,totenkopf(X/.42,(Y+.03)/.42,(W-.02)/.42)*.42)+hammer(x,y,z,.004)
def rueckeneisen(x,y,z):
    a=np.abs(x); X,W=rot(x-np.where(x>0,.66,-.66),z-np.where(x>0,2.02,1.96),np.where(x>0,.95,-.80)); return np.minimum(eisen(X,y-.56,W,.46,.36,3,.85),np.maximum(np.abs(X)-.055,np.maximum(np.abs(y-.50)-.03,np.abs(W)-.36)))+hammer(x,y,z,.006)
def kette_(x,y,z): P=bez([(-.30,-1.02,.70),(-.42,-1.10,.45),(-.52,-.98,.30)],20); d=glieder(leer(x),x,y,z,P,np.tile([0,-1.,0],(20,1)),.095,.062,.030); q=np.array([-.54,-.96,.27]); return np.minimum(d,cap(x,y,z,q,q+[-.10,.0,-.24],.05,.008))
# --- Bärenschädel
BS=np.array([0,-.24,2.27])
def baer(x,y,z):
    k=1.32; x,y,z=x/k,(y-BS[1])/k,(z-BS[2])/k; y,z=rot(y,z,.16); a=np.abs(x); d=ell(x,y-.10,z-.04,(.26,.30,.20)); d=si(d,(z-.04)*.85+a*.6-.20,.03)
    w=.150-.10*cl(-.15-y,0,.5); sn=box(a/(w/.12)*1.,y+.32,z+.045+.10*(y+.3),(.12,.33,.105),.03); d=su(d,sn,.05); d=su(d,np.maximum(np.maximum(np.abs(a-.0)-.028,np.abs(y+.15)-.32),np.abs(z-.03-.12*(y+.2))-.08),.05)
    d=su(d,cap(a,y,z,(.14,-.20,-.07),(.275,.02,-.04),.045,.040),.02); d=su(d,cap(a,y,z,(.265,.02,-.04),(.20,.22,-.02),.040,.04),.02); d=su(d,cap(a,y,z,(.07,-.20,.10),(.235,-.03,.13),.038,.030),.02)
    d=ss(d,ell(a-.150,y+.105,z-.025,(.070,.10,.062)),.012); d=ss(d,ell(a-.045,y+.63,z+.0,(.040,.12,.055)),.010); d=ss(d,ell(a-.23,y-.10,z-.03,(.06,.14,.07)),.02)
    for i,(u,v,l,r) in enumerate(((.095,-.555,.27,.048),(.030,-.625,.10,.030),(.125,-.42,.12,.036),(.145,-.31,.10,.036))): d=np.minimum(d,cap(a,y,z,(u,v,-.08),(u*1.05,v-.02-.03*(i==0),-.11-l),r,.006))
    d=d+.014*step(.012,.0,linie(x,y,[(.04,-.45),(-.03,-.2),(.05,.02),(-.02,.25)]))*(z>.05); return (d+.004*noise(x,y,z,34,31)+.0035*noise(x,y,z,70,32))*k
def geweih(x,y,z):
    a=x*1.; d=leer(x)+8
    for sg,voll in((1,1),(-1,0)):
        X=x*sg; P=bez([(.20,-.06,2.40),(.42,-.05,2.46),(.66,-.02,2.72),(.50,-.12,3.12)],36); P=P if voll else P[:22]; q,t=tube(X,y,z,P,lambda t:.070-.055*t if voll else .070-.028*t); d=np.minimum(d,q)
        for i,v in((11,(-.04,-.16,.30)),(20,(.27,-.10,.17)),(27,(.20,.0,.20))):
            if i<len(P)-1: d=su(d,cap(X,y,z,P[i],P[i]+np.array(v),.050,.008),.02)
    return d-.010*np.abs(s(np.arctan2(y+.08,x)*4+z*9))+.005*noise(x,y,z,40,33)
def kopf_(x,y,z): return np.maximum(gesicht(x,(y+.27),(z-1.96),.10,.02),y+.04)
def bart(x,y,z): # gegabelter, zottiger Bart
    d=leer(x)+8; a=np.abs(x)
    for p,q,r in(((.0,-.50,1.74),(.03,-.60,1.44),.085),((.10,-.46,1.76),(.13,-.60,1.36),.085),((.19,-.36,1.80),(.24,-.48,1.46),.075),((.06,-.545,1.835),(.20,-.50,1.72),.040)): d=su(d,cap(a,y,z,p,q,r,.010),.015)
    return d+.018*np.abs(s(x*38+z*5+2*s(z*6)))-.008
# --- Kleidung
def pelz(x,y,z): return zotteln(x,y,z,.02,[(1.62,.40,.58,.46,.88,.60,11),(1.86,.44,.40,.36,.80,.54,9)],3)+.004*noise(x,y,z,50,34)
def haube(x,y,z): return np.maximum(zotteln(x,y,z,-.10,[(2.08,.50,.33,.34,.46,.44,9),(2.40,.50,.18,.20,.36,.38,9)],5),-(y+.22+.12*(z-2.)))
def rock_(x,y,z):
    d,th,e=bahn(x,y,z,.04,1.16,.30,.46,.72,.44,.68,71,11,.10,lambda th:zacken(th,72,11,.30,.48,.06),.034,1.); d=brandloch(d,x,z,[(-.30,.66,.05),(.42,.78,.045)]); return np.maximum(d,-np.maximum(np.abs(x)-.05-.10*cl(1.1-z,0,1),y)*.7)+narbung(x,y,z,.8)
def leib_(x,y,z): d=su(ell(x,y-.02,z-1.46,(.52,.42,.52)),cap(x,y,z,(0,.0,1.8),(0,-.16,2.0),.20,.16),.08); return np.maximum(d,1.0-z)+web(x,y,z)
def gurt(x,y,z): zz=z-1.13; r=np.hypot(x/.52,(y-.01)/.49); e=(r-1)*.5; return np.minimum(box(e,0*x,zz,(.040,.1,.085),.014),box(e-.03,0*x,np.abs(zz)-.066,(.022,.1,.018),.006))+narbung(x,y,z,.7)
def aermel_(x,y,z): return np.minimum(*[armstoff(x,y,z,(.64*g,.0,1.62),E,H+np.array([0,.14,0])) for g,E,H in zip((-1,1),EB,HA)])+web(x,y,z)
def schienen(x,y,z): return np.minimum(*[stulpe(x,y,z,E,H+np.array([0,.13,0]),.25,.98,.15,.18,.030) for E,H in zip(EB,HA)])+hammer(x,y,z,.006)+narben(x,y,z,20,67,[(-1.1,1.1),(-.8,.1),(.9,1.4)],.16,.008,.014)
def faeuste(x,y,z): Y,W=vorn(x,y,z)[1:]; return np.minimum(*[hand(x,y,z,H,(0,.10,1),(0,1,0),g,1.05) for g,H in zip((-1,1),HA)])+.004*noise(x,y,z,40,41)
def fellstulpen(x,y,z): a=np.abs(x)-.31; return zotteln(a,y,z,.02,[(.72,.30,.20,.20,.27,.27,7)],2)
def schultern_(x,y,z): # verbeulte Schulterplatten mit Dornen
    d=np.minimum(schulterf(x,y,z,1.0,3,60),schulterf(-x,y,z,.90,2,65))
    for p,q in(((.72,-.22,1.92),(.86,-.44,2.16)),((.84,.0,1.94),(1.10,.0,2.24)),((-.74,-.10,1.90),(-.96,-.24,2.16))): d=su(d,cap(x,y,z,p,q,.075,.008),.02)
    return d+hammer(x,y,z,.006)+narben(np.abs(x),y,z,24,66,[(.5,1.2),(-.45,.1),(1.3,2.1)],.2,.009,.015)
def eisenfuss(x,y,z): return np.minimum(stiefeleisen(x,y,z),1.)
def augen_(x,y,z): a,w=rot(np.abs(x)-.112,z-1.958,-.25); return box(a,y+.500,w,(.070,.045,.036),.010)
def tuch_(x,y,z): # grüner, zerrissener Umhang hinten
    b=bahn(x,y,z,.04,1.62,.26,.44,.98,.34,.86,75,13,.12,lambda th:zacken(th,76,17,.22,.50,.14),.036,1.05)[0]; return brandloch(np.maximum(b,(.12+.10*np.abs(x)-y)*.8),x,z,[(-.35,.9,.07),(.4,.6,.06)])+web(x,y,z)
def schurz_(x,y,z): a=bahn(x,y,z,.03,1.10,.24,.52,.84,.50,.78,73,11,.05,lambda th:zacken(th,74,31,.18,.38,.12),.034,1.)[0]; return np.maximum(a,np.maximum(np.abs(x)-.22-.08*(1.1-z),y)*.8)+web(x,y,z)
T={'augen':(augen_,[(-.22,.22),(-.60,-.40),(1.88,2.06)],.008,'glut'),'tuch':(tuch_,[(-1.16,1.16),(-.1,1.10),(.10,1.66)],.0105,'gruen'),'schurz':(schurz_,[(-.40,.40),(-.94,-.2),(.10,1.14)],.0105,'gruen'),'baer':(baer,[(-.46,.46),(-1.22,.32),(1.66,2.72)],.0085,'knochen'),'geweih':(geweih,[(-1.02,1.02),(-.42,.12),(2.28,3.18)],.0095,'holz'),'kopf':(kopf_,[(-0.32,0.32),(-0.77,0.21),(1.58,2.43)],.0085,'haut'),
'pelz':(eint(pelz,leib_),[(-1.1,1.1),(-0.86,0.9),(0.96,2.2)],.0105,'fell'),'haube':(eint(haube,bart),[(-0.66,0.66),(-0.72,0.6),(1.3,2.44)],.0105,'fell'),'rock':(rock_,[(-.96,.96),(-.90,.98),(.18,1.18)],.0105,'leder'),
'gurt':(eint(gurt,teller),[(-0.66,0.66),(-0.74,0.64),(0.9,1.36)],.010,'silber'),'bein':(bein2,[(-.52,.52),(-.3,.3),(.2,1.3)],.015,'stoff'),'aermel':(aermel_,[(-1.26,1.26),(-.84,.30),(.90,1.90)],.0105,'stoff'),'schienen':(schienen,[(-1.28,1.28),(-.84,.18),(.86,1.42)],.0095,'silber'),'faeuste':(faeuste,[(-1.08,1.08),(-1.04,-.54),(.88,1.36)],.0085,'leder'),
'fangeisen':(fangeisen,[(-.92,.92),(-1.24,-.62),(.0,1.74)],.0085,'silber'),'rueckeneisen':(rueckeneisen,[(-1.36,1.36),(.24,.76),(1.32,2.66)],.0095,'silber'),'schultern':(schultern_,[(-1.30,1.38),(-.56,.56),(1.10,2.30)],.0095,'silber'),'eisenfuss':(eisenfuss,[(-.72,.72),(-.78,.34),(.0,.74)],.0095,'silber'),
'stiefel':(stiefel2,[(-.72,.72),(-.76,.34),(-.01,.74)],.0095,'leder'),'sockel':T['sockel']}
# --- BLENDER ---
KNOCHEN=dict(griff=((0,0,1.60),'rumpf'))
AN=dict(augen='kopf',tuch='mantel',schurz='huefte',baer='kopf',geweih='kopf',kopf='kopf',pelz='rumpf',haube='kopf',rock='huefte',gurt='huefte',bein='bein',aermel='griff',schienen='griff',faeuste='griff',fangeisen='griff',rueckeneisen='rumpf',schultern='rumpf',eisenfuss='bein',stiefel='bein')
GEW=dict(augen=.12,tuch=1.0,schurz=.4,baer=1.8,geweih=.9,kopf=.6,pelz=2.0,haube=1.4,rock=1.3,gurt=.4,bein=.1,aermel=.7,schienen=.6,faeuste=1.1,fangeisen=2.4,rueckeneisen=1.7,schultern=1.3,eisenfuss=.5,stiefel=.7)
KLEIN=('bein','eisenfuss')
def HIEB(t): # Eisen anheben, dann nach vorn auf den Boden rammen
    a=e(0,.36,t)-e(.36,.54,t); s_=e(.36,.54,t)-e(.70,1,t); return {'huefte':((0,0,0),(0,-.08*s_,-.02*s_)),'rumpf':((-10*a+24*s_,0,0),o3),'kopf':((6*a-12*s_,0,0),o3),'griff':((-38*a+30*s_,0,0),(0,-.10*s_,.36*s_)),'mantel':((3+12*s_,0,0),o3),'beinR':((-8*a+16*s_,0,0),o3),'beinL':((-4*a-10*s_,0,0),o3)}
def _lauf(t): # kurze, schwere Schritte; der Fuß wird so weit gehoben, dass die Spitze nicht in den Boden taucht
    a=S(tau*t); q=S(2*tau*t); k=math.cos(tau*t); h=.10*abs(a); return {'huefte':((4,3*a,5*a),(0,0,.03*abs(a))),'rumpf':((3,-2.5*a,-8*a),o3),'kopf':((-5,0,5*a),o3),'beinR':((14*a,0,0),(0,0,h+.06*max(0,k))),'beinL':((-14*a,0,0),(0,0,h+.06*max(0,-k))),'griff':((3*q,0,-2*a),(0,0,.03*abs(a))),'mantel':((8+5*q,0,0),o3)}
CLIPS=dict(Laufen=(30,_lauf))
