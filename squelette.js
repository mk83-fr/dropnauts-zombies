// Squelette et démarche des infectés (0.41) : tous les modèles du mod reçoivent le même squelette de 18 articulations
// (bassin, taille, poitrine, cou, tête, mâchoire, bras, avant-bras, mains, cuisses, tibias, pieds). Une seule surface
// souple par infecté, posée sur des pieds qui restent plantés dans le sol du monde entre deux pas : rien ne glisse.
// Chaque infecté a sa façon de marcher : jambe morte qui traîne, titubant, raide, voûté, cheville cassée.
// Repère du corps : +x côté D, +y haut, +z avant, origine au sol. Longueurs en mètres (avant l'échelle de l'unité).
const B = 0, T = 1, C = 2, N = 3, H = 4, M = 5, BR = [6, 9], AV = [7, 10], MA = [8, 11], CU = [12, 15], TI = [13, 16], PI = [14, 17], NB = 18;
const COTE = [-1, 1], P2 = Math.PI * 2;
export const JOINTS = { B, T, C, N, H, M, BR, AV, MA, CU, TI, PI, NB };
const borne = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const doux = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const vers = (a, b, k) => a + (b - a) * (k > 1 ? 1 : k);
const alea = (a, b) => a + Math.random() * (b - a);

// ---------- quaternions et vecteurs dans des tableaux ----------
const qMul = (a, i, b, j, o, k) => {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3];
  o[k] = ax * bw + aw * bx + ay * bz - az * by; o[k + 1] = ay * bw + aw * by + az * bx - ax * bz;
  o[k + 2] = az * bw + aw * bz + ax * by - ay * bx; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const qRot = (q, i, x, y, z, o, k) => {
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[k] = x + w * tx + b * tz - c * ty; o[k + 1] = y + w * ty + c * tx - a * tz; o[k + 2] = z + w * tz + a * ty - b * tx;
};
// lacet (y), puis tangage (x : positif = vers l'avant), puis roulis (z : positif = penche vers -x)
const qEuler = (lac, tan, rou, o, k) => {
  const cy = Math.cos(lac / 2), sy = Math.sin(lac / 2), cx = Math.cos(tan / 2), sx = Math.sin(tan / 2), cz = Math.cos(rou / 2), sz = Math.sin(rou / 2);
  o[k] = cy * sx * cz + sy * cx * sz; o[k + 1] = sy * cx * cz - cy * sx * sz; o[k + 2] = cy * cx * sz - sy * sx * cz; o[k + 3] = cy * cx * cz + sy * sx * sz;
};
const V = (x = 0, y = 0, z = 0) => [x, y, z];
const croix = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const norme = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
const e1 = V(), e2 = V(), f1 = V(), f2 = V();
// rotation qui amène le repère (direction d0, charnière h0) sur (d1, h1)
const qBase = (d0, h0, d1, h1, o, k) => {
  croix(d0, h0, e1); norme(e1); croix(e1, d0, e2); croix(d1, h1, f1); norme(f1); croix(f1, d1, f2);
  const m00 = d1[0] * d0[0] + f2[0] * e2[0] + f1[0] * e1[0], m01 = d1[0] * d0[1] + f2[0] * e2[1] + f1[0] * e1[1], m02 = d1[0] * d0[2] + f2[0] * e2[2] + f1[0] * e1[2];
  const m10 = d1[1] * d0[0] + f2[1] * e2[0] + f1[1] * e1[0], m11 = d1[1] * d0[1] + f2[1] * e2[1] + f1[1] * e1[1], m12 = d1[1] * d0[2] + f2[1] * e2[2] + f1[1] * e1[2];
  const m20 = d1[2] * d0[0] + f2[2] * e2[0] + f1[2] * e1[0], m21 = d1[2] * d0[1] + f2[2] * e2[1] + f1[2] * e1[1], m22 = d1[2] * d0[2] + f2[2] * e2[2] + f1[2] * e1[2];
  const t = m00 + m11 + m22; let x, y, z, w, s;
  if (t > 0) { s = 0.5 / Math.sqrt(t + 1); w = 0.25 / s; x = (m21 - m12) * s; y = (m02 - m20) * s; z = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
  else if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
  else { s = 2 * Math.sqrt(1 + m22 - m00 - m11); w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
  const l = Math.hypot(x, y, z, w) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; o[k + 3] = w / l;
};
const tourner = (v, axe, a, o) => { const c = Math.cos(a), s = Math.sin(a), k = (v[0] * axe[0] + v[1] * axe[1] + v[2] * axe[2]) * (1 - c), x = v[0], y = v[1], z = v[2];
  o[0] = x * c + (axe[1] * z - axe[2] * y) * s + axe[0] * k; o[1] = y * c + (axe[2] * x - axe[0] * z) * s + axe[1] * k; o[2] = z * c + (axe[0] * y - axe[1] * x) * s + axe[2] * k; return o; };

// ============ préparation d'un modèle : repos + poids ============
// P = positions de repos des 18 articulations ; bouts = pointes des orteils
export function repos(P, orteils) {
  const R = { P, d: [], h: [], l: [], lacet: [0, 0], semelle: [0, 0] };
  const dir = (a, b) => { const v = V(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]); const l = Math.hypot(...v); norme(v); return [v, l]; };
  const Z = V(0, 0, 1);
  for (let i = 0; i < 2; i++) {
    for (const [a, b, c] of [[BR[i], AV[i], MA[i]], [CU[i], TI[i], PI[i]]]) {
      const [d1, l1] = dir(a, b), [d2, l2] = dir(b, c), h = norme(croix(d1, Z, V()));
      R.d[a] = d1; R.l[a] = l1; R.h[a] = h; R.d[b] = d2; R.l[b] = l2; R.h[b] = h;
    }
    const k = PI[i] * 3; R.semelle[i] = P[k + 1]; R.lacet[i] = borne(Math.atan2(orteils[i][0] - P[k], orteils[i][2] - P[k + 2]), -0.9, 0.9);
  }
  R.hanche = (P[CU[0] * 3 + 1] + P[CU[1] * 3 + 1]) / 2; R.jambe = Math.min(R.l[CU[0]] + R.l[TI[0]], R.l[CU[1]] + R.l[TI[1]]); R.bras = R.l[BR[0]] + R.l[AV[0]];
  R.ecart = borne((P[CU[1] * 3] - P[CU[0] * 3]) / 2, 0.06, 0.2);
  return R;
}
// projection d'un sommet sur un membre à trois articulations : poids [haut, bas, bout, corps]
export function poidsMembre(P, a, b, c, x, y, z, marge, bout) {
  const A = a * 3, D = b * 3, E = c * 3, ux = P[D] - P[A], uy = P[D + 1] - P[A + 1], uz = P[D + 2] - P[A + 2], L1 = Math.hypot(ux, uy, uz);
  const vx = P[E] - P[D], vy = P[E + 1] - P[D + 1], vz = P[E + 2] - P[D + 2], L2 = Math.hypot(vx, vy, vz);
  const s = ((x - P[A]) * ux + (y - P[A + 1]) * uy + (z - P[A + 2]) * uz) / L1, t = ((x - P[D]) * vx + (y - P[D + 1]) * vy + (z - P[D + 2]) * vz) / L2;
  const bas = doux((s - L1 + marge) / (2 * marge)), fin = bas * doux((t - L2 + bout) / (2 * bout)), corps = 0.55 * (1 - doux((s + 0.03) / 0.09));
  return [(1 - bas) * (1 - corps), bas - fin, fin, (1 - bas) * corps];
}
export function poidsTronc(P, x, y, z) {
  const Y = (j) => P[j * 3 + 1], Zj = (j) => P[j * 3 + 2];
  const t = doux((y - Y(B)) / Math.max(0.05, (Y(T) - Y(B)) * 1.6)), c = doux((y - lerp(Y(B), Y(T), 0.7)) / Math.max(0.05, (Y(C) - Y(T)) * 1.2));
  // cou : le long de l'axe cou → tête (les têtes sont souvent projetées vers l'avant)
  const ax = P[H * 3] - P[N * 3], ay = Y(H) - Y(N), az = Zj(H) - Zj(N), l = Math.hypot(ax, ay, az) || 1, s = ((x - P[N * 3]) * ax + (y - Y(N)) * ay + (z - Zj(N)) * az) / l;
  const n = doux((s + 0.05) / 0.08), h = doux((s - l * 0.45) / Math.max(0.04, l * 0.6));
  const w = [[B, 1 - t], [T, t * (1 - c)], [C, t * c * (1 - n)], [N, n * (1 - h)], [H, n * h]];
  if (n > 0) for (let i = 0; i < 3; i++) w[i][1] = i === 2 ? (1 - n) * Math.max(c, 1 - (1 - t) - t * (1 - c)) : w[i][1] * (1 - n);
  return w;
}
export const quatre = (w) => { w = w.filter((v) => v[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, v) => a + v[1], 0) || 1; while (w.length < 4) w.push([0, 0]); return w.map((v) => [v[0], v[1] / s]); };

const boiteDe = (pos, dx = 0, dy = 0, dz = 0, filtre = null) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < pos.length; i += 3) { const p = [pos[i] + dx, pos[i + 1] + dy, pos[i + 2] + dz]; if (filtre && !filtre(p)) continue; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } } return [lo, hi]; };
const moyenne = (pos, d, f) => { let n = 0; const s = [0, 0, 0]; for (let i = 0; i < pos.length; i += 3) { const p = [pos[i] + d[0], pos[i + 1] + d[1], pos[i + 2] + d[2]]; if (!f(p)) continue; n++; for (let k = 0; k < 3; k++) s[k] += p[k]; } return n ? s.map((v) => v / n) : null; };

