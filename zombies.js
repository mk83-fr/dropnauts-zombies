import { $t, TX, nomsRecrue, choixLangue, choisirLangue } from "./langue.js?v=0.44.1";
// Mod Zombies v0.38.0 : démembrement (bras et jambes arrachés, jets de sang, gibs, taches) ; v0.37.0 : marcheurs animés (Polyart Zombies, Denys Almaral) ; v0.36.0 : modèles low-poly de Jungle Jim (CC BY 4.0) ; v0.35.0 : soldat antichar, file d'attente de recrutement ; v0.34.0 : caserne militaire (soldats de base, ligne façon Motor Pool) ; v0.33.0 : chutes réalistes (ragdoll) ; v0.32.1 : vagues gardées par partie, cris coupés à la mort, une seule brèche dans les murs ; v0.32.0 : infectés plus agressifs (onglet Agressivité, difficulté Furie) ; v0.31.0 : nouveaux modèles réalistes des infectés (et des 0.30 : rampants, bonds, mutations, apprentissage)
// Nouveautés : difficulté croissante, vagues de nuit, Cracheur / Hurleur / Explosif,
// direction des vagues, boss toutes les 5 vagues, compteur de survie.

// Archétypes propres au mod : ils ne sont créés que par le système de vagues.
const TYPES = {
  marcheur:  { nom: $t("Infecté"),   role: "zealot",  hp: 60,  v: 2.3, taille: 1.0,  teinte: 0x7fb069, degats: 8,  portee: 2.2, delai: 1.4 },
  coureur:   { nom: $t("Coureur"),   role: "zealot",  hp: 35,  v: 5.4, taille: 0.95, teinte: 0xb6c94a, degats: 7,  portee: 2.2, delai: 0.9 },
  colosse:   { nom: $t("Colosse"),   role: "zealot",  hp: 260, v: 2.0, taille: 1.3,  teinte: 0x4f7a4a, degats: 20, portee: 2.6, delai: 2.2, batiment: 2.4 },
  cracheur:  { nom: $t("Cracheur"),  role: "zealot",  hp: 40,  v: 2.6, taille: 1.0,  teinte: 0x4fd0a0, degats: 4,  portee: 2.0, delai: 1.6 },
  hurleur:   { nom: $t("Hurleur"),   role: "zealot",  hp: 70,  v: 2.5, taille: 1.05, teinte: 0xa070c8, degats: 8,  portee: 2.2, delai: 1.4 },
  explosif:  { nom: $t("Explosif"),  role: "zealot",  hp: 50,  v: 4.0, taille: 1.1,  teinte: 0xe08a3c },
  combinaison: { nom: $t("Briseur pressurisé"), role: "zealot", hp: 180, v: 1.8, taille: 1.12, teinte: 0x76828a, degats: 13, portee: 2.6, delai: 1.7, batiment: 1.8 },
  derive:    { nom: $t("Dérivant"), role: "zealot", hp: 42, v: 6.2, taille: 0.9, teinte: 0x91a7a5, degats: 6, portee: 2.1, delai: 0.75 },
  saboteur:  { nom: "Saboteur", role: "zealot", hp: 95, v: 3.1, taille: 1.0, teinte: 0xc07d48, degats: 8, portee: 2.4, delai: 1.1, batiment: 2.6 },
  reine:     { nom: $t("Reine"),      role: "zealot", hp: 700,  v: 2.1, taille: 3.0, teinte: 0x8a4fa0, degats: 18, portee: 4.2, delai: 1.8 },
  mastodonte: { nom: $t("Mastodonte"), role: "zealot", hp: 1100, v: 2.2, taille: 3.6, teinte: 0x5a4a3a, degats: 30, portee: 5.0, delai: 2.4, batiment: 3 },
  porteur:   { nom: $t("Porteur"),    role: "zealot", hp: 120,  v: 3.2, taille: 1.05, teinte: 0xd8b040, degats: 6, portee: 2.2, delai: 1.4 },
  boss:      { nom: "Titan",     role: "zealot",  hp: 900, v: 2.4, taille: 3.3,  teinte: 0x2f4f2f, degats: 28, portee: 4.6, delai: 2.2 },
};

const DIFFS = {
  facile:    { nom: $t("Facile"),    base: 6,  croiss: 0.20, pv: 0.8, vit: 0.9 },
  normal:    { nom: "Normal",    base: 10, croiss: 0.30, pv: 1.0, vit: 1.0 },
  cauchemar: { nom: $t("Cauchemar"), base: 16, croiss: 0.45, pv: 1.3, vit: 1.15 },
  furie:     { nom: $t("Furie"),     base: 22, croiss: 0.6,  pv: 1.4, vit: 1.25, taille: 1.4, rythme: 0.65 },
};

const DIRS = { groupes: $t("Plusieurs endroits (groupes)"), tout: $t("Tout autour (éparpillés)"), hasard: $t("Un côté au hasard"), nord: $t("Nord"), sud: $t("Sud"), est: $t("Est"), ouest: $t("Ouest") };
// angle (radians) dans le plan x/z : x = cos, z = sin
const ANGLES = { nord: -Math.PI / 2, sud: Math.PI / 2, est: 0, ouest: Math.PI };

import { RECETTES, BATIMENTS } from "./batiments.js?v=0.44.1";
import { RECETTES2, BATIMENTS2, POSITIONS } from "./nouveautes.js?v=0.44.1";
import { MURS, BATIMENTS_MURS } from "./murs.js?v=0.44.1";
import { creerContournement } from "./contourner.js?v=0.44.1";
import { RECETTES_TOURELLES, BATIMENTS_TOURELLES, creerTourelles } from "./tourelles.js?v=0.44.1";
import { creerSonsTourelles } from "./sons-tourelles.js?v=0.44.1";
import { RECETTES_PORTAILS, BATIMENTS_PORTAILS, creerPortails } from "./portails.js?v=0.44.1";
import { RECETTE_CASERNE, BATIMENT_CASERNE } from "./caserne.js?v=0.44.1";

const BOSS = new Set(["boss", "reine", "mastodonte"]);
const ORDRE_BOSS = ["boss", "reine", "mastodonte"];

export default function setup(api) {
  const g0 = () => window.__game;
  // --- bâtiments « Zombie » : modèles 3D + fiches ajoutées à la table BUILDABLES du jeu (API officielle des mods) ---
  const etatBat = window.__zombiesBatiments = { recettes: 0, ajoutes: 0, erreurs: [] };
  for (const [id, r] of Object.entries({ ...RECETTES, ...RECETTES2, ...RECETTE_CASERNE, ...MURS, ...RECETTES_TOURELLES, ...RECETTES_PORTAILS })) {
    try { api.registerRecipe(id, r); etatBat.recettes++; } catch (err) { etatBat.erreurs.push(String(err?.message || err)); }
  }
  try { etatBat.ajoutes = api.patchTable({ table: "BUILDABLES", add: { ...BATIMENTS, ...BATIMENTS2, ...BATIMENT_CASERNE, ...BATIMENTS_MURS, ...BATIMENTS_TOURELLES, ...BATIMENTS_PORTAILS } }).added; } catch (err) { etatBat.erreurs.push(String(err?.message || err)); }
  try { api.define({ "ui.buildsub.other": "Zombie" }); } catch (_) {}
  if (etatBat.erreurs.length) console.warn("[zombies] bâtiments", etatBat.erreurs);
  // les recrues du mod se sélectionnent et se dirigent comme l'escouade (hook « selectables » des systèmes du jeu)
  try { api.registerSystem({ name: "recrues", selectables: (game) => (game?.units || []).filter(u => u.alive && !u._zSoins && !(game.squad || []).includes(u) && (u._zRecrue || (typeof u.name === "string" && /^(Infirmier NBC|Anti-émeute|Brancardier|Lance-flammes|Tireur d'élite|CBRN Medic|Riot Guard|Stretcher Bearer|Flamethrower|Sniper) /.test(u.name)))) }); } catch (err) { console.warn("[zombies] sélection des recrues", err); }
  const KD = "mickael.zombies:decontamination", KH = "mickael.zombies:hopital", KG = "mickael.zombies:grillage", KP = "mickael.zombies:portail", KR = "mickael.zombies:recrutement", KT = "mickael.zombies:tour", KI = "mickael.zombies:incinerateur", KE = "mickael.zombies:grillage_elec", KGEN = "mickael.zombies:generateur", KS = "mickael.zombies:sirene";
  const estGrillage = (s) => s.kind === KG || s.kind === KE;
  const S = { diff: "normal", dir: "groupes", sons: "oui", anim: "oui", modele: "oui", auto: "non", intervalle: 90, taille: 0, // taille 0 = automatique
              vague: 0, tues: 0, survecues: 0, derniere: 0, msg: "", nuitAvant: false, arretVagues: false,
              leurre: null, pieges: [], zonesAcide: [], evenementAt: 0,
              butin: "oui", tenues: "oui", hopital: "oui", reveil: "oui", largage: "oui", sonSirene: "oui", sonsTourelles: "oui", projecteurs: "nuit", largageAt: 0, releves: 0, brules: 0, volume: "100", rampants: "oui", bond: "oui", mutations: "oui", apprentissage: "oui", memoire: {}, themes: "oui", bruit: "oui", adaptatif: "oui", bruits: [], fps: 0, tuesTotal: 0, barbeles: [], _sale: false, _nSave: 0, record: 0, butinTotal: 0, _reste: 0, _pret: false,
              agReperage: "oui", agMeute: "oui", agFrenesie: "oui", agAcharne: "oui", agEncercle: "oui", agAgrippe: "oui", agVehicules: "oui", agGrimpe: "oui", agNuit: "oui", agHorde: "oui", agBreche: "oui", ragdoll: "oui", sculptes: "oui", modeleJJ: "oui", modelePA: "oui", gore: "oui", goreNiv: "1", _hordeAt: 0 };

  // --- réglages sauvegardés dans le navigateur ---
  const CLE_SAVE = "mickael.zombies.reglages";
  const SAUVE = ["rampants", "bond", "mutations", "apprentissage", "memoire", "diff", "dir", "sons", "anim", "modele", "auto", "intervalle", "taille", "butin", "themes", "bruit", "adaptatif", "volume", "tenues", "hopital", "reveil", "largage", "sonSirene", "sonsTourelles", "projecteurs", "record", "tuesTotal", "agReperage", "agMeute", "agFrenesie", "agAcharne", "agEncercle", "agAgrippe", "agVehicules", "agGrimpe", "agNuit", "agHorde", "agBreche", "ragdoll", "modeleJJ", "modelePA", "gore", "goreNiv", "sculptes"];
  try {
    const r = JSON.parse(localStorage.getItem(CLE_SAVE) || "{}");
    if (DIFFS[r.diff]) S.diff = r.diff;
    if (DIRS[r.dir]) S.dir = r.dir;
    if (r.memoire && typeof r.memoire === "object") for (const [k, v] of Object.entries(r.memoire)) if (Number.isFinite(+v) && +v > 0) S.memoire[k] = Math.round(+v);
    for (const k of ["rampants", "bond", "mutations", "apprentissage", "sons", "anim", "modele", "butin", "themes", "bruit", "adaptatif", "tenues", "hopital", "reveil", "largage", "sonSirene", "sonsTourelles", "agReperage", "agMeute", "agFrenesie", "agAcharne", "agEncercle", "agAgrippe", "agVehicules", "agGrimpe", "agNuit", "agHorde", "agBreche", "ragdoll", "modeleJJ", "modelePA", "gore", "sculptes"]) if (r[k] === "oui" || r[k] === "non") S[k] = r[k];
    if (["0.4", "1", "1.8"].includes(String(r.goreNiv))) S.goreNiv = String(r.goreNiv);
    if (r.projecteurs === "nuit" || r.projecteurs === "toujours") S.projecteurs = r.projecteurs;
    if (["non", "intervalle", "nuit"].includes(r.auto)) S.auto = r.auto;
    if (["40", "70", "100", "140"].includes(String(r.volume))) S.volume = String(r.volume);
    if ([45, 90, 180].includes(+r.intervalle)) S.intervalle = +r.intervalle;
    if ([0, 5, 15, 30, 60].includes(+r.taille)) S.taille = +r.taille;
    if (Number.isFinite(+r.record) && +r.record > 0) S.record = Math.floor(+r.record);
    if (Number.isFinite(+r.tuesTotal) && +r.tuesTotal > 0) S.tuesTotal = Math.floor(+r.tuesTotal);
  } catch (_) {}
  const sauver = () => {
    try { localStorage.setItem(CLE_SAVE, JSON.stringify(Object.fromEntries(SAUVE.map(k => [k, S[k]])))); } catch (_) {}
  };
  const vivants = new Set();
  const infectes = new Set();
  let vagueEnCours = null; // ensemble des infectés de la vague actuelle

  const D = () => DIFFS[S.diff];
  const delaiVagues = () => S.intervalle * (D().rythme || 1);   // Furie : vagues plus rapprochées

  // --- tirage des types selon le numéro de vague ---
  // Vagues thématiques : composition imposée (à partir de la vague 2, jamais pendant un Titan).
  const THEMES = {
    meute:       { nom: $t("Meute de coureurs"), min: 2, facteur: 0.8, poids: { coureur: 6, derive: 3, marcheur: 1 } },
    chimique:    { nom: $t("Nuée chimique"), min: 3, facteur: 0.6, poids: { cracheur: 5, explosif: 3, hurleur: 1, marcheur: 2 } },
    blindee:     { nom: $t("Horde blindée"), min: 5, facteur: 0.4, poids: { colosse: 3, combinaison: 4, saboteur: 2, marcheur: 1 } },
    silencieuse: { nom: $t("Horde silencieuse"), min: 3, facteur: 1, poids: null, dist: [26, 42] },
  };
  const choisirTheme = (n) => {
    if (S.themes !== "oui" || n < 2 || Math.random() > 0.4) return null;
    const ok = Object.values(THEMES).filter(t => n >= t.min);
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
  };
  const tirer = (n, theme) => {
    if (theme?.poids) {
      const tot = Object.values(theme.poids).reduce((a, b) => a + b, 0);
      let r = Math.random() * tot;
      for (const [k, p] of Object.entries(theme.poids)) { r -= p; if (r < 0) return k; }
    }
    const poids = { marcheur: 8, coureur: 3 };
    if (n >= 2) poids.cracheur = 2;
    if (n >= 3) poids.explosif = 1.5;
    if (n >= 4) poids.hurleur = 1;
    if (n >= 5) poids.colosse = 1 + Math.min(3, (n - 5) * 0.3);
    if (n >= 3) poids.combinaison = 1;
    if (n >= 4) poids.derive = 1.5;
    if (n >= 5) poids.saboteur = 1.2;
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

  // Le cerveau « swarm » du jeu renvoie l'infecté vers son propre objectif (mis en cache) une fois par seconde,
  // ce qui annulait les ordres du mod : l'infecté restait près de son ancienne cible détruite.
  // Un mode d'IA inconnu du jeu le désactive ; le jeu continue seulement à suivre les chemins demandés par le mod.
  const prendreLeControle = (e) => {
    if (!e.ai) return;
    if (e.ai.mode !== "zombie") { e.ai.mode = "zombie"; e.ai.fixed = true; }
    e.ai.raid = false; e.ai.obj = null; e._ag = null;
  };
  // Une structure frappée par des infectés ne se répare pas (réparation auto du jeu ou réparation payée) :
  // ses PV ne remontent pas tant qu'elle a été touchée dans les 4 dernières secondes.
  const assiegees = new Set();

  const creer = (g, x, z, cle, lot) => {
    const t = TYPES[cle], d = D();
    // roster « bloomborn » : voix de créature du jeu (gémissements, râles) au lieu de paroles de bandits ;
    // keepName : le jeu ne génère pas de nom de personne
    const e = g.spawnEnemy(x, z, { mode: t.mode || "swarm", roster: "bloomborn", keepName: true }, t.role);
    if (!e) return null;
    e.calm = false; e.neutral = false;
    if (e.ai) e.ai.calm = false;
    e._zombie = cle;
    e.name = $t("Infecté ") + t.nom.toLowerCase(); e.ident = null; e._keepName = true;
    prendreLeControle(e);
    const pv = Math.round(t.hp * d.pv * (1 + Math.min(1.5, 0.06 * Math.max(0, S.vague - 1))));
    e.maxHp = pv; e.hp = pv; e.speed = t.v * d.vit; e._zVitBase = e.speed; e.fearless = true;
    if (typeof e.damage === "function") {
      const damageBase = e.damage;
      e.damage = function (amount, src, ...args) {
        let coeff = this._zombie === "hurleur" && g.time < (this._zHowlUntil || 0) ? 2.5
          : this._zombie === "colosse" ? 0.55 : 1;
        const tenue = src?._zTenue || src?._zRecrue;
        if (tenue === "tireur" && BOSS.has(this._zombie)) coeff *= 2;
        if (src?.weaponKey === "rpg" && src.recruitedVia === "caserne" && !src.sidearm && (BOSS.has(this._zombie) || this._zombie === "colosse")) coeff *= this._zombie === "colosse" ? 5 : 3;   // antichar : roquettes ×3 (le Colosse encaisse d'habitude ×0,55)           // tireur d'élite : dégâts doublés sur les boss
        if (tenue === "lanceflammes" || src?.w?.cls === "flamer") this._zBrule = g.time; // tué par les flammes : le corps est brûlé
        try { coeff *= evoCoeff(g, this, src); if (evoRampant(g, this, amount * coeff, args[1], src)) return; } catch (err) { console.warn("[zombies] évolution", err); }
        if (this._zm?.os) try { noterImpact(this, amount * coeff, src); } catch (_) {}
        try { goreCoup(g, this, amount * coeff, args[1], src); } catch (err) { if (!S._errGore) { S._errGore = 1; console.warn("[zombies] démembrement", err); } }
        const rDeg = damageBase.call(this, amount * coeff, src, ...args);
        // une jambe arrachée sans mourir : il continue en rampant
        if (S.rampants === "oui" && this.alive && !this._zRampant && this._zm?.os && SQ && SQ.sansJambe(this._zm.os)) { this._zRampant = true; this._zVitBase *= 0.3; this.speed = this._zVitBase; this._zBond = null; this._zMeleeAt = g.time + 1.2; }
        if (!this.alive && this._zm?.os && SQ && SQ.estCoupe(this._zm.os, "tete") && this.anim && !this.anim.fall && !this._zRampant) this.anim.fallStyle = Math.random() < 0.45 ? "stagger" : Math.random() < 0.6 ? "knees" : "fold";   // sans tête : il titube encore un instant, ou tombe à genoux
        return rDeg;
      };
    }
    try { if (e.mesh && t.taille !== 1) e.mesh.scale.multiplyScalar(t.taille); } catch (_) {}
    let modeleOk = false;
    try { modeleOk = S.modele === "oui" && !!MODELE && (installerSculpte(g, e, cle) || installerPA(g, e, cle) || installerJJ(g, e, cle) || MODELE.installerModele(e, varier(cle))); } catch (err) { console.warn("[zombies] modèle", err); }
    if (modeleOk && SQ && OUTILS_PA && S.anim === "oui" && !e._zm?.os) try { SQ.assouplir(e, OUTILS_PA, cle); } catch (err) { console.warn("[zombies] squelette", err); }
    if (e._zm?.os) aSquelette.add(e);
    cacherBrasJeu(e);
    if (!modeleOk) teinter(e, t.teinte);
    try { const a = ancre(g); if (a) e._zFlanc = Math.atan2(z - a.pos.z, x - a.pos.x) + (Math.random() - 0.5) * 1.2; } catch (_) {}
    e._lotVague = lot; e._hurlerT = g.time; e._zActionAt = g.time + 2 + Math.random() * 3; e._zombieExplose = false;
    vivants.add(e);
    if (lot) lot.add(e);
    installerPose(e); couperPlaiesJeu();
    try { evoCreer(g, e, lot || null); } catch (err) { console.warn("[zombies] évolution", err); }
    if (BOSS.has(cle)) emettre(g, e, cle);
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
  // modèles low-poly de Jungle Jim (CC BY 4.0) : 13 zombies, chargés en arrière-plan
  let JJ = null, TEXTURE = null;
  const JJ_TYPES = { marcheur: [0, 1, 2, 3, 4, 5, 6, 7, 10, 12], coureur: [0, 1, 2, 3, 4, 5, 10, 12], derive: [0, 1, 2, 3, 4, 10, 12], porteur: [6, 7], colosse: [8, 9, 11] };
  // marcheurs animés « Polyart Zombies » (Denys Almaral) : vrais squelettes et animations
  let PA = null, OUTILS_PA = null;
  const chargerOutilsPA = async () => {
    const url = performance.getEntriesByType("resource").map(r => r.name).find(n => /\/assets\/three-[^/]+\.js/.test(n));
    if (!url) return null;
    const M3 = await import(url); const o = {};
    for (const v of Object.values(M3)) {
      if (typeof v !== "function" || !v.prototype) continue;
      if (v.prototype.normalizeSkinWeights && !o.SkinnedMesh) o.SkinnedMesh = v;
      else if (typeof v.prototype.calculateInverses === "function" && !o.Skeleton) o.Skeleton = v;
      else if (v.prototype.setMatrixAt && v.prototype.setColorAt && !v.prototype.addGeometry && !o.InstancedMesh) o.InstancedMesh = v;
    }
    return o.SkinnedMesh && o.Skeleton ? o : null;
  };
  try { import(new URL("modele.js", import.meta.url).href + "?v=" + Date.now()).then(m => {
    MODELE = m;
    m.chargerJJ?.(import.meta.url).then(d => { JJ = d; }).catch(err => console.warn("[zombies] modèles Jungle Jim", err));
    m.chargerPA?.(import.meta.url).then(async d => { OUTILS_PA ||= await chargerOutilsPA().catch(() => null); PA = d; if (!OUTILS_PA) console.warn("[zombies] modèles animés : classes du moteur introuvables"); }).catch(err => console.warn("[zombies] modèles Polyart", err));
  }).catch(err => console.warn("[zombies] modèle", err)); } catch (err) { console.warn("[zombies] modèle", err); }
  // squelette et démarche réaliste (0.41) : s'il manque, les infectés gardent l'ancienne animation
  let SQ = null;
  try { import(new URL("squelette.js", import.meta.url).href + "?v=" + Date.now()).then(async m => { OUTILS_PA ||= await chargerOutilsPA().catch(() => null); SQ = m; }).catch(err => console.warn("[zombies] squelette", err)); } catch (err) { console.warn("[zombies] squelette", err); }
  // infectés sculptés (0.43) : 80 pièces interchangeables ; s'ils manquent, les anciens modèles prennent le relais
  let INF = null, INFD = null, MATI = null; const MATL = {};
  try { import(new URL("infectes.js", import.meta.url).href + "?v=" + Date.now()).then(async m => { INFD = await m.chargerInfectes(import.meta.url); INF = m; }).catch(err => console.warn("[zombies] infectés sculptés", err)); } catch (err) { console.warn("[zombies] infectés sculptés", err); }
  const installerSculpte = (g, e, cle) => {
    if (S.sculptes !== "oui" || S.anim !== "oui" || !INF || !SQ || !OUTILS_PA) return false;
    const b = e.body, ref = b?.upper?.children.find(o => o.isMesh && o.geometry && o.material); if (!ref || !e.mesh) return false;
    if (!MATI) { const m = MATI = (Array.isArray(ref.material) ? ref.material[0] : ref.material).clone(); m.map = null; m.vertexColors = true; if (m.color) m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(0x000000); m.needsUpdate = true; }
    const M = INF.modelePour(INFD, cle, ref.geometry.constructor, ref.geometry.attributes.position.constructor), hexL = INF.lueurDe(cle), geo = M.niveau(2); let ml = null;
    if (hexL && geo._lueur) { ml = MATL[cle]; if (!ml) { ml = MATL[cle] = MATI.clone(); if (ml.emissive) { ml.emissive.setHex(hexL); ml.emissiveIntensity = 0.9; } ml.polygonOffset = true; ml.polygonOffsetFactor = -1; ml.polygonOffsetUnits = -1; ml.needsUpdate = true; } }
    e.mesh.traverse(o => { if (o.isMesh) o.visible = false; });
    const O = SQ.attacher(e, { R: M.R, geo, lueur: ml ? geo._lueur : null, niveaux: M.niveaux, niveau: (k) => M.niveau(k) }, { base: MATI, lueur: ml }, OUTILS_PA, cle), Nd = b.upper.constructor, z = { corps: O.peau, lueur: null, os: O };
    for (const n of ["brasG", "brasD", "jambeG", "jambeD"]) { z[n] = new Nd(); (n.startsWith("bras") ? b.upper : b.legL).add(z[n]); }
    e._zm = z; return true;
  };
  // niveau de détail d'après la taille à l'écran ; au plus une fabrication par image, et un nombre limité de modèles complets
  const regleDetail = (g) => {
    const cam = g.pr?.camera; if (!cam?.isCamera) return; const h = window.innerHeight || 900, L = []; let v = null;
    for (const e of gisants) if (e.gone || !e.mesh?.parent) gisants.delete(e);
    for (const e of [...aSquelette, ...gisants]) { const O = e._zm?.os; if (!O?.modele?.niveaux || !e.mesh?.visible) continue; v ||= e.mesh.position.clone(); const ech = e.mesh.scale.y || 1; let px;
      if (cam.isOrthographicCamera) px = 1.75 * ech * h * cam.projectionMatrix.elements[5] / 2; else { v.copy(e.mesh.position).applyMatrix4(cam.matrixWorldInverse); px = 1.75 * ech * h * cam.projectionMatrix.elements[5] / (2 * Math.max(0.5, -v.z)); } L.push([px, O]); }
    L.sort((a, b) => b[0] - a[0]); let n0 = 0, n1 = 0, faits = 0;
    for (const [px, O] of L) { let k = px > (O.lod === 0 ? 170 : 200) && n0 < 14 ? 0 : px > (O.lod <= 1 ? 62 : 74) && n1 < 70 ? 1 : 2; if (k === 0) n0++; else if (k === 1) n1++; if (O.lod === k) continue; const pret = !!O.modele.niveaux[k]; if (!pret && faits) { if (k === 0 && O.modele.niveaux[1]) SQ.detail(O, 1); continue; } SQ.detail(O, k); if (!pret) faits++; }
  };
  // démembrement (0.38) : module chargé en arrière-plan ; s'il manque, le mod continue sans
  let GOREMOD = null, GORE = null;
  try { import(new URL("demembrement.js", import.meta.url).href + "?v=" + Date.now()).then(m => { GOREMOD = m; }).catch(err => console.warn("[zombies] démembrement", err)); } catch (err) { console.warn("[zombies] démembrement", err); }
  const goreDe = (g) => {
    if (S.gore !== "oui" || !GOREMOD?.creerDemembrementJeu || !g?.scene) return null;
    if (GORE && GORE.scene === g.scene) return GORE;
    const T = trouverTexture(g); if (!T) return null;
    GORE = GOREMOD.creerDemembrementJeu(g.scene, T, { sol: 0, niveau: +S.goreNiv || 1, hauteur: (x, z) => g.fx?.gAt?.(x, z) }, OUTILS_PA || {});
    return GORE;
  };
  // détache un membre d'un infecté (bras : maillage d'épaule ; jambe : maillage de jambe). Un maillage vide prend sa place pour que les animations du jeu continuent sans erreur.
  const couperZ = (g, e, nom, dir, force) => {
    if (e?._zm?.os) return couperOs(g, e, nom, dir, force);
    const G = goreDe(g); const m = e?._zm?.[nom]; if (!G || !m || !m.parent || m.userData?.ph) return false;
    const bras = nom === "brasG" || nom === "brasD", k = e.mesh?.scale?.y || 1, parent = m.parent;
    const rem = new G.Mesh(G.geoVide, G.matVide); rem.position.copy(m.position); rem.rotation.copy(m.rotation); rem.scale.copy(m.scale); parent.add(rem);
    const d = dir ? new G.V3(dir.x, 0.3, dir.z) : undefined;
    const ok = G.couper(m, { dir: d, force, long: (bras ? 0.7 : 0.9) * k, larg: (bras ? 0.13 : 0.18) * k });
    if (ok) { e._zm[nom] = rem; try { g.sound?.gib?.(e.pos.x, e.pos.z); } catch (_) {} } else parent.remove(rem);
    return ok;
  };
  // même chose pour un infecté à squelette souple : le membre part dans la pose où il était, la plaie reste sur le corps
  const couperOs = (g, e, nom, dir, force, eclate = false) => {
    const G = goreDe(g), O = e._zm.os; if (!G) return false;
    const D = SQ.detacher(O, nom, G.Mesh, G.V3, G.Q, !eclate); if (!D) return false;
    const k = e.mesh?.scale?.y || 1, d = dir ? new G.V3(dir.x, 0.3, dir.z) : undefined; if (e._zm[nom]?.userData) e._zm[nom].userData.ph = true;
    const ok = eclate ? G.eclater(D.noeud, D.pos, D.axeN, D.rayon * k, d)
      : G.couper(D.mesh, { axe: D.axe, dir: d, force: force * (nom === "bas" ? 0.35 : 1), long: Math.max(0.12, D.long) * k, larg: Math.max(0.09, Math.min(0.34, D.large * 1.5)) * k, plaie: D.rayon * k, genre: D.genre, rond: nom === "tete", lourd: nom === "bas",
        ...(nom === "tete" ? { pression: 4.6, debit: 140, dureeJet: 3.2, gibs: 9 } : nom === "bas" ? { pression: 1.6, debit: 120, gibs: 22 } : nom.startsWith("avant") || nom.startsWith("tibia") ? { pression: 2.6, debit: 60, gibs: 6 } : {}) });
    try { g.sound?.gib?.(e.pos.x, e.pos.z); } catch (_) {}
    return ok;
  };
  const dirCoup = (e, src) => { const p = src?.pos; if (!p || !e?.pos) return null; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l }; };
  // coups mortels, explosions et tirs aux jambes : un ou plusieurs membres partent (infectés seulement)
  // ce que chaque coup arrache. zone : "head", "arm", "leg", "torso" ou "blast" (donnée par le jeu)
  const goreCoup = (g, e, deg, opts, src) => {
    if (S.gore !== "oui" || !e._zm || !e.alive || BOSS.has(e._zombie) || e._zombie === "explosif") return;
    if (!e._zm.os) return goreSimple(g, e, deg, opts, src);
    const pv = e.maxHp || 1, mortel = e.hp - deg <= 0, zone = opts?.zone, souffle = zone === "blast" || souffleRecent(g, e), part = deg / pv, gros = part >= 0.35, O = e._zm.os, dir = dirCoup(e, src), dur = e._zombie === "colosse" || e._zombie === "combinaison" ? 0.55 : 1;
    const arme = src?.w?.cls || "", puissant = /shotgun|sniper|marksman|hmg|cannon/.test(arme) || deg >= 40, force = souffle ? 7 : puissant ? 5.5 : 3.8, libres = SQ.morceauxLibres(O), a = (n) => libres.includes(n), hasard = (l) => { const t = l.filter(a); return t.length ? t[Math.floor(Math.random() * t.length)] : null; };
    const P = (x) => Math.random() < x * dur, faire = (n, ecl) => { if (!n) return false; const ok = couperOs(g, e, n, dir, force * (0.8 + Math.random() * 0.4), ecl); const i = libres.indexOf(n); if (i >= 0) libres.splice(i, 1); return ok; };
    if (souffle) {
      if (part < 0.2) return;
      if (mortel && P(0.22) && faire("bas")) { if (P(0.5)) faire(hasard(["brasG", "brasD", "avantG", "avantD"])); return; }
      if (!P(mortel ? 0.85 : 0.5)) return; let n = mortel ? 1 + Math.floor(Math.random() * 3) : 1;
      if (mortel && P(0.25)) { faire("tete", Math.random() < 0.4); n--; }
      while (n-- > 0) { const l = SQ.morceauxLibres(O); libres.length = 0; libres.push(...l); faire(hasard(["brasG", "brasD", "jambeG", "jambeD", "avantG", "avantD", "tibiaG", "tibiaD"])); }
      return;
    }
    if (zone === "head") { if (mortel && P(puissant ? 0.85 : 0.5)) faire("tete", e._zombie !== "combinaison" && Math.random() < (puissant ? 0.6 : 0.35)); return; }
    if (zone === "leg") { if (P(mortel ? 0.5 : part >= 0.3 ? 0.25 : gros ? 0.15 : 0)) faire(Math.random() < 0.6 ? hasard(["tibiaG", "tibiaD"]) : hasard(["jambeG", "jambeD"])); return; }
    if (zone === "arm") { if (P(mortel ? 0.55 : part >= 0.25 ? 0.35 : 0.06)) faire(Math.random() < 0.65 ? hasard(["avantG", "avantD"]) : hasard(["brasG", "brasD"])); return; }
    if (mortel && gros && P(0.35)) faire(hasard(["brasG", "brasD", "avantG", "avantD"])); else if (!mortel && gros && P(0.1)) faire(hasard(["avantG", "avantD"])); else if (mortel && zone !== "torso" && P(0.12)) faire("tete");
  };
  // anciens modèles rigides (option « Démarche de zombie » désactivée) : bras et jambes seulement
  const goreSimple = (g, e, deg, opts, src) => {
    if (e._zRampant) return;
    const pv = e.maxHp || 1, mortel = e.hp - deg <= 0, gros = deg >= 0.35 * pv, souffle = souffleRecent(g, e), jambe = opts?.zone === "leg";
    const chance = souffle && deg >= 0.2 * pv ? 0.7 : mortel && jambe ? 0.5 : mortel && gros ? 0.45 : jambe && deg >= 0.3 * pv ? 0.25 : gros ? 0.1 : 0;
    if (Math.random() >= chance) return;
    const dispo = ["brasG", "brasD", "jambeG", "jambeD"].filter(n => e._zm[n] && !e._zm[n].userData?.ph && e._zm[n].parent);
    if (!dispo.length) return;
    let nb = souffle ? 1 + Math.floor(Math.random() * 3) : 1;
    const prefs = jambe ? dispo.filter(n => n.startsWith("jambe")) : dispo;
    const dir = dirCoup(e, src), force = souffle ? 7 : 4.5;
    for (let i = 0; i < nb && dispo.length; i++) {
      const pool = (i === 0 && prefs.length ? prefs : dispo);
      const n = pool[Math.floor(Math.random() * pool.length)];
      dispo.splice(dispo.indexOf(n), 1);
      couperZ(g, e, n, dir, force);
    }
  };
  const installerPA = (g, e, cle) => {
    if (cle !== "marcheur" || S.modelePA !== "oui" || !PA || !OUTILS_PA || !MODELE?.installerModelePA) return false;
    const T = trouverTexture(g); if (!T) return false;
    if (SQ && S.anim === "oui") {
      const Z = PA.zombies[Math.floor(Math.random() * PA.zombies.length)], mat = MODELE.materiauPA(e, PA, T), b = e.body, ref = b?.upper?.children.find(o => o.isMesh && o.geometry); if (!mat || !ref || !e.mesh) return false;
      const M3 = SQ.preparerPA(Z, ref.geometry.constructor, ref.geometry.attributes.position.constructor), Nd = b.upper.constructor;
      e.mesh.traverse(o => { if (o.isMesh) o.visible = false; });
      const O = SQ.attacher(e, M3, { base: mat }, OUTILS_PA, cle), z = { corps: O.peau, lueur: null, os: O }; for (const n of ["brasG", "brasD", "jambeG", "jambeD"]) { z[n] = new Nd(); (n.startsWith("bras") ? b.upper : b.legL).add(z[n]); }
      e._zm = z; return true;
    }
    return MODELE.installerModelePA(e, PA.zombies[Math.floor(Math.random() * PA.zombies.length)], PA, { ...OUTILS_PA, Texture: T });
  };
  // animation des marcheurs animés : marche (cadence selon la vitesse), attaque, repos
  let paT = 0;
  const animerMarcheursPA = (g) => {
    const dt = Math.max(0, Math.min(0.1, g.time - paT)); paT = g.time;
    if (!PA || dt <= 0) return;
    for (const e of vivants) {
      const P = e._zm?.pa; if (!P || !e.alive) continue;
      const p = e.pos, a = P.der || (P.der = { x: p.x, z: p.z }), v = Math.hypot(p.x - a.x, p.z - a.z) / dt; a.x = p.x; a.z = p.z;
      P.vit = (P.vit ?? v) * 0.8 + v * 0.2;
      if (e.mesh && e.mesh.visible === false) continue;           // hors écran : rien à animer
      const mode = g.time - (e._zFrappeT ?? -99) < 1.1 ? "attaque" : P.vit > 0.2 ? "marche" : "repos";
      MODELE.animerPA(e, PA, dt, mode, P.vit);
    }
  };
  // ---- squelettes souples (0.41) : une passe par image, pour les vivants comme pour ceux qui tombent ----
  const aSquelette = new Set(), gisants = new Set(); let sqT = 0, sqN = 0;
  const animerSquelettes = (g) => {
    if (!SQ || !aSquelette.size) return;
    const dt = g.time - sqT; sqT = g.time; if (!(dt > 0) || dt > 1) return; sqN++;
    let i = 0; const sol = typeof g.fx?.gAt === "function" ? g.fx : null;
    for (const e of aSquelette) {
      const O = e._zm?.os; i++;
      if (!O || !e.mesh || e.gone || !e.mesh.parent) { aSquelette.delete(e); continue; }
      if (O.mort?.fige) { aSquelette.delete(e); if (O.modele?.niveaux) gisants.add(e); if (GORE && O.coupe.some(v => v)) try { GORE.flaque(e.mesh.localToWorld(new GORE.V3(0, 0.95, 0)), 1.5); } catch (_) {} continue; }
      cacherBrasJeu(e);
      if (e.mesh.visible === false) { O.px = null; O.cumul = 0; continue; }
      O.cumul = (O.cumul || 0) + dt; if (e._tier > 0 && e.alive && (sqN + i) % 3) continue;      // loin : une image sur trois
      const d = O.cumul; O.cumul = 0; const ech = e.mesh.scale.y || 1, y0 = sol ? sol.gAt(e.pos.x, e.pos.z) : 0;
      const o = { ech, attaque: -1, proche: 0, sol: sol && !(e._tier > 0) ? (x, z) => { const h = (sol.gAt(x, z) - y0) / ech; return Number.isFinite(h) ? h : 0; } : null };
      if (!e.alive || e.dead || e.downed) { o.mort = true; o.sobre = S.ragdoll !== "oui"; const c = e._zImpD; o.aTerre = !!e._zRampant; o.dy = (e.mesh.position.y - y0 - (e.pos.y || 0)) / ech; o.sansTete = SQ.estCoupe(O, "tete"); o.dos = !o.aTerre && !!c && c.av < -0.2 && Math.random() < 0.8; SQ.animer(O, e, d, o); continue; }
      if (e.forceProne) e.forceProne = 0; if (e.stance === "prone") e.stance = "stand";   // un infecté ne plonge pas à couvert comme un soldat
      if (e._zRampant) o.rampe = true;
      else if (e._zBond) { const Bd = e._zBond, k = Math.max(0, Math.min(1, (g.time - Bd.t0) / Bd.dur)), s = Math.max(0, (k - 0.18) / 0.82); o.saut = k; o.haut = 4 * Bd.h * s * (1 - s) / ech; }
      const f = g.time - (e._zFrappeT ?? -99), av = (e._zMeleeAt || 0) - g.time, dl = TYPES[e._zombie]?.delai || 1.4;
      if (f < 0.6) { if (O.frappe !== e._zFrappeT) { O.frappe = e._zFrappeT; O.main = 1 - (O.main || 0); } o.attaque = 0.24 + f; } else if (f < dl + 0.4 && av > 0 && av < 0.24) { o.attaque = 0.24 - av; }
      if (f < 0.6) o.main = O.main; else if (o.attaque >= 0) o.main = 1 - (O.main || 0);
      // proie proche : bras tendus et regard fixé sur elle (recherche deux fois par seconde)
      if (g.time > (O.cherche || 0)) { O.cherche = g.time + 0.4 + Math.random() * 0.3; const c = e._tier > 0 ? null : cibleProche(g, e, 6.5, false), u = c?.unite?.pos || (c?.structure && { x: c.structure.x, z: c.structure.z }); O.proie = u || null; }
      if (O.proie) { const dx = O.proie.x - e.pos.x, dz = O.proie.z - e.pos.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - (e.yaw || 0); o.regard = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(a), Math.cos(a)))); o.proche = Math.max(0, Math.min(1, (5.5 * ech - l) / 2)); }
      if (e._zHowlUntil > g.time) o.cri = 1;
      if (e._zImp) { o.impact = e._zImp; e._zImp = null; }
      SQ.animer(O, e, d, o);
    }
  };
  // coup reçu : sens et force dans le repère du corps (le buste encaisse, et le corps tombe du bon côté)
  const noterImpact = (e, deg, src) => {
    const d = dirCoup(e, src); if (!d) return; const y = e.yaw || 0, k = Math.min(1, 0.25 + 1.2 * deg / (e.maxHp || 60)) * (BOSS.has(e._zombie) ? 0.25 : 1), sy = Math.sin(y), cy = Math.cos(y);
    e._zImpD = { av: d.x * sy + d.z * cy, co: d.x * cy - d.z * sy }; e._zImp = { av: e._zImpD.av * k, co: e._zImpD.co * k };
  };
  const trouverTexture = (g) => {
    if (TEXTURE) return TEXTURE;
    try { g.scene.traverse(o => { if (!TEXTURE && o.material && !Array.isArray(o.material) && o.material.map?.isTexture) TEXTURE = o.material.map.constructor; }); } catch (_) {}
    return TEXTURE;
  };
  const installerJJ = (g, e, cle) => {
    const liste = JJ_TYPES[cle];
    if (!liste || S.modeleJJ !== "oui" || !JJ || !MODELE?.installerModeleJJ) return false;
    const T = trouverTexture(g); if (!T) return false;
    const Z = JJ.zombies[liste[Math.floor(Math.random() * liste.length)]];
    return MODELE.installerModeleJJ(e, Z, T);
  };
  const MODELES = {
    marcheur: { peau: 0x8f9a86, tissu: 0x4a5a48, pantalon: 0x2e3440, sang: 0x6a1a1a, machoire: true, realiste: true },
    coureur:  { peau: 0x9aa58a, tissu: 0x6a5a3a, pantalon: 0x3a3a2a, sang: 0x7a2020, machoire: true, realiste: true },
    colosse:  { peau: 0x777977, tissu: 0x514e4a, pantalon: 0x292827, sang: 0x5a3838, large: 1.3, massif: true, musculaire: true, debardeur: 0x77716b, vesteDechiree: 0x514e4a, cicatrices: 0x4c3b39, bottes: true, boucheBeante: true, yeuxPales: true, realiste: true },
    cracheur: { peau: 0xb4aca3, tissu: 0xaaa087, pantalon: 0x242326, sang: 0x642f2c, maigre: true, minceFeminin: true, brasLongs: true, jambesLongues: true, brasNus: true, debardeur: 0xb7aa8d, debardeurDechire: true, haillons: true, couLong: true, tresses: 0x171719, boucheBeante: true, dents: 0xe9ddd1, commissures: 0x73383b, baveAcide: 0x65ce72, yeuxPales: true, cicatrices: 0x684d49, tachesSombres: 0x4d4643, griffesSang: 0x6e3430, sacsAcide: 0x7ae49c, piedsNus: true, realiste: true },
    hurleur:  { peau: 0xcbb9b4, tissu: 0x51474a, pantalon: 0x252328, sang: 0x713b40, maigre: true, cotes: true, brasLongs: true, jambesLongues: true, haillons: true, boucheBeante: true, gorge: 0x8e494c, realiste: true },
    explosif: { gros: true, peau: 0x85817c, tissu: 0x3e4035, pantalon: 0x565940, sang: 0x70423a, large: 1.12, torseNu: true, beret: 0x941b24, insigne: 0xd8b84d, treillis: true, genouilleres: 0x292a27, mitaines: true, bottes: true, boucheBeante: true, yeuxPales: true, ventreExplosif: 0xf05a12, pustules: 0xef6815, brasEcartes: true, realiste: true },
    combinaison: { peau: 0x8a9295, tissu: 0x59636a, pantalon: 0x303940, sang: 0x5c3030, large: 1.08, casque: 0x45535b, visiere: 0x55b9c9, combinaison: 0x58656c, bouteilles: true, realiste: true },
    derive: { peau: 0x9ca9a2, tissu: 0x4c5a58, pantalon: 0x282e31, sang: 0x613638, maigre: true, haillons: true, brasLongs: true, jambesLongues: true, derives: true, realiste: true },
    saboteur: { peau: 0x8f8b79, tissu: 0x55503e, pantalon: 0x34362e, sang: 0x693b2c, gilet: 0x55503e, outils: true, sacDos: true, realiste: true },
    // boss géants (modèle dédié, voir piecesBoss dans modele.js)
    reine:    { boss: "reine", large: 1.15, armure: 0x5b6b45, armure2: 0x48543a, chair: 0x6a2d38, os: 0xd9cfb4, peau: 0x7d9468, pustule: 0xf2c21a, lueurEmissive: 0xffc400, yeux: 0xffe040 },
    boss:     { boss: "titan", large: 1.3, armure: 0x34412f, armure2: 0x262e22, chair: 0x5a2228, os: 0xcfc6ac, peau: 0x5f7356, pustule: 0x8ef03a, lueurEmissive: 0x7cff20, yeux: 0xb6ff4a },
    mastodonte: { boss: "mastodonte", large: 1.4, armure: 0x6b5a40, armure2: 0x4d4130, chair: 0x6a2d2d, os: 0xcfc4a6, peau: 0x7a7a5e, pustule: 0xff8a1a, lueurEmissive: 0xff5a00, yeux: 0xffa040 },
  };

  // Variantes de tenue pour le marcheur et le coureur (évite l'effet clones)
  const PALETTES = [{ tissu: 0x5a3a3a, pantalon: 0x2c3038 }, { tissu: 0x3f4f63, pantalon: 0x23262b }, { tissu: 0x6b6248, pantalon: 0x3a3328 }, { tissu: 0x4a5a48, pantalon: 0x2e3440 }, { tissu: 0x7a7a74, pantalon: 0x303236 }];
  const PEAUX = [0x8f9a86, 0x9a9c8a, 0x87907c, 0xa29e8e, 0x8c8a7a];
  const varier = (cle) => {
    const base = MODELES[cle] || MODELES[{ porteur: "marcheur" }[cle]] || MODELES.marcheur;
    if (cle === "porteur") return { ...base, tissu: 0xc9a227, pantalon: 0x4a3a20 }; // sacoche dorée : bien visible
    if (cle !== "marcheur" && cle !== "coureur") return base;
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    return { ...base, ...pal, peau: cle === "marcheur" ? PEAUX[Math.floor(Math.random() * PEAUX.length)] : base.peau };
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
    combinaison: { lean: 0.28, sway: 0.04, limp: 0.45 },
    derive: { lean: 0.9, sway: 0.13, limp: 0.7 },
    saboteur: { lean: 0.52, sway: 0.08, limp: 0.55 },
    reine:    { lean: -0.05, sway: 0.06, limp: 0.85 },
    mastodonte: { lean: 0.45, sway: 0.06, limp: 0.75 },
    porteur:  { lean: 0.60, sway: 0.12, limp: 0.60 },
    boss:     { lean: 0.30, sway: 0.05, limp: 0.80 },
  };
  // Le jeu détache parfois les bras du soldat d'origine (body.armsRoot) : de près, pendant une action ou à la mort.
  // Ils s'affichaient alors en plus des bras du zombie (double modèle) : on les rend invisibles pour de bon.
  const cacherBrasJeu = (e) => {
    if (e?._zm && e.body && (!e.body.armsBaked || e.body.merged)) { e.body.armsBaked = true; e.body.merged = false; e.body.pool = null; }   // le jeu dessine aussi des bras à part, dans un lot commun : on lui dit que ce corps a déjà les siens
    const a = e?._zm && e.body?.armsRoot;
    if (!a || a._zCache) return;
    try { Object.defineProperty(a, "visible", { get: () => false, set: () => {}, configurable: true }); a._zCache = true; }
    catch (_) { a.visible = false; }
  };
  // blessures du jeu : elles sont placées pour un corps de soldat et flottaient en grosses taches ovales sur les infectés
  let plaiesJeu = 0;
  const couperPlaiesJeu = async () => {
    if (plaiesJeu) return; const url = performance.getEntriesByType("resource").map(r => r.name).find(n => /\/assets\/gore-wounds-[^/]+\.js/.test(n)); if (!url) return; plaiesJeu = 1;
    try { const W = (await import(url)).WoundMarks?.prototype; if (!W?.put || W._zPut) return; const put = W._zPut = W.put; W.put = function (u, ...a) { return u?._zm?.os ? -1 : put.call(this, u, ...a); }; offs.push(() => { W.put = put; delete W._zPut; }); } catch (_) {}
  };
  const MOIGNONS = Object.freeze({ head: true, armL: true, armR: true, legL: true, legR: true });
  const installerPose = (e) => {
    try {
      if (e._zm) try { Object.defineProperty(e, "_stumps", { configurable: true, get: () => MOIGNONS, set: () => {} }); } catch (_) {}   // le jeu collait ses propres moignons (boules rouges) sur les corps dont il voit les membres cachés
      if (e._zm?.os) for (const n of ["poseOut", "stepBody"]) { const f = Object.getPrototypeOf(e)[n]; if (typeof f === "function") e[n] = function (...a) { const r = f.apply(this, a); try { SQ.recaler(this._zm.os, this.body); } catch (_) {} return r; }; }
      const proto = Object.getPrototypeOf(e);
      const orig = proto.stepPose;
      if (typeof orig !== "function" || !e.body || !e.body.upper) return;
      const P = POSES[e._zombie] || POSES.marcheur;
      e._zph = Math.random() * 6.28;
      e.stepPose = function (...a) {
        const r = orig.apply(this, a);
        cacherBrasJeu(this);
        try { if ((this._zRampant || this._zBond) && evoPose(this)) return r; } catch (_) {}
        if (this._zm?.os) return r;                       // squelette souple : posé à chaque image par animerSquelettes
        if (S.anim !== "oui" || this._tier > 0) return r; // _tier > 0 : unité éloignée, détail réduit par le jeu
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
      ctx = new AC(); maitre = ctx.createGain(); maitre.gain.value = 0.55 * (+S.volume || 100) / 100; maitre.connect(ctx.destination);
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
    crachat:  { f: 190, dur: 0.8, f1: [800, 500], vib: 15, souffle: 0.7,  vol: 0.45 },
    boss:     { f: 40,  dur: 2.6, f1: [350, 200], vib: 3,  souffle: 0.4,  vol: 1.0 },
    mort:     { f: 130, dur: 0.55, f1: [700, 300], vib: 6, souffle: 0.5,  vol: 0.55 },
  };

  // Échantillons (dossier sons/, CC0) par banque. Les types absents de la table (Hurleur, Explosif)
  // gardent la voix synthétisée, comme tout type dont les fichiers n'ont pas pu être chargés.
  const BANQUES = { grognement: 6, gemissement: 4, cracheur: 2, crachat: 3, mort: 3, colosse: 4, titan: 4 };
  const ECH_TYPES = {
    marcheur: { b: "gemissement", r: [0.9, 1.1], vol: 0.85 }, saboteur: { b: "gemissement", r: [0.95, 1.15], vol: 0.85 },
    combinaison: { b: "gemissement", r: [0.75, 0.9], vol: 0.9 },
    coureur: { b: "grognement", r: [1.15, 1.45], vol: 0.8 }, derive: { b: "grognement", r: [1.25, 1.5], vol: 0.8 },
    colosse: { b: "colosse", r: [0.95, 1.05], vol: 1.0 },
    boss: { b: "titan", r: [0.95, 1.02], vol: 1.0 },
    cracheur: { b: "cracheur", r: [0.92, 1.08], vol: 0.8 },
    crachat: { b: "crachat", r: [0.95, 1.05], vol: 0.9 },
    mort: { b: "mort", r: [0.92, 1.08], vol: 0.8 },
    reine: { b: "titan", r: [1.15, 1.3], vol: 0.95 }, mastodonte: { b: "colosse", r: [0.7, 0.8], vol: 1.0 },
    porteur: { b: "gemissement", r: [0.9, 1.1], vol: 0.85 },
  };
  const ECH = {}, echDernier = {};
  let echEtat = 0;
  const chargerEchantillons = (c) => {
    if (echEtat) return; echEtat = 1;
    const base = new URL("sons/", import.meta.url).href;
    for (const [banque, n] of Object.entries(BANQUES)) {
      Promise.all(Array.from({ length: n }, (_, i) =>
        fetch(base + banque + "-" + (i + 1) + ".mp3").then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).catch(() => null)
      )).then(l => { const ok = l.filter(Boolean); if (ok.length) ECH[banque] = ok; }).catch(() => {});
    }
  };
  const jouerEchantillon = (c, cle, gain, pan, dest = maitre) => {
    const t = ECH_TYPES[cle]; const banque = t && ECH[t.b]; if (!banque) return false;
    let i = Math.floor(Math.random() * banque.length);
    if (banque.length > 1 && i === echDernier[t.b]) i = (i + 1) % banque.length;
    echDernier[t.b] = i;
    const src = c.createBufferSource(); src.buffer = banque[i];
    const rate = t.r[0] + Math.random() * (t.r[1] - t.r[0]); src.playbackRate.value = rate;
    const gn = c.createGain(); gn.gain.value = Math.min(1, gain) * t.vol;
    src.connect(gn);
    let fin = gn;
    if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan || 0)); gn.connect(sp); fin = sp; }
    fin.connect(dest);
    actifs++; setTimeout(() => { actifs = Math.max(0, actifs - 1); }, (banque[i].duration / rate) * 1000 + 100);
    src.start();
    return true;
  };

  // Chaque cri passe par son propre « robinet » relié au volume général : on peut ainsi couper net
  // les cris d'un infecté qui vient de mourir (sinon un long rugissement continuait après sa mort).
  const voix = (cle, gain, pan, e = null) => {
    if (S.sons !== "oui" || gain < 0.03 || actifs >= 8) return;
    const c = audio(); if (!c || c.state !== "running") return;
    chargerEchantillons(c);
    const dest = c.createGain(); dest.gain.value = 1; dest.connect(maitre);
    if (e) { (e._zSons ||= []).push({ n: dest, fin: c.currentTime + 12 }); parleurs.add(e); }
    if (jouerEchantillon(c, cle, gain, pan, dest)) return;
    const v = VOIX[cle] || VOIX.marcheur, t = c.currentTime, dur = v.dur * (0.85 + Math.random() * 0.3);
    const f0 = v.f * (0.9 + Math.random() * 0.25);
    actifs++; setTimeout(() => { actifs = Math.max(0, actifs - 1); }, dur * 1000 + 100);
    const sortie = c.createGain(); sortie.gain.value = 0;
    let fin = sortie;
    if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan || 0)); sortie.connect(sp); fin = sp; }
    fin.connect(dest);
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

  const bipLeurre = (g, x, z) => {
    try {
      const c = audio(); if (!c || c.state !== "running") return;
      const t = c.currentTime, o = c.createOscillator(), gain = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(980, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.28);
      gain.gain.setValueAtTime(0.001, t); gain.gain.linearRampToValueAtTime(0.16, t + 0.025); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      let out = gain;
      if (c.createStereoPanner) {
        const pan = c.createStereoPanner();
        try { const w = window.innerWidth, sp = g.pr.worldToScreen({ x, y: 0.4, z }); pan.pan.value = Math.max(-1, Math.min(1, (sp.x - w / 2) / (w / 2))); } catch (_) {}
        gain.connect(pan); out = pan;
      }
      out.connect(maitre); o.connect(gain); o.start(t); o.stop(t + 0.34);
    } catch (_) {}
  };

  // volume et placement d'après la distance au Dropnaut le plus proche et la position à l'écran
  const emettre = (g, e, cle) => {
    if (S.sons !== "oui") return;
    let d = 1e9;
    for (const u of g.units) { if (u.alive && u.side === "friendly" && !u.extracted && !u.mounted && !u.civilian && !u.colonist) { const dd = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z); if (dd < d) d = dd; } }
    if (d > 90) return;
    let pan = 0;
    try { const w = window.innerWidth; const sp = g.pr.worldToScreen({ x: e.pos.x, y: 1, z: e.pos.z }); pan = (sp.x - w / 2) / (w / 2); } catch (_) {}
    voix(cle, 1 - d / 90, pan, cle === "mort" ? null : e);
  };
  const parleurs = new Set();
  const couperCris = () => {
    if (!ctx || !parleurs.size) return;
    const t = ctx.currentTime;
    for (const e of parleurs) {
      const L = e._zSons || [];
      if (!e.alive || e.dead || e.hp <= 0) {
        for (const s of L) try { s.n.gain.cancelScheduledValues(t); s.n.gain.setValueAtTime(s.n.gain.value, t); s.n.gain.linearRampToValueAtTime(0, t + 0.12); } catch (_) {}
        e._zSons = null; parleurs.delete(e);
      } else {
        e._zSons = L.filter(s => s.fin > t);
        if (!e._zSons.length) parleurs.delete(e);
      }
    }
  };

  const ciblesAmies = (g) => (g.units || []).filter(u => u.alive && u.side === "friendly" && !u.extracted && !u.mounted && !u.boarded && !u.interior && !u._zSoins);
  const estMur = (s) => estGrillage(s) || s.kind === "barrier" || /wall|barrier|hesco|:mur_/i.test(String(s.kind || "")) || !!(s.def?.wall || s.def?.barrier);
  // Dans le jeu, def.size est un tableau [largeur, profondeur] : on prend le plus grand côté.
  const rayonStructure = (s) => {
    const t = s.def?.size;
    const c = Array.isArray(t) ? Math.max(Number(t[0]) || 1, Number(t[1]) || 1) : (Number(t) || 1);
    return Math.max(0, c * 0.5);
  };
  const DECOR = new Set(["lampPost", "graveyard"]);
  // ============ UNE SEULE BRÈCHE (0.32.1) ============
  // Les infectés s'acharnent sur un seul pan de mur (ou de clôture) jusqu'à l'ouvrir, puis passent par là :
  // tant que cette brèche reste ouverte, aucun autre mur n'est attaqué. Si le joueur la referme, ils en font une nouvelle.
  const murDebout = (s) => s && s.alive !== false && s.built !== false && !s.wrecked && !s.removed && !(s.hp <= 0);
  const brecheOuverte = (g) => {
    const B = S._breche; if (!B) return false;
    if (S._brecheT === g.time) return S._brecheEtat;      // calcul une fois par instant de jeu
    S._brecheT = g.time; S._brecheEtat = true;
    // un mur reconstruit au même endroit referme la brèche
    for (const s of g.fob?.structures || []) {
      if (!estMur(s) || !murDebout(s)) continue;
      const p = positionStructure(s);
      if (p && Math.hypot(p.x - B.x, p.z - B.z) < 1.2) { S._breche = null; S._brecheEtat = false; return false; }
    }
    return true;
  };
  const murAutorise = (g, s) => {
    if (!s || !estMur(s) || S.agBreche !== "oui") return true;
    if (brecheOuverte(g)) return false;                     // brèche déjà faite : on ne casse plus rien
    const M = S._murCible;
    if (M && murDebout(M) && M !== s) return false;          // un seul pan visé à la fois
    return true;
  };
  const murTouche = (g, st) => {
    if (!st || !estMur(st) || S.agBreche !== "oui") return;
    if (murDebout(st)) { if (!murDebout(S._murCible)) S._murCible = st; return; }
    const p = positionStructure(st);
    if (p) { S._breche = { x: p.x, z: p.z }; S._brecheT = null; S._murCible = null; if (g.time - (S._brecheMsg || -99) > 30) { S._brecheMsg = g.time; try { g.alert?.($t("Les infectés ont ouvert une brèche dans le mur !"), "warn", 4); } catch (_) {} } }
  };
  const structuresAmies = (g, e = null) => (g.fob?.structures || []).filter(s => murAutorise(g, s) && s.alive && s.built && !s.wrecked && !s.removed && !(s.hp <= 0) && !s.def?.laid && !DECOR.has(s.kind) && (!s.def?.drag || estGrillage(s) || (e?._zombie === "colosse" && estMur(s))));
  const positionStructure = (s) => s.pos || (Number.isFinite(s.x) && Number.isFinite(s.z) ? { x: s.x, z: s.z } : null);
  // Cibles à ignorer un temps (détruites, inaccessibles ou impossibles à endommager)
  const ignorer = (g, e, c, secondes = 25) => { if (c) (e._zIgn ||= new Map()).set(c, g.time + secondes); };
  const cibleInvalide = (c) => !c || c.wrecked || !c.alive || c.removed || c.extracted || c.mounted || c.hp <= 0;
  const cibles = (g, e, batiments = false) => {
    const res = [];
    const ign = e._zIgn && e._zIgn.size ? e._zIgn : null;
    if (ign) for (const [k, t] of ign) if (t <= g.time) ign.delete(k);
    for (const u of ciblesAmies(g)) {
      if (ign && ign.has(u)) continue;
      let d = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z);
      if (u.isVehicle && S.agVehicules === "oui") d = Math.max(0, d - Math.max(1, (u.len || 4) * 0.42));   // véhicule : distance au bord de la caisse
      res.push({ unite: u, pos: u.pos, distance: d });
    }
    if (batiments || e._zombie === "saboteur" || e._zombie === "combinaison" || e._zombie === "colosse") for (const s of structuresAmies(g, e)) {
      if (ign && ign.has(s)) continue;
      const pos = positionStructure(s); if (!pos) continue;
      const rayon = rayonStructure(s);
      res.push({ structure: s, pos, distance: Math.max(0, Math.hypot(pos.x - e.pos.x, pos.z - e.pos.z) - rayon) });
    }
    return res;
  };
  // le soldat est-il atteignable à pied (chemin pas beaucoup plus long que la ligne droite) ? mémorisé 2 s par infecté
  const accessible = (g, e, u) => {
    const m = e._zAcces;
    if (m && m.u === u && g.time - m.t < 2) return m.ok;
    let ok = false;
    try {
      const d = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z);
      const ch = g.nav?.findPath?.(e.pos.x, e.pos.z, u.pos.x, u.pos.z);
      if (Array.isArray(ch) && ch.length) {
        let L = 0, px = e.pos.x, pz = e.pos.z;
        for (const q of ch) { const x = q.x ?? q[0], z = q.z ?? q[1]; if (!Number.isFinite(x)) continue; L += Math.hypot(x - px, z - pz); px = x; pz = z; }
        ok = L < d * 1.8 + 4;
      } else ok = d < 2.5;
    } catch (_) { ok = false; }
    e._zAcces = { u, t: g.time, ok };
    return ok;
  };
  const cibleProche = (g, e, portee = Infinity, batiments = false) => {
    const choix = cibles(g, e, batiments).filter(x => x.distance <= portee);
    if (!choix.length) return null;
    choix.sort((a, b) => {
      const pref = e._zombie === "saboteur" ? (x => x.structure ? -5 : 0)
        : e._zombie === "combinaison" ? (x => x.structure ? -2 : 0)
          : e._zombie === "colosse" ? (x => x.structure && estMur(x.structure) ? -12 : x.structure ? -3 : 0) : (() => 0);
      // un soldat à moins de 10 m qu'il peut atteindre (pas derrière une clôture) passe avant les bâtiments
      const proie = (x) => x.unite && x.distance < 10 && accessible(g, e, x.unite) ? (e._zombie === "saboteur" ? -4 : -12) : 0;
      const chasse = (x) => e._zChasse && x.structure && estTourelle(x.structure) ? -15 : 0;
      return a.distance + pref(a) + proie(a) + chasse(a) - b.distance - pref(b) - proie(b) - chasse(b);
    });
    return choix[0];
  };
  // Groupes de défenses : grille de cases de 10 m recalculée au plus toutes les 3 s pour tous les explosifs
  // (l'ancien calcul comparait chaque point à tous les autres, des centaines de milliers d'opérations par explosif).
  let groupes = null, groupesT = -99;
  const calculerGroupes = (g) => {
    const cases = new Map(), C = 10;
    const ajouter = (pos, poids) => {
      if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return;
      const k = Math.floor(pos.x / C) + "," + Math.floor(pos.z / C);
      let c = cases.get(k); if (!c) cases.set(k, c = { cx: Math.floor(pos.x / C), cz: Math.floor(pos.z / C), p: 0, sx: 0, sz: 0, n: 0 });
      c.p += poids; c.sx += pos.x * poids; c.sz += pos.z * poids; c.n++;
    };
    for (const u of ciblesAmies(g)) ajouter(u.pos, 1);
    for (const st of structuresAmies(g)) ajouter(positionStructure(st), 1.8);
    const res = [];
    for (const c of cases.values()) {
      let p = 0, sx = 0, sz = 0, n = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const v = cases.get((c.cx + dx) + "," + (c.cz + dz)); if (v) { p += v.p; sx += v.sx; sz += v.sz; n += v.n; }
      }
      res.push({ score: p, pos: { x: sx / p, z: sz / p }, count: n });
    }
    res.sort((x, y) => y.score - x.score);
    return res.slice(0, 40);
  };
  const defenseRegroupee = (g, e) => {
    if (!groupes || g.time - groupesT > 3 || g.time < groupesT) { groupes = calculerGroupes(g); groupesT = g.time; }
    let meilleur = null, best = -Infinity;
    for (const c of groupes) {
      const d = Math.hypot(e.pos.x - c.pos.x, e.pos.z - c.pos.z), sc = c.score - d * 0.015;
      if (sc > best) { best = sc; meilleur = { score: sc, pos: c.pos, distance: d, count: c.count }; }
    }
    return meilleur;
  };
  // --- bruits : tirs et explosions attirent les infectés proches (rayons du jeu : tir 45 m, explosion 90 m) ---
  const noter = (x, z, r) => {
    const g = g0(); if (!g || S.bruit !== "oui") return;
    const d = S.bruits[S.bruits.length - 1];
    if (d && Math.hypot(d.x - x, d.z - z) < 3 && g.time - d.t < 1) { d.until = g.time + 8; return; }
    S.bruits.push({ x, z, r, t: g.time, until: g.time + 8 });
    if (S.bruits.length > 12) S.bruits.shift();
  };
  const bruitProche = (g, e) => {
    if (g.time < (e._zBruitIgn || 0)) return null;
    let meilleur = null, dm = Infinity;
    for (const b of S.bruits) {
      if (b.until <= g.time) continue;
      const d = Math.hypot(b.x - e.pos.x, b.z - e.pos.z);
      if (d < 15) { e._zBruitIgn = g.time + 25; continue; } // arrivé sur place : le bruit ne retient plus l'infecté
      try { if (g.nav && g.nav.at(b.x, b.z) !== 0) continue; } catch (_) {} // source de bruit sur une cellule bloquée (bâtiment) : inaccessible
      if (d <= b.r && d < dm) { dm = d; meilleur = b; }
    }
    return meilleur && { x: meilleur.x, z: meilleur.z };
  };
  const poursuivre = (g, e, cible) => {
    if (!cible || g.time < (e._zNextTag || 0) || typeof e.askTag !== "function") return;
    e._zNextTag = g.time + 1.8;
    try { e.askTag(g, cible.pos.x, cible.pos.z, "hb"); } catch (_) {}
  };

  // ============ AGRESSIVITÉ (0.32) ============
  // Chaque comportement se coupe dans l'onglet « Agressivité » du menu F7.
  const ag = (k) => S[k] === "oui";
  const soldatsProches = (g, e, r) => {
    const res = [];
    for (const u of ciblesAmies(g)) {
      if (u.isVehicle || u.civilian) continue;
      const d = Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z);
      if (d <= r) res.push({ u, d });
    }
    return res.sort((a, b) => a.d - b.d);
  };
  const posLibre = (g, x, z, r = 3) => {
    try {
      const f = g.nav.nearestFree(x, z, r);
      const q = f && (Array.isArray(f) ? { x: g.nav.minX + f[0] + 0.5, z: g.nav.minZ + f[1] + 0.5 } : f);
      return q && Number.isFinite(q.x) && Number.isFinite(q.z) ? q : null;
    } catch (_) { return null; }
  };
  // proie suivie (meute / acharnement) : un soldat précis, poursuivi même s'il s'éloigne des bâtiments
  const proieDe = (g, e) => {
    const P = e._zProie;
    if (!P) return null;
    const u = P.u;
    if (g.time > P.until || cibleInvalide(u) || u.isVehicle || Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z) > 45) { e._zProie = null; return null; }
    return u;
  };
  const traquer = (g, e, u, secondes) => {
    if (!u || u.isVehicle || BOSS.has(e._zombie) || e._zombie === "explosif" || e._zombie === "saboteur") return;
    const until = g.time + secondes;
    if (!e._zProie || e._zProie.u !== u || e._zProie.until < until) e._zProie = { u, until };
  };
  // point d'approche décalé : chaque groupe arrive par son côté au lieu d'une seule colonne
  const approche = (e, pos, d) => {
    if (!ag("agEncercle") || !Number.isFinite(e._zFlanc) || d < 16) return pos;
    const r = Math.min(14, d * 0.4);
    return { x: pos.x + Math.cos(e._zFlanc) * r, z: pos.z + Math.sin(e._zFlanc) * r };
  };
  // vitesse : frénésie après avoir blessé (+30 %), nuit (+15 %)
  const vitesseAgressive = (g, e) => {
    if (typeof e._zVitBase !== "number" || e._zBond) return;
    let m = 1;
    if (ag("agFrenesie") && g.time < (e._zFrenesie || 0)) m *= 1.3;
    if (ag("agNuit") && nuit()) m *= 1.15;
    const avant = e._zAgM || 1;
    if (Math.abs(m - avant) < 1e-3) return;
    e._zVitBase *= m / avant; e._zAgM = m;
    if (!e._zBarb && !e._zCharge && !e._zCtrl && !e._zLumiere && g.time >= (e._zEtourdi || 0)) e.speed = e._zVitBase;
  };
  const agressivite = (g, e) => {
    vitesseAgressive(g, e);
    if (BOSS.has(e._zombie) || e._zombie === "explosif" || e._zRampant) return;
    const proches = ag("agMeute") ? soldatsProches(g, e, 25) : [];
    const p0 = proches[0];
    // charge en meute : le premier qui repère un soldat hurle, la meute à 25 m fonce sur lui
    if (ag("agMeute") && p0 && p0.d < 18 && !e._zRepere) {
      e._zRepere = true;
      emettre(g, e, e._zombie === "coureur" || e._zombie === "derive" ? "coureur" : "marcheur");
      let n = 0;
      for (const z of vivants) {
        if (!z.alive || z === e || BOSS.has(z._zombie) || z._zombie === "explosif") continue;
        if (Math.hypot(z.pos.x - e.pos.x, z.pos.z - e.pos.z) < 25) { traquer(g, z, p0.u, 15); z._zNextTag = 0; n++; }
      }
      traquer(g, e, p0.u, 15);
      if (n >= 4 && g.time - (S._meuteMsg || -99) > 20) { S._meuteMsg = g.time; S.msg = $t("Une meute d'infectés charge ") + nomUnite(p0.u) + $t(" !"); try { g.alert?.(S.msg, "warn", 3); } catch (_) {} }
    }
  };
  // au contact d'un soldat : frénésie, acharnement, agrippement
  const apresMorsure = (g, e, u) => {
    if (u.isVehicle) return;
    if (ag("agFrenesie")) e._zFrenesie = g.time + 6;
    if (ag("agAcharne")) traquer(g, e, u, 25);
    if (ag("agAgrippe") && (e._zombie === "marcheur" || e._zombie === "porteur" || e._zombie === "combinaison") && Math.random() < 0.25 && u._zTenue !== "emeute") {
      appliquerRalentissement(u, g, "agrippe", 3, 0.35);
      if (g.time - (S._agrippeMsg || -99) > 15) { S._agrippeMsg = g.time; try { g.alert?.(nomUnite(u) + $t(" est agrippé par un infecté !"), "warn", 2.5); } catch (_) {} }
    }
  };
  // grimpeurs : franchissent un mur bas ou des sacs de sable au lieu de les casser
  const BAS = /sandbag|bag|barricade|hesco|barrier|wall|cover|sac/i;
  const franchir = (g, e, st) => {
    if (!ag("agGrimpe") || e._zRampant || estGrillage(st) || st.kind === KP || /:portail_/.test(st.kind) || BOSS.has(e._zombie) || e._zombie === "colosse" || e._zombie === "mastodonte") return false;
    if (!BAS.test(String(st.kind || "")) && !st.def?.cover) return false;
    const chance = e._zombie === "coureur" || e._zombie === "derive" ? 0.4 : e._zombie === "marcheur" ? 0.15 : 0.08;
    if (Math.random() >= chance) return false;
    const pos = positionStructure(st); if (!pos) return false;
    const dx = pos.x - e.pos.x, dz = pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, R = rayonStructure(st) + 1.6;
    const q = posLibre(g, pos.x + dx / d * R, pos.z + dz / d * R, 2);
    if (!q || Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 1.5) return false;
    try { g.fx?.dust?.(e.pos.x, e.pos.z, 1, 5); } catch (_) {}
    e.pos.x = q.x; e.pos.z = q.z; e.path = null; e._pq = null; e._stk = null; e._zNextTag = 0;
    return true;
  };

  // Les armes de l'unité de base sont masquées avec le modèle zombie :
  // applique donc les coups de contact directement depuis le mod.
  const attaquerAuContact = (g, e) => {
    const t = TYPES[e._zombie];
    if (!t || !t.degats || g.time < (e._zMeleeAt || 0) || g.time < (e._zEtourdi || 0) || e._zBond) return;
    const cible = cibleProche(g, e, e._zRampant ? 1.7 : (t.portee || 2.2), true);
    if (!cible) return;
    let touche = false;
    try {
      if (cible.unite && typeof cible.unite.damage === "function") {
        cible.unite.damage(t.degats * evoDegatsContact(e) * (cible.unite._zTenue === "emeute" ? 0.6 : 1), e, g, { zone: e._zRampant ? "leg" : "torso" }); // armure anti-émeute : -40 %
        if (DEGRE_SOURCE[e._zombie] && e._zombie !== "cracheur" && !cible.unite.isVehicle) infecter(cible.unite, g, evoDegre(e, DEGRE_SOURCE[e._zombie]));
        apresMorsure(g, e, cible.unite);
        touche = true;
      } else if (cible.structure && g.fob?.damageStructure) {
        // attaquant null : dégâts de mêlée exacts, sans le calcul d'armure lié à l'arme masquée du soldat de base
        const st = cible.structure, hp0 = st.hp;
        if (franchir(g, e, st)) { e._zMeleeAt = g.time + 0.5; return; }
        if (!murAutorise(g, st)) { ignorer(g, e, st, 30); e._zCible = null; e._zNextTag = 0; return; }
        g.fob.damageStructure(st, t.degats * (t.batiment || 1), null);
        murTouche(g, st);
        st._zHit = g.time; st._zHpMin = Math.min(st._zHpMin ?? st.hp, st.hp); assiegees.add(st);
        if (/:(mur|portail)_pointes$/.test(st.kind) && e.alive) try { e._zPar = "barbeles"; e.damage(9, null, g, { zone: "torso" }); } catch (_) {} // mur à pointes
        if (estGrillage(st) && e.alive) try { e._zPar = "barbeles"; e.damage(3, null, g, { zone: "torso" }); } catch (_) {} // barbelés
        if ((st.kind === KE || /:(mur|portail)_elec$/.test(st.kind)) && e.alive) electrocuter(g, e, st);
        touche = true;
        if (!st.wrecked && st.hp >= hp0) {
          // la structure ne perd rien (indestructible ?) : on l'ignore après 3 coups inutiles
          e._zSansEffet = (e._zSansEffet || 0) + 1;
          if (e._zSansEffet >= 3) { ignorer(g, e, st, 60); e._zSansEffet = 0; e._zCible = null; e._zNextTag = 0; }
        } else e._zSansEffet = 0;
      }
    } catch (err) { console.warn("[zombies] coup de contact", err); }
    if (touche) {
      e._zTouche = g.time;
      e._zMeleeAt = g.time + (t.delai || 1.4) * (ag("agFrenesie") && g.time < (e._zFrenesie || 0) ? 0.7 : 1);
      e._zFrappeT = g.time;   // pour l'animation d'attaque des modèles animés
      emettre(g, e, e._zombie);
    }
  };

  const appliquerRalentissement = (u, g, cle, secondes, facteur) => {
    if (typeof u.speed !== "number" || u.speed <= 0) return;
    if (typeof u._zBaseSpeed !== "number") u._zBaseSpeed = u.speed;
    u._zEffects ||= {};
    u._zEffects[cle] = { until: Math.max(u._zEffects[cle]?.until || 0, g.time + secondes), facteur };
    u.speed = u._zBaseSpeed * Math.min(1, ...Object.values(u._zEffects).map(x => x.facteur));
  };
  const ralentirAcide = (u, g, secondes = 3.5) => appliquerRalentissement(u, g, "acide", secondes, 0.6);
  // Infection évolutive : chaque morsure (au plus une par 4 s) aggrave le stade (1 à 3).
  // Fièvre : dégâts périodiques (jamais sous 20 % de vie) et ralentissement croissant.
  // Un allié qui meurt infecté se relève en infecté ; le spray anti-infection le sauve.
  // --- degrés d'infection selon la blessure ---
  const DEGRES = {
    1: { nom: $t("légère"), cause: $t("griffé"), fievre: 1, plancher: 0.2, ralenti: 0.9, duree: 30, soins: 8, couleur: [0.85, 1, 0.3] },
    2: { nom: $t("modérée"), cause: $t("mordu"), fievre: 3, plancher: 0.2, ralenti: 0.8, duree: 60, soins: 15, couleur: [0.4, 1, 0.3] },
    3: { nom: $t("chimique"), cause: $t("aspergé d'acide"), fievre: 4, plancher: 0.15, ralenti: 0.75, duree: 45, soins: 20, couleur: [0.3, 0.9, 1] },
    4: { nom: $t("grave"), cause: $t("lacéré"), fievre: 6, plancher: 0, ralenti: 0.6, duree: Infinity, soins: 30, couleur: [1, 0.25, 0.2] },
  };
  const DEGRE_SOURCE = { coureur: 1, derive: 1, hurleur: 1, marcheur: 2, saboteur: 2, combinaison: 2, porteur: 2, cracheur: 3, acide: 3, colosse: 4, boss: 4, reine: 4, mastodonte: 4 };
  const nomUnite = (u) => u.name || (u.civilian ? $t("Un civil") : $t("Un allié"));
  const infecter = (u, g, degre = 2) => {
    if (typeof u.speed !== "number" || u.speed <= 0 || u._zSoins) return;
    if (g.time < (u._zImmun || 0)) return; // décontaminé récemment
    if (u._zTenue === "infirmier" || u._zTenue === "brancardier") return; // combinaison étanche
    const D = DEGRES[degre] || DEGRES[2];
    let inf = u._zInf;
    const nouveau = !inf || g.time >= inf.fin;
    if (nouveau) { inf = u._zInf = { degre, debut: g.time, prochain: g.time + 2, fin: g.time + D.duree }; if (S.bilan) S.bilan.infectes++; }
    else if (degre > inf.degre) { inf.degre = degre; inf.debut = g.time; inf.fin = Math.max(inf.fin, g.time + D.duree); }
    else { inf.fin = Math.max(inf.fin, g.time + Math.min(D.duree, 30)); return; }
    appliquerRalentissement(u, g, "infection", Math.min(D.duree, 600), D.ralenti);
    infectes.add(u);
    S.msg = nomUnite(u) + $t(" a été ") + D.cause + $t(" : infection ") + D.nom + (degre === 4 ? $t(" — direction l'hôpital, vite !") : ".");
    if (degre === 4 || g.time - (S._alerteInf || -99) > 3) { S._alerteInf = g.time; try { g.alert?.(S.msg, "warn", 4); } catch (_) {} }
  };
  const guerirInfection = (u) => { delete u._zInf; infectes.delete(u); };
  const gererInfection = (g) => {
    for (const u of [...infectes]) {
      const inf = u._zInf;
      if (!inf) { infectes.delete(u); continue; }
      if (!u.alive) {
        infectes.delete(u); delete u._zInf;
        if (g.time > inf.fin + 1 || vivants.size >= MAX_VIVANTS + 10) continue;
        try {
          const z = creer(g, u.pos.x, u.pos.z, "marcheur", null);
          if (z) {
            try { g.invalidateTargets?.(); } catch (_) {}
            try { g.alert?.($t("Un allié infecté se relève en zombie !"), "warn", 4); } catch (_) {}
            S.msg = $t("Un allié mort de l’infection s’est relevé en infecté.");
          }
        } catch (err) { console.warn("[zombies] transformation", err); }
        continue;
      }
      if (u._zSoins) { inf.prochain = g.time + 2; continue; } // soigné à l'hôpital : pas de fièvre
      const limite = u.civilian ? (inf.degre >= 2 ? 40 : Infinity) : (inf.degre >= 4 ? 120 : Infinity);
      if (limite < Infinity) {
        if (inf.alerteT === undefined && g.time - inf.debut >= limite - 20) {
          inf.alerteT = g.time;
          try { g.alert?.(nomUnite(u) + $t(" va se transformer dans 20 s ! Hôpital, décontamination ou spray."), "warn", 5); } catch (_) {}
        } else if (g.time - inf.debut >= limite) {
          const x = u.pos.x, z = u.pos.z;
          infectes.delete(u); delete u._zInf;
          try { u.damage(99999, null, g, { zone: "torso" }); } catch (_) {}
          if (vivants.size < MAX_VIVANTS + 10 && creer(g, x, z, "marcheur", null)) {
            try { g.invalidateTargets?.(); } catch (_) {}
            S.msg = nomUnite(u) + $t(" s'est transformé en infecté !");
            try { g.alert?.(S.msg, "warn", 4); } catch (_) {}
          }
          continue;
        }
      }
      if (g.time >= inf.fin) { infectes.delete(u); delete u._zInf; continue; }
      if (g.time >= inf.prochain) {
        inf.prochain = g.time + 2;
        try {
          const D = DEGRES[inf.degre] || DEGRES[2];
          if (typeof u.hp === "number" && typeof u.maxHp === "number" && u.hp > u.maxHp * D.plancher && typeof u.damage === "function") u.damage(D.fievre, null, g, { zone: "torso" });
          g.fx?.glow?.spawn({ x: u.pos.x, y: 1.3, z: u.pos.z, vx: 0, vy: 0.4, vz: 0, life: 0.8, s0: 0.5, s1: 0.2, a: 0.7, c0: D.couleur });
        } catch (_) {}
      }
    }
  };

  // --- butin : les infectés tués rapportent du ravitaillement ---
  const VALEUR_BUTIN = { marcheur: 0.3, coureur: 0.3, cracheur: 0.6, explosif: 0.8, hurleur: 1, colosse: 2, combinaison: 1, derive: 0.4, saboteur: 0.6, boss: 12, reine: 12, mastodonte: 14, porteur: 0 };
  const butin = (g, e) => {
    if (e._zombie === "porteur" && g.fob) {
      g.fob.supply = (g.fob.supply || 0) + 25; S.butinTotal += 25;
      S.msg = $t("Porteur abattu : +25 ravitaillements récupérés !");
      try { g.alert?.(S.msg, "warn", 5); } catch (_) {}
      return;
    }
    if (S.butin !== "oui" || !g.fob) return;
    S._reste += VALEUR_BUTIN[e._zombie] ?? 0.3;
    const n = Math.floor(S._reste);
    if (n > 0) { S._reste -= n; g.fob.supply = (g.fob.supply || 0) + n; S.butinTotal += n; }
  };

  const avertirExplosif = (g, e, centre = e.pos) => {
    if (e._zDetonneAt) return;
    e._zDetonneCentre = { x: centre.x, z: centre.z };
    e._zDetonneAt = g.time + 2.5;
    try { g.alert?.($t("Explosif ! Détonation imminente sur les défenses regroupées."), "warn", 3); } catch (_) {}
    emettre(g, e, "explosif");
  };

  const detonnerExplosif = (g, e) => {
    if (e._zombieExplose) return;
    e._zombieExplose = true;
    const centre = e._zDetonneCentre || e.pos;
    try { g.explode(centre.x, centre.z, 0.8, 3.2, e); } catch (err) { console.warn("[zombies] explosion", err); }
    try { g.fx?.explosion?.(centre.x, centre.z, 13); } catch (_) {}
    if (e.alive) try { e.damage(99999, null, g, { zone: "torso" }); } catch (_) {}
  };

  // Un infecté coincé sur une cellule bloquée (ruines, débris) ne peut plus calculer de chemin : on le replace
  // sur la cellule libre la plus proche (6 cases au plus) et on efface son chemin.
  const debloquer = (g, e) => {
    try {
      const f = g.nav?.nearestFree(e.pos.x, e.pos.z, 6); if (!f) return false;
      const q = Array.isArray(f) ? { x: g.nav.minX + f[0] + 0.5, z: g.nav.minZ + f[1] + 0.5 } : { x: f.x, z: f.z };
      const d = Math.hypot(q.x - e.pos.x, q.z - e.pos.z);
      if (d < 0.9) return false; // déjà sur une cellule libre
      e.pos.x = q.x; e.pos.z = q.z;
      e.path = null; e._pq = null; e._stk = null;
      return true;
    } catch (_) { return false; }
  };
  const capaciteSpeciale = (g, e) => {
    if (!e.alive) return;
    prendreLeControle(e);
    try { agressivite(g, e); } catch (err) { if (!S._errAg) { S._errAg = 1; console.warn("[zombies] agressivité", err); } }
    if (e._zApresRuine && g.time >= e._zApresRuine) { e._zApresRuine = 0; if (debloquer(g, e)) e._zDebloque = (e._zDebloque || 0) + 1; }
    // cible détruite ou disparue : on en cherche tout de suite une autre
    if (e._zCible && cibleInvalide(e._zCible)) { e._zCible = null; e._zNextTag = 0; e._zLast = null; }
    if (e._zCible && e._zCible.kind && !murAutorise(g, e._zCible)) { e._zCible = null; e._zNextTag = 0; }
    // --- IA anti-blocage à paliers : un infecté qui ne progresse plus et ne frappe rien est débloqué par étapes ---
    const L = e._zLast;
    if (!L || Math.hypot(e.pos.x - L.x, e.pos.z - L.z) > 1.2) { e._zLast = { x: e.pos.x, z: e.pos.z, t: g.time }; if (L) e._zBloc = 0; }
    else if (g.time - L.t >= 5 && g.time - (e._zTouche ?? -99) > 5 && !e._zDetonneAt && g.time >= (e._zHowlUntil || 0)) {
      e._zBloc = (e._zBloc || 0) + 1;
      e._zLast = { x: e.pos.x, z: e.pos.z, t: g.time };
      const niv = e._zBloc;
      ignorer(g, e, e._zCible, 25 + 10 * niv);
      e._zBruitIgn = g.time + 30;
      e._zCible = null; e._zNextTag = 0; e._zPoint = null;
      if (debloquer(g, e)) e._zDebloque = (e._zDebloque || 0) + 1;
      if (niv >= 2) { // palier 2+ : contournement, on part sur un point libre à 8-16 m, dans une direction différente à chaque fois
        for (let i = 0; i < 8; i++) {
          const ang = Math.random() * Math.PI * 2, d = 8 + Math.random() * 8 + 3 * niv;
          const x = e.pos.x + Math.cos(ang) * d, z = e.pos.z + Math.sin(ang) * d;
          let libre = false; try { libre = g.nav.at(x, z) === 0; } catch (_) {}
          if (libre) { e._zDetour = { x, z, until: g.time + 5 }; break; }
        }
      }
      if (niv >= 3) { // palier 3+ : saut vers l'avant, jusqu'à 14 m en direction de la meilleure cible libre
        const c = cibleProche(g, e, Infinity, true);
        if (c) {
          const dx = c.pos.x - e.pos.x, dz = c.pos.z - e.pos.z, dd = Math.hypot(dx, dz) || 1, pas = Math.min(14, Math.max(0, dd - 4));
          try {
            const f = g.nav.nearestFree(e.pos.x + dx / dd * pas, e.pos.z + dz / dd * pas, 6);
            const q = f && (Array.isArray(f) ? { x: g.nav.minX + f[0] + 0.5, z: g.nav.minZ + f[1] + 0.5 } : f);
            if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) { e.pos.x = q.x; e.pos.z = q.z; e.path = null; e._pq = null; e._stk = null; e._zDetour = null; e._zSaut = (e._zSaut || 0) + 1; }
          } catch (_) {}
        }
      }
    }
    if (e._zDetour) {
      if (g.time >= e._zDetour.until || Math.hypot(e.pos.x - e._zDetour.x, e.pos.z - e._zDetour.z) < 2) e._zDetour = null;
      else { poursuivre(g, e, { pos: e._zDetour }); attaquerAuContact(g, e); return; }
    }
    if (S.leurre && g.time < S.leurre.until && Math.hypot(e.pos.x - S.leurre.x, e.pos.z - S.leurre.z) < 55) {
      poursuivre(g, e, { pos: S.leurre });
    } else if (e._zombie === "explosif") poursuivre(g, e, defenseRegroupee(g, e));
    else {
      const proie = proieDe(g, e);
      if (proie) {   // meute / acharnement : il ne lâche pas sa proie
        e._zCible = proie;
        const d = Math.hypot(proie.pos.x - e.pos.x, proie.pos.z - e.pos.z);
        poursuivre(g, e, { pos: approche(e, proie.pos, d) });
      } else {
        const proche = cibleProche(g, e, Infinity, true);
        const bruit = proche && proche.distance < 60 ? null : bruitProche(g, e);
        e._zCible = bruit ? null : (proche?.structure || proche?.unite || null);
        if (proche?.unite && ag("agAcharne") && proche.distance < 10) traquer(g, e, proche.unite, 20);
        poursuivre(g, e, bruit ? { pos: bruit } : proche ? { pos: approche(e, proche.pos, proche.distance) } : null);
      }
    }
    attaquerAuContact(g, e);
    if (e._zombie === "explosif") {
      if (e._zDetonneAt) {
        try { g.fx?.glow?.spawn({ x: e._zDetonneCentre.x, y: 0.35, z: e._zDetonneCentre.z, vx: 0, vy: 0, vz: 0, life: 1.05, s0: 2.2, s1: 0.8, a: 0.9, c0: [1, 0.18, 0.05] }); } catch (_) {}
        if (g.time >= e._zDetonneAt) detonnerExplosif(g, e);
        return;
      }
      const cible = defenseRegroupee(g, e);
      if (cible && cible.distance <= 8) avertirExplosif(g, e, cible.pos);
      return;
    }
    if (BOSS.has(e._zombie)) {
      const c = { reine: [0.75, 1, 0.2], boss: [0.45, 1, 0.15], mastodonte: [1, 0.55, 0.1] }[e._zombie];
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 1.6;
        try { g.fx?.glow?.spawn({ x: e.pos.x + Math.cos(a) * r, y: 1 + Math.random() * 3, z: e.pos.z + Math.sin(a) * r, vx: 0, vy: 0.6, vz: 0, life: 1.1, s0: 0.35, s1: 0.1, a: 0.8, c0: c }); } catch (_) {}
      }
    }
    if (e._zombie === "porteur") {
      try { g.fx?.glow?.spawn({ x: e.pos.x, y: 1.6, z: e.pos.z, vx: 0, vy: 0.3, vz: 0, life: 0.9, s0: 0.9, s1: 0.4, a: 0.85, c0: [1, 0.8, 0.2] }); } catch (_) {}
    }
    // charge du Mastodonte en cours : gros dégâts au premier bâtiment touché
    if (e._zCharge) {
      const st = cibleProche(g, e, 5.5, true)?.structure;
      if (st || g.time > e._zCharge) {
        e._zCharge = 0; e.speed = e._zVitBase;
        if (st) {
          try { g.fob.damageStructure(st, 120, null); murTouche(g, st); st._zHit = g.time; st._zHpMin = Math.min(st._zHpMin ?? st.hp, st.hp); assiegees.add(st); } catch (_) {}
          try { g.fx?.explosion?.(st.x, st.z, 6); } catch (_) {}
          e._zTouche = g.time;
        }
      } else e.speed = e._zVitBase * 3;
    }
    if (g.time < e._zActionAt) return;
    if (e._zombie === "reine") {
      e._zActionAt = g.time + 10;
      if (vivants.size >= MAX_VIVANTS) return;
      let n = 0;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        try {
          const q = g.nav.nearestFree(e.pos.x + Math.cos(a) * 3, e.pos.z + Math.sin(a) * 3, 6);
          const p = q && (Array.isArray(q) ? { x: g.nav.minX + q[0] + 0.5, z: g.nav.minZ + q[1] + 0.5 } : q);
          if (p && creer(g, p.x, p.z, "coureur", e._lotVague)) n++;
        } catch (_) {}
      }
      if (n) {
        try { g.invalidateTargets?.(); } catch (_) {}
        if (!e._zReineAvertie) { e._zReineAvertie = true; try { g.alert?.($t("La Reine engendre des coureurs ! Abats-la vite."), "warn", 4); } catch (_) {} }
        emettre(g, e, "reine");
      }
      return;
    }
    if (e._zombie === "mastodonte") {
      const c = cibleProche(g, e, 30, true);
      if (!c || c.distance < 4) { e._zChargeAverti = false; e._zActionAt = g.time + 1; return; }
      if (!e._zChargeAverti) {
        e._zChargeAverti = true; e._zActionAt = g.time + 1.5;
        try { g.alert?.($t("Le Mastodonte prend son élan !"), "warn", 2); } catch (_) {}
        emettre(g, e, "mastodonte");
        return;
      }
      e._zChargeAverti = false; e._zActionAt = g.time + 10;
      e._zCharge = g.time + 3.5; e.speed = e._zVitBase * 3;
      return;
    }
    if (e._zombie === "cracheur") {
      const cible = cibleProche(g, e, 34);
      if (!cible) return;
      e._zActionAt = g.time + 6.5; e._zTouche = g.time;
      const { unite } = cible;
      S.zonesAcide.push({ x: unite.pos.x, z: unite.pos.z, warningUntil: g.time + 1.2, nextDamage: g.time + 1.2, until: g.time + 4.2, source: e });
      try { g.fx?.glow?.spawn({ x: unite.pos.x, y: 0.18, z: unite.pos.z, vx: 0, vy: 0, vz: 0, life: 1.1, s0: 2.2, s1: 1.5, a: 0.75, c0: [0.25, 0.95, 0.35] }); } catch (_) {}
      try { g.alert?.($t("Crachat acide imminent ! Écarte les soldats de la zone."), "warn", 2); } catch (_) {}
      emettre(g, e, "crachat");
      return;
    }
    if (e._zombie === "colosse") {
      const cible = cibleProche(g, e, 5, true);
      if (!cible?.structure || !estMur(cible.structure) || !murAutorise(g, cible.structure)) return;
      e._zActionAt = g.time + 8.5;
      try { g.fob?.damageStructure?.(cible.structure, 55, e); murTouche(g, cible.structure); } catch (err) { console.warn("[zombies] coup du Colosse sur un mur", err); }
      try { g.fx?.explosion?.(cible.pos.x, cible.pos.z, 5); } catch (_) {}
      try { g.alert?.($t("Le Colosse frappe un mur !"), "warn", 2); } catch (_) {}
      return;
    }
    if (e._zombie === "boss") {
      const cible = cibleProche(g, e, 17, true);
      if (!cible) { e._zTitanAverti = false; e._zActionAt = g.time + 2; return; }
      if (!e._zTitanAverti) {
        e._zTitanAverti = true; e._zActionAt = g.time + 2;
        try { g.alert && g.alert($t("Le Titan prépare un piétinement ! Éloigne tes unités."), "warn", 2); } catch (_) {}
        return;
      }
      e._zActionAt = g.time + 13;
      e._zTitanAverti = false;
      try { g.explode(e.pos.x, e.pos.z, 1.3, 4.2, null); } catch (err) { console.warn("[zombies] piétinement du Titan", err); }
      emettre(g, e, "boss");
      return;
    }
  };

  // --- nouvelles unités : recrutées par le mod près d'un bâtiment Zombie (les soldats existants ne changent pas) ---
  const RECRUES = {
    infirmier:   { nom: $t("Infirmier NBC"), role: "medic", arme: "smg", pv: 120, cout: 25, bat: [KR], batNom: $t("Caserne biohazard") },
    emeute:      { nom: $t("Anti-émeute"), role: "rifleman", arme: "smg", pv: 170, cout: 30, bat: [KR], batNom: $t("Caserne biohazard") },
    brancardier: { nom: $t("Brancardier"), role: "engineer", arme: "smg", pv: 110, cout: 20, bat: [KR], batNom: $t("Caserne biohazard") },
    lanceflammes: { nom: $t("Lance-flammes"), role: "rifleman", arme: "flamer", pv: 150, cout: 35, bat: [KR], batNom: $t("Caserne biohazard") },
    tireur:      { nom: $t("Tireur d'élite"), role: "recon", arme: "antiMateriel", pv: 100, cout: 40, bat: [KR], batNom: $t("Caserne biohazard") },
  };
  const MAX_RECRUES = 4;
  const PRENOMS = ["Moreau", "Lefèvre", "Garnier", "Faure", "Rousseau", "Blanc", "Guerin", "Muller", "Henry", "Roussel", "Nicolas", "Perrin", "Morin", "Mathieu", "Clement", "Gauthier"];
  // reconnaît une recrue après un rechargement de partie grâce à son nom
  const typeRecrue = (u) => u._zRecrue || (u.side === "friendly" && typeof u.name === "string" ? Object.keys(RECRUES).find(k => nomsRecrue(RECRUES[k].nom).some((n) => u.name.startsWith(n + " "))) : null) || null;
  const recruter = (type, bat = null) => {
    const g = g0(); if (!g) return;
    const R = RECRUES[type];
    const bats = (g.fob?.structures || []).filter(st => R.bat.includes(st.kind) && st.built && st.alive && !st.wrecked);
    if (!bats.length) { S.msg = $t("Il faut d'abord construire : ") + R.batNom + $t(" (onglet Défense, groupe Zombie)."); return; }
    const n = g.units.filter(u => u.alive && typeRecrue(u) === type).length;
    if (n >= MAX_RECRUES) { S.msg = $t("Maximum atteint : ") + MAX_RECRUES + " " + R.nom.toLowerCase() + "s."; return; }
    if ((g.fob?.supply || 0) < R.cout) { S.msg = $t("Pas assez de ravitaillement (") + R.cout + $t(" requis)."); return; }
    if (!classeSoldat(g)) { S.msg = $t("Aucune unité alliée de référence : recrutement impossible pour l'instant."); return; }
    const st = bat && bats.includes(bat) ? bat : bats[Math.floor(Math.random() * bats.length)];
    // sortie par le sas d'entrée (devant l'arche de décontamination)
    const y = st.yaw || 0, lx = -2.4 + (Math.random() - 0.5) * 1.2, lz = 6.3;
    const ex = st.x + lx * Math.cos(y) + lz * Math.sin(y), ez = st.z - lx * Math.sin(y) + lz * Math.cos(y);
    let q = null; try { q = g.nav.nearestFree(ex, ez, 8); } catch (_) {}
    const p = q ? (Array.isArray(q) ? { x: g.nav.minX + q[0] + 0.5, z: g.nav.minZ + q[1] + 0.5 } : q) : { x: ex, z: ez };
    try {
      const u = creerRecrue(g, type, p.x, p.z);
      g.fob.supply -= R.cout;
      S.msg = u.name + $t(" sort de la caserne biohazard (−") + R.cout + $t(" ravitaillement).");
      try { g.alert?.(S.msg, "warn", 4); } catch (_) {}
    } catch (err) { console.warn("[zombies] recrutement", err); S.msg = $t("Recrutement impossible : ") + (err?.message || err); }
  };
  // classe d'un vrai soldat (pas un véhicule ni un civil) pour créer une recrue
  const classeSoldat = (g) => {
    const ROLES = new Set(["rifleman", "medic", "gunner", "engineer", "recon", "leader"]);
    const estSoldat = u => u && u.side === "friendly" && u.body && !u.civilian && !u.colonist && !u.isVehicle && !u.vehicle && !u.isCraft && ROLES.has(u.role);
    const ref = (g.squad || []).find(estSoldat) || g.units.find(estSoldat);
    return ref ? Object.getPrototypeOf(ref).constructor : null;
  };
  // Les recrues deviennent de vrais Dropnauts (escouade du jeu : IA autonome, liste des Dropnauts, vaisseau),
  // puis sont déployées directement au sas de la caserne (même étapes que le déploiement du jeu).
  const deployerDropnaut = (g, data, x, z) => {
    if (typeof g.addRecruit !== "function") return null;
    let u = null;
    try { u = g.addRecruit(data); } catch (err) { console.warn("[zombies] addRecruit", err); }
    if (!u) return null;
    Object.assign(u, { extracted: false, boarded: false, downed: false, carriedBy: null, carrying: null, path: null, order: null, target: null, selected: false, hp: u.maxHp, away: null, inbound: false });
    try { g.rearmSoldier?.(u); } catch (_) {}
    try { u.pos.set(x, 0, z); } catch (_) { u.pos = { ...u.pos, x, z }; }
    if (u.mesh) { u.mesh.rotation.x = 0; u.mesh.position.copy?.(u.pos); g.scene.add(u.mesh); }
    if (u.ring) g.scene.add(u.ring);
    u.deployments = (u.deployments || 0) + 1;
    g.units.push(u);
    try { g.ui?.refreshRoster?.(); } catch (_) {}
    return u;
  };
  const creerRecrue = (g, type, x, z, nom = null) => {
    const R = RECRUES[type];
    const data = { name: nom || R.nom + " " + PRENOMS[Math.floor(Math.random() * PRENOMS.length)], role: R.role, weapon: R.arme, maxHp: R.pv };
    let u = deployerDropnaut(g, data, x, z);
    if (!u) {                                                      // secours : unité alliée simple (ancien comportement)
      const U = classeSoldat(g);
      if (!U) throw new Error("aucune unité alliée de référence");
      u = new U(g.scene, { ...data, x, z, mode: "auto" }, "friendly");
      g.units.push(u);
    }
    u._zRecrue = type;
    try { g.invalidateTargets?.(); } catch (_) {}
    habiller(g);
    return u;
  };
  // habille les recrues (le jeu peut reconstruire le corps d'une unité : on vérifie chaque seconde)
  const habiller = (g) => {
    if (!MODELE?.installerSoldat) return;
    for (const u of g.units) {
      const t = u.alive && u.body ? typeRecrue(u) : null;
      if (!t) { if (u._zTenueMesh) MODELE.retirerSoldat(u); continue; }
      u._zRecrue = t; u._zTenue = t;
      if (t === "lanceflammes" && !u._zLourd) {                 // lent (réservoirs pleins) et peu protégé (combinaison sans plaques lourdes)
        u._zLourd = true;
        if (typeof u.speed === "number") u.speed *= 0.8;
        if (typeof u.damage === "function") { const base = u.damage; u.damage = function (amount, ...a) { return base.call(this, amount * 1.25, ...a); }; }
      }
      if (t === "lanceflammes") { try { allongerLance(u); } catch (err) { console.warn("[zombies] portée lance-flammes", err); } }
      if (MODELE.tenueEnPlace(u)) continue;
      if (u._zTenueMesh) MODELE.retirerSoldat(u);
      try { MODELE.installerSoldat(u, { tenue: t }); } catch (err) { console.warn("[zombies] tenue", err); }
    }
  };
  // lance-flammes : portée 20 m au lieu de 12 (copie de l'arme, pour ne pas toucher aux autres unités)
  const PORTEE_LF = 20, RESERVOIR_LF = 30, RECHARGE_LF = 8;
  const longues = new WeakMap();
  const longue = (w) => {                                         // copie de l'arme avec la portée allongée (une seule par arme)
    let c = longues.get(w);
    // réservoir : ~4 s de jet continu (30 doses), puis 8 s pour changer de bouteille de gel
    if (!c) { c = Object.assign(Object.create(Object.getPrototypeOf(w)), w, { range: PORTEE_LF, eff: Math.max(w.eff || 0, PORTEE_LF - 3), mag: RESERVOIR_LF, mags: Math.max(w.mags || 0, 4), reload: RECHARGE_LF }); longues.set(w, c); }
    return c;
  };
  const getterPrimaire = (u) => {
    for (let o = Object.getPrototypeOf(u); o; o = Object.getPrototypeOf(o)) {
      const d = Object.getOwnPropertyDescriptor(o, "primary");
      if (d) return d.get || null;
    }
    return null;
  };
  const allongerLance = (u) => {
    // chez un vrai Dropnaut, « primary » est calculé par le jeu (lecture seule) : on le redéfinit sur ce soldat seulement,
    // sinon le jeu remet la portée à 12 m à chaque réarmement
    if (!u._zPrimaire && !Object.getOwnPropertyDescriptor(u, "primary")) {
      const get = getterPrimaire(u);
      if (get) {
        try {
          Object.defineProperty(u, "primary", { configurable: true, get() { const b = get.call(this); return b && typeof b === "object" && b.cls === "flamer" ? longue(b) : b; } });
        } catch (_) {}
      }
      u._zPrimaire = true;
    }
    const w = u.w;
    if (w && typeof w === "object" && w.cls === "flamer" && !(w.range >= PORTEE_LF)) u.w = longue(w);
    if (u.ammo && u.ammo.rounds > RESERVOIR_LF) u.ammo.rounds = RESERVOIR_LF;
    if (!getterPrimaire(u) && !Object.getOwnPropertyDescriptor(u, "primary")?.get) {      // ancienne unité : simple propriété
      const p = u.primary;
      if (p && typeof p === "object" && p.cls === "flamer" && !(p.range >= PORTEE_LF)) { try { u.primary = longue(p); } catch (_) {} }
    }
  };
  // anciennes recrues (avant 0.29.1) : remplacées une fois par de vrais Dropnauts au même endroit, avec le même nom et les mêmes PV
  const convertirRecrues = (g) => {
    if (typeof g.addRecruit !== "function" || !Array.isArray(g.squad)) return;
    for (const u of [...g.units]) {
      const t = u.alive && !u._zSoins ? typeRecrue(u) : null;
      if (!t || g.squad.includes(u) || u._zConvEchec) continue;
      const hp = u.hp, nom = u.name, x = u.pos.x, z = u.pos.z;
      const d = deployerDropnaut(g, { name: nom, role: RECRUES[t].role, weapon: RECRUES[t].arme, maxHp: RECRUES[t].pv }, x, z);
      if (!d) { u._zConvEchec = true; continue; }
      d.hp = Math.min(d.maxHp, hp); d._zRecrue = t;
      if (u._zInf) { d._zInf = u._zInf; infectes.add(d); infectes.delete(u); }
      try { if (u._zTenueMesh) MODELE?.retirerSoldat?.(u); } catch (_) {}
      try { g.scene.remove(u.mesh); if (u.ring) g.scene.remove(u.ring); } catch (_) {}
      const i = g.units.indexOf(u); if (i >= 0) g.units.splice(i, 1);
      u.removed = true;
    }
  };
  const bonusTenues = (g) => {
    for (const u of ciblesAmies(g)) {
      if (u._zTenue === "infirmier" && g.time >= (u._zSoinAt || 0)) { // soigne l'infection des alliés proches toutes les 10 s
        u._zSoinAt = g.time + 10;
        for (const v of ciblesAmies(g)) if (v._zInf && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 5) { delete v._zInf; infectes.delete(v); try { g.fx?.glow?.spawn({ x: v.pos.x, y: 1.4, z: v.pos.z, vx: 0, vy: 0.5, vz: 0, life: 1, s0: 0.7, s1: 0.2, a: 0.8, c0: [1, 0.6, 0.2] }); } catch (_) {} }
      }
      if (u._zTenue === "brancardier") for (const v of ciblesAmies(g)) { // remet sur pied : +2 PV/s aux alliés à 4 m
        if (v !== u && typeof v.hp === "number" && v.hp < v.maxHp && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 4) v.hp = Math.min(v.maxHp, v.hp + 2);
      }
    }
  };

  // ============ OBJETS 3D DU MOD HORS BÂTIMENTS (hélicoptère, caisse, parachute, tête de projecteur) ============
  // Le jeu fabrique un maillage à partir d'une recette enregistrée (propMesh) : on retrouve cette fonction
  // parmi les exports du module principal du jeu (déjà chargé, donc même instance).
  let FORGE = null;
  (async () => {
    try {
      const urls = [...performance.getEntriesByType("resource").map(e => e.name), ...[...document.querySelectorAll("script[src],link[href]")].map(n => n.src || n.href)];
      const url = urls.find(n => /\/assets\/boot-[^/?#]+\.js$/.test(n));
      if (!url) { console.warn("[zombies] module du jeu introuvable : largages et projecteurs désactivés"); return; }
      const M = await import(url);
      FORGE = Object.values(M).find(v => v && typeof v === "object" && typeof v.propMesh === "function") || null;
      if (!FORGE) console.warn("[zombies] fabrique d'objets introuvable : largages et projecteurs désactivés");
    } catch (err) { console.warn("[zombies] fabrique d'objets", err); }
  })();

  // Le jeu note les combats sur un site (« coups de feu dans les rues », « dégâts matériels ») : l'autorité locale
  // (par ex. Uldan-Kesk Holdings) y prête alors « attention » (panneau Menace). Les combats contre les infectés
  // ne comptent plus : on filtre ces causes tant que des infectés sont en vie sur le site. Tuer des civils compte toujours.
  const CAUSES_ZOMBIES = new Set(["gunfire in the streets", "property damage", "destroying buildings"]);
  (async () => {
    try {
      const urls = [...performance.getEntriesByType("resource").map(e => e.name), ...[...document.querySelectorAll("script[src],link[href]")].map(n => n.src || n.href)];
      const url = urls.find(n => /\/assets\/boot-[^/?#]+\.js$/.test(n)); if (!url) return;
      const M = await import(url);
      const loi = Object.values(M).find(v => v && typeof v === "object" && !Array.isArray(v) && ["notice", "block", "draw", "tier", "exhausted"].every(k => k in v) && Object.keys(v).length === 5);
      if (!loi || loi.__zombies) return;
      const avant = loi.block;
      loi.block = function (g, why) {
        if (why && CAUSES_ZOMBIES.has(why) && g && [...vivants].some(e => e.alive)) return true;
        return avant ? avant.apply(this, arguments) : false;
      };
      loi.__zombies = true;
      offs.push(() => { if (loi.__zombies) { loi.block = avant; delete loi.__zombies; } });
    } catch (err) { console.warn("[zombies] filtre de la loi", err); }
  })();
  const objet3d = (nom) => { try { return FORGE ? FORGE.propMesh("mickael.zombies:" + nom) : null; } catch (err) { console.warn("[zombies] objet " + nom, err); return null; } };
  // le jeu recentre chaque objet ; POSITIONS.off donne le décalage : on place l'origine du modèle d'origine en (x, y, z)
  const placer = (m, nom, x, y, z, parent = null) => { const o = POSITIONS.off[nom] || [0, 0, 0], q = parent ? POSITIONS.off[parent] || [0, 0, 0] : [0, 0, 0]; m.position.set(x + o[0] - q[0], y + o[1] - q[1], z + o[2] - q[2]); };
  const refUnite = (g) => g.units.find(u => u.body && u.mesh)?.mesh || null;
  const versMonde = (st, lx, lz) => { const y = st.yaw || 0; return { x: st.x + lx * Math.cos(y) + lz * Math.sin(y), z: st.z - lx * Math.sin(y) + lz * Math.cos(y) }; };
  const sol = (g, x, z) => { try { const h = g.fx?.gAt?.(x, z); return Number.isFinite(h) ? h : 0; } catch (_) { return 0; } };
  const enService = (st) => st.built && st.alive && !st.wrecked && !st.removed;

  // ============ CADAVRES QUI SE RELÈVENT + INCINÉRATEUR ============
  // Chaque infecté tué laisse un corps. S'il n'est pas emporté à l'incinérateur par les colons, il a 30 % de chances de se relever
  // (en marcheur) 20 à 45 s plus tard. Les corps tués par un lance-flammes sont déjà brûlés.
  const cadavres = [];
  const RAYON_INCINERATEUR = 30;
  const suivis = new WeakSet();
  const noterCadavre = (g, e) => {
    if (e._silence || !e.pos) return;
    // boss, explosifs et corps carbonisés ne se relèvent jamais, mais passent quand même à l'incinérateur
    let jamais = BOSS.has(e._zombie) || e._zombie === "explosif";
    if (e._zBrule != null && g.time - e._zBrule < 2.5) {           // carbonisé par un lance-flammes
      try { g.fx?.addFire?.(e.pos.x, 0.1, e.pos.z, 0.5, { life: 5 }); } catch (_) {}
      try { teinter(e, 0x151310); } catch (_) {}
      jamais = true;
    }
    suivis.add(e);
    cadavres.push({ e, x: e.pos.x, z: e.pos.z, mort: g.time, reveil: jamais ? Infinity : g.time + 20 + Math.random() * 25, fini: false, feu: 0 });
    if (cadavres.length > 300) cadavres.splice(0, cadavres.length - 300);
  };
  // corps incinéré : retiré de la liste des corps du jeu (plus personne ne vient l'enterrer) et de la scène
  const retirerCorps = (g, e, trace = true) => {
    liberer(g, e);
    cacher(e, true);
    e.gone = true; e.buried = true;
    try { const i = (g.corpses || []).indexOf(e); if (i >= 0) g.corpses.splice(i, 1); } catch (_) {}
    try { e.mesh?.parent?.remove(e.mesh); } catch (_) {}
    try { e.ring?.parent?.remove(e.ring); } catch (_) {}
    if (trace) try { g.fx?.decal?.(e.pos.x, e.pos.z, "scorch", 1.6); } catch (_) {}
  };
  const liberer = (g, e) => {
    const w = e.burialWorker || e.carriedBy;
    if (w && w.order?.body === e) { w.order = null; w.path = null; }
    if (e.burialWorker) e.burialWorker = null;
  };
  // Les colons chargés d'enterrer les morts emportent les corps d'infectés à l'incinérateur au lieu de la fosse commune :
  // on garde l'ordre du jeu (ramassage, corps traîné, porte-armes) et on change seulement sa destination.
  const porteIncinerateur = (st) => versMonde(st, -0.4, 3.6);       // devant la porte du four
  const gererTransports = (g) => {
    const incs = (g.fob?.structures || []).filter(st => st.kind === KI && enService(st));
    if (!incs.length) return;
    for (const w of g.units) {
      const o = w.order;
      if (!o || o.type !== "colonyBurial" || !o.body?._zombie || !w.alive) continue;
      const b = o.body;
      if (!o._zInc || !enService(o._zInc)) {
        const st = incs.reduce((a, c) => Math.hypot(c.x - b.pos.x, c.z - b.pos.z) < Math.hypot(a.x - b.pos.x, a.z - b.pos.z) ? c : a);
        let q = porteIncinerateur(st);
        try { const n = g.nav?.nearestFree?.(q.x, q.z, 6); if (n) q = Array.isArray(n) ? { x: g.nav.minX + n[0] + 0.5, z: g.nav.minZ + n[1] + 0.5 } : n; } catch (_) {}
        o._zInc = st;
        // même forme que la fosse commune du jeu, mais placée devant l'incinérateur
        const fosse = g.fob?.colony?.grave;
        o._zPorte = fosse && typeof fosse === "object" ? { ...fosse, x: q.x, z: q.z } : { x: q.x, z: q.z };
        o.path = null; w.path = null;
      }
      o.vat = null; o.vatAt = null; o.kind = null; o.plot = null;   // ni « soylent », ni tombe nominative
      o.grave = o._zPorte;                                            // le jeu le guide vers ce point en traînant le corps
      if (!o.loaded) continue;
      if (Math.hypot(w.pos.x - o._zPorte.x, w.pos.z - o._zPorte.z) > 3.6) continue;   // avant les 3 m où le jeu « enterre »
      // arrivé : le corps entre dans le four
      const st = o._zInc, porte = versMonde(st, -0.4, 1.2);
      try { b.pos.set?.(porte.x, 0, porte.z); } catch (_) {}
      retirerCorps(g, b, false);
      w.order = null; w.path = null; w.stance = "stand"; w.crouch = 0;
      st._zBouffee = g.time + 5;                                      // la cheminée crache pendant la crémation
      try { g.fx?.glow?.spawn({ x: porte.x, y: 1.2, z: porte.z, vx: 0, vy: 0.8, vz: 0, life: 0.9, s0: 1.2, s1: 2.2, a: 0.9, c0: [1, 0.75, 0.3], c1: [0.9, 0.2, 0.03] }); } catch (_) {}
      for (const c of cadavres) if (c.e === b) c.fini = true;
      S.brules++;
    }
  };
  const gererCadavres = (g) => {
    const incs = (g.fob?.structures || []).filter(st => st.kind === KI && enService(st));
    // fumée de la cheminée (émetteur du jeu), retirée si l'incinérateur disparaît
    for (const st of g.fob?.structures || []) {
      if (st.kind !== KI) continue;
      const ok = enService(st) && st.g;
      if (ok && !st._zFumee) { const c = versMonde(st, POSITIONS.cheminee[0], POSITIONS.cheminee[1]); try { st._zFumee = g.fx?.addSmokeStack?.(c.x, 11, c.z, 1.1, 0x4a4743) || null; } catch (_) {} }
      if (!ok && st._zFumee) { try { g.fx?.removeEmitter?.(st._zFumee); } catch (_) {} st._zFumee = null; }
      if (ok && st._zBouffee > g.time && Math.random() < 0.35) {
        const c = versMonde(st, POSITIONS.cheminee[0], POSITIONS.cheminee[1]);
        try { g.fx?.glow?.spawn({ x: c.x, y: 11.2, z: c.z, vx: 0, vy: 1.2, vz: 0, life: 0.6, s0: 0.6, s1: 1.2, a: 0.8, c0: [1, 0.55, 0.12], c1: [0.6, 0.1, 0.02] }); } catch (_) {}
        try { g.fx?.soft?.spawn?.({ x: c.x, y: 11.5, z: c.z, vx: 0, vy: 2, vz: 0, life: 2.5, s0: 1, s1: 3, a: 0.45, c0: [0.15, 0.14, 0.13] }); } catch (_) {}
      }
    }
    let n = 0;
    for (const c of cadavres) {
      if (c.fini) continue;
      if (!c.e || c.e.alive) { c.fini = true; continue; }
      if (c.feu) {                                                    // en train de brûler
        if (g.time >= c.feu) { c.fini = true; retirerCorps(g, c.e); S.brules++; }
        continue;
      }
      if (c.e.gone || c.e.buried) { c.fini = true; continue; }       // enterré ou incinéré par les colons
      if (c.e.burialWorker) continue;                                 // un colon l'emporte : il ne se relève pas en route
      if (g.time < c.reveil) continue;
      c.fini = true;
      if (S.reveil !== "oui" || c.e._zReleve || Math.random() > 0.3 || vivants.size >= MAX_VIVANTS || n >= 3) continue;
      const r = creer(g, c.x, c.z, "marcheur", null);
      if (!r) continue;
      n++; S.releves++;
      r._zReleve = true; cacher(c.e, true);
      try { g.fx?.glow?.spawn({ x: c.x, y: 0.6, z: c.z, vx: 0, vy: 0.8, vz: 0, life: 1.4, s0: 1.4, s1: 0.4, a: 0.8, c0: [0.45, 1, 0.3] }); } catch (_) {}
    }
    if (n) {
      S.msg = n > 1 ? n + $t(" infectés morts se relèvent ! Brûlez les corps (incinérateur, lance-flammes).") : $t("Un infecté mort se relève ! Brûlez les corps (incinérateur, lance-flammes).");
      if (g.time - (S._alerteReveil || -99) > 20) { S._alerteReveil = g.time; try { g.alert?.(S.msg, "warn", 4); } catch (_) {} }
      try { g.invalidateTargets?.(); } catch (_) {}
    }
    if (cadavres.length > 40 && cadavres[0].fini) { const restants = cadavres.filter(c => !c.fini); cadavres.length = 0; cadavres.push(...restants); }
  };


  // ============ GRILLAGE ÉLECTRIFIÉ + GROUPE ÉLECTROGÈNE ============
  // Sous tension si un groupe électrogène en état est à moins de 40 m. Un infecté qui le touche ou le frappe
  // prend un arc électrique : 8 dégâts et 2 s d'étourdissement (0,5 s pour les boss), au plus une fois toutes les 3 s.
  const PORTEE_GEN = 40;
  const sousTension = (g, st) => {
    if (st._zTensionT === g.time) return st._zTension;
    st._zTensionT = g.time;
    st._zTension = (g.fob?.structures || []).some(x => x.kind === KGEN && enService(x) && Math.hypot(x.x - st.x, x.z - st.z) < PORTEE_GEN);
    return st._zTension;
  };
  const etourdis = new Set();
  const electrocuter = (g, e, st) => {
    if (!e.alive || !sousTension(g, st) || g.time < (e._zChocAt || 0)) return;
    e._zChocAt = g.time + 3;
    const duree = (BOSS.has(e._zombie) ? 0.5 : 2) * (e._lotVague?._appris === "electrique" ? 0.4 : 1);
    e._zEtourdi = g.time + duree; e.speed = 0; etourdis.add(e);
    try { e._zPar = "electrique"; e.damage(8, null, g, { zone: "torso" }); } catch (_) {}
    for (let i = 0; i < 4; i++) try { g.fx?.glow?.spawn({ x: e.pos.x + (Math.random() - 0.5) * 0.8, y: 0.6 + Math.random() * 1.4, z: e.pos.z + (Math.random() - 0.5) * 0.8, vx: 0, vy: 0, vz: 0, life: 0.35 + Math.random() * 0.3, s0: 0.7, s1: 0.2, a: 1, c0: [0.45, 0.75, 1] }); } catch (_) {}
  };
  const gererClotures = (g) => {
    // fumée d'échappement des groupes électrogènes
    for (const st of g.fob?.structures || []) {
      if (st.kind !== KGEN) continue;
      const ok = enService(st) && st.g;
      if (ok && !st._zFumee) { const c = versMonde(st, POSITIONS.echappement[0], POSITIONS.echappement[1]); try { st._zFumee = g.fx?.addSmokeStack?.(c.x, 3.2, c.z, 0.45, 0x3a3a38) || null; } catch (_) {} }
      if (!ok && st._zFumee) { try { g.fx?.removeEmitter?.(st._zFumee); } catch (_) {} st._zFumee = null; }
    }
    // contact : un infecté collé au grillage électrifié (sans même frapper)
    const elec = (g.fob?.structures || []).filter(st => (st.kind === KE || /:(mur|portail)_elec$/.test(st.kind)) && enService(st) && sousTension(g, st));
    if (elec.length) for (const e of vivants) {
      if (!e.alive || g.time < (e._zChocAt || 0)) continue;
      for (const st of elec) {
        const y = st.yaw || 0, dx = e.pos.x - st.x, dz = e.pos.z - st.z;
        const lx = dx * Math.cos(y) - dz * Math.sin(y), lz = dx * Math.sin(y) + dz * Math.cos(y);
        if (Math.abs(lx) < 2.2 && Math.abs(lz) < 1.0) { electrocuter(g, e, st); break; }
      }
    }
    // fin de l'étourdissement
    for (const e of [...etourdis]) {
      if (e.alive && g.time < e._zEtourdi) { e.speed = 0; continue; }
      etourdis.delete(e);
      if (e.alive && typeof e._zVitBase === "number") e.speed = e._zBarb ? e._zVitBase * (BOSS.has(e._zombie) ? 0.7 : 0.4) : e._zLumiere ? e._zVitBase * 0.6 : e._zVitBase;
    }
  };

  // ============ TOUR DE GUET : PROJECTEUR ============
  // La nuit, la tête du projecteur suit l'infecté le plus proche (35 m) ou balaie la zone ;
  // les infectés dans le faisceau sont révélés (comme un mât de drone du jeu) et ralentis de 40 %.
  const PORTEE_PROJ = 35, ARC_PROJ = 1.13;   // le projecteur ne couvre que l'avant de la tour : ±65° autour de la façade (panneau)
  const projecteurAllume = (g) => S.projecteurs === "toujours" || nuit() || !!vagueEnCours?._sanglante;
  const retirerProjecteur = (st) => {
    const P = st._zProj; if (!P) return;
    try { P.pivot.parent?.remove(P.pivot); P.fx?.tache.parent?.remove(P.fx.tache); } catch (_) {}
    st._zProj = null;
  };
  let projT = performance.now();
  const animerTours = (g) => {
    const now = performance.now(), dt = Math.min(0.1, (now - projT) / 1000); projT = now;
    if (!FORGE) return;
    const allume = projecteurAllume(g);
    for (const st of g.fob?.structures || []) {
      if (st.kind !== KT) continue;
      if (!(enService(st) && st.g)) { retirerProjecteur(st); continue; }
      if (!st._zProj || st._zProj.pivot.parent !== st.g) {
        retirerProjecteur(st);
        const tete = objet3d("projecteur"); if (!tete) continue;
        const Objet3D = Object.getPrototypeOf(tete.constructor), pivot = new Objet3D();   // pivot = axe de rotation de la tête
        pivot.rotation.order = "YXZ";
        pivot.position.set(POSITIONS.socle[0], POSITIONS.socle[1], POSITIONS.socle[2]);
        placer(tete, "projecteur", 0, 0, 0); pivot.add(tete);
        st.g.add(pivot);
        const ref = refUnite(g), fx = ref && MODELE?.creerFaisceau ? MODELE.creerFaisceau(ref) : null;
        if (fx) { fx.cone.position.set(0, 0.41, 0.42); pivot.add(fx.cone); g.scene.add(fx.tache); }
        st._zProj = { tete, pivot, fx, ang: 0, phase: Math.random() * 6.28, pitch: 0.3, cible: null };
      }
      const P = st._zProj, y = st.yaw || 0;
      const piv = versMonde(st, POSITIONS.socle[0], POSITIONS.socle[2]);
      const H = POSITIONS.socle[1] + 0.41;
      // cible : infecté vivant le plus proche dans la portée
      // angle local (0 = droit devant la façade), ramené dans ]-π, π]
      const local = (x, z) => { let a = Math.atan2(x - piv.x, z - piv.z) - y; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
      let cible = null, dmin = PORTEE_PROJ;
      if (allume) for (const e of vivants) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - piv.x, e.pos.z - piv.z);
        if (d < dmin && Math.abs(local(e.pos.x, e.pos.z)) <= ARC_PROJ) { dmin = d; cible = e; }
      }
      P.cible = cible;
      let vise, dist;
      if (cible) { vise = local(cible.pos.x, cible.pos.z); dist = Math.max(4, dmin); }
      else { P.phase += dt * 0.55; vise = Math.sin(P.phase) * ARC_PROJ * 0.92; dist = 22; }   // balayage de droite à gauche, devant
      vise = Math.max(-ARC_PROJ, Math.min(ARC_PROJ, vise));
      const da = vise - P.ang;
      P.ang += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
      P.pitch += (Math.atan2(H, dist) - P.pitch) * Math.min(1, dt * 3);
      P.pivot.rotation.y = P.ang; P.pivot.rotation.x = allume ? P.pitch : 0.05;
      const L = Math.hypot(H, dist), r = 0.11 * L;
      const wa = P.ang + y, tx = piv.x + Math.sin(wa) * dist, tz = piv.z + Math.cos(wa) * dist;
      P.sol = allume ? { x: tx, z: tz, r: r * 1.3, ang: wa, dist } : null;
      if (P.fx) {
        P.fx.cone.visible = P.fx.tache.visible = allume;
        if (allume) {
          P.fx.cone.scale.set(r, r, L);
          P.fx.tache.position.set(tx, sol(g, tx, tz) + 0.06, tz); P.fx.tache.scale.set(r * 1.15, 1, r * 1.15);
        }
      }
    }
  };
  const eclaires = new Set();
  const effetsTours = (g) => {
    const allume = projecteurAllume(g);
    const tours = allume ? (g.fob?.structures || []).filter(st => st.kind === KT && enService(st) && st._zProj?.sol) : [];
    const maintenant = new Set();
    for (const st of tours) {
      const P = st._zProj, piv = versMonde(st, POSITIONS.socle[0], POSITIONS.socle[2]);
      for (const e of vivants) {
        if (!e.alive) continue;
        const dx = e.pos.x - piv.x, dz = e.pos.z - piv.z, d = Math.hypot(dx, dz);
        if (d > PORTEE_PROJ + 3) continue;
        let da = Math.atan2(dx, dz) - P.sol.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const dansCone = Math.abs(da) < 0.14 + 3 / Math.max(6, d) && d <= P.sol.dist + 4;
        if (dansCone || Math.hypot(e.pos.x - P.sol.x, e.pos.z - P.sol.z) < P.sol.r) maintenant.add(e);
      }
    }
    for (const e of maintenant) {
      e.revealedUntil = Math.max(e.revealedUntil || 0, g.time + 1.6);  // révélé, comme par le mât de drone du jeu
      if (typeof e._zVitBase === "number" && !e._zCharge) e.speed = Math.min(e.speed, e._zVitBase * 0.6);
      e._zLumiere = true;
      try { g.fx?.glow?.spawn({ x: e.pos.x, y: 2.3 * (TYPES[e._zombie]?.taille || 1), z: e.pos.z, vx: 0, vy: 0, vz: 0, life: 1, s0: 0.5, s1: 0.3, a: 0.9, c0: [1, 0.25, 0.15] }); } catch (_) {}
      eclaires.add(e);
    }
    for (const e of [...eclaires]) {
      if (maintenant.has(e)) continue;
      eclaires.delete(e); e._zLumiere = false;
      if (e.alive && !e._zBarb && !e._zCharge && typeof e._zVitBase === "number") e.speed = e._zVitBase;
    }
  };

  // ============ LARGAGE DE RAVITAILLEMENT ============
  // Un hélicoptère MED-EVAC traverse la carte, largue une caisse sous parachute près de la base ;
  // au sol, un fumigène vert la signale. Le premier allié qui la touche la récupère
  // (ravitaillement uniquement, aucun soldat) ; si des infectés l'atteignent d'abord, ils la détruisent.
  // Les largages n'ont lieu que pendant une vague lancée.
  let LARG = null;
  const ALT_HELICO = 26, CABLE = 6;
  const directionTexte = (dx, dz) => {
    const a = Math.atan2(-dz, dx) * 180 / Math.PI; // nord = -z
    const noms = [$t("à l'est"), $t("au nord-est"), $t("au nord"), $t("au nord-ouest"), $t("à l'ouest"), $t("au sud-ouest"), $t("au sud"), $t("au sud-est")];
    return noms[((Math.round(a / 45) % 8) + 8) % 8];
  };
  const centreBase = (g) => {
    const st = (g.fob?.structures || []).filter(s => enService(s) && !s.def?.laid);
    if (st.length) return { x: st.reduce((a, s) => a + s.x, 0) / st.length, z: st.reduce((a, s) => a + s.z, 0) / st.length };
    const u = ancre(g); return u ? { x: u.pos.x, z: u.pos.z } : null;
  };
  const nettoyerLargage = () => {
    if (!LARG) return;
    const L = LARG, g = L.g;
    for (const m of [L.corps, L.caisse, L.para, L.cable]) try { m?.parent?.remove(m); } catch (_) {}
    if (L.fumee) try { g.fx?.removeEmitter?.(L.fumee); } catch (_) {}
    LARG = null;
  };
  const lancerLargage = (g, force = false) => {
    if (LARG && LARG.g === g) { S.msg = $t("Un largage est déjà en cours."); return false; }
    if (!vagueEnCours) { S.msg = $t("Les largages n'arrivent que pendant une vague : lancez une vague d'abord."); return false; }
    if (LARG) nettoyerLargage();
    if (!FORGE) { S.msg = $t("Largage indisponible (modèles 3D non chargés)."); return false; }
    const c = centreBase(g); if (!c) { S.msg = $t("Aucune base ni unité alliée : largage impossible."); return false; }
    const p = point(g, { pos: c }, Math.random() * Math.PI * 2, 18, 45); if (!p) { S.msg = $t("Pas de zone de largage libre."); return false; }
    const corps = objet3d("helico"), rotor = objet3d("rotor"), queue = objet3d("rotor_queue"), caisse = objet3d("caisse");
    if (!corps || !rotor || !caisse) { S.msg = $t("Largage indisponible (modèles 3D non chargés)."); return false; }
    placer(rotor, "rotor", ...POSITIONS.rotor, "helico"); corps.add(rotor);
    if (queue) { placer(queue, "rotor_queue", ...POSITIONS.queue, "helico"); corps.add(queue); }
    const a = Math.random() * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
    const x0 = p.x - dx * 170, z0 = p.z - dz * 170;
    corps.rotation.order = "YXZ"; corps.position.set(x0, sol(g, p.x, p.z) + ALT_HELICO, z0); corps.rotation.y = a;
    g.scene.add(corps); g.scene.add(caisse);
    const ref = refUnite(g), cable = ref && MODELE?.creerCable ? MODELE.creerCable(ref) : null;
    if (cable) g.scene.add(cable);
    LARG = { g, phase: "approche", t: g.time, x: p.x, z: p.z, dx, dz, a, corps, rotor, queue, caisse, cable, para: null, cy: 0, vy: 0, fumee: null, sol: sol(g, p.x, p.z), degats: 0, prev: g.time };
    S.largageAt = g.time + 180 + Math.random() * 120;
    const txt = $t("Largage de ravitaillement en approche ") + directionTexte(p.x - c.x, p.z - c.z) + $t(" de la base : récupérez la caisse (fumée verte) avant les infectés !");
    S.msg = txt; try { g.alert?.(txt, "warn", 6); } catch (_) {}
    return true;
  };
  const treuilMonde = (L) => {
    const o = POSITIONS.off.helico, tx = POSITIONS.treuil[0] - o[0], ty = POSITIONS.treuil[1] - o[1], tz = POSITIONS.treuil[2] - o[2];
    const c = Math.cos(L.a), s = Math.sin(L.a), P = L.corps.position;
    return { x: P.x + tx * c + tz * s, y: P.y + ty, z: P.z - tx * s + tz * c };
  };
  const animerLargage = (g) => {
    const L = LARG; if (!L) return;
    if (L.g !== g) { nettoyerLargage(); return; }
    const dt = Math.max(0, Math.min(0.1, g.time - L.prev)); L.prev = g.time;
    if (L.corps.parent) {
      L.rotor.rotation.y += dt * 28; if (L.queue) L.queue.rotation.x += dt * 45;
      const P = L.corps.position, dist = Math.hypot(L.x - P.x, L.z - P.z);
      if (L.phase === "approche") {
        const v = Math.max(2, Math.min(24, dist * 0.7));
        const k = Math.min(dist, v * dt); P.x += L.dx * k; P.z += L.dz * k;
        L.corps.rotation.x = Math.min(0.12, v / 200);           // nez légèrement baissé en vol
        if (dist < 0.8) { L.phase = "stationnaire"; L.t = g.time; }
      } else if (L.phase === "stationnaire") {
        L.corps.rotation.x *= 0.95;
        if (g.time - L.t > 1.2 && !L.para) {                     // la caisse est larguée, le parachute s'ouvre
          const para = objet3d("parachute");
          if (para) { para.scale.setScalar(0.15); g.scene.add(para); L.para = para; }
          L.chute = true; L.vy = 0; L.tPara = g.time;
          if (L.cable) { L.cable.parent?.remove(L.cable); L.cable = null; }
        }
        if (g.time - L.t > 3) { L.phase = "depart"; L.t = g.time; L.v = 2; }
      } else if (L.phase === "depart") {
        L.v = Math.min(30, L.v + dt * 8);
        P.x += L.dx * L.v * dt; P.z += L.dz * L.v * dt; P.y += dt * 1.5;
        L.corps.rotation.x = Math.min(0.15, L.v / 200);
        if (Math.hypot(L.x - P.x, L.z - P.z) > 220) L.corps.parent?.remove(L.corps);
      }
    }
    // caisse : suspendue au treuil, puis chute sous parachute, puis au sol
    if (!L.chute && !L.pose) {
      const t = treuilMonde(L);
      placer(L.caisse, "caisse", t.x, t.y - CABLE - 1.17, t.z); L.caisse.rotation.y = L.a;
      if (L.cable) { L.cable.position.set(t.x, t.y - CABLE, t.z); L.cable.scale.set(1, CABLE, 1); }
    } else if (L.chute) {
      L.vy = Math.min(4.5, L.vy + dt * 9.8 * (L.para && L.para.scale.x > 0.7 ? 0.2 : 1));
      L.caisse.position.y -= L.vy * dt;
      if (L.para) {
        const s = Math.min(1, 0.15 + (g.time - L.tPara) * 1.1); L.para.scale.setScalar(s);
        placer(L.para, "parachute", L.caisse.position.x, L.caisse.position.y - POSITIONS.off.caisse[1] + 1.17, L.caisse.position.z);
        L.para.rotation.y += dt * 0.3;
      }
      if (L.caisse.position.y - POSITIONS.off.caisse[1] <= L.sol) {
        L.caisse.position.y = L.sol + POSITIONS.off.caisse[1]; L.chute = false; L.pose = g.time;
        try { L.fumee = g.fx?.addSmokeStack?.(L.x + 0.9, 0.5, L.z + 0.7, 0.75, 0x45d866) || null; } catch (_) {}
        noter(L.x, L.z, 60);                                     // le bruit attire les infectés proches : course à la caisse
        try { g.fx?.dust?.(L.x, L.z, 1.2); } catch (_) {}
      }
    } else if (L.para?.parent) {                               // le parachute retombe et s'efface
      const k = Math.max(0, 1 - (g.time - L.pose) / 2.5);
      L.para.scale.set(1 + (1 - k) * 0.3, Math.max(0.03, k), 1 + (1 - k) * 0.3);
      L.para.position.x = L.caisse.position.x + (1 - k) * 2.5;
      if (k <= 0) L.para.parent.remove(L.para);
    }
  };
  const recompenserLargage = (g, u) => {
    const L = LARG;
    // la caisse ne contient que du ravitaillement (plus de soldat en renfort)
    const n = Math.round(30 + 8 * Math.min(10, S.vague) + Math.random() * 20);
    if (g.fob) g.fob.supply = (g.fob.supply || 0) + n;
    const txt = nomUnite(u) + $t(" récupère la caisse : +") + n + $t(" ravitaillements !");
    try { g.fx?.glow?.spawn({ x: L.x, y: 1.2, z: L.z, vx: 0, vy: 1, vz: 0, life: 1.2, s0: 1.6, s1: 0.4, a: 0.8, c0: [0.4, 1, 0.5] }); } catch (_) {}
    S.msg = txt; try { g.alert?.(txt, "warn", 5); } catch (_) {}
  };
  const gererLargage = (g) => {
    if (LARG && LARG.g !== g) nettoyerLargage();
    if (!LARG) {
      if (S.largage !== "oui" || !FORGE) return;
      // largages seulement pendant une vague : rien entre les vagues
      if (!vagueEnCours) { S.largageAt = 0; return; }
      if (!S.largageAt || S.largageAt > g.time + 400) { S.largageAt = g.time + 20 + Math.random() * 25; return; }   // premier largage 20 à 45 s après le début de la vague
      if (g.time >= S.largageAt && ciblesAmies(g).some(u => !u.civilian)) lancerLargage(g);
      return;
    }
    const L = LARG;
    if (!L.pose) return;
    // récupération : premier allié (pas un civil) à 2,5 m
    const u = ciblesAmies(g).find(v => !v.civilian && !v.isVehicle && Math.hypot(v.pos.x - L.x, v.pos.z - L.z) < 2.5);
    if (u) { recompenserLargage(g, u); nettoyerLargage(); return; }
    // les infectés la défoncent (4 secondes-infecté au contact)
    for (const e of vivants) if (e.alive && Math.hypot(e.pos.x - L.x, e.pos.z - L.z) < 2.2) { L.degats++; L.menaceT = g.time; }
    if (L.degats >= 4) {
      try { g.fx?.impact?.(L.x, 0.6, L.z, "wood"); } catch (_) {}
      S.msg = $t("Les infectés ont détruit la caisse de ravitaillement !"); try { g.alert?.(S.msg, "warn", 4); } catch (_) {}
      nettoyerLargage(); return;
    }
    if (g.time - L.pose > 240) { S.msg = $t("La caisse de ravitaillement n'a pas été récupérée à temps."); nettoyerLargage(); }
  };
  // ============ REPÈRES DU LARGAGE (écran + mini-carte) ============
  // Hooks de système du jeu : « hud » (dessin sur l'écran) et « minimap » (dessin sur la mini-carte).
  const VERT = "#5ce673", ROUGE = "#ff5a48";
  const caisseMenacee = (g) => !!LARG && g.time - (LARG.menaceT ?? -99) < 1.5;
  const plusProche = (g, x, z) => {
    let best = null, dmin = Infinity;
    for (const u of ciblesAmies(g)) { if (u.civilian || u.isVehicle) continue; const d = Math.hypot(u.pos.x - x, u.pos.z - z); if (d < dmin) { dmin = d; best = u; } }
    return { u: best, d: dmin };
  };
  const envoyerChercher = () => {
    const g = g0(); const L = LARG;
    if (!g || !L || !L.pose || L.g !== g) { S.msg = $t("Aucune caisse au sol pour l'instant."); return; }
    const { u } = plusProche(g, L.x, L.z);
    if (!u) { S.msg = $t("Aucun soldat disponible."); return; }
    if (!allerA(g, u, L.x, L.z)) { S.msg = $t("Chemin introuvable jusqu'à la caisse."); return; }
    S.msg = nomUnite(u) + $t(" part chercher la caisse de ravitaillement.");
  };
  const etiquette = (ctx, x, y, l1, l2, coul) => {
    ctx.font = "700 13px 'Barlow Condensed','Arial Narrow',sans-serif";
    const w1 = ctx.measureText(l1).width; ctx.font = "600 11px 'Barlow Condensed','Arial Narrow',sans-serif";
    const w = Math.max(w1, ctx.measureText(l2).width) + 16, h = 32;
    ctx.fillStyle = "rgba(17,21,24,0.88)"; ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.strokeStyle = coul; ctx.lineWidth = 1.2; ctx.strokeRect(x - w / 2 + 0.5, y - h + 0.5, w - 1, h - 1);
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = "700 13px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillStyle = coul; ctx.fillText(l1, x, y - h + 13);
    ctx.font = "600 11px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillStyle = "#e6e9e4"; ctx.fillText(l2, x, y - h + 27);
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fillStyle = coul; ctx.fill();
  };
  const dessinerReperes = (ctx, g) => {
    const L = LARG; if (!L || L.g !== g || !g.pr?.worldToScreen || !L.caisse) return;
    const V = L.caisse.position.constructor;
    const y0 = L.pose ? L.sol : L.caisse.position.y;
    const p = g.pr.worldToScreen(new V(L.x, y0 + 1.6, L.z));
    const tr = ctx.getTransform(), W = ctx.canvas.width / (tr.a || 1), H = ctx.canvas.height / (tr.d || 1);
    const menace = caisseMenacee(g), coul = menace ? ROUGE : VERT;
    const { d } = plusProche(g, L.x, L.z);
    const dist = Number.isFinite(d) ? Math.round(d) + " m" : "";
    const reste = L.pose ? Math.max(0, Math.ceil(240 - (g.time - L.pose))) : 0;
    const l2 = menace ? $t("INFECTÉS DESSUS !") : L.pose ? (dist ? dist + " · " : "") + $t("disparaît dans ") + Math.floor(reste / 60) + ":" + String(reste % 60).padStart(2, "0") : $t("largage en cours") + (dist ? " · " + dist : "");
    const derriere = p.z > 1, M = 26;
    const dedans = !derriere && p.x > M && p.x < W - M && p.y > M + 40 && p.y < H - M;
    ctx.save();
    if (dedans) {
      if (L.pose) {   // anneau au sol
        const q = g.pr.worldToScreen(new V(L.x, L.sol + 0.05, L.z));
        ctx.strokeStyle = coul; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(q.x, q.y, 16, 7, 0, 0, Math.PI * 2); ctx.stroke();
      }
      etiquette(ctx, p.x, p.y - 4, $t("RAVITAILLEMENT"), l2, coul);
    } else {          // flèche au bord de l'écran, dans la direction de la caisse
      let dx = p.x - W / 2, dy = p.y - H / 2; if (derriere) { dx = -dx; dy = -dy; }
      const k = Math.min((W / 2 - M) / Math.max(1e-3, Math.abs(dx)), (H / 2 - M - 20) / Math.max(1e-3, Math.abs(dy)));
      const ex = W / 2 + dx * k, ey = H / 2 + dy * k, a = Math.atan2(dy, dx);
      ctx.translate(ex, ey); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -11); ctx.lineTo(-6, 11); ctx.closePath();
      ctx.fillStyle = coul; ctx.globalAlpha = 0.6 + 0.4 * (g.time * 2 % 1 < 0.6 ? 1 : 0); ctx.fill();
      ctx.setTransform(tr); ctx.globalAlpha = 1;
      const lx = Math.max(70, Math.min(W - 70, ex - Math.cos(a) * 60)), ly = Math.max(80, Math.min(H - 20, ey - Math.sin(a) * 30 + 16));
      etiquette(ctx, lx, ly, $t("RAVITAILLEMENT"), menace ? $t("INFECTÉS DESSUS !") : dist, coul);
    }
    ctx.restore();
  };
  const dessinerMiniCarte = (ctx, versMini, g) => {
    const L = LARG; if (!L || L.g !== g) return;
    const tr = ctx.getTransform(), W = ctx.canvas.width / (tr.a || 1), H = ctx.canvas.height / (tr.d || 1);
    const allume = g.time * 2 % 1 < 0.6, coul = caisseMenacee(g) ? ROUGE : VERT;
    ctx.save();
    if (L.corps?.parent) {                                     // l'hélicoptère en vol
      const [hx, hy] = versMini(L.corps.position.x, L.corps.position.z);
      if (hx > 0 && hy > 0 && hx < W && hy < H) { ctx.strokeStyle = "#e6e9e4"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx - 3, hy - 3); ctx.lineTo(hx + 3, hy + 3); ctx.moveTo(hx + 3, hy - 3); ctx.lineTo(hx - 3, hy + 3); ctx.stroke(); }
    }
    let [x, y] = versMini(L.x, L.z);
    const hors = x < 0 || y < 0 || x > W || y > H, m = 6;
    const cx = Math.max(m, Math.min(W - m, x)), cy = Math.max(m, Math.min(H - m, y));
    ctx.fillStyle = coul;
    if (allume || hors) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
    if (hors) { const a = Math.atan2(y - cy, x - cx); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); ctx.lineTo(cx + Math.cos(a + 2.4) * 5, cy + Math.sin(a + 2.4) * 5); ctx.lineTo(cx + Math.cos(a - 2.4) * 5, cy + Math.sin(a - 2.4) * 5); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  };
  // barre « Rechargement » au-dessus d'un lance-flammes qui change de réservoir
  const dessinerRecharges = (ctx, g) => {
    if (!g?.pr?.worldToScreen) return;
    for (const u of g.units) {
      if (!u.alive || u._zRecrue !== "lanceflammes" || !(u.reloading > 0) || !u.mesh) continue;
      const V = u.mesh.position.constructor;
      const p = g.pr.worldToScreen(new V(u.pos.x, 2.6, u.pos.z));
      if (p.z > 1) continue;
      const total = (u.primary?.reload || RECHARGE_LF), k = Math.max(0, Math.min(1, 1 - u.reloading / total));
      ctx.save();
      ctx.font = "600 11px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(10,12,14,0.8)"; ctx.fillRect(p.x - 34, p.y - 22, 68, 20);
      ctx.fillStyle = "#ffb347"; ctx.fillText($t("RECHARGEMENT"), p.x, p.y - 11);
      ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(p.x - 30, p.y - 8, 60, 4);
      ctx.fillStyle = "#ff7a1a"; ctx.fillRect(p.x - 30, p.y - 8, 60 * k, 4);
      ctx.restore();
      if (Math.random() < 0.15) try { g.fx?.soft?.spawn?.({ x: u.pos.x - Math.sin(u.yaw || 0) * 0.35, y: 1.3, z: u.pos.z - Math.cos(u.yaw || 0) * 0.35, vx: 0, vy: 0.6, vz: 0, life: 0.9, s0: 0.2, s1: 0.6, a: 0.3, c0: [0.85, 0.85, 0.82] }); } catch (_) {}
    }
  };
  try { api.registerSystem({ name: "reperes-largage", hud: (ctx, game) => { try { dessinerReperes(ctx, game); } catch (_) {} try { dessinerRecharges(ctx, game); } catch (_) {} }, minimap: (ctx, versMini, game) => { try { dessinerMiniCarte(ctx, versMini, game); } catch (_) {} } }); } catch (err) { console.warn("[zombies] repères du largage", err); }

  // --- effets des bâtiments « Zombie » (appelé toutes les secondes) ---
  const gererBatiments = (g) => {
    const liste = (g.fob?.structures || []).filter(st => st.built && st.alive && !st.wrecked && (st.kind === KD || st.kind === KH));
    if (!liste.length) { for (const e of vivants) if (e._zCtrl) { e._zCtrl = false; if (!e._zBarb && !e._zCharge) e.speed = e._zVitBase; } return; }
    const amis = ciblesAmies(g);
    const guerir = (u, msg) => {
      delete u._zInf; infectes.delete(u);
      try { g.fx?.glow?.spawn({ x: u.pos.x, y: 1.4, z: u.pos.z, vx: 0, vy: 0.5, vz: 0, life: 1, s0: 0.7, s1: 0.2, a: 0.8, c0: [0.5, 0.8, 1] }); } catch (_) {}
      if (msg && g.time - (S._alerteSoin || -99) > 8) { S._alerteSoin = g.time; try { g.alert?.(msg, "warn", 3); } catch (_) {} }
    };
    for (const st of liste) {
      const r0 = rayonStructure(st);
      for (const u of amis) {
        const d = Math.hypot(u.pos.x - st.x, u.pos.z - st.z) - r0;
        if (st.kind === KD && d < 5) {
          if (u._zInf) guerir(u, $t("Décontamination : infection éliminée."));
          u._zImmun = g.time + 30;
        } else if (st.kind === KH && d < 12) {
          if (typeof u.hp === "number" && typeof u.maxHp === "number" && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 4);
          // la guérison se fait à l'intérieur : voir gererHopital
        }
      }
    }
    // (ralentissement du poste de contrôle retiré avec le bâtiment)
    for (const e of vivants) if (e._zCtrl) { e._zCtrl = false; if (!e._zBarb && !e._zCharge) e.speed = e._zVitBase; }
  };

  // --- l'hôpital de campagne : les infectés y vont, entrent, et ressortent guéris ---
  const CAPACITE_HOP = 6;
  const entreeHopital = (g, st) => { // devant la porte (pignon avant du modèle)
    const lx = -1.0, lz = 4.7, y = st.yaw || 0;
    const x = st.x + lx * Math.cos(y) + lz * Math.sin(y), z = st.z - lx * Math.sin(y) + lz * Math.cos(y);
    try { const q = g.nav.nearestFree(x, z, 6); if (q) return Array.isArray(q) ? { x: g.nav.minX + q[0] + 0.5, z: g.nav.minZ + q[1] + 0.5 } : { x: q.x, z: q.z }; } catch (_) {}
    return { x, z };
  };
  const allerA = (g, u, x, z) => { // même ordre que le jeu pour « aller à un point »
    try {
      const path = g.nav.findPath(u.pos.x, u.pos.z, x, z);
      if (!path || typeof u.setPath !== "function") return false;
      u.setPath(path); u.order = { type: "move" }; u.target = null; u.post = { x, z, settle: true }; u.postT = g.time;
      return true;
    } catch (_) { return false; }
  };
  const cacher = (u, oui) => { try { if (u.mesh) u.mesh.visible = !oui; if (u.ring) u.ring.visible = !oui; } catch (_) {} };
  const sortirHopital = (g, u, gueri) => {
    const so = u._zSoins; if (!so) return;
    u._zSoins = null; cacher(u, false);
    if (gueri) { guerirInfection(u); u._zImmun = g.time + 20; }
    u.post = { x: so.x, z: so.z, settle: true }; u.postT = g.time;
    const msg = nomUnite(u) + (gueri ? $t(" sort de l'hôpital, guéri(e).") : $t(" sort de l'hôpital détruit, toujours infecté !"));
    S.msg = msg; try { g.alert?.(msg, "warn", 3); } catch (_) {}
  };
  const gererHopital = (g) => {
    const hops = (g.fob?.structures || []).filter(st => st.kind === KH && st.built && st.alive && !st.wrecked);
    for (const u of g.units) {
      const so = u._zSoins;
      if (so) {
        if (!u.alive) { u._zSoins = null; continue; }
        if (!hops.includes(so.st)) { sortirHopital(g, u, false); continue; }
        u.pos.x = so.x; u.pos.z = so.z; u.order = null; u.target = null;
        if (typeof u.hp === "number" && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 5);
        if (g.time >= so.fin) sortirHopital(g, u, true);
        continue;
      }
      if (S.hopital !== "oui" || !hops.length || !u._zInf || !u.alive || u.side !== "friendly") continue;
      if (u.mounted || u.boarded || u.isVehicle || u.carriedBy || u.downed || u.extracted) continue;
      let best = null, dmin = Infinity;
      for (const st of hops) { const d = Math.hypot(st.x - u.pos.x, st.z - u.pos.z); if (d < dmin) { dmin = d; best = st; } }
      const e = entreeHopital(g, best);
      const d = Math.hypot(e.x - u.pos.x, e.z - u.pos.z);
      const occupes = g.units.filter(v => v._zSoins?.st === best).length;
      if (d < 2.4 && occupes < CAPACITE_HOP) {
        const D = DEGRES[u._zInf.degre] || DEGRES[2];
        u._zSoins = { st: best, fin: g.time + D.soins, x: e.x, z: e.z };
        try { u.setPath?.(null); } catch (_) {}
        u.order = null; u.target = null; cacher(u, true);
        S.msg = nomUnite(u) + $t(" entre à l'hôpital (infection ") + D.nom + $t(" : ") + D.soins + $t(" s de soins).");
        try { g.alert?.(S.msg, "warn", 3); } catch (_) {}
        try { g.invalidateTargets?.(); } catch (_) {}
        continue;
      }
      if (u._zVersHop !== best || g.time >= (u._zOrdreAt || 0)) {
        u._zVersHop = best; u._zOrdreAt = g.time + 4;
        if (d >= 2.4) allerA(g, u, e.x, e.z);
      }
    }
  };

  const restaurerRalentis = (g) => {
    for (const u of g.units) {
      if (u._zEffects) {
        for (const [k, effect] of Object.entries(u._zEffects)) if (g.time >= effect.until) delete u._zEffects[k];
        if (Object.keys(u._zEffects).length) u.speed = u._zBaseSpeed * Math.min(1, ...Object.values(u._zEffects).map(x => x.facteur));
        else { if (typeof u._zBaseSpeed === "number") u.speed = u._zBaseSpeed; delete u._zBaseSpeed; delete u._zEffects; }
      }
    }
  };

  // L'appel de renforts est centré et sans atténuation par distance : il traverse toute la carte.
  let audioHurleur = null;
  const crierHurleur = () => {
    if (S.sons !== "oui") return;
    try {
      if (!audioHurleur) {
        audioHurleur = new Audio(new URL("sons/hurleur-appel.mp3?v=0.6.0", import.meta.url).href);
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
    couperCris();
    // l'appel du Hurleur s'arrête si plus aucun Hurleur ne vit
    if (audioHurleur && !audioHurleur.paused && ![...vivants].some(z => z.alive && z._zombie === "hurleur")) {
      try { audioHurleur.pause(); audioHurleur.currentTime = 0; } catch (_) {}
    }
    const g = g0(); if (!g || S.sons !== "oui" || !ctx) return;
    const v = [...vivants].filter(e => e.alive);
    if (!v.length) return;
    const nb = Math.min(2, 1 + Math.floor(v.length / 60));
    for (let i = 0; i < nb; i++) {
      if (Math.random() > 0.55) continue;
      const e = v[Math.floor(Math.random() * v.length)];
      // les gros infectés ne rugissent pas en continu : délai entre deux cris
      if (g.time < (e._zVoixAt || 0)) continue;
      const pause = { cracheur: 7, colosse: 6, boss: 5, hurleur: 8 }[e._zombie];
      if (pause) e._zVoixAt = g.time + pause * (0.8 + Math.random() * 0.6);
      emettre(g, e, e._zombie === "coureur" && Math.random() < 0.3 ? "marcheur" : e._zombie);
    }
  };

  // --- lancer une vague ---
  // Les infectés sont mis en file d'attente et apparaissent petit à petit (évite de figer le jeu).
  const file = [];
  // Chaque infecté ajoute plusieurs maillages animés au rendu du jeu.
  let MAX_VIVANTS = 80; // ajusté automatiquement selon les images par seconde
  const MAX_TAILLE_VAGUE = 200;

  const programmerEvenement = (g, lot) => {
    if (Math.random() > 0.45) { S.evenementAt = 0; return; }
    S.evenementAt = g.time + 12 + Math.random() * 20;
    S._evenementLot = lot;
    S._evenementType = ["breche", "nuee", "porteur"][Math.floor(Math.random() * 3)];
  };

  const lancerBreach = (g) => {
    if (!S.evenementAt || g.time < S.evenementAt || S.arretVagues) return;
    S.evenementAt = 0;
    const lot = S._evenementLot;
    S._evenementLot = null;
    const a = ancre(g) || ciblesAmies(g)[0];
    if (!a || vivants.size >= MAX_VIVANTS) return;
    const type = S._evenementType || "breche"; S._evenementType = null;
    const centre = point(g, a, Math.random() * Math.PI * 2, type === "nuee" ? 40 : 35, type === "nuee" ? 55 : 48);
    if (!centre) return;
    let specs;
    if (type === "nuee") {
      specs = Array.from({ length: 10 }, () => ({ cle: "coureur", lot, ancre: a, cap: null, centre }));
      S.msg = $t("Nuée surprise ! Des coureurs chargent sur un flanc.");
    } else if (type === "porteur") {
      specs = [{ cle: "porteur", lot, ancre: a, cap: null, centre }, ...Array.from({ length: 4 }, () => ({ cle: "marcheur", lot, ancre: a, cap: null, centre }))];
      S.msg = $t("Un porteur infecté transporte du ravitaillement ! Abats-le pour récupérer sa cargaison (+25).");
    } else {
      specs = Array.from({ length: 5 }, (_, i) => ({ cle: i < 3 ? "derive" : "saboteur", lot, ancre: a, cap: null, centre }));
      S.msg = $t("Brèche latérale ! Des infectés contournent les défenses.");
    }
    if (lot) lot._attente = (lot._attente || 0) + specs.length;
    file.push(...specs);
    if (!annoncer(g, S.msg)) S.msg = $t("Aucune sirène d'alerte : les hordes arrivent sans prévenir.");
  };

  const pointProche = (g, ancreUnite, distance = 3) => {
    const p = g.nav?.nearestFree(ancreUnite.pos.x + (Math.random() - 0.5) * distance, ancreUnite.pos.z + (Math.random() - 0.5) * distance, 8);
    if (!p) return { x: ancreUnite.pos.x, z: ancreUnite.pos.z };
    return Array.isArray(p) ? { x: g.nav.minX + p[0] + 0.5, z: g.nav.minZ + p[1] + 0.5 } : { x: p.x, z: p.z };
  };

  // ============ POSE SUR LE TERRAIN (menu F7 › Défense) ============
  // On choisit un objet, un fantôme suit la souris ; clic gauche pour poser, clic droit ou Échap pour annuler,
  // Maj + clic pour en poser plusieurs.
  const retirerMesh = (m) => { try { m?.parent?.remove(m); } catch (_) {} };
  const PIEGES = {
    leurre: { nom: $t("Leurre sonore"), cout: 4, rayon: 1.6, modele: "leurre",
      verifier: (g) => g.time < (S._leurreReady || 0) ? $t("Le leurre sonore refroidit encore (") + Math.ceil(S._leurreReady - g.time) + " s)." : (g.fob?.supply || 0) < 4 ? $t("Il faut 4 ravitaillements pour fabriquer un leurre.") : null,
      poser: (g, x, z, mesh) => {
        g.fob.supply -= 4;
        if (S.leurre?.mesh) retirerMesh(S.leurre.mesh);
        S.leurre = { x, z, until: g.time + 16, mesh }; S._leurreReady = g.time + 30;
        bipLeurre(g, x, z);
        try { g.fx?.glow?.spawn({ x, y: 1.5, z, vx: 0, vy: 0, vz: 0, life: 0.5, s0: 0.8, s1: 0.2, a: 0.85, c0: [0.2, 0.75, 1] }); } catch (_) {}
        return $t("Leurre sonore actif pendant 16 s : il attire les infectés à 55 m (−4 ravitaillements).");
      } },
    mine: { nom: $t("Mine improvisée"), cout: 8, rayon: 4.5, modele: "mine",
      verifier: (g) => { S.pieges = S.pieges.filter(x => x.until > g.time); return S.pieges.length >= 3 ? $t("Maximum de 3 mines improvisées actives.") : (g.fob?.supply || 0) < 8 ? $t("Il faut 8 ravitaillements pour fabriquer une mine.") : null; },
      poser: (g, x, z, mesh) => {
        g.fob.supply -= 8;
        S.pieges.push({ x, z, armed: g.time + 2, until: g.time + 65, mesh });
        return $t("Mine improvisée posée : armement en 2 s, durée 65 s, explosion de 4,5 m (−8 ravitaillements).");
      } },
    barbeles: { nom: $t("Barbelés"), cout: 6, rayon: 4.5, modele: "barbeles_zone",
      verifier: (g) => { S.barbeles = S.barbeles.filter(b => b.until > g.time); return S.barbeles.length >= 3 ? $t("Trois barbelés au maximum.") : (g.fob?.supply || 0) < 6 ? $t("Il faut 6 ravitaillements pour poser des barbelés.") : null; },
      poser: (g, x, z, mesh) => {
        g.fob.supply -= 6;
        S.barbeles.push({ x, z, until: g.time + 120, mesh });
        return $t("Barbelés posés : infectés ralentis et blessés dans la zone pendant 2 min (−6 ravitaillements).");
      } },
  };
  // anciennes commandes (outils de test) : posent près d'un Dropnaut, sans passer par la souris
  const poserPres = (type) => {
    const g = g0(), a = g && (ancre(g) || ciblesAmies(g)[0]), P = PIEGES[type];
    if (!g || !a) { S.msg = $t("Aucun Dropnaut disponible."); return; }
    const err = P.verifier(g); if (err) { S.msg = err; return; }
    const q = pointProche(g, a, 6), m = objet3d(P.modele);
    if (m) { placer(m, P.modele, q.x, sol(g, q.x, q.z), q.z); g.scene.add(m); }
    S.msg = P.poser(g, q.x, q.z, m);
  };
  const placerLeurre = () => poserPres("leurre"), poserPiege = () => poserPres("mine"), poserBarbeles = () => poserPres("barbeles");

  let PLACE = null, avalerJusqua = 0;
  const bandeau = document.createElement("div"); bandeau.id = "zombies-pose";
  bandeau.style.cssText = "position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:99999;display:none;padding:7px 14px;background:var(--gm-1,rgba(20,26,31,.94));border:1px solid var(--line-2,rgba(142,184,200,.2));border-top:2px solid var(--amber,#e4b21e);box-shadow:var(--elev-1,0 4px 14px rgba(0,0,0,.5));color:var(--text-1,#eef2f3);font:600 14px var(--font-head,'Barlow Condensed',sans-serif);letter-spacing:var(--track-head,.04em);text-transform:uppercase;pointer-events:none;white-space:nowrap";
  document.body.appendChild(bandeau);
  const annulerPlacement = (msg) => {
    if (!PLACE) return;
    retirerMesh(PLACE.fantome); retirerMesh(PLACE.anneau);
    PLACE = null; bandeau.style.display = "none"; document.documentElement.style.cursor = "";
    if (msg) S.msg = msg;
    try { maj(); } catch (_) {}
  };
  const demarrerPlacement = (type) => {
    const g = g0(), P = PIEGES[type]; if (!g || !P) return;
    const err = P.verifier(g); if (err) { S.msg = err; return; }
    annulerPlacement();
    const fantome = objet3d(P.modele);
    if (fantome) {
      const m = fantome.material;
      if (m) { const cl = (Array.isArray(m) ? m : [m]).map(x => { const c = x.clone(); c.transparent = true; c.opacity = 0.6; c.depthWrite = false; return c; }); fantome.material = Array.isArray(m) ? cl : cl[0]; }
      fantome.visible = false; g.scene.add(fantome);
    }
    const ref = refUnite(g), fx = ref && MODELE?.creerFaisceau ? MODELE.creerFaisceau(ref) : null;
    const anneau = fx ? fx.tache : null;
    if (anneau) { anneau.material.opacity = 0.22; anneau.visible = false; g.scene.add(anneau); }
    PLACE = { type, P, fantome, anneau, ok: false, x: 0, z: 0, g };
    bandeau.textContent = $t("Poser : ") + P.nom + " (" + P.cout + $t(" ravit.)  ·  clic gauche : poser  ·  Maj + clic : plusieurs  ·  clic droit / Échap : annuler");
    bandeau.style.display = "block"; document.documentElement.style.cursor = "crosshair";
    S.msg = $t("Choisissez l'emplacement sur le terrain.");
  };
  const versSol = (g, ev) => {
    const pr = g.pr; if (!pr?.screenToGround) return null;
    const cv = pr.renderer?.domElement || document.querySelector("canvas"), r = cv ? cv.getBoundingClientRect() : { left: 0, top: 0 };
    const ps = pr.pixelScale || 1;
    try { const v = pr.screenToGround((ev.clientX - r.left) * ps, (ev.clientY - r.top) * ps); return v && Number.isFinite(v.x) ? { x: v.x, z: v.z } : null; } catch (_) { return null; }
  };
  const dansMenu = (ev) => !!ev.target?.closest?.("#zombies-menu, #zombies-recrutement");
  const surDeplacement = (ev) => {
    if (!PLACE) return;
    const g = g0(); if (!g || g !== PLACE.g) { annulerPlacement(); return; }
    const v = versSol(g, ev); if (!v) return;
    let q = null; try { q = g.nav.nearestFree(v.x, v.z, 3); } catch (_) {}
    const c = q ? (Array.isArray(q) ? { x: g.nav.minX + q[0] + 0.5, z: g.nav.minZ + q[1] + 0.5 } : { x: q.x, z: q.z }) : v;
    PLACE.ok = !!q && Math.hypot(c.x - v.x, c.z - v.z) < 3; PLACE.x = c.x; PLACE.z = c.z;
    const y = sol(g, c.x, c.z);
    if (PLACE.fantome) { placer(PLACE.fantome, PLACE.P.modele, c.x, y, c.z); PLACE.fantome.visible = !dansMenu(ev); }
    if (PLACE.anneau) {
      PLACE.anneau.position.set(c.x, y + 0.05, c.z); PLACE.anneau.scale.set(PLACE.P.rayon, 1, PLACE.P.rayon); PLACE.anneau.visible = !dansMenu(ev);
      try { PLACE.anneau.material.emissive.setHex(PLACE.ok ? 0x9cff8a : 0xff4a3a); } catch (_) {}
    }
  };
  const avaler = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); };
  const surClic = (ev) => {
    if (!PLACE) { if (performance.now() < avalerJusqua && !dansMenu(ev)) avaler(ev); return; }
    if (dansMenu(ev)) return;                                   // le menu reste utilisable
    avaler(ev); avalerJusqua = performance.now() + 350;
    if (ev.type !== "pointerdown") return;
    if (ev.button === 2) { annulerPlacement($t("Pose annulée.")); return; }
    if (ev.button !== 0) return;
    surDeplacement(ev);
    const g = g0(); if (!g) return;
    if (!PLACE.ok) { S.msg = $t("Emplacement impossible ici (obstacle) : choisissez un autre endroit."); return; }
    const err = PLACE.P.verifier(g); if (err) { annulerPlacement(err); return; }
    const m = objet3d(PLACE.P.modele);
    if (m) { placer(m, PLACE.P.modele, PLACE.x, sol(g, PLACE.x, PLACE.z), PLACE.z); g.scene.add(m); }
    S.msg = PLACE.P.poser(g, PLACE.x, PLACE.z, m);
    try { g.fx?.dust?.(PLACE.x, PLACE.z, 0.8, 3); } catch (_) {}
    const type = PLACE.type;
    if (ev.shiftKey && !PLACE.P.verifier(g)) { try { maj(); } catch (_) {} return; }
    annulerPlacement(); S.msg = S.msg; void type;
  };
  const surTouche = (ev) => { if (PLACE && ev.key === "Escape") { avaler(ev); annulerPlacement($t("Pose annulée.")); } };
  const evPose = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "contextmenu", "auxclick"];
  window.addEventListener("pointermove", surDeplacement, true);
  for (const t of evPose) window.addEventListener(t, surClic, true);
  window.addEventListener("keydown", surTouche, true);
  const nettoyerPose = () => {
    annulerPlacement(); bandeau.remove();
    window.removeEventListener("pointermove", surDeplacement, true);
    for (const t of evPose) window.removeEventListener(t, surClic, true);
    window.removeEventListener("keydown", surTouche, true);
    for (const o of [S.leurre, ...S.pieges, ...S.barbeles]) retirerMesh(o?.mesh);
  };

  const sprayAntiInfection = () => {
    const g = g0();
    if (!g || (g.fob?.supply || 0) < 5) { S.msg = $t("Il faut 5 ravitaillements pour préparer le spray."); return; }
    const ref = ancre(g) || ciblesAmies(g)[0];
    if (!ref) { S.msg = $t("Aucun Dropnaut disponible pour administrer le spray."); return; }
    const malade = ciblesAmies(g).filter(u => u._zEffects?.infection).sort((a, b) => Math.hypot(a.pos.x - ref.pos.x, a.pos.z - ref.pos.z) - Math.hypot(b.pos.x - ref.pos.x, b.pos.z - ref.pos.z))[0];
    if (!malade) { S.msg = $t("Aucun allié infecté à soigner."); return; }
    g.fob.supply -= 5;
    delete malade._zEffects.infection; delete malade._zInf; infectes.delete(malade);
    if (Object.keys(malade._zEffects).length) malade.speed = malade._zBaseSpeed * Math.min(1, ...Object.values(malade._zEffects).map(x => x.facteur));
    else { malade.speed = malade._zBaseSpeed; delete malade._zBaseSpeed; delete malade._zEffects; }
    S.msg = $t("Infection neutralisée sur l’allié le plus proche (coût : 5 ravitaillements).");
  };

  const gererBarbeles = (g) => {
    S.barbeles = S.barbeles.filter(b => { if (b.until > g.time) return true; retirerMesh(b.mesh); return false; });
    for (const b of S.barbeles) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + g.time;
        try { g.fx?.glow?.spawn({ x: b.x + Math.cos(a) * 4.2, y: 0.3, z: b.z + Math.sin(a) * 4.2, vx: 0, vy: 0, vz: 0, life: 0.9, s0: 0.35, s1: 0.2, a: 0.6, c0: [0.75, 0.75, 0.8] }); } catch (_) {}
      }
    }
    for (const e of vivants) {
      if (!e.alive || typeof e._zVitBase !== "number") continue;
      const dedans = S.barbeles.some(b => Math.hypot(e.pos.x - b.x, e.pos.z - b.z) <= 4.5);
      if (dedans) {
        e._zBarb = true;
        e.speed = e._zVitBase * (BOSS.has(e._zombie) ? 0.7 : 0.4);
        if (!BOSS.has(e._zombie)) try { e._zPar = "barbeles"; e.damage(3, null, g, { zone: "torso" }); } catch (_) {}
      } else if (e._zBarb) { e._zBarb = false; e.speed = e._zVitBase; }
    }
  };

  const gererPieges = (g) => {
    if (S.leurre && g.time >= S.leurre.until) { retirerMesh(S.leurre.mesh); S.leurre = null; }
    S.pieges = S.pieges.filter(p => {
      if (g.time >= p.until) { retirerMesh(p.mesh); return false; }
      if (g.time < p.armed) return true;
      if (Math.floor(g.time) % 2 === 0) try { g.fx?.glow?.spawn({ x: p.x + 0.24, y: 0.15, z: p.z - 0.18, vx: 0, vy: 0, vz: 0, life: 0.5, s0: 0.25, s1: 0.1, a: 1, c0: [1, 0.15, 0.1] }); } catch (_) {}  // voyant armé
      const cible = [...vivants].find(e => e.alive && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) <= 3.2);
      if (!cible) return true;
      retirerMesh(p.mesh);
      try { g.fx?.explosion?.(p.x, p.z, 1); g.fx?.decal?.(p.x, p.z, "crater", 2.5); } catch (_) {}
      for (const e of [...vivants]) if (e.alive && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) <= 4.5) {
        try { e._zPar = "mine"; evoSouffle(p.x, p.z, 1); e.damage(e._zombie === "colosse" || BOSS.has(e._zombie) ? 100 : 180, null, g, { zone: "torso" }); } catch (_) {}
      }
      try { g.alert?.($t("Une mine improvisée a explosé !"), "warn", 3); } catch (_) {}
      return false;
    });
  };

  const gererZonesAcide = (g) => {
    S.zonesAcide = S.zonesAcide.filter(zone => {
      if (g.time >= zone.until) return false;
      try { g.fx?.glow?.spawn({ x: zone.x, y: 0.12, z: zone.z, vx: 0, vy: 0, vz: 0, life: 1.1, s0: 2.2, s1: 1.6, a: 0.6, c0: [0.25, 0.95, 0.35] }); } catch (_) {}
      if (g.time >= zone.nextDamage) {
        zone.nextDamage = g.time + 1;
        for (const u of ciblesAmies(g)) if (Math.hypot(u.pos.x - zone.x, u.pos.z - zone.z) <= 4.5) {
          try { u.damage?.(7, zone.source, g, { zone: "torso" }); } catch (_) {}
          ralentirAcide(u, g, 4);
          infecter(u, g, 3);
        }
      }
      return true;
    });
  };

  const vague = (manuel) => {
    const g = g0(); if (!g) return;
    if (file.length || [...vivants].some(e => e.alive)) {
      if (!manuel) S.derniere = g.time;
      S.msg = $t("La vague actuelle doit être terminée avant d'en lancer une autre.");
      return;
    }
    S.arretVagues = false;
    const a = ancre(g);
    if (!a) { S.msg = $t("Aucun Dropnaut au sol : pas de vague."); return; }
    S.vague++;
    S.bilan = { t0: g.time, types: {}, perdus: 0, infectes: 0, tuesAvant: S.tues };
    // +50 infectés à chaque vague : 50, 100, 150, 200...
    let n = S.taille > 0 ? S.taille : 50 * S.vague;
    const boss = S.vague % 5 === 0;
    const cleBoss = boss ? ORDRE_BOSS[(S.vague / 5 - 1) % ORDRE_BOSS.length] : null;
    const theme = boss ? null : choisirTheme(S.vague);
    if (theme) n = Math.max(5, Math.round(n * theme.facteur));
    // nuit sanglante : vague double, prime double (à partir de la vague 3, hors boss)
    const sanglante = !boss && S.vague >= 3 && Math.random() < 0.12;
    if (sanglante) n *= 2;
    if (D().taille) n = Math.round(n * D().taille);
    if (ag("agNuit") && nuit()) n = Math.round(n * 1.3);           // attaques de nuit plus grosses
    n = Math.min(n, MAX_TAILLE_VAGUE);
    const lot = new Set(); vagueEnCours = lot; lot._attente = 0; lot._theme = theme; lot._sanglante = sanglante;
    const dist = theme?.dist || [42, 64];
    programmerEvenement(g, lot);
    let cap = null;
    if (S.dir === "hasard") cap = Math.random() * Math.PI * 2;
    else if (ANGLES[S.dir] !== undefined) cap = ANGLES[S.dir];
    let nbGroupes = 0, centres = [];
    if (S.dir === "groupes") {
      nbGroupes = Math.min(8, 3 + Math.floor(n / 40));
      const decal = Math.random() * Math.PI * 2;
      for (let k = 0; k < nbGroupes; k++) {
        const ang = decal + (k / nbGroupes) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const c = point(g, ancre(g) || a, ang, dist[0], dist[1]);
        if (c) centres.push(c);
      }
      if (!centres.length) centres.push(point(g, a, 0, dist[0], dist[1]) || { x: a.pos.x + 45, z: a.pos.z });
      nbGroupes = centres.length;
    }
    const specs = [];
    for (let i = 0; i < n; i++) {
      specs.push({ cle: tirer(S.vague, theme), lot, dist, ancre: a, cap, centre: centres.length ? centres[i % centres.length] : null });
    }
    if (boss) specs.push({ cle: cleBoss, lot, ancre: a, cap, centre: centres.length ? centres[Math.floor(Math.random() * centres.length)] : null, grand: true });
    let evoTextes = "";
    try { const m0 = S.msg; S.msg = ""; evoVague(g, lot, specs); evoTextes = S.msg; S.msg = m0; } catch (err) { console.warn("[zombies] évolution", err); }
    lot._attente = specs.length;
    file.push(...specs);
    S.derniere = g.time;
    const lieu = S.dir === "groupes" ? $t("en ") + nbGroupes + $t(" groupes, de points différents") : cap === null ? $t("de partout") : (S.dir === "hasard" ? $t("d'une direction inconnue") : $t("du côté ") + TX(S.dir));
    const nomBoss = boss ? TYPES[cleBoss].nom : "";
    S.msg = $t("Vague ") + S.vague + (theme ? " (" + theme.nom + ")" : "") + (sanglante ? $t(" (NUIT SANGLANTE)") : "") + $t(" : ") + specs.length + $t(" infectés arrivent ") + lieu + (boss ? $t(", menés par : ") + nomBoss.toUpperCase() + $t(" !") : $t(" !"));
    if (theme === THEMES.silencieuse) S.msg += $t(" Aucune alerte : restez attentifs.");
    if (evoTextes) S.msg += evoTextes;
    else if (!annoncer(g, (boss ? nomBoss + $t(" mène la horde ! ") : sanglante ? $t("NUIT SANGLANTE : horde double, prime double ! ") : theme ? theme.nom + $t(" ! ") : $t("Une horde approche ! ")) + $t("Vague ") + S.vague + " · " + specs.length + $t(" infectés ") + lieu + ".", 7))
      S.msg = $t("Aucune sirène d'alerte : les hordes arrivent sans prévenir. Construisez une sirène (Défense › Zombie).");
  };

  // Fait apparaître une partie de la file (appelé toutes les 250 ms)
  const faireApparaitre = () => {
    const g = g0(); if (!g) return;
    if (S.arretVagues) { file.length = 0; return; }
    if (!file.length) return;
    let k = 0, ajoute = false;
    while (file.length && k < 2 && vivants.size < MAX_VIVANTS) {
      const sp = file.shift(); k++;
      if (sp.lot) sp.lot._attente--;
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
          p = point(g, sp.ancre, angle, sp.dist ? sp.dist[0] - 2 : 40, sp.dist ? sp.dist[1] + 2 : 66);
        }
        if (p && creer(g, p.x, p.z, sp.cle, sp.lot)) ajoute = true;
      } catch (err) { console.warn("[zombies]", err); }
    }
    if (ajoute) try { g.invalidateTargets && g.invalidateTargets(); } catch (_) {}
  };

  const arreterVagues = () => {
    const g = g0();
    S.auto = "non";
    S.arretVagues = true;
    file.length = 0;
    S.evenementAt = 0; S._evenementLot = null;
    vagueEnCours = null;
    if (g) S.derniere = g.time;
    S.msg = $t("Vagues arrêtées. Les infectés déjà présents restent sur la carte.");
  };

  const supprimer = () => {
    const g = g0(); let n = 0;
    arreterVagues();
    g.enemies.forEach(e => { if (e._zombie && e.alive) { e._silence = true; try { e.damage(99999, null, g, { zone: "torso" }); n++; } catch (_) {} } });
    S.msg = $t("Vagues arrêtées ; ") + n + $t(" infectés supprimés.");
  };

  const raz = () => { S.vague = 0; S.tues = 0; S.survecues = 0; S.brules = 0; S.releves = 0; S.memoire = {}; S._sale = true; S.msg = $t("Compteurs (et mémoire de la horde) remis à zéro."); };

  // --- tick 1 fois/seconde : morts, explosions, hurleurs, vagues auto ---
  // ============ LANCE-FLAMMES : grande traînée de feu du canon jusqu'à la cible ============
  // Le jeu appelle sound.flameLoop(true, pos, id) à chaque jet : on y accroche notre traînée,
  // en plus du petit jet d'origine. Visuel seulement (les dégâts restent ceux du jeu).
  const JET = { vitesse: 24, dernier: new WeakMap(), patch: null };
  const jetFlamme = (g, u) => {
    const fx = g.fx; if (!fx?.glow?.spawn || !u?.pos) return;
    const now = performance.now();
    if (now - (JET.dernier.get(u) || 0) < 55) return;
    JET.dernier.set(u, now);
    const yaw = Number.isFinite(u.yaw) ? u.yaw : (u.mesh?.rotation?.y || 0);
    let dx = Math.sin(yaw), dz = Math.cos(yaw);
    const portee = Math.max(8, (u.w && u.w.range) || PORTEE_LF);
    let d = portee;
    const c = u.target?.pos;
    if (c && Number.isFinite(c.x)) {
      const tx = c.x - u.pos.x, tz = c.z - u.pos.z, D = Math.hypot(tx, tz);
      if (D > 0.5) { dx = tx / D; dz = tz / D; d = Math.min(portee, D + 0.6); }
    }
    const mx = u.pos.x + dx * 0.75, mz = u.pos.z + dz * 0.75, y0 = (u.prone ? 0.35 : u.ducked ? 0.8 : 1.15);
    const N = Math.max(8, Math.round(d * 1.1));
    for (let i = 0; i < N; i++) {
      const f = (i + Math.random()) / N;                         // 0 = canon, 1 = cible
      const ecart = 0.08 + f * 0.85;                             // le jet s'élargit en avançant
      const x = mx + dx * d * f + (Math.random() - 0.5) * ecart;
      const z = mz + dz * d * f + (Math.random() - 0.5) * ecart;
      const y = y0 - 0.45 * f * f + (Math.random() - 0.3) * ecart * 0.5;   // légère retombée du gel enflammé
      const chaud = f < 0.22;
      try {
        fx.glow.spawn({ x, y, z, vx: dx * JET.vitesse * (1 - f) * 0.45, vy: 0.3 + f * 1.4, vz: dz * JET.vitesse * (1 - f) * 0.45,
          life: 0.13 + 0.14 * f + Math.random() * 0.06, s0: 0.22 + 0.95 * f, s1: 0.55 + 1.7 * f, a: 0.95, drag: 2,
          c0: chaud ? [1, 0.95, 0.62] : [1, 0.6 + Math.random() * 0.1, 0.14], c1: [0.95, 0.2, 0.03], fadePow: 1.5 });
      } catch (_) { return; }
    }
    // embrasement au point d'impact + fumée noire
    const ex = mx + dx * d, ez = mz + dz * d;
    for (let k = 0; k < 3; k++) {
      try { fx.glow.spawn({ x: ex + (Math.random() - 0.5) * 1.4, y: 0.4 + Math.random() * 0.9, z: ez + (Math.random() - 0.5) * 1.4, vx: 0, vy: 1.6, vz: 0, life: 0.35 + Math.random() * 0.25, s0: 1, s1: 2.3, a: 0.9, c0: [1, 0.72, 0.22], c1: [0.8, 0.15, 0.02] }); } catch (_) {}
    }
    if (Math.random() < 0.45) { try { fx.soft?.spawn?.({ x: ex, y: 1.3, z: ez, vx: (Math.random() - 0.5) * 0.8, vy: 1.7, vz: (Math.random() - 0.5) * 0.8, life: 1.5, s0: 1.1, s1: 3.2, a: 0.32, c0: [0.13, 0.11, 0.1] }); } catch (_) {} }
  };
  const brancherJet = (g) => {
    const son = g?.sound;
    if (!son || typeof son.flameLoop !== "function" || son.flameLoop === JET.patch?.wrapper) return;
    const original = son.flameLoop;
    const wrapper = function (actif, pos, id, ...rest) {
      if (actif) {
        try {
          const gg = g0();
          const u = id && typeof id === "object" ? id : gg?.units?.find(x => x.id === id && x.alive);
          if (u && u.w && (u.w.cls === "flamer" || u.w.special === "flame")) jetFlamme(gg, u);
        } catch (_) {}
      }
      return original.call(this, actif, pos, id, ...rest);
    };
    try { son.flameLoop = wrapper; if (son.flameLoop === wrapper) JET.patch = { son, original, wrapper }; } catch (_) {}
  };
  const SONS_T = creerSonsTourelles({ ctx: audio, sortie: () => maitre, actif: () => S.sonsTourelles !== "non" });
  const TOURELLES = creerTourelles({ etourdir: (g, e, d) => { if (!e.alive || !e._zombie) return; e._zEtourdi = g.time + (BOSS.has(e._zombie) ? d * 0.3 : d); e.speed = 0; etourdis.add(e); }, sons: SONS_T, jeu: () => g0(), objet: objet3d, enService, sol, jet: (g, u) => jetFlamme(g, u) });
  const PORTAILS = creerPortails({ objet: objet3d, enService, infectes: vivants });
  const DETOURS = creerContournement(); window.__zombiesDetours = DETOURS.etat;
  window.__zombiesTourelles = TOURELLES.etat; window.__zombiesSonsT = SONS_T.etat;
  const debrancherJet = () => { const P = JET.patch; if (P && P.son.flameLoop === P.wrapper) P.son.flameLoop = P.original; JET.patch = null; };

  // ============ ÉVOLUTION (0.30) : rampants, bond des coureurs, mutations, apprentissage ============
  // --- souffles d'explosion récents (pour les rampants) ---
  const SOUFFLES = [];
  const evoSouffle = (x, z, p) => {
    const g = g0(); if (!g || !Number.isFinite(x) || !Number.isFinite(z)) return;
    SOUFFLES.push({ x, z, r: 5 + 3 * Math.max(0.5, Math.min(2, p ?? 1)), t: g.time });
    while (SOUFFLES.length > 20) SOUFFLES.shift();
  };
  const souffleRecent = (g, e) => SOUFFLES.some(s => g.time - s.t < 0.4 && Math.hypot(e.pos.x - s.x, e.pos.z - s.z) < s.r);

  // --- catégorie de ce qui a tué l'infecté (apprentissage) ---
  const estTourelle = (s) => !!s && !s.body && !s.isVehicle && (!!(s.def?.weapon || s.def?.gun || s.def?.turret) || /turret|gun|mortar|mg|tourelle|cannon/i.test(String(s.kind || s.name || "")));
  const categorie = (src) => {
    if (!src) return null;
    if (src.isVehicle) return "vehicules";
    if (src.body && src.side === "friendly") return "soldats";
    if (src.isAir || src.role === "air") return "aerien";
    if (src.side === "friendly" || src.kind || src.def) return "tourelles";
    return null;
  };
  const APPRIS = {
    tourelles: { nom: $t("vos tourelles"), effet: $t("plus de saboteurs et d'explosifs, une partie de la horde vise les tourelles"), poids: { saboteur: 3, explosif: 2, colosse: 1.5 } },
    soldats:   { nom: $t("vos tireurs"), effet: $t("plus de coureurs, de dérivants et d'infectés blindés"), poids: { coureur: 2, derive: 2, combinaison: 1.5 } },
    barbeles:  { nom: $t("les barbelés et clôtures"), effet: $t("les barbelés les blessent deux fois moins, plus de colosses et de briseurs"), poids: { colosse: 2, combinaison: 2 } },
    electrique:{ nom: $t("les clôtures électriques"), effet: $t("les décharges les blessent et les étourdissent moins"), poids: { combinaison: 2, colosse: 1 } },
    mine:      { nom: $t("les mines"), effet: $t("les mines leur font deux fois moins de dégâts"), poids: { coureur: 1.5, colosse: 1 } },
    vehicules: { nom: $t("vos véhicules"), effet: $t("plus d'explosifs et de colosses"), poids: { explosif: 2.5, colosse: 1.5 } },
  };

  // --- mutations (dès la vague 6, deux mutations dès la vague 15) ---
  const MUTATIONS = {
    enrages:   { nom: $t("Enragés"), effet: $t("vitesse +30 %") },
    carapace:  { nom: "Carapace", effet: $t("dégâts subis -30 %") },
    regen:     { nom: $t("Régénération"), effet: $t("regagnent 3 % de vie par seconde hors combat") },
    ignifuges: { nom: $t("Ignifugés"), effet: $t("le feu leur fait 70 % de dégâts en moins") },
    venimeux:  { nom: $t("Venimeux"), effet: $t("coups +30 % et infections plus graves") },
  };
  const MUT_MIN = 6, MUT_DOUBLE = 15;
  const aMut = (e, k) => !!e._zMut && e._zMut.includes(k);

  const evoVague = (g, lot, specs) => {
    const textes = [];
    // mutations
    if (S.mutations === "oui" && S.vague >= MUT_MIN) {
      const cles = Object.keys(MUTATIONS).sort(() => Math.random() - 0.5);
      lot._mutations = cles.slice(0, S.vague >= MUT_DOUBLE ? 2 : 1);
      textes.push($t("MUTATION : ") + lot._mutations.map(k => MUTATIONS[k].nom + " (" + MUTATIONS[k].effet + ")").join(" + "));
    }
    // apprentissage : la défense qui a le plus tué ces dernières vagues
    if (S.apprentissage === "oui") {
      const m = S.memoire || {}, tot = Object.values(m).reduce((a, b) => a + b, 0);
      const top = Object.entries(m).filter(([k]) => APPRIS[k]).sort((a, b) => b[1] - a[1])[0];
      if (top && tot >= 20 && top[1] / tot >= 0.4) {
        lot._appris = top[0];
        const A = APPRIS[top[0]], tp = Object.values(A.poids).reduce((a, b) => a + b, 0);
        for (const sp of specs) {
          if (sp.grand || Math.random() > 0.35) continue;
          let r = Math.random() * tp;
          for (const [k, p] of Object.entries(A.poids)) { r -= p; if (r < 0) { sp.cle = k; break; } }
        }
        textes.push($t("La horde a appris à se méfier de ") + A.nom + $t(" : ") + A.effet + ".");
      }
    }
    lot._tueurs = {};
    if (textes.length) {
      S.msg += " " + textes.join(" ");
      try { g.alert?.(textes.join(" "), "warn", 8); } catch (_) {}
    }
  };
  // fin de vague : la mémoire de la horde s'estompe de moitié puis retient les tués de la vague
  const evoFinVague = (lot) => {
    if (!lot || !lot._tueurs) return;
    const m = S.memoire || (S.memoire = {});
    for (const k of Object.keys(m)) { m[k] = Math.round(m[k] * 0.5); if (!m[k]) delete m[k]; }
    for (const [k, v] of Object.entries(lot._tueurs)) m[k] = (m[k] || 0) + v;
    S._sale = true;
  };

  const evoCreer = (g, e, lot) => {
    if (lot?._mutations) {
      e._zMut = lot._mutations;
      if (aMut(e, "enrages")) { e._zVitBase *= 1.3; e.speed = e._zVitBase; }
    }
    if (lot?._appris === "tourelles" && Math.random() < 0.4) e._zChasse = true;
  };

  // coefficient de dégâts subis (mutations, apprentissage) ; note aussi la cause des dégâts
  const evoCoeff = (g, e, src) => {
    let k = 1;
    const cat = src ? categorie(src) : (e._zPar || null);
    e._zTueur = cat; e._zPar = null; e._zCoupT = g.time;
    if (aMut(e, "carapace")) k *= 0.7;
    if (aMut(e, "ignifuges") && (src?.w?.cls === "flamer" || src?._zTenue === "lanceflammes" || src?._zRecrue === "lanceflammes")) k *= 0.3;
    const ap = e._lotVague?._appris;
    if (ap && cat === ap && (ap === "barbeles" || ap === "electrique" || ap === "mine")) k *= 0.5;
    return k;
  };

  // un coup mortel peut laisser l'infecté en rampant (jambes arrachées) au lieu de le tuer
  const evoRampant = (g, e, degats, opts, src) => {
    if (S.rampants !== "oui" || e._zRampant || BOSS.has(e._zombie) || e._zombie === "explosif" || !e.alive) return false;
    if (e.hp - degats > 0) return false;
    const gros = degats >= 0.5 * (e.maxHp || 1), jambe = opts?.zone === "leg", souffle = souffleRecent(g, e);
    const chance = souffle ? 0.6 : jambe ? 0.45 : gros ? 0.3 : 0;
    if (Math.random() >= chance) return false;
    e._zRampant = true;
    e.hp = Math.max(8, Math.round((e.maxHp || 40) * 0.3));
    e._zVitBase *= 0.3; e.speed = e._zVitBase;
    e._zMeleeAt = g.time + 1.2; e._zBond = null;
    try { g.fx?.decal?.(e.pos.x, e.pos.z, "blood", 1.2); } catch (_) {}
    try { if (S.gore === "oui" && e._zm) { const dr = dirCoup(e, src); if (e._zm.os) { const l = SQ.morceauxLibres(e._zm.os); if (souffle && Math.random() < 0.35 && l.includes("bas")) couperOs(g, e, "bas", dr, 7); else { const c = Math.random() < 0.5 ? ["G", "D"] : ["D", "G"]; let f = 0; for (const x of c) { if (f && Math.random() > (souffle ? 0.75 : 0.35)) break; const n = (Math.random() < 0.5 ? "tibia" : "jambe") + x; if (l.includes(n)) { couperOs(g, e, n, dr, souffle ? 7 : 4.5); f++; } } } }
      else for (const n of ["jambeG", "jambeD"]) if (Math.random() < 0.85 || n === "jambeG") couperZ(g, e, n, dr, souffle ? 7 : 4.5); } } catch (err) { console.warn("[zombies] démembrement", err); }
    if (g.time - (S._alerteRamp || -99) > 20) { S._alerteRamp = g.time; try { g.alert?.($t("Des infectés mutilés rampent encore : achevez-les !"), "warn", 3); } catch (_) {} }
    return true;
  };

  // pose : rampant (couché, bras qui tirent le corps) et saut (arc) ; renvoie true si la démarche normale est remplacée
  const evoPose = (e) => {
    const b = e.body; if (!b || !b.upper) return false;
    const g = g0();
    if (e._zBond) {
      const B = e._zBond, k = g ? (g.time - B.t0) / B.dur : 1;
      if (k >= 1 || !g) { finirBond(g, e); }
      else {
        const prep = 0.18, s = Math.max(0, (k - prep) / (1 - prep));
        if (k < prep) { b.upper.rotation.x = 1.15; if (b.position) b.position.y = -0.12; }
        else {
          e.pos.x = B.x0 + (B.x1 - B.x0) * s; e.pos.z = B.z0 + (B.z1 - B.z0) * s;
          if (b.position) b.position.y = 4 * B.h * s * (1 - s);
          b.upper.rotation.x = 1.0;
          if (b.legL) b.legL.rotation.x = -0.9; if (b.legR) b.legR.rotation.x = -0.6;
        }
        if (e._zm) { e._zm.brasG.rotation.x = -2.9; e._zm.brasD.rotation.x = -2.9; }
        return true;
      }
    }
    if (e._zRampant) {
      const T = (g?.time || performance.now() / 1000) + (e._zph || 0);
      b.upper.position.y = 0.16;
      b.upper.rotation.x = 1.42 + 0.05 * Math.sin(T * 3.1);
      b.upper.rotation.z = 0.12 * Math.sin(T * 1.6);
      b.upper.rotation.y = 0;
      if (b.legL) b.legL.visible = false; if (b.legR) b.legR.visible = false;
      if (e._zm) {
        const v = e.speed > 0.05 ? 1 : 0.3;
        e._zm.brasG.rotation.x = -2.75 + 0.55 * v * Math.sin(T * 3.4);
        e._zm.brasD.rotation.x = -2.75 - 0.55 * v * Math.sin(T * 3.4);
        e._zm.brasG.rotation.z = 0.25; e._zm.brasD.rotation.z = -0.25;
      }
      return true;
    }
    return false;
  };

  // --- bond des coureurs ---
  const ligneLibre = (g, x0, z0, x1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.ceil(d / 0.6));
    try { for (let i = 1; i <= n; i++) { const k = i / n; if (g.nav.at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k) !== 0) return false; } } catch (_) { return false; }
    return true;
  };
  const tenterBond = (g, e) => {
    if (S.bond !== "oui" || e._zRampant || e._zBond || (e._zombie !== "coureur" && e._zombie !== "derive")) return;
    if (g.time < (e._zBondAt || 0) || g.time < (e._zEtourdi || 0) || e._zBarb) return;
    const c = cibleProche(g, e, 7.5, false);
    const u = c?.unite;
    if (!u || c.distance < 3 || !accessible(g, e, u)) return;
    const dx = u.pos.x - e.pos.x, dz = u.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
    const x1 = u.pos.x - dx / d * 1.0, z1 = u.pos.z - dz / d * 1.0;
    if (!ligneLibre(g, e.pos.x, e.pos.z, x1, z1)) { e._zBondAt = g.time + 2; return; }
    e._zBondAt = g.time + 7 + Math.random() * 4;
    e._zBond = { x0: e.pos.x, z0: e.pos.z, x1, z1, t0: g.time, dur: 0.55 + d * 0.04, h: 0.6 + d * 0.06, cible: u, vit: e.speed };
    e.speed = 0.01; e.path = null; e._pq = null;
    e.yaw = Math.atan2(dx, dz);
    emettre(g, e, e._zombie);
  };
  function finirBond(g, e) {
    const B = e._zBond; if (!B) return;
    e._zBond = null;
    e.pos.x = B.x1; e.pos.z = B.z1; e.path = null; e._pq = null; e._stk = null;
    e.speed = e._zRampant ? e._zVitBase : (B.vit > 0.05 ? B.vit : e._zVitBase);
    try { if (e.body?.position) e.body.position.y = 0; } catch (_) {}
    if (!g || !e.alive) return;
    const u = B.cible, t = TYPES[e._zombie];
    if (u && u.alive && Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z) < 2.3 && typeof u.damage === "function") {
      try { u.damage((t?.degats || 7) * 1.6 * (u._zTenue === "emeute" ? 0.6 : 1), e, g, { zone: "torso" }); } catch (_) {}
      if (DEGRE_SOURCE[e._zombie]) infecter(u, g, DEGRE_SOURCE[e._zombie]);
      appliquerRalentissement(u, g, "bond", 1.5, 0.3);
      e._zTouche = g.time; e._zMeleeAt = g.time + (t?.delai || 1);
      try { g.fx?.impact?.(u.pos.x, 1, u.pos.z, "flesh"); } catch (_) {}
    }
  }

  // appelé chaque seconde pour chaque infecté vivant
  const evoTick = (g, e) => {
    if (e._zBond && g.time - e._zBond.t0 > e._zBond.dur + 0.6) finirBond(g, e);   // unité hors écran : le saut se termine quand même
    tenterBond(g, e);
    if (aMut(e, "regen") && e.hp < e.maxHp && g.time - (e._zCoupT || -99) > 3) {
      e.hp = Math.min(e.maxHp, e.hp + 0.03 * e.maxHp);
      if (Math.random() < 0.3) try { g.fx?.glow?.spawn({ x: e.pos.x, y: 1.2, z: e.pos.z, vx: 0, vy: 0.5, vz: 0, life: 0.7, s0: 0.5, s1: 0.2, a: 0.7, c0: [0.3, 1, 0.3] }); } catch (_) {}
    }
  };
  const evoMort = (e) => {
    const lot = e._lotVague, cat = e._zTueur;
    if (lot?._tueurs && cat) lot._tueurs[cat] = (lot._tueurs[cat] || 0) + (cat === "soldats" ? 0.5 : 1); // les soldats comptent à moitié : la horde apprend surtout à craindre les défenses
  };
  const evoDegatsContact = (e) => (e._zRampant ? 0.6 : 1) * (aMut(e, "venimeux") ? 1.3 : 1);
  const evoDegre = (e, d) => aMut(e, "venimeux") && d < 3 ? d + 1 : d;
  const evoTexte = () => {
    const l = vagueEnCours; if (!l) return "";
    let t = "";
    if (l._mutations) t += $t(" · mutation : ") + l._mutations.map(k => MUTATIONS[k].nom).join(" + ");
    if (l._appris) t += $t(" · adaptée à ") + APPRIS[l._appris].nom;
    return t;
  };

  // ============ PROGRESSION PAR PARTIE (0.32.1) ============
  // Numéro de vague et compteurs gardés pour chaque partie (graine de la campagne + camp) : on les retrouve
  // après un rechargement de la page ou un chargement de sauvegarde.
  const CLE_PROG = "mickael.zombies.progression";
  const CHAMPS_PROG = ["vague", "tues", "survecues", "brules", "releves"];
  const clePartie = (g) => {
    const seed = g.campaign?.seed, site = g.site?.id || g.site?.name;
    return seed != null && site ? seed + "|" + site : null;
  };
  const lireProg = () => { try { return JSON.parse(localStorage.getItem(CLE_PROG) || "{}") || {}; } catch (_) { return {}; } };
  const ecrireProg = () => {
    if (!S._partie) return;
    try {
      const t = lireProg();
      t[S._partie] = Object.fromEntries(CHAMPS_PROG.map(k => [k, S[k] || 0]).concat([["maj", Date.now()]]));
      const cles = Object.keys(t).sort((a, b) => (t[b].maj || 0) - (t[a].maj || 0));
      for (const k of cles.slice(30)) delete t[k];   // 30 parties au plus
      localStorage.setItem(CLE_PROG, JSON.stringify(t));
    } catch (_) {}
  };
  const suivrePartie = (g) => {
    const cle = clePartie(g);
    if (!cle || cle === S._partie) return;
    if (S._partie) ecrireProg();                      // on quitte une partie : on garde ses compteurs
    S._partie = cle;
    const p = lireProg()[cle];
    for (const k of CHAMPS_PROG) S[k] = p && Number.isFinite(+p[k]) ? Math.max(0, Math.floor(+p[k])) : 0;
    if (p && S.vague > 0) S.msg = $t("Partie reprise : vague ") + S.vague + " (" + S.tues + $t(" infectés tués).");
    S._progSig = CHAMPS_PROG.map(k => S[k]).join(",");
  };
  const tick = () => {
    const g = g0(); if (!g || !g.enemies) return;
    if (!S._pret) { S._pret = true; S.derniere = g.time; }
    suivrePartie(g);
    try { brancherRagdoll(g); } catch (_) {}
    try { const dtc = Math.max(0, Math.min(5, g.time - (S._cmT ?? g.time))); S._cmT = g.time; if (dtc > 0) gererCasernes(g, dtc); } catch (err) { if (!S._errCM2) { S._errCM2 = 1; console.warn("[zombies] caserne militaire", err); } }
    { const sig = CHAMPS_PROG.map(k => S[k]).join(","); if (sig !== S._progSig) { S._progSig = sig; ecrireProg(); } }
    restaurerRalentis(g);
    brancherJet(g);
    gererInfection(g);
    gererBarbeles(g);
    try { gererBatiments(g); } catch (err) { console.warn("[zombies] bâtiments", err); }
    try { gererHopital(g); } catch (err) { console.warn("[zombies] hôpital", err); }
    try { gererCadavres(g); } catch (err) { console.warn("[zombies] cadavres", err); }
    try { gererClotures(g); } catch (err) { console.warn("[zombies] clôtures", err); }
    try { gyrophares(g); } catch (_) {}
    try { effetsTours(g); } catch (err) { console.warn("[zombies] tours", err); }
    try { gererLargage(g); } catch (err) { console.warn("[zombies] largage", err); }
    try { convertirRecrues(g); habiller(g); bonusTenues(g); } catch (err) { console.warn("[zombies] tenues", err); }
    S.bruits = S.bruits.filter(b => b.until > g.time);
    for (const z of vivants) cacherBrasJeu(z);
    for (const c of g.corpses || []) if (c && c._zombie) cacherBrasJeu(c);
    if (ag("agReperage") && vivants.size) {
      for (const v of g.units || []) {   // véhicule qui roule : bruit de moteur (déplacement mesuré d'une seconde à l'autre)
        if (!v.isVehicle || v.side !== "friendly" || !v.alive || !v.pos) continue;
        const p = v._zDernierePos;
        if (p && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > 1.5) noter(v.pos.x, v.pos.z, 55);
        v._zDernierePos = { x: v.pos.x, z: v.pos.z };
      }
      if (projecteurAllume(g)) for (const st of g.fob?.structures || []) if (st.kind === KT && enService(st)) { const q = positionStructure(st); if (q) noter(q.x, q.z, 50); }
    }
    // horde surprise : une petite horde surgit hors des vagues, sans alerte
    if (ag("agHorde") && S.vague >= 1 && !S.arretVagues && S.auto !== "non") {
      if (!S._hordeAt) S._hordeAt = g.time + 240 + Math.random() * 240;
      else if (g.time >= S._hordeAt && !file.length && vivants.size < MAX_VIVANTS - 20) {
        S._hordeAt = g.time + 240 + Math.random() * 240;
        const a = ancre(g);
        if (a) {
          const cap = Math.random() * Math.PI * 2, nb = 8 + 2 * Math.min(S.vague, 8);
          for (let i = 0; i < nb; i++) file.push({ cle: Math.random() < 0.45 ? "coureur" : "marcheur", lot: null, dist: [38, 52], ancre: a, cap, centre: null });
          S.msg = $t("Des infectés surgissent sans prévenir !");
        }
      }
    }
    gererZonesAcide(g);
    if (S._sale && ++S._nSave >= 10) { S._nSave = 0; S._sale = false; sauver(); }
    gererPieges(g);
    lancerBreach(g);
    for (const e of [...vivants]) {
      if (e.alive) {
        capaciteSpeciale(g, e);
        if (!e.alive) continue;
        try { evoTick(g, e); } catch (err) { console.warn("[zombies] évolution", err); }
        if (e._zHowlUntil && g.time < e._zHowlUntil) {
          try { g.fx?.glow?.spawn({ x: e.pos.x, y: 1.2, z: e.pos.z, vx: 0, vy: 0, vz: 0, life: 0.9, s0: 1.1, s1: 0.55, a: 0.8, c0: [1, 0.82, 0.25] }); } catch (_) {}
        }
        if (!S.arretVagues && e._zombie === "hurleur" && g.time - e._hurlerT > 14 && vivants.size < MAX_VIVANTS) {
          e._hurlerT = g.time; e._zHowlUntil = g.time + 9; crierHurleur();
          try { g.alert?.($t("Le Hurleur crie : ses renforts arrivent, il est vulnérable !"), "warn", 3); } catch (_) {}
          let renforts = 0;
          for (let i = 0; i < 3 && vivants.size < MAX_VIVANTS; i++) {
            const a = Math.random() * Math.PI * 2;
            const p = g.nav.nearestFree(e.pos.x + Math.cos(a) * 4, e.pos.z + Math.sin(a) * 4, 6);
            if (p) try { const q = Array.isArray(p) ? { x: g.nav.minX + p[0] + 0.5, z: g.nav.minZ + p[1] + 0.5 } : p; if (creer(g, q.x, q.z, "coureur", e._lotVague)) renforts++; } catch (_) {}
          }
          if (renforts) try { g.invalidateTargets?.(); } catch (_) {}
          S.msg = $t("Un Hurleur appelle des renforts !");
        }
        continue;
      }
      if (e._silence) { vivants.delete(e); continue; }
      if (e._zombie === "explosif" && !e._zombieExplose) {
        if (!e._zDetonneAt) avertirExplosif(g, e, e._zDetonneCentre || e.pos);
        if (g.time < e._zDetonneAt) {
          const c = e._zDetonneCentre || e.pos;
          try { g.fx?.glow?.spawn({ x: c.x, y: 0.35, z: c.z, vx: 0, vy: 0, vz: 0, life: 1.05, s0: 2.2, s1: 0.8, a: 0.9, c0: [1, 0.18, 0.05] }); } catch (_) {}
          continue;
        }
        detonnerExplosif(g, e);
      }
      try { noterCadavre(g, e); } catch (err) { console.warn("[zombies] cadavre", err); }
      try { evoMort(e); } catch (_) {}
      vivants.delete(e);
      if (S.bilan) S.bilan.types[e._zombie] = (S.bilan.types[e._zombie] || 0) + 1;
      if (e._zombieExplose && !e.alive) { S.tues++; S.tuesTotal++; S._sale = true; butin(g, e); continue; }
      S.tues++; S.tuesTotal++; S._sale = true; butin(g, e);
      if (Math.random() < 0.3) emettre(g, e, "mort");
    }
    // une vague est survécue quand tous ses infectés sont morts
    if (vagueEnCours && vagueEnCours.size > 0 && !(vagueEnCours._attente > 0)) {
      let reste = false; for (const e of vagueEnCours) if (e.alive || (e._zombie === "explosif" && e._zDetonneAt && !e._zombieExplose)) { reste = true; break; }
      if (!reste) { S.survecues++;
        let prime = 0;
        if (S.butin === "oui" && g.fob) { prime = Math.round((4 + 2 * S.vague) * (vagueEnCours?._theme ? 1.25 : 1) * (vagueEnCours?._sanglante ? 2 : 1)); g.fob.supply = (g.fob.supply || 0) + prime; S.butinTotal += prime; }
        S.msg = $t("Vague ") + S.vague + $t(" survécue !") + (prime ? $t(" Prime : +") + prime + $t(" ravitaillements.") : "");
        if (S.bilan) {
          const b = S.bilan, dur = Math.round(g.time - b.t0), noms = { marcheur: $t("marcheurs"), coureur: $t("coureurs"), saboteur: "saboteurs", combinaison: $t("combinaisons"), derive: $t("dérivés"), hurleur: $t("hurleurs"), explosif: $t("explosifs"), cracheur: $t("cracheurs"), colosse: $t("colosses"), boss: "titan", reine: "reine", mastodonte: "mastodonte", porteur: "porteur" };
          const det = Object.entries(b.types).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => v + " " + (noms[k] || k)).join(", ");
          const bilan = $t("Bilan vague ") + S.vague + $t(" : ") + Math.floor(dur / 60) + " min " + (dur % 60) + " s, " + (S.tues - b.tuesAvant) + $t(" tués") + (det ? " (" + det + ")" : "") + ", " + b.perdus + $t(" bâtiment(s) perdu(s)") + (b.infectes ? ", " + b.infectes + $t(" allié(s) infecté(s)") : "") + (b.perdus === 0 && !b.infectes ? $t(" — vague parfaite !") : "") + ".";
          S.msg = bilan + (prime ? $t(" Prime +") + prime + "." : "");
          try { g.alert?.(bilan, "warn", 8); } catch (_) {}
          S.bilan = null;
        }
        try { evoFinVague(vagueEnCours); } catch (_) {}
        if (S.survecues > S.record) { S.record = S.survecues; sauver(); } vagueEnCours = null; }
    }
    // vagues automatiques
    if (S.auto === "intervalle" && g.time - S.derniere > delaiVagues()) vague(false);
    if (S.auto === "nuit") {
      const n = nuit();
      if (n && !S.nuitAvant) { try { g.alert && g.alert($t("La nuit tombe... les infectés rôdent."), "warn", 5); } catch (_) {} S.derniere = g.time - delaiVagues() + 20; }
      if (n && g.time - S.derniere > delaiVagues()) vague(false);
      S.nuitAvant = n;
    }
    majBadge();
    if (p.style.display !== "none") maj();
  };


  // ============ SIRÈNE D'ALERTE ============
  // Sans sirène construite, les hordes arrivent sans prévenir (pas d'alerte, pas de compteur).
  // Avec une sirène : elle sonne (vrai enregistrement du signal national d'alerte, BigSoundBank, CC0),
  // ses gyrophares clignotent et l'alerte indique d'où vient la horde.
  const sireneActive = (g) => (g?.fob?.structures || []).some(st => st.kind === KS && st.built && st.alive && !st.wrecked && !st.removed);
  let audioSirene = null;
  const jouerSirene = (g) => {
    S._sireneJusqua = g.time + 44;
    if (S.sons !== "oui" || S.sonSirene !== "oui") return;
    try {
      if (!audioSirene) { audioSirene = new Audio(new URL("sons/sirene-alerte.mp3?v=0.29.0", import.meta.url).href); audioSirene.preload = "auto"; }
      audioSirene.volume = Math.min(1, 0.75 * (+S.volume || 100) / 100);
      if (audioSirene.paused || audioSirene.ended) { audioSirene.currentTime = 0; const l = audioSirene.play(); if (l?.catch) l.catch(() => {}); }
    } catch (_) {}
  };
  const arreterSirene = () => { try { if (audioSirene) { audioSirene.pause(); audioSirene.currentTime = 0; } } catch (_) {} };
  const annoncer = (g, texte, duree = 6) => {
    if (!sireneActive(g)) return false;
    jouerSirene(g);
    try { g.alert?.("📢 " + texte, "warn", duree); } catch (_) {}
    return true;
  };
  const gyrophares = (g) => {
    if (!(g.time < (S._sireneJusqua || 0))) return;
    for (const st of g.fob?.structures || []) {
      if (st.kind !== KS || !st.built || !st.alive || st.wrecked) continue;
      const a = g.time * 4;
      try { g.fx?.glow?.spawn({ x: st.x + Math.cos(a) * 0.25, y: sol(g, st.x, st.z) + 7.6, z: st.z + Math.sin(a) * 0.25, vx: 0, vy: 0, vz: 0, life: 0.35, s0: 1.4, s1: 0.5, a: 1, c0: [1, 0.55, 0.1] }); } catch (_) {}
    }
  };
  // ============ CASERNE MILITAIRE (0.34) : soldats de base du jeu, ligne de recrutement façon Motor Pool ============
  const KM = "mickael.zombies:caserne_militaire";
  const SOLDATS = {
    rifleman: { nom: $t("Fusilier"), groupe: "infanterie", cout: 15, duree: 20, desc: $t("Soldat polyvalent au fusil d'assaut : tient une position et suit l'escouade.") },
    gunner:   { nom: $t("Mitrailleur"), groupe: "infanterie", cout: 25, duree: 30, desc: $t("Mitrailleuse : tir de suppression, idéal pour faucher les hordes.") },
    recon:    { nom: $t("Éclaireur"), groupe: "infanterie", cout: 25, duree: 30, desc: $t("Fusil de précision : longue portée, repère les menaces de loin.") },
    medic:    { nom: $t("Infirmier"), groupe: "soutien", cout: 20, duree: 25, desc: $t("Pistolet-mitrailleur : soigne et relève les blessés de l'escouade.") },
    engineer: { nom: $t("Ingénieur"), groupe: "soutien", cout: 20, duree: 25, desc: $t("Fusil à pompe : construit et répare. Près de la caserne, il divise par deux le temps de formation.") },
    leader:   { nom: $t("Chef d'escouade"), groupe: "commandement", cout: 30, duree: 35, desc: $t("Fusil d'assaut, grade caporal : mène et motive l'escouade.") },
    antichar: { nom: $t("Antichar"), groupe: "appui", role: "rifleman", arme: "rpg", cout: 40, duree: 40, desc: $t("Lance-roquettes : 4 roquettes réservées aux gros infectés (Colosse, Mastodonte, Reine, Titan), dégâts triplés sur eux. Contre les autres, il tire au pistolet pour économiser ses roquettes. Il recharge une roquette toutes les 20 s près d'une caserne militaire.") },
  };
  const roleDe = (t) => SOLDATS[t]?.role || t;
  const GROS = new Set(["colosse", "mastodonte", "reine", "boss"]);
  const estAntichar = (u) => !!u && u.recruitedVia === "caserne" && u.weaponKey === "rpg";
  const GROUPES_CM = { infanterie: $t("Infanterie"), appui: $t("Appui lourd"), soutien: $t("Soutien"), commandement: $t("Commandement") };
  const ARMES_FR = { rifle: $t("Fusil d'assaut"), mg: $t("Mitrailleuse"), smg: $t("Pistolet-mitrailleur"), shotgun: $t("Fusil à pompe"), marksman: $t("Fusil de précision"), rpg: $t("Lance-roquettes"), sidearm: $t("Pistolet") };
  const MAX_PAR_CASERNE = 6;
  const MAX_FILE = 5;   // soldats en attente derrière celui en formation
  // tables du jeu (trouvées par leur forme, les noms changent à chaque version du jeu)
  const JEU = { roles: null, armes: null, generer: null, three: null, pret: false };
  const chargerJeu = async () => {
    if (JEU.pret) return; JEU.pret = true;
    try {
      const url = performance.getEntriesByType("resource").map(r => r.name).find(n => /\/assets\/boot-[^/]+\.js/.test(n));
      if (url) {
        const M = await import(url);
        for (const v of Object.values(M)) {
          if (!v) continue;
          if (typeof v === "object" && v.rifleman?.label && v.gunner?.weapon) JEU.roles = v;
          else if (typeof v === "object" && v.rifle?.dmg != null && v.mg?.dmg != null && v.shotgun) JEU.armes = v;
          else if (typeof v === "function" && !JEU.generer) { const s = Function.prototype.toString.call(v); if (s.includes("recruit:") && s.includes('"Pvt."') && s.length < 900) JEU.generer = v; }
        }
      }
    } catch (err) { console.warn("[zombies] caserne : tables du jeu", err); }
    try {
      const url = performance.getEntriesByType("resource").map(r => r.name).find(n => /\/assets\/three-[^/]+\.js/.test(n));
      if (url) {
        const M = await import(url);
        for (const v of Object.values(M)) {
          if (typeof v !== "function" || !v.prototype) continue;
          const p = v.prototype;
          if (typeof p.setSize === "function" && typeof p.dispose === "function" && !p.render && !JEU.RT) { try { const o = new v(1, 1); if (o.isWebGLRenderTarget) JEU.RT = v; o.dispose?.(); } catch (_) {} }
          else if (typeof p.setFocalLength === "function" && !JEU.Cam) { try { if (new v(30, 1, 0.1, 10).isPerspectiveCamera) JEU.Cam = v; } catch (_) {} }
          else if (typeof p.setFromObject === "function" && typeof p.getSize === "function" && !JEU.Box) { try { if (new v().isBox3) JEU.Box = v; } catch (_) {} }
        }
      }
    } catch (err) { console.warn("[zombies] caserne : aperçu 3D", err); }
  };
  const armeDe = (role) => SOLDATS[role]?.arme || JEU.roles?.[role]?.weapon || { rifleman: "rifle", gunner: "mg", recon: "marksman", medic: "smg", engineer: "shotgun", leader: "rifle" }[role];
  const dpsArme = (w) => { const a = JEU.armes?.[w]; if (!a) return 0; const b = a.burst || 1, cyc = b * (a.cd || 0.1) + (a.burstGap || 0); return a.dmg * b / Math.max(0.1, cyc); };
  const casernes = (g) => (g.fob?.structures || []).filter(st => st.kind === KM && st.built && st.alive !== false && !st.wrecked && !st.removed);
  const soldatsCaserne = (g) => [...(g.squad || []), ...(g.units || [])].filter((u, i, a) => a.indexOf(u) === i && u.recruitedVia === "caserne" && !u.dead && u.alive !== false);
  const enCours = (st) => (st._zForm ? 1 : 0) + (st._zFile?.length || 0);
  const placesLibres = (g) => casernes(g).length * MAX_PAR_CASERNE - soldatsCaserne(g).length - casernes(g).reduce((n, st) => n + enCours(st), 0);
  // pourquoi ne peut-on pas former ce soldat ici ? (null = possible)
  const blocageCM = (g, st, type) => {
    if (!st || !casernes(g).includes(st)) return $t("Cette caserne n'existe plus");
    if ((st._zFile?.length || 0) >= MAX_FILE) return $t("File d'attente pleine (") + MAX_FILE + $t(" soldats en attente)");
    if (placesLibres(g) <= 0) return $t("Effectif complet : ") + MAX_PAR_CASERNE + $t(" soldats par caserne");
    const c = SOLDATS[type]?.cout || 0;
    if ((g.fob?.supply || 0) < c) return $t("Il faut ") + c + $t(" de ravitaillement (") + Math.floor(g.fob?.supply || 0) + $t(" disponible)");
    return null;
  };
  const ingenieurProche = (g, st) => (g.units || []).some(u => u.alive && u.side === "friendly" && u.role === "engineer" && !u.mounted && Math.hypot(u.pos.x - st.x, u.pos.z - st.z) < 14);
  const lancerFormation = (g, st, type) => {
    const b = blocageCM(g, st, type); if (b) { try { g.alert?.(b, "info", 2.5); } catch (_) {} return false; }
    const T = SOLDATS[type];
    g.fob.supply -= T.cout;                                    // payé à l'inscription, rendu si on annule
    if (!st._zForm) st._zForm = { type, reste: T.duree, total: T.duree, cout: T.cout };
    else (st._zFile ||= []).push({ type, cout: T.cout });     // file d'attente : formé automatiquement ensuite
    try { g.sound?.click?.(); } catch (_) {}
    return true;
  };
  const suivantFile = (st) => {
    const n = st._zFile?.shift();
    st._zForm = n ? { type: n.type, reste: SOLDATS[n.type].duree, total: SOLDATS[n.type].duree, cout: n.cout } : null;
  };
  const annulerFormation = (g, st) => {
    if (!st?._zForm) return;
    g.fob.supply = (g.fob.supply || 0) + st._zForm.cout;   // tout le ravitaillement est rendu, comme au Motor Pool
    suivantFile(st);
  };
  const retirerDeFile = (g, st, i) => {
    const n = st?._zFile?.[i]; if (!n) return;
    st._zFile.splice(i, 1); g.fob.supply = (g.fob.supply || 0) + n.cout;
  };
  const sortirSoldat = (g, st, type) => {
    const y = st.yaw || 0, lx = -1.2 + (Math.random() - 0.5) * 1.0, lz = 5.6;
    const ex = st.x + lx * Math.cos(y) + lz * Math.sin(y), ez = st.z - lx * Math.sin(y) + lz * Math.cos(y);
    let q = null; try { q = g.nav.nearestFree(ex, ez, 8); } catch (_) {}
    const p = q ? (Array.isArray(q) ? { x: g.nav.minX + q[0] + 0.5, z: g.nav.minZ + q[1] + 0.5 } : q) : { x: ex, z: ez };
    let data = null;
    try { if (JEU.generer) data = JEU.generer(`${g.campaign?.seed ?? 0}:caserne:${g.time.toFixed(2)}:${Math.random()}`, roleDe(type), new Set((g.squad || []).map(u => u.name))); } catch (_) { data = null; }
    if (!data) data = { name: SOLDATS[type].nom + " " + PRENOMS[Math.floor(Math.random() * PRENOMS.length)], role: roleDe(type), rank: type === "leader" ? "Cpl." : "Pvt." };
    data = { ...data, role: roleDe(type), weapon: armeDe(type), recruitedVia: "caserne", history: (data.history ? data.history + " " : "") + $t("Formé à la caserne militaire du camp.") };
    const u = deployerDropnaut(g, data, p.x, p.z);
    if (!u) { try { g.alert?.($t("Le jeu a refusé ce soldat (effectif maximum atteint ?)"), "warn", 3); } catch (_) {} return null; }
    u.recruitedVia = "caserne";
    try { g.invalidateTargets?.(); } catch (_) {}
    S.msg = u.name + " (" + SOLDATS[type].nom.toLowerCase() + $t(") sort de la caserne militaire.");
    try { g.alert?.(S.msg, "info", 4); } catch (_) {}
    return u;
  };
  // antichar : garde ses roquettes pour les gros infectés, tire au pistolet sur les autres
  const gererAntichars = (g, dt) => {
    const pistolet = JEU.armes?.sidearm; if (!pistolet) return;
    for (const u of g.squad || []) {
      if (!estAntichar(u) || u.dead || u.alive === false || u.extracted || u.mounted) continue;
      const a = u.ensureAmmo?.() || u.ammo; const roq = a ? (a.rounds || 0) + (a.mags || 0) : 0;
      // réapprovisionnement lent près d'une caserne militaire
      if (a && roq < 4 && casernes(g).some(st => Math.hypot(st.x - u.pos.x, st.z - u.pos.z) < 14)) {
        u._zRoq = (u._zRoq || 0) + dt;
        if (u._zRoq >= 20) { u._zRoq = 0; if ((a.rounds || 0) < 1) a.rounds = 1; else a.mags = (a.mags || 0) + 1; }
      } else u._zRoq = 0;
      const portee = (u.primary?.range || 40) + 2;
      let gros = null, dmin = 1e9;
      for (const z of vivants) {
        if (!z.alive || !GROS.has(z._zombie)) continue;
        const d = Math.hypot(z.pos.x - u.pos.x, z.pos.z - u.pos.z);
        if (d < dmin && d <= portee && d >= 5) { dmin = d; gros = z; }
      }
      const reste = a ? (a.rounds || 0) + (a.mags || 0) : 0;
      if (gros && reste > 0) {
        if (u.sidearm) { u.sidearm = false; u.w = u.primary; u.burstLeft = u.w.burst; if (a && (a.rounds || 0) <= 0 && a.mags > 0) { a.mags--; a.rounds = 1; } }
        u.target = gros;
      } else if (!u.sidearm) {
        u.sidearm = true; u.w = pistolet; u.burstLeft = pistolet.burst || 1; u.cool = Math.max(u.cool || 0, 0.4);
        if (u.target && GROS.has(u.target._zombie) && !gros) u.target = null;
      }
    }
  };
  // progression des formations (appelée chaque seconde)
  const gererCasernes = (g, dt) => {
    try { gererAntichars(g, dt); } catch (err) { if (!S._errAT) { S._errAT = 1; console.warn("[zombies] antichar", err); } }
    for (const st of casernes(g)) {
      const F = st._zForm; if (!F) continue;
      F.reste -= dt * (ingenieurProche(g, st) ? 2 : 1);
      if (F.reste <= 0) { suivantFile(st); sortirSoldat(g, st, F.type); }
    }
  };

  // --- aperçu 3D (même principe que le Motor Pool : rendu du vrai soldat du jeu dans une image) ---
  const AP = { cache: new Map(), scene: null, cam: null, rts: new Map() };
  const soldatApercu = (g, type) => {
    if (AP.cache.has(type)) return AP.cache.get(type);
    const U = classeSoldat(g); if (!U || !AP.scene) return null;
    let u = null;
    try { u = new U(AP.scene, { name: $t("Aperçu"), role: roleDe(type), weapon: armeDe(type), x: 0, z: 0, mode: "auto" }, "friendly"); } catch (err) { console.warn("[zombies] aperçu soldat", err); return null; }
    try { AP.scene.remove(u.ring); } catch (_) {}
    const m = u.mesh; if (!m) return null;
    AP.scene.remove(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0);
    // cadrage d'après la taille réelle du soldat (comme le Motor Pool pour les véhicules)
    let cad = { taille: 1.9, cy: 0.8 };
    try { m.updateMatrixWorld(true); const bb = new JEU.Box().setFromObject(m); const t = bb.getSize(new (g.sun.position.constructor)()); if (t.y > 0.3) cad = { taille: t.y * 1.15, cy: (bb.min.y + bb.max.y) * 0.47 }; } catch (_) {}
    const o = { m, ...cad };
    AP.cache.set(type, o); return o;
  };
  const preparerScene = (g) => {
    if (AP.scene) return true;
    const S0 = g.scene?.constructor, sun = g.sun;
    if (!S0 || !JEU.Cam || !JEU.Box || !sun) return false;
    AP.scene = new S0();
    const amb = g.scene.children.find(o => o.isHemisphereLight || o.isAmbientLight);
    // éclairage fixe (le même de jour comme de nuit)
    if (amb) { const a = amb.clone(); a.intensity = 2.2; a.color?.setHex?.(0xe8eef4); a.groundColor?.setHex?.(0x4a4238); AP.scene.add(a); }
    const d1 = sun.clone(); d1.intensity = 2.6; d1.color.setHex(0xfff1d8); d1.position.set(3, 6, 4); d1.castShadow = false; AP.scene.add(d1); if (d1.target) { AP.scene.add(d1.target); d1.target.position.set(0, 0.9, 0); }
    const d2 = sun.clone(); d2.intensity = 1.0; d2.color.setHex(0x9fb4c8); d2.position.set(-4, 2, -3); d2.castShadow = false; AP.scene.add(d2); if (d2.target) { AP.scene.add(d2.target); d2.target.position.set(0, 0.9, 0); }
    AP.cam = new JEU.Cam(30, 1.7, 0.1, 50);
    return true;
  };
  const SRGB = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) { const e = i / 255; SRGB[i] = Math.round(255 * (e <= 0.0031308 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055)); }
  const rendreSoldat = (g, type, w, h, vue) => {
    const R = g.pr?.renderer; if (!R || !JEU.RT || !preparerScene(g)) return null;
    const o = soldatApercu(g, type); if (!o) return null;
    const m = o.m;
    const k = w + "x" + h; let rt = AP.rts.get(k); if (!rt) AP.rts.set(k, rt = new JEU.RT(w, h, { depthBuffer: true }));
    const cam = AP.cam, large = w / h > 2.2, cy = o.cy;
    cam.aspect = w / h; cam.fov = large ? 18 : 30;
    const d = o.taille * 0.5 / Math.sin(cam.fov * Math.PI / 360) * (large ? 0.62 : 1.05) * vue.zoom;
    cam.near = Math.max(0.05, d * 0.05); cam.far = d * 4;
    cam.position.set(d * Math.cos(vue.pitch) * Math.sin(vue.yaw), cy + d * Math.sin(vue.pitch), d * Math.cos(vue.pitch) * Math.cos(vue.yaw));
    cam.updateProjectionMatrix(); cam.lookAt(0, cy, 0);
    AP.scene.add(m);
    const px = new Uint8Array(w * h * 4);
    const rt0 = R.getRenderTarget(), ac0 = R.autoClear, cc = R.getClearColor(new (sun0(g).color.constructor)()), ca = R.getClearAlpha();
    try { R.setRenderTarget(rt); R.setClearColor(0, 0); R.autoClear = true; R.clear(); R.render(AP.scene, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, px); }
    finally { R.setRenderTarget(rt0); R.autoClear = ac0; R.setClearColor(cc, ca); AP.scene.remove(m); }
    const img = new ImageData(w, h), D = img.data;
    for (let y = 0; y < h; y++) { let a = (h - 1 - y) * w * 4, b = y * w * 4; for (let x = 0; x < w; x++, a += 4, b += 4) { D[b] = SRGB[px[a]]; D[b + 1] = SRGB[px[a + 1]]; D[b + 2] = SRGB[px[a + 2]]; D[b + 3] = px[a + 3]; } }
    return img;
  };
  const sun0 = (g) => g.sun;
  const vignettes = new Map();
  const vignette = (g, type) => {
    if (vignettes.has(type)) return vignettes.get(type);
    let url = null;
    try { const img = rendreSoldat(g, type, 240, 88, { yaw: 0.95, pitch: 0.18, zoom: 1 }); if (img) { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d").putImageData(img, 0, 0); url = c.toDataURL("image/png"); } } catch (err) { console.warn("[zombies] vignette", err); }
    if (url) vignettes.set(type, url);
    return url;
  };

  // --- panneau façon Motor Pool (reprend les styles du jeu : .parm, .vb, .parm-tile, .wi-bars…) ---
  const echap = (t) => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ICO_SOLDAT = '<svg class="ui-icon ui-icon--26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7 22l1.5-8L6 11l3-3h6l3 3-2.5 3L17 22M9.5 14h5"></path></svg>';
  const ICO_CLE = '<svg class="ui-icon" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"></path></svg>';
  const ICO_X = '<svg class="ui-icon" style="width:14px;height:14px" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
  const ICO_CADENAS = '<svg class="ui-icon" style="width:11px;height:11px" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"></path></svg>';
  let CM = null;   // panneau ouvert
  const tempsTxt = (s) => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s" : s + " s"; };
  const barresCM = (type) => {
    const roles = Object.keys(SOLDATS), w = armeDe(type), a = JEU.armes?.[w] || {};
    const val = { portee: a.range || 0, dps: Math.round(dpsArme(w)), duree: SOLDATS[type].duree, cout: SOLDATS[type].cout };
    const max = { portee: 1, dps: 1, duree: 1, cout: 1 };
    for (const r of roles) { const b = JEU.armes?.[armeDe(r)] || {}; max.portee = Math.max(max.portee, b.range || 0); max.dps = Math.max(max.dps, Math.round(dpsArme(armeDe(r)))); max.duree = Math.max(max.duree, SOLDATS[r].duree); max.cout = Math.max(max.cout, SOLDATS[r].cout); }
    const lib = { portee: $t("Portée"), dps: $t("Puissance de feu"), duree: $t("Formation"), cout: $t("Coût") };
    const aff = { portee: val.portee ? val.portee + " m" : "—", dps: val.dps ? val.dps + "/s" : "—", duree: tempsTxt(val.duree), cout: val.cout };
    return '<div class="wi-bars">' + Object.keys(lib).map(k => '<div class="wi-bar" data-k="' + k + '"><span>' + lib[k] + '</span><div class="ui-meter ui-meter--info" style="--v:' + Math.max(0.03, Math.min(1, val[k] / max[k])).toFixed(3) + '"><i></i></div><b>' + echap(aff[k]) + '</b></div>').join("") + "</div>";
  };
  const tuileCM = (g, type, i) => {
    const T = SOLDATS[type], why = blocageCM(g, CM.st, type), sel = CM.sel === type, img = vignettes.get(type);
    const tag = why && !CM.st._zForm && placesLibres(g) <= 0 ? '<span class="parm-tile__tag is-lock">' + ICO_CADENAS + $t("Complet</span>") : '<span class="parm-tile__tag">' + echap(ARMES_FR[armeDe(type)] || armeDe(type)) + "</span>";
    return '<button type="button" class="parm-tile vb-tile' + (sel ? " is-sel" : "") + '" data-zc-tile="' + type + '" style="--i:' + i + '" aria-pressed="' + sel + '"><span class="parm-tile__glyph vb-tile__glyph">' + (img ? '<img src="' + img + '" alt="" width="120" height="44">' : ICO_SOLDAT) + '</span><b class="parm-tile__name">' + echap(T.nom) + '</b><small class="parm-tile__cls">' + GROUPES_CM[T.groupe] + '</small><span class="parm-tile__cost">' + T.cout + "</span>" + tag + "</button>";
  };
  const detailCM = (g, type) => {
    if (!type) return $t('<div class="parm__empty">Choisissez un soldat</div>');
    const T = SOLDATS[type], why = blocageCM(g, CM.st, type), w = armeDe(type), a = JEU.armes?.[w];
    const ban = why ? '<div class="parm__banner is-lock">' + ICO_CADENAS + echap(why) + "</div>" : $t('<div class="parm__banner v-up">Prêt à être formé dans cette caserne</div>');
    const arme = '<div class="vb-w"><b>' + echap(ARMES_FR[w] || w) + "</b><small>" + (a ? echap((a.range || "?") + " m · " + (a.dmg || "?") + $t(" dégâts × ") + (a.burst || 1) + $t(" · perforation ") + (a.ap || 0)) : "") + "</small></div>";
    const role = echap(type === "antichar" ? $t("Rifleman · lance-roquettes") : JEU.roles?.[roleDe(type)]?.label || type);
    return ban + $t('<div class="vb-stage"><canvas class="vb-cv" data-zc3d width="448" height="260"></canvas><span class="vb-hint">Glisser pour tourner · molette pour zoomer</span></div>')
      + '<div class="wi-panel wi-panel--compact"><div class="wi-head">' + ICO_SOLDAT + "<b>" + echap(T.nom) + "</b><span>" + GROUPES_CM[T.groupe] + '</span></div><div class="wi-meta">' + echap(T.desc) + "</div>" + barresCM(type) + "</div>"
      + $t('<div class="vb-grp">Arme</div>') + arme
      + $t('<div class="vb-grp">Rôle du jeu</div><div class="vb-chips"><span class="vb-chip">') + role + "</span>" + (type === "leader" ? $t('<span class="vb-chip">Caporal</span>') : $t('<span class="vb-chip">Soldat</span>')) + (type === "antichar" ? $t('<span class="vb-chip">4 roquettes</span><span class="vb-chip">×3 sur les gros</span><span class="vb-chip">Pistolet de secours</span>') : "") + "</div>"
      + $t('<p class="vb-note">Formation ') + tempsTxt(T.duree) + $t(" (un ingénieur à proximité la divise par deux) · ") + MAX_PAR_CASERNE + $t(" soldats par caserne · rejoint l'escouade des Dropnauts</p>");
  };
  const piedCM = (g) => {
    const st = CM.st, F = st?._zForm, type = CM.sel, T = type && SOLDATS[type], why = type ? blocageCM(g, st, type) : $t("Choisissez un soldat");
    const ligne = !casernes(g).includes(st) ? '<span class="parm__route vb-line is-bad">' + ICO_CLE + $t("Cette caserne n'existe plus</span>")
      : F ? '<span class="parm__route vb-line is-busy">' + ICO_CLE + $t("Formation : ") + echap(SOLDATS[F.type].nom) + " · " + tempsTxt(F.reste / (ingenieurProche(g, st) ? 2 : 1)) + (st._zFile?.length ? " · " + st._zFile.length + $t(" en file") : "") + $t('<button type="button" class="ui-btn ui-btn--sm ui-btn--danger" data-zc-cancel data-tip="Arrêter cette formation : son ravitaillement est rendu, le suivant de la file commence"><span>Annuler</span></button></span>')
        : '<span class="parm__route vb-line">' + ICO_CLE + $t("Caserne libre · ") + Math.max(0, placesLibres(g)) + $t(" place") + (placesLibres(g) > 1 ? "s" : "") + "</span>";
    const sup = Math.floor(g.fob?.supply || 0);
    return ligne + $t('<span class="parm__supply"><small>Ravitaillement</small><b>') + sup + "</b>" + (!why && T ? '<i>→</i><b class="is-after">' + (sup - T.cout) + "</b>" : "") + "</span>"
      + '<button type="button" class="ui-btn ui-btn--go parm__go" data-zc-go' + (why ? ' aria-disabled="true" data-tip="' + echap(why) + '"' : "") + ">" + echap(why ? why : (F ? $t("Ajouter le ") + T.nom.toLowerCase() + $t(" à la file · ") : $t("Former le ") + T.nom.toLowerCase() + " · ") + T.cout) + "</button>";
  };
  const htmlCM = (g) => {
    const types = Object.keys(SOLDATS), cls = CM.cls;
    const liste = cls === "all" ? types : types.filter(t => SOLDATS[t].groupe === cls);
    const onglets = [["all", $t("Tous"), types.length], ...Object.entries(GROUPES_CM).map(([k, v]) => [k, v, types.filter(t => SOLDATS[t].groupe === k).length])]
      .map(([k, v, n]) => '<button type="button" class="parm__tab' + (k === cls ? " is-on" : "") + '" data-zc-cls="' + k + '" role="tab" aria-selected="' + (k === cls) + '">' + v + "<small>" + n + "</small></button>").join("");
    const F = CM.st?._zForm, file = CM.st?._zFile || [];
    // file d'attente : les soldats inscrits sont formés l'un après l'autre, automatiquement
    const bandeFile = $t('<div class="zc-file"><small>File d\'attente</small>') + (F ? '<span class="zc-file__n is-now">' + echap(SOLDATS[F.type].nom) + "<i>" + Math.round(100 * (1 - F.reste / F.total)) + " %</i></span>" : $t('<span class="zc-file__vide">vide · cliquez sur un soldat puis « Former »</span>'))
      + file.map((n, i) => '<button type="button" class="zc-file__n" data-zc-retirer="' + i + $t('" data-tip="Retirer de la file (ravitaillement rendu)">') + echap(SOLDATS[n.type].nom) + "<i>×</i></button>").join("")
      + (F ? '<span class="zc-file__cap">' + file.length + "/" + MAX_FILE + "</span>" : "") + "</div>";
    return $t('<header class="parm__head"><div><div class="parm__kicker">Caserne militaire · formation</div><h3 class="parm__title">Recruter un soldat</h3></div><div class="parm__now"><small>En formation</small>') + ICO_SOLDAT.replace("ui-icon--26", "") + "<b>" + echap(F ? SOLDATS[F.type].nom + (file.length ? " +" + file.length : "") : $t("Personne")) + $t('</b></div><button type="button" class="parm__x" data-zc-x aria-label="Fermer">') + ICO_X + "</button></header>"
      + '<nav class="parm__tabs" role="tablist">' + onglets + "</nav>"
      + '<div class="parm__body vb-body"><div class="parm__grid" role="listbox">' + bandeFile + liste.map((t, i) => tuileCM(g, t, i)).join("") + '</div><aside class="parm__detail" data-zc-detail>' + detailCM(g, CM.hover || CM.sel) + "</aside></div>"
      + '<footer class="parm__foot" data-zc-foot>' + piedCM(g) + "</footer>";
  };
  // deux signatures : ce qui change la structure (reconstruction) et ce qui ne change que le pied (texte seulement)
  const sigCM = (g) => { const F = CM.st?._zForm; return (F ? F.type : "") + "|" + (CM.st?._zFile || []).map(n => n.type).join(",") + "|" + placesLibres(g) + "|" + casernes(g).includes(CM.st) + "|" + (CM.vignOk ? 1 : 0) + "|" + Object.keys(SOLDATS).map(t => (g.fob?.supply || 0) >= SOLDATS[t].cout ? 1 : 0).join(""); };
  const sigPied = (g) => { const F = CM.st?._zForm; return Math.floor(g.fob?.supply || 0) + "|" + (F ? Math.ceil(F.reste / (ingenieurProche(g, CM.st) ? 2 : 1)) : ""); };
  // images 3D gardées en mémoire : on ne refait le rendu que si le soldat ou l'angle de vue change
  const imagesCM = new Map();
  const brancherScene3D = (g) => {
    const cv = CM?.el.querySelector("canvas[data-zc3d]"); if (!cv) return;
    const type = CM.hover || CM.sel; if (!type) return;
    CM.cv = cv; CM.cvType = type;
    const dessiner = () => {
      try {
        const v = CM.vue, cle = CM.cvType + "|" + v.yaw.toFixed(3) + "|" + v.pitch.toFixed(3) + "|" + v.zoom.toFixed(3);
        let img = imagesCM.get(cle);
        if (!img) { img = rendreSoldat(g, CM.cvType, cv.width, cv.height, v); if (img) { if (imagesCM.size > 40) imagesCM.clear(); imagesCM.set(cle, img); } }
        if (img) cv.getContext("2d").putImageData(img, 0, 0);
      } catch (err) { if (!S._errAp) { S._errAp = 1; console.warn("[zombies] aperçu 3D", err); } }
    };
    // pendant qu'on tourne le soldat : un seul rendu par image d'écran
    CM.dessiner = () => { if (CM.raf) return; CM.raf = requestAnimationFrame(() => { if (CM) { CM.raf = 0; dessiner(); } }); };
    dessiner();
    if (cv._zc) return; cv._zc = true;
    let tir = null;
    cv.addEventListener("pointerdown", e => { if (e.button === 0) { tir = { x: e.clientX, y: e.clientY }; cv.setPointerCapture?.(e.pointerId); } });
    cv.addEventListener("pointermove", e => { if (!tir || !(e.buttons & 1)) return; CM.vue.yaw -= (e.clientX - tir.x) * 0.015; CM.vue.pitch = Math.max(-0.1, Math.min(1.2, CM.vue.pitch + (e.clientY - tir.y) * 0.01)); tir = { x: e.clientX, y: e.clientY }; CM.dessiner?.(); });
    cv.addEventListener("pointerup", e => { tir = null; cv.releasePointerCapture?.(e.pointerId); });
    cv.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); CM.vue.zoom = Math.max(0.45, Math.min(2.2, CM.vue.zoom * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); CM.dessiner?.(); }, { passive: false });
  };
  const redessinerCM = (g) => { if (!CM) return; CM.el.innerHTML = htmlCM(g); CM.sig = sigCM(g); CM.sigP = sigPied(g); brancherScene3D(g); };
  const majPiedCM = (g) => {
    if (!CM) return;
    const f = CM.el.querySelector("[data-zc-foot]"); if (f) f.innerHTML = piedCM(g);
    CM.sigP = sigPied(g);
  };
  const majDetailCM = (g) => {
    if (!CM) return;
    const d = CM.el.querySelector("[data-zc-detail]"), f = CM.el.querySelector("[data-zc-foot]");
    if (d) d.innerHTML = detailCM(g, CM.hover || CM.sel);
    if (f) f.innerHTML = piedCM(g);
    brancherScene3D(g);
  };
  const choisirCM = (g, type) => {
    CM.sel = type; CM.hover = null;
    CM.el.querySelectorAll("[data-zc-tile]").forEach(b => { const on = b.dataset.zcTile === type; b.classList.toggle("is-sel", on); b.setAttribute("aria-pressed", String(on)); });
    majDetailCM(g);
  };
  const fermerCM = () => {
    if (!CM) return;
    const el = CM.el; clearInterval(CM.timer); if (CM.raf) cancelAnimationFrame(CM.raf); CM = null;
    el.classList.add("is-out"); setTimeout(() => el.remove(), 140);
  };
  // vignettes des tuiles : une par image d'écran (évite un à-coup à l'ouverture), puis un seul redessin
  const prechargerVignettes = (g, st) => {
    const reste = Object.keys(SOLDATS).filter(t => !vignettes.has(t));
    if (!reste.length) { if (CM?.st === st) { CM.vignOk = true; redessinerCM(g); } return; }
    const pas = () => {
      if (CM?.st !== st) return;
      const t = reste.shift(); if (t) vignette(g, t);
      if (reste.length) requestAnimationFrame(pas); else { CM.vignOk = true; redessinerCM(g); }
    };
    requestAnimationFrame(pas);
  };
  const styleCM = () => {
    if (document.getElementById("zc-style")) return;
    const st = document.createElement("style"); st.id = "zc-style";
    st.textContent = ".zc-file{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:6px 8px;border:1px solid var(--line-1);background:rgba(20,26,31,.55);font-size:11.5px}"
      + ".zc-file small{color:var(--text-3);text-transform:uppercase;letter-spacing:.08em;margin-right:4px}.zc-file__vide{color:var(--text-3)}"
      + ".zc-file__n{display:inline-flex;gap:6px;align-items:center;padding:3px 7px;border:1px solid var(--line-2);background:rgba(40,48,56,.6);color:var(--text-1);font:inherit;cursor:pointer}"
      + ".zc-file__n i{font-style:normal;color:var(--text-3)}.zc-file__n:hover{border-color:var(--danger,#c55)}.zc-file__n.is-now{border-color:var(--accent);cursor:default}.zc-file__n.is-now i{color:var(--accent)}"
      + ".zc-file__cap{margin-left:auto;color:var(--text-3)}";
    document.head.appendChild(st);
  };
  const ouvrirCM = (g, st) => {
    styleCM();
    if (CM) { const meme = CM.st === st; fermerCM(); if (meme) return; }
    chargerJeu().then(() => { if (CM?.st === st) { redessinerCM(g); prechargerVignettes(g, st); } });
    const el = document.createElement("div");
    el.className = "ui-panel parm vb zc-caserne"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", $t("Recruter un soldat"));
    CM = { el, st, cls: "all", sel: st._zForm?.type || "rifleman", hover: null, vue: { yaw: 0.8, pitch: 0.3, zoom: 1 }, sig: "" };
    document.body.appendChild(el);
    redessinerCM(g);
    // placement au centre, comme les fenêtres du jeu
    const zoom = parseFloat(getComputedStyle(el).zoom) || 1, W = innerWidth / zoom, H = innerHeight / zoom;
    el.style.left = Math.max(8, (W - el.offsetWidth) / 2) + "px"; el.style.top = Math.max(8, (H - el.offsetHeight) / 2) + "px";
    el.addEventListener("pointerover", e => { const t = e.target.closest?.("[data-zc-tile]"); if (t && CM?.el === el && t.dataset.zcTile !== (CM.hover || CM.sel)) { CM.hover = t.dataset.zcTile; majDetailCM(g); } });
    el.addEventListener("pointerleave", () => { if (CM?.el === el && CM.hover) { CM.hover = null; majDetailCM(g); } });
    el.addEventListener("dblclick", e => { const t = e.target.closest?.("[data-zc-tile]"); if (t && CM?.el === el) { choisirCM(g, t.dataset.zcTile); actionCM(g, "go"); } });
    CM.timer = setInterval(() => {
      if (CM?.el !== el) return; if (!el.isConnected) return fermerCM();
      const gg = g0(); if (!gg) return;
      if (!CM.hover && sigCM(gg) !== CM.sig) redessinerCM(gg);       // formation lancée / finie, places, ravitaillement suffisant ou non
      else if (sigPied(gg) !== CM.sigP) majPiedCM(gg);                // compte à rebours et ravitaillement : le pied seulement
    }, 500);
  };
  const actionCM = (g, quoi, val) => {
    if (!CM) return;
    if (quoi === "x") return fermerCM();
    if (quoi === "go") { const t = CM.sel; if (!t) return; const why = blocageCM(g, CM.st, t); if (why) { try { g.alert?.(why, "info", 2); } catch (_) {} return; } lancerFormation(g, CM.st, t); redessinerCM(g); return; }
    if (quoi === "cancel") { annulerFormation(g, CM.st); try { g.sound?.click?.(); } catch (_) {} redessinerCM(g); return; }
    if (quoi === "cls") { CM.cls = val; try { g.sound?.click?.(); } catch (_) {} redessinerCM(g); return; }
    if (quoi === "tile") { try { g.sound?.click?.(); } catch (_) {} choisirCM(g, val); }
  };
  const SEL_CM = "[data-zc-tile],[data-zc-cls],[data-zc-go],[data-zc-x],[data-zc-cancel],[data-zc-retirer]";
  const cliqueCM = (cible) => {
    const g = g0(); if (!g || !CM) return;
    const d = cible.dataset;
    if (d.zcX != null) actionCM(g, "x"); else if (d.zcGo != null) actionCM(g, "go"); else if (d.zcCancel != null) actionCM(g, "cancel");
    else if (d.zcCls) actionCM(g, "cls", d.zcCls); else if (d.zcTile) actionCM(g, "tile", d.zcTile);
    else if (d.zcRetirer != null) { retirerDeFile(g, CM.st, +d.zcRetirer); try { g.sound?.click?.(); } catch (_) {} redessinerCM(g); }
  };
  const pointerCM = (e) => {
    if (!CM) return;
    if (!CM.el.contains(e.target)) { if (!e.target.closest?.(".zm-ouvrir-cm")) fermerCM(); return; }
    e.stopPropagation();                                     // le clic reste dans la fenêtre (pas d'ordre donné sur la carte)
    if (e.target.closest?.("canvas[data-zc3d]")) return;
    const t = e.target.closest?.(SEL_CM); if (t) cliqueCM(t);
  };
  const clavierCM = (e) => {
    if (!CM) return;
    if (e.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
    const g = g0(); if (!g) return;
    const types = [...CM.el.querySelectorAll("[data-zc-tile]")].map(b => b.dataset.zcTile), i = types.indexOf(CM.sel);
    const pas = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    if (e.key === "Escape") fermerCM(); else if (e.key === "Enter") actionCM(g, "go");
    else if (pas && types.length) choisirCM(g, types[Math.max(0, Math.min(types.length - 1, i < 0 ? 0 : i + pas))]);
    else return;
    e.stopPropagation(); e.preventDefault();
  };
  window.addEventListener("pointerdown", pointerCM, true);
  window.addEventListener("keydown", clavierCM, true);
  window.__zombiesCaserne = { SOLDATS, retirerDeFile, gererAntichars, lancerFormation, annulerFormation, gererCasernes, blocageCM, placesLibres, casernes, ouvrir: (st) => ouvrirCM(g0(), st), fermer: () => fermerCM(), jeu: JEU };
  // ouverture quand le joueur sélectionne une caserne militaire (comme le Motor Pool)
  let selCM = null;
  const surveillerSelectionCM = (g) => {
    const sel = g.fob?.sel;
    const ok = sel && sel.kind === KM && sel.built && !sel.wrecked ? sel : null;
    if (ok && ok !== selCM && (!CM || CM.st !== ok)) ouvrirCM(g, ok);
    selCM = ok;
    if (CM && !casernes(g).includes(CM.st) && CM.st?.wrecked) fermerCM();
  };
  // --- panneau (F7) : en-tête d'état, onglets Vagues / Défense / Recrues / Réglages ---
  const p = document.createElement("div"); p.id = "zombies-menu";
  p.style.display = "none";
  const style = document.createElement("style");
  style.textContent = `
#zombies-menu{position:fixed;top:64px;right:14px;z-index:99999;width:372px;max-height:calc(100vh - 90px);display:flex;flex-direction:column;user-select:none}
#zombies-menu *{box-sizing:border-box}
#zombies-menu .zm-logo{width:22px;height:22px;flex:none;display:grid;place-items:center;color:var(--hostile,#e0553f);font-size:17px;line-height:1}
#zombies-menu .zm-tete .ui-panel__title{flex:none}
#zombies-menu .zm-sous{margin-left:auto}
#zombies-menu .zm-etat{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:8px 12px 4px}
#zombies-menu .zm-case{background:var(--gm-0,#0b0f12);box-shadow:inset 0 1px 2px #000c,0 1px 0 rgba(255,255,255,.05);padding:5px 6px 4px;text-align:center}
#zombies-menu .zm-case b{display:block;font:600 18px/1.1 var(--font-head,"Barlow Condensed",sans-serif);color:var(--text-1,#eef2f3)}
#zombies-menu .zm-case span{font:600 10px/1 var(--font-head,"Barlow Condensed",sans-serif);letter-spacing:var(--track-caps,.08em);text-transform:uppercase;color:var(--text-3,#8a9aa3)}
#zombies-menu .zm-case.alerte b{color:var(--foe-hi,var(--hostile,#ff7a5a))}
#zombies-menu .zm-ligne{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:2px 12px 6px;color:var(--text-2,#c0cad0)}
#zombies-menu .zm-msg{margin:0 12px 8px;padding:6px 8px;min-height:30px;border-left:2px solid var(--amber,#e4b21e);background:color-mix(in srgb,var(--amber,#e4b21e) 8%,transparent);color:var(--text-1,#eef2f3)}
#zombies-menu .zm-onglets{overflow:hidden;flex:none}
#zombies-menu .zm-onglets .ui-tab{flex:1 1 auto;min-width:0;padding-left:5px;padding-right:5px;letter-spacing:.04em;font-size:12px}
#zombies-menu .zm-corps{flex:1}
#zombies-menu .zm-rang{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--line-1,rgba(142,184,200,.1))}
#zombies-menu .zm-rang:last-child{border-bottom:0}
#zombies-menu .zm-rang label{color:var(--text-1,#eef2f3)}
#zombies-menu .zm-rang small{display:block;font-size:11px;color:var(--text-3,#8a9aa3)}
#zombies-menu .zm-rang .ui-select{max-width:170px}
#zombies-menu .zm-rang .ui-toggle{flex:none;padding:0}
#zombies-menu .zm-duo{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0}
#zombies-menu .zm-duo .ui-btn{justify-content:center}
#zombies-menu .zm-cartes{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#zombies-menu .zm-carte{display:flex;flex-direction:column;gap:3px;padding:7px 8px;background:var(--gm-1,rgba(27,34,39,.9));border:1px solid var(--line-2,rgba(142,184,200,.18));box-shadow:inset 0 1px 0 rgba(255,255,255,.04);cursor:pointer;text-align:left;color:var(--text-2,#c0cad0);font:inherit}
#zombies-menu .zm-carte:hover:not(:disabled){border-color:var(--amber,#e4b21e);background:color-mix(in srgb,var(--amber,#e4b21e) 7%,var(--gm-1,#1b2227))}
#zombies-menu .zm-carte:disabled{opacity:var(--disabled-opacity,.45);cursor:default}
#zombies-menu .zm-carte .h{display:flex;align-items:center;gap:6px;font:600 14px var(--font-head,"Barlow Condensed",sans-serif);letter-spacing:var(--track-head,.04em);text-transform:uppercase;color:var(--text-1,#eef2f3)}
#zombies-menu .zm-carte svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--ice,#8eb8c8);stroke-width:1.5;stroke-linecap:square}
#zombies-menu .zm-carte .d{font-size:11.5px;color:var(--text-3,#8a9aa3);line-height:1.25}
#zombies-menu .zm-carte .c{display:flex;justify-content:space-between;font-size:12px;color:var(--amber-hi,#ffe39a)}
#zombies-menu .zm-carte .c i{font-style:normal;color:var(--text-3,#8a9aa3)}
#zombies-menu .zm-pied{justify-content:space-between;font-size:11px;color:var(--text-3,#8a9aa3)}
`;
  p.className = "ui-panel ui-panel--hostile";
  // classes des composants du jeu ajoutées aux éléments du mod (même apparence que les menus du jeu)
  const UI = { "zm-tete": "ui-panel__head", "zm-titre": "ui-panel__title", "zm-sous": "ui-tag ui-tag--muted", "zm-fermer": "ui-btn ui-btn--ghost ui-btn--sm ui-btn--icon",
    "zm-onglets": "ui-tabs", "zm-onglet": "ui-tab", "zm-corps": "ui-panel__body", "zm-section": "ui-section", "zm-btn": "ui-btn ui-btn--sm", "prim": "ui-btn--primary",
    "danger": "ui-btn--danger", "zm-pied": "ui-panel__foot", "zm-inter": "ui-toggle", "zm-pastille": "ui-tag ui-tag--muted" };
  p.appendChild(style);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls.split(" ").filter(Boolean).map(c => UI[c] ? c + " " + UI[c] : c).join(" "); if (txt != null) e.textContent = txt; return e; };
  const ICO = {
    soldat: "M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7 22l1.5-8L6 11l3-3h6l3 3-2.5 3L17 22M9.5 14h5",
    vague: "M3 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 11c2-3 4-3 6 0s4 3 6 0 4-3 6 0",
    leurre: "M5 9v6h3l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11",
    mine: "M5 16h14l-2-5H7zM12 11V7M9 5l3 2 3-2M4 19h16",
    barbeles: "M3 12h18M6 9l3 6M9 9l-3 6M15 9l3 6M18 9l-3 6",
    spray: "M8 9h6v12H8zM10 9V6h2v3M12 6h3M17 4l2-1M17 7h3M17 10l2 1",
    largage: "M5 9a7 7 0 0 1 14 0zM5 9l7 7 7-7M12 9v7M9 16h6v5H9z",
    infirmier: "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z",
    emeute: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z",
    brancardier: "M3 15h18M5 15v4M19 15v4M7 11h10v4H7zM9 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    lanceflammes: "M12 3c1 3.5 5 5.8 5 10.5A5 5 0 0 1 7 13.5c0-2.1 1-3.6 2.2-4.8.2 1.8 1 2.8 2 3.3C11.2 9 11 6 12 3",
    tireur: "M12 3v4M12 17v4M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11v2M11 12h2",
  };
  const svg = (k) => '<svg viewBox="0 0 24 24"><path d="' + (ICO[k] || "") + '"/></svg>';
  // en-tête
  const tete = el("div", "zm-tete");
  const logo = el("div", "zm-logo", "☣");
  const tt = el("h3", "zm-titre", "Infestation Z"); const sousT = el("span", "zm-sous ui-kbd", "F7"); sousT.className = "ui-kbd"; sousT.style.marginLeft = "auto";
  const fermer = el("button", "zm-fermer", "✕"); fermer.title = $t("Fermer (F7)");
  fermer.onclick = (ev) => { ev.stopPropagation(); p.style.display = "none"; };
  tete.append(logo, tt, sousT, fermer); fermer.style.marginLeft = "4px";
  // état de la partie
  const etat = el("div", "zm-etat");
  const caseEtat = (lib) => { const c = el("div", "zm-case"); const b = el("b", null, "0"); c.append(b, el("span", null, lib)); etat.append(c); return { c, b }; };
  const cVague = caseEtat($t("Vague")), cVivants = caseEtat($t("En vie")), cTues = caseEtat($t("Tués")), cRavit = caseEtat($t("Ravit."));
  const ligne = el("div", "zm-ligne"); const ligneG = el("span"), ligneD = el("span"); ligne.append(ligneG, ligneD);
  const info = el("div", "zm-msg");
  // onglets
  const onglets = el("div", "zm-onglets"), corps = el("div", "zm-corps");
  const pages = {}; let ongletActif = "vagues";
  const montrer = (k) => { ongletActif = k; for (const [n, pg] of Object.entries(pages)) { pg.page.style.display = n === k ? "block" : "none"; pg.bouton.classList.toggle("actif", n === k); pg.bouton.classList.toggle("is-active", n === k); } };
  const page = (k, lib) => { const pg = el("div"); const b = el("button", "zm-onglet", lib); b.onclick = (ev) => { ev.stopPropagation(); montrer(k); maj(); }; onglets.append(b); corps.append(pg); pages[k] = { page: pg, bouton: b }; return pg; };
  const section = (pg, lib) => pg.append(el("div", "zm-section", lib));
  const sync = [];   // fonctions qui recopient l'état dans les contrôles
  const liste = (pg, label, opts, cle, fn, aide) => {
    const r = el("div", "zm-rang"); const l = el("label", null, label); if (aide) l.append(el("small", null, aide));
    const s = el("select", "ui-select ui-select--sm");
    for (const [k, v] of Object.entries(opts)) { const o = el("option", null, v); o.value = k; s.append(o); }
    s.onchange = () => { S[cle] = s.value; fn && fn(); sauver(); maj(); };
    s.onpointerdown = (ev) => ev.stopPropagation();
    sync.push(() => { if (document.activeElement !== s) s.value = String(S[cle]); });
    r.append(l, s); pg.append(r); return r;
  };
  const inter = (pg, label, cle, fn, aide, vals = ["oui", "non"]) => {
    const r = el("div", "zm-rang"); const l = el("label", null, label); if (aide) l.append(el("small", null, aide));
    const b = el("button", "zm-inter"); b.innerHTML = "<i></i>"; b.setAttribute("role", "switch"); b.setAttribute("aria-label", label);
    b.onclick = (ev) => { ev.stopPropagation(); S[cle] = S[cle] === vals[0] ? vals[1] : vals[0]; fn && fn(); sauver(); maj(); };
    sync.push(() => { const on = S[cle] === vals[0]; b.classList.toggle("on", on); b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on); });
    r.append(l, b); pg.append(r); return r;
  };
  const bouton = (txt, fn, cls = "") => { const b = el("button", "zm-btn " + cls, txt); b.onclick = (ev) => { ev.stopPropagation(); fn(b); maj(); }; return b; };
  const duo = (pg, ...bs) => { const d = el("div", "zm-duo"); d.append(...bs); pg.append(d); return d; };
  const carte = (grille, ic, nom, desc, fn) => {
    const c = el("button", "zm-carte"); c.innerHTML = '<div class="h">' + svg(ic) + '<span></span></div><div class="d"></div><div class="c"><span></span><i></i></div>';
    c.querySelector(".h span").textContent = nom; c.querySelector(".d").textContent = desc;
    c.onclick = (ev) => { ev.stopPropagation(); fn(); maj(); };
    grille.append(c);
    return { c, cout: c.querySelector(".c span"), note: c.querySelector(".c i") };
  };
  const tailles = { 0: $t("Auto (+50 par vague)"), 5: $t("5 infectés"), 15: $t("15 infectés"), 30: $t("30 infectés"), 60: $t("60 infectés") };
  const intervalles = { 45: "45 s", 90: "90 s", 180: "3 min" };

  // — Vagues
  const pV = page("vagues", $t("Vagues"));
  section(pV, $t("Commandes"));
  duo(pV, bouton($t("▶ Lancer une vague"), () => vague(true), "prim"), bouton($t("■ Arrêter"), arreterVagues));
  section(pV, "Hordes");
  liste(pV, $t("Difficulté"), Object.fromEntries(Object.entries(DIFFS).map(([k, v]) => [k, v.nom])), "diff");
  liste(pV, "Direction", DIRS, "dir");
  liste(pV, $t("Taille de la vague"), tailles, "taille", () => { S.taille = +S.taille; });
  liste(pV, $t("Vagues automatiques"), { non: $t("Désactivées"), intervalle: $t("Jour et nuit"), nuit: $t("La nuit seulement") }, "auto", () => {
    const g = g0(); if (g) S.derniere = g.time;
    if (S.auto === "non") { S.arretVagues = true; file.length = 0; vagueEnCours = null; S.evenementAt = 0; S._evenementLot = null; S.msg = $t("Vagues automatiques arrêtées ; la file et les renforts différés sont annulés."); }
    else { S.arretVagues = false; S.msg = $t("Vagues automatiques activées."); }
  });
  liste(pV, $t("Délai entre vagues"), intervalles, "intervalle", () => { S.intervalle = +S.intervalle; });
  inter(pV, $t("Vagues thématiques"), "themes", null, $t("meute, nuée, blindée, silencieuse"));
  inter(pV, $t("Les morts se relèvent"), "reveil", null, $t("30 % des corps non brûlés, après 20 à 45 s"));
  inter(pV, $t("Butin de ravitaillement"), "butin", null, $t("kills et fin de vague"));
  section(pV, $t("Évolution de la horde"));
  inter(pV, $t("Rampants"), "rampants", null, $t("un coup mortel peut arracher les jambes : l'infecté continue en rampant"));
  inter(pV, $t("Bond des coureurs"), "bond", null, $t("coureurs et dérivants sautent sur leur cible (3 à 7 m)"));
  inter(pV, "Mutations", "mutations", null, $t("dès la vague ") + MUT_MIN + $t(", deux dès la vague ") + MUT_DOUBLE);
  inter(pV, $t("Apprentissage"), "apprentissage", null, $t("la horde s'adapte à la défense qui la tue le plus"));
  section(pV, $t("Zone dangereuse"));
  duo(pV, bouton($t("Effacer les infectés"), supprimer, "danger"), bouton($t("Compteurs à zéro"), raz, "danger"));
  // pour retrouver sa progression (par exemple une partie commencée avant la 0.32.1)
  const changerVague = (d) => { S.vague = Math.max(0, (S.vague || 0) + d); S._sale = true; S.msg = $t("Vague actuelle : ") + S.vague + $t(" (la prochaine sera la ") + (S.vague + 1) + ")."; };
  duo(pV, bouton($t("Vague −1"), () => changerVague(-1)), bouton($t("Vague +1"), () => changerVague(1)));

  // — Défense
  const pD = page("defense", $t("Défense"));
  section(pD, $t("Actions sur le terrain"));
  const gD = el("div", "zm-cartes"); pD.append(gD);
  const actions = [
    carte(gD, "leurre", $t("Leurre sonore"), $t("Cliquez, puis posez-le sur le terrain : attire les infectés 16 s."), () => demarrerPlacement("leurre")),
    carte(gD, "mine", $t("Mine improvisée"), $t("Cliquez, puis posez-la : explose au passage d'un infecté."), () => demarrerPlacement("mine")),
    carte(gD, "barbeles", $t("Barbelés"), $t("Cliquez, puis posez l'anneau : ralentit et blesse 2 min."), () => demarrerPlacement("barbeles")),
    carte(gD, "spray", $t("Spray anti-infection"), $t("Soigne l'allié infecté le plus proche."), sprayAntiInfection),
  ];
  [4, 8, 6, 5].forEach((c, i) => { actions[i].cout.textContent = c + $t(" ravit."); actions[i]._cout = c; });
  section(pD, $t("Ravitaillement"));
  const gL = el("div", "zm-cartes"); pD.append(gL);
  const cLarg = carte(gL, "largage", $t("Appeler un largage"), $t("Pendant une vague : caisse de ravitaillement sous parachute, fumée verte."), () => { const g = g0(); if (g) S.msg = lancerLargage(g, true) ? $t("Hélicoptère en route : suivez la fumée verte.") : (S.msg || $t("Largage impossible pour l'instant.")); });
  cLarg.cout.textContent = $t("gratuit");
  const cEnvoi = carte(gL, "infirmier", $t("Envoyer un soldat"), $t("Votre soldat le plus proche va chercher la caisse au sol."), envoyerChercher);
  cEnvoi.c.querySelector?.("svg path")?.setAttribute?.("d", "M5 12h12M13 7l5 5-5 5M5 5v14");
  cEnvoi.cout.textContent = "";
  inter(pD, $t("Largages automatiques"), "largage", () => { const g = g0(); if (g) S.largageAt = g.time + 60; }, $t("pendant les vagues, puis toutes les 3 à 5 min"));
  section(pD, $t("Bâtiments"));
  inter(pD, $t("Projecteurs des miradors"), "projecteurs", null, $t("allumés en permanence (sinon : la nuit)"), ["toujours", "nuit"]);
  inter(pD, $t("Infectés vers l'hôpital"), "hopital", null, $t("ils vont seuls se faire soigner"));

  // — Recrues
  const pR = page("recrues", $t("Recrues"));
  section(pR, $t("Caserne biohazard · 4 max par type"));
  const gR = el("div", "zm-cartes"); pR.append(gR);
  const DESC = { infirmier: $t("Immunisé. Soigne l'infection à 5 m."), emeute: $t("Bouclier : −40 % de dégâts."), brancardier: $t("Immunisé. +2 PV/s aux alliés à 4 m."),
                 lanceflammes: $t("Brûle les corps. Lent et fragile."), tireur: $t("Portée 54 m. ×2 sur les boss.") };
  const cartesRec = {};
  for (const [type, R] of Object.entries(RECRUES)) { const c = carte(gR, type, R.nom, DESC[type] || "", () => recruter(type)); c.cout.textContent = R.cout + $t(" ravit."); cartesRec[type] = c; }

  section(pR, $t("Caserne militaire · soldats de base · ") + MAX_PAR_CASERNE + $t(" par caserne"));
  const infoCM = el("div", "zm-msg", $t("Sélectionnez une caserne militaire sur le terrain pour ouvrir sa ligne de recrutement (comme le Motor Pool), ou formez directement ici :"));
  pR.append(infoCM);
  const gCM = el("div", "zm-cartes"); pR.append(gCM);
  for (const [type, T] of Object.entries(SOLDATS)) {
    const c = carte(gCM, "soldat", T.nom, T.desc.split(/ ?: /)[0] + ".", () => {
      const g = g0(); if (!g) return;
      if (!casernes(g).length) { S.msg = $t("Il faut d'abord construire une caserne militaire (onglet Défense, groupe Zombie)."); return; }
      const st = casernes(g).slice().sort((a, b) => enCours(a) - enCours(b))[0];   // la caserne la moins chargée
      const why = blocageCM(g, st, type); if (why) { S.msg = why + "."; return; }
      const deja = !!st._zForm;
      if (lancerFormation(g, st, type)) S.msg = T.nom + (deja ? $t(" ajouté à la file d'attente de la caserne militaire (") + enCours(st) + $t(" en cours).") : $t(" en formation à la caserne militaire (") + T.duree + " s).");
    });
    c.cout.textContent = T.cout + $t(" ravit.");
  }

  // — Réglages
  const pA = page("agressivite", $t("Agressivité"));
  // le bond des coureurs se règle dans Vagues › Évolution de la horde
  section(pA, $t("Comportement"));
  inter(pA, $t("Repérage à longue distance"), "agReperage", null, $t("tirs 70 m, explosions 130 m, véhicules qui roulent, projecteurs"));
  inter(pA, $t("Charge en meute"), "agMeute", null, $t("le premier qui repère un soldat hurle, la meute à 25 m charge"));
  inter(pA, $t("Frénésie au sang"), "agFrenesie", null, $t("après une morsure : +30 % de vitesse et de cadence pendant 6 s"));
  inter(pA, $t("Ne lâchent plus leur proie"), "agAcharne", null, $t("poursuivent le soldat même s'il s'éloigne ou se met à couvert"));
  inter(pA, $t("Encerclement"), "agEncercle", null, $t("les groupes arrivent par plusieurs côtés"));
  section(pA, $t("Attaques"));
  inter(pA, $t("Agrippement"), "agAgrippe", null, $t("un marcheur au contact peut ralentir fortement un soldat 3 s"));
  inter(pA, $t("Attaque des véhicules"), "agVehicules", null, $t("les infectés s'en prennent aussi aux véhicules"));
  inter(pA, $t("Une seule brèche"), "agBreche", () => { S._breche = null; S._murCible = null; }, $t("ils ouvrent un seul pan de mur ou de clôture, puis passent par là"));
  inter(pA, $t("Grimpeurs"), "agGrimpe", null, $t("franchissent murs bas et sacs de sable au lieu de les casser"));
  section(pA, $t("Vagues"));
  inter(pA, $t("Attaques de nuit renforcées"), "agNuit", null, $t("vagues de nuit +30 %, infectés +15 % plus rapides la nuit"));
  inter(pA, $t("Hordes surprises"), "agHorde", null, $t("toutes les 4 à 8 min, une petite horde surgit sans alerte"));
  pA.append(el("div", "zm-msg", $t("Difficulté « Furie » (onglet Vagues) : vagues 40 % plus nombreuses, 35 % plus rapprochées, infectés plus résistants et plus rapides.")));

  const pG = page("reglages", $t("Réglages"));
  {   // langue du mod : automatique (celle du jeu), français ou anglais
    const r = el("div", "zm-rang"), l = el("label", null, "Langue / Language"), s = el("select", "ui-select ui-select--sm"); l.append(el("small", null, TX("langue", "appliquée après « Recharger les mods » (écran Mods)")));
    for (const [k, v] of [["auto", "Auto"], ["fr", "Fra" + "nçais"], ["en", "Eng" + "lish"]]) { const o = el("option", null, v); o.value = k; s.append(o); }
    s.value = choixLangue(); s.onchange = () => { choisirLangue(s.value); }; s.onpointerdown = (ev) => ev.stopPropagation();
    r.append(l, s); pG.append(r);
  }
  section(pG, $t("Son"));
  inter(pG, $t("Infectés sculptés (détaillés)"), "sculptes", null, $t("80 pièces sculptées et interchangeables, trois niveaux de détail, boss compris · désactivé : anciens modèles ci-dessous (nouveaux infectés)"));
  inter(pG, $t("Marcheurs animés (Polyart)"), "modelePA", null, $t("10 marcheurs à vrai squelette : marche, attaque et repos animés · « Polyart Zombies with Animations Free Pack » par Denys Almaral"));
  inter(pG, $t("Modèles low-poly (Jungle Jim)"), "modeleJJ", null, $t("13 zombies low-poly pour les coureurs, dérivants, porteurs et colosses (nouveaux infectés) · « Super Low-poly Stylized Zombies » par Jungle Jim, CC BY 4.0"));
  inter(pG, $t("Chutes réalistes"), "ragdoll", null, $t("à la mort, les infectés s'effondrent comme des pantins (genoux, rebond, membres)"));
  inter(pG, $t("Démembrement"), "gore", () => { if (S.gore !== "oui") try { GORE?.vider(); } catch (_) {} }, $t("têtes, bras et jambes arrachés selon l'endroit touché, corps coupés en deux par les explosions, jets de sang et lambeaux · infectés seulement"));
  liste(pG, $t("Quantité de sang"), { 0.4: $t("Léger"), 1: "Normal", 1.8: $t("Extrême") }, "goreNiv", () => { if (GORE) GORE.options.niveau = +S.goreNiv || 1; });
  inter(pG, $t("Sons des infectés"), "sons", () => { if (S.sons !== "oui" && audioHurleur) { audioHurleur.pause(); audioHurleur.currentTime = 0; } });
  liste(pG, "Volume", { 40: $t("Faible (40 %)"), 70: $t("Moyen (70 %)"), 100: $t("Normal (100 %)"), 140: $t("Fort (140 %)") }, "volume", () => { S.volume = String(S.volume); if (maitre) maitre.gain.value = 0.55 * (+S.volume) / 100; });
  inter(pG, $t("Sons des tourelles"), "sonsTourelles", () => {}, $t("tirs, moteurs et mécanismes des dix tourelles automatiques"));
  inter(pG, $t("Son de la sirène d'alerte"), "sonSirene", () => { if (S.sonSirene !== "oui") arreterSirene(); }, $t("vrai signal national d'alerte"));
  inter(pG, $t("Réaction aux bruits"), "bruit", () => { S.bruits = []; }, $t("tirs et explosions attirent les infectés"));
  section(pG, $t("Apparence"));
  inter(pG, $t("Modèle 3D de zombie"), "modele", null, $t("nouvelles vagues (sinon soldat teinté)"));
  inter(pG, $t("Démarche de zombie"), "anim");
  section(pG, $t("Performances"));
  inter(pG, $t("Plafond adaptatif"), "adaptatif", () => { if (S.adaptatif !== "oui") MAX_VIVANTS = 80; }, $t("selon les images/s (sinon 80 fixe)"));

  const pied = el("div", "zm-pied"); const piedG = el("span"), piedD = el("span"); pied.append(piedG, piedD);
  p.append(tete, etat, ligne, info, onglets, corps, pied);
  for (const ev of ["pointerdown", "wheel"]) p.addEventListener(ev, (e) => e.stopPropagation());
  montrer("vagues");
  const stats = piedG;   // compatibilité
  const maj = () => {
    const g = g0(); const n = g ? g.enemies.filter(e => e._zombie && e.alive).length : 0;
    const ravit = g?.fob?.supply || 0;
    cVague.b.textContent = S.vague; cVivants.b.textContent = sireneActive(g) ? n : "?"; cTues.b.textContent = S.tues; cRavit.b.textContent = Math.floor(ravit);
    cVivants.c.classList.toggle("alerte", n > 0);
    info.textContent = S.msg || $t("Prêt. Construisez vos défenses avant la prochaine horde.");
    let suite = "";
    const sirene = sireneActive(g);
    if (!sirene) suite = $t("Pas de sirène : hordes non signalées");
    else if (S.auto !== "non" && !S.arretVagues && g) suite = S.auto === "nuit" && !nuit() ? $t("Prochaine vague à la nuit") : $t("Prochaine vague dans ") + Math.max(0, Math.round(delaiVagues() - (g.time - S.derniere))) + " s";
    else suite = $t("Vagues automatiques coupées");
    ligneG.textContent = suite;
    ligneD.innerHTML = ""; ligneD.append(el("span", "zm-pastille", nuit() ? $t("☾ Nuit") : $t("☀ Jour")));
    if (vagueEnCours?._sanglante) { const s = el("span", "ui-tag ui-tag--hostile", $t("Nuit sanglante")); s.style.marginLeft = "6px"; ligneD.append(s); }
    for (const a of actions) a.c.disabled = ravit < a._cout;
    const caserne = !!(g?.fob?.structures || []).some(st => st.kind === KR && st.built && st.alive && !st.wrecked);
    for (const [type, c] of Object.entries(cartesRec)) {
      const nb = g ? g.units.filter(u => u.alive && typeRecrue(u) === type).length : 0;
      c.note.textContent = nb + "/" + MAX_RECRUES;
      c.c.disabled = !caserne || nb >= MAX_RECRUES || ravit < RECRUES[type].cout;
      c.c.title = !caserne ? $t("Construisez d'abord la Caserne biohazard (Défense › Zombie)") : "";
    }
    cLarg.note.textContent = LARG ? $t("en cours") : "";
    cEnvoi.c.disabled = !(LARG && LARG.pose);
    cEnvoi.note.textContent = LARG && LARG.pose ? $t("caisse au sol") : $t("pas de caisse");
    cLarg.c.disabled = !!LARG || !vagueEnCours;
    if (!LARG && !vagueEnCours) cLarg.note.textContent = $t("hors vague");
    const nRec = g ? g.units.filter(u => u.alive && typeRecrue(u)).length : 0;
    piedG.textContent = $t("Survécues ") + S.survecues + " · record " + S.record + $t(" · total tués ") + S.tuesTotal + $t(" · recrues ") + nRec;
    piedD.textContent = $t("plafond ") + MAX_VIVANTS + " · " + S.fps + $t(" i/s");
    for (const f of sync) f();
  };
  void stats;
  document.body.appendChild(p);

  // Compteur de vague toujours visible (en haut au centre)
  const badge = document.createElement("div"); badge.id = "zombies-compteur";
  badge.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99998;background:var(--gm-1,rgba(20,26,31,.94));color:var(--text-1,#eef2f3);border:1px solid var(--line-2,rgba(142,184,200,.2));border-top:2px solid var(--hostile,#e0553f);box-shadow:var(--elev-1,0 4px 14px rgba(0,0,0,.5));padding:5px 14px;font:600 14px var(--font-head,'Barlow Condensed',sans-serif);letter-spacing:var(--track-head,.04em);text-transform:uppercase;pointer-events:none;display:none;white-space:nowrap";
  // bandeau du haut retiré (0.29.2) : la vague et les infectés restants sont dans le menu F7
  const majBadge = () => {
    const g = g0(); if (!g) return;
    if (S.vague === 0 || !sireneActive(g)) { badge.style.display = "none"; return; }
    const vivantsN = g.enemies.filter(e => e._zombie && e.alive).length + file.length;
    badge.style.display = "block";
    const prochaine = S.taille > 0 ? S.taille : 50 * (S.vague + 1);
    const theme = vagueEnCours?._theme;
    let txt = $t("VAGUE ") + S.vague + (theme ? " · " + theme.nom : "") + evoTexte() + " · " + vivantsN + $t(" infectés restants") + (file.length ? " (+" + file.length + $t(" en approche)") : "") + $t(" · prochaine : ") + prochaine;
    const titan = g.enemies.find(e => BOSS.has(e._zombie) && e.alive);
    if (titan) txt += " · " + TYPES[titan._zombie].nom.toUpperCase() + " " + Math.max(0, Math.round(100 * titan.hp / (titan.maxHp || 1))) + " %";
    if (vivantsN === 0 && S.auto !== "non" && !S.arretVagues) {
      if (S.auto === "nuit" && !nuit()) txt += $t(" · prochaine vague à la nuit");
      else txt += $t(" · prochaine vague dans ") + Math.max(0, Math.round(delaiVagues() - (g.time - S.derniere))) + " s";
    }
    badge.textContent = txt;
  };
  const touche = (ev) => {
    if (ev.key !== "F7") return;
    // F7 seulement au sol : au méga-vaisseau, F7 ouvre le Chantier naval
    const d = window.__director, auSol = d && d.active && (d.active === d.views?.planet || d.active === d.views?.tactical);
    if (!auSol) { if (p.style.display !== "none") { p.style.display = "none"; } return; }
    ev.preventDefault(); p.style.display = p.style.display === "none" ? "flex" : "none"; maj();
  };
  window.addEventListener("keydown", touche, true);
  const boucle = setInterval(tick, 1000);
  const boucle2 = setInterval(faireApparaitre, 250);
  const boucle3 = setInterval(grognements, 500);

  // --- événements du jeu (api.on) ---
  const offs = [() => document.getElementById("zombies-rubriques")?.remove(), () => TOURELLES.arreter(g0()), () => SONS_T.arreter(), () => PORTAILS.arreter(g0())];
  try {
    offs.push(api.on("shot", (tireur) => {
      if (tireur && tireur.side === "friendly" && tireur.pos && !tireur._zombie) noter(tireur.pos.x, tireur.pos.z, ag("agReperage") ? 70 : 45);
    }));
    offs.push(api.on("blast", (x, z, puissance, jeu, source) => {
      try { evoSouffle(x, z, puissance); } catch (_) {}
      if (source?._zombie || !Number.isFinite(x) || !Number.isFinite(z)) return;
      for (const z2 of vivants) if (z2.alive && Math.hypot(z2.pos.x - x, z2.pos.z - z) < 15) return; // tir sur les infectés eux-mêmes
      noter(x, z, (ag("agReperage") ? 130 : 90) * Math.max(0.5, Math.min(2, puissance ?? 1)));
    }));
    offs.push(api.on("structureWrecked", (jeu, st) => {
      const g = g0();
      if (g && st) for (const z of vivants) {
        if (z._zCible === st) { z._zCible = null; z._zNextTag = 0; }
        if (z.alive && Math.hypot(z.pos.x - st.x, z.pos.z - st.z) < 12) { ignorer(g, z, st, 120); z._zNextTag = 0; z._zLast = null; z._zApresRuine = g.time + 4; }
      }
      if (!g || !st || g.time - (st._zHit ?? -99) > 4) return;
      if (S.bilan) S.bilan.perdus++;
      const m = (st.def?.name || $t("Bâtiment")) + $t(" détruit par les infectés !");
      S.msg = m;
      try { g.alert?.(m, "warn", 4); } catch (_) {}
    }));
  } catch (err) { console.warn("[zombies] événements", err); }

  // --- diagnostic : window.__zombiesDebug() décrit l'état de chaque infecté ---
  window.__zombiesPerf = () => ({ squelettes: aSquelette.size, gisants: gisants.size, ms: S.msSquelettes, niveaux: [0, 1, 2].map(k => [...aSquelette, ...gisants].filter(e => e._zm?.os?.lod === k).length), tri: [...aSquelette, ...gisants].reduce((a, e) => a + (e.mesh?.visible ? (e._zm?.os?.peau?.geometry?.index?.count || 0) / 3 : 0), 0) });
  window.__zombiesDebug = () => {
    const g = g0(); if (!g) return null;
    const S2 = g.fob?.structures || [];
    return [...vivants].filter(e => e.alive).map(e => {
      const proche = S2.map(s2 => ({ s: s2, edge: Math.hypot(s2.x - e.pos.x, s2.z - e.pos.z) - rayonStructure(s2) })).sort((a, b) => a.edge - b.edge)[0];
      let libre = null; try { const f = g.nav.nearestFree(e.pos.x, e.pos.z, 6); libre = Array.isArray(f) ? Math.hypot(g.nav.minX + f[0] + 0.5 - e.pos.x, g.nav.minZ + f[1] + 0.5 - e.pos.z) : f ? Math.hypot(f.x - e.pos.x, f.z - e.pos.z) : null; } catch (_) {}
      return {
        type: e._zombie, pos: [Math.round(e.pos.x), Math.round(e.pos.z)],
        cible: e._zCible ? (e._zCible.kind || "unité") : null,
        procheStructure: proche ? { kind: proche.s.kind, edge: +proche.edge.toFixed(1), alive: proche.s.alive, built: proche.s.built, wrecked: !!proche.s.wrecked, ignoree: !!(e._zIgn && e._zIgn.has(proche.s)) } : null,
        immobileDepuis: e._zLast ? +(g.time - e._zLast.t).toFixed(1) : null,
        dernierCoup: e._zTouche !== undefined ? +(g.time - e._zTouche).toFixed(1) : null,
        ignores: e._zIgn ? e._zIgn.size : 0, debloque: e._zDebloque || 0, palier: e._zBloc || 0, sauts: e._zSaut || 0, detour: !!e._zDetour,
        decalageCelluleLibre: libre !== null ? +libre.toFixed(2) : null, chemin: e.path ? e.path.length : null,
      };
    });
  };

  // outil de test : window.__zombiesLargage() appelle un largage tout de suite
  window.__zombiesLargage = () => { const g = g0(); return g ? lancerLargage(g, true) : false; };
  window.__zombiesPoser = (type) => demarrerPlacement(type);
  // outil de test : window.__zombiesSpawn(x, z, "marcheur", 3) fait apparaître des infectés à un endroit précis
  window.__zombiesSpawn = (x, z, cle = "marcheur", n = 1) => {
    const g = g0(); if (!g) return 0; let k = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 2;
      const pt = g.nav.nearestFree(x + Math.cos(a) * r, z + Math.sin(a) * r, 6);
      const q = pt ? (Array.isArray(pt) ? { x: g.nav.minX + pt[0] + 0.5, z: g.nav.minZ + pt[1] + 0.5 } : pt) : null;
      if (q && creer(g, q.x, q.z, TYPES[cle] ? cle : "marcheur", null)) k++;
    }
    try { g.invalidateTargets?.(); } catch (_) {}
    return k;
  };

  // --- plafond d'infectés adaptatif selon les images par seconde ---
  // --- raccord portail / grillage ---
  const segmentsGrillage = (g) => (g.fob?.structures || []).filter(s => estGrillage(s) && !s.removed && !s.wrecked);
  // Le portail posé près d'une ligne de grillage se recale dans l'axe de cette ligne.
  const alignerPortail = (g, st) => {
    let best = null, dmin = 7;
    for (const f of segmentsGrillage(g)) { const d = Math.hypot(f.x - st.x, f.z - st.z); if (d < dmin) { dmin = d; best = f; } }
    if (!best) return;
    let yaw = best.yaw || 0;
    if (Math.abs(Math.cos(yaw - (st.yaw || 0))) < 0.5) return; // ligne perpendiculaire : on ne touche à rien
    const dx = Math.cos(yaw), dz = -Math.sin(yaw);               // axe x local de la ligne, dans le monde
    const t = (st.x - best.x) * dx + (st.z - best.z) * dz;
    const perp = Math.hypot(st.x - (best.x + dx * t), st.z - (best.z + dz * t));
    if (perp > 3) return;
    if (Math.cos(yaw - (st.yaw || 0)) < 0) yaw += Math.PI;        // garde le sens choisi par le joueur
    st.x = best.x + dx * t; st.z = best.z + dz * t; st.yaw = yaw;
    if (st.pos) { st.pos.x = st.x; st.pos.z = st.z; }
    if (st.g) { st.g.position.x = st.x; st.g.position.z = st.z; st.g.rotation.y = yaw; }
  };
  // De chaque côté, un panneau grillagé comble l'espace (jusqu'à 4 m) jusqu'au segment de grillage aligné le plus proche.
  const raccorder = (g, st) => {
    if (!MODELE?.creerRaccord || !st.g) return;
    const y = st.yaw || 0, c = Math.cos(y), s = Math.sin(y);
    const gaps = [0, 0];
    for (const f of segmentsGrillage(g)) {
      if (Math.abs(Math.sin((f.yaw || 0) - y)) > 0.17) continue;      // pas parallèle
      const dx = f.x - st.x, dz = f.z - st.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lz) > 0.6) continue;                               // pas dans l'axe
      const fin = Math.abs(lx) - 2.0;                                 // extrémité du segment la plus proche du portail
      const gap = fin - 2.6;
      if (gap > 0.1 && gap < 4) { const k = lx < 0 ? 0 : 1; gaps[k] = gaps[k] ? Math.min(gaps[k], gap) : gap; }
    }
    const cle = gaps.map(v => v.toFixed(2)).join("|");
    if (cle === st._zRaccCle && (st._zRacc || []).every(m => m.parent === st.g)) return;
    for (const m of st._zRacc || []) m.parent?.remove(m);
    st._zRacc = []; st._zRaccCle = cle; st._zGap = gaps;
    const ref = g.units.find(u => u.body && u.mesh)?.mesh; if (!ref) return;
    gaps.forEach((gap, k) => {
      if (!gap) return;
      const m = MODELE.creerRaccord(ref, gap + 0.1); if (!m) return;
      m.position.set((k ? 1 : -1) * (2.6 + gap / 2), 0, 0);
      st.g.add(m); st._zRacc.push(m);
    });
  };

  // --- portail grillagé : battants animés, ouverts pour les alliés, fermés aux infectés ---
  let portT = performance.now();
  const gererPortails = (g) => {
    const now = performance.now(), dt = Math.min(0.1, (now - portT) / 1000); portT = now;
    if (!MODELE?.creerVantaux) return;
    for (const st of g.fob?.structures || []) {
      if (st.kind !== KP) continue;
      const ok = st.built && st.alive && !st.wrecked && st.g;
      if (!ok) { if (st._zV) { st._zV.gauche.parent?.remove(st._zV.gauche); st._zV.droite.parent?.remove(st._zV.droite); st._zV = null; } continue; }
      if (!st._zV || st._zV.gauche.parent !== st.g) {
        const ref = g.units.find(u => u.body && u.mesh)?.mesh; if (!ref) continue;
        const v = MODELE.creerVantaux(ref, 5.2); if (!v) continue;
        st.g.add(v.gauche); st.g.add(v.droite); st._zV = v; st._zOuv = st._zOuv || 0;
      }
      if (!st._zAligne) { st._zAligne = true; alignerPortail(g, st); }
      if (now >= (st._zRaccAt || 0)) { st._zRaccAt = now + 1000; raccorder(g, st); }
      const y = st.yaw || 0, c = Math.cos(y), s = Math.sin(y);
      const local = (x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * c - dz * s, dx * s + dz * c]; };
      let allie = false;
      for (const u of g.units) {
        if (!u.alive || u.side !== "friendly" || u._zSoins || !u.pos) continue;
        const [lx, lz] = local(u.pos.x, u.pos.z);
        if (Math.abs(lx) < 3.4 && Math.abs(lz) < 5) { allie = true; break; }
      }
      st._zOuv = Math.max(0, Math.min(1, st._zOuv + (allie ? 1 : -1) * dt * 1.1));
      const a = st._zOuv * 1.5 * (1 - Math.pow(1 - st._zOuv, 2) * 0.0);
      st._zV.gauche.rotation.y = a; st._zV.droite.rotation.y = -a;
      // portail (presque) fermé : un infecté ne passe pas, il est repoussé et doit le défoncer
      if (st._zOuv < 0.6) for (const e of vivants) {
        if (!e.alive) continue;
        const [lx, lz] = local(e.pos.x, e.pos.z);
        if (lx > -2.75 - (st._zGap?.[0] || 0) && lx < 2.75 + (st._zGap?.[1] || 0) && Math.abs(lz) < 0.7) {
          const nz = (lz >= 0 ? 1 : -1) * 0.75;
          e.pos.x = st.x + lx * c + nz * s; e.pos.z = st.z - lx * s + nz * c;
          e._zCible = st; e._zNextTag = 0;
        }
      }
    }
  };

  // --- panneau de recrutement : apparaît quand le centre de recrutement est sélectionné ---
  const panneauRec = document.createElement("div");
  panneauRec.id = "zombies-recrutement";
  panneauRec.className = "ui-panel ui-panel--hostile";
  panneauRec.style.cssText = "position:fixed;right:14px;top:38%;z-index:99998;display:none;width:270px";
  const titreRec = document.createElement("header"); titreRec.className = "ui-panel__head";
  titreRec.innerHTML = $t('<span style="color:var(--hostile,#e0553f);font-size:16px;line-height:1">☣</span><h3 class="ui-panel__title">Caserne biohazard</h3>');
  const corpsRec = document.createElement("div"); corpsRec.className = "ui-panel__body";
  const infoRec = document.createElement("div"); infoRec.className = "ui-muted"; infoRec.style.cssText = "font-size:12px;margin:6px 0 0";
  panneauRec.append(titreRec, corpsRec);
  const boutonsRec = {};
  for (const [type, R] of Object.entries(RECRUES)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ui-btn ui-btn--sm ui-btn--block ui-btn--left";
    b.style.cssText = "width:100%;justify-content:flex-start;margin:3px 0";
    b.onclick = (ev) => { ev.stopPropagation(); const g = g0(); recruter(type, g?.fob?.sel || null); majPanneauRec(); infoRec.textContent = S.msg || ""; };
    b.onpointerdown = (ev) => ev.stopPropagation();
    corpsRec.append(b); boutonsRec[type] = b;
  }
  corpsRec.append(infoRec);
  panneauRec.onpointerdown = (ev) => ev.stopPropagation();
  document.body.appendChild(panneauRec);
  const majPanneauRec = () => {
    const g = g0(); if (!g) return;
    for (const [type, R] of Object.entries(RECRUES)) {
      const n = g.units.filter(u => u.alive && typeRecrue(u) === type).length;
      boutonsRec[type].textContent = R.nom + " — " + R.cout + $t(" ravit. (") + n + "/" + MAX_RECRUES + ")";
      boutonsRec[type].disabled = n >= MAX_RECRUES || (g.fob?.supply || 0) < R.cout;
    }
  };
  let selRec = null;
  const gererPanneauRec = (g) => {
    const sel = g.fob?.sel;
    const ok = sel && sel.kind === KR && sel.built && !sel.wrecked;
    if (ok !== (panneauRec.style.display === "block")) panneauRec.style.display = ok ? "block" : "none";
    if (ok && sel !== selRec) { infoRec.textContent = $t("Les recrues sortent par le sas."); }
    selRec = ok ? sel : null;
    if (ok) majPanneauRec();
  };


  // --- menu de construction : une icône et une étiquette par bâtiment du mod ---
  // Le jeu n'a pas d'icône pour les bâtiments des mods (petite maison) et coupe le nom au premier mot :
  // on remplace l'icône et l'étiquette des tuiles « mickael.zombies:* » quand le menu s'affiche.
  const TUILES = {
    decontamination: [$t("Décontam."), "M4 21h16M5 21V5h7M12 5v2M9 7h6l1 2H8zM10 12v2M12.5 12v3M15 12v2M10 17v2M15 17v2M12.5 18v2"],
    hopital: [$t("Hôpital"), "M2.5 20L12 5l9.5 15zM12 10.5v6M9 13.5h6M2.5 20h19"],
    grillage: [$t("Clôture"), "M4 21V8M12 21V8M20 21V8M4 10l8 8M12 10l-8 8M12 10l8 8M20 10l-8 8M3 5.5l1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5"],
    grillage_elec: [$t("Clôture élec."), "M4 21V5M20 21V5M4 9h4M4 13h3M4 17h4M16 9h4M17 13h3M16 17h4M13 4l-3.5 7.5h4L10 20"],
    portail: [$t("Portail"), "M3 21V4M21 21V4M3 6l7 2.5v10L3 21M21 6l-7 2.5v10L21 21M6 12l2 1M18 12l-2 1"],
    caserne_militaire: [$t("Caserne mil."), "M3 21V10l9-6 9 6v11M3 21h18M9 21v-6h6v6M12 4v-2.5M12 1.5h3.5v2H12M7.5 12.5h2M14.5 12.5h2"],
    recrutement: [$t("Caserne"), "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M18.5 6v7M15 9.5h7"],
    tour: [$t("Mirador"), "M8 21l1.5-10h5L16 21M7 11h10M8.5 7.5h7V11h-7zM8.5 7.5L12 4l3.5 3.5M9.3 16h5.4M17 8.5l4.5-3M17 9.5l4.5 1.5"],
    generateur: [$t("Générateur"), "M2.5 9h15v11h-15zM5 9V7.5M14 9V5h2.5M11 11l-2.5 4h3.5L9.5 19M17.5 12.5h3v5h-3M2.5 20h18"],
    sirene: [$t("Sirène"), "M12 22V11M9 22h6M10 11h4M8 6L3 4v6l5-2zM16 6l5-2v6l-5-2zM8 5h8v3H8zM12 5V3"],
    incinerateur: [$t("Incinérat."), "M3 21V11h11v10zM10 11V3h3.5v8M6 18.5c0-2 2-2.6 2-4.6 1.2 1 2.5 2.1 2.5 4.6a2.25 2.25 0 0 1-4.5 0zM16 21h5M18.5 21V16"],
  };
  // une seule icône pour tous les murs, une pour tous les portails, une pour toutes les tourelles
  const ICONES = { mur: "M3 20V8h3V5h3v3h1.5V5h3v3H15V5h3v3h3v12zM3 12h18M3 16h18M9 8v4M15 8v4M6 12v4M12 12v4M18 12v4M9 16v4M15 16v4", portail: TUILES.portail[1] };
  // tourelles : une icône militaire (affût et étoile, vert) et une icône apocalypse (crâne sur trépied, orange)
  const T_MIL = ["M6 21h12M8 21l2.5-5h3L16 21M12 16v-2M7 8h8v6H7zM15 9.5h7M15 12h7M7 11H4M11 1.2l.95 1.95 2.15.3-1.55 1.5.37 2.12L11 6.05l-1.92 1.02.37-2.12L7.9 3.45l2.15-.3z", "#a9c46c"];
  const T_APO = ["M3.5 9.6a7.2 7.2 0 1 1 14.4 0c0 2.6-1.1 4.2-3 5.2v3.7H6.5v-3.7c-1.9-1-3-2.6-3-5.2zM7 9.6a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0M11.9 9.6a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0M10.7 12.4v1M9.3 18.5v-2M12.1 18.5v-2M17.9 7.8h4.6M17.9 10.8h4.6M4 21.8h13.4", "#f0904a"];
  const APOCALYPSE = new Set(["recup", "brasier", "scies", "clous", "bobine"]);
  for (const [famille, noms] of Object.entries({
    mur: { fortune: $t("Barricade"), bois: $t("Rondins"), sacs: $t("Sacs"), toles: $t("Tôles"), epaves: $t("Épaves"), beton: $t("Béton"), pointes: $t("Pointes"), elec: $t("Électrifié"), conteneurs: $t("Conteneur"), rempart: $t("Rempart") },
    portail: { fortune: $t("P. fortune"), bois: $t("P. rondins"), sacs: $t("P. garde"), toles: $t("P. tôles"), epaves: $t("P. épaves"), beton: $t("P. blindé"), pointes: $t("P. pointes"), elec: $t("P. élec."), conteneurs: $t("P. conten."), rempart: $t("Herse") },
    tourelle: { jumelee: $t("Jumelée"), gatling: $t("Gatling"), grenades: $t("Grenades"), precision: $t("Précision"), roquettes: $t("Roquettes"), recup: $t("Récup'"), brasier: $t("Flammes"), scies: $t("Scies"), clous: $t("Cloueuse"), bobine: $t("Bobine") },
  })) for (const [n, nom] of Object.entries(noms)) TUILES[famille + "_" + n] = famille === "tourelle" ? [nom, ...(APOCALYPSE.has(n) ? T_APO : T_MIL)] : [nom, ICONES[famille]];
  // fiche d'une recrue : le jeu affiche le rôle de base (Rifleman, Recon…) ; on affiche le type de la caserne biohazard
  const habillerRoles = () => {
    const g = g0(); if (!g?.units) return;
    const recrueDe = (el) => {
      const pt = el.closest(".dz, .hud-card, .ui-panel")?.querySelector("[data-portrait]");
      const m = pt && /^u(\d+)$/.exec(pt.dataset.portrait || "");
      if (!m) return null;
      const id = Number(m[1]);
      const u = g.units.find(x => x.id === id) || g.squad?.find(x => x.id === id);
      const t = u ? typeRecrue(u) : null;
      if (!t) return null;
      // le nom affiché juste à côté doit être celui de la recrue (évite l'en-tête d'un autre panneau)
      const nomAff = (el.classList.contains("dz-role") ? el.closest(".dz-id")?.querySelector(".dz-name") : el.parentElement?.querySelector(".ui-panel__title"))?.textContent || "";
      const fin = String(u.name || "").split(" ").pop();
      return fin && nomAff.includes(fin) ? RECRUES[t] : null;
    };
    for (const el of document.querySelectorAll(".dz-role")) {     // soldat antichar de la caserne militaire
      const pt = el.closest(".dz, .hud-card, .ui-panel")?.querySelector("[data-portrait]");
      const m = pt && /^u(\d+)$/.exec(pt.dataset.portrait || "");
      const u = m && (g.squad || []).find(x => x.id === Number(m[1]));
      if (u && estAntichar(u) && el.textContent !== $t("Antichar")) { el.textContent = $t("Antichar"); el.title = $t("Soldat antichar de la caserne militaire"); }
    }
    for (const el of document.querySelectorAll(".dz-role, .ui-panel__sub")) {
      const R = recrueDe(el);
      if (R && el.textContent !== R.nom) { el.textContent = R.nom; el.title = $t("Recrue de la caserne biohazard"); }
    }
  };
  // onglet Zombie : il y a trop de tuiles pour une seule page, on les range en quatre rubriques
  const RUBRIQUES = [["bat", $t("Bâtiments")], ["mur", $t("Murs")], ["portail", $t("Portails")], ["tourelle", $t("Tourelles")]];
  let rubrique = "bat";
  const rubriqueDe = (k) => /^(mur|portail|tourelle)_/.exec(k)?.[1] || "bat";
  const ranger = (tuiles) => {
    const boite = tuiles[0]?.parentElement; let barre = document.getElementById("zombies-rubriques");
    if (!boite) { if (barre) barre.remove(); return; }
    if (!barre) { barre = document.createElement("div"); barre.id = "zombies-rubriques"; barre.style.cssText = "display:flex;gap:4px;padding:6px 8px 0;flex-wrap:wrap";
      for (const [k, nom] of RUBRIQUES) { const b = document.createElement("button"); b.type = "button"; b.dataset.zr = k; b.textContent = nom; b.className = "ui-btn ui-btn--sm"; b.onpointerdown = (ev) => ev.stopPropagation(); b.onclick = (ev) => { ev.stopPropagation(); rubrique = k; habillerTuiles(); }; barre.append(b); } }
    if (barre.nextElementSibling !== boite) boite.parentElement.insertBefore(barre, boite);
    for (const b of barre.children) { const on = b.dataset.zr === rubrique; b.setAttribute("aria-pressed", on); b.style.background = on ? "#e0a83a" : ""; b.style.color = on ? "#14181c" : ""; }
    for (const t of tuiles) { const v = rubriqueDe(t.dataset.k.slice(16)) === rubrique ? "" : "none"; if (t.style.display !== v) t.style.display = v; }
  };
  const habillerTuiles = () => {
    ranger([...document.querySelectorAll('button.hud-tile[data-k^="mickael.zombies:"]')].filter((b) => b.dataset.sub !== "recent"));
    for (const b of document.querySelectorAll('button.hud-tile[data-k^="mickael.zombies:"]')) {
      const T = TUILES[b.dataset.k.slice(16)]; if (!T) continue;
      const ic = b.querySelector(".hud-tile__ic"), wd = b.querySelector(".hud-tile__wd");
      // le jeu peut redessiner la tuile : on vérifie à chaque passage
      if (ic && !ic.querySelector("svg[data-z]")) ic.innerHTML = '<svg data-z="1" class="ui-icon ui-icon--26" viewBox="0 0 24 24" aria-hidden="true"' + (T[2] ? ' style="color:' + T[2] + '"' : "") + '><path d="' + T[1] + '"></path></svg>';
      if (wd && wd.textContent !== T[0]) { wd.textContent = T[0]; if (T[0].length > 10) { wd.style.fontSize = "10.5px"; wd.style.letterSpacing = "-0.2px"; } }
    }
  };
  // ============ CHUTES RÉALISTES (ragdoll procédural, 0.33) ============
  // À la mort, le jeu bascule le corps d'un bloc (« raide comme une planche »). Pour les infectés, on prend la main
  // sur la chute : genoux qui lâchent, bascule avec la gravité, rebond à l'impact, tronc et membres qui ballottent
  // sur des ressorts amortis, puis pose inerte tirée au hasard. Le jeu garde la glissade, le sang et les sons.
  // Le corps n'est figé (mis en commun par le jeu) qu'une fois la chute terminée.
  let ecritRag = false;   // vrai pendant nos propres écritures dans les verrous
  const verrouRot = (obj) => {
    const r = obj?.rotation; if (!r) return null;
    if (r._zv) { r._zv.on = true; return r._zv; }
    const st = { on: true };
    for (const k of ["x", "z"]) {
      Object.defineProperty(r, k, { configurable: true,
        get() { return this["_" + k]; },
        set(v) { if (st.on && !ecritRag) return; this["_" + k] = v; this._onChangeCallback?.(); } });
    }
    const set0 = r.set;
    r.set = function (x, y, z, o) {
      if (!st.on || ecritRag) return set0.call(this, x, y, z, o);
      if (y !== undefined) this._y = y;          // le jeu garde la main sur l'orientation (y)
      if (o !== undefined) this._order = o;
      this._onChangeCallback?.(); return this;
    };
    r._zv = st; return st;
  };
  const verrouY = (obj) => {
    const p = obj?.position; if (!p) return null;
    if (p._zv) { p._zv.on = true; return p._zv; }
    const st = { on: true }; let vy = p.y;
    Object.defineProperty(p, "y", { configurable: true, get() { return vy; }, set(v) { if (st.on && !ecritRag) return; vy = v; } });
    p._zv = st; return st;
  };
  const aleaR = (a, b) => a + Math.random() * (b - a);
  const ragdolls = new Set();
  const poseInerte = (R) => ({
    upX: aleaR(-0.35, 0.3), upZ: aleaR(-0.4, 0.4),
    jgX: aleaR(-0.6, 0.3), jgZ: aleaR(0.05, 0.45), jdX: aleaR(-0.6, 0.3), jdZ: aleaR(-0.45, -0.05),
    bgX: aleaR(-3.0, -0.2), bgZ: aleaR(0.2, 1.5), bdX: aleaR(-3.0, -0.2), bdZ: aleaR(-1.5, -0.2),
  });
  const ARTIC = [["up", "upper"], ["jg", "legL"], ["jd", "legR"], ["bg", "brasG"], ["bd", "brasD"]];
  const objArtic = (e, nom) => { const o = nom === "brasG" || nom === "brasD" ? e._zm?.[nom] : e.body?.[nom]; return o && !o.userData?.ph ? o : null; };
  const demarrerRag = (g, kc, e) => {
    if (!e?.mesh || !e.body?.upper || !e._zm || e._zRag || BOSS.has(e._zombie) || e._zRampant) return;
    const l = kc?.bodies?.get?.(e);
    if (l) { l.variant = null; l.crawlLeft = 0; l.crawler = false; }   // nos chutes remplacent « buckle », « slump », « dying »
    if (e._zm.os) return;                                              // squelette souple : la chute est gérée par squelette.js
    const R = { t: 0, lastT: g.time, air: !!l?.air, th: e.mesh.rotation.x || 0, thv: aleaR(0.6, 1.6), rebonds: 0, pose: false, posee: -1,
      buckle: !l?.air && Math.random() < 0.5, y0: e.mesh.position.y, rzF: aleaR(-0.35, 0.35), j: {}, cible: null, fini: false, flail: 0 };
    for (const [k, nom] of ARTIC) {
      const o = objArtic(e, nom); if (!o) continue;
      R.j[k + "X"] = { a: o.rotation.x, v: 0 }; R.j[k + "Z"] = { a: o.rotation.z, v: 0 };
    }
    R.cible = poseInerte(R);
    R.vm = R.air ? null : { r: verrouRot(e.mesh), y: verrouY(e.mesh) };
    for (const nom of ["upper", "legL", "legR"]) verrouRot(e.body[nom]);
    e._zRag = R; ragdolls.add(e);
  };
  const relacherRag = (e) => {
    const R = e._zRag; if (!R) return;
    for (const o of [e.mesh, e.body?.upper, e.body?.legL, e.body?.legR]) { if (o?.rotation?._zv) o.rotation._zv.on = false; }
    if (e.mesh?.position?._zv) e.mesh.position._zv.on = false;
    R.fini = true; ragdolls.delete(e);
  };
  const ecrire = (o, x, z) => { if (!o) return; ecritRag = true; try { o.rotation.x = x; o.rotation.z = z; } finally { ecritRag = false; } };
  const pasRag = (e, R, dt, kc) => {
    const l = kc?.bodies?.get?.(e);
    // projeté par une explosion : le jeu gère le vol, nous les membres
    if (l?.air && !R.air) { R.air = true; if (R.vm) { R.vm.r.on = false; R.vm.y.on = false; } }
    if (R.air && !l?.air) { R.air = false; R.pose = true; R.posee = R.t; R.cible = poseInerte(R); for (const k in R.j) R.j[k].v += aleaR(-5, 5); }
    R.t += dt;
    const PI2 = Math.PI / 2;
    let T = R.cible, k = 70, c = 8;
    if (!R.air && R.vm) {
      if (R.buckle && R.t < 0.24) {                               // les genoux lâchent d'abord
        const f = R.t / 0.24;
        R.dy = -0.3 * f * f; R.th = Math.min(R.th + 0.4 * dt, 0.15);
        T = { ...R.cible, jgX: -1.25, jdX: -1.2, upX: 0.35 }; k = 90;
      } else if (!R.pose) {                                        // bascule sous la gravité
        const acc = 9.5 * Math.sin(Math.max(R.th, 0.06)) + 1.6;
        R.thv += acc * dt; R.th += R.thv * dt;
        R.j.upX && (R.j.upX.v -= acc * 0.35 * dt);                  // le tronc traîne derrière
        if (R.th >= PI2) {
          R.th = PI2;
          const choc = Math.min(1.5, R.thv / 4);
          if (R.thv > 1.6 && R.rebonds < 2) { R.thv = -R.thv * 0.22; R.rebonds++; }
          else { R.thv = 0; R.pose = true; R.posee = R.t; }
          // impact : le tronc claque, bras et jambes rebondissent
          if (R.j.upX) R.j.upX.v += aleaR(2.5, 5) * choc;
          for (const kk of ["bgX", "bgZ", "bdX", "bdZ"]) if (R.j[kk]) R.j[kk].v += aleaR(-9, 9) * choc;
          for (const kk of ["jgX", "jdX", "jgZ", "jdZ"]) if (R.j[kk]) R.j[kk].v += aleaR(-3, 3) * choc;
        }
        T = R.th < 1.1 ? { ...R.cible, bgX: -2.3, bdX: -2.2, jgX: R.buckle ? -0.8 : -0.25, jdX: R.buckle ? -0.7 : -0.15 } : R.cible;   // réflexe : les bras se tendent
        R.dy = (R.dy || 0) * Math.max(0, 1 - 3 * dt);
      }
      const f = Math.max(0, Math.min(1, R.th / PI2));
      ecritRag = true;
      try { e.mesh.rotation.x = R.th; e.mesh.rotation.z = R.rzF * f; e.mesh.position.y = R.y0 + (R.dy || 0) * (1 - f); } finally { ecritRag = false; }
    } else if (R.air) {                                            // en vol : les membres battent
      if ((R.flail -= dt) <= 0) { R.flail = 0.15; R.cible = poseInerte(R); }
      k = 45; c = 5;
    }
    if (R.pose && R.t - R.posee > 0.7) c = 16;                     // le corps se calme
    // ressorts amortis (pas fixes de 1/120 s pour rester stable)
    let reste = dt;
    while (reste > 1e-4) {
      const h = Math.min(reste, 1 / 120); reste -= h;
      for (const kk in R.j) { const J = R.j[kk], tgt = T[kk]; if (tgt === undefined) continue; J.v += (k * (tgt - J.a) - c * J.v) * h; J.a += J.v * h; }
    }
    for (const [kk, nom] of ARTIC) if (R.j[kk + "X"]) ecrire(objArtic(e, nom), R.j[kk + "X"].a, R.j[kk + "Z"].a);
    if (R.pose && R.t - R.posee > 1.3 && !R.air) R.fini = true;   // pose finale gardée (verrous en place)
  };
  const animerRagdolls = (g) => {
    if (!ragdolls.size) return;
    const kc = g.pr?.__kc;
    for (const e of ragdolls) {
      const R = e._zRag;
      if (!R || e.alive || e.gone || e.buried || e.carriedBy || e.burialWorker) { relacherRag(e); continue; }
      if (R.fini) { if (kc?.bodies?.get?.(e)?.air) { R.fini = false; R.lastT = g.time; } else continue; }   // cadavre soufflé par une explosion : ça repart
      const dt = Math.max(0, Math.min(0.1, g.time - R.lastT)); R.lastT = g.time;
      if (dt > 0) try { pasRag(e, R, dt, kc); } catch (err) { relacherRag(e); if (!S._errRag) { S._errRag = 1; console.warn("[zombies] ragdoll", err); } }
    }
  };
  // branchement sur le système de chutes du jeu (vérifié chaque seconde : il peut être recréé)
  const brancherRagdoll = (g) => {
    const kc = g.pr?.__kc;
    if (!kc || kc._zRagHook || typeof kc.onFall !== "function") return;
    const onFall0 = kc.onFall, poolNext0 = kc.poolNext;
    kc.onFall = function (s, t, mort) {
      const r = onFall0.apply(this, arguments);
      try { if (mort && s?._zombie && S.ragdoll === "oui") demarrerRag(g0() || g, this, s); } catch (err) { console.warn("[zombies] ragdoll", err); }
      return r;
    };
    // le jeu fige les cadavres (géométrie commune) : on attend la fin de nos chutes
    if (typeof poolNext0 === "function") kc.poolNext = function (s) {
      const q = this.poolQ;
      if (q && q.length) {
        let n = q.length;
        while (n-- > 0 && q[0]?._zRag && !q[0]._zRag.fini) q.push(q.shift());
        if (q[0]?._zRag && !q[0]._zRag.fini) return;
      }
      return poolNext0.call(this, s);
    };
    kc._zRagHook = true;
  };

  let arretFps = false, fpsN = 0, fpsT = performance.now();
  const boucleFps = () => {
    if (arretFps) return;
    fpsN++;
    const gj = g0();
    if (gj) for (const u of gj.units) if (u._zSoins && u.mesh?.visible) cacher(u, true);
    if (gj) try { animerMarcheursPA(gj); } catch (err) { if (!S._errPA) { S._errPA = 1; console.warn("[zombies] marcheurs animés", err); } }
    if (gj && INF && fpsN % 5 === 0) try { regleDetail(gj); } catch (err) { if (!S._errDet) { S._errDet = 1; console.warn("[zombies] détail", err); } }
    const tSq = performance.now(); if (gj) try { animerSquelettes(gj); } catch (err) { if (!S._errSq) { S._errSq = 1; console.warn("[zombies] squelette", err); } }
    S.msSquelettes = (S.msSquelettes || 0) * 0.95 + (performance.now() - tSq) * 0.05;
    if (gj && GORE) try { const tg = performance.now(); GORE.pas(Math.min(0.05, (tg - (S._goreT || tg)) / 1000)); S._goreT = tg; } catch (err) { if (!S._errGore2) { S._errGore2 = 1; console.warn("[zombies] démembrement", err); } }
    if (gj) try { animerRagdolls(gj); } catch (err) { if (!S._errRag) { S._errRag = 1; console.warn("[zombies] ragdoll", err); } }
    if (gj) try { gererPortails(gj); } catch (err) { console.warn("[zombies] portail", err); }
    if (gj) try { PORTAILS.animer(gj); } catch (err) { if (!S._errPrt) { S._errPrt = 1; console.warn("[zombies] portails", err); } }
    if (gj) try { DETOURS.passer(gj); } catch (err) { if (!S._errCtr) { S._errCtr = 1; console.warn("[zombies] contournement", err); } }
    if (gj) try { TOURELLES.animer(gj); } catch (err) { if (!S._errTrl) { S._errTrl = 1; console.warn("[zombies] tourelles", err); } }
    if (gj) try { animerTours(gj); } catch (err) { console.warn("[zombies] projecteur", err); }
    if (gj) try { animerLargage(gj); } catch (err) { console.warn("[zombies] hélicoptère", err); }
    if (gj) for (const u of gj.units) if (u._zRecrue && u._zRecrue !== "tireur" && u.alive) { if (u._lowProne) u._lowProne = false; if (u.forceProne) u.forceProne = 0; }
    if (gj && MODELE?.poseSoldat && fpsN % 6 === 0) for (const u of gj.units) if (u._zTenueMesh) {
      const tir = !!(u.target && u.target.alive !== false) || (gj.time - (u.lastShot ?? -99) < 2.5);
      MODELE.poseSoldat(u, tir);
    }
    if (gj && fpsN % 10 === 0) try { surveillerSelectionCM(gj); } catch (err) { if (!S._errCM) { S._errCM = 1; console.warn("[zombies] caserne militaire", err); } }
    if (gj && fpsN % 10 === 0) try { gererPanneauRec(gj); } catch (err) { console.warn("[zombies] panneau", err); }
    try { const gT = g0(); if (gT) gererTransports(gT); } catch (err) { if (!S._errTr) { S._errTr = 1; console.warn("[zombies] transport des corps", err); } }
    if (fpsN % 6 === 0) try { habillerRoles(); } catch (_) {}
    if (performance.now() - (S._tuilesT || 0) > 120) try { S._tuilesT = performance.now(); habillerTuiles(); } catch (err) { console.warn("[zombies] tuiles", err); }
    if (gj && assiegees.size) for (const st of assiegees) {
      if (st.wrecked || !st.alive || st.removed || gj.time - (st._zHit ?? -99) > 4) { assiegees.delete(st); st._zHpMin = undefined; continue; }
      if (st.hp > st._zHpMin) st.hp = st._zHpMin;
    }
    const t = performance.now();
    if (t - fpsT >= 3000) {
      const dt = t - fpsT, fps = fpsN * 1000 / dt;
      fpsN = 0; fpsT = t;
      if (dt < 6000 && !document.hidden) {
        S.fps = Math.round(fps);
        if (S.adaptatif === "oui") {
          if (fps >= 52 && vivants.size >= MAX_VIVANTS * 0.8) MAX_VIVANTS = Math.min(140, MAX_VIVANTS + 10);
          else if (fps <= 32) MAX_VIVANTS = Math.max(40, MAX_VIVANTS - 15);
        }
      }
    }
    requestAnimationFrame(boucleFps);
  };
  requestAnimationFrame(boucleFps);

  return () => { try { debrancherJet(); } catch (_) {} try { arreterSirene(); } catch (_) {} try { nettoyerLargage(); } catch (_) {} try { nettoyerPose(); } catch (_) {} panneauRec.remove(); delete window.__zombiesDebug; delete window.__zombiesPerf; delete window.__zombiesSpawn; delete window.__zombiesLargage; delete window.__zombiesPoser; delete window.__zombiesCaserne; arretFps = true; offs.forEach(f => { try { f(); } catch (_) {} }); clearInterval(boucle); clearInterval(boucle2); clearInterval(boucle3); window.removeEventListener("pointerdown", amorcer, true); window.removeEventListener("keydown", amorcer, true); badge.remove(); window.removeEventListener("keydown", touche, true); window.removeEventListener("pointerdown", pointerCM, true); window.removeEventListener("keydown", clavierCM, true); try { fermerCM(); } catch (_) {} p.remove(); if (audioHurleur) { audioHurleur.pause(); audioHurleur.currentTime = 0; } };
}
