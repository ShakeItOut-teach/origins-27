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
| `--gold`      | `#F2C14E`                   | **Récompenser** : coffres, niveaux, le point or d'un onglet. 10,4.                         |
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

**Le monde garde ses teintes de planche** : `--plate` (la planche noire), `--bone` (le trait d'os),
les teintes éclaircies `--plate-prussian`, `--plate-madder`, `--plate-gamboge`,
`--plate-verdigris`, `--plate-moss`, lues par PixiJS dans `packages/client/src/cell/plate.ts`, et
le nuancier de la cellule (`--pigment-*`, ADR 0075). Elles ne servent qu'aux dessins que le code
fait (§ 7), jamais à l'interface.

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

- **Pastille d'attente.** Rond de 18 px, corail (une tâche, une menace), le nombre en sombre, graisse 700. Une récompense est un point or seul, sans nombre ; il se pose aussi sur le bouton à toucher (ADR 0177). Son nombre est dit à voix haute, « à prendre » pour une récompense, « en attente » sinon.
- **Repère.** Une icône au trait dans une case de 44 px de haut, plus large pour le tuto et son compte, dans l'en-tête, à gauche de l'aide : les alertes (corail), le tuto, les événements. Ce qu'il ouvre se pose sous l'en-tête, à droite, sur un panneau qui flotte.
- **Bouton.** Cinq sortes, deux tailles, cinq états : G-10 à G-14.
- **Fiche.** Panneau qui monte du bas, coins de 26 px en haut, sans filet double, sur le voile. La croix ronde au trait en haut à droite.
- **Étiquette.** Petite pilule au filet, chiffres en Plex Mono (« Niv. 2 »).
- **Focus.** Au clavier, un contour de 2 px en accent (`--accent`), décalé de 2 px.

Propres à un écran, décrits dans `charte-ecrans.md` : l'en-tête, la pastille de ressource, la barre
des onglets, les pages d'un onglet, la page, la bande de l'attaque, la languette et la rangée des
héros, le bouton de niveau, le curseur d'un nombre, l'envoi d'un groupe, la lame, la carte.

## 7. Illustration : le monde gravé

- **Le monde est gravé, l'interface est au trait** (G-01). Le monde : la cellule, ses organites, la
  carte, les APEX, les cellules filles, les héros, les coffres.
- **La cellule du joueur est toujours dessinée par le jeu, en direct** (`cell/draw.ts`) : une image ne
  la remplace jamais (propriétaire, ADR 0151). Le reste est fait des gravures du propriétaire.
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

## 11. Où sont les choses

Le tableau des fichiers est dans `charte-controles.md`. Les deux premiers à connaître :
`packages/client/src/theme/tokens.css` (les jetons) et `packages/client/src/ui/LineIcon.tsx` (les icônes
au trait).

## 12. Présenter le jeu

Tout ce qui sert à montrer le jeu est fabriqué par des scripts, jamais retouché à la main : la page de
présentation, le film, les planches et l'icône. Les commandes, leur ordre et les pièges :
`charte-presentation.md`.

## 13. Les règles strictes (G-01 à G-60)

Demande du propriétaire du 13/12/2026 : « Il faut une charte graphique qui, malgré les compactages,
reste et soit utilisés. […] il me faut des règles strictes et bonnes pour notre jeu » (ADR 0100).

Réécrites le 19/12/2026 pour la charte v3 (ADR 0138) : les règles de dessin, de boutons, de
polices, de coins, de filets et d'ombres ; celles du son, de l'écriture, du mouvement et de
l'accessibilité ne changent pas.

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

- **G-01 — Toujours deux familles, chacune à sa place : le trait pour l'interface, la gravure pour
  le monde** (ADR 0138). Une icône d'interface (onglet, bouton de l'en-tête, repère, croix,
  ressource, action) est au trait (`ui/LineIcon.tsx`). Ce qui vit et ce qui se gagne est gravé :
  la cellule et ses organites sur la lame, la carte, les APEX, les cellules filles, les héros, les
  coffres, les figures des pages. Jamais une gravure pour un bouton de l'interface,
  sauf la file et le prochain pas, dans la rangée sous la lame, qui montrent la gravure de l'organite
  (ADR 0179) ; jamais une icône au trait posée dans le monde. Écart compté, qui disparaît avec le lot qui refait chaque
  écran : les icônes gravées des signes du Centrosome, de
  la grille des gènes, de l'arbre des évolutions et des marques d'allié et d'ennemi dans les
  listes. — _Machine, à construire._
