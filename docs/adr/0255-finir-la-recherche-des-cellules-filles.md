# ADR 0255 — « Finir » vaut aussi pour la recherche des cellules filles

Date : 2026-12-28 · État : acceptée (accord du propriétaire du 28/12/2026) ; les points marqués « choix de Claude » sont à confirmer.
Branche `finir-troupes`, partie de `main` (70e84f39).

Change en partie l'ADR 0219 : un accélérateur a une troisième cible, et ses mesures d'usage aussi. Ni sauvegarde nouvelle, ni migration, ni
chiffre d'équilibre, ni palier, ni dépendance.

## Contexte

Le propriétaire a demandé, mot pour mot, le 28/12/2026 :

> « Serait il possible d'accélérer la recherche des troupes de cellule filles 2 puis 3 et 4 puis 5 ? »

La session qui coordonne lui a posé la question, mot pour mot :

> « Es-tu d'accord pour que j'ajoute « Finir » à la recherche des cellules filles 2 à 5, avec les accélérateurs et sans changer les durées ? »

Sa réponse, mot pour mot, le même jour :

> « Oui aux essences et oui à « Finir » pour les troupes »

La première moitié répond à une autre question, qui a son propre ADR.

Ces recherches durent 1, 24, 36 et 48 heures (`TROOP_RANKS`), moins ce que le Réticulum raccourcit. Rien ne pouvait les hâter.

## Décision

1. **`useBoost` reçoit une troisième cible, `rankResearch`**, à côté de `construction` et `research`. Mêmes règles que l'ADR 0219 : on ne retire
   que le temps gagné, à la milliseconde ; une heure à la fois, « Finir », ou toute la réserve quand elle est courte ; rien avant le palier 7, où
   les accélérateurs s'ouvrent. La première de ces recherches s'ouvre au palier 4 : elle s'attend encore entre les paliers 4 et 6.
2. **L'ordre nomme le niveau cherché** : `through: { goal, what: "troopRank", level }`. Un « Finir » arrivé trop tard est refusé
   (`nothingToBoost`) : il n'entame jamais la recherche du niveau suivant.
3. **Les mêmes boutons** (`ui/BoostTools.tsx`), sous le temps qui reste, dans l'onglet Évoluer, page Cellules filles. Le focus revient à
   la rubrique après « Finir » ; un refus se dit sous les boutons, comme ailleurs. Le « ? » de la page nomme l'accélérateur quand il se montre (G-60).
   Pas d'« Annuler » : cette recherche n'en a jamais eu.
4. **Le stock a une troisième rangée**, « Accélérer la recherche ». Sans recherche en cours, elle est éteinte et dit où en lancer une (F-03) ; une fois
   tous les niveaux acquis, elle disparaît. La phrase du stock devient « 1 h de moins sur un chantier, une évolution ou une recherche. »
   **Choix de Claude** : le propriétaire n'a parlé que de la recherche ; sans cette rangée, le stock mentirait sur ce que l'accélérateur sait faire.
5. **Une note de nouveautés**, `rankFinish`, au palier des accélérateurs.

Aucun tuto ne parle des accélérateurs : il n'y a rien à y corriger. La légende « Accélérateurs : chacun raccourcit une attente » reste vraie.

## Deux versions en même temps (C-16)

- **Un site resté ouvert** envoie ses ordres d'avant : ils veulent dire la même chose et ne touchent pas à la recherche. La partie garde sa forme
  (`rankResearch: { rank, endsAt }`) et sa version : il la relit sans recharger.
- **Un site neuf devant un serveur d'avant**, le temps d'une mise en ligne : l'ordre est refusé comme mal formé, rien n'est retiré, l'écran reprend la
  partie du serveur et dit que rien n'a été accéléré.

## La mesure (C-17)

Trois compteurs à part, par palier, écrits par le serveur à chaque ordre accepté : `boostRankHour`, `boostRankFinish` et `boostRankAll`. Ceux d'avant,
`boostHour`, `boostFinish` et `boostAll`, ne comptent donc toujours que les chantiers et les évolutions, et se comparent aux jours d'avant. Leurs
libellés, sur l'écran du gardien, le disent maintenant.

## Les robots n'y touchent pas

**Choix à trancher.** Aucun robot ne touche « Finir » : ils accélèrent une heure à la fois (ADR 0219). Le moteur leur donne donc exactement la même
saison qu'avant, et `pnpm test:mondes` comme `human.test.ts` restent verts, sans qu'aucune borne ait bougé.

Un robot qui accélère aussi cette recherche, après ses longues évolutions, ses chantiers et ses évolutions courtes, a été essayé sans être gardé. Trois
contrôles deviennent rouges :

| Contrôle                                                         | Borne      | Avant | Avec ce robot |
| ---------------------------------------------------------------- | ---------- | ----- | ------------- |
| Mondes où le présent a tout au rang 20 dès le jour 21            | 1 au plus  | 1     | 2             |
| Monde 33, quatre visites par jour : jour où tout est au rang 20  | 23 au plus | 23    | 24            |
| Monde 27, étoiles que les essences d'une saison paient, au total | 38 au plus | 38    | 39            |

Sur les huit mondes, ce que ce robot y gagne tient dans le bruit d'une partie à l'autre (médianes) :

| Joueur          | Tout au rang 20 | Niveau 5 acquis | Heures données aux niveaux | Puissance finale     |
| --------------- | --------------- | --------------- | -------------------------- | -------------------- |
| Présent         | 22,5 puis 22    | 14,5 puis 14,5  | 19,5 sur 884               | 229 708 puis 229 913 |
| Grand pilleur   | 22,5 puis 22,5  | 15 puis 14      | 18 sur 966                 | 259 920 puis 261 013 |
| Quatre visites  | 23 puis 22      | 15 puis 15      | 9 sur 747                  | 188 226 puis 190 331 |
| Ne pille jamais | 26 puis 25,5    | 15 puis 15      | 20 sur 779                 | 193 796 puis 196 854 |

L'attente d'un niveau vient surtout des organites qu'il demande, pas de sa recherche. **Ce que l'on perd** : les robots ne mesurent pas ce que fait un
joueur qui finit ses niveaux d'un coup.

## Écarté

- **Raccourcir ces recherches** : la question posée au propriétaire l'exclut.
- **Ouvrir les accélérateurs plus tôt**, au palier 4 : une condition d'ouverture changée, que personne n'a demandée.
- **Un bouton au Centrosome**, sous le niveau fermé : il mène déjà à la recherche ; une action a un seul endroit.
- **Compter ces ordres dans les trois compteurs d'avant** : on ne saurait plus lire quelle cible sert.

## Fichier de la barrière touché

`docs/regles/dette.json`, qui baisse : des commentaires retirés. Rien n'y est ajouté.

## Ce qu'on vérifie

- `core/src/boost.test.ts` : la propriété des ordres proposés sur les trois cibles, le niveau nommé, l'heure, la réserve courte, le palier.
- `server/src/boost.test.ts` : par le serveur, « Finir », l'ordre rejoué, la recherche finie entre-temps, le retard sur le niveau suivant, le refus
  avant le palier, le site resté ouvert, les trois compteurs.
- `client/src/ui/BoostTools.test.ts`, `BoostRefused.test.ts`, `boostFocus.test.ts`, `RankResearch.test.ts`, `game/priceIcons.test.ts` : les boutons, la rangée du
  stock et sa disparition, le refus, le focus, la légende.
- `scripts/essais/finir-troupes.cjs` : chaque état dans un vrai navigateur, à 320, 375 et 1280 px, en français et en anglais.
