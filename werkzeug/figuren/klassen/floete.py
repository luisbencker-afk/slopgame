# Rattenfänger: hagerer, unheimlicher Verführer mit eiserner Hakennasenmaske, gefiederter Spitzhut, übergroße Knochenflöte quer am Mund, Rattenschwänze am Mantel, Ratte auf der Schulter
exec(open(os.path.join(os.path.dirname(_k),"toten.py")).read().split("T={'maske'")[0]) # gemeinsame Helfer: bahn, zacken, zotteln, hand, gesicht, web, narbung ...
KO=np.array([0,-.22,2.10]); MU=np.array([.12,-.64,1.88]); FA=norm((-1,-.04,-.20)) # Mund, Flötenachse
HA=(MU+FA*1.02,MU+FA*.46); EB=(np.array([-.98,-.10,1.22]),np.array([.74,-.52,1.34])); SC=(np.array([-.50,.02,1.68]),np.array([.50,.02,1.68]))
def kopf_(x,y,z): # Eisenmaske: wenige große Flächen, Hakennase, tiefe Augenhöhlen
    X,Y,W=x,y-KO[1],z-KO[2]; a=np.abs(X); e=np.maximum(np.maximum(a*.60-Y*.80-.290+.10*W*(W<0),a-.285+.42*cl(-W-.04,0,.4)),np.maximum(-Y*.86+W*.51-.375,-Y*.90-W*.44-.370)); d=np.maximum(np.maximum(e,W-.36),Y-.06); d=np.minimum(np.maximum(d,-W-.36),ell(X,Y-.03,W-.06,(.255,.28,.29)))
    b,w=rot(a-.13,W-.125,-.34); d=su(d,np.maximum(np.maximum(np.abs(w)-.034,np.abs(b)-.165),np.maximum(e-.050,Y))*.9,.008); d=ss(d,np.maximum(np.maximum(np.abs(w+.085)-.048,np.abs(b+.005)-.092),np.maximum(Y+.05,-e-.13)),.008)
    n=su(cap(X,Y,W,(0,-.32,.09),(0,-.47,-.03),.050,.055),cap(X,Y,W,(0,-.47,-.03),(0,-.56,-.23),.055,.008),.02); d=su(d,n,.012); return d+hammer(x,y,z,.004)
def augen_(x,y,z):
    a,w=rot(np.abs(x)-.13,z-KO[2]-.125,-.34); d=box(a+.005,y+.425-.55*np.abs(x),w+.085,(.086,.035,.040),.008)
    return d
def haar(x,y,z): # strähniges Haar und dünner Schnauzbart
    d=leer(x)+8; a=np.abs(x)
    for p,q,r in(((.20,-.12,2.24),(.30,-.30,1.78),.070),((.22,.0,2.24),(.36,-.10,1.70),.085),((.18,.14,2.24),(.26,.20,1.66),.10),((.05,.16,2.24),(.07,.26,1.62),.11)): d=su(d,cap(a,y,z,p,q,r,.010),.012)
    return d+.014*np.abs(s(x*36+z*6+y*20))-.006
def hut_(x,y,z):
    X,Y=x,y-KO[1]-.04; th=np.arctan2(X,-Y); r=np.hypot(X,Y); q=cl((r-.26)/.36,0,1.3); rand=.52+.26*cl(c(th),0,1)**5+.10*np.abs(s(th))-zacken(th,31,11,0,.10,.12); h=2.345+.20*q**1.5*np.abs(s(th))**1.4+.05*q*cl(c(th),0,1)+.02*q*s(th*5); d=np.maximum(np.maximum(np.abs(z-h)-.034,r-rand),-(r-.16))*.75
    t=cl((z-2.30)/1.12,0,1.1); cx=-.02+.05*s(t*5)-.30*t**3.2; cy=KO[1]+.05+.16*t+.10*t*t; X,Y=x-cx,y-cy; w=np.arctan2(X,-Y); R=.300*np.maximum(1-t,0)**.85+.022; kn=(1-np.abs(s(t*9+.9*s(w+.5)+.4*s(w*3))))**1.6; R=R+.045*kn*(1-t*.5); k=np.maximum(np.hypot(X,Y)-R,np.maximum(z-3.42,2.30-z))*.70; d=brandloch(su(d,k,.03),x,z+(y>-.2)*9,[(.08,2.76,.05)]); return d+narbung(x,y,z,.8)
