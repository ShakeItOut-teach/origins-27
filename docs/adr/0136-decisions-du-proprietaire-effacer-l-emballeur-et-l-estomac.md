# ADR 0136 — Effacer l'Emballeur et l'Estomac des parties : la décision du propriétaire

Date : 2026-12-19 · État : accepté. La décision du propriétaire, du 19/12/2026, tient en un mot :
« efface ». La façon d'effacer (ce qui est rendu, le concours, le chantier suivant) est faite de
choix de Claude, marqués comme tels plus bas. L'ADR fait ce que l'ADR 0135 (partie 6) laissait
en attente : effacer des sauvegardes les niveaux des deux organites retirés. Elle suit la règle
B-20 (un état sauvegardé se relit toujours).

## Contexte : les mots du propriétaire

L'ADR 0135 (partie 6) a retiré l'Emballeur (`golgi`) et l'Estomac (`lysosome`) du jeu : on ne
les bâtit plus, ils n'ont plus d'effet. Leurs niveaux déjà bâtis restaient dans les parties, et
comptaient encore dans la puissance de la cellule.

Le 19/12/2026 à 02:04 (heure de Paris ; 01:04 UTC), la session qui coordonne la refonte lui a
écrit :

> « Une précaution : pour l'Emballeur et l'Estomac, je ne vais rien effacer des parties en cours,
> parce que le dépôt exige votre accord pour effacer des données de joueurs. Ils disparaîtront
> simplement des constructions possibles. »

Il a répondu, mot pour mot :

> « efface »

La session de coordination l'a lu dans sa conversation avec lui et l'a relevé, avec la question,
dans son carnet des paroles du propriétaire (`paroles-proprietaire-19-12.md`, hors dépôt). C'est
de ce carnet que l'agent `backend-senior`, auteur de ce changement, l'a recopié : il n'a pas vu la
conversation elle-même.

## La décision du propriétaire

Effacer des parties en cours les données de l'Emballeur et de l'Estomac. C'est tout ce qu'il
a dit ; le reste de cet ADR est le « comment ».

## Comment : les choix de Claude

L'ADR 0135 (partie 6) demandait de mettre les deux organites à 0 et de retirer de la file et du
chantier en cours ce qui les vise, « sans toucher à rien d'autre ». On s'en écarte sur quatre
points (rendre ce qui avait été payé, au besoin au-delà de la réserve ; garder la progression du
concours ; démarrer le chantier suivant ; rembourser aussi le cliché de présence), pour une seule
raison : ne pas faire payer au joueur un effacement qu'il n'a pas choisi.

La sauvegarde passe en **version 28**. Sa forme ne change pas : seul le numéro dit que
l'effacement a été fait. À la relecture d'une partie d'une version plus ancienne
(`withoutRetired`, `packages/core/src/save-organelles.ts`) :

1. les niveaux de l'Emballeur et de l'Estomac passent à 0, dans la partie et dans le cliché de
   présence (le bilan d'absence ne raconte que des organites qui montent : rien n'y change) ;
2. le chantier en cours, s'il vise l'un des deux, disparaît ; ceux de la file qui les visent
   aussi. Si le chantier en cours a disparu, le premier chantier gardé de la file démarre à
   l'instant de la partie (son `now`), avec la durée qu'il a alors. Le moteur ne fait démarrer
   le suivant de la file qu'à la fin d'un chantier (`startNext`, `advance.ts`) : sans cela, une
   file sans chantier en cours resterait bloquée ;
