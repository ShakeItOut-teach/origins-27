# ADR 0244 — Finir le chantier en cours depuis la fiche de la file

Date : 2026-12-28 · État : acceptée pour la demande du propriétaire ; les choix de Claude listés à la fin
sont à confirmer.
Change en partie l'ADR 0179 (§ 4, ce que montre la fiche de la file, et quand paraît son bouton). Suit
l'ADR 0219 (les boutons des accélérateurs). Aucun chiffre d'équilibre, aucune règle du jeu, aucun ordre
nouveau : l'écran envoie l'ordre `useBoost` qui existe déjà.
Changé en partie par l'ADR 0251 (2026-12-28), point 6 : « Accélérer de 1 h » nomme désormais le travail visé, comme « Finir », et un
accélérateur refusé parce que son travail n'est plus en cours se dit sous les boutons ouverts, au lieu de rester sans mot.
Changé en partie par l'ADR 0236 (2026-12-29), points 3, 6 et 8 : sur un chantier, « Finir » et « Accélérer » paraissent
dès le palier 1 avec l'heure du premier coffre, et les autres accélérateurs attendent toujours leur palier ; la phrase de
refus, faute de réserve, renvoie aussi à l'aide, qui dit quand ils servent.

## Contexte

Le 28/12/2026, sur une capture de la fiche de la file des chantiers, le propriétaire a écrit, mot pour mot :

> « Tiens, peux tu m'ajouter un bouton finir ici sur les chantiers ? Directement accessible pour finir
> chacun d'entre eux ? »

La fiche ne montrait que les chantiers qui attendent ; seul le chantier en cours s'accélère, et seulement
depuis la fiche de son organite. La session qui coordonne lui a demandé : « Dans la file des chantiers, que
doit faire le bouton « Finir » posé sur une ligne qui attend (par exemple la ligne 3) ? Aujourd'hui, seules
les accélérations finissent un chantier, et seulement celui en cours. » Sa réponse, mot pour mot :

> « Seulement le chantier en cours »

La revue de la branche a montré qu'un chantier en cours sans rien en attente laissait ce « Finir »
inatteignable : le bouton de la file n'existait que si un chantier attendait. La session qui coordonne lui
a demandé, mot pour mot : « Bouton « Finir » dans la file : quand un chantier est en cours mais qu'aucun
autre n'attend, le bouton de la file (sous la cellule) n'existe pas, donc on ne peut finir ce chantier que
depuis la fiche de l'organite. Le bouton de la file doit-il apparaître quand même, dès qu'un chantier est
en cours ? » Sa réponse, mot pour mot :

> « Oui, dès qu'un chantier avance (Recommandé) »

## Décision

1. **Le chantier en cours est la première ligne de la fiche de la file**, sans rang : l'organite et le
   niveau visé, le temps qui reste et l'heure de fin, en icônes et en chiffres (G-60). Les chantiers qui
   attendent suivent, numérotés comme avant ; le dernier garde son bouton qui le retire.
2. **Sous cette ligne, les boutons des accélérateurs de la fiche de l'organite** (`ui/BoostTools.tsx`,
   ADR 0219) : les mêmes mots (« Accélérer de 1 h », « Finir », ou le temps que la réserve permet), la même
   voix, le même « Annuler » dans la minute. Une ligne qui attend n'en a aucun : elle les reçoit quand elle
   monte en tête.
3. **Rien de plus que ce que `boostChoices` propose** : rien avant le palier des accélérateurs, rien sans
   réserve, jamais un bouton éteint (F-03). La ligne du chantier en cours, elle, se montre chaque fois que
   la fiche est ouverte et qu'un chantier avance.
4. **La fiche reste ouverte tant qu'un chantier avance**, même quand la file s'est vidée : après « Finir »,
   le dernier chantier monté en tête se finit aussi d'ici. Elle se ferme quand plus rien n'avance.
5. **Un toucher de trop ne part pas** : la ligne en tête reste le même élément quand le chantier suivant y
   monte, et le délai de l'ADR 0219 (point 10) la protège comme sur la fiche de l'organite.
