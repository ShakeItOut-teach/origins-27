# Les amis et la photo de profil — conception

Date : 2026-12-24 · État : décidée pour ce qui est entre guillemets, **proposition** pour le reste · Branche
`amis-et-photo`, partie de `prochaine-version` (e3675321) · ADR 0186 (amis) et 0187 (photo)

Aucun code n'est écrit. Les chemins sont sous `packages/` sauf mention ; `mig/` veut dire
`supabase/migrations/`. Les lignes citées ont été relues sur e3675321.

Mise à jour du 24/12/2026 au soir : il a répondu aux cinq questions (partie 1.4). Trois changements : dix places
d'invités, 501 à 510 (partie 5.4) ; tout ce qui se gagne pour la photo repart à zéro à chaque saison (partie 6), donc
plus de table `portraits` ; la liste des branches (partie 12).

Comment la lire :

- **Entre guillemets** : le propriétaire, mot pour mot, fautes comprises.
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
  éloignés » (ADR 0032) ; entre 25 et 60 cases (« Oui, pour commencer », spécification R-141, partie 13).
- « une fois les alliances ouvrent, on peut rejoindre oui » (ADR 0029).
- « quand l'autre décide de monter aussi il payera aussi et sera localisé à ses côtés, c'est tout. on
  peut dire que nous ne sommes plus amis oui dans un coin "amis" » (ADR 0037, section 7).
- Un seul suffit pour défaire le lien, et l'autre est prévenu (« Oui, un seul suffit »).
- « Il est aussi possible de défendre un allié de guilde comme un allié ami. l'allié ami ne peut être
  connu que par un haut niveau de renseignement » ; puis « Niveau 3 » et « Oui, des renforts ».
- « Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » (ADR 0054) ; la sanction part
  « toute seule » (ADR 0055) ; « à l'équilibre de 20% d'écart ce n'est pas grave » (ADR 0061).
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

| Sa réponse                                                                    | La question posée                                                                                                               | Lecture                                                                                                                                                              |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « 10 oui »                                                                    | garder « on peut attaquer un ami » et la règle contre la triche, avec un avertissement avant le troisième pillage de la semaine | on peut attaquer un ami ; le jeu prévient avant le troisième pillage de la semaine toujours dans le même sens                                                        |
| « 11 : 510 »                                                                  | océan plein : un autre océan, ou les places 501 à 510                                                                           | l'ami invité prend une des places 501 à 510, dans le même océan, avec tous les avantages ; ces dix places ne servent qu'à des amis invités. Au-delà, il n'a rien dit |
| « 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0. »   | l'animal d'APEX pour toujours, son contour une saison                                                                           | tout ce qui se gagne pour la photo repart à zéro. Reste l'ADR 0115 : l'APEX d'une saison porte son contour et son animal pendant la saison suivante, puis les perd   |
| « 13 s'ils sont déjà dans le même océan ce n' est pas un lien de parrainage » | deux joueurs du même océan, amis par le même lien, sans coffre                                                                  | entre eux, le lien ne donne ni coffre, ni place parmi les dix, ni bonus. Peuvent-ils quand même devenir amis ? Il ne l'a pas dit (partie 11)                         |
| « 14 oui »                                                                    | les coffres d'invitation sont des coffres de héros                                                                              | oui                                                                                                                                                                  |

## 2. Ses décisions qui se contredisaient

|                                 | D'un côté                                               | De l'autre                                                                                                   | Où l'on en est                                            |
| ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| 1. Attaquer un ami              | « 5 oui » (24/12)                                       | « Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » (ADR 0054), puni tout seul (ADR 0055) | **tranché**, « 10 oui » : les deux, avec un avertissement |
| 2. Océan plein                  | « on peut déroger et passer à 501 jusqu'a 510 » (03/12) | l'ami naît ailleurs (consigne du 24/12, sans phrase de lui)                                                  | **tranché**, « 11 : 510 »                                 |
| 3. La durée de ce qui est gagné | « pour la saison prochaine » (ADR 0115)                 | « oui au reste » (24/12), à « Une figure gagnée reste-t-elle à vous aux saisons suivantes ? »                | **tranché**, « Chaque saison remet ça a 0. »              |
| 4. La force d'un groupe         | « ça peut être trop fort » (ADR 0029)                   | « On laisse 30 amis maintenant » (24/12)                                                                     | ouvert : la mesure de la partie 10 éclaire                |

## 3. Ce que dit le code

1. **Rien n'existe** des amis, d'un message du jeu ni des téléportations : aucun ordre de ce genre dans
   `data/src/orders.ts`, aucune table dans `mig/`.
2. **Une partie naît à la première visite** : `loadOrCreateAlone` (`server/src/service.ts:138-155`) prend une
   place par `prendre_place` (`mig/20261130000005_un_monde_de_500_places.sql:121-212`), sous le verrou de la
   ligne de la saison. Une place déjà tenue est sautée (l. 190-194) : une place prise hors de l'ordre
   ne casse pas le compte de 500.
3. **Une place numérotée 500 ou plus n'existe aujourd'hui pour personne** : sa vitrine est écartée
   (`core/src/crowd.ts:80-82` et 113-128), l'océan et le classement ne parcourent que 500 places
   (`core/src/ocean.ts:223`, `core/src/power.ts:200`), et sa case serait celle d'un autre : `rankOf` compte
   modulo 500 (`ocean.ts:135-152`). La partie 5.4 conçoit ces dix places.
4. **Il y a peu de places entre 25 et 60 cases.** Calcul fait avec `cellIn` et `cellDistance`
   (`core/src/ocean.ts`) sur cinq graines : autour d'une cellule de la première zone, de 29 à 62 places sur
   500, 46 le plus souvent. Trente amis et les autres joueurs peuvent les remplir : il faut un repli.
5. **On ne renforce pas plus haut que soi.** `escortTrip` (`core/src/versus.ts:135-139`) cherche l'allié dans
   `oceanRivals`, qui ne contient que sa zone et les plus profondes (`core/src/rivals.ts:152-159`). Un ami qui
   arrive ne peut pas défendre un ami déjà monté ; l'inverse marche.
