# Wiedergänger: hagerer Totenkrieger, offener Brustkorb mit Glut darin, Krallenhand, schleifende Klinge, Speer und Pfeile im Rücken
def knochenstab(x,y,z,A,B,r,k=1.7): # Schaft mit kantigen Gelenkköpfen
    A,B=V(*A),V(*B); v=nor(B-A); q=nor(np.cross(v,V(.3,1,.2))); d=cap(x,y,z,A,B,r)
    for P in(A,B):
        for o in(-1,1): p=P+q*r*.75*o; d=su(d,np.sqrt((x-p[0])**2+(y-p[1])**2+(z-p[2])**2)-r*k*.82,r*.5)
    return d
# ---- Kopf
K0=V(.0,-.44,2.10); SG=3.35
def lk(x,y,z): X,Y,W=x-K0[0],y-K0[1],z-K0[2]; X,W=rot(X,W,-.14); Y,W=rot(Y,W,.05); return X,Y,W
def hoehle(a,Y,W): u,v=rot(a-.158,W+.040,.42); return np.maximum(ell(u,Y+.34,v,(.145,.25,.125)),v-.050)
def schaedelkopf(x,y,z): # großer Schädel, Kiefer hängt schief offen
    X,Y,W=lk(x,y,z); a=np.abs(X); d=ell(X,Y,W-.06,(.36,.38,.35)); d=np.maximum(d,a*.80-Y*.40+W*.1-.335); d=su(d,box(X,Y+.10,W+.22,(.205,.21,.13),.05),.06); d=su(d,cap(a,Y,W,(.03,-.385,.055),(.335,-.21,.165),.072),.022); d=su(d,cap(a,Y,W,(.19,-.27,-.16),(.34,-.06,-.10),.050),.03)
    d=np.maximum(d,-hoehle(a,Y,W)); d=np.maximum(d,-np.maximum(np.maximum(a*.9+(W+.10)*.5-.060,-(W+.205)),Y+.20)); d=np.maximum(d,-np.maximum(linie(X,W,[(.10,.44),(.06,.28),(.14,.20),(.10,.12)])-.018,Y+.1))
    for i in range(3): d=su(d,cap(a,Y,W,(.045+.062*i,-.295+.035*i,-.33),(.045+.062*i,-.285+.035*i,-.42+.02*(i==1)),.032,.020),.006)
    U,T=rot(Y,W,.30); u=X+.03; b=np.abs(u); j=np.maximum(np.maximum(np.abs(np.maximum(np.hypot(u*1.05,(U+.10)*.86),b*.74+(-U-.10)*.66)-.215)-.045,np.abs(T+.545-.5*b*b)-.055-.030*step(.10,.0,b)),U-.06); j=np.minimum(j,cap(b,U,T,(.225,.0,-.52),(.285,.04,-.22),.052,.040))
    for i in range(3): q=.05+.075*i; j=su(j,cap(b,U,T,(q,-.335+1.2*q*q,-.48),(q,-.335+1.2*q*q,-.385),.032,.014),.006)
    return np.minimum(d,j)
def augen(x,y,z): X,Y,W=lk(x,y,z); a=np.abs(X); return np.maximum(np.maximum(hoehle(a,Y,W)+.034,-Y-.235),Y+.10)
def helmrest(x,y,z): # halber, zerschlagener Helm mit Nasensteg und abgebrochenem Dorn
    X,Y,W=lk(x,y,z); a=np.abs(X); g=ell(X,Y,W-.08,(.42,.44,.42)); g=np.maximum(g,a*.62+W*.62-.335); th=np.arctan2(X,-Y); u=W-.16-.10*s(th*1.0+.3)-.05*np.abs(((th*1.3+.2)%1)-.5)*2; d=np.maximum(np.maximum(g,-g-.09),-u); d=su(d,np.maximum(np.maximum(g-.032,-g-.05),np.abs(u-.035)-.036),.006); d=su(d,np.maximum(np.maximum(g-.040,-g-.05),np.maximum(a-.045,-u)),.006); d=np.maximum(d,-np.maximum(linie(X,W,[(.40,.45),(.24,.38),(.28,.28),(.17,.20)])-.040,Y-.1)); d=su(d,cap(X,Y,W,(0,-.04,.44),(-.05,.0,.72),.085,.030),.015); return d+narben(X,Y,W,8,4,[(-.35,.35),(-.45,-.2),(.2,.5)],.26,.014,.018)
