# ADR 0159 — Décisions du propriétaire du 23/12/2026 : l'accroche de la fiche de l'objectif

Date : 2026-12-23 · État : acceptée (demande et réponses du propriétaire du 23/12/2026, rapportées par la
session qui coordonne ; branche `objectif-textes`).
Remplace, dans la décision 1 de l'ADR 0147, la ligne d'astuce de l'écran de l'objectif (« Vous
naissez tout en bas, à 6 000 m de fond. ») et le texte de son bouton (« Descendre jusqu'à vous »).
Écrit quatre exceptions dans la charte (`docs/identite/charte.md`, règles G-14, G-32, G-33 et G-34).

Remplacé en partie par l'ADR 0184 (25/12/2026) : l'écran devient un film ; de l'accroche, il garde la
première phrase et le bouton « C'est parti ».

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le propriétaire a joint une capture de la fiche d'arrivée « L'objectif » : l'APEX gravé, le titre
« Sortir de l'eau, devenir l'APEX », les icônes du but (20, 27, « ? »), la phrase « Vous naissez
tout en bas, à 6 000 m de fond. » et le bouton « Descendre jusqu'à vous ». **Sa demande, mot pour
mot :**

> « On va changer les textes.
> Cinq cent joueurs qui ne veulent qu'une chose : être LE plus fort.
> Les abysses vous attendent, plongez y, formez une armée, dominez les autres et devenez le plus
> puissant Apex que la terre ait connue.
>
> Un jeu où seul le talent compte. Vous vous battez à armes égales et votre réussite ne dépend pas
> de votre porte monnaie.
>
> Voilà ce que j'aimerais voir sur la fiche. Corrige les fautes. Mets y les formes fais moi voir et
> envoie ça sur le site »

Aucune question ne lui a été posée avant : la demande vient de lui.

Le nombre de joueurs a ensuite changé deux fois. D'abord (le monde compte 500 places,
`BALANCE.world.organisms`), il a changé le premier paragraphe. La session qui coordonne n'a
rapporté que sa réponse. **Sa réponse, mot pour mot :**

> « Garde 400 joueurs et fais en sorte qu'il y en ait réellement 400 »

La fiche a donc dit « Quatre cents » le temps de cette branche, sans jamais être en ligne. La
session qui coordonne lui a alors posé quatre questions. **La question posée, mot pour mot
(écrite par Claude) :**

> « 1. Je garde « le » en gras plutôt qu'en capitales ? 2. J'accepte, sur cette fiche seulement, les
> mots « joueurs » et « armée » et la promesse « à armes égales » ? 3. Je passe le monde à 400
> places dès maintenant ? 4. Je règle le jeu pour que les trois contrôles d'équilibre repassent dans
> leurs limites ? »

**Sa réponse, mot pour mot :**

> « Fiche objectifs laissons 500. Marque 500. Et le serveur doit être a 500. On avait agrandi la
> carte non ? Le en gras et en majuscule c'est bien »

Il n'a rien dit de la question 2.

Le même jour, après avoir vu la fiche, il a changé le bouton. La session qui coordonne n'a rapporté
aucune question posée avant. **Sa demande, mot pour mot :**

> « Le bouton pour aller dans le jeu serait "c'est parti" »

## Décision

1. **La phrase de la profondeur laisse la place à trois paragraphes**, ses mots, les fautes
   corrigées comme il le demande (accords, traits d'union, ponctuation française, APEX en sigle,
   la Terre avec sa majuscule) :
   - « 500 joueurs qui ne veulent qu'une chose : être **LE** plus fort. »
   - « Les abysses vous attendent : plongez-y, formez une armée, dominez les autres et devenez le
     plus puissant APEX que la Terre ait connu. »
   - « Un jeu où seul le talent compte. Vous vous battez à armes égales : votre réussite ne dépend
     pas de votre porte-monnaie. »

   En anglais : « 500 players who want only one thing: to be **THE** strongest. », « The
   abyss awaits you: dive in, build an army, rule over the others and become the mightiest APEX
   the Earth has ever known. », « A game where only skill matters. You fight on equal terms: your
   success does not depend on your wallet. »

   Le nombre est en chiffres : il a écrit « Marque 500 » après avoir dicté « Cinq cent joueurs ».
   Le texte porte un trou (`{n}`) que la fiche remplit avec `BALANCE.world.organisms` (règle B-24).

   Le reste de la fiche ne change pas : l'APEX, le titre, les icônes. Le bouton change de texte
   (décision 6). La profondeur de naissance se lit toujours à la fin de la descente, sur l'écran
   de la naissance.

2. **« LE » est en gras et en capitales**, « THE » en anglais (« Le en gras et en majuscule c'est
   bien »). La graisse est celle d'un mot appuyé (700, G-41), dans la couleur du texte principal.
   Le texte marque le mot entre deux astérisques (`*LE*`), dans une seule clé (règle F-07), et ses
   capitales sont écrites dans le texte ; `game/emphasis.ts` le coupe en morceaux et la fiche le
   rend en `<strong>`.

