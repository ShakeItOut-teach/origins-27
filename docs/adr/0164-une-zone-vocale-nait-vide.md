# ADR 0164 — Une zone vocale naît vide

Date : 2026-12-23 · État : proposée (branche `petits-defauts`). Choix de Claude, pris pour
corriger un défaut relevé en revue ; le propriétaire n'a rien demandé sur ce point.
Précise la règle F-11 et l'ADR 0149 (point 6, les notes du moment).

## Contexte

Un lecteur d'écran surveille une zone vocale (`role="status"`, `aria-live="polite"`) et lit ce qui y
change. Une zone posée dans la page avec son texte déjà dedans n'a rien changé : selon le lecteur,
elle n'est pas lue. Dix endroits étaient dans ce cas :

| Endroit                                                | Sort                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| Les notes du moment                                    | Corrigé ici, cas 1                                           |
| Le coffre d'une quête pris                             | Corrigé ici, cas 1                                           |
| La carte « À savoir » d'un tuto                        | Corrigé ici, cas 1                                           |
| L'objectif du tuto en cours                            | Corrigé ici, cas 1                                           |
| L'attente d'un écran chargé à la demande               | Corrigé ici, cas 2                                           |
| L'attente du déménagement vers la bonne adresse        | Corrigé ici, cas 2                                           |
| L'avis envoyé                                          | Corrigé ici, cas 3                                           |
| L'onglet nouveau                                       | Corrigé par la branche `annonce-onglet` (ADR 0147)           |
| Le bandeau « Attrapez la bulle. »                      | Pas corrigé : l'ADR 0161 (trois sorties) le sort d'`App.tsx` |
| L'attente de la cellule dessinée (`ui/StillPlate.tsx`) | Pas corrigé ici, à reprendre                                 |

Dans `ui/ScreenNotes.tsx`, la zone des alertes était déjà bien faite : elle est toujours là, son
texte y arrive. Les autres `role="alert"` du jeu (un refus, une panne) naissent avec leur texte. Ils
ne sont pas traités par cette décision.

## Décision

**La zone est dans la page avant son texte.** Trois cas, selon ce qui l'entoure :

1. **Ce qui l'entoure reste à l'écran** : la zone est un conteneur toujours posé. Vide, il sort du
   fil de la page (`position: absolute`), pour ne prendre ni place ni écart ; jamais
   `display: none`, qui le retirerait aussi au lecteur d'écran.
   - Le conteneur des notes ne relit pas les notes déjà là quand une autre arrive
     (`aria-atomic="false"`) ; chaque note se lit en entier.
   - Le contenu du coffre pris est refait à chaque prise : deux coffres pareils de suite sont dits
     tous les deux.
   - L'objectif du tuto a sa zone à côté de celle des alertes : il se dit même quand son repère
     reste fermé.
2. **Une attente** : ce qui l'entoure naît avec le texte. Il se voit tout de suite, comme avant, et
   `ui/Voice.tsx` le répète pour le lecteur d'écran seulement. Sa zone naît vide et reçoit le texte
   250 ms après, le temps que le navigateur la fasse connaître. Un écran arrivé avant ce délai
   n'annonce donc pas son attente.
3. **La réponse à un geste, qui remplace ce qu'on venait de toucher** (l'avis envoyé) : pas de zone
   vocale. Le bouton a disparu avec le formulaire, le focus doit de toute façon aller quelque part
   (F-11) : il va au message, qui est donc lu, comme dans `ui/SessionLostSheet.tsx`.

L'attente du déménagement reçoit `Voice` de `main.tsx` au lieu de l'importer, comme le tableau
de la Cellule reçoit ses pictogrammes : importé des deux côtés, il deviendrait un morceau à part
du premier chargement et pèserait 250 octets de plus (F-15).

## Conséquences

- Rien ne change à l'œil.
- Au cas 2, et pour l'objectif du tuto quand son repère est ouvert, un lecteur d'écran qui parcourt
  la page rencontre le texte deux fois, comme pour les alertes et la bande de l'attaque.
- Essais : `ui/Voice.test.ts`, `ui/ScreenNotes.test.ts` et `ui/FeedbackPanel.test.ts` dessinent
  chaque endroit corrigé ici et refusent une zone qui naît pleine.
