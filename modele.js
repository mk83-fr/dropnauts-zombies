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
  if (o.realiste) return piecesMarcheurRealiste(o);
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


// ---- infectés réalistes : silhouette humaine arrondie, vêtements, plaies, visage creusé ----
// Un seul constructeur pour tous les infectés à taille humaine : les options de MODELES (zombies.js)
// choisissent la carrure et les signes distinctifs (débardeur, combinaison, béret, côtes, tresses…).
// Repère : hanche à l'origine, +y haut, +z devant ; bras avec pivot à l'épaule, jambes avec pivot à la hanche.
export function epauleRealiste(o) {
  const w = o.large || 1, fin = o.maigre ? 0.82 : 1, F = o.minceFeminin ? 0.9 : 1, mus = (o.musculaire || o.massif) ? 1.15 : 1, g = o.gros ? 1.3 : 1;
  return 0.205 * w * fin * F * mus * g;
}
function piecesMarcheurRealiste(o) {
  const peau = o.peau, tissu = o.tissu, pantalon = o.pantalon, sang = 0x3e1410;
  const sombre = 0x240a0a, plaie = 0x4e1916, os = 0xd6ccb4, veine = 0x4a5a58, cheveux = o.cheveux || 0x2a2018, dentsC = o.dents || 0xcfc39a, crasse = 0x4a4436;
  const corps = nouveau(), lueur = nouveau();
  const b = (c, sz, r, hex) => boite(corps, c, sz, r || null, hex);
  const c = (a, z, r, hex, seg = 12, rb) => cylindre(corps, a, z, r, hex, seg, rb ?? r);
  const sp = (ce, r, hex, demi = false, seg = 12, an = 7) => sphere(corps, ce, r, hex, demi, seg, an);
  const sl = (ce, r, hex) => sphere(lueur, ce, r, hex, false, 10, 6);
  const h = (i) => { const x = Math.sin(i * 12.9898 + (o.graine || 1) * 7.13) * 43758.5453; return x - Math.floor(x); };
  const w = o.large || 1, fin = o.maigre ? 0.82 : 1, F = !!o.minceFeminin, mus = !!(o.musculaire || o.massif);
  const G = o.gros ? 1.35 : 1;                                                          // obèse (Explosif)
  const kx = w * fin * (F ? 0.9 : 1) * G, dz = (mus ? 1.15 : fin < 1 ? 0.9 : 1) * G, mx = mus ? 1.15 : 1;
  const combi = o.combinaison || null, nu = !!(o.torseNu || o.cotes || o.musculaire);
  const haut = combi || (nu ? peau : tissu);
  const ep = epauleRealiste(o);
  const defaut = !combi && !nu && !o.debardeur && !o.gilet && !o.vesteDechiree && !o.ventreExplosif;

  // --- bassin et ceinture
  sp([0, 0.02, 0], [0.165 * kx * (F ? 1.1 : 1), 0.11, 0.115 * dz], combi || pantalon);
  if (!combi) { sp([0, 0.088, 0], [0.166 * kx * (F ? 1.1 : 1), 0.024, 0.117 * dz], 0x2b2118, false, 18, 6); b([0.02, 0.09, 0.116 * dz], [0.045, 0.032, 0.012], null, 0x8a8170); }
  // --- ventre, poitrine, épaules
  const ventre = o.cotes ? 0x7d8474 : haut;
  sp([0, 0.21, 0.004], [0.156 * kx * (o.cotes ? 0.9 : 1), 0.16 * (o.gros ? 1.2 : 1), 0.106 * dz * (o.cotes ? 0.85 : 1) * (o.gros ? 1.25 : 1)], ventre, false, 16, 9);
  if (o.gros) { sp([0, 0.13, 0.05], [0.2 * kx / G * 1.25, 0.15, 0.16 * dz / G * 1.3], ventre, false, 16, 9); for (const s of [-1, 1]) sp([s * 0.14 * kx, 0.06, 0.02], [0.09 * kx, 0.08, 0.11 * dz], peau); } // bourrelets et hanches
  sp([0, 0.12, 0.002], [0.16 * kx, 0.075, 0.11 * dz], combi || (o.torseNu ? (o.treillis ? pantalon : peau) : nu ? peau : tissu), false, 16, 6);
  sp([0, 0.37, 0], [0.182 * kx * mx, 0.175, 0.118 * dz], haut, false, 16, 9);
  const coulEpaule = combi || ((nu || o.brasNus || o.debardeur || o.vesteDechiree) ? peau : tissu);
  for (const s of [-1, 1]) sp([s * ep * 0.92, 0.485, 0], [0.064 * fin * (mus ? 1.45 : 1), 0.058 * (mus ? 1.3 : 1), 0.066 * fin * (mus ? 1.35 : 1)], coulEpaule);
  if (defaut) {
    // chemise déchirée sur le ventre : peau, plaie, bords effilochés collés au tissu
    sp([0.035, 0.215, 0.083 * dz], [0.07 * kx, 0.058, 0.026], peau);
    sp([0.04, 0.21, 0.098 * dz], [0.034, 0.026, 0.011], plaie);
    sp([0.043, 0.208, 0.104 * dz], [0.016, 0.012, 0.006], sombre);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b([0.035 + Math.cos(a) * 0.072 * kx, 0.215 + Math.sin(a) * 0.058, (0.1 - Math.abs(Math.cos(a)) * 0.012) * dz], [0.026, 0.01, 0.008], [0, 0, a + 1.57], tissu); }
    for (const s of [-1, 1]) b([s * 0.05, 0.515, 0.095 * dz], [0.07, 0.05, 0.02], [0.3, 0, s * -0.4], tissu);   // col ouvert
    sp([0.06, 0.45, 0.11 * dz], [0.045, 0.06, 0.012], sang);
    sp([-0.09, 0.33, 0.112 * dz], [0.025, 0.02, 0.008], sang);
  }
  sp([0.03, 0.42, -0.112 * dz], [0.045, 0.035, 0.01], crasse);
  if (mus) {
    // pectoraux, abdominaux et trapèzes
    for (const s of [-1, 1]) {
      sp([s * 0.085 * kx, 0.42, 0.098 * dz], [0.1 * kx, 0.075, 0.045], peau);
      sp([s * 0.1 * kx, 0.53, -0.02], [0.09 * kx, 0.05, 0.075], peau);
      for (let i = 0; i < 3; i++) sp([s * 0.038, 0.29 - i * 0.055, 0.096 * dz], [0.034, 0.024, 0.012], 0x6c6e6b);
    }
  }
  if (o.cotes) {
    // cage thoracique en relief sous la peau, sternum et ventre creusé
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) sp([s * 0.072 * kx, 0.46 - i * 0.045, 0.108 * dz], [0.075 * kx, 0.01, 0.014], 0xbdb4a0);
    sp([0, 0.4, 0.114 * dz], [0.014, 0.08, 0.008], 0xbdb4a0);
  }
  if (o.debardeur) {
    // débardeur : plus étroit que le torse (les côtés montrent la peau), bretelles sur les épaules
    sp([0, 0.36, 0.006], [0.165 * kx * mx, 0.16, 0.124 * dz], o.debardeur, false, 16, 9);
    sp([0, 0.22, 0.006], [0.145 * kx, 0.12, 0.112 * dz], o.debardeur, false, 16, 8);
    for (const s of [-1, 1]) b([s * 0.085 * kx, 0.515, 0.0], [0.04, 0.02, 0.23 * dz], null, o.debardeur);
    if (o.debardeurDechire) { sp([-0.07, 0.2, 0.108 * dz], [0.045, 0.04, 0.012], peau); sp([0.08, 0.31, 0.118 * dz], [0.03, 0.04, 0.01], peau); }
  }
  if (o.vesteDechiree) for (const s of [-1, 1]) {
    // chemise sans manches ouverte : deux pans qui laissent voir le torse
    sp([s * 0.14 * kx * mx, 0.37, 0.006], [0.075 * kx, 0.17, 0.126 * dz], o.vesteDechiree, false, 12, 8);
    sp([s * 0.13 * kx, 0.2, 0.006], [0.07 * kx, 0.13, 0.114 * dz], o.vesteDechiree, false, 12, 7);
  }
  if (o.gilet) {
    // gilet de travail à poches
    for (const s of [-1, 1]) {
      sp([s * 0.1 * kx, 0.32, 0.01], [0.095 * kx, 0.2, 0.124 * dz], o.gilet, false, 12, 8);
      b([s * 0.1, 0.25, 0.127 * dz], [0.075, 0.065, 0.02], null, 0x766846);
      b([s * 0.1, 0.4, 0.13 * dz], [0.06, 0.05, 0.018], null, 0x766846);
    }
    sp([0, 0.33, -0.012], [0.172 * kx, 0.19, 0.122 * dz], o.gilet, false, 14, 8);
  }
  if (combi) {
    // combinaison étanche : fermeture, plastron, col étanche
    b([0, 0.32, 0.122 * dz], [0.016, 0.34, 0.01], null, 0x2d3438);
    b([0.07, 0.4, 0.125 * dz], [0.07, 0.07, 0.012], null, 0x9aa6a6);
    for (const s of [-1, 1]) b([s * 0.12, 0.46, 0.118 * dz], [0.04, 0.03, 0.01], null, 0xd5a64a);
    c([0, 0.53, 0.01], [0, 0.57, 0.015], 0.075, 0x39464b, 14);
  }
  if (o.bouteilles) for (const s of [-1, 1]) {
    c([s * 0.08, 0.12, -0.17 * dz], [s * 0.08, 0.5, -0.17 * dz], 0.06, 0x45535b, 12);
    sp([s * 0.08, 0.5, -0.17 * dz], [0.06, 0.035, 0.06], 0x9ca5a3);
    c([s * 0.08, 0.53, -0.17 * dz], [s * 0.03, 0.6, -0.08], 0.012, 0x1e2224, 6);
  }
  if (o.sacDos) {
    sp([0, 0.33, -0.17 * dz], [0.15 * kx, 0.17, 0.075], 0x353a30, false, 12, 7);
    c([-0.13, 0.13, -0.17 * dz], [0.13, 0.13, -0.17 * dz], 0.05, 0x564c38, 12);
  }
  if (o.outils) {
    c([0.19 * kx, 0.08, 0.04], [0.2 * kx, -0.16, 0.05], 0.014, 0x6a5030, 6); b([0.2 * kx, -0.17, 0.05], [0.09, 0.035, 0.035], null, 0x5a5e5c); // marteau
    b([-0.19 * kx, -0.02, 0.05], [0.025, 0.2, 0.012], [0, 0, -0.12], 0x89908d);                                                   // clé
    b([-0.17 * kx, 0.05, -0.06], [0.08, 0.09, 0.05], null, 0x534633);                                                             // sacoche
  }
  if (o.sacsAcide) {
    // poches d'acide translucides sur la poitrine
    sp([0, 0.42, 0.112 * dz], [0.06, 0.055, 0.03], o.sacsAcide);
    for (const s of [-1, 1]) sp([s * 0.09, 0.32, 0.108 * dz], [0.04, 0.045, 0.025], o.sacsAcide);
  }
  if (o.ventreExplosif) {
    // ventre gonflé et lumineux, pustules
    const vz = o.gros ? 0.1 : 0;
    sl([0, 0.15, 0.05 + vz], [o.gros ? 0.23 * w : 0.2 * kx, o.gros ? 0.16 : 0.18, o.gros ? 0.2 : 0.15], o.ventreExplosif);
    sl([0.02, 0.17, 0.18 + vz * 1.6], [0.09 * G, 0.08 * G, 0.03], 0xffa51e);
    sl([0.03, 0.18, 0.205 + vz * 1.6], [0.04 * G, 0.035 * G, 0.012], 0xffe568);
    for (let i = 0; i < 6; i++) { const a = h(i + 60) * 6.28; sl([Math.cos(a) * 0.14, 0.32 + h(i + 61) * 0.16, 0.09 + Math.abs(Math.sin(a)) * 0.03], [0.025, 0.025, 0.02], i % 2 ? 0xffbc2c : (o.pustules || 0xef6815)); }
  }
  if (o.gorge) {
    sp([0, 0.6, 0.055], [0.05, 0.055, 0.04], o.gorge);
    for (let i = 0; i < 3; i++) sp([0, 0.585 - i * 0.03, 0.085], [0.045 - i * 0.008, 0.007, 0.01], 0xcaa7a2);
  }
  if (o.cicatrices) for (let i = 0; i < 4; i++) b([-0.12 + i * 0.075, 0.42 - (i % 2) * 0.16, 0.125 * dz], [0.09, 0.012, 0.01], [0, 0, 0.42], o.cicatrices);
  if (o.tachesSombres) for (let i = 0; i < 6; i++) sp([-0.12 + (i % 3) * 0.12, 0.45 - Math.floor(i / 3) * 0.16, 0.115 * dz], [0.022, 0.018, 0.008], o.tachesSombres);
  if (o.derives) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) // éclats d'os qui percent le dos
    c([s * (0.06 + i * 0.04), 0.48 - i * 0.07, -0.09 * dz], [s * (0.09 + i * 0.05), 0.56 - i * 0.06, -0.19 * dz], 0.022, os, 6, 0.004);
  if (o.haillons) for (let i = 0; i < 6; i++) { const a = -0.6 + i * 0.24 + (h(i + 70) - 0.5) * 0.1; b([Math.sin(a) * 0.15 * kx, 0.0 - h(i + 71) * 0.06, Math.cos(a) * 0.1 * dz], [0.05, 0.12 + h(i + 72) * 0.08, 0.01], [0.05, a, (h(i + 73) - 0.5) * 0.3], i % 2 ? tissu : pantalon); }

  // --- cou et tête
  const lng = o.couLong ? 0.1 : 0, kc = (mus ? 1.5 : fin < 1 ? 0.9 : 1) * (o.gros ? 1.6 : 1);
  c([0, 0.53, 0.01], [0.01, 0.63 + lng, 0.05 + lng * 0.4], 0.052 * kc, combi ? 0x39464b : peau, 12, 0.046 * kc);
  if (!combi) { sp([0.045 * kc, 0.585, 0.035], [0.02, 0.028, 0.024], plaie); sp([0.05 * kc, 0.57, 0.03], [0.016, 0.035, 0.016], sang); }
  const hs = mus ? 1.06 : 1, H = [0.012, 0.715 + lng, 0.075 + lng * 0.4];
  sp(H, [0.09 * hs, 0.108 * hs, 0.1 * hs], peau, false, 14, 8);
  const ouv = o.boucheBeante ? 0.025 : 0;
  sp([H[0], H[1] - 0.075 - ouv, H[2] + 0.035], [0.07 * hs, 0.045, 0.07 * hs], peau);                  // mâchoire
  if (o.gros) { sp([H[0], H[1] - 0.12, H[2] + 0.02], [0.085, 0.04, 0.075], peau); for (const s of [-1, 1]) sp([H[0] + s * 0.065, H[1] - 0.04, H[2] + 0.05], [0.04, 0.045, 0.04], peau); } // double menton, joues
  b([H[0], H[1] + 0.032, H[2] + 0.088 * hs], [0.14 * hs, 0.028, 0.03], null, peau);                  // arcade
  for (const s of [-1, 1]) {
    sp([H[0] + s * 0.036, H[1] + 0.01, H[2] + 0.086 * hs], [0.024, 0.02, 0.012], 0x1a1210);
    sp([H[0] + s * 0.036, H[1] + 0.01, H[2] + 0.094 * hs], [0.011, 0.011, 0.006], o.yeuxPales ? 0xeef0e6 : 0xd8dccc);
    sp([H[0] + s * 0.06, H[1] - 0.025, H[2] + 0.075 * hs], [0.022, 0.018, 0.015], 0x6a7466);
    b([H[0] + s * 0.092 * hs, H[1], H[2]], [0.018, 0.045, 0.03], null, peau);
  }
  b([H[0], H[1] - 0.012, H[2] + 0.1 * hs], [0.024, 0.04, 0.025], [0.25, 0, 0], peau);
  // bouche : entrouverte, ou grande ouverte (Hurleur, Colosse, Cracheuse…)
  b([H[0], H[1] - 0.06 - ouv / 2, H[2] + 0.092 * hs], [0.06, 0.03 + ouv * 1.6, 0.012], null, 0x1a0c0c);
  const nd = o.dents ? 6 : 5, ld = o.dents ? 0.024 : 0.014;
  for (let i = 0; i < nd; i++) b([H[0] - 0.026 + i * (0.052 / (nd - 1)), H[1] - 0.048, H[2] + 0.097 * hs], [0.008, ld, 0.006], null, dentsC);
  for (let i = 0; i < 4; i++) b([H[0] - 0.018 + i * 0.012, H[1] - 0.073 - ouv * 1.2, H[2] + 0.095 * hs], [0.009, ld * 0.85, 0.006], null, dentsC);
  if (o.commissures) for (const s of [-1, 1]) b([H[0] + s * 0.045, H[1] - 0.058, H[2] + 0.085 * hs], [0.04, 0.012, 0.008], [0, s * 0.5, s * 0.25], o.commissures);
  else b([H[0] + 0.03, H[1] - 0.062, H[2] + 0.096 * hs], [0.022, 0.035, 0.008], [0, 0, 0.3], plaie);
  if (o.baveAcide) { c([H[0] + 0.01, H[1] - 0.09 - ouv, H[2] + 0.095], [H[0] + 0.015, H[1] - 0.17, H[2] + 0.1], 0.008, o.baveAcide, 6, 0.004); sp([H[0] + 0.015, H[1] - 0.175, H[2] + 0.1], [0.012, 0.016, 0.012], 0xb9ffd2); }
  else sp([H[0] + 0.01, H[1] - 0.1 - ouv, H[2] + 0.085], [0.018, 0.022, 0.008], sang);
  // couvre-chef ou chevelure
  if (o.casque) {
    sp([H[0], H[1] + 0.01, H[2] - 0.005], [0.13, 0.14, 0.135], o.casque, false, 16, 9);
    sp([H[0], H[1] - 0.005, H[2] + 0.1], [0.09, 0.07, 0.045], o.visiere || 0x55b9c9, false, 14, 7);
    c([H[0] - 0.13, H[1] - 0.04, H[2]], [H[0] - 0.08, 0.5, -0.12], 0.014, 0x1e2224, 6);
  } else if (o.beret) {
    sp([H[0] - 0.012, H[1] + 0.075, H[2] - 0.01], [0.105, 0.04, 0.1], o.beret, false, 14, 6);
    sp([H[0] + 0.03, H[1] + 0.07, H[2] + 0.03], [0.07, 0.03, 0.07], o.beret);
    if (o.insigne) b([H[0] + 0.03, H[1] + 0.07, H[2] + 0.095], [0.03, 0.03, 0.012], null, o.insigne);
    for (const s of [-1, 1]) sp([H[0] + s * 0.07, H[1] + 0.02, H[2] - 0.03], [0.025, 0.035, 0.05], cheveux);
  } else if (o.tresses) {
    sp([H[0] - 0.005, H[1] + 0.03, H[2] - 0.02], [0.096, 0.092, 0.098], o.tresses, true, 14, 6);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) sp([H[0] + s * (0.085 + (i % 2) * 0.008), H[1] - 0.01 - i * 0.05, H[2] - 0.03 - i * 0.012], [0.022, 0.03, 0.022], o.tresses);
  } else if (mus || o.cotes) {
    sp([H[0] + 0.02, H[1] + 0.09, H[2] + 0.02], [0.03, 0.008, 0.025], o.cicatrices || plaie);       // crâne chauve, cicatrice
    sp([H[0] - 0.03, H[1] + 0.06, H[2] - 0.06], [0.02, 0.008, 0.02], crasse);
  } else {
    sp([H[0] - 0.01, H[1] + 0.035, H[2] - 0.025], [0.092, 0.085, 0.09], cheveux, true, 14, 6);
    for (let i = 0; i < 5; i++) { const a = h(i) * 6.28; sp([H[0] + Math.cos(a) * 0.06, H[1] + 0.06 + h(i + 3) * 0.02, H[2] - 0.01 + Math.sin(a) * 0.05], [0.03, 0.022, 0.03], cheveux); }
    sp([H[0] + 0.04, H[1] + 0.085, H[2] + 0.03], [0.026, 0.01, 0.022], plaie);
  }
  for (let i = 0; i < 4; i++) if (!combi) b([-0.1 + i * 0.065, 0.17 + h(i + 20) * 0.06, 0.104 * dz], [0.025, 0.006, 0.006], [0, 0, h(i + 30) * 2], veine);

  // --- bras
  const L = o.brasLongs ? 1.28 : 1, k = (mus ? 1.55 : 1) * (o.massif ? 1.15 : 1) * fin * (o.gros ? 1.55 : 1);
  const manche = combi ? "combi" : (nu || o.brasNus || o.debardeur || o.vesteDechiree) ? "nu" : o.gilet ? "longue" : "dechiree";
  const lueurBras = nouveau();
  const bras = (cote) => {
    const m = nouveau(), mc = (a, z, r, hex, seg = 10, rb) => cylindre(m, a, z, r, hex, seg, rb ?? r), ms = (ce, r, hex) => sphere(m, ce, r, hex, false, 10, 6), mb = (ce, sz, r, hex) => boite(m, ce, sz, r || null, hex);
    const ec = o.brasEcartes ? 0.06 : 0;
    const coude = [cote * (0.012 + ec), -0.29 * L, 0.01], poignet = [cote * (0.02 + ec * 2), -0.53 * L, 0.03];
    const tissuBras = combi || tissu;
    if (manche === "nu") {
      ms([0, -0.01, 0], [0.066 * k, 0.066 * k, 0.066 * k], peau);
      mc([0, -0.01, 0], coude, 0.058 * k, peau, 12, 0.046 * k);
      if (mus) ms([cote * 0.005, -0.14 * L, 0.03 * k], [0.06 * k, 0.08 * L, 0.05 * k], peau);           // biceps
    } else if (manche === "dechiree") {
      const haut2 = cote < 0;
      ms([0, -0.01, 0], [0.07, 0.07, 0.07], tissu);
      mc([0, -0.01, 0], haut2 ? [cote * 0.006, -0.17 * L, 0.005] : coude, 0.062, tissu, 12, 0.055);
      if (haut2) { mc([cote * 0.006, -0.16 * L, 0.005], coude, 0.045, peau, 10, 0.042); ms([cote * 0.03, -0.22 * L, 0.03], [0.016, 0.022, 0.012], plaie); }
      for (let i = 0; i < 4; i++) mb([(h(i + cote * 5) - 0.5) * 0.08, (haut2 ? -0.17 : -0.29) * L - 0.02 - h(i + 9) * 0.03, (h(i + 11) - 0.5) * 0.06], [0.035, 0.05, 0.01], [0, h(i) * 3, 0], tissu);
    } else {
      ms([0, -0.01, 0], [0.07 * k, 0.07 * k, 0.07 * k], tissuBras);
      mc([0, -0.01, 0], coude, 0.062 * k, tissuBras, 12, 0.055 * k);
    }
    ms(coude, [0.045 * k, 0.045 * k, 0.045 * k], manche === "combi" || manche === "longue" ? tissuBras : peau);
    if (manche === "combi" || manche === "longue") {
      mc(coude, poignet, 0.048 * k, tissuBras, 10, 0.038 * k);
      if (manche === "longue") mc([coude[0] + (poignet[0] - coude[0]) * 0.4, coude[1] + (poignet[1] - coude[1]) * 0.4, coude[2]], [coude[0] + (poignet[0] - coude[0]) * 0.55, coude[1] + (poignet[1] - coude[1]) * 0.55, coude[2] + 0.01], 0.052 * k, tissuBras, 10); // manche retroussée
    } else {
      mc(coude, poignet, 0.042 * k, peau, 10, 0.03 * k);
      for (let i = 0; i < 2; i++) mc([coude[0] + 0.02 - i * 0.03, coude[1] - 0.05, coude[2] + 0.035 * k], [poignet[0] + 0.015 - i * 0.025, poignet[1] + 0.04, poignet[2] + 0.028 * k], 0.005, veine, 4);
      if (!combi) ms([coude[0], coude[1] - 0.12 * L, coude[2] + 0.03 * k], [0.012, 0.025, 0.009], sang);
      if (o.tachesSombres) ms([coude[0] + cote * 0.02, coude[1] - 0.06, coude[2] + 0.035 * k], [0.016, 0.02, 0.008], o.tachesSombres);
    }
    if (o.pustules && cote < 0) for (let i = 0; i < 3; i++) sphere(lueurBras, [cote * 0.02, -0.12 - i * 0.12, 0.05 * k], [0.028, 0.028, 0.022], i === 1 ? 0xffc33a : o.pustules, false, 8, 5);
    // main crochue (gant pour la combinaison, mitaines pour l'Explosif)
    const main = combi ? 0x2d3a40 : o.mitaines ? 0x171719 : peau, kk = Math.max(1, k * 0.8);
    mb([poignet[0], poignet[1] - 0.045, poignet[2] + 0.005], [0.075 * kk, 0.08, 0.03 * kk], null, main);
    for (let i = 0; i < 4; i++) {
      const x = poignet[0] - 0.027 * kk + i * 0.018 * kk, y0 = poignet[1] - 0.085;
      mc([x, y0, poignet[2] + 0.01], [x, y0 - 0.045, poignet[2] + 0.03], 0.0085 * kk, o.mitaines ? peau : main, 5);
      mc([x, y0 - 0.045, poignet[2] + 0.03], [x, y0 - 0.07, poignet[2] + 0.05], 0.0075 * kk, combi ? main : (o.griffesSang || 0x2a2320), 5);
    }
    mc([poignet[0] + cote * 0.04 * kk, poignet[1] - 0.04, poignet[2] + 0.015], [poignet[0] + cote * 0.045 * kk, poignet[1] - 0.08, poignet[2] + 0.04], 0.009 * kk, main, 5);
    return m;
  };
  // --- jambes
  const kj = (mus ? 1.3 : fin < 1 ? 0.84 : 1) * (o.gros ? 1.5 : 1), J = o.jambesLongues ? 1.05 : 1, pant = combi || pantalon;
  const jambe = (cote) => {
    const j = nouveau(), jc = (a, z, r, hex, seg = 12, rb) => cylindre(j, a, z, r, hex, seg, rb ?? r), js = (ce, r, hex) => sphere(j, ce, r, hex, false, 10, 6), jb = (ce, sz, r, hex) => boite(j, ce, sz, r || null, hex);
    jc([0, -0.02, 0], [0, -0.41 * J, 0.02], 0.085 * kj, pant, 12, 0.064 * kj);
    js([0, -0.15, 0.01], [0.082 * kj, 0.13, 0.082 * kj], pant);
    if (o.treillis) for (let i = 0; i < 4; i++) js([(h(i + 80 + cote) - 0.5) * 0.08, -0.08 - i * 0.12, 0.068 * kj], [0.035, 0.03, 0.02], i % 2 ? 0x77734b : 0x343b2e);
    else if (!combi) js([cote * 0.03, -0.22, 0.07 * kj], [0.04, 0.06, 0.015], crasse);
    const genouNu = defaut && cote > 0;
    if (o.genouilleres) js([0, -0.42 * J, 0.05 * kj], [0.06 * kj, 0.065, 0.045], o.genouilleres);
    else if (genouNu) {
      js([0, -0.42 * J, 0.04], [0.05, 0.055, 0.04], peau); js([0, -0.42 * J, 0.075], [0.02, 0.022, 0.008], plaie);
      for (let i = 0; i < 3; i++) jb([(h(i + 40) - 0.5) * 0.1, -0.37 * J - h(i + 41) * 0.03, 0.07], [0.04, 0.05, 0.01], [0, 0, h(i) * 2], pant);
    } else js([0, -0.42 * J, 0.03], [0.06 * kj, 0.06, 0.05 * kj], pant);
    jc([0, -0.43 * J, 0.02], [0, -0.7, 0.0], 0.06 * kj, pant, 12, 0.052 * kj);
    js([0, -0.52, -0.012], [0.056 * kj, 0.085, 0.056 * kj], pant);
    if (o.bottes || combi) {                                                       // bottes (ou bottes de la combinaison)
      const bc = combi ? 0x2d3438 : 0x34302c;
      jc([0, -0.6, 0], [0, -0.78, 0.01], 0.062 * kj, bc, 12, 0.058 * kj);
      js([0, -0.79, 0.055], [0.06 * kj, 0.045, 0.125], bc);
      jb([0, -0.825, 0.05], [0.12 * kj, 0.025, 0.25], null, 0x161514);
    } else if (o.piedsNus) {                                                       // pied nu sale
      jc([0, -0.7, 0], [0, -0.78, 0.01], 0.045 * kj, peau, 12);
      js([0, -0.795, 0.045], [0.045 * kj, 0.03, 0.1], peau);
      for (let i = -2; i <= 2; i++) js([i * 0.018, -0.8, 0.14 - Math.abs(i) * 0.008], [0.01, 0.011, 0.015], peau);
      js([0.01, -0.792, 0.02], [0.03, 0.012, 0.04], crasse);
    } else if (cote < 0 || !defaut) {                                               // chaussure usée
      jc([0, -0.7, 0], [0, -0.77, 0.01], 0.05 * kj, 0x3a2a20, 12);
      js([0, -0.785, 0.05], [0.052 * kj, 0.04, 0.115], 0x3a2a20);
      jb([0, -0.82, 0.045], [0.1 * kj, 0.022, 0.23], null, 0x1a1512);
    } else {                                                                       // chaussette trouée
      for (let i = 0; i < 3; i++) jb([(h(i + 50 + cote) - 0.5) * 0.09, -0.71, (h(i + 52) - 0.5) * 0.09], [0.035, 0.05, 0.01], [0, h(i + 53) * 3, 0], pant);
      jc([0, -0.7, 0], [0, -0.78, 0.01], 0.046, 0x6a6458, 12);
      js([0, -0.795, 0.045], [0.046, 0.032, 0.1], 0x6a6458);
      for (let i = -1; i <= 1; i++) js([i * 0.022, -0.8, 0.14], [0.012, 0.012, 0.016], peau);
    }
    return j;
  };
  const res = { corps, lueur, brasG: bras(-1), brasD: bras(1), jambeG: jambe(-1), jambeD: jambe(1) };
  if (lueurBras.pos.length) res.brasGL = lueurBras;
  return res;
}
export const piecesZombie = (o) => pieces(o);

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

