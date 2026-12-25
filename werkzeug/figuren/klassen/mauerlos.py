# Der König ohne Mauern: gefallener Herrscher, dessen Rüstung aus den Trümmern seiner Burg gewachsen ist. Zinnenkrone, Turmstumpf auf der Schulter, Abrissglocke an der Kette
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
HO=V(0,-.40,2.70); HK=2.35
GR,AR=V(-1.62,-.62,1.36),nor(V(-.30,-.20,1)); GL=V(1.46,-.78,1.50)
SR,ER,WR=V(-.86,.02,2.24),V(-1.62,.14,1.86),GR+V(.0,.20,.04); SL,EL,WL=V(.86,.02,2.24),V(1.60,.10,1.86),GL+V(.0,.18,.06)
def kopf(x,y,z):
    X,Y,W=[(a-b)/HK for a,b in zip((x,y,z),HO)]; a=np.abs(X); d=ell(X,Y-.02,W-.040,(.118,.122,.105)); d=su(d,cap(a,Y,W,(.0,-.118,.030),(.100,-.078,.058),.030,.024),.010); d=su(d,cap(a,Y,W,(.032,-.095,-.048),(.100,-.045,-.020),.030,.022),.012); d=su(d,box(X,Y+.075,W+.058,(.048,.036,.040),.014),.016)
    d=ss(d,ell(a-.048,Y+.118,W-.006,(.036,.055,.025)),.005); d=ss(d,np.maximum(np.maximum(a-.020+.35*(W+.05),np.abs(W+.040)-.022),Y+.07),.004); return d*HK
def augen(x,y,z): a=np.abs(x-HO[0])/HK; w=(z-HO[2])/HK-.002; return np.maximum(ell(a-.046,(y-HO[1])/HK+.076,w,(.023,.020,.016)),w-.20*(a-.046)-.004)*HK
R_=np.random.RandomState(9)
BA=[straehne(R_,V(.21*s(w),-.40-.24*c(w),2.56-.02*abs(i-4)),V(.18*s(w),-.30,-1),V(s(w),-c(w),0),.82-.09*abs(i-4),.18,.02) for i,w in enumerate(np.linspace(-1.25,1.25,9))]
def bart(x,y,z): return zotten(x,y,z,BA)
def krone(x,y,z): # ein Turmkranz mit Zinnen als Krone
    X,Y,W=lok(x,y,z,(0,-.32,2.98),(0,-.10,1),(0,1,0)); r=np.hypot(X,Y); ph=np.arctan2(X,-Y); al=2*pi/12; g=r*np.cos((ph+al/2)%al-al/2); d=np.maximum(np.maximum(g-.395,.300-g),np.abs(W-.06)-.17); d=np.minimum(d,np.maximum(np.maximum(g-.440,.300-g),np.abs(W-.17)-.055)); n=7; q=np.abs(((ph/(2*pi)*n)%1)-.5); h=.44+.10*np.floor(((ph/(2*pi)*n)%n)*1.7%2)-.16*((ph>1.7)&(ph<2.6))
    d=np.minimum(d,np.maximum(np.maximum(g-.440,.315-g),np.maximum(np.abs(W-.30)-(h-.24),(q-.29)*.40))); fu=np.minimum(np.abs(((W+.02)/.115)%1-.5)*.115,ring(ph+.26*np.floor((W+.02)/.115),12,.42).__abs__()); return d+.018*step(.020,.004,fu)*(W<.13)+.014*np.abs(noise(x,y,z,10,3))+narben(x,y,z,14,5,[(-.45,.45),(-.8,.1),(2.8,3.4)],.25,.012,.03)
def mauer(X,Y,W,b,h,seed): # Mauerwerk im Verband auf einem Grundkörper
    k=np.floor(W/h); u=X+(k%2)*b/2; f=np.minimum(np.abs((u/b)%1-.5)*b,np.abs((W/h)%1-.5)*h); v=Y+(k%2)*b/2; return .022*step(.026,.006,np.minimum(np.abs((W/h)%1)*h,np.minimum(np.abs((u/b)%1)*b,99)))+.012*np.abs(noise(X,Y,W,8,seed))
