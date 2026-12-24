# Gemeinsame Helfer für Figuren; läuft im Namensraum von form.py vor klassen/<name>.py
V=lambda *a: np.array(a,float)
nor=lambda v: v/(np.linalg.norm(v)+1e-9)
# Fell, Haare, Bart: Q=[straehne(np.random.RandomState(1),Wurzel,Richtung,Normale,Länge,Breite,Durchhang), …]; zotten(x,y,z,Q). x,y,z müssen das unveränderte Gitter sein, Drehungen auf die Punkte anwenden. Breite .15 bis .19
def zotten(x,y,z,Q,ns=3,flach=1.3): # Q: (Wurzel, Mitte, Spitze, Normale, Breite); jede Zottel ist ein Bündel kantiger Strähnen mit verschieden langen Spitzen, gerechnet nur in ihrem Fenster
    ax=(x[:,0,0],y[0,:,0],z[0,0,:]); d=np.full(x.shape,9.,np.float32)
    for j,(A,B,C,N,w) in enumerate(Q):
        K=bez([A,B,C],9); lo,hi=K.min(0)-w-.04,K.max(0)+w+.04; I=tuple(slice(np.searchsorted(g,a),np.searchsorted(g,b)) for g,a,b in zip(ax,lo,hi)); hs=np.random.RandomState(j).permutation(np.linspace(0,.50,ns))
        if min(i.stop-i.start for i in I)<2: continue
        X=np.stack([x[I],y[I],z[I]],-1); t=np.argmin(np.stack([((X-k)**2).sum(-1) for k in K]),0)/8.; a2,a1=A-2*B+C,2*(B-A)
        for _ in range(3): q=t[...,None]; r=X-(a2*q*q+a1*q+A); v=2*a2*q+a1; t=cl(t+(r*v).sum(-1)/np.maximum((v*v).sum(-1)-2*(r@a2),.3*(v*v).sum(-1)),0,1) # nächster Punkt auf der Kurve
        q=t[...,None]; r=X-(a2*q*q+a1*q+A); v=2*a2*q+a1; v=v/np.linalg.norm(v,axis=-1,keepdims=True); se=np.cross(v,N); se=se/(np.linalg.norm(se,axis=-1,keepdims=True)+1e-9); n=np.cross(se,v); a,b,k=(r*se).sum(-1),(r*n).sum(-1),(r*v).sum(-1)
        fan=w*(.62+.38*cl(t*3,0,1))*(1-.42*t); iu=cl(np.floor((a/fan+1)*.5*ns),0,ns-1); h=hs[iu.astype(int)]; te=cl(t*(1+h),0,1); hb=fan/ns*1.38*(1-te)**.75+.015-.04*(te>=1)
        b=b+.45*a*a/w-.10*w*h; d[I]=np.minimum(d[I],(np.abs(a-((iu+.5)/ns*2-1)*fan)+np.abs(b)*flach+np.abs(k)-hb)*.62)
    return d
def straehne(R,A,ri,N,L,w,fall=.3): # Wurzel, Richtung, Normale, Länge, Breite, Durchhang
    ri=nor(ri+R.randn(3)*.13); L=L*R.uniform(.78,1.2); M=A+ri*L*.55+nor(N)*L*.10; return (A,M,A+ri*L+V(0,0,-fall*L)+R.randn(3)*.018,nor(N),w*R.uniform(.8,1.2))
# Faust um einen schrägen Stiel: griffhand(*achse(x,y,z,Handpunkt,Stielrichtung))
def griffhand(X,Y,W): # kantige Finger um einen Stiel entlang W; Handrücken bei +Y, Fingerkuppen bei -Y
    d=np.full(X.shape,9.,np.float32)
    for i in range(4):
        h=W-(.108-i*.070); k=.0345-.002*abs(i-1); R=.112-.005*abs(i-1.3); u,v=X,Y; q=np.maximum(np.abs(u),np.abs(v)); q=np.maximum(q,(np.abs(u)+np.abs(v))*.76); s1=np.maximum(q-R-.030+.5*np.maximum(np.abs(h)-.016,0),np.maximum(R-.055-q,np.abs(h)-k)) # achteckig um den Stiel
        s1=np.maximum(s1,-(np.minimum(np.abs(v+.035+.0*u),np.abs(np.abs(u)-.045)+9*(v>0))-.005-.7*np.maximum(R+.020-q,0)*1.)) # Gelenkfalten
        na=np.maximum(np.maximum(np.abs(v+R+.030)-.012,np.abs(u-.075)-.026),np.abs(h)-.022); d=np.minimum(d,np.minimum(s1,na))
    dau=np.minimum(box(X-.085,Y-.02,W-.165,(.040,.085,.036),.012),box(X-.035,Y+.095,W-.160,(.065,.036,.032),.012)); d=np.minimum(d,dau)
    hr=box(X,Y-.120,W,(.112,.042,.146),.018); hr=np.maximum(hr,(np.abs(X)+Y-.22)*.7); se=np.abs((((W-.003)/.070)%1)-.5)*.070; hr=hr-.010*step(.016,.004,np.abs(se-.035))*(Y>.12); return su(d,hr,.006)
def achse(x,y,z,H,v): # Lage mit W entlang v, Y weg vom Betrachter
    v=nor(v); b=nor(V(0,1,0)-v*v[1]); a=np.cross(b,v); r=(x-H[0],y-H[1],z-H[2]); return tuple(r[0]*q[0]+r[1]*q[1]+r[2]*q[2] for q in(a,b,v))
# Mehrere Felder als ein Teil: gleicher Werkstoff, gleicher Knochen
def eint(*f): return lambda x,y,z:np.minimum.reduce([g(x,y,z) for g in f])