3. ce qui avait été payé pour eux est rendu :
   - pour la file, le prix noté dans la file (`paid`), exactement comme au retrait d'un chantier
     de la file (`unqueue`) ;
   - pour le chantier en cours, le prix noté par la minute d'annulation si elle est la sienne
     (la fenêtre se ferme alors : le prix vient d'être rendu) ; sinon, son prix recalculé
     (`levelCost`), car la partie ne garde pas ce qu'a coûté un chantier en cours ;
   - le cliché de présence (ce que le joueur avait à sa dernière visite) reçoit le même
     remboursement : sinon, l'écran du retour compterait l'argent rendu comme gagné pendant
     l'absence (`resourceFlows`, `absence.ts`) ;
4. le concours de la semaine garde la progression du joueur : quand son thème compte les
   organites (puissance), sa base baisse d'autant que le score, sans descendre sous zéro ;
5. rien d'autre ne change. Une partie de la version 28 ou plus récente n'est jamais retouchée :
   l'effacement et le remboursement ne se font qu'une fois.

### Rendu en entier, même au-delà de la réserve

La demande de la session de coordination (Claude, pas le propriétaire) parlait de rendre « dans
la limite de la réserve, comme pour une annulation ordinaire ». Le moteur, lui, rend tout lors
d'une annulation ordinaire : le retrait de la file (`unqueue`) et la minute d'annulation
(`undoStart`) ajoutent le prix à la réserve sans plafond, et la production ne réduit jamais un
stock déjà au-dessus du plafond (`produce`). Choix de Claude : suivre le moteur, car plafonner
aurait détruit des ressources que le joueur avait payées. Seule borne : le total ne dépasse pas le
plus grand entier sûr (une partie abîmée, règle B-31).

## Ce que ça change

- **Puissance de la cellule** (`cellPower`, `packages/core/src/power.ts`) : chaque niveau compte
  `BALANCE.power.perOrganelleLevel` (20). Une partie qui avait l'Emballeur au niveau 4 et
  l'Estomac au niveau 3 perd 7 × 20 = 140 points de puissance de cellule, et autant de
  puissance totale. Ce qu'elle avait en chantier ou en file ne comptait pas encore : rien de plus.
- **Classement** : il se lit sur la vitrine de chaque joueur (`humanCard`), réécrite à chaque
  visite et à chaque ordre (`showCard`, `play.ts`), et à la fermeture du monde (`freeze.ts`).
  Un joueur qui ne revient pas garde sa vitrine d'avant jusqu'à sa prochaine visite ; la partie
  figée à la fermeture du monde est relue, donc effacée, avant d'écrire le résultat de la saison.
- **Unité APEX du tournoi** (`apexUnit`) : elle vient de `cellPower` sur la partie figée, relue
  elle aussi : elle perd la même part.
- **Taille de la créature dessinée** : elle suit les niveaux d'organites ; la cellule rapetisse
  d'autant.
- **L'écran du retour** (bilan d'absence) : l'argent rendu n'y apparaît pas comme un gain,
  puisque le cliché de présence l'a reçu aussi ; il n'y apparaît pas du tout. Le joueur le voit
  dans sa réserve.
- **Robots** : ils partent de parties neuves (`createPlayer`), où les deux organites ne se bâtissent
  plus depuis l'ADR 0135. Aucun test des robots ne bouge, aucun seuil n'est touché.

## Le site resté ouvert

Un site d'avant ce changement sait relire la version 27, pas la 28. S'il reçoit une partie en
version 28, il la reconnaît comme plus récente que lui (`isNewerSave`, `refuseNewerState`), cesse
de dialoguer avec le serveur et propose de recharger la page (règle C-16, tâche R-06) : il ne
boucle pas. Rien à changer côté site.

## Contrôles

- Exemples figés (règle B-20) : `SAVE_V27_RETIRED`, une partie de la version 27 avec l'Emballeur
  au niveau 4, l'Estomac au niveau 3, l'Emballeur en chantier et une file mêlée ; `SAVE_V28`, ce
  que la version 28 en écrit (`packages/core/src/saves.fixture.ts`).
- Tests (`packages/core/src/save-retired.test.ts`) : la relecture et ce qui est rendu ; tout le
  reste identique avant et après ; le bilan du retour, inchangé par le remboursement ; une seule
  fois (relue deux fois, et une partie de la version 28 jamais retouchée) ; le prix de la minute
  d'annulation ; un chantier gardé ; une file vide ; le concours ; une partie abîmée (niveau
  absurde, entier trop grand). Chaque comportement a sa contre-épreuve : enlevé, son test échoue.
- `saves.test.ts` : la version 28 se relit et se réécrit à l'identique ; toutes les versions
  d'avant se relisent toujours.

## Risques

- **Le prix recalculé d'un chantier en cours** n'est pas forcément celui payé : les prix des rangs
  6 à 12 ont grandi (165 → 170 % par rang, ADR 0135) et les réductions du joueur (mutations,
  gènes, alliance) ont pu changer. Pour un Emballeur ou un Estomac en chantier vers le niveau 6
  ou plus, le joueur reçoit un peu plus qu'il n'a payé : (170 / 165)⁷ ≈ + 23 % au plus, à
  partir du niveau 12. La file, elle, rend le prix exact.
- **Les accélérateurs** déjà dépensés sur un chantier effacé ne reviennent pas : la partie ne
  les note pas.
- **Les vitrines des absents** gardent leur ancienne puissance jusqu'à leur retour.
- **Une partie abîmée** : `readQueue` et `readConstruction` (`player.ts`) ne bornent pas
  `toLevel`. Un niveau absurde dans la file peut faire tourner sans fin le calcul de durée
  (`levelDuration`) quand ce chantier démarre, à la fin du précédent comme ici à la relecture.
  Ce risque existait déjà ; il fera l'objet d'une tâche à part. Le prix recalculé du chantier en
  cours, lui, est borné (`topLevel`).
- La première vraie saison n'a pas commencé (prévue début janvier 2027) : en ligne, ce sont des
  parties d'essai.

## Conséquences

- Moteur : `save-organelles.ts` (`withoutRetired`), `player.ts` (version 28, la relecture passe
  par `withoutRetired`), `save-version.ts`, `types/state.ts`, `stats.ts` (`topLevel`, le plus
  haut niveau possible d'un organite, qui borne le prix recalculé).
- L'état est un seul champ JSON en base : aucune migration de la base.
- Les tests qui attendaient la version 27 attendent la 28.
