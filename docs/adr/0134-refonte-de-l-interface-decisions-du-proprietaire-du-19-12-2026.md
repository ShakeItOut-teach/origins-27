# ADR 0134 — Refonte de l'interface : décisions du propriétaire du 19/12/2026

Date : 2026-12-19 · État : acceptée (demandes et choix du propriétaire du 19/12/2026, rapportés par
la session qui a mené l'atelier de la refonte ; lot R1).
Remplace, dans l'ADR 0062, la décision 1 (« Sept onglets ») par cinq onglets, et la lecture « Le
premier onglet de la barre reste toujours Cellule » est gardée. Complète l'ADR 0130 (une seconde
ligne dans la rangée fixe, pour l'alliance). Touche la charte : § 2 (le quadrillage), § 3 (les
pigments), § 6 (« Onglets »), § 7 (la cellule au milieu d'une lame) et les règles G-01, G-04,
G-05 et G-32, chacune dite plus bas avec sa raison.

## Contexte

Le 19/12/2026, après l'atelier de la refonte (maquettes hors du dépôt, `refonte-ux\v3\`), le
propriétaire a écrit, mot pour mot :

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

Parmi les idées de l'atelier, il a retenu « la cellule respire » et « le chantier vivant ». Il a
jugé qu'il y avait « trop de bâtiments », et demandé :

> « Garde bien les thèmes […] on pourra en sortir des skins plus tard payants »

Puis :

> « essaie une mise en ligne de tous ces changements et du nouvel UX dans origins27. Garde une
> sauvegarde de l'ancien quand même. »

La sauvegarde est faite : branche `archive/ux-avant-refonte`, étiquette
`avant-refonte-ux-2026-12-19`.

Ce qui n'est pas entre guillemets n'est pas de lui. Sont de la session qui a mené l'atelier, et
non de ses mots : les cinq onglets et leurs noms (Cellule · Carte · Héros · Récits · Plus), la
bascule entre deux vues de la cellule, et la personnalisation retenue (la **place** de chaque
organite, libre et aimantée à une grille ; la **couleur de son lavis** ; le **fond de la lame** ;
pas la taille).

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
d'avant a sa place. **Une action, un seul endroit** : un bâtiment touché mène toujours à la même
page (`game/buildingHomes.ts`), et le prochain pas (point 4) ouvre la fiche de l'organite, où sont
le coût et le bouton, sans refaire un onglet.

**L'alliance** a six parties : avec les six rubriques de Plus, la rangée en aurait douze, trop
pour 375 px. Elle prend une seule case dans la rangée ; ouverte, ses six parties s'écrivent sur
une seconde ligne, dans la même rangée fixe (complète l'ADR 0130 : même place, même largeur).

**Les gestes** (règle C-17) : la liste `packages/data/src/gestures.ts` est lue par le serveur ;
ce lot ne la change pas. Les onglets gardent un nom de geste d'avant (Héros compte `tabQuests`,
Récits `tabRivals`, Plus `tabRanking`) ; la lame n'est pas comptée à part (son geste est celui de
l'onglet Cellule). Les noms `tabEvolve` et `tabAlliance` restent lisibles sur l'écran des
statistiques (anciennes lignes). Un geste par nouvel onglet viendra avec un changement de
`gestures.ts`.

### 2. La cellule sur une lame de microscope

L'onglet Cellule montre une **lame** : la planche noire (G-27), cerclée du filet ; une étiquette de
papier collée sur le verre porte le nom latin de l'espèce et le nom de la zone ; dessous, le champ
d'une **cellule de comptage** (6 × 6 cases, un filet couleur d'os, un trait fin au quart). La
cellule vivante (PixiJS, `cell/`) occupe les 4 × 4 cases du milieu, avec le Noyau en son cœur ;
les autres organites sont posés sur les vingt cases du tour, chacun sur un médaillon de papier,
avec sa **gravure** et son niveau (G-06). La lame n'existe qu'avec les organites : avant, la
cellule seule, en grand, comme aujourd'hui.

- **Toucher un organite** mène à sa page, ou ouvre sa fiche (ADR 0125, inchangé).
- **Arranger** : un bouton sur la lame. On glisse un organite (il s'aimante à la case la plus
  proche) ; ou on le touche, puis on touche une place libre (cerclée de pointillés) ; ou, au
  clavier, les flèches le font passer d'une case à la suivante. Une case prise échange les deux
  organites : jamais deux sur la même case. « Remettre en ordre » rend la disposition d'origine.
  Le glisser n'est jamais le seul chemin (G-19).
- **Le lavis** : dans Arranger, l'organite choisi peut prendre un des six pigments du nuancier
  (ADR 0075), ou garder celui « D'origine ».
- **Le fond de la lame** : quatre colorations de laboratoire (sans coloration, violet de Gram,
  bleu de méthylène, éosine), quatre teintes sombres de la planche ; le trait reste couleur d'os.
- **La cellule respire** : elle respirait déjà (`cell/draw.ts`, 3 % d'ampleur, arrêtée par
  « réduire les animations ») ; elle reste au milieu de la lame, vivante. Les médaillons, eux, ne
  bougent pas : ce sont des repères à lire (G-51).
- **Le chantier vivant** : un organite en chantier montre sa gravure pâle qui s'encre de haut en
  bas au rythme de son minuteur, un trait de plume au bord. Rien n'y est animé : le dessin suit le
  temps à chaque seconde, comme le minuteur.
