# ADR 0062 — Les décisions du propriétaire : le jeu par onglets

Date : 2026-12-04 · État : acceptée (accord du propriétaire du 04/12/2026) · la place de la rangée
des rubriques, qu'il ne disait pas, est fixée par l'ADR 0130 : en haut, fixe, au même pixel et à la
même largeur sur toutes les pages, carte comprise · sa décision 1 (« Sept onglets ») est remplacée
par l'ADR 0134 : cinq onglets (Cellule, Carte, Héros, Récits, Plus)

Remplacé en partie par l'ADR 0170 (23/12/2026) : il n'y a plus de page du compagnon, il n'existe plus.

Remplacé en partie par l'ADR 0172 (23/12/2026) : six onglets, et chaque page a le sien.

Remplacé en partie par l'ADR 0067 (06/12/2026) : la conséquence « Changer de vue ramène en haut de
la page » ne vaut plus.

Remplacé en partie par l'ADR 0085 (09/12/2026), puis par l'ADR 0102 (14/12/2026) : au point 6, la
crise, le Léviathan et la zone anoxique ne sont plus en bandeau sous les compteurs, mais dans
l'icône « Alertes » ; l'attaque a sa bande, sous les compteurs.

Remplacé en partie par l'ADR 0177 (24/12/2026) : à la décision 4, la pastille d'un onglet ne
suffit plus, l'élément à toucher porte le point.

## Contexte

Le 04/12/2026, le propriétaire a écrit, mot pour mot :

> « Il faut fonctyionner par onglets. Sur le jeu, on doit beacoup trop défiler. Il faut arriver
> à garder un écran sans trop de défilement et beaucoup plus d'onglets à utiliser et naviguer
> pour avoir les pages voulues ou recherchées »

Mesures faites avant de proposer, sur une partie du jour 21 où tout est débloqué
(`scripts/video/partie-jour-20.json`). Un écran vaut 812 points de haut au téléphone
(375 × 812) et 800 sur ordinateur (1280 × 800).

| Écran                                         | Téléphone | Ordinateur |
| --------------------------------------------- | --------- | ---------- |
| La cellule, et les 11 boutons d'accès dessous | 1,9       | 1          |
| La goutte / l'océan                           | 2         | 1          |
| Les rivaux                                    | 2,5       | 1,4        |
| Recherche · évolutions de la cellule          | 4         | 2,6        |
| Recherche · troupes, gènes, compagnon         | 2,3 à 2,7 | 1,1 à 1,5  |
| Fiche Alliance                                | 4,7       | 4,6        |
| Fiche Concours                                | 3,4       | 3,4        |
| Fiche Rapports                                | 3,1       | 3,1        |
| Fiche Course à l'APEX                         | 1,8       | 1,8        |

Au téléphone, les quatre onglets de l'époque (Cellule, Goutte, Rivaux, Recherche) étaient
sous la page : sur la Recherche, il fallait descendre quatre écrans pour changer de vue.

Pendant que la proposition se préparait, il a ajouté, mot pour mot :

> « Quand on est dans des onglets, les recherches sont graphiquement bien organisées en
> graphiques, comme un arbre qui aurait plusieurs branches, facilement compréhensibles »

