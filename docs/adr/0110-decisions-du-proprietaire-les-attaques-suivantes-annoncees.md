# ADR 0110 — Les décisions du propriétaire : les attaques suivantes annoncées sur le téléphone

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

Plus tard le même jour, le propriétaire a précisé, mot pour mot :

> « Ca doit annoncer lorsqu'elle sont lancées, pas lorsqu'elles sont programmées, et pareil que
> ce soit un humain ou un bot qui attaque notre cellule »

## Décision

1. **Le joueur absent est prévenu des prochaines attaques d'un rival simulé, pas seulement de la
   première.** Après chaque visite et chaque ordre, le moteur fait avancer la partie sans le
   joueur, attaque après attaque (`notifyMoments`, `packages/core/src/notify.ts`). Pour
   chacune, il prévoit l'instant où elle s'afficherait à l'écran, comme pour la première. Le
   joueur peut donc réagir même après une première attaque subie.
2. **Seules les attaques que l'écran montrerait sont annoncées.** Une attaque remise n'est pas
   annoncée : pendant la nuit protégée, sous un bouclier, ou quand personne autour ne peut
   attaquer (voisins tous humains ou alliés). La suivante, si elle vient, l'est. Aucune attaque
   n'est annoncée après la fin de la saison.
3. **Au plus les 3 prochaines (`NOTIFY.attacksAhead`). Lecture de Claude, pas une parole du
   propriétaire :** il a demandé que les attaques soient annoncées ; Claude a fixé ce plafond.
   À ce jour, les attaques viennent toutes les 5 à 11 heures : 3 attaques couvrent environ un
   jour et demi d'absence. Au-delà, le joueur absent n'est plus prévenu jusqu'à son retour, qui
   refait le calcul. Ce plafond lui est soumis ; la base n'en accepte pas plus de 3 sans une
   nouvelle migration.
4. **L'alerte part quand l'attaque est lancée, pas quand elle est prévue, que l'attaquant
   soit un humain ou un rival simulé.** C'était déjà le cas ; c'est maintenant écrit et testé.
   Le moteur prévoit la prochaine attaque d'un rival simulé des heures à l'avance, mais son
   groupe ne part de sa case qu'au moment où l'écran l'annonce (10 minutes avant
   l'arrivée, 30 avec l'Œil) : l'alerte part à cet instant (test « chaque alerte part au
   lancement de l'attaque », `packages/core/src/notify.test.ts`). L'attaque d'un humain
   prévient à son départ (`attaques_prevenir`, testé dans `supabase/tests/acces.sql`). Le texte
   est le même dans les deux cas : « Une attaque arrive ». La tâche qui envoie passe chaque
   minute : en temps normal, l'alerte part dans la minute qui suit le lancement. Si la file
   déborde (plus de `NOTIFY.batch × NOTIFY.rounds` notifications par passage, ou un passage qui
   dépasse `NOTIFY.roundsBudgetMs`) ou en cas de panne, elle
   part plus tard ; au-delà de `NOTIFY.lateMinutes` de retard, elle ne part plus et elle est
   comptée en retard. Le service d'envoi du téléphone la livre ensuite, sans délai garanti.
5. **La base accepte ces instants** : `prevoir_notifications` (migration
   `20261215000001_notifications_attaques_suivantes.sql`) prend jusqu'à 3 attaques, un bouclier
   et un chantier. Ses paramètres ne changent pas (règle B-11).

## Conséquences

- Avancer la partie a un coût borné (règle B-22) : au plus 12 avances de quelques heures, chacune
  bornée. Mesuré sur la plus grosse partie permise (la plus grosse file de naissances), le calcul
  prend quelques millisecondes. S'il échouait, l'erreur va au journal et la visite ou l'ordre
  répondent quand même (`planNotifications`, `packages/server/src/play.ts`, règle B-07).
- Une attaque annoncée d'avance peut ne pas venir : si le joueur revient et change quelque
  chose, son retour refait le calcul et efface les instants devenus faux. Elle peut aussi faire
  demi-tour sans que le joueur fasse rien, quand son rival est entre-temps tenu par un vrai
  joueur ou devenu un allié (ADR 0105) : la partie avancée par le moteur ne connaît pas encore
  ces changements du monde. C'était déjà vrai pour la première attaque.
- Les notifications restent à choisir dans le jeu (« Une attaque arrive »), sur un téléphone qui
  les permet ; sur iPhone, le jeu doit être installé sur l'écran d'accueil.
