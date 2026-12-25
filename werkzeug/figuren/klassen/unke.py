# Blutunke: fette Moorkröte mit Reißzähnen und Blutsack unter der Kehle, Knochenstacheln und vollgesogene Egel auf dem Rücken, Eisenbügel im Nacken
exec(open(os.path.join(os.path.dirname(_k),'_gestalt.py')).read())
def form(x,y,z): # Leib und Kopf in einem, breit und niedrig
    a=np.abs(x); d=ell(x,y-.38,z-.92,(.86,.92,.66)); d=su(d,ell(x,y+.40,z-1.18,(.84,.62,.46)),.16); d=su(d,ell(a-.42,y+.28,z-1.58,(.25,.27,.24)),.07); return su(d,ell(a-.62,y-.86,z-.72,(.42,.50,.44)),.12)
def maulf(x,y,z): return np.maximum(ell(x,y+.86,z-1.08+.16*(np.abs(x)/.8)**2*-1,(.86,.70,.215)),-9)
def haut_(x,y,z,k=.03): n=noise(x,y,z,10,15); return -.055*step(.16,.42,n)+k*step(.07,.0,np.abs(noise(x,y,z,6,11)))-.022*noise(x,y,z,17,13)
def leib(x,y,z): d=ss(form(x,y,z),maulf(x,y,z),.03); d=su(d,np.maximum(np.abs(maulf(x,y,z))-.050,np.abs(form(x,y,z))-.045),.03); return d+haut_(x,y,z)*step(.02,.09,np.abs(maulf(x,y,z)))
def bauch(x,y,z): # prall gefüllter Kehlsack
    d=ell(x,y+.52,z-.66,(.60,.50,.40)); f=.024*np.abs(s(x*13+1.2*s(z*6)))*step(-.2,-.6,y); return d+f+.012*noise(x,y,z,18,3)
def rachen(x,y,z): return np.maximum(maulf(x,y,z)-.03,np.maximum(form(x,y,z)+.16,-9))
def zunge(x,y,z): d,t=tube(x,y,z,bez([(0,-.40,1.02),(.02,-1.05,1.10),(.10,-1.42,.80),(.26,-1.40,.36),(.50,-1.52,.42)],44),lambda t:.115-.065*t+.045*step(.86,1.,t)); return np.maximum(d,-np.maximum(np.abs(x-.02-.10*t)-.012,9*(y>-.9)-.0-(y<-.9)*.0-.05)) if 0 else d+.010*np.abs(s(t*60))
ZO=[]
for i in range(11):
    w=(i-5)/5*1.18; ZO.append((V(.80*s(w),-.42-.56*c(w),1.28-.08*(1-c(w))),V(.80*s(w),-.46-.60*c(w),1.28-.08*(1-c(w))-(.42 if i in(2,8) else .16+.06*(i%2))),.066 if i in(2,8) else .046))
for i in range(10):
    w=(i-4.5)/4.5*1.10; ZO.append((V(.78*s(w),-.42-.55*c(w),.92+.05*(1-c(w))),V(.80*s(w),-.48-.60*c(w),.92+(.34 if i in(1,8) else .15+.05*(i%2))),.060 if i in(1,8) else .044))
def zaehne(x,y,z):
    d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for p,q,r in ZO:
        I=tuple(slice(*np.searchsorted(a,(min(u,o)-r-.03,max(u,o)+r+.03))) for a,u,o in zip(ax,p,q)); d[I]=np.minimum(d[I],cap(x[I],y[I],z[I],p,q,r,.008))
    return d
