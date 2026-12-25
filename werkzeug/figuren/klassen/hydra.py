# Die Dreizüngige: gedrungene Moorhydra, drei Schädelhäupter an langen Hälsen, Knochenkamm, rostige Ketten und Moosfetzen
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
# Hälse: Mitte ragt auf, die äußeren kommen seitlich nach vorn
HALS=[([V(0,-.30,1.55),V(0,-.10,2.75),V(0,.30,3.70),V(0,-.75,3.62)],.36,.215,V(0,-.90,-.42),1.18),
([V(-.42,-.42,1.45),V(-1.05,-.10,1.90),V(-1.62,.05,3.05),V(-1.42,-.98,2.68)],.31,.185,V(-.22,-.95,-.30),1.0),
([V(.42,-.42,1.45),V(1.10,-.15,1.60),V(1.95,-.05,2.55),V(1.62,-1.12,1.98)],.31,.185,V(.26,-.95,-.12),1.0)]
KU=[bez(P,60) for P,*_ in HALS]
def hals(i):
    B=KU[i]; _,r0,r1,_,_=HALS[i]; T_=np.gradient(B,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True)
    lo,hi=B.min(0)-.5,B.max(0)+.5
    def f(x,y,z):
        d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:]); I=tuple(slice(*np.searchsorted(a,(u,o))) for a,u,o in zip(ax,lo,hi))
        if min(k.stop-k.start for k in I)<2: return d
        X=np.stack([x[I],y[I],z[I]],-1); D=np.full(X.shape[:3],9.,np.float32); J=np.zeros(X.shape[:3],np.float32)
        for k in range(59): v=B[k+1]-B[k]; h=cl(((X-B[k])@v)/(v@v),0,1); q=np.sqrt(((X-B[k]-h[...,None]*v)**2).sum(-1)); e=q<D; D=np.where(e,q,D); J=np.where(e,k+h,J)
        t=J/59; j=J.astype(int); Ta=T_[j]; o=X-B[j]; vo=np.array([0,-1,0])-Ta*Ta[...,1:2]*-1; vo=vo/(np.linalg.norm(vo,axis=-1,keepdims=True)+1e-6); ba=(o*vo).sum(-1)/(D+1e-3) # 1 = Bauchseite
        L=t*{0:15,1:14,2:14}[i]; r=r0+(r1-r0)*t**.8; bau=step(.25,.55,ba); pl=((L%1)-.5); w=.030*(np.abs(pl)*2)**2*bau; sch=.022*np.maximum(0,s(np.arctan2(ba,(o*np.cross(Ta,vo)).sum(-1)/(D+1e-3))*7+3.1*(np.floor(L*1.6)%2))*s(L*1.6*pi))*(1-bau)
        d[I]=D-r+w*1.7-sch*1.5-.012+.6*furchen(x[I],y[I],z[I],7,.040)*(1-.6*bau); return d
    return f,[(lo[k],hi[k]) for k in range(3)]
HF=[hals(i) for i in range(3)]
def furchen(x,y,z,f=6,k=.045): return k*step(.075,.0,np.abs(noise(x,y,z,f,11)))+k*.7*step(.05,.0,np.abs(noise(x,y,z,f*1.9,12)))-.035*noise(x,y,z,f*2.4,13) # rissige, warzige Haut
def leib(x,y,z): # schwerer Rumpf, tief über dem Boden
    d=ell(x,y-.30,z-.95,(.92,1.10,.74)); d=su(d,ell(x,y+.30,z-1.22,(.74,.52,.62)),.25); d=su(d,cap(np.abs(x),y,z,(.55,-.25,1.25),(.86,-.45,.86),.34,.27),.14); d=su(d,cap(np.abs(x),y,z,(.62,.80,.82),(.98,.70,.50),.38,.28),.14)
    return ss(d,ell(x,y+.98,z-1.02,(.66,.42,.50)),.05)+furchen(x,y,z)
