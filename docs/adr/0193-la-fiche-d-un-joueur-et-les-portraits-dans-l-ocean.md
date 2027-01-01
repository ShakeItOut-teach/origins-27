# ADR 0193 — La fiche d'un joueur, et les portraits dans l'océan

Date : 2026-12-25 · État : acceptée pour ce qui vient des ADR 0186 et 0187 et des planches que le propriétaire a
acceptées ; ce qui est marqué « Choix de Claude » est à confirmer par lui. Branche `fiche-de-joueur`, partie de
`prochaine-version`, ligne 4 de la partie 12 de `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Remplacé en partie par l'ADR 0211 (26/12/2026) : la fiche a son propre morceau, que le classement charge avec lui.

Changé en partie par l'ADR 0226 (27/12/2026) : la fiche porte l'amitié, sous « Voir sur la carte ».

Changé en partie par l'ADR 0232 (27/12/2026) : plus d'étiquette « humain » ; la fiche d'un robot dit « Cellule du jeu, pas un joueur ».

Changé en partie par l'ADR 0229 (27/12/2026) : sous un nom choisi, la fiche dit l'espèce.

Changé en partie par l'ADR 0281 (01/01/2027) : sur la carte, sa propre cellule est son vrai dessin, plus son portrait.

Étend l'**ADR 0191** (le dessin du portrait) et l'**ADR 0183** (les écrans à la demande). **Change la règle G-05 de
`docs/identite/charte.md`** : les tailles du portrait hors de « Ma partie ». Ni serveur, ni migration, ni format de
partie, ni chiffre d'équilibre.

## Contexte

Le propriétaire a demandé « la personnalisation possible de la photo de profile qui sera possible de voir lorsqu'on
touchera ma cellule depuis l'océan ou dans les classements » (24/12/2026). Il a répondu « oui au reste » aux conseils de
la planche : toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte », sans bouton d'attaque ; un
héros trouvé se montre, sans son niveau.

Le portrait se choisissait (ADR 0191) mais personne d'autre ne le voyait : dans l'océan, un joueur avait l'une de deux
gravures, la même pour des centaines de cellules. Une ligne du classement ne se touchait pas.

## Décision

1. **Toucher une ligne du classement ouvre la fiche du joueur** (`ui/PlayerSheet.tsx`) : son portrait en 140 px, son nom,
   « Humain » si c'en est un, sa zone, sa bannière, et un seul bouton, « Voir sur la carte ». Attaquer reste dans l'océan.
2. **La fiche ne dit que ce que le classement et l'océan montrent déjà** (B-18). Ni niveau de héros, ni troupes, ni
   réserves, ni palier : cela se découvre en espionnant. Aucun champ nouveau n'a été demandé au serveur.
   « Voir sur la carte » dit en plus quel point est le sien quand il vit dans une zone plus haute, où l'océan ne met pas de
   nom : c'est ce que le bouton demandé fait, comme celui des Récits. Elle dit aussi le nom de sa bannière, dès le palier 9
   de qui regarde, même s'il n'a pas d'alliance et quelle que soit la zone, comme le prévoit la partie 4 de la spécification.
3. **Chaque chose attend son palier** (F-03), celui de qui regarde : la zone et « Voir sur la carte » avec l'océan
   (`worldMap`, palier 6), la bannière avec les alliances (`alliances`, palier 9). Avant, il reste le portrait et le nom.
   Le classement s'ouvre au palier 7 : la fiche plus tôt servira à la branche 9 (`amis-deja-la`).
4. **Dans l'océan, un joueur a son portrait** à la place de la gravure `rival-a` ou `rival-b`, qui sortent du jeu : sur la
   carte, dans le tableau, dans la liste des troupes en route et en tête de la fiche d'envoi. Un organisme simulé montre
   sa cellule entière, à sa teinte (ADR 0187, point 8). Les points lointains restent des points. Les deux fichiers restent
   servis à cette mise en ligne, pour une page déjà ouverte (C-16) ; ils se retirent à la suivante.
5. **Un joueur invité dont on n'a pas la vitrine n'a ni nom ni visage** (ADR 0192) : « Un rival », et une membrane vide en
   pointillé, sans zone ni bouton.
6. **L'APEX de la saison d'avant porte son contour et son animal** (ADR 0115) : la fiche dessine les trois mots de la vitrine,
   que le serveur a déjà vérifiés. Une vitrine d'avant la photo montre la cellule.
7. **Une tête qui ne vient pas laisse la cellule du joueur**, jamais un trou ; elle est redemandée quand le réseau revient.
8. **Sans pigment choisi, le portrait du joueur prend la teinte que les autres voient de lui**, celle de sa place (ADR 0075),
   et non celle de sa cellule vivante, que disait le point 3 de l'ADR 0191.

### Choix de Claude, à confirmer

- **Un portrait sur chaque ligne du classement**, en 40 px. La planche 6 le montrait ; la règle écrite ne parlait que du nom.
- **Sa propre ligne ne se touche pas** : « Ma partie » dit déjà tout, et mieux.
- **Sa propre cellule porte son portrait sur la carte**, dans l'anneau de couleur, et dans la fenêtre d'une remontée ou de
  l'océan qui s'ouvre : on se voit comme les autres nous voient.
- **La fiche ne dit pas « APEX de la saison dernière » en mots.** Le contour de fougères et l'animal le disent ; un lecteur
  d'écran entend le nom de la figure.
- **Sans « ? »** : la fiche n'a aucune icône à expliquer.

## Le poids et la fluidité

Le premier chargement était à 374,7 Ko pour 375. Pour faire de la place, **le
classement se charge à la demande**, comme la Gazette et la carte, et la fiche vient avec lui, dans le même morceau : à la
toute première ouverture du classement, une courte attente peut se voir ; la fiche, elle, s'ouvre aussitôt. Mesuré :
373,1 Ko de code (plafond 375) et 18,8 Ko de styles (plafond 20). `firstLoad.test.ts` le garde.
Avec les textes du gardien à part (ADR 0202) et le nouveau Centrosome (ADR 0196) : 360,2 et 19,1 Ko.

La fiche lit « Sa cellule » (`portrait.cell`) à voix haute : cette clé, que l'ADR 0202 avait rangée chez le gardien, est revenue
dans les textes communs. Le nom de ses deux gestes comptés est dans `guard-gestures.ts`.

L'océan, à 375 × 812, 500 vrais joueurs qui ont tous un portrait, version compilée. À la vitesse de l'ordinateur, aucun geste
ne ralentit : 95 images sur 100 viennent en 6,5 ms au plus, avant comme après. Processeur ralenti quatre fois, médiane de six
passages alternés, travail du navigateur pour un geste :

| Geste           | Sans portrait | Avec les portraits | Avec le correctif du zoom | 95 images sur 100 sous (dans le même ordre) |
| --------------- | ------------- | ------------------ | ------------------------- | ------------------------------------------- |
| s'éloigner      | 1 887 ms      | 2 603 ms           | **1 908 ms**              | 51,1, 62,9 puis 57,8 ms                     |
| se rapprocher   | 1 402         | 1 731              | **1 293**                 | 34,1, 39,9 puis 23,5                        |
| glisser         | 1 999         | 2 219              | 2 305                     | 6,5, 6,6 puis 7,5                           |
| glisser de loin | 2 098         | 2 148              | 2 062                     | 6,5, 6,6 puis 6,5                           |

D'un passage à l'autre, une même version varie de plus d'un dixième : les écarts des deux glissements sont du bruit.

**Ces chiffres remplacent ceux d'une première mesure**, qui annonçait 39 % de travail en plus en glissant de loin. Elle était
faussée : la partie d'essai n'avait jamais récolté, et la bulle d'aide du premier toucher, sous la carte, respirait encore.
Elle obligeait le navigateur à tout recomposer à chaque image, ce qui n'arrive plus à un joueur après sa première récolte.
L'ouverture de la carte n'a pas été remesurée ; au premier banc, elle demandait 1 524 puis 1 658 ms de travail.

Essayé puis retiré, les trois premiers mesurés avec ce premier banc :

- **le petit portrait fabriqué une fois en image, tête comprise, et gardé en mémoire** : moins de travail, mais pas d'image
  plus rapide, et une fabrique de plus à entretenir ;
- **le même, peint sur une petite toile** : pire, chaque toile devient un calque de plus ;
- **un calque par portrait** : aucun gain sur les images ;
- **le reflet du portrait sans transparence de groupe** et **le portrait sans découpe** : un peu moins de travail en glissant
  de loin, aucune image plus rapide.

Le propriétaire a essayé l'océan plein sur son téléphone. Question du 25/12/2026 : la carte suit-elle votre doigt ou
saccade-t-elle ? Sa réponse, mot pour mot : « C'est fluide sur la carte même s'il pourrait être un tout petit peu mieux ».

Ce qu'elle tranche : la carte est acceptée avec ses portraits. Un petit gain reste à chercher, sans rien changer à ce qu'on
voit.

**Le gain trouvé est sur le zoom.** Pendant un zoom, la carte réécrit à chaque image la taille d'une case (`--cell`), et chaque
morceau de chaque portrait en héritait, alors que seule la place du repère s'en sert. Une règle de `MapView.css` l'arrête
désormais au premier enfant du repère : 4 fois moins d'éléments recalculés en s'éloignant (17 992 puis 4 081), un quart de
travail en moins. Le travail d'un zoom revient à ce qu'il était avant les portraits. En s'éloignant, les images les plus
lentes restent au-dessus : 57,8 ms contre 51,1 ; en se rapprochant, elles passent dessous : 23,5 contre 34,1. L'image est la
même, comparée à neuf crans de zoom sur téléphone et sur ordinateur. Tout ce qui se place par sa case doit donc rester posé à
même la couche de la carte ; `MapView.test.ts` et `MapMarks.test.ts` le gardent. Le glissement tenait déjà son rythme :
rien n'y a été changé.

## Mesures (C-17)

`playerOpen` (une fiche ouverte depuis le classement) et `playerMap` (« Voir sur la carte »), lues dans les statistiques avec
celles du portrait. Rien de personnel : ni qui regarde, ni qui est regardé.

## Écarté

- **« Attaquer » dans la fiche** : le propriétaire n'en veut pas, une action a un seul endroit.
- **La case exacte dans la fiche** : « Voir sur la carte » y mène.
- **Garder les deux gravures pour les organismes simulés** : un simulé doit avoir l'air aussi complet qu'un joueur
  (ADR 0187, point 8).
- **Relever le plafond du premier chargement** (F-15).

## Conséquences

- Les Récits, les rapports et les listes gardent leur ancien visage jusqu'à la branche 13 (`portrait-recits`).
- La branche 8 (l'onglet Amis) et la branche 9 ouvrent la même fiche et y ajoutent leurs boutons.
- Une place garde la même membrane partout, parce que sa forme se calcule sur son numéro (ADR 0191).