6. **Les renforts s'ajoutent sans plafond** (`core/src/versus.ts:304-307`). Un joueur n'a qu'une escorte à la
   fois (l. 152). La base ne limite pas le nombre d'aidants (`noter_renfort`, même migration, l. 431-447).
7. **`RULES.reinforcements` est autre chose** : l'aide passive des organismes simulés de l'alliance, à 25
   cases ou moins (`core/src/rivals.ts:295-317`, `data/src/balance.ts:348`). Les amis n'y touchent pas.
8. **Un combat écrit toutes les parties ensemble**, triées par identifiant (`server/src/war.ts:204-220`), et
   s'essaie trois fois au plus si l'une a bougé (l. 159 et 178). Trente aidants font 32 parties.
9. **On n'attaque pas un membre de son alliance** (`core/src/raid-orders.ts:71`) : deux amis de la même
   bannière ne peuvent pas s'attaquer.
10. **« Attaque repoussée » compte les vrais joueurs et les simulés** (`core/src/versus.ts:387`,
    `core/src/incoming.ts:155`), depuis le début de la saison seulement.
11. **Un champ inconnu d'une vitrine est laissé de côté** : `readCard` ne recopie que ceux qu'il connaît
    (`core/src/crowd.ts:103-153`). Un site ancien ignore un portrait sans casser.
12. **La ligne d'un classement n'a ni place ni portrait** (`core/src/power.ts:161-173`), et ne se touche pas
    (`client/src/ui/RankingSheet.tsx:73-92`).
13. **`transferer`** (`mig/20261203000003_figer_les_parties.sql:297-336`) déplace l'état, les ordres, la place et
    la partie figée, rien d'autre. Une table par compte doit y être ajoutée, sinon elle est perdue quand
    on retrouve sa partie par courriel.
14. **Aucun code ne fait entrer un compte dans la saison suivante** : `loadOrCreateAlone` rend toujours la
    partie gardée (`service.ts:143-149`). Seule une opération comme celle de l'ADR 0153 repart de zéro.
15. **Cette opération refuse une table qu'elle ne connaît pas**
    (`supabase/operations/remise-a-zero-saison-1.sql`, étape 1), et son test aussi
    (`supabase/tests/remise-a-zero.sql`, l. 144-154).
16. **`?ami=` survit au renvoi vers origins27.com** : `homeUrl` recopie les paramètres de l'adresse
    (`client/src/game/newAddress.ts:151-157`).
17. **La création de comptes n'est pas limitée par adresse** dans le dépôt : B-08 le dit « à construire »
    (tâche R-22) ; `supabase/config.toml:9` ouvre les comptes anonymes sans autre réglage.
18. **Défaut d'aujourd'hui : un vrai joueur n'est pas montré dans sa zone.** `seenOrganisms`
    (`core/src/ocean.ts:240-258`) garde la zone de l'organisme simulé dont il tient la place, et sa case aussi s'il ne
    s'est pas déplacé ; la zone de sa vitrine n'est lue nulle part. Essai fait avec le vrai moteur : un joueur
    encore dans la première zone au jour 21, à la place du plus ambitieux, est vu de tous dans la quatrième, à
    une autre case. Un ami né à 40 cases peut donc apparaître à l'autre bout de l'océan. À corriger d'abord.
19. **Défaut d'aujourd'hui : deux joueurs peuvent partager une case dans la quatrième zone**, qui n'a que 476 cases
    pour 500 places (`ringCells`). Ils ne se voient alors plus l'un l'autre (`core/src/rivals.ts:171`). Vérifié
    de même : rangs 0 et 476.

## 4. Ce que les deux chantiers partagent

- **« Ma partie » a trois onglets : Profil · Amis · Réglages** (`client/src/ui/AccountSheet.tsx`, aujourd'hui
  un seul menu). Le menu actuel devient Réglages, sans rien perdre. `PageTabs.tsx` sert de modèle de barre. La
  fiche se charge déjà à la demande (ADR 0183) ; chaque onglet aussi.
- **Le portrait** : l'onglet Amis montre celui de chaque ami, l'arrivée celui de qui invite, la fiche d'un
  joueur le sien.
- **Deux sortes de données.** Les amis durent plus qu'une saison : leurs tables sont par compte, hors de la partie.
  La photo repart à zéro à chaque saison : elle vit **dans la partie**, comme le pigment.
- **Une fiche de joueur** : portrait, nom, zone, bannière, « Voir sur la carte ». Le classement et l'onglet Amis
  l'ouvrent, sans bouton d'attaque ; l'océan garde sa fiche d'envoi, avec le portrait en plus.

## 5. Les amis : les règles

### 5.1 Inviter

1. Chaque joueur a **un lien et un QR code à lui**, réutilisables sans limite de temps. Le lien est
   `https://origins27.com/?ami=` suivi de son code. Le QR code contient ce lien et rien d'autre.
2. **Un ami invité est un compte neuf** : il n'a jamais eu ni partie, ni place, ni première visite. Ouvrir le
   lien avec une partie existante ouvre cette partie (F-06). Entre joueurs déjà dans le même océan, « ce n' est pas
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

1. Le lien d'ami naît quand l'invité arrive, dans les deux sens. **Trente amis au plus**, venus par votre lien
   ou non : celui qui vous a invité en est un.
2. **Liste pleine** : le nouveau venu entre dans le jeu et peut donner son coffre, sans devenir un ami. **Choix de
   Claude**.
3. **Les avantages demandent d'être dans le même océan.** Ce sont ceux de décembre, rien de plus :
   - naître à distance l'un de l'autre, entre 25 et 60 cases (5.3) ;
   - s'envoyer des renforts, avec les règles d'un membre de l'alliance (palier 9, une escorte à la fois) ;
   - s'installer à côté de l'autre en montant dans sa zone, chacun payant sa montée ;
   - pouvoir rejoindre la même alliance, comme tout le monde. Le recrutement d'office ne change pas
     (`core/src/alliance.ts:172-184`) : personne n'est placé d'office dans l'alliance de son ami.
