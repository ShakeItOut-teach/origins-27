# ADR 0112 — Les décisions du propriétaire : les gènes en grille

Date : 2026-12-15 · État : acceptée (demande et réponses du propriétaire du 15/12/2026).
Remplace, pour la façon de choisir les gènes, la conception du palier 8
(`docs/specs/2026-11-24-palier-8-genes-et-lignees-design.md`) : le tirage de trois mutations
et l'achat d'un tirage au Plasmide. Conception : `docs/specs/2026-12-15-genes-en-grille-design.md`.

Remplacé en partie par l'ADR 0162 (23/12/2026) : la fenêtre du palier 2 annonce seulement les
gènes ; on les choisit dans leur page.

Changé en partie par l'ADR 0165 (23/12/2026) : au point 7, la lignée Mobilité, comme le gène
Flagelle, réduit les pertes au combat au lieu des trajets.

Remplacé en partie par l'ADR 0279 (01/01/2027) : les
premiers gènes attendent la première récolte, et se prennent un par un, chacun à la moitié du prix de la ligne.

## Contexte

Le propriétaire a demandé, mot pour mot :

> « quand on choisit deux genes on doit monter ces deux là. Un message averti, attention choix
> définitif. Mais arrivé au palier suivant on peut re choisir un génome de la ligne, exemple
> j'avais choisi la métabolisme rapide puis division rapide puis dormance. Et pareil pour le
> second, cela tire un trait, un lien entre les choix successif pour y dessiner un trait visible
> de nos choix et une fois la ligne validé de ses deux choix les deux restants deviennent grisés
> impossible à valider. »

Claude lui a proposé une lecture : une grille de 3 lignes sur 4 colonnes, une colonne par famille
(métabolisme, prédation, mobilité, résilience), une ligne par rang, la ligne 1 au palier 2 ; un
message « choix définitif » ; les gènes non pris de la ligne au gris ; un trait qui relie les
choix d'une ligne à l'autre. Puis il lui a posé sept questions. Les questions et les options
sont de Claude, pas de lui. Ce qui n'est pas entre guillemets n'est pas de lui.

1. « Combien de gènes prend-on à chaque ligne ? » Options : deux sur quatre (deux traits), ou un
   seul. Réponse : « Deux sur quatre ».
2. « Aujourd'hui un gène se possède ou pas, il n'a pas de niveau. Que voulez-vous dire par
   “monter” ? » Options : suivre ces deux traits, sans niveau ; ou donner des niveaux aux gènes.
   Réponse, écrite par lui :

   > « on garde comme ça mais on augmente réellement au ² le prix par ligne montée. Et la
   > dernière donne réellement de gros avantages et l'annonce de notre APEX via une fenêtre. »

3. « Avec la grille, que devient le tirage au hasard de 3 gènes, et l'achat d'un tirage au
   Plasmide ? » Options : fini, choix libre en payant le prix de la ligne, le Plasmide baissant
   ce prix (recommandé) ; ou garder le tirage. Réponse : « Fini, choix libre (Recommandé) ».
4. « 3 gènes d'une même famille ouvrent sa lignée, et 2 ou 3 gènes d'une famille ouvrent ses
   cellules filles. On garde ces deux règles ? » Options : garder les deux (recommandé) ; retirer
   la lignée. Réponse, écrite par lui :

   > « Ne faisons pas dépendre nos cellules filles de ces recherches, mais seulement pour
   > déterminer notre APEX ok ?
   > Les cellules filles seront débloquées grace au niveaux des bâtiments seulement »

5. « Le prix au ² par ligne montée : comment le lire ? » Options : la ligne × 1, × 4, × 9
   (recommandé) ; ou le carré du prix d'avant, avec l'exemple « 20, puis 400, puis 160 000
   protéines. Très vite inatteignable. » Réponse : « Le carré du prix d'avant ».
6. « À quels paliers s'ouvrent les trois lignes ? » Options : paliers 2, 5 et 8 (recommandé) ;
   ou 2, 8 et 11, la dernière ligne au jour 17. Réponse : « Paliers 2, 8 et 11 ».
7. « Le bonus de lignée (3 gènes de la même famille) : on le retire aussi ? » Options : le
   retirer (recommandé) ; le garder. Réponse : « On le garde ».

