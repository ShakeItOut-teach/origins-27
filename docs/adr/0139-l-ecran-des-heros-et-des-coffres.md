# ADR 0139 — L'écran des héros et des coffres

Date : 2026-12-19 · État : proposé (lot « Héros et coffres » de la refonte v3, branche
`refonte-v3-heros`). Il complète l'ADR 0134 (cinq onglets), l'ADR 0135 (les héros, leurs coffres et
l'ambre) et l'ADR 0138 (la charte v3), et ouvre les quatre ordres des héros que l'ADR 0135 gardait
fermés (ADR 0077). Les recherches à vingt niveaux, le plafond de la part du héros et la
ressource des coffres à deux heures sont l'ADR 0145. L'ouverture des coffres, la carte, les essences et la
fête sont l'ADR 0166.

Remplacé en partie par l'ADR 0175 (24/12/2026) : l'écran ne montre plus que le Légendaire garanti, le garanti
Peu commun et `chestsToGuaranteed` disparaissent.

Changé en partie par l'ADR 0219 (27/12/2026) : la réserve d'accélérateurs est un temps, une heure entamée ne se perd plus.

Remplacé en partie par l'ADR 0173 (23/12/2026) : l'ordre `levelUpHero` est retiré, `starUpHero` arrive.

Remplacé en partie par l'ADR 0170 (23/12/2026) : le compagnon a quitté l'onglet Héros et Plus, il
n'existe plus.

Remplacé en partie par l'ADR 0172 (23/12/2026) : plus d'onglet Héros, son écran s'ouvre depuis le
Symbiosome.

Changé en partie par l'ADR 0177 (24/12/2026) : la façon de prendre le coffre d'une quête.

Changé en partie par l'ADR 0207 (26/12/2026) : l'affichage des forces d'un héros.

Complété par l'ADR 0250 (28/12/2026) : un coffre de ligue peut contenir des coffres de héros.

Complété par l'ADR 0259 (29/12/2026) : un coffre du concours aussi, et son titre dit le rang gagné.

Changé en partie par l'ADR 0262 (29/12/2026) : un nouveau coffre de ligue n'en contient plus ; un ancien garde les siens.

Remplacé en partie par l'ADR 0279 (01/01/2027) : les
héros et leurs coffres n'ouvrent plus à la naissance, mais après la première récolte, quand leur maison est bâtie.

## Contexte : les mots du propriétaire

Recopiés mot pour mot, fautes comprises, tels que la session qui coordonne la refonte les a
relayés le 19/12/2026.

Sur la refonte, après avoir vu en ligne la lame et les cinq onglets dans l'ancienne charte :

> « REPRENDS l'INTEGRALITE DE CE QUE L ON S EST DIT ET FAIS UNE REFONTE TOTALE COMME DEMANDE. La
> carte, les icones, les fonctionnement plus simples expliqués, les coffres et le héros, là ya un
> mélange entre l'ancien et le nouveau c'est très laid. Les couleurs aussi. »

Sur les coffres (déjà cité par l'ADR 0135) : « Les coffres sont laids sur le jeu, on ouvre un
coffre par un coffre ». Sur la manière : « faut que tout ce que l'on fait soit épuré ».

Trois réponses du 19/12, à des questions de la session de coordination :

- « A : la Limule devient un héros d'attaque » : « oui » ;
- l'Ichtyosaure et le Basilosaurus comme héros de mouvement : « OK » ;
- l'ambre selon la source, 30 contre un joueur et 15 pour un pillage : « ok ».

La maquette v3 qu'il a validée la nuit du 18 au 19/12 (`refonte-ux/v3/`, hors dépôt) dit le
début du jeu : « 10 coffres offerts : les cartes se retournent, avec au moins un héros garanti »,
puis « Onglet Héros : un encadré “Vos premiers héros” explique les 14 héros, les deux places, le
bonus connu d'avance et la façon d'en obtenir de meilleurs ».

## Décisions du propriétaire

1. **La Limule devient un héros d'attaque** (« oui »). Un nouveau joueur a ainsi un héros
   offensif dès les Communs, comme il l'avait demandé (« un héros défensif et un offensif »,
   ADR 0135, question ouverte). Les deux autres Communs, l'Ammonite et le Bothriolepis, restent en
   défense. Changement de données seul (`packages/data/src/heroes.ts`), dans son propre commit.
2. **Les deux héros de mouvement**, l'Ichtyosaure et le Basilosaurus, sont validés (« OK »).
3. **L'ambre selon la source**, 30 pour une victoire contre une espèce humaine et 15 pour le
   pillage d'un organisme simulé, est validée (« ok »).

Les mentions « à valider » de ces trois points sont retirées de l'ADR 0135, qui renvoie ici. Les
autres chiffres marqués « à valider » dans l'ADR 0135 le restent.

4. **Un coffre s'ouvre un par un** (« on ouvre un coffre par un coffre ») : chaque coffre est une
   capsule d'œufs que le joueur ouvre, puis ce qui en sort se retourne. L'ADR 0135 laissait la
   façon d'ouvrir à cet écran.

5. **Le Légendaire et le Mythique se gagnent par l'effort.** À la question « Avec vos chances,
   un joueur obtient un Légendaire environ une saison sur cinq, alors que tout repart à zéro à
   chaque saison. Est-ce voulu ? », il a répondu le 19/12/2026, mot pour mot :

   > « Le légendaire et le mythique sont des héros que l'on peut obtenir grâce au farming intenses
   > des objectifs quotidiens et des coffres »

   La question surestimait les chances : mesuré, c'est environ une saison sur quatre-vingts (voir
   « Le Légendaire garanti » plus bas).

