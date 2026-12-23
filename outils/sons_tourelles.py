# Sons des tourelles : montés à partir d'enregistrements réels CC0 (voir sons/tourelles/LICENCES.md).
# usage : python3 sons_tourelles.py <dossier sons armes> <dossier sons environnement> <sortie>
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
A, E, S = sys.argv[1:4]; F = 44100; R = np.random.default_rng(7)
def lire(p):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(F),'-f','f32le','-'],capture_output=True,check=True).stdout, np.float32).astype(np.float64)
def norm(x, p=.95): return x / (np.abs(x).max() + 1e-9) * p
def debut(x, s=.12):  # cale l'attaque au début
    i = int(np.argmax(np.abs(x) > s * np.abs(x).max())); return x[max(0, i - 40):]
def vit(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def filt(x, t, f, o=2): return sosfilt(butter(o, f, t, fs=F, output='sos'), x)
def fondu(x, a=.002, b=.05):
    x = x.copy(); n, m = int(a * F), int(b * F); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def coupe(x, d, b=.08): x = x[:int(d * F)]; return fondu(x, .0005, min(b, len(x) / F * .6))
def mix(d, *l):
    o = np.zeros(int(d * F))
    for x, t, g in l:
        i = int(t * F); n = min(len(x), len(o) - i)
        if n > 0: o[i:i + n] += x[:n] * g
    return o
def sat(x, k=1.6): return np.tanh(x * k) / np.tanh(k)
def bruit(d): return R.standard_normal(int(d * F))
def env(d, a, r): t = np.arange(int(d * F)) / F; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / r)
def piece(x, d=1.0, g=.25, f=2600):  # écho de cour extérieure
    ir = bruit(d) * np.exp(-np.arange(int(d * F)) / F / (d / 5)); ir = filt(ir, 'low', f); ir[:int(.018 * F)] = 0; ir /= np.sqrt((ir ** 2).sum())
    return mix((len(x) + len(ir)) / F, (x, 0, 1), (fftconvolve(x, ir), 0, g))
def boucle(x, c=.12):  # boucle sans couture
    n = int(c * F); y = x[:-n].copy(); w = np.linspace(0, 1, n); y[:n] = x[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return y
def ecrire(nom, x, p=.92, q='96k'):
    b = nom in ('gatling-tir', 'brasier-boucle', 'scies-moteur', 'bobine-veille')  # boucles en ogg : pas de blanc au raccord
    x = norm(sosfilt(butter(4, 48, 'high', fs=F, output='sos'), np.concatenate([x, x]))[len(x):] if b else filt(x, 'high', 48, 4), p); y = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(F),'-ac','1','-i','-',*(['-c:a','libvorbis','-q:a','4',f'{S}/{nom}.ogg'] if b else ['-b:a',q,f'{S}/{nom}.mp3'])], input=y, check=True); print(nom, round(len(x) / F, 2))
P = lambda n: norm(debut(lire(f'{A}/proche/{n}.mp3'))); M = lambda n: norm(debut(lire(f'{A}/meca/{n}.mp3'))); L = lambda n: norm(debut(lire(f'{A}/loin/{n}.mp3'), .05)); I = lambda n: norm(debut(lire(f'{A}/impacts/{n}.mp3')))
sn = [P('sniper-1a'), P('sniper-2b'), P('sniper-4a')]; r762 = P('rifle-snake762a'); ak = [P('rifle-2a'), P('rifle-2b'), P('rifle-3a')]; p22 = P('pistol-snake22a'); sg = [P('shotgun-1a'), P('shotgun-3a')]
metal = [I('metal-0'), I('metal-1'), I('metal-2'), I('metal-3')]; moto = lire(f'{E}/ambiance/generateur.mp3'); feu = lire(f'{E}/ambiance/feu.mp3'); gen = lire(f'{E}/ambiance/generateur.mp3'); tonnerre = lire(f'{E}/ambiance/tonnerre-1.mp3')
auto = norm(debut(lire(f'{A}/autocannon.mp3'))); roq = norm(debut(lire(f'{A}/rocket-launch.mp3'), .05))
# 1. jumelée : calibre 12,7, coup sec et lourd + culasse
for i in range(4):
    x = mix(.62, (vit(sn[i % 3], .8 + i * .015), 0, .9), (filt(vit(auto, 1.05), 'low', 420), .001, .3), (filt(ak[i % 3], 'high', 900), 0, .85), (vit(M('culasse-308'), 1.5), .045, .16), (filt(metal[i % 4], 'high', 2500), .05, .05))
    ecrire(f'jumelee-{i+1}', coupe(piece(sat(x, 2.2), .5, .22), .62, .35))
