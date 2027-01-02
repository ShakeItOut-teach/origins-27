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

Devant le tableau des neuf pouvoirs, le 02/01/2027 :

> « Le nombre d'étoiles change trop peu le héros. J'aimerais partir de plus bas mais augmenter plus avec les étoiles en plus »

La session qui coordonne le lit pour les pouvoirs seulement : les statistiques gagnent déjà 30 % par étoile, soit ×2,5 à cinq étoiles. C'est une lecture, pas ses mots. Les statistiques et les
onze autres héros ne changent pas.

Les raretés et les rôles des six ont été proposés par la session qui coordonne, et montrés au propriétaire sur la planche, sans objection de sa part.

Et sur le hasard, plus tôt (ADR 0018) :

> « pas de chance. QUE DU TALENT et de la puissance. »

Une « chance de critique » serait un tirage au sort. Elle devient un effet sûr, connu avant le départ (B-25).

## Décision proposée

| Héros         | Rareté, place       | Pouvoir             | Ce qu'il fait                                | 0 étoile     | 2 étoiles    | 5 étoiles    | par étoile |
| ------------- | ------------------- | ------------------- | -------------------------------------------- | ------------ | ------------ | ------------ | ---------- |
| Liopleurodon  | Légendaire, attaque | Critique / Critical | Plus d'attaque, moins de pertes.             | +10 et −4 %  | +18 et −6 %  | +30 et −9 %  | 4 et 1     |
| Mosasaure     | Légendaire, attaque | Esquive / Dodge     | Moins de pertes.                             | −7 %         | −11 %        | −17 %        | 2          |
| Xiphactinus   | Légendaire, attaque | Sprint / Sprint     | Trajets plus courts, moins de pertes.        | −10 et −6 %  | −16 et −10 % | −25 et −16 % | 3 et 2     |
| Sarcosuchus   | Légendaire, défense | Écailles / Scales   | Plus de défense, moins de pertes.            | +10 et −7 %  | +16 et −11 % | +25 et −17 % | 3 et 2     |
| Jaekelopterus | Légendaire, défense | Pinces / Claws      | Plus de défense, plus d'attaque en sortie.   | +14 et +14 % | +22 et +22 % | +34 et +34 % | 4 et 4     |
| Mégalodon     | Mythique, attaque   | Mâchoires / Jaws    | Plus d'attaque, moins de pertes.             | +10 et −10 % | +16 et −16 % | +25 et −25 % | 3 et 3     |
| Livyatan      | Mythique, attaque   | Mâchoires / Jaws    | Plus d'attaque, moins de pertes.             | +12 et −8 %  | +20 et −12 % | +32 et −18 % | 4 et 2     |
| Spinosaure    | Mythique, attaque   | Voile / Sail        | Plus d'attaque, plus de défense à la maison. | +16 et +16 % | +26 et +26 % | +41 et +41 % | 5 et 5     |
| Leedsichthys  | Mythique, défense   | Colosse / Colossus  | Plus de défense, moins de pertes.            | +14 et −8 %  | +24 et −12 % | +39 et −18 % | 5 et 2     |

1. **Huit pouvoirs pour neuf porteurs.** Le pouvoir remplace le bonus propre, il ne s'y ajoute pas. Mosasaure garde le sien, qui devient son
   pouvoir : −7 % sans étoile au lieu de −15 %. Liopleurodon perd +15 % de charge et Mégalodon +25 % : la charge n'a manqué que dans 9 à 19 % des attaques des robots, et aucun gain n'a été
   mesuré. Les onze autres héros gardent leur bonus propre, sans pouvoir.
2. **Une seule pente par effet, en nombre entier, et au moins le double en cinq étoiles.** Ils font ×2,3 à ×3. Deux étoiles sont le point fixe : la valeur d'un héros y reste proche du réglage
   précédent ; en dessous il est plus faible, au-dessus plus fort. Le niveau et les recherches ne montent jamais un pouvoir. Les étoiles continuent de multiplier la force de tous les héros, comme aujourd'hui.
3. **Le plafond de 25 % tient, pouvoir compris.** L'attaque et la défense d'un pouvoir entrent dans la part du héros, plafonnée à 25 % de la force de l'armée.
   Les pertes évitées n'ajoutent aucune force : elles ont leur propre limite, `maxPowerPercent`, 25 aussi, pour les deux héros réunis. Sans elle,
   Mégalodon et Leedsichthys évitaient ensemble jusqu'à 50 % des pertes, parce que le défenseur compte aussi quand l'armée sort. Aucune paire d'aujourd'hui
   n'y touchait (23 % au plus).
