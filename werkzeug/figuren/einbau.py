# Fertige Figuren ins Spiel übernehmen: python3 einbau.py <Ordner mit <name>/klein/> <Prototyp-Ordner> <name> [<name> …]
# Fusionen heißen a+b (Reihenfolge wie G.CLASS_KEYS). Ordner a+b, a_b oder fus_a_b, Dateien a_b.glb, a_b-trupp.glb, a_b-fern.glb; der Hauptmann im Feld nimmt die Trupp-Fassung.
# Alle Figuren bekommen denselben Maßstab wie die Schildwache, egal wie hoch Waffe oder Hut ragen.
import sys,json,struct,shutil,os
quelle,ziel=sys.argv[1],sys.argv[2]; A=os.path.join(ziel,'assets/figuren'); GEGNER='pluen wolf schuetz schild wieder kraehe koloss koenig leitwolf hauptmann frostg luchs witwe leiche unke hydra steinw brocken priester mauerlos schemen eberhart'.split(); GROSS='koloss koenig leitwolf hauptmann witwe hydra mauerlos schemen eberhart'.split()
FOLGE='wache bogen assa speer alch glocke imker toten falle floete licht'.split() # wie G.CLASS_KEYS in js/data.js
def hoch(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); a=[j['accessors'][q['attributes']['POSITION']] for m in j['meshes'] for q in m['primitives']]; assert all(not x.get('normalized') for x in a),p; return max(x['max'][1] for x in a)-min(x['min'][1] for x in a)
mass=1.3/hoch(A+'/schildwache.glb'); p=A+'/liste.json'; L=json.load(open(p))['figuren']
for n in sys.argv[3:]:
    if '+' in n: # Fusion
        n='+'.join(sorted(n.split('+'),key=FOLGE.index)); d=n.replace('+','_'); teile=['','-trupp','-fern']
        def such(s):
            for o in(n,d,'fus_'+d):
                for u in('klein/','','karte/'):
                    q=f'{quelle}/{o}/{u}{d}{s}.glb'
                    if os.path.exists(q): return q
            sys.exit(f'{n}: {d}{s}.glb nicht gefunden')
        w=[such(s) for s in teile]; gross=w[0].replace('/klein/','/'); gross=gross if os.path.exists(gross) else gross.replace(d+'.glb','karte/'+d+'.glb') # klein/ speichert Ecken als ganze Zahlen, gemessen wird am Original
        h=round(hoch(gross)*mass,2)
        for q,s in zip(w,teile): shutil.copy(q,f'{A}/{d}{s}.glb')
        L['unit:'+n]=dict(datei=d+'.glb',feld=d+'-trupp.glb',fern=d+'-fern.glb',hoehe=h); L['man:'+n]=dict(datei=d+'-trupp.glb',fern=d+'-fern.glb',hoehe=h)
        print(n,'Höhe',h,'MB',round(sum(os.path.getsize(f'{A}/{d}{s}.glb') for s in teile)/1e6,2)); continue
    f=lambda s: f'{n}{s}.glb'; k=f'{quelle}/{n}/klein/'; o=f'{quelle}/{n}/'; o+='' if os.path.exists(o+n+'.glb') else 'karte/'; h=round(hoch(o+n+'.glb')*mass,2); foe=n in GEGNER; teile=['','-trupp','-fern'] if foe and n not in GROSS else ['','-hauptmann','-fern'] if foe else ['','-hauptmann','-trupp','-fern']
    for s in teile: shutil.copy(k+f(s),A)
    if foe: L['foe:'+n]=dict(datei=f(''),feld=f(teile[1]),fern=f('-fern'),hoehe=h)
    else: L['unit:'+n]=dict(datei=f(''),feld=f('-hauptmann'),fern=f('-fern'),hoehe=h); L['man:'+n]=dict(datei=f('-trupp'),fern=f('-fern'),hoehe=h)
    if n in('wolf','leitwolf','luchs','unke','hydra'): L['foe:'+n]['tier']=True
    if n=='kraehe': L['foe:'+n]['luft']=.75 # fliegt: Abstand vom Boden
    print(n,'Höhe',h,'MB',round(sum(os.path.getsize(A+'/'+f(s)) for s in teile)/1e6,2))
open(p,'w').write('{\n  "figuren": {\n'+',\n'.join('    '+json.dumps(k,ensure_ascii=False)+': '+json.dumps(v,ensure_ascii=False) for k,v in L.items())+'\n  }\n}\n')