def turm(x,y,z): # Turmstumpf auf der linken Schulter, aufgebrochen, mit Schießscharten
    X,Y,W=lok(x,y,z,(1.08,.16,2.42),(.26,.10,1),(0,1,0)); r=np.hypot(X,Y); ph=np.arctan2(Y,X); al=pi/4; g=r*np.cos((ph+al/2)%al-al/2); R=.50-.045*W; kante=1.16+.30*s(ph*1.0+.6)+.12*s(ph*3+1)+.05*s(ph*7); d=np.maximum(np.maximum(g-R,R-.17-g),np.maximum(W-kante,-W-.24)); d=np.minimum(d,np.maximum(g-R+.05,np.abs(W-.10)-.12)); d=np.minimum(d,np.maximum(np.maximum(g-R-.055,R-.2-g),np.abs(W-.55)-.055))
    for w in(-1.2,-2.2,.1): U=(ph-w+pi)%(2*pi)-pi; d=ss(d,np.maximum(np.maximum(np.abs(U)*r-.055,np.abs(W-.80)-.16),.1-g),.01)
    k=np.floor(W/.155); f=np.minimum(np.abs((W/.155)%1-.0)*.155,np.abs(ring(ph+(k%2)*pi/10,10,.47))); return d+.024*step(.030,.008,f)+.016*np.abs(noise(x,y,z,8,4))
def platte(x,y,z): # rechte Schulter: gebrochene Quader, dachziegelartig
    d=quader(x,y,z,V(-1.08,.0,2.50),(.36,.46,.17),(-.42,0,1),seed=1); d=np.minimum(d,quader(x,y,z,V(-1.40,-.06,2.24),(.24,.40,.15),(-.85,-.1,1),seed=2)); d=np.minimum(d,quader(x,y,z,V(-.96,.14,2.74),(.24,.30,.13),(-.22,.2,1),seed=3))
    for p,q in((V(-1.10,.05,2.60),V(-1.42,.12,3.20)),(V(-1.34,-.20,2.40),V(-1.86,-.30,2.72)),(V(-.86,.25,2.8),V(-.98,.42,3.30))): d=np.minimum(d,quader(x,y,z,(p+q)/2,(.095,.11,np.linalg.norm(q-p)/2),q-p,seed=int(p[2]*10)))
    return d
RE=lambda x,y,z:ell(x,y+.02,z-1.80,(.72,.54,.72))
def brust(x,y,z): # schwarzer Harnisch, geborsten
    a=np.abs(x); e=RE(x,y,z); d=np.maximum(np.maximum(e,z-2.38),1.26-z); d=np.maximum(d,(.55*a+.84*(-y)-.60)) if 0 else d
    for i in range(3): W=z-1.70+.17*i+.30*a*a-.16*a; d=su(d,np.maximum(np.maximum(np.abs(e-.030)-.042,np.abs(W)-.062),y-.2),.010)
    d=su(d,np.maximum(np.maximum(np.abs(e-.02)-.05,np.abs(z-2.02-.30*a)-.055),y),.01); return d+hammer(x,y,z,.007)+1.2*narben(x,y,z,22,17,[(-.6,.6),(-.7,.0),(1.3,2.3)],.30,.012,.030)
def schein(x,y,z): # Glut in den Rissen der Brust
    X,W=x+.10,z-1.98; return np.maximum(np.abs(RE(x,y,z)-.022)-.030,np.minimum.reduce([np.abs(X-.10*s(W*9))-.030*(1-np.abs(W)/.34),np.maximum(np.abs(W-.05+.5*X-.05*s(X*20))-.022,np.abs(X)-.30),np.maximum(np.abs(W+.16-.7*X-.04*s(X*24))-.020,np.abs(X-.12)-.20)])+9*(y>0))
