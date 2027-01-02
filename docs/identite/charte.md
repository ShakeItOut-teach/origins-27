# Charte d'Origins 27 — la charte v3 : l'interface sombre, le monde gravé

Validée par le propriétaire dans la nuit du 18 au 19 décembre 2026, puis imposée à tout le jeu
(ADR 0138, qui remplace l'identité « Atlas » de l'ADR 0014 et la partie charte de l'ADR 0134).
**Tout ce qui se voit dans le jeu suit cette charte.** La page de présentation et le film gardent
l'Atlas jusqu'à leur refonte (G-39).

**Les règles strictes sont à la partie 13 (G-01 à G-60).** Chacune dit « toujours » ou « jamais » ;
un changement qui en enfreint une ne sort pas.

**Lis cette page en entier, puis l'annexe de ton travail** (ADR 0212) :

| Tu touches à                                                        | Lis aussi                                   |
| ------------------------------------------------------------------- | ------------------------------------------- |
| Un écran : barres, héros, bâtiments, Centrosome, envoi, lame, carte | `charte-ecrans.md`, la section de cet écran |
| Un dessin : gravure, pictogramme, icône, coffre, figure             | `charte-dessin.md`                          |
| Une animation, un son, l'arrivée d'un joueur                        | `charte-mouvement-son.md`                   |
| La page de présentation, le film, l'icône du jeu                    | `charte-presentation.md`                    |
| Un contrôle de la machine, ou tu cherches où vit une chose          | `charte-controles.md`                       |

Les phrases du propriétaire sont dans les ADR, mot pour mot ; ici, la règle et le numéro.

## 1. L'idée, en une phrase

> Une interface sombre et nette, autour d'un monde fait des gravures du propriétaire.

Trois mots : **sombre, net, épuré.**

Ce qu'on doit reconnaître au premier coup d'œil :

1. **La nuit.** Toutes les pages, les fiches et les barres sont sombres ; le texte est clair.
2. **Le trait.** Les icônes de l'interface sont dessinées d'un seul trait fin, sans remplissage.
3. **Les gravures.** Ce qui vit et ce qui se gagne (la cellule, ses organites, la carte, les APEX,
   les héros, les coffres) est gravé : c'est le seul endroit où le dessin est riche.
4. **Le dégradé signature**, du pêche au magenta : il marque ce qui est précieux, jamais un décor.

## 2. Ce qu'on ne fait plus

Mélanger l'ancien et le nouveau est refusé par le propriétaire (ADR 0138). Ne reviennent pas :

- le papier clair, son grain et ses taches ;
- les icônes d'interface gravées et colorées (onglets, boutons du haut, repères) ;
- la rangée d'icônes des rubriques sous l'en-tête ;
- le double filet, le filet double horizontal, la couronne graduée autour de la planche ;
- tout filet, cadre ou trait qui ne sépare rien : un cadre dans un cadre, jamais ;
- Spectral et le Bodoni dans le jeu ;
- le bouton bleu de Prusse ;
- les halos, les néons, les émojis.

## 3. Couleurs

Les valeurs vivent dans `packages/client/src/theme/tokens.css` (et dans `jetons.json`, à côté de
ce fichier, pour les outils). Aucune couleur n'est écrite ailleurs, sauf là où le navigateur
l'exige (G-59, ADR 0156) et dans l'icône du jeu (G-59, ADR 0157). Pendant l'arrivée, la barre du
navigateur prend l'eau du haut de l'écran, puis rend celle de l'en-tête (`game/browserBar.ts`).

**L'interface**

| Jeton         | Valeur    | Rôle                                                                              | Contraste (sur `--panel`) |
| ------------- | --------- | --------------------------------------------------------------------------------- | ------------------------- |
| `--night`     | `#090C14` | Le fond de toutes les pages.                                                      | —                         |
| `--bar`       | `#0A0D13` | L'en-tête et la barre des onglets.                                                | —                         |
| `--panel`     | `#141A28` | Un panneau, une fiche, une pastille.                                              | —                         |
| `--raised`    | `#191F32` | Ce qui est levé : l'onglet ouvert, un survol, un bouton éteint.                   | —                         |
| `--empty`     | `#282F40` | Une jauge vide, une case vide.                                                    | —                         |
| `--edge`      | `#343A4C` | Le filet, le bord d'un panneau. Jamais un texte.                                  | 1,5 (trait seulement)     |
| `--text`      | `#E8ECF5` | Le texte.                                                                         | 14,7                      |
| `--text-soft` | `#9AA5C0` | Le texte secondaire, une légende.                                                 | 7,0                       |
| `--icon`      | `#D9CFB8` | Le trait des icônes au repos.                                                     | 11,2                      |
| `--accent`    | `#FFA47D` | Ce qui est choisi : l'icône de l'onglet ouvert, le contour du focus.              | 9,0                       |
| `--white`     | `#EEF1F7` | Le bouton principal.                                                              | —                         |
| `--on-light`  | `#0D1018` | Le texte posé sur le blanc, l'or, le corail ou le vert (16,8 · 11,3 · 7,5 · 9,5). | —                         |

**Les teintes : une teinte, un rôle**

| Jeton         | Valeur                      | Rôle                                                                                       |
| ------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `--coral`     | `#FF7A6B`                   | **Alerter** : ce qui manque, ce qui menace, ce qui attend (pastille). 6,8.                 |
| `--green`     | `#5FC9B0`                   | **Gagner** : production, vie, ce qui pousse. 8,7.                                          |
| `--gold`      | `#F2C14E`                   | **Récompenser** : coffres, niveaux, le point or d'un onglet, une demande d'ami. 10,4.      |
| `--signature` | dégradé `#FFC6A9 → #C3428E` | **Précieux** : votre cellule, le prochain pas, la rareté Mythique. Jamais un fond de page. |

**La carte : le même code partout** (demande du propriétaire, prototype v3). Chaque teinte a sa
version claire, pour un texte, un anneau ou une étiquette sur le fond sombre.

| Qui                      | Jeton    | Clair         | Où                                            |
| ------------------------ | -------- | ------------- | --------------------------------------------- |
| Le monde (PVE)           | `--pve`  | `--pve-text`  | lieux, proies, gisements, événements du monde |
| Les autres joueurs (PVP) | `--pvp`  | `--pvp-text`  | rivaux, attaques, ennemis                     |
| Vos alliés               | `--ally` | `--ally-text` | l'alliance, ses membres, leurs envois         |

Vert-de-gris, corail-rouge et bleu ne servent qu'à dire **qui est qui** ; un mot ou une forme
le double toujours (G-57). Dans une liste, l'allié porte la bannière, l'ennemi la mire ; les Récits et le rapport de combat n'en portent aucune, seule exception à G-57 (ADR 0177).

**Les raretés** (héros et coffres) : commun `--rarity-common`, peu commun `--rarity-uncommon`,
rare `--rarity-rare`, épique `--rarity-epic`, légendaire `--rarity-legendary`, mythique
`--rarity-mythic` (le dégradé signature). La rareté colore un cadre ou un filet, jamais un texte
long ; son nom est toujours écrit à côté.

Les teintes des dessins que le code fait (la planche noire, le nuancier) sont dans `charte-dessin.md` ;
jamais dans l'interface.

- Les noms de l'Atlas (`--ink`, `--prussian`, `--madder`, `--verdigris`, `--gamboge`,
  `--eosin`, `--algae`, `--iodine`, `--enemy`, `--plate-ally`…) **renvoient vers la v3** : toute
  l'interface a basculé d'un coup (ADR 0138). Le code neuf emploie les noms v3 ; les anciens
  disparaissent lot après lot.
