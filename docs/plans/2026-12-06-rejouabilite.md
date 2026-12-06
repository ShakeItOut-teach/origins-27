# Plan — rejouer sans refaire la même partie

Date : 2026-12-06 · Décision : ADR 0066 · Livre de règles : `docs/regles/`

Le propriétaire a retenu deux concepts : **les 27 chemins** (des fourches qui ouvrent et
ferment des branches) et **un océan neuf à chaque saison** (la graine du monde choisit la mer).
Lecture, à confirmer sur les maquettes (ADR 0066, décision 3) : ils remplacent le tirage
« dormante / favorisée » des évolutions. Ce plan les range en tâches.

**Comment s'en servir.** Une tâche = une branche courte partie de `origin/main`, dans un
sous-dossier de `C:\Users\thier\Desktop\origins-27` nommé comme elle
(`git -C main worktree add ..\<branche> -b <branche> origin/main`). Le test d'abord, puis le
code. `pnpm check` au vert. Puis le verdict de `chef-de-projet` (`pnpm gardien bon "…"`), la
fusion sur `main` et la vérification de la CI, qui met le jeu en ligne. On retire ensuite le
sous-dossier. Prendre une tâche dont tout ce qu'elle « attend » est fait.

**Les maquettes d'abord.** Une tâche qui change ce que le joueur voit ne part pas sur `main`
tant que le propriétaire n'a pas vu ses maquettes ou ses captures (téléphone et ordinateur) et
répondu. Sa réponse est recopiée mot pour mot dans un ADR « décisions du propriétaire ».

**Le hasard.** La graine du monde peut choisir la mer, la carte, la faune et les troupes de la
saison. Elle ne décide jamais de l'issue d'un combat ni des pertes (`B-25`, ADR 0018).

**Les mesures.** Chaque tâche qui ajoute une mécanique ajoute sa mesure (`C-17`), sans donnée
personnelle. La ligne « Mesure » dit laquelle.

**L'ordre proposé**, à faire valider par le propriétaire (ADR 0066, « ce qui reste à
trancher ») : les 27 chemins d'abord, avec leur première fourche pour la saison de janvier,
puis l'océan neuf. Deux mers peuvent être prêtes pour janvier si le temps le permet. Les
fourches des jours 10 et 16 suivent.

## Lot 1 — Les 27 chemins, première étape (visée : saison de janvier)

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
- **Pour janvier :** deux solutions, montrées toutes les deux au propriétaire. Livrer aussi la
  fourche du jour 16, qui porte le contre, ou donner un contre à la fourche du jour 4.
- **Terminé quand :** la spécification est écrite et chiffrée ; le journal d'équilibrage dit
  ce que les robots joueurs y gagnent ou y perdent ; le propriétaire a validé, sa réponse est
  dans un ADR.
- **Attend :** rien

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
- **Attend :** RJ-02 (la maquette de l'arbre sans point jaune est validée)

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
- **Attend :** RJ-01

### RJ-05 — La fourche à l'écran

- **Rôle :** `interface-senior`
- **Fichiers :** `packages/client` : l'écran de la fourche, la cellule et son caractère, les
  troupes et leurs gravures, l'annonce du calendrier (« Prochaine ouverture »)
- **Terminé quand :** l'écran suit la maquette validée ; le propriétaire a vu les captures au
  téléphone et à l'ordinateur et a répondu ; les tests d'interface passent.
- **Attend :** RJ-02, RJ-04

### RJ-06 — L'herbier des espèces au Muséum

- **Rôle :** `backend-senior`, puis `interface-senior`
- **Fichiers :** `packages/core/src/museum.ts`, le Muséum à l'écran
- **Terminé quand :** le Muséum garde, d'une saison à l'autre, les chemins qu'un joueur a
  menés au bout. Une espèce jamais faite est marquée « inédite ». Le propriétaire a vu la
  maquette.
- **Mesure :** le nombre d'espèces différentes par joueur, saison après saison ; ceux qui
  reviennent, selon leur chemin.
- **Attend :** RJ-04 ; peut venir après janvier

## Lot 2 — Les 27 chemins, fourches des jours 10 et 16

### RJ-07 — La fourche du jour 10 (percevoir)

- Comme RJ-02, RJ-04 et RJ-05 pour la deuxième fourche : maquettes, gravures, moteur,
  serveur, écran.
- **Mesure :** les espionnages faits avant une attaque, selon la branche.
- **Attend :** RJ-05

### RJ-08 — La fourche du jour 16 (le corps) et le contre complet

- Comme RJ-07 pour la troisième fourche. Le cycle entre les trois branches est complet.
- **Mesure :** la matrice des victoires entre les branches ; les 27 espèces prises.
- **Attend :** RJ-07, sauf si RJ-01 choisit de la livrer pour janvier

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

## Lot 4 — À côté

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

| Tâche | Concept    | Ce qui se voit | Pour janvier |
| ----- | ---------- | -------------- | ------------ |
| RJ-01 | 27 chemins | non            | oui          |
| RJ-02 | 27 chemins | maquettes      | oui          |
| RJ-03 | les deux   | oui            | oui          |
| RJ-04 | 27 chemins | non            | oui          |
| RJ-05 | 27 chemins | oui            | oui          |
| RJ-06 | 27 chemins | oui            | après        |
| RJ-07 | 27 chemins | oui            | après        |
| RJ-08 | 27 chemins | oui            | selon RJ-01  |
| RJ-10 | océan neuf | non            | si possible  |
| RJ-11 | océan neuf | maquettes      | si possible  |
| RJ-12 | océan neuf | non            | si possible  |
| RJ-13 | océan neuf | non            | si possible  |
| RJ-14 | océan neuf | oui            | si possible  |
| RJ-20 | ancien jeu | non            | sans objet   |
