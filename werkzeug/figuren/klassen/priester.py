# Aschepriester: hagerer Greis unter hoher, spitzer Kapuze, eiserne Maske, Aschenurne auf dem Rücken; am Krummstab schwingt ein gewaltiges Räucherfass
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(0,-.28,2.16)
GR,AR=V(-1.02,-.56,1.44),nor(V(-.06,-.05,1)); SR,ER,WR=V(-.46,.0,1.86),V(-.98,.10,1.52),GR+V(.02,.16,.02); SL,EL,WL=V(.46,.0,1.86),V(.96,.02,1.56),V(1.06,-.52,1.70); GL=WL+V(.02,-.10,.06)
def maske(x,y,z): # glatte Eisenmaske, Augen und Mund als Schlitze, Tränenspuren
    X,Y,W=x-HO[0],y-HO[1],z-HO[2]; a=np.abs(X); d=ell(X,Y,W,(.25,.27,.35)); d=np.maximum(d,a*.55-Y*.0+W*-.60-.215); d=np.maximum(d,Y-.02); d=su(d,cap(X,Y,W,(0,-.26,.08),(0,-.35,-.09),.030,.045),.03); d=su(d,cap(a,Y,W,(.03,-.27,.105),(.19,-.17,.150),.034,.026),.02)
    d=ss(d,np.maximum(np.maximum(np.abs(W-.035-.25*(a-.1))-.030,np.abs(a-.110)-.068),Y+.10),.008); d=ss(d,np.maximum(np.maximum(np.abs(W+.185)-.018,a-.085),Y+.10),.006)
    for u in(.085,.135): d=ss(d,np.maximum(np.maximum(np.abs(a-u)-.010,np.abs(W+.095)-.075),Y+.10),.004)
    return d+.6*hammer(x,y,z,.006)
def augen(x,y,z): X,Y,W=x-HO[0],y-HO[1],z-HO[2]; a=np.abs(X); return np.maximum(np.maximum(np.abs(W-.035-.25*(a-.1))-.026,np.abs(a-.110)-.064),np.abs(Y+.16)-.045)
def kapuze(x,y,z): # hoch und spitz, nach hinten geknickt
    P=bez([V(0,-.16,1.94),V(0,-.10,2.62),V(.02,-.02,3.05),V(.08,.34,3.56)],40); d,t=tube(x,y,z,P,lambda t:.43*(1-t)**.62+.022); w=np.arctan2(x,-(y+.1)); d=d+.030*np.abs(s(w*4+z*3.2+1.4*s(z*4)))-.02; d=ss(d,ell(x,y+.52,z-2.15,(.285,.40,.43)),.03); d=np.maximum(d,1.84-z); r=np.sqrt((x/.33)**2+((z-2.16)/.47)**2); saum=np.maximum(np.abs((r-1)*.36)-.040,np.maximum(np.abs(y+.40+.25*cl(z-2.2,0,1)*-1)-.075,1.86-z)); return su(d,saum,.03)-leder(x,y,z,.005)
def kragen(x,y,z): # Schulterkragen aus Eisenlagen mit Dornen
    r=np.hypot(x*.86,y*1.05); w=np.arctan2(x,-y); al=2*pi/9; m=np.abs(((w/al)%1)-.5)*2; d=np.full(x.shape,9.,np.float32)
    for i,(h,R) in enumerate(((1.92,.40),(1.78,.54))): W=z-h+.055*m**1.5*-1+.05; d=np.minimum(d,np.maximum(np.maximum(np.abs(r-R-(.30-.1*i)*cl(-(W-.08),-.1,.3))-.030,np.abs(W)-.115),(m-.985)*.3))
    for sg in(-1,1):
        for p,q in((V(sg*.62,.02,1.86),V(sg*.96,.10,2.30)),(V(sg*.52,-.28,1.86),V(sg*.80,-.44,2.16)),(V(sg*.54,.28,1.86),V(sg*.84,.50,2.18))): d=su(d,dorn(x,y,z,p,q,.080),.015)
    return d+hammer(x,y,z,.007)