// Articulations d'un modèle en morceaux (corps, bras, jambes), à partir de sa forme
function articulations(m) {
  const P = new Float32Array(NB * 3), pose = (j, x, y, z) => { P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z; };
  const ep = m.bras.map((b) => b.d), orteils = [];
  for (let i = 0; i < 2; i++) {
    const J = m.jambes[i], bj = boiteDe(J.pos, ...J.d), ht = bj[1][1], hy = Math.min(J.hy ?? 0.82, ht - 0.03);
    const haut = moyenne(J.pos, J.d, (p) => p[1] > hy - 0.12) || [COTE[i] * 0.1, hy, 0];
    const pied = moyenne(J.pos, J.d, (p) => p[1] < bj[0][1] + 0.11), chev = moyenne(J.pos, J.d, (p) => p[1] > bj[0][1] + 0.09 && p[1] < bj[0][1] + 0.24) || pied;
    const hx = J.hx ?? haut[0], hz = J.hz ?? haut[2], ax = chev[0], az = chev[2], ay = bj[0][1] + 0.1;
    // les orteils : le sommet du pied le plus loin de la cheville vers l'avant
    let bt = null, bd = -9; for (let k = 0; k < J.pos.length; k += 3) { const p = [J.pos[k] + J.d[0], J.pos[k + 1] + J.d[1], J.pos[k + 2] + J.d[2]]; if (p[1] > bj[0][1] + 0.12) continue; const s = Math.hypot(p[0] - ax, p[2] - az) * (p[2] - az > -0.02 ? 1 : 0.4); if (s > bd) { bd = s; bt = p; } }
    pose(CU[i], hx, hy, hz); pose(TI[i], lerp(hx, ax, 0.52), lerp(hy, ay, 0.52), lerp(hz, az, 0.52)); pose(PI[i], ax, ay, az); orteils[i] = bt || [ax, 0, az + 0.15];
    const A = m.bras[i], ba = boiteDe(A.pos), main = moyenne(A.pos, [0, 0, 0], (p) => p[1] < ba[0][1] + 0.16), cy = (ba[0][1] + 0.16) * 0.52;
    const coude = moyenne(A.pos, [0, 0, 0], (p) => Math.abs(p[1] - cy) < 0.09) || main.map((v) => v * 0.5);
    pose(BR[i], ...ep[i]); pose(AV[i], ep[i][0] + coude[0], ep[i][1] + cy, ep[i][2] + coude[2]); pose(MA[i], ep[i][0] + main[0], ep[i][1] + ba[0][1] + 0.17, ep[i][2] + main[2]);
  }
  const hy = (P[CU[0] * 3 + 1] + P[CU[1] * 3 + 1]) / 2, hz = (P[CU[0] * 3 + 2] + P[CU[1] * 3 + 2]) / 2, ey = (ep[0][1] + ep[1][1]) / 2, ez = (ep[0][2] + ep[1][2]) / 2;
  const top = boiteDe(m.corps.pos, ...m.corps.d)[1][1], tete = moyenne(m.corps.pos, m.corps.d, (p) => p[1] > top - 0.24) || [0, top - 0.14, 0];
  const ny = m.cou ?? Math.min(ey + 0.09, top - 0.26);
  pose(B, 0, hy, hz); pose(T, 0, lerp(hy, ey, 0.38), lerp(hz, ez, 0.38)); pose(C, 0, lerp(hy, ey, 0.72), lerp(hz, ez, 0.72));
  pose(N, tete[0] * 0.4, ny, lerp(ez, tete[2], 0.35)); pose(H, tete[0] * 0.8, lerp(ny, top, 0.32), lerp(ez, tete[2], 0.7)); pose(M, tete[0], lerp(ny, top, 0.34), tete[2]);
  return { P, orteils };
}

const CACHE = new WeakMap();
// Modèle en morceaux déjà installé (e._zm) → une seule géométrie souple
function assembler(e) {
  const z = e._zm, b = e.body, deja = CACHE.get(z.corps.geometry); if (deja) return deja;
  const up = b.upper.position, dep = (m, p) => [m.position.x + p.x, m.position.y + p.y, m.position.z + p.z];
  const att = (g, n) => g.attributes[n]?.array;
  const M0 = { corps: { pos: att(z.corps.geometry, "position"), d: dep(z.corps, up) },
    bras: [z.brasG, z.brasD].map((m) => ({ pos: att(m.geometry, "position"), d: dep(m, up) })),
    jambes: [[z.jambeG, b.legL], [z.jambeD, b.legR]].map(([m, l]) => ({ pos: att(m.geometry, "position"), d: dep(m, l.position), hx: z.jj ? undefined : l.position.x, hz: z.jj ? undefined : 0, hy: l.position.y })), cou: z.jj ? undefined : up.y + 0.66 };
  const { P, orteils } = articulations(M0), R = repos(P, orteils);
  const morceaux = [["tronc", z.corps, M0.corps.d, 0, 0]], lumineux = [];
  for (let i = 0; i < 2; i++) { morceaux.push(["bras", i ? z.brasD : z.brasG, M0.bras[i].d, i, C]); morceaux.push(["jambe", i ? z.jambeD : z.jambeG, M0.jambes[i].d, i, B]); }
  if (z.lueur) lumineux.push(["tronc", z.lueur, M0.corps.d, 0, 0]);
  for (let i = 0; i < 2; i++) for (const c of (i ? z.brasD : z.brasG).children) if (c.geometry) lumineux.push(["bras", c, M0.bras[i].d, i, C]);
  const G = z.corps.geometry.constructor, A = z.corps.geometry.attributes.position.constructor;
  const fondre = (liste) => {
    const noms = Object.keys(liste[0][1].geometry.attributes), tab = {}; for (const n of noms) tab[n] = []; const si = [], sw = [], idx = []; let base = 0;
    for (const [genre, m, d, i, parent] of liste) {
      const g = m.geometry, pos = att(g, "position"), n = pos.length / 3;
      for (const nom of noms) { const a = g.attributes[nom]; if (!a) { for (let k = 0; k < n * (nom === "uv" ? 2 : 3); k++) tab[nom].push(1); continue; } if (nom === "position") for (let k = 0; k < pos.length; k += 3) tab[nom].push(pos[k] + d[0], pos[k + 1] + d[1], pos[k + 2] + d[2]); else for (const v of a.array) tab[nom].push(v); }
      for (let k = 0; k < pos.length; k += 3) {
        const x = pos[k] + d[0], y = pos[k + 1] + d[1], zz = pos[k + 2] + d[2]; let w;
        if (genre === "tronc") w = poidsTronc(P, x, y, zz);
        else { const [a, bb, c] = genre === "bras" ? [BR[i], AV[i], MA[i]] : [CU[i], TI[i], PI[i]], p = poidsMembre(P, a, bb, c, x, y, zz, genre === "bras" ? 0.05 : 0.07, 0.035); w = [[a, p[0]], [bb, p[1]], [c, p[2]], [parent, p[3]]]; }
        for (const [j, v] of quatre(w)) { si.push(j); sw.push(v); }
      }
      if (g.index) for (const v of g.index.array) idx.push(v + base); else for (let k = 0; k < n; k++) idx.push(k + base);
      base += n;
    }
    const o = new G(); for (const n of noms) { const a = liste[0][1].geometry.attributes[n]; o.setAttribute(n, new A(new Float32Array(tab[n]), a.itemSize)); }
    o.setAttribute("skinIndex", new A(new Uint16Array(si), 4)); o.setAttribute("skinWeight", new A(new Float32Array(sw), 4)); o.setIndex(new A(base > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); return o;
  };
  const r = { R, geo: fondre(morceaux), lueur: lumineux.length ? fondre(lumineux) : null };
  CACHE.set(z.corps.geometry, r); return r;
}

// Modèle à squelette (Polyart) : ses os sont ramenés aux 18 articulations
const inverser = (m) => { // matrice affine 4×4 (colonnes)
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10], A = e * i - f * h, Bb = f * g - d * i, Cc = d * h - e * g, D = 1 / (a * A + b * Bb + c * Cc);
  const o = [A * D, (c * h - b * i) * D, (b * f - c * e) * D, 0, Bb * D, (a * i - c * g) * D, (c * d - a * f) * D, 0, Cc * D, (b * g - a * h) * D, (a * e - b * d) * D, 0, 0, 0, 0, 1];
  for (let k = 0; k < 3; k++) o[12 + k] = -(o[k] * m[12] + o[4 + k] * m[13] + o[8 + k] * m[14]); return o; };
