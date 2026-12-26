# Hochaufgelöste Form -> Spielmodell: verkleinern, Farbe und Normalen backen, Knochen, Bewegungen, GLB
import bpy,numpy as np,sys,math,time
sys.argv=[sys.argv[0],'x','8','8','1']+sys.argv[1:]; ziel,netto,px=sys.argv[5],int(sys.argv[6]),int(sys.argv[7]); T0=time.time()
import os; HIER=os.path.dirname(os.path.abspath(__file__)); _k=os.path.join(HIER,'klassen',os.environ.get('FIGUR','schildwache')+'.py'); FIG={}
if os.path.exists(_k): # nur die Angaben für Blender lesen: AN, GEW, KNOCHEN, HIEB, KLEIN
    _s=open(_k).read(); exec(_s[_s.index('# --- BLENDER ---'):],FIG)
src=open(HIER+'/bild.py').read().replace('(.50,.50,.52)','(.36,.36,.385)').replace('(.52,.29,.13)','(.43,.23,.10)').replace('(.44,.13,.075)','(.38,.10,.055)').replace('(.050,.048,.052)','(.045,.028,.030)').split("def licht")[0].replace("if not k.endswith('|v'): continue","if not k.endswith('|v') or k[:-2]=='sockel': continue"); exec(src)
sc.render.engine='CYCLES'; sc.cycles.samples=4; sc.render.threads_mode='FIXED'; sc.render.threads=3
TRUPP=netto<8000
if TRUPP: # Mannschaft: Kleinkram weglassen, den man im Feld nicht sieht
    for n in FIG.get('KLEIN',('kette','bein','zier')):
        if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
hoch={o.name:o for o in sc.collection.objects}
gew=dict(helm=2.2,horn=1.5,tuch=1.2,brust=.8,guertel=.6,schnalle=.8,schurz=3.2,kette=.25,latz=.5,schulter=3.4,zier=.9,arm=.25,schiene=1.0,haende=1.3,stiefel=1.3,bein=.1,klinge=1.3,heft=1.1,schild=.7,beschlag=2.2,buckel=1.4,umhang=.7); gew.update(FIG.get('GEW',{})); G=sum(gew.get(o.name,.6) for o in sc.collection.objects)
tief={}
def aktiv(o,rest=()):
    bpy.ops.object.select_all(action='DESELECT'); [r.select_set(True) for r in rest]; o.select_set(True); bpy.context.view_layer.objects.active=o
def huelle(L): # SICHT in der Klasse: Innenseiten der Bleche und alles Verdeckte entfernen, damit Dreiecke und Bildfläche außen landen
    import bmesh; from mathutils import Vector; from mathutils.bvhtree import BVHTree
    P,F=[],[]
    for l in L.values(): k=len(P); P+=[v.co.copy() for v in l.data.vertices]; F+=[[k+i for i in p.vertices] for p in l.data.polygons]
    baum=BVHTree.FromPolygons(P,F); R=[]
    for i in range(72): z=1-2*(i+.5)/72; r=math.sqrt(1-z*z); R.append(Vector((r*math.cos(i*2.39996),r*math.sin(i*2.39996),z)))
    for n,l in L.items():
        bm=bmesh.new(); bm.from_mesh(l.data); bm.normal_update(); weg=[]
        for f in bm.faces:
            N=f.normal; M=f.calc_center_median()+N*.004
            if sum(1 for r in R if N.dot(r)>.12 and baum.ray_cast(M,r)[0] is None)<2: weg.append(f)
        w=set(weg); weg=[f for f in weg if all(g in w for e in f.edges for g in e.link_faces)] # ein Rand bleibt stehen
        bmesh.ops.delete(bm,geom=weg,context='FACES'); bm.to_mesh(l.data); bm.free()
