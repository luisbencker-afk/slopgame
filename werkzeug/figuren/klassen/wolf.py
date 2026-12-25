# Wolf: Kriegswolf auf vier Beinen, schwarze Mähne, Eisenstirn, Stachelhalsband mit Kettenrest, Schulterbleche
# ---- Leib
def leib(x,y,z): # Brustkorb tief und breit, Flanke eingezogen, Kruppe; kantig abgeflacht
    a=np.abs(x); d=ell(x,y+.18,z-1.14,(.37,.52,.46)); d=su(d,cap(x,y,z,(0,.0,1.20),(0,.62,1.12),.29,.27),.10); d=su(d,ell(x,y-.66,z-1.08,(.29,.36,.33)),.06); d=np.maximum(d,a*.90+z*.44-.830); return np.maximum(d,a*.92-z*.38+.115)
def leibfell(x,y,z):
    d=leib(x,y,z); th=np.arctan2(x,z-1.12); f=np.abs(s(th*8+1.6*s(y*3.2+th*2)+2.2*y)); d=d+.022*(1-f)**2-.006; R=np.random.RandomState(21); Q=[]
    for i,(yy,zz) in enumerate(((-.42,.86),(-.22,.76),(.0,.76),(.22,.82),(.42,.86))): # Zotteln unter Brust und Bauch
        for q in(-.16,.16): Q.append(straehne(R,V(q,yy,zz),V(q*1.2,.50,-.80),V(np.sign(q),0,-.4),.36-.03*i,.25,.0))
    for i in range(4):
        for q in(-1,1): Q.append(straehne(R,V(q*.27,.42+.13*i,1.26-.13*(i%2)),V(q*.35,.65,-.72),V(q,0,.2),.38,.26,.0))
    return np.minimum(d,zotten(x,y,z,Q))
def kamm(x,y,z): # gesträubter schwarzer Rückenkamm
    R=np.random.RandomState(22); Q=[]
    for i in range(6):
        yy=-.12+i*.19; zz=1.56-.027*i-.05*(i>3)
        for q in(-.09,.09): Q.append(straehne(R,V(q,yy+.04*(q>0),zz-.06),V(q*2.6,.62,.62-.045*i),V(q*4,-.4,.6),.50-.025*i,.25,.05))
    return zotten(x,y,z,Q)
# ---- Hals
NA,NB=V(0,-.28,1.26),V(0,-.86,1.56); NV=nor(NB-NA)
def halsfell(x,y,z): return cap(x,y,z,NA,NB,.32,.25)
def maehne(x,y,z):
    R=np.random.RandomState(23); Q=[]; b=nor(np.cross(NV,V(1,0,0))); 
    if b[2]<0: b=-b
    for j,(w,n,L,r) in enumerate(((.50,8,.46,.24),(.30,9,.60,.29),(.08,8,.66,.33))):
        for i in range(n): th=(i+.5*(j%2))/n*2*np.pi; N=V(1,0,0)*s(th)+b*c(th); A=NA+NV*w+N*r; Q.append(straehne(R,A,N*(.62+.25*max(0,c(th)))-NV*.80,N,L*(1+.12*c(th)),.31,.10))
    return zotten(x,y,z,Q)
def halsband(x,y,z): # Eisenreif mit Stacheln und abgerissener Kette
    X,Y,W=achse(x,y,z,NA,NV); W=W-.565; r=np.hypot(X,Y); d=np.maximum(np.abs(r-.315)-.045,np.abs(W)-.085); d=su(d,np.maximum(np.abs(r-.325)-.055,np.abs(np.abs(W)-.070)-.022),.005)
    for i in range(8): w=(i+.5)/8*2*np.pi; d=np.minimum(d,cap(X,Y,W,(.34*s(w),.34*c(w),0),(.56*s(w),.56*c(w),.02),.066,.007))
    P=[V(0,-.92,1.17),V(.03,-.93,1.04),V(.0,-.90,.91),V(.05,-.90,.78)]
    for i,p in enumerate(P): u,v=(x-p[0],y-p[1]) if i%2 else (y-p[1],x-p[0]); w=z-p[2]; e=np.hypot(np.hypot(u,np.maximum(np.abs(w)-.035,0))-.058,v)-.028; d=np.minimum(d,e)
    return d
