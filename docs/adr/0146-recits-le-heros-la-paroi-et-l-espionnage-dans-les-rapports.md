# ADR 0146 — Récits : le héros, la Paroi et l'espionnage dans les rapports

Date : 2026-12-20 · État : proposée (branche `refonte-v3-recits-donnees`, partie de la refonte
v3, qui sort d'un seul tenant ; jamais seule sur `main`).
Complète l'ADR 0144 : comble les trois manques de sa partie « Ce que le serveur ne garde pas ».
S'appuie sur l'ADR 0135 (les héros), l'ADR 0018 (combats sans hasard) et la règle B-20.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

L'ADR 0144 raconte chaque combat en quatre images, tirées du seul rapport. Elle signalait trois
données que le serveur ne garde pas : le héros dans le combat, le niveau de la Paroi au moment du
combat, et l'espionnage, qui n'était pas un rapport. La session de coordination a proposé au
propriétaire, le 20/12/2026 : « Je peux faire ajouter ces trois données au serveur, plus tard, si
tu le veux ». Il a répondu « oui ».

## Décision

1. **Le héros d'un camp** (`BattleSide.hero`, `core/src/battle-hero.ts`) : quel héros, son niveau,
   ses étoiles, et ce qu'il a apporté, en points de pour cent d'attaque (l'offensif) ou de défense
   (le défensif). Cet apport est mesuré, pas recalculé : le bonus du joueur avec son héros, moins
   le bonus sans lui (`modifierPercent`), plafonds et planchers compris. Le héros n'est pas une
   ligne de plus : son apport est déjà dans la ligne de bonus, la force du camp ne change pas. Un
   héros qui n'apporte rien à cette place (un héros de mouvement à l'offensive) n'est pas nommé.
   Il est écrit dans les trois combats qui ont un camp humain : la défense contre un organisme
   simulé (`incoming.ts`), l'attaque contre un organisme simulé (`rivals.ts`), et le combat entre
   humains (`versus.ts`), des deux côtés. Les lignes d'une défense s'écrivent à un seul endroit
   (`defenseLines`). **Le héros nommé est celui qui a compté** (C-10) : contre un organisme
   simulé, la garde est fixée au départ avec le bonus de ce moment-là, donc l'attaque garde le
   héros parti avec elle (`Raid.hero`, `departingHero`), et un héros changé ou monté en route
   n'y change rien ; contre un humain, la force se calcule à l'heure du combat, et le héros
   nommé est celui de cette heure-là. Une attaque partie avant ce changement n'a pas de héros
   gardé : son rapport n'en nomme aucun.
2. **Le niveau de la Paroi** (`BattleLine.level`, seulement sur la ligne `wall`) : celui de la
   partie à l'instant du combat ; 0 veut dire la membrane seule.
3. **L'espionnage devient un rapport** (`ReportKind` « spy »). Réussi, il garde ce que la sonde a
   vu (`Report.spy`, type `SpySeen`), figé à l'instant : chez un humain, la photo de sa partie
   réduite à ce que le niveau de l'espion révèle (`spyReveal`) ; chez un organisme simulé, sa
   garde exacte quand le niveau la révèle, la seule chose que l'espionnage change à sa fiche.
   Déjoué, le rapport ne dit que la sonde perdue. Le journal garde au plus dix espionnages
   (`SPIES_KEPT`), comme il borne les récoltes, pour qu'ils ne chassent pas les combats.
4. **Un champ absent veut dire « inconnu »** : un rapport d'avant n'a ni héros ni niveau, et le
   récit n'en parle pas. Une forme abîmée est refusée à la relecture (B-20, `save-battle.ts`,
   `save-spy.ts`, `save-reports.ts`). La sauvegarde passe en **version 31** : 29 et 30 sont pris
   par la branche des héros de la même refonte ; à la fusion, la version de la refonte reste la
   plus haute des deux, et ces trois nouveautés ne dépendent d'aucun numéro pour se relire. Le
   numéro sert au site resté ouvert sur l'ancienne version : il propose de recharger au lieu de
   refuser une partie qui contient un espionnage (C-16).
