# Charte d'Origins 27 — l'identité « Atlas »

Choisie par le propriétaire le 25 novembre 2026, parmi trois directions (voir l'ADR 0014).
**Tout ce qui se voit dans le jeu et autour du jeu suit cette charte** : écrans, icône, planches
d'APEX, page de présentation, vidéo, images pour les réseaux.

La même charte existe en artefact « Design System » (avec les aperçus des composants) :
<https://claude.ai/artifact/XwvgaSx7AFVYga3nwQ9E9s>. En cas d'écart, **ce fichier fait foi**
et l'artefact est corrigé.

**Les règles strictes sont à la partie 13 (G-01 à G-59).** Chacune dit « toujours » ou « jamais »
et comment elle se vérifie ; un changement qui en enfreint une ne sort pas. Les planches de ces
règles, avec les questions au propriétaire : <https://claude.ai/artifact/SdFpi16pdg7pCHPnzEcAgT>.

## 1. L'idée, en une phrase

> Origins 27 est un atlas d'histoire naturelle gravé au XIXᵉ siècle, dont les planches sont vivantes.

Trois mots : **gravé, savant, patiné.**

Ce qu'on doit reconnaître au premier coup d'œil :

1. **La planche noire.** Tout ce qui vit (la cellule, la carte) est gravé en clair sur un disque
   noir, cerclé d'un double filet et d'un cercle gradué.
2. **Le trait de gravure.** De l'encre, des hachures pour l'ombre, du pointillé pour la matière.
   La couleur n'est qu'un lavis d'aquarelle, posé un peu à côté du trait.
3. **La page d'atlas.** Titres en Spectral gras, numéros de planche en chiffres romains, légendes
   « Fig. 1. — », lignes de sommaire à points de conduite.

## 2. Ce qu'on ne fait plus

L'ancienne apparence (carnet de laboratoire) a été jugée générique. Ne reviennent pas :

- le papier quadrillé ;
- les ombres dures décalées sous les boutons et les cartes (sur le papier, jamais d'ombre ;
  sur la planche noire, voir « Le relief ») ;
- l'italique à empattements partout, le fond crème avec un accent rouille ;
- les boutons en pilule, les coins très arrondis ;
- les dégradés de couleur, les halos lumineux, les émojis ;
- une forme pleine et colorée sans trait d'encre autour.

## 3. Couleurs

Les valeurs vivent dans `packages/client/src/theme/tokens.css` (et dans `jetons.json`, à côté
de ce fichier, pour les outils). Aucune couleur n'est écrite ailleurs.

| Jeton          | Valeur    | Nom            | Rôle                                                               | Contraste sur le papier |
| -------------- | --------- | -------------- | ------------------------------------------------------------------ | ----------------------- |
| `--paper`      | `#EDE6D6` | Papier         | Le fond de toutes les pages.                                       | —                       |
| `--paper-deep` | `#E0D7C3` | Papier foncé   | Un bouton éteint, une zone en retrait. Texte à l'encre seulement.  | —                       |
| `--ink`        | `#1E1B18` | Encre          | Texte, traits, filets.                                             | 13,8                    |
| `--ink-soft`   | `#5A5148` | Encre pâle     | Légendes, texte secondaire.                                        | 6,2                     |
| `--prussian`   | `#1D4F73` | Bleu de Prusse | **Agir** : le bouton principal, ce qui est choisi.                 | 7,0                     |
| `--madder`     | `#A63D60` | Garance        | **Alerter** : ce qui manque, ce qui menace.                        | 4,9                     |
| `--verdigris`  | `#356B5E` | Vert-de-gris   | **Gagner** : production, vie, ce qui pousse.                       | 4,9                     |
| `--gamboge`    | `#D9A520` | Gomme-gutte    | **Récompenser** : coffres, niveaux. Jamais en texte sur le papier. | 1,8 (fond seulement)    |
| `--plate`      | `#14110E` | Planche noire  | Le fond des vues vivantes.                                         | —                       |
| `--bone`       | `#F1EBDD` | Os             | Le trait et le texte sur la planche noire.                         | 15,8 sur la planche     |

Règles :

- **Une teinte, un rôle.** Le bleu de Prusse ne sert pas à décorer ; la garance ne sert pas à un bouton (sauf la bande de l'attaque, ADR 0102).
- **Alliés, neutres, ennemis** (demande du propriétaire, 28/11/2026) : bleu, blanc, rouge. Les
  jetons `--ally` (bleu de Prusse), `--neutral` (os) et `--enemy` (garance) renvoient aux teintes
  ci-dessus ; sur la planche noire, `--plate-ally`, `--plate-neutral`, `--plate-enemy`. Dans les
  listes, une icône gravée de 20 px devant le nom (demande du propriétaire du 15/12/2026,
  ADR 0121) : la bannière de l'Alliance pour l'allié, la mire des rivaux pour l'ennemi, rien pour
  le neutre. Dans la liste des rivaux, elle se pose au coin de la vignette, sur une étiquette de
  papier au filet. Sur l'océan, un cerne autour de l'organisme, double pour l'ennemi.
  C'est le seul emploi décoratif permis du bleu et de la garance : ils disent qui est qui.
- Sur la gomme-gutte, le texte est à l'encre (contraste 7,6). Sur le bleu de Prusse et la
  garance, il est couleur papier (7,0 et 4,9).
- Sur le papier foncé, la garance et le vert-de-gris ne passent plus (4,2 et 4,3) : texte à l'encre.
- **Sur la planche noire, les quatre teintes sont éclaircies** (elles seraient trop sombres) :
  `--plate-prussian` `#8FB4CF`, `--plate-madder` `#D98BA6`, `--plate-gamboge` `#E6B94A`,
  `--plate-verdigris` `#8DBFAF`, plus `--plate-moss` `#B9C48A` pour le plancton. Elles ne servent
  nulle part ailleurs, sauf dans les icônes gravées d'un bouton ouvert, qui est lui aussi une
  planche noire (ADR 0089). PixiJS les lit dans `packages/client/src/cell/plate.ts`. Sous une
  gravure posée sur la planche, le trait d'ombre est `--plate-shadow` `#000`, plus noir qu'elle.
- **Le nuancier de la cellule** (ADR 0075) : six pigments d'aquarelle (garance, ocre, vert de
  vessie, vert-de-gris, cobalt, violet de Mars), la teinte que le joueur donne à sa cellule. Pour
  chacun, trois jetons : `--pigment-<id>` (la pastille mate sur le papier), `--pigment-<id>-edge`
  (son bord, plus foncé) et `--pigment-<id>-wash` (son lavis sur la planche noire), de la teinte
  de `PIGMENT_HUES` (`packages/data/src/pigments.ts`). Ils ne servent qu'au nuancier, à la
  page de naissance et au lavis d'un organite sur la lame (ADR 0134). La pastille prise porte le double filet.
- **Les branches de l'arbre des évolutions** (ADR 0120) prennent les teintes de rôle : garance pour
  le combat, bleu de Prusse pour la défense, vert-de-gris pour la récolte, comme les familles de la
  grille des gènes. La teinte va au lavis de l'icône de la branche et des dessins de ses évolutions,
  à sa tige entre les cercles et à sa courbe jusqu'au tronc, jamais aux textes ; un dessin la
  double toujours (G-57).
- Deux états qu'on doit distinguer diffèrent aussi par la forme ou par un mot, pas seulement
  par la teinte.
- Les anciens noms (`--eosin`, `--algae`, `--iodine`, `--slide`, `--lens-*`, `--on-dark`,
  `--grid`) restent des renvois vers les nouveaux, pour le code déjà écrit. Le code neuf
  emploie les nouveaux noms.

## 4. Typographie

| Usage              | Police                              | Réglage                                                           |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------- |
| Titres             | **Spectral** gras (`--font-title`)  | Sans capitales, graisse 600, sans interlettrage.                  |
| Texte, boutons     | **Spectral** (`--font-text`)        | 17 px, graisse 500, interligne 1,35 ; 600 pour les boutons.       |
| Légendes de figure | Spectral italique                   | 14 à 15 px, graisse 500, encre pâle. « Fig. 1. — Votre cellule. » |
| Chiffres           | **IBM Plex Mono** (`--font-number`) | Graisse 500, chiffres alignés. Toujours pour une quantité.        |
| Étiquettes         | Spectral, capitales                 | 12 à 13 px, interlettrage 0,12 em.                                |

Échelle des tailles : 12 · 13 · 15 · 17 · 19 · 23 · 34 · 40 px. Pas de taille entre deux.

- Jamais de Spectral en graisse 400 : trop fine sur un téléphone (retour du propriétaire ; choix
  de notre part, 13/12/2026 : il a écrit « lisibilité des écritures trop fine »). Le texte courant
  est en 500, les boutons et les mots forts en 600.
- Les titres sont en Spectral gras, sans capitales (choix A du propriétaire, 15/12/2026 : « A,
  Spectral », ADR 0117). Un titre s'écrit comme une phrase : une majuscule au début et aux noms
  propres. Le jeu ne charge plus le Bodoni ; seuls la page de présentation et le film l'emploient
  encore, jusqu'à leur refonte.
- Les polices sont embarquées dans le jeu (`@fontsource`), jamais chargées depuis un autre site.

## 5. Espacements, filets, formes

- Espacements : 4 · 8 · 12 · 16 · 24 · 32 px (`--space-1` à `--space-6`).
- **Le papier patiné** (`--paper-grain`, ADR 0064) : un grain très fin et quelques taches
  plus larges, à peine visibles, posés sur le papier de toutes les surfaces
  (`background: var(--paper) var(--paper-grain)`). C'est une texture dessinée par le
  navigateur, pas une image à charger. Jamais sur la planche noire.
- **Le filet** (`--line`) : un trait d'encre de 1,5 px. Il sépare, il encadre.
- **Le double filet** (`--shadow`, `--shadow-big`) : un filet, un mince intervalle de papier,
  un second filet. Il remplace toute ombre. Il entoure ce qu'on peut toucher ou ce qui compte.
- **Le filet double horizontal** (`border-top: 3px double`) : en tête et en pied de page, comme
  dans un livre. Sous la bande du haut de l'écran, et en haut de chaque fiche (4 px).
- **Les points de conduite** : entre un mot et son chiffre, une ligne pointillée, comme dans
  un sommaire.
- Coins : 2 px (`--radius`). Seuls les médaillons (boutons ronds des organites, planche noire) sont ronds.
- Zone tactile : 48 px (`--touch`), jamais moins de 44.

## 6. Composants

Les aperçus sont dans l'artefact « Design System ». Les règles :

| Composant            | Règle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bouton principal     | Fond bleu de Prusse, texte papier, double filet. Un seul par écran. Enfoncé : le double filet se resserre et le bouton descend d'un point.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Bouton discret       | Fond papier, texte encre, filet simple.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Bouton éteint        | Fond papier foncé, texte encre pâle, filet en pointillé, sans double filet. Il dit toujours ce qui manque.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Onglets              | La barre des cinq onglets du jeu (ADR 0062, ADR 0134) : au téléphone, posée en bas de l'écran, elle ne défile jamais ; l'onglet ouvert est à l'encre ; un filet entre deux onglets. Une icône gravée par onglet et par rubrique, sans texte (ADR 0089) ; sur un écran large, la colonne des onglets (pas la rangée des rubriques) écrit le nom à côté de l'icône. Au besoin, la rangée encadrée des rubriques de l'onglet, juste sous les compteurs : fixe, au même pixel et à la même largeur (640 px au plus) sur toutes les pages, carte comprise, qu'on ait défilé ou non (ADR 0130). La page défile dessous ; l'océan passe dessous, et ses boutons commencent sous elle. Ce qui attend s'y lit par un petit carré : garance pour une menace ou une tâche, gomme-gutte pour une récompense ; son nombre est aussi dit à voix haute.                       |
| Compteur             | Le chiffre en Plex Mono, son nom dessous en légende ; le gain en vert-de-gris, le manque en garance. Les compteurs sont épinglés en haut de l'écran (ADR 0085) et passent à la ligne plutôt que d'être coupés. Dans cette barre, l'icône dit la ressource : le nom n'est écrit que pour le seul compteur du début et pour « Plein » (à la place du gain), et il est toujours dit à voix haute. Sous chaque ressource, « max … » dit ce que la réserve garde au plus (ADR 0098). La barre ne se touche pas : le doigt passe au travers, sauf sur un compteur de ressource, qui ouvre sa fiche (ADR 0098), et sur la bande de l'attaque. Dans l’océan, c’est la même barre, devant la carte, sans le gain par minute, d’ordinaire sur une ligne ; « Plein » y reste écrit, sans « max … », et l’océan descend quand les compteurs passent à la ligne (ADR 0091). |
| Bande de l'attaque   | Une attaque annoncée (ADR 0102) : une rangée de la barre des compteurs, sur chaque écran. Papier, texte garance, filet double de 3 px garance ; le pictogramme d'alerte, « Une attaque approche », le temps qui reste en Plex Mono. Survol : papier foncé, texte à l'encre. Appuyée : elle descend d'un point et son filet se resserre. Un toucher ouvre l'océan centré sur la cellule, sans marque, et sa fiche (avant l'océan, la fiche seule). C'est la seule exception écrite à G-10, à G-46 et à « la garance ne sert pas à un bouton ».                                                                                                                                                                                                                                                                                                                  |
| Repère               | Une icône carrée de papier, coins de 2 px, dans la barre du haut, en ligne, juste à gauche de la bouée (ADR 0085, ADR 0128), au téléphone comme à l'ordinateur : les alertes (garance), le tuto en cours, les événements. Ce qu'elle porte se lit par un petit carré ; son nombre ou son étape est aussi dit à voix haute. Ce qu'elle ouvre se pose sous la barre, à droite, sans voile, devant la rangée des rubriques et la page : rien ne bouge dessous (ADR 0130). Trois repères à la fois se serrent : 4 px entre eux, et 44 px de côté sur un écran de moins de 375 px.                                                                                                                                                                                                                                                                                  |
| Ligne de sommaire    | Mot, points de conduite, chiffre. Toute la ligne se touche (48 px de haut).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Étiquette            | Petit rectangle de papier cerclé d'un filet, chiffres en Plex Mono (« Niv. 2 »).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Page                 | Un écran de papier (rivaux, recherche, rapports) est une page d'atlas. Une page d'onglet commence en haut, par son contenu, juste sous la rangée des rubriques qui dit déjà où l'on est : ni « Planche », ni titre écrit, ni double filet, ni phrase d'en-tête (ADR 0128). Son titre reste lu à voix haute et lui donne son nom. En arrivant d'un organite touché, le bandeau d'arrivée se pose en haut (voir plus bas). Sur les pages d'Évoluer, le « ? » de l'aide est à droite, sur la ligne du bandeau, ou seul sur une ligne courte. Une fiche, elle, garde son titre. Dessous, des lignes séparées par un filet fin — **jamais de boîtes empilées**. Un intertitre : petites capitales entre deux filets.                                                                                                                                                |
| Vignette de rival    | Petite planche noire de 48 px, la cellule du rival gravée dans sa teinte ; sa silhouette vient de son nom et ne change jamais. Un allié ou un ennemi y porte sa marque au coin, sur une étiquette de papier au filet (ADR 0121).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Signe de marge       | Dans un journal, un signe dit l'issue avant les mots, par sa **forme** autant que sa couleur : disque plein (gagné), losange vide (perdu), anneau (récolte).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Bandeaux latéraux    | Sur un écran large (1100 px et plus), deux bandeaux verticaux qui ne défilent pas : à gauche la colonne des onglets, à droite la cellule en petit (la toucher y ramène) puis les accès du moment. Sur la carte, l'océan prend tout l'écran et passe sous la colonne ; ses boutons se rangent à côté. Au téléphone ils n'existent pas : la barre des onglets est en bas. Changer d'onglet rouvre chaque page là où on l'avait laissée ; la cellule, toujours en haut (ADR 0067).                                                                                                                                                                                                                                                                                                                                                                                |
| Fiche                | Feuille de papier patiné qui monte du bas, filet double en haut, titre en Spectral gras. Jamais d'ombre dessous.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Planche noire        | Disque noir, double filet, cercle gradué ; trait couleur d'os ; échelle « 10 µm ». Autour, sur le papier, une couronne graduée à l'encre : un trait fin tous les 2°, un trait long tous les 10° (`--plate-ring-fine`, `--plate-ring-long`). Dessous, sa légende : « Fig. 1. — Votre cellule, vue au microscope. » ; sous la goutte, « Fig. 2. — Vue dans une goutte de notre environnement proche. ». La goutte et le microscope ont la même taille et la même place à l'écran : changer d'onglet ne fait pas sauter la cellule (ADR 0097). Une fois les organites ouverts, la planche de la Cellule est posée au milieu de la lame et en prend les 4 cases sur 6 : elle est alors plus petite que la goutte (ADR 0134).                                                                                                                                       |
| Médaillon d'organite | Sur la lame de la Cellule (ADR 0134), un rond de papier posé sur une case du tour de la grille, à la taille de la case, filet couleur d’os ; dedans, la gravure de l'organite (§ 7), son lavis s'il en a un ; un organite en chantier montre sa gravure pâle qui s'encre au rythme du minuteur. **Son niveau se lit d'un coup d'œil** : une petite étiquette de papier accrochée en bas. Le Noyau reste au centre de la cellule : un double cercle transparent, son pictogramme gravé de 40 px, on voit le noyau gravé à travers. **Le toucher mène à ce que l'organite abrite** (ADR 0125) : sa page (le Plasmide aux évolutions, la Paroi à la défense, les Cils, l'appareil de Golgi et le Lysosome à la carte…), sous son bandeau d'arrivée. Sans page ouverte, ou pas encore bâti, il ouvre sa fiche.                                                     |
| Bandeau d'arrivée    | En haut de la page où mène un organite touché (ADR 0125, ADR 0128), un bouton discret aussi large que la page, le « ? » de l'aide à sa droite (ouverte, sa phrase passe dessous, sur toute la largeur) : son pictogramme de 32 px, son nom, son niveau sur une étiquette, et « Améliorer » souligné à droite (« Ouvrir » au plus haut niveau). Le toucher ouvre la fiche de l'organite. Il n'est là qu'en arrivant de l'organite : changer d'onglet ou de rubrique le retire, et la page recommence par son contenu. Sur la carte, il se pose en bas, juste au-dessus de la barre des onglets, à la largeur de la rangée des rubriques ; les boutons du bas de l'océan montent d'autant (ADR 0130).                                                                                                                                                            |

