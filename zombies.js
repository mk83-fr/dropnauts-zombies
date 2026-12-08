// Mod Zombies v0.5.9 : dégâts de contact gérés par le mod
// Nouveautés : difficulté croissante, vagues de nuit, Cracheur / Hurleur / Explosif,
// direction des vagues, boss toutes les 5 vagues, compteur de survie.

// Archétypes propres au mod : ils ne sont créés que par le système de vagues.
const TYPES = {
  marcheur:  { nom: "Infecté",   role: "zealot",  hp: 60,  v: 2.3, taille: 1.0,  teinte: 0x7fb069, degats: 8,  portee: 2.2, delai: 1.4 },
  coureur:   { nom: "Coureur",   role: "zealot",  hp: 35,  v: 5.4, taille: 0.95, teinte: 0xb6c94a, degats: 7,  portee: 2.2, delai: 0.9 },
  colosse:   { nom: "Colosse",   role: "zealot",  hp: 260, v: 2.0, taille: 1.3,  teinte: 0x4f7a4a, degats: 20, portee: 2.6, delai: 2.2 },
  cracheur:  { nom: "Cracheur",  role: "zealot",  hp: 40,  v: 2.6, taille: 1.0,  teinte: 0x4fd0a0, degats: 4,  portee: 2.0, delai: 1.6 },
  hurleur:   { nom: "Hurleur",   role: "zealot",  hp: 70,  v: 2.5, taille: 1.05, teinte: 0xa070c8, degats: 8,  portee: 2.2, delai: 1.4 },
  explosif:  { nom: "Explosif",  role: "zealot",  hp: 50,  v: 4.0, taille: 1.1,  teinte: 0xe08a3c },
  boss:      { nom: "Titan",     role: "zealot",  hp: 900, v: 2.4, taille: 1.7,  teinte: 0x2f4f2f, degats: 28, portee: 3.0, delai: 2.2 },
};

const DIFFS = {
  facile:    { nom: "Facile",    base: 6,  croiss: 0.20, pv: 0.8, vit: 0.9 },
  normal:    { nom: "Normal",    base: 10, croiss: 0.30, pv: 1.0, vit: 1.0 },
  cauchemar: { nom: "Cauchemar", base: 16, croiss: 0.45, pv: 1.3, vit: 1.15 },
};

const DIRS = { groupes: "Plusieurs endroits (groupes)", tout: "Tout autour (éparpillés)", hasard: "Un côté au hasard", nord: "Nord", sud: "Sud", est: "Est", ouest: "Ouest" };
// angle (radians) dans le plan x/z : x = cos, z = sin
const ANGLES = { nord: -Math.PI / 2, sud: Math.PI / 2, est: 0, ouest: Math.PI };

