# ADR 0274 — La recherche du rang 5 coûte 10 000 protéines

Date : 2026-12-30 · État : acceptée par le propriétaire, cité mot pour mot.
Branche `recherche-t5`, partie de `prochaine-version` (`578d8be8`).

Complète l'ADR 0104 (décision 6B : le rang 5 demande des bâtiments et une recherche, plus de date). Cette décision ne donnait pas de prix : il n'était écrit que dans le journal d'équilibrage, à l'entrée du lot 3. Le rang 5 est le « niveau 5 » des cellules filles à l'écran.

Pas de nouvelle sauvegarde, pas de migration, aucune dépendance.

## Contexte

Le propriétaire, le 30/12/2026, mot pour mot :

- « Mets 20000 protéines pour les t5, la recherche je veux dire »
- « Ok pour 10k ». Il répondait à cette question, posée le même jour après le conseil ci-dessous, mot pour mot : « On met la recherche T5 à 10 000 ou à 20 000 protéines ? »

La recherche coûtait 100 000 ATP, 100 000 lipides et 4 000 protéines. Il a raison sur le fond : 4 000 protéines, c'est moins d'une demi-journée de gains pour qui joue dix visites par jour, et ce prix n'arrêtait personne.
Du rang 4 au rang 5, l'ATP et les lipides étaient multipliés par cinq, les protéines par deux.

**Le conseil donné : 10 000 plutôt que 20 000.** À 20 000, qui vient dix fois par jour ne sent presque rien. À deux visites, avec une attaque ou aucune, le rang 5 arrive quatre à cinq jours plus tard pour qui garde ses protéines, et parfois jamais pour qui les dépense. À une visite, il arrive vers le jour 24, ou jamais.

## Décision

**La recherche du rang 5 coûte 10 000 protéines.** L'ATP, les lipides, la durée et les organites demandés ne changent pas, ni les autres rangs. Le prix est écrit une seule fois, dans `packages/data/src/progression.ts` ; la fiche de recherche et la nouveauté le lisent là.

10 000, c'est cinq fois le prix du rang 4, comme pour l'ATP et les lipides. Une Vacuole 12 contient 111 662 ATP et 112 530 protéines sans gène ni bonus : c'est la première qui contient déjà les 100 000 ATP. Le nouveau prix ne demande donc aucune réserve de plus.

## Les mesures

Deux robots dans les tableaux, 17 mondes, jour où la recherche finit (médiane). Le robot du dépôt dépense ses protéines en cellules filles sans compter ; le robot économe les garde pour la recherche dès qu'elle est ouverte. Un troisième robot, joué à 20 000 seulement, garde ses protéines plus tôt, dès que les quatre organites sont au niveau 14 : il finit jusqu'à deux jours avant le robot économe. Un humain peut faire autrement que les trois.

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

**Puissance finale du robot économe**, comparée au même robot, dans le même monde, à 4 000 (médiane des 17 écarts) : à 10 000, 3 % de moins à quatre visites, 1 à 5 % à deux visites, **18 % à une visite** ; à 20 000, 9 %, 4 à 15 % et 49 %. À dix visites, rien ne change à 10 000, et 1 % de moins au pire à 20 000.

**Les bornes de la saison tiennent.** Les 38 essais de `vitest.mondes.config.ts` et la suite complète ont été joués avec 10 000 : tout est vert. Avec 20 000, un essai de chaque rougit : dans deux mondes, le récolteur finit le même jour que le grand pilleur.

**Ces tableaux datent d'avant le « Meilleur tueur »** (ADR 0271), qui paie maintenant deux des huit concours. Rejoués avec les deux changements réunis, sur les mêmes 17 mondes, à 4 000 et à 10 000 : à 10 000, les jours bougent de 0,7 au plus, et seule la visite unique manque encore le rang 5, dans 6 mondes sur 17 au lieu de 4 pour le robot du dépôt, jamais pour l'économe. Le robot économe perd 2 % de puissance à quatre visites, 2 à 5 % à deux visites, 15 % à une visite. Le conseil et le prix restent les mêmes.

## Ce qui n'est pas prouvé

