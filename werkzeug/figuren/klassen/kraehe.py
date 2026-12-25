# Aaskrähe: ein zerzauster Aasvogel im Flug, Eisenhaube und Schnabelscheide, Knochenkette, Beute in den Krallen. Schwebt über dem Boden, Blick nach -y
ZK=2.05 # Flughöhe des Rumpfs
def blatt(x,y,z,A,B,N,w,dick=.030,riss=0): # Schwungfeder: kantiges Blatt mit Kiel von A nach B, N Flächennormale, Breite w
    A,B,N=map(np.asarray,(A,B,N)); L=np.linalg.norm(B-A); v=(B-A)/L; e=np.cross(v,N); e=e/np.linalg.norm(e); n=np.cross(e,v); r=(x-A[0],y-A[1],z-A[2]); a,b,k=(r[0]*q[0]+r[1]*q[1]+r[2]*q[2] for q in(e,n,v)); t=cl(k/L,0,1)
    br=w*np.minimum(.45+1.6*t,1)*np.minimum(1,(1.02-t)*3.2); b=b+.22*a*a/w*1.5-.05*L*t*t; d=np.maximum(np.abs(a)-br,np.maximum(np.maximum(k-L,-k),np.abs(b)-dick+.022*np.abs(a)/w)); d=np.minimum(d,np.maximum(np.maximum(np.abs(a)+np.abs(b)-dick-.014,k-L*.93),-k))
    if riss: d=np.maximum(d,-np.maximum(np.abs(k-L*riss-.9*np.abs(a))-.020,.012-a)) # Kerbe in der Fahne
    return d*.8
# ---- Rumpf
def rumpf(x,y,z):
    w=z-ZK; d=ell(x,y+.02,w,(.30,.56,.29)); d=su(d,cap(x,y,w,(0,-.36,.08),(0,-.70,.22),.215,.165),.08); d=su(d,cap(x,y,w,(0,.36,.0),(0,.66,-.02),.18,.10),.08); R=np.random.RandomState(5); Q=[]
    for j,(yy,r,n,L) in enumerate(((-.62,.15,7,.34),(-.42,.20,8,.40),(-.14,.26,8,.42),(.16,.26,8,.42),(.42,.18,6,.40))): # Gefieder in Ringen, Kragen gesträubt
        for i in range(n): th=(i+.5*(j%2))/n*2*np.pi; N=V(s(th),0,c(th)); Q.append(straehne(R,V(r*s(th),yy,ZK+r*c(th)+(.16 if j==0 else .08 if j==1 else 0)),N*(.75 if j<2 else .38)+V(0,.9,0),N,L,.24,.06))
    return np.minimum(d,zotten(x,y,z,Q))
def schweif(x,y,z): # gefächerter, zerrissener Schwanz
    d=np.full(x.shape,9.,np.float32)
    for i in range(7): q=(i-3)/3; L=(.78,.98,.70,1.02,.86,.60,.92)[i]; d=np.minimum(d,blatt(x,y,z,(q*.07,.52,ZK-.01+.022*(i%2)),(q*.52,.55+L*(1-.16*q*q),ZK-.10+.030*(i%2)),(0,.1,1),.105,riss=(0,.62,.5,0,.7,0,.55)[i]))
    return d
# ---- Kopf: K0 Mitte
KM=V(0,-.86,ZK+.27)
def kk(x,y,z): Y,W=rot(y-KM[1],z-KM[2],-.18); return np.abs(x),Y,W
def aug(a,Y,W): u,v=rot(Y+.075,W-.035,-.42); return np.maximum(np.abs(v)-.088+.38*np.abs(u),np.abs(u)-.145)
def kform(a,Y,W): d=ell(a,Y,W,(.195,.265,.200)); return np.maximum(d,a*.88+W*.47-.185)
def kopfk(x,y,z):
    a,Y,W=kk(x,y,z); d=kform(a,Y,W); d=np.maximum(d,-np.maximum(aug(a,Y,W),.10-a)); R=np.random.RandomState(6); Q=[]
    for i,(q,yy,ww) in enumerate(((0,.06,.16),(-.10,.12,.13),(.10,.12,.13),(0,.20,.08),(-.16,.14,.0),(.16,.14,.0),(-.13,.10,-.12),(.13,.10,-.12),(0,-.12,-.17),(-.07,.0,-.18),(.07,.0,-.18))): N=nor(V(q,0,ww)); Q.append(straehne(R,KM+V(q,yy,ww),V(q*2,.85,.55 if ww>.05 else -.55 if ww<-.05 else 0),N,.34,.19,.04))
    return np.minimum(d,zotten(x,y,z,Q))