def guertel(x,y,z): # Bronzeband mit Torring
    e=(np.sqrt((x/.68)**2+(y/.56)**2)-1)*.62; W=z-1.26; d=np.maximum(np.abs(e)-.055,np.abs(W)-.105); d=su(d,np.maximum(np.abs(e-.03)-.040,np.abs(np.abs(W)-.082)-.026),.006); r=np.hypot(x,z-1.20); return np.minimum(d,np.minimum(np.hypot(r-.22,y+.70)-.055,np.maximum(np.maximum(np.abs(x),np.abs(z-1.36))-.12,np.abs(y+.64)-.08)))
def rock(x,y,z): return rockf(x,y,z,1.26,.16,.56,.34,11,.7,.50,.042)-leder(x,y,z,.005)
def bahn(x,y,z): R=.66+.30*(1.24-z); return np.where(y<0,lappen(x,np.hypot(x,y*1.05)-R,z,.27,1.20,.10,3,.5,((.08,.62,.05),(-.10,.86,.04))),9)*.9
def mantel(x,y,z): t=cl((2.30-z)/2.2,0,1.1); yy=.50+.56*t**1.2-(np.abs(x)/1.3)**2*.42; return lappen(x,(y-yy)*.92,z,.90+.42*t,2.30,.06,7,1.9,((.70,.80,.12),(-.72,.72,.13),(.10,1.0,.08),(-.35,1.35,.08),(.42,1.5,.07)))*.9
def beine(x,y,z): # Beinkleid aus Quadern
    d=np.full(x.shape,9.,np.float32)
    for sg in(-1,1): d=np.minimum(d,np.minimum(quader(x,y,z,V(sg*.42,-.04,.62),(.25,.27,.26),(sg*.08,-.05,1),seed=4),quader(x,y,z,V(sg*.47,-.14,.17),(.29,.42,.17),(0,0,1),seed=5+sg))); d=np.minimum(d,quader(x,y,z,V(sg*.44,-.36,.74),(.19,.10,.20),(0,.18,1),seed=7+sg))
    return np.maximum(d,-z)
def arme(x,y,z): return np.minimum.reduce([cap(x,y,z,SR,ER,.24,.19),cap(x,y,z,ER,WR,.18,.15),cap(x,y,z,SL,EL,.24,.19),cap(x,y,z,EL,WL,.18,.15)])+hammer(x,y,z,.012)
def schiene(x,y,z): return schienen(x,y,z,[(ER,WR),(EL,WL)],.200)
def hand(x,y,z): return np.minimum(faustk(x,y,z,GR,AR,1.40),faustk(x,y,z,GL,(.75,-.15,.30),1.40))
# Waffe: eiserner Schaft mit einem ganzen Mauerblock samt Torgitter
KP=GR+AR*1.62
def st(x,y,z): return lok(x,y,z,GR,AR,(0,1,0))
def schaft(x,y,z): X,Y,W=st(x,y,z); return np.minimum(np.maximum(np.hypot(X,Y)-.075-.012*np.abs(s(np.arctan2(Y,X)*2+W*5)),np.abs(W-.30)-1.42),np.maximum(np.hypot(X,Y)-.12,np.abs(W+1.05)-.10))
def block(x,y,z):
    X,Y,W=st(x,y,z); W=W-1.62; d=box(X,Y,W,(.62,.40,.44),.03); d=np.maximum(d,(np.abs(X)/.62+np.abs(Y)/.40+np.abs(W)/.44-2.35)*.24); d=np.maximum(d,.10-np.hypot(X-.62,W-.46)-.0+.2*0); d=ss(d,box(X+.60,Y,W-.50,(.22,.6,.20),.02),.02); k=np.floor((W+.44)/.22); f=np.minimum(np.abs(((W+.44)/.22+.5)%1-.5)*.22,np.minimum(np.abs(((X+(k%2)*.155)/.31+.5)%1-.5)*.31,np.where(np.abs(X)>.55,np.abs(((Y+(k%2)*.13)/.26+.5)%1-.5)*.26,9)))
    return d+.028*step(.034,.008,f)+.016*np.abs(noise(X,Y,W,9,6))
