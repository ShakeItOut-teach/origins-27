# ADR 0150 — Décisions du propriétaire : l'appui long sur la lame, le menu du noyau, le tableau en grille

Date : 2026-12-19 · État : acceptée (demandes et réponses du propriétaire du 19/12/2026,
rapportées par la session de coordination).
Modifie l'ADR 0134 : le point 2 (le trait de plume du chantier vivant, le médaillon de papier sous
la gravure, l'échelle dans la cellule), le point 3 (Arranger), le point 4 (la bascule Lame ⇄
Tableau et le tableau en lignes), le point 6 (les paliers, gardés) et le point 8 (les gestes
comptés). Change la règle G-19 de la charte (plus bas).
Modifiée par l'ADR 0151 (la Cellule en v3) : le double filet couleur d'os de l'organite soulevé ou
choisi devient un seul anneau à l'accent (G-46) ; l'encre du chantier monte de bas en haut.
Modifiée par l'ADR 0178 (24/12/2026) : le doigt posé sur un organite ne fait plus défiler, et un
organite lâché sur sa case, ou coupé par le navigateur, reste pris et se pose d'un toucher.
Modifiée par l'ADR 0182 (24/12/2026) : plus de grille ni d'aimant, plus d'échange ; les flèches
déplacent d'un petit pas.

Changé en partie par l'ADR 0152 (21/12/2026) : la phrase de l'appui long se pose sur la lame, plus
dessous, et se tait après le premier appui ; les réglages de la lame s'ouvrent dans une fiche par-dessus le
bas de l'écran, sans pousser la lame.

Changé en partie par l'ADR 0207 (26/12/2026) : la phrase de l'appui long est plus courte, elle
nomme les deux gestes sans dire ce que chacun fait ; sous 1100 px de large, quand la languette des
héros est là, elle se pose juste dessous.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 19/12/2026, après avoir essayé au téléphone la Cellule de l'ADR 0134 (la lame, le bouton
« Arranger », la bascule « Lame ⇄ Tableau » en haut), le propriétaire a écrit, mot pour mot :

> « je n'aime pas le tableau sur téléphone et comment c'est géré. Ton interface est pas bonne, et
> icones ne sont pas possibles à bouger avec un appuie long. ne serait il pas possible de faire un
> appuie long sur le noyau et d'avoir une option : vue en tableau ? »

**Ses réponses aux questions qui ont suivi** (questions à choix écrites par la session de
coordination ; la question, puis sa réponse, mot pour mot) :

| Question                                                                                    | Sa réponse                                                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| « Pour déplacer un organite sur la lame au téléphone, comment voulez-vous que ça marche ? » | « Appui long puis glisser » (1)                                                |
| « L'appui long sur le noyau ouvre un petit menu. Qu'y mettre ? »                            | « Vue en tableau, Couleurs des organites, Fond de la lame, Remettre en place » |
| « Dans le tableau au téléphone, qu'est-ce qui ne va pas surtout ? »                         | voir ci-dessous                                                                |

(1) Les options cochées ont été écrites par la session de coordination, pas par lui : la mention
« (Recommandé) », que portait cette option, n'est pas de lui non plus. l'option
« Appui long puis glisser » disait : on appuie, l'organite se soulève, on le glisse et il
s'aimante à la grille, et le bouton « Arranger » disparaît. À la troisième question, il a coché
« Trop long, il faut défiler » et « Pas dans le style », et écrit :

> « On a pas la vision globale de notre système, alors peut être faire par icones et montrer leurs
> levels, le tableau c'est vraiment pour controler un peu tout en un coup d'oeil ... on parle que
> du téléphone la. JE n'ai pas vu sur pc »

Pendant le chantier, deux demandes de plus, mot pour mot :

> « Ya une ligne fine noire qui se montre lorsque le bâtiment est en cours de construction,
> enlève, faut que tout ce que l'on fait soit épuré »