def auge(x,y,z): a,Y,W=kk(x,y,z); return np.maximum(np.maximum(aug(a,Y,W)-.002,kform(a,Y,W)+.010),.085-a)
def schnabel(x,y,z): # klobiger Aasschnabel, offen, Zunge fehlt; Oberschnabel mit Haken
    a,Y,W=kk(x,y,z); t=cl((-Y-.12)/.60,0,1); ob=W-(.075-.16*t**2.4); o=np.maximum(np.maximum(a*.82+np.abs(ob)*.60-(.105-.070*t),np.maximum(-Y-.74,Y+.10)),np.maximum(-ob-.055-.10*(t>.88)*(t-.88)/.12,ob-.080+.03*t)); o=np.minimum(o,cap(a,Y,W,(0,-.70,-.045),(0,-.735,-.205),.040,.012))
    Y2,W2=rot(Y+.10,W+.075,-.40); t2=cl(-Y2/.50,0,1); u=np.maximum(np.maximum(a*.85+np.abs(W2)*.55-(.088-.055*t2),np.abs(W2)-.046+.02*t2),np.maximum(-Y2-.50,Y2-.04)); return np.minimum(o,u)
def eisen(x,y,z): # Haube mit Brauenleiste und Dornen, Halsring mit Kette
    a,Y,W=kk(x,y,z); g=kform(a,Y,W); r=np.maximum(np.maximum(-Y-.225,Y-.15-.06*np.abs(((W/.10)%1)-.5)),.035-W+.25*np.maximum(Y,0)); d=np.maximum(np.maximum(g-.040,-g-.025),r); d=np.maximum(d,-(aug(a,Y,W)-.014)); u,v=rot(Y+.075,W-.035,-.42); d=np.minimum(d,np.maximum(np.maximum(np.abs(v-.076)-.030,np.abs(u)-.180),np.maximum(np.abs(g-.040)-.046,.04-a)))
    for p,q in(((0,-.20,.14),(0,-.30,.36)),((0,-.05,.18),(0,-.02,.50)),((0,.08,.16),(0,.22,.42))): d=np.minimum(d,cap(a,Y,W,p,q,.056,.010))
    return d
def ring(x,y,z): # Halsring, zerrissene Kette, Brustplatte
    A=V(0,-.52,ZK+.14); X,Y,W=achse(x,y,z,A,V(0,-.80,.38)); r=np.hypot(X,Y); d=np.maximum(np.abs(r-.262)-.036,np.abs(W)-.062)
    for i in range(7): w=(i+.5)/7*2*np.pi; d=np.minimum(d,cap(X,Y,W,(.27*s(w),.27*c(w),0),(.44*s(w),.44*c(w),0),.050,.010))
    for i in range(4): p=V(.02*(i%2),-.60+.035*i,ZK-.20-.125*i); u,v=(x-p[0],y-p[1]) if i%2 else (y-p[1],x-p[0]); w=z-p[2]; d=np.minimum(d,np.hypot(np.hypot(u,np.maximum(np.abs(w)-.032,0))-.056,v)-.027)
    return d
def beute(x,y,z): # Krallen und der Schädel darin
    d=np.full(x.shape,9.,np.float32); a=np.abs(x)
    d=np.minimum(d,cap(a,y,z,(.13,.22,ZK-.18),(.12,.12,ZK-.46),.046,.036)); P=V(.12,.12,ZK-.47)
    for e in((.02,-.16,-.06),(.10,-.09,-.07),(-.06,-.10,-.07),(.02,.13,-.05)): M=P+V(*e); d=np.minimum(d,np.minimum(cap(a,y,z,P,M,.036,.032),cap(a,y,z,M,M+V(e[0]*.2,e[1]*.35,-.13),.032,.008)))
    return d
