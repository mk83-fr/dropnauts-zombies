from tetes import *; from corps import *
OUT=sys.argv[1]
# ================================================= COIFFES =================================================
def sous(k,y=.052,**q): h=court(**q)(k)[0]; return [(inter(h[0],lambda p:p[...,1]-y),)+h[1:]]
def bonnet(k):
    q=su(.015,ell((-.014,.055,0),(.101,.09,.083*k)),ell((-.03,.03,0),(.09,.07,.081*k))); h=inter(dep(q,lambda p:-.0022*np.sin(np.arctan2(p[...,2],p[...,0]+.01)*46)),lambda p:.034-.35*p[...,0]*(p[...,0]<0)*(-.4)-p[...,1]); r=inter(off(q,.006),lambda p:np.abs(p[...,1]-.05)-.0155); r=dep(r,lambda p:-.0022*np.sin(np.arctan2(p[...,2],p[...,0]+.01)*46)); return [(u(h,r),'accent',p_tissu)]
def casquette(police=False):
    def f(k):
        q=ell((-.012,.052,0),(.1,.083,.0815*k)); h=inter(q,lambda p:.045-p[...,1]); vis=inter(sub(ell((.075,.052,0),(.095,.03,.076)),ell((.07,.044,0),(.098,.032,.08)),.001),lambda p:.07-p[...,0]); L_=[(u(h,vis),'accent',p_tissu)]
        if police: pl=su(.02,ell((-.015,.115,0),(.128,.026,.118*k)),h); L_=[(ell((.104,.095,0),(.006,.016,.014)),'peint',lambda v,n:np.tile(lin(0xb9923f),(len(v),1))),(u(pl,vis),'accent',p_tissu)]
        return L_+sous(k)
    return f
chantier=None
def chantier(k):
    q=ell((-.01,.05,0),(.122,.098,.104*k)); h=inter(dep(q,lambda p:-.004*np.exp(-(p[...,2]/.012)**2)),lambda p:.04-p[...,1]); b=inter(ell((.0,.044,0),(.145,.012,.121*k)),lambda p:p[...,1]*0-1); return [(u(h,b),'accent',p_tissu)]+sous(k,.046)
chantier.bas=-.15
def capuche(k):
    q=su(.03,ell((-.03,.03,0),(.125,.128,.108*k)),ell((-.05,-.08,0),(.09,.08,.1*k))); i=su(.03,ell((-.01,.02,0),(.114,.115,.095*k)),ell((.06,-.03,0),(.1,.12,.078*k)),ell((-.03,-.09,0),(.08,.09,.085*k))); h=cut(dep(q,plis(.004,22,.7,5)),i,k=.003); return [(h,'veste',p_tissu)]+court()(k)
