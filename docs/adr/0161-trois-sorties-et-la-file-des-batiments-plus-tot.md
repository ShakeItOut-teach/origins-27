# ADR 0161 — Trois sorties en même temps, et la file des bâtiments dès les premiers bâtiments

Date : 2026-12-23 · État : Demandé par le propriétaire (23/12/2026). Ses mots sont entre
guillemets ; tout le reste est écrit par Claude, et dit comme tel.

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot, dans l'ordre :

1. « Il y a plusieurs chantiers et plusieurs attaques possibles à la fois. Disons 4 chantiers et 3
   files d'attaques ou de récolte. »
2. « On pouvait déjà avant le faire avec les files d'attentes des bâtiments »
3. À la question « Est-ce que ce mélange vous va : la file des bâtiments ouverte plus tôt, et 3
   sorties en même temps ? » : « C'est une file d'attente pour les bâtiments. Les troupes peuvent
   partir ensemble »
4. « Non ne mesure pas. On priorise tout sur les changements que je t'annonce »

## Ce que Claude en a compris

- **Les bâtiments gardent une file d'attente** : un seul chantier avance, cinq places derrière.
  Quatre chantiers qui avancent ensemble ne sont pas construits : ses messages 2 et 3 parlent de
  la file d'attente qui existe déjà.
- **La file s'ouvre plus tôt. Il ne l'a pas dit mot pour mot** : la question le proposait, et sa
  réponse parle d'« une file d'attente pour les bâtiments » sans dire quand elle s'ouvre. L'ouvrir
  dès les premiers bâtiments est la lecture de Claude. Revenir au palier 4 tient en deux lignes de
  `packages/data` (`BALANCE.buildQueue.tier` et la table de déblocage).
- **Trois sorties de troupes en même temps**, récoltes, chasses et attaques mélangées comme le
  joueur veut.

## Décision, première partie : la file des bâtiments au palier 1

Choix de Claude, pas du propriétaire.

1. `BALANCE.buildQueue.tier` passe de 4 à 1. L'élément `buildQueue` et l'ordre `unqueue` passent au
   palier 1 avec `build`, dans la seule table de déblocage. La taille (5) et tout le reste ne
   bougent pas.
2. Le tuto « Enchaîner les chantiers » vient juste après « Construire un organite », dans son
   chapitre. Il montre une place libre ou le Noyau : au palier 1, améliorer n'est pas encore
   ouvert, seule une construction peut attendre derrière une autre. Sa récompense suit le chapitre,
   comme pour tous les tutos.
3. La vue en tableau de la lame garde son palier (4). Elle s'ouvrait avec la file des chantiers
   (ADR 0134, ADR 0150) ; elle s'ouvre maintenant avec le Stock, au même palier. La note de mise à
   jour du Plasmide suit la chasse, à ce palier aussi.
4. Ceci remplace l'ADR 0147, point 4, sur un détail : la file n'attend plus le palier 4. Le fait
   affiché par « À savoir » reste « un chantier à la fois », toujours vrai ; la file a son propre
   tuto juste après.
