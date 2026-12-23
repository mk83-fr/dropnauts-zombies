// Vos soldats et colons contournent les tourelles et les bâtiments du mod, même posés sur leur trajet.
// Le jeu garde le trajet calculé avant la pose : la personne entrait dans la tourelle, reculait, puis recommençait.
const SOLIDE = (st) => !!st.def?.size && !st.removed && !st.wrecked && !st.def.virtual && (st.def.nav || 0) > 0 && (String(st.kind).startsWith("mickael.zombies:") || st.kind === "turret" || !!st.def.defGun);
const LIBRE = (u) => u.alive && !u.dead && !u.downed && u.pos && u.side === "friendly" && !u.isVehicle && !u.mounted && !u.indoors && !u._gar && !u.carriedBy && !u.boarded && !u.extracted;
const MARGE = 0.36; // largeur d'une personne, un peu moins que les 0,4 m du jeu : un coin à 0,5 m passe toujours
// position dans le repère du bâtiment
const local = (B, x, z) => { const a = x - B.x, b = z - B.z; return [a * B.c - b * B.s, a * B.s + b * B.c]; };
const dedans = (B, x, z, m = 0) => { const p = local(B, x, z); return Math.abs(p[0]) < B.w + m && Math.abs(p[1]) < B.d + m; };
// le segment coupe-t-il l'emprise ?
export function coupe(B, x0, z0, x1, z1) {
  const p = local(B, x0, z0), q = local(B, x1, z1), h = [B.w + MARGE, B.d + MARGE]; let a = 0, b = 1;
  for (let i = 0; i < 2; i++) { const v = q[i] - p[i]; if (Math.abs(v) < 1e-9) { if (Math.abs(p[i]) >= h[i]) return false; continue; } let s = (-h[i] - p[i]) / v, t = (h[i] - p[i]) / v; if (s > t) [s, t] = [t, s]; a = Math.max(a, s); b = Math.min(b, t); if (a >= b) return false; }
  return true;
}
export function creerContournement() {
  const etat = { detours: 0, sorties: 0, postes: 0 }, vus = new WeakMap(); let T0 = null, prochain = 0, liste = [], sorties = new Map();
  const libre = (n, x, z, r) => { const f = n.nearestFree(x, z, r); return f ? (Array.isArray(f) ? { x: n.minX + f[0] + 0.5, z: n.minZ + f[1] + 0.5 } : { x: f.x, z: f.z }) : null; };
  const barre = (B, u) => { let x = u.pos.x, z = u.pos.z; for (const q of u.path || []) { if (Number.isFinite(q.x) && coupe(B, x, z, q.x, q.z)) return true; x = q.x; z = q.z; } return false; };
  // tour du bâtiment par ses coins, le plus court des deux côtés ; immédiat, alors que le calcul du jeu peut attendre plus d'une seconde
  const tour = (n, B, a, b) => {
    const w = B.w + 0.5, d = B.d + 0.5, C = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => ({ x: B.x + x * B.c + z * B.s, z: B.z - x * B.s + z * B.c }));
    const net = (p, q) => { if (coupe(B, p.x, p.z, q.x, q.z)) return false; const L = Math.hypot(q.x - p.x, q.z - p.z), k = Math.ceil(L / 0.4); for (let i = 1; i <= Math.min(k, 40); i++) if (n.at(p.x + (q.x - p.x) * i / k, p.z + (q.z - p.z) * i / k) !== 0) return false; return true; };
    let mieux = null, long = Infinity;
    for (let i = 0; i < 4; i++) { if (!net(a, C[i])) continue; for (const s of [1, 3]) { let L = Math.hypot(C[i].x - a.x, C[i].z - a.z), p = C[i]; const ch = [p];
      for (let k = 0; k < 3; k++) { if (net(p, b)) { const T = L + Math.hypot(b.x - p.x, b.z - p.z); if (T < long) { long = T; mieux = ch.slice(); } break; } const q = C[(i + s * (k + 1)) % 4]; if (!net(p, q)) break; L += Math.hypot(q.x - p.x, q.z - p.z); ch.push(p = q); } } }
    return mieux;
  };
  // vrai si le trajet est de nouveau libre
  const refaire = (g, u, de) => {
    const n = g.nav, vieux = u.path; if (!vieux?.length) return true; let ch = [], a = de, bon = true; const dernier = vieux[vieux.length - 1], fin = n.at(dernier.x, dernier.z) === 0 ? dernier : libre(n, dernier.x, dernier.z, 6); if (!fin) return true;
    if (de !== u.pos) ch.push({ x: de.x, z: de.z });
    const pts = [...vieux.slice(0, -1).filter((q) => !liste.some((B) => dedans(B, q.x, q.z, 0.1))), fin];
    for (const q of pts) { for (let k = 0; k < 6; k++) { let B = null, m = Infinity; for (const b of liste) if (coupe(b, a.x, a.z, q.x, q.z)) { const e = Math.hypot(b.x - a.x, b.z - a.z); if (e < m) { m = e; B = b; } } if (!B) break; const t = tour(n, B, a, q); if (!t) { bon = false; break; } ch.push(...t.map((c) => ({ x: c.x, z: c.z }))); a = t[t.length - 1]; if (k === 5) bon = false; } if (!bon) break; ch.push(q); a = q; }
    if (!bon) { const p = n.findPath(de.x, de.z, fin.x, fin.z); if (!p) return false; ch = de === u.pos ? p.slice(1) : [{ x: de.x, z: de.z }, ...p.slice(1)]; }
    u.setPath([{ x: u.pos.x, z: u.pos.z }, ...ch]); // le jeu retire le premier point (le départ)
    etat.detours++; return true;
  };
  const passer = (g) => {
    const n = g.nav, t = g.time; if (!n?.nearestFree || !n.findPath) return; const dt = T0 == null || t < T0 ? 0 : Math.min(0.1, t - T0); if (t < T0) { prochain = 0; sorties.clear(); } T0 = t; if (!dt) return;
    // sortie en douceur de ceux qui sont dans l'emprise
    for (const [u, c] of sorties) { const x = c.x - u.pos.x, z = c.z - u.pos.z, d = Math.hypot(x, z), pas = 4 * dt; if (!LIBRE(u) || d < 0.05 || t > c.fin) { sorties.delete(u); continue; } const k = Math.min(1, pas / d); u.pos.x += x * k; u.pos.z += z * k; }
    if (t < prochain) return; prochain = t + 0.15;
    liste = []; for (const st of g.fob?.structures || []) if (SOLIDE(st)) { const y = st.yaw || 0, w = Math.max(1.05, st.def.size[0]) / 2, d = Math.max(1.05, st.def.size[1]) / 2; liste.push({ x: st.x, z: st.z, c: Math.cos(y), s: Math.sin(y), w, d, r: Math.hypot(w, d) }); }
    if (!liste.length) return; const cle = liste.reduce((k, B) => k + B.x * 31.7 + B.z * 17.3 + 1, 0);
    for (const u of g.units || []) { if (!LIBRE(u)) continue; let v = vus.get(u); if (!v) vus.set(u, (v = { ch: null, n: 0, t: 0 }));
      for (const B of liste) {
        const p = u.post; if (p && Math.abs(p.x - B.x) < B.r && Math.abs(p.z - B.z) < B.r && dedans(B, p.x, p.z)) { const f = libre(n, p.x, p.z, 6); if (f) { u.post = { ...p, x: f.x, z: f.z }; etat.postes++; } }
        if (!sorties.has(u) && Math.abs(u.pos.x - B.x) < B.r && Math.abs(u.pos.z - B.z) < B.r && dedans(B, u.pos.x, u.pos.z, -0.05)) { const f = libre(n, u.pos.x, u.pos.z, 6); if (f) { sorties.set(u, { ...f, fin: t + 1.5 }); etat.sorties++; if (u.path?.length && refaire(g, u, f)) { v.ch = u.path; v.n = cle; } else v.ch = null; } }
      }
      // trajet déjà vérifié pour ces bâtiments et personne loin d'eux : rien à refaire
      if (!u.path?.length || t < v.t || (v.ch === u.path && v.n === cle && !liste.some((B) => Math.hypot(B.x - u.pos.x, B.z - u.pos.z) < B.r + 3))) continue;
      if (sorties.has(u)) continue;
      if (liste.some((B) => barre(B, u))) { v.t = t + 0.15; if (!refaire(g, u, u.pos)) continue; }
      v.ch = u.path; v.n = cle;
    }
  };
  return { etat, passer };
}
