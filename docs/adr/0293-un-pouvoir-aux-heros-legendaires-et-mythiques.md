# ADR 0293 — Un pouvoir aux héros Légendaires et Mythiques

Date : 2027-01-02 · État : proposé. Le propriétaire a fixé le cadre (ses mots sont entre guillemets) ; les trois
pouvoirs, leurs noms et leurs chiffres sont de Claude, et attendent son oui. Change en partie l'ADR 0135 : le bonus propre
de trois héros devient un pouvoir.

## Contexte

Le propriétaire, le 02/01/2027, mot pour mot :

> « On peut donner un pouvoir aux héros, les étoiles feraient monter la puissance du pouvoir légèrement.
> Exemple : donne des chances de critiques, donne une chance d'éviter. Ensuite il faut accorder les pouvoir qui peuvent être calculés et pris en compte. »

> « effet fixe pour les pouvoirs, ils ne montent qu'en cas de lvl up d'étoile. Le lvl up de niveau donne des stats au héros »

> « Non le pouvoir n'est à donner qu'aux légendaire et le mythiques ou les mythiques pour plus tard »

> « Oui, les étoiles renforcent les statistiques et le pouvoir »

Et sur le hasard, plus tôt (ADR 0018) :

> « pas de chance. QUE DU TALENT et de la puissance. »

Une « chance de critique » serait un tirage au sort. Elle devient un effet sûr, connu avant le départ (B-25).

## Décision proposée

| Héros        | Rareté     | Pouvoir             | Ce qu'il fait                                                                      | 0 étoile     | 5 étoiles    |
| ------------ | ---------- | ------------------- | ---------------------------------------------------------------------------------- | ------------ | ------------ |
| Liopleurodon | Légendaire | Critique / Critical | « Ajoute 10 % au bonus d'attaque. » / "Adds 10% to the attack bonus."              | +10 %        | +15 %        |
| Mosasaure    | Légendaire | Esquive / Dodge     | « Perd 15 % de cellules en moins au combat. » / "Loses 15% fewer cells in battle." | −15 %        | −20 %        |
| Mégalodon    | Mythique   | Mâchoires / Jaws    | « Les deux à la fois, en plus fort. » / "Both at once, and stronger."              | +15 et −20 % | +20 et −25 % |

1. **Le pouvoir remplace le bonus propre de ces trois héros, il ne s'y ajoute pas.** Mosasaure garde son −15 %, qui devient
   son pouvoir. Liopleurodon perd +15 % de charge et Mégalodon +25 % : la charge n'a manqué que dans 9 à 19 % des attaques des robots, et aucun gain
   n'a été mesuré. Les onze autres gardent leur bonus propre, sans pouvoir.
2. **Un point par étoile, toujours en nombre entier.** Le niveau et les recherches ne montent jamais un pouvoir. Les étoiles
   continuent de multiplier la force de tous les héros, comme aujourd'hui.
3. **Le plafond de 25 % tient, pouvoir compris.** L'attaque du pouvoir entre dans la part du héros, plafonnée à 25 % de la force
   de l'armée. Les pertes évitées n'ajoutent aucune force : elles n'y entrent pas, et ont leur propre limite,
   `maxPowerPercent`, 25 aussi. Le schéma refuse un pouvoir qui la dépasserait à 5 étoiles.
4. **Des données prêtes pour la suite.** `packages/data/src/hero-powers.ts` tient les pouvoirs ; chaque héros nomme le sien. Le schéma exige
   un pouvoir à chaque Légendaire et Mythique, le refuse aux autres, et veut qu'un Mythique ait plus d'effets qu'un Légendaire, et
   plus forts. Ajouter un héros, c'est une ligne. Un pouvoir sur la défense, la charge, les chasses ou la récolte s'écrit déjà.
5. **La sauvegarde ne change pas de version.** Elle garde déjà le niveau et les étoiles ; le pouvoir s'en déduit.

## Conséquences

- Mesures dans le journal d'équilibrage, entrée « Un pouvoir aux héros Légendaires et Mythiques ».
- « +10 % au bonus d'attaque » n'est pas « 10 % plus fort » : comme tous les bonus du jeu, il s'additionne aux autres. L'attaque réelle
  monte de 9 % au premier jour et de 4 à 5 % au dernier.
- Au niveau 30 avec 5 étoiles, un Légendaire atteint déjà le plafond : Critique n'y ajoute plus rien. Aucun robot n'y arrive (niveau 8 au plus).
- En tournoi, Liopleurodon reste derrière Dunkleosteus, un Épique, comme aujourd'hui. Critique sert surtout aux attaques et aux chasses.
- Le mot « Carapace » est déjà une recherche, et « Pouvoirs » nomme déjà les entraînements : l'écran devra choisir un autre mot, ou renommer.
- Reste à faire si c'est oui : les noms et les phrases à l'écran, et la note de nouveautés. La fiche du héros montre déjà le bon chiffre.

## Écarté

- **Ajouter le pouvoir au bonus propre** : deux lignes de plus à lire chez Mégalodon, pour une charge qui ne rapporte rien.
- **Butin comme pouvoir** : sans effet mesurable contre les rivaux simulés, et interdit entre joueurs (ADR 0129).
- **Critique à 15 ou 20 %** : en tournoi, Liopleurodon passe de 5,7 à 6,1 ou 6,3 % d'armée, alors que l'avance du premier jour grandit.
- **Un pouvoir fixe que les étoiles ne touchent pas** : écarté par le propriétaire.
