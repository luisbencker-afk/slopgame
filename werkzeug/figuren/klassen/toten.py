# Totengräber: gebeugter Klotz mit Schlapphut und Schädelmaske, geschliffene Grabschaufel zweihändig, Sargdeckel an Ketten auf dem Rücken
hammer=lambda x,y,z,a=.0035: .3*a*(noise(x,y,z,24,3)+.5*noise(x,y,z,60,4)) # ruhige Flächen: Hammerschlag überlebt das Verkleinern nicht
KO=np.array([0,-.34,2.04]) # Kopfmitte
SR,SL=np.array([-.68,-.66,1.44]),np.array([-.16,-.92,.72]) # Hände am Stiel: rechts oben, links unten
def norm(v): v=np.array(v,float); return v/np.linalg.norm(v)
AX=norm(SR-SL); AY=norm(np.array([0,1,0])-AX*AX[1]); AQ=np.cross(AY,AX) # Stiel, Blattnormale (nach hinten), quer
def achsen(x,y,z,H,U,V,N): p,q,r=x-H[0],y-H[1],z-H[2]; return p*U[0]+q*U[1]+r*U[2],p*V[0]+q*V[1]+r*V[2],p*N[0]+q*N[1]+r*N[2]
def bei(d,x,y,z,p,R,f): # f nur in der Nähe von p ausrechnen und mit d vereinigen
    q=tuple(slice(max(0,int(np.searchsorted(a,m-R))-1),int(np.searchsorted(a,m+R))+1) for a,m in zip((x[:,0,0],y[0,:,0],z[0,0,:]),p)); X,Y,W=x[q],y[q],z[q]
    if X.size: d[q]=np.minimum(d[q],f(X,Y,W))
    return d
leer=lambda x: np.full(x.shape,.5,np.float32)
def zacken(th,seed,n,lo,hi,tief=.0): # zerfetzter Saum: unregelmäßige Risse, einige sehr tief
    R=np.random.RandomState(seed); k=2*n; t=np.linspace(-np.pi,np.pi,k+1)+np.r_[0,R.uniform(-.7,.7,k-1)*np.pi/k,0]; v=np.where(np.arange(k+1)%2,R.uniform(lo,lo+(hi-lo)*.35,k+1),R.uniform(lo+(hi-lo)*.4,hi,k+1)); m=(np.arange(k+1)%2==0)&(R.rand(k+1)<.28); v=v+m*tief; v[-1]=v[0]; return np.interp(th,t,v)
def falten(th,t,seed,n,amp): # einzelne Falten mit scharfem Grat, laufen schräg und werden nach unten breiter
    R=np.random.RandomState(seed); o=np.zeros(np.broadcast(th,t).shape,np.float32); tt=cl(t,0,1.2)
    for i in range(n):
        p=-np.pi+2*np.pi*(i+R.uniform(-.38,.38))/n; q=(th-p-R.uniform(-.28,.28)*tt+.05*s(tt*R.uniform(3,7)+i)+np.pi)%(2*np.pi)-np.pi; w=np.pi/n*(R.uniform(.7,1.25)); sch=R.uniform(-.45,.45)*w; q=np.where(q>sch,(q-sch)/(w-sch),(sch-q)/(w+sch)); o=np.maximum(o,cl(1-q,0,1)**1.35*amp*R.uniform(.55,1.25)*cl((tt-R.uniform(-.25,.35))*2.2,0.12,1))
    return o
def bahn(x,y,z,cy,z0,zu,a0,a1,b0,b1,seed,n,amp,saum,dick=.026,po=.75): # Stoffbahn um den Leib
    t=cl((z0-z)/(z0-zu),0,1.25); a=a0+(a1-a0)*t**po; b=b0+(b1-b0)*t**po; r=np.hypot(x,y-cy)+1e-5; rr=np.hypot(x/a,(y-cy)/b)+1e-5; th=np.arctan2(x,-(y-cy)); e=r*(1-1/rr)-falten(th,t,seed,n,amp)+amp*.45
    e=e-.006*s(th*41+3*noise(x,y,z,4,seed))*t; return np.maximum(np.maximum(np.abs(e)-dick*(1-.15*t),(z-z0)),(saum(th)-z)*.8)*.66,th,e
web=lambda x,y,z: .0030*noise(x,y,z,38,35)+.0030*noise(x,y,z,95,36)+.0022*noise(x,y,z*.35,120,39) # grobes, unregelmäßiges Tuch
narbung=lambda x,y,z,k=1: k*(.010*step(.07,.0,np.abs(noise(x,y,z,21,45)))+.007*step(.09,.0,np.abs(noise(x,y,z,44,46)))+.0035*noise(x,y,z,90,47)) # rissiges altes Leder
# --- Kopf
def totenkopf(x,y,z): # hageres Gesicht, Höhe etwa 0,62, Blick nach -y
    a=np.abs(x); d=ell(x,y-.06,z-.09,(.265,.31,.255)); d=np.maximum(d,(a*.78+(-y)*.55+(z-.09)*.30)-.250); d=si(d,(z-.09)*.88+(-y+.05)*.47-.232,.02); d=si(d,(z-.09)*.72+a*.69-.232,.02); d=si(d,(z-.09)*.6+(y-.06)*.8-.262,.02); d=si(d,a-.232+.12*cl(-y-.05,0,1),.02) # Schläfen, Stirn und Scheitel flach geschlagen
    g=box(a*(1+1.15*cl(-z,0,.4)),y+.15,z+.075,(.185,.125,.145),.035); d=su(d,g,.05)
    u_,v_=rot(a-.185,y+.205,-.92); d=su(d,np.maximum(np.abs(v_+.0)+np.abs(z+.050-.30*u_)*.95-.050,np.abs(u_)-.125),.012); d=ss(d,ell(a-.315,y+.13,z-.065,(.085,.13,.10)),.03); d=ss(d,ell(a-.215,y+.20,z+.185,(.085,.15,.085)),.025)
    w_=z-.040-.40*a; d=su(d,np.maximum(np.maximum((-(y+.255-.55*a*a*2))*.75+np.abs(w_)*1.05-.066,-w_-.030),np.maximum(a-.245+.6*np.abs(w_),y+.10)),.008); X,W=rot(a-.112,z+.003,-.30); d=ss(d,box(X,y+.33,W,(.074,.27,.050),.030),.010)
    d=ss(d,np.maximum(np.maximum(np.abs(a-.018)-.004-.30*cl(-.045-z,0,.2),np.abs(z+.092)-.047),y+.20),.006)
    ja=cap(a,y,z,(.0,-.262,-.335),(.115,-.215,-.325),.044,.040); ja=su(ja,cap(a,y,z,(.115,-.215,-.325),(.205,-.02,-.235),.040,.036),.02); ja=su(ja,cap(a,y,z,(.205,-.02,-.235),(.225,.02,-.04),.040,.035),.02); ja=su(ja,box(x,y+.265,z+.355,(.055,.035,.032),.012),.02); d=np.minimum(d,ja)
    for i in range(4):
        u=.021+.041*i; yy=-.292+2.6*u*u; d=np.minimum(d,box(a-u,y-yy,z+.222-.004*(i%2),(.0175-.001*i,.022,.034),.008)); d=np.minimum(d,box(a-u,y-yy-.012,z+.293+.05*u-.005*((i+1)%2),(.0165,.020,.024+.006*(i==2)),.008))
    for P in([(.05,.36),(.09,.24),(.05,.19),(.10,.12)],[(-.20,.26),(-.13,.20),(-.15,.13)],[(.09,.24),(.16,.22)],[(-.17,-.06),(-.14,-.12),(-.16,-.17)]): d=d+.016*step(.011,.0,linie(x,z,P))*(y<0)
    na=np.abs(x+.012*s(z*95)+.008*s(z*41+y*60)); d=d+.012*step(.010,.0,na)*(z>.12)*(y>-.16); d=d+.012*step(.009,.0,np.abs(y+.02+.010*s(x*90)+.10*a))*(z>.08) # Schädelnähte
    d=ss(d,np.hypot(np.hypot(x-.13,y+.12),z-.27)-.040-.010*s(x*110+y*80),.008); g_=noise(x,y,z,48,34); return d+.010*step(.30,.62,g_)+.004*noise(x,y,z,34,31)+.0035*noise(x,y,z,75,32)
