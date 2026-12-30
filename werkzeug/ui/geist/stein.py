# stein.py tafel|siegel|fassung <px> <güte>: Runenstein als Relief, einmal dunkel, einmal mit glühenden Runen
import bpy,sys,math,numpy as np
from mathutils import Vector
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as G, zoom, distance_transform_edt as E
art,px,sp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); rng=np.random.default_rng({'tafel':4,'siegel':7,'fassung':9}[art])
W,H={'tafel':(3.,4.2),'siegel':(4.,4.),'fassung':(2.,2.)}[art]; Q=200; nx,ny=int(W*Q),int(H*Q)
Y,X=np.mgrid[0:ny,0:nx]; X=(X/Q-W/2); Y=(H/2-Y/Q)
def rausch(s): 
    n=np.zeros((ny,nx)); a=1
    for o in range(5):
        k=max(2,int(s*2**o)); g=rng.standard_normal((int(k*ny/nx)+3,k+3)); z=zoom(g,(ny/(g.shape[0]-1),nx/(g.shape[1]-1)),order=3)[:ny,:nx]; n+=a*np.pad(z,((0,ny-z.shape[0]),(0,nx-z.shape[1])),'edge'); a*=.5
    return n/1.6
R=[[(0,0,0,1),(0,1,.5,.75),(0,.72,.5,.47)],[(0,0,0,1),(0,1,.55,.7),(.55,.7,.55,0)],[(0,0,0,1),(0,.8,.5,.55),(.5,.55,0,.3)],[(.25,0,.25,1),(.25,.65,.6,1),(.25,.65,-.1,1)],[(0,0,0,1),(0,1,.45,.78),(.45,.78,0,.55),(0,.55,.5,0)],[(0,.0,.5,1),(0,1,.5,0)],[(0,0,0,1),(.5,0,.5,1),(0,.7,.5,.4)],[(.25,0,.25,1),(0,.35,.5,.65)],[(.5,1,0,.72),(0,.72,.5,.38),(.5,.38,0,0)],[(.25,0,.25,1),(.25,1,-.05,.68),(.25,1,.55,.68)],[(0,0,0,1),(.5,0,.5,1),(0,1,.5,.6),(.5,1,0,.6)],[(.25,1,.6,.68),(.6,.68,.25,.4),(.25,.4,-.1,.68),(-.1,.68,.25,1),(.25,.4,.55,0),(.25,.4,-.05,0)]]
ss=2; im=Image.new('L',(nx*ss,ny*ss)); dr=ImageDraw.Draw(im)
def P(x,y): return ((x+W/2)*Q*ss,(H/2-y)*Q*ss)
def rune(i,cx,cy,g,w,dreh=0):
    c,s=math.cos(dreh),math.sin(dreh)
    for a,b,d,e in R[i%len(R)]:
        p=[((u-.25)*g*.9,(v-.5)*g) for u,v in((a,b),(d,e))]; p=[P(cx+u*c-v*s,cy+u*s+v*c) for u,v in p]; dr.line(p,fill=255,width=int(w*Q*ss)); [dr.ellipse((q[0]-w*Q*ss/2,q[1]-w*Q*ss/2,q[0]+w*Q*ss/2,q[1]+w*Q*ss/2),fill=255) for q in p]
def ring(r,w): a,b=P(-r,r),P(r,-r); dr.ellipse((*a,*b),outline=255,width=int(w*Q*ss))
n1,n2=rausch(3),rausch(14); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
if art=='tafel':
    def form(b,u,o): # Stein mit Spitzbogen
        d=np.maximum(np.abs(X)-b,-(Y-u)); k=o-1.15*b; bog=np.hypot(np.abs(X)+b*.55,Y-k)-b*1.55; return np.where(Y>k,np.maximum(bog,-(Y-u)),d)
    aus=form(1.30,-1.98,1.72)+n1*.028+np.abs(n2)*.018; nis=form(.86,-1.28,1.42)
    for i,x in enumerate((-.56,-.28,0,.28,.56)): rune((0,9,4,11,1)[i],x,-1.62,.22,.024)
    linie=np.zeros_like(X,bool)
