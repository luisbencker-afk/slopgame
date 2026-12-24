# Fertige .blend klein ausgeben: python3 schluss.py <name> <Farbbild px> <Normalbild px>
import bpy,sys,numpy as np
n,f,q=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); bpy.ops.wm.open_mainfile(filepath=n+'.blend')
for k,p in(('farbe',f),('normal',q)):
    i=bpy.data.images[k]
    if i.size[0]!=p: i.scale(p,p)
    if k=='farbe': # Vertiefungen satter schwärzen
        a=np.empty(p*p*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(-1,4); a[:,:3]=a[:,:3]**1.35*.98; i.pixels.foreach_set(a.ravel()); i.update()
    i.pack()
if q<=64: # Mannschaft: Normalbild lohnt nicht
    for m in bpy.data.materials:
        if m.name.startswith('mini-'):
            for l in list(m.node_tree.nodes['Principled BSDF'].inputs['Normal'].links): m.node_tree.links.remove(l)
for o in bpy.data.meshes:
    while o.color_attributes: o.color_attributes.remove(o.color_attributes[0])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=n+'.glb',use_selection=True,export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=80,export_yup=True,export_vertex_color='NONE',export_force_sampling=True)
