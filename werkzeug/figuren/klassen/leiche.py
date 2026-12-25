# Moorleiche: aufgedunsener Toter aus dem Moor, mit Pfählen durchbohrt und verschnürt, schwingt einen ausgerissenen Wurzelstock; ein Mühlstein hängt am Hals
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(-.04,-.50,2.14); HK=2.45
GR,AR=V(-1.06,-.60,1.12),nor(V(-.34,-.34,1)); SR,ER,WR=V(-.62,-.02,1.84),V(-1.16,.06,1.42),GR+V(.0,.14,.02)
SL,EL,WL=V(.60,-.02,1.80),V(1.02,-.14,1.40),V(1.10,-.62,1.28); GL=WL+V(.02,-.14,.0)
BE=((-1,V(-.28,.06,.96),V(-.38,-.18,.54),V(-.42,-.12,.0)),(1,V(.28,.06,.96),V(.40,-.16,.56),V(.46,.06,.0)))
def haut_(x,y,z,k=.03): return k*step(.075,.0,np.abs(noise(x,y,z,7,11)))+k*.7*step(.05,.0,np.abs(noise(x,y,z,13,12)))-.030*noise(x,y,z,15,13)
def kopf(x,y,z): # lederner Schädel, schiefer Kiefer
    X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; X,W=rot(X,W,-.16); a=np.abs(X); d=ell(X,Y-.02,W-.040,(.122,.130,.122)); d=su(d,cap(a,Y,W,(.0,-.118,.040),(.100,-.078,.072),.032,.026),.012); d=su(d,cap(a,Y,W,(.036,-.095,-.050),(.100,-.045,-.020),.032,.024),.014)
    d=su(d,box(X,Y+.075,W+.062,(.050,.036,.042),.016),.02); d=ss(d,ell(a-.052,Y+.122,W-.008,(.040,.058,.031)),.006); d=ss(d,np.maximum(np.maximum(a-.020+.35*(W+.05),np.abs(W+.042)-.022),Y+.07),.005)
    Xk=X-.022; k=su(cap(np.abs(Xk),Y,W,(.080,-.010,-.070),(.042,-.085,-.205),.028,.028),cap(np.abs(Xk),Y,W,(.042,-.085,-.205),(.0,-.100,-.212),.028,.030),.012); d=np.minimum(d,k); zo=np.maximum(np.maximum(np.abs(((X/.024)%1)-.5)*.024-.0075,np.abs(W+.112)-.022),np.maximum(a-.046,np.abs(Y+.100)-.013)); zu_=np.maximum(np.maximum(np.abs(((Xk/.024)%1)-.5)*.024-.0075,np.abs(W+.172)-.020),np.maximum(np.abs(Xk)-.044,np.abs(Y+.104)-.013)); d=np.minimum(d,np.minimum(zo,zu_))*HK
    return su(d,cap(x,y,z,(0,-.08,1.84),(0,-.34,2.08),.19,.17),.05)+.45*haut_(x,y,z)
def augen(x,y,z): X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; X,W=rot(X,W,-.16); a=np.abs(X); return ell(a-.050,Y+.082,W-.004,(.022,.020,.017))*HK
def rumpf(x,y,z): # Blähbauch, links aufgerissen
    d=ell(x,y+.02,z-1.60,(.60,.42,.48)); d=su(d,ell(x+.02,y+.14,z-1.20,(.56,.52,.42)),.12); d=ss(d,ell(x-.30,y+.46,z-1.36,(.24,.24,.30)),.03); return d+haut_(x,y,z)
def rippen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i in range(4): h=1.60-.14*i; P=bez([V(.05,-.46-.02*i,h),V(.34,-.62-.02*i,h-.04),V(.62,-.28,h+.08)],8); 
    for i in range(4):
        h=1.60-.14*i; P=bez([V(.04,-.40-.03*i,h-.02),V(.34,-.66-.02*i,h-.10),V(.64,-.20,h+.08)],9)
        for p,q in zip(P,P[1:]): d=np.minimum(d,cap(x,y,z,p,q,.042))
    return d