- **G-02 — Jamais de dessin écrit dans un écran.** Aucun `<svg>`, `<path>`, `<circle>`… dans un
  composant de `src/ui/` ou dans `App.tsx`, hors des fichiers de la famille : `ui/LineIcon.tsx`
  (les icônes au trait), `ui/Glyph.tsx` (l'icône gravée), `ui/icons.tsx` (les signes des
  ressources et des proies) et cinq figures : `ui/SporeChest.tsx` (le coffre, § 7),
  `ui/Portrait.tsx` (la photo de profil, ADR 0191),
  `ui/RivalVignette.tsx` (le portrait du rival), `ui/ResearchTree.tsx` (les traits de l'arbre) et
  `ui/GeneGrid.tsx` (les médaillons et les deux traits de la grille des gènes, ADR 0112).
  `ui/TreeGlyph.tsx` reste toléré tant que G-01 n'est pas soldée. La silhouette faite main de
  `ui/SeasonGate.tsx` est un écart. — _Machine, à construire._
- **G-03 — Jamais d'émoji ni de caractère-dessin pour dire une chose.** Ni dans un texte du jeu, ni
  dans un écran : pas de flèche (→ ← ↑ ↓), de croix (× ✕), de coche (✓), d'étoile (★), de rond
  (● ○), de losange (◆), de symbole (⚔ ⚠ ♥). Une flèche, une croix, une coche sont des icônes au
  trait. Les signes d'imprimerie du texte restent permis : « », —, …, ·, ×2 dans un nombre
  (choix 4A). — _Machine, à construire._
- **G-04 — Toujours un pictogramme par rôle, et un rôle par pictogramme.** Deux choses qui font des
  choses différentes n'ont jamais le même dessin ; une même chose a le même dessin partout (le
  Centrosome dans la cellule, dans sa fiche, dans l'arbre). Le pictogramme montre ce que fait la
  chose, pas ce qu'elle est (§ 7). Dans l'arbre des évolutions, chaque évolution a son propre dessin
  (choix 3A) ; chaque branche a aussi son icône, près de son nom (ADR 0120). Un APEX a sa planche et son icône d'unité : la même gravure, recadrée (ADR 0116). Un organite a sa gravure sur la lame, son pictogramme partout ailleurs (ADR 0134), sauf dans la rangée sous la lame, où la file et le prochain pas reprennent sa gravure (ADR 0179). — _Machine, à construire (deux noms ne partagent pas le même dessin) ; Gardien (le dessin dit le rôle)._
- **G-05 — Toujours une taille permise.** Une icône au trait mesure 24 px (onglet, bouton de
  l'en-tête, repère, bouton icône) ou 20 px (dans un texte, une pastille de ressource, une croix de
  fiche). Une gravure mesure 40 px (médaillon), 32, 24 ou
  20 px (fiche, liste, texte, languette des héros). Jamais entre deux. Une cellule fille : 32 px dans une fiche, 24 px
  dans une liste, 20 px dans un texte (ADR 0107) ; en route sur la carte, 29 px (film A, choisi par le
  propriétaire le 24/12/2026, ADR 0181) ; au Centrosome, 40 px dans la case de son
  rôle, 24 px sous 360 px de large ou quand une cinquième case s'ajoute, et la grande troupe prend presque toute la place entre la tête et
  les rôles (la moitié de la largeur, 220 px au plus, ADR 0196), ou les trois cinquièmes au Spliceosome (ADR 0197) ; dans une armée où combat un APEX, deux fois
  moins : 16, 12 et 10 px (ADR 0116). L'APEX en unité prend les tailles d'une cellule fille. La
  gravure d'un organite sur la lame prend un sixième du petit côté de la plaque (ADR 0182), 96 px au
  plus, et 40 px dans la rangée sous la lame (ADR 0179). Sur la carte et
  dans ses fiches (ADR 0143, propriétaire, 21/12/2026, « 8. Ok », ADR 0152), une gravure prend
  42 px dans l'anneau de 52 px d'une cible de l'océan, 38 px dans celui de 48 px de la goutte, 36 px dans celui de 44 px d'un lieu ou d'une proie de l'océan (ADR 0169), 52 px dans une ligne du
  tableau et 132 px en tête de fiche ; les boutons de zoom gardent l'icône au trait de 24 px d'un
  bouton icône. Dans une fiche d'envoi, 88 px en tête. Dans la rangée des héros, à l'envoi et au Symbiosome,
  40 px, leur marque de 14 px dans un rond de 20 (ADR 0208 ; dessins
  acceptés par le propriétaire le 23/12/2026, « Oui les dessins me conviennent, lance le chantier »,
  ADR 0174) ; 40 px en tête d'une fiche étroite. La photo de profil (ADR 0191) : 140 px en aperçu, 60 px dans une case, 40 px dans
  l'en-tête, 36 px dans un bouton de partie ; 40 px dans une ligne du classement, 140 px dans la fiche d'un
  joueur (ADR 0193). Sur la carte et dans ses fiches, le portrait d'un joueur prend la place et la taille d'une
  gravure ; dans l'anneau de sa propre cellule, il le remplit (ADR 0193). —
  _Machine, à construire._
- **G-06 — Toujours un niveau visible.** Ce qui a un niveau le porte sur son icône : une étiquette
  en pilule, le chiffre en Plex Mono (« 10 », « Niv. 2 »). Le rang d'une cellule fille est une
  étiquette serrée au coin de sa silhouette, le chiffre à 10 px en sombre sur la couleur de son
  rang : vert tendre, bleu clair, violet clair, ocre clair, le texte clair au rang 5 (`--rank-1` à
  `--rank-5` ; choix 9A, 17A, 18A, ADR 0107). La même étiquette partout ; dans un texte, à 20 px,
  elle se tait. Quatre exceptions, et le Centrosome, où
  le niveau se lit en entier (« Niv. 5 ») dans la rangée des niveaux, pas au coin de la grande troupe
  ni des rôles (ADR 0196), comme au Spliceosome, où il est aussi sous chaque nom (ADR 0197). Sur la carte, une cellule fille en route ne porte pas son niveau
  (propriétaire, 24/12/2026 : « On retire, ça m'a perturbé aussi », ADR 0181). À côté d'une cellule fille réduite (une armée où marche un APEX,
  ADR 0116), l'étiquette se pose à côté d'elle, pas au coin, pour ne pas la couvrir (accord du
  propriétaire : « Oui, à côté »). Sur la lame, pendant le chantier d'un organite, le minuteur prend
  la place de son niveau, qui revient dès la fin du chantier et reste dans sa fiche (propriétaire,
  21/12/2026, « B », ADR 0152, décision 12) ; le Noyau garde les deux. Sur la lame encore, le
  niveau d'un organite et celui du Noyau n'ont pas de pilule : le chiffre seul, en Plex Mono,
  détouré d'un trait net de la nuit (`--detour`, ni flou ni halo, G-30), posé sur le dessin, en
  bas à droite de l'organite, au milieu du médaillon du Noyau (propriétaire, 21/12/2026,
  ADR 0152, décision 13). Le tableau de la lame et la fiche gardent l'étiquette. La force d'un héros s'écrit toujours avec
  une décimale, coupée et non arrondie (« +10,8 % », propriétaire, 25/12/2026, ADR 0207) ; un rapport
  d'avant garde son entier. — _Machine (`game/heroView.test.ts`, `game/battleReport.test.ts`,
  `ui/TroopGlyph.test.ts`, `ui/Slide.test.ts`) ; Gardien._
