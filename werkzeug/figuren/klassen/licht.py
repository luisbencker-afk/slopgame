# Laternenträger: schwere Laterne an langem Hakenstab, Haube mit Eisenvisier, Kerzen auf den Schultern
exec(open(os.path.join(os.path.dirname(_k),"toten.py")).read().split("T={'maske'")[0]) # gemeinsame Helfer: bahn, zacken, zotteln, hand, gesicht, web, narbung ...
KO=np.array([0,-.26,2.06]); STX,STY=-.90,-.52; LA=np.array([-1.30,-.62,2.02]); LK=np.array([.92,-.62,.62]) # Stab, große und kleine Laterne (Mitte)
HR_=np.array([STX,STY,1.36]); HL_=np.array([.92,-.58,1.24]); EB=(np.array([-1.04,.04,1.14]),np.array([.98,.0,1.12]))
def sechs(X,Y): return np.maximum(np.abs(X),np.maximum(np.abs(.5*X+.866*Y),np.abs(.5*X-.866*Y)))
def laterne(X,Y,W): # Eisengehäuse, Mitte des Glases bei 0, Höhe etwa 1
    X,Y=rot(X,Y,.26); r=sechs(X,Y); d=box(r-.10,0*X,W+.335,(.215,.1,.050),.015); d=np.minimum(d,box(r-.05,0*X,W+.405,(.215,.1,.035),.012)); d=np.minimum(d,box(r-.10,0*X,W-.315,(.215,.1,.040),.012))
    an=np.arctan2(Y,X); u=(((an-np.pi/6)/(np.pi/3)+.5)%1-.5)*np.pi/3; R=np.hypot(X,Y); d=np.minimum(d,np.maximum(box(R*c(u)-.275,R*s(u),0*X,(.040,.036,.1),.008),np.abs(W)-.33)) # Eckpfosten
    d=np.minimum(d,np.maximum(np.abs(r-.232)-.026,np.abs(W+.02)-.030)); dach=np.maximum((r+.62*(W-.35)-.33+.05*cl(W-.35,0,.12)/.12)*.8,np.maximum(.34-W,W-.72)); d=su(d,dach,.006); d=np.minimum(d,np.maximum(np.hypot(R*s(u),r-(.33-.62*(W-.35)))-.034,np.maximum(.35-W,W-.70))); d=np.minimum(d,box(r,0*X,W-.70,(.095,.1,.045),.012))
    for i in range(6): w=i*np.pi/3+np.pi/6; d=np.minimum(d,cap(X,Y,W,(.34*c(w),.34*s(w),.32),(.44*c(w),.44*s(w),.44),.034,.006))
    q=np.hypot(X,W-.83); return np.minimum(d,np.hypot(q-.085,Y)-.032)
def glas(X,Y,W): # leuchtendes Glas mit Flammenzungen
    X,Y=rot(X,Y,.26); r=sechs(X,Y); an=np.arctan2(Y,X); u=((an/(np.pi/3)+.5)%1-.5)*np.pi/3*.22; fl=np.maximum(np.abs(u)-.070*cl((.22-W)/.40,0,1)**.8*cl((W+.32)/.10,0,1),-W-.30); return np.maximum(r-.200-.024*step(.012,-.012,fl),np.abs(W)-.31)
def laternen(x,y,z): d=laterne(x-LA[0],y-LA[1],z-LA[2]); k=.62; return np.minimum(d,laterne((x-LK[0])/k,(y-LK[1])/k,(z-LK[2])/k)*k)+hammer(x,y,z,.005)
KER=[(.70,-.24,2.00,.080,.24),(.60,.02,2.06,.090,.36),(.86,.04,1.94,.075,.20),(.68,.26,2.00,.080,.27)]
def glut_(x,y,z): d=glas(x-LA[0],y-LA[1],z-LA[2]); k=.62; return np.minimum(d,glas((x-LK[0])/k,(y-LK[1])/k,(z-LK[2])/k)*k)
def flammen(x,y,z):
    d=leer(x)+8
    for i,(u,v,w,r,h) in enumerate(KER):
        for sg in(-1,1): h_=h*(1. if sg>0 else .8); d=np.minimum(d,tube(x-sg*u,y-v,z,[(.03*np.sin(j*.45+i),0,w+h_+.03+j*.022) for j in range(10)],lambda t:.064*np.sin(np.pi*min(1,t*.8+.2))**.8*(1-t*.75)+.004)[0])
    return d