PF=[(V(.30,.10,1.50),V(.64,.34,2.98),.085),(V(-.26,.10,1.60),V(-.60,.56,2.86),.080),(V(-.10,.20,1.40),V(.14,.96,2.50),.075)]
def pfaehle(x,y,z): # angespitzte Pfähle, mit denen man ihn versenkt hat
    d=np.full(x.shape,9.,np.float32)
    for i,(p,q,r) in enumerate(PF): X,Y,W=lok(x,y,z,p,q-p,(0,1,.1)); n=np.linalg.norm(q-p); al=pi/3; g=np.hypot(X,Y)*np.cos((np.arctan2(Y,X)+i)%al-al/2); d=np.minimum(d,np.maximum(np.maximum(g-r*cl((n-W)/.34,0,1)-.010*s(W*17+i)*(W<n-.34),W-n+.03),-W))
    return np.minimum(d,np.minimum(cap(x,y,z,(-.24,-.30,1.70),(-.36,-.98,1.86),.075,.050),9))
def seile(x,y,z): # Stricke um Leib und Arme
    d=np.full(x.shape,9.,np.float32); b=np.minimum(ell(x,y+.02,z-1.60,(.60,.42,.48)),ell(x+.02,y+.14,z-1.20,(.56,.52,.42)))
    for q in(z-1.06-.10*x,z-1.30+.42*x,z-1.52-.55*x): d=np.minimum(d,np.hypot(b-.02,q)-.048-.010*np.abs(s((x*1.2+y)*34+q*40)))
    P=glieder(bez([(-.30,-.46,1.96),(-.24,-.70,1.50),(-.06,-.74,1.14)],20),.1); 
    for p,q in zip(P,P[1:]): d=np.minimum(d,cap(x,y,z,p,q,.042))
    return d
def stein(x,y,z): # Mühlstein als Gewicht
    X,Y,W=lok(x,y,z,(-.06,-.78,.92),(.10,-1,.12),(0,0,1)); r=np.hypot(X,Y); d=np.maximum(np.maximum(r-.34,.085-r),np.abs(W)-.095); w=np.arctan2(Y,X); d=d+.020*step(.03,0,np.abs(ring(w,8,np.maximum(r,.1))))*(r>.11); return np.maximum(d,.0-np.hypot(X-.32,Y-.18)+.13)+.016*np.abs(noise(x,y,z,10,2))
