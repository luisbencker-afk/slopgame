# Eberhart, der erste Burgherr: gebeugter Riese aus schwarzem Eisen, das Gesicht aus dem Helm gekratzt, geborstene Krone, linke Seite vom Holz verschlungen, zerrissener Schattenmantel, Axt vom letzten Baum
# FIGUR=schemen ist derselbe ohne Geweih (erste Phase), siehe schemen.py
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(0,-.66,2.66); HK=3.15
GR,AR=V(-1.62,-.70,1.40),nor(V(-.10,-.10,1)); GL=V(1.50,-.92,1.30)
SR,ER,WR=V(-.92,.04,2.36),V(-1.70,.12,1.92),GR+V(.0,.22,.04); SL,EL,WL=V(.94,.04,2.34),V(1.72,-.02,1.84),GL+V(.0,.20,.12)
def hk(x,y,z): return [(a-b)/HK for a,b in zip((x,y,z),HO)]
KR=[(-.118,.020,-.020,-.165,.020),(-.095,.085,.050,-.150,.026),(-.030,.092,.100,-.105,.024),(.030,.105,.128,-.030,.018),(.105,.060,-.060,-.120,.015)] # Hiebe quer durchs Gesicht: x,z nach x,z, Breite
def helm_(x,y,z): # Topfhelm mit Grat und Backen, darin tiefe Kratzer statt eines Gesichts
    X,Y,W=hk(x,y,z); a=np.abs(X); d=ell(X,Y-.02,W-.030,(.142,.150,.140)); t=cl((.03-W)/.20,0,1); front=np.maximum(np.maximum(a*.90+(Y+.150)*.44-.112+.020*t,-(Y+.176-.10*t)-.40*a*0),np.abs(W+.060)-.120); front=np.maximum(front,a-.128+.045*t); d=su(d,np.maximum(front,Y-.05),.022); d=np.maximum(d,-(W+.175-.30*a+.25*(Y+.15)))
    d=su(d,np.maximum(np.maximum(d-.012,np.abs(W-.052-.22*a)-.020),Y-.10),.006); d=su(d,np.maximum(np.maximum(a-.013,d-.020),-(W-.02)),.006)
    d=ss(d,np.maximum(ell(a-.055,Y+.150,W-.012-.30*(a-.055),(.038,.075,.019)),Y+.03),.005)
    for u,w,p,q,r in KR: d=ss(d,np.maximum(cap(X,Y*.22,W,(u,-.03,w),(p,-.03,q),r*.62,r*.25),Y+.030),.004)
    return d*HK+hammer(x,y,z,.006)
def augen(x,y,z): X,Y,W=hk(x,y,z); a=np.abs(X); return np.minimum(ell(a-.055,Y+.105,W-.012-.30*(a-.055),(.032,.030,.016)),ell(X,Y+.060,W+.01,(.100,.040,.100)) if 0 else 9)*HK
def krone(x,y,z): # geborstener Reif, ungleiche Zacken, zwei abgebrochen
    X,Y,W=lok(x,y,z,(0,-.58,2.96),(0,-.16,1),(0,1,0)); r=np.hypot(X,Y*.96); ph=np.arctan2(X,-Y); d=np.maximum(np.abs(r-.425)-.040,np.abs(W)-.085); d=su(d,np.maximum(np.abs(r-.440)-.045,np.abs(np.abs(W)-.070)-.026),.008); n=9; H=(.56,.30,.62,.14,.50,.44,.12,.60,.34)
    for i in range(n):
        w=(i-4)*2*pi/n; C,S_=s(w),-c(w); u=C*X+S_*Y; q=-S_*X+C*Y; b=np.maximum(np.maximum(np.abs(q)-.105*cl(1-(W-.06)/H[i],.0,1)-(.05 if H[i]<.2 else .004),np.abs(u-.425-.10*cl(W,0,1))-.038),np.maximum(-W,W-(.06+H[i]*(1 if H[i]>.2 else 1.1)+(.05*s(q*50) if H[i]<.2 else 0)))); d=np.minimum(d,b*.85)
    for w in(-.70,0,.70): d=su(d,ell(X-.46*s(w),Y+.46*c(w),W,(.060,.050,.070)),.008)
    return d+narben(x,y,z,12,5,[(-.45,.45),(-1.1,-.4),(2.8,3.4)],.2,.010,.018)
