# ADR 0178 — Un organite pris se pose aussi d'un toucher, et le navigateur ne reprend plus le doigt

Date : 2026-12-24 · État : proposée (branche `deplacer-au-doigt`). La panne est signalée par le
propriétaire, qui confirme que le glisser marche ; le second chemin est un choix de Claude.
Modifie l'ADR 0150, point 1 (ce qui retient le navigateur, un organite lâché sur sa case, les gestes
comptés). Complète les règles G-07 et G-19 de la charte (`docs/identite/charte.md`).
Modifiée par l'ADR 0182 (24/12/2026) : plus de cases ; un organite pris se pose où l'on touche la
plaque. La pose d'un simple toucher est confirmée par le propriétaire le 28/12/2026 (ADR 0254).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 24/12/2026, sur son téléphone Android, le propriétaire a écrit, mot pour mot :

> « Je maintiens appuyé sur un "bâtiment" et celui ci fait une petite vibration à l'écran et n'est
> pas possible de le déplacer... Je m'y prends mal ? »

À la question « Après la vibration, gardez-vous le doigt posé en glissant, ou le levez-vous », il a
répondu, mot pour mot :

> « Je le garde collé »

> « Et j'ai essayé de le décoller aussi et ça arrête aussi de bouger »

## Ce qui est prouvé, et ce qui ne l'est pas

**La panne n'a pas été reproduite.** Il n'y a pas de téléphone Android sur le poste. **L'essai sur le
téléphone du propriétaire fera foi.**

Essayé avant la correction, au doigt simulé (Edge sans fenêtre, 412 × 900, palier 9, un chantier et
une file en cours), sur un organite en chantier avec une file, un autre en file, un troisième au
repos :

| Ce qui arrive pendant l'appui                         | Avant                                    | Maintenant                         |
| ----------------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| le doigt appuie, puis glisse                          | il se déplace                            | il se déplace                      |
| `contextmenu` à 500 ms, puis le doigt glisse          | il se déplace                            | il se déplace                      |
| `pointercancel` et `touchcancel` après le soulèvement | il retombe, plus rien ne suit le doigt   | il reste pris, les cases s'ouvrent |
| `contextmenu`, puis `pointercancel` et `touchcancel`  | pareil                                   | pareil                             |
| la page figée 1,5 s pendant le glisser                | il se déplace, sans coupure sur ce poste | il se déplace                      |
| le doigt se lève sans avoir bougé                     | il retombe                               | il reste pris, les cases s'ouvrent |

**Prouvé :**

- Un `pointercancel` après le soulèvement donne exactement ce que le propriétaire décrit : la
  vibration, l'organite pris un instant, puis plus rien, le doigt collé ou levé.
- Un doigt levé sur place reposait aussi l'organite, comme il l'écrit.
- Le doigt tombait sur l'image de la gravure (`IMG`), pas sur le bouton.
- La page de la Cellule ne défile à aucune des tailles essayées : 320 × 568, 375 × 667, 375 × 812,
  667 × 375 (couché), 1280 × 800.

**Établi par la documentation, pas vu ici :**

- Avec `touch-action: manipulation`, le navigateur garde le droit de défiler et de zoomer ; quand il
  prend le geste, il envoie `pointercancel`. La valeur est lue au début du toucher : la changer une
  fois l'organite soulevé, comme avant, ne servait à rien
  ([MDN, `touch-action`](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action),
  [MDN, `pointercancel`](https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event)).