def augen(x,y,z): a=np.abs(x); return ell(a-.47,y+.44,z-1.66,(.150,.125,.120))
def lider(x,y,z): a=np.abs(x); e=ell(a-.46,y+.42,z-1.655,(.175,.155,.150)); d=np.maximum(np.abs(e)-.032,-np.maximum(np.maximum(np.abs(z-1.655+.35*(a-.46))-.050,y+.42),-9)); d=np.minimum(d,np.maximum(np.maximum(np.abs(a-.47+.0*z)-.020,np.abs(z-1.655)-.12),np.abs(ell(a-.47,y+.44,z-1.66,(.155,.130,.125)))-.012)+9*(y>-.44)); return d
def beine(x,y,z): # vorn einwärts gestemmt, hinten zum Sprung gefaltet
    a=np.abs(x); d=su(cap(a,y,z,(.66,-.34,.86),(1.02,-.30,.54),.24,.17),cap(a,y,z,(1.02,-.30,.54),(.92,-.62,.12),.17,.13),.06); h=su(cap(a,y,z,(.62,.86,.74),(1.20,.40,.92),.34,.23),cap(a,y,z,(1.20,.40,.92),(1.06,1.06,.28),.21,.14),.07); h=su(h,cap(a,y,z,(1.06,1.06,.28),(1.18,.52,.10),.13,.12),.05); d=np.minimum(d,h)
    for w in(-.75,-.15,.45): d=su(d,cap(a,y,z,(.92,-.64,.10),(.92+.40*s(w),-.64-.40*c(w),.06),.080,.052),.04); d=su(d,cap(a,y,z,(1.18,.52,.09),(1.18+.46*s(w+.25),.52-.46*c(w+.25),.06),.085,.052),.04)
    return np.maximum(np.maximum(d+haut_(x,y,z,.024),-z),.03-a)
def krallen(x,y,z):
    a=np.abs(x); d=np.full(x.shape,9.,np.float32)
    for w in(-.75,-.15,.45): d=np.minimum(d,np.minimum(cap(a,y,z,(.92+.40*s(w),-.64-.40*c(w),.08),(.92+.62*s(w),-.64-.62*c(w),.02),.062,.010),cap(a,y,z,(1.18+.46*s(w+.25),.52-.46*c(w+.25),.08),(1.18+.68*s(w+.25),.52-.68*c(w+.25),.02),.062,.010)))
    return np.maximum(d,-z)
KA=[(V(sg*.17*(k>0),.02+.27*i,1.50-.045*i*i*.5),V(sg*(.36*(k>0)+.03),.30+.34*i,(2.16 if k==0 else 1.92)-.09*i-.03*i*i),.115-.008*i) for i in range(5) for k,sg in((0,1),(1,1),(1,-1))]+[(V(sg*.70,.20+.34*i,1.24-.10*i),V(sg*1.06,.40+.36*i,1.52-.14*i),.090) for i in range(3) for sg in(-1,1)]
def stacheln(x,y,z):
    d=np.full(x.shape,.5,np.float32); ax=(x[:,0,0],y[0,:,0],z[0,0,:])
    for p,q,r in KA:
        I=tuple(slice(*np.searchsorted(a,(min(u,o)-r-.03,max(u,o)+r+.03))) for a,u,o in zip(ax,p,q)); d[I]=np.minimum(d[I],cap(x[I],y[I],z[I],p,q,r,.010))
    return d
EG=[([V(.52,.26,1.40),V(.74,.10,1.50),V(.92,-.10,1.20),V(.90,.06,.94)],.115),([V(-.56,.40,1.36),V(-.80,.30,1.44),V(-1.0,.06,1.16),V(-.90,.14,.86)],.120),([V(-.34,-.14,1.52),V(-.10,-.30,1.72),V(.10,-.48,1.62),V(.06,-.66,1.44)],.095),([V(.30,.86,1.20),V(.42,1.10,1.24),V(.70,1.34,1.0),V(.60,1.40,.70)],.115)]
def egel(x,y,z):
    d=np.full(x.shape,9.,np.float32)
    for P,r in EG: e_,t=tube(x,y,z,bez(P,26),lambda t:r*(.55+.9*s(cl(t,0,1)*pi*.85+.15)**1.)); d=np.minimum(d,e_+.013*np.abs(s(t*34)))
    return d
def eisen(x,y,z): # Bügel im Nacken, Kette zur Seite
    f=form(x,y,z); q=y-.02-.16*(z-1.2); d=np.maximum(np.abs(f-.03)-.050,np.abs(q)-.090); d=su(d,np.maximum(np.abs(f-.055)-.050,np.abs(np.abs(q)-.075)-.024),.006); d=np.maximum(d,.62-z)
    for a_ in(-.9,-.3,.3,.9): d=su(d,dorn(x,y,z,V(.86*s(a_),.10,1.18+.44*c(a_)),V(1.22*s(a_),.10,1.24+.86*c(a_)),.080),.015)
    return np.minimum(d,kettenzug(x,y,z,glieder(bez([(-.90,-.02,1.0),(-1.10,-.20,.74),(-1.02,-.30,.40)],30),.17),.066,.032))+hammer(x,y,z,.007)
