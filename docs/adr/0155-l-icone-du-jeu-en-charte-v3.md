# ADR 0155 — L'icône du jeu en charte v3 : la cellule et ses rayons

Date : 2026-12-22 · État : construit. L'icône (A2) et les 24 rayons de l'onglet sont décidés par
le propriétaire (22/12/2026) ; le reste (décisions 3 à 7, sauf le nombre de rayons) est un choix de
Claude, pas du propriétaire.

Complète l'ADR 0013 (le jeu installable), qui disait des icônes : « Elles seront refaites quand
l'identité visuelle le sera ». La charte v3 (ADR 0138) a remplacé l'identité Atlas ; voici
l'icône refaite.

## Contexte

L'icône de l'écran d'accueil, de l'onglet et de l'écran de lancement de l'application installée
gardait le papier clair de l'Atlas, que la charte v3 a retiré (charte § 2 : « le papier clair, son
grain et ses taches » ne reviennent pas).

Trois propositions ont été montrées au propriétaire le 22/12/2026, toutes faites d'éléments déjà
dans le jeu (planches rangées hors du dépôt, dans `capture\icone\`) : A, la cellule du jeu sur
l'eau sombre ; B, le noyau en médaillon en gros plan ; C, la tête du T-rex gravé de l'écran
« L'objectif ». Après les avoir vues, il a écrit :

> « J'aimais bien les traits qui partaient de la cellule vers l'extérieur de l'ancien design de
> l'icône de l'appli. Peut on faire la proposition A avec ces petits traits en clair
> maintenant ? »

Une variante A2 lui a été montrée (A et les rayons de l'ancienne icône, en clair). Sa réponse,
le 22/12/2026 :

> « Ok pour le A2 et mettons 24 traits pour le petit onglet de navigateur »

## Décision

1. **L'icône est A2.** La cellule du jeu, dessinée comme sur la lame (`cell/draw.ts`,
   `cell/core.ts` : membrane en double feuillet, hachures, reflet, vésicules, grains de pigment,
   noyau en médaillon), à la teinte du pigment violet du nuancier, figée : sa membrane, les pores
   et la chromatine du noyau à l'instant `MOMENT` = 2 de sa respiration, mais la place du noyau à
   l'instant 0 (décalé de `drift` vers le bas, là où `cell/core.ts` le met à cet instant).
   Dessous, l'eau sombre de la lame (`--slide-water`). Ni planche, ni cadre, ni double filet
   autour (charte § 2).
2. **Les rayons sont ceux de l'ancienne icône, en os.** 72 rayons, qui partent à 1,15 fois le
   rayon de l'objectif ; un sur deux file jusqu'au bord, les autres s'arrêtent à
   1,34 + (n mod 6) × 0,03 fois l'objectif ; épaisseur : 0,022 fois l'objectif. L'objectif,
   qui n'est plus dessiné, suit la cellule : 0,37 de l'icône pour une cellule de 0,355. Ils sont
   tracés en `--bone` à 55 % sur l'eau, sous la cellule.
3. **L'onglet (`icon.svg`) porte 24 rayons**, un sur trois, au choix du propriétaire. Pour rester
   nets à 32 points, ils sont plus épais (1,6 sur une grille de 100 ; cette épaisseur est un choix
   de Claude, pas du propriétaire). À 16 points, sur un écran d'ordinateur ordinaire, ils ne se
   voient presque plus, sans brouiller la cellule.
4. **L'icône que découpe Android** (`icon-maskable-512.png`) a sa cellule à 0,30 de l'icône, pour
   tenir dans le cercle sûr ; ses rayons suivent la cellule. _Choix de Claude, pas du
   propriétaire._
5. **Le script reste sans bibliothèque** (ADR 0013) : `scripts/make-icons.cjs` décrit l'icône
   comme une liste de formes ; chaque PNG est calculé point par point, seize mesures par point,
   et `icon.svg` est écrit à partir de la même liste. Il lit ses couleurs dans les jetons de
   `tokens.css` (`--plate`, `--bone`, `--plate-madder`, `--plate-shadow`, `--slide-water`). Il
   ne lit pas le TypeScript : dans son objet `CELL`, il recopie de `cell/` cinq constantes, que
   le test compare (décision 6) : les valeurs de `CORE` qu'il emploie, `LIGHT`, `SHADOW`,
   `MEMBRANE_WAVES` et `CELL_TINTS`. Le reste du dessin de la cellule (hachures, reflet,
   vésicules, grains de pigment, pores, chromatine et nucléole du noyau, et les nombres écrits
   dans `cell/draw.ts`) est recopié à la main, sans contrôle : un changement de ce dessin dans le
   jeu ne change pas l'icône, et aucun test ne le voit. Les épaisseurs de trait sont celles du
   jeu pour une cellule de 56 points de rayon (à peu près sa taille sur la lame d'un téléphone),
   mises à l'échelle de l'icône (`LIVE_RADIUS`). Les teintes de la cellule et le dégradé
   de l'eau, écrits hors des jetons dans le script et dans `icon.svg`, sont l'exception de
   l'ADR 0157, acceptée par le propriétaire. _Le reste : choix de Claude, pas du propriétaire._
6. **Un test garde les fichiers** (ADR 0118) : `packages/client/src/theme/icons.test.ts` relance
   le dessin et refuse un PNG dont les points diffèrent, ou un `icon.svg` différent, de ce que
   fabrique le script. Il vérifie aussi que le script n'écrit aucun code `#…` et que ses jetons
   sont lus tels quels, que les cinq constantes recopiées dans `CELL` sont celles du jeu (les
   valeurs recopiées de `CORE`, de `cell/core.ts` ; `LIGHT` et `SHADOW`, de `cell/engrave.ts` ;
   `MEMBRANE_WAVES`, de `cell/membrane.ts` ; `CELL_TINTS`, de `cell/plate.ts`, avec la couleur
   que `cellTint` en tire), que le pigment est le violet du nuancier, et que l'onglet a 24
   rayons. _Choix de Claude, pas du propriétaire._
   Les PNG sont comparés une fois décompressés : seuls les points comptent, pas la façon de les
   compresser. Les points sont calculés avec des nombres à virgule (sinus, racines) : rien ne
   garantit qu'une autre version de Node donne exactement les mêmes. Le 22/12/2026, le test a
   tourné sous Node 26 (le poste) et sous Node 22 (celui de la CI, `.nvmrc`) : mêmes points, et
   même des fichiers compressés identiques. Si une version de Node change un jour un point, le
   test échoue : on relance le script, et la réserve change de nom (décision 7).
7. **La réserve de l'appareil change de nom** : `CACHE` passe de `o27-v2` à `o27-v3` dans
   `packages/client/public/sw.js`. Sinon, un téléphone qui a déjà le jeu garderait l'ancienne
   icône, puisque `/icons/` vient de la réserve. À l'activation, la page gardée et les fichiers de
   `/assets/` qu'elle cite, de proche en proche, passent dans la nouvelle réserve ; ni les
   icônes, ni le code des versions passées, ni une page gardée sous `/assets/` : le jeu s'ouvre
   encore sans réseau (`src/serviceWorker.test.ts`). Les citations sont lues sous les trois
   formes que Vite écrit (`/assets/…`, `assets/…`, `./…`) ; une réponse HTML sous `/assets/` est
   refusée parce que le site renvoie la page du jeu pour un fichier absent. Le test des icônes note
   dans `RELEASES` l'empreinte des icônes publiées avec leur nom de réserve, et refuse une icône
   changée qui garde le nom de la dernière ligne. Une ligne réécrite au lieu d'ajoutée lui
   échappe : seule la relecture du changement la voit. Une icône déjà posée sur l'écran d'accueil ne change pas
   pour autant : sur iPhone, elle reste l'ancienne jusqu'à ce que le joueur réinstalle le jeu ;
   sur Android, le navigateur la remet à jour à son rythme.
   _Choix de Claude, pas du propriétaire._

## Conséquences

- `icon.svg` pèse environ 24 Ko (5,5 Ko compressé) au lieu de 3 Ko : il porte la cellule entière.
  Il n'est pas dans le budget du premier chargement (règle F-15 : code et styles), et le
  navigateur le garde en réserve.
- Le manifeste déclare aussi `icon.svg` pour toutes les tailles : un ordinateur qui installe le
  jeu peut donc montrer la version à 24 rayons.
- La couleur de la barre du navigateur (`theme_color` du manifeste et `theme-color`
  d'`index.html`, `--bar`) et celle du fond de l'écran de lancement (`background_color` du
  manifeste, `--night`) ne sont pas changées ici : l'ADR 0156 les a fixées.
- La page de présentation pointe vers `/icons/icon.svg` sans l'embarquer : elle n'a pas à être
  refaite.
