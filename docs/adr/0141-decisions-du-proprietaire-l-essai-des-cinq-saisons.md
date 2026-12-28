# ADR 0141 — Les décisions du propriétaire après l'essai des cinq saisons

Date : 2026-12-19 · État : accepté. Le propriétaire a tranché le conflit avec les dates de
l'ADR 0108 (plus bas) : « Garde le jour 23 ». Réglages
et règle écrits par l'agent `equilibrage`. Il remplace, dans l'ADR 0135 (partie 6), le prix des rangs 6
à 12 (170 % par rang), et dans l'ADR 0093 (version B), le chiffre de Sobriété (−2 % par niveau).
Changé en partie par l'ADR 0250 (28/12/2026) : les rangs 6 à 12 coûtent 166 % du précédent, et le joueur présent peut avoir tout au rang 20 au jour 21 dans un
monde sur huit au plus.

## Contexte : les mots du propriétaire

Le 19/12/2026 au matin, l'agent `equilibrage` a fait jouer cinq saisons entières par les robots
(rapport hors dépôt : `reports/essai-5-parties-2026-12-19.md`). La session qui coordonne lui a
posé des questions sur ce rapport et a transmis ses réponses, mot pour mot. L'auteur de cet ADR
n'a pas vu la conversation elle-même : il cite les questions et les réponses telles que la
session de coordination les lui a transmises. Ce qui n'est pas entre guillemets n'est pas de lui.

- Question : « Prix des niveaux 6 à 12 (+70 % → +65 % par niveau) ». Réponse : « ok changeons ».
  Le rapport qu'il avait lu disait : « Remis à 65 % : l'assidu finit tout aux jours 24 et 25 et
  sort aux jours 25 et 26 dans les 5 mondes. Le joueur qui vient 4 fois par jour finit aux jours
  26 et 27 et sort au jour 27 dans 3 mondes sur 5. »
- Question : « Réserve qui tient une nuit pendant les dix premiers jours ». Réponse : « ok ».
- Question : « Jours 11 à 24, l'armée mange l'ATP ». Réponse :

  > « faut piller et basta, faire une augmentation de l'atp dans une recherche et une diminution
  > des consos des troupes dans une autre. pas trop juste pour ré équilibrer »

## Décisions

### 1. Les rangs 6 à 12 reviennent à +65 % par rang

`BALANCE.higherRanks.costGrowthPercent` passe de 170 à **165** (`packages/data/src/balance.ts`),
la valeur d'avant l'ADR 0135. La réserve grandit au même rythme que les prix : elle contient
toujours le prix suivant. Le Noyau coûte 44 k d'ATP au rang 12 au lieu de 54 k, 295 k au rang
20 au lieu de 364 k. Les rangs 1 à 5, le premier rang du Noyau (ADR 0140) et les durées ne
changent pas.

### 2. La réserve de départ : une nuit de production en plus, jusqu'au jour 10

**La règle.** Jusqu'au jour `lastDay` de la saison compris (10), la réserve de chaque ressource
garde, **en plus** de la réserve ordinaire, `hours` heures (7) de sa production : plafond =
réserve ordinaire + production par heure × 7. Le jour 11, à minuit, il ne reste que la réserve
ordinaire. Deux chiffres, `BALANCE.startReserve = { lastDay: 10, hours: 7 }`, vérifiés par le
schéma (`packages/data/src/schema.ts` : jour entier de 1 à 27, heures entières de 1 à 24).

- Les protéines ne se produisent pas : leur réserve ne change pas.
- La Vacuole garde tout son effet : chaque niveau agrandit la réserve autant qu'après le jour 10.
  Une autre forme a été mesurée, « au moins sept heures de production » (le plus grand des deux) :
  elle rendait la Vacuole sans effet visible sur l'ATP pendant presque dix jours, et la réserve
  était plus souvent pleine (60 % des retours de l'assidu au lieu de 49 %). Elle est écartée.
- Un seul endroit calcule le plafond : `capacity` (`packages/core/src/stats.ts`), qui appelle
  `startReserveMs` (`packages/core/src/start-reserve.ts`). Le serveur (la fonction `jeu`, qui
  embarque `core`), l'écran (compteurs, fiche des ressources, aide de la réserve) et les robots
  passent tous par `capacity`. La réserve ordinaire seule, `ordinaryCapacity`, sert à une seule
  chose : la récolte automatique mesure toujours ce qui manque le plus à la réserve ordinaire
  (`byNeed`, `packages/core/src/expeditions.ts`, ADR 0099). Sans cela, l'ATP et les lipides,
  dont la réserve grandit, paraissaient moins remplis que les protéines, et la récolte
  automatique serait allée chercher ce qui déborde déjà.
- La production s'arrête à minuit chaque jour dans le moteur (l'événement `midnight`) : le
  passage du jour 10 au jour 11 tombe toujours entre deux calculs. Avancer d'un coup ou heure par
  heure donne le même état.

