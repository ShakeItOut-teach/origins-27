# ADR 0159 — Décisions du propriétaire du 23/12/2026 : l'accroche de la fiche de l'objectif

Date : 2026-12-23 · État : acceptée (demande du propriétaire du 23/12/2026, rapportée par la
session qui coordonne ; branche `objectif-textes`).
Remplace, dans la décision 1 de l'ADR 0147, la ligne d'astuce de l'écran de l'objectif (« Vous
naissez tout en bas, à 6 000 m de fond. »). Écrit deux exceptions dans la charte
(`docs/identite/charte.md`, règles G-32 et G-34).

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

Ensuite, à propos du nombre de joueurs (le monde compte aujourd'hui 500 places,
`BALANCE.world.organisms`), il a changé le premier paragraphe. La session qui coordonne n'a
rapporté que sa réponse. **Sa réponse, mot pour mot :**

> « Garde 400 joueurs et fais en sorte qu'il y en ait réellement 400 »

## Décision

1. **La phrase de la profondeur laisse la place à trois paragraphes**, ses mots, les fautes
   corrigées comme il le demande (accords, traits d'union, ponctuation française, APEX en sigle,
   la Terre avec sa majuscule), et quatre cents joueurs au lieu de cinq cents, comme il l'a dit
   ensuite :
   - « Quatre cents joueurs qui ne veulent qu'une chose : être **le** plus fort. »
   - « Les abysses vous attendent : plongez-y, formez une armée, dominez les autres et devenez le
     plus puissant APEX que la Terre ait connu. »
   - « Un jeu où seul le talent compte. Vous vous battez à armes égales : votre réussite ne dépend
     pas de votre porte-monnaie. »

   En anglais : « Four hundred players who want only one thing: to be **the** strongest. », « The
   abyss awaits you: dive in, build an army, rule over the others and become the mightiest APEX
   the Earth has ever known. », « A game where only skill matters. You fight on equal terms: your
   success does not depend on your wallet. »

   Le reste de la fiche ne change pas : l'APEX, le titre, les icônes, le bouton. La profondeur de
   naissance se lit toujours à la fin de la descente, sur l'écran de la naissance.

2. **« LE » est appuyé par la graisse, pas par les capitales.** La règle G-33 interdit les
   capitales écrites pour crier ; G-41 permet la graisse 700 pour « un mot appuyé ». Le mot s'écrit
   donc « le », en gras et dans la couleur du texte principal. Le texte le marque entre deux
   astérisques (`*le*`), dans une seule clé, pour que chaque langue choisisse son mot appuyé
   (règle F-07) ; `game/emphasis.ts` le coupe en morceaux et la fiche le rend en `<strong>`.

3. **Les formes** (« Mets y les formes ») : trois paragraphes séparés par un espace de l'échelle
   (`--space-3`), sans cadre ni filet ni halo (charte, partie 2 ; G-46, G-49). Le premier, la
   phrase d'accroche, est un cran plus grand (`--font-size-4`) et dans la couleur du texte ; les
   deux autres restent dans la couleur douce (`--text-soft`, `--font-size-3`). Les lignes sont
   équilibrées (`text-wrap: balance`) pour qu'aucun mot ne reste seul en fin de paragraphe. La
   fiche tient sans défilement sur un téléphone de 375 × 667.

4. **Deux exceptions écrites dans la charte**, limitées à ces trois textes (`arrival.pitch*`) :
   - G-32 : l'accroche dit que le jeu se joue à armes égales et que la réussite ne dépend pas du
     porte-monnaie. C'est une promesse sur la conception du jeu, ce que G-32 refuse d'ordinaire ;
     le propriétaire l'a voulue sur cette fiche.
   - G-34 : l'accroche garde ses mots « joueurs » et « armée », que le tableau des mots du jeu
     remplace ailleurs par « rivaux » et « cellules filles ».

   Ces deux exceptions sont notre lecture de sa demande (« Voilà ce que j'aimerais voir sur la
   fiche »), pas une phrase de lui sur la charte.

5. **« Quatre cents » deviendra vrai par un autre chantier.** Le nombre est écrit en lettres,
   comme il l'a écrit. La seconde moitié de sa réponse (« fais en sorte qu'il y en ait réellement
   400 ») est une suite à venir, que la session principale prend en charge : ramener le monde à
   400 (`BALANCE.world.organisms`, aujourd'hui 500), avec un test qui relie ce chiffre à la
   phrase de la fiche. D'ici là, la fiche dit 400 et le monde compte 500 places.

## Fichiers

- `packages/data/src/i18n/fr/arrival.ts`, `packages/data/src/i18n/en/arrival.ts` : la clé
  `arrival.tip` retirée, `arrival.pitchStrongest`, `arrival.pitchAbyss` et `arrival.pitchTalent`
  ajoutées.
- `packages/client/src/ui/Arrival.tsx`, `packages/client/src/ui/Arrival.css`,
  `packages/client/src/ui/Arrival.test.ts` : la fiche et son test.
- `packages/client/src/game/emphasis.ts`, `packages/client/src/game/emphasis.test.ts` : le mot
  appuyé.
- `packages/client/src/game/arrivalScreen.ts`, `packages/client/src/game/arrival.test.ts` :
  `birthDepth`, qui ne servait qu'à la phrase retirée, est retirée ; son test lit le dernier palier
  de la descente.
- `docs/identite/charte.md` : les exceptions de G-32 et G-34.

Aucun fichier de la barrière (règle C-02) n'est touché.

## Conséquences

- Le premier écran dit l'enjeu de la saison (être le plus fort parmi quatre cents) au lieu de la
  profondeur, qui se découvre pendant la descente.
- La mesure de l'écran ne change pas : les gestes `arriveApexFast`, `arriveApexSlow` et
  `arriveApexLate` (règle C-17) diront si la fiche, plus longue à lire, retient le joueur plus de
  cinq secondes.
- Une autre fiche qui voudrait appuyer un mot peut reprendre `emphasisParts` et l'astérisque.
