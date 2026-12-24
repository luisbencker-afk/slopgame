# Schmiedet die Flächen der Oberfläche: Höhenbild -> Normalen -> Licht, Spiegelung, Schmutz in Vertiefungen, blanke Kanten
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, zoom
import os; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','prototyp','assets','')
OUT=A+'ui/'
rs=np.random.RandomState(7)
def photo(n,f='diff'): return np.asarray(Image.open(A+n+'/'+f+'.jpg').convert('RGB'),float)/255
def noise(h,w,s,seed=0):
    r=np.random.RandomState(seed).randn(h,w); r=gf(r,s,mode='wrap'); return r/r.std()
MET={'gold':((.86,.61,.27),(.16,.08,.03)),'bronze':((.70,.45,.25),(.13,.07,.035)),'eisen':((.44,.43,.42),(.07,.062,.055)),'gruen':((.55,.70,.50),(.05,.12,.09)),'rot':((.62,.26,.18),(.10,.03,.02))}
def metal(H,mask,mat,dent=.5,seed=1,per=None):
    h,w=H.shape; n1=noise(h,w,2.2,seed); n2=noise(h,w,9,seed+1); n3=noise(h,w,.8,seed+2)
    if per: # Kantenstück nahtlos kachelbar
        a,b=per; ln=b-a
        for n in (n1,n2,n3):
            t=np.random.RandomState(seed+5).randn(ln,ln)
            s={id(n1):2.2,id(n2):9,id(n3):.8}[id(n)]; t=gf(t,s,mode='wrap'); t/=t.std()
            n[a:b,:]=t[:,np.arange(w)%ln]; 
            m=n.copy(); m[:,a:b]=t[np.arange(h)%ln,:]; n[:]=np.where((np.arange(w)>=a)&(np.arange(w)<b),m,n)
    G=H+dent*(n1*.35+n2*.8+n3*.12)
    gy,gx=np.gradient(G); nz=1/np.sqrt(gx*gx*1.0+gy*gy*1.0+1); nx,ny=-gx*nz,-gy*nz
    cav=gf(H,5)-H; ao=np.clip(1-np.maximum(cav,0)*.16,.25,1); edge=np.clip((H-gf(H,2.5))*.55,0,1)
    L=np.array([-.45,-.68,.58]); dif=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)
    ry=2*nz*ny; rx=2*nz*nx # Spiegelung: heller Himmel oben, dunkler Boden, warmer Feuerschein von unten rechts
    sky=1/(1+np.exp((ry+.28)*9)); hor=np.exp(-((ry-.02)/.16)**2); fire=np.exp(-((ry-.62)/.2)**2-((rx-.3)/.4)**2)
    Hv=np.array([L[0],L[1],L[2]+1]); Hv/=np.linalg.norm(Hv); sp=np.clip(nx*Hv[0]+ny*Hv[1]+nz*Hv[2],0,1)
    hi,lo=map(np.array,MET[mat]); grime=np.clip(.52+.16*n2+edge*.9-np.maximum(cav,0)*.12,0,1)[...,None]
    base=lo*(1-grime)+hi*grime
    c=base*((.16+.62*dif+.75*sky+.16*hor)*ao)[...,None]+(hi*.6+.4)*(sp**38*.75*ao*(0.5+edge))[...,None]+np.array([1,.42,.12])*(fire*.22*ao)[...,None]+hi*(edge*.22)[...,None]
    return np.clip(c,0,1)
def sdbox(X,Y,cx,cy,hx,hy,r,cut=0):
    qx,qy=np.abs(X-cx)-hx+r,np.abs(Y-cy)-hy+r; d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    if cut: d=np.maximum(d,(np.abs(X-cx)+np.abs(Y-cy)-(hx+hy-cut))*.7071)
    return d
def tube(H,M,pts,w0,w1,base=0,flat=1.0):
    n=len(pts)
    for i,(x,y) in enumerate(pts):
        w=w0+(w1-w0)*i/(n-1); r=int(w)+2; x0,x1,y0,y1=int(max(0,x-r)),int(min(H.shape[1],x+r+1)),int(max(0,y-r)),int(min(H.shape[0],y+r+1))
        if x0>=x1 or y0>=y1: continue
        Y,X=np.mgrid[y0:y1,x0:x1]; q=w*w-(X-x)**2-(Y-y)**2; m=q>0; h=base+np.sqrt(np.maximum(q,0))*flat
        H[y0:y1,x0:x1]=np.where(m,np.maximum(H[y0:y1,x0:x1],h),H[y0:y1,x0:x1]); M[y0:y1,x0:x1]|=m
def bez(*p,n=140):
    t=np.linspace(0,1,n)[:,None]; p=[np.array(q,float) for q in p]
    while len(p)>1: p=[a*(1-t)+b*t for a,b in zip(p,p[1:])]
    return p[0]