## Le Légendaire garanti (réglage de l'agent `equilibrage`, remplacé)

**Remplacé le même jour** par le garanti tous les 50 coffres, décidé par le propriétaire (« légendaire
assuré au 50 ème », « Tous les 50 ») : voir « Le contenu des coffres » plus bas. Ce qui suit est
l'histoire du premier réglage et de sa mesure.

**L'intention.** Un joueur qui fait toutes ses tâches chaque jour (six coffres par jour, 172 sur la
saison) a un Légendaire ou un Mythique à chaque saison, par son seul effort et sans dépendre de la
chance ; le joueur moyen ne l'a pas couramment. Les héros sortent toujours des coffres gagnés, le
hasard reste dans le coffre, et tout repart à zéro à chaque saison.

**Pourquoi un réglage de chiffres ne suffit pas.** Les chances, les 100 et 500 cellules, les trois
cellules par coffre et les six coffres par jour sont les chiffres du propriétaire. Le garanti
existant (Peu commun ou mieux au 100ᵉ coffre) ne peut pas porter un Légendaire : il se remet à
zéro au premier héros entier non Commun tiré (environ un joueur sur trois avant le 140ᵉ coffre),
et il viendrait aussi au joueur moyen. Il faut une petite règle de plus.

**La règle.** Le 138ᵉ coffre ordinaire de la saison (les dix coffres d'arrivée ne comptent pas)
donne un héros entier : Mythique une fois sur cinq, sinon Légendaire, l'un des héros de la rareté
au hasard. Une seule fois par saison ; si ce coffre tire déjà un Légendaire ou un Mythique, il le
garde. Un héros déjà possédé prend une étoile, comme tout doublon. 138 = 6 × 23 : le soir du
jour 23 pour qui fait tout, quatre jours avant la fin. Il reste 24 coffres de marge : douze jours
avec une tâche manquée laissent encore le garanti avant la fin de la saison. Les chiffres sont
dans `HEROES.legendaryGuaranteed` (`chest: 138`, `mythicPercent: 20`), validés par le schéma (après
le premier garanti ; le Mythique plus rare que le Légendaire). Le tirage de ce coffre se fait après
son tirage ordinaire : aucun autre coffre ne change, et l'état de la partie n'a pas de champ
nouveau (pas de nouvelle version de sauvegarde). Le moteur (agent `backend-senior`) l'écrit dans
`drawChest` et donne `chestsToLegendary` (combien de coffres au plus avant ce garanti).

Le cinquième pour le Mythique reprend le rapport des chances du propriétaire entre un Mythique et
un Légendaire entiers (0,002 % contre 0,01 %). Il dit « que l'on peut obtenir » : un Mythique est
possible pour l'assidu, pas promis. **À valider** par le propriétaire, comme le jour 23.

**La mesure** (agent `equilibrage`, 19/12/2026 ; 2 000 joueurs, vrais tirages du moteur qui
jouait alors le garanti du 138ᵉ coffre). Ces chiffres ne se refont plus : depuis, `heroChances(400,
172)` et `seasonHeroes` de `packages/bots/src/hero-chances.ts` jouent le garanti tous les 50
coffres (point 5 du « Contenu des coffres »). « Toutes les tâches » : 10 coffres d'arrivée
et 6 par jour (172). « Une tâche manquée par jour » : 4 par jour, jamais le coffre de plus (118),
un peu plus que les robots au rythme humain, qui gagnent 104 à 114 coffres sur la saison
(`simulateHuman`, graines 1, 7 et 13 ; dix ou quatre connexions par jour, ou six pillages par
jour).

| Fin de saison (27 jours)                     | Avant  | Après   |
| -------------------------------------------- | ------ | ------- |
| Toutes les tâches : a un Légendaire          | 1,3 %  | 81 %    |
| Toutes les tâches : a un Mythique            | 0,4 %  | 19,8 %  |
| Toutes les tâches : a l'un ou l'autre        | 1,6 %  | 100 %   |
| Toutes les tâches : jour où la moitié l'a    | jamais | jour 23 |
| Une tâche manquée par jour : l'un ou l'autre | 1,1 %  | 1,1 %   |
| Une tâche manquée par jour : a un Mythique   | 0,1 %  | 0,1 %   |
| Robot « dix connexions par jour » : coffres  | 109    | 109     |

**Les tests.** `packages/data/src/heroes.test.ts` (138 = six coffres par jour × 23, le schéma
refuse un garanti trop tôt ou un Mythique aussi courant que le Légendaire) ;
`packages/core/src/heroes.test.ts` et `hero-view.test.ts` (sur 200 graines, le 138ᵉ coffre
ordinaire donne toujours un Légendaire ou un Mythique, les autres coffres ne changent pas, la part
de Mythique, l'arrivée non comptée, `chestsToLegendary`) ; `packages/bots/src/hero-chances.test.ts`
(à 172 coffres, chacun a un Commun, un Peu commun et un Légendaire ou mieux, le Mythique entre
35 et 65 %, le Rare plus courant que l'Épique) et `human.test.ts` (pour qui fait tout, tâches du
jour et niveaux du Noyau : 372 coffres, 7 garantis, le premier au jour 1, le premier Mythique entre
les jours 4 et 10, presque jamais un Légendaire par les seules essences). Les bornes du Mythique
suivent `legendaryGuaranteed.mythicPercent`, un choix de Claude validé par le propriétaire le
21/12/2026 (point 5 plus bas).

**Ce qui reste à l'écran** (lot de l'interface) : la vue Coffres ne montre que le garanti du
Peu commun. Elle pourra dire « un Légendaire ou mieux dans N coffres » avec `chestsToLegendary` :
c'est l'objectif de la saison pour qui fait toutes ses tâches. (Depuis l'ADR 0175, elle ne montre plus que
celui-là.)

## Le contenu des coffres (décisions du 19/12, écrit)

**Les mots du propriétaire**, relayés mot pour mot par la session de coordination le 19/12/2026.
À la question sur les parts des cellules choisies par Claude (Épique 11 %, Rare 18 %, Peu commun
25 %, Commun 34 %) :

> « Alors ces chiffres me vont. Ils peuvent donner 3 essences de héros par tirage + une ressource
> aléatoire. Par contre, le niveau de notre noyau détermine la quantité de ressources fournies.
> Minimum une heure de production du niveau du noyau. Car en fin de partie, quand le coffre donne
> 200 atp, c'est ridiculement petit. Et une dernière ressource : accélérateurs, plus la rareté du
> coffre augmente plus la quantité d'accélérateurs fournis augmente. On part de une heure et on
> peut aller lors des coffres exceptionnels à 10h. »

Il a confirmé que la fourchette de 1 h à 10 h vaut pour les accélérateurs seulement (« Tu as bien
compris »). Puis, dans l'ordre :

> « Non, légendaire assuré au 50 ème. Il nous faudrait par la suite plus de légendaires
> possibles. »

À la question « un seul, ou tous les 50 ? » : « Tous les 50 ».

> « Augmenter les coffres possibles, exemple 10 quand on monte de niveau notre noyau »

> « Le noyau ne produit rien c'est bien comme ça. »

Il a choisi « plus d'essences par coffre rare : par exemple 3 dans un coffre courant, jusqu'à 10
dans un coffre exceptionnel ». Sur les quatre rangs proposés (tableau plus bas) : « les rangs me
vont ». Sur le coffre de plus des cinq tâches : « Si je veux que ça soit une meilleure récompense
de finir ses coffres quotidiens ».

Sur le rythme de la saison (« las » se lit « pas »), et « Garde le jour 23 » (ADR 0141) :

> « Je veux que le jeu finisse en 27 jours et las 23. S'ils finissent plus tôt ils feront juste une
> plus grosse armée et tant mieux pour les super actifs pilleurs. »

**Ce qui est décidé et écrit.**

1. **Les parts des cellules** (Épique 11 %, Rare 18 %, Peu commun 25 %, Commun 34 %) sont
   validées ; la mention « à valider » quitte l'ADR 0135. Les « essences » sont les cellules de
   héros.
2. **Le rang d'un coffre**, tiré à son ouverture (`HEROES.chestRanks`). Un coffre d'arrivée est
   toujours courant. Validé (« les rangs me vont ») :

   | Rang         | Chance | Cellules (s'il ne donne pas un héros entier) | Accélérateurs (1 h chacun) |
   | ------------ | ------ | -------------------------------------------- | -------------------------- |
   | Courant      | 70 %   | 3                                            | 1                          |
   | Rare         | 20 %   | 5                                            | 3                          |
   | Précieux     | 8 %    | 7                                            | 6                          |
   | Exceptionnel | 2 %    | 10                                           | 10                         |

   Le rang se tire après tout le reste du coffre : le héros ou la rareté des cellules ne changent
   pas. Le schéma vérifie que chaque rang est plus rare et donne plus que le précédent : un coffre
   donne de 3 à 10 cellules selon son rang.

3. **Le coffre de plus des tâches du jour** tire son rang sur une table plus généreuse
   (`HEROES.bonusRankPercent`) : jamais courant, Rare 55 %, Précieux 33 %, Exceptionnel 12 %.
   Proposées par Claude, ces parts sont validées par le propriétaire le 19/12/2026, mot pour mot :
   « Les chances du coffre bonus me vont ». Il est gardé à
   part dans la partie (champ `heroes.bonus`, sauvegarde en version 29, réunie dans la 32 ; son rang se tire sur un
   flux à lui, indexé par `heroes.bonusOpened`, version 33, pièges 15) et s'ouvre juste après
   ceux d'arrivée.
4. **La ressource d'un coffre de tâche ou de défi** : le sucre ou les briques valent au moins une
   heure de la production du joueur à l'ouverture (`BALANCE.chests.productionHours: 1` ; deux
   heures depuis l'ADR 0145, « Mettons 2h alors », propriétaire, 19/12/2026), la
   quantité fixe d'avant restant le plancher. Le Noyau ne produit rien (« c'est bien comme ça ») :
   c'est la production des organites, que le Noyau plafonne, qui compte. Les protéines et
   l'énergie, qui ne se produisent pas, gardent leur quantité fixe (choix de Claude, à valider).
5. **Le Légendaire garanti tous les 50 coffres** (`HEROES.legendaryGuaranteed: { every: 50,
mythicPercent: 20 }`) : chaque coffre ordinaire dont le numéro dans la saison est un multiple
   de 50 (les coffres d'arrivée ne comptent pas) donne un héros entier, Mythique une fois sur
   cinq, sinon Légendaire. Le « une fois sur cinq » est un chiffre de Claude, validé par le
   propriétaire le 21/12/2026 : à la question « Mythique garanti. Tous les 50 coffres, le garanti
   donne un Mythique une fois sur cinq, soit environ un joueur assidu sur deux par saison. → Je
   recommande d'accepter. », il a répondu « 1.2.3.4.5.6. ok pour tes recommandations. »
   (ADR 0145, complément du 21/12/2026). Il remplace le garanti unique du 138ᵉ coffre (section précédente). Il
   passe avant le garanti Peu commun (tous les 25 coffres depuis l'ADR 0175, sans compteur).
   `chestsToLegendary` dit toujours le prochain.
6. **Dix coffres de héros à chaque niveau du Noyau** (`HEROES.nucleusChests: 10`), gagnés quand
   le chantier finit, pour tous les joueurs.
7. **La saison dure 27 jours** ; un joueur qui finit plus tôt grossit son armée, et ce n'est pas
   un défaut à freiner. Aucun chiffre n'est réduit pour retarder la fin.

Moteur écrit par l'agent `backend-senior` (`hero-chests.ts`, `quests.ts`, `advance.ts`, version
de sauvegarde 29), chiffres et robots par l'agent `equilibrage`.

**La mesure** (agent `equilibrage`, 19/12/2026). Robots `simulateHuman`, monde 27, place 4,
graines 7 ; 1 (deux chiffres par case). « Avant » : la branche avant ce chantier (mesure de la
section précédente et du journal) ; « après » : les règles ci-dessus. Le joueur qui fait tout
(`seasonHeroes` et `farmerSchedule` de `packages/bots/src/hero-chances.ts`, 400 joueurs, vrais
tirages) : 10 coffres d'arrivée, ses six coffres de tâches chaque jour (le coffre de plus
compris), et dix coffres par niveau du Noyau au rythme du robot présent (graine 7 : niveau 6 le
soir du jour 1, 20 au jour 20, 21 sur la terre ferme).

| Mesure                                                   | Avant       | Après                      |
| -------------------------------------------------------- | ----------- | -------------------------- |
| Qui fait tout : coffres ouverts dans la saison           | 172         | 372                        |
| Qui fait tout : Légendaires reçus (moyenne, garantis)    | 0,8 (0,8)   | 5,6 (5,5)                  |
| Qui fait tout : Mythiques reçus (moyenne, garantis)      | 0,2 (0,2)   | 1,5 (1,5)                  |
| Qui fait tout : jour du premier Légendaire ou Mythique   | 23          | 1                          |
| Qui fait tout : jour du premier Mythique (médiane)       | jamais      | 7                          |
| Qui fait tout : Légendaire formé par les essences seules | jamais      | jamais (0,8 % des joueurs) |
| Qui fait tout : Mythique formé par les essences seules   | jamais      | jamais (0 %)               |
| Cellules du Légendaire le plus avancé, fin de saison     | —           | 56 sur 100                 |
| Cellules du Mythique, fin de saison                      | —           | 70 sur 500                 |
| Présent : coffres sur la saison                          | 109         | 311 ; 303                  |
| Présent : accélérateurs dépensés                         | 34 ; 34     | 597 ; 617                  |
| Présent : tout au rang 20, jour                          | 26 ; 27     | 22 ; 23                    |
| Présent : sortie des eaux, jour                          | 27 ; jamais | 23 ; 24                    |
| Présent : place sur la terre ferme                       | 31 ; 5      | 1 ; 1                      |
| Présent : connexions à court (sur 270)                   | 3 au plus   | 33 ; 48                    |
| Pilleur (6 pillages/j) : tout au rang 20                 | 24 ; 24     | 21 ; 20                    |
| Pilleur : sortie des eaux                                | 25 ; 25     | 22 ; 22                    |
| Récolteur (aucun pillage) : tout au rang 20              | jamais      | 27                         |

Les essences seules ne forment presque jamais un Légendaire dans une saison : à ce rythme, il en
faudrait environ deux pour 100 cellules d'un même Légendaire, et sept pour les 500 d'un Mythique
(estimation par la règle de trois, tout repartant à zéro chaque saison). Les Légendaires et
Mythiques viennent du garanti.

La ressource à une heure de production compte peu ; les accélérateurs pèsent le plus (environ
600 heures sur la saison, contre 34). Une ressource à 2 h ou 3 h ramène les connexions à court de
33 ; 48 à 17 ; 27 puis 11 ; 16 (graines 7 ; 1), et avance encore la fin d'un à deux jours : elle
n'est pas changée, « minimum une heure » est le chiffre du propriétaire.

**Les tests.** `packages/data/src/heroes.test.ts` (les rangs, le coffre de plus, le garanti tous
les 50) ; `packages/core/src/heroes.test.ts`, `hero-rewards.test.ts`, `saves.test.ts` (le rang à
l'ouverture, les accélérateurs, la ressource en heures, les coffres du Noyau, la version 29) ;
`packages/server/src/heroes.test.ts` ; `packages/bots/src/hero-chances.test.ts` (372 coffres,
sept garantis, le premier au jour 1, les essences seules jamais) et `human.test.ts`, dont les
bornes sont revues avec la phrase du propriétaire : présent tout au rang 20 entre les jours 21 et
24 (au lieu de 25 à 27), pilleur entre 19 et 23 (au lieu de 24 à 26) et sortie des eaux entre 20
et 24, récolteur au plus tôt au jour 26, au plus 45 connexions à court (au lieu de 3), au moins
cinq Légendaires garantis pour le présent.

**Risques, à dire au propriétaire.**

- **Le premier Légendaire arrive dès le jour 1**, pour tout le monde : le Noyau monte de cinq
  niveaux le premier jour (50 coffres), et le 50ᵉ coffre ordinaire s'ouvre le soir même. Le
  Légendaire n'est plus le fruit du « farming intenses » de la réponse du 19/12, mais un cadeau du
  premier jour. Si le propriétaire veut le garder pour plus tard, il faudra soit ne pas compter les
  coffres du Noyau dans le garanti (une règle du moteur), soit moins de coffres aux premiers
  niveaux (une formule plutôt que 10 fixes).
- **Le joueur présent est à court plus souvent** (33 à 48 connexions sur 270, entre les jours 15
  et 21) : il a des accélérateurs mais pas les ressources pour lancer le chantier suivant. Il a
  toujours à chasser, piller ou entraîner.
- **Les dix connexions finissent tôt** : tout au rang 20 au jour 22 ou 23, ce qui tient « Garde le
  jour 23 » (ADR 0141) sur cette branche, mais la branche ne contient pas encore les réglages de
  l'ADR 0141 (environ trois jours de gagnés à eux seuls).

**La fusion avec `main`.** `main` a l'ADR 0141 : les rangs 6 à 12 à +65 %, la réserve de départ,
Enzymes et Sobriété, et les bornes de `human.test.ts` qui vont avec (présent 22 à 24, pilleur 21
à 23, sortie du pilleur 23 à 25, et un joueur à quatre connexions par jour, 24 à 26). Les deux
avancent la saison : ensemble, le présent devrait finir vers le jour 19 ou 20. La fusion devra
résoudre `human.test.ts`, `balance.ts`, l'ADR 0135 et le journal d'équilibrage, puis refaire
tourner les robots et redescendre les bornes basses (présent, pilleur, quatre connexions) avec la
phrase du propriétaire, en gardant les bornes hautes (sortie des eaux avant le jour 27). La
version de sauvegarde de `main` est toujours la 28 : la 29 de cette branche ne se heurte à rien.

**Ce qui reste à l'écran** (lot de l'interface) : la capsule doit montrer son rang et ses
accélérateurs (champs `rank` et `boosts` de l'évènement `heroChestOpened`, et `boostGained`), la
vue Coffres le prochain Légendaire garanti (`chestsToLegendary`) et le coffre de plus comme une
meilleure récompense.

## Ce que l'écran fait

L'onglet Héros a trois vues, qui sont ses rubriques : **Équipe**, **Coffres**, **Collection**.

- **Équipe** : les deux places en grand (gravure sur son papier, cadre de la couleur de sa rareté
  avec le nom de la rareté écrit, niveau, étoiles, bonus à cette place) ; une place libre dit
  comment la remplir. À partir du palier 4 : l'ambre et ce qu'elle fait. Puis « Devenir plus
  fort » : monter, dévorer (palier 4), trouver des héros plus rares.
- **Coffres** : la capsule d'œufs et combien attendent ; « Ouvrir » et « Ouvrir les N » (N au
  plus `HEROES.openAtOnce`) ; le garanti (dans combien de coffres au plus vient un Légendaire ou
  mieux, et dix crans ; ADR 0175) et, pendant l'arrivée, « du Commun seulement » ; la règle en une
  phrase ; ce qu'un coffre peut donner, rareté par rareté, avec les vraies moyennes par coffre,
  garantis compris (`chestChances`, ADR 0175) ; puis les cinq tâches du jour (palier 4), chacune avec son coffre, le
  coffre de plus quand toutes sont faites, et le défi.
- **Collection** : les quatorze héros du Mythique au Commun ; un héros pas encore trouvé montre
  sa silhouette noire et floue, dont on devine à peine la forme, le cadenas au trait par-dessus,
  son nom, « à découvrir » et ses essences réunies sur le nombre qu'il faut. Le propriétaire, le
  20/12/2026 : « Un flou très fort et le héros en noir, on décrit a peine la futur forme pour le
  héros non decouvert », et « Cadenas en plus c'est bien ». Ce flou, tenu par son jeton
  `--hero-unknown-blur` (G-30), ne sert qu'à un héros pas encore débloqué : ici, sur sa fiche, et à
  l'ouverture des coffres, derrière ses essences et dans le bilan (ADR 0166).
- **La fiche d'un héros** monte du bas : planche, niveau sur le maximum, étoiles, ce qu'il donne à
  chaque place, son bonus propre, ses essences ; le placer ou le retirer ; monter d'un niveau (le
  prix en ambre sur le bouton, ou ce qui manque) ; dévorer en deux temps (règle F-13) : choisir le
  dévoré, puis l'aperçu avant et après, les bonus barrés puis nouveaux, « Rien ne le rend », et
  confirmer. Un héros pas trouvé dit ses chances et ses essences, et mène aux coffres.
