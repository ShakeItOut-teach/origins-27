# ADR 0187 — La photo de profil : la cellule habitée

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce
qui est marqué « lecture » ou « choix de Claude ». Branche `amis-et-photo`. Conception complète :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Construit et complète l'**ADR 0115** (décisions 2 et 3 : le contour et l'icône de l'APEX, l'icône de profil), jamais
construites. Suit l'**ADR 0111** (un monde, sa clôture) et l'**ADR 0183** (« Ma partie » se charge à son ouverture). Change ce que
les autres voient d'un joueur (règle B-18). Les onglets sont ceux de l'ADR 0186.

Changée en partie par l'ADR 0275 (30/12/2026) : une saison interrompue ne compte pas ; le titre se lit dans la planche de la dernière saison
jouée en entier.

## Contexte

Le propriétaire a écrit, le 24/12/2026 :

> « Un chantier, la personnalisation possible de la photo de profile qui sera possible de voir lorsqu'on touchera ma
> cellule depuis l'océan ou dans les classements il faut qu'on prépare la personnalisation »

Des planches lui ont été envoyées, avec cinq questions et cinq conseils :

1. « Quel portrait : A, B ou C ? » Conseil : C, « La cellule habitée ».
2. « Peut-on montrer un héros qu'on a trouvé, sans son niveau ? » Conseil : oui.
3. « Un contour « cuirasse » à gagner en repoussant 10 attaques ? » Conseil : oui.
4. « Une figure gagnée reste-t-elle à vous aux saisons suivantes ? » Conseil : oui.
5. « Toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte », sans bouton Attaquer ? » Conseil : oui.

Il a répondu, en même temps qu'à d'autres sujets :

> « Vraies moyennes, toute la page devient l'eau, oui au reste »

Les deux premiers morceaux répondent à d'autres sujets (ADR 0177, « Ses réponses »). **Lecture** : « oui au reste » accepte
les cinq conseils.

Le même soir, à la question « L'animal d'APEX pour toujours, et son contour une seule saison ? », il a répondu :

> « 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0. »

Cette réponse remplace le conseil 4.

Aujourd'hui, un joueur n'a pas de visage : l'océan montre l'une de deux bactéries (`client/src/game/cutTargets.ts:69`), le
classement rien, les Récits un troisième dessin.

## Décision

1. **Le portrait est la cellule du joueur, habitée** : sa membrane, dans sa forme et sa teinte, sert de cadre. Il choisit
   la figure, l'eau et le contour.
2. **La figure** : sa cellule ; un héros trouvé cette saison, sans niveau, ni étoiles, ni rôle ; son APEX de la
   saison juste avant.
3. **Le contour** : membrane ou cils ; « Cuirasse », en repoussant 10 attaques ; les fougères de qui a été APEX
   la saison juste avant.
   **Lecture** : dix attaques dans une même saison, de vrais joueurs comme de simulés, ce que compte déjà le jeu.
4. **L'eau** : la nuit ou l'un des six pigments. La teinte de la membrane se change toujours dans le menu du noyau.
5. **Chaque saison remet tout à zéro** : les héros trouvés, la cuirasse, et le portrait choisi. **Lecture** : la seule
   exception est celle de l'ADR 0115 ; l'APEX d'une saison porte son contour et son animal pendant la saison suivante,
   puis les perd.
6. **On le voit** sur l'icône « Ma partie », dans l'océan, les classements et la fiche d'un joueur ; puis dans les Récits et
   les rapports. Toucher un nom au classement ouvre sa fiche, avec « Voir sur la carte », sans bouton d'attaque.
7. **Trois mots de listes fermées, dans la partie**, à côté du pigment : ils repartent à zéro avec elle, sans rien de plus.
   L'ordre `choosePortrait` les change ; le moteur, chez le serveur, vérifie que c'est gagné. Dans une vitrine, un mot
   inconnu donne la cellule, jamais une erreur. Le titre d'APEX de la saison juste avant est lu dans `planches` à la
   naissance de la partie, et relu quand une partie sans titre rejoint un compte.
8. **Un organisme simulé** a sa membrane et son noyau, aussi complets.

**Choix de Claude**, en plus : ouvert dès le palier 0 ; la cuirasse, et la façon de gagner un APEX, attendent leur palier
(F-03), mais le titre déjà gagné la saison d'avant se porte et se voit dès le palier 0 (ADR 0115) ;
sans choix, on voit sa cellule, ou l'APEX de la saison passée (ADR 0115) ; un héros pas encore trouvé est noir et
très flou, une lignée d'APEX pas gagnée reste cachée.

## Contradiction tranchée

« un contour + l'icone de notre APEX pour la saison prochaine » (ADR 0115) face à « oui au reste », qui répondait à « Une figure
gagnée reste-t-elle à vous aux saisons suivantes ? ». Sa réponse 12 tranche : rien ne reste, sauf la saison suivante de
l'ADR 0115.

## Écarté

- **Une vraie photo** : il faudrait contrôler chaque image, protéger des visages, et l'eau gravée du jeu casserait.
- **Une table de portraits par compte**, avec la liste de ce qui a été gagné : utile seulement si quelque chose restait d'une
  saison à l'autre. Sa réponse 12 l'enlève, avec un chemin du serveur et des écritures à chaque visite.
- **Croire l'appareil** sur ce qui est gagné : le serveur fait foi (B-01).
- **Cacher les héros trouvés** : le portrait dit qu'un héros a été trouvé, ce que l'espionnage tait. C'est le joueur qui
  choisit de le montrer.

## Conséquences

