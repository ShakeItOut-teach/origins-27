# Plan — les fenêtres à remettre aux règles après la mise en ligne

Date : 2026-12-22 · Livre de règles : `docs/regles/`, `docs/identite/charte.md` · Décisions :
ADR 0152 (décision 18)

La revue de la refonte (22/12/2026) a trouvé des fenêtres qui ne suivent pas encore la charte.
Ces écarts sont antérieurs à la refonte du noyau, ou douteux ; aucun n'est couvert par une
décision du propriétaire. Ce plan les porte. Il n'a pas de rang : le premier chantier après la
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
- **Quoi :** au téléphone, la fiche de panne d'un morceau chargé à la demande (`ui/OnDemand.tsx`,
  en mode `sheet`) monte par-dessus les icônes de la barre des onglets. Elle se pose comme les
  autres fiches, sans cacher cette barre.
- **Fait quand :** à 375 × 812 et à 375 × 667, la panne ouverte laisse visibles les icônes de la
  barre des onglets ; les captures le montrent, et le voile libre au-dessus d'elle reste mesuré
  (ADR 0152, décision 18).

## FM-04 — La panne d'une fiche prévient celui qui l'a ouverte (incertain)

- **Rôle :** `interface-senior`
- **Règle :** F-12 (le focus rendu à la fermeture) et G-18 (une fiche ouverte se ferme avant
  qu'une autre s'ouvre).
- **Quoi :** pour les fiches `sheet` de `ui/OnDemandViews.tsx` qui ne passent pas `onDismiss`, la
  fermeture de la panne se fait seulement dans `ui/OnDemand.tsx` (`setClosed`) : l'appelant
  croit peut-être la fiche encore ouverte. À vérifier d'abord, fiche par fiche.
- **Fait quand :** pour chaque fiche `sheet` d'`ui/OnDemandViews.tsx`, un test ferme la panne et
  montre que l'appelant la sait fermée (le focus rendu, et une autre fiche peut s'ouvrir), ou la
  vérification écrite ici montre que le défaut n'existe pas.

## FM-05 — Un « À savoir » de saison ne s'ouvre pas par-dessus une fiche (incertain)

- **Rôle :** `interface-senior`
- **Règle :** G-18 (jamais deux fenêtres l'une sur l'autre).
- **Quoi :** le tuto de saison (`game/useTutorial.ts`, l. 214, `seasonMove`) part à chaque rendu ;
  un « À savoir » pourrait s'ouvrir alors qu'une fiche est ouverte. À vérifier d'abord.
- **Fait quand :** un test ouvre une fiche, fait venir un « À savoir » de saison, et montre qu'il
  attend la fermeture de la fiche ; ou la vérification écrite ici montre que le défaut n'existe
  pas.