# ---- Kopf: Y nach hinten, W hoch
K0=V(0,-1.02,1.64); KW=.16
def kl(x,y,z): Y,W=rot(y-K0[1],z-K0[2],-KW); return x,Y,W
def kp(p): Y,W=rot(p[1],p[2],KW); return V(p[0],Y+K0[1],W+K0[2])
def kr(v): Y,W=rot(v[1],v[2],KW); return V(v[0],Y,W)
def schaedelform(a,Y,W):
    d=ell(a,Y-.04,W,(.28,.31,.25)); d=np.maximum(d,a*.80+W*.55-.245); t=cl((-Y-.10)/.56,0,1); m=np.maximum(np.maximum(a-(.180-.070*t),np.abs(W+.055+.045*t)-(.130-.030*t)),np.maximum(-Y-.66,Y)); m=np.maximum(m,(a+W)*.72-(.120-.080*t)); return su(d,m,.05)
def augloch(a,W): u,v=rot(a-.155,W-.055,.62); return np.maximum(np.maximum(np.abs(v+.012)-.082+.36*np.abs(u),v-.036),np.abs(u)-.145)
def kopf(x,y,z): # Schädel, gerunzelte Schnauze, zerfetzte Ohren, Backenfell
    X,Y,W=kl(x,y,z); a=np.abs(X); g=schaedelform(a,Y,W); d=g-.016*np.abs(s((Y-.5*W)*34))*step(-.22,-.34,Y)*step(-.12,-.04,W); d=np.maximum(d,-np.maximum(augloch(a,W),np.maximum(Y+.11,-Y-.32))); d=su(d,np.maximum(box(X,Y+.64,W+.050,(.082,.070,.060),.02),-9),.01)
    d=np.maximum(d,-np.maximum(np.hypot(a-.045,W+.055)-.022,Y+.66))
    o=su(cap(a,Y,W,(.165,.08,.17),(.300,.28,.50),.135,.014),cap(a,Y,W,(.165,.08,.17),(.215,.16,.33),.13,.08),.02); o=np.maximum(o,np.abs(Y-.10-.60*(W-.2))-.065); o=np.maximum(o,-np.maximum(cap(a,Y,W,(.175,.06,.22),(.275,.21,.42),.080,.012),Y-.10-.60*(W-.2)+.010)); o=np.maximum(o,-np.maximum(np.hypot(X-.33,W-.36)-.055,-X)); d=np.minimum(d,o)
    R=np.random.RandomState(24); Q=[]
    for q in(-1,1):
        for i in range(3): Q.append(straehne(R,kp(V(q*.23,.0+.03*i,.08-.13*i)),kr(V(q*.75,.75,-.25-.12*i)),kr(V(q,-.4,.1)),.40,.24,.05))
    return np.minimum(d,zotten(x,y,z,Q))
def augen(x,y,z): X,Y,W=kl(x,y,z); a=np.abs(X); return np.maximum(np.maximum(augloch(a,W)-.002,schaedelform(a,Y,W)+.014),np.maximum(Y+.08,-Y-.29))
def stirnblech(x,y,z): # Eisenplatte über Stirn und Nasenrücken mit drei Dornen
    X,Y,W=kl(x,y,z); a=np.abs(X); g=schaedelform(a,Y,W); b=np.interp(Y,[-.56,-.30,-.16,.05,.22],[.065,.090,.270,.250,.08]); r=np.maximum(a-b,np.maximum(-Y-.56,Y-.22)); d=np.maximum(np.maximum(g-.032,-g-.03),np.maximum(r,.02-W-.12*step(-.2,-.35,Y))); d=su(d,np.maximum(np.maximum(g-.056,-g-.03),np.maximum(np.abs(r+.026)-.024,.02-W-.12*step(-.2,-.35,Y))),.005)
    d=np.maximum(d,-np.maximum(augloch(a,W)-.016,Y+.06)); u,v=rot(a-.155,W-.055,.62); d=np.minimum(d,np.maximum(np.maximum(np.abs(v-.075)-.030,np.abs(u)-.175),np.maximum(np.abs(g-.045)-.045+.5*np.abs(v-.060),Y+.02))) # Brauenleiste
    for p,q in(((0,-.36,.05),(0,-.46,.25)),((0,-.16,.20),(0,-.22,.48)),((0,.04,.23),(0,.08,.50))): d=su(d,cap(X,Y,W,p,q,.066,.007),.012)
    return d
