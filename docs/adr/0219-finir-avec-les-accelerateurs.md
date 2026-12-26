# ADR 0219 — « Finir » avec les accélérateurs, dépensés au temps utile

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à
confirmer ». **Un choix du propriétaire est attendu avant la mise en ligne** : voir « En attente du propriétaire ». Branche
`finir-avec-accelerateurs`, partie de `prochaine-version`.

Change en partie l'ADR 0139 : un coffre donne toujours des heures, mais une heure entamée ne se perd plus. Suit l'ADR 0082 (la minute
d'« Annuler ») et l'ADR 0118 (les gestes comptés).

**La sauvegarde passe de la version 44 à la 45** (B-20, C-16). Pas de migration de la base, aucun chiffre d'équilibre changé, aucune règle du
livre changée, aucune dépendance.

## Contexte

Le 26/12/2026, le propriétaire a dit, mot pour mot :

> « j'aimerais avoir un moyen de booster rapidement mes bâtiments. Est ce normal que j'ai 135 accélérateurs ? »

**Oui, 135 est normal.** Un coffre de héros en donne environ deux, le Noyau donne dix coffres par niveau, et un joueur présent en gagne environ
600 dans sa saison (ADR 0139). Le défaut est ailleurs : un accélérateur ne se dépensait qu'un toucher à la fois. Finir une évolution de
quatorze heures demandait quinze touchers.

Le même jour, sur la première forme proposée, qui aurait dépensé des heures entières :

> « Faisons en sorte que le 1h ne se dépense pas complètement s'il n'a été utlisé que 5 mins. On arrondi affiché a l'heure près. Mais on peut
> très bien afficher 15h et la personne n'en a que 14h30mins le plus important c'est qu'une heure ne soit pas perdu si la personne veut booster
> 3 mins. Pas besoin de le spécifier, les gens le comprendront d'eux même »

## Décision

### La réserve

1. **La réserve est un temps** : `boostMs`, en millisecondes, à la place du nombre `boosts`. Les gains ne changent pas : « un accélérateur » gagné
   ajoute une heure, et les coffres, le concours, les rapports et les évènements comptent toujours en accélérateurs.
2. **On retire le temps gagné, à la milliseconde.** Finir un chantier à trois minutes de sa fin coûte trois minutes.
3. **L'écran montre des accélérateurs entiers, arrondis au-dessus** (`boostsKept`). Son exemple, 15 affiché pour 14 h 30, donne le sens de
   l'arrondi, et zéro ne s'affiche jamais tant qu'il reste quelque chose. Aucune phrase, aucune aide et aucune note ne l'explique.
4. **Une partie 44 garde tout** : chaque accélérateur devient une heure (135 donnent 135 heures). `save-boosts.test.ts` le prouve sur une
   partie d'avant, et `saves-accelerateurs.fixture.ts` fige un exemple de la version 45.

### L'ordre

5. **`useBoost` reçoit un champ facultatif**, `through: { goal, what, level }`. Sans lui, l'ordre veut dire ce qu'il voulait dire : une heure au
   plus. Un site resté ouvert continue donc d'accélérer (C-16), et le serveur ne lui prend plus que le temps utile.
   - `goal: "finish"` finit le travail, ou refuse (`noBoost`) si la réserve ne suffit pas ;
   - `goal: "all"` dépense toute la réserve, jamais plus que le temps qui reste.
6. **L'ordre nomme le travail visé**, l'organite ou l'évolution et le niveau qu'il atteint. Si ce travail est fini, parce que l'envoi a tardé ou
   qu'un autre appareil l'a fini, l'ordre est refusé (`nothingToBoost`) : il n'entame jamais le chantier suivant de la file.
7. **Le moteur propose, l'écran montre.** `boostChoices` rend zéro, un ou deux choix, chacun avec son ordre prêt à partir. L'écran ne calcule
   aucune durée.
8. **La minute d'« Annuler » garde sa règle** (ADR 0082) : dès qu'un travail est accéléré, il ne s'annule plus.

### L'écran

9. **Deux boutons où il y en avait un**, sur la fiche d'un organite en chantier, la page d'une évolution et le stock :

   | Situation                           | Chantier et évolution                            | Stock                                                 |
   | ----------------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
   | De quoi finir, plus d'une heure     | « Accélérer de 1 h » et « Finir »                | « Accélérer le chantier » et « Finir · 3 h 20 »       |
   | Pas de quoi finir, plus d'une heure | « Accélérer de 1 h » et « Accélérer de 14 h 05 » | « Accélérer le chantier » et « Accélérer de 14 h 05 » |
   | Il reste une heure ou moins         | « Finir », seul                                  | « Finir le chantier », seul                           |
   | Moins d'une heure en réserve        | « Accélérer de 25 min », seul                    | « Accélérer le chantier · 25 min », seul              |

   Le premier porte le nombre d'accélérateurs, comme avant. Le second ne s'éteint pas quand la réserve est courte : il dit ce qu'il fera.

10. **Un second toucher trop rapide ne part pas.** Après « Finir », le chantier suivant de la file prend la place du premier sous le doigt.
    Pendant 400 ms, le délai de `doubleSend.ts`, un nouveau toucher est ignoré.
11. **Rien avant le palier 7**, où `useBoost` s'ouvre : les boutons n'existent que si une réserve existe, et le serveur refuse l'ordre avant.

### La mesure (C-17)

12. Trois compteurs par palier, sans nom de joueur, dans la table des gestes (ADR 0118), écrits par le serveur à chaque ordre accepté :
    `boostHour`, `boostFinish` et `boostAll`. On lira si « Finir » remplace les touchers répétés, et combien de joueurs manquent d'accélérateurs.

## Choix de Claude, à confirmer

- L'arrondi au-dessus : 14 h 05 s'affichent « 15 ».
- Le même bouton sur la page d'une évolution que sur la fiche d'un organite. Il était seul sur toute la largeur, avec le dessin du chronomètre.
- Quand la réserve ne suffit pas, le second bouton écrit le temps exact qu'il dépensera (« Accélérer de 14 h 05 »). C'est le seul endroit où ce
  temps se lit ; l'arrondir annoncerait plus que ce que le bouton fait.
- Le temps ne s'écrit pas à côté de « Finir » sur la fiche ni sur la page d'une évolution : il y est déjà, juste au-dessus. Le stock ne le montre
  nulle part, il l'écrit donc dans son bouton.

## En attente du propriétaire

**Trois contrôles de `packages/bots/src/human.test.ts` sont rouges**, tous sur le grand pilleur du monde 27 (graine 7). Aucun seuil, aucun chiffre
et aucun robot n'a été changé pour les faire passer.

| Contrôle                                   | Borne         | Avant | Après |
| ------------------------------------------ | ------------- | ----- | ----- |
| Jour où tous ses organites sont au rang 20 | 21 à 24       | 24    | 25    |
| Jour de sa sortie des eaux                 | 25 au plus    | 25    | 26    |
| Sa puissance face à qui ne pille jamais    | plus de 125 % | 150 % | 124 % |

**Cause.** Une heure entamée ne se perd plus : la même réserve accélère environ un sixième de temps en plus. La question posée au propriétaire est
celle de l'équilibre, pas de l'écran.

Sur 41 mondes, avant et après (`docs/equilibrage/journal.md`, entrée du 27/12/2026) :

| Joueur          | Heures utiles (médiane) | Tout au rang 20 (médiane) | Écart moyen | Saisons hors borne |
| --------------- | ----------------------- | ------------------------- | ----------- | ------------------ |
| Présent         | 561 puis 654            | 22,82 puis 22,76          | −0,01 jour  | 0 puis 2           |
| Grand pilleur   | 587 puis 687            | 22,29 puis 22,76          | +0,50 jour  | 1 puis 2           |
| Quatre visites  | 538 puis 632            | 22,63 puis 22,29          | −0,43 jour  | 10 puis 4          |
| Ne pille jamais | 506 puis 604            | jamais, en médiane        | −0,02 jour  | 0 puis 0           |

Au total, 11 saisons hors borne avant, 8 après.

### D'où vient le retard du grand pilleur

Deux conduites d'essai ont été mesurées sur une copie, hors du dépôt, dans 41 mondes ; aucun robot n'a changé dans la branche. Ces mondes ne sont pas
tous ceux du tableau du dessus : la place de naissance change dans 32 d'entre eux. Les lignes ci-dessous se comparent entre elles.

| Conduite du grand pilleur                   | Part des heures aux recherches | Tout au rang 20 (médiane) | Écart moyen | Sorti après le jour 25 | Ordres par saison |
| ------------------------------------------- | ------------------------------ | ------------------------- | ----------- | ---------------------- | ----------------- |
| Le robot tel qu'il est                      | 31 %                           | 22,76                     |             | 2 mondes               | 817               |
| Il touche « Finir », même ordre de priorité | 32 %                           | 22,76                     | +0,09 jour  | 2 mondes               | 371               |
| Il accélère d'abord ses chantiers           | 22 %                           | 21,29                     | −1,45 jour  | aucun                  | 815               |

- **Les robots donnent d'abord leurs accélérateurs aux longues recherches** (`habits.ts`), et le grand pilleur en a le plus : 31 % de ses heures, contre 24 %
  pour le présent. C'est bien ce qui le freine : chantiers d'abord, il finit un jour et demi plus tôt. Mais cette part était déjà de 30 % avant
  le changement. Elle explique que le temps gagné ne l'aide pas ; elle ne prouve pas à elle seule le demi-jour perdu.
- **Un robot qui touche « Finir », comme un joueur**, passe les trois contrôles rouges et tous les autres de `packages/bots/src`. Mais il en fait échouer un
  autre dans les mondes de la CI : la sortie des eaux du grand pilleur au jour 26 dans le monde 33 (graine 3).
- **Un robot qui accélère ses chantiers d'abord** passe aussi les trois, mais sort des bornes de l'autre côté : quatre contrôles des mondes échouent, tous parce
  qu'il finit trop tôt.

Ces trois contrôles tiennent donc à peu : un ordre donné quelques minutes plus tôt ou plus tard fait passer le pilleur d'un jour à l'autre.

## Écarté

- **Dépenser des heures entières** et n'offrir « Finir » que pour en dépenser plusieurs : refusé par le propriétaire, sa seconde phrase.
- **Une fenêtre de confirmation** : l'ordre ne coûte que le temps utile, et `F-13` ne la demande que pour ce qui se perd.
- **Un curseur** du nombre d'accélérateurs : une idée de plus à l'écran pour un geste que deux boutons couvrent.
- **« Tout accélérer »**, chantier et évolution d'un coup : deux travaux différents, et la réserve serait partagée sans que le joueur choisisse.

## Conséquences

- Une branche qui prend aussi la version 45 devra passer à la suivante, avec sa propre migration.
- `ui/BuildingNote.tsx` devient `ui/BoostTools.tsx`, partagé par la fiche et la page d'une évolution.
- Les essais : `core/src/boost.test.ts`, `core/src/save-boosts.test.ts`, `server/src/boost.test.ts` (l'ordre d'un site d'avant, la réserve trop
  courte, le renvoi, le chantier suivant), `client/src/ui/BoostTools.test.ts`.