def haar(x,y,z): # verklebte Strähnen
    R=np.random.RandomState(12); Q=[]
    for i in range(10): w=.85+(i/9)*(2*np.pi-1.7); A=K0+V(s(w)*.33,-c(w)*.33+.02,.06); Q.append(straehne(R,A,V(s(w)*.45,-c(w)*.30+.12,-1),V(s(w),-c(w),.2),.70+.12*(i%2),.135,.02))
    return zotten(x,y,z,Q)
# ---- Rumpf
RS=[(0,.12,1.02),(0,.34,1.35),(0,.40,1.85),(0,-.16,1.93)]
def rippenform(x,y,z): zz=z-1.55-.30*y; return ell(x,y-.05,zz,(.43,.35,.47)),zz
def rippen(x,y,z):
    e,zz=rippenform(x,y,z); a=np.abs(x); q=(zz+.30*(-y)*.55)/.165; j=np.floor(q+.5); u=np.abs(q-j)*.165; d=np.maximum(np.maximum(np.abs(e)-.040,u-.046),np.maximum(np.abs(zz)-.40,-.085+np.where(y<-.05,.085+.0*a,.085)-9)); of=np.maximum(-(a-.055),y+.1); d=np.maximum(d,of) # vorn offen
    d=np.maximum(d,-np.maximum(np.hypot(x-.20,zz+.13)-.15,y)) # herausgebrochen
    d=su(d,np.maximum(np.maximum(np.abs(e)-.050,a-.060),np.maximum(y+.05,np.abs(zz-.14)-.24)),.015)
    P=bez(RS,40); w,t=tube(x,y,z,P,lambda t:.070); w=w-.030*np.abs(s(t*26))**.6; d=np.minimum(d,w)
    for i in range(3,13): p=P[int(i*2.7)]; n=nor(V(0,1,.15)); d=np.minimum(d,cap(x,y,z,p,p+V(0,.17,-.03+.02*(i>9)),.050,.012)) # Dornfortsätze
    d=np.minimum(d,cap(a,y,z,(.04,-.20,1.86),(.56,.05,1.76),.048,.055)); return su(d,cap(a,y,z,(.18,.34,1.74),(.50,.24,1.64),.10,.06),.02)
def kern(x,y,z): e,zz=rippenform(x,y,z); d=np.maximum(e+.115,-.02-y); d=su(d,cap(x,y,z,(0,.10,1.0),(0,.20,1.35),.14,.20),.05); f=.02*np.abs(s(x*13+z*9)); return np.maximum(d+f,.98-z) # vertrocknetes Inneres
def glut(x,y,z): e,zz=rippenform(x,y,z); return np.maximum(e+.075+.03*np.abs(s(x*17+zz*11)),np.maximum(y+.0,-y-.40))+0*x
def blech(x,y,z,sg,G,n): # kantige, gestaffelte Platten mit Mittelgrat, Randleiste und Riss
    d=np.full(x.shape,9.,np.float32); a,zz=rot(sg*x-.62,z-1.70,.40); a,yy,zz=a/G,(y+.02)/G,zz/G; phi=np.arctan2(yy,a+.12); b=np.abs(yy)
    for i in range(n):
        X,W=a-.06*i,zz+.15*i; e=ell(X,yy,W,(.40,.42,.36)); e=np.maximum(e,X*.78+W*.62-.285); e=np.maximum(e,X*.55+b*.66+W*.51-.290); e=np.maximum(e,b*.72+W*.69-.300); e=np.maximum(e,W-.255); za=np.abs(((phi/.80+.5*i)%1)-.5)*2; k=W+.05+.10*za**1.6-.06*cl(X-.1,0,1); e=e-.10*cl((.12-W)/.2,0,1)**2; p=np.maximum(np.maximum(e-.015,-e-.13),np.maximum(-k*.8,-(X+.24))); ri=np.maximum(np.maximum(np.abs(e-.018)-.032,np.abs(k-.030)*.8-.026),-(X+.24)); gr=np.maximum(np.maximum(np.abs(e-.018)-.036,b-.034),np.maximum(-k*.8,-(X+.24))); d=np.minimum(d,su(su(p,ri,.005),gr,.005)*G)
    return np.maximum(d,-np.maximum(linie(yy,zz,[(-.20,.32),(-.16,.20),(-.22,.10),(-.17,.02)])-.020,-(a+.02)))
