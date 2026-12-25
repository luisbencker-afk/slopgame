# Bogenschütze: spitze Kapuze, Rabenfeder-Schulter links, Kriegsbogen, Köcher über der rechten Schulter
HR,HL=np.array([-1.04,-.50,1.06]),np.array([1.06,-.62,1.54])
V=lambda *p:np.array(p,float)
def einh(v): return v/np.linalg.norm(v)
def lokal(d,x,y,z,lo,hi,f,k=0): # rechnet f nur im Kasten lo..hi und vereinigt mit d
    s_=[]
    for ax,a,b in zip((x[:,0,0],y[0,:,0],z[0,0,:]),lo,hi):
        i,j=np.searchsorted(ax,a),np.searchsorted(ax,b)
        if j<=i: return d
        s_.append(slice(i,j))
    s_=tuple(s_); q=f(x[s_],y[s_],z[s_]); d[s_]=np.minimum(d[s_],q) if k==0 else su(d[s_],q,k); return d
leer=lambda x:np.full(x.shape,9.,np.float32)
falte=lambda w,p=1.4:(1-np.abs(s(w)))**p # scharfer Faltengrat
def zack(u,seed=0): # unregelmäßige Zacken 0..1, Spitze bei 1
    k=np.floor(u); q=1-np.abs(u-k-.5)*2; return q*(.55+.45*s(k*12.9+seed*3.1)**2)
def blatt(d,x,y,z,p,r,n,L,w,bieg=0.,dick=.021,dach=.35,kerb=0.,rill=1.): # Metallfeder: Wurzel p, Richtung r, Außenseite n
    p=V(*p); r=einh(V(*r)); n=V(*n); n=einh(n-r*(n@r)); b=np.cross(n,r); e=p+r*L+n*bieg*L; m=w+.1; P=np.stack([p,e,p+r*L*.5]); 
    def f(x,y,z):
        X,Y,W=x-p[0],y-p[1],z-p[2]; a=X*r[0]+Y*r[1]+W*r[2]; h=X*n[0]+Y*n[1]+W*n[2]; B=X*b[0]+Y*b[1]+W*b[2]; t=a/L; h=h-bieg*L*cl(t,0,1.1)**2+np.abs(B)*dach
        pr=w*(.80+.20*step(0,.4,t))*(1-cl((t-.42)/.58,0,1)**1.7); 
        if kerb: pr=pr-kerb*w*step(.62,1,((a/w*1.1+(B>0)*.45)%1))*(t>.25)*(t<.93)
        k=np.minimum(np.minimum((pr-np.abs(B))*.8,a+.02),(L-a)*.6); q=np.maximum(np.abs(h)-dick,-k); q=su(q,np.maximum(np.maximum(np.abs(h-.007)-dick-.004,k-.016),-k),.005); q=su(q,np.maximum(np.maximum(np.abs(h-.014)-dick,np.abs(B)-.011),-k),.008)
        s1=np.abs(((a-np.abs(B)*1.1)/.092)%1-.5)*.092; return (q+.008*rill*step(.010,0,s1)*step(.020,.030,k)*step(.012,.022,np.abs(B)))*.85 # Federstrahlen
    return lokal(d,x,y,z,P.min(0)-m,P.max(0)+m,f)
def rabe(x,y,z): # Rabenschädel, Schnabel nach -y
    a=np.abs(x); d=ell(a+.022,y-.04,z+.004,(.118,.165,.088)); d=np.maximum(d,(a*.80+z*.60)-.092); d=su(d,cap(a,y,z,(.012,-.10,.050),(.088,.03,.050),.016,.022),.010); d=su(d,cap(a,y,z,(.080,.02,.04),(.075,.15,-.03),.018),.010)
    for k_ in range(3): d=su(d,tube(x*1.4,y,z,bez([(0,.02+.06*k_,.05-.012*k_),(0,.07+.07*k_,.115-.02*k_),(0,.17+.075*k_,.135-.03*k_)],12),lambda t:.032*(1-t)+.003)[0]*.8,.012)
    sch=tube(a*1.5,y,z,bez([(0,-.02,-.005),(0,-.20,.045),(0,-.34,.0),(0,-.37,-.13)],26),lambda t:.082*(1-t)**.75+.004)[0]*.75; d=su(d,sch,.02)
    un=tube(a*1.5,y,z,bez([(0,.0,-.085),(0,-.14,-.085),(0,-.27,-.085)],14),lambda t:.040*(1-t)+.006)[0]*.75; d=np.minimum(d,un)
    d=ss(d,ell(a-.082,y+.038,z-.002,(.045,.046,.036)),.006); d=ss(d,cap(a,y,z,(.05,-.13,.02),(.035,-.20,.022),.009),.005); d=d+.010*step(.007,0,np.abs(z-.012+.25*(y+.2)**2*(y<-.2)*4+.02))*(y<-.09)*(y>-.33)+.008*step(.006,0,np.abs(y-.02+.5*a))*(z>.05); return d+.010*np.maximum(0,noise(x,y,z,26,3))**1.5+.005*step(.03,0,np.abs(noise(x,y,z,14,8)))
def leder(x,y,z,k=1.): return k*(.0065*step(.075,0,np.abs(noise(x,y,z,11,31)))+.0045*step(.09,0,np.abs(noise(x,y,z,23,32)))+.003*noise(x,y,z,60,33)) # Knitterrisse und Narbung
def achsen(H,A_,x,y,z,q=(1,0,0)): # lokale Lage: W entlang der Achse, X quer, Y nach hinten
    b=V(*q); b=einh(b-A_*(b@A_)); e=np.cross(A_,b); X,Y,W=x-H[0],y-H[1],z-H[2]; return X*b[0]+Y*b[1]+W*b[2],X*e[0]+Y*e[1]+W*e[2],X*A_[0]+Y*A_[1]+W*A_[2]
def hand(x,y,z,H,A_): # kantige Faust aus gegliederten Fingern
    X,Y,W=achsen(H,A_,x,y,z); sg=np.sign(H[0]); d=leer(x); r=(np.abs(X)**3.2+np.abs(Y)**3.2)**(1/3.2); a=np.arctan2(Y,X*sg)
    for i in range(4):
        h=W-(.099-i*.066)-.012*c(a); br=.0305-.0015*i; q=box(r-.090,h,0*h,(.040,br,.1),.014); q=q+.010*step(.10,0,np.abs(((a/.95+.35)%1)-.5)); d=np.minimum(d,q)
    d=su(d,box(X-.055*sg,Y-.075,W,(.075,.060,.135),.03),.015); dau=cap(X*sg,Y,W,(.03,.09,.13),(-.085,-.02,.150),.044,.036); dau=su(dau,cap(X*sg,Y,W,(-.085,-.02,.150),(-.06,-.12,.120),.036,.028),.008); return np.minimum(d,dau)
