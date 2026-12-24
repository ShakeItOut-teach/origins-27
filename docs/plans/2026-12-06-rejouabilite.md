# Plan — rejouer sans refaire la même partie

Date : 2026-12-06 · Décisions : ADR 0066, ADR 0069 · Livre de règles : `docs/regles/`

Le propriétaire a retenu trois concepts : **les 27 chemins** (des fourches qui ouvrent et
ferment des branches), **un océan neuf à chaque saison** (la graine du monde choisit la mer)
et **les émergences cachées** (des paires secrètes de gènes, rebattues à chaque saison) (ADR
0066 et 0069). Ils remplacent le tirage « dormante / favorisée » des évolutions (ADR 0069,
décision 9). Ce plan les range en tâches.

**Comment s'en servir.** Une tâche = une branche courte partie de `origin/main`, dans un
sous-dossier de `C:\Users\thier\Desktop\origins-27` nommé comme elle
(`git -C main worktree add ..\<branche> -b <branche> origin/main`). Le test d'abord, puis le code.
`pnpm check` au vert. Puis la revue `/revue <branche>` close (`pnpm gardien bon "…"`), la fusion sur
`main` et la vérification de la CI, qui met le jeu en ligne. On retire ensuite le sous-dossier.
Prendre une tâche dont tout ce qu'elle « attend » est fait.

**Les maquettes d'abord.** Une tâche qui change ce que le joueur voit ne part pas sur `main`
tant que le propriétaire n'a pas vu ses maquettes ou ses captures (téléphone et ordinateur) et
répondu. Sa réponse est recopiée mot pour mot dans un ADR « décisions du propriétaire ».

**Le hasard.** La graine du monde peut choisir la mer, la carte, la faune et les troupes de la
saison. Elle ne décide jamais de l'issue d'un combat ni des pertes (`B-25`, ADR 0018).

**Les mesures.** Chaque tâche qui ajoute une mécanique ajoute sa mesure (`C-17`), sans donnée
personnelle. La ligne « Mesure » dit laquelle.

**Pas de date** (ADR 0069, décision 2). Le propriétaire a écrit « si ça va après janvier tant
pis, ne te préoccupe plus du temps de travail ». Tout est fait en entier ; ce qui n'est pas
prêt pour la saison de janvier vient après.

**L'ordre de travail** (notre lecture, ADR 0069) : les 27 chemins, puis l'océan neuf, puis les
émergences cachées, greffées sur les 27 chemins.

**Les trois fourches sortent ensemble** (notre lecture, ADR 0069). Leur code peut arriver sur
`main` avant, sans entrer dans la table de déblocage : une mécanique non débloquée n'existe pas
à l'écran et ses ordres sont refusés. RJ-09 les ouvre, quand les trois sont prêtes.

## Lot 1 — Les 27 chemins, la première fourche

### RJ-01 — Concevoir les 27 chemins en détail

- **Rôle :** `equilibrage`, avec `memoire-ancien-jeu`
- **Fichiers :** `docs/specs/2026-12-xx-les-27-chemins-design.md` ; une note dans
  `docs/specs/2026-11-24-calendrier-organites-evolutions-design.md` (section 3) qui renvoie à
  l'ADR 0066
- **À trancher :** les trois fourches et leurs neuf branches ; ce que chaque branche ouvre et
  ferme (troupe, caractère visible sur la cellule) ; les neuf troupes et leurs chiffres ; le
  contre entre branches (multiplicateur fixe, sans tirage). Il faut aussi régler :
  - le joueur arrivé tard, qui passe les fourches à son rythme ;
  - les rivaux simulés et les robots ;
  - le lien avec les gènes, les lignées et les neuf lignées d'APEX ;
  - les combos entre branches.
- **Terminé quand :** la spécification est écrite et chiffrée ; le journal d'équilibrage dit
  ce que les robots joueurs y gagnent ou y perdent ; le propriétaire a validé, sa réponse est
  dans un ADR.
- **Attend :** rien
- **Fait le 2026-12-06 :** `docs/specs/2026-12-06-les-27-chemins-design.md`, validée par
  l'ADR 0069 (ni A ni B : les trois fourches, un contre à chacune, jours 4, 9 et 17).

### RJ-02 — Maquettes de la fourche et messages des gravures

