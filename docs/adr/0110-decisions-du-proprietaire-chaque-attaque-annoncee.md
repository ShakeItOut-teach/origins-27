# ADR 0110 — Les décisions du propriétaire : chaque attaque annoncée sur le téléphone

Date : 2026-12-15 · État : demande du propriétaire du 15/12/2026. Elle complète l'ADR 0083 (les
notifications sur le téléphone).

## Contexte

Le propriétaire a écrit qu'il n'avait pas reçu sur son téléphone l'annonce d'une attaque contre
lui. Claude a relu le code et lui a décrit deux manques. Les phrases citées en retrait simple
ci-dessous sont de Claude :

> Plusieurs attaques de rivaux pendant que tu es absent. La première est annoncée. Les suivantes
> ne sont prévues qu'à ton prochain passage dans le jeu.

Il a répondu, mot pour mot :

> « Elles devraient quand même etre annoncées dès le début du lancement de l'attaque. Que l'on
> puisse réagir même après la première subi »

> Un vrai joueur t'attaque. Ce cas n'est pas prévu du tout : seules les attaques des rivaux du jeu
> sont annoncées sur le téléphone.

Il a répondu, mot pour mot :

> « Cela doit être stipulé aussi. »

Ce qui n'est pas entre guillemets n'est pas de lui.

Le second constat de Claude était faux. Depuis l'ADR 0083, la base prévient elle-même le défenseur
dès qu'une attaque d'un autre humain part (le déclencheur `attaques_prevenir`, testé dans
`supabase/tests/acces.sql`). Rien n'est à changer pour ce cas. Claude l'a dit au propriétaire.

## Décision

1. **Le joueur absent est prévenu de chaque attaque d'un rival simulé, pas seulement de la
   prochaine.** Après chaque visite et chaque ordre, le moteur fait avancer la partie sans le
   joueur, attaque après attaque (`notifyMoments`, `packages/core/src/notify.ts`). Il prévoit
   l'instant où chacune s'afficherait à l'écran, comme pour la première. Le joueur peut donc
   réagir même après une première attaque subie.
2. **Au plus `NOTIFY.attacksAhead` attaques (3)**, à ce jour de 5 à 11 heures d'intervalle, soit
   un jour et demi d'absence environ. Le joueur qui revient refait le calcul. Une attaque qui
   tomberait pendant sa nuit protégée n'est pas annoncée, comme avant ; la suivante l'est.
   Aucune attaque n'est annoncée après la fin de la saison.
3. **La base accepte ces instants** : `prevoir_notifications` (migration
   `20261215000001_notifications_attaques_suivantes.sql`) prend jusqu'à 3 attaques, un bouclier
   et un chantier. Ses paramètres ne changent pas (règle B-11).

## Conséquences

- Avancer la partie a un coût borné (règle B-22) : au plus 6 avances, chacune bornée. Mesuré sur
  la plus grosse partie permise (la plus grosse file de naissances), le calcul prend environ 4 ms.
- Une attaque prévue d'avance peut ne pas venir, si le joueur revient et change quelque chose.
  C'était déjà vrai pour la première. Son retour refait le calcul et efface les instants
  devenus faux.
- Les notifications restent à choisir dans le jeu (« Une attaque arrive »), sur un téléphone qui
  les permet ; sur iPhone, le jeu doit être installé sur l'écran d'accueil.