def maske(x,y,z): return totenkopf(x/1.04,(y-KO[1]-.02)/1.04,(z-KO[2]+.06)/1.04)*1.04+narben(x,y,z,12,15,[(-.25,.25),(-.65,-.5),(1.75,2.2)],.14,.006,.010)
def augen(x,y,z): a=np.abs(x)-.122; w=z-KO[2]+.050; a,w=rot(a,w,-.30); return box(a,y-KO[1]+.158,w,(.056,.045,.027),.006) # Glut tief in den Höhlen
def hutform(x,y): # Krempenhöhe, Rand
    X,Y=x,y-KO[1]-.04; th=np.arctan2(X,-Y); r=np.hypot(X,Y); q=cl((r-.30)/.5,0,1.4); h=2.235-.10*q**1.6*np.abs(s(th))**1.5+.10*q*c(th)*(c(th)>0)-.10*q*cl(-c(th),0,1)+.045*q*s(th*3+.6)+.025*q*s(th*7+1.2); return th,r,h,q
def hut(x,y,z):
    th,r,h,q=hutform(x,y); rand=.85+.05*np.abs(s(th))-.13*cl(c(th),0,1)**2-.14*cl(-c(th),0,1)**2-.02*s(th*5+1)-zacken(th,77,15,0,.13,.13); f=.016*(1-np.abs(s(th*8.5+1.2*s(th*3)+r*3)))**1.6*q
    e=z-h-f; d=np.maximum(np.maximum(np.abs(e)-.026+.010*q,r-rand),-(r-.20)); d=np.maximum(d,-np.maximum(np.abs(th-.62)-.05*cl((r-.50)/.2,0,1)-.004,.50-r)); d=np.maximum(d,-(np.hypot((r-.60),(th+1.15)*.6)-.050-.014*s(th*40+r*50)))
    d=su(d,np.maximum(np.maximum(np.abs(e)-.032,np.abs(r-rand+.050)-.004),-(r-.3)),.006)*.75
    t=cl((z-2.20)/.70,0,1.1); cx=-.03*t-.17*t**3; cy=KO[1]+.05+.08*t+.24*t**2.2; X,Y=x-cx,y-cy; w=np.arctan2(X,-Y); R=.335-.10*t-.135*t**2.5+.018*s(w*2+t*4); kn=(1-np.abs(s(t*8.2+.8*s(w+.5)+.35*s(w*3))))**1.5; R=R+.050*kn-.024*(1-np.abs(s(w*3.5+t*2+.4)))**1.8*t
    top=2.90-.05*s(X*9+1)-.35*np.abs(X+.03); k=np.maximum(np.hypot(X,Y*.95)-R,np.maximum(z-top,2.20-z)*.8)*.72; k=np.maximum(k,-(np.hypot(x-.17,(z-2.52)*.8)-.045-.012*s(x*90+z*70))*(y<-.2)-(y>=-.2)*1.)
    d=su(d,k,.03); nah=np.abs(np.abs(w-.75)-.0)*.26 # Naht
    d=d+.012*step(.012,.0,nah)*(t>.12); return d+narbung(x,y,z)+narben(x,y,z,26,8,[(-.6,.6),(-1,-.3),(2.2,2.6)],.16,.006,.012)
def hutband(x,y,z): # Lederriemen mit eiserner Schließe und eingesteckten Knochen
    X,Y=x-.01,y-KO[1]-.065; zz=z-2.335-.03*s(np.arctan2(X,-Y)*2); r=np.hypot(X,Y*.95); w=np.arctan2(X,-Y); d=box(r-.340,0*x,zz,(.020,.1,.045),.008); d=np.minimum(d,box(r-.360,0*x,np.abs(zz)-.036,(.012,.1,.007),.003))
    u=((w/.30)+.5)%1-.5; d=np.minimum(d,np.maximum(np.maximum(np.abs(u*.30*.36)-.016,np.abs(zz)-.016),np.abs(r-.363)-.016)); W=w*.37; b=np.maximum(np.maximum(np.abs(W+.0)-.075,np.abs(zz)-.070),-np.maximum(np.abs(W)-.044,np.abs(zz)-.038)); b=np.maximum(b,np.abs(r-.385)-.022); b=np.minimum(b,np.maximum(np.maximum(np.abs(W)-.009,np.abs(zz)-.06),np.abs(r-.39)-.02)); return np.minimum(d,np.where(Y<0,b,1.))+hammer(x,y,z,.004)
# --- Mantel
def umhangf(x,y,z,i):
    if i==0: return bahn(x,y,z,.02,1.98,1.34,.36,.86,.36,.60,41,19,.085,lambda th:zacken(th,42,23,1.16,1.34,.09)-.10*(1-np.abs(c(th))))[0]
    return bahn(x,y,z,-.02,1.84-.16*(y<-.1)*step(.5,.1,np.abs(x)),1.46,.30,.64,.32,.60,43,15,.075,lambda th:zacken(th,44,19,1.34,1.50,.05))[0]
def kragen(x,y,z): return np.minimum(umhangf(x,y,z,0),umhangf(x,y,z,1))+web(x,y,z)
def rock(x,y,z): # schwerer Mantel in zwei Lagen, vorn offen
    d,th,e=bahn(x,y,z,.05,1.16,.14,.47,.92,.44,.84,51,21,.105,lambda th:zacken(th,52,25,.10,.30,.22)+.10*c(th),.024,1.05); t=cl((1.16-z)/1.,0,1); d=np.maximum(d,-np.maximum(np.abs(x+.02)-(.10+.27*t+.03*s(z*17)),y)*.7)
    b,tb,_=bahn(x,y,z,.05,1.14,.52,.50,.80,.47,.73,53,17,.080,lambda th:zacken(th,54,19,.50,.68,.12)+.06*c(th),.026,.95); b=np.maximum(b,-np.maximum(np.abs(x-.02)-(.16+.22*t),y)*.7); return np.minimum(d,b)+web(x,y,z)+narben(x,y,z,24,55,[(-.9,.9),(-.9,-.3),(.2,1.)],.22,.007,.014)
