# ADR 0251 — « Accélérer de 1 h » nomme le chantier qu'il vise

Date : 2026-12-28 · État : proposée ; un correctif de la revue, sans demande nouvelle du propriétaire. Ce qui n'est pas de lui est
marqué « choix de Claude, à confirmer ». Branche `claude/o27-heure-nomme-chantier`, partie de `prochaine-version`.

Change en partie l'ADR 0219, points 5 à 7 : l'ordre « une heure » nomme lui aussi son travail. Change en partie l'ADR 0244, point 6 :
« Accélérer de 1 h » nomme désormais le travail visé, comme « Finir », et un accélérateur refusé parce que son travail n'est plus en
cours se dit, sous les boutons ouverts. Aucun chiffre d'équilibre, aucune règle du livre, aucune
dépendance, aucune migration ; la sauvegarde ne change pas de version.

Complété par l'ADR 0255 (2026-12-28) : la recherche d'un niveau des cellules filles est une troisième cible, avec sa propre phrase.

## Contexte

La revue de « Finir depuis la file » (ADR 0244) a relevé ce point (T1-10) : l'ordre « Accélérer de 1 h » (`useBoost` sans `through`) ne
nomme pas le chantier visé. Touché au moment où le chantier en cours finit, ou parti en retard sur un réseau lent, il arrive quand le
chantier suivant de la file est déjà en tête, et il lui prend une heure. Cela vaut depuis la fiche de l'organite, depuis le stock et depuis
la ligne en tête de la file. « Finir » et « tout dépenser » nomment déjà leur travail et sont refusés dans ce cas (ADR 0219, point 6).

La session qui coordonne a posé la question au propriétaire, mot pour mot :

> « Le corriger touche le moteur et le serveur. Où le corriger ? »

Sa réponse, mot pour mot :

> « Dans une branche à part (Recommandé) »

C'est une réponse sur la façon de livrer, pas sur le contenu du correctif.

## Décision

1. **Le but `hour` entre dans `through`** (`BOOST_GOALS`, `packages/data/src/ids.ts`), à côté de `finish` et `all`. Le schéma de l'ordre
   que le serveur vérifie (`OrderSchema`, `packages/data/src/orders.ts`) l'accepte donc ; tout autre mot reste refusé (`invalid`).
2. **Le moteur propose l'heure avec son travail.** Le choix « 1 h » de `boostChoices` porte
   `through: { goal: "hour", what, level }` : l'organite ou l'évolution en cours et le niveau qu'il atteint.
3. **`useBoost` donne une heure au plus** quand `through` est absent ou que son but est `hour`, jamais plus que ce qui reste ni que la
   réserve. Si le travail nommé n'est plus celui en cours, l'ordre est refusé (`nothingToBoost`) et rien n'est dépensé : il n'entame
   jamais le chantier suivant de la file.
4. **L'ordre sans `through` reste accepté tel quel** (C-16, B-20) : un site resté ouvert pendant une mise en ligne envoie encore l'heure
   sans la nommer, et elle vaut une heure sur le travail en cours, comme avant. Ce site-là garde donc le défaut jusqu'à son rechargement.
5. **La mesure ne change pas** (C-17) : l'heure nommée compte `boostHour`, comme l'heure d'avant (`server/src/boostMeasure.ts`).
6. **Un refus parce que le travail nommé n'est plus en cours se dit, sous les boutons ouverts** (F-05). Avant, ce refus attendait les
   boutons de son propre travail, qui ne reparaissent jamais une fois ce travail fini : le joueur n'en savait rien (ADR 0244, point 6,
   choix de Claude). Désormais, quand le serveur répond `nothingToBoost` à une heure ou à un « Finir » dont le travail nommé n'est plus
   celui en cours, `client/src/game/boostRefused.ts` le dit une fois, sous les boutons des accélérateurs de la même cible (chantier ou
   évolution) qui sont ouverts, ou à leur prochaine ouverture, quel que soit le travail qu'ils montrent. La phrase ne dit rien du travail
   en cours :
   - chantier : « Rien n’a été dépensé : ce chantier n’était plus en cours. » (« Nothing was spent: that worksite was no longer under
     way. ») ;
   - évolution : « Rien n’a été dépensé : cette évolution n’était plus en cours. » (« Nothing was spent: that evolution was no longer
     under way. »).

   Elle s'efface au toucher suivant d'un de ces boutons, ou quand le joueur lance lui-même la recherche d'un niveau ou une évolution : sans
   cela, il la lirait sous la recherche qu'il vient de payer (complété le 2026-12-29, revue de `finir-troupes`, T2-2). Un lancement refusé
   sur l'appareil la garde. La phrase se choisit à l'affichage, pas à la réponse : la réponse du serveur
   arrive avant que l'écran montre le chantier suivant. Tant que les boutons montrent le travail nommé, c'est la phrase de l'ADR 0244 ;
   dès qu'ils en montrent un autre, celle-ci. La phrase de l'ADR 0244 (« ce travail a déjà avancé ou changé ») garde donc sa règle : elle
   ne paraît que sous le travail visé, jamais sous un autre chantier. **Choix de Claude** : « n’était plus en cours » plutôt que
   « avait déjà fini », parce qu'un chantier annulé dans la minute depuis un autre appareil donne le même refus.

## Compatibilité (C-16)

- Un site d'avant, sans `through`, sur le serveur nouveau : accepté, une heure (point 4).
- Le site nouveau sur le serveur d'avant : le serveur d'avant ne connaît pas `hour` et répondrait `invalid`, sans rien dépenser. La mise en
  ligne passe par le serveur avant le site (B-27), donc ce cas n'arrive qu'après un retour du serveur seul à sa version d'avant.
- Les ordres ne sont pas gardés sur l'appareil : aucun ordre `hour` ne survit à un rechargement vers un site plus ancien.

## Choix de Claude, à confirmer

- Les robots (`packages/bots/src/human.ts`) envoient toujours l'heure sans la nommer : ils jouent l'ordre à l'instant où ils lisent leur
  partie, sans retard de réseau : leur heure tombe toujours sur le travail qu'ils ont lu.

## Ce qu'on vérifie

- `core/src/boost.test.ts` : « une heure n'entame pas le chantier suivant de la file » (le choix « 1 h » nomme son chantier ; touché quand il
  a fini : `nothingToBoost` ; le chantier suivant nommé reçoit une heure, comme l'heure sans nom) ; « une heure nommée ne prend qu'une heure,
  et ce qu'il y a quand la réserve est courte ».
- `server/src/boost.test.ts`, de vrais ordres par le routeur : l'heure nommée touchée quand le chantier a fini est refusée
  (`nothingToBoost`), la réserve et le chantier suivant intacts ; l'heure d'un site resté ouvert, sans nom, toujours acceptée ; la mesure
  compte l'heure nommée `boostHour`.
- `client/src/ui/BoostRefused.test.ts` : « « Accélérer de 1 h » refusé parce que son chantier a fini : la fiche dit que rien n'a été
  dépensé » (la phrase du chantier, pas sous les évolutions, effacée au toucher suivant ; une heure encore en cours refusée garde la
  phrase de l'ADR 0244 ; la phrase de l'évolution) ; « refusé pendant que la fiche montre encore son chantier, qui a fini : la phrase suit
  le chantier suivant ».
- `client/src/ui/QueueSheetRunning.test.ts` : « Finir » refusé par le serveur la fiche fermée, son chantier fini : à la réouverture, la
  phrase « rien n’a été dépensé ».