4. **On peut attaquer un ami**, avec les garde-fous de tous : palier 6, moitié de la puissance, trois fois par
   jour (`data/src/rivals.ts:269-275`). Dans la même alliance, non, comme aujourd'hui (fait 9).
   **Avant le troisième pillage de la semaine sans aucun retour**, le jeu prévient, une fois, sur la fiche
   d'envoi : _Entre amis, piller toujours dans le même sens est de la triche. Laissez-lui sa revanche._ Le joueur
   peut continuer ; la règle s'applique alors (partie 8).
5. **« Ne plus être amis »** : en deux temps, en disant ce qui est perdu (F-13). Un seul suffit. L'autre lit
   _… n'est plus votre ami._ Un coffre déjà gagné reste gagné.
6. **Aucun message libre entre amis.** Le jeu écrit seul ses nouvelles, dans l'onglet Amis : arrivé, a compté,
   n'est plus ami, s'est installé près de vous.

### 5.3 Où naît l'ami

1. Le moteur liste les places de l'océan de l'inviteur dont la case, **dans la zone de l'inviteur**, est à
   plus de 25 et à moins de 60 cases de lui (de sa case propre s'il s'est déplacé), et les mélange avec un
   tirage semé (B-19).
2. La base donne la première encore libre, sous le verrou de la saison.
3. **Repli (choix de Claude)** : aucune libre, la plus proche au-delà de 60 cases ; jamais à moins de 25.
4. Une place libérée par un compte supprimé peut resservir, même dans un océan fermé aux nouveaux.
5. **Océan plein** : une des dix places d'invités, 501 à 510 (5.4).
6. **Les dix places prises aussi (choix de Claude, il n'a rien dit)** : `prendre_place` ordinaire, dans l'océan ouvert.
   Le coffre compte, le lien d'ami est gardé, les avantages dorment. L'arrivée le dit : _L'océan de … est
   plein. Vous naissez dans un autre._ Rien ne passe d'un océan à l'autre (ADR 0023).
7. **À la saison suivante**, un joueur qui a des amis est placé, s'il reste de la place, dans l'océan du premier
   d'entre eux qui a déjà le sien. **Choix de Claude**, tiré de « Obligatoirement dans le même monde ». Il attend
   le code du passage de saison, qui n'existe pas (fait 14).

### 5.4 Les places 501 à 510

Dans la base et le moteur, ce sont les numéros **500 à 509**. Il y en a **dix par océan**, partagées par tous ses
joueurs, et non dix par joueur. Tout ce qui suit est un **choix de Claude** au service de « 11 : 510 ».

**On n'augmente pas 500, on ajoute dix.** `BALANCE.world.organisms` reste à 500 ; un chiffre voisin, `guests: 10`,
naît dans `data`. Monter 500 à 510 rebattrait l'ordre de tout l'océan : `rankOf` mélange la liste entière
(`core/src/ocean.ts:135-152`), donc chaque cellule changerait de case en pleine saison, les ambitions, les jours de
montée et les ligues avec. Avec dix places à côté, **personne ne bouge** et aucun chiffre d'équilibre ne change.

**Une place d'invité n'a pas d'organisme simulé dessous.** Libre, elle est vide et invisible : l'océan garde ses 500
habitants. Prise, elle ajoute un vrai joueur : 501, puis jusqu'à 510.

**Où elles se posent.** Les cases d'une zone sont une grille mélangée (`ringCells`, `ocean.ts:94-129`) ; les 500
premières servent, le reste est vide. Mesuré sur huit graines :

| Zone         | Cases | Prises | Libres | Pour les dix invités                                                     |
| ------------ | ----- | ------ | ------ | ------------------------------------------------------------------------ |
| 1re, abysses | 812   | 500    | 312    | une case libre, à 25 à 60 cases de l'ami                                 |
| 2e           | 832   | 500    | 332    | la case n° 500 + son numéro                                              |
| 3e           | 616   | 500    | 116    | la case n° 500 + son numéro                                              |
| 4e           | 476   | toutes | 0      | la case libre la plus proche (`nearestFree`) : 2 cases de détour au pire |

- **À la naissance**, l'invité n° _k_ (0 à 9) choisit parmi les cases libres 500 + _k_, 510 + _k_, 520 + _k_… : 31 cases
  chacun, jamais les mêmes d'un invité à l'autre. Deux arrivées en même temps ne peuvent pas viser la même case,
  sans verrou de plus. Il prend la première à plus de 25 et moins de 60 cases de son ami, sinon la plus proche au-delà.
- Autour d'un joueur, 28 ou 29 de ces cases sont à la bonne distance le plus souvent (14 au moins). Même si un seul
  joueur remplit les dix places, 95 % de ses invités y tombent.
- Une case où un joueur s'est déplacé est sautée (`cellFree`, `core/src/moves.ts:57-68`).
- La case est rangée dans `place`, qui existe déjà dans la partie et que la vitrine montre
  (`core/src/vitrine.ts:58`). **Aucun changement de format.**
- Ami déjà monté : l'invité naît à sa case habituelle des abysses, et le rejoint en montant (7.5).

**Ce que lit chaque endroit** :

| Endroit                                                                                           | Aujourd'hui                                              | Ce qui change                                                   |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| Vitrines, `core/src/crowd.ts:16, 80-82, 219`                                                      | 500 numéros, 500 vitrines                                | 510                                                             |
| Case d'une place, `core/src/ocean.ts:135-160`                                                     | modulo 500                                               | au-delà de 499 : les cases ci-dessus                            |
| Océan vu, `ocean.ts:240-258`                                                                      | les 500, corrigés par les vitrines                       | plus les invités présents, à la zone et la case de leur vitrine |
| Rivaux, `core/src/rivals.ts:164-181`                                                              | un joueur recouvre un organisme simulé                   | un invité vient de sa seule vitrine                             |
| Renforts passifs et voisins, `rivals.ts:304-309`, `core/src/alliance.ts:62-64`                    | comptent l'organisme de la place                         | sautent les invités : aucun simulé dessous                      |
| Classement et concours, `core/src/power.ts:200`, `core/src/contest.ts:89`                         | boucle sur 500                                           | plus les invités présents                                       |
| Bannière d'une place, `core/src/politics.ts:57-61`                                                | modulo 500                                               | la sienne, ou aucune                                            |
| Mémoire de calcul, `core/src/memo.ts:18`                                                          | 500 cases                                                | 510                                                             |
| Palmarès d'un tournoi, `core/src/tournament-fame.ts:129`                                          | 500 membres au plus                                      | 510                                                             |
| Organismes simulés : `banners.ts`, `apex.ts:156`, `tournament-simulated.ts:86`, `alliance.ts:115` | 500                                                      | **rien**                                                        |
| Serveur : `season.ts:171`, `freeze.ts:107`, `podium.ts:212`, `tournament.ts:203`                  | passent 500 à la base                                    | 510, sinon l'invité, rangé dernier, serait coupé                |
| Serveur : `repositories.ts:124`                                                                   | passe 500 à `prendre_place`                              | **rien** : ce compte reste celui des 500                        |
| Base                                                                                              | `prendre_place` donne 0 à 499, puis ouvre un autre océan | **rien** ; seule `prendre_place_ami` donne 500 à 509 (7.3)      |

- **Classement** : « n° 12 sur 503 » se calcule déjà sur le nombre de lignes (`client/src/ui/RankingSheet.tsx:97`,
  `core/src/museum.ts:38`). Les ligues sont des parts : à 510, les deux plus hautes ne bougent pas, les quatre
  suivantes gagnent une, deux, trois et quatre places.
- **Tests d'équilibre** : les robots et les huit mondes jouent à des places de 0 à 499, sans aucun invité. Rien ne
  bouge, et la branche le prouve en relançant `pnpm test:mondes`.
- **Tests à changer** : la borne de `crowd.test.ts:128`, `memo.test.ts:39` et `rivals.test.ts:844` passe de 500 à 510.
  `supabase/tests/acces.sql` garde ses 501 appels et gagne le cas des dix invités, du onzième et d'une foule de 510.
- **Règle B-14** : son contrôle dit « les 500 premiers au monde 1, le 501e dans un deuxième monde ». Cela reste vrai sans
  lien d'ami ; la phrase gagne les dix places d'invités, dans le même changement, avec l'ADR 0186 (C-02).
- **Textes** : l'arrivée, « Découvrir » et le concept gardent « 500 » : c'est la taille de l'océan, et dix places
  d'amis ne la changent pas. L'invité lit : _L'océan de … était complet : vous y prenez une place d'invité._

**Ce que cela coûte** : une branche à part, `places-invitees`, dans le moteur et quatre appels du serveur, sans
migration ni écran. Elle ne change rien tant que personne n'a de place d'invité, donc elle se livre seule, avant les
amis. Le calcul d'un océan plein grandit de 2 %.

### 5.5 Ce que montre la page

Dix places à remplir, le gros coffre au bout ; après dix, les places continuent jusqu'à trente. Tout tient sans
défiler ; le QR code s'ouvre en grand d'un toucher. Le point jaune va de l'icône de personne à l'onglet Amis,
puis au coffre, et s'éteint au toucher (ADR 0177). Toucher un ami ouvre sa fiche.

**Quand elle apparaît (choix de Claude)** : au palier 4, par un élément `friends` de la table de déblocage
(`data/src/unlocks.ts`), avec l'ordre `takeFriendChests`. C'est le palier où un ami
compte : on invite à ce qu'on a déjà vécu. Avant, ni onglet, ni lien (F-03).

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
7. **Où elle se voit** : l'icône « Ma partie » (`client/src/App.tsx:379-387`), les classements, la fiche d'un
   joueur, l'océan, puis les Récits et les rapports, qui ont aujourd'hui un autre visage
   (`client/src/ui/FoeFace.tsx`).
8. **Dès le palier 0** (**choix de Claude**) : « Ma partie » y est déjà, comme le choix de la teinte. Ce qui
   vient d'une mécanique pas encore ouverte n'est pas montré : ni cuirasse ni APEX avant leur palier (F-03).
9. **Pas de vraie photo** ni d'image envoyée : il faudrait contrôler chaque image. Rien de payant.

## 7. Le serveur

### 7.1 Les tables

Quatre, pour les amis seulement : la photo n'en a plus besoin (7.6). Toutes : RLS activée à la création,
`revoke all … from public, anon, authenticated`, aucune politique. Seules des fonctions `security definer set search_path = ''` y touchent, avec `grant execute … to service_role`
(B-09, B-10). Toutes : `on delete cascade` vers `auth.users`.

| Table           | Colonnes                                                                          | Bornes                                                                                                   |
| --------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `codes_ami`     | `joueur` (clé), `code` unique, `bonus_gagne_le`, `bonus_pris_le`                  | une ligne par compte                                                                                     |
| `invitations`   | `invite` (clé), `inviteur`, `saison`, `cree_le`, `compte_le`, `payee`, `prise_le` | un compte n'est invité qu'une fois ; 300 en attente au plus par inviteur ; index `(inviteur, compte_le)` |
| `amities`       | `numero`, `petit`, `grand` (`petit < grand`), `cree_le`, `finie_le`               | un seul lien en cours par paire ; 30 par joueur ; index sur `grand`                                      |
| `nouvelles_ami` | `id`, `joueur`, `sorte`, `amitie`, `cree_le`, `vue_le`                            | effacées après 30 jours, par lots (B-13)                                                                 |

- **Le code** : six signes parmi 31 (sans 0, O, 1, I, L), tirés par `crypto` côté serveur. Il ne vient ni du
  nom, ni du compte, ni de l'heure : il ne dit rien du joueur (C-09). Le « nom + code » de l'ADR 0028 n'est
  pas construit ici : le lien le remplace pour inviter.
- **Une amitié finie** garde sa ligne jusqu'à l'effacement de la saison : la détection de triche la voit encore
  (partie 8, triche 5).
- Aucune de ces tables ne porte de courriel, d'adresse ni de nom : le nom se lit dans la vitrine.

### 7.2 Les demandes et les ordres

| Demande                                  | Schéma strict                                                       | Limite                       | Ce qu'elle fait                                                      |
| ---------------------------------------- | ------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------- |
| `/amis` `{}`                             | aucun champ                                                         | 30/min                       | sa page : code, places, coffres à prendre, amis, nouvelles           |
| `/amis` `{ regarder }`                   | `^[A-HJKMNP-Z2-9]{6}$`                                              | la même                      | le portrait et le nom de qui invite ; `null` si le code n'existe pas |
| `/amis` `{ finir }`                      | un `numero` d'amitié, entier positif                                | la même                      | « Ne plus être amis » ; rejouer ne change rien                       |
| `/amis` `{ vues: true }`                 |                                                                     | la même                      | éteint les nouvelles                                                 |
| `/etat`, champ `ami` à côté de `info`    | le même code                                                        | 120/min, celle d'aujourd'hui | lu seulement si la partie n'existe pas encore                        |
| ordre `takeFriendChests`                 | aucun paramètre                                                     | 600/min, celle de `/ordre`   | prend tous les coffres gagnés                                        |
| ordre `migrate`, champ facultatif `near` | une place, de 0 à 509                                               | la même                      | monter à côté d'un ami                                               |
| ordre `reinforceAlly`                    | inchangé                                                            | la même                      | accepte un ami en plus d'un allié                                    |
| ordre `choosePortrait`                   | `figure`, `water`, `outline` : des mots de listes fermées de `data` | la même                      | change son portrait ; refusé si ce n'est pas gagné                   |

- `ami` est **à côté** de `info`, pas dedans : `VisitInfoSchema` est strict (`data/src/requests.ts:30-38`), un
  serveur d'avant laisserait tout `info` de côté. À côté, il l'ignore.
- Un code inconnu, abîmé ou le sien **n'empêche jamais d'entrer** : la partie naît comme d'habitude.
- Chaque chemin nouveau entre dans `SERVER_ROUTES` et prend son jeton d'abord (`data/src/limits.ts`,
  `server/src/router.ts:244-254`) ; sans limite, il ne compile pas.