def augen_(x,y,z): return box(np.abs(x)-.115,y-KO[1]+.255-.35*(np.abs(x)-.1),z-KO[2]-.030-.22*(np.abs(x)-.1),(.092,.045,.040),.01)
def kerzen(x,y,z):
    d=leer(x)+8
    for i,(u,v,w,r,h) in enumerate(KER):
        for sg in(-1,1):
            h_=h*(1. if sg>0 else .8); X,Y=x-sg*u,y-v; a=np.arctan2(X,Y); R=np.hypot(X,Y); dr=np.maximum(R-r-.022,w+h_*(.42+.36*s(a*3+i*2+sg))-z); q=su(np.maximum(R-r,w-.12-z),dr,.02); q=np.maximum(q,z-w-h_+.030*cl((r-R)/.04,0,1)-.012*s(a*3+i)); d=np.minimum(d,np.minimum(q,cap(X,Y,z,(0,0,w+h_-.04),(0,0,w+h_+.04),.012)))
    return d+.004*noise(x,y,z,30,51)
def visier(x,y,z): # kantiges Eisenvisier mit Sehschlitz, Grat und Atemlöchern
    X,Y,W=x,y-KO[1],z-KO[2]; a=np.abs(X); e_=np.maximum(a*.62-Y*.79-.262-.06*W,a-.245+.22*cl(-W-.05,0,.4)); e_=np.maximum(e_,(-Y)*.80+W*.60-.355); e_=np.maximum(e_,-Y*.93-W*.36-.330); d=np.maximum(np.maximum(e_,-e_-.055),np.maximum(-W-.40+.42*a,np.maximum(W-.36,Y+.02)))
    d=su(d,np.maximum(np.maximum(e_-.028,-e_-.03),np.maximum(a-.030,np.maximum(-W-.38,W-.33))),.008); d=su(d,np.maximum(np.maximum(e_-.028,-e_-.03),np.maximum(np.abs(W-.095-.22*(a-.1))-.026,np.maximum(a-.24,Y))),.006); sl=np.maximum(np.maximum(np.abs(W-.030-.22*(a-.1))-.040,np.abs(a-.115)-.086),Y); d=ss(d,sl,.008)
    for i in range(3): d=ss(d,np.maximum(np.maximum(np.abs(a-.060-.050*i)-.013,np.abs(W+.17-.025*i)-.085+.016*i),Y),.006)
    d=su(d,np.maximum(np.maximum(np.abs(W-.285-.10*a)-.034,np.abs(e_-.014)-.034),Y+.02),.006)
    for u in(.07,.17): d=np.minimum(d,np.maximum(np.hypot(a-u,W-.285-.10*a)-.024,np.maximum(np.abs(e_-.04)-.024,Y))) # genietetes Stirnband
    return d+hammer(x,y,z,.005)+narben(x,y,z,16,52,[(-.25,.25),(-.65,-.4),(1.75,2.35)],.16,.008,.013)
def haube_(x,y,z): # tiefe Kapuze mit Zipfel, dicker Saum
    X,Y,W=x,y-KO[1]-.10,z-KO[2]-.04; a=np.abs(X); w=np.arctan2(X,W+1e-6); fa=.035*(1-np.abs(s(Y*8+1.2*s(w*2)+.8*a*4)))**1.5; o=ell(X,Y,W,(.36,.42,.45)); o=su(o,cap(X,Y,W,(0,.08,.34),(-.05,.44,.50),.16,.03),.14)-fa; o=su(o,ell(X,Y-.02,W+.42,(.44,.42,.26)),.10); inn=ell(X,Y+.10,W+.02,(.275,.42,.40)); kante=Y+.36-.10*W-.35*a; d=np.maximum(ss(o,inn,.02),-(kante)); 
    d=np.maximum(d,-np.maximum(a-.24+.25*cl(-W-.1,0,.5),np.maximum(Y+.05,W-.37+.9*a))); sa=np.maximum(np.maximum(o-.030,-(kante)),kante-.085); sa=np.maximum(sa,-np.maximum(np.maximum(a-.25,Y+.05),W-.37+.9*a)); return su(d,sa,.012)*.85+narbung(x,y,z,.7)
