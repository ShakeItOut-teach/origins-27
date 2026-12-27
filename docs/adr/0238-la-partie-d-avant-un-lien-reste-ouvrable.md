# ADR 0238 — La partie jouée avant un lien reste ouvrable

Date : 2026-12-27 · État : proposée ; rien ici n'est une phrase du propriétaire, tout est « choix de Claude, à confirmer ». Branche
`partie-d-avant-gardee`, partie de `prochaine-version` (62aee8d3).

Suite des ADR 0018, 0209, 0218 et 0222. Aucune migration, aucune règle du livre changée, aucune dépendance.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement.

## Contexte

Un joueur commence une partie A sans compte, puis donne un courriel qui a déjà une partie B. Le lien ouvre B, et l'appareil demande au serveur d'y
amener A (`/reprendre`). B a déjà été récoltée : `reprendre_partie` refuse, à raison, et le serveur répond **200 `{ "moved": false }`**. L'appareil ne
lisait pas cette réponse et vidait la seule clé de A. A restait entière dans la base, mais plus personne ne pouvait l'ouvrir : un compte sans courriel
n'a pas d'autre clé que celle de son navigateur. Rien ne le disait au joueur.

Même perte quand le serveur ne reconnaît plus la session de A, **400 `{ "error": "ancien" }`** : l'appareil vidait la clé aussi.

## Décision

1. **Le serveur dit si une partie reste derrière.** `/reprendre` répond `{ moved, kept }`. `kept` est vrai si A n'est pas amenée, n'est pas le même
   compte, et a été récoltée au moins une fois (le seuil de `reprendre_partie`). Une partie illisible compte comme gardée. Si la lecture échoue :
   500, et l'appareil redemande à la visite suivante.
2. **L'appareil n'oublie A que si le serveur dit l'avoir amenée, ou qu'il n'y a rien à garder** (`kept` faux). Dans tout autre cas, 400 et champ absent
   compris, il range sa session dans `o27.parties-gardees.v1`. Le téléphone neuf qui retrouve sa partie n'a rien récolté : il ne voit aucune fenêtre.
3. **Le joueur le sait, avant et après.** Avant : la phrase sous « Recevoir le lien » dit que la partie d'ici restera gardée. Après : une seule fois,
   une fenêtre dit laquelle s'ouvre, que l'autre n'est pas effacée, et où elle est. « Continuer » est le premier bouton.
4. **Il peut en changer.** La fenêtre et les Réglages ouvrent la partie gardée ; celle du moment prend alors sa place. Aucune des deux n'est effacée, sur
   l'appareil comme au serveur.
5. **La liste est écrite avant la session.** Pendant l'échange, les deux parties sont sur l'appareil à chaque instant. Si l'appareil refuse d'écrire,
   rien ne change ; pendant un retour de lien, la clé d'avant reste en place et la visite suivante réessaie.
6. **Aucun jeton n'est présenté par deux onglets.** Le transfert a son propre verrou (`o27.session.precedente`) : l'appel qu'il fait peut prendre celui de
   la session, qui ne se prend pas deux fois. Rouvrir prend celui de la session. Si le joueur change dans un onglet, l'autre se recharge.
7. **Une session gardée que le serveur refuse** se dit (« Votre autre partie ne s'ouvre plus ») et quitte la liste quand le joueur ferme le message.
8. **Repartir de zéro ou supprimer son compte n'oublie plus un transfert en attente** : ce n'est pas la même partie. Un second lien ouvert pendant
   l'attente la range aussi.

## Écarté

- **Demander avant l'échange laquelle garder** : l'appareil ne sait qu'un courriel a une partie que par le refus du service des comptes, et ne sait pas
  si elle est commencée. Un écran de choix en plus, pour un cas rare, alors qu'on peut revenir en arrière.
- **Effacer la partie non choisie** : le propriétaire l'a demandé pour le passage par code (ADR 0237), pas pour le retour d'un lien.
- **Fusionner les deux parties** : une règle du jeu, pas une réparation.

## Coûts acceptés

- **Un appareil peut garder deux parties.** On n'en joue qu'une à la fois, mais chacune occupe sa place dans le monde. Le défaut les laissait déjà
  toutes les deux au serveur. À confirmer par le propriétaire.
- **La partie gardée ne vit que dans ce navigateur** tant qu'elle n'est pas liée à un autre courriel : vider ses données la perd, comme toute partie
  sans courriel.
- **Les parties déjà perdues de vue avant cette version ne reviennent pas** : leur clé n'est plus nulle part.
- **Les notifications** restent au compte qui les a demandées, comme avant.

## Mesure (C-17)

`keptGameSeen` (fenêtre montrée) et `keptGameOpened` (partie rouverte), parmi les gestes du site. Beaucoup de réouvertures diraient que le joueur voulait
l'autre partie : il faudrait alors demander avant.

## Contrôles

- `packages/client/src/game/keptGames.test.ts` : le cas de départ, qui échouait avant ; aller et retour ; visites suivantes sans nouvelle demande ;
  panne et réponse perdue à chaque appel ; deux onglets ; stockage plein, absent ou abîmé (F-19) ; second lien ; nouvelle partie.
- `packages/client/src/ui/KeptGame.test.ts` : la fenêtre et la ligne des Réglages, avec attente, panne et partie qui ne s'ouvre plus.
- `packages/server/src/router.test.ts` : la réponse `kept`, et le 500 si la lecture échoue.
- `node scripts/essais/partie-gardee.cjs <adresse> [dossier] [état] [langue]` : neuf états dans un vrai navigateur, à 375, 412 et 1280 px, avec un faux
  serveur (`VITE_SERVER=on`).