def curl(cx,cy,r,a0,turns,n=160):
    t=np.linspace(0,1,n); a=a0+turns*2*np.pi*t; rr=r*(1-t)**.8+.6; return np.c_[cx+np.cos(a)*rr,cy+np.sin(a)*rr]
def save(name,c,a,down=2,q=88):
    im=np.dstack([np.clip(c,0,1)**(1/1.12),np.clip(a,0,1)]); pm=im.copy(); pm[...,:3]*=im[...,3:]
    h,w=a.shape; pm=pm[:h//down*down,:w//down*down].reshape(h//down,down,w//down,down,4).mean((1,3)); pm[...,:3]/=np.maximum(pm[...,3:],1e-4)
    Image.fromarray((np.clip(pm,0,1)*255+.5).astype('uint8')).save(OUT+name+'.webp',quality=q,method=6,alpha_quality=92)
def gem(c,a,cx,cy,r,rgb):
    Y,X=np.mgrid[0:c.shape[0],0:c.shape[1]]; dx,dy=(X-cx)/r,(Y-cy)/r; d=np.hypot(dx,dy); m=np.clip((1-d)*r/1.5,0,1)[...,None]
    ang=np.round(np.arctan2(dy,dx)/(np.pi/4))*(np.pi/4); fac=.5+.5*np.cos(ang+2.2); inner=(np.maximum(np.abs(dx),np.abs(dy))*.8+np.abs(dx+dy)*.2)<.5
    v=np.where(inner,.75+.35*(-dy-dx),.28+.75*fac)*(1-.35*d); col=np.array(rgb)*v[...,None]+np.exp(-(((dx+.35)/.2)**2+((dy+.42)/.13)**2))[...,None]*.9+np.array(rgb)*np.exp(-(((dx-.3)/.35)**2+((dy-.45)/.25)**2))[...,None]*.7
    c[:]=c*(1-m)+np.clip(col,0,1)*m; a[:]=np.maximum(a,m[...,0])
# Rahmen: Seitenlänge n, Ecke k, Leistenbreite b (alles in doppelter Auflösung des fertigen Bildes)
def rahmen(name,mat,n,k,b,zier=1,stein=None,innen=True,seed=3,nieten=False):
    Y,X=np.mgrid[0:n,0:n].astype(float); c=(n-1)/2; pad=6; d=-sdbox(X,Y,c,c,c-pad,c-pad,b*.35,b*.5) # Abstand nach innen
    t=d/b; H=np.zeros((n,n)); M=(t>0)&(t<1)
    prof=np.interp(t,[0,.10,.2,.27,.34,.5,.66,.73,.78,.88,1],[0,.72,.86,.80,.36,.42,.36,.80,.95,.78,0])*b*.36; H=np.where(M,prof,0)
    for fx in(0,1):
        for fy in(0,1):
            if not zier: continue
            h2=np.zeros((n,n)); m2=np.zeros((n,n),bool); o=pad+b*.5; z=k*zier
            # Eckblatt mit zwei Ranken
            q=np.hypot(X-o-b*.12,Y-o-b*.12); R=b*.74; pl=q<R; h2=np.where(pl,b*.30+np.sqrt(np.maximum(R*R-q*q,0))*.42,h2); h2-=np.where(pl,np.exp(-((q-R*.68)/(b*.06))**2)*b*.16,0); m2|=pl
            for s in(0,1):
                P=lambda a: a[:,::-1] if s else a
                tube(h2,m2,P(bez((o+b*.4,o),(o+z*.45,o-b*.42),(o+z*.62,o+b*.30),(o+z*.86,o+b*.02))),b*.30,b*.07,b*.16)
                tube(h2,m2,P(bez((o+b*.5,o+b*.25),(o+z*.34,o+b*.35),(o+z*.5,o+b*.62),(o+z*.42,o+b*.98))),b*.20,b*.10,b*.12)
                tube(h2,m2,P(curl(o+z*.42-b*.22,o+b*.95,b*.24,0,1.25)),b*.12,b*.09,b*.10)
                tube(h2,m2,P(bez((o+z*.40,o+b*.05),(o+z*.55,o-b*.35),(o+z*.62,o-b*.30),(o+z*.70,o-b*.44))),b*.13,b*.04,b*.2)
            if fx: h2,m2=h2[:,::-1],m2[:,::-1]
            if fy: h2,m2=h2[::-1],m2[::-1]
            H=np.where(m2,np.maximum(H,h2),H); M=M|m2
    if nieten:
        for i in range(2):
            for u in(k+ (n-2*k)//4,k+3*(n-2*k)//4):
                for (x,y) in((u,pad+b/2),(u,n-1-pad-b/2),(pad+b/2,u),(n-1-pad-b/2,u)): tube(H,M,np.array([[x,y],[x,y]]),b*.2,b*.2,b*.13,.8)
    H=gf(H,.9); col=metal(H,M,mat,dent=b*.022,seed=seed,per=(k,n-k)); al=gf(M.astype(float),.8)
    if stein:
        for x in(0,1):
            for y in(0,1): o=pad+b*.62; gem(col,al,n-1-o if x else o,n-1-o if y else o,b*.36,stein)
    # Schlagschatten nach innen
    sh=np.clip(gf(np.roll(M.astype(float),(int(b*.22),int(b*.1)),(0,1)),b*.2)*.95,0,.85); inside=d>0; sha=np.where(inside,sh,0)
    A2=al+(1-al)*sha; col=col*(al/np.maximum(A2,1e-4))[...,None]
    save(name,col,A2)
def coin(name,mat,n=192):
    Y,X=np.mgrid[0:n,0:n].astype(float); c=(n-1)/2; q=np.hypot(X-c,Y-c); a=np.arctan2(Y-c,X-c); R=c-5+.7*np.sin(a*3+1)
    H=np.interp(q/R,[0,.70,.74,.80,.86,.95,1],[7,7,7,15,16,13,0]); H+=np.where((q/R>.86)&(q/R<.96),2.2*np.sign(np.sin(a*44)),0); M=q<R
    H=gf(H,1.3); col=metal(H,M,mat,dent=.34,seed=11); col*=np.interp(q/R,[0,.7,.76,1],[.86,.80,.9,1])[...,None]; save(name,col,gf(M.astype(float),.8))
def bohlen(name,w,h,rows,dark,ton,rail=0):
    p=photo('old_planks_02'); 
    if p.shape[0]: pass
    g=np.asarray(Image.fromarray((p*255).astype('uint8')).resize((w,w)),float)/255; g=np.vstack([g]*(h//w+1))[:h]
    g=np.rot90(g); g=np.ascontiguousarray(g); l=g.mean(2,keepdims=True); l=(l-l.mean())*1.25+.42; c=np.clip(l,0,1)*np.array(ton)*dark*(.75+.5*g/np.maximum(g.mean(2,keepdims=True),.05)*.5)
    Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(OUT+name+'.webp',quality=80,method=6)
def leiste(name,mat,w=512,h=104):
    Y,X=np.mgrid[0:h,0:w].astype(float); t=(Y-6)/(h-34); M=(t>0)&(t<1); H=np.where(M,np.interp(t,[0,.07,.16,.24,.3,.7,.76,.86,.94,1],[0,17,20,17,8,8,15,18,14,0]),0)
    for x in range(64,w,128): # Knoten im Fries
        for s in(-1,1): 
            tube(H,M,np.c_[np.linspace(x-60,x+60,170),6+(h-34)*.5+s*np.sin(np.linspace(0,2*np.pi,170))*12],6,6,7,.9)
    H=gf(H,.9); c=metal(np.hstack([H,H,H]),None,mat,dent=.5,seed=21)[:,w:2*w]
    f=np.linspace(0,1,40)[None,:,None]; c3=metal(np.hstack([H,H,H]),None,mat,dent=.5,seed=21)[:,2*w:2*w+40]; c[:,:40]=c3*(1-f)+c[:,:40]*f
    al=gf(M.astype(float),.8); sh=np.clip(gf(np.roll(M.astype(float),12,0),(9,0))*.9,0,.8)*(Y>h/2); A2=al+(1-al)*sh; save(name,c*(al/np.maximum(A2,1e-4))[...,None],A2)
def lack(name,rgb,w=512,h=256):
    p=np.asarray(Image.open(A+'clay_plaster/diff.jpg').convert('L').resize((w,w)),float)[:h]/255; p=(p-p.mean())/p.std(); n=noise(h,w,26,5); H=p*.5; gy,gx=np.gradient(H); li=np.clip(1-gy*.5-gx*.35,.6,1.5)
    c=np.array(rgb)*(li*(1+.13*n+.07*p))[...,None]; Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(OUT+name+'.webp',quality=82,method=6)
for m in('gold','bronze','eisen'): rahmen('r-karte-'+m,m,512,168,40,.95)
rahmen('r-karte-gruen','gold',512,168,40,.95,stein=(.10,.85,.55))
for m in('gold','eisen','bronze','rot'): rahmen('r-leiste-'+m,m,320,72,30,0,nieten=m=='eisen')
rahmen('r-tafel','bronze',768,264,64,.98,stein=(.85,.10,.07)); rahmen('r-haupt','gold',512,176,46,.95,stein=(.08,.7,.75))
coin('muenze','gold'); coin('muenze-rot','rot'); leiste('leiste','bronze')
bohlen('bohlen',1024,1024,4,.62,(1.0,.72,.48)); bohlen('eiche',512,512,3,.95,(1.0,.70,.44))
lack('lack-rot',(.36,.05,.035)); lack('lack-gruen',(.05,.21,.17))
