# ADR 0146 — Récits : le héros, la Paroi et l'espionnage dans les rapports

Date : 2026-12-20 · État : proposée (branche `refonte-v3-recits-donnees`, partie de la refonte
v3, qui sort d'un seul tenant ; jamais seule sur `main`).
Complète l'ADR 0144 : comble les trois manques de sa partie « Ce que le serveur ne garde pas ».
Ses données et G-60 restent ; où elles se montrent change avec l'ADR 0168 (le rapport d'un combat).
S'appuie sur l'ADR 0135 (les héros), l'ADR 0018 (combats sans hasard) et la règle B-20.
Change la règle F-14 de `docs/regles/interface.md` : les règles numérotées de la charte vont
jusqu'à G-60, ajoutée ici (les rapports en icônes et en chiffres). Ce qu'on risque : un rapport
en icônes se lit moins vite qu'une phrase tant qu'on ne connaît pas ses signes ; le « ? » de la
légende les nomme, et la mesure des gestes dit s'il est ouvert.

Remplacé en partie par l'ADR 0207 (26/12/2026) : l'apport d'un héros (point 1) se garde aussi en
centièmes, et le rapport l'écrit au dixième de pour cent, coupé.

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
   héros parti avec elle (`Raid.hero`, `atDeparture`), et un héros changé ou monté en route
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
   récit en images : son titre, son heure, et ce que la sonde a vu, dessous, un fait par chose
   vue (`game/spyText.ts`, en icônes et en chiffres : point 7). Un espionnage complet nomme toutes les sortes de cellules
   filles vues, pas seulement les trois premières comme le récit d'un combat. Tous les textes passent par `@o27/data`, avec la règle du
   pluriel ; les noms des héros reprennent les clés `hero.<id>.name` de la branche des héros.