// ---- lance-flammes et tireur d'élite : silhouette anatomique (formes arrondies), équipement réaliste ----
// Même repère et mêmes pièces que piecesSoldat (hanche à l'origine, +y haut, +z devant).
function piecesSoldatPro(o) {
  const t = o.tenue, LF = t === "lanceflammes", tir = o.pose !== "repos";
  const tissu = nouveau(), lueur = nouveau(), dur = nouveau();
  const C = LF
    ? { suit: 0x6e6852, suit2: 0x5d5846, pli: 0x4c4839, gilet: 0x4d4c3c, poche: 0x58563f, casque: 0x5c5c4a, gant: 0x5b4632, botte: 0x2c2925, capuche: 0x7a7258 }
    : { suit: 0x5a6440, suit2: 0x4b5337, pli: 0x40482f, gilet: 0x625d42, poche: 0x5a5639, casque: 0x60674a, gant: 0x3b3b31, botte: 0x3d3328, capuche: 0x5a6440 };
  const noir = 0x1e1f1f, gris = 0x3b3d3f, caoutchouc = 0x262728, verre = 0x26343c, sangle = 0x2f2f27, metal = 0x6e7173;
  // t* = tissu (texture de toile), h* = pièces dures (texture « dur »)
  const tb = (c, s, r, hex) => boite(tissu, c, s, r || null, hex), hb = (c, s, r, hex) => boite(dur, c, s, r || null, hex);
  const tc = (a, b, r, hex, seg = 12, rb) => cylindre(tissu, a, b, r, hex, seg, rb ?? r), hc = (a, b, r, hex, seg = 10, rb) => cylindre(dur, a, b, r, hex, seg, rb ?? r);
  const ts = (c, r, hex, demi, seg = 14, an = 8) => sphere(tissu, c, r, hex, demi, seg, an), hs = (c, r, hex, demi, seg = 14, an = 8) => sphere(dur, c, r, hex, demi, seg, an);
  const alea = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  const ghillie = [0x6b6a45, 0x55593a, 0x7d7150, 0x4a4f33, 0x8a7d58];
  const brin = (c, i, lg = 0.16, incl = 0) => tb(c, [0.022 + alea(i) * 0.015, lg * (0.7 + alea(i + 9) * 0.6), 0.008], [0.2 + incl + alea(i + 3) * 0.3, alea(i + 5) * 3, (alea(i + 7) - 0.5) * 0.6], ghillie[i % 5]);

  // --- bassin, ceinturon, torse en ellipsoïdes (silhouette arrondie)
  ts([0, 0.02, 0], [0.17, 0.11, 0.12], C.suit2);
  ts([0, 0.2, 0], [0.16, 0.13, 0.11], C.suit);
  ts([0, 0.4, -0.005], [0.19, 0.15, 0.12], C.suit);
  hb([0, 0.09, 0], [0.35, 0.055, 0.25], null, sangle); hb([0, 0.09, 0.128], [0.06, 0.045, 0.012], null, 0x8a8c86);
  for (const s of [-1, 1]) { hb([s * 0.17, 0.02, 0.06], [0.05, 0.12, 0.08], null, C.poche); hb([s * 0.12, 0.08, -0.11], [0.08, 0.08, 0.05], null, C.poche); } // poches de ceinturon
  // --- gilet porte-plaques : plaques bombées, ceinture abdominale, poches à rabat
  tb([0, 0.37, 0.105], [0.29, 0.3, 0.05], [-0.05, 0, 0], C.gilet); tb([0, 0.38, -0.11], [0.3, 0.32, 0.05], null, C.gilet);
  tb([0, 0.21, 0], [0.37, 0.12, 0.25], null, C.gilet);
  for (const s of [-1, 1]) tb([s * 0.11, 0.53, 0.0], [0.065, 0.04, 0.25], null, C.gilet); // épaulières du gilet
  for (let i = -1; i <= 1; i++) { tb([i * 0.085, 0.27, 0.14], [0.072, 0.12, 0.05], null, C.poche); tb([i * 0.085, 0.335, 0.148], [0.074, 0.03, 0.054], [0.15, 0, 0], C.pli); } // porte-chargeurs
  tb([0, 0.43, 0.137], [0.16, 0.08, 0.03], null, C.poche);                         // poche administrative
  for (let k = 0; k < 3; k++) hb([0, 0.37 + k * 0.03, 0.133], [0.26, 0.006, 0.006], null, sangle); // MOLLE
  hb([0.2, 0.34, -0.02], [0.05, 0.12, 0.06], null, gris); hc([0.205, 0.4, -0.04], [0.205, 0.62, -0.06], 0.004, noir, 4); // radio + antenne
  hb([-0.07, 0.47, 0.142], [0.04, 0.06, 0.02], null, noir); hc([-0.07, 0.5, 0.142], [-0.13, 0.56, 0.1], 0.006, noir, 4); // alternat radio
  // --- épaules, cou, tête
  for (const s of [-1, 1]) ts([s * 0.2, 0.5, 0], [0.078, 0.07, 0.078], C.suit);
  tc([0, 0.55, 0.005], [0, 0.63, 0.015], 0.052, LF ? C.capuche : C.suit2, 12, 0.048);
  ts([0, 0.715, 0.01], [0.088, 0.105, 0.098], LF ? C.capuche : 0x3a3d33);           // tête (cagoule)
  if (LF) ts([0, 0.65, -0.01], [0.115, 0.07, 0.11], C.capuche);                     // capuche ignifugée tombant sur les épaules
  // masque à gaz (oculaire panoramique, deux cartouches latérales, membrane phonique)
  hs([0, 0.695, 0.07], [0.072, 0.078, 0.05], caoutchouc);
  hb([0, 0.728, 0.112], [0.115, 0.048, 0.012], null, verre);
  hb([0, 0.728, 0.108], [0.128, 0.058, 0.01], null, noir);
  for (const s of [-1, 1]) { hc([s * 0.04, 0.672, 0.1], [s * 0.085, 0.655, 0.118], 0.033, 0x3a3c3a, 14); hc([s * 0.085, 0.655, 0.118], [s * 0.09, 0.653, 0.12], 0.028, noir, 14); }
  hc([0, 0.665, 0.11], [0, 0.66, 0.13], 0.022, noir, 12);
  if (LF) { // casque balistique, couvre-casque, support de lunettes, rails
    hs([0, 0.755, 0.005], [0.122, 0.1, 0.128], C.casque, true, 16, 8);
    hc([0, 0.74, 0.005], [0, 0.758, 0.005], 0.124, C.casque, 16, 0.122);
    hb([0, 0.81, 0.118], [0.05, 0.04, 0.02], null, noir);
    for (const s of [-1, 1]) hb([s * 0.12, 0.775, 0.0], [0.012, 0.03, 0.12], null, noir);
    hb([0, 0.843, -0.02], [0.03, 0.012, 0.06], null, noir);
    tb([0, 0.756, -0.125], [0.07, 0.05, 0.012], null, C.poche);                   // contrepoids
  } else { // chapeau de brousse couvert de toile de jute
    ts([0, 0.765, 0.01], [0.1, 0.075, 0.106], C.casque, true, 16, 7);
    tc([0, 0.765, 0.01], [0, 0.773, 0.01], 0.185, C.casque, 18, 0.18);
    tc([0, 0.78, 0.01], [0, 0.8, 0.01], 0.104, C.pli, 14);
    for (let i = 0; i < 14; i++) { const a = i * 0.45; brin([Math.cos(a) * 0.15, 0.73, 0.01 + Math.sin(a) * 0.15], i + 300, 0.11); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; brin([Math.cos(a) * 0.06, 0.82, 0.01 + Math.sin(a) * 0.06], i + 350, 0.08, -0.6); }
  }
  // --- dos
  if (LF) { // appareil : deux réservoirs de carburant, bouteille de gaz propulseur, détendeur, armature
    hb([0, 0.42, -0.165], [0.33, 0.04, 0.05], null, noir); hb([0, 0.12, -0.165], [0.33, 0.04, 0.05], null, noir);
    for (const s of [-1, 1]) {
      hb([s * 0.15, 0.27, -0.16], [0.03, 0.34, 0.04], null, noir);
      hc([s * 0.1, 0.0, -0.25], [s * 0.1, 0.5, -0.25], 0.088, 0x6a5426, 16);
      hs([s * 0.1, 0.5, -0.25], [0.088, 0.05, 0.088], 0x6a5426, true, 16, 6); hs([s * 0.1, 0.0, -0.25], [0.088, 0.04, 0.088], 0x6a5426, false, 16, 6);
      for (const yy of [0.07, 0.42]) hc([s * 0.1, yy, -0.25], [s * 0.1, yy + 0.02, -0.25], 0.091, noir, 16);
      hc([s * 0.1, 0.55, -0.25], [s * 0.1, 0.6, -0.25], 0.02, metal, 8); hb([s * 0.1, 0.61, -0.25], [0.06, 0.012, 0.012], null, 0xb3221e); // robinets
      tb([s * 0.1, 0.25, -0.339], [0.1, 0.12, 0.004], null, 0xd8731c);
    }
    hc([0, 0.05, -0.36], [0, 0.42, -0.36], 0.055, 0xa8a49a, 14); hs([0, 0.42, -0.36], [0.055, 0.04, 0.055], 0xa8a49a, true, 14, 5);
    hc([0, 0.48, -0.36], [0, 0.5, -0.36], 0.03, metal, 10); hs([0.035, 0.52, -0.34], [0.022, 0.022, 0.012], 0xe9e4d8); // détendeur + manomètre
    hc([-0.1, 0.6, -0.25], [0.1, 0.6, -0.25], 0.012, metal, 6);
  } else { // sac à dos compact, fourreau de fusil, couverture ghillie sur les épaules et le dos
    tb([0, 0.36, -0.18], [0.3, 0.32, 0.14], null, 0x4d4636); tb([0, 0.33, -0.255], [0.22, 0.18, 0.03], null, 0x443d2f);
    tc([-0.14, 0.62, -0.19], [0.14, 0.62, -0.19], 0.045, 0x55553a, 12);
    for (let i = 0; i < 46; i++) { const x = -0.2 + alea(i) * 0.4, y = 0.25 + alea(i + 50) * 0.38; brin([x, y, -0.27 - alea(i + 90) * 0.02], i, 0.2, 0.1); }
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) brin([s * (0.13 + alea(i + 200) * 0.12), 0.5 + alea(i + 220) * 0.08, -0.1 + alea(i + 240) * 0.2], i + 260 + (s > 0 ? 40 : 0), 0.14);
  }
  // --- bras (épaule -> coude -> main) : manches arrondies, coudière, gant
  const bras = (s, coude, main) => {
    const ep = [s * 0.21, 0.5, 0.0];
    tc(ep, coude, 0.057, C.suit, 12, 0.047); ts(coude, [0.05, 0.05, 0.05], C.suit);
    hs([coude[0] + s * 0.012, coude[1], coude[2] - 0.02], [0.04, 0.045, 0.035], LF ? C.pli : noir);
    tc(coude, main, 0.047, C.suit, 12, 0.036);
    const poignet = [coude[0] + (main[0] - coude[0]) * 0.86, coude[1] + (main[1] - coude[1]) * 0.86, coude[2] + (main[2] - coude[2]) * 0.86];
    tc(poignet, main, 0.04, C.pli, 12, 0.036);                                      // revers de manche
    hs(main, [0.036, 0.05, 0.048], LF ? C.gant : C.gant, false, 10, 6);               // gant (manchette longue pour le lance-flammes)
    if (LF) hc(poignet, [poignet[0] + (poignet[0] - coude[0]) * -0.25, poignet[1] + (poignet[1] - coude[1]) * -0.25, poignet[2] + (poignet[2] - coude[2]) * -0.25], 0.05, C.gant, 12, 0.044);
  };
  const tourne = (v, rx, ry) => { const y1 = v[1] * Math.cos(rx) - v[2] * Math.sin(rx), z1 = v[1] * Math.sin(rx) + v[2] * Math.cos(rx); return [v[0] * Math.cos(ry) + z1 * Math.sin(ry), y1, -v[0] * Math.sin(ry) + z1 * Math.cos(ry)]; };
  const place = (P, v, rx, ry) => { const q = tourne(v, rx, ry); return [P[0] + q[0], P[1] + q[1], P[2] + q[2]]; };
  const lance = (P, rx, ry) => { // P = poignée arrière ; lance de 0,95 m
    const pc = (a, b, r, hex, seg = 10, rb) => hc(place(P, a, rx, ry), place(P, b, rx, ry), r, hex, seg, rb);
    const pb = (v, sz, hex, rxp = 0) => hb(place(P, v, rx, ry), sz, [rx + rxp, ry, 0], hex);
    pb([0, -0.06, 0.0], [0.032, 0.1, 0.04], noir, 0.25);                          // poignée arrière + détente
    pb([0, -0.035, 0.03], [0.008, 0.03, 0.02], metal, 0.4);
    pc([0, 0.0, -0.09], [0, 0.0, 0.22], 0.034, 0x4a4a42, 12);                       // corps de vanne
    pc([0, 0.0, -0.11], [0, 0.0, -0.09], 0.04, noir, 12);
    pb([0, 0.045, 0.06], [0.03, 0.03, 0.08], metal);                                // levier de soupape
    pb([0, -0.065, 0.3], [0.032, 0.11, 0.04], noir, 0.15);                         // poignée avant
    pc([0, 0.0, 0.22], [0, 0.0, 0.86], 0.019, 0x8e908e, 10);                       // tube
    for (const zz of [0.4, 0.62]) pc([0, 0.0, zz], [0, 0.0, zz + 0.03], 0.026, noir, 10); // colliers
    pc([0, -0.045, 0.55], [0, -0.045, 0.86], 0.014, 0x7a5a22, 8);                  // cylindre d'allumage
    pc([0, 0.0, 0.86], [0, 0.0, 0.95], 0.03, noir, 12, 0.026);                     // buse
    pc([0, -0.045, 0.86], [0, -0.045, 0.9], 0.017, noir, 8);
    boite(lueur, place(P, [0, -0.045, 0.925], rx, ry), [0.026, 0.026, 0.04], [rx, ry, 0], 0xff9a30); // flamme pilote
    boite(lueur, place(P, [0, -0.045, 0.955], rx, ry), [0.016, 0.016, 0.03], [rx, ry, 0], 0xffd060);
    return { mainD: place(P, [0, -0.03, 0.0], rx, ry), mainG: place(P, [0, -0.03, 0.3], rx, ry), arriere: place(P, [0, 0.0, -0.11], rx, ry) };
  };
  const precision = (P, rx, ry) => { // P = poignée pistolet ; fusil à verrou, canon lourd, silencieux, lunette
    const pc = (a, b, r, hex, seg = 10, rb) => hc(place(P, a, rx, ry), place(P, b, rx, ry), r, hex, seg, rb);
    const pb = (v, sz, hex, rxp = 0) => hb(place(P, v, rx, ry), sz, [rx + rxp, ry, 0], hex);
    const crosse = 0x8a7a55;
    pb([0, -0.05, -0.005], [0.03, 0.09, 0.04], crosse, 0.35);                     // poignée pistolet
    pb([0, 0.0, -0.2], [0.04, 0.08, 0.22], crosse); pb([0, -0.035, -0.29], [0.038, 0.12, 0.05], crosse); // crosse + talon
    pb([0, 0.058, -0.16], [0.036, 0.03, 0.14], crosse);                           // appui-joue
    pb([0, 0.0, -0.315], [0.042, 0.14, 0.02], noir);                              // plaque de couche
    pb([0, 0.0, 0.17], [0.05, 0.06, 0.34], crosse);                               // fût
    pc([0, 0.03, -0.03], [0, 0.03, 0.18], 0.022, noir, 12);                        // boîtier de culasse
    pb([0.035, 0.035, 0.02], [0.05, 0.012, 0.012], noir); hs(place(P, [0.06, 0.035, 0.02], rx, ry), [0.012, 0.012, 0.012], noir); // levier de culasse
    pb([0, -0.035, 0.07], [0.03, 0.05, 0.06], noir);                              // chargeur
    pc([0, 0.03, 0.18], [0, 0.03, 0.72], 0.017, noir, 10, 0.013);                  // canon lourd
    pc([0, 0.03, 0.72], [0, 0.03, 0.93], 0.024, 0x2c2e2c, 12);                     // silencieux
    pc([0, 0.105, -0.07], [0, 0.105, 0.24], 0.016, noir, 12);                      // lunette
    pc([0, 0.105, 0.2], [0, 0.105, 0.29], 0.026, noir, 12, 0.028);                 // objectif
    pc([0, 0.105, -0.1], [0, 0.105, -0.06], 0.022, noir, 12);                      // oculaire
    boite(dur, place(P, [0, 0.105, 0.293], rx, ry), [0.04, 0.04, 0.004], [rx, ry, 0], 0x3a5560);
    pc([0, 0.135, 0.08], [0, 0.135, 0.11], 0.012, noir, 8); pc([0.03, 0.105, 0.095], [0.05, 0.105, 0.095], 0.012, noir, 8); // tourelles
    for (const zz of [0.0, 0.16]) pb([0, 0.072, zz], [0.024, 0.045, 0.024], noir);
    for (const s of [-1, 1]) pc([s * 0.012, -0.02, 0.32], [s * 0.016, -0.02, 0.52], 0.006, noir, 6); // bipied replié
    pb([0, -0.02, 0.32], [0.035, 0.02, 0.03], noir);
    return { mainD: place(P, [0, -0.02, 0.0], rx, ry), mainG: place(P, [0, -0.01, 0.24], rx, ry) };
  };
  if (LF) {
    const m = tir ? lance([0.09, 0.22, 0.24], -0.05, 0.04) : lance([0.12, 0.12, 0.16], 0.8, -0.3);
    bras(1, tir ? [0.25, 0.3, 0.1] : [0.27, 0.27, 0.04], m.mainD);
    bras(-1, tir ? [-0.18, 0.3, 0.27] : [-0.22, 0.3, 0.14], m.mainG);
    const pts = [m.arriere, [0.2, 0.06, -0.02], [0.19, -0.02, -0.2], [0.08, 0.0, -0.3]];     // flexible armé
    for (let i = 0; i < pts.length - 1; i++) hc(pts[i], pts[i + 1], 0.019, noir, 8);
    for (let i = 0; i < pts.length - 1; i++) for (let k = 1; k < 4; k++) { const u = k / 4, p = [0, 1, 2].map(j => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * u); hs(p, [0.023, 0.023, 0.023], 0x2a2b2c, false, 8, 4); }
  } else {
    const m = tir ? precision([0.06, 0.44, 0.2], 0, 0) : precision([0.06, 0.2, 0.17], 1.0, -0.42);
    bras(1, tir ? [0.24, 0.38, 0.1] : [0.25, 0.28, 0.03], m.mainD);
    bras(-1, tir ? [-0.17, 0.39, 0.3] : [-0.2, 0.31, 0.12], m.mainG);
    hb([-0.19, 0.06, 0.1], [0.05, 0.13, 0.08], null, noir);                       // pistolet de cuisse
    hb([0.15, 0.19, 0.13], [0.06, 0.09, 0.045], null, C.poche); hb([0.15, 0.24, 0.155], [0.04, 0.02, 0.01], null, verre); // télémètre
  }
  // --- jambes : cuisse galbée, genouillère, mollet, rangers
  const jambe = (cote) => {
    const j = nouveau(), jd = (c, s, r, hex) => boite(j, c, s, r || null, hex);
    cylindre(j, [0, -0.02, 0.0], [0, -0.4, 0.02], 0.088, C.suit, 12, 0.062);
    sphere(j, [0, -0.15, 0.01], [0.085, 0.13, 0.085], C.suit, false, 12, 6);       // quadriceps
    jd([cote * 0.075, -0.22, 0.02], [0.04, 0.13, 0.11], null, C.poche); jd([cote * 0.077, -0.16, 0.02], [0.042, 0.03, 0.115], null, C.pli); // poche cargo + rabat
    sphere(j, [0, -0.42, 0.055], [0.062, 0.068, 0.045], LF ? C.pli : 0x3a3a32, false, 12, 6);  // genouillère
    cylindre(j, [0, -0.43, 0.015], [0, -0.69, 0.0], 0.06, C.suit, 12, 0.048);
    sphere(j, [0, -0.52, -0.012], [0.058, 0.09, 0.058], C.suit, false, 12, 6);     // mollet
    cylindre(j, [0, -0.66, 0.0], [0, -0.69, 0.0], 0.06, C.pli, 12);                // bas de pantalon rentré
    cylindre(j, [0, -0.68, 0.0], [0, -0.79, 0.01], 0.055, C.botte, 12, 0.058);      // tige de ranger
    sphere(j, [0, -0.795, 0.05], [0.058, 0.042, 0.12], C.botte, false, 12, 6);     // pied
    jd([0, -0.83, 0.045], [0.115, 0.03, 0.25], null, 0x161514);                    // semelle crantée
    for (let i = 0; i < 4; i++) jd([0, -0.69 - i * 0.025, 0.054], [0.06, 0.006, 0.01], null, 0x8a8478); // lacets
    if (!LF) for (let i = 0; i < 6; i++) { const a = alea(i + 400 + cote * 7) * 6.28; jd([Math.cos(a) * 0.08, -0.08 - alea(i + 420) * 0.2, Math.sin(a) * 0.08], [0.02, 0.15, 0.006], [0.2, a, 0], ghillie[i % 5]); }
    return j;
  };
  return { corps: tissu, lueur, dur, brasG: null, brasD: null, jambeG: jambe(-1), jambeD: jambe(1) };
}

