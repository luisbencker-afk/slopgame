# Macht aus den Bildern von dinge.py die Dateien fürs Spiel: python3 dinge-fertig.py <ordner mit <id>/bild.png> <ziel>. Lose Splitter weg, etwas mehr Tiefe, 256 Bildpunkte
import sys,glob,os
import numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import label,zoom,gaussian_filter
q,z=sys.argv[1:3]
for p in sorted(glob.glob(q+'/a_*/bild.png')):
    a=np.asarray(Image.open(p).convert('RGBA'),float)/255; l,n=label(a[...,3]>.05); g=np.bincount(l.ravel()); g[0]=0; a[...,3]*=(g>g.max()*.03)[l]*(l>0)
    h=a.shape[0]; R=np.random.RandomState(3); dreck=zoom(gaussian_filter(R.rand(h//4,h//4),2),4,order=1)[:h,:h]; dreck=(dreck-dreck.min())/(np.ptp(dreck)); c=a[...,:3]; m=c.mean(-1,keepdims=True); c=m+(c-m)*1.08; c=np.clip(c,0,1)**1.12*(.74+.38*dreck[...,None])*np.array([1.03,1,.94]); a[...,:3]=np.clip(c,0,1)
    i=Image.fromarray((a*255).astype(np.uint8)).resize((256,256),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,70,2)); i.save(f"{z}/{os.path.basename(os.path.dirname(p))}.webp",quality=86,method=6)
