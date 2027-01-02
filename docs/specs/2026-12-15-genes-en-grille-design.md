# Les gènes en grille : conception

Date : 2026-12-15 · État : **demandé et tranché par le propriétaire** (ADR 0112). Les chiffres
sont ceux de l'agent `equilibrage` (§ 6). Remplace, pour la façon de choisir les gènes, la
conception du palier 8 (`2026-11-24-palier-8-genes-et-lignees-design.md`) : le tirage de trois
mutations et l'achat d'un tirage au Plasmide disparaissent, et les cellules filles ne demandent
plus de gènes.

## 1. Ce que le joueur vit

1. **Au palier 4** (ADR 0279 ; palier 2 avant), une fenêtre annonce que les gènes sont ouverts, avec un bouton qui mène à la
   rubrique Gènes (ADR 0162, qui remplace la première version de ce point : le choix s'y faisait).
   Elle se ferme comme toutes les autres (croix, Échap, voile ; G-17) ; fermée, elle ne revient pas
   pendant la visite, et le tutoriel et la pastille d'Évoluer mènent le joueur à la rubrique.
   Les deux premiers gènes se prennent un par un, chacun à la moitié du prix de la ligne, et une fois le
   guide du départ fini (ADR 0279, point 6).
   Dans la rubrique, la page dit de choisir deux gènes, que ce choix décide de l'APEX, sans dire
   lequel, et qu'il est définitif. Chaque gène de la ligne montre son effet, en icône et en chiffre.
   Le joueur en touche deux : le premier touché commence son premier trait, le second son second
   trait. Il peut les croiser avant de valider.
2. Il touche « Prendre ces deux gènes ». Une confirmation dit : « Choix définitif : les deux
   autres gènes de cette ligne ne pourront plus être pris. » et le prix. Il confirme ou revient.
3. Les deux gènes sont à lui. Les deux autres de la ligne passent au gris, en pointillé, avec le
   mot « Écarté » : on ne peut plus les prendre.
4. **Dans l'onglet Évoluer, rubrique Gènes**, ouverte dès le palier 4, la grille entière :
   trois lignes de quatre gènes, une colonne par famille, chaque gène avec son icône gravée. Les
   lignes pas encore ouvertes portent le cadenas gravé et disent quand elles s'ouvrent.
5. **Au palier 8**, la deuxième ligne s'ouvre ; **au palier 11**, la troisième. Le joueur
   choisit de nouveau deux gènes, n'importe lesquels de la ligne, même dans une autre colonne
   (« j'avais choisi la métabolisme rapide puis division rapide puis dormance »).
6. **Deux traits visibles** relient ses choix de ligne en ligne : le premier trait passe par ses
   premiers choix, le second par ses seconds. Les deux traits ne se distinguent pas par la seule
   couleur : le premier est plein, le second double (G-57).
7. **La troisième ligne validée**, une fenêtre annonce son APEX : la lignée qui sortira des eaux,
   sa gravure et son nom. Les gènes sont tous choisis : l'APEX ne changera plus.

## 2. La grille

Une colonne par famille, dans l'ordre de `GENE_FAMILIES` ; une ligne par rang.

| Ligne (palier) | Métabolisme        | Prédation       | Mobilité        | Résilience          |
| -------------- | ------------------ | --------------- | --------------- | ------------------- |
| 1 (palier 4)   | Métabolisme rapide | Poche digestive | Cils vifs       | Paroi épaisse       |
| 2 (palier 8)   | Économe            | Harpons         | Division rapide | Plaques de cuirasse |
| 3 (palier 11)  | Voracité           | Essaimage       | Flagelle        | Dormance            |

- Les douze gènes restent les mêmes, avec le même effet et le même dessin sur la cellule. La
  ligne 1 ne garde que des gènes qui servent tout de suite : aucun ne parle d'une chasse ou
  d'une cellule fille, qui n'existaient pas encore au palier 2, où elle s'ouvrait avant l'ADR 0279 (règle n° 1).
- **Deux gènes changent de famille** pour cela : la Poche digestive passe à la Prédation (elle
  digère la proie), la Voracité au Métabolisme (l'appétit). Sans ce changement, la Prédation
  n'aurait eu aucun gène utile à l'ouverture.
- **La troisième ligne donne de gros avantages** (« la dernière donne réellement de gros
  avantages ») : ses quatre pourcentages sont relevés (§ 6).

## 3. Les règles

- **Une ligne à la fois, dans l'ordre.** La ligne ouverte est la première qui a moins de deux
  gènes ; elle ne s'ouvre qu'à son palier. On ne choisit jamais dans une ligne plus haute.
- **Deux gènes par ligne, choisis ensemble, pour toujours ; ceux de la ligne 1 aussi un par un (ADR 0279).** L'ordre `chooseGenes` porte les
  gènes dans l'ordre du joueur : le premier prolonge le premier trait, le second le second trait.
  Une fois la ligne validée, ses deux autres gènes sont écartés.
- **Le prix d'une ligne est le carré du prix de la ligne d'avant** (« Le carré du prix d'avant ») :
  `prix(1) = base`, `prix(2) = base²`, `prix(3) = base⁴`, pour les deux gènes ensemble. Le
  Plasmide garde sa baisse de prix (ADR 0104), appliquée au prix de la ligne.
- **La ligne 1 ne demande aucun organite** : elle remplace la mutation offerte du
  tutoriel. **Les lignes 2 et 3 demandent le Plasmide** (ADR 0104, décision 3A), qui
  abritait déjà l'achat des mutations.
- **Plus de hasard** (ADR 0018) : aucun tirage ne choisit ce que le joueur voit ; les quatre gènes
  de la ligne sont toujours là.
- **La lignée reste** (« On le garde ») : trois gènes d'une même famille, donc la même colonne aux
  trois lignes, ouvrent sa lignée, avec le même avantage qu'avant. Elle n'arrive donc qu'avec la
  ligne 3.
- **Les familles désignent l'APEX** : la lignée de la terre ferme se lit toujours sur la famille
  la plus forte, nuancée par la seconde (`apexLineage`, inchangé).
- **Les cellules filles ne demandent plus de gènes** (« Les cellules filles seront débloquées
  grace au niveaux des bâtiments seulement ») : une cellule fille s'ouvre par son palier, son
  rang (les organites et la recherche au Réticulum) et sa branche des 27 chemins. Le champ
  `genes` des cellules filles, `genesMissing` et `familyTroop` disparaissent.

## 4. Les traits

- Le premier trait relie le premier gène de chaque ligne validée, le second trait le second.
  « Premier » et « second » sont l'ordre dans lequel le joueur les a donnés, gardé tel quel dans
  `state.mutations`.
- Avant de valider une ligne, le trait se prolonge en pointillé jusqu'aux gènes touchés ; un
  bouton « Croiser les traits » échange les deux.
- Les traits sont dessinés dans la grille, entre les médaillons, en gravure : filet plein pour le
  premier, double filet pour le second (G-46).

## 5. Les anciennes parties

Les parties en cours ont des gènes tirés au sort. La sauvegarde ne change pas de forme (elle
reste en version 26) : la grille se lit sur la liste des gènes portés, dans leur ordre.

- les gènes déjà portés restent tous, dans leur ordre : rien n'est retiré ;
- une ligne qui a déjà deux gènes ou plus est validée ; ses autres gènes sont écartés ;
- la ligne ouverte est la première qui en a moins de deux : il y reste un ou deux gènes à
  prendre, au prix entier de la ligne ;
- une mutation offerte et pas encore choisie (`mutationOffer`) ne se propose plus ; le champ
  reste dans la sauvegarde (C-16) et s'efface au premier choix dans la grille.

Les ordres `chooseMutation` et `buyMutation` restent lisibles par le serveur, pour un site resté
ouvert sur l'ancienne version (C-16) ; le moteur les refuse avec un code que l'ancien site connaît
déjà : `noOffer` pour le choix, `noMoreMutations` pour l'achat. Ils seront retirés dans une
mise en ligne suivante, avec le champ `mutationOffer`.

## 6. Les chiffres (agent `equilibrage`)

Prix en sucre, base 20 : 20, 400, 160 000, moins la baisse du Plasmide. Ligne 3 : Voracité
+35 %, Essaimage −40 %, Dormance −25 %. L'avis complet et ce qui reste à trancher sont dans
l'ADR 0112 ; les mesures avant et après dans le journal d'équilibrage du 15/12/2026.

## 7. La mesure (règle C-17)

- L'événement `genesChosen` porte la ligne et les deux gènes ; le compteur `mutationsChosen`
  compte toujours les gènes pris.
- Les gestes `geneGrid` (la grille ouverte), `geneRowConfirm` (la confirmation montrée) et
  `geneTraitsSwap` (les traits croisés) se comptent ; `genesOpen` (l'annonce montrée) et
  `genesOpenGo` (la page ouverte depuis elle) aussi (ADR 0162).
- La part des espèces par gène (QV-18, `mutationShares`) se lit toujours au serveur : elle dit
  quels gènes sont pris à chaque ligne.
