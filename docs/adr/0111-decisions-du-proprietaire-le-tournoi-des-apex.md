# ADR 0111 — Les décisions du propriétaire : le tournoi des APEX

Date : 2026-12-15 · État : décisions du propriétaire du 15/12/2026. Elles complètent l'ADR 0106
(les APEX de fin de saison) et l'ADR 0108 (12A : le grand pilleur APEX vers le jour 25, le joueur
présent au jour 27). Le lot du plan est BP-05.

## Contexte

Le cahier du 14/12/2026 cite le propriétaire, mot pour mot :

> « on organise un tournois entre les APEX des joueurs pour faire gagner à une alliance le server.
> Celle qui à les meilleurs score dans ces tournois de combats automatiques, gagnent le server et
> seront dans le HALL OF FAME du journal et du journal du prochain server. »

Il avait d'abord répondu « Disons les deux derniers jours » pour le moment du tournoi. Depuis,
l'ADR 0108 fait arriver le joueur présent au jour 27 : sur deux jours, il manquerait le début.

Le 15/12, Claude lui a posé quatre questions. Les questions et les options citées en retrait
simple ci-dessous sont de Claude ; seules les réponses entre guillemets sont de lui.

> 13. La forme du tournoi. B. Tous contre tous : chaque APEX affronte chaque autre APEX et gagne
>     des points.

Il a répondu, mot pour mot :

> « oui, apex + troupes + héros »

> 14. Qui peut entrer (le joueur présent arrive au jour 27). B. Le tournoi a lieu seulement au
>     jour 27, pour que plus de joueurs y soient.

> « oui »

> 15. Le score d'une alliance. B. La somme de tous ses APEX.

> « oui »

> 16. L'armée pendant le tournoi. A. Figée à l'entrée dans le tournoi.

> « oui »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Tous contre tous.** Chaque APEX du serveur affronte chaque autre APEX une fois, en combat
   automatique et sans hasard (ADR 0018). Un combat gagné rapporte des points.
2. **Chaque APEX combat avec lui-même, ses troupes et son héros.** L'APEX est une unité à part
   entière, dessinée avec la charte.
3. **Le tournoi a lieu le jour 27 seulement.** Il remplace « les deux derniers jours ».
4. **Le score d'une alliance est la somme des points de tous ses APEX.** L'alliance au plus
   grand score gagne le serveur et entre au Hall of Fame du journal, et du journal du serveur
   suivant. Un APEX sans alliance joue pour lui seul (cahier du 14/12, question 9 : « Il
   peut ») : il peut entrer au Hall of Fame, sans faire gagner d'alliance.
5. **L'armée est figée à l'entrée dans le tournoi.** Ce qu'elle gagne ou perd ensuite dans la
   partie ne change plus le tournoi.

## Ce qui reste à préciser (propositions de Claude, pas du propriétaire)

La spécification du lot BP-05 précise, sans revenir sur les décisions ci-dessus :

- le moment de l'entrée (début du jour 27 pour qui est déjà APEX, arrivée sur la terre ferme pour
  qui sort des eaux pendant le jour 27) ;
- le barème des points, et comment deux scores égaux se départagent, toujours sans hasard ;
- la place des organismes simulés dans le tournoi.

## Conséquences

- Le plan (BP-05) dit « jour 27 » au lieu de « jours 26 et 27 ».
- Le serveur garde l'armée figée de chaque APEX et rend les combats du tournoi ; le moteur les
  calcule, de la même façon sur chaque appareil (règle B-03).
- Chaque combat du tournoi et le résultat de chaque alliance sont mesurés (règle C-17).
