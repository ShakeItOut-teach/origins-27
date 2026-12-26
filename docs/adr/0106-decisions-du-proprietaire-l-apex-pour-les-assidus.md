# ADR 0106 — Les décisions du propriétaire : l'APEX récompense les joueurs assidus

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026. Ce changement écrit la décision.
Elle complète l'ADR 0104 (quatorze bâtiments, un APEX sans calendrier).

Remplacé en partie par l'ADR 0115 (15/12/2026) : le coffre de l'APEX (`apex.rewards`).

## Contexte

L'ADR 0104 a fixé le but : les meilleurs ont tous leurs bâtiments au rang 20, puis l'APEX, vers
le jour 22 à 24 (décision 1A). L'agent `equilibrage` a mesuré, avec les robots, le réglage du lot 3
(rotation du Noyau, rangs de troupes, rangs 13 à 20 moins chers). Avec ce réglage :

- le joueur très présent a tout au rang 20 au jour 21 et sort des eaux au jour 22 ;
- le joueur qui vient trois fois par jour sort au jour 26 ou 27 (9 saisons sur 10) ;
- le joueur qui vient deux fois par jour, et celui qui arrive au jour 18, n'ont pas l'APEX.

Aucun réglage essayé ne les y amène sans donner l'APEX au très présent avant le jour 20.

Deux questions lui ont été posées, puis une troisième. Les questions et les options sont écrites par Claude, pas par
lui :

7. Ceux qui viennent deux fois par jour, ou qui arrivent après le jour 18, n'auront pas l'APEX
   cette saison. A : d'accord, l'APEX récompense les joueurs assidus (recommandé) ; B : non, on
   raccourcit encore, même si les très présents l'ont plus tôt.
8. La sortie des eaux dure 24 h aujourd'hui. A : on garde 24 h, le joueur de passage sort au
   jour 27, 9 fois sur 10 (recommandé) ; B : 12 h, il sort au jour 26 à coup sûr, et le très
   présent dès le jour 21.

Il a répondu, mot pour mot, devant l'option A de la question 7 :

> « oui très bien »

et devant l'option A de la question 8 :

> « oui »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **7A — l'APEX récompense les joueurs assidus.** Le réglage du lot 3 est gardé tel que mesuré :
   le joueur qui vient deux fois par jour, ou qui arrive tard, n'a pas l'APEX cette saison. La
   saison ne raccourcit pas davantage.
2. **8A — la sortie des eaux garde ses 24 heures.**

Une troisième question, écrite par Claude, lui a demandé si sa deuxième réponse « 1A » à l'ADR
0104 voulait dire 2A : plus de date pour la terre ferme. Il a répondu, mot pour mot :

> « Oui, 2A »

3. **2A confirmé — plus de date pour la terre ferme.** La lecture de l'ADR 0104 devient sa
   décision. La date se retire avec le nouvel APEX (tous les organites au rang 20), dans le même
   lot : retirée seule, elle donnerait l'APEX d'aujourd'hui (Noyau 15) vers le jour 12.

## Conséquences

- Le lot 3 code le réglage mesuré : rotation du Noyau, rangs de troupes par les bâtiments et la
  recherche au Réticulum, rangs 13 à 20 moins chers, file de cinq chantiers, organismes simulés
  renforcés.
- `BALANCE.apex` garde sa sortie des eaux de 24 heures.
- Le lot du nouvel APEX (plan, BP-04) retire la date de la terre ferme (`UNLOCKS[12].minDay`).
