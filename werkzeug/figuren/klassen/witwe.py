# Die Winterwitwe: erfrorene Königin im zerrissenen Trauerkleid, Fächerkrone aus Eisdornen, Zepter mit gewaltigem Eiskristall
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(0,-.26,2.88); HK=3.05
GR,AR=V(-1.34,-.62,1.62),nor(V(-.10,-.06,1)); GL=V(1.34,-.70,2.02)
SR,ER,WR=V(-.58,.04,2.30),V(-1.22,.16,1.88),GR+V(.02,.18,.02); SL,EL,WL=V(.58,.04,2.30),V(1.22,.14,1.84),GL+V(-.04,.16,-.06)
def kopf(x,y,z): # eingefallenes Totengesicht: schwere Brauen, tiefe Höhlen, offener Kiefer
    X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; a=np.abs(X); d=ell(X,Y-.02,W-.040,(.110,.120,.105)); d=su(d,cap(a,Y,W,(.0,-.118,.034),(.096,-.078,.066),.026,.022),.010); d=su(d,cap(a,Y,W,(.030,-.095,-.045),(.092,-.045,-.020),.026,.020),.012); d=su(d,box(X,Y+.075,W+.055,(.042,.036,.040),.014),.016)
    d=ss(d,ell(a-.046,Y+.118,W-.012,(.033,.055,.027)),.005); d=ss(d,np.maximum(np.maximum(a-.018+.35*(W+.045),np.abs(W+.036)-.020),Y+.07),.004)
    k=cap(a,Y,W,(.080,-.020,-.060),(.034,-.088,-.150),.020,.022); k=su(k,cap(a,Y,W,(.036,-.088,-.150),(.0,-.098,-.156),.022,.024),.010); d=np.minimum(d,k); zz=np.maximum(np.maximum(np.abs(((X/.019)%1)-.5)*.019-.0062,np.abs(np.abs(W+.112)-.022)-.014),np.maximum(a-.040,np.abs(Y+.098)-.012)); d=np.minimum(d,zz)*HK
    return su(d,cap(x,y,z,(0,.02,2.30),(0,-.02,2.72),.16,.14)+.02*np.abs(s(np.arctan2(y,x)*5)),.03)
def augen(x,y,z): a=np.abs(x-HO[0])/HK; w=(z-HO[2])/HK-.006; return np.maximum(ell(a-.043,(y-HO[1])/HK+.076,w,(.021,.020,.016)),w-.20*(a-.043)-.004)*HK # schmale, böse Glut
KZ=[]
for i in range(13): # Fächer hinter dem Kopf, in der Mitte am höchsten
    w=(i-6)*.262; l=(1.62-.10*abs(i-6))*(1. if i%2==0 else .66); q=V(s(w),.10,c(w)); KZ.append((V(0,.06,2.92)+q*.36,V(0,.10,2.92)+q*(.36+l),.105 if i%2==0 else .080))
def krone(x,y,z): return kranz(x,y,z,KZ,ref=(0,1,0))
def reif(x,y,z): # schwarzer Eisenreif mit Zacken, hält das Eis
    X,Y,W=lok(x,y,z,(0,-.18,3.20),(0,-.16,1),(0,1,0)); r=np.sqrt((X/.40)**2+(Y/.40)**2); e=(r-1)*.40; d=np.maximum(np.abs(e)-.040,np.abs(W)-.070); d=su(d,np.maximum(np.abs(e-.02)-.034,np.abs(np.abs(W)-.055)-.022),.005)
    for i in range(7): w=(i-3)*.50; C,S_=s(w),-c(w); d=su(d,dorn(X,Y,W,(C*.40,S_*.40,.04),(C*.46,S_*.46,.34+.14*(i%2)),.062),.012)
    X,Y,W=lok(x,y,z,(0,.10,2.92),(0,1,.02),(0,0,1)); g=np.hypot(X,Y); q=np.maximum(np.abs(g-.42)-.055,np.abs(W)-.075); return np.minimum(d,np.maximum(q,-Y-.25))
