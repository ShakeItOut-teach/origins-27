# ADR 0293 — Six nouveaux géants, et un pouvoir aux héros Légendaires et Mythiques

Date : 2027-01-02 · État : proposé. Les mots du propriétaire sont entre guillemets ; les pouvoirs, leurs noms et leurs
chiffres sont de Claude, et attendent son oui. Change en partie l'ADR 0135 : vingt héros au lieu de quatorze, et le bonus propre
de trois d'entre eux devient un pouvoir.

## Contexte

Le propriétaire, le 02/01/2027, mot pour mot :

> « On peut donner un pouvoir aux héros, les étoiles feraient monter la puissance du pouvoir légèrement.
> Exemple : donne des chances de critiques, donne une chance d'éviter. Ensuite il faut accorder les pouvoir qui peuvent être calculés et pris en compte. »

> « effet fixe pour les pouvoirs, ils ne montent qu'en cas de lvl up d'étoile. Le lvl up de niveau donne des stats au héros »

> « Non le pouvoir n'est à donner qu'aux légendaire et le mythiques ou les mythiques pour plus tard »

> « Oui, les étoiles renforcent les statistiques et le pouvoir »

Il a fourni les dessins de six nouveaux géants. Entre deux maintenant et quatre à la saison suivante, ou les six d'un coup, il a choisi le 02/01/2027 :

> « B six »

Les raretés et les rôles des six ont été proposés par la session qui coordonne, et montrés au propriétaire sur la planche, sans objection de sa part.

Et sur le hasard, plus tôt (ADR 0018) :

> « pas de chance. QUE DU TALENT et de la puissance. »

Une « chance de critique » serait un tirage au sort. Elle devient un effet sûr, connu avant le départ (B-25).

## Décision proposée

| Héros         | Rareté, place       | Pouvoir             | Ce qu'il fait                                   | 0 étoile     | 5 étoiles    |
| ------------- | ------------------- | ------------------- | ----------------------------------------------- | ------------ | ------------ |
| Liopleurodon  | Légendaire, attaque | Critique / Critical | Plus d'attaque, moins de pertes.                | +12 et −7 %  | +17 et −12 % |
| Mosasaure     | Légendaire, attaque | Esquive / Dodge     | Moins de cellules perdues au combat.            | −15 %        | −20 %        |
| Xiphactinus   | Légendaire, attaque | Sprint / Sprint     | Trajets plus courts, moins de pertes.           | −15 et −10 % | −20 et −15 % |
| Sarcosuchus   | Légendaire, défense | Écailles / Scales   | Plus de défense, moins de pertes.               | +14 et −10 % | +19 et −15 % |
| Jaekelopterus | Légendaire, défense | Esquive / Dodge     | Moins de cellules perdues au combat.            | −15 %        | −20 %        |
| Mégalodon     | Mythique, attaque   | Mâchoires / Jaws    | Plus d'attaque, moins de pertes.                | +15 et −20 % | +20 et −25 % |
| Livyatan      | Mythique, attaque   | Mâchoires / Jaws    | Plus d'attaque, moins de pertes.                | +20 et −16 % | +25 et −21 % |
| Spinosaure    | Mythique, attaque   | Voile / Sail        | Plus d'attaque, et plus de défense à la maison. | +20 et +20 % | +25 et +25 % |
| Leedsichthys  | Mythique, défense   | Colosse / Colossus  | Plus de défense, moins de pertes.               | +15 et −20 % | +20 et −25 % |

1. **Sept pouvoirs pour neuf porteurs.** Le pouvoir remplace le bonus propre, il ne s'y ajoute pas. Mosasaure garde son −15 %, qui devient son
   pouvoir. Liopleurodon perd +15 % de charge et Mégalodon +25 % : la charge n'a manqué que dans 9 à 19 % des attaques des robots, et aucun gain n'a été
   mesuré. Les onze autres héros gardent leur bonus propre, sans pouvoir.
2. **Un point par étoile, toujours en nombre entier.** Le niveau et les recherches ne montent jamais un pouvoir. Les étoiles
   continuent de multiplier la force de tous les héros, comme aujourd'hui.
3. **Le plafond de 25 % tient, pouvoir compris.** L'attaque et la défense d'un pouvoir entrent dans la part du héros, plafonnée à 25 % de la force de l'armée.
   Les pertes évitées n'ajoutent aucune force : elles ont leur propre limite, `maxPowerPercent`, 25 aussi, pour les deux héros réunis. Sans elle,
   Mégalodon et Leedsichthys évitaient ensemble jusqu'à 50 % des pertes, parce que le défenseur compte aussi quand l'armée sort. Aucune paire d'aujourd'hui
   n'y touchait (23 % au plus).