A1=[([(.20,-.46,3.02),(.62,-.22,3.20),(1.10,.10,3.36),(1.46,-.02,3.86)],.155,.120,5,5,.28),([(1.46,-.02,3.86),(1.74,-.12,4.22),(1.62,-.26,4.62),(1.22,-.36,5.04)],.120,.016,5,4,.28),([(.42,-.34,3.12),(.58,-.72,3.16),(.72,-1.04,3.34),(.62,-1.14,3.76)],.095,.013,4,4,.26),([(.80,-.10,3.28),(.72,-.12,3.66),(.80,-.24,3.98),(.58,-.32,4.44)],.100,.013,4,4,.26),([(1.18,.05,3.48),(1.10,-.04,3.88),(1.18,-.18,4.22),(.94,-.28,4.72)],.100,.013,4,4,.26),([(1.52,-.06,3.94),(1.88,-.12,4.00),(2.14,-.22,4.22),(2.16,-.30,4.62)],.090,.013,4,4,.26),([(1.24,.06,3.52),(1.60,-.18,3.46),(1.90,-.40,3.54),(2.02,-.52,3.80)],.084,.013,4,4,.26)]
def geweih(x,y,z): # links ganz, rechts an einer Stange abgebrochen
    R=[([(-p[0],p[1],p[2]) for p in P],*q) for i,(P,*q) in enumerate(A1) if i not in(3,1)]+[([(-.80,-.10,3.28),(-.76,-.10,3.46),(-.82,-.14,3.58),(-.78,-.16,3.70)],.100,.052,4,4,.26),([(-1.46,-.02,3.86),(-1.70,-.12,4.14),(-1.68,-.24,4.40),(-1.42,-.32,4.74)],.120,.016,5,4,.28)]; return np.minimum(wurzel(x,y,z,A1),wurzel(x,y,z,R))
RE=lambda x,y,z:ell(x,y+.02,z-1.86,(.80,.60,.80))
def brust(x,y,z): # schwarzer Harnisch in breiten Lagen, Grat in der Mitte
    a=np.abs(x); e=RE(x,y,z); d=np.maximum(np.maximum(e,z-2.46),1.24-z); d=su(d,np.maximum(np.maximum(e-.075+.9*a*.10,a-.40+.35*(2.3-z)),np.maximum(y,np.abs(z-2.0)-.36)),.02)
    for i in range(4): W=z-1.74+.155*i+.26*a*a-.12*a; d=su(d,np.maximum(np.maximum(np.abs(e-.030)-.046,np.abs(W)-.058),y-.2),.010)
    return d+hammer(x,y,z,.007)+1.2*narben(x,y,z,22,17,[(-.6,.6),(-.8,.0),(1.3,2.4)],.34,.012,.030)
def schulter(x,y,z): # rechte Schulter: gewaltige, eckige Lagen mit Dornen
    m=schulterp(np.where(x<0,x,9),y,z,1.04,2.44,.30,1.84); return m
RL=[([(.62,-.40,2.50),(.92,-.56,2.86),(1.34,-.40,2.78),(1.56,-.16,2.20)],.105,.085,5,5,.30),([(.60,.10,2.56),(.96,.0,3.02),(1.42,.04,2.84),(1.62,.10,2.16)],.120,.090,5,5,.30),([(.62,.44,2.40),(.98,.62,2.80),(1.40,.46,2.66),(1.60,.20,2.10)],.105,.085,5,5,.30),([(.70,-.52,2.10),(1.06,-.62,2.46),(1.40,-.44,2.42),(1.58,-.20,2.02)],.090,.070,5,5,.30),([(.30,-.60,1.50),(.62,-.78,1.80),(.86,-.66,2.20),(1.02,-.30,2.66)],.095,.075,5,5,.30),([(.12,-.62,1.70),(.42,-.82,2.02),(.62,-.62,2.40),(.76,-.10,2.72)],.080,.060,5,5,.30),([(.55,.40,1.60),(.96,.52,2.0),(1.22,.34,2.46),(1.10,-.10,2.74)],.110,.080,5,5,.30),
 ([(1.02,-.30,2.66),(1.30,-.34,2.98),(1.44,-.22,3.22),(1.40,-.30,3.52)],.085,.013,4,4,.26),([(1.10,-.02,2.70),(1.48,.14,2.86),(1.76,.18,3.02),(1.94,.10,3.30)],.090,.013,4,4,.26),([(1.20,.22,2.56),(1.56,.44,2.60),(1.84,.50,2.72),(2.02,.48,2.96)],.080,.013,4,4,.26),([(.95,.20,2.70),(1.04,.36,3.0),(1.0,.44,3.2),(1.12,.42,3.42)],.075,.013,4,4,.26)]
