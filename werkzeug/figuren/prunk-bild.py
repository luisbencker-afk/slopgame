# Bild eines Prunkstücks: python3 prunk-bild.py <ziel.webp> <px> <güte>. Eigene Lichter, enger Ausschnitt, gemalter Grund, alles in der Farbe des Stücks
import sys,os,math,colorsys
ziel,px,sp=sys.argv[1],int(sys.argv[2]),sys.argv[3]; NAME=os.environ['DING']; hier=os.path.dirname(os.path.abspath(__file__))
# Glutfarben (dunkel, mittel, hell), Gegenlicht, Neigung°, Drehung°, Ausschnitt (Breite, Mitte x, z)
import json; J=json.load(open('art.json')); farbe,nei,dreh,weite,mitte=J['art']
glut,gegen={'LAVA':(((.75,.03,.0),(1.,.20,.01),(1.,.62,.12)),(1.,.34,.08)),'BLUT':(((.35,.0,.004),(.85,.006,.012),(1.,.12,.06)),(1.,.05,.05)),'GIFT':(((.0,.16,.03),(.04,.72,.10),(.62,1.,.25)),(.14,1.,.28)),'PURPUR':(((.24,.0,.14),(.80,.01,.34),(1.,.34,.62)),(1.,.07,.42)),'BLITZ':(((.01,.07,.50),(.07,.34,1.),(.62,.90,1.)),(.10,.38,1.)),
 'GOLDGLUT':(((.62,.13,.0),(1.,.42,.02),(1.,.86,.36)),(1.,.52,.12)),'SEELE':(((.0,.16,.22),(.03,.62,.70),(.62,1.,.92)),(.08,.80,.90)),'AMETHYST':(((.12,.01,.42),(.38,.07,1.),(.80,.55,1.)),(.42,.12,1.)),'HEILIG':(((.70,.36,.06),(1.,.70,.22),(1.,.97,.78)),(1.,.78,.40)),'EIS':(((.03,.20,.52),(.18,.62,1.),(.86,.98,1.)),(.28,.70,1.)),'MOND':(((.12,.18,.44),(.42,.60,1.),(.93,.97,1.)),(.48,.64,1.)),'GRUEN':(((.03,.16,.0),(.22,.62,.04),(.85,1.,.35)),(.45,.90,.15)),'STURM':(((.0,.20,.20),(.08,.74,.62),(.80,1.,.92)),(.15,.90,.80)),'FINSTER':(((.16,.0,.30),(.55,.04,.80),(1.,.55,.95)),(.60,.10,.95))}[farbe]; t=open(hier+'/bild.py').read(); a=t.index('for i,cm in enumerate(cams)'); b=t.index('for k in D.files'); l=t.index('licht((-3.2'); w=t.index("w=bpy.data.worlds")
