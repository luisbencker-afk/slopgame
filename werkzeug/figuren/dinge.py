# Bild eines Ausrüstungsstücks: python3 dinge.py <ziel.png> <px> <güte> <neigung°>. Nutzt die Werkstoffe und Lichter aus bild.py, freigestellt
import sys,os,math
ziel,px,sp,nei=sys.argv[1],int(sys.argv[2]),sys.argv[3],float(sys.argv[4]); t=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bild.py')).read(); a=t.index('for i,cm in enumerate(cams)')
sys.argv=['bild',ziel,str(px),str(px),sp]; exec(compile(t[:a],'bild','exec'))
sc.render.film_transparent=True; sc.view_settings.exposure=-.15; sc.render.threads=2
import mathutils
O=[o for o in sc.objects if o.type=='MESH']; P=np.concatenate([np.array([v.co for v in o.data.vertices])[::7] for o in O]); m=(P.min(0)+P.max(0))/2
R=mathutils.Matrix.Rotation(math.radians(nei),4,'Y')@mathutils.Matrix.Rotation(math.radians(-14),4,'Z'); M_=mathutils.Matrix.Translation((0,0,1.4))@R@mathutils.Matrix.Translation(-Vector(m))
for o in O: o.matrix_world=M_
Q=(np.array(R)[:3,:3]@(P-m).T).T; Q-=(Q.min(0)+Q.max(0))/2; mitte=((np.array(R)[:3,:3]@(P-m).T).T.min(0)+(np.array(R)[:3,:3]@(P-m).T).T.max(0))/2
ca.type='ORTHO'; ca.ortho_scale=2.12*max(np.abs(Q[:,0]).max(),np.abs(Q[:,2]).max()); z=Vector((mitte[0],0,1.4+mitte[2])); co.location=z+Vector((0,-9,.0)); co.rotation_euler=(math.radians(90),0,0)
sc.render.filepath=ziel; sc.render.image_settings.color_mode='RGBA'; bpy.ops.render.render(write_still=True)