# 2. gatling : rafale continue (50 coups/s) à partir d'un vrai coup, en boucle ; moteur et fin de rafale
base = [coupe(sat(mix(.2, (vit(s, 1.12), 0, 1), (filt(auto, 'low', 300), 0, .22)), 2.4), .16, .1) for s in (sn[0], r762, ak[0], sn[2])]
D = 1.4; g = np.zeros(int((D + .3) * F)); t = 0.; k = 0
while t < D + .1:
    x = base[k % 4]; j = int(t * F); n = min(len(x), len(g) - j); g[j:j + n] += x[:n] * R.uniform(.8, 1.05); t += .02 + R.normal(0, .0006); k += 1
g = sat(g / np.abs(g).max(), 1.8); g = g[int(.1 * F):int((D + .1) * F)]; g += .12 * filt(g, 'low', 160)
ecrire('gatling-tir', boucle(g)); fin = mix(1.5, (coupe(base[0], .16), 0, 1), (filt(L('sniper-1a'), 'low', 2400), 0, .8), (filt(L('rifle-1a'), 'low', 1600), .02, .5)); ecrire('gatling-fin', coupe(piece(fin, 1.2, .45), 1.5, .9))
def moteur(d, f0, f1):  # sifflement d'un moteur électrique et de ses engrenages
    f = f0 + (f1 - f0) * (np.linspace(0, 1, int(d * F)) ** .7 if f1 > f0 else 1 - (1 - np.linspace(0, 1, int(d * F))) ** 1.6); ph = np.cumsum(f) / F * 2 * np.pi
    o = sum(np.sin(ph * h + R.uniform(0, 6)) * a for h, a in ((1, .5), (2, .35), (3.01, .3), (5.02, .16), (8.03, .12), (13, .07))); b = filt(bruit(d), 'band', [500, 5000]) * (.25 + .2 * np.sin(ph / 4)); return o * (f / max(f0, f1)) ** .6 + b * (f / max(f0, f1))
ecrire('gatling-lance', fondu(moteur(.85, 40, 330), .02, .06), .7); ecrire('gatling-arret', fondu(moteur(1.7, 330, 25), .01, .4), .7)
# 3. lance-grenades : « thoump » creux + barillet
for i in range(3):
    c = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-np.arange(int(.3 * F)) / F / .05) + 62) / F) * env(.3, .002, .07)
    x = mix(1.3, (filt(vit(sg[i % 2], .7), 'low', 3200), 0, 1.0), (c, 0, .38), (filt(bruit(.12), 'band', [400, 3000]) * env(.12, .003, .03), 0, .2), (vit(M('recharge-coup-unique'), 1.15), .45, .3), (vit(M('culasse-308'), .8), .8, .22)); ecrire(f'grenades-{i+1}', coupe(piece(x, .5, .2), 1.35, .3))
# 4. précision : claquement + longue traîne + culasse
for i in range(2):
    x = mix(2.6, (vit(P(['sniper-snake54ra', 'sniper-2c'][i]), .74), 0, 1), (filt(vit(auto, .8), 'low', 260), 0, .35), (filt(vit(sn[i], .9), 'high', 2500), 0, .4), (vit(L(['sniper-3a', 'sniper-4b'][i]), .85), .06, .6), (vit(M('culasse-mosin'), .95), 1.15, .3), (vit(M('cartouche'), .85), 1.75, .16)); ecrire(f'precision-{i+1}', coupe(piece(sat(x, 1.9), 1.4, .35, 1900), 2.6, .7))
