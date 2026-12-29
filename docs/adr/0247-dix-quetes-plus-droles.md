# ADR 0247 — Dix quêtes du jour de plus, surtout d'alliance

Date : 2026-12-28 · État : acceptée (demande et réponse du propriétaire du 28/12/2026) ; les points
marqués « choix de Claude » restent à confirmer en jouant.
Branche `quetes-plus-droles`, partie de `prochaine-version` (`28bbac63`).

Complète l'ADR 0135 (les tâches du jour) et l'ADR 0242 (une quête dit ce qu'elle demande).

Changée en partie par l'ADR 0264 (29/12/2026) : « Chantiers à terminer » et « Améliorez l'organite de votre choix » ne sortent jamais le même jour.

Change en partie l'ADR 0082 : la minute d'« Annuler » d'une évolution se ferme quand le coffre de la quête
qu'elle a finie est pris ou mis de côté à minuit.

Change en partie l'ADR 0240, et avec lui l'ADR 0145 : le jour où le grand pilleur sort des eaux, voir « La sortie du grand pilleur ».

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

| Quête                                                 | Palier | Objectif     | Sort seulement si                                                                     |
| ----------------------------------------------------- | ------ | ------------ | ------------------------------------------------------------------------------------- |
| Ouvrez des coffres de héros                           | 4      | 3            | toujours                                                                              |
| Accélérez un chantier                                 | 7      | 1            | il reste du temps d'accélérateur et un organite peut encore monter                    |
| Lancez une évolution                                  | 7      | 1            | une évolution s'ouvre, une fois finie celle en cours, une heure au moins avant minuit |
| Gagnez une chasse contre un prédateur de l'océan      | 7      | 1            | l'armée peut en battre un à portée ; le Léviathan compte aussi                        |
| Dons à faire à votre alliance                         | 9      | 1 à 3        | on a une alliance, dont une recherche n'est pas pleine                                |
| Dites bonjour dans la discussion de votre alliance    | 9      | 1            | un autre humain est dans l'alliance                                                   |
| Envoyez un émoji dans la discussion de votre alliance | 9      | 1            | un autre humain est dans l'alliance                                                   |
| Aidez vos alliés                                      | 9      | 5            | on a une alliance                                                                     |
| Prenez le cadeau du jour de votre alliance            | 9      | 1            | on a une alliance                                                                     |
| Avancez de _n_ cases vers un allié nommé              | 9      | 5 à 10 cases | un allié de la même zone est assez loin et le trajet assez bon marché                 |

Le tirage pioche d'abord une quête, puis juge si elle est faisable, et en pioche une autre sinon. « Construisez » suit
la même règle que « Accélérez un chantier » : elle ne sort plus quand tout est au plus haut. Le tirage lit les autres
humains : à minuit de saison, l'appareil redemande l'état, le serveur fait foi.

1. **Avancer vers un allié** écrit le nombre de cases et le nom (« Avancez de 5 cases vers Nora »), et un bouton
   montre l'allié sur la carte. « Pas trop cher » (choix de Claude) : une case libre existe, assez proche de lui, et
   10 cases coûtent au plus une heure de production, en sucre et en briques (`BALANCE.quests.approachHours`).
2. **L'allié est choisi au tirage** (un humain d'abord, puis le plus proche) et gardé dans la quête (`toward`), avec sa
   case et la nôtre. Compte le meilleur rapprochement, vers sa case du matin ou celle d'à présent : un allié qui
   s'éloigne ne fait rien perdre. Changer de zone ne la fait pas avancer : elle vise alors un allié de la nouvelle zone,
   depuis la nouvelle case, au même prix maximal. S'il n'y en a aucun, elle garde le
   sien, compté lui aussi depuis la nouvelle case (choix de Claude).
3. **Le bonjour et l'émoji** se reconnaissent sur le serveur, à la lecture de la discussion, dans les messages du joueur
   écrits depuis moins de deux minutes, le même jour de saison. L'envoi n'attend rien ; si la base refuse la partie, la
   lecture suivante recommence. Rien du message n'est gardé dans la partie. Un message refusé ne compte pas. Un mot de
   salut oublié de la liste ne compte pas ; un « bonjour » dans une phrase compte, lettres doublées comprises. Le message
   cité d'un allié ne compte pas. Si ce message contient lui-même des guillemets, ses derniers
   mots peuvent encore compter : c'est rare, et un bonjour ne coûte rien (choix de Claude). Retirer ensuite son message ne défait pas la quête : le bonjour a été dit, et il ne
   coûte rien (choix de Claude).
4. **Lancer une évolution** compte au lancement ; l'annuler dans la minute l'efface, si c'est ce lancement qui a compté.
   Prendre le coffre, ou passer minuit, ferme la minute de ce lancement-là, pas d'un autre : pas de coffre gratuit
   (choix de Claude).
5. **Sauvegarde version 47** : les dix noms nouveaux, `toward` (l'allié visé) et `launch` (l'évolution qui a compté).
   Une partie de la version 46 ne change que de numéro et garde ses quêtes du jour.
6. **Mesure (C-17)** : chaque coffre de tâche pris le jour même compte sous le nom de sa quête ; ceux rangés à minuit
   ne sont pas comptés, et les quêtes d'avant comptent ensemble. Un gardien les lit avec les autres gestes.

## La sortie du grand pilleur

Avec les dix quêtes, dans le monde 55, le grand pilleur a tout au rang 20 au jour 24, comme avant, mais sort des eaux au jour 26. L'ADR 0240
le refusait à qui finit au jour 24. La session qui coordonne a demandé au propriétaire, le 28/12/2026, mot pour mot :

> « Es-tu d'accord pour que le plus gros pilleur puisse sortir des eaux au jour 26 dans un monde d'essai sur huit au plus, même s'il a tout
> fini au jour 24 ? »

Sa réponse, mot pour mot (l'autre question portait sur la récolte automatique) :

> « Oui aux deux »

**Ce qui change, et rien de plus**, dans les huit mondes de `pnpm test:mondes` : le grand pilleur sort des eaux au jour 25 au plus tard dans
sept mondes sur huit au moins ; un monde au plus peut sortir au jour 26, qu'il ait tout fini au jour 24 ou 25 ; jamais après. Finir au jour 25
reste permis dans un monde sur huit au plus, et le récolteur ne peut finir le même jour que lui que dans ce monde-là (ADR 0240).

Deux contrôles : `packages/bots/mondes/saison.ts` (chaque monde, jour 26 au plus) et `packages/bots/mondes/equilibre.test.ts` (les huit ensemble,
un au plus au jour 26).

## Conséquences

- Le tirage du jour change à partir du premier minuit, pour tous, dès le palier 4. L'empreinte figée des naissances
  (`births.test.ts`) a été refaite : la façon de tirer change aussi. Avec l'ancien tirage, les anciennes empreintes passent.
- Les défis ne changent pas, mais ils ont leur propre tirage : celui du jour peut être un autre qu'avant.
- Les robots font aussi les dons et le rapprochement (`packages/bots/src/quest-orders.ts`) : sans cela, ils n’en finissaient
  presque aucun, ce qu’un joueur ne ferait pas. Aucun prix, aucun monde ne change ; une seule borne change, celle de la section au-dessus.
- Équilibrage : voir `docs/equilibrage/journal.md`, 28/12/2026.