def schuerze(x,y,z): # rostrote, zerrissene Schärpe vorn
    d,th,e=bahn(x,y,z,.03,1.10,.30,.47,.66,.47,.66,61,17,.050,lambda th:zacken(th,62,41,.26,.46,.10),.022,1.); d=np.maximum(d,np.maximum(np.abs(x-.01)-(.20+.07*(1.1-z)+.012*s(z*31)),y)*.8); u=np.abs(((z-.05*s(x*9))/.26)%1-.5)
    return d+.010*step(.03,.0,np.abs(np.abs(x-.01)-(.165+.07*(1.1-z))))+web(x,y,z)
def leib(x,y,z): d=ell(x,y-.02,z-1.46,(.52,.44,.52)); d=su(d,ell(x,y-.20,z-1.66,(.50,.30,.32)),.1); d=su(d,cap(x,y,z,(0,.02,1.8),(0,-.20,2.04),.20,.15),.08); d=np.maximum(d,1.02-z); return np.minimum(d,ell(x,y-KO[1]-.03,z-KO[2]+.02,(.205,.205,.18)))+web(x,y,z) # dunkler Kern hinter den Augenhöhlen
def bein2(x,y,z): return cap(np.abs(x),y,z,(.27,.0,.4),(.2,.02,1.05),.17,.22)-.02*(1-np.abs(s(z*30+x*8+2*s(y*9))))
ELR,ELL=np.array([-1.00,.0,1.17]),np.array([.92,-.16,1.10]); SCH=np.array([.66,.02,1.62]); HGR,HGL=SR+np.array([.0,.13,-.05]),SL+np.array([.15,.11,.03])
def aermel(x,y,z):
    d=leer(x)+8
    for S,E,H in((SCH*[-1,1,1],ELR,HGR),(SCH,ELL,HGL)):
        for A,B,r0,r1,sd in((S,E,.19,.165,1),(E,E+(H-E)*.62,.16,.185,2)):
            v=B-A; L=np.linalg.norm(v); v=v/L; t=((x-A[0])*v[0]+(y-A[1])*v[1]+(z-A[2])*v[2])/L; q=cap(x,y,z,A,B,r0,r1); w=np.arctan2(x-A[0]-v[0]*t*L,y-A[1]-v[1]*t*L); q=q-.036*(1-np.abs(s(t*L*11+1.1*s(w+sd)+.6*s(w*2+2*sd))))**1.5+.012
            if sd==2: q=np.maximum(q,((t-1)*L-.02*s(w*9)-.02*s(w*4+1))*.8); q=np.maximum(q,-(cap(x,y,z,A+v*L*.55,B+v*.3,.10,.155)))
            d=np.minimum(d,q)
    return d*.8+web(x,y,z)
# --- altes Eisen an Schultern und Armen: kantig geschmiedet, nicht rund
FL=[norm(v) for v in((1,0,.12),(.72,-.72,.12),(.72,.72,.12),(.12,-1,.12),(.12,1,.12),(.70,0,.75),(.52,-.55,.68),(.52,.55,.68),(.05,-.72,.72),(.05,.72,.72),(.12,0,1))]
def kantig(a,y,w,R):
    d=None
    for n in FL: q=a/R[0]*n[0]+y/R[1]*n[1]+w/R[2]*n[2]-1; d=q if d is None else si(d,q,.018)
    return np.maximum(d,-w/R[2]-1.0)*min(R)
def schulterf(x,y,z,gr,n,seed): # linke Schulter (x>0) aus n Platten, untereinander geschoben
    a,zz=rot(x-.60,z-1.72,.34); d=leer(x)+8
    for i in range(n):
        cx,cz=.02+.085*i,.04-.155*i; R=(.36*gr,(.40-.012*i)*gr,.30*gr); X,W=a-cx,zz-cz; e=kantig(X,y,W,R)-.060*cl(.10-W,0,.25)/.25; un=-.02-.02*i+.10*cl(np.abs(y)-.1,0,.3); k=W-un
        for j in range(4): v_=np.random.RandomState(seed*7+i*5+j).uniform(-1,1,3); k=np.minimum(k,np.hypot((y-(-.33+.21*j+.06*v_[0]))*(1.1+.5*v_[1]),W-un+.012)-.028-.012*v_[2])
        cut=-(a+.20); q=np.maximum(np.maximum(np.maximum(e-.022,-e-.05),-k),np.maximum(cut,-W-.3))
        q=su(q,np.maximum(np.maximum(np.maximum(np.abs(e-.014)-.026,np.abs(k-.028)-.020),cut),-k),.006); 
        if i==0: q=np.minimum(q,np.maximum(np.maximum(e,cut),-W)); q=su(q,np.maximum(np.maximum(np.abs(e-.012)-.028,np.abs(a+.165)-.026),-k),.006)
        ph=np.arctan2(y/R[1],(X+.02)/R[0]); u=((ph/.40)+.5)%1-.5; q=np.minimum(q,np.maximum(np.maximum(np.hypot(u*.40*np.hypot(X+.02,y),k-.082)-.021,np.abs(e-.026)-.018),-(a+.16))); mb=np.maximum(np.maximum(np.abs(y)-.052,np.abs(e-.024)-.024),np.maximum(-k,cut)); mb=su(mb,np.maximum(np.maximum(np.abs(np.abs(y)-.046)-.009,np.abs(e-.030)-.028),np.maximum(-k,cut)),.004); d=np.minimum(d,np.minimum(q,mb))
    return d
def platten(x,y,z): d=np.minimum(schulterf(x,y,z,1.06,3,90),schulterf(-x+.04,y,z,.84,2,95)); return d+hammer(x,y,z,.004)+narben(np.abs(x),y,z,34,91,[(.5,1.2),(-.45,.1),(1.3,2.1)],.2,.008,.015)
def naegel(x,y,z): # Sargnägel, schief durch die linke Schulter getrieben
    d=leer(x)
    for p,v,L in(((.86,-.20,1.92),(.55,-.50,.8),.30),((.92,.02,1.92),(.70,.0,.8),.40),((.86,.24,1.92),(.55,.45,.8),.30)):
        N=norm(v); U=norm(np.cross(N,[0,1,.1])); V=np.cross(N,U); P=np.array(p)
        def f(X,Y,Z_): u,w,h=achsen(X,Y,Z_,P,U,V,N); u,w=rot(u,w,.5*h); r=np.maximum(np.abs(u),np.abs(w)); q=np.maximum(r-(.040-.006*h/L),np.abs(h-L/2+.05)-L/2-.05); k=np.maximum(np.maximum(np.abs(u)*.9+np.abs(w)*.35,np.abs(w)*.9+np.abs(u)*.35)-.074+.6*cl(h-L-.02,0,.1),np.abs(h-L-.02)-.026); return np.minimum(q,k)
        d=bei(d,x,y,z,P+N*L*.5,.5,f)
    return d+hammer(x,y,z,.006)
