# Les amis et la photo de profil — conception

Date : 2026-12-24 · État : décidée pour ce qui est entre guillemets, **proposition** pour le reste · Branche
`amis-et-photo`, partie de `prochaine-version` (e3675321) · ADR 0186 (amis) et 0187 (photo)

Ce qui est livré ici est marqué « livrée » dans la partie 12. Les chemins sont
sous `packages/` sauf mention ; `mig/` veut dire `supabase/migrations/`. Les lignes citées ont été relues sur 85505b33.

Mise à jour du 24/12/2026 au soir : il a répondu aux cinq questions (partie 1.4). Trois changements : dix places
d'invités, 501 à 510 (partie 5.4) ; tout ce qui se gagne pour la photo repart à zéro à chaque saison (partie 6), donc
plus de table `portraits` ; la liste des branches (partie 12).

Mise à jour du 25/12/2026 : il a répondu à la question 16 et confirmé les dix places (partie 1.5). Deux joueurs du même
océan deviennent amis par accord (partie 5.6). La première branche, `vraie-case`, est dans `prochaine-version`
(85505b33, ADR 0189) : ce qu'elle change ici est dans les faits 18 et 19 et la partie 5.4.

Mise à jour du 25/12/2026, plus tard : il a répondu aux questions 21 à 24 (partie 1.6). Les amis le restent d'une saison à
l'autre ; l'ami pillé est puni aussi, contre notre conseil (partie 8, triche 4) ; les renforts ne sont pas de la triche ; une
place libérée peut resservir.

Comment la lire :

- **Entre guillemets, dans les parties 1 et 2** : le propriétaire, mot pour mot, fautes comprises ; ou, précédé de « il a
  choisi », le texte d'un choix que Claude lui proposait ; ou une question ou un conseil de Claude, dit comme tel.
- **Lecture** : une façon de comprendre ses mots.
- **Consigne** : une règle reçue avec la commande de cette spécification, sans phrase de lui.
- **Choix de Claude** : une proposition qu'il peut changer.
- **En italique** : un texte d'écran proposé.

## 1. Ce qu'il a décidé

### 1.1 Les amis (24/12/2026)

- « Tiens, peux tu créer un onglet Amis ? », « Et on doit pouvoir partager le lien + créer un QR code
  aux gens. Multi utilisation bien sûr », « Chaque nouvel utilisateur donne un coffre et au dizieme ya un
  bonus de +10 coffres offert ».
- « Ça serait à mettre dans l'onglet du profil ».
- « 1 B » : la page « Les dix places ».
- « 2 oui un ami au palier 4 compte si non non. » **Lecture** : atteindre le palier 4 suffit ; revenir un
  autre jour n'est pas exigé.
- « 3 oui 10 et 30. » : le bonus une seule fois, au dixième ; 30 amis payés au plus par saison.
- « 4 oui llinvité reçoit aussi un coffre ». « 5 oui » : on peut attaquer un ami.
- « J'avais déjà définis les amis dans ce jeu, localisation et avantages » : les règles de décembre valent.
- « 1 oui c'était bien ça. On laisse 30 amis maintenant ». **Lecture** : 30 remplace la limite de 4, et
  les 30 ont les avantages.
- Océan plein : voir sa réponse « 11 : 510 », partie 1.4.

### 1.2 Les amis, en décembre (tâche R-141, jamais construit)

- « Obligatoirement dans le même monde mais placés aléatoirement. » (ADR 0031) ; « Laissons les un peu
  éloignés » (ADR 0032) ; entre 25 et 60 cases (il a choisi « Oui, pour commencer », spécification R-141, partie 13).
- « une fois les alliances ouvrent, on peut rejoindre oui » (ADR 0029).
- « quand l'autre décide de monter aussi il payera aussi et sera localisé à ses côtés, c'est tout. on
  peut dire que nous ne sommes plus amis oui dans un coin "amis" » (ADR 0037, section 7).
- Un seul suffit pour défaire le lien, et l'autre est prévenu (il a choisi « Oui, un seul suffit »).
- « Il est aussi possible de défendre un allié de guilde comme un allié ami. l'allié ami ne peut être
  connu que par un haut niveau de renseignement » ; puis il a choisi « Niveau 3 », et il a choisi « Oui, des renforts ».
- « Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » (ADR 0054) ; la sanction part :
  il a choisi « toute seule » (ADR 0055) ; « à l'équilibre de 20% d'écart ce n'est pas grave » (ADR 0061).
- Ni échange ni don entre joueurs (ADR 0035).

### 1.3 La photo (24/12/2026)

- « Un chantier, la personnalisation possible de la photo de profile qui sera possible de voir
  lorsqu'on touchera ma cellule depuis l'océan ou dans les classements il faut qu'on prépare la
  personnalisation ».
- « oui au reste ». **Lecture** : oui aux cinq conseils de la planche. C, « La cellule habitée » ; un héros
  trouvé se montre, sans son niveau ; un contour « Cuirasse » en repoussant 10 attaques ; toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte »,
  sans bouton d'attaque. Le conseil 4 (« une figure gagnée reste aux saisons suivantes ») est **remplacé** par sa
  réponse 12, partie 1.4.
- Le début de cette réponse, « Vraies moyennes, toute la page devient l'eau », **ne parle pas de la
  photo** : l'ADR 0177 (« Ses réponses ») dit que ces deux morceaux répondent à d'autres sujets. Rien n'en
  est tiré ici.
- ADR 0115 : « un contour + l'icone de notre APEX pour la saison prochaine », « Oui et surtout sur son icone
  de profil ». Décidé, jamais construit : ce chantier le construit.

### 1.4 Ses réponses aux cinq questions (24/12/2026, au soir)

Les numéros 10 à 14 étaient les questions 1 à 5 de cette conception.

> « 10 oui
> 11 : 510
> 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0.
> 13 s'ils sont déjà dans le même océan ce n' est pas un lien de parrainage
> 14 oui »

| Sa réponse                                                                    | La question posée                                                                                                               | Lecture                                                                                                                                                            |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| « 10 oui »                                                                    | garder « on peut attaquer un ami » et la règle contre la triche, avec un avertissement avant le troisième pillage de la semaine | on peut attaquer un ami ; le jeu prévient avant le troisième pillage de la semaine toujours dans le même sens                                                      |
| « 11 : 510 »                                                                  | océan plein : un autre océan, ou les places 501 à 510                                                                           | l'ami invité prend une des places 501 à 510, dans le même océan, avec tous les avantages ; ces dix places ne servent qu'à des amis invités. Au-delà : partie 1.5   |
| « 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0. »   | l'animal d'APEX pour toujours, son contour une saison                                                                           | tout ce qui se gagne pour la photo repart à zéro. Reste l'ADR 0115 : l'APEX d'une saison porte son contour et son animal pendant la saison suivante, puis les perd |
| « 13 s'ils sont déjà dans le même océan ce n' est pas un lien de parrainage » | deux joueurs du même océan, amis par le même lien, sans coffre                                                                  | entre eux, le lien ne donne ni coffre, ni place parmi les dix, ni bonus. Ils peuvent quand même devenir amis : partie 1.5                                          |
| « 14 oui »                                                                    | les coffres d'invitation sont des coffres de héros                                                                              | oui                                                                                                                                                                |

### 1.5 Ses réponses du 25/12/2026

À la question 16, « Deux joueurs du même océan peuvent-ils devenir amis, sans coffre, si l'autre accepte ? » :

> « 16 oui et cela fera qu'ils peuvent se suivre ensemble dans la suite de l'aventure. »

À « ces dix places sont pour tout l'océan, pas dix par joueur. Si elles sont toutes prises, l'ami suivant naît dans un
autre océan » :

> « C'est bien ça »

- **Lecture** de « se suivre » : en montant de zone, chacun peut s'installer à côté de l'autre, et chacun paie sa montée
  (7.5). C'est l'avantage de décembre, ouvert aussi à ces amis.
- « dans la suite de l'aventure » peut aussi vouloir dire la saison suivante : il a répondu, partie 1.6.

### 1.6 Ses réponses aux questions 21 à 24 (25/12/2026)

> « 21 oui ils restent amis
> 22 celui qui est pillé est puni aussi,
> 23 non
> 24 oui »

| Sa réponse                                 | La question posée                                                                                                                                        | Lecture                                                                                                                                                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « 21 oui ils restent amis »                | « À la saison suivante, deux amis restent-ils amis, et le jeu les remet-il dans le même océan ? » (conseil : oui aux deux, tant qu'il reste de la place) | les amis le restent. Il ne redit rien du même océan : **lecture**, oui, de ce « oui » et de sa phrase du même jour, « ils peuvent se suivre ensemble dans la suite de l'aventure » |
| « 22 celui qui est pillé est puni aussi, » | « Quand un joueur pille son ami toujours dans le même sens, l'ami pillé est-il puni aussi ? » (conseil : non)                                            | oui, **contre le conseil** : les deux comptes sont jugés (partie 8, triche 4). Il ne dit pas de quelle punition : partie 11                                                        |
| « 23 non »                                 | « S'envoyer des renforts toujours dans le même sens, sans se piller, est-ce de la triche ? » (conseil : non)                                             | seuls les pillages comptent                                                                                                                                                        |
| « 24 oui »                                 | « Quand un joueur supprime son compte, sa place peut-elle servir à un ami invité ? » (conseil : oui)                                                     | oui, rendue propre (7.3)                                                                                                                                                           |

## 2. Ses décisions qui se contredisaient

|                                 | D'un côté                                               | De l'autre                                                                                                   | Où l'on en est                                            |
| ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| 1. Attaquer un ami              | « 5 oui » (24/12)                                       | « Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » (ADR 0054), puni tout seul (ADR 0055) | **tranché**, « 10 oui » : les deux, avec un avertissement |
| 2. Océan plein                  | « on peut déroger et passer à 501 jusqu'a 510 » (03/12) | l'ami naît ailleurs (consigne du 24/12, sans phrase de lui)                                                  | **tranché**, « 11 : 510 »                                 |
| 3. La durée de ce qui est gagné | « pour la saison prochaine » (ADR 0115)                 | « oui au reste » (24/12), à « Une figure gagnée reste-t-elle à vous aux saisons suivantes ? »                | **tranché**, « Chaque saison remet ça a 0. »              |
| 4. La force d'un groupe         | « ça peut être trop fort » (ADR 0029)                   | « On laisse 30 amis maintenant » (24/12)                                                                     | ouvert : la mesure de la partie 10 éclaire                |

## 3. Ce que dit le code

1. **Rien n'existe** des amis, d'un message du jeu ni des téléportations : aucun ordre de ce genre dans
   `data/src/orders.ts`, aucune table dans `mig/`. **Construit depuis (ADR 0194 et 0199)** : `codes_ami`, `invitations`,
   `amities` et `nouvelles_ami` ; un seul ordre, `takeFriendChests` (ADR 0205) ; ni message, ni téléportation.
2. **Une partie naît à la première visite** : `loadOrCreateAlone` (`server/src/service.ts:140-156`) prend une
   place par `prendre_place` (`mig/20261130000005_un_monde_de_500_places.sql:121-212`), sous le verrou de la
   ligne de la saison. Une place déjà tenue est sautée (l. 190-194) : une place prise hors de l'ordre
   ne casse pas le compte de 500. **Construit depuis (ADR 0194)** : toute partie neuve demande sa place à `prendre_place_ami`, par `accueillir_joueur` (ADR 0205), qui appelle
   `prendre_place` pour qui n'est pas invité.
3. **Construit depuis (ADR 0192)** : une place numérotée 500 ou plus n'existait pour personne. Les numéros 500 à 509 sont
   maintenant ceux des invités, comme la partie 5.4 les conçoit ; personne ne les reçoit encore.
4. **Il y a peu de places entre 25 et 60 cases.** Calcul fait avec `cellIn` et `cellDistance`
   (`core/src/ocean.ts`) sur cinq graines : autour d'une cellule de la première zone, de 29 à 62 places sur
   500, 46 le plus souvent. Trente amis et les autres joueurs peuvent les remplir : il faut un repli.
5. **On ne renforce pas plus haut que soi.** `escortTrip` (`core/src/versus.ts:135-139`) cherche l'allié dans
   `oceanRivals`, qui ne contient que sa zone et les plus profondes (`core/src/rivals.ts:152-160`). Un ami qui
   arrive ne peut pas défendre un ami déjà monté ; l'inverse marche.
6. **Les renforts s'ajoutent sans plafond** (`core/src/versus.ts:304-307`). Un joueur n'a qu'une escorte à la
   fois (l. 152). La base ne limite pas le nombre d'aidants (`noter_renfort`, même migration, l. 431-447).
7. **`RULES.reinforcements` est autre chose** : l'aide passive des organismes simulés de l'alliance, à 25
   cases ou moins (`core/src/rivals.ts:293-315`, `data/src/balance.ts:348`). Les amis n'y touchent pas.
8. **Un combat écrit toutes les parties ensemble**, triées par identifiant (`server/src/war.ts:204-220`), et
   s'essaie trois fois au plus si l'une a bougé (l. 159 et 178). Trente aidants font 32 parties.
9. **On n'attaque pas un membre de son alliance** (`core/src/raid-orders.ts:71`) : deux amis de la même
   bannière ne peuvent pas s'attaquer.
10. **« Attaque repoussée » compte les vrais joueurs et les simulés** (`core/src/versus.ts:387`,
    `core/src/incoming.ts:155`), depuis le début de la saison seulement.
11. **Un champ inconnu d'une vitrine est laissé de côté** : `readCard` ne recopie que ceux qu'il connaît
    (`core/src/crowd.ts:102-152`). Un site ancien ignore un portrait sans casser.
12. **Construit depuis (ADR 0187)** : la ligne d'un classement porte la place et le portrait (`RankRow`,
    `core/src/power.ts`). **Depuis (ADR 0193)**, elle montre le portrait et ouvre la fiche (`client/src/ui/RankLine.tsx`).
