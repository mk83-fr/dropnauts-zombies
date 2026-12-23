# Sculpture des infectés : couches implicites (peau, muscle, os, tissu) fondues en une surface par région.
# Repère de sculpture : x = avant, y = haut (sol = 0), z = côté ; à l'export X = -z, Y = y, Z = x.
from base import *
import os, sys
tr=lambda f,o,R=None: (lambda p:f((p-V(*o))@(np.eye(3,dtype=np.float32) if R is None else R)))
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]],dtype=np.float32)
def n3(p,s,o=0): return .6*noise(p,s,o)+.4*noise(p,s*2.17,o+5)
def cut(f,*G,k=.004):
    for g in G: f=sub(f,g,k)
    return f
def rug(f,amp,s,o=0): return dep(f,lambda p:amp*(noise(p,s,o)-.5)*2)
Z=dict(peau=0,haut=1,veste=2,bas=3,chaussure=4,cheveux=5,peint=6,accent=7,lueur=8,cuir=9)
HAUT_HANCHE=.90
J=dict(hanche=(0,.90,.095),genou=(.012,.49,.1),cheville=(-.02,.085,.1),orteil=(.14,.02,.108),epaule=(-.008,1.405,.178),coude=(-.014,1.13,.226),main=(.02,.885,.252),cou=(-.012,1.475,0),tete=(.004,1.56,0),mach=(.0,1.628,0),sommet=1.78)
REG={}
SANG=lin(0x4d0c0b)
import zlib
CH=os.environ.get('SEUL','')
TACHES=[]
def region(nom,genre,couches,lo,hi,pas,tris,sang=None,cote=0,lods=(1,.21,.05),J_=None):
    if CH and not any(nom.startswith(x) for x in CH.split(',')): return
    TACHES.append(((nom,genre,couches,lo,hi,pas,tris,sang,cote,lods),ETAT()))