def zus(ziel,*rest,m=None): # gleiche Werkstoffe am gleichen Knochen zu einem Teil verbinden
    P=[T.pop(n) for n in (ziel,*rest)]; B=[g for _,g,_,_ in P]
    def f(x,y,z):
        d=leer(x)
        for (q,g,_,_) in P: d=lokal(d,x,y,z,[a for a,_ in g],[b for _,b in g],q)
        return d
    T[ziel]=(f,[(min(g[i][0] for g in B),max(g[i][1] for g in B)) for i in range(3)],.008,m or P[0][3])
# --- Kopf
def _huelle(x,y,z):
    a=np.abs(x); d=ell(a+.07,y-.04,z-Z-.02,(.49,.47,.46)); d=su(d,tube(x*1.2,y,z,bez([(0,.02,2.36),(0,.0,2.80),(0,.0,3.08),(0,.36,3.20)],34),lambda t:.31*(1-t)**1.12+.008)[0]*.85,.12)
    return su(d,cap(a*1.25,y,z,(0,-.18,2.42),(0,-.53,2.50),.17,.035)*.85,.12)
def _oeff(x,z): zz=z-Z; return np.abs(x)-.275*cl((.33-zz)/.40,0,1)**.62*cl((zz+.46)/.22,0,1)**.5+np.maximum(zz-.33,0)*.9
def kapuze(x,y,z):
    d=_huelle(x,y,z); e=_oeff(x,z); th=np.arctan2(x,-(y-.05)); g=np.maximum(step(.02,.12,e),step(-.10,.12,y))
    w=.55*noise(x,y,z,5,12); sx=np.sign(x); f=falte(th*3.6+(z-Z)*3.2*sx+w,2.2)*.075+falte(th*6.1-(z-Z)*4.4*sx+1.7*w+.8,2.4)*.040+falte(th*2+(z-Z)*8*sx+w*2,3)*.022; d=d-f*g*step(3.05,2.6,z)+.018*g
    d=d-.022*1.5*falte((z-2.5)*15+np.abs(x)*5+y*6+w*2,2)*step(2.48,2.66,z)*step(3.14,2.95,z) # gestauchte Spitze
    d=np.maximum(d,-np.minimum(np.maximum(e*.8,y-.10),ell(x,y-.02,z-Z+.02,(.335,.36,.40)))); return np.maximum(d,1.80-z)*.8
def saum(x,y,z): # Bronzeborte um die Öffnung, gekerbt
    d=_huelle(x,y,z); e=_oeff(x,z); q=np.maximum(np.maximum(np.abs(d+.005)-.036,np.abs(e-.030)-.032),np.maximum(y+.02,1.86-z)); q=su(q,np.maximum(np.maximum(np.abs(d+.0)-.044,np.abs(np.abs(e-.030)-.026)-.008),np.maximum(y+.02,1.86-z)),.005)
    k=np.abs(((z*13+np.abs(x)*7)%1)-.5)/13; return (q+.013*step(.010,.0,k)*(np.abs(e-.030)<.018))*.8
def gesicht(x,y,z):
    a=np.abs(x); d=ell(x,y-.05,z-Z+.03,(.27,.27,.36)); d=su(d,cap(a,y,z,(.03,-.215,Z+.03),(.20,-.15,Z+.12),.034),.03); d=ss(d,ell(a-.110,y+.24,z-Z+.012,(.098,.07,.056)),.012); return d
def augen(x,y,z): a=np.abs(x); W=z-Z+.012-(a-.11)*.42; return ell(a-.110,y+.190,W,(.082,.042,.031))
def maske(x,y,z): # Halbmaske mit Schnabelgrat und Atemschlitzen
    a=np.abs(x); zz=z-Z; d=ell(a+.05,y-.02,zz+.08,(.34,.33,.42)); d=su(d,cap(a*1.4,y,z,(0,-.24,Z-.05),(0,-.40,Z-.26),.05,.012)*.8,.05); o=-.075+.30*a-.05*step(.06,0,a)*-1; q=np.maximum(np.maximum(np.abs(d)-.022,zz-o),np.maximum(-(zz+.40),y+.02)); q=su(q,np.maximum(np.maximum(np.abs(d)-.034,np.abs(zz-o+.016)-.014),y+.02),.006)
    for i in range(4): q=ss(q,np.maximum(np.abs(zz+.17+i*.045-a*.35)-.009,np.abs(a-.135)-.062),.005)
    return q+hammer(x,y,z,.003)
def kragen(x,y,z): # Gugel in zwei Lagen, spitz ausgezackt
    d=leer(x)
    for i in(0,1):
        t=cl((2.02-z)/.55,0,1.4); X=x/(1.12+.42*cl(t,0,1)); th=np.arctan2(X,-y*1.02); r=np.hypot(X,y*1.02); v=c(th); fw=th*5.2+.8*s(th*2+i)+1.6*(z-1.7)+i
        R=.315+.235*t**.62-.035*i; fa=(falte(fw,2.1)*.085+falte(th*11+2*s(th*3)+z*5,2.2)*.032)*(.35+t); lo=1.60-.125*i+.07*step(0,1,v)-.03*x; lo=lo-.17*zack(th*3.18+.5*i,i+1)
        e=r-R-fa; q=np.maximum(np.maximum(np.abs(e)-.026,lo-z),z-2.0); q=su(q,np.maximum(np.maximum(np.abs(e-.006)-.024,np.abs(z-lo-.022)-.012),z-2.0),.006); d=np.minimum(d,q)
    return d*.6+.0025*noise(x,y,z,80,5)
def fibel(x,y,z): # Rabenschädel hält den Kragen
    X,Y,W=x,y+.61,z-1.70; d=rabe(X/.92,(Y)/.92,W/.92)*.92; r=np.hypot(X,W); q=np.maximum(np.abs(Y-.055)-.022,np.abs(r-.125)-.022); d=np.minimum(d,q)
    for i in range(10): w=i*np.pi/5; d=np.minimum(d,cap(X,Y,W,(.135*c(w),.05,.135*s(w)),(.185*c(w),.05,.185*s(w)),.018,.004))
    return d