13. **`transferer`**, dans `mig/20261225000001_relire_le_titre_d_apex.sql`, déplace l'état, les ordres, la place,
    la partie figée et les planches. **Construit depuis (ADR 0209)** : recréée par
    `mig/20261226000001_les_amis_suivent_le_compte.sql`, elle porte aussi `codes_ami`, `invitations`, `amities` et
    `nouvelles_ami`, avec `marques_adresse` et `sanctions`. Une table par compte doit y être ajoutée, sinon elle est perdue quand
    on retrouve sa partie par courriel.
14. **Aucun code ne fait entrer un compte dans la saison suivante** : `loadOrCreateAlone` rend toujours la
    partie gardée (`service.ts:145-152`). Seule une opération comme celle de l'ADR 0153 repart de zéro.
15. **Cette opération refuse une table qu'elle ne connaît pas**
    (`supabase/operations/remise-a-zero-saison-1.sql`, étape 1), et son test aussi
    (`supabase/tests/remise-a-zero.sql`, l. 144-154).
16. **`?ami=` survit au renvoi vers origins27.com** : `homeUrl` recopie les paramètres de l'adresse
    (`client/src/game/newAddress.ts:151-157`).
17. **La création de comptes n'est pas limitée par adresse** dans le dépôt : B-08 le dit « à construire »
    (tâche R-22) ; `supabase/config.toml:9` ouvre les comptes anonymes sans autre réglage.
18. **Réparé depuis (ADR 0189)** : un vrai joueur était montré dans la zone de l'organisme simulé dont il tient la place.
    Il est maintenant à la zone et à la case de sa vitrine (`humanAt`, `core/src/seen-organisms.ts`). La distance entre deux
    amis est donc la vraie.
19. **Réparé depuis (ADR 0189)** : deux joueurs pouvaient partager une case. Chaque place a la sienne dans chaque zone
    (`homeCells`) ; monter et naître évitent une case prise (`arrivalIn`, `settleNewborn`, `core/src/moves.ts`) ; et s'ils
    se retrouvent au même endroit dans la même minute, ils se voient.
20. **L'aide passive et le recrutement d'office lisent la bannière de l'organisme simulé** d'une place, pas celle du joueur
    qui la tient (ADR 0189, « Ce qui reste »). Défaut d'avant, à part ; il demande une décision, pas ici.

## 4. Ce que les deux chantiers partagent

- **« Ma partie » a trois onglets : Profil · Amis · Réglages** (`client/src/ui/AccountSheet.tsx`). Profil
  (`ProfileTab.tsx`) et Réglages (`SettingsTab.tsx`) existent (ADR 0191) ; Amis s'y ajoute à la branche 8. La
  barre est `PageTabs.tsx`. Chaque onglet se charge à la demande (`AccountTabs.tsx`), comme la fiche (ADR 0183).
- **Le portrait** : l'onglet Amis montre celui de chaque ami, l'arrivée celui de qui invite, la fiche d'un
  joueur le sien.
- **Deux sortes de données.** Les amis durent plus qu'une saison (« 21 oui ils restent amis ») : leurs tables sont par compte, hors de la partie.
  La photo repart à zéro à chaque saison : elle vit **dans la partie**, comme le pigment.
- **Une fiche de joueur** (`client/src/ui/PlayerSheet.tsx`, ADR 0193) : portrait, nom, « Humain », zone, bannière, « Voir sur
  la carte », sans bouton d'attaque. Le classement l'ouvre ; l'onglet Amis l'ouvrira à la branche 8. L'océan garde sa fiche d'envoi, avec le portrait en plus. Pour qui regarde, la zone et
  « Voir sur la carte » n'existent qu'une fois l'océan ouvert (`worldMap`, palier 6), la bannière une fois les alliances
  ouvertes (`alliances`, palier 9) ; avant, la fiche montre le portrait, le nom et ce qui touche à l'amitié (F-03).

## 5. Les amis : les règles

### 5.1 Inviter

1. Chaque joueur a **un lien et un QR code à lui**, réutilisables sans limite de temps, tant que le compte garde ce code (9.1). Le lien est
   `https://origins27.com/?ami=` suivi de son code. Le QR code contient ce lien et rien d'autre.
2. **Un ami invité est un compte neuf** : il n'a jamais eu ni partie, ni place, ni première visite. Ouvrir le
   lien avec une partie existante ouvre cette partie (F-06), puis la fiche de qui l'a donné s'il est dans le même océan
   (5.6). Entre joueurs déjà dans le même océan, « ce n' est pas
   un lien de parrainage » : ni coffre, ni place parmi les dix, ni bonus.
3. **Il compte quand il atteint le palier 4.** Un coffre pour qui l'a invité. Au dixième, dix coffres de plus,
   une seule fois dans la vie du compte. Trente payés au plus par saison.
4. **Lui aussi reçoit un coffre.** **Choix de Claude** : à son arrivée, avec ses dix coffres de départ
   (`arrivalChests`, `data/src/heroes.ts:409`). C'est un coffre ordinaire : un coffre d'arrivée ne donne
   que du Commun (`core/src/types/state.ts:202-203`).
5. Ce sont des **coffres de héros** (« 14 oui » ; `earnHeroChests`, `core/src/hero-chests.ts:218-232`). Leur
   tirage dépend de leur numéro, pas de l'instant : choisir quand les prendre ne change rien.
6. Un coffre gagné **attend d'être pris**, d'un toucher sur la place remplie, y compris d'une saison à l'autre
   (**choix de Claude**).

### 5.2 Être amis

1. Le lien d'ami naît quand l'invité arrive, ou quand deux joueurs du même océan sont d'accord (5.6), dans les deux
   sens. **Trente amis au plus**, venus par votre lien ou non : celui qui vous a invité en est un.
2. **Liste pleine** : le nouveau venu entre dans le jeu et peut donner son coffre, sans devenir un ami. **Choix de
   Claude**. Une place libérée, ils peuvent se le demander (5.6).
3. **Les avantages demandent d'être dans le même océan.** Ce sont ceux de décembre, rien de plus :
   - naître à distance l'un de l'autre, de 25 à 60 cases (5.3) ;
   - s'envoyer des renforts, avec les règles d'un membre de l'alliance (palier 9, une escorte à la fois) ;
   - s'installer à côté de l'autre en montant dans sa zone, chacun payant sa montée ;
   - pouvoir rejoindre la même alliance, comme tout le monde. Le recrutement d'office ne change pas
     (`core/src/alliance.ts:172-184`) : personne n'est placé d'office dans l'alliance de son ami.
4. **On peut attaquer un ami**, avec les garde-fous de tous : palier 6, moitié de la puissance, trois fois par
   jour (`data/src/rivals.ts:269-275`). Dans la même alliance, non, comme aujourd'hui (fait 9).
   **Avant le troisième pillage de la semaine sans aucun retour**, le jeu prévient, une fois, sur la fiche
   d'envoi : _Entre amis, piller toujours dans le même sens est de la triche. Laissez-lui sa revanche._ Le joueur
   peut continuer ; la règle s'applique alors (partie 8). L'appareil n'en décide pas : le serveur lui dit, à chaque visite,
   pour quels amis le prochain pillage ferait partir la détection (7.2). Cela vaut aussi pour un ami quitté depuis moins de
   sept jours.
   **L'ami pillé est puni aussi** (« 22 celui qui est pillé est puni aussi, »), donc prévenu lui aussi. **Choix de Claude** pour
   la suite : à sa visite, dès le deuxième pillage, une fenêtre s'ouvre : _… vous pille toujours dans le même sens. Entre amis,
   c'est de la triche, pour les deux. Pour ne rien risquer, ne soyez plus amis._ Un bouton : _Voir sa fiche_, où se trouve
   « Ne plus être amis ». La croix, la touche Échap et un toucher sur le voile la ferment aussi (G-17). **Fermer la fenêtre, de
   n'importe quelle façon, c'est l'avoir vue** ; si l'envoi échoue, elle revient à la visite suivante.
   **Une seule règle** : l'ami pillé n'est jugé que si, à l'heure du combat, leur amitié est en cours, et s'il a fermé la
   fenêtre de cette amitié, cette saison, avant le départ de l'attaque.
   Un ami prévenu a donc toujours une sortie sûre, finir l'amitié : même une attaque déjà partie ne compte plus contre lui.
   Une revanche ne compte que gagnée, et déjà réglée quand le pillage suivant l'est. Qui pille, lui, reste jugé jusqu'à
   sept jours après la fin. Seule exception : deux comptes de la même adresse gardent leur règle d'aujourd'hui (partie 8), que
   finir l'amitié ne change pas.
5. **« Ne plus être amis »** : en deux temps, en disant ce qui est perdu (F-13). Un seul suffit. L'autre lit
   _… n'est plus votre ami._ Un coffre déjà gagné reste gagné.
6. **Aucun message libre entre amis.** Le jeu écrit seul ses nouvelles, dans l'onglet Amis : arrivé, a compté,
   n'est plus ami, s'est installé près de vous.

### 5.3 Où naît l'ami

1. Le moteur liste les places de l'océan de l'inviteur dont la case, **dans la zone de l'inviteur**, est de 25 à 60 cases de
   lui, bornes comprises (de sa case propre s'il s'est déplacé), et les mélange avec un tirage semé (B-19).
2. La base donne la première encore libre, sous le verrou de la saison.
3. **Repli (choix de Claude)** : aucune libre, la plus proche au-delà de 60 cases. La liste se termine par toutes les autres
   places ordinaires (case prise, ou à moins de 25 cases, de la plus éloignée à la plus proche) : à moins de 25 seulement
   quand il n'en reste pas d'autre.
4. Une place libérée par un compte supprimé peut resservir à un ami invité (« 24 oui »), même dans un océan fermé aux
   nouveaux. Elle est rendue propre avant de servir (7.3).
5. **Océan plein**, donc plus aucune place ordinaire libre : une des dix places d'invités, 501 à 510 (5.4).
6. **Les dix places prises aussi** : l'ami naît dans un autre océan (« C'est bien ça »), par `prendre_place`, dans l'océan
   ouvert. **Choix de Claude** : le coffre compte, le lien d'ami est gardé, les avantages dorment. L'arrivée le dit : _L'océan de … est
   plein. Vous naissez dans un autre._ Rien ne passe d'un océan à l'autre (ADR 0023).
7. **Qui invite n'a pas encore de place dans la saison en cours** (pas revenu depuis une remise à zéro) : l'invité naît par
   `prendre_place`, comme sans lien. L'invitation et l'amitié s'écrivent, le coffre compte, les avantages dorment tant qu'ils
   ne sont pas dans le même océan. L'arrivée ne dit pas que l'océan est plein. L'entrée n'est jamais refusée.
8. **À la saison suivante**, les amis le restent, sans nouveau coffre (« 21 oui ils restent amis »). Qui entre va
   dans l'océan du premier de ses amis déjà entré, de 25 à 60 cases de lui, tant qu'il y reste de la place (**lecture**, partie
   1.6) ; aucun ami entré : le jeu le place. **Choix de Claude** : une place ordinaire ; les dix places d'invités restent aux
   nouveaux venus. Océan plein : un autre océan, et les avantages dorment.
   Cela attend le code du passage de saison, qui n'existe pas (fait 14). À savoir : des amis d'amis se retrouvent en grand
   groupe ; la mesure de la partie 10 dira si c'est trop.

