# Dropnauts : mod Zombies (v0.5.9)

Hordes d'infectés qui attaquent au corps à corps. Mod de Mickael, séparé de la traduction et du menu de triche. La v0.5.9 applique les dégâts de contact directement depuis le mod pour que les zombies sans armes blessent bien les unités. Les zombies gardent leurs archétypes dédiés et leurs capacités spéciales.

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
- **Modèle 3D de zombie** (`modele.js`) : le Hurleur est pâle et décharné, avec les côtes visibles, de longs membres, des vêtements en lambeaux et la gorge ouverte. Le Colosse est gris, chauve et hyper-musclé, avec des cicatrices, une bouche rugissante, un débardeur sous une chemise déchirée et des bottes. L'Explosif reprend le look d'un zombie militaire rétro : béret rouge à insigne doré, torse nu, treillis kaki, genouillères, mitaines et bottes. Son énorme ventre et ses pustules orange-jaune sont accentués par une géométrie lumineuse. Le Cracheur est une mutante pâle et voûtée, au long cou, à la mâchoire béante, aux dents acérées et aux tresses noires; elle porte un débardeur beige usé, un pantalon sombre, et crache une bave acide. Le Titan a une masse cornue. Le marcheur et le coureur gardent leur apparence habituelle. Désactivable dans le menu.
- **Démarche de zombie** : penchés en avant, de travers, une jambe qui traîne, à-coups de la tête. Désactivable dans le menu.
- **Sons** : grognements synthétisés, cri du Hurleur lorsqu'il appelle des renforts (audible sur toute la carte), rugissement du Titan et râle de mort. Le fichier du cri `sons/hurleur-appel.mp3` est de DRAGON-STUDIO, via Pixabay. Les grognements locaux varient selon la proximité. Tous les sons sont désactivables dans le menu.
- Un **Titan** (boss) accompagne la horde toutes les 5 vagues.

## Types d'infectés
- Infecté : lent et plus résistant que le Coureur; frappe au contact.
- Coureur : rapide et fragile; frappe au contact plus vite que le marcheur.
- Cracheur : projette de l'acide à distance sur une cible proche; l'éclaboussure blesse et ralentit les unités touchées (dès la vague 2).
- Explosif : se fait exploser quand il atteint une unité proche ou quand il meurt (dès la vague 3).
- Hurleur : appelle trois Coureurs toutes les 14 secondes (dès la vague 4); son cri s'entend sur toute la carte. Arrêter les vagues coupe ses renforts.
- Colosse : lent et résistant; frappe le sol quand des unités s'approchent (dès la vague 5).
- Titan : boss des vagues multiples de cinq; annonce son piétinement, puis frappe une grande zone autour de lui.

Base technique : fantassins Zélotes du culte (corps à corps, sans peur), teintés; le crachat acide du Cracheur est géré par le mod.
