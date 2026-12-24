# Plan — le confort de jeu

Date : 2026-12-08 · Décision : ADR 0082 · Étude : artefact « Confort de jeu comparé » (copie hors
du dépôt : `reports\qualite-de-vie\index.html`) · Livre de règles : `docs/regles/`

Vingt et une améliorations venues des notes de mise à jour de Travian, Rise of Kingdoms et
The Ants, pour que le jeu soit plus fluide au quotidien. Les sources (le lien de chaque
note, et sa date quand elle est connue) sont dans l'étude ; le code de la source suit le nom de chaque tâche.

**Comment s'en servir.** Une tâche = une branche courte partie de `origin/main`, dans un
sous-dossier de `C:\Users\thier\Desktop\origins-27` nommé comme elle. Un lot peut réunir plusieurs
tâches proches dans une même branche, une tâche par commit. Le test d'abord, puis le code, et
`pnpm check` au vert. Ensuite la revue `/revue <branche>` close (`pnpm gardien bon "…"`), la fusion
sur `main`, la CI et le contrôle du site en ligne, sans créer de partie de visiteur. Ce qui se voit
est montré en captures, téléphone et ordinateur. Chaque tâche nomme sa mesure (règle C-17). Rien
n'est ajouté à `App.tsx` (règle C-03) : ce qui doit y entrer va dans un composant à part.

## Lot 1 — Savoir quand revenir

### QV-01 — L'heure de fin partout (Travian, T24)

- **Rôle :** `interface-senior`
- **Quoi :** un chantier, une évolution et une naissance qui durent disent leur heure de fin,
  au format du jeu et à l'heure de l'appareil : « fin : 14:32 », « fin : demain 07:40 » quand la
  fin tombe le lendemain, « fin : jeu. 07:40 » plus tard. Le déplacement le dit déjà
  (« arrivée à »).
- **Mesure :** par les gestes de QV-02 : moins de pastilles « rien ne tourne » vues par jour
  (`queueIdleSeen`), et combien s'éteignent pendant la visite (`queueIdleFix`). Ces gestes sont
  des totaux par jour : ils ne donnent pas de minutes, et aucun compteur nouveau n'est ajouté au
  serveur.
- **Fait :** livré le 08/12/2026 : la fiche d'un organite en chantier, l'évolution en cours et
  les naissances disent le temps qui reste et l'heure de fin, chacune dans sa propre phrase.

### QV-02 — La pastille « rien ne tourne » (Travian, TU ; The Ants, A2111)

- **Rôle :** `interface-senior`
- **Quoi :** sur l'onglet Cellule et sur l'onglet Évoluer, une pastille dit qu'une file
  débloquée est à l'arrêt alors qu'elle pourrait travailler : aucun chantier, aucune évolution.
  La Pouponnière n'en a pas : une naissance coûte un entretien, son arrêt peut être voulu. La
  pastille se tait si rien n'est payable. Couleur garance (une tâche), un nombre, jamais la
  couleur seule (ADR 0062).
- **Mesure :** geste `queueIdleSeen` (une pastille qui s'allume) et `queueIdleFix` (une
  pastille qui s'éteint pendant la visite, le plus souvent parce qu'un chantier est lancé).
- **Fait :** livré le 08/12/2026 : la pastille s'allume quand le moteur accepterait un chantier
  ou une évolution.

### QV-03 — Les raccourcis clavier sur ordinateur (Travian, T24)

- **Rôle :** `interface-senior`
- **Quoi :** sur ordinateur, les touches 1 à 7 ouvrent les sept onglets (ceux qui existent) ;
  Entrée touche le bouton principal d'une fiche ouverte. Jamais quand on écrit dans un champ.
- **Mesure :** gestes `keyTab` et `keyGo`.
- **Fait :** livré le 08/12/2026. Entrée touche le bouton marqué principal (`data-enter`) de la
  fiche du dessus. Pour l'instant, deux fiches en ont un : celle d'un organite (construire,
  améliorer) et le choix d'une mutation. Dans les autres, Entrée ne fait rien ; chaque fiche
  pourra marquer le sien.

## Lot 2 — Rapports et envois

### QV-04 — Les récoltes rentrées regroupées (Travian, T24)

