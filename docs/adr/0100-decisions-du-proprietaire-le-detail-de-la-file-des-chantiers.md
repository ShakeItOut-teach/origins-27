# ADR 0100 — Les décisions du propriétaire : le détail de la file des chantiers

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après une partie)

## Contexte

Le 13/12/2026, le propriétaire a joué une partie avancée et a donné ses retours. Sur la file
des chantiers (les améliorations d'organites qui attendent leur tour, payées d'avance), mot pour
mot :

> « Voir le détail de ce qu'il y a dans ma file des bâtiments »

Sous la cellule, la file ne montrait qu'une rangée d'icônes avec un niveau, et un seul bouton,
« Retirer le dernier ». On ne savait ni ce que chaque chantier avait coûté, ni combien de temps
il prendrait, ni quand il finirait. Le moteur ne retire que le dernier chantier de la file
(ordre `unqueue`) et rend son prix.

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Chaque chantier qui attend a sa ligne**, dans l'ordre, comme les lignes d'un sommaire : son
   rang, l'icône et le nom de l'organite, le niveau visé (« → niv. 5 »), ce qu'il a coûté
   (payé d'avance, ressource par ressource ; ce qui n'a rien coûté ne s'écrit pas), sa durée et
   l'heure de fin prévue (« 1 h 05 · fin vers 14:32 ») (`client/src/ui/BuildQueue.tsx`,
   `client/src/game/buildQueue.ts`).
2. **L'heure de fin vient du moteur** (`queueSchedule`, `core/src/stats.ts`) : chaque chantier
   démarre quand le précédent s'achève, avec la durée qu'il aura alors, les chantiers d'avant
   faits (un Noyau monté rend la suite plus rapide). Si rien d'autre ne change d'ici là (une
   évolution, une aide de l'alliance), c'est exactement ce que fera le moteur ; un test le
   compare au moteur arrivé au début de chaque chantier. Aucune règle de jeu dans l'interface.
3. **Seul le dernier chantier porte un bouton**, « Retirer », dont le nom complet dit lequel et
   que son prix est rendu (« Retirer Centrale niv. 5 de la file : son prix vous est
   rendu. »). Une note sous la file le rappelle. Le moteur ne change pas : retirer un chantier du
   milieu n'existe pas.
4. **Rien ne paraît si la file est vide**, et la file elle-même reste derrière son palier de la
   table de déblocage (`buildQueue`), comme avant.

## Ce que cela coûte

- La file prend plus de hauteur sous la cellule : une ligne par chantier au lieu d'une rangée.
  Au téléphone (375 × 667), avec une file pleine, on défile un peu pour la lire en entier.
- Une fonction de plus dans le moteur (`queueSchedule`), qui ne fait que lire l'état.

## La mesure (C-17)

Aucune mécanique nouvelle : la file garde sa mesure, les ordres `upgrade` mis en file et
`unqueue` comptés dans `usage_ordres`. Si le détail sert, on doit voir des retraits plus
souvent ciblés (moins de retraits suivis aussitôt d'une nouvelle mise en file du même organite).
