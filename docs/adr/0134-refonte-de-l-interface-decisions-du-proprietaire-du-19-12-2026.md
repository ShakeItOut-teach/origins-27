# ADR 0134 — Refonte de l'interface : décisions du propriétaire du 19/12/2026

Date : 2026-12-19 · État : acceptée (choix et demandes du propriétaire du 18/12/2026 et du
19/12/2026, rapportés par la session qui a mené l'atelier de la refonte ; lot R1).
Remplace, dans l'ADR 0062, la décision 1 (« Sept onglets ») par cinq onglets ; la lecture « Le
premier onglet de la barre reste toujours Cellule » est gardée. Change, dans l'ADR 0097, le
point 1 sur la Cellule (la planche y est plus petite que la goutte, une fois sur la lame).
Complète l'ADR 0130 (une seconde ligne dans la rangée fixe, pour l'alliance). Touche la charte :
§ 2 (le quadrillage), § 3 (les pigments), § 6 (« Onglets », « Planche noire », « Médaillon
d'organite »), § 7 et § 11 (les gravures des organites) et les règles G-01, G-04, G-05 et G-32,
chacune dite plus bas avec sa raison. Modifiée par l'ADR 0150 : Arranger et la bascule Lame ⇄
Tableau remplacés par l'appui long (organite, noyau), le tableau en grille d'icônes, le
chantier sans trait de plume, les gravures détourées, l'échelle sous la lame. Modifiée par
l'ADR 0151 : la cellule du milieu de la lame est la gravure de son stade, plus dessinée en direct
(§ 7 ci-dessous).
Remplacé en partie par l'ADR 0278 (01/01/2027) : un organite a partout la même image, sa gravure, plus de pictogramme.

Remplacé en partie par l'ADR 0170 (23/12/2026) : la rubrique Compagnon n'existe plus.

Remplacé en partie par l'ADR 0172 (23/12/2026) : six onglets, sans Héros ni « Plus ».

Remplacé en partie par l'ADR 0182 (24/12/2026) : plus de cases sur la lame, un organite reste où on
le lâche (le propriétaire revient sur « Libre, aimanté à la grille »).

Changé en partie par l'ADR 0179 (24/12/2026) : dans la rangée sous la lame, la file des chantiers et le
prochain pas montrent la gravure de l'organite, plus son pictogramme.

Remplacé en partie par l'ADR 0138 (19/12/2026) : la partie charte (§ 6 « Onglets ») et, au point
1, la façon de ranger les rubriques.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Avant l'atelier, le 18/12/2026 à 22 h 45 (heure universelle), il a écrit, mot pour mot :

> « j'aime encore beaucoup les fondements du jeu […] Mais il manque de fluidité dans son
> utilisation, des boutons qui se répètent, des évolutions à rechercher, une goutte qui ne sert
> plus […] miser sur quelque chose qui accroche le nouveau joueur, qui au bout de 20 minutes de jeu
> maximum commence à voir son objectif final »

Sur la carte :

> « je suis convaincu du besoin d'une map général comme dans la proposition C […] la multiplier
> par 2 pour avoir moins d'ennemis autour et plus de couleurs déterminées […] entre ce qui est du
> PVE, PVP et alliés »

Sur le tableau de bord de la maquette, il a dit qu'il « pourrait être une option ». Sur la
cellule :

> « placer ses bâtiments où l'on souhaite dans notre écran, avoir un fond qui fait penser à une
> plaquette vue au microscope »

Il a jugé qu'il y avait « trop de bâtiments », et demandé :

> « Garde bien les thèmes […] on pourra en sortir des skins plus tard payants »

**Ses réponses aux questions de l'atelier** (questions à choix posées le 18/12/2026, à 23 h 57,
heure universelle ; question, puis sa réponse, mot pour mot) :

