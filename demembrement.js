// Démembrement procédural du mod Zombies (0.38).
// Un membre détaché devient un petit corps rigide (il vole, rebondit, roule), une souche rouge reste sur le corps,
// un jet de sang pulsé en sort, des gibs (chair, os) et des taches de sang tombent au sol.
// Rien n'est chargé depuis l'extérieur : tout est dessiné en code. Les classes three.js sont prises sur les objets
// du jeu (comme modele.js), donc aucune dépendance. Si quelque chose manque, la fonction renvoie null et le mod
// continue sans démembrement.

// ============ cœur : indépendant de three.js, travaille via une « fabrique » F ============
// F = { V3, Q, mesh(paire), noeud(), boite(hex) → {geo, mat}, taches: [{geo, mat}, ...], plan }
function coeur(F, scene, opt = {}) {
  const O = Object.assign({ sol: 0, gravite: 14, maxTaches: 120, maxParticules: 200, maxGibs: 70, maxMorceaux: 36, niveau: 1, vieMorceau: 60 }, opt);
  const V3 = F.V3, Q = F.Q;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const UP = new V3(0, 1, 0);
  const SOL = (x, z) => { if (O.hauteur) { try { const h = O.hauteur(x, z); if (Number.isFinite(h)) return h; } catch (_) {} } return O.sol; };
  const SANGS = [0xa31414, 0x860e0e, 0xbf1d1d, 0x5e0a0a].map(c => F.boite(c));
  const SOUCHE = F.boite(0x7a0c0c);
  const GIBS = [0x9c4a44, 0x4d0909, 0xe3dcc4, 0x9c4a44, 0x4d0909].map(c => F.boite(c));
  const habiller = (m, p) => { m.geometry = p.geo; m.material = p.mat; };

  // ---------- taches au sol ----------
  const taches = []; let nT = 0;
  const tache = (pos, taille = 0.5) => {
    let m;
    if (taches.length >= O.maxTaches) { m = taches.shift(); }
    else { m = F.mesh(F.taches[0]); scene.add(m); }
    habiller(m, F.taches[(Math.random() * F.taches.length) | 0]);
    m.visible = true; m.position.set(pos.x, SOL(pos.x, pos.z) + 0.012 + (nT++ % 50) * 0.0007, pos.z);
    m.rotation.y = Math.random() * 6.283; const s = taille * rnd(0.8, 1.25);
    m.scale.set(s * 0.35, 1, s * 0.35 * rnd(0.8, 1.2)); m.userData.s = s; m.userData.grow = 0;
    taches.push(m);
  };

  // ---------- particules de sang ----------
  const parts = [];
  const part = (pos, vel, taille) => {
    let p;
    if (parts.length >= O.maxParticules) { p = parts.shift(); }
    else { p = { m: F.mesh(SANGS[0]), v: new V3() }; scene.add(p.m); }
    habiller(p.m, SANGS[(Math.random() * SANGS.length) | 0]);
    p.m.visible = true; p.m.position.copy(pos); p.v.copy(vel); p.m.scale.set(taille, taille * rnd(1, 2.4), taille);
    parts.push(p);
  };

  // ---------- jets pulsés ----------
  const emetteurs = [];
  const jet = (ancre, dirLocal, o = {}) => {
    const e = Object.assign({ ancre, dir: dirLocal.clone().normalize(), t: 0, dur: 1.8, debit: 90, pression: 4.2, acc: 0 }, o);
    emetteurs.push(e); return e;
  };
  const wp = new V3(), wq = new Q(), wd = new V3();
  const majEmetteur = (e, dt) => {
    e.t += dt; if (e.t > e.dur || !e.ancre.parent) return false;
    const f = 1 - e.t / e.dur;
    const pouls = 0.55 + 0.45 * Math.max(0, Math.sin(e.t * 11));
    e.ancre.getWorldPosition(wp); e.ancre.getWorldQuaternion(wq);
    wd.copy(e.dir).applyQuaternion(wq);
    e.acc += e.debit * O.niveau * f * pouls * dt;
    while (e.acc >= 1) {
      e.acc -= 1;
      const v = wd.clone().multiplyScalar(e.pression * (0.5 + f * 0.7) * rnd(0.55, 1.2));
      v.x += rnd(-0.7, 0.7); v.y += rnd(-0.3, 0.8); v.z += rnd(-0.7, 0.7);
      part(wp, v, rnd(0.02, 0.045));
    }
    return true;
  };

  // ---------- gibs ----------
  const gibsL = [];
  const gibs = (pos, n, dir, force = 4) => {
    n = Math.round(n * O.niveau);
    for (let i = 0; i < n; i++) {
      let gb;
      if (gibsL.length >= O.maxGibs) { gb = gibsL.shift(); }
      else { gb = { m: F.mesh(GIBS[0]), v: new V3(), w: new V3(), repos: 0, tache: false }; scene.add(gb.m); }
      habiller(gb.m, GIBS[(Math.random() * GIBS.length) | 0]);
      const s = rnd(0.025, 0.085); gb.m.scale.set(s * rnd(0.8, 1.8), s * rnd(0.6, 1.2), s * rnd(0.8, 1.6));
      gb.m.position.copy(pos); gb.m.position.x += rnd(-0.05, 0.05); gb.m.position.z += rnd(-0.05, 0.05); gb.m.visible = true;
      gb.v.set(rnd(-1, 1), rnd(0.6, 2.2), rnd(-1, 1)); if (dir) gb.v.addScaledVector(dir, force * rnd(0.3, 1));
      gb.v.multiplyScalar(rnd(0.8, 1.5)); gb.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); gb.repos = 0; gb.tache = false;
      gibsL.push(gb);
    }
  };

  // ---------- membres détachés ----------
  const morceaux = [];
  const _a = new V3(), _c = new V3(), _r = new V3(), _pv = new V3(), _rxn = new V3(), _dq = new Q(), _s = new V3();
  const axeMonde = (m, out) => out.copy(m.userData.ph.axe).applyQuaternion(m.quaternion);

  // membre : objet 3D dont l'origine est l'articulation. o : { dir, force, long, larg, axe, tete }
  const couper = (membre, o = {}) => {
    if (!membre || !membre.parent || membre.userData.ph) return false;
    const L = o.long ?? 0.55, W = o.larg ?? 0.14;
    const axe = (o.axe ?? new V3(0, -1, 0)).clone().normalize();
    const parent = membre.parent;
    parent.getWorldScale(_s); const sk = Math.max(0.05, _s.y);            // les tailles ci-dessous sont en mètres du monde
    const axeParent = axe.clone().applyQuaternion(membre.quaternion);
    const souche = F.mesh(SOUCHE);
    souche.scale.set(W / sk * 1.05, 0.05 / sk, W / sk * 1.05); souche.quaternion.setFromUnitVectors(UP, axeParent);
    souche.position.copy(membre.position).addScaledVector(axeParent, 0.012 / sk); parent.add(souche);
    const ancreCorps = F.noeud(); ancreCorps.position.copy(membre.position); parent.add(ancreCorps);
    jet(ancreCorps, axeParent.clone().multiplyScalar(0.6).add(new V3(0, 0.55, 0)), { dur: o.dureeJet ?? 2.2, pression: o.tete ? 6 : 3.6, debit: o.tete ? 150 : 95 });
    const tranche = F.mesh(SOUCHE); tranche.scale.set(W / membre.scale.x * 1.02, 0.045 / membre.scale.y, W / membre.scale.z * 1.02);
    tranche.quaternion.setFromUnitVectors(UP, axe.clone().negate()); tranche.position.copy(axe).multiplyScalar(-0.005); membre.add(tranche);
    scene.attach(membre);
    const dir = (o.dir ?? new V3(rnd(-1, 1), 0.4, rnd(-1, 1))).clone().normalize(), force = o.force ?? 4.5;
    const ph = membre.userData.ph = { axe, L, W, m: 1, I: L * L / 10 + 0.01, v: dir.clone().multiplyScalar(force * rnd(0.7, 1.2)), w: new V3(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)), repos: 0, t: 0, age: 0, vivant: true };
    ph.v.y += rnd(1.5, 3.2);
    morceaux.push(membre);
    if (morceaux.length > O.maxMorceaux) { const v = morceaux.shift(); scene.remove(v); }
    const ancreMembre = F.noeud(); membre.add(ancreMembre);
    jet(ancreMembre, axe.clone().negate(), { dur: 1.5, pression: 2.4, debit: 70 });
    membre.getWorldPosition(_c);
    gibs(_c, o.tete ? 16 : 11, dir, 3.5);
    for (let i = 0; i < 14 * O.niveau; i++) part(_c, new V3(dir.x * 3 + rnd(-2.2, 2.2), rnd(0.5, 4), dir.z * 3 + rnd(-2.2, 2.2)), rnd(0.02, 0.05));
    tache(new V3(_c.x, 0, _c.z), rnd(0.5, 0.9));
    return true;
  };

  const pasMembre = (m, dt) => {
    const ph = m.userData.ph; ph.age += dt; if (!ph.vivant) return;
    ph.t += dt;
    axeMonde(m, _a);
    _c.copy(m.position).addScaledVector(_a, ph.L / 2);
    ph.v.y -= O.gravite * dt; _c.addScaledVector(ph.v, dt);
    const ang = ph.w.length() * dt;
    if (ang > 1e-6) { _dq.setFromAxisAngle(_r.copy(ph.w).normalize(), ang); m.quaternion.premultiply(_dq).normalize(); }
    axeMonde(m, _a);
    let contact = false;
    for (const sgn of [-1, 1]) {
      _r.copy(_a).multiplyScalar(sgn * ph.L / 2);
      const bas = _c.y + _r.y - (SOL(_c.x + _r.x, _c.z + _r.z) + ph.W * 0.5);
      if (bas < 0) {
        contact = true; _c.y -= bas;
        _pv.copy(ph.w).cross(_r).add(ph.v);
        if (_pv.y < 0) {
          _rxn.copy(_r).cross(UP);
          const j = -(1 + 0.32) * _pv.y / (1 / ph.m + _rxn.lengthSq() / ph.I);
          ph.v.y += j / ph.m; ph.w.addScaledVector(_rxn, j / ph.I);
          if (-_pv.y > 2.2 && ph.t > 0.05) { tache(new V3(_c.x + _r.x, 0, _c.z + _r.z), Math.min(0.9, -_pv.y * 0.09)); gibs(new V3(_c.x + _r.x, SOL(_c.x + _r.x, _c.z + _r.z) + 0.05, _c.z + _r.z), 2, null, 0); }
        }
      }
    }
    if (contact) { const f = Math.max(0, 1 - 5 * dt); ph.v.x *= f; ph.v.z *= f; ph.w.multiplyScalar(Math.max(0, 1 - 3.5 * dt)); }
    m.position.copy(_c).addScaledVector(_a, -ph.L / 2);
    if (contact && ph.v.lengthSq() < 0.05 && ph.w.lengthSq() < 0.4) { if ((ph.repos += dt) > 0.35) ph.vivant = false; } else ph.repos = 0;
  };

  const pasGib = (gb, dt) => {
    if (gb.repos > 1) return;
    gb.v.y -= O.gravite * dt; gb.m.position.addScaledVector(gb.v, dt);
    gb.m.rotation.x += gb.w.x * dt; gb.m.rotation.y += gb.w.y * dt; gb.m.rotation.z += gb.w.z * dt;
    const haut = SOL(gb.m.position.x, gb.m.position.z) + gb.m.scale.y * 0.5;
    if (gb.m.position.y < haut) {
      gb.m.position.y = haut;
      if (!gb.tache && Math.random() < 0.55) { gb.tache = true; tache(gb.m.position, rnd(0.12, 0.3)); }
      if (gb.v.y < -1) { gb.v.y *= -0.3; gb.v.x *= 0.6; gb.v.z *= 0.6; gb.w.multiplyScalar(0.55); } else { gb.v.set(0, 0, 0); gb.w.set(0, 0, 0); gb.repos = 2; }
    }
  };

  const pas = (dt) => {
    dt = Math.min(dt, 0.05);
    for (let i = emetteurs.length - 1; i >= 0; i--) if (!majEmetteur(emetteurs[i], dt)) emetteurs.splice(i, 1);
    for (const p of parts) {
      if (!p.m.visible) continue;
      p.v.y -= O.gravite * dt; p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y <= SOL(p.m.position.x, p.m.position.z) + 0.01) { p.m.visible = false; if (Math.random() < 0.45) tache(p.m.position, rnd(0.07, 0.2)); }
    }
    for (let i = morceaux.length - 1; i >= 0; i--) {
      const m = morceaux[i]; pasMembre(m, dt);
      if (m.userData.ph.age > O.vieMorceau) { scene.remove(m); morceaux.splice(i, 1); }     // le membre finit par disparaître
    }
    for (const gb of gibsL) pasGib(gb, dt);
    for (const t of taches) if (t.userData.grow < 1) { t.userData.grow = Math.min(1, t.userData.grow + dt * 4); const k = 0.35 + 0.65 * t.userData.grow; t.scale.x = t.userData.s * k; t.scale.z = t.userData.s * k; }
  };

  const vider = () => {
    for (const t of taches) scene.remove(t); taches.length = 0;
    for (const p of parts) scene.remove(p.m); parts.length = 0;
    for (const gb of gibsL) scene.remove(gb.m); gibsL.length = 0;
    for (const m of morceaux) scene.remove(m); morceaux.length = 0;
    emetteurs.length = 0;
  };

  return { couper, gibs, tache, jet, pas, vider, options: O };
}

