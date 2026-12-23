from zbase import *
def buste(maigre=.5,ventre=0,large=1.,femme=False):
    """peau du tronc, du bassin au bas du cou"""
    w=large; m=maigre
    f=su(.045,ell((0,1.255,0),(.104-.012*m,.165,.146*w-.008*m)),ell((.002+.02*ventre,1.055,0),(.09-.02*m+.05*ventre,.125,.122*w-.018*m+.03*ventre)),ell((-.006,.955,0),(.099,.085,.14*w)),sym(cap((-.008,1.408,.075),(-.008,1.402,.168*w),.05-.006*m,.049-.005*m)),sym(cap((-.018,1.42,.085),(-.016,1.505,.028),.03,.034)),sym(ell((-.028,.93,.07),(.082,.075,.072))))
    f=su(.03,f,sym(ell((.062,1.315,.068),(.042-.012*m,.055,.066))))
    if femme: f=su(.022,f,sym(ell((.088,1.275,.066),(.043,.045,.046))))
    f=su(.012,f,sym(cap((.052,1.43,.028),(.018,1.435,.15*w),.0085,.008)),sym(cap((-.09,1.22,.05),(-.075,1.38,.085),.02,.012)))      # clavicules, omoplates
    if m>.3:
        def cotes(p): a=np.abs(p[...,2])/.13; y=p[...,1]+.35*np.maximum(np.abs(p[...,2])-.03,0)-.18*p[...,0]; return -.0052*m*np.sin(y*2*np.pi/.029)*np.exp(-((p[...,1]-1.22)/.1)**4)*np.clip(a*2.2-.25,0,1)
        f=dep(f,cotes); f=sub(f,ell((.075,1.07,0),(.028*m,.075,.07)),.03)
        f=dep(f,lambda p:-.006*m*(.5+.5*np.sin(p[...,1]*2*np.pi/.036))*np.exp(-(p[...,2]/.014)**2)*(p[...,0]<-.03))        # colonne
    cou=su(.014,cap((-.022,1.43,0),(-.002,1.6,0),.05-.006*m,.047-.006*m),sym(cap((.018,1.44,.014),(-.018,1.6,.046),.0105,.012)),cap((.03,1.5,0),(.034,1.55,0),.013,.012)); return su(.022,f,cou)
def interieur():
    """ce qu'on voit par un ventre ouvert : côtes, viscères, creux"""
    cot=[]; 
    for i in range(6):
        y=1.33-i*.034; r=.088-.004*i; pts=[(np.cos(a)*r*.98,y-.03*np.cos(a)*1.0+.0*a,np.sin(a)*(.12-.004*i)) for a in np.linspace(.28,2.7,9)]
        cot+= [cap(pts[j],pts[j+1],.0062,.0062) for j in range(8)]
    cot=sym(u(*cot)); st=cap((.09,1.38,0),(.093,1.2,0),.011,.008); rs=np.random.RandomState(3); P=[(.05+.018*np.sin(t*2.3),1.12-.012*t+.012*np.sin(t*5),.05*np.sin(t*2.9+.5)) for t in np.linspace(0,11,46)]
    tri=u(*[cap(P[i],P[i+1],.0165,.0165) for i in range(len(P)-1)]); return u(cot,st),tri,ell((0,1.17,0),(.066,.21,.098))
def dechire(f,trous,bas=None,o=0,k=.0015):
    """tissu : trous aux bords effilochés, ourlet déchiré"""
    T=[rug(ell(c,r),.011,34,o+i) for i,(c,r) in enumerate(trous)]; g=cut(f,*T,k=k) if T else f
    if bas is not None: y0,amp=bas; g=inter(g,lambda p:(y0+amp*(n3(p*V(1,.25,1),22,o)-.35)*2)-p[...,1])
    return g
def plaie_(c,r,o=0): return rug(ell(c,r),.007,42,o)
# ---------- bras (côté z > 0) ----------
E1,E2,E3=J['epaule'],J['coude'],J['main']
import zbase, __main__
_N=('E1','E2','E3','H1','H2','H3')
def _res(e):
    globals().update(e); __main__.__dict__.update(e)