R_=np.random.RandomState(8); MO=[straehne(R_,V(sg*(.40+.14*(i%3)),.10+.20*i,1.44-.06*i-.05*(i%3)),V(sg*.8,.25,-.55),V(sg,0,.5),.66+.16*(i%3),.21,.35) for i in range(6) for sg in(-1,1)]
def moos(x,y,z): return zotten(x,y,z,MO)
T={'leib':(leib,[(-1.10,1.10),(-1.10,1.44),(.20,1.90)],.0115,'moor'),'bauch':(bauch,[(-.66,.66),(-1.08,.06),(.20,1.12)],.0105,'haut'),'rachen':(rachen,[(-.80,.80),(-1.0,.0),(.80,1.40)],.0115,'rot'),'zunge':(zunge,[(-.24,.66),(-1.68,-.24),(.24,1.30)],.0090,'haut'),'zaehne':(zaehne,[(-.92,.92),(-1.20,-.50),(.80,1.34)],.0085,'knochen'),
'augen':(augen,[(-.64,.64),(-.60,-.30),(1.52,1.80)],.0085,'glut'),'lider':(lider,[(-.68,.68),(-.64,-.22),(1.46,1.86)],.0085,'moor'),'beine':(beine,[(-1.60,1.60),(-1.12,1.24),(-.01,1.24)],.0110,'moor'),'krallen':(krallen,[(-1.70,1.70),(-1.34,.30),(-.01,.16)],.0085,'knochen'),'stacheln':(stacheln,[(-1.18,1.18),(-.12,1.74),(.70,2.30)],.0095,'knochen'),
'egel':(egel,[(-1.18,1.12),(-.80,1.56),(.56,1.86)],.0095,'leder'),'eisen':(eisen,[(-1.24,1.16),(-.40,.40),(.28,2.14)],.0095,'dunkel'),'moos':(moos,[(-1.40,1.40),(-.10,1.60),(.40,1.60)],.0105,'gruen'),'sockel':(lambda x,y,z:sockel(x/1.4,(y-.1)/1.4,z),[(-1.65,1.65),(-1.6,1.75),(-.38,.06)],.016,'fels')}
# --- BLENDER ---
AN=dict(leib='huefte',bauch='sack',rachen='huefte',zunge='zunge',zaehne='huefte',augen='huefte',lider='huefte',beine='huefte',krallen='huefte',stacheln='huefte',egel='huefte',eisen='huefte',moos='huefte')
GEW=dict(leib=2.4,bauch=.7,rachen=.25,zunge=.45,zaehne=1.1,augen=.15,lider=.45,beine=1.9,krallen=.6,stacheln=1.1,egel=.8,eisen=1.2,moos=1.2)
KLEIN=()
KNOCHEN=dict(huefte=((0,.50,.40),None),sack=((0,-.20,.72),'huefte'),zunge=((0,-.55,1.05),'huefte'))
def STEHEN(t): b=max(0,S(tau*t)); return {'huefte':((-1.5*S(tau*t),0,0),(0,0,.012*S(tau*t))),'sack':((5*b,0,0),(0,-.10*b,-.02*b)),'zunge':((3*S(tau*t),0,6*S(tau*t)),o3)}
def LAUFEN(t): # ein Satz je Runde: ducken, springen, landen
    h=max(0,S(math.pi*min(1,max(0,(t-.18)/.62)))); d=e(0,.16,t)-e(.18,.28,t)+e(.78,.86,t)-e(.88,1,t); return {'huefte':((-13*(e(.16,.34,t)-e(.42,.70,t))+9*(e(.42,.70,t)-e(.80,.92,t)),0,0),(0,0,.42*h-.05*d)),'sack':((-6*h,0,0),(0,0,.04*h)),'zunge':((14*h,0,5*S(tau*t)),o3)}
def HIEB(t): # ducken, Maul voran zuschnappen, Zunge peitscht
    a=e(0,.30,t)-e(.32,.44,t); w=e(.32,.44,t)-e(.70,1,t); return {'huefte':((9*a-12*w,0,6*S(tau*t)*w),(0,.16*a-.46*w,-.06*a+.16*w)),'sack':((-8*w,0,0),(0,.0,.05*w)),'zunge':((-12*a+46*w,0,18*S(2*tau*t)*w),(0,-.22*w,0))}
CLIPS=dict(Stehen=(70,STEHEN),Laufen=(26,LAUFEN))