VOR=FIG.get('SICHT') and not TRUPP
if VOR:
    vor={}
    for n,o in hoch.items():
        l=o.copy(); l.data=o.data.copy(); sc.collection.objects.link(l); m=l.modifiers.new('d','DECIMATE'); m.ratio=min(1,4*netto*gew.get(n,.6)/G/len(l.data.polygons)); aktiv(l); bpy.ops.object.modifier_apply(modifier='d'); vor[n]=l
    a=sum(len(l.data.polygons) for l in vor.values()); huelle(vor); print('sichtbar',sum(len(l.data.polygons) for l in vor.values()),'von',a,f'{time.time()-T0:.0f}s',flush=True)
for n,o in hoch.items():
    if VOR: o=vor[n]
    if not len(o.data.polygons): continue
    l=o.copy(); l.data=o.data.copy(); l.name=n+'_t'; sc.collection.objects.link(l); m=l.modifiers.new('d','DECIMATE'); m.ratio=min(1,netto*gew.get(n,.6)/G/len(l.data.polygons)); aktiv(l); bpy.ops.object.modifier_apply(modifier='d')
    if TRUPP: # lose Splitter entfernen, dann harte Kanten statt verschmierter Normalen
        import bmesh; bm=bmesh.new(); bm.from_mesh(l.data); bm.verts.ensure_lookup_table(); offen=set(bm.verts); weg=[]
        while offen:
            st=[offen.pop()]; ins=[st[0]]
            while st:
                for k in st.pop().link_edges:
                    for w in k.verts:
                        if w in offen: offen.discard(w); st.append(w); ins.append(w)
            q=np.array([v.co[:] for v in ins])
            if np.linalg.norm(np.ptp(q,axis=0))<.13: weg+=ins
        bmesh.ops.delete(bm,geom=weg,context='VERTS'); bm.to_mesh(l.data); bm.free(); aktiv(l); bpy.ops.object.shade_smooth_by_angle(angle=.75)
    tief[n]=l
if VOR:
    [bpy.data.objects.remove(o) for o in vor.values()]
    for n in [n for n in hoch if n not in tief]: print('ganz verdeckt:',n); bpy.data.objects.remove(hoch.pop(n))
print('Dreiecke',sum(len(l.data.polygons) for l in tief.values()),f'{time.time()-T0:.0f}s',flush=True)
# gemeinsames UV-Bild
aktiv(list(tief.values())[0],tief.values()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,margin=.0018); bpy.ops.object.mode_set(mode='OBJECT'); print('UV',f'{time.time()-T0:.0f}s',flush=True)
bi={k:bpy.data.images.new(k,px,px,float_buffer=False) for k in('farbe','normal')}; bi['normal'].colorspace_settings.name='Non-Color'
back=bpy.data.materials.new('back'); back.use_nodes=True; nt=back.node_tree; tn=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=tn
for l in tief.values(): l.data.materials.clear(); l.data.materials.append(back)
sc.render.bake.use_selected_to_active=True; sc.render.bake.use_clear=False; sc.render.bake.margin=6; sc.render.bake.cage_extrusion=.10 if TRUPP else .02; sc.render.bake.max_ray_distance=.22 if TRUPP else .05
def backen(art,bild):
    tn.image=bi[bild]; nt.nodes.active=tn
    for n in hoch:
        for m in hoch: hoch[m].hide_render=m!=n; tief[m].hide_render=m!=n
        aktiv(tief[n],[hoch[n]]); bpy.ops.object.bake(type=art)
    print(art,f'{time.time()-T0:.0f}s',flush=True)
sc.cycles.samples=1; backen('NORMAL','normal')
for m in M.values(): # Farbe samt Schwärzung als Licht ausgeben
    t=m.node_tree; b=t.nodes['Principled BSDF']; [setattr(q,'only_local',True) for q in t.nodes if q.bl_idname=='ShaderNodeAmbientOcclusion']; e=t.nodes.new('ShaderNodeEmission'); t.links.new(b.inputs['Base Color'].links[0].from_socket,e.inputs[0]); t.links.new(e.outputs[0],t.nodes['Material Output'].inputs[0])