# --- Rumpf
def _leib(x,y,z): t=cl((z-1.1)/.6,0,1); return (np.sqrt((x/(.43+.11*t))**2+(y/(.37+.05*t))**2)-1)*.42
def brust(x,y,z): # Schuppenpanzer
    e=_leib(x,y,z); th=np.arctan2(x/.5,-y/.42); d=np.maximum(np.abs(e+.03)-.03,np.abs(z-1.42)-.40)
    for i in range(4):
        z1=1.74-i*.150; n=14; u=th/(2*np.pi)*n+.5*(i%2); k=np.floor(u)%n; w=(u-np.floor(u)-.5)*.209; t=cl((z1-z)/.24,0,1); j=.008*s(k*5.3+i*2.1)
        ka=np.minimum(.100-np.abs(w),z-(z1-.260+j+.8*np.abs(w))); f=e-.004-.050*t-.036*(1-np.abs(w)/.10)-j*.6; q=np.maximum(np.maximum(np.abs(f)-.012,-ka*.8),z-z1); q=su(q,np.maximum(np.maximum(np.abs(f-.004)-.013,ka-.011),np.maximum(-ka*.8,z-z1)),.004); d=np.minimum(d,np.minimum(q,np.sqrt(w*w+(z-z1+.170)**2+(f-.012)**2)-.018))
    return d+narben(x,y,z,16,4,[(-.45,.45),(-.5,-.3),(1.2,1.7)])
def riemen(x,y,z): # Köcherriemen quer über die Brust, zwei Bahnen
    e=_leib(x,y,z)-.062; q=(x+.02)*.74+(z-1.46)*.67; d=leer(x)
    for m,b in((0,.062),(.135,.030)):
        g=np.abs(q-m)-b; f=np.maximum(np.maximum(np.abs(e)-.018,g),y-.1); f=su(f,np.maximum(np.maximum(np.abs(e-.005)-.021,np.abs(g+.010)-.008),y-.1),.005); l=(x*.67-(z-1.46)*.74); d=np.minimum(d,f+.008*step(.006,0,np.abs((l/.03)%1-.5)*.03)*(np.abs(g+.024)<.004))
    return np.maximum(d,np.abs(z-1.32)-.26)
def _band(x,y,z,z0,neig,b,R=.0): th=np.arctan2(x/.5,-y/.44); r=np.sqrt((x/(.475+R))**2+(y/(.415+R))**2); e=(r-1)*.44; W=z-z0-neig*x; return e,W,th
def guertel(x,y,z):
    d=leer(x)
    for z0,ne,b,R in((1.135,.02,.070,0),(1.045,-.20,.045,.045)):
        e,W,th=_band(x,y,z,z0,ne,b,R); q=np.maximum(np.abs(e)-.032,np.abs(W)-b); q=su(q,np.maximum(np.abs(e-.004)-.040,np.abs(np.abs(W)-b+.012)-.010),.006); u=th/.17; k=np.abs(u%1-.5)*.17*.47
        o=np.minimum(np.abs(k-.018-np.abs(W)*.45),9); q=q+.011*step(.007,0,o)*(np.abs(W)<b-.026); d=np.minimum(d,np.maximum(q,-.3-z*0))
    return d
def schnalle(x,y,z): # eckige Schnalle mit Dorn, dazu Beschläge
    d=leer(x); Y=y+.475; W=z-1.135; X,V_=x-.0,W; a=np.abs(X); q=np.maximum(a*.80+np.abs(V_)*.62,a)-.135; r=np.maximum(np.abs(Y)-.030,np.abs(q+.026)-.034); r=su(r,np.maximum(np.abs(Y+.026)-.022,np.abs(q+.026)-.012),.008); r=np.minimum(r,np.maximum(np.abs(Y-.01)-.02,q)); r=np.minimum(r,np.maximum(np.abs(Y+.01)-.024,np.abs(q+.085)-.008)); d=np.minimum(d,r)
    d=su(d,blatt(leer(x),x,y,z,(.12,-.505,1.135),(-1,0,0),(0,-1,0),.27,.030,.05),.006)
    for sg in(-1,1): d=blatt(d,x,y,z,(sg*.13,-.470,1.135),(sg*1,.22,0),(sg*.1,-1,0),.16,.050,-.15)
    return d
def tasche(x,y,z): # Gürteltaschen rechts vorn und links hinten
    d=leer(x)
    for px,py,w,b,h in((-.40,-.36,.72,.115,.125),(-.60,-.02,1.45,.085,.10),(.56,.02,-1.5,.10,.12)):
        def f(x,y,z):
            X,Y=rot(x-px,y-py,w); W=z-.945; bau=.018*step(.10,.0,np.abs(W+.04)); q=box(X,Y+.02,W,(b-.012*W/h,.062+bau,h),.022); kl=W-(-.010+.55*np.abs(X)*-1+.045); q=su(q,np.maximum(np.maximum(box(X,Y+.028,W-.01,(b+.014,.078+bau,h+.012),.018),-(W+.065-np.abs(X)*.75)),-9),.006)
            q=q+.007*step(.008,0,np.abs(W+.065-np.abs(X)*.75-.024))*(Y<-.04); q=su(q,np.maximum(np.maximum(np.abs(np.abs(X)-b*.0)-.017,np.abs(Y+.03)-.092),np.abs(W+.01)-.095),.005); return np.minimum(q,np.sqrt(X*X+(Y+.118)**2+(W+.055)**2)-.020)+leder(x,y,z,.8)
        d=lokal(d,x,y,z,(px-.26,py-.26,.72),(px+.26,py+.26,1.16),f)
    return d
def rock(x,y,z): # zerfetzter Waffenrock, vorn geschlitzt
    th=np.arctan2(x,-y); r=np.hypot(x,y*1.08); t=cl((1.10-z)/.6,0,1.3); fa=falte(th*4.7+.7*s(th*2.3)+t*.8)*.10; R=.40+.24*t**.85+fa*(.2+t); lo=.60-.10*step(-.2,-.7,x)-.20*zack(th*3.5,4)+.02*s(th*47)*s(th*19)
    d=np.maximum(np.maximum(np.abs(r-R)-.034,lo-z),z-1.10); d=np.maximum(d,-np.maximum(np.abs(x-.05)-(.03+.30*(1.08-z)),y)); return d*.55+leder(x,y,z)+narben(x,y,z,24,15,[(-.8,.8),(-.8,-.2),(.4,1.0)],.2,.006,.010)
