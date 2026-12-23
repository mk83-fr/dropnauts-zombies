from zbase import *
C0=(.012,1.655,0)
def tete(nom,plus=None,ech=1.,C1=None,gorge=None,age=0,creux=1.,bouche=.018,nez_=True,cheveux=None,crane_nu=None,joue=None,large=1.,teinte=None,barbe=0,casque=None,oeil_blanc=True,femme=False,tris=4400,yeux=0xd9d4b8,mach_large=1.):
    """tête d'infecté ; coordonnées locales au centre de la tête"""
    k=large
    crane=su(.03,ell((-.012,.035,0),(.094,.09,.073*k)),ell((.028,-.03,0),(.06,.075,.057*k)))
    menton=ell((.064,-.084-bouche,0),(.022,.02,.024*mach_large))
    pomm=sym(ell((.058,-.013,.045*k),(.022,.0165,.0165))); mach=sym(cap((-.012,-.04,.055*k),(.05,-.086-bouche,.026*mach_large),.0145,.0125)); front=sym(cap((.087,.029,0),(.066,.028,.046),.0088,.0095))
    temp=sym(ell((.045,.035,.075*k),(.04,.03,.012)))
    vis=su(.013,crane,pomm,mach,front,menton); vis=sub(vis,temp,.018)
    vis=sub(vis,sym(ell((.047,-.05,.0565*k),(.034,.03*(1+.2*creux),.0125*creux))),.02)                      # joues creusées
    vis=sub(vis,sym(ell((.103,.004,.0315),(.026,.0165,.0205))),.009)                                      # orbites
    if nez_:
        nz=su(.007,cap((.088,.018,0),(.110,-.022,0),.005,.0072),sym(ell((.1005,-.0275,.0085),(.0085,.006,.0055)))); vis=su(.008,vis,nz); vis=sub(vis,sym(ell((.107,-.034,.0055),(.006,.0035,.0034))),.002)
    else: vis=sub(vis,sym(ell((.0985,-.018,.006),(.017,.0165,.0058))),.004)
    oreille=sym(sub(su(.006,ell((-.008,.004,.076*k),(.017,.026,.008)),ell((-.004,-.02,.072*k),(.01,.011,.006))),ell((-.004,.004,.0845*k),(.011,.017,.006)),.004)); vis=su(.005,vis,oreille)
    paup=sym(inter(ell((.0735,.0045,.031),(.0163,.0145,.0178)),lambda p:.0104-p[...,1]+(p[...,2]-.031)**2*6)); vis=su(.003,vis,paup)
    yb=-.056-bouche*.5; lb=.024+.004*(bouche>.02)
    levre=su(.004,cap((.0905,yb+bouche*.5+.006,-lb*.7),(.0905,yb+bouche*.5+.006,lb*.7),.0062),cap((.088,yb-bouche*.5-.007,-lb*.62),(.088,yb-bouche*.5-.007,lb*.62),.0068)); vis=su(.006,vis,levre)
    gueule=su(.006,ell((.082,yb,0),(.038,.0045+bouche*.55,lb)),ell((.05,yb,0),(.036,.004+bouche*.5,lb*.95))); vis=rug(vis,.0011,120,1); vis=cut(vis,gueule,k=.003)
    # rides et sillons
    vis=dep(vis,lambda p:.0016*np.clip(1-np.abs(2*noise(p*V(1,2.2,1),46,7)-1)*3,0,1)*(p[...,0]>.02))
    plaies=[]; 
    if crane_nu: c,r=crane_nu; plaies.append((c,r))
    if joue: plaies.append(joue)
    trou=[(lambda q,c=c,r=r:rug(ell(c,r),.006,55,3)(q)) for c,r in plaies]
    muscle=off(vis,-.0045); osseux=off(su(.012,ell((-.012,.035,0),(.0875,.0835,.0665*k)),ell((.03,-.03,0),(.0525,.068,.05*k)),pomm,mach),-.0035)
    peau_=vis
    if trou: peau_=cut(vis,*trou,k=.002); muscle=cut(muscle,*[off(t,-.008) for t in trou],k=.002)
    muscle=cut(muscle,off(gueule,.0015),sym(ell((.103,.004,.0315),(.022,.013,.017))),k=.002); osseux=cut(osseux,gueule,sym(ell((.1,.004,.0315),(.03,.0165,.02))),k=.002)
    fond=su(.006,ell((.045,yb,0),(.03,.006+bouche*.45,lb*.9)),sym(ell((.066,.004,.031),(.012,.013,.016))))
    yy=sym(ell((.0725,.0035,.031),(.0126,.012,.0136)))
    # dents : deux arcs irréguliers
    rs=np.random.RandomState(zlib.crc32(nom.encode())%9999); dents=[]
    for haut in(1,-1):
        for i in range(9):
            if rs.rand()<.16: continue
            a=(i-4)*.27; y=yb+haut*(bouche*.5+.0015); h=.0052*(1+rs.rand()*.5)*(1.25 if i in(2,6) else 1); dents.append(box((.0545+.0305*np.cos(a),y-haut*h*.35,.0225*np.sin(a)*1.02),(.0024,h,.0027),.0012,ry(-a)@rz((rs.rand()-.5)*.3)))
    dents=u(*dents); langue=ell((.062,yb-bouche*.38,0),(.024,.0045,.0115))
    def pp(v,n):
        c=p_peau(v,n); x,y,z=v.T; az=np.abs(z); m=np.exp(-(((x-.085)/.03)**2+((y-.002)/.02)**2+((az-.031)/.023)**2)); c=c*(1-m[:,None]*np.array([.62,.74,.68])); g=np.exp(-(((y-yb)/(.012+bouche*.7))**4+(z/.03)**4))*(x>.06); c=c*(1-g[:,None]*np.array([.38,.6,.55]))
        if barbe: b=barbe*lisse(-.03,-.052,y)*lisse(-.045,0,x)*(.7+.3*noise(v,420)); c=c*(1-.6*b[:,None])
        return c
    def ir(v,n):
        d=np.sqrt((v[:,1]-.0035)**2+(np.abs(v[:,2])-.0312)**2)*(1+9*(v[:,0]<.074)); c=np.tile(lin(yeux),(len(v),1))*(1-.4*np.clip((n3(v,200)-.5)*3,0,1))[:,None]*np.array([1,.93,.86]); c[d<.0058]=lin(0x9aa39a if oeil_blanc else 0x6d1410); c[d<.0024]=lin(0x1a1a18 if not oeil_blanc else 0x5c635e); return c
    couches=[(peau_,'peau',pp),(muscle,'peint',p_muscle,.4),(osseux,'peint',p_os,.35),(yy,'peint',ir,0),(dents,'peint',lambda v,n:lin(0xb9a878)*tavelures(v,160,.3)*(1-.35*(np.abs(v[:,1]-yb)>bouche*.5+.002))[:,None],.45),(langue,'peint',R_(0x5d2224),.4),(fond,'peint',p_creux,0)]
    gl=lambda f:f
    if cheveux:
        for h in cheveux(k): couches.append(h)
    hi=[.135,.15,.105*max(1,k)]; lo=[-.13,-.125-bouche,-.105*max(1,k)]
    if cheveux and getattr(cheveux,'bas',None): lo=[-.17,cheveux.bas,-.145]; hi=[.185,.18,.145]
    def sang(v,n):
        s=tache(v,(.09,yb-.012,0),(.04,.028+bouche,.036),2)+.9*tache(v,(.06,-.1-bouche,0),(.05,.03,.03),5)
        for c,r in plaies: s=np.maximum(s,.8*tache(v,c,tuple(q*1.35 for q in r),8))
        return s
    if plus: couches=plus(vis)+couches if getattr(plus,'devant',True) else couches+plus(vis)
    cc0=C0 if C1 is None else C1; E=ech
    if getattr(plus,'boite',None): lo,hi=plus.boite
    cc=[((lambda p,q=c[0]:q((p-V(*cc0))/E)*E),c[1],(lambda v,n,q=c[2]:q((v-V(*cc0))/E,n)) if c[2] else None,*c[3:]) for c in couches]
    # cou, dans la même surface
    region('tete.'+nom,'tete',cc,[lo[i]*E+cc0[i] for i in range(3)],[hi[i]*E+cc0[i] for i in range(3)],.0029*E,tris,lambda v,n:sang((v-V(*cc0))/E,n))