### 5.4 Les places 501 à 510

**Construit (ADR 0192), pas encore en ligne** ; la naissance par un lien les donne (ADR 0194). Dans le tableau plus
bas, « Aujourd'hui » décrit le code d'avant.

Dans la base et le moteur, ce sont les numéros **500 à 509**. Il y en a **dix par océan**, partagées par tous ses
joueurs, et non dix par joueur : « C'est bien ça » (partie 1.5). La façon de les poser, qui suit, est un **choix de
Claude** au service de « 11 : 510 ».

**On n'augmente pas 500, on ajoute dix.** `BALANCE.world.organisms` reste à 500 ; un chiffre voisin, `guests: 10`,
naît dans `data`. Monter 500 à 510 rebattrait l'ordre de tout l'océan : `rankOf` mélange la liste entière
(`core/src/ocean.ts:136-154`), donc chaque cellule changerait de case en pleine saison, les ambitions, les jours de
montée et les ligues avec. Avec dix places à côté, **personne ne bouge** et aucun chiffre d'équilibre ne change.

**Une place d'invité n'a pas d'organisme simulé dessous.** Libre, elle est vide et invisible : l'océan garde ses 500
habitants. Prise, elle ajoute un vrai joueur : 501, puis jusqu'à 510.

**Où elles se posent.** Les cases d'une zone sont une grille mélangée (`ringCells`, `ocean.ts:95-128`) ; les 500
premières servent, le reste est vide. Mesuré sur huit graines, et la 4e zone sur 1 500 :

| Zone         | Cases | Prises | Libres | Pour les dix invités                                                                                                          |
| ------------ | ----- | ------ | ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| 1re, abysses | 812   | 500    | 312    | case habituelle : la case n° 500 + son numéro ; à la naissance, une case libre de 25 à 60 cases de l'ami, rangée dans `place` |
| 2e           | 832   | 500    | 332    | la case n° 500 + son numéro                                                                                                   |
| 3e           | 616   | 500    | 116    | la case n° 500 + son numéro                                                                                                   |
| 4e           | 476   | toutes | 0      | une case calculée à côté (`homeCells`) : 2 cases de détour                                                                    |

- **À la naissance**, l'invité n° _k_ (0 à 9) choisit parmi les cases libres 500 + _k_, 510 + _k_, 520 + _k_… : 31 cases
  chacun, jamais les mêmes d'un invité à l'autre. Deux arrivées en même temps ne peuvent pas viser la même case,
  sans verrou de plus. Il prend la première de 25 à 60 cases de son ami, bornes comprises, sinon la plus proche au-delà.
- Autour d'un joueur, 28 ou 29 de ces cases sont à la bonne distance le plus souvent (14 au moins). Même si un seul
  joueur remplit les dix places, 95 % de ses invités y tombent.
- Une case où un joueur s'est déplacé est sautée (`hasRoom`, `core/src/moves.ts:64-71`).
- **`settleNewborn`** (`core/src/moves.ts`, appelée par `loadOrCreate`, `server/src/service.ts`) reçoit la case de l'ami,
  choisit celle de l'invité (`guestCell`) et l'y installe d'un seul geste : prise par un autre joueur, il a la suivante,
  jamais à moins de 25. Sans ami, elle part de la case habituelle (ADR 0189). `/etat` lui donne cette case (ADR 0194).
- De même pour une place ordinaire (5.3) : le moteur met après les autres celles dont la case est prise. Sinon l'arrivée se
  décalerait, de dix cases au plus, et l'ami pourrait tomber à moins de 25.
- **Dans la quatrième zone**, `homeCells` (`core/src/ocean.ts`) donne une case à chacune des 510 places. Essai avec le vrai code, 1 500 mondes : les 500 premières ne bougent pas, les dix autres sont à 2 cases de la
  case qu'elles auraient partagée, jamais à moins de 2 cases d'une autre. C'est un calcul de la graine seule : rien à
  chercher, rien à écrire.
- La case est rangée dans `place`, qui existe déjà dans la partie et que la vitrine montre
  (`core/src/vitrine.ts:59`). **Aucun changement de format.**
- Ami déjà monté : l'invité naît à sa case habituelle des abysses, et le rejoint en montant (7.5).

**Ce que lit chaque endroit** :

| Endroit                                                                                           | Aujourd'hui                                              | Ce qui change                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vitrines, `core/src/crowd.ts:16, 79-81, 218`                                                      | 500 numéros, 500 vitrines                                | 510                                                                                                                                                                                                                                                                                        |
| Case d'une place, `core/src/ocean.ts:136-176`                                                     | modulo 500                                               | au-delà de 499 : les cases ci-dessus                                                                                                                                                                                                                                                       |
| Océan vu, `ocean.ts:251-273`                                                                      | les 500, corrigés par les vitrines                       | plus les invités présents, à la zone et la case de leur vitrine                                                                                                                                                                                                                            |
| Rivaux, `core/src/rivals.ts:165-180`                                                              | un joueur recouvre un organisme simulé                   | un invité vient de sa seule vitrine ; `rivalName` (`rivals.ts:234-246`) rend un nom vide pour une place d'invité sans vitrine, comme `rivalFace` rend `null` ; `client/src/ui/Strikes.tsx:43`, seul lecteur sans repli à pouvoir la rencontrer, prend « reports.someone » comme les autres |
| Renforts passifs et voisins, `rivals.ts:302-307`, `core/src/alliance.ts:62-64`                    | comptent l'organisme de la place                         | sautent les invités : aucun simulé dessous                                                                                                                                                                                                                                                 |
| Classement et concours, `core/src/power.ts:200`, `core/src/contest.ts:89`                         | boucle sur 500                                           | plus les invités présents                                                                                                                                                                                                                                                                  |
| Bannière d'une place, `core/src/politics.ts:57-61`                                                | modulo 500                                               | la sienne, ou aucune                                                                                                                                                                                                                                                                       |
| Mémoire de calcul, `core/src/memo.ts:18`                                                          | 500 cases                                                | 510                                                                                                                                                                                                                                                                                        |
| Palmarès d'un tournoi, `core/src/tournament-fame.ts:129`                                          | 500 membres au plus                                      | 510                                                                                                                                                                                                                                                                                        |
| Organismes simulés : `banners.ts`, `apex.ts:156`, `tournament-simulated.ts:86`, `alliance.ts:115` | 500                                                      | **rien**                                                                                                                                                                                                                                                                                   |
| Serveur : `season.ts:171`, `freeze.ts:107`, `podium.ts:212`, `tournament.ts:203`                  | passent 500 à la base                                    | 510, sinon l'invité, rangé dernier, serait coupé                                                                                                                                                                                                                                           |
| Serveur : `repositories.ts:124`                                                                   | passe 500 à `prendre_place`                              | **rien** : ce compte reste celui des 500                                                                                                                                                                                                                                                   |
| Base                                                                                              | `prendre_place` donne 0 à 499, puis ouvre un autre océan | **rien** ; seule `prendre_place_ami` donne 500 à 509 (7.3)                                                                                                                                                                                                                                 |

- **Classement** : « n° 12 sur 503 » se calcule déjà sur le nombre de lignes (`client/src/ui/RankingSheet.tsx`,
  `core/src/museum.ts:38`). Les ligues sont des parts : à 510, les deux plus hautes ne bougent pas, les quatre
  suivantes gagnent une, deux, trois et quatre places.
- **Tests d'équilibre** : les robots et les huit mondes jouent à des places de 0 à 499, sans aucun invité. Rien ne
  bouge, et la branche le prouve en relançant `pnpm test:mondes`.
- **Tests à changer** : ces dix bornes passent de 500 à 510 : `crowd.test.ts:128` et `139`, `memo.test.ts:39`, et côté serveur
  `freeze.test.ts:136`, `podium.test.ts:106`, `router-closing.test.ts:120`, `130` et `250`, `router.test.ts:118`,
  `tournament.test.ts:183`. `scripts/try-function.cjs:392`, oublié ici, comptait autant de vitrines que de places. `rivals.test.ts:844` reste à 500 : une place d'invité vide n'a pas de visage.
  `supabase/tests/acces.sql` garde ses 501 appels et gagne le cas des dix invités, du onzième et d'une foule de 510.
- **Règle B-14** : son contrôle dit « les 500 premiers au monde 1, le 501e dans un deuxième monde ». Cela reste vrai sans
  lien d'ami. La règle, énoncé et contrôle, gagne les dix places d'invités, avec un ADR nouveau ajouté par la branche
  `places-invitees`, qui nomme `docs/regles/backend.md` (C-02).
- **Textes** : l'arrivée, « Découvrir » et le concept gardent « 500 » : c'est la taille de l'océan, et dix places
  d'amis ne la changent pas. L'invité lit : _L'océan de … était complet : vous y prenez une place d'invité._

**Ce que cela coûte** : une branche à part, `places-invitees`, dans le moteur et quatre appels du serveur, sans
migration ni écran, sauf un repli de texte (`Strikes.tsx`). Elle ne change rien tant que personne n'a de place d'invité, donc elle se livre seule, avant les
amis. Le calcul d'un océan plein grandit de 2 %.

### 5.5 Ce que montre la page

Dix places à remplir, le gros coffre au bout ; après dix, les places continuent jusqu'à trente. Tout tient sans
défiler ; le QR code s'ouvre en grand d'un toucher. Le point jaune va de l'icône de personne à l'onglet Amis,
puis au coffre, et s'éteint au toucher (ADR 0177). Toucher un ami ouvre sa fiche.

Les dix places ne se remplissent que d'invités. Les autres amis, celui qui vous a invité et ceux devenus amis par accord,
sont à côté, dans _Vos amis_, avec le compte sur trente ; les demandes reçues passent au-dessus. Le dessin exact se
montre au propriétaire avant la branche 8 : la page B ne le prévoyait pas.

**Quand elle apparaît (choix de Claude)** : au palier 4, par un élément `friends` de la table de déblocage
(`data/src/unlocks.ts`), avec l'ordre `takeFriendChests`. C'est le palier où un ami
compte : on invite à ce qu'on a déjà vécu. Avant, ni onglet, ni lien (F-03). **Élément construit (ADR 0199)**. L'ordre est écrit
(ADR 0205) mais attend dans `UNOPENED_ORDERS`, refusé à tous : la branche 8, `amis-page`, l'ouvre au palier 4, après R-22.

### 5.6 Devenir amis quand on joue déjà

Sa phrase : « 16 oui et cela fera qu'ils peuvent se suivre ensemble dans la suite de l'aventure. » Le reste est un **choix
de Claude**.

**Un seul endroit pour agir : la fiche d'un joueur.** On y demande, on y répond, on y arrête l'amitié. On y vient du
classement, du portrait sur la carte, de l'onglet Amis, ou du lien d'ami de l'autre s'il est dans le même océan. L'onglet
Amis montre la liste et les demandes reçues ; toucher une ligne ouvre la fiche.

1. **Demander** : _Demander en ami_. La fiche dit ensuite _Demande envoyée_, et rien d'autre à faire.
2. **Répondre** : l'autre a le point jaune sur « Ma partie », puis sur Amis, puis sur la demande. La fiche de qui demande
   lui montre _Accepter_ et _Refuser_. Aucun texte libre.
3. **Accepté** : amis tout de suite, dans les deux sens. Qui a demandé lit _… est votre ami._
4. **Refusé** : la demande disparaît chez qui refuse. L'autre continue de lire _Demande envoyée_ : on ne lui dit pas le
   refus, personne n'a à se justifier.
5. **Une demande vit sept jours**, puis s'efface. On ne redemande pas au même joueur avant. Acceptée, elle s'efface tout de
   suite ; refusée, elle reste, close, jusqu'à ses sept jours.
6. **Dix demandes au plus en sept jours** par joueur, refusées comprises : une place qui se libérerait trahirait le refus.
   Une demande acceptée ne compte plus.
7. **Les deux se demandent l'un l'autre** : ils sont amis, sans attendre. Une demande refusée depuis moins de sept jours vaut
   encore : si celui qui a refusé demande à son tour, ils sont amis tout de suite.
8. **Trente amis** : à trente, _Demander en ami_ dit _Vous avez trente amis._ On peut demander à un joueur qui en a
   trente : rien ne révèle son compte ; lui lit qu'il doit d'abord faire une place. Si c'est qui a demandé qui n'a plus de
   place, _Accepter_ ne change rien : la demande reste jusqu'à ses sept jours, et la fiche dit _… n'a plus de place pour un
   ami en ce moment._ Même réponse si deux demandes se croisent (point 7) et que l'un des deux est à trente.