def beine(x,y,z): # vier schwere Stampfer mit Krallen
    a=np.abs(x); d=su(cap(a,y,z,(.86,-.45,.86),(1.08,-.66,.40),.27,.20),cap(a,y,z,(1.08,-.66,.40),(1.06,-.76,.13),.20,.23),.08); d=np.minimum(d,su(cap(a,y,z,(.98,.70,.50),(1.16,.72,.30),.28,.22),cap(a,y,z,(1.16,.72,.30),(1.18,.62,.13),.22,.23),.08))
    for i in(-1,0,1): d=su(d,cap(a,y,z,(1.06+i*.13,-.86,.10),(1.08+i*.20,-1.08,.09),.095,.075),.04); d=su(d,cap(a,y,z,(1.18+i*.13,.52,.10),(1.20+i*.20,.30,.09),.095,.075),.04)
    return np.maximum(d+furchen(x,y,z,7,.035),-z)
def krallen(x,y,z):
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    for i in(-1,0,1): d=np.minimum(d,np.minimum(cap(a,y,z,(1.08+i*.20,-1.10,.12),(1.10+i*.26,-1.36,.03),.075,.012),cap(a,y,z,(1.20+i*.20,.28,.12),(1.22+i*.26,.02,.03),.075,.012)))
    return np.maximum(d,-z)
SW=bez([V(0,1.15,.80),V(.10,1.95,.55),V(1.10,2.15,.18),V(1.65,1.45,.22),V(1.85,1.10,.55)],50)
def schwanz(x,y,z): d,t=tube(x,y,z,SW,lambda t:.42*(1-t)**.85+.03); return np.maximum(d*.9+.030*np.abs(s(t*40))+.5*furchen(x,y,z,7,.04),-z)
def kopfhaut(x,y,z,i): # breiter Schlangenschädel, Maul weit offen
    B,ri,k=KU[i][-1],nor(HALS[i][3]),HALS[i][4]; X,Y,W=lok(x,y,z,B,ri,(0,0,1)); X,Y,W=X/k,Y/k,W/k; a=np.abs(X); return X,Y,W,a,k
def koepfe(x,y,z): # Knochenplatten: Oberschädel mit Hörnern, Unterkiefer
    d=np.full(x.shape,9.,np.float32)
    for i in range(3):
        X,Y,W,a,k=kopfhaut(x,y,z,i); q=ell(X,Y-.06,W-.02,(.265,.190,.30)); t=cl((W-.10)/.62,0,1); sn=np.maximum(np.maximum(a-.215+.085*t,Y-.185+.12*t),np.maximum(-Y-.02,np.abs(W-.40)-.36)); sn=np.maximum(sn,(a+Y-.285+.12*t)*.72); q=su(q,sn,.05)
        b1,b2=rot(a-.19,W-.20,-.42); q=su(q,box(b1,Y-.185-.10*(a-.19),b2,(.075,.045,.25),.015),.02); q=ss(q,ell(a-.195,Y-.095,W-.215,(.085,.062,.095)),.012); q=ss(q,ell(a-.06,Y-.10,W-.73,(.026,.045,.05)),.01)
        X2,Y2=X,Y; c_,s_=c(.62),s(.62); Yk,Wk=(Y+.05)*c_+(W+.05)*s_,-(Y+.05)*s_+(W+.05)*c_; t=cl(Wk/.70,0,1); uk=np.maximum(np.maximum(a-.205+.095*t,np.abs(Yk+.055)-.055+.02*t),np.abs(Wk-.36)-.38); uk=ss(uk,np.maximum(np.maximum(a-.13+.06*t,-(Yk+.07)),np.abs(Wk-.36)-.33),.015); q=np.minimum(q,uk)
        for p0,p1,r in(((.17,.15,-.08),(.40,.42,-.52),.085),((.23,.02,-.10),(.50,.02,-.42),.070),((.24,-.12,-.02),(.44,-.30,-.26),.055)): q=su(q,cap(a,Y,W,p0,p1,r,.010),.02)
        d=np.minimum(d,q*k)
    return d*.92+.018*step(.05,0,np.abs(noise(x,y,z,8,8)))+.5*narben(x,y,z,30,3,[(-1.9,2.1),(-1.7,-.5),(1.8,4.0)],.3,.012,.03)