- **L'ouverture** : un seul ordre ouvre les coffres choisis (le contenu est fixé par le moteur
  dès cet ordre) ; l'écran montre ensuite les capsules **une à une**, puis un bilan en liste s'il y en a plusieurs (ADR 0185). Ce qui sort de
  chaque capsule, la carte, les essences et la fête, l'enchaînement et « Réduire les animations »
  sont dans l'ADR 0166.

L'interface ne calcule rien : le bonus d'une place (`heroSlotBonus`), les chances (`chestChances`), le
garanti (`chestsToLegendary`) et les essences d'un héros (`heroCellsNeeded`) viennent du moteur. Les chances
et le garanti ne servent qu'à l'écran : ils lisent les mêmes chiffres de `data` (`HEROES`) que le tirage d'un
coffre (`drawChest`), qui ne les appelle pas ; `hero-view.test.ts` compare les chances à de vrais tirages.

### Les ordres ouverts

`openHeroChest` et `assignHero` au palier 0, `levelUpHero` et `devourHero` au palier 4
(`HEROES.growTier`), comme l'ADR 0135 l'avait prévu ; `UNOPENED_ORDERS` ne garde que
`choosePath`. Essayés par le serveur : `packages/server/src/heroes.test.ts` (acceptés à leur
palier, refusés avant et le refus rejoué, une ouverture rejouée n'ouvre rien de plus, deux
ouvertures simultanées, ordres mal formés) et `scripts/try-function.cjs` (un coffre ouvert au
palier 0 est compté par la mesure des héros, sans le joueur ; monter est refusé au palier 0). Les
robots jouent désormais ces ordres comme en ligne, sans l'aperçu.