6. **Un ordre d'accélérateur refusé se dit** (F-05), sous les boutons du travail touché. Sur l'appareil,
   toujours « Rien n'a été accéléré : ce travail a déjà avancé ou changé ». Par le serveur, faute de
   réserve (`noBoost`), « Rien n'a été accéléré : vos accélérateurs ne suffisent plus. Les coffres en
   donnent » (G-38) ; pour une autre raison, la phrase de l'appareil. Seul un refus du serveur nomme donc
   la réserve. Cela vaut aussi pour la fiche de l'organite et le panneau des évolutions, qui partagent ces
   boutons. La phrase tient au travail visé : l'organite ou l'évolution et son niveau, que « Finir » nomme
   dans son ordre (« Accélérer de 1 h » ne le nomme pas : c'est alors le travail que montrent les boutons
   quand le refus leur arrive). Elle ne se lit que sous ce travail et s'efface quand un autre monte en
   tête ; un toucher accepté l'efface aussi. Un refus du chantier n'attend que les boutons du chantier, un
   refus d'évolution ceux des évolutions ; seul un accélérateur plus récent sur la même cible remplace le
   refus d'avant.
   **Refusé la fiche fermée** : « Finir » sur le dernier chantier ferme la fiche de la file (point 4) avant
   la réponse du serveur. Son refus se dit alors à la réouverture d'une fiche qui montre ce même travail
   (la file ou l'organite), comme un choix de portrait (ADR 0191, point 6). Si ce travail a fini ou changé
   entre-temps, rien ne se dit : il n'y a plus rien à accélérer, et la phrase ne paraît jamais sous un
   autre chantier. **Choix de Claude** : cette voie plutôt que garder la fiche ouverte jusqu'à la réponse.
   La fiche gardée ouverte serait vide (la prévision a déjà fini le chantier), et resterait ouverte hors
   ligne, où l'ordre attend et se renvoie ; ici, rien n'attend, et la phrase reste à côté de son chantier.
7. **Le bouton de la file paraît dès qu'un chantier avance, même quand rien n'attend** (choix du
   propriétaire, cité plus haut). Il ne montre alors que l'icône de la file, sur une place tactile de 48 px
   (`--touch`), et ouvre la fiche avec la seule ligne du chantier en cours. Il n'existe pas avant le palier
   de la file (`buildQueue` dans la table de déblocage, F-03), ni sans chantier et sans file. Sa voix dit
   « File des chantiers : rien n'attend après le chantier en cours » (« Worksite queue: nothing waits after
   the current worksite »). L'icône de la file entre alors aussi dans le « ? » de la Cellule (G-60).
8. **Deux notes de nouveautés le disent, une par palier** (ADR 0100, point 8 ; F-03).
   `update.queueRunning`, au palier de la file (`shows: "buildQueue"`) : la ligne du chantier en cours en
   tête de la file, et le bouton de la file dès qu'un chantier avance ; ni « Finir » ni chiffre.
   `update.queueFinish`, au palier des accélérateurs (`shows: "evolutions"`) : « Finir » sur le chantier en
   cours depuis la file, quand les accélérateurs suffisent ; sans eux, le joueur n'a pas « Finir ».

## Ce qu'on mesure (C-17)

Un geste nouveau, `queueBoost` : un ordre d'accélérateur parti de la fiche de la file et accepté par
l'appareil. Un ordre que l'appareil refuse n'est pas compté ; un ordre que le serveur refuse ensuite
(chantier fini ailleurs entre-temps) l'est encore. Le serveur compte
déjà, tous écrans confondus, `boostHour`, `boostFinish` et `boostAll` ; la part de `queueBoost` dit si
le bouton de la file sert.

## Ce qu'on vérifie

- `ui/QueueSheetRunning.test.ts` : la ligne en tête, ses boutons, « Finir » qui part par `useBoost` et fait
  monter le suivant, le toucher de trop ignoré, le geste compté, rien avant le palier, rien sans réserve,
  rien sans chantier, le « ? » qui nomme ses icônes dans l'ordre où elles paraissent, et plus le bouton qui
  retire quand la file est vide ; la ligne en tête qui garde sa place et sa clé ; un ordre refusé pas compté ;
  la phrase de refus qui s'efface quand un autre chantier monte en tête ; « Finir » refusé par le serveur la
  fiche fermée, dit à sa réouverture, jamais sous le chantier suivant.
- `game/refusals.test.ts` : un refus d'accélérateur attend l'écouteur de sa cible, la réponse d'un
  accélérateur sur l'autre cible ne l'efface pas, un plus récent sur la même cible le remplace.
- `ui/BoostRefused.test.ts` : un « Finir » refusé, sur l'appareil ou par le serveur, dit pourquoi ; la fiche
  de l'organite et le panneau des évolutions rendent la réponse de l'ordre.
- `ui/BuildQueueHeld.test.ts` : la fiche reste ouverte tant qu'un chantier avance ; le bouton de la file
  paraît avec un chantier en cours et rien en attente, et ouvre la fiche avec la seule ligne en tête ; sans
  chantier ni file, ou avant le palier de la file, pas de bouton.
- `ui/BuildQueue.test.ts` : ce bouton seul, en icône, sa voix en français et en anglais, sa place de 48 px.
- `game/cellFacts.test.ts` : l'icône de la file dans le « ? » de la Cellule dès qu'un chantier avance.
- `ui/QueueSheet.test.ts` : les lignes qui attendent, inchangées, et le retrait par l'ordre `unqueue`.

## Fichier de la barrière touché

`docs/regles/dette.json`, qui baisse : `App.tsx` perd deux lignes (le fichier et sa fonction `App`). Rien n'y
est ajouté.

## Choix de Claude, à confirmer

- La ligne en tête n'a pas de rang ; ce qui la distingue : pas de numéro, le temps qui reste en clair
  au lieu de la durée, et les boutons dessous. Aucun mot « En cours » écrit (G-60) ; la voix le dit
  (« Chantier en cours, encore 5 h 08 »).
- Les deux boutons « Accélérer de 1 h » et « Finir » restent, comme sur la fiche de l'organite, plutôt que
  « Finir » seul.
- Sur un petit téléphone et dans la fiche de côté de l'ordinateur, les deux boutons passent l'un sous
  l'autre ; la fiche, bornée au demi-écran, défile alors dans sa place, la ligne en tête toujours visible à
  l'ouverture.
- Quand rien n'attend, le bouton de la file ne montre que l'icône de la file, pas la gravure du chantier
  en cours : ce chantier et son minuteur sont déjà sur la lame.
