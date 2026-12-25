# ADR 0187 — La photo de profil : la cellule habitée

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce
qui est marqué « lecture » ou « choix de Claude ». Branche `amis-et-photo`. Conception complète :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Construit et complète l'**ADR 0115** (décisions 2 et 3 : le contour et l'icône de l'APEX, l'icône de profil), jamais
construites. Suit l'**ADR 0111** (un monde, sa clôture) et l'**ADR 0183** (« Ma partie » se charge à son ouverture). Change ce que
les autres voient d'un joueur (règle B-18). Les onglets sont ceux de l'ADR 0186.

## Contexte

Le propriétaire a écrit, le 24/12/2026 :

> « Un chantier, la personnalisation possible de la photo de profile qui sera possible de voir lorsqu'on touchera ma
> cellule depuis l'océan ou dans les classements il faut qu'on prépare la personnalisation »

Des planches lui ont été envoyées, avec cinq questions et cinq conseils :

1. « Quel portrait : A, B ou C ? » Conseil : C, « La cellule habitée ».
2. « Peut-on montrer un héros qu'on a trouvé, sans son niveau ? » Conseil : oui.
3. « Un contour « cuirasse » à gagner en repoussant 10 attaques ? » Conseil : oui.
4. « Une figure gagnée reste-t-elle à vous aux saisons suivantes ? » Conseil : oui.
5. « Toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte », sans bouton Attaquer ? » Conseil : oui.

Il a répondu, en même temps qu'à d'autres sujets :

> « Vraies moyennes, toute la page devient l'eau, oui au reste »

Les deux premiers morceaux répondent à d'autres sujets (ADR 0177, « Ses réponses »). **Lecture** : « oui au reste » accepte
les cinq conseils.

Le même soir, à la question « L'animal d'APEX pour toujours, et son contour une seule saison ? », il a répondu :

> « 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0. »

Cette réponse remplace le conseil 4.

Aujourd'hui, un joueur n'a pas de visage : l'océan montre l'une de deux bactéries (`client/src/game/cutTargets.ts:69`), le
classement rien, les Récits un troisième dessin.

## Décision

1. **Le portrait est la cellule du joueur, habitée** : sa membrane, dans sa forme et sa teinte, sert de cadre. Il choisit
   la figure, l'eau et le contour.
2. **La figure** : sa cellule ; un héros trouvé cette saison, sans niveau, ni étoiles, ni rôle ; son APEX de la
   saison juste avant.
3. **Le contour** : membrane ou cils ; « Cuirasse », en repoussant 10 attaques ; les fougères de qui a été APEX
   la saison juste avant.
   **Lecture** : dix attaques dans une même saison, de vrais joueurs comme de simulés, ce que compte déjà le jeu.
4. **L'eau** : la nuit ou l'un des six pigments. La teinte de la membrane se change toujours dans le menu du noyau.
5. **Chaque saison remet tout à zéro** : les héros trouvés, la cuirasse, et le portrait choisi. **Lecture** : la seule
   exception est celle de l'ADR 0115 ; l'APEX d'une saison porte son contour et son animal pendant la saison suivante,
   puis les perd.
6. **On le voit** sur l'icône « Ma partie », dans l'océan, les classements et la fiche d'un joueur ; puis dans les Récits et
   les rapports. Toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte », sans bouton d'attaque.
7. **Trois mots de listes fermées, dans la partie**, à côté du pigment : ils repartent à zéro avec elle, sans rien de plus.
   L'ordre `choosePortrait` les change ; le moteur, chez le serveur, vérifie que c'est gagné. Dans une vitrine, un mot
   inconnu donne la cellule, jamais une erreur. Le titre d'APEX de la saison juste avant est lu dans `planches` à la
   naissance de la partie, et relu quand une partie sans titre rejoint un compte.
8. **Un organisme simulé** a sa membrane et son noyau, aussi complets.

**Choix de Claude**, en plus : ouvert dès le palier 0 ; la cuirasse, et la façon de gagner un APEX, attendent leur palier
(F-03), mais le titre déjà gagné la saison d'avant se porte et se voit dès le palier 0 (ADR 0115) ;
sans choix, on voit sa cellule, ou l'APEX de la saison passée (ADR 0115) ; un héros pas encore trouvé est noir et
très flou, une lignée d'APEX pas gagnée reste cachée.

## Contradiction tranchée

« un contour + l'icone de notre APEX pour la saison prochaine » (ADR 0115) face à « oui au reste », qui répondait à « Une figure
gagnée reste-t-elle à vous aux saisons suivantes ? ». Sa réponse 12 tranche : rien ne reste, sauf la saison suivante de
l'ADR 0115.

## Écarté

- **Une vraie photo** : il faudrait contrôler chaque image, protéger des visages, et l'eau gravée du jeu casserait.
- **Une table de portraits par compte**, avec la liste de ce qui a été gagné : utile seulement si quelque chose restait d'une
  saison à l'autre. Sa réponse 12 l'enlève, avec un chemin du serveur et des écritures à chaque visite.
- **Croire l'appareil** sur ce qui est gagné : le serveur fait foi (B-01).
- **Cacher les héros trouvés** : le portrait dit qu'un héros a été trouvé, ce que l'espionnage tait. C'est le joueur qui
  choisit de le montrer.

## Conséquences

- Un ordre `choosePortrait`, une version de plus de la partie (le numéro libre suivant, 39 au moment où ceci est
  écrit), trois mots dans la vitrine (environ 60 octets), la place du joueur
  dans une ligne de classement. Ni table, ni chemin nouveau ; une migration, qui recrée `transferer` avec la
  même signature pour relire le titre d'APEX dans le compte d'arrivée.
- Le titre d'APEX attend le passage à la saison suivante, qui n'est pas construit, et une relance qui garde `planches`. Rien de cela n'est écrit par cette branche.
- Un site ouvert pendant la mise en ligne ignore les portraits (`core/src/crowd.ts`, `readCard`).
- De petites têtes de héros et d'APEX sont à fabriquer, chargées à la demande : le premier chargement ne grandit pas.