def holzleib(x,y,z): # Wurzeln brechen durch den Harnisch und werden zur linken Schulter
    k=ell(x-1.06,y-.04,z-2.36,(.34,.38,.32))+.05*np.abs(noise(x,y,z,9,6)); return su(wurzel(x,y,z,RL),k,.05)
def holzarm(x,y,z): # linker Arm aus verdrehtem Stamm
    return su(wurzel(x,y,z,[([SL,SL*.6+EL*.4+V(0,.08,.04),EL+V(.02,.08,.06),EL],.250,.205,7,5,.30),([EL,EL*.6+WL*.4,WL*.8+EL*.2,WL],.215,.165,7,4,.30),([EL+V(.05,.10,.0),EL+V(.30,.16,.02),EL+V(.46,.14,.16),EL+V(.50,.08,.38)],.080,.012,4,3,.24),([EL+V(-.02,.14,-.12),EL+V(.16,.30,-.20),EL+V(.32,.36,-.12),EL+V(.40,.34,.08)],.070,.012,4,3,.24)]),klaue(x,y,z,GL,1,1.42,.06),.03)
def armR(x,y,z): return np.minimum(cap(x,y,z,SR,ER,.27,.22),cap(x,y,z,ER,WR,.21,.17))+hammer(x,y,z,.012)
def schiene(x,y,z): return schienen(x,y,z,[(ER,WR)],.235)
def hand(x,y,z): return faustk(x,y,z,GR,AR,1.62)
# Axt: der Schaft ist der Stamm des letzten Baums, samt Wurzeln und Aststümpfen
AU=nor(np.cross(V(0,1,0),AR)); AV=np.cross(AR,AU); aw=lambda X,Y,W:GR+AU*X+AV*Y+AR*W; KW=1.74
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def schaft(x,y,z):
    return wurzel(x,y,z,[([aw(.02,0,-1.30),aw(-.05,.03,-.4),aw(.06,-.03,.9),aw(0,0,2.42)],.115,.100,6,7,.24),([aw(0,0,2.30),aw(.02,.02,2.55),aw(.16,.0,2.74),aw(.12,-.04,3.06)],.095,.012,4,3,.24),([aw(0,0,2.34),aw(-.06,.04,2.58),aw(-.20,.10,2.70),aw(-.26,.10,2.92)],.075,.012,4,3,.24),([aw(.02,0,.62),aw(.16,.0,.76),aw(.26,.02,.84),aw(.28,.02,1.02)],.070,.014,4,3,.24),([aw(0,0,-1.14),aw(-.12,.04,-1.24),aw(-.28,.06,-1.24),aw(-.36,.08,-1.36)],.080,.014,4,3,.24),([aw(0,0,-1.14),aw(.10,-.06,-1.26),aw(.24,-.12,-1.24),aw(.32,-.16,-1.36)],.080,.014,4,3,.24)],60)