zbase.ETAT=lambda:{n:globals()[n] for n in _N}; zbase.RESTAURE=_res
def gabarit(nom,j,**k):
    global E1,E2,E3,H1,H2,H3
    E1,E2,E3,H1,H2,H3=[j[a] for a in('epaule','coude','main','hanche','genou','cheville')]; GAB[nom]=gab(j,**k); __main__.__dict__.update({n:globals()[n] for n in _N})
def main_(griffes=True,ouverte=.6):
    """main crispée ; origine au poignet, doigts vers -y, paume vers -z"""
    D=[]; ong=[]
    for i,x in enumerate((.031,.0105,-.0105,-.03)):
        l=(.95,1.05,1.,.85)[i]; f=(.55,.75,.85,1.)[i]*ouverte; a=(x,-.078,.0); b=(x*1.12,-.078-.04*l,-.01*f); c=(x*1.2,-.078-.066*l,-.032*f); d=(x*1.2,-.078-.078*l,-.054*f)
        D+=[cap(a,b,.0094,.0076),ell(b,(.0088,.009,.0088)),cap(b,c,.0074,.0067),cap(c,d,.0066,.0052)]
        if griffes: n=(V(*d)-V(*c)); n/=np.linalg.norm(n); ong.append(cap(d,tuple(V(*d)+n*.0125),.0045,.0012))
    pa=su(.012,box((0,-.05,0),(.038,.036,.0125),.012),cap((0,.0,0),(0,-.03,0),.024,.022)); pou=su(.005,cap((.022,-.028,-.008),(.045,-.058,-.022),.0115,.0088),cap((.045,-.058,-.022),(.05,-.083,-.036),.0085,.006))
    ong.append(cap((.05,-.083,-.036),(.051,-.094,-.043),.0048,.0014)); m=su(.006,pa,*D,pou); m=dep(m,lambda p:-.0022*np.exp(-((np.mod(p[...,0]+.0105,.0205)-.01025)/.0032)**2)*(p[...,1]>-.085)*(p[...,1]<-.02)*(p[...,2]>.004)); return m,u(*ong)
def bras_peau(maigre=.5,gros=1.):
    m=maigre; g=gros; f=su(.02,cap(E1,E2,(.047-.008*m)*g,(.037-.007*m)*g),ell(tuple((V(*E1)*.62+V(*E2)*.38)+V(.01,0,.002)),((.044-.01*m)*g,.075,(.041-.009*m)*g)),ell(tuple(V(*E1)+V(0,-.008,0)),((.047-.006*m)*g,.053,(.045-.006*m)*g)),cap(E2,E3,(.038-.007*m)*g,(.0245-.002*m)*g),ell(tuple(V(*E2)*.72+V(*E3)*.28),((.039-.008*m)*g,.062,(.037-.008*m)*g)),ell(tuple(V(*E2)+V(-.012,0,0)),(.02,.024,.022)))
    return dep(f,lambda p:-.0016*m*np.sin(p[...,0]*300+p[...,2]*160)*(p[...,1]<E2[1]-.04)*(p[...,1]>E3[1]+.03))