**Le jour 11, quand la réserve rétrécit.** La règle habituelle du jeu s'applique : un stock déjà
au-dessus du plafond n'est jamais réduit (`produce`, `packages/core/src/births.ts`). Rien n'est
retiré. La production de cette ressource s'arrête tant que le stock dépasse le plafond, et
reprend dès que le joueur dépense. Mesuré sur les cinq saisons : à la première connexion du
jour 11, le stock dépasse le nouveau plafond de 4,3 heures de production au plus (joueur qui
vient quatre fois par jour), 3,8 heures (débutant), jamais chez l'assidu, qui dépense tout.

À l'écran, ce jour-là, le compteur dit « Réserve pleine » et son « max » baisse ; la fiche de
la ressource dit « Réserve pleine : ce qui arrive en plus est perdu tant que vous n'en
dépensez pas. » Rien n'explique encore pourquoi le « max » a baissé. **Ce qui manque à
l'interface** (lot de l'agent `interface-senior`, hors de ce changement, tâche RD-01 de
`docs/plans/2026-12-19-reserve-de-depart-suite.md`) : une ligne dans la fiche de la ressource,
du jour 1 au jour 10, qui dise que la réserve garde sept heures de production en plus jusqu'à
la fin du jour 10, et l'annonce de la fin la veille.

### 3. Deux recherches un peu plus fortes : Enzymes et Sobriété

Les évolutions existantes font déjà ce que le propriétaire décrit : Enzymes augmente la
production d'ATP, Sobriété baisse ce que mangent les cellules filles. Les renforcer un peu
répond à « pas trop juste pour ré équilibrer » sans ajouter deux recherches qui feraient le
même travail à côté d'elles (un écran de plus, deux textes, une sauvegarde à migrer) :

- Enzymes : **+6 %** d'ATP par niveau au lieu de +5 % (+60 % au niveau 10 au lieu de +50 %) ;
- Sobriété : **−3 %** d'entretien par niveau au lieu de −2 % (−30 % au niveau 10 au lieu de
  −20 % ; elle valait −3 % avant l'ADR 0093). Les réductions d'entretien se multiplient toujours
  (ADR 0093) et le plancher de −75 % reste.

Elles restent au palier 7 (jour 4), avec les dix autres évolutions, dans la table de
déblocage : rien ne change de palier. Leurs noms et leurs fiches existent déjà en français et en
anglais ; l'écran lit leur effet dans les données. L'interface n'a rien à changer.

## Les mesures (robots, 5 saisons par rythme, mêmes mondes que le rapport du matin)

Assidu : 10 connexions par jour et 2 pillages ; quatre fois : 4 connexions et 1 pillage ;
débutant : 3 connexions, aucun pillage. Le détail, chaque changement seul puis les trois
ensemble, est au journal d'équilibrage (19/12/2026, « L'essai des cinq saisons : trois
réglages »).

| Rythme   | Mesure                 | Avant   | Après       |
| -------- | ---------------------- | ------- | ----------- |
| assidu   | tout au rang 20 (jour) | 26 à 27 | 23          |
| assidu   | APEX                   | 2/5     | 5/5, J24-25 |
| quatre   | tout au rang 20 (jour) | jamais  | 25 à 26     |
| quatre   | APEX                   | 0/5     | 5/5, J26-27 |
| débutant | tout au rang 20 (jour) | jamais  | 27 (3/5)    |
| débutant | APEX                   | 0/5     | 0/5         |

## Ce qui ne bouge pas, ou peu

- **Le retour à réserve pleine des jours 1 à 10** baisse (assidu 67 % → 56 %, quatre 83 % →
  76 %, débutant 87 % → 87 %), sans disparaître : la réserve n'est pas trop petite, c'est le
  joueur qui n'a rien à acheter (file pleine, chantiers longs, Noyau qui attend). La production
  gardée la nuit est dépensée plus tard, ce qui avance la saison d'un jour environ.