def armzeug(x,y,z): # achteckige Schienen mit Riemen, geflickt
    d=leer(x)+8
    for E,H,seed in((ELR,HGR,1),(ELL,HGL,2)):
        N=norm(H-E); U=norm(np.cross(N,[0,0,1])); V=np.cross(N,U); L=np.linalg.norm(H-E); u,v,q=achsen(x,y,z,E,U,V,N); t=q/L; r=np.maximum(np.maximum(np.abs(u),np.abs(v)),(np.abs(u)+np.abs(v))*.7071); w=np.arctan2(u,v); R=.142+.040*step(.35,1.1,t)
        a0,a1=.22,1.02; p=np.maximum(np.abs(r-R)-.017,np.maximum(a0-t,t-a1)*L)
        for g in(a0+.05,.62,a1-.05): p=su(p,np.maximum(np.abs(r-R-.012)-.022,np.abs(t-g)*L-.021),.005)
        n=((w/(np.pi/4))+.5)%1-.5
        for g in(.42,.80): p=np.minimum(p,np.maximum(np.hypot(n*.13,(t-g)*L)-.019,np.abs(r-R-.020)-.020))
        d=np.minimum(d,p); aus=norm(E*[1,1,0]+np.array([0,.25,0])); K=kantig((x-E[0])*aus[0]+(y-E[1])*aus[1],-(x-E[0])*aus[1]+(y-E[1])*aus[0],z-E[2],(.21,.17,.17)); K=np.maximum(np.maximum(K,E[2]-.15-.12*np.abs(-(x-E[0])*aus[1]+(y-E[1])*aus[0])/.17*-1-z),-((x-E[0])*aus[0]+(y-E[1])*aus[1])-.02); d=np.minimum(d,su(K,cap(x,y,z,E+aus*.17,E+aus*.36+np.array([0,0,.05]),.065,.006),.02))
    return d+hammer(x,y,z,.005)+narben(x,y,z,30,92,[(-1.2,1.1),(-.7,.1),(.8,1.5)],.14,.007,.012)
def griff(x,y,z,H,sg): # Faust in Lederhandschuh, eckige Glieder um den Stiel
    PA=norm(np.array([0,1,-.15])-AX*AX[1]); PA=norm(PA-AX*(PA@AX)); E1=np.cross(AX,PA); E1=E1*np.sign(E1[0])*sg; u,v,w=achsen(x,y,z,H,E1,PA,AX); d=leer(x)+8
    for i in range(4):
        h=w-(.112-.073*i); P=[(np.radians(b),q) for b,q in((70,.135),(12,.128),(-48,.112),(-108,.108),(-165,.100))]; P=[(q*c(b),q*s(b)) for b,q in P]; k=9.
        for j,(m,n) in enumerate(zip(P[:-1],P[1:])):
            ex,ey=n[0]-m[0],n[1]-m[1]; l=np.hypot(ex,ey); ex,ey=ex/l,ey/l; k=np.minimum(k,box((u-m[0])*ex+(v-m[1])*ey-l/2,-(u-m[0])*ey+(v-m[1])*ex,h,(l/2+.016,.036-.002*j,.0335),.014))
        k=np.minimum(k,box(*rot(u-P[1][0],v-P[1][1],.3),h,(.040,.040,.026),.010)); d=np.minimum(d,k)
    d=su(d,box(u-.01,v-.135,w,(.095,.050,.145),.03),.012); T_=[(-.07,.12,.02),(-.125,.02,.10),(-.085,-.095,.135),(.0,-.125,.125)]
    for j,(m,n) in enumerate(zip(T_[:-1],T_[1:])): d=np.minimum(d,cap(u,v,w,m,n,.043-.003*j,.040-.003*j))
    return d
def haende2(x,y,z): return np.minimum(griff(x,y,z,SR,1),griff(x,y,z,SL,1))+narbung(x,y,z,.7)
# --- Gürtel
def guertel2(x,y,z):
    zz=z-1.12-.05*x; th=np.arctan2(x,-y); r=np.sqrt((x/.535)**2+((y-.01)/.505)**2); e=(r-1)*.5; d=box(e,0*x,zz,(.034,.1,.088),.012); d=np.minimum(d,np.maximum(np.abs(e-.026)-.018,np.abs(np.abs(zz)-.066)-.012)); u=((th/.17)+.5)%1-.5; d=np.maximum(d,-np.maximum(np.maximum(np.abs(np.abs(u*.17*.5)-.012)-.004,np.abs(zz)-.035),-(e-.024))); return d+narbung(x,y,z,.8)
def schliesse(x,y,z): # eiserne Schließe in Sargform
    X,Y,W=x-.05,y+.545,z-1.12; b=.150-.10*np.abs(W-.045)*(W>.045)*2.2-.22*cl(.045-W,0,1)*1.3; k=np.minimum(b-np.abs(X),.17-np.abs(W)); Y=Y+.25*X*X; d=np.maximum(np.abs(Y)-.030,-k); d=su(d,np.maximum(np.maximum(np.abs(Y+.014)-.040,-k),k-.030),.006); return np.minimum(d,totenkopf(X/.34,(Y+.02)/.34,(W-.02)/.34)*.34)+hammer(x,y,z,.003)
SCHAEDEL=(((.44,-.74,.66),.46,-.35,.12),((.76,-.50,.72),.46,-.85,-.15),((-.50,-.66,.80),.48,.45,-.10))
def knochen(x,y,z,p,q,r=.024):
    p,q=np.array(p),np.array(q); v=norm(q-p); n=norm(np.cross(v,[.2,1,0])); d=cap(x,y,z,p,q,r)-.010*cl(np.abs(((x-p[0])*v[0]+(y-p[1])*v[1]+(z-p[2])*v[2])/np.linalg.norm(q-p)-.5)*2-.55,0,1)
    for e_,o in((p,-1),(q,1)):
        for sg in(-1,1): d=su(d,ell(*[a-b for a,b in zip((x,y,z),e_+v*o*.012+n*sg*r*1.05)],(r*1.25,r*1.05,r*1.75)),.008); d=np.maximum(d,((x-e_[0])*v[0]+(y-e_[1])*v[1]+(z-e_[2])*v[2])*o-r*1.15) # Gelenkköpfe abgeflacht
    return d
def gebein(x,y,z): # Schädel und Knochen am Gürtel
    d=leer(x)
    for p,g,w,k in SCHAEDEL:
        def f(X,Y,Z_): X,Y,Z_=X-p[0],Y-p[1],Z_-p[2]; X,Y=rot(X,Y,-w); X,Z_=rot(X,Z_,k); return totenkopf(X/g,Y/g,Z_/g)*g
        d=bei(d,x,y,z,p,.26,f)
    for p,q in(((.20,-.74,.80),(.24,-.82,.40)),((.62,-.68,.74),(.66,-.76,.36)),((-.27,-.70,.94),(-.31,-.80,.52)),((-.74,-.48,.92),(-.82,-.56,.54)),((.86,-.24,.90),(.95,-.32,.52))): d=bei(d,x,y,z,(np.array(p)+q)/2,.36,lambda X,Y,Z_:knochen(X,Y,Z_,p,q))
    return d+.005*noise(x,y,z,52,33)+.008*step(.06,.0,np.abs(noise(x,y,z,34,48)))+.003*noise(x,y,z,95,49)