ETAT=lambda:None
RESTAURE=lambda e:None
def _region(nom,genre,couches,lo,hi,pas,tris,sang=None,cote=0,lods=(1,.21,.05)):
    F=[c[0] for c in couches]; f=u(*F); lo,hi=np.array(lo,float),np.array(hi,float); n=np.ceil((hi-lo)/pas).astype(int)+1
    ax=[lo[i]+np.arange(n[i])*pas for i in range(3)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32); D=np.empty(P.shape[:3],np.float32)
    for i in range(0,n[0],16): D[i:i+16]=f(P[i:i+16])
    b=[D[0].min(),D[-1].min(),D[:,0].min(),D[:,-1].min(),D[:,:,0].min(),D[:,:,-1].min()]
    if min(b)<0: print('  !! coupé',nom,[['x0','x1','y0','y1','z0','z1'][i] for i in range(6) if b[i]<0],round(float(min(b)),4))
    v0,t0,_,_=marching_cubes(D,0,spacing=(pas,)*3); v0=(v0+lo).astype(np.float32)
    # on ne garde que les gros morceaux (les miettes du bruit sont jetées)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    m=coo_matrix((np.ones(len(t0)*2),(np.r_[t0[:,0],t0[:,1]],np.r_[t0[:,1],t0[:,2]])),shape=(len(v0),)*2); _,lab=connected_components(m,False); cnt=np.bincount(lab); keep=cnt[lab]>max(60,len(v0)*.0015); t0=t0[keep[t0[:,0]]]
    use=np.unique(t0); idx=-np.ones(len(v0),int); idx[use]=np.arange(len(use)); v0=v0[use]; t0=idx[t0]
    out=[]
    for lod,k in enumerate(lods):
        T=max(24,int(tris*k)); v,t=v0,t0
        if len(t)>T: v,t=fs.simplify(v0,t0.astype(np.int32),target_reduction=1-T/len(t0),agg=3 if lod==0 else 5)
        v=np.asarray(v,np.float32); t=np.asarray(t); e=pas*.6*(1 if lod==0 else 2.5)
        G=np.stack([f(v+d)-f(v-d) for d in np.eye(3,dtype=np.float32)*e],-1); N=G/np.maximum(L(G)[...,None],1e-9)
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
        if (fn*N[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
        vals=np.stack([g(v-N*pas*.15) for g in F],-1); who=vals.argmin(-1)
        oc=np.zeros(len(v),np.float32)
        for h,w in ((.006,.9),(.015,.8),(.035,.65),(.07,.5)): oc+=w*np.clip(1-f(v+N*h)/h,0,1)
        ao=np.clip(1-.40*oc,.16 if lod==0 else .34,1)*(.86+.14*(N[:,1]*.5+.5))
        col=np.ones((len(v),3),np.float32); zone=np.zeros(len(v),np.uint8); s=np.clip(sang(v,N),0,1) if sang else np.zeros(len(v),np.float32); s=np.broadcast_to(s,(len(v),)).copy()
        for i,c in enumerate(couches):
            m=who==i
            if not m.any(): continue
            zone[m]=Z[c[1]]
            if c[2] is not None: col[m]=c[2](v[m],N[m])
            if c[1] in('peint','lueur') and len(c)>3: s[m]*=c[3]
        col=col*ao[:,None]; out.append((v,N,t,col,zone,s*.92))
    print(nom,[len(o[2]) for o in out],flush=True); return nom,dict(genre=genre,cote=cote,lods=out)
def _un(i): RESTAURE(TACHES[i][1]); return _region(*TACHES[i][0])
def tout():
    import multiprocessing as mp
    with mp.get_context('fork').Pool(2) as p:
        for n,r in p.imap_unordered(_un,range(len(TACHES)),1): REG[n]=r
enc=lambda a: base64.b64encode(a.tobytes()).decode()
def gab(j,**k): f=lambda v:[-v[2],v[1],v[0]]; return {**{a:(f(b) if isinstance(b,tuple) else b) for a,b in j.items()},**k}
GAB={'normal':gab(J)}
def sauver(path):
    tout(); O={}
    if CH and os.path.exists(path): O=json.load(open(path))['pieces']
    for nom,r in REG.items():
        E=dict(g=r['genre'],l=[])
        for v,N,t,c,z,s in r['lods']:
            v=np.stack([-v[:,2],v[:,1],v[:,0]],-1); N=np.stack([-N[:,2],N[:,1],N[:,0]],-1); o=v.min(0); k=float((v-o).max())*1.0001
            E['l'].append(dict(o=[round(float(x),5) for x in o],s=round(k,5),v=enc(((v-o)/k*65535).astype('<u2')),n=enc((N*127).astype('i1')),c=enc((np.clip(c,0,1)**(1/2.2)*255).astype('u1')),z=enc(z),b=enc((s*255).astype('u1')),t=enc(t.astype('<u2'))))
        O[nom]=E
    json.dump(dict(gabarits=GAB,pieces=O),open(path,'w'),separators=(',',':')); print(path,os.path.getsize(path))
# ---------- peintures ----------
def tavelures(v,s=40,a=.25,o=0): return (1-a+2*a*n3(v,s,o))[:,None]
def p_peau(v,n,fonce=0):      # peau morte : marbrures, veines, bleus ; multiplicateur de la teinte de peau
    c=np.ones((len(v),3),np.float32)*tavelures(v,28,.16)*tavelures(v,130,.09,3)
    ve=1-np.abs(2*noise(v+.03*n3(v,30,9)[:,None],26,11)-1); ve=np.clip((ve-.93)/.07,0,1)*(noise(v,9,2)>.45); c=c*(1-ve[:,None]*np.array([.34,.26,.16]))
    bl=np.clip((n3(v,11,21)-.6)/.14,0,1)[:,None]; return np.clip(c*(1-bl*np.array([.32,.42,.24])),0,1.2)*.94
def p_muscle(v,n): f=.5+.5*np.sin(v[:,1]*520+9*noise(v,60)); return lin(0x6d1a17)*(.55+.55*f[:,None])*tavelures(v,90,.2)
def p_os(v,n): return lin(0xcdbf9c)*tavelures(v,70,.16)*(1-.45*np.clip((n3(v,35,4)-.52)/.2,0,1))[:,None]
def p_tripes(v,n): return lin(0x8d413c)*tavelures(v,60,.3)
def p_creux(v,n): return np.tile(lin(0x230607),(len(v),1))
def p_tissu(v,n,o=0): d=np.clip((n3(v,8,31+o)-.42)/.3,0,1)[:,None]; return np.clip((1-.34*d*np.array([.8,.95,1.15]))*tavelures(v,55,.1,o),0,1.1)*.95
def R_(h): return lambda v,n:np.tile(lin(h),(len(v),1))*tavelures(v,90,.1)
def tache(v,c,r,o=0,dur=.45):  # tache de sang aux bords irréguliers
    d=L((v-V(*c))/V(*r)); return np.clip((1.05-d+.75*(n3(v,26,o)-.5)*2)/dur,0,1)
def coulure(v,y0,y1,z0,l,o=0): w=np.exp(-((v[:,2]-z0-.012*np.sin(v[:,1]*30+o))/l)**2); return w*(v[:,1]<y0)*(v[:,1]>y1+.06*noise(v,30,o))
