# ADR 0261 — Un concours fini garde la progression de chaque joueur

Date : 2026-12-29 · État : acceptée. La réparation est un **choix de Claude, à confirmer** par le propriétaire.
Branche `concours-juste`, partie de `main`. Répare un défaut déjà en ligne, trouvé par la revue de `coffres-du-concours`.
Complète l'ADR 0015 : la vitrine garde un champ de plus, `ended`. Une migration, aucun écran, aucun chiffre d'équilibre,
aucun format de partie : la sauvegarde reste en version 49.

## Contexte

Le concours de la semaine se juge joueur par joueur, à la première visite de chacun après la fin. Le serveur compare alors sa
progression à celle des autres, lue dans leur vitrine. Or une vitrine ne disait que la progression de la semaine **en cours** :
dès qu'un joueur revenait, la sienne passait à la semaine suivante, et il comptait pour 0 dans le concours fini.

Le dernier à ouvrir le jeu passait donc devant tous les autres joueurs, même moins bon qu'eux. Attendre rapportait.
Les Spécimens ne sont pas touchés : leur progression se recalcule.

## Décision

1. **Chaque joueur compte avec sa progression à sa dernière visite avant la fin, qu'il soit déjà revenu ou non.** L'ordre des
   retours ne change plus rien à la progression des autres.
2. **La base la garde.** `montrer_vitrine` (migration `20261228000000`) remplace la vitrine en une seule instruction. Quand la
   nouvelle porte une semaine plus grande, elle range l'ancienne progression dans `ended`, un nombre par semaine finie :
   `{"0": 500, "1": 30}`. Sinon, `ended` passe tel quel. Même nom, mêmes paramètres, mêmes droits.
3. **Le moteur la lit** (`organismsProgress`) : la progression en cours si la vitrine est de cette semaine-là, sinon celle de
   `ended`, sinon 0. `readCrowd` ne garde que les semaines de la saison et des entiers positifs ; un champ abîmé est laissé de
   côté, la vitrine reste. L'empreinte de la foule le compte aussi (B-30).

Le moteur juge toujours seul : la base déplace un nombre, elle ne calcule ni rang ni gain (B-03). Elle le fait parce qu'elle seule
peut lire l'ancienne vitrine et écrire la nouvelle d'un seul coup (B-06).

## Les cas étudiés

- **Absent pendant deux concours** : sa progression du premier est gardée ; il compte 0 au second, où il n'a pas joué. Et quand
  il est jugé, les deux semaines des autres se lisent encore : garder le dernier concours seulement ne suffirait pas.
- **Jamais revenu** : sa vitrine reste, comme avant.
- **La place change de joueur** : le nouveau n'hérite de rien. Une partie passée à un compte garde tout.
- **Une écriture en retard** (semaine plus petite) ne range rien et n'efface pas `ended`.
- **Une fin de concours franchie avant la migration** : la progression était déjà effacée, on ne peut pas la retrouver. Qui est
  dans ce cas compte 0 pour ce concours-là, une seule fois. Le premier concours finit le 29/12/2026 à 15 h 54 UTC, d'après
  l'ouverture de la saison : en ligne avant, personne n'est dans ce cas.
- **Le dernier concours**, qui finit avec la saison : la partie se ferme au même instant, sa vitrine ne dit plus de semaine et
  sa progression n'est pas gardée. Le rang annoncé peut donc encore être trop bon. Accepté : le coffre ne s'ouvre plus.

**Accepté, inchangé** : le joueur jugé compte tout jusqu'à la fin, les autres jusqu'à leur dernière visite. Deux joueurs peuvent donc
encore se croire premiers, comme pour la ligue de minuit (ADR 0250).

## Deux versions en même temps (C-16)

La migration part avant le serveur. Un ancien serveur et un ancien site ignorent `ended`. Un nouveau serveur devant une vitrine
sans `ended` compte 0, comme avant.

## Ce que les autres voient (B-18)

Rien de neuf : `ended` ne porte que la progression au concours, que chaque appareil recevait déjà pour tous les joueurs de
l'océan. Elle est seulement gardée plus longtemps. Quatre nombres au plus par vitrine, effacés avec la saison (B-13).

## Écarté

- **Que le serveur relise l'ancienne vitrine avant d'écrire la nouvelle** : lire puis écrire en deux appels (B-06), avec une foule
  vieille d'une minute. Le champ reculerait ou disparaîtrait.
- **Garder la progression finie dans la partie** : la sauvegarde changerait de version, et un joueur compterait plus après son
  retour qu'avant. L'ordre des visites jouerait encore.
- **Juger tout l'océan à la fin** : il faudrait calculer 500 parties d'un coup (ADR 0250).

## Contrôles

- `packages/server/src/router-contest.test.ts` : le joueur jugé après un rival déjà revenu reste deuxième.
- `packages/core/src/contest-ended.test.ts` : même rang avant et après le retour du rival, deux concours manqués, champ abîmé.
- `supabase/tests/acces.sql`, partie 7 bis : neuf écritures de vitrine à la suite. Lu par la CI seulement.