# --- Sargdeckel
def sg_(x,y,z): X,W=rot(x-.36,z-1.98,.36); Y=y-.585+.13*W; return X,Y,W
def sargrand(X,W): # >0 innen
    b=np.interp(W,[-1.15,.52,1.10],[.27,.54,.30]); k=np.minimum((b-np.abs(X))*.95,np.minimum(1.10-W,W+1.15)); k=np.minimum(k,np.hypot(X+.36,W-1.02)-.13+.02*s(W*60+X*20)); return np.minimum(k,np.hypot(X-.56,W-.28)-.065+.012*s(W*80))
def sarg(x,y,z):
    X,Y,W=sg_(x,y,z); k=sargrand(X,W); d=np.maximum(np.abs(Y)-.050-.030*step(.13,.17,k),-k); g=np.abs(((X/.155+.5)%1)-.5)*.155; R=noise(X*3,0*X,W*.5,7,71); d=d+.016*step(.012,.0,g)*(k>.02)+.007*s(X*150+5*R)+.010*(np.abs(R)<.05); return d*.85+narben(X,Y,W,40,72,[(-.45,.45),(-.1,.1),(-1,1.05)],.34,.009,.020)
def sargband(x,y,z): # Eisenbänder, Nägel, Kreuz auf beiden Seiten
    X,Y,W=sg_(x,y,z); Y=np.abs(Y); k=sargrand(X,W); d=np.maximum(np.maximum(Y-.082,-k-.012),k-.065); d=su(d,np.maximum(np.maximum(Y-.094,-k-.012),np.abs(k-.055)-.012),.005)
    for w0 in(-.42,.52): d=np.minimum(d,su(np.maximum(np.maximum(Y-.098,-k-.012),np.abs(W-w0)-.060),np.maximum(np.maximum(Y-.106,-k-.012),np.abs(np.abs(W-w0)-.050)-.010),.004))
    p=np.maximum(np.minimum(np.maximum(np.abs(X)-.030-.05*cl(np.abs(W-.80)-.13,0,.1),np.abs(W-.80)-.19),np.maximum(np.abs(W-.85)-.028-.05*cl(np.abs(X)-.09,0,.1),np.abs(X)-.135)),Y-.108); d=np.minimum(d,p)
    n=leer(x)+8
    for w0 in np.arange(-1.05,1.1,.155):
        if abs(w0-.52)>.07 and abs(w0+.42)>.07: b=np.interp(w0,[-1.15,.52,1.10],[.27,.54,.30]); n=np.minimum(n,np.hypot(np.abs(X)-b+.035,W-w0)-.022)
    for w0 in(-.42,.52):
        for u in(.12,.28,.42): n=np.minimum(n,np.hypot(np.abs(X)-u,W-w0)-.024)
    n=np.maximum(np.maximum(n,Y-.116),-k); return np.minimum(d,n)+hammer(x,y,z,.006)
def auflegen(f,P,off): # Punkte von außen auf die Fläche f schieben (waagrecht vom Leib weg)
    P=np.array(P,float); v=P-np.c_[0*P[:,0],0*P[:,1],P[:,2]]; v=v/np.linalg.norm(v,axis=1)[:,None]; r=np.linspace(.25,1.25,200)[:,None,None]; Q=np.array([0,0,1])*P+0; Q=Q+v*r; d=f(Q[...,0],Q[...,1],Q[...,2]); m=(d<off); i=np.where(m.any(0),199-m[::-1].argmax(0),0); return np.where(m.any(0)[:,None],Q[i,np.arange(len(P))],P)
def glieder(d,x,y,z,P,n0,l=.076,b=.050,w=.023): # Kette aus echten Gliedern entlang P, n0 = Flächennormale je Punkt
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; m=int(L[-1]/(l*1.62))
    for i in range(m):
        q=np.array([np.interp(L[-1]*(i+.5)/m,L,P[:,j]) for j in range(3)]); q2=np.array([np.interp(L[-1]*(i+.7)/m,L,P[:,j]) for j in range(3)]); T_=norm(q2-q); N=np.array([np.interp(L[-1]*(i+.5)/m,L,n0[:,j]) for j in range(3)]); N=norm(N-T_*(N@T_)); B_=np.cross(T_,N); C=norm(N+B_*.45) if i%2 else norm(B_*.9-N*.5); D_=np.cross(T_,C)
        def f(X,Y,Z_): u,v,h=achsen(X,Y,Z_,q,T_,D_,C); r=np.hypot(u-cl(u,-(l-b*.55),l-b*.55),v)-(b-w*.4); return np.maximum(np.maximum(np.abs(r),np.abs(h)),(np.abs(r)+np.abs(h))*.72)-w
        d=bei(d,x,y,z,q,l+.05,f)
    return d
def ketten(x,y,z):
    d=leer(x); hül=lambda a,b,e_: np.minimum(np.minimum(umhangf(a,b,e_,0)/.66,umhangf(a,b,e_,1)/.66),leib(a,b,e_))
    for K_ in([(.50,.42,2.02),(.62,-.05,2.05),(.34,-.75,1.90),(-.10,-.85,1.45),(-.46,-.55,1.22)],[(-.40,.42,1.98),(-.60,-.05,2.0),(-.32,-.75,1.88),(.10,-.85,1.52),(.50,-.52,1.24)]):
        P=bez(K_,46); Q=auflegen(hül,P,.028); Q[:6]=P[:6]*.0+np.linspace(P[0],Q[6],7)[:6]
        for _ in range(3): Q[1:-1]=(Q[:-2]+Q[1:-1]*2+Q[2:])/4
        N=Q-np.c_[0*Q[:,0],0*Q[:,1],Q[:,2]]; N=N/np.linalg.norm(N,axis=1)[:,None]; d=glieder(d,x,y,z,Q+N*.012,N)
    X,Y,W=sg_(0,.50,1.); P=bez([(.86,.62,1.62),(.98,.30,1.28),(.96,.34,.98),(.84,.50,.80)],24); N=np.tile([.8,-.6,0.],(24,1)); d=glieder(d,x,y,z,P,N); return d*.9
