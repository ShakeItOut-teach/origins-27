# ADR 0246 — La première heure, l'énergie se remplit dès qu'elle est vide

Date : 2026-12-28 · État : acceptée (demande du propriétaire du 28/12/2026) ; les points marqués « choix de
Claude » sont à confirmer. **Les points 3, 4 et 5, la partie sur la sauvegarde et les mesures d'usage sont
changés par l'ADR 0248.** Changée en partie par l'ADR 0236 (29/12/2026) : la récolte automatique garde 6 points après l'heure.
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
3. _(Changé par l'ADR 0248 : elle ne compte que le temps joué, dans les 24 premières heures.)_ **L'heure se compte depuis la naissance de la partie**, à l'heure du serveur. Elle revient à chaque partie
   neuve et à chaque saison. Sa durée est `BALANCE.energy.firstRefillSeconds`.
4. _(Changé par l'ADR 0248 : elle est pleine à chaque pause, et à la fin de l'heure.)_ **À la fin de l'heure, l'énergie est pleine une dernière fois** (choix de Claude), puis reprend son rythme : 1 point toutes les 20 minutes.
5. _(Changé par l'ADR 0248 : en pause, elle garde 3 points ; par l'ADR 0236 : 6 points, en pause comme après l'heure.)_ **La récolte automatique en profite** (choix de Claude) : ses départs suivent la même règle.
6. **À l'écran, rien de plus à lire** : la jauge se remplit avec les grains qui volent déjà pour un gain. Le
   temps avant le prochain point ne s'écrit pas pendant l'heure, puisqu'il ne veut rien dire. Le « ? » de
   l'énergie l'explique en une phrase. Le premier tuto de récolte ne donne plus le chiffre de 20 minutes :
   il serait faux à cet instant.

## Rien n'est ajouté à la sauvegarde

_(Changé par l'ADR 0248 : sauvegarde 48, avec le champ `firstHour`. `energyAt` dit la fin d'une fenêtre de deux minutes, et n'est plus posé à
une heure. Un site resté ouvert propose de recharger, et l'ancien moteur refuse ces parties. Ce qui suit décrit la version 46.)_

L'état ne gardait pas l'instant de naissance. Il gardait `energyAt`, l'instant du dernier point gagné, toujours
passé. **Ce champ prend un second sens** : dans le futur, il dit jusqu'à quand dure la première heure.

- `createPlayer` le pose une heure plus loin.
- `packages/core/src/energy.ts` dit seul si l'heure court et quand elle finit (`inFirstHour`, `firstHourEnd`).
  `reserves.ts` lit aussi le champ, pour le rythme ordinaire seulement.
- Un nouveau palier et un remplissage ne le ramènent jamais en arrière.
- À la lecture d'une sauvegarde, il est borné à une heure après l'état : une partie abîmée n'a pas une énergie
  sans fin.
- La fin de l'heure est un arrêt daté d'`advance`, et l'énergie y est remplie avant tout ce qui arrive au même instant :
  d'un bond ou par petits pas, le résultat est le même.

La forme de la sauvegarde ne change pas : elle reste à la version 46 (choix de Claude). Monter à 47 ferait recharger tous les
sites ouverts et fermerait le retour arrière simple, pour un défaut qui passe seul.

**Site resté ouvert.** Une partie née sur le serveur neuf et jouée sur l'ancien site montre la bonne énergie, mais un délai faux
avant le prochain point : jusqu'à 1 h 20. À la fin de l'heure, il ne montre la jauge pleine qu'à la réponse suivante du serveur.
Entre un départ et la réponse du serveur, il peut aussi refuser une sortie que le serveur accepterait. Rien n'est perdu :
recharger suffit, et l'affichage redevient juste seul après la première heure. Les parties déjà nées ne sont pas touchées.

**Limite acceptée : les parties déjà nées n'en profitent pas**, même nées depuis moins d'une heure à la mise en ligne.
Rien dans leur état ne dit quand elles sont nées. La date est dans une autre table, et la reprendre demanderait un
script sur la base pour les quelques joueurs de cette heure-là.

**Retour arrière.** L'ancien code lit ces parties sans erreur. Pour celles qui sont dans leur première heure,
l'énergie ne remonterait que 20 minutes après la fin de cette heure, sauf nouveau palier.

## Mesure

Tout est mesuré sur `505ebf56`, ce chantier fusionné avec la nuit de 8 h 30 et le robot corrigé (ADR 0240), avec et sans la règle.
Première heure de huit parties neuves, robot qui joue bien, médianes (`docs/equilibrage/journal.md`, 28/12/2026).

|                                                    | Avant     | Après     |
| -------------------------------------------------- | --------- | --------- |
| Temps passé dans des attentes d'une minute ou plus | 42 min 36 | 26 min 17 |
| La plus longue attente                             | 7 min 03  | 2 min 30  |
| Récoltes et chasses                                | 19        | 56,5      |

**La demande n'est remplie qu'à moitié.** L'énergie ne bloque plus jamais, mais deux autres freins prennent sa place :
les trajets de 3 minutes, et le repos des lieux. Ils sont traités à part, avec le chantier « début sans attente ».

Nées aux jours 9, 14 ou 20, les parties gagnent autant : 38 à 39 minutes d'attente avant, 22 à 26 après. Le robot mesuré ne pille pas et ne se sert pas de l'alliance.

La saison ne bouge presque pas : les médianes de fin changent d'un jour au plus, et les 33 contrôles des huit mondes passent. Aucun de ces huit mondes n'a son grand pilleur au
jour 25 ; un seul a son présent au jour 25, le seul permis. Les niveaux gagnés en restant toute la première heure sont rattrapés le lendemain, qu'on naisse au
jour 1, 9 ou 18 ; né au jour 9 ou 18, on finit derrière celui du jour 1, dans les huit mondes.

**Le défi du premier jour devient plus facile.** Sur 24 débutants, 12 le réussissaient avant, 20 après. Question posée au
propriétaire le 28/12/2026, mot pour mot :

> « Acceptes-tu que le défi du premier jour devienne plus facile, avec environ 8 débutants sur 10 qui le réussissent ? »

Sa réponse : « Accepté ». Le contrôle « le défi reste un défi » garde sa règle (pas réussi par tout le monde) et se lit sur
24 graines au lieu de 8, qui le réussissent toutes.

**Le duel du grand pilleur contre le présent se juge sur plusieurs mondes.** L'essai « Le combattant passe devant le fermier » exigeait 2 points sur 3 dans une seule partie : graine 7, monde 27,
place 4. Avec la règle, le pilleur y perd contre le présent, à 0,2 % de troupes restantes. Ce monde était déjà fragile : sur 19 graines, il y perd 6 fois sans la règle et 5 fois avec. Question
posée au propriétaire le 28/12/2026, mot pour mot :

> « Es-tu d'accord pour que le gros attaquant doive battre au moins 8 fois sur 10, sur plusieurs mondes, un joueur qui attaque moins que lui, au lieu de devoir gagner dans ce seul monde
> d'essai ? »

Sa réponse, mot pour mot :

> « Oui tant que le gros joueur pilleur reste globalement plus puissant ça me va. »

Ce que chaque essai juge maintenant :

- `packages/bots/src/tournoi.test.ts`, monde 27 : le grand pilleur prend au moins 2 points sur 3 contre le récolteur et contre le paisible, qui n'attaquent pas. Exigence inchangée.
- `packages/bots/src/tournoi-mondes.test.ts`, quatre mondes et toutes leurs paires : il gagne au moins 80 % des rencontres contre le présent, et autant contre le récolteur. Cet essai existait
  (ADR 0124) et ne change pas.

Sa condition est tenue. Face au présent du même monde, le grand pilleur gagne dans 93 mondes sur 96, avec 24 % de troupes restantes de plus en médiane (22 % sans la règle). Sur les huit mondes de la
saison, il finit avec 254 000 de puissance contre 225 000.

## Effacer et recommencer

Avant le jour 9, une partie neuve ne donne rien à emporter. Les rivaux simulés attendent le jour 2 et une chasse gagnée,
les attaques entre joueurs le jour 3, les alliances (dons, aide, cadeaux) le jour 9. Le coffre d'un ami invité attend le
palier 4, avec son propre maximum par saison (ADR 0216). L'énergie, elle, ne se donne pas.

Une partie née après le jour 9 ouvre tout cela à sa première chasse gagnée : elle peut donner à une alliance dans son
heure, et un autre visiteur peut recommencer. C'était déjà possible. La limite reste la même, 20 dons par jour et par
partie, plus 2 par niveau de la technologie des dons. L'énergie n'était pas le vrai frein : la production, les coffres et
la boutique d'alliance payaient déjà l'essentiel (estimé d'après les prix, pas mesuré). Aucune garde n'est ajoutée
(choix de Claude).

## Mesures d'usage (C-17)

_(Changé par l'ADR 0248 : `hourBack`, `hourUsed` et `hourLost` remplacent `hourStayed` et `hourLater`, qui ne s'écrivent plus.)_

Comptées par le serveur, sans le joueur (`packages/server/src/firstHourMeasure.ts`) :

- `hourRefill` : une sortie envoyée pendant l'heure a rempli l'énergie ;
- `hourStayed` : le joueur est encore là dans les 5 minutes qui suivent la fin de l'heure ;
- `hourLater` : son premier signe après l'heure (visite, ordre, ou message de discussion qui écrit la partie, ADR 0247) vient plus tard. Il a pu rester là sans rien envoyer.

Une partie dont la fin de l'heure est passée par un combat entre joueurs, joué avant la visite, n'est pas comptée.

Le nombre de naissances est déjà connu (`arrivees`). Les remplissages dus à la récolte automatique ne sont pas comptés.

## Ce qu'on vérifie

- `packages/core/src/energy.test.ts` : chaque endroit qui écrit ou lit l'énergie, et au hasard des ordres, jamais
  trop peu pour partir pendant l'heure.
- `packages/server/src/firstHour.test.ts` : l'heure du serveur seule compte, l'ordre rejoué ne remplit pas deux fois.
- `packages/client/src/game/firstHour.test.ts` : rouvrir la page ne rallonge pas l'heure.
- `packages/bots/src/human.test.ts` : les robots naissent à leur première visite, avec elle, même en cours de saison.
- `scripts/essais/energie-premiere-heure.cjs <adresse> [dossier] [langues] [adresse du faux serveur]` : la jauge avant, pendant, juste avant
  la fin et à la fin, l'aide, les nouveautés, le tuto de récolte, « Refaire » et les trois lignes du gardien (cette dernière page
  demande un serveur local lancé avec `VITE_SERVER=on`), en français et en anglais.
