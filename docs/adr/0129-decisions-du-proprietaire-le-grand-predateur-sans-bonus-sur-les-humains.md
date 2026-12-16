# ADR 0129 — Les décisions du propriétaire : le Grand prédateur sans bonus sur les espèces humaines

Date : 2026-12-16 · État : accepté (réponse du propriétaire du 16/12/2026). Il précise la décision 3
de l'ADR 0079 (« Le Grand prédateur rapporte plus à qui attaque bien ») : le bonus de butin ne
vaut plus que contre les rivaux simulés.

## Contexte

Le Grand prédateur, branche de la fourche du corps, a deux effets : attaque +15 % et butin des
attaques gagnées +25 % (`wonLootPercent`, `pathWonLoot`). En relisant l'ADR 0124, le gardien a
noté que ce second bonus touchait aussi le butin d'un duel, une attaque gagnée contre une autre
espèce humaine. Le défenseur ne perd pas plus. Au retour, l'attaquant range ce qu'il a pris au
défenseur, plus 25 % qui ne viennent de nulle part.

La session « Règles de développement jeu » lui a demandé s'il fallait garder ce bonus sur les
combats entre joueurs. Le texte exact de la question n'est pas recopié ici. Sa réponse, mot pour
mot :

> « non laissons le grand prédateur moins punitif »

## Décision

**Le butin pris à une espèce humaine n'est plus grandi par le Grand prédateur.** Au retour d'un
duel gagné, l'attaquant range ce qu'il a pris au défenseur, ni plus ni moins (sous la place de sa
réserve, ADR 0124). Contre un rival simulé, le bonus de +25 % reste. L'attaque +15 % reste partout.

## Lectures de notre part (pas ses mots)

- **« moins punitif » se lit pour la cible, au classement.** Le bonus ne prenait rien de plus au
  défenseur : il donnait plus à l'attaquant. L'enlever ne rend donc rien à celui qui est pillé.
  En revanche, l'écart entre les deux se creuse moins vite à chaque duel perdu.
- **« ailleurs », c'est seulement les rivaux simulés.** La demande parlait de garder le bonus
  pour les chasses et les rivaux simulés. Le code ne l'a jamais appliqué aux chasses, aux
  récoltes ni à la défense (`pathWonLoot` n'est appelé que par `raidBack`). Après ce changement,
  il ne touche donc plus que le pillage des rivaux simulés.
- **Le texte de la branche le dit au joueur.** « Butin des attaques gagnées +25 %, sauf sur une
  espèce humaine. » (en anglais : « except from a human species »). « Espèce humaine » est le mot
  que le jeu emploie déjà pour les autres joueurs.

## Ce qui change dans le code

- `raidBack` (`packages/core/src/loot.ts`) ne grandit le butin que si l'attaque ne vise pas une
  espèce humaine (`raid.versus === undefined`).
- Le serveur ne réécrit aucune règle : il joue les duels par `resolveDuel`, et le retour par
  `advance` du moteur. Le changement s'y applique donc tel quel.
- Tests : `packages/core/src/paths-loot.test.ts` (duel du Grand prédateur : ce qui est rangé est ce
  qui a été pris, sur trois graines, et le défenseur perd autant que face à un attaquant sans
  corps) et `packages/server/src/war.test.ts` (même règle par la file des attaques du serveur).
  Les deux échouaient avant le changement.

## La mesure (journal d'équilibrage, 16/12/2026)

Les robots jouent chacun leur monde, contre des rivaux simulés : ils ne se battent jamais entre
espèces humaines. Le code changé ne s'exécute donc pas dans leurs saisons. Mesuré quand même par
Claude, comme pour l'ADR 0124 : voir le journal d'équilibrage, entrée du 16/12/2026 « Le Grand
prédateur sans bonus sur les espèces humaines ».

## Mesure d'usage (règle C-17)

Aucune mesure nouvelle. Les duels gardent déjà, pour chaque combat, la branche de chaque camp et
le vainqueur (`summary.paths`, ADR 0079). Le rapport d'attaque de l'attaquant dit ce qu'il a rangé.

## Conséquences

- Un Grand prédateur gagne 25 % de moins sur chaque duel gagné. Contre les rivaux simulés, rien
  ne change.
- La spécification des 27 chemins renvoie à cet ADR.