### Les gestes comptés (règle C-17)

Les ordres sont comptés par le serveur (`noter_ordre`, et `noter_heros` pour les coffres ouverts,
les héros obtenus, les places et l'ambre). L'écran ajoute : les trois vues (`rubTeam`,
`rubChests`, `rubCollection`), la fiche ouverte (`heroSheet`), une capsule ouverte d'un toucher
(`heroCapsule`), l'enchaînement « à la suite » (`heroChain`), les chances dépliées
(`heroChances`) et l'aperçu d'un dévoré (`heroDevourPreview`).

## Choix de Claude, à valider par le propriétaire

- **Le Mythique une fois sur cinq garantis** (`legendaryGuaranteed.mythicPercent: 20`) : un
  chiffre de Claude. Mesuré : 1,5 Mythique garanti en moyenne pour qui fait tout (7 garantis), un
  Mythique pour environ un joueur sur deux à 172 coffres. Les bornes des tests
  (`hero-chances.test.ts`, `human.test.ts`) suivent ce chiffre. **Validé** le 21/12/2026
  (« 1.2.3.4.5.6. ok pour tes recommandations. », question 4, point 5 plus haut).

- **L'onglet Héros dès le palier 0.** Il porte les dix coffres d'arrivée, comme la maquette v3
  (« 10 coffres offerts », puis l'onglet Héros). Avant, l'onglet n'arrivait qu'au palier 4 avec les
  quêtes : la barre des onglets apparaît maintenant dès le début, avec deux onglets (Cellule,
  Héros), au lieu de « la lame seule » de l'ADR 0134. La pastille de la rubrique Coffres compte
  les coffres de héros à ouvrir, plus les tâches finies. Effet de bord à régler par le lot du
  cadre : la barre des onglets se voit déjà derrière l'écran de naissance (« Naître »).
- **Deux tutos** : « Vos premiers héros » (palier 0 : aller dans Héros › Coffres) et « Faire
  grandir un héros » (palier 4 : ouvrir l'équipe). La règle « tout ce qui s'ouvre à l'écran a son
  tuto » le demande. Leur récompense suit la formule des tutos (ADR 0070), sans chiffre nouveau.
- **Un ordre, puis les capsules une à une** : l'ordre ouvre jusqu'à dix coffres d'un coup (comme
  l'ADR 0135 le permet), l'écran les dévoile un par un. Un seul aller-retour avec le serveur, et
  le joueur ouvre quand même chaque capsule.
- **Prendre le coffre d'une tâche** se fait d'un bouton dans Coffres : il donne le coffre de héros
  (à ouvrir en capsule) et les ressources de la tâche, écrites juste dessous. Depuis l'ADR 0177, ce
  même toucher ouvre la capsule, sauf s'il reste des coffres d'arrivée. L'ancienne scène du
  coffre de spore pour une quête disparaît avec l'ancienne fiche des quêtes (`QuestSheet`), ses
  styles et son chemin dans `App.tsx`. Les coffres de récompense et le cadeau d'alliance gardent
  leur scène.
- **Les icônes au trait** de la v3 (grille de 24, trait de 1,5, couleur du texte) : un seul
  fichier les dessine, `ui/LineIcon.tsx`, avec leurs tracés dans `game/lineIcons.ts` ; le coffre,
  l'ambre et dévorer reprennent ceux de la maquette. La charte v3 (ADR 0138, autre lot) devra
  ranger ce fichier dans la liste des familles permises de G-02 et remplacer G-01 et G-30 de
  l'ancienne charte, que cet écran contredit (icône au trait, lavis de la rareté derrière la
  carte retournée).
- **Les rubriques gravées** de la rangée pour Équipe, Coffres, Collection (bouclier et lance,
  capsule, médaillons) : retirées avec la rangée (ADR 0138). Des gravures de rubrique ne restent
  que la défense, les rivaux et le compagnon, qui ont un appelant (`game/glyphs.ts`).
- **Les gravures des héros** réduites à 480 px de large en WebP (environ 470 Ko pour les quatorze
  et la capsule), dans `public/heros/`, demandées seulement quand l'onglet s'ouvre.
- **Le compagnon et le stock** restent dans l'onglet Héros, après les trois vues : les déplacer
  est le lot du cadre.
- **La Limule mesurée par les robots** (journal d'équilibrage, 19/12) : le premier héros
  offensif arrive au jour 1 au lieu du jour 14, l'attaque de fin de saison passe de +18 % à +25 %
  (joueur présent), et le rang 20 partout reste au jour 26 ; aucun seuil des robots ne bouge.

## Règles qui manquent (signalées, pas inventées)

- Les maquettes montrent de l'ambre et du sucre dans les coffres : le moteur n'en met pas (un
  coffre de héros donne un héros entier ou des cellules, un doublon à toutes ses étoiles donne
  de l'ambre). L'écran montre ce que le moteur donne.
- Pas de troisième place pour le héros de mouvement : il prend l'une des deux (« non c"est un
  choix parmis les héros », ADR 0135). L'écran le dit à la place qui l'accepte.
- Aucune liste, dans les données, des ordres irréversibles : la confirmation en deux temps de
  dévorer est voulue par l'ADR 0135, mais le contrôle F-13 n'a rien à lire.
- Le concours sur trois jours avec ses gros coffres et les « essences » ne sont pas dans ce lot :
  ce sont de nouvelles règles, pas encore conçues.

## Le poids

Mesuré par `pnpm build` puis `pnpm poids`, avant ce lot (commit 3e0e874d) et après :

| Premier chargement | Avant    | Après    | Plafond |
| ------------------ | -------- | -------- | ------- |
| Code               | 352,9 Ko | 353,8 Ko | 375 Ko  |
| Styles             | 19,4 Ko  | 19,3 Ko  | 20 Ko   |

L'onglet se charge à la demande : 27,3 Ko de code et 12,6 Ko de styles (avant compression),
puis les gravures des héros et de la capsule quand elles se montrent. Aucun plafond n'est
relevé ; les styles des quêtes quittent le premier chargement.

## Conséquences

- Données : `UI_ELEMENT_IDS` gagne `heroes` (palier 0) et `heroGrowth` (palier 4) ; deux tutos ;
  les textes de l'onglet (`i18n/*/heroes.ts`) ; les gestes ci-dessus ; la Limule en attaque.
- Moteur : les petites fonctions lues par l'écran (`hero-view.test.ts`), sans changer une règle.
- Client : `ui/HeroesView.tsx` et ses vues, chargés à la demande avec leurs feuilles
  (`Heroes.css`, `HeroLists.css`, `HeroSheet.css`, `CapsuleOpening.css`) ; la logique dans
  `game/heroView.ts`, `game/heroReveal.ts`, `game/capsuleSteps.ts` (testés).
- La dette de `theme/app.css` baisse (les styles des quêtes partent).
- Captures du téléphone (375 × 812) et de l'ordinateur (1 280 px), hors dépôt, dans
  `capture/refonte-v3-heros/`.

## À la fusion avec la charte v3 (20/12/2026)

La rangée des rubriques n'existe plus (ADR 0138) : chaque onglet s'ouvre sur une seule page, et
celle de Héros reste celle des quêtes du jour, désormais dans les **Coffres**. L'onglet Héros
s'ouvre donc sur les Coffres ; l'**Équipe** et la **Collection** ont leur porte dans Plus, sous
« Héros », comme le compagnon et le stock, et l'écran y mène aussi (une place libre, « Voir mes
héros » après les capsules). Conséquence : Plus apparaît dès le palier 0, avec ces deux portes
(trois onglets au début au lieu de deux). Les icônes au trait de l'onglet rejoignent
`ui/LineIcon.tsx` (le fichier `game/lineIcons.ts` disparaît) ; la place défensive prend la tour
`defense` des rapports (G-60), les cellules d'un héros s'appellent `heroCells`. Le passage de ces
écrans en icônes, et la place de l'Équipe, sont confiés au lot de l'interface.

## La place de l'Équipe et les écrans en icônes (20/12/2026, lot de l'interface)

### L'Équipe en haut de l'onglet, la Collection derrière ses icônes

L'onglet Héros s'ouvre sur **une seule page** (ADR 0138) : l'**Équipe** en haut, puis les
**Coffres** et les quêtes du jour dessous. Sous les deux places, une ligne d'icônes (les héros et
« 3 / 14 », puis le chevron) ouvre la **Collection**, une page intérieure de l'onglet : elle n'a
pas de porte dans Plus, l'onglet Héros reste allumé, et un bouton rond au trait ramène à la page
d'arrivée (`INNER` dans `game/tabs.ts`). Ni rangée de rubriques, ni bouton de mode.

Pourquoi : l'Équipe est ce que le joueur a gagné, et ce qui joue pour lui en combat ; elle doit se
voir d'abord, pas derrière une porte. Les coffres la remplissent : ils viennent juste dessous, au
geste suivant, et une place libre fait défiler jusqu'à eux. La Collection est une consultation :
une ligne qui dit déjà le compte suffit, sans prendre la place de l'Équipe. Plus est abandonné
pour ces deux pages : il obligeait à ouvrir un menu pour voir ses propres héros, et faisait
apparaître Plus dès le palier 0 pour deux portes (trois onglets au début). Avec ce choix, le
palier 0 retrouve deux onglets, Cellule et Héros. L'identifiant de la page d'arrivée reste
`chests`, pour garder la suite du geste compté `rubChests` et sa pastille ; `rubTeam` rejoint les
anciens gestes (`FORMER_TABS`), sa mesure gardée.

### En icônes et en chiffres (G-60, « en règle générale »)

Les mots du propriétaire : « on doit mettre des icônes à la place des mots. Un petit point
d'interrogation pour que les gens comprennent ce que sont tous ces icônes (au cas où) et les
chiffres et basta. » Sur les coffres, les quêtes, l'Équipe, la Collection, la fiche, dévorer,
l'ouverture des capsules et les évolutions de la cellule : une icône et son chiffre à la place de
la phrase (`game/heroFacts.ts`, `game/statFacts.ts`), la phrase entière gardée pour les lecteurs
d'écran (`aria-label`). Chaque chiffre d'avant reste : rang du coffre (1 à 4), accélérateurs
gagnés, garanti (le Légendaire seul depuis l'ADR 0175), chances, niveau sur le maximum, étoiles, bonus, prix en
ambre, temps restant.

- **Un seul « ? » par écran**, discret, en haut à droite : il ouvre sur place la légende des
  icônes que l'écran montre, et seulement celles débloquées (F-03) ; Échap la referme et rend le
  focus au « ? », sans fermer la fiche qui la porte. Elle n'est calculée qu'ouverte. Les règles
  qui ne tiennent pas en icônes (le contenu d'un coffre, monter, dévorer, la remise à zéro de la
  saison, les étoiles) passent dessous, en phrases. Sur les évolutions de la cellule, ce « ? »
  remplace celui de l'aide : la règle du Plasmide y est dite sous la légende, une seule bulle.
- **Une icône, un sens** (G-04) : chaque effet a sa combinaison d'icônes (`STAT_ICONS`, testé) ;
  la tour est la défense, la pointe l'attaque, la rosette un garanti, la couronne le bonus propre,
  le chronomètre une durée, la double flèche un accélérateur, quatre barres le rang d'un coffre
  (la pierre taillée reste le gisement de la carte) ; un trajet reprend la flèche « Trajet » de la
  carte.
- **Restent écrits** : les noms des héros, ceux des raretés (le nom double la couleur, G-57), le
  texte des quêtes (il dit quoi faire), les titres « Quêtes du jour » et « Défi du jour », les
  verbes des boutons (G-14), le chemin d'un refus (« L'ambre se gagne au combat », G-38) et
  l'avertissement de dévorer, qui ne se rattrape pas (F-13).
- **Mesures du serveur** (C-17, `server/src/heroMeasure.ts`) : chaque coffre ouvert note son
  rang (`rank:<rang>`) et ses accélérateurs (`boosts:chests`) ; chacune des trois recherches des
  héros lancée note `research:<recherche>`. Jamais pour un ordre refusé ou rejoué.
- **Gestes comptés** (C-17) : chaque légende ouverte, `legendHeroes`, `legendCollection`,
  `legendHeroSheet`, `legendCapsule` et `legendResearch` (le « ? » des évolutions avant le
  Plasmide ; après, il garde `foldHelpCell`).

Les pouvoirs militaires et les gènes gardent leurs phrases : ils sont hors de ce lot.