- Tout est gardé sur l'appareil (règle F-19) : la disposition, les lavis et le fond sous la clé
  `o27.lame.v1` (`game/slideLook.ts`) ; une valeur absente, ancienne ou abîmée rend la disposition
  d'origine, organite par organite.

### 3. Deux vues de la Cellule : Lame ⇄ Tableau

En haut de l'onglet Cellule, une bascule de deux boutons : **Lame** (point 2) et **Tableau** :
les organites en lignes de sommaire (pictogramme, nom, points de conduite, niveau ; dessous, le
minuteur d'un chantier et ce qui attend dans la file). Une ligne touchée fait comme l'organite
touché sur la lame. Le choix est gardé sur l'appareil (`o27.cellule-vue.v1`). La bascule n'existe
qu'avec les organites. Elle s'appelle « Lame » et non « Monde » : sur la Cellule, c'est la lame
qu'on voit ; la carte gardera ce mot si elle reçoit la même bascule.

### 4. Le prochain pas

Sous la lame (ou le tableau), une seule carte : l'organite qu'il serait utile de bâtir ou de
monter maintenant (celui que le moteur accepterait tout de suite, le plus bas d'abord). La
toucher ouvre sa fiche ; elle ne bâtit rien elle-même. Rien de possible : pas de carte.

### 5. Les thèmes de zone

Ils restent comme ils sont dans le jeu (une teinte de planche par zone, G-29). Rien n'est vendu.

## Les règles de la charte que cet ADR touche, et pourquoi

- **§ 6, « Onglets »** : « la barre des sept onglets » devient « la barre des cinq onglets ».
- **G-01, G-04, G-05 — les gravures des organites sur la lame.** Le propriétaire veut ses
  organites posés sur une plaquette vue au microscope ; les pictogrammes de 40 px, faits pour une
  case de 48, n'y montrent pas l'organite. Sur la lame seulement, un organite se montre par **la
  gravure du propriétaire** (`public/organites/organite-<id>.webp`), à la taille de sa case de
  la grille, comme l'APEX en unité (ADR 0116). Partout ailleurs (tableau, file des chantiers,
  fiche, arbre, prochain pas, refus), il garde son pictogramme gravé par `engrave.ts`, aux tailles
  permises. C'est le seul écart nouveau à G-01, G-04 et G-05 ; G-02 est tenue (une image `<img>`,
  aucun dessin écrit dans `ui/`).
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

Tenues sans écart : pas de `<svg>` dans `ui/` hors des fichiers permis ; couleurs seulement par
les jetons ; textes dans `@o27/data` en français et en anglais, au vouvoiement ; boutons de la
charte (`button`, `button-quiet`, `button-small`, `link-button`), 44 px au moins ; un composant
sous 150 lignes ; une feuille de style sous 400 ; « réduire les animations » (le bloc global de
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
ligne), 19,9 Ko après, pour un plafond de 20 Ko ; code 339,9 Ko avant, 344,6 Ko après (plafond
375 Ko). La marge des styles est presque nulle : le prochain ajout au premier écran devra en
alléger d'autant.

## Conséquences

- Fichiers : la navigation (`packages/client/src/game/tabs.ts`, `game/buildingHomes.ts`,
  `game/landRank.ts`, `game/tutorialMarks.ts`, `game/placeScroll.ts`, `game/glyphs.ts`,
  `game/glyphsTabs.ts`, `game/glyphsRubricsA.ts`, `game/glyphsRubricsB.ts`, `ui/RubricBar.tsx`,
  `ui/RubricBar.css`, `ui/TabBar.tsx`, `ui/TabPages.tsx`, `ui/AllianceSheet.tsx`,
  `ui/RelationMark.tsx`, `App.tsx`) ; la lame (`game/slideLayout.ts`, `game/slideLook.ts`,
  `game/slideSteps.ts`, `game/slideGravure.ts`, `game/useSlideDrag.ts`, `game/useSlideLook.ts`,
  `ui/CellStage.tsx`, `ui/Slide.tsx`, `ui/Slide.css`, `ui/SlideParts.tsx`, `ui/SlideLayer.tsx`,
  `ui/SlideLayer.css`, `ui/SlideOrganelle.tsx`, `ui/SlideTools.tsx`, `ui/SlideTools.css`, `ui/SlideTable.tsx`, `ui/SlideTable.css`, `ui/CellViewSwitch.tsx`,
  `ui/CellViewSwitch.css`, `ui/NextStep.tsx`, `ui/NextStep.css`, `ui/CellSlots.tsx`,
  `ui/PigmentPicker.tsx`, `ui/OnDemand.tsx` (le même état rendu hors du navigateur, pour les
  essais), `theme/tokens.css`, `public/organites/`) ; les textes
  (`packages/data/src/i18n/fr/tabs.ts`, `en/tabs.ts`, `fr/ranking.ts`, `en/ranking.ts`,
  `fr/slide.ts`, `en/slide.ts`, `fr.ts`, `en.ts`).
- Les repères des tutos suivent : la Paroi est visée sur la lame ouverte
  (`.slide:not(.is-away)`), une case libre est un organite de la lame pas encore bâti.
- Sur un écran large, quand un autre onglet est ouvert, la cellule reste visible en petit à
  droite (ADR 0062), sans ses organites : ils sont sur la lame.
- Restent à faire, dans d'autres lots : la carte générale « proposition C » (deux fois plus
  grande, les couleurs PVE, PVP et alliés) ; la collection des héros et la nouvelle capsule
  d'œufs des coffres (autre chantier, ADR 0135) ; les gestes propres aux nouveaux onglets ; la
  même bascule sur la Carte.
