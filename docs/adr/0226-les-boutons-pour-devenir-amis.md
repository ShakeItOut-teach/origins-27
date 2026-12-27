# ADR 0226 — Les boutons pour devenir amis quand on joue déjà

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-deja-la`, partie de `prochaine-version` (fab236b1). Suite des ADR 0177, 0186, 0193, 0216, 0225 et 0227. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.5, 5.6, 9.3, 9.4 et la ligne 9 b de la partie 12.

Change en partie l'ADR 0193 (la fiche d'un joueur porte l'amitié, sous « Voir sur la carte ») et l'ADR 0216 (l'onglet Amis montre les demandes reçues ;
le point jaune du dehors s'allume aussi pour une demande, son point 9 ; « Ne plus être amis » est dans la même zone que les autres boutons, y compris depuis le classement, son point 10). Change la charte : `docs/identite/charte.md` (le jeton `--gold`, la pastille d'attente, G-13),
`docs/identite/charte-ecrans.md` (les demandes, les tailles) et `docs/identite/charte-mouvement-son.md` (le silence d'une demande d'ami).

Aucun ordre, aucune migration, aucun format de partie. Les réponses du serveur sont celles des ADR 0225 et 0227.

## Ce que le propriétaire a dit

« 16 oui et cela fera qu'ils peuvent se suivre ensemble dans la suite de l'aventure. » : deux joueurs du même océan deviennent amis par accord. Et son goût, déjà
écrit : une interface épurée, une action a un seul endroit, rien ne se décale quand un état change, le point jaune se pose sur ce qu'il faut toucher et s'éteint au toucher.

## Décisions

Toutes sont des **choix de Claude, à confirmer**.

1. **Tout se fait sur la fiche d'un joueur**, dans une seule zone sous « Voir sur la carte » : demander, lire « Demande envoyée », accepter, refuser, arrêter. On y vient du
   classement, de l'onglet Amis, du lien d'un ami et de la fenêtre de l'ami pillé. **Pas du portrait sur la carte** : sa fiche est déjà une fenêtre, et celle-ci s'ouvrirait
   par-dessus (G-18). La conception le prévoyait ; elle est corrigée.
2. **La zone a une hauteur réservée** : le plus grand état y tient. Demander, attendre, échouer ou réussir ne fait bouger ni le portrait ni les boutons. Sur un écran de moins de 600 px de haut, le portrait passe de 140 à 104 px : « Accepter » et « Refuser » se voient sans défiler.
3. **Un seul bouton blanc** (G-10) : « Voir sur la carte » le reste quand on peut demander ; il s'efface devant « Accepter » quand une demande attend.
   « Accepter » vient d'abord, « Refuser » à côté. Pendant l'envoi de l'un, l'autre est éteint. Quand « Accepter » est éteint, **sa raison s'écrit sous les deux, sur toute la
   largeur** : une exception à G-13, écrite dans la charte. Dans sa colonne, à 320 px, la phrase prendrait quatre ou cinq lignes et la zone bougerait (décision 2). À voix haute, elle n'est
   rattachée qu'à « Accepter ».
4. **Chaque refus dit son chemin.** Trente amis : où faire de la place. L'autre trop jeune : après combien de ses récoltes, jamais « palier » (ADR 0216). L'autre sans
   place : « en ce moment ». Trente amis se sait avant de toucher ; « trop jeune », seulement après, de la bouche du serveur : la foule de l'appareil peut être plus vieille que lui. La limite : « Au plus 10 demandes en 7 jours. », sans renvoyer aux demandes affichées, qui peuvent toutes avoir disparu.
5. **On ne devine pas.** Une liste que la base n'a pas rendue (`null`) n'est jamais lue comme vide : la fiche propose « Réessayer », et l'onglet dit « Vos demandes ne
   sont pas arrivées. ». Un mot du serveur que l'écran ne connaît pas, ou `locked`, est traité comme une panne.
6. **Un refus ne se voit que chez qui refuse.** Chez qui a demandé, « Demande envoyée » reste.
7. **Après une réponse, la fiche garde sa phrase jusqu'à ce qu'on la ferme** (« … est votre ami. », « Demande refusée ») : un second toucher ne tombe pas sur « Ne plus
   être amis ». Même si ce joueur sort de la foule pendant ce temps : la fiche garde le nom et le portrait lus à son ouverture, sans sa case. Quand le serveur répond qu'il n'est
   plus dans l'océan, « Voir sur la carte » s'éteint et la zone ne s'écrit plus. **Un joueur que le serveur nomme** (une demande reçue, le lien d'un ami) a ses boutons même absent
   de la foule de l'appareil, qui peut être plus vieille ; le classement, lui, ne montre que la foule.
8. **Trois demandes au plus dans l'onglet**, au-dessus des dix places ; au-delà, deux et « Toutes les demandes ». Les plus récentes d'abord, dans l'ordre du serveur.
9. **Le point est jaune, et dit « en attente »** : une demande n'est ni une tâche ni une menace (corail), et rien n'est « à prendre ». Il est sur « Ma partie », sur Amis, sur
   la demande. Il s'éteint dès que la fiche s'ouvre, d'où qu'elle s'ouvre. L'appareil ne le retient qu'en mémoire : au rechargement, une demande sans réponse le rallume.
10. **Une seule page d'amis en mémoire** pour la fiche et pour l'onglet : ce qu'on fait sur l'une se voit sur l'autre, sans relire deux fois.
    « Ne plus être amis », depuis la fenêtre de l'ami pillé, passe aussi par elle. À l'ouverture d'une fiche ou de l'onglet, une page lue depuis moins de **30 secondes** se montre
    telle quelle, et une lecture déjà en route suffit ; plus vieille, elle ne se montre plus : « Un instant… », puis la page neuve ou la panne. Un bouton ne change donc
    pas sous le doigt, et une page d'avant une remise à zéro ne dit rien d'un joueur neuf. Une page en panne, ou une liste `null`, se relit tout de suite.
    **Exception** : une page récente passe pour vieille quand une visite au serveur annonce plus de demandes ou de coffres qu'elle n'en montre, sans quoi le point jaune mènerait à un onglet
    vide (décision 9) ; de même quand l'heure de l'appareil a reculé depuis la lecture.
11. **« Règles et confidentialité »** dit qu'une demande est gardée sept jours, même refusée ; le nombre de jours vient de `FRIENDS.askDays`.
    Elle dit aussi que le code du lien d'ami naît dès qu'on ouvre l'onglet Amis **ou la fiche d'un autre joueur** : la fiche lit la page d'amis, et le serveur donne alors un code à qui n'en a pas.
12. **Le lien d'un ami, ouvert par qui joue déjà.** Le code quitte l'appareil dès que `/etat` a rendu la partie, comme avant ; l'écran le garde en mémoire et demande où est
    l'ami. Même océan : sa fiche s'ouvre. Autre océan : son visage et « Joue dans un autre océan. ». Panne, ou `slot: null` : on le dit, avec « Réessayer ». Rien à dire, ou un
    code inconnu : aucune fenêtre, la partie s'ouvre comme d'habitude. La fenêtre attend que rien d'autre ne soit ouvert (G-18),
    et passe après tout ce que le retour doit encore montrer : le bilan, l'ami pillard, la fenêtre des gènes. Si son morceau ne se charge pas, sa panne attend le même tour, et la
    fermer finit le lien. **L'attente ne se montre pas** : la réponse peut être « rien à dire », et une fenêtre se serait ouverte pour rien ; la partie reste jouable, et une panne se dit.
    **Saison close : aucune fenêtre**, et le lien est fini. « Voir sur la carte » ne mènerait nulle part, et la demande ne serait lue par personne.
13. **Seule une partie qui existait déjà (`created: false`) demande où est l'ami.** Un joueur qui vient de naître garde son arrivée, sans appel ni fenêtre de plus (ADR 0215).
14. **Demander, devenir amis et refuser sont muets** (G-22) : le `click` du bouton suffit, et la fiche dit la suite. Un son quand on devient amis serait un ajout.
15. **La note de nouveautés arrive avec le classement**, pas avec l'onglet Amis : elle envoie toucher un nom dans le classement, qui s'ouvre plus tard (F-03).

## Mesures (C-17)

Le serveur compte déjà les demandes envoyées, acceptées et refusées (ADR 0225). L'écran n'ajoute que `friendRequestSheet`, la fiche ouverte depuis une demande :
l'écart avec les réponses dit si l'on hésite.
`friendCodeGiven` compte donc les codes créés, pas les liens vus ; l'ouverture de l'onglet a déjà `friendsOpen`.
Pour le lien ouvert par qui joue déjà : la fiche ouverte (`friendLinkSheet`) et « Joue dans un autre océan » lu (`friendLinkOtherOcean`), à part de `friendSheet`.

## Contrôles

- `game/friendRequests.test.ts`, `game/friendsBook.test.ts`, `ui/FriendAction.test.ts`, `ui/FriendRequests.test.ts`, `ui/FriendLinkSheet.test.ts`, `game/friendVisit.test.ts`, `data/src/friends-page.test.ts`.
- `scripts/essais/amis-deja-la.cjs` : chaque état dans un vrai navigateur, à 320, 375 et 1280 px, avec un serveur joué dans la page. Il vérifie la phrase, les zones de
  44 px, ce qui déborde, les points, et que la zone ne bouge pas d'un état à l'autre. Aucune requête ne part vers le vrai serveur.

## Écarté

- **Un bouton sur la fiche de la carte** : une action aurait deux endroits.
- **Un point corail avec un nombre** : il se lirait comme une attaque.
- **Dire combien de demandes il reste** : écarté par l'ADR 0225, un compteur trahirait un refus.

## Ce qui reste

- **Recharger la page pendant la panne du lien** : le code n'est plus sur l'appareil, il faut rouvrir le lien. Le garder referait partir le code à la visite suivante, jusque dans une
  partie neuve née sur cet appareil.
- **Une demande vue qui s'efface pendant qu'on joue, et une autre qui arrive avant que l'onglet soit rouvert** : le point peut rester éteint jusqu'à la prochaine ouverture de l'onglet, ou
  au rechargement. Le serveur ne dit que le nombre.