# 5. roquettes : départ + souffle qui s'éloigne
for i in range(3):
    x = mix(1.5, (vit(roq, .85 + .1 * i), 0, 1), (filt(vit(sg[0], .5), 'low', 700), 0, .5), (filt(bruit(1.2), 'band', [250, 2600]) * env(1.2, .03, .32), .02, .22)); ecrire(f'roquettes-{i+1}', coupe(piece(x, .7, .25), 1.5, .6))
ecrire('roquettes-recharge', coupe(mix(2.4, (vit(M('recharge-308'), .7), 0, .8), (vit(metal[1], .55), .6, .3), (vit(M('armement-ak'), .65), 1.4, .8), (vit(metal[2], .6), 1.75, .35)), 2.4, .3), .75)
# 6. récup' : vieille mitrailleuse qui ferraille, et enrayage
for i in range(4):
    x = mix(.5, (vit(ak[i % 3], .92 + i * .02), 0, 1), (vit(metal[i], 1.1 + i * .08), .03, .28), (vit(M('armement-ak'), 1.7), .05, .25), (filt(bruit(.05), 'high', 3000) * env(.05, .001, .01), .06, .1)); ecrire(f'recup-{i+1}', coupe(piece(sat(x, 1.7), .35, .18), .5, .25))
ecrire('recup-enraye', coupe(mix(2.0, (vit(M('culasse-ar'), .9), 0, .8), (metal[3], .12, .4), (vit(M('armement-ak'), .9), .75, .9), (vit(metal[0], .8), .82, .4), (vit(M('armement-ak'), 1.05), 1.35, 1)), 2.0, .2), .85)
# 7. lance-flammes : allumage, ronflement en boucle, extinction
def flamme(d):
    b = filt(bruit(d), 'band', [60, 900]); s = filt(bruit(d), 'band', [900, 5000]); m = 1 + .45 * filt(bruit(d), 'low', 11, 2) / .02 * .4; m = np.clip(m, .35, 1.9); fe = np.resize(norm(feu), int(d * F)); return b / b.std() * .5 * m + s / s.std() * .16 * m + fe * .5
f = sat(flamme(3.2) * .5, 1.4); ecrire('brasier-boucle', boucle(f, .4), .85)
ecrire('brasier-allume', coupe(flamme(.8)[:int(.8 * F)] * env(.8, .09, .22) + mix(.8, (vit(metal[2], 1.6), 0, .8), (filt(vit(roq, .7), 'low', 900), .03, 1.4)), .8, .3), .85); ecrire('brasier-coupe', coupe(filt(bruit(.7), 'band', [700, 6000]) * env(.7, .01, .16) + mix(.7, (vit(metal[0], .9), .02, 1.2)), .7, .2), .5)
# 8. scies : bras d'acier qui claque, lame qui chante et s'éloigne ; moteur à vide
for i in range(3):
    n = int(.9 * F); tt = np.arange(n) / F; ch = sum(np.sin(2 * np.pi * h * (1 - .12 * tt) * tt + R.uniform(0, 6)) * a for h, a in ((1240 + 70 * i, .5), (2310, .35), (3890, .3), (5470, .2), (7130, .12))) * np.exp(-tt / .28) * (1 + .6 * np.sin(2 * np.pi * 47 * tt)); corde = np.sin(2 * np.pi * np.cumsum(95 + 60 * np.exp(-tt / .03)) / F) * np.exp(-tt / .06)
    ecrire(f'scies-{i+1}', coupe(piece(mix(1.0, (corde, 0, .4), (vit(M('armement-ar'), .8), 0, .5), (vit(metal[i], .7), .005, .8), (ch, .012, .34), (filt(bruit(.7), 'band', [1500, 6000]) * env(.7, .05, .16) * .12, .02, 1)), .5, .2), 1.0, .3))