- Deux états qu'on doit distinguer diffèrent aussi par la forme ou par un mot.

## 4. Typographie

| Usage          | Police                                             | Réglage                                                    |
| -------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| Texte, boutons | **police du système** (`--font-text`)              | 15 px, graisse 400, interligne 1,35 ; 700 pour un bouton.  |
| Titres         | **police du système** (`--font-title`)             | graisse 600, sans capitales, sans interlettrage.           |
| Étiquettes     | **capitales serrées** (`--font-caps`, Bahnschrift) | 12 à 13 px, capitales, interlettrage 0,08 à 0,12 em.       |
| Chiffres       | **IBM Plex Mono** (`--font-number`)                | graisse 500, chiffres alignés. Toujours pour une quantité. |

Échelle, graisses, interlignes, interlettrage : G-39 à G-43. La police du système (Segoe UI, San
Francisco, Roboto) ne se télécharge pas ; seul Plex Mono est embarqué, pour que les chiffres soient
les mêmes partout (choix de notre part, ADR 0138). Un titre s'écrit comme une phrase (ADR 0117).

## 5. Espacements, filets, formes

Espacements, coins, filet, ombre et zone de toucher : G-44 à G-49. Sous une fiche ou une fenêtre, un
voile (`--veil`).

## 6. Composants

Partagés par tous les écrans :

- **Pastille d'attente.** Rond de 18 px, corail (une tâche, une menace), le nombre en sombre, graisse 700. Une récompense, ou une demande d'ami (ADR 0226), est un point or seul, sans nombre ; il se pose aussi sur le bouton à toucher (ADR 0177). Son nombre est dit à voix haute, « à prendre » pour une récompense, « en attente » sinon.
- **Repère.** Une icône au trait dans une case de 44 px de haut, plus large pour le tuto et son compte, dans l'en-tête, à gauche de l'aide : les alertes (corail), le tuto, les événements. Ce qu'il ouvre se pose sous l'en-tête, à droite, sur un panneau qui flotte.
- **Bouton.** Cinq sortes, deux tailles, cinq états : G-10 à G-14.
- **Fiche.** Panneau qui monte du bas, coins de 26 px en haut, sans filet double, sur le voile. La croix ronde au trait en haut à droite.
- **Étiquette.** Petite pilule au filet, chiffres en Plex Mono (« Niv. 2 »).
- **Focus.** Au clavier, un contour de 2 px en accent (`--accent`), décalé de 2 px. Devant le film de l'arrivée, au doigt, il attend une touche du clavier (choix de Claude, à confirmer, ADR 0231).

Propres à un écran, décrits dans `charte-ecrans.md` : l'en-tête, la pastille de ressource, la barre
des onglets, les pages d'un onglet, la page, la bande de l'attaque, la languette et la rangée des
héros, le bouton de niveau, le curseur d'un nombre, l'envoi d'un groupe, la lame, la carte.

## 7. Illustration : le monde gravé

- **Le monde est gravé, l'interface est au trait** (G-01). Le monde : la cellule, ses organites, la
  carte, les APEX, les cellules filles, les héros, les coffres.
- **La cellule du joueur est toujours dessinée par le jeu, en direct** (`cell/draw.ts`) : une image ne
  la remplace jamais (propriétaire, ADR 0151). Le code dessine aussi les
  cellules filles et les icônes gravées (`engrave.ts`), et le coffre champignon (`ui/SporeChest.tsx`).
  Les organites, les APEX, les héros et les êtres de la carte sont des gravures du propriétaire.
- **Un pictogramme dit ce que fait la chose**, pas ce qu'elle est ; deux idées au plus.
- La lumière vient d'en haut à gauche (G-28) ; rien ne brille (G-30).
- Une image peinte demande d'abord l'accord du propriétaire : c'est une ressource peut-être payante.

Les mesures, le dessin de chaque organite, les coffres, les figures et les outils :
`charte-dessin.md`. La lame, le Centrosome et la carte : `charte-ecrans.md`.

## 8. Mouvement

- Ce qui vit bouge doucement : la cellule respire, les cils ondulent, le cytoplasme tourne lentement.
- Une apparition dure 0,2 à 0,35 s. Rien ne rebondit, rien ne clignote, rien ne grossit (G-52).
- Chaque effet a sa durée et sa courbe, en jetons (G-50) ; un retour est court (G-55).
- **Tout geste a une réponse** (propriétaire, ADR 0212) : un gain soudain envoie des grains jusqu'à son
  compteur, qui sursaute ; un niveau qui change fait sursauter son étiquette, une fois. La production,
  elle, monte sans bruit.
- Une alerte est un filet corail fixe au bord de l'écran : ni halo, ni clignotement.
- « Réduire les animations » coupe tout mouvement de l'interface ; la cellule reste dessinée, immobile
  (G-53).

