# Die Graue Mutter: Leitwölfin, aus dem Wolf abgeleitet. Massiger Leib, Hornkrone, fünf gestaffelte Rückenplatten, Narben, steckengebliebene Waffen
_w=open(os.path.dirname(_k)+'/wolf.py').read(); _w=_w[:_w.index('# --- '+'BLENDER ---')]
for _a,_b in(("r=(.185,.125,.082,.070) if vorn else (.235,.135,.075,.072)","r=(.215,.160,.115,.100) if vorn else (.265,.165,.105,.100)"),("(.130,.150,.095)","(.155,.170,.110)")): assert _a in _w; _w=_w.replace(_a,_b)
exec(_w); WT=T
def lage(f,m,p,q): # vergrößert um m, Punkt p landet auf q; das Gitter bleibt gerade
    return lambda x,y,z:f((x-q[0])/m[0]+p[0],(y-q[1])/m[1]+p[1],(z-q[2])/m[2]+p[2])*min(m)
def grenz(B,m,p,q): return [tuple((v-p[i])*m[i]+q[i] for v in B[i]) for i in range(3)]
LEIB=((1.25,1.08,1.10),(0,.2,0),(0,.2,0)); HALS=((1.25,1.12,1.12),tuple(NA),(0,-.32,1.36)); KOPF=((1.18,1.18,1.18),tuple(K0),(0,-1.24,1.66))
def maehne2(x,y,z): # Mähne taucht hinten unter die Schulterplatte
    d=lage(halsmaehne,*HALS)(x,y,z); a=np.abs(x)*.94; w=z-1.25; q=np.maximum(np.maximum(w,a*.62+w*.785),a*.97+w*.24); return np.maximum(d,np.minimum(np.minimum(q-.64,(y+.46)*.9),z-1.10))
def aus(n,w,L,f=None,B=None): t=WT[n]; return (lage(f or t[0],*L),grenz(B or t[1],*L),t[2]*1.1,w)
def kopf2(x,y,z): # Schädel mit drei Hiebnarben quer über Schnauze und Wange
    X,Y,W=kl(x,y,z); d=kopf(x,y,z); 
    for i in range(3): d=np.maximum(d,-np.maximum(np.maximum(linie(Y,W,[(-.52+.10*i,.10),(-.40+.10*i,-.02),(-.34+.10*i,-.14)])-.017,.010-X),-schaedelform(np.abs(X),Y,W)-.040))
    return d
def krone(x,y,z): # Zähne und zwei geriefte Hörner
    X,Y,W=kl(x,y,z); a=np.abs(X); d,t=tube(a,Y,W,bez([(.15,-.06,.17),(.40,-.16,.34),(.62,.06,.56),(.44,.34,.86)],44),lambda t:.098*(1-t)**.75+.010); d=d+.012*np.abs(s(t*34))*(t<.8); return np.minimum(zaehneO(x,y,z),d*.8)
def halsmaehne(x,y,z): return np.minimum(halsfell(x,y,z),maehne(x,y,z))
# ---- Rückenplatten: kantige Bögen, nach hinten aufgestellt, hinterer Rand mit Bronzeleiste
PL=[(-.30,1.25,.76,1.52),(.01,1.27,.68,1.36),(.27,1.26,.60,1.22),(.48,1.23,.53,1.10),(.72,1.19,.48,1.05)] # Mitte y, Achse z, Halbmesser, Öffnung
def bogen(x,y,z,p):
    yy,zc,R,ph=p; a=np.abs(x)*.94; w=z-zc; u=y-yy; q=np.maximum(np.maximum(w,a*.62+w*.785),np.maximum(a*.97+w*.24,a*.90-w*.43)); g=q-(R+.26*u-.03*np.abs(s(np.arctan2(x,w)*2))) # Kante des Bogens; wächst nach hinten
    phi=np.abs(np.arctan2(x,w)); u=u*np.where(yy<.1,.80,1); zack=.05*np.abs(((phi/.42)%1)-.5)*2; rand=u-(.17+zack+.07*(phi<.12)*(1-phi/.12)); vor=-.20-u+(zack*1.6-.02 if yy<-.2 else 0); unten=(phi-ph)*R-.10*np.abs(u)*2; return g,rand,np.maximum(np.maximum(rand,vor),unten*.9),phi