def schae(x,y,z): # Schädel, baumelt unter den Krallen
    X,Y,W=x,y-.10,z-(ZK-.70); a=np.abs(X); d=ell(X,Y-.02,W-.03,(.155,.185,.155)); d=su(d,box(X,Y+.09,W+.115,(.085,.075,.075),.02),.04); d=np.maximum(d,-np.maximum(np.hypot(a-.068,W-.005)-.048,Y+.06)); d=np.maximum(d,-np.maximum(a+np.abs(W+.075)-.036,Y+.10)); return np.maximum(d,-np.maximum(np.abs(a-.030)-.008,np.maximum(W+.13,Y+.12)))
# ---- Flügel: Arm in drei Gliedern, Handschwingen gespreizt, Deckfedern darüber
FA=[V(.18,-.16,ZK+.14),V(.60,-.34,ZK+.46),V(1.06,-.40,ZK+.80),V(1.42,-.22,ZK+.98)]
def fluegel(x,y,z):
    d=np.full(x.shape,9.,np.float32); a=np.abs(x); R=np.random.RandomState(8)
    for i in range(3): d=np.minimum(d,cap(a,y,z,FA[i],FA[i+1],.115-.025*i,.090-.025*i))
    n=13
    for i in range(n): # Schwungfedern
        t=i/(n-1); k=t*3; j=min(int(k),2); A=FA[j]+(FA[j+1]-FA[j])*(k-j); w=.10+1.30*t**1.5; L=(.70+.42*t)*R.uniform(.82,1.10); D=V(s(w),c(w),-.16+.62*s(w)*t); d=np.minimum(d,blatt(a,y,z,A+V(0,.02,-.02-.022*(i%2)),A+D*L,(-.45,.15,.9),.118,riss=(0,.6,0,.72,.5)[i%5]))
    for i in range(9): # Deckfedern
        t=(i+.4)/9; k=t*3; j=min(int(k),2); A=FA[j]+(FA[j+1]-FA[j])*(k-j); w=.05+1.10*t**1.5; d=np.minimum(d,blatt(a,y,z,A+V(0,-.04,.050),A+V(s(w),c(w),-.06+.55*s(w)*t)*R.uniform(.34,.42)+V(0,0,.03),(-.45,.1,.9),.110,.032))
    return np.maximum(d,.10-a)
def beschlag(x,y,z): # Eisenschienen auf dem Flügelbug mit Dornen
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    for i in range(2):
        A,B=FA[i],FA[i+1]; u=B-A; L=np.linalg.norm(u); v=u/L; e=cap(a,y,z,A+u*.14,A+u*.90,.150-.022*i,.128-.022*i); h=(a-A[0])*v[0]+(y-A[1])*v[1]+(z-A[2])*v[2]; n=nor(V(0,-.75,.66)); f=(a-A[0])*n[0]+(y-A[1])*n[1]+(z-A[2])*n[2]; m=np.cross(v,n); gr=np.abs((a-A[0])*m[0]+(y-A[1])*m[1]+(z-A[2])*m[2]); e=np.maximum(e,(gr*.72+f*.72-.118+.014*i))-.040*cl(1-gr/.045,0,1)-.010*noise(x,y,z,9,4); d=np.minimum(d,np.maximum(np.maximum(np.abs(e)-.026,-f+.030+.03*np.abs(((h/.16)%1)-.5)),np.maximum(h-L*.92,L*.12-h)))
        d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.012)-.036,-f+.02),np.minimum(np.abs(h-L*.86)-.035,np.abs(h-L*.17)-.035)))
    for p,q,r in((FA[1]+V(0,-.10,.08),V(.56,-.66,ZK+.84),.062),(FA[2]+V(0,-.06,.05),V(1.06,-.68,ZK+1.10),.054),(FA[0]*.5+FA[1]*.5+V(0,-.09,.09),V(.32,-.50,ZK+.68),.050)): d=np.minimum(d,cap(a,y,z,p,q,r,.010))
    return np.maximum(d,.08-a)
