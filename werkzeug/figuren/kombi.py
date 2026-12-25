# Fusion aus fertigen Klassenteilen zusammensetzen: python3 kombi.py <Ordner der Klassen> <Zielordner> <a+b>
# schreibt <Ziel>/teile.npz und klassen/fus_<a>_<b>.py (nur Knochen und Bewegungen). Danach wie jede Figur: FIGUR=fus_<a>_<b>
import sys,os,re,numpy as np
from fusionen import PLAN
HIER=os.path.dirname(os.path.abspath(__file__))
KOPF=dict(wache='helm horn',bogen='kapuze saum augen maske',assa='kopf augen maske haar ring',speer='helm augen kamm kammschiene bart',alch='haube kopfeisen maske linse',glocke='kopf augen bart korb',imker='hut hutreif schleier kopf augen',toten='maske augen hut',falle='baer geweih kopf haube augen',floete='kopf haar hut band augen feder',licht='visier haube augen')
RUECK=dict(wache='umhang',bogen='koecher feder umhang',assa='',speer='',alch='kessel reifen schlauch',glocke='glocke glockenzier joch beschlag',imker='korb waben honig',toten='sarg sargband',falle='rueckeneisen tuch',floete='ratten',licht='kerzen flammen')
WAFFE=dict(wache='arm schiene haende klinge heft schild beschlag buckel',bogen='aermel schiene haende spitzen sehne sehneU pfeil',assa='arm schiene haende klingen griffe',speer='aermel schiene haende schaft spiess wimpel schild beschlag',alch='aermel stulpen armreif handR flasche korb lunte kolben',glocke='aermel haende stiel kloeppel',imker='aermel handschuh fass feuer kette leiber streifen',toten='aermel armzeug haende blatt tuelle stiel',falle='aermel schienen faeuste fangeisen',floete='aermel stulpen faeuste floete',licht='aermel stulpen faeuste stab haken laternen glut')
# Mitte der Augen; der Kopf wird so versetzt, dass die Augen dort sitzen, wo der Körper sie erwartet
AUGE=dict(wache=(0,-.42,2.20),bogen=(0,-.19,2.15),assa=(0,-.55,1.95),speer=(0,-.23,2.12),alch=(0,-.40,2.18),glocke=(0,-.25,2.15),imker=(0,-.35,2.0),toten=(0,-.47,1.98),falle=(0,-.47,1.95),floete=(0,-.35,2.12),licht=(0,-.50,2.09))
SCHULTER=dict(assa=(.42,-.10,1.52)); SCH=(.68,0,1.62)
def quelle(b,n): return b+('/../mini/teile.npz' if n=='wache' else f'/{n}/teile.npz')
def angaben(n):
    ns={'FIG':{}}; src=open(HIER+'/spiel.py').read(); f={}; p=HIER+f'/klassen/{n}.py'
    if n!='wache' : k=open(p).read(); exec(k[k.index('# --- BLENDER ---'):],f)
    ns['FIG']=f; i=src.index('an=dict('); exec(src[i:src.index('\n',i)],ns); g=re.search(r'gew=(dict\(.*?\)); gew',src)[1]; gew=eval(g); gew.update(f.get('GEW',{})); return ns['an'],gew,f.get('KNOCHEN',{}),f.get('KLEIN',('kette','bein','zier'))