## 7. Illustration

**Tout dessin est une gravure**, les figures des APEX comprises : faites avec Gemini, elles
sont redevenues des gravures au choix du propriétaire (ADR 0065, plus bas). Les règles, dans l'ordre où on dessine :

1. **Le trait d'ombre** : la forme en encre, décalée de 2 px vers le bas à droite.
2. **Le papier** : la forme remplie couleur papier, qui cache ce qui est derrière.
3. **Le lavis** : une seule teinte, floue, décalée de 3 à 4 px, opacité 0,4 à 0,6. Il déborde
   un peu, comme sur une gravure coloriée à la main.
4. **Les hachures** : des traits parallèles de 0,9 px, espacés de 5 à 7 px, plus serrés vers
   le bas de la forme ; croisés dans l'ombre la plus forte.
5. **Le pointillé et les écailles** : pour la matière (peau), plus serrés vers le bord. Le
   cytoplasme de la cellule est fait de vésicules, de petites bulles vides au trait (ADR 0095).
6. **Le contour** : 2,2 à 2,6 px pour le premier plan, 1,7 à 1,9 px pour l'arrière-plan.

Les parties à l'arrière-plan (membres du fond) sont entièrement hachurées et lavées de vert-de-gris.

**Les cellules filles** (ADR 0107) : une silhouette gravée par cellule fille, fidèle à son modèle
vivant, tête vers la droite. Son lavis dit son rôle : garance pour qui frappe, bleu de Prusse pour
qui défend, vert-de-gris pour qui file, gomme-gutte pour qui porte, encre pâle pour qui fait les
deux. Ses cils, son fouet, ses pattes ou sa queue sont des morceaux à part, qui battent quand elle
est vivante (au Centrosome, au plus 12 choses à la fois). Un morceau qui bouge garde la teinte de
son lavis, mais pas son flou, et la cellule fille qui nage aussi : jamais une forme floutée qui
bouge (G-54). À 24 px, ce flou fait un demi-point.

