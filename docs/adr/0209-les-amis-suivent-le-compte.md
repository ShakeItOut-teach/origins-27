# ADR 0209 — Les amis suivent le compte

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-comptes`, partie de `prochaine-version`. Suite des ADR 0194, 0199 et 0205. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 7.4, 9.1 et la ligne 6 c de la partie 12.

Une migration, un appel du serveur, rien à l'écran, aucun format de partie changé, aucune règle du livre changée.

Mise à jour du 26/12/2026 : l'ADR 0211 ajoute `petit_vu_le` et `grand_vu_le`, les échange ici avec `petit` et `grand`, et fait suivre les deux
sortes d'avertissement. Un ami commun garde la ligne de Q, avec l'heure de Q.

Mise à jour du 26/12/2026, plus tard : l'ADR 0216 redéfinit `porter_la_partie` pour qu'une personne déjà comptée ne compte plus (points 5 et 8).

Changée en partie par l'ADR 0225 (27/12/2026) : `transferer` et `reprendre_partie` effacent aussi les demandes d'ami des deux comptes, et
prennent d'abord les comptes de qui a une demande avec l'un des deux. Deux sortes de nouvelles s'effacent en plus (point 8) : le double de « … est votre ami. » pour un ami commun, et
une fin d'amitié entre Q et quelqu'un que P lui rend.

Changée en partie par l'ADR 0215 (26/12/2026) : `prendre_place_ami` relit à qui est le code après avoir obtenu le verrou d'amis, donc un ami né pendant le
transfert suit le compte lui aussi (« Ce qui reste », deuxième point).

Complétée par l'ADR 0275 (30/12/2026) : la remise à zéro suivante est écrite, et elle compte les amis en attente comme demandé ici. L'ancienne
et son test sont retirés.

## Contexte

Un visiteur qui se connecte à un compte par courriel y amène sa partie (`transferer`). Ses amis, son code, ses invitations et ses coffres
d'ami restaient sous l'ancien compte, que plus personne n'ouvre. Et une remise à zéro efface les parties : les amis arrivés au palier 4 mais pas
encore comptés auraient été perdus. Le propriétaire a dit (ADR 0186) :

- « 21 oui ils restent amis » ;
- « Chaque nouvel utilisateur donne un coffre et au dizieme ya un bonus de +10 coffres offert » ;
- « On laisse 30 amis maintenant » ;
- « 3 oui 10 et 30. » : dix coffres de bonus, une seule fois, et trente amis payés par saison.

Une revue avait aussi trouvé un blocage croisé : `transferer` verrouillait les parties, puis sa clé étrangère demandait le compte d'arrivée ; une
suppression de ce compte fait l'inverse.

## Décision

P est le visiteur, Q le compte par courriel.

1. **`transferer`, même signature et mêmes droits, porte la part d'amis**, à la fin de la même transaction que la partie. Si la partie ne bouge
   pas (Q a déjà récolté, P n'est pas un visiteur, Q a disparu), rien d'autre ne bouge.
2. **Les compteurs s'additionnent, sans dépasser la règle du propriétaire** (« 3 oui 10 et 30. »). Amis comptés, coffres gagnés et coffres pris
   s'additionnent. Les amis payés ne s'additionnent que pour la même saison, trente au plus ; sinon la plus récente l'emporte. Le bonus du
   dixième est gagné une fois : si les deux comptes l'avaient, dix coffres partent ; et chaque ami payé au-delà de trente retire le sien. Un coffre
   déjà pris n'est jamais repris. **Ce dernier point est un choix de Claude, à confirmer.** Réunir plusieurs
   visiteurs l'un après l'autre suit la même règle.
3. **Le bonus atteint en réunissant deux comptes** (six amis d'un côté, cinq de l'autre) est donné à la visite suivante : `compter_amis` ne
   s'arrête plus quand aucun ami n'est nouveau, si dix sont comptés sans bonus. Sans cela, il aurait attendu un ami de plus. Seule cette
   condition change ; le calcul du dixième passe avant elle. **Choix de Claude, à confirmer.**
4. **Le code** : celui de Q reste et celui de P cesse de marcher ; si Q n'en a pas, celui de P suit.
5. **L'invitation reçue par P** ne suit que si Q est un compte neuf (ni partie, ni place, ni première visite, ni invitation) et si ce n'est pas Q qui
   l'a invité. Sinon elle s'efface, même si P est au palier 4 et pas encore compté : la personne n'était pas nouvelle. La partie garde
   son coffre d'invité et sa place, même d'invité. **Choix de Claude, à confirmer.**
   **Une personne déjà comptée ne compte plus jamais**, quel que soit l'hôte du compte rejoint. Si P a déjà compté, son invitation passe à Q, même déjà ouvert,
   à la place de celle de Q quand elle attend encore ; si celle de Q a déjà compté, elle reste seule. L'hôte qui a gagné le coffre garde donc la place remplie et le
   portrait ; l'autre hôte garde l'ami, sans coffre ni place. **Choix de Claude, à confirmer.**
6. **Les invitations faites par P** passent à Q ; celle de Q lui-même s'efface. Q peut alors en avoir plus de 300 en attente : la prochaine
   naissance par son lien ramène à 300 (ADR 0205, point 6).
7. **Les amitiés de P passent à Q**, `petit` et `grand` remis dans l'ordre, les finies comprises : la détection de triche les lira. Celle entre P et Q
   s'efface. Un ami commun garde le lien de Q. **Les colonnes `petit_vu_le` et `grand_vu_le` n'existent pas encore** : la branche 7
   (`amis-triche`), qui les ajoute, les échangera ici avec `petit` et `grand`.
8. **Les nouvelles d'ami suivent** : celles de P, et celles qui parlent de P. Entre P et Q, elles s'effacent : la table refuse une nouvelle de soi à
   soi. S'effacent aussi une fin d'amitié entre P et quelqu'un qui est encore l'ami de Q, dans les deux sens, et l'arrivée de P chez un hôte à qui
   celle de Q est déjà annoncée ; de même « a compté », dit une seule fois à un hôte. **Choix de Claude, à confirmer.**
9. **Trente amis au plus, par `reprendre_partie`.** Les chiffres viennent de `data` et doivent arriver en paramètre (B-03) ; or `transferer` garde
   sa signature. Le corps vit donc dans `porter_la_partie`, fermée à tous, serveur compris. `reprendre_partie` reçoit quatre bornes (amis, amis
   payés, coffres par ami, bonus) et les lui passe ; `transferer` l'appelle sans borne. Q garde tous ses amis, puis les plus anciens de P, lus sous
   le verrou d'amis. Les amitiés en trop sont finies par `finir_ami`, dans la même transaction : l'ami en trop lit la même nouvelle que pour
   une amitié finie (`fini`). **Choix de Claude, à confirmer.**
10. **Les marques d'adresse suivent, avec leur jour d'origine** (`marques_adresse`) : sinon un ami de la même adresse ne serait plus vu par la
    mesure `friendSameAddress`. Une marque du jour déjà portée à Q n'est plus nouvelle pour lui : le signalement « meme_ip » attend sa prochaine marque
    nouvelle, un jour au plus si les deux joueurs reviennent.
11. **L'avertissement de triche suit** (`sanctions`), sauf si Q en a déjà un pour la même saison : celui de P reste alors sous l'ancien compte. Sans
    cela, un joueur averti redevenait un joueur jamais averti. **Choix de Claude, à confirmer.**

### Ce qui efface les parties aujourd'hui : rien

- **Le passage de saison n'existe pas** : aucune fonction ne remet une partie à zéro quand une saison commence (conception, fait 14). Il n'y a donc
  rien à y brancher.
- **La seule remise à zéro écrite, `supabase/operations/remise-a-zero-saison-1.sql`, a servi** le 22/12/2026. Elle refuse toute base dont la
  dernière saison n'est pas la 1 : elle ne tournera plus jamais en ligne, et son test ne tourne que dans son propre flux. Ni l'une ni l'autre ne
  change : ce serait un essai que personne ne lance.
- **La prochaine remise à zéro** est un autre bloc, avec un autre ADR (ADR 0153). Rien n'est écrit d'avance pour lui (C-04). Il devra compter les
  amis en attente, dans sa transaction, et son test devra le prouver ; aucune machine ne l'impose :
  1. verrouiller aussi `codes_ami`, en mode `exclusive`, après `places` et juste avant `etats_joueur` : une visite qui compte finit alors avant
     lui, ou attend sans rien tenir ;
  2. après ses verrous et avant d'effacer `etats_joueur`, appeler `compter_amis` pour chaque inviteur qui a une invitation en attente, avec les
     chiffres de `data` et la saison qui finit. La formule reste unique ;
  3. écrire chaque réponse par `noter_gestes` (`friendCounted`, `friendSameAddress`, `friendTenth`, `friendThirtieth`), au plafond des gestes au
     plus : au-delà, la valeur serait ignorée.

  **Écart à B-12, assumé** : cette boucle fait un appel par inviteur et n'a pas de borne. Une borne perdrait des amis ; un seul lot
  recopierait la formule. Elle est lancée une fois, à la main, jamais par un joueur. Sa durée suit le nombre d'inviteurs en attente, et n'est
  pas mesurée.

### Les verrous (B-29)

L'ordre de la partie 7.4 : les comptes, les parties, leurs lignes (places, planches, marques, sanctions), le verrou d'amis de P et de Q,
`codes_ami`, puis les invitations, les amitiés et les nouvelles.

- **Les comptes d'abord** (`for key share`, par identifiant croissant) : P, Q, **chaque ami de P et qui a invité P**. Remettre `petit` et `grand` dans l'ordre change
  parfois les deux colonnes ; la clé étrangère demande alors le compte de l'ami. Pris à la fin, ce verrou croiserait la suppression de ce
  compte. Celle de l'hôte des deux comptes croiserait de même leurs invitations.
- `transferer` relit ensuite que P et Q existent. Un compte d'arrivée supprimé pendant l'attente : la partie reste au visiteur, réponse `false`.
- **La part d'amis vient en dernier**, après les places : `prendre_place_ami` prend une place, puis le verrou d'amis.
- **Sous le verrou d'amis, deux choses sont relues** : Q n'a pas reçu d'invitation en naissant par un lien pendant l'attente (la sienne reste, celle de
  P s'efface), et la liste des amis de P, pour que le dernier venu passe la borne avant les anciens.
- Un ami arrivé par le lien de P entre la lecture de ses amis et le verrou d'amis suit aussi. Son compte n'est pas verrouillé d'avance : s'il le
  supprimait à cet instant, PostgreSQL arrêterait l'un des deux, sans rien laisser à moitié.

### Écarté

- **Écrire 30 dans `transferer`** : un chiffre du jeu dans la base (B-03).
- **Donner un troisième paramètre à `transferer`** : le serveur d'avant appelle encore l'ancienne pendant la mise en ligne, et la conception (9.2)
  demande la même signature ou un nom nouveau.
- **Effacer sans rien dire les amis en trop** : l'ami verrait sa liste changer sans savoir pourquoi.

## Contrôles

- `supabase/tests/acces.sql` : vers un compte neuf, tout suit, et l'invité compte encore pour qui l'a invité ; vers un compte ancien, coffre et place gardés,
  invitation effacée, compteurs additionnés, bonus pas donné deux fois ; amis payés de deux saisons ; bonus atteint à deux ; amitié entre les deux comptes ; ami
  commun, ses nouvelles ; l'un invité par l'autre, dans les deux sens ; deux invitations reçues ; compte déjà arrivé, ou déjà placé ; trente amis ; reprises refusées ;
  trente payés et un seul bonus, à deux et à trois comptes ; marques d'adresse, des deux côtés ; avertissement ; droits, `porter_la_partie` fermée au serveur ; index.
- `supabase/tests/deux-sessions.cjs` : le compte d'arrivée supprimé pendant le transfert ; un ami du visiteur supprimé pendant le transfert ; le compte
  d'arrivée né par un lien pendant le transfert ; un ami né par le lien du visiteur pendant la reprise. Sans les verrous sur les comptes, PostgreSQL
  verrait un blocage croisé dans les deux premiers. Les transferts simultanés d'avant restent essayés.
- `packages/server/src/router.test.ts` : `/reprendre` appelle `reprendre_partie` avec les quatre chiffres de `data`.
- `packages/server/src/friendChests.test.ts` : le bonus de deux comptes réunis, sans ami nouveau, est mesuré dans `friendTenth`.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

**Avant et après** (C-16) : la migration passe avant le serveur. Un serveur d'avant appelle `transferer` : les amis suivent, sans aucune des bornes,
le temps de la mise en ligne. L'appareil ne voit aucune différence.

**Mesure** (C-17) : aucune nouvelle. Rien n'est offert de plus au joueur ; le bonus donné à la réunion compte dans `friendTenth`.

**Coût** (B-12) : une fois par connexion. Chaque lecture passe par une clé ou un index des tables d'amis. Un inviteur a 300 invitations en
attente au plus, ou environ 600 après la réunion de deux comptes, jusqu'à la naissance suivante par son lien ; `compter_amis` les lit alors toutes.

## Ce qui reste

- **Un compte qui a déjà récolté** garde sa partie : celle du visiteur reste derrière, et ses amis avec elle, comme avant.
- **Un ami qui ouvre le lien de P pendant les derniers instants du transfert** peut être inscrit sous l'ancien compte : `prendre_place_ami` lit le code
  avant d'attendre le verrou d'amis, et ne le relit pas. Son coffre serait perdu pour Q. **Corrigé par l'ADR 0215.**
- **Fermer `transferer`** : à la mise en ligne suivante, une migration retire à `service_role` le droit de l'appeler. Pas ici : le serveur d'avant
  l'appelle encore. `reprendre_partie` ne passe pas par elle.
- **La vitrine** laissée sous l'ancien joueur par `transferer` : sa propre migration, à part.
- **7, `amis-triche`** : échanger les deux heures `vu_le` dans `transferer`, et dire laquelle reste pour un ami commun.
