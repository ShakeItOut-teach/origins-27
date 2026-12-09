# ADR 0088 — Les décisions du propriétaire : pas de zoom à deux doigts dans l'application

Date : 2026-12-09 · État : acceptée (demande du propriétaire du 09/12/2026)

## Contexte

Le propriétaire, le 09/12/2026 : « Sur téléphone quand on a l'application on ne laisse pas
zoomer. Ça perturbe. Donc la fonction avec les deux doigts qui zoom est désactivée et peut
être réactivée dans les paramètres si soihaité ».

Ce qui n'est pas entre guillemets n'est pas de lui.

« L'application », c'est le jeu installé sur l'écran d'accueil : il s'ouvre alors en mode
« application » (`display-mode: standalone`, ou le drapeau `navigator.standalone` de
l'iPhone). C'est le même repère que celui de l'installation (`installMode`). Le propriétaire
parle du téléphone : la coupure ne vaut que sur un écran tactile (téléphone ou tablette, selon
`deviceKind`). Sur ordinateur, le jeu installé garde son zoom et n'a pas d'entrée « Zoom » : le
zoom au pavé tactile ou à Ctrl+molette n'y serait de toute façon pas coupé.

## Décision

1. **Dans l'application installée sur un écran tactile, le zoom à deux doigts est coupé** dès l'ouverture
   (`game/pinch.ts`, appliqué dans `main.tsx` et `theme/pinch.css`) :
   - la balise `viewport` reçoit `maximum-scale=1, user-scalable=no`, ce que lit Android ;
   - la page ne laisse au doigt que le défilement (`html.no-pinch { touch-action: pan-x pan-y }`) ;
   - le geste de zoom de l'iPhone (`gesturestart`) est retenu, car l'iPhone ignore la balise.
     La carte et l'océan gardent leurs propres gestes et leurs boutons de zoom : ils ne passent pas
     par le zoom de la page.
2. **« Ma partie » → « Zoom » le rallume** (`ui/ZoomPanel.tsx`). Cette entrée n'existe que dans
   l'application. Le choix reste sur l'appareil (`o27.zoom.v1`) ; une valeur absente ou abîmée
   vaut « coupé ».
3. **Dans le navigateur, rien ne change** : le zoom de la page reste permis.
4. **On mesure** (règle C-17 ; sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») :
   `zoomOn` quand un joueur le rallume, `zoomOff` quand il le recoupe.

## Ce que cela coûte

- Le zoom de la page sert aussi à qui voit mal (règle F-11). C'est pourquoi il reste dans le
  navigateur, et pourquoi il se rallume en trois touchers dans l'application (« Ma partie », « Zoom », puis le
  bouton). La note de la
  fiche le dit.