**Le Centrosome sans texte** (ADR 0131) : chaque cellule fille tient sur deux lignes, séparées
d'un filet fin. La première : sa silhouette de 24 px, son nom, et combien on en a, à droite. La
seconde, en signes de 20 px et en chiffres Plex Mono : l'attaque (une pointe qui perce une
membrane), la défense (l'écu de la rubrique Défense), le temps de naître (une montre de poche), et
le prix à droite, aux signes des ressources ; le nombre qu'on en a est une couvée de trois
cellules. Toucher une ligne la choisit, sa fiche ne s'ouvre plus : la barre du bas, collée, la
fait naître par lot (+1, +10, +100, Max). Les niveaux pas encore recherchés suivent, du plus bas
au plus haut : leurs silhouettes grises sur le papier foncé cerclé de pointillés (G-07, G-12),
avec leur étiquette de niveau (G-06), chacune sous un petit cadenas gravé, sans ce qu'elle vaut ;
dessous, ce qui manque pour les ouvrir. Un « ? » en tête dit ce qui est requis pour les ouvrir, et
ce que veut dire chaque signe.

Sur la carte, un groupe en route montre au plus trois silhouettes, pertes comprises, avec leur rang,
tête toujours à droite, gravées pour la planche noire (trait couleur d'os, lavis éclaircis), sans
rond de papier dessous ni ombre (le groupe bouge au choc, G-54). L'hexagone du butin garde la teinte du
compteur de sucre. Le camp se
lit au cerne : simple, bleu de Prusse, pour le joueur ; double, garance, pour l'ennemi. Le groupe
ne cache jamais la cellule du joueur, ni la proie qu'il faut toucher pendant le combat (ADR 0107).

**L'APEX en unité de combat** (ADR 0116, choix du propriétaire du 15/12/2026 : « Proposition C ») :
au tournoi, l'APEX qui combat parmi ses cellules filles se montre par **sa gravure**, la même que
sa planche, recadrée sur l'animal et réduite à la taille d'une cellule fille (32, 24 ou 20 px),
tête à droite comme elles (`ui/ApexUnitIcon.tsx`). Elle bouge comme elles, selon sa posture. Les
cellules filles de son armée se montrent alors **deux fois plus petites** : 16, 12 ou 10 px, leur
rang à côté d'elles, jamais dessus. C'est la seule icône qui n'est pas gravée par `engrave.ts`
(écart voulu à G-01, G-04, G-05 et G-06). Sur la planche noire, sa gravure est cernée d'un trait net
couleur d'os, sans flou (choix du propriétaire : « 2, cerne couleur d'os »).

**Les organites sur la lame** (ADR 0134) : une gravure par organite, faite par le propriétaire
avec Gemini et ChatGPT, dans le style d'atlas de cette section, sur fond blanc. Le fond blanc est
rendu transparent et l'image est écrite en WebP, réduite à 192 points (de 9 à 16 Ko chacune),
dans `packages/client/public/organites/organite-<id>.webp` (chemin dans
`src/game/slideGravure.ts`). Les originaux sont hors du dépôt, dans `refonte-ux\gravures\`, avec
l'outil de nettoyage (`refonte-ux\gravures\nettoyer-lot.cjs`). Ce sont, avec l'APEX en unité, les
seules icônes qui ne sont pas gravées par `engrave.ts`, et seulement sur la lame (écart voulu à
G-01, G-04 et G-05).

Sur la planche noire, on inverse : trait couleur d'os, pas de hachures pleines, du pointillé,
et un lavis très léger par organite (gomme-gutte pour la mitochondrie, bleu de Prusse pour la
vacuole, garance pour le noyau, vert-de-gris pour le réticulum).

**Le relief** (gardé par le propriétaire le 26/11/2026 : « c'est mieux »). Sur la planche
noire, tout a du volume, comme une gravure éclairée de côté :

- **La lumière vient d'en haut à gauche**, partout et toujours.
- **Une ombre portée** : la même forme, en noir, décalée vers le bas à droite, sous chaque
  corps (la cellule, un organite, un organisme, un lieu, un médaillon). Jeton `--relief`
  pour les éléments de l'interface.
- **Un reflet** du côté de la lumière : un trait clair et épais, couleur d'os.
- **Des hachures** du côté de l'ombre, plus longues au plus sombre. Jamais de dégradé.
- **Un premier plan** : deux ou trois grandes taches très pâles qui passent devant, pour la
  profondeur.

Le relief ne vaut que sur la planche noire. Sur le papier (boutons, fiches, pages), il n'y a
pas d'ombre : le double filet suffit.

**Le coffre est un champignon** (demande du propriétaire, 26/11/2026), gravé avec le relief de
la planche noire : chapeau d'amanite tacheté, lavis de la teinte du coffre (vert-de-gris,
gomme-gutte, garance), hachures et bord ombré à droite, reflet couleur d'os à gauche, pied
annelé sur une motte hachurée, ombre portée. Fermé, un voile cache les lamelles et le champignon
respire. Touché, le chapeau se soulève, le voile tombe et une gerbe de spores (grains couleur
d'os cernés d'encre) s'échappe des lamelles. Sans animation si le joueur l'a demandé
(`packages/client/src/ui/SporeChest.tsx`).

**Un pictogramme dit ce que fait la chose**, pour qu'on le retienne (demande du propriétaire,
26/11/2026). Il ne montre pas l'organite tel qu'il est, mais son rôle. Les quatorze organites
(ADR 0104), avec leur nom en mots simples ; le mode science change certains noms (Centrosome,
Réticulum lisse, Réticulum rugueux, Jonctions communicantes…), jamais le dessin :

| Organite    | Ce qu'il fait                                         | Son pictogramme                                             |
| ----------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| Noyau       | commande la cellule, aucun ne le dépasse              | le noyau et son nucléole, couronnés                         |
| Centrale    | fabrique du sucre                                     | une mitochondrie, ses crêtes, l'hexagone du sucre au milieu |
| Réserve     | garde le sucre et les briques                         | un bocal, son niveau, deux briques au fond                  |
| Cils        | font nager plus vite                                  | une cellule lancée, ses cils en arrière, son sillage        |
| Fabrique    | fabrique des briques                                  | un atelier au toit en dents de scie, ses briques            |
| Pouponnière | fait naître des cellules filles                       | une cellule, et sa fille qui s'en détache                   |
| Paroi       | défend                                                | un bouclier écartelé                                        |
| Emballeur   | rapporte plus des récoltes                            | un colis ficelé                                             |
| Estomac     | digère les proies en protéines                        | une cellule qui avale une proie, trois grains dedans        |
| Récepteurs  | donnent des espions                                   | une antenne plantée dans la membrane, qui capte             |
| Plasmide    | vend les mutations, exprime les évolutions            | un anneau d'ADN, ses barreaux, et le gène qui mute          |
| Réticulum   | ouvre la recherche militaire, accélère les évolutions | la loupe sur ses replis                                     |
| Symbiosome  | loge le compagnon                                     | la poche où il loge, et l'hôte qui y nage                   |
| Jonctions   | changent de bannière, renforcent les dons             | deux cellules voisines, les canaux où passent leurs dons    |

Règles : ces pictogrammes sont gravés comme les icônes des boutons (ci-dessous), sur la même
grille de 48 points (`packages/client/src/game/glyphsOrganelles.ts`) ; l’hexagone du sucre y est
**le même** signe que celui du compteur (G-09) ; jamais plus de deux idées dans un
pictogramme. Un organite a le même dessin partout : médaillon sur la cellule, tête de sa fiche,
file des chantiers, arbre, refus « Il vous manque » (G-04). Les petits signes des ressources
et des proies restent dessinés d'un trait à l'encre du texte
(`packages/client/src/ui/icons.tsx`). Les cellules filles sont gravées (ADR 0107, plus bas).

**Les icônes des boutons sont gravées, sans texte** (ADR 0089 et 0090, demandes du propriétaire du
10/12/2026) : les onglets, les rubriques, les boutons du haut, les repères (dans la barre du haut) et les
boutons de la goutte et de l'océan. Elles
suivent les six règles de dessin ci-dessus, dans le même ordre, calculées par
`packages/client/src/game/engrave.ts` à partir de formes simples sur une grille de 48 points
(`game/glyphs*.ts`) ; on ne les retouche jamais à la main. Une icône est petite (38 à 42 px) :
les mesures ci-dessus, faites pour les planches, y sont réduites, en points de sa grille :

| Règle         | Sur une planche  | Sur une icône (grille de 48)                             |
| ------------- | ---------------- | -------------------------------------------------------- |
| Trait d'ombre | décalé de 2 px   | décalé de 1,3 à droite, 1,4 vers le bas                  |
| Lavis         | décalé de 3 à 4  | décalé de 2,2 et 2,5, flou de 1,1                        |
| Hachures      | 0,9 px, 5 à 7 px | 0,75, espacées de 2,7 en haut à 1,45 en bas              |
| Contour       | 2,2 à 2,6 px     | 2,3 au premier plan, 0,8 à 2,2 pour une forme secondaire |

Les lavis prennent les quatre couleurs (§ 3) ou le brun de l’encre pâle (`--ink-soft`).
Chacune dit le rôle du bouton. Sur la planche noire d'un bouton ouvert, trait couleur d'os et
lavis des couleurs de la planche et du brun de l’encre pâle. Le nom du bouton est toujours dit aux lecteurs d'écran, et
montré par un appui long, dans une étiquette de papier au filet double, au-dessus du bouton
(dessous pour les boutons du haut de l'écran). Sur la goutte et l'océan, un bouton est une
case carrée de 48 px (`--touch`), l'icône de 40 px ; un nombre (« 17 », « 4/4 ») se lit dans
une marque au coin, comme sur un onglet, et un bouton allumé passe à l'encre (ADR 0090). La
récolte automatique en marche passe à l'encre, sans coche (G-03, G-07 ; ADR 0101).

**Les figures gravées des pages** (ADR 0064). La page « Votre espèce » montre deux figures sur
de petites planches noires : l'ancêtre (une bactérie) et la lignée (une cellule à noyau), avec
leur légende « Fig. 1. — », « Fig. 2. — ». Ce sont des gravures faites avec ChatGPT ; les
originaux sont hors du dépôt, dans `media\charte-chatgpt\`. Avant d'entrer dans le jeu, une
figure est nettoyée : fond retiré, liserés de couleur effacés sur le bord, recadrée, 400 × 400
points en WebP, dans `packages/client/public/figures/`. Elle n'est chargée qu'à l'ouverture de
sa page, jamais au premier chargement (règle F-15). La cellule du jeu, elle, reste toujours
dessinée en direct : une image ne la remplace jamais.

**Les cartes** (la goutte, l'océan) sont des planches noires comme les autres :

- Rien ne brille : pas de halo autour d'un lieu ou d'un être vivant. Chacun porte son ombre
  (voir « Le relief »). Un lieu est un médaillon
  au trait (un cercle, des graduations, un lavis, du pointillé).
- L'eau est noire au large et se lave de bleu de Prusse **par paliers** vers le rivage, comme
  les teintes de profondeur d'une carte marine. Jamais un dégradé lisse.
- **La terre ferme est en papier**, cernée d'encre, avec les hachures du rivage : sortir de
  l'eau, c'est atteindre le papier. Elle porte une **forêt originelle** qui donne envie d'y
  arriver : conifères, fougères arborescentes et feuillus au trait, un lavis vert qui suit la
  côte, un lac et sa rivière en bleu de Prusse, des prairies plus tendres, quelques collines
  hachurées, une plage en pointillé. De loin, les arbres sont des points verts
  (`packages/client/src/cell/land.ts`).
- Le danger est en garance (prédateurs, Léviathan), la chaleur en gomme-gutte (sources,
  éruptions), la vie qui pousse en vert-de-gris (plancton).

**Une planche d'APEX** porte toujours : un numéro (« Pl. I »), le nom en Spectral gras, le
nom latin en italique, la figure principale, et les faits réels (époque, âge, longueur). La
barre d'échelle n'est plus exigée : la longueur est écrite dans les faits (ADR 0113). L'animal
est montré de profil, tête à gauche, **dans une posture qui dit son rôle** : le prédateur
attaque, le cuirassé fait front, le géant domine.

**Comment produire un dessin :**

- Les outils sont dans `scripts/identite/` : `gravure.cjs` (courbes, hachures, pointillé,
  écailles, crêtes) et `anatomie.cjs` (forme gravée, doigt griffu, œil, ombre au sol).
- Une lignée d'APEX = un fichier dans `scripts/identite/lignees/`, qui décrit l'animal par des points.
- `node scripts/make-plates.cjs` écrit les figures dans `packages/client/public/planches/`.
- `node scripts/make-icons.cjs` écrit les icônes dans `packages/client/public/icons/`.
- Dans le jeu, la cellule est dessinée par `packages/client/src/cell/draw.ts`, avec les mêmes règles.

Si une image peinte est voulue (ce que le code ne sait pas faire), on écrit d'abord un cahier
des charges à partir de cette section, et on demande l'accord du propriétaire : c'est une
ressource peut-être payante.

**Les figures des APEX sont des gravures faites avec Gemini** (ADR 0065, choix du propriétaire
du 05/12/2026, après les images peintes de l'ADR 0059). Une image par lignée (texte de départ
et messages dans l'ADR) : une gravure d'atlas du XIXe siècle, trait d'encre, hachures,
pointillé, un lavis d'aquarelle passé d'une seule teinte ; l'animal seul, en entier, tête à
gauche, de profil (le ptéranodon, en vol, est vu de dessous), dans la posture de son rôle, sur un fond blanc pur, sans décor ni texte. Le
fond est retiré, toutes les couleurs sont ramenées à la même force (« passé »), l'animal est
centré sur une figure de 1200 × 760 points, en WebP, dans `packages/client/public/apex/`. Les
originaux sont hors du dépôt, dans `media\charte-gemini\`, avec l'outil de nettoyage
(`identite-directions\gravures-apex.html`).

## 8. Mouvement

- La cellule respire, les cils ondulent, le cytoplasme tourne lentement : c'est une planche **vivante**.
- Une apparition dure 0,2 à 0,35 s. Rien ne rebondit, rien ne clignote, rien ne grossit.
- **Chaque effet a sa durée et sa courbe** (ADR 0064), en jetons dans `tokens.css` :

  | Effet                            | Durée  | Jeton               | Ce qu'on voit                                                                                                                                   |
  | -------------------------------- | ------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
  | Toucher un bouton                | 0,1 s  | `--dur-press`       | il descend d'un point                                                                                                                           |
  | Une fiche, une note qui apparaît | 0,3 s  | `--dur-appear`      | elle monte de 8 points en paraissant                                                                                                            |
  | Un niveau qui monte              | 0,9 s  | `--dur-level`       | l'étiquette part d'un cran plus haut et se repose, lavée de gomme-gutte ; un anneau d'os s'efface                                               |
  | Une attaque reçue                | 0,42 s | `--dur-hit`         | la planche bouge de 3 points, une fois, cerclée de garance                                                                                      |
  | Un coffre qui s'ouvre            | 0,85 s | `--dur-chest`       | le chapeau se soulève, puis les gains montent un par un                                                                                         |
  | Une victoire                     | 1,2 s  | `--dur-victory`     | un liseré vert-de-gris se trace, puis le texte paraît                                                                                           |
  | Le cadre d'un tuto qui respire   | 1,6 s  | `--dur-tuto-breath` | le double filet bleu de Prusse pâlit puis revient, sans fin, sans grossir (ADR 0092)                                                            |
  | Le guide d’un tuto touché        | 0,7 s  | `--dur-tuto-swim`   | la petite bactérie gravée bat du flagelle de 12° d’un côté puis de l’autre et file en pâlissant ; trois bulles montent derrière elle (ADR 0137) |
  | Des cils qui battent             | 0,42 s | `--dur-beat`        | une couronne de cils d'une cellule fille bascule de 9°, et revient (ADR 0107)                                                                   |
  | Un coup de fouet ou de patte     | 0,9 s  | `--dur-stroke`      | un flagelle, une queue, une patte bat de 12° d'un côté puis de l'autre                                                                          |
  | Un balancement lent              | 1,6 s  | `--dur-sway`        | un bras, une proie tenue, une rame se balance de 7°                                                                                             |
  | Une dérive                       | 3,2 s  | `--dur-drift`       | la cellule fille qui flotte monte d'un point et demi, puis redescend                                                                            |
  | Un tour complet                  | 16 s   | `--dur-spin`        | les cellules de la Sphère tournent sur elles-mêmes, sans à-coup                                                                                 |
  | Le choc, sur la carte            | 1,6 s  | `--dur-clash`       | le groupe pousse deux fois de 8 points vers sa cible, puis reprend son souffle, tant que dure le combat                                         |
  | Une perte qui s'efface           | 0,9 s  | `--dur-loss`        | la silhouette d'une sorte perdue au combat pâlit jusqu'à disparaître                                                                            |

  Quatre courbes : `--ease-enter` (ce qui arrive), `--ease-natural` (ce qui vit),
  `--ease-precise` (ce qui frappe), `--ease-steady` (ce qui tourne sans fin, à vitesse égale). Les effets sont rangés dans
  `packages/client/src/theme/motion.css`.

- **Une alerte** (attaque en route, crise) : un double filet garance fixe au bord de l'écran.
  Pas de halo, pas de clignotement. Une attaque annoncée l'épaissit (6, 3 et 2 px) jusqu'au combat,
  et pose sa bande sous les compteurs : le temps qui reste, sur chaque écran (ADR 0102).
- Jamais de flash, jamais de tremblement de tout l'écran.
- **Tout geste a une réponse** (demande du propriétaire, 27/11/2026 : « la vie et les retours »).
  Quand une ressource monte d'un coup (un toucher, un coffre, une récolte, un butin), des grains
  partent de l'endroit touché et volent jusqu'au compteur, qui sursaute. Le grain a le signe de
  la ressource : hexagone, brique, grain rond. Un grain pour une miette, neuf au plus. La
  production, elle, monte sans bruit (`packages/client/src/ui/GainFlights.tsx`).
- Un niveau qui change fait sursauter son étiquette, une fois.
- **Le premier écran** d'une partie neuve est la page de titre de l'atlas : la planche noire,
  le titre, la promesse en une phrase, la cellule à naître, puis le nuancier « Votre teinte » :
  six pastilles sur une ligne et le nom du pigment pris (ADR 0075). Un pigment est déjà
  proposé d'office : **un seul geste suffit pour entrer**, « Naître ». Toucher une pastille
  teinte la cellule de la page tout de suite, et on peut en changer plus tard, gratuitement,
  depuis la fiche du Noyau. La page se lève et la cellule naît d'un point, en une seconde et
  demie. Rien d'autre à lire ni à toucher ; un joueur qui a déjà joué ne la revoit pas
  (`packages/client/src/ui/TitlePage.tsx`).
- Un retour dure moins d'une seconde (la victoire seule va jusqu'à 1,2 s) et ne bloque
  jamais le geste suivant.
- « Réduire les animations » coupe tout mouvement de l'interface ; la cellule reste dessinée, immobile.

## 9. Ton des textes

- **Science réelle, mots simples.** Les vrais termes (ATP, mitochondrie), expliqués un par un ;
  le joueur peut choisir les mots simples.
- On vouvoie le joueur. Phrases courtes. Un verbe sur chaque bouton, qui dit ce qui va se passer.
- La voix est celle d'un naturaliste : elle décrit, elle ne s'exclame pas. Pas de point
  d'exclamation, pas de majuscules pour crier.
- Les conventions de l'atlas : « Pl. I », « Fig. 1. — », noms latins en italique, chiffres
  romains pour ce qui se numérote (planches, onglets), unités réelles (µm, m, Ma).
- Un refus dit toujours ce qui manque et où le trouver.
- Tous les textes du jeu sont dans `@o27/data`, en français et en anglais.

## 10. Accessibilité

- Texte : contraste de 4,5 au moins (3 à partir de 24 px). Le tableau des couleurs donne les valeurs.
- Zones tactiles de 44 px au moins. Un contour visible quand on navigue au clavier.
- Jamais une information par la couleur seule.
- Un bouton sans texte (une icône) a toujours un nom dit à voix haute ; un appui long le montre (ADR 0089).
- « Réduire les animations » est respecté partout.

## 11. Où sont les choses

| Quoi                                  | Où                                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Jetons (couleurs, polices, filets)    | `packages/client/src/theme/tokens.css`                                                                |
| Les mêmes, pour les outils            | `docs/identite/jetons.json`                                                                           |
| Styles des écrans                     | `packages/client/src/theme/app.css`                                                                   |
| Couronne et légende de la planche     | `packages/client/src/theme/plate.css`                                                                 |
| Effets et leurs durées                | `packages/client/src/theme/motion.css`                                                                |
| Figures gravées des pages             | `packages/client/public/figures/` (originaux dans `media\charte-chatgpt\`, hors du dépôt)             |
| Dessin de la cellule dans le jeu      | `packages/client/src/cell/draw.ts`                                                                    |
| Dessin des cartes dans le jeu         | `packages/client/src/cell/MapCanvas.tsx`, `OceanCanvas.tsx`, `oceanLife.ts`                           |
| Teintes de la planche noire (PixiJS)  | `packages/client/src/cell/plate.ts`                                                                   |
| Pictogrammes des organites            | `packages/client/src/game/glyphsOrganelles.ts` (gravés par `game/engrave.ts`)                         |
| Signes des ressources et des proies   | `packages/client/src/ui/icons.tsx`                                                                    |
| Silhouettes des cellules filles       | `packages/client/src/game/glyphsTroops*.ts`, montrées par `ui/TroopGlyph.tsx` (ADR 0107)              |
| Signes du Centrosome                  | `packages/client/src/game/glyphsTroopStats.ts`, montrés par `ui/TroopFigure.tsx` (ADR 0131)           |
| Cellules filles en route sur la carte | `packages/client/src/ui/TroopMarch.tsx`, réglées par `game/troopMarch.ts` (ADR 0107)                  |
| Outils de gravure                     | `scripts/identite/`                                                                                   |
| Figures des lignées d'APEX (jeu)      | `packages/client/public/apex/` (gravées, ADR 0065 ; chemin dans `src/game/apexFigure.ts`)             |
| Gravures des organites (la lame)      | `packages/client/public/organites/` (ADR 0134 ; originaux dans `refonte-ux\gravures\`, hors du dépôt) |
| Gravures des lignées (film)           | `packages/client/public/planches/` (faites par `scripts/make-plates.cjs`)                             |
| Icônes                                | `packages/client/public/icons/` (faites par `scripts/make-icons.cjs`)                                 |
| Page de présentation                  | `packages/client/public/decouvrir/` et `/discover/` (faites par `scripts/make-presentation.cjs`)      |
| Vidéo de présentation                 | `packages/client/public/decouvrir/origins27.webm` (faite par `scripts/make-video.cjs`)                |
| Pourquoi cette direction              | `docs/adr/0014-identite-atlas.md`                                                                     |
| Les trois directions comparées        | <https://claude.ai/artifact/WMAvYRoCHWkF6YzwC67mUr>                                                   |

## 12. Présenter le jeu

Tout ce qui sert à montrer le jeu est fabriqué par des scripts, jamais retouché à la main :

| Quoi                     | Commande                                        | Ce qu'on change pour le modifier                         |
| ------------------------ | ----------------------------------------------- | -------------------------------------------------------- |
| Les neuf planches d'APEX | `node scripts/make-plates.cjs`                  | Les points de l'animal, dans `scripts/identite/lignees/` |
| L'icône                  | `node scripts/make-icons.cjs`                   | Les mesures en tête du script                            |
| La vidéo et les captures | `pnpm build` puis `node scripts/make-video.cjs` | Le scénario, dans `scripts/video/scenario.cjs`           |
| La page de présentation  | `node scripts/make-presentation.cjs`            | Les textes en tête du script                             |

L'ordre compte : les planches, puis la vidéo (elle montre les planches et capture le vrai jeu), puis
la page (elle montre la vidéo, les captures et les figures d'APEX du jeu, `public/apex/`).
Un test relance le script de la page et refuse une page qui n'est pas exactement celle qu'il
fabrique (ADR 0118) : un texte changé dans le jeu demande de relancer le script.

- **La vidéo est tournée dans le vrai jeu** : un navigateur sans fenêtre ouvre le jeu construit, à
  la taille d'un téléphone, et joue le scénario. Aucune image n'est truquée. Elle dure moins de
  quarante secondes, sans son, au format d'un téléphone (720 × 1280).
- **La page de présentation** est à l'adresse `/decouvrir/` (en anglais : `/discover/`). Son
  bouton mène au jeu avec `?s=presentation` ; un lien partagé peut porter sa propre source
  (`/decouvrir/?s=discord`), qui est transmise au jeu pour les statistiques d'audience.
- Une image pour un réseau social se compose avec les mêmes pièces : le papier, une planche ou la
  cellule, un titre en Spectral gras, une légende en italique.

## 13. Les règles strictes (G-01 à G-59)

Demande du propriétaire du 13/12/2026 : « Il faut une charte graphique qui, malgré les compactages,
reste et soit utilisés. […] il me faut des règles strictes et bonnes pour notre jeu » (ADR 0100).

**Ces règles font foi.** Les parties 1 à 12 les expliquent et les illustrent ; en cas de doute,
c'est la règle numérotée qui tranche. Chaque règle dit « toujours » ou « jamais », et dit comment
elle se vérifie :

- **Machine** : un contrôle de `pnpm check` refuse l'écart ; son nom est écrit après la règle.
  « Machine, à construire » : le contrôle arrive avec le lot qui corrige les écarts de cette
  règle, sans dette nouvelle (ADR 0100) ; d'ici là, le gardien la tient sur les captures et le
  code.
- **Gardien** : le gardien (la revue `/revue`, ADR 0148) la vérifie sur les captures, au téléphone et à
  l'ordinateur, et refuse en citant son numéro.

Le propriétaire a tranché six des sept questions des planches de la charte
(<https://claude.ai/artifact/SdFpi16pdg7pCHPnzEcAgT>) le 14/12 (ADR 0100) : chaque règle concernée
dit son choix. Une règle encore marquée ⏳ attend sa réponse ; d'ici là, l'option recommandée
s'applique au code neuf. La question 5 (un son pour un ordre refusé) reste ouverte ; seul le
toucher d'une cellule fille sous cadenas joue déjà `refuse`, à la demande du propriétaire
(ADR 0131).

### Icônes

- **G-01 — Toujours une seule famille d'icônes : la gravure Atlas.** Une icône est faite de formes
  simples sur une grille de 48 points (`game/glyphs*.ts`), puis gravée par `game/engrave.ts` : trait
  d'ombre, papier, lavis, hachures, contour (§ 7). Jamais une autre façon de dessiner une icône à
  côté : ni pour les petites icônes de 20 et 24 px, gravées comme les grandes (choix 1A), ni pour les
  médaillons des organites sur la cellule, gravés comme les onglets, en couleur d'os (choix 2A). Deux
  exceptions, voulues par le propriétaire : l'APEX en unité de combat, qui est sa gravure réduite
  (ADR 0116), et les organites posés sur la lame de la Cellule, montrés par leur gravure à la taille
  de leur case (ADR 0134 ; partout ailleurs, leur pictogramme). — _Machine, à construire._
- **G-02 — Jamais de dessin écrit dans un écran.** Aucun `<svg>`, `<path>`, `<circle>`… dans un
  composant de `src/ui/` ou dans `App.tsx`, hors des fichiers de la famille : `ui/Glyph.tsx`
  (l'icône gravée), `ui/icons.tsx` (les signes des ressources et des proies) et quatre figures : `ui/SporeChest.tsx`
  (le coffre, § 7), `ui/RivalVignette.tsx` (le portrait du rival), `ui/ResearchTree.tsx` (les
  traits de l'arbre) et `ui/GeneGrid.tsx` (les médaillons et les deux traits de la grille des
  gènes, ADR 0112). `ui/TreeGlyph.tsx` reste toléré tant que G-01 n'est pas soldée. La silhouette
  faite main de `ui/SeasonGate.tsx` est un écart. — _Machine, à construire._
- **G-03 — Jamais d'émoji ni de caractère-dessin pour dire une chose.** Ni dans un texte du jeu, ni
  dans un écran : pas de flèche (→ ← ↑ ↓), de croix (× ✕), de coche (✓), d'étoile (★), de rond
  (● ○), de losange (◆), de symbole (⚔ ⚠ ♥). Une flèche, une croix, une coche sont des icônes
  gravées. Les signes d'imprimerie du texte restent permis : « », —, …, ·, ×2 dans un nombre
  (choix 4A). — _Machine, à construire._
- **G-04 — Toujours un pictogramme par rôle, et un rôle par pictogramme.** Deux choses qui font des
  choses différentes n'ont jamais le même dessin ; une même chose a le même dessin partout (le
  Centrosome dans la cellule, dans sa fiche, dans l'arbre). Le pictogramme montre ce que fait la
  chose, pas ce qu'elle est (§ 7). Dans l'arbre des évolutions, chaque évolution a son propre dessin
  (choix 3A) ; chaque branche a aussi son icône, près de son nom (ADR 0120). Un APEX a sa planche et son icône d'unité : la même gravure, recadrée (ADR 0116). Un organite a sa gravure sur la lame, son pictogramme partout ailleurs (ADR 0134). — _Machine, à construire (deux noms ne partagent pas le même dessin) ; Gardien (le dessin dit le rôle)._
- **G-05 — Toujours une taille permise.** Une icône mesure 40 px (dans une case de 48 : onglet,
  bouton de la goutte et de l'océan, médaillon), 32 px (repères et boutons du haut), 24 px (titre de
  fiche, ligne de liste) ou 20 px (signe dans un texte : ressource, troupe, proie). Jamais entre
  deux. Une cellule fille : 32 px dans une fiche, 24 px dans une liste, 20 px dans un texte
  (ADR 0107) ; dans une armée où combat un APEX, deux fois moins : 16, 12 et 10 px (ADR 0116). L'APEX
  en unité prend les tailles d'une cellule fille. La gravure d'un organite sur la lame prend la
  taille de sa case de la grille (ADR 0134). — _Machine, à construire._
- **G-06 — Toujours un niveau visible.** Ce qui a un niveau le porte sur son icône : une étiquette
  de papier cerclée d'un filet, le chiffre en Plex Mono (« 10 », « Niv. 2 »). Le rang d'une
  cellule fille est une étiquette serrée au coin de sa silhouette, le chiffre à 10 px sur la
  couleur de son rang : vert tendre, bleu clair, violet clair, ocre clair, l'encre au rang 5
  (`--rank-1` à `--rank-5` ; choix 9A, 17A, 18A, ADR 0107). La même étiquette partout ; dans un
  texte, à 20 px, elle se tait. Seule exception : à côté d'une cellule fille réduite (une armée
  où marche un APEX, ADR 0116), l'étiquette se pose à côté d'elle, pas au coin, pour ne pas la
  couvrir (accord du propriétaire : « Oui, à côté »). — _Machine (`ui/TroopGlyph.test.ts`) ; Gardien._
- **G-07 — Toujours les mêmes états, dits de la même façon.** Actif ou choisi : le fond passe à
  l'encre (sur le papier) ou le filet à l'os (sur la planche). Verrouillé : le cadenas gravé et un
  filet en pointillé. En cours : le minuteur en Plex Mono sous l'icône. Prêt : la marque « + » au
  coin. Un état ne se dit jamais par la couleur seule. — _Gardien._
- **G-08 — Jamais une icône retouchée à la main.** Ses mesures (contour 2,3 ; hachures 0,75 ;
  ombre décalée de 1,3 et 1,4 ; lavis décalé de 2,2 et 2,5) sont calculées par `engrave.ts`. Un
  lavis prend une des quatre teintes ou l'encre pâle, selon le rôle du bouton (§ 3). — _Machine, à construire._
- **G-09 — Toujours les mêmes signes de ressource.** L'hexagone de l'ATP, les briques des lipides,
  les grains des protéines et l'éclair de l'énergie sont les mêmes dans le compteur, le coût, le
  gain, le grain qui vole et la fiche. — _Machine, à construire (un seul fichier les dessine)._

### Boutons

- **G-10 — Toujours une des cinq sortes de bouton**, et rien d'autre :
  1. **principal** : fond bleu de Prusse, texte papier, double filet ; un seul par écran ;
  2. **discret** : fond papier, texte encre, filet simple ;
  3. **danger** : fond papier, texte et filet garance ; seulement dans une confirmation en deux
     temps (règle F-13) ;
  4. **icône** : une case de 48 px, l'icône gravée de 40 px, son nom dit à voix haute ;
  5. **lien** : un mot souligné, qui ouvre une autre fiche ou une autre page.
     Seule exception : la bande de l'attaque (§ 6, ADR 0102), choisie par le propriétaire.
     Un bouton écrit dans un écran porte la classe de sa sorte (`button`, `button-quiet`,
     `button-danger`, `glyph-button`, `link-button`) ou passe par le composant de sa sorte. — _Machine, à construire._
- **G-11 — Toujours deux tailles de bouton seulement** : normal (48 px de haut, texte de 17 px) et
  petit (44 px de haut, texte de 15 px). Jamais une zone à toucher sous 44 × 44 px. — _Machine, à construire (les hauteurs dans les feuilles de style) ; Gardien (captures)._
- **G-12 — Toujours les cinq états du bouton.** Repos. Survol (ordinateur) : le fond passe au papier
  foncé. Appuyé : il descend d'un point et son double filet se resserre (0,1 s). Éteint : papier
  foncé, filet en pointillé, texte encre pâle. En attente : le libellé reste, un minuteur ou « … »
  le suit ; jamais une roue qui tourne. — _Gardien._
- **G-13 — Jamais un bouton éteint muet.** Un bouton éteint dit, juste dessous, ce qui manque et où
  le trouver (règle F-03). — _Gardien._
- **G-14 — Toujours un verbe sur un bouton de texte**, qui dit ce qui va se passer (« Naître »,
  « Ouvrir le coffre »). Jamais « OK », « Valider », « Cliquez ici ». — _Gardien._

### Fonctionnement et clics

- **G-15 — Toujours une réponse à un toucher en moins d'un dixième de seconde** : le bouton descend,
  et le petit son du toucher se fait entendre (si le son est allumé). — _Gardien._
- **G-16 — Toujours le bon contenant, au bon endroit :**
  - une **fiche** pour une chose (un organite, une ressource, un lieu, un rival) : une feuille qui
    monte du bas au téléphone, sans cacher la cellule (demi-écran) ; posée à droite sur un écran
    large ;
  - une **page** (un onglet, une rubrique) pour une liste ou un ensemble ;
  - une **fenêtre** au centre, sur un voile, seulement pour ce qui arrive au joueur et qu'il doit
    voir (un coffre, un combat, le bilan du retour, une confirmation).
    — _Gardien._
- **G-17 — Toujours trois façons de fermer** : la croix gravée en haut à droite, la touche Échap, et
  un toucher sur le voile (sauf une confirmation). Jamais un bouton « Fermer » en texte seul. —
  Toute fenêtre passe par le composant unique `ui/Dialog.tsx` (focus posé et gardé, titre relié) ;
  jamais une fenêtre faite à la main. — _Machine, à construire (test du composant de dialogue, règle F-12) ; Gardien._
- **G-18 — Jamais deux fenêtres l'une sur l'autre.** Ce qui arrive pendant qu'une fenêtre est
  ouverte attend son tour (la file des combats, des coffres, des tutos). Une fiche ouverte se ferme
  avant qu'une autre s'ouvre. — _Gardien._
- **G-19 — Jamais une action qu'on ne trouve que par un geste caché** (appui long, glisser, double
  toucher). L'appui long ne fait que montrer un nom. — _Gardien._
- **G-20 — Toujours le coût avant l'action** : le signe de la ressource et son chiffre sont sur le
  bouton ou juste au-dessus, en garance s'il manque. — _Gardien._

### Son

- **G-21 — Toujours passer par le registre des sons.** Un son se choisit dans `game/soundCues.ts`
  (la liste `CUES` et la table « événement → son ») et se joue par le moteur de `src/sound/`.
  Jamais `new Audio`, `AudioContext` ou un fichier son ailleurs. — _Machine, à construire._
- **G-22 — La table « événement → son » :**

  | Ce qui arrive                                                             | Son                                                          |
  | ------------------------------------------------------------------------- | ------------------------------------------------------------ |
  | Toucher un bouton                                                         | `click`                                                      |
  | Récolter, une expédition qui rentre                                       | `harvest`                                                    |
  | Lancer un chantier                                                        | `build`                                                      |
  | Un chantier, une évolution, une mutation finis                            | `buildDone`                                                  |
  | Une cellule fille née                                                     | `ready`                                                      |
  | Faire naître des cellules filles                                          | `recruit`                                                    |
  | Envoyer une chasse, un pillage, une escorte                               | `attack`                                                     |
  | Un rapport qui revient                                                    | `report`                                                     |
  | Une défense tenue, l'APEX atteint                                         | `win`                                                        |
  | Une attaque subie, des troupes affamées                                   | `lose`                                                       |
  | Un coffre, une récompense de ligue, un palier                             | `reward`                                                     |
  | Un tuto récompensé                                                        | `tuto`                                                       |
  | L'alliance (aide, cadeau, entrée)                                         | `alliance`                                                   |
  | Une attaque en route vers vous                                            | `incoming`                                                   |
  | Un jour de saison qui change                                              | `season`                                                     |
  | ⏳ Question 5 : un ordre refusé, un bouton éteint touché                  | `refuse` (son court et sourd), jamais le clic d'une réussite |
  | Une cellule fille sous cadenas touchée (bouton `aria-disabled`, ADR 0131) | `refuse`                                                     |

  **Chaque événement du jeu a sa ligne** : un son, ou un silence écrit (`null`) et relu. Jamais un
  événement oublié, qui se tait sans que personne l'ait choisi (aujourd'hui : 20, dont déclarer la
  guerre, faire la paix, apprivoiser, migrer, envoyer une récolte). Un événement nouveau entre dans
  cette table et dans `CUES`, jamais ailleurs. — _Machine, à construire (la table couvre tous les événements du moteur ; chaque son de la liste est dans la table, et inversement)._

- **G-23 — Toujours les mêmes volumes** : au départ, musique à 15 %, effets à 60 % (ADR 0072). Au
  plus deux sons à la fois ; un même son jamais deux fois en 0,15 s. — _Machine pour « au plus deux sons » (`game/soundCues.test.ts`) ; à construire : les volumes de départ (15 % et 60 %) et l'écart de 0,15 s._
- **G-24 — Toujours un son qu'on peut couper.** « Ma partie › Son » : le son, la musique, les
  effets. Aucun son avant le premier geste du joueur ; silence quand le jeu est caché. — _Machine pour « aucun son avant le premier geste » et « silence quand le jeu est caché » (`sound/useSound.test.ts`) ; à construire : les trois réglages de « Son »._
- **G-25 — Jamais de grave continu ni de vent** (ADR 0071, 0076) : rien sous 120 Hz qui dure, pas
  de souffle. Un bruit d'eau, très faible, au plus. — _Gardien._
- **G-26 — Toujours le crédit de la musique.** « Underwater Exploration » (tcarisland, licence CC
  BY 4.0) est cité dans « Son » et dans « Règles et confidentialité ». — _Machine (crédit dans « Son » : `ui/SoundPanel.test.ts`) ; Gardien (« Règles et confidentialité »)._

### Ambiance

- **G-27 — Toujours la planche noire pour ce qui vit** : la cellule, la goutte, l'océan. Toujours le
  papier patiné pour ce qu'on lit : pages, fiches, fenêtres. — _Gardien._
- **G-28 — Toujours la lumière d'en haut à gauche** : reflet couleur d'os à gauche, ombre portée en
  bas à droite, hachures du côté de l'ombre. — _Gardien._
- **G-29 — La profondeur se dit par paliers.** Des Abysses à la Zone éclairée, l'eau passe du noir
  au bleu de Prusse par paliers nets, jamais par un dégradé lisse ; chaque zone change sa vie
  (plancton, prédateurs, sources chaudes), jamais ses boutons ni ses polices. La terre ferme est en
  papier. — _Gardien._
- **G-30 — Jamais de lumière qui brille** : ni halo, ni néon, ni reflet animé. — _Machine, à construire (aucun `filter: blur`, `drop-shadow` ou `text-shadow` hors des jetons) ; Gardien._
- **G-59 — Toujours une couleur des jetons.** Une couleur s'écrit `var(--…)` d'un jeton de
  `theme/tokens.css` (CSS) ou vient de `cell/plate.ts` (PixiJS). Jamais un code `#…`, `rgb()`, `hsl()`,
  `0x…` ou un nom de couleur ailleurs ; jamais de `color-mix()` ni de dégradé hors de `tokens.css` ;
  jamais les anciens noms de jetons. Une teinte garde son rôle (§ 3) : la garance pour la menace,
  le vert-de-gris pour la vie, la gomme-gutte pour ce qui se gagne. — _Machine (couleur écrite dans une feuille de style : `pnpm regles`, règle F-08) ; à construire pour le code TypeScript, les `color-mix()`, les dégradés et les anciens noms de jetons._

### Écriture

- **G-31 — Toujours vouvoyer le joueur.** Jamais « tu », « ton », « ta », « tes ». — _Machine (`packages/data/src/charte.test.ts` : les pronoms « tu », « toi », « ton », « ta », « tes », « te », « t’ ») ; Gardien (le reste de la phrase)._
- **G-32 — Jamais de point d'exclamation, jamais les coulisses.** La voix est celle d'un
  naturaliste : elle décrit ce que le joueur voit et ce qu'il peut faire. Elle n'énonce ni une
  règle de conception (« aucun hasard »), ni une promesse ou une décision de l'équipe (« pour les
  plus assidus », « nous lisons tout »), ni l'annonce de ce qui viendra (« plus tard, on les
  apprivoise ») : ce qui arrive dans le jeu s'écrit dans les notes de mise à jour (ADR 0100,
  point 8). Une règle dont le joueur a besoin pour décider reste (« à égalité, la garde tient »). —
  _Machine (`packages/data/src/charte.test.ts` : le point d'exclamation, et une liste de mots des
  coulisses qui grandit avec chaque phrase retirée) ; Gardien (le reste)._