- **Rôle :** `interface-senior`
- **Quoi :** dans les rapports, deux récoltes ou plus rentrées à la suite deviennent une ligne,
  « 14 récoltes rentrées », suivie de ce qu'elles ont rapporté en tout (+2 300 sucre,
  +410 briques). Elle se déplie. Les combats restent un par un.
- **Mesure :** geste `harvestGroupOpen` (la ligne dépliée).
- **Fait :** livré le 08/12/2026.

### QV-05 — Les rapports d'un seul rival (Travian, T24)

- **Rôle :** `interface-senior`
- **Quoi :** sous un rapport d'attaque donnée, reçue ou de renforts, « Seulement les rapports
  avec … » n'affiche plus que les rapports de ce rival ; « Tous les rapports » rend la liste
  entière.
- **Mesure :** geste `reportsFoe`.
- **Fait :** livré le 08/12/2026.

### QV-06 — La défaite dit ce qui manquait (Rise of Kingdoms, R88)

- **Rôle :** `interface-senior`
- **Quoi :** un rapport d'attaque ou de chasse perdue dit, sans hasard, la force qui manquait
  (dépasser l'autre camp d'au moins un) : « Il manquait 121 de force. ». Le bouton « Renforcer
  à la Pouponnière » y mène.
- **Mesure :** geste `lossFix` (le bouton touché).
- **Fait :** livré le 08/12/2026.

### QV-07 — La dernière troupe retenue (Rise of Kingdoms, R88, R71)

- **Rôle :** `interface-senior`
- **Quoi :** la dernière troupe envoyée contre chaque sorte de cible (proie, rival, Léviathan)
  est proposée de nouveau, déjà réglée, tant que les cellules sont là, et le sélecteur le dit :
  « Comme la dernière fois. ».
- **Mesure :** geste `troopKept` (envoi parti avec la troupe proposée, sans retouche).
- **Fait :** livré le 08/12/2026. La troupe est gardée sur l'appareil seulement
  (`o27.troupe-retenue.v1`) : c'est une commodité, pas une règle du jeu. La phrase n'est plus écrite
  depuis l'ADR 0174 : les curseurs montrent le groupe reproposé.

### QV-08 — « Refaire » depuis le rapport (The Ants, A2104)

- **Rôle :** `interface-senior`
- **Quoi :** dans le rapport d'une chasse ou d'une attaque, « Refaire » renvoie la même troupe
  sur la même cible si elle est encore là ; sinon un refus qui dit le chemin.
