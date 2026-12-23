# ADR 0160 — Les fiches de la Carte passent devant les onglets

Date : 2026-12-23 · État : proposé (branche `fiche-devant-onglets`). Précise l'ADR 0143 (la carte
en v3) et l'ADR 0062 (la barre des onglets, devant l'océan). De la barrière, seul
`docs/regles/dette.json` change, à la baisse.

## Ce que le propriétaire a dit

Le 23/12/2026, avec une capture de son téléphone où la barre des onglets couvre le bouton d'envoi
d'un gisement, mot pour mot :

> « On a pas accès à la barre du bas. Elle doit venir au dessus des onglets du bas pour proposer
> le trajet et disparaît quand on clic à côté ou sur la croix »

Ce qui n'est pas entre guillemets n'est pas de lui.

## La cause

La coupe (`.cut`, `ui/OceanCut.css`) est posée en `position: fixed`, à la couche `--layer-ocean`
(6) : elle fait son propre empilement. Une fiche rendue dedans porte la couche du voile
(`--layer-veil`, 10), mais cette couche ne compte qu'à l'intérieur de la coupe. À l'écran, tout ce
que la coupe contient vaut 6, sous la barre des onglets (`--layer-tabs`, 7), qui reste devant
exprès : on change d'onglet de partout (ADR 0062).

Toutes les fiches de la carte étaient touchées : lieu, proie, prédateur, rival, gisement,
remontée, déménagement, la fenêtre de la récolte automatique et celle d'une remontée ou de l'océan
qui s'ouvre. Un toucher sur un onglet changeait d'onglet au lieu de fermer la fiche.

## Décision

1. **Ce qui s'ouvre sur la carte se rend à côté de la coupe, jamais dedans.** `OceanCut` rend la
   coupe, puis, après elle, `CutOverlays` : son menu, ses fiches, ses fenêtres. Le voile retrouve
   ainsi sa vraie couche, devant l'en-tête et les onglets, comme sur les autres pages.
2. **Un outil posé sur la coupe n'ouvre pas de fenêtre lui-même.** Le bouton de la récolte
   automatique, rangé dans le coin de la coupe, demande la sienne à `OceanCut` (`onNotice`).
3. **Le menu et la fiche de la carte se ferment pour de bon quand la carte se cache.** Le menu était
   caché avec la coupe ; à côté d'elle, il se verrait sur l'onglet suivant (les touches 1 à 5
   changent d'onglet sans toucher l'écran). La fiche d'où l'on ouvre la Vacuole ne revient pas
   seule au retour sur la Carte (G-18). Un seul crochet porte cette règle, `useKeptOpen`
   (`game/keptOpen.ts`) : les réglages de la lame et le menu du noyau passent par lui. La fenêtre de
   la récolte automatique n'y passe pas : c'est la fermer qui enregistre « J'ai compris ».
4. **Une fenêtre à la fois** (G-18) : le moment mis en scène attend que ni une fiche, ni la fenêtre
   de la récolte automatique, ni le menu de la carte ne soit ouvert ; il reste dans le fil de la
   coupe et paraît à leur fermeture.
5. **Le menu de la carte a sa couche**, `--layer-menu` (8), entre les onglets (7) et le voile (10) :
   devant les onglets, derrière toute fenêtre. À la couche des tutos (70), hors de la coupe, il
   passerait devant une fenêtre qui s'ouvre seule (un raid, le bilan du retour) et resterait
   touchable. Le menu du noyau garde la sienne : sa place devant une fenêtre se traite à part.
6. **Le focus suit ce qu'on choisit** (F-11, F-12). « Déménager » rend le focus au bouton qui a
   ouvert le menu avant que la fiche s'ouvre : la fiche le lui rend en se fermant. Le tableau ou la
   coupe choisis dans le menu, et « Voir la coupe » du tableau, posent le focus dans la vue qui
   s'ouvre (`game/refocus.ts`, commun au menu du noyau), sans faire défiler la carte. Une vue
   chargée à la demande peut arriver quelques images plus tard : on l'attend soixante images au plus.

Écartés : monter la couche de l'océan au-dessus des onglets (on ne changerait plus d'onglet depuis
la carte) ; un portail React dans `ui/Dialog.tsx` (il déplacerait toutes les fiches du jeu, dont
celles du bandeau de droite et les réglages de la lame, qui dépendent de leur place, pour un piège
que seule la coupe tend).

## Les autres écrans