def band(x,y,z): # Eisenreif mit Dornen und Schädel
    X,Y=x+.02,y-KO[1]-.07; r=np.hypot(X,Y); zz=z-2.52-.03*X; w=np.arctan2(X,-Y); d=box(r-.285,0*x,zz,(.036,.1,.058),.012); u=((w/.62)+.5)%1-.5; d=su(d,np.maximum(np.hypot(u*.62*r,zz)-.040+.30*cl(r-.33,0,.2),np.maximum(.30-r,r-.47))*.9,.01); return np.minimum(d,totenkopf(X/.44,(Y+.37)/.44,(zz-.02)/.44)*.44)+hammer(x,y,z,.004)
def feder(x,y,z): # zwei lange Federn: Kiel und wenige breite Fahnenstrahlen
    d=leer(x)
    for P,b,n in((bez([(.24,-.24,2.42),(.50,-.10,3.16),(1.08,.05,3.40),(1.34,.12,2.60)],61),.21,21),(bez([(.26,-.16,2.42),(.42,.10,2.80),(.92,.26,2.80),(1.10,.30,2.16)],61),.15,17)):
        d=np.minimum(d,tube(x,y,z,P,lambda t:.034*(1-t*.75))[0])
        for i in range(n):
            t=.10+.86*i/(n-1); j=int(t*59); q=P[j]; T_=norm(P[j+1]-P[j]); N=norm(np.array([-T_[2],0,T_[0]])); w=b*np.sin(np.pi*min(1,t*.95+.02)**.8)**.7+.02
            for sg in(-1,1):
                if (i*3+sg)%16==5: continue
                e_=q+N*sg*w+T_*(.10+.05*(i%2)); d=bei(d,x,y,z,(q+e_)/2,.30,lambda X,Y,W:cap(X,(Y-q[1])*2.2+q[1],W,q,e_+[0,(e_[1]-q[1])*1.2,0],.072,.012)*.6)
    return d
def floete_(x,y,z): # Oberschenkelknochen als Flöte
    U=norm(np.cross(FA,[0,1,0])); V=np.cross(FA,U); u,v,w=achsen(x,y,z,MU,U,V,FA); t=cl((w+.16)/1.75,0,1); R=.072+.030*np.abs(2*t-1)**2.5; d=np.maximum(np.hypot(u,v)*(1+.04*s(np.arctan2(u,v)*3+w*3))-R,np.maximum(-w-.16,w-1.60))
    for sg in(-1,1): d=su(d,ell(u-sg*.055,v,w+.17,(.065,.075,.075)),.025)
    q=MU+FA*1.62; X,Y,W=x-q[0],y-q[1]+.02,z-q[2]-.05; X,Y=rot(X,Y,.62); X,W=rot(X,W,.15); d=np.minimum(d,totenkopf(X/.72,Y/.72,W/.72)*.72)
    for h in(-.0,.24,.70,.80,1.24,1.36): X_=-.10; d=ss(d,np.sqrt((v-np.sign(V[1])*-.075)**2+u**2+(w-h)**2)-.036,.008)
    return d+.012*step(.05,.0,np.abs(noise(x,y,z,16,13)))+narben(x,y,z,24,11,[(-1.5,.2),(-.75,-.5),(1.5,2.)],.12,.008,.012)+.005*noise(x,y,z,45,33)
def ringe(x,y,z):
    U=norm(np.cross(FA,[0,1,0])); V=np.cross(FA,U); u,v,w=achsen(x,y,z,MU,U,V,FA); r=np.maximum(np.maximum(np.abs(u),np.abs(v)),(np.abs(u)+np.abs(v))*.7071); d=leer(x)+8
    for h in(.14,.62,1.20,1.44): d=np.minimum(d,box(r-.095,0*x,w-h,(.030,.1,.032),.010))
    return d+hammer(x,y,z,.004)
