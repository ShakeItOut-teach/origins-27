# L'arbre de l'alliance — conception (proposition)

Date : 2026-12-01 · État : **proposition ; le propriétaire a répondu à 7 des 8 questions le
02/12/2026 (ADR 0038), puis aux points qu'il laissait ouverts (ADR 0039, 0040, 0041 et 0046
à 0050).
Ces ADR l'emportent sur ce document pour ce qu'ils décident. L'ADR 0203 l'emporte pour le don groupé : un curseur
au lieu de « Donner ×5 », un lot tout ou rien ; cette partie-là est construite. Reste la proposition des rangs
d'alliance et de leurs pouvoirs.** Tâche R-140 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Rien d'autre n'est construit. Ce qui est entre
guillemets et attribué au propriétaire est copié de l'ADR cité ; tout le reste est une
proposition ou une lecture, et c'est dit. Les questions à lui poser sont en partie 11. Un
texte du jeu qui existe est cité avec sa clé (`alliance.techText`) ; un texte d'écran entre
guillemets sans clé est un texte nouveau proposé, à écrire dans `data` en français et en
anglais (partie 9).

## 1. Ce que le propriétaire a demandé

- **L'arbre** (ADR 0036, section 6) : « Oui c'est un espace dédié dans les menus de l'alliance
  pour donner des rss afin qu'elle progresse sur ses recherches, exemple avoir plus de membres.
  Il faut un arbre d'alliance quoi comme dans ROC (le jeu) »
- **Notre propre arbre** (ADR 0037, section 10). Question : « Une proposition de notre part :
  pour l'arbre d'alliance, vous avez cité « ROC ». Nous en prendrions l'idée d'un arbre, mais
  en créant le nôtre, sans copier un autre jeu. Êtes-vous d'accord ? » Réponse : « Oui
  biensur. »
- **Hors de la fin de saison** (ADR 0037, section 4) : l'arbre est un chantier à part, hors
  de R-139.
- **Pas de dons entre joueurs ; les dons à l'alliance restent** (ADR 0035, section 6, et
  ADR 0036, section 6) : « AUcun échange avec les joueurs. » / « Ni dons. », lu comme « pas de
  dons d'un joueur à un autre », lecture confirmée par l'ADR 0036.
- **Pas de hasard dans un affrontement** (ADR 0018, D1 ; règle `B-25`).
- **On ne bloque jamais un joueur qui a les ressources** (décision du 25/11/2026) : pas de
  plafond fixé par la date ; ce sont les coûts et les durées qui ralentissent.

Ce que cette conception **ne fait pas** : elle ne conçoit pas les rangs de l'alliance (chef,
vice-chefs), ni les rappels, avertissements et bannissements. L'ADR 0037 en garde les
décisions : on crée des rangs d'alliance avec leurs pouvoirs (section 2), que les agents
proposeront ; les vice-chefs sont nommés automatiquement, et seul le chef peut changer ce
choix (section 6). Là où l'arbre a besoin d'un rang (qui choisit la recherche conseillée), il
renvoie à ces rangs (partie 5).

Nous ne reprenons de l'autre jeu que l'idée générale : un arbre de recherches communes, nourri
par les dons des membres. Les noms, le dessin, les branches, les recherches et les chiffres
sont les nôtres. L'arbre prolonge les trois branches de l'ancien Origins 27 (Croissance,
Conquête, Rempart ; `js/26-alliances.js` de `archive/brouillon-v1`), déjà reprises dans le
nouveau jeu.

## 2. Ce qui existe aujourd'hui

Relevé dans le code de `main` au 01/12/2026.

- **Six bannières par monde**, environ 83 organismes simulés chacune
  (`packages/core/src/banners.ts`). Les alliances s'ouvrent au palier 9, jour 9 au plus tôt
  (`packages/data/src/unlocks.ts`).
- **Neuf technologies** en trois branches, cinq niveaux chacune (`alliance.techs` et
  `alliance.tech` dans `packages/data/src/balance.ts`) :

  | Branche    | Technologie                      | Effet par niveau                    |
  | ---------- | -------------------------------- | ----------------------------------- |
  | Croissance | Réseau nutritif `network`        | production de sucre et briques +2 % |
  | Croissance | Réserves partagées `reserves`    | stockage +4 %                       |
  | Croissance | Chantiers communs `worksites`    | durée des chantiers −3 %            |
  | Conquête   | Meute `pack`                     | attaque +3 %                        |
  | Conquête   | Pillage organisé `looting`       | butin transporté +4 %               |
  | Conquête   | Courants rapides `currents`      | durée des trajets −3 %              |
  | Rempart    | Membrane commune `membrane`      | défense +3 %                        |
  | Rempart    | Renforts `reinforcements`        | renforts des alliés +15 %           |
  | Rempart    | Entretien partagé `sharedUpkeep` | entretien des troupes −3 %          |

  Toutes sont ouvertes dès le premier jour : aucune n'en attend une autre.

- **Les seuils** : 400 points pour le niveau 1, puis le double à chaque niveau (400, 800,
  1 600, 3 200, 6 400 ; 12 400 points pour une technologie au niveau 5 ; 111 600 pour les
  neuf). Il n'y a pas de durée : un niveau compte dès que ses points sont réunis.
- **Le don** (`donate` dans `packages/core/src/alliance.ts`) : 100 sucre et 60 briques pour
  40 points, 60 sur la technologie recommandée, 20 dons par jour. Il rapporte autant de
  points de contribution et de crédits d'alliance.
- **La technologie recommandée** : un Officier (600 points de contribution, `officerPoints`)
  la choisit. Les membres simulés versent toujours dans la recommandée, 50 points par jour
  chacun ; quand elle gagne un niveau, la recommandation passe à la moins avancée.
- **Le banc** : les espèces humaines d'une bannière. Le recrutement d'office ne place un
  joueur dans le banc d'une bannière que si elle a moins de 20 humains (`benchHumans`,
  `benchBanner`) ; sinon il rejoint la bannière la plus présente autour de lui
  (`nearestBanner`), sans limite. Changer de bannière n'est pas limité. Les points versés par
  les autres humains (`given`, dans leur vitrine) s'ajoutent aux technologies de chacun, à la
  lecture (`allianceView`).
- **Ce qui est gardé où.** Chaque partie garde sa propre copie des technologies et de la
  recommandée (`Alliance.tech`, `Alliance.recommended`). Le serveur ne garde, pour l'alliance,
  que le vote du chef, les guerres et la discussion ; il ne garde pas d'arbre commun.
- **Le niveau d'alliance** : 1, plus un par niveau de technologie (de 1 à 46). Il règle le
  cadeau du jour (`gift.levels` : 100 % dès le niveau 1, 150 % dès 5, 220 % dès 12, 300 %
  dès 25).
- **L'écran** : une seule fiche d'alliance (`packages/client/src/ui/AllianceSheet.tsx`) qui
  empile tout, dans cet ordre : les fils d'alliance ; les chiffres (niveau, membres, rang,
  contribution, crédits, renforts) ; le cadeau et l'entraide ; le banc ; le chef et les
  guerres, puis la discussion ; seulement ensuite les technologies, la boutique et les
  bannières ; enfin le lien Discord.