- **Les connexions sans chantier des jours 11 à 24** (assidu) ne baissent pas (52 % → 51 %) :
  la part qui attend vraiment des ressources passe de 39 % à 24 % des connexions, mais la file
  pleine (13 % → 21 %) et la cellule finie (0 % → 6 %) prennent sa place. Le robot donne 85 % de
  sa production à son armée : l'ATP gagné fait surtout naître plus de cellules filles (avec les
  trois réglages, puissance de fermeture du présent ×1,9 dans le monde des tests).
- **Le pillage reste utile** : le grand pilleur finit avant le joueur présent, le récolteur ne
  finit jamais. Mais l'écart de puissance à la fermeture se resserre : 1,29 au lieu de 1,51
  (le test demande plus de 1,25).
- **Les morts de faim** de l'assidu, autour de la crise du jour 19, ne sont pas réglées ici :
  elles touchent les 5 saisons avant comme après. La notification de la crise, que le
  propriétaire a acceptée (« oui notif quand ça arrive »), reste à faire : tâche RD-02 de
  `docs/plans/2026-12-19-reserve-de-depart-suite.md`.

## Le conflit avec les dates de l'ADR 0108 : tranché par le propriétaire

L'ADR 0108 (décision du propriétaire du 14/12/2026, puis sa réponse 12A) fixe : le présent a tout
au rang 20 au jour 26 et sort au jour 27, le grand pilleur au jour 24 et sort au jour 25. Le prix
à +65 % seul les avance déjà d'un à deux jours (le rapport le disait). Avec les trois réglages,
le présent finit au jour 23 et sort au jour 25, le grand pilleur au jour 22 et sort au jour 24.
Les tests des robots qui portent ces dates (`packages/bots/src/human.test.ts`) sont mis aux
dates mesurées, puis centrés sur le choix du propriétaire (plus bas) : tout au rang 20 aux
jours 22 à 24 pour le présent, 21 à 23 pour le grand pilleur ; sortie des eaux du grand pilleur
aux jours 23 à 25. Aucun autre seuil ne bouge. Un test nouveau porte l'intention de la décision 1 : le joueur qui vient quatre fois par
jour a tout au rang 20 aux jours 24 à 26 et sort avant la fermeture.

L'autre voie a été mesurée : garder les dates de l'ADR 0108 en allongeant les rangs 13 à 20
(126 % → 130 % par rang). Le présent finit au jour 25 et sort au jour 26, le grand pilleur au jour
24 et sort au jour 25, mais le joueur qui vient quatre fois par jour ne sort plus des eaux
(0 saison sur 5), et la réserve du présent est pleine à 24 connexions sur 180 à partir du jour
10, au-dessus de la cible de l'ADR 0080 (18 au plus). Le propriétaire avait écrit, pour
l'ADR 0108 : « Mais si je ralenti les très actifs, ça ralenti de fait les moins actifs d'autant
plus ». Le choix entre les deux voies est le sien.

Sa réponse, le 19/12/2026, à la question « on garde ça, ou on le ralentit ? » : « Garde le jour
23 ». Puis, le même jour, il a précisé : « Je veux que le jeu finisse en 27 jours et las 23. S'ils
finissent plus tôt ils feront juste une plus grosse armée et tant mieux pour les super actifs
pilleurs. » (« las » se lit « pas » : lecture de la session de coordination, pas de lui.) La
saison dure toujours 27 jours ; finir ses organites au jour 23 est voulu, et le joueur passe le
temps qui reste à grossir son armée. La session de coordination lui a ensuite demandé si sortir
des eaux vers le jour 25 terminait trop tôt la partie du présent (la question elle-même n'a pas
été transmise mot pour mot) ; il a répondu : « Non quand on sort de l'eau il y a tout
un monde plus riche sur la terre ferme à exploiter aussi avec le fameux niveau 21 donc c'est
bon ».

Les dates mesurées ci-dessus remplacent donc celles de l'ADR 0108 pour le présent et le grand
pilleur ; les tests de `packages/bots/src/human.test.ts` les portent, centrés sur le jour 23 à
un jour près pour le présent et sur le jour 22 pour le grand pilleur. Les organismes simulés
gardent leur premier jour de sortie (`BALANCE.apex.simulated.firstDay`, jour 26) : ils
sortent maintenant après les meilleurs joueurs, qui gardent ainsi les premières places de la
terre ferme, ce que vérifie déjà `human.test.ts` (le présent dans les cinquante premiers, le
grand pilleur dans les dix premiers).

## Contrôles