// ---- soldats en tenue anti-infection (d'après les images de référence de Mickael) ----
// o.tenue : "infirmier", "emeute", "brancardier", "lanceflammes", "tireur". Repère : hanche à l'origine, +y haut, +z devant.
// Le haut du corps du soldat pivote d'un bloc pour viser : bras et arme sont figés en position de tir.
function piecesSoldat(o) {
  if (o.tenue === "lanceflammes" || o.tenue === "tireur") return piecesSoldatPro(o);
  const t = o.tenue, tissu = nouveau(), lueur = nouveau(), dur = nouveau();
  // pièces rigides (casque, masque, armes, bouclier, gants, bottes) -> texture « dur », le reste -> tissu
  const DUR = new Set([0x232425, 0x3b3d3f, 0x2e2f30, 0x2f3031, 0x66686a, 0x67696a, 0x6e7173, 0x9fb0b8, 0x878d91, 0xaab6bc, 0x2c2925, 0x161514, 0x8e908e, 0x2f3133, 0x55585a, 0x7a5a22, 0x5d4a1f, 0xb8b2a2, 0x1e1f1f, 0x463c2c]);
  const choisir = (hex) => (DUR.has(hex) || hex === C.casque) ? dur : tissu;
  const bx = (c, sz, r, hex) => boite(choisir(hex), c, sz, r, hex);
  const cy = (a, b, r, hex, seg, rb) => cylindre(choisir(hex), a, b, r, hex, seg, rb);
  const sp = (c, r, hex, demi, seg, an) => sphere(choisir(hex), c, r, hex, demi, seg, an);
  const C = {
    infirmier:   { suit: 0xc9c2ae, suit2: 0xb2ab98, gilet: 0x535e38, poche: 0x4a5532, casque: 0xcfc8b6, bande: 0xd8731c, genou: 0x535e38, manche: 0xc9c2ae },
    emeute:      { suit: 0x4c5634, suit2: 0x3b412f, gilet: 0x56613c, poche: 0x4a5532, casque: 0x525d37, bande: 0xd8731c, genou: 0x67696a, manche: 0x4c5634 },
    brancardier: { suit: 0xdedbd2, suit2: 0xcac6bc, gilet: 0x34372f, poche: 0x3c3f36, casque: 0xe2ded6, bande: 0xd8731c, genou: 0xd8731c, manche: 0xd8731c },
    // combinaison ignifugée brun-sable noircie, cagoule ignifugée, réservoirs dans le dos
    lanceflammes: { suit: 0x6a5f4a, suit2: 0x544b3a, gilet: 0x3e3a30, poche: 0x4a4436, casque: 0x4d4637, bande: 0xd8731c, genou: 0x3e3a30, manche: 0x6a5f4a },
    // camouflage bois, chapeau de brousse, bandes de toile « ghillie »
    tireur:      { suit: 0x55603d, suit2: 0x464f33, gilet: 0x4a5133, poche: 0x434a30, casque: 0x5b6440, bande: 0x8a7a4a, genou: 0x434a30, manche: 0x55603d },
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
  if (t === "tireur") {                                                                 // chapeau de brousse + bandes de toile
    sp([0, 0.8, 0.015], [0.125, 0.1, 0.13], C.casque, true);
    cy([0, 0.8, 0.015], [0, 0.815, 0.015], 0.22, C.casque, 14, 0.23);                   // large bord
    cy([0, 0.83, 0.015], [0, 0.855, 0.015], 0.128, C.suit2, 12);                        // bandeau
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.2; B([Math.cos(a) * r, 0.77, 0.015 + Math.sin(a) * r], [0.03, 0.09, 0.012], i % 2 ? 0x6b6a45 : 0x4f5434, [0.15, -a, 0]); }
    for (const s of [-1, 1]) bx([s * 0.05, 0.775, 0.12], [0.075, 0.045, 0.02], [0, s * 0.3, 0], 0x1e1f1f); // lunettes de tir
  } else {
  sp([0, 0.79, 0.015], [0.145, 0.13, 0.15], C.casque, true);                // casque (dôme)
  cy([0, 0.785, 0.015], [0, 0.805, 0.015], 0.15, C.casque, 12, 0.152);   // bord du casque
  B([0, 0.915, 0.02], [0.045, 0.03, 0.22], C.bande);                                   // bande orange
  for (const s of [-1, 1]) { B([s * 0.15, 0.79, 0.01], [0.03, 0.07, 0.08], noir); B([s * 0.13, 0.73, 0.04], [0.02, 0.08, 0.015], sangle, [0, 0, s * 0.2]); } // fixations + jugulaire
  B([0, 0.875, 0.13], [0.14, 0.03, 0.03], gris);                                       // support de visière
  const verre = t === "lanceflammes" ? 0xc8a040 : 0xf0a020;                            // visière dorée anti-chaleur
  for (const [x, ry] of [[-0.085, -0.5], [0, 0], [0.085, 0.5]]) boite(lueur, [x, 0.79, 0.135 - Math.abs(x) * 0.4], [0.1, 0.1, 0.016], [0, ry, 0], verre); // visière courbe (lunettes)
  for (const [x, ry] of [[-0.085, -0.5], [0, 0], [0.085, 0.5]]) bx([x, 0.79, 0.128 - Math.abs(x) * 0.4], [0.115, 0.118, 0.012], [0, ry, 0], 0x2a2b2c); // monture
  if (t === "lanceflammes") for (const s of [-1, 1]) B([s * 0.12, 0.66, -0.02], [0.08, 0.16, 0.2], C.suit2, [0, 0, s * 0.25]); // couvre-nuque ignifugé
  }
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
  } else if (t === "lanceflammes") {                                                    // deux réservoirs + bouteille de gaz propulseur
    B([0, 0.38, -0.18], [0.36, 0.06, 0.1], noir); B([0, 0.12, -0.18], [0.36, 0.05, 0.1], noir); // armature
    for (const s of [-1, 1]) {
      cy([s * 0.105, -0.02, -0.27], [s * 0.105, 0.56, -0.27], 0.095, 0x7a5a22, 12);
      sp([s * 0.105, 0.56, -0.27], [0.095, 0.05, 0.095], 0x7a5a22, true);
      cy([s * 0.105, 0.6, -0.27], [s * 0.105, 0.66, -0.27], 0.025, 0xb8b2a2, 6);       // vanne
      for (const yy of [0.08, 0.4]) cy([s * 0.105, yy, -0.27], [s * 0.105, yy + 0.025, -0.27], 0.098, noir, 12);
    }
    cy([0, 0.0, -0.34], [0, 0.42, -0.34], 0.055, 0xb8b2a2, 10);                        // bouteille d'azote
    sp([0, 0.42, -0.34], [0.055, 0.035, 0.055], 0xb8b2a2, true);
    B([0.11, 0.3, -0.375], [0.1, 0.1, 0.006], 0xd8731c); B([-0.11, 0.3, -0.375], [0.1, 0.1, 0.006], 0xd8731c); // étiquettes « inflammable »
  } else if (t === "tireur") {                                                           // sac à dos + bandes ghillie
    B([0, 0.38, -0.19], [0.32, 0.38, 0.15], 0x463c2c); B([0, 0.6, -0.19], [0.3, 0.07, 0.15], 0x3a3226);
    cy([-0.15, 0.62, -0.19], [0.15, 0.62, -0.19], 0.05, 0x5a5a3a, 8);                  // tapis de sol roulé
    for (let i = 0; i < 16; i++) { const x = -0.2 + (i % 8) * 0.057, y = 0.62 - Math.floor(i / 8) * 0.2; B([x, y - 0.1, -0.28], [0.035, 0.2 + (i % 3) * 0.05, 0.01], [0x6b6a45, 0x4f5434, 0x7a6d48][i % 3], [0.15, 0, (i % 5 - 2) * 0.08]); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B([s * (0.2 + i * 0.02), 0.56, -0.06 + i * 0.05], [0.03, 0.14, 0.01], [0x6b6a45, 0x4f5434, 0x7a6d48][i % 3], [0.2, 0, s * 0.4]);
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
  // lance-flammes : lance tenue à deux mains, flamme pilote au bout, tuyau vers les réservoirs
  const lance = (P, rx, ry) => {
    const pb = (v, sz, hex, rxp = 0) => bx(place(P, v, rx, ry), sz, [rx + rxp, ry, 0], hex);
    pb([0, 0, 0.12], [0.06, 0.07, 0.3], noir);                                       // corps de la lance
    cy(place(P, [0, 0.0, 0.27], rx, ry), place(P, [0, 0.0, 0.62], rx, ry), 0.022, 0x8e908e, 8); // tube
    cy(place(P, [0, 0.0, 0.62], rx, ry), place(P, [0, 0.0, 0.7], rx, ry), 0.034, noir, 8);      // buse
    cy(place(P, [0, -0.04, 0.3], rx, ry), place(P, [0, -0.04, 0.6], rx, ry), 0.012, 0x7a5a22, 6); // conduite d'allumage
    sp(place(P, [0, -0.04, 0.66], rx, ry), [0.022, 0.022, 0.022], 0xff8020);          // flamme pilote (lueur ci-dessous)
    boite(lueur, place(P, [0, -0.04, 0.68], rx, ry), [0.03, 0.03, 0.05], [rx, ry, 0], 0xffa030);
    pb([0, -0.07, 0.0], [0.035, 0.09, 0.035], noir, 0.3);                            // poignée arrière
    pb([0, -0.07, 0.24], [0.035, 0.09, 0.035], noir, 0.3);                           // poignée avant
    pb([0, 0.05, 0.2], [0.02, 0.03, 0.12], 0xd8731c);
    return { mainD: place(P, [0, -0.02, 0.0], rx, ry), mainG: place(P, [0, -0.02, 0.24], rx, ry), arriere: place(P, [0, -0.02, -0.05], rx, ry) };
  };
  // fusil de précision : long canon, lunette, bipied replié
  const precision = (P, rx, ry) => {
    const pb = (v, sz, hex, rxp = 0) => bx(place(P, v, rx, ry), sz, [rx + rxp, ry, 0], hex);
    pb([0, -0.01, -0.13], [0.045, 0.11, 0.2], 0x463c2c);                            // crosse
    pb([0, 0.02, 0.1], [0.055, 0.08, 0.28], 0x463c2c);                              // fût
    pb([0, 0.03, 0.34], [0.05, 0.06, 0.22], 0x1e1f1f);
    cy(place(P, [0, 0.035, 0.42], rx, ry), place(P, [0, 0.035, 0.95], rx, ry), 0.012, 0x1e1f1f, 6); // canon
    cy(place(P, [0, 0.035, 0.92], rx, ry), place(P, [0, 0.035, 1.0], rx, ry), 0.02, 0x1e1f1f, 6);   // frein de bouche
    cy(place(P, [0, 0.12, -0.02], rx, ry), place(P, [0, 0.12, 0.3], rx, ry), 0.022, 0x1e1f1f, 8);   // lunette
    cy(place(P, [0, 0.12, 0.26], rx, ry), place(P, [0, 0.12, 0.34], rx, ry), 0.03, 0x1e1f1f, 8);
    cy(place(P, [0, 0.12, -0.04], rx, ry), place(P, [0, 0.12, 0.02], rx, ry), 0.027, 0x1e1f1f, 8);
    for (const zz of [0.04, 0.22]) pb([0, 0.085, zz], [0.025, 0.04, 0.025], 0x1e1f1f);
    for (const s of [-1, 1]) pb([s * 0.02, -0.03, 0.5], [0.012, 0.012, 0.16], 0x1e1f1f); // bipied replié
    pb([0, -0.06, 0.06], [0.04, 0.06, 0.05], 0x1e1f1f);                             // chargeur
    pb([0, -0.07, -0.02], [0.035, 0.08, 0.035], 0x463c2c, 0.3);                     // poignée
    return { mainD: place(P, [0, -0.02, -0.01], rx, ry), mainG: place(P, [0, 0.0, 0.25], rx, ry) };
  };
  if (t === "lanceflammes") {
    const m = tir ? lance([0.08, 0.24, 0.22], -0.08, 0) : lance([0.1, 0.12, 0.16], 0.75, -0.35);
    bras(1, tir ? [0.24, 0.3, 0.12] : [0.27, 0.25, 0.05], m.mainD);
    bras(-1, tir ? [-0.2, 0.3, 0.24] : [-0.22, 0.28, 0.14], m.mainG);
    // tuyau : de la lance jusqu'en bas des réservoirs, en passant sous le bras droit
    const pts = [m.arriere, [0.22, 0.08, 0.02], [0.2, 0.0, -0.2], [0.1, -0.02, -0.27]];
    for (let i = 0; i < pts.length - 1; i++) cy(pts[i], pts[i + 1], 0.02, 0x232425, 6);
  } else if (t === "tireur") {
    const m = tir ? precision([0.03, 0.4, 0.22], 0, 0) : precision([0.05, 0.22, 0.18], 0.95, -0.4);
    bras(1, tir ? [0.21, 0.36, 0.13] : [0.24, 0.27, 0.04], m.mainD);
    bras(-1, tir ? [-0.19, 0.38, 0.3] : [-0.2, 0.31, 0.12], m.mainG);
  } else if (t === "emeute") {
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
  try { refObj.traverse(o => { if (!ref && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; }); } catch (_) {}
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
  try { refObj.traverse(o => { if (!ref && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; }); } catch (_) {}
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
  const matTissu = materiauTexture(mat, (opts.tenue === "emeute" || opts.tenue === "tireur") ? "camo" : "tissu", u.mesh || b.upper);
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
  const ep = opts.realiste ? epauleRealiste(opts) : 0.3 * (opts.large || 1) * (opts.maigre ? 0.78 : 1), hy = opts.realiste ? 0.5 : 0.54;
  z.brasG.position.set(-ep, hy, 0.02);
  z.brasD.position.set(ep, hy, 0.02);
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

// ---- faisceau de projecteur : cône lumineux (axe +z, longueur 1, rayon final 1) + tache au sol ----
const refMaillage = (refObj) => {
  let ref = null;
  try { refObj.traverse(o => { if (!ref && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; }); } catch (_) {}
  return ref;
};
const matLumineux = (ref, couleur, opacite) => {
  const m = ref.material.clone();
  if (m.map) m.map = null;
  m.vertexColors = false;
  if (m.color) m.color.setHex(0x000000);
  if (m.emissive) m.emissive.setHex(couleur);
  m.transparent = true; m.opacity = opacite; m.depthWrite = false; m.blending = 2; m.side = 2; m.fog = false;
  m.needsUpdate = true;
  return m;
};
export function creerFaisceau(refObj) {
  const ref = refMaillage(refObj); if (!ref) return null;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor;
  let geo = cache.get("faisceau");
  if (!geo) {
    const c = nouveau(); cylindre(c, [0, 0, 0], [0, 0, 1], 0.06, 0xffffff, 18, 1);
    const t = nouveau(); cylindre(t, [0, 0, 0], [0, 0.03, 0], 1, 0xffffff, 24, 1);
    geo = { cone: geometrie(G, A, c), tache: geometrie(G, A, t) }; cache.set("faisceau", geo);
  }
  const cone = new Mesh(geo.cone, matLumineux(ref, 0xfff0c4, 0.13));
  const tache = new Mesh(geo.tache, matLumineux(ref, 0xfff4d0, 0.3));
  for (const m of [cone, tache]) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = 6; m.frustumCulled = false; }
  return { cone, tache };
}
// ---- câble (tige fine, axe +y, longueur 1) ----
export function creerCable(refObj) {
  const ref = refMaillage(refObj); if (!ref) return null;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor;
  let geo = cache.get("cable");
  if (!geo) { const c = nouveau(); cylindre(c, [0, 0, 0], [0, 1, 0], 0.025, 0x1e1f1f, 6); geo = geometrie(G, A, c); cache.set("cable", geo); }
  const m = ref.material.clone(); if (m.map) m.map = null; if (m.color) m.color.setHex(0xffffff); m.needsUpdate = true;
  const cable = new Mesh(geo, m); cable.castShadow = false; cable.frustumCulled = false;
  return cable;
}

// ============ MODÈLES « JUNGLE JIM » (0.36) ============
// « Super Low-poly Stylized Zombies (animated) » par Jungle Jim, CC BY 4.0 :
// https://sketchfab.com/3d-models/super-low-poly-stylized-zombies-animated-6c112bed707b4444864b606299f8b85a
// Les 13 zombies ont été découpés hors ligne en corps / bras / jambes (bras pendants, avant = +z,
// 1,75 m) pour être animés par le squelette simplifié du jeu comme les autres modèles du mod.
const b64 = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
export async function chargerJJ(base) {
  const r = await fetch(new URL("modeles/jj/zombies.json", base).href);
  if (!r.ok) throw new Error("modèles JJ : " + r.status);
  const d = await r.json();
  const zombies = await Promise.all(d.zombies.map(async (z) => {
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = new URL("modeles/jj/" + z.tex, base).href;
    await img.decode().catch(() => {});
    const parties = {};
    for (const [k, p] of Object.entries(z.parties)) {
      const n8 = new Int8Array(b64(p.nor)), nor = new Float32Array(n8.length);
      for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
      parties[k] = { pos: new Float32Array(b64(p.pos)), nor, uv: new Float32Array(b64(p.uv)), idx: new Uint16Array(b64(p.idx)), pivot: p.pivot };
    }
    return { nom: z.nom, img, parties, cache: null };
  }));
  return { credit: d.credit, zombies };
}
export function installerModeleJJ(e, Z, Texture) {
  const b = e.body;
  if (!b || !b.upper || !b.legL || !b.legR || !Z || !Texture) return false;
  const ref = b.upper.children.find(o => o.isMesh && o.geometry && o.material) || b.upper.children[0];
  if (!ref || !ref.geometry || !ref.material) return false;
  const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor;
  const up = b.upper.position, lL = b.legL.position, lR = b.legR.position;
  const cle = [up.x, up.y, up.z, lL.x, lL.y, lL.z, lR.x, lR.y, lR.z].map(v => v.toFixed(3)).join(",");
  if (!Z.cache || Z.cache.cle !== cle) {
    const geo = (p, dx, dy, dz) => {
      const pos = new Float32Array(p.pos.length);
      for (let i = 0; i < pos.length; i += 3) { pos[i] = p.pos[i] - dx; pos[i + 1] = p.pos[i + 1] - dy; pos[i + 2] = p.pos[i + 2] - dz; }
      const g = new G();
      g.setAttribute("position", new A(pos, 3)); g.setAttribute("normal", new A(p.nor, 3)); g.setAttribute("uv", new A(p.uv, 2));
      g.setIndex(new A(p.idx, 1)); g.computeBoundingSphere?.(); g.computeBoundingBox?.();
      return g;
    };
    const P = Z.parties;
    const tex = new Texture(Z.img); tex.flipY = false; tex.colorSpace = "srgb"; tex.needsUpdate = true;
    const base = Array.isArray(ref.material) ? ref.material[0] : ref.material;
    const mat = base.clone(); mat.vertexColors = false; mat.map = tex; if (mat.color) mat.color.setHex(0xffffff); if (mat.emissive) mat.emissive.setHex(0x000000); mat.needsUpdate = true;
    Z.cache = { cle, mat,
      corps: geo(P.corps, up.x, up.y, up.z),
      jambeG: geo(P.jambeG, lL.x, lL.y, lL.z), jambeD: geo(P.jambeD, lR.x, lR.y, lR.z),
      brasG: geo(P.brasG, 0, 0, 0), brasD: geo(P.brasD, 0, 0, 0),
      pivG: P.brasG.pivot, pivD: P.brasD.pivot };
  }
  const C = Z.cache;
  const mk = (g) => { const m = new Mesh(g, C.mat); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = true; return m; };
  const z = { corps: mk(C.corps), lueur: null, brasG: mk(C.brasG), brasD: mk(C.brasD), jambeG: mk(C.jambeG), jambeD: mk(C.jambeD) };
  const nouveaux = new Set(Object.values(z).filter(Boolean));
  const racine = e.mesh || b.upper;
  if (typeof racine.traverse === "function") racine.traverse(o => { if (o.isMesh && !nouveaux.has(o)) o.visible = false; });
  b.upper.add(z.corps);
  z.brasG.position.set(C.pivG[0] - up.x, C.pivG[1] - up.y, C.pivG[2] - up.z);
  z.brasD.position.set(C.pivD[0] - up.x, C.pivD[1] - up.y, C.pivD[2] - up.z);
  b.upper.add(z.brasG); b.upper.add(z.brasD);
  b.legL.add(z.jambeG); b.legR.add(z.jambeD);
  z.jj = Z.nom;
  e._zm = z;
  return true;
}

// ============ MODÈLES ANIMÉS « POLYART ZOMBIES » (0.37) ============
// « Polyart Zombies with Animations Free Pack » par Denys Almaral (licence Sketchfab Standard) :
// https://sketchfab.com/3d-models/polyart-zombies-with-animations-free-pack-d9bcfdd88f5348549bc947226af7c314
// 10 zombies à squelette (biped 3ds Max), convertis hors ligne : tournés vers +z, 1,75 m. Les animations
// (2 marches, repos, attaque) sont partagées entre tous les zombies par le nom des os.
const f32 = (s) => new Float32Array(b64(s)), u8 = (s) => new Uint8Array(b64(s)), u16 = (s) => new Uint16Array(b64(s)), i16 = (s) => new Int16Array(b64(s));
export async function chargerPA(base) {
  const r = await fetch(new URL("modeles/pa/zombies.json", base).href);
  if (!r.ok) throw new Error("modèles Polyart : " + r.status);
  const d = await r.json();
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = new URL("modeles/pa/" + d.tex, base).href;
  await img.decode().catch(() => {});
  const clips = {};
  for (const [nom, c] of Object.entries(d.clips)) {
    const tra = {}; for (const [k, v] of Object.entries(c.tra || {})) tra[k] = f32(v);
    clips[nom] = { nom, fps: c.fps, n: c.n, os: c.os, rot: i16(c.rot), tra, ref: c.ref || {}, vitesse: c.vitesse || 1 };
  }
  const zombies = d.zombies.map(z => {
    const n8 = new Int8Array(b64(z.nor)), nor = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
    const w8 = u8(z.jw), jw = new Float32Array(w8.length); for (let i = 0; i < w8.length; i++) jw[i] = w8[i] / 255;
    return { nom: z.nom, os: z.os, pos: f32(z.pos), nor, uv: f32(z.uv), ji: Uint16Array.from(u8(z.ji)), jw, idx: u16(z.idx), geo: null, cartes: {} };
  });
  return { credit: d.credit, img, clips, zombies, mat: null };
}
// matière commune des marcheurs Polyart
export function materiauPA(e, PA, Texture) {
  if (PA.mat) return PA.mat;
  const b = e.body, ref = b.upper.children.find(o => o.isMesh && o.geometry && o.material) || b.upper.children[0]; if (!ref?.material) return null;
  const tex = new Texture(PA.img); tex.flipY = false; tex.colorSpace = "srgb"; tex.needsUpdate = true;
  const m = (Array.isArray(ref.material) ? ref.material[0] : ref.material).clone(); m.vertexColors = false; m.map = tex; if (m.color) m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(0x000000); m.needsUpdate = true;
  return (PA.mat = m);
}
// outils = { SkinnedMesh, Skeleton, Texture } (classes du moteur du jeu)
export function installerModelePA(e, Z, PA, outils) {
  const b = e.body, racine = e.mesh;
  if (!b || !b.upper || !racine || !Z || !outils?.SkinnedMesh || !outils?.Skeleton || !outils?.Texture) return false;
  const ref = b.upper.children.find(o => o.isMesh && o.geometry && o.material) || b.upper.children[0];
  if (!ref?.geometry || !ref.material) return false;
  const G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor, Grp = b.upper.constructor, M4 = racine.matrix.constructor;
  if (!Z.geo) {
    const g = new G();
    g.setAttribute("position", new A(Z.pos, 3)); g.setAttribute("normal", new A(Z.nor, 3)); g.setAttribute("uv", new A(Z.uv, 2));
    g.setAttribute("skinIndex", new A(Z.ji, 4)); g.setAttribute("skinWeight", new A(Z.jw, 4));
    g.setIndex(new A(Z.idx, 1));
    Z.geo = g;
    Z.inverses = Z.os.map(o => new M4().fromArray(o.inv));
  }
  if (!PA.mat) {
    const tex = new outils.Texture(PA.img); tex.flipY = false; tex.colorSpace = "srgb"; tex.needsUpdate = true;
    const base = Array.isArray(ref.material) ? ref.material[0] : ref.material;
    const m = base.clone(); m.vertexColors = false; m.map = tex; if (m.color) m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(0x000000); m.needsUpdate = true;
    PA.mat = m;
  }
  const os = Z.os.map(o => { const n = new Grp(); n.position.set(o.t[0], o.t[1], o.t[2]); n.quaternion.set(o.q[0], o.q[1], o.q[2], o.q[3]); n.scale.set(o.s[0], o.s[1], o.s[2]); n.name = o.n; return n; });
  const boite = new Grp(); boite.name = "zombie-polyart";
  Z.os.forEach((o, k) => { (o.p < 0 ? boite : os[o.p]).add(os[k]); });
  const sm = new outils.SkinnedMesh(Z.geo, PA.mat);
  sm.frustumCulled = false; sm.castShadow = false; sm.receiveShadow = false;
  boite.add(sm);
  racine.add(boite);
  boite.updateMatrixWorld(true);
  sm.bind(new outils.Skeleton(os, Z.inverses), new M4());
  // cacher les maillages du soldat d'origine (le squelette du jeu continue de tourner, invisible)
  racine.traverse(o => { if (o.isMesh && o !== sm) o.visible = false; });
  const leurre = () => new Grp();
  e._zm = { pa: { Z, os, boite, sm, t: Math.random() * 7, mode: "marche", prec: null, fondu: 1, clip: Math.random() < 0.5 ? "marche1" : "marche2" },
    corps: sm, lueur: null, brasG: leurre(), brasD: leurre(), jambeG: leurre(), jambeD: leurre() };
  return true;
}
const carteOs = (Z, clip) => Z.cartes[clip.nom] || (Z.cartes[clip.nom] = clip.os.map(n => Z.os.findIndex(o => o.n === n)));
// pose d'une animation à l'instant t dans un tampon de quaternions (4 par os) + translation du bassin
const poser = (Z, clip, t, Q, T) => {
  const f = (t * clip.fps) % (clip.n - 1), i0 = Math.floor(f), i1 = i0 + 1, a = f - i0, nb = clip.os.length, carte = carteOs(Z, clip), R = clip.rot;
  for (let k = 0; k < nb; k++) {
    const os = carte[k]; if (os < 0) continue;
    const o0 = (i0 * nb + k) * 4, o1 = (i1 * nb + k) * 4;
    let x1 = R[o1], y1 = R[o1 + 1], z1 = R[o1 + 2], w1 = R[o1 + 3];
    const x0 = R[o0], y0 = R[o0 + 1], z0 = R[o0 + 2], w0 = R[o0 + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    Q[os * 4] = x0 + (x1 - x0) * a; Q[os * 4 + 1] = y0 + (y1 - y0) * a; Q[os * 4 + 2] = z0 + (z1 - z0) * a; Q[os * 4 + 3] = w0 + (w1 - w0) * a;
  }
  const tr = clip.tra["root/bip"];
  if (tr) { const kb = Z.os.findIndex(o => o.n === "root/bip"); if (kb >= 0) { const ref = Z.os[kb], L = Math.hypot(ref.t[0], ref.t[1], ref.t[2]) / (clip.ref["root/bip"] || 1); T[0] = kb; T[1] = (tr[i0 * 3] + (tr[i1 * 3] - tr[i0 * 3]) * a) * L; T[2] = (tr[i0 * 3 + 1] + (tr[i1 * 3 + 1] - tr[i0 * 3 + 1]) * a) * L; T[3] = (tr[i0 * 3 + 2] + (tr[i1 * 3 + 2] - tr[i0 * 3 + 2]) * a) * L; } }
};
const QA = new Float32Array(256), QB = new Float32Array(256), TA = new Float32Array(4), TB = new Float32Array(4);
// mode : "marche" | "repos" | "attaque" ; vitesse : m/s du zombie (cadence de la marche)
export function animerPA(e, PA, dt, mode, vitesse) {
  const S = e._zm?.pa; if (!S) return;
  if (mode !== S.mode) { S.prec = { clip: S.mode === "marche" ? S.clip : S.mode, t: S.t }; S.mode = mode; S.fondu = 0; if (mode !== "marche") S.t = 0; }
  const nomClip = mode === "marche" ? S.clip : mode, clip = PA.clips[nomClip]; if (!clip) return;
  const taux = mode === "marche" ? Math.max(0.5, Math.min(2.4, (vitesse || clip.vitesse) / clip.vitesse)) : 1;
  S.t += dt * taux; S.fondu = Math.min(1, S.fondu + dt / 0.25);
  const Z = S.Z, nb = Z.os.length;
  for (let k = 0; k < nb; k++) { const q = Z.os[k].q; QA[k * 4] = q[0] * 32767; QA[k * 4 + 1] = q[1] * 32767; QA[k * 4 + 2] = q[2] * 32767; QA[k * 4 + 3] = q[3] * 32767; }
  TA[0] = -1; poser(Z, clip, S.t, QA, TA);
  if (S.fondu < 1 && S.prec && PA.clips[S.prec.clip]) {
    for (let k = 0; k < nb; k++) { const q = Z.os[k].q; QB[k * 4] = q[0] * 32767; QB[k * 4 + 1] = q[1] * 32767; QB[k * 4 + 2] = q[2] * 32767; QB[k * 4 + 3] = q[3] * 32767; }
    TB[0] = -1; S.prec.t += dt; poser(Z, PA.clips[S.prec.clip], S.prec.t, QB, TB);
    const w = S.fondu;
    for (let i = 0; i < nb * 4; i += 4) { if (QA[i] * QB[i] + QA[i + 1] * QB[i + 1] + QA[i + 2] * QB[i + 2] + QA[i + 3] * QB[i + 3] < 0) { QB[i] = -QB[i]; QB[i + 1] = -QB[i + 1]; QB[i + 2] = -QB[i + 2]; QB[i + 3] = -QB[i + 3]; } for (let c = 0; c < 4; c++) QA[i + c] = QB[i + c] + (QA[i + c] - QB[i + c]) * w; }
    if (TA[0] >= 0 && TB[0] >= 0) for (let c = 1; c < 4; c++) TA[c] = TB[c] + (TA[c] - TB[c]) * w;
  }
  for (let k = 0; k < nb; k++) {
    const x = QA[k * 4], y = QA[k * 4 + 1], z = QA[k * 4 + 2], w = QA[k * 4 + 3], l = Math.hypot(x, y, z, w) || 1;
    S.os[k].quaternion.set(x / l, y / l, z / l, w / l);
  }
  if (TA[0] >= 0) S.os[TA[0]].position.set(TA[1], TA[2], TA[3]);
}