export function preparerPA(Z, G, A) {
  if (Z.souple) return Z.souple;
  const P = new Float32Array(NB * 3), carte = new Int8Array(Z.os.length).fill(-1), orteils = [], iB = Z.os.findIndex((o) => /bip Pelvis$/.test(o.n)), kk = 0.01 * Math.hypot(Z.os[iB].inv[0], Z.os[iB].inv[1], Z.os[iB].inv[2]), brut = Z.os.map((o) => { const m = inverser(o.inv); return [m[12], m[13], m[14]]; }), ox = brut[iB][0], oz = brut[iB][2];
  // le modèle est en centimètres : mis en mètres, bassin au centre
  const pos = brut.map((v) => [(v[0] - ox) * kk, v[1] * kk, (v[2] - oz) * kk]), som = new Float32Array(Z.pos.length); for (let i = 0; i < som.length; i += 3) { som[i] = (Z.pos[i] - ox) * kk; som[i + 1] = Z.pos[i + 1] * kk; som[i + 2] = (Z.pos[i + 2] - oz) * kk; }
  const REGLES = [[/Toe0Nub$/, null], [/ L Finger| L Hand/, MA[1]], [/ R Finger| R Hand/, MA[0]], [/ L Forearm$/, AV[1]], [/ R Forearm$/, AV[0]], [/ L UpperArm$/, BR[1]], [/ R UpperArm$/, BR[0]], [/Clavicle$/, C], [/ L Toe$| L Foot$/, PI[1]], [/ R Toe$| R Foot$/, PI[0]], [/ L Calf$/, TI[1]], [/ R Calf$/, TI[0]], [/ L Thigh$/, CU[1]], [/ R Thigh$/, CU[0]], [/jaw/i, M], [/Head/, H], [/Neck$/, N], [/Spine\/bip Spine$/, C], [/bip Spine$/, T], [/Pelvis$/, B]];
  Z.os.forEach((o, k) => {
    const court = o.n; let j = -1; for (const [re, v] of REGLES) if (re.test(court.split("#")[0].split("/").slice(-2).join("/")) || re.test(court)) { j = v; break; }
    if (/Toe0Nub$/.test(court)) orteils[/ L /.test(court.split("/").slice(-1)[0]) ? 1 : 0] = pos[k];
    if (j == null || j < 0) j = o.p >= 0 ? carte[o.p] : B; if (j < 0) j = B; carte[k] = j;
    const f = court.split("/").slice(-1)[0], def = { "bip Pelvis": B, "bip Neck": N, "bip Head": H, "bip jaw": M, "bip L UpperArm": BR[1], "bip R UpperArm": BR[0], "bip L Forearm": AV[1], "bip R Forearm": AV[0], "bip L Hand": MA[1], "bip R Hand": MA[0], "bip L Thigh": CU[1], "bip R Thigh": CU[0], "bip L Calf": TI[1], "bip R Calf": TI[0], "bip L Foot": PI[1], "bip R Foot": PI[0] }[f] ?? (f === "bip Spine" ? j : null);
    if (def != null) { P[def * 3] = pos[k][0]; P[def * 3 + 1] = pos[k][1]; P[def * 3 + 2] = pos[k][2]; }
  });
  const n = Z.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const w = new Map(); for (let k = 0; k < 4; k++) { const v = Z.jw[i * 4 + k]; if (v > 0) { const j = carte[Z.ji[i * 4 + k]]; w.set(j, (w.get(j) || 0) + v); } } quatre([...w]).forEach(([j, v], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = v; }); }
  const g = new G(); g.setAttribute("position", new A(som, 3)); g.setAttribute("normal", new A(Z.nor, 3)); g.setAttribute("uv", new A(Z.uv, 2)); g.setAttribute("skinIndex", new A(si, 4)); g.setAttribute("skinWeight", new A(sw, 4)); g.setIndex(new A(Z.idx, 1));
  return (Z.souple = { R: repos(P, [0, 1].map((i) => orteils[i] || [P[PI[i] * 3], 0, P[PI[i] * 3 + 2] + 0.15])), geo: g, lueur: null, carte });
}

// ============ personnalités de marche ============
// traine : jambe morte (0 à 1) ; titube : pas de travers et tronc qui part ; raide : genoux bloqués ; voute : dos rond
// bras : "ballants", "tendus", "un" (un seul levé), "course", "lourds"
const GENRES = {
  traine:  { traine: 1, titube: 0.35, raide: 0.15, voute: 0.38, bras: ["ballants", "un", "ballants"], cad: 1 },
  titube:  { traine: 0.15, titube: 1, raide: 0, voute: 0.3, bras: ["ballants", "un", "tendus"], cad: 1.05 },
  raide:   { traine: 0.2, titube: 0.3, raide: 1, voute: 0.1, bras: ["tendus", "tendus", "ballants"], cad: 1.12 },
  voute:   { traine: 0.3, titube: 0.45, raide: 0, voute: 0.72, bras: ["ballants", "ballants", "un"], cad: 1.08 },
  cheville:{ traine: 0.6, titube: 0.55, raide: 0.1, voute: 0.26, bras: ["un", "ballants"], cad: 1.1, cheville: 1 },
  course:  { traine: 0, titube: 0.35, raide: 0, voute: 0.55, bras: ["course", "course", "tendus"], cad: 1 },
  boite:   { traine: 0.45, titube: 0.4, raide: 0, voute: 0.5, bras: ["course", "un"], cad: 1 },
  lourd:   { traine: 0.12, titube: 0.2, raide: 0.35, voute: 0.24, bras: ["lourds"], cad: 0.95, lourd: 1 },
};
const PAR_TYPE = {
  marcheur: ["traine", "traine", "titube", "titube", "raide", "voute", "cheville"], porteur: ["voute", "titube"], cracheur: ["titube", "voute"], hurleur: ["raide", "titube"],
  saboteur: ["traine", "voute", "cheville"], explosif: ["titube", "lourd"], combinaison: ["lourd", "raide"], colosse: ["lourd"], coureur: ["course", "course", "boite"], derive: ["course", "boite"],
  boss: ["lourd"], reine: ["lourd"], mastodonte: ["lourd"],
};
export function personnalite(type, genre = null) {
  const g = genre || (PAR_TYPE[type] || PAR_TYPE.marcheur)[Math.floor(Math.random() * (PAR_TYPE[type] || PAR_TYPE.marcheur).length)], K = { ...GENRES[g], genre: g };
  K.mal = Math.random() < 0.5 ? 0 : 1;                                             // côté de la mauvaise jambe
  K.bras = K.bras[Math.floor(Math.random() * K.bras.length)]; K.leve = Math.random() < 0.5 ? 0 : 1; K.tete = alea(-0.38, 0.38); K.teteX = alea(-0.12, 0.2); K.epaule = alea(-0.13, 0.13);
  for (const n of ["traine", "titube", "voute"]) K[n] *= alea(0.8, 1.15); K.cad *= alea(0.93, 1.07); K.g = [alea(0, 9), alea(0, 9), alea(0, 9), alea(0, 9)]; return K;
}

// ============ mise en place ============
const ressort = () => ({ a: 0, v: 0 });
const pas = (r, but, k, c, dt) => { r.v += (k * (but - r.a) - c * r.v) * dt; r.a += r.v * dt; return r.a; };
let FAUX = null;
// O = { SkinnedMesh, Skeleton } ; modele = { R, geo, lueur } ; mats = { base, lueur }
export function attacher(e, modele, mats, O, type, genre) {
  const racine = e.mesh, Noeud = e.body.upper.constructor;
  if (!FAUX || FAUX[0].constructor !== Noeud) FAUX = Array.from({ length: NB }, () => new Noeud());
  const I4 = racine.matrix.constructor, sk = new O.Skeleton(FAUX, FAUX.map(() => new I4())); sk.update = () => {};
  const surface = (geo, mat) => { const m = new O.SkinnedMesh(geo, mat); m.bindMode = "detached"; m.bind(sk, new I4()); m.castShadow = m.receiveShadow = false; m.raycast = () => {};
    if (!geo.boundingSphere) { geo.computeBoundingSphere(); geo.boundingSphere.center.set(0, 0.9, 0.2); geo.boundingSphere.radius = 2.1; } m.boundingSphere = geo.boundingSphere.clone(); m.frustumCulled = true; racine.add(m); return m; };
  const S = { R: modele.R, geo: modele.geo, sk, K: personnalite(type, genre), peau: surface(modele.geo, mats.base), lueur: modele.lueur ? surface(modele.lueur, mats.lueur) : null,
    q: new Float32Array(NB * 4), p: new Float32Array(NB * 3), q0: new Float32Array(NB * 4), p0: new Float32Array(NB * 3), coupe: new Uint8Array(NB), fondu: 1, dureeFondu: 0.25, mode: "", t: Math.random() * 20,
    ph: Math.random(), v: 0, vx: 0, vz: 0, px: null, pz: null, lac: 0, h: modele.R.hanche, lx: 0, m: 0,
    f: [0, 1].map(() => ({ x: 0, z: 0, x0: 0, z0: 0, vol: false, y: 0, a: 0, lac: 0, l0: 0, dev: 0, ok: false })), fm: [0, 1].map(() => ({ x: 0, z: 0, x0: 0, z0: 0, vol: false, ok: false, dev: 0 })),
    tx: ressort(), tz: ressort(), ty: ressort(), cx: ressort(), cz: ressort(), cy: ressort(), b: [0, 1].map(() => ({ a: ressort(), o: ressort(), f: ressort() })), mach: 0.1, accroc: 0, sec: 0, secX: 0, secZ: 0, nsec: alea(1, 5) };
  for (let i = 0; i < NB; i++) S.q[i * 4 + 3] = 1; S.p.set(modele.R.P);
  S.modele = modele; S.lod = modele.niveaux ? 2 : 0;
  // nœuds qui suivent une articulation (plaies, jets de sang), créés au besoin
  S.noeuds = {};
  ecrire(S); return S;
}
// Transforme le modèle en morceaux déjà installé ; les anciens morceaux deviennent de simples repères
export function assouplir(e, O, type, genre) {
  const z = e._zm, m = assembler(e), clone = (x) => { if (Array.isArray(x)) x = x[0]; let c = CACHE.get(x); if (!c) { c = x.clone(); CACHE.set(x, c); } return c; };
  const lum = z.lueur || z.brasG.children[0] || z.brasD.children[0], S = attacher(e, m, { base: clone(z.corps.material), lueur: lum ? clone(lum.material) : null }, O, type, genre);
  const N0 = e.body.upper.constructor; for (const n of ["corps", "lueur", "brasG", "brasD", "jambeG", "jambeD"]) { const a = z[n]; if (!a) continue; const o = new N0(); o.position.copy(a.position); a.parent.add(o); a.parent.remove(a); z[n] = n === "corps" ? S.peau : n === "lueur" ? null : o; }
  z.os = S; return S;
}