def schulter(x,y,z): # nur links ein verrostetes Blech
    d=blech(x-.02,y-.06,z-.04,1,.98,2)
    for A,B in((V(.80,-.10,1.96),V(.94,-.30,2.30)),(V(.86,.16,1.94),V(1.06,.26,2.18))): d=su(d,cap(x,y,z,A-(B-A)*.2,B,.085,.010),.012)
    return d
def umhang(x,y,z): # fauliger roter Fetzen, einseitig
    t=cl((1.90-z)/1.35,0,1.2); xx=x+.10; yy=.52+.20*t-(xx/1.)**2*.45; b=.50+.16*t; fa=.13*(.3+t)*(np.abs(s(xx*6.5+.9*s(z*3)+.9))**.7-.5); lo_=.62+.45*np.abs(((xx/.36+.15)%1)-.5)*2-.25*xx; d=(np.abs(y-yy-fa)-.038)*.55; d=np.maximum(np.maximum(d,np.abs(xx)-b+.05*s(z*14)),np.maximum(z-1.90,lo_-z))
    for px,pz,q in((-.30,1.25,.10),(.14,1.45,.08),(.22,1.02,.10)): d=np.maximum(d,-(np.hypot(xx-px,(z-pz)*.7)-q-.02*s(np.arctan2(z-pz,xx-px)*4)))
    return d
def geschosse(x,y,z): # Speer und zwei Pfeile stecken im Rücken
    d=np.full(x.shape,9.,np.float32)
    for A,v,L,r in((V(-.10,.10,1.60),V(-.30,.62,.92),1.42,.040),(V(.16,.16,1.66),V(.42,.70,.60),.88,.030),(V(.10,.12,1.40),V(.50,.85,.16),.88,.030)):
        X,Y,W=achse(x,y,z,A,v); d=np.minimum(d,cap(X,Y,W,(0,0,0),(0,0,L),r,r))
        if r<.035: f=np.maximum(np.minimum(np.maximum(np.abs(X)-.022,np.abs(Y)-.10),np.maximum(np.abs(Y)-.022,np.abs(X)-.10)),np.maximum(W-L+.02,L-.28+np.hypot(X,Y)*.9-W)); d=np.minimum(d,f)
        else: d=np.minimum(d,np.maximum(np.hypot(X,Y)-.062,np.abs(W-.82)-.10)); d=np.maximum(d,-np.maximum(np.hypot(X-.02,Y)-.03,L-.08-W))
    return d