capuche.bas=-.17
def chignon(k): return [(rug(ell((-.105,.075,0),(.036,.036,.036)),.004,60,3),'cheveux',lambda v,n:np.ones((len(v),3))*(.55+.6*noise(v,130,1))[:,None])]+court()(k)
chignon.bas=-.13
def carre(k): return longs(-.135)(k)
carre.bas=-.165
# ================================================= TÊTES =================================================
tete('h_joue',creux=1.1,bouche=.022,cheveux=court(),joue=((.05,-.045,-.055),(.028,.024,.02)))
tete('h_crane',creux=1.2,bouche=.026,crane_nu=((-.02,.1,.045),(.06,.05,.045)),nez_=False)
tete('h_vieux',creux=1.3,bouche=.016,cheveux=court(degarni=True),barbe=.9,joue=((.07,.045,.035),(.022,.02,.02)))
tete('h_cri',creux=1.3,bouche=.042,cheveux=court(),crane_nu=((.05,.075,-.04),(.03,.03,.03)))
tete('h_barbe',creux=.9,bouche=.02,cheveux=court(),barbe=1.,large=1.05,nez_=False)
tete('f_longs',creux=1.,bouche=.024,cheveux=longs(-.27),large=.95,joue=((.055,-.05,.05),(.024,.022,.02)))
tete('f_sale',creux=1.3,bouche=.036,cheveux=longs(-.2,frange=False),large=.94,nez_=False)
tete('f_carre',creux=1.,bouche=.018,cheveux=carre,large=.95)
tete('f_chignon',creux=1.1,bouche=.028,cheveux=chignon,large=.94,crane_nu=((.045,.07,.045),(.026,.028,.028)))
tete('bonnet',creux=1.1,bouche=.022,cheveux=bonnet,barbe=.8,joue=((.05,-.05,.05),(.03,.024,.02)))
casq1=casquette(); casq1.bas=-.15; casq2=casquette(True); casq2.bas=-.15
tete('casquette',creux=1.,bouche=.026,cheveux=casq1,barbe=.5)
tete('police',creux=1.,bouche=.022,cheveux=casq2,large=1.04,joue=((.05,-.045,-.055),(.026,.022,.02)))
tete('chantier',creux=1.1,bouche=.024,cheveux=chantier,barbe=.8,nez_=False)
tete('capuche',creux=1.3,bouche=.034,cheveux=capuche,joue=((.055,-.05,.052),(.026,.022,.018)))
# cracheur : gorge gonflée d'acide, gueule dégoulinante
def acide(vis):
    g=su(.012,ell((.04,-.135,0),(.045,.05,.05)),ell((.052,-.115,.03),(.02,.022,.018)),ell((.05,-.15,-.028),(.022,.024,.02))); f=u(cap((.093,-.085,.008),(.098,-.15,.01),.0052,.003),cap((.09,-.086,-.012),(.092,-.125,-.013),.0045,.0025),ell((.075,-.066,0),(.02,.007,.016))); ac=lambda v,n:np.tile(lin(0x9be84a),(len(v),1))*tavelures(v,60,.25); return [(rug(g,.003,50,1),'lueur',ac),(f,'lueur',ac)]
acide.boite=([-.135,-.205,-.1],[.14,.15,.1])
tete('cracheur',creux=1.4,bouche=.04,plus=acide,large=.93,crane_nu=((-.03,.1,-.04),(.05,.04,.04)))
# hurleur : mâchoire décrochée, crâne allongé, veines
def hurle(vis): return []
tete('hurleur',creux=1.8,bouche=.066,large=.9,nez_=False,oeil_blanc=False,yeux=0x7a1512)
# ================================================= TRONCS =================================================
Y=lambda a:(lambda p:a-p[...,1]); PORTE=lambda p:p[...,1]*0
def bas_de_corps(P,e=.007): return inter(dep(off(su(.03,P,sym(cap((-.004,.93,.075),(-.002,.84,.092),.088,.084))),e),plis(.004,15,.8,6)),lambda p:np.maximum(p[...,1]-.99,.85-p[...,1]))
def ceinture(P): return su(.003,inter(sub(off(P,.0125),off(P,.004),.001),lambda p:np.abs(p[...,1]-.985)-.017),box((.112,.985,0),(.008,.018,.024),.004))
def encol(d=.35,y=1.478): return lambda p:p[...,1]-(y-d*np.maximum(p[...,0],0)-.10*np.maximum(-p[...,0],0))
def sang_t(pl,extra=(),bouche=1.):
    def f(v,n):
        s=bouche*np.maximum(tache(v,(.09,1.40,0),(.06,.1,.075),7),.7*tache(v,(.1,1.28,.03),(.05,.13,.04),12,.8))
        for c,r in pl: s=np.maximum(s,.9*tache(v,c,tuple(q*1.55+.008 for q in r),8))
        for c,r in extra: s=np.maximum(s,.75*tache(v,c,r,9,.7))
        return s
    return f
