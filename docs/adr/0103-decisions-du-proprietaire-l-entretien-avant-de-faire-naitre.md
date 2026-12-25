# ADR 0103 — Les décisions du propriétaire : l'entretien vu avant de faire naître

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026 · changée en partie par
l'ADR 0131 (point 1 : l'entretien ajouté est celui du lot choisi, +1, +10, +100 ou Max) et par
l'ADR 0163 (point 1 : un seul chiffre, en tête, qui suit le nombre réglé ; la famine se dit par sa
couleur et son signe, et n'est annoncée que pour une naissance possible) et par l'ADR 0196 (l'entretien ajouté se lit de
nouveau dans le panneau, à côté du prix ; celui de toute l'armée, derrière le « ? »)

## Contexte

Le propriétaire a demandé, mot pour mot :

> « quelle est la consommation des troupes en rss ? on ne le voit pas affiché »

Ce qui n'est pas entre guillemets n'est pas de lui.

L'entretien des cellules filles se lisait à deux endroits :

- en tête du Centrosome, dans le total « Entretien » ;
- dans la fiche d'une cellule fille, sur la ligne « Mange … / h ».

Rien ne le montrait au moment de faire naître. Pourtant, une vague de famine tue une part des
cellules filles à la maison quand la réserve de sucre est vide.

La session qui coordonne lui a posé une question. La question est d'elle, pas de lui :

> « Veux-tu que la session Charte graphique stricte et cellules filles l'affiche au moment de
> faire naître des troupes ? Elle travaille déjà sur le Centrosome. »

Il a répondu, mot pour mot :

> « oui »

## Décision

1. **Sous le prix d'une naissance**, dans la barre du Centrosome : « Entretien », puis l'icône
   du sucre et « +32 / h », pour le nombre écrit (un, s'il n'y en a pas). C'est ce que ces naissances
   ajouteront à l'entretien, réductions comprises. C'est la ligne « Mange »
   de la fiche, multipliée par le nombre avant l'arrondi (dix à 27,9 font « +279 », pas « +280 »).
2. **Si la production ne suivait plus**, la ligne suivante le dit en garance :
   - « La production ne suivra plus : sans récolte, la famine en tuera. » La famine ne frappe
     qu'une fois la réserve vide : récolter et piller la retardent (spécification de l'entretien).
   - La comparaison se fait avec toutes les cellules filles attendues : celles qui vivent, celles
     qui sont en sortie, le lot en cours, la file, puis ces naissances-ci.
   - La crise de saison compte, comme dans le gain net des compteurs.
   - La naissance n'est pas refusée : le joueur décide (« ne jamais bloquer qui a les
     ressources »).
3. **Pas de fiche de plus** : deux lignes dans la barre qui existe déjà.
4. **Le moteur fait le calcul** (règle F-01) : `birthUpkeep(state, troop, count)` dans
   `core/src/reserves.ts`.

## Mesure (règle C-17)

Le geste `birthsOutrun` compte les naissances lancées au-delà de la production, que
l'avertissement ait été affiché ou non. « Max », sans nombre écrit, lance plus de naissances que
la ligne n'en montre (une) : le geste le compte quand même. Il dit combien de joueurs font
naître plus qu'ils ne peuvent nourrir ; il ne dit pas s'ils ont lu l'avertissement.

## Conséquences

- **Moteur :** `birthUpkeep` dans `core/src/reserves.ts`, une lecture sans effet sur l'état.
- **Client :**
  - `birthUpkeepLine` dans `client/src/game/centrosome.ts` (depuis l'ADR 0163, `hungerWith` dans
    `game/centrosomeView.ts`), et le geste compté dans `sendBirths` ;
  - les deux lignes dans `ui/TroopBar.tsx` (depuis l'ADR 0163, en tête : `ui/TroopSummary.tsx`) et `ui/TroopPanel.css`.
- **Note de mise à jour** (ADR 0100, point 8) : `birthUpkeep`, montrée avec le Centrosome.
- **Textes :** `centro.upkeepAdds` (retiré par l'ADR 0163), `centro.upkeepOutruns` et
  `gesture.birthsOutrun`, en français et en anglais.