9. **Dès le palier 4 de qui regarde** ; avant, le bouton n'existe pas (F-03). Si c'est l'autre qui n'y est pas encore (la
   vitrine dit son palier), le bouton est éteint et dit : _Une espèce encore jeune : on peut lui demander dès son palier 4._
10. **Un organisme simulé** n'a pas ce bouton, et le serveur refuse la demande.

**Ce que cela ne donne pas** : ni coffre, ni pour l'un ni pour l'autre ; rien dans les dix places à remplir, ni dans le
bonus du dixième ; aucune des places 501 à 510 : ils sont déjà nés.

**Tout le reste est commun à tous les amis**, sans règle à part :

| Règle                                                                                                  | Où     |
| ------------------------------------------------------------------------------------------------------ | ------ |
| trente amis au plus, tous compris                                                                      | 5.2    |
| « Ne plus être amis », un seul suffit, l'autre le lit                                                  | 5.2    |
| **se suivre** : s'installer à côté de l'autre en montant dans sa zone, chacun paie                     | 7.5    |
| s'envoyer des renforts, dès le palier 9                                                                | 7.5    |
| on peut s'attaquer ; avertissement avant le troisième pillage de la semaine toujours dans le même sens | 5.2, 8 |
| visibles d'un espion aux Récepteurs de niveau 3                                                        | 7.7    |

**Pas la distance de naissance** : ils sont déjà nés, parfois loin. Dans une même zone, le petit déplacement d'aujourd'hui
(`moveCell`) les rapproche déjà.

**D'un océan à l'autre**, deux joueurs déjà nés ne deviennent pas amis (**lecture** : sa réponse parle du même océan). Le
lien ouvre la partie et dit : _… joue dans un autre océan._

## 6. La photo de profil : les règles

1. **Trois choix** : la figure, l'eau, le contour. Le cadre est la membrane du joueur, dans sa forme et sa
   teinte ; la teinte se change toujours dans le menu du noyau (`choosePigment`).

   |         | Libre                                                | À gagner                                                                                  |
   | ------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
   | Figure  | sa cellule                                           | un héros trouvé cette saison ; l'APEX de la saison juste avant                            |
   | Eau     | la nuit et les six pigments (`data/src/pigments.ts`) |                                                                                           |
   | Contour | membrane, cils                                       | cuirasse : 10 attaques repoussées cette saison ; fougères : APEX de la saison juste avant |

2. **Tout repart à zéro à chaque saison** : les héros trouvés, la cuirasse, et le choix lui-même, comme le pigment
   (« Chaque saison remet ça a 0. »). **Lecture** pour le choix de l'eau et des cils, qui sont libres : on les
   reprend d'un toucher.
3. **La seule exception vient de l'ADR 0115** : l'APEX d'une saison porte son animal et ses fougères **pendant la
   saison suivante**, puis les perd. Sans autre choix de sa part, c'est ce que l'on voit de lui ; de tout autre
   joueur, on voit sa cellule.
4. Un héros montré ne dit ni son niveau, ni ses étoiles, ni son rôle. Il **apprend aux autres que ce héros a
   été trouvé**, ce que l'espionnage ne dit jamais. **Lecture** : accepté par « oui au reste », la note de la
   planche l'écrivait ; et c'est le joueur qui choisit de le montrer.
5. Un héros pas encore trouvé est noir et très flou ; une lignée d'APEX pas encore gagnée reste cachée. Ce
   qui se gagne et se montre dit comment.
6. Un organisme simulé a sa membrane, à sa teinte, et son noyau : il a l'air aussi complet qu'un joueur.
7. **Où elle se voit** : l'icône « Ma partie » (`client/src/ui/AccountButton.tsx`), les classements, la fiche d'un
   joueur, l'océan, puis les Récits et les rapports, qui ont aujourd'hui un autre visage
   (`client/src/ui/FoeFace.tsx`).
8. **Dès le palier 0** (**choix de Claude**) : « Ma partie » y est déjà, comme le choix de la teinte. La cuirasse, et la façon
   de gagner un APEX, attendent leur palier (F-03). Le titre d'APEX déjà gagné la saison d'avant, lui, se porte et se voit
   dès le palier 0, chez le joueur comme chez les autres (point 3, ADR 0115).
9. **Pas de vraie photo** ni d'image envoyée : il faudrait contrôler chaque image. Rien de payant.

## 7. Le serveur

### 7.1 Les tables

Cinq, pour les amis seulement : la photo n'en a plus besoin (7.6). Toutes : RLS activée à la création,
`revoke all … from public, anon, authenticated`, aucune politique. Seules des fonctions `security definer set search_path = ''` y touchent, avec `grant execute … to service_role`
(B-09, B-10). Toutes : `on delete cascade` vers `auth.users`.

| Table           | Colonnes                                                                                                              | Bornes                                                                                                                                                                                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `codes_ami`     | `joueur` (clé), `code` unique, `comptes`, `payes`, `saison_payes`, `coffres_gagnes`, `coffres_pris`, `bonus_gagne_le` | une ligne par compte ; `coffres_pris` jamais au-dessus de `coffres_gagnes`                                                                                                                                                                                                        |
| `invitations`   | `invite` (clé), `inviteur`, `saison`, `naissance` (`ocean`, `invite`, `plein` ou `ailleurs`), `cree_le`, `compte_le`  | un compte n'est invité qu'une fois ; 300 en attente au plus par inviteur, ou environ 600 après la réunion de deux comptes, jusqu'à la naissance suivante (ADR 0209) ; la 301e est toujours inscrite (7.3) ; index `(inviteur, cree_le, invite)` pour celles en attente (ADR 0205) |
| `amities`       | `numero`, `petit`, `grand` (`petit < grand`), `cree_le`, `finie_le`, `petit_vu_le`, `grand_vu_le`                     | un seul lien en cours par paire ; 30 par joueur ; index sur `grand`                                                                                                                                                                                                               |
| `nouvelles_ami` | `id`, `joueur`, `sorte`, `autre`, `cree_le`, `vue_le`                                                                 | effacées après 30 jours, par lots (B-13)                                                                                                                                                                                                                                          |
| `demandes_ami`  | `saison`, `de`, `vers` (clé), `cree_le`, `close_le`                                                                   | dix par joueur en sept jours, refusées comprises ; une par paire et par sens ; `close_le` veut dire « refusée » : une demande acceptée est effacée ; effacées après 7 jours, par lots (B-13)                                                                                      |

- **Le code** : six signes parmi 31 (sans 0, O, 1, I, L), tirés par `crypto` côté serveur. Il ne vient ni du
  nom, ni du compte, ni de l'heure : il ne dit rien du joueur (C-09). Le « nom + code » de l'ADR 0028 n'est
  pas construit ici : le lien le remplace pour inviter.
- **Le compte des coffres est sur la ligne de l'inviteur**, dans `codes_ami` : `comptes`, tous ses amis comptés (pour le
  dixième) ; `payes`, ceux de la saison `saison_payes` (les trente), remis à zéro quand la saison en cours change, quelle que
  soit la saison de naissance de l'invité ; `coffres_gagnes` et `coffres_pris`. Rien n'y désigne un invité, et rien n'y
  baisse quand un invité supprime son compte.
- **`autre`**, dans `nouvelles_ami`, est le compte dont parle la nouvelle, effacée avec lui. Le serveur en tire le nom et la
  place ; une demande reçue ou un invité arrivé quand la liste est pleine n'ont pas d'amitié à citer. **Construit (ADR 0199)** :
  deux sortes, `arrive` (à qui invite) et `fini` (à l'autre ami) ; la page en montre 50 au plus, les vues comprises.
- **`demandes_ami` vise un joueur, trouvé par sa place** dans l'océan de qui demande ; le site ne reçoit jamais
  d'identifiant de compte.
- **Une amitié finie** garde sa ligne jusqu'à l'effacement de la saison : la détection de triche la voit encore
  (partie 8, triche 5).
- **`petit_vu_le` et `grand_vu_le`** : l'heure, celle de la base, où chacun a fermé sa fenêtre d'ami pillé (5.2). La branche 7
  les ajoute. Redevenir amis crée une ligne neuve, donc une fenêtre neuve.
- Aucune de ces tables ne porte de courriel, d'adresse ni de nom : le nom se lit dans la vitrine.

### 7.2 Les demandes et les ordres

| Demande                                  | Schéma strict                                                       | Limite                       | Ce qu'elle fait                                                      |
| ---------------------------------------- | ------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------- |
| `/amis` `{}`                             | aucun champ                                                         | 30/min                       | sa page : code, places, coffres à prendre, amis, nouvelles           |
| `/amis` `{ regarder }`                   | `^[A-HJKMNP-Z2-9]{6}$`                                              | la même                      | le portrait et le nom de qui invite ; `null` si le code n'existe pas |
| `/amis` `{ finir }`                      | un `numero` d'amitié, entier positif                                | la même                      | « Ne plus être amis » ; rejouer ne change rien                       |
| `/amis` `{ demander }`                   | une place, de 0 à 509                                               | la même                      | demande à ce joueur ; rejouer ne change rien                         |
| `/amis` `{ repondre, accepte }`          | un numéro de place, vrai ou faux                                    | la même                      | accepte ou refuse sa demande                                         |
| `/amis` `{ vues }`                       | le numéro de la nouvelle la plus récente montrée, entier positif    | la même                      | éteint cette nouvelle et les précédentes                             |
| `/amis` `{ compris }`                    | un `numero` d'amitié à soi, entier positif                          | la même                      | la fenêtre de l'ami pillé est fermée ; rejouer ne change rien        |
| `/etat`, champ `ami` à côté de `info`    | le même code                                                        | 120/min, celle d'aujourd'hui | lu seulement si la partie n'existe pas encore                        |
| ordre `takeFriendChests`                 | aucun paramètre                                                     | 600/min, celle de `/ordre`   | prend tous les coffres gagnés                                        |
| ordre `migrate`, champ facultatif `near` | une place, de 0 à 509                                               | la même                      | monter à côté d'un ami                                               |
| ordre `reinforceAlly`                    | inchangé                                                            | la même                      | accepte un ami en plus d'un allié                                    |
| ordre `choosePortrait`                   | `figure`, `water`, `outline` : des mots de listes fermées de `data` | la même                      | change son portrait ; refusé si ce n'est pas gagné                   |

- `ami` est **à côté** de `info`, pas dedans : `VisitInfoSchema` est strict (`data/src/requests.ts`), un
  serveur d'avant laisserait tout `info` de côté. À côté, il l'ignore.
- **La réponse de `/etat` porte l'avertissement** (5.2), à côté de `sanction` : les places des amis pour qui le prochain
  pillage ferait partir la détection. La base les calcule avec la condition même d'`amis_pillages` (partie 8, triche 4), et
  la fenêtre et le seuil de `CHEAT` : l'avertissement et la sanction ne peuvent pas diverger. L'appareil redemande déjà
  `/etat` quand un combat est dû.
- **Elle porte aussi l'avertissement de l'ami pillé**, recalculé à chaque visite avec la même condition vue de son côté : les
  amitiés en cours dont il n'a pas encore fermé la fenêtre cette saison. Rien n'est écrit avant `{ compris }`, qu'envoient la
  croix, Échap, le voile et _Voir sa fiche_ : la base note alors l'heure (7.1). `{ vues }` ne vaut pas « vu ». Cette heure
  sert à la règle de 5.2 : l'ami pillé n'est jugé que si, à l'heure du combat, leur amitié est en cours, et s'il a fermé la
  fenêtre de cette amitié, cette saison, avant le départ de l'attaque.
- Un code inconnu, abîmé ou le sien **n'empêche jamais d'entrer** : la partie naît comme d'habitude.
- Chaque chemin nouveau entre dans `SERVER_ROUTES` et prend son jeton d'abord (`data/src/limits.ts`,
  `server/src/router.ts:244-254`) ; sans limite, il ne compile pas.
- Les nombres (30 amis, 30 payés, 10, palier 4, 25, 60, 300, 10 places d'invités, dix demandes, sept jours d'une demande,
  30 jours de nouvelles) vont dans `data`, et arrivent en paramètres à la base (B-03, B-24).

### 7.3 Naître par un lien

`prendre_place_ami` reçoit la saison, le joueur, la taille d'un monde, le nombre d'invités, le code, la liste des
places voulues et celle des numéros d'invités, dans l'ordre préféré :

1. elle verrouille la ligne de la saison, comme `prendre_place`, et relit si le joueur a déjà une place (deux
   onglets en même temps) ;
2. elle vérifie que le compte est neuf : aucune ligne dans `etats_joueur`, `places` ni `arrivees` (cette dernière
   survit à une remise à zéro) ;
