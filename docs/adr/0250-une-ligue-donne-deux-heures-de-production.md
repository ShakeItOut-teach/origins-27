# ADR 0250 — Une ligue donne deux heures de production, et des coffres aux cinq premiers

Date : 2026-12-28 · État : acceptée (accord du propriétaire du 28/12/2026) ; les points marqués « choix de Claude »
sont à confirmer. Branche `recompense-de-ligue`, partie de `heure-de-jeu-reel` (sauvegarde 48).
**Change l'ADR 0135** (d'où viennent les coffres de héros). **Change en partie** les ADR 0141 et 0145 (le prix et la
durée des niveaux 6 à 20), 0142 et 0200 (les dates des huit mondes), 0173 (les étoiles d'une saison). **Complète** les ADR 0139 et 0145 (le contenu des
coffres), et 0015 (qui compte dans l'océan). Les dix invités de l'ADR 0192 comptent comme les autres.
Changée en partie par l'ADR 0236 (29/12/2026) : le joueur à dix visites est premier 9 jours sur 19 au plus au milieu des huit mondes, au lieu de 4 jours dans le monde 27.

Complétée par l'ADR 0259 (29/12/2026) : le concours de la semaine donne aussi des heures de production et des coffres de héros, par la même courbe.

**Remplacée en partie par l'ADR 0262** (29/12/2026) : le classement ne donne plus de coffres de héros. Les heures de production et les protéines restent.

Changé en partie par l'ADR 0263 (29/12/2026) : la fiche de la ligue dit le temps qui reste, et non « À minuit » ; le classement ouvert a son nom et son « ? », qui dit les points.

Changée en partie par l'ADR 0290 (02/01/2027) : le classement s'ouvre au jour 2, la première ligue se règle au minuit qui le finit.

Complétée par l'ADR 0271 (30/12/2026) : les Spécimens pillent plus, et remontent au classement Pillards.

## Contexte

Au jour 6, en ligue Chasseur, minuit rapportait 150 sucres, 75 briques et 15 protéines à un joueur qui avait 74 066 sucres
en réserve : moins de deux secondes de jeu. Le propriétaire, mot pour mot, le 28/12/2026 :

> « On a un problème avec les récompenses. J'aimerais que la récompense donne des ressources de l'équivalent de 2h de
> production avec le niveau médian des joueurs. Et j'aimerais que le top 1 ait 5 coffres, top 2 4. Top 3 3 top 4 2 top 5 1.
> Et dans les ligues inférieurs ça ne change pas, juste ça fait la médiane des productions de la ligue en question »

Question posée ensuite : « Es-tu d'accord pour donner les coffres aux cinq premiers de l'océan seulement, et les 2 heures de
production à toutes les ligues ? » Sa réponse : « Oui ».

## Décision

1. **Chaque minuit, le coffre de ligue contient deux heures de la production du joueur classé au milieu de sa ligue**, en ATP
   et en lipides. Tous les joueurs d'une ligue reçoivent autant.
2. **Les rangs 1 à 5 de l'océan trouvent dans leur coffre de ligue 5, 4, 3, 2 et 1 coffres de héros.** Ce sont des coffres
   ordinaires. Ceux qu'un Spécimen aurait gagnés ne vont à personne.
3. **Les protéines ne changent pas** (choix de Claude) : 30, 20, 15, 11, 8 ou 5 selon la ligue. La cellule n'en produit pas,
   donc « deux heures de production » n'en dit rien, et en retirer aurait surpris.
4. **Le rang et la ligue sont ceux du jour qui s'achève.** Le moteur lisait le classement à minuit pile, avec les Spécimens du
   lendemain : l'écran annonçait une chose, minuit en versait une autre. Il lit maintenant l'instant d'avant, par la fonction
   que l'écran appelle.
5. **Rien au dernier minuit** (choix de Claude) : la partie est finie, le coffre ne servirait plus. Il reste 23 nuits payées.

## D'où vient la production du milieu

On connaît la puissance de chacun, pas sa production : un Spécimen n'a pas de Mitochondries. `leagueReward.sugarPerHour`
(`packages/data/src/league.ts`) traduit l'une en l'autre, et les lipides valent 38 % de l'ATP. La courbe vient de trois saisons de
robots, vérifiée sur 40 mondes. Production réelle sur estimée, en moyenne, dès le jour 4 : de 0,91 (grand pilleur) à 1,11 (deux visites). À une
seule visite par jour, 1,30 : la courbe sous-estime ce joueur, qui a peu de troupes pour sa production. C'est la production brute, avant ce que mangent les cellules filles, comme pour un coffre de quête (ADR 0145).

Écarté : un tableau par jour et par ligue (ce ne serait pas la médiane des joueurs) ; la vraie production des humains (elle montrerait
l'économie des autres, B-18) ; le score « cellule » (deux fois trop bas pour les Spécimens).

**À refaire** quand un chantier change la production ou la puissance d'une cellule : la courbe ne suit pas toute seule.

## D'où viennent les coffres, pour le joueur

Cinq coffres qui apparaissent seuls ne s'expliquent pas. Trois formes comparées :

- **Dans le coffre de ligue** (retenue, choix de Claude) : une seule ouverture dit « +5 coffres de héros », même vue deux jours plus tard.
- Versés à minuit, avec une annonce au retour : une fenêtre de plus, perdue si on la ferme, et rien ne la relie au rang.
- Versés à minuit, expliqués au classement seulement : aucun nouveau numéro de sauvegarde, mais le joueur les trouve avant l'explication.

**Sauvegarde 49.** Un coffre en attente garde `heroChests`, écrit seulement s'il y en a. Une partie plus ancienne ne change que de numéro,
et ses coffres déjà gagnés gardent leur contenu. Un site resté ouvert reçoit une partie plus récente que lui et propose de recharger
(C-16). L'ancien moteur refuse une partie 49 : on répare en avant, comme pour les ADR 0241 et 0248.

## Abus et limites

- **Descendre exprès d'une ligue ne paie jamais** : le milieu d'une ligue haute est toujours plus puissant. Le schéma refuse une courbe
  qui redescend.
- **Gonfler le milieu** : un joueur ne le déplace que d'un rang.
- **Choisir son moment** ne change pas un tirage : il dépend du numéro du coffre, pas de l'heure.
- **Accepté** : minuit se calcule à la visite suivante, avec les autres humains tels qu'ils sont alors (ADR 0015). Le rang peut avoir
  bougé, et deux humains peuvent toucher les cinq coffres de la même nuit. L'éviter demanderait de calculer tout l'océan à minuit.
- **Jamais sans eux** : si le serveur ne peut pas lire les autres humains, il refuse la requête qui franchit un minuit, sans rien écrire ;
  l'appareil la refait, et ce minuit est payé une seule fois. Un combat dû entre humains attend aussi : la requête de
  l'attaquant, du défenseur ou d'un allié dont les renforts attendent ce combat est refusée, sans rien écrire, et celle d'un autre joueur continue.
- **Accepté** : un coffre fermé ne se pille pas et passe au-dessus du plafond de la réserve, comme un coffre de quête.

## À l'écran (choix de Claude)

- **La fiche de la ligue** dit « À minuit » et quatre gains au plus, en icônes et en chiffres ; les coffres n'y sont qu'aux rangs 1 à 5.
  Au téléphone, deux colonnes : la fiche garde sa hauteur quand on sort des cinq premiers, et 205 500 tient à 320 px.
- **Page Puissance, lignes 1 à 5** : l'icône du coffre et « +5 » en or, sous le score, qui reste en clair au-dessus ; la ligne ne grandit
  pas. Un Spécimen montre les siens : c'est ce que gagne qui le dépasse. Les quatre autres classements n'en montrent aucun.
- **Pas de phrase au-dessus de la liste** : cinq nombres qui descendent de 5 à 1 se lisent seuls. Un joueur au rang 6, qui n'a pas de coffre dans
  sa fiche, trouve le sens de l'icône derrière le « ? » de la fiche, avec les heures de production et leur origine. Ouverture comptée : `legendLeague`.
- **« La cellule au milieu de votre ligue »**, et non « le joueur » : ce mot n'entre pas dans les textes du jeu (G-34).
- **Le dernier jour**, la fiche ne garde que le nom de la ligue : ni gain, ni coffre, ni « ? ».
- **L'ouverture d'un coffre de ligue** ajoute l'icône du coffre et « +5 », dit « +5 coffres de héros » à voix haute. « Tout ouvrir » les additionne.

## Mesure d'usage (C-17)

`heroMeasure.ts` compte les coffres de ligue ouverts (`league:opened`) et les coffres de héros qu'ils donnent (`chests:league`), en totaux
par saison, sans le joueur. Aucune migration : la base accepte ces noms.

## Mesures

40 mondes, 6 rythmes, avec et sans la règle (960 saisons ; graines et seuils écrits avant de lancer). « Tout au rang 20 », jour moyen ± erreur type :

| Rythme         | avant      | ressources seules | coffres seuls | les deux   |
| -------------- | ---------- | ----------------- | ------------- | ---------- |
| dix visites    | 23,4 ± 0,2 | 21,5 ± 0,2        | 23,5 ± 0,2    | 21,4 ± 0,2 |
| grand pilleur  | 23,1 ± 0,2 | 21,4 ± 0,1        | 23,2 ± 0,2    | 21,5 ± 0,1 |
| quatre visites | 21,7 ± 0,1 | 20,9 ± 0,1        | 21,8 ± 0,1    | 20,8 ± 0,1 |
| récolteur      | 26,3 ± 0,2 | 23,9 ± 0,2        | 26,4 ± 0,1    | 23,9 ± 0,2 |
| deux visites   | 22,7 ± 0,1 | 21,9 ± 0,1        | 22,7 ± 0,1    | 21,8 ± 0,1 |
| une visite     | jamais     | jamais            | jamais        | jamais     |

**Les ressources avancent la fin de deux jours ; les coffres, d'aucun.** Seuil fixé d'avance, joueur à dix visites au jour 22 ou après : **manqué**. Celui du grand
pilleur (jour 21 ou après, avant le récolteur) est tenu, et il reste plus puissant que le joueur à dix visites dans les 40 mondes. Le détail et l'essai
des derniers niveaux plus chers sont dans `docs/equilibrage/journal.md`.

## Les hauts niveaux coûtent un peu plus et durent plus longtemps

La règle seule avançait la fin de deux jours, contre « Garde le jour 23 » (ADR 0141). Ce qui a été exposé au propriétaire le 28/12/2026 : niveau 10, prix +3 %, durée
pareille ; niveau 15, +7 % et +7 % ; niveau 20, +11 % et +21 % ; le Noyau au niveau 20 de 66 à 80 heures avant bonus et accélérateurs ; qui vient quatre fois par jour finit
environ un jour plus tard. Puis, mot pour mot :

> « Il faudrait accepter : **Un jour plus tôt**, dans une partie d'essai sur huit au plus : le joueur très présent finit au jour 21, et le pilleur sort des eaux
> au jour 22. **Dans notre partie témoin**, un même joueur premier 4 jours au lieu de 3, et jusqu'à 38 étoiles de héros au lieu de 34. La plupart des autres
> parties dépassent déjà ces deux limites aujourd'hui. »
>
> « Es-tu d'accord pour ces prix et ces durées, et pour ces petits écarts ? »

Sa réponse : « Oui au réglage et oui aux pannes » (« pannes » répond à une autre question, sur le serveur).

**Le réglage** (`BALANCE.higherRanks`) : prix des niveaux 6 à 12, 166 % du précédent au lieu de 165 ; niveaux 13 à 20, prix 128 % au lieu de 127 et durée 129 % au lieu de 126. La
réserve grandit au rythme des prix. Ce qui est déjà bâti reste acquis, un chantier lancé garde sa durée ; un chantier
en file garde son prix déjà payé, et prend la nouvelle durée quand il commence. La note de nouveautés `higherLevels` dit au joueur que les hauts niveaux coûtent
plus et peuvent durer plus, et qu'un chantier en file garde son prix, pas sa durée.

| Noyau, avant → après | ATP               | lipides           | durée           |
| -------------------- | ----------------- | ----------------- | --------------- |
| niveau 10            | 16 030 → 16 522   | 30 056 → 30 978   | 5,8 h → 5,8 h   |
| niveau 15            | 89 394 → 95 476   | 167 614 → 179 018 | 20,8 h → 22,3 h |
| niveau 20            | 295 343 → 328 055 | 553 769 → 615 103 | 66,0 h → 79,7 h |

« Tout au rang 20 », jour moyen de 40 mondes neufs, version fusionnée avec l'heure de jeu réel :

| Rythme         | sans la règle | règle seule | règle et réglage |
| -------------- | ------------- | ----------- | ---------------- |
| dix visites    | 23,0          | 21,4        | 22,7             |
| grand pilleur  | 23,1          | 21,6        | 23,0             |
| quatre visites | 21,6          | 20,7        | 22,3             |
| récolteur      | 25,9          | 23,7        | 25,7             |

**Les bornes changées, et elles seules :**

- `packages/bots/mondes` : le joueur à dix visites a tout au rang 20 au jour 22 au plus tôt, sauf dans un monde sur huit au plus, au jour 21 (monde 11 aujourd'hui). Le grand pilleur
  sort des eaux au jour 23 au plus tôt, sauf dans un monde sur huit au plus, au jour 22 (monde 66 aujourd'hui). Chacun se compte à part : aucun ne peut être en avance dans deux mondes.
- L'exception nommée du monde 77 (ADR 0200) disparaît dans ce compte : gardée à côté, elle aurait permis deux mondes au pilleur. Il y sort maintenant au jour 23.
- `packages/bots/src/human.test.ts`, monde 27 : premier 4 jours au plus (3 avant), 38 étoiles de héros au plus (34 avant).

Dans les huit mondes et le monde 27, rien d'autre ne bouge : jours 22 à 24 du monde 27, récolteur au jour 25 au plus tôt, 60 visites à court au plus.

**Les coffres de héros d'une saison** : `human.test.ts` compare les coffres des tâches à part de ceux de la ligue ; le total reste sous 372 + 23 nuits × 5 = 487, ce que
gagne qui fait toutes ses tâches et finit premier chaque nuit. Le joueur du monde 27 en gagne 413.

Qui fait tout et finit premier chaque nuit ouvre 487 coffres au lieu de 372 : neuf Légendaires ou Mythiques garantis au lieu de sept. Les essences seules ne suffisent
toujours pas : un Légendaire pour 3,5 % de ces joueurs, 5 % permis, et jamais un Mythique.