neu='''
M.update(klinge=mat('klinge',(.62,.63,.66),(.030,.030,.036),.24),obsidian=mat('obsidian',(.060,.056,.066),(.004,.004,.005),.30,.6),altgold=mat('altgold',(.62,.33,.085),(.014,.006,.002),.30),gebein=mat('gebein',(.36,.25,.14),(.012,.005,.002),.42,.0),augapfel=mat('augapfel',(.5,.1,.02),(.1,.0,.0),.08,.0),kern=mat('kern',(1,1,1),(1,1,1),.5,.0),schwarzholz=mat('schwarzholz',(.075,.050,.036),(.006,.004,.003),.50,.0),nachtstahl=mat('nachtstahl',(.15,.155,.19),(.006,.006,.009),.30),gold=mat('gold',(.86,.50,.13),(.030,.012,.003),.24),silberhell=mat('silberhell',(.70,.71,.74),(.035,.035,.042),.28),nachtblau=mat('nachtblau',(.030,.050,.14),(.003,.004,.010),.30,.6),purpurhaut=mat('purpurhaut',(.16,.012,.055),(.010,.001,.004),.42,.0),kristall=mat('kristall',tuple(.015+.42*v for v in glut[1]),tuple(.10*v for v in glut[0]),.07,.0))
M['eisglas']=mat('eisglas',(.34,.58,.80),(.006,.035,.10),.06,.0); M['purpurschuppe']=mat('purpurschuppe',(.085,.040,.15),(.004,.002,.009),.30,.2); M['mondstein']=mat('mondstein',(.62,.64,.70),(.05,.055,.075),.75,.0); M['schwarz']=mat('schwarz',(.004,.003,.006),(.001,.001,.002),.35,.0); M['eisfeder']=mat('eisfeder',(.42,.62,.80),(.02,.06,.14),.20,.35)
for n_,f_ in dict(tuchrot=(.200,.010,.008),tuchblau=(.022,.052,.165),tuchgruen=(.022,.085,.030),tuchviolett=(.070,.025,.125),tuchschwarz=(.026,.026,.032),tuchweiss=(.52,.50,.45),tuchgrau=(.20,.20,.215),tuchpurpur=(.150,.010,.045),tuchtuerkis=(.012,.115,.110),nachttuch=(.020,.028,.085),leichentuch=(.105,.125,.125),laub=(.050,.130,.025)).items(): M[n_]=mat(n_,f_,tuple(v*.06 for v in f_),.78,.0)
M['mauer']=mat('mauer',(.30,.28,.25),(.018,.016,.014),.85,.0); M['silbernacht']=mat('silbernacht',(.20,.23,.34),(.008,.010,.020),.24)
k_=M['kristall'].node_tree.nodes['Principled BSDF']; k_.inputs['Emission Color'].default_value=(*glut[1],1); k_.inputs['Emission Strength'].default_value=.10
'''
sys.argv=['bild',ziel,str(px),str(px),sp]; NS=globals(); exec(compile(t[:b]+neu+t[b:l]+t[w:a],'bild','exec'))
from mathutils import Matrix
def glueh(m,staerke,skala=2.2): # Glut mit Schlieren von dunkel nach hell
    n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); e=n.nodes.new('ShaderNodeEmission'); r=n.nodes.new('ShaderNodeValToRGB'); no=n.nodes.new('ShaderNodeTexNoise'); g=n.nodes.new('ShaderNodeTexCoord'); no.inputs['Scale'].default_value=skala; no.inputs['Detail'].default_value=5; no.inputs['Distortion'].default_value=1.2
    r.color_ramp.elements[0].position=.30; r.color_ramp.elements[1].position=.72; r.color_ramp.elements[0].color=(*glut[0],1); r.color_ramp.elements[1].color=(*glut[2],1); q=r.color_ramp.elements.new(.5); q.color=(*glut[1],1); L=n.links.new; L(g.outputs['Object'],no.inputs['Vector']); L(no.outputs[0],r.inputs[0]); L(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=staerke; L(e.outputs[0],o.inputs[0])
glueh(M['kern'],3.2)
if 'auge' in [o.name for o in sc.objects]: # Iris mit Schlitzpupille
    n=M['augapfel'].node_tree; p=n.nodes['Principled BSDF']; g=n.nodes.new('ShaderNodeTexCoord'); z=n.nodes.new('ShaderNodeSeparateXYZ'); L=n.links.new; L(g.outputs['Object'],z.inputs[0])
    def R_(op,x,y): 
        q=n.nodes.new('ShaderNodeMath'); q.operation=op
        for i,v in enumerate((x,y)):
            if isinstance(v,(int,float)): q.inputs[i].default_value=v
            else: L(v,q.inputs[i])
        return q.outputs[0]
    X=z.outputs[0]; Z=R_('SUBTRACT',z.outputs[2],.36); r=R_('SQRT',R_('ADD',R_('MULTIPLY',X,X),R_('MULTIPLY',Z,Z)),0); sl=R_('ADD',R_('MULTIPLY',R_('ABSOLUTE',X,0),1/.034),R_('POWER',R_('MULTIPLY',R_('ABSOLUTE',Z,0),1/.16),2)); no=n.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=16; L(g.outputs['Object'],no.inputs['Vector'])
    f=n.nodes.new('ShaderNodeValToRGB'); f.color_ramp.elements[0].color=(1,.62,.10,1); f.color_ramp.elements[1].color=(.02,.0,.0,1); f.color_ramp.elements[1].position=.98; q=f.color_ramp.elements.new(.55); q.color=(.80,.05,.01,1); L(R_('ADD',R_('MULTIPLY',r,4.6),R_('MULTIPLY',R_('SUBTRACT',no.outputs[0],.5),.45)),f.inputs[0]); mi=n.nodes.new('ShaderNodeMix'); mi.data_type='RGBA'; L(R_('LESS_THAN',sl,1),mi.inputs[0]); L(f.outputs[0],mi.inputs[6]); mi.inputs[7].default_value=(0,0,0,1); L(mi.outputs[2],p.inputs['Base Color']); L(mi.outputs[2],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1.3
for i,(x,y,z,r,*u) in enumerate(J['augen']): # u: Schädel steht neben der Mitte
    for q in(-1,1): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=((u[0] if u else 0)+q*x,y,z)); o=bpy.context.object; o.scale=(1.15,.8,.62); o.rotation_euler=(0,-q*.45,0); o.name=f'glutauge{i}{q}'; o.data.materials.append(M['kern'])
for o in sc.objects: # Rasterspuren aus den Distanzfeldern glätten
    if o.type=='MESH' and not o.name.startswith('glut') and o.data.materials[0].name in('kristall','eisglas'): o.data.polygons.foreach_set('use_smooth',np.zeros(len(o.data.polygons),bool)); m=o.modifiers.new('glatt','SMOOTH'); m.factor=.5; m.iterations=8
    elif o.type=='MESH' and not o.name.startswith('glut'): m=o.modifiers.new('glatt','SMOOTH'); m.factor=.5; m.iterations=5
O=[o for o in sc.objects if o.type=='MESH']; Mw=Matrix.Rotation(math.radians(nei),4,'Y')@Matrix.Rotation(math.radians(dreh),4,'Z')@Matrix.Translation((-mitte[0],0,-mitte[1]))
for o in O: o.matrix_world=Mw@o.matrix_world
def fl(p,gr,e,col,z=(0,0,0)): licht(p,gr,e,col,z)
fl((-3.4,-4.2,3.8),1.3,520,(1,.95,.88)); fl((3.6,-3.4,1.2),2.4,90,(.55,.70,1.)); fl((-1.4,3.4,3.2),2.2,900,gegen); fl((3.4,2.8,.6),2.0,760,gegen); fl((-3.4,2.0,-2.2),1.8,420,gegen); fl((.4,-4.4,-3.2),2.0,70,gegen)
w=sc.world; w.node_tree.nodes['Background'].inputs[0].default_value=(.030,.030,.040,1)
sc.render.film_transparent=True; sc.view_settings.exposure=.28; sc.render.threads=2; ca.lens=85; ca.type='PERSP'; ca.sensor_width=36; co.location=(0,-weite*85/36,0); co.rotation_euler=(math.radians(90),0,0)
sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=os.path.abspath('roh.png'); bpy.ops.render.render(write_still=True)
def flach(n,w): m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(w,w,w,1); t.links.new(e.outputs[0],t.nodes['Material Output'].inputs[0]); return m
an,aus=flach('an',1),flach('aus',0)
for o in O: o.data.materials[0]=an if o.data.materials[0].name=='kern' or o.name=='auge' else aus
sc.cycles.samples=6; sc.cycles.use_denoising=False; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.render.filepath=os.path.abspath('leucht.png'); bpy.ops.render.render(write_still=True)
# ---------- Grund, Glut, Funken ----------
from PIL import Image,ImageFilter
from scipy.ndimage import distance_transform_edt as tiefe,gaussian_filter as weich,zoom,map_coordinates as mc
a=np.asarray(Image.open('roh.png').convert('RGBA'),float)/255; lm=np.asarray(Image.open('leucht.png').convert('RGBA'),float)/255; lm=lm[...,0]*lm[...,3]; h=px; f=h/512; Z=np.random.RandomState(sum(map(ord,NAME))); A=a[...,3]; G=np.array(gegen)
yy,xx=np.mgrid[0:h,0:h]/h-.5; AX,AZ=(lambda v:(v.x/weite,-v.z/weite))(Mw@Vector((0,-.45,.36)))
def wolke(n,seed): R=np.random.RandomState(seed); return sum(np.clip(zoom(R.rand(k+3,k+3),(h/k),order=3)[:h,:h],0,1)*.55**i for i,k in enumerate((n,n*2,n*4,n*8)))/2.0
ang=np.arctan2(yy+.02,xx-.03); rr=np.hypot(xx-.03,yy+.02); W=wolke(3,5); W2=wolke(5,8); q=mc(W2,[(yy+.5+.10*(W-.5))*(h-1),(xx+.5+.14*(W2-.5))*(h-1)],order=1,mode='reflect')
st=np.interp(ang,np.linspace(-np.pi,np.pi,49),np.r_[(v:=Z.rand(48)),v[0]]); st=np.clip((st-.45)*2.2,0,1)
g=np.exp(-(rr/.36)**2)*(.35+1.1*np.clip(q-.32,0,1)*1.6)+.30*st*np.exp(-(rr/.42)**2)*np.clip(rr*5,0,1); BG=np.array([.020,.017,.022])+g[...,None]*G*.60+(g[...,None]**3)*.45*np.array(glut[2]); BG*=np.clip(1.12-(np.hypot(xx,yy)/.62)**3,.12,1)[...,None]
li=a[...,:3].mean(-1); u=np.clip((li-.34)/.52,0,1)*1.6+np.clip(tiefe(lm>.5)/(9*f),0,1)*1.5; u=np.clip(u+(weich(np.random.RandomState(2).rand(h,h),5*f)-.5)*6,0,3) # Glut neu einfärben, Blender bleicht helle Farben aus
g4=np.clip(np.array([np.array(glut[0])*.55,np.array(glut[0])*.8+np.array(glut[1])*.25,glut[1],np.array(glut[2])*.85+.15]),0,1)**.62; j=np.clip(u.astype(int),0,2); k=(u-j)[...,None]; nur=lm if 'auge' not in [o.name for o in O] else lm*(np.hypot(xx-AX,yy-AZ)>.105); a[...,:3]+=(g4[j]*(1-k)+g4[j+1]*k-a[...,:3])*np.clip(nur,0,1)[...,None]
bl=weich(lm,4*f)*.45+weich(lm,14*f)*.75+weich(lm,40*f)*.7; schatten=weich(A,10*f); BG*=(1-.35*schatten)[...,None]
c=BG*(1-A[...,None])+a[...,:3]*A[...,None]; c=1-(1-np.clip(c,0,1))*(1-np.clip(bl[...,None]*(np.array(glut[1])*.72+.05),0,.95))
fu=np.zeros((h,h)); 
for i in range(46):
    x,y=Z.uniform(.04,.96)*h,Z.uniform(.04,.96)*h; g_=Z.uniform(.8,2.6)*f; k=Z.uniform(-.5,.5); L_=Z.uniform(1.5,4.5); Y,X=np.ogrid[:h,:h]; u=(X-x)*math.cos(k)+(Y-y)*math.sin(k); v=-(X-x)*math.sin(k)+(Y-y)*math.cos(k); fu=np.maximum(fu,np.exp(-((u/g_)**2+(v/(g_*L_))**2))*Z.uniform(.35,1))
c=1-(1-np.clip(c,0,1))*(1-np.clip((fu[...,None]*np.array(glut[2])+weich(fu,5*f)[...,None]*G*1.6),0,1)); m=c.mean(-1,keepdims=True); c=np.clip(m+(c-m)*1.12,0,1); c=c*c*(3-2*c)*.45+c*.55
Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).resize((512,512) if '--gross' in sys.argv or px>=512 else (px,px),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,60,2)).save(ziel,quality=90)