// ============ écriture des matrices d'os ============
function ecrire(S) {
  const M4 = S.sk.boneMatrices, P = S.R.P, q = S.q, p = S.p;
  for (let j = 0; j < NB; j++) {
    const i = j * 4, k = j * 3, o = j * 16, x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], s = S.coupe[j] ? 0.002 : 1;   // jamais 0 : une normale nulle donnerait des carrés blancs à l'écran
    const a = (1 - 2 * (y * y + z * z)) * s, b = 2 * (x * y + w * z) * s, c = 2 * (x * z - w * y) * s, d = 2 * (x * y - w * z) * s, e = (1 - 2 * (x * x + z * z)) * s, f = 2 * (y * z + w * x) * s, g = 2 * (x * z + w * y) * s, h = 2 * (y * z - w * x) * s, l = (1 - 2 * (x * x + y * y)) * s;
    M4[o] = a; M4[o + 1] = b; M4[o + 2] = c; M4[o + 3] = 0; M4[o + 4] = d; M4[o + 5] = e; M4[o + 6] = f; M4[o + 7] = 0; M4[o + 8] = g; M4[o + 9] = h; M4[o + 10] = l; M4[o + 11] = 0;
    M4[o + 12] = p[k] - (a * P[k] + d * P[k + 1] + g * P[k + 2]); M4[o + 13] = p[k + 1] - (b * P[k] + e * P[k + 1] + h * P[k + 2]); M4[o + 14] = p[k + 2] - (c * P[k] + f * P[k + 1] + l * P[k + 2]); M4[o + 15] = 1;
  }
  if (S.sk.boneTexture) S.sk.boneTexture.needsUpdate = true;
  for (const n in S.noeuds) { const { o, j } = S.noeuds[n]; if (!o.children.length) continue; o.position.set(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]); o.quaternion.set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]); }
}
// changement de pose en douceur : on repart de la pose affichée
function changer(S, mode, duree) { if (S.mode === mode) return false; if (S.mode) { S.q0.set(S.q); S.p0.set(S.p); S.fondu = 0; S.dureeFondu = duree; } S.mode = mode; return true; }
function fondre(S, dt) {
  if (S.fondu >= 1) return; S.fondu = Math.min(1, S.fondu + dt / S.dureeFondu); const w = doux(S.fondu), { q, q0, p, p0 } = S;
  for (let i = 0; i < NB * 3; i++) p[i] = p0[i] + (p[i] - p0[i]) * w;
  for (let i = 0; i < NB * 4; i += 4) { const s = q[i] * q0[i] + q[i + 1] * q0[i + 1] + q[i + 2] * q0[i + 2] + q[i + 3] * q0[i + 3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { q[i + k] = q0[i + k] * s + (q[i + k] - q0[i + k] * s) * w; l += q[i + k] ** 2; } l = Math.sqrt(l) || 1; for (let k = 0; k < 4; k++) q[i + k] /= l; }
}

// ============ chaînes ============
const suivre = (S, j, parent) => { const P = S.R.P, a = j * 3, b = parent * 3; qRot(S.q, parent * 4, P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2], S.p, a); S.p[a] += S.p[b]; S.p[a + 1] += S.p[b + 1]; S.p[a + 2] += S.p[b + 2]; };
const d1 = V(), d2 = V(), h1 = V(), QT = new Float32Array(4);
// bras : a = levé vers l'avant, o = écarté, f = coude plié, tw = coude tourné vers l'extérieur, lac = lacet du buste, poignet
function bras(S, i, a, o, f, tw, lac, poignet) {
  const c = COTE[i], R = S.R, br = BR[i], av = AV[i], ma = MA[i]; suivre(S, br, C);
  // direction du bras : tombant, levé de « a », écarté de « o »
  const ca = Math.cos(a), sa = Math.sin(a), co = Math.cos(o), so = Math.sin(o) * c; let x = so, y = -ca * co, z = sa * co, hx = -co, hy = -ca * so, hz = sa * so;
  const cl = Math.cos(lac), sl = Math.sin(lac); d1[0] = x * cl + z * sl; d1[1] = y; d1[2] = -x * sl + z * cl; h1[0] = hx * cl + hz * sl; h1[1] = hy; h1[2] = -hx * sl + hz * cl; if (tw) tourner(h1, d1, tw * c, h1);
  poser(S, br, av, ma, d1, h1, f, poignet);
}
function poser(S, br, av, ma, d, h, f, poignet) {
  const R = S.R; qBase(R.d[br], R.h[br], d, h, S.q, br * 4); const l1 = R.l[br], l2 = R.l[av], p = S.p; p[av * 3] = p[br * 3] + d[0] * l1; p[av * 3 + 1] = p[br * 3 + 1] + d[1] * l1; p[av * 3 + 2] = p[br * 3 + 2] + d[2] * l1;
  tourner(d, h, f, d2); qBase(R.d[av], R.h[av], d2, h, S.q, av * 4); p[ma * 3] = p[av * 3] + d2[0] * l2; p[ma * 3 + 1] = p[av * 3 + 1] + d2[1] * l2; p[ma * 3 + 2] = p[av * 3 + 2] + d2[2] * l2;
  const s = Math.sin(poignet / 2); QT[0] = h[0] * s; QT[1] = h[1] * s; QT[2] = h[2] * s; QT[3] = Math.cos(poignet / 2); qMul(QT, 0, S.q, av * 4, S.q, ma * 4);
}
const pole = V(), dj = V();
// jambe (ou bras) : cinématique inverse vers un point ; pôle = direction du genou ; sens = +1 genou devant, -1 coude derrière
function viser(S, a, b, c, x, y, z, px, py, pz, sens) {
  const R = S.R, p = S.p, l1 = R.l[a], l2 = R.l[b], A = a * 3; dj[0] = x - p[A]; dj[1] = y - p[A + 1]; dj[2] = z - p[A + 2]; const d = Math.hypot(dj[0], dj[1], dj[2]) || 1e-6, dd = borne(d, Math.abs(l1 - l2) + 0.04, l1 + l2 - 0.003); norme(dj);
  pole[0] = px; pole[1] = py; pole[2] = pz; croix(dj, pole, h1); norme(h1); const ca = borne((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), al = Math.acos(ca);
  tourner(dj, h1, al * sens, d1); const cb = borne((l1 * l1 + l2 * l2 - dd * dd) / (2 * l1 * l2), -1, 1), be = Math.PI - Math.acos(cb); poser(S, a, b, c, d1, h1, -be * sens, 0);
}
const pied = (S, i, lac, tan, rou) => { qEuler(lac - S.R.lacet[i], tan, rou, S.q, PI[i] * 4); };

// ============ pas plantés dans le monde ============
const AVPIED = 0.13;
function allure(K, v, mal) {       // longueur du cycle et durée d'appui de chaque jambe
  const L = (0.5 + 0.5 * v) / K.cad * (K.lourd ? 0.92 : 1), ap = borne(0.64 - 0.075 * (v - 0.6), 0.27, 0.66);
  return [L, borne(ap * (mal ? 1 - 0.2 * K.traine : 1 + 0.12 * K.traine), 0.24, 0.72)];
}
function marcher(S, u, dt, o) {
  const K = S.K, ech = o.ech, cy = Math.cos(S.lac), sy = Math.sin(S.lac), v = S.v, X = u.x, Z = u.z, sol = o.sol, R = S.R, Lm = R.jambe - 0.004;
  const enMarche = v > 0.12, [L] = allure(K, v, false), Tc = L / Math.max(0.12, v);
  if (enMarche) S.ph = (S.ph + (v * dt) / L) % 1;
  let hmin = R.hanche - 0.012, portance = 0, lat = 0, sMal = 0;
  for (let i = 0; i < 2; i++) {
    const f = S.f[i], mal = i === K.mal && K.traine > 0.1, tr = mal ? K.traine : 0, ap = allure(K, v, mal)[1], ph = (S.ph + (i ? 0.5 : 0)) % 1, c = COTE[i];
    const ec = R.ecart * (K.lourd ? 1.35 : 1) * lerp(1.05, 0.62, S.m * (1 - 0.6 * K.titube) * (K.raide > 0.5 ? 0.3 : 1)) + (enMarche ? f.dev : 0.02), av0 = enMarche ? 0 : i === K.mal ? -0.06 : 0.05;
    const but = (dest) => {         // où ce pied va se poser
      const tr0 = enMarche ? (1 - ph) * Tc : 0, avance = enMarche ? ap * Tc * v * 0.5 * (1 - 0.85 * tr) + (K.genre === "course" ? 0.02 : 0) : 0;
      const wx = X + S.vx * tr0, wz = Z + S.vz * tr0, lz = (av0 + avance * S.marcheAv) * ech, lx = (c * ec + avance * S.marcheCo) * ech; dest[0] = wx + lx * cy + lz * sy; dest[1] = wz - lx * sy + lz * cy; };
    if (!f.ok) { but(d1); f.x = f.x0 = d1[0]; f.z = f.z0 = d1[1]; f.ok = true; f.vol = false; }
    const doit = enMarche ? ph >= ap : false; let t = 0;
    if (doit && !f.vol) { f.vol = true; f.x0 = f.x; f.z0 = f.z; f.a0 = f.a; f.y0 = f.y; f.dev = (Math.random() - 0.5) * 0.24 * K.titube - (Math.random() < 0.12 * K.titube ? 0.13 : 0); }
    if (!doit && f.vol) { f.vol = false; if (Math.random() < 0.05 * K.titube + 0.03 * tr) S.accroc = 1; }
    if (!enMarche) {                // à l'arrêt : un petit pas de côté quand le corps s'est trop éloigné du pied
      but(d1); const e = Math.hypot(d1[0] - f.x, d1[1] - f.z) / ech; if (!f.repas && e > 0.17 && !S.f[1 - i].repas) { f.repas = 0.001; f.x0 = f.x; f.z0 = f.z; }
      if (f.repas) { f.repas += dt / 0.34; t = Math.min(1, f.repas); f.x = lerp(f.x0, d1[0], doux(t)); f.z = lerp(f.z0, d1[1], doux(t)); f.y = 0.05 * Math.sin(Math.PI * t) * (1 - tr); f.a = vers(f.a, tr * 0.5 * Math.sin(Math.PI * t), dt * 9); if (t >= 1) f.repas = 0; } else { f.y = vers(f.y, 0, dt * 10); f.a = vers(f.a, 0, dt * 8); }
    } else { f.repas = 0; if (f.vol) {
      t = borne((ph - ap) / (1 - ap), 0, 1); but(d1); const e = doux(tr > 0.5 ? Math.pow(t, 1.25) : t); f.x = lerp(f.x0, d1[0], e); f.z = lerp(f.z0, d1[1], e);
      const haut = lerp(0.05 + 0.035 * v, 0.14, K.lourd ? 0.3 : 0) * (1 - K.raide * 0.55) + (v > 3 ? 0.06 * (v - 3) : 0);
      f.y = Math.max(0, haut * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - tr)) + (f.y0 || 0) * (1 - doux(t * 5));
      const leve = lerp(0.85 + 0.12 * Math.min(4, v), 0.2, K.raide), libre = lerp(Math.max(f.a0 || 0, leve * 0.8) * (1 - doux(t * 1.5)) - 0.28 * doux((t - 0.45) / 0.5) * (v < 3.4 ? 1 : 0.3), 0.72 * (1 - doux((t - 0.82) / 0.18)), tr); f.a = libre;
    } else f.y = vers(f.y, 0, dt * 25); }
    // repère du corps
    const wx = f.x - X, wz = f.z - Z; let lx = (wx * cy - wz * sy) / ech, lz = (wx * sy + wz * cy) / ech;
    f.lx = lx; f.lz = lz; f.sol = sol ? borne(sol(f.x, f.z), -0.6, 0.6) : 0; f.ph = ph; f.ap = ap;
    if (enMarche && !f.vol) {       // appui : talon posé, puis le pied se déroule quand le corps passe devant
      const derriere = -lz * Math.sign(S.marcheAv || 1), der = doux((derriere - 0.08) / 0.38) * lerp(1.05, 0.35, K.raide) * (1 - 0.2 * tr); f.a = vers(f.a, Math.max(der, 0) - (ph < ap * 0.12 && !tr ? 0.18 * (1 - ph / (ap * 0.12)) : 0), dt * 30);
      if (mal) sMal = Math.sin(Math.PI * borne(ph / ap, 0, 1));
    }
    if (!f.vol) { const w = enMarche ? Math.sin(Math.PI * borne(ph / ap, 0.02, 0.98)) : 0.5; portance += w; lat += w * lx; }
  }
  // bassin : porté par la jambe d'appui ; il s'affaisse sur la mauvaise jambe
  for (let i = 0; i < 2; i++) { const f = S.f[i]; if (f.vol) continue; const a = Math.max(0, f.a), H0 = R.semelle[i], ay = f.sol + H0 * Math.cos(a) + AVPIED * Math.sin(a), az = f.lz + AVPIED * (1 - Math.cos(a)) + H0 * Math.sin(a), hx = COTE[i] * R.ecart; const r = Lm * Lm - az * az - (f.lx - hx - S.lx) ** 2; hmin = Math.min(hmin, ay + Math.sqrt(Math.max(0.12, r))); }
  const plie = (K.genre === "course" || K.genre === "boite" ? 0.06 : 0.015) + 0.05 * K.voute * (1 - K.raide) + (K.lourd ? 0.03 : 0), rebond = v > 2.4 ? 0.035 * doux((v - 2.4) / 2) * Math.cos(2 * P2 * (S.ph - 0.14)) : 0;
  const hb = Math.max(R.hanche * 0.62, hmin - plie * (1 - 0.3 * portance) - 0.075 * K.traine * sMal * S.m - S.accroc * 0.09 - rebond);
  S.h = vers(S.h, hb, dt * (hb < S.h ? 20 : 13)); S.lx = vers(S.lx, borne((portance > 0.01 ? lat / portance : 0) * (0.42 + 0.3 * K.titube + (K.lourd ? 0.2 : 0)), -0.12, 0.12), dt * 9);
  S.accroc = Math.max(0, S.accroc - dt * 2.6); return sMal * S.m;
}
function poserJambes(S) {
  const R = S.R, K = S.K, p = S.p;
  for (let i = 0; i < 2; i++) {
    const f = S.f[i], H0 = R.semelle[i], a = f.a, c = COTE[i], mal = i === K.mal, tr = mal ? K.traine : 0; suivre(S, CU[i], B);
    let y = f.sol + f.y, z = f.lz, x = f.lx; if (a >= 0) { y += H0 * Math.cos(a) + AVPIED * Math.sin(a); z += AVPIED * (1 - Math.cos(a)) + H0 * Math.sin(a); } else { y += H0 * Math.cos(a) - 0.05 * Math.sin(a); z += H0 * Math.sin(a) * 0.6; }
    const lac = c * (0.1 + 0.5 * tr) + (K.cheville && mal ? c * 0.35 : 0), s = Math.sin(lac * 0.7), co = Math.cos(lac * 0.7);
    viser(S, CU[i], TI[i], PI[i], x, y, z, s, 0.05, co, 1); pied(S, i, lac, a, K.cheville && mal ? c * 0.55 : 0);
  }
}