# --- Stiefel
def stiefel2(x,y,z):
    a=np.abs(x)-.31; a2,y2=rot(a,y,-.24); h=np.interp(y2,[-.60,-.50,-.28,-.10,.2],[.13,.20,.25,.34,.36]); b=np.interp(y2,[-.60,-.48,-.25,.0,.22],[.08,.155,.175,.145,.13]); d=si(si(np.abs(a2)-b,(z-h)*.9,.06),np.abs(y2+.19)-.41,.04)
    kn=(1-np.abs(s(y2*24+1.3*s(a2*9)+z*5)))**2*.014*step(-.36,-.28,y2); d=(d-kn)*.8; ro=np.hypot(a2,(y2-.03)*1.02); R=.165+.05*cl((z-.30)/.4,0,1)-.030*(1-np.abs(s(z*21+1.2*s(np.arctan2(a2,y2-.03)*2+1))))**1.6*-1; d=su(d,np.maximum(ro-R,np.abs(z-.42)-.26)*.8,.02)
    d=np.minimum(d,np.maximum(np.maximum(np.abs(ro-R-.012)-.02,np.abs(z-.655)-.035),-z)); d=np.minimum(d,np.maximum(si(np.abs(a2)-b-.022,np.abs(y2+.19)-.435,.05),np.abs(z-.030)-.032+.012*(np.abs(((y2/.09)%1)-.5)<.14)*(z<.03)))
    return np.maximum(d,-z)+narbung(x,y,z,.8)
def stiefeleisen(x,y,z): # Zehenkappe, Riemen, Schienbeinplatte
    a=np.abs(x)-.31; a2,y2=rot(a,y,-.24); h=np.interp(y2,[-.60,-.50,-.28,-.10,.2],[.13,.20,.25,.34,.36]); b=np.interp(y2,[-.60,-.48,-.25,.0,.22],[.08,.155,.175,.145,.13]); e=si(si(np.abs(a2)-b,(z-h)*.9,.05),-(y2+.60),.05); d=np.maximum(np.maximum(np.abs(e-.012)-.020,y2+.40+.10*np.abs(a2)),.055-z); d=su(d,np.maximum(np.maximum(np.abs(e-.018)-.026,np.abs(y2+.415+.10*np.abs(a2))-.018),.055-z),.005)
    d=np.minimum(d,np.maximum(np.maximum(np.abs(e-.008)-.018,np.abs(y2+.235-.2*z)-.030),.05-z)); d=np.minimum(d,box(a2,y2+.235-.2*z,z-h-.02,(.05,.045,.022),.008)); f=np.maximum(a2*.35-(y2-.03)*.94,-a2*.35-(y2-.03)*.94)-.232; s_=np.maximum(np.maximum(np.abs(f)-.018,np.abs(z-.50)-.17+.5*np.abs(a2)),np.abs(a2)-.13); d=np.minimum(d,su(s_,np.maximum(np.maximum(np.abs(f-.010)-.022,np.abs(np.abs(z-.50)-.145+.5*np.abs(a2))-.014),np.abs(a2)-.13),.005)); return d+hammer(x,y,z,.006)
# --- Grabschaufel
def ach(x,y,z): return achsen(x,y,z,SR,AQ,AY,AX)
W0,W1=.46,1.64
def blattrand(X,W): # >0 innen; Spatenblatt mit breiten Schultern und langer Spitze, schartig
    b=np.interp(W-W0,[0,.03,.35,.62,.86,1.04,W1-W0],[.415,.430,.405,.405,.290,.140,.0]); zk=.016*np.abs(((W*5.3+.4*(X>0))%1)-.5)*2; k=np.minimum((b-zk*(W>W0+.15)-np.abs(X))*.93,np.minimum(W-W0+.10*np.abs(X),W1-W))
    for px,pw,q in((.455,W0+.44,.065),(-.43,W0+.68,.055),(-.27,W0+.96,.040),(.24,W0+.99,.035)): k=np.minimum(k,np.hypot(X-px,(W-pw)*(1.2 if px>0 else .8))-q+.008*s((X+W)*70))
    return k
def blatt(x,y,z):
    X,Y,W=ach(x,y,z); k=blattrand(X,W); Y=Y-.55*X*X+.05+.10*cl(W-W0-.4,0,2)**2*0; di=.010+.42*np.minimum(cl(k,0,.085),.085); d=np.maximum(np.abs(Y)-di,-k*.8); 
    gr=np.maximum(np.maximum(np.abs(X)-.050*cl((W0+1.05-W)/.5,.12,1),np.abs(W-W0-.5)-.56),np.abs(Y)-.066+.02*np.abs(X)/.05); d=su(d,gr,.018) # Mittelgrat
    rin=np.maximum(np.abs(np.abs(X)-.185)-.040,np.abs(W-W0-.42)-.24+.5*np.abs(np.abs(X)-.185)); d=d+.020*step(.010,-.006,rin); kr=linie(np.abs(X)-.185,W-W0-.42,[(0,-.17),(0,.17)]); kr=np.minimum(kr,linie(np.abs(X)-.185,W-W0-.42,[(-.026,.07),(.026,.07)])); d=d-.018*step(.013,.006,kr)
    for sg in(-1,1): d=np.minimum(d,box(X-sg*.275,Y+.01,W-W0+.022,(.150,.066,.028),.010)) # Trittkanten
    return d*.85+narben(X,Y,W,44,81,[(-.4,.4),(-.08,.0),(W0,W1-.1)],.24,.006,.011)+.0022*noise(x,y,z,26,36)+.0015*noise(X*2.5,Y,W*.4,60,37)
def tuelle(x,y,z): # Tülle, Federn, Nieten, Ringe und Quergriff
    X,Y,W=ach(x,y,z); t=cl((W-.26)/.5,0,1); r=np.maximum(np.maximum(np.abs(X),np.abs(Y+.03*t)),(np.abs(X)+np.abs(Y+.03*t))*.7071); d=np.maximum(r-.078-.014*t+.03*cl((W-.60)/.2,0,1),np.abs(W-.47)-.23)
    for g in(.26,.42): d=np.minimum(d,np.maximum(r-.100,np.abs(W-g)-.026))
    f=np.maximum(np.abs(X)-.070*cl((1.02-W)/.35,0,1)**.7,np.maximum(np.abs(W-.80)-.22,np.abs(Y+.075)-.030)); d=su(d,f,.01)
    for w in(.62,.74,.86): d=np.minimum(d,np.maximum(np.hypot(X,W-w)-.024,np.abs(Y+.105)-.022))
    LG=-1.0-.42; 
    for g in(-.30,LG+.13): d=np.minimum(d,np.maximum(r-.078,np.abs(W-g)-.024))
    q=np.maximum(np.maximum(np.abs(W-LG),np.abs(Y)),(np.abs(W-LG)+np.abs(Y))*.7071); d=np.minimum(d,np.maximum(q-.050-.012*(np.abs(np.abs(X)-.15)<.022)-.010*(np.abs(X)>.19),np.abs(X)-.215)); return d+hammer(x,y,z,.005)
def stiel(x,y,z): # knorriger, kantiger Stiel
    X,Y,W=ach(x,y,z); X=X+.010*s(W*6); a=np.arctan2(X,Y); r=np.hypot(X,Y)*(1+.05*s(a*5+W*2)); d=np.maximum(r-.052-.006*s(W*9)-.004*s(a*9+2*s(W*8)),np.abs(W+.50)-.92); wi=np.maximum(np.maximum(r-.068-.010*np.abs(s(W*46+a*.5)),np.abs(W+.52)-.13),-1.); return np.minimum(d,wi)*.85