def zaehne(x,y,z):
    d=np.full(x.shape,9.,np.float32); c_,s_=c(.62),s(.62)
    for i in range(3):
        X,Y,W,a,k=kopfhaut(x,y,z,i); q=9
        for j,(w,l) in enumerate(((.70,.26),(.58,.12),(.46,.19),(.34,.11),(.23,.14))): b=.200-.085*cl((w-.10)/.62,0,1)-.02; q=np.minimum(q,cap(a,Y,W,(b,-.0,w),(b-.005,-l,w+.02),.036,.006))
        Yk,Wk=(Y+.05)*c_+(W+.05)*s_,-(Y+.05)*s_+(W+.05)*c_
        for w,l in((.66,.20),(.54,.11),(.42,.15),(.30,.10)): b=.185-.095*w/.70; q=np.minimum(q,cap(a,Yk,Wk,(b,-.03,w),(b,l-.02,w+.01),.033,.006))
        d=np.minimum(d,q*k)
    return d
def augen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i in range(3): X,Y,W,a,k=kopfhaut(x,y,z,i); d=np.minimum(d,ell(a-.180,Y-.090,W-.215,(.055,.036,.055))*k)
    return d
def zungen(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i in range(3):
        X,Y,W,a,k=kopfhaut(x,y,z,i); m=cap(X,Y,W,(0,-.10,.05),(0,-.24,.55),.075,.055); m=np.minimum(m,cap(a,Y,W,(.0,-.24,.54),(.0,-.34,.80),.052,.038)); m=su(m,cap(a,Y,W,(.0,-.34,.78),(.12,-.36,1.06),.036,.010),.01); m=np.minimum(m,ell(X,Y+.03,W+.0,(.17,.10,.22))); d=np.minimum(d,m*k)
    return d
KA=[]
for i,(B,(P,r0,r1,_,_)) in enumerate(zip(KU,HALS)): # Knochendornen auf Nacken und Rücken
    T_=np.gradient(B,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True)
    for j,k in enumerate(range(8,56,8)): n=V(0,1,0)-T_[k]*T_[k][1]; n=nor(n+T_[k]*-.35); r=r0+(r1-r0)*(k/59)**.8; KA+=[(B[k]+m*r*.7,B[k]+m*(r+(.50 if sg==0 else .30)-.035*j),.095-.006*j) for sg in(-1,0,1) for m in[nor(n+np.cross(n,T_[k])*sg*1.05)]]
for j in range(6): KA.append((V(0,.20+.26*j,1.60-.10*j-.035*j*j),V(0,.42+.32*j,2.22-.18*j-.035*j*j),.13-.010*j)); 
for j in range(5):
    for sg in(-1,1): KA.append((V(sg*.40,.20+.27*j,1.48-.09*j-.03*j*j),V(sg*.62,.36+.32*j,1.88-.13*j-.03*j*j),.10-.008*j))
def kamm(x,y,z):
    d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for p,q,r in KA:
        I=tuple(slice(*np.searchsorted(a,(min(u,o)-r-.03,max(u,o)+r+.03))) for a,u,o in zip(ax,p,q))
        if min(k.stop-k.start for k in I)>1: d[I]=np.minimum(d[I],cap(x[I],y[I],z[I],p,q,r,.008))
    return d
def ringe(x,y,z): # rostige Halseisen
    d=np.full(x.shape,9.,np.float32)
    for i,k in((0,20),(1,24),(2,24)):
        B=KU[i]; X,Y,W=lok(x,y,z,B[k],B[k+1]-B[k-1],(0,1,.1)); r=HALS[i][1]+(HALS[i][2]-HALS[i][1])*(k/59)**.8+.035; g=np.hypot(X,Y); q=np.maximum(np.abs(g-r)-.045,np.abs(W)-.105); q=su(q,np.maximum(np.abs(g-r-.02)-.045,np.abs(np.abs(W)-.085)-.026),.006)
        for j in range(6): w=j*pi/3+.3; q=su(q,dorn(X,Y,W,(c(w)*r,s(w)*r,0),(c(w)*(r+.24),s(w)*(r+.24),0),.055),.012)
        d=np.minimum(d,q)
    return d+hammer(x,y,z,.006)
def rippen(x,y,z): # aufgerissene Brust, die Rippen liegen frei
    d=np.full(x.shape,9.,np.float32); a=np.abs(x)
    for i in range(5):
        h=1.36-.17*i; P=bez([V(.04,-.86+.03*i,h-.06),V(.40,-1.08+.05*i,h-.16),V(.84-.02*i,-.72,h+.10),V(.86-.03*i,-.05,h+.30)],14)
        for p,q in zip(P,P[1:]): d=np.minimum(d,cap(a,y,z,p,q,.058-.004*i)) if i!=2 else np.minimum(d,np.where((x<0)|(a<.42-.1*s(z*40)),cap(a,y,z,p,q,.052),9)*.8)
    return su(d,cap(x,y,z,(0,-.86,1.50),(0,-.80,.62),.075,.05),.03)+.012*np.abs(noise(x,y,z,12,9))
def ketten(x,y,z): return np.minimum(kettenzug(x,y,z,glieder(bez([KU[0][20]+V(.30,-.25,-.1),V(.60,-1.05,1.30),V(1.0,-.70,1.45),KU[2][24]+V(0,-.28,-.05)],50),.19),.075,.036),kettenzug(x,y,z,glieder(bez([KU[1][24]+V(-.0,-.30,-.05),V(-1.10,-1.05,1.60),V(-1.15,-.95,.80),V(-1.0,-1.0,.62)],50),.19),.075,.036))
R_=np.random.RandomState(7); MO=[]
for i,(k,j) in enumerate([(k,j) for k in(0,1,2) for j in(14,24,34)]): q=KU[k][j]; MO.append(straehne(R_,q+V(.22*(-1)**i,-.12,-.05),V(.15*(-1)**i,-.2,-1),V(0,-1,.2),.62+.2*(i%3),.19,.1))
for i in range(16): # Schilf und Tang hängen vom Rücken
    sg=-1 if i%2 else 1; y0=-.35+.115*i; MO.append(straehne(R_,V(sg*(.55+.12*(i%3)),y0*.95+.1,1.48-.16*max(0,y0)-.06*(i%3)),V(sg*.75,.05,-.75),V(sg,0,.6),.80+.20*(i%4),.20,.35))
def moos(x,y,z): return zotten(x,y,z,MO)
haelse,HG=bund(*HF)
T={'leib':(leib,[(-1.36,1.36),(-.98,1.50),(.10,1.94)],.0125,'moor'),'haelse':(haelse,HG,.0110,'moor'),'beine':(beine,[(-1.50,1.50),(-1.24,1.10),(-.01,1.24)],.0110,'moor'),'schwanz':(schwanz,[(-.50,2.05),(.70,2.40),(-.01,1.26)],.0110,'moor'),
'koepfe':(koepfe,[(-2.30,2.40),(-2.10,.10),(1.40,4.30)],.0095,'knochen'),'zaehne':(zaehne,[(-2.0,2.2),(-2.10,-.60),(1.30,3.90)],.0085,'knochen'),'augen':(augen,[(-2.0,2.2),(-1.70,-.60),(1.70,3.90)],.0085,'glut'),'zungen':(zungen,[(-2.0,2.3),(-2.40,-.60),(1.20,3.90)],.0095,'rot'),
'kamm':(kamm,[(-2.2,2.4),(-.80,2.30),(.70,4.30)],.0100,'knochen'),'ringe':(ringe,[(-2.0,2.10),(-.85,.60),(1.30,3.40)],.0095,'kupfer'),'ketten':(ketten,[(-1.80,1.90),(-1.20,.10),(.50,2.60)],.0090,'silber'),'moos':(moos,[(-1.90,2.10),(-1.0,1.90),(.10,3.60)],.0110,'gruen'),'rippen':(rippen,[(-1.1,1.1),(-1.12,.22),(.50,1.78)],.0100,'knochen'),'krallen':(krallen,[(-1.56,1.56),(-1.42,.36),(-.01,.24)],.0085,'knochen'),
'sockel':(lambda x,y,z:sockel(x/1.7,(y-.2)/1.7,z),[(-2.0,2.0),(-1.8,2.2),(-.38,.06)],.018,'fels')}
# Köpfe, Zähne, Augen und Zungen je Hals trennen, damit jeder für sich zubeißt
def _nur(f,i): return lambda x,y,z:np.where(np.stack([(x-KU[k][-1][0])**2+(z-KU[k][-1][2])**2 for k in range(3)]).argmin(0)==i,f(x,y,z),.3)
for _n in('koepfe','zaehne','augen','zungen'):
    f_,g_,h_,m_=T.pop(_n)
    for i in range(3): b_=KU[i][-1]; q_=[(b_[0]-.95,b_[0]+.95),(b_[1]-1.35,b_[1]+.75),(b_[2]-1.05,b_[2]+.85)]; T[_n+str(i)]=(_nur(f_,i),[(max(u[0],v[0]),min(u[1],v[1])) for u,v in zip(g_,q_)],h_,m_)
T.pop('haelse'); T.pop('ringe')
for i in range(3): T['hals%d'%i]=(HF[i][0],HF[i][1],.0110,'moor')
T['ringe']=(ringe,[(-2.0,2.10),(-.85,.60),(1.30,3.40)],.0095,'silber')
# --- BLENDER ---
_T=('koepfe','zaehne','augen','zungen')
AN=dict(leib='huefte',beine='huefte',schwanz='schwanz',kamm='huefte',ringe='huefte',ketten='huefte',moos='huefte',krallen='huefte',rippen='huefte',**{n+str(i):'kopf%d'%i for n in _T for i in range(3)},**{'hals%d'%i:'hals%d'%i for i in range(3)})
GEW=dict(leib=1.7,beine=1.3,schwanz=.9,kamm=1.2,ringe=.9,ketten=.6,moos=1.1,krallen=.5,rippen=1.2,**{'koepfe%d'%i:1.5 for i in range(3)},**{'zaehne%d'%i:.55 for i in range(3)},**{'augen%d'%i:.07 for i in range(3)},**{'zungen%d'%i:.22 for i in range(3)},**{'hals%d'%i:1.1 for i in range(3)})
KLEIN=()
KNOCHEN=dict(hals0=((0,-.20,1.6),'huefte'),hals1=((-.42,-.35,1.5),'huefte'),hals2=((.42,-.35,1.5),'huefte'),kopf0=((0,-.60,3.60),'hals0'),kopf1=((-1.42,-.85,2.75),'hals1'),kopf2=((1.62,-1.0,2.05),'hals2'),schwanz=((0,1.1,.8),'huefte'))
def STEHEN(t): return {'huefte':((.8*S(tau*t),0,0),(0,0,.0)),'schwanz':((0,0,7*S(tau*t)),o3),**{'hals%d'%i:((2.5*S(tau*t+i*2.1),2*S(tau*t+i*1.7+1),4*S(tau*t+i*2.1+.6)),o3) for i in range(3)},**{'kopf%d'%i:((5*S(tau*t+i*2.1+1),0,6*S(tau*t+i*1.3)),o3) for i in range(3)}}
def LAUFEN(t): return {'huefte':((2*S(2*tau*t),3*S(tau*t),4*S(tau*t)),(.05*S(tau*t),0,.03+.05*abs(S(tau*t)))),'schwanz':((0,0,-14*S(tau*t)),o3),**{'hals%d'%i:((4*S(tau*t+i*2.1),0,-5*S(tau*t+i*.8)),o3) for i in range(3)},**{'kopf%d'%i:((-4*S(tau*t+i*2.1),0,5*S(tau*t+i)),o3) for i in range(3)}}
def HIEB(t): # die Häupter stoßen nacheinander zu
    q={'huefte':((5*(e(.2,.5,t)-e(.75,1,t)),0,0),(0,-.10*(e(.2,.5,t)-e(.75,1,t)),0)),'schwanz':((0,0,18*S(tau*t)),o3)}
    for i,o in((1,.0),(0,.12),(2,.24)): a=e(.0+o,.22+o,t)-e(.24+o,.36+o,t); w=e(.24+o,.36+o,t)-e(.50+o,.74+o,t); q['hals%d'%i]=((-14*a+26*w,0,0),(0,.10*a-.16*w,.0)); q['kopf%d'%i]=((-16*a+4*w,0,0),o3)
    return q
CLIPS=dict(Stehen=(84,STEHEN),Laufen=(48,LAUFEN))
