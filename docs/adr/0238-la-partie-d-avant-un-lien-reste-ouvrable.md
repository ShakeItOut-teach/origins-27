# ADR 0238 — La partie jouée avant un lien reste ouvrable

Date : 2026-12-27 · État : proposée ; sauf la réponse citée dans « Écarté », rien ici n'est une phrase du propriétaire : tout est « choix de Claude, à confirmer ». Branche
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
   compte, et a été récoltée au moins une fois (le seuil de `reprendre_partie`). Une partie illisible compte comme gardée. Sans récolte, il reste à
   garder si le compte a des planches ou un nom choisi, qui passent d'une saison à l'autre ; un nom retiré ne compte pas. Si une lecture échoue :
   500, et l'appareil redemande à la visite suivante.
2. **L'appareil n'oublie A que si le serveur dit l'avoir amenée, ou qu'il n'y a rien à garder** (`kept` faux). Dans tout autre cas, 400 et champ absent
   compris, il range sa session dans `o27.parties-gardees.v1`. **Une exception** : si le service des comptes refuse de renouveler cette session (400 ou
   401, avant même l'appel à `/reprendre`), elle n'ouvre plus rien ; elle est oubliée, sans fenêtre. Le téléphone neuf qui retrouve sa partie n'a rien récolté : il ne voit aucune fenêtre.
3. **Le joueur le sait, avant et après.** Avant : la phrase sous « Recevoir le lien » dit que la partie d'ici restera gardée. Après : une seule fois,
   une fenêtre dit qu'une autre partie est ouverte, que celle d'avant n'est pas effacée, et où elle est. « Continuer » est le premier bouton. Elle
   attend que le lien ait répondu et que l'écran soit libre. Si son morceau n'arrive pas, elle revient à la visite suivante.
4. **Il peut en changer.** La fenêtre et les Réglages ouvrent la partie gardée ; celle du moment prend alors sa place. Aucune des deux n'est effacée, sur
   l'appareil comme au serveur. **Fermer pendant l'ouverture, c'est renoncer** : la partie du moment reste, l'autre garde sa session renouvelée. La partie
   rouverte annonce les rapports arrivés depuis sa mise de côté.
5. **La liste est relue après la réponse, puis écrite avant la session.** Une partie rangée entre-temps par un autre onglet y reste. Pendant l'échange, les deux parties sont sur l'appareil à chaque instant. Si l'appareil refuse d'écrire,
   rien ne change et l'écran dit que l'appareil est plein ; pendant un retour de lien, la clé d'avant reste en place et la visite suivante réessaie.
6. **Aucun jeton n'est présenté par deux onglets.** Le transfert a son propre verrou (`o27.session.precedente`) : l'appel qu'il fait peut prendre celui de
   la session, qui ne se prend pas deux fois. Rouvrir, et l'arrivée d'un lien au moment d'écrire, prennent celui de la session. **Un onglet qui voit sur
   l'appareil la session d'un autre joueur n'envoie plus rien et n'écrit plus de session**, puis se recharge, tout de suite s'il est à l'écran, sinon à sa
   visite suivante. Pour ce cas, cela remplace l'ADR 0222 (décision 1, « il continue de jouer ») et l'ADR 0229 (décision 9, « sans recharger »).
7. **Une session gardée que le serveur refuse** se dit (« Votre autre partie ne s'ouvre plus ») et quitte la liste quand le joueur ferme le message. L'écran dit qu'un
   courriel lié la rouvre.
8. **Repartir de zéro ou supprimer son compte n'oublie plus un transfert en attente** : ce n'est pas la même partie. Un second lien ouvert pendant
   l'attente la range aussi ; si l'appareil refuse de la ranger, le lien échoue et rien n'est remplacé. La partie supprimée, elle, quitte l'appareil.
9. **Retirer une partie gardée d'un appareil partagé** : « Retirer de cet appareil », dans les Réglages, après une confirmation qui dit qu'une partie sans
   courriel sera perdue. Rien n'est effacé au serveur.
10. **Session perdue** : la fiche qui bloque le jeu propose aussi la partie gardée la plus récente. La session perdue, elle, ne se range pas.
11. **À l'ancienne adresse** (ADR 0132), une fois la partie du moment emportée, une partie gardée s'y rouvre au lieu de suivre l'autre.
    Une heure après, le jeton confié est refusé : seule la nouvelle adresse peut demander à la base ce qu'est devenu le code. Un code **pris** se dit
    maintenant à l'ancienne adresse (`#demenagement-parti=<code>`), comme un code annulé s'y disait déjà ; elle oublie alors le déménagement, au lieu de
    refaire l'aller-retour à chaque visite. Un refus seul ne prouve rien et n'efface rien, ni un autre code que le sien. Une partie prise dont la réponse
    n'est jamais arrivée (la nouvelle adresse garde encore le code, et la base a vidé la session au bout d'un jour) revient à l'ancienne par le chemin du
    code annulé : personne n'a reçu sa session.

## Écarté

- **Demander avant l'échange laquelle garder** : l'appareil ne sait qu'un courriel a une partie que par le refus du service des comptes, et ne sait pas
  si elle est commencée. Un écran de choix en plus, pour un cas rare, alors qu'on peut revenir en arrière.
- **Effacer la partie non choisie.** Question posée au propriétaire le 27/12/2026 : « Passage dans l'appli : j'efface après confirmation la partie que le
  joueur n'a pas choisie ? » Réponse : « Oui on doit effacer celle non choisie ». Elle porte sur le passage par code (chantier de la branche
  `partie-dans-l-appli`, pas encore dans le dépôt). Ne pas l'appliquer au retour d'un lien est un choix de Claude, à confirmer.