Ce qui manque pour la demande : un **espace dédié** aux dons ; un **arbre** (des recherches
qui s'ouvrent les unes après les autres) ; une recherche qui donne **plus de membres** ; des
**durées** ; et un arbre **commun**, le même pour tous les humains d'un banc.

## 3. L'idée, en une phrase

L'alliance fait pousser un arbre du vivant, gravé dans l'atlas : un tronc, quatre branches,
seize recherches qui s'ouvrent une à une ; chaque membre y donne des ressources dans un espace
à lui, la « Planche de l'arbre », et chaque niveau gagné sert à tous les membres.

Pourquoi un arbre du vivant : le jeu raconte l'évolution. Un arbre aux ramifications (comme
ceux des naturalistes, qui montrent comment les espèces se séparent) va avec l'atlas gravé
(charte Atlas) et ne ressemble à l'arbre d'aucun autre jeu.

## 4. Les branches et les recherches

Quatre branches. Les trois premières reprennent les neuf technologies d'aujourd'hui, mêmes
noms, mêmes effets, mêmes cinq niveaux. Chacune gagne une recherche nouvelle au bout. La
quatrième, **Symbiose**, est nouvelle : c'est la branche du banc lui-même, celle qui donne
plus de membres.

Une recherche **s'ouvre** quand sa recherche mère atteint le niveau indiqué. La première de
chaque branche (la racine) s'ouvre avec la branche.

### Croissance — produire et bâtir

| Recherche                       | Mère, niveau          | Effet par niveau                    |
| ------------------------------- | --------------------- | ----------------------------------- |
| Réseau nutritif `network`       | racine                | production de sucre et briques +2 % |
| Réserves partagées `reserves`   | Réseau nutritif, 1    | stockage +4 %                       |
| Chantiers communs `worksites`   | Réseau nutritif, 2    | durée des chantiers −3 %            |
| **Récolte en banc** `gathering` | Réserves partagées, 3 | récolte dans les gisements (voir 6) |

### Conquête — attaquer et piller

| Recherche                     | Mère, niveau        | Effet par niveau                        |
| ----------------------------- | ------------------- | --------------------------------------- |
| Meute `pack`                  | racine              | attaque +3 %                            |
| Pillage organisé `looting`    | Meute, 1            | butin transporté +4 %                   |
| Courants rapides `currents`   | Meute, 2            | durée des trajets −3 %                  |
| **Couvée commune** `breeding` | Pillage organisé, 3 | durée de formation des troupes (voir 6) |

### Rempart — tenir et se défendre

| Recherche                        | Mère, niveau        | Effet par niveau                   |
| -------------------------------- | ------------------- | ---------------------------------- |
| Membrane commune `membrane`      | racine              | défense +3 %                       |
| Renforts `reinforcements`        | Membrane commune, 1 | renforts des alliés +15 %          |
| Entretien partagé `sharedUpkeep` | Membrane commune, 2 | entretien des troupes −3 %         |
| **Soins mutuels** `mending`      | Renforts, 3         | troupes perdues en combat (voir 6) |

Soins mutuels baisse les pertes d'un pourcentage fixe, calculé sans tirage : la règle `B-25`
est tenue.

### Symbiose — grandir ensemble (nouvelle)

| Recherche                     | Mère, niveau     | Effet par niveau                                      |
| ----------------------------- | ---------------- | ----------------------------------------------------- |
| **Banc élargi** `benchPlaces` | racine           | des places en plus pour les espèces humaines (voir 6) |
| **Dons généreux** `donations` | Banc élargi, 1   | des dons en plus par jour (voir 6)                    |
| **Entraide vive** `helping`   | Banc élargi, 2   | l'aide des alliés raccourcit davantage le chantier    |
| **Bourse du banc** `credits`  | Dons généreux, 3 | crédits d'alliance gagnés en plus                     |

(Depuis l'ADR 0201, « Dons généreux » et « Entraide vive » n'attendent plus cette branche : elles sont ouvertes dès le
début, dans Croissance.)

La branche Symbiose **s'ouvre quand l'alliance atteint le niveau 25** (voir 6) : c'est la
récompense d'une alliance qui a déjà travaillé ensemble, et elle n'encombre pas les premiers
jours.

**Banc élargi, la recherche « avoir plus de membres ».** Elle relève le nombre d'espèces
humaines qu'une alliance accueille : 20 aujourd'hui (`benchHumans`), plus quelques places par
niveau. Ce que veut dire « accueillir » doit être tranché avec le propriétaire (partie 11,
questions 2 et 3) : aujourd'hui, la limite de 20 ne vaut que pour le recrutement d'office, et
une bannière peut compter plus de 20 humains, par le recrutement de proximité ou par un
changement de bannière. Pour qu'« avoir plus de membres » ait un sens, **nous proposons que la
limite devienne vraie** : une alliance pleine refuse un nouvel humain qui demande à entrer.
Le refus dit pourquoi et montre les alliances qui ont de la place. Une alliance ne perd jamais
un membre déjà là parce que sa limite a changé. Le recrutement d'office, lui, reste arrêté à
20 humains par alliance, même quand Banc élargi a ouvert plus de places : sinon tous les
joueurs finiraient dans la même alliance (partie 6). Les places 21 à 30 sont pour ceux qui
choisissent d'y entrer.

_Mise à jour du 02/12/2026 (ADR 0039)_ : une alliance a 50 places, jusqu'à 70 avec Banc élargi
(+4 par niveau) ; le placement automatique la remplit de joueurs actifs jusqu'à 50 ; au-delà,
c'est la section 7 de l'ADR 0040. Voir « Le rechiffrage du 02/12/2026 » (partie 6).

_Mise à jour du 02/12/2026 (ADR 0040)_ : la limite devient vraie, comme proposé plus haut : une
alliance pleine refuse les nouveaux ; pour faire de la place, elle monte Banc élargi ou retire
un membre. Le placement automatique remplit chaque alliance jusqu'à 50, en commençant par la
moins remplie ; les places 51 à 70 sont pour ceux qui choisissent d'entrer. Cela remplace
l'arrêt à 20 et les places 21 à 30 du paragraphe précédent.

Pas de recherche « en plus » sur les rangs, les vice-chefs ou la téléportation : elles
toucheraient à des mécaniques encore en discussion (ADR 0036, ADR 0037).
L'arbre est fait pour s'allonger : on pourra y greffer une recherche plus tard, sans rien
retirer.

## 5. Comment on donne, et qui choisit

### Le don

- On donne **des ressources** à **une recherche ouverte**, dans la Planche de l'arbre
  (partie 8). Un don se paie en sucre et en briques, à un prix qui suit le palier du joueur
  (voir 6), et rapporte toujours le même nombre de points à la recherche.
- On peut donner **un don ou cinq d'un coup** (bouton « Donner ×5 »), dans la limite des dons
  du jour. Cinq dons d'un coup font le même effet que cinq dons un par un. (Remplacé par le curseur
  de l'ADR 0203.)