- **G-33 — Jamais de capitales écrites dans un texte pour crier.** Les capitales des
  étiquettes viennent du style, jamais du texte ; les titres n'en ont pas (ADR 0117). Seuls les sigles s'écrivent en capitales : ATP, ADN, APEX. —
  _Machine (`packages/data/src/charte.test.ts`)._
- **G-34 — Toujours les mots du jeu, jamais leurs doublons** (choix 7A). Un objet du jeu a un seul
  nom par mode (mots simples / science). Les mots de la dernière colonne ne paraissent jamais dans
  le jeu ; le propriétaire peut les employer en écrivant à l'équipe, qui les comprend :

  | Objet            | Mots simples                                                          | Science         | Ne jamais dire                      |
  | ---------------- | --------------------------------------------------------------------- | --------------- | ----------------------------------- |
  | ressource 1      | sucre                                                                 | ATP             | énergie (c'est une autre ressource) |
  | ressource 2      | briques                                                               | lipides         | matériaux                           |
  | ressource 3      | protéines                                                             | protéines       | —                                   |
  | ressource 4      | énergie                                                               | énergie         | ATP (c'est la ressource 1)          |
  | vos unités       | cellules filles                                                       | cellules filles | soldats, unités, troupes, armée     |
  | ce qu'on bâtit   | organite (son nom : `{o:…}`) ; chantier pour sa construction en cours | organite        | bâtiment, construction              |
  | sa hauteur       | niveau                                                                | niveau          | rang, palier                        |
  | une autre espèce | rival ; ennemi seulement en guerre                                    | rival           | joueur, voisin                      |
  | vers une proie   | chasse                                                                | chasse          | farm, farmer                        |
  | vers un rival    | attaque                                                               | attaque         | raid                                |
  | vers un lieu     | récolte                                                               | récolte         | expédition, sortie                  |
  | la récompense    | coffre ; butin pour ce qu'il contient                                 | coffre          | loot, caisse                        |
  | progresser       | évolution, gène, mutation                                             | idem            | amélioration, upgrade, level        |
  | une adresse      | courriel                                                              | courriel        | e-mail, mail                        |

  Les noms des organites passent toujours par `{o:…}` (Centrale / Mitochondrie, Réserve / Vacuole…).
  — _Machine (ADR 0118) pour le nom des lignées : chaque mot qui commence comme le nom d'une
  lignée est ce nom, dans les textes du jeu (`charte.test.ts` de `data`) et sur la page de
  présentation (`theme/presentation.test.ts` du client) ; pour les mots interdits dans les
  textes des quêtes et des tutos, en français et en anglais (`charte.test.ts` de `data`) ; à
  construire : les mots interdits dans les autres textes (liste dans `@o27/data`)._

- **G-35 — Toujours la ponctuation française** : guillemets « » avec espaces insécables, tiret —,
  points de suspension en un seul signe (…), espace insécable avant « : ; ? ». Jamais « (s) » pour un
  pluriel : on écrit la phrase pour le nombre. Jamais un texte abîmé par un double encodage
  (« Ã© » à la place de « é »). — _Machine (`charte.test.ts` de `data` et du client : le pluriel entre parenthèses, le texte abîmé ;
  ADR 0118 : espaces insécables avant « : ; ? ! » et dans les guillemets, ni espace ordinaire ni
  signe collé, et points de suspension, dans les textes français du jeu (`charte.test.ts` de
  `data`) et sur la page de présentation, texte, images et balises `meta` compris
  (`theme/presentation.test.ts` du client) ; le tiret reste au gardien)._
- **G-36 — Toujours une majuscule au début de la phrase et aux noms propres, et nulle part
  ailleurs.** — _Gardien._
- **G-37 — Toujours le français et l'anglais.** Chaque texte a ses deux langues dans `@o27/data`
  (règle F-07). — _Machine (tests de `data` : mêmes clés en français et en anglais, aucun texte vide)._
- **G-38 — Toujours un refus qui dit ce qui manque et où le trouver.** — _Gardien._

### Polices

- **G-39 — Jamais une autre police que les deux** : Spectral (titres, texte, boutons), IBM Plex
  Mono (chiffres) (ADR 0117). Un élément qui ne dit pas sa police hérite de Spectral ;
  jamais la police du navigateur. Écart toléré, jusqu'à la tâche CS-09 du plan de la charte : la
  page de présentation (`public/decouvrir`, `public/discover`) et le film
  (`scripts/video/montage.html`, `scripts/make-presentation.cjs`, `scripts/make-video.cjs`)
  gardent leurs titres en Bodoni. — _Machine (une police écrite dans une feuille de style passe par un jeton : `pnpm regles`, règle F-08) ; Gardien (la police du navigateur)._
- **G-40 — Toujours une taille de l'échelle** : 12 · 13 · 15 · 17 · 19 · 23 · 34 · 40 px
  (`--font-size-1` à `--font-size-8`, ADR 0098). Jamais une taille écrite en chiffres, jamais sous
  12 px. Une seule exception : le chiffre de l'étiquette du rang d'une cellule fille, à 10 px
  (`--font-size-tag`, choix 18A, ADR 0107), jamais un texte.
  — _Machine (`theme/typography.test.ts` : rien sous 12 px, hors de l'étiquette du rang, seule à employer `--font-size-tag`) ; à construire : seulement les tailles de l'échelle._
- **G-41 — Toujours une graisse permise** : Spectral 600 pour les titres (ADR 0117) ; Spectral 500
  pour le texte, 600 pour les boutons et les intitulés, 700 pour un mot appuyé ; Plex Mono 500. — _Machine, à construire._
- **G-42 — Toujours un interligne permis** : 1,35 pour le texte, 1,1 pour les titres, 1 pour une
  ligne seule (chiffre, étiquette). — _Machine, à construire._
- **G-43 — L'interlettrage n'est que pour les capitales** : 0,12 em pour une étiquette ; un titre,
  sans capitales, n'en a pas (ADR 0117). — _Machine, à construire._

### Tailles et espacements

- **G-44 — Toujours un espacement de l'échelle** : 4 · 8 · 12 · 16 · 24 · 32 px (`--space-1` à
  `--space-6`). — _Machine, à construire._
- **G-45 — Toujours des coins de 2 px** (`--radius`) ; ronds (50 %) seulement pour un médaillon. —
  _Machine, à construire._
- **G-46 — Toujours un des filets** : le filet de 1,5 px, le double filet (`--shadow`,
  `--shadow-big`), le filet double de 3 px sous la barre du haut et sous le titre d'un écran qui en a un (fin de
  saison, panne) — plus sous le titre d'une page d'onglet, qui n'est plus écrit (ADR 0128) —, et de
  4 px en haut d'une fiche, le pointillé de ce qui est éteint. Le filet double de 3 px garance borde aussi la bande de
  l'attaque (§ 6, ADR 0102). — _Machine, à construire._
- **G-47 — Jamais d'ombre sur le papier.** Une ombre n'existe que sur la planche noire (`--relief`,
  `--plate-shade`) ; sur le papier, le double filet suffit. — _Machine, à construire._
- **G-48 — Toujours une zone de toucher de 48 px** (`--touch`), jamais moins de 44. — _Machine, à construire ; Gardien._
- **G-49 — Jamais de boîtes empilées dans une page** : des lignes séparées par un filet fin, comme un
  sommaire (choix 6A). — _Gardien._

### Mouvement

- **G-50 — Toujours une durée et une courbe des jetons** (`--dur-*`, `--ease-*`, § 8). Jamais une
  durée écrite en chiffres. — _Machine, à construire._
- **G-51 — Ce qui bouge** : la vie (la cellule respire, les cils ondulent, le cytoplasme tourne, les
  cellules filles nagent), les retours (un bouton, un gain, un niveau, un coffre), un seul appel à la
  fois (le cadre du tuto). **Ce qui ne bouge jamais** : un texte qu'on lit, un chiffre (sauf un
  sursaut quand il change), un bouton au repos, la barre des onglets, l'écran entier. — _Gardien._