export default function setup(api) {
  const g0 = () => window.__game;
  const S = { diff: "normal", dir: "groupes", sons: "oui", anim: "oui", modele: "oui", auto: "non", intervalle: 90, taille: 0, // taille 0 = automatique
              vague: 0, tues: 0, survecues: 0, derniere: 0, msg: "", nuitAvant: false, arretVagues: false };
  const vivants = new Set();
  let vagueEnCours = null; // ensemble des infectés de la vague actuelle

  const D = () => DIFFS[S.diff];

  // --- tirage des types selon le numéro de vague ---
  const tirer = (n) => {
    const poids = { marcheur: 8, coureur: 3 };
    if (n >= 2) poids.cracheur = 2;
    if (n >= 3) poids.explosif = 1.5;
    if (n >= 4) poids.hurleur = 1;
    if (n >= 5) poids.colosse = 1 + Math.min(3, (n - 5) * 0.3);
    const tot = Object.values(poids).reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (const [k, p] of Object.entries(poids)) { r -= p; if (r < 0) return k; }
    return "marcheur";
  };

  const nuit = () => {
    const g = g0();
    try { if (g && g.atmos && g.atmos.night > 0.5) return true; } catch (_) {}
    return false;
  };

  const ancre = (g) => {
    const u = g.units.filter(x => x.alive && !x.extracted && !x.mounted && x.side === "friendly" && !x.civilian && !x.colonist);
    return u.length ? u[Math.floor(Math.random() * u.length)] : null;
  };

  const teinter = (e, couleur) => {
    try {
      const cr = ((couleur >> 16) & 255) / 255, cg = ((couleur >> 8) & 255) / 255, cb = (couleur & 255) / 255;
      e.mesh.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const copies = mats.map(m => { const c = m.clone(); if (c.color) c.color.lerp({ r: cr, g: cg, b: cb }, 0.6); return c; });
        o.material = Array.isArray(o.material) ? copies : copies[0];
      });
    } catch (err) { console.warn("[zombies] teinte", err); }
  };

  const creer = (g, x, z, cle, lot) => {
    const t = TYPES[cle], d = D();
    const e = g.spawnEnemy(x, z, { mode: t.mode || "swarm" }, t.role);
    if (!e) return null;
    e.calm = false; e.neutral = false;
    if (e.ai) e.ai.calm = false;
    g.invalidateTargets?.();
    e._zombie = cle;
    e.name = t.nom + " " + Math.floor(Math.random() * 900 + 100);
    const pv = Math.round(t.hp * d.pv * (1 + Math.min(1.5, 0.06 * Math.max(0, S.vague - 1))));
    e.maxHp = pv; e.hp = pv; e.speed = t.v * d.vit; e.fearless = true;
    try { if (e.mesh && t.taille !== 1) e.mesh.scale.multiplyScalar(t.taille); } catch (_) {}
    let modeleOk = false;
    try { modeleOk = S.modele === "oui" && !!MODELE && MODELE.installerModele(e, MODELES[cle] || MODELES.marcheur); } catch (err) { console.warn("[zombies] modèle", err); }
    if (!modeleOk) teinter(e, t.teinte);
    e._lotVague = lot; e._hurlerT = g.time; e._zActionAt = g.time + 2 + Math.random() * 3; e._zombieExplose = false;
    vivants.add(e);
    if (lot) lot.add(e);
    installerPose(e);
    if (cle === "boss") emettre(g, e, "boss");
    return e;
  };

  const point = (g, a, angle, dmin, dmax) => {
    const d = dmin + Math.random() * (dmax - dmin);
    const p = g.nav.nearestFree(a.pos.x + Math.cos(angle) * d, a.pos.z + Math.sin(angle) * d, 8);
    if (!p) return null;
    return Array.isArray(p)
      ? { x: g.nav.minX + p[0] + 0.5, z: g.nav.minZ + p[1] + 0.5 }
      : { x: p.x, z: p.z };
  };

  // ============ MODÈLE 3D (modele.js) ============
  let MODELE = null;
  try { import(new URL("modele.js", import.meta.url).href + "?v=" + Date.now()).then(m => { MODELE = m; }).catch(err => console.warn("[zombies] modèle", err)); } catch (err) { console.warn("[zombies] modèle", err); }
  const MODELES = {
    marcheur: { peau: 0x7fa070, tissu: 0x4a5a48, pantalon: 0x2e3440, sang: 0x6a1a1a, machoire: true },
    coureur:  { peau: 0x9cb060, tissu: 0x6a5a3a, pantalon: 0x3a3a2a, sang: 0x7a2020, machoire: true },
    colosse:  { peau: 0x777977, tissu: 0x514e4a, pantalon: 0x292827, sang: 0x5a3838, large: 1.3, massif: true, musculaire: true, debardeur: 0x77716b, vesteDechiree: 0x514e4a, cicatrices: 0x4c3b39, bottes: true, boucheBeante: true, yeuxPales: true },
    cracheur: { peau: 0xb4aca3, tissu: 0xaaa087, pantalon: 0x242326, sang: 0x642f2c, maigre: true, minceFeminin: true, brasLongs: true, jambesLongues: true, brasNus: true, debardeur: 0xb7aa8d, debardeurDechire: true, haillons: true, couLong: true, tresses: 0x171719, boucheBeante: true, dents: 0xe9ddd1, commissures: 0x73383b, baveAcide: 0x65ce72, yeuxPales: true, cicatrices: 0x684d49, tachesSombres: 0x4d4643, griffesSang: 0x6e3430, sacsAcide: 0x7ae49c, piedsNus: true },
    hurleur:  { peau: 0xcbb9b4, tissu: 0x51474a, pantalon: 0x252328, sang: 0x713b40, maigre: true, cotes: true, brasLongs: true, jambesLongues: true, haillons: true, boucheBeante: true, gorge: 0x8e494c },
    explosif: { peau: 0x85817c, tissu: 0x3e4035, pantalon: 0x565940, sang: 0x70423a, large: 1.12, torseNu: true, beret: 0x941b24, insigne: 0xd8b84d, treillis: true, genouilleres: 0x292a27, mitaines: true, bottes: true, boucheBeante: true, yeuxPales: true, ventreExplosif: 0xf05a12, pustules: 0xef6815, brasEcartes: true },
    boss:     { peau: 0x3f5f3a, tissu: 0x2a3a28, pantalon: 0x1e2024, sang: 0x4a1010, pointes: true, couronne: true, large: 1.2, massif: true, machoire: true },
  };

  // ============ DÉMARCHE (pose modifiée image par image) ============
  // Le jeu recalcule la pose à chaque image : on enveloppe stepPose de chaque infecté
  // pour appliquer ensuite penché en avant, balancement, jambe qui traîne et à-coups.
  const POSES = {
    marcheur: { lean: 0.55, sway: 0.10, limp: 0.55 },
    coureur:  { lean: 0.95, sway: 0.06, limp: 0.85 },
    colosse:  { lean: 0.35, sway: 0.07, limp: 0.70 },
    cracheur: { lean: 0.82, sway: 0.15, limp: 0.70 },
    hurleur:  { lean: -0.12, sway: 0.05, limp: 0.90 },
    explosif: { lean: 0.60, sway: 0.16, limp: 0.80 },
    boss:     { lean: 0.30, sway: 0.05, limp: 0.80 },
  };
  const installerPose = (e) => {
    try {
      const proto = Object.getPrototypeOf(e);
      const orig = proto.stepPose;
      if (typeof orig !== "function" || !e.body || !e.body.upper) return;
      const P = POSES[e._zombie] || POSES.marcheur;
      e._zph = Math.random() * 6.28;
      e.stepPose = function (...a) {
        const r = orig.apply(this, a);
        if (S.anim !== "oui") return r;
        try {
          const b = this.body; if (!b || !b.upper) return r;
          const T = performance.now() / 1000 + this._zph;
          b.upper.rotation.x = P.lean + 0.07 * Math.sin(T * 1.7);
          b.upper.rotation.z = P.sway * Math.sin(T * 2.1) + P.sway * 0.6;
          b.upper.rotation.y = 0.2 * Math.sin(T * 0.9) * Math.sin(T * 0.37);
          if (b.legL) { b.legL.rotation.x = b.legL.rotation.x * P.limp - 0.12; }
          if (this._zm && MODELE) MODELE.animerBras(this, P.lean, T, false);
        } catch (_) {}
        return r;
      };
    } catch (err) { console.warn("[zombies] pose", err); }
  };

  // ============ SONS (synthétisés, aucun fichier audio) ============
  let ctx = null, maitre = null, actifs = 0;
  const audio = () => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); maitre = ctx.createGain(); maitre.gain.value = 0.55; maitre.connect(ctx.destination);
    } catch (_) { ctx = null; }
    return ctx;
  };
  const reveiller = () => { try { if (ctx && ctx.state === "suspended") ctx.resume(); } catch (_) {} };
  const amorcer = () => { audio(); reveiller(); };
  window.addEventListener("pointerdown", amorcer, true);
  window.addEventListener("keydown", amorcer, true);

  let bruit = null;
  const tamponBruit = () => {
    if (bruit) return bruit;
    const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (bruit = buf);
  };

  // type : parametres d'un grognement
  const VOIX = {
    marcheur: { f: 85,  dur: 1.2, f1: [650, 420], vib: 5,  souffle: 0.25, vol: 0.5 },
    coureur:  { f: 150, dur: 0.5, f1: [900, 700], vib: 9,  souffle: 0.55, vol: 0.45 },
    colosse:  { f: 55,  dur: 1.9, f1: [420, 260], vib: 4,  souffle: 0.3,  vol: 0.8 },
    cracheur: { f: 190, dur: 0.8, f1: [800, 500], vib: 15, souffle: 0.7,  vol: 0.45 },
    hurleur:  { f: 420, dur: 1.5, f1: [1100, 1500], vib: 7, souffle: 0.2, vol: 0.7, monte: true },
    appel:    { f: 1050, dur: 2.2, f1: [1750, 2450], vib: 11, souffle: 0.45, vol: 0.9, monte: true },
    explosif: { f: 110, dur: 0.9, f1: [600, 500], vib: 11, souffle: 0.8,  vol: 0.5, pulse: 8 },
    boss:     { f: 40,  dur: 2.6, f1: [350, 200], vib: 3,  souffle: 0.4,  vol: 1.0 },
    mort:     { f: 130, dur: 0.55, f1: [700, 300], vib: 6, souffle: 0.5,  vol: 0.55 },
  };

  const voix = (cle, gain, pan) => {
    if (S.sons !== "oui" || gain < 0.03 || actifs >= 8) return;
    const c = audio(); if (!c || c.state !== "running") return;
    const v = VOIX[cle] || VOIX.marcheur, t = c.currentTime, dur = v.dur * (0.85 + Math.random() * 0.3);
    const f0 = v.f * (0.9 + Math.random() * 0.25);
    actifs++; setTimeout(() => { actifs = Math.max(0, actifs - 1); }, dur * 1000 + 100);
    const sortie = c.createGain(); sortie.gain.value = 0;
    let fin = sortie;
    if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan || 0)); sortie.connect(sp); fin = sp; }
    fin.connect(maitre);
    // enveloppe
    const pic = Math.min(1, gain) * v.vol;
    sortie.gain.setValueAtTime(0, t);
    sortie.gain.linearRampToValueAtTime(pic, t + 0.08);
    sortie.gain.setValueAtTime(pic, t + dur * 0.55);
    sortie.gain.linearRampToValueAtTime(0, t + dur);
    if (v.pulse) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = v.pulse; lg.gain.value = pic * 0.5; l.connect(lg); lg.connect(sortie.gain); l.start(t); l.stop(t + dur); }
    // corde vocale : dent de scie qui descend (ou monte pour le Hurleur)
    const o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f0 * (v.monte ? 1.7 : 0.65)), t + dur);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = v.vib; vg.gain.value = f0 * 0.05; vib.connect(vg); vg.connect(o.frequency);
    // voyelle : deux filtres passe-bande qui glissent
    const mix = c.createGain(); mix.gain.value = 1;
    [[v.f1[0], v.f1[1], 7], [v.f1[0] * 2.2, v.f1[1] * 2.0, 9]].forEach(([a, b, q], i) => {
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
      bp.frequency.setValueAtTime(a, t); bp.frequency.linearRampToValueAtTime(b, t + dur);
      const gg = c.createGain(); gg.gain.value = i === 0 ? 1.0 : 0.45;
      o.connect(bp); bp.connect(gg); gg.connect(mix);
    });
    // grain (légère saturation)
    const ws = c.createWaveShaper(), courbe = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; courbe[i] = Math.tanh(x * 2.2); }
    ws.curve = courbe; mix.connect(ws); ws.connect(sortie);
    // souffle
    const nz = c.createBufferSource(); nz.buffer = tamponBruit(); nz.loop = true;
    const nb = c.createBiquadFilter(); nb.type = "bandpass"; nb.frequency.value = 1000 + Math.random() * 600; nb.Q.value = 0.8;
    const ng = c.createGain(); ng.gain.value = v.souffle * 0.5;
    nz.connect(nb); nb.connect(ng); ng.connect(sortie);
    o.start(t); vib.start(t); nz.start(t);
    o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05); nz.stop(t + dur + 0.05);
  };

  // volume et placement d'après la distance au Dropnaut le plus proche et la position à l'écran
  const emettre = (g, e, cle) => {
    if (S.sons !== "oui") return;
    let d = 1e9;
    for (const u of g.units) { if (u.alive && u.side === "friendly" && !u.extracted && !u.mounted && !u.civilian && !u.colonist) { const dd = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z); if (dd < d) d = dd; } }
    if (d > 90) return;
    let pan = 0;
    try { const w = window.innerWidth; const sp = g.pr.worldToScreen({ x: e.pos.x, y: 1, z: e.pos.z }); pan = (sp.x - w / 2) / (w / 2); } catch (_) {}
    voix(cle, 1 - d / 90, pan);
  };

  const ciblesAmies = (g) => g.units.filter(u => u.alive && u.side === "friendly" && !u.extracted && !u.mounted && !u.civilian && !u.colonist);
  const cibleProche = (g, e, portee = Infinity) => {
    let cible = null, distance = portee;
    for (const u of ciblesAmies(g)) {
      const d = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z);
      if (d < distance) { cible = u; distance = d; }
    }
    return cible ? { unite: cible, distance } : null;
  };

  // Les armes de l'unité de base sont masquées avec le modèle zombie :
  // applique donc les coups de contact directement depuis le mod.
  const attaquerAuContact = (g, e) => {
    const t = TYPES[e._zombie];
    if (!t || !t.degats || g.time < (e._zMeleeAt || 0)) return;
    const cible = cibleProche(g, e, t.portee || 2.2);
    if (!cible) return;
    const u = cible.unite;
    let touche = false;
    try {
      if (typeof u.damage === "function") {
        u.damage(t.degats, e, g, { zone: "torso" });
        touche = true;
      }
    } catch (err) { console.warn("[zombies] coup de contact", err); }
    if (!touche) {
      try { g.explode(u.pos.x, u.pos.z, 1.2, t.degats, null); touche = true; }
      catch (err) { console.warn("[zombies] dégâts de contact", err); }
    }
    if (touche) {
      e._zMeleeAt = g.time + (t.delai || 1.4);
      emettre(g, e, e._zombie);
    }
  };

  const ralentirAcide = (u, g, secondes = 3.5) => {
    if (typeof u.speed !== "number" || u.speed <= 0) return;
    if (typeof u._zAcidBaseSpeed !== "number") u._zAcidBaseSpeed = u.speed;
    u._zAcidUntil = Math.max(u._zAcidUntil || 0, g.time + secondes);
    u.speed = Math.min(u.speed, u._zAcidBaseSpeed * 0.6);
  };

  const detonnerExplosif = (g, e) => {
    if (e._zombieExplose) return;
    e._zombieExplose = true;
    try { g.explode(e.pos.x, e.pos.z, 13, 3.2, null); } catch (err) { console.warn("[zombies] explosion", err); }
    if (e.alive) try { e.damage(99999, null, g, { zone: "torso" }); } catch (_) {}
  };

  const capaciteSpeciale = (g, e) => {
    if (!e.alive) return;
    attaquerAuContact(g, e);
    if (g.time < e._zActionAt) return;
    if (e._zombie === "cracheur") {
      const cible = cibleProche(g, e, 34);
      if (!cible) return;
      e._zActionAt = g.time + 6.5;
      const { unite } = cible;
      try { g.explode(unite.pos.x, unite.pos.z, 7, 1.4, null); } catch (err) { console.warn("[zombies] crachat acide", err); }
      for (const u of ciblesAmies(g)) {
        if (Math.hypot(u.pos.x - unite.pos.x, u.pos.z - unite.pos.z) <= 8) ralentirAcide(u, g);
      }
      emettre(g, e, "cracheur");
      return;
    }
    if (e._zombie === "colosse") {
      const cible = cibleProche(g, e, 11);
      if (!cible) return;
      e._zActionAt = g.time + 8.5;
      try { g.explode(e.pos.x, e.pos.z, 11, 2.6, null); } catch (err) { console.warn("[zombies] frappe du Colosse", err); }
      return;
    }
    if (e._zombie === "boss") {
      const cible = cibleProche(g, e, 17);
      if (!cible) { e._zTitanAverti = false; e._zActionAt = g.time + 2; return; }
      if (!e._zTitanAverti) {
        e._zTitanAverti = true; e._zActionAt = g.time + 2;
        try { g.alert && g.alert("Le Titan prépare un piétinement ! Éloigne tes unités.", "warn", 2); } catch (_) {}
        return;
      }
      e._zActionAt = g.time + 13;
      e._zTitanAverti = false;
      try { g.explode(e.pos.x, e.pos.z, 17, 4.2, null); } catch (err) { console.warn("[zombies] piétinement du Titan", err); }
      emettre(g, e, "boss");
      return;
    }
    if (e._zombie === "explosif") {
      const cible = cibleProche(g, e, 7);
      if (cible) detonnerExplosif(g, e);
    }
  };

  const restaurerRalentis = (g) => {
    for (const u of g.units) {
      if (u._zAcidUntil && g.time >= u._zAcidUntil) {
        if (typeof u._zAcidBaseSpeed === "number") u.speed = u._zAcidBaseSpeed;
        delete u._zAcidUntil; delete u._zAcidBaseSpeed;
      }
    }
  };

  // L'appel de renforts est centré et sans atténuation par distance : il traverse toute la carte.
  let audioHurleur = null;
  const crierHurleur = () => {
    if (S.sons !== "oui") return;
    try {
      if (!audioHurleur) {
        audioHurleur = new Audio(new URL("sons/hurleur-appel.mp3?v=0.5.6", import.meta.url).href);
        audioHurleur.preload = "auto";
        audioHurleur.volume = 0.82;
      }
      // Ne pas redémarrer le cri si plusieurs Hurleurs appellent presque en même temps.
      if (audioHurleur.paused || audioHurleur.ended) {
        audioHurleur.currentTime = 0;
        const lecture = audioHurleur.play();
        if (lecture && lecture.catch) lecture.catch(err => { console.warn("[zombies] audio du Hurleur", err); voix("appel", 1, 0); });
      }
    } catch (err) {
      console.warn("[zombies] audio du Hurleur", err);
      voix("appel", 1, 0);
    }
  };

  // Toutes les 0,5 s : quelques infectés au hasard grognent
  const grognements = () => {
    const g = g0(); if (!g || S.sons !== "oui" || !ctx) return;
    const v = [...vivants].filter(e => e.alive);
    if (!v.length) return;
    const nb = Math.min(2, 1 + Math.floor(v.length / 60));
    for (let i = 0; i < nb; i++) {
      if (Math.random() > 0.55) continue;
      const e = v[Math.floor(Math.random() * v.length)];
      emettre(g, e, e._zombie);
    }
  };

  // --- lancer une vague ---
  // Les infectés sont mis en file d'attente et apparaissent petit à petit (évite de figer le jeu).
  const file = [];
  const MAX_VIVANTS = 400;

  const vague = (manuel) => {
    const g = g0(); if (!g) return;
    S.arretVagues = false;
    const a = ancre(g);
    if (!a) { S.msg = "Aucun Dropnaut au sol : pas de vague."; return; }
    S.vague++;
    // +50 infectés à chaque vague : 50, 100, 150, 200...
    let n = S.taille > 0 ? S.taille : 50 * S.vague;
    n = Math.min(n, MAX_VIVANTS);
    const lot = new Set(); vagueEnCours = lot; lot._attente = 0;
    const boss = S.vague % 5 === 0;
    let cap = null;
    if (S.dir === "hasard") cap = Math.random() * Math.PI * 2;
    else if (ANGLES[S.dir] !== undefined) cap = ANGLES[S.dir];
    let nbGroupes = 0, centres = [];
    if (S.dir === "groupes") {
      nbGroupes = Math.min(8, 3 + Math.floor(n / 40));
      const decal = Math.random() * Math.PI * 2;
      for (let k = 0; k < nbGroupes; k++) {
        const ang = decal + (k / nbGroupes) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const c = point(g, ancre(g) || a, ang, 42, 64);
        if (c) centres.push(c);
      }
      if (!centres.length) centres.push(point(g, a, 0, 42, 64) || { x: a.pos.x + 45, z: a.pos.z });
      nbGroupes = centres.length;
    }
    const specs = [];
    for (let i = 0; i < n; i++) {
      specs.push({ cle: tirer(S.vague), lot, ancre: a, cap, centre: centres.length ? centres[i % centres.length] : null });
    }
    if (boss) specs.push({ cle: "boss", lot, ancre: a, cap, centre: centres.length ? centres[Math.floor(Math.random() * centres.length)] : null, grand: true });
    lot._attente = specs.length;
    file.push(...specs);
    S.derniere = g.time;
    const lieu = S.dir === "groupes" ? "en " + nbGroupes + " groupes, de points différents" : cap === null ? "de partout" : "du côté " + (S.dir === "hasard" ? "d'une direction inconnue" : S.dir);
    S.msg = "Vague " + S.vague + " : " + specs.length + " infectés arrivent " + lieu + (boss ? ", avec un TITAN !" : " !");
    try { g.alert && g.alert((boss ? "Un Titan mène la horde ! " : "Une horde approche ! ") + "Vague " + S.vague, "warn", 6); } catch (_) {}
  };

  // Fait apparaître une partie de la file (appelé toutes les 250 ms)
  const faireApparaitre = () => {
    const g = g0(); if (!g) return;
    if (S.arretVagues) { file.length = 0; return; }
    if (!file.length) return;
    let k = 0;
    while (file.length && k < 10) {
      const sp = file.shift(); k++;
      if (sp.lot) sp.lot._attente--;
      if (vivants.size >= MAX_VIVANTS + 40) continue;
      try {
        let p;
        if (sp.centre) {
          const j = Math.random() * Math.PI * 2, r = Math.random() * 9;
          const pt = g.nav.nearestFree(sp.centre.x + Math.cos(j) * r, sp.centre.z + Math.sin(j) * r, 6);
          p = pt ? (Array.isArray(pt)
            ? { x: g.nav.minX + pt[0] + 0.5, z: g.nav.minZ + pt[1] + 0.5 }
            : { x: pt.x, z: pt.z }) : null;
        } else {
          const angle = sp.cap === null ? Math.random() * Math.PI * 2 : sp.cap + (Math.random() - 0.5) * 1.2;
          p = point(g, sp.ancre, angle, 40, 66);
        }
        if (p) creer(g, p.x, p.z, sp.cle, sp.lot);
      } catch (err) { console.warn("[zombies]", err); }
    }
    try { g.invalidateTargets && g.invalidateTargets(); } catch (_) {}
  };

  const arreterVagues = () => {
    const g = g0();
    S.auto = "non";
    S.arretVagues = true;
    file.length = 0;
    vagueEnCours = null;
    if (g) S.derniere = g.time;
    S.msg = "Vagues arrêtées. Les infectés déjà présents restent sur la carte.";
  };

  const supprimer = () => {
    const g = g0(); let n = 0;
    arreterVagues();
    g.enemies.forEach(e => { if (e._zombie && e.alive) { e._silence = true; try { e.damage(99999, null, g, { zone: "torso" }); n++; } catch (_) {} } });
    S.msg = "Vagues arrêtées ; " + n + " infectés supprimés.";
  };

  const raz = () => { S.vague = 0; S.tues = 0; S.survecues = 0; S.msg = "Compteurs remis à zéro."; };

  // --- tick 1 fois/seconde : morts, explosions, hurleurs, vagues auto ---
  const tick = () => {
    const g = g0(); if (!g || !g.enemies) return;
    restaurerRalentis(g);
    for (const e of [...vivants]) {
      if (e.alive) {
        capaciteSpeciale(g, e);
        if (!e.alive) continue;
        if (!S.arretVagues && e._zombie === "hurleur" && g.time - e._hurlerT > 14 && vivants.size < MAX_VIVANTS) {
          e._hurlerT = g.time; crierHurleur();
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * Math.PI * 2;
            const p = g.nav.nearestFree(e.pos.x + Math.cos(a) * 4, e.pos.z + Math.sin(a) * 4, 6);
            if (p) try { creer(g, Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z, "coureur", e._lotVague); } catch (_) {}
          }
          S.msg = "Un Hurleur appelle des renforts !";
        }
        continue;
      }
      vivants.delete(e);
      if (e._silence) continue;
      S.tues++;
      if (Math.random() < 0.5) emettre(g, e, "mort");
      if (e._zombie === "explosif") detonnerExplosif(g, e);
    }
    // une vague est survécue quand tous ses infectés sont morts
    if (vagueEnCours && vagueEnCours.size > 0 && !(vagueEnCours._attente > 0)) {
      let reste = false; for (const e of vagueEnCours) if (e.alive) { reste = true; break; }
      if (!reste) { S.survecues++; S.msg = "Vague " + S.vague + " survécue !"; vagueEnCours = null; }
    }
    // vagues automatiques
    if (S.auto === "intervalle" && g.time - S.derniere > S.intervalle) vague(false);
    if (S.auto === "nuit") {
      const n = nuit();
      if (n && !S.nuitAvant) { try { g.alert && g.alert("La nuit tombe... les infectés rôdent.", "warn", 5); } catch (_) {} S.derniere = g.time - S.intervalle + 20; }
      if (n && g.time - S.derniere > S.intervalle) vague(false);
      S.nuitAvant = n;
    }
    majBadge();
    if (p.style.display !== "none") maj();
  };

  // --- panneau (F7) ---
  const p = document.createElement("div"); p.id = "zombies-menu";
  p.style.cssText = "position:fixed;top:60px;right:16px;z-index:99999;width:270px;background:rgba(15,25,15,.93);color:#cfe8c4;border:1px solid #5a8a4a;border-radius:8px;padding:10px;font:13px system-ui,sans-serif;display:none";
  const btn = (txt, fn) => { const b = document.createElement("button"); b.textContent = txt; b.style.cssText = "display:block;width:100%;margin:4px 0;padding:6px;background:#2d4a26;color:#e6f5de;border:1px solid #5a8a4a;border-radius:5px;cursor:pointer"; b.onclick = (ev) => { ev.stopPropagation(); fn(b); maj(); }; return b; };
  const liste = (label, opts, cle, fn) => {
    const w = document.createElement("label"); w.style.cssText = "display:block;margin:4px 0;font-size:12px";
    w.append(label + " ");
    const s = document.createElement("select"); s.style.cssText = "width:100%;padding:3px;margin-top:2px";
    for (const [k, v] of Object.entries(opts)) { const o = document.createElement("option"); o.value = k; o.textContent = v; if (String(S[cle]) === k) o.selected = true; s.appendChild(o); }
    s.onchange = () => { S[cle] = s.value; fn && fn(); maj(); };
    w.appendChild(s); return w;
  };
  const titre = document.createElement("b"); titre.textContent = "Zombies (F7)";
  const info = document.createElement("div"); info.style.cssText = "margin-top:6px;font-size:12px;opacity:.9;min-height:3.4em;line-height:1.4";
  const stats = document.createElement("div"); stats.style.cssText = "margin-top:4px;font-size:12px;opacity:.85;border-top:1px solid #3a5a30;padding-top:4px";
  const tailles = { 0: "Automatique : +50 par vague", 5: "5 infectés", 15: "15 infectés", 30: "30 infectés", 60: "60 infectés" };
  const intervalles = { 45: "Toutes les 45 s", 90: "Toutes les 90 s", 180: "Toutes les 3 min" };
  p.append(
    titre,
    liste("Difficulté :", Object.fromEntries(Object.entries(DIFFS).map(([k, v]) => [k, v.nom])), "diff"),
    liste("Direction des vagues :", DIRS, "dir"),
    liste("Taille de la vague :", tailles, "taille", () => { S.taille = +S.taille; }),
    liste("Vagues automatiques :", { non: "Désactivées", intervalle: "Régulières (jour et nuit)", nuit: "La nuit seulement" }, "auto", () => {
      const g = g0(); if (g) S.derniere = g.time;
      if (S.auto === "non") { S.arretVagues = true; file.length = 0; vagueEnCours = null; S.msg = "Vagues automatiques arrêtées ; la file d'apparition est vidée."; }
      else { S.arretVagues = false; S.msg = "Vagues automatiques activées."; }
    }),
    liste("Délai entre vagues :", intervalles, "intervalle", () => { S.intervalle = +S.intervalle; }),
    liste("Sons des infectés :", { oui: "Activés", non: "Coupés" }, "sons", () => {
      if (S.sons !== "oui" && audioHurleur) { audioHurleur.pause(); audioHurleur.currentTime = 0; }
    }),
    liste("Modèle 3D de zombie :", { oui: "Activé (nouvelles vagues)", non: "Coupé (soldat teinté)" }, "modele"),
    liste("Démarche de zombie :", { oui: "Activée", non: "Coupée (démarche normale)" }, "anim"),
    btn("Lancer une vague maintenant", () => vague(true)),
    btn("Arrêter les vagues", arreterVagues),
    btn("Arrêter et supprimer les infectés", supprimer),
    btn("Remettre les compteurs à zéro", raz),
    info, stats
  );
  const maj = () => {
    const g = g0(); const n = g ? g.enemies.filter(e => e._zombie && e.alive).length : 0;
    info.textContent = S.msg;
    stats.textContent = "Vague n° " + S.vague + " · survécues : " + S.survecues + " · infectés tués : " + S.tues + " · en vie : " + n + (nuit() ? " · NUIT" : "");
  };
  document.body.appendChild(p);

  // Compteur de vague toujours visible (en haut au centre)
  const badge = document.createElement("div"); badge.id = "zombies-compteur";
  badge.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99998;background:rgba(15,25,15,.88);color:#d8f0cc;border:1px solid #5a8a4a;border-radius:8px;padding:5px 14px;font:600 14px system-ui,sans-serif;pointer-events:none;display:none;white-space:nowrap";
  document.body.appendChild(badge);
  const majBadge = () => {
    const g = g0(); if (!g) return;
    if (S.vague === 0) { badge.style.display = "none"; return; }
    const vivantsN = g.enemies.filter(e => e._zombie && e.alive).length + file.length;
    badge.style.display = "block";
    const prochaine = S.taille > 0 ? S.taille : 50 * (S.vague + 1);
    badge.textContent = "VAGUE " + S.vague + " · " + vivantsN + " infectés restants" + (file.length ? " (+" + file.length + " en approche)" : "") + " · prochaine : " + prochaine;
  };
  const touche = (ev) => {
    if (ev.key === "F7") { ev.preventDefault(); p.style.display = p.style.display === "none" ? "block" : "none"; maj(); }
  };
  window.addEventListener("keydown", touche, true);
  const boucle = setInterval(tick, 1000);
  const boucle2 = setInterval(faireApparaitre, 250);
  const boucle3 = setInterval(grognements, 500);

  return () => { clearInterval(boucle); clearInterval(boucle2); clearInterval(boucle3); window.removeEventListener("pointerdown", amorcer, true); window.removeEventListener("keydown", amorcer, true); badge.remove(); window.removeEventListener("keydown", touche, true); p.remove(); if (audioHurleur) { audioHurleur.pause(); audioHurleur.currentTime = 0; } };
}