sc.cycles.samples=2; backen('EMIT','farbe')
for k,b in bi.items(): b.filepath_raw=f'{ziel}-{k}.png'; b.file_format='PNG'; b.save(); b.pack()
# Werkstoffe: gleiches Bild, eigene Metall- und Rauheitswerte
W={}
for k,(met,rau) in dict(silber=(1,.36),bronze=(1,.36),kupfer=(1,.38),stoff=(0,.8),holz=(.2,.6),dunkel=(.9,.45),leder=(0,.6),fell=(0,.9),knochen=(0,.6),haut=(0,.6),rot=(0,.85),wappen=(0,.85),stroh=(0,.9),eiche=(0,.7),gruen=(0,.85),violett=(0,.85),blau=(0,.85),glas=(.2,.15),glut=(0,.4),eis=(.05,.22),licht=(0,.35),pelz=(0,.92),stein=(0,.88),moor=(0,.42),fels=(0,.85)).items():
    m=W[k]=bpy.data.materials.new('mini-'+k); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rau; f=t.nodes.new('ShaderNodeTexImage'); f.image=bi['farbe']; t.links.new(f.outputs[0],b.inputs['Base Color']); q=t.nodes.new('ShaderNodeTexImage'); q.image=bi['normal']; nm=t.nodes.new('ShaderNodeNormalMap'); t.links.new(q.outputs[0],nm.inputs['Color']); t.links.new(nm.outputs[0],b.inputs['Normal'])
# Knochen: starr, jedes Teil hängt an genau einem
ar=bpy.data.armatures.new('Skelett'); A=bpy.data.objects.new('Skelett',ar); sc.collection.objects.link(A); aktiv(A); bpy.ops.object.mode_set(mode='EDIT')
B=dict(huefte=((0,0,1.0),None),rumpf=((0,0,1.15),'huefte'),kopf=((0,0,1.9),'rumpf'),armR=((-.70,0,1.62),'rumpf'),handR=((-.98,-.30,1.10),'armR'),armL=((.70,0,1.62),'rumpf'),beinR=((-.24,0,.95),'huefte'),beinL=((.24,0,.95),'huefte'),mantel=((0,.36,1.82),'rumpf')); B.update(FIG.get('KNOCHEN',{}))
for n,(p,v) in B.items(): e=ar.edit_bones.new(n); e.head=p; e.tail=(p[0],p[1],p[2]+.2); e.parent=ar.edit_bones[v] if v else None
bpy.ops.object.mode_set(mode='OBJECT')
an=dict(helm='kopf',horn='kopf',tuch='rumpf',brust='rumpf',guertel='huefte',schnalle='huefte',schurz='huefte',kette='huefte',latz='huefte',schulter='rumpf',zier='rumpf',arm='arm',schiene='arm',haende='hand',stiefel='bein',bein='bein',klinge='handR',heft='handR',schild='armL',beschlag='armL',buckel='armL',umhang='mantel'); an.update(FIG.get('AN',{}))
for n,l in tief.items():
    l.data.materials.clear(); l.data.materials.append(W[str(D[n+'|m'])]); co=np.empty(len(l.data.vertices)*3); l.data.vertices.foreach_get('co',co); x=co[::3]; q=an[n]; R=np.nonzero(x<0)[0].tolist(); L=np.nonzero(x>=0)[0].tolist()
    z={'arm':(('armR',R),('armL',L)),'hand':(('handR',R),('armL',L)),'bein':(('beinR',R),('beinL',L))}.get(q,((q,R+L),))
    for b,i in z: l.vertex_groups.new(name=b).add(i,1,'REPLACE')