3. elle prend, dans l'océan de l'inviteur, la première place libre de la liste ; sinon le premier numéro d'invité
   libre, de 500 à 509 ; sinon elle passe par `prendre_place`. Si l'inviteur n'a pas de place dans la saison en cours, elle
   passe tout de suite par `prendre_place` (5.3) ;
4. elle prend le verrou d'amis des deux joueurs (7.4), **puis** compte leurs amis, et écrit l'invitation, l'amitié (si aucun
   des deux n'est à 30) et la nouvelle, **dans la même transaction** ;
5. elle rend la place, et où l'invité est né, gardé dans `invitations.naissance` (ADR 0194) : dans l'océan de l'hôte, à une place
   d'invité, ailleurs parce qu'il est plein, ou ailleurs parce que l'hôte n'a pas de place dans la saison. Rejouée, elle rend la
   même chose, même sans le lien : une réponse perdue est redemandée une fois, et la partie créée plus tard par une autre
   demande retrouve sa place et son coffre. Si les deux essais échouent après une écriture, l'invitation reste en base et le coffre est perdu.

**La 301e invitation en attente** : sous le verrou de la ligne `codes_ami` de l'inviteur, elle compte d'abord celles arrivées au
palier 4 (7.4), si la plus ancienne en est une. S'il en reste 300, la plus ancienne encore en attente s'efface, et la nouvelle s'écrit.
L'invité effacé garde sa partie et son amitié. Un arrivé qui n'est pas menacé attend la prochaine visite de l'inviteur. **Construit
(ADR 0205)** dans `accueillir_joueur`, qui appelle `prendre_place_ami` puis fait ce compte. Le serveur n'appelle `prendre_place_ami`
lui-même que si `accueillir_joueur` échoue : une panne du compte ne coûte à l'invité ni sa place, ni son coffre.

**Une place qui a déjà servi est rendue propre**, ordinaire ou d'invité, sinon le nouveau venu hériterait de l'ancien :
un déclencheur sur `places` efface, dans la même transaction, les voix de `votes_chef` de cet océan dont `candidat` est cette
place, par `prendre_place` aussi (ADR 0194) ;
`noter_attaque`, avec la même signature, ignore une attaque partie avant le `places.pris_le` du défenseur.

Le moteur met le coffre dans la partie neuve, et la case de l'invité (5.4) ; la base ne connaît aucune règle (B-03).
Les bornes tiennent : `prendre_place` ne donne que 0 à 499, `prendre_place_ami` refuse un numéro au-delà de 509, et la
contrainte `unique (saison, monde, place)` refuse deux joueurs à la même place. **Seul un compte neuf arrivé par un
lien** peut recevoir une place d'invité. Il se juge à la naissance : la partie passée ensuite à un compte ancien garde sa place (9.1).

### 7.4 Compter un ami, prendre un coffre

**Compter est paresseux**, comme le reste du jeu. À la visite de l'inviteur et à l'ouverture de sa page,
`compter_amis` verrouille sa ligne de `codes_ami`, puis regarde les invitations en attente dont la partie est au
palier 4 (`etat ->> 'tier'`, déjà lu ainsi dans `mig/20261125000001_autour_du_jeu.sql:302`). Pour chacune, elle écrit
`compte_le` et ajoute un à `comptes` ; elle ajoute un à `payes` et à `coffres_gagnes` si `payes` est à moins de 30 cette
saison. Quand `comptes` atteint dix sans bonus déjà gagné, même en réunissant deux comptes (9.1), elle écrit `bonus_gagne_le` et ajoute dix à `coffres_gagnes`. Rien
ne s'ajoute aux ordres de l'invité. Rien ne se perd tant que sa partie existe : la vérité est sa partie, et une remise à zéro
compte d'abord (9.1). Un compte supprimé avant d'être compté ne compte pas. Seule `invitations` compte : une amitié par
accord n'y écrit rien, donc elle ne peut donner ni coffre ni bonus. Coût : un appel de plus par visite d'un joueur au palier 4 ou
plus, après la marque d'adresse et en même temps que celui des sanctions (`playState`, `server/src/play.ts`) ; sans code, la base
répond tout de suite.

**Prendre** passe par le moteur (B-01 à B-06) :

1. le serveur lit leur nombre _n_, `coffres_gagnes` moins `coffres_pris`, et le donne au moteur par le contexte de l'ordre (comme
   `contextFor`, `server/src/war.ts:285-311`). L'appareil, sans ce contexte, prévoit le refus `noChest` : la page devra envoyer
   l'ordre sans le prévoir ;
2. le moteur ajoute les coffres, ou refuse quand il n'y a rien à prendre ;
3. `enregistrer_coffres_ami` reçoit ce même _n_. Elle appelle `enregistrer` (version et identifiant d'ordre), puis ajoute _n_ à
   `coffres_pris`, **seulement si la partie a été écrite** et sans dépasser `coffres_gagnes`, dans la même transaction ;
   sinon rien n'est écrit. Un ami compté entre la lecture et l'écriture reste donc à prendre.

Deux téléphones en même temps : le premier passe ; le second trouve une autre version, relit, et ne trouve plus
rien. Le même ordre rejoué rend la première réponse.

**Construit (ADR 0205)** ; l'ordre reste fermé jusqu'à la branche 8 (5.5). Le palier lu est celui de la partie enregistrée de l'invité. Les trente
repartent quand la saison en cours avance, jamais quand elle recule.

**L'ordre des verrous** (B-29) :

1. la saison ;
2. les comptes (`auth.users`), par identifiant croissant, `for key share`, pour une fonction d'amis qui change une ligne déjà
   écrite puis en écrit une qui cite un compte ;
3. les parties, par identifiant croissant ;
4. **le verrou d'amis de chaque joueur**, `pg_advisory_xact_lock(<clé à lui>, hashtext(joueur))`, par identifiant croissant,
   comme `donner_avis` et `ecrire_message` : il ne demande aucune ligne déjà écrite ;
5. `codes_ami`, par identifiant croissant ;
6. les autres tables d'amis.

Supprimer un compte verrouille le compte, puis ses lignes. `finir_ami` suit cet ordre (ADR 0199), et `transferer` aussi, qui prend
d'abord les deux comptes et ceux des amis du visiteur (ADR 0209) ; `repondre_ami` le suivra. Sans cela, la fonction et la suppression pourraient s'attendre l'une l'autre.

`prendre_place_ami`, `demander_ami`, `repondre_ami` et la part d'amis de `transferer` prennent le verrou d'amis des deux
joueurs **avant de compter** amis ou demandes. `compter_amis` n'a besoin que de sa ligne de `codes_ami`. Aucune fonction ne
verrouille une partie après un verrou d'amis.

### 7.5 Les renforts et la montée

- Les places de ses amis arrivent avec le numéro de son monde : une fonction `monde_et_amis` remplace l'appel à
  `monde_de` (`server/src/season.ts:101-118`), donc aucun appel de plus par ordre. Elles accompagnent la foule,
  qui n'est jamais sauvegardée (`serializeState`, `core/src/player.ts:126`, écrit une liste fermée sans elle).
- `reinforceAlly` accepte la même bannière **ou** la place d'un ami. **Choix de Claude** : on ne renforce pas contre un membre
  de sa propre alliance. Le bouton n'est pas proposé, et le serveur refuse avant le départ, avec la raison ; la file lui
  donne pour cela la bannière de l'attaquant (`trouver_attaque`, même signature, ne rend aujourd'hui que la place et
  l'heure). Tout le reste est inchangé.
- **Le nom d'un aidant venu comme ami**, sans la bannière du défenseur, n'est lu que par le défenseur, avant comme après le
  combat : « l'allié ami ne peut être connu que par un haut niveau de renseignement ». Pour tous les autres (l'attaquant, les
  deux bannières, les autres aidants), il n'est ni dans `helpers`, ni compté à part dans `summary.helpers` ; sa force et ses
  pertes s'ajoutent à la ligne de renforts sans nom qui existe déjà. Un allié de la bannière garde son nom.
- **Les attaques contre un ami d'une autre bannière viennent à part** de `lire_fils` (`mig/20261130000005…:524-609`), qui ne
  montre aujourd'hui que ses attaques et celles de sa bannière : sinon personne ne saurait qu'il faut l'aider. Elles ont leur
  propre borne, seulement tant qu'elles sont en route (`en_route`), avec qui attaque, qui est visé et l'heure du combat,
  jamais `summary` ni `battle`. Les 40 lignes d'aujourd'hui ne changent pas. `defendable`
  (`client/src/ui/FeedsPanel.tsx:161-170`) les proposera.
- **Qui a envoyé des renforts** lit le rapport du combat où ils se sont battus, comme un allié aujourd'hui, sans le nom des
  autres aidants amis.
- **`renforts` s'écrit aujourd'hui après l'ordre**, dans un second appel (`follow`,
  `server/src/service.ts:173-186`) : un écart à B-06 déjà là. Une limite d'aidants doit se juger sous verrou :
  la branche 10 réunit d'abord les deux écritures.
- **Se suivre** : `migrate` avec `near`, la place d'un ami déjà dans la zone d'arrivée ; même prix et mêmes refus
  (`core/src/moves.ts:180-195`) ; arrivée à la case libre la plus proche de lui. `arrivalIn` (l. 73) cherche déjà ainsi
  autour de la case habituelle : on lui donne une autre case de départ. Rien de libre à dix cases : refus qui le dit,
  rien n'est payé. Le premier monte, l'autre le rejoint quand il monte.
- Le chef d'alliance et les téléportations à garder trois jours restent à R-141.

**Demander, répondre et finir** (5.6) :

- `demander_ami` trouve le joueur par sa place dans l'océan de qui demande. Elle refuse une place sans vrai joueur, la
  sienne, un ami, un onzième envoi en sept jours, une demande de moins de sept jours, un palier trop bas. Si l'autre a déjà
  demandé, même s'il a été refusé, elle fait l'amitié. Elle écrit la demande et la nouvelle ensemble.
- `repondre_ami` : seul le joueur visé répond. Accepter prend le verrou d'amis des deux (7.4), puis compte les amis des
  deux : deux acceptations au même instant ne font jamais trente et un. L'un des deux à trente : rien ne s'écrit, la réponse
  dit lequel. Sinon l'amitié et la nouvelle s'écrivent, et la demande s'efface, dans la même transaction. Refuser écrit
  `close_le`. Rejouée, même réponse : après une acceptation, c'est l'amitié en cours qui la donne.
- Deux demandes croisées au même instant prennent les deux mêmes verrous d'amis dans le même ordre : une seule amitié.
- `finir_ami` ne finit qu'une amitié en cours dont le joueur qui demande est l'un des deux. Un numéro inconnu, déjà fini, ou
  celui d'autres joueurs reçoit la même réponse, et rien ne change.

### 7.6 Le portrait

Tout ce qui se gagne vient maintenant de la saison en cours. **Le portrait vit donc dans la partie**, à côté du
pigment : plus de table `portraits`, plus de chemin `/profil`, plus de liste des acquis à noter à chaque visite, rien à
ajouter à la remise à zéro. Une partie neuve n'a pas de portrait choisi : c'est le zéro.

- **Choisir** : l'ordre `choosePortrait`, dès le palier 0, sur le modèle de `choosePigment` (`core/src/settings.ts:17`,
  `data/src/orders.ts:142`). Le moteur vérifie dans la partie : héros possédé, 10 attaques repoussées, titre d'APEX.
  Sinon, refus, rien ne change. Il a l'identifiant, la version et le débit des autres ordres (B-05, B-06, B-08).
- **Le titre d'APEX** : un mot de plus dans la partie, la lignée de l'APEX de la saison **juste avant**. La partie distingue
  « titre pas encore lu » et « lu, aucun ». Le serveur le lit dans `planches` (champ `lineage`, `core/src/museum.ts:40`) à la
  naissance de la partie, ou à une visite suivante si la lecture a échoué (ADR 0187). Il disparaît de lui-même avec la partie.
  Il attend le passage de saison (fait 14), et l'opération qui relance doit garder `planches` : celle du 22/12 les a vidées.
- **Retrouver son compte par courriel** : la partie née anonyme a lu les `planches` d'un autre compte. `transferer`, recréée
  avec la même signature dans la branche 2, remet « pas encore lu » quand la partie déplacée n'a pas de titre, dans la même
  transaction ; la visite suivante lit les `planches` du compte d'arrivée, où celles du visiteur ont suivi. Un titre déjà
  présent suit la partie.
