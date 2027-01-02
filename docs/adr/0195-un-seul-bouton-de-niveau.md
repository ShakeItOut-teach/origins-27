# ADR 0195 — Un seul bouton de niveau, à la même place dans tous les bâtiments

Date : 2026-12-25 · État : acceptée (demande et réponses du propriétaire du 25/12/2026) ; ce qui est
marqué « Choix de Claude, à confirmer » est une proposition de notre part, pas de lui.
Remplace l'ADR 0086 (points 1 et 2), l'ADR 0087 (point 4, la place du bouton « Améliorer »), l'ADR
0125 (points 2 et 6 : le bandeau et le tuto qui passait par lui), la lecture « Améliorer est une ligne
calme » de l'ADR 0163, le bas de la fiche dans l'ADR 0188 (point 5 et choix de Claude), le bandeau du
Symbiosome dans l'ADR 0170 (point 2) et la place du bandeau et du « ? » dans l'ADR 0128 (point 3). Le
reste de ces décisions tient : le toucher qui mène à la page, l'armée d'abord, le « ? » et ses gains.

Changé en partie par l'ADR 0285 (01/01/2027) : trop cher, le bouton ne dit plus « Il manque : » ; le prix
reste en corail, l'attente se lit sous le geste et la durée reste affichée.

## Contexte

Trois formes pour un même geste : le bouton collé en bas d'une fiche, une ligne à déplier au
Centrosome, un bandeau à toucher en haut d'une page, qui ouvrait une fiche. Sa demande, mot pour mot :

> « J'ai remarqué un changement dans certains bâtiment on peut toujours directement cliquer sur le
> "lvl up" et sur d'autres il faut cliquer sur un lien puis ... Lvl up. Mettons le bouton lvl up
> toujours au même endroit dans tous les bâtiments et sans lien en plus à cliquer. Mon plus gros
> problème reste encore le centrosome. »

Des planches lui ont été montrées le 25/12/2026, dont celle du bouton de niveau dans la Mitochondrie,
le Centrosome et le Réticulum. Sa réponse sur ce bouton, au point 27, mot pour mot :

> « 27 ok »

## Décision

1. **Un seul bouton de niveau** (`ui/LevelButton.tsx`), dans la tête du bâtiment, juste sous son nom et
   son niveau : le geste à gauche, le prix et la durée à droite, dans le bouton. Il a la même forme et
   la même place dans toutes les fiches, au Centrosome et en haut des pages. Un toucher donne l'ordre.
2. **La tête d'une page est celle d'une fiche** (`ui/BuildingHead.tsx`, `ui/LevelHead.tsx`) : le rond,
   le nom, le niveau, le « ? », le bouton. Elle remplace le bandeau, qui ouvrait une fiche.
3. **Le bouton garde sa place dans tous ses états** (`levelView`, `game/levelButton.ts`) :

   | État                      | Ce que montre le bouton                                                                                 |
   | ------------------------- | ------------------------------------------------------------------------------------------------------- |
   | Possible                  | « Améliorer » ou « Construire », le prix, la durée                                                      |
   | Trop cher                 | Éteint : « Il manque : », le prix en corail, ce qui manque et le temps d'attente à la place de la durée |
   | Un autre chantier         | « Mettre en file », le prix, la durée                                                                   |
   | File pleine               | Éteint ; dessous, « La file est pleine »                                                                |
   | En chantier               | Une jauge or : « Vers le niveau 17 », le temps qui reste, l'heure de fin                                |
   | Noyau trop bas            | Pointillé : « Améliorer », un cadenas, « Noyau 17 d'abord » ; un toucher ouvre le Noyau                 |
   | Des organites manquent    | Éteint, avec son prix ; dessous, chacun en lien                                                         |
   | Niveau 20, avant la terre | Pointillé : « Terre ferme d'abord » ; un toucher ouvre la course à l'APEX                               |
   | Plus rien au-dessus       | Une ligne sans bouton : « Niveau maximum », le dernier niveau atteint, ou déjà en file                  |
   | Pas encore débloqué       | Rien (F-03)                                                                                             |

4. **« Au-delà : un long chantier. Aller plus loin »** se lit derrière le « ? » du bâtiment
   (`ui/FurtherNote.tsx`), sous ses gains, partout où la phrase vaut.