# ---- Arme
SR,ER,HRa=V(-.56,.10,1.72),V(-.98,.20,1.27),V(-.92,-.34,1.05); SL,EL,HLa=V(.56,.10,1.72),V(1.02,-.02,1.36),V(.92,-.60,1.60)
KV=nor(V(-.50,-.50,-.66))
def arme(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for S,E,H in((SR,ER,HRa),(SL,EL,HLa)):
        v=nor(H-E); q=nor(np.cross(v,V(1,0,.3)))*.050; d=np.minimum(d,knochenstab(x,y,z,S,E,.062)); d=np.minimum(d,np.minimum(knochenstab(x,y,z,E+q,H+q*.8,.043,1.5),knochenstab(x,y,z,E-q,H-q*.8,.040,1.5)))
    M=HLa+V(-.01,-.10,.02); d=np.minimum(d,su(ell(x-M[0],y-M[1],z-M[2],(.135,.13,.060)),cap(x,y,z,HLa,M,.06),.03)) # Krallenhand, vorgereckt
    for i,(a,L,ho) in enumerate(((-.62,.86,.02),(-.20,1.05,.10),(.18,1.05,.10),(.58,.92,.05),(-1.35,.70,-.04))):
        f=V(s(a),-c(a),0); B=M+f*.12; P=[B,B+f*.17*L+V(0,0,.09+ho*.4),B+f*.32*L+V(0,0,.03+ho*.2),B+f*.43*L+V(0,0,-.17)]; 
        for k,(r0,r1) in enumerate(((.050,.040),(.046,.036),(.046,.007))): d=np.minimum(d,cap(x,y,z,P[k],P[k+1],r0,r1))
    return d
def binden(x,y,z): # Lederfetzen um Oberarm und Unterarm
    d=np.full(x.shape,9.,np.float32)
    for A,B,a,b in((SR,ER,.28,.72),(ER,HRa,.35,.95),(EL,HLa,.10,.62)): t,r,X,Y,W,L=glied(x,y,z,A,B); w=np.arctan2(Y,X); u=(W/.105+w/(2*np.pi)+.2*s(w*2))%1; d=np.minimum(d,np.maximum(r-.105-.040*u,np.maximum(a-t+.05*s(w*3),t-b+.05*s(w*3+1))*L))
    return d
def glied(x,y,z,A,B): v=B-A; L=np.linalg.norm(v); X,Y,W=achse(x,y,z,A,v); return W/L,np.hypot(X,Y),X,Y,W,L
def handR(x,y,z): return griffhand(*(q/.98 for q in achse(x,y,z,HRa,KV)))*.98
KL=1.16
def klinge(x,y,z): # breite, zerfressene Klinge mit abgebrochener Spitze
    X,Y,W=achse(x,y,z,HRa,KV); w=W-.22; b=.125+.075*step(.2,1.,w/KL)-.035*(((w*3.6+.4*s(w*7)+.35*(X>0))%1)**2); en=KL-.26*(X/.2+1)*.5-.05*np.abs(((X/.09)%1)-.5); h=np.abs(X); d=np.maximum(np.maximum(h-b,np.abs(Y)-.046*(1-.70*step(.45,1,h/b))-.004),np.maximum(-w,w-en)); d=np.maximum(d,-(np.hypot(X-.05,w-.78)-.045)); d=np.maximum(d,-np.maximum(np.abs(X)-.030,np.maximum(.024-np.abs(Y),np.abs(w-.36)-.28)))
    p=np.maximum(np.maximum(np.abs(X)-.27,np.abs(W-.20+.25*X*X)-.045),np.abs(Y)-.055); d=np.minimum(d,p); return np.minimum(d,np.maximum(np.maximum(np.abs(X),np.abs(Y))-.075+.1*np.abs(W+.30),np.abs(W+.30)-.07))*.85
def griff(x,y,z): X,Y,W=achse(x,y,z,HRa,KV); return np.maximum(np.hypot(X,Y)-.050-.014*((W/.07+np.arctan2(Y,X)/(2*np.pi))%1),np.abs(W+.03)-.25)
# ---- Unterleib
def becken(x,y,z): a=np.abs(x); d=su(ell(a-.15,y-.03,z-1.03,(.17,.11,.13)),ell(x,y-.10,z-1.02,(.12,.09,.13)),.03); d=np.maximum(d,-(np.hypot(a-.15,z-1.0)-.045)); return np.minimum(d,schaedel(*(q/1.25 for q in(rot(x-.36,y+.40,-.35)+(z-.88,))))*1.25)
def lumpen(x,y,z): # Gurt und morsche Stoffbahnen
    th=np.arctan2(x,-y); r=np.sqrt(x*x+(y*1.10)**2); t=cl((1.08-z)/.70,0,1.2); n=9; q=th/(2*np.pi)*n+.3; k=np.floor(q)%n; u=q-np.floor(q); R=.32+.29*t+.055*u*(.3+t)+.03*np.abs(s(q*np.pi*2))*t; lo_=.50+.20*s(k*2.6)+.16*np.abs(u-.45)*2; sp=np.where(t>.12,(.05+.14*cl(t-.2,0,1)-np.minimum(u,1-u))*2*np.pi*R/n,-9); d=np.maximum(np.maximum(np.abs(r-R)-.034,sp),np.maximum(z-1.08,lo_-z))*.6; return np.minimum(d,np.maximum(np.abs(r-.35)-.045,np.abs(z-1.08-.10*x)-.045))
def schurz(x,y,z): r=np.sqrt(x*x+(y*1.08)**2); t=cl((1.06-z)/.8,0,1.1); R=.42+.24*t+.035*np.abs(((x/.12+.2)%1)-.5)*2*(.3+t); lo_=.34+.30*np.abs(((x/.17+.4)%1)-.5)+.45*(x+.05); k=np.minimum(.150+.04*t-np.abs(x+.05),z-lo_); return np.maximum(np.maximum(np.abs(r-R)-.034,-k),np.maximum(z-1.08,y))*.7
BE=((-1,V(-.17,.03,1.0),V(-.36,-.20,.60),V(-.36,.10,.15)),(1,V(.17,.03,1.0),V(.34,-.30,.60),V(.38,-.16,.15)))
def beine(x,y,z): # Knochenbeine, links nackt
    d=np.full(x.shape,9.,np.float32)
    for sg,H,K,F_ in BE:
        d=np.minimum(d,knochenstab(x,y,z,H,K,.066)); q=V(.045,0,0); d=np.minimum(d,np.minimum(knochenstab(x,y,z,K+q,F_+q*.7,.045,1.5),knochenstab(x,y,z,K-q,F_-q*.7,.036,1.5))); d=su(d,ell(x-K[0],y-K[1]+.09,z-K[2],(.075,.05,.085)),.02); A=V(F_[0],F_[1],.07); d=np.minimum(d,cap(x,y,z,A+V(0,.10,0),A+V(0,-.06,.03),.070))
        for i in(-1,0,1): B=A+V(i*.055,-.10,.01); C=A+V(sg*.03+i*.115,-.30,.035); d=np.minimum(d,np.minimum(cap(x,y,z,B,C,.042,.036),cap(x,y,z,C,C+V(i*.02,-.13,-.055),.038,.010)))
    return np.maximum(np.maximum(d,-z+.004),.02-np.abs(x))
def schienen(x,y,z): # rechts Reste der Beinrüstung, links nur eine Kniekachel
    d=np.full(x.shape,9.,np.float32)
    for sg,H,K,F_ in BE:
        k=np.maximum(np.maximum(ell(x-K[0],y-K[1],z-K[2],(.165,.175,.18)),np.abs(x-K[0])*.6-(y-K[1])*.8-.135),y-K[1]-.03); k=su(k,cap(x,y,z,K+V(0,-.10,.03),K+V(sg*.04,-.36,.13),.075,.010),.015); d=np.minimum(d,k)
        if sg<0: t,r,X,Y,W,L=glied(x,y,z,K,F_); q=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74); p=np.maximum(np.maximum(q-.150-.03*t,.17-t+.05*s(X*40)),t-1.0); p=su(p,np.maximum(q-.180-.03*t,np.abs(t-.90)-.075),.005); d=np.minimum(d,p); T_=V(F_[0],F_[1]-.16,.09); d=np.minimum(d,np.maximum(np.maximum(box(x-T_[0],y-T_[1],z-T_[2],(.135,.24,.10),.03),(z-.09)*.8-(y-T_[1])*.6-.13),.01-z))
    return d
