# ADR 0191 — « Ma partie » en onglets, et le dessin de la photo de profil

Date : 2026-12-25 · État : acceptée pour ce qui vient des ADR 0186 et 0187 et des planches qu'il a
acceptées ; ce qui est marqué « Choix de Claude » est à confirmer par le propriétaire. Branche
`profil-onglets`, ligne 3 du tableau de la partie 12 de
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Construit l'écran que l'**ADR 0187** attendait (ses données existent) et les onglets de l'**ADR 0186**.
Étend l'**ADR 0183** : « Ma partie » se charge à son ouverture, chacun de ses onglets aussi.

## Contexte

Le propriétaire a demandé « la personnalisation possible de la photo de profile », et accepté la planche C,
« La cellule habitée » (« oui au reste », ADR 0187). Deux points de la planche ne valent plus : un
héros pas encore trouvé est noir et très flou, sous un cadenas, comme dans la collection ; et une
figure gagnée ne reste pas (« Chaque saison remet ça a 0. »).

« Ma partie » était un seul menu. Le portrait pouvait déjà se choisir chez le serveur, mais aucun
écran ne l'envoyait ni ne le dessinait.

## Décision

1. **Deux onglets, « Profil » puis « Réglages ».** La fiche s'ouvre sur Profil. Réglages reprend tout
   l'ancien menu, dans le même ordre. « Amis » n'apparaît pas tant qu'il n'existe pas (F-03). Dans un
   écran des Réglages, son titre remplace « Ma partie » et les onglets s'effacent ; « Retour » les
   ramène. Une fois ouvert, Réglages reste monté : une adresse à moitié tapée survit à un tour au Profil.
2. **Saison close** : la fiche n'a que les Réglages, sans onglets. La partie est figée, un choix y serait
   refusé.
3. **Le portrait** est un dessin du code (`ui/Portrait.tsx`), sauf les têtes : la membrane du joueur, sa
   figure, son eau, son contour. La forme de la membrane se calcule sur sa place dans l'océan
   (`cell/portraitShape.ts`), une forme par place ; sa couleur est la teinte de sa cellule. **Choix de
   Claude** : la place, que les autres reçoivent déjà avec sa vitrine ; ils verront donc la même forme
   que lui sans un octet de plus.
4. **Un toucher prend.** L'aperçu, l'icône et la case changent aussitôt. L'ordre porte les trois mots ;
   toucher ce qu'on porte déjà n'envoie rien.
5. **Un cadenas ne grise rien et n'envoie rien** : une phrase, en bas, dit ce qui manque, puis un lien
   mène où cela se gagne (G-38) : aux coffres pour un héros. **Choix de Claude** : le même lien pour la
   cuirasse, vers la défense, et pour l'APEX et ses fougères, vers la course à l'APEX.
6. **Un refus du serveur se dit au même endroit.** La file des ordres prévient l'écran (`onRefused`,
   `game/orderQueue.ts`) une fois l'état du serveur repris, quand plus aucun ordre n'attend : la phrase se
   lit donc sur ce que le serveur sait. Un choix plus récent remplace le refus d'avant, qui ne se dit plus.
   Refusé la fiche fermée, un choix se dit à sa réouverture. Si rien ne manque, elle dit : « Ce choix n'a pas été gardé. Touchez-le à nouveau. »
   Le moteur dit lui-même ce qui manque (`figureGap`, `outlineGap`, `core/src/portrait.ts`), avec le
   calcul qui refuse (F-01).
7. **Ce qui se montre** (F-03) : la cellule, tous les héros, sept eaux, la membrane et les cils dès le
   début ; la cuirasse avec la défense ; la case « Votre APEX » et les fougères avec la course à l'APEX.
   Ce qui est déjà gagné se montre toujours. Une lignée pas gagnée n'est jamais nommée. Ce qui est à
   soi vient d'abord.
8. **L'icône « Ma partie » devient le portrait**, 40 px dans la même case de 44. Elle garde son icône au
   trait tant qu'il n'est pas chargé, ou s'il ne vient pas : rien ne bouge.
9. **Un signalement d'une sorte inconnue** ne ferme plus l'onglet « Triche » : le site lit un mot et
   affiche « Autre signalement » ; le serveur, lui, refuse toujours une sorte qu'il ne connaît pas
   (partie 9.2 de la spécification).

## Les images

Vingt-trois têtes, taillées par `scripts/make-portrait-heads.cjs` dans les images déjà dans le dépôt, en
240 px pour l'aperçu (239 Ko en tout) et en 124 px pour les cases et l'icône (94 Ko en tout). Une tête ne se
charge que si elle se montre. La silhouette d'un héros pas trouvé reprend le médaillon de la collection.

## Mesures (C-17)

Le serveur compte déjà les portraits changés, chaque figure, eau et contour, et les refus (ADR 0187).
S'ajoutent, sans rien de personnel : `profileOpen`, `settingsOpen`, `portraitLocked` (un cadenas touché) et
`portraitPath` (le lien suivi).

## Écarté

- **Trois onglets avec « Amis » éteint** : un onglet qui ne mène à rien (F-03).
- **Garder l'état du choix dans l'écran jusqu'à la réponse** : le magasin du jeu prévoit déjà l'effet d'un
  ordre et reprend l'état du serveur ; deux mémoires finiraient par se contredire.
- **Une silhouette pour l'APEX pas gagné** : elle dirait la lignée.
- **Reprendre la forme de la cellule de la lame** : elle est la même pour tous et bouge.
- **Garder la même place à la phrase et à la grille** : à 320 px, la grille perdrait une rangée. La phrase
  tient en bas, et la case touchée remonte au-dessus d'elle.

## Conséquences

- Le premier chargement ne reçoit que le bouton, les mots et les noms des mesures. L'écran, le dessin
  et les têtes viennent à la demande ; `firstLoad.test.ts` le garde. Les deux onglets se préparent avec la fiche,
  quatre secondes après l'ouverture du jeu : sans réseau ensuite, « Ma partie » s'ouvre encore (ADR 0183).
  « Nouveautés » vient avec Réglages. Mesuré : 372,5 Ko de code contre 371,6 avant
  (plafond 375), 18,6 Ko de styles contre 18,4 (plafond 20).
- Le dessin sert tel quel aux branches 4 et 13 : il ne reçoit que des mots, une teinte et une place.
- Un déménagement (`migrate`) ne doit pas changer la place `slot` d'un joueur, sinon sa membrane change :
  aujourd'hui il ne change que sa case.