- Les nombres (30 amis, 30 payés, 10, palier 4, 25, 60, 300, 10 places d'invités) vont dans
  `data`, et arrivent en paramètres à la base (B-03, B-24).

### 7.3 Naître par un lien

`prendre_place_ami` reçoit la saison, le joueur, la taille d'un monde, le nombre d'invités, le code, la liste des
places voulues et celle des numéros d'invités, dans l'ordre préféré :

1. elle verrouille la ligne de la saison, comme `prendre_place`, et relit si le joueur a déjà une place (deux
   onglets en même temps) ;
2. elle vérifie que le compte est neuf : aucune ligne dans `etats_joueur`, `places` ni `arrivees` (cette dernière
   survit à une remise à zéro) ;
3. elle prend, dans l'océan de l'inviteur, la première place libre de la liste ; sinon le premier numéro d'invité
   libre, de 500 à 509 ; sinon elle passe par `prendre_place` ;
4. elle écrit l'invitation, l'amitié (si aucun des deux n'est à 30) et la nouvelle, **dans la même
   transaction** ;
5. elle rend la place, et « invité » ou non. Rejouée, elle rend la même chose : si l'écriture de la partie
   échoue ensuite, l'essai suivant retrouve sa place et son coffre.

Le moteur met le coffre dans la partie neuve, et la case de l'invité (5.4) ; la base ne connaît aucune règle (B-03).
Les bornes tiennent : `prendre_place` ne donne que 0 à 499, `prendre_place_ami` refuse un numéro au-delà de 509, et la
contrainte `unique (saison, monde, place)` refuse deux joueurs à la même place. **Seul un compte neuf arrivé par un
lien** peut recevoir une place d'invité.

### 7.4 Compter un ami, prendre un coffre

**Compter est paresseux**, comme le reste du jeu. À la visite de l'inviteur et à l'ouverture de sa page,
`compter_amis` verrouille sa ligne de `codes_ami`, puis regarde les invitations en attente dont la partie est au
palier 4 (`etat ->> 'tier'`, déjà lu ainsi dans `mig/20261125000001_autour_du_jeu.sql:302`). Elle écrit
`compte_le`, `payee` si moins de 30 l'ont été cette saison, et `bonus_gagne_le` au dixième. Rien ne s'ajoute aux
ordres de l'invité, et rien ne se perd : la vérité est sa partie. Coût : un appel de plus par visite de qui a un
code, en même temps que celui des sanctions (`server/src/play.ts:155-158`).

**Prendre** passe par le moteur (B-01 à B-06) :

1. le serveur lit les coffres gagnés et pas encore pris, et les donne au moteur par le contexte de l'ordre (comme
   `contextFor`, `server/src/war.ts:285-311`). L'appareil, sans ce contexte, ne prédit rien et attend ;
2. le moteur ajoute les coffres, ou refuse quand il n'y a rien à prendre ;
3. `enregistrer_coffres_ami` appelle `enregistrer` (version et identifiant d'ordre), et ne marque `prise_le` et
   `bonus_pris_le` **que si la partie a été écrite**, dans la même transaction.

Deux téléphones en même temps : le premier passe ; le second trouve une autre version, relit, et ne trouve plus
rien. Le même ordre rejoué rend la première réponse.

**L'ordre des verrous** (B-29) : la saison ; puis les parties, par identifiant croissant ; puis `codes_ami`, par
identifiant croissant ; puis les autres tables d'amis. Aucune fonction ne verrouille une partie après `codes_ami`.

### 7.5 Les renforts et la montée

- Les places de ses amis arrivent avec le numéro de son monde : une fonction `monde_et_amis` remplace l'appel à
  `monde_de` (`server/src/season.ts:101-118`), donc aucun appel de plus par ordre. Elles accompagnent la foule,
  qui n'est jamais sauvegardée (`serializeState`, `core/src/player.ts:126`, écrit une liste fermée sans elle).
- `reinforceAlly` accepte la même bannière **ou** la place d'un ami. Tout le reste est inchangé.
- `lire_fils` (`mig/20261130000005…:524-609`) ne montre que ses attaques et celles de sa bannière. Il montrera
  aussi celles contre un ami, sinon personne ne saurait qu'il faut l'aider ; `defendable`
  (`client/src/ui/FeedsPanel.tsx:161-170`) les proposera.
- **`renforts` s'écrit aujourd'hui après l'ordre**, dans un second appel (`follow`,
  `server/src/service.ts:171-184`) : un écart à B-06 déjà là. Une limite d'aidants doit se juger sous verrou :
  la branche 9 réunit d'abord les deux écritures.
- `migrate` avec `near` : la place est celle d'un ami, dans la zone d'arrivée ; même prix et mêmes refus
  (`core/src/moves.ts:185-195`) ; arrivée à la case libre la plus proche (`nearestFree`, l. 142). Rien de libre à
  dix cases : refus qui le dit, rien n'est payé.
- Le chef d'alliance et les téléportations à garder trois jours restent à R-141.

### 7.6 Le portrait

Tout ce qui se gagne vient maintenant de la saison en cours. **Le portrait vit donc dans la partie**, à côté du
pigment : plus de table `portraits`, plus de chemin `/profil`, plus de liste des acquis à noter à chaque visite, rien à
ajouter à `transferer` ni à la remise à zéro. Une partie neuve n'a pas de portrait choisi : c'est le zéro.

- **Choisir** : l'ordre `choosePortrait`, dès le palier 0, sur le modèle de `choosePigment` (`core/src/settings.ts:17`,
  `data/src/orders.ts:142`). Le moteur vérifie dans la partie : héros possédé, 10 attaques repoussées, titre d'APEX.
  Sinon, refus, rien ne change. Il a l'identifiant, la version et le débit des autres ordres (B-02, B-04, B-08).
