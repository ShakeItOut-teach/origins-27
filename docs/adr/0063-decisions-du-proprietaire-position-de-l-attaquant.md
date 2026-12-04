# ADR 0063 — Les décisions du propriétaire : la position de l'attaquant dans le rapport

Date : 2026-12-04 · État : acceptée (réponses du propriétaire du 04/12/2026)

## Contexte

Le propriétaire a écrit, le 04/12/2026 : « j'ai besoin d'avoir sa localisation dans le rapport
d'attaque. Quand quelqu'un nous a attaqué on peut savoir où il se trouver au moment de
l'attaque. Il peut avoir bougé et là on ne saurait pas ou il se trouve ».

Depuis R-141, une cellule peut changer de case. Le rapport d'un combat disait qui avait
attaqué, mais pas d'où : une fois l'attaquant parti, on ne savait plus où il était. Au moment
du combat, le serveur a les deux parties en main (`resolveDuel`), donc les deux cases ; le
moteur connaît aussi la case de chaque organisme simulé de l'océan.

Cet ADR garde les mots du propriétaire tels qu'il les a choisis. Ce qui n'est pas entre
guillemets n'est pas de lui.

## Décision

Quatre questions lui ont été posées ; voici ses réponses, mot pour mot.

1. « Celui qui attaque doit-il aussi voir, dans son propre rapport, la position de celui qu'il
   a attaqué ? » — « Oui, les deux ».
2. « Les rapports d'attaque faits avant ce changement n'ont pas gardé la position […]. Que
   montrer pour eux ? » — « Rien du tout ».
3. « S'il a bougé depuis l'attaque, que dit le rapport ? » — « Seulement l'ancienne ».
4. « Les organismes du jeu (pas les vrais joueurs) attaquent aussi. Leur rapport doit-il
   montrer leur position ? » — « Oui, eux aussi ».

Ce qui en découle :

- Le détail d'un combat (`Battle`) porte `foeAt` : la case de l'autre camp à l'instant du
  combat, figée. Le défenseur a celle de l'attaquant, l'attaquant celle de sa cible (réponse 1).
  Elle ne bouge plus ensuite, et le rapport ne dit rien de la place actuelle (réponse 3).
- Les organismes simulés de l'océan (identifiants « o: ») ont aussi leur case, en attaque comme
  en défense (réponse 4). Avant l'océan, dans la goutte, il n'y a pas de carte : pas de case.
- Un rapport d'avant reste tel quel, sans ligne de position (réponse 2).
- La sauvegarde passe en version 13 (règle B-20 : un champ ajouté fait monter le numéro). La
  version 13 n'ajoute que `foeAt`, facultatif, dans le détail des combats. Les versions 1 à 12
  se relisent comme avant, sans case ; une case abîmée est refusée. Un exemple figé en
  version 13 (`SAVE_V13`) est gardé dans les tests.
- Choix de l'équipe, pas du propriétaire : seuls les deux camps gardent la case. Les alliés
  venus en renfort et le fil d'alliance racontent le combat sans elle (`withoutFoeAt`).
- À l'écran : la page du rapport dit « Où était l'attaquant au moment du combat : 12 E · 40 N »
  (ou « Où était la cible… »), avec « Voir sur la carte », qui ferme le rapport et le journal,
  ouvre l'océan centré sur la case et la marque d'un cercle. La ligne du journal dit
  « Attaquant en … » ou « Cible en … ».
- Mesures (règle C-17, « des stats le plus possible ») : deux gestes comptés, sans le joueur —
  `foeAtSeen` (un rapport ouvert qui montre une case) et `foeAtMap` (« Voir sur la carte »
  touché). Ils rejoignent les totaux par jour et par palier de `usage_gestes`.

## Conséquences

- Aucune migration de la base : la case vit dans la partie du joueur, avec ses rapports.
- Un site resté ouvert sur la version d'avant, qui recevrait une partie en version 13, ne
  réessaie pas en boucle : il le dit et propose « Recharger » (tâche R-06, en ligne avant ce
  changement, règle C-16).
- Un retour à la version d'avant du jeu refuserait une partie en version 13 au lieu d'effacer
  la case sans rien dire.
- La lecture et l'écriture du détail d'un combat sortent de `player.ts` vers `save-battle.ts`,
  sans changer leur forme, dans un commit à part, avant la nouveauté (règle C-13) ; la dette de
  `player.ts` baisse d'autant.
- « Voir sur la carte » passe par un petit relais (`game/mapFocus.ts`, testé) entre le rapport, le
  journal et la carte, pour ne pas faire grossir `App`, `MapView` et `WorldView`.