def umhang_(x,y,z): return np.minimum(bahn(x,y,z,.03,1.86,1.10,.36,.82,.34,.62,91,13,.095,lambda th:zacken(th,92,13,1.0,1.22,.08)-.08*np.abs(c(th)),.034)[0],bahn(x,y,z,-.02,1.86,1.48,.32,.58,.32,.52,93,11,.08,lambda th:zacken(th,94,11,1.38,1.52,.05),.032)[0])+web(x,y,z)
def robe(x,y,z): d,th,e=bahn(x,y,z,.04,1.24,.03,.42,.80,.40,.76,95,15,.12,lambda th:zacken(th,96,15,.03,.20,.16),.036,.95); d=brandloch(d,x,z+(y>0)*9,[(-.50,.34,.07),(-.34,.62,.045),(.44,.26,.06),(.60,.50,.045)]); return np.maximum(d,-z)+web(x,y,z)+narben(x,y,z,20,54,[(-.8,.8),(-.8,-.4),(.1,1.)],.24,.010,.018)
def leib_(x,y,z): d=su(ell(x,y-.02,z-1.46,(.46,.38,.50)),cap(x,y,z,(0,.0,1.8),(0,-.12,2.05),.20,.17),.08); return np.maximum(d,1.0-z)+web(x,y,z)
def latz_(x,y,z): # Lederlatz mit Rand
    d,th,e=bahn(x,y,z,.02,1.22,.20,.47,.80,.46,.80,97,7,.03,lambda th:.24+.42*np.abs(th),.034,.95); b=.20+.09*(1.2-z); d=np.maximum(d,np.maximum(np.abs(x)-b,y)*.8); return d-.018*step(.012,-.012,np.abs(np.abs(x)-b+.035)-.022)+narbung(x,y,z,.7)
def zeichen(x,y,z): # Schädel mit Dornenstrahlen auf dem Latz
    Y=y+.70-.42*(z-.74); W=z-.74; r=np.hypot(x,W); u=((np.arctan2(x,W)/(np.pi/4))%1-.5)*np.pi/4*r; d=np.maximum(np.maximum(np.abs(u)-.050*cl((.24-r)/.14,0,1),r-.25),np.abs(Y)-.035)*.85; d=np.minimum(d,np.maximum(r-.13,np.abs(Y)-.045)); return np.minimum(d,totenkopf(x/.50,(Y+.05)/.50,(W-.02)/.50)*.50)+hammer(x,y,z,.004)
def taschen(x,y,z): return beintaschen(x,y,z,.04,1.20,.53,.51,.34,1.02,.46,3,.25)+hammer(x,y,z,.006)+narben(x,y,z,30,55,[(-.9,.9),(-.8,.3),(.5,1.1)],.16,.009,.014)
def gurt(x,y,z): zz=z-1.18; r=np.hypot(x/.47,(y-.02)/.45); e_=(r-1)*.45; return np.minimum(box(e_,0*x,zz,(.045,.1,.080),.014),box(e_-.03,0*x,np.abs(zz)-.062,(.024,.1,.020),.006))+narbung(x,y,z,.7)
def platten_(x,y,z): # Schulterplatten als Kerzenhalter
    a,zz=rot(np.abs(x)-.60,z-1.70,.30); d=leer(x)+8
    for i in range(2):
        X,W=a-.02-.10*i,zz-.04+.19*i; e_=kantig(X,y,W,(.37,.42,.30))-.05*cl(.10-W,0,.25)/.25; k=W+.03+.02*i-.10*cl(np.abs(y)-.12,0,.3); cut=-(a+.20); q=np.maximum(np.maximum(np.maximum(e_-.026,-e_-.05),-k),np.maximum(cut,-W-.3)); q=su(q,np.maximum(np.maximum(np.maximum(np.abs(e_-.018)-.034,np.abs(k-.034)-.028),cut),-k),.006); d=np.minimum(d,np.minimum(q,np.maximum(np.maximum(e_,cut),-W)) if i==0 else q)
    for p,q in(((.98,-.20,1.62),(1.20,-.34,1.72)),((1.02,.06,1.62),(1.28,.08,1.74))): d=su(d,cap(np.abs(x),y,z,p,q,.065,.008),.02)
    return d+hammer(x,y,z,.005)+narben(np.abs(x),y,z,24,53,[(.5,1.2),(-.45,.1),(1.3,2.1)],.2,.009,.015)