- **Le titre d'APEX** : un mot de plus dans la partie, la lignée de l'APEX de la saison **juste avant**, ou rien. Le
  serveur le lit dans `planches` (champ `lineage`, `core/src/museum.ts:40`) à la naissance de la partie, ou à une visite
  suivante si la clôture n'était pas finie. Il disparaît de lui-même avec la partie. Il attend le passage de saison
  (fait 14), et l'opération qui relance doit garder `planches` : celle du 22/12 les a vidées.
- **Montrer** : `humanCard` (`core/src/vitrine.ts:38`) ajoute trois mots. La visite, l'ordre et la clôture écrivent déjà
  cette carte : aucune fonction de la base ne change. Les autres le voient en une minute environ
  (`server/src/season.ts:163-180`).
- **Relire** : trois mots de listes fermées ; dans une vitrine, un mot inconnu donne la cellule, jamais une erreur.
- **La version de la partie monte de 37 à 38**, avec son exemple figé (B-20).

### 7.7 Ce qu'un joueur voit d'un autre (B-18)

| Qui regarde                               | Ce qu'il voit de plus qu'aujourd'hui                            | Jamais                                                              |
| ----------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------- |
| Tout joueur du même océan                 | les trois mots du portrait                                      | qu'il a des amis, combien, lesquels                                 |
| Un ami                                    | portrait, nom, zone, « Voir sur la carte », et s'il compte déjà | courriel, adresse, heures, troupes, réserves, identifiant de compte |
| Un ami d'un autre océan                   | portrait et nom                                                 | sa place                                                            |
| Qui ouvre un lien                         | portrait et nom de qui invite                                   | son océan, sa place                                                 |
| Un espion, Récepteurs de niveau 3 ou plus | les amis de la cible dans cet océan, 30 au plus                 | ses amis d'ailleurs, ses invitations                                |