def poignet(): d=V(*E3)-V(*E2); d/=np.linalg.norm(d); a=np.arctan2(d[2],-d[1]); b=np.arctan2(d[0],-d[1]); return rx(-a)@rz(b)
def bras(nom,maigre=.5,manche=None,zone='haut',plaies=(),os_avant=False,gros=1.,gant=None,tris=2300,sang_=1.,trous=(),ouverte=.6,ech_main=1.,plus=None,pas=.0039,peinture=None):
    pp=peinture or p_peau; pe=bras_peau(maigre,gros); h,ong=main_(True,ouverte); R=poignet(); H0=lambda p:h(p/ech_main)*ech_main; O0=lambda p:ong(p/ech_main)*ech_main; H=tr(H0,E3,R); O=tr(O0,E3,R); pe=su(.012*ech_main,pe,H); mus=off(pe,-.005); T=[plaie_(c,r,i) for i,(c,r) in enumerate(plaies)]
    rad=u(cap(tuple(V(*E2)+V(.008,-.01,.004)),tuple(V(*E3)+V(.008,.01,.006)),.0085,.0095),cap(tuple(V(*E2)+V(-.012,.012,-.002)),tuple(V(*E3)+V(-.008,.008,-.006)),.0095,.007)); C=[]
    if os_avant: c=V(*E2)*.45+V(*E3)*.55; t=rug(ell(tuple(c),(.06,.07,.06)),.012,40,7); T.append(t); mus=cut(mus,off(t,-.014)); mus=cut(mus,rug(ell(tuple(c+V(.02,0,.03)),(.04,.055,.04)),.01,60,2))
    if T: pe=cut(pe,*T,k=.002)
    if T and not os_avant: mus=cut(mus,*[off(t,-.012) for t in T],k=.002)
    C=[(pe,'peau',pp),(mus,'peint',p_muscle,.5),(rad,'peint',p_os,.4),(O,'peint',R_(0x3b3126),.5)]
    if manche:
        y1,e=manche; ax=su(.022,cap(E1,E2,.047*gros,.042*gros),ell(tuple(V(*E1)+V(0,-.012,0)),(.049*gros,.056,.047*gros)),cap(E2,E3,.042*gros,.034*gros)); ax=dep(dep(off(ax,e),plis(.006,17,.55,20)),anneaux(.0055,E2[1]+.01,.05)); ax=dechire(ax,trous,None,3); ax=inter(ax,lambda p:(y1+.02*(n3(p*V(1,.3,1),30,4)-.3))-p[...,1]); creux=off(pe,.0015); ax=sub(ax,inter(creux,lambda p:p[...,1]-y1-.022),.001); C.append((ax,zone,p_tissu))
    if gant: C.append((inter(off(H,.003),lambda p:p[...,1]-E3[1]-.03),gant,p_tissu))
    def sang(v,n):
        s=sang_*np.maximum(tache(v,(E3[0],E3[1]-.125*ech_main,E3[2]+.01),(.07*ech_main,.085*ech_main,.07*ech_main),4,.6),.6*tache(v,(E3[0],E3[1]+.045,E3[2]),(.05,.05,.05),6))
        for c,r in plaies: s=np.maximum(s,.85*tache(v,c,tuple(q*1.5+.006 for q in r),8))
        if os_avant: s=np.maximum(s,.8*tache(v,tuple(V(*E2)*.45+V(*E3)*.55),(.075,.1,.075),9))
        return s
    if plus: C=plus(pe)+C
    g=max(gros,1); region('bras.'+nom,'bras',C,(min(E1[0],E3[0])-.1*g-.02*(ech_main-1)-(.12 if plus else 0),E3[1]-.21*ech_main,E1[2]-.095*g-.02),(max(E1[0],E3[0])+.1*g+.03*(ech_main-1)+(.12 if plus else 0),E1[1]+.085*g+(.2 if plus else 0),E3[2]+.09*max(g,ech_main)+(.14 if plus else 0)),pas,tris,sang)
# ---------- jambe (côté z > 0) ----------
H1,H2,H3=J['hanche'],J['genou'],J['cheville']
def _z(f): return lambda p:f(p-V(0,0,H1[2]-.095))     # les jambes sont modelées pour z = .095 puis écartées
def jambe_peau(maigre=.5,gros=1.):
    m,g=maigre,gros; return su(.026*g,cap((-.004,.88,.09),(.012,.49,.1),(.077-.014*m)*g,(.05-.008*m)*g),ell((.012,.76,.095),((.074-.014*m)*g,.13,(.07-.013*m)*g)),ell((-.02,.8,.093),((.07-.012*m)*g,.11,(.07-.012*m)*g)),cap((.012,.49,.1),(-.02,.12,.1),(.047-.007*m)*g,(.031-.003*m)*g),ell((-.022,.37,.1),((.047-.011*m)*g,.09,(.046-.011*m)*g)),ell((.012+.014*g,.495,.1),(.034*g,.04,.036*g)))
def pied_nu():
    f=su(.02,cap((-.02,.115,.1),(-.018,.06,.1),.033,.033),cap((-.012,.052,.1),(.095,.028,.106),.031,.021),ell((-.045,.03,.1),(.03,.028,.027)),ell((.1,.02,.106),(.04,.019,.038))); O=[su(.004,cap((.115,.0165,.106+z),(.115+l,.012,.107+z*1.12),r,r*.85)) for z,l,r in((-.026,.034,.0115),(-.008,.032,.0085),(.0065,.027,.008),(.019,.021,.0075),(.03,.014,.007))]
    f=su(.007,f,*O); return inter(f,lambda p:.002-p[...,1])
