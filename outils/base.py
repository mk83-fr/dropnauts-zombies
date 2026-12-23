# Sculpture du soldat réaliste : formes implicites (SDF) -> maillages lissés, ombrage de contact cuit, export compact
import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a: np.array(a,dtype=np.float32)
L=lambda q: np.sqrt((q*q).sum(-1))
def ell(c,r):
    c,r=V(*c),V(*r)
    def f(p): q=(p-c)/r; k=L(q); g=L(q/r); return np.where(g>1e-6,k*(k-1)/np.maximum(g,1e-6),-r.min())
    return f
def cap(a,b,r1,r2=None):
    a,b=V(*a),V(*b); r2=r1 if r2 is None else r2; d=b-a; dd=(d*d).sum()+1e-9
    def f(p): t=np.clip(((p-a)@d)/dd,0,1); return L(p-a-t[...,None]*d)-(r1+(r2-r1)*t)
    return f
def box(c,h,r=.01,rot=None,bend=0):
    c,h=V(*c),V(*h)
    R=np.eye(3,dtype=np.float32) if rot is None else rot
    def f(p):
        q=(p-c)@R
        if bend: q=q.copy(); q[...,0]+=bend*q[...,2]**2
        q=np.abs(q)-(h-r); return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
    return f
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]],dtype=np.float32)
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]],dtype=np.float32)
def su(k,*F):                 # union douce
    def f(p):
        d=F[0](p)
        for g in F[1:]: e=g(p); h=np.clip(.5+.5*(e-d)/k,0,1); d=e+(d-e)*h-k*h*(1-h)
        return d
    return f
def u(*F): return lambda p: np.minimum.reduce([g(p) for g in F])
def sub(a,b,k=.004):
    def f(p): d,e=a(p),-b(p); h=np.clip(.5-.5*(e-d)/-k,0,1); h=np.clip(.5+.5*(e-d)/k,0,1); return d+(e-d)*h+k*h*(1-h)
    return f
def inter(a,b): return lambda p: np.maximum(a(p),b(p))
def dep(f,g): return lambda p: f(p)+g(p)
def sym(f):
    def g(p): q=p.copy(); q[...,2]=np.abs(q[...,2]); return f(q)
    return g
# bruit lisse
rng=np.random.RandomState(5); TB=rng.rand(32,32,32).astype(np.float32)
def noise(p,s,o=0):
    q=p*s+o*7.31+100; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); i&=31; j=(i+1)&31
    X,Y,Z=i[...,0],i[...,1],i[...,2]; A,B,C=j[...,0],j[...,1],j[...,2]; a,b,c=f[...,0],f[...,1],f[...,2]
    m=lambda u,v,t:u+(v-u)*t
    return m(m(m(TB[X,Y,Z],TB[A,Y,Z],a),m(TB[X,B,Z],TB[A,B,Z],a),b),m(m(TB[X,Y,C],TB[A,Y,C],a),m(TB[X,B,C],TB[A,B,C],a),b),c)
def plis(amp,s,sy=1.,o=0,w=None):    # plis de tissu : crêtes fines étirées
    sc=np.array([1,sy,1],dtype=np.float32)
    def g(p):
        q=p*sc; n=noise(q,s,o)+.5*noise(q,s*2.1,o+3); r=1-np.abs(2*n/1.5-1)*1.6; v=-amp*np.clip(r,-1,1)**3
        return v*(w(p) if w else 1)
    return g
def anneaux(amp,y0,l,s=95,o=0):     # plis serrés autour d'une articulation
    def g(p):
        a=np.arctan2(p[...,2],p[...,0]); y=p[...,1]+.012*np.sin(a*2+o)+.006*np.sin(a*5+o); return -amp*np.exp(-((p[...,1]-y0)/l)**2)*(.5+.5*np.sin(y*s*1.25+1.5*np.sin(a+o)))**2
    return g
