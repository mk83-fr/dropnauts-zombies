# Dropnauts : mod Zombies (v0.22.0)

Hordes d'infectés hostiles avec cibles humaines et bâtiments, variantes spatiales, infection et équipement de survie. Mod de Mickael, séparé de la traduction et du menu de triche. Tout reste dans le mod zombie.

## Installation
Dans le jeu : Mods, ajouter l'adresse
`https://mk83-fr.github.io/dropnauts-zombies/mod.json`
puis activer « Autoriser le code ».

## Utilisation
**F7** ouvre le menu Zombies.

- **Difficulté** : Facile, Normal, Cauchemar. Les vagues grossissent de 50 infectés à chaque fois (50, 100, 150...), et ils deviennent plus costauds.
- **Performances** : jusqu'à 80 infectés actifs, apparitions par petits groupes, aucune nouvelle vague ne s'empile sur une horde en cours, et les modèles zombies ne projettent pas d'ombres.
- **Direction des vagues** : plusieurs endroits (la vague se divise en groupes), tout autour, un côté au hasard, ou nord / sud / est / ouest.
- **Vagues automatiques** : désactivées, régulières, ou **la nuit seulement**.
- **Lancer une vague maintenant**, **arrêter les vagues** (annule la file, les brèches retardées et les renforts des Hurleurs; les infectés déjà sur la carte restent), **arrêter et supprimer les infectés**, remettre les compteurs à zéro.
- Les infectés frappent les soldats, civils, colons et structures construites. Les attaques de mêlée infligent directement leurs dégâts; les structures sont endommagées par le système de dégâts du FOB.
- **Leurre sonore** : coûte 4 ravitaillements, attire les zombies proches pendant 16 s, puis refroidit 30 s.
- **Mine improvisée** : coûte 8 ravitaillements, s'arme en 2 s, reste 65 s et explose au passage d'un infecté. Trois mines au maximum.
- **Spray anti-infection** : coûte 5 ravitaillements et soigne l'allié infecté le plus proche. Les morsures des marcheurs, coureurs et saboteurs infectent la cible : l'infection s'aggrave à chaque morsure (stades 1 à 3, ralentissement croissant, fièvre qui ôte des PV sans jamais descendre sous 20 % de vie) pendant 40 s. Un allié qui meurt infecté **se relève en infecté**; le spray le sauve.
- **Vagues thématiques** (40 % des vagues dès la 2, jamais avec un Titan) : meute de coureurs, nuée chimique (dès la 3), horde blindée (dès la 5) et **horde silencieuse** (dès la 3 : aucune alerte, apparition plus près, à repérer soi-même). Les vagues thématiques sont plus petites mais rapportent une prime majorée de 25 %. Désactivables dans le menu.
- **Barbelés** : coûtent 6 ravitaillements, ralentissent (×0,4, ×0,7 pour le Titan) et blessent les infectés dans la zone pendant 2 min. Trois au maximum.
- **Interface** : le compteur affiche le thème de la vague, la vie du Titan en pourcentage et le compte à rebours avant la prochaine vague automatique. Le total d'infectés tués est conservé d'une partie à l'autre.
- **Variantes de tenue** : les Infectés et Coureurs ont des vêtements et teintes de peau variés.
- **Réaction aux bruits** : les tirs des soldats et tourelles (rayon 45 m) et les explosions (jusqu'à 180 m) attirent les infectés qui n'ont pas de cible à moins de 10 m, pendant 8 s. Désactivable.
- **Plafond adaptatif** : le nombre maximal d'infectés actifs passe de 40 à 140 selon les images par seconde (départ : 80). Les infectés éloignés (niveau de détail réduit par le jeu) n'ont plus d'animation de démarche. Désactivable (plafond fixe à 80).
- **Alertes** : « Tourelle détruite par les infectés ! » quand un bâtiment tombe sous leurs coups.
- **Ciblage robuste** : un infecté change immédiatement de cible quand son bâtiment est détruit, et ignore 25 s une cible qu'il n'atteint pas (immobile depuis 6 s sans frapper) ou 60 s une structure qui ne perd aucun point de vie. Les coups de mêlée sur les structures sont des dégâts exacts, sans réduction d'armure. Degrés d'infection selon la blessure : légère (griffure de coureur, dérivant, hurleur), modérée (morsure de marcheur, saboteur, combinaison, porteur), chimique (acide du cracheur), grave (lacération de colosse ou de boss : ne guérit pas seule, transformation au bout de 2 min). Un civil touché (modéré ou plus) se transforme après 40 s sans soins. Les infectés vont seuls à l'Hôpital de campagne, y entrent (6 patients) et ressortent guéris après 8, 15, 20 ou 30 s selon le degré (option du menu F7). Nouvelles unités recrutables (menu F7, 4 max par type, apparaissent près de leur bâtiment) : Infirmier NBC (25 ravitaillements, Hôpital de campagne : immunisé, soigne l'infection des alliés à 5 m toutes les 10 s), Anti-émeute (30, tout bâtiment Zombie : bouclier, -40 % de dégâts des infectés), Brancardier (20, Décontamination ou Quarantaine : immunisé, +2 PV/s aux alliés à 4 m). Bâtiments « Zombie » (onglet Défense, sous-groupe Zombie) : Conteneur de quarantaine (guérit l'infection en 8 s à 6 m, plus de fièvre), Station de décontamination (guérison immédiate à 5 m et immunité 30 s), Hôpital de campagne (4 PV/s et guérison en 5 s à 12 m). Boss en alternance toutes les 5 vagues : Titan, Reine (engendre des coureurs toutes les 10 s), Mastodonte (charge les bâtiments pour 120 dégâts). Événements aléatoires : brèche latérale, nuée de coureurs, porteur de ravitaillement (+25 quand il est abattu). Nuit sanglante (12 % des vagues dès la 3e) : horde double, prime double. Un civil gravement infecté se transforme en infecté après 15 s s'il n'est pas soigné au spray. Les infectés appartiennent à la faction Bloomborn du jeu (voix de créature, plus de nom de bandit) et seule l'IA du mod les dirige. Une structure attaquée ne se répare pas tant que les infectés la frappent. Réglage du volume des sons (sauvegardé), cris espacés pour cracheurs, colosses, titans et hurleurs, coureurs qui gémissent parfois. Bilan de fin de vague (durée, tués par type, bâtiments perdus, alliés infectés, « vague parfaite »). IA anti-blocage à paliers (immobile 5 s sans frapper) : 1) cible ignorée et replacement, 2) contournement par un point libre aléatoire, 3) saut vers l'avant (14 m max). Un infecté coincé (immobile 6 s, ou près d'une ruine) est replacé sur la cellule libre la plus proche. `window.__zombiesDebug()` dans la console du navigateur décrit l'état de chaque infecté.
- **Butin** : chaque infecté tué rapporte du ravitaillement (Infecté/Coureur 0,3 … Colosse 2, Titan 12) et chaque vague survécue donne une prime de 4 + 2 × n° de vague. Désactivable dans le menu.
- **Réglages sauvegardés** : difficulté, direction, taille, vagues automatiques, sons, modèle, démarche et butin sont mémorisés dans le navigateur, ainsi que le record de vagues survécues.
- Une **brèche latérale** peut survenir pendant une vague : un petit groupe de dérivants et saboteurs apparaît après une alerte.
- **Compteurs** : numéro de vague, vagues survécues, infectés tués.
- **Modèle 3D de zombie** (`modele.js`) : le Hurleur est pâle et décharné, avec les côtes visibles, de longs membres, des vêtements en lambeaux et la gorge ouverte. Le Colosse est gris, chauve et hyper-musclé, avec des cicatrices, une bouche rugissante, un débardeur sous une chemise déchirée et des bottes. L'Explosif reprend le look d'un zombie militaire rétro : béret rouge à insigne doré, torse nu, treillis kaki, genouillères, mitaines et bottes. Son énorme ventre et ses pustules orange-jaune sont accentués par une géométrie lumineuse. Le Cracheur est une mutante pâle et voûtée, au long cou, à la mâchoire béante, aux dents acérées et aux tresses noires; elle porte un débardeur beige usé, un pantalon sombre, et crache une bave acide. Le Titan a une masse cornue. Le marcheur et le coureur gardent leur apparence habituelle. Désactivable dans le menu.
- **Démarche de zombie** : penchés en avant, de travers, une jambe qui traîne, à-coups de la tête. Désactivable dans le menu.
- **Sons** : grognements synthétisés, cri du Hurleur lorsqu'il appelle des renforts (audible sur toute la carte), rugissement du Titan et râle de mort. Le fichier du cri `sons/hurleur-appel.mp3` est de DRAGON-STUDIO, via Pixabay. Les voix sont des échantillons CC0 (dossier `sons/`), joués à des hauteurs variées : `gemissement-*` (Infectés, Saboteurs, Briseurs) et `mort-*` (râle de mort) viennent de « Zombie moans » de Darsycho; `colosse-*` (rugissements) et `titan-*` (voix graves) de « Big scary troll sounds » de Darsycho et du pack « 80 CC0 creature SFX » de rubberduck; `cracheur-*` (cris) et `crachat-*` (crachats d'acide) de rubberduck; `grognement-*` (Coureurs, Dérivants) du « Zomby sfx pack » de saturn91.dev. Tous ont été découpés et normalisés. Le Hurleur (voix d'appel) et l'Explosif gardent leur voix synthétisée, qui sert aussi de secours si un fichier ne se charge pas. Les grognements locaux varient selon la proximité. Tous les sons sont désactivables dans le menu.
- Un **Titan** (boss) accompagne la horde toutes les 5 vagues.

## Types d'infectés
- Infecté : lent et plus résistant que le Coureur; frappe au contact.
- Coureur : rapide et fragile; frappe au contact plus vite que le marcheur.
- Cracheur : annonce un petit nuage d'acide qui brûle et ralentit une zone pendant 4 s; les soldats doivent quitter leur couvert (dès la vague 2).
- Explosif : choisit les défenses regroupées, avertit 2,5 s avant la détonation et explose aussi après sa mort (dès la vague 3).
- Hurleur : appelle trois Coureurs toutes les 14 secondes (dès la vague 4); pendant son cri, il subit 2,5 fois les dégâts. Son appel s'entend sur toute la carte; arrêter les vagues coupe ses renforts.
- Colosse : encaisse 45 % des dégâts, privilégie les murs et leur inflige de lourds coups (dès la vague 5).
- Titan : boss des vagues multiples de cinq; annonce son piétinement, puis frappe une grande zone autour de lui.
- Briseur pressurisé : lent et résistant, frappe lourdement soldats et bâtiments (dès la vague 3).
- Dérivant : rapide et fragile, arrive par les flancs et traverse vite les lignes (dès la vague 4).
- Saboteur : choisit volontiers les structures et leur inflige davantage de dégâts (dès la vague 5).

Base technique : fantassins Zélotes du culte (corps à corps, sans peur), sans armes visibles; les modèles et capacités restent gérés par le mod. Les mines infligent des dégâts uniquement aux infectés du mod.