| Question                                                                                         | Sa réponse                                                   |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| « Sur la lame de microscope de votre cellule, jusqu'où va la liberté de placer les organites ? » | « Libre, aimanté à la grille »                               |
| « Qu'est-ce qu'on peut personnaliser sur chaque organite ? »                                     | « La position, La couleur du lavis, Le fond de la lame »     |
| « Le tableau de bord en option : comment y accède-t-on ? »                                       | « Une bascule en haut »                                      |
| « Quelles idées pour rendre la cellule plus amusante gardez-vous ? »                             | (outre les héros) « La cellule respire, Le chantier vivant » |

**Les cinq onglets** : il a vu les maquettes de la v3 (hors du dépôt, `refonte-ux\v3\`), dont la
barre portait Cellule · Carte · Héros · Récits · Plus, puis a écrit le 19/12/2026 :

> « essaie une mise en ligne de tous ces changements et du nouvel UX dans origins27. Garde une
> sauvegarde de l'ancien quand même. »

La sauvegarde est faite : branche `archive/ux-avant-refonte`, étiquette
`avant-refonte-ux-2026-12-19`.

Sont de la session qui a mené l'atelier, et non de ses mots : le nom des deux vues (« Lame » et
« Tableau »), le prochain pas (point 4), le moment où Arranger et la bascule s'ouvrent (point 6),
et le refus de la taille comme personnalisation (elle n'était pas proposée).

## Décision

### 1. Cinq onglets

Au téléphone, la barre en bas ; sur un écran large, la colonne à gauche (comme l'ADR 0062).
Chaque onglet n'existe qu'à partir du palier de sa première rubrique (règle F-03) ; une rubrique
pas encore débloquée n'existe pas.

| Onglet  | Ses rubriques                                                                                         | Venues de                    |
| ------- | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| Cellule | la lame (la cellule et ses organites) · Évolutions · Troupes · Gènes                                  | Cellule, Évoluer             |
| Carte   | la goutte puis l'océan · Rivaux · Événements · Calendrier                                             | Carte, Rivaux                |
| Héros   | Compagnon · Quêtes du jour · Stock                                                                    | Évoluer, Quêtes              |
| Récits  | Rapports · Défense                                                                                    | Rivaux                       |
| Plus    | Puissance · Gazette · Votre espèce · Course à l'APEX · Muséum · Concours · Alliance (ses six parties) | Classement, Quêtes, Alliance |

Rien n'est perdu : un test (`game/tabs.test.ts`, « rien n'est perdu ») vérifie que chaque rubrique
d'avant a sa place. **Une action, un seul endroit** (une formule de l'atelier, pour répondre à « des boutons qui se
répètent ») : un bâtiment touché mène toujours à la même
page (`game/buildingHomes.ts`), et le prochain pas (point 4) ouvre la fiche de l'organite, où sont
le coût et le bouton, sans refaire un onglet. L'onglet Héros ne montre que ce qui existe : il
n'annonce rien « à venir » (G-32).

**Revenir à la cellule, c'est revenir à la lame.** L'onglet Cellule retient sa rubrique, comme
les autres. Les chemins qui ramènent à la cellule (la petite cellule d'un écran large, le retour
depuis la carte, un organite touché qui ouvre sa fiche) mènent donc toujours à la rubrique de la
lame (`go("cell", "slide")`) : sinon ils rouvriraient Évolutions, Troupes ou Gènes, et la
cellule resterait cachée au téléphone. Un test le vérifie dans tout le code.

**L'alliance** a six parties : avec les six rubriques de Plus, la rangée en aurait douze, trop
pour 375 px. Elle prend une seule case dans la rangée ; ouverte, ses six parties s'écrivent sur
une seconde ligne, dans la même rangée fixe (complète l'ADR 0130 : même place, même largeur).

**Au clavier**, les touches 1 à 5 ouvrent les cinq onglets (QV-03, ADR 0082).

### 2. La cellule sur une lame de microscope

L'onglet Cellule montre une **lame** : la planche noire (G-27), cerclée du filet ; une étiquette de
papier collée sur le verre porte le nom latin de l'espèce et le nom de la zone ; dessous, le champ
d'une **cellule de comptage** (6 × 6 cases, un filet couleur d'os, un trait fin au quart). La
cellule vivante (PixiJS, `cell/`) occupe les 4 × 4 cases du milieu, avec le Noyau en son cœur ;
les autres organites sont posés sur les vingt cases du tour, chacun sur un médaillon de papier,
avec sa **gravure** et son niveau (G-06). La lame n'existe qu'avec les organites : avant, la
cellule seule, en grand, comme aujourd'hui.

**La taille de la planche** : l'ADR 0097 voulait la goutte et le microscope de la même taille, à
la même place. Sur la lame, la planche de la cellule n'en prend que 4 cases sur 6 (les deux tiers
de la largeur) : il faut le tour de la grille pour les organites. Elle est donc plus petite que la
goutte de la Carte, une fois les organites ouverts ; avant, elles restent de la même taille. C'est
voulu : la place que le propriétaire a demandée pour « placer ses bâtiments » ne se trouve qu'en
réduisant la planche.

- **Toucher un organite** mène à sa page, ou ouvre sa fiche (ADR 0125, inchangé).
- **La cellule respire** : elle respirait déjà (`cell/draw.ts`, 3 % d'ampleur, arrêtée par
  « réduire les animations ») ; elle reste au milieu de la lame, vivante. Les médaillons, eux, ne
  bougent pas : ce sont des repères à lire (G-51).
- **Le chantier vivant** : un organite en chantier montre sa gravure pâle qui s'encre de haut en
  bas au rythme de son minuteur (le trait de plume qui la bordait est retiré par l'ADR 0150, à la
  demande du propriétaire). Rien n'y est animé : le dessin suit le temps à chaque seconde, comme le
  minuteur.

### 3. Arranger : la place, le lavis, le fond

- **Arranger** : un bouton sur la lame. On glisse un organite (il s'aimante à la case la plus
  proche ; un doigt qui bouge de moins de 6 px reste un toucher) ; ou on le touche, puis on touche
  une place libre (cerclée de pointillés) ; ou, au clavier, les flèches le font passer d'une case à
  la suivante. Une case prise échange les deux organites : jamais deux sur la même case.
  « Remettre en ordre » rend la disposition d'origine. Le glisser n'est jamais le seul chemin
  (G-19). Le bouton dit ce qu'il fait (G-14) : « Arranger », puis « Finir d'arranger ».
- **Le lavis** (« Changer le lavis ») : l'organite choisi peut prendre un des six pigments du
  nuancier (ADR 0075), ou garder celui « D'origine ».
- **Le fond** (« Changer le fond ») : quatre colorations de laboratoire (sans coloration, violet
  de Gram, bleu de méthylène, éosine), quatre teintes sombres de la planche ; le trait reste
  couleur d'os.
- Tout est gardé sur l'appareil (règle F-19) : la disposition, les lavis et le fond sous la clé
  `o27.lame.v1` (`game/slideLook.ts`) ; une valeur absente, ancienne ou abîmée rend la disposition
  d'origine, organite par organite.

### 4. Deux vues de la Cellule : Lame ⇄ Tableau

En haut de l'onglet Cellule, une bascule de deux boutons : **Lame** (point 2) et **Tableau** :
les organites en lignes de sommaire (pictogramme, nom, points de conduite, niveau ; dessous, le
minuteur d'un chantier et ce qui attend dans la file). Une ligne touchée fait comme l'organite
touché sur la lame. Le choix est gardé sur l'appareil (`o27.cellule-vue.v1`). Elle s'appelle
« Lame » et non « Monde » : sur la Cellule, c'est la lame qu'on voit.

**La vue Tableau cache la cellule, et c'est voulu.** La règle F-14 veut la cellule toujours
visible : le Tableau est le tableau de bord en option que le propriétaire a demandé (« pourrait
être une option », « Une bascule en haut »). Il ne s'ouvre que si le joueur le choisit ; la Lame
reste la vue de départ, et un toucher sur « Lame » rend la cellule. C'est le seul endroit où la
cellule s'efface d'elle-même ; ailleurs, F-14 tient.

### 5. Le prochain pas

Sous la lame (ou le tableau), une seule carte : l'organite qu'il serait utile de bâtir ou de
monter maintenant (celui que le moteur accepterait tout de suite, le plus bas d'abord). La
toucher ouvre sa fiche ; elle ne bâtit rien elle-même. Rien de possible : pas de carte.

### 6. Quand Arranger et la bascule s'ouvrent

La lame vient avec les organites (`buildSlots`, palier 1). Arranger vient un palier plus tard,
avec le bouton Améliorer (`upgradeButton`, palier 2) : il y a alors au moins trois organites à
placer, et le joueur a déjà vu la lame. La bascule Lame ⇄ Tableau vient avec la file des
chantiers (`buildQueue`, palier 4) : la lame porte alors assez d'organites et de chantiers pour
qu'une liste aide. Les deux passent donc par la table de déblocage (règle F-03), par des lignes
qui y sont déjà (`ARRANGE_OPENS_WITH` et `TABLE_OPENS_WITH`, `game/slideLook.ts`, vérifiés par un
test).

Ils n'ont pas de ligne à eux dans `UNLOCKS` : chaque élément de la table doit avoir son tuto
(`packages/data/src/tutorials.test.ts`, « tout ce qui s'ouvre à l'écran a son tuto, un seul »), et
chaque tuto donne une récompense (ADR 0070). Une ligne de plus serait donc une récompense de plus,
un changement d'équilibrage qui n'est pas du ressort de l'interface. Si le propriétaire veut un
tuto pour Arranger, l'équilibrage l'ajoutera avec sa ligne, et ces deux constantes la suivront.

### 7. Les thèmes de zone

Ils restent comme ils sont dans le jeu (une teinte de planche par zone, G-29). Rien n'est vendu.

### 8. Les gestes comptés (règle C-17)

La liste `packages/data/src/gestures.ts` gagne six gestes, nommés sur l'écran des statistiques en
français et en anglais : `slideArrange` (Arranger ouvert), `slideMove` (un organite déplacé, quel
que soit le chemin), `slideWash` (un lavis changé), `slideStain` (le fond changé), `cellTable` (la
vue Tableau ouverte) et `nextStep` (le prochain pas touché). Le serveur lit cette liste : ce sont
des ajouts, aucun nom n'est retiré. Les onglets gardent un nom de geste d'avant, pour que les
totaux se suivent (Héros compte `tabQuests`, Récits `tabRivals`, Plus `tabRanking`) ; la lame
n'est pas comptée à part (son geste est celui de l'onglet Cellule). Les noms `tabEvolve` et
`tabAlliance` restent lisibles sur l'écran des statistiques (anciennes lignes).

## Les règles de la charte que cet ADR touche, et pourquoi

- **§ 6, « Onglets »** : « la barre des sept onglets » devient « la barre des cinq onglets ».
- **§ 6, « Planche noire »** : la phrase de l'ADR 0097 (même taille que la goutte) reste vraie
  avant les organites ; une phrase dit que, sur la lame, la planche prend 4 cases sur 6.
- **§ 6, « Médaillon d'organite »** : il est maintenant un rond de papier sur une case du tour de
  la lame, avec la gravure de l'organite ; le Noyau garde son double cercle au centre.
- **§ 7 et § 11, les gravures des organites** : faites par le propriétaire avec Gemini et
  ChatGPT, comme les APEX l'ont été avec Gemini (ADR 0065). Les originaux sont hors du dépôt, dans
  `refonte-ux\gravures\` ; l'outil de nettoyage `refonte-ux\gravures\nettoyer-lot.cjs` rend le
  fond blanc transparent et écrit l'image en WebP ; elles sont réduites à 192 points et rangées
  dans `packages/client/public/organites/`.
- **G-01, G-04, G-05 — les gravures des organites sur la lame.** Le propriétaire veut ses
  organites posés sur une plaquette vue au microscope ; les pictogrammes de 40 px, faits pour une
  case de 48, n'y montrent pas l'organite. Sur la lame seulement, un organite se montre par sa
  gravure, à la taille de sa case de la grille, comme l'APEX en unité (ADR 0116). Partout ailleurs
  (tableau, file des chantiers, fiche, arbre, prochain pas, refus), il garde son pictogramme gravé
  par `engrave.ts`, aux tailles permises. C'est le seul écart nouveau à G-01, G-04 et G-05 ; G-02
  est tenue (une image `<img>`, aucun dessin écrit dans `ui/`).
- **§ 2, « le papier quadrillé »** ne revient pas : le quadrillage est sur la **planche noire**,
  jamais sur le papier, c'est celui d'une cellule de comptage de laboratoire, et il ne sert qu'à
  la lame. Il est fait d'un jeton (`--slide-grid`, dans `theme/tokens.css`).
- **§ 3, les pigments** : ils « ne servent qu'au nuancier et à la page de naissance ». Ils servent
  aussi au lavis d'un organite sur la lame, par le même jeton `--pigment-<id>`, posé en mode
  « couleur » sur la gravure (son trait est gardé). Les quatre fonds de la lame sont quatre jetons
  nouveaux (`--slide-plain`, `--slide-gram`, `--slide-methylene`, `--slide-eosin`) : G-59 tenue.
- **G-32** : le plan de la refonte voulait les fonds marqués « thèmes à venir ». Ce serait
  annoncer ce qui viendra : ils ne portent que leur nom.
- **§ 7, la cellule** : le jeu la dessine toujours en direct ; aucune image ne la remplace.
  (Défait par l'ADR 0151 : sur la lame, la gravure de son stade.)

Tenues sans écart : pas de `<svg>` dans `ui/` hors des fichiers permis ; couleurs seulement par
les jetons ; espacements et interlignes de l'échelle (G-42, G-44) ; textes dans `@o27/data` en
français et en anglais, au vouvoiement ; boutons de la charte (`button`, `button-quiet`,
`button-small`, `link-button`), 44 px au moins, chacun avec un verbe (G-14) ; un composant sous
150 lignes ; une feuille de style sous 400 ; « réduire les animations » (le bloc global de
`theme/app.css` coupe aussi l'étiquette de niveau de la lame).

## Le poids

Les quatorze gravures sont réduites à 192 points en WebP (de 9 à 16 Ko chacune, 175 Ko en tout)
et servies à part : le navigateur ne les demande que quand la lame s'ouvre ; elles ne sont pas
dans le paquet du premier chargement (règle F-15). Un test (`game/slideGravure.test.ts`) vérifie
qu'il y en a une par organite et qu'aucune ne dépasse 24 Ko.

Le cadre de la lame (son verre, son étiquette, sa grille) est chargé avec le jeu ; le reste se
charge à la demande, avec sa feuille de style (`ui/SlideParts.tsx`) : les organites posés
(`ui/SlideLayer.tsx`), les outils d'Arranger, la bascule, le tableau et le prochain pas. Une partie
neuve n'en a pas besoin au premier écran. Ces morceaux n'importent rien de ce que le premier écran
porte déjà (le nuancier et le pictogramme leur sont passés) : sinon le découpage ajouterait des
fichiers au premier chargement. Mesuré : styles du premier chargement 19,6 Ko avant (le site en
ligne), 19,9 Ko après, pour un plafond de 20 Ko ; code 339,9 Ko avant, 345,1 Ko après (plafond
375 Ko). La marge des styles est presque nulle : le prochain ajout au premier écran devra en
alléger d'autant.

## Livraison en plusieurs temps (règle C-13)

Une branche par idée, chacune partant de la précédente, chacune avec `pnpm check` au vert :

1. `refonte-1-onglets` : les cinq onglets (point 1), cet ADR et la ligne « Onglets » de la charte.
2. `refonte-2-lame` : la lame et le chantier vivant (point 2), les gravures et ce qu'en dit la
   charte.
3. `refonte-3-arranger` : Arranger, la place, le lavis et le fond (point 3), et son palier
   (point 6).
4. `refonte-4-tableau` : la bascule Lame ⇄ Tableau (point 4), et son palier (point 6).
5. `refonte-5-prochain-pas` : le prochain pas (point 5).

Chacune apporte ses gestes (point 8) et ses textes. Le jeu en ligne n'attend aucune d'elles pour
rester jouable : chaque branche, seule sur la précédente, est un jeu entier.

## Conséquences

- Fichiers : la navigation (`packages/client/src/game/tabs.ts`, `game/buildingHomes.ts`,
  `game/useBuildingArrival.ts`, `game/landRank.ts`, `game/tutorialMarks.ts`, `game/placeScroll.ts`,
  `game/shortcuts.ts`, `game/glyphs.ts`, `game/glyphsTabs.ts`, `game/glyphsRubricsA.ts`,
  `game/glyphsRubricsB.ts`, `ui/RubricBar.tsx`, `ui/RubricBar.css`, `ui/TabBar.tsx`,
  `ui/TabPages.tsx`, `ui/AllianceSheet.tsx`, `ui/RelationMark.tsx`, `App.tsx`) ; la lame
  (`game/slideLayout.ts`, `game/slideLook.ts`, `game/slideSteps.ts`, `game/slideGravure.ts`,
  `game/useSlideDrag.ts`, `game/useSlideLook.ts`, `ui/CellStage.tsx`, `ui/Slide.tsx`,
  `ui/Slide.css`, `ui/SlideParts.tsx`, `ui/SlideLayer.tsx`, `ui/SlideLayer.css`,
  `ui/SlideOrganelle.tsx`, `ui/SlideTools.tsx`, `ui/SlideTools.css`, `ui/SlideTable.tsx`,
  `ui/SlideTable.css`, `ui/CellViewSwitch.tsx`, `ui/CellViewSwitch.css`, `ui/NextStep.tsx`,
  `ui/NextStep.css`, `ui/CellSlots.tsx`, `ui/PigmentPicker.tsx`, `ui/OnDemand.tsx` (le même état
  rendu hors du navigateur, pour les essais), `theme/tokens.css`, `public/organites/`) ; les
  gestes (`packages/data/src/gestures.ts`, `game/gesture-stats.ts`) ; les textes
  (`packages/data/src/i18n/fr/tabs.ts`, `en/tabs.ts`, `fr/ranking.ts`, `en/ranking.ts`,
  `fr/map.ts`, `en/map.ts`, `fr/comfort.ts`, `en/comfort.ts`, `fr/slide.ts`, `en/slide.ts`,
  `fr.ts`, `en.ts`).
- Les repères des tutos suivent : la Paroi est visée sur la lame ouverte
  (`.slide:not(.is-away)`), une case libre est un organite de la lame pas encore bâti.
- Sur un écran large, quand un autre onglet est ouvert, la cellule reste visible en petit à
  droite (ADR 0062), sans ses organites : ils sont sur la lame.
- Restent à faire, dans d'autres lots : la carte générale « proposition C » (deux fois plus
  grande, les couleurs PVE, PVP et alliés) ; la collection des héros et la capsule d'œufs des
  coffres (un autre chantier, qui aura son ADR) ; la même bascule sur la Carte.