def platten(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for i,p in enumerate(PL):
        g,_,k,phi=bogen(x,y,z,p); e=np.maximum(np.abs(g)-.030,k); d=np.minimum(d,e); L=.50-.05*i; T_=p[1]+p[2]
        d=np.minimum(d,cap(x,y,z,(0,p[0]+.02,T_-.02),(0,p[0]+.02+.62*L,T_+L*.95),.095-.007*i,.010))
        if i<3:
            for q in(-1,1): d=np.minimum(d,cap(x,y,z,(q*.72*p[2],p[0]+.02,p[1]+.68*p[2]),(q*(.72*p[2]+.62*L),p[0]+.12,p[1]+.68*p[2]+.62*L),.080-.006*i,.010))
    for i in range(3): d=np.maximum(d,-np.maximum(linie(y,z,[(-.40+.10*i,1.50),(-.33+.10*i,1.30),(-.30+.10*i,1.06)])-.024*(1-.6*np.abs((z-1.28)/.24)),x+.3)) # Krallenspuren rechts
    d=np.maximum(d,-np.maximum(linie(y,z,[(-.24,.90),(-.20,1.10),(-.27,1.20),(-.19,1.34)])-.022,.3-x)) # Riss links
    return d+.010*noise(x,y,z,7,5)
def raender(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for p in PL:
        g,r,k,phi=bogen(x,y,z,p); d=np.minimum(d,np.maximum(np.maximum(np.abs(g-.010)-.044,np.minimum(np.abs(r+.028)-.034,np.abs(y-p[0]+.18-.03*np.abs(((phi/.42)%1)-.5)*2)-.030) if p[0]<-.2 else np.abs(r+.028)-.034),k-.010))
    return d
def leib2(x,y,z): return lage(leib,*LEIB)(x,y,z)
def narben2(x,y,z): # Krallenhiebe, kahl und wulstig, über beide Flanken
    b=leib2(x,y,z); d=np.full(x.shape,9.,np.float32)
    for q in(-1,1):
        for i in range(3): o=.15*i+(.06 if q>0 else 0); l=linie(y,z,[(.02+o,1.24),(.12+o,1.06),(.17+o,.86)]); d=np.minimum(d,np.maximum(np.maximum(np.abs(b-.045)-.045,l-.040*(1-.8*np.abs((z-1.05)/.24)**2)),-q*x))
    return np.maximum(d,-9)
def klinge(x,y,z): # Schwert eines Verteidigers, steckt im Rücken
    A,B=V(-.24,.34,1.50),V(-.62,.66,2.46); X,Y,W=achse(x,y,z,A,B-A); L=.72; d=np.maximum(np.maximum(np.abs(X)*.55+np.abs(Y)-.050,np.abs(X)-.085),np.maximum(W-L,-W)); d=np.minimum(d,np.maximum(np.maximum(np.abs(X)-.24,np.abs(Y)-.045),np.abs(W-L-.02+.25*np.abs(X))-.042)); d=np.minimum(d,cap(X,Y,W,(0,0,L),(0,0,L+.26),.042)); return np.minimum(d,np.maximum(np.maximum(np.abs(X)+np.abs(W-L-.31),np.abs(Y)*1.5+np.abs(X))-.085,np.abs(Y)-.055))
def schaefte(x,y,z): # abgebrochene Speere und Pfeile
    d=np.full(x.shape,9.,np.float32)
    for A,B,r in((V(.22,.12,1.5),V(.66,.40,2.42),.046),(V(.44,-.22,1.40),V(1.02,-.02,1.86),.036),(V(-.44,.62,1.20),V(-.96,.86,1.60),.036)):
        X,Y,W=achse(x,y,z,A,B-A); L=np.linalg.norm(B-A); e=np.maximum(np.maximum(np.maximum(np.abs(X),np.abs(Y)),(np.abs(X)+np.abs(Y))*.74)-r,np.maximum(W-L+2.2*np.abs(X+.4*Y+.01),-W)); d=np.minimum(d,e)
        if r<.04: d=np.minimum(d,np.maximum(np.minimum(np.maximum(np.abs(X)-.115+.25*(L-W),np.abs(Y)-.022),np.maximum(np.abs(Y)-.115+.25*(L-W),np.abs(X)-.022)),np.abs(W-L+.17)-.12))
    return d
KB=lambda n:WT[n][1]
T={'leibfell':aus('leibfell','holz',LEIB),'maehne':(maehne2,grenz([(-1.1,1.1),(-1.16,.66),(.40,2.34)],*HALS),.011,'holz'),'halsband':aus('halsband','dunkel',HALS),'kopf':aus('kopf','holz',KOPF,kopf2),'augen':aus('augen','glut',KOPF),'stirnblech':aus('stirnblech','dunkel',KOPF),'krone':aus('zaehneO','knochen',KOPF,krone,[(-.72,.72),(-1.80,-.56),(1.02,2.70)]),
'kiefer':aus('kiefer','holz',KOPF),'zaehneU':aus('zaehneU','knochen',KOPF),'rachen':aus('rachen','rot',KOPF),'platten':(platten,[(-1.06,1.06),(-.64,1.20),(.94,2.56)],.0105,'dunkel'),'raender':(raender,[(-.94,.94),(-.40,1.10),(.94,2.16)],.010,'bronze'),'narben':(narben2,[(-.64,.64),(-.06,.58),(.80,1.32)],.0085,'rot'),
'klinge':(klinge,[(-1.0,-.04),(.10,.96),(1.36,2.80)],.009,'silber'),'schaefte':(schaefte,[(-1.16,1.22),(-.40,1.04),(1.06,2.50)],.0095,'eiche'),'vorn':aus('vorn','holz',LEIB),'hinten':aus('hinten','holz',LEIB),'krallenV':aus('krallenV','knochen',LEIB),'krallenH':aus('krallenH','knochen',LEIB),'schwanz':aus('schwanz','holz',LEIB),'sockel':WT['sockel']}
# --- BLENDER ---
import sys,os
_t=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'klassen','wolf.py')).read(); exec(_t[_t.index('# --- BLENDER ---'):]) # FEST und Biss vom Wolf
AN=dict(leibfell='huefte',platten='huefte',raender='huefte',narben='huefte',klinge='huefte',schaefte='huefte',maehne='rumpf',halsband='rumpf',kopf='kopf',augen='kopf',stirnblech='kopf',krone='kopf',kiefer='kiefer',zaehneU='kiefer',rachen='kiefer',vorn='arm',hinten='bein',krallenV='arm',krallenH='bein',schwanz='schwanz')
GEW=dict(leibfell=1.2,platten=2.3,raender=1.4,narben=.35,klinge=.45,schaefte=.4,maehne=2.2,halsband=1.0,kopf=2.1,augen=.12,stirnblech=.9,krone=1.6,kiefer=.35,zaehneU=.7,rachen=.25,vorn=1.3,hinten=1.3,krallenV=.3,krallenH=.3,schwanz=.9)
KNOCHEN=dict(huefte=((0,.42,1.20),None),rumpf=((0,-.32,1.36),'huefte'),kopf=((0,-1.075,1.57),'rumpf'),kiefer=((0,-1.216,1.45),'kopf'),armR=((-.34,-.25,1.12),'huefte'),armL=((.34,-.25,1.12),'huefte'),beinR=((-.275,.70,1.12),'huefte'),beinL=((.275,.70,1.12),'huefte'),schwanz=((0,.96,1.30),'huefte'))
PFOTEN=dict(armR=(-.41,-.43),armL=(.44,-.64),beinR=(-.41,.70),beinL=(.425,.93)); fest=lambda f:FEST(f,KNOCHEN,PFOTEN,1.12)
def LAUFEN(t): # schwerer Schritt, Kopf tief, Schultern rollen
    w=tau*t; h=S(w); m=lambda q:.13*max(0,math.cos(q)); return {'huefte':((1.5*S(2*w),4*h,3*h),(0,0,.035*abs(h))),'rumpf':((5+3*S(2*w+.6),0,-5*h),o3),'kopf':((-4-3*S(2*w+.3),0,-4*h),o3),'kiefer':((-4+4*S(2*w),0,0),o3),'armR':((24*h,0,0),(0,0,m(w+math.pi))),'armL':((-24*h,0,0),(0,0,m(w))),'beinR':((-22*S(w+.4),0,0),(0,0,m(w+.4))),'beinL':((22*S(w+.4),0,0),(0,0,m(w+.4+math.pi))),'schwanz':((6*S(2*w),0,10*h),o3)}
def BISS(t): # Kopf hoch und weit zur Seite, Hieb mit Hörnern und Kiefer quer durch die Reihe
    a=e(0,.34,t)-e(.36,.52,t); b=e(.36,.52,t)-e(.74,1,t); auf=e(.12,.36,t)-e(.48,.54,t); return {'huefte':((-7*a+5*b,0,8*a-10*b),(0,.16*a-.36*b,-.04*a-.05*b)),'rumpf':((-18*a+20*b,0,24*a-26*b),o3),'kopf':((-14*a-4*b,-12*a+16*b,16*a-14*b),o3),'kiefer':((18*auf-20*(b-auf*b),0,0),o3),'armR':((-10*a-26*b,0,0),(0,0,.10*a)),'armL':((4*a-10*b,0,0),o3),'beinR':((8*a+14*b,0,0),o3),'beinL':((8*a+6*b,0,0),o3),'schwanz':((10*a,0,-18*a+20*b),o3)}
HIEB=fest(BISS); CLIPS=dict(Stehen=(72,fest(STEHEN)),Laufen=(34,fest(LAUFEN)))
