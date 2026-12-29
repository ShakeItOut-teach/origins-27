# ADR 0236 — Le début sans attente

Date : 2026-12-29 · État : acceptée pour les quatre demandes du propriétaire ; les points marqués « choix de Claude » sont à
confirmer. Branche `debut-sans-attente`, partie de l'heure de jeu réel et de la récompense de ligue réunies (70e84f39).
**Change le point 5 de l'ADR 0248** (la réserve de 3 points), et l'ADR 0246 sur la récolte automatique après l'heure.
Change en partie l'ADR 0219 (point 11 : l'heure offerte sert aux chantiers dès le palier 1), l'ADR 0161 (points 2 et 7 : la récolte automatique repart
aussi sans retour, et l'heure d'une place libre suit la vraie partie), l'ADR 0200 (l'heure où les organites du niveau 2 sont prêts), l'ADR 0250 (39 étoiles
de héros), l'ADR 0244 (points 3, 6 et 8 : ces boutons paraissent dans la file avant le palier des accélérateurs, et la phrase de refus) et l'ADR 0080
(décision 2 : l'ordre des accélérateurs s'ouvre dès le palier 1). Complète l'ADR 0255.

## Contexte

Les demandes du propriétaire, mot pour mot :

> « Sur un nouveau joueur, qui commence et qui joue bien, il y a beaucoup de temps morts, 3 mins pour aller et revenir d'une
> culture c'est trop long.
> J'aimerais qu'une heure soit donnée gratuitement que les joueurs puissent accélérer des le début leurs bâtiments et
> constructions sans qu'ils aient a attendre »

> « 1h faut que ce soit fluide »

> « On pourrait laisser 6 d'énergie minimum avec la récolte automatique. Que le joueur puisse jouer quand même quand il se
> connecte »

> « J'ai fais lancer dans un autre chat l'ajout d'une heure offerte dans le premier coffre pour finir les chantiers rapidement
> et l'avoir des le début. Ou en est ce ?
> Oui j'avais demandé de raccourcir les trajet aussi.
> Okay pour le repos ça je ne l'avais pas vu ni demandé à le corriger »

> « Mets aussi le début sans attente en ligne quand c'est prêt »

La réserve de 6 seule rend la récolte automatique plus faible : elle s'arrête plus tôt et ne repart pas. Question posée :

> « Es-tu d'accord pour que la récolte automatique reparte toute seule quand l'énergie revient, tout en gardant 6 d'énergie ? »