def court(fonce=1,degarni=False):
    def f(k):
        q=su(.02,ell((-.016,.044,0),(.0975,.091,.078*k)),ell((-.045,.01,0),(.066,.08,.074*k)))
        def m(p):
            b=np.minimum(.075-p[...,0]+.5*np.minimum(p[...,1]-.075,0)+.018*noise(p,60,3),p[...,1]+.045+.45*np.maximum(p[...,0]+.03,0)*1.1-.01*noise(p,70)); return -b
        h=inter(rug(dep(q,lambda p:-.0055*np.clip(1-np.abs(2*noise(p*V(.6,.6,1.6),95,1)-1)*1.4,-.4,1)),.003,40,2),m)
        if degarni: h=cut(h,rug(ell((.03,.12,.01),(.075,.05,.05)),.01,40,5),k=.004)
        return [(h,'cheveux',lambda v,n:np.ones((len(v),3))*(.55+.6*noise(v*V(.6,.6,1.6),130,1))[:,None])]
    return f
def longs(bas=-.27,sale=1,frange=True):
    def f(k):
        q=su(.02,ell((-.018,.042,0),(.1,.095,.083*k)),ell((-.05,-.01,0),(.066,.095,.082*k)))
        meches=[]; rs=np.random.RandomState(4)
        for i in range(15):
            a=np.pi*(.32+1.36*i/14); r=.078+.008*rs.rand(); x,z=.92*r*np.cos(a)-.02,r*np.sin(a)*1.02*k; y1=bas*(.72+.28*rs.rand())
            meches.append(cap((x,.03,z),(x*1.15-.008,y1*.55,z*1.12),.021,.0165)); meches.append(cap((x*1.15-.008,y1*.55,z*1.12),(x*1.2-.012+.01*rs.rand(),y1,z*1.05+.02*(rs.rand()-.5)),.0165,.0045))
        h=su(.012,inter(q,lambda p:-np.minimum(.072-p[...,0]+.6*np.minimum(p[...,1]-.07,0)+.014*noise(p,60,3),p[...,1]+.07)),*meches)
        if frange: h=su(.008,h,cap((.07,.1,.02),(.094,.03,.045),.012,.004),cap((.072,.1,-.01),(.1,.045,-.03),.011,.004),cap((.06,.105,-.03),(.08,-.02,-.058),.012,.004))
        h=dep(h,lambda p:-.0045*np.clip(1-np.abs(2*noise(p*V(1.5,.22,1.5),85,1)-1)*1.5,-.6,1))
        return [(h,'cheveux',lambda v,n:np.ones((len(v),3))*(.5+.65*noise(v*V(1.5,.22,1.5),120,1))[:,None])]
    f.bas=bas-.03; return f