- Chaque don rapporte aussi au donateur ses **points de contribution** (le rang d'Officier) et
  ses **crédits d'alliance** (la boutique), comme aujourd'hui.
- Les dons restent **des dons à l'alliance**. Rien ne passe d'un joueur à un autre.
- Un don à une recherche **en maturation** (voir plus bas) ou **au niveau 5** est refusé ; le
  refus dit pourquoi et montre la recherche conseillée.

### La recherche conseillée

- L'alliance a **une recherche conseillée** à la fois. Un don à la conseillée rapporte une fois
  et demie plus de points (comme la « recommandée » d'aujourd'hui, renommée pour être plus
  claire). Les membres simulés versent toujours dans la conseillée.
- **Qui la choisit.** Aujourd'hui, un Officier. L'ADR 0037 décide qu'il y aura des rangs
  d'alliance avec leurs pouvoirs, dont des vice-chefs nommés automatiquement (sections 2 et 6) ;
  les pouvoirs de chaque rang restent à proposer. Proposition : choisir la conseillée est
  un pouvoir du chef et des vice-chefs ; tant que les rangs ne sont pas construits, l'Officier
  la choisit, comme aujourd'hui. À confirmer avec la proposition des rangs et le propriétaire
  (question 4). _Mise à jour du 02/12/2026 (ADR 0040, section 6)_ : décidé, le chef et ses
  vice-chefs choisissent la conseillée ; les rangs restent à proposer.
- **Personne ne choisit** (pas de chef, ou chef absent) : la conseillée passe d'elle-même à la
  recherche ouverte la moins avancée, dans un ordre fixe, comme aujourd'hui. L'arbre n'est
  jamais à l'arrêt.

### La maturation : les durées

Quand les points d'un niveau sont réunis, ce niveau **mûrit** pendant un temps, puis il
compte. Pendant la maturation, la recherche ne reçoit plus de dons ; la conseillée passe
d'elle-même à une autre recherche, et l'écran montre l'heure où le niveau comptera. Les durées
grandissent avec le niveau (voir 6). Elles ralentissent les bancs très actifs sans jamais
fermer une porte à une date fixe.

### Un arbre commun

Aujourd'hui, chaque partie garde sa propre copie des technologies et de la recommandée : un
Officier qui change la recommandée ne la change que pour lui. Avec un choix fait par le chef
et des durées, l'arbre doit être **le même pour tous les humains du banc**.

Proposition, pour `backend-senior` : le serveur garde l'arbre de chaque bannière, par monde
et par saison (les points de chaque recherche, la conseillée, la fin de chaque maturation).
Un don devient un ordre qui écrit, d'un seul coup, dans la partie du donateur (ses
ressources, ses dons du jour, ses points et ses crédits) et dans l'arbre de sa bannière
(règles `B-01`, `B-06`). Le moteur reste pur : l'arbre arrive dans son calcul comme la foule
arrive aujourd'hui (`B-19`), et les versements des membres simulés s'y ajoutent à la lecture.
Un ADR tranchera ce point au moment du code (`C-15`) ; il dira aussi combien de temps on
garde ces lignes (`B-13`) et comment on les lit sans dépendre du nombre de joueurs (`B-14`).

## 6. Les coûts, les durées et les effets

**Mise à jour du 02/12/2026.** Avec les réponses de l'ADR 0039 (50 joueurs actifs par
alliance, jusqu'à 70), les chiffres de la première version donneraient un arbre fini vers le
jour 12. `equilibrage` les a rechiffrés : la sous-partie « Le rechiffrage du 02/12/2026 », à la
fin de cette partie, remplace les chiffres qui la précèdent là où ils diffèrent. Ceux-ci restent
pour mémoire.

Chiffres de l'agent `equilibrage` (01/12/2026), tirés d'un modèle sans hasard, au pas d'une
minute. **Les robots joueurs n'ont pas encore tourné** : les chiffres seront vérifiés avec eux
avant la mise en ligne, et notés au journal d'équilibrage. La production de briques des
derniers paliers est une estimation.

**L'intention**, à écrire comme un test des robots : un banc d'un seul humain actif finit
l'arbre le dernier jour ; un banc plein de 20 humains actifs ne le finit pas avant le jour 14 ;
il y a toujours une recherche où donner, sauf pendant la dernière maturation.

### Les seuils : inchangés

| Niveau           | 1   | 2     | 3     | 4     | 5      |
| ---------------- | --- | ----- | ----- | ----- | ------ |
| Points du niveau | 400 | 800   | 1 600 | 3 200 | 6 400  |
| Points cumulés   | 400 | 1 200 | 2 800 | 6 000 | 12 400 |

Une branche de quatre recherches : 49 600 points ; tout l'arbre : 198 400. Garder les seuils
d'aujourd'hui (400, puis le double) ne retire aucun niveau à une alliance ; les niveaux 1
tombent vite, le niveau 5 reste un vrai but.

### Le don

| Réglage                        | Aujourd'hui                 | Proposé                                                     |
| ------------------------------ | --------------------------- | ----------------------------------------------------------- |
| Prix au palier 9               | 100 sucre + 60 briques      | le même                                                     |
| Prix selon le palier du joueur | fixe                        | ×1,6 par palier au-dessus du 9 (la pente des améliorations) |
| Prix aux paliers 10 / 11 / 12  | 100 + 60                    | 160 + 96 ; 256 + 153 ; 409 + 245                            |
| Protéines                      | aucune                      | aucune : elles restent la ressource du combat               |
| Points                         | 40, ou 60 sur la conseillée | les mêmes, quel que soit le palier                          |
| Dons par jour                  | 20                          | 20, jusqu'à 30 avec Dons généreux                           |
| Don ×5                         | non                         | oui : 5 fois le prix, 5 dons du jour, aucun bonus           |

- Aujourd'hui, le prix fixe ne coûte presque plus rien après le jour 13. Un prix qui suit le
  palier refait du don un vrai choix. Un joueur en retard paie moins et rapporte autant de
  points : il reste utile au banc.
- Le don ×5 se joue don par don : ceux qui tomberaient sur une recherche en maturation ou au
  niveau 5 ne sont ni payés ni comptés. (Remplacé : un lot est tout ou rien, ADR 0203.) Le surplus d'un don qui termine un niveau va à la
  conseillée suivante.
- Ce que coûtent les dons d'une journée, en temps de production de sucre : 8,5 minutes au
  jour 9 ; 6 minutes du jour 13 au jour 16 ; 15 minutes du jour 17 au jour 20 (30 dons) ;
  24 minutes de sucre et environ 35 minutes de briques à partir du jour 21.

### Les membres simulés : un rythme fixe par bannière

Aujourd'hui, chaque membre simulé verse 50 points par jour, environ 4 150 par bannière ; le
nombre de membres d'une bannière, tiré à l'ouverture du monde, change sa vitesse de ±20 %.
Proposé : **10 000 points par jour et par bannière**, le même pour toutes (nouveau réglage
`bannerPointsPerDay`).

Jour de saison où chaque branche est finie (« 20,6 » : jour 20 vers 14 h ; la saison finit à
28,0). Les trois premières branches finissent dans un ordre propre à chaque bannière ; la
Symbiose finit toujours la dernière.