def lisse(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
lin=lambda h: np.array([((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255],dtype=np.float32)**2.2
PARTS={}; GRP=['corps']
def groupe(g): GRP[0]=g
def cyl(c,ax,h,r,k=.002):
    c=V(*c); ax=V(*ax); ax=ax/np.linalg.norm(ax)
    def f(p): q=p-c; a=q@ax; d=np.stack([L(q-a[...,None]*ax)-(r-k),np.abs(a)-(h-k)],-1); return L(np.maximum(d,0))+np.minimum(d.max(-1),0)-k
    return f
def off(f,e): return lambda p: f(p)-e
def part(os,nom,f,lo,hi,pas,tris,mat,peint=None,fin=0):
    """fin : 0 = présent partout, 1 = absent de loin, 2 = seulement de près"""
    lo,hi=np.array(lo,float),np.array(hi,float); n=np.ceil((hi-lo)/pas).astype(int)+1
    ax=[lo[i]+np.arange(n[i])*pas for i in range(3)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
    D=np.empty(P.shape[:3],np.float32)
    for i in range(0,n[0],16): D[i:i+16]=f(P[i:i+16])
    b=[D[0].min(),D[-1].min(),D[:,0].min(),D[:,-1].min(),D[:,:,0].min(),D[:,:,-1].min()]
    if min(b)<0: print('  !! coupé',GRP[0],os,nom,['x0','x1','y0','y1','z0','z1'][int(np.argmin(b))],round(min(b),4))
    v0,t0,_,_=marching_cubes(D,0,spacing=(pas,)*3); v0=(v0+lo).astype(np.float32); e=pas*.6; N3=[]
    for lod,k in enumerate((1,.27,.065)):
        if lod>=3-fin: N3.append(None); continue
        T=max(20,int(tris*k)); v,t=v0,t0
        if len(t)>T: v,t=fs.simplify(v0,t0.astype(np.int32),target_reduction=1-T/len(t0),agg=3 if lod==0 else 5)
        v=np.asarray(v,np.float32); t=np.asarray(t)
        if len(t)<4: N3.append(None); continue
        G=np.stack([f(v+d)-f(v-d) for d in np.eye(3,dtype=np.float32)*e*(1 if lod==0 else 2.5)],-1); N=G/np.maximum(L(G)[...,None],1e-9)
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
        if (fn*N[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
        N3.append((v,N,t))
    PARTS[(GRP[0],os,nom)]=dict(lods=N3,f=f,mat=mat,peint=peint)
def exporter(path):
    O={}; enc=lambda a: base64.b64encode(a.tobytes()).decode(); tot={}
    for (g,os,nom),p in PARTS.items():
        S=[q['f'] for k,q in PARTS.items() if k[1]==os and k[0] in (g,'corps')]; E=dict(os=os,nom=nom,mat=p['mat'],lods=[])
        for lod,M in enumerate(p['lods']):
            if M is None: E['lods'].append(0); continue
            v,n,t=M; oc=np.zeros(len(v),np.float32)
            for h,w in ((.006,1.),(.015,.8),(.03,.6),(.055,.45)):
                q=v+n*h; d=np.minimum.reduce([f(q) for f in S]); oc+=w*np.clip(1-d/h,0,1)
            ao=np.clip(1-.42*oc,.22 if lod==0 else .4,1)*(.86+.14*(n[:,1]*.5+.5))
            col=(p['peint'](v,n) if p['peint'] is not None else np.ones((len(v),3),np.float32))*ao[:,None]
            sc=float(np.abs(v).max())*1.0001; nb=len(t)*(2 if os in('brasH','avantBras','main','cuisse','tibia','pied') else 1); tot.setdefault(g,[0,0,0])[lod]+=nb
            E['lods'].append(dict(s=round(sc,5),v=enc((v/sc*32767).astype('<i2')),n=enc((n*127).astype('i1')),c=enc((np.clip(col,0,1)**(1/2.2)*255).astype('u1')),t=enc(t.astype('<u2'))))
        O.setdefault(g,[]).append(E)
    open(path,'w').write('// Généré par outils/soldat.py : pièces sculptées du soldat réaliste, en trois niveaux de détail\nexport const MODELE = '+json.dumps(O,separators=(',',':'))+';\n')
    for g,x in tot.items(): print(g,x)
