# Epische und legendäre Ausrüstung: jedes Stück eine eigene Waffe, formatfüllend. FIGUR=prunk DING=a_beil~3 python3 form.py 1, dann prunk-bild.py
D=os.environ.get('DING','a_beil~3')
def wickel(lo,hi,r=.07): # Lederriemen, schräg gewickelt
    def f(x,y,z): t=((z*9+np.arctan2(y,x)/6.283)%1); return np.maximum(rund(x,y)-r-.020*(1-np.abs(t*2-1)**3),np.maximum(lo-z,z-hi))*.7
    return f
def kopf(w,k=1.2,yy=-.05): return lambda x,y,z: schaedel(x/k,(y-yy)/k,(z-w)/k)*k
def kerb(f,n,B,seed=5): return lambda x,y,z: f(x,y,z)+narben(x,y,z,n,seed,B,.22,.008,.014)+hammer(x,y,z,.003)
def rund(X,Y): return np.hypot(X,Y)
def flaeche(x,z): return x[:,:1,:],z[:,:1,:] # 2D-Felder nur einmal je Schicht rechnen
def vieleck(P): # vorzeichenrichtiger Abstand zu einem Umriss, innen negativ
    P=np.array(P,np.float32)
    def f(x,z):
        d=np.full(x.shape,1e9,np.float32); sg=np.ones(x.shape,np.float32); n=len(P)
        for i in range(n):
            a,b=P[i],P[i-1]; ex,ez=b-a; wx,wz=x-a[0],z-a[1]; h=cl((wx*ex+wz*ez)/(ex*ex+ez*ez+1e-12),0,1); d=np.minimum(d,(wx-ex*h)**2+(wz-ez*h)**2)
            p,q,r=z>=a[1],z<b[1],ex*wz>ez*wx; sg=np.where((p&q&r)|(~p&~q&~r),-sg,sg)
        return sg*np.sqrt(d)
    return f
def zug(*S,n=14): # Bezierstücke aneinander
    o=[]
    for q in S: o+=[tuple(p) for p in bez(q,n if len(q)>2 else 2)[:-1]]
    return o
def scharte(P,R,n,t,von,bis): # Kerben in einen Teil des Umrisses schlagen
    P=np.array(P,float); a,b=int(len(P)*von),int(len(P)*bis); m=P.mean(0)
    for i in R.choice(np.arange(a,b),n,replace=False): v=m-P[i]; P[i]+=v/np.linalg.norm(v)*t*R.uniform(.5,1.2)
    return P
def risse(P,weite): # Bruchlinien: Grenze zwischen Zellen
    def f(x,z):
        wx=x+.035*s(z*11+x*5); wz=z+.035*s(x*13-z*4); a=np.full(x.shape,9.,np.float32); b=a.copy()
        for p in P: d=np.hypot(wx-p[0],wz-p[1]); b=np.where(d<a,a,np.minimum(b,d)); a=np.minimum(a,d)
        return (b-a)*.5-weite(x,z)
    return f
def ruecken(d2,dick,rand,kante=.012): # Dicke je nach Abstand vom Umriss
    return lambda x,y,z: (lambda k: np.maximum(k,np.abs(y)-np.interp(-k,[0,rand,rand*1.4],[kante,dick,dick]).astype(np.float32))*.75)(d2(*flaeche(x,z)))
def hornrohr(P,r,rippen=17,tief=.13): # Horn mit Wülsten
    def f(x,y,z): d,t=tube(x,y,z,bez(P,46),lambda t:r*(1-t)**.72+.006); k=(t*rippen)%1; return (d+r*(1-t)**.6*(tief*(1-k)**2*(t<.86)+.05*noise(x,y,z,34,3)+.05*np.abs(s(np.arctan2(z-P[0][2],x)*9+t*20))))*.7
    return f
def wirbel(lo,hi,n,r=.13): # Wirbelsäule als Schaft
    def f(x,y,z):
        h=(hi-lo)/n; i=np.round((z-lo)/h); i=cl(i,0,n); w=z-lo-i*h; d=ell(x,y,w,(r,r,h*.40)); d=su(d,cap(x,y,z,(0,0,lo),(0,0,hi),r*.52),.03); q=np.abs(x); return su(d,cap(q,y,w,(r*.6,0,0),(r*1.75,0,-h*.35),r*.26,r*.07),.025)
    return f
