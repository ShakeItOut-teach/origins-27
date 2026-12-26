# ADR 0059 — Les décisions du propriétaire : des images peintes pour les APEX

Date : 2026-12-04 · État : acceptée (demande du propriétaire du 03/12/2026, accord du 04/12/2026)

Remplacé en partie par l'ADR 0065 (05/12/2026) : la partie 3, des images peintes dans le jeu,
laisse la place à des gravures.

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

Nous ne savons pas produire une image peinte nous-mêmes. Nous avons écrit au propriétaire une
consigne à donner à un outil d'images, pour chaque animal. Le propriétaire s'est connecté à
Gemini, avec son propre compte, dans le navigateur de la session, et a écrit : « Fais lui les
demandes pour avoir ce qu'il faut je me suis connecté sur l'écran de droite ».

- Fait : nous avons demandé neuf images à Gemini, une par lignée, dans la nuit du 03 au
  04/12/2026. Les neuf consignes sont recopiées mot pour mot en annexe.
- Fait : les images obtenues montrent chacune un seul animal, en entier, tête à gauche, sur un
  fond gris clair uni, sans décor ni texte. Huit sont de profil ; le ptéranodon est en vol, vu
  de trois quarts.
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
- Les images se chargent quand le jeu les montre : la fiche de l'APEX, le Muséum, ou l'écran
  de fermeture, qui s'affiche dès l'arrivée quand la saison est close. Elles viennent de
  `public/` et n'entrent pas dans le budget de la règle F-15 (code et styles).

## Annexe — les neuf consignes envoyées à Gemini

Recopiées mot pour mot, dans l'ordre d'envoi, dans une seule conversation Gemini. Ce sont nos
mots, pas ceux du propriétaire.

1. `tyrannosaur` : « Crée une IMAGE FIXE (pas une vidéo, pas une animation), au format paysage, en très haute définition : illustration naturaliste très détaillée d'un seul Tyrannosaurus rex, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE de l'image, en posture d'attaque, gueule grande ouverte, une patte en avant. L'animal remplit presque toute la largeur de l'image. Fond gris clair parfaitement uni, sans décor, sans sol, sans ombre portée, sans texte, sans autre animal. »
2. `dromaeosaur` : « Parfait. Même style exactement, même cadrage, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Deinonychus antirrhopus, couvert de plumes (bras emplumés, queue raide), en entier, vu exactement de profil, tête tournée vers la GAUCHE, en plein bond d'attaque, griffes en faucille des pattes arrière levées. L'animal remplit presque toute la largeur. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
3. `brachiosaur` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Brachiosaurus altithorax, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE, debout, long cou dressé très haut, pattes avant plus longues que les pattes arrière, imposant et calme. L'animal tient entièrement dans l'image et la remplit au mieux. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
4. `triceratops` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Triceratops horridus, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE, qui fait front : tête baissée, les trois cornes pointées en avant, collerette bien visible, pattes ancrées. L'animal remplit presque toute la largeur. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
5. `ankylosaur` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Ankylosaurus magniventris, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE, qui fait front : corps bas et large, dos couvert de plaques osseuses et de pointes, massue osseuse au bout de la queue levée. L'animal remplit presque toute la largeur. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
6. `stegosaur` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Stegosaurus stenops, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE, deux rangées de grandes plaques dressées sur le dos, queue à quatre longues pointes levée pour se défendre. L'animal remplit presque toute la largeur. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
7. `parasaurolophus` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Parasaurolophus walkeri, en entier de la tête au bout de la queue, vu exactement de profil, tête tournée vers la GAUCHE, debout sur ses pattes arrière, tête haute, longue crête tubulaire courbée vers l'arrière bien visible. L'animal remplit presque toute la largeur. Sans décor, sans sol, sans ombre, sans texte, sans autre animal. »
8. `pterosaur` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Pteranodon longiceps, en vol, ailes membraneuses grandes ouvertes, vu de profil légèrement de dessous, tête tournée vers la GAUCHE, long bec sans dents et crête pointue vers l'arrière. Les deux ailes tiennent entièrement dans l'image. Sans décor, sans ciel, sans ombre, sans texte, sans autre animal. »
9. `earlyBird` : « Même style, même fond gris clair uni, nouvelle IMAGE FIXE séparée : un seul Archaeopteryx lithographica, en entier, vu exactement de profil, tête tournée vers la GAUCHE, posé sur ses pattes, ailes à demi ouvertes, trois doigts griffus au bord des ailes, mâchoires avec de petites dents, longue queue osseuse garnie de plumes de chaque côté. L'animal remplit presque toute la largeur. Sans décor, sans branche, sans sol, sans ombre, sans texte, sans autre animal. »