def ratte(X,Y,W): # sitzt auf allen vieren, Blick nach -Y, Länge 0,55
    a=np.abs(X); d=ell(X,Y-.12,W-.15,(.135,.20,.145)); d=su(d,ell(X,Y+.04,W-.17,(.105,.15,.115)),.05); d=su(d,cap(X,Y,W,(0,-.14,.22),(0,-.34,.155),.092,.030),.03); d=su(d,cap(a,Y,W,(.075,-.12,.10),(.085,-.18,.0),.035,.026),.02); d=su(d,ell(a-.12,Y-.17,W-.07,(.055,.11,.075)),.02); d=su(d,cap(a,Y,W,(.12,.10,.02),(.13,.0,.0),.03,.022),.015)
    d=ss(d,ell(a-.066,Y+.235,W-.235,(.022,.030,.022)),.006); d=np.minimum(d,box(a-.012,Y+.335,W-.095,(.010,.014,.040),.004))
    for i in range(5): d=su(d,cap(X,Y,W,(.04*(-1)**i,.22-.085*i,.22+.03*(i==2)),(.05*(-1)**i,.34-.085*i,.37+.02*(i%2)),.055,.006),.02)
    return d+.020*np.abs(s(Y*26+16*np.abs(X)+W*14))*step(-.22,-.05,Y)-.008
def rohr(X,Y,W): # Ohren und Schnauze
    a=np.abs(X); d=ell(*((lambda u,v:(u,Y+.115+.3*u,v))(*rot(a-.090,W-.325,.35))),(.050,.020,.085)); return np.minimum(ss(d,ell(a-.095,Y+.15,W-.325,(.028,.026,.056)),.006),ell(X,Y+.365,W-.155,(.024,.022,.020)))
RA=((np.array([.62,.0,1.93]),.35,1.12),(np.array([.74,-.56,.0]),-.55,1.12))
def _r(i,x,y,z,P): p,w,k=RA[i]; X,Y=rot(x-p[0],y-p[1],w); W=(z-p[2])/k; q,t=tube(x,y,z,bez(P,80),lambda t:.050*(1-t)**.8+.018); return np.minimum(np.minimum(ratte(X/k,Y/k,W),rohr(X/k,Y/k,W))*k,q)
def ratten(x,y,z): return _r(0,x,y,z,[(.56,.30,2.08),(.76,.66,2.02),(1.16,.42,1.60),(1.12,.04,1.20)])
def bodenratte(x,y,z): return _r(1,x,y,z,[(.94,-.26,.10),(1.10,.0,.06),(.96,.24,.07),(.72,.36,.07)])
SW=[[(.42*np.sin(w),.02-.41*np.cos(w),1.16),(.60*np.sin(w),.02-.60*np.cos(w),1.0),(.56*np.sin(w-.5*g),.02-.60*np.cos(w-.5*g),.74),(.76*np.sin(w+.55*g),.02-.76*np.cos(w+.55*g),.40)] for w,g in((-1.25,1),(-.62,-1),(.50,1),(1.05,-1),(1.75,1))]
def schwaenze(x,y,z):
    d=leer(x)+8
    for i,P in enumerate(SW): q,t=tube(x,y,z,bez(P,64),lambda t:.050*(1-t)**.8+.018); d=np.minimum(d,q-.006*np.abs(s(t*60)))
    return d
def mantel_(x,y,z): # langer, schmaler Mantel in zwei Lagen
    d,th,e=bahn(x,y,z,.03,1.20,.08,.38,.72,.36,.70,81,13,.11,lambda th:zacken(th,82,13,.10,.32,.12)+.10*c(th),.034,1.1); d=np.maximum(d,-np.maximum(np.abs(x-.03)-(.05+.24*(1.2-z)),y)*.7); d=brandloch(d,x,z+(y>0)*9,[(-.42,.42,.06),(.46,.30,.05)]); return np.minimum(d,beine(x,y,z))+web(x,y,z)
def rumpf_(x,y,z): # Brustplatte, aus der Rippen geschlagen sind
    e=ell(x,y-.02,z-1.44,(.42,.34,.48)); d=np.maximum(e,1.0-z); a=np.abs(x); u=((z-.35*a)/.125)%1-.5; d=su(d,np.maximum(np.maximum(np.abs(u)*.125-.038,np.abs(e-.012)-.030),np.maximum(y-.12,a-.34)),.008); d=su(d,np.maximum(np.maximum(a-.040,e-.050),y),.01); return d+hammer(x,y,z,.005)+narben(x,y,z,20,14,[(-.4,.4),(-.4,-.2),(1.1,1.8)],.18,.008,.013)
