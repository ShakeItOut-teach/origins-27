# ADR 0222 — Une partie effacée n'est pas réécrite par un onglet resté ouvert

Date : 2026-12-27 · État : proposée ; rien ici n'est une phrase du propriétaire, tout est « choix de Claude, à confirmer ». Branche
`partie-effacee`, partie de `prochaine-version`.

Change en partie l'ADR 0218 (décision 7 : la partie sans compte n'est plus réécrite par l'autre onglet).

Aucune migration, aucun changement du serveur, aucune règle du livre changée, aucune dépendance, aucune clé de stockage nouvelle, rien de nouveau à
l'écran.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement (deux lignes de commentaire en moins dans `store.ts`).

## Contexte

Un onglet supprime le compte ou commence une nouvelle partie : il retire la partie gardée sur l'appareil (`o27.partie-locale.v1`) et se recharge. Un
autre onglet resté ouvert range la sienne toutes les cinq secondes et à chaque ordre, sans rien vérifier : il remettait l'ancienne partie. L'ADR 0218
la retire à l'ouverture tant que l'appareil n'a pas de compte ; dès que le compte neuf existait, l'ancien onglet écrasait sa partie, et l'ancienne
se rouvrait au rechargement (C-09).

Joué dans un vrai navigateur, à deux onglets, contre un faux serveur local, avant et après : après l'effacement, le compte neuf reçu et son onglet
fermé, l'appareil gardait l'ancienne partie ; il garde maintenant la neuve.

## Décision

1. **Un onglet ne range sa partie que si l'appareil garde encore celle qu'il a lue ou rangée en dernier.** Retirée ou remplacée par un autre, il n'y
   touche plus. Il continue de jouer et d'envoyer ses ordres comme avant.
2. **Une réponse du serveur est toujours rangée**, et l'onglet reprend alors ses rangements : le serveur fait foi.
3. **Sans serveur, rien ne change** (essai accéléré, développement) : aucune réponse ne viendrait lever l'arrêt.

Deux onglets de la même partie se la passent donc à chaque réponse du serveur. Entre deux réponses, celui qui n'a pas écrit en dernier ne range pas ce
qu'il prévoit : au rechargement, il part de la dernière partie rangée, puis de celle du serveur. Avant, chacun écrasait l'autre toutes les cinq secondes.

L'onglet qui efface est couvert lui aussi : son tic pouvait remettre la partie entre l'effacement et le rechargement. Un essai le montre. Le joueur ne le
voyait plus depuis l'ADR 0218, qui la retire à l'ouverture, mais la même vérification l'empêche sans une ligne de plus.

## Écarté

- **Écouter l'événement `storage`**, comme pour la session : il ne se déclenche pas dans l'onglet qui efface, et un onglet gelé peut le recevoir
  après avoir écrit.
- **Regarder seulement si la partie est absente** : le compte neuf a pu ranger la sienne entre deux passages, et l'ancien onglet l'écraserait.
- **Fermer l'ancienne partie à l'écran** de l'autre onglet : dès qu'il s'adresse au serveur, il reçoit la partie du compte neuf ou, s'il n'y en a
  pas encore, la fiche « session perdue ».

## Laissé de côté

- **Une réponse de l'ancien compte déjà en route** au moment de l'effacement serait rangée une fois par l'autre onglet. Il faudrait que le magasin
  sache à quel compte répond le serveur.
- **Les pas de l'arrivée** (`o27.arrivee.v1`, les onglets vus) : l'ancien onglet peut encore y écrire s'il continue d'être joué.

## Mesure (C-17)

Aucune : c'est une réparation, pas une mécanique.

## Contrôles

- `packages/client/src/game/remote.test.ts` : « une partie effacée par un autre onglet n'est pas réécrite, jusqu'à la réponse du serveur » ; l'onglet
  qui efface ; la partie d'un compte neuf, gardée ; un seul onglet, serveur muet, qui range toujours ; deux onglets de la même partie.
- `packages/client/src/game/store.test.ts` : sans serveur, une partie retirée se range de nouveau.