def hueft(x,y,z): # Hüftplatten als lange Federn in zwei Lagen
    d=leer(x)
    for i,(z0,R,L,w,W) in enumerate(((1.085,.555,.60,.215,(42,86,130)),)):
        for g in W:
            for sg in(-1,1):
                a=np.radians(g)*sg; o=V(np.sin(a),-np.cos(a)*.92,0); d=blatt(d,x,y,z,o*R+V(0,0,z0),o*(.38+.05*i)+V(0,0,-1),o,L*(1+.05*np.sin(g*sg)),w,.09,.024,.26,rill=0.)
    return d+narben(x,y,z,16,7,[(-.8,.8),(-.8,-.2),(.5,1.05)],.24,.010,.014)
# --- Schulter aus Rabenfedern, nur links
SM=V(.72,.0,1.70)
def schulter(x,y,z):
    d=leer(x)
    for i,(el,L,w,n,sp) in enumerate(((-.12,.62,.180,5,2.3),(.35,.54,.170,4,1.9),(.85,.42,.160,3,1.5))):
        for j in range(n):
            f=(j/(n-1)-.5)*sp; o=V(np.cos(f)*np.cos(el),np.sin(f)*np.cos(el),np.sin(el)); p=SM+V(-.06,0,0)+o*V(.31,.33,.33); ab=V(np.cos(f)*np.sin(el),np.sin(f)*np.sin(el),-np.cos(el)); r=ab*.70+o*(.62+.12*i)*np.cos(f*.8)+V(.10,0,.0)
            d=blatt(d,x,y,z,p-r*.05,r,o,L*(1-.16*abs(f)),w,-.10,.024,.38,rill=0.)
    k=ell(x-SM[0]+.02,y,z-SM[2],(.27,.29,.27)); k=k-.03*falte(np.arctan2(y,x-SM[0])*4,3); k=np.maximum(np.maximum(np.abs(k)-.02,-(z-SM[2]-.02)),-(x-.46)); return np.minimum(d,k)+narben(x,y,z,12,9,[(.6,1.3),(-.45,.1),(1.4,2.1)],.18,.007,.010)
def schulterzier(x,y,z): # Rabenschädel auf der Schulter, Kragenring aus Dornen
    X,Y,W=x-SM[0]+.02,y+.08,z-SM[2]-.43; X,Y=rot(X,Y,.55); Y,W=rot(Y,W,.25); return rabe(X/1.55,Y/1.55,W/1.55)*1.55
def rechts(x,y,z): # rechte Schulter: Lederfedern in zwei Lagen, oben ein genähter Bund
    d=leer(x); M=V(-.66,.02,1.66)
    for el,L,w,n,sp in((-.05,.42,.135,5,2.1),(.50,.36,.125,4,1.7)):
        for j in range(n):
            f=(j/(n-1)-.5)*sp; o=V(-np.cos(f)*np.cos(el),np.sin(f)*np.cos(el),np.sin(el)); q=V(-np.cos(f)*np.sin(el),np.sin(f)*np.sin(el),-np.cos(el)); d=blatt(d,x,y,z,M+o*V(.235,.26,.26),q+o*.30,o,L*(1-.1*abs(f)),w,-.06,.021,.45)
    return d+leder(x,y,z)
# --- Arme
def _arme():
    for S,H in((V(-.68,.02,1.60),HR),(V(.68,.02,1.60),HL)): yield S,V(H[0]*1.03,.10,1.27),H+V(0,.11,.01),H
def aermel(x,y,z):
    d=leer(x)
    for S,E,U,H in _arme():
        for A_,B_,r0,r1 in((S,E,.170,.150),(E,U,.150,.095)):
            v=B_-A_; l=((x-A_[0])*v[0]+(y-A_[1])*v[1]+(z-A_[2])*v[2])/(v@v); w=np.arctan2(y-A_[1],x-A_[0]); q=cap(x,y,z,A_,B_,r0,r1); q=q-falte(l*9+.9*s(w*2)+noise(x,y,z,5,9)*2)*.040-falte(l*17-w*1.3,1.8)*.012; d=su(d,q*.75,.03)
    return d
def schiene(x,y,z): # links Stahl mit Klingen, rechts geschnürt
    d=leer(x)
    for S,E,U,H in _arme():
        v=U-E; L=np.linalg.norm(v); v=v/L; q=(x-E[0])*v[0]+(y-E[1])*v[1]+(z-E[2])*v[2]; X,W=x-E[0]-v[0]*q,z-E[2]-v[2]*q; r=np.sqrt(X*X+W*W+(y-E[1]-v[1]*q)**2); w=np.arctan2(W,X); t=q/L; li=H[0]>0
        for i in range(3 if li else 1):
            a0,a1=(.02+.30*i,.40+.30*i) if li else (.10,.96); u=cl((t-a0)/(a1-a0),0,1); R=(.205-.055*t+(.030*(1-u))) if li else .185-.045*t; sp=a0+.10*np.abs(s(w*2))*(1 if li else .3); f=np.maximum(np.abs(r-R)-.015,np.maximum(sp-t,t-a1)*L); f=su(f,np.maximum(np.abs(r-R-.007)-.018,np.abs((t-sp)*L-.018)-.011),.005); f=su(f,np.maximum(np.abs(r-R-.007)-.018,np.abs((t-a1)*L+.012)-.011),.005)
            if not li: # Schnürung über Kreuz
                k=np.abs((t*7+w/.9*.5)%1-.5); k2=np.abs((t*7-w/.9*.5)%1-.5); f=f-.013*step(.13,.05,np.minimum(k,k2))*(np.abs(w-1.2)<.45)
                for g in(.24,.80): f=su(f,np.maximum(np.abs(r-R-.012)-.022,np.abs(t-g)*L-.024),.005)
            d=np.minimum(d,f+(.016 if li else .011)*step(.16,.0,np.abs((w/(2*np.pi)*(9 if li else 14))%1-.5))*step(.99,.94,t))
        if not li:
            for a in(-.7,0,.7): d=blatt(d,x,y,z,E+V(-.05,-.02,.10),V(-.55+.3*a,.75,.15+a*.7),V(-.8,-.3,.5),.27,.085,.0,.020,.5)
        if li:
            for t0,l in((.12,.34),(.42,.28),(.70,.22)): d=blatt(d,x,y,z,E+v*L*t0+V(.13,0,-.05),V(.55,.62,-.45),V(.5,-.3,.8),l,.055,.15,.020,.4)
    return d+hammer(x,y,z,.003)