| Banc                             | Symbiose ouverte | 1re branche | 2e   | 3e   | Arbre fini             | Les 9 technologies d'aujourd'hui |
| -------------------------------- | ---------------- | ----------- | ---- | ---- | ---------------------- | -------------------------------- |
| Bannière sans humain             | 11,1             | 22,2        | 24,7 | 27,3 | non (niveau 78 sur 81) | non finies                       |
| 1 humain                         | 10,9             | 20,6        | 22,8 | 25,0 | **27,2**               | non finies (44 sur 46)           |
| 5 humains                        | 10,3             | 17,0        | 18,4 | 19,8 | **21,1**               | 20,0                             |
| 10 humains                       | 9,9              | 14,9        | 15,9 | 16,8 | **17,8**               | 15,9                             |
| 20 humains                       | 9,7              | 13,1        | 13,7 | 14,3 | **14,9**               | 13,0                             |
| 20 humains, actifs 3 jours sur 5 | 9,9              | 14,4        | 15,2 | 16,1 | 16,9                   |                                  |
| 30 humains (Banc élargi au bout) | 9,5              | 12,3        | 12,7 | 13,1 | 13,5                   |                                  |

Un humain « actif » fait ses 20 dons par jour. Seul, avec 15 dons par jour, il finit au
jour 27,8 ; avec 10, il ne finit pas.

### Les maturations

| Niveau     | 1      | 2   | 3   | 4    | 5    |
| ---------- | ------ | --- | --- | ---- | ---- |
| Maturation | aucune | 1 h | 4 h | 12 h | 24 h |

Les recherches mûrissent chacune de leur côté, en même temps : la maturation ne retarde la
fin de l'arbre que d'environ un jour. Elle empêche de finir l'arbre en moins de deux jours,
même avec des dons sans fin. Le niveau 1 compte tout de suite : le premier don se voit.

### Les sept recherches nouvelles, et l'ouverture de la Symbiose

| Recherche                   | Effet par niveau                                           | Au niveau 5                      |
| --------------------------- | ---------------------------------------------------------- | -------------------------------- |
| Récolte en banc `gathering` | récolte dans les gisements +4 % (`gather`)                 | +20 %                            |
| Couvée commune `breeding`   | durée de formation des troupes −3 % (`trainTime`)          | −15 %                            |
| Soins mutuels `mending`     | troupes perdues −3 % (`losses`), sans tirage               | −15 % ; le plancher de 2 % reste |
| Banc élargi `benchPlaces`   | +2 places d'espèces humaines                               | 20 → 30 places                   |
| Dons généreux `donations`   | +2 dons par jour                                           | 20 → 30 dons                     |
| Entraide vive `helping`     | l'aide des alliés retire 2 points de plus du temps restant | 20 % → 30 %                      |
| Bourse du banc `credits`    | +5 % de crédits d'alliance gagnés                          | +25 %                            |

- **La Symbiose s'ouvre au niveau d'alliance 25** : environ deux jours après l'ouverture des
  alliances pour un banc d'un humain (jour 10,9), dès le jour 9,7 pour un banc plein. On
  apprend à donner avant qu'une branche nouvelle n'arrive.
- Bourse du banc s'arrête à +25 % : plus haut, le « chantier terminé sur-le-champ » de la
  boutique (1 600 crédits) deviendrait trop fréquent.
- Première version, remplacée : le recrutement d'office s'arrêtait à 20 humains, même quand
  Banc élargi avait ouvert plus de places (`benchBanner` remplit d'abord le banc qui compte déjà
  le plus d'humains). Depuis l'ADR 0040 (section 7), le placement remplit l'alliance la moins
  remplie jusqu'à 50, et Banc élargi donne +4 places par niveau, de 50 à 70 (rechiffrage
  ci-dessous).

### Le cadeau du jour : la table s'allonge, rien ne baisse

Avec seize recherches, le niveau d'alliance va de 1 à 81 (1 à 46 aujourd'hui).

| Niveau d'alliance              | 1      | 5      | 12       | 25    | **40**    | **55**    | **70**    |
| ------------------------------ | ------ | ------ | -------- | ----- | --------- | --------- | --------- |
| Cadeau                         | 100 %  | 150 %  | 220 %    | 300 % | **350 %** | **400 %** | **450 %** |
| Atteint par un banc d'1 humain | jour 9 | jour 9 | vers 9,5 | 10,9  | 12,1      | vers 15   | 21,1      |

Avec la table d'aujourd'hui, le cadeau est au plus haut dès le jour 11 : la fin de saison n'a
plus de but. Les crans 5, 12 et 25 ne changent pas. À mesurer : faire suivre aussi le palier
au cadeau (80 sucre ne valent plus grand-chose au palier 12).

### Les risques

| Risque                                            | Ce que dit le modèle                                         | Parade                                                                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Un banc plein et très actif finit tout trop tôt   | 20 humains : jour 14,9 ; 30 : jour 13,5 ; jamais en 2 jours  | Le mesurer ; si c'est trop tôt, relever la pente des seuils. Pas de prix qui monte avec la taille du banc : un membre inactif pénaliserait les autres. |
| La taille de la bannière, tirée au hasard, décide | ±20 % de membres simulés : fini au jour 24,6, ou pas du tout | Rythme fixe par bannière                                                                                                                               |
| Le don d'un humain seul pèse peu                  | 11 % du rythme du banc                                       | Lui montrer sa part ; crédits et rang d'Officier restent ses récompenses                                                                               |
| Banc élargi rassemble tous les humains            | le recrutement d'office remplit le banc le plus garni        | Recrutement d'office plafonné à 20 ; remplacé : placement dans la moins remplie jusqu'à 50 (ADR 0040)                                                  |
| Plus de places et plus de dons s'entraînent       | un gain de 0,5 à 1 jour                                      | À surveiller                                                                                                                                           |

### Le rechiffrage du 02/12/2026

Chiffres de l'agent `equilibrage` (02/12/2026), avec le même modèle sans hasard. **Les robots
joueurs n'ont pas tourné** : chacun joue une partie seul, et l'arbre commun n'existe pas
encore ; ils ne peuvent pas mesurer une alliance de 50. Un humain « actif » fait tous ses dons
du jour, sur la recherche conseillée (60 points chacun).

**L'intention**, à écrire comme un test des robots :

- 50 humains actifs : arbre fini entre les jours 23 et 26 ;
- une alliance qui monte à 70 places : arbre fini avant celle de 50, mais pas avant le jour 20 ;
- 50 humains actifs 3 jours sur 5 : entre les niveaux 70 et 79 au jour 27 ;
- 10 humains actifs : Symbiose ouverte avant le jour 16 ;
- jamais plus de 24 h sans recherche où donner.

**Les réglages.** Un seul chiffre change pour le rythme : le seuil du niveau 1.