> « D'ailleurs, les icones doivent être détourés, comme s'ils étaient dans l'eau de la plaque du
> microscope. Et on peut enlever le 10 micro m à cet endroit il peut aller ailleurs, plus bar par
> exemple à coté de fig 1. »

La même dernière demande abandonne la charte papier pour toute l'interface au profit de la charte
sombre de la refonte (v3), posée par un autre lot (`refonte-v3-charte`). Ce lot-ci ne livre donc
que le **comportement** ; son habillage sera refait en v3. Les captures et la relecture du gardien
viendront avec ce lot v3, à la demande de la session de coordination.

## Décision

### 1. Un appui long soulève un organite

Sans mode à ouvrir. Un doigt gardé sur un organite **450 ms** (le temps qui montre déjà le nom
d'une icône, ADR 0089) sans bouger de plus de 10 px le soulève : il prend le double filet couleur
d'os, passe devant les autres, et une courte vibration de 12 ms le dit sur un appareil qui en a une.
Il suit alors le doigt et, lâché, s'aimante à la case la plus proche (`nearestSpot`, inchangé) ;
une case prise échange les deux organites. Un doigt qui bouge avant la fin de l'appui reste un
défilement de la page ; un doigt levé avant reste un toucher, qui mène toujours à la page ou à la
fiche de l'organite (ADR 0125). Le clic qui suit un appui long n'ouvre rien.

Le défilement n'est bloqué qu'une fois l'organite soulevé : un écouteur `touchmove` déclaré actif
(`passive: false`) est posé sur chaque organite et ne refuse le défilement que pendant le glisser ;
la feuille de style passe l'organite soulevé en `touch-action: none`. Le menu du navigateur (appui
long, clic droit), la sélection et la bulle d'iOS ne s'ouvrent pas sur un organite. _Changé le
24/12/2026 (ADR 0178) : `touch-action: none` dès le toucher, sans écouteur ; la gravure ne reçoit plus
le doigt._

**Au clavier** (G-19, F-11) : les flèches déplacent l'organite qui a le focus d'une case à la
voisine, sans rien ouvrir d'abord ; l'organite l'annonce (`aria-keyshortcuts`).

Le déplacement s'ouvre au palier de l'ancien bouton Arranger (`ARRANGE_OPENS_WITH`, palier 2).

### 2. Un appui long sur le noyau ouvre un menu

Le noyau, au cœur de la cellule (celui qui porte « Niv. N »). Le toucher court garde son effet (sa
page). L'appui long, le clic droit, ou la touche Menu du clavier (Maj+F10) ouvrent un petit menu
posé sous le noyau ; de haut en bas :