## Décision

1. **Une grille de 3 lignes sur 4 colonnes** (réponse 1, lecture validée). Deux gènes par ligne,
   choisis ensemble, pour toujours ; les deux autres sont écartés, au gris. Un message prévient
   avant : choix définitif.
2. **Les lignes s'ouvrent aux paliers 2, 8 et 11** (réponse 6), une à la fois, dans l'ordre.
3. **Plus de tirage** (réponse 3) : le joueur voit toujours les quatre gènes de la ligne et prend
   ceux qu'il veut. Les ordres `chooseMutation` et `buyMutation` sont refusés (`noOffer`,
   `noMoreMutations`, des codes que l'ancien site connaît) ; ils restent lisibles un temps pour
   un site resté ouvert sur l'ancienne version (C-16).
4. **Le prix d'une ligne est le carré du prix de la ligne d'avant** (réponses 2 et 5), pour les
   deux gènes ensemble. Le Plasmide garde sa baisse de prix (réponse 3).
5. **La dernière ligne donne de gros avantages, et sa validation annonce l'APEX dans une
   fenêtre** (réponse 2).
6. **Les gènes ne servent plus à ouvrir les cellules filles** (réponse 4) : elles s'ouvrent par
   leur palier, leur rang (organites et recherche au Réticulum) et leur branche. Les familles
   des gènes désignent la lignée de l'APEX.
7. **La lignée reste** (réponse 7) : trois gènes d'une famille l'ouvrent, avec le même avantage.

### Lecture de Claude, pas du propriétaire

- **Le placement des gènes.** Son exemple (Métabolisme rapide, puis Division rapide, puis
  Dormance) tombe sur une ligne 1, 2, 3 de la grille. La ligne 1 ne garde que des gènes utiles
  dès le palier 2 (règle n° 1 : une chasse n'existe pas encore). Pour qu'il y en ait un par
  famille, deux gènes changent de famille : la Poche digestive passe à la Prédation, la Voracité
  au Métabolisme. Le tableau est dans la conception, § 2.
- **Deux traits, dans l'ordre du joueur.** « Et pareil pour le second » : chaque trait suit une
  suite de choix. Le premier gène donné dans une ligne prolonge le premier trait, le second le
  second. Avant de valider, un bouton croise les traits. Le premier trait est un filet plein, le
  second un double filet : ils ne se distinguent jamais par la seule couleur (G-57).
- **« Le carré du prix d'avant »** : `prix(1) = base`, `prix(2) = base²`, `prix(3) = base⁴`. La
  ressource et la base sont celles de l'agent `equilibrage` (ci-dessous) : les protéines
  n'existent pas encore au palier 2.
- **La ligne 1 ne demande aucun organite** : elle remplace la mutation offerte du tutoriel, qui
  mène au palier 3. Les lignes 2 et 3 demandent le Plasmide, qui abritait déjà les mutations
  (ADR 0104).
- **« Monter »** : il n'y a pas de niveau de gène (« on garde comme ça »).
- **Les anciennes parties** gardent tous leurs gènes ; une ligne qui en a déjà deux est validée,
  la ligne ouverte est la première qui en a moins de deux (conception, § 5). Rien n'est effacé.
- **La lignée n'arrive qu'avec la ligne 3** (palier 11) : il faut la même colonne aux trois
  lignes.
- **La fenêtre du palier 2 se ferme** comme toutes les autres (G-17) : le choix reste à faire
  dans Évoluer › Gènes. L'onglet Évoluer, avec sa seule rubrique Gènes, arrive donc au palier 2
  au lieu du palier 4, sinon un joueur qui ferme la fenêtre ne pourrait plus atteindre le
  palier 3. La table de déblocage ne change pas : la rubrique suit `mutationChoice` (palier 2).
- **L'annonce de l'APEX** passe par une fenêtre (G-16 : ce qui arrive au joueur et qu'il doit
  voir), avec la gravure de sa lignée (ADR 0065). Elle attend qu'aucune autre fenêtre ne soit
  ouverte (G-18).

## Avis de l'agent `equilibrage`

L'agent a mesuré la grille avec les robots (10 graines, avant = ada27662) ; le détail est
au journal d'équilibrage du 15/12/2026.

- **Le prix est en sucre, base 20** : 20, puis 400, puis 160 000, moins la baisse du Plasmide.
  La ligne 1 se paie en 40 secondes de production, la ligne 2 en 3 à 5 minutes, la ligne 3 en
  7 à 8 heures et demie. Au-delà d'une base de 23, la ligne 3 ne tient plus dans la réserve
  (règle « ne jamais bloquer qui a les ressources »).
- **La ligne 3 donne de gros avantages** (réponse 2 du propriétaire) : Voracité +35 % (au lieu
  de +25), Essaimage −40 % (au lieu de −25), Dormance −25 % (au lieu de −15).
- **Recalages qui suivent** : la croissance des chantiers tardifs passe de 122 % à 120 %, les
  organismes simulés sortent des eaux à partir du jour 26 (au lieu de 25), le premier pas en
  mer coûte 76 de sucre (au lieu de 80) et le troisième 330 (au lieu de 255). Les cibles de
  l'ADR 0108 tiennent sans baisser un seuil.
- **Le placement dans la grille est bon** : les 9 lignées d'APEX restent atteignables. Les
  cellules filles sans gènes ne demandent aucune compensation.
- **Les robots** prennent les gènes d'économie aux lignes 1 et 2 ; le grand pilleur prend
  Division rapide et Harpons à la ligne 2. Le but « deuxième mutation en moins de 2 heures »
  n'a plus de sens (la ligne 1 en donne deux d'un coup) : il est remplacé par « une chasse
  gagnée en moins de 4 heures ».

