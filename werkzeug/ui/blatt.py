# blatt.py <ordner> <ziel.png> <spalten> <breite> namen… : Fotos zu einem Blatt
import sys; from PIL import Image
o,z,s,b,*n=sys.argv[1:]; s,b=int(s),int(b); I=[Image.open(f'{o}/{x}.png').convert('RGB') for x in n]; I=[i.resize((b,i.height*b//i.width),3) for i in I]; R=[I[i:i+s] for i in range(0,len(I),s)]
B=Image.new('RGB',(s*(b+8),sum(max(i.height for i in r)+8 for r in R)),(90,90,90)); y=0
for r in R:
    for j,i in enumerate(r): B.paste(i,(j*(b+8),y))
    y+=max(i.height for i in r)+8
B.save(z)