# --- gemeinsame Teile, auch von falle, floete und licht benutzt (sie lesen diese Datei bis zur Zeile T=...)
def hand(x,y,z,H,ax,innen,sg,k=1.): # Faust um einen Stiel: ax Stielachse, innen Richtung Stiel -> Handfläche, sg Seite der Finger (-1/1 in x)
    ax=norm(ax); PA=np.array(innen,float); PA=norm(PA-ax*(PA@ax)); E1=np.cross(ax,PA); E1=E1*(np.sign(E1@np.array([sg,0,.01*sg])) or 1); u,v,w=achsen(x,y,z,H,E1,PA,ax); u,v,w=u/k,v/k,w/k; d=leer(x)+8; P=[(np.radians(b),q) for b,q in((70,.135),(12,.128),(-48,.112),(-108,.108),(-165,.100))]; P=[(q*c(b),q*s(b)) for b,q in P]
    for i in range(4):
        h=w-(.112-.073*i)
        for j,(m,n) in enumerate(zip(P[:-1],P[1:])):
            ex,ey=n[0]-m[0],n[1]-m[1]; l=np.hypot(ex,ey); ex,ey=ex/l,ey/l; d=np.minimum(d,box((u-m[0])*ex+(v-m[1])*ey-l/2,-(u-m[0])*ey+(v-m[1])*ex,h,(l/2+.016,.036-.002*j,.0335),.014))
    d=su(d,box(u-.01,v-.135,w,(.095,.050,.145),.03),.012); Q=[(-.07,.12,.02),(-.125,.02,.10),(-.085,-.095,.135),(.0,-.125,.125)]
    for j,(m,n) in enumerate(zip(Q[:-1],Q[1:])): d=np.minimum(d,cap(u,v,w,m,n,.043-.003*j,.040-.003*j))
    return d*k
def armstoff(x,y,z,S,E,H,r=(.18,.15,.13),fa=.034,ende=.75): # Ärmel mit scharfen Querfalten
    d=leer(x)+8; S,E,H=[np.array(q,float) for q in(S,E,H)]
    for A,B,r0,r1,sd in((S,E,r[0],r[1],1),(E,E+(H-E)*ende,r[1],r[2],2)):
        v=B-A; L=np.linalg.norm(v); v=v/L; t=(x-A[0])*v[0]+(y-A[1])*v[1]+(z-A[2])*v[2]; w=np.arctan2(x-A[0]-v[0]*t,y-A[1]-v[1]*t); d=np.minimum(d,cap(x,y,z,A,B,r0,r1)-fa*(1-np.abs(s(t*10+1.1*s(w+sd)+.6*s(w*2+2*sd))))**1.5+.012)
    return d*.8
def stulpe(x,y,z,E,H,a0=.3,a1=1.02,r0=.135,r1=.18,dick=.024): # achteckige Unterarmschiene mit zwei Wulsträndern
    E,H=np.array(E,float),np.array(H,float); N=norm(H-E); U=norm(np.cross(N,[0,0,1])); V=np.cross(N,U); L=np.linalg.norm(H-E); u,v,q=achsen(x,y,z,E,U,V,N); t=q/L; r=np.maximum(np.maximum(np.abs(u),np.abs(v)),(np.abs(u)+np.abs(v))*.7071); R=r0+(r1-r0)*step(a0,a1,t); p=np.maximum(np.abs(r-R)-dick,np.maximum(a0-t,t-a1)*L)
    for g in(a0+.07,a1-.07): p=su(p,np.maximum(np.abs(r-R-.016)-.030,np.abs(t-g)*L-.028),.006)
    return p
def zotteln(x,y,z,cy,reihen,seed=0): # Fell: wenige breite, spitze Büschel; Reihe = (z oben, Länge, a oben, b oben, a unten, b unten, Anzahl)
    d=leer(x)+8; th=np.arctan2(x,-(y-cy)); r=np.hypot(x,y-cy)+1e-5
    for i,(z1,h,a0,b0,a1,b1,n) in enumerate(reihen):
        t=cl((z1-z)/h,-.1,1.35); q=th/(2*np.pi)*n+.5*(i%2)+.16*t*s(th*2+seed+i); k=np.floor(q); u=q-k-.5; m=k%n; a=a0+(a1-a0)*t; b=b0+(b1-b0)*t; e=r*(1-1/(np.hypot(x/a,(y-cy)/b)+1e-5))-.075*(1-(2*np.abs(u))**1.4)-.030*s(m*2.7+i+seed)-.05*t*t+.040*np.abs(s(u*8+m+1.5*t))*cl(t*2,0,1)
        lo=z1-h*(1+.16*s(m*4.1+seed+i))+h*.62*(2*np.abs(u))**1.15; d=np.minimum(d,np.maximum(np.maximum(np.maximum(e,-e-.10),(lo-z)*.6),z-z1))
    return d*.62
def gesicht(x,y,z,nase=.10,kinn=.0,schmal=1.): # kantiges Menschengesicht, Höhe etwa 0,6, Blick nach -y
    x=x/schmal; a=np.abs(x); d=ell(x,y-.05,z-.09,(.25,.29,.26)); d=np.maximum(d,(a*.8+(-y)*.5+(z-.09)*.3)-.262); d=su(d,box(a*(1+.9*cl(-z,0,.4)),y+.12,z+.12,(.19,.13,.17),.05),.06); d=su(d,cap(x,y,z,(0,-.215,-.26),(0,-.255-kinn*.5,-.30-kinn*.3),.060,.045),.05)
    u,v=rot(a-.185,y+.185,-.92); d=su(d,np.maximum(np.abs(v)+np.abs(z+.045-.3*u)-.050,np.abs(u)-.11),.025); d=ss(d,ell(a-.215,y+.20,z+.175,(.075,.14,.085)),.03); w=z-.055-.30*a; d=su(d,np.maximum(np.maximum((-(y+.245-1.0*a*a))*.75+np.abs(w)-.060,-w-.028),a-.225),.012)
    X,W=rot(a-.105,z-.005,-.28); d=ss(d,box(X,y+.29,W,(.062,.085,.028),.02),.010); n=np.maximum(np.maximum(a-.022-.30*cl(.04-z,0,.13),-(y+.25+nase+cl(z+.075,0,.2)*.75*(nase/.1))*.8),np.maximum(-(z+.095+(y+.27)*.5)*.9,z-.07)); d=su(d,np.maximum(n,y+.1),.014)
    d=d+.020*step(.014,.0,np.abs(z+.185+.35*a*a-.012*s(x*22)))*(a<.105)*(y<-.1); d=d+.012*step(.014,.0,np.abs(a-.075-.35*cl(-.09-z,0,.2)))*(z<-.09)*(z>-.21)*(y<-.1); return d+.004*noise(x,y,z,34,31)+.003*noise(x,y,z,75,32)
