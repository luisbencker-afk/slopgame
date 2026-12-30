# Geschmiedete Bauteile der Oberfläche: Distanzfelder → Netz → Cycles → PNG mit Alpha.
# python3 teile.py <teil> <ziel.png> <px je Einheit> <güte> [grob]     1 Einheit = 100 CSS-Pixel. x rechts, z oben, der Betrachter schaut nach +y
import numpy as np,sys,math,os
from skimage.measure import marching_cubes
c,s=np.cos,np.sin; cl=np.clip
def su(a,b,k): h=cl(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k)
def ell(x,y,z,r): k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(x,y,z,a,b,r0,r1=None):
    r1=r0 if r1 is None else r1; a,b=np.array(a,float),np.array(b,float); d=b-a; h=cl(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1)
    return np.sqrt((x-a[0]-d[0]*h)**2+(y-a[1]-d[1]*h)**2+(z-a[2]-d[2]*h)**2)-(r0+(r1-r0)*h)
def bez(P,n):
    t=np.linspace(0,1,n)[:,None]; P=[np.array(p,float) for p in P]
    while len(P)>1: P=[a*(1-t)+b*t for a,b in zip(P,P[1:])]
    return P[0]
def rohr(x,y,z,P,r): # Kette aus Kegeln entlang der Punkte, r(t)
    d=np.full(x.shape,9.,np.float32); n=len(P)-1
    for i in range(n): d=np.minimum(d,cap(x,y,z,P[i],P[i+1],r(i/n),r((i+1)/n)))
    return d
def rausch(x,y,z,f,seed=0):
    R=np.random.RandomState(seed); o=0
    for i in range(7): k=R.randn(3)*f; o=o+s(x*k[0]+y*k[1]+z*k[2]+R.rand()*6.28)
    return o/7
def hammer(x,y,z,t=.006): return t*(rausch(x,y,z,9,1)+.6*rausch(x,y,z,24,2)+.35*rausch(x,y,z,60,3))
def dach(u,y,b,t,h=0.): return np.maximum(np.abs(u)-b,np.maximum(np.abs(u)*(t/b)*.9-y*-1-t,y-.10))*.7 # Grat: Firstlinie bei y=-t
def ringe(cx,cz,r,ab,dreh,n=26): t=np.linspace(0,1,n); a=ab+dreh*2*np.pi*t; q=r*(1-t)**.8+.006; return [(cx+c(k)*w,0,cz+s(k)*w) for k,w in zip(a,q)]
def niete(x,y,z,u,w,r,y0=-.05): return ell(x-u,y-y0,z-w,(r,r*.8,r))
def spiegel4(f): return lambda x,y,z: f(np.abs(x),y,np.abs(z))
TEILE={}
def teil(n): return lambda f: TEILE.__setitem__(n,f) or f
# Rahmen für 9 Felder: Kante im Abstand halb von der Mitte, k = Wucht. edel: Stein in den Ecken
def rahmen(halb,k,metall,innen,stein=None,dorn=True):
    H=halb; b=.105*k
    def lauf(x,z): return np.maximum(x,z)-H+b*1.1 # 0 auf der Mittellinie des Balkens
    def balken(x,y,z):
        u=lauf(x,z); d=np.maximum(np.abs(u)-b,np.maximum(np.abs(u)*.75-.115*k-y,y-.06))*.75; d=np.maximum(d,-(np.hypot(np.abs(u)-b*.42,y+.085*k)-.016*k)) # First und zwei Rillen
        return d+hammer(x,y,z,.0045*k)
    def perle(x,y,z): # gedrehte Kordel innen
        u=lauf(x,z)+b*1.28; w=np.where(x>z,z,x); q=np.hypot(u,y+.030*k); a=np.arctan2(y+.030*k,u); return (q-.036*k-.009*k*s(a+w*6.2832*10))*.6
    E=H-b*1.1
    def ecke(x,y,z): # Blattwerk: zwei Voluten und ein Blatt nach innen, Spitze nach außen
        a,d_=x-E,z-E; m=np.minimum; q=.7071; u=(a+d_)*q; v=np.abs(a-d_)*q
        P=[tuple(p) for p in np.r_[bez([(.02,-.10,.02),(-.10*k,-.13,-.14*k),(-.30*k,-.11,-.13*k),(-.40*k,-.09,-.24*k)],12),[(-.40*k+.10*k*c(t)*(1-i/12)-.0*k,-.08,-.30*k+.085*k*s(t)*(1-i/12)) for i,t in enumerate(np.linspace(1.6,6.6,12))]]]
        r=lambda t:.056*k*(1-t)**.5+.012*k; f=rohr(a,y,d_,P,r); f=m(f,rohr(d_,y,a,P,r))
        bl=ell(u+.21*k,y+.045,v,(.23*k,.095*k,.115*k)); bl=np.maximum(bl,-(np.abs(v)-.006*k+np.maximum(0,-(u+.36*k)))) if False else bl+.010*k*np.maximum(0,1-np.abs(v)/(.012*k))
        f=su(f,bl*.8,.02*k)
        if dorn: f=su(f,cap(u,y,v,(.0,-.05,0),(.27*k,-.02,0),.075*k,.006),.03*k)
        return f+hammer(x,y,z,.003*k)
    def scheibe(x,y,z): r=np.hypot(x-E,z-E); d=np.maximum(r-.150*k,np.abs(y+.045)-.075*k)-.012*k; d=ss(d,np.hypot(r-.105*k,y+.13*k)-.018*k,.01*k); return d+hammer(x,y,z,.003*k)
    def edel(x,y,z): return ell(x-E,y+.105*k,z-E,(.080*k,.060*k,.080*k))
    B=[(-H-.32*k,H+.32*k),(-.32,.09),(-H-.32*k,H+.32*k)]; g=.0115
    o=[(spiegel4(balken),B,g,metall),(spiegel4(perle),B,g*.9,innen),(spiegel4(ecke),B,g*.9,innen),(spiegel4(scheibe),B,g,metall)]
    o.append((spiegel4(edel),B,g,stein or innen)); return o
