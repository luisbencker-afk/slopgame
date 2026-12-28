# Kartenbilder aus gemeinfreien Ölgemälden: python3 gemaelde.py <Ordner für Vorlagen> <Zielordner> [<Karte> …]
# Vorlagen: Titelbilder der Standard Ebooks (gemeinfrei), werden bei Bedarf geladen. Alle Maler sind vor 1956 gestorben.
import sys,os,re,html,urllib.request,numpy as np; from PIL import Image,ImageFilter; Image.MAX_IMAGE_PIXELS=None
R='https://raw.githubusercontent.com/standardebooks/'; W,H=800,1200
# Karte: (Band, links, rechts, oben, Helligkeit)  Ausschnitt in Anteilen der Vorlage; er sitzt oben bündig, darunter blendet er aus
K=dict(
 b_gold=('thomas-love-peacock_nightmare-abbey',.27,.95,.10,1.5), b_leben=('hope-mirrlees_lud-in-the-mist',.06,.98,.12,1.05),
 b_schaden=('william-shakespeare_henry-vi-part-iii',0.02,0.74,0.02,0.85), b_ruestung=('james-branch-cabell_figures-of-earth',.22,1.,.10,1.15),
 b_trupp=('william-shakespeare_henry-iv-part-ii',.40,.90,.0,1.1), b_burg=('mary-shelley_the-last-man',0.45,0.97,0.0,0.75),
 b_wurf=('ben-jonson_the-alchemist',.05,.95,.02,1.25),
 s_gold=('edward-gibbon_the-history-of-the-decline-and-fall-of-the-roman-empire',.03,.97,.17,.9), s_schaden=('homer_the-iliad_william-cullen-bryant',.18,.70,.10,.9),
 s_leben=('william-shakespeare_troilus-and-cressida',.12,.72,.05,1.9), s_reichweite=('anonymous_beowulf_john-lesslie-hall',.05,.55,.10,1.2),
 s_burg=('george-macdonald_the-princess-and-the-goblin',.12,.98,.10,.9), s_drill=('william-shakespeare_henry-vi-part-ii',.12,.92,.03,1.0),
 s_sold=('niccolo-machiavelli_the-prince_w-k-marriott',.04,.96,.03,1.05), s_tempo=('alexandre-dumas_the-three-musketeers_william-robson',0.78,1.0,0.385,1.7),
 f_eile=('jack-london_white-fang',0.18,0.68,0.05,0.72), f_blut=('aeschylus_agamemnon_gilbert-murray',0.1,1.0,0.09,0.85),
 f_klauen=('j-k-huysmans_la-bas_keene-wallace',0.05,0.95,0.03,0.6), f_schar=('william-shakespeare_henry-v',0.42,0.98,0.0,0.8),
 f_rinde=('alexander-pushkin_eugene-onegin_henry-spalding',0.4,0.98,0.02,0.8), f_tor=('horace-walpole_the-castle-of-otranto',0.08,0.92,0.05,0.65),
 f_ahnen=('virgil_the-aeneid_john-dryden',0.2,0.78,0.05,1.1),
 balduin=('william-shakespeare_othello',.10,.95,.08,1.0), isolde=('sophocles_antigone_francis-storr',.0,1.,.02,1.0),
 knut=('j-sheridan-le-fanu_uncle-silas',.08,.94,.05,1.35), mechthild=('h-g-wells_the-war-of-the-worlds',.22,.74,.0,1.1),
 kunibert=('geoffrey-chaucer_the-canterbury-tales',.10,.85,.16,.95), zwilling=('arthur-conan-doyle_sir-nigel',0.02,0.98,0.1,0.65),
 walburga=('m-r-james_short-fiction',0.05,0.95,0.015,1.2), namenlos=('fyodor-dostoevsky_the-brothers-karamazov_constance-garnett',0.07,0.92,0.06,1.2),
 ahne=('william-shakespeare_king-john',.08,.95,.12,1.15),
 w_ruhe=('henry-james_the-turn-of-the-screw',.0,.80,.02,.88), w_blut=('bram-stoker_dracula',.10,.92,.04,.85),
 # Fundstücke und Ereignisse (js/funde.js)
 x_hexen=('arthur-machen_the-three-impostors',0.12,0.98,0.18,1.3),
 x_schloss=('ann-radcliffe_the-mysteries-of-udolpho',0.22,0.7,0.0,0.85),
 x_tisch=('charles-dickens_the-old-curiosity-shop',0.05,0.98,0.12,1.15),
 x_sturm=('edgar-allan-poe_the-narrative-of-arthur-gordon-pym-of-nantucket',0.3,1.0,0.1,1.1),
 x_alter=('george-eliot_silas-marner',0.08,0.92,0.0,1.05),
 x_hoehle=('h-rider-haggard_she',0.12,0.62,0.0,1.0),
 x_banner=('henryk-sienkiewicz_with-fire-and-sword_jeremiah-curtin',0.12,0.95,0.05,0.8),
 x_irr=('herman-melville_moby-dick',0.25,0.8,0.0,1.0),
 x_bach=('jack-london_before-adam',0.08,0.95,0.02,1.15),
 x_hund=('jack-london_the-call-of-the-wild',0.42,0.92,0.0,0.8),
 x_waffen=('jack-london_the-iron-heel',0.18,0.6,0.0,1.25),
 x_wald=('lord-dunsany_the-king-of-elflands-daughter',.30,.80,.04,.62),
 x_muli=('miguel-de-cervantes-saavedra_don-quixote_john-ormsby',0.05,0.5,0.05,1.2),
 x_schwert=('thomas-malory_le-morte-darthur',0.05,0.75,0.1,0.75),
 x_ritter=('walter-scott_ivanhoe',0.08,0.92,0.08,1.25),
 x_lady=('william-hope-hodgson_the-night-land',0.08,0.98,0.02,1.7),
 x_reiter=('william-morris_the-house-of-the-wolfings',0.05,0.55,0.0,1.1),
 x_krone=('william-shakespeare_richard-ii',0.1,0.98,0.1,1.05),
 x_lear=('william-shakespeare_king-lear',0.25,0.75,0.0,1.2),
 x_flut=('charles-robert-maturin_melmoth-the-wanderer',0.25,0.75,0.0,0.95),
 w_nebel=('arthur-conan-doyle_the-hound-of-the-baskervilles',.52,.98,.05,.72), w_flut=('jack-london_the-sea-wolf',.22,.80,.50,.62))
