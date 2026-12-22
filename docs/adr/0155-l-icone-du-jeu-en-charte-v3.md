# ADR 0155 — L'icône du jeu en charte v3 : la cellule et ses rayons

Date : 2026-12-22 · État : décidé par le propriétaire (22/12/2026), construit.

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
   noyau en médaillon), à la teinte du pigment violet du nuancier, figée à un instant de sa
   respiration ; dessous, l'eau sombre de la lame (`--slide-water`). Ni planche, ni cadre, ni
   double filet autour (charte § 2).
2. **Les rayons sont ceux de l'ancienne icône, en os.** 72 rayons, qui partent à 1,15 fois le
   rayon de l'objectif ; un sur deux file jusqu'au bord, les autres s'arrêtent à
   1,34 + (n mod 6) × 0,03 fois l'objectif ; épaisseur : 0,022 fois l'objectif. L'objectif,
   qui n'est plus dessiné, suit la cellule : 0,37 de l'icône pour une cellule de 0,355. Ils sont
   tracés en `--bone` à 55 % sur l'eau, sous la cellule.
3. **L'onglet (`icon.svg`) porte 24 rayons**, un sur trois, au choix du propriétaire. Pour rester
   nets à 32 points, ils sont plus épais (1,6 sur une grille de 100). À 16 points, sur un écran
   d'ordinateur ordinaire, ils ne se voient presque plus, sans brouiller la cellule.
4. **L'icône que découpe Android** (`icon-maskable-512.png`) a sa cellule à 0,30 de l'icône, pour
   tenir dans le cercle sûr ; ses rayons suivent la cellule.
5. **Le script reste sans bibliothèque** (ADR 0013) : `scripts/make-icons.cjs` décrit l'icône
   comme une liste de formes ; chaque PNG est calculé point par point, seize mesures par point,
   et `icon.svg` est écrit à partir de la même liste.
6. **Un test garde les fichiers** (ADR 0118) : `packages/client/src/theme/icons.test.ts` relance
   le dessin et refuse un PNG dont les points diffèrent, ou un `icon.svg` différent, de ce que
   fabrique le script ; il vérifie que les couleurs du script sont celles de leurs jetons
   (`--plate`, `--bone`, `--plate-madder`, `--plate-shadow`, `--slide-water`), que la teinte est
   celle du pigment violet, et que l'onglet a 24 rayons. Les PNG sont comparés une fois
   décompressés : la compression peut changer d'une version de Node à l'autre, les points non.
7. **La réserve de l'appareil change de nom** : `CACHE` passe de `o27-v2` à `o27-v3` dans
   `packages/client/public/sw.js`. Sinon, un téléphone qui a déjà le jeu garderait l'ancienne
   icône, puisque `/icons/` vient de la réserve.

## Conséquences

- `icon.svg` pèse environ 24 Ko (5,5 Ko compressé) au lieu de 3 Ko : il porte la cellule entière.
  Il n'est pas dans le budget du premier chargement (règle F-15 : code et styles), et le
  navigateur le garde en réserve.
- Le manifeste déclare aussi `icon.svg` pour toutes les tailles : un ordinateur qui installe le
  jeu peut donc montrer la version à 24 rayons.
- Les couleurs du manifeste et de la barre du navigateur (le fond de l'écran de lancement) ne
  sont pas changées ici : la branche `barre-navigateur-sombre` les fait passer à `--bar` et
  `--night`.
- La page de présentation pointe vers `/icons/icon.svg` sans l'embarquer : elle n'a pas à être
  refaite.