| Réglage                                    | 01/12/2026                        | 02/12/2026                                 |
| ------------------------------------------ | --------------------------------- | ------------------------------------------ |
| Seuils des niveaux 1 à 5                   | 400 / 800 / 1 600 / 3 200 / 6 400 | 2 500 / 5 000 / 10 000 / 20 000 / 40 000   |
| Points pour une recherche, puis l'arbre    | 12 400, puis 198 400              | 77 500, puis 1 240 000                     |
| Membres simulés (`bannerPointsPerDay`)     | 10 000                            | 10 000, gardé                              |
| Dons par jour, points par don, prix du don | voir plus haut                    | gardés                                     |
| Maturations ; Symbiose au niveau 25        | voir plus haut                    | gardées                                    |
| Places d'une alliance (`benchHumans`)      | 20, puis +2 par niveau (30)       | 50, puis +4 par niveau de Banc élargi (70) |

- Les seuils gardent leur pente (le double à chaque niveau) : chacun vaut 6,25 fois l'ancien.
  Au passage, les points déjà versés sont multipliés par 25/4 : chaque niveau et chaque barre
  restent au même endroit, rien ne recule (travail de `backend-senior`).
- Garder les seuils et baisser les points d'un don donnerait le même rythme ; ce n'est pas
  conseillé : il faudrait séparer les points de l'arbre des crédits et des points de
  contribution, et un don de 9 points paraîtrait ridicule.
- Le rythme des membres simulés n'est pas baissé : dans une alliance pleine, ils ne font que
  11 % des points ; le baisser pénaliserait surtout les petites alliances.
- Banc élargi : 50 places au départ, +4 par niveau. L'autre lecture (20 au départ, +10 par
  niveau) laisserait 300 joueurs sans alliance au jour 9 dans un monde de 500 actifs.

**Les jours** (« 24,1 » : jour 24 vers 2 h ; la saison finit à 28,0). Dernière colonne : le
niveau d'alliance au jour 27, sur 81.

| Alliance                                    | Symbiose ouverte | 1re branche | 2e   | 3e   | Arbre fini | Niveau au jour 27 |
| ------------------------------------------- | ---------------- | ----------- | ---- | ---- | ---------- | ----------------- |
| 10 humains actifs                           | 14,4             | —           | —    | —    | non        | 57                |
| 25 humains actifs                           | 12,0             | 26,1        | —    | —    | non        | 71                |
| 50 humains actifs                           | 10,9             | 19,0        | 20,7 | 22,4 | **24,1**   | 81                |
| Places portées à 70 par Banc élargi         | 10,9             | 17,8        | 19,1 | 20,5 | **21,8**   | 81                |
| 50 humains actifs 3 jours sur 5             | 11,7             | 23,9        | 26,6 | —    | non        | 75                |
| 50 au jour 9, plus que 30 actifs au jour 27 | 10,9             | 20,0        | 22,1 | 24,4 | **26,8**   | 81                |
| Petit monde : 30 humains, 1 alliance        | 11,7             | 23,9        | 26,6 | —    | non        | 75                |
| Alliance sans humain (repère)               | 20,7             | —           | —    | —    | non        | 37                |

La ligne « Petit monde : 30 humains, 1 alliance » décrit un cas que l'ADR 0040 (section 3)
exclut désormais : un monde a au moins deux alliances. Elle reste pour mémoire.

Avec les chiffres du 01/12/2026, l'alliance de 50 humains actifs aurait fini au jour 12,3.
Une alliance qui vise 70 places n'y arrive qu'au jour 20,8. Les variantes, pour 50 humains
actifs : 15 dons par jour, fini au jour 27,1 ; sans Dons généreux, 27,7 ; sans maturation,
23,0 ; des dons hors de la conseillée (50 points en moyenne), 26,6.

**Le cadeau du jour et la Bourse du banc** ne changent pas : une alliance de 50 humains actifs
atteint les crans 40, 55 et 70 aux jours 12,0, 14,6 et 19,5, presque le calendrier d'un banc
d'un humain dans la première version.

**Un levier, si les petites alliances trouvent l'arbre trop dur** (règle nouvelle, décrite,
pas conseillée avant d'avoir des mesures) : chaque place sous 50 sans humain actif ce jour-là
rapporterait 600 points par jour. Une alliance de 10 humains actifs finirait au niveau 72 au
lieu de 57 ; celle de 50 ne change pas. Elle compte les absents du jour, pas les places vides :
elle ne pousse pas à exclure un joueur qui dort.

**Les risques nouveaux.**

| Risque                                                                                                         | Parade proposée                                                                                                       |
| -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Un petit monde n'a qu'une alliance : plus d'ennemi, Conquête ne sert à rien                                    | Toujours au moins deux alliances, complétées par des alliances de bots (décidé, ADR 0040, section 3)                  |
| L'arrondi : 60 joueurs actifs pour une alliance de 50                                                          | Arrondir au-dessus : 60 joueurs actifs font deux alliances                                                            |
| Le placement remplit jusqu'à 70 : les alliances les plus avancées absorbent les nouveaux, les autres se vident | Placer dans l'alliance la moins remplie, jusqu'à 50 ; les places 51 à 70 par choix (décidé, ADR 0040, section 7)      |
| Des alliances très inégales                                                                                    | Le mesurer : l'écart est de quelques pour cent de bonus                                                               |
| Des membres qui ne jouent plus gardent une place                                                               | Ils restent ; le chef décide, avec un panneau de gestion (ADR 0040, section 2), à concevoir avec les rangs (ADR 0037) |
| Environ 1 500 dons par jour dans le même arbre                                                                 | Des additions sûres côté serveur (`backend-senior`)                                                                   |

À mesurer en plus (partie 12), en totaux : nombre d'alliances par monde ; humains par
alliance (le moins, le plus) ; humains dans les places 51 à 70 ; joueurs sans alliance et
depuis combien de temps ; niveau de la première et de la dernière alliance aux jours 13, 18,
23 et 27 ; humains actifs par alliance, jour après jour ; changements d'alliance.

## 7. Le déblocage progressif (règle n° 1)

- **Avant le palier 9**, l'alliance n'existe pas à l'écran, ni l'arbre. Les ordres de don et
  de choix sont refusés (`B-23`, `F-03`), comme aujourd'hui.
- **À l'ouverture des alliances**, la Planche de l'arbre montre le tronc et **les trois
  racines** : Réseau nutritif, Meute, Membrane commune. C'est tout. Un joueur qui découvre
  l'alliance voit trois choix, pas seize.
- **Une recherche apparaît quand elle s'ouvre.** Juste au-dessus des recherches ouvertes, la
  planche montre **un seul cran à venir** : la silhouette de la prochaine recherche, avec ce
  qui l'ouvre (« S'ouvre quand Réseau nutritif atteint le niveau 2 ») et un bouton qui mène à
  la mère. Rien au-delà de ce cran n'est dessiné. Un refus dit toujours le chemin.
- **La branche Symbiose** apparaît en silhouette quand l'alliance approche de son niveau
  d'ouverture, puis s'ouvre à ce niveau.
- **Une recherche liée à une mécanique que le joueur n'a pas encore** (aujourd'hui aucune des
  seize : toutes touchent des mécaniques ouvertes au palier 9 ou avant) resterait invisible pour lui ;
  l'effet de l'alliance ne s'applique qu'à ce qu'il possède. Cette règle sert pour les
  recherches greffées plus tard.
