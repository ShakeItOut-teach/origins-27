# ADR 0189 — Un joueur est vu là où il vit, et chacun a sa case

Date : 2026-12-24 · État : acceptée. Deux défauts réparés, avec des choix de Claude, marqués comme tels ;
aucune décision du propriétaire n'est citée ici. Branche `vraie-case`, partie de `prochaine-version`.
Complète la spécification du 03/12/2026 (parties 9 et 11). Ne touche à aucun chiffre d'équilibre, ni au
format de la partie, ni à la base.

## Contexte

Chaque vrai joueur tient la place d'un organisme simulé. Cet organisme monte tout seul dans l'océan, à des
jours fixés par son ambition ; le joueur, lui, monte quand il le décide. Deux défauts en venaient, trouvés
en préparant l'onglet Amis et reproduits par des essais avant d'être corrigés.

1. **Un joueur était montré dans la zone de son organisme simulé.** Sa vitrine donne sa zone, mais rien ne
   la lisait. Un joueur resté dans la première zone au jour 21, à la place du plus ambitieux, était vu de tous
   dans la quatrième. La portée, la distance, la durée des trajets, les renforts et l'espionnage suivaient
   cette fausse case, sur l'appareil comme sur le serveur : les deux étaient d'accord, et faux ensemble. Dans
   un essai du serveur, le trajet aller durait 47 minutes au lieu de 24. Un joueur monté plus vite que son
   organisme restait attaquable d'en bas.
2. **Des joueurs pouvaient partager une case.** Trois chemins y menaient, et non un seul :
   - la quatrième zone a 476 cases pour 500 places : les 24 dernières places retombaient sur les cases des
     24 premières ;
   - dans toutes les zones, un joueur pouvait se déplacer sur une case encore vide, qui est la case habituelle
     de quelqu'un arrivé plus tard par « Remonter » ;
   - deux déplacements finis dans la même minute, puisque le serveur garde la foule une minute.

   Le moteur retirait de la liste des voisins quiconque était sur la case du joueur : il ne le voyait plus, ni
   sur la carte ni ailleurs. Le premier défaut cachait une partie du second : un joueur d'une des 24
   dernières places, monté dans la quatrième zone, était montré dans la première. Un seul des deux perdait
   donc l'autre de vue ; réparer le premier défaut seul les aurait rendus invisibles tous les deux.

## Décision

1. **La vitrine dit la zone** (`humanAt`, `core/src/ocean.ts`). Un vrai joueur est à la zone de sa vitrine, à
   sa case propre s'il s'est déplacé, sinon à la case de sa place **dans cette zone** : celle que `playerCell`
   donne au joueur lui-même. Tout ce qui lit l'océan passe par `seenOrganisms`, donc rien d'autre ne change :
   carte, voisins, attaques, espionnage, renforts, combats, cases libres. Une vitrine d'une zone inconnue
   (un site ancien devant un monde plus grand) laisse l'organisme de la place, sans erreur (B-31).
2. **L'empreinte de la foule porte la zone** (`whereMark`, `core/src/crowd.ts`), sinon une mémoire de calcul
   pouvait rendre la zone d'avant (B-30).
3. **Chaque place a sa case dans chaque zone** (`homeCells`, `core/src/ocean.ts`). Les 476 premières de la
   quatrième zone gardent la leur. Les 24 autres prennent la case libre la plus proche de celle qu'elles
   partageaient, à deux cases au moins de toute autre. C'est un calcul fait de la graine et de la zone seules : la
   même case pour tous, sans rien écrire, sans verrou, et deux joueurs qui montent au même instant ne peuvent
   plus viser la même. Mesuré sur 1 500 mondes : 500 cases différentes dans chacun ; détour de 2 cases, 3 pour
   2 places sur 36 000 ; moins d'une demi-milliseconde par monde. Les eaux riches se tirent toujours dans les
   476 cases (`ringCells`) : elles ne bougent pas.
