// Modèle 3D de zombie : remplace le corps du soldat par des formes simples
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

// ---- construction des pièces (repère du soldat : origine = hanche, +z = devant, +y = haut) ----
function pieces(o) {
  const { peau, tissu, pantalon, sang, large, grosseTete, machoire, bosses, pointes } = o;
  const w = large || 1;
  // corps + tête
  const corps = nouveau();
  boite(corps, [0, -0.02, 0], [0.42 * w, 0.22, 0.27], null, pantalon);              // bassin
  boite(corps, [0, 0.29, 0], [0.5 * w, 0.62, 0.28], [0.04, 0, 0.03], tissu);         // torse
  boite(corps, [0.08 * w, 0.32, 0.145], [0.22, 0.28, 0.03], null, 0x7a2a2a);         // chair à vif
  boite(corps, [-0.1 * w, 0.18, 0.145], [0.16, 0.2, 0.03], null, sang);              // tache de sang
  boite(corps, [0, 0.07, 0.14], [0.52 * w, 0.06, 0.04], null, 0x2b2118);             // ceinture
  boite(corps, [0.02, 0.64, 0.03], [0.12, 0.1, 0.12], null, peau);                   // cou
  const th = grosseTete ? 1.25 : 1;
  boite(corps, [0.02, 0.8, 0.09], [0.26 * th, 0.28 * th, 0.26 * th], [0.28, 0, 0.16], peau); // tête penchée
  boite(corps, [0.02, 0.7 - (machoire ? 0.03 : 0), 0.17], [0.2 * th, machoire ? 0.1 : 0.05, 0.16 * th], [0.4, 0, 0.16], 0x4a1e1e); // mâchoire / bouche
  boite(corps, [-0.04, 0.83, 0.225], [0.05, 0.045, 0.02], [0.28, 0, 0.16], 0xe8e070); // œil
  boite(corps, [0.1, 0.82, 0.215], [0.05, 0.045, 0.02], [0.28, 0, 0.16], 0xe8e070);   // œil
  if (bosses) for (let i = 0; i < 3; i++) boite(corps, [-0.12 + i * 0.13, 0.35 + (i % 2) * 0.1, 0.16], [0.13, 0.13, 0.1], [0.3 * i, 0.2, 0.2 * i], bosses); // bulles
  if (pointes) for (let i = 0; i < 5; i++) boite(corps, [-0.18 + i * 0.09, 0.55 - Math.abs(i - 2) * 0.06, -0.17], [0.06, 0.07, 0.26], [-0.6, 0, 0], 0xd8d2c0); // pointes d'os dans le dos
  // bras : pivot à l'épaule, le bras pend le long de -y
  const bras = (cote) => {
    const b = nouveau(), x = cote * 0.02;
    boite(b, [x, -0.13, 0], [0.11, 0.3, 0.11], null, tissu);                 // haut du bras (manche déchirée)
    boite(b, [x, -0.38, 0.01], [0.09, 0.22, 0.09], null, peau);              // avant-bras nu
    boite(b, [x, -0.54, 0.02], [0.11, 0.12, 0.07], null, peau);              // main
    for (let i = -1; i <= 1; i++) boite(b, [x + i * 0.035, -0.64, 0.025], [0.02, 0.1, 0.02], [0.2, 0, 0], 0xd8d2c0); // griffes
    return b;
  };
  // jambes : pivot à la hanche
  const jambe = (cote) => {
    const j = nouveau();
    boite(j, [0, -0.27, 0.02], [0.15, 0.5, 0.16], null, pantalon);           // pantalon
    boite(j, [0, -0.58, 0.02], [0.12, 0.2, 0.13], null, cote < 0 ? peau : 0x4c4538); // mollet nu / déchiré
    boite(j, [0, -0.76, 0.07], [0.15, 0.09, 0.26], null, cote < 0 ? 0x3a2a22 : 0x1e1a16); // pied
    return j;
  };
  return { corps, brasG: bras(-1), brasD: bras(1), jambeG: jambe(-1), jambeD: jambe(1) };
}

const cache = new Map();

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
    geo = { corps: geometrie(G, A, p.corps), brasG: geometrie(G, A, p.brasG), brasD: geometrie(G, A, p.brasD), jambeG: geometrie(G, A, p.jambeG), jambeD: geometrie(G, A, p.jambeD) };
    cache.set(cle, geo);
  }
  const mk = (g) => { const m = new Mesh(g, mat); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; return m; };
  const z = { corps: mk(geo.corps), brasG: mk(geo.brasG), brasD: mk(geo.brasD), jambeG: mk(geo.jambeG), jambeD: mk(geo.jambeD) };
  // masquer l'ancien corps
  const anciens = [...b.upper.children, ...b.legL.children, ...b.legR.children];
  anciens.forEach(c => { c.visible = false; });
  b.upper.add(z.corps);
  z.brasG.position.set(-0.3 * (opts.large || 1), 0.54, 0.02);
  z.brasD.position.set(0.3 * (opts.large || 1), 0.54, 0.02);
  b.upper.add(z.brasG); b.upper.add(z.brasD);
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
