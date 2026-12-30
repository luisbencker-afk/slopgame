# brett.py <ziel.png> <faktor> <güte> : ganze Oberfläche als eine Szene, Maße in Bildpunkten 1366x768
import bpy,sys,math,random
from mathutils import Vector,noise
ziel,fak,sp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
P=lambda x,y:((x-683)/100,(384-y)/100)
def mat(n,farben,rau,met=0,koern=None,bump=.0,kante=.5,koernstaerke=.5,coat=0,glanz=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; L=t.links.new
    tc=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=koern or (2,2,2); ad=N('ShaderNodeVectorMath'); ad.operation='ADD'; mu=N('ShaderNodeVectorMath'); mu.operation='SCALE'; mu.inputs[0].default_value=(17,31,5); L(oi.outputs['Random'],mu.inputs['Scale']); L(tc.outputs['Object'],ad.inputs[0]); L(mu.outputs[0],ad.inputs[1]); L(ad.outputs[0],mp.inputs[0])
    no=N('ShaderNodeTexNoise'); no.inputs['Detail'].default_value=5; no.inputs['Scale'].default_value=1; no.inputs['Distortion'].default_value=.7; L(mp.outputs[0],no.inputs['Vector'])
    r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.28; e[1].position=.74; e[0].color=(*farben[0],1); e[1].color=(*farben[2],1); q=e.new(.5); q.color=(*farben[1],1); L(no.outputs[0],r.inputs[0])
    # helle, abgegriffene Kanten und dunkle Fugen wie von Hand gemalt
    be=N('ShaderNodeBevel'); be.samples=6; be.inputs['Radius'].default_value=.055; ge=N('ShaderNodeNewGeometry'); do=N('ShaderNodeVectorMath'); do.operation='DOT_PRODUCT'; L(be.outputs[0],do.inputs[0]); L(ge.outputs['Normal'],do.inputs[1]); mr=N('ShaderNodeMapRange'); mr.inputs[1].default_value=1; mr.inputs[2].default_value=.93; mr.inputs[3].default_value=0; mr.inputs[4].default_value=kante; L(do.outputs['Value'],mr.inputs[0])
    mk=N('ShaderNodeMix'); mk.data_type='RGBA'; L(mr.outputs[0],mk.inputs[0]); L(r.outputs[0],mk.inputs[6]); mk.inputs[7].default_value=(*farben[3],1)
    ao=N('ShaderNodeAmbientOcclusion'); ao.samples=8; ao.inputs['Distance'].default_value=.22; pw=N('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=1.5; L(ao.outputs['AO'],pw.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; L(pw.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(*[c*.22 for c in farben[0]],1); L(mk.outputs[2],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rau; b.inputs['Metallic'].default_value=met; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if bump: bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.05; L(no.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal'])
    if glanz: b.inputs['Emission Color'].default_value=(*glanz[0],1); b.inputs['Emission Strength'].default_value=glanz[1]
    return m