K=1.65; GR=(3.9,3.9)
teil('karte')(lambda:(rahmen(1.5,K,'eisen','bronze'),GR,(0,0)))
teil('karte-gold')(lambda:(rahmen(1.5,K,'eisen','gold','bernstein'),GR,(0,0)))
teil('karte-gruen')(lambda:(rahmen(1.5,K,'eisen','gold','smaragd'),GR,(0,0)))
teil('haupt')(lambda:(rahmen(1.5,K,'altgold','gold','rubin'),GR,(0,0)))
def schlicht(metall,innen,k=1.9): # kleine Fassung: Balken, Kordel und Eckplatten mit Niete
    H=1.5; T=rahmen(H,k,metall,innen)[:2]; E=H-.105*k*1.1
    def platte(x,y,z): a,b=x-E,z-E; d=np.maximum(np.maximum(np.abs(a),np.abs(b))-.185*k,(np.abs(a)+np.abs(b))*.7071-.205*k); d=np.maximum(d,np.abs(y+.05)-.085*k)-.012*k; return d+hammer(x,y,z,.004*k)
    def nagel(x,y,z): return ell(x-E,y+.115*k,z-E,(.075*k,.055*k,.075*k))
    B=T[0][1]; return T+[(spiegel4(platte),B,.0115,metall),(spiegel4(nagel),B,.0115,innen)]
teil('klein')(lambda:(schlicht('eisen','bronze'),GR,(0,0)))
teil('klein-gold')(lambda:(schlicht('altgold','gold'),GR,(0,0)))
@teil('leiste')
def leiste(): # nahtlos in x, Länge 2.4: Eisenbalken mit dreisträhnigem Bronzezopf
    L=2.4
    def balken(x,y,z): d=np.maximum(np.abs(z)-.20,np.maximum(-y-.055,y-.08)); a=np.abs(np.abs(z)-.172); d=np.minimum(d,np.hypot(a,y+.055)-.032); return d*.8+hammer_x(x,y,z,.0045,L)
    def zopf(x,y,z):
        d=np.full(x.shape,9.,np.float32)
        for i in range(3):
            t=2*np.pi*(x/L*4+i/3); sl=np.sqrt(1+(.092*2*np.pi*4/L*c(t))**2); e=np.hypot((z-.092*s(t))/sl,y+.085+.034*s(2*t)); d=np.minimum(d,e-.036+.006*np.abs(z*0+np.sin(t*4+e*0)))
        return d*.7
    def koepfe(x,y,z): q=(x+L/8)%(L/4)-L/8; return niete(q,y,np.abs(z)-.172,0,0,.026,-.08)
    B=[(-L/2-.05,L/2+.05),(-.22,.10),(-.25,.25)]; return [(balken,B,.009,'eisen'),(zopf,B,.0075,'bronze')],(L,.44),(0,0)
def hammer_x(x,y,z,t,L): # wie hammer, aber periodisch in x
    a=2*np.pi*x/L; R=np.random.RandomState(4); o=0
    for n in (3,5,8,11,15,21,27,34): o=o+s(a*n+R.randn()*z*14+R.randn()*y*14+R.rand()*6.28)*(3/n)**.5
    return t*o/2.4
