# ADR 0059 — Les décisions du propriétaire : des images peintes pour les APEX

Date : 2026-12-04 · État : acceptée (demande du propriétaire du 03/12/2026, accord du 04/12/2026)

## Contexte

La charte Atlas (`docs/identite/charte.md`, section 7) dit : « Tout dessin est une gravure. »
Les figures des neuf lignées d'APEX étaient des gravures dessinées par le code
(`scripts/make-plates.cjs`, `packages/client/public/planches/`). La même section prévoyait le
cas d'une image peinte : écrire d'abord un cahier des charges, puis demander l'accord du
propriétaire, parce que la ressource peut être payante.

Cet ADR garde les mots du propriétaire tels qu'il les a écrits, fautes comprises. Ce qui n'est
pas entre guillemets n'est pas de lui.

## 1. La demande

Le 03/12/2026, il a écrit : « Je trouve que les images des APEX sont horribles. Peux tu me
créer des images de dinosaures qui vont avec le theme, sans etre des images codées, juste de la
création d'images de dinosaures à utiliser ensuite pour notre jeu. »

- Décision : les figures des APEX ne sont plus des gravures dessinées par le code.

## 2. Comment les images ont été faites

Nous ne savons pas produire une image peinte nous-mêmes. Nous lui avons écrit une consigne par
animal. Le propriétaire s'est connecté à Gemini, avec son propre compte, dans le navigateur de
la session, et a écrit : « Fais lui les demandes pour avoir ce qu'il faut je me suis connecté
sur l'écran de droite ».

- Fait : neuf images ont été demandées à Gemini, une par lignée, le 03/12/2026. Chaque consigne
  demandait une image fixe, l'animal seul, en entier, de profil, tête à gauche, dans la posture
  de son rôle (section 7 de la charte : le prédateur attaque, le cuirassé fait front, le géant
  domine), sur un fond gris clair uni, sans décor ni texte.
- Fait : les images d'origine sont gardées hors du dépôt, dans
  `C:\Users\thier\Desktop\origins-27\media\apex\`. Deux font 2752 × 1536 points, sept font
  1376 × 768.
- Lecture, à confirmer : nous n'avons pas eu de ressource payante à engager ; les images ont
  été faites avec le compte du propriétaire.

## 3. Les mettre dans le jeu

Question : « Je les mets dans le jeu à la place des dessins actuels ? » Réponse : « Oui,
mets-les », l'un des deux boutons que nous lui proposions (l'autre était « Pas encore »).

- Décision : les neuf images remplacent les gravures partout où une lignée d'APEX se montre
  dans le jeu : la fiche de l'APEX, la planche du Muséum, l'écran de fermeture de la saison.
- Fait : le fond gris est retiré, l'animal est centré sur une figure de 1200 × 760 points
  (le cadre de `.fossil-figure`), et l'image est enregistrée en WebP, de 36 à 79 Ko, dans
  `packages/client/public/apex/<lignée>.webp`. Un seul endroit donne le chemin :
  `packages/client/src/game/apexFigure.ts`, et un test vérifie que chaque lignée a son image.
- La charte (section 7) dit désormais que les figures des APEX sont peintes, par exception, et
  renvoie à cet ADR.

## 4. Ce qui reste comme avant

- **Proposition, pas de lui** : les gravures (`public/planches/*.svg`) restent dans le dépôt.
  La page de présentation (`scripts/make-presentation.cjs`) et la vidéo s'en servent encore.
  Les passer aux images peintes serait une autre tâche.
- Tout le reste du jeu reste gravé : la cellule, les cartes, les pictogrammes, le coffre.

## Conséquences

- Une nouvelle lignée d'APEX demande une image peinte du même style, faite de la même façon
  (section 2), avant d'apparaître dans le jeu ; le test de `apexFigure.ts` l'exige.
- Les images pèsent peu et ne se chargent qu'à l'ouverture d'une fiche (`loading="lazy"`) :
  le premier chargement ne change pas (règle F-15).