for o in hoch.values(): bpy.data.objects.remove(o)
aktiv(list(tief.values())[0],tief.values()); bpy.ops.object.join(); K=bpy.context.view_layer.objects.active; K.name='Schildwache'; K.hide_render=False; K.parent=A; mo=K.modifiers.new('a','ARMATURE'); mo.object=A
A.animation_data_create(); sc.render.fps=30
for b in A.pose.bones: b.rotation_mode='XYZ'
def clip(name,n,f): # Drehung in Grad um die Weltachsen (Knochen zeigen nach oben: lokal x=x, y=z, z=-y)
    a=bpy.data.actions.new(name); a.use_fake_user=True; A.animation_data.action=a
    for i in range(0,n+1,2):
        P=f(i/n)
        for b in A.pose.bones:
            (rx,ry,rz),(px,py,pz)=(tuple(P.get(b.name,((0,0,0),(0,0,0)))[0]),tuple(P.get(b.name,((0,0,0),(0,0,0)))[1])); b.rotation_euler=[math.radians(v) for v in(rx,rz,-ry)]; b.location=(px,pz,-py); b.keyframe_insert('rotation_euler',frame=i); b.keyframe_insert('location',frame=i)
    tr=A.animation_data.nla_tracks.new(); tr.name=name; st=tr.strips.new(name,0,a); st.name=name; A.animation_data.action=None; tr.mute=True
S=math.sin; tau=2*math.pi; o3=(0,0,0)
def e(a,b,t): t=min(1,max(0,(t-a)/(b-a))); return t*t*(3-2*t)
if 1: FIG.update(e=e,math=math,S=S,tau=tau,o3=o3)
clip('Stehen',72,lambda t:{'rumpf':((1.2*S(tau*t),0,1.0*S(tau*t)),(0,0,.010*S(tau*t))),'kopf':((-1*S(tau*t),0,4*S(tau*t+1)),o3),'armR':((2.5*S(tau*t+.6),0,0),o3),'armL':((1.8*S(tau*t+.3),0,0),o3),'mantel':((2+2*S(tau*t),0,0),o3)})
clip('Laufen',30,lambda t:{'huefte':((4,3.5*S(tau*t),5*S(tau*t)),(0,0,.045*abs(S(tau*t)))),'rumpf':((3,-3*S(tau*t),-9*S(tau*t)),o3),'kopf':((-5,0,5*S(tau*t)),o3),'beinR':((21*S(tau*t),0,0),(0,0,.05*max(0,math.cos(tau*t)))),'beinL':((-21*S(tau*t),0,0),(0,0,.05*max(0,-math.cos(tau*t)))),'armR':((-14*S(tau*t),0,0),o3),'armL':((8*S(tau*t),0,0),o3),'mantel':((10+5*S(2*tau*t),0,0),o3)})
def hieb(t): # Ausholen, Schlag, zurück
    a=e(0,.32,t)-e(.32,.50,t); s_=e(.32,.50,t)-e(.68,1,t); return {'huefte':((0,0,14*a-16*s_),(0,-.10*s_,-.03*s_)),'rumpf':((-9*a+15*s_,0,12*a-18*s_),o3),'kopf':((5*a-8*s_,0,-16*a+18*s_),o3),'armR':((-62*a+30*s_,0,-8*a),o3),'handR':((-22*a+74*s_,0,0),o3),'armL':((-6*a+8*s_,0,-6*a),o3),'beinR':((-10*a+12*s_,0,0),o3),'beinL':((6*a-12*s_,0,0),o3),'mantel':((4+12*s_,0,0),o3)}
clip('Angriff',30,FIG.get('HIEB',hieb))
for _n,(_l,_f) in FIG.get('CLIPS',{}).items(): # eigene Bewegungen, z. B. für Tiere
    for _t in [t for t in A.animation_data.nla_tracks if t.name==_n]: A.animation_data.nla_tracks.remove(_t)
    if _n in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[_n])
    clip(_n,_l,_f)
K.data.validate(); aktiv(K,[A]); bpy.ops.wm.save_as_mainfile(filepath=ziel+'.blend')
bpy.ops.export_scene.gltf(filepath=ziel+'.glb',use_selection=True,export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=86,export_yup=True,export_vertex_color='NONE',export_force_sampling=True,export_tangents=False)
print('fertig',f'{time.time()-T0:.0f}s',flush=True)