def robe(x,y,z): return rockf(x,y,z,1.92,.03,.30,.52,12,1.3,.34,.042)-leder(x,y,z,.006)
def unterrock(x,y,z): return rockf(x,y,z,1.2,.02,.36,.34,9,2.8,.05)
def stola(x,y,z): R=.40+.31*(1.9-z); return np.where(y<0,np.minimum(lappen(x-.20,np.hypot(x,y*1.05)-R,z,.105,1.84,.34,2,.5),lappen(x+.20,np.hypot(x,y*1.05)-R,z,.105,1.84,.22,2,1.7)),9)*.9
def mantel(x,y,z): t=cl((1.96-z)/1.8,0,1.1); yy=.32+.52*t**1.2-(np.abs(x)/1.0)**2*.40; return lappen(x,(y-yy)*.92,z,.54+.36*t,1.96,.05,6,2.9,((.42,.80,.11),(-.42,.62,.11),(.10,1.0,.08),(-.2,1.4,.07)))*.9
def aermel(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S0,E,W0 in((SR,ER,WR),(SL,EL,WL)):
        d=np.minimum(d,su(cap(x,y,z,S0,E,.17,.145),cap(x,y,z,E,W0,.14,.13),.05)); u=nor(W0-E); X,Y,W=lok(x,y,z,W0-u*.16,-(u*.55+V(0,0,1.)),(0,1,0)); r=np.hypot(X,Y*1.0); w=np.arctan2(Y,X); R=.13+.20*cl(W/.62,0,1); lo=.66-.16*np.abs(s(w*2.5)); d=su(d,np.maximum(np.maximum((np.abs(r-R+.025*np.abs(s(w*4)))-.036)*.8,-W-.05),(W-lo)*.7),.04)
    return d-leder(x,y,z,.004)
def haende(x,y,z): return np.minimum(faustk(x,y,z,GR,AR,1.02),klaue(x,y,z,GL,1,1.05,-.16))
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
UA=nor(np.cross(V(0,1,0),AR)); VA=np.cross(AR,UA); welt=lambda p:GR+UA*p[0]+VA*p[1]+AR*p[2]
KP=bez([welt((0,0,1.30)),welt((.0,0,1.95)),welt((-.62,-.10,2.05)),welt((-.80,-.14,1.56))],34)
def stab(x,y,z): X,Y,W=st(x,y,z); d=np.maximum(np.hypot(X,Y)-.058-.010*np.abs(s(np.arctan2(Y,X)*2+W*6)),np.maximum(W-1.36,-W-1.40)); e_,t=tube(x,y,z,KP,lambda t:.075-.030*t); return np.minimum(d,e_+.008*np.abs(s(t*40)))
def stabeisen(x,y,z): # Zwinge, Dornen am Krummstab, Kette zum Fass
    X,Y,W=st(x,y,z); d=np.minimum(np.maximum(np.hypot(X,Y)-.105,np.abs(W-1.26)-.11),np.maximum(np.hypot(X,Y)-.095,np.abs(W+1.30)-.12))
    for k,l in((8,.34),(14,.38),(20,.34)): v=nor(np.cross(KP[k+1]-KP[k-1],VA)); v=v if v[2]>0 or k>18 else -v; v=v if (v@(KP[k]-welt((-.36,-.06,1.5))))>0 else -v; d=su(d,dorn(x,y,z,KP[k],KP[k]+v*l,.062),.012)
    return np.minimum(d,kettenzug(x,y,z,glieder([KP[-1]+V(0,0,.04),KP[-1]+V(0,0,-.36)],.13),.056,.027))
FA=KP[-1]+V(0,0,-.86)
def fass(x,y,z): # Räucherfass: Kessel, durchbrochener Turmdeckel
    X,Y,W=x-FA[0],y-FA[1],z-FA[2]; r=np.hypot(X,Y); w=np.arctan2(Y,X); al=2*pi/8; g=r*np.cos((w+al/2)%al-al/2)
    k=dreh(g,W,[(.10,-.34),(.17,-.30),(.13,-.25),(.32,-.10),(.36,.04),(.36,.09),(.0,.09)]); dk=dreh(g,W,[(.0,.12),(.35,.12),(.35,.18),(.27,.26),(.22,.36),(.10,.50),(.05,.62),(.0,.62)]); f=np.maximum(np.abs(((w+.0)/al)%1-.5)*al*np.maximum(r,.05)-.045,np.abs(W-.27)-.070); d=np.minimum(k,ss(dk,np.maximum(f,.12-r),.008)); f2=np.maximum(np.abs(((w+.0)/al)%1-.5)*al*np.maximum(r,.05)-.042,np.abs(W+.03)-.055); d=ss(d,np.maximum(f2,.22-r),.008)
    for i in range(4): q=i*pi/2+pi/4; d=su(d,dorn(X,Y,W,(.34*c(q),.34*s(q),.10),(.50*c(q),.50*s(q),.30),.055),.012)
    return d
def glut(x,y,z): X,Y,W=x-FA[0],y-FA[1],z-FA[2]; return np.minimum(ell(X,Y,W-.10,(.275,.275,.24)),9)+.03*np.abs(noise(x,y,z,12,2))
def urne(x,y,z): # Aschenurne auf dem Rücken
    X,Y,W=lok(x,y,z,(.10,.62,1.36),(.10,.18,1),(0,1,0)); r=np.hypot(X,Y); d=dreh(r,W,[(.18,-.34),(.24,-.30),(.36,-.02),(.38,.16),(.30,.36),(.19,.44),(.18,.52),(.26,.58),(.26,.63),(.0,.63)]); d=ss(d,np.maximum(r-.19,.50-W),.01); w=np.arctan2(Y,X); return d+.014*np.abs(s(w*6))*(np.abs(W-.10)<.16)+.012*step(.04,0,np.abs(noise(x,y,z,7,4)))
def schmuck(x,y,z): # Schädel und Kette am Gürtel
    d=kettenzug(x,y,z,glieder(bez([(-.40,-.40,1.30),(-.18,-.66,1.06),(.20,-.66,1.06),(.42,-.38,1.30)],40),.15),.054,.026)
    for p,k,w in((V(0,-.72,1.02),1.35,0.),(V(-.36,-.62,1.16),1.0,-.5),(V(.38,-.60,1.16),1.0,.5)): d=np.minimum(d,totenkopf(x,y,z,p,k,w))
    return d
T={'maske':(maske,[(-.30,.30),(-.68,-.24),(1.78,2.54)],.0082,'silber'),'augen':(augen,[(-.22,.22),(-.52,-.38),(2.10,2.30)],.008,'glut'),'kapuze':(kapuze,[(-.54,.58),(-.70,.50),(1.80,3.66)],.0098,'stoff'),'kragen':(kragen,[(-1.02,1.02),(-.82,.80),(1.56,2.36)],.0095,'dunkel'),
'robe':(robe,[(-1.02,1.02),(-1.0,1.0),(.0,1.96)],.0112,'fell'),'unterrock':(unterrock,[(-.84,.84),(-.82,.82),(.0,1.24)],.0120,'stoff'),'stola':(stola,[(-.36,.36),(-1.02,-.30),(.18,1.88)],.0092,'rot'),'mantel':(mantel,[(-.96,.96),(-.20,1.0),(.02,2.0)],.0115,'stoff'),'aermel':(aermel,[(-1.44,1.42),(-1.0,.50),(.90,2.08)],.0100,'fell'),
'haende':(haende,[(-1.28,1.62),(-1.26,-.24),(1.16,2.10)],.0085,'haut'),'stab':(stab,[(-2.10,-.86),(-.90,-.36),(.02,3.56)],.0092,'eiche'),'stabeisen':(stabeisen,[(-2.40,-.80),(-.95,-.36),(.0,3.90)],.0088,'dunkel'),'fass':(fass,[(FA[0]-.54,FA[0]+.54),(FA[1]-.54,FA[1]+.54),(FA[2]-.38,FA[2]+.66)],.0085,'bronze'),'glut':(glut,[(FA[0]-.32,FA[0]+.32),(FA[1]-.32,FA[1]+.32),(FA[2]-.18,FA[2]+.38)],.0100,'glut'),
'urne':(urne,[(-.36,.66),(.16,1.16),(.92,2.10)],.0095,'stein'),'schmuck':(schmuck,[(-.56,.58),(-.92,-.32),(.78,1.40)],.0085,'knochen'),'sockel':(lambda x,y,z:sockel(x/1.1,(y+.05)/1.1,z),[(-1.3,1.3),(-1.35,1.25),(-.38,.06)],.014,'fels')}
# --- BLENDER ---
AN=dict(maske='kopf',augen='kopf',kapuze='kopf',kragen='rumpf',robe='huefte',unterrock='huefte',stola='huefte',mantel='mantel',aermel='arm',haende='arm',stab='armR',stabeisen='armR',fass='fass',glut='fass',urne='rumpf',schmuck='huefte')
GEW=dict(maske=1.1,augen=.10,kapuze=1.5,kragen=1.7,robe=1.7,unterrock=.4,stola=.6,mantel=.8,aermel=1.1,haende=1.2,stab=.6,stabeisen=.9,fass=2.0,glut=.25,urne=.9,schmuck=1.0)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.10,1.92),'rumpf'),armR=((-.46,.0,1.86),'rumpf'),armL=((.46,.0,1.86),'rumpf'),mantel=((0,.30,1.92),'rumpf'),fass=((-1.93,-.78,3.0),'armR'))
def STEHEN(t): return {'rumpf':((1.4*S(tau*t),0,1.2*S(tau*t)),o3),'kopf':((3*S(tau*t),0,6*S(tau*t+.8)),o3),'armR':((1.2*S(tau*t+.5),0,0),(0,0,.02)),'armL':((5*S(tau*t+.3),0,4*S(tau*t)),o3),'mantel':((1.5+1.5*S(tau*t),0,0),o3),'fass':((9*S(tau*t+1),7*S(tau*t),0),o3)}
def LAUFEN(t): s_=S(tau*t); return {'huefte':((3,2.5*s_,4*s_),(0,0,.03+.03*S(2*tau*t))),'rumpf':((4,-2*s_,-5*s_),o3),'kopf':((-5,0,4*s_),o3),'armR':((-5*s_,0,0),(0,0,.05)),'armL':((-5+7*s_,0,0),o3),'mantel':((7+3*S(2*tau*t),0,0),o3),'fass':((18*S(tau*t+.8),6*s_,0),o3)}
def HIEB(t): # Stab heben, das Fass nach vorn schleudern
    a=e(0,.40,t)-e(.42,.56,t); w=e(.42,.56,t)-e(.74,1,t); return {'rumpf':((-7*a+11*w,0,12*a-16*w),o3),'kopf':((-5*a+2*w,0,-10*a+12*w),o3),'armR':((22*a-34*w,0,-6*a+8*w),(0,0,.10*a+.10*w)),'armL':((-16*a+22*w,0,-6*a),o3),'mantel':((3+7*w,0,0),o3),'fass':((34*a-70*w,0,0),o3)}
CLIPS=dict(Stehen=(80,STEHEN),Laufen=(40,LAUFEN))
