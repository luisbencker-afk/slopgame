# Feldfassungen (Hauptmann, Mannschaft, Ferne): Platten verschmelzen, Verdecktes weg, verkleinern, Farbe in die Ecken
# python3 feld.py <ziel> <Dreiecke> <Raster>     z. B. feld.py $PWD/schildwache-trupp 2900 .024
import sys,os; ziel,netto,ras=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); LOS=set(sys.argv[4].split(',')) if len(sys.argv)>4 else set()
import bpy,bmesh,numpy as np,math; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree
D=np.load('teile.npz'); HIER=os.path.dirname(os.path.abspath(__file__)); src=open(HIER+'/spiel.py').read(); FIG={}; _k=os.path.join(HIER,'klassen',os.environ.get('FIGUR','schildwache')+'.py')
if os.path.exists(_k): _s=open(_k).read(); exec(_s[_s.index('# --- BLENDER ---'):],FIG)
ns={'FIG':FIG}
exec(src[src.index('an=dict('):].split('\n')[0],ns); an=ns['an']
TB=int(sys.argv[5]) if len(sys.argv)>5 else 512
arg=sys.argv; sys.argv=[arg[0],'x','8','8','1']; i=sp0=src.index("src=open(HIER+'/bild.py')"); exec(src[i:src.index('\n',i)]); sys.argv=arg; src=open(HIER+'/spiel.py').read() # Vorbild mit Werkstoffen
HOCH={o.name:o for o in sc.collection.objects}
for o in HOCH.values(): o.data.flip_normals() # form.py liefert die Flächen nach innen gedreht
def aktiv(o,rest=()):
    bpy.ops.object.select_all(action='DESELECT'); [r.select_set(True) for r in rest]; o.select_set(True); bpy.context.view_layer.objects.active=o
def knochen(n,x):
    q=an[n]; return {'arm':('armR','armL'),'hand':('handR','armL'),'bein':('beinR','beinL')}.get(q,(q,q))[int(x>=0)]
G={}; ALLE=[k[:-2] for k in D.files if k.endswith('|v') and k[:-2] not in {'sockel'}|LOS]
for n in ALLE:
    v,t,m,a=D[n+'|v'],D[n+'|t'],str(D[n+'|m']),D[n+'|a']; seite=v[t].mean(1)[:,0]>=0
    for s in(0,1):
        k=(m,knochen(n,1 if s else -1)); f=t[seite==bool(s)]
        if len(f): G.setdefault(k,[]).append((v,f,a,n))
teile=[]
for (m,b),L in G.items():
    V=[];F=[];A=[];o=0
    for v,f,a,n in L:
        u,i=np.unique(f,return_inverse=True); V.append(v[u]); A.append(a[u]); F.append(i.reshape(-1,3)+o); o+=len(u)
    V,F,A=map(np.concatenate,(V,F,A)); me=bpy.data.meshes.new(m+b); me.from_pydata(V.tolist(),[],F.tolist()); ob=bpy.data.objects.new(m+'|'+b,me); sc.collection.objects.link(ob); aktiv(ob)
    d=ob.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=ras; d.adaptivity=0; e=ob.modifiers.new('s','SMOOTH'); e.factor=.5; e.iterations=2; bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
    c=np.empty(len(ob.data.vertices)*3,np.float32); ob.data.vertices.foreach_get('co',c); no=np.array([w.normal[:] for w in ob.data.vertices],np.float32); c=c.reshape(-1,3)+no*ras*.30; ob.data.vertices.foreach_set('co',c.ravel()); teile.append((ob,m,b,V,A))
# Was von keiner Richtung zu sehen ist, fliegt raus
vs=[];fs=[];o=0
for ob,*_ in teile:
    p=ob.data.polygons; vs+=[w.co[:] for w in ob.data.vertices]; fs+=[[i+o for i in q.vertices] for q in p]; o+=len(ob.data.vertices)
T=BVHTree.FromPolygons(vs,fs); n=40; ri=[Vector((math.cos(i*2.39996)*math.sqrt(1-z*z),math.sin(i*2.39996)*math.sqrt(1-z*z),z)) for i in range(n) for z in[1-1.55*(i+.5)/n]]
for ob,*_ in teile:
    bm=bmesh.new(); bm.from_mesh(ob.data); weg=[]
    for f in bm.faces:
        c=f.calc_center_median()+f.normal*.006; frei=0
        for r in ri:
            if r.dot(f.normal)>.12 and T.ray_cast(c,r)[0] is None: frei+=1; break
        if not frei: weg.append(f)
    bmesh.ops.delete(bm,geom=weg,context='FACES'); offen=set(bm.verts); klein=[] # lose Splitter auch
    while offen:
        st=[offen.pop()]; ins=[st[0]]
        while st:
            for k in st.pop().link_edges:
                for w in k.verts:
                    if w in offen: offen.discard(w); st.append(w); ins.append(w)
        if np.linalg.norm(np.ptp(np.array([v.co[:] for v in ins]),axis=0))<ras*6: klein+=ins
    bmesh.ops.delete(bm,geom=klein,context='VERTS'); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(ob.data); bm.free()