Le tableau des durées et l'arrivée d'un joueur neuf : `charte-mouvement-son.md`.

## 9. Ton des textes

- **Science réelle, mots simples.** Les vrais termes (ATP, mitochondrie), expliqués un par un ;
  le joueur peut choisir les mots simples.
- Phrases courtes. La voix est celle d'un naturaliste : elle décrit, elle ne s'exclame pas.
- Les conventions des figures : « Pl. I », « Fig. 1. — », noms latins en italique, unités
  réelles (µm, m, Ma).
- Le reste est en règles : un verbe sur chaque bouton (G-14), le vouvoiement, la ponctuation, les mots
  du jeu, les deux langues (G-31 à G-37), un refus qui dit le chemin (G-38).

## 10. Accessibilité

Contraste, couleur jamais seule, nom dit à voix haute : G-56 à G-58. Zone de toucher : G-48.
« Réduire les animations » : G-53. Au clavier, le focus se voit (§ 6).
En-tête, repères et pages en icônes : un appui long montre le nom (ADR 0089, 0172).

## 11. Où sont les choses

Le tableau des fichiers est dans `charte-controles.md`. Les deux premiers à connaître :
`packages/client/src/theme/tokens.css` (les jetons) et `packages/client/src/ui/LineIcon.tsx` (les icônes
au trait).

## 12. Présenter le jeu

Tout ce qui sert à montrer le jeu est fabriqué par des scripts, jamais retouché à la main : la page de
présentation, le film, les planches et l'icône. Les commandes, leur ordre et les pièges :
`charte-presentation.md`.

## 13. Les règles strictes (G-01 à G-60)

Demandées par le propriétaire le 13/12/2026 (ADR 0100), réécrites pour la charte v3 (ADR 0138).
**Ces règles font foi** : les parties 1 à 12 et les annexes les expliquent ; en cas de doute, c'est la
règle numérotée qui tranche. Après chaque règle, qui la vérifie :

- **Machine** : un contrôle de `pnpm check` refuse l'écart. « En partie » : une part seulement ; le gardien tient le reste.
  « À construire » : le contrôle arrive avec le lot qui corrige les écarts, sans dette nouvelle ; d'ici
  là, le gardien la tient. Le détail, règle par règle : `charte-controles.md`.
- **Gardien** : la revue (`/revue`, ADR 0148) la vérifie sur les captures, au téléphone et à
  l'ordinateur, et refuse en citant son numéro.

Une règle marquée ⏳ attend la réponse du propriétaire ; d'ici là, l'option recommandée s'applique au
code neuf. Seule la question 5 reste ouverte : un son pour un ordre refusé (G-22).

### Icônes

- **G-01 — Toujours deux familles, chacune à sa place : le trait pour l'interface, la gravure pour
  le monde** (ADR 0138). Une icône d'interface (onglet, bouton de l'en-tête, repère, croix,
  ressource, action) est au trait. Ce qui vit et ce qui se gagne est gravé : la cellule et ses
  organites sur la lame, la carte, les APEX, les cellules filles, les héros, les coffres, les figures
  des pages. Jamais une gravure pour un bouton de l'interface, sauf la file et le prochain pas, sous la
  lame (ADR 0179) ; jamais une icône au trait posée dans le monde. Écart compté, jusqu'au lot qui refait
  chaque écran : les icônes gravées du Centrosome, de la grille des gènes, de l'arbre des évolutions et
  des marques d'allié et d'ennemi dans les listes. — _Machine, à construire._