def baue(b,ziel,key):
    t,k,w,r,*fa=PLAN[key]; fa=dict(x.split('>') for x in(fa[0].split(',') if fa else ())); wr,wl=(w.split('|')*2)[:2]; r=r.split(','); O={}; AN={}; GEW={}; KN={}; KL=[]
    D={n:np.load(quelle(b,n)) for n in {t,k,wr,wl,*[x for x in r if x!='pavese']}|({'wache'} if 'pavese' in r else set())}; I={n:angaben(n) for n in D}
    def nimm(n,teile,f=None,seite=0,tag='',knochen=None):
        an,gew,_,kl=I[n]
        for p in teile:
            if p+'|v' not in D[n]: continue
            v,tr,a=D[n][p+'|v'],D[n][p+'|t'],D[n][p+'|a']
            if seite: tr=tr[v[tr].mean(1)[:,0]*seite>0]
            if len(tr)<40: continue
            u,i=np.unique(tr,return_inverse=True); v=v[u].copy(); q=f'{n}_{p}{tag}'; v=f(v) if f else v; O[q+'|v'],O[q+'|t'],O[q+'|a']=v.astype(np.float32),i.reshape(-1,3).astype(np.int32),a[u]; m=str(D[n][p+'|m']); O[q+'|m']=fa.get(m,m); AN[q]=knochen or an.get(p,'rumpf'); GEW[q]=gew.get(p,.6)*(1 if not seite else .6)
            if p in kl: KL.append(q)
    alle=lambda n:[q[:-2] for q in D[n].files if q.endswith('|v')]; zu=lambda n:set((KOPF[n]+' '+RUECK[n]+' '+WAFFE[n]).split())
    nimm(t,[p for p in alle(t) if p not in zu(t)|{'sockel'}])
    A,B=np.array(AUGE[t]),np.array(AUGE[k]); s=1 if k!='assa' else 1.08; nimm(k,KOPF[k].split(),lambda v:(v-B)*s+A+(0,-.0,0),tag='_k',knochen='kopf')
    def arm(n,sg):
        a,c=np.array(SCHULTER.get(n,SCH)),np.array(SCHULTER.get(t,SCH)); g=.93 if t=='assa' and n!='assa' else 1.08 if n=='assa' and t!='assa' else 1; a,c=a*(sg,1,1),c*(sg,1,1); z=(lambda v:(v-a)*g+c) if n!=t else None; return z
    zwei={'toten','falle','floete'}
    for n,sg,tag in((wr,-1,'_r'),(wl,1,'_l')):
        if wr==wl and n in zwei: # beidhändig: am Stück, ohne Naht
            if sg<0: nimm(n,WAFFE[n].split(),(lambda v:v*(1,1,1)+np.array(SCHULTER.get(t,SCH))*(0,1,1)-np.array(SCH)*(0,1,1)) if t=='assa' else None,tag='_w')
        else:
            z=arm(n,sg); nimm(n,WAFFE[n].split(),z,sg,tag)
        for q,(p,e) in I[n][2].items():
            if q in('kopf',) or (q.endswith('L') and sg<0) or (q.endswith('R') and sg>0) : continue
            z=arm(n,sg) if n not in zwei else None; KN[q]=(tuple(float(x) for x in(z(np.array(p)) if z else p)),e)
    for n in r:
        if n=='pavese': nimm('wache',('schild','beschlag','buckel'),lambda v:v*(-1.12,-1.12,1.12)+(.90,-.16,.22),tag='_p',knochen='rumpf'); continue
        dy=-.02 if t in('wache','glocke','imker') else -.10; dz=-.12 if t=='assa' else 0; nimm(n,RUECK[n].split(),(lambda v:v+(0,dy,dz)) if n!=t else None,tag='_b')
        for q in('glocke','sarg','ratte'):
            if q in I[n][2]: KN[q]=I[n][2][q]
    for q in('kopf','ratte'):
        if q in I[t][2]: KN[q]=I[t][2][q]
    for q in('mantel',): pass
    S=D[t]; [O.__setitem__('sockel|'+x,S['sockel|'+x]) for x in'vtam' if 'sockel|'+x in S]
    # Was hinten zu tief im Rücken steckt oder vorn heraussteht, sieht man im Prüfbild; Verdecktes entfernt sicht.py
    os.makedirs(ziel,exist_ok=True); np.savez(ziel+'/teile.npz',**O); name='fus_'+key.replace('+','_')
    bk={'huefte','rumpf','kopf','armR','handR','armL','beinR','beinL','mantel','arm','hand','bein',*KN}; AN={q:(x if x in bk else 'rumpf') for q,x in AN.items()}
    x=f'''# erzeugt von kombi.py aus fusionen.py ({key}), nicht von Hand ändern
# --- BLENDER ---
import os as _os
_w={{}}; _p=_os.path.join({HIER!r},'klassen','{wr}.py')
if '{wr}'!='wache': _s=open(_p).read(); exec(_s[_s.index('# --- BLENDER ---'):],_w)
AN={AN!r}
GEW={ {q:round(float(x),2) for q,x in GEW.items()}!r}
KLEIN={tuple(KL)!r}
KNOCHEN={KN!r}
def _mit(f): return lambda t:(_w.update(e=e,math=math,S=S,tau=tau,o3=o3),f(t))[1]
if 'HIEB' in _w: HIEB=_mit(_w['HIEB'])
if 'CLIPS' in _w: CLIPS={{n:(l,_mit(f)) for n,(l,f) in _w['CLIPS'].items()}}
'''
    open(HIER+f'/klassen/{name}.py','w').write(x); print(key,name,len(AN),'Teile',sum(len(O[q]) for q in O if q.endswith('|t'))//1000,'k Dreiecke')
if __name__=='__main__': baue(*sys.argv[1:4])
