# ADR 0181 — Les troupes nagent sur la carte : l'escouade

Date : 2026-12-24 · État : accepté (film choisi par le propriétaire le 24/12/2026). Remplace, dans
l'ADR 0107, le point 5 pour ce qui se dessine en route : au plus trois silhouettes avec leur rang, la
tête toujours à droite, les trois grains d'une récolte ; et, dans l'ADR 0143, le point 6 pour l'allure
du groupe et sa route. Précise, dans l'ADR 0169, le point 5 : le groupe suit une route qui contourne
les lieux, et le temps écrit sur le trajet suit cette route.
Change la charte v3 : § 7, § 8, § 11, G-05, G-06, G-08, G-28, G-51 et G-54.

## Ce que le propriétaire a dit

Le 24/12/2026, mot pour mot :

> « Quand nos troupes sortent, on devrait les voir se déplacer et bouger. Pas juste 3 images qui
> glissent sur l'écran vers l'ennemi. Ca manque de mouvements »

Deux films de dix secondes lui ont été montrés (`capture\troupes-en-mouvement\`, hors du dépôt) :
A, « l'escouade », peu de cellules, grandes ; B, « le banc », beaucoup de petites. Sa réponse :

> « Film A »

À la question si les troupes contournent les lieux, au lieu d'aller tout droit, et si la pastille du
niveau (« 1 ») s'en va de la carte :

> « Oui elles contournent. On retire, ça m'a perturbé aussi. »

La petite bulle d'une récolte, à la couleur de la cellule, qui revient avec la ressource, était dans
le film A et dans les questions posées. Il n'y a pas répondu à part : elle vient du film choisi.

Les trois petits grains des protéines lui ont été montrés en image le 24/12/2026. La question, numéro 8,
mot pour mot : « Protéines : les montrer en trois petits grains verts quand les troupes en rapportent ? »
Sa réponse, le 25/12/2026 :

> « 8 oui »

Ce qui n'est pas entre guillemets n'est pas de lui.

## La cause

Un groupe était fait de trois images de page immobiles, déplacées quatre fois par seconde, au rythme
de l'horloge du jeu. La nage de l'ADR 0107 avait disparu avec la refonte v3, sans que personne la
refuse. La route était une ligne droite : le groupe passait sous les lieux et sous leurs noms.

## Décision

1. **Combien de cellules** (`game/tripCrew.ts`). 3, 5 et 12 cellules dessinées pour 3, 45 et 2 400
   envoyées ; jamais plus que le vrai nombre, jamais plus de douze par sortie, trois au plus quand
   l'océan est vu de loin. Chaque sorte a sa part, et au moins une cellule tant qu'il y a la place.
   C'est une taille de groupe, pas un compte : le nombre exact se lit dans la liste des sorties.
2. **Le trajet** (`game/tripPose.ts`). Les cellules sortent une à une de la cellule du joueur, se
   tournent vers leur route, entourent la proie, lui font face et la bousculent, puis les
   survivantes rentrent, le signe de ce qu'elles rapportent contre elles : un hexagone, une brique, ou
   trois petits grains en diagonale pour les protéines (le film A montrait un seul rond, qui se
   confondait avec les points de l'océan ; accepté par le propriétaire, voir plus haut). Le groupe perd la même part
   de ses cellules que la sortie, au moins une rentre tant qu'il reste une survivante, et celles qui sont
   perdues s'effacent sur place au moment du retour. Rappelées, elles font demi-tour là où elles étaient :
   une récolte garde pour cela son heure de retour prévue au départ (`plannedReturnsAt`, champ facultatif
   de la sauvegarde 38).
   Chaque sorte a sa nage, celle de l'ADR 0107 (`game/tripGait.ts`) : fouet, ondulation, bonds,
   reptation, cils, marche ou dérive. Cils, marche et dérive avancent du même pas ; la dérive gonfle
   et ondule aussi son corps. La Cuirassée, elle, avance lourdement, en se dandinant à peine, et ferme
   la marche : son dessin le déclare (`isHeavy`, `game/troopKit.ts`).
   Chaque morceau bat à la durée de son mouvement (charte, § 8), la même qu'au Centrosome ; la Sphère
   fait un tour en 16 s, sans à-coup. _Lecture de Claude :_ les mouvements sont plus amples qu'au
   Centrosome, pour se lire sur une cellule de 29 px qui se tourne. Cils : 12,6° de chaque côté ;
   pattes : 20,6° ; bras et rames : 9,2° de chaque côté ; flagelle et queue : une onde de 3,2 points.
3. **La place vient de l'heure, sans hasard.** `game/cutTrips.ts` passe les heures du moteur (départ,
   arrivée, fin du combat, retour) ; elles ne changent pas. Seule la fin du combat se dessine à l'instant
   où son résultat est connu (`game/useTripLeaves.ts`) : plus tôt quand la proie est touchée, plus tard
   quand le serveur tarde. Le groupe rentre toujours à l'heure du moteur. Le détour ne dure donc pas plus longtemps :
   les cellules vont un peu plus vite sur une route plus longue. Entre deux battements de l'horloge du
   jeu, `GameClock` (`game/tripStage.ts`) compte avec l'heure de l'image.
4. **La route** (`game/tripRoad.ts`). Elle cherche, entre la cellule et la cible, le couloir qui évite
   les anneaux, les noms et les boutons, et la route des autres sorties, puis se détend en courbe. Là
   où le passage est étroit, le groupe se met en file. Dans la goutte, elle garde une marge avec le bord.
   Dans l'océan, les boutons et le bord évités sont ceux du cadrage de départ : ils ne comptent qu'au
   zoom de départ, et glisser la carte ne les déplace pas.
   Le même décor donne toujours la même route ; si le décor change, le groupe rejoint la nouvelle en
   0,9 s, sans saut.
5. **Les places autour de la proie** (`game/tripSeats.ts`) évitent les étiquettes, les anneaux, les
   boutons et le bord.
6. **Une seule toile** (`ui/MapSwim.tsx`), sous les lieux et sous la cellule, qui laisse passer le
   doigt : toucher un lieu ou une proie n'a pas changé. Le temps restant (sur
   l'étiquette de la cible, `ui/MapSpot.tsx` ; sur le trajet, `ui/MapTrips.tsx`) et le repère d'une
   cible (`ui/MapSpot.tsx`) restent des éléments de page.
7. **La lumière ne tourne pas (G-28).** Une cellule se tourne vers sa route, son ombre non. Chaque
   sorte est gravée d'avance sans ses hachures ; tournée, elle les reçoit ensuite, toujours du
   côté bas et droit de l'écran, et seulement sur son corps. Ce n'est pas une exception à G-28, mais
   c'en est une à G-08. _Lecture de Claude :_ sur la carte, une cellule fille qui se tourne n'a ni
   trait d'ombre ni lavis décalé. Gravés d'avance, ils tourneraient avec elle et passeraient du côté de
   la lumière ; ses hachures, posées après, disent l'ombre.
8. **Plus de niveau sur la carte.** C'est une exception à G-06, voulue par le propriétaire. Le niveau
   reste au Centrosome et dans les fiches.
9. **La boucle s'arrête** quand la carte est fermée ou cachée, quand l'onglet du navigateur est
   caché, et quand il n'y a aucun trajet. Avec « réduire les animations », il n'y a pas de boucle : les
   cellules sont immobiles, bien tournées, à leur vraie place, et ne sont redessinées que quand le
   groupe a avancé de 12 points, change d'étape, ou quand la carte bouge.

10. **Une exception à G-54, acceptée par le propriétaire.** La charte disait douze choses qui bougent
    au plus. Le film choisi en montre douze pour une seule armée, et trois sorties de troupes partent
    en même temps (ADR 0161) : jusqu'à trente-six cellules bougent, sur une seule toile. L'exception
    est bornée à douze cellules par sortie. La question du 24/12/2026, mot pour mot : « notre charte
    limite à 12 les choses qui bougent en même temps à l'écran. Avec trois grandes armées dehors, on
    monte à 36. Vous acceptez cette exception ? Je conseille oui si c'est fluide sur votre téléphone. »
    Sa réponse, après un essai sur son téléphone :

    > « Oui, c'est fluide, j'accepte l'exception »

    _Précision de Claude :_ chaque cellule en route laisse aussi un sillage de trois petites bulles, peintes
    sur la même toile. Elles étaient dans le film A et dans la page essayée au téléphone, mais la question
    ne parlait que des trente-six cellules. Il n'y en a ni au combat, ni avec « réduire les animations ».

**Lecture de Claude, pas du propriétaire :**

- **Vu de loin, la route reste droite.** Les lieux y sont des points trop serrés pour être contournés.
- **Les petits points de l'océan ne sont pas contournés**, même de près : les cellules passent dessous.

## Ce qui reste imparfait

Quand des lieux se touchent presque, aucun passage n'existe : le groupe passe alors **sous** l'un d'eux.
Mesuré sur 22 places de départ pour la goutte et 11 pour l'océan, avec toutes leurs cibles
(`game/tripRoad.test.ts`, qui garde ces seuils), la part des routes dont la ligne du milieu, une fois
le groupe sorti et avant qu'il arrive, ne passe sous aucun autre lieu, nom ni bouton est d'au moins 90 % dans la goutte à 375 px, 95 % à
412 px, 98 % sur ordinateur ; dans l'océan, bien plus plein, 75 % à 375 px et 88 % sur ordinateur.
Une cellule fait 29 px de large : elle peut donc en toucher le bord.
Au combat, moins d'une cellule sur deux cents touche de plus d'un point une étiquette, celle de la
proie comprise, ou un autre lieu dans la goutte, moins d'une sur vingt dans l'océan à 375 px (`game/tripSeats.test.ts`).

Tout au bord de l'océan, les coordonnées de la grille s'écrivent par-dessus une cellule qui passe là.

## Poids et calcul

Le dessin est dans le morceau de la Carte, chargé à son ouverture : le code de ce morceau passe de
23,5 à 34,9 Ko, et celui du premier chargement de 368,2 à 368,6 Ko, sous le plafond de 375. Ces poids
viennent du même calcul, celui de `scripts/regles/poids.cjs` (compressés, Ko de 1 024 octets), sur deux
constructions du 25/12/2026 : sans puis avec les troupes qui nagent.

Mesuré sur un PC, processeur ralenti quatre fois, trois armées de 2 400 en même temps : de 1,2 à 2,8 ms
par image selon la charge du PC (1,6 à 7,7 ms pour les cinq images sur cent les plus lentes), sur les
16,7 ms disponibles à soixante images par seconde. Le propriétaire a
essayé le jeu sur son téléphone (Android, page d'essai, partie locale) le 24/12/2026 : « Oui, c'est
fluide ».

Le calcul des routes ne regarde, à chaque pas, que les lieux proches. Pour trois sorties vers des cibles
à quarante cases ou plus de l'océan, entouré d'environ 1 500 lieux, il prend de 6 à 9 ms sur ce même PC
sans ralentissement (78 à 329 ms avant), pour des routes identiques.

## Mesure (règle C-17)

Aucune mécanique nouvelle, seulement l'allure. Comme pour l'ADR 0107, chaque rapport de chasse et
d'attaque garde si le joueur a touché sa cible pendant le combat (`outcome.struck`) : la part des
combats touchés se compare avant et après la mise en ligne.

## Conséquences

- Nouveaux fichiers, dans `packages/client/src/` : `game/tripCrew.ts`, `game/tripRoad.ts`,
  `game/tripSeats.ts`, `game/tripGait.ts`, `game/tripPose.ts`, `game/tripScene.ts`,
  `game/tripGround.ts`, `game/tripStage.ts`, `game/tripStamp.ts`, `game/tripMotes.ts`,
  `game/tripPaint.ts`, `game/numbers.ts`, `game/useTripSwim.ts`, `game/useStillness.ts`, `game/useTripLeaves.ts`, `ui/MapSwim.tsx` et sa feuille.
- `game/cutTrips.ts` ne choisit plus trois images : il donne les heures, le groupe, les survivantes et
  ce qu'elles rapportent. `game/tripTime.ts` écrit le temps sous le groupe, le long de sa route.
- Le test « le groupe avance sur la droite qui le relie à sa cible » disparaît avec la ligne droite ;
  ceux de `game/tripRoad.test.ts` et `game/tripPose.test.ts` le remplacent.
- **Écart à C-13, refusé par le propriétaire et réparé.** Le commit `91673899` mêle à la nage des
  troupes un remaniement sans effet à l'écran : la préparation d'une toile sort de `ui/OceanView.tsx`
  vers `game/readyBoard.ts`, et `ui/MapView.tsx` regroupe ses propriétés communes dans `shared`. La
  question, mot pour mot : « Troupes : un petit rangement de code peut-il rester avec les troupes en
  mouvement ? » Sa réponse, le 25/12/2026, mot pour mot : « Non fais comme c'est demandé ». Le
  rangement est donc entré d'abord, seul, par sa propre branche `carte-toile-prete` (commits
  `8c1bf9a9` et `945499d1`), fusionnée ensuite dans celle-ci. L'historique n'est pas réécrit : le
  commit `91673899` y reste, mais ces deux rangements n'arrivent plus avec les troupes. La nage
  n'ajoute à ces deux fichiers que ce dont elle a besoin : `spareBoard` dans le premier, `hidden` et
  `useTripLeaves` dans le second.
