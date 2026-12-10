// Modèle 3D de zombie (et des boss géants) : remplace le corps du soldat par des formes simples
// (torse déchiré, tête penchée, deux bras tendus, jambes abîmées).
// Aucune dépendance : les classes Three.js sont récupérées sur les objets du jeu.

const srgbVersLineaire = (hex) => {
  const f = (v) => Math.pow(v / 255, 2.2);
  return [f((hex >> 16) & 255), f((hex >> 8) & 255), f(hex & 255)];
};

// ---- petite géométrie : boîtes colorées, avec rotation et décalage ----
function boite(parts, c, s, r, hex) {
  const [cx, cy, cz] = c, [sx, sy, sz] = s, [rx, ry, rz] = r || [0, 0, 0];
  const col = srgbVersLineaire(hex);
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const cxr = Math.cos(rx), sxr = Math.sin(rx), cyr = Math.cos(ry), syr = Math.sin(ry), czr = Math.cos(rz), szr = Math.sin(rz);
  const tourner = (x, y, z) => {
    let y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr; y = y1; z = z1;      // X
    let x1 = x * cyr + z * syr; z1 = -x * syr + z * cyr; x = x1; z = z1;      // Y
    x1 = x * czr - y * szr; y1 = x * szr + y * czr; x = x1; y = y1;           // Z
    return [x, y, z];
  };
  const faces = [
    [[1, 0, 0], [[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]]],
    [[-1, 0, 0], [[-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, -hy, -hz]]],
    [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
    [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]]],
    [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
    [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
  ];
  for (const [n, vs] of faces) {
    const base = parts.pos.length / 3;
    const nn = tourner(n[0], n[1], n[2]);
    for (const v of vs) {
      const p = tourner(v[0], v[1], v[2]);
      parts.pos.push(p[0] + cx, p[1] + cy, p[2] + cz);
      parts.nor.push(nn[0], nn[1], nn[2]);
      // léger dégradé pour casser l'aspect uni
      const k = 0.88 + Math.random() * 0.16;
      parts.col.push(col[0] * k, col[1] * k, col[2] * k);
    }
    parts.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function geometrie(G, A, parts) {
  const g = new G();
  const uv = new Float32Array(parts.pos.length / 3 * 2), K = 3; // projection plane selon la normale, 3 répétitions par mètre
  for (let i = 0, n = parts.pos.length / 3; i < n; i++) {
    const x = parts.pos[i * 3], y = parts.pos[i * 3 + 1], z = parts.pos[i * 3 + 2];
    const nx = Math.abs(parts.nor[i * 3]), ny = Math.abs(parts.nor[i * 3 + 1]), nz = Math.abs(parts.nor[i * 3 + 2]);
    if (ny >= nx && ny >= nz) { uv[i * 2] = x * K; uv[i * 2 + 1] = z * K; }
    else if (nx >= nz) { uv[i * 2] = z * K; uv[i * 2 + 1] = y * K; }
    else { uv[i * 2] = x * K; uv[i * 2 + 1] = y * K; }
  }
  g.setAttribute("uv", new A(uv, 2));
  g.setAttribute("position", new A(new Float32Array(parts.pos), 3));
  g.setAttribute("normal", new A(new Float32Array(parts.nor), 3));
  g.setAttribute("color", new A(new Float32Array(parts.col), 3));
  g.setIndex(parts.idx);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
const nouveau = () => ({ pos: [], nor: [], col: [], idx: [] });

// ---- boss géants : armure, chair à vif, os, pustules lumineuses ----
// o.boss : "reine" (couronne d'os, bras à pustules), "titan" (pointes dorsales, mâchoire massive),
// "mastodonte" (cornes de bélier, épaulières énormes, poings-masses).
function piecesBoss(o) {
  const v = o.boss, A = o.armure, A2 = o.armure2, chair = o.chair, os = o.os, peau = o.peau, pus = o.pustule;
  const L = o.large || 1, E = v === "mastodonte" ? 1.55 : v === "titan" ? 1.3 : 1.15;
  const corps = nouveau(), lueur = nouveau();
  // bassin et cuisses de l'armure
  boite(corps, [0, -0.02, 0], [0.5 * L, 0.24, 0.32], null, A2);
  boite(corps, [0, -0.12, 0.17], [0.3 * L, 0.16, 0.04], [-0.1, 0, 0], A);
  // torse : chair dessous, plastron fissuré dessus
  boite(corps, [0, 0.3, 0], [0.56 * L, 0.6, 0.32], null, chair);
  boite(corps, [0, 0.38, 0.13], [0.5 * L, 0.4, 0.12], [0.06, 0, 0], A);
  boite(corps, [0.1 * L, 0.46, 0.195], [0.12, 0.025, 0.02], [0, 0, 0.5], 0x23281c); // fissure
  boite(corps, [-0.08 * L, 0.38, 0.195], [0.1, 0.02, 0.02], [0, 0, -0.4], 0x23281c);
  for (let i = 0; i < 2; i++) boite(corps, [0, 0.14 - i * 0.09, 0.15], [0.36 * L, 0.08, 0.06], null, A2); // plaques du ventre
  // côtes à vif sur les flancs
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) boite(corps, [side * 0.23 * L, 0.36 - i * 0.07, 0.12], [0.1, 0.025, 0.06], [0, side * 0.3, 0], os);
  for (const side of [-1, 1]) boite(corps, [side * 0.2 * L, 0.24, 0.1], [0.12, 0.3, 0.1], null, 0x4a1a22); // chair sombre entre les côtes
  // col et dos
  boite(corps, [0, 0.62, -0.01], [0.62 * L, 0.1, 0.36], null, A);
  boite(corps, [0, 0.46, -0.21], [0.44 * L, 0.34, 0.12], null, A2);
  // épaulières + pointes d'os
  const ep = v === "mastodonte" ? 1.22 : 1;
  for (const side of [-1, 1]) {
    boite(corps, [side * 0.36 * L, 0.6, 0], [0.26 * L * ep, 0.17 * ep, 0.32 * ep], [0, 0, side * -0.28], A);
    boite(corps, [side * 0.37 * L, 0.55, 0.12], [0.2 * L * ep, 0.08, 0.06], [0, 0, side * -0.28], A2);
    const np = v === "mastodonte" ? 1 : 2;
    for (let k = 0; k < np; k++) boite(corps, [side * (0.36 + k * 0.08) * L, 0.76 + (v === "mastodonte" ? 0.05 : 0), -0.03 - k * 0.07], [0.055, 0.26 - k * 0.06, 0.055], [-0.2, 0, side * -0.55], os);
  }
  if (v === "titan") for (let i = 0; i < 4; i++) boite(corps, [0, 0.6 - i * 0.1, -0.29], [0.05, 0.2, 0.05], [-0.9, 0, 0], os); // crête dorsale
  // cou et crâne
  boite(corps, [0, 0.69, 0.05], [0.17, 0.1, 0.17], null, chair);
  const tH = v === "mastodonte" ? 1.15 : 1;
  boite(corps, [0, 0.83, 0.1], [0.27 * tH, 0.25 * tH, 0.26 * tH], [0.12, 0, 0], peau);
  boite(corps, [0, 0.9, 0.11], [0.28 * tH, 0.07, 0.26 * tH], [0.12, 0, 0], os); // front osseux
  boite(corps, [0, 0.82, 0.235], [0.07, 0.05, 0.03], null, 0x1a1214); // cavité nasale
  boite(corps, [0, 0.72, 0.19], [0.22 * tH, v === "titan" ? 0.13 : 0.1, 0.15], [0.3, 0, 0], 0x1a0d10); // gueule ouverte
  for (let i = 0; i < 5; i++) {
    boite(corps, [-0.08 + i * 0.04, 0.765, 0.265], [0.025, 0.05, 0.02], null, os);
    boite(corps, [-0.08 + i * 0.04, 0.68, 0.25], [0.025, 0.045, 0.02], null, os);
  }
  for (const side of [-1, 1]) boite(lueur, [side * 0.065, 0.855, 0.235], [0.065, 0.045, 0.02], null, o.yeux); // yeux brillants
  if (v === "reine") { // couronne de pointes d'os
    for (let i = -3; i <= 3; i++) {
      const h = 0.16 + (3 - Math.abs(i)) * 0.05;
      boite(corps, [i * 0.042, 0.97 + h / 2 - 0.04, 0.05 - Math.abs(i) * 0.015], [0.035, h, 0.04], [-0.12, 0, -i * 0.14], os);
    }
    for (const side of [-1, 1]) boite(corps, [side * 0.17, 0.88, 0.06], [0.05, 0.18, 0.05], [0, 0, side * -0.7], os);
  } else if (v === "mastodonte") { // cornes de bélier
    for (const side of [-1, 1]) {
      boite(corps, [side * 0.17, 0.95, 0.06], [0.1, 0.1, 0.18], [0, 0, side * -0.3], os);
      boite(corps, [side * 0.27, 0.9, 0.12], [0.09, 0.16, 0.09], [0.4, 0, side * -0.4], os);
      boite(corps, [side * 0.3, 0.8, 0.2], [0.07, 0.1, 0.08], [0.9, 0, 0], os);
    }
  } else { // titan : deux grandes cornes vers l'arrière
    for (const side of [-1, 1]) boite(corps, [side * 0.1, 1.0, -0.04], [0.06, 0.28, 0.06], [-0.6, 0, side * -0.25], os);
  }
  // pustules lumineuses du corps
  if (v === "reine") for (let i = 0; i < 4; i++) boite(lueur, [-0.33 * L + (i % 2) * 0.06, 0.66 - i * 0.04, 0.1 + (i % 2) * 0.05], [0.07, 0.07, 0.06], null, pus);
  else for (let i = 0; i < 3; i++) boite(lueur, [-0.12 + i * 0.12, 0.45, -0.28], [0.08, 0.08, 0.05], null, pus); // dos
  // bras : pivot à l'épaule
  const bras = (cote) => {
    const b = nouveau(), l = nouveau();
    const pustuleux = v === "reine" ? cote < 0 : v === "titan" ? cote > 0 : false;
    boite(b, [cote * 0.02, -0.14, 0], [0.17 * E, 0.32, 0.17 * E], null, pustuleux ? chair : A); // haut du bras
    boite(b, [cote * 0.03, -0.3, 0], [0.18 * E, 0.07, 0.18 * E], null, A2); // coudière
    boite(b, [cote * 0.04, -0.44, 0.01], [0.16 * E, 0.26, 0.16 * E], null, pustuleux ? chair : A); // avant-bras
    for (let i = 0; i < 3; i++) boite(b, [cote * 0.09 * E, -0.34 - i * 0.08, -0.05], [0.035, 0.13, 0.035], [0.3, 0, cote * -0.9], os); // pointes d'os
    if (v === "mastodonte") boite(b, [cote * 0.05, -0.64, 0.03], [0.26 * E * 0.8, 0.2, 0.22], null, A2); // poing-masse
    else {
      boite(b, [cote * 0.05, -0.62, 0.03], [0.17 * E, 0.12, 0.12], null, peau); // main
      const lg = v === "reine" ? 0.26 : 0.18;
      for (let i = -1; i <= 2; i++) boite(b, [cote * 0.05 + i * 0.045, -0.7 - lg / 2 + 0.04, 0.05], [0.03, lg, 0.03], [0.35, 0, i * 0.08], os); // griffes
    }
    if (pustuleux) for (let i = 0; i < 6; i++) boite(l, [cote * (0.06 + (i % 2) * 0.04) * E, -0.1 - i * 0.08, 0.05 + (i % 3) * 0.03], [0.07, 0.07, 0.06], null, pus);
    return { b, l };
  };
  const jambe = () => {
    const j = nouveau();
    boite(j, [0, -0.22, 0.02], [0.2 * E * 0.85, 0.4, 0.21 * E * 0.85], null, A); // cuissard
    boite(j, [0, -0.43, 0.12], [0.18, 0.14, 0.06], null, A2); // genouillère
    boite(j, [0, -0.6, 0.02], [0.17 * E * 0.85, 0.26, 0.18 * E * 0.85], null, A); // jambière
    boite(j, [0, -0.77, 0.08], [0.22 * E * 0.85, 0.12, 0.34], null, A2); // pied blindé
    return j;
  };
  const bg = bras(-1), bd = bras(1);
  return { corps, lueur, brasG: bg.b, brasD: bd.b, brasGL: bg.l.pos.length ? bg.l : null, brasDL: bd.l.pos.length ? bd.l : null, jambeG: jambe(), jambeD: jambe() };
}

// ---- construction des pièces (repère du soldat : origine = hanche, +z = devant, +y = haut) ----
function pieces(o) {
  if (o.boss) return piecesBoss(o);
  const { peau, tissu, pantalon, sang, large, grosseTete, machoire, bosses, pointes,
    massif, sacsAcide, boucheBeante, gorge, ventreExplosif, couronne,
    maigre, cotes, brasLongs, jambesLongues, haillons,
    musculaire, debardeur, vesteDechiree, cicatrices, bottes, yeuxPales,
    torseNu, beret, insigne, treillis, genouilleres, mitaines, pustules, brasEcartes,
    couLong, tresses, dents, commissures, baveAcide, tachesSombres, piedsNus,
    griffesSang, minceFeminin, debardeurDechire, brasNus,
    casque, visiere, combinaison, bouteilles, gilet, outils, sacDos, derives } = o;
  const w = large || 1, fin = maigre ? 0.72 : 1;
  // corps + tête
  const corps = nouveau(), lueur = nouveau();
  boite(corps, [0, -0.02, 0], [minceFeminin ? 0.46 * fin : 0.42 * w * fin, 0.22, 0.27], null, pantalon); // bassin
  boite(corps, [0, 0.29, 0], [minceFeminin ? 0.43 * fin : 0.5 * w * fin, 0.62, 0.28], [0.04, 0, 0.03], (cotes || musculaire || torseNu) ? peau : tissu); // torse
  boite(corps, [0.08 * w, 0.32, 0.145], [0.22, 0.28, 0.03], null, 0x7a2a2a);         // chair à vif
  boite(corps, [-0.1 * w, 0.18, 0.145], [0.16, 0.2, 0.03], null, sang);              // tache de sang
  boite(corps, [0, 0.07, 0.14], [0.52 * w, 0.06, 0.04], null, 0x2b2118);             // ceinture
  if (couLong) {
    boite(corps, [0.02, 0.72, 0.02], [0.13, 0.22, 0.14], [0.08, 0, -0.12], peau);
    boite(corps, [0.035, 0.84, 0.055], [0.11, 0.13, 0.12], [-0.08, 0, 0.08], peau);
  } else boite(corps, [0.02, 0.64, 0.03], [0.12, 0.1, 0.12], null, peau); // cou
  const th = grosseTete ? 1.25 : 1;
  const dyTete = couLong ? 0.14 : 0, yBouche = 0.7 + dyTete;
  boite(corps, [0.02, 0.8 + dyTete, 0.09], [0.26 * th, 0.28 * th, 0.26 * th], [0.28, 0, 0.16], peau); // tête penchée
  boite(corps, [0.02, yBouche - (machoire ? 0.03 : 0), 0.17], [0.2 * th, boucheBeante ? 0.21 : machoire ? 0.1 : 0.05, 0.16 * th], [0.4, 0, 0.16], boucheBeante ? 0x160d12 : 0x4a1e1e); // mâchoire / bouche
  boite(corps, [-0.04, 0.83 + dyTete, 0.225], [0.05, 0.045, 0.02], [0.28, 0, 0.16], yeuxPales ? 0xe4e5df : 0xe8e070); // œil
  boite(corps, [0.1, 0.82 + dyTete, 0.215], [0.05, 0.045, 0.02], [0.28, 0, 0.16], yeuxPales ? 0xe4e5df : 0xe8e070); // œil
  if (dents) for (let i = 0; i < 6; i++) {
    const x = -0.08 + i * 0.04;
    boite(corps, [x, yBouche + (i % 2 ? 0.065 : 0.05), 0.265], [0.024, 0.052, 0.025], [0.08, 0, (i % 2 ? 0.08 : -0.08)], dents);
    boite(corps, [x, yBouche - 0.075, 0.26], [0.024, 0.045, 0.025], [-0.08, 0, 0], dents);
  }
  if (commissures) for (const side of [-1, 1]) boite(corps, [side * 0.13, yBouche + 0.005, 0.235], [0.065, 0.025, 0.02], [0, 0, side * 0.25], commissures);
  if (baveAcide) {
    boite(corps, [0.045, yBouche - 0.13, 0.27], [0.045, 0.11, 0.035], [0.12, 0, 0], baveAcide);
    boite(corps, [0.11, yBouche - 0.19, 0.255], [0.035, 0.055, 0.03], null, 0xb9ffd2);
  }
  if (tresses) for (const side of [-1, 1]) {
    boite(corps, [side * 0.155, 0.82 + dyTete, 0.015], [0.055, 0.1, 0.07], [0.12, 0, side * 0.15], tresses);
    for (let i = 0; i < 5; i++) boite(corps, [side * (0.17 + (i % 2) * 0.025), 0.75 + dyTete - i * 0.065, 0.015], [0.045, 0.09, 0.055], [0, 0, side * (i % 2 ? 0.22 : -0.22)], tresses);
  }
  if (tachesSombres) for (let i = 0; i < 5; i++) boite(corps, [-0.18 + (i % 3) * 0.14, 0.51 - Math.floor(i / 3) * 0.18, 0.148], [0.055, 0.045, 0.018], null, tachesSombres);
  if (beret) {
    // Béret bas, légèrement incliné, avec son insigne doré sur le front.
    boite(corps, [0.02, 0.96, 0.04], [0.31, 0.09, 0.28], [0, 0, -0.08], beret);
    boite(corps, [0.02, 0.925, 0.185], [0.16, 0.035, 0.12], [0, 0, -0.08], beret);
    if (insigne) boite(corps, [0.02, 0.96, 0.19], [0.055, 0.055, 0.025], null, insigne);
  }
  if (casque) {
    boite(corps, [0.02, 0.88, 0.015], [0.32, 0.23, 0.29], null, casque);
    boite(corps, [0.02, 0.83, 0.16], [0.23, 0.075, 0.055], null, visiere || 0x55b9c9);
    boite(corps, [-0.17, 0.88, 0.02], [0.035, 0.16, 0.28], null, 0x35434a);
    boite(corps, [0.21, 0.89, 0.02], [0.04, 0.1, 0.1], null, 0x343d42);
  }
  if (combinaison) {
    boite(corps, [0, 0.34, 0.17], [0.48 * w, 0.53, 0.12], null, combinaison);
    boite(corps, [0, 0.35, 0.24], [0.16, 0.16, 0.025], null, 0x9aa6a6);
    boite(corps, [0.18, 0.27, 0.17], [0.09, 0.12, 0.035], null, 0x39464b);
    for (const side of [-1, 1]) boite(corps, [side * 0.12, 0.47, 0.245], [0.045, 0.035, 0.018], null, 0xd5a64a);
  }
  if (bouteilles) for (const side of [-1, 1]) {
    boite(corps, [side * 0.2, 0.29, -0.22], [0.11, 0.39, 0.12], null, 0x45535b);
    boite(corps, [side * 0.2, 0.5, -0.22], [0.12, 0.045, 0.13], null, 0x9ca5a3);
    boite(corps, [side * 0.2, 0.08, -0.22], [0.12, 0.04, 0.13], null, 0x9ca5a3);
  }
  if (gilet) {
    boite(corps, [-0.22, 0.34, 0.17], [0.12, 0.5, 0.09], null, gilet);
    boite(corps, [0.22, 0.34, 0.17], [0.12, 0.5, 0.09], null, gilet);
    for (let i = 0; i < 3; i++) boite(corps, [0.15, 0.42 - i * 0.12, 0.23], [0.1, 0.07, 0.045], null, 0x766846);
  }
  if (sacDos) {
    boite(corps, [0, 0.32, -0.19], [0.34, 0.38, 0.17], null, 0x353a30);
    boite(corps, [0, 0.14, -0.22], [0.28, 0.11, 0.12], null, 0x564c38);
  }
  if (outils) {
    boite(corps, [0.31, 0.05, 0.03], [0.08, 0.34, 0.08], null, 0x534633);
    boite(corps, [0.31, 0.22, 0.03], [0.19, 0.055, 0.08], null, 0x89908d);
    boite(corps, [-0.31, 0.05, 0.02], [0.07, 0.29, 0.07], [0, 0, -0.15], 0x877b60);
  }
  if (derives) for (const side of [-1, 1]) {
    boite(corps, [side * 0.19, 0.46, 0.18], [0.045, 0.13, 0.04], [0, 0, side * -0.35], 0x9aa6a3);
    boite(corps, [side * 0.12, -0.2, 0.16], [0.04, 0.15, 0.035], [0, 0, side * 0.25], 0x8a9693);
  }
  if (musculaire) {
    // Pectoraux et ventre puissant sous le débardeur ouvert.
    for (const side of [-1, 1]) {
      boite(corps, [side * 0.13, 0.43, 0.17], [0.25, 0.2, 0.13], [0.02, 0, side * -0.08], peau);
      boite(corps, [side * 0.1, 0.2, 0.17], [0.19, 0.12, 0.1], null, peau);
    }
  }
  if (debardeur) {
    boite(corps, [0, 0.31, 0.226], [0.23, 0.43, 0.035], null, debardeur);
    if (debardeurDechire) {
      boite(corps, [-0.16, 0.48, 0.2], [0.11, 0.15, 0.035], [0, 0, -0.25], debardeur);
      boite(corps, [0.16, 0.18, 0.2], [0.1, 0.14, 0.035], [0, 0, 0.2], debardeur);
    }
  }
  if (vesteDechiree) {
    // Deux pans irréguliers forment la chemise sans manches ouverte.
    boite(corps, [-0.22, 0.39, 0.18], [0.11, 0.43, 0.075], [0, 0, -0.08], vesteDechiree);
    boite(corps, [0.22, 0.39, 0.18], [0.11, 0.4, 0.075], [0, 0, 0.08], vesteDechiree);
    boite(corps, [-0.23, 0.1, 0.18], [0.1, 0.18, 0.07], [0, 0, -0.18], vesteDechiree);
    boite(corps, [0.23, 0.13, 0.18], [0.1, 0.15, 0.07], [0, 0, 0.16], vesteDechiree);
  }
  if (cicatrices) for (let i = 0; i < 4; i++) {
    boite(corps, [-0.18 + i * 0.095, 0.42 - (i % 2) * 0.19, 0.245], [0.1, 0.018, 0.012], [0, 0, 0.42], cicatrices);
  }
  if (bosses) for (let i = 0; i < 3; i++) boite(corps, [-0.12 + i * 0.13, 0.35 + (i % 2) * 0.1, 0.16], [0.13, 0.13, 0.1], [0.3 * i, 0.2, 0.2 * i], bosses); // bulles
  if (pointes) for (let i = 0; i < 5; i++) boite(corps, [-0.18 + i * 0.09, 0.55 - Math.abs(i - 2) * 0.06, -0.17], [0.06, 0.07, 0.26], [-0.6, 0, 0], 0xd8d2c0); // pointes d'os dans le dos
  if (cotes) for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    boite(corps, [side * (0.105 + i * 0.006), 0.46 - i * 0.105, 0.17], [0.23, 0.035, 0.025], [0, 0, side * -0.17], 0xd4c4ae);
  }
  if (cotes) {
    // Des lambeaux de tissu sur les épaules laissent la cage thoracique à nu.
    boite(corps, [-0.19, 0.48, 0.145], [0.11, 0.25, 0.045], [0.05, 0, -0.22], tissu);
    boite(corps, [0.19, 0.49, 0.145], [0.11, 0.22, 0.045], [-0.05, 0, 0.22], tissu);
  }
  if (massif) {
    for (const side of [-1, 1]) {
      boite(corps, [side * 0.27 * w, 0.52, 0.02], [0.28 * w, 0.3, 0.32], [0, 0, side * -0.12], tissu);
      boite(corps, [side * 0.27 * w, 0.32, 0.17], [0.2 * w, 0.22, 0.1], [0, 0, side * -0.1], peau);
    }
  }
  if (sacsAcide) {
    // Trois poches translucides stylisées sur le poitrail du Cracheur.
    boite(corps, [0, 0.43, 0.205], [0.16, 0.16, 0.09], [0.1, 0, 0], sacsAcide);
    boite(corps, [-0.17, 0.31, 0.17], [0.1, 0.12, 0.08], [0, 0, -0.18], sacsAcide);
    boite(corps, [0.17, 0.31, 0.17], [0.1, 0.12, 0.08], [0, 0, 0.18], sacsAcide);
    boite(corps, [0.02, 0.66, 0.19], [0.09, 0.09, 0.07], null, 0xb9ffd2);
  }
  if (gorge) {
    // Glande du cri et tendons saillants du Hurleur.
    boite(corps, [0, 0.61, 0.14], [0.16, 0.17, 0.12], null, gorge);
    for (let i = 0; i < 3; i++) boite(corps, [0, 0.59 - i * 0.055, 0.2], [0.19 - i * 0.025, 0.025, 0.025], null, 0xcaa7a2);
    if (boucheBeante) {
      boite(corps, [-0.055, 0.74, 0.23], [0.035, 0.06, 0.025], [0, 0, 0.1], 0xe1d6c9);
      boite(corps, [0.055, 0.74, 0.23], [0.035, 0.06, 0.025], [0, 0, -0.1], 0xe1d6c9);
    }
  }
  if (ventreExplosif) {
    // Ventre gonflé en couches de couleurs chaudes, rendu en facettes rétro.
    boite(lueur, [0, 0.12, 0.2], [0.52, 0.48, 0.3], null, ventreExplosif);
    boite(lueur, [0, 0.12, 0.36], [0.34, 0.32, 0.035], [0, 0, 0.06], 0xffa51e);
    boite(lueur, [0.01, 0.13, 0.385], [0.2, 0.19, 0.02], null, 0xffe568);
    boite(lueur, [-0.045, 0.18, 0.4], [0.07, 0.08, 0.018], null, 0xffffb0);
    for (const side of [-1, 1]) {
      boite(lueur, [side * 0.25, 0.43, 0.18], [0.16, 0.16, 0.12], [0, 0, side * 0.2], ventreExplosif);
      boite(corps, [side * 0.22, 0.02, 0.12], [0.13, 0.16, 0.1], [0, 0, side * 0.18], 0x702d20);
    }
    boite(corps, [0, 0.12, 0.352], [0.035, 0.3, 0.018], null, 0xd95313);
  }
  if (treillis) {
    // Taches carrées kaki pour évoquer le treillis en basse résolution.
    for (let i = 0; i < 5; i++) {
      boite(corps, [-0.16 + (i % 3) * 0.14, -0.02 + Math.floor(i / 3) * 0.055, 0.145], [0.075, 0.04, 0.012], null, i % 2 ? 0x77734b : 0x343b2e);
    }
  }
  if (genouilleres) {
    // Plaques sombres visibles à l'avant des deux genoux.
    boite(corps, [-0.1, -0.43, 0.17], [0.16, 0.12, 0.035], null, genouilleres);
    boite(corps, [0.1, -0.43, 0.17], [0.16, 0.12, 0.035], null, genouilleres);
  }
  if (pustules) {
    for (let i = 0; i < 3; i++) boite(corps, [-0.27 + i * 0.055, 0.48 + i * 0.07, 0.2], [0.075, 0.075, 0.05], null, i === 1 ? 0xffbc2c : pustules);
  }
  if (couronne) for (const side of [-1, 1]) {
    boite(corps, [side * 0.14, 0.94, 0.03], [0.09, 0.27, 0.1], [0, 0, side * -0.35], 0xd8d2c0);
  }
  if (haillons) {
    boite(corps, [-0.19, -0.16, 0.08], [0.1, 0.34, 0.045], [0.2, 0, -0.15], pantalon);
    boite(corps, [0.17, -0.18, 0.08], [0.09, 0.28, 0.045], [-0.18, 0, 0.2], 0x242126);
  }
  // bras : pivot à l'épaule, le bras pend le long de -y
  const bras = (cote) => {
    const b = nouveau(), longueur = brasLongs ? 1.38 : 1, epaisseur = fin * (massif ? 2.15 : 1);
    const ecart = (niveau) => cote * (brasLongs ? 0.15 * longueur * niveau : brasEcartes ? 0.1 * niveau : 0.02);
    boite(b, [ecart(0.55), -0.13 * longueur, 0], [0.11 * epaisseur, 0.3 * longueur, 0.11 * epaisseur], null, (musculaire || torseNu || brasNus) ? peau : tissu); // haut du bras
    boite(b, [ecart(0.9), -0.38 * longueur, 0.01], [0.09 * epaisseur, 0.22 * longueur, 0.09 * epaisseur], null, peau); // avant-bras
    if (musculaire) boite(b, [ecart(0.75), -0.2 * longueur, 0.055], [0.16 * epaisseur, 0.22 * longueur, 0.13 * epaisseur], null, peau); // biceps saillant
    boite(b, [ecart(1.05), -0.54 * longueur, 0.02], [0.11 * epaisseur, 0.12 * epaisseur, 0.07], null, mitaines ? 0x171719 : peau); // main / mitaine
    if (!mitaines) for (let i = -1; i <= 1; i++) boite(b, [ecart(1.1) + i * 0.035 * epaisseur, -0.64 * longueur, 0.025], [0.02, 0.1 * longueur, 0.02], [0.2, 0, 0], griffesSang || 0xd8d2c0); // griffes
    if (pustules && cote < 0) for (let i = 0; i < 3; i++) boite(b, [-0.055, -0.16 - i * 0.12, 0.075], [0.065, 0.065, 0.045], null, i === 1 ? 0xffc33a : pustules); // pustules lumineuses du bras gauche
    if (tachesSombres) for (let i = 0; i < 2; i++) boite(b, [cote * (0.025 + i * 0.025), -0.25 - i * 0.16, 0.055], [0.035, 0.045, 0.018], null, tachesSombres);
    return b;
  };
  // jambes : pivot à la hanche
  const jambe = (cote) => {
    const j = nouveau(), longueur = jambesLongues ? 1.13 : 1;
    boite(j, [0, -0.27 * longueur, 0.02], [0.15 * fin, 0.5 * longueur, 0.16 * fin], null, pantalon); // pantalon
    if (treillis) for (let i = 0; i < 3; i++) boite(j, [i % 2 ? 0.025 : -0.025, -0.16 - i * 0.11, 0.105], [0.065, 0.055, 0.012], null, i % 2 ? 0x77734b : 0x343b2e); // taches kaki
    if (genouilleres) boite(j, [0, -0.39 * longueur, 0.105], [0.17, 0.13, 0.035], null, genouilleres);
    boite(j, [0, -0.58 * longueur, 0.02], [0.12 * fin, 0.2 * longueur, 0.13 * fin], null, bottes ? 0x34302c : cote < 0 ? peau : 0x4c4538); // mollet / tige de botte
    boite(j, [0, -0.76 * longueur, 0.07], [bottes ? 0.2 : piedsNus ? 0.14 : 0.15 * fin, bottes ? 0.12 : 0.09 * fin, bottes ? 0.31 : 0.26], null, bottes ? 0x282522 : piedsNus ? peau : cote < 0 ? 0x3a2a22 : 0x1e1a16); // pied / botte
    if (piedsNus) for (let i = -1; i <= 1; i++) boite(j, [i * 0.035, -0.77 * longueur, 0.2], [0.025, 0.035, 0.09], null, peau); // orteils
    return j;
  };
  return { corps, lueur, brasG: bras(-1), brasD: bras(1), jambeG: jambe(-1), jambeD: jambe(1) };
}

const cache = new Map();

// ---- formes arrondies (cylindre, sphère) pour les soldats ----
const vcol = (hex) => { const c = srgbVersLineaire(hex), k = 0.9 + Math.random() * 0.12; return [c[0] * k, c[1] * k, c[2] * k]; };
function cylindre(parts, a, b, ra, hex, seg = 8, rb = ra) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map(v => v / L);
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]];
  const ul = Math.hypot(...u); u = u.map(x => x / ul);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const col = vcol(hex), base = parts.pos.length / 3;
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
    const nn = [u[0] * c + v[0] * sn, u[1] * c + v[1] * sn, u[2] * c + v[2] * sn];
    for (const [p, r] of [[a, ra], [b, rb]]) {
      parts.pos.push(p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r); parts.nor.push(...nn);
      const k = 0.92 + 0.08 * c; parts.col.push(col[0] * k, col[1] * k, col[2] * k);
    }
  }
  for (let i = 0; i < seg; i++) { const q = base + i * 2; parts.idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  for (const [p, r, s] of [[a, ra, -1], [b, rb, 1]]) { // bouchons
    const c0 = parts.pos.length / 3; parts.pos.push(...p); parts.nor.push(n[0] * s, n[1] * s, n[2] * s); parts.col.push(...col);
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
      parts.pos.push(p[0] + (u[0] * c + v[0] * sn) * r, p[1] + (u[1] * c + v[1] * sn) * r, p[2] + (u[2] * c + v[2] * sn) * r);
      parts.nor.push(n[0] * s, n[1] * s, n[2] * s); parts.col.push(...col);
    }
    for (let i = 0; i < seg; i++) s > 0 ? parts.idx.push(c0, c0 + 1 + i, c0 + 2 + i) : parts.idx.push(c0, c0 + 2 + i, c0 + 1 + i);
  }
}
// ellipsoïde (demi = dôme supérieur), centre c, rayons [rx, ry, rz]
function sphere(parts, c, r, hex, demi = false, seg = 10, anneaux = 6) {
  const col = vcol(hex), base = parts.pos.length / 3, a0 = demi ? 0 : -Math.PI / 2;
  for (let j = 0; j <= anneaux; j++) {
    const phi = a0 + (Math.PI / 2 - a0) * (j / anneaux), cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2, nx = cp * Math.cos(t), ny = sp, nz = cp * Math.sin(t);
      parts.pos.push(c[0] + nx * r[0], c[1] + ny * r[1], c[2] + nz * r[2]);
      const nl = Math.hypot(nx / r[0], ny / r[1], nz / r[2]) || 1; parts.nor.push(nx / r[0] / nl, ny / r[1] / nl, nz / r[2] / nl);
      const k = 0.9 + 0.1 * sp; parts.col.push(col[0] * k, col[1] * k, col[2] * k);
    }
  }
  for (let j = 0; j < anneaux; j++) for (let i = 0; i < seg; i++) {
    const q = base + j * (seg + 1) + i, w = q + seg + 1;
    parts.idx.push(q, w, q + 1, q + 1, w, w + 1);
  }
}