- **G-52 — Jamais de rebond, de clignotement, de zoom (rien ne grossit), de flash, de tremblement
  de l'écran.** — _Machine, à construire (aucun `scale` au-delà de 1 dans une animation) ; Gardien._
- **G-53 — Toujours « réduire les animations ».** Chaque animation des feuilles de style a sa règle
  qui la coupe ; une vue PixiJS est alors dessinée une fois, immobile (ni ralentie, ni « presque
  arrêtée »), puis redessinée et repeinte seulement quand ce qu'elle montre change (un gisement
  qui se vide d'un pas visible, par exemple) ou que sa taille change ; le réglage se relit s'il
  change en cours de partie. Le réglage se lit à un seul
  endroit du code (`game/motion.ts`). — _Machine (`theme/charte.test.ts` : un seul endroit lit le réglage ; `game/motion.test.ts` : la planche figée n'est ni redessinée ni repeinte tant que le contenu de ce qu'elle montre et sa taille ne changent pas, même avec une scène neuve ; le réglage lu, et son changement annoncé ; le bloc universel de `theme/app.css` coupe animations et transitions)._
- **G-54 — Toujours le budget du téléphone** : une animation ne fait bouger que `transform` et
  `opacity` ; jamais une animation sur une forme floutée ou mélangée ; au plus 12 choses qui bougent
  à la fois hors de la planche ; une vue cachée arrête sa boucle (règle F-16). — _Machine, à construire (propriétés animées) ; Gardien._
- **G-55 — Toujours moins d'une seconde** pour un retour (la victoire seule va à 1,2 s), et il ne
  bloque jamais le geste suivant. — _Machine, à construire (les jetons de durée)._

### Accessibilité

- **G-56 — Toujours un contraste de 4,5** pour un texte (3 à partir de 24 px). — _Machine, à construire (test des contrastes des jetons, règle F-11)._
- **G-57 — Jamais une information par la couleur seule** : une forme ou un mot la double. —
  _Gardien._
- **G-58 — Toujours un nom dit à voix haute** pour un bouton sans texte. — _Machine, à construire ; Gardien._