def zaehneO(x,y,z):
    X,Y,W=kl(x,y,z); a=np.abs(X); d=cap(a,Y,W,(.088,-.575,-.15),(.104,-.605,-.390),.056,.014); d=np.minimum(d,cap(a,Y,W,(.032,-.63,-.16),(.032,-.645,-.255),.028,.008))
    d=np.minimum(d,cap(a,Y,W,(.090,-.57,-.148),(.146,-.18,-.140),.040)) # Leiste hält die Zähne zusammen
    for i in range(3): d=np.minimum(d,cap(a,Y,W,(.112+.018*i,-.455+.135*i,-.15),(.122+.018*i,-.46+.135*i,-.300+.012*i),.056,.014))
    return d
OE=.50
def ku(x,y,z): X,Y,W=kl(x,y,z); Y,W=rot(Y+.02,W+.17,-OE); return X,Y,W # Unterkiefer, aufgeklappt
def kieferform(a,Y,W): t=cl(-Y/.55,0,1); return np.maximum(np.maximum(a-(.165-.070*t),np.abs(W+.035)-(.070-.012*t)),np.maximum(-Y-.56,Y-.08))
def kiefer(x,y,z): X,Y,W=ku(x,y,z); a=np.abs(X); d=kieferform(a,Y,W); R=np.random.RandomState(25); d=np.maximum(d,(a-W)*.72-.135); return d-.010*np.abs(s(Y*30))*(W<-.02)
def zaehneU(x,y,z):
    X,Y,W=ku(x,y,z); a=np.abs(X); d=cap(a,Y,W,(.066,-.50,.01),(.076,-.525,.215),.050,.013)
    d=np.minimum(d,cap(a,Y,W,(.066,-.50,.012),(.132,-.12,.012),.036))
    for i in range(3): d=np.minimum(d,cap(a,Y,W,(.092+.020*i,-.38+.13*i,.01),(.094+.020*i,-.38+.13*i,.145-.01*i),.050,.013))
    return d
def rachen(x,y,z): X,Y,W=ku(x,y,z); a=np.abs(X); d=np.maximum(np.maximum(a-.115+.05*cl(-Y/.5,0,1),np.abs(W-.055)-.035),np.maximum(-Y-.46,Y-.10)); d=np.minimum(d,cap(X,Y,W,(.03,-.38,.075),(.075,-.62,.0),.052,.034)); return np.minimum(d,np.maximum(np.maximum(a-.125,np.abs(Y-.03)-.05),np.abs(W-.12)-.12))
# ---- Rüstung
def blech(x,y,z,sg,G,n): # kantige, gestaffelte Platten mit Mittelgrat, Randleiste und Riss
    d=np.full(x.shape,9.,np.float32); a,zz=rot(sg*x-.62,z-1.70,.40); a,yy,zz=a/G,(y+.02)/G,zz/G; phi=np.arctan2(yy,a+.12); b=np.abs(yy)
    for i in range(n):
        X,W=a-.06*i,zz+.15*i; e=ell(X,yy,W,(.40,.42,.36)); e=np.maximum(e,X*.78+W*.62-.285); e=np.maximum(e,X*.55+b*.66+W*.51-.290); e=np.maximum(e,b*.72+W*.69-.300); e=np.maximum(e,W-.255); za=np.abs(((phi/.80+.5*i)%1)-.5)*2; k=W+.05+.10*za**1.6-.06*cl(X-.1,0,1); e=e-.10*cl((.12-W)/.2,0,1)**2; p=np.maximum(np.maximum(e-.015,-e-.13),np.maximum(-k*.8,-(X+.24))); ri=np.maximum(np.maximum(np.abs(e-.018)-.032,np.abs(k-.030)*.8-.026),-(X+.24)); gr=np.maximum(np.maximum(np.abs(e-.018)-.036,b-.034),np.maximum(-k*.8,-(X+.24))); d=np.minimum(d,su(su(p,ri,.005),gr,.005)*G)
    return np.maximum(d,-np.maximum(linie(yy,zz,[(-.20,.32),(-.16,.20),(-.22,.10),(-.17,.02)])-.020,-(a+.02)))
def panzer(x,y,z): # Schulterbleche beidseits, Rückenplatte
    d=np.minimum(blech(x+.27,y+.20,z+.36,1,.92,3),blech(x-.27,y+.20,z+.36,-1,.92,3)); a=np.abs(x)
    for A,B in((V(.52,-.36,1.54),V(.72,-.50,1.86)),(V(.56,-.14,1.54),V(.80,-.08,1.88))): d=su(d,cap(a,y,z,A-(B-A)*.2,B,.080,.008),.012)
    return d