mo = norm(moto[:int(4 * F)]); ecrire('scies-moteur', boucle(filt(vit(mo, 1.55), 'high', 120) + .12 * norm(moteur(len(vit(mo, 1.55)) / F, 420, 421)), .25), .6)
# 9. cloueuse : gâchettes pneumatiques en grappe + air qui s'échappe
for i in range(3):
    l = [];
    for k in range(6): q = k * .021 + R.uniform(0, .008); l += [(coupe(filt(vit(p22, .8 + R.uniform(-.06, .1)), 'band', [250, 7000]), .12), q, .7), (coupe(vit(metal[k % 4], 1.5 + R.uniform(0, .4)), .08), q + .004, .3)]
    pou = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-np.arange(int(.15 * F)) / F / .03) + 70) / F) * env(.15, .001, .035); l += [(pou, 0, .8), (filt(bruit(.42), 'high', 2200) * env(.42, .02, .09), .12, .22)]
    ecrire(f'clous-{i+1}', coupe(piece(sat(mix(.62, *l), 1.5), .35, .15), .62, .2))
# 10. bobine : claquement d'arc + grésillement 100 Hz ; ronflement de charge
to = norm(debut(tonnerre, .5))
for i in range(4):
    d = .75; n = int(d * F); tt = np.arange(n) / F; ec = np.zeros(n)
    for q in np.cumsum(R.exponential(.0085, 120)):
        j = int(q * F)
        if j < n - 400: ec[j:j + 400] += bruit(400 / F + .0001)[:400] * np.exp(-np.arange(400) / 45) * R.uniform(.4, 1)
    bz = np.sign(np.sin(2 * np.pi * 100 * tt)) * np.abs(np.sin(2 * np.pi * 100 * tt)) ** .3; bz = filt(bz * (1 + .4 * filt(bruit(d), 'low', 40) * 8), 'high', 260); x = mix(d + .35, (coupe(filt(to[int(.02 * i * F):], 'high', 500), .3), 0, 1.0), (coupe(filt(p22, 'high', 2500), .06), 0, .9), (filt(ec, 'high', 900) * np.exp(-tt / .26), 0, .55), (bz * np.exp(-tt / .22), 0, .3)); ecrire(f'bobine-{i+1}', coupe(piece(x, .4, .15), d + .2, .3))
tt = np.arange(int(2.0 * F)) / F; h = sum(np.sin(2 * np.pi * 50 * k * tt) * a for k, a in ((1, .25), (2, .6), (4, .35), (6, .22), (8, .12), (12, .08))) + .05 * filt(bruit(2.0), 'high', 2500) * (np.sin(2 * np.pi * 100 * tt) > .6); ecrire('bobine-veille', boucle(h, .1), .45)
# servomoteur (toutes les tourelles militaires) : la tête pivote
for i in range(2): d = .5 + .15 * i; x = fondu(moteur(d, 180, 260 + 40 * i) * np.minimum(1, np.linspace(0, 8, int(d * F))), .03, .12); ecrire(f'servo-{i+1}', mix(d + .05, (norm(x), 0, .7), (vit(metal[1], 1.8), d - .06, .12)), .5)
# grincement (tourelles apocalypse)
for i in range(2): n = int(.6 * F); tt = np.arange(n) / F; fq = 420 + 90 * np.sin(tt * 9 + i) + 60 * filt(bruit(.6), 'low', 12)[:n] * 20; g = np.sin(2 * np.pi * np.cumsum(fq) / F); g = np.sign(g) * np.abs(g) ** .5 * (np.sin(2 * np.pi * (31 + 6 * i) * tt) > -.3); ecrire(f'grince-{i+1}', fondu(filt(g, 'band', [500, 3500]) + .3 * mix(.6, (vit(metal[2], .7), 0, 1))[:n], .05, .2), .4)