R_=np.random.RandomState(4)
HA=[straehne(R_,V(.36*s(w),-.16*c(w)-.12,3.10),V(.28*s(w),-.28*c(w),-1),V(s(w),-c(w),.2),1.15+.35*(i%2),.17,.05) for i,w in enumerate(np.r_[np.linspace(1.0,1.9,4),-np.linspace(1.0,1.9,4)])]
def haar(x,y,z): return zotten(x,y,z,HA)
PE=[straehne(R_,V(.44*s(w),-.32*c(w)+.05,2.42),V(s(w),-c(w),-.45),V(s(w)*.4,-c(w)*.4,1),.52+.10*(i%2),.21,.45) for i,w in enumerate(np.linspace(.62,2*pi-.62,17))]+[straehne(R_,V(.34*s(w),-.26*c(w)+.05,2.52),V(s(w),-c(w),-.05),V(s(w)*.4,-c(w)*.4,1),.40,.18,.35) for w in np.linspace(.70,2*pi-.70,12)]
def pelz(x,y,z): return np.minimum(zotten(x,y,z,PE),np.hypot(np.hypot(x*.80,y)-.32,z-2.42)-.13)
RE=lambda x,y,z:ell(x,y+.02,z-1.98,(.45,.36,.62))
def mieder(x,y,z): # Brustpanzer aus schwarzen Spangen
    a=np.abs(x); e=RE(x,y,z); d=np.maximum(np.maximum(e-.004,z-2.36),1.52-z)
    for i in range(5): W=z-2.22+.150*i+.42*a*a-.22*a; d=su(d,np.maximum(np.maximum(np.abs(e-.030)-.040,np.abs(W)-.050+.03*a),y-.16),.010)
    d=su(d,np.maximum(np.maximum(a-.050,e-.085),y),.015); g=(np.sqrt((x/.475)**2+(y/.42)**2)-1)*.44; W=z-1.50+.16*(1-a*2.2)*(y<0); return np.minimum(d,su(np.maximum(np.abs(g)-.045,np.abs(W)-.075),np.maximum(np.abs(g-.02)-.040,np.abs(np.abs(W)-.060)-.022),.006))+hammer(x,y,z,.005)
def robe(x,y,z): return np.minimum(rockf(x,y,z,1.58,.05,.40,.86,13,1.4,.52,.040),np.maximum(RE(x,y,z)-.0,1.4-z))-leder(x,y,z,.004)
def unterrock(x,y,z): return rockf(x,y,z,1.2,.02,.42,.60,9,2.8,.06)
def bahn(x,y,z): R=.52+.60*(1.52-z); return np.where(y<0,lappen(x,np.hypot(x,y*1.05)-R,z,.25,1.50,.08,3,.5,((.08,.66,.05),(-.10,1.0,.04))),9)*.9
def schleier(x,y,z): t=cl((3.16-z)/3.1,0,1.1); yy=.24+.62*t**1.1+.18*step(.75,1.,t)-(np.abs(x)/1.35)**2*.5*(.5+t); return lappen(x,(y-yy)*.92,z,.40+.78*t**.7,3.16,.05,7,1.2,((.60,.80,.11),(-.62,.62,.12),(.12,1.1,.08),(-.40,1.45,.08),(.35,1.9,.06)))*.9
SA=[]
for i in range(26): # Eiskruste am Saum
    w=i*2*pi/26+.12*(i%3); f=.42+.42*((i*7)%5)/4; q=V(s(w),-c(w),0); SA.append((q*1.04+V(0,0,-.02),q*(1.20+.30*f)+V(0,0,f*1.05),.075+.030*((i*3)%4)/3))
def saum(x,y,z): return np.maximum(kranz(x,y,z,SA,sp=.86),-z-.02)
def platten(x,y,z): return schulterp(x,y,z,.56,2.34,.40,.96)
def aermel(x,y,z): # weite, zerrissene Ärmel
    d=np.full(x.shape,9.,np.float32)
    for S0,E,W0 in((SR,ER,WR),(SL,EL,WL)):
        d=np.minimum(d,su(cap(x,y,z,S0,E,.19,.15),cap(x,y,z,E,W0,.14,.115),.05)); X,Y,W=lok(x,y,z,E,W0-E,(0,0,1)); t=W/np.linalg.norm(W0-E); u=cl(-Y/.75,0,1); q=np.maximum(np.maximum((np.abs(X+.05*s(Y*14))-.036)*.8,Y-.05),np.maximum(np.abs(t-.48)-.42+.24*u,-Y-.72+.30*np.abs(s(t*7+1)))); d=su(d,q*.7,.03)
    return d-leder(x,y,z,.004)