// ============ buste, tête et bras ============
function tronc(S, dt, e, o, sMal) {
  const K = S.K, t = S.t, m = S.m, g = K.g, c1 = Math.cos(P2 * S.ph), s1 = Math.sin(P2 * S.ph), cm = COTE[K.mal], v = S.v, cr = doux((v - 2.6) / 2.4);
  const bruit = (k, f) => Math.sin(t * f + g[k]) * 0.6 + Math.sin(t * f * 1.73 + g[(k + 1) & 3] * 2) * 0.4;
  // à-coups nerveux de temps en temps
  if ((S.nsec -= dt) <= 0) { S.nsec = alea(1.2, 6); S.secX = alea(-6, 6); S.secZ = alea(-8, 8); S.cx.v += S.secX; S.cz.v += S.secZ; if (Math.random() < 0.4) S.b[Math.random() < 0.5 ? 0 : 1].f.v += alea(3, 9); }
  if (S.coupe[BR[0]] || S.coupe[AV[0]]) o.main = 1; else if (S.coupe[BR[1]] || S.coupe[AV[1]]) o.main = 0;
  const att = o.attaque, frappe = att >= 0 ? Math.sin(Math.PI * borne(att / 0.62, 0, 1)) : 0, elan = att >= 0 ? doux(att / 0.22) * (1 - doux((att - 0.22) / 0.2)) : 0;
  const lean = 0.05 + 0.42 * K.voute + 0.24 * cr + 0.05 * m, tb = K.titube;
  const tx = pas(S.tx, lean + 0.075 * m * Math.cos(2 * P2 * S.ph) * (1 - cr) + 0.2 * sMal * K.traine + (0.05 + 0.12 * tb * m) * bruit(0, 1.3) + S.accroc * 0.5 + 0.42 * frappe - 0.25 * elan, 90, 11, dt);
  const tz = pas(S.tz, -cm * 0.23 * sMal * K.traine - S.lx * (1.1 + 1.6 * tb) + (0.04 + 0.23 * tb * (0.3 + 0.7 * m)) * bruit(1, 1.05) + (K.lourd ? 0.09 * s1 * m : 0), 70, 9, dt);
  const ty = pas(S.ty, m * (0.17 + 0.14 * cr) * c1 + cm * 0.12 * K.traine + (0.05 + 0.08 * tb) * bruit(2, 0.8), 80, 10, dt);
  const q = S.q, p = S.p; p[0] = S.lx; p[1] = S.h; p[2] = -0.02 - 0.09 * Math.sin(Math.max(0, tx)) + 0; const roulis = -0.06 * m * s1 + cm * 0.08 * sMal * K.traine;
  qEuler(-0.16 * m * c1 * (1 - 0.3 * cr) + cm * 0.1 * K.traine, 0.05 + 0.22 * tx, roulis + tz * 0.15, q, 0); suivre(S, T, B); qEuler(ty * 0.4, tx * 0.62, tz * 0.6, q, T * 4); suivre(S, C, T);
  const lacB = ty * 1.05, dosX = tx + 0.24 * K.voute; qEuler(lacB, dosX, tz + K.epaule, q, C * 4); suivre(S, N, C);
  // tête : retenue par un cou mou, elle suit le corps avec du retard et cherche sa proie
  const regard = o.regard ?? 0, cx = pas(S.cx, 0.12 + K.teteX + 0.12 * bruit(3, 0.7) - 0.35 * elan + 0.3 * frappe, 60, 6.5, dt), cz = pas(S.cz, K.tete - tz * 0.9 + 0.1 * bruit(0, 0.6), 46, 5.5, dt), cyy = pas(S.cy, regard + 0.22 * bruit(1, 0.45), 26, 7, dt);
  // la tête se redresse pour garder la face vers l'avant même quand le dos est rond
  qEuler(lerp(lacB, cyy, 0.4), lerp(dosX, cx, 0.45), lerp(tz, cz, 0.5), q, N * 4); suivre(S, H, N); qEuler(cyy, cx, cz, q, H * 4); suivre(S, M, H);
  S.mach = vers(S.mach, 0.1 + 0.1 * (1 + bruit(2, 1.9)) + 0.45 * Math.max(frappe, elan) + (o.cri || 0) * 0.6, dt * 9); qEuler(cyy, cx + S.mach, cz, q, M * 4);
  for (let i = 0; i < 2; i++) {
    const b = S.b[i], c = COTE[i], sw = (i ? -1 : 1) * c1 * m; let a, oo, f, tw = 0, ra = 24, am = 3.2, po = -0.15; const genre = K.bras === "un" ? (i === K.leve ? "tendus" : "ballants") : K.bras;
    if (genre === "tendus") { a = 1.28 + 0.1 * bruit(i, 1.1) + 0.05 * sw - 0.1 * i; oo = -0.06 + 0.07 * bruit(i + 1, 0.9); f = 0.22 + 0.12 * bruit(i + 2, 1.4); tw = 0.25; ra = 48; am = 7; po = -0.6 + 0.2 * bruit(i, 2.1); }
    else if (genre === "course") { a = 0.62 + 0.75 * sw + 0.15 * bruit(i, 2.3); oo = 0.22 + 0.12 * bruit(i + 1, 1.7); f = 0.95 - 0.3 * sw + 0.25 * bruit(i + 2, 2.6); tw = 0.35; ra = 90; am = 9; po = -0.35; }
    else if (genre === "lourds") { a = 0.12 + 0.3 * sw; oo = 0.3 + 0.04 * bruit(i, 0.7); f = 0.35 + 0.12 * sw; tw = 0.45; ra = 40; am = 6; }
    else { a = 0.06 + 0.2 * sw + 0.12 * tx; oo = 0.1 - c * tz * 0.75 + 0.05 * bruit(i, 0.8); f = 0.2 + 0.1 * sw; ra = 26; am = 2.6; }   // ballants : ils pendent et se balancent tout seuls
    if (o.proche > 0 && genre !== "lourds") { a = lerp(a, 1.35 - 0.12 * i, o.proche); f = lerp(f, 0.35, o.proche); oo = lerp(oo, 0.02, o.proche); ra = lerp(ra, 60, o.proche); am = lerp(am, 8, o.proche); po = lerp(po, -0.35, o.proche); }
    if (att >= 0) { const d = i === (o.main ?? 1) ? 0 : 0.09, k = borne(att - d, 0, 1), arme = doux(k / 0.2) * (1 - doux((k - 0.2) / 0.13)), bat = doux((k - 0.2) / 0.13) * (1 - doux((k - 0.42) / 0.25)); a = lerp(a, 2.35, arme); a = lerp(a, 0.75, bat); f = lerp(f, 1.15, arme); f = lerp(f, 0.3, bat); oo = lerp(oo, 0.4, arme); oo = lerp(oo, -0.3, bat); const w = Math.max(arme, bat); ra = lerp(ra, 230, w); am = lerp(am, 20, w); }
    const A = borne(pas(b.a, a, ra, am, dt), -1, 2.9), O2 = borne(pas(b.o, oo, ra, am, dt), -0.4, 1.5), Ff = borne(pas(b.f, f, ra * 0.8, am * 0.9, dt), 0.02, 2.2); bras(S, i, A, O2, Ff, tw, lacB, po);
  }
}