- **G-02 — Jamais de dessin écrit dans un écran.** Aucun `<svg>`, `<path>`, `<circle>`… dans un
  composant de `src/ui/` ou dans `App.tsx`, hors de `ui/LineIcon.tsx` (le trait), `ui/Glyph.tsx` (la
  gravure), `ui/icons.tsx` (ressources et proies) et de six figures : `ui/SporeChest.tsx`,
  `ui/Portrait.tsx` (ADR 0191), `ui/Shelter.tsx` (la bulle, ADR 0282), `ui/RivalVignette.tsx`, `ui/ResearchTree.tsx` (les traits de l'arbre) et
  `ui/GeneGrid.tsx` (ses médaillons et ses deux traits, ADR 0112). `ui/TreeGlyph.tsx` reste toléré tant
  que G-01 n'est pas soldée ; la silhouette de `ui/SeasonGate.tsx` est un écart. — _Machine, à
  construire._
- **G-03 — Jamais d'émoji ni de caractère-dessin pour dire une chose**, ni dans un texte du jeu, ni
  dans un écran : pas de flèche (→ ← ↑ ↓), de croix (× ✕), de coche (✓), d'étoile (★), de rond (● ○), de
  losange (◆), de symbole (⚔ ⚠ ♥). Une flèche, une croix, une coche sont des icônes au trait. Restent
  permis : « », —, …, ·, ×2 dans un nombre (choix 4A). — _Machine, à construire._
- **G-04 — Toujours un pictogramme par rôle, et un rôle par pictogramme.** Deux choses qui font des
  choses différentes n'ont jamais le même dessin ; une même chose a le même dessin partout. Le
  pictogramme montre ce que fait la chose, pas ce qu'elle est (§ 7). Chaque évolution a son propre dessin
  (choix 3A), chaque branche son icône (ADR 0120). Un organite n'a qu'une
  image, sa gravure, la même sur la lame, sur sa fiche et partout ailleurs (propriétaire, ADR 0278). Seul un
  APEX en a deux : sa planche et son icône d'unité, la même gravure recadrée (ADR 0116). — _Machine, en
  partie ; Gardien._
- **G-05 — Toujours une taille permise, jamais entre deux.**
  - Icône au trait : 24 px (onglet, en-tête, repère, bouton icône, zoom de la carte) ou 20 px (dans un
    texte, une pastille de ressource, la croix d'une fiche).
  - Gravure : 40 px (médaillon), 32, 24 ou 20 px (fiche, liste, texte, languette des héros).
  - Cellule fille, et APEX en unité : 32 px dans une fiche, 24 dans une liste, 20 dans un texte
    (ADR 0107) ; dans l'armée d'un APEX, ses cellules filles font 16, 12 et 10 px (ADR 0116) ; 29 px en
    route sur la carte (propriétaire, ADR 0181).
  - Les tailles propres à un écran (Centrosome, lame, carte, envoi, héros en place, rangée des héros, photo de profil) :
    la liste de `charte-ecrans.md`. Une taille absente des deux listes est refusée.

  — _Machine, en partie._

- **G-06 — Toujours un niveau visible.** Ce qui a un niveau le porte sur son icône : une étiquette
  en pilule, le chiffre en Plex Mono (« 10 », « Niv. 2 »). Le rang d'une cellule fille est une étiquette
  serrée au coin de sa silhouette, le chiffre à 10 px en sombre sur la couleur de son rang (`--rank-1` à
  `--rank-5` : vert tendre, bleu clair, violet clair, ocre clair, le texte clair ; choix 9A, 17A, 18A,
  ADR 0107), la même partout ; dans un texte, à 20 px, elle se tait. Les exceptions :
  - au Centrosome et au Spliceosome, le niveau se lit en entier (« Niv. 5 ») dans la rangée des niveaux,
    et sous chaque nom au Spliceosome, pas au coin de la grande troupe ni des rôles ; la file garde
    l'étiquette au coin (ADR 0196, 0197) ;
  - une cellule fille en route sur la carte ne le porte pas (propriétaire, ADR 0181) ;
  - à côté d'une cellule fille réduite (l'armée d'un APEX), l'étiquette se pose à côté d'elle
    (propriétaire, ADR 0116) ;
  - sur la lame, pendant un chantier, le minuteur prend la place du niveau de l'organite, qui reste dans
    sa fiche ; le Noyau garde les deux (propriétaire, ADR 0152, décision 12) ;
  - sur la lame, le chiffre est seul, sans pilule, détouré d'un trait net de la nuit (`--detour`), en bas
    à droite de l'organite, au milieu du médaillon du Noyau (propriétaire, ADR 0152, décision 13). Le
    tableau de la lame et la fiche gardent l'étiquette.

  La force d'un héros s'écrit toujours avec une décimale, coupée et non arrondie (« +10,8 % »,
  propriétaire, ADR 0207) ; un rapport d'avant garde son entier. — _Machine, en partie ; Gardien._

- **G-07 — Toujours les mêmes états, dits de la même façon**, jamais par la couleur seule.
  - **Actif ou choisi** : le fond se lève (`--raised`) et l'icône passe à l'accent. Sur la planche, le
    filet passe à l'os. Sur la lame, un seul anneau à l'accent (ADR 0151) et, pendant qu'on le glisse, un
    rond pointillé à l'accent là où il se posera, si ce n'est pas sous le doigt (propriétaire,
    ADR 0182 et 0254). Au Centrosome, la silhouette garde ses couleurs : le nom du rôle passe à
    l'accent, l'étiquette du niveau s'en cercle (ADR 0196). Au Profil, ce qui est porté a le fond levé et
    un anneau à l'accent, le cadenas touché le fond levé seul (ADR 0191). Dans la rangée des héros, un
    anneau et la force à l'accent, sans fond levé (ADR 0208).
  - **Verrouillé** : le cadenas au trait et un filet en pointillé.
  - **En cours** : le minuteur en Plex Mono. Dans la tête d'un bâtiment, une jauge or derrière lui
    (ADR 0195). Sur la lame, une seule unité (« 12 min »), dessous et centré tant que rien ne gêne, sans
    couvrir un voisin ni sortir de la plaque (ADR 0182) ; celui du Noyau, sous la cellule.
  - **En attente** : un chantier qui attend n'est pas sur l'eau ; il est dans la rangée sous la lame, sa
    gravure et son niveau visé, son détail dans la fiche qu'elle ouvre (ADR 0179).
  - **Prêt** : le point or sur l'onglet, sur le bouton à toucher et sur chaque gène à toucher (ADR 0177) ;
    sur une case du tableau de la lame, le « + » sombre sur l'or (ADR 0151).

  — _Gardien._

- **G-08 — Jamais une icône retouchée à la main.** Une icône au trait est dessinée une fois, dans
  `ui/LineIcon.tsx` : grille de 24, trait de 1,5, bouts et angles ronds, sans remplissage, la couleur du
  texte qui la porte. Une gravure garde ses mesures calculées par `engrave.ts` (contour 2,3 ; hachures
  0,75 ; ombre décalée de 1,3 et 1,4 ; lavis décalé de 2,2 et 2,5). Une exception (lecture de Claude,
  ADR 0181, décision 7) : sur la carte, une cellule fille qui se tourne n'a ni trait d'ombre ni lavis
  décalé ; ses hachures, posées après, disent l'ombre. — _Machine, à construire._
- **G-09 — Toujours les mêmes signes de ressource.** L'hexagone du sucre, les briques, les grains
  des protéines et l'éclair de l'énergie, au trait, sont les mêmes dans la pastille, le coût, le
  gain, le grain qui vole et la fiche. — _Machine, à construire._
- **G-60 — Toujours une icône et son chiffre à la place d'une phrase, dans un rapport** (propriétaire,
  ADR 0146). La liste des Récits, le rapport d'un combat et l'espionnage montrent des icônes et des
  chiffres, jamais une phrase : la sorte du rapport et son issue, les forces, l'écart, les cellules filles
  parties et perdues, le butin, le héros et ce qu'il a ajouté, le niveau de la Paroi, ce que la sonde a
  vu. Les icônes sont au trait (`ui/LineIcon.tsx`), sauf les cellules filles et la Paroi, gravées.
  Restent écrits : les noms propres, les onglets et les boutons d'action (G-14). Le rapport d'un
  combat écrit aussi (propriétaire, ADR 0168) « Victoire » ou « Défaite », « Attaque » et « Défense »,
  « Vous », « La proie » ou « Un rival » à la place d'un nom que le jeu n'a pas, la rareté d'un héros, et
  une absence dite (« Aucun butin », « Sans héros », « Sans cellules filles », un détail qui n'a pas été
  gardé, essences en attente) ; au-dessus de « Refaire », une phrase dit pourquoi l'attaque
  ne peut pas partir (ADR 0144), ou ce qu'elle risque entre amis (ADR 0211).
  - Chaque fait garde sa phrase entière pour les lecteurs d'écran (`aria-label`), jamais affichée.
  - Un « ? » discret, bouton icône, ouvre sur place la légende de toutes les icônes de l'écran, et
    d'aucune autre. Deux exceptions : celui d'un organite commence par ce qu'il donne aujourd'hui et au
    niveau suivant (propriétaire, ADR 0188), celui d'un héros par ses gains (ADR 0256). La légende n'est
    pas une fenêtre de plus (G-18) : Échap la referme et rend le focus au « ? ».
  - Rien ne disparaît : chaque chiffre d'avant reste. Les autres écrans y viendront avec le lot qui les
    refait.

  — _Machine, en partie ; Gardien._

### Boutons

- **G-10 — Toujours une des cinq sortes de bouton**, et rien d'autre :
  1. **principal** : pilule blanche (`--white`), texte sombre (`--on-light`) ; un seul par écran ;
  2. **discret** : transparent, texte clair, bordé du filet ;
  3. **danger** : transparent, texte et filet corail ; seulement dans une confirmation en deux
     temps (F-13) ;
  4. **icône** : un rond de 44 à 48 px, l'icône au trait de 24 px, son nom dit à voix haute ;
  5. **lien** : un mot souligné, qui ouvre une autre fiche ou une autre page.

  Deux exceptions (propriétaire) : la bande de l'attaque (ADR 0102) ; à l'arrivée, le bouton « lecture »,
  grand rond blanc, seul bouton blanc tant que le film n'est pas vu (ADR 0231 ; son triangle plein : choix de Claude, à confirmer). Une ligne de liste qui s'ouvre d'un
  toucher sur toute sa largeur n'est pas un bouton : ni fond ni filet de bouton (propriétaire, ADR 0144,
  0152). Un bouton porte la classe de sa sorte (`button`, `button-quiet`, `button-danger`,
  `glyph-button`, `link-button`) ou passe par le composant de sa sorte. — _Machine, à construire._