- **Aucune date ne bloque.** Les recherches s'ouvrent par les niveaux des mères, jamais par le
  jour de saison. Ce sont les coûts et les maturations qui ralentissent.

## 8. Les écrans

À faire avec `interface-senior`, selon la charte Atlas (`docs/identite/charte.md`) et le cahier
`F`. Téléphone d'abord (375 px).

### Les menus de l'alliance

La fiche d'alliance d'aujourd'hui empile une dizaine de rubriques. Proposition : la couper en
**onglets** (composant « Onglets » de la charte), qui forment « les menus de l'alliance » :

1. **Banc** — niveau, membres, votre rang, cadeau du jour, entraide, les humains du banc ;
2. **Arbre** — la Planche de l'arbre, l'espace dédié aux dons ;
3. **Boutique** — les crédits et ce qu'ils achètent ;
4. **Bannières** — les bannières du monde (au moins deux, ADR 0040), changer ou rejoindre ;
5. puis la politique (chef, guerres, discussion) et ce que les rangs d'alliance ajouteront
   (ADR 0037).

Un onglet n'existe que si sa mécanique est débloquée.

### La page de l'arbre

- **En tête**, une page d'atlas qui commence par son contenu, sans « Planche » ni titre écrit
  (ADR 0128 : le titre « L'arbre de l'alliance » n'est que lu à voix haute) : le niveau de
  l'alliance, et trois compteurs : dons aujourd'hui (« 3 / 20 »), la conseillée, vos crédits.
- **L'arbre**, gravé à l'encre sur le papier : le tronc en bas, les branches qui montent. Au
  téléphone, les quatre branches sont quatre onglets plus petits (un pictogramme qui dit le
  rôle : un épi pour Croissance, une mâchoire pour Conquête, une membrane pour Rempart, deux
  cellules jointes pour Symbiose), et la branche choisie se lit de bas en haut. Sur un grand
  écran, les quatre branches tiennent côte à côte.
- **Chaque recherche** est un médaillon de 48 px, cerné d'encre, avec un pictogramme qui dit
  ce qu'elle fait (pas un symbole savant). **Son niveau se lit d'un coup d'œil** : une
  étiquette de papier accrochée en bas (« Niv. 2 »). Une barre fine montre les points réunis.
  La conseillée porte une marque en gomme-gutte ; une recherche en maturation, un petit
  sablier et l'heure où elle comptera.
- **Toucher une recherche** ouvre sa fiche : ce qu'elle fait maintenant et au niveau suivant
  (« Production +4 % → +6 % »), les points qui manquent, le prix d'un don, les boutons
  « Donner » (bouton principal) et « Donner ×5 », et, pour qui en a le droit, « Conseiller
  cette recherche ».
- **Un bouton éteint dit toujours ce qui manque** : « Il vous manque 40 sucre », « Plus de dons
  aujourd'hui : ils reviennent à minuit », « En maturation : compte dans 3 h ».
- **Un niveau gagné** : le médaillon s'encre en vert-de-gris un court instant, sans halo ni
  rebond (charte, partie 8), et une ligne (`tree.levelGained`) s'inscrit au journal. Si le joueur
  a demandé moins d'animations, rien ne bouge.

## 9. Les textes, en français et en anglais

Textes nouveaux proposés ; ils iront dans `packages/data/src/i18n/fr/alliance.ts` et son pendant
anglais. Les textes existants des neuf technologies gardent leurs clés et leurs mots.

| Clé proposée                     | Français                                                                            | English                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `alliance.tab.bench`             | Banc                                                                                | Bench                                                                |
| `alliance.tab.tree`              | Arbre                                                                               | Tree                                                                 |
| `alliance.tab.shop`              | Boutique                                                                            | Shop                                                                 |
| `alliance.tab.banners`           | Bannières                                                                           | Banners                                                              |
| `tree.title`                     | L'arbre de l'alliance                                                               | The alliance tree                                                    |
| `tree.text`                      | Vos dons font pousser l'arbre. Chaque niveau gagné sert à tous les membres.         | Your donations grow the tree. Every level gained helps every member. |
| `tree.donationsToday`            | Dons aujourd'hui : {done} / {max}                                                   | Donations today: {done} / {max}                                      |
| `tree.advised`                   | Conseillée                                                                          | Advised                                                              |
| `tree.advisedText`               | Un don à la recherche conseillée rapporte {n} points au lieu de {m}.                | A donation to the advised research gives {n} points instead of {m}.  |
| `tree.advise`                    | Conseiller cette recherche                                                          | Advise this research                                                 |
| `tree.donate`                    | Donner                                                                              | Donate                                                               |
| `tree.donateFive`                | Donner ×5                                                                           | Donate ×5                                                            |
| `tree.now`                       | Maintenant : {effect}                                                               | Now: {effect}                                                        |
| `tree.next`                      | Niveau suivant : {effect}                                                           | Next level: {effect}                                                 |
| `tree.missingPoints`             | Encore {n} points                                                                   | {n} more points                                                      |
| `tree.maturing`                  | En maturation : compte dans {t}                                                     | Maturing: counts in {t}                                              |
| `tree.opensWhen`                 | S'ouvre quand {research} atteint le niveau {n}                                      | Opens when {research} reaches level {n}                              |
| `tree.opensAtLevel`              | S'ouvre quand l'alliance atteint le niveau {n}                                      | Opens when the alliance reaches level {n}                            |
| `tree.goToParent`                | Voir {research}                                                                     | See {research}                                                       |
| `tree.maxLevel`                  | Niveau maximum atteint                                                              | Maximum level reached                                                |
| `tree.noDonationsLeft`           | Plus de dons aujourd'hui : ils reviennent à minuit                                  | No donations left today: they come back at midnight                  |
| `tree.missingResource`           | Il vous manque {n} {resource}                                                       | You need {n} more {resource}                                         |
| `tree.levelGained`               | {research} passe au niveau {n}.                                                     | {research} reaches level {n}.                                        |
| `alliance.branch.symbiosis`      | Symbiose                                                                            | Symbiosis                                                            |
| `alliance.tech.gathering.name`   | Récolte en banc                                                                     | Shoal harvest                                                        |
| `alliance.tech.breeding.name`    | Couvée commune                                                                      | Shared brood                                                         |
| `alliance.tech.mending.name`     | Soins mutuels                                                                       | Mutual mending                                                       |
| `alliance.tech.benchPlaces.name` | Banc élargi                                                                         | Wider bench                                                          |
| `alliance.tech.donations.name`   | Dons généreux                                                                       | Generous giving                                                      |
| `alliance.tech.helping.name`     | Entraide vive                                                                       | Lively help                                                          |
| `alliance.tech.credits.name`     | Bourse du banc                                                                      | Bench purse                                                          |
| `bench.full`                     | Cette alliance est pleine ({n} espèces humaines). Voici celles qui ont de la place. | This alliance is full ({n} human species). Here are those with room. |
| `bench.places`                   | Places : {n} / {max}                                                                | Places: {n} / {max}                                                  |

En mots simples et en termes savants (lexique) : « Symbiose » s'explique par « vivre ensemble,
chacun y gagne » ; « maturation » par « le temps que le niveau prenne ».

La « recommandée » d'aujourd'hui (`label.recommended`, `action.recommend`) devient la
« conseillée » : un mot plus doux pour un choix qui guide sans obliger. À confirmer
(question 1).

## 10. De l'ancien état au nouveau

Rien de ce qu'une alliance a gagné n'est perdu.

1. **Les neuf technologies gardent leurs identifiants**, leurs noms, leurs effets et leurs cinq
   niveaux. Les points déjà versés sont multipliés par 25/4, comme les seuils (rechiffrage du
   02/12/2026, partie 6) : chaque niveau et chaque barre restent au même endroit.
2. **Les sept recherches nouvelles commencent à zéro.**
3. **Une technologie déjà montée dont la mère est plus basse** (aujourd'hui tout est ouvert dès
   le début) **reste ouverte et garde ses niveaux** : l'ordre de l'arbre vaut pour ce qui
   s'ouvre après, jamais pour reprendre ce qui est acquis.
4. **La recommandée devient la conseillée**, sans changer de recherche.
5. **Points de contribution, crédits, rang d'Officier** : inchangés.
6. **La sauvegarde change de version** (`B-20`, tâche R-08) : un ancien état se relit, avec les
   sept recherches nouvelles à zéro et aucune maturation en cours : les niveaux déjà atteints
   ne repassent pas par la maturation. Un test relit un état d'avant (`C-16`).
7. **Les nouveaux réglages ne font qu'avancer** (partie 6) : les seuils sont multipliés par
   6,25 et les points déjà versés par 25/4, donc aucun niveau ne recule ; le rythme plus fort
   des membres simulés fait seulement avancer ; le nouveau prix du don ne vaut que pour les dons
   à venir ; les crans du cadeau du jour ne baissent pas.
8. **Le passage à l'arbre commun** (partie 5) : à la mise en ligne, l'arbre de chaque bannière
   sur le serveur part de ce que la partie du membre le plus avancé de cette bannière garde,
   pour que personne ne recule. Le détail est à l'ADR du serveur.
9. **Au mieux, à une ouverture de saison.** Aucun joueur réel n'est encore là ; si la mise en
   ligne tombe en pleine saison de test, les étapes 1 à 8 suffisent.
10. **Chaque saison, l'arbre repart de zéro**, comme tout le reste de la partie.

## 11. Les questions au propriétaire

En français simple, une idée par question.

**Réponses du 02/12/2026 (ADR 0038).** Gardés : les noms (question 1), les maturations
(question 5) et les quatre recherches de la Symbiose (question 8). « tous les chefs »
choisissent la conseillée (question 4). À confirmer : 50 places au plus par alliance au lieu
de 30 (question 2) ; 10 alliances par monde au lieu de 6 (question 3) ; des alliances ouvertes
plus tôt que le jour 9 (question 7). Sans réponse : la question 6. La liste à jour de ce qui
reste à lui demander est dans l'ADR 0038 ; elle remplace les questions ci-dessous.

**Suite du 02/12/2026 (ADR 0039).** Décidé : 50 places par alliance, jusqu'à 70 avec les
recherches ; le placement automatique remplit chaque alliance de joueurs actifs, sans
s'arrêter à 20 ; le nombre d'alliances suit le nombre de joueurs actifs (10 pour 500, 6 pour 300) ; le prix du don monte avec la progression (question 6). À confirmer : les alliances
restent au jour 9. La liste à jour est dans l'ADR 0039 ; elle remplace celle de l'ADR 0038.

**Fin du 02/12/2026 (ADR 0040).** Confirmé : 50 places, jusqu'à 70 avec les recherches ; les
alliances restent au jour 9 ; le chef et ses vice-chefs choisissent la conseillée ; l'arbre
fini vers le jour 24 pour une alliance pleine et active. Décidé : une alliance pleine refuse les
nouveaux (question 3) ; elle fait de la place par Banc élargi ou en retirant un membre ; un
joueur inactif reste dans son alliance, le chef décide, avec un panneau de gestion ; au moins
deux alliances par monde, complétées par des alliances de bots ; le placement remplit la moins
remplie jusqu'à 50. La liste à jour est dans l'ADR 0040 ; elle remplace celle de l'ADR 0039.

**Suite du 02/12/2026 (ADR 0041).** Décidé : un joueur est « actif » s'il est venu dans les
3 derniers jours ; un joueur sans alliance qui revient est placé s'il reprogresse ; un monde
compte toujours 500 organismes, les bots complètent les joueurs ; un joueur qui arrive
efface un bot sans prendre sa puissance ; un joueur qui part n'est pas remplacé. À confirmer :
le nombre d'alliances fixé au jour 9 (« on reste à 9 ») ; 10 alliances de 50 organismes par
monde, joueurs et bots mêlés : celles des joueurs au prorata, complétées par des bots, et des
alliances de bots seulement. La liste à jour est dans l'ADR 0041 ; elle
remplace celle de l'ADR 0040.

**Suite du 02/12/2026 (ADR 0046).** Décidé : on essaie 10 alliances de 50 organismes par
monde, joueurs et bots mêlés, et on regarde comment elles se remplissent ; vers 5 000 joueurs,
la règle sera revue. Des membres peuvent créer une alliance, « ça reste leur choix ». Un
nouveau joueur n'a pas d'alliance tant qu'il n'est pas prêt ; ensuite, il entre dans une
alliance qui a une place, en postulant par exemple ; les places 51 à 70 se prennent en
postulant. Un joueur qui revient sans alliance postule lui-même : le jeu ne le place plus. La
liste à jour est dans l'ADR 0046 ; elle remplace celle de l'ADR 0041.

**Suite du 03/12/2026 (ADR 0047).** Décidé : le jeu place tout seul chaque joueur dans sa
première alliance, « placé autotmatiquement uqand meme », même s'il n'est prêt qu'après le
jour 9 ; « prêt », c'est le palier 9. Le chef et ses vice-chefs acceptent ou refusent qui
postule. « des joueurs isolés peuvent se créer une alliance » ; une alliance créée par un
joueur « ne recoit pas de bots ». Ouvert : ce que sont les « joueurs isolés », et si une
telle alliance s'ajoute aux 10 alliances du monde ou prend la place d'une alliance de bots.
La liste à jour est dans l'ADR 0047 ; elle remplace celle de l'ADR 0046.

**Suite du 03/12/2026 (ADR 0048).** Décidé : les joueurs isolés sont les joueurs sans
alliance ; un joueur peut créer une alliance seul, pour « une demi journée d'économies de
production » ; « il peut y en avoir beaucoup des alliances » ; quand toutes les alliances de
joueurs ont 50 joueurs, le joueur suivant, prêt pour sa première alliance, va dans une alliance
de bots, qui devient une alliance de joueurs ; un joueur qui ne vient plus garde sa place, aucun
bot ne la reprend. À confirmer : le prix (12 heures de production de sucre et de briques), le
moment où l'on peut créer, et qu'une alliance créée s'ajoute aux 10, sans nombre maximum. La
liste à jour est dans l'ADR 0048 ; elle remplace celle de l'ADR 0047.

**Suite du 03/12/2026 (ADR 0049).** Décidé : créer une alliance coûte ce que la cellule
produit en 12 heures, en sucre et en briques, « pas de prot » ; on peut en créer une dès qu'on
est sans alliance ; une alliance créée vient en plus des 10 alliances du monde, sans remplacer
une alliance de bots, et leur nombre n'a pas de maximum. À confirmer : le placement d'office
ne regarde que les 10 alliances du monde, une alliance créée ne reçoit que ceux qui postulent,
et elle disparaît quand son dernier membre la quitte. La liste à jour est dans l'ADR 0049 ;
elle remplace celle de l'ADR 0048. Reste aussi la proposition des rangs d'alliance et de leurs
pouvoirs (ADR 0037, section 2).

**Suite du 03/12/2026 (ADR 0050).** Confirmé : le jeu ne place d'office les joueurs que dans
les 10 alliances du monde ; on entre dans une alliance créée en postulant, si son chef ou ses
vice-chefs acceptent ; une alliance créée disparaît quand son dernier membre la quitte. Il ne
reste plus de point à confirmer sur les places, le placement et la création d'une alliance.
Reste la proposition des rangs d'alliance et de leurs pouvoirs (ADR 0037, section 2).

1. **Les noms.** L'espace s'appelle « L'arbre de l'alliance », la quatrième branche
   « Symbiose », et la recherche choisie par l'alliance « la conseillée » (aujourd'hui « la
   recommandée »). Ça vous va ?
