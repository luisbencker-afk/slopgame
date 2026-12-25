# Brocken: was von einem Steinwächter übrig bleibt. Ein kriechender Haufen Quader mit zwei Armen, glimmendem Kern und halbem Helm
exec(open(os.path.join(os.path.dirname(_k),'steinw.py')).read().split('# --- BLEN'+'DER ---')[0])
HO=V(.04,-.52,1.22)
QU=[(V(.0,.10,.62),(.56,.50,.36),(.10,-.12,1),41),(V(-.36,-.26,.74),(.30,.24,.26),(-.30,-.2,1),42),(V(.40,-.20,.70),(.28,.26,.30),(.26,-.12,1),43),(V(.06,.46,.80),(.40,.28,.26),(0,.35,1),44),(V(-.10,.26,1.10),(.34,.28,.18),(-.2,.1,1),45),(V(.0,.72,.30),(.38,.32,.24),(0,.1,1),46)]
def rumpf(x,y,z): return np.maximum(np.minimum.reduce([quader(x,y,z,p,b,ax,seed=k,riss=.034) for p,b,ax,k in QU]),-z)
AR_=((-1,V(-.56,-.10,1.02),V(-1.08,-.40,.92),V(-1.06,-.92,.20)),(1,V(.58,-.08,.96),V(1.10,-.24,.78),V(1.16,-.70,.18)))
def arme(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,S0,E,H in AR_: d=np.minimum.reduce([d,quader(x,y,z,(S0+E)/2,(.18,.19,.32),E-S0,seed=50+sg),quader(x,y,z,(E+H)/2,(.21,.21,.36),H-E,seed=53+sg),quader(x,y,z,H+V(0,-.10,.02),(.27,.32,.19),(0,.05,1),seed=56+sg)])
    for sg,S0,E,H in AR_:
        for i in(-1,0,1): d=np.minimum(d,quader(x,y,z,H+V(i*.18,-.46,-.05),(.075,.15,.10),(0,.1,1),seed=60+i))
    return np.maximum(d,-z)
def glut(x,y,z): return np.minimum(box(x,y-.10,z-.66,(.54,.48,.34),.05),box(x,y+.06,z-1.0,(.26,.30,.16),.05))+.03*np.abs(noise(x,y,z,6,3))
def klammern(x,y,z): # verbogenes Eisen ragt heraus
    d=np.minimum.reduce([cap(x,y,z,(-.30,.40,.90),(-.62,.72,1.66),.055,.040),cap(x,y,z,(.30,.44,.92),(.44,.62,1.62),.055,.040),cap(x,y,z,(.44,.62,1.62),(.72,.58,1.80),.040,.014),cap(x,y,z,(.02,.70,.70),(.06,1.16,1.30),.055,.014),cap(x,y,z,(-.62,.72,1.66),(-.56,.86,1.96),.040,.014)])
    for sg,S0,E,H in AR_: X,Y,W=lok(x,y,z,E+(H-E)*.55,H-E,(0,1,.1)); q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); d=np.minimum(d,np.maximum(np.abs(q-.235)-.040,np.abs(W)-.075))
    return d+hammer(x,y,z,.008)
def ketten(x,y,z): return kettenzug(x,y,z,glieder(bez([(-.60,-.36,.98),(-.30,-.72,.60),(.36,-.70,.56),(.66,-.36,.92)],50),.18),.066,.031)
R_=np.random.RandomState(6); MO=[straehne(R_,p,V(.3*(-1)**i,-.12,-1),V(0,-1,.4),l,.20,.05) for i,(p,l) in enumerate([(V(-.40,-.02,1.20),.40),(V(.20,.40,1.12),.44),(V(-1.0,-.30,1.06),.36),(V(.62,.10,.96),.40),(V(-.2,.60,1.04),.4)])]
def moos(x,y,z): return zotten(x,y,z,MO)
T={'kopf':(kopf,[(-.38,.46),(-1.0,-.06),(.78,1.78)],.0085,'stein'),'augen':(augen,[(-.26,.34),(-.80,-.64),(1.10,1.30)],.008,'glut'),'rumpf':(rumpf,[(-.86,.86),(-.70,1.16),(-.01,1.42)],.0105,'stein'),'glut':(glut,[(-.60,.60),(-.50,.64),(.26,1.20)],.0125,'glut'),'arme':(arme,[(-1.46,1.56),(-1.60,.24),(-.01,1.30)],.0105,'stein'),
'klammern':(klammern,[(-1.44,1.52),(-.96,1.22),(.20,2.02)],.0090,'dunkel'),'ketten':(ketten,[(-.72,.78),(-.80,-.26),(.44,1.08)],.0090,'silber'),'moos':(moos,[(-1.30,1.0),(-.60,.90),(.50,1.36)],.0100,'gruen'),'sockel':(lambda x,y,z:sockel(x/1.2,(y+.05)/1.2,z),[(-1.4,1.4),(-1.45,1.35),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',rumpf='huefte',glut='huefte',arme='arm',klammern='huefte',ketten='huefte',moos='huefte')
GEW=dict(kopf=1.5,augen=.10,rumpf=2.2,glut=.5,arme=2.4,klammern=1.0,ketten=.8,moos=.5)
KLEIN=()
KNOCHEN=dict(huefte=((0,.60,.10),None),kopf=((.02,-.20,1.05),'huefte'),armR=((-.56,-.10,1.0),'huefte'),armL=((.58,-.08,.96),'huefte'))
def STEHEN(t): return {'huefte':((1*S(tau*t),0,0),o3),'kopf':((2*S(tau*t),0,10*S(tau*t)),o3),'armR':((0,0,2*S(tau*t)),o3),'armL':((0,0,-2*S(tau*t)),o3)}
def LAUFEN(t): # zieht sich an den Armen voran
    s_,c_=S(tau*t),math.cos(tau*t); return {'huefte':((3*abs(s_),4*s_,8*s_),(0,0,.03*abs(s_))),'kopf':((-5*abs(s_),0,-8*s_),o3),'armR':((-24*s_,0,0),(0,0,.12*max(0,-c_))),'armL':((24*s_,0,0),(0,0,.12*max(0,c_)))}
def HIEB(t): a=e(0,.36,t)-e(.38,.50,t); w=e(.38,.50,t)-e(.72,1,t); return {'huefte':((-9*a+6*w,0,0),(0,-.10*w,0)),'kopf':((-8*a+8*w,0,0),o3),'armR':((-52*a+4*w,0,0),(0,0,.10*a+.05*w)),'armL':((-46*a+4*w,0,0),(0,0,.10*a+.05*w))}
CLIPS=dict(Stehen=(76,STEHEN),Laufen=(32,LAUFEN))