- **Montrer** : `humanCard` (`core/src/vitrine.ts:38`) ajoute trois mots. La visite, l'ordre et la clôture écrivent déjà
  cette carte : aucune fonction de la base ne change. Les autres le voient en une minute environ
  (`server/src/season.ts:163-180`).
- **Relire** : trois mots de listes fermées ; dans une vitrine, un mot inconnu donne la cellule, jamais une erreur.
- **La version de la partie monte** au numéro libre suivant, 39 au moment où ceci est écrit (la 38 est prise par
  `heros-en-chasse`), avec son exemple figé (B-20).

### 7.7 Ce qu'un joueur voit d'un autre (B-18)

| Qui regarde                               | Ce qu'il voit de plus qu'aujourd'hui                                                                                                                                                                            | Jamais                                                                                                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tout joueur du même océan                 | les trois mots du portrait ; par la fiche ouverte depuis le classement, sa zone et « Voir sur la carte » (palier 6 de qui regarde) et sa bannière (palier 9), même s'il vit dans une zone plus haute (ADR 0193) | qu'il a des amis, combien, lesquels                                                                                                                                             |
| Un ami                                    | portrait, nom, zone, « Voir sur la carte », et s'il compte déjà ; la zone et la carte selon le palier de qui regarde (partie 4)                                                                                 | courriel, adresse, heures, identifiant de compte ; troupes, réserves, avec une seule exception : qui a envoyé des renforts lit le rapport du combat où ils se sont battus (7.5) |
| Un ami d'un autre océan                   | portrait et nom                                                                                                                                                                                                 | sa place                                                                                                                                                                        |
| Qui ouvre un lien                         | portrait et nom de qui invite ; sa fiche si l'on joue déjà dans le même océan                                                                                                                                   | d'ailleurs : son océan, sa place                                                                                                                                                |
| Qui reçoit une demande                    | la fiche de qui demande, déjà ouverte à tous                                                                                                                                                                    | combien d'amis il a, sauf qu'il est à trente au moment d'accepter                                                                                                               |
| Un espion, Récepteurs de niveau 3 ou plus | les amis de la cible dans cet océan, 30 au plus                                                                                                                                                                 | ses amis d'ailleurs, ses invitations                                                                                                                                            |

- La zone et la case d'un joueur sont déjà dans la fiche ouverte à tous : les montrer à un ami n'apprend rien. La note
  des planches disait « ni sa place », la spécification R-141 la proposait : **choix de Claude**, la montrer.
- **« Niveau 3 »** est celui du bâtiment (`receptorLevel`), pas celui de l'espion avec l'Œil (`spyPower`).
  **Lecture** : il parlait du « bat d'espionnage ». Montrer les 30 et non un seul est une lecture aussi.
- Le serveur donne cette liste au moteur, qui la range dans le rapport (`intelOf`,
  `core/src/versus-spy.ts:28-45`). **La version de la partie monte encore d'un cran**, au numéro libre
  suivant, 40 au moment où ceci est écrit, avec son exemple figé (B-20).

## 8. Tricher, et la parade

| Triche                                                                                 | Parade                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Ce qui reste possible                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Faux comptes pour les coffres                                                       | palier 4 ; 30 payés par saison ; bonus une fois ; le compte est sur la ligne de l'inviteur : supprimer un faux compte ne rend pas de place                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 40 coffres au plus : 10,8 % des 372 d'une saison bien remplie. Dix minutes environ par faux compte (note des planches)                                                                                                                                                                                                                    |
| 2. Le même compte invité deux fois, ou soi-même                                        | `invite` est la clé ; la base vérifie le compte neuf ; son propre code est ignoré                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | vider son navigateur fait un autre compte neuf : c'est la triche 1                                                                                                                                                                                                                                                                        |
| 3. Rejouer la prise, deux appareils                                                    | les coffres pris et la partie s'écrivent ensemble, du nombre exact donné au moteur (7.4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | rien                                                                                                                                                                                                                                                                                                                                      |
| 4. Un ami pillé toujours dans le même sens                                             | un signalement `amis_pillages` : trois pillages de la saison en cours, en sept jours, sans retour (`CHEAT`, `data/src/cheat.ts`), avertissement seul si rien n'a été pris en retour de toute la saison, sinon « à regarder » avec les 20 %. Un pillage ne compte que si l'attaque est partie (`attaques.depart`) pendant l'amitié, ou moins de `CHEAT.windowDays` jours après sa fin. **Les deux comptes sont jugés** (« 22 celui qui est pillé est puni aussi, »). **Choix de Claude** : l'ami pillé n'est jugé que si, à l'heure du combat, leur amitié est en cours, et s'il a fermé la fenêtre de cette amitié, cette saison, avant le départ de l'attaque ; sinon il reçoit `pas_concerne`, et un pillage suivant peut encore le faire juger. Son verdict est `nourrissiere`. Sa sanction est une sorte à lui, `avertissement_pille`, une par joueur et par saison, avec son propre index unique, jamais l'effacement de sa cellule. Son texte : _Un ami vous a pillé toujours dans le même sens. Entre amis, c'est de la triche, pour les deux._ Il ne promet pas de suite. **Règle d'attente, pas sa réponse** : en attendant sa réponse, l'ami pillé ne reçoit jamais plus que cet avertissement, même s'il recommence ; et cet avertissement ne compte pas quand c'est lui qui pille (partie 11). **Jugé par le gardien** (signalement « à regarder ») : « Nourrissière » donne ce même avertissement. Une seule fonction de la base l'écrit et vérifie les conditions, pour `signaler` comme pour `juger_signalement`, sur le dernier pillage compté, dont la ligne du pillé garde le numéro ; si elles manquent, le verdict du gardien est gardé et rien ne part. La confirmation le dit : _un avertissement, s'il avait été prévenu ; sinon, rien._ Même adresse : `meme_ip_pillages` s'applique comme aujourd'hui, sans ces deux conditions. `signaler` sépare donc les deux sortes (`mig/20261204000001_sanctions_triche.sql:228-252`). Seuls les pillages comptent, pas les renforts (« 23 non ») ; **choix de Claude** : des renforts rendus ne valent pas un retour | piller deux fois par semaine ; et, après l'avertissement de la saison, continuer sans autre sanction tant que R-142e (le bannissement) n'est pas construit : seuls restent les garde-fous de tous (5.2). L'ami complice qui finit l'amitié à temps, ou bloque sa fenêtre avec un site truqué, n'est pas jugé ; qui pille l'est quand même |
| 5. Défaire l'amitié juste avant de piller                                              | la détection lit aussi les amitiés finies cette saison : une attaque partie moins de sept jours après la fin compte encore                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | attendre sept jours : ce sont alors deux joueurs sans lien, « C'est le jeu » (ADR 0055)                                                                                                                                                                                                                                                   |
| 6. Devenir amis pour cacher deux comptes d'une même adresse                            | **le signalement de même adresse reste**, et dit au gardien que les comptes sont amis. La note des planches proposait de ne plus en créer : ce serait offrir la cachette. Un combat n'écrit qu'un signalement de pillages : si les deux conditions sont vraies, c'est `meme_ip_pillages`, qui dit que les comptes sont amis ; un pillage déjà jugé sous une sorte ne compte pas pour l'autre (ADR 0057)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | un frère et une sœur sont à regarder, jamais punis pour cela                                                                                                                                                                                                                                                                              |
| 7. Trente amis défendent un seul joueur                                                | la mesure de la partie 10, puis une limite d'aidants simultanés                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | dépend de la mesure                                                                                                                                                                                                                                                                                                                       |
| 8. Deviner des codes                                                                   | 30 essais par minute ; 887 millions de codes ; un code ne donne qu'un nom et un portrait                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | rien d'utile                                                                                                                                                                                                                                                                                                                              |
| 9. Porter un portrait pas gagné                                                        | le moteur refuse, chez le serveur                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | rien                                                                                                                                                                                                                                                                                                                                      |
| 10. Prendre une place d'invité sans être invité, ou vider les dix avec de faux comptes | seul un compte neuf arrivé par un code, dans un océan plein ; R-22                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | dix faux comptes prennent les dix places d'un océan : l'ami suivant naît ailleurs, personne d'autre n'y perd                                                                                                                                                                                                                              |
| 11. Couvrir un joueur de demandes                                                      | une par joueur et par sept jours, dix en sept jours, aucun texte libre ; un refus la retire tout de suite                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | dix comptes, dix demandes : dix lignes à refuser                                                                                                                                                                                                                                                                                          |
| 12. Devenir amis par accord pour des coffres                                           | seule `invitations` compte, et elle demande un compte neuf                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | rien                                                                                                                                                                                                                                                                                                                                      |
| 13. Finir l'amitié de deux autres joueurs                                              | la base ne finit qu'une amitié dont on est l'un des deux ; un numéro étranger et un numéro inconnu ont la même réponse                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | rien                                                                                                                                                                                                                                                                                                                                      |
| 14. 300 faux comptes pour bloquer les vrais amis de quelqu'un                          | la 301e invitation est inscrite, la plus ancienne en attente s'efface ; R-22                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | des invitations en attente repoussées, jamais un ami déjà compté                                                                                                                                                                                                                                                                          |

Même Wi-Fi : jamais un refus. Le nombre d'amis comptés venus de la même adresse que qui les a invités se
**mesure**, sans nom. La vraie barrière contre les comptes en masse est la limite par adresse à la création
(R-22) : **à faire avant la branche 8**, qui montre le lien.

## 9. Le reste

### 9.1 Fin de saison, remise à zéro, compte

- **Restent** : code, amis (« 21 oui ils restent amis »), invitations, coffres pas pris, bonus. **Repartent** : les 30 payés, les places, et toute la
  photo, sauf le titre d'APEX, qui dure la saison suivante.
- Une fenêtre d'ami pillé fermée avant le début de la saison en cours ne compte plus : il est prévenu de nouveau.
- Une amitié finie s'efface avec sa saison, par lots (`effacer_saisons_finies`, ADR 0194).
- Chaque table entre dans la liste **gardée** de l'opération de remise à zéro et de son test, dans la branche qui
  la crée, sinon l'opération s'arrête (fait 15). Le futur « restart » qui garde les souvenirs les garde.
- **Une remise à zéro et le passage de saison comptent d'abord** toutes les invitations en attente dont la partie est au
  palier 4, avec le calcul de `compter_amis` et le palier reçu en paramètre, dans la même transaction et avant d'effacer les
  parties. Ces amis comptent dans la saison qui finit. **Rien n'est écrit d'avance** : le passage de saison n'existe pas (fait 14), et la seule remise
  à zéro écrite a déjà servi. La prochaine (ADR 0153 et 0209) verrouille aussi `codes_ami`, en mode `exclusive`, après `places` et juste avant
  `etats_joueur` ; puis elle appelle `compter_amis` pour chaque inviteur qui a une invitation en attente, et écrit chaque réponse par
  `noter_gestes`. Son test le prouve.
- **Un invité déjà compté qui supprime son compte** laisse une place remplie, sans nom ; rien n'est repris à qui l'a invité.
- **`transferer`**, de la partie anonyme P vers le compte Q, dans la même transaction que la partie. **Construit (ADR 0209)** ; le serveur l'appelle par
  `reprendre_partie`, qui reçoit ses bornes de `data` :
  - les compteurs de `codes_ami` s'additionnent (`payes`, pour la même saison seulement, trente au plus) ; le bonus est gagné une seule fois,
    même si les deux l'avaient (« 3 oui 10 et 30. ») ; un coffre déjà pris n'est pas repris (**choix de Claude, à confirmer**) ;
  - si Q a déjà un code, celui de P cesse de marcher : son lien ouvre le jeu comme un code inconnu (7.2), et l'onglet montre
    celui du compte. Sinon, celui de P suit ;
  - l'invitation reçue par P ne suit que si Q est un compte neuf (7.3, point 2) et n'a pas la sienne ; sinon elle s'efface ;
  - passée à un compte ancien, la partie de P garde son coffre d'invité et sa place, même d'invité : seule l'invitation s'efface (**choix de
    Claude, à confirmer**) ;
  - les invitations faites par P passent à Q, sauf celle de Q lui-même, qui s'efface ;
  - l'amitié entre P et Q s'efface ; un ami commun ne garde qu'un lien ; `petit` et `grand` sont remis dans l'ordre, et leurs deux heures
    `vu_le` s'échangent avec eux (la branche 7 le fera en les ajoutant) ; Q garde
    ses amis et reçoit ceux de P, 30 au plus : l'amitié en trop est finie, et l'ami le lit (**choix de Claude, à confirmer**) ;
  - les nouvelles de P, et celles qui parlent de lui, passent à Q ; entre P et Q, elles s'effacent, comme une fin d'amitié avec un ami de Q
    et une arrivée annoncée deux fois ;
  - ses marques d'adresse passent à Q avec leur jour ; son avertissement de triche aussi, sauf si Q en a déjà un cette saison.
