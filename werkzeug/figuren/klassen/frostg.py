# Frostgänger: vornüber gebeugter Erfrorener, der rechte Arm zu einer riesigen Eiskeule gewachsen, Eisscherben im Rücken, Bart aus Zapfen
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(.04,-.62,2.02); HK=2.55
SR,ER,WR=V(-.60,-.06,1.86),V(-1.02,-.20,1.34),V(-1.14,-.52,.96); SL,EL,WL=V(.58,-.06,1.84),V(.98,-.02,1.34),V(1.04,-.46,1.10); GL=WL+V(.02,-.12,-.06)
BE=((-1,V(-.24,.06,.98),V(-.38,-.24,.56),V(-.40,.02,.0)),(1,V(.24,.06,.98),V(.36,-.10,.54),V(.42,-.30,.0)))
def kopf(x,y,z):
    X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; X,W=rot(X,W,.10); a=np.abs(X); d=ell(X,Y-.02,W-.030,(.118,.125,.110)); d=su(d,cap(a,Y,W,(.0,-.120,.030),(.100,-.080,.062),.030,.025),.010); d=su(d,cap(a,Y,W,(.032,-.095,-.048),(.100,-.045,-.020),.030,.022),.012); d=su(d,box(X,Y+.075,W+.060,(.048,.036,.040),.014),.016)
    d=ss(d,ell(a-.050,Y+.120,W-.004,(.038,.056,.027)),.005); d=ss(d,np.maximum(np.maximum(a-.020+.35*(W+.05),np.abs(W+.040)-.022),Y+.07),.004); k=su(cap(a,Y,W,(.082,-.015,-.060),(.040,-.085,-.165),.024,.026),cap(a,Y,W,(.040,-.085,-.165),(.0,-.098,-.172),.026,.028),.01); d=np.minimum(d,k); zz=np.maximum(np.maximum(np.abs(((X/.021)%1)-.5)*.021-.0070,np.abs(np.abs(W+.118)-.024)-.017),np.maximum(a-.044,np.abs(Y+.098)-.013)); d=np.minimum(d,zz)*HK
    return su(d,cap(x,y,z,(0,-.16,1.80),(0,-.46,2.0),.17,.15),.05)
def augen(x,y,z): X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; X,W=rot(X,W,.10); a=np.abs(X); w=W-.002; return np.maximum(ell(a-.048,Y+.078,w,(.025,.022,.018)),w-.20*(a-.048)-.005)*HK
def haube(x,y,z): # verbeulte Eisenkappe mit Nackenschutz
    X,Y,W=x-HO[0],y-HO[1],z-HO[2]; X,W=rot(X,W,.10); d=ell(X,Y-.05,W-.13,(.365,.40,.33)); d=np.maximum(d,.10-W-.30*step(-.1,.35,Y)*-1-.0); d=np.maximum(d,-(d+.07)); d=su(d,np.maximum(np.maximum(np.abs(ell(X,Y-.05,W-.13,(.365,.40,.33))-.02)-.035,np.abs(W-.14)-.045),-9),.008); d=su(d,np.maximum(np.abs(X)-.045,np.maximum(ell(X,Y-.05,W-.13,(.41,.45,.38)),.1-W)),.01)
    return d+hammer(x,y,z,.008)+1.3*narben(X,Y,W,8,3,[(-.3,.3),(-.4,.3),(.2,.45)],.25,.012,.03)
R_=np.random.RandomState(5)
ZB=[(HO+V((i-3.5)*.085,-.24-.03*(1-abs(i-3.5)/3.5),-.40+.02*abs(i-3.5)),HO+V((i-3.5)*.080,-.30,-.40-(.52,.34,.62,.80,.72,.46,.60,.36)[i]),.060) for i in range(8)]
def zapfenbart(x,y,z): return kranz(x,y,z,ZB,n=5,sp=.9)
PE=[straehne(R_,V(.52*s(w),-.10-.30*c(w)+.05,1.98),V(s(w),-c(w),-.50),V(s(w)*.4,-c(w)*.4,1),.58+.10*(i%2),.24,.45) for i,w in enumerate(np.linspace(.50,2*pi-.50,15))]+[straehne(R_,V(.36*s(w),-.10-.22*c(w),2.10),V(s(w),-c(w),-.05),V(s(w)*.4,-c(w)*.4,1),.42,.21,.35) for w in np.linspace(.75,2*pi-.75,9)]
def pelz(x,y,z): return np.minimum(zotten(x,y,z,PE),np.hypot(np.hypot(x*.76,y+.06)-.36,z-1.98)-.15)
def rumpf(x,y,z): # Lederkoller mit Rippenwülsten, gebeugt
    y0=y+.10*(z-1.2); d=ell(x,y0,z-1.48,(.54,.42,.62)); d=np.maximum(d,1.0-z); f=.026*np.abs(s(z*21+2.5*np.abs(x))); return d-f*(y0<.1)-leder(x,y,z,.010)