def gurt(x,y,z): # Lederriemen mit Schnalle, roter Rest daran separat
    b=leib(x,y,z); d=np.full(x.shape,9.,np.float32)
    for yy in(.16,.36): d=np.minimum(d,np.maximum(np.abs(b-.020)-.040,np.abs(y-yy-.05*s(z*3))-.055))
    return d
def fetzen(x,y,z): # zerrissene rote Schabracke
    b=leib(x,y,z); a=np.abs(x); lo_=.78+.20*np.abs(((y/.19+.2)%1)-.5)*2+.05*s(y*9+2*(x>0)); fa=.020*np.abs(s(y*15+z*2)); d=np.maximum(np.maximum(np.abs(b-.040-fa-.10*cl(1.15-z,0,.5))-.034,np.maximum(np.abs(y-.30)-.27-.03*s(z*11),lo_-z)),-9); d=np.maximum(d,-(np.hypot(y-.40,z-1.12)-.07-.02*s(np.arctan2(z-1.12,y-.40)*4))); return d
# ---- Läufe
VB=((-1,V(-.27,-.26,1.02),V(-.33,-.10,.70),V(-.33,-.30,.32),V(-.34,-.38,.09)),(1,V(.27,-.26,1.02),V(.34,-.18,.70),V(.34,-.46,.34),V(.35,-.58,.09)))
HB=((-1,V(-.22,.66,1.02),V(-.33,.40,.68),V(-.32,.80,.40),V(-.33,.66,.09)),(1,V(.22,.66,1.02),V(.34,.52,.68),V(.33,1.00,.42),V(.34,.88,.09)))
def pfote(x,y,z,P): # breite Tatze mit vier Zehen
    d=ell(x-P[0],y-P[1]+.02,z-.085,(.130,.150,.095))
    for i in range(4): q=(i-1.5)*.068; d=su(d,ell(x-P[0]-q,y-P[1]+.145-.10*abs(i-1.5)*.4,z-.065,(.045,.095,.070)),.010)
    return np.maximum(d,.006-z)
def lauf(x,y,z,LL,vorn):
    d=np.full(x.shape,9.,np.float32); R=np.random.RandomState(26 if vorn else 27); Q=[]
    for sg,A,B,C,P in LL:
        r=(.185,.125,.082,.070) if vorn else (.235,.135,.075,.072); m=su(cap(x,y,z,A,B,r[0],r[1]),cap(x,y,z,B,C,r[1],r[2]),.03); m=su(m,cap(x,y,z,C,P,r[2],r[3]),.02); th=np.arctan2(x-np.interp(z,[P[2],C[2],B[2],A[2]],[P[0],C[0],B[0],A[0]]),y-np.interp(z,[P[2],C[2],B[2],A[2]],[P[1],C[1],B[1],A[1]])); m=m+.020*(1-np.abs(s(th*3+2.2*s(z*7+sg)+z*3)))**2*step(.12,.30,z)-.006; d=np.minimum(d,su(m,pfote(x,y,z,P),.02))
        for i in range(3): p=B+(A-B)*(.1+.28*i); Q.append(straehne(R,p+V(sg*.03,r[1]*.7,0),V(sg*.20,.75,-.65),V(sg*.3,1,.2),.38,.23,.0))
        for i in range(2): p=C+(B-C)*(.15+.40*i); Q.append(straehne(R,p+V(0,r[2]*.7,0),V(sg*.05,.65,-.75),V(0,1,.2),.28,.17,.0))
        for i,(w,o) in enumerate(((.05,-.06),(.12,.10),(.45,-.03),(.75,.02))): p=A+(B-A)*w; Q.append(straehne(R,p+V(sg*(r[0]*.80 if i<2 else r[1]*.75),o,0),V(sg*.22,.35,-1),V(sg,0,.2),.42-.04*i,.27-.02*i,.0))
    return np.maximum(np.maximum(np.minimum(d,zotten(x,y,z,Q)),.006-z),.02-np.abs(x))
def vorn(x,y,z): return lauf(x,y,z,VB,True)
def hinten(x,y,z): return lauf(x,y,z,HB,False)
def krallen(x,y,z,LL):
    d=np.full(x.shape,9.,np.float32)
    for *_,P in LL:
        for i in range(4): q=(i-1.5)*.074; yy=P[1]-.215+.04*abs(i-1.5); d=np.minimum(d,cap(x,y,z,(P[0]+q,yy,.080),(P[0]+q*1.15,yy-.125,.022),.036,.010))
    return np.maximum(d,.004-z)
