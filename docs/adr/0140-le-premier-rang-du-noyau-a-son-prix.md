# ADR 0140 — Le premier rang du Noyau a son propre prix et sa propre durée

Date : 2026-12-19 · État : accepté.
Une règle du moteur, proposée par l'agent d'équilibrage et écrite par l'agent `backend-senior`
pour répondre à une demande du propriétaire. Les mots du propriétaire sont cités plus bas ; les
chiffres et la forme de la règle sont des choix de Claude.
Depuis l'ADR 0195 (25/12/2026), l'écran lit ce prix et cette durée dans
`packages/client/src/game/levelButton.ts`, plus dans `ui/SheetOffer.tsx`.

## Contexte : les mots du propriétaire

La session qui coordonne la refonte a relayé sa demande, mot pour mot :

> « fais les correctifs suites à tes observations et on fera ensuite celles des robots, les 20
> mins du debut doivent etre fluides »

L'auteur de cet ADR n'a pas vu la conversation elle-même : il cite la demande telle que la
session de coordination la lui a transmise.

Le robot de la première session (`packages/bots/src/first-session.ts`), qui fait ce que l'écran
montre, a mesuré le mur (journal d'équilibrage, entrée du 19/12/2026 « Le mur du Noyau 2 dans la
première session ») : le Noyau 2 coûtait 320 ATP et 600 lipides, alors que la cellule a environ
10 lipides quand la Fabrique est bâtie et en produit 15 par minute. Sans récolte, le Noyau 2
n'arrivait pas en 40 minutes, et le joueur restait jusqu'à 770 secondes sans chantier pendant
les vingt premières minutes. Tous les autres organites attendent le Noyau (il les commande).

Aucun chiffre de données ne corrigeait cela seul : baisser le prix de base du Noyau
(`upgradeBricks`) le rend moins cher à tous ses rangs, du 6 au 20 compris, or le prix des rangs
6 à 12 est traité dans un autre chantier. Les autres essais (récoltes, coffres, récompenses des
tutos) sont relevés dans le journal : aucun n'aide le joueur qui ne récolte pas.

La conception du Noyau (`docs/specs/2026-11-26-noyau-hotel-de-ville-design.md`) cite le
propriétaire : « cher à upgrader ». Cette règle n'adoucit que ses premiers rangs ; il reste cher
dès le rang 5, comme avant.

## Décision

1. **Le rang 2 du Noyau a son propre prix et sa propre durée** : `BALANCE.nucleusRule.firstRank`,
   aujourd'hui 120 ATP, 40 lipides et un chantier de 90 s, comme un organite du début
   (`packages/data/src/balance.ts`), vérifiés par le schéma (entiers positifs,
   `packages/data/src/schema.ts`).
2. **Les rangs suivants rejoignent l'ordinaire en progression régulière** : du rang 2 au rang
   `BALANCE.nucleusRule.regularFromRank` (aujourd'hui 5, borné de 3 à 10 par le schéma), chaque
   rang coûte et dure le même multiple du précédent. La valeur du rang r est la racine
   (R − 2)-ième de premier^(R − r) × ordinaire^(r − 2), où R est le rang du retour à
   l'ordinaire et « ordinaire » la valeur d'avant de ce rang-là. Le calcul est fait en entiers
   exacts (grands entiers), puis arrondi à l'unité (prix) ou à la seconde (durée) inférieure : il
   donne la même valeur sur le serveur et sur tous les navigateurs. Trois chiffres et un rang,
   aucun tableau.
3. **Rien ne change à partir du rang R** : le prix et la durée ordinaires reprennent. Les bonus
   de prix (`buildCost`) et de durée (`buildTime`) s'appliquent aux premiers rangs comme aux
   autres.
4. **Le calcul est à un seul endroit** : `levelCost` et `levelDuration`
   (`packages/core/src/stats.ts`), qui appellent `earlyNucleusPrice` et `earlyNucleusDuration`
   (`packages/core/src/nucleus-price.ts`). Le serveur (la fonction `jeu`, qui embarque
   `packages/server` et `core`), l'écran (`packages/client/src/game/afford.ts`,
   `packages/client/src/ui/SheetOffer.tsx`, le prochain pas qui passe par `applyOrder`) et les
   robots (`first-session.ts`, `human.ts`, `simulate.ts`) passent tous par ces deux fonctions.
   Aucun texte ne porte ce prix ni cette durée en dur.
5. **Aucun effet rétroactif.** Un chantier déjà payé garde son prix : la file note ce qu'elle a
   payé (`paid`), la minute d'annulation aussi (`undo.paid`), et c'est ce prix-là qui est rendu
   si le joueur annule. C'est une baisse de prix : aucun remboursement. Un chantier en cours garde
   son heure de fin (`construction.endsAt`), notée à son départ ; un chantier de la file prend sa
   durée quand il démarre, comme avant. La forme de la sauvegarde ne change pas : pas de nouvelle
   version.

