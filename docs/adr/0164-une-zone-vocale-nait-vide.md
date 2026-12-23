# ADR 0164 — Une zone vocale naît vide

Date : 2026-12-23 · État : proposée (branche `petits-defauts`). Choix de Claude, pris pour
corriger un défaut relevé en revue ; le propriétaire n'a rien demandé sur ce point.
Précise la règle F-11 et l'ADR 0149 (point 6, les notes du moment).

## Contexte

Un lecteur d'écran surveille une zone vocale (`role="status"`) et lit ce qui y change. Une zone
posée dans la page avec son texte déjà dedans n'a rien changé : selon le lecteur, elle n'est pas
lue. Cinq endroits étaient dans ce cas : les notes du moment, le coffre d'une quête pris, l'avis
envoyé, l'attente d'un écran chargé à la demande, l'attente du déménagement vers la nouvelle
adresse. Les alertes, elles, étaient déjà bien faites (`ui/ScreenNotes.tsx`) : la zone est toujours
là, son texte y arrive.

## Décision

**La zone est dans la page avant son texte.** Deux cas, selon ce qui l'entoure :

1. **Ce qui l'entoure reste à l'écran** (les notes, les quêtes) : la zone est le conteneur, toujours
   posé. Vide, il sort du fil de la page (`position: absolute`), pour ne prendre ni place ni
   écart ; jamais `display: none`, qui le retirerait aussi au lecteur d'écran. Le conteneur des
   notes ne relit pas les notes déjà là quand une autre arrive (`aria-atomic="false"`) ; chaque
   note se lit en entier.
2. **Ce qui l'entoure naît avec le texte** (l'avis envoyé, les deux attentes) : le texte se voit
   tout de suite, comme avant, et `ui/Voice.tsx` le répète pour le lecteur d'écran seulement. Sa
   zone naît vide et reçoit le texte 250 ms après, le temps que le navigateur la fasse connaître.
   Un écran arrivé avant ce délai n'annonce donc pas son attente.

L'attente du déménagement reçoit `Voice` de `main.tsx` au lieu de l'importer, comme le tableau
de la Cellule reçoit ses pictogrammes : importé des deux côtés, il deviendrait un morceau à part
du premier chargement et pèserait 250 octets de plus (F-15).

## Conséquences

- Rien ne change à l'œil.
- Au cas 2, un lecteur d'écran qui parcourt la page rencontre le texte deux fois, comme pour les
  alertes et la bande de l'attaque.
- Le bandeau « Attrapez la bulle. » a le même défaut et n'est pas corrigé ici : la branche des
  trois sorties (ADR 0161) le déplace hors de `App.tsx`.
- Essais : `ui/Voice.test.ts` dessine chaque endroit et refuse une zone qui naît pleine.
