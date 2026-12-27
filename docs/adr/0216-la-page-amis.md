# ADR 0216 — La page Amis

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-page`, partie de `prochaine-version`. Suite des ADR 0186, 0191, 0199, 0205, 0209, 0211, 0214 et 0215. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.1, 5.2, 5.5, 7.2, 7.4, 9.1 à 9.5 et la ligne 8 de la partie 12.

Change en partie l'ADR 0205 (l'ordre `takeFriendChests` sort de `UNOPENED_ORDERS` ; « rien à l'écran ») et l'ADR 0199 (point 1 : la page rend les payés de la
saison et la teinte de chaque ami ; une sorte de nouvelle de plus). Change les annexes de la charte `docs/identite/charte-ecrans.md` (les tailles d'un
portrait) et `docs/identite/charte-controles.md` (G-05).

Changée en partie par l'ADR 0218 (26/12/2026) : l'appareil refusé à la création de compte lit pourquoi il attend (« Ce qui reste »).

Changée en partie par l'ADR 0226 (27/12/2026) : l'onglet montre les demandes reçues, au-dessus des dix places ; le point jaune du dehors s'allume aussi pour une demande (point 9) ;
la fiche ouverte depuis le classement porte « Ne plus être amis » (point 10).

Une migration, un ordre ouvert, un onglet, un bandeau d'arrivée ; **la sauvegarde passe de la version 43 à la 44**, parce que `tutorialRewards` peut contenir `Friends`, qu'un
site d'avant ne sait pas lire (B-20, C-16). Une partie 43 se relit telle quelle. Aucune règle du livre changée, aucune dépendance.

## Contexte

Le serveur sait depuis les ADR 0199 à 0211 donner un code, compter un ami, garder ses coffres et finir une amitié. Aucun joueur n'en voyait rien. Le
propriétaire a choisi la page B (ADR 0186) : dix places à remplir, le gros coffre au bout, puis jusqu'à trente. Ses autres mots :

- « 2 oui un ami au palier 4 compte si non non. » ; « 3 oui 10 et 30. » ; « 4 oui llinvité reçoit aussi un coffre » ;
- « 21 oui ils restent amis » ;
- sur tout écran : les détails derrière le « ? », aucun cadre superflu, rien ne bouge quand un élément apparaît, le point jaune se pose sur ce
  qu'il faut toucher et s'éteint à l'instant du toucher.

La planche disait « quand il revient jouer un autre jour ». C'est périmé : l'ami compte au palier 4.

## Décision

### Ce qui s'ouvre

1. **L'onglet Amis et l'ordre `takeFriendChests` s'ouvrent ensemble au palier 4**, par l'élément `friends` de la table de déblocage. Avant, ni onglet, ni
   lien, ni point (F-03). `UNOPENED_ORDERS` ne garde que `choosePath`.
2. **La page Amis ne dit pas « palier 4 »** : un numéro de palier ne dit pas quoi faire, un nombre de récoltes, si. L'aide dit la condition du palier, un nombre de
   récoltes sur la carte, lue dans `UNLOCKS` : si l'équilibrage la change, la phrase suit.

### La page

3. **Dix places, puis trente.** Une place se remplit d'un ami invité par le lien : son portrait s'il compte, le même en retrait s'il ne compte pas encore.
   Jusqu'au dixième ami compté, la page compte sur dix, toutes saisons confondues, comme le bonus (ADR 0205) : une place peut montrer un ami compté la saison d'avant. Elle
   passe à trente quand les coffres du dixième sont pris, ou dès qu'un onzième ami compte. Elle ne compte alors que les amis payés cette saison : si les dix le sont,
   « 10/10 » devient « 10/30 » et les dix places suivantes se montrent ; si un seul l'est, « 10/10 » devient « 1/30 ». À partir de là, une place montre un ami compté
   cette saison, jamais celui de la saison d'avant : la base le dit pour chaque ami. Une place gagnée par quelqu'un qui a supprimé son compte, ou qui n'est
   plus un ami, reste remplie, sans portrait : rien n'est repris.
4. **Un seul bouton « Prendre »** prend tout ce qui attend, avec le point jaune. Il est posé sur la dernière place gagnée. **Choix de Claude, à confirmer** : la planche en montrait un par coffre,
   mais l'ordre les prend tous.
5. **Prendre n'est jamais prévu par l'appareil** (ADR 0205) : l'ordre part, et la scène d'ouverture des coffres du Symbiosome s'ouvre quand le serveur a dit oui, par dix au
   plus à la fois. Le point s'éteint au toucher, sans attendre. Qui quitte l'onglet pendant l'envoi garde ses coffres au Symbiosome : rien ne s'ouvre dans son dos.
   S'il reste des coffres d'arrivée à ouvrir, la page dit où sont les nouveaux, sans les ouvrir avant eux. Un refus dit que les coffres sont déjà pris ; sans réponse du serveur, la
   page dit qu'ils sont gardés et que la prise repart seule. L'attente et la panne vivent dans le magasin : quitter l'onglet ne les fait pas oublier.
6. **Partager** est le bouton principal quand l'appareil sait partager, sinon « Copier le lien ». « Montrer le QR code » l'ouvre en grand. Le lien se lit en entier et se sélectionne à la main :
   si l'appareil refuse la copie, la page le dit.
7. **Le QR code est écrit à la main** (C-07) : la correction la plus forte (H), qui laisse la place du portrait, dessiné sur une toile avec le portrait au centre. Un lecteur écrit à
   part, qui ne partage rien avec l'écrivain, le relit dans les essais, portrait compris.
8. _**Vos amis**_ est une vue de la même fiche, avec « Retour » : le compte sur trente, les nouvelles neuves et les cinq dernières déjà vues, puis chaque ami, avec « Vous a invité » pour celui qui l'a fait et
   « Pas encore compté » pour un invité qui commence. La base dit qui a invité (`hote`, `lire_amis`), l'appareil ne le déduit pas : un ami dont l'invitation a été effacée n'est ni l'un ni
   l'autre, et sa ligne montre sa zone, si l'océan est ouvert à qui regarde (`worldMap`, F-03) et si l'ami est dans le même océan, avec une vitrine cette saison ; sinon, elle
   ne montre que son portrait et son nom. **Le dessin de cette vue n'a pas été montré au propriétaire : choix de Claude, à confirmer.**
9. **Le point jaune du dehors** (l'icône « Ma partie », puis l'onglet) ne s'allume que pour des coffres. Une nouvelle ne met que la pastille corail, avec son nombre, sur
   _Vos amis_, dite à voix haute, et s'éteint dès que la vue s'ouvre. **Choix de Claude, à confirmer** : une nouvelle se lit, elle ne se prend pas.
10. **« Ne plus être amis »** est sur la fiche d'un ami, ouverte depuis la page ou depuis la fenêtre de l'ami pillé (ADR 0211), en deux temps, avec ce qui est perdu (F-13). Le bouton
    principal est « Rester amis ». La fiche ouverte depuis le classement ne l'a pas : la branche 9 y mettra tout ce qui se fait entre amis (5.6).
11. **Les trois états** (F-05) : en attente, une ligne ; en panne, une phrase et « Réessayer » ; sans serveur, la page le dit. Un compte que la base n'a pas su
    coder est une panne, pas une page sans lien.

### L'arrivée

12. **`?ami=` se lit au démarrage**, se range sous `o27.ami.v1` et quitte l'adresse. L'ancienne adresse (`pages.dev`) renvoie déjà avec ses paramètres. Le code part dans `/etat`, à
    côté d'`info`, et s'oublie quand une partie est rendue. Il ne crée ni ne remplace jamais une session (F-06) : une session perdue le reste, une partie commencée s'ouvre telle quelle.
13. **Qui arrive voit qui l'invite**, au-dessus du film : son portrait, son nom, et une ligne qui dit où il naît. Les phrases évitent « de » devant un nom de joueur, qu'on
    ne sait pas élider. Un code inconnu, ou qui cesse de marcher pendant l'arrivée (ADR 0215), n'affiche rien et n'empêche jamais d'entrer. Une panne du portrait non plus : le
    bandeau dit « Un ami », sans portrait, et l'arrivée continue ; de même si le compte de qui invite est parti depuis.

### Ce que disent les textes

14. **« Règles et confidentialité »** dit, en français et en anglais, que piller toujours dans le même sens entre amis est de la triche pour les deux et ce que chacun reçoit ; que la
    cellule perdue dès la première fois vaut pour deux comptes de la même adresse ; et ce que le lien garde : le code, dès que s'ouvre l'onglet Amis ou, depuis l'ADR 0226, la fiche d'un autre joueur ; puis qui a invité qui, les amitiés, leurs
    nouvelles et pendant combien de jours, lu dans `FRIENDS`. Elle dit aussi qu'un compte neuf qui ne commence aucune partie est effacé, et après combien de jours sans visite,
    lu dans `VISITORS` (ADR 0214) : **choix de Claude, à confirmer**. « Neuf » compte : les comptes d'avant cette purge restent tous.
15. **Une note de nouveautés** et un guidage au premier passage, comme pour chaque écran neuf. Le guidage donne la même petite récompense que les autres.

### Les verrous (B-29)

16. **Dire qui a compté cite deux comptes** : la nouvelle a une clé vers qui invite et vers l'invité. `compter_amis` prend donc le compte de qui invite (`for key share`) **avant** sa ligne de
    `codes_ami`, comme la suppression d'un compte, puis ceux des invités à compter, sans jamais attendre (`skip locked`). Un invité en train de supprimer son compte n'est pas compté ; un compte
    tenu un instant par autre chose l'est à la visite suivante. La purge des visiteurs (ADR 0214) peut tenir un instant un invité au palier 4, si c'est un
    visiteur de plus de 30 jours ; elle ne l'efface jamais, puisqu'il a joué. `compter_amis` le saute, et il compte à la visite suivante. À la 301e invitation, `accueillir_joueur`
    n'efface donc qu'un invité dont la partie n'est pas au palier 4 : l'arrivé tenu ailleurs reste en attente, au-delà de 300 pour un moment.
    `accueillir_joueur` prend lui aussi le compte de qui invite avant `codes_ami`. Une première naissance le tient déjà, par l'invitation qu'elle vient d'écrire ; une naissance
    rejouée ne l'écrit plus et peut trouver des invitations en trop : sans ce verrou, elle croiserait la suppression du compte de qui invite.

### Mesures (C-17)

17. Envoyées par l'écran : onglet ouvert, lien copié, lien partagé (un partage abandonné ne compte pas), QR code ouvert, _Vos amis_ ouvert, fiche d'un ami ouverte, « Voir sa fiche » depuis la fenêtre de
    l'ami pillé, « ? » ouvert. Comptées par le serveur : codes donnés, amitiés finies.

### Ce que coûte une visite

18. **À partir du palier 4, `/etat` fait deux appels de plus à la base, l'un après l'autre** : `compter_amis`, puis `coffres_ami`, qui lit par sa clé la ligne de `codes_ami`. Le second
    attend le premier, pour annoncer dès cette visite le coffre tout juste gagné. Un joueur sans code les fait aussi ; la base lui répond tout de suite. Si `coffres_ami` échoue,
    `friendChests` vaut `null` et l'appareil garde le compte qu'il savait.

## Écarté

- **Une phrase sous les places pour expliquer** : l'écran se lit sans elle, et l'aide l'a.
- **Ouvrir les coffres sans demander, à l'ouverture de l'onglet** : on ne prend rien sans un toucher.
- **Des places vides pendant l'attente** : « 0/10 » serait un faux chiffre pour qui a déjà des amis.
- **Une bibliothèque de QR code** : C-07, et 1,8 Ko suffisent.
- **Un message qu'on écrit soi-même au partage** : aucun texte libre entre joueurs (5.2, point 6) ; l'appareil laisse de toute façon le sien.

## Contrôles

- `supabase/tests/acces.sql`, `supabase/tests/deux-sessions.cjs` : la nouvelle « a compté », les payés, la teinte.
- `packages/server/src/friendsPage.test.ts`, `friendChests.test.ts` : la réponse de `/amis`, l'ordre au palier 4 et refusé au 3, les coffres annoncés par `/etat`.
- `packages/client/src/game/qr.test.ts`, `friendLink.test.ts`, `friendVisit.test.ts`, `friendsBook.test.ts`, `friendPlaces.test.ts`, `friendTake.test.ts`, `friendNews.test.ts`,
  `shareLink.test.ts`, `friendHost.test.ts` ; `packages/client/src/ui/FriendsTab.test.ts`, `AccountSheet.test.ts`, `PlayerSheet.test.ts`.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

**Avant et après** (C-16) : la migration passe d'abord. Un serveur d'avant lit la page sans les champs nouveaux ; un site d'avant ignore `friendChests` et n'a pas d'onglet ; devant une partie
en version 44, il voit qu'il est trop ancien, s'arrête et propose de recharger. Un site neuf devant un serveur d'avant n'arrive qu'après un retour arrière du serveur seul. Ce
serveur refuse une partie en version 44 au lieu d'en effacer quelque chose sans rien dire (B-20, comme l'ADR 0063) : toute partie que le serveur neuf a déjà réécrite, par une
visite, un ordre ou un combat, ne s'ouvre plus, ni le jeu ni la page Amis, jusqu'à ce qu'un serveur qui lit la version 44 soit remis en ligne. La base la garde telle quelle :
rien n'est perdu. Une partie restée en version 43 s'ouvre : le point du dehors manque (`friendChests` absent de `/etat`), la page montre les coffres gagnés, et « Prendre » est
refusé sans effet.

**Poids** : la page, le QR code, la fiche et leurs textes se chargent à la demande. Au premier chargement n'entrent que la lecture de `?ami=` et de `friendChests`, l'onglet et l'envoi de l'ordre.

**Écart réparé (C-13).** Le commit `80fb67ad` mêlait à la page deux rangements sans effet : `createRefusals` sorti de `createOrderQueue`, et `PlayerCard`, avec sa feuille, sorti de
`PlayerSheet`. Ces rangements sont entrés d'abord, seuls, par leur propre branche `fiche-et-refus-ranges` (commit `73bde0b2`), fusionnée ensuite dans celle-ci. L'historique n'est
pas réécrit : le commit `80fb67ad` y reste, mais ces rangements n'arrivent plus avec la page.

## Ce qui reste

- **Avant la mise en ligne de cette branche, un gardien lit les totaux `friendCounted` et `friendSameAddress`** (ADR 0205). Aucun écran ne montrait le lien : tout ami déjà compté vient
  d'un appel à la main. S'ils ne sont pas à zéro, on lit `codes_ami.comptes` dans la base avant d'ouvrir l'ordre.

- **Un appareil refusé à la création de compte** (60 comptes par heure et par adresse, ADR 0214) lit pourquoi il attend et quoi faire, et s'ouvre seul : fait par l'ADR 0218. Le lien
  n'est pas perdu : le code reste rangé jusqu'à la première partie rendue (`friendVisit.test.ts`, `crowded.test.ts`).
- **Un visiteur effacé qui revient par le lien d'un ami** lit d'abord que sa partie ne s'ouvre plus (ADR 0214), puis naît près de cet ami s'il commence une nouvelle partie.
- **La remise à zéro d'une saison** devra compter les amis en attente avant d'effacer les parties (9.1, ADR 0209) : elle n'est pas écrite.
- **Devenir amis par accord**, et le lien ouvert par qui joue déjà (5.6) : branche 9.
