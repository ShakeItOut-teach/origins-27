# ADR 0244 — Finir le chantier en cours depuis la fiche de la file

Date : 2026-12-28 · État : acceptée pour la demande du propriétaire ; les choix de Claude listés à la fin
sont à confirmer.
Change en partie l'ADR 0179 (§ 4, ce que montre la fiche de la file). Suit l'ADR 0219 (les boutons des
accélérateurs). Aucun chiffre d'équilibre, aucune règle du jeu, aucun ordre nouveau : l'écran
envoie l'ordre `useBoost` qui existe déjà.

## Contexte

Le 28/12/2026, sur une capture de la fiche de la file des chantiers, le propriétaire a écrit, mot pour mot :

> « Tiens, peux tu m'ajouter un bouton finir ici sur les chantiers ? Directement accessible pour finir
> chacun d'entre eux ? »

La fiche ne montrait que les chantiers qui attendent ; seul le chantier en cours s'accélère, et seulement
depuis la fiche de son organite. La session qui coordonne lui a demandé : « Dans la file des chantiers, que
doit faire le bouton « Finir » posé sur une ligne qui attend (par exemple la ligne 3) ? Aujourd'hui, seules
les accélérations finissent un chantier, et seulement celui en cours. » Sa réponse, mot pour mot :

> « Seulement le chantier en cours »

## Décision

1. **Le chantier en cours est la première ligne de la fiche de la file**, sans rang : l'organite et le
   niveau visé, le temps qui reste et l'heure de fin, en icônes et en chiffres (G-60). Les chantiers qui
   attendent suivent, numérotés comme avant ; le dernier garde son bouton qui le retire.
2. **Sous cette ligne, les boutons des accélérateurs de la fiche de l'organite** (`ui/BoostTools.tsx`,
   ADR 0219) : les mêmes mots (« Accélérer de 1 h », « Finir », ou le temps que la réserve permet), la même
   voix, le même « Annuler » dans la minute. Une ligne qui attend n'en a aucun : elle les reçoit quand elle
   monte en tête.
3. **Rien de plus que ce que `boostChoices` propose** : rien avant le palier des accélérateurs, rien sans
   réserve, jamais un bouton éteint (F-03). La ligne du chantier en cours, elle, se montre dès que la file
   existe : le chantier et son minuteur sont déjà sur la lame.
4. **La fiche reste ouverte tant qu'un chantier avance**, même quand la file s'est vidée : après « Finir »,
   le dernier chantier monté en tête se finit aussi d'ici. Elle se ferme quand plus rien n'avance.
5. **Un toucher de trop ne part pas** : la ligne en tête reste le même élément quand le chantier suivant y
   monte, et le délai de l'ADR 0219 (point 10) la protège comme sur la fiche de l'organite.
6. **Un ordre d'accélérateur refusé se dit** (F-05), là où on l'a touché, sous les boutons : sur
   l'appareil ou par le serveur, « Rien n'a été accéléré : ce travail a déjà avancé ou changé » ; faute de
   réserve, « vos accélérateurs ne suffisent plus. Les coffres en donnent » (G-38). Cela vaut aussi pour
   la fiche de l'organite et le panneau des évolutions, qui partagent ces boutons. Un toucher accepté
   efface la phrase.

## Ce qu'on mesure (C-17)

Un geste nouveau, `queueBoost` : un ordre d'accélérateur parti de la fiche de la file et accepté par
l'appareil ; un ordre refusé n'est pas compté. Le serveur compte
déjà, tous écrans confondus, `boostHour`, `boostFinish` et `boostAll` ; la part de `queueBoost` dit si
le bouton de la file sert.

## Ce qu'on vérifie

- `ui/QueueSheetRunning.test.ts` : la ligne en tête, ses boutons, « Finir » qui part par `useBoost` et fait
  monter le suivant, le toucher de trop ignoré, le geste compté, rien avant le palier, rien sans réserve,
  rien sans chantier, le « ? » qui nomme ses icônes dans l'ordre où elles paraissent, et plus le bouton qui
  retire quand la file est vide ; la ligne en tête qui garde sa place et sa clé ; un ordre refusé pas compté.
- `ui/BoostRefused.test.ts` : un « Finir » refusé, sur l'appareil ou par le serveur, dit pourquoi ; la fiche
  de l'organite et le panneau des évolutions rendent la réponse de l'ordre.
- `ui/BuildQueueHeld.test.ts` : la fiche reste ouverte tant qu'un chantier avance.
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