@teil('hirsch')
def hirsch(): # Schädel des Ahnenhirschs, Geistlicht in den Augen
    def schaedel(x,y,z):
        a=np.abs(x); d=ell(x,y-.02,z-.34,(.225,.20,.20)); d=su(d,cap(x,y,z,(0,-.05,.26),(0,-.13,-.34),.150,.072),.07); d=su(d,cap(a,y,z,(.10,-.13,.36),(.235,-.09,.225),.052,.040),.04) # Hirn, Schnauze, Brauen
        d=su(d,cap(a,y,z,(.235,-.08,.20),(.120,-.10,-.02),.042,.030),.03); d=su(d,cap(a,y,z,(.045,-.17,-.10),(.050,-.17,-.36),.045,.040),.03) # Joch, Oberkiefer
        d=ss(d,ell(a-.150,y+.17,z-.225,(.072,.15,.062)),.018); n=ell(a-.032,y+.21,z+.165,(.026,.07,.115)); d=ss(d,n,.012); d=ss(d,np.maximum(np.abs(x)-.006,np.abs(z+.02)-.30)+np.maximum(0,y+.10)*2,.012)
        for i in range(3): d=su(d,cap(a,y,z,(.022+.030*i,-.175,-.385),(.024+.031*i,-.165,-.425),.015,.010),.006)
        i=np.maximum(0,1-np.abs(rausch(x*1.7,y,z*1.7,9,5))/.05)*.007; return (d+i+.004*rausch(x,y,z,40,2))*.75
    def geweih(x,y,z):
        a=np.abs(x); m=bez([(.12,.0,.46),(.34,.04,.52),(.80,.02,.50),(.92,-.10,.92),(.74,-.16,1.20)],26); d=rohr(a,y,z,m,lambda t:.088*(1-t)**.60+.012)
        for t,e,q in((.12,(.20,-.26,.80),.036),(.30,(.40,-.16,1.02),.040),(.50,(.60,-.14,1.14),.040),(.70,(1.12,-.12,1.02),.034),(.84,(1.02,-.18,1.28),.026)):
            p=m[int(t*25)]; g=np.array(e); k=(p+g)/2+np.array([.05 if e[0]>p[0] else -.03,.02,-.10]); d=su(d,rohr(a,y,z,bez([p,k,g],10),lambda t,q=q:q*1.45*(1-t)**.62+.007),.022)
        w=np.arctan2(y,z); return (d+.006*np.abs(rausch(a*2,y,z*.7,30,4))+.004*rausch(a,y,z,50,2))*.7
    def krone(x,y,z): a=np.abs(x); r=np.hypot(a-.12,z-.455); return (np.hypot(np.hypot(a-.125,(z-.475)*1.7)-.062,y-.0)-.024+.006*s(np.arctan2(z-.475,a-.125)*13))*.6
    def augen(x,y,z): return ell(np.abs(x)-.148,y+.085,z-.225,(.040,.030,.036))
    def stirn(x,y,z): return np.maximum((np.abs(x)+np.abs(z-.40)*.62)-.062,np.abs(y+.185)-.035)*.7
    return [(schaedel,[(-.34,.34),(-.32,.26),(-.48,.60)],.0065,'gebein'),(geweih,[(-1.34,1.34),(-.34,.16),(.36,1.42)],.0085,'horn'),(krone,[(-.26,.26),(-.12,.12),(.36,.58)],.006,'altgold'),(augen,[(-.22,.22),(-.16,.0),(.16,.29)],.005,'geist')],(2.4,1.9),(0,.44)
def netz(f,B,g):
    X=[np.arange(a,b+g,g,dtype=np.float32) for a,b in B]; n=len(X[0]); V=np.empty((n,len(X[1]),len(X[2])),np.float32); y,z=np.meshgrid(X[1],X[2],indexing='ij')
    for i in range(0,n,24): q=X[0][i:i+24]; V[i:i+24]=f(q[:,None,None]+0*y[None],y[None]+0*q[:,None,None],z[None]+0*q[:,None,None])
    if V.min()>0: raise SystemExit('LEER')
    v,t,_,_=marching_cubes(V,0,spacing=(g,)*3); return v+np.array([b[0] for b in B]),t