- La zone et la case d'un joueur sont déjà sur la carte pour tous : les montrer à un ami n'apprend rien. La note
  des planches disait « ni sa place », la spécification R-141 la proposait : **choix de Claude**, la montrer.
- **« Niveau 3 »** est celui du bâtiment (`receptorLevel`), pas celui de l'espion avec l'Œil (`spyPower`).
  **Lecture** : il parlait du « bat d'espionnage ». Montrer les 30 et non un seul est une lecture aussi.
- Le serveur donne cette liste au moteur, qui la range dans le rapport (`intelOf`,
  `core/src/versus-spy.ts:28-45`). **La version de la partie monte encore d'un cran** (38 à 39), avec son
  exemple figé (B-20).

## 8. Tricher, et la parade

| Triche                                                                                 | Parade                                                                                                                                                                                                                                                                                                | Ce qui reste possible                                                                                                  |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1. Faux comptes pour les coffres                                                       | palier 4 ; 30 payés par saison ; bonus une fois                                                                                                                                                                                                                                                       | 40 coffres au plus : 10,8 % des 372 d'une saison bien remplie. Dix minutes environ par faux compte (note des planches) |
| 2. Le même compte invité deux fois, ou soi-même                                        | `invite` est la clé ; la base vérifie le compte neuf ; son propre code est ignoré                                                                                                                                                                                                                     | vider son navigateur fait un autre compte neuf : c'est la triche 1                                                     |
| 3. Rejouer la prise, deux appareils                                                    | marque et coffres écrits ensemble                                                                                                                                                                                                                                                                     | rien                                                                                                                   |
| 4. Un ami pillé toujours dans le même sens                                             | un signalement `amis_pillages`, jugé comme `meme_ip_pillages` (`mig/20261204000001_sanctions_triche.sql:228-252`) : trois pillages en sept jours sans retour (`CHEAT`, `data/src/cheat.ts`), avertissement seul si rien n'a été pris en retour de toute la saison, sinon « à regarder » avec les 20 % | piller deux fois par semaine                                                                                           |
| 5. Défaire l'amitié juste avant de piller                                              | la détection lit aussi les amitiés finies cette saison                                                                                                                                                                                                                                                | rien                                                                                                                   |
| 6. Devenir amis pour cacher deux comptes d'une même adresse                            | **le signalement de même adresse reste**, et dit au gardien que les comptes sont amis. La note des planches proposait de ne plus en créer : ce serait offrir la cachette                                                                                                                              | un frère et une sœur sont à regarder, jamais punis pour cela                                                           |
| 7. Trente amis défendent un seul joueur                                                | la mesure de la partie 10, puis une limite d'aidants simultanés                                                                                                                                                                                                                                       | dépend de la mesure                                                                                                    |
| 8. Deviner des codes                                                                   | 30 essais par minute ; 887 millions de codes ; un code ne donne qu'un nom et un portrait                                                                                                                                                                                                              | rien d'utile                                                                                                           |
| 9. Porter un portrait pas gagné                                                        | le moteur refuse, chez le serveur                                                                                                                                                                                                                                                                     | rien                                                                                                                   |
| 10. Prendre une place d'invité sans être invité, ou vider les dix avec de faux comptes | seul un compte neuf arrivé par un code, dans un océan plein ; R-22                                                                                                                                                                                                                                    | dix faux comptes prennent les dix places d'un océan : l'ami suivant naît ailleurs, personne d'autre n'y perd           |