T={'rumpf':(rumpf,[(-.62,.62),(-.92,1.02),(ZK-.62,ZK+.66)],.0095,'stoff'),'schweif':(schweif,[(-.72,.72),(.44,1.68),(ZK-.30,ZK+.14)],.0095,'stoff'),'kopfk':(kopfk,[(-.44,.44),(-1.18,-.30),(ZK-.14,ZK+.74)],.0085,'stoff'),'auge':(auge,[(-.22,.22),(-1.12,-.74),(ZK+.14,ZK+.46)],.007,'glut'),'schnabel':(schnabel,[(-.16,.16),(-1.64,-.86),(ZK-.16,ZK+.52)],.0085,'knochen'),
'eisen':(lambda x,y,z:np.minimum(eisen(x,y,z),9),[(-.30,.30),(-1.24,-.56),(ZK+.16,ZK+.88)],.0085,'dunkel'),'ring':(ring,[(-.50,.50),(-.86,-.20),(ZK-.72,ZK+.60)],.009,'dunkel'),'beute':(lambda x,y,z:np.minimum(beute(x,y,z),schae(x,y,z)),[(-.32,.32),(-.22,.38),(ZK-1.02,ZK-.10)],.0085,'knochen'),
'fluegel':(fluegel,[(-2.72,2.72),(-.60,1.24),(ZK-.22,ZK+1.95)],.0105,'stoff'),'beschlag':(beschlag,[(-1.34,1.34),(-.76,.0),(ZK+.04,ZK+1.18)],.0095,'dunkel'),'sockel':T['sockel']}
# --- BLENDER ---
AN=dict(rumpf='rumpf',schweif='schwanz',kopfk='kopf',auge='kopf',schnabel='kopf',eisen='kopf',ring='rumpf',beute='kralle',fluegel='arm',beschlag='arm')
GEW=dict(rumpf=2.2,schweif=1.0,kopfk=1.2,auge=.12,schnabel=.7,eisen=1.0,ring=1.1,beute=1.2,fluegel=4.4,beschlag=1.5)
KLEIN=()
KNOCHEN=dict(huefte=((0,0,2.05),None),rumpf=((0,0,2.05),'huefte'),kopf=((0,-.62,2.24),'rumpf'),armR=((-.18,-.10,2.19),'rumpf'),armL=((.18,-.10,2.19),'rumpf'),schwanz=((0,.48,2.05),'rumpf'),kralle=((0,.16,1.88),'rumpf'))
# Flügel hoch: armL um y mit -Grad, armR mit +Grad. Vier Schläge in Stehen, zwei in Laufen, damit alles glatt schließt
def SCHLAG(w,h,tief=0): f=S(w); v=math.cos(w); return {'armL':((-10*v,-(h*f-10-tief),0),o3),'armR':((-10*v,h*f-10-tief,0),o3)}
def STEHEN(t): w=4*tau*t; q=tau*t; return {**SCHLAG(w,34),'huefte':((-14,3*S(q),5*S(q)),(.05*S(q),0,-.07*S(w-.5)+.05*S(q))),'kopf':((14+3*S(w),0,16*S(q+.6)),o3),'schwanz':((9*S(w-1),0,0),o3),'kralle':((10+8*S(q*2),0,0),o3)}
def LAUFEN(t): w=2*tau*t; q=tau*t; return {**SCHLAG(w,42),'huefte':((9,4*S(q),0),(0,0,-.09*S(w-.5))),'kopf':((-5+3*S(w),0,4*S(q)),o3),'schwanz':((8*S(w-1),0,0),o3),'kralle':((26+6*S(w-.8),0,0),o3)}
def HIEB(t): # aufbäumen, Flügel hoch, herabstoßen und hacken
    a=e(0,.30,t)-e(.32,.48,t); b=e(.32,.48,t)-e(.70,1,t); f=S(4*tau*e(.62,1,t))*(1-e(.9,1,t))*(t>.62); h=-10+44*a-22*b+20*f; k=e(.48,.54,t)-e(.54,.62,t); return {'huefte':((-26*a+34*b,0,0),(0,.22*a-.62*b,.26*a-.66*b)),'armL':((12*a+16*b,-h,-14*b),o3),'armR':((12*a+16*b,h,14*b),o3),'kopf':((-16*a+6*b+34*k,0,0),(0,-.10*k,0)),'schwanz':((-14*a+18*b,0,0),o3),'kralle':((-10*a-38*b,0,0),o3)}
CLIPS=dict(Stehen=(72,STEHEN),Laufen=(24,LAUFEN))