def spiegel(f): return lambda x,y,z: f(np.abs(x),y,z)
if D=='a_beil~3':
    A=2.0; R=np.random.RandomState(4)
    RE=[(u,A+w) for u,w in scharte(zug([(.05,.30),(.42,.26),(.60,.52)],[(.60,.52),(.46,.62)],[(.46,.62),(.66,.74),(.68,1.02)],[(.68,1.02),(.52,1.06)],[(.52,1.06),(.70,1.25),(.62,1.62)],[(.62,1.62),(1.30,1.22),(1.72,.62),(1.66,.02)],[(1.66,.02),(1.66,-.62),(1.18,-1.32),(.40,-1.72)],[(.40,-1.72),(.66,-1.28),(.64,-1.02)],[(.64,-1.02),(.44,-1.06)],[(.44,-1.06),(.62,-.78),(.60,-.52)],[(.60,-.52),(.42,-.52)],[(.42,-.52),(.46,-.30),(.05,-.30)]),R,8,.055,.36,.66)]
    LI=[(u,A+w) for u,w in zug([(-.05,.34),(-.40,.42),(-.72,1.18)],[(-.72,1.18),(-.70,.62),(-.52,.24)],[(-.52,.24),(-.92,.30),(-1.42,.62)],[(-1.42,.62),(-1.06,.06),(-.56,-.10)],[(-.56,-.10),(-.92,-.30),(-1.22,-.78)],[(-1.22,-.78),(-.62,-.52),(-.05,-.36)])]
    re,li=vieleck(RE),vieleck(LI); um=lambda x,z: np.minimum(re(x,z),li(x,z))
    PU=np.c_[R.uniform(-1.4,1.7,90),R.uniform(A-1.7,A+1.7,90)]; ri=risse(PU,lambda x,z:.026*cl(1.5-np.hypot(x,z-A)*.85,.10,1)+.007*s(x*17+z*9))
    kern=ruecken(um,.055,.10); schn=ruecken(um,.085,.17)
    def schneide(x,y,z): k=um(*flaeche(x,z)); return np.maximum(schn(x,y,z),-(k+.235))
    def blatt(x,y,z): X,W=flaeche(x,z); k=um(X,W); q=ri(X,W); d=np.maximum(k+.215,np.abs(y)-.115-.018*s(X*9+W*7)*s(W*12)+.030*step(.05,.0,q)); return np.maximum(d,-np.maximum(q,-9))*.7
    T={'schneide':(kerb(schneide,60,[(-1.3,1.7),(-.09,.09),(A-1.6,A+1.5)],7),[(-1.5,1.76),(-.12,.12),(.24,3.66)],.0105,'klinge'),'blatt':(blatt,[(-1.3,1.6),(-.16,.16),(.5,3.4)],.0095,'obsidian'),'kern':(lambda x,y,z:np.maximum(kern(x,y,z),um(*flaeche(x,z))+.20),[(-1.3,1.6),(-.08,.08),(.5,3.4)],.014,'kern'),
     'kopf':(lambda x,y,z:np.minimum(kopf(A+.02,4.3,-.20)(x,y,z)+.016*np.maximum(0,noise(x,y,z,9,6)*3-.55)+.004*noise(x,y,z,40,2)+narben(x,y,z,26,4,[(-.4,.4),(-.7,-.3),(A-.1,A+.5)],.25,.012,.022),np.minimum.reduce([cap(np.abs(x),y,z,(.02,-.70,A+.0),(.30,-.62,A+.16),.075,.060),cap(np.abs(x),y,z,(.30,-.62,A+.16),(.56,-.44,A+.34),.06,.012),cap(x,y,z,(0,-.62,A+.20),(0,-.74,A+.52),.085,.008),cap(x,y,z,(0,-.50,A+.38),(0,-.52,A+.78),.080,.008)])),[(-.80,.80),(-.95,.55),(A-.95,A+.85)],.0095,'altgold'),
     'horn':(spiegel(hornrohr([(.26,-.30,A+.30),(.78,-.62,A+.34),(1.05,-.55,A+.80),(.66,-.42,A+1.28)],.155)),[(-1.1,1.1),(-.85,-.05),(A+.05,A+1.4)],.0100,'gebein'),
     'schaft':(wirbel(-1.4,A-.45,11,.135),[(-.30,.30),(-.18,.18),(-1.5,A-.3)],.010,'gebein'),
     'zwinge':(lambda x,y,z:np.minimum(np.minimum.reduce([np.maximum(np.hypot(x,y)-r_,np.abs(z-w)-h_) for w,r_,h_ in((A-.46,.25,.06),(A-.60,.20,.09),(A-.78,.23,.04))]),np.minimum.reduce([cap(x,y,z,(.2*c(q),.2*s(q),A-.46),(.42*c(q),.42*s(q),A-.60),.05,.006) for q in np.arange(8)*np.pi/4+.39])),[(-.45,.45),(-.45,.45),(A-.9,A-.3)],.009,'altgold')}
    AUGEN=[(.18,-.535,A-.045)]