Même Wi-Fi : jamais un refus. Le nombre d'amis comptés venus de la même adresse que qui les a invités se
**mesure**, sans nom. La vraie barrière contre les comptes en masse est la limite par adresse à la création
(R-22) : **à faire avant la branche 8**, qui montre le lien.

## 9. Le reste

### 9.1 Fin de saison, remise à zéro, compte

- **Restent** : code, amis, invitations, coffres pas pris, bonus. **Repartent** : les 30 payés, les places, et toute la
  photo, sauf le titre d'APEX, qui dure la saison suivante.
- Une amitié finie s'efface avec sa saison (`effacer_saisons_finies`,
  `mig/20261203000012_compter_le_podium.sql:622-692`).
- Chaque table entre dans la liste **gardée** de l'opération de remise à zéro et de son test, dans la branche qui
  la crée, sinon l'opération s'arrête (fait 15). Le futur « restart » qui garde les souvenirs les garde.
- `transferer` les déplace toutes. Si le compte d'arrivée a déjà un code ou des amis, il garde les siens et reçoit
  les autres, 30 au plus. Le portrait suit la partie, sans rien de plus.
- Sans courriel donné, une réinstallation perd tout, comme la partie aujourd'hui : l'onglet Amis le dit, avec le
  chemin vers Réglages.
- Supprimer son compte efface tout ; il disparaît de la liste des autres, sans nom gardé (C-09). La page des
  règles et de la confidentialité dit ce que le lien garde.

### 9.2 La mise en ligne et les sites ouverts

- Migrations en avant, datées après `20261223000003`, sans toucher aux anciennes (B-11). Une fonction changée
  garde sa signature, ou naît sous un nom nouveau : le serveur d'avant marche encore.
- Le serveur part avant le site (ADR 0180). Un site ancien ignore les champs nouveaux ; il ne voit ni onglet ni
  portrait.
- Une version nouvelle de la partie fait proposer un rechargement au site ancien (`client/src/game/tooOld.ts`). Deux
  branches le demandent, la 2 et la 11 : dans la même mise en ligne, un seul rechargement.
- Un site ancien ne voit pas les invités : ni sur la carte, ni au classement, jusqu'à son rechargement. Une attaque
  d'un invité y porte un nom tiré au sort (`core/src/rivals.ts:236-249`). Le combat, lui, se joue chez le serveur.
- Une sorte de signalement nouvelle ferait refuser la liste à un site ancien : `sorte` y est lue strictement
  (`data/src/cheat.ts`, `reportFields`). Seul le gardien est touché ; il recharge.

### 9.3 Le lien, sur l'appareil

- `?ami=` se lit au démarrage, se range sous une clé versionnée, et disparaît de l'adresse. Il s'oublie dès que
  `/etat` a rendu une partie.
- Il ne crée ni ne remplace jamais une session (F-06).
- Un jeu installé sur l'écran d'accueil d'un iPhone a son propre stockage : l'invité joue d'abord là où il a
  ouvert le lien. L'aide de l'onglet le dit.

### 9.4 Les mesures (C-17)

Des totaux par jour et par palier, sans personne :

- **Amis** : liens copiés, partagés, QR ouverts ; invités arrivés, nés dans le même océan, au-delà de 60 cases, à
  une place d'invité, ou ailleurs ; océans aux dix places prises ; avertissements montrés avant un troisième
  pillage ; comptés ; revenus après sept jours ; coffres pris ; inviteurs à dix, à trente ; comptés de la même adresse ;
  renforts envoyés à un ami ; montées près d'un ami ; amitiés finies.
- **Photo** : portraits changés ; part de chaque figure, eau et contour ; fiches ouvertes depuis le classement ;
  « Voir sur la carte ».

### 9.5 Le poids

- **Premier chargement** : 367,0 Ko pour 375 (ADR 0183). N'y entrent que la lecture de `?ami=` et l'icône de « Ma
  partie », qui garde son dessin actuel tant que le portrait n'est pas chargé.
- **À la demande** : le QR code (1,8 Ko compressé dans la maquette, écrit à la main, donc aucune dépendance, C-07) ;
  le dessin du portrait (4,8 Ko) ; les petites têtes de héros et d'APEX (environ 3 Ko chacune, estimation).
- **Vitrines** : environ 60 octets par joueur, 31 Ko au plus pour 510 joueurs, avant compression.
- **Rapports** : 30 aidants y font 30 lignes nommées (`helperLinesOf`, `core/src/duel-helpers.ts:8-19`), dans deux
  parties et dans la file. **Choix de Claude** : les cinq plus forts par leur nom, puis _et 25 autres_ (B-21).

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