- **G-11 — Toujours deux tailles de bouton seulement** : normal (48 px de haut, texte de 15 px) et
  petit (44 px de haut, texte de 13 px). Jamais une zone à toucher sous 44 × 44 px. — _Machine, à
  construire ; Gardien._
- **G-12 — Toujours les cinq états du bouton.** Repos. Survol (ordinateur) : le fond se lève,
  sauf s'il est blanc (choix de Claude, à confirmer, ADR 0231).
  Appuyé : il descend d'un point (0,1 s). Éteint : fond levé, filet en pointillé, texte secondaire.
  En attente : le libellé reste, un minuteur ou « … » le suit ; jamais une roue qui tourne. — _Gardien._
- **G-13 — Jamais un bouton éteint muet.** Il dit, juste dessous, ce qui manque et où le trouver (F-03).
  Les exceptions : au Centrosome, où rien ne bouge (propriétaire, ADR 0163), et au Spliceosome
  (ADR 0197), juste au-dessus du bouton, à la place du curseur (lecture de Claude) ; de même dans le
  panneau des dons de l'alliance (propriétaire, ADR 0203 et 0254) ; le bouton de niveau le dit sur
  lui-même, l'explication longue juste dessous (ADR 0195) ; à l'envoi d'un groupe, juste au-dessus. À côté
  d'un autre bouton, la raison reste dans la colonne du sien, sauf la ligne des sondes et le verdict du
  groupe choisi (« Aucune cellule »), sur toute la largeur (choix de Claude, à confirmer, ADR 0220) ; de même
  sous « Accepter » et « Refuser » (choix de Claude, à confirmer, ADR 0226). — _Gardien._
- **G-14 — Toujours un verbe sur un bouton de texte**, qui dit ce qui va se passer (« Naître »,
  « Ouvrir le coffre »). Jamais « OK », « Valider », « Cliquez ici ». Trois exceptions (propriétaire) :
  « C'est parti » (« Let's go ») à l'arrivée (`arrival.descend`, ADR 0159) ; « Non merci » à l'accueil du
  guide (ADR 0235) ; « Tout », « 1/3 » et « Juste
  assez », qui choisissent un groupe sans l'envoyer (ADR 0174). — _Machine, en partie ; Gardien._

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

- **G-17 — Toujours trois façons de fermer** : la croix ronde au trait en haut à droite, la touche Échap,
  et un toucher sur le voile (sauf une confirmation). Jamais un bouton « Fermer » en texte seul. Toute
  fenêtre passe par `ui/Dialog.tsx` (focus posé et gardé, titre relié), jamais faite à la main. Les
  exceptions :
  - la fiche de panne d'un morceau chargé à la demande se ferme sans croix, par Échap et par le voile
    libre au-dessus d'elle, mesuré (propriétaire, ADR 0152, décision 18) ;
  - l'ouverture des capsules prend tout l'écran : la toucher fait avancer, la croix et Échap la ferment
    (propriétaire, ADR 0166) ;
  - un coffre seul, une fois posé, se ferme aussi d'un toucher, après `--dur-read` (ADR 0185) ;
    toucher à côté d'un bilan de coffres ne le ferme pas ;
  - l'accueil du guide se ferme par ses deux réponses et par Échap (choix de Claude, ADR 0235).

  — _Machine, à construire ; Gardien._

- **G-18 — Jamais deux fenêtres l'une sur l'autre.** Ce qui arrive pendant qu'une fenêtre est
  ouverte attend son tour (la file des combats, des coffres, des tutos). Une fiche ouverte se ferme
  avant qu'une autre s'ouvre. — _Gardien._
- **G-19 — Jamais une action qu'on ne trouve que par un geste caché** (appui long, glisser, double
  toucher). L'appui long montre le nom d'une icône ; il ne fait rien d'autre, sauf sur la lame
  (ADR 0150) : il soulève un organite et, sur le noyau, ouvre le menu de la lame (« Voir en tableau »,
  « Changer les couleurs des organites », « Changer le fond de la lame », « Remettre en place »). Une ligne
  l'explique tant qu'il n'a pas servi, et le clavier y mène aussi (les flèches, la touche Menu). Un organite
  reste où on le lâche, n'importe où sur la plaque (ADR 0182) ; soulevé puis lâché sur place, il reste
  pris, et un toucher sur la plaque l'y pose, sans glisser (propriétaire, ADR 0178,
  0182 et 0254). Sur la carte, aucun appui long : chaque action a son bouton (ADR 0169). — _Gardien._