- **G-07 — Toujours les mêmes états, dits de la même façon.** Actif ou choisi : le fond se lève
  (`--raised`) et l'icône passe à l'accent ; sur la planche, le filet passe à l'os ; sur la lame,
  un seul anneau à l'accent (ADR 0151), et, pendant qu'on le glisse, un rond pointillé à l'accent là
  où il se posera, si ce n'est pas sous le doigt (choix de Claude, à confirmer, ADR 0182) ; au Centrosome, la silhouette choisie garde ses couleurs,
  c'est le nom de son rôle qui passe à l'accent, et l'étiquette de son niveau s'en cercle (ADR 0196). Au Profil, la figure, l'eau ou le contour
  porté a le fond levé et un anneau à l'accent, le cadenas touché le fond levé seul (ADR 0191). Dans la rangée des héros,
  celui qui tient la place a un anneau à l'accent et sa force à l'accent, sans fond levé (ADR 0208). Verrouillé : le cadenas au trait et un filet en pointillé.
  En cours : le minuteur en Plex Mono ; dans la tête d'un bâtiment, une jauge or derrière lui (ADR 0195) ;
  sur la lame, d'une seule unité (« 12 min »), à la place du
  niveau de l'organite (G-06), là où ses voisins lui laissent de l'eau. Il se pose selon la place
  réelle : dessous, centré tant que rien ne gêne, sans couvrir un voisin ni sortir de la plaque
  (ADR 0182). Celui du Noyau se pose sous la cellule, son niveau reste au milieu du médaillon. Les
  chantiers qui attendent ne se montrent plus sur l'eau : ils sont dans la rangée sous la lame, une
  gravure et son niveau visé par chantier, et leur détail dans la fiche qu'elle ouvre (ADR 0179, à la
  place de la décision 15 de l'ADR 0152). Prêt : le point or sur un
  onglet, sur le bouton à toucher et sur chaque gène à toucher (ADR 0177) ; sur une case du tableau de la lame, le « + » sombre sur l'or (ADR 0151). Un état ne se dit jamais par la couleur seule. — _Gardien._
- **G-08 — Jamais une icône retouchée à la main.** Une icône au trait est dessinée une fois, dans
  `ui/LineIcon.tsx` : grille de 24, trait de 1,5, bouts et angles ronds, sans remplissage, la
  couleur du texte qui la porte. Une gravure garde ses mesures calculées par `engrave.ts`
  (contour 2,3 ; hachures 0,75 ; ombre décalée de 1,3 et 1,4 ; lavis décalé de 2,2 et 2,5). Une exception (lecture de Claude, ADR 0181, décision 7) : sur la carte,
  une cellule fille qui se tourne n'a ni trait d'ombre ni lavis décalé ; gravés d'avance, ils
  tourneraient avec elle et passeraient du côté de la lumière (G-28). Ses hachures, posées après,
  disent l'ombre. —
  _Machine, à construire._
- **G-09 — Toujours les mêmes signes de ressource.** L'hexagone du sucre, les briques, les grains
  des protéines et l'éclair de l'énergie, au trait, sont les mêmes dans la pastille, le coût, le
  gain, le grain qui vole et la fiche. — _Machine, à construire (un seul fichier les dessine)._