Les cinq questions ont leur réponse (partie 1.4). **Une seule reste**, déjà posée (n° 16) :

- **Des amis qui jouent déjà.** Dans le même océan, le lien ne donne ni coffre ni place parmi les dix : c'est décidé.
  Deux joueurs peuvent-ils quand même devenir amis, si l'autre dit oui ? **Conseil : oui.** Ceux qui jouent ensemble
  depuis le début auraient sinon une page vide. En attendant, le lien ouvre leur partie, et rien d'autre.

## 12. Les branches

Chacune part de `prochaine-version`, se livre seule et passe par `/revue`.

|            | Branche            | Ce qu'elle touche                                                                                                                                         | Ce qui la vérifie                                                                                                                                                                                   |
| ---------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1          | `vraie-case`       | les deux défauts des faits 18 et 19 : un joueur est vu dans sa zone et à sa case ; en montant, il s'installe à une case libre                             | les deux essais de cette conception, d'abord en échec ; `pnpm test:mondes` inchangé                                                                                                                 |
| 2          | `portrait-donnees` | listes de `data`, `choosePortrait`, le portrait et le titre d'APEX dans la partie (version 38), vitrine, `RankRow` avec place et portrait                 | seuls les champs prévus sortent (B-18) ; mot inconnu ; figure pas gagnée refusée par le serveur ; partie neuve sans portrait ; exemple figé de la 37                                                |
| 3          | `profil-onglets`   | `AccountSheet.tsx` en onglets, Profil et Réglages, le dessin du portrait et son choix, l'icône « Ma partie » ; Amis absent tant qu'il n'existe pas (F-03) | tout l'ancien menu répond ; clavier ; 320 px ; captures ; `firstLoad.test.ts` ; poids                                                                                                               |
| 4          | `fiche-de-joueur`  | la fiche d'un joueur, ouverte depuis le classement ; le portrait dans l'océan                                                                             | captures téléphone et ordinateur ; vitrine ancienne ; ouverture par palier                                                                                                                          |
| 5          | `places-invitees`  | les places 501 à 510 dans le moteur et les quatre appels du serveur (5.4), la règle B-14 ; aucun écran, aucune migration                                  | dix invités : cases distinctes dans les quatre zones, les 500 autres au même endroit ; classement de 510 ; vitrine 510 écartée ; clôture et tournoi d'un océan de 510 ; `pnpm test:mondes` inchangé |
| 6          | `amis-donnees`     | `data`, tables d'amis, `/amis`, naissance par un lien, `takeFriendChests`, sans écran                                                                     | 501e joueur invité et pas invité ; 511e ; deux onglets ; deux arrivées ensemble ; ordre rejoué ; deux prises ensemble ; compte ancien ; 31e ami ; droits ; `transferer` ; `remise-a-zero.sql`       |
| 7          | `amis-triche`      | `amis_pillages`, l'avertissement avant le troisième pillage, « amis » sur un signalement de même adresse                                                  | trois pillages ; un retour ; amitié finie avant de piller ; rejeu                                                                                                                                   |
| 8          | `amis-page`        | onglet Amis (B), lien, QR code, arrivée de l'ami, point jaune, « Ne plus être amis », confidentialité, mesures                                            | QR relu par un essai ; `?ami=` par l'ancienne adresse ; F-06 ; F-13 ; dix puis trente places                                                                                                        |
| 9          | `amis-renforts`    | la mesure de la partie 10 **d'abord** ; renfort écrit avec l'ordre (B-06) ; amis dans `reinforceAlly` et `lire_fils` ; la limite si la mesure la demande  | robots ; combat à 30 aidants ; ordre et renfort écrits ensemble ou pas du tout ; ami d'un autre océan refusé                                                                                        |
| 10         | `amis-montee`      | `near` dans `migrate`, _S'installer près de …_, la nouvelle à l'ami                                                                                       | case prise ; ami d'une autre zone ; ami à une place d'invité ; rien payé si refusé                                                                                                                  |
| 11         | `amis-espion`      | les amis dans le rapport d'espionnage, version 39                                                                                                         | Récepteurs 2 et 3, avec et sans l'Œil ; exemple figé de la version 38                                                                                                                               |
| 12         | `portrait-recits`  | le portrait dans les Récits, les rapports et les listes, à la place de `FoeFace`                                                                          | captures ; rapport ancien                                                                                                                                                                           |
| en attente | `amis-deja-la`     | deux joueurs du même océan deviennent amis, sans coffre                                                                                                   | attend la réponse 16                                                                                                                                                                                |

- La 1 et la 5 passent avant la 6 : sans elles, un ami naîtrait au mauvais endroit, ou invisible.
- La 7 passe avant la 8 : sinon des amis se pilleraient sans que l'ADR 0054 soit tenu.
- La montée et les renforts ne servent qu'à des amis présents : les livrer après la page ne retire rien.

## 13. Les risques

- **Les combats à beaucoup d'aidants** : des joueurs actifs bougent leur partie pendant le règlement ; après trois
  essais, le combat attend la visite suivante. À mesurer.
- **Les places entre 25 et 60 cases** s'épuisent dans un océan peuplé : le repli éloigne l'ami.
- **Dix places d'invités pour tout un océan**, c'est peu face à 30 amis par joueur : dans un océan plein, elles partent
  aux premiers arrivés. On mesure combien d'amis naissent ailleurs à cause de cela.
- **`vraie-case` change ce que voient les joueurs d'aujourd'hui** : certains vrais joueurs changeront de place sur la
  carte, et donc de portée d'attaque. C'est leur vraie place ; la note de version doit le dire.
- **Un ami neuf n'aide pas tout de suite** : il est dans la première zone (fait 5) et les renforts s'ouvrent au
  palier 9. La page le dit, sinon on croira à un défaut.
- **Les comptes en masse** : sans R-22, seule la borne de 30 protège.
- **Le passage de saison** n'est pas construit : ce qui est dit « d'une saison à l'autre » ne se vérifie
  aujourd'hui qu'avec une remise à zéro.