def umhang_(x,y,z): return np.minimum(bahn(x,y,z,.02,1.90,1.40,.22,.62,.22,.50,83,11,.085,lambda th:zacken(th,84,11,1.26,1.46,.08),.034)[0],bahn(x,y,z,-.02,1.98,1.60,.20,.46,.22,.40,85,9,.07,lambda th:zacken(th,86,9,1.52,1.66,.04)-.0,.032)[0])+web(x,y,z)
def gurt(x,y,z): zz=z-1.17; r=np.hypot(x/.42,(y-.02)/.40); e=(r-1)*.4; d=box(e,0*x,zz,(.040,.1,.075),.012); X,Y=x,y+.40; b=np.maximum(np.maximum(np.abs(X)-.125,np.abs(zz)-.115),-np.maximum(np.abs(X)-.070,np.abs(zz)-.060)); return np.minimum(d,np.maximum(b,np.abs(Y)-.045))+hammer(x,y,z,.004)
def aermel_(x,y,z):
    d=np.minimum(*[armstoff(x,y,z,S,E,H+np.array([0,.13,-.03]),(.17,.125,.115),.034,.72) for S,E,H in zip(SC,EB,HA)])
    return d+narbung(x,y,z,.6)
def stulpen(x,y,z): return np.minimum(*[stulpe(x,y,z,E,H+np.array([0,.12,-.03]),.50,1.0,.12,.17,.026) for E,H in zip(EB,HA)])+hammer(x,y,z,.005)
def schultern_(x,y,z): # spitze, verbeulte Eisenschultern
    a=np.abs(x); X=a+.13; d=np.minimum(schulterf(X,y,z-.04,.74,3,68),9.)
    for p,q in(((.60,-.16,1.90),(.74,-.40,2.12)),((.68,.06,1.92),(1.00,.10,2.22))): d=su(d,np.where(x<0,cap(a,y,z,p,q,.070,.008),1.),.02)
    return d+hammer(x,y,z,.006)
def taschen(x,y,z): return beintaschen(x,y,z,.03,1.14,.46,.44,.33,1.25,.50)+hammer(x,y,z,.006)+narben(x,y,z,30,16,[(-.8,.8),(-.6,.3),(.6,1.1)],.16,.009,.014)
def eisenfuss(x,y,z): # Schnabelschuhe aus Eisen
    a=np.abs(x)-.31; a2,y2=rot(a,y,-.24); return np.minimum(stiefeleisen(x,y,z),su(cap(a2,y2,z,(0,-.50,.11),(0,-.92,.05),.100,.008),1.+0*x,.01))