- **G-60 — Toujours une icône et son chiffre à la place d'une phrase, dans un rapport** (ADR 0146).
  Le propriétaire, le 20/12/2026 : « Pour les rapports et en règle générale, on doit mettre des
  icônes à la place des mots. Un petit point d'interrogation pour que les gens comprennent ce que
  sont tous ces icônes (au cas où) et les chiffres et basta. Ça laisse de la place et c'est plus
  simple. Notre design est bien plus épuré ». Un rapport (la liste des Récits, le rapport d'un combat,
  l'espionnage) montre des icônes et
  des chiffres, jamais une phrase : la sorte du rapport et son issue, les forces, l'écart, les
  cellules filles parties et perdues, le butin, le héros et ce qu'il a ajouté, le niveau de la
  Paroi, ce que la sonde a vu. Restent écrits : les noms
  propres (un rival, un héros), les onglets et les boutons d'action (un verbe, G-14). Le rapport d'un
  combat écrit aussi ce que le propriétaire a demandé à lire d'un coup d'œil (ADR 0168), et validé le
  23/12/2026 : « Oui je confirme ces mots en plus nécessaires a la bonne compréhension des rapports ».
  Ce sont « Victoire » ou « Défaite », « Attaque » et « Défense », « Vous », « La proie » ou « Un rival » à la
  place d'un nom que le jeu n'a pas, le nom de la rareté d'un héros, et une absence dite (« Aucun
  butin », « Sans héros », « Sans cellules filles », un détail qui n'a pas été gardé). Au-dessus de
  « Refaire », la suite du rapport écrit en une phrase pourquoi l'attaque ne peut pas partir (ADR 0144),
  ou ce qu'elle risque entre amis (ADR 0211). Chaque fait
  garde sa phrase entière pour les lecteurs d'écran (`aria-label`), jamais affichée. Un « ? »
  discret, bouton icône, ouvre sur place la légende de toutes les icônes de l'écran, et d'aucune
  autre. Une exception : le « ? » de la fiche d'un organite commence par ce que l'organite donne
  aujourd'hui et au niveau suivant (ADR 0188 ; propriétaire, 24/12/2026 : « Gardons le "?" Pour avoir
  ce genre d'informations »). La légende n'est pas une fenêtre de plus (G-18) : Échap la referme
  et rend le focus au « ? ». Les icônes sont celles de `ui/LineIcon.tsx` et les gravures du monde (cellules filles, Paroi) ; une
  icône d'interface n'est jamais posée dans le monde (G-01). Rien ne disparaît : chaque chiffre
  d'avant reste. « En règle générale » : les autres écrans y viendront avec le lot qui les refait.
  — _Machine (`game/facts.test.ts`, pour l'espionnage et les gains, et `game/battleWhy.test.ts`, pour
  l'explication d'un combat : à l'écran, un chiffre ou un nom propre, jamais un mot ;
  `game/battleWhy.test.ts` : la légende nomme chaque icône de l'explication, une fois ;
  `game/battleReport.test.ts` : elle reçoit les icônes des deux camps ; `ui/JournalSheet.test.ts` : la
  phrase n'est qu'en `aria-label`) ; Gardien (le reste, sur les captures)._

### Boutons

- **G-10 — Toujours une des cinq sortes de bouton**, et rien d'autre :
  1. **principal** : pilule blanche (`--white`), texte sombre (`--on-light`) ; un seul par écran ;
  2. **discret** : transparent, texte clair, bordé du filet ;
  3. **danger** : transparent, texte et filet corail ; seulement dans une confirmation en deux
     temps (règle F-13) ;
  4. **icône** : un rond de 44 à 48 px, l'icône au trait de 24 px, son nom dit à voix haute ;
  5. **lien** : un mot souligné, qui ouvre une autre fiche ou une autre page.
     Seule exception : la bande de l'attaque (§ 6, ADR 0102), choisie par le propriétaire.
     Une ligne de liste qui s'ouvre d'un toucher sur toute sa largeur (la ligne d'un rapport,
     ADR 0144, décision 1) n'est pas un bouton de ces cinq sortes : c'est une ligne, sans fond ni
     filet de bouton, le geste le plus fluide au pouce (propriétaire, 21/12/2026, « Oui on
     garde », ADR 0152).
     Un bouton écrit dans un écran porte la classe de sa sorte (`button`, `button-quiet`,
     `button-danger`, `glyph-button`, `link-button`) ou passe par le composant de sa sorte. — _Machine, à construire._
- **G-11 — Toujours deux tailles de bouton seulement** : normal (48 px de haut, texte de 15 px) et
  petit (44 px de haut, texte de 13 px). Jamais une zone à toucher sous 44 × 44 px. — _Machine, à construire (les hauteurs dans les feuilles de style) ; Gardien (captures)._
- **G-12 — Toujours les cinq états du bouton.** Repos. Survol (ordinateur) : le fond se lève.
  Appuyé : il descend d'un point (0,1 s). Éteint : fond levé, filet en pointillé, texte secondaire.
  En attente : le libellé reste, un minuteur ou « … » le suit ; jamais une roue qui tourne. — _Gardien._

- **G-13 — Jamais un bouton éteint muet.** Un bouton éteint dit, juste dessous, ce qui manque et où
  le trouver (règle F-03). Au Centrosome, rien ne bouge (propriétaire,
  23/12/2026 : « Okay pardon, B pour qu'il ne bouge », ADR 0163) ; pour cela, ce qui manque se dit
  juste au-dessus du bouton, à la place du curseur (lecture de Claude, ADR 0163), au Spliceosome aussi (ADR 0197) ; le panneau des dons de
  l'alliance fait de même (choix de Claude, à confirmer, ADR 0203). Le bouton de niveau le dit
  sur lui-même, l'explication longue juste dessous (ADR 0195). —
  _Gardien._
- **G-14 — Toujours un verbe sur un bouton de texte**, qui dit ce qui va se passer (« Naître »,
  « Ouvrir le coffre »). Jamais « OK », « Valider », « Cliquez ici ».
  Deux exceptions : le bouton du premier écran, à l'arrivée (`arrival.descend`), qui dit
  « C'est parti » (« Let's go » en anglais) sans dire qu'il lance la descente (propriétaire,
  23/12/2026 : « Le bouton pour aller dans le jeu serait "c'est parti" », ADR 0159) ; et « Tout »,
  « 1/3 » et « Juste assez », qui choisissent un groupe sans l'envoyer (propriétaire, 23/12/2026, sur
  les dessins qui les portent : « Oui les dessins me conviennent, lance le chantier », ADR 0174). —
  _Gardien ; Machine pour le texte de la première exception (`packages/client/src/ui/Arrival.test.ts`)._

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
- **G-17 — Toujours trois façons de fermer** : la croix ronde au trait en haut à droite, la touche Échap, et
  un toucher sur le voile (sauf une confirmation). Jamais un bouton « Fermer » en texte seul. Seule
  exception : la fiche de panne d'un morceau chargé à la demande se ferme par Échap et par un
  toucher sur le voile, sans croix, le voile libre au-dessus d'elle étant mesuré (propriétaire,
  22/12/2026, « Si oui on laisse ainsi », ADR 0152, décision 18). L'ouverture des capsules prend tout
  l'écran : la toucher fait avancer, la croix et Échap la ferment (propriétaire,
  23/12/2026, « Ça me convient », ADR 0166) ; un coffre seul, une fois posé, se ferme aussi d'un toucher, et
  toucher à côté de leur bilan, ou de celui des coffres de ressources, ne le ferme pas ; le toucher sur un
  coffre seul et le « Continuer » du bilan des héros attendent 1,1 s (`--dur-read`), le temps de lire (choix
  de Claude, ADR 0185). —
  Toute fenêtre passe par le composant unique `ui/Dialog.tsx` (focus posé et gardé, titre relié) ;
  jamais une fenêtre faite à la main. — _Machine, à construire (test du composant de dialogue, règle F-12) ; Gardien._
