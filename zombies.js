// Mod Zombies v0.1.0 — base : les Zélotes du culte (corps à corps, sans peur)
const TYPES = {
  marcheur: { nom: "Infecté",  hp: 60,  vitesse: 2.3, taille: 1.0, poids: 6, teinte: 0x7fb069 },
  coureur:  { nom: "Coureur",  hp: 35,  vitesse: 5.4, taille: 0.95, poids: 3, teinte: 0xb6c94a },
  colosse:  { nom: "Colosse",  hp: 260, vitesse: 2.0, taille: 1.3, poids: 1, teinte: 0x4f7a4a },
};

export default function setup(api) {
  const g0 = () => window.__game;
  let auto = false, intervalle = 90, taille = 15, derniere = 0, msg = "";
  const vivants = new Set();

  const tirer = () => {
    let r = Math.random() * 10, c = 0;
    for (const [k, t] of Object.entries(TYPES)) { c += t.poids; if (r < c) return k; }
    return "marcheur";
  };

  // Point d'ancrage : un Dropnaut au sol tiré au hasard (le groupe peut être très étalé)
  const centre = (g) => {
    const u = g.units.filter(x => x.alive && !x.extracted && !x.mounted && x.side === "friendly" && !x.civilian && !x.colonist);
    if (!u.length) return null;
    const a = u[Math.floor(Math.random() * u.length)];
    return { x: a.pos.x, z: a.pos.z, n: u.length };
  };

  const teinter = (e, couleur) => {
    try {
      e.mesh.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const copies = mats.map(m => { const c = m.clone(); if (c.color) c.color.lerp({ r: ((couleur >> 16) & 255) / 255, g: ((couleur >> 8) & 255) / 255, b: (couleur & 255) / 255 }, 0.6); return c; });
        o.material = Array.isArray(o.material) ? copies : copies[0];
      });
    } catch (err) { console.warn("[zombies] teinte", err); }
  };

  const creer = (g, x, z, cle) => {
    const t = TYPES[cle];
    const e = g.spawnEnemy(x, z, { mode: "swarm" }, "zealot");
    e._zombie = cle;
    e.name = t.nom + " " + Math.floor(Math.random() * 900 + 100);
    e.maxHp = t.hp; e.hp = t.hp; e.speed = t.vitesse; e.fearless = true;
    try { if (e.mesh && t.taille !== 1) e.mesh.scale.multiplyScalar(t.taille); } catch (_) {}
    teinter(e, t.teinte);
    vivants.add(e);
    return e;
  };

  const vague = (n) => {
    const g = g0(); if (!g) return;
    const c = centre(g);
    if (!c) { msg = "Aucun Dropnaut au sol : pas de vague."; return; }
    let ok = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 20;
      const p = g.nav.nearestFree(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, 8);
      if (!p) continue;
      const px = Array.isArray(p) ? p[0] : p.x, pz = Array.isArray(p) ? p[1] : p.z;
      try { creer(g, px, pz, tirer()); ok++; } catch (err) { console.warn("[zombies]", err); }
    }
    try { g.invalidateTargets && g.invalidateTargets(); } catch (_) {}
    derniere = g.time;
    msg = ok + " infectés arrivent !";
    try { g.alert && g.alert("Une horde d'infectés approche !", "warn", 6); } catch (_) {}
  };

  const supprimer = () => {
    const g = g0(); let n = 0;
    g.enemies.forEach(e => { if (e._zombie && e.alive) { try { e.damage(99999, null, g, { zone: "torso" }); n++; } catch (_) {} } });
    msg = n + " infectés supprimés.";
  };

  // --- panneau (F7) ---
  const css = "position:fixed;top:60px;right:16px;z-index:99999;width:250px;background:rgba(15,25,15,.93);color:#cfe8c4;border:1px solid #5a8a4a;border-radius:8px;padding:10px;font:13px system-ui,sans-serif;display:none";
  const p = document.createElement("div"); p.id = "zombies-menu"; p.style.cssText = css;
  const btn = (txt, fn) => { const b = document.createElement("button"); b.textContent = txt; b.style.cssText = "display:block;width:100%;margin:4px 0;padding:6px;background:#2d4a26;color:#e6f5de;border:1px solid #5a8a4a;border-radius:5px;cursor:pointer"; b.onclick = (ev) => { ev.stopPropagation(); fn(b); maj(); }; return b; };
  const info = document.createElement("div"); info.style.cssText = "margin-top:6px;font-size:12px;opacity:.85;min-height:2.6em";
  const titre = document.createElement("b"); titre.textContent = "Zombies (F7)";
  const sel = document.createElement("select"); sel.style.cssText = "width:100%;margin:4px 0;padding:4px";
  [5, 15, 30, 60].forEach(n => { const o = document.createElement("option"); o.value = n; o.textContent = "Taille de la vague : " + n; if (n === taille) o.selected = true; sel.appendChild(o); });
  sel.onchange = () => { taille = +sel.value; };
  const bAuto = btn("Vagues automatiques : NON", () => { auto = !auto; derniere = (g0() || {}).time || 0; });
  p.append(titre, sel, btn("Lancer une vague", () => vague(taille)), bAuto, btn("Supprimer tous les infectés", supprimer), info);
  const maj = () => {
    const g = g0(); const n = g ? g.enemies.filter(e => e._zombie && e.alive).length : 0;
    bAuto.textContent = "Vagues automatiques : " + (auto ? "OUI (toutes les " + intervalle + " s)" : "NON");
    info.textContent = msg + (msg ? " " : "") + "Infectés en vie : " + n;
  };
  document.body.appendChild(p);
  const touche = (ev) => {
    if (ev.key === "F7") { ev.preventDefault(); p.style.display = p.style.display === "none" ? "block" : "none"; maj(); }
  };
  window.addEventListener("keydown", touche, true);

  const boucle = setInterval(() => {
    const g = g0(); if (!g) return;
    if (auto && g.time - derniere > intervalle) vague(taille);
    if (p.style.display !== "none") maj();
  }, 1000);

  api.registerSystem && 0;
  return () => { clearInterval(boucle); window.removeEventListener("keydown", touche, true); p.remove(); };
}