def faeuste(x,y,z): return np.minimum(hand(x,y,z,HA[0],FA,(0,.75,-.66),1,.92) if 0 else hand(x,y,z,HA[0],-FA,(0,.8,-.6),1,.92),hand(x,y,z,HA[1],-FA,(0,.8,-.6),1,.92))+.004*noise(x,y,z,40,41)
def beine(x,y,z): a=np.abs(x)-.26; return np.minimum(cap(a,y,z,(.04,.0,.10),(0,-.02,.56),.095,.115),cap(a,y,z,(0,-.02,.56),(0,.02,1.1),.115,.15))-.014*np.abs(s(z*26))
def faeuste_z(x,y,z): return np.minimum(faeuste(x,y,z),ringe(x,y,z)) # ein Teil spart Dreiecke
def rumpf_z(x,y,z): return np.minimum(rumpf_(x,y,z),schultern_(x,y,z)) # ein Teil spart Dreiecke
T={'kopf':(kopf_,[(-0.36,0.36),(-1.05,0.16),(1.62,2.59)],.0082,'silber'),'haar':(haar,[(-0.42,0.42),(-0.58,0.4),(1.58,2.45)],.0095,'fell'),'hut':(hut_,[(-.78,.78),(-1.06,.46),(2.20,3.46)],.0095,'stoff'),'augen':(augen_,[(-.26,.26),(-.70,-.30),(2.02,2.34)],.008,'glut'),'band':(band,[(-.52,.50),(-.72,.36),(2.30,2.76)],.0085,'silber'),'feder':(feder,[(.10,1.62),(-.34,.40),(1.98,3.40)],.009,'violett'),
'floete':(floete_,[(-1.78,0.42),(-1.07,-0.36),(1.24,2.1)],.0085,'knochen'),'ratten':(ratten,[(.32,1.26),(-.60,.72),(1.12,2.46)],.0100,'fell'),'bodenratte':(bodenratte,[(.40,1.18),(-1.06,.46),(-.02,.62)],.0100,'fell'),'schwaenze':(schwaenze,[(-1.06,1.06),(-1.06,.60),(.28,1.28)],.0105,'leder'),
'mantel':(mantel_,[(-.94,.94),(-.92,.98),(.0,1.22)],.0105,'stoff'),'rumpf':(rumpf_z,[(-1.1,1.1),(-0.5,0.5),(0.96,2.28)],.0105,'silber'),'umhang':(umhang_,[(-.80,.80),(-.70,.72),(1.12,2.02)],.0100,'violett'),
'aermel':(aermel_,[(-1.16,.92),(-.76,.34),(1.06,2.02)],.0100,'leder'),'stulpen':(stulpen,[(-1.20,.96),(-.86,.12),(1.02,2.0)],.0095,'silber'),'faeuste':(faeuste_z,[(-1.46,0.16),(-0.88,-0.34),(1.37,2.06)],.0082,'dunkel'),'schuhe':(stiefel2,[(-.72,.72),(-.76,.34),(-.01,.74)],.0095,'leder'),'eisenfuss':(eisenfuss,[(-.76,.76),(-1.06,.34),(.0,.74)],.0095,'silber'),'taschen':(eint(taschen,gurt),[(-1.0,1.0),(-0.86,0.9),(0.5,1.3)],.0095,'silber'),'sockel':T['sockel']}
# --- BLENDER ---
KNOCHEN=dict(griff=((0,-.05,1.70),'rumpf'),ratte=((.74,-.56,0),None))
AN=dict(bodenratte='ratte',augen='kopf',eisenfuss='bein',taschen='huefte',kopf='kopf',haar='kopf',hut='kopf',band='kopf',feder='kopf',floete='griff',ratten='rumpf',schwaenze='huefte',mantel='huefte',rumpf='rumpf',umhang='rumpf',aermel='griff',stulpen='griff',faeuste='griff',schuhe='bein')
GEW=dict(bodenratte=.7,augen=.15,eisenfuss=.5,taschen=.9,kopf=1.1,haar=.6,hut=1.8,band=.4,feder=1.2,floete=1.4,ratten=.8,schwaenze=.6,mantel=1.7,rumpf=1.4,umhang=1.3,aermel=.9,stulpen=.5,faeuste=1.3,schuhe=.6)
KLEIN=('eisenfuss',)
def HIEB(t): # spielt: wiegt sich mit der Flöte hin und her
    a=S(tau*t); b=S(2*tau*t); h=e(0,.2,t)-e(.8,1,t); return {'huefte':((0,3*a*h,6*a*h),(0,0,.03*abs(b)*h)),'rumpf':((-7*h+3*b*h,0,9*a*h),o3),'kopf':((-3*h,0,2*a*h),o3),'griff':((-3*h+2*b*h,0,2*a*h),o3),'beinR':((5*b*h,0,0),o3),'beinL':((-5*b*h,0,0),o3)}
def _lauf(t): # kurze, schwere Schritte; der Fuß wird so weit gehoben, dass die Spitze nicht in den Boden taucht
    a=S(tau*t); q=S(2*tau*t); k=math.cos(tau*t); h=.21*abs(a); return {'huefte':((4,3*a,5*a),(0,0,.03*abs(a))),'rumpf':((3,-2.5*a,-8*a),o3),'kopf':((-5,0,5*a),o3),'beinR':((14*a,0,0),(0,0,h+.06*max(0,k))),'beinL':((-14*a,0,0),(0,0,h+.06*max(0,-k))),'griff':((3*q,0,-2*a),(0,0,.03*abs(a))),'ratte':((0,0,6*a),(.34,-.10,.09*abs(q)))}
CLIPS=dict(Laufen=(30,_lauf))