def aermel_(x,y,z): return np.minimum(armstoff(x,y,z,(-.62,.02,1.62),EB[0],HR_+np.array([0,.14,0]),(.18,.17,.19),.04,.72),armstoff(x,y,z,(.62,.02,1.62),EB[1],HL_+np.array([0,.14,0]),(.18,.17,.19),.04,.72))+web(x,y,z)
def stulpen(x,y,z): return np.minimum(*[stulpe(x,y,z,E,H+np.array([0,.13,0]),.45,1.0,.13,.175,.028) for E,H in zip(EB,(HR_,HL_))])+hammer(x,y,z,.005)
def faeuste(x,y,z): return np.minimum(hand(x,y,z,HR_,(0,0,1),(0,1,0),-1),hand(x,y,z,HL_,(1,0,0),(0,.6,.8),1))+narbung(x,y,z,.6)
def stab(x,y,z): # knorriger Stab, unten Eisenspitze
    X,Y=x-STX,y-STY; X=X+.014*s(z*5); a=np.arctan2(X,Y); return np.maximum(np.hypot(X,Y)*(1+.06*s(a*5+z*2))-.058-.008*s(z*8)-.006*s(a*7+3*s(z*5)),np.maximum(.16-z,z-2.62))*.9
def haken(x,y,z): # geschmiedeter Haken mit Dornen, Tülle, Spitze
    X,Y=x-STX,y-STY; P=bez([(0,0,2.55),(.10,0,3.10),(-.12,-.02,3.52),(-.62,-.06,3.42),(-.52,-.10,2.96)],44)-[0,0,.0]; q,t=tube(X,Y,z,P,lambda t:.066-.026*t); d=q
    for i,v in((12,(.20,0,.14)),(20,(.10,0,.24)),(28,(-.14,0,.20))): d=su(d,cap(X,Y,z,P[i],P[i]+np.array(v),.050,.006),.02)
    P2=P[-1]; d=su(d,cap(X,Y,z,P2,P2+np.array([.16,.02,.03]),.040,.010),.02); r=np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.7071); d=np.minimum(d,np.maximum(r-.088,np.abs(z-2.52)-.13))
    for h in(2.41,2.62,1.02): d=np.minimum(d,np.maximum(r-.108,np.abs(z-h)-.034))
    d=np.minimum(d,np.maximum(r-.085*cl((z+.06)/.28,0,1),np.maximum(-z,z-.26))); K=np.array([LK[0],LK[1],LK[2]+.62*.83]); d=np.minimum(d,cap(x,y,z,K+[0,0,.06],HL_-[0,0,.03],.032)); return np.minimum(d,cap(x,y,z,HL_-[.17,0,0],HL_+[.17,0,0],.045))+hammer(x,y,z,.005)
