# ADR 0205 — Les coffres d'ami, comptés et pris

Date : 2026-12-25 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-coffres`, partie de `prochaine-version`. Suite des ADR 0194 et 0199. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.1, 7.1 à 7.4, 9.4 et la ligne 6 b de la partie 12.

Une migration et un ordre nouveaux, rien à l'écran d'un joueur, aucun format de partie changé, aucune règle du livre changée.

## Contexte

Depuis l'ADR 0194, l'invité reçoit son coffre à la naissance. Qui l'invite, lui, ne recevait rien. Le propriétaire a dit (ADR 0186) :

- « Chaque nouvel utilisateur donne un coffre et au dizieme ya un bonus de +10 coffres offert » ;
- « 2 oui un ami au palier 4 compte si non non. » ;
- « 3 oui 10 et 30. » : dix coffres une seule fois, trente amis payés par saison ;
- « 4 oui llinvité reçoit aussi un coffre » ;
- « 13 s'ils sont déjà dans le même océan ce n' est pas un lien de parrainage » ;
- « 14 oui » : ce sont des coffres de héros.

## Décision

1. **Les chiffres vivent dans `data`** (`FRIENDS`) et arrivent en paramètres à la base : palier 4, un coffre par ami, trente payés par
   saison, dix de plus au dixième, 300 invitations en attente. Un essai vérifie que le palier est celui où la page des amis s'ouvre.
2. **Compter est paresseux.** `compter_amis` est appelée à chaque visite (`/etat`) d'un joueur au palier 4 ou plus, en même temps que la
   sanction à voir, et à l'ouverture de la page (`/amis {}`), juste avant de la lire. Une panne va au journal et n'empêche ni la visite ni la
   page. Le serveur ne sait pas qui a un code : sans code, la base répond tout de suite. Le palier de l'invité est celui de sa partie
   **enregistrée**, comme la conception le dit : il compte après sa propre visite, pas à l'instant où le temps l'y ferait entrer.
3. **Seule `invitations` compte.** Une amitié par accord n'y écrit rien : entre joueurs déjà du même océan, ni coffre, ni bonus.
4. **Le compte ne descend jamais.** Les totaux sont sur la ligne de qui invite, sans rien y désigner. Un invité compté puis supprimé ne rend
   ni sa place parmi les trente, ni son coffre. Un invité supprimé avant d'être compté ne compte pas.
5. **Les trente repartent quand la saison en cours avance**, jamais quand elle recule : une demande partie avant le changement de saison ne rend
   pas trente places. Le dixième se juge sur tous les amis comptés, saisons confondues ; le bonus s'ajoute au plus une fois par compte. Le trente
   et unième compte, sans coffre.
6. **La 301e invitation.** `accueillir_joueur` appelle `prendre_place_ami`, puis, sous le verrou de la ligne de qui invite, compte
   d'abord les invités arrivés au palier 4 ; s'il en reste plus de 300, la plus ancienne en attente s'efface, jamais celle qui vient de
   s'écrire. L'invité effacé garde sa partie et son amitié. C'est une fonction à part : les chiffres de `data` manquaient aux paramètres de
   `prendre_place_ami`, une fonction de la base n'a qu'une version, et le serveur d'avant appelle encore l'ancienne pendant la mise en
   ligne. **Choix de Claude, à confirmer.**
7. **L'ordre `takeFriendChests`**, sans aucun paramètre, au palier 4. Le serveur lit _n_ (`coffres_ami`) et le donne au moteur. Le moteur
   ajoute _n_ coffres de héros, ou refuse par `noChest` ; un appareil, qui ne sait pas _n_, prévoit ce refus. **Tout se prend d'un coup.**
8. **`enregistrer_coffres_ami`** écrit la partie, l'ordre et les coffres pris dans une transaction, ou rien. Elle refuse si la partie a une
   autre version, si l'ordre est déjà écrit, ou s'il reste moins de _n_ coffres ; le serveur relit et recommence. Un ami compté entre la lecture et
   l'écriture reste à prendre. Une contrainte de la table refuse plus de coffres pris que gagnés.
9. **La page** dit combien d'amis comptent (`counted`), combien de coffres restent à prendre (`chests`), et, pour chaque ami que le
   joueur a invité, s'il compte déjà (`counted`). Un ami que le joueur n'a pas invité n'a pas ce mot.
10. **L'index des invitations en attente** est `(inviteur, cree_le, invite)`, pour celles qui ne comptent pas encore, au lieu de
    `(inviteur, compte_le)` : il donne la plus ancienne sans trier. **Choix de Claude.**

### Les verrous (B-29)

L'ordre est celui de la conception (7.4). `compter_amis` ne tient que la ligne `codes_ami` de qui invite, puis ses invitations ; elle lit les
parties des invités sans les verrouiller. `enregistrer_coffres_ami` prend le compte (`for key share`, car l'ordre écrit cite le compte), la partie,
puis `codes_ami`. `accueillir_joueur` prend `codes_ami` en dernier, après la saison et les verrous d'amis. Aucune ne prend une partie
après un verrou d'amis.

`for key share` demande au propriétaire de la fonction le droit UPDATE sur `auth.users` : `acces.sql` le vérifie, et la requête à jouer avant la
mise en ligne est celle de l'ADR 0199.

### Les mesures (C-17)

Cinq totaux par jour et par palier, sans joueur, que l'appareil ne peut pas envoyer : amis comptés (`friendCounted`), ceux venus de la même adresse
que leur ami (`friendSameAddress`), joueurs arrivés au dixième (`friendTenth`) et à trente payés dans la saison (`friendThirtieth`), coffres
pris (`friendChestsTaken`). Les coffres pris comptent aussi parmi les coffres de héros gagnés. Comme tout geste, un total est plafonné à cent par
appel. La même adresse se lit dans `marques_adresse`, gardée 30 jours : c'est une mesure, jamais un refus.

« Revenus après sept jours » n'est pas mesuré ici : il se lira dans `invitations` et `presences`, qui ont déjà les deux dates.

### Le dépôt

`later` et `noteGestures` quittent `play.ts` pour `notes.ts`, sans changer. Fichier de la barrière touché (C-02) :
`docs/regles/dette.json`, seulement pour y noter les lignes de commentaire retirées de `apply.ts` et de `play.ts`.

## Conséquences

**Règles touchées, aucune changée** : B-01 à B-03 (la règle dans le moteur, les chiffres dans `data`), B-05 et B-06 (ordre rejoué, écriture d'un
seul coup), B-07 (une panne du compte ne coûte rien au joueur), B-08 (débit de `/etat`, `/ordre` et `/amis`), B-09 et B-10 (rien pour un joueur
connecté ou non), B-12, B-13, B-18, B-24, B-29, C-16, C-17.

**Un site resté ouvert** ne connaît ni l'ordre ni les nouveaux champs de la page : rien ne change pour lui. **Un serveur d'avant** sur la base
d'après marche : aucune fonction qu'il appelle n'a changé de signature.

**Coût** (B-12 à B-14) : un appel de plus par visite à partir du palier 4, qui lit au plus 300 invitations par leur index et le palier de leur partie par sa
clé. Une naissance par lien compte les invitations en attente par le même index.

**Le numéro de la migration** est `20261225000006`. `000005` est réservée à une autre branche : si celle-ci entrait dans `main` la première, le
contrôle des dates refuserait ensuite `000005`. Les deux partent ensemble avec `prochaine-version`, ou `000005` d'abord.

## Ce qui reste

- **6 c, `amis-comptes`** : `transferer` et la remise à zéro. Jusque-là, un visiteur qui se connecte à un compte laisse ses coffres d'ami derrière
  lui. Personne ne voit encore son lien.
- **8, `amis-page`** : montrer la place remplie et envoyer l'ordre. L'appareil doit l'envoyer sans le prévoir, puisqu'il le refuserait seul. La
  nouvelle « a compté » (conception, 5.2) n'est pas écrite : la ligne 6 b ne la demande pas, et la base n'accepte aujourd'hui que `arrive` et `fini`.