- Le portrait suit la partie ; le titre d'APEX se relit si elle n'en a pas (7.6).
- Sans courriel donné, une réinstallation perd tout, comme la partie aujourd'hui : l'onglet Amis le dit, avec le
  chemin vers Réglages.
- Les demandes s'effacent après sept jours, avec la saison, et ne suivent pas une partie retrouvée par courriel.
- Supprimer son compte efface tout ; il disparaît de la liste des autres, sans nom gardé (C-09). La page des
  règles et de la confidentialité dit ce que le lien garde.

### 9.2 La mise en ligne et les sites ouverts

- Migrations en avant, datées après `20261223000003`, sans toucher aux anciennes (B-11). Une fonction changée
  garde sa signature, ou naît sous un nom nouveau : le serveur d'avant marche encore.
- Le serveur part avant le site (ADR 0180). Un site ancien ignore les champs nouveaux ; il ne voit ni onglet ni
  portrait.
- Une version nouvelle de la partie fait proposer un rechargement au site ancien (`client/src/game/tooOld.ts`). Deux
  branches le demandent, la 2 et la 12 : dans la même mise en ligne, un seul rechargement.
- Un site ancien ne voit pas les invités : ni sur la carte, ni au classement, jusqu'à son rechargement. Une attaque
  d'un invité y porte un nom tiré au sort (`core/src/rivals.ts:217-247`). Le combat, lui, se joue chez le serveur.
- **Une sorte de signalement nouvelle ne ferme pas l'onglet « Triche » d'un site ancien** (C-16). Aujourd'hui `sorte` y est
  lue strictement par un site d'avant `signalement-inconnu`. Cette branche l'a rendue souple : `CheatViewReadSchema` lit
  un mot, comme pour les sanctions, et l'écran donne un nom général à une sorte inconnue. Le schéma strict du serveur gagne
  `amis_pillages` dans la branche 7, dans une mise en ligne d'après. Si les deux partent ensemble, le serveur rend plutôt ces
  signalements dans un champ nouveau, qu'un site ancien écarte.
- **La sanction de l'ami pillé** (branche 7) : `sanctions.sorte` accepte `avertissement_pille` et `sanctions.role` accepte
  `nourrissiere`, dans la base **et** dans les schémas stricts du serveur (`data/src/cheat.ts`) : `sanctionFields` pour les
  deux, `SanctionNoticeSchema` pour la sorte. Sinon, toute la vue du gardien serait refusée. L'avis ne porte pas le rôle :
  `sanctionTexts` choisit le texte par la sorte, et un site ancien n'ouvre pas de fenêtre pour une sorte inconnue.

### 9.3 Le lien, sur l'appareil

- `?ami=` se lit au démarrage, se range sous une clé versionnée, et disparaît de l'adresse. Il s'oublie dès que
  `/etat` a rendu une partie, ou, dans une partie déjà commencée, dès que la fiche s'est ouverte (5.6).
- Il ne crée ni ne remplace jamais une session (F-06).
- Un jeu installé sur l'écran d'accueil d'un iPhone a son propre stockage : l'invité joue d'abord là où il a
  ouvert le lien. L'aide de l'onglet le dit.

### 9.4 Les mesures (C-17)

Des totaux par jour et par palier, sans personne :

- **Amis** : liens copiés, partagés, QR ouverts ; invités arrivés, nés de 25 à 60 cases de leur ami (`friendBornNear`), au-delà
  (`friendBornFar`), à moins de 25 (`friendBornClose`), à une place d'invité (`friendBornGuest`), ou dans un autre océan, le sien étant plein
  (`friendBornFull`) ou l'ami n'y ayant pas de place (`friendBornElsewhere`) ; océans aux dix places prises ; avertissements montrés avant un troisième
  pillage, à qui pille et, à part, à l'ami pillé ; amis pillés jugés ; comptés ; revenus après sept jours ; coffres pris ; inviteurs à dix, à trente ; comptés de la même adresse ;
  renforts envoyés à un ami, et ceux toujours dans le même sens ; montées près d'un ami ; codes donnés, amitiés finies ; demandes envoyées, acceptées, refusées, sans
  réponse. **Construit (ADR 0205)** : comptés (`friendCounted`), de la même adresse (`friendSameAddress`), inviteurs à dix (`friendTenth`) et à
  trente (`friendThirtieth`), coffres pris (`friendChestsTaken`). « Revenus après sept jours » se lira dans `invitations` et `presences`.
- **Photo** : « Profil » et « Réglages » ouverts, cadenas touchés, liens suivis vers ce qui manque (ADR 0191) ; portraits changés ; part de chaque figure, eau et contour ; fiches ouvertes depuis le classement ;
  « Voir sur la carte ».

### 9.5 Le poids

- **Premier chargement** : 363,2 Ko pour 375, avec l'ordre des coffres d'ami (ADR 0205), les mots et l'ordre du portrait (ADR 0187) et l'icône de « Ma partie », qui garde
  son dessin au trait tant que le portrait n'est pas chargé (ADR 0191) ; le classement se charge à la demande (ADR 0193). Le schéma
  des demandes de `/amis` y est entré (ADR 0199). Les six noms d'arrivée et les cinq des coffres (ADR 0205), dans les deux langues, n'y sont pas : seul le gardien les
  lit, ils viennent avec son écran (ADR 0202). La lecture de `?ami=` y entrera avec la branche 8.
- **À la demande** : le classement, avec la fiche d'un joueur (ADR 0193) ; le QR code (1,8 Ko compressé dans la maquette, écrit à la main, donc aucune dépendance, C-07) ;
  le dessin du portrait ; les petites têtes de héros et d'APEX (4 Ko en moyenne, 5,5 au plus).
- **Vitrines** : 66 à 84 octets par joueur, environ 43 Ko au plus pour 510 joueurs, avant compression.
- **Rapports** : 30 aidants y font 30 lignes nommées (`helperLinesOf`, `core/src/duel-helpers.ts:8-19`), dans la partie de
  l'attaquant, du défenseur et de chaque aidant (32 avec trente aidants, fait 8), et dans la file. **Choix de Claude**
  (B-21) : les cinq plus forts par leur nom, pour qui a le droit de le lire (7.5) ; les autres s'ajoutent, force et pertes, à
  la ligne de renforts sans nom qui existe déjà, sans dire leur nombre. La forme du combat ne change pas, donc pas de version.

## 10. La mesure à faire avant les renforts

**La question** : 30 amis défendent un seul joueur. Est-ce encore un jeu pour celui qui l'attaque ?

**Où** : un fichier jetable hors du dépôt, lancé comme la dernière mesure de `docs/equilibrage/journal.md`. Rien
n'entre dans `pnpm check`, aucun chiffre du jeu ne change. Elle n'attend aucun code : deux joueurs de la même
bannière ont déjà ces règles de renfort.

**Comment** :

1. Jouer une saison avec `simulateHuman` (`bots/src/human.ts:97`) pour chaque rythme du journal (présent, pilleur,
   quatre visites, récolteur, calme), dans les huit mondes de `bots/mondes`, et garder les parties des jours 9, 13,
   18, 24 et 27 (`observe.dayEnd`).
2. Le défenseur : le joueur présent. L'attaquant : le grand pilleur (`raidsPerDay: 6`), avec **toute** son armée.
3. Les aidants : 0, 1, 3, 5, 10, 20 puis 30, tirés des cinq rythmes à parts égales, de la bannière du défenseur, à
   25 à 60 cases. Deux cas : chacun envoie un tiers de son armée, ou tout.
4. Chaque aidant passe par le vrai ordre `reinforceAlly`, puis le combat par `resolveDuel`. Qui part trop tard ne
   compte pas.
5. Refaire avec 19 alliés humains de plus, une alliance remplie d'office (`benchHumans`, `data/src/balance.ts:346`) :
   le pire cas.

**Ce qu'on mesure** : la défense, rapportée à celle du défenseur seul ; la part des combats gagnés par l'attaquant ;
ce que perdent l'attaquant et chaque aidant ; ce que le défenseur garde de son butin sur une semaine ; la taille
de la partie et du rapport ; le temps du règlement, et combien de fois il recommence quand les aidants jouent.

**« Trop fort » (seuils proposés, à faire accepter)** : au jour 13 ou après, chaque ami envoyant un tiers,

- la défense dépasse **deux fois** celle du défenseur seul (médiane des huit mondes) ; ou
- parmi les combats que le grand pilleur gagnait contre le défenseur seul, il n'en gagne plus qu'**un sur
  quatre ou moins**.

À part, pour la technique : le règlement dépasse deux secondes, ou recommence plus d'une fois sur dix.

**Le recours** : limiter les renforts **simultanés**, pas les amis. Prendre le plus grand nombre d'aidants qui reste
sous les seuils. Les premiers partis comptent ; le suivant est refusé avant son départ, avec la raison : _… a déjà
assez de renforts._ La limite vaut pour amis et alliés ensemble, sinon l'alliance la contourne. Cela change les
renforts d'alliance d'aujourd'hui : c'est le propriétaire qui décide, avec les chiffres.

## 11. Questions pour le propriétaire

Les dix premières questions ont leur réponse (parties 1.4 à 1.6). **Une reste**, et ne bloque aucune branche.

### L'ami pillé est puni aussi : de quelle punition ?

Deux de ses règles donnent deux réponses :

- pour deux amis où un seul profite, le choix qu'il a pris disait « avertissement, puis bannissement, puis effacement »
  (ADR 0055, section 1) ;
- un compte « nourrissière » perd sa cellule **dès la première fois**, sans avertissement (ADR 0042, section 8), puis son compte.
  Il parlait alors des « comptes qui servent à nourrir les autres », pas d'un ami qui a sa propre partie.

**Conseil : un avertissement, comme celui qui pille.** L'effacement reste aux comptes de la même adresse. Sinon, l'ami pillé
perdrait tout quand celui qui profite n'est qu'averti, et un effacement ne se défait pas.

**Règle d'attente (choix de Claude), pas sa réponse** : en attendant sa réponse, l'ami pillé ne reçoit jamais plus que cet avertissement, même s'il recommence ; et cet avertissement ne compte pas quand c'est lui qui pille.
La raison : un bannissement reprend un préjudice, et l'ami pillé n'en doit aucun (ADR 0058, section 5). La branche 7 peut se
faire ainsi. R-142e (le bannissement) et R-142f (les effacements) laissent de côté l'ami pillé d'`amis_pillages` jusqu'à sa
réponse.

## 12. Les branches

Chacune part de `prochaine-version`, se livre seule et passe par `/revue`.