- **Mesure :** geste `again` (compté quand l'envoi est accepté).
- **Fait :** livré le 08/12/2026. Le moteur est consulté avant d'afficher le bouton ; s'il
  refuserait, le rapport dit pourquoi à la place : la cible n'est plus là, elle se remet, les
  cellules ne sont plus toutes là (la Pouponnière en fait naître), une sortie est déjà en
  route, la cellule se déplace, ou l'énergie manque.

### QV-02 bis — La pastille calculée moins souvent (reste de QV-02)

- **Rôle :** `interface-senior`, branche à part.
- **Quoi :** la pastille « rien ne tourne » demande au moteur, à chaque rendu (quatre par
  seconde), si un chantier ou une évolution serait accepté : jusqu'à 22 essais, 1,9 ms par rendu
  sur ordinateur quand rien n'est payable. La calculer moins souvent, sans changer ce qu'elle
  dit. Relevé par `chef-de-projet` à la relecture du lot 1 (règle F-16). Même famille, relevé
  au lot 2 : « Refaire » demande au moteur, pour chaque rapport d'attaque ou de chasse affiché
  (jusqu'à 40), si l'envoi serait accepté, à chaque rendu.
- **Mesure :** le temps d'un rendu de la barre d'onglets, avant et après.
- **Fait :** livré le 08/12/2026 (`client/src/game/recheck.ts`). La réponse du moteur est gardée
  une seconde de jeu ; elle est redemandée tout de suite quand ce qu'elle lit change. La pastille
  lit le palier, le chantier et l'évolution en cours, les organites, les évolutions, les mutations
  et des réserves qui baissent. « Refaire » lit le palier, la zone, la case, l'alliance, la foule
  des autres humains, la puissance, les troupes, les sorties en cours et l'énergie qui baisse. Ce
  qui n'est pas lu attend la seconde suivante, dans les deux sens : des réserves ou une énergie
  qui montent, et ce que le temps seul fait changer (un repos qui finit, un bouclier qui tombe, un
  événement qui s'achève). La pastille ou « Refaire » peut donc arriver, ou rester, jusqu'à une
  seconde de trop ; un envoi dans cette seconde reçoit le refus du moteur et sa raison. Mesuré sur
  ordinateur, 400
  rendus d'un joueur au dernier palier sans rien de payable, 40 rapports d'attaque : la barre
  d'onglets passe de 0,84 ms à 0,22 ms par rendu, « Refaire » sur 40 rapports de 1,5 ms à 0,53 ms.

## Lot 3 — Rien ne se perd

### QV-09 — Ouvrir tous les coffres d'un geste (Rise of Kingdoms, R89)

- **Rôle :** `interface-senior`
- **Quoi :** quand plusieurs coffres attendent, « Ouvrir les n coffres » : le premier s'ouvre
  avec son animation, les autres ensuite, et un seul récapitulatif dit tout ce qu'ils ont donné.
  Chaque coffre reste un ordre `openReward` à part.
- **Mesure :** geste `chestAll` (le bouton touché). Les coffres ouverts par visite ne sont pas
  comptés à part.
- **Fait :** livré le 08/12/2026. Un seul récapitulatif, « n coffres ouverts », dit le total ;
  depuis l'ADR 0185, c'est le même bilan que celui des coffres de héros.

### QV-10 — Une quête finie et oubliée se réclame seule (Rise of Kingdoms, R94, R71)

- **Rôle :** `backend-senior`
- **Quoi :** au changement de jour, une quête du jour finie et pas réclamée se réclame seule ;
  son coffre attend comme les autres. Rien de plus que ce qu'elle aurait donné.
- **Mesure :** geste `questKept` : l'appareil compte les coffres de quête nés au changement de
  jour, sans compteur de plus dans le moteur.
- **Test :** moteur, et relecture d'un ancien état (B-20).
- **Fait :** le moteur le faisait déjà (`renewQuests`, 24/11/2026, testé) ; seule la mesure est
  ajoutée, le 08/12/2026.

### QV-11 — Le coffre qui déborde garde le reste (Rise of Kingdoms, R39)

- **Rôle :** `backend-senior`
- **Quoi :** ce qu'un coffre ne peut pas faire entrer dans la Réserve attend au Stock au lieu
  d'être perdu, et se reprend quand il y a de la place. Avant d'ouvrir un coffre qui
  déborderait, une ligne le dit.
- **Mesure :** compteur des ressources mises de côté, et du reste repris.
- **Test :** moteur, et relecture d'un ancien état (B-20).
- **Déjà là :** un coffre ne perd rien. Il fait entrer tout ce qu'il donne, même au-delà de la
  Réserve (« un coffre est un cadeau », `openReward` et `openChest`, testés), et la production
  ne le rogne pas. Rien à mettre de côté, donc rien à coder ni à mesurer.

### QV-12 — Annuler pendant une minute (Travian, T24)

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Quoi :** une minute après avoir lancé une naissance, un chantier ou une évolution, on peut
  l'annuler et tout est rendu. Après la minute, le bouton n'existe plus.
- **Mesure :** geste `undo`. La part des lancements annulés se lit sur le serveur, qui note
  chaque ordre par son type : `undoStart` contre `build`, `upgrade`, `research` et `trainTroop`.
- **Test :** moteur, et le nouvel ordre par le serveur.
- **Fait :** livré le 08/12/2026. Ordre `undoStart`, sauvegarde en version 20. L'annulation
  n'est plus offerte dès que le lancement a avancé (une naissance, un niveau), dès qu'un
  chantier est mis en file derrière lui (sinon le suivant partirait de l'ancien niveau : un niveau
  gagné sans le payer), ni dès qu'un accélérateur y est dépensé (il ne se rend pas, et le bouton
  promet de tout rendre). Seul le dernier lancement s'annule. Le bouton compte le vrai temps qui reste : la minute, ou
  moins si la première naissance vient avant.

### QV-13 — La récolte auto plus futée (Rise of Kingdoms, R91)

- **Rôle :** `backend-senior`
- **Quoi :** la récolte auto évite un lieu déjà visé par une autre expédition du joueur, ou
  presque vide.
- **Mesure :** ressources rapportées par expédition en récolte auto, avant et après (robots).
- **Test :** moteur.
- **Fait :** livré le 08/12/2026. Un joueur n'a qu'une expédition à la fois : il n'y a pas
  d'autre expédition à éviter. Un gisement qui ne remplirait pas la moitié d'un chargement
  (`autoMinPercent`, 50 %) passe après les autres. Robots, 5 parties d'une saison : 1 870 → 1 873
  rapportés par expédition (+0,2 %). Les robots tombent rarement sur un gisement presque vide.

## Lot 4 — La discussion

### QV-14 — Masquer un joueur (Rise of Kingdoms, R94)

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Quoi :** dans la discussion du banc, « Masquer ce joueur » cache ses messages pour soi ;
  la liste se défait dans la même fiche. Au plus 50 joueurs masqués (B-21, B-02). Demandé aussi par les magasins d'applications.
- **Mesure :** geste `chatHide`.
- **Fait :** livré le 08/12/2026. « Masquer » sous le message d'un joueur du banc : ses
  messages, anciens et nouveaux, disparaissent pour soi seul ; personne ne sait qu'il est
  masqué. La liste des masqués (place et nom, jamais le compte) se replie sous la discussion,
  chacun avec « Ne plus masquer ». À 50, « Masquer » reste affiché mais éteint, avec à côté
  « 50 masqués au plus : liste pleine » ; la liste dit comment en masquer un autre. Table `masques_discussion` : les masques d'une saison plus ancienne
  partent au masque suivant, et suivent le compte supprimé. Les limites vivent dans
  `CHAT_COMFORT` (`data/comfort.ts`).

### QV-15 — Répondre en citant, retirer son message (Rise of Kingdoms, R71)

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Quoi :** « Répondre » cite le message ; « Retirer » efface son propre message pendant
  2 minutes.
- **Mesure :** gestes `chatQuote` et `chatTakeBack`.
- **Fait :** livré le 08/12/2026. « Répondre » met le début du message (60 caractères au plus)
  entre les guillemets de la langue du joueur (« Nom : … » ou "Name: …") dans la zone
  d'écriture ; une citation déjà citée, dans l'une ou l'autre langue, n'est pas recitée.
  « Retirer » efface son propre message, et ses signalements, pendant 2 minutes ; le bouton
  compte les secondes qui restent. Le serveur refuse après le délai.

## Lot 5 — Carte, Muséum, saison suivante

### QV-16 — Le filtre de la carte (Rise of Kingdoms, R94, R88)

- **Rôle :** `interface-senior`
- **Quoi :** sur l'océan, choisir ce qui se voit : mes marches, alliés, rivaux, gisements.
  Tout est montré par défaut ; la cellule du joueur reste toujours visible.
- **Mesure :** geste `mapFilter`.
- **Fait :** livré le 08/12/2026. Sur l'océan, la pastille « Calques · 4/4 » ouvre quatre
  pastilles à allumer ou éteindre : mes marches (les trajets de mes groupes), alliés (seulement
  avec une alliance), rivaux, gisements. Un calque éteint retire son dessin et ses boutons ; la
  pastille dit combien sont montrés (depuis l'ADR 0090 : une icône gravée, « 4/4 » au coin). Votre cellule reste toujours visible et touchable. Le filtre
  ne dure que le temps de la visite de la carte.

### QV-17 — Le filtre du Muséum (The Ants, A1603)

- **Rôle :** `interface-senior`
- **Quoi :** le Muséum se filtre par saison et par stade atteint.
- **Mesure :** geste `museumFilter`.
- **Fait :** livré le 08/12/2026. Au-dessus des planches, deux rangées de pastilles : la saison
  (« Toutes les saisons », puis chaque saison par son mois) et le stade (« Sorties des eaux »,
  « Restées dans l'eau »). La barre n'apparaît qu'à partir de deux planches. Quand aucune planche
  ne répond, le Muséum le dit et offre « Tout montrer ».

### QV-18 — La part des espèces par mutation (Rise of Kingdoms, R88)

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Quoi :** sous une mutation : « 38 % des espèces l'ont choisie cette saison ». Le calcul
  ne compte que les joueurs (les rivaux simulés n'ont pas de mutation, B-26), ne nomme
  personne, et ne s'affiche qu'à partir de 20 joueurs ayant choisi.
- **Mesure :** geste `mutationShare` (la part lue).
- **Fait :** livré le 08/12/2026. Après chaque mutation acceptée, le serveur ajoute 1 à son
  compteur de la saison, et 1 au total si c'est la première mutation du joueur
  (`parts_mutations`, sans compte ni nom). À l'ouverture du choix, l'écran demande
  `/mutations` une fois ; le serveur ne rend les parts qu'à partir de 20 joueurs ayant choisi
  (`MUTATION_SHARE`), arrondies au pour cent. Hors ligne, ou sous le seuil, rien ne s'écrit. Chaque
  mutation notée efface, 100 lignes au plus, les compteurs des saisons plus anciennes : la table
  ne garde que la saison en cours.

### QV-19 — « J'ai déjà joué » (The Ants, A2904)

- **Rôle :** `interface-senior`
- **Quoi :** au début d'une saison suivante, un joueur qui a fini des tutos la saison d'avant
  peut les passer d'un coup ; leurs récompenses sont gardées (ADR 0070).
- **Mesure :** geste `tutoSkipAll`.
- **Fait :** livré le 08/12/2026. L'appareil retient la saison de sa mémoire des tutos. À une
  saison nouvelle, les tutos finis reviennent ; pendant l'un d'eux, « J'ai déjà joué » s'affiche
  à côté de « Passer » et les passe tous d'un coup. Leurs récompenses sont gardées (exception
  écrite dans l'ADR 0082) : dès que le moteur accepte d'en donner une (son chapitre est ouvert),
  son « À savoir » s'ouvre avec la ligne « Récompense », une à la fois. Depuis le 24/12/2026, trois tutos n'ont
  plus cette carte : leur récompense s'envole vers les compteurs (ADR 0176). Un tuto refusé (« Passer »)
  reste passé. Rien ne bouge avant que la partie du serveur soit arrivée.

## Lot 6 — Les notifications

### QV-20 — Les notifications sur le téléphone (Travian Plus, TP)

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Quoi :** au choix du joueur, par sorte : attaque en route, bouclier qui tombe dans une heure,
  chantier fini. Abonnement par appareil gardé sur le serveur ; la demande vient après un geste
  du joueur, jamais à l'arrivée ; sur iPhone, le jeu doit être installé (ADR 0013).
- **Mesure :** abonnés par sorte, notifications envoyées, visites dans l'heure qui suit,
  désabonnements.
- **Fait :** livré le 08/12/2026 (ADR 0083). « Ma partie » › « Notifications » : une ligne par
  sorte déjà ouverte au palier du joueur, allumée ou éteinte. Allumer la première demande
  l'autorisation du navigateur, sur ce geste seulement ; sur iPhone, la fiche dit d'abord
  d'installer le jeu. Le serveur garde l'adresse d'envoi de l'appareil (5 appareils au plus par
  joueur) et prévoit les moments à chaque visite et après chaque ordre ; une attaque d'un autre
  joueur est prévue par la base dès qu'elle part. Chaque minute, une tâche de la base appelle la
  fonction `pousser`, qui chiffre et signe chaque envoi elle-même (Web Push, sans dépendance ni
  service payant). Mesure : par sorte, les abonnés, les envois, les jeux ouverts dans l'heure,
  les abonnements, les désabonnements, les appareils perdus (écran du gardien), et le geste
  `notifyOpen`.

### Remarques à reprendre (gardien du lot 5, sans blocage)

- Une mutation choisie par moins de 0,5 % des espèces s'affiche « 0 % »
  (`packages/server/src/mutationShare.ts`, arrondi au pour cent) : « moins de 1 % » serait plus
  juste.
- `MapFilterBar` remplit son compte à la main : il pourrait utiliser `fillText`.

## Lot 7 — Les candidatures

### QV-21 — Accepter une candidature sans changer de page (Rise of Kingdoms, R91)

- **Rôle :** avec R-140 (l'arbre de l'alliance)
- **Quoi :** quand quelqu'un postule, une pastille sur l'onglet Alliance du chef et de ses
  vice-chefs, et « Accepter · Refuser » dans la même fiche.
- **Mesure :** délai entre une candidature et sa réponse.
- **Attend :** « postuler » (ADR 0046), livré avec R-140.
