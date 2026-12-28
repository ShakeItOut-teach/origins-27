# ADR 0098 — Les décisions du propriétaire : lire et trouver sans chercher

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après une partie) ·
changée en partie par l'ADR 0130 (point 5 : la rangée des rubriques est fixe, elle ne défile plus,
et elle est en haut sur la carte aussi) et par l'ADR 0179 (point 8 : la file se lit dans une rangée
sous la lame, et son détail dans une fiche, d'un toucher) et par l'ADR 0245 (point 7 : l'écran de fin
de saison n'a plus son bouton de langue, la langue s'y change dans « Ma partie »)

## Contexte

Le propriétaire a joué et envoyé une liste de remarques, avec une capture de la cellule au
microscope barrée de longs traits droits. Cet ADR garde ses mots tels qu'il les a écrits. Ce qui
n'est pas entre guillemets n'est pas de lui.

Ce travail a été fait le 13/12 dans une seule branche, que le gardien a refusée parce qu'elle
mêlait trop de sujets. Il arrive sur `main` en petits morceaux : chaque point de cet ADR est
ajouté avec le changement qui le met en œuvre, et seulement à ce moment-là.

Ses mots, pour ce qui est tranché ici :

> « Remarques : lisibilité des écritures trop fine. »

> « Ya un bug d'affichage avec la goutte d'après le screen, d'où ça vient ? »

> « On ne voit pas la quantité max de stockage. »

> « Quêtes et stock doivent rester en haut, epinglées. »

> « Quand on ouvre un coffre l'énergie et les ressources glissent dans. Ltre stock, comme pour
> les clics vers l'ATP. »

> « Clicker sur la ressource indique ce qui permet de l'augmenter et ou la trouver. Ça indiqué
> le stock total aussi »

> « Voir le détail de ce qu'il y a dans ma file des bâtiments. »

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
2. **Le texte est plus épais et jamais sous 12 px** (choix de notre part, pour répondre à sa
   remarque). Spectral passe de la graisse 400 à 500 pour le texte et les légendes (le 500
   n'était pas chargé : ce qui le demandait retombait sur le 400) ; l'échelle des tailles
   commence à 12 px au lieu de 11. La charte (§ 4) le dit, et un test le vérifie
   (`client/src/theme/typography.test.ts`).
3. **Sous chaque compteur de ressource, « max … »** dit ce que la réserve peut garder, en bref
   (« max 105k »), sur sa propre petite ligne, pour que la barre tienne sur une rangée de
   téléphone. Dans l'océan, la ligne ne s'affiche pas (la barre y tient sur une ligne, ADR 0091).
4. **Toucher une ressource ouvre sa fiche** : ce qu'on a sur ce que la réserve garde, le gain par
   minute, les organites qui en donnent plus (production ou récolte) et leur niveau, ceux qui
   agrandissent la réserve, et où en trouver. N'y paraît que ce qui est débloqué
   (`client/src/game/resourceFacts.ts`).
5. **La rangée des rubriques reste épinglée en haut** de la page quand elle défile, sous la barre
   des compteurs (nouvelle couche `--layer-rubrics`). Sur la carte, elle reste posée en bas.
6. **Le butin d'un coffre vole jusqu'aux compteurs.** Il volait déjà, mais sous le voile sombre
   du coffre : rien ne se voyait, et l'énergie ne volait pas. Quand le joueur referme le coffre ou
   passe au suivant, chaque ressource et l'énergie partent de l'endroit où elles étaient écrites
   (`client/src/game/lootFlight.ts`). En passant au suivant, les grains volent devant le voile du
   nouveau coffre (couche `--layer-flights`), vers les compteurs qu'il assombrit. Tant qu'un coffre
   est ouvert, aucun autre gain ne vole : son butin part quand il se referme. Les accélérateurs
   vont au stock, sans vol. Rien ne vole avec « réduire les animations ».
7. **La langue et les mots du jeu quittent l'écran de jeu** pour la fiche « Ma partie », ouverte
   par le bouton du profil : « Langue : français » (avec, dessous, « Switch to English ») et
   « Les mots du jeu ». La bouée d'aide reste en haut à droite. L'écran de fin de saison garde
   son bouton de langue ; sa fiche « Ma partie », ouverte par son bouton du compte, montre aussi
   la langue (`client/src/ui/SeasonGate.tsx`).
8. **La file des chantiers se lit en détail, sous la cellule** : une ligne par chantier qui
   attend, dans l'ordre, avec son rang, l'organite et le niveau visé, ce qu'il a coûté (payé
   d'avance), sa durée et l'heure de fin prévue (la forme des lignes est un choix de notre
   part). La durée et la fin viennent du moteur (`queueSchedule`, dans `core`), qui enchaîne les
   chantiers comme le fera la partie si rien ne change d'ici là (une évolution, une aide de
   l'alliance) ; un test compare la prévision à ce que fait le moteur. Le moteur ne retire que le dernier chantier :
   seul lui porte « Retirer », et une ligne sous la file le rappelle.

## Ce que cela change dans les décisions d'avant

- **Charte, § 4.** Graisse 500 pour le texte et les légendes ; échelle de 12 à 40 px, donc les
  étiquettes passent de « 11 à 13 px » à « 12 à 13 px ».
- **ADR 0091, point 1.** La barre des ressources laisse toujours passer le doigt, sauf sur les
  compteurs de ressource eux-mêmes, qui ouvrent leur fiche. Dans l'océan aussi : un toucher sur
  un compteur ouvre sa fiche au lieu d'atteindre la case dessous. La charte (§ 6, Compteur) le dit.
- **ADR 0089, point 1.** Les boutons du haut ne sont plus que deux (ma partie, l'aide) : la
  langue et les mots du jeu sont des entrées écrites de « Ma partie » (point 7), et leurs deux
  icônes gravées sont retirées.

## Lectures de notre part (proposition, pas de lui)

- « les quêtes » en haut à droite : nous lisons la bouée d'aide (les tutos). Elle reste à sa
  place, puisqu'il n'a demandé de déplacer que la langue et les vrais mots.
- « glissent dans. Ltre stock » : nous lisons « glissent dans notre stock ».
- « le stock total » : nous le lisons comme la quantité qu'on a et le plafond de la réserve. À
  confirmer par le propriétaire.
- « ma file des bâtiments » : nous lisons la file des constructions d'organites, sous la
  cellule.
- « Quêtes et stock doivent rester en haut » : nous l'appliquons à la rangée des rubriques de
  tous les onglets, pour que le jeu se comporte partout de la même façon.

## Mesure (règle C-17)

Un correctif de dessin, une police plus épaisse, le vol du butin, la langue rangée dans « Ma
partie » et le détail de la file des chantiers ne sont pas des mécaniques nouvelles : rien de
nouveau n'est compté pour eux. La fiche d'une ressource compte chaque ouverture (geste
`resourceSheet`). Le compte des touchers qui traversent la barre (`barThrough`) continue ; un
toucher sur un compteur n'en fait plus partie.
