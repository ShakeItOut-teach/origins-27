# ADR 0103 — Les décisions du propriétaire : l'entretien vu avant de faire naître

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026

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
   ajouteront à l'entretien, réductions comprises. C'est le même chiffre que la ligne « Mange »
   de la fiche, multiplié par le nombre.
2. **Si la production ne suivrait plus**, la ligne suivante le dit en garance :
   - « La production ne suivra plus : la famine en tuera. »
   - La comparaison se fait avec toutes les cellules filles attendues : celles qui vivent, celles
     qui sont en sortie, le lot en cours, la file, puis ces naissances-ci.
   - La crise de saison compte, comme dans le gain net des compteurs.
   - La naissance n'est pas refusée : le joueur décide (« ne jamais bloquer qui a les
     ressources »).
3. **Pas de fiche de plus** : deux lignes dans la barre qui existe déjà.
4. **Le moteur fait le calcul** (règle F-01) : `birthUpkeep(state, troop, count)` dans
   `core/src/reserves.ts`.

## Mesure (règle C-17)

Le geste `birthsOutrun` compte les naissances lancées alors que la production ne les nourrirait
plus. Il dit si l'avertissement est lu, ou passé outre.

## Conséquences

- **Moteur :** `birthUpkeep` dans `core/src/reserves.ts`, une lecture sans effet sur l'état.
- **Client :**
  - `birthUpkeepLine` dans `client/src/game/centrosome.ts`, et le geste compté dans
    `sendBirths` ;
  - les deux lignes dans `ui/TroopBar.tsx` et `ui/TroopPanel.css`.
- **Textes :** `centro.upkeepAdds`, `centro.upkeepOutruns` et `gesture.birthsOutrun`, en français
  et en anglais.