|        | Branche               | Ce qu'elle touche                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Ce qui la vérifie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| livrée | `vraie-case`          | les défauts des faits 18 et 19 ; dans `prochaine-version` (85505b33, ADR 0189), pas encore en ligne                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `true-cell.test.ts`, `shared-cell.test.ts`, `climb.test.ts` ; `pnpm test:mondes` vert, deux mondes sur huit un peu changés                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| livrée | `portrait-donnees`    | ADR 0187, pas encore en ligne : listes de `data`, `choosePortrait`, le portrait et le titre d'APEX dans la partie (numéro de version libre suivant, 39 au moment où ceci est écrit), vitrine, `RankRow` avec place et portrait ; une migration : `transferer`, même signature (7.6), qui déplace aussi les planches                                                                                                                                                                                                                                                       | seuls les champs prévus sortent (B-18) ; mot inconnu ; figure pas gagnée refusée par le serveur ; partie neuve sans portrait ; partie anonyme sans titre transférée vers un compte qui a une planche d'APEX de la saison juste avant ; exemple figé de la version d'avant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| livrée | `signalement-inconnu` | pas encore en ligne : la lecture souple de `sorte` dans l'onglet « Triche » (9.2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | le client lit un signalement d'une sorte inconnue, le serveur la refuse                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| livrée | `profil-onglets`      | ADR 0191, pas encore en ligne : `AccountSheet.tsx` en onglets, Profil et Réglages, le dessin du portrait et son choix, l'icône « Ma partie » ; Amis absent tant qu'il n'existe pas (F-03) ; la phrase du refus `notEarned` : ce qui manque et où le gagner (F-14)                                                                                                                                                                                                                                                                                                         | tout l'ancien menu répond ; un choix refusé par le serveur (`notEarned`) montre sa phrase ; clavier ; 320 px ; captures ; `firstLoad.test.ts` ; poids                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| livrée | `fiche-de-joueur`     | ADR 0193, pas encore en ligne : la fiche d'un joueur, ouverte depuis le classement, avec « Voir sur la carte » et sans attaque ; un portrait par ligne du classement ; le portrait dans l'océan, son tableau, ses fiches et sa propre cellule ; le classement chargé à la demande                                                                                                                                                                                                                                                                                         | captures téléphone et ordinateur ; vitrine ancienne ; ouverture par palier : la fiche vue aux paliers 4, 6 et 9                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| livrée | `places-invitees`     | ADR 0192, pas encore en ligne : les places 501 à 510 dans le moteur et les quatre appels du serveur (5.4) ; la règle B-14, énoncé et contrôle, avec un ADR nouveau qui nomme `docs/regles/backend.md` (C-02) ; aucun écran, sauf un repli de texte ; aucune migration                                                                                                                                                                                                                                                                                                     | dix invités : cases distinctes dans les quatre zones, les 500 autres au même endroit ; classement de 510 ; vitrine 510 écartée ; invité sans vitrine : ni nom, ni visage ; naissance près de l'ami, case prise ou libre ; clôture et tournoi d'un océan de 510 ; `pnpm test:mondes` inchangé                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| livrée | `amis-donnees`        | ADR 0194, pas encore en ligne : trois tables (`codes_ami`, `invitations`, `amities`), naissance par un lien, `prendre_place_ami`, coffre de l’invité, place redonnée propre, mesure des arrivées, amitiés finies effacées avec leur saison ; sans écran, et le code vient avec `amis-serveur`                                                                                                                                                                                                                                                                             | 501e joueur invité et pas invité ; 511e ; inviteur sans place dans la saison ; deux onglets ; deux arrivées ensemble ; compte ancien ; 31e ami ; place redonnée, ordinaire et d’invité : ni voix de chef, ni attaque en route héritée ; droits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| livrée | `amis-serveur`        | ADR 0199, pas encore en ligne : donner un code, `/amis` (lire, `regarder`, `finir`, `vues`), `nouvelles_ami` et leur purge, élément `friends` au palier 4, sans écran ; les noms des six totaux d’arrivée à l’écran du gardien                                                                                                                                                                                                                                                                                                                                            | finir l’amitié des autres : rien ne change ; rejouer ; droits ; ce que montre un ami du même océan ou d’un autre                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| livrée | `amis-coffres`        | ADR 0205, pas encore en ligne : `compter_amis`, 300 invitations en attente (`accueillir_joueur`), `takeFriendChests` (fermé à tous, la branche 8 l’ouvre), `enregistrer_coffres_ami`, cinq mesures, la page avec les comptés et les coffres à prendre, sans écran                                                                                                                                                                                                                                                                                                         | ordre rejoué ; deux prises ensemble ; invité compté puis supprimé : ni place rendue, ni coffre perdu ; ami compté entre la lecture et l’écriture d’une prise ; 301e invitation ; 31e payé ; bonus une fois                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| livrée | `amis-comptes`        | ADR 0209, pas encore en ligne : `transferer` porte code, compteurs, invitations, amitiés et nouvelles, et verrouille d’abord les comptes ; `reprendre_partie` et ses bornes (trente amis, trente payés, un seul bonus) ; la consigne pour compter les amis à la prochaine remise à zéro (9.1)                                                                                                                                                                                                                                                                             | bonus déjà gagné d’un côté, amitié entre les deux comptes, ami commun, l’un invité par l’autre, deux invitations reçues, code de P ; visiteur invité vers un compte ancien sans récolte : coffre et place gardés, invitation effacée ; compte d’arrivée ou ami supprimé pendant le transfert ; naissance pendant le transfert, du compte d’arrivée ou d’un ami                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 7      | `amis-triche`         | `amis_pillages`, l'avertissement des deux amis avant le troisième pillage dans la réponse de `/etat`, sa fenêtre et `{ compris }` pour l'ami pillé, sa sanction `avertissement_pille` et son texte (base, `sanctionFields`, `SanctionNoticeSchema`, un nom dans l'onglet « Triche »), `juger_signalement` et le texte de sa confirmation, « amis » sur un signalement de même adresse, le filtre `saison` dans le compte de `regler_attaque`, que les deux sortes partagent                                                                                               | trois pillages ; un retour ; rejeu ; deux pillages la saison d'avant, puis un : ni avertissement ni signalement, pour les deux sortes de signalement ; deux pillages en sept jours, le deuxième il y a plus de trois jours : averti avant le troisième ; trois pillages d'avant l'amitié puis un pendant : rien ; amitié acceptée pendant le trajet : rien ; amitié finie puis trois pillages dans les sept jours : signalés ; trois pillages quinze jours après la fin : rien ; l'ami pillé trois fois : prévenu avant, il est jugé et averti aussi ; trois pillages pendant qu'il dort, ou fenêtre jamais fermée : pas jugé ; attaque partie avant qu'il ferme la fenêtre : pas jugé ; amitié finie pendant le trajet : lui pas jugé, l'autre jugé ; amitié finie puis reprise, l'ancienne fenêtre fermée : pas jugé avant d'avoir fermé la nouvelle ; attaque partie entre deux amitiés, combat pendant la seconde : pas jugé ; fenêtre fermée la saison d'avant : pas jugé ; fenêtre pas fermée, puis amitié finie ou revanche gagnée : elle ne s'ouvre plus ; fenêtre fermée au jour 3, trois pillages du jour 15 au jour 18 : jugé ; partie retrouvée par courriel, `petit` et `grand` échangés : chacun garde son heure ; la fenêtre de l'ami pillé ne parle que de finir l'amitié ; prévenu, puis revanche perdue ou encore en route au pillage suivant : jugé ; prévenu, puis amitié finie : pas jugé ; croix, Échap, voile et _Voir sa fiche_ : chacun ferme la fenêtre et envoie `{ compris }` ; envoi en échec : elle revient ; pas jugé au troisième, prévenu, puis un quatrième : jugé, sans deuxième sanction pour l'autre ; ouvrir l'onglet Amis n'éteint pas l'avertissement ; aucune cellule effacée ; l'ami pillé lit son texte, et jamais « a reçu des ressources » ; la vue du gardien se lit avec cette sanction ; un site ancien n'ouvre pas de fenêtre fausse ; déjà averti comme pillé, jugé encore : rien de plus ; averti comme pillé, puis pilleur pour la première fois : il reçoit l'avertissement du pilleur ; jugé par le gardien, prévenu : averti ; jugé par le gardien, jamais prévenu : aucune sanction ; la confirmation ne parle pas d'effacement ; deux amis de la même adresse : un seul signalement ; deux amis de la même adresse, fenêtre jamais fermée, ou amitié finie pendant le trajet : l'ami pillé est quand même jugé `nourrissiere` ; adresse commune vue après un premier jugement : les pillages déjà jugés ne recomptent pas |
| 8      | `amis-page`           | après R-22 et la correction de `prendre_place_ami` (sous ce tableau) ; ouvrir `takeFriendChests` au palier 4 (il attend dans `UNOPENED_ORDERS`), onglet Amis (B), _Vos amis_, lien, QR code, arrivée de l'ami, point jaune, « Ne plus être amis », confidentialité, `legal.fair.text` en français et en anglais (entre amis, piller toujours dans le même sens est de la triche pour les deux, avec la punition de l'ami pillé telle que la partie 11 la dit ce jour-là ; la cellule perdue dès la première fois y est dite pour les comptes de la même adresse), mesures | QR relu par un essai ; `?ami=` par l'ancienne adresse ; F-06 ; F-13 ; dix puis trente places                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 9      | `amis-deja-la`        | `demandes_ami`, `demander` et `repondre` ; les boutons sur la fiche d'un joueur, les demandes dans l'onglet, le lien ouvert par qui joue déjà (5.6)                                                                                                                                                                                                                                                                                                                                                                                                                       | deux demandes croisées ; deux acceptations au 30e ami ; à 29 amis, une naissance par un lien et une acceptation en même temps ; deux joueurs sans ligne `codes_ami` ; accepter quand qui a demandé est à trente ; dix demandes dont une refusée : la onzième est refusée ; amitié finie le lendemain : on peut redemander ; l'autre au palier 3 : bouton éteint avec sa raison ; soi-même au palier 3 : aucun bouton ; refus pas dit ; demande rejouée ; sept jours ; autre océan ; ni coffre ni place ; droits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 10     | `amis-renforts`       | la mesure de la partie 10 **d'abord** ; renfort écrit avec l'ordre (B-06) ; amis dans `reinforceAlly` et `lire_fils` ; le nom d'un aidant ami caché (7.5) ; la limite si la mesure la demande ; la mesure des renforts à sens unique (9.4)                                                                                                                                                                                                                                                                                                                                | robots ; combat à 30 aidants ; ordre et renfort écrits ensemble ou pas du tout ; ami d'un autre océan refusé ; l'attaquant ne trouve ni le nom ni le nombre des amis venus aider ; un ami d'une autre bannière ne reçoit ni `summary` ni `battle` ; ses propres attaques restent dans ses fils malgré celles de ses amis ; renfort contre un membre de sa propre alliance refusé avant le départ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 11     | `amis-montee`         | `near` dans `migrate`, _S'installer près de …_, la nouvelle à l'ami                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | case prise ; ami d'une autre zone ; ami à une place d'invité ; rien payé si refusé                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 12     | `amis-espion`         | les amis dans le rapport d'espionnage ; numéro de version libre suivant, 40 au moment où ceci est écrit                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Récepteurs 2 et 3, avec et sans l'Œil ; exemple figé de la version d'avant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 13     | `portrait-recits`     | le portrait dans les Récits, les rapports et les listes, à la place de `FoeFace`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | captures ; rapport ancien                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

- **La prochaine est la 7.**
- **À corriger avant la 8, comme R-22 : `prendre_place_ami`** relit le propriétaire du code après avoir obtenu le verrou d'amis (ADR 0209).
  Aujourd'hui, un ami né par le lien du visiteur pendant que celui-ci passe à son compte peut rester inscrit sous l'ancien. Si le code
  est passé au compte, l'ami, l'invitation et le coffre vont au compte ; son verrou s'ajoute alors après les deux autres, donc l'ordre du 7.4 est à
  revoir. Si le code a cessé de marcher, parce que le compte avait déjà le sien, l'arrivée garde sa place et se finit comme avec un code
  inconnu : ni ami, ni invitation, ni coffre (**choix de Claude, à confirmer**). Terminé quand un essai de `deux-sessions.cjs` tient le transfert
  ouvert pendant la naissance et trouve l'ami sous le compte, puis, avec un code qui a cessé de marcher, ne trouve aucune ligne sous l'ancien.
- La 9 vient après la 4 et la 8 : on demande sur la fiche, on reçoit dans l'onglet. La 11 leur permet de se suivre.
- La 7 passe avant la 8 : sinon des amis se pilleraient sans même l'avertissement de l'ADR 0055. La suite des sanctions
  attend R-142e, le bannissement, qui ne passe pas avant la 8 (**choix de Claude**) : l'avertissement et les garde-fous de tous
  suffisent pour ouvrir.
- `signalement-inconnu` part dans une mise en ligne d'avant la 7 (9.2).
- La montée et les renforts ne servent qu'à des amis présents : les livrer après la page ne retire rien.

## 13. Les risques

- **Les combats à beaucoup d'aidants** : des joueurs actifs bougent leur partie pendant le règlement ; après trois
  essais, le combat attend la visite suivante. À mesurer.
- **Les places de 25 à 60 cases** s'épuisent dans un océan peuplé : le repli éloigne l'ami.
- **Dix places d'invités pour tout un océan**, c'est peu face à 30 amis par joueur : dans un océan plein, elles partent
  aux premiers arrivés. On mesure combien d'amis naissent ailleurs à cause de cela.
- **`vraie-case` change ce que voient les joueurs d'aujourd'hui** : dès le jour 6, de vrais joueurs changent de place sur
  la carte, et donc de portée d'attaque (ADR 0189). C'est leur vraie place ; la note de version doit le dire.
- **Amis par accord, l'entraide grandit plus vite** : trente amis se trouvent en un jour au classement, sans inviter
  personne. La mesure de la partie 10 compte d'autant plus.
- **Un ami neuf n'aide pas tout de suite** : il est dans la première zone (fait 5) et les renforts s'ouvrent au
  palier 9. La page le dit, sinon on croira à un défaut.
- **Les comptes en masse** : sans R-22, seule la borne de 30 protège.
- **Le passage de saison** n'est pas construit : ce qui est dit « d'une saison à l'autre » ne se vérifie
  aujourd'hui qu'avec une remise à zéro.