BA=einh(V(.17,0,1)); PA=einh(V(.06,.26,1)) # Achsen von Bogen und Pfeil
def haende(x,y,z): return np.minimum(hand(x,y,z,HR,PA),hand(x,y,z,HL,BA))+leder(x,y,z,.6)
def knoechel(x,y,z): # Metallplättchen auf den Fingern
    d=leer(x)
    for H,A_ in((HR,PA),(HL,BA)):
        X,Y,W=achsen(H,A_,x,y,z)
        for i in range(4):
            h=W-(.099-i*.066); q=box(X,Y+.128,h,(.040-.002*i,.012,.022),.006); d=np.minimum(d,su(q,cap(X,Y,h,(0,-.13,0),(0,-.172,0),.016,.003),.012))
    return d
# --- Beine
def _fuss(x,y): return rot(np.abs(x)-.29,y,-.24)
def bein(x,y,z): a=np.abs(x); q=cap(a,y,z,(.29,.02,.42),(.19,0,1.02),.165,.20); return np.maximum(q*.8-falte(z*15+.8*s(np.arctan2(y,a-.25)*2)+noise(x,y,z,5,3)*2)*.024,.03-a) # Beine getrennt, sonst reißt die Feldfassung bei x=0 auf
def stiefel(x,y,z):
    a,q=_fuss(x,y); t=cl((q+.60)/.80,0,1); hw=.155*step(-.12,.42,t)**.8*(1-.18*step(.45,.8,t)); H=.085+.23*step(.12,.85,t)**1.1; d=np.maximum(np.abs(a)-hw*(1-.55*cl(z/np.maximum(H,.01),0,1)**2.4),np.maximum(z-H,np.maximum(-z,np.abs(q+.20)-.40)))*.75; d=d+.010*falte((q+.02)*22+a*4)*step(.35,.6,t)*-1
    r=np.hypot(a,q-.05); R=.150+.055*step(.15,.62,z); d=su(d,np.maximum(r-R,np.abs(z-.36)-.26),.05); d=d-.014*falte(z*24+np.arctan2(a,-q)*1.2)*step(.5,.35,z)*(z>.18)
    w=np.arctan2(a,-(q-.05)); lo=.52-.09*zack(w*1.6+.5,2); st=np.maximum(np.maximum(np.abs(r-R-.028-.05*(z-.5))-.018,lo-z),z-.655); st=su(st,np.maximum(np.abs(r-R-.036)-.022,np.abs(z-.64)-.014),.005); d=np.minimum(d,st)
    so=np.maximum(np.abs(a)-hw-.020,np.maximum(np.abs(z-.022)-.024,np.abs(q+.20)-.425))*.8; return np.maximum(np.minimum(d,so),-z)+leder(x,y,z,1.1)
def riemchen(x,y,z): # Riemen und Schnallen der Stiefel
    a,q=_fuss(x,y); r=np.hypot(a,q-.05); d=leer(x)
    for i,z0 in enumerate((.225,.345,.455)):
        W=z-z0-(a*.25)*(-1)**i; R=.176+.055*step(.15,.62,z); f=np.maximum(np.abs(r-R)-.013,np.abs(W)-.026); f=su(f,np.maximum(np.abs(r-R-.004)-.015,np.abs(np.abs(W)-.020)-.006),.004); d=np.minimum(d,f)
    return d
def schienbein(x,y,z): # Schienbeinplatte, Kniedorn, Zehenkappe
    d=leer(x)
    for sg in(-1,1):
        u=lambda a,q:(sg*(a*c(.24)-q*s(.24)*-1),a*-s(.24)+q*c(.24)) # zurück in die Welt
        def P(a,q,zz): A,B=rot(a,q,.24); return V(sg*(A+.29),B,zz)
        def D(a,q,zz): A,B=rot(a,q,.24); return V(sg*A,B,zz)
        d=blatt(d,x,y,z,P(0,-.225,.60),D(0,.04,-1),D(0,-1,0),.42,.085,.10,.021,.5); d=blatt(d,x,y,z,P(0,-.250,.50),D(0,-.18,1),D(0,-1,0),.30,.105,.18,.022,.45)
        for k in(-1,1): d=blatt(d,x,y,z,P(k*.10,-.20,.52),D(k*.55,-.05,1),D(k*.5,-1,0),.20,.055,.12,.020,.4)
        for i in range(3): d=blatt(d,x,y,z,P(0,-.12-.12*i,.290-.052*i),D(0,-1,-.42+.10*i),D(0,-.4,1),.25,.115-.012*i,-.05,.020,.62)
    return np.maximum(d,-z)
# --- Bogen
def bk(x,y,z): # Bogenebene: U zur Sehne, N Tiefe, W aufwärts
    U,N,W=achsen(HL,BA,x,y,z,(-1,-.20,0)); return U,N,W
OB=bez([(-.01,.06),(-.22,.55),(.80,.70),(.72,1.18),(.02,1.30),(-.02,1.62)],44); UN=OB*[1,-.80]
def _lauf(U,W): # vorzeichenbehafteter Abstand zur Bogenlinie und Lage 0..1
    d=np.full(U.shape,9.,np.float32); T=np.zeros(U.shape,np.float32); S_=np.zeros(U.shape,np.float32)
    for P,sg in((OB,1),(UN,-1)):
        for i in range(0,len(P)-1):
            a,b=P[i],P[i+1]; ex,ey=b-a; L2=ex*ex+ey*ey; h=cl(((U-a[0])*ex+(W-a[1])*ey)/L2,0,1); q=np.hypot(U-a[0]-ex*h,W-a[1]-ey*h); m=q<d; d=np.where(m,q,d); T=np.where(m,(i+h)/(len(P)-1),T); S_=np.where(m,np.sign((U-a[0])*ey-(W-a[1])*ex)*sg,S_)
    return d*S_,T # >0 = Sehnenseite
