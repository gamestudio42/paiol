"""Kit de costura do Paiol: transforma uma estampa e um recorte em pano costurado.
Medidas em pixels da imagem final, que e feita no dobro do tamanho de tela."""
import numpy as np, cv2, math
from scipy.ndimage import distance_transform_edt as edt
rng=np.random.default_rng(1890)
hexa=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
# ---- estampas (todas emendam)
def liso(cor,n=640): return np.broadcast_to(hexa(cor),(n,n,3)).copy()
def xadrez(a,b,q=20,n=640):
    k=((np.arange(n)//q)%2).astype(np.float32);m=(k[:,None]+k[None])/2
    return hexa(a)*(1-m[...,None])+hexa(b)*m[...,None]
def poa(a,b,passo=40,r=8,n=640):
    im=np.zeros((n*2,n*2,3),np.uint8);im[:]=hexa(a)
    p=passo*2
    for j in range(-1,n*2//p+2):
        for i in range(-1,n*2//p+2):
            for dx,dy in((0,0),(p//2,p//2)): cv2.circle(im,(i*p+dx,j*p+dy),r*2,tuple(map(float,hexa(b))),-1,cv2.LINE_AA)
    return cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)
def listra(cores,q=16,n=640):
    k=(np.arange(n)//q)%len(cores);return np.broadcast_to(np.stack([hexa(c) for c in cores])[k][None],(n,n,3)).copy()
def recorte(est,h,w,ox=0,oy=0,esc=1.0,ang=0):
    if esc!=1 or ang:
        y,x=np.mgrid[0:h,0:w].astype(np.float32);c,s=math.cos(ang),math.sin(ang);n=est.shape[0]
        u=((x*c-y*s)/esc+ox)%n;v=((x*s+y*c)/esc+oy)%n
        big=cv2.copyMakeBorder(est,2,2,2,2,cv2.BORDER_WRAP);
        return cv2.remap(big if esc>.6 else cv2.GaussianBlur(big,(0,0),.5/esc),u+2,v+2,cv2.INTER_LINEAR)
    n=est.shape[0];return est[np.ix_((np.arange(h)+oy)%n,(np.arange(w)+ox)%n)]
# ---- pontos
def tracejar(pts,ponto=16,vao=9,fechado=False,fase=0):
    pts=np.asarray(pts,np.float32)
    if fechado: pts=np.vstack([pts,pts[:1]])
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))];L=d[-1];n=max(1,round(L/(ponto+vao)));p=L/n;f=ponto/(ponto+vao)
    at=lambda t:(np.interp(t,d,pts[:,0]),np.interp(t,d,pts[:,1]))
    out=[]
    for i in range(n):
        a=i*p+p*(1-f)/2+fase;out.append([at(a+p*f*k/5) for k in range(6)])
    return out
def contorno(masc,dentro):
    d=edt(np.pad(masc,1)>.5)[1:-1,1:-1];m=(d>dentro).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    out=[]
    for c in cs:
        c=c[:,0].astype(np.float32)
        if len(c)<30: continue
        k=np.ones(9)/9;out.append(np.stack([np.convolve(np.r_[c[-4:,i],c[:,i],c[:4,i]],k,'valid') for i in(0,1)],1))
    return out
def tracos(h,w,ps,esp):
    im=np.zeros((h*2,w*2),np.uint8)
    for s in ps: cv2.polylines(im,[np.round(np.array(s)*2*16).astype(np.int32)],False,255,max(1,round(esp*2)),cv2.LINE_AA,4)
    return cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def ruido(h,w,s): 
    q=max(1,int(s//3));n=rng.standard_normal((h//q+2,w//q+2)).astype(np.float32);n=cv2.GaussianBlur(n,(0,0),s/q);n/=n.std()+1e-6
    return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def desloca(a,d):
    b=np.zeros_like(a);b[d[0]:,d[1]:]=a[:a.shape[0]-d[0],:a.shape[1]-d[1]];return b
def luz(alt): 
    gy,gx=np.gradient(alt);return 1+np.clip(-(gx*.62+gy*.78)*-1,-.6,.6)
# ---- pano
def pano(est,masc,pontos=(),linha='#fffafb',esp=4.2,fofo=16,alto=7,ruga=1.0,trama=.035,altura=None,franzir=2.6):
    h,w=masc.shape;d=edt(np.pad(masc,1)>.5)[1:-1,1:-1].astype(np.float32)
    a=alto*(1-np.exp(-d/fofo))
    if altura is not None: a=a+altura
    if ruga: a=a+ruga*ruido(h,w,16)*.9
    T=tracos(h,w,pontos,esp) if len(pontos) else None
    if T is not None:
        L=tracos(h,w,pontos,esp*1.6);g=cv2.GaussianBlur(L,(0,0),esp*1.1);a=a-g*franzir*1.6
        if ruga: a=a+cv2.GaussianBlur(L,(0,0),esp*3)*ruido(h,w,5)*ruga*2.2
    y,x=np.mgrid[0:h,0:w];tr=((x%4<2)^(y%4<2)).astype(np.float32)-.5
    s=luz(a)*(1+trama*tr*1.6+trama*.55*rng.standard_normal((h,w)).astype(np.float32))
    c=est*s[...,None]
    if T is not None:
        so=desloca(cv2.GaussianBlur(T,(0,0),2.0),(3,2));c=c*(1-.42*np.clip(so,0,1)[...,None])
        ht=cv2.GaussianBlur(T,(0,0),1.0)*4.5;fio=1+.10*np.sin((x+y)*1.55)
        c=c*(1-T[...,None])+hexa(linha)*(luz(ht)*fio)[...,None]*T[...,None]
    return np.dstack([np.clip(c,0,255),np.clip(masc,0,1)*255]).astype(np.float32)
def por(base,cima,x=0,y=0,sombra=.35,desf=(3,2),bl=4):
    """cola um pano sobre outro, com sombra curta"""
    H,W=base.shape[:2];lay=np.zeros((H,W,4),np.float32);h,w=cima.shape[:2]
    x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+w),min(H,y+h);lay[y0:y1,x0:x1]=cima[y0-y:y1-y,x0-x:x1-x]
    A=lay[...,3]/255
    if sombra:
        s=desloca(cv2.GaussianBlur(A,(0,0),bl),desf)*sombra;ba=base[...,3]/255
        base=base.copy();oa=ba+s*(1-ba);rgb=(base[...,:3]*(ba*(1-s))[...,None])+hexa('#3a0c1c')*s[...,None]*.0+hexa('#3a0c1c')*((s*(1-ba))+(s*ba))[...,None]*.6
        base=np.dstack([rgb/np.maximum(oa,1e-4)[...,None],oa*255])
    ba=base[...,3]/255;oa=A+ba*(1-A)
    return np.dstack([(lay[...,:3]*A[...,None]+base[...,:3]*(ba*(1-A))[...,None])/np.maximum(oa,1e-4)[...,None],oa*255]).astype(np.float32)
def caixa(h,w,r,m=0,bico=0,passo=16):
    """retangulo de cantos redondos, ou de borda picotada"""
    S=4;im=np.zeros((h*S,w*S),np.uint8)
    if bico:
        def z(L): 
            n=round(L/passo);return [(i*passo/2,bico if i%2 else 0) for i in range(2*n+1)]
        P=[(x+0,d+m) for x,d in z(w)]+[(w-m-d,y) for y,d in z(h)][1:]+[(w-x,h-m-d) for x,d in z(w)][1:]+[(m+d,h-y) for y,d in z(h)][1:]
        P=[(min(max(x,m),w-m),min(max(y,m),h-m)) for x,y in P]
        cv2.fillPoly(im,[np.round(np.array(P)*S).astype(np.int32)],255)
    else:
        a,b,c,d=m*S,m*S,(w-m)*S,(h-m)*S;R=min(r*S,(c-a)//2,(d-b)//2)
        cv2.rectangle(im,(a+R,b),(c-R,d-1),255,-1);cv2.rectangle(im,(a,b+R),(c-1,d-R),255,-1)
        for x in(a+R,c-R-1):
            for y in(b+R,d-R-1): cv2.circle(im,(x,y),R,255,-1)
    return cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def disco(n,r): 
    y,x=np.mgrid[0:n,0:n];return np.clip(r+.5-np.hypot(x-(n-1)/2,y-(n-1)/2),0,1).astype(np.float32)
def fuxico(est,n,r,pregas=22):
    """circulo de pano franzido no meio"""
    y,x=np.mgrid[0:n,0:n].astype(np.float32);cx=(n-1)/2;R=np.hypot(x-cx,y-cx);t=np.arctan2(y-cx,x-cx)
    lob=r*(1+.018*np.sin(t*pregas+.6)+.012*np.sin(t*9))
    m=np.clip(lob-R+.5,0,1)
    k=np.clip(1-R/r,0,1);f=np.abs(np.sin(t*pregas/2+.7*np.sin(t*5)+ .5*k*3));a=f**.7*(3+13*k**.8)*np.clip(R/18,0,1)
    a=a-22*np.exp(-(R/(r*.13))**2)
    u=(t/(2*math.pi)*est.shape[1]*2)%est.shape[1];
    q=recorte(est,n,n,esc=.62)
    return pano(q,m,fofo=20,alto=16,ruga=.5,altura=a)
def salvar(p,im,q=92): 
    cv2.imwrite(p,cv2.cvtColor(im.clip(0,255).astype(np.uint8),cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_WEBP_QUALITY,q] if p.endswith('webp') else [])
def abrir(p): return cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB).astype(np.float32)