def gurte(x,y,z): # Eisenbänder und Kette um den Leib
    y0=y+.10*(z-1.2); e=ell(x,y0,z-1.48,(.54,.42,.62)); d=np.full(x.shape,9.,np.float32)
    for q in(z-1.12,z-1.46-.55*x): d=np.minimum(d,np.maximum(np.abs(e-.035)-.045,np.abs(q)-.070)); d=su(d,np.maximum(np.abs(e-.055)-.045,np.abs(np.abs(q)-.058)-.018),.006)
    return np.minimum(d,totenkopf(x,y,z,(0,-.56,1.10),1.35))+hammer(x,y,z,.005)
def rock(x,y,z): return rockf(x,y,z,1.14,.26,.44,.30,10,.7,.60,.044)-leder(x,y,z,.005)
def lumpen(x,y,z): R=.52+.26*(1.10-z); return np.where(y<0,lappen(x,np.hypot(x,y*1.05)-R,z,.24,1.06,.22,3,.5,((.08,.62,.05),)),9)*.9
def mantel(x,y,z): t=cl((1.96-z)/1.7,0,1.1); yy=.34+.40*t**1.2-(np.abs(x)/1.0)**2*.40; return lappen(x,(y-yy)*.92,z,.62+.26*t,1.96,.22,6,2.9,((.42,.80,.10),(-.42,.62,.10),(.10,1.0,.08)))*.9
def beine(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,H,K,F_ in BE: d=np.minimum(d,su(cap(x,y,z,H,K,.20,.16),cap(x,y,z,K,F_+V(0,0,.12),.155,.125),.04)); d=su(d,np.maximum(box(x-F_[0],y-F_[1]+.10,z-.08,(.135,.27,.10),.05),-z),.04)
    return np.maximum(d-leder(x,y,z,.012)-.02*np.abs(s(z*26)),-z)
def schienb(x,y,z): # Beinschienen, eine davon verloren
    sg,H,K,F_=BE[0]; X,Y,W=lok(x,y,z,K,F_+V(0,0,.12)-K,(0,1,.1)); n=.52; t=W/n; g=np.hypot(X,Y)*np.cos(np.arctan2(Y,X)%(pi/3)-pi/6); d=np.maximum(np.abs(g-.185)-.030,np.abs(t-.42)*n-.26); d=su(d,dorn(x,y,z,K+V(0,-.12,.02),K+V(-.04,-.42,.16),.095),.02); K2=BE[1][2]; return np.minimum(d,np.maximum(ell(x-K2[0],y-K2[1]+.05,z-K2[2],(.19,.18,.20)),y-K2[1]-.02))+hammer(x,y,z,.006)
def arme(x,y,z): return np.minimum(np.minimum(cap(x,y,z,SR,ER,.20,.18),cap(x,y,z,ER,WR,.18,.21)),wurzel(x,y,z,[([SL,SL*.5+EL*.5+V(.04,.05,0),EL+V(.0,.06,.02),EL],.175,.120,5,4,.26),([EL,EL*.6+WL*.4,WL*.8+EL*.2,WL],.125,.095,5,3,.26)]))
def klauel(x,y,z): return klaue(x,y,z,GL,1,1.05,.10)
def armblech(x,y,z): return schienen(x,y,z,[(EL,WL)],.150)
KB=WR+V(-.04,-.06,-.02); KN=V(-1.34,-1.14,.44) # Keule: vom Ellenbogen bis vor die Füße
def keule(x,y,z): # gewachsener Eisklumpen, kantig, voller Zacken
    v=nor(KN-ER); L=[(ER-v*.02,ER+v*.62,.215),(ER+v*.22,KN+V(.0,.06,-.10),.300)]; u=nor(np.cross(v,V(0,0,1))); w=np.cross(u,v); 
    for i in range(9): a=i*2.4; t=.38+.075*i; p=ER+(KN-ER)*t; q=u*c(a)+w*s(a); L.append((p,p+q*(.62-.02*i)+v*(.30+.03*i),.135))
    for i in range(4): a=i*pi/2+.5; q=u*c(a)+w*s(a); L.append((KN-v*.25,KN+v*.32+q*.40,.150))
    return np.maximum(kranz(x,y,z,L,n=6,sp=.55),-z)
RS=[(V(-.10,.10,1.72),V(-.36,.62,2.98),.150),(V(.16,.12,1.74),V(.36,.72,2.72),.125),(V(-.36,.06,1.76),V(-.90,.40,2.62),.120),(V(.02,.14,1.56),V(.02,.98,2.34),.110),(V(.42,.04,1.80),V(.86,.36,2.38),.105),(V(-.30,.16,1.50),V(-.62,.86,2.0),.095)]
def scherben(x,y,z): return kranz(x,y,z,RS)
FR=[(V(-.62,-.02,2.0),V(-.98,-.12,2.36),.12),(V(-.80,.02,1.72),V(-1.22,.16,1.90),.10),(V(-.40,-.36,.05),V(-.52,-.52,.46),.085),(V(-.60,-.02,.02),V(-.80,.02,.42),.085),(V(.60,-.40,.02),V(.78,-.46,.36),.080),(V(.30,-.60,.02),V(.26,-.80,.30),.075)]
def frost(x,y,z): return np.maximum(kranz(x,y,z,FR,sp=.8),-z)
T={'kopf':(kopf,[(-.40,.48),(-1.02,.10),(1.44,2.38)],.0085,'knochen'),'augen':(augen,[(-.22,.32),(-.92,-.72),(1.92,2.12)],.008,'licht'),'haube':(haube,[(-.48,.56),(-1.12,-.06),(1.94,2.62)],.0085,'dunkel'),'zapfenbart':(zapfenbart,[(-.42,.52),(-1.06,-.70),(.74,1.72)],.0085,'eis'),
'pelz':(pelz,[(-1.20,1.20),(-1.04,.96),(1.26,2.42)],.0100,'fell'),'rumpf':(rumpf,[(-.62,.62),(-.56,.50),(.96,2.14)],.0100,'leder'),'gurte':(gurte,[(-.68,.68),(-.80,.56),(.86,1.92)],.0090,'silber'),'rock':(rock,[(-.84,.84),(-.82,.82),(.20,1.18)],.0110,'stoff'),'lumpen':(lumpen,[(-.30,.30),(-.92,-.40),(.20,1.10)],.0095,'leder'),'mantel':(mantel,[(-.94,.94),(-.20,.92),(.18,2.0)],.0110,'stoff'),
'beine':(beine,[(-.62,.62),(-.72,.34),(-.01,1.24)],.0105,'fell'),'schienb':(schienb,[(-.66,.62),(-.74,.26),(.06,.84)],.0095,'dunkel'),'arme':(arme,[(-1.40,1.24),(-.80,.26),(.72,2.10)],.0100,'haut'),'klauel':(klauel,[(.52,1.60),(-1.24,-.24),(.44,1.34)],.0085,'haut'),'armblech':(armblech,[(.70,1.54),(-.70,.24),(.92,1.56)],.0095,'silber'),
'keule':(keule,[(-2.10,-.50),(-1.86,.20),(-.01,1.80)],.0100,'eis'),'scherben':(scherben,[(-1.10,1.06),(-.10,1.12),(1.40,3.06)],.0100,'eis'),'frost':(frost,[(-1.36,.90),(-.92,.26),(-.01,2.50)],.0095,'eis'),'sockel':(lambda x,y,z:sockel(x/1.25,(y+.1)/1.25,z),[(-1.5,1.5),(-1.6,1.4),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',haube='kopf',zapfenbart='kopf',pelz='rumpf',rumpf='rumpf',gurte='rumpf',rock='huefte',lumpen='huefte',mantel='mantel',beine='bein',schienb='bein',arme='arm',klauel='armL',armblech='armL',keule='armR',scherben='rumpf',frost='huefte')
GEW=dict(kopf=1.7,augen=.10,haube=1.0,zapfenbart=.7,pelz=2.0,rumpf=.6,gurte=1.1,rock=1.0,lumpen=.35,mantel=.8,beine=1.0,schienb=.7,arme=.8,klauel=1.0,armblech=.8,keule=1.1,scherben=.5,frost=.35)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.36,1.90),'rumpf'),armR=((-.60,-.06,1.86),'rumpf'),armL=((.58,-.06,1.84),'rumpf'),beinR=((-.24,.06,.98),'huefte'),beinL=((.24,.06,.98),'huefte'),mantel=((0,.30,1.90),'rumpf'))
def STEHEN(t): return {'rumpf':((2*S(tau*t),0,1.5*S(tau*t)),o3),'kopf':((-2*S(tau*t+.4),3*S(tau*t),5*S(tau*t+.8)),o3),'armR':((1.5*S(tau*t+.5),0,0),(0,0,.02)),'armL':((-3+4*S(tau*t+.3),0,3*S(tau*t)),o3),'mantel':((2*S(tau*t),0,0),o3)}
def LAUFEN(t): # schwerfällig, die Keule schleift
    s_,c_=S(tau*t),math.cos(tau*t); return {'huefte':((4,5*s_,5*s_),(0,0,.02+.05*abs(s_))),'rumpf':((5+2*c_,-6*s_,-9*s_),o3),'kopf':((-8,5*s_,5*s_),o3),'beinR':((17*s_,0,0),(0,0,.02+.08*max(0,c_))),'beinL':((-17*s_,0,0),(0,0,.02+.08*max(0,-c_))),'armR':((-7*s_-4,0,0),(0,0,.10)),'armL':((-6+10*s_,0,0),o3),'mantel':((7+3*S(2*tau*t),0,0),o3)}
def HIEB(t): # Keule weit heben und niederhauen
    a=e(0,.42,t)-e(.44,.56,t); w=e(.44,.56,t)-e(.74,1,t); return {'huefte':((3*w,0,8*a-10*w),(0,-.06*w,0)),'rumpf':((-12*a+15*w,0,16*a-18*w),o3),'kopf':((-8*a-4*w,0,-12*a+14*w),o3),'armR':((74*a-14*w,0,-8*a+6*w),(0,0,.14*a+.10*w)),'armL':((-14*a+18*w,0,-6*a),o3),'mantel':((4+8*w,0,0),o3)}
CLIPS=dict(Stehen=(78,STEHEN),Laufen=(44,LAUFEN))