// ============ textures de taches (dessinées) ============
function dessinerTaches(n = 4) {
  const out = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let v = 0; v < n; v++) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"); g.translate(64, 64);
    const blob = (x, y, r, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(120,8,8,${a})`); gr.addColorStop(0.7, `rgba(95,6,6,${a * 0.9})`); gr.addColorStop(1, "rgba(80,4,4,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    };
    blob(0, 0, rnd(20, 28), 0.95);
    const k = 6 + (Math.random() * 8 | 0);
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, d = rnd(18, 50);
      blob(Math.cos(a) * d, Math.sin(a) * d, rnd(2.5, 9), 0.9);
      if (Math.random() < 0.55) {
        g.strokeStyle = "rgba(100,7,7,0.85)"; g.lineWidth = rnd(1.5, 4); g.lineCap = "round";
        g.beginPath(); g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke();
      }
    }
    out.push(c);
  }
  return out;
}

// ============ version pour le jeu : classes three.js prises sur les objets de la scène ============
export function creerDemembrementJeu(scene, Tex, opt = {}) {
  try {
    let ref = null;
    scene.traverse(o => { if (!ref && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes?.position && o.material && !Array.isArray(o.material) && o.material.vertexColors) ref = o; });
    if (!ref || !Tex) return null;
    const Mesh = ref.constructor, G = ref.geometry.constructor, A = ref.geometry.attributes.position.constructor, matBase = ref.material;
    const V3 = ref.position.constructor, Q = ref.quaternion.constructor;
    const lin = (hex) => { const f = (v) => Math.pow(v / 255, 2.2); return [f((hex >> 16) & 255), f((hex >> 8) & 255), f(hex & 255)]; };
    const geo = (pos, nor, uv, col, idx) => {
      const g = new G();
      g.setAttribute("position", new A(new Float32Array(pos), 3)); g.setAttribute("normal", new A(new Float32Array(nor), 3));
      g.setAttribute("uv", new A(new Float32Array(uv), 2)); g.setAttribute("color", new A(new Float32Array(col), 3)); g.setIndex(idx);
      g.computeBoundingSphere?.(); return g;
    };
    const FACES = [[[1, 0, 0], [[.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5], [.5, -.5, .5]]], [[-1, 0, 0], [[-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5], [-.5, -.5, -.5]]],
      [[0, 1, 0], [[-.5, .5, -.5], [-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5]]], [[0, -1, 0], [[-.5, -.5, .5], [-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5]]],
      [[0, 0, 1], [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]]], [[0, 0, -1], [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]]];
    const matCorps = matBase.clone(); if (matCorps.map) matCorps.map = null; if (matCorps.color) matCorps.color.setHex(0xffffff); matCorps.needsUpdate = true;
    const caches = new Map();
    const boite = (hex) => {
      let p = caches.get(hex); if (p) return p;
      const pos = [], nor = [], uv = [], col = [], idx = [], c = lin(hex);
      for (const [n, vs] of FACES) { const b = pos.length / 3; for (const v of vs) { pos.push(...v); nor.push(...n); uv.push(0, 0); col.push(...c); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      p = { geo: geo(pos, nor, uv, col, idx), mat: matCorps }; caches.set(hex, p); return p;
    };
    const plan = geo([-.5, 0, -.5, -.5, 0, .5, .5, 0, .5, .5, 0, -.5], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 0, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [0, 1, 2, 0, 2, 3]);
    const taches = dessinerTaches().map(cv => {
      const t = new Tex(cv); t.needsUpdate = true;
      const m = matBase.clone(); m.vertexColors = true; m.map = t; if (m.color) m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(0x000000);
      m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.needsUpdate = true;
      return { geo: plan, mat: m };
    });
    const vide = new G();
    const F = { V3, Q, taches, boite,
      mesh: (p) => { const m = new Mesh(p.geo, p.mat); m.castShadow = false; m.receiveShadow = false; return m; },
      noeud: () => { const m = new Mesh(vide, matCorps); m.castShadow = false; m.receiveShadow = false; return m; } };
    const api = coeur(F, scene, opt);
    api.V3 = V3; api.Q = Q; api.scene = scene; api.Mesh = Mesh; api.matVide = matCorps; api.geoVide = vide;
    return api;
  } catch (err) { console.warn("[zombies] démembrement", err); return null; }
}

// ============ version pour l'aperçu (three.js complet) ============
export default function creerDemembrement(THREE, scene, opt = {}) {
  const geoBoite = new THREE.BoxGeometry(1, 1, 1);
  const caches = new Map();
  const boite = (hex) => { let p = caches.get(hex); if (!p) { p = { geo: geoBoite, mat: new THREE.MeshLambertMaterial({ color: hex }) }; caches.set(hex, p); } return p; };
  const plan = new THREE.PlaneGeometry(1, 1); plan.rotateX(-Math.PI / 2);
  const taches = dessinerTaches().map(cv => ({ geo: plan, mat: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }));
  const F = { V3: THREE.Vector3, Q: THREE.Quaternion, taches, boite,
    mesh: (p) => { const m = new THREE.Mesh(p.geo, p.mat); return m; }, noeud: () => new THREE.Object3D() };
  return coeur(F, scene, opt);
}
