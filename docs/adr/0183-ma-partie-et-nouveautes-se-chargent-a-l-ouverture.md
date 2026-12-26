# ADR 0183 — « Ma partie » et « Nouveautés » se chargent à leur ouverture

Date : 2026-12-24 · État : proposé par l'agent `interface-senior`. Applique la règle F-15 ; suit
l'ADR 0173 (une seconde entrée de paquet) et prépare le chantier de l'ADR 0152, décision 8 (les
textes hors du premier chargement). Aucune décision du propriétaire n'est changée.

Remplacé en partie par l'ADR 0202 (25/12/2026) : au point 3, le nom d'un geste compté n'est plus
dans les tables communes.

## Contexte

Le premier chargement pesait 374,1 Ko de code pour un plafond de 375 (F-15,
`scripts/regles/budgets.json`). La fiche « Ma partie » y entrait en entier, avec ses écrans (son,
zoom, notifications, règles, suppression) et la page « Nouveautés », dont la liste et les textes
grandissent à chaque mise à jour. Un joueur ouvre cette fiche rarement.

## Décision

1. **`ui/AccountSheet.tsx` passe par `ui/LazyAccountSheet.tsx`** et `ui/OnDemand.tsx`, en mode fiche, comme
   le rapport de combat (`ui/LazyBattleSheet.tsx`) ; pas par `ui/OnDemandViews.tsx`, dont la fiche se sert
   déjà pour les statistiques, la triche et l'avis : ce serait un cycle. Le jeu et l'écran de la saison
   close passent par la même porte.
   - **L'attente se voit et se ferme** (F-05, G-18). Dès le toucher, un voile couvre le jeu et une fiche
     dit « Planche en préparation… », avec sa croix ; Échap et le voile la ferment aussi. C'est une
     option de `OnDemand` (`showWait`), allumée ici seulement : une fiche qui s'ouvre sans toucher du
     joueur garde sa marque cachée.
   - **La panne s'ouvre en fiche**, avec « Réessayer » puis « Recharger » ; sa fermeture ferme aussi la
     demande (F-05, F-12).
   - **Une fiche qui lève une erreur** la dit dans un dialogue, avec « Recharger », quand l'appelant donne
     de quoi la fermer (`onDismiss`) ; sinon l'écran de panne reste dans la page.
   - **Le morceau est préparé d'avance**, quatre secondes après l'ouverture, comme le moteur du son
     (`preload`, `game/lazyPart.ts`). `ui/SeasonGate.tsx` le demande une fois, dans le jeu comme saison
     close. Sans réseau ensuite, « Ma partie » s'ouvre donc encore (ADR 0013). Reste non couvert : un
     réseau perdu dans ces premières secondes, à la toute première visite de cette version.
   - **« Ma partie » passe par `ui/Dialog.tsx`** (F-12, G-17) : le focus y entre et y reste, Échap la
     ferme, son titre la nomme.
2. **« Nouveautés » vient avec « Ma partie », dans le même morceau.** On n'y entre que par cette fiche :
   un second morceau ajouterait une attente et un saut d'affichage à chaque ouverture.
3. **`data` a une seconde entrée, `@o27/data/updates`** : la liste des notes, son schéma et leurs textes
   (`update.*`, dans les deux langues et dans les deux modes de mots). Par l'entrée commune, le schéma lu
   au démarrage ramenait la liste au premier chargement. Une clé `update.*` n'est donc plus dans `fr` ni
   `en` : une note s'ajoute toujours aux mêmes fichiers (`updates.ts`, `i18n/fr/updates.ts`,
   `i18n/en/updates.ts`), et son vrai terme, s'il en faut un, dans `i18n/updates-science.ts`. Le nom de
   l'entrée du menu et celui du geste compté restent dans les tables communes.
4. **Les textes des règles et de la confidentialité** (`legal.*`) ont aussi leur entrée,
   `@o27/data/legal` (`i18n/legal.ts`), pour que rien ne les ramène par l'entrée commune.
5. **Les styles de « Ma partie » viennent avec elle** (`ui/AccountSheet.css`, `ui/SettingsTab.css` et la
   feuille de chacun de ses écrans), au lieu de `theme/app.css`.

Les contrôles de `data` lisent ces textes comme avant : la voix de la charte (`charte.test.ts`), les noms
des organites, la promesse du garanti (`heroes.test.ts`). Pour les textes du lien, du déménagement,
`legal.*` et `update.*`, un seul essai de `data.test.ts` vérifie les mêmes clés dans les deux langues, aucun
texte vide, aucune apostrophe droite, aucune clé écrite dans deux recueils.

## Conséquences

- Premier chargement : code de 374,1 à 367,0 Ko (plafond 375), styles de 18,6 à 18,0 Ko (plafond 20).
  Le plafond ne bouge pas.
- « Nouveautés » n'a pas de pastille aujourd'hui, donc rien d'elle n'est à connaître au démarrage. Une
  pastille, si elle venait, lirait une date rangée dans l'entrée commune, pas `@o27/data/updates`.
- `packages/client/src/firstLoad.test.ts` suit les imports depuis `main.tsx` et échoue si la fiche, un de
  ses écrans, les notes ou les règles reviennent dans le premier chargement.