def beschlag(x,y,z): # Eisenbänder und Dornen halten den Block
    X,Y,W=st(x,y,z); W=W-1.62; d=9
    for u in(-.26,.26): d=np.minimum(d,np.maximum(np.abs(np.maximum(np.abs(Y)-.42,np.abs(W)-.46))-.035,np.abs(X-u)-.065))
    for u in(-.26,.26):
        for w in(-.2,.2): d=su(d,dorn(X,np.abs(Y),W,(u,.44,w),(u,.66,w),.075),.012)
    d=np.minimum(d,np.maximum(np.maximum(np.abs(X),np.abs(Y))-.15,np.abs(W+.52)-.12)); return np.minimum(d,dorn(X,Y,W,(0,0,.44),(0,0,.86),.10))
def ketten(x,y,z): return np.minimum(kettenzug(x,y,z,glieder(bez([(-.70,-.50,2.26),(-.40,-.98,1.62),(.46,-.96,1.56),(.76,-.46,2.20)],50),.20),.080,.038),kettenzug(x,y,z,glieder(bez([GL+V(.05,-.05,-.12),GL+V(.10,-.12,-.60),GL+V(-.02,-.05,-1.0)],40),.20),.085,.040))
def kugel(x,y,z): # Brocken an der Kette in der Linken
    C=GL+V(-.02,-.06,-1.16); d=quader(x,y,z,C,(.27,.27,.25),(.3,.2,1),seed=8); return np.maximum(d,-z+.02)