7. **Les rapports en icônes et en chiffres** (règle G-60 de la charte, ajoutée par cette décision).
   Le propriétaire, à la session de coordination, le 20/12/2026, de lui-même : « Pour les rapports
   et en règle générale, on doit mettre des icônes à la place des mots. Un petit point
   d'interrogation pour que les gens comprennent ce que sont tous ces icônes (au cas où) et les
   chiffres et basta. Ça laisse de la place et c'est plus simple. Notre design est bien plus
   épuré ». Ce qui suit n'est pas de lui.
   - Chaque phrase d'un rapport devient un **fait** (`client/src/game/facts.ts`) : des icônes, des
     chiffres, au plus un nom propre ou un niveau en pilule (G-06), et la phrase d'avant, gardée en
     `aria-label` pour les lecteurs d'écran, jamais affichée. Les faits viennent de
     `game/storyText.ts` (les quatre images), `game/battleKey.ts` (l'écart et les conseils),
     `game/spyText.ts` (l'espionnage), `game/reportFacts.ts` (la ligne de la liste : la sorte et
     l'issue en icônes, le nom, l'heure, le butin, les pertes, un demi-tour) et
     `game/battleDetail.ts` (le détail chiffré : chaque colonne, chaque ligne de force, les
     pertes, le butin). `ui/FactView.tsx` les montre. Les titres des images sont des icônes
     (l'approche, le choc, la clé, le retour, l'après) ; dans l'image, « Vous » et « En face »
     deviennent l'icône de votre cellule et le portrait d'en face.
   - Un « ? » discret (`ui/IconLegend.tsx`), bouton icône, ouvre **sur place** la légende de toutes
     les icônes de l'écran, et d'aucune autre : la liste, le récit (ses quatre images et son détail,
     avec les règles du combat, qui quittent le détail) et la fiche entière d'un combat. Ce n'est
     pas une fenêtre de plus (G-18) ; Échap la referme et rend le focus au « ? », sans fermer la
     fenêtre qui la porte ; le récit s'arrête de défiler tant qu'elle est ouverte. Elle ne se
     calcule qu'ouverte (F-16).
   - Les icônes sont au trait, dans `ui/LineIcon.tsx` (G-08), une par rôle (G-04) : attaque,
     défense, gagné, perdu, cellules filles, perdues, épargnées, butin, réserve pleine,
     espionnage, ressources en tout, protection, lieu, écart, clé, bulle touchée, allié, part,
     garde affaiblie, récolte, famine, demi-tour, et les quatre images. Le héros prend l'icône de
     l'onglet Héros, votre cellule celle de l'onglet Cellule. Ce qui vit garde sa gravure : les
     cellules filles (24 px, avec leur rang) et la Paroi (24 px). Le dessin de la défense n'est pas
     un bouclier mais une tour crénelée, pour ne pas ressembler à la gravure de la Paroi.
   - La fiche entière d'un combat dit qui contre qui en icônes et en noms, plus en phrase. Un
     combat entre deux autres joueurs, lu dans le fil de l'alliance, garde leurs deux noms : aucun
     camp n'y prend l'icône de votre cellule.
   - Rien ne disparaît : chaque chiffre de la fiche d'avant reste, en icône. Restent écrits les
     noms propres, les onglets et les boutons d'action (G-14).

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

- Les rapports en icônes : les textes qui ne servent plus quittent `@o27/data` (`story.when`, les
  sortes `story.kind.*` sauf le Léviathan, `story.duel.*`, `story.return.lost`,
  `reports.overflow`, `battle.keyTitle`, `battle.rulesTitle`) ; ceux des `aria-label` restent,
  et la légende ajoute les siens (`legend.*`), avec les gabarits qui assemblent une phrase sans
  ponctuation écrite dans le code (`story.then`, `story.range`, `story.times`,
  `battle.lineValue`, `battle.side`, `battle.shareOf`, `battle.each`). Les pertes d'un retour
  s'accordent désormais au nombre (« 1 cellule perdue »).
- La fiche entière d'un combat (`ui/BattleSheet.tsx`) se charge à la demande, comme le récit
  (F-15), et ses styles quittent `theme/app.css` pour `ui/BattleDetail.css`, réécrits aux
  jetons v3 : le premier chargement s'allège (styles de 19,0 à 18,4 Ko, code de 356,3 à
  355,3 Ko), et la dette F-09 de `theme/app.css` baisse.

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
`game/story-data.test.ts`, `game/story.test.ts`, `ui/JournalSheet.test.ts`. Pour les rapports en
icônes : `game/facts.ts`, `game/reportFacts.ts`, `game/battleDetail.ts`, `game/battleKey.ts`,
`ui/FactView.tsx`, `ui/IconLegend.tsx`, `ui/Facts.css`, `ui/LineIcon.tsx`, `ui/JournalSheet.tsx`,
`ui/Journal.css`, `ui/StoryReader.tsx`, `ui/Story.css`, `ui/StoryScene.tsx`, `ui/StoryScene.css`,
`ui/BattleDetail.tsx`, `ui/BattleDetail.css`, `ui/BattleSheet.tsx`, `ui/BattleFoeAt.tsx`,
`ui/BattleFoeAt.css`, `ui/BattleWindow.tsx`, `ui/OnDemandViews.tsx`, `theme/app.css`, et les tests
`game/facts.test.ts`, `ui/BattleWindow.test.ts`. `docs/identite/charte.md` (G-60, « où sont les
choses »), `docs/regles/interface.md`, `docs/regles/dette.json`. Dans
`packages/data/src/i18n/` : `fr/stories.ts`, `en/stories.ts`, `fr/heroes.ts`, `en/heroes.ts`,
`fr.ts`, `en.ts`, `fr/rivals.ts`, `en/rivals.ts`.

## À la fusion avec la branche des héros (20/12/2026)

- **Version 32, puis 33.** Les versions 29 et 30 (le coffre de plus, les recherches des héros) et
  la 31 (ce lot) ont été écrites chacune sur la forme de la 28. Aucune n'est sortie : la 32 les
  réunit, et le moteur ne relit plus 29 à 31 (`main` est à la 28 ; une partie de la 28 se relit
  sans coffre de plus et avec les trois recherches à 0). La 33 ajoute le compteur des coffres de
  plus ouverts (`heroes.bonusOpened`) et le bonus d'attaque gardé au départ d'une attaque
  (`Raid.attackPercent`). Exemples figés : `SAVE_V28`, `SAVE_V32` et `SAVE_V33`
  (`saves.fixture.ts`), relus par `saves.test.ts`.
- **Le pourcentage du héros** reste « avec lui, moins sans lui » : il compte donc la recherche
  qui renforce sa place (Férocité, Ténacité) et le plafond de 25 % de l'armée (ADR 0145). Testé
  dans `battle-hero.test.ts` ; l'attaque garde au départ ce pourcentage plafonné (`Raid.hero`).
