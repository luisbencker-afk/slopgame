import bpy,numpy as np,sys,math
from mathutils import Vector
out,W,H,sp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); cams=sys.argv[5:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; D=np.load('teile.npz')
def mat(n,hell,dunkel,rau,met=1,rd=.25):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; g=t.nodes.new('ShaderNodeNewGeometry'); r=t.nodes.new('ShaderNodeValToRGB'); ao=t.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.10; ao.samples=6; mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'
    at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='patina'; se=t.nodes.new('ShaderNodeSeparateColor'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=9; no.inputs['Detail'].default_value=8
    def rech(op,x,y,c=None):
        q=t.nodes.new('ShaderNodeMath'); q.operation=op
        for i,w in enumerate((x,y,c)):
            if w is None: continue
            if isinstance(w,(int,float)): q.inputs[i].default_value=w
            else: t.links.new(w,q.inputs[i])
        return q.outputs[0]
    L=t.links.new; L(at.outputs['Color'],se.inputs[0]); wert=rech('MULTIPLY',se.outputs[0],rech('MULTIPLY_ADD',no.outputs[0],.55,.32)); wert=rech('MULTIPLY_ADD',se.outputs[1],.55,wert); L(wert,r.inputs[0]); r.color_ramp.elements[0].position=.16; r.color_ramp.elements[1].position=.95; r.color_ramp.elements[0].color=(*dunkel,1); r.color_ramp.elements[1].color=(*hell,1); L(r.outputs[0],b.inputs['Base Color']); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rau; return m
M=dict(silber=mat('silber',(.50,.50,.52),(.006,.006,.007),.33),bronze=mat('bronze',(.52,.29,.13),(.010,.006,.003),.34),kupfer=mat('kupfer',(.44,.13,.075),(.010,.003,.002),.36),stoff=mat('stoff',(.050,.048,.052),(.004,.004,.005),.55,.35),holz=mat('holz',(.085,.080,.078),(.006,.005,.005),.45,.1),fels=mat('fels',(.10,.095,.09),(.006,.006,.006),.75,.0),dunkel=mat('dunkel',(.13,.13,.14),(.008,.008,.009),.42),
 wappen=mat('wappen',(.46,.44,.42),(.030,.028,.028),.80,.0),leder=mat('leder',(.085,.040,.020),(.005,.0025,.0015),.55,.0),fell=mat('fell',(.105,.070,.045),(.006,.004,.002),.85,.0),knochen=mat('knochen',(.36,.27,.165),(.012,.006,.002),.55,.0),haut=mat('haut',(.21,.115,.080),(.012,.004,.003),.55,.0),rot=mat('rot',(.130,.011,.008),(.008,.001,.001),.80,.0),stroh=mat('stroh',(.17,.115,.052),(.007,.004,.0015),.85,.0),eiche=mat('eiche',(.115,.062,.032),(.005,.0025,.001),.65,.0),glas=mat('glas',(.045,.11,.075),(.002,.005,.004),.12,.2),gruen=mat('gruen',(.045,.075,.030),(.003,.005,.002),.80,.0),violett=mat('violett',(.070,.045,.095),(.004,.003,.006),.80,.0),blau=mat('blau',(.030,.055,.115),(.002,.003,.007),.80,.0),eis=mat('eis',(.27,.42,.54),(.004,.016,.034),.16,.0),licht=mat('licht',(.62,.90,1.0),(.16,.40,.62),.30,.0),pelz=mat('pelz',(.22,.215,.215),(.010,.010,.012),.90,.0),stein=mat('stein',(.135,.125,.106),(.006,.0055,.005),.85,.0),moor=mat('moor',(.080,.074,.043),(.004,.004,.002),.50,.0),glut=mat('glut',(1.0,.23,.012),(.42,.045,.002),.35,.0))
for k in D.files:
    if not k.endswith('|v'): continue
    n=k[:-2]; me=bpy.data.meshes.new(n); v,t=D[k],D[n+'|t']; me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(len(t)*3); me.loops.foreach_set('vertex_index',t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start',np.arange(0,len(t)*3,3)); me.update(); pa=me.color_attributes.new('patina','FLOAT_COLOR','POINT'); c4=np.ones((len(v),4),np.float32); c4[:,:2]=D[n+'|a']; pa.data.foreach_set('color',c4.ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(t),bool)); me.validate(); o=bpy.data.objects.new(n,me); me.materials.append(M[str(D[n+'|m'])]); sc.collection.objects.link(o)
def licht(p,sz,e,col,ziel=(0,0,1.4)):
    l=bpy.data.lights.new('l','AREA'); l.size=sz; l.energy=e; l.color=col; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector(ziel)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
licht((-2.6,-3.8,4.8),1.8,640,(1,.93,.80)); licht((3.4,-3.0,2.6),1.6,260,(1,.80,.62)); licht((2.8,3.0,3.8),1.2,900,(1,.78,.42)); licht((-3.0,2.6,3.2),1.2,620,(.55,.75,1)); licht((0,-4.6,1.0),2.2,220,(1,.88,.74),(0,0,1.2))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.010,.010,.012,1)
sc.render.engine='CYCLES'; sc.cycles.samples=sp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.threads_mode='FIXED'; sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; sc.render.threads=2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'; sc.view_settings.exposure=1.0
sc.render.resolution_x,sc.render.resolution_y=W,H; ca=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',ca); sc.collection.objects.link(co); sc.camera=co; ca.lens=70
for i,cm in enumerate(cams):
    az,el,dist,zz=map(float,cm.split(',')); a=math.radians(az); e=math.radians(el); z=Vector((0,0,zz)); co.location=z+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist; co.rotation_euler=(z-co.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{out}{i}.png'; bpy.ops.render.render(write_still=True)
