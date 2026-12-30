# kunst.py : Büste vor dunklem Gemälde → prototyp/assets/krieger/<schlüssel>.webp (480x560, + wird _)
import sys,os,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
S='/tmp/claude-0/s/861974473491/scratchpad/hs/'; A='/home/user/slopgame/prototyp/assets/'; Z=A+'krieger/'; os.makedirs(Z,exist_ok=True); W,H=480,560
KL=dict(wache='x_schloss',bogen='x_bach',assa='x_hexen',speer='x_ritter',alch='mechthild',glocke='x_tisch',imker='x_wald',toten='w_ruhe',falle='x_wald',floete='x_irr',licht='s_reichweite')
GE=dict(koloss='x_bach',wieder='w_ruhe',wolf='w_ruhe',koenig='x_wald',leitwolf='w_ruhe',hauptmann='x_schloss',frostg='s_reichweite',luchs='s_reichweite',witwe='s_reichweite',leiche='x_bach',unke='x_bach',hydra='x_bach',steinw='x_schloss',brocken='x_schloss',priester='x_schloss',mauerlos='x_schloss',schemen='w_ruhe',eberhart='w_ruhe')
def mal(k):
    n=k.replace('+','_'); q=S+f'b/{n}0.png'
    if not os.path.exists(q) or os.path.exists(Z+n+'.webp') and os.path.getmtime(Z+n+'.webp')>os.path.getmtime(q): return
    b=KL.get(k) or GE.get(k) or KL.get(k.split('+')[-1],'w_ruhe'); p=Image.open(A+f'karten/{b}.jpg').convert('RGB'); z=max(W/p.width,H/p.height); p=p.resize((int(p.width*z)+1,int(p.height*z)+1),3); x=(p.width-W)//2; p=p.crop((x,0,x+W,H)); p=ImageEnhance.Brightness(ImageEnhance.Color(p).enhance(.72)).enhance(.74)
    a=Image.open(q).convert('RGBA'); a=a.crop(a.getbbox()); z=min(W*.99/a.width,H*1.12/a.height); a=a.resize((int(a.width*z),int(a.height*z)),3); fx,fy=(W-a.width)//2,H-int(a.height*.93); fy=max(fy,14) if a.height*.93<H else fy
    al=Image.new('L',(W,H),0); al.paste(a.split()[3],(fx,fy)); f=Image.new('RGB',(W,H)); f.paste(a.convert('RGB'),(fx,fy)); m=np.asarray(p.resize((1,1),3),float)[0,0]; m=m/max(1,m.mean())
    Y,X=np.mgrid[0:H,0:W]; c=np.asarray(ImageEnhance.Color(f).enhance(.9),float)/255; c=c**1.18*(.62+.38*m)*np.clip(1.14-.7*np.clip((Y-290)/290,0,1),0,2)[...,None]*np.clip(1.08-.35*np.abs(X/W-.42),0,2)[...,None]
    p.paste((4,3,3),(0,0),al.filter(ImageFilter.GaussianBlur(20)).point(lambda v:int(v*.62))); p.paste(Image.fromarray((np.clip(c,0,1)*255).astype('uint8')),(0,0),al); v=np.asarray(p,float); v*=(1-.5*np.clip((np.hypot((X-W/2)/W*1.4,(Y-H*.46)/H*1.15)-.42)/.5,0,1))[...,None]
    Image.fromarray(np.clip(v,0,255).astype('uint8')).save(Z+n+'.webp',quality=84,method=6)
for k in open(S+'schl.txt').read().split(): mal(k)
