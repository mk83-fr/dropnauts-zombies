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

// ---- soldats en tenue anti-infection (d'après les images de référence de Mickael) ----
// o.tenue : "infirmier" (combinaison beige, gilet olive, seringues, sac à croix blanche, mallette d'échantillons),
// "emeute" (armure olive lourde, épaulières à bandes orange, bouclier transparent à chevrons, menottes),
// "brancardier" (combinaison blanche à bandes orange, brancard plié sur le dos, trousse orange).
// Le haut du corps du soldat pivote d'un bloc pour viser : bras et arme sont figés en position de tir.
function segment(parts, a, b, ep, hex) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1;
  const n = d.map(v => v / L), ax = Math.acos(Math.max(-1, Math.min(1, n[1]))), sa = Math.sin(ax);
  const ay = sa > 1e-6 ? Math.atan2(n[0], n[2]) : 0;
  boite(parts, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [ep, L, ep], [ax, ay, 0], hex);
}
function piecesSoldat(o) {
  const t = o.tenue, corps = nouveau(), lueur = nouveau();
  const C = {
    infirmier:   { suit: 0xcdc6b4, suit2: 0xb9b2a0, gilet: 0x56613a, casque: 0xd2ccbc, bande: 0xe0781e, genou: 0x56613a, bras: 0xcdc6b4 },
    emeute:      { suit: 0x4f5a36, suit2: 0x3a3f31, gilet: 0x5b6640, casque: 0x56613a, bande: 0xe0781e, genou: 0x6c6e6a, bras: 0x4f5a36 },
    brancardier: { suit: 0xe3e0d8, suit2: 0xd0ccc2, gilet: 0x3c3f3a, casque: 0xe6e2da, bande: 0xe0781e, genou: 0xe0781e, bras: 0xe0781e },
  }[t];
  const gros = t === "emeute" ? 1.12 : 1, noir = 0x2a2b2c, masque = 0x3a3c3e;
  // bassin, torse, gilet
  boite(corps, [0, -0.02, 0], [0.4 * gros, 0.22, 0.26], null, C.suit2);
  boite(corps, [0, 0.3, 0], [0.48 * gros, 0.6, 0.28], null, C.suit);
  boite(corps, [0, 0.33, 0.02], [0.5 * gros, 0.42, 0.33], null, C.gilet);              // gilet tactique
  boite(corps, [0, 0.07, 0.02], [0.5 * gros, 0.07, 0.31], null, 0x2e302a);           // ceinture
  for (let i = -1; i <= 1; i++) boite(corps, [i * 0.13, 0.2, 0.18], [0.1, 0.12, 0.06], null, t === "emeute" ? 0x5b6640 : 0x4a5532); // poches
  if (t === "infirmier") for (let i = 0; i < 4; i++) { // seringues sur le torse
    boite(corps, [-0.08 + i * 0.055, 0.44, 0.19], [0.03, 0.13, 0.03], null, 0xd8d8d0);
    boite(corps, [-0.08 + i * 0.055, 0.41, 0.2], [0.032, 0.05, 0.032], null, 0xe0781e);
  }
  if (t === "emeute") { // plastron gris + chevrons orange
    boite(corps, [0, 0.47, 0.19], [0.34, 0.16, 0.05], null, 0x6c6e6a);
    boite(corps, [-0.1, 0.55, 0.205], [0.12, 0.03, 0.02], [0, 0, 0.5], 0xe0781e);
  }
  if (t === "brancardier") boite(corps, [-0.14, 0.38, 0.2], [0.17, 0.17, 0.08], null, 0xe0781e), boite(corps, [-0.14, 0.38, 0.245], [0.09, 0.03, 0.01], null, 0xf2efe8), boite(corps, [-0.14, 0.38, 0.245], [0.03, 0.09, 0.01], null, 0xf2efe8);
  // épaulières
  for (const s of [-1, 1]) {
    boite(corps, [s * 0.29 * gros, 0.55, 0], [0.18 * gros, 0.12, 0.26], [0, 0, s * -0.25], t === "emeute" ? C.gilet : C.suit2);
    if (t === "emeute") boite(corps, [s * 0.31 * gros, 0.6, 0.06], [0.12, 0.025, 0.1], [0, 0, s * -0.25], C.bande);
  }
  if (t === "infirmier") { boite(corps, [-0.29, 0.47, 0.05], [0.05, 0.12, 0.2], null, 0xe8e3d6); boite(corps, [-0.32, 0.47, 0.05], [0.02, 0.03, 0.1], null, 0xe0781e); boite(corps, [-0.32, 0.47, 0.05], [0.02, 0.09, 0.035], null, 0xe0781e); }
  // cou, tête, casque, visière, masque à gaz
  boite(corps, [0, 0.64, 0.02], [0.14, 0.1, 0.14], null, masque);
  boite(corps, [0, 0.82, 0.02], [0.28, 0.27, 0.28], null, C.casque);                 // casque
  boite(corps, [0, 0.97, 0.02], [0.08, 0.04, 0.3], null, C.bande);                   // bande orange du casque
  for (const s of [-1, 1]) boite(corps, [s * 0.15, 0.8, 0.03], [0.04, 0.12, 0.12], null, masque); // fixations
  boite(lueur, [0, 0.83, 0.16], [0.24, 0.1, 0.03], null, 0xf0a020);                 // visière orange
  boite(corps, [0, 0.71, 0.15], [0.17, 0.12, 0.08], null, masque);                  // masque
  boite(corps, [0, 0.68, 0.21], [0.07, 0.07, 0.06], null, noir);                    // filtre
  for (const s of [-1, 1]) boite(corps, [s * 0.09, 0.69, 0.17], [0.05, 0.06, 0.05], null, t === "emeute" ? C.bande : noir);
  // dos
  if (t === "infirmier") {
    boite(corps, [0, 0.35, -0.24], [0.42, 0.48, 0.2], null, 0x56613a);              // sac médical
    boite(corps, [0, 0.4, -0.345], [0.1, 0.03, 0.01], null, 0xf2efe8); boite(corps, [0, 0.4, -0.345], [0.03, 0.1, 0.01], null, 0xf2efe8);
    boite(corps, [0, 0.62, -0.24], [0.2, 0.05, 0.05], null, noir);                  // poignée
  } else if (t === "brancardier") {
    for (const s of [-1, 1]) boite(corps, [s * 0.2, 0.45, -0.24], [0.05, 1.15, 0.05], [0, 0, s * 0.06], 0xe0781e); // brancard plié
    boite(corps, [0, 0.45, -0.25], [0.34, 0.95, 0.06], null, 0xd06a1a);
    for (const yy of [-0.05, 0.95]) boite(corps, [0, yy, -0.24], [0.48, 0.05, 0.06], null, 0x8a8c8a);
    boite(corps, [0, 0.3, -0.18], [0.36, 0.36, 0.12], null, 0x3c3f3a);              // sac
  } else {
    boite(corps, [0, 0.38, -0.2], [0.38, 0.4, 0.14], null, 0x3a3f31);
  }
  // bras en position de tir (épaule -> coude -> mains sur l'arme)
  const ep = 0.125 * gros, epS = [0.25 * gros, 0.52, 0.02];
  const mainD = [0.07, 0.36, 0.34], mainG = [-0.04, 0.4, 0.58];
  segment(corps, [epS[0], epS[1], epS[2]], [0.2, 0.33, 0.14], ep, C.bras);
  segment(corps, [0.2, 0.33, 0.14], mainD, ep * 0.9, C.bras);
  if (t !== "emeute") {
    segment(corps, [-epS[0], epS[1], epS[2]], [-0.2, 0.36, 0.26], ep, C.bras);
    segment(corps, [-0.2, 0.36, 0.26], mainG, ep * 0.9, C.bras);
  }
  for (const m of t === "emeute" ? [mainD] : [mainD, mainG]) boite(corps, m, [0.11, 0.11, 0.11], null, 0x3a3b3a); // gants
  // arme
  if (t === "emeute") { // arme de poing + bouclier transparent au bras gauche
    boite(corps, [0.07, 0.4, 0.44], [0.05, 0.09, 0.22], null, noir);
    segment(corps, [-epS[0], epS[1], epS[2]], [-0.22, 0.32, 0.24], ep, C.bras);
    segment(corps, [-0.22, 0.32, 0.24], [-0.1, 0.36, 0.4], ep * 0.9, C.bras);
    boite(corps, [-0.12, 0.28, 0.48], [0.46, 0.9, 0.03], [0, 0.18, 0], 0xa9b8bf);    // bouclier (polycarbonate)
    for (const yy of [-0.17, 0.73]) boite(corps, [-0.12, yy, 0.48], [0.48, 0.04, 0.05], [0, 0.18, 0], 0x7a7c7e); // cadre
    for (const s of [-1, 1]) boite(corps, [-0.12 + s * 0.23, 0.28, 0.48 - s * 0.04], [0.04, 0.92, 0.05], [0, 0.18, 0], 0x7a7c7e);
    for (let i = 0; i < 3; i++) boite(corps, [-0.2 + i * 0.09, 0.08, 0.505 - i * 0.016], [0.06, 0.08, 0.01], [0, 0.18, 0.6], 0xe0781e); // chevrons
    for (const s of [-1, 1]) boite(corps, [s * 0.13, -0.05, 0.12], [0.05, 0.16, 0.03], [0, 0, s * 0.3], 0xd8d2c0); // menottes souples
  } else {
    const lg = t === "infirmier" ? 0.5 : 0.55;
    boite(corps, [0.0, 0.39, 0.44], [0.07, 0.1, lg], null, noir);                       // carcasse
    boite(corps, [0.0, 0.4, 0.44 + lg / 2 + 0.1], [0.035, 0.035, 0.22], null, noir);   // canon
    boite(corps, [0.0, 0.3, 0.46], [0.05, 0.14, 0.06], [-0.2, 0, 0], noir);            // chargeur
    boite(corps, [0.0, 0.37, 0.16], [0.06, 0.12, 0.12], null, 0x3a3b3a);               // crosse
  }
  if (t === "infirmier") { // mallette d'échantillons à la hanche
    boite(corps, [-0.33, 0.0, 0.05], [0.08, 0.22, 0.3], null, 0x8c9296);
    for (let i = 0; i < 3; i++) boite(corps, [-0.375, 0.0, -0.05 + i * 0.1], [0.01, 0.12, 0.04], null, 0xe0781e);
    boite(corps, [-0.33, 0.13, 0.05], [0.04, 0.05, 0.14], null, noir);
  }
  // jambes : combinaison, genouillères, bottes ; pivot à la hanche
  const jambe = (cote) => {
    const j = nouveau();
    boite(j, [0, -0.27, 0.01], [0.16 * gros, 0.5, 0.17 * gros], null, C.suit);
    if (t === "brancardier") boite(j, [0, -0.16, 0.01], [0.17, 0.06, 0.18], null, 0xe0781e); // bande orange
    if (t === "emeute") boite(j, [cote * 0.02, -0.2, 0.09], [0.12, 0.2, 0.04], null, 0x6c6e6a); // cuissard
    boite(j, [0, -0.42, 0.1], [0.15, 0.13, 0.05], null, C.genou);
    boite(j, [0, -0.6, 0.01], [0.14 * gros, 0.22, 0.15 * gros], null, t === "emeute" ? 0x3a3f31 : C.suit2);
    if (t === "brancardier") boite(j, [0, -0.58, 0.01], [0.15, 0.05, 0.16], null, 0xe0781e);
    boite(j, [0, -0.76, 0.05], [0.18, 0.14, 0.3], null, 0x2f2c28);                     // botte
    boite(j, [0, -0.82, 0.05], [0.19, 0.04, 0.31], null, 0x1c1a18);                    // semelle crantée
    return j;
  };
  return { corps, lueur, brasG: null, brasD: null, jambeG: jambe(-1), jambeD: jambe(1) };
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
    const p = piecesSoldat(opts);
    geo = { corps: geometrie(G, A, p.corps), lueur: geometrie(G, A, p.lueur), jambeG: geometrie(G, A, p.jambeG), jambeD: geometrie(G, A, p.jambeD) };
    cache.set(cle, geo);
  }
  const mk = (g, m = mat) => { const x = new Mesh(g, m); x.castShadow = false; x.receiveShadow = false; return x; };
  let matLueur = mat;
  try { const c = (Array.isArray(mat) ? mat[0] : mat).clone(); if (c.emissive) { c.emissive.setHex(0xff8a00); c.emissiveIntensity = 1.2; } matLueur = c; } catch (_) {}
  const z = { corps: mk(geo.corps), lueur: mk(geo.lueur, matLueur), jambeG: mk(geo.jambeG), jambeD: mk(geo.jambeD) };
  const caches = [];
  for (const grp of [b.upper, b.legL, b.legR]) for (const c of grp.children) if (c.isMesh && c.visible) { c.visible = false; caches.push(c); }
  b.upper.add(z.corps); b.upper.add(z.lueur); b.legL.add(z.jambeG); b.legR.add(z.jambeD);
  u._zTenueMesh = { z, caches, body: b, cle };
  return true;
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
