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
   nom : c'est ce que le bouton demandé fait, comme celui des Récits.
3. **Chaque chose attend son palier** (F-03), celui de qui regarde : la zone et « Voir sur la carte » avec l'océan
   (`worldMap`, palier 6), la bannière avec les alliances (`alliances`, palier 9). Avant, il reste le portrait et le nom.
   Le classement s'ouvre au palier 7 : la fiche plus tôt servira à la branche 9 (`amis-deja-la`).
4. **Dans l'océan, un joueur a son portrait** à la place de la gravure `rival-a` ou `rival-b`, qui sortent du jeu : sur la
   carte, dans le tableau, dans la liste des troupes en route et en tête de la fiche d'envoi. Un organisme simulé montre
   sa cellule entière, à sa teinte (ADR 0187, point 6). Les points lointains restent des points.
5. **Un joueur invité dont on n'a pas la vitrine n'a ni nom ni visage** (ADR 0192) : « Un rival », et une membrane vide en
   pointillé, sans zone ni bouton.
6. **L'APEX de la saison d'avant porte son contour et son animal** (ADR 0115) : la fiche dessine les trois mots de la vitrine,
   que le serveur a déjà vérifiés. Une vitrine d'avant la photo montre la cellule.
7. **Une tête qui ne vient pas laisse la cellule du joueur**, jamais un trou.

### Choix de Claude, à confirmer

- **Un portrait sur chaque ligne du classement**, en 40 px. La planche 6 le montrait ; la règle écrite ne parlait que du nom.
- **Sa propre ligne ne se touche pas** : « Ma partie » dit déjà tout, et mieux.
- **Sa propre cellule porte son portrait sur la carte**, dans l'anneau de couleur : on se voit comme les autres nous voient.
- **La fiche ne dit pas « APEX de la saison dernière » en mots.** Le contour de fougères et l'animal le disent ; un lecteur
  d'écran entend le nom de la figure.
- **Sans « ? »** : la fiche n'a aucune icône à expliquer.

## Le poids et la fluidité

Le premier chargement était à 374,7 Ko pour 375. La fiche se charge à la demande. Pour lui faire de la place, **le
classement aussi**, comme la Gazette et la carte : à sa toute première ouverture, une courte attente peut se voir. Mesuré :
374,3 Ko de code (plafond 375) et 18,9 Ko de styles (plafond 20). `firstLoad.test.ts` le garde.

L'océan, à 375 × 812, 500 vrais joueurs qui ont tous un portrait, version compilée. À la vitesse de l'ordinateur, rien ne
change : 95 images sur 100 viennent en 6,4 ms au plus, avant comme après. Processeur ralenti quatre fois, médiane de six passages
alternés, avant puis après :

| Geste           | Image médiane | 95 images sur 100 sous | Travail du navigateur |
| --------------- | ------------- | ---------------------- | --------------------- |
| ouvrir la carte | 6 puis 6 ms   | 32,3 puis 24,3 ms      | 1 928 puis 2 025 ms   |
| glisser         | 6 puis 5,9    | 11,5 puis 11,5         | 2 059 puis 1 951      |
| s'éloigner      | 6,1 puis 6,1  | 40,5 puis 45,4         | 1 438 puis 1 682      |
| glisser de loin | 5,9 puis 5,9  | 11,5 puis 15,6         | 1 992 puis 2 745      |
| se rapprocher   | 6 puis 6      | 23,3 puis 29,8         | 835 puis 879          |

Le navigateur dessine plus, et l'image courante ne ralentit pas ; les images les plus lentes d'un zoom perdent quelques
millisecondes. Une autre série, sur un ordinateur plus occupé, a été moins bonne pour s'éloigner : image médiane de 6,1 puis
17,1 ms, 95 sur 100 sous 41,9 puis 75. Essayé sans gain sur les images : un calque par portrait, et arrêter au bord du portrait
la variable qui porte le zoom. Une image toute faite par portrait reste possible si un vrai téléphone peine.

## Mesures (C-17)

`playerOpen` (une fiche ouverte depuis le classement) et `playerMap` (« Voir sur la carte »), lues dans les statistiques avec
celles du portrait. Rien de personnel : ni qui regarde, ni qui est regardé.

## Écarté

- **« Attaquer » dans la fiche** : le propriétaire n'en veut pas, une action a un seul endroit.
- **La case exacte dans la fiche** : « Voir sur la carte » y mène.
- **Garder les deux gravures pour les organismes simulés** : un simulé doit avoir l'air aussi complet qu'un joueur
  (ADR 0187, point 6).
- **Relever le plafond du premier chargement** (F-15).

## Conséquences

- Les Récits, les rapports et les listes gardent leur ancien visage jusqu'à la branche 13 (`portrait-recits`).
- La branche 8 (l'onglet Amis) et la branche 9 ouvrent la même fiche et y ajoutent leurs boutons.
- Une place garde la même membrane partout, parce que sa forme se calcule sur son numéro (ADR 0191).