- Chrome a, **sur Android seulement**, un délai pour la réponse de la page à un mouvement du doigt :
  1 000 ms pour une page de téléphone, 200 ms sinon. Une réponse plus tardive peut faire envoyer une
  annulation. Ce délai est coupé quand `touch-action` vaut `none`
  ([`input_router_config_helper.cc`](https://raw.githubusercontent.com/chromium/chromium/main/components/input/input_router_config_helper.cc),
  [`passthrough_touch_event_queue.h`](https://raw.githubusercontent.com/chromium/chromium/main/components/input/passthrough_touch_event_queue.h),
  [`touch_timeout_handler.cc`](https://raw.githubusercontent.com/chromium/chromium/main/components/input/touch_timeout_handler.cc),
  [`input_router_impl.cc`](https://raw.githubusercontent.com/chromium/chromium/main/components/input/input_router_impl.cc)).
  Cela expliquerait que le geste marche ici et pas chez lui.
- L'appui long d'Android cherche une image à enregistrer, ou un élément à glisser, sous le doigt
  ([`gesture_manager.cc`](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/core/input/gesture_manager.cc)).
  Le menu ouvert sur une image finit par un `pointercancel`
  ([essai rapporté au W3C](https://lists.w3.org/Archives/Public/public-pointer-events/2024AprJun/0007.html)) ;
  le jeu refusait déjà ce menu. Firefox pour Android coupait le toucher même quand la page refusait
  le menu, jusqu'à sa version 91
  ([bug 1481923](https://bugzilla.mozilla.org/show_bug.cgi?id=1481923)).

**Pas prouvé :** laquelle de ces causes agit sur son téléphone, ni qu'un `pointercancel` y arrive.

**L'essai du propriétaire** (24/12/2026, sur son téléphone, avec cette correction) : le glisser marche.
Ses mots : « Oui quand je sélectionne un il suit mon doigt. » Les trois changements de la décision 1
sont partis ensemble : cet essai ne dit pas lequel a suffi, ni quelle cause était la bonne.

## Décision

### 1. Le navigateur ne reprend plus le doigt

- Un organite qui se déplace porte `touch-action: none`. Avant son palier, il garde `manipulation`.
- Sa gravure ne reçoit plus le doigt (`pointer-events: none`) : il tombe sur le bouton, il n'y a plus
  d'image sous lui.
- L'écouteur `touchmove` qui retenait le défilement (`game/scrollHold.ts`) n'a plus d'objet : il est
  retiré.

L'ADR 0150 laissait le défilement passer avant la fin de l'appui ; depuis l'ADR 0149, cette page ne
défile plus. Ce qu'on perd : un zoom à deux doigts dont l'un se pose sur un organite. Essayé au doigt
simulé à 375 × 812 : il marche depuis la cellule, plus depuis un organite ; dans l'application installée, il est déjà coupé (ADR 0088).
`pinch-zoom` l'aurait gardé, mais aurait laissé au navigateur de quoi reprendre le geste, et le délai
de Chrome actif.

### 2. Un second chemin, sans glisser

_Les cases de cette décision sont remplacées par toute la plaque (ADR 0182, § 5) ; le reste tient._

Un organite soulevé **reste pris** quand le doigt se lève sur sa propre case, ou quand le navigateur
coupe le geste. Le doigt (ou la souris) reposé sur lui le reprend sans nouvel appui long : il suit, et se
pose où on le lâche. Une coupure pendant cette reprise ne compte pas dans `slideCut`. Alors :

- les cases libres se montrent, d'un cercle fin à l'accent, vide ; l'organite pris garde son anneau ;
- la bulle de l'en-tête de la lame dit « Touchez la case où le poser. », aussi à voix haute ;
- un toucher sur une case l'y pose ; une case prise échange les deux organites, comme avant ;
- un toucher ailleurs, sur lui-même, ou Échap le repose ; ce toucher n'ouvre rien, ne récolte rien ;
- un onglet touché s'ouvre et le repose ; une fenêtre du jeu qui s'ouvre au même moment répond comme
  d'habitude, et le repose.

Rien n'est écrit sur l'appareil tant qu'il n'est pas posé : une page rechargée le retrouve à sa case.

Chaque case est un bouton nommé (« Poser ici, case 3 », « Échanger avec Vacuole, case 7 ») : Tab et
Entrée y mènent, et le focus revient à l'organite. Les flèches marchent comme avant (G-19).

La case se touche sur 48 px de haut (rangées) ou de large (colonnes). Dans l'autre sens, elle
mesure une case, parce que sa voisine commence là : 47 px à 375 × 812, 31 px à 375 × 667, 20 px à
320 × 568. Sous 44 px, c'est l'écart déjà accepté pour les organites eux-mêmes sur les petits
téléphones (ADR 0152, décision 17 ; plan `docs/plans/2026-12-22-lame-petits-telephones.md`). Une lame
plus grande les corrigera ensemble.

### 3. Ce qu'on mesure (C-17)

`packages/data/src/gestures.ts` gagne deux gestes, montrés sur l'écran des statistiques :
`slideCut`, un glisser coupé par le navigateur après le soulèvement, et `slideTap`, un organite posé
d'un toucher (compté aussi dans `slideMove`, comme tout déplacement). Rapporté à `slideLift`,
`slideCut` dira si la coupure existe chez les joueurs. Un serveur plus ancien ignore ces noms (C-16).

## Ce qu'on vérifie

- `game/useSlideDrag.test.ts` : coupé par le navigateur, ou lâché sur sa case, l'organite reste pris ;
  il échoue sans la correction.
- `game/slideHeld.test.ts` : où tombe un toucher, ce qui s'ouvre, le clic qui suit le soulèvement,
  Échap, plus rien n'écoute après.
- `game/useSlideMoves.test.ts` : la pose, la reprise, les gestes comptés, rien d'écrit tant qu'il n'est
  pas posé, un autre onglet le lâche.
- `ui/SlideSea.test.ts` : la plaque qui se touche et ses quatre boutons (ADR 0182).
- `ui/SlideSheet.test.ts` : `touch-action` et la gravure.
- `scripts/essais/deplacer-organite.cjs`, dans un vrai navigateur, au doigt simulé, à cinq tailles
  d'écran, avec un chantier et une file. Il se lance à la main ; la CI ne le lance pas (F-22).

## Conséquences

- Fichiers : `game/useSlideDrag.ts`, `game/slideHeld.ts` (nouveau), `ui/Slide.tsx`,
  `ui/SlideLayer.tsx`, `ui/SlideLayer.css`, `ui/SlideOrganelle.tsx` ; `game/scrollHold.ts` et son
  test retirés ; le texte `slide.place`. Les cases à toucher (`ui/SlideSpots.tsx`, `slide.spotFree`,
  `slide.spotTaken`) ont été retirées par l'ADR 0182. L'astuce de l'appui long reste juste, elle ne
  change pas.
- Le registre `docs/regles/dette.json` baisse : des commentaires retirés, aucun ajouté.
- Le poids : les cases et leurs écouteurs se chargent avec la lame, à la demande. Premier chargement :
  374,1 Ko de code avant, 374,3 après (plafond 375, inchangé) ; 18,9 Ko de styles, avant comme après.
- Ce qu'on risque : si le téléphone du propriétaire perd le geste pour une autre raison, sans
  `pointercancel`, seul le doigt levé sur place ouvrira le second chemin.