5. **« Rechercher » ne passe plus sous les onglets.** La fiche d'une recherche garde son prix et son
   bouton collés en bas d'elle-même ; sur un téléphone court (640 px de haut au plus), elle se resserre
   pour laisser voir le bouton de niveau au-dessus. Ce qui l'éteint se lit au-dessus de son prix.

## Choix de Claude, à confirmer

- **En chantier, le niveau d'après se met en file juste sous la jauge**, sous « Annuler » et
  « Accélérer ». La planche ne montrait que la jauge.
- **Sur une page, on reste où l'on est après le toucher** ; une fiche se ferme, comme avant. Le second
  toucher d'un double toucher ne compte pas : il aurait mis un niveau de plus en file.
- **Un grand prix s'abrège** dans le bouton (« 71,3k ») ; le lecteur d'écran le dit en entier.
- **Un seul « ? » par écran** (G-60) : aux Coffres, au Réticulum et au Plasmide, celui du bâtiment
  prend la place de celui de la page ; il commence par ses gains et nomme aussi les icônes de la page.
- **Au clavier ouvert, sur un écran court** (700 px de haut au plus), le bouton de niveau du Centrosome
  se replie : les totaux et la faim restent au-dessus du nombre qu'on tape. Il revient ensuite.
  L'ADR 0196 le replie sur tous les téléphones, clavier ouvert.
- **Au clavier ouvert, entre 480 et 560 px de haut**, la tête du Centrosome et les totaux se resserrent
  en plus : moins de marge au-dessus et au-dessous de la tête, une ligne de totaux plus basse, et la
  liste cachée derrière. À 320 × 568 et à 375 × 553, le panneau tient ainsi entier entre la tête et le
  clavier. Tout reprend sa taille quand le clavier se ferme. L'ADR 0196 déplace ensuite les totaux
  derrière le « ? » ; la tête, elle, se resserre toujours.
- **Au Centrosome, « Accélérer », « Annuler » et la file du bâtiment passent en haut de la liste**,
  sous le bouton : ils étaient après les cases.
- **Une explication longue ne tient pas dans le bouton** (la chasse, l'entretien, la Vacuole trop
  petite) : elle reste écrite dessous, avec son lien.
- **Les coffres qui attendent gardent la priorité** au Symbiosome (ADR 0177) : sur un téléphone de
  568 px de haut, la page s'ouvre sur eux, et le bouton de niveau est au-dessus.
- **Une tête qui s'allonge sur un petit téléphone** (un chantier, le niveau 20) pousse l'arbre du
  Réticulum : à 320 × 568, la recherche se voit alors en défilant, au-dessus des onglets.

## Mesure (C-17)

- `levelFromPage` : un niveau lancé depuis la page d'un bâtiment.
- `arrivalBand` et `upgradeShown` ne sont plus envoyés ; leurs noms restent dans la liste (C-16).

## Conséquences

- « Un chantier à la fois : le suivant peut commencer dans… » (`queue.one`) est retirée : la file s'ouvre
  au palier 1, avec les premières constructions. La rendre au palier 4, que l'ADR 0161 dit possible en
  deux lignes de `packages/data`, demanderait de remettre cette phrase.
- `SheetAction`, `SheetOffer`, `SheetRefusal`, `TopRankNote`, `UpgradeLine` et `ArrivalBand` sont
  retirés, avec leurs textes et leurs styles (C-04).
- Le tuto de la défense va de la Paroi à son bouton de niveau, sans étape entre les deux.
- La charte (§ 6, § 7, G-07, G-13) décrit ce bouton.

## Ce qu'on vérifie

- `packages/client/src/game/levelButton.test.ts` : chaque état, au prix et au temps du moteur.
- `packages/client/src/ui/LevelButton.test.ts` et `ui/LevelNotes.test.ts` : ce que dit chaque état, le
  double toucher, les chemins.
- `packages/client/src/ui/BuildingHead.test.ts` : la page, le geste compté, le focus, un seul « ? ».
- `scripts/essais/bouton-de-niveau.cjs`, au navigateur, à 320 × 568, 375 × 812 et 1280 × 800 : la même
  place dans les douze bâtiments, rien qui dépasse ni ne couvre.
