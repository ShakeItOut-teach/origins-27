# ADR 0164 — Une zone vocale naît vide

Date : 2026-12-23 · État : proposée (branche `petits-defauts`). Choix de Claude, pris pour
corriger un défaut relevé en revue ; le propriétaire n'a rien demandé sur ce point. Seules les
étoiles de « Votre avis », plus bas, sont une décision du propriétaire.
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

## Les étoiles de « Votre avis »

La note s'écrivait avec le caractère « ★ », interdit par G-03. Question posée au propriétaire le
23/12/2026, mot pour mot :

> « « Votre avis » : A, des étoiles dessinées, ou B, des chiffres de 1 à 5 ? Je conseille A. »

Sa réponse, mot pour mot, dans une phrase qui répondait aussi à une autre question :

> « Flagelle dessin A, et étoiles dessinées pour l'avis »

Le reste est le choix de Claude :

- **L'étoile d'une note a six branches** (`rating`, `ui/LineIcon.tsx`). Deux étoiles existent déjà et
  disent autre chose : quatre branches pour une étoile de héros, cinq pour la puissance. Reprendre
  l'une des deux donnerait deux sens au même dessin (G-04) ; deux autres
  dessins, essayés à 24 px, trompaient aussi : cinq branches arrondies se confondaient avec la
  puissance, huit branches avec le soleil du jour, dans l'en-tête.
- **Une note choisie se voit sans la couleur** (G-57) : les étoiles sont pleines jusqu'à elle et au
  trait après ; le rond de la note choisie se lève (G-07). Pleines, elles prennent l'accent, la couleur
  de ce qui est choisi, et non plus l'or, celle de ce qui se gagne (G-59).
- L'étoile mesure 24 px (G-05) dans un bouton rond de 48 px. Le nom dit à voix haute (« 4 sur 5 »),
  le clavier et le second toucher qui retire la note ne changent pas.
- Le formulaire se charge à la demande, à son ouverture, comme les statistiques : le premier
  chargement dépassait son plafond de code de 0,2 Ko (F-15).

## Conséquences

- Les zones vocales ne changent rien à l'œil.
- Au cas 2, et pour l'objectif du tuto quand son repère est ouvert, un lecteur d'écran qui parcourt
  la page rencontre le texte deux fois, comme pour les alertes et la bande de l'attaque.
- Essais : `ui/Voice.test.ts`, `ui/ScreenNotes.test.ts` et `ui/FeedbackPanel.test.ts` dessinent
  chaque endroit corrigé ici et refusent une zone qui naît pleine. `ui/FeedbackPanel.test.ts` tient
  aussi les étoiles, et `ui/LineIcon.test.ts` leurs trois dessins.
- La branche `petits-defauts` réunit quatre corrections indépendantes, contre la règle C-13 : le
  petit menu ouvert, qu'aucune annonce ne couvre plus ; le focus rendu au noyau quand on quitte le
  tableau ; le stockage du Muséum ; et cette décision-ci. Leurs points de revue y sont corrigés aussi.
  Question posée au propriétaire le 23/12/2026, mot pour mot : « Acceptez-vous de garder tel quel
  l'historique des étapes enregistrées du rapport de combat, du Centrosome, des petits défauts et des
  trois sorties ? » Sa réponse, mot pour mot : « 2. Oui » (la deuxième question du message).
  L'historique reste tel quel. **C'est un écart à C-13, accepté pour cette branche seulement** ; la
  règle ne change pas pour les suivantes.