elif art=='siegel':
    r=np.hypot(X,Y); a=np.arctan2(Y,X); aus=r-1.88+n1*.022+np.abs(n2)*.02; nis=r-1.10
    for i in range(16): t=math.pi/2-i*math.tau/16; rune(i*5+i//4,1.48*math.cos(t),1.48*math.sin(t),.24,.024,t-math.pi/2)
    linie=np.abs(r-1.70)<.007
else:
    r=np.hypot(X,Y); aus=r-.93+n1*.02+np.abs(n2)*.015; nis=r-.64; linie=np.zeros_like(X,bool)
    for i in range(8): t=i*math.tau/8; rune(i*5+2,.80*math.cos(t),.80*math.sin(t),.13,.02,t-math.pi/2)
ru=np.maximum(np.asarray(im.resize((nx,ny),3),float)/255,linie.astype(float)); ru=G(ru*sm(-1.15,-.25,rausch(6)),1.0)
riss=np.abs(rausch(2.2)); riss=(1-sm(0,.030,riss))*(sm(.2,.9,rausch(2)))
z=.26*(1-np.exp(-np.clip(-aus,0,9)/.085))+.028*n1+.022*n2+.010*rausch(45)
z-=.17*(1-sm(-.05,.015,nis))-.05*np.exp(-((nis-.10)/.055)**2); z-=.050*sm(.15,.75,ru); z-=.045*riss*(nis>.03)
mask=aus<.03; idx=-np.ones(ny*nx,int); idx[mask.ravel()]=np.arange(mask.sum()); m=mask[:-1,:-1]&mask[1:,:-1]&mask[:-1,1:]&mask[1:,1:]; j=np.flatnonzero(np.pad(m,((0,1),(0,1))).ravel()); F=idx[np.stack([j,j+nx,j+nx+1,j+1],1)]
V=np.stack([X[mask],Y[mask],z[mask]],1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; me=bpy.data.meshes.new('s'); me.from_pydata([],[],[]); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(len(F)*4); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,len(F)*4,4)); me.update(); me.shade_smooth()
kante=np.clip((z-G(z,7))*22,-1,1); at=me.color_attributes.new('a','FLOAT_COLOR','POINT'); c=np.ones((len(V),4),np.float32); c[:,0]=sm(.2,.8,ru)[mask]; c[:,1]=(kante*.5+.5)[mask]; c[:,2]=(1-sm(-.02,.02,nis))[mask]; at.data.foreach_set('color',c.ravel())
o=bpy.data.objects.new('s',me); sc.collection.objects.link(o); ma=bpy.data.materials.new('m'); ma.use_nodes=True; t=ma.node_tree; b=t.nodes['Principled BSDF']; L=t.links.new; me.materials.append(ma)
A=t.nodes.new('ShaderNodeAttribute'); A.attribute_name='a'; se=t.nodes.new('ShaderNodeSeparateColor'); L(A.outputs['Color'],se.inputs[0]); r_=t.nodes.new('ShaderNodeValToRGB'); e=r_.color_ramp.elements; e[0].position=.25; e[0].color=(.006,.007,.010,1); e[1].position=.95; e[1].color=(.30,.29,.29,1); q=e.new(.52); q.color=(.036,.036,.040,1); L(se.outputs[1],r_.inputs[0])
mi=t.nodes.new('ShaderNodeMix'); mi.data_type='RGBA'; L(se.outputs[2],mi.inputs[0]); L(r_.outputs[0],mi.inputs[6]); mi.inputs[7].default_value=(.004,.007,.010,1); L(mi.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.48
mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L(se.outputs[0],mu.inputs[0]); L(mu.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(.05,.85,.62,1)
def licht(p,g,en,col):
    l=bpy.data.lights.new('l','AREA'); l.size=g; l.energy=en; l.color=col; k=bpy.data.objects.new('l',l); k.location=p; k.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(k)
licht((-2.6,3.6,2.2),1.2,210,(1,.93,.82)); licht((3.4,-1.0,1.5),1.2,60,(.45,.75,1)); licht((0,-3.6,1.2),1.6,34,(.4,1,.85))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.012,.013,.016,1)
sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.render.threads_mode='FIXED'; sc.render.threads=3; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.5; sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x,sc.render.resolution_y=int(W*px),int(H*px); ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=max(W,H); co=bpy.data.objects.new('c',ca); co.location=(0,0,6); sc.collection.objects.link(co); sc.camera=co
for n,s in(('kalt',.0),('glut',9.)): mu.inputs[1].default_value=s; sc.render.filepath=f'{sys.argv[4]}/{art}-{n}.png'; bpy.ops.render.render(write_still=True)