def krallen(x,y,z): return klaue(x,y,z,GL,1,1.12,-.10)
def stab(x,y,z): X,Y,W=lok(x,y,z,GR,AR,(0,1,0)); return np.minimum(np.maximum(np.hypot(X,Y)-.062-.014*np.abs(s(np.arctan2(Y,X)*1.5+W*6)),np.abs(W-.02)-1.44),dorn(X,Y,W,(0,0,-1.40),(0,0,-1.62),.085))
def fassung(x,y,z): # Eisenkralle um den Kristall
    X,Y,W=lok(x,y,z,GR,AR,(0,1,0)); d=np.maximum(np.hypot(X,Y)-.125,np.abs(W-1.20)-.10)
    for i in range(5): w=i*2*pi/5+.3; C,S_=c(w),s(w); d=su(d,wurzel(X,Y,W,[([(C*.08,S_*.08,1.22),(C*.42,S_*.42,1.28),(C*.44,S_*.44,1.62),(C*.27,S_*.27,1.90)],.062,.016,3,1,.12)],24),.012)
    return d
K0=GR+AR*1.22
def stern(x,y,z): # der große Kristall mit Nebenzacken
    U=nor(np.cross(AR,V(0,1,0))); N=np.cross(U,AR); L=[(K0,K0+AR*1.36,.225)]
    for i in range(6): w=i*pi/3+.2; q=U*c(w)+N*s(w); L.append((K0+AR*.12,K0+AR*(.62+.22*(i%2))+q*(.52+.10*(i%2)),.115))
    return kranz(x,y,z,L)
def armeisen0(x,y,z): return schienen(x,y,z,[(ER,WR),(EL,WL)],.135)
eisen,EG=bund((armeisen0,[(-1.80,1.86),(-.90,.60),(1.40,2.40)]),(lambda x,y,z:faustk(x,y,z,GR,AR,1.12),[(-1.66,-1.02),(-1.0,-.24),(1.30,1.94)]))
def ketten(x,y,z): return kettenzug(x,y,z,glieder(bez([(-.52,-.46,2.28),(-.30,-.80,1.66),(.34,-.78,1.60),(.54,-.44,2.24)],50),.175),.068,.033)
def eiszapfen(x,y,z): # Zapfen an Ärmeln, Kinn der Krone und Schultern
    L=[(E+(W0-E)*t+V(0,.02,-.10),E+(W0-E)*t+V(0,.02,-.10-l),.055) for E,W0 in((ER,WR),(EL,WL)) for t,l in((.02,.52),(.34,.36),(.66,.44))]+[(V(sg*.62,.10,2.52),V(sg*(1.02+.14*i),.16+.10*i,3.12-.24*i),.09) for sg in(-1,1) for i in range(3)]; return kranz(x,y,z,L)