4. **Le schéma garde les règles** (`packages/data/src/hero-powers.ts`) : un pouvoir à chaque Légendaire et Mythique, à eux seuls ; un Mythique a
   au moins autant d'effets qu'un Légendaire, un total plus grand, et chaque effet commun plus fort ; deux héros au même pouvoir agissent sur les mêmes choses ; à rareté et place égales, aucun n'est simplement moins bon.
   Ajouter un héros, c'est une entrée dans `hero-roster.ts`.
5. **Les coffres ne changent pas.** Les chances de chaque rareté et la garantie du 50e coffre restent les mêmes ; dans une rareté, chaque héros a la même chance,
   comme aujourd'hui. Le même coffre peut donc donner un autre géant qu'avant la mise à jour ; un coffre déjà ouvert ne change pas.

## Sauvegarde

- **Une nouvelle version est nécessaire à la mise en ligne, sans migration des données.** Elle n'est pas montée ici : la 58 est visée par une autre branche. Sans
  elle, un site resté ouvert reçoit un héros qu'il ne connaît pas, refuse la partie et réessaie sans fin. Avec elle, il propose de recharger (C-16).
- Une partie d'avant s'ouvre sans rien perdre : des essences absentes pour un des six valent zéro. Elles ne s'écrivent que s'il y en a. Les 40 parties simulées
  d'aujourd'hui se relisent et se réécrivent au caractère près.

## Conséquences

- Mesures dans le journal d'équilibrage, deux entrées du 02/01/2027.
- **Les essences s'éparpillent.** Un joueur a 4 à 5 géants au lieu de 2 à 3, mais le meilleur a moins d'étoiles : 2,1 au lieu de 2,5 pour le gros joueur, 1,1 au lieu de 1,8 pour le petit.
- **Aucun Légendaire ne passe derrière Dunkleosteus, un Épique**, dès les premières étoiles : au niveau 8 avec 2 étoiles, 7,3 à 8,5 contre 6,6. Au niveau 1 sans étoile, ils sont à égalité.
  Mosasaure (8,5) reste au-dessus de Spinosaure (8,1), un Mythique, comme avant ce réglage.
- **Huit pouvoirs sur neuf évitent des pertes.** C'est le seul effet que le tournoi récompense nettement ; il rend les pouvoirs un peu moins différents les uns des autres.
- « +10 % au bonus d'attaque » n'est pas « 10 % plus fort » : comme tous les bonus du jeu, il s'additionne aux autres.
- Au niveau 30 avec 5 étoiles, un Légendaire atteint déjà le plafond de force : leur part d'attaque ou de défense n'y ajoute presque rien. Aucun robot n'y arrive.
- Les noms : « Cuirasse » est une cellule fille (`i18n/fr/troops.ts`), « Carapace » une évolution (`i18n/fr/cell.ts`) ; « Écailles » est libre. « Pouvoir » est libre comme titre, mais
  la recherche militaire dit déjà « pouvoirs » (`cell.ts`, `rivals.ts`, `stories.ts`) : ces phrases seront à redire. En anglais, « Power » est la puissance (`i18n/en/ranking.ts`) : « Ability ».
- Reste à faire si c'est oui : les images des six (trois essais du site les réclament), les noms et les phrases des pouvoirs, la note de nouveautés, la version de sauvegarde.

## Écarté

- **Ajouter le pouvoir au bonus propre** : plus de lignes à lire, pour une charge qui ne rapporte rien.
- **Butin comme pouvoir** : sans effet mesurable contre les rivaux simulés, et interdit entre joueurs (ADR 0129).
- **Renforcer les trois Légendaires faibles par l'attaque ou la défense seules** : Critique à 20 % donne 6,3, Écailles à 20 % 5,6, Sprint avec 14 % d'attaque 6,1. Aucun ne passe l'Épique (6,6) ;
  l'avance du premier jour, elle, grandit.
- **L'étoile légendaire à 70 essences au lieu de 100** : elle rend ses étoiles au gros joueur (3,1), mais rien au petit, et change un chiffre du propriétaire. C'est le
  réglage le plus simple s'il juge les étoiles trop lentes.
- **Les essences d'un coffre versées au héros suivi** : 0,2 à 0,6 étoile de plus dans le modèle des coffres (essences de combat supposées), pour une règle de plus à expliquer.
