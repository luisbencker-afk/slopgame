# Fertige Figuren ins Spiel übernehmen: python3 einbau.py <Ordner mit <name>/klein/> <Prototyp-Ordner> <name> [<name> …]
# Alle Figuren bekommen denselben Maßstab wie die Schildwache, egal wie hoch Waffe oder Hut ragen.
import sys,json,struct,shutil,os
quelle,ziel=sys.argv[1],sys.argv[2]; A=os.path.join(ziel,'assets/figuren'); GEGNER='pluen wolf schuetz schild wieder kraehe koloss koenig leitwolf hauptmann'.split(); GROSS='koloss koenig leitwolf hauptmann'.split()
def hoch(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); a=[j['accessors'][q['attributes']['POSITION']] for m in j['meshes'] for q in m['primitives']]; assert all(not x.get('normalized') for x in a),p; return max(x['max'][1] for x in a)-min(x['min'][1] for x in a)
mass=1.3/hoch(A+'/schildwache.glb'); p=A+'/liste.json'; L=json.load(open(p))['figuren']
for n in sys.argv[3:]:
    f=lambda s: f'{n}{s}.glb'; k=f'{quelle}/{n}/klein/'; o=f'{quelle}/{n}/'; o+='' if os.path.exists(o+n+'.glb') else 'karte/'; h=round(hoch(o+n+'.glb')*mass,2); foe=n in GEGNER; teile=['','-trupp','-fern'] if foe and n not in GROSS else ['','-hauptmann','-fern'] if foe else ['','-hauptmann','-trupp','-fern']
    for s in teile: shutil.copy(k+f(s),A)
    if foe: L['foe:'+n]=dict(datei=f(''),feld=f(teile[1]),fern=f('-fern'),hoehe=h)
    else: L['unit:'+n]=dict(datei=f(''),feld=f('-hauptmann'),fern=f('-fern'),hoehe=h); L['man:'+n]=dict(datei=f('-trupp'),fern=f('-fern'),hoehe=h)
    if n in('wolf','leitwolf'): L['foe:'+n]['tier']=True
    if n=='kraehe': L['foe:'+n]['luft']=.75 # fliegt: Abstand vom Boden
    print(n,'Höhe',h,'MB',round(sum(os.path.getsize(A+'/'+f(s)) for s in teile)/1e6,2))
open(p,'w').write('{\n  "figuren": {\n'+',\n'.join('    '+json.dumps(k,ensure_ascii=False)+': '+json.dumps(v,ensure_ascii=False) for k,v in L.items())+'\n  }\n}\n')