def chaussure(botte=False):
    f=su(.018,cap((-.02,.14 if botte else .1,.1),(-.018,.06,.1),.044,.042),cap((-.01,.055,.1),(.1,.035,.106),.04,.031),ell((-.042,.035,.1),(.042,.037,.038)),ell((.112,.03,.107),(.052,.03,.042))); f=dep(inter(f,lambda p:.012-p[...,1]),plis(.0022,24,1,4)); f=inter(f,lambda p:p[...,1]-((.21 if botte else .118)+.006*np.sin(p[...,0]*40)))
    if botte: f=su(.012,f,inter(cap((-.02,.22,.1),(-.02,.1,.1),.047,.044),lambda p:p[...,1]-.215))
    s=inter(su(.02,ell((.108,.012,.107),(.062,.06,.047)),ell((-.035,.012,.1),(.05,.05,.041)),cap((-.03,.012,.1),(.11,.012,.106),.036)),lambda p:np.abs(p[...,1]-.0115)-.0115); return f,s
def jambe(nom,maigre=.5,pantalon=None,pied='chaussure',plaies=(),trous=(),gros=1.,tris=2100,zone='bas',sang_=.5,os_=False,plus=None,pas=.0052,peinture=None):
    pp=peinture or p_peau
    pe=jambe_peau(maigre,gros); pe=su(.02,pe,pied_nu()) if pied=='nu' else su(.02,pe,cap((-.02,.12,.1),(-.015,.05,.1),.03,.028)); mus=off(pe,-.0055); T=[plaie_(c,r,i+4) for i,(c,r) in enumerate(plaies)]; 
    if T: pe=cut(pe,*T,k=.002); mus=cut(mus,*[off(t,-(.02 if os_ else .012)) for t in T],k=.002)
    tib=su(.01,cap((.008,.47,.1),(-.012,.12,.1),.0125,.0115),ell((.01,.485,.1),(.027,.024,.028))); C=[(pe,'peau',pp),(mus,'peint',p_muscle,.5),(tib,'peint',p_os,.4)]
    if pantalon:
        y0,e=pantalon; ax=su(.03,cap((-.004,.89,.09),(.012,.49,.1),.087*gros,.064*gros),ell((.008,.78,.094),(.084*gros,.14,.08*gros)),cap((.012,.49,.1),(-.02,.1,.1),.062*gros,.054*gros)); ax=dep(dep(dep(off(ax,e),plis(.0085,12,.5,30)),anneaux(.0065,.5,.06,80)),anneaux(.006,.14,.05,90,3)); ax=dechire(ax,trous,None,6); ax=inter(ax,lambda p:(y0+.035*(n3(p*V(1,.3,1),26,8)-.3))-p[...,1]); ax=sub(ax,inter(off(pe,.0015),lambda p:p[...,1]-y0-.03),.001); C.append((ax,zone,p_tissu))
    if pied!='nu': f,s=chaussure(pied=='botte'); C+=[(f,'chaussure',p_tissu),(s,'peint',R_(0x1b1a18),.3)]
    def sang(v,n):
        s=sang_*np.maximum(.9*(n3(v,9,3+len(nom))>.6)*tache(v,(.04,.6,.1),(.12,.4,.12),4,.6),.5*tache(v,(.05,.03,.1),(.12,.05,.06),2))
        for c,r in plaies: s=np.maximum(s,.85*tache(v,c,tuple(q*1.6+.008 for q in r),8))
        return s
    C=[(_z(q[0]),q[1],(lambda v,n,h=q[2]:h(v-V(0,0,H1[2]-.095),n)) if q[2] else None,*q[3:]) for q in C]; s0=sang; sang=lambda v,n:s0(v-V(0,0,H1[2]-.095),n)
    if plus: C=plus(pe)+C
    region('jambe.'+nom,'jambe',C,(-.16*max(1,gros),-.006,min(-.012,H1[2]-.108*gros)),(.21*max(1,gros),H1[1]+.1*gros,H1[2]+.115*gros+(.08 if plus else 0)),pas,tris,sang)