- **G-20 — Toujours le coût avant l'action** : le signe de la ressource et son chiffre sont sur le
  bouton ou juste au-dessus, en corail s'il manque. — _Gardien._

### Son

- **G-21 — Toujours passer par le registre des sons.** Un son se choisit dans `game/soundCues.ts`
  (la liste `CUES` et la table « événement → son ») et se joue par le moteur de `src/sound/`.
  Jamais `new Audio`, `AudioContext` ou un fichier son ailleurs. Seule exception : la bande son du film
  de l'arrivée (`game/filmPlayer.ts`, ADR 0184). — _Machine, à construire._
- **G-22 — La table « événement → son » : chaque événement du jeu a sa ligne** (elle est dans
  `charte-mouvement-son.md`), un son ou un silence écrit (`null`) et relu. Jamais un événement oublié,
  qui se tait sans que personne l'ait choisi ; il en reste (déclarer la guerre, faire la paix, migrer,
  envoyer une récolte…). Un événement nouveau entre dans cette table et dans `CUES`, jamais ailleurs.
  ⏳ Question 5 : un ordre refusé, un bouton éteint touché joue `refuse`, court et sourd, jamais le clic
  d'une réussite ; seule une cellule fille sous cadenas le joue déjà (propriétaire, ADR 0131). —
  _Machine, à construire._
- **G-23 — Toujours les mêmes volumes** : au départ, musique à 15 %, effets à 60 % (ADR 0072). Le
  film de l'arrivée, muet tant qu'on ne touche pas son bouton, garde le volume de sa bande son
  (ADR 0184). Au plus deux sons à la fois ; un même son jamais deux fois en 0,15 s. — _Machine, en partie._
- **G-24 — Toujours un son qu'on peut couper.** « Ma partie › Réglages › Son » : le son, la musique, les
  effets. Aucun son avant le premier geste du joueur ; silence quand le jeu est caché. — _Machine, en
  partie._
- **G-25 — Jamais de grave continu ni de vent** (ADR 0071, 0076) : rien sous 120 Hz qui dure, pas
  de souffle. Un bruit d'eau, très faible, au plus. — _Gardien._
- **G-26 — Toujours le crédit de la musique.** « Underwater Exploration » (tcarisland, licence CC
  BY 4.0), aussi celle du film de l'arrivée (ADR 0184), est citée dans « Son » et dans « Règles et
  confidentialité ». — _Machine._

### Ambiance

- **G-27 — Toujours la nuit, pour l'interface comme pour ce qui vit.** Pages, fiches, fenêtres,
  barres : la nuit et ses panneaux (`--night`, `--panel`, `--raised`), jamais de papier clair. La
  cellule : sur la lame, une eau sombre (`--slide-water`), sans grille ni verre clair (propriétaire,
  ADR 0151). La carte : la goutte puis l'océan, chaque zone une eau sombre de son palier
  (`--cut-water-*`), ce qui s'y lit sur une étiquette (`--cut-pill`, ADR 0169). — _Gardien._
- **G-28 — Toujours la lumière d'en haut à gauche** : reflet couleur d'os à gauche, ombre portée en
  bas à droite, hachures du côté de l'ombre. Une cellule fille qui se tourne vers sa route garde son
  ombre en bas à droite de l'écran : le corps tourne, les hachures se posent après, droites
  (ADR 0181). — _Machine, en partie ; Gardien._
- **G-29 — La profondeur se dit par paliers.** Des Abysses à la Zone éclairée, l'eau sombre passe
  d'un palier à l'autre (`--cut-water-*`) par marches nettes, un cercle après l'autre, jamais par
  un dégradé lisse (ADR 0169) ; chaque zone change sa vie (plancton, prédateurs, sources chaudes),
  jamais ses boutons ni ses polices. La terre ferme est le dernier palier. — _Machine, en partie ;
  Gardien._
- **G-30 — Jamais de lumière qui brille** : ni halo, ni néon, ni reflet animé. Seule exception : le léger
  halo clair du chapeau du coffre champignon (récompenses et cadeau d'alliance, ADR 0139), dans sa scène
  d'ouverture (propriétaire, ADR 0152, décision 10) ; un coffre de héros n'en a pas. Un seul autre flou,
  `--hero-unknown-blur` : le héros que le joueur n'a pas encore débloqué, dans la collection, sur sa fiche,
  à l'ouverture des coffres, dans leur bilan et dans le choix de la photo de profil (propriétaire,
  ADR 0166, 0191) ; un héros débloqué, et celui d'un autre joueur dans un rapport de combat (ADR 0168),
  sont toujours nets. — _Machine, à construire ; Gardien._
- **G-59 — Toujours une couleur des jetons.** Une couleur s'écrit `var(--…)` d'un jeton de
  `theme/tokens.css` (CSS) ou vient de `cell/plate.ts` (PixiJS). Jamais un code `#…`, `rgb()`, `hsl()`,
  `0x…` ou un nom de couleur ailleurs ; jamais de `color-mix()` ni de dégradé hors de `tokens.css` ;
  jamais les anciens noms de jetons dans le code neuf. Une teinte garde son rôle (§ 3). Deux exceptions :
  - là où le navigateur exige une couleur écrite (ADR 0156) : la balise `theme-color` d'`index.html`
    (`--bar`), le manifeste (`theme_color` : `--bar` ; `background_color` : `--night`), et les pages de
    présentation, dont les couleurs de l'Atlas sont écrites une fois, en tête de
    `scripts/make-presentation.cjs` ;
  - l'icône du jeu (ADR 0157) : les trois teintes de la cellule et le dégradé de l'eau dans
    `scripts/make-icons.cjs` ; dans `public/icons/icon.svg`, ces couleurs et celles des jetons que le
    script y recopie ; rien d'autre.

  — _Machine, en partie._

### Écriture

