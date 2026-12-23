// Démembrement du mod Zombies (0.42) : têtes, bras, avant-bras, jambes, tibias et corps coupés en deux.
// Un morceau arraché devient un petit corps rigide (il vole, rebondit, roule). La plaie est modelée : couronne de chair
// déchirée et os qui dépasse, sur le corps comme sur le morceau. Jets de sang au rythme du cœur, lambeaux, flaques.
// Tout est dessiné en code. Sang, lambeaux et taches sont dessinés par lots (une dizaine d'appels de dessin au total,
// quel que soit leur nombre). Les classes three.js viennent du jeu : si l'une manque, le mod continue sans démembrement.

const rnd = (a, b) => a + Math.random() * (b - a);
const COUL = { chair: 0x741a18, vif: 0x8f221e, sombre: 0x3c090a, os: 0xe4d9bd, moelle: 0x7a2420, tripes: 0x94453f, cervelle: 0xb8807a };
const lin = (hex) => { const f = (v) => Math.pow(v / 255, 2.2); return [f((hex >> 16) & 255), f((hex >> 8) & 255), f(hex & 255)]; };

// ============ formes ============
// petites formes à facettes : listes de triangles colorés
const forme = () => ({ p: [], c: [] });
const tri = (m, a, b, c, hex, v = 0.12) => { const k = 1 + rnd(-v, v), l = lin(hex).map((x) => x * k); m.p.push(...a, ...b, ...c); m.c.push(...l, ...l, ...l); };
// anneaux superposés (points [x, y, z]) reliés par des facettes
const relier = (m, A, B, hex) => { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, h = typeof hex === "function" ? hex(i) : hex; tri(m, A[i], B[i], B[j], h); tri(m, A[i], B[j], A[j], h); } };
const fermer = (m, A, pt, hex) => { for (let i = 0; i < A.length; i++) tri(m, A[i], pt, A[(i + 1) % A.length], hex); };
const cercle = (n, r, y, j = 0, dy = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = r * (1 + rnd(-j, j)); return [Math.cos(a) * k, y + rnd(-dy, dy), -Math.sin(a) * k]; });
// moignon de rayon 1 tourné vers +y : collerette déchirée, creux de chair, os (ou vertèbres)
function moignon(genre) {
  const m = forme(), n = 9, base = cercle(n, 1.04, -0.35, 0.03), bord = base.map((q, i) => { const k = 1.02 + rnd(-0.1, 0.06); return [q[0] / 1.04 * k, i % 2 ? rnd(0.18, 0.75) : rnd(-0.12, 0.12), q[2] / 1.04 * k]; }), creux = cercle(n, 0.62, 0.02, 0.12, 0.08);
  relier(m, base, bord, (i) => (i % 3 ? COUL.chair : COUL.sombre)); relier(m, bord, creux, (i) => (i % 2 ? COUL.vif : COUL.chair)); fermer(m, creux, [0, 0.12, 0], COUL.sombre);
  const os = (x, z, r, h, pen = 0) => { const A = cercle(6, r, -0.1).map((q) => [q[0] + x, q[1], q[2] + z]), B = cercle(6, r * 0.9, h, 0.1, h * 0.16).map((q) => [q[0] + x + pen, q[1], q[2] + z]), C = cercle(6, r * 0.45, h * 0.9).map((q) => [q[0] + x + pen, q[1], q[2] + z]); relier(m, A, B, COUL.os); relier(m, B, C, COUL.os); fermer(m, C, [x + pen, h * 0.7, z], COUL.moelle); };
  if (genre === "cou") { os(0, -0.25, 0.3, 0.55); os(0, -0.25, 0.2, 0.95, 0.05); os(0.05, 0.32, 0.2, 0.3); }
  else if (genre === "taille") { os(0, -0.3, 0.17, 0.75); for (let i = 0; i < 7; i++) boyau(m, [rnd(-0.55, 0.55), 0, rnd(-0.35, 0.55)], rnd(0.5, 1.5), 0.13); }
  else if (genre === "double") { os(-0.27, 0, 0.2, 0.75, -0.04); os(0.3, 0.04, 0.17, 0.5, 0.05); }
  else os(0, 0, 0.32, rnd(0.55, 0.95), rnd(-0.06, 0.06));
  return m;
}
function boyau(m, p, l, r) { let A = null; const n = 6, dx = rnd(-0.5, 0.5), dz = rnd(-0.5, 0.5), ph = rnd(0, 6); for (let k = 0; k <= n; k++) { const t = k / n, c = [p[0] + dx * t + 0.14 * Math.sin(ph + t * 7), p[1] + l * t, p[2] + dz * t + 0.14 * Math.cos(ph + t * 6)], B = cercle(5, r * (k === n ? 0.4 : 1 + 0.2 * (k & 1)), 0).map((q) => [q[0] + c[0], c[1], q[2] + c[2]]); if (A) relier(m, A, B, k % 2 ? COUL.tripes : COUL.chair); A = B; } fermer(m, A, [A[0][0], A[0][1] + 0.05, A[0][2]], COUL.chair); }
function caillou(hexs, j = 0.35, ny = 1) { const m = forme(), A = cercle(5, 0.42, -0.2 * ny, j, 0.08), B = cercle(5, 0.45, 0.2 * ny, j, 0.08), h = () => hexs[(Math.random() * hexs.length) | 0]; fermer(m, A.slice().reverse(), [0, -0.5 * ny, 0], h()); relier(m, A, B, h); fermer(m, B, [0, 0.5 * ny, 0], h()); return m; }
const esquille = () => { const m = forme(), A = cercle(4, 0.16, -0.5, 0.2), B = cercle(4, 0.2, 0.1, 0.3); fermer(m, A.slice().reverse(), [0, -0.52, 0], COUL.moelle); relier(m, A, B, COUL.os); fermer(m, B, [0.08, 0.6, 0], COUL.os); return m; };
const goutte = () => { const m = forme(), A = cercle(5, 0.36, -0.12), h = 0xffffff; fermer(m, A.slice().reverse(), [0, -0.5, 0], h); fermer(m, A, [0, 0.62, 0], h); return m; };