| Entrée (texte à l'écran)                | Ce qu'elle fait                                                                                   | Palier                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| « Voir en tableau » ou « Voir la lame » | passe d'une vue à l'autre                                                                         | celui de l'ancienne bascule (`TABLE_OPENS_WITH`, palier 4) |
| « Changer les couleurs des organites »  | ouvre, sous la lame, le choix : on touche un organite, puis un des six pigments, ou « D'origine » | celui de l'ancien Arranger (palier 2)                      |
| « Changer le fond de la lame »          | ouvre, sous la lame, les quatre colorations                                                       | celui de l'ancien Arranger                                 |
| « Remettre en place »                   | rend la disposition d'origine                                                                     | celui de l'ancien Arranger                                 |

Les réglages ne s'ouvrent plus sous la lame, qu'ils poussaient : depuis le 22/12/2026, une
fiche par-dessus le bas de l'écran, la lame à sa taille (ADR 0152, décision 16).

Avant le palier 2, pas de menu : l'appui long sur le noyau ne fait rien. Depuis le tableau, les
trois réglages ramènent d'abord à la lame, pour qu'on voie ce qui change. Le menu se ferme en
touchant ailleurs, avec Échap ou Tab, ou quand la page défile ; il a le rôle `menu`, ses entrées
le rôle `menuitem`, les flèches passent de l'une à l'autre et Échap rend le focus au noyau.

**Le bouton « Arranger » et la bascule « Lame ⇄ Tableau » disparaissent.**

**Les mots du menu** sont ceux qu'il a cochés, avec un verbe devant : la règle G-14 veut un verbe
sur tout bouton de texte (« Vue en tableau » devient « Voir en tableau »). « Couleur » remplace
« lavis » dans les textes du joueur, comme il l'a écrit ; les gestes comptés gardent leur nom.

**L'appui long est expliqué** sous la lame, sur une ligne au-dessus de la légende : « Gardez le
doigt sur un organite pour le déplacer, sur le noyau pour les réglages de la lame. » Elle se montre
dès le palier 2, tant que le joueur n'a pas fait les deux appuis longs, et se tait ensuite ; ce
qu'il a fait est gardé sur l'appareil, sous la clé `o27.lame-astuce.v1` (règle F-19 : une valeur
absente, abîmée ou refusée rend l'astuce visible). _Changé le 21/12/2026 (ADR 0152, décision 14) :
elle se tait dès le premier appui long, et se pose en bulle sur l'en-tête de la lame._

### 3. Le tableau devient une grille d'icônes

Au téléphone, il tient sans défiler sous l'en-tête et au-dessus des onglets : quatre colonnes, au
plus trois rangées pour les douze organites. Chaque case montre, d'un coup d'œil :

- le pictogramme gravé de l'organite (40 px, G-05) sur un médaillon, son niveau sur l'étiquette
  (G-06), son nom dessous, en petit (13 px), lu en entier à voix haute ;
- un organite pas encore bâti : pâle, cerclé de pointillés, sans niveau ;
- le chantier en cours : le pictogramme pâle s'encre de haut en bas, le minuteur à la place du
  niveau (G-07) ;
- la file : « +N » au coin ;

  _Depuis le 22/12/2026, la file ne montre plus que son chiffre, sans « + » (ADR 0152, après la
  décision 12)._

- ce que le moteur accepterait maintenant (`canStep`, la même question que le prochain pas) : la
  marque « + » à l'autre coin (G-07), et « possible maintenant » à voix haute.

Le toucher d'une case mène au même endroit que l'organite sur la lame. La case du noyau ouvre son
menu d'un appui long, comme sur la lame. En tête de la grille, un bouton « Voir la lame » ramène
la cellule : le chemin évident pour sortir du tableau, puisque le noyau de la lame n'y est pas.
Sur ordinateur, la même grille, sans seconde mise en page.

**La cellule cachée par le tableau** : inchangé depuis l'ADR 0134 (point 4) ; seul ce qui ouvre
le tableau change.

### 4. Épuré : le chantier sans trait, les organites détourés, l'échelle sous la lame

- Le trait de plume au bord de l'encre qui monte est retiré ; l'encre reste.
- Sur la lame, la gravure (un WebP déjà transparent) n'a plus de médaillon de papier derrière, ni
  filet, ni ombre : elle flotte sur la lame. Restent les états : les pointillés d'un organite pas
  encore bâti, le double filet de celui qu'on soulève ou qu'on choisit.
- L'échelle « 10 µm » quitte la cellule et se pose dans la légende, après « Fig. 1. — Votre
  cellule, vue au microscope. », avec son trait.

### 5. Les gestes comptés (règle C-17)

La liste `packages/data/src/gestures.ts` gagne sept gestes, nommés sur l'écran des statistiques :
`slideLift` (un organite soulevé), `nucleusMenu` (le menu ouvert), `menuSlide`, `menuColors`,
`menuStain`, `menuReset` (une entrée choisie) et `slideFromTable` (« Voir la lame » touché dans le
tableau). « Voir en tableau » garde le nom d'avant, `cellTable`, pour que ses totaux se suivent.
`slideArrange` n'est plus envoyé : il reste dans la liste pour les sites encore ouverts dans leur
version d'avant et pour relire les totaux déjà comptés (règle C-16 : on ajoute, on ne retire pas).
`slideMove`, `slideWash` et `slideStain` comptent comme avant ; un organite reposé sur sa propre
case n'est plus compté comme déplacé.

## La règle G-19 change

Elle disait : « Jamais une action qu'on ne trouve que par un geste caché (appui long, glisser,
double toucher). L'appui long ne fait que montrer un nom. » Le propriétaire a demandé, en toutes
lettres, un appui long qui déplace et un appui long qui ouvre un menu. La règle devient :

> **G-19 — Jamais une action qu'on ne trouve que par un geste caché** (appui long, glisser, double
> toucher). L'appui long montre le nom d'une icône ; sur la lame seulement, il soulève un organite
> et, sur le noyau, ouvre le menu de la lame (ADR 0150). Là, une ligne sous la lame l'explique tant
> qu'il n'a pas servi, et le clavier y mène aussi (les flèches, la touche Menu). — _Gardien._