def krallenV(x,y,z): return krallen(x,y,z,VB)
def krallenH(x,y,z): return krallen(x,y,z,HB)
def schwanz(x,y,z):
    P=bez([(0,.92,1.20),(.05,1.25,1.22),(.10,1.38,.86),(.16,1.66,.70)],14); R=np.random.RandomState(28); Q=[]; d,_=tube(x,y,z,bez([(0,.80,1.18),(.05,1.25,1.22),(.10,1.38,.86),(.16,1.60,.72)],30),lambda t:.090*(1-.5*t))
    for i in range(0,13,2):
        v=nor(P[min(i+1,13)]-P[max(i-1,0)])
        for k in range(3): w=k*2.09+i*1.1; u=nor(np.cross(v,V(1,0,0))); N=V(1,0,0)*c(w)+u*s(w); Q.append(straehne(R,P[i]+N*.05,v*.9+N*.42,N,.42 if i<10 else .32,.23,.05))
    return np.minimum(d,zotten(x,y,z,Q))
T={'leibfell':(leibfell,[(-.70,.70),(-.82,1.36),(.34,1.66)],.0105,'holz'),'kamm':(kamm,[(-.60,.60),(-.40,1.50),(1.10,2.16)],.010,'stoff'),'halsfell':(halsfell,[(-.36,.36),(-1.14,.08),(.90,1.86)],.012,'holz'),'maehne':(maehne,[(-1.1,1.1),(-1.06,.66),(.40,2.34)],.010,'stoff'),'halsband':(halsband,[(-.62,.62),(-1.16,-.28),(.62,2.10)],.009,'dunkel'),
'kopf':(kopf,[(-.68,.68),(-1.82,-.36),(1.14,2.34)],.009,'holz'),'augen':(augen,[(-.34,.34),(-1.44,-1.04),(1.50,1.96)],.008,'glut'),'stirnblech':(stirnblech,[(-.36,.36),(-1.66,-.74),(1.46,2.28)],.0085,'dunkel'),'zaehneO':(zaehneO,[(-.24,.24),(-1.80,-1.06),(1.02,1.62)],.008,'knochen'),
'kiefer':(kiefer,[(-.22,.22),(-1.60,-.86),(.98,1.56)],.0085,'holz'),'zaehneU':(zaehneU,[(-.22,.22),(-1.72,-.98),(1.02,1.56)],.008,'knochen'),'rachen':(rachen,[(-.18,.18),(-1.66,-.84),(1.0,1.74)],.0085,'rot'),
'panzer':(panzer,[(-1.10,1.10),(-.84,.32),(.66,1.94)],.0095,'dunkel'),'gurt':(gurt,[(-.46,.46),(.02,.52),(.62,1.60)],.010,'leder'),'fetzen':(fetzen,[(-.58,.58),(-.06,.66),(.60,1.64)],.0095,'rot'),
'vorn':(vorn,[(-.72,.72),(-.90,.34),(-.01,1.30)],.010,'holz'),'hinten':(hinten,[(-.74,.74),(.10,1.46),(-.01,1.32)],.010,'holz'),'krallenV':(krallenV,[(-.56,.56),(-.98,-.48),(-.01,.14)],.008,'knochen'),'krallenH':(krallenH,[(-.56,.56),(.26,.84),(-.01,.14)],.008,'knochen'),'schwanz':(schwanz,[(-.50,.66),(.68,2.10),(.30,1.62)],.010,'stoff'),'sockel':T['sockel']}
# --- BLENDER ---
# huefte trägt den ganzen Leib, rumpf ist der Hals, kopf der Schädel: so greifen die Gewichte und die Knochenfolge der Werkzeuge
AN=dict(leibfell='huefte',kamm='huefte',halsfell='rumpf',maehne='rumpf',halsband='rumpf',kopf='kopf',augen='kopf',stirnblech='kopf',zaehneO='kopf',kiefer='kiefer',zaehneU='kiefer',rachen='kiefer',panzer='huefte',gurt='huefte',fetzen='huefte',vorn='arm',hinten='bein',krallenV='arm',krallenH='bein',schwanz='schwanz')
GEW=dict(leibfell=1.3,kamm=1.0,halsfell=.1,maehne=1.9,halsband=1.3,kopf=2.2,augen=.12,stirnblech=.9,zaehneO=1.1,kiefer=.35,zaehneU=.8,rachen=.25,panzer=2.0,gurt=.25,fetzen=.6,vorn=1.3,hinten=1.3,krallenV=.3,krallenH=.3,schwanz=1.0)
KLEIN=()
KNOCHEN=dict(huefte=((0,.40,1.10),None),rumpf=((0,-.32,1.28),'huefte'),kopf=((0,-.88,1.56),'rumpf'),kiefer=((0,-1.0,1.46),'kopf'),armR=((-.27,-.22,1.02),'huefte'),armL=((.27,-.22,1.02),'huefte'),beinR=((-.22,.66,1.02),'huefte'),beinL=((.22,.66,1.02),'huefte'),schwanz=((0,.90,1.18),'huefte'))
def STEHEN(t): return {'huefte':((.8*S(tau*t),0,0),(0,0,.008*S(tau*t))),'rumpf':((3*S(tau*t+.5),0,5*S(tau*t)),o3),'kopf':((-2*S(tau*t),6*S(tau*t+.4),4*S(tau*t)),o3),'kiefer':((-5+5*S(2*tau*t),0,0),o3),'schwanz':((3*S(tau*t),0,12*S(2*tau*t)),o3)}
def LAUFEN(t): # Galopp: Hinterläufe schieben gemeinsam, Vorderläufe greifen versetzt
    w=tau*t; h=S(w); v=S(w+math.pi*.95); m=lambda q:.13*max(0,math.cos(q))+.09*abs(S(q)); return {'huefte':((5*S(w+.6),0,0),(0,0,.05+.10*S(w-.6))),'rumpf':((9*S(w+.4)-4,0,0),o3),'kopf':((-6*S(w+.2)+4,0,0),o3),'kiefer':((3*S(2*w),0,0),o3),'beinR':((36*h,0,0),(0,0,m(w+math.pi))),'beinL':((36*S(w-.45),0,0),(0,0,m(w-.45+math.pi))),'armR':((-36*S(w-.2),0,0),(0,0,m(w-.2))),'armL':((-36*S(w-.75),0,0),(0,0,m(w-.75))),'schwanz':((16+12*S(w+1),0,0),o3)}