// ============ textures de taches (dessinées) ============
function dessinerTaches(n = 4) {
  const out = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let v = 0; v < n; v++) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"); g.translate(64, 64);
    const blob = (x, y, r, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(62,3,4,${a})`); gr.addColorStop(0.7, `rgba(50,2,3,${a * 0.9})`); gr.addColorStop(1, "rgba(44,2,2,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    };
    blob(0, 0, rnd(20, 28), 0.95);
    const k = 6 + (Math.random() * 8 | 0);
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, d = rnd(18, 50);
      blob(Math.cos(a) * d, Math.sin(a) * d, rnd(2.5, 9), 0.9);
      if (Math.random() < 0.55) {
        g.strokeStyle = "rgba(54,3,3,0.85)"; g.lineWidth = rnd(1.5, 4); g.lineCap = "round";
        g.beginPath(); g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke();
      }
    }
    out.push(c);
  }
  return out;
}


// ============ système ============
// K = { Mesh, InstancedMesh, Geometry, Attribute, Vector3, Quaternion, Matrix4, Color, Texture, matBase }
export function creerDemembrement(K, scene, opt = {}) {
  const O = Object.assign({ sol: 0, gravite: 14, maxTaches: 160, maxParticules: 260, maxGibs: 110, maxMorceaux: 40, niveau: 1, vieMorceau: 60 }, opt);
  const { Vector3: V3, Quaternion: Q, Matrix4: M4 } = K, UP = new V3(0, 1, 0);
  const SOL = (x, z) => { if (O.hauteur) { try { const h = O.hauteur(x, z); if (Number.isFinite(h)) return h; } catch (_) {} } return O.sol; };
  const geo = (m) => { const n = m.p.length / 3, no = new Float32Array(n * 3), p = m.p; for (let i = 0; i < n * 3; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; for (let k = 0; k < 9; k += 3) { no[i + k] = x / l; no[i + k + 1] = y / l; no[i + k + 2] = z / l; } }
    const g = new K.Geometry(), A = K.Attribute; g.setAttribute("position", new A(new Float32Array(p), 3)); g.setAttribute("normal", new A(no, 3)); g.setAttribute("uv", new A(new Float32Array(n * 2), 2)); g.setAttribute("color", new A(new Float32Array(m.c), 3)); g.computeBoundingSphere(); return g; };
  const chair = K.matBase.clone(); chair.map = null; chair.vertexColors = true; chair.side = 2; if (chair.color) chair.color.setHex(0xffffff); if (chair.emissive) chair.emissive.setHex(0x000000); chair.transparent = false; chair.needsUpdate = true;
  const lots = [], zero = new M4().makeScale(0, 0, 0), _m = new M4(), _q = new Q(), _s = new V3(), coul = new K.Color();
  const lot = (g, mat, max, ordre) => { const im = new K.InstancedMesh(g, mat, max); im.frustumCulled = false; im.castShadow = im.receiveShadow = false; im.raycast = () => {}; im.count = 0; if (ordre) im.renderOrder = ordre; im.visible = false; scene.add(im); const L = { im, max, n: 0 }; lots.push(L); return L; };
  // une place dans un lot : la plus ancienne est reprise quand le lot est plein
  const place = (L) => { const i = L.n++ % L.max; L.im.count = Math.min(L.max, Math.max(L.im.count, i + 1)); L.im.visible = true; return i; };
  const ecrire = (L, i, p, q, x, y, z) => { _s.set(x, y, z); _m.compose(p, q, _s); L.im.setMatrixAt(i, _m); L.im.instanceMatrix.needsUpdate = true; };
  const cacher = (L, i) => { L.im.setMatrixAt(i, zero); L.im.instanceMatrix.needsUpdate = true; };

  // ---------- taches au sol ----------
  const plan = (() => { const g = new K.Geometry(), A = K.Attribute; g.setAttribute("position", new A(new Float32Array([-0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5]), 3)); g.setAttribute("normal", new A(new Float32Array(18).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("uv", new A(new Float32Array([0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0]), 2)); g.setAttribute("color", new A(new Float32Array(18).fill(1), 3)); return g; })();
  const LT = dessinerTaches(4).map((cv) => { const t = new K.Texture(cv); t.needsUpdate = true; const m = K.matBase.clone(); m.vertexColors = true; m.map = t; if (m.color) m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(0x000000); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.needsUpdate = true; return lot(plan, m, Math.ceil(O.maxTaches / 4), 1); });
  const enCrue = []; let nT = 0; const _p = new V3();
  const tache = (pos, taille = 0.5, duree = 0.25) => { const L = LT[(Math.random() * 4) | 0], i = place(L), t = { L, i, x: pos.x, y: SOL(pos.x, pos.z) + 0.012 + (nT++ % 60) * 0.0006, z: pos.z, s: taille * rnd(0.8, 1.25), e: rnd(0.8, 1.2), a: rnd(0, 6.28), t: 0, d: duree }; for (let k = enCrue.length - 1; k >= 0; k--) if (enCrue[k].L === L && enCrue[k].i === i) enCrue.splice(k, 1); enCrue.push(t); majTache(t, 0); };
  const majTache = (t, dt) => { t.t += dt; const k = Math.min(1, t.t / t.d), s = t.s * (0.3 + 0.7 * (1 - (1 - k) * (1 - k))); _q.setFromAxisAngle(UP, t.a); ecrire(t.L, t.i, _p.set(t.x, t.y, t.z), _q, s, 1, s * t.e); return k < 1; };

  // ---------- gouttes ----------
  const LG = lot(geo(goutte()), chair, O.maxParticules), SANGS = [0x840d0d, 0x6a0909, 0x991414, 0x4a0505], parts = Array.from({ length: O.maxParticules }, () => ({ on: false, p: new V3(), v: new V3(), s: 0 })), _d = new V3();
  const part = (pos, vel, taille) => { const i = place(LG), p = parts[i]; p.on = true; p.p.copy(pos); p.v.copy(vel); p.s = taille; LG.im.setColorAt(i, coul.setHex(SANGS[(Math.random() * 4) | 0])); if (LG.im.instanceColor) LG.im.instanceColor.needsUpdate = true; };
  const pasGouttes = (dt) => { for (let i = 0; i < LG.im.count; i++) { const p = parts[i]; if (!p.on) continue; p.v.y -= O.gravite * dt; p.p.addScaledVector(p.v, dt); if (p.p.y <= SOL(p.p.x, p.p.z) + 0.01) { p.on = false; cacher(LG, i); if (Math.random() < 0.4) tache(p.p, rnd(0.07, 0.22)); continue; } const v = p.v.length(); _q.setFromUnitVectors(UP, _d.copy(p.v).multiplyScalar(-1 / (v || 1))); ecrire(LG, i, p.p, _q, p.s, p.s * (1.1 + Math.min(2.6, v * 0.32)), p.s); } };

  // ---------- jets au rythme du cœur ----------
  const jets = [], wp = new V3(), wq = new Q(), wd = new V3();
  const jet = (ancre, dir, o = {}) => { const e = Object.assign({ ancre, dir: dir.clone().normalize(), t: 0, dur: 1.8, debit: 90, pression: 4.2, acc: 0, rythme: 8.5 }, o); jets.push(e); return e; };
  const pasJet = (e, dt) => { e.t += dt; if (e.t > e.dur || !e.ancre.parent) return false; const f = 1 - e.t / e.dur, b = Math.pow(Math.max(0, Math.sin(e.t * e.rythme)), 2), pouls = 0.18 + 0.95 * b; e.ancre.getWorldPosition(wp); e.ancre.getWorldQuaternion(wq); wd.copy(e.dir).applyQuaternion(wq); e.acc += e.debit * O.niveau * f * pouls * dt;
    while (e.acc >= 1) { e.acc -= 1; const v = _d.copy(wd).multiplyScalar(e.pression * (0.25 + (0.35 + f * 0.65) * pouls) * rnd(0.75, 1.15)).clone(), d = 0.35 + 0.25 * b; v.x += rnd(-d, d); v.y += rnd(-d, d); v.z += rnd(-d, d); part(wp, v, rnd(0.013, 0.034)); } return true; };

  // ---------- lambeaux de chair et esquilles d'os ----------
  const LB = [lot(geo(caillou([COUL.chair, COUL.vif, COUL.sombre])), chair, O.maxGibs >> 1), lot(geo(caillou([COUL.vif, COUL.tripes, COUL.sombre], 0.5, 0.6)), chair, O.maxGibs >> 2), lot(geo(esquille()), chair, O.maxGibs >> 2)], corps = LB.map((L) => Array.from({ length: L.max }, () => ({ on: false, p: new V3(), v: new V3(), w: new V3(), q: new Q(), s: new V3(), t: false })));
  const _w = new V3(), _dq = new Q();
  const gibs = (pos, n, dir, force = 4, taille = 1) => { n = Math.round(n * O.niveau); for (let i = 0; i < n; i++) { const k = Math.random() < 0.55 ? 0 : Math.random() < 0.55 ? 1 : 2, j = place(LB[k]), g = corps[k][j], s = rnd(0.045, 0.125) * taille; g.on = true; g.t = false; g.p.copy(pos); g.p.x += rnd(-0.06, 0.06); g.p.y += rnd(-0.05, 0.05); g.p.z += rnd(-0.06, 0.06); g.s.set(s * rnd(0.7, 1.4), s * rnd(0.7, 1.3), s * rnd(0.6, 1.1)); g.v.set(rnd(-1.4, 1.4), rnd(0.8, 3), rnd(-1.4, 1.4)); if (dir) g.v.addScaledVector(dir, force * rnd(0.25, 1)); g.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); g.q.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); } };
  const pasGibs = (dt) => { LB.forEach((L, k) => { for (let i = 0; i < L.im.count; i++) { const g = corps[k][i]; if (!g.on) continue; g.v.y -= O.gravite * dt; g.p.addScaledVector(g.v, dt); const a = g.w.length() * dt; if (a > 1e-5) g.q.premultiply(_dq.setFromAxisAngle(_w.copy(g.w).normalize(), a)).normalize(); const bas = SOL(g.p.x, g.p.z) + g.s.y * 0.35; if (g.p.y < bas) { g.p.y = bas; if (!g.t && Math.random() < 0.6) { g.t = true; tache(g.p, rnd(0.12, 0.32)); } if (g.v.y < -1) { g.v.y *= -0.28; g.v.x *= 0.6; g.v.z *= 0.6; g.w.multiplyScalar(0.55); } else g.on = false; } ecrire(L, i, g.p, g.q, g.s.x, g.s.y, g.s.z); } }); };

  // ---------- plaies ----------
  const PLAIES = {}; for (const n of ["membre", "double", "cou", "taille"]) PLAIES[n] = [0, 1].map(() => geo(moignon(n)));
  const plaie = (genre, r) => { const m = new K.Mesh(PLAIES[genre][(Math.random() * 2) | 0], chair); m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.scale.setScalar(r); return m; };

  // ---------- morceaux arrachés ----------
  const morceaux = [], _a = new V3(), _c = new V3(), _r = new V3(), _pv = new V3(), _rx = new V3();
  // membre : objet dont l'origine est la coupure. o : { axe, dir, force, long, larg, genre, plaie, rond }
  const couper = (membre, o = {}) => {
    if (!membre || !membre.parent || membre.userData.ph) return false;
    const L = o.long ?? 0.55, W = o.larg ?? 0.14, genre = o.genre || "membre", axe = (o.axe ?? new V3(0, -1, 0)).clone().normalize(), parent = membre.parent; parent.getWorldScale(_s); const sk = Math.max(0.05, _s.y), r = (o.plaie ?? W * 0.5) / sk, axeP = axe.clone().applyQuaternion(membre.quaternion);
    const S = plaie(genre, r); S.quaternion.setFromUnitVectors(UP, axeP); S.position.copy(membre.position).addScaledVector(axeP, r * (genre === "cou" ? 0.45 : -0.1)); parent.add(S);
    jet(S, UP, { dur: o.dureeJet ?? 2.4, pression: o.pression ?? 3.4, debit: o.debit ?? 85 });
    const T = plaie(genre === "taille" ? "taille" : "membre", r * 0.98); T.quaternion.setFromUnitVectors(UP, axe.clone().negate()); T.position.copy(axe).multiplyScalar(r * 0.1); membre.add(T);
    scene.attach(membre); const dir = (o.dir ?? new V3(rnd(-1, 1), 0.4, rnd(-1, 1))).clone().normalize(), force = o.force ?? 4.5;
    const ph = membre.userData.ph = { axe, L, W, rond: !!o.rond, I: L * L / 10 + 0.01, v: dir.clone().multiplyScalar(force * rnd(0.7, 1.2)), w: new V3(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)), repos: 0, t: 0, age: 0, vivant: true }; ph.v.y += rnd(1.5, 3.2) * (o.lourd ? 0.4 : 1); if (o.lourd) ph.w.multiplyScalar(0.3);
    morceaux.push(membre); if (morceaux.length > O.maxMorceaux) scene.remove(morceaux.shift());
    jet(T, UP, { dur: 1.3, pression: 1.8, debit: 45 }); membre.getWorldPosition(_c); const c = _c.clone(); gibs(c, o.gibs ?? 8, dir, 3.2, o.lourd ? 1.3 : 1); eclabousser(c, dir, 16);
    return true;
  };
  const eclabousser = (c, dir, n) => { for (let i = 0; i < n * O.niveau; i++) part(c, new V3((dir?.x || 0) * 3 + rnd(-2.2, 2.2), rnd(0.4, 3.8), (dir?.z || 0) * 3 + rnd(-2.2, 2.2)), rnd(0.015, 0.042)); tache(c, rnd(0.5, 0.9)); };
  // tête qui éclate : rien ne vole en entier, il ne reste que le cou
  const eclater = (parent, pos, axeP, r, dir) => { parent.getWorldScale(_s); const k = r / Math.max(0.05, _s.y), S = plaie("cou", k); S.quaternion.setFromUnitVectors(UP, axeP); S.position.copy(pos).addScaledVector(axeP, k * 0.45); parent.add(S); jet(S, UP, { dur: 3, pression: 4.4, debit: 130 }); S.getWorldPosition(_c); const c = _c.clone(); c.y += 0.12; gibs(c, 20, dir, 5, 1.05); eclabousser(c, dir, 34); return true; };
  const axeM = (m, o) => o.copy(m.userData.ph.axe).applyQuaternion(m.quaternion);
  const pasMorceau = (m, dt) => {
    const ph = m.userData.ph; ph.age += dt; if (!ph.vivant) return; ph.t += dt; axeM(m, _a); _c.copy(m.position).addScaledVector(_a, ph.L / 2); ph.v.y -= O.gravite * dt; _c.addScaledVector(ph.v, dt); const ang = ph.w.length() * dt; if (ang > 1e-6) m.quaternion.premultiply(_dq.setFromAxisAngle(_r.copy(ph.w).normalize(), ang)).normalize(); axeM(m, _a); let contact = false;
    if (ph.rond) {                   // tête : une boule qui rebondit et roule
      const bas = _c.y - SOL(_c.x, _c.z) - ph.W * 0.46; if (bas < 0) { contact = true; _c.y -= bas; if (ph.v.y < -1.2) { if (ph.v.y < -2) { tache(_c, Math.min(0.8, -ph.v.y * 0.1)); eclat(_c); } ph.v.y *= -0.34; } else if (ph.v.y < 0) ph.v.y = 0; const f = Math.max(0, 1 - 1.5 * dt), R = ph.W * 0.46; ph.v.x *= f; ph.v.z *= f; _w.set(ph.v.z / R, 0, -ph.v.x / R); ph.w.lerp(_w, Math.min(1, dt * 14)); if (ph.t - (ph.tr || 0) > 0.13 && ph.v.lengthSq() > 0.5) { ph.tr = ph.t; tache(_c, rnd(0.1, 0.24)); } if (ph.v.x ** 2 + ph.v.z ** 2 < 0.12) { ph.v.x *= 0.8; ph.v.z *= 0.8; } }
    } else for (const sg of [-1, 1]) { _r.copy(_a).multiplyScalar(sg * ph.L / 2); const bas = _c.y + _r.y - (SOL(_c.x + _r.x, _c.z + _r.z) + ph.W * 0.5); if (bas < 0) { contact = true; _c.y -= bas; _pv.copy(ph.w).cross(_r).add(ph.v); if (_pv.y < 0) { _rx.copy(_r).cross(UP); const j = -1.3 * _pv.y / (1 + _rx.lengthSq() / ph.I); ph.v.y += j; ph.w.addScaledVector(_rx, j / ph.I); if (-_pv.y > 2.2 && ph.t > 0.05) { _pv.copy(_c).add(_r); tache(_pv, Math.min(0.9, -_pv.y * 0.09 + 0.3)); eclat(_pv); } } } }
    if (contact && !ph.rond) { const f = Math.max(0, 1 - 5 * dt); ph.v.x *= f; ph.v.z *= f; ph.w.multiplyScalar(Math.max(0, 1 - 3.5 * dt)); }
    m.position.copy(_c).addScaledVector(_a, -ph.L / 2);
    if (contact && ph.v.lengthSq() < 0.06 && ph.w.lengthSq() < (ph.rond ? 3 : 0.4)) { if ((ph.repos += dt) > 0.3) { ph.vivant = false; tache(m.position, rnd(0.5, 0.85) * (ph.L > 0.7 ? 1.4 : 1), 5); } } else ph.repos = 0;
  };
  const eclat = (c) => { for (let i = 0; i < 4 * O.niveau; i++) part(c, new V3(rnd(-1.5, 1.5), rnd(0.6, 1.8), rnd(-1.5, 1.5)), rnd(0.015, 0.035)); };
  const flaque = (pos, taille = 1.3) => tache(pos, taille, 7);

  const pas = (dt) => {
    dt = Math.min(dt, 0.05); if (dt <= 0) return; for (let i = jets.length - 1; i >= 0; i--) if (!pasJet(jets[i], dt)) jets.splice(i, 1);
    pasGouttes(dt); pasGibs(dt); for (let i = morceaux.length - 1; i >= 0; i--) { const m = morceaux[i]; pasMorceau(m, dt); if (m.userData.ph.age > O.vieMorceau) { scene.remove(m); morceaux.splice(i, 1); } } for (let i = enCrue.length - 1; i >= 0; i--) if (!majTache(enCrue[i], dt)) enCrue.splice(i, 1);
  };
  const vider = () => { for (const L of lots) { L.im.count = 0; L.n = 0; L.im.visible = false; } for (const p of parts) p.on = false; for (const c of corps) for (const g of c) g.on = false; enCrue.length = jets.length = 0; for (const m of morceaux) scene.remove(m); morceaux.length = 0; };
  const vide = new K.Geometry();
  return { couper, eclater, gibs, tache, flaque, jet, pas, vider, options: O, V3, Q, Mesh: K.Mesh, scene, matVide: chair, geoVide: vide, morceaux };
}

// ============ pour le jeu : classes prises sur les objets de la scène et sur le moteur (outils.InstancedMesh, outils.Color) ============
export function creerDemembrementJeu(scene, Tex, opt = {}, outils = {}) {
  try {
    let ref = null; scene.traverse((o) => { if (!ref && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.isMeshLambertMaterial && o.material.vertexColors) ref = o; });
    if (!ref || !Tex || !outils.InstancedMesh) return null;
    return creerDemembrement({ Mesh: ref.constructor, InstancedMesh: outils.InstancedMesh, Geometry: ref.geometry.constructor, Attribute: ref.geometry.attributes.position.constructor, Vector3: ref.position.constructor, Quaternion: ref.quaternion.constructor, Matrix4: ref.matrix.constructor, Color: ref.material.color.constructor, Texture: Tex, matBase: ref.material }, scene, opt);
  } catch (err) { console.warn("[zombies] démembrement", err); return null; }
}