La charte v3 (`docs/identite/charte.md`, partie 13, ADR 0138) a repris cette règle telle qu'écrite
ici ; c'est elle qui fait foi.

Ce qu'on risque : un joueur qui ne lit pas la ligne d'astuce ne trouve ni le tableau ni les
réglages. Mesuré : `nucleusMenu` et `slideLift`, rapportés au nombre de joueurs qui atteignent le
palier 2.

## Le poids

Le menu, les réglages et la grille se chargent à la demande, avec leur feuille de style. Au premier
chargement : styles 20 449 octets compressés avant, 20 458 après (plafond 20 480) — la feuille de
la bascule, chargée à la demande, ne libérait rien au premier écran ; le style du bouton Arranger
retiré a payé l'astuce, l'appui long du noyau et l'échelle. Code : 349,3 Ko avant, 351,1 Ko après
(plafond 375). L'ancienne barre d'échelle (`.scale-bar`) n'est plus utilisée ; sa règle a été retirée
de `theme/app.css` avec la charte v3.

## Conséquences

- Fichiers : `packages/client/src/game/pressHold.ts`, `game/useHold.ts`, `game/nucleusMenu.ts`,
  `game/useSlideDrag.ts`, `game/slideLayout.ts`, `game/slideLook.ts`, `game/useSlideLook.ts`,
  `game/slideSteps.ts`, `game/gesture-stats.ts`, `ui/CellStage.tsx`, `ui/CellSlots.tsx`,
  `ui/Slide.tsx`, `ui/Slide.css`, `ui/SlideParts.tsx`, `ui/SlideLayer.tsx`, `ui/SlideLayer.css`,
  `ui/SlideOrganelle.tsx`, `ui/SlideTools.tsx`, `ui/SlideTools.css`, `ui/SlideTable.tsx`,
  `ui/SlideTable.css`, `ui/NucleusMenu.tsx`, `ui/NucleusMenu.css`, `App.tsx` (l'échelle sort de la
  cellule) ; retirés : `ui/CellViewSwitch.tsx`, `ui/CellViewSwitch.css` ; les gestes
  (`packages/data/src/gestures.ts`) ; les textes (`packages/data/src/i18n/fr/slide.ts`,
  `en/slide.ts`).
- Les tests : `game/pressHold.test.ts` (le seuil, le doigt qui bouge, le clic avalé),
  `game/useSlideDrag.test.ts` (soulever, défiler, glisser, s'aimanter), `game/useHold.test.ts` et
  `game/nucleusMenu.test.ts` (le menu, ses paliers, sa place, le clavier), `ui/SlideTable.test.ts`
  (la grille), `ui/Slide.test.ts` (ni Arranger ni bascule, l'astuce, l'échelle).
- Fait depuis : la règle G-19 dans la charte (ADR 0138) ; la règle `.scale-bar` retirée de
  `theme/app.css`. L'habillage v3 de la lame, du menu, des réglages et de la grille, et leurs
  captures (F-10), viennent avec l'ADR 0151 (la Cellule en v3).