BL=[(.04,.36),(.30,.40),(.60,.70),(.86,1.02),(1.06,.62),(1.15,.12),(1.10,-.40),(.92,-.86),(.62,-1.18),(.56,-.70),(.36,-.38),(.04,-.36)]
def blatt(x,y,z): # Bartaxt, breit wie ein Mann, mit Scharten und eingeschlagener Rinne
    X,Y,W=st(x,y,z); u,w=-X,W-KW; k=poly(u,w,BL)
    for p,q,r in((1.16,.36,.075),(1.17,-.16,.055),(1.02,-.66,.085)): k=np.maximum(k,r-np.hypot(u-p,(w-q)*1.2))
    th=.150-.135*step(-.34,-.01,k)-.02*step(.5,1.1,u); d=np.maximum(k,np.abs(Y)-th); d=d+.022*step(.022,.004,np.abs(k+.17))*(u>.18)
    h=poly(u,w,[(.02,.20),(-.30,.30),(-.62,.06),(-.34,-.10),(.02,-.22)]); d=np.minimum(d,np.maximum(h,np.abs(Y)-.105+.14*cl(-u-.1,0,.6))); return d+narben(X,Y,W,20,8,[(-1.1,-.2),(-.16,-.1),(.8,2.6)],.34,.010,.022)
def fassung(x,y,z): # Eisenringe, die das Blatt im Holz halten
    X,Y,W=st(x,y,z); w=W-KW; r=np.hypot(X,Y); d=9
    for w0,h in((.34,.075),(-.34,.075),(0,.10)): d=np.minimum(d,np.maximum(np.abs(np.maximum(np.abs(X),np.abs(Y))*.55+r*.45-.155)-.050,np.abs(w-w0)-h))
    for w0 in(.34,-.34): d=su(d,dorn(X,np.abs(Y),w,(0,.17,w0),(0,.36,w0),.060),.012)
    return d
def guertel(x,y,z): # breiter Gurt mit Schädelschließe
    e=(np.sqrt((x/.76)**2+(y/.62)**2)-1)*.68; W=z-1.26; d=np.maximum(np.abs(e)-.055,np.abs(W)-.125); d=su(d,np.maximum(np.abs(e-.03)-.040,np.abs(np.abs(W)-.100)-.028),.006); return np.minimum(d,totenkopf(x,y,z,(0,-.72,1.30),2.10))
def schluessel(x,y,z): # der Burgschlüssel am Ring
    X,Y,W=lok(x,y,z,V(.50,-.80,.82),(.16,0,1),(0,1,0)); d=np.minimum(np.hypot(np.hypot(X,W-.30)-.105,Y)-.036,cap(X,Y,W,(0,0,.18),(0,0,-.34),.040)); d=np.minimum(d,box(X-.10,Y,W+.27,(.10,.034,.040),.01)); d=np.minimum(d,box(X-.08,Y,W+.14,(.08,.034,.034),.01)); return d
def rock(x,y,z): return rockf(x,y,z,1.28,.12,.62,.40,11,.7,.50,.044)-leder(x,y,z,.005)
def bahn(x,y,z): R=.74+.32*(1.22-z); return np.where(y<0,lappen(x+.10,np.hypot(x,y*1.05)-R,z,.30,1.20,.08,3,.5,((.0,.62,.06),(-.22,.86,.05))),9)*.9
def mantel(x,y,z): #  Schattenmantel, breiter als der ganze Mann, unten in lange Fetzen gerissen
    t=cl((2.86-z)/2.8,0,1.1); yy=.62+.56*t**1.15-(np.abs(x)/2.0)**2*.50; return lappen(x,(y-yy)*.92,z,1.24+.86*t**.8,2.86,-.12,9,1.3,((1.5,1.05,.17),(-1.45,.92,.18),(.15,1.25,.10),(-.55,1.72,.10),(.65,1.85,.09),(1.95,.62,.14),(-1.95,.50,.13),(1.35,1.9,.10)))*.9+9*(z<.02)
