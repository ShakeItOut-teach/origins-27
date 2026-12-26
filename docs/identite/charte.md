# Charte d'Origins 27 — la charte v3 : l'interface sombre, le monde gravé

Validée par le propriétaire dans la nuit du 18 au 19 décembre 2026, sur le prototype « v3 » de la
refonte (`refonte-ux\v3\`, hors du dépôt), puis imposée à tout le jeu le 19/12 au matin
(ADR 0138, qui remplace l'identité « Atlas » de l'ADR 0014 et la partie charte de l'ADR 0134).
**Tout ce qui se voit dans le jeu suit cette charte.** La page de présentation et le film gardent
l'Atlas jusqu'à leur refonte (voir G-39).

**Les règles strictes sont à la partie 13 (G-01 à G-60).** Chacune dit « toujours » ou « jamais »
et comment elle se vérifie ; un changement qui en enfreint une ne sort pas.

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

Le propriétaire, le 19/12/2026 : « là ya un mélange entre l'ancien et le nouveau c'est très
laid ». Ne reviennent pas :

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
le double toujours (G-57). Dans une liste, l'allié porte la bannière, l'ennemi la mire ; les Récits n'en portent aucune, seule exception à G-57 (ADR 0177).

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

Échelle des tailles : 12 · 13 · 15 · 17 · 19 · 23 · 34 · 40 px. Pas de taille entre deux.

- La police du système (Segoe UI sur Windows, San Francisco sur Apple, Roboto sur Android) ne se
  télécharge pas : le jeu n'embarque plus que Plex Mono, pour que les chiffres soient les mêmes
  sur chaque appareil (choix de notre part, ADR 0138).
- Un titre s'écrit comme une phrase : une majuscule au début et aux noms propres (ADR 0117).

## 5. Espacements, filets, formes

- Espacements : 4 · 8 · 12 · 16 · 24 · 32 px (`--space-1` à `--space-6`).
- **Le filet** (`--line`) : 1 px, couleur `--edge`. Il sépare deux lignes ou borde un panneau.
  Un seul : jamais de double filet, jamais de filet décoratif.
- **Les coins** : 12 px pour un panneau, une étiquette (`--radius`) ; en pilule pour un bouton,
  une pastille (`--radius-pill`) ; 26 px en haut d'une fiche qui monte (`--radius-sheet`) ; rond
  pour un bouton icône et un médaillon.
- **L'ombre** : une seule, `--float`, sous ce qui flotte au-dessus de la page (une fiche, une
  bulle, une note). Sur la planche noire, le relief (`--relief`, `--plate-shade`).
- **Le voile** (`--veil`) : sous une fiche ou une fenêtre.
- Zone tactile : 48 px (`--touch`), jamais moins de 44.

## 6. Composants

| Composant             | Règle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| En-tête               | En haut de chaque écran, sur `--bar`, un filet dessous. Ligne 1 : « ABYSSES » et le soleil suivi de « 21 » (la zone en capitales serrées, puis l’icône du jour et le jour de la saison en chiffre, G-60), puis à droite les repères, l'aide et « Ma partie », en icônes au trait de 44 px (« Ma partie » porte le portrait du joueur, 40 px dans la même case ; son icône au trait tant qu'il n'est pas chargé, ADR 0191) ; le compte du tuto se lit à côté de son drapeau, jamais dessus (« 1/2 », ADR 0177). Ligne 2 : les pastilles de ressources, sur une seule ligne à 375 px ; la puissance s'y ajoute quand il y a la place. La barre ne se touche pas, sauf ses boutons, ses pastilles (qui ouvrent la fiche de la ressource, ADR 0098), la languette des héros et la bande de l'attaque. |
| Pastille de ressource | Une pilule sur `--panel`, bordée du filet : l'icône au trait de 20 px, le nombre en Plex Mono. L'énergie s'écrit « 7/10 ». Une réserve pleine le dit d'un mot, « Plein », en corail. Le plafond et le gain par minute sont dans la fiche de la ressource, pas dans l'en-tête.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Languette des héros   | Au palier des étoiles (ADR 0207) : sur `--bar`, bordée du filet, elle pend sous l'en-tête à droite, 22 px de haut, 48 px pour le doigt. L'ambre au trait et son nombre ; puis l'étoile pleine en or et le nombre d'étoiles payables ensemble, ou le médaillon de 20 px du héros le plus proche et ses essences (« 7/10 »). À partir de 1100 px, une pastille au bout de la rangée. Jamais vide, et rien ne se décale autour d'elle.                                                                                                                                                                                                                                                                                                                                                               |
| Rangée des héros      | Pour choisir qui mène ou qui garde (ADR 0208), dans l'envoi et sous chaque place du Symbiosome : des médaillons de 40 px côte à côte, 56 px au moins pour le doigt, le plus fort d'abord, sa force dessous en Plex Mono. Celui qui tient la place : un anneau à l'accent, sa force à l'accent. Parti : éteint, le temps avant son retour. Une marque de 14 px dans un rond de 20 px au coin dit où il est. Elle glisse au doigt, un médaillon coupé au bord dit la suite, passe à la ligne à la souris.                                                                                                                                                                                                                                                                                           |
| Barre des onglets     | Au téléphone, en bas, fixe : Cellule · Évoluer · Carte · Récits · Saison · Alliance (ADR 0172), sur une seule ligne dès 320 px, chacun avec son icône au trait de 24 px et son nom écrit dessous. L'onglet ouvert : fond levé (`--raised`), icône en accent. Ce qui attend : une pastille corail ronde de 18 px avec son nombre ; une récompense : le point or de 9 px. Sur un écran large (1100 px et plus), la même barre devient un rail à gauche. Toucher un onglet ouvre toujours sa page d'arrivée.                                                                                                                                                                                                                                                                                         |
| Pages d'un onglet     | Une seule rangée en haut, fixe sous l'en-tête (ADR 0130), jamais deux : des noms sans cadre, celui de la page ouverte sur le fond levé (`--raised`). Ce qui n'y tient pas va sur le bord droit, en icônes au trait dans des boutons de 48 px, le nom de la page ouverte en titre : les classements et l'alliance (ADR 0172). L'organite qui abrite une page y mène aussi (ADR 0125).                                                                                                                                                                                                                                                                                                                                                                                                              |
| Pastille d'attente    | Rond de 18 px, corail (une tâche, une menace), le nombre en sombre, graisse 700. Une récompense est un point or seul, sans nombre ; il se pose aussi sur le bouton à toucher (ADR 0177). Son nombre est dit à voix haute, « à prendre » pour une récompense, « en attente » sinon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Repère                | Une icône au trait dans une case de 44 px de haut, plus large pour le tuto et son compte, dans l'en-tête, à gauche de l'aide : les alertes (corail), le tuto, les événements. Ce qu'il ouvre se pose sous l'en-tête, à droite, sur un panneau qui flotte.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Bouton                | Cinq sortes (G-10) : le principal, pilule blanche au texte sombre ; le discret, transparent bordé du filet ; le danger, transparent au filet et au texte corail ; le bouton icône, rond, l'icône au trait ; le lien, souligné.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Fiche                 | Panneau qui monte du bas, coins de 26 px en haut, sans filet double, sur le voile. La croix ronde au trait en haut à droite.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Bouton de niveau      | Dans la tête de chaque bâtiment, juste sous le nom et le niveau (ADR 0195), le même en fiche, au Centrosome et en haut d’une page : une pilule discrète de 48 px, le double chevron or, le geste en gras ; à droite, le prix en Plex Mono et, dessous, la durée en retrait. Trop cher : éteint, ce qui manque en corail. En chantier : une jauge or à 22 %, « Vers le niveau 17 », le temps qui reste et l’heure de fin. Un chemin d’abord (le Noyau, la terre ferme) : pointillé, le cadenas, où aller, le chevron de côté. Plus rien au-dessus : une ligne calme, la coche or.                                                                                                                                                                                                                  |
| Page                  | Une page d'onglet commence par son contenu, sous l'en-tête ou sous la rangée de ses pages : ni titre écrit, ni phrase d'en-tête (ADR 0128), sauf le nom de la page ouverte quand ses pages sont en icônes sur le bord droit (ADR 0172). Dessous, des lignes séparées d'un filet fin, ou des panneaux côte à côte ; jamais un cadre dans un cadre.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Étiquette             | Petite pilule au filet, chiffres en Plex Mono (« Niv. 2 »).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Bande de l'attaque    | Une attaque annoncée (ADR 0102) : une rangée sous les pastilles, sur chaque écran. Panneau bordé d'un filet corail, l'icône d'alerte au trait en corail, « Une attaque approche », le temps qui reste en Plex Mono. Un toucher ouvre l'océan centré sur la cellule et sa fiche.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Focus                 | Au clavier, un contour de 2 px en accent (`--accent`), décalé de 2 px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Lame                  | Là où vit la cellule (ADR 0151) : une eau sombre (`--slide-water`) qui va d'un bord à l'autre de l'écran, de l'en-tête à la barre des onglets, sans cadre, sans verre ni grille (ADR 0179). Dessus, le nom latin de l'espèce en italique, la zone en capitales serrées (elle s'efface sous 1100 px quand la languette des héros est là, ADR 0207). Au milieu, la cellule dessinée par le jeu ; autour, les organites détourés. Dessous, sa légende : « Fig. 1. — Votre cellule, vue au microscope. · 10 µm », puis une rangée de 48 px (44 px sous 360 px de large), toujours gardée : la file des chantiers à gauche, le prochain pas à droite.                                                                                                                                                  |
| Carte                 | La carte (ADR 0169) : la goutte, puis l'océan vu d'en haut, chaque zone une eau sombre de son palier (`--cut-water-*`). Les êtres sont des gravures dans l'anneau de leur couleur (§ 3) ; ce qui s'y lit est une étiquette (`--cut-pill`). Ni disque, ni couronne graduée, ni double filet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## 7. Illustration : le monde gravé

Cette partie dit comment on dessine **le monde** : la cellule, ses organites, la carte, les APEX,
les cellules filles, les coffres. L'interface autour (barres, boutons, fiches) suit les parties 3 à 6.

**Tout dessin du monde est une gravure**, les figures des APEX comprises : faites avec Gemini, elles
sont redevenues des gravures au choix du propriétaire (ADR 0065, plus bas). **Dans la v3, le monde
est fait des gravures du propriétaire** : des images au trait d'encre, fond retiré, posées sur la
nuit ou sur la lame (les organites, les APEX, puis la carte, les héros et les coffres, lot après
lot). **La cellule, elle, est dessinée par le jeu**, en direct.

**Ce que le code dessine** (la cellule, les icônes gravées par `engrave.ts`, les cellules filles,
les planches d'APEX du film, et le coffre champignon)
suit les règles de dessin qui suivent. Elles ne touchent jamais l'interface (parties 3 à 6), et
la planche noire autour des dessins est un reste de l'Atlas, écart compté jusqu'au lot qui refait
chaque vue. Le coffre champignon reste la scène des coffres de récompense et du cadeau d'alliance
(ADR 0139) : sa planche noire est un écart voulu, que la charte garde. La cellule vit sur la lame (§ 6, ADR 0151), la carte
est la goutte, puis l'océan vu d'en haut (§ 6, ADR 0169). Dans l'ordre où le code dessine :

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
vivant, tête vers la droite. Son lavis dit son rôle, une teinte par rôle, prise dans
`ui/Glyph.css` : `--glyph-madder` pour qui frappe, `--glyph-prussian` pour qui défend,
`--glyph-verdigris` pour qui file, `--glyph-gamboge` pour qui porte, `--glyph-soft` pour qui fait
les deux. Sur un panneau, ces teintes renvoient aux couleurs v3 (§ 3) ; sur la planche noire, aux
teintes éclaircies `--plate-*`. Ses cils, son fouet, ses pattes ou sa queue sont des morceaux à part, qui battent quand elle
est vivante (au Centrosome, au plus 12 choses à la fois). Un morceau qui bouge garde la teinte de
son lavis, mais pas son flou, et la cellule fille qui nage aussi : jamais une forme floutée qui
bouge (G-54). À 24 px, ce flou fait un demi-point.

**Le Centrosome, la grande troupe** (ADR 0196) : sous la tête et son bouton de niveau (ADR 0195), une
seule troupe en grand, dans l'eau (`--stage-water`), avec son nom, combien on en a (celles qui vont
naître en vert, « +21 »), son attaque (une pointe qui perce une membrane), sa défense (l'écu de la
rubrique Défense) et la proie qu'elle frappe plus fort. Dessous, une case par rôle (Attaque, Défense,
Vitesse, Transport, et Branche pour qui en a pris une), puis une rangée de niveaux du rôle choisi, chacun avec le nombre qu'on en a ; un
niveau fermé porte le cadenas au trait à la place du nombre et un filet en pointillé, comme un rôle dont
aucun niveau n'est encore ouvert. Ce qui est choisi est sur le fond levé
(`--raised`), le nom du rôle à l'accent, l'étiquette du niveau cerclée de l'accent. Un niveau fermé
choisi montre sa silhouette grise sous un cadenas, « Niveau 3 » et ce qui manque pour l'ouvrir ; dans
le panneau, le chemin vers le Réticulum prend la place du curseur, la phrase de l'organite encore fermé
celle du prix, et « Naître » est éteint. La file
des naissances tient sur une ligne ; un toucher la déplie à la place de la troupe. En bas, un panneau
fixe sur le fond levé : un curseur blanc et le nombre à taper, le prix, ce que la naissance fait
manger en plus (au corail quand la production ne suit plus), « +1 », et « Naître × n » avec sa durée
dedans. Rien ne se déplace d'une troupe à l'autre ni d'un état à l'autre (ADR 0163), sauf la grande troupe, qui
descend quand la tête dit une raison ou qu'un chantier avance (accepté par le propriétaire, ADR 0196) ; clavier du
téléphone ouvert, le panneau se pose dessus. Les totaux de l'armée sont derrière le « ? », qui dit
aussi la vitesse des naissances (ADR 0188) et ce que veut dire chaque signe.

**Le Spliceosome** (ADR 0197) est la même page, avec deux cellules filles dans l'eau : celle de départ,
petite et immobile, une flèche au trait en vert-de-gris, et celle qu'elle devient, en grand, qui nage. Sous
chaque nom, l'étiquette de son niveau ; puis l'attaque et la défense, avant et après, en vert quand elles
montent. À la place du « +1 », « Lvl max » se choisit et reste choisi : fond levé, texte à l'accent,
et un trait de 2 px à l'accent au lieu de 1 px, qui se voit sans la couleur. La file
garde toujours « Annuler ». Des cellules enfermées se disent partout par le pictogramme du Spliceosome et
leur nombre, en texte secondaire, jamais par le cadenas (G-04).

**Le curseur d'un nombre** (`ui/SliderTrack.tsx`) : une piste de 4 px, pleine en blanc jusqu'au
pouce, un pouce rond et blanc de 28 px (24 sur une ligne) dans une bande de 44 px au moins. Glisser vers
le haut ou le bas fait défiler la page. À côté, le même nombre se tape (`ui/TroopSlider.tsx`), ou « Max »
va au plus grand (`ui/DonationSlider.tsx`, les dons, ADR 0203).

**L'envoi d'un groupe** (`ui/SendSheet.tsx`, `ui/SendDock.tsx`, ADR 0174) : la même fiche pour une
proie, un rival ou un renfort. En tête, l'image, le nom et une ligne de chiffres ; puis « Tout »,
« 1/3 » et « Juste assez », celui du groupe montré au filet et au texte à l'accent sur le fond levé ;
puis une ligne par cellule fille, éteinte à zéro, qui défile. En bas, fixe : le verdict, la jauge et
le bouton principal, qui dit combien partent. Sur la jauge, un seul chiffre est un repère blanc (la
garde exacte, ou la défense qu'a lue l'espion chez un autre joueur, qui laisse le verdict incertain) ;
une garde estimée est une plage hachurée entre deux repères.

**Sur la carte** (ADR 0169, 0181), un groupe en route est une petite escouade qui nage : 3, 5 ou 12
cellules de 29 px pour 3, 45 ou 2 400 envoyées, jamais plus que le vrai nombre, trois au plus de
loin. Elles sortent une à une, la tête vers leur route, contournent les lieux, entourent la proie et
rentrent, le signe de ce qu'elles rapportent contre elles : un hexagone or, une brique corail ou trois
grains verts. Chacune nage comme son modèle, trois petites bulles derrière elle, sauf au combat et avec
« réduire les animations » ; aucune ne porte son niveau (G-06). Une récolte est une seule bulle ciliée, à
la couleur de la cellule du joueur, qui revient avec trois grains. Sans cerne ni rond dessous : seules
les sorties du joueur y sont dessinées, et le pointillé de ce qui reste à faire dit l'étape (corail à
l'aller, or au retour). Une attaque qui vient se dit par la bande de l'attaque (§ 6), pas sur la carte.
Les cellules passent sous la cellule du joueur, sous les lieux et leurs noms : elles ne cachent
jamais la proie qu'il faut toucher pendant le combat.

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
seules icônes qui ne sont pas gravées par `engrave.ts`, et seulement sur la lame et dans la rangée sous
elle, la file et le prochain pas (ADR 0179 ; écart voulu à G-01, G-04 et G-05).

Un pictogramme gravé posé sur la planche noire s'inverse : trait couleur d'os, pas de hachures
pleines, du pointillé, et un lavis très léger des teintes éclaircies de la planche (`--plate-*`).

**Le relief** (gardé par le propriétaire le 26/11/2026 : « c'est mieux »), un reste de l'Atlas qui
ne vaut que sur la planche noire, jusqu'à son lot. Là, tout a du volume, comme une gravure éclairée de côté :

- **La lumière vient d'en haut à gauche**, partout et toujours.
- **Une ombre portée** : la même forme, en noir, décalée vers le bas à droite, sous chaque
  corps (la cellule, un organite, un organisme, un lieu, un médaillon). Jeton `--relief`
  pour les éléments de l'interface.
- **Un reflet** du côté de la lumière : un trait clair et épais, couleur d'os.
- **Des hachures** du côté de l'ombre, plus longues au plus sombre. Jamais de dégradé.
- **Un premier plan** : deux ou trois grandes taches très pâles qui passent devant, pour la
  profondeur.

Le relief ne vaut que sur la planche noire. Dans l'interface, il n'y a qu'une ombre, `--float`,
sous ce qui flotte (§ 5).

**Le coffre est un champignon** (demande du propriétaire, 26/11/2026 ; gardé pour les coffres de
récompense et le cadeau d'alliance par l'ADR 0139, les coffres de héros ayant leur propre écran), gravé avec le relief de
la planche noire : chapeau d'amanite tacheté, lavis de la teinte du coffre (vert-de-gris,
gomme-gutte, garance), hachures et bord ombré à droite, reflet couleur d'os à gauche, pied
annelé sur une motte hachurée, ombre portée. Fermé, un voile cache les lamelles et le champignon
respire. Touché, il vibre, puis le chapeau se soulève, le voile tombe, une gerbe de spores (grains
couleur d'os cernés d'encre) s'échappe des lamelles et les gains en sortent (ADR 0166). Sans animation si le joueur l'a demandé
(`packages/client/src/ui/SporeChest.tsx`).

**Le coffre d'un héros est une capsule d'œufs** (ADR 0166). Touchée, elle vibre puis s'ouvre. Un héros
entier en sort en **carte** : gravure nette, cadre et bande pleine à la teinte de sa rareté, « Héros
débloqué ». Des essences n'en font jamais une : elles sortent dans une **goutte d'eau** ronde, le
héros au fond : net s'il est débloqué, noir et flou sinon, le cadenas près de son nom. Un héros
débloqué a sa **fête, une éclosion** : le plancton gravé (diatomées, radiolaires, larves, œufs,
méduses, `cell/plankton.ts`) jaillit de la capsule et se range en couronne autour de la carte. Plus le
héros est rare, plus la couronne a de rangs et la fête de temps ; le Mythique rassemble d'abord le
plancton de tout l'écran, et la bête passe derrière sa carte. Jamais de confettis de papier, de
rayons ni d'éclat.

**Un pictogramme dit ce que fait la chose**, pour qu'on le retienne (demande du propriétaire,
26/11/2026). Il ne montre pas l'organite tel qu'il est, mais son rôle. Les quinze organites
(ADR 0104 et 0197), avec leur nom en mots simples ; le mode science change certains noms (Centrosome,
Réticulum lisse, Réticulum rugueux…), jamais le dessin. L'Emballeur, l'Estomac et les Jonctions ne sont plus dans le
jeu (ADR 0135 et 0201) ; leur dessin reste ici, personne d'autre ne le prend (G-04) :

| Organite    | Ce qu'il fait                                                       | Son pictogramme                                             |
| ----------- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| Noyau       | commande la cellule, aucun ne le dépasse                            | le noyau et son nucléole, couronnés                         |
| Centrale    | fabrique du sucre                                                   | une mitochondrie, ses crêtes, l'hexagone du sucre au milieu |
| Réserve     | garde le sucre et les briques                                       | un bocal, son niveau, deux briques au fond                  |
| Cils        | font nager plus vite                                                | une cellule lancée, ses cils en arrière, son sillage        |
| Fabrique    | fabrique des briques                                                | un atelier au toit en dents de scie, ses briques            |
| Pouponnière | fait naître des cellules filles                                     | une cellule, et sa fille qui s'en détache                   |
| Paroi       | défend                                                              | un bouclier écartelé                                        |
| Emballeur   | rapporte plus des récoltes                                          | un colis ficelé                                             |
| Estomac     | digère les proies en protéines                                      | une cellule qui avale une proie, trois grains dedans        |
| Récepteurs  | donnent des espions                                                 | une antenne plantée dans la membrane, qui capte             |
| Plasmide    | vend les mutations, exprime les évolutions                          | un anneau d'ADN, ses barreaux, et le gène qui mute          |
| Réticulum   | accède aux cellules filles plus puissantes, accélère les évolutions | la loupe sur ses replis                                     |
| Symbiosome  | loge les héros                                                      | la poche où ils logent, et l'hôte qui y nage                |
| Jonctions   | changent de bannière, renforcent les dons                           | deux cellules voisines, les canaux où passent leurs dons    |
| Spliceosome | transforme les cellules filles en plus puissantes                   | une petite cellule, la grande qui en sort, deux chevrons    |

Règles : ces pictogrammes sont gravés comme les icônes des boutons (ci-dessous), sur la même
grille de 48 points (`packages/client/src/game/glyphsOrganelles.ts`) ; l’hexagone du sucre y est
**le même** signe que celui du compteur (G-09) ; jamais plus de deux idées dans un
pictogramme. Un organite a sa gravure sur la lame et dans la rangée sous elle (la file
et le prochain pas), et son pictogramme, toujours le même, partout ailleurs : tête de sa fiche, fiche
de la file, arbre, refus « Il vous manque » (G-04, ADR 0134 et 0179). Les signes des ressources sont
au trait (`ui/LineIcon.tsx`, par `ui/icons.tsx`), ceux des proies aussi (`ui/icons.tsx`). Les cellules filles sont gravées (ADR 0107, plus bas).

**Les icônes des boutons sont au trait** (ADR 0138, qui remplace sur ce point les ADR 0089 et 0090) : les onglets, les boutons de l'en-tête, les repères, la croix des fiches, les signes des
ressources. Elles sont dessinées une fois, dans `packages/client/src/ui/LineIcon.tsx` (G-08).
Trois étoiles y ont trois rôles, que le nombre de leurs branches sépare (G-04) : quatre pour l'étoile
d'un héros, cinq pour la puissance, six pour la note de « Votre avis » (ADR 0164). Les
icônes gravées par `packages/client/src/game/engrave.ts` restent, jusqu'au lot qui refait leur
écran, sur les signes du Centrosome, la grille des gènes,
l'arbre des évolutions et les marques d'allié et d'ennemi (écart compté dans G-01). Gravées, elles
gardent les mesures de leur grille de 48 points :

| Règle         | Sur une planche  | Sur une icône (grille de 48)                             |
| ------------- | ---------------- | -------------------------------------------------------- |
| Trait d'ombre | décalé de 2 px   | décalé de 1,3 à droite, 1,4 vers le bas                  |
| Lavis         | décalé de 3 à 4  | décalé de 2,2 et 2,5, flou de 1,1                        |
| Hachures      | 0,9 px, 5 à 7 px | 0,75, espacées de 2,7 en haut à 1,45 en bas              |
| Contour       | 2,2 à 2,6 px     | 2,3 au premier plan, 0,8 à 2,2 pour une forme secondaire |

Le nom d'un bouton sans texte est toujours dit aux lecteurs d'écran, et montré par un appui long
(G-58). Sur la goutte et l'océan, un bouton est une case de 48 px (`--touch`) ; un nombre
(« 17 », « 4/4 ») se lit dans une pastille au coin.

**Les figures gravées des pages** (ADR 0064). La page « Votre espèce » montre deux figures sur
de petites planches noires : l'ancêtre (une bactérie) et la lignée (une cellule à noyau), avec
leur légende « Fig. 1. — », « Fig. 2. — ». Ce sont des gravures faites avec ChatGPT ; les
originaux sont hors du dépôt, dans `media\charte-chatgpt\`. Avant d'entrer dans le jeu, une
figure est nettoyée : fond retiré, liserés de couleur effacés sur le bord, recadrée, 400 × 400
points en WebP, dans `packages/client/public/figures/`. Elle n'est chargée qu'à l'ouverture de
sa page, jamais au premier chargement (règle F-15). La cellule du jeu, elle, reste toujours
dessinée en direct : une image ne la remplace jamais (le propriétaire, le 19/12/2026 : « je
préfère l'ancienne cellule que celle proposée » ; ADR 0151).

**La cellule du joueur sur la lame** (ADR 0151). Au centre de la lame, large des deux
tiers de son petit côté, 384 px au plus (ADR 0179), la cellule dessinée par le jeu (`cell/draw.ts`), à la teinte du joueur, sans cercle
gradué autour (§ 2). Elle respire, ses cils ondulent ; touchée, elle récolte et frissonne, une fois
(`ui/CellLive.tsx`).

**La lame elle-même** (ADR 0151) : une eau sombre (`--slide-water`), la nuit de la charte teintée
de mer, un peu plus claire au milieu ; le propriétaire l'a préférée à la lame claire, et a écarté
le quadrillage (« le quadrillage n'est qu'une surcouche du fond pas fofolle »). Ni verre, ni
biseau, ni grille, ni cadre : l'eau est toute la page de la Cellule, d'un bord à l'autre (propriétaire,
24/12/2026, ADR 0179). Le fond choisi par le joueur est une coloration de
laboratoire posée sur l'eau (`--slide-gram`, `--slide-methylene`, `--slide-eosin`). Ce qui s'y
lit est un minuteur, une pilule sur `--panel`, au filet, et les niveaux, des chiffres détourés (G-06).

**La carte** n'a qu'une vue à la fois (ADR 0169) : la goutte, la cellule au centre ; puis, l'océan
ouvert, l'océan seul, vu d'en haut, chaque être à sa vraie case. Les lieux et les proies de la goutte
y vivent autour de la cellule, à la place libre la plus proche de leur côté ; dézoomés, ils se
fondent en elle.

- Rien ne brille : pas de halo autour d'un lieu ou d'un être vivant. Un être est sa gravure, dans
  l'anneau de sa couleur (le monde, les autres joueurs, vos alliés, § 3), son nom et son niveau
  sur une étiquette dessous.
- L'eau est sombre partout et s'éclaircit à peine **par paliers** des Abysses vers la surface,
  comme les teintes de profondeur d'une carte marine (`--cut-water-0` à `--cut-water-3`).
  Jamais un dégradé lisse.
- **La terre ferme** est le dernier palier, une terre sombre (`--cut-water-4`) : sortir de l'eau,
  c'est l'atteindre.
- Le danger est en garance (prédateurs, Léviathan), la chaleur en gomme-gutte (sources,
  éruptions), la vie qui pousse en vert-de-gris (plancton).
- **Se repérer** : une grille fine, les coordonnées au bord haut et au bord gauche sur une étiquette,
  un cercle par zone avec son nom et sa profondeur, en tirets tant qu'elle est fermée, avec le jour où elle
  s'ouvre. La grille est le seul trait de décor permis, parce qu'elle sert à se repérer. Un repère ne
  cache personne : devant un être, un nom ou un bouton, c'est lui qui s'efface, comme la ligne du bas. Une case
  marquée est un cercle pointillé, une arrivée un cercle plein, avec ses coordonnées sur une étiquette.
- **Aucun être n'est déplacé ni retiré, et deux êtres ne se chevauchent pas** : le plus proche de la
  cellule garde son anneau et son nom, l'autre reste un point à sa case, qui se touche aussi. Une
  exception : la cible d'une sortie garde toujours son anneau, à sa vraie case ; trop près de la
  cellule ou d'une autre cible visée, leurs anneaux peuvent se recouvrir. Un écart accepté : sur un
  petit écran, avec deux ou trois sorties, un être sans place libre est posé quand même, et peut en
  toucher un autre (ADR 0169). Un
  point a la couleur et la forme de son camp (un rond pour le monde, un losange pour un autre
  joueur, un anneau pour un allié). De loin, tous sont des points.

**Une planche d'APEX** porte toujours : un numéro (« Pl. I »), le nom en titre, le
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
- Dans le jeu, la cellule est dessinée par `packages/client/src/cell/draw.ts`, avec les mêmes
  règles.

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
(`identite-directions\gravures-apex.html`). Le médaillon d'un héros charge une vignette de 120 points
(`public/heros/medaillon/`, `scripts/make-small-gravures.cjs`), sa planche la grande gravure.

## 8. Mouvement

- Ce qui vit bouge doucement : la cellule respire, les cils ondulent, le cytoplasme tourne
  lentement.
- Une apparition dure 0,2 à 0,35 s. Rien ne rebondit, rien ne clignote, rien ne grossit.
- **Chaque effet a sa durée et sa courbe** (ADR 0064), en jetons dans `tokens.css` :

  | Effet                            | Durée     | Jeton                | Ce qu'on voit                                                                                                                                   |
  | -------------------------------- | --------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
  | Toucher un bouton                | 0,1 s     | `--dur-press`        | il descend d'un point                                                                                                                           |
  | Une fiche, une note qui apparaît | 0,3 s     | `--dur-appear`       | elle monte de 8 points en paraissant                                                                                                            |
  | La carte qui file vers un point  | 0,26 s    | `--dur-glide`        | l'océan glisse jusqu'à la case demandée, ou d'un cran de zoom, vite puis doucement ; l'organite lâché ailleurs glisse à sa place (ADR 0182)     |
  | Un niveau qui monte              | 0,9 s     | `--dur-level`        | l'étiquette part d'un cran plus haut et se repose, sans anneau ni couleur qui passe                                                             |
  | Une attaque reçue                | 0,42 s    | `--dur-hit`          | la planche bouge de 3 points, une fois, cerclée de corail                                                                                       |
  | Un coffre qui s'ouvre            | 0,85 s    | `--dur-chest`        | la capsule ou le chapeau s'ouvre, puis la carte, les essences ou les gains en sortent (ADR 0166)                                                |
  | Un coffre touché qui vibre       | 0,45 s    | `--dur-chest-shake`  | il penche de 3 à 4° d'un côté puis de l'autre, sur place ; l'écran ne bouge pas (ADR 0166)                                                      |
  | Un coffre fermé qui respire      | 2,4 s     | `--dur-chest-breath` | le champignon attend le doigt                                                                                                                   |
  | Les spores du champignon         | 2,2 s     | `--dur-spores`       | elles s'échappent des lamelles et pâlissent                                                                                                     |
  | La carte d'un héros très rare    | 1,5 s     | `--dur-hatch-grand`  | à partir de l'Épique, elle montre son dos avant sa face (ADR 0166)                                                                              |
  | Le plancton qui se rassemble     | 1,1 s     | `--dur-gather`       | avant la carte d'un Mythique (ADR 0166)                                                                                                         |
  | Lire ce qui est sorti            | 1,1 s     | `--dur-read`         | la pause avant le coffre d'après, quand on les ouvre à la suite ; après un don, le temps de lire ce qui vient de bouger (ADR 0203)              |
  | La fête d'un héros               | 0,9 à 6 s | `--dur-party-…`      | étoile 0,9 ; Commun 1,2 ; Peu commun 1,8 ; Rare 2,4 ; Épique 3,2 ; Légendaire 4,2 ; Mythique 6 (ADR 0166)                                       |
  | Une victoire                     | 1,2 s     | `--dur-victory`      | la note paraît, bordée de son seul filet vert, puis le texte paraît                                                                             |
  | Le cadre d'un tuto qui respire   | 1,6 s     | `--dur-tuto-breath`  | le cadre du tuto pâlit puis revient, sans fin, sans grossir (ADR 0092)                                                                          |
  | Le guide d’un tuto touché        | 0,7 s     | `--dur-tuto-swim`    | la petite bactérie gravée bat du flagelle de 12° d’un côté puis de l’autre et file en pâlissant ; trois bulles montent derrière elle (ADR 0137) |
  | La cellule touchée qui frissonne | 0,7 s     | `--dur-shiver`       | elle penche de 2° d'un côté, puis de l'autre, et se repose, une fois (ADR 0151)                                                                 |
  | Un organite qui flotte           | 6,5 s     | `--dur-float`        | sa gravure glisse de 2 points et tourne d'un degré, chacun à son rythme, sans fin (ADR 0151)                                                    |
  | L'anneau du prochain pas         | 1,8 s     | `--dur-aim`          | l'anneau signature de l'organite visé pâlit puis revient, sans fin (ADR 0151)                                                                   |
  | Un palier de la descente         | 0,9 s     | `--dur-descent`      | à l'arrivée, l'eau glisse d'une zone à la suivante, puis la profondeur paraît (ADR 0147)                                                        |
  | Des cils qui battent             | 0,42 s    | `--dur-beat`         | une couronne de cils d'une cellule fille bascule de 9°, et revient (ADR 0107)                                                                   |
  | Un coup de fouet ou de patte     | 0,9 s     | `--dur-stroke`       | un flagelle, une queue, une patte bat de 12° d'un côté puis de l'autre                                                                          |
  | Un balancement lent              | 1,6 s     | `--dur-sway`         | un bras, une proie tenue, une rame se balance de 7°                                                                                             |
  | Une dérive                       | 3,2 s     | `--dur-drift`        | la cellule fille qui flotte monte d'un point et demi, puis redescend                                                                            |
  | Un tour complet                  | 16 s      | `--dur-spin`         | les cellules de la Sphère tournent sur elles-mêmes, sans à-coup                                                                                 |
  | Un onglet nouveau s'annonce      | 6 s       | `--dur-story`        | l'annonce reste le temps d'être lue, puis s'en va d'elle-même (ADR 0147) ; le nom du jeton date des récits en images, retirés par l'ADR 0168    |

  Sur la carte, les mêmes durées mais plus d'ampleur, pour se lire sur une cellule de 29 px qui se tourne
  (lecture de Claude, ADR 0181, décision 2) : 12,6° de chaque côté pour des cils, 20,6° pour une patte,
  9,2° de chaque côté pour un balancement, une onde de 3,2 points pour un flagelle ou une queue.

  Quatre courbes : `--ease-enter` (ce qui arrive), `--ease-natural` (ce qui vit),
  `--ease-precise` (ce qui frappe), `--ease-steady` (ce qui tourne sans fin, à vitesse égale). Les effets sont rangés dans
  `packages/client/src/theme/motion.css`.

- **Une alerte** (attaque en route, crise) : un filet corail fixe au bord de l'écran.
  Pas de halo, pas de clignotement. Une attaque annoncée l'épaissit (6 px) jusqu'au combat,
  et pose sa bande sous les compteurs : le temps qui reste, sur chaque écran (ADR 0102).
- Jamais de flash, jamais de tremblement de tout l'écran.
- **Tout geste a une réponse** (demande du propriétaire, 27/11/2026 : « la vie et les retours »).
  Quand une ressource monte d'un coup (un toucher, un coffre, une récolte, un butin), des grains
  partent de l'endroit touché et volent jusqu'au compteur, qui sursaute. Le grain a le signe de
  la ressource, au trait : hexagone, briques, grains. Un grain pour une miette, neuf au plus. Les
  crédits d'un don volent aussi, trois anneaux d'or, du bouton à leur compte, qui dit en vert ce qu'il
  gagne (ADR 0203). La
  production, elle, monte sans bruit (`packages/client/src/ui/GainFlights.tsx`).
- Un niveau qui change fait sursauter son étiquette, une fois.
- **Le premier écran** d'une partie neuve est l'arrivée (ADR 0147), trois écrans d'un seul
  geste chacun. **Le film d'abord** (ADR 0184) : une minute du vrai jeu, muette au départ, son bouton de
  son en haut à droite ; six étapes en bas, puis sept gros titres blancs au milieu, l'accroche et
  « C'est parti », là dès la première seconde. Sans film (réseau faible, données économisées,
  « réduire les animations »), une image, les six étapes et la phrase de fin. **La descente** : l'eau passe
  d'une zone à l'autre par paliers (G-29), la profondeur à chacun, jusqu'aux abysses ; un toucher
  la passe, et « réduire les animations » n'y entre jamais. **La naissance** : la bactérie gravée,
  le nuancier « Votre teinte » (six pastilles, un pigment proposé d'office, ADR 0075) et
  « Naître ». La cellule naît d'un point, en une seconde et demie, et le joueur arrive
  devant ses dix coffres d'arrivée, dans le Symbiosome. Puis **les onglets paraissent un à un**, chacun annoncé
  une seule fois (« Nouveau : Évoluer »), six secondes (`--dur-story`), au-dessus
  de la barre au téléphone, sous les onglets du rail sur un écran large ; l'annonce s'en va
  d'elle-même, ou dès qu'on ouvre l'onglet. Aucun filet sur l'onglet.
  Un onglet annoncé et pas encore ouvert retient les autres, et l'onglet où mène un tuto en cours se
  montre toujours. Un joueur qui a déjà joué ne revoit rien de tout cela (`packages/client/src/ui/Arrival.tsx`).
- Un retour dure moins d'une seconde (la victoire seule va jusqu'à 1,2 s) et ne bloque
  jamais le geste suivant.
- « Réduire les animations » coupe tout mouvement de l'interface ; la cellule reste dessinée, immobile.

## 9. Ton des textes

- **Science réelle, mots simples.** Les vrais termes (ATP, mitochondrie), expliqués un par un ;
  le joueur peut choisir les mots simples.
- On vouvoie le joueur. Phrases courtes. Un verbe sur chaque bouton, qui dit ce qui va se passer.
- La voix est celle d'un naturaliste : elle décrit, elle ne s'exclame pas. Pas de point
  d'exclamation, pas de majuscules pour crier.
- Les conventions des figures : « Pl. I », « Fig. 1. — », noms latins en italique, unités
  réelles (µm, m, Ma).
- Un refus dit toujours ce qui manque et où le trouver.
- Tous les textes du jeu sont dans `@o27/data`, en français et en anglais.

## 10. Accessibilité

- Texte : contraste de 4,5 au moins (3 à partir de 24 px). Le tableau des couleurs (§ 3) donne
  les valeurs, mesurées sur un panneau (`--panel`).
- Zones tactiles de 44 px au moins. Un contour de 2 px en accent quand on navigue au
  clavier.
- Jamais une information par la couleur seule.
- Un bouton sans texte (une icône) a toujours un nom dit à voix haute ; un appui long le montre (ADR 0089).
- « Réduire les animations » est respecté partout.

## 11. Où sont les choses

| Quoi                                   | Où                                                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Jetons (couleurs, polices, filets)     | `packages/client/src/theme/tokens.css`                                                                                                                                                                 |
| Les mêmes, pour les outils             | `docs/identite/jetons.json`                                                                                                                                                                            |
| Styles des écrans                      | `packages/client/src/theme/app.css`, `theme/buttons.css`                                                                                                                                               |
| Légende de la planche                  | `packages/client/src/theme/plate.css`                                                                                                                                                                  |
| Effets et leurs durées                 | `packages/client/src/theme/motion.css`                                                                                                                                                                 |
| Icônes au trait de l'interface         | `packages/client/src/ui/LineIcon.tsx`                                                                                                                                                                  |
| En-tête et pastilles                   | `packages/client/src/ui/Counters.tsx`, `ui/SeasonDay.tsx`, `ui/HeroPurse.tsx`                                                                                                                          |
| Barre des onglets et pages d'un onglet | `packages/client/src/ui/TabBar.tsx`, `ui/PageTabs.tsx`, `ui/EdgeTabs.tsx`, `game/tabs.ts`                                                                                                              |
| Figures gravées des pages              | `packages/client/public/figures/` (originaux dans `media\charte-chatgpt\`, hors du dépôt)                                                                                                              |
| Dessin de la cellule dans le jeu       | `packages/client/src/cell/draw.ts`, sur la lame par `ui/CellLive.tsx` (ADR 0151)                                                                                                                       |
| Dessin des cartes dans le jeu          | `packages/client/src/ui/MapView.tsx`, `ui/DropView.tsx`, `ui/OceanView.tsx`, `game/oceanPaint.ts` (ADR 0169)                                                                                           |
| Teintes de la planche noire (PixiJS)   | `packages/client/src/cell/plate.ts`                                                                                                                                                                    |
| Pictogrammes des organites             | `packages/client/src/game/glyphsOrganelles.ts` (gravés par `game/engrave.ts`)                                                                                                                          |
| Signes des ressources et des proies    | `packages/client/src/ui/icons.tsx`                                                                                                                                                                     |
| Silhouettes des cellules filles        | `packages/client/src/game/glyphsTroops*.ts`, montrées par `ui/TroopGlyph.tsx` (ADR 0107)                                                                                                               |
| Signes du Centrosome                   | `packages/client/src/game/glyphsTroopStats.ts`, montrés par `ui/TroopFigure.tsx` (ADR 0131)                                                                                                            |
| Le rapport d'un combat                 | `packages/client/src/ui/BattleSheet.tsx`, `ui/BattleFacing.tsx`, `ui/BattleWhy.tsx`, réglés par `game/battleReport.ts` et `game/battleWhy.ts` (ADR 0168)                                               |
| Fiches d’envoi d’un groupe             | `packages/client/src/ui/SendSheet.tsx`, `ui/SendDock.tsx`, `ui/PartyPicker.tsx`, réglées par `game/partyChoice.ts` (ADR 0174)                                                                          |
| Rapports en icônes, légende du « ? »   | `packages/client/src/game/facts.ts`, `ui/FactView.tsx`, `ui/IconLegend.tsx` (ADR 0146, G-60)                                                                                                           |
| Cellules filles en route sur la carte  | `packages/client/src/ui/MapSwim.tsx` et `game/trip*.ts`, leur temps par `ui/MapSpot.tsx` (étiquette de la cible) et `ui/MapTrips.tsx` (sur le trajet), réglées par `game/cutTrips.ts` (ADR 0169, 0181) |
| Outils de gravure                      | `scripts/identite/`                                                                                                                                                                                    |
| Photo de profil                        | `packages/client/src/ui/Portrait.tsx`, sa forme par `cell/portraitShape.ts`, ses teintes par `game/portraitTint.ts`, son choix par `ui/ProfileTab.tsx` et `game/portraitChoice.ts` (ADR 0191)          |
| Têtes de la photo de profil            | `packages/client/public/portrait/` (taillées dans les images du jeu par `scripts/make-portrait-heads.cjs`)                                                                                             |
| Figures des lignées d'APEX (jeu)       | `packages/client/public/apex/` (gravées, ADR 0065 ; chemin dans `src/game/apexFigure.ts`)                                                                                                              |
| Gravures des organites (la lame)       | `packages/client/public/organites/` (ADR 0134 ; originaux dans `refonte-ux\gravures\`, hors du dépôt)                                                                                                  |
| Gravures des lignées (film)            | `packages/client/public/planches/` (faites par `scripts/make-plates.cjs`)                                                                                                                              |
| Icônes de l'application                | `packages/client/public/icons/` (faites par `scripts/make-icons.cjs`, ADR 0155)                                                                                                                        |
| Page de présentation                   | `packages/client/public/decouvrir/` et `/discover/` (faites par `scripts/make-presentation.cjs`)                                                                                                       |
| Vidéo de présentation                  | `packages/client/public/decouvrir/origins27.webm` (faite par `scripts/make-video.cjs`)                                                                                                                 |
| Pourquoi cette charte                  | `docs/adr/0138-charte-v3-l-interface-sombre-remplace-l-atlas.md` (l'Atlas d'avant : ADR 0014)                                                                                                          |
| Le prototype validé                    | `refonte-ux\v3\` (hors du dépôt), son socle `refonte-ux\commun\gravure\`                                                                                                                               |

## 12. Présenter le jeu

Tout ce qui sert à montrer le jeu est fabriqué par des scripts, jamais retouché à la main :

| Quoi                     | Commande                                        | Ce qu'on change pour le modifier                         |
| ------------------------ | ----------------------------------------------- | -------------------------------------------------------- |
| Les neuf planches d'APEX | `node scripts/make-plates.cjs`                  | Les points de l'animal, dans `scripts/identite/lignees/` |
| L'icône                  | `node scripts/make-icons.cjs`                   | Les mesures en tête du script, recopiées de `cell/`      |
| La vidéo et les captures | `pnpm build` puis `node scripts/make-video.cjs` | Le scénario, dans `scripts/video/scenario.cjs`           |
| La page de présentation  | `node scripts/make-presentation.cjs`            | Les textes en tête du script                             |

L'ordre compte : les planches, puis la vidéo (elle montre les planches et capture le vrai jeu), puis
la page (elle montre la vidéo, les captures et les figures d'APEX du jeu, `public/apex/`).
Un test relance le script de la page et refuse une page qui n'est pas exactement celle qu'il
fabrique (ADR 0118) : un texte changé dans le jeu demande de relancer le script.

**L'icône** (ADR 0155 ; l'icône A2 et les 24 rayons de l'onglet sont des choix du propriétaire du
22/12/2026) : la cellule du jeu, dessinée comme sur la lame, sur l'eau sombre (`--slide-water`), et
autour d'elle les 72 rayons de la première icône, tracés en os (`--bone`). L'onglet (`icon.svg`)
n'en garde que 24, plus épais pour rester nets à 32 points ; l'icône que découpe Android a sa
cellule plus petite, pour tenir dans le cercle sûr (cette épaisseur et cette cellule sont des
choix de Claude, pas du propriétaire). Le script lit ses couleurs dans les jetons. De la cellule du
jeu (`cell/`), il recopie cinq constantes : les valeurs de `CORE` qu'il emploie, `LIGHT`, `SHADOW`,
`MEMBRANE_WAVES` et `CELL_TINTS` ; le reste de son dessin est recopié à la main, sans contrôle.
Une icône changée demande aussi un nouveau nom de réserve dans `public/sw.js` (`CACHE`), sinon les
téléphones gardent l'ancienne en réserve. La machine en contrôle une partie (ADR 0118) : un test
(`theme/icons.test.ts`) refuse une icône qui n'est pas exactement celle que fabrique le script, un
code `#…` écrit dans le script, une des cinq constantes différente de celle du jeu, et une icône
changée qui garde le nom de réserve de la dernière ligne de `RELEASES` ; une ligne de `RELEASES`
réécrite au lieu d'ajoutée ne se voit qu'à la relecture du changement. Une icône déjà posée sur
l'écran d'accueil ne change pas pour autant : sur iPhone, elle reste l'ancienne jusqu'à ce que le
joueur réinstalle le jeu ; sur Android, le navigateur la remet à jour à son rythme.

- **La vidéo est tournée dans le vrai jeu** : un navigateur sans fenêtre ouvre le jeu construit, à
  la taille d'un téléphone, et joue le scénario. Aucune image n'est truquée. Elle dure moins de
  quarante secondes, sans son, au format d'un téléphone (720 × 1280).
- **La page de présentation** est à l'adresse `/decouvrir/` (en anglais : `/discover/`). Son
  bouton mène au jeu avec `?s=presentation` ; un lien partagé peut porter sa propre source
  (`/decouvrir/?s=discord`), qui est transmise au jeu pour les statistiques d'audience.
- La page de présentation, le film et les images pour les réseaux gardent l'Atlas (papier,
  Spectral) jusqu'à leur refonte, à faire après celle du jeu (G-39).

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
