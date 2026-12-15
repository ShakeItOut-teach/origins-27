# ADR 0111 — Les décisions du propriétaire : les gènes en grille

Date : 2026-12-15 · État : acceptée (demande et réponses du propriétaire du 15/12/2026).
Remplace, pour la façon de choisir les gènes, la conception du palier 8
(`docs/specs/2026-11-24-palier-8-genes-et-lignees-design.md`) : le tirage de trois mutations
et l'achat d'un tirage au Plasmide. Conception : `docs/specs/2026-12-15-genes-en-grille-design.md`.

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
   `noMoreMutations`, des codes que l'ancien site connaît) ; ils restent lisibles un temps pour un site resté ouvert sur l'ancienne version (C-16).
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
- **L'annonce de l'APEX** passe par une fenêtre (G-16 : ce qui arrive au joueur et qu'il doit
  voir), avec la gravure de sa lignée (ADR 0065).

## Avis de l'agent `equilibrage`

À venir dans ce même changement.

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
- `client` : la grille, le gris, le cadenas, les deux traits, la confirmation, la fenêtre de
  l'APEX ; la fenêtre du palier 2 choisit la ligne 1.
- `bots` : les robots choisissent leurs gènes par `chooseGenes`.
- Le dessin de l'arbre repris par la branche `centrosome-lisible` (pictogrammes et couleurs par
  branche) sera repris dans la grille une fois cette branche fusionnée.
