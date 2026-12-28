# ADR 0246 — La première heure, l'énergie se remplit dès qu'elle est vide

Date : 2026-12-28 · État : acceptée (demande du propriétaire du 28/12/2026) ; les points marqués « choix de
Claude » sont à confirmer.
Branche `energie-premiere-heure`, partie de `prochaine-version`.

## Contexte

Le propriétaire, le 28/12/2026, mot pour mot :

> « On a un problème d'énergie dans la première heure. Il faut que ça se remplisse dès que c'est vidé pour que
> le joueur accroche dans la première heure »

La mesure lui donne raison. Un nouveau joueur qui joue bien n'a plus d'énergie avant la 20e minute. Ensuite, il
attend 20 minutes pour chaque point. Sur 43 minutes d'attente dans sa première heure, 39 sont passées sans énergie.

## Décision

1. **Pendant la première heure d'une partie, l'énergie revient à son maximum dès qu'elle est vide.**
2. **« Vide » veut dire « plus assez pour la sortie la plus chère »** (choix de Claude). Avec 1 point et des
   sorties à 2 ou 3, le joueur serait bloqué quand même. Ce seuil se calcule depuis tous les coûts de
   `packages/data` : récoltes, chasses, gisements, attaques, prédateurs, Léviathan. Il vaut 3 aujourd'hui.
3. **L'heure se compte depuis la naissance de la partie**, à l'heure du serveur. Elle revient à chaque partie
   neuve et à chaque saison. Sa durée est `BALANCE.energy.firstRefillSeconds`.
4. **À la fin de l'heure, l'énergie est pleine une dernière fois** (choix de Claude), puis reprend son rythme : 1 point toutes les 20 minutes.
5. **La récolte automatique en profite** (choix de Claude) : ses départs suivent la même règle.
6. **À l'écran, rien de plus à lire** : la jauge se remplit avec les grains qui volent déjà pour un gain. Le
   temps avant le prochain point ne s'écrit pas pendant l'heure, puisqu'il ne veut rien dire. Le « ? » de
   l'énergie l'explique en une phrase. Le premier tuto de récolte ne donne plus le chiffre de 20 minutes :
   il serait faux à cet instant.

## Rien n'est ajouté à la sauvegarde

L'état ne gardait pas l'instant de naissance. Il gardait `energyAt`, l'instant du dernier point gagné, toujours
passé. **Ce champ prend un second sens** : dans le futur, il dit jusqu'à quand dure la première heure.

- `createPlayer` le pose une heure plus loin.
- Personne ne le compare à la main : `packages/core/src/energy.ts` est le seul fichier qui l'interprète
  (`inFirstHour`, `firstHourEnd`, `energyAt`, `filledEnergy`, `spentEnergy`).
- Un nouveau palier et un remplissage ne le ramènent jamais en arrière.
- À la lecture d'une sauvegarde, il est borné à une heure après l'état : une partie abîmée n'a pas une énergie
  sans fin.
- La fin de l'heure est un événement daté d'`advance` : d'un bond ou par petits pas, le résultat est le même.

La forme de la sauvegarde ne change pas : elle reste à la version 46.

**Limite acceptée : les parties déjà nées n'en profitent pas**, même nées depuis moins d'une heure à la mise en ligne.
Rien dans leur état ne dit quand elles sont nées. La date est dans une autre table, et la reprendre demanderait un
script sur la base pour les quelques joueurs de cette heure-là.

**Retour arrière.** L'ancien code lit ces parties sans erreur. Pour celles qui sont dans leur première heure,
l'énergie ne remonterait pas avant la fin de cette heure.

## Mesure

Première heure de huit parties neuves, robot qui joue bien, médianes (`docs/equilibrage/journal.md`, 28/12/2026).

|                                                    | Avant     | Après     |
| -------------------------------------------------- | --------- | --------- |
| Temps passé dans des attentes d'une minute ou plus | 42 min 36 | 26 min 17 |
| La plus longue attente                             | 7 min 03  | 2 min 30  |
| Récoltes et chasses                                | 19        | 56        |

**La demande n'est remplie qu'à moitié.** L'énergie ne bloque plus jamais, mais deux autres freins prennent sa place :
les trajets de 3 minutes, et le repos des lieux. Ils sont traités à part, avec le chantier « début sans attente ».

La saison ne bouge presque pas : les médianes changent d'un jour au plus, et les 32 contrôles des huit mondes passent.

**Deux contrôles de `packages/bots` sont rouges**, laissés tels quels en attendant une décision :

- « Le défi reste un défi » : les huit débutants réussissent le défi du premier jour, il en faut sept au plus. Sur 24
  graines, 12 le réussissent avant, 20 après. C'est un vrai effet de la règle.
- « Le combattant passe devant le fermier », dans le seul monde 7/27/4 : 1 duel sur 3 au lieu de 2. Sur 48 mondes, le
  pilleur perd ce duel dans 2 avant et 3 après.

## Effacer et recommencer

Une partie neuve ne donne rien à emporter. Les attaques entre joueurs attendent le jour 2 de la saison et une chasse
gagnée, les alliances (dons, aide, cadeaux) le jour 9 et tous les paliers d'avant, et le coffre d'un ami invité le
palier 4, avec son propre maximum par saison (ADR 0216). L'énergie, elle, ne se donne pas.

## Mesures d'usage (C-17)

Comptées par le serveur, sans le joueur (`packages/server/src/firstHourMeasure.ts`) :

- `hourRefill` : une sortie envoyée pendant l'heure a rempli l'énergie ;
- `hourStayed` : le joueur est encore là dans les 5 minutes qui suivent la fin de l'heure ;
- `hourLater` : il est revenu plus tard.

Le nombre de naissances est déjà connu (`arrivees`). Les remplissages dus à la récolte automatique ne sont pas comptés.

## Ce qu'on vérifie

- `packages/core/src/energy.test.ts` : chaque endroit qui écrit ou lit l'énergie, et au hasard des ordres, jamais
  trop peu pour partir pendant l'heure.
- `packages/server/src/firstHour.test.ts` : l'heure du serveur seule compte, l'ordre rejoué ne remplit pas deux fois.
- `packages/client/src/game/firstHour.test.ts` : rouvrir la page ne rallonge pas l'heure.
- `packages/bots/src/human.test.ts` : les robots naissent avec elle.
- `scripts/essais/energie-premiere-heure.cjs` : la jauge avant, pendant et après, en français et en anglais.