- **G-31 — Toujours vouvoyer le joueur.** Jamais « tu », « ton », « ta », « tes ». Seule
  exception : « Je te suis », que le joueur répond au guide (propriétaire, ADR 0235). — _Machine, en
  partie ; Gardien._
- **G-32 — Jamais de point d'exclamation, jamais les coulisses.** La voix décrit ce que le joueur voit et
  ce qu'il peut faire. Elle n'énonce ni une règle de conception (« aucun hasard »), ni une promesse ou une
  décision de l'équipe (« pour les plus assidus », « nous lisons tout »), ni l'annonce de ce qui viendra
  (« plus tard, on les apprivoise ») : ce qui arrive dans le jeu s'écrit dans les notes de mise à jour
  (ADR 0100, point 8). Une règle dont le joueur a besoin pour décider reste (« à égalité, la garde
  tient »). Seule exception : les textes du film de l'arrivée (`film.*`), qui promettent un jeu gratuit,
  sans « pay to win » (propriétaire, ADR 0184). — _Machine, en partie ; Gardien._
- **G-33 — Jamais de capitales écrites dans un texte pour crier.** Celles des étiquettes viennent du
  style ; les titres n'en ont pas (ADR 0117). Seuls les sigles s'écrivent en capitales : ATP, ADN, APEX.
  Seule exception : « LE » (« THE ») dans l'accroche de l'arrivée (`arrival.pitchStrongest`), en gras et en
  capitales (propriétaire, ADR 0159). — _Machine._
- **G-34 — Toujours les mots du jeu, jamais leurs doublons** (choix 7A). Un objet du jeu a un seul
  nom par mode (mots simples / science). Les mots de la dernière colonne ne paraissent jamais dans
  le jeu ; le propriétaire peut les employer en écrivant à l'équipe, qui les comprend :

  | Objet                 | Mots simples                                                          | Science         | Ne jamais dire                      |
  | --------------------- | --------------------------------------------------------------------- | --------------- | ----------------------------------- |
  | ressource 1           | sucre                                                                 | ATP             | énergie (c'est une autre ressource) |
  | ressource 2           | briques                                                               | lipides         | matériaux                           |
  | ressource 3           | protéines                                                             | protéines       | —                                   |
  | ressource 4           | énergie                                                               | énergie         | ATP (c'est la ressource 1)          |
  | vos unités            | cellules filles                                                       | cellules filles | soldats, unités, troupes, armée     |
  | ce qu'on bâtit        | organite (son nom : `{o:…}`) ; chantier pour sa construction en cours | organite        | bâtiment, construction              |
  | sa hauteur            | niveau                                                                | niveau          | rang, palier                        |
  | une autre espèce      | rival ; ennemi seulement en guerre                                    | rival           | joueur, voisin                      |
  | vers une proie        | chasse                                                                | chasse          | farm, farmer                        |
  | vers un rival         | attaque                                                               | attaque         | raid                                |
  | vers un lieu          | récolte                                                               | récolte         | expédition, sortie                  |
  | la récompense         | coffre ; butin pour ce qu'il contient                                 | coffre          | loot, caisse                        |
  | ce qui forme un héros | essences                                                              | essences        | cellules (ce sont les vôtres)       |
  | progresser            | évolution, gène, mutation                                             | idem            | amélioration, upgrade, level        |
  | une adresse           | courriel                                                              | courriel        | e-mail, mail                        |

  Les noms des organites passent toujours par `{o:…}` (Centrale / Mitochondrie, Réserve / Vacuole…).
  Exceptions : l'accroche de l'arrivée (`arrival.pitchStrongest`) et les textes du film (`film.*`)
  gardent « joueurs » et « armée » (ADR 0159, 0184), l'accueil du guide « armée » (ADR 0235) ; la fiche du Noyau (`organelle.nucleus.role`),
  « bâtiments » en français (ADR 0176) ; celle d'un robot (`organism.robot`), « joueur » (ADR 0232). — _Machine, en partie._

- **G-35 — Toujours la ponctuation française** : guillemets « » avec espaces insécables, tiret —,
  points de suspension en un seul signe (…), espace insécable avant « : ; ? ». Jamais « (s) » pour un
  pluriel : on écrit la phrase pour le nombre. Dans les deux langues, un compte reste sur une seule
  ligne : « 2 / 2 », « 3 / h » ont une espace insécable de chaque côté de la barre (propriétaire,
  ADR 0171) ; dans une pastille, une étiquette ou un compteur serré, il s'écrit collé (« 7/10 ») ; jamais
  d'espace ordinaire à côté de la barre. Jamais un texte abîmé par un double encodage (« Ã© » à la place
  de « é »). — _Machine, en partie ; Gardien._
- **G-36 — Toujours une majuscule au début de la phrase et aux noms propres, et nulle part
  ailleurs.** — _Gardien._
- **G-37 — Toujours le français et l'anglais.** Chaque texte a ses deux langues dans `@o27/data`
  (F-07). Seule exception : les écrans du jeu filmés dans le film de l'arrivée, en français pour
  tous (ADR 0184). — _Machine._
- **G-38 — Toujours un refus qui dit ce qui manque et où le trouver.** — _Gardien._

### Polices

- **G-39 — Jamais une autre police que les trois** : la police du système pour le texte, les
  titres et les boutons (`--font-text`, `--font-title`), les capitales serrées pour les étiquettes
  (`--font-caps`), IBM Plex Mono pour les chiffres (`--font-number`) (ADR 0138). Seul Plex Mono est
  embarqué ; aucune police n'est chargée d'un autre site. Écart toléré, jusqu'à leur refonte : la page de
  présentation et le film (`public/decouvrir`, `public/discover`, `scripts/video/montage.html`,
  `scripts/make-presentation.cjs`, `scripts/make-video.cjs`) gardent l'Atlas, Spectral et le Bodoni. —
  _Machine, en partie ; Gardien._
- **G-40 — Toujours une taille de l'échelle** : 12 · 13 · 15 · 17 · 19 · 23 · 34 · 40 px
  (`--font-size-1` à `--font-size-8`, ADR 0098). Jamais une taille écrite en chiffres, jamais sous
  12 px. Deux exceptions : le chiffre de l'étiquette du rang d'une cellule fille, à 10 px
  (`--font-size-tag`, choix 18A, ADR 0107), jamais un texte ; les gros titres du film de l'arrivée, à
  l'échelle du film (`game/arrivalFilm.ts`, ADR 0184). — _Machine, en partie._
- **G-41 — Toujours une graisse permise** : 400 pour le texte, 600 pour les titres et les
  intitulés, 700 pour un bouton et un mot appuyé ; Plex Mono 500. Dans une fiche d'envoi, 600 pour
  « Tout », « 1/3 » et « Juste assez » (propriétaire, ADR 0174) ; 700 pour les gros titres du film de
  l'arrivée (ADR 0184). — _Machine, en partie._
- **G-42 — Toujours un interligne permis** : 1,35 pour le texte, 1,1 pour les titres, 1 pour une
  ligne seule (chiffre, étiquette). — _Machine, en partie._
- **G-43 — L'interlettrage n'est que pour les capitales** : 0,08 à 0,12 em pour une étiquette ;
  un titre, sans capitales, n'en a pas (ADR 0117). — _Machine, en partie._

### Tailles et espacements

- **G-44 — Toujours un espacement de l'échelle** : 4 · 8 · 12 · 16 · 24 · 32 px (`--space-1` à
  `--space-6`). — _Machine, en partie._