- **Le pillage entre humains.** Les robots ne sont jamais pillés, et une attaque emporte jusqu'à 30 % des protéines. Garder 10 000 protéines plusieurs jours expose à les perdre ; ce n'est pas mesuré.
- **Les vrais joueurs.** Aucune vraie partie n'a été lue. Les robots donnent un ordre de grandeur, ils ne remplacent pas un humain.
- **La saison en cours.** Les robots partent du jour 1 avec les règles d'aujourd'hui, pas du jour 8 des parties réelles.
- **Les rations de la boutique d'alliance.** Elles donnent des protéines, et aucun robot n'en achète.
- **20 000 protéines avec le « Meilleur tueur ».** Pas rejoué : ces chiffres datent d'avant.

**Le joueur d'une visite par jour y perd.** C'est le prix du choix : il a le rang 5 deux à quatre jours plus tard, ou pas du tout s'il dépense tout en cellules filles. À ce rythme il l'avait déjà très tard. Il garde les rangs 2 à 4, dont le prix ne bouge pas.

## Les parties en cours (C-16)

- **Une recherche déjà lancée** à 4 000 finit à son heure et donne le rang 5. La partie ne garde que le rang et l'heure de fin, jamais le prix : rien n'est repris.
- **Un rang 5 déjà acquis** reste acquis.
- **Un joueur qui a entre 4 000 et 10 000 protéines** et n'a pas lancé la recherche doit attendre d'en avoir 10 000. Le 30/12/2026 est le jour 8 de la saison, et le robot le plus rapide n'ouvre cette recherche qu'au jour 10,5, le 1er janvier vers 4 h 40 à Paris : si le prix sort le 31 décembre, personne ne devrait être dans ce cas.
- **Un site resté ouvert** garde l'ancien prix et peut allumer le bouton dès 4 000 protéines. L'ordre ne dit pas son prix : le serveur applique le sien, et le site n'apprend qu'il est trop vieux qu'à la réponse. Entre 4 000 et 10 000, le serveur refuse et ne prend rien ; à partir de 10 000, la recherche part et **10 000 protéines sont prises, alors que l'écran en annonçait 4 000**. Dans les deux cas, la sauvegarde 55 du concours « Meilleur tueur » (`concours-tueur`), qui sort en même temps, fait alors proposer de recharger. Elle arrête aussi ce site à sa première visite : au retour sur la page, ou au changement de jour. **On ne code rien pour cela**, et **ce prix ne sort pas sans elle** : sans la 55, le refus ferait disparaître la recherche sans un mot, et le site garderait l'ancien prix jusqu'à son rechargement. Si l'ordre change, il faut d'abord dire ce refus à l'écran.
- **Un ordre gardé par un appareil hors ligne** ne dit jamais son prix : il est payé 10 000, ou refusé.

## La nouveauté

Une note datée du 31 décembre 2026, dans les deux langues : la recherche demande plus de protéines, avec le prix lu dans la table, et une recherche lancée ou finie ne change pas. Elle paraît au palier où la recherche des cellules filles s'ouvre. Le Centrosome y montre déjà le niveau 5 sous cadenas, avec le chemin de sa recherche : la note n'apprend donc rien en avance (F-03).

## Écartés

- **20 000** : voir les tableaux.
- **Augmenter aussi le rang 4** : il ne l'a pas demandé, et ce serait un autre réglage.
- **Demander une Vacuole plus haute** : une règle nouvelle, alors que le prix suffit.

## Mesurer (C-17)

Aucune mesure nouvelle : c'est un prix, pas une mécanique. Les compteurs existants ne disent pas combien de joueurs ont le rang 5 : `researchRank` est compté tous rangs mêlés, et le refus `insufficient` tous ordres mêlés. Aucune page de statistiques ne donne ce nombre. Autour du jour 15 et à la fin de la saison, il se lit à la main dans la base : `etat ->> 'troopRank'` dans `etats_joueur`, pour les joueurs vus dans `presences` les sept derniers jours.

## Preuves

- `packages/data/src/progression.test.ts` : le prix, et cinq fois le rang 4 pour les trois ressources.
- `packages/core/src/troop-ranks.test.ts` : la première Vacuole qui contient l'ATP contient les protéines ; une recherche lancée à 4 000, relue, finit et donne le rang 5 ; 4 000 protéines ne suffisent plus, 10 000 suffisent.
- `packages/client/src/game/updates.test.ts` : la note dit le prix de la table dans les deux langues, et ne paraît qu'aux paliers où le niveau 5 se voit.
- `packages/data/src/updates.test.ts` : la note arrive au palier de l'ordre.