- **Fusionner les deux parties** : une règle du jeu, pas une réparation.

## Coûts acceptés

- **Un appareil peut garder deux parties.** On n'en joue qu'une à la fois, mais chacune occupe sa place dans le monde. Le défaut les laissait déjà
  toutes les deux au serveur. À confirmer par le propriétaire.
- **La partie gardée ne vit que dans ce navigateur** tant qu'elle n'est pas liée à un autre courriel : vider ses données la perd, comme toute partie
  sans courriel.
- **Les parties déjà perdues de vue avant cette version ne reviennent pas** : leur clé n'est plus nulle part.
- **Au second lien, la fenêtre peut annoncer une partie vide ou déjà amenée.** La partie en attente est rangée sans que le serveur ait dit ce qu'elle
  vaut : mieux vaut une annonce de trop qu'une clé perdue.
- **Les notifications** restent au compte qui les a demandées, comme avant.

## Mesure (C-17)

`keptGameSeen` (fenêtre montrée) et `keptGameOpened` (partie rouverte), parmi les gestes du site. Beaucoup de réouvertures diraient que le joueur voulait
l'autre partie : il faudrait alors demander avant.

## Contrôles

- `packages/client/src/game/keptGames.test.ts` : le cas de départ, qui échouait avant ; aller et retour ; visites suivantes sans nouvelle demande ;
  panne et réponse perdue à chaque appel ; deux onglets ; renoncer ; stockage plein, absent ou abîmé (F-19) ; second lien ; nouvelle partie.
- `packages/client/src/ui/KeptGame.test.ts` et `SessionLostSheet.test.ts` : la fenêtre, son tour, la ligne des Réglages, le retrait et la session perdue,
  avec attente, panne, appareil plein et partie qui ne s'ouvre plus.
- `packages/client/src/game/newAddressMove.test.ts` : la partie gardée à l'ancienne adresse.
- `packages/server/src/router.test.ts` et `keptBehind.test.ts` : la réponse `kept`, planches et nom compris, et le 500 si une lecture échoue.
- `node scripts/essais/partie-gardee.cjs <adresse> [dossier] [état] [langue]` : seize états dans un vrai navigateur, à 375, 412 et 1280 px, avec un faux
  serveur (`VITE_SERVER=on`).
