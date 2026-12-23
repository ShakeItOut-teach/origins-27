# Plan — les fenêtres à remettre aux règles après la mise en ligne

Date : 2026-12-22 · Livre de règles : `docs/regles/`, `docs/identite/charte.md` · Décisions :
ADR 0152 (décision 18)

La revue de la refonte (22/12/2026) a trouvé des fenêtres qui ne suivent pas encore la charte.
L'écart de FM-03 vient d'une correction de cette revue (d21b3c3d, T4-2), laissé pour après la
mise en ligne ; les autres sont antérieurs à la refonte du noyau, ou douteux. Aucun n'est couvert
par une décision du propriétaire. Ce plan les porte. Il n'a pas de rang : le premier chantier après la
mise en ligne est le Centrosome (propriétaire, 22/12/2026, mot pour mot : « Le premier chantier
sera le centrosome qu'on avait travaillé »). Deux lignes sont marquées incertaines : on vérifie
d'abord le défaut, et on ne corrige que s'il est avéré.

## FM-01 — Quatre fenêtres reçoivent leur croix

- **Rôle :** `interface-senior`
- **Règle :** G-17 (trois façons de fermer : la croix ronde, Échap, le voile).
- **Quoi :** `ui/CombatCard.tsx`, `ui/ReturnSummary.tsx`, `ui/AddressMoveSheet.tsx` et
  `ui/LinkArrivalSheet.tsx` se ferment par Échap et par le voile, sans croix. Elles reçoivent la
  croix ronde au trait en haut à droite, celle des autres fiches (`GlyphClose`, `SheetHead` ou
  `SheetFrame`).
- **Fait quand :** chacune des quatre a sa croix, un test le vérifie pour chacune, et les captures
  au téléphone et à l'ordinateur la montrent (F-10).

## FM-02 — La carte d'un combat n'a plus de bouton « Fermer » en texte seul

- **Rôle :** `interface-senior`
- **Règle :** G-17 (« Jamais un bouton « Fermer » en texte seul »).
- **Quoi :** quand aucun combat ne suit, `ui/CombatCard.tsx` montre un bouton « Fermer » en texte
  seul (`action.close`). La croix de FM-01 suffit pour fermer ; le bouton disparaît, ou dit
  l'action suivante.
- **Fait quand :** la carte d'un combat, sans combat qui suit, ne montre aucun bouton dont le seul
  texte est « Fermer » (ni « Close » en anglais) ; un test le vérifie, et les captures le montrent.

## FM-03 — La panne en fiche ne couvre plus la barre des onglets au téléphone

- **Rôle :** `interface-senior`
- **Règle :** G-16 (une fiche monte du bas, au bon endroit) et F-10 (téléphone d'abord).
- **Quoi :** depuis que la panne des réglages de la lame s'affiche en fiche (`ui/SlideParts.tsx`,
  l'`OnDemand` de `SlideTools` passé en `sheet` par d21b3c3d, T4-2 ; les réglages eux-mêmes sont une fiche depuis e1384876), cette panne (`ui/OnDemand.tsx`, mode `sheet`,
  voile `veil-bottom` sans réserve en bas) monte au téléphone par-dessus les icônes de la barre
  des onglets. Elle se pose comme la fiche des couleurs qu'elle remplace (`ui/SlideTools.css`,
  `--tabs-room`), sans cacher cette barre ; les autres fiches du bas couvrent la barre, et leur
  panne aussi.
- **Fait quand :** à 375 × 812 et à 375 × 667, la panne ouverte laisse visibles les icônes de la
  barre des onglets ; les captures le montrent, et le voile libre au-dessus d'elle reste mesuré
  (ADR 0152, décision 18).

## FM-04 — La panne d'une fiche prévient celui qui l'a ouverte (incertain)

- **Rôle :** `interface-senior`
- **Règle :** F-12 (le focus rendu à la fermeture) et G-18 (une fiche ouverte se ferme avant
  qu'une autre s'ouvre).
- **Quoi :** pour toute fiche `OnDemand` en `sheet` sans `onDismiss` (les quatre
  de `ui/OnDemandViews.tsx` : `ApexAnnounceSheet`, `AddressMoveSheet`, `LinkArrivalSheet`,
  `SanctionSheet`, et `ui/LazyStoryReader.tsx`), la fermeture de la panne se fait
  seulement dans `ui/OnDemand.tsx` (`setClosed`) : l'appelant croit peut-être la fiche encore
  ouverte. Au retour du réseau, `retryWhenOnline` (`game/lazyPart.ts`), toujours à l'écoute,
  redemande le morceau ; une fois prêt, `OnDemand` rend la fiche sans regarder `closed`. Elle
  réapparaît seule, peut-être par-dessus une autre fenêtre (G-18). À vérifier d'abord, fiche par
  fiche.
- **Fait quand :** pour chacune de ces fiches, un test ferme la panne et montre que l'appelant la
  sait fermée (le focus rendu, et une autre fiche peut s'ouvrir), puis émet `online`, rend le
  morceau prêt et constate que rien ne s'affiche ; ou la vérification écrite ici montre que le
  défaut n'existe pas.

## FM-05 — Un « À savoir » de saison ne s'ouvre pas par-dessus une fiche (incertain)

- **Rôle :** `interface-senior`
- **Règle :** G-18 (jamais deux fenêtres l'une sur l'autre).
- **Quoi :** le tuto de saison (`game/useTutorial.ts`, l. 214, `seasonMove`) part à chaque rendu ;
  un « À savoir » pourrait s'ouvrir alors qu'une fiche est ouverte. À vérifier d'abord.
- **Fait quand :** un test ouvre une fiche, fait venir un « À savoir » de saison, et montre qu'il
  attend la fermeture de la fiche ; ou la vérification écrite ici montre que le défaut n'existe
  pas.
