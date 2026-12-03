# La lutte contre la triche — conception (proposition)

Date : 2026-12-03 · État : **proposition, rien n'est construit.** Tâche R-142 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`, étape E de la fin de saison.

Ce qui est entre guillemets et attribué au propriétaire est copié de l'ADR cité. Tout le reste
est marqué : un **fait** se vérifie dans le dépôt ; une **lecture** est notre façon de
comprendre ses mots, à lui faire confirmer ; une **proposition** est de nous, pas de lui, et
attend son choix. Les ADR l'emportent sur ce document pour ce qu'ils décident. Les questions à
lui poser sont en partie 11. Un texte d'écran entre guillemets sans clé est un texte nouveau
proposé, à écrire dans `data` en français et en anglais.

## 1. Ce que le propriétaire a décidé

- **Détecter, signaler, bannir** (ADR 0035, section 6) : « AUcun échange avec les joueurs. » /
  « Ni dons. » / « D'ailleurs il faut détecter le multi comptes et signaler puis bannir. »
- **Les dons à l'alliance restent** (ADR 0036, section 6) : « Ni dons » vise les dons entre
  joueurs ; les dons à l'alliance se font dans un espace dédié de ses menus.
- **Un bannissement automatique, qu'il peut annuler** (ADR 0036, section 5) :
  « Bannissement automatique puis l'annulation de la décision sera faite par moi le cas
  échéant. »
- **Ce que perd un compte banni** (ADR 0036, section 5) : « Il se retrouve téléporté à la
  première zone et des monstre leviathans de la dernière zone l'attaque en boucle jusqu'à ce
  qu'il n'ai plus une troupe. »
- **Un avertissement d'abord** (ADR 0037, section 3) : « Un premier avertissement avant ».
- **Les comptes du tricheur** (ADR 0037, section 8) : « tous les comptes » sont ceux de la
  personne qui triche ; « sans delai il est possible de supprimer les comptes qui sont là pour
  nourrir les autres. »
- **La récidive** (ADR 0037, section 8) : « c'est ré ittérer une tricherie du même genre ».
- **On efface la cellule, pas le compte** (ADR 0037, section 9) : « Pas le compte, la cellule du
  server ».
- **Les léviathans tout de suite** (ADR 0042, section 4) : à « les léviathans attaquent-ils tout
  de suite, avant que vous puissiez annuler ? », il répond « Oui ».
- **Rendre ou non les troupes** (ADR 0042, section 4) : « On peut avoir le choix de le faire
  oui ».
- **L'ordre des sanctions** (ADR 0042, section 7) : « Avertissement, puis rétrogradation de zone
  avec attaques de léviathans surpuissants avec une fenetre de pop up qui apparait à sa
  connection pour lui expliquer ce qui s'est passé et pourquoi et la qui explique la prochaine
  récidive : Suppression cellule pure et simple. »
- **Les comptes « nourrissière »** (ADR 0042, section 8) : sans avertissement et sans
  léviathans (« oui ») ; « oui cellules. Si récidive, compte pour les "nourrissière" ».
- **Son accord écrit pour effacer** : la cellule d'un tricheur qui récidive (ADR 0042,
  section 9 : « oui. ») ; la cellule des comptes « nourrissière » et, s'ils récidivent, ces
  comptes eux-mêmes (ADR 0044, section 3 : « Oui » et « Oui »).
- **Jusqu'à la première zone** (ADR 0043, section 4) : « descend toutes les zones à la
  premiere ».
- **La deuxième sanction est le bannissement** (ADR 0045, section 2) : « oui » ; il peut
  l'annuler, en rendant ou non les troupes.
- **Pas de hasard** (ADR 0018, règle `B-25`) : les attaques des léviathans se décident par la
  puissance, comme tout combat.

Ce qu'il n'a **pas** accordé : supprimer le compte principal d'un tricheur. Ce document ne le
prévoit nulle part. Tout autre effacement demandera un autre accord.

## 2. Ce qui existe aujourd'hui

Faits, au 03/12/2026 sur `main` :

