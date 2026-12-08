// Mod Zombies v0.2.1 : base = Zélotes du culte (corps à corps, sans peur), teintés
// Nouveautés : difficulté croissante, vagues de nuit, Cracheur / Hurleur / Explosif,
// direction des vagues, boss toutes les 5 vagues, compteur de survie.

const TYPES = {
  marcheur:  { nom: "Infecté",   role: "zealot",  hp: 60,  v: 2.3, taille: 1.0,  teinte: 0x7fb069 },
  coureur:   { nom: "Coureur",   role: "zealot",  hp: 35,  v: 5.4, taille: 0.95, teinte: 0xb6c94a },
  colosse:   { nom: "Colosse",   role: "zealot",  hp: 260, v: 2.0, taille: 1.3,  teinte: 0x4f7a4a },
  cracheur:  { nom: "Cracheur",  role: "raider",  hp: 40,  v: 2.6, taille: 1.0,  teinte: 0x4fd0a0, mode: "assault" },
  hurleur:   { nom: "Hurleur",   role: "zealot",  hp: 70,  v: 2.5, taille: 1.05, teinte: 0xa070c8 },
  explosif:  { nom: "Explosif",  role: "zealot",  hp: 50,  v: 4.0, taille: 1.1,  teinte: 0xe08a3c },
  boss:      { nom: "Titan",     role: "zealot",  hp: 900, v: 2.4, taille: 1.7,  teinte: 0x2f4f2f },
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
  const S = { diff: "normal", dir: "groupes", auto: "non", intervalle: 90, taille: 0, // taille 0 = automatique
              vague: 0, tues: 0, survecues: 0, derniere: 0, msg: "", nuitAvant: false };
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
    e._zombie = cle;
    e.name = t.nom + " " + Math.floor(Math.random() * 900 + 100);
    const pv = Math.round(t.hp * d.pv * (1 + Math.min(1.5, 0.06 * Math.max(0, S.vague - 1))));
    e.maxHp = pv; e.hp = pv; e.speed = t.v * d.vit; e.fearless = true;
    try { if (e.mesh && t.taille !== 1) e.mesh.scale.multiplyScalar(t.taille); } catch (_) {}
    teinter(e, t.teinte);
    e._lotVague = lot; e._hurlerT = 0;
    vivants.add(e);
    if (lot) lot.add(e);
    return e;
  };

  const point = (g, a, angle, dmin, dmax) => {
    const d = dmin + Math.random() * (dmax - dmin);
    const p = g.nav.nearestFree(a.pos.x + Math.cos(angle) * d, a.pos.z + Math.sin(angle) * d, 8);
    if (!p) return null;
    return { x: Array.isArray(p) ? p[0] : p.x, z: Array.isArray(p) ? p[1] : p.z };
  };

  // --- lancer une vague ---
  const vague = (manuel) => {
    const g = g0(); if (!g) return;
    const a = ancre(g);
    if (!a) { S.msg = "Aucun Dropnaut au sol : pas de vague."; return; }
    S.vague++;
    const d = D();
    let n = S.taille > 0 ? S.taille : Math.round(d.base * (1 + d.croiss * (S.vague - 1)));
    n = Math.min(n, 90);
    // direction de la vague
    let cap = null;
    if (S.dir === "hasard") cap = Math.random() * Math.PI * 2;
    else if (ANGLES[S.dir] !== undefined) cap = ANGLES[S.dir];
    const lot = new Set(); vagueEnCours = lot;
    const boss = S.vague % 5 === 0;
    let ok = 0, nbGroupes = 0;
    if (S.dir === "groupes") {
      // La vague se divise en plusieurs groupes, chacun sur un point différent
      // (angle différent, et pas forcément autour du même Dropnaut).
      nbGroupes = Math.min(6, 3 + (S.vague >= 4 ? 1 : 0) + (S.vague >= 8 ? 1 : 0) + (n >= 40 ? 1 : 0));
      const decal = Math.random() * Math.PI * 2;
      const centres = [];
      for (let k = 0; k < nbGroupes; k++) {
        const ang = decal + (k / nbGroupes) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const ref = ancre(g) || a;
        const c = point(g, ref, ang, 42, 64);
        if (c) centres.push(c);
      }
      if (!centres.length) centres.push(point(g, a, 0, 42, 64) || { x: a.pos.x + 45, z: a.pos.z });
      nbGroupes = centres.length;
      for (let i = 0; i < n; i++) {
        const c = centres[i % nbGroupes];
        const j = Math.random() * Math.PI * 2, r = Math.random() * 7;
        const pt = g.nav.nearestFree(c.x + Math.cos(j) * r, c.z + Math.sin(j) * r, 6);
        if (!pt) continue;
        try { creer(g, Array.isArray(pt) ? pt[0] : pt.x, Array.isArray(pt) ? pt[1] : pt.z, tirer(S.vague), lot); ok++; } catch (err) { console.warn("[zombies]", err); }
      }
      if (boss) {
        const c = centres[Math.floor(Math.random() * centres.length)];
        try { creer(g, c.x, c.z, "boss", lot); ok++; } catch (err) { console.warn("[zombies] boss", err); }
      }
    } else {
      for (let i = 0; i < n; i++) {
        const angle = cap === null ? Math.random() * Math.PI * 2 : cap + (Math.random() - 0.5) * 1.2;
        const p = point(g, a, angle, 40, 62);
        if (!p) continue;
        try { creer(g, p.x, p.z, tirer(S.vague), lot); ok++; } catch (err) { console.warn("[zombies]", err); }
      }
      if (boss) {
        const p = point(g, a, cap === null ? Math.random() * Math.PI * 2 : cap, 55, 70);
        if (p) { try { creer(g, p.x, p.z, "boss", lot); ok++; } catch (err) { console.warn("[zombies] boss", err); } }
      }
    }
    try { g.invalidateTargets && g.invalidateTargets(); } catch (_) {}
    S.derniere = g.time;
    const lieu = S.dir === "groupes" ? "en " + nbGroupes + " groupes, de points différents" : cap === null ? "de partout" : "du côté " + (S.dir === "hasard" ? "d'une direction inconnue" : S.dir);
    S.msg = "Vague " + S.vague + " : " + ok + " infectés arrivent " + lieu + (boss ? ", avec un TITAN !" : " !");
    try { g.alert && g.alert((boss ? "Un Titan mène la horde ! " : "Une horde approche ! ") + "Vague " + S.vague, "warn", 6); } catch (_) {}
  };

  const supprimer = () => {
    const g = g0(); let n = 0;
    g.enemies.forEach(e => { if (e._zombie && e.alive) { e._silence = true; try { e.damage(99999, null, g, { zone: "torso" }); n++; } catch (_) {} } });
    S.msg = n + " infectés supprimés.";
  };

  const raz = () => { S.vague = 0; S.tues = 0; S.survecues = 0; S.msg = "Compteurs remis à zéro."; };

  // --- tick 1 fois/seconde : morts, explosions, hurleurs, vagues auto ---
  const tick = () => {
    const g = g0(); if (!g || !g.enemies) return;
    for (const e of [...vivants]) {
      if (e.alive) {
        if (e._zombie === "hurleur" && g.time - e._hurlerT > 14 && vivants.size < 120) {
          e._hurlerT = g.time;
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
      if (e._zombie === "explosif") {
        try { g.explode(e.pos.x, e.pos.z, 55, 4, null); } catch (err) { console.warn("[zombies] explosion", err); }
      }
    }
    // une vague est survécue quand tous ses infectés sont morts
    if (vagueEnCours && vagueEnCours.size > 0) {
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
  const tailles = { 0: "Automatique (selon difficulté)", 5: "5 infectés", 15: "15 infectés", 30: "30 infectés", 60: "60 infectés" };
  const intervalles = { 45: "Toutes les 45 s", 90: "Toutes les 90 s", 180: "Toutes les 3 min" };
  p.append(
    titre,
    liste("Difficulté :", Object.fromEntries(Object.entries(DIFFS).map(([k, v]) => [k, v.nom])), "diff"),
    liste("Direction des vagues :", DIRS, "dir"),
    liste("Taille de la vague :", tailles, "taille", () => { S.taille = +S.taille; }),
    liste("Vagues automatiques :", { non: "Désactivées", intervalle: "Régulières (jour et nuit)", nuit: "La nuit seulement" }, "auto", () => { const g = g0(); if (g) S.derniere = g.time; }),
    liste("Délai entre vagues :", intervalles, "intervalle", () => { S.intervalle = +S.intervalle; }),
    btn("Lancer une vague maintenant", () => vague(true)),
    btn("Supprimer tous les infectés", supprimer),
    btn("Remettre les compteurs à zéro", raz),
    info, stats
  );
  const maj = () => {
    const g = g0(); const n = g ? g.enemies.filter(e => e._zombie && e.alive).length : 0;
    info.textContent = S.msg;
    stats.textContent = "Vague n° " + S.vague + " · survécues : " + S.survecues + " · infectés tués : " + S.tues + " · en vie : " + n + (nuit() ? " · NUIT" : "");
  };
  document.body.appendChild(p);
  const touche = (ev) => {
    if (ev.key === "F7") { ev.preventDefault(); p.style.display = p.style.display === "none" ? "block" : "none"; maj(); }
  };
  window.addEventListener("keydown", touche, true);
  const boucle = setInterval(tick, 1000);

  return () => { clearInterval(boucle); window.removeEventListener("keydown", touche, true); p.remove(); };
}
