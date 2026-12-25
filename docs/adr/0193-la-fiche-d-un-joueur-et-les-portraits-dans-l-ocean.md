# ADR 0193 — La fiche d'un joueur, et les portraits dans l'océan

Date : 2026-12-25 · État : acceptée pour ce qui vient des ADR 0186 et 0187 et des planches que le propriétaire a
acceptées ; ce qui est marqué « Choix de Claude » est à confirmer par lui. Branche `fiche-de-joueur`, partie de
`prochaine-version`, ligne 4 de la partie 12 de `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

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

L'océan, à 375 × 812, 500 vrais joueurs qui ont tous un portrait, version compilée. À la vitesse de l'ordinateur, aucun geste
ne ralentit : 95 images sur 100 viennent en 6,5 ms au plus, avant comme après. Processeur ralenti quatre fois, médiane de six
passages alternés, avant puis après :

| Geste           | Image médiane | 95 images sur 100 sous | Travail du navigateur |
| --------------- | ------------- | ---------------------- | --------------------- |
| ouvrir la carte | 5,9 puis 5,9  | 16,8 puis 16,9 ms      | 1 524 puis 1 658 ms   |
| glisser         | 5,9 puis 5,9  | 6,5 puis 11,5          | 1 418 puis 1 778      |
| s'éloigner      | 6 puis 6,1    | 29,1 puis 40,5         | 1 003 puis 1 320      |
| glisser de loin | 5,7 puis 5,9  | 6,6 puis 11,6          | 1 697 puis 2 356      |
| se rapprocher   | 6 puis 6      | 17,1 puis 23           | 736 puis 822          |

L'image courante ne ralentit pas, mais le navigateur travaille plus : 32 % en s'éloignant, 39 % en glissant de loin. Les images
les plus lentes d'un zoom perdent une dizaine de millisecondes.

Essayé puis retiré, parce que la revue demandait moins de 5 % sur ces deux gestes :

- **le petit portrait fabriqué une fois en image, tête comprise, et gardé en mémoire** : le surcroît descend à 22 % et 14 % ;
- **le même, peint sur une petite toile** : pire, chaque toile devient un calque de plus ;
- **un calque par portrait**, et **arrêter au bord du portrait la variable qui porte le zoom** : aucun gain sur les images.

Le propriétaire a essayé l'océan plein sur son téléphone. Question du 25/12/2026 : la carte suit-elle votre doigt ou
saccade-t-elle ? Sa réponse, mot pour mot : « C'est fluide sur la carte même s'il pourrait être un tout petit peu mieux ».

Ce qu'elle tranche : la carte est acceptée avec ses portraits. Un petit gain reste à chercher, sans rien changer à ce qu'on
voit.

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
