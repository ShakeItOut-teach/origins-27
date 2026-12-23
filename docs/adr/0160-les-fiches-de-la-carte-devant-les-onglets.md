# ADR 0160 — Les fiches de la Carte passent devant les onglets

Date : 2026-12-23 · État : proposé (branche `fiche-devant-onglets`). Précise l'ADR 0143 (la carte
en v3) et l'ADR 0062 (la barre des onglets, devant l'océan). Ne change aucun fichier de la barrière.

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
3. **Le menu de la carte se ferme quand la carte se cache.** Il était caché avec la coupe ; à côté
   d'elle, il se verrait sur l'onglet suivant (les touches 1 à 5 changent d'onglet sans toucher
   l'écran).
4. **Une fenêtre à la fois** (G-18), comme avant : le moment mis en scène attend qu'aucune fiche ne
   soit ouverte ; il reste dans le fil de la coupe et paraît à la fermeture de la fiche.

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
- Les touches + et − n'agrandissent plus la carte derrière une fiche ouverte.

## Ce qu'on vérifie

- `src/ui/OceanCutLayers.test.ts`, à chaque `pnpm check` : la couche à l'écran de la fiche d'un
  rival, de son bouton et de son voile, lue dans la page rendue et dans les feuilles de style, est
  au-dessus de celle des onglets ; la coupe reste dessous.
- `scripts/essais/fiches-devant-onglets.cjs`, dans un vrai navigateur, à la main (la CI n'en a pas
  encore, F-22) : à quatre tailles d'écran, chaque fiche de la carte et de son tableau ouverte ; le
  doigt posé au milieu de chaque bouton touche ce bouton, posé sur un onglet il touche la fiche ou
  son voile, jamais l'onglet ; la croix, un toucher à côté (sur un onglet que le voile couvre, s'il
  y en a un) et Échap la ferment sans quitter la carte, et rendent le
  focus ; le menu de la carte ne suit pas sur un autre onglet. Un serveur du jeu ouvert :
  `node scripts/essais/fiches-devant-onglets.cjs [adresse] [dossier des captures] [port]`.
