# Dropnauts : mod Zombies (v0.5.3)

Hordes d'infectés qui attaquent au corps à corps. Mod de Mickael, séparé de la traduction et du menu de triche. La v0.5.3 ajoute un arrêt complet des apparitions de zombies.

## Installation
Dans le jeu : Mods, ajouter l'adresse
`https://mk83-fr.github.io/dropnauts-zombies/mod.json`
puis activer « Autoriser le code ».

## Utilisation
**F7** ouvre le menu Zombies.

- **Difficulté** : Facile, Normal, Cauchemar. Les vagues grossissent de 50 infectés à chaque fois (50, 100, 150...), et ils deviennent plus costauds.
- **Direction des vagues** : plusieurs endroits (la vague se divise en groupes), tout autour, un côté au hasard, ou nord / sud / est / ouest.
- **Vagues automatiques** : désactivées, régulières, ou **la nuit seulement**.
- **Lancer une vague maintenant**, **arrêter les vagues** (vide aussi les apparitions en attente et coupe les renforts des Hurleurs; les infectés déjà sur la carte restent), **arrêter et supprimer les infectés**, remettre les compteurs à zéro.
- **Compteurs** : numéro de vague, vagues survécues, infectés tués.
- **Modèle 3D de zombie** (`modele.js`) : torse déchiré, tête penchée aux yeux jaunes, bras tendus avec griffes, jambes abîmées. Chaque type a ses couleurs (le Cracheur a des poches d'acide, l'Explosif des bulles orange, le Titan des pointes d'os). Désactivable dans le menu.
- **Démarche de zombie** : penchés en avant, de travers, une jambe qui traîne, à-coups de la tête. Désactivable dans le menu.
- **Sons** : grognements synthétisés (aucun fichier audio) : un par type d'infecté, cri du Hurleur, rugissement du Titan, râle de mort. Plus ils sont proches de tes soldats, plus ils sont forts. Désactivables dans le menu.
- Un **Titan** (boss) accompagne la horde toutes les 5 vagues.

## Types d'infectés
- Infecté : lent, 60 PV.
- Coureur : rapide, fragile.
- Cracheur : tire à distance (dès la vague 2).
- Explosif : explose à sa mort (dès la vague 3).
- Hurleur : appelle des renforts toutes les 14 secondes (dès la vague 4).
- Colosse : grand et résistant (dès la vague 5).
- Titan : boss.

Base technique : les Zélotes du culte (corps à corps, sans peur), teintés. Le Cracheur est un tireur raider.