def _dick(t): return .070*(1-t*.62),.095*(1-t*.66)+.075*step(.08,.24,t)*step(.50,.28,t)+.030*step(.50,.62,t)*step(.80,.66,t)
def bogen(x,y,z):
    U,N,W=bk(x,y,z); n,t=_lauf(U,W); inn,aus=_dick(t); k=np.minimum(inn-n,n+aus); b=.075*(1-.45*t); d=np.maximum(-k*.9,np.abs(N)-b*(1-.45*step(.035,.0,k))); d=np.maximum(d,t*0+np.abs(W)-1.63*np.where(W>0,1,.80))
    mu=np.abs(k-.030)-.006; d=d+.014*step(.006,-.003,mu)*(np.abs(N)>b*.4)*(t>.12)*(t<.80); m=np.abs(((t*34+np.abs(n+.03)*9)%1)-.5); d=d+.012*step(.16,.04,m)*(k>.036)*(t>.17)*(t<.72)*(np.abs(N)>b*.4)+.003*np.abs(s(n*150+t*8))
    g=np.abs(W)<.17; h=np.sqrt((U+.012)**2+(N)**2)-.060+.008*np.abs(s(W*62+np.arctan2(N,U))); return np.minimum(d,np.maximum(h,np.abs(W)-.18))
def wicklung(x,y,z): # Sehnenwicklungen, runde Schnur eng am Holz
    U,N,W=bk(x,y,z); n,t=_lauf(U,W); d=leer(x); inn,aus=_dick(t); m=(inn-aus)/2; q=np.sqrt(((n-m)/((inn+aus)/2))**2.0+0*n); a,b=(inn+aus)/2,.075*(1-.45*t); q=((np.abs(n-m)/a)**3.2+(np.abs(N)/b)**3.2)**(1/3.2); q=(q-1)*np.minimum(a,b)
    for a0,b0 in((.125,.172),(.475,.525),(.70,.728)): d=np.minimum(d,np.maximum(q-.004-.016*np.sqrt(np.abs(s(t*400+N*9+n*3))),np.maximum(a0-t,t-b0)*1.7))
    return d*.8
def klingen(x,y,z): # Stahl am Bogen: gezähnter Grat und Sicheln am Rücken
    U,N,W=bk(x,y,z); n,t=_lauf(U,W); inn,aus=_dick(t); z_=(t*17)%1; h=aus+.012+.050*z_**1.3*step(.10,.2,t)*step(.86,.7,t); d=np.maximum(np.maximum(-n-h,n+aus-.05),np.abs(N)-.020-.35*(h+n)*(1/3)); d=np.maximum(d,np.maximum(.10-t,t-.86))*.7
    for sg,f in((1,1.),(-1,.80)):
        W1=W*sg/f
        for p,l,w in(((-.10,.20),.33,.075),((-.015,.52),.30,.065),((.30,.83),.26,.055)):
            P=bez([p,(p[0]-l*.75,p[1]+l*.10),(p[0]-l*.80,p[1]+l*1.05)],24); q=np.full(x.shape,9.,np.float32)
            for i in range(23): h=np.hypot(U-P[i][0],W1-P[i][1])-w*(1-i/23)**.8-.003; q=np.minimum(q,h)
            d=np.minimum(d,np.maximum(q,np.abs(N)-.030*step(.004,-.045,q)-.006))
    return d*.85
_e,_v=OB[37],einh(OB[37]-OB[33]); HP=np.array([(a,0,b) for a,b in bez([_e,_e+_v*.16,_e+_v*.26+(-.10,.10),_e+(-.20,.40),_e+(-.02,.52)],46)])
def spitzen(x,y,z): # Knochenenden des Bogens und Rabenschädel am Griff
    U,N,W=bk(x,y,z); d=leer(x)
    for sg,f in((1,1.),(-1,.80)):
        W1=W*sg/f; q,t=tube(U,N,W1,HP,lambda t:.070*(1-t)**.75+.005); k=(t*13)%1; q=q-.012*k**1.6*(1-t)+.006; d=np.minimum(d,q); d=np.minimum(d,cap(U,N,W1,(_e[0]+_v[0]*.12,0,_e[1]+_v[1]*.12),(_e[0]+_v[0]*.12+.15,0,_e[1]+_v[1]*.12+.09),.034,.004))
        X=N/.95; Y=(U+.075)/.95; WW=(W1-.235)/.95; d=np.minimum(d,rabe(X,Y,WW)*.95) if sg>0 else d
    return d
def sehne(x,y,z,o=1): # obere/untere Hälfte, jede reicht über die Mitte hinaus, damit sie gespannt bis zur Hand kommt
    U,N,W=bk(x,y,z); i=int(np.argmax(OB[:,0])); u=OB[i,0]+.045; w=OB[i,1]; return cap(U,N,W*o,(u,0,w if o>0 else w*.80),(u,0,-.245 if o>0 else -.292),.019)
def sehneU(x,y,z): return sehne(x,y,z,-1)
def sehnenende(x,y,z): # Stück vom Wurfarm bis zur Nocke, starr
    U,N,W=bk(x,y,z); i=int(np.argmax(OB[:,0])); u=OB[i,0]+.045; w=OB[i,1]; return np.minimum(*[cap(U,N,W*sg/f,(u,0,w),(_e[0]+_v[0]*.12+.05,0,_e[1]+_v[1]*.12+.02),.019) for sg,f in((1,1.),(-1,.80))])
# --- Pfeile und Köcher
KU,KO=V(.24,.86,.92),V(-.52,.66,2.10); KA=einh(KO-KU); KL_=np.linalg.norm(KO-KU)
def _kk(x,y,z): X,Y,W=achsen(KU,KA,x,y,z); return X,Y,W
PF=[(0,.0,.60),(.10,.03,.50),(-.10,.04,.55),(.04,-.105,.47),(-.07,-.09,.64),(.06,.115,.62),(-.03,.12,.45)]
def koecher(x,y,z):
    X,Y,W=_kk(x,y,z); r=np.hypot(X,Y*1.12); w=np.arctan2(Y,X); R=.165+.050*cl(W/KL_,0,1)**1.5; n=np.abs((w/(2*np.pi)*10)%1-.5)*2; d=np.maximum(np.maximum(r-R+.010*n**2,-W),W-KL_-.06*np.abs(s(w*2.5))); d=np.maximum(d,-np.maximum(r-R+.035,.95-W)); d=d+.009*step(.010,0,np.abs(np.abs(W/KL_-.5)-.17-.05*np.abs(s(w*2.5)))*KL_); na=np.abs(np.abs(w+1.3)-.35)*R; d=d+.010*step(.007,0,na)+.012*step(.35,.15,np.abs(((W/.045)%1)-.5))*step(.016,.008,np.abs(na-.022)); return su(d,cap(X,Y,W,(0,0,0),(0,0,-.16),.12,.03),.05)+leder(x,y,z,1.2)+narben(X,Y,W,40,17,[(-.2,.2),(-.2,.2),(0,1.4)],.2,.006,.011)