holz=mat('holz',((.080,.028,.011),(.155,.060,.022),(.235,.098,.036),(.50,.26,.10)),.52,0,(.55,7,3),.35,.55)
holzv=mat('holzv',((.115,.040,.014),(.235,.092,.030),(.36,.155,.052),(.72,.40,.16)),.52,0,(7,.55,3),.35,.55)
boden=mat('boden',((.040,.016,.008),(.080,.032,.014),(.125,.052,.022),(.24,.11,.045)),.6,0,(.5,6,3),.4,.45)
gold=mat('gold',((.62,.27,.035),(.90,.47,.085),(1.,.66,.19),(1.,.88,.50)),.30,.85,(3,3,3),.10,.75)
eisen=mat('eisen',((.030,.030,.036),(.060,.060,.072),(.10,.10,.12),(.30,.30,.34)),.42,.6,(4,4,4),.30,.6)
stein=mat('stein',((.12,.125,.165),(.21,.215,.27),(.30,.30,.36),(.62,.62,.68)),.62,0,(3,3,3),.35,.6)
perg=mat('perg',((.56,.36,.17),(.76,.55,.30),(.86,.68,.42),(.95,.82,.58)),.8,0,(1.6,1.6,1),.15,.4)
band=mat('band',((.60,.42,.22),(.80,.62,.38),(.88,.72,.48),(.98,.88,.68)),.7,0,(1.5,3,1),.10,.5)
bandh=mat('bandh',((.26,.15,.07),(.38,.23,.11),(.45,.28,.14),(.6,.42,.24)),.7,0,(1.5,3,1),.10,.4)
rot=mat('rot',((.17,.003,.003),(.33,.008,.005),(.46,.020,.008),(.8,.12,.04)),.36,0,(2,2,2),.08,.4,coat=1)
blau=mat('blau',((.02,.14,.42),(.045,.30,.72),(.12,.48,.90),(.62,.90,1.)),.22,0,(2,2,2),.08,.6,coat=1)
gruen=mat('gruen',((.02,.22,.05),(.05,.45,.10),(.15,.65,.18),(.6,1.,.5)),.2,0,(2,2,2),.05,.6,coat=1,glanz=((.1,.9,.2),.35))
mulde=mat('mulde',((.018,.008,.005),(.032,.014,.008),(.05,.022,.012),(.09,.04,.02)),.8,0,(3,3,3),.2,.2)
KL=dict(blau=((.03,.05,.16),(.06,.12,.36),(.12,.24,.60)),gruen=((.02,.07,.03),(.05,.17,.07),(.12,.32,.12)),rot=((.13,.025,.02),(.33,.065,.04),(.58,.15,.07)),lila=((.06,.025,.12),(.15,.06,.28),(.30,.14,.50)),braun=((.12,.05,.02),(.30,.14,.05),(.52,.28,.10)))
grund={k:mat('g'+k,(*v,v[2]),.9,0,(1.2,1.2,1),0,.0) for k,v in KL.items()}
def wackel(p,s): 
    return [(x+noise.noise(Vector((x*.021,y*.021,s)))*2.0,y+noise.noise(Vector((x*.021,y*.021,s+9)))*2.0) for x,y in p]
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
    global nr; nr+=1; cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(0,h/200-b/100); cu.bevel_depth=b/100; cu.offset=-b/100; cu.bevel_resolution=4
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
# ---- Tablett: eine Leiste, ein Boden, sonst nichts
for j in range(4): platte([rr(-30,590+j*48,1400,590+j*48+45,5)],0,8,3,boden)
platte([rr(-40,574,1406,597,9)],6,24,8,holz)
MX=[82,218,354,490,626]
for i,(x,k) in enumerate(zip(MX,('braun','gruen','lila','blau','rot'))):
    y=657; platte([el(x,y,58,70)],10,20,7,eisen); platte([el(x,y,56,68),el(x,y,50,62)[::-1]],26,12,3,gold); platte([el(x,y,52,64)],10,24,2,grund[k],0)
    f=lambda t,h:(x+t,730+(t/72)**2*6+h)
    platte([[f(-61+i*6.1,-14) for i in range(21)]+[f(61-i*6.1,14) for i in range(21)]],44,8,3,band,0)
    platte([el(x-42,606,20,20)],50,10,4,gold,0); platte([el(x-42,606,20,20),el(x-42,606,16,16)[::-1]],57,5,2,gold,0)
platte([el(790,646,38,38)],10,18,7,eisen); platte([el(790,646,34,34)],22,8,3,holz)
platte([el(790,722,25,25)],10,16,6,eisen); kugel(790,722,24,20,20,8,blau)
weiss=mat('weiss',((.75,.88,.95),(.88,.95,1),(.95,1,1),(1,1,1)),.35,0,(2,2,2),0,.2)
for a in range(3):
    t=math.radians(a*60+90); c,s_=math.cos(t),math.sin(t); rohr([(790-12*c,722-12*s_),(790,722),(790+12*c,722+12*s_)],1.6,33,weiss,False)
    for g in(-1,1):
        for w in(-1,1): u=t+w*.75; rohr([(790+g*7*c,722+g*7*s_),(790+g*(7*c+5*math.cos(u)),722+g*(7*s_+5*math.sin(u)))],1.2,33,weiss,False)