T={'kopf':(schaedelkopf,[(-.50,.50),(-1.02,.04),(1.32,2.56)],.0085,'knochen'),'augen':(augen,[(-.34,.34),(-.80,-.50),(1.86,2.24)],.008,'glut'),'helmrest':(helmrest,[(-.58,.50),(-.98,.10),(2.0,2.90)],.0085,'dunkel'),'haar':(haar,[(-.84,.84),(-.90,.50),(1.22,2.34)],.010,'stoff'),
'rippen':(rippen,[(-.70,.70),(-.40,.76),(.94,2.10)],.0095,'knochen'),'kern':(kern,[(-.50,.50),(-.34,.44),(.94,2.04)],.012,'stoff'),'glut':(glut,[(-.40,.40),(-.32,.04),(1.10,1.98)],.010,'glut'),
'schulter':(schulter,[(.34,1.42),(-.58,.62),(1.10,2.38)],.0095,'dunkel'),'umhang':(umhang,[(-.86,.66),(-.10,.98),(.50,1.94)],.010,'rot'),'geschosse':(geschosse,[(-.64,.82),(.04,1.10),(1.34,2.90)],.009,'eiche'),
'arme':(arme,[(-1.14,1.44),(-1.36,.34),(.92,1.86)],.009,'knochen'),'binden':(binden,[(-1.22,1.18),(-.58,.40),(.88,1.84)],.0095,'leder'),'handR':(handR,[(-1.16,-.66),(-.62,-.08),(.80,1.30)],.0085,'knochen'),
'klinge':(klinge,[(-1.92,-.50),(-1.30,.14),(-.12,1.48)],.009,'silber'),'griff':(griff,[(-1.14,-.72),(-.56,-.12),(.76,1.34)],.009,'leder'),
'becken':(becken,[(-.40,.58),(-.60,.28),(.70,1.22)],.009,'knochen'),'lumpen':(lumpen,[(-.78,.78),(-.72,.72),(.24,1.22)],.010,'stoff'),'schurz':(schurz,[(-.30,.22),(-.74,-.2),(.16,1.10)],.009,'rot'),
'beine':(beine,[(-.60,.64),(-.68,.30),(-.01,1.14)],.0095,'knochen'),'schienen':(schienen,[(-.60,.58),(-.72,.36),(-.01,.84)],.009,'dunkel'),'sockel':T['sockel']}
# --- BLENDER ---
AN=dict(kopf='kopf',augen='kopf',helmrest='kopf',haar='kopf',rippen='rumpf',kern='rumpf',glut='rumpf',schulter='rumpf',umhang='rumpf',geschosse='rumpf',arme='arm',binden='arm',handR='handR',klinge='handR',griff='handR',becken='huefte',lumpen='huefte',schurz='huefte',beine='bein',schienen='bein')
GEW=dict(kopf=2.4,augen=.15,helmrest=1.0,haar=1.0,rippen=2.6,kern=.3,glut=.3,schulter=1.0,umhang=.9,geschosse=.6,arme=2.0,binden=.6,handR=.6,klinge=.9,griff=.15,becken=.5,lumpen=.9,schurz=.35,beine=1.4,schienen=.9)
KLEIN=()
KNOCHEN=dict(kopf=((0,-.12,1.92),'rumpf'),armR=((-.56,.10,1.72),'rumpf'),handR=((-.92,-.30,1.06),'armR'),armL=((.56,.10,1.72),'rumpf'),beinR=((-.17,.03,1.0),'huefte'),beinL=((.17,.03,1.0),'huefte'))
def STEHEN(t): return {'rumpf':((2.5*S(tau*t),1.5*S(tau*t+1),1.5*S(tau*t)),o3),'kopf':((-2*S(tau*t),5*S(tau*t+.8),6*S(2*tau*t)*max(0,S(tau*t))),o3),'armR':((2*S(tau*t+.6),0,0),o3),'armL':((5*S(tau*t+.3),0,4*S(tau*t)),o3)}
def LAUFEN(t): # hinkend, der rechte Fuß schleift
    s_,c_=S(tau*t),math.cos(tau*t); return {'huefte':((6,7*s_,6*s_),(0,0,.02+.05*abs(s_))),'rumpf':((8+3*c_,-8*s_,-8*s_),o3),'kopf':((-10,6*s_,5*s_),o3),'beinR':((15*s_,0,0),(0,0,.02+.05*abs(s_)+.03*max(0,c_))),'beinL':((-22*s_,0,0),(0,0,.08*abs(s_)+.09*max(0,-c_))),'armR':((-8*s_,0,0),(0,0,.04)),'armL':((-8+7*s_,0,4*s_),o3)}
def HIEB(t): # Klinge von unten hochreißen, Kralle schlägt nach
    a=e(0,.34,t)-e(.36,.52,t); b=e(.36,.52,t)-e(.72,1,t); k=e(.50,.62,t)-e(.72,.95,t); return {'huefte':((2*a+7*b,0,16*a-22*b),(0,.04*a-.14*b,.02*a)),'rumpf':((8*a+4*b,6*a,14*a-22*b+18*k),o3),'kopf':((-6*a-8*b,0,-18*a+24*b-14*k),o3),'armR':((10*a-58*b,0,-8*a+16*b),(0,0,.12*a+.05*b)),'handR':((14*a-52*b,0,0),o3),'armL':((-24*b+34*k,0,-8*b+22*k),o3),'beinR':((-9*a+11*b,0,0),(0,0,.06*a+.07*b)),'beinL':((7*a-12*b,0,0),(0,0,.05*a+.07*b))}
CLIPS=dict(Stehen=(72,STEHEN),Laufen=(36,LAUFEN))