def futter(x,y,z): t=cl((2.70-z)/2.4,0,1.1); yy=.54+.50*t**1.15-(np.abs(x)/2.0)**2*.50; return lappen(x,(y-yy)*.92,z,1.06+.62*t,2.70,.06,7,3.1,((.7,.90,.12),(-.72,1.10,.12)))*.9
R_=np.random.RandomState(4)
PE=[straehne(R_,V(.62*s(w),-.40*c(w)+.10-.26*min(c(w),0),2.62),V(s(w),-c(w),-.50),V(s(w)*.4,-c(w)*.4,1),.60+.10*(i%2),.24,.45) for i,w in enumerate(np.linspace(.62,2*pi-.62,17))]+[straehne(R_,V(.46*s(w),-.30*c(w)+.06-.30*min(c(w),0),2.78),V(s(w),-c(w),-.14),V(s(w)*.4,-c(w)*.4,1),.46,.21,.4) for w in np.linspace(.70,2*pi-.70,11)]
def pelz(x,y,z): return np.minimum(zotten(x,y,z,PE),su(np.hypot(np.hypot(x*.80,y-.04)-.40,z-2.52)-.17,cap(x,y,z,(0,.10,2.4),(0,-.34,2.64),.30,.22),.05))
def beine(x,y,z): # Eisenstiefel mit Kniebuckeln
    d=np.full(x.shape,9.,np.float32)
    for sg in(-1,1):
        X=x-sg*.46; g=cap(X,y,z,(0,-.02,1.0),(sg*.06,-.10,.30),.27,.25); g=su(g,np.maximum(ell(X-sg*.07,y+.26,z-.10,(.27,.46,.24)),-9),.05); g=su(g,np.maximum(np.abs(np.hypot(X-sg*.03,y+.06)-.27)-.045,np.abs(z-.44)-.065),.01); g=su(g,ell(X,y+.28,z-.74,(.19,.13,.21)),.02); g=su(g,dorn(X,y,z,(0,-.36,.76),(0,-.62,.86),.075),.02)
        for i in range(3): g=su(g,np.maximum(np.abs(ell(X-sg*.07,y+.26,z-.10,(.27,.46,.24))-.02)-.03,np.abs(y+.24+.15*i-.3*z)-.045),.006)
        d=np.minimum(d,g)
    return np.maximum(d,-z)+hammer(x,y,z,.006)