- **Le seul passage de ressources d'un joueur à un autre est le pillage** (ordres `sendRaid`
  et `strikeRaid` contre un humain, `packages/core/src/versus.ts`). Aucun ordre ne donne, ne
  prête ni n'échange quoi que ce soit entre joueurs (`ORDER_TYPES`, `packages/data/src/ids.ts`).
  Les renforts (`reinforceAlly`) prêtent des troupes pour une défense, sans ressources ;
  l'aide d'alliance (`helpAllies`, `askHelp`) raccourcit un chantier ; le don (`donate`) va à
  l'alliance, pas à un joueur.
- **Les garde-fous du pillage entre humains** (`BALANCE.rivals.versus`) : pas avant le
  palier 6 ; pas de cible deux fois plus faible (`minPowerPercent` : 50) ; trois attaques par
  jour au plus contre la même cible (`perTargetPerDay` : 3) ; un humain ne perd pas plus de la
  moitié de sa réserve de chaque ressource par semaine de saison au profit d'autres humains
  (`weeklyLootPercent` : 50).
- **Chaque attaque entre humains est gardée** dans la table `attaques` : attaquant,
  défenseur, état, et le résultat (`resultat.loot`, le butin ; forces et pertes).
- **Les signalements existants** ne visent que les messages de la discussion d'alliance
  (`signalements_messages`) : un message signalé par plusieurs membres est masqué.
- **Un gardien** est un compte inscrit dans la table `gardiens` ; seul un gardien reçoit les
  statistiques (`POST …/stats`, `packages/server/src/stats.ts`), qu'il lit dans la fiche du
  compte (`AccountSheet`, `StatsPanel`).
- **Les présences** (`presences`) gardent, par joueur et par jour, le nombre de visites, la
  première et la dernière heure, le palier, la puissance et la sorte d'appareil.
- **Rien ne détecte ni ne sanctionne** les comptes multiples. Aucune adresse IP ni empreinte
  d'appareil n'est gardée (règle `C-09`).
- **Supprimer un compte** existe pour le joueur lui-même (`POST …/supprimer`) : tout ce qui
  est à lui part avec (`on delete cascade`).
- **Le Léviathan** existe : un événement de zone qui frappe à heure fixe les cellules à sa
  portée, sans hasard (`packages/core/src/leviathan.ts`). Un bouclier, le mode absent ou la nuit
  le tiennent à l'écart.

## 3. L'idée, en une phrase

Proposition : **le jeu repère, le propriétaire juge, puis les sanctions suivent toutes seules
l'ordre qu'il a fixé ; ce qui ne se défait pas (effacer) attend toujours son clic.**

## 4. Qui décide : jamais de punition sur un simple soupçon

Proposition, à confirmer (question 1). Le jeu ne voit que des faits de jeu (des pillages). Un
fort joueur qui pille souvent un voisin inactif fait la même trace qu'un tricheur qui se
nourrit d'un second compte. Le jeu ne peut donc que **soupçonner** ; c'est le propriétaire qui
dit « c'est de la triche ».

| Étape                                  | Qui décide                     | Ce qui se passe                                                                                                                       |
| -------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Le soupçon                          | le jeu                         | Un **signalement** apparaît dans l'écran du propriétaire. Personne n'est puni, le joueur ne voit rien.                                |
| 2. Le jugement                         | **le propriétaire**            | « Pas de triche » : le signalement est écarté. « Triche » : il dit quel compte triche et lesquels le nourrissent.                     |
| 3. Le tricheur, 1re fois               | suit le jugement               | **Avertissement**, tout de suite, avec sa fenêtre.                                                                                    |
| 4. Le tricheur, récidive               | le jeu, **automatique**        | **Bannissement** (ADR 0036) : première zone, léviathans tout de suite. Le propriétaire peut l'annuler, en rendant ou non les troupes. |
| 5. Le tricheur, récidive après le bann | **le propriétaire, d'un clic** | **Effacement de sa cellule.** Le compte reste.                                                                                        |
| 6. Un compte « nourrissière »          | **le propriétaire, d'un clic** | **Effacement de sa cellule**, sans avertissement ni léviathans.                                                                       |
| 7. Un « nourrissière » qui récidive    | **le propriétaire, d'un clic** | **Suppression du compte.**                                                                                                            |

