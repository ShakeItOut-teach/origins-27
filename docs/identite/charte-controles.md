# Charte v3 : les contrôles et les fichiers

Annexe de `docs/identite/charte.md` (ADR 0212) : qui vérifie chaque règle, et où vivent les choses. Un « § » et un « G-xx » renvoient à `charte.md`, à lire d'abord ; en cas de doute, la règle numérotée
tranche.

## Qui vérifie chaque règle

Cette liste nomme les contrôles généraux ; des essais d'écran tiennent une part d'autres règles et les
citent par leur numéro (`git grep G-42 -- "*.test.ts"`). « À construire » : pas encore de contrôle
général.

- **G-01** — Machine, à construire.
- **G-02** — Machine, à construire.
- **G-03** — Machine, à construire.
- **G-04** — Machine (`ui/LineIcon.test.ts` : les icônes au trait) ; à construire : deux noms ne partagent pas le même dessin ; Gardien (le dessin dit le rôle).
- **G-05** — Machine (`theme/charte.test.ts` : les tailles d'une fiche d'envoi, de la marque de la rangée des héros, d'un portrait dans la fiche d'un joueur, le classement et l'onglet Amis ; `ui/OrganelleGlyph.test.ts` : le pictogramme d'un organite ; `ui/TroopPanel.test.ts` : la silhouette d'une cellule fille) ; à construire : le reste.
- **G-06** — Machine (`game/heroView.test.ts`, `game/battleReport.test.ts`, `ui/TroopGlyph.test.ts`, `ui/Slide.test.ts`) ; Gardien.
- **G-07** — Gardien.
- **G-08** — Machine, à construire.
- **G-09** — Machine, à construire (un seul fichier les dessine).
- **G-10** — Machine, à construire.
- **G-11** — Machine, à construire (les hauteurs dans les feuilles de style) ; Gardien (captures).
- **G-12** — Gardien.
- **G-13** — Gardien.
- **G-14** — Gardien ; Machine pour le texte de la première exception (`packages/client/src/ui/Arrival.test.ts`).
- **G-15** — Gardien.
- **G-16** — Gardien.
- **G-17** — Machine, à construire (test du composant de dialogue, règle F-12) ; pour l'accueil du guide, `packages/client/src/ui/GuideWelcomeSheet.test.ts` ; Gardien.
- **G-18** — Gardien.
- **G-19** — Gardien.
- **G-20** — Gardien.
- **G-21** — Machine, à construire.
- **G-22** — Machine, à construire (la table couvre tous les événements du moteur ; chaque son de la liste est dans la table, et inversement).
- **G-23** — Machine pour « au plus deux sons » et l'écart de 0,15 s (`game/soundCues.test.ts`) ; à construire : les volumes de départ (15 % et 60 %).
- **G-24** — Machine pour « aucun son avant le premier geste » et « silence quand le jeu est caché » (`sound/useSound.test.ts`) ; à construire : les trois réglages de « Son ».
- **G-25** — Gardien.
- **G-26** — Machine (crédit dans « Son » : `ui/SoundPanel.test.ts` ; dans « Règles et confidentialité » : `ui/LegalPanel.test.ts`).
- **G-27** — Gardien.
- **G-28** — Machine (`game/tripPaint.test.ts` : la cellule fille qui tourne) ; Gardien.
- **G-29** — Machine (`theme/typography.test.ts` : l'eau de la goutte, en marches nettes) ; Gardien.
- **G-30** — Machine, à construire (aucun `filter: blur`, `drop-shadow` ou `text-shadow` hors des jetons) ; Gardien.
- **G-31** — Machine (`packages/data/src/charte.test.ts` : les pronoms « tu », « toi », « ton », « ta », « tes », « te », « t’ », sauf `welcome.follow` et le nom de sa mesure, `gesture.welcomeFollow`) ; Gardien (le reste de la phrase).
- **G-32** — Machine (`packages/data/src/charte.test.ts` : le point d'exclamation, et une liste de mots des coulisses qui grandit avec chaque phrase retirée) ; Gardien (le reste).
- **G-33** — Machine (`packages/data/src/charte.test.ts`).
- **G-34** — Machine (ADR 0118) pour le nom des lignées : chaque mot qui commence comme le nom d'une lignée est ce nom, dans les textes du jeu (`charte.test.ts` de `data`) et sur la page de présentation (`theme/presentation.test.ts` du client) ; pour les mots interdits dans les textes des quêtes, des tutos, de la carte, des classements, des concours et des nouveautés, en français et en anglais (`charte.test.ts` de `data`) ; à construire : les mots interdits dans les autres textes (liste dans `@o27/data`).
- **G-35** — Machine (`charte.test.ts` de `data` et du client : le pluriel entre parenthèses, le texte abîmé ; ADR 0118 : espaces insécables avant « : ; ? ! » et dans les guillemets, ni espace ordinaire ni signe collé, et points de suspension, dans les textes français du jeu (`charte.test.ts` de `data`) et sur la page de présentation, texte, images et balises `meta` compris (`theme/presentation.test.ts` du client) ; aucune espace ordinaire à côté d’une barre dans les textes du jeu des deux langues (`charte.test.ts` de `data`) ; le tiret et un compte écrit hors des textes restent au gardien).
- **G-36** — Gardien.
- **G-37** — Machine (tests de `data` : mêmes clés en français et en anglais, aucun texte vide).
- **G-38** — Gardien.
- **G-39** — Machine (une police écrite dans une feuille de style passe par un jeton : `pnpm regles`, règle F-08 ; `theme/typography.test.ts` : seul Plex Mono est téléchargé) ; Gardien (le reste).
- **G-40** — Machine (`theme/typography.test.ts` : rien sous 12 px, hors de l'étiquette du rang, seule à employer `--font-size-tag`) ; à construire : seulement les tailles de l'échelle.
- **G-41** — Machine (`theme/typography.test.ts` : le texte en 400, les titres en 600) ; à construire : le reste.
- **G-42** — Machine (`ui/MapSheets.test.ts` : les étiquettes de la carte) ; à construire : le reste.
- **G-43** — Machine (`theme/typography.test.ts` : un titre n'a pas d'interlettrage) ; à construire : le reste.
- **G-44** — Machine (`ui/MapSheets.test.ts` : les étiquettes de la carte) ; à construire : le reste.
- **G-45** — Machine, à construire.
- **G-46** — Machine, à construire.
- **G-47** — Machine, à construire.
- **G-48** — Machine, à construire ; Gardien.
- **G-49** — Gardien.
- **G-50** — Machine, à construire.
- **G-51** — Gardien ; Machine pour le guide des tutos (`packages/client/src/ui/TutorialGuide.test.ts` : sa place sur un bouton, « Espionner », « Améliorer » et un organite du bord droit sous 360 px, un lieu de la carte, un repère du haut et sa bulle ; aucune marge changée ; le mouvement que « réduire les animations » coupe).
- **G-52** — Machine, à construire (aucun `scale` au-delà de 1 dans une animation) ; Gardien.
- **G-53** — Machine (`theme/charte.test.ts` : un seul endroit lit le réglage ; `game/motion.test.ts` : la planche figée n'est ni redessinée ni repeinte tant que le contenu de ce qu'elle montre et sa taille ne changent pas, même avec une scène neuve ; le réglage lu, et son changement annoncé ; le bloc universel de `theme/app.css` coupe animations et transitions).
- **G-54** — Machine, à construire (propriétés animées) ; Gardien.
- **G-55** — Machine, à construire (les jetons de durée).
- **G-56** — Machine, à construire (test des contrastes des jetons, règle F-11).
- **G-57** — Gardien.
- **G-58** — Machine, à construire ; Gardien.
- **G-59** — Machine (couleur écrite dans une feuille de style : `pnpm regles`, règle F-08 ; la balise et le manifeste égalent leurs jetons : `theme/browserBar.test.ts` ; la page de présentation est celle de son script : `theme/presentation.test.ts` ; l'icône lit ses jetons et les teintes de la cellule du jeu : `theme/icons.test.ts` ; aucun dégradé dans une feuille de style : `theme/charte.test.ts`) ; à construire pour le code TypeScript, les `color-mix()` et les anciens noms de jetons.
- **G-60** — Machine (`game/facts.test.ts`, pour l'espionnage et les gains, et `game/battleWhy.test.ts`, pour l'explication d'un combat : à l'écran, un chiffre ou un nom propre, jamais un mot ; `game/battleWhy.test.ts` : la légende nomme chaque icône de l'explication, une fois ; `game/battleReport.test.ts` : elle reçoit les icônes des deux camps ; `ui/JournalSheet.test.ts` : la phrase n'est qu'en `aria-label`) ; Gardien (le reste, sur les captures).

## Où sont les choses

| Quoi                                   | Où                                                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Jetons (couleurs, polices, filets)     | `packages/client/src/theme/tokens.css`                                                                                                                                                                 |
| Les mêmes, pour les outils             | `docs/identite/jetons.json`                                                                                                                                                                            |
| Styles des écrans                      | `packages/client/src/theme/app.css`, `theme/buttons.css`                                                                                                                                               |
| Légende de la planche                  | `packages/client/src/theme/plate.css`                                                                                                                                                                  |
| Effets et leurs durées                 | `packages/client/src/theme/motion.css`                                                                                                                                                                 |
| Icônes au trait de l'interface         | `packages/client/src/ui/LineIcon.tsx`                                                                                                                                                                  |
| En-tête et pastilles                   | `packages/client/src/ui/Counters.tsx`, `ui/SeasonDay.tsx`, `ui/HeroPurse.tsx`                                                                                                                          |
| Barre des onglets et pages d'un onglet | `packages/client/src/ui/TabBar.tsx`, `ui/PageTabs.tsx`, `ui/EdgeTabs.tsx`, `game/tabs.ts`                                                                                                              |
| Figures gravées des pages              | `packages/client/public/figures/` (originaux dans `media\charte-chatgpt\`, hors du dépôt)                                                                                                              |
| Dessin de la cellule dans le jeu       | `packages/client/src/cell/draw.ts`, sur la lame par `ui/CellLive.tsx` (ADR 0151)                                                                                                                       |
| Dessin des cartes dans le jeu          | `packages/client/src/ui/MapView.tsx`, `ui/DropView.tsx`, `ui/OceanView.tsx`, `game/oceanPaint.ts` (ADR 0169)                                                                                           |
| Teintes de la planche noire (PixiJS)   | `packages/client/src/cell/plate.ts`                                                                                                                                                                    |
| Pictogrammes des organites             | `packages/client/src/game/glyphsOrganelles.ts` (gravés par `game/engrave.ts`)                                                                                                                          |
| Signes des ressources et des proies    | `packages/client/src/ui/icons.tsx`                                                                                                                                                                     |
| Silhouettes des cellules filles        | `packages/client/src/game/glyphsTroops*.ts`, montrées par `ui/TroopGlyph.tsx` (ADR 0107)                                                                                                               |
| Signes du Centrosome                   | `packages/client/src/game/glyphsTroopStats.ts`, montrés par `ui/TroopFigure.tsx` (ADR 0131)                                                                                                            |
| Le rapport d'un combat                 | `packages/client/src/ui/BattleSheet.tsx`, `ui/BattleFacing.tsx`, `ui/BattleWhy.tsx`, réglés par `game/battleReport.ts` et `game/battleWhy.ts` (ADR 0168)                                               |
| Fiches d’envoi d’un groupe             | `packages/client/src/ui/SendSheet.tsx`, `ui/SendDock.tsx`, `ui/PartyPicker.tsx`, réglées par `game/partyChoice.ts` (ADR 0174)                                                                          |
| Rapports en icônes, légende du « ? »   | `packages/client/src/game/facts.ts`, `ui/FactView.tsx`, `ui/IconLegend.tsx` (ADR 0146, G-60)                                                                                                           |
| Cellules filles en route sur la carte  | `packages/client/src/ui/MapSwim.tsx` et `game/trip*.ts`, leur temps par `ui/MapSpot.tsx` (étiquette de la cible) et `ui/MapTrips.tsx` (sur le trajet), réglées par `game/cutTrips.ts` (ADR 0169, 0181) |
| Outils de gravure                      | `scripts/identite/`                                                                                                                                                                                    |
| Photo de profil                        | `packages/client/src/ui/Portrait.tsx`, sa forme par `cell/portraitShape.ts`, ses teintes par `game/portraitTint.ts`, son choix par `ui/ProfileTab.tsx` et `game/portraitChoice.ts` (ADR 0191)          |
| Le nom du joueur                       | `packages/client/src/ui/NameHead.tsx`, écrit par `ui/NameForm.tsx`, réglés par `game/naming.ts` (ADR 0229)                                                                                             |
| Le nom d'un robot                      | `packages/core/src/specimen.ts` (son numéro), écrit par `packages/client/src/game/organismName.ts` (ADR 0232)                                                                                          |
| Signaler un nom, et le juger           | `packages/client/src/ui/ReportName.tsx` et `ui/NamesPanel.tsx`, le nom caché par `game/nameVeil.ts` (ADR 0230)                                                                                         |
| Têtes de la photo de profil            | `packages/client/public/portrait/` (taillées dans les images du jeu par `scripts/make-portrait-heads.cjs`)                                                                                             |
| Figures des lignées d'APEX (jeu)       | `packages/client/public/apex/` (gravées, ADR 0065 ; chemin dans `src/game/apexFigure.ts`)                                                                                                              |
| Gravures des organites (la lame)       | `packages/client/public/organites/` (ADR 0134 ; originaux dans `refonte-ux\gravures\`, hors du dépôt)                                                                                                  |
| Gravures des lignées (film)            | `packages/client/public/planches/` (faites par `scripts/make-plates.cjs`)                                                                                                                              |
| Icônes de l'application                | `packages/client/public/icons/` (faites par `scripts/make-icons.cjs`, ADR 0155)                                                                                                                        |
| Page de présentation                   | `packages/client/public/decouvrir/` et `/discover/` (faites par `scripts/make-presentation.cjs`)                                                                                                       |
| Vidéo de présentation                  | `packages/client/public/decouvrir/origins27.webm` (faite par `scripts/make-video.cjs`)                                                                                                                 |
| Pourquoi cette charte                  | `docs/adr/0138-charte-v3-l-interface-sombre-remplace-l-atlas.md` (l'Atlas d'avant : ADR 0014)                                                                                                          |
| Le prototype validé                    | `refonte-ux\v3\` (hors du dépôt), son socle `refonte-ux\commun\gravure\`                                                                                                                               |