// ============ autres poses ============
function ramper(S, u, dt, o) {
  const K = S.K, cy = Math.cos(S.lac), sy = Math.sin(S.lac), v = Math.max(S.v, 0), L = 0.62, ech = o.ech, t = S.t, av = v > 0.03, R = S.R; if (av) S.ph = (S.ph + v * dt / L) % 1; const s1 = Math.sin(P2 * S.ph), c1 = Math.cos(P2 * S.ph), q = S.q, p = S.p;
  const tire = Math.max(0, Math.sin(2 * P2 * S.ph)) * (av ? 1 : 0); S.h = vers(S.h, 0.13, dt * 9); S.lx = vers(S.lx, 0, dt * 8); p[0] = 0.03 * s1; p[1] = S.h; p[2] = -0.2; const la = 0.2 * c1 * (av ? 1 : 0);
  qEuler(la * -0.8, 1.5, 0.1 * s1, q, 0); suivre(S, T, B); qEuler(la * 0.2, 1.4 - 0.08 * tire, 0.05 * s1, q, T * 4); suivre(S, C, T); qEuler(la, 1.2 - 0.12 * tire, -0.12 * s1, q, C * 4); suivre(S, N, C);
  qEuler(la * 0.5, 0.75, K.tete * 0.4, q, N * 4); suivre(S, H, N); const ty = 0.18 * Math.sin(t * 1.7 + K.g[0]); qEuler(ty, 0.12 + 0.1 * Math.sin(t * 2.3), K.tete * 0.8, q, H * 4); suivre(S, M, H); S.mach = vers(S.mach, 0.25 + 0.15 * Math.sin(t * 3), dt * 6); qEuler(ty, 0.12 + S.mach, K.tete * 0.8, q, M * 4);
  for (let i = 0; i < 2; i++) {     // les mains s'agrippent au sol et tirent le corps
    const f = S.fm[i], c = COTE[i], ph = (S.ph + (i ? 0.5 : 0)) % 1, ap = 0.62; suivre(S, BR[i], C); const shx = p[BR[i] * 3], shz = p[BR[i] * 3 + 2], rest = av ? (1 - ph) * L : 0;
    const but = () => { const lz = (shz + 0.4) * ech + rest * S.vaRampe, lx = (shx + c * (0.09 + f.dev)) * ech; d1[0] = u.x + lx * cy + lz * sy; d1[1] = u.z - lx * sy + lz * cy; };
    if (!f.ok || Math.hypot(f.x - u.x, f.z - u.z) > 2.5 * ech) { but(); f.x = d1[0]; f.z = d1[1]; f.ok = true; f.vol = false; } const doit = av && ph >= ap; let y = 0; if (doit && !f.vol) { f.vol = true; f.x0 = f.x; f.z0 = f.z; f.dev = alea(-0.03, 0.1); } if (!doit) f.vol = false;
    if (f.vol) { const k = borne((ph - ap) / (1 - ap), 0, 1); but(); f.x = lerp(f.x0, d1[0], doux(k)); f.z = lerp(f.z0, d1[1], doux(k)); y = 0.15 * Math.sin(Math.PI * k); }
    const wx = f.x - u.x, wz = f.z - u.z; viser(S, BR[i], AV[i], MA[i], (wx * cy - wz * sy) / ech, 0.06 + y, (wx * sy + wz * cy) / ech, c * -0.75, -0.75, 0.25, 1);
    // jambe encore là : elle traîne derrière
    suivre(S, CU[i], B); const b2 = 0.14 * Math.sin(P2 * S.ph + i * 2.4) * (av ? 1 : 0.2); viser(S, CU[i], TI[i], PI[i], p[CU[i] * 3] + c * (0.08 + 0.06 * i) + b2 * 0.5, 0.07, p[CU[i] * 3 + 2] - R.jambe * (0.93 + 0.04 * Math.sin(S.ph * P2 + i)), c, -0.2, 0, 1); pied(S, i, c * 0.5, 1.45, 0);
  }
}
function sauter(S, k, o) {           // bond d'un coureur : ramassé, puis bras en avant
  const q = S.q, p = S.p, R = S.R, prep = 1 - doux((k - 0.1) / 0.16), vol = 1 - prep, rec = doux((k - 0.82) / 0.18), tx = lerp(1.05, 0.95, vol); p[0] = 0; const hs = o.haut || 0; p[1] = lerp(R.hanche * 0.68, R.hanche * 0.92, vol) + hs; p[2] = -0.12 * prep;
  qEuler(0, 0.35 + 0.35 * vol, 0, q, 0); suivre(S, T, B); qEuler(0, tx * 0.85, 0, q, T * 4); suivre(S, C, T); qEuler(0, tx, 0, q, C * 4); suivre(S, N, C); qEuler(0, 0.45, 0, q, N * 4); suivre(S, H, N); qEuler(0, 0.02, S.K.tete * 0.4, q, H * 4); suivre(S, M, H); qEuler(0, 0.55, S.K.tete * 0.4, q, M * 4);
  for (let i = 0; i < 2; i++) { const c = COTE[i]; bras(S, i, lerp(-0.7, 1.75, vol), 0.3, lerp(0.6, 0.35, vol), 0.3, 0, lerp(0, 0.4, vol)); suivre(S, CU[i], B); const der = i === S.K.mal; viser(S, CU[i], TI[i], PI[i], c * 0.13, hs + lerp(R.semelle[i], lerp(der ? 0.34 : 0.42, 0.12, rec), vol), lerp(der ? -0.18 : 0.1, lerp(der ? -0.62 : -0.1, 0.25, rec), vol), c * 0.2, 0, 1, 1); pied(S, i, c * 0.15, lerp(0.3, 1.1 * (1 - rec), vol), 0); S.f[i].ok = false; }
}
// À terre : membres mous qui retombent dans le plan du sol. w = bascule (0 debout, 1 couché)
function gesir(S, dt, w) {
  const q = S.q, p = S.p, R = S.R, D = S.mort, c0 = D.dos ? Math.PI : 0, k = 55, am = D.pose ? 13 : 6; const J = D.j; let reste = dt; while (reste > 1e-4) { const h = Math.min(reste, 1 / 90); reste -= h; for (const n in J) { const r = J[n]; r.v += (k * (D.but[n] - r.a) - am * r.v) * h; r.a += r.v * h; } }
  const plat = doux((w - 0.55) / 0.4), ty = J.ty.a, tz = J.tz.a; p[0] = 0; p[1] = R.hanche - (D.recul || 0); p[2] = 0.02 * plat; qEuler(c0 + J.by.a, 0, J.bz.a, q, 0); suivre(S, T, B); qEuler(c0 + ty * 0.5, J.tx.a * 0.5 * (1 - plat), tz * 0.6, q, T * 4); suivre(S, C, T); qEuler(c0 + ty, J.tx.a * (1 - plat), tz, q, C * 4); suivre(S, N, C);
  qEuler(c0 + ty + J.cy.a * 0.4, J.cx.a * 0.5, tz + J.cz.a * 0.5, q, N * 4); suivre(S, H, N); qEuler(c0 + ty + J.cy.a, J.cx.a, tz + J.cz.a, q, H * 4); suivre(S, M, H); qEuler(c0 + ty + J.cy.a, J.cx.a + 0.35, tz + J.cz.a, q, M * 4);
  const cc = Math.cos(c0), av = D.dos ? -1 : 1;
  for (let i = 0; i < 2; i++) {     // bras et jambes : angles dans le plan du corps, plus une composante libre pendant la chute
    const c = COTE[i] * cc, libre = 1 - plat, b = i ? "D" : "G"; suivre(S, BR[i], C); let a = J["b" + b].a, f = J["f" + b].a, z = J["bz" + b].a * libre;
    d1[0] = c * Math.sin(a); d1[1] = -Math.cos(a); d1[2] = z * av; norme(d1); h1[0] = 0; h1[1] = 0; h1[2] = c * 1; croix(d1, h1, dj); croix(dj, d1, h1); norme(h1); poser(S, BR[i], AV[i], MA[i], d1, h1, f, 0.2);
    suivre(S, CU[i], B); a = J["j" + b].a; f = J["g" + b].a; z = J["jz" + b].a * libre; d1[0] = c * Math.sin(a); d1[1] = -Math.cos(a); d1[2] = z * av; norme(d1); h1[0] = 0; h1[1] = 0; h1[2] = c; croix(d1, h1, dj); croix(dj, d1, h1); norme(h1); poser(S, CU[i], TI[i], PI[i], d1, h1, -f, 0);
    // encore debout ou à genoux : le pied reste au sol, le genou plie sous le poids
    if (plat < 0.35 && !D.recul) { const bas = Math.max(0, -(D.dy || 0)), s = D.dos ? -1 : 1, k = PI[i] * 3, w2 = 1 - plat / 0.35, ax = p[CU[i] * 3] + c * 0.03, ay = R.semelle[i] + bas, az = s * ((i ? 0.06 : -0.1) - 0.85 * bas); viser(S, CU[i], TI[i], PI[i], lerp(p[k], ax, w2), lerp(p[k + 1], ay, w2), lerp(p[k + 2], az, w2), c * 0.12, 0, s, 1); }
    const Lp = c0 + COTE[i] * lerp(0.2, 1.25, plat); pied(S, i, Lp, D.dos ? 0.15 : lerp(0.3, 1.25, plat), 0);
  }
}
export function mourir(S, e, o = {}) {
  const dos = o.dos ?? false, L = S.b, a = (n) => ({ a: n, v: 0 }), D = S.mort = { dos, t: 0, pose: false, j: {}, but: {} };
  if (dos) {                                       // il tombera du côté du coup, sur le dos : le corps garde la même orientation à l'écran
    e.mesh.rotation.y += Math.PI; const t = new Float32Array([0, 1, 0, 0]), r = new Float32Array(4);
    for (let i = 0; i < NB; i++) { qMul(t, 0, S.q, i * 4, r, 0); S.q.set(r, i * 4); S.p[i * 3] *= -1; S.p[i * 3 + 2] *= -1; }
  }
  if (o.aTerre) {                                  // rampant : déjà au sol, il s'affale sur place au lieu de se relever
    if (e.anim) e.anim.fall = { done: true }; e.mesh.rotation.x = Math.PI / 2; D.recul = S.R.hanche + 0.2; const t = new Float32Array([-Math.SQRT1_2, 0, 0, Math.SQRT1_2]), r = new Float32Array(4);
    for (let i = 0; i < NB; i++) { qMul(t, 0, S.q, i * 4, r, 0); S.q.set(r, i * 4); const y = S.p[i * 3 + 1], z = S.p[i * 3 + 2]; S.p[i * 3 + 1] = z; S.p[i * 3 + 2] = -y; }
  }
  const cote = Math.random() < 0.5 ? -1 : 1;
  D.but = { tx: 0, ty: alea(-0.35, 0.35), tz: alea(-0.22, 0.22), by: alea(-0.15, 0.15), bz: alea(-0.12, 0.12), cy: cote * alea(0.4, 1.15), cx: alea(-0.1, 0.12), cz: alea(-0.35, 0.35), bG: alea(0.25, 2.5), bD: alea(0.25, 2.5), fG: alea(0.1, 1.7), fD: alea(0.1, 1.7), bzG: 0, bzD: 0, jG: alea(0.08, 0.5), jD: alea(0.08, 0.5), gG: alea(0.05, 0.4), gD: alea(0.05, 0.4), jzG: 0, jzD: 0 };
  if (o.sobre) for (const n in D.but) D.but[n] *= 0.25;
  else if (Math.random() < 0.5) { const s = Math.random() < 0.5 ? "G" : "D"; D.but["j" + s] = alea(0.7, 1.1); D.but["g" + s] = alea(1, 1.7); }   // une jambe repliée
  D.j = { tx: a(S.tx.a), ty: a(0), tz: a(S.tz.a), by: a(0), bz: a(0), cy: a(0), cx: a(S.cx.a), cz: a(S.cz.a), bG: { a: L[0].o.a, v: alea(3, 9) }, bD: { a: L[1].o.a, v: alea(3, 9) }, fG: a(0.4), fD: a(0.4), bzG: { a: 0.6, v: alea(0, 6) }, bzD: { a: 0.6, v: alea(0, 6) }, jG: a(0.12), jD: a(0.12), gG: a(0.3), gD: a(0.3), jzG: a(alea(0, 0.4)), jzD: a(alea(-0.3, 0.2)) };
}