- **G-18 — Jamais deux fenêtres l'une sur l'autre.** Ce qui arrive pendant qu'une fenêtre est
  ouverte attend son tour (la file des combats, des coffres, des tutos). Une fiche ouverte se ferme
  avant qu'une autre s'ouvre. — _Gardien._
- **G-19 — Jamais une action qu'on ne trouve que par un geste caché** (appui long, glisser, double
  toucher). L'appui long montre le nom d'une icône ; il ne fait rien d'autre, sauf sur la
  lame : il soulève un organite et, sur le noyau, ouvre le menu de la lame (ADR 0150) :
  « Voir en tableau », « Changer les couleurs des organites », « Changer le fond de la lame »,
  « Remettre en place ». Une ligne l'explique tant qu'il n'a pas servi, et le clavier y mène aussi (les
  flèches, la touche Menu). Un organite reste où on le lâche, n'importe où sur la plaque (ADR 0182) ;
  soulevé puis lâché sur place, il reste pris, et un toucher sur la plaque l'y pose, sans glisser
  (choix de Claude, à confirmer, ADR 0178 et 0182). Sur la carte, plus aucun appui long : chaque action a son bouton (ADR 0169). — _Gardien._
- **G-20 — Toujours le coût avant l'action** : le signe de la ressource et son chiffre sont sur le
  bouton ou juste au-dessus, en corail s'il manque. — _Gardien._

### Son

- **G-21 — Toujours passer par le registre des sons.** Un son se choisit dans `game/soundCues.ts`
  (la liste `CUES` et la table « événement → son ») et se joue par le moteur de `src/sound/`.
  Jamais `new Audio`, `AudioContext` ou un fichier son ailleurs. Seule exception : la bande son du
  film de l'arrivée, qui fait partie de sa vidéo et se joue avec elle (`game/filmPlayer.ts`,
  ADR 0184). — _Machine, à construire._
- **G-22 — La table « événement → son » :**

  | Ce qui arrive                                                             | Son                                                          |
  | ------------------------------------------------------------------------- | ------------------------------------------------------------ |
  | Toucher un bouton                                                         | `click`                                                      |
  | Récolter, une expédition qui rentre                                       | `harvest`                                                    |
  | Lancer un chantier                                                        | `build`                                                      |
  | Un chantier, une évolution, une mutation finis                            | `buildDone`                                                  |
  | Une cellule fille née                                                     | `ready`                                                      |
  | Faire naître des cellules filles                                          | `recruit`                                                    |
  | Une cellule fille transformée (ADR 0197)                                  | `ready`                                                      |
  | Lancer une transformation (ADR 0197)                                      | `recruit`                                                    |
  | Envoyer une chasse, un pillage, une escorte                               | `attack`                                                     |
  | Un rapport qui revient                                                    | `report`                                                     |
  | Une défense tenue, l'APEX atteint                                         | `win`                                                        |
  | Une attaque subie, des troupes affamées                                   | `lose`                                                       |
  | Un coffre, une récompense de ligue, un palier                             | `reward`                                                     |
  | Une capsule ouverte : un héros débloqué (ADR 0166)                        | `win`                                                        |
  | Une capsule ouverte : un héros déjà à vous (ADR 0166, 0173)               | `reward`                                                     |
  | Une capsule ouverte : des essences (ADR 0166)                             | `harvest`                                                    |
  | Une étoile acquise sur la fiche d'un héros (ADR 0173)                     | `reward`                                                     |
  | Un tuto récompensé                                                        | `tuto`                                                       |
  | L'alliance (aide, cadeau, entrée)                                         | `alliance`                                                   |
  | Une attaque en route vers vous                                            | `incoming`                                                   |
  | Un jour de saison qui change                                              | `season`                                                     |
  | ⏳ Question 5 : un ordre refusé, un bouton éteint touché                  | `refuse` (son court et sourd), jamais le clic d'une réussite |
  | Une cellule fille sous cadenas touchée (bouton `aria-disabled`, ADR 0131) | `refuse`                                                     |

  **Chaque événement du jeu a sa ligne** : un son, ou un silence écrit (`null`) et relu. Jamais un
  événement oublié, qui se tait sans que personne l'ait choisi (aujourd'hui : 20, dont déclarer la
  guerre, faire la paix, migrer, envoyer une récolte). Un événement nouveau entre dans
  cette table et dans `CUES`, jamais ailleurs. — _Machine, à construire (la table couvre tous les événements du moteur ; chaque son de la liste est dans la table, et inversement)._

- **G-23 — Toujours les mêmes volumes** : au départ, musique à 15 %, effets à 60 % (ADR 0072). Le
  film de l'arrivée, muet tant qu'on ne touche pas son bouton, garde le volume de sa bande son
  (ADR 0184). Au plus deux sons à la fois ; un même son jamais deux fois en 0,15 s. — _Machine pour « au plus deux sons » (`game/soundCues.test.ts`) ; à construire : les volumes de départ (15 % et 60 %) et l'écart de 0,15 s._
- **G-24 — Toujours un son qu'on peut couper.** « Ma partie › Réglages › Son » : le son, la musique, les
  effets. Aucun son avant le premier geste du joueur ; silence quand le jeu est caché. — _Machine pour « aucun son avant le premier geste » et « silence quand le jeu est caché » (`sound/useSound.test.ts`) ; à construire : les trois réglages de « Son »._