// ---- soldats en tenue anti-infection (d'après les images de référence de Mickael) ----
// o.tenue : "infirmier", "emeute", "brancardier". Repère : hanche à l'origine, +y haut, +z devant.
// Le haut du corps du soldat pivote d'un bloc pour viser : bras et arme sont figés en position de tir.
function piecesSoldat(o) {
  const t = o.tenue, tissu = nouveau(), lueur = nouveau(), dur = nouveau();
  // pièces rigides (casque, masque, armes, bouclier, gants, bottes) -> texture « dur », le reste -> tissu
  const DUR = new Set([0x232425, 0x3b3d3f, 0x2e2f30, 0x2f3031, 0x66686a, 0x67696a, 0x6e7173, 0x9fb0b8, 0x878d91, 0xaab6bc, 0x2c2925, 0x161514, 0x8e908e, 0x2f3133, 0x55585a]);
  const choisir = (hex) => (DUR.has(hex) || hex === C.casque) ? dur : tissu;
  const bx = (c, sz, r, hex) => boite(choisir(hex), c, sz, r, hex);
  const cy = (a, b, r, hex, seg, rb) => cylindre(choisir(hex), a, b, r, hex, seg, rb);
  const sp = (c, r, hex, demi, seg, an) => sphere(choisir(hex), c, r, hex, demi, seg, an);
  const C = {
    infirmier:   { suit: 0xc9c2ae, suit2: 0xb2ab98, gilet: 0x535e38, poche: 0x4a5532, casque: 0xcfc8b6, bande: 0xd8731c, genou: 0x535e38, manche: 0xc9c2ae },
    emeute:      { suit: 0x4c5634, suit2: 0x3b412f, gilet: 0x56613c, poche: 0x4a5532, casque: 0x525d37, bande: 0xd8731c, genou: 0x67696a, manche: 0x4c5634 },
    brancardier: { suit: 0xdedbd2, suit2: 0xcac6bc, gilet: 0x34372f, poche: 0x3c3f36, casque: 0xe2ded6, bande: 0xd8731c, genou: 0xd8731c, manche: 0xd8731c },
  }[t];
  const G = t === "emeute" ? 1.1 : 1, noir = 0x232425, gris = 0x3b3d3f, gant = 0x2e2f30, sangle = 0x2b2c27;
  const B = (c, sz, hex, r) => bx(c, sz, r || null, hex);
  // --- bassin et ceinture
  B([0, 0.0, 0], [0.34 * G, 0.2, 0.22], C.suit2);
  B([0, 0.09, 0.005], [0.37 * G, 0.06, 0.25], sangle);
  B([0, 0.09, 0.13], [0.07, 0.05, 0.02], 0x8a8c86);                                    // boucle
  for (const s of [-1, 1]) B([s * 0.16 * G, 0.03, 0.08], [0.07, 0.1, 0.07], C.poche);  // poches de cuisse
  // --- torse en V (deux étages) + gilet porte-plaques
  B([0, 0.24, 0], [0.36 * G, 0.26, 0.21], C.suit);
  B([0, 0.46, 0], [0.42 * G, 0.22, 0.23], C.suit);
  B([0, 0.36, 0.01], [0.4 * G, 0.36, 0.27], C.gilet);                                  // gilet
  B([0, 0.43, 0.14], [0.3 * G, 0.2, 0.025], t === "emeute" ? 0x66686a : C.gilet);       // plaque avant
  for (const s of [-1, 1]) B([s * 0.13 * G, 0.56, 0.02], [0.07, 0.06, 0.26], sangle);  // bretelles
  for (let r = 0; r < 2; r++) for (let i = -1; i <= 1; i++) B([i * 0.105 * G, 0.17 + r * 0.0, 0.145], [0.085, 0.1, 0.05], C.poche); // rangée de poches
  for (let i = -1; i <= 1; i++) B([i * 0.105 * G, 0.225, 0.172], [0.08, 0.025, 0.01], sangle); // rabats
  for (let k = 0; k < 4; k++) B([0, 0.27 + k * 0.045, 0.142], [0.3 * G, 0.008, 0.012], 0x3a4029); // sangles MOLLE
  if (t === "infirmier") for (let i = 0; i < 4; i++) {                                 // seringues
    cy([-0.075 + i * 0.05, 0.36, 0.165], [-0.075 + i * 0.05, 0.5, 0.165], 0.013, 0xdedcd4, 6);
    cy([-0.075 + i * 0.05, 0.38, 0.166], [-0.075 + i * 0.05, 0.44, 0.166], 0.016, C.bande, 6);
    cy([-0.075 + i * 0.05, 0.5, 0.165], [-0.075 + i * 0.05, 0.53, 0.165], 0.005, 0x9a9a9a, 4);
  }
  if (t === "emeute") for (let i = 0; i < 3; i++) B([0.07 + i * 0.03, 0.47, 0.157], [0.018, 0.07, 0.006], C.bande, [0, 0, 0.6]); // chevrons
  if (t === "brancardier") { B([-0.12, 0.42, 0.16], [0.13, 0.13, 0.07], C.bande); B([-0.12, 0.42, 0.197], [0.07, 0.022, 0.006], 0xf0ede6); B([-0.12, 0.42, 0.197], [0.022, 0.07, 0.006], 0xf0ede6);
    cy([0.12, 0.4, 0.15], [0.12, 0.52, 0.15], 0.025, gris, 6); cy([0.12, 0.52, 0.15], [0.12, 0.62, 0.15], 0.005, noir, 4); } // radio
  // --- épaules arrondies, épaulières
  for (const s of [-1, 1]) {
    sp([s * 0.235 * G, 0.53, 0], [0.085 * G, 0.075, 0.09], t === "emeute" ? C.gilet : C.suit);
    if (t === "emeute") { sp([s * 0.25 * G, 0.555, 0], [0.11, 0.06, 0.11], 0x5d6741, true); B([s * 0.27 * G, 0.6, 0.06], [0.08, 0.018, 0.05], C.bande, [0, 0, s * -0.5]); }
  }
  if (t === "infirmier") { cy([-0.29, 0.42, 0], [-0.25, 0.48, 0], 0.07, 0xe6e1d4, 8); B([-0.33, 0.45, 0], [0.012, 0.05, 0.016], C.bande); B([-0.33, 0.45, 0], [0.012, 0.016, 0.05], C.bande); } // brassard
  // --- cou, tête : cagoule, masque à gaz, filtres ronds, casque en dôme, visière
  cy([0, 0.58, 0.01], [0, 0.66, 0.02], 0.06, gris, 8);
  sp([0, 0.74, 0.02], [0.105, 0.115, 0.11], gris);                         // cagoule
  sp([0, 0.71, 0.09], [0.075, 0.06, 0.06], 0x2f3133);                       // masque
  cy([0, 0.69, 0.13], [0, 0.685, 0.19], 0.038, noir, 10);                 // filtre central
  cy([0, 0.685, 0.19], [0, 0.684, 0.196], 0.03, t === "emeute" ? C.bande : 0x55585a, 10);
  for (const s of [-1, 1]) cy([s * 0.05, 0.69, 0.1], [s * 0.1, 0.67, 0.13], 0.026, t === "emeute" ? C.bande : noir, 8); // cartouches latérales
  sp([0, 0.79, 0.015], [0.145, 0.13, 0.15], C.casque, true);                // casque (dôme)
  cy([0, 0.785, 0.015], [0, 0.805, 0.015], 0.15, C.casque, 12, 0.152);   // bord du casque
  B([0, 0.915, 0.02], [0.045, 0.03, 0.22], C.bande);                                   // bande orange
  for (const s of [-1, 1]) { B([s * 0.15, 0.79, 0.01], [0.03, 0.07, 0.08], noir); B([s * 0.13, 0.73, 0.04], [0.02, 0.08, 0.015], sangle, [0, 0, s * 0.2]); } // fixations + jugulaire
  B([0, 0.875, 0.13], [0.14, 0.03, 0.03], gris);                                       // support de visière
  for (const [x, ry] of [[-0.085, -0.5], [0, 0], [0.085, 0.5]]) boite(lueur, [x, 0.79, 0.135 - Math.abs(x) * 0.4], [0.1, 0.1, 0.016], [0, ry, 0], 0xf0a020); // visière courbe (lunettes)
  for (const [x, ry] of [[-0.085, -0.5], [0, 0], [0.085, 0.5]]) bx([x, 0.79, 0.128 - Math.abs(x) * 0.4], [0.115, 0.118, 0.012], [0, ry, 0], 0x2a2b2c); // monture
  // --- dos
  if (t === "infirmier") {
    B([0, 0.37, -0.2], [0.34, 0.4, 0.16], C.gilet); B([0, 0.37, -0.285], [0.26, 0.3, 0.02], 0x4a5532);
    B([0, 0.41, -0.297], [0.09, 0.025, 0.006], 0xf0ede6); B([0, 0.41, -0.297], [0.025, 0.09, 0.006], 0xf0ede6);
    B([0, 0.59, -0.2], [0.18, 0.03, 0.04], noir);
  } else if (t === "brancardier") {
    for (const s of [-1, 1]) cy([s * 0.17, -0.12, -0.25], [s * 0.17, 1.02, -0.25], 0.022, C.bande, 6); // montants du brancard
    for (const yy of [-0.08, 0.98]) cy([-0.21, yy, -0.25], [0.21, yy, -0.25], 0.018, 0x8e908e, 6);
    B([0, 0.45, -0.26], [0.3, 0.92, 0.03], 0xc46418);                                  // toile pliée
    for (const yy of [0.2, 0.7]) B([0, yy, -0.24], [0.36, 0.035, 0.05], sangle);
    B([0, 0.32, -0.17], [0.28, 0.3, 0.1], C.gilet);
  } else B([0, 0.38, -0.17], [0.3, 0.34, 0.11], 0x3b412f);
  // --- bras (épaule -> coude -> main), coudières, gants
  const bras = (s, coude, main) => {
    const ep = [s * 0.24 * G, 0.52, 0.01];
    cy(ep, coude, 0.058 * G, C.manche, 8, 0.052 * G);
    sp(coude, [0.055 * G, 0.055, 0.055 * G], t === "brancardier" ? C.suit : C.genou);
    cy(coude, main, 0.05 * G, C.manche, 8, 0.042);
    if (t === "brancardier") cy([(coude[0] + main[0]) / 2, (coude[1] + main[1]) / 2, (coude[2] + main[2]) / 2], [(coude[0] * 0.35 + main[0] * 0.65), (coude[1] * 0.35 + main[1] * 0.65), (coude[2] * 0.35 + main[2] * 0.65)], 0.052, 0xf0ede6, 8); // bande réfléchissante
    B(main, [0.07, 0.075, 0.08], gant);
    for (let i = -1; i <= 1; i++) B([main[0] + i * 0.02, main[1] - 0.04, main[2] + 0.02], [0.016, 0.03, 0.04], gant);
  };
  // posture : « tir » (arme épaulée) ou « repos » (arme basse) ; le mod passe de l'une à l'autre
  const tir = o.pose !== "repos";
  // rotation d'un décalage par Rx puis Ry (même ordre que boite)
  const tourne = (v, rx, ry) => { const y1 = v[1] * Math.cos(rx) - v[2] * Math.sin(rx), z1 = v[1] * Math.sin(rx) + v[2] * Math.cos(rx); return [v[0] * Math.cos(ry) + z1 * Math.sin(ry), y1, -v[0] * Math.sin(ry) + z1 * Math.cos(ry)]; };
  const place = (P, v, rx, ry) => { const q = tourne(v, rx, ry); return [P[0] + q[0], P[1] + q[1], P[2] + q[2]]; };
  const fusil = (P, rx, ry) => { // P = haut de la poignée
    const lg = t === "infirmier" ? 0.34 : 0.4;
    const pb = (v, sz, hex, rxp = 0) => bx(place(P, v, rx, ry), sz, [rx + rxp, ry, 0], hex);
    pb([0, 0, -0.09], [0.045, 0.09, 0.12], gris);                                      // crosse
    pb([0, 0.02, 0.07], [0.06, 0.09, 0.2], noir);                                      // carcasse
    pb([0, 0.025, 0.07 + lg / 2], [0.055, 0.075, lg * 0.5], 0x2f3031);                  // garde-main
    cy(place(P, [0, 0.03, 0.07 + lg * 0.6], rx, ry), place(P, [0, 0.03, 0.15 + lg], rx, ry), 0.014, noir, 6);  // canon
    cy(place(P, [0, 0.03, 0.13 + lg], rx, ry), place(P, [0, 0.03, 0.19 + lg], rx, ry), 0.022, noir, 6);        // cache-flamme
    pb([0, -0.07, 0.09], [0.04, 0.12, 0.05], noir, -0.25);                              // chargeur
    pb([0, -0.07, 0], [0.035, 0.07, 0.035], noir, 0.3);                                 // poignée
    pb([0, 0.075, 0.09], [0.03, 0.03, 0.12], gris);                                     // viseur
    return { mainD: place(P, [0, -0.02, 0.0], rx, ry), mainG: place(P, [0, 0.0, 0.07 + lg * 0.45], rx, ry) };
  };
  const bouclier = (S0, ry) => {
    bx(S0, [0.44, 0.86, 0.022], [0, ry, 0], 0x9fb0b8);
    for (const dy of [-0.43, 0.43]) bx([S0[0], S0[1] + dy, S0[2]], [0.46, 0.035, 0.035], [0, ry, 0], 0x6e7173);
    for (const s of [-1, 1]) bx([S0[0] + s * 0.22 * Math.cos(ry), S0[1], S0[2] - s * 0.22 * Math.sin(ry)], [0.035, 0.89, 0.035], [0, ry, 0], 0x6e7173);
    for (let i = 0; i < 4; i++) { const dx = -0.12 + i * 0.075; bx([S0[0] + dx * Math.cos(ry), S0[1] - 0.22, S0[2] - dx * Math.sin(ry) + 0.02], [0.05, 0.07, 0.006], [0, ry, 0.65], C.bande); } // chevrons
  };
  if (t === "emeute") {
    if (tir) {
      bras(1, [0.2, 0.36, 0.16], [0.06, 0.37, 0.33]);
      bras(-1, [-0.22, 0.34, 0.2], [-0.12, 0.38, 0.34]);
      B([0.06, 0.4, 0.42], [0.035, 0.06, 0.17], noir); B([0.06, 0.34, 0.37], [0.03, 0.08, 0.04], noir, [0.25, 0, 0]); // pistolet
      bouclier([-0.13, 0.27, 0.46], 0.18);
    } else {
      const mD = [0.25, 0.07, 0.12];
      bras(1, [0.29, 0.29, 0.02], mD);                                                // bras droit le long du corps
      const pr = 1.15; bx(place(mD, [0, 0.0, 0.08], pr, 0), [0.035, 0.06, 0.17], [pr, 0, 0], noir); bx(place(mD, [0, -0.05, 0.02], pr, 0), [0.03, 0.08, 0.04], [pr + 0.25, 0, 0], noir); // pistolet baissé
      bras(-1, [-0.31, 0.3, 0.08], [-0.27, 0.22, 0.2]);                               // bras gauche qui tient le bouclier de côté
      bouclier([-0.33, 0.14, 0.24], 1.05);
    }
    for (const s of [-1, 1]) { cy([s * 0.12, 0.05, 0.12], [s * 0.15, -0.12, 0.12], 0.012, 0xd8d2c0, 5); cy([s * 0.15, -0.12, 0.12], [s * 0.1, -0.13, 0.12], 0.012, 0xd8d2c0, 5); } // menottes souples
  } else if (tir) {
    const m = fusil([0, 0.37, 0.25], 0, 0);
    bras(1, [0.2, 0.36, 0.16], [0.06, 0.37, 0.33]);
    bras(-1, [-0.19, 0.38, 0.28], [-0.03, 0.41, 0.56]);
    void m;
  } else {
    const m = fusil([0.07, 0.22, 0.2], 0.85, -0.45);                                  // arme basse, en travers du corps
    bras(1, [0.23, 0.27, 0.04], m.mainD);
    bras(-1, [-0.2, 0.31, 0.12], m.mainG);
  }
  if (t === "infirmier") {                                                              // mallette d'échantillons
    B([-0.25, -0.02, 0.05], [0.06, 0.2, 0.28], 0x878d91);
    B([-0.282, -0.02, 0.05], [0.006, 0.15, 0.24], 0xaab6bc);
    for (let i = 0; i < 3; i++) cy([-0.285, -0.08, -0.03 + i * 0.08], [-0.285, 0.04, -0.03 + i * 0.08], 0.014, C.bande, 6);
    B([-0.25, 0.1, 0.05], [0.025, 0.035, 0.12], noir);
  }
  // --- jambes : cuisse, genouillère, tibia, botte
  const jambe = (cote) => {
    const j = nouveau();
    cylindre(j, [0, -0.02, 0.0], [0, -0.4, 0.02], 0.085 * G, C.suit, 8, 0.072 * G);
    boite(j, [cote * 0.07, -0.2, 0.02], [0.05, 0.12, 0.1], null, C.poche);             // poche cargo
    if (t === "brancardier") cylindre(j, [0, -0.22, 0.01], [0, -0.27, 0.012], 0.088, 0xf0ede6, 8);
    sphere(j, [0, -0.42, 0.06], [0.07, 0.075, 0.05], C.genou);                          // genouillère
    cylindre(j, [0, -0.42, 0.02], [0, -0.68, 0.0], 0.068 * G, t === "emeute" ? C.suit2 : C.suit, 8, 0.058);
    if (t === "emeute") boite(j, [0, -0.55, 0.06], [0.1, 0.18, 0.03], null, 0x67696a); // protège-tibia
    if (t === "brancardier") cylindre(j, [0, -0.58, 0.0], [0, -0.62, 0.0], 0.065, C.bande, 8);
    boite(j, [0, -0.73, 0.0], [0.13, 0.12, 0.15], null, 0x2c2925);                      // tige de botte
    boite(j, [0, -0.79, 0.06], [0.135, 0.08, 0.27], null, 0x2c2925);                    // pied
    boite(j, [0, -0.83, 0.06], [0.145, 0.035, 0.29], null, 0x161514);                   // semelle
    for (let i = 0; i < 3; i++) boite(j, [0, -0.7 + i * 0.03, 0.078], [0.08, 0.008, 0.01], null, 0x8a8478); // lacets
    return j;
  };
  return { corps: tissu, lueur, dur, brasG: null, brasD: null, jambeG: jambe(-1), jambeD: jambe(1) };
}