// ============ une image ============
// o : { ech, sol(x, z) hauteur relative, attaque (s depuis la frappe, -1 sinon), main, proche 0..1, regard, cri, rampe, saut (0..1 ou null), mort, doux }
export function animer(S, e, dt, o) {
  dt = Math.min(dt, 0.1); if (dt <= 0) return; S.t += dt; const X = e.pos.x, Z = e.pos.z, ech = o.ech || 1;
  if (o.mort) {
    if (!S.mort) mourir(S, e, o); const D = S.mort, w = borne(e.mesh.rotation.x / (Math.PI / 2), 0, 1); D.t += dt;
    if (D.fige) return;
    // tant qu'il est encore debout, les pieds restent plantés : les genoux plient sous lui
    changer(S, "mort", 0.22); D.dy = o.dy || 0; if (o.sansTete && w < 0.3) { const e2 = Math.sin(S.t * 9); D.j.bzG.v += (22 + 14 * e2) * dt; D.j.bzD.v += (22 - 14 * e2) * dt; D.j.tz.v += 5 * Math.sin(S.t * 6) * dt; } if (w > 0.97 && !D.pose) { D.pose = true; for (const n in D.j) if (n[0] === "b" || n[0] === "f" || n[0] === "c") D.j[n].v += alea(-5, 5); }
    gesir(S, dt, w); fondre(S, dt); ecrire(S); if (D.pose && (D.tp = (D.tp || 0) + dt) > 1.6) D.fige = true; return;
  }
  const lac = e.yaw || 0; if (S.px === null) { S.px = X; S.pz = Z; S.lac = lac; }
  let vx = (X - S.px) / dt, vz = (Z - S.pz) / dt; S.px = X; S.pz = Z; if (vx * vx + vz * vz > 300) { vx = vz = 0; S.f[0].ok = S.f[1].ok = S.fm[0].ok = S.fm[1].ok = false; }
  S.vx = vers(S.vx, vx, dt * 10); S.vz = vers(S.vz, vz, dt * 10); const dl = Math.atan2(Math.sin(lac - S.lac), Math.cos(lac - S.lac)); S.lac = lac; const V0 = Math.hypot(S.vx, S.vz); S.v = V0 / ech; S.m = vers(S.m, doux((S.v - 0.1) / 0.6), dt * 8);
  const sy = Math.sin(lac), cy = Math.cos(lac); if (V0 > 9 * ech) { S.vx *= 0.2; S.vz *= 0.2; }
  if (V0 > 0.05) { S.marcheAv = (S.vx * sy + S.vz * cy) / V0; S.marcheCo = (S.vx * cy - S.vz * sy) / V0; } else { S.marcheAv = 1; S.marcheCo = 0; } S.vaRampe = Math.max(0, S.marcheAv);
  for (const f of S.f) if (f.ok && Math.hypot(f.x - X, f.z - Z) > 1.5 * ech + 0.12 * V0) f.ok = false;
  if (o.impact) { S.tx.v += o.impact.av * 7; S.tz.v -= o.impact.co * 7; S.cx.v -= o.impact.av * 9; S.cz.v += o.impact.co * 9; S.accroc = Math.max(S.accroc, 0.5 * Math.min(1, Math.hypot(o.impact.av, o.impact.co))); }
  S.ty.v -= borne(dl, -0.3, 0.3) * 3;
  if (o.rampe) { changer(S, "rampe", 0.45); ramper(S, e.pos, dt, o); }
  else if (o.saut != null) { changer(S, "saut", 0.12); sauter(S, o.saut, o); }
  else { changer(S, "marche", 0.28); const s = marcher(S, e.pos, dt, o); tronc(S, dt, e, o, s); poserJambes(S); }
  fondre(S, dt); ecrire(S);
}
// position d'un point d'une articulation, dans le repère de l'unité
export const articulation = (S, j) => [S.p[j * 3], S.p[j * 3 + 1], S.p[j * 3 + 2]];