- **G-45 — Toujours un coin des jetons** : 12 px pour un panneau ou une étiquette (`--radius`), la
  pilule pour un bouton ou une pastille (`--radius-pill`), 26 px en haut d'une fiche
  (`--radius-sheet`), le rond (50 %) pour un bouton icône ou un médaillon ; 2 px pour le repère et la
  plage de la jauge d'un envoi (propriétaire, ADR 0174). — _Machine, à construire._
- **G-46 — Toujours un seul filet** : 1 px, couleur du bord (`--line`), qui sépare deux lignes ou
  borde un panneau ; le pointillé de ce qui est éteint ou verrouillé ; le rond pointillé
  à l'accent là où un organite se posera (G-07, ADR 0182) ; le filet corail de la bande
  de l'attaque (ADR 0102). Jamais de double filet, de couronne graduée ni de trait qui ne sépare rien
  (ADR 0138). — _Machine, à construire._
- **G-47 — Toujours une seule ombre.** `--float` sous ce qui flotte au-dessus de la page (une
  fiche, une bulle, une note) ; sur la planche noire, le relief (`--relief`, `--plate-shade`).
  Jamais d'ombre dure décalée. — _Machine, à construire._
- **G-48 — Toujours une zone de toucher de 48 px** (`--touch`), jamais moins de 44. — _Machine, à
  construire ; Gardien._
- **G-49 — Jamais un cadre dans un cadre** : une page est faite de lignes séparées par un filet
  fin, ou de panneaux posés côte à côte, jamais d'un panneau posé dans un autre (choix 6A, ADR 0138). —
  _Gardien._

### Mouvement

- **G-50 — Toujours une durée et une courbe des jetons** (`--dur-*`, `--ease-*` ; le tableau est dans
  `charte-mouvement-son.md`). Jamais une durée écrite en chiffres. — _Machine, à construire._
- **G-51 — Ce qui bouge** : la vie (la cellule respire, les cils ondulent, le cytoplasme tourne, les
  organites flottent sur la lame, les cellules filles nagent, au Centrosome comme sur la carte), les
  retours (un bouton, un gain, un niveau, un coffre), un seul appel à la fois (le cadre du tuto et son guide). **Ce qui
  ne bouge jamais** : un texte qu'on lit, un chiffre (sauf un sursaut quand il change), un bouton au
  repos, la barre des onglets, l'écran entier. — _Gardien._
- **G-52 — Jamais de rebond, de clignotement, de zoom (rien ne grossit), de flash, de tremblement
  de l'écran.** — _Machine, à construire ; Gardien._
- **G-53 — Toujours « réduire les animations ».** Chaque animation des feuilles de style a sa règle
  qui la coupe ; une vue PixiJS est alors dessinée une fois, immobile (ni ralentie, ni « presque
  arrêtée »), puis redessinée et repeinte seulement quand ce qu'elle montre ou sa taille change. Le réglage
  se lit à un seul endroit du code (`game/motion.ts`), et se relit s'il change en cours de partie. —
  _Machine._
- **G-54 — Toujours le budget du téléphone** : une animation ne fait bouger que `transform` et
  `opacity` ; jamais une animation sur une forme floutée ou mélangée ; au plus 12 choses qui bougent
  à la fois hors de la planche ; une vue cachée arrête sa boucle (F-16). Les exceptions :
  - sur la carte, les troupes en route sont peintes sur une seule toile, gravées d'avance, sans flou :
    douze cellules au plus par sortie, trente-six pour trois sorties (propriétaire, ADR 0181,
    décision 10), chacune avec, tant qu'elle avance, un sillage de trois petites bulles au plus ;
  - le halo du chapeau du coffre champignon (G-30), un lavis flou qui respire dans sa scène d'ouverture
    (propriétaire, ADR 0152, décision 11) ;
  - à l'ouverture d'un coffre, les essences, leurs gains, le voile de la goutte et la jauge, jusqu'à
    quinze choses pour dix essences (ADR 0166).

  — _Machine, à construire ; Gardien._

- **G-55 — Toujours moins d'une seconde** pour un retour (la victoire seule va à 1,2 s), et il ne
  bloque jamais le geste suivant. Seule exception (propriétaire, ADR 0166) : la fête d'un héros débloqué,
  de 1,2 à 6 s selon sa rareté, qu'un toucher passe à tout moment, et des essences, posées en 2 s au plus,
  vibration comprise. — _Machine, à construire._

### Accessibilité

- **G-56 — Toujours un contraste de 4,5** pour un texte (3 à partir de 24 px). — _Machine, à construire._
- **G-57 — Jamais une information par la couleur seule** : une forme ou un mot la double. Seule
  exception : dans les Récits et le rapport de combat, un autre joueur se lit à la couleur autour du
  portrait (propriétaire, ADR 0177) et au nom (ADR 0232). — _Gardien._
- **G-58 — Toujours un nom dit à voix haute** pour un bouton sans texte. — _Machine, à construire ; Gardien._