// ---- textures peintes des tenues (motifs en niveaux de gris, multipliés par les couleurs du modèle) ----
const TEX = { classe: null, cache: new Map() };
function trouverClasseTexture(obj) {
  if (TEX.classe) return TEX.classe;
  let racine = obj; while (racine.parent) racine = racine.parent;
  let C = null;
  try { racine.traverse(o => { if (C || !o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.map?.isTexture) { C = m.map.constructor; break; } }); } catch (_) {}
  return TEX.classe = C;
}
function alea(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function peindre(type) {
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const c = cv.getContext("2d"), r = alea(type.length * 7919 + 13);
  c.fillStyle = "rgb(238,238,238)"; c.fillRect(0, 0, N, N);
  const tache = (x, y, rx, ry, a, col) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, r() * 3, 0, 6.3); c.fill(); } };
  if (type === "camo") { // camouflage : taches sombres et moyennes, bords irréguliers
    for (const [n, a, t] of [[10, 0.2, 40], [12, 0.3, 26], [8, 0.14, 18]]) for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N; for (let k = 0; k < 4; k++) tache(x + (r() - 0.5) * t, y + (r() - 0.5) * t, t * (0.4 + r() * 0.6), t * (0.25 + r() * 0.4), a, "40,40,30");
    }
  }
  if (type === "tissu" || type === "camo") { // trame croisée, plis, coutures piquées
    c.fillStyle = "rgba(0,0,0,0.1)"; for (let i = 0; i < N; i += 3) { c.fillRect(0, i, N, 1); c.fillRect(i, 0, 1, N); }
    for (let i = 0; i < 14; i++) {
      const x = r() * N, y = r() * N, a = 0.6 + r() * 0.5, l = 40 + r() * 80;
      for (const [dx, col] of [[0, "rgba(0,0,0,0.13)"], [3, "rgba(255,255,255,0.1)"]]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x + dx, y); c.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + 10, y + Math.sin(a) * l * 0.5, x + dx + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    }
    for (let i = 0; i < 3; i++) { const y = Math.floor(r() * N); c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(0, y, N, 1); c.fillStyle = "rgba(0,0,0,0.08)"; for (let x = 0; x < N; x += 5) c.fillRect(x, y + 2, 3, 1); }
  }
  if (type === "dur") { // matériel : éraflures, rayures, petites écailles
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.15})`; c.lineWidth = 1; c.beginPath(); const x = r() * N, y = r() * N, a = r() * 6.3, l = 4 + r() * 22; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    for (let i = 0; i < 18; i++) tache(r() * N, r() * N, 1.5 + r() * 3, 1.5 + r() * 3, 0.07, "0,0,0");
  }
  for (let i = 0; i < 6; i++) tache(r() * N, r() * N, 14 + r() * 30, 10 + r() * 22, 0.035, "60,45,30"); // salissures légères
  const img = c.getImageData(0, 0, N, N), d = img.data;                                                    // grain
  for (let i = 0; i < d.length; i += 4) { const k = (r() - 0.5) * 22; d[i] += k; d[i + 1] += k; d[i + 2] += k; }
  c.putImageData(img, 0, 0);
  return cv;
}
function materiauTexture(base, type, refObj) {
  if (TEX.cache.has(type)) return TEX.cache.get(type);
  let m = base;
  try {
    const C = trouverClasseTexture(refObj);
    if (C && typeof document !== "undefined") {
      const t = new C(peindre(type)); t.wrapS = t.wrapT = 1000; t.needsUpdate = true; // 1000 = RepeatWrapping
      if ("colorSpace" in t) t.colorSpace = "srgb";
      m = (Array.isArray(base) ? base[0] : base).clone(); m.map = t; if (m.color) m.color.setHex(0xffffff); m.needsUpdate = true;
    }
  } catch (_) { m = base; }
  TEX.cache.set(type, m); return m;
}


// ---- battants du portail grillagé (pièces mobiles ajoutées par le mod au bâtiment) ----
// Battant gauche : gond à l'origine, le battant s'étend vers +x (le droit est son reflet).
function piecesVantail(longueur, sens) {
  const v = nouveau(), tube = 0x8d9190, fil = 0xa9aeae, L = longueur, s = sens;
  const B = (c, sz, r, hex) => boite(v, [c[0] * s, c[1], c[2]], sz, r ? [r[0], r[1], r[2] * s] : null, hex);
  B([0.05, 1.27, 0], [0.07, 2.05, 0.07], null, tube);                    // montant côté gond
  B([L - 0.05, 1.27, 0], [0.07, 2.05, 0.07], null, tube);                // montant côté serrure
  for (const y of [0.28, 1.3, 2.27]) B([L / 2, y, 0], [L, 0.065, 0.065], null, tube); // traverses
  const d = Math.hypot(L - 0.1, 0.95), a = Math.atan2(0.95, L - 0.1);
  B([L / 2, 0.79, 0], [d, 0.05, 0.05], [0, 0, a], tube);                  // écharpe de renfort
  // grillage en losanges : fils fins découpés au cadre
  const x0 = 0.09, x1 = L - 0.09, y0 = 0.31, y1 = 2.24, pas = 0.15;
  for (const sg of [1, -1]) for (let c = -(y1 - y0); c < x1 - x0; c += pas) {
    const sx = x0 + c, sy = sg > 0 ? y0 : y1, dx = 1, dy = sg;
    let tmin = -1e9, tmax = 1e9;
    for (const [p0, dd, lo, hi] of [[sx, dx, x0, x1], [sy, dy, y0, y1]]) { const t1 = (lo - p0) / dd, t2 = (hi - p0) / dd; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
    if (tmax - tmin < 0.05) continue;
    const ax = sx + dx * tmin, ay = sy + dy * tmin, bx = sx + dx * tmax, by = sy + dy * tmax;
    B([(ax + bx) / 2, (ay + by) / 2, 0], [Math.hypot(bx - ax, by - ay), 0.012, 0.012], [0, 0, Math.atan2(by - ay, bx - ax)], fil);
  }
  B([L - 0.12, 1.3, 0.06], [0.12, 0.16, 0.05], null, 0x2a2b2c);          // serrure
  B([L - 0.04, 0.15, 0], [0.04, 0.3, 0.04], null, tube);                  // verrou au sol
  return v;
}
export function creerVantaux(refObj, largeur = 5.2) {
  let ref = null;
  try { refObj.traverse(o => { if (!ref && o.isMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; }); } catch (_) {}
  if (!ref) return null;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor;
  const L = largeur / 2 - 0.12;
  const cle = "vantaux:" + largeur;
  let geo = cache.get(cle);
  if (!geo) { geo = { g: geometrie(G, A, piecesVantail(L, 1)), d: geometrie(G, A, piecesVantail(L, -1)) }; cache.set(cle, geo); }
  const mat = (() => { const m = ref.material.clone(); if (m.map) m.map = null; if (m.color) m.color.setHex(0xffffff); m.needsUpdate = true; return m; })();
  const gauche = new Mesh(geo.g, mat), droite = new Mesh(geo.d, mat);
  for (const m of [gauche, droite]) { m.castShadow = false; m.receiveShadow = false; }
  gauche.position.set(-largeur / 2 + 0.08, 0, 0); droite.position.set(largeur / 2 - 0.08, 0, 0);
  return { gauche, droite };
}


// ---- panneau de raccord : comble l'espace entre le portail et la ligne de grillage ----
// centré sur l'origine, longueur L le long de x ; mêmes hauteurs que le grillage du mod
function piecesRaccord(L) {
  const v = nouveau(), tube = 0x8d9190, fil = 0xa9aeae, lame = 0xc4c9c9;
  for (const y of [0.23, 2.18]) boite(v, [0, y, 0], [L, 0.05, 0.05], null, tube);           // lisses basse et haute
  const x0 = -L / 2 + 0.02, x1 = L / 2 - 0.02, y0 = 0.26, y1 = 2.16, pas = 0.14;
  for (const sg of [1, -1]) for (let c = -(y1 - y0); c < x1 - x0; c += pas) {
    const sx = x0 + c, sy = sg > 0 ? y0 : y1, dy = sg;
    let tmin = -1e9, tmax = 1e9;
    for (const [p0, dd, lo, hi] of [[sx, 1, x0, x1], [sy, dy, y0, y1]]) { const t1 = (lo - p0) / dd, t2 = (hi - p0) / dd; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
    if (tmax - tmin < 0.04) continue;
    const ax = sx + tmin, ay = sy + dy * tmin, bx = sx + tmax, by = sy + dy * tmax;
    boite(v, [(ax + bx) / 2, (ay + by) / 2, 0], [Math.hypot(bx - ax, by - ay), 0.012, 0.012], [0, 0, Math.atan2(by - ay, bx - ax)], fil);
  }
  for (let k = 0; k < 3; k++) {                                                                // barbelés
    const y = 2.38 + k * 0.13, z = 0.06 + k * 0.08;
    boite(v, [0, y, z], [L, 0.016, 0.016], null, fil);
    for (let i = 0; i < Math.max(1, Math.round(L / 0.29)); i++) boite(v, [-L / 2 + 0.15 + i * 0.29, y, z], [0.05, 0.012, 0.012], [0, 0.8, 0], lame);
  }
  for (let i = 0; i < Math.max(2, Math.round(L / 0.16)); i++) {                                 // rouleau tranchant (anneaux simplifiés)
    const x = -L / 2 + (i + 0.5) * L / Math.max(2, Math.round(L / 0.16));
    for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; boite(v, [x, 2.72 + Math.sin(t) * 0.2, 0.02 + Math.cos(t) * 0.2], [0.02, 0.06, 0.02], [t, 0, 0.35], lame); }
  }
  return v;
}
export function creerRaccord(refObj, longueur) {
  let ref = null;
  try { refObj.traverse(o => { if (!ref && o.isMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; }); } catch (_) {}
  if (!ref) return null;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor;
  const L = Math.round(longueur * 20) / 20, cle = "raccord:" + L;
  let geo = cache.get(cle);
  if (!geo) { geo = geometrie(G, A, piecesRaccord(L)); cache.set(cle, geo); }
  const m = ref.material.clone(); if (m.map) m.map = null; if (m.color) m.color.setHex(0xffffff); m.needsUpdate = true;
  const mesh = new Mesh(geo, m); mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}

// Habille un soldat : masque ses pièces d'origine et ajoute la tenue. Renvoie false si le corps n'est pas compatible.
export function installerSoldat(u, opts) {
  const b = u.body;
  if (!b || !b.upper || !b.legL || !b.legR) return false;
  const ref = b.upper.children.find(c => c.isMesh && c.geometry && c.material);
  if (!ref) return false;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor, mat = ref.material;
  const cle = JSON.stringify(opts);
  let geo = cache.get(cle);
  if (!geo) {
    const p = piecesSoldat({ ...opts, pose: "tir" }), r = piecesSoldat({ ...opts, pose: "repos" });
    geo = { corps: geometrie(G, A, p.corps), lueur: geometrie(G, A, p.lueur), jambeG: geometrie(G, A, p.jambeG), jambeD: geometrie(G, A, p.jambeD), dur: p.dur && p.dur.pos.length ? geometrie(G, A, p.dur) : null,
            corpsR: geometrie(G, A, r.corps), durR: r.dur && r.dur.pos.length ? geometrie(G, A, r.dur) : null };
    cache.set(cle, geo);
  }
  const mk = (g, m = mat) => { const x = new Mesh(g, m); x.castShadow = false; x.receiveShadow = false; return x; };
  let matLueur = mat;
  try { const c = (Array.isArray(mat) ? mat[0] : mat).clone(); if (c.emissive) { c.emissive.setHex(0xff8a00); c.emissiveIntensity = 1.2; } matLueur = c; } catch (_) {}
  const matTissu = materiauTexture(mat, opts.tenue === "emeute" ? "camo" : "tissu", u.mesh || b.upper);
  const z = { corps: mk(geo.corps, matTissu), lueur: mk(geo.lueur, matLueur), jambeG: mk(geo.jambeG, matTissu), jambeD: mk(geo.jambeD, matTissu) };
  if (geo.dur) z.dur = mk(geo.dur, materiauTexture(mat, "dur", u.mesh || b.upper));
  z.corpsR = mk(geo.corpsR, matTissu); if (geo.durR) z.durR = mk(geo.durR, materiauTexture(mat, "dur", u.mesh || b.upper));
  const caches = [];
  for (const grp of [b.upper, b.legL, b.legR]) for (const c of grp.children) if (c.isMesh && c.visible) { c.visible = false; caches.push(c); }
  b.upper.add(z.corps); b.upper.add(z.lueur); b.legL.add(z.jambeG); b.legR.add(z.jambeD); if (z.dur) b.upper.add(z.dur);
  b.upper.add(z.corpsR); if (z.durR) b.upper.add(z.durR);
  u._zTenueMesh = { z, caches, body: b, cle, tir: true };
  poseSoldat(u, false);
  return true;
}
// Arme épaulée (tir) ou basse (repos)
export function poseSoldat(u, tir) {
  const t = u._zTenueMesh; if (!t || t.tir === tir) return;
  t.tir = tir;
  t.z.corps.visible = tir; if (t.z.dur) t.z.dur.visible = tir;
  t.z.corpsR.visible = !tir; if (t.z.durR) t.z.durR.visible = !tir;
}
export function retirerSoldat(u) {
  const t = u._zTenueMesh; if (!t) return;
  for (const m of Object.values(t.z)) m.parent?.remove(m);
  for (const c of t.caches) c.visible = true;
  delete u._zTenueMesh;
}
// La tenue est-elle toujours en place (le jeu peut reconstruire le corps d'une unité) ?
export function tenueEnPlace(u) {
  const t = u._zTenueMesh;
  return !!(t && t.body === u.body && t.z.corps.parent === u.body.upper && t.caches.every(c => !c.visible));
}


// Remplace le corps de l'unité e. opts : couleurs et variantes.
export function installerModele(e, opts) {
  const b = e.body;
  if (!b || !b.upper || !b.legL || !b.legR) return false;
  const ref = b.upper.children[0];
  if (!ref || !ref.geometry || !ref.material) return false;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor, mat = ref.material;
  const cle = JSON.stringify(opts);
  let geo = cache.get(cle);
  if (!geo) {
    const p = pieces(opts);
    geo = { corps: geometrie(G, A, p.corps), lueur: p.lueur.pos.length ? geometrie(G, A, p.lueur) : null,
      brasGL: p.brasGL ? geometrie(G, A, p.brasGL) : null, brasDL: p.brasDL ? geometrie(G, A, p.brasDL) : null, brasG: geometrie(G, A, p.brasG), brasD: geometrie(G, A, p.brasD), jambeG: geometrie(G, A, p.jambeG), jambeD: geometrie(G, A, p.jambeD) };
    cache.set(cle, geo);
  }
  // Pas d'ombres par zombie; le frustum culling évite aussi de dessiner les morceaux hors écran.
  const mk = (g, materiau = mat) => { const m = new Mesh(g, materiau); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = true; return m; };
  let matLueur = mat;
  if (geo.lueur || geo.brasGL || geo.brasDL) {
    try {
      const allumer = (m) => { const c = m.clone(); if (c.emissive) { c.emissive.setHex(opts.lueurEmissive || 0xff4b00); c.emissiveIntensity = 1.35; } return c; };
      matLueur = Array.isArray(mat) ? mat.map(allumer) : allumer(mat);
    } catch (_) {}
  }
  const z = { corps: mk(geo.corps), lueur: geo.lueur ? mk(geo.lueur, matLueur) : null, brasG: mk(geo.brasG), brasD: mk(geo.brasD), jambeG: mk(geo.jambeG), jambeD: mk(geo.jambeD) };
  // Cacher les maillages de l'unité de base, y compris ses armes et accessoires.
  // Le squelette reste en place pour que l'animation du jeu continue à fonctionner.
  const nouveaux = new Set(Object.values(z).filter(Boolean));
  const racine = e.mesh || b.upper;
  if (typeof racine.traverse === "function") {
    racine.traverse(o => { if (o.isMesh && !nouveaux.has(o)) o.visible = false; });
  } else {
    const anciens = [...b.upper.children, ...b.legL.children, ...b.legR.children];
    anciens.forEach(c => { if (!nouveaux.has(c)) c.visible = false; });
  }
  b.upper.add(z.corps);
  if (z.lueur) b.upper.add(z.lueur);
  z.brasG.position.set(-0.3 * (opts.large || 1) * (opts.maigre ? 0.78 : 1), 0.54, 0.02);
  z.brasD.position.set(0.3 * (opts.large || 1) * (opts.maigre ? 0.78 : 1), 0.54, 0.02);
  b.upper.add(z.brasG); b.upper.add(z.brasD);
  // pustules lumineuses qui suivent le bras
  if (geo.brasGL) { const m = mk(geo.brasGL, matLueur); z.brasG.add(m); nouveaux.add(m); }
  if (geo.brasDL) { const m = mk(geo.brasDL, matLueur); z.brasD.add(m); nouveaux.add(m); }
  b.legL.add(z.jambeG); b.legR.add(z.jambeD);
  e._zm = z;
  return true;
}

// Animation des bras (appelée à chaque image après la pose du jeu)
export function animerBras(e, lean, T, attaque) {
  const z = e._zm; if (!z) return;
  const levee = attaque ? 0.35 : 0;
  z.brasG.rotation.x = -1.30 - lean + 0.10 * Math.sin(T * 2.3) - levee;
  z.brasD.rotation.x = -1.50 - lean + 0.10 * Math.sin(T * 2.3 + 1.7) - levee;
  z.brasG.rotation.z = 0.10 + 0.06 * Math.sin(T * 1.3);
  z.brasD.rotation.z = -0.10 - 0.06 * Math.sin(T * 1.1);
}