Sa réponse, le 28/12/2026 (l'autre question portait sur la sortie des eaux du grand pilleur, ADR 0247) : « Oui aux deux ».

## Décision

1. **Le deuxième type de lieux de la goutte se récolte en 1 minute**, au lieu de 3. Même gain, même énergie.
2. **Les lieux se reposent moins** : 1 minute au lieu de 2 pour les plus proches, 3 au lieu de 10 pour les suivants. Le troisième
   type ne change pas (10 minutes de trajet) : la quête « une récolte d'au moins 10 minutes » reste faisable dans la goutte.
3. **Une heure d'accélérateurs sert dès qu'on peut bâtir.** C'est l'heure que le premier coffre d'arrivée donnait déjà, fermée jusqu'au
   jour 4 : elle n'est pas ajoutée (choix de Claude). Les autres accélérateurs, ceux des coffres suivants compris, gardent
   leur palier (choix de Claude) : ouverts tous ensemble, ils videraient les premiers jours de tout chantier.
   Cette heure ne sert qu'aux chantiers : la recherche des cellules filles, possible dès le palier 4, attend le palier 7 comme le dit l'ADR 0255. `boostOpen`
   (`packages/core/src/start-boost.ts`) est la seule règle, pour l'écran comme pour le serveur, qui répond `locked` avant.
4. **La récolte automatique garde 6 points, et repart seule** quand l'énergie est revenue, qu'un lieu est reposé et qu'il y a de la place.
   Allumée sans sortie dehors, ou éteinte puis rallumée, elle attend de la même façon : elle part à la jauge pleine.
   **« Quand l'énergie revient » veut dire : jauge pleine** (choix de Claude, à confirmer). Voir « Pourquoi attendre la jauge pleine ».
5. **Elle attend le joueur un jour au plus après son dernier signe** (choix de Claude). Au-delà, un simple passage la relance dans les vingt minutes, et
   son premier ordre tout de suite. Sans cette limite, rattraper 26 jours d'absence demandait jusqu'à 3 800 tours de calcul et 4 secondes au serveur (règle B-22).
6. **Tant que la première heure remplit l'énergie, elle ne repart pas d'elle-même** (choix de Claude). Un retour de récolte la relance comme avant, mais rien ne la
   réveille entre deux : elle prenait les lieux proches avant le joueur, et l'attente de la première heure remontait de 14 min 32 à
   19 min 35. Dès que le joueur s'absente deux minutes, elle peut repartir.

## Pourquoi attendre la jauge pleine

La première version codée repartait dès le premier point au-dessus de la réserve. Elle faisait plus de 70 petites récoltes par jour d'absence, et le joueur
revenait toujours avec 6 points au lieu de 10. Sur 24 mondes, qui vient quatre fois par jour perdait 10 % de puissance (188 000 à 169 000), et qui vient dix
fois finissait un demi-jour plus tôt. Un point gagné sous la jauge pleine n'est jamais perdu ; au-dessus, il l'est. Attendre la jauge pleine ne dépense donc que de
l'énergie qui allait se perdre : le joueur trouve 6 à 10 points, et la perte disparaît.

Seule la relance sans lui attend. Une récolte qu'il lance part tout de suite, et ses suites s'enchaînent jusqu'à la réserve, comme quand il allume la récolte
automatique pendant une sortie. Rappelée par le joueur, elle attend qu'il en envoie une autre.

Quand la cellule change de place, dans la goutte ou l'océan, elle n'attend plus l'ancien lieu : elle vise le gisement le plus proche d'où elle est. Rallumée après
une remontée, de même.

Ce que le joueur voit pendant l'attente : le bouton de la récolte automatique reste allumé, et le compteur dit l'énergie, avec le temps avant le point suivant quand il y a la largeur. Le tuto,
l'aide et les nouveautés disent qu'elle repart seule quand l'énergie est pleine. Aucun bandeau nouveau.

Les chiffres sont dans `packages/data` : `expedition.bands`, `boost.startMinutes` (60), `energy.autoKept` (6) et
`expedition.autoAwayHours` (24).

## Une seule règle pour la réserve

L'ADR 0248 gardait 3 points pendant une pause de la première heure, pour que le joueur revenu puisse partir. Les 6 points le font aussi,
et partout. `keptEnergy` (`packages/core/src/energy.ts`) est donc la seule règle : 0 tant que l'énergie se remplit d'elle-même, 6 sinon.
Il n'y a pas deux réserves à additionner. Un essai vérifie que 6 paie la sortie la plus chère, et reste sous la jauge pleine.

## Dans la partie

**Sauvegarde 50.** Deux champs, écrits seulement s'ils disent quelque chose :

- `startBoostMs` : la part de `boostMs` qui sert avant le palier des accélérateurs. « Finir » la dépense d'abord. Une partie plus ancienne,
  encore avant ce palier, ouvre une heure de ce qu'elle a déjà ; aucune ne perd rien ;
- `autoNext` : le lieu de la dernière récolte automatique, quand elle attend de repartir (`save-auto.ts`). Vide pour une partie plus ancienne : elle attendra à la
  prochaine récolte.

**La relance est un instant daté** (`packages/core/src/auto-resume.ts`), comme un retour ou un minuit : la même partie d'un bond ou par petits pas. Il se
calcule sur ce qui ne dérive pas, la jauge pleine et le repos des lieux. La place, elle, se libère par une dépense, un pillage, ou parce que les cellules filles
mangent plus qu'on ne produit, et rien ne date ce moment. On réessaie donc après chaque événement, après chaque ordre, et toutes les vingt minutes à heure fixe, 72 fois au plus
par absence. Pendant un déplacement de la cellule, rien ne repart.

**Site resté ouvert** : il propose de recharger. **Retour arrière** : l'ancien moteur refuse ces parties ; on répare en avant (ADR 0241).

## Un défaut plus ancien, corrigé à part

Trois sorties dehors, l'écran dit quand une place se libère. Il ne regardait que l'énergie, au prix du lieu le moins cher, et taisait le retour d'une récolte qui
« allait repartir ». Mais elle ne repartait pas quand la réserve était pleine, ou quand le seul lieu reposé coûtait plus que l'énergie restante. L'heure annoncée était
donc trop tardive. `sortieSlots` (`packages/core/src/sortie-slots.ts`) suit maintenant la partie jusqu'au retour, par le moteur lui-même : une seule règle. L'essai
compare l'annonce au vrai instant, sur six mondes.

## À l'écran

- « Finir » apparaît sur un chantier dès le palier 1, à qui a ouvert son premier coffre. Le Stock ne montre les accélérateurs qu'à leur palier, comme avant.
- Tuto de la récolte automatique : « Envoyez la première : les autres s'enchaînent. Passé votre première heure, elles s'arrêtent à {energyKept} d'énergie et
  repartent à {energyMax}, si la place suffit. »
- Refus d'un accélérateur faute de réserve : « … Les coffres en donnent, l'aide dit quand ils servent. »
- Le « ? » de la fiche et de la file, et l'aide, disent le jour où les autres accélérateurs servent au plus tôt (jour 4), calculé depuis les données.
- Aide : deux questions, « À quoi sert "Finir" ? » et « Pourquoi ma récolte automatique attend-elle ? ».
- Nouveautés : trois notes, chacune au palier de ce qu'elle dit. Phrases du tuto, de l'aide et des notes : choix de Claude.

**En attente du propriétaire.** Avant le jour 4, les coffres montrent des accélérateurs qui ne servent pas encore, et le Stock ne montre pas l'heure offerte. Rien ne change
ici : faut-il ne montrer que les accélérateurs utilisables, et l'heure offerte dans le Stock avant le jour 4 ?

Usage (C-17). `boostFinish` porte déjà le palier du joueur : au-dessous du palier des accélérateurs, c'est l'heure offerte. Pour la relance, deux comptes à chaque retour après
plus de cinq minutes, récolte automatique allumée : `autoBack`, les retours, et `autoBackTrips`, les récoltes rentrées pendant l'absence. Leur rapport dit si la jauge pleine et les 24 h
servent. Une absence qu'un combat entre joueurs a déjà fait avancer est sous-comptée, comme pour l'heure de jeu réel (ADR 0248).

## 39 étoiles de héros dans la partie témoin

Dans le monde 27, le joueur à dix visites ouvre 424 coffres de héros au lieu de 413 et peut payer 39 étoiles, pour 38 permises (ADR 0250). Question posée au
propriétaire :

> « Es-tu d'accord pour que cette limite passe de 38 à 39 étoiles de héros par saison ? »

Sa réponse, le 28/12/2026 : « Oui pour les 39 étoiles et oui à la détection des robots ». La borne de `packages/bots/src/human.test.ts` passe à 39 ; aucune autre
ne bouge. Dans 25 mondes, la moyenne passe de 39,9 à 40,3 étoiles.

## Ce qui a été écarté

- **Ouvrir tous les accélérateurs dès le début** : 45 heures à la vingtième minute.
- **Repartir au premier point au-dessus de la réserve** : voir « Pourquoi attendre la jauge pleine ».
- **Monter le prix des hauts niveaux d'un cran**, pour rendre la date du joueur présent : le récolteur ne sortait plus des eaux dans 5 mondes sur 8, et ce prix ne rendait pas
  la puissance perdue à quatre visites.
- **Relancer toutes les minutes** : des réveils pour rien, et un coût qui grandit avec l'absence.
- **Laisser la relance sans limite de temps** : voir le point 5.

## Mesures

Tableaux avant et après dans `docs/equilibrage/journal.md`, « Le début sans attente ».

- **Première heure, qui joue bien** : 27 min 14 d'attente avant, 14 min 32 après ; la plus longue, 2 min 25 puis 1 min 44.
- **Première heure, guidé** (une sortie à la fois) : 25 min 43, puis 15 min 45. Sa plus longue attente ne baisse pas : 2 min 31, puis 2 min 36.
- **Les huit mondes du contrôle** : tout tient, sans changer une borne ni un prix.
- **Dans vingt-quatre autres mondes** que le contrôle ne joue pas, contre la version en ligne le 28/12/2026 : dix visites a tout au rang 20 avant le jour 22 dans 3 mondes au lieu de 1 ; le grand pilleur sort des eaux avant le jour 23 dans 4 au lieu
  de 2 ; le récolteur a tout au rang 20 avant le jour 25 dans 2 au lieu de 4. La tolérance d'un monde sur huit (ADR 0250), jugée sur les huit mondes du contrôle, vaudrait ici 3 mondes, et aucun pour le récolteur.
- **Le grand pilleur reste le plus puissant** dans les 24 mondes, devant dix visites et devant le récolteur. Il gagne aussi ses 96 duels sur 96 contre le joueur à dix visites, comme avant. Dans ces 96 mondes-là, dix visites a tout au rang 20 avant le jour 22 dans 8 au lieu
  de 13.
- **Deux visites par jour, un pillage** : 116 milliers de puissance en moyenne au lieu de 82, rang médian 12 au lieu de 36, sans dépasser aucun joueur plus présent. À la fermeture, il est plus souvent attaquable par un humain (la règle des 50 %) :
  par dix visites dans 4 mondes sur 9 au lieu de 0, par quatre visites dans 9 au lieu de 3, par le grand pilleur dans 1 au lieu de 0.
- **Qui vient encore moins gagne aussi** : deux visites sans pillage, 78 puis 102 milliers, rang médian 39 puis 21 ; une visite, 10 puis 38 milliers, rang médian 347 puis 150. L'ADR 0073 ne voulait pas du premier au-dessus du rang 50 : c'était déjà manqué.
- **Avec « Finir » sur la recherche des cellules filles (ADR 0255)** : les robots du dépôt ne s'en servent pas. Avec un robot d'essai qui s'en sert, dans ces 24 mondes : dix visites avant le jour 22 dans 3, dont un au jour 20 ; grand pilleur sorti avant le
  jour 23 dans 4 ; récolteur avant le jour 25 dans 2. Il n'y a plus de marge : la prochaine récompense qui accélère la saison demandera un réglage.

## Contrôles

- `packages/core/src/start-boost.test.ts` : l'heure offerte, les autres coffres, les parties d'avant, la recherche des cellules filles fermée avant le palier 7.
- `scripts/essais/finir-troupes.cjs` : `niveau-offerte` et `stock-offerte`, l'heure offerte au palier 6 n'y montre rien.
- `packages/core/src/auto-resume.test.ts` : la réserve, chaque cause de relance, la récolte lancée par le joueur, la première heure jeu ouvert et jeu fermé, le déplacement, l'absence, le coût, d'un bond ou par petits pas,
  l'allumage sans sortie, la place libérée par l'entretien, la remontée.
- `packages/core/src/save-auto.test.ts` : l'exemple figé de la sauvegarde 50.
- `packages/core/src/sortie-slots.test.ts` : l'heure annoncée est la vraie, et le calcul finit, saison ouverte ou fermée.
- `packages/server/src/firstHour.test.ts` et `friendChests.test.ts` : les comptes d'un retour, et ceux des coffres d'ami quand une récolte repart sur le même ordre.
- `packages/server/src/boost.test.ts` : « Finir » avant le palier des accélérateurs, par le serveur.
- `packages/bots/src/first-session.test.ts` : les robots de la première heure touchent « Finir ».
  Celui qui ne récolte jamais est joué deux fois. Sans « Finir », jamais plus de 3 minutes sans chantier, comme avant. Avec « Finir », il attend une fois
  5 min 02 vers la seizième minute ; dans la version d'avant, il attendait 4 min 12 à partir de 18 min 31, juste après la fin du contrôle. Entre les deux mêmes
  chantiers, 5 min 03 dans les deux cas. Sur une heure, 55 min 52 sans rien à faire au lieu de 55 min 45, et 23 niveaux au lieu de 20.
- `scripts/essais/debut-sans-attente.cjs` : les écrans, à trois largeurs, dans les deux langues.
