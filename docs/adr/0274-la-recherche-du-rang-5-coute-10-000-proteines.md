# ADR 0274 — La recherche du rang 5 coûte 10 000 protéines

Date : 2026-12-30 · État : acceptée par le propriétaire, cité mot pour mot.
Branche `recherche-t5`, partie de `prochaine-version` (`578d8be8`).

Complète l'ADR 0104 (décision 6B : le rang 5 demande des bâtiments et une recherche, plus de date). Cette décision ne donnait pas de prix : il n'était écrit que dans le journal d'équilibrage, à l'entrée du lot 3. Le rang 5 est le « niveau 5 » des cellules filles à l'écran.

Pas de nouvelle sauvegarde, pas de migration, aucune dépendance.

## Contexte

Le propriétaire, le 30/12/2026, mot pour mot :

- « Mets 20000 protéines pour les t5, la recherche je veux dire »
- « Ok pour 10k », après le conseil ci-dessous.

La recherche coûtait 100 000 ATP, 100 000 lipides et 4 000 protéines. Il a raison sur le fond : 4 000 protéines, c'est moins d'une demi-journée de gains pour qui joue dix visites par jour, et ce prix n'arrêtait personne.
Du rang 4 au rang 5, l'ATP et les lipides étaient multipliés par cinq, les protéines par deux.

**Le conseil donné : 10 000 plutôt que 20 000.** À 20 000, les joueurs présents ne sentent presque rien, et ceux qui viennent une ou deux fois par jour perdent le rang 5 pour la saison ou l'ont trop tard pour s'en servir.

## Décision

**La recherche du rang 5 coûte 10 000 protéines.** L'ATP, les lipides, la durée et les organites demandés ne changent pas, ni les autres rangs. Le prix est écrit une seule fois, dans `packages/data/src/progression.ts` ; la fiche de recherche et la nouveauté le lisent là.

10 000, c'est cinq fois le prix du rang 4, comme pour l'ATP et les lipides. Une Vacuole 12 contient 111 662 ATP et 112 530 protéines sans gène ni bonus : c'est la première qui contient déjà les 100 000 ATP. Le nouveau prix ne demande donc aucune réserve de plus.

## Les mesures

Deux robots, 17 mondes, jour où la recherche finit (médiane). Le robot du dépôt dépense ses protéines en cellules filles sans compter ; le robot économe les garde pour la recherche dès qu'elle est ouverte. Un humain est entre les deux.

| Joueur                            | ouverte | 4 000       | **10 000**      | 20 000           |
| --------------------------------- | ------- | ----------- | --------------- | ---------------- |
| dix visites, attaque sans limite  | 12,3    | 12,8 / 12,8 | **12,8 / 12,8** | 12,8 / 12,8      |
| grand pilleur                     | 14,8    | 15,8 / 15,8 | **15,8 / 15,8** | 15,8 / 15,8      |
| dix visites, deux attaques        | 14,8    | 15,8 / 15,8 | **15,8 / 15,8** | 17,8 / 15,9      |
| récolteur                         | 15,4    | 16,3 / 16,3 | **16,3 / 16,3** | 17,3 / 16,8      |
| deux visites, attaque sans limite | 13,0    | 14,0 / 14,0 | **14,3 / 14,0** | 16,0 / 15,0      |
| quatre visites, une attaque       | 12,6    | 14,0 / 13,8 | **16,3 / 14,8** | 19,8 / 16,8      |
| deux visites, une attaque         | 13,3    | 17,0 / 14,3 | **20,0 / 16,0** | 23,3 / 18,3      |
| deux visites, sans attaque        | 13,6    | 18,0 / 15,0 | **23,0 / 17,3** | trop tard / 20,0 |
| une visite, une attaque           | 19,0    | 21,0 / 20,0 | **25,0 / 22,0** | jamais / 24,0    |

Robot du dépôt / robot économe. Il ne finit jamais la recherche, sur 17 mondes :

| Joueur                     | à 10 000 | à 20 000 |
| -------------------------- | -------- | -------- |
| deux visites, une attaque  | 0 / 0    | 1 / 0    |
| deux visites, sans attaque | 0 / 0    | 7 / 0    |
| une visite, une attaque    | 4 / 0    | 13 / 1   |
| tous les autres            | 0 / 0    | 0 / 0    |