T={'visier':(visier,[(-.40,.40),(-.78,.0),(1.58,2.50)],.0082,'silber'),'haube':(haube_,[(-0.56,0.56),(-0.66,0.52),(1.41,2.8)],.0100,'leder'),'umhang':(umhang_,[(-1.0,1.0),(-.82,.84),(.86,1.88)],.0105,'blau'),'robe':(robe,[(-1.02,1.02),(-.96,1.02),(-.01,1.26)],.0110,'stoff'),'leib':(leib_,[(-.56,.56),(-.50,.50),(.96,2.26)],.013,'stoff'),
'latz':(eint(latz_,gurt),[(-0.6,0.6),(-0.96,0.62),(0.18,1.32)],.0092,'leder'),'zeichen':(zeichen,[(-.28,.28),(-1.02,-.54),(.46,1.02)],.008,'bronze'),'taschen':(taschen,[(-1.02,1.02),(-.92,.96),(.48,1.22)],.0095,'silber'),'platten':(platten_,[(-1.32,1.32),(-.60,.60),(1.24,2.20)],.0095,'silber'),'kerzen':(kerzen,[(-1.0,1.0),(-.38,.40),(1.76,2.50)],.0088,'knochen'),
'aermel':(aermel_,[(-1.28,1.26),(-.72,.34),(.88,1.90)],.0105,'stoff'),'stulpen':(stulpen,[(-1.28,1.24),(-.62,.18),(.90,1.60)],.0095,'silber'),'faeuste':(faeuste,[(-1.12,1.19),(-0.8,-0.28),(1.06,1.6)],.0085,'leder'),'stab':(stab,[(-1.02,-.78),(-.64,-.40),(.14,2.66)],.0088,'holz'),'haken':(haken,[(-1.66,1.19),(-0.72,-0.36),(-0.01,3.61)],.0105,'dunkel'),
'laternen':(laternen,[(-1.80,1.18),(-1.12,-.14),(.32,2.98)],.0100,'silber'),'glut':(glut_,[(-1.60,1.18),(-.90,-.36),(.40,2.36)],.0100,'glut'),'flammen':(flammen,[(-1.0,1.0),(-.36,.38),(2.0,2.66)],.0090,'glut'),'augen':(augen_,[(-.26,.26),(-.62,-.40),(1.98,2.20)],.0085,'glut'),'sockel':T['sockel']}
# --- BLENDER ---
KNOCHEN=dict(lampe=((-1.38,-.62,2.90),'armR'))
AN=dict(flammen='rumpf',augen='kopf',taschen='huefte',visier='kopf',haube='kopf',umhang='rumpf',robe='huefte',leib='rumpf',latz='huefte',zeichen='huefte',platten='rumpf',kerzen='rumpf',aermel='arm',stulpen='arm',faeuste='arm',stab='armR',haken='arm',laternen='arm',glut='arm')
GEW=dict(flammen=.5,augen=.12,taschen=.9,visier=1.1,haube=1.1,umhang=1.3,robe=1.4,leib=.2,latz=.5,zeichen=.4,platten=.9,kerzen=.9,aermel=.6,stulpen=.5,faeuste=.9,stab=.3,haken=.9,laternen=2.2,glut=.8)
KLEIN=()
def HIEB(t): # Stab anheben, Laterne nach vorn schwenken und leuchten lassen
    a=e(0,.35,t)-e(.65,1,t); return {'rumpf':((-5*a,0,-10*a),o3),'kopf':((-4*a,0,-6*a),o3),'armR':((-16*a,0,-8*a),(0,-.04*a,.16*a)),'armL':((-20*a,0,6*a),o3)}
def _lauf(t): # kurze, schwere Schritte; der Fuß wird so weit gehoben, dass die Spitze nicht in den Boden taucht
    a=S(tau*t); q=S(2*tau*t); k=math.cos(tau*t); h=.08*abs(a); return {'huefte':((4,3*a,5*a),(0,0,.03*abs(a))),'rumpf':((3,-2.5*a,-8*a),o3),'kopf':((-5,0,5*a),o3),'beinR':((14*a,0,0),(0,0,h+.06*max(0,k))),'beinL':((-14*a,0,0),(0,0,h+.06*max(0,-k))),'armR':((-7*a,0,0),(0,0,.05+.05*abs(a))),'armL':((7*a,0,0),(0,0,.02))}
CLIPS=dict(Laufen=(30,_lauf))
