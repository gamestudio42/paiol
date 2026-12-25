# A roca costurada da tela inicial, retalho por retalho, na ordem em que se costura. E a mesma imagem que o jogo mostra atras do menu.
import mesa as M
from mesa import *
def monta():
    # ceu em arcos de retalho ao redor do sol
    sx,sy=800,470
    cola([(-20,-20),(1620,-20),(1620,700),(-20,700)],E['ceu1'],dentro=0,sombra=0,alto=2)
    fx=['ceu2','ceu3','ceu6','ceu4','ceu5']
    for i,R in enumerate((800,660,530,415,315)):
        arco=lambda r,a,b:[(sx-r,820)]+[(sx+r*math.cos(t),sy+60+r*math.sin(t)*.92) for t in np.linspace(a,b,90)]+[(sx+r,820)]
        cola(arco(R,math.pi,math.pi*2),E[fx[i]],'#fffafb' if i<3 else '#d9502f',esc=.62 if i==2 else 1,dentro=7,alto=8,fofo=14,extra=[arco(R-18-14*k,math.pi,2*math.pi) for k in (3,)])
    fux(sx,sy+10,222,E['poamar'],None,1)
    # nuvens
    def nuvem(x,y,k,e='nata'): cola(curva([(x+a*k,y+b*k) for a,b in ((0,0),(20,-28),(60,-34),(90,-58),(140,-52),(165,-24),(205,-22),(218,4),(110,10))]),E[e],'#e2487c',dentro=5)
    nuvem(110,190,1.15);nuvem(1230,150,1.2,'claro');nuvem(1010,70,.55);nuvem(395,85,.6,'claro')
    # morros
    on=lambda y,a,f,ph,x0=-20,x1=1620,n=60:[(x,y+a*math.sin(x*f+ph)+a*.4*math.sin(x*f*2.3+ph*2)) for x in np.linspace(x0,x1,n)]
    def morro(y,a,f,ph,e,li='#fffafb',linhas=0,passo=26,**k):
        t=on(y,a,f,ph);cola(t+[(1620,940),(-20,940)],E[e],li,extra=[[(x,b+passo*(i+1)+ (x-800)*(i*.012)) for x,b in t] for i in range(linhas)],dentro=7,fofo=14,alto=10,**k)
    morro(560,26,.0062,.6,'poazul',linhas=2)
    morro(596,30,.0051,2.4,'mata2',linhas=3)
    morro(640,22,.0047,4.2,'mata3',linhas=2,esc=1.2)
    # rocas em retalho no morro do meio
    cola(curva([(520,640),(700,618),(880,628),(860,690),(690,700),(540,690)],n=200),E['poamar'],'#c72d65',extra=[[(530+20*k,700),(560+34*k,610)] for k in range(1,10)])
    cola([(885,628),(1090,612),(1120,684),(880,694)],E['xverde'],extra=[[(890,650),(1110,636)],[(888,670),(1115,658)]])
    morro(708,18,.0044,1.0,'lima',li='#2f8a57',linhas=4,passo=30,ang=.12)
    # estrada de terra
    cola(curva([(600,990),(790,868),(990,812),(1190,788),(1262,784),(1280,796),(1110,830),(985,888),(900,990)],n=300),E['terra'],'#ffe0a3',dentro=7)
    # mangueira
    cola([(232,800),(250,640),(222,560),(262,600),(282,540),(292,610),(330,570),(300,660),(318,800)],E['tronco'],'#f2a93b',dentro=5)
    for x,y,r,e in ((165,560,86,'mata2'),(400,560,82,'mata'),(280,450,104,'mata3'),(180,470,70,'capim'),(385,465,72,'mata2'),(285,560,88,'capim')):
        cola([(x+r*(1+.07*math.sin(t*7+x))*math.cos(t),y+r*.88*(1+.07*math.sin(t*7+x))*math.sin(t)) for t in np.linspace(0,6.283,90,endpoint=False)],E[e],'#fffafb',dentro=8,fofo=18,alto=14)
    for x,y in ((140,590),(230,505),(330,420),(395,520),(310,610),(210,415),(440,595),(270,560)): fux(x,y,17,E['poamar'],'#d9502f')
    # casa
    def casa(x,y):
        P=lambda *a:[(x+u,y+v) for u,v in a]
        cola(P((20,0),(250,0),(250,120),(20,120)),E['nata'],'#e2487c',dentro=0)
        cola(P((20,92),(250,92),(250,122),(20,122)),E['anil'],dentro=5)
        cola(P((112,24),(152,24),(152,120),(112,120)),E['anil'],dentro=5)
        for u in(46,184):
            cola(P((u-6,30),(u+42,30),(u+42,78),(u-6,78)),E['anil'],dentro=0);cola(P((u,36),(u+36,36),(u+36,72),(u,72)),E['xadrez'],None or '#fffafb',dentro=0)
        cola(P((-14,14),(40,-66),(232,-66),(284,14)),E['vermelha'],esc=.7,dentro=7,extra=[P((14,-26),(256,-26))])
        cola(P((196,-100),(222,-100),(222,-56),(196,-56)),E['terra'],dentro=0)
    casa(455,640)
    # paiol, sobre esteios
    xad=xadrez('#ffd04a','#f0a92e',4)
    def paiol(x,y,k=1):
        P=lambda *a:[(x+u*k,y+v*k) for u,v in a]
        for u in(28,120,212,296): cola(P((u,150),(u+20,150),(u+24,214),(u-4,214)),E['tronco'],'#f2a93b',dentro=0)
        cola(P((14,20),(318,20),(318,160),(14,160)),E['mel'],'#7a4326',dentro=6,extra=[P((14+30*i,24),(14+30*i,156)) for i in range(1,10)])
        cola(P((132,58),(202,58),(202,158),(132,158)),E['tronco'],'#f2a93b',dentro=6);
        for a,b in((146,92),(164,86),(182,92),(140,112),(156,108),(174,108),(191,112)):
            cola(curva([(x+(a+c*9)*k,y+(b+20+d*24)*k) for c,d in((0,-1),(1,.2),(0,1),(-1,.2))],n=40),xad,'#d9502f',dentro=0,alto=5)
        cola(P((-34,46),(50,-104),(286,-104),(366,46)),E['palha'],'#7a4326',ang=1.57,dentro=8,extra=[P((-14,14),(346,14)),P((8,-26),(326,-26)),P((30,-66),(306,-66))],fofo=16,alto=13)
        cola(P((40,-120),(296,-120),(304,-90),(32,-90)),E['rosa'],esc=.6,dentro=6)
        cola(P((148,156),(186,156),(194,226),(140,226)),E['mel'],'#7a4326',dentro=0,extra=[P((140,168+13*i),(196,168+13*i)) for i in range(5)])
    paiol(1090,560,1.12)
    # varal da mangueira ate a casa, e bandeirinhas ate o paiol
    def varal(a,b,q,es,tam=(34,44),bandeira=False):
        t=np.linspace(0,1,80);cu=np.stack([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+q*4*t*(1-t)],1)
        f=lambda u:(np.interp(u,t,cu[:,0]),np.interp(u,t,cu[:,1]))
        T=tracos(M.H,M.W,[cu*M.S],3.2);M.C=por(M.C,np.dstack([np.broadcast_to(hexa('#fff0d6'),(M.H,M.W,3)),T*255]).astype(np.float32),0,0,.35,(3,2),2);M.anota(None,0,0,0,0,M.W,M.H)
        n=len(es)
        for i,e in enumerate(es):
            u=(i+.7)/(n+.4);x,y=f(u);w,h=tam;x2,y2=f(min(1,u+w/abs(b[0]-a[0])))
            p=[(x,y-2),(x2,y2-2),(x2+1,y2+h),((x+x2)/2,(y+y2)/2+h*.62),(x-1,y+h)] if bandeira else [(x,y-2),(x2,y2-2),(x2+3,y2+h),(x+2,y+h+2)]
            cola(p,E[e],'#fffafb' if e not in('clara','claro','nata','listra') else '#e2487c',esc=.5 if e in('rosa','vermelha','azul','amarela','clara') else .7,dentro=4,alto=5,fofo=6)
    varal((734,600),(1072,592),34,['rosa','poamar','azul','xadrez','verde','amarela','poa','clara'],(26,32),True)
    G_=['vermelha','poamar','verde','rosa','azul','xadrez','amarela','poa','clara','xverde']
    varal((-30,40),(500,-6),62,G_[:9],(44,58),True);varal((1100,-6),(1630,40),62,G_[::-1][:9],(44,58),True)
    # galinhas
    def galinha(x,y,k,e,v=1):
        P=lambda a:[(x+u*k*v,y+w*k) for u,w in a]
        for u in(-3,7): cola(P(((u,14),(u+3,14),(u+3,28),(u,28))),E['mel'],dentro=0,alto=3)
        cola(P(((16,-28),(17,-42),(22,-36),(26,-43),(29,-36),(33,-38),(32,-26))),E['vermelha'],dentro=0,alto=4)
        cola(curva(P(((-34,-30),(-22,-13),(-4,-10),(9,-18),(17,-32),(29,-33),(34,-22),(31,-6),(22,12),(4,20),(-17,15),(-31,-6)))),E[e],'#e2487c' if e in('nata','clara') else '#fffafb',esc=.6,dentro=4,alto=7,fofo=8)
        cola(P(((32,-26),(43,-20),(32,-16))),E['mel'],dentro=0,alto=3)
    galinha(630,800,1.15,'clara');galinha(560,826,1.05,'poa');galinha(1035,836,1.2,'nata',-1)
    # canteiro de flores de chita na frente
    morro(846,16,.0058,3.0,'mata',linhas=1)
    for a in((60,840,120,-.7),(120,870,150,-.25),(40,900,110,.1),(330,880,100,-.9),(300,900,110,-2.3),(1370,890,120,-2.5),(1500,850,130,-2.2),(1560,880,120,-1.1),(1330,900,90,-1.0),(470,890,80,-.6),(1200,892,90,-2.4)): folha(*a)
    flor(92,836,104,6,'ceu2','clara');flor(262,872,72,5,'vermelha','claro',rot=.4,l='#ffe1ea');flor(398,884,50,5,'poamar','ceu4',rot=.2,l='#c72d65')
    flor(1512,838,108,6,'pink','ceu3',rot=.2);flor(1338,876,70,5,'nata','claro',rot=.5,l='#e2487c');flor(1216,890,46,5,'poamar','ceu4',l='#c72d65');flor(18,720,48,5,'poamar','ceu4',l='#c72d65');flor(1584,706,52,5,'nata','ceu3',l='#e2487c')
def clareia():
    """a luz do sol por cima de tudo"""
    sx,sy=800,470;yy,xx=np.mgrid[0:M.H,0:M.W].astype(np.float32);d=np.hypot((xx-sx*M.S)/(M.W*.62),(yy-sy*M.S)/(M.H*.80));g=np.clip(1.10-.34*np.clip(d-.12,0,1.2)**1.35,.55,1.12)
    return np.stack([g,g**1.35,g**1.15],2).astype(np.float32)