def ketten(x,y,z): return kettenzug(x,y,z,glieder(bez([(-.86,-.44,2.34),(-.60,-1.06,1.74),(.30,-1.04,1.50),(.62,-.66,1.42)],50),.215),.088,.042)
T={'helm':(helm_,[(-.50,.50),(-1.28,-.08),(2.04,3.20)],.0085,'silber'),'augen':(augen,[(-.30,.30),(-1.12,-.86),(2.58,2.84)],.008,'glut'),'krone':(krone,[(-.60,.60),(-1.20,.04),(2.76,3.72)],.0090,'bronze'),'geweih':(geweih,[(-2.32,2.32),(-1.26,.30),(2.84,5.14)],.0110,'knochen'),
'pelz':(pelz,[(-1.46,1.46),(-1.14,1.30),(1.60,3.0)],.0110,'fell'),'brust':(brust,[(-.96,.96),(-.80,.74),(1.18,2.52)],.0105,'silber'),'schulter':(schulter,[(-2.30,-.36),(-1.0,1.0),(1.70,3.86)],.0110,'silber'),'holzleib':(holzleib,[(.0,2.16),(-1.0,.80),(1.40,3.60)],.0110,'holz'),
'holzarm':(holzarm,[(.66,2.36),(-1.66,.50),(.52,2.66)],.0105,'holz'),'armr':(armR,[(-1.98,-.62),(-.94,.40),(1.20,2.66)],.0115,'dunkel'),'schiene':(schiene,[(-2.24,-1.28),(-1.06,.50),(1.16,2.20)],.0100,'silber'),'hand':(hand,[(-2.02,-1.20),(-1.20,-.24),(1.0,1.80)],.0095,'silber'),
'schaft':(schaft,[(-2.40,-1.10),(-1.40,-.30),(-.02,4.42)],.0105,'eiche'),'blatt':(blatt,[(-3.10,-1.04),(-1.16,-.56),(1.80,4.30)],.0105,'silber'),'fassung':(fassung,[(-2.10,-1.50),(-1.30,-.44),(2.60,3.60)],.0095,'bronze'),
'guertel':(guertel,[(-.90,.90),(-1.10,.76),(.84,1.62)],.0095,'bronze'),'schluessel':(schluessel,[(.30,.86),(-.90,-.70),(.40,1.30)],.0085,'kupfer'),'rock':(rock,[(-1.12,1.12),(-1.08,1.08),(.08,1.32)],.0120,'stoff'),'bahn':(bahn,[(-.52,.32),(-1.24,-.56),(.06,1.24)],.0100,'rot'),
'mantel':(mantel,[(-2.60,2.60),(-.40,1.50),(.0,2.92)],.0130,'rot'),'futter':(futter,[(-1.98,1.98),(-.40,1.40),(.10,2.76)],.0130,'stoff'),'beine':(beine,[(-.92,.92),(-.84,.34),(-.01,1.24)],.0110,'silber'),'ketten':(ketten,[(-1.0,.80),(-1.10,-.40),(1.30,2.48)],.0100,'silber'),
'sockel':(lambda x,y,z:sockel(x/1.55,y/1.55,z),[(-1.8,1.8),(-1.8,1.8),(-.38,.06)],.017,'fels')}
if os.environ.get('FIGUR')=='schemen': T.pop('geweih')
# --- BLENDER ---
AN=dict(helm='kopf',augen='kopf',krone='kopf',geweih='kopf',pelz='rumpf',brust='rumpf',schulter='rumpf',holzleib='rumpf',holzarm='armL',armr='armR',schiene='armR',hand='armR',schaft='armR',blatt='armR',fassung='armR',guertel='huefte',schluessel='huefte',rock='huefte',bahn='huefte',mantel='mantel',futter='mantel',beine='bein',ketten='rumpf')
GEW=dict(helm=1.7,augen=.10,krone=1.1,geweih=2.2,pelz=1.3,brust=1.3,schulter=1.3,holzleib=1.5,holzarm=1.6,armr=.2,schiene=.8,hand=.7,schaft=.8,blatt=1.1,fassung=.5,guertel=.9,schluessel=.2,rock=.8,bahn=.3,mantel=1.0,futter=.4,beine=1.1,ketten=.5)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.20,2.46),'rumpf'),armR=((-.92,.04,2.36),'rumpf'),armL=((.94,.04,2.34),'rumpf'),beinR=((-.46,0,1.04),'huefte'),beinL=((.46,0,1.04),'huefte'),mantel=((0,.52,2.56),'rumpf'))
def HIEB(t): # die Axt über die Schulter heben und fällen
    a=e(0,.46,t)-e(.48,.60,t); w=e(.48,.60,t)-e(.78,1,t)
    return {'huefte':((4*w,0,0),(0,-.08*w,-.05*w)),'rumpf':((-10*a+20*w,0,18*a-24*w),o3),'kopf':((-4*a-6*w,0,-14*a+18*w),o3),'armR':((40*a-52*w,0,8*a-10*w),(0,0,.14*a+.18*w)),'armL':((-14*a+20*w,0,0),o3),'mantel':((4+9*w,0,0),o3)}
CLIPS=dict(Stehen=(96,lambda t:{'rumpf':((2+1.6*S(tau*t),0,1.0*S(tau*t)),(0,0,.018*S(tau*t))),'kopf':((2*S(tau*t),0,7*S(tau*t+1)),o3),'armR':((1.5*S(tau*t+.6),0,0),(0,0,.03)),'armL':((3*S(tau*t+.3),0,2*S(tau*t)),o3),'mantel':((2+2.2*S(tau*t),0,1.2*S(tau*t+.7)),o3)}),Laufen=(54,lambda t:{'huefte':((3,2.6*S(tau*t),5*S(tau*t)),(0,0,.02+.06*abs(S(tau*t)))),'rumpf':((6,-1.6*S(tau*t),-8*S(tau*t)),o3),'kopf':((-6,0,4*S(tau*t)),o3),'beinR':((17*S(tau*t),0,0),(0,0,.06*max(0,math.cos(tau*t)))),'beinL':((-17*S(tau*t),0,0),(0,0,.06*max(0,-math.cos(tau*t)))),'armR':((-5*S(tau*t),0,0),(0,0,.12)),'armL':((9*S(tau*t),0,0),(0,0,.05)),'mantel':((9+4*S(2*tau*t),0,2*S(tau*t)),o3)}))
