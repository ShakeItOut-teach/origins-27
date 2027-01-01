# Charte v3 : dessiner le monde

Annexe de `docs/identite/charte.md` (ADR 0212) : la gravure, les pictogrammes, les figures, les coffres. Un « § » et un « G-xx » renvoient à `charte.md`, à lire d'abord ; en cas de doute, la règle numérotée
tranche.

## Les règles de dessin

Cette page dit comment on dessine **le monde** : la cellule, ses organites, la carte, les APEX,
les cellules filles, les coffres. L'interface autour (barres, boutons, fiches) suit les parties 3 à 6.

**Tout dessin du monde est une gravure**, les figures des APEX comprises : faites avec Gemini, elles
sont redevenues des gravures au choix du propriétaire (ADR 0065, « Les figures »). **Dans la v3, le monde
est fait des gravures du propriétaire** : des images au trait d'encre, fond retiré, posées sur la
nuit ou sur la lame (les organites, les APEX, puis la carte, les héros et les coffres, lot après
lot). **La cellule, elle, est dessinée par le jeu**, en direct.

**Ce que le code dessine** (la cellule, les icônes gravées par `engrave.ts`, les cellules filles,
les planches d'APEX du film, et le coffre champignon)
suit les règles de dessin qui suivent. Elles ne touchent jamais l'interface (parties 3 à 6), et
la planche noire autour des dessins est un reste de l'Atlas, écart compté jusqu'au lot qui refait
chaque vue. Le coffre champignon reste la scène des coffres de récompense et du cadeau d'alliance
(ADR 0139) : sa planche noire est un écart voulu, que la charte garde. La cellule vit sur la lame (§ 6, ADR 0151), la carte
est la goutte, puis l'océan vu d'en haut (§ 6, ADR 0169). Dans l'ordre où le code dessine :

1. **Le trait d'ombre** : la forme en encre, décalée de 2 px vers le bas à droite.
2. **Le papier** : la forme remplie couleur papier, qui cache ce qui est derrière.
3. **Le lavis** : une seule teinte, floue, décalée de 3 à 4 px, opacité 0,4 à 0,6. Il déborde
   un peu, comme sur une gravure coloriée à la main.
4. **Les hachures** : des traits parallèles de 0,9 px, espacés de 5 à 7 px, plus serrés vers
   le bas de la forme ; croisés dans l'ombre la plus forte.
5. **Le pointillé et les écailles** : pour la matière (peau), plus serrés vers le bord. Le
   cytoplasme de la cellule est fait de vésicules, de petites bulles vides au trait (ADR 0095).
6. **Le contour** : 2,2 à 2,6 px pour le premier plan, 1,7 à 1,9 px pour l'arrière-plan.

Les parties à l'arrière-plan (membres du fond) sont entièrement hachurées et lavées de vert-de-gris.

Un pictogramme gravé posé sur la planche noire s'inverse : trait couleur d'os, pas de hachures
pleines, du pointillé, et un lavis très léger des teintes éclaircies de la planche (`--plate-*`).

**Le relief** (gardé par le propriétaire, ADR 0212), un reste de l'Atlas qui
ne vaut que sur la planche noire, jusqu'à son lot. Là, tout a du volume, comme une gravure éclairée de côté :

- **La lumière vient d'en haut à gauche**, partout et toujours.
- **Une ombre portée** : la même forme, en noir, décalée vers le bas à droite, sous chaque
  corps (la cellule, un organite, un organisme, un lieu, un médaillon). Jeton `--relief`
  pour les éléments de l'interface.
- **Un reflet** du côté de la lumière : un trait clair et épais, couleur d'os.
- **Des hachures** du côté de l'ombre, plus longues au plus sombre. Jamais de dégradé.
- **Un premier plan** : deux ou trois grandes taches très pâles qui passent devant, pour la
  profondeur.

Le relief ne vaut que sur la planche noire. Dans l'interface, il n'y a qu'une ombre, `--float`,
sous ce qui flotte (§ 5).

**Le monde garde ses teintes de planche** : `--plate` (la planche noire), `--bone` (le trait d'os),
les teintes éclaircies `--plate-prussian`, `--plate-madder`, `--plate-gamboge`,
`--plate-verdigris`, `--plate-moss`, lues par PixiJS dans `packages/client/src/cell/plate.ts`, et
le nuancier de la cellule (`--pigment-*`, ADR 0075). Elles ne servent qu'aux dessins que le code
fait (cette page), jamais à l'interface.

## Les cellules filles et l'APEX en unité

**Les cellules filles** (ADR 0107) : une silhouette gravée par cellule fille, fidèle à son modèle
vivant, tête vers la droite. Son lavis dit son rôle, une teinte par rôle, prise dans
`ui/Glyph.css` : `--glyph-madder` pour qui frappe, `--glyph-prussian` pour qui défend,
`--glyph-verdigris` pour qui file, `--glyph-gamboge` pour qui porte, `--glyph-soft` pour qui fait
les deux. Sur un panneau, ces teintes renvoient aux couleurs v3 (§ 3) ; sur la planche noire, aux
teintes éclaircies `--plate-*`. Ses cils, son fouet, ses pattes ou sa queue sont des morceaux à part, qui battent quand elle
est vivante (au Centrosome, au plus 12 choses à la fois). Un morceau qui bouge garde la teinte de
son lavis, mais pas son flou, et la cellule fille qui nage aussi : jamais une forme floutée qui
bouge (G-54). À 24 px, ce flou fait un demi-point.

**L'APEX en unité de combat** (propriétaire, ADR 0116) :
au tournoi, l'APEX qui combat parmi ses cellules filles se montre par **sa gravure**, la même que
sa planche, recadrée sur l'animal et réduite à la taille d'une cellule fille (32, 24 ou 20 px),
tête à droite comme elles (`ui/ApexUnitIcon.tsx`). Elle bouge comme elles, selon sa posture. Les
cellules filles de son armée se montrent alors **deux fois plus petites** : 16, 12 ou 10 px, leur
rang à côté d'elles, jamais dessus. C'est la seule icône qui n'est pas gravée par `engrave.ts`
(écart voulu à G-01, G-04, G-05 et G-06). Sur la planche noire, sa gravure est cernée d'un trait net
couleur d'os, sans flou (propriétaire, ADR 0116).

## Les organites

**Les organites sur la lame** (ADR 0134) : une gravure par organite, faite par le propriétaire
avec Gemini et ChatGPT, dans le style d'atlas de cette page, sur fond blanc. Le fond blanc est
rendu transparent et l'image est écrite en WebP, réduite à 192 points (de 9 à 16 Ko chacune),
dans `packages/client/public/organites/organite-<id>.webp` (chemin dans
`src/game/slideGravure.ts`). Les originaux sont hors du dépôt, dans `refonte-ux\gravures\`, avec
l'outil de nettoyage (`refonte-ux\gravures\nettoyer-lot.cjs`). Ce sont, avec l'APEX en unité, les
seules icônes qui ne sont pas gravées par `engrave.ts`, et seulement sur la lame et dans la rangée sous
elle, la file et le prochain pas (ADR 0179 ; écart voulu à G-01, G-04 et G-05).

**Un pictogramme dit ce que fait la chose**, pour qu'on le retienne (demande du propriétaire,
26/11/2026). Il ne montre pas l'organite tel qu'il est, mais son rôle. Les douze organites du jeu et trois anciens
(ADR 0104 et 0197), avec leur nom en mots simples ; le mode science change certains noms (Centrosome,
Réticulum lisse, Réticulum rugueux…), jamais le dessin. L'Emballeur, l'Estomac et les Jonctions ne sont plus dans le
jeu (ADR 0135 et 0201) ; leur dessin reste ici, personne d'autre ne le prend (G-04) :

| Organite    | Ce qu'il fait                                                       | Son pictogramme                                             |
| ----------- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| Noyau       | commande la cellule, aucun ne le dépasse                            | le noyau et son nucléole, couronnés                         |
| Centrale    | fabrique du sucre                                                   | une mitochondrie, ses crêtes, l'hexagone du sucre au milieu |
| Réserve     | garde le sucre et les briques                                       | un bocal, son niveau, deux briques au fond                  |
| Cils        | font nager plus vite                                                | une cellule lancée, ses cils en arrière, son sillage        |
| Fabrique    | fabrique des briques                                                | un atelier au toit en dents de scie, ses briques            |
| Pouponnière | fait naître des cellules filles                                     | une cellule, et sa fille qui s'en détache                   |
| Paroi       | défend                                                              | un bouclier écartelé                                        |
| Emballeur   | rapporte plus des récoltes                                          | un colis ficelé                                             |
| Estomac     | digère les proies en protéines                                      | une cellule qui avale une proie, trois grains dedans        |
| Récepteurs  | donnent des espions                                                 | une antenne plantée dans la membrane, qui capte             |
| Plasmide    | vend les mutations, exprime les évolutions                          | un anneau d'ADN, ses barreaux, et le gène qui mute          |
| Réticulum   | accède aux cellules filles plus puissantes, accélère les évolutions | la loupe sur ses replis                                     |
| Symbiosome  | loge les héros                                                      | la poche où ils logent, et l'hôte qui y nage                |
| Jonctions   | changent de bannière, renforcent les dons                           | deux cellules voisines, les canaux où passent leurs dons    |
| Spliceosome | transforme les cellules filles en plus puissantes                   | une petite cellule, la grande qui en sort, deux chevrons    |

Règles : ces pictogrammes sont gravés comme les icônes des boutons (« Les icônes »), sur la même
grille de 48 points (`packages/client/src/game/glyphsOrganelles.ts`) ; l’hexagone du sucre y est
**le même** signe que celui du compteur (G-09) ; jamais plus de deux idées dans un
pictogramme. Un organite a sa gravure sur la lame et dans la rangée sous elle (la file
et le prochain pas), et son pictogramme, toujours le même, partout ailleurs : tête de sa fiche, fiche
de la file, arbre, refus « Il vous manque » (G-04, ADR 0134 et 0179). Les signes des ressources sont
au trait (`ui/LineIcon.tsx`, par `ui/icons.tsx`), ceux des proies aussi (`ui/icons.tsx`). Les cellules filles sont gravées (ADR 0107).

## Les icônes

**Les icônes des boutons sont au trait** (ADR 0138, qui remplace sur ce point les ADR 0089 et 0090) : les onglets, les boutons de l'en-tête, les repères, la croix des fiches, les signes des
ressources. Elles sont dessinées une fois, dans `packages/client/src/ui/LineIcon.tsx` (G-08).
Trois étoiles y ont trois rôles, que le nombre de leurs branches sépare (G-04) : quatre pour l'étoile
d'un héros, cinq pour la puissance, six pour la note de « Votre avis » (ADR 0164).
Le crayon (`edit`, ADR 0229) a un seul sens : modifier un texte à soi. Bâtir reste le marteau. Les
icônes gravées par `packages/client/src/game/engrave.ts` restent, jusqu'au lot qui refait leur
écran, sur les signes du Centrosome, la grille des gènes,
l'arbre des évolutions et les marques d'allié et d'ennemi (écart compté dans G-01). Gravées, elles
gardent les mesures de leur grille de 48 points :

| Règle         | Sur une planche  | Sur une icône (grille de 48)                             |
| ------------- | ---------------- | -------------------------------------------------------- |
| Trait d'ombre | décalé de 2 px   | décalé de 1,3 à droite, 1,4 vers le bas                  |
| Lavis         | décalé de 3 à 4  | décalé de 2,2 et 2,5, flou de 1,1                        |
| Hachures      | 0,9 px, 5 à 7 px | 0,75, espacées de 2,7 en haut à 1,45 en bas              |
| Contour       | 2,2 à 2,6 px     | 2,3 au premier plan, 0,8 à 2,2 pour une forme secondaire |

Le nom d'un bouton sans texte est toujours dit aux lecteurs d'écran (G-58) ; un appui long le
montre dans l'en-tête, les repères et les pages en icônes (ADR 0089, 0172). Sur la goutte et l'océan, un bouton est une case de 48 px (`--touch`) ; un nombre
(« 17 », « 4/4 ») se lit dans une pastille au coin.

## Les coffres

**Le coffre est un champignon** (demande du propriétaire, 26/11/2026 ; gardé pour les coffres de
récompense et le cadeau d'alliance par l'ADR 0139, les coffres de héros ayant leur propre écran), gravé avec le relief de
la planche noire : chapeau d'amanite tacheté, lavis de la teinte du coffre (vert-de-gris,
gomme-gutte, garance), hachures et bord ombré à droite, reflet couleur d'os à gauche, pied
annelé sur une motte hachurée, ombre portée. Fermé, un voile cache les lamelles et le champignon
respire. Touché, il vibre, puis le chapeau se soulève, le voile tombe, une gerbe de spores (grains
couleur d'os cernés d'encre) s'échappe des lamelles et les gains en sortent (ADR 0166). Sans animation si le joueur l'a demandé
(`packages/client/src/ui/SporeChest.tsx`).

**Le coffre d'un héros est une capsule d'œufs** (ADR 0166). Touchée, elle vibre puis s'ouvre. Un héros
entier en sort en **carte** : gravure nette, cadre et bande pleine à la teinte de sa rareté, « Héros
débloqué ». Des essences n'en font jamais une : elles sortent dans une **goutte d'eau** ronde, le
héros au fond : net s'il est débloqué, noir et flou sinon, le cadenas près de son nom. Un héros
débloqué a sa **fête, une éclosion** : le plancton gravé (diatomées, radiolaires, larves, œufs,
méduses, `cell/plankton.ts`) jaillit de la capsule et se range en couronne autour de la carte. Plus le
héros est rare, plus la couronne a de rangs et la fête de temps ; le Mythique rassemble d'abord le
plancton de tout l'écran, et la bête passe derrière sa carte. Jamais de confettis de papier, de
rayons ni d'éclat.

## Les figures

**Les figures gravées des pages** (ADR 0064). La page « Votre espèce » montre deux figures sur
de petites planches noires : l'ancêtre (une bactérie) et la lignée (une cellule à noyau), avec
leur légende « Fig. 1. — », « Fig. 2. — ». Ce sont des gravures faites avec ChatGPT ; les
originaux sont hors du dépôt, dans `media\charte-chatgpt\`. Avant d'entrer dans le jeu, une
figure est nettoyée : fond retiré, liserés de couleur effacés sur le bord, recadrée, 400 × 400
points en WebP, dans `packages/client/public/figures/`. Elle n'est chargée qu'à l'ouverture de
sa page, jamais au premier chargement (règle F-15). La cellule du jeu, elle, reste toujours
dessinée en direct : une image ne la remplace jamais (propriétaire, ADR 0151).

**Une planche d'APEX** porte toujours : un numéro (« Pl. I »), le nom en titre, le
nom latin en italique, la figure principale, et les faits réels (époque, âge, longueur). La
barre d'échelle n'est plus exigée : la longueur est écrite dans les faits (ADR 0113). L'animal
est montré de profil, tête à gauche, **dans une posture qui dit son rôle** : le prédateur
attaque, le cuirassé fait front, le géant domine.

**Les figures des APEX sont des gravures faites avec Gemini** (ADR 0065, choix du propriétaire
du 05/12/2026, après les images peintes de l'ADR 0059). Une image par lignée (texte de départ
et messages dans l'ADR) : une gravure d'atlas du XIXe siècle, trait d'encre, hachures,
pointillé, un lavis d'aquarelle passé d'une seule teinte ; l'animal seul, en entier, tête à
gauche, de profil (le ptéranodon, en vol, est vu de dessous), dans la posture de son rôle, sur un fond blanc pur, sans décor ni texte. Le
fond est retiré, toutes les couleurs sont ramenées à la même force (« passé »), l'animal est
centré sur une figure de 1200 × 760 points, en WebP, dans `packages/client/public/apex/`. Les
originaux sont hors du dépôt, dans `media\charte-gemini\`, avec l'outil de nettoyage
(`identite-directions\gravures-apex.html`). Le médaillon d'un héros charge une vignette de 120 points
(`public/heros/medaillon/`, `scripts/make-small-gravures.cjs`), sa planche la grande gravure.

Un héros obtenu et en place bouge sur sa planche (propriétaire, 01/01/2027) : une image animée tirée de
son GIF, calée sur la gravure fixe, fond retiré, en aller-retour, 600 Ko au plus, dans
`public/heros/anime/`. Elle se charge quand on la voit, prend la place de la gravure une fois prête, et
s'arrête sous une fiche ou hors de l'écran. Un héros sans GIF, pas en place ou pas obtenu reste fixe, comme
avec « réduire les animations ». La liste est `MOVING_HEROES` (`src/game/heroView.ts`) ; l'outil et les
GIF sont hors du dépôt, dans `capture/heros-animes/`.

## Produire un dessin

**Comment produire un dessin :**

- Les outils sont dans `scripts/identite/` : `gravure.cjs` (courbes, hachures, pointillé,
  écailles, crêtes) et `anatomie.cjs` (forme gravée, doigt griffu, œil, ombre au sol).
- Une lignée d'APEX = un fichier dans `scripts/identite/lignees/`, qui décrit l'animal par des points.
- `node scripts/make-plates.cjs` écrit les figures dans `packages/client/public/planches/`.
- `node scripts/make-icons.cjs` écrit les icônes dans `packages/client/public/icons/`.
- Dans le jeu, la cellule est dessinée par `packages/client/src/cell/draw.ts`, avec les mêmes
  règles.

Si une image peinte est voulue (ce que le code ne sait pas faire), on écrit d'abord un cahier
des charges à partir de cette page, et on demande l'accord du propriétaire : c'est une
ressource peut-être payante.