TON=dict(b=((.55,.34,.14),.20),s=((.34,.42,.54),.30),f=((.62,.11,.06),.30),g=((.14,.50,.47),.33),x=((.44,.36,.26),.14)) # Farbton, Anteil
WEG=dict(w_ruhe=((.30,.42,.62),.22),w_blut=((.62,.17,.10),.8),w_nebel=((.45,.50,.54),.72),w_flut=((.24,.38,.46),.74))
def hole(q,n,pfad,datei):
    p=os.path.join(q,n+datei)
    if not os.path.exists(p): urllib.request.urlretrieve(R+n+'/master/'+pfad,p)
    return p
def bild(k,q,ziel):
    n,l,r,o,hell=K[k]; im=Image.open(hole(q,n,'images/cover.source.jpg','.jpg')).convert('RGB'); b=(r-l)*im.width; f=W/b; hoch=min(im.height*(1-o),H/f)
    im=im.crop((int(l*im.width),int(o*im.height),int(r*im.width),int(o*im.height+hoch))); hp=round(im.height*f); im=im.resize((W,hp),Image.LANCZOS)
    if f<1.2: im=im.filter(ImageFilter.UnsharpMask(1.2,45,2))
    a=(np.asarray(im,np.float32)/255)*1.; a=np.clip(a*hell,0,1.35); a=a/(1+.18*a**2); lum=(a@np.array([.30,.59,.11],np.float32))[...,None]
    c,t=WEG.get(k) or TON[k[0] if k[:2] in('b_','s_','f_','x_') else 'g']; t=.06 if k=='mechthild' else t; c=np.array(c,np.float32); c/=c@np.array([.30,.59,.11]); a=a*(1-t)+t*np.clip(lum*c,0,1)
    a=np.clip(a,0,1); a=a*.45+.55*(a*a*(3-2*a)) # Kontrast
    y,x=np.mgrid[0:hp,0:W].astype(np.float32); ende=min(hp-6,920); s=np.clip((ende-y)/(ende-520),0,1); s=s*s*(3-2*s); v=1-.55*np.clip(np.hypot((x-W/2)/(W*.62),(y-380)/640)-.55,0,1)**1.3
    g=np.zeros((H,W,3),np.float32); g[:]=np.array([.022,.018,.016]) if k[0]!='f' else np.array([.03,.012,.010]); g[:hp]=a*(s*v)[...,None]+g[:hp]*(1-s)[...,None]
    g+=np.random.default_rng(3).normal(0,.004,(H,W,1)); Image.fromarray((np.clip(g,0,1)*255).astype(np.uint8)).save(f'{ziel}/{k}.jpg',quality=86,optimize=True,progressive=True); print(k,f'Ausschnitt {b:.0f}px, Bild {hp} hoch',flush=True)
def quellen(q,ziel):
    z=['# Herkunft der Kartenbilder','','Alle Vorlagen sind gemeinfreie Gemälde, entnommen den Titelbildern von [Standard Ebooks](https://standardebooks.org). Zuschnitt und Farbe: `werkzeug/ladebild/gemaelde.py`.','','| Karte | Gemälde | Band |','|---|---|---|']
    for k,(n,*_) in K.items():
        t=re.sub(r'\s+',' ',re.sub('<[^>]*>','',html.unescape(open(hole(q,n,'src/epub/text/colophon.xhtml','.txt')).read()))); m=re.search(r'cover page is adapted from (.*?)\. The cover',t); z.append(f"| {k} | {re.sub(',+ a painting completed',',',m[1]).strip()} | {n} |")
    open(ziel+'/QUELLEN.md','w').write('\n'.join(z)+'\n')
if __name__=='__main__':
    q,ziel=sys.argv[1:3]; os.makedirs(q,exist_ok=True); [bild(k,q,ziel) for k in (sys.argv[3:] or K)]
    if len(sys.argv)<4: quellen(q,ziel)