2. **Plus de membres.** La recherche « Banc élargi » fait passer une alliance de 20 à 30
   espèces humaines au plus. Le jeu continue de placer tout seul 20 joueurs au plus par
   alliance ; les 10 places de plus sont pour ceux qui choisissent d'y entrer. Ça vous va ?
3. **Une alliance pleine.** Aujourd'hui, on peut toujours rejoindre une alliance en la
   choisissant, même si elle compte déjà 20 humains. Voulez-vous qu'une alliance pleine
   refuse tout nouveau membre ? Et si les six alliances d'un monde sont pleines
   (6 × 30 = 180 places pour 500 joueurs), que fait le joueur suivant : il attend sans
   alliance, ou d'autres alliances s'ouvrent ?
4. **Qui choisit la recherche conseillée ?** Le chef seul, ou le chef et ses vice-chefs ?
5. **Les durées.** Un niveau rempli « mûrit » avant de compter : tout de suite au niveau 1,
   puis 1 h, 4 h, 12 h et un jour au niveau 5. D'accord, ou préférez-vous qu'un niveau compte
   tout de suite ?
6. **Ce qu'on donne.** Un don se paie en sucre et en briques, plus cher quand votre cellule
   grandit, et rapporte toujours autant de points. Voulez-vous plutôt que le joueur choisisse
   quelle ressource il donne, et combien ?
