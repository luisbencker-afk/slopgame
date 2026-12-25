# Bauplan der Fusionen: Körper Kopf Waffe Rücken [Farbtausch]. Waffe "a|b": rechter Arm von a, linker von b.
PLAN='''
wache+bogen    wache bogen bogen pavese
wache+assa     wache assa assa wache
wache+speer    wache speer speer|wache wache
wache+alch     wache alch alch|wache alch
wache+glocke   wache wache glocke|wache glocke
wache+imker    wache imker wache imker
wache+toten    wache toten wache toten
bogen+assa     bogen assa bogen bogen stoff>violett,gruen>violett
bogen+speer    speer speer bogen bogen
bogen+alch     bogen alch bogen alch stoff>rot
bogen+glocke   bogen glocke bogen glocke
bogen+imker    imker imker bogen bogen
bogen+toten    toten toten bogen bogen gruen>blau
assa+speer     assa speer speer|assa assa violett>blau
assa+alch      assa alch alch|assa alch violett>gruen
assa+glocke    assa glocke assa glocke
assa+imker     assa imker assa imker violett>stroh
assa+toten     assa toten assa toten
speer+alch     speer alch speer alch
speer+glocke   glocke speer speer glocke
speer+imker    speer imker speer imker blau>gruen
speer+toten    toten speer speer toten blau>rot
alch+glocke    alch glocke alch glocke
alch+imker     imker alch alch|imker imker stoff>violett
alch+toten     toten alch toten alch
glocke+imker   glocke imker imker glocke
glocke+toten   toten toten glocke glocke
imker+toten    imker toten imker toten gruen>violett
wache+falle    wache falle falle wache
bogen+falle    falle bogen bogen falle
assa+falle     assa falle assa falle violett>gruen
speer+falle    falle speer speer falle blau>gruen
alch+falle     falle alch alch falle
glocke+falle   glocke falle glocke glocke
imker+falle    falle imker imker falle
toten+falle    toten falle toten falle
wache+floete   wache floete wache floete stoff>violett
bogen+floete   floete floete bogen bogen gruen>violett
assa+floete    assa floete assa floete
speer+floete   speer floete speer floete blau>violett
alch+floete    floete alch floete alch
glocke+floete  glocke floete floete glocke
imker+floete   floete imker floete imker
toten+floete   floete toten floete toten
wache+licht    wache licht licht|wache licht stoff>blau
bogen+licht    bogen licht bogen licht,bogen gruen>blau
assa+licht     assa licht assa licht violett>blau
speer+licht    speer licht speer|licht licht
alch+licht     licht alch alch|licht alch
glocke+licht   glocke licht licht|glocke glocke violett>blau
imker+licht    licht imker licht imker
toten+licht    licht toten licht toten
falle+floete   floete falle floete falle
falle+licht    falle licht falle licht gruen>blau
floete+licht   licht floete floete licht
'''
PLAN={z.split()[0]:z.split()[1:] for z in PLAN.strip().split('\n')}