def HIEB(t): # ducken, vorschnellen, zuschnappen, reißen
    a=e(0,.30,t)-e(.32,.46,t); b=e(.32,.46,t)-e(.72,1,t); auf=e(.10,.34,t)-e(.46,.51,t); r=(e(.52,.60,t)-e(.60,.72,t)); return {'huefte':((4*a-b,0,0),(0,.20*a-.42*b,-.12*a+.05*b)),'rumpf':((-16*a+22*b,0,24*r),(0,.05*a-.10*b,0)),'kopf':((-12*a-8*b,18*r,14*r),o3),'kiefer':((20*auf-22*(b-auf*b),0,0),o3),'armR':((8*a-34*b,0,0),(0,0,.12*a+.02*b)),'armL':((8*a-16*b,0,0),(0,0,.12*a+.02*b)),'beinR':((-14*a+22*b,0,0),(0,0,.12*a+.03*b)),'beinL':((-12*a+16*b,0,0),(0,0,.12*a+.03*b)),'schwanz':((14*a+10*b,0,16*r),o3)}
import numpy as _n
PFOTEN=dict(armR=(-.33,-.38),armL=(.35,-.58),beinR=(-.33,.66),beinL=(.34,.88))
def FEST(f,K=KNOCHEN,PF=PFOTEN,g=1): # hebt jeden Lauf so weit an, dass keine Tatze unter den Boden taucht
    def D(k,w): c,s=math.cos(math.radians(w)),S(math.radians(w)); return _n.array(([1,0,0],[0,c,-s],[0,s,c]) if k==0 else ([c,0,s],[0,1,0],[-s,0,c]) if k==1 else ([c,-s,0],[s,c,0],[0,0,1]))
    def welt(P,n):
        p,v=K[n]; R,q=welt(P,v) if v else (_n.eye(3),_n.zeros(3)); (a,b,c),l=P.get(n,(o3,o3)); p=_n.array(p); M=D(1,b)@D(2,c)@D(0,a); return R@M,q+R@(p+_n.array(l)-M@p)
    def h(t):
        P=dict(f(t))
        for n,(x,y) in PF.items():
            for _ in range(2):
                R,q=welt(P,n); z=min((R@_n.array(u)+q)[2] for dy in(-.36*g,.13*g) for u in((x-.12*g,y+dy,.02),(x+.12*g,y+dy,.02))); 
                if z<0: a,l=P.get(n,(o3,o3)); P[n]=(a,(l[0],l[1],l[2]-z))
        return P
    return h
HIEB=FEST(HIEB)
CLIPS=dict(Stehen=(72,FEST(STEHEN)),Laufen=(20,FEST(LAUFEN)))