def schaedelg(x,y,z): return np.minimum(totenkopf(x,y,z,(-.44,-.66,1.10),1.45,-.5),totenkopf(x,y,z,(.46,-.64,1.06),1.45,.55))
T={'kopf':(kopf,[(-.36,.36),(-.80,.0),(2.40,3.10)],.0085,'knochen'),'augen':(augen,[(-.24,.24),(-.70,-.50),(2.62,2.80)],.008,'glut'),'bart':(bart,[(-.50,.50),(-1.10,-.30),(1.50,2.74)],.0095,'pelz'),'krone':(krone,[(-.52,.52),(-.90,.20),(2.70,3.56)],.0090,'stein'),
'turm':(turm,[(.36,2.10),(-.50,.90),(2.06,4.10)],.0110,'stein'),'platte':(platte,[(-2.04,-.52),(-.66,.66),(1.90,3.44)],.0110,'stein'),'brust':(brust,[(-.86,.86),(-.72,.66),(1.18,2.46)],.0100,'silber'),'schein':(schein,[(-.46,.40),(-.66,.0),(1.62,2.36)],.0080,'glut'),'guertel':(guertel,[(-.80,.80),(-.84,.70),(.90,1.50)],.0090,'bronze'),
'rock':(rock,[(-1.0,1.0),(-.96,.96),(.10,1.30)],.0115,'stoff'),'bahn':(bahn,[(-.34,.34),(-1.10,-.50),(.08,1.24)],.0095,'rot'),'mantel':(mantel,[(-1.40,1.40),(-.20,1.24),(.02,2.34)],.0120,'rot'),'beine':(beine,[(-.86,.86),(-.66,.36),(-.01,1.0)],.0110,'stein'),
'arme':(arme,[(-1.90,1.86),(-1.0,.40),(1.16,2.54)],.0115,'dunkel'),'schiene':(schiene,[(-2.16,2.10),(-1.10,.60),(1.10,2.30)],.0100,'silber'),'hand':(hand,[(-2.02,1.92),(-1.14,-.20),(1.0,1.86)],.0095,'silber'),
'schaft':(schaft,[(-2.50,-1.16),(-1.10,-.30),(.06,3.14)],.0100,'eiche'),'block':(block,[(-2.90,-1.30),(-1.52,-.36),(2.20,3.62)],.0110,'stein'),'beschlag':(beschlag,[(-2.90,-1.30),(-1.70,-.16),(2.10,3.90)],.0095,'dunkel'),
'ketten':(ketten,[(-.90,1.80),(-1.12,-.36),(.40,2.36)],.0095,'silber'),'kugel':(kugel,[(1.0,1.90),(-1.28,-.40),(.0,.74)],.0110,'stein'),'schaedel':(schaedelg,[(-.72,.74),(-.94,-.40),(.80,1.42)],.0085,'knochen'),'sockel':(lambda x,y,z:sockel(x/1.4,y/1.4,z),[(-1.7,1.7),(-1.7,1.7),(-.38,.06)],.016,'fels')}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',bart='kopf',krone='kopf',turm='rumpf',platte='rumpf',brust='rumpf',schein='rumpf',guertel='huefte',rock='huefte',bahn='huefte',mantel='mantel',beine='bein',arme='arm',schiene='arm',hand='arm',schaft='armR',block='armR',beschlag='armR',ketten='rumpf',kugel='armL',schaedel='huefte')
GEW=dict(kopf=1.0,augen=.06,bart=1.0,krone=1.6,turm=1.9,platte=1.2,brust=1.5,schein=.25,guertel=.7,rock=.9,bahn=.35,mantel=.8,beine=1.1,arme=.4,schiene=1.4,hand=1.1,schaft=.25,block=1.2,beschlag=.9,ketten=.8,kugel=.35,schaedel=.6)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.10,2.42),'rumpf'),armR=((-.86,.02,2.24),'rumpf'),armL=((.86,.02,2.24),'rumpf'),beinR=((-.42,0,1.0),'huefte'),beinL=((.42,0,1.0),'huefte'),mantel=((0,.46,2.26),'rumpf'))
def HIEB(t): # den Mauerblock heben und niederkrachen lassen
    a=e(0,.44,t)-e(.46,.58,t); w=e(.46,.58,t)-e(.76,1,t)
    return {'huefte':((3*w,0,0),(0,-.06*w,-.03*w)),'rumpf':((-9*a+16*w,0,16*a-20*w),o3),'kopf':((-6*a+4*w,0,-12*a+14*w),o3),'armR':((36*a-46*w,0,6*a-6*w),(0,0,.12*a+.16*w)),'armL':((-10*a+16*w,0,0),o3),'mantel':((3+7*w,0,0),o3)}
CLIPS=dict(Stehen=(84,lambda t:{'rumpf':((1.2*S(tau*t),0,1.0*S(tau*t)),(0,0,.014*S(tau*t))),'kopf':((2*S(tau*t),0,6*S(tau*t+1)),o3),'armR':((1.5*S(tau*t+.6),0,0),(0,0,.03)),'armL':((2*S(tau*t+.3),0,0),o3),'mantel':((1.5+1.5*S(tau*t),0,0),o3)}),Laufen=(48,lambda t:{'huefte':((2,2.4*S(tau*t),5*S(tau*t)),(0,0,.02+.05*abs(S(tau*t)))),'rumpf':((4,-1.5*S(tau*t),-8*S(tau*t)),o3),'kopf':((-4,0,4*S(tau*t)),o3),'beinR':((17*S(tau*t),0,0),(0,0,.06*max(0,math.cos(tau*t)))),'beinL':((-17*S(tau*t),0,0),(0,0,.06*max(0,-math.cos(tau*t)))),'armR':((-5*S(tau*t),0,0),(0,0,.10)),'armL':((8*S(tau*t),0,0),(0,0,.05)),'mantel':((6+3*S(2*tau*t),0,0),o3)}))