def beintaschen(x,y,z,cy,zo,a0,b0,gr,th0,br,n=3,h=.23): # Eisenlamellen über den Hüften; gr = Zunahme des Radius je Höhe
    th=np.arctan2(x,-(y-cy)); q=np.abs(np.abs(th)-th0); d=leer(x)+8; r=np.hypot(x,y-cy)+1e-5
    for i in range(n):
        z1=zo-i*h*.78; f=gr*(zo-z)+.022*(n-i)*0+.030*cl((z1-z)/h,0,1.2); e=r*(1-1/(np.hypot(x/(a0+f),(y-cy)/(b0+f))+1e-5)); k=np.minimum((br*(1-.10*i)-q)*(a0+f),(z-(z1-h)-.10*q/br)*.9)
        for j in range(3): v=np.random.RandomState(i*9+j).uniform(-1,1,2); k=np.minimum(k,np.hypot((th*np.sign(x)-th0-v[0]*br)*(a0+f),z-z1+h+.01)-.030)
        p=np.maximum(np.maximum(np.abs(e)-.024,-k),z-z1); p=su(p,np.maximum(np.maximum(np.abs(e-.012)-.034,np.abs(k-.028)-.024),z-z1),.006); d=np.minimum(d,np.minimum(p,np.maximum(np.hypot(q*(a0+f)-.10,z-z1+.09)-.030,np.abs(e-.03)-.025)))
    return d*.8
def brandloch(d,x,z,P): # ausgefranste Löcher von vorn
    for u,w,q in P: d=np.maximum(d,q+.35*q*s(np.arctan2(x-u,z-w)*5+u*40)-np.hypot((x-u)*1.3,z-w))
    return d
T={'maske':(maske,[(-0.32,0.32),(-0.77,0.12),(1.52,2.43)],.0062,'knochen'),'augen':(augen,[(-.24,.24),(-.60,-.40),(1.88,2.10)],.005,'glut'),'hut':(hut,[(-1.0,1.0),(-1.24,.66),(1.90,3.02)],.0088,'leder'),
'kragen':(eint(kragen,leib),[(-1.02,1.02),(-0.78,0.76),(1.0,2.24)],.010,'stoff'),'rock':(rock,[(-1.10,1.10),(-.98,1.08),(.02,1.18)],.0105,'stoff'),'schuerze':(schuerze,[(-.34,.34),(-.78,-.2),(.2,1.12)],.008,'gruen'),
'bein':(bein2,[(-.52,.52),(-.3,.3),(.2,1.3)],.015,'dunkel'),'aermel':(aermel,[(-1.28,1.22),(-0.8,0.34),(0.65,1.9)],.0105,'stoff'),
'ketten':(ketten,[(-1.0,1.16),(-1.0,.80),(.66,2.20)],.0092,'silber'),'platten':(eint(platten,naegel),[(-1.20,1.44),(-.62,.66),(1.10,2.46)],.0092,'silber'),'armzeug':(armzeug,[(-1.42,1.36),(-1.09,0.36),(0.49,1.62)],.009,'silber'),'haende':(haende2,[(-.98,.14),(-1.18,-.42),(.48,1.70)],.0072,'leder'),
'guertel':(guertel2,[(-.64,.64),(-.62,.62),(.96,1.28)],.0085,'leder'),'schliesse':(schliesse,[(-0.16,0.26),(-0.72,-0.37),(0.92,1.32)],.0052,'silber'),'gebein':(gebein,[(-.96,1.08),(-1.0,-.08),(.26,1.10)],.0066,'knochen'),
'sarg':(sarg,[(-0.72,1.4),(0.31,1.02),(0.72,3.22)],.0095,'holz'),'sargband':(sargband,[(-0.74,1.42),(0.27,1.04),(0.7,3.24)],.0088,'silber'),
'stiefel':(stiefel2,[(-.72,.72),(-.76,.34),(-.01,.74)],.0095,'leder'),'stiefeleisen':(stiefeleisen,[(-.72,.72),(-.78,.34),(.0,.74)],.0085,'silber'),
'blatt':(blatt,[(-2.02,-0.52),(-0.8,-0.0),(1.41,3.08)],.0072,'silber'),'tuelle':(tuelle,[(-1.36,.36),(-1.32,-.24),(.14,2.40)],.0082,'bronze'),'stiel':(stiel,[(-1.06,.30),(-1.26,-.36),(.20,1.96)],.0085,'holz'),'sockel':T['sockel']}
# --- BLENDER ---
KNOCHEN=dict(griff=((0,0,1.60),'rumpf'),sarg=((.1,.5,1.75),'rumpf')) # Arme und Schaufel drehen gemeinsam um die Schulterachse
AN=dict(ketten='rumpf',maske='kopf',augen='kopf',hut='kopf',kragen='rumpf',rock='huefte',schuerze='huefte',aermel='griff',platten='rumpf',armzeug='griff',haende='griff',guertel='huefte',schliesse='huefte',gebein='huefte',sarg='sarg',sargband='sarg',stiefel='bein',stiefeleisen='bein',blatt='griff',tuelle='griff',stiel='griff')
GEW=dict(ketten=1.0,maske=1.8,augen=.06,hut=2.2,kragen=2.0,rock=2.8,schuerze=.6,bein=.1,aermel=.9,platten=1.7,armzeug=1.4,haende=1.4,guertel=.4,schliesse=.6,gebein=1.9,sarg=.8,sargband=1.6,stiefel=.7,stiefeleisen=.6,blatt=1.3,tuelle=.8,stiel=.3)
KLEIN=('bein','ketten','schliesse','stiefeleisen')
def HIEB(t): # Schaufel über die rechte Schulter ausholen, dann mit beiden Händen quer durchziehen
    a=e(0,.36,t)-e(.36,.52,t); s_=e(.36,.52,t)-e(.68,1,t); return {'huefte':((0,0,16*a-20*s_),(0,-.10*s_,-.05*s_)),'rumpf':((-10*a+16*s_,0,16*a-24*s_),o3),'kopf':((6*a-8*s_,0,-22*a+26*s_),o3),'griff':((-34*a+50*s_,0,10*a-22*s_),(0,-.06*s_,.26*s_)),'sarg':((3*a-5*s_,0,0),o3),'beinR':((-10*a+12*s_,0,0),o3),'beinL':((6*a-12*s_,0,0),o3)}
def _lauf(t): # kurze, schwere Schritte; der Fuß wird so weit gehoben, dass die Spitze nicht in den Boden taucht
    a=S(tau*t); q=S(2*tau*t); k=math.cos(tau*t); h=.10*abs(a); return {'huefte':((4,3*a,5*a),(0,0,.03*abs(a))),'rumpf':((3,-2.5*a,-8*a),o3),'kopf':((-5,0,5*a),o3),'beinR':((14*a,0,0),(0,0,h+.06*max(0,k))),'beinL':((-14*a,0,0),(0,0,h+.06*max(0,-k))),'griff':((3*q,0,-2*a),(0,0,.03*abs(a))),'sarg':((1.5*q,0,0),o3)}
CLIPS=dict(Laufen=(30,_lauf))