4. **Le schéma garde les règles** (`packages/data/src/hero-powers.ts`) : un pouvoir à chaque Légendaire et Mythique, à eux seuls ; un ou deux effets, qui doublent au moins en cinq étoiles ; les pertes
   évitées, les trajets et le reste sous 25 %, l'attaque et la défense sous le plafond de l'armée ; un Mythique pèse plus lourd que chaque Légendaire, à zéro comme à cinq étoiles, un point de pertes
   comptant pour trois (c'est ce que mesure le tournoi) ; deux héros au même pouvoir agissent sur les mêmes choses ; à rareté et place égales, aucun n'est simplement moins bon.
   Ajouter un héros, c'est une entrée dans `hero-roster.ts`.
5. **Les coffres ne changent pas.** Les chances de chaque rareté et la garantie du 50e coffre restent les mêmes ; dans une rareté, chaque héros a la même chance,
   comme aujourd'hui. Le même coffre peut donc donner un autre géant qu'avant la mise à jour ; un coffre déjà ouvert ne change pas.

## Sauvegarde

- **Une nouvelle version est nécessaire à la mise en ligne, sans migration des données.** Elle n'est pas montée ici : la 58 est visée par une autre branche. Sans
  elle, un site resté ouvert reçoit un héros qu'il ne connaît pas, refuse la partie et réessaie sans fin. Avec elle, il propose de recharger (C-16).
- Une partie d'avant s'ouvre sans rien perdre : des essences absentes pour un des six valent zéro. Elles ne s'écrivent que s'il y en a. Les 40 parties simulées
  d'aujourd'hui se relisent et se réécrivent au caractère près.

## Conséquences

- Mesures dans le journal d'équilibrage, entrées du 02/01/2027.
- **Les essences s'éparpillent.** Un joueur a 4 à 5 géants au lieu de 2 à 3, mais le meilleur a moins d'étoiles : 2,1 au lieu de 2,5 pour le gros joueur, 1,1 au lieu de 1,8 pour le petit.
- **Sans étoile, un Légendaire vaut un peu moins que Dunkleosteus, un Épique** : 5,7 à 6,1 contre 6,6 au niveau 8, soit 0,5 à 0,9 de moins ; 0,7 à 0,9 au niveau 1. C'est le prix du départ plus bas. À une
  étoile il le rejoint (0,2 de moins au plus, au niveau 8), à deux il passe devant.
- **Aux niveaux 1 et 8, chaque Mythique reste au-dessus de chaque Légendaire, à étoiles égales.** Au niveau 15, à partir de trois étoiles, Spinosaure passe sous certains Légendaires : sa force bute sur le plafond
  de 25 %. Aucun robot n'atteint ce niveau.
- **Sept pouvoirs sur neuf évitent des pertes, au lieu de huit** : Jaekelopterus ne le fait plus, et Liopleurodon très peu. Les dosages s'écartent davantage.
- **Mosasaure, déjà en ligne, y perd** : −7 % de pertes sans étoile au lieu de −15 %, rattrapés à 4 étoiles. Pour ne rien retirer à personne, sortir au début d'une saison.
- **Le classement reste juste à sa limite sur les huit mondes de l'essai** : 9 jours en tête pour 9 permis. Sur 24 mondes, 7,67 en moyenne, contre 7,71 avant les pouvoirs. Limite non touchée.
- **La montée se voit mal tant que les étoiles sont rares** : voir « Les étoiles atteintes » dans le journal du 02/01/2027. Un Mythique n'en gagne presque jamais deux.
- « +10 % au bonus d'attaque » n'est pas « 10 % plus fort » : comme tous les bonus du jeu, il s'additionne aux autres.
- Au niveau 30 avec 5 étoiles, un Légendaire atteint déjà le plafond de force : sa part d'attaque ou de défense n'y ajoute presque rien. Aucun robot n'y arrive.
- Les noms : « Cuirasse » est une cellule fille (`i18n/fr/troops.ts`), « Carapace » une évolution (`i18n/fr/cell.ts`) ; « Écailles » et « Pinces » sont libres. « Pouvoir » est libre comme titre, mais
  la recherche militaire dit déjà « pouvoirs » (`cell.ts`, `rivals.ts`, `stories.ts`) : ces phrases seront à redire. En anglais, « Power » est la puissance (`i18n/en/ranking.ts`) : « Ability ».
- Reste à faire si c'est oui : les images des six (trois essais du site les réclament), les noms et les phrases des pouvoirs, la note de nouveautés, la version de sauvegarde.

## Écarté

- **Ajouter le pouvoir au bonus propre** : plus de lignes à lire, pour une charge qui ne rapporte rien.
- **Butin comme pouvoir** : sans effet mesurable contre les rivaux simulés, et interdit entre joueurs (ADR 0129).
- **Un point par étoile**, partis de plus haut (Critique +12 à +17 %, Mâchoires +15 à +20 % et −20 à −25 %) : le premier réglage, que le propriétaire a trouvé trop plat.
- **Garder Esquive à Jaekelopterus, de −10 à −25 %** : à cinq étoiles il passait Spinosaure, un Mythique.
- **Un seul effet d'attaque ou de défense pour un Légendaire** : Critique à 20 % donne 6,3, Écailles à 20 % 5,6. Aucun ne passe l'Épique.
- **L'étoile légendaire moins chère, 80 ou 70 essences au lieu de 100** : proposée au propriétaire, non appliquée. À 80 la montée se voit chez le joueur moyen, à 70 chez le petit aussi
  (chiffres dans le journal). Il faut séparer ce prix de celui pour former un héros, qui reste à 100.
- **Les essences d'un coffre versées au héros suivi** : 0,2 à 0,6 étoile de plus dans le modèle des coffres (essences de combat supposées), pour une règle de plus à expliquer.