def tronc(nom,P,habits,pl=(),dedans=(0,0,1.),ventre=None,lo=(-.18,.835,-.245),hi=(.215,1.615,.245),tris=3600,extra=(),pas=.0052,bouche=1.,peinture=None,devant=()):
    T=[plaie_(c,r,i+2) for i,(c,r) in enumerate(pl)]; mus=off(P,-.006); pe=P; C=[]
    if T: pe=cut(pe,*T,k=.002); mus=cut(mus,*[off(t,-.013) for t in T],k=.002)
    if ventre: t=plaie_(*ventre,2); pe=cut(pe,t,k=.002); mus=cut(mus,off(t,-.006)); O,tri,cr=[(lambda p,f=f:f((p-V(*dedans[:2],0)-V(0,1.12,0))/dedans[2]+V(0,1.12,0))*dedans[2]) for f in interieur()]; dd=off(P,-.007); O,tri,cr=[inter(f,dd) for f in(O,tri,cr)]; C=[(O,'peint',p_os,.4),(tri,'peint',p_tripes,.4),(cr,'peint',p_creux,0)]
    elif T: C=[(off(P,-.022),'peint',p_os,.5)]
    region('tronc.'+nom,'tronc',list(devant)+[(pe,'peau',peinture or p_peau),(mus,'peint',p_muscle,.5)]+C+list(habits),lo,hi,pas,tris,sang_t(list(pl)+([ventre] if ventre else []),extra,bouche))
H=buste(.35); M=buste(.95); F=buste(.45,femme=True,large=.92); G_=buste(.0,ventre=.8,large=1.08)
def haut_(P,trous=(),ourlet=(.915,.022),e=.009,col=encol(),o=1,am=.007): return inter(dechire(dep(off(su(.03,P,ell((0,1.0,0),(.106,.13,.147))),e),plis(am,13,.62,o)),trous,ourlet,o),col)
BV=((.098,1.12,.02),(.055,.085,.07))
def col_chemise(P,ouv=0): return inter(dep(inter(sub(ell((-.008,1.487,0),(.08,.05,.078)),ell((.008,1.515,0),(.062,.1,.0595)),.002),lambda p:np.maximum(1.448-p[...,1],p[...,1]*0-1)),plis(.002,30,1,4)),lambda p:1.45-p[...,1]+0*p[...,0])
cravate=u(box((.112,1.425,0),(.011,.016,.0155),.006,rz(.3)),inter(box((.127,1.25,.004),(.0055,.165,.0215),.003,rz(.04)),lambda p:np.abs(p[...,2]-.004)-.0225+.05*np.maximum(p[...,1]-1.2,0)))
tronc('tshirt',H,[(haut_(H,[((.09,1.3,-.07),(.05,.05,.045)),((-.1,1.2,.06),(.05,.08,.05))]),'haut',p_tissu),(bas_de_corps(H),'bas',p_tissu)],pl=[((.09,1.3,-.075),(.03,.034,.03))])
tronc('ventre',H,[(haut_(H,[((.1,1.13,.02),(.075,.12,.1))],o=2),'haut',p_tissu),(bas_de_corps(H),'bas',p_tissu)],ventre=BV)
tronc('chemise',H,[(cravate,'accent',p_tissu),(col_chemise(H),'haut',p_tissu),(haut_(H,[((-.11,1.3,-.07),(.05,.09,.06)),((.09,1.05,.09),(.05,.05,.05))],(.9,.03),o=3),'haut',p_tissu),(ceinture(H),'cuir',p_tissu),(bas_de_corps(H),'bas',p_tissu)],pl=[((.085,1.05,.09),(.032,.03,.03))])
def revers(P,e=.02): 
    v=lambda p:np.abs(p[...,2])-(.012+.32*np.maximum(p[...,1]-1.12,0)); return cut(haut_(P,(),(.845,.012),e,encol(.1,1.48),4,.006),lambda p:np.maximum(v(p),.02-p[...,0]),k=.003)