elif D=='a_saeufer~2':
    B=.62; R=np.random.RandomState(9)
    HA=zug([(.30,0),(.40,.18),(.34,.36)],[(.34,.36),(.52,.44),(.62,.70)],[(.62,.70),(.44,.66),(.38,.84)],[(.38,.84),(.28,1.10),(.40,1.30)],[(.40,1.30),(.54,1.38),(.60,1.60)],[(.60,1.60),(.42,1.56),(.38,1.74)],[(.38,1.74),(.30,2.0),(.42,2.22)],[(.42,2.22),(.40,2.62),(.02,3.10)])
    RE=[(u,B+w) for u,w in HA]+[(-u*.94-.01,B+w+.10*(.2<w<2.4)) for u,w in HA[::-1]]; um=vieleck(RE)
    def adern(x,z): # Blutbahn in der Mitte, Äste zu den Rändern
        w=z-B; d=np.abs(x+.030*s(w*7))-.070*cl(1.15-w*.34,.15,1)-.012*s(w*15)
        for i in range(11):
            b=.16+i*.235; q=1 if i%2 else -1; e=linie(x,w,bez([(0,b),(q*.12,b+.16),(q*.13,b+.26),(q*(.30-.012*i),b+.44)],9)); d=np.minimum(d,e-.024*cl(1.15-np.abs(x)*2.6,.2,1)); d=np.minimum(d,linie(x,w,bez([(q*.11,b+.17),(q*.20,b+.17),(q*.27,b+.24)],7))-.012)
        return d
    kern=ruecken(um,.060,.10); schn=ruecken(um,.10,.15)
    def schneide(x,y,z): return np.maximum(schn(x,y,z),-(um(*flaeche(x,z))+.150))
    def blatt(x,y,z): X,W=flaeche(x,z); k=um(X,W); q=adern(X,W); d=np.maximum(k+.135,np.abs(y)-.135+.10*np.abs(X)-.022*step(.10,.02,q)-.010*s(W*26+np.abs(X)*9)); return np.maximum(d,-q)*.7
    def auge(x,y,z): return ell(x,y+.30,z-.36,(.225,.20,.225))
    def lid(x,y,z):
        d=ell(x,y+.17,z-.36,(.40,.30,.38)); o=np.maximum(np.hypot(x,(z-.36))-.40,0); m=np.maximum(np.hypot(x,z-.36+.30)-.42,np.hypot(x,z-.36-.30)-.42); d=ss(d,np.maximum(m,y+.16),.03); return d-.018*s(np.arctan2(z-.36,x)*14)*step(.18,.34,np.hypot(x,z-.36))
    T={'schneide':(kerb(schneide,50,[(-.6,.6),(-.10,.10),(B,B+3)],3),[(-.68,.68),(-.13,.13),(B-.02,B+3.14)],.0085,'klinge'),'blatt':(blatt,[(-.5,.5),(-.19,.19),(B,B+3)],.0078,'obsidian'),'kern':(lambda x,y,z:np.maximum(kern(x,y,z),um(*flaeche(x,z))+.13),[(-.5,.5),(-.09,.09),(B,B+3)],.012,'kern'),
     'lid':(lid,[(-.46,.46),(-.55,.18),(-.08,.80)],.0078,'altgold'),'auge':(auge,[(-.25,.25),(-.52,-.08),(.12,.60)],.008,'augapfel'),
     'klaue':(spiegel(lambda x,y,z:np.minimum.reduce([hornrohr(P,r,13)(x,y,z) for P,r in(([(.26,-.05,.34),(.80,-.18,.12),(1.12,-.10,.55),(.86,-.05,1.12)],.150),([(.26,-.08,.22),(.72,-.16,-.12),(1.00,-.10,.02),(1.16,-.05,.36)],.105),([(.20,-.05,.10),(.40,-.10,-.30),(.66,-.08,-.38),(.86,-.04,-.20)],.075))])),[(-1.25,1.25),(-.36,.14),(-.48,1.2)],.0095,'gebein'),
     'griff':(lambda x,y,z:np.minimum(wickel(-1.3,.04,.125)(x,y,z),cap(x,y,z,(0,0,-1.3),(0,0,.1),.11)),[(-.2,.2),(-.2,.2),(-1.35,.08)],.009,'leder')}
    AUGEN=[]
np.save('augen.npy',np.array(AUGEN,float).reshape(-1,3))
