# Steinwächter: ein Standbild, das aufgestanden ist. Leib aus geborstenen Quadern, von Eisenklammern gehalten, in den Fugen glimmt es; er schwingt eine abgebrochene Säule
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(0,-.34,2.24)
GR,AR=V(-1.10,-.66,1.10),nor(V(-.30,-.20,1)); SR,ER,WR=V(-.78,.0,1.88),V(-1.26,.08,1.46),GR+V(.0,.18,.04)
SL,EL,WL=V(.78,.0,1.88),V(1.24,.04,1.44),V(1.20,-.46,1.02); GL=WL+V(.0,-.16,-.10)
def kopf(x,y,z): # behauener Helm eines Standbilds, die rechte Ecke abgeschlagen
    X,Y,W=x-HO[0],y-HO[1],z-HO[2]; a=np.abs(X); d=box(X,Y,W,(.31,.33,.38),.06); d=np.maximum(d,(a+np.abs(Y))*.72-.375); d=np.maximum(d,(a*.6+W*.8-.375)); d=su(d,np.maximum(np.maximum(np.abs(a-.0)-.055,np.abs(Y+.02)-.38),np.maximum(W-.50,-.30-W)),.015)
    d=su(d,np.maximum(np.abs(W-.085+.10*a)-.050,np.maximum(np.maximum(a-.345,np.abs(Y)-.375),(a+np.abs(Y))*.72-.415)),.012); d=ss(d,np.maximum(np.maximum(np.abs(W+.035-.22*a)-.036,np.abs(a-.165)-.115),Y+.16),.010)
    for i in range(3): d=ss(d,np.maximum(np.maximum(np.abs(a-.085-.07*i)-.016,np.abs(W+.235)-.085),Y+.16),.006)
    d=ss(d,quader(X,Y,W,V(.34,-.10,.36),(.17,.22,.16),(.5,.3,1),seed=3),.01); return d+.014*np.abs(noise(x,y,z,9,2))+.014*step(.05,.0,np.abs(noise(x,y,z,6,9)))
def augen(x,y,z): X,Y,W=x-HO[0],y-HO[1],z-HO[2]; a=np.abs(X); return np.maximum(np.maximum(np.abs(W+.035-.22*a)-.026,np.abs(a-.165)-.100),np.abs(Y+.20)-.045)
QU=[(V(-.02,-.02,1.62),(.52,.40,.40),(.03,-.05,1),1),(V(-.30,-.30,1.72),(.27,.19,.28),(-.12,-.15,1),2),(V(.29,-.30,1.70),(.27,.19,.30),(.10,-.12,1),3),(V(.0,.30,1.74),(.44,.20,.36),(0,.12,1),4),(V(-.02,-.10,1.16),(.40,.32,.15),(-.06,.03,1),5),(V(.0,-.04,.98),(.46,.36,.10),(.02,0,1),6)]
def rumpf(x,y,z): return np.minimum.reduce([quader(x,y,z,p,b,ax,seed=k,riss=.034) for p,b,ax,k in QU])
SCH=[(V(-.96,.0,2.06),(.32,.38,.17),(-.42,0,1),7),(V(-1.16,-.02,1.82),(.24,.34,.13),(-.80,0,1),8),(V(.96,.0,2.06),(.34,.40,.19),(.38,.05,1),9),(V(1.20,.0,1.80),(.23,.34,.13),(.85,0,1),10),(V(1.02,.06,2.34),(.15,.20,.14),(.2,.2,1),11)]
def schultern(x,y,z):
    d=np.minimum.reduce([quader(x,y,z,p,b,ax,seed=k,riss=.034) for p,b,ax,k in SCH])
    for p,q,r in((V(-.86,.08,2.16),V(-1.06,.16,2.62),.13),(V(-1.14,.0,2.0),V(-1.50,.04,2.34),.11),(V(1.22,.05,1.98),V(1.52,.10,2.30),.11)): d=np.minimum(d,np.maximum(cap(x,y,z,p,q,r,.03),quader(x,y,z,(p+q)/2,(r*1.05,r*.9,np.linalg.norm(q-p)/2+.02),q-p,seed=int(r*100))))
    return d
def glut(x,y,z): # Glimmen in den Fugen
    return np.minimum.reduce([box(x,y+.02,z-1.60,(.49,.39,.36),.05),box(x,y+.06,z-1.10,(.36,.30,.24),.05),cap(np.abs(x),y,z,(.60,0,1.86),(1.0,.0,1.80),.17,.17)])+.03*np.abs(noise(x,y,z,6,3))