- **G-25 — Jamais de grave continu ni de vent** (ADR 0071, 0076) : rien sous 120 Hz qui dure, pas
  de souffle. Un bruit d'eau, très faible, au plus. — _Gardien._
- **G-26 — Toujours le crédit de la musique.** « Underwater Exploration » (tcarisland, licence CC
  BY 4.0), qui est aussi celle du film de l'arrivée (ADR 0184), est cité dans « Son » et dans « Règles et confidentialité ». — _Machine (crédit dans « Son » : `ui/SoundPanel.test.ts` ; dans « Règles et confidentialité » : `ui/LegalPanel.test.ts`)._

### Ambiance

- **G-27 — Toujours la nuit, pour l'interface comme pour ce qui vit.** Pages, fiches, fenêtres,
  barres : la nuit et ses panneaux (`--night`, `--panel`, `--raised`), jamais de papier clair. La
  cellule : sur la lame, une eau sombre (`--slide-water`), sans grille ni verre clair (ADR 0151,
  réponse du propriétaire). La carte : la goutte puis l'océan, chaque zone une eau sombre de son
  palier (`--cut-water-*`), ce qui s'y lit sur une étiquette (`--cut-pill`) (ADR 0169). — _Gardien._
- **G-28 — Toujours la lumière d'en haut à gauche** : reflet couleur d'os à gauche, ombre portée en
  bas à droite, hachures du côté de l'ombre. Une cellule fille qui se tourne vers sa route garde son
  ombre en bas à droite de l'écran : le corps tourne, les hachures se posent après, droites
  (ADR 0181). — _Machine (`game/tripPaint.test.ts` : la cellule fille qui tourne) ; Gardien._
- **G-29 — La profondeur se dit par paliers.** Des Abysses à la Zone éclairée, l'eau sombre passe
  d'un palier à l'autre (`--cut-water-*`) par marches nettes, un cercle après l'autre, jamais par
  un dégradé lisse (ADR 0169) ; chaque zone change sa vie (plancton, prédateurs, sources chaudes),
  jamais ses boutons ni ses polices. La terre ferme est le dernier palier. — _Gardien._
- **G-30 — Jamais de lumière qui brille** : ni halo, ni néon, ni reflet animé. Seule exception :
  le léger halo clair du chapeau du coffre champignon (coffres de récompense et cadeau d'alliance,
  ADR 0139), dans sa scène d'ouverture (propriétaire, 21/12/2026, « Non les deux me vont sur les
  coffres », ADR 0152, décision 10). Un coffre de héros, qui s'ouvre en capsules, n'a pas de halo. Un seul
  autre flou, `--hero-unknown-blur` : le héros que le joueur n'a pas encore débloqué, dans la collection,
  sur sa fiche, à l'ouverture des coffres, dans leur bilan et dans le choix de la photo de profil (ADR 0191) ; un héros débloqué est toujours net (propriétaire, 24/12/2026, ADR 0166). Le héros d'un autre joueur, dans un
  rapport de combat, est toujours net aussi (ADR 0168). — _Machine, à construire (aucun `filter: blur`, `drop-shadow` ou `text-shadow` hors des jetons) ; Gardien._
- **G-59 — Toujours une couleur des jetons.** Une couleur s'écrit `var(--…)` d'un jeton de
  `theme/tokens.css` (CSS) ou vient de `cell/plate.ts` (PixiJS). Jamais un code `#…`, `rgb()`, `hsl()`,
  `0x…` ou un nom de couleur ailleurs ; jamais de `color-mix()` ni de dégradé hors de `tokens.css` ;
  jamais les anciens noms de jetons dans le code neuf. Une teinte garde son rôle (§ 3) : le corail
  pour la menace, le vert pour la vie, l'or pour ce qui se gagne, le dégradé signature pour ce qui
  est précieux ; sur la carte, PVE, PVP et alliés. Deux exceptions. D'abord, là où le navigateur
  exige une couleur écrite, sans lire les jetons (ADR 0156) : la balise `theme-color` de
  `packages/client/index.html` (`--bar`), le manifeste `manifest.webmanifest` (`theme_color` :
  `--bar` ; `background_color` : `--night`), et les pages de présentation `/decouvrir/` et
  `/discover/`, dont les couleurs de l'Atlas sont écrites une fois, en tête de
  `scripts/make-presentation.cjs`. Ensuite, l'icône du jeu (ADR 0157) : les trois teintes de la
  cellule et le dégradé de l'eau dans `scripts/make-icons.cjs` ; dans
  `packages/client/public/icons/icon.svg`, ces couleurs et celles des jetons que le script y
  recopie ; rien d'autre. — _Machine (couleur écrite dans une feuille de style : `pnpm regles`, règle F-08 ; la balise et le manifeste égalent leurs jetons : `theme/browserBar.test.ts` ; la page de présentation est celle de son script : `theme/presentation.test.ts` ; l'icône lit ses jetons et les teintes de la cellule du jeu : `theme/icons.test.ts` ; aucun dégradé dans une feuille de style : `theme/charte.test.ts`) ; à construire pour le code TypeScript, les `color-mix()` et les anciens noms de jetons._

### Écriture