5. **Aucune migration** : la base ne lit pas l'intérieur des parties ni du détail d'un combat
   (`attaques.detail`, colonne `jsonb`). Le test de la base (`supabase/tests/acces.sql`) vérifie
   que le fil d'alliance rend le héros et le niveau de la Paroi tels qu'écrits.
6. **Les récits** (`client/src/game/story.ts`, `storyText.ts`) : la clé d'une défense nomme le
   héros défensif et ce qu'il a ajouté, celle d'une attaque l'offensif ; la ligne de la Paroi dit
   son niveau. Seulement si le rapport les donne. Un espionnage est une ligne du journal, sans
   récit en images : son titre, son heure, et ce que la sonde a vu, dessous, en une phrase par
   chose vue (`game/spyText.ts`). Un espionnage complet nomme toutes les sortes de cellules
   filles vues, pas seulement les trois premières comme le récit d'un combat. Tous les textes passent par `@o27/data`, avec la règle du
   pluriel ; les noms des héros reprennent les clés `hero.<id>.name` de la branche des héros.

Rien de tout cela ne parle de chance : il n'y en a pas (ADR 0018).

## Conséquences

- Le combat ne change pas : les empreintes figées des naissances (`births.test.ts`) restent les
  mêmes, une fois le héros et le niveau retirés de l'empreinte.
- Le fil d'alliance montre aux deux bancs le héros de chaque camp, comme il montre déjà leurs
  cellules filles.
- À la fusion avec `refonte-v3-heros` : le numéro de version (garder le plus haut, puis un de
  plus si les deux ajoutent une forme), et les fichiers `data/src/i18n/*/heroes.ts`, que cette
  branche crée avec les seuls noms des héros, identiques à ceux de la branche des héros : garder
  les siens.
- Mesure (C-17) : une ligne d'espionnage ne s'ouvre pas, il n'y a pas de geste à compter ; les
  espionnages d'humains sont déjà comptés par la base (`statistiques_combats`), et un récit qui
  nomme le héros est compté comme les autres (`storyRead`, `storyEnd`).

## Fichiers

Dans `packages/core/src/` : `types/combat.ts`, `types/events.ts`, `types/state.ts`, `types.ts`,
`index.ts`, `battle.ts` (`side` reçoit le héros), `battle-hero.ts`, `incoming.ts`, `rivals.ts`, `versus.ts`, `spy.ts`, `reports.ts`,
`save-battle.ts`, `save-spy.ts`, `save-raid.ts` (ce que l'attaque en route garde en plus,
sorti de `player.ts`, qui perd une ligne), `save-reports.ts`, `save-version.ts`, `player.ts`,
`apply.ts` (l'attaque part avec son héros),
`saves.fixture.ts`, et les tests `battle-hero.test.ts`, `spy-report.test.ts`, `versus.test.ts`,
`saves.test.ts`, `births.test.ts`, `paths-sense.test.ts` et ceux qui lisent le numéro de version.
`packages/data/src/report-ids.ts`. `packages/server/src/war.test.ts`, `buildings.test.ts`,
`service.test.ts`. `supabase/tests/acces.sql`. `docs/regles/dette.json`, qui baisse : `versus.ts`
perd quatre lignes au-dessus du plafond, `resolveDuel` trois, et `player.ts` une ligne, deux chemins dans `readRaid` et dans
`serializeState`.
Dans `packages/client/src/` : `game/story.ts`, `game/storyText.ts`, `game/spyText.ts`,
`game/reportText.ts`, `game/journal.ts`, `ui/JournalRow.tsx`, et les tests
`game/story-data.test.ts`, `game/story.test.ts`, `ui/JournalSheet.test.ts`. Dans
`packages/data/src/i18n/` : `fr/stories.ts`, `en/stories.ts`, `fr/heroes.ts`, `en/heroes.ts`,
`fr.ts`, `en.ts`.