La proposition, avec ses maquettes, lui a été montrée le 04/12/2026 (artefact « Origins 27 —
les onglets », sources dans `capture\onglets\` hors du dépôt). Question posée : « Do you
approve these 7 tabs (bar at the bottom on phone, research drawn as a tree)? ». Sa réponse :
« Yes, build it ».

Une fois les onglets construits, avant toute mise en ligne, il a demandé, mot pour mot :

> « j'aimerai que tu me propose des visuels avant de lancer ça dans main »

On lui a montré des captures, avant et après, prises le 04/12/2026 (`capture\onglets\`, hors du
dépôt) : la cellule au téléphone avant les onglets (`avant\telephone-cellule-page-entiere`),
puis, avec les onglets, la cellule, les quêtes et l'alliance au téléphone
(`apres\telephone-1-cellule`, `telephone-4-quetes`, `telephone-7-alliance`) et la cellule sur
ordinateur (`apres\ordinateur-1-cellule`). Sa réponse :

> « c'est bien mieux on envoie »

Sur la première capture, les bâtiments autour de la cellule étaient pâles : revenir à l'onglet
Cellule rejouait leur apparition. C'est corrigé avant la mise en ligne ; la cellule et ses
niveaux restent toujours lisibles.

L'arbre de la recherche, construit ensuite (plan, R-146), lui a été montré avant toute mise en
ligne, le 05/12/2026, dans l'artefact « Origins 27 — l'arbre de la recherche » (sources dans
`capture\onglets\visuels-arbre\`, hors du dépôt). On y voit la rubrique Évolutions en liste
puis en arbre au téléphone, les arbres des Troupes et des Gènes, l'arbre sur ordinateur, et la
hauteur des pages (les Troupes et les Gènes y gagnent un peu de hauteur). À la question « Le
propriétaire valide-t-il l'arbre pour la mise en ligne ? », il a choisi la réponse proposée :

> « Oui, on envoie »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## Décision

1. **Sept onglets**, chacun avec un pictogramme qui dit son rôle (charte, § 7) et le nom de
   la page. Chacun n'existe qu'à partir du palier de sa première rubrique (table de
   déblocage) ; une rubrique pas encore débloquée n'existe pas.

   | Onglet         | Ses rubriques (sous-onglets)                                          |
   | -------------- | --------------------------------------------------------------------- |
   | I. Cellule     | la cellule et ses organites, rien dessous                             |
   | II. Carte      | la goutte puis l'océan · Événements · Calendrier                      |
   | III. Évoluer   | Cellule · Troupes · Gènes · Compagnon, dessinées en arbre             |
   | IV. Quêtes     | Quêtes du jour · Stock · Concours                                     |
   | V. Rivaux      | Rivaux · Défense · Rapports                                           |
   | VI. Classement | Puissance · Gazette · Votre espèce · Course à l'APEX · Muséum         |
   | VII. Alliance  | Nouvelles · Entraide · Techniques · Boutique · Politique · Discussion |

2. **Au téléphone, une barre fixe en bas de l'écran**, qui ne défile jamais. **Sur ordinateur**
   (1100 points et plus), la même liste en colonne à gauche, et la cellule reste visible en
   petit à droite quand un autre onglet est ouvert ; la toucher y ramène.
3. Tant qu'un seul onglet existe (le tout début), il n'y a pas de barre : la cellule seule.
4. Une pastille sur un onglet dit qu'une chose attend : un coffre prêt, une attaque, un
   rapport neuf, une mutation à portée, une tâche d'alliance. Depuis l'ADR 0177, une
   récompense porte aussi son point sur le bouton à toucher ; ce qui éteint chaque point est dans
   son tableau, et l'onglet Cellule reste à trancher.
5. **La recherche est dessinée en arbre** : le tronc en bas, une branche par famille, un
   médaillon par évolution avec son niveau ; toucher un médaillon montre sa fiche et son
   bouton.
6. Les fiches d'organite, le coffre, la fenêtre « Aller plus loin », « Ma partie », les mots du
   jeu, l'aide et la langue ne changent pas. Les alertes (attaque, crise, Léviathan, zone
   anoxique) restent en bandeau sous les compteurs.
7. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : chaque
   ouverture d'un onglet et d'une rubrique est comptée comme un geste (règle C-17), par jour
   et par palier, sans le joueur, avec les autres gestes de `packages/data/src/gestures.ts`.

## Lectures de notre part (proposition, pas de lui)

- La rubrique annoncée « Attaques reçues » s'appelle **« Défense »** : la page des rivaux
  rangeait déjà les attaques en route avec le bouclier, le mode absent et la nuit, qui
  servent tous à se défendre. Les attaques en route y sont toujours en tête.
- Le premier onglet de la barre reste toujours « Cellule », pour que la cellule ne soit
  jamais à plus d'un toucher (son goût : la cellule n'est jamais cachée).
- Le tronc de chaque arbre porte le nom de ce qui fait pousser ses branches : le Noyau pour
  les évolutions de la cellule, la Pouponnière pour les troupes, et un nom nouveau,
  « Génome », pour les gènes. Le compagnon reste une page simple : il n'a pas de branches.
- Dans l'arbre, l'arbre vient d'abord ; les phrases d'explication ne s'écrivent plus en clair :
  elles se replient derrière un « ? », en haut à droite de la page, et se lisent sous le titre
  une fois ouvertes. Ce qui manque pour agir reste écrit en clair. (Au début, ces phrases
  passaient sous l'arbre ; remplacé le 13/12/2026 par l'ADR 0097, point 6.)

## Livraison en deux temps

- La première livraison (plan, R-145) apporte les décisions 1 à 4, 6 et 7 : les onglets, leurs
  rubriques, les pastilles et la mesure. La rubrique Évoluer y garde ses listes d'aujourd'hui.
- L'arbre de la recherche (décision 5, et les deux dernières lectures ci-dessus) vient dans une
  seconde livraison (plan, R-146).

## Conséquences

- Les onze boutons empilés sous la cellule disparaissent : leurs fiches deviennent des pages
  dans leur onglet. Les fiches gardent leur code ; `SheetFrame` sait s'afficher en page.
- Changer de vue ramène en haut de la page (charte, § 6, « Bandeaux latéraux »). Remplacé le
  06/12/2026 par l'ADR 0067 : chaque page rouvre là où on l'avait laissée.
- Le guide des nouveautés (« Me montrer ») ouvre maintenant le bon onglet et la bonne rubrique.
- « Voir sur la carte », dans un rapport de combat (ADR 0063), ferme le rapport et ouvre
  l'onglet Carte, sur sa carte, centrée sur la case. Ce passage se compte deux fois, et c'est
  voulu : le geste `foeAtMap` dit d'où vient le joueur, l'ouverture de l'onglet et de sa
  rubrique se compte comme toute autre (`tabMap`, `rubChart`).
- Sur l'écran des statistiques du gardien, deux listes nouvelles : « Onglets ouverts » et
  « Rubriques ouvertes », sur 30 jours, avec la part de chacun.
- Le compte des gestes grandit : la base n'a rien à changer (un geste est un nom de 1 à
  24 lettres), le serveur accepte les nouveaux noms parce qu'il lit la même liste.