Chaque composant qui ouvre une fiche ou une fenêtre a été relu, avec les couches de ses parents.
La coupe était la seule à tendre ce piège. L'en-tête (couche 4) et la lame rendent déjà leurs
fiches à côté d'eux ; le bandeau de droite, sur un écran large (couche 4), monte à 50 dès qu'il
porte un voile (`.hub:has(.veil)`, `theme/app.css`) ; les pages d'onglet ne font pas d'empilement.

## Ce que cela change à côté

- Le bandeau d'arrivée posé sur la carte (couche 7) et le grand bouton de l'instant du combat
  (`.strike`, couche 9) passent sous une fiche de la carte, comme sous les fiches des autres
  onglets. Ils passaient devant.
- Conséquence pour une chasse : pendant les 8 secondes où l'on peut frapper, ce bouton est caché si
  la fiche d'une autre cible est ouverte (en entier au téléphone). Fermer la fiche le rend, et la
  fiche de la cible attaquée porte son propre bouton. Il reste dessous exprès : devant la fiche, il
  couvrirait le bouton d'envoi, la panne que cet ADR corrige. Pendant un raid, la bulle à attraper
  (`.bubble`, couche 12) reste devant la fiche ; seul le texte qui l'annonce est caché.
- Les touches + et − n'agrandissent plus la carte derrière une fiche ouverte.

## Ce qu'on vérifie

- `src/ui/OceanCutLayers.test.ts`, à chaque `pnpm check` : la couche à l'écran de la fiche d'un
  rival, de son bouton, de son voile et du moment mis en scène, lue dans la page rendue et dans les
  feuilles de style, est au-dessus de celle des onglets ; la coupe reste dessous ; le menu de la
  carte est entre les onglets et le voile ; le moment attend son tour.
- `src/ui/OceanCutHeld.test.ts`, `src/ui/CutMenu.test.ts`, `src/ui/CellStageHeld.test.ts` et
  `src/game/keptOpen.test.ts`, de même : ce qui se ferme pour de bon avec l'écran, la fenêtre de la
  récolte automatique à côté de la coupe et son « J'ai compris », le focus après chaque choix.
- `scripts/essais/fiches-devant-onglets.cjs`, dans un vrai navigateur, à la main (la CI n'en a pas
  encore, F-22) : à quatre tailles d'écran, sur la coupe, les fiches d'un lieu, d'une proie, d'un
  prédateur, d'un rival, d'un gisement, de la remontée et du déménagement (par le menu de la carte),
  la fenêtre de la récolte automatique et celle de l'océan qui s'ouvre ; depuis le tableau, celle
  d'un gisement. Le doigt posé au milieu de chaque bouton touche ce bouton, posé sur un onglet il
  touche la fiche ou son voile, jamais l'onglet. La croix, un toucher à côté (sur un onglet que le
  voile couvre, s'il y en a un) et Échap la ferment sans quitter la carte et rendent le focus au
  bouton qui l'a ouverte ; la fenêtre de l'océan, qui ne s'ouvre qu'une fois, n'essaie que le
  toucher à côté. Le menu de la carte ne suit pas sur un autre onglet et ne revient pas avec elle.
  Ne sont pas ouvertes par l'essai : la case choisie d'un appui long, la fenêtre d'une remontée, les
  autres lignes du tableau. Un serveur du jeu ouvert :
  `node scripts/essais/fiches-devant-onglets.cjs [adresse] [dossier des captures] [port]`.
- `scripts/essais/partie.cjs` prépare la partie d'essai de cet essai et de `cellule-fixe.cjs`
  (ADR 0149). Les essais recopient des clés du client, et rien ne suit leur nom tout seul :
  - `o27.partie-essai.v1` (`TRIAL_SAVE_KEY`, `game/speed.ts`) : si elle change, le palier n'est
    plus forcé, et les deux essais échouent (« palier … au lieu de … ») ;
  - `o27.langue` (`LANG_KEY`, `game/text.ts`) : si elle change, la page prend la langue de
    l'appareil, et aucun contrôle ne le voit ;
  - `o27.cellule-vue.v1` (`CELL_VIEW_KEY`, `game/slideLook.ts`), dans `cellule-fixe.cjs` : si elle
    change, la vue retombe sur le monde, et seule la variante « tableau » échoue ;
  - `o27.coupe.v1` (`CUT_MEMORY_KEY`, `game/cutMemory.ts`), dans `fiches-devant-onglets.cjs` : si
    elle change, la coupe s'ouvre au lieu du tableau, et le gisement du tableau échoue ;
  - `o27.onglets.v1` (`TABS_MET_KEY`, `game/tabsMet.ts`), dans `fiches-devant-onglets.cjs` : si
    elle change, la barre ne montre que les onglets déjà visités et le suivant ; sans l'onglet Carte,
    aucune fiche ne s'ouvre et l'essai échoue.