if __name__=='__main__':
    import bpy; from mathutils import Vector
    name,ziel,px,sp=sys.argv[1],os.path.abspath(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); grob=float(sys.argv[5]) if len(sys.argv)>5 else 1.; T,(BR,HO),(mx,mz)=TEILE[name]()
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    def mat(n,hell,dunkel,rau,met=1.,glanz=0,leucht=None): # Kanten blank, Tiefen dunkel
        m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; L=t.links.new
        g=N('ShaderNodeNewGeometry'); k=N('ShaderNodeValToRGB'); k.color_ramp.elements[0].position=.47; k.color_ramp.elements[1].position=.56; L(g.outputs['Pointiness'],k.inputs[0]); a=N('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value=.09; a.samples=8
        no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=7; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.65; tc=N('ShaderNodeTexCoord'); L(tc.outputs['Object'],no.inputs['Vector'])
        def rech(op,x,y,z=None):
            q=N('ShaderNodeMath'); q.operation=op; q.use_clamp=True
            for i,w in enumerate((x,y,z)):
                if w is None: continue
                if isinstance(w,(int,float)): q.inputs[i].default_value=w
                else: L(w,q.inputs[i])
            return q.outputs[0]
        ao=rech('POWER',a.outputs['AO'],1.7); f=rech('MULTIPLY',ao,rech('ADD',rech('MULTIPLY',k.outputs[0],.62),rech('MULTIPLY',no.outputs[0],.62))); mi=N('ShaderNodeMix'); mi.data_type='RGBA'; L(f,mi.inputs[0]); mi.inputs[6].default_value=(*dunkel,1); mi.inputs[7].default_value=(*hell,1); L(mi.outputs[2],b.inputs['Base Color']); b.inputs['Metallic'].default_value=met
        L(rech('ADD',rau-.12,rech('MULTIPLY',no.outputs[0],.34)),b.inputs['Roughness']); bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.012; n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=46; n2.inputs['Detail'].default_value=6; L(tc.outputs['Object'],n2.inputs['Vector']); L(n2.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal'])
        if glanz: b.inputs['Coat Weight'].default_value=glanz; b.inputs['Coat Roughness'].default_value=.05
        if leucht: b.inputs['Emission Color'].default_value=(*leucht[0],1); b.inputs['Emission Strength'].default_value=leucht[1]
        return m
    M=dict(eisen=lambda:mat('eisen',(.40,.41,.44),(.018,.017,.018),.40),bronze=lambda:mat('bronze',(.80,.45,.19),(.045,.020,.008),.34),altgold=lambda:mat('altgold',(.78,.47,.15),(.040,.018,.005),.33),gold=lambda:mat('gold',(1.,.68,.26),(.10,.042,.008),.26),gebein=lambda:mat('gebein',(.58,.45,.29),(.040,.020,.010),.50,0.),horn=lambda:mat('horn',(.36,.22,.11),(.022,.010,.005),.50,0.),
        rubin=lambda:mat('rubin',(.85,.03,.02),(.25,.0,.0),.12,0.,1,((.9,.02,.01),.55)),smaragd=lambda:mat('smaragd',(.03,.62,.34),(.0,.16,.08),.12,0.,1,((.02,.55,.30),.5)),bernstein=lambda:mat('bernstein',(1.,.42,.05),(.40,.09,.0),.12,0.,1,((1.,.32,.02),.6)),geist=lambda:mat('geist',(.10,.80,.66),(.0,.25,.22),.12,0.,1,((.06,.85,.66),1.6 if name!='hirsch' else 3.2)))
    mats={}
    for i,(f,B,g,m) in enumerate(T):
        v,t=netz(f,B,g*grob); me=bpy.data.meshes.new(f't{i}'); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); t=t[:,::-1]; me.loops.add(t.size); me.loops.foreach_set('vertex_index',t.ravel().astype(np.int32)); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start',np.arange(0,t.size,3,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(t),bool)); me.update(calc_edges=True); me.validate()
        o=bpy.data.objects.new(f't{i}',me); sc.collection.objects.link(o); mats.setdefault(m,None) or mats.__setitem__(m,M[m]()); me.materials.append(mats[m]); q=o.modifiers.new('g','SMOOTH'); q.factor=.5; q.iterations=3; print(i,m,len(t),flush=True)
    def licht(p,sz,e,col): l=bpy.data.lights.new('l','AREA'); l.size=sz; l.energy=e; l.color=col; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector((mx,0,mz))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
    licht((-3.4,-3.4,5.0),1.4,420,(1.,.90,.76)); licht((3.6,-2.0,3.4),1.6,130,(1.,.70,.42)); licht((.4,-6.,.4),4.,110,(.80,.86,1.)); licht((0,-1.6,-4.6),2.2,22,(.55,.70,1.))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.055,.050,.048,1)
    sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.render.threads_mode='FIXED'; sc.render.threads=3; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.55
    ca=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',ca); sc.collection.objects.link(co); sc.camera=co; ca.type='ORTHO'; ca.ortho_scale=max(BR,HO); co.location=(mx,-9,mz); co.rotation_euler=(math.radians(90),0,0)
    sc.render.resolution_x,sc.render.resolution_y=round(BR*px),round(HO*px); sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=ziel; bpy.ops.render.render(write_still=True)