4. **« Remonter » évite une case déjà prise** (`migrateArrival`, `core/src/moves.ts`). La case habituelle si
   personne n'est à moins de deux cases, sinon la case libre la plus proche, comme à la fin d'un déplacement
   (dix cases au plus ; rien de libre : la case habituelle quand même, le prix est payé). Elle se range dans
   `place`, qui existe déjà dans la partie et dans la vitrine. **Naître suit la même règle** (`settleNewborn`,
   appelée par `loadOrCreate`, `server/src/service.ts`) : depuis que l'organisme simulé d'une place est monté,
   un joueur peut s'être déplacé sur sa case de la première zone avant que quelqu'un ne prenne cette place.
5. **On voit qui partage sa case** (`rivalsIn`, `core/src/rivals.ts`). L'exclusion datait du palier 6, avant que
   des joueurs se déplacent. Il reste des cas rares où deux cellules se retrouvent au même endroit (la même
   minute, un organisme simulé qui monte sur un joueur déplacé) : elles se voient et sont à un pas.
   Sur la carte, l'autre est un point au centre de sa propre cellule : toucher ce centre (à moins de 10 px) ouvre sa
   fiche, toucher le reste de l'anneau mène toujours à la lame (`dotUnder`, `client/src/game/mapBeings.ts`).
6. **Les attaquants sont les six organismes simulés les plus proches** (`attackers`, `core/src/incoming.ts`), alliés
   écartés ensuite. Avant, on coupait la liste à six voisins, puis on en ôtait les vrais joueurs : un joueur entouré
   de vrais joueurs dans sa zone n'avait plus d'attaquant, et l'attaque était remise sans fin. La liste « Les
   rivaux » montre toujours les six plus proches, vrais joueurs compris. Un attaquant annoncé peut donc ne pas y
   être ; s'il devient un vrai joueur ou un allié, son demi-tour le dit (`whyNot`).

### Écarté

- **Ajouter des cases à `ringCells`, ou resserrer la quatrième zone** : l'ordre mélangé changerait, donc toutes
  les cellules et les eaux riches bougeraient en pleine saison.
- **Écarter seulement à l'arrivée** (le plan de la conception des amis) : il faut la foule pour savoir, elle a jusqu'à une
  minute de retard, et les deux joueurs déjà ensemble le restaient.
- **Une case écrite dans chaque partie** : changer le format pour ce qui se calcule.

## Ce que les joueurs verront changer

- **Avant le jour 6 de la saison, aucune cellule ne bouge** : la deuxième zone est fermée, tout le monde est dans
  la première. Une seule chose change dès la mise en ligne : un joueur qui a de vrais joueurs parmi ses six
  voisins a de nouveau jusqu'à six organismes simulés qui peuvent venir l'attaquer. L'heure des attaques ne change pas ;
  elles ne sont plus remises faute d'attaquant.
- Ensuite, **seuls bougent de vrais joueurs**, jamais un organisme simulé : ceux qui ne sont pas dans la même
  zone que l'organisme de leur place. Part des places dans ce cas, selon la zone du joueur :

  | Jour | Joueur en 1re zone | en 2e | en 3e | en 4e |
  | ---- | ------------------ | ----- | ----- | ----- |
  | 7    | 20 %               | 80 %  |       |       |
  | 11   | 95 %               | 5 %   |       |       |
  | 14   | 95 %               | 45 %  | 60 %  |       |
  | 18   | 95 %               | 91 %  | 14 %  | 100 % |
  | 23   | 95 %               | 91 %  | 88 %  | 26 %  |

- Un joueur monté plus haut ne s'attaque plus d'en bas ; un joueur resté en bas redevient attaquable d'en
  bas. Les durées vers lui sont les vraies.
- Dans la quatrième zone, qui ouvre au jour 18, 24 places sur 500 sont à deux cases de l'endroit d'avant.
- Autour d'un joueur, l'aide passive de l'alliance, la bannière qui le recrute d'office et la liste des six
  voisins comptent les vraies cases. Aucun chiffre ne change, mais leur résultat peut changer.

## Une partie déjà commencée