- **Rôle :** `interface-senior`
- **Fichiers :** hors du dépôt (`capture\rejouabilite\`), puis un artefact pour le propriétaire
- **Contenu :**
  - l'écran de la fourche, au téléphone et à l'ordinateur : trois branches, ce que chacune
    ouvre et ferme, le choix sans retour ;
  - la cellule avec son caractère ;
  - l'arbre de la recherche sans le point jaune ;
  - les messages pour les gravures des troupes de la première fourche, faites par le
    propriétaire avec son compte, comme pour les APEX (ADR 0065).
- **Terminé quand :** le propriétaire a vu les maquettes et répondu ; sa réponse est dans un
  ADR ; les gravures sont rangées hors du dépôt.
- **Attend :** RJ-01

### RJ-03 — Retirer le tirage « dormante / favorisée »

- **Rôle :** `backend-senior`, puis `interface-senior` pour l'arbre
- **Fichiers** (relevé du 06/12/2026 ; refaire la recherche de `seasonDraw`, `favoured` et
  `dormant` avant de commencer) :
  - moteur : `packages/core/src/evolutions.ts` (`seasonDraw`, `evolutionBonus`),
    `packages/core/src/index.ts`, `packages/core/src/types/result.ts` (le refus `"dormant"`) ;
  - données : `packages/data/src/balance.ts` et `schema.ts` (`dormantPerBranch`,
    `favouredPercent`), `ids.ts` (un commentaire), les textes `i18n/fr` et `i18n/en`
    (`cell.ts`, `tree.ts`) ;
  - robots : `packages/bots/src/human.ts` ;
  - interface : `packages/client/src/game/researchTree.ts`, `ui/ResearchTree.tsx` (le point
    jaune), `ui/ResearchTree.css`, `ui/TreeDetail.tsx`, `ui/EvolutionDetail.tsx`,
    `ui/EvolutionPanel.tsx`, `ui/AdvancedSheet.tsx` ;
  - les tests.
- **Terminé quand :** les douze évolutions s'expriment toutes, sans bonus de saison. Le point
  jaune et ses textes ont disparu. Les sauvegardes existantes se chargent. Le refus
  `"dormant"` s'échange entre le serveur et le client : une page restée ouverte sur l'ancienne
  version doit encore comprendre la réponse du serveur, et le nouveau client celle d'un
  serveur pas encore à jour (`C-16`). Le journal d'équilibrage note la mesure avant et après.
- **Mesure :** la répartition des évolutions exprimées, avant et après.
- **Attend :** RJ-02 (la maquette de l'arbre sans point jaune n'est pas refusée, ADR 0081)
- **Où on en est (moteur, données et robots, 08/12/2026, branche `rj-03-sans-tirage`).** Fait :
  - **moteur** : plus de `seasonDraw` ni de `SeasonDraw` ; `evolutionBonus(id, level)` donne le
    même effet dans tous les mondes ; `researchOffer` ne bloque plus d'évolution « dormante ».
    `battle.ts` ne lisait rien du tirage : il n'est pas touché ;
  - **données** : `dormantPerBranch` et `favouredPercent` retirés de `BALANCE` et du schéma ;
  - **robots** : ils expriment la moins avancée (plus la favorisée d'abord) ; un test vérifie
    qu'ils expriment les douze ;
  - **sauvegardes** : le tirage n'y était pas écrit (il se calculait depuis la graine du monde) ;
    RJ-03 ne change pas la forme de l'état ni la version de sauvegarde. Un test relit une
    partie d'avant (version 18), avec des niveaux sur une ancienne favorisée, et la réécrit
    comme la même partie sans ces niveaux, au numéro de version près ;
  - **serveur** (`packages/server`, `supabase/functions`) : il ne lisait rien du tirage ;
  - **la mesure** (journal d'équilibrage, entrée du 08/12/2026, RJ-03) : les robots expriment
    les douze, à un niveau près l'une de l'autre, toutes au niveau 10 au jour 22 (avant : neuf,
    au jour 18 ou 19). Leur puissance de fermeture monte de 57 % au monde 27, où Sobriété
    dormait, et baisse de 6 % en médiane dans les mondes de l'audit. Sobriété est signalée à
    `equilibrage` ; aucun chiffre n'est changé ici.
- **Le refus `"dormant"` (`C-16`).** Le moteur ne le produit plus, mais il reste dans
  `OrderErrorCode` (`packages/core/src/types/result.ts`, commenté) :
  - un nouveau site face à un serveur d'avant RJ-03 : le serveur refuse l'ordre avec
    `"dormant"` (réponse 200, `outcome.ok` faux) ; le site ne lit pas le motif, il reprend l'état
    du serveur (test `packages/client/src/game/remote.test.ts`) ;
  - un ordre refusé ainsi avant la mise à jour se rejoue tel quel (le serveur relit tout motif
    gardé, test `packages/server/src/repositories.test.ts`) ;
  - une page restée ouverte sur l'ancien site face au nouveau serveur : elle ne reçoit jamais
    `"dormant"` (le nouveau serveur ne le produit plus) et refuse elle-même, sans rien envoyer,
    ses anciennes dormantes. Jusqu'au rechargement, elle prévoit encore une favorisée
    une fois et demie plus forte ; le serveur fait foi et l'écran suit sa réponse. La forme de
    l'état ne change pas : rien ne lui propose de recharger ;
  - **quand le retirer** : dans une mise en ligne suivante, quand ce changement est en ligne
    (serveur et site) et que la saison en cours est effacée (ses ordres gardés, table `ordres`,
    peuvent porter ce motif). Le site n'affiche pas le motif d'un refus du serveur : aucun texte
    n'est gardé pour lui (`state.dormant` est retiré avec l'écran).
- **L'interface (`interface-senior`, 08/12/2026, même branche).** Faite en suivant la maquette
  « l'arbre sans point jaune » de RJ-02, que le propriétaire n'a pas refusée (ADR 0081) :
  - la phrase « Cette saison, dans chaque branche, une évolution dort… » a quitté le panneau
    des évolutions (`ui/EvolutionPanel.tsx`) ;
  - le point jaune « favorisée » (`ui/ResearchTree.tsx`, `.research-tree-favour`) et la forme
    « dormante » (`"dormant"` de `TreeLook`, règles `.is-dormant`) ont disparu ; le gène pas
    encore porté garde son allure pâle et pointillée (`.is-missing`) ;
  - le champ `favoured` de `TreeNode` et la prop `badge` de `TreeDetail` (avec sa pastille)
    sont retirés ;
  - les textes qui ne servaient plus, en français et en anglais : `label.seasonDraw`,
    `label.favoured`, `state.dormant`, `tree.caption.dormant`, `tree.state.runningFavoured` ;
  - le test `ui/EvolutionPanel.test.ts` rend le panneau dans cinq mondes, en français et en
    anglais : aucun mot du tirage, un seul cercle par médaillon (plus de pastille), et chacune
    des douze dit son niveau ;
  - la fenêtre « Aller plus loin » (`ui/AdvancedSheet.tsx`) : la ligne « Évolutions poussées —
    Au-delà du niveau 5 : n / m » compte maintenant sur douze (« / 12 », avant « / 9 ») ; le
    test `ui/AdvancedSheet.test.ts` le vérifie dans cinq mondes, en français et en anglais ;
  - les captures téléphone (375 × 812) et ordinateur (1280 × 800), en français et en anglais
    (l'arbre, la page entière, la fiche de Sobriété, la fenêtre « Aller plus loin » avec
    « / 12 »), sont rangées hors du dépôt, dans `capture/rejouabilite/rj-03-arbre/`, avec
    l'outil qui les refait et ses contrôles : douze médaillons, aucun mot du tirage, aucun
    défilement de côté, cibles de 44 px au moins, et le compte lu dans « Aller plus loin ».
    Pour atteindre cette fenêtre, l'outil prend une variante de la partie d'essai du jour 20
    (Noyau au niveau 15, deux évolutions au-delà du niveau 5).
- **Reste :** le verdict du gardien, puis la mise en ligne ; plus tard, retirer le code de
  refus `"dormant"` (plus haut, « quand le retirer »).
- **Suites (tâches à part, après RJ-03) :**
  - **Fait le 11/12/2026** (ADR 0093, branche `regle-entretien`). `equilibrage` : regarder Sobriété,
    qui pèse lourd maintenant qu'elle ne dort plus (journal, entrée RJ-03), et refaire au monde 27
    les mesures de RJ-04 à RJ-09, faites quand Sobriété et Enzymes y dormaient. **Mesuré le
    10/12/2026, aucun chiffre changé** (journal, entrée « Sobriété pesée ») : Sobriété domine les
    onze autres (+60 à +74 % de puissance aux jours 13 à 17, +43 à +98 % à la fermeture ; Enzymes
    +14 à +31 % aux jours 13 à 27, Réparation rapide +5 à +37 %). Cause : les réductions d'entretien
    s'additionnent (Noyau, Dormance, alliance, Sobriété) et passent le plancher de −75 % vers le
    jour 15. Décision du propriétaire demandée entre :
    - Sobriété à **−2 %** par niveau : son poids est coupé de moitié aux jours 9 à 13 et baisse
      encore de 6 à 14 points au jour 17 (la pile n'y est pas encore au plancher), mais rien ne
      change à partir du jour 21 (le plancher) ; elle reste loin devant. Puissance −19 à −21 %
      au jour 13, la même à la fermeture ;
    - Sobriété à **−1 %** par niveau : elle revient au niveau d'Enzymes (+14 à +15 % au jour 13),
      mais toute la saison y perd (−31 à −34 % de puissance au jour 13, −3 à −17 % à la
      fermeture ; récolteur du monde 27 du 26ᵉ au 34ᵉ rang), la Colonie repasse en tête du corps
      (6,1 à 7,4 points chez le récolteur), et une baisse en pleine saison ferait mourir de faim
      plus d'un quart de l'armée d'un joueur au jour 13 ;
    - ou la règle à `backend-senior` : chaque réduction d'entretien retirée de l'entretien déjà
      réduit (la règle de la Colonie, spécification des 27 chemins, partie 16, point 10, étendue
      à toutes) ; estimée, pas mesurée : Sobriété vers +32 à +43 %, mais les armées de tous
      fondraient d'un tiers environ.

    Le propriétaire a répondu « Règle, mesurée d'abord ». Règle mesurée (journal, entrée du
    11/12/2026). Seule, la règle coupe le poids de Sobriété par deux à trois (+24 % au jour
    13, +29 à +40 % à la fermeture), encore devant Enzymes de 6 à 16 points ; mais les armées
    perdent un tiers aux jours 13 à 21, et appliquée en pleine saison elle ferait mourir de faim
    un cinquième à un tiers de l'armée. Deux compensations mesurées : A, l'entretien de base de
    15 à 10 ; B, de 15 à 9 avec Sobriété à −2 % par niveau (Sobriété au niveau d'Enzymes). Les
    deux rendent la puissance d'aujourd'hui à 6 % près dès le jour 17, sans cellule morte même en
    pleine saison, gardent la Colonie à moins de 5 points de la Coque, mais grossissent l'armée
    des jours 1 à 4 de 50 % (A) ou 67 % (B).

    Une baisse forte se fait entre deux saisons (ou avec une règle de passage), jamais en
    pleine saison.

    Le propriétaire a répondu « La B ». **Fait** (ADR 0093 ; journal, entrée « L'entretien déjà
    réduit, livré ») : pour l'entretien seulement, les réductions se multiplient (`compoundPercent`,
    `packages/core/src/stats.ts`), le plancher de −75 % reste appliqué après ; l'entretien de base
    passe de 15 à 9, Sobriété de −3 à −2 % par niveau. Vérifié par les robots dans le code livré
    (graines 0 à 8, monde 27 et mondes de l'audit, trois rythmes) : les saisons sont exactement
    celles de la version B mesurée ; Sobriété pèse de +16 à +26 %, au niveau d'Enzymes au jour 21 ;
    Coque et Colonie à 3,9 points au plus (le souffle manque encore la cible certains jours,
    RJ-09) ; puissance à −4 à −13 % de celle d'aujourd'hui aux jours 13 à 17, +1 à +13 % à la
    fermeture ; aucune cellule morte de faim, même appliquée en pleine saison. Reste signalé : les
    durées et les coûts gardent l'addition et passent encore le plancher chez les robots ;

  - `backend-senior` : noter en ligne l'évolution choisie (`research:<évolution>` dans
    `usage_ordres`, comme `choosePath`), avec son test serveur, pour voir la répartition chez
    les vrais joueurs (`C-17`).

### RJ-04 — La fourche dans le moteur, les données et le serveur

- **Rôle :** `backend-senior`
- **Fichiers :**
  - `packages/data` : table de déblocage (jour d'ouverture, `B-23`), troupes, textes ;
  - `packages/core` : l'ordre « choisir sa branche », sans retour ; ses effets ; le contre ;
  - `packages/server` : l'ordre et sa validation ;
  - les sauvegardes (version) ;
  - les robots.
- **Terminé quand :**
  - l'ordre est testé par le serveur, pas seulement en local ;
  - un second choix est refusé ;
  - une branche fermée n'existe plus à l'écran et ses ordres sont refusés ;
  - même combat et trois graines donnent la même issue (`B-25`) ;
  - les robots choisissent une branche.
- **Mesure :** combien de joueurs prennent chaque branche, et à quel jour ; les victoires
  entre branches (le contre est-il juste ?).
- **Pas encore dans la table de déblocage :** la fourche n'ouvre qu'avec RJ-09.
- **Attend :** RJ-01
- **Construit le 2026-12-07** (branche `rj-04-fourche`) : la
  fourche du souffle seulement, fermée en ligne (`UNOPENED_ORDERS`, ADR 0077 acceptée). Les
  robots la jouent avec l'aperçu (`paths: true`) ; leur mesure est dans le journal
  d'équilibrage. La sauvegarde passe en version 16 (la 15 est celle de la teinte choisie, ADR 0075). Restent pour plus tard : les fourches du
  jour 9 et du jour 17 (RJ-07, RJ-08), la vitrine `paths` des humains (`HumanCard`, partie 14 de
  la spécification), le `weak` du détail des combats et l'écran (RJ-05), la requête qui lit les
  mesures en ligne (RJ-09).

### RJ-05 — La fourche à l'écran

- **Rôle :** `interface-senior`
- **Fichiers :** `packages/client` : l'écran de la fourche, la cellule et son caractère, les
  troupes et leurs gravures, l'annonce du calendrier (« Prochaine ouverture »)
- **Terminé quand :** l'écran suit la maquette validée ; le propriétaire a vu les captures au
  téléphone et à l'ordinateur et a répondu ; les tests d'interface passent.
- **À corriger à l'ouverture (F-01) :** `packages/client/src/ui/RivalsView.tsx` (la force
  annoncée d'un pillage) calcule la force annoncée d'un pillage avec `raidForce(party, rival.kind, …)`, sans la
  branche d'en face : une fois la fourche ouverte, l'écran annoncerait une autre force que celle
  du combat. Lui passer `rivalPaths(state, rival.id, maintenant)` (et la branche d'un humain,
  par sa vitrine).
- **À corriger à l'ouverture de la perception (F-01, RJ-07) :** `RivalsView.tsx` lit le niveau
  d'espion avec `receptorLevel(state)` ; le moteur juge avec `spyPower(state)`, qui ajoute les
  deux niveaux de l'Œil. Et `MapView.tsx` montre la durée d'une chasse avec `preyOffer(proie)` ;
  le moteur la compte avec `preyOffer(proie, state)`, 20 % plus courte avec la Boussole.
- **À corriger à l'ouverture du corps (F-01, RJ-09) :** `game/rivalReport.ts`
  (`rivalFacts`, affiché par `ui/RivalReport.tsx` sous `rival-seen-loot`) annonce le butin offert
  par la cible ; le Grand prédateur en range davantage au retour d'une attaque
  gagnée contre un organisme simulé, jamais d'un duel (`pathWonLoot`, ADR 0129 ; dans la limite
  de sa charge et de sa réserve).
- **À poser au propriétaire avec les captures :** « Cuirassée de craie » ressemble au nom de la
  troupe de rang 1 « Cuirassée » ; garder ou renommer (ADR 0081, question ouverte).
- **Attend :** RJ-02, RJ-04

### RJ-06 — L'herbier des espèces au Muséum

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Fichiers :** `packages/core/src/museum.ts`, le Muséum à l'écran
- **Terminé quand :** le Muséum garde, d'une saison à l'autre, les chemins qu'un joueur a
  menés au bout. Une espèce jamais faite est marquée « inédite ». Le propriétaire a vu la
  maquette.
- **Mesure :** le nombre d'espèces différentes par joueur, saison après saison ; ceux qui
  reviennent, selon leur chemin.
- **Attend :** RJ-04

## Lot 2 — Les 27 chemins, fourches des jours 9 et 17

### RJ-07 — La fourche du jour 9 (percevoir)

- Comme RJ-02, RJ-04 et RJ-05 pour la deuxième fourche : maquettes, gravures, moteur,
  serveur, écran.
- **Mesure :** les espionnages faits avant une attaque, selon la branche.
- **Attend :** RJ-05
- **Partie moteur construite le 2026-12-07** (branche `rj-07-fourche-perception`), fermée en
  ligne comme la fourche du souffle (`choosePath` reste dans `UNOPENED_ORDERS`, ADR 0077) :
  données et textes de la Boussole, de l'Œil et de l'Englobeuse (Magnétosomes, Ocelle,
  Pseudopodes) et de leurs troupes ; le choix au palier 9, après celui du souffle, sans retour ;
  les effets (trajets, espionnage et préavis de l'Œil, défense, butin, protéines de chasse) ; le
  contre ×2 / ×½ de la perception ; les branches des organismes ; la sauvegarde en version 17 ;
  les robots avec l'aperçu ; la mesure en ligne prévue (`sendRaid:<branche>:spied` ou
  `:blind`) ; la mesure des robots dans le journal d'équilibrage. Maquettes vues par le
  propriétaire (ADR 0081). **Restent :** les gravures des trois troupes et l'écran (RJ-05) ; la vitrine `paths`
  des humains, comme pour le souffle.

### RJ-08 — La fourche du jour 17 (le corps)

- Comme RJ-07 pour la troisième fourche.
- **Mesure :** la matrice des victoires entre les branches ; les 27 espèces prises.
- **Attend :** RJ-07
- **Partie moteur construite le 2026-12-07** (branche `rj-08-fourche-corps`), fermée en ligne
  comme les deux autres fourches (`choosePath` reste dans `UNOPENED_ORDERS`, ADR 0077) : données
  et textes de la Coque, de la Colonie et du Grand prédateur et de leurs troupes
  (Coccolithophore, Volvox, Cténophore ; à l'écran Cuirassée de craie, Sphère, Peigne) ; le choix
  au palier 11, après celui de la perception, sans retour ; les effets (défense, entretien,
  attaque) ; le contre ×2 / ×½ du corps, sans sorte de proie ; le corps des organismes, tiré
  après le souffle et la perception ; la sauvegarde en version 18 ; les robots avec l'aperçu, les
  27 espèces sur les graines 0 à 26 ; la mesure en ligne prévue (`choosePath:<corps>:<souffle>:<perception>`,
  et les trois fourches dans les duels) ; la mesure des robots dans le journal d'équilibrage.
  Maquettes vues par le propriétaire (ADR 0081 : le Grand prédateur a des mâchoires).
  **Restent :** les gravures des trois troupes et l'écran (RJ-05) ; la vitrine `paths` des humains ; **l'adaptation des organismes au corps**, qui demande
  au serveur un compte du corps le plus choisi par monde et par époque de douze heures (ou la
  vitrine `paths` avec l'heure de chaque choix), passé au moteur comme la foule : sans lui, le
  moteur ne peut pas la calculer de la même façon pour tous (spécification, partie 9) ; le
  robot « adaptatif ».

### RJ-09 — Ouvrir les trois fourches

- **Rôle :** `equilibrage`, puis `backend-senior`
- **Fichiers :** `packages/data` (la table de déblocage, `B-23` : paliers 7, 9 et 11) ;
  `docs/equilibrage/journal.md`
- **Terminé quand :**
  - les trois fourches entrent ensemble dans la table de déblocage ;
  - les robots jouent des saisons entières dans le vrai moteur, et le journal d'équilibrage
    le dit ;
  - l'écart de puissance entre les branches **sans risque** d'une même fourche tient sous
    6 points, toute la saison (cible changée par l'ADR 0079, décision 4 : une branche offensive,
    le Grand prédateur, a le droit de rapporter davantage à un joueur présent et n'y est pas
    tenue) ;
  - le Grand prédateur rapporte plus à qui attaque bien, avec plus de risque, sans malus de
    branche (ADR 0079, décisions 3, et ADR 0069, décision 7) ;
  - un joueur déjà au-delà du jour 4 quand la mise en ligne arrive passe ses fourches à son
    rythme (spécification, parties 8 et 14 ; `C-16`, `B-20`).
- **Retour au serveur d'avant :** depuis RJ-04, l'appareil écrit les troupes de branche (à 0)
  dans les groupes qu'il envoie (`sendHunt`, `sendRaid`…), depuis RJ-07 celles de la
  perception, et depuis RJ-08 celles du corps. Le serveur de chaque version les accepte (`.default(0)`), mais un serveur
  plus ancien que le site, au schéma strict, refuserait ces ordres (« invalid »). Revenir au serveur d'avant demande donc de revenir aussi au site d'avant, ou
  d'envoyer des groupes sans les clés à 0.
- **Mesure :** celles de RJ-04, RJ-07 et RJ-08, en ligne. La requête qui les lit compte les
  attaques sous `sendRaid` et `sendRaid:%` : depuis RJ-07, une attaque d'un joueur qui a pris sa
  perception est notée avec sa branche et « espionnée » ou « à l'aveugle ». Depuis RJ-08, le
  choix d'un corps est noté `choosePath:<corps>:<souffle>:<perception>` quand le souffle et la
  perception sont pris : un corps se compte sous `choosePath:<corps>` et `choosePath:<corps>:%`.
  Depuis RJ-09 (le butin du Grand prédateur), une attaque d'un joueur qui a pris son corps le
  dit **à la fin** de sa clé : `sendRaid:<perception>:spied:<corps>` ou `…:blind:<corps>`
  (`packages/server/src/community.ts`, testé dans `community.test.ts`). C'est un ajout, rien
  n'est renommé (C-16) : `sendRaid:%` et `sendRaid:<perception>:spied%` (ou `:blind%`)
  comptent toujours ces attaques. Les attaques des joueurs du Grand prédateur, jour par jour :

  ```sql
  select jour, sum(acceptes) as attaques, sum(refuses) as refusees
  from public.usage_ordres
  where type like 'sendRaid:%:greatPredator'
  group by jour
  order by jour;
  ```

  Pour comparer les corps : `split_part(type, ':', 4)` sur `type like 'sendRaid:%:%:%'`.
  Le butin de plus lui-même **n'est pas encore compté** : le résumé d'un duel garde ce que la
  cible a perdu, sans le bonus ; le score « butin » (`lootTaken`, classement « Pillards ») le
  contient, mêlé au reste. Reste à faire, avec son test serveur : un compteur de la partie
  (nouvelle version de sauvegarde) ou un champ du retour d'attaque.

- **Attend :** RJ-03, RJ-05, RJ-06, RJ-08
- **Où on en est (réglage des branches, 08/12/2026).** Fait, mesuré par les robots dans le vrai
  moteur (journal d'équilibrage, entrée RJ-09, graines 0 à 26) :
  - la Colonie est baissée, de −10 % à −2 % d'entretien (ADR 0079, décision 2). Au monde 27,
    elle reste en tête du corps, de 2,9 à 7,9 points devant la Coque. La cible de moins de
    6 points entre la Coque et la Colonie est tenue aux rythmes « dix » et agressif, pas chez le
    récolteur (6,3 à 7,9 points aux jours 21 à 27). Ces mesures datent du tirage de saison ;
    remesurées sans lui le 10/12/2026, la Colonie n'est plus nettement en tête (« Reste à
    faire », plus bas) ;
  - la suite 2 de l'audit des 27 chemins, que le propriétaire a reprise selon la session
    « Audit » (ADR 0079) : la Guetteuse passe de 4/11 à 3/7, la Verrière de 1/4 à 1/5. Au rythme
    « dix », dans deux séries de mondes, la perception et le souffle tiennent sous 6 points
    toute la saison. Au rythme agressif (monde 27) : la perception aussi ; le souffle jusqu'au
    jour 24, ses jours 26 et 27 ne se lisent pas (écarts de −32 % à +69 % d'une graine à
    l'autre). Le rythme récolteur n'a pas été mesuré pour ces deux fourches (il l'est depuis le
    10/12/2026, sans le tirage : plus bas).

  Reste à faire :
  - **remesuré sans le tirage le 10/12/2026** (journal, entrée « Sobriété pesée »), au monde 27,
    graines 0 à 26, rythmes « dix », agressif et récolteur. Écart le plus grand entre branches
    sans risque, en points (« dix » / agressif / récolteur) : perception 4,7 / 1,1 / 1,9 ;
    corps (Coque et Colonie) 1,7 / 3,0 / 2,3 ; souffle sous 6 points sauf trois jours : 14,5 au
    jour 27 (« dix ») et 10,4 au jour 21 (récolteur), la Fermentation seule le temps d'un jour
    (au jour 27, une zone anoxique sur la cellule ; le jour 21 n'est pas expliqué), et 6,0 au
    jour 27 (récolteur). **Avec la version B de l'entretien** (ADR 0093, remesuré le 11/12/2026
    dans le code livré, mêmes graines) : perception 4,2 / 1,7 / 2,1 ; corps 1,1 / 2,1 / 3,9 ; le
    souffle **manque la cible** un peu plus souvent : 6,5 à 6,6 points au jour 4, le jour du choix
    (5,1 avec l'addition : la Chimiosynthèse profite des armées plus grandes du début), 8,3 et 8,8
    aux jours 24 et 27 du « dix » (14,5 au jour 27 avec l'addition), 6,2 au jour 27 de l'agressif
    (5,9), 16,1 au jour 21 du récolteur (10,4) ; sous 6 points les autres jours ;
  - **la Colonie** n'est plus nettement en tête du corps au monde 27 : sans le tirage, la pile
    d'entretien touche le plancher vers le jour 15 et ses −2 % n'y ajoutent rien. La Coque mène tous
    les jours mesurés aux rythmes « dix » et agressif ; chez le récolteur, la Colonie mène aux jours
    18 (de moins de 0,1 point) et 24 (de 2,3 points). L'écart ne dépasse pas 3 points, dans un sens
    ou dans l'autre, et la cible tient aux trois rythmes. **Si Sobriété était passée à −1 %** sans
    autre règle, la Colonie repassait devant, de 3,9 à 7,4 points, cible manquée chez le récolteur
    tous les jours (RJ-03 « Suites »). La règle de la spécification (partie 16, point 10 : retirer
    son pourcentage de l'entretien déjà réduit) est **construite le 11/12/2026** (ADR 0093) : avec
    la version B, la Coque et la Colonie restent à 3,9 points au plus aux trois rythmes ;
  - **le pic de la Fermentation au jour 21 du récolteur** (monde 27) : à comprendre. Il monte de
    10,4 points (addition) à 16,1 avec la version B de l'entretien (Fermentation +14,6 %, seule) ;
    aucune zone anoxique ne couvre la cellule ce jour-là (vérifié le 10/12, graine 2) ;
  - **la Coque chez le récolteur** ne passe plus sous la saison sans corps qu'au jour 24
    (−2,2 %) ; elle finit à +1,7 % ;
  - **le Grand prédateur** (ADR 0079, décision 3) : **la règle est construite** le 08/12/2026
    (branche `rj-09-grand-predateur`, spécification partie 16, point 9), fermée en ligne
    comme sa fourche : le butin d'une attaque **gagnée** grandit de `wonLootPercent` (+25 %,
    une estimation), au retour du groupe (`raidBack`), pour un pillage comme pour un duel ;
    jamais en défense, en récolte, en chasse ni sur une attaque perdue ; la charge des
    survivantes et la place en réserve restent des limites. Le bonus lit la branche au retour
    du groupe ; il compte dans `lootTaken`, donc dans le classement « Pillards ». Les attaques
    des joueurs du Grand prédateur se comptent en ligne. **Restent** : régler le chiffre par la
    mesure ; compter le butin de plus lui-même (aujourd'hui, rien ne le note : voir
    « Mesure » ci-dessus et le journal d'équilibrage) ; le robot pillard ne sait pas encore
    qu'il peut prendre plus (il prévoit sa place pour le butin offert, avec 30 % de marge) ;
    l'écran, à l'ouverture (RJ-05), qui annonce le butin d'une attaque (F-01) ;
  - **le mesurer** : les robots ne peuvent mesurer ni ce gain ni le risque. Leurs réserves de
    sucre et de briques sont pleines à la fin de chaque jour à partir du jour 17, leur armée suit
    un budget d'entretien, et ils n'envoient que des groupes bien plus forts que la garde :
    un butin de pillage augmenté de 60 % ne leur rapporte rien, et ils ne perdent aucun
    pillage. Il faut des robots qui dépensent leur butin (une armée nourrie par le pillage) et
    qui prennent un vrai risque (suite 1 de l'audit, branche `risque-attaque`), puis les
    mesures en ligne ;
  - **la Boussole** : son avantage (trajets −20 %) ne se voit pas dans la puissance, et les
    robots ne s'en servent pas (autant de chasses avec ou sans). À mesurer par le temps gagné :
    sorties faites par jour, ressources rapportées par heure de connexion ;
  - l'ouverture elle-même (la table de déblocage), et les autres conditions ci-dessus.

## Lot 3 — Un océan neuf à chaque saison

### RJ-10 — Concevoir les six mers

- **Rôle :** `equilibrage`, avec `memoire-ancien-jeu`
- **Fichiers :** `docs/specs/2026-12-xx-un-ocean-neuf-design.md`
- **À trancher :**
  - pour chaque mer : la forme de la carte, ses courants et ses sources ;
  - la faune et ses faiblesses ;
  - les deux troupes de la saison (douze en tout) ;
  - le lien avec les zones de l'océan, les événements, la crise et le monde partagé ;
  - ce que tous voient dès le premier jour (l'Atlas de la saison) ;
  - comment les mers croisent les 27 chemins (une Chimiosynthèse dans une mer sans sources ?).
- **Terminé quand :** spécification chiffrée, validée par le propriétaire, sa réponse dans un
  ADR.
- **Attend :** RJ-01 (pour que les deux concepts se répondent)

### RJ-11 — Maquettes de l'Atlas de la saison et gravures des troupes de mer

- **Rôle :** `interface-senior`
- Maquettes de l'Atlas de la saison et de la carte de deux mers ; messages pour les douze
  gravures, faites par le propriétaire.
- **Attend :** RJ-10

### RJ-12 — Le générateur de mers

- **Rôle :** `backend-senior`
- **Fichiers :** `packages/core/src/world.ts`, `ocean.ts`, `gather.ts` (les gisements),
  `events.ts` ; `packages/data`
- **Terminé quand :**
  - la graine du monde choisit la mer et fabrique sa carte, la même pour tous les joueurs du
    monde ;
  - tests à graine fixe ;
  - aucun combat ne dépend du tirage (`B-25`) ;
  - un monde déjà ouvert garde sa carte et sa faune : le générateur ne vaut que pour les
    mondes ou les saisons créés ensuite. Une mise en ligne en pleine saison ne déplace aucun
    gisement sous les joueurs (`C-16`, `B-20`).
- **Mesure :** le jour où l'on atteint chaque zone, mer par mer ; les joueurs qui reviennent
  la saison suivante, selon la mer qu'ils ont jouée.
- **Attend :** RJ-10

### RJ-13 — La faune et les troupes de la saison

- **Rôle :** `backend-senior`, puis `equilibrage`
- **Terminé quand :** proies, prédateurs et troupes de chaque mer existent dans les données et
  le moteur ; les ordres sont testés par le serveur ; les robots les utilisent ; un monde déjà
  ouvert garde sa faune (`C-16`, `B-20`).
- **Mesure :** les troupes formées, mer par mer ; les victoires de chaque troupe contre chaque
  proie ; l'usage des troupes de la saison.
- **Attend :** RJ-12

### RJ-14 — L'Atlas de la saison et la mer à l'écran

- **Rôle :** `interface-senior`
- **Terminé quand :** l'écran suit les maquettes validées ; le propriétaire a vu les captures ;
  la carte se lit dans chaque mer.
- **Attend :** RJ-11, RJ-13

## Lot 4 — Les émergences cachées

### RJ-15 — Concevoir les émergences cachées

- **Rôle :** `equilibrage`, avec `memoire-ancien-jeu`
- **Fichiers :** `docs/specs/2026-12-xx-les-emergences-cachees-design.md`
- **À trancher :**
  - combien de paires secrètes, et de quoi elles sont faites (gènes, branches des 27
    chemins, ou les deux) ;
  - ce que chaque forme fait naître (effet, caractère dessiné, troupe ou non) ;
  - comment la graine de la saison les rebat, la même pour tout le monde, sans jamais
    décider d'un combat (`B-25`) ;
  - les indices : comment on cherche sans tout essayer au hasard ;
  - la Gazette (le premier qui en trouve une) et le Muséum ;
  - la forme qui « vous a échappé » quand une fourche a fermé le partenaire, comme dans
    l'ancien jeu.
- **Terminé quand :** spécification chiffrée, validée par le propriétaire, sa réponse dans un
  ADR.
- **Attend :** RJ-01

### RJ-16 — Maquettes des émergences et messages des gravures

- **Rôle :** `interface-senior`
- La naissance d'une forme, l'annonce de la Gazette, la page du Muséum ; les messages pour les
  gravures, faites par le propriétaire.
- **Attend :** RJ-15

### RJ-17 — Les émergences dans le moteur, les données et le serveur

- **Rôle :** `backend-senior`
- **Terminé quand :** les paires sont tirées par la graine de la saison, tests à graine fixe ;
  une forme naît quand ses deux parties sont réunies ; la Gazette nomme le premier ; les
  ordres sont testés par le serveur ; les robots les trouvent parfois ; un monde déjà ouvert
  garde ses paires (`C-16`, `B-20`).
- **Mesure :** le jour où chaque forme est trouvée pour la première fois, monde par monde ;
  combien de joueurs en trouvent au moins une.
- **Attend :** RJ-15, RJ-09

### RJ-18 — Les émergences à l'écran

- **Rôle :** `interface-senior`
- **Terminé quand :** l'écran suit les maquettes validées ; le propriétaire a vu les captures ;
  les tests d'interface passent.
- **Attend :** RJ-16, RJ-17

## Lot 5 — À côté

### RJ-20 — L'inventaire de l'ancien jeu complété

- **Rôle :** `memoire-ancien-jeu`
- **Fichiers :** `docs/ancien-jeu/inventaire.md`
- **Constat :**
  - l'inventaire n'a aucune ligne pour les émergences cachées, les souches de départ ni la
    carte tirée par graine ;
  - la ligne 18 (« Arbre d'évolution à embranchements, voies offensives qui se battent en
    cycle », partiel) est à préciser : elle doit renvoyer aux 27 chemins (ADR 0066) ;
  - la ligne 28 (« Héros », partiel) est à préciser : elle doit nommer les dix formes de combat
    du héros, qui n'y sont pas.
- **Terminé quand :** les trois manques ont chacun leur ligne et leur place (reprise ici, à
  placer, ou écartée par une décision écrite) ; les lignes 18 et 28 sont précisées.
- **Attend :** rien

## Traçabilité

| Tâche | Concept    | Ce qui se voit | État                                                                                                                     |
| ----- | ---------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| RJ-01 | 27 chemins | non            | fait                                                                                                                     |
| RJ-02 | 27 chemins | maquettes      | maquettes vues, réponses dans l'ADR 0081 ; gravures à faire                                                              |
| RJ-03 | 27 chemins | oui            | moteur, données, robots et écran faits ; verdict du gardien et mise en ligne à faire                                     |
| RJ-04 | 27 chemins | non            | construit, fermé en ligne (ADR 0077)                                                                                     |
| RJ-05 | 27 chemins | oui            | à faire                                                                                                                  |
| RJ-06 | 27 chemins | oui            | à faire                                                                                                                  |
| RJ-07 | 27 chemins | oui            | moteur construit, fermé ; écran à faire                                                                                  |
| RJ-08 | 27 chemins | oui            | moteur construit sans l’adaptation des organismes, fermé ; adaptation, robot adaptatif, vitrine `paths` et écran à faire |
| RJ-09 | 27 chemins | oui            | branches sans risque réglées ; Grand prédateur, mesures du risque et ouverture à faire                                   |
| RJ-10 | océan neuf | non            | à faire                                                                                                                  |
| RJ-11 | océan neuf | maquettes      | à faire                                                                                                                  |
| RJ-12 | océan neuf | non            | à faire                                                                                                                  |
| RJ-13 | océan neuf | non            | à faire                                                                                                                  |
| RJ-14 | océan neuf | oui            | à faire                                                                                                                  |
| RJ-15 | émergences | non            | à faire                                                                                                                  |
| RJ-16 | émergences | maquettes      | à faire                                                                                                                  |
| RJ-17 | émergences | non            | à faire                                                                                                                  |
| RJ-18 | émergences | oui            | à faire                                                                                                                  |
| RJ-20 | ancien jeu | non            | à faire                                                                                                                  |