- Un ordre `choosePortrait`, une version de plus de la partie (le numéro libre suivant, 39 au moment où ceci est
  écrit), trois mots dans la vitrine (66 à 84 octets), la place du joueur
  dans une ligne de classement. Ni table, ni chemin nouveau ; une migration, qui recrée `transferer` avec la
  même signature : le titre d'APEX se relit dans le compte d'arrivée, et les planches suivent la partie.
- Le titre d'APEX attend le passage à la saison suivante, qui n'est pas construit, et une relance qui garde `planches`. Rien de cela n'est écrit par cette branche.
- Un site ouvert pendant la mise en ligne ignore les portraits (`core/src/crowd.ts`, `readCard`).
- De petites têtes de héros et d'APEX sont à fabriquer, chargées à la demande : le premier chargement ne grandit pas.

## Ce qui est construit : les données (branche `portrait-donnees`, 25/12/2026)

Aucun écran de joueur : la photo se choisit et circule, rien ne la dessine encore.

- **Les mots** (`data/src/portrait.ts`) : 24 figures, 7 eaux, 4 contours. L'APEX s'écrit par sa lignée (`stegosaur`…),
  pas par un mot « apex » : les autres doivent savoir quel animal dessiner, sans lire le titre. Le seuil de la
  cuirasse, dix attaques repoussées, vient de la question 3 ; il ne change aucun combat.
- **L'ordre `choosePortrait`** porte toujours les trois mots. Un seul mot pas gagné refuse tout l'ordre, avec un refus
  à lui, `notEarned` : le choix d'avant reste entier.
- **La partie, version 39** : `portrait` (absent : pas choisi) et `apexTitle` (absent : pas encore lu ; `none` : lu,
  aucun ; sinon la lignée). Un mot inconnu dans une partie est refusé, comme tout le reste (B-20) ; dans une vitrine, il
  donne la cellule, et seulement pour lui.
- **Sans choix**, l'APEX se voit dans l'eau de nuit, avec ses fougères. Un titre lu ne remplace jamais un choix déjà fait.
- **La vitrine** gagne `portrait` et ses trois mots : 66 octets pour une cellule, 84 au plus long mesuré. Jamais
  `apexTitle`. Une ligne de classement gagne `slot` et `portrait` ; un organisme simulé y a la cellule ordinaire.
- **Les mesures** : les portraits changés se comptent comme tout ordre accepté. L'ordre porte toujours les trois mots :
  seuls ceux qui diffèrent du portrait montré juste avant vont dans `noter_gestes`, écrits par le serveur
  (`server/src/portraitMeasure.ts`) ; un choix identique n'écrit rien. Ils se lisent en trois listes sur l'écran du
  gardien. Ces listes reprennent les noms des héros, des lignées et des pigments, sans texte en double, et se chargent avec
  cet écran.
- **Le poids** : 371,6 Ko au premier chargement, contre 370,6 pour `prochaine-version` sans cette branche (plafond 375).

### Quand le titre d'APEX est lu

`server/src/apexTitle.ts` cherche la saison juste avant dans `saisons`, puis la planche du joueur pour cette saison, en
même temps que la foule. À la naissance de la partie, puis à une visite suivante si la lecture a échoué ; jamais à un ordre
d'une partie déjà née, ni après la fermeture.

- **La première lecture réussie conclut** : la lignée de la planche, ou « aucun » si la planche manque ou n'en a pas. La
  clôture ne fige que la saison en cours (`freezeFirst`) : dès que la suivante commence, les planches d'avant ne bougent
  plus. Un joueur sans titre ne coûte donc ces deux lectures qu'une fois par partie.
- **Ce que cela demande au passage de saison**, qui reste à construire : finir de figer avant d'ouvrir la saison neuve, ou
  remettre le titre à lire. Sinon, un APEX figé trop tard serait lu « aucun ».
- **Ce que lit la base** : `planches` par sa clé (`joueur`, `saison`) ; `saisons` en entier, comme pour la saison en cours,
  car cette table n'a qu'une ligne par saison.
- **Une panne** : une erreur de la base va au journal, le titre reste à lire, la visite répond. Une base qui ne répond pas
  du tout retient la visite, comme pour tous les autres appels, jusqu'à la tâche R-19
  (`docs/plans/2026-11-29-mise-aux-regles.md`).

### Retrouver sa partie sur son compte

`transferer` (`20261225000001_relire_le_titre_d_apex.sql`) :

- **enlève `none`** de la partie déplacée ; une lignée et un titre pas encore lu la suivent tels quels ;
- **déplace les planches** : le titre se lit maintenant dedans. Il n'en reste qu'une par joueur et par saison. Celle qui a
  une lignée n'est jamais remplacée par une planche qui n'en a pas. À égalité, celle du compte reste, sauf pour la saison
  de la partie déplacée : là, c'est celle de cette partie ;
- **verrouille les deux parties par identifiant croissant**, puis vérifie que celle du visiteur est toujours là (tâche R-143).
  Deux demandes en même temps effaçaient la place et la partie figée que la première venait d'amener : la seconde répond
  maintenant qu'il n'y a rien à déplacer.

Ce dernier point ne se prouve qu'avec deux connexions à la base. `supabase/tests/deux-sessions.cjs` les ouvre avec `psql`,
et une étape de plus dans `.github/workflows/ci.yml` le lance, après `acces.sql`. **Écarté** : `dblink` dans `acces.sql`. C'est
une extension de plus à activer, et il faudrait valider des données au milieu d'un essai qui ne garde rien ; `psql` et
Node sont déjà là.
