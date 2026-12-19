# ADR 0140 — Le premier rang du Noyau a son propre prix

Date : 2026-12-19 · État : proposé (une cible des robots reste à trancher, voir « Conséquences »).
Une règle du moteur, proposée par l'agent d'équilibrage et écrite par l'agent `backend-senior`
pour répondre à une demande du propriétaire. Les mots du propriétaire sont cités plus bas ; les
chiffres et la forme de la règle sont des choix de Claude.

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

1. **Le rang 2 du Noyau a son propre prix** : `BALANCE.nucleusRule.firstRank`, aujourd'hui
   120 ATP et 40 lipides (`packages/data/src/balance.ts`), vérifié par le schéma (entiers
   positifs, `packages/data/src/schema.ts`).
2. **Les rangs suivants rejoignent le prix ordinaire en progression régulière** : du rang 2 au
   rang `BALANCE.nucleusRule.regularFromRank` (aujourd'hui 5, borné de 3 à 10 par le schéma),
   chaque rang coûte le même multiple du précédent. Le prix du rang r est la racine
   (R − 2)-ième de premier^(R − r) × ordinaire^(r − 2), où R est le rang du retour au prix
   ordinaire et « ordinaire » le prix d'avant de ce rang-là. Le calcul est fait en entiers
   exacts (grands entiers), puis arrondi à l'unité inférieure : il donne le même prix sur le
   serveur et sur tous les navigateurs. Deux paramètres de données, aucun tableau.
3. **Rien ne change à partir du rang R** : le prix ordinaire reprend. Les bonus de prix
   (`buildCost`) s'appliquent aux premiers rangs comme aux autres.
4. **Le calcul est à un seul endroit** : `levelCost` (`packages/core/src/stats.ts`), qui
   appelle `earlyNucleusPrice` (`packages/core/src/nucleus-price.ts`). Le serveur (la fonction
   `jeu`, qui embarque `packages/server` et `core`), l'écran (`packages/client/src/game/afford.ts`,
   `packages/client/src/ui/SheetOffer.tsx`, le prochain pas qui passe par `applyOrder`) et les
   robots (`first-session.ts`, `human.ts`) lisent tous ce prix par `levelCost`. Aucun texte ne
   porte ce prix en dur.
5. **Aucun effet rétroactif.** Un chantier déjà payé garde son prix : la file note ce qu'elle a
   payé (`paid`), la minute d'annulation aussi (`undo.paid`), et c'est ce prix-là qui est rendu
   si le joueur annule. C'est une baisse de prix : aucun remboursement. La forme de la sauvegarde
   ne change pas : pas de nouvelle version.

## Les prix (sans bonus)

| Rang du Noyau | Avant (ATP ; lipides) | Après (ATP ; lipides) |
| ------------- | --------------------- | --------------------- |
| 2             | 320 ; 600             | 120 ; 40              |
| 3             | 512 ; 960             | 266 ; 157             |
| 4             | 819 ; 1 536           | 590 ; 622             |
| 5 à 20        | inchangés             | inchangés             |

## Contrôles (existent déjà, dans ce changement)

- `packages/core/src/nucleus-price.test.ts` : le prix du rang 2, ceux des rangs 3 et 4 et leur
  progression régulière, les bonus appliqués, les autres organites inchangés, et les prix des
  rangs 5 à 20 comparés à ceux relevés avant la règle.
- `packages/data/src/buildings.test.ts` : le schéma refuse un prix nul ou fractionnaire et un
  retour au prix ordinaire hors de 3 à 10.
- `packages/bots/src/first-session.test.ts` : sans récolte, jamais plus de 3 minutes sans
  chantier pendant les vingt premières minutes, et le Noyau 2 lancé dans les dix premières minutes,
  sur huit mondes.
- `packages/core/src/nucleus.test.ts` (existant) : la réserve contient toujours le prix du
  Noyau suivant.

## Conséquences

- Mesures avant et après : journal d'équilibrage, entrée du 19/12/2026 « Le premier rang du
  Noyau a son prix ». Sans récolte, le Noyau 2 part à 9 min 16 s, le Noyau 3 à 22 min 47 s ; la
  plus longue attente des vingt premières minutes passe de 770 à 137 secondes. La saison du
  joueur présent ne bouge presque pas.
- Le chantier du Noyau 2 dure 4 min 30 s (270 s), plus que les 2 à 3 minutes visées pour une
  attente : la cellule a un chantier en cours, mais le joueur sans file ne peut rien lancer
  d'autre pendant ce temps. Non changé ici ; signalé à l'équilibrage.
- Deux cibles des robots tombaient avec cette règle, sans qu'aucun seuil ait été touché (détail,
  essais et mesures : journal d'équilibrage, entrée du 19/12/2026 « Après le premier rang du
  Noyau : la première chasse et les lignées du tournoi »).
  - Les lignées du tournoi (`packages/bots/src/tournoi.test.ts`) : avec le joueur paisible, le
    Tyrannosaure gagnait ses 8 rencontres. Tranché par l'équilibrage, dans les données : un point
    de défense d'une lignée vaut 3 points d'attaque au lieu de 3,5 (`TOURNAMENT.defenseWeightPercent`,
    `packages/data/src/tournament.ts`), le rapport mesuré sur les armées des robots. Au plus 7
    victoires sur 8, avec chacune des quatre armées.
  - La première chasse du joueur appliqué (`packages/bots/src/cibles.test.ts`) : le robot bâtit
    maintenant la Pouponnière avant tout autre organite au palier 4 (`packages/bots/src/simulate.ts`) ;
    la chasse gagnée revient sous les 8 minutes (267 à 469 s). La chasse envoyée reste à 199 à
    401 s (cible : moins de 300) : le chantier du Noyau 2, lancé juste avant le palier 4, occupe
    la cellule 270 s et la Pouponnière attend sa fin. **Proposé, pas encore écrit** : que le
    rang 2 du Noyau ait aussi sa propre durée, 90 s, comme un organite du début (une donnée de
    plus dans `nucleusRule.firstRank`, lue par `levelDuration`). Imité dans le robot, la
    chasse envoyée passe à 195 à 248 s sur les huit graines. La durée de base du Noyau ne peut
    pas servir : elle fixe aussi celle de ses rangs 6 à 20.
    Tant que cette durée n'est pas écrite, ce changement ne passe pas `pnpm check` (un test) et
    ne peut pas sortir.