T={'kopf':(kopf,[(-.40,.40),(-.76,.26),(2.26,3.36)],.0085,'knochen'),'augen':(augen,[(-.24,.24),(-.56,-.34),(2.82,3.04)],.008,'licht'),'krone':(krone,[(-2.05,2.05),(-.10,.42),(2.70,4.98)],.0095,'eis'),'reif':(reif,[(-.60,.60),(-.80,.36),(2.44,3.66)],.0085,'silber'),'haar':(haar,[(-1.10,1.10),(-.86,.40),(1.40,3.24)],.0100,'pelz'),
'pelz':(pelz,[(-1.18,1.18),(-1.02,1.10),(1.70,2.80)],.0100,'fell'),'mieder':(mieder,[(-.60,.60),(-.60,.50),(1.36,2.42)],.0090,'silber'),'robe':(robe,[(-1.36,1.36),(-1.32,1.32),(.02,2.50)],.0120,'stoff'),'unterrock':(unterrock,[(-1.12,1.12),(-1.08,1.08),(.0,1.24)],.0120,'violett'),'bahn':(bahn,[(-.34,.34),(-1.56,-.40),(.06,1.54)],.0095,'violett'),'schleier':(schleier,[(-1.36,1.36),(-.20,1.30),(.02,3.20)],.0120,'stoff'),
'platten':(platten,[(-1.36,1.36),(-.62,.62),(1.80,3.02)],.0095,'silber'),
'saum':(saum,[(-1.75,1.75),(-1.75,1.75),(-.02,1.1)],.0110,'eis'),'aermel':(aermel,[(-1.52,1.52),(-.86,.44),(.92,2.54)],.0100,'stoff'),'krallen':(krallen,[(.80,1.92),(-1.46,-.40),(1.50,2.44)],.0085,'knochen'),'stab':(stab,[(-1.66,-1.02),(-.82,-.38),(-.02,3.12)],.0095,'eiche'),'fassung':(fassung,[(-2.0,-.98),(-1.20,-.24),(2.66,3.64)],.0085,'silber'),'stern':(stern,[(-2.24,-.70),(-1.42,.02),(2.76,4.26)],.0090,'eis'),
'eisen':(eisen,EG,.0100,'silber'),'ketten':(ketten,[(-.70,.72),(-.92,-.34),(1.60,2.42)],.0090,'bronze'),'zapfen':(eiszapfen,[(-1.50,1.50),(-.80,.50),(1.10,3.20)],.0095,'eis'),'sockel':(lambda x,y,z:sockel(x/1.4,y/1.4,z),[(-1.7,1.7),(-1.7,1.7),(-.38,.06)],.016,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',krone='kopf',reif='kopf',haar='kopf',pelz='rumpf',platten='rumpf',mieder='rumpf',robe='huefte',unterrock='huefte',bahn='huefte',schleier='mantel',saum='huefte',aermel='arm',krallen='armL',stab='armR',fassung='armR',stern='armR',eisen='arm',ketten='rumpf',zapfen='arm')
GEW=dict(kopf=1.6,augen=.08,krone=.9,reif=1.0,haar=1.2,pelz=1.0,platten=1.8,mieder=1.0,robe=1.6,unterrock=.4,bahn=.4,schleier=1.1,saum=2.6,aermel=.9,krallen=1.0,stab=.25,fassung=.7,stern=.45,eisen=1.5,ketten=.6,zapfen=.8)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.05,2.55),'rumpf'),armR=((-.58,.04,2.30),'rumpf'),armL=((.58,.04,2.30),'rumpf'),mantel=((0,.20,3.0),'rumpf'))
def HIEB(t): # Zepter heben, niederstoßen, die Linke greift nach
    a=e(0,.40,t)-e(.40,.56,t); w=e(.40,.56,t)-e(.72,1,t)
    return {'huefte':(o3,(0,-.05*w,.05*(a+w))),'rumpf':((-6*a+11*w,0,12*a-16*w),o3),'kopf':((-8*a+10*w,0,-8*a+10*w),o3),'armR':((26*a-42*w,0,8*a-6*w),(0,0,.14*a+.10*w)),'armL':((-14*a+20*w,0,-10*a+10*w),o3),'mantel':((3+6*w,0,0),o3)}
CLIPS=dict(Stehen=(84,lambda t:{'huefte':(o3,(0,0,.03+.03*S(tau*t))),'rumpf':((1.0*S(tau*t),0,1.4*S(tau*t)),o3),'kopf':((2*S(tau*t),3*S(tau*t+.5),6*S(tau*t+1)),o3),'armR':((1.5*S(tau*t+.6),0,0),(0,0,.03)),'armL':((-4+5*S(tau*t+.3),0,3*S(tau*t)),o3),'mantel':((1.5+1.5*S(tau*t),0,1.5*S(tau*t)),o3)}),Laufen=(54,lambda t:{'huefte':((3,1.6*S(tau*t),3*S(tau*t)),(0,0,.06+.03*S(2*tau*t))),'rumpf':((3,1.2*S(tau*t),-5*S(tau*t)),o3),'kopf':((-4+1.5*S(2*tau*t),0,3*S(tau*t)),o3),'armR':((-4*S(tau*t),0,0),(0,0,.08)),'armL':((-6+6*S(tau*t),0,0),o3),'mantel':((7+3*S(2*tau*t),0,2*S(tau*t)),o3)}))