- `packages/core/src/start-reserve.test.ts` : le plafond des jours 1 à 10 (sucre et briques),
  les protéines inchangées, la Vacuole au même effet, la frontière à la dernière milliseconde du
  jour 10, la nuit qui s'entasse sans rien perdre, le stock au-dessus du plafond gardé au jour 11
  puis la production qui reprend, le même état en une fois ou heure par heure, et la récolte
  automatique qui mesure le manque à la réserve ordinaire. Contre-épreuve faite : avec
  `startReserveMs` à 0, quatre de ces tests échouent ; avec `byNeed` sur `capacity`, le dernier
  et `ocean.test.ts` (« la récolte auto repart vers le gisement garni ») échouent.
- `packages/data/src/start-reserve.test.ts` : le schéma refuse un jour hors de la saison, une
  durée nulle ou de plus de 24 heures, un nombre à virgule, une clé manquante ou en trop.
- `packages/bots/src/human.test.ts` : les dates ci-dessus, centrées sur « Garde le jour 23 »
  (présent 22 à 24, grand pilleur 21 à 23), et le joueur qui vient quatre fois par jour.
  Contre-épreuve faite pour les deux fourchettes centrées : avec les chiffres d'avant (données et
  moteur de `main`), le présent finit au jour 26 et le grand pilleur au jour 24, et les deux
  tests échouent. Contre-épreuve faite aussi : avec les chiffres d'avant, les tests du présent et du joueur à
  quatre connexions échouent.
- Les tests qui portaient les anciens chiffres sont mis à jour : `higher-ranks.test.ts`,
  `nucleus-price.test.ts` (prix des rangs 5 à 20 relevés de nouveau ; le rang 5 n'a pas bougé),
  `data.test.ts` (Enzymes, Sobriété), `engine.test.ts` et `tier10.test.ts` (réserve ordinaire,
  après le jour 10), `packages/server/src/service.test.ts` (retour après huit heures le premier
  jour : 80 d'ATP plus sept heures de production de la Centrale). Les empreintes figées de
  `births.test.ts` sont refaites ; avec les chiffres d'avant, le code de cet ADR redonne
  exactement les anciennes.
- `packages/bots/src/first-session.test.ts` (les vingt premières minutes) reste vert.

## Conséquences

- Compatible avec ce qui est en ligne (règle C-16) : aucun ordre, aucun état, aucune clé ne
  change de forme ; la sauvegarde garde sa version. Une page restée ouverte sur l'ancienne
  version montre l'ancien « max » jusqu'au rechargement, sans danger : le serveur décide.
- En pleine saison, rien n'est retiré au joueur : les prix baissent (un chantier payé garde son
  prix, ADR 0140), la réserve grandit, les deux évolutions s'appliquent aux niveaux déjà
  exprimés. Si la saison a passé le jour 10, la réserve de départ ne s'applique pas.
- Mesure d'usage (règle C-17) : les robots mesurent la réserve pleine au retour, et le stock
  au-dessus du plafond au jour 11. En ligne, le serveur compte, sans le joueur, après chaque
  visite (`/etat`) d'une partie qui existait déjà (`packages/server/src/reserveMeasure.ts`,
  appelé par `play.ts`) : les retours des jours 1 à 10 (`early:returns`) et ceux où un stock
  dépasse la réserve ordinaire (`early:above`), les retours du jour 11 (`dayEleven:returns`) et
  ceux où un stock dépasse le plafond (`dayEleven:above`) ; la quantité dit combien de
  ressources dépassent. Un retour est une ouverture ou un rechargement du jeu. La base garde des
  totaux par saison (migration `20261219000002_mesure_de_la_reserve_de_depart.sql`, table
  `mesures_reserve`, `noter_reserve`, purge des saisons plus anciennes par lots de 100) ; un
  gardien les lit dans `/stats` (`reserve`, `statistiques_reserve`). Contrôles :
  `packages/server/src/reserveMeasure.test.ts` (jours 1, 10 et 11, la frontière au stock égal
  au plafond, la partie qui naît, la visite refusée, le passage par le serveur ; contre-épreuve
  faite : en mesurant au plafond au lieu de la réserve ordinaire, trois tests échouent ; en
  comptant la partie qui naît, deux), `stats.test.ts` (`/stats`, sorti de `router.test.ts`, qui dépassait 800 lignes), `scripts/try-function.cjs`
  et `supabase/tests/acces.sql` (partie 8 terdecies ter : totaux, refus, purge bornée, droits,
  plan par la clé ; lancé par la CI seulement, aucune base n'est disponible sur ce poste).