- **G-31 — Toujours vouvoyer le joueur.** Jamais « tu », « ton », « ta », « tes ». — _Machine (`packages/data/src/charte.test.ts` : les pronoms « tu », « toi », « ton », « ta », « tes », « te », « t’ ») ; Gardien (le reste de la phrase)._
- **G-32 — Jamais de point d'exclamation, jamais les coulisses.** La voix est celle d'un
  naturaliste : elle décrit ce que le joueur voit et ce qu'il peut faire. Elle n'énonce ni une
  règle de conception (« aucun hasard »), ni une promesse ou une décision de l'équipe (« pour les
  plus assidus », « nous lisons tout »), ni l'annonce de ce qui viendra (« plus tard, on les
  apprivoise ») : ce qui arrive dans le jeu s'écrit dans les notes de mise à jour (ADR 0100,
  point 8). Une règle dont le joueur a besoin pour décider reste (« à égalité, la garde tient »).
  Seule exception : les textes du film de l'arrivée (`film.*`), acceptés par le propriétaire le
  25/12/2026, qui promettent un jeu gratuit, sans « pay to win » (ADR 0184). —
  _Machine (`packages/data/src/charte.test.ts` : le point d'exclamation, et une liste de mots des
  coulisses qui grandit avec chaque phrase retirée) ; Gardien (le reste)._
- **G-33 — Jamais de capitales écrites dans un texte pour crier.** Les capitales des
  étiquettes viennent du style, jamais du texte ; les titres n'en ont pas (ADR 0117). Seuls les sigles s'écrivent en capitales : ATP, ADN, APEX.
  Seule exception : le mot « LE » (« THE » en anglais) de l'accroche de l'arrivée
  (`arrival.pitchStrongest`), en gras et en capitales (propriétaire, 23/12/2026 : « Le en gras et
  en majuscule c'est bien », ADR 0159). —
  _Machine (`packages/data/src/charte.test.ts`)._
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
  Deux exceptions : l'accroche de l'arrivée (`arrival.pitchStrongest`) et les textes du film (`film.*`)
  gardent les mots du propriétaire, « joueurs » et « armée » (ADR 0159, 0184) ; la fiche du Noyau
  (`organelle.nucleus.role`) garde « bâtiments » en français (ADR 0176, point 6).
  — _Machine (ADR 0118) pour le nom des lignées : chaque mot qui commence comme le nom d'une
  lignée est ce nom, dans les textes du jeu (`charte.test.ts` de `data`) et sur la page de
  présentation (`theme/presentation.test.ts` du client) ; pour les mots interdits dans les
  textes des quêtes, des tutos, de la carte, des classements et des nouveautés, en français et en
  anglais (`charte.test.ts` de `data`) ; à construire : les mots interdits dans les autres textes (liste dans `@o27/data`)._

- **G-35 — Toujours la ponctuation française** : guillemets « » avec espaces insécables, tiret —,
  points de suspension en un seul signe (…), espace insécable avant « : ; ? ». Jamais « (s) » pour un
  pluriel : on écrit la phrase pour le nombre. En français comme en anglais, un compte reste sur une
  seule ligne : « 2 / 2 », « 3 / h » ont une espace insécable de chaque côté de la barre (le
  propriétaire, le 23/12/2026 : « que ce soit 2/2 sur la même ligne », ADR 0171). Dans une
  pastille, une étiquette ou un compteur serré, il s'écrit collé, sans aucune espace (« 7/10 »,
  « 3/4 ») ; jamais d'espace ordinaire à côté de la barre. Jamais un texte abîmé par un double encodage
  (« Ã© » à la place de « é »). — _Machine (`charte.test.ts` de `data` et du client : le pluriel entre parenthèses, le texte abîmé ;
  ADR 0118 : espaces insécables avant « : ; ? ! » et dans les guillemets, ni espace ordinaire ni
  signe collé, et points de suspension, dans les textes français du jeu (`charte.test.ts` de
  `data`) et sur la page de présentation, texte, images et balises `meta` compris
  (`theme/presentation.test.ts` du client) ; aucune espace ordinaire à côté d’une barre dans les
  textes du jeu des deux langues (`charte.test.ts` de `data`) ; le tiret et un compte écrit hors
  des textes restent au gardien)._
- **G-36 — Toujours une majuscule au début de la phrase et aux noms propres, et nulle part
  ailleurs.** — _Gardien._
- **G-37 — Toujours le français et l'anglais.** Chaque texte a ses deux langues dans `@o27/data`
  (règle F-07). Seule exception : les écrans du jeu filmés dans le film de l'arrivée, en français pour
  tous (ADR 0184). —
  _Machine (tests de `data` : mêmes clés en français et en anglais, aucun texte vide)._
- **G-38 — Toujours un refus qui dit ce qui manque et où le trouver.** — _Gardien._

### Polices

- **G-39 — Jamais une autre police que les trois** : la police du système pour le texte, les
  titres et les boutons (`--font-text`, `--font-title`), les capitales serrées pour les étiquettes
  (`--font-caps`), IBM Plex Mono pour les chiffres (`--font-number`) (ADR 0138). Seul Plex Mono est
  embarqué ; aucune police n'est chargée d'un autre site. Écart toléré, jusqu'à leur refonte : la
  page de présentation (`public/decouvrir`, `public/discover`) et le film
  (`scripts/video/montage.html`, `scripts/make-presentation.cjs`, `scripts/make-video.cjs`)
  gardent l'Atlas, Spectral et le Bodoni. — _Machine (une police écrite dans une feuille de style passe par un jeton : `pnpm regles`, règle F-08 ; `theme/typography.test.ts` : seul Plex Mono est téléchargé) ; Gardien (le reste)._
- **G-40 — Toujours une taille de l'échelle** : 12 · 13 · 15 · 17 · 19 · 23 · 34 · 40 px
  (`--font-size-1` à `--font-size-8`, ADR 0098). Jamais une taille écrite en chiffres, jamais sous
  12 px. Deux exceptions : le chiffre de l'étiquette du rang d'une cellule fille, à 10 px
  (`--font-size-tag`, choix 18A, ADR 0107), jamais un texte ; les gros titres du film de l'arrivée, à
  l'échelle du film (`game/arrivalFilm.ts`, ADR 0184).
  — _Machine (`theme/typography.test.ts` : rien sous 12 px, hors de l'étiquette du rang, seule à employer `--font-size-tag`) ; à construire : seulement les tailles de l'échelle._
- **G-41 — Toujours une graisse permise** : 400 pour le texte, 600 pour les titres et les
  intitulés, 700 pour un bouton et un mot appuyé ; Plex Mono 500. Dans une fiche d'envoi, 600 pour
  les choix « Tout », « 1/3 » et « Juste assez » (dessins acceptés le 23/12/2026, « Oui les dessins me
  conviennent, lance le chantier », ADR 0174). Les gros titres du film de l'arrivée sont en 700 (ADR
  0184). — _Machine (`theme/typography.test.ts` : le texte en 400, les titres en 600) ; à construire : le reste._
