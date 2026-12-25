# A mesa de costura das aberturas: corta um pano no formato pedido, pesponta e cola sobre os outros.
# Veio da capa do jogo (docs/IDENTITY.md); as medidas sao em unidades de 1600 x 900.
import os
from pano import *
import pano as pano_
from scipy.interpolate import splprep,splev
D=os.path.abspath(os.path.dirname(__file__)+'/../tecidos')+'/';S=1.5;W,H=2400,1350
E={n:abrir(D+n+'.png') for n in 'rosa vermelha azul amarela clara xadrez xverde poa poazul poamar listra verde pink claro'.split()}
E.update(nata=liso('#fffafb'),creme=liso('#fff0d6'),mel=liso('#f2a93b'),palha=listra(['#f0b94a','#e6a838','#f6cb6a','#dd9a2c'],8),telha=listra(['#d9502f','#c94426'],14),terra=liso('#d8693c'),tronco=liso('#7a4326'),anil=liso('#1f4f9c'),jab=liso('#4a1226'),
 capim=poa('#5fae4e','#a9d977',28,4),mata=liso('#2f8a57'),mata2=poa('#237a55','#6fc48a',36,5),mata3=xadrez('#74b356','#3f8c49',18),lima=listra(['#8fbc4c','#7bab42'],20),ceu1=poa('#1f4f9c','#4f86cf',44,6),ceu2=liso('#2a8fae'),ceu3=poa('#e2487c','#ff9dbb',40,6),ceu6=liso('#ee7a45'),ceu4=poa('#ffb27a','#ffd3ab',36,5),ceu5=liso('#ffe0a3'))
C=np.zeros((H,W,4),np.float32);DIARIO=None
def comeca(s=1.5,w=2400,h=1350,diario=False,semente=1890):
    """mesa limpa: s pixels por unidade, e a tela tem 1600 x 900 unidades"""
    global C,S,W,H,DIARIO
    S,W,H=s,w,h;C=np.zeros((h,w,4),np.float32);DIARIO=[] if diario else None;pano_.rng=np.random.default_rng(semente)
def anota(im,x,y,X0,Y0,X1,Y1):
    """guarda cada retalho e como a mesa ficou depois dele, para a animacao"""
    if DIARIO is not None: DIARIO.append((None if im is None else im.clip(0,255).astype(np.uint8),x,y,(X0,Y0,X1,Y1),C[Y0:Y1,X0:X1].clip(0,255).astype(np.uint8)))
def tira():
    """o que esta na mesa vira uma peca solta: (imagem, x, y)"""
    a=np.argwhere(C[...,3]>4);(y0,x0),(y1,x1)=a.min(0),a.max(0)+1;return C[y0:y1,x0:x1].copy(),int(x0),int(y0)
def curva(p,fech=True,n=400,s=0):
    p=np.array(p,float);p=np.vstack([p,p[:1]]) if fech else p
    t,_=splprep(p.T,s=s,per=fech,k=min(3,len(p)-1));return np.array(splev(np.linspace(0,1,n),t)).T
def cola(p,est,linha='#fffafb',esc=1,ang=0,dentro=6,extra=(),pesp=True,sombra=.4,alto=8,fofo=10,ruga=.8,ox=None,buracos=(),desf=(4,3),bl=5,trama=.035):
    global C
    p=np.array(p,float)*S;x0,y0=np.floor(p.min(0)).astype(int)-14;x1,y1=np.ceil(p.max(0)).astype(int)+14
    x0,y0=max(x0,-60),max(y0,-60);x1,y1=min(x1,W+60),min(y1,H+60);w,h=x1-x0,y1-y0
    m=np.zeros((h*2,w*2),np.uint8);q=lambda a:[np.round((np.array(a)-[x0,y0])*32).astype(np.int32)]
    cv2.fillPoly(m,q(p),255,cv2.LINE_AA,4)
    for b in buracos: cv2.fillPoly(m,q(np.array(b,float)*S),0,cv2.LINE_AA,4)
    m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    ps=[]
    if dentro: ps=[s for c in contorno(m,dentro*S) for s in tracejar(c,12,8,True)]
    for e in extra:
        e=np.array(e,float)*S-[x0,y0]
        ps+=[s for s in tracejar(e,12,9) if all(0<=a<w and 0<=b<h and m[int(b),int(a)]>.9 for a,b in s)]
    im=pano(recorte(est,h,w,*(ox or (int(pano_.rng.integers(640)),int(pano_.rng.integers(640)))),esc=esc,ang=ang),m,ps,linha,esp=3.4,alto=alto,fofo=fofo,ruga=ruga,trama=trama)
    X0,Y0,X1,Y1=max(0,x0-16),max(0,y0-16),min(W,x1+24),min(H,y1+28)
    C[Y0:Y1,X0:X1]=por(C[Y0:Y1,X0:X1],im,x0-X0,y0-Y0,sombra,desf,bl);anota(im,x0,y0,X0,Y0,X1,Y1)
def fux(x,y,r,est,meio='#ffd04a',esc=.62):
    global C
    n=int(r*2*S)+16;f=fuxico(recorte(est,640,640,esc=1),n,r*S,22 if r>40 else 13)
    if meio:
        k=pano(liso(meio)[:n,:n],disco(n,r*S*.27),fofo=5,alto=6,ruga=.3);f=por(f,k,0,0,.4,(2,2),3)
    a,b=int(x*S-n/2),int(y*S-n/2);X0,Y0,X1,Y1=max(0,a-20),max(0,b-20),min(W,a+n+20),min(H,b+n+26)
    C[Y0:Y1,X0:X1]=por(C[Y0:Y1,X0:X1],f,a-X0,b-Y0,.45,(5,4),6);anota(f,a,b,X0,Y0,X1,Y1)
def folha(x,y,l,t,e='mata3'):
    c,s=math.cos(t),math.sin(t);q=[(0,0),(l*.3,-l*.2),(l*.7,-l*.18),(l,0),(l*.7,l*.18),(l*.3,l*.2)]
    cola(curva([(x+u*c-v*s,y+u*s+v*c) for u,v in q],n=90),E[e],'#fffafb',dentro=0,extra=[[(x+l*.1*c,y+l*.1*s),(x+l*.9*c,y+l*.9*s)]],alto=8)
def flor(x,y,r,n,e1,e2,mi='#ffd04a',rot=0,l='#fffafb'):
    f=lambda R,ro:[(x+R*(.80+.24*abs(math.cos((t+ro)*n/2)))*math.cos(t),y+R*(.80+.24*abs(math.cos((t+ro)*n/2)))*math.sin(t)) for t in np.linspace(0,6.283,160,endpoint=False)]
    cola(f(r,rot),E[e1],l,dentro=6,fofo=16,alto=14,extra=[[(x+r*.3*math.cos(t),y+r*.3*math.sin(t)),(x+r*.92*math.cos(t),y+r*.92*math.sin(t))] for t in [2*math.pi*i/n+math.pi/n-rot for i in range(n)]])
    cola(f(r*.56,rot+.3),E[e2],'#e2487c',dentro=5,alto=10);fux(x,y,r*.24,E['poamar'],mi)
