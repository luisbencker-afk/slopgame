# Sind Teile an ihren Grenzen abgeschnitten? Nach form.py im Arbeitsordner: FIGUR=<name> python3 <hier>/pruef.py   (gewollte Schnittkanten werden mit gemeldet)
import sys,os,numpy as np
sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.argv=['x']; import form
D=np.load('teile.npz')
for n,(f,g,h,m) in form.T.items():
    if n+'|v' not in D: print(n,'LEER'); continue
    v=D[n+'|v']; q=[f'{"xyz"[i]}{"-+"[j]}' for i in range(3) for j in(0,1) if abs((v[:,i].min(),v[:,i].max())[j]-g[i][j])<h*.9]
    if q: print(n,'berührt',*q)
print(len(form.T),'Teile')