3. **Les formes** (« Mets y les formes ») : trois paragraphes séparés par un espace de l'échelle
   (`--space-3`), sans cadre ni filet ni halo (charte, partie 2 ; G-46, G-49). Le premier, la
   phrase d'accroche, est un cran plus grand (`--font-size-4`) et dans la couleur du texte ; les
   deux autres restent dans la couleur douce (`--text-soft`, `--font-size-3`). Les lignes sont
   équilibrées (`text-wrap: balance`) pour qu'aucun mot ne reste seul en fin de paragraphe. La
   fiche s'ouvre par le haut, l'APEX entier. Sous 720 px de hauteur visible, les textes
   gardent leur taille, les espaces se resserrent d'un cran et l'APEX prend la place qui reste,
   jusqu'à 8rem de large. Mesuré, légende fermée, en français et en anglais, sans défilement :
   375 × 520, 375 × 553, 360 × 560, 375 × 667, 375 × 812, 1366 × 530, 1366 × 650 et 1440 × 900.
   Plus bas encore, ou à 320 × 568 en français (17 px de trop), la fiche déborde et défile.

4. **Quatre exceptions écrites dans la charte**, limitées à cette fiche :
   - G-14 (`arrival.descend`) : « C'est parti » ne dit pas ce qui va se passer (la descente
     commence), ce que G-14 demande à tout bouton de texte. Elle vient de sa demande, citée plus haut.
   - G-33 : les capitales de « LE » et « THE », pour ce seul mot de `arrival.pitchStrongest`. Elle
     vient de sa réponse, citée plus haut. Le contrôle (`packages/data/src/charte.test.ts`) ne
     compte qu'à partir de trois capitales : « LE » passait déjà, « THE » non. Il attend maintenant
     cette seule clé anglaise, et vérifie que le reste de la phrase ne crie pas ; toute autre
     clé en capitales est toujours refusée.
   - G-32 (`arrival.pitch*`) : l'accroche dit que le jeu se joue à armes égales et que la réussite
     ne dépend pas du porte-monnaie. C'est une promesse sur la conception du jeu, ce que G-32 refuse
     d'ordinaire.
   - G-34 (`arrival.pitch*`) : l'accroche garde ses mots « joueurs » et « armée », que le tableau
     des mots du jeu remplace ailleurs par « rival » et « cellules filles ».

   Les exceptions à G-32 et G-34 reposent sur le texte qu'il a dicté pour cette fiche (« Voilà ce
   que j'aimerais voir sur la fiche »). La question lui a été posée et il n'y a pas répondu : elles
   sont notre lecture, pas une phrase de lui sur la charte.

5. **Le monde reste à 500 places**, et la fiche le dit. `BALANCE.world.organisms` vaut
   déjà 500 : aucune donnée d'équilibre ne change. Le chantier « monde à 400 » est abandonné. Un
   test (`ui/Arrival.test.ts`) échoue si la fiche dit un autre nombre que celui des données.

6. **Le bouton dit « C'est parti »** au lieu de « Descendre jusqu'à vous ». La majuscule est celle
   de G-36. En anglais : « Let's go » au lieu de « Dive down to you » ; la traduction est de nous.
   Seul le texte change : le bouton lance toujours la descente, ou mène droit à la naissance avec
   « réduire les animations », et la clé `arrival.descend` et le repère `arrival-descend` gardent
   leur nom.

## Fichiers

- `packages/data/src/i18n/fr/arrival.ts`, `packages/data/src/i18n/en/arrival.ts` : la clé
  `arrival.tip` retirée, `arrival.pitchStrongest`, `arrival.pitchAbyss` et `arrival.pitchTalent`
  ajoutées, et le texte d'`arrival.descend`.
- `packages/client/src/ui/Arrival.tsx`, `packages/client/src/ui/Arrival.css`,
  `packages/client/src/ui/Arrival.test.ts` : la fiche et son test.
- `packages/client/src/game/emphasis.ts`, `packages/client/src/game/emphasis.test.ts` : le mot
  appuyé.
- `packages/client/src/game/arrivalScreen.ts`, `packages/client/src/game/arrival.test.ts` :
  `birthDepth`, qui ne servait qu'à la phrase retirée, est retirée ; son test lit le dernier palier
  de la descente.
- `packages/data/src/charte.test.ts` : l'exception de G-33, réduite à une clé et un mot.
- `docs/identite/charte.md` : les exceptions de G-14, G-32, G-33 et G-34, et le premier écran (§ 8).
- `packages/client/src/ui/ArrivalClock.test.ts`, `scripts/video/scenario.cjs` : un commentaire
  retiré dans chacun, parce qu'il nommait le bouton « Descendre ». Le second disait aussi pourquoi le
  film touche la cellule vingt-six fois : assez pour qu'elle propose de grandir.

Un seul fichier de la barrière (règle C-02) est touché : `docs/regles/dette.json`, à la baisse, par
`pnpm dette` (un commentaire de moins dans `arrivalScreen.ts`, parti avec `birthDepth`, et ceux qui
nommaient le bouton « Descendre »).

## Conséquences

- Le premier écran dit l'enjeu de la saison (être le plus fort parmi cinq cents) au lieu de la
  profondeur, qui se découvre pendant la descente.
- La mesure de l'écran ne change pas : les gestes `arriveApexFast`, `arriveApexSlow` et
  `arriveApexLate` (règle C-17) diront si la fiche, plus longue à lire, retient le joueur plus de
  cinq secondes.
- Une autre fiche qui voudrait appuyer un mot peut reprendre `emphasisParts` et l'astérisque.