tronc('costume',H,[(dechire(revers(H),[((-.12,1.2,.05),(.05,.07,.06)),((.1,1.02,-.11),(.05,.06,.04))],None,2),'veste',p_tissu),(cravate,'accent',p_tissu),(col_chemise(H),'haut',p_tissu),(haut_(H,(),(.9,.01),.008),'haut',p_tissu),(bas_de_corps(H),'bas',p_tissu)],lo=(-.19,.8,-.25))
cap_=dep(inter(sub(ell((-.05,1.47,0),(.105,.06,.115)),ell((.0,1.52,0),(.075,.075,.078)),.003),lambda p:p[...,0]-.075),plis(.004,22,1,3))
tronc('sweat',G_,[(cap_,'veste',p_tissu),(u(inter(box((.14,1.03,0),(.04,.055,.09),.014),lambda p:np.abs(p[...,1]-1.03)-.055),haut_(G_,[((.05,1.25,.12),(.05,.06,.05))],(.9,.008),.016,encol(.15,1.49),5,.0095)),'veste',p_tissu),(u(cap((.09,1.44,.022),(.128,1.33,.026),.003),cap((.09,1.44,-.022),(.128,1.31,-.024),.003)),'peint',R_(0xb8b3a4),.6),(bas_de_corps(G_),'bas',p_tissu)],lo=(-.2,.835,-.26),hi=(.23,1.615,.26),pl=[((.05,1.25,.135),(.03,.035,.03))])
tronc('nu_maigre',M,[(ceinture(M),'cuir',p_tissu),(bas_de_corps(M),'bas',p_tissu)],pl=[((.075,1.24,.085),(.03,.045,.035)),((-.08,1.3,-.06),(.03,.05,.04))])
tronc('nu_ventre',M,[(bas_de_corps(M),'bas',p_tissu)],ventre=((.095,1.14,-.01),(.06,.11,.075)),extra=[((.06,.95,0),(.1,.12,.12))])
blouse=lambda P:cut(su(.02,haut_(P,(),None,.017,encol(.1,1.485),6,.006),dep(inter(sym(cap((-.004,.98,.05),(-.004,.62,.085),.125,.15)),lambda p:.62-p[...,1]+.03*(n3(p,22,3)-.4)),plis(.009,11,.35,8))),lambda p:np.maximum(np.abs(p[...,2])-(.02+.1*np.maximum(1.0-p[...,1],0)+.2*np.maximum(p[...,1]-1.2,0)),.0-p[...,0]),k=.004)
tronc('blouse',H,[(dechire(blouse(H),[((-.12,.8,.08),(.05,.09,.06)),((-.1,1.25,-.08),(.05,.08,.05))],None,3),'veste',p_tissu),(haut_(H,[((.1,1.13,.02),(.06,.09,.08))],(.93,.02),.008,o=7),'haut',p_tissu),(bas_de_corps(H),'bas',p_tissu)],ventre=((.098,1.13,.02),(.045,.07,.055)),lo=(-.2,.585,-.27),hi=(.215,1.615,.27),tris=4200,extra=[((.1,.8,.1),(.08,.18,.08))])
robe=lambda P:su(.03,haut_(P,(),None,.008,encol(.9,1.47),6,.005),dep(inter(cap((0,1.0,0),(0,.5,0),.118,.185),lambda p:.52-p[...,1]+.09*(n3(p*V(1,.3,1),20,3)-.35)),lambda p:-.011*np.sin(np.arctan2(p[...,2],p[...,0])*13+5*noise(p,4))*np.clip((1.02-p[...,1])*4,0,1)))
tronc('robe',F,[(dechire(cut(robe(F),lambda p:.0+cap((0,.95,0),(0,.4,0),.1,.17)(p),k=.004),[((.1,.75,.06),(.07,.1,.06)),((-.09,1.3,-.06),(.05,.06,.05))],None,4),'haut',p_tissu)],lo=(-.21,.45,-.23),hi=(.22,1.615,.23),tris=4200,pl=[((.09,1.36,.05),(.03,.03,.03))],extra=[((.1,.85,-.03),(.09,.2,.09))])
tronc('f_debardeur',F,[(inter(haut_(F,[((.095,1.1,.05),(.05,.06,.05))],(1.0,.04),.007,encol(1.3,1.5),5,.004),lambda p:np.abs(p[...,2])-.105-.35*np.maximum(1.33-p[...,1],0)),'haut',p_tissu),(ceinture(F),'cuir',p_tissu),(bas_de_corps(F),'bas',p_tissu)],pl=[((.085,1.1,.055),(.03,.035,.03))])
tronc('f_chemisier',F,[(col_chemise(F),'haut',p_tissu),(haut_(F,[((.09,1.2,-.05),(.05,.07,.05))],(.9,.03),.01,encol(.9,1.48),8),'haut',p_tissu),(bas_de_corps(F),'bas',p_tissu)],pl=[((.1,1.2,-.05),(.03,.045,.035))])
gil=lambda P:cut(haut_(P,(),(1.0,.008),.018,encol(.5,1.47),4,.004),lambda p:np.maximum(np.abs(p[...,2])-.018,.0-p[...,0]),k=.003)
def bandes(P): g=gil(P); return inter(off(g,.0025),lambda p:np.minimum(np.abs(p[...,1]-1.1)-.02,np.maximum(np.abs(np.abs(p[...,2])-.085)-.018,1.1-p[...,1])))
outils=u(box((.02,.955,.155),(.045,.05,.018),.008),box((-.05,.95,-.152),(.05,.055,.018),.008),cap((.0,1.02,.172),(.0,.9,.176),.009),cap((-.05,1.03,-.17),(-.05,.93,-.172),.011),box((-.05,1.035,-.17),(.02,.012,.03),.004))
tronc('ouvrier',H,[(bandes(H),'peint',R_(0xc9ccb8),.7),(gil(H),'accent',p_tissu),(haut_(H,[((.09,1.02,.1),(.05,.05,.05))],(.92,.01),.01,encol(.3),o=9),'haut',p_tissu),(u(ceinture(H),outils),'cuir',p_tissu),(bas_de_corps(H),'bas',p_tissu)],lo=(-.18,.835,-.25),hi=(.215,1.615,.25),pl=[((.09,1.03,.1),(.03,.03,.03))])
rad=u(box((.09,1.41,.12),(.014,.026,.016),.005),cap((.09,1.43,.128),(.088,1.5,.13),.0035),box((.118,1.33,-.065),(.005,.02,.017),.004)); holst=u(box((.0,.92,-.165),(.03,.06,.016),.008),box((.045,.965,.13),(.02,.024,.018),.005),box((-.03,.965,.148),(.025,.024,.016),.005))
tronc('police',G_,[(rad,'cuir',p_tissu),(col_chemise(G_),'haut',p_tissu),(haut_(G_,[((.12,1.1,.05),(.05,.06,.05))],(.935,.006),.01,encol(.5,1.48),o=4),'haut',p_tissu),(u(ceinture(G_),holst),'cuir',p_tissu),(bas_de_corps(G_),'bas',p_tissu)],lo=(-.18,.835,-.25),hi=(.23,1.615,.25),pl=[((.125,1.1,.05),(.03,.035,.03))])
# explosif : ventre distendu, poches de gaz luisantes
B0=su(.05,buste(0,ventre=1.,large=1.1),ell((.075,1.08,0),(.155,.17,.175)),ell((.02,1.27,0),(.13,.13,.165))); pus=[((.215,1.12,.03),.05),((.2,1.02,-.06),.04),((.17,1.2,-.08),.036),((.18,1.0,.075),.034),((.13,1.27,.09),.03),((.03,1.12,.185),.032),((.05,1.3,-.135),.03),((-.09,1.3,.06),.04),((-.1,1.2,-.05),.034),((.2,1.17,.09),.022)]
PUS=u(*[ell(c,(r,r,r)) for c,r in pus]); mb=lambda v,n:np.tile(lin(0xff9a2a),(len(v),1))*tavelures(v,45,.3)
pe_=su(.014,B0,*[ell(c,(r*1.16,r*1.16,r*1.16)) for c,r in pus]); 
tronc('explosif',cut(rug(pe_,.004,18,2),*[lambda p,c=c,r=r:ell(tuple(V(*c)+(V(*c)-V(0,1.1,0))*V(.3,.12,.3)),(r*1.02,)*3)(p) for c,r in pus],k=.004),[(sym(chemin_ if False else cap((.12,1.2,.1),(.02,1.45,.1),.016)),'cuir',p_tissu),(inter(dep(off(B0,.006),plis(.004,15,.8,6)),lambda p:np.maximum(p[...,1]-.955,.85-p[...,1])),'bas',p_tissu)],devant=[(PUS,'lueur',mb)],lo=(-.2,.835,-.26),hi=(.29,1.615,.26),tris=4200)
# cracheur / hurleur : décharnés
poche_=su(.015,ell((.07,1.36,0),(.05,.075,.06)),ell((.08,1.29,.035),(.03,.035,.03)),ell((.075,1.3,-.04),(.03,.04,.03)))
tronc('cracheur',M,[(inter(haut_(M,[((.1,1.2,0),(.09,.16,.12)),((-.1,1.15,.05),(.05,.12,.06))],(.93,.05),.008,encol(.6),o=6),lambda p:p[...,1]*0-1),'haut',p_tissu),(bas_de_corps(M),'bas',p_tissu)],devant=[(rug(poche_,.003,45,2),'lueur',lambda v,n:np.tile(lin(0x9be84a),(len(v),1))*tavelures(v,50,.3))])
tronc('hurleur',buste(1.25),[(inter(dechire(haut_(M,(),(1.02,.09),.007,encol(.2),7),[((.09,1.3,.05),(.07,.12,.07)),((-.09,1.2,-.05),(.06,.12,.07))],None,8),lambda p:p[...,1]*0-1),'haut',p_tissu),(bas_de_corps(M),'bas',p_tissu)],extra=[((.09,1.3,0),(.06,.2,.09))])
# sac du porteur (posé sur la poitrine)
sac=su(.014,box((-.17,1.27,0),(.055,.16,.13),.035),box((-.23,1.2,0),(.022,.07,.1),.018)); br_=sym(u(cap((-.1,1.42,.09),(.0,1.47,.1),.015),cap((.0,1.47,.1),(.105,1.38,.1),.015),cap((.105,1.38,.1),(.09,1.15,.15),.013)))
region('sac','poitrine',[(u(box((-.238,1.19,0),(.01,.02,.03),.004),box((-.215,1.35,0),(.012,.015,.12),.005)),'cuir',p_tissu),(dep(u(sac,br_),plis(.004,16,.9,4)),'accent',p_tissu)],(-.28,1.08,-.18),(.14,1.5,.18),.0055,1700)
# ================================================= BRAS =================================================
bras('nu',.5); bras('nu_plaie',.5,plaies=[((.03,1.26,.215),(.03,.05,.03)),((.02,.98,.262),(.022,.035,.022))]); bras('maigre',1.,ouverte=.45); bras('maigre_plaie',1.,plaies=[((.02,1.04,.255),(.025,.05,.03))],ouverte=.45)
bras('court',.45,(1.2,.004)); bras('court_plaie',.45,(1.22,.005),plaies=[((.02,1.05,.258),(.028,.055,.03))]); bras('court_os',.45,(1.19,.004),os_avant=True)
bras('long',.45,(.92,.003)); bras('long_dechire',.45,(1.0,.004),trous=[((.02,1.2,.24),(.04,.05,.04))],plaies=[((.02,1.2,.235),(.028,.035,.03))]); bras('long_os',.45,(1.07,.004),os_avant=True)
bras('veste',.35,(.915,.012),zone='veste'); bras('veste_dechire',.35,(1.02,.012),zone='veste',trous=[((.0,1.3,.24),(.04,.05,.04))],plaies=[((.02,.97,.26),(.024,.035,.025))]); bras('veste_os',.4,(1.09,.012),zone='veste',os_avant=True)
bras('gant',.3,(.93,.006),gant='cuir',trous=[((.02,1.12,.25),(.035,.04,.035))]); bras('gros_nu',.0,gros=1.25); 
# ================================================= JAMBES =================================================
jambe('jean',.4,(.1,0)); jambe('jean_troue',.4,(.12,0),trous=[((.05,.5,.11),(.045,.055,.05)),((.03,.74,.15),(.05,.05,.04))],plaies=[((.05,.5,.115),(.028,.03,.03))]); jambe('jean_court',.45,(.36,0),plaies=[((-.03,.3,.12),(.03,.06,.03))]); jambe('jean_nu',.45,(.25,0),'nu')
jambe('costume',.35,(.085,.003)); jambe('short',.5,(.56,.008)); jambe('nue',.45,None); jambe('nue_nu',.5,None,'nu',plaies=[((.035,.66,.12),(.03,.05,.035))]); jambe('nue_os',.6,None,'nu',plaies=[((.03,.32,.1),(.035,.09,.04))],os_=True); jambe('bottes',.3,(.17,.008),'botte'); jambe('maigre',1.,(.42,-.004),'nu',plaies=[((.0,.26,.12),(.025,.06,.03))]); jambe('large',.0,(.09,.004),gros=1.1)
exec(open('geants.py').read())
sauver(OUT)
