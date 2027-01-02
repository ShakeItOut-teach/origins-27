# ADR 0284 — Décision du propriétaire : toucher la cellule ne donne plus rien

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Retire la récolte au doigt, présente depuis le premier jour, et change le point 9 de
l'ADR 0279. Change en partie l'ADR 0151 (§ 1 et § 4 : la cellule touchée ne récolte plus).

## Contexte

Le propriétaire, le 01/01/2027, mot pour mot :

> « On enleve le cookier clicker, enlever la phrase qui dit "cliquez sur la cellule" ça n'a aucun intérêt
> pour notre type de jeu »

## Décision

1. **Plus aucun gain au toucher.** La phrase, l'astuce, la voie « Touchez votre cellule » de la fiche de l'ATP,
   le tuto « Récolter », la mesure « par toucher », son chiffre, son son et l'alerte de réserve pleine
   disparaissent. La cellule frissonne encore sous le doigt. Toucher le Noyau l'ouvre comme avant.
2. **La partie naît avec 20 ATP et 15 lipides** (`BALANCE.birth`). C'est de quoi bâtir la Mitochondrie, et rien d'autre
   ne se paie avec : personne ne peut se bloquer. Avec 2 ATP et 1 lipide, la récompense du tuto retiré, qui refuse
   le guide attendait la carte 23,5 minutes au lieu de 17 ; il l'a maintenant à 15. Le reste de la réserve, une
   fois le Noyau payé, améliore la Mitochondrie aussitôt : c'est cela qui rattrape le temps.
3. **Jamais bloqué sans ATP.** La Mitochondrie annulée rend tout ; bâtie, elle produit seule ; et une récolte sur la
   carte ne coûte que de l'énergie, même quand une grande armée mange toute la production.
4. **La quête « récoltez du sucre » compte la carte**, et ne se tire plus le même jour que sa jumelle. La retirer
   dérangeait le tirage des autres et un seuil de la saison (voir le journal).
5. **L'ordre `harvest` reste lisible et ne fait rien** : un site resté ouvert l'envoie sans erreur, sans gain et sans casser sa
   partie. Sa demande de récompense « Récolter » est refusée proprement. Les parties gardées relisent cette récompense.
6. **`counters.harvests` ne compte plus rien mais reste à 1 dès le premier bâtiment** : le serveur s'en sert pour savoir
   qu'une partie a été jouée, et ne jamais l'écraser.
7. **Une partie née avant, sans rien bâtir**, reçoit la réserve de naissance à sa première lecture (version 57, déjà
   dans ce lot).
8. **À la première chasse et à la première attaque, on touche « Chasser » ou « Attaquer » tout de suite** : la fiche est
   déjà sur « Tout ». Avec les dix cellules, aucune première chasse n'est perdue sur 2 880 départs.

## Conséquences

- Le chapitre « Construire » ouvre le guide.
- Le joueur qui refuse le guide, et ses récompenses, atteint la carte un peu plus tôt qu'avant : les chiffres sont dans
  le journal d'équilibrage du même jour.
- Le compteur des touchers (`tapBudgetAt`) quitte la partie : une partie d'avant qui le porte se relit, et il n'est plus
  réécrit. La version de sauvegarde reste 57.
- Une vieille partie déjà bâtie, mais dont le compteur de bâtiments est à 0, ne reçoit pas la réserve de naissance.