- **G-42 — Toujours un interligne permis** : 1,35 pour le texte, 1,1 pour les titres, 1 pour une
  ligne seule (chiffre, étiquette). — _Machine, à construire._
- **G-43 — L'interlettrage n'est que pour les capitales** : 0,08 à 0,12 em pour une étiquette ;
  un titre, sans capitales, n'en a pas (ADR 0117). — _Machine, à construire._

### Tailles et espacements

- **G-44 — Toujours un espacement de l'échelle** : 4 · 8 · 12 · 16 · 24 · 32 px (`--space-1` à
  `--space-6`). — _Machine, à construire._
- **G-45 — Toujours un coin des jetons** : 12 px pour un panneau ou une étiquette (`--radius`), la
  pilule pour un bouton ou une pastille (`--radius-pill`), 26 px en haut d'une fiche
  (`--radius-sheet`), le rond (50 %) pour un bouton icône ou un médaillon ; 2 px pour le
  repère et la plage de la jauge d'un envoi (mêmes dessins acceptés, ADR 0174). — _Machine, à construire._
- **G-46 — Toujours un seul filet** : 1 px, couleur du bord (`--line`), qui sépare deux lignes ou
  borde un panneau ; le pointillé de ce qui est éteint ou verrouillé ; le rond pointillé
  à l'accent là où un organite se posera (G-07, ADR 0182) ; le filet corail de la bande
  de l'attaque (§ 6, ADR 0102). Jamais de double filet, de filet double horizontal, de couronne
  graduée ni de trait qui ne sépare rien (épuré, ADR 0138). — _Machine, à construire._
- **G-47 — Toujours une seule ombre.** `--float` sous ce qui flotte au-dessus de la page (une
  fiche, une bulle, une note) ; sur la planche noire, le relief (`--relief`, `--plate-shade`).
  Jamais d'ombre dure décalée. — _Machine, à construire._
- **G-48 — Toujours une zone de toucher de 48 px** (`--touch`), jamais moins de 44. — _Machine, à construire ; Gardien._
- **G-49 — Jamais un cadre dans un cadre** : une page est faite de lignes séparées par un filet
  fin, ou de panneaux posés côte à côte, jamais d'un panneau posé dans un autre (choix 6A ; « pas
  de double cadre », ADR 0138). — _Gardien._

### Mouvement

- **G-50 — Toujours une durée et une courbe des jetons** (`--dur-*`, `--ease-*`, § 8). Jamais une
  durée écrite en chiffres. — _Machine, à construire._
- **G-51 — Ce qui bouge** : la vie (la cellule respire, les cils ondulent, le cytoplasme tourne, les
  organites flottent sur la lame, les cellules filles nagent, au Centrosome comme sur la carte), les retours (un bouton, un gain, un niveau, un coffre), un seul appel à la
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
  à la fois hors de la planche ; une vue cachée arrête sa boucle (règle F-16). Sur la carte, les
  troupes en route sont peintes sur une seule toile : douze cellules au plus par sortie, trente-six
  pour trois sorties, gravées d'avance, sans flou (propriétaire, 24/12/2026 : « Oui, c'est fluide,
  j'accepte l'exception », ADR 0181, décision 10). Chacune laisse, tant qu'elle avance, un sillage de
  trois petites bulles au plus sur la même toile (précision de Claude : la question posée ne parlait
  que des cellules). Seule autre exception : le halo du chapeau du coffre
  champignon (G-30), un lavis flou qui respire avec le coffre dans sa scène d'ouverture
  (propriétaire, 21/12/2026 : « Oui validés », à la recommandation « A : le garder et écrire
  l'exception », ADR 0152, décision 11). À l'ouverture d'un coffre, les essences, leurs
  gains, le voile de la goutte et la jauge bougent ensemble, jusqu'à quinze pour dix
  essences (ADR 0166 ; le propriétaire a vu les dix au repos le 23/12/2026, pas leur mouvement). — _Machine, à construire (propriétés animées) ; Gardien._
- **G-55 — Toujours moins d'une seconde** pour un retour (la victoire seule va à 1,2 s), et il ne
  bloque jamais le geste suivant. Seule exception : la fête d'un héros débloqué, de 1,2 à 6 s selon sa
  rareté, qu'un toucher passe à tout moment, et des essences, posées en 2 s au plus, vibration comprise
  (propriétaire, 23/12/2026, « Ça me convient », ADR 0166). — _Machine, à construire (les jetons de durée)._

### Accessibilité

- **G-56 — Toujours un contraste de 4,5** pour un texte (3 à partir de 24 px). — _Machine, à construire (test des contrastes des jetons, règle F-11)._
- **G-57 — Jamais une information par la couleur seule** : une forme ou un mot la double.
  Seule exception : dans les Récits et le rapport de combat, seule la couleur autour du portrait dit
  qu'un adversaire est un autre joueur (propriétaire, 24/12/2026, « oui au reste », ADR 0177). —
  _Gardien._
- **G-58 — Toujours un nom dit à voix haute** pour un bouton sans texte. — _Machine, à construire ; Gardien._
