# GLB nachträglich verkleinern: python3 klein.py <ein.glb> <aus.glb> <Farbe px> <Normal px>  (Ecken mit kleineren Zahlentypen, Bilder neu gepackt; braucht im Lader keinen Entpacker)
import sys,json,struct,io,numpy as np; from PIL import Image
ein,aus,fp,np_=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); b=open(ein,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
V,A=j['bufferViews'],j['accessors']; TY={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; K=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
def lies(a): v=V[a['bufferView']]; assert 'byteStride' not in v; return np.frombuffer(B,TY[a['componentType']],a['count']*K[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
D=[lies(a) for a in A]; attr={i:k for m in j['meshes'] for p in m['primitives'] for k,i in p['attributes'].items()}; idx={p['indices'] for m in j['meshes'] for p in m['primitives']}; out=bytearray(); nv=[]
def leg(x,**k):
    out.extend(b'\0'*(-len(out)%4)); nv.append(dict(buffer=0,byteOffset=len(out),byteLength=len(x),**k)); out.extend(x); return len(nv)-1
for i,(a,d) in enumerate(zip(A,D)):
    k=attr.get(i,''); a.pop('byteOffset',None); st={}; 
    if k=='NORMAL': d=np.c_[np.round(d*127),np.zeros(len(d))].astype('i1'); a.update(componentType=5120,normalized=True); st=dict(byteStride=4)
    elif k.startswith('WEIGHTS'): d=np.round(d/d.sum(1,keepdims=True)*255).astype('u1'); a.update(componentType=5121,normalized=True)
    elif k.startswith('JOINTS'): d=d.astype('u1'); a['componentType']=5121
    elif k.startswith('TEXCOORD') and d.min()>=0 and d.max()<=1: d=np.round(d*65535).astype('<u2'); a.update(componentType=5123,normalized=True)
    elif i in idx and d.max()<65535: d=d.astype('<u2'); a['componentType']=5123
    if k: a.pop('min',None) if k!='POSITION' else 0; a.pop('max',None) if k!='POSITION' else 0; st['target']=34962
    elif i in idx: st['target']=34963
    a['bufferView']=leg(d.tobytes(),**st)
for im in j['images']:
    v=V[im['bufferView']]; g=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'); no='normal' in im['name']; p=np_ if no else fp; g=g.resize((p,p),Image.LANCZOS) if g.width!=p else g; o=io.BytesIO(); g.save(o,'JPEG',quality=78 if no else 80,optimize=True,progressive=True); im['bufferView']=leg(o.getvalue())
j['bufferViews']=nv; out.extend(b'\0'*(-len(out)%4)); j['buffers']=[dict(byteLength=len(out))]
for q in('extensionsUsed','extensionsRequired'): j[q]=sorted(set(j.get(q,[]))|{'KHR_mesh_quantization'})
t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(aus,'wb').write(struct.pack('<III',0x46546C67,2,28+len(t)+len(out))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(out),0x004E4942)+bytes(out))
