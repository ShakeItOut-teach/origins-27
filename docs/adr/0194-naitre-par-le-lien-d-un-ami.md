# ADR 0194 — Naître par le lien d'un ami

Date : 2026-12-25 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; le reste est marqué « choix de
Claude, à confirmer ». Branche `amis-donnees`, partie de `prochaine-version`. Suite des ADR 0186 et 0192. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.1 à 5.4, 7.1 et 7.3.

Une migration, rien à l'écran, aucun format de partie changé, aucune règle du livre changée.

## Contexte

Qui ouvre le lien d'un ami doit naître dans le même océan que lui, un peu éloigné. Le propriétaire a dit :

- « Et on doit pouvoir partager le lien + créer un QR code aux gens. Multi utilisation bien sûr » (24/12/2026) ;
- « Oui, pour commencer » à « entre 25 et 60 cases » (décembre, tâche R-141) ;
- « 11 : 510 » : dix places d'invités quand l'océan est plein (24/12/2026) ;
- « C'est bien ça » : dix pour tout l'océan, et l'ami naît dans un autre si elles sont prises (25/12/2026) ;
- « 24 oui » : la place d'un compte supprimé peut resservir à un ami invité (25/12/2026).

La ligne 6 de la partie 12 demandait en une branche les tables, la naissance, la page `/amis`, le compte des amis, les coffres et
le passage d'un compte à l'autre : plus de 3 500 lignes, trop pour une relecture sérieuse. Cette branche n'en livre que **la
naissance**. La suite est en bas.

## Décision

1. **Trois tables**, fermées à tous sauf au serveur (B-09, B-10) : `codes_ami` (le code d'un joueur), `invitations` (qui a invité
   qui, une fois par compte), `amities` (une ligne par paire, `petit < grand`, un seul lien en cours). Rien de personnel : ni nom,
   ni courriel, ni adresse. Tout part avec le compte.
2. **`invitations.naissance`** garde où l'invité est né : `ocean`, `invite` (une des dix places), `plein` (un autre océan, le sien
   était plein), `ailleurs` (l'hôte n'a pas de place dans la saison). Colonne ajoutée à la conception : sans elle, une arrivée
   rejouée ne saurait plus dire « océan plein ». **Choix de Claude, à confirmer.**
3. **`/etat` lit le champ `ami`**, à côté de `info`, seulement quand la partie n'existe pas encore. Un code abîmé, inconnu ou le
   sien, un compte ancien, une panne de ces fonctions : la partie naît comme sans lien, et la panne va au journal.
4. **Le moteur range les places** (`friendPlaces`, `core/src/friend-places.ts`), avec les vitrines de l'océan de l'hôte : de 25 à 60
   cases, mélangées par une graine ; puis la plus proche au-delà ; puis les cases prises et celles à moins de 25, de la plus
   éloignée à la plus proche. Les dix numéros d'invités suivent, ceux qui ont une case à bonne distance d'abord.
5. **La base donne la première libre** (`prendre_place_ami`), sous le verrou de la saison, celui de `prendre_place`. Dans la même
   transaction : la place, l'invitation, l'amitié. Elle refuse une place d'invité hors des dix. Rejouée, elle rend la même chose.
6. **Trente amis au plus** (« On laisse 30 amis maintenant »). Liste pleine, l'invité entre et reste invité, sans être ami.
7. **L'invité reçoit un coffre ordinaire** de plus que les dix de l'arrivée (« 4 oui llinvité reçoit aussi un coffre »). Il est dans la partie
   dès sa création : ni ordre, ni écriture de plus.
8. **Une place qui a déjà servi est propre.** Un déclencheur sur `places` efface les voix données à l'ancien occupant. La conception
   le mettait dans `prendre_place_ami` ; or une place d'ami libérée peut aussi revenir par `prendre_place`, dans un océan pas
   encore rempli. Le déclencheur couvre les deux. `noter_attaque` ignore une attaque partie avant l'arrivée du défenseur ; elle
   rentre alors comme contre un joueur disparu.
9. **La mesure** (C-17) : une arrivée par un lien ajoute un à l'un de cinq totaux par jour (`friendBornNear`, `Far`, `Guest`,
   `Full`, `Elsewhere`, dans `usage_gestes`), sans le joueur, sous des noms que l'appareil ne peut pas envoyer.
10. **Remise à zéro** : les trois tables sont gardées, comme les comptes (« 21 oui ils restent amis »).

### Écarté

- **Refuser l'entrée quand la fonction échoue** : le lien ne doit jamais empêcher de jouer. L'invité perd alors son invitation.
- **Lire la partie de l'hôte pour savoir où il est** : sa vitrine le dit déjà. Elle a au plus une minute de retard. Un hôte sans
  vitrine compte à sa case de naissance.

## Contrôles

- `core/src/friend-places.test.ts` : toutes les places, une fois chacune, dans l'ordre, dans les quatre zones ; hôte déplacé ; case
  prise ; numéros d'invités ; même graine, même liste ; le coffre.
- `server/src/friends.test.ts` : par `/etat`, les cinq arrivées, la mesure, les codes abîmés, le compte ancien, chaque fonction en panne
  ou illisible, une partie déjà là, deux onglets.
- `supabase/tests/acces.sql` : 501e joueur invité ou non, 511e, arrivée rejouée, places hors bornes, place redonnée (ordinaire et
  d'invité) sans voix ni attaque héritée, comptes anciens, son propre code, hôte absent de la saison, liste pleine, compte supprimé,
  droits, index.
- `supabase/tests/deux-sessions.cjs` : deux invités sur la dernière place ordinaire ; un invité dans deux onglets.
- `supabase/tests/remise-a-zero.sql` : les trois tables gardées. Il ne tourne que dans le flux de la remise à zéro.

**Coût** (B-12 à B-14) : deux appels et une lecture de foule de plus, pour une naissance par un lien seulement. Rien pour les autres
visites. `invitations` a au plus une ligne par compte.

## Ce qui reste, en trois branches (choix de Claude, à confirmer)

Tant qu'elles n'y sont pas, personne n'a de code : **cette branche ne change rien au jeu**.

1. **`amis-page`** : donner un code, `/amis` (lire, regarder, finir, vues), les nouvelles et leur purge.
2. **`amis-coffres`** : compter au palier 4, 300 invitations en attente, trente payés, le bonus du dixième, `takeFriendChests`.
3. **`amis-comptes`** : `transferer` (amis, code et invitations suivent le compte), compter avant une remise à zéro, effacer les amitiés
   finies avec leur saison. **Avant toute mise en ligne de la page** : sans elle, un visiteur invité qui se connecte à un compte perd son ami.