def koecherband(x,y,z):
    X,Y,W=_kk(x,y,z); r=np.hypot(X,Y*1.12); w=np.arctan2(Y,X); d=leer(x); R=.165+.050*cl(W/KL_,0,1)**1.5
    for g,b in((.03,.035),(.45,.028),(.93,.045)): h=W-g*KL_-.06*np.abs(s(w*2.5))*(g>.9); q=np.maximum(np.abs(r-R-.004)-.020,np.abs(h)-b); q=su(q,np.maximum(np.abs(r-R-.010)-.022,np.abs(np.abs(h)-b+.008)-.008),.005); u=np.abs((w/(2*np.pi)*12)%1-.5)*2*np.pi/12*R; d=np.minimum(d,np.minimum(q,np.sqrt(u*u+h*h+(r-R-.024)**2)-.015))
    return d
def schaft(x,y,z):
    X,Y,W=_kk(x,y,z); d=leer(x)
    for a,b,l in PF: d=np.minimum(d,cap(X,Y,W,(a*.8,b*.8,KL_-.3),(a*1.7,b*1.7,KL_+l+.10),.019)); d=np.minimum(d,cap(X,Y,W,(a*1.68,b*1.68,KL_+l+.07),(a*1.72,b*1.72,KL_+l+.12),.030))
    return d
def pfeil(x,y,z): X,Y,W=achsen(HR,PA,x,y,z); return np.minimum(cap(X,Y,W,(0,0,-.70),(0,0,.66),.030),_fahnen(X,Y,W,.27,.36,.100,.55))
def _fahnen(X,Y,W,w0,L,H,dr): # drei Federfahnen am Pfeilende, unten schräg, mit Rissen
    d=np.full(X.shape,9.,np.float32); t=(W-w0)/L
    for i in range(3):
        a=dr+i*2.0944; q=X*c(a)+Y*s(a); n=-X*s(a)+Y*c(a); h=H*step(-.02,.34,t)*(1-.25*step(.8,1,t))-.055*step(.72,1,(t*4+i*.37)%1); k=np.minimum(np.minimum(h-q,q+.01),np.minimum(W-w0,w0+L-W+q*.7)); g=np.abs(((W-q*.9)/.030)%1-.5); d=np.minimum(d,np.maximum(np.abs(n)-.009-.006*g,-k*.8))
    return d
def feder(x,y,z):
    X,Y,W=_kk(x,y,z); d=leer(x)
    for i,(a,b,l) in enumerate(PF): m=(W-KL_+.3)/(l+.4)*.9+.8; d=np.minimum(d,_fahnen(X-a*m,Y-b*m,W,KL_+l-.30,.36,.092,i*1.3))
    return d
def pfeilspitze(x,y,z): # breite Spitze mit Widerhaken
    X,Y,W=achsen(HR,PA,x,y,z); W=W-.11; X,Y=rot(X,Y,.25); t=(-W-.72)/.42; a=np.abs(X); b=.135*(1-t)*(t>0)+.0; ob=.72-.13*a/.13; k=np.minimum((.135*cl(1-t,0,1.4)-a)*.9,(-W-.72+.9*a)*.7+.0); hak=np.maximum(k*-1,-(a*.0-W-.60)); d=np.maximum(np.maximum(-k,np.abs(Y)-.006-.026*step(0,.07,k)),-(-W-.60)); d=ss(d,np.maximum(np.abs(a-.052)-.012,np.abs(-W-.80)-.045),.004); return np.minimum(d,np.maximum(np.hypot(X,Y)-.036-.006*np.abs(s(W*90)),np.abs(W+.72)-.08))
def umhang(x,y,z): # kurzer, zerrissener Umhang, nach rechts verweht
    t=cl((1.86-z)/1.25,0,1.2); X=x+.22*t**1.6; b=.50+.40*t-.16*t*(X>0); yy=.36+.33*t**1.2-(np.abs(X))**2*.42*(1-.35*t); w=X*9+1.4*s(X*3+z*1.3)+.8*t; f=(falte(w)*.11+falte(w*2.3+1,1.8)*.035)*(.25+t); q=X/.17; lo=.62+.16*X+.7*step(.42,.80,X)-.42*zack(q,6)+.05*s(X*31)*s(X*13+2)
    d=np.maximum(np.maximum((np.abs(y-yy-f)-.026)*.5,np.abs(X)-b+.05*np.abs(s(z*13))*t),np.maximum(z-1.62,(lo-z)*.6))
    for px,pz,a,h in((-.55,.95,.030,.15),(.30,.88,.035,.13),(-.15,.75,.028,.12),(.62,1.05,.025,.10)): d=np.maximum(d,-(np.sqrt(((X-px-(z-pz)*.2)/a)**2+((z-pz)/h)**2)-1)*a*.6) # Risse
    return d
