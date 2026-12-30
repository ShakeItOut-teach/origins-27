# ADR 0111 — Les décisions du propriétaire : le tournoi des APEX

Date : 2026-12-15 · État : décisions du propriétaire du 15/12/2026. Elles complètent l'ADR 0106
(les APEX de fin de saison) et l'ADR 0108 (12A : le grand pilleur APEX vers le jour 25, le joueur
présent au jour 27). Le lot du plan est BP-05.

Remplacé en partie par l'ADR 0170 (23/12/2026) : le héros du tournoi est celui du joueur, venu des
coffres ; le compagnon n'existe plus.

Complété par l'ADR 0228 (27/12/2026) : le classement, le Hall of Fame et le podium montrent le nom choisi, ajouté à la lecture ; la ligne gardée ne
porte que l'espèce.

Précisé par l'ADR 0266 (29/12/2026) : à armée égale, chaque lignée se juge avec le héros que le jeu lui permet ; ce que gagne chacune y est mesuré.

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

## Les précisions du 15/12 (questions 17 à 28)

Claude a ensuite posé douze questions, tirées de la spécification
(`docs/specs/2026-12-15-tournoi-des-apex.md`). Les questions et les options sont de Claude ; seules
les réponses entre guillemets sont du propriétaire, mot pour mot.

> 17. Quand un APEX entre-t-il dans le tournoi ? C. Tous ensemble, à la fermeture.

> « oui »

> 18. Comment se joue un combat, et combien rapporte-t-il ?

