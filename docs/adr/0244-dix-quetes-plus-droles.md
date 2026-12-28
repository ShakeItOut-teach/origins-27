# ADR 0244 — Dix quêtes du jour de plus, surtout d'alliance

Date : 2026-12-28 · État : acceptée (demande et réponse du propriétaire du 28/12/2026) ; les points
marqués « choix de Claude » restent à confirmer en jouant.
Branche `quetes-plus-droles`, partie de `prochaine-version` (`28bbac63`).

Complète l'ADR 0135 (les tâches du jour) et l'ADR 0242 (une quête dit ce qu'elle demande).

## Contexte

Le propriétaire, le 28/12/2026, mot pour mot :

> « Ensuite, peux tu rajouter 10 quêtes possibles à la liste de quêtes qui sont plus fun ? Quand on entre dans une
> alliance avec les dons, envoyer un bonjour à dans le chat, envoyer un émoji dans le chat d'alliance, se rapprocher
> d'un allié de son alliance, accélérer un chantier... Et d'autres ... »

Claude a montré une liste de dix quêtes et a demandé :

> « Est-ce que je code ces dix quêtes telles quelles ? »

Sa réponse, mot pour mot :

> « se rapprocher d'un allié, seulement si le trajet ne coûte pas trop cher précise dans le jeu. Ex : " avancer de 5
> cases vers x" »

## Décision

| Quête                                                 | Palier | Objectif     | Sort seulement si                                                     |
| ----------------------------------------------------- | ------ | ------------ | --------------------------------------------------------------------- |
| Ouvrez des coffres de héros                           | 4      | 3            | toujours                                                              |
| Accélérez un chantier                                 | 7      | 1            | il reste du temps d'accélérateur                                      |
| Lancez une évolution                                  | 7      | 1            | une évolution est ouverte et la place se libère                       |
| Gagnez une chasse contre un prédateur de l'océan      | 7      | 1            | l'armée peut en battre un à portée                                    |
| Dons à faire à votre alliance                         | 9      | 1 à 3        | on a une alliance                                                     |
| Dites bonjour dans la discussion de votre alliance    | 9      | 1            | un autre humain est dans l'alliance                                   |
| Envoyez un émoji dans la discussion de votre alliance | 9      | 1            | un autre humain est dans l'alliance                                   |
| Aidez vos alliés                                      | 9      | 5 à 10       | on a une alliance                                                     |
| Prenez le cadeau du jour de votre alliance            | 9      | 1            | on a une alliance                                                     |
| Avancez de _n_ cases vers un allié nommé              | 9      | 5 à 10 cases | un allié de la même zone est assez loin et le trajet assez bon marché |

1. **Avancer vers un allié** écrit le nombre de cases et le nom (« Avancez de 5 cases vers Nora »), et un bouton
   montre l'allié sur la carte. « Pas trop cher » (choix de Claude) : une case libre existe, assez proche de lui, et
   10 cases coûtent au plus une heure de production, en sucre et en briques (`BALANCE.quests.approachHours`).
2. **L'allié est choisi au tirage** (un humain d'abord, puis le plus proche) et gardé dans la quête (`toward`), avec sa
   case et la nôtre. Compte le meilleur rapprochement, vers sa case du matin ou celle d'à présent : un allié qui
   s'éloigne ne fait rien perdre. Changer de zone finit la quête, sinon elle resterait bloquée (choix de Claude).
3. **Le bonjour et l'émoji** se reconnaissent sur le serveur, après l'écriture du message. Rien du message n'est gardé
   dans la partie. Un message refusé ne compte pas. Une panne de la quête n'empêche jamais le message de partir (B-07).
   Un mot de salut oublié de la liste ne compte pas ; un « bonjour » dans une phrase compte.
4. **Lancer une évolution** compte au lancement ; l'annuler dans la minute l'efface. Prendre le coffre, ou passer
   minuit, ferme cette minute : pas de coffre gratuit (choix de Claude).
5. **Sauvegarde version 47** : les dix noms nouveaux et `toward`. Une partie de la version 46 ne change que de numéro
   et garde ses quêtes du jour.
6. **Mesure (C-17)** : chaque coffre de tâche pris compte sous le nom de sa quête ; les quêtes d'avant comptent
   ensemble. Un gardien les lit avec les autres gestes.

## Conséquences

- Le tirage du jour change à partir du premier minuit, pour tous, dès le palier 4. L'empreinte figée des naissances
  (`births.test.ts`) a été refaite : sans les dix quêtes, l'ancienne passe à l'identique.
- Les défis ne changent pas.
- Les robots font aussi les dons et le rapprochement (`packages/bots/src/quest-orders.ts`) : sans cela, ils n’en finissaient
  presque aucun, ce qu’un joueur ne ferait pas. Aucune borne, aucun prix, aucun monde ne change.
- Équilibrage : voir `docs/equilibrage/journal.md`, 28/12/2026.