// ============ membres arrachés ============
// pièces = articulations emportées ; sur = articulation qui garde la plaie ; bout = vers où pointe le morceau ; genre de plaie
const LOT = {
  tete: { p: [N, H, M], sur: C, bout: H, genre: "cou" }, bas: { p: [B, CU[0], TI[0], PI[0], CU[1], TI[1], PI[1]], sur: T, bout: null, genre: "taille" },
  brasG: { p: [BR[0], AV[0], MA[0]], sur: C, bout: AV[0], genre: "membre" }, brasD: { p: [BR[1], AV[1], MA[1]], sur: C, bout: AV[1], genre: "membre" },
  avantG: { p: [AV[0], MA[0]], sur: BR[0], bout: MA[0], genre: "double" }, avantD: { p: [AV[1], MA[1]], sur: BR[1], bout: MA[1], genre: "double" },
  jambeG: { p: [CU[0], TI[0], PI[0]], sur: B, bout: TI[0], genre: "membre" }, jambeD: { p: [CU[1], TI[1], PI[1]], sur: B, bout: TI[1], genre: "membre" },
  tibiaG: { p: [TI[0], PI[0]], sur: CU[0], bout: PI[0], genre: "double" }, tibiaD: { p: [TI[1], PI[1]], sur: CU[1], bout: PI[1], genre: "double" },
};
export const estCoupe = (S, nom) => !!S.coupe[LOT[nom].p[0]];
export const sansJambe = (S) => !!(S.coupe[TI[0]] || S.coupe[TI[1]]);
export const morceauxLibres = (S) => Object.keys(LOT).filter((n) => !S.coupe[LOT[n].p[0]] && !S.coupe[LOT[n].sur]);
const noeudDe = (S, j) => { let n = S.noeuds[j]; if (!n) { const o = new (FAUX[0].constructor)(); S.peau.parent.add(o); n = S.noeuds[j] = { o, j }; } n.o.position.set(S.p[j * 3], S.p[j * 3 + 1], S.p[j * 3 + 2]); n.o.quaternion.set(S.q[j * 4], S.q[j * 4 + 1], S.q[j * 4 + 2], S.q[j * 4 + 3]); return n.o; };
// Copie rigide du morceau dans sa pose actuelle ; il disparaît du corps.
// Renvoie { mesh, axe, rayon (de la plaie), long, large, noeud, pos, axeN, genre } ou null. garder = false : rien n'est copié (tête qui éclate).
export function detacher(S, nom, Mesh, V3, Q, garder = true) {
  const D = LOT[nom], lot = D?.p; if (!lot || S.coupe[lot[0]] || S.coupe[D.sur]) return null; const g = S.geo, at = g.attributes, pos = at.position.array, nor = at.normal?.array, si = at.skinIndex.array, sw = at.skinWeight.array, idx = g.index.array, M4 = S.sk.boneMatrices, dans = new Set(lot), n = pos.length / 3;
  const du = new Uint8Array(n); for (let i = 0; i < n; i++) { let w = 0, mort = 0; for (let k = 0; k < 4; k++) { const j = si[i * 4 + k], v = sw[i * 4 + k]; if (dans.has(j)) w += v; if (S.coupe[j]) mort += v; } du[i] = w > 0.4 && mort < 0.5 ? 1 : 0; }
  const carte = new Map(), nIdx = [], som = []; for (let i = 0; i < idx.length; i += 3) if (du[idx[i]] && du[idx[i + 1]] && du[idx[i + 2]]) for (let k = 0; k < 3; k++) { const v = idx[i + k]; let j = carte.get(v); if (j === undefined) { j = som.length; carte.set(v, j); som.push(v); } nIdx.push(j); }
  if (nIdx.length < 9) return null; const p0 = lot[0] * 3, X = S.p[p0], Y = S.p[p0 + 1], Z = S.p[p0 + 2], P2p = new Float32Array(som.length * 3), N2 = new Float32Array(som.length * 3);
  som.forEach((v, j) => { let W = 0; for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k], os = si[v * 4 + k]; if (!w || S.coupe[os]) continue; W += w; const m = (dans.has(os) ? os : lot[0]) * 16, x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; for (let c = 0; c < 3; c++) { P2p[j * 3 + c] += w * (M4[m + c] * x + M4[m + 4 + c] * y + M4[m + 8 + c] * z + M4[m + 12 + c]); if (nor) N2[j * 3 + c] += w * (M4[m + c] * nor[v * 3] + M4[m + 4 + c] * nor[v * 3 + 1] + M4[m + 8 + c] * nor[v * 3 + 2]); } } P2p[j * 3] = P2p[j * 3] / W - X; P2p[j * 3 + 1] = P2p[j * 3 + 1] / W - Y; P2p[j * 3 + 2] = P2p[j * 3 + 2] / W - Z; });
  // direction du morceau, longueur et rayon de la plaie, mesurés sur la forme
  const axe = new V3(); if (D.bout != null) axe.set(S.p[D.bout * 3] - X, S.p[D.bout * 3 + 1] - Y, S.p[D.bout * 3 + 2] - Z); else axe.set(X - S.p[D.sur * 3], Y - S.p[D.sur * 3 + 1], Z - S.p[D.sur * 3 + 2]); axe.normalize();
  let long = 0, r = 0, nr = 0, large = 0; for (let j = 0; j < som.length; j++) { const x = P2p[j * 3], y = P2p[j * 3 + 1], z = P2p[j * 3 + 2], t = x * axe.x + y * axe.y + z * axe.z, d = Math.hypot(x - axe.x * t, y - axe.y * t, z - axe.z * t); long = Math.max(long, t); large = Math.max(large, d); if (Math.abs(t) < 0.075) { r += d; nr++; } }
  const borneR = { cou: [0.05, 0.1], taille: [0.11, 0.24], membre: [0.045, 0.13], double: [0.035, 0.09] }[D.genre], rayon = borne(nr ? r / nr : 0.07, borneR[0], borneR[1] * (S.K.lourd ? 1.6 : 1));
  const nd = noeudDe(S, D.sur), inv = new Q().copy(nd.quaternion).conjugate(), pt = new V3(X - S.p[D.sur * 3], Y - S.p[D.sur * 3 + 1], Z - S.p[D.sur * 3 + 2]).applyQuaternion(inv), R = { mesh: null, axe, rayon, long, large, noeud: nd, pos: pt, axeN: axe.clone().applyQuaternion(inv), genre: D.genre };
  if (garder) { const G = g.constructor, A = at.position.constructor, o = new G(); o.setAttribute("position", new A(P2p, 3)); if (nor) o.setAttribute("normal", new A(N2, 3)); for (const nm of ["uv", "color"]) { const a = at[nm]; if (!a) continue; const t = a.itemSize, q = new a.array.constructor(som.length * t); som.forEach((v, j) => { for (let c = 0; c < t; c++) q[j * t + c] = a.array[v * t + c]; }); o.setAttribute(nm, new A(q, t, a.normalized)); } o.setIndex(new A(new Uint16Array(nIdx), 1)); o.computeBoundingSphere(); const m = R.mesh = new Mesh(o, S.peau.material); m.castShadow = false; m.position.copy(pt); m.quaternion.copy(inv); nd.add(m); }
  nd.updateWorldMatrix?.(true, true);
  // les plaies déjà ouvertes sur la partie emportée partent avec elle
  for (const k of lot) { S.coupe[k] = 1; const nn = S.noeuds[k]; if (nn) for (const c of [...nn.o.children]) { if (R.mesh) R.mesh.attach(c); else nn.o.remove(c); } }
  if (nom.startsWith("jambe") || nom.startsWith("tibia")) { S.K.mal = nom.endsWith("G") ? 0 : 1; S.K.traine = 1; } ecrire(S); return R;
}
// ce que le jeu dessine encore sur le corps d'origine (impacts de balles) suit la pose du squelette
export function recaler(S, b, V3, Q) {
  const P = S.R.P, q = S.q, p = S.p; const poserSur = (o, j, x, y, z) => { if (!o) return; const k = j * 3; qRot(q, j * 4, x - P[k], y - P[k + 1], z - P[k + 2], d1, 0); o.position.set(p[k] + d1[0], p[k + 1] + d1[1], p[k + 2] + d1[2]); o.quaternion.set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]); };
  poserSur(b.upper, C, 0, 0.82, 0); poserSur(b.legL, CU[0], P[CU[0] * 3], 0.82, 0); poserSur(b.legR, CU[1], P[CU[1] * 3], 0.82, 0);
}

// niveau de détail affiché (0 = de près). Renvoie false si le niveau voulu reste à fabriquer et que « fabriquer » est refusé.
export function detail(S, k, fabriquer = true) {
  const M = S.modele; if (!M?.niveaux || S.lod === k) return true; if (!M.niveaux[k] && !fabriquer) return false;
  const g = M.niveau(k); if (!g.boundingSphere) { g.computeBoundingSphere(); g.boundingSphere.center.copy(S.peau.boundingSphere.center); g.boundingSphere.radius = S.peau.boundingSphere.radius; } S.peau.geometry = g; if (S.lueur && g._lueur) S.lueur.geometry = g._lueur; S.geo = g; S.lod = k; return true;
}
