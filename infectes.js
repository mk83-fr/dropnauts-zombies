// Infectés sculptés (0.43) : têtes, troncs, bras et jambes interchangeables, assemblés en une seule surface souple par
// apparence, en trois niveaux de détail. Pièces générées par outils/ (sculpture par formes implicites) : modeles/infectes/*.json
import { JOINTS, repos, poidsMembre, poidsTronc, quatre } from "./squelette.js?v=0.43.0";
const { B, T, C, N, H, M, BR, AV, MA, CU, TI, PI, NB } = JOINTS;
const octets = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
const LIN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)), rgb = (h) => [LIN[(h >> 16) & 255], LIN[(h >> 8) & 255], LIN[h & 255]];
const doux = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const ZONES = ["peau", "haut", "veste", "bas", "chaussure", "cheveux", "peint", "accent", "lueur", "cuir"];
const SANG = rgb(0x4a0b0a), BLANC = [1, 1, 1];

export async function chargerInfectes(base) {
  const lire = async (f) => { const r = await fetch(new URL("modeles/infectes/" + f, base).href); if (!r.ok) throw new Error("infectés : " + r.status); return r.json(); };
  return { ...(await lire("pieces.json")) };
}
const lus = new WeakMap();
function lire(p, lod) {
  const q = p.l[lod]; let r = lus.get(q); if (r) return r; const v = new Uint16Array(octets(q.v).buffer), n = new Int8Array(octets(q.n).buffer), pos = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) pos[i] = q.o[i % 3] + (v[i] / 65535) * q.s; r = { pos, nor: Float32Array.from(n, (x) => x / 127), col: octets(q.c), zone: octets(q.z), sang: octets(q.b), t: new Uint16Array(octets(q.t).buffer) }; lus.set(q, r); return r;
}
// articulations d'un gabarit : { hanche, genou, cheville, orteil, epaule, coude, main (côté x < 0, repère du jeu), cou, tete, mach }
export function reposDe(J) {
  const P = new Float32Array(NB * 3), pose = (j, v, m = 1) => { P[j * 3] = v[0] * m; P[j * 3 + 1] = v[1]; P[j * 3 + 2] = v[2]; };
  for (let i = 0; i < 2; i++) { const m = i ? -1 : 1; pose(CU[i], J.hanche, m); pose(TI[i], J.genou, m); pose(PI[i], J.cheville, m); pose(BR[i], J.epaule, m); pose(AV[i], J.coude, m); pose(MA[i], J.main, m); }
  const hy = J.hanche[1], hz = J.hanche[2], ey = J.epaule[1], ez = J.epaule[2]; pose(B, [0, hy, hz]); pose(T, [0, hy + (ey - hy) * 0.38, hz + (ez - hz) * 0.38]); pose(C, [0, hy + (ey - hy) * 0.72, hz + (ez - hz) * 0.72]); pose(N, J.cou); pose(H, J.tete); pose(M, J.mach);
  return repos(P, [J.orteil, [-J.orteil[0], J.orteil[1], J.orteil[2]]]);
}
// look = { gabarit, tete, tronc, brasG, brasD, jambeG, jambeD, plus: [], pal: { peau, haut, … } }
export function composer(D, look, G, A) {
  const J = D.gabarits[look.gabarit || "normal"], R = J.R || (J.R = reposDe(J)), P = R.P, lots = [["tete." + look.tete, 0], ["tronc." + look.tronc, 0], ["bras." + look.brasG, 0], ["bras." + look.brasD, 1], ["jambe." + look.jambeG, 0], ["jambe." + look.jambeD, 1], ...(look.plus || []).map((n) => [n, 0])].filter(([n]) => D.pieces[n]);
  const pal = ZONES.map((z) => (z === "peint" || z === "lueur" ? BLANC : rgb(look.pal[z] ?? 0x555555)));
  const faire = (lod) => {
    let nv = 0, nt = 0; const L = lots.map(([n, m]) => { const q = lire(D.pieces[n], lod); nv += q.pos.length / 3; nt += q.t.length; return [D.pieces[n], q, m]; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ix = nv > 65535 ? new Uint32Array(nt) : new Uint16Array(nt); let o = 0, io = 0;
    for (const [p, q, m] of L) {
      const n = q.pos.length / 3, s = m ? -1 : 1, i = m, mb = J.mach[1] + (J.bouche ?? -0.034), kt = J.echTete || 1;
      for (let k = 0; k < n; k++) {
        const a = k * 3, x = q.pos[a] * s, y = q.pos[a + 1], z = q.pos[a + 2], d = (o + k) * 3; pos[d] = x; pos[d + 1] = y; pos[d + 2] = z; nor[d] = q.nor[a] * s; nor[d + 1] = q.nor[a + 1]; nor[d + 2] = q.nor[a + 2];
        const c = pal[q.zone[k]], b = q.sang[k] / 255; for (let e = 0; e < 3; e++) { const v = LIN[q.col[a + e]] * c[e]; col[d + e] = v + (SANG[e] * (0.45 + 0.55 * LIN[q.col[a + e]]) - v) * b; }
        let w; if (p.g === "tronc") { w = poidsTronc(P, x, y, z);
          const bas = doux((J.hanche[1] - 0.03 - y) / 0.2) * 0.85; if (bas > 0) { const dr = doux(x / 0.09 + 0.5); for (const q of w) q[1] *= 1 - bas; w.push([CU[0], bas * (1 - dr)], [CU[1], bas * dr]); } } else if (p.g === "tete") { const jw = doux((mb - y) / (0.014 * kt)) * doux((z - J.tete[2] - 0.0) / (0.045 * kt)); w = [[H, 1 - jw], [M, jw]]; } else if (p.g === "poitrine") w = [[C, 1]]; else if (p.g === "bassin") w = [[B, 1]];
        else { const [a1, b1, c1, d1] = p.g === "bras" ? [BR[i], AV[i], MA[i], C] : [CU[i], TI[i], PI[i], B], f = poidsMembre(P, a1, b1, c1, x, y, z, p.g === "bras" ? 0.045 : 0.06, 0.03); w = [[a1, f[0]], [b1, f[1]], [c1, f[2]], [d1, f[3]]]; }
        quatre(w).forEach(([j, v], e) => { si[(o + k) * 4 + e] = j; sw[(o + k) * 4 + e] = v; });
      }
      for (let k = 0; k < q.t.length; k += 3) { ix[io + k] = q.t[k] + o; ix[io + k + 1] = q.t[k + (m ? 2 : 1)] + o; ix[io + k + 2] = q.t[k + (m ? 1 : 2)] + o; } o += n; io += q.t.length;
    }
    // ce qui luit (bubons, acide) forme une surface à part, avec sa propre matière
    let lum = null; const zv = new Uint8Array(nv); let q0 = 0; for (const [, q] of L) { zv.set(q.zone, q0); q0 += q.zone.length; } const lm = []; for (let k = 0; k < ix.length; k += 3) if (zv[ix[k]] === 8 && zv[ix[k + 1]] === 8 && zv[ix[k + 2]] === 8) lm.push(ix[k], ix[k + 1], ix[k + 2]);
    const g = new G(); g.setAttribute("position", new A(pos, 3)); g.setAttribute("normal", new A(nor, 3)); g.setAttribute("color", new A(col, 3)); g.setAttribute("uv", new A(new Float32Array(nv * 2), 2)); g.setAttribute("skinIndex", new A(si, 4)); g.setAttribute("skinWeight", new A(sw, 4)); g.setIndex(new A(ix, 1));
    if (lm.length) { lum = new G(); for (const n in g.attributes) lum.setAttribute(n, g.attributes[n]); lum.setIndex(new A(new ix.constructor(lm), 1)); } g._lueur = lum; return g;
  };
  const M0 = { R, lueur: null, niveaux: [null, null, null], niveau(k) { return this.niveaux[k] || (this.niveaux[k] = faire(k)); } }; Object.defineProperty(M0, "geo", { get() { return this.niveau(0); } }); return M0;
}

// ============ apparences ============
const PEAUX = [0x8c9478, 0x7f8a68, 0x969a86, 0x8a8a70, 0x9a9484, 0x77806a, 0xa39c8a, 0x6f6a58, 0x5e5240], CHEVEUX = [0x2a1f17, 0x3a2a1c, 0x14110f, 0x5a4426, 0x6e675c, 0x8a7a52, 0x4a2616], CHAUSS = [0x2c241e, 0x1c1b1a, 0x4a3322, 0x6a655a];
const VIFS = [0x6a3a34, 0x3f5468, 0x5a6244, 0x7a6a48, 0x4a4456, 0x8a867a, 0x2f3b3a, 0x7a4a2a, 0x55606a, 0x8a5a5a], JEANS = [0x343c50, 0x2a3040, 0x4a5262, 0x3a342c, 0x55503f, 0x24262a], SOMBRES = [0x26282c, 0x33302a, 0x2a2f3c, 0x3c3a38], CLAIRS = [0xb8b2a2, 0x9fa6a8, 0xb0a48c, 0x8f9aa6], ACC = [0x7a2a22, 0x2c3f5a, 0x5a4a2a, 0x3a4a34, 0x4a2a44];
const pris = (l) => l[(Math.random() * l.length) | 0];
const HOMMES = ["h_joue", "h_crane", "h_vieux", "h_cri", "h_barbe", "bonnet", "casquette"], FEMMES = ["f_longs", "f_sale", "f_carre", "f_chignon"];
const NUS = ["nu", "nu_plaie", "maigre", "maigre_plaie"], COURTS = ["court", "court_plaie", "court_os", "nu_plaie"], LONGS = ["long", "long_dechire", "long_os"], VESTES = ["veste", "veste_dechire", "veste_os"], JEAN = ["jean", "jean_troue", "jean_court", "jean_nu"];
const deux = (l) => ({ brasG: pris(l), brasD: pris(l) }), pattes = (l) => ({ jambeG: pris(l), jambeD: pris(l) }), civil = () => ({ peau: pris(PEAUX), haut: pris(VIFS), veste: pris(VIFS), bas: pris(JEANS), chaussure: pris(CHAUSS), cheveux: pris(CHEVEUX), accent: pris(ACC), cuir: 0x3a2c20 });
// tenues : chacune renvoie un assemblage cohérent (mêmes manches, même pantalon des deux côtés)
const TENUES = {
  tshirt: () => ({ tete: pris(HOMMES), tronc: pris(["tshirt", "ventre"]), ...deux(COURTS), ...pattes(JEAN), pal: civil() }),
  chemise: () => ({ tete: pris(HOMMES), tronc: "chemise", ...deux(LONGS), ...pattes(["costume"]), pal: { ...civil(), haut: pris(CLAIRS), bas: pris(SOMBRES) } }),
  costume: () => { const c = pris(SOMBRES); return { tete: pris(["h_joue", "h_vieux", "h_cri", "h_barbe"]), tronc: "costume", ...deux(VESTES), ...pattes(["costume"]), pal: { ...civil(), haut: pris(CLAIRS), veste: c, bas: c } }; },
  sweat: () => ({ tete: pris(["capuche", "h_joue", "casquette", "bonnet"]), tronc: "sweat", ...deux(VESTES), ...pattes(JEAN), pal: civil() }),
  nu: () => ({ tete: pris(HOMMES), tronc: pris(["nu_maigre", "nu_ventre"]), ...deux(NUS), ...pattes([...JEAN, "short"]), pal: civil() }),
  short: () => ({ tete: pris(["casquette", "h_joue", "h_cri"]), tronc: "tshirt", ...deux(COURTS), jambeG: "short", jambeD: "short", pal: civil() }),
  robe: () => ({ tete: pris(FEMMES), tronc: "robe", ...deux(NUS), ...pattes(["nue_nu", "nue_os", "nue"]), pal: civil() }),
  debardeur: () => ({ tete: pris(FEMMES), tronc: "f_debardeur", ...deux(NUS), ...pattes([...JEAN, "short"]), pal: civil() }),
  chemisier: () => ({ tete: pris(FEMMES), tronc: "f_chemisier", ...deux(LONGS), ...pattes(["costume", "jean"]), pal: { ...civil(), haut: pris([...CLAIRS, ...VIFS]), bas: pris(SOMBRES) } }),
  medecin: () => { const c = pris([0x5f8a8a, 0x5a7a92, 0x6a8a6a]); return { tete: pris(["f_chignon", "h_vieux", "f_carre", "h_cri"]), tronc: "blouse", ...deux(VESTES), ...pattes(["costume"]), pal: { ...civil(), veste: 0xc4c2b4, haut: c, bas: c } }; },
  police: () => ({ tete: pris(["police", "police", "h_joue"]), tronc: "police", ...deux(["court", "court_plaie"]), jambeG: "large", jambeD: "large", pal: { ...civil(), haut: 0x2c3a55, bas: 0x20283a, accent: 0x222c42, chaussure: 0x1c1b1a, cuir: 0x1e1c1a } }),
  ouvrier: () => ({ tete: pris(["chantier", "chantier", "h_barbe"]), tronc: "ouvrier", ...deux(["gant", "long_dechire", "gant"]), jambeG: "bottes", jambeD: "bottes", pal: { ...civil(), accent: pris([0xc8701c, 0xb8b030]), bas: pris([0x3a3c30, 0x4a4434, 0x2f3a4a]) } }),
};
const geant = (n, pal) => () => ({ gabarit: n, tete: n, tronc: n, brasG: n, brasD: n, jambeG: n, jambeD: n, pal: { ...civil(), ...pal } });
const TYPES = {   // nombre d'apparences différentes gardées en mémoire, et tenues possibles (répéter = plus fréquent)
  marcheur: [30, ["tshirt", "tshirt", "chemise", "costume", "sweat", "nu", "short", "robe", "debardeur", "chemisier", "medecin", "police", "ouvrier"]], coureur: [10, ["sweat", "short", "nu", "tshirt", "debardeur"]], derive: [8, ["nu", "debardeur", "short"]],
  saboteur: [5, ["ouvrier"]],
  porteur: [4, [() => ({ ...TENUES[pris(["tshirt", "police", "ouvrier"])](), plus: ["sac"] }), ]],
  cracheur: [4, [() => ({ tete: "cracheur", tronc: "cracheur", ...deux(["maigre", "maigre_plaie"]), ...pattes(["maigre", "jean_nu"]), pal: { ...civil(), peau: pris([0x8a9468, 0x7c8a5c, 0x969c78]) } })]],
  hurleur: [4, [() => ({ tete: "hurleur", tronc: "hurleur", ...deux(["maigre", "maigre_plaie"]), ...pattes(["maigre"]), pal: { ...civil(), peau: pris([0xb0aa9c, 0xa8a096, 0xb8b0a8]), haut: pris(SOMBRES), bas: pris(SOMBRES) } })]],
  explosif: [4, [() => ({ tete: pris(["casquette", "h_crane", "h_vieux"]), tronc: "explosif", ...deux(["gros_nu"]), jambeG: "large", jambeD: "large", pal: { ...civil(), peau: pris([0x8f8466, 0x9a8a6a]) } })]],
  combinaison: [3, [() => ({ tete: "combinaison", tronc: "combinaison", ...deux(["combinaison"]), ...pattes(["combinaison"]), pal: { ...civil(), veste: pris([0x8a8f58, 0x6a7680, 0x9a8a4a]), accent: pris([0xa58a30, 0x5a6066, 0x9a4a2a]), cuir: 0x2a2c2c, chaussure: 0x1c1b1a } })]],
  colosse: [5, [() => ({ gabarit: "colosse", tete: pris(["colosse", "colosse2"]), tronc: pris(["colosse", "colosse_ventre"]), ...deux(["colosse", "colosse_plaie"]), ...pattes(["colosse", "colosse_troue"]), pal: civil() })]],
  boss: [1, [geant("titan", { cuir: 0x34412f, peau: 0x5f7356, bas: 0x2b2a20 })]], reine: [1, [geant("reine", { cuir: 0x5b4a45, peau: 0x8d9a74, haut: 0x4a2030 })]], mastodonte: [1, [geant("mastodonte", { cuir: 0x6b5a40, peau: 0x7a7a5e, bas: 0x3a2f22 })]],
};
const LUEURS = { cracheur: 0x7ad83a, explosif: 0xff7a1a, combinaison: 0x3fc0d8, boss: 0x7cff20, reine: 0xffb400, mastodonte: 0xff6a00 };
export const lueurDe = (type) => LUEURS[type] || 0;
export const apparence = (type) => { const [, l] = TYPES[type] || TYPES.marcheur, t = pris(l); return typeof t === "function" ? t() : TENUES[t](); };
const reserves = new Map();
// modèle prêt pour un infecté : une nouvelle apparence tant que la réserve du type n'est pas pleine, sinon une déjà faite
export function modelePour(D, type, G, A) {
  const [max] = TYPES[type] || TYPES.marcheur; let R = reserves.get(type); if (!R) reserves.set(type, (R = [])); let m = R.length < max ? null : pris(R); if (!m) { m = composer(D, apparence(type), G, A); R.push(m); } return m;
}
export const vider = () => reserves.clear();