def arme(x,y,z): return np.minimum.reduce([su(cap(x,y,z,SR,ER,.215,.155),cap(x,y,z,ER,WR,.155,.120),.04),su(cap(x,y,z,SL,EL,.205,.145),cap(x,y,z,EL,WL,.145,.110),.04)])+haut_(x,y,z,.026)
def haende(x,y,z): return np.minimum(faustk(x,y,z,GR,AR,1.12),klaue(x,y,z,GL,1,1.08,.0))
def beine(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for sg,H,K,F_ in BE:
        d=np.minimum(d,su(cap(x,y,z,H,K,.22,.165),cap(x,y,z,K,F_+V(0,0,.12),.165,.125),.05)); d=su(d,box(x-F_[0],y-F_[1]+.10,z-.075,(.13,.22,.085),.05),.05)
        for i in(-1,0,1): d=su(d,cap(x,y,z,F_+V(i*.085,-.28,.07),F_+V(i*.12,-.44,.05),.055,.030),.02)
    return np.maximum(d+haut_(x,y,z,.026),-z)
def rock(x,y,z): return rockf(x,y,z,1.04,.34,.50,.22,9,1.7,.75,.044)-leder(x,y,z,.006)
def kappe(x,y,z): # Reste eines Eisenkragens und Schulterblech
    a=np.hypot(x,(y+.12)*1.12); d=np.maximum(np.abs(a-.30-.10*cl((1.98-z)/.2,0,1))-.045,np.abs(z-1.95)-.075); X,Y,W=lok(x,y,z,SR+V(-.10,.0,.02),(-.62,-.05,1),(0,1,0))
    for i in range(3): e=ell(X,Y,W+.13*i,(.33+.03*i,.34+.03*i,.28)); d=np.minimum(d,np.maximum(np.abs(e)-.035,np.maximum(.02-W-.13*i,W+.13*i-.40)))
    for q in(-.16,.0,.16): d=su(d,dorn(X,Y,W,(0,q,.22),(0,q*1.7,.56),.062),.012)
    return d+hammer(x,y,z,.010)+1.4*narben(x,y,z,12,4,[(-1.1,-.4),(-.4,.3),(1.6,2.2)],.25,.014,.035)
R_=np.random.RandomState(12)
TA=[straehne(R_,V(HO[0]+.24*s(w),HO[1]+.06-.18*c(w),2.46-.05*(i%2)),V(.5*s(w),-.4*c(w),-1),V(s(w),-c(w),.2),.62+.22*(i%3),.18,.10) for i,w in enumerate(np.linspace(.75,2*pi-.75,11))]+[straehne(R_,p,V(.1*(-1)**i,-.25,-1),V(0,-1,.2),l,.19,.05) for i,(p,l) in enumerate([(V(.62,-.12,1.94),.80),(V(.40,-.30,1.96),.60),(V(.86,-.08,1.66),.62),(V(-1.04,.02,1.54),.62),(V(1.02,-.36,1.36),.50),(V(-.36,-.36,1.06),.50),(V(.40,-.44,1.00),.56),(V(.02,.42,1.80),1.0),(V(.34,.40,1.80),1.1),(V(-.34,.38,1.78),.9)])]
def tang(x,y,z): return zotten(x,y,z,TA)
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
UA=nor(np.cross(V(0,1,0),AR)); VA=np.cross(AR,UA); welt=lambda p:GR+UA*p[0]+VA*p[1]+AR*p[2]
def keule(x,y,z): # Mooreiche: Stiel, der in ein Wurzelgeflecht ausläuft
    X,Y,W=st(x,y,z); L=[([V(0,0,-.62),V(.03,.02,.2),V(-.02,.0,.9),V(0,0,1.42)],.085,.20,5,5,.26)]; R=np.random.RandomState(3)
    for i in range(9): w=i*2*pi/9+.3; q=V(c(w),s(w),0); p=V(-s(w),c(w),0)*(.30*(-1)**i); l=.12+.12*(i%3); h=1.22+.12*(i%3); L.append(([V(0,0,h-.20)+q*.05,V(0,0,h+.10)+q*.42,V(0,0,h-.10+.42*(i%2))+q*(.52+l)+p,V(0,0,h+.36-.70*(i%2==0))+q*(.42+l)+p*1.7],.150,.024,4,3,.26))
    L=[([welt(p) for p in P],*q) for P,*q in L]; return su(wurzel(x,y,z,L,m=28),ell(X,Y,W-1.34,(.24,.24,.34))+.10*np.abs(noise(x,y,z,8,5))-.02*np.abs(s(np.arctan2(Y,X)*4+W*7)),.06)
def schaedelg(x,y,z): X,Y,W=st(x,y,z); return np.minimum(totenkopf(x,y,z,GR+AR*1.36+V(.02,-.36,.02),1.55,.3),kettenzug(x,y,z,glieder([welt((c(w)*.19,s(w)*.19,.62+.03*w)) for w in np.linspace(0,9,40)],.15),.055,.028))
T={'kopf':(kopf,[(-.44,.40),(-.92,.14),(1.54,2.52)],.0085,'moor'),'augen':(augen,[(-.26,.18),(-.78,-.62),(2.06,2.24)],.008,'glut'),'rumpf':(rumpf,[(-.70,.66),(-.74,.50),(.72,2.12)],.0105,'moor'),'rippen':(rippen,[(.0,.72),(-.64,-.10),(1.0,1.78)],.0085,'knochen'),
'pfaehle':(pfaehle,[(-.74,.78),(-1.06,1.06),(1.30,3.04)],.0090,'eiche'),'seile':(seile,[(-.76,.74),(-.86,.56),(.80,2.04)],.0090,'stroh'),'stein':(stein,[(-.46,.36),(-.96,-.60),(.52,1.32)],.0090,'stein'),'arme':(arme,[(-1.40,1.30),(-.80,.32),(.96,2.10)],.0100,'moor'),'haende':(haende,[(-1.36,1.70),(-1.36,-.30),(.66,1.52)],.0085,'moor'),
'beine':(beine,[(-.68,.72),(-.70,.34),(-.01,1.22)],.0105,'moor'),'rock':(rock,[(-.82,.82),(-.80,.80),(.28,1.08)],.0110,'stoff'),'kappe':(kappe,[(-1.36,.50),(-.62,.44),(1.44,2.54)],.0095,'dunkel'),'tang':(tang,[(-1.30,1.40),(-1.10,.80),(.30,2.62)],.0100,'gruen'),
'keule':(keule,[(-2.60,-.60),(-2.10,.0),(.40,3.20)],.0105,'holz'),'schaedelg':(schaedelg,[(-1.90,-1.0),(-1.66,-.50),(1.60,2.70)],.0088,'knochen'),'sockel':(lambda x,y,z:sockel(x/1.1,(y+.05)/1.1,z),[(-1.3,1.3),(-1.3,1.3),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',rumpf='rumpf',rippen='rumpf',pfaehle='rumpf',seile='rumpf',stein='huefte',arme='arm',haende='arm',beine='bein',rock='huefte',kappe='rumpf',tang='rumpf',keule='armR',schaedelg='armR')
GEW=dict(kopf=1.7,augen=.08,rumpf=1.5,rippen=.5,pfaehle=.6,seile=.6,stein=.5,arme=1.1,haende=1.4,beine=1.3,rock=.8,kappe=1.0,tang=1.7,keule=1.9,schaedelg=.7)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.26,2.0),'rumpf'),armR=((-.62,-.02,1.84),'rumpf'),armL=((.60,-.02,1.80),'rumpf'),beinR=((-.28,.06,.96),'huefte'),beinL=((.28,.06,.96),'huefte'))
def STEHEN(t): return {'rumpf':((2*S(tau*t),2*S(tau*t+1),1.5*S(tau*t)),o3),'kopf':((-3*S(tau*t),6*S(tau*t+.6),5*S(tau*t)),o3),'armR':((2*S(tau*t+.5),0,0),(0,0,.02)),'armL':((5*S(tau*t+.3),0,5*S(tau*t)),o3)}
def LAUFEN(t): # torkelnd, ein Bein schleift
    s_,c_=S(tau*t),math.cos(tau*t); return {'huefte':((4,8*s_,6*s_),(0,0,.02+.05*abs(s_))),'rumpf':((7+3*c_,-10*s_,-7*s_),o3),'kopf':((-8,9*s_,6*s_),o3),'beinR':((18*s_,0,0),(0,0,.02+.08*max(0,c_))),'beinL':((-14*s_,0,0),(0,0,.02+.05*max(0,-c_))),'armR':((-7*s_,0,0),(0,0,.06)),'armL':((-16+9*s_,0,5*s_),o3)}
def HIEB(t):
    a=e(0,.38,t)-e(.40,.54,t); w=e(.40,.54,t)-e(.74,1,t); return {'huefte':((3*w,0,12*a-14*w),(0,-.06*w,0)),'rumpf':((-10*a+15*w,0,18*a-24*w),o3),'kopf':((-6*a-4*w,0,-14*a+18*w),o3),'armR':((34*a-46*w,0,-10*a+12*w),(0,0,.12*a+.12*w)),'armL':((-20*a+22*w,0,-8*a),o3)}
CLIPS=dict(Stehen=(76,STEHEN),Laufen=(40,LAUFEN))