T={'kapuze':(kapuze,[(-.56,.56),(-.68,.66),(1.78,3.26)],.0085,'stoff'),'saum':(saum,[(-.42,.42),(-.66,.02),(1.8,2.66)],.0065,'bronze'),'gesicht':(gesicht,[(-.3,.3),(-.32,.36),(1.74,2.52)],.0085,'dunkel'),'augen':(augen,[(-.24,.24),(-.28,-.1),(2.04,2.26)],.008,'glut'),'maske':(maske,[(-.36,.36),(-.50,.05),(1.72,2.26)],.006,'silber'),
'kragen':(kragen,[(-1.02,1.02),(-.78,.78),(1.24,2.04)],.0085,'stoff'),'fibel':(fibel,[(-.24,.24),(-1.0,-.44),(1.48,1.92)],.005,'bronze'),'brust':(brust,[(-.64,.64),(-.56,.56),(1.0,1.84)],.007,'dunkel'),'riemen':(riemen,[(-.66,.66),(-.62,.14),(1.04,1.80)],.0065,'leder'),
'guertel':(guertel,[(-.62,.62),(-.56,.56),(.84,1.26)],.0065,'leder'),'schnalle':(schnalle,[(-.36,.36),(-.64,-.34),(.94,1.32)],.0055,'silber'),'tasche':(tasche,[(-.84,.84),(-.64,.3),(.74,1.12)],.0068,'leder'),'rock':(rock,[(-1.0,1.0),(-.94,.94),(.26,1.12)],.0095,'leder'),'hueft':(hueft,[(-1.0,1.0),(-.90,.92),(.36,1.14)],.0080,'dunkel'),
'schulter':(schulter,[(.34,1.72),(-.80,.80),(1.12,2.24)],.0080,'dunkel'),'schulterzier':(schulterzier,[(.36,1.20),(-.80,.32),(1.80,2.40)],.007,'knochen'),'rechts':(rechts,[(-1.22,-.40),(-.52,.56),(1.14,2.06)],.0075,'leder'),
'aermel':(aermel,[(-1.32,1.32),(-.62,.36),(1.0,1.90)],.0095,'stoff'),'schiene':(schiene,[(-1.46,1.66),(-.62,.56),(.84,1.82)],.0080,'silber'),'haende':(haende,[(-1.28,1.30),(-.80,-.30),(.84,1.82)],.0072,'leder'),'knoechel':(knoechel,[(-1.2,1.24),(-.86,-.56),(.88,1.76)],.0055,'silber'),
'bein':(bein,[(-.56,.56),(-.3,.3),(.24,1.26)],.012,'stoff'),'stiefel':(stiefel,[(-.66,.66),(-.74,.34),(-.01,.70)],.0085,'leder'),'riemchen':(riemchen,[(-.62,.62),(-.30,.36),(.14,.54)],.0065,'leder'),'schienbein':(schienbein,[(-.76,.76),(-.86,.10),(-.01,.90)],.0075,'silber'),
'bogen':(bogen,[(.40,1.60),(-1.0,-.30),(-.10,3.22)],.0075,'leder'),'wicklung':(wicklung,[(.40,1.50),(-1.0,-.34),(.1,3.0)],.0065,'rot'),'klingen':(klingen,[(.40,1.95),(-1.0,-.34),(.0,3.15)],.0065,'silber'),'spitzen':(spitzen,[(.60,1.90),(-.92,-.34),(-.2,3.44)],.0068,'knochen'),'sehne':(sehne,[(.30,1.40),(-1.0,-.4),(-.1,3.2)],.008,'knochen'),'sehneU':(sehneU,[(.30,1.40),(-1.0,-.4),(-.1,3.2)],.008,'knochen'),'sehnenende':(sehnenende,[(.30,1.40),(-1.0,-.4),(-.1,3.2)],.008,'knochen'),
'koecher':(koecher,[(-.86,.56),(.36,1.16),(.68,2.36)],.0085,'leder'),'koecherband':(koecherband,[(-.86,.56),(.36,1.16),(.76,2.36)],.0068,'bronze'),'schaft':(schaft,[(-1.24,-.20),(-.90,1.0),(.16,3.0)],.0068,'fell'),'feder':(feder,[(-1.30,-.30),(-.62,1.0),(1.26,3.02)],.0065,'knochen'),'pfeil':(pfeil,[(-1.30,-.80),(-.95,-.20),(.16,1.80)],.008,'knochen'),'pfeilspitze':(pfeilspitze,[(-1.30,-.92),(-1.0,-.52),(-.12,.52)],.0055,'knochen'),
'umhang':(umhang,[(-1.32,.96),(-.2,1.1),(.12,1.88)],.0105,'gruen'),'sockel':T['sockel']}
for q in(('kapuze','gesicht'),('brust','schulter'),('fibel','koecherband'),('koecher','riemen','rechts'),('feder','schaft','schulterzier'),('rock','guertel','tasche'),('stiefel','riemchen','bein'),('spitzen','sehnenende'),('haende','bogen','wicklung','knoechel'),('schiene','klingen'),('pfeil','pfeilspitze'),('hueft','schnalle')): zus(*q)
T={n:(f,g,max(h,.008),m) for n,(f,g,h,m) in T.items()}
# --- BLENDER ---
AN=dict(kapuze='kopf',saum='kopf',augen='kopf',maske='kopf',kragen='rumpf',brust='rumpf',fibel='rumpf',koecher='rumpf',feder='rumpf',rock='huefte',hueft='huefte',aermel='arm',schienbein='bein',spitzen='armL',sehne='sehneO',sehneU='sehneU',pfeil='handR')
GEW=dict(saum=0.98,augen=0.16,maske=1.26,kragen=2.22,aermel=0.91,schienbein=1.02,sehne=0.12,sehneU=0.11,umhang=1.79,kapuze=2.37,brust=4.85,fibel=0.97,koecher=1.85,feder=2.36,rock=2.61,stiefel=2.55,spitzen=1.21,haende=2.73,schiene=2.28,pfeil=0.81,hueft=1.65)
KLEIN=('fibel',)
KNOCHEN=dict(handR=((-1.04,-.50,1.06),'armR'),sehneO=((.746,-.717,2.553),'armL'),sehneU=((.460,-.717,.874),'armL'))
def HIEB(t): # seitlich stellen, Sehne bis zur Wange ziehen, halten, lösen
    b=e(0,.26,t)-e(.80,1,t); z=e(.26,.50,t)-e(.60,.64,t); r=e(.60,.68,t)-e(.76,.96,t); v=lambda w,k:tuple(k*q for q in w)
    return {'huefte':((0,0,-34*b),(0,0,0)),'rumpf':((-3*z,0,-52*b),(0,0,0)),'kopf':((3*z,0,80*b),(0,0,0)),'armL':((0,0,-15*b),(0,0,.04*b)),
     'armR':(v((-60.5,-1.9,57.8-34*r),b),(-.036*b+(1-z)*.60*b-.30*r,.053*b-(1-z)*.10*b,-.014*b-(1-z)*.10*b)),'handR':(v((.2,-30.6,7.9),b),(0,0,0)),
     'sehneO':(v((-7.6,36.2,-3.5),z),(0,0,0)),'sehneU':(v((7.,-42.3,-6.3),z),(0,0,0)),'mantel':((6*b+8*r,0,0),(0,0,0))}
def lauf_(t): # wie der gemeinsame Lauf, aber angehoben und mit ruhigerem Waffenarm: nichts schlägt in den Boden
    w=S(tau*t); q=math.cos(tau*t); return {'huefte':((3,3*w,5*w),(0,0,.045+.055*abs(w))),'rumpf':((3,-3*w,-8*w),o3),'kopf':((-5,0,5*w),o3),'beinR':((17*w,0,0),(0,0,.06*max(0,q))),'beinL':((-17*w,0,0),(0,0,.06*max(0,-q))),'armR':((-9-6*w,0,0),(0,0,.03)),'armL':((6*w,0,0),o3),'mantel':((10+5*S(2*tau*t),0,0),o3)}
CLIPS=dict(Laufen=(30,lauf_))
