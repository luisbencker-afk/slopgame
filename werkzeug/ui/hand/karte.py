# brett.py <ziel.png> <faktor> <güte> : ganze Oberfläche als eine Szene, Maße in Bildpunkten 1366x768
import bpy,sys,math,random
from mathutils import Vector,noise
ziel,fak,sp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
P=lambda x,y:((x-683)/100,(384-y)/100)
def mat(n,farben,rau,met=0,koern=None,bump=.0,kante=.5,koernstaerke=.5,coat=0,glanz=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; L=t.links.new
    tc=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=koern or (2,2,2); ad=N('ShaderNodeVectorMath'); ad.operation='ADD'; mu=N('ShaderNodeVectorMath'); mu.operation='SCALE'; mu.inputs[0].default_value=(17,31,5); L(oi.outputs['Random'],mu.inputs['Scale']); L(tc.outputs['Object'],ad.inputs[0]); L(mu.outputs[0],ad.inputs[1]); L(ad.outputs[0],mp.inputs[0])
    no=N('ShaderNodeTexNoise'); no.inputs['Detail'].default_value=13; no.inputs['Roughness'].default_value=.66; no.inputs['Scale'].default_value=1; no.inputs['Distortion'].default_value=.25; L(mp.outputs[0],no.inputs['Vector'])
    r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.28; e[1].position=.74; e[0].color=(*farben[0],1); e[1].color=(*farben[2],1); q=e.new(.5); q.color=(*farben[1],1); L(no.outputs[0],r.inputs[0])
    # helle, abgegriffene Kanten und dunkle Fugen wie von Hand gemalt
    be=N('ShaderNodeBevel'); be.samples=6; be.inputs['Radius'].default_value=.022; ge=N('ShaderNodeNewGeometry'); do=N('ShaderNodeVectorMath'); do.operation='DOT_PRODUCT'; L(be.outputs[0],do.inputs[0]); L(ge.outputs['Normal'],do.inputs[1]); mr=N('ShaderNodeMapRange'); mr.inputs[1].default_value=1; mr.inputs[2].default_value=.93; mr.inputs[3].default_value=0; mr.inputs[4].default_value=kante; L(do.outputs['Value'],mr.inputs[0])
    mk=N('ShaderNodeMix'); mk.data_type='RGBA'; L(mr.outputs[0],mk.inputs[0]); L(r.outputs[0],mk.inputs[6]); mk.inputs[7].default_value=(*farben[3],1)
    ao=N('ShaderNodeAmbientOcclusion'); ao.samples=8; ao.inputs['Distance'].default_value=.22; pw=N('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=1.5; L(ao.outputs['AO'],pw.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; L(pw.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(*[c*.22 for c in farben[0]],1); L(mk.outputs[2],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color'])
    sm=N('ShaderNodeTexNoise'); sm.inputs['Scale'].default_value=1.7; sm.inputs['Detail'].default_value=9; L(ad.outputs[0],sm.inputs['Vector']); rr_=N('ShaderNodeMapRange'); rr_.inputs[1].default_value=.35; rr_.inputs[2].default_value=.65; rr_.inputs[3].default_value=max(.05,rau-.16); rr_.inputs[4].default_value=min(1,rau+.20); L(sm.outputs[0],rr_.inputs[0]); L(rr_.outputs[0],b.inputs['Roughness'])
    sz=N('ShaderNodeMapRange'); sz.inputs[1].default_value=.30; sz.inputs[2].default_value=.62; sz.inputs[3].default_value=.42; sz.inputs[4].default_value=1; L(sm.outputs[0],sz.inputs[0]); mz=N('ShaderNodeMix'); mz.data_type='RGBA'; mz.blend_type='MULTIPLY'; mz.inputs[0].default_value=1; L(mx.outputs[2],mz.inputs[6]); L(sz.outputs[0],mz.inputs[7]); L(mz.outputs[2],b.inputs['Base Color']); b.inputs['Metallic'].default_value=met; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if bump: bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.05; L(no.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal'])
    if glanz: b.inputs['Emission Color'].default_value=(*glanz[0],1); b.inputs['Emission Strength'].default_value=glanz[1]
    return m
holz=mat('holz',((.007,.0032,.0016),(.030,.0125,.0055),(.070,.031,.013),(.19,.095,.044)),.62,0,(.7,22,6),.75,.40)
holzv=mat('holzv',((.115,.040,.014),(.235,.092,.030),(.36,.155,.052),(.72,.40,.16)),.52,0,(7,.55,3),.35,.55)
boden=mat('boden',((.0025,.0012,.0008),(.0085,.0038,.0020),(.021,.0095,.0048),(.048,.024,.012)),.72,0,(.6,19,6),.8,.30)
gold=mat('gold',((.075,.038,.014),(.27,.155,.060),(.46,.29,.125),(.82,.60,.32)),.34,.95,(5,5,5),.22,.55)
eisen=mat('eisen',((.012,.012,.013),(.035,.035,.038),(.070,.069,.072),(.22,.21,.20)),.40,.9,(6,6,6),.5,.45)
stein=mat('stein',((.075,.038,.014),(.27,.155,.060),(.46,.29,.125),(.82,.60,.32)),.34,.95,(5,5,5),.22,.55)
perg=mat('perg',((.095,.055,.028),(.20,.125,.066),(.31,.205,.115),(.44,.31,.19)),.85,0,(2.2,2.2,1),.35,.35)
band=mat('band',((.020,.017,.014),(.055,.045,.034),(.10,.080,.058),(.36,.27,.17)),.42,.9,(6,6,6),.3,.55)
bandh=mat('bandh',((.26,.15,.07),(.38,.23,.11),(.45,.28,.14),(.6,.42,.24)),.7,0,(1.5,3,1),.10,.4)
rot=mat('rot',((.030,.0012,.0010),(.105,.0045,.0030),(.18,.009,.005),(.34,.05,.025)),.55,0,(3.5,3.5,3.5),.30,.4)
blau=mat('blau',((.010,.030,.055),(.030,.080,.13),(.085,.17,.24),(.34,.50,.60)),.32,0,(4,4,4),.3,.45,coat=.2)
gruen=mat('gruen',((.075,.038,.014),(.27,.155,.060),(.46,.29,.125),(.82,.60,.32)),.34,.95,(5,5,5),.22,.55)
mulde=mat('mulde',((.003,.002,.0015),(.007,.0045,.003),(.013,.008,.006),(.03,.018,.012)),.85,0,(3,3,3),.4,.2)
KL=dict(blau=((.03,.05,.16),(.06,.12,.36),(.12,.24,.60)),gruen=((.02,.07,.03),(.05,.17,.07),(.12,.32,.12)),rot=((.13,.025,.02),(.33,.065,.04),(.58,.15,.07)),lila=((.06,.025,.12),(.15,.06,.28),(.30,.14,.50)),braun=((.12,.05,.02),(.30,.14,.05),(.52,.28,.10)))
grund={k:mat('g'+k,(*v,v[2]),.9,0,(1.2,1.2,1),0,.0) for k,v in KL.items()}
def wackel(p,s): 
    return [(x+noise.noise(Vector((x*.021,y*.021,s)))*.55,y+noise.noise(Vector((x*.021,y*.021,s+9)))*.55) for x,y in p]
def rr(x0,y0,x1,y1,r,n=7):
    r=min(r,(x1-x0)/2,(y1-y0)/2); o=[]
    for cx,cy,a in((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)): o+=[(cx+r*math.cos(math.radians(a+90*i/n)),cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    q=[] # lange Kanten unterteilen, damit das Holz lebt
    for i,a in enumerate(o):
        b=o[(i+1)%len(o)]; k=max(1,int(math.dist(a,b)//26)); q+=[(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k) for j in range(k)]
    return q
def el(cx,cy,rx,ry,n=72): return [(cx+rx*math.cos(i*math.tau/n),cy+ry*math.sin(i*math.tau/n)) for i in range(n)]
nr=0
def platte(loops,z,h,b,m,w=1):
    global nr; nr+=1; cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(0,h/200-b/100); b=b*.62; cu.extrude=max(0,h/200-b/100); cu.bevel_depth=b/100; cu.offset=-b/100; cu.bevel_resolution=4
    for l in loops:
        if w: l=wackel(l,nr*3.7)
        s=cu.splines.new('POLY'); s.points.add(len(l)-1); s.use_cyclic_u=True
        for q,(x,y) in zip(s.points,l): q.co=(*P(x,y),0,1)
    o=bpy.data.objects.new('p',cu); o.location.z=(z+h/2)/100; cu.materials.append(m); sc.collection.objects.link(o); return o
def kugel(x,y,z,rx,ry,rz,m):
    import bmesh; me=bpy.data.meshes.new('k'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=48,v_segments=24,radius=1); bm.to_mesh(me); me.shade_smooth(); o=bpy.data.objects.new('k',me); o.location=(*P(x,y),z/100); o.scale=(rx/100,ry/100,rz/100); me.materials.append(m); sc.collection.objects.link(o)
def rohr(pts,r,z,m,spitz=True):
    cu=bpy.data.curves.new('r','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r/100; cu.bevel_resolution=6; cu.use_fill_caps=True; s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); n=len(pts)
    for i,(q,p) in enumerate(zip(s.bezier_points,pts)): q.co=(*P(*p[:2]),(z+(p[2] if len(p)>2 else 0))/100); q.handle_left_type=q.handle_right_type='AUTO'; q.radius=(1-.72*i/(n-1)) if spitz else 1
    o=bpy.data.objects.new('r',cu); cu.materials.append(m); sc.collection.objects.link(o)
def niete(x,y,z,r=5,m=gold): kugel(x,y,z,r,r,r*.75,m)
def volute(x,y,sx,sy,z,g=1,m=gold): # Schnörkel aus einer Ecke
    pts=[]
    for i in range(15): t=i/14; a=t*4.9; r=(1-t)*15*g+2.5*g; pts.append((x+sx*(30*g*(1-(1-t)**2)+r*math.cos(a)*.75-11*g),y+sy*(-r*math.sin(a)+4*g*t+10*g*t)))
    rohr(pts,4.4*g,z,m); kugel(pts[-1][0],pts[-1][1],z,4*g,4*g,4*g,m)
# ---- Karte 300x430 um (683,384); Fenster bleibt leer und wird später gefüllt
leder=mat('leder',((.004,.0032,.003),(.012,.0095,.008),(.026,.020,.016),(.075,.055,.040)),.55,0,(9,9,9),.55,.35)
A,B,C,Dd=533,169,833,599
def fenster(e): # oben flach gewölbt
    x0,x1,y0,y1=A+e,C-e,B+e,Dd-e; n=24; return [(x0+(x1-x0)*i/n,y0+16*(2*i/n-1)**2) for i in range(n+1)]+[(x1,y1),(x0,y1)]
platte([rr(A,B,C,Dd,16),fenster(20)[::-1]],0,14,5,leder)
platte([rr(A+5,B+5,C-5,Dd-5,12),rr(A+7.5,B+7.5,C-7.5,Dd-7.5,10)[::-1]],12,3,1.2,gold,0)
platte([fenster(15.5),fenster(20.5)[::-1]],10,9,3,gold,0)
platte([[(A+20,470),(A+60,466),(683,462),(C-60,466),(C-20,470),(C-20,473.5),(C-60,469.5),(683,465.5),(A+60,469.5),(A+20,473.5)]],8,5,1.4,gold,0)
for x,y,q in((A+24,B+26,30),(A+27,Dd-27,28),(C-27,Dd-27,28)):
    platte([el(x,y,q,q)],8,14,5,eisen,0); platte([el(x,y,q-2,q-2),el(x,y,q-6.5,q-6.5)[::-1]],20,6,2.4,gold,0); platte([el(x,y,q-6,q-6)],14,7,1,(rot if (x,y)==(C-27,Dd-27) else mulde),0)
# ---- Licht
def licht(p,g,en,c,z=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.size=g; l.energy=en; l.color=c; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector(z)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
so=bpy.data.lights.new('s','SUN'); so.energy=3.6; so.angle=.10; so.color=(1,.88,.72); o=bpy.data.objects.new('s',so); o.rotation_euler=(math.radians(-38),math.radians(-30),0); sc.collection.objects.link(o)
licht((0,7,6),5,330,(1,.84,.62)); licht((6,-6,4),4,150,(.55,.70,1)); licht((-7,-5,4),3,150,(1,.55,.26))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.36,.32,1); w.node_tree.nodes['Background'].inputs[1].default_value=.30
sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.75; sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x,sc.render.resolution_y=int(1366*fak),int(768*fak); ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=13.66; co=bpy.data.objects.new('c',ca); co.location=(0,0,9); sc.collection.objects.link(co); sc.camera=co
if len(sys.argv)>4: a,b=map(float,sys.argv[4].split(',')); sc.render.use_border=True; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=0,1,1-b,1-a
sc.render.filepath=ziel; bpy.ops.render.render(write_still=True)