for j in range(2):
    for i in range(4):
        x,y=892+i*68,642+j*74; platte([el(x,y,29,32),el(x,y,25.5,28.5)[::-1]],7,6,2.5,gold if (i,j)==(0,0) else boden); platte([el(x,y,26.5,29.5)],7,3,.8,grund['rot'] if (i,j)==(0,0) else mulde,0)
X,Y=1257,672
platte([el(X,Y,84,84)],10,26,10,eisen); platte([el(X,Y,79,79),el(X,Y,69,69)[::-1]],32,14,5.5,gold); kugel(X,Y,30,70,70,20,rot)
# ---- oben: zwei schlichte Brettchen
platte([rr(10,-30,446,46,9)],6,18,7,holz); platte([rr(1010,-30,1356,46,9)],6,18,7,holz)
platte([[(172-11,11),(172,8),(172+11,11),(172+10,26),(172,37),(172-10,26)]],22,8,3.5,gruen,0)
platte([el(272,23,13,13)],20,9,3.5,gold,0); platte([el(272,23,13,13),el(272,23,9.5,9.5)[::-1]],27,4,1.7,gold,0)
platte([el(384,18,7,7)],20,8,3.5,stein,0); platte([[(372,37),(374,29),(379,26),(389,26),(394,29),(396,37)]],20,8,3.5,stein,0)
platte([[(1026,15),(1033,13),(1040,16),(1047,13),(1047,29),(1040,32),(1033,29),(1026,31)]],20,6,2,perg,0); rohr([(1030,26),(1035,21),(1039,25),(1044,19)],1.1,28,rot,False)
for q in(((1072,14),(1082,24)),((1092,14),(1082,24)),((1082,24),(1082,34))): rohr([q[0],((q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2),q[1]],2.3,26,band,False)
for k in(16.5,23.5,30.5): platte([rr(1318,k-1.9,1337,k+1.9,1.9)],22,6,1.5,band,0)
platte([rr(1108,7,1302,39,8)],21,3,1,mulde,0); platte([rr(1160,9,1206,37,6)],22,10,4,gold)
for k in(1129,1138): platte([rr(k-3,15,k+3,31,2)],24,6,1.8,band,0)
# ---- Zettel
platte([rr(14,66,232,238,5)],2,6,2.5,perg,3); niete(123,76,8,5,eisen)
for j in range(3): x,y=40,123+j*36; platte([el(x,y,16,16),el(x,y,13.5,13.5)[::-1]],7,6,2,gold,0); platte([el(x,y,14,14)],6,5,1,grund[('gruen','blau','braun')[j]],0)
# ---- Licht
def licht(p,g,en,c,z=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.size=g; l.energy=en; l.color=c; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector(z)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
so=bpy.data.lights.new('s','SUN'); so.energy=3.1; so.angle=.16; so.color=(1,.90,.74); o=bpy.data.objects.new('s',so); o.rotation_euler=(math.radians(-38),math.radians(-30),0); sc.collection.objects.link(o)
licht((0,7,6),7,420,(1,.86,.62)); licht((6,-6,4),5,190,(.60,.74,1)); licht((-7,-5,4),4,150,(1,.62,.32))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.36,.32,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=-.32; sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x,sc.render.resolution_y=int(1366*fak),int(768*fak); ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=13.66; co=bpy.data.objects.new('c',ca); co.location=(0,0,9); sc.collection.objects.link(co); sc.camera=co
if len(sys.argv)>4: a,b=map(float,sys.argv[4].split(',')); sc.render.use_border=True; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=0,1,1-b,1-a
sc.render.filepath=ziel; bpy.ops.render.render(write_still=True)