**Ce qui reste ouvert, à trancher par le propriétaire :**

- **Le Flagelle et la lignée de la Mobilité ne valent rien** : au jour 17, les trajets sont
  déjà au plancher de −75 %. L'agent propose de les faire porter sur les pertes au combat
  (Flagelle −25 %, lignée −20 %). Ce n'est pas dans ce changement. **Tranché le 23/12/2026** :
  pertes au combat, −15 % et −10 % (ADR 0165).
- **Les gènes d'économie décident de l'APEX** : c'est une stratégie dominante.
- **Les joueurs moins assidus reculent au classement** face aux organismes simulés (le joueur
  de passage finit au rang 143,5 au lieu de 50) ; le pilleur ne sort des eaux que sept saisons
  sur dix. Les organismes simulés sont à recaler dans un lot à part.

## Mesure (règle C-17)

L'événement `genesChosen` (ligne, gènes) et le compteur `mutationsChosen` ; les gestes
`geneGrid`, `geneRowConfirm` et `geneTraitsSwap` ; la part des espèces par gène
(`mutationShares`), lue au serveur, qui dit quels gènes sont pris à chaque ligne.

## Conséquences

- `data` : `BALANCE.geneGrid` (paliers, prix), les mutations rangées par ligne, deux familles
  changées, les pourcentages de la ligne 3 ; `mutationOffer` et `mutationPrices` retirés ; le
  champ `genes` des cellules filles retiré ; l'ordre `chooseGenes` ; textes FR/EN.
- `core` : `gene-grid.ts` (ligne ouverte, prix, choix) ; le tirage retiré ; `genesMissing` et
  `familyTroop` retirés ; la sauvegarde garde sa forme (version 26) : `mutationOffer` reste,
  toujours vide, jusqu'au retrait des anciens ordres.
- `server` : l'ordre `chooseGenes` passe par le serveur, avec son test.
- `client` : la grille (une icône gravée par gène, le cadenas gravé), le gris, les deux
  traits, la confirmation, la fenêtre de l'APEX ; la fenêtre du palier 2 choisit la ligne 1.
  La grille est une figure dessinée : la règle G-02 de la charte ajoute `ui/GeneGrid.tsx` à la
  liste des fichiers où un `<svg>` est permis (ses médaillons et ses deux traits).
- `bots` : les robots choisissent leurs gènes par `chooseGenes`.
- La grille a ses propres icônes gravées (`game/glyphsGenes.ts`) ; l'arbre des évolutions n'a plus
  de gènes. La branche `centrosome-lisible`, qui redessine cet arbre, passe après celle-ci.