7. **Le rythme.** Seul humain de votre alliance, vous finissez l'arbre le dernier jour ; à 20
   qui donnent chaque jour, vers le jour 15. Ce rythme vous va-t-il ?
8. **Les quatre recherches de la Symbiose** : plus de membres, plus de dons par jour, une aide
   plus forte sur les chantiers, plus de crédits. Voulez-vous en ajouter ou en changer une ?

## 12. Mesures

Règle `C-17`, des totaux seulement, rien de personnel, branchés sur les statistiques du
serveur, par saison et par taille d'alliance (1 humain, 2 à 10, 11 à 25, 26 à 50, plus de 50 ;
tailles revues le 02/12/2026 avec l'ADR 0039) :

- dons par jour, part des dons du jour utilisée, dons ×5, part des dons faits sur la
  conseillée ; ressources données, par palier ;
- joueurs qui ont donné au moins une fois, par palier ;
- jour d'ouverture de la Symbiose, jour où chaque branche est finie, niveau d'alliance aux
  jours 13, 18, 23 et 27 ;
- points des humains comparés à ceux des membres simulés ;
- heures sans aucune recherche où donner ;
- refus de don, par raison (plus de dons, ressources, maturation, niveau 5) ; changements de
  conseillée ;
- crédits gagnés, et crédits dépensés par article ;
- humains dans les places 51 à 70, alliances pleines, joueurs refusés faute de place ;
- demandes d'entrée envoyées, acceptées et refusées ; alliances créées par des joueurs, et
  leur nombre de membres ; alliances de bots devenues alliances de joueurs ; comment les
  10 alliances se remplissent, joueurs et bots (ADR 0046 à 0050) ;
- et les mesures ajoutées par « Le rechiffrage du 02/12/2026 » (partie 6).

## 13. Ce qu'il faudra construire

Une fois les réponses reçues, en tâches courtes. Les places, le placement automatique et le
nombre d'alliances suivent les ADR 0039, 0040, 0041 et 0046 à 0050, et « Le rechiffrage du
02/12/2026 » (partie 6).

1. `data` : les seize recherches, les mères, les seuils, les durées, le don, les textes FR/EN
   (`equilibrage`, `backend-senior`).
2. `core` : l'ouverture des recherches (par la mère, et la Symbiose par le niveau d'alliance), la
   maturation (elle compte aussi dans `bannerProgress` et `allianceDue`), le prix du don selon le
   palier, le don ×5, la conseillée, le rythme fixe par bannière, les seuils rechiffrés, 50 places
   et Banc élargi jusqu'à 70, le placement automatique de joueurs actifs dans la moins remplie
   jusqu'à 50 (au jour 9, puis chaque joueur qui atteint le palier 9 plus tard, pour sa première
   alliance : ADR 0042, section 1, et ADR 0047 ; quand les alliances de joueurs ont 50 joueurs,
   une alliance de bots devient alliance de joueurs, ADR 0048), la demande d'entrée (postuler ; le
   chef et ses vice-chefs acceptent), la création d'une alliance par un joueur sans alliance, seul
   s'il veut, pour 12 heures de sa production de sucre et de briques, sans protéines, sans bots,
   en plus des 10 et sans nombre maximum (ADR 0047 à 0049), où l'on entre en postulant, et qui
   disparaît avec son dernier membre (ADR 0050 ; le placement d'office ne regarde que les 10
   alliances du monde), 10 alliances de 50 organismes par monde, joueurs et bots mêlés (celles
   des joueurs au prorata des joueurs actifs, venus dans les 3 derniers jours, deux au moins,
   complétées par des bots ; les autres seulement de bots ; à l'essai, ADR 0046), les effets
   de la Symbiose, le cadeau prolongé, la relecture des anciens états (`backend-senior`).
3. `server` : l'arbre commun par bannière, l'ordre de don, la limite de places (une alliance
   pleine refuse les nouveaux), les demandes d'entrée, l'ordre de création d'une alliance,
   avec son ADR (`backend-senior`).
4. `client` : les onglets de l'alliance et la Planche de l'arbre (`interface-senior`).
5. `bots` : les robots joueurs donnent et conseillent ; une mesure avant et après au journal
   d'équilibrage (`equilibrage`).
6. Les mesures de la partie 12.
