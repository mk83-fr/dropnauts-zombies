// Sons des tourelles (0.44) : enregistrements réels montés (dossier sons/tourelles), placés dans l'espace.
// Loin de la caméra, un son est plus faible, plus sourd et arrive un peu après.
const BANQUE = { jumelee: 4, "gatling-tir": "o", "gatling-fin": 0, "gatling-lance": 0, "gatling-arret": 0, grenades: 3, precision: 2, roquettes: 3, "roquettes-recharge": 0, recup: 4, "recup-enraye": 0, "brasier-boucle": "o", "brasier-allume": 0, "brasier-coupe": 0, scies: 3, "scies-moteur": "o", clous: 3, bobine: 4, "bobine-veille": "o", servo: 2, grince: 2 };
// volume et distance de référence (m) : au-delà, le son baisse
const REGLE = { jumelee: [0.8, 26], "gatling-tir": [0.9, 32], "gatling-fin": [0.75, 34], "gatling-lance": [0.35, 12], "gatling-arret": [0.35, 12], grenades: [0.85, 22], precision: [1, 40], roquettes: [0.9, 28], "roquettes-recharge": [0.4, 10], recup: [0.7, 22], "recup-enraye": [0.55, 10], "brasier-boucle": [0.8, 16], "brasier-allume": [0.7, 14], "brasier-coupe": [0.4, 10], scies: [0.75, 14], "scies-moteur": [0.22, 7], clous: [0.75, 15], bobine: [0.85, 20], "bobine-veille": [0.16, 6], servo: [0.16, 7], grince: [0.14, 6] };
// o : { ctx(), sortie(), actif() }
export function creerSonsTourelles(o) {
  const T = {}, dernier = {}, boucles = new Map(); let charge = false, voix = 0;
  const etat = { charges: 0, joues: {}, erreurs: 0 };
  const charger = (c) => {
    if (charge) return; charge = true; const base = new URL("sons/tourelles/", import.meta.url).href;
    for (const [n, k] of Object.entries(BANQUE)) { const l = k === "o" ? [n + ".ogg"] : k ? Array.from({ length: k }, (_, i) => `${n}-${i + 1}.mp3`) : [n + ".mp3"]; Promise.all(l.map((f) => fetch(base + f + "?v=0.44.2").then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).catch(() => { etat.erreurs++; return null; }))).then((r) => { r = r.filter(Boolean); if (r.length) { T[n] = r; etat.charges += r.length; } }); }
  };
  const pret = () => { if (!o.actif()) return null; const c = o.ctx(); if (!c || c.state !== "running") return null; charger(c); return c; };
  const place = (g, pos, nom) => { const R = REGLE[nom] || [0.5, 15], r = g.pr?.rig; let d = 20, pan = 0; if (r) { d = Math.hypot(pos.x - r.x, pos.z - r.z) + (r.zoom || 8) * 0.8; try { const w = window.innerWidth, s = g.pr.worldToScreen({ x: pos.x, y: 1, z: pos.z }); pan = Math.max(-0.85, Math.min(0.85, (s.x - w / 2) / (w * 0.7))); } catch (_) {} } return { v: R[0] / (1 + Math.pow(d / R[1], 1.7)), d, pan, f: Math.max(700, 17000 * Math.exp(-d / 55)) }; };
  const chaine = (c, q) => { const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = q.f; g.gain.value = q.v; f.connect(g); let p = null; if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = q.pan; g.connect(p); p.connect(o.sortie()); } else g.connect(o.sortie()); return { entree: f, g, f, p }; };
  const jouer = (g, nom, pos, plus = {}) => {
    const c = pret(), b = c && T[nom]; if (!b || !pos) return; const q = place(g, pos, nom); q.v *= plus.vol ?? 1; if (q.v < 0.012 || voix > 22) return;
    let i = Math.floor(Math.random() * b.length); if (b.length > 1 && i === dernier[nom]) i = (i + 1) % b.length; dernier[nom] = i;
    const s = c.createBufferSource(), h = chaine(c, q), quand = c.currentTime + Math.min(0.5, q.d / 340) + (plus.apres || 0); s.buffer = b[i]; s.playbackRate.value = (plus.vit || 1) * (0.96 + Math.random() * 0.08); s.connect(h.entree); voix++; s.onended = () => { voix--; try { (h.p || h.g).disconnect(); } catch (_) {} }; s.start(quand); etat.joues[nom] = (etat.joues[nom] || 0) + 1;
  };
  // boucle attachée à une tourelle : allumée tant qu'on la redemande
  const boucle = (g, st, nom, pos, vol = 1) => {
    const cle = nom, L = boucles.get(st) || boucles.set(st, {}).get(st); let B = L[cle]; const c = pret(); if (!c || !T[nom]) return; const q = place(g, pos, nom); q.v *= vol; const t = c.currentTime;
    if (!B) { if (q.v < 0.01) return; const s = c.createBufferSource(), h = chaine(c, { ...q, v: 0 }); s.buffer = T[nom][0]; s.loop = true; s.connect(h.entree); s.start(t, Math.random() * s.buffer.duration * 0.5); B = L[cle] = { s, h }; etat.joues[nom] = (etat.joues[nom] || 0) + 1; }
    B.vu = performance.now(); B.h.g.gain.setTargetAtTime(q.v, t, nom === "gatling-tir" ? 0.008 : 0.05); B.h.f.frequency.setTargetAtTime(q.f, t, 0.1); if (B.h.p) B.h.p.pan.setTargetAtTime(q.pan, t, 0.1);
  };
  const couper = (st, nom, net = false) => { const L = boucles.get(st), B = L?.[nom]; if (!B) return; delete L[nom]; if (!Object.keys(L).length) boucles.delete(st); try { const c = o.ctx(), t = c.currentTime; B.h.g.gain.setTargetAtTime(0, t, net ? 0.012 : 0.07); B.s.stop(t + (net ? 0.08 : 0.4)); B.s.onended = () => { try { (B.h.p || B.h.g).disconnect(); } catch (_) {} }; } catch (_) {} };
  const taire = (st) => { for (const n of Object.keys(boucles.get(st) || {})) couper(st, n); };
  // jeu en pause ou tourelle disparue : une boucle qu'on ne redemande plus s'éteint
  const menage = () => { const t = performance.now(); for (const [st, L] of [...boucles]) for (const n of Object.keys(L)) if (t - L[n].vu > 700) couper(st, n); };
  const minuterie = setInterval(menage, 200);
  return { jouer, boucle, couper, taire, etat, arreter: () => { clearInterval(minuterie); for (const st of [...boucles.keys()]) taire(st); } };
}