### Pourquoi les rangs 3 et 4 suivent aussi la progression pour la durée

Deux formes ont été mesurées (journal) : le rang 2 seul à 90 s, les rangs 3 et 4 gardant leur
durée d'avant (405 et 608 s) ; ou les rangs 3 et 4 en progression régulière vers le rang 5
(194 et 421 s). Les mesures des robots sont les mêmes : première session, première chasse,
saison. La progression est retenue : la même règle que pour le prix, sans paramètre de plus, et
sans saut d'un rang au suivant (90 s puis 405 s, soit ×4,5, puis ×1,5 jusqu'au rang 5).

## Les prix et les durées (sans bonus)

| Rang du Noyau | Avant (ATP ; lipides ; durée) | Après (ATP ; lipides ; durée) |
| ------------- | ----------------------------- | ----------------------------- |
| 2             | 320 ; 600 ; 4 min 30 s        | 120 ; 40 ; 1 min 30 s         |
| 3             | 512 ; 960 ; 6 min 45 s        | 266 ; 157 ; 3 min 14 s        |
| 4             | 819 ; 1 536 ; 10 min 7 s      | 590 ; 622 ; 7 min 1 s         |
| 5 à 20        | inchangés                     | inchangés                     |

## Contrôles (existent déjà, dans ce changement)

- `packages/core/src/nucleus-price.test.ts` : le prix et la durée du rang 2, ceux des rangs 3
  et 4 et leur progression régulière, les bonus appliqués, les autres organites inchangés, les
  prix et les durées des rangs 5 à 20 comparés à ceux relevés avant la règle, et un chantier du
  Noyau 2 lancé avant la règle qui finit à son heure d'avant.
- `packages/data/src/buildings.test.ts` : le schéma refuse un prix ou une durée nuls,
  fractionnaires ou absents, et un retour à l'ordinaire hors de 3 à 10.
- `packages/bots/src/cibles.test.ts` (existant) : la première chasse du joueur appliqué part
  moins de 5 minutes après l'ouverture du palier 4.
- `packages/bots/src/first-session.test.ts` : sans récolte, jamais plus de 3 minutes sans
  chantier pendant les vingt premières minutes, et le Noyau 2 lancé dans les dix premières minutes,
  sur huit mondes.
- `packages/core/src/nucleus.test.ts` (existant) : la réserve contient toujours le prix du
  Noyau suivant.

## Conséquences

- Mesures avant et après : journal d'équilibrage, entrées du 19/12/2026 « Le premier rang du
  Noyau a son prix », « Après le premier rang du Noyau : la première chasse et les lignées du
  tournoi » et « Le premier rang du Noyau a sa durée ». Sans récolte, le Noyau 2 part à
  9 min 16 s ; la plus longue attente sans chantier des vingt premières minutes passe de 770 à
  137 secondes. La saison du joueur présent ne bouge presque pas.
- Deux cibles des robots tombaient avec le seul prix, sans qu'aucun seuil ait été touché.
  - Les lignées du tournoi (`packages/bots/src/tournoi.test.ts`) : avec le joueur paisible, le
    Tyrannosaure gagnait ses 8 rencontres. Tranché par l'équilibrage, dans les données : un point
    de défense d'une lignée vaut 3 points d'attaque au lieu de 3,5 (`TOURNAMENT.defenseWeightPercent`,
    `packages/data/src/tournament.ts`), le rapport mesuré sur les armées des robots. Au plus 7
    victoires sur 8, avec chacune des quatre armées.
  - La première chasse du joueur appliqué (`packages/bots/src/cibles.test.ts`) : le robot bâtit
    maintenant la Pouponnière avant tout autre organite au palier 4 (`packages/bots/src/simulate.ts`),
    et le chantier du Noyau 2, lancé juste avant le palier 4, n'occupe plus la cellule que 90 s
    au lieu de 270. La chasse part 195 à 248 s après l'ouverture (cible : moins de 300), et elle
    est gagnée 263 à 316 s après (cible : moins de 480), sur les huit graines. La durée de base
    du Noyau ne pouvait pas servir : elle fixe aussi celle de ses rangs 6 à 20.
- Compatible avec ce qui est déjà en ligne (règle C-16) : aucun ordre, aucun état ni aucune
  clé ne change de forme. Une page restée ouverte sur l'ancienne version montre l'ancien prix et
  l'ancienne durée du Noyau 2 jusqu'au rechargement, sans danger : le serveur décide du prix
  payé et de la durée du chantier, et l'état qu'il renvoie les dit.
- Avec ses récoltes, le joueur de la première session reste parfois jusqu'à 200 s sans chantier
  (son filament est dehors : jamais plus de 117 s sans chantier ni filament, cible 180).