**Puissance finale du robot économe**, comparée au même robot à 4 000 : à 10 000, 3 % de moins à quatre visites, 4 % à deux visites, **40 % à une visite** ; à 20 000, 11 %, 15 % et 56 %. À dix visites, 2 % de moins au pire, aux deux prix.

**Les bornes de la saison tiennent.** Les 38 essais de `vitest.mondes.config.ts` et la suite complète ont été joués avec 10 000 : tout est vert. Avec 20 000, un essai de chaque rougit : dans deux mondes, le récolteur finit le même jour que le grand pilleur.

## Ce qui n'est pas prouvé

- **Le pillage entre humains.** Les robots ne sont jamais pillés, et une attaque emporte jusqu'à 30 % des protéines. Garder 10 000 protéines plusieurs jours expose à les perdre ; ce n'est pas mesuré.
- **Les vrais joueurs.** Aucune vraie partie n'a été lue. Les deux robots encadrent un humain, ils ne le remplacent pas.
- **La saison en cours.** Les robots partent du jour 1 avec les règles d'aujourd'hui, pas du jour 8 des parties réelles.
- **Les rations de la boutique d'alliance.** Elles donnent des protéines, et aucun robot n'en achète.

**Le joueur d'une visite par jour y perd.** C'est le prix du choix : il a le rang 5 deux à quatre jours plus tard, ou pas du tout s'il dépense tout en cellules filles. À ce rythme il l'avait déjà très tard. Il garde les rangs 2 à 4, dont le prix ne bouge pas.

## Les parties en cours (C-16)

- **Une recherche déjà lancée** à 4 000 finit à son heure et donne le rang 5. La partie ne garde que le rang et l'heure de fin, jamais le prix : rien n'est repris.
- **Un rang 5 déjà acquis** reste acquis.
- **Un joueur qui a entre 4 000 et 10 000 protéines** et n'a pas lancé la recherche doit attendre d'en avoir 10 000. Le 30/12/2026 est le jour 8 de la saison, et le robot le plus rapide n'ouvre cette recherche qu'au jour 11,3, le 1er janvier au soir : si le prix sort le 31 décembre, personne ne devrait être dans ce cas.
- **Un site resté ouvert** garde l'ancien prix et peut allumer le bouton entre 4 000 et 10 000 protéines. Le serveur refuse, et la recherche disparaît de l'écran sans un mot. **On ne code rien pour cela** : la sauvegarde 55 du concours « Meilleur tueur » (`concours-tueur`) sort en même temps et fait proposer de recharger. **Ce prix ne sort donc pas sans elle.** Si l'ordre change, il faut d'abord dire ce refus à l'écran.
- **Un ordre gardé par un appareil hors ligne** ne dit jamais son prix : il est payé 10 000, ou refusé.

## La nouveauté

Une note datée du 31 décembre 2026, dans les deux langues : la recherche demande plus de protéines, avec le prix lu dans la table, et une recherche lancée ou finie ne change pas. Elle paraît au palier où la recherche des cellules filles s'ouvre. Le Centrosome y montre déjà le niveau 5 sous cadenas, avec le chemin de sa recherche : la note n'apprend donc rien en avance (F-03).

## Écartés

- **20 000** : voir les tableaux.
- **Augmenter aussi le rang 4** : il ne l'a pas demandé, et ce serait un autre réglage.
- **Demander une Vacuole plus haute** : une règle nouvelle, alors que le prix suffit.

## Mesurer (C-17)

Rien à ajouter. L'ordre `researchRank` est déjà compté par jour, et le refus `insufficient` aussi. On regarde, autour du jour 15 et à la fin de la saison, combien de joueurs actifs ont le rang 5.

## Preuves

- `packages/data/src/progression.test.ts` : le prix, et cinq fois le rang 4 pour les trois ressources.
- `packages/core/src/troop-ranks.test.ts` : la première Vacuole qui contient l'ATP contient les protéines ; une recherche lancée à 4 000, relue, finit et donne le rang 5 ; 4 000 protéines ne suffisent plus, 10 000 suffisent.
- `packages/client/src/game/updates.test.ts` : la note dit le prix de la table dans les deux langues, et ne paraît qu'aux paliers où le niveau 5 se voit.
- `packages/data/src/updates.test.ts` : la note arrive au palier de l'ordre.