- Lecture, à confirmer : la récidive (étape 4) est un nouveau signalement **du même genre**
  (ADR 0037, section 8) qui touche un compte déjà averti. Le jeu ne la juge pas seul : un
  compte averti a déjà été jugé tricheur par le propriétaire, et c'est ce qui rend le
  bannissement automatique possible sans punir sur un soupçon. Le propriétaire garde la main
  par l'annulation (ADR 0036, section 5).
- Proposition : effacer une cellule ou supprimer un compte ne se défait pas. Le jeu le
  **propose** ; le propriétaire le fait d'un clic, cas par cas. Son clic est l'accord explicite
  que demande tout effacement sur un vrai joueur (règle `B-27`).
- Proposition : l'effacement d'une cellule ne vise jamais le compte principal d'un tricheur
  au-delà de sa cellule. Il n'existe aucun bouton pour supprimer le compte d'un tricheur.

## 5. La détection

Proposition. Elle ne lit que des faits de jeu déjà gardés : **aucune donnée personnelle
nouvelle** (ni adresse, ni empreinte d'appareil, ni e-mail ; règle `C-09`).

### 5.1 Le seul signal de la première version : le nourrissage

Puisqu'aucun échange ni don n'existe entre joueurs (partie 9), un second compte ne peut
enrichir le premier qu'en se laissant piller. Le signal regarde chaque paire « attaquant A,
défenseur B » de la saison, sur une fenêtre glissante :

- A a réussi au moins `minRaids` pillages contre B dans les `windowDays` derniers jours ;
- au moins `sharePercent` % de tout ce que B a perdu contre des humains sur la fenêtre est
  allé à A ;
- B n'a lancé aucune attaque contre un humain sur la fenêtre.

Les seuils sont des données (`BALANCE.cheat`, règle `B-03`), réglées par `equilibrage`.
Proposition de départ : `minRaids` 6, `windowDays` 7, `sharePercent` 80. Un même A nourri par
plusieurs B forme **un seul signalement**, qui les montre tous.

### 5.2 Quand le jeu regarde

Proposition : au moment où une attaque entre humains est réglée, dans la même écriture que le
combat (règle `B-06`), la base met à jour le signalement de la paire. Le coût est fixe : une
paire, une fenêtre, des index (règle `B-12`). Rien ne tourne en tâche de fond.

### 5.3 Ce que le jeu ne cherche pas encore

Proposition : un compte de plus peut aussi servir à voter pour un chef, ou à donner à
l'alliance de son compte principal. Ces signaux viendront après, s'ils se voient dans les
mesures (partie 12). Un signal tiré de l'appareil ou de l'adresse demanderait une donnée
personnelle nouvelle : question 6.

## 6. Ce que voit et fait le propriétaire

Proposition. Un onglet **« Triche »** dans la fiche du compte, à côté des statistiques, pour un
gardien seulement (un nouveau chemin `POST …/triche`, avec sa limite de débit, règle `B-08`).
Un compte qui n'est pas gardien reçoit `403`, comme pour les statistiques.

### 6.1 La liste

- En haut, le nombre de signalements à juger. Un point rouge sur l'onglet tant qu'il en
  reste.
- Chaque signalement montre le compte A et les comptes B qui le nourrissent. Pour chacun :
  son nom, sa place et sa zone, son palier, sa puissance, l'âge du compte, s'il est relié à un
  e-mail ou de visiteur (oui ou non, jamais l'e-mail), ses jours de visite, et ses sanctions
  passées.
- Les faits, pour chaque paire : le nombre de pillages, le butin total, la part de ce que B a
  perdu qui est allée à A, les dates.

### 6.2 Les boutons

- Sur un signalement : **« Pas de triche »** (écarte ; la même paire n'est plus signalée pour
  les mêmes pillages) ou **« Triche »**, qui ouvre un choix par compte : « Tricheur »,
  « Nourrissière » ou « Pas concerné ». Une confirmation résume ce qui va arriver à chacun.
- Sur un compte banni : **« Annuler le bannissement »**, avec deux choix : « Rendre ses
  troupes » ou « Ne pas les rendre » (ADR 0042, section 4).
- Sur un compte à effacer : **« Effacer la cellule »**. La confirmation dit que c'est
  définitif et que le compte reste.
- Sur un « nourrissière » qui récidive : **« Supprimer le compte »**. La confirmation dit que
  c'est définitif.

Chaque bouton est un ordre du gardien, vérifié par un schéma strict (règle `B-02`), qui porte
un identifiant unique (règle `B-05`) et écrit d'un seul coup (règle `B-06`).

## 7. Ce que voit le joueur sanctionné

Proposition. Chaque sanction ouvre **une fenêtre à sa connexion** (ADR 0042, section 7), qui
reste tant qu'il n'a pas touché « J'ai compris », puis se range dans son journal. Aucune
fenêtre ne nomme un autre joueur : si le jugement était faux, elle ne doit rien révéler de
personne.

- **Avertissement** : « Votre cellule a reçu des ressources d'un autre compte par des pillages
  arrangés. C'est interdit. Si cela recommence, votre cellule redescendra à la première zone
  et des léviathans détruiront vos troupes. »
- **Bannissement** : ce qui s'est passé et pourquoi ; que sa cellule est redescendue à la
  première zone ; que des léviathans attaquent jusqu'à sa dernière troupe ; et la prochaine
  sanction, dans les mots du propriétaire : « Suppression cellule pure et simple ». Sur la
  carte, les léviathans sont à côté de sa cellule ; chaque frappe a son rapport.
- **Annulation** : « Votre bannissement est annulé. » et, selon le choix du propriétaire,
  « Vos troupes vous sont rendues. » Sa cellule retourne dans sa zone (lecture, à confirmer :
  annuler défait aussi la descente).
- **Cellule effacée** : à sa connexion suivante, « Votre cellule a été effacée pour triche. »
  Lecture, à confirmer (question 4) : il recommence une cellule neuve, comme un nouveau joueur.
- **Nourrissière** : la même fenêtre que pour une cellule effacée. Un compte supprimé ne voit
  plus rien : il revient comme un nouveau visiteur.
- Proposition : un joueur qui conteste le dit par « Donner mon avis » (`menu.feedback`), qui
  existe déjà.

## 8. Le bannissement, dans le moteur

Proposition, dans `core`, sans hasard (règle `B-25`) :

- **La descente** : la cellule passe en zone 0, à la case que sa place donne dans cette zone
  (`cellIn`), comme une montée à l'envers. Les expéditions et les attaques en route rentrent
  sans rien rapporter.
- **Les léviathans** arrivent à l'heure du bannissement. Ils frappent toutes les
  `strikeMinutes` minutes (proposition : 10). À chaque frappe, ils détruisent `lossPercent` %
  des troupes du joueur (proposition : 50, au moins une), y compris celles qui rentrent.
  « Surpuissants » : leur force est toujours supérieure à toute défense, par construction ;
  ni bouclier, ni mode absent, ni nuit ne les écartent.
- Lecture, à confirmer : ils prennent des troupes, pas de réserves ; ses mots ne parlent que
  des troupes (« jusqu'à ce qu'il n'ai plus une troupe »).
- **Quand ils partent** : question 3. Proposition : ils restent `stayDays` jours
  (proposition : 3) et détruisent aussi les troupes formées pendant ce temps.
- **Ce qu'on garde pour une annulation** : la zone et les troupes d'avant le bannissement,
  dans l'état du joueur. Annuler les rend, ou seulement la zone, selon le choix du
  propriétaire.
- **Tout de suite** : le moteur rattrape le temps d'un bond (règle `B-22`). Si le joueur est
  absent, les frappes passées sont comptées à sa visite suivante, comme si elles avaient eu
  lieu.

L'état du joueur gagne un champ `sanction` : son numéro de version monte, et l'ancien état se
relit (règle `B-20`).

## 9. Aucun échange ni don entre joueurs

Fait : rien ne le permet aujourd'hui (partie 2). Proposition : pour que cela dure, un test
parcourt tous les ordres (`ORDER_TYPES`) et vérifie qu'aucun ne fait passer des ressources ou
des troupes d'un joueur à un autre, sauf le pillage, borné par ses garde-fous. Un ordre nouveau
qui le ferait casse ce test : il faudrait une décision du propriétaire et un ADR.

## 10. La base

Proposition (migrations nouvelles, à leur date ; règles `B-09` à `B-13`) :

- `signalements_triche` : la saison, le compte A, les comptes B, les faits, l'état (à juger,
  écarté, jugé), la date. Purge : les signalements écartés partent 30 jours après la fin de leur
  saison.
- `sanctions` : le compte, la sorte (avertissement, bannissement, effacement, suppression), le
  rôle (tricheur, nourrissière), l'état (en cours, annulée), le signalement d'origine, les
  dates, et qui l'a décidée (le jeu ou le gardien). Elle suit le compte d'une saison à l'autre,
  pour reconnaître une récidive (question 5), et part avec lui s'il est supprimé (`C-09`).
- Le serveur lit les sanctions en attente d'un joueur à chaque visite et les fait appliquer
  par le moteur, dans l'écriture protégée de son état (règle `B-06`).
- L'effacement d'une cellule passe par une seule fonction de la base, qui retire d'un coup la
  partie de la saison, sa place et sa vitrine, et garde la ligne de sanction.

## 11. Les questions au propriétaire

1. Le premier avertissement part-il après votre jugement « c'est de la triche » (notre
   proposition), ou tout seul, dès que le jeu soupçonne ?
2. Effacer une cellule et supprimer un compte « nourrissière » : faut-il votre clic à chaque
   fois (notre proposition), ou cela part-il tout seul ?
3. Les léviathans du bannissement : une fois qu'il n'a plus de troupes, partent-ils, ou
   restent-ils quelques jours pour détruire les troupes qu'il refait ?
4. Après l'effacement de sa cellule, le tricheur peut-il recommencer une cellule neuve dans la
   même saison ?
5. Un avertissement ou un bannissement compte-t-il encore à la saison suivante ?
6. Pour mieux repérer les comptes multiples, accepteriez-vous que le jeu garde une marque de
   l'appareil (une donnée personnelle, à dire dans la page de confidentialité) ? Notre
   proposition : non pour la première version.

## 12. Mesures

Proposition (règle `C-17`), sans donnée personnelle, dans les statistiques du gardien :
signalements ouverts, écartés et jugés ; avertissements, bannissements, annulations (avec ou
sans troupes), cellules effacées, comptes supprimés ; récidives ; délai entre un signalement
et son jugement.

## 13. Ce qu'il faudra construire

Chaque tâche est une branche, avec son test d'abord, la relecture du gardien et une
vérification en ligne.

1. **R-142a — Aucun échange entre joueurs** : le test de la partie 9. N'attend rien.
2. **R-142b — Les signalements** : `BALANCE.cheat`, la table `signalements_triche`, le signal
   de nourrissage dans le règlement d'une attaque, l'onglet « Triche » en lecture seule.
3. **R-142c — Le jugement et l'avertissement** : la table `sanctions`, le chemin du gardien
   (« Pas de triche », « Triche »), le champ `sanction` de l'état, la fenêtre d'avertissement.
   Attend la question 1.
4. **R-142d — Le bannissement** : la descente, les léviathans, la fenêtre, l'annulation avec
   ou sans troupes. Attend la question 3.
5. **R-142e — L'effacement de la cellule** : la fonction de la base, le bouton, la fenêtre.
   Attend les questions 2 et 4.
6. **R-142f — Les comptes « nourrissière »** : effacement de leur cellule, puis suppression du
   compte qui récidive. Attend la question 2.

## 14. Risques

- **Une erreur de jugement.** Un faux tricheur perd beaucoup. D'où le jugement du propriétaire
  avant toute sanction, l'annulation, et des fenêtres qui ne nomment personne.
- **Un tricheur qui ne se laisse pas piller** (il passe par l'alliance, les votes) n'est pas
  vu par la première version (partie 5.3).
- **Le monde voit le banni en retard.** Sa vitrine change à sa visite suivante ; d'ici là,
  les autres le voient encore dans son ancienne zone.
- **L'état du joueur change de version** en même temps que d'autres chantiers (R-139, R-140,
  R-141) : le numéro est pris au moment de construire, sur `main` à jour.
- **Effacer des données.** Rien n'est effacé sans le clic du propriétaire, sur un cas qu'il a
  sous les yeux. La partie de test en ligne sert à vérifier ; aucun vrai joueur n'est touché
  pour essayer.