teile=[t for t in teile if len(t[0].data.polygons)>30]
def flaeche(o): return sum(p.area for p in o.data.polygons)
GEW=dict(kopf=1.5,rumpf=1.2,handR=1.5,armL=1.1,huefte=.95,mantel=.45); fl=[flaeche(t[0])*GEW.get(t[2],1) for t in teile]; S=sum(fl); fertig=[]
for (ob,m,b,V,A),w in zip(teile,fl):
    aktiv(ob); d=ob.modifiers.new('d','DECIMATE'); d.ratio=min(1,max(12,netto*.985*w/S)/len(ob.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    ob.vertex_groups.new(name=b).add(list(range(len(ob.data.vertices))),1,'REPLACE'); aktiv(ob); bpy.ops.object.shade_smooth_by_angle(angle=.9); fertig.append(ob); ob['m']=m; ob['q']=','.join(sorted({x[3] for x in G[(m,b)]}))
for o in [o for o in fertig if len(o.data.polygons)<4]: fertig.remove(o); bpy.data.objects.remove(o)
print('Dreiecke',sum(len(o.data.polygons) for o in fertig),flush=True)
aktiv(fertig[0],fertig); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2,island_margin=.003); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; sc.render.threads_mode='FIXED'; sc.render.threads=3; X=TB*2 if TB<1024 else TB
bi={k:bpy.data.images.new(k,X,X) for k in('farbe','normal')}; bi['normal'].colorspace_settings.name='Non-Color'
back=bpy.data.materials.new('back'); back.use_nodes=True; nt=back.node_tree; tn=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=tn

for l in fertig: l.data.materials.clear(); l.data.materials.append(back)
q=sc.render.bake; q.use_selected_to_active=True; q.use_clear=False; q.margin=8; q.cage_extrusion=ras*2.2; q.max_ray_distance=ras*5
def backen(art,bild):
    tn.image=bi[bild]; nt.nodes.active=tn
    for l in fertig:
        d=l['q'].split(',')
        for n,h in HOCH.items(): h.hide_render=n not in d
        for z in fertig: z.hide_render=z is not l
        aktiv(l,[HOCH[n] for n in l['q'].split(',')]); bpy.ops.object.bake(type=art)
sc.cycles.samples=1; backen('NORMAL','normal')
for m in M.values(): # Farbe samt Schwärzung als Licht ausgeben
    t=m.node_tree; b=t.nodes['Principled BSDF']; [setattr(q,'only_local',True) for q in t.nodes if q.bl_idname=='ShaderNodeAmbientOcclusion']; e=t.nodes.new('ShaderNodeEmission'); t.links.new(b.inputs['Base Color'].links[0].from_socket,e.inputs[0]); t.links.new(e.outputs[0],t.nodes['Material Output'].inputs[0])
sc.cycles.samples=2; backen('EMIT','farbe')
for k,b in bi.items():
    b.scale(TB,TB); a=np.empty(TB*TB*4,np.float32); b.pixels.foreach_get(a); a=a.reshape(-1,4)
    if k=='farbe': a[:,:3]=a[:,:3]**1.35*.98
    b.pixels.foreach_set(a.ravel()); b.update(); b.filepath_raw=f'{ziel}-{k}.png'; b.file_format='PNG'; b.save(); b.pack()
W={}
for k,(met,rau) in dict(silber=(1,.36),bronze=(1,.36),kupfer=(1,.38),stoff=(0,.8),holz=(.2,.6),dunkel=(.9,.45),leder=(0,.6),fell=(0,.9),knochen=(0,.6),haut=(0,.6),rot=(0,.85),wappen=(0,.85),stroh=(0,.9),eiche=(0,.7),gruen=(0,.85),violett=(0,.85),blau=(0,.85),glas=(.2,.15),glut=(0,.4),eis=(.05,.22),licht=(0,.35),pelz=(0,.92),stein=(0,.88),moor=(0,.42),fels=(0,.85)).items():
    m=W[k]=bpy.data.materials.new('mini-'+k); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rau; f=t.nodes.new('ShaderNodeTexImage'); f.image=bi['farbe']; t.links.new(f.outputs[0],b.inputs['Base Color']); q=t.nodes.new('ShaderNodeTexImage'); q.image=bi['normal']; nm=t.nodes.new('ShaderNodeNormalMap'); t.links.new(q.outputs[0],nm.inputs['Color']); t.links.new(nm.outputs[0],b.inputs['Normal'])

for l in fertig: l.data.materials.clear(); l.data.materials.append(W[l['m']])
for o in HOCH.values(): bpy.data.objects.remove(o)
aktiv(fertig[0],fertig); bpy.ops.object.join(); K=bpy.context.view_layer.objects.active; K.hide_render=False
# Skelett und Bewegungen aus spiel.py
sk=src[src.index("ar=bpy.data.armatures"):src.index("an=dict(")]; exec(sk); K.parent=A; mo=K.modifiers.new('a','ARMATURE'); mo.object=A
exec(src[src.index("A.animation_data_create()"):src.index("K.data.validate()")]); aktiv(K,[A])
bpy.ops.export_scene.gltf(filepath=ziel+'.glb',use_selection=True,export_format='GLB',export_animation_mode='NLA_TRACKS',export_yup=True,export_vertex_color='NONE',export_force_sampling=True,export_image_format='JPEG',export_jpeg_quality=84)
print('fertig')