> « Alors, on fait le combat 1, attaque sur défense, qui gagne ? 1 point pour le gagnant, puis
> inversion, remise à 0 des troupes (celle qui étaient lors de l'inscription) défense attaque, 1
> point pour le victorieux, puis 1 point pour celui qui a le plus de troupes restantes les deux
> combats effetués. Ce qui veut dire qu'il n'y aura pas d'égalité. Soit c'est 2/1 ou 3/0 etc etc,
> ca va c'est clair ? »

> 19. Deux APEX ont autant de points : qui passe devant ?

> « Besoin de répondre avec ma réponse 18 ? Je n'y vois pas l'intéret »

> 20. Les organismes simulés du jeu jouent-ils le tournoi ?

> « Dans l'idée oui pour l'instant. S'il y a plus de joueurs (50 mini) alors non. et ça ne compte
> pour les les alliances. »

> 21. « Le serveur », c'est quoi ? A. Un monde de 500 organismes : chaque monde a son tournoi et
>     son vainqueur.

> « oui »

> 22. Quelle alliance reçoit les points d'un APEX ? A. Celle qu'il a en entrant dans le tournoi.

> « Oui, celle dont l'APEX est le membre de l'alliance. »

> 23. Que fait le héros dans le tournoi ? B. Il combat aussi comme une unité à lui, à côté de
>     l'APEX et des troupes.

> « oui, un peu comme le chien de compagnie de l'homme, il ajoute des dégats des stats et des
> bonus »

> 24. Un combat du tournoi fait-il perdre des cellules ? A. Non : chaque combat repart de l'armée
>     entière, et la partie ne perd rien.

> « Non rien. »

> 25. Qui entre au Hall of Fame ? A. L'alliance gagnante avec ses APEX, et le meilleur APEX du
>     tournoi.

> « oui »

> 26. Combien de temps le Hall of Fame reste-t-il dans le journal ? B. Pour toujours, la dernière
>     saison en tête.

> « oui »

> 28. Les armées figées du tournoi sont-elles effacées 30 jours après la fin de la saison ? A. Oui.
>     Le Hall of Fame, lui, reste.

> « oui »

Ce qui en découle :

6. **Tous les APEX entrent ensemble, à la fermeture du monde** (17C). L'armée figée est celle de
   la partie figée à la fermeture.
7. **Une rencontre, trois points** (18). Premier combat : l'un attaque, l'autre défend ; 1 point
   au vainqueur. Les deux armées repartent de leur état d'entrée, les rôles s'inversent ; 1 point
   au vainqueur. Puis 1 point à celui à qui il reste le plus de troupes, les deux combats
   additionnés. Une rencontre finit donc à 3 points contre 0, ou 2 contre 1.
8. **Le départage de deux totaux égaux** (19). Le propriétaire n'en voit pas l'intérêt : une
   rencontre n'a pas d'égalité. Deux APEX peuvent pourtant finir le tournoi avec le même total, et
   il faut alors un seul « meilleur APEX » (décision 10). Claude retient, sans hasard : celui qui a
   gagné leur rencontre, puis le premier sorti des eaux, puis la plus petite place dans l'océan.
   Ce choix est de Claude.
9. **Les organismes simulés jouent tant que le monde a moins de 50 joueurs** (20). Leurs points ne
   comptent pour aucune alliance.
10. **Un serveur est un monde de 500 organismes** (21) ; chaque monde a son tournoi et son
    vainqueur. **Les points d'un APEX vont à l'alliance dont il est membre en entrant** (22).
    **Le Hall of Fame reçoit l'alliance gagnante avec ses APEX, et le meilleur APEX du tournoi**
    (25), **et il y reste pour toujours, la dernière saison en tête** (26).
11. **Le héros combat comme une unité à lui** (23), à côté de l'APEX et des troupes : il ajoute
    des dégâts, des statistiques et des bonus.
12. **Le tournoi ne coûte rien à la partie** (24). **Les armées figées sont effacées avec les
    autres données de la saison** ; le Hall of Fame reste (28).

> 27. Le podium de la saison change-t-il ? B. Le podium garde la puissance, et le Hall of Fame
>     s'ajoute à côté.

> « oui »

13. **Le podium de la saison ne change pas** (27) : il classe toujours les alliances par la
    puissance de leurs membres. Le Hall of Fame du tournoi s'ajoute à côté.

Après le réglage par les robots (journal d'équilibrage, 15/12), Claude a signalé qu'à armées
égales une lignée perd toujours toutes ses rencontres, et a demandé :

> 30. Ajoute-t-on un contre en cercle entre les lignées ? A. On laisse ainsi : l'armée compte bien
>     plus que la lignée. B. On ajoute un contre en cercle entre les lignées.

Il a répondu, mot pour mot :

> « 30A : pas de contre »

14. **Pas de contre entre les lignées** (30). Une lignée donne seulement sa part d'attaque et de
    défense à l'APEX ; l'armée décide bien plus que la lignée.

Pour le pictogramme de l'APEX en unité, Claude a montré au propriétaire une planche de quatre
façons, A à D (le détail est dans l'ADR 0116 ; les lettres et leurs textes sont de Claude), dont C,
sa gravure de la lignée simplement réduite. Il a répondu, mot pour mot :

> « Proposition C. Mais quand un APEX est dans l'armée, les cellules filles deviennent 2x plus
> petites. »

15. **L'APEX se montre par la gravure de sa lignée** (ADR 0116). Dans les listes du tournoi
    (classement, rencontres, membres du Hall of Fame, ce qui est entré au tournoi), il est son icône
    d'unité, `ApexUnitIcon` : une vignette de 64 px tirée de sa gravure (`public/apex/icon/`),
    à la taille d'une cellule fille. Dans les grandes vues (son APEX, le meilleur du monde), il est
    sa planche, `ApexEngraving` (`public/apex/*.webp`). La seconde moitié de la réponse est faite
    dans ce même lot, par l'ADR 0116 et la charte : dans une armée où marche un APEX, les cellules
    filles se montrent deux fois plus petites (`TroopIcon` `small`), comme dans le bloc « Ce qui
    est entré au tournoi ».

## Conséquences

- Le plan (BP-05) dit « jour 27 » au lieu de « jours 26 et 27 ».
- Le serveur garde l'armée figée de chaque APEX et rend les combats du tournoi ; le moteur les
  calcule, de la même façon sur chaque appareil (règle B-03).
- Chaque combat du tournoi et le résultat de chaque alliance sont mesurés (règle C-17).
