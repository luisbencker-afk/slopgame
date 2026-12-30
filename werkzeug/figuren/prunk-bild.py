# Bild eines Prunkstücks: python3 prunk-bild.py <ziel.webp> <px> <güte>. Eigene Lichter, enger Ausschnitt, gemalter Grund, alles in der Farbe des Stücks
import sys,os,math,colorsys
ziel,px,sp=sys.argv[1],int(sys.argv[2]),sys.argv[3]; NAME=os.environ['DING']; hier=os.path.dirname(os.path.abspath(__file__))
# Glutfarben (dunkel, mittel, hell), Gegenlicht, Neigung°, Drehung°, Ausschnitt (Breite, Mitte x, z)
ART={'a_beil~3':(((.75,.03,.0),(1.,.20,.01),(1.,.62,.12)),(1.,.34,.08),27,-17,3.45,(.16,1.93)),'a_saeufer~2':(((.35,.0,.004),(.85,.006,.012),(1.,.12,.06)),(1.,.05,.05),42,-15,3.30,(-.06,1.62))}[NAME]
glut,gegen,nei,dreh,weite,mitte=ART; t=open(hier+'/bild.py').read(); a=t.index('for i,cm in enumerate(cams)'); b=t.index('for k in D.files'); l=t.index('licht((-3.2'); w=t.index("w=bpy.data.worlds")
neu='''
M.update(klinge=mat('klinge',(.62,.63,.66),(.030,.030,.036),.24),obsidian=mat('obsidian',(.060,.056,.066),(.004,.004,.005),.30,.6),altgold=mat('altgold',(.62,.33,.085),(.014,.006,.002),.30),gebein=mat('gebein',(.36,.25,.14),(.012,.005,.002),.42,.0),augapfel=mat('augapfel',(.5,.1,.02),(.1,.0,.0),.08,.0),kern=mat('kern',(1,1,1),(1,1,1),.5,.0))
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
for i,(x,y,z) in enumerate(np.load('augen.npy')):
    for q in(-1,1): bpy.ops.mesh.primitive_uv_sphere_add(radius=.085,location=(q*x,y,z)); o=bpy.context.object; o.scale=(1.15,.8,.62); o.rotation_euler=(0,-q*.45,0); o.name=f'glutauge{i}{q}'; o.data.materials.append(M['kern'])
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