- **Trajet en route** (attaque, renforts, espionnage déjà fait) : l'heure d'arrivée et l'heure du combat sont
  écrites au départ, rien ne les recalcule. Une attaque partie vers un joueur désormais hors d'atteinte se joue
  à son heure, et l'armée rentre. S'il remonte pendant le trajet, la carte dessine la cible et l'armée vers sa
  vraie case, dans la zone du dessus (`aimedCell`, `client/src/game/mapTrips.ts`).
- **Attaque annoncée d'un organisme simulé** : elle vient. Un vrai joueur qui revient à sa vraie case ne peut plus
  pousser l'attaquant hors des six (décision 6).
- **Rapports anciens** : leur case est figée (ADR 0063), ils ne changent pas.
- **Joueur déjà déplacé** : il garde sa case propre.
- **Deux joueurs déjà sur la même case** : dans la quatrième zone, celui d'une des 24 dernières places se
  retrouve à deux cases ; ailleurs, ils y restent mais se voient, et l'un peut se déplacer.
- **Site resté ouvert avec l'ancien code** : il montre l'ancienne case jusqu'au rechargement. Le serveur juge
  avec la vraie : une attaque hors d'atteinte est refusée (`unknownRival`), rien n'est dépensé ; une attaque
  acceptée a la durée du serveur, que sa réponse rend au site. Aucun champ nouveau, donc rien d'illisible (C-16).

## Contrôles

- `core/src/true-cell.test.ts` : pour les 499 autres places et les quatre zones, un joueur est vu exactement
  où son propre moteur le place ; l'empreinte ; la zone inconnue ; l'attaque et le demi-tour d'un organisme simulé
  au-delà de six voisins tous vrais joueurs.
- `core/src/shared-cell.test.ts` : cases distinctes, dans leur zone, écartées ; les places d'avant n'ont pas bougé ;
  les 24 paires se voient l'une l'autre ; mémoire vidée, même résultat.
- `core/src/climb.test.ts` : la remontée sur une case prise, sans case libre, et deux joueurs déjà ensemble.
- `server/src/true-cell.test.ts` : durée de l'attaque et rapport entre les deux vraies cases ; refus sans rien
  dépenser ; attaque déjà en route ; naissance sur une case prise, et sur une case libre.
- `client/src/game/oceanTouch.test.ts` : « un point au centre de l'anneau s'ouvre au centre, et l'anneau autour ».
- Deux essais d'avant reposaient sur le défaut (une vitrine d'une zone, un joueur vu dans une autre). Dans
  `crowd.test.ts`, la vitrine dit maintenant la zone où l'essai la montre. Dans `moves-neighbours.test.ts`, elle
  reste en première zone et l'essai ne choisit plus qu'un allié de cette zone, celle du joueur.
- `pnpm test:mondes` : tout est vert avant et après. Six mondes sur huit donnent des mesures identiques à l'octet.
  Dans les deux autres (graines 4 et 8), le robot tient une des 24 dernières places (rangs 485 et 493) : sa
  cellule est à deux cases de l'endroit d'avant dans la quatrième zone, ses gisements proches ne sont plus les
  mêmes, et sa saison suit un autre cours (puissance de fin de −9 % à +9 % selon le rythme, dernier rang 20 à
  un jour près).

Pas de mesure d'usage nouvelle (C-17) : aucune mécanique n'arrive.

## Ce qui reste

- **La foule a jusqu'à une minute de retard** sur le serveur : pendant ce temps, un joueur qui vient de
  monter est encore vu où il était. Comme avant pour les déplacements.
- **L'aide passive et la bannière d'office** lisent la bannière de l'organisme simulé de la place, pas celle du joueur
  qui la tient. Défaut d'avant, à part : il change des résultats de combat et demande sa décision.
- **Les dix places d'invités** (branche `places-invitees`) ne sont pas commencées. `homeCells` s'arrête au compte
  de `BALANCE.world.organisms` : il suffira de l'allonger, les 500 premières ne bougeront pas.
