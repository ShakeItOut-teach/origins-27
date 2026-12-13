# ADR 0098 — Les décisions du propriétaire : lire et trouver sans chercher

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après une partie)

## Contexte

Le propriétaire a joué et envoyé une liste de remarques, avec une capture de la cellule au
microscope barrée de longs traits droits. Cet ADR garde ses mots tels qu'il les a écrits. Ce qui
n'est pas entre guillemets n'est pas de lui. Ses autres remarques du même jour (le Centrosome,
l'arbre des recherches, la file des chantiers, la goutte, la récolte automatique) ont leurs
propres ADR, écrits avec leur changement.

Ses mots, pour ce qui est tranché ici :

> « Remarques : lisibilité des écritures trop fine. »

> « Ya un bug d'affichage avec la goutte d'après le screen, d'où ça vient ? »

> « On ne voit pas la quantité max de stockage. »

> « Quand on ouvre un coffre l'énergie et les ressources glissent dans. Ltre stock, comme pour
> les clics vers l'ATP. »

> « Quêtes et stock doivent rester en haut, epinglées. »

> « Clicker sur la ressource indique ce qui permet de l'augmenter et ou la trouver. Ça indiqué
> le stock total aussi »

> « En haut à droite il y a le changement de langue, les vrais mots, et les quêtes. On passe les
> changements de langue et les vrais mots dans le menus "profil" ou on peut gérer les paramètre
> du compte. Ça doit plus être sur l'écran principal du jeu et doit être spécifiquement
> recherché. »

## Décision

1. **Les longs traits sur la cellule étaient un défaut de dessin, pas de la goutte.** Dans
   PixiJS 8, `moveTo` puis `arc` pose deux fois le premier point de l'arc. Le trait part d'un
   segment de longueur nulle, son épaisseur se calcule en divisant par zéro et ne vaut plus un
   nombre (8 sommets ainsi sur un arc, mesuré avec le code même de PixiJS). Un ordinateur jette
   ce morceau ; beaucoup de téléphones le tirent jusqu'au coin en haut à gauche de la planche.
   Les arcs se tracent désormais point par point (`client/src/cell/arc.ts`), et un test refuse
   tout `.arc(` dans les planches.
2. **Le texte est plus épais et jamais sous 12 px.** Spectral passe de la graisse 400 à 500
   pour le texte et les légendes (le 500 n'était pas chargé : ce qui le demandait retombait sur
   le 400) ; l'échelle des tailles commence à 12 px au lieu de 11. Aucune taille relative ne
   descend sous celle du parent (le « /10 » de l'énergie, à 0,5 em, tombait à 9,5 px), et un
   `<small>` sans taille écrite garde au moins 12 px (`client/src/theme/type.css`). La charte
   (§ 4) le dit.
3. **Sous chaque compteur de ressource, « max … »** dit ce que la réserve peut garder, en bref
   (« max 105k »), sur sa propre petite ligne, pour que la barre tienne sur une rangée de
   téléphone. Dans l'océan, la ligne ne s'affiche pas (la barre y tient sur une ligne, ADR 0091).
4. **Toucher une ressource ouvre sa fiche** : ce qu'on a sur ce que la réserve garde, le gain par
   minute, les organites qui en donnent plus (production ou récolte) et leur niveau, ceux qui
   agrandissent la réserve, et où en trouver. N'y paraît que ce qui est débloqué
   (`client/src/game/resourceFacts.ts`). Les chemins et les organites viennent des données et du
   moteur, et un test les y compare : les lieux de la goutte (sucre, briques), les gisements de
   l'océan (les trois, carcasses comprises), le butin d'un pillage (les trois). Chaque compteur
   est un bouton haut d'un doigt, dans l'océan aussi. « Le stock total » : la quantité qu'on a et le plafond
   de la réserve (lecture confirmée par le propriétaire le 13/12/2026 : « Oui c'est bien ça le
   stock total »).
5. **Le butin d'un coffre vole jusqu'aux compteurs.** Il volait déjà, mais sous le voile sombre
   du coffre : rien ne se voyait, et l'énergie ne volait pas. Quand le joueur referme le coffre ou
   passe au suivant, chaque ressource et l'énergie partent de l'endroit où elles étaient écrites
   (`client/src/game/lootFlight.ts`). Les accélérateurs vont au stock, sans vol. Rien ne vole
   avec « réduire les animations ».
6. **La rangée des rubriques reste épinglée en haut** de la page quand elle défile, sous la barre
   des compteurs (nouvelle couche `--layer-rubrics`). Sur la carte, elle reste posée en bas.
7. **La langue et les mots du jeu quittent l'écran de jeu** pour la fiche « Ma partie », ouverte
   par le bouton du profil : « Langue : français » (avec, dessous, « Switch to English ») et
   « Les mots du jeu ». La bouée d'aide reste en haut à droite. L'écran de fin de saison, qui n'a
   pas la barre de jeu, garde son bouton de langue à côté de « Ma partie », qui offre aussi
   l'entrée « Langue ». La question « Un mot m'échappe » de l'aide mène à « Ma partie ».

## Ce que cela change dans les décisions d'avant

- **ADR 0091, point 1.** La barre des ressources laisse toujours passer le doigt, sauf sur les
  compteurs de ressource eux-mêmes, qui ouvrent leur fiche. Dans l'océan aussi : un toucher sur
  un compteur ouvre sa fiche au lieu d'atteindre la case dessous.
- **Charte, § 4.** Graisse 500 pour le texte, échelle de 12 à 40 px.
- **ADR 0092, point 4.** La rangée des rubriques compte désormais parmi les barres qui ne
  défilent pas, épinglée en haut comme posée en bas : un élément caché sous elle n'est pas
  visible, et le tuto fait défiler l'écran jusqu'à lui (`client/src/game/tutorialReveal.ts`).
- **ADR 0089, point 1.** Les boutons du haut ne sont plus que deux : « ma partie » et l'aide.
  Les mots du jeu et la langue ne sont plus des boutons gravés : ce sont deux lignes de la fiche
  « Ma partie ».
- **ADR 0068, point 2.** « Les mots du jeu » ne sont plus sous « Aa » : on les ouvre depuis la
  fiche « Ma partie ». Ils ne s'ouvrent toujours pas tout seuls.

## Lectures de notre part (proposition, pas de lui)

- « les quêtes » en haut à droite : la bouée d'aide (les tutos), lecture confirmée par le
  propriétaire le 13/12/2026 (« Oui c'est la bouée »). Elle reste à sa place, puisqu'il n'a
  demandé de déplacer que la langue et les vrais mots.
- « Quêtes et stock doivent rester en haut » : nous l'appliquons à la rangée des rubriques de
  tous les onglets, pour que le jeu se comporte partout de la même façon.

## Mesure (règle C-17)

Aucun geste nouveau n'est compté : le compte des touchers qui traversent la barre (`barThrough`)
continue ; un toucher sur un compteur n'en fait plus partie.