def arme(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S0,E,W0,k in((SR,ER,WR,12),(SL,EL,WL,14)): d=np.minimum(d,np.minimum(quader(x,y,z,(S0+E)/2,(.17,.18,np.linalg.norm(E-S0)/2+.02),E-S0,seed=k),quader(x,y,z,E+(W0-E)*.5,(.20,.20,np.linalg.norm(W0-E)/2+.03),W0-E,seed=k+1)))
    return d
def faeuste(x,y,z): # kantige Steinfäuste
    d=np.full(x.shape,9.,np.float32)
    for G,ax,k in((GR,AR,16),(GL,nor(V(.1,-.25,1)),17)):
        X,Y,W=lok(x,y,z,G,ax,(0,1,0)); d=np.minimum(d,np.maximum(box(X,Y-.02,W,(.21,.23,.22),.04),-.12-W*0-.25)+.0)
        for i in range(4): d=np.minimum(d,box(X-.02,Y+.19,W-.165+.110*i,(.19,.075,.046),.02))
        d=np.minimum(d,box(X-.18*np.sign(-G[0]),Y+.10,W-.19,(.07,.14,.06),.02))
    return d+.012*np.abs(noise(x,y,z,12,6))
BE=((-1,V(-.32,.02,.94),V(-.42,-.12,.52),V(-.46,-.08,.0)),(1,V(.32,.02,.94),V(.42,-.06,.52),V(.48,.02,.0)))
def beine(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i,(sg,H,K,F_) in enumerate(BE): d=np.minimum.reduce([d,quader(x,y,z,(H+K)/2,(.22,.23,.25),H-K,seed=20+i),quader(x,y,z,V(K[0]+.01*sg,K[1]-.08,K[2]+.03),(.18,.15,.14),(0,-.15,1),seed=22+i),quader(x,y,z,(K+F_)/2+V(0,.02,.05),(.21,.22,.20),K-F_,seed=24+i),quader(x,y,z,F_+V(0,-.12,.095),(.25,.35,.12),(0,.02,1),seed=26+i)])
    return np.maximum(d,-z)
def klammern(x,y,z): # rostige Eisenklammern und Reifen
    d=np.full(x.shape,9.,np.float32); b=np.maximum(np.abs(x)-.47,np.abs(y+.06)-.40); r=np.maximum(b,(np.abs(x)+np.abs(y+.06))*.72-.55); d=np.minimum(d,np.maximum(np.abs(r-.03)-.045,np.abs(z-1.10)-.075)); d=su(d,np.maximum(np.abs(r-.05)-.045,np.abs(np.abs(z-1.10)-.062)-.020),.006)
    for u,w,t in((-.02,1.78,.5),(.02,1.50,-.35),(.34,1.94,.2)): U,W=rot(x-u,z-w,t); d=np.minimum(d,np.maximum(np.maximum(np.abs(W)-.050,np.abs(U)-.20),np.abs(y+.53)-.055)); d=np.minimum(d,np.maximum(np.maximum(np.abs(W)-.075,np.abs(np.abs(U)-.19)-.055),np.abs(y+.50)-.11))
    for E,W0 in((ER,WR),(EL,WL)): X,Y,W=lok(x,y,z,E+(W0-E)*.62,W0-E,(0,1,.1)); q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); d=np.minimum(d,np.maximum(np.abs(q-.225)-.040,np.abs(W)-.075))
    return d+hammer(x,y,z,.008)
def lendentuch(x,y,z): R=.44+.10*(1.0-z); return np.where(y<0,lappen(x,-y-R,z,.25,1.04,.24,3,.5,((.08,.62,.05),(-.12,.44,.05))),9)*.9
def ketten(x,y,z): return kettenzug(x,y,z,glieder(bez([(-.74,-.40,2.02),(-.40,-.80,1.46),(.40,-.78,1.40),(.74,-.42,2.0)],50),.18),.068,.032)
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def saeule(x,y,z): # gekehlter Schaft, oben das Kapitell, unten abgebrochen
    X,Y,W=st(x,y,z); r=np.hypot(X,Y); w=np.arctan2(Y,X); al=2*pi/10; k=np.abs(((w/al)%1)-.5)*2; R=.150+.055*step(.0,.55,W); sch=np.maximum(r-R+.032*(1-k**2)*step(.22,.36,W),np.maximum(W-1.36,-W-.62-.10*s(w*2+1)-.05*s(w*5)))
    for w0,h,q in((1.30,.060,.275),(1.42,.075,.330)): sch=np.minimum(sch,np.maximum(r-q,np.abs(W-w0)-h)*.95)
    kap=box(X,Y,W-1.66,(.44,.36,.19),.03); kap=np.maximum(kap,(np.abs(X)/.44+np.abs(Y)/.36+np.abs(W-1.66)/.19-2.45)*.13); kap=ss(kap,quader(X,Y,W,V(.42,-.30,1.86),(.20,.22,.16),(.4,.2,1),seed=31),.01)
    for sg in(-1,1): e_=np.hypot(X-sg*.40,W-1.56); kap=su(kap,np.maximum(np.maximum(e_-.185,np.abs(Y)-.37),-9)-.02*np.abs(s(e_*34)),.02)
    kap=np.minimum(kap,box(X,Y,W-1.90,(.50,.42,.07),.02)); d=np.minimum(sch,kap); return d+.016*np.abs(noise(x,y,z,9,6))+.012*step(.05,.0,np.abs(noise(x,y,z,6,8)))
def reifen(x,y,z): # Eisenbänder am Schaft, Dornen am Kapitell
    X,Y,W=st(x,y,z); r=np.hypot(X,Y); d=9.
    for w0 in(.34,1.02): d=np.minimum(d,np.maximum(np.abs(r-.215)-.045,np.abs(W-w0)-.065))
    for u in(-.26,.0,.26): d=np.minimum(d,dorn(X,np.abs(Y),W,(u,.36,1.70),(u,.80,1.74),.085))
    return d+hammer(x,y,z,.006)
R_=np.random.RandomState(6); MO=[straehne(R_,p,V(.15*(-1)**i,-.12,-1),V(0,-1,.2),l,.20,.03) for i,(p,l) in enumerate([(V(-1.0,-.34,2.02),.46),(V(-.80,-.36,1.98),.34),(V(1.08,-.38,1.98),.50),(V(.88,-.40,2.06),.36),(V(1.30,-.24,1.72),.44),(V(.22,.16,2.62),.40),(V(1.24,.30,1.94),.6),(V(-.9,.36,2.1),.6)])]
def moos(x,y,z): return zotten(x,y,z,MO)
T={'kopf':(kopf,[(-.42,.42),(-.80,.14),(1.80,2.80)],.0085,'stein'),'augen':(augen,[(-.30,.30),(-.62,-.46),(2.12,2.32)],.008,'glut'),'rumpf':(rumpf,[(-.66,.66),(-.58,.56),(.84,2.12)],.0105,'stein'),'schultern':(schultern,[(-1.62,1.62),(-.48,.50),(1.52,2.76)],.0105,'stein'),'glut':(glut,[(-1.20,1.20),(-.46,.44),(.80,2.06)],.0125,'glut'),
'arme':(arme,[(-1.56,1.56),(-.80,.36),(.80,2.12)],.0105,'stein'),'faeuste':(faeuste,[(-1.50,1.56),(-1.06,-.32),(.60,1.44)],.0095,'stein'),'beine':(beine,[(-.80,.80),(-.60,.42),(-.01,1.12)],.0105,'stein'),'klammern':(klammern,[(-1.52,1.52),(-.80,.42),(.96,2.10)],.0090,'dunkel'),'lendentuch':(lendentuch,[(-.32,.32),(-.72,-.36),(.22,1.08)],.0095,'rot'),
'ketten':(ketten,[(-.84,.84),(-.80,-.30),(1.40,2.12)],.0090,'silber'),'saeule':(saeule,[(-2.40,-.70),(-1.70,-.06),(.44,3.24)],.0110,'stein'),'reifen':(reifen,[(-2.10,-.80),(-1.80,.10),(1.30,3.10)],.0095,'dunkel'),'moos':(moos,[(-1.30,1.60),(-.80,.70),(1.0,2.74)],.0100,'gruen'),'sockel':(lambda x,y,z:sockel(x/1.1,(y+.05)/1.1,z),[(-1.3,1.3),(-1.35,1.25),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',rumpf='rumpf',schultern='rumpf',glut='rumpf',arme='arm',faeuste='arm',beine='bein',klammern='rumpf',lendentuch='huefte',ketten='rumpf',saeule='armR',reifen='armR',moos='rumpf')
GEW=dict(kopf=1.5,augen=.10,rumpf=1.4,schultern=1.4,glut=.45,arme=1.0,faeuste=1.1,beine=1.4,klammern=1.1,lendentuch=.35,ketten=.8,saeule=2.0,reifen=.6,moos=.7)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.16,1.98),'rumpf'),armR=((-.78,.0,1.88),'rumpf'),armL=((.78,.0,1.88),'rumpf'),beinR=((-.32,.02,.94),'huefte'),beinL=((.32,.02,.94),'huefte'))
def STEHEN(t): return {'rumpf':((.8*S(tau*t),0,.8*S(tau*t)),o3),'kopf':((0,0,8*S(tau*t)),o3),'armR':((1*S(tau*t+.5),0,0),(0,0,.02)),'armL':((1.5*S(tau*t),0,0),o3)}
def LAUFEN(t): # stampfend, starr
    s_,c_=S(tau*t),math.cos(tau*t); return {'huefte':((2,5*s_,4*s_),(0,0,.01+.06*abs(s_))),'rumpf':((3,-6*s_,-7*s_),o3),'kopf':((-3,2*s_,4*s_),o3),'beinR':((19*s_,0,0),(0,0,.02+.10*max(0,c_))),'beinL':((-19*s_,0,0),(0,0,.02+.10*max(0,-c_))),'armR':((-6*s_,0,0),(0,0,.08)),'armL':((12*s_,0,0),o3)}
def HIEB(t):
    a=e(0,.44,t)-e(.46,.57,t); w=e(.46,.57,t)-e(.78,1,t); return {'huefte':((3*w,0,10*a-12*w),(0,-.06*w,0)),'rumpf':((-9*a+15*w,0,18*a-24*w),o3),'kopf':((-3*a-6*w,0,-14*a+18*w),o3),'armR':((38*a-50*w,0,-8*a+12*w),(0,0,.12*a+.14*w)),'armL':((-10*a+16*w,0,0),o3)}
CLIPS=dict(Stehen=(80,STEHEN),Laufen=(44,LAUFEN))
