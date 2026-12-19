# ADR 0139 — L'écran des héros et des coffres

Date : 2026-12-19 · État : proposé (lot « Héros et coffres » de la refonte v3, branche
`refonte-v3-heros`). Il complète l'ADR 0134 (cinq onglets), l'ADR 0135 (les héros, leurs coffres et
l'ambre) et l'ADR 0138 (la charte v3), et ouvre les quatre ordres des héros que l'ADR 0135 gardait
fermés (ADR 0077).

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

## Le Légendaire garanti (réglage de l'agent `equilibrage`, à valider)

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

**La mesure** (agent `equilibrage`, 19/12/2026 ; 2 000 joueurs, vrais tirages du moteur,
`seasonTop` de `packages/bots/src/hero-chances.ts`). « Toutes les tâches » : 10 coffres d'arrivée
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
(toutes les tâches : 100 % au jour 23, Mythique entre 10 et 30 % ; une tâche manquée : 3 % au
plus) et `human.test.ts` (le robot « dix connexions par jour » n'atteint pas le garanti).

**Ce qui reste à l'écran** (lot de l'interface) : la vue Coffres ne montre que le garanti du
Peu commun. Elle pourra dire « un Légendaire ou mieux dans N coffres » avec `chestsToLegendary` :
c'est l'objectif de la saison pour qui fait toutes ses tâches.

## Le contenu des coffres (décisions du 19/12, chantier à part)

**Les mots du propriétaire**, relayés mot pour mot par la session de coordination le 19/12/2026.
À la question sur les parts des cellules choisies par Claude (Épique 11 %, Rare 18 %, Peu commun
25 %, Commun 34 %) :

> « Alors ces chiffres me vont. Ils peuvent donner 3 essences de héros par tirage + une ressource
> aléatoire. Par contre, le niveau de notre noyau détermine la quantité de ressources fournies.
> Minimum une heure de production du niveau du noyau. Car en fin de partie, quand le coffre donne
> 200 atp, c'est ridiculement petit. Et une dernière ressource : accélérateurs, plus la rareté du
> coffre augmente plus la quantité d'accélérateurs fournis augmente. On part de une heure et on
> peut aller lors des coffres exceptionnels à 10h. »

Puis, sur le rythme de la saison (« las » se lit « pas ») :

> « Je veux que le jeu finisse en 27 jours et las 23. S'ils finissent plus tôt ils feront juste une
> plus grosse armée et tant mieux pour les super actifs pilleurs. »

**Ce qui est décidé.** Les parts des cellules (Épique 11 %, Rare 18 %, Peu commun 25 %,
Commun 34 %) sont validées : la mention « à valider » quitte l'ADR 0135. Les « essences » sont
les cellules de héros. La saison dure 27 jours ; un joueur qui finit plus tôt grossit son armée,
et ce n'est pas un défaut à freiner.

**Ce que le jeu a déjà, et ce qui manque.**

- Une tâche prise donne déjà son coffre de héros (3 cellules ou un héros entier) **et** une
  ressource tirée au sort parmi le sucre, les briques, les protéines et l'énergie, en quantité
  fixe (`BALANCE.chests.normal` : 80, 40, 6, 2 ; le défi : deux tirages de 200, 100, 15, 4). Les
  « 200 atp » du propriétaire sont le sucre d'un défi.
- Les accélérateurs existent : `state.boosts`, une heure de chantier ou d'évolution chacun
  (`BALANCE.boost.minutes`). Les coffres de classement en donnent déjà de 1 à 10.
- **Un coffre de héros n'a pas de rareté.** Seul ce qui en sort en a une (le héros, ou le héros
  dont ce sont les cellules). Le plus proche des « coffres exceptionnels » est donc un coffre qui
  donne un héros ou des cellules rares. C'est une lecture, à valider.
- **Le Noyau ne produit rien** : la production passive vient des organites (`productionRate`),
  que le Noyau plafonne, et seulement pour le sucre et les briques. Les protéines viennent de la
  chasse, l'énergie se recharge. « Une heure de production » n'a pas de sens pour elles : il faut
  les garder à leur quantité fixe, ou les retirer du tirage.

Ces trois points demandent des règles nouvelles du moteur, pas seulement des chiffres : ce
chantier n'est pas écrit dans ce lot. Il revient à `backend-senior` pour le moteur (`chestLoot`
de `quests.ts`, l'ouverture de `hero-chests.ts`), à `interface-senior` pour la capsule, qui devra
montrer les accélérateurs, et à `equilibrage` pour les chiffres et les seuils des robots.

**La mesure** (agent `equilibrage`, 19/12/2026). Un correctif d'essai du moteur, jamais commité
et retiré tout de suite : le sucre ou les briques d'une tâche valent au moins une heure de la
production actuelle de la cellule ; un coffre de héros ouvert donne des accélérateurs selon la
rareté de ce qui en sort (Commun 1, Peu commun 2, Rare 3, Épique 5, Légendaire 7, Mythique 10).
Robots `simulateHuman`, monde 27, place 4, graines 7 et 1 (deux chiffres par case). Ces robots
ne font pas toutes leurs tâches : environ 4 coffres par jour.

| Mesure                                   | Avant         | Ressource seule | + 1 accélérateur par coffre | + accélérateurs selon la rareté |
| ---------------------------------------- | ------------- | --------------- | --------------------------- | ------------------------------- |
| Présent : tout au rang 20, jour          | 26 ; 27       | 25 ; 26         | 23 ; 24                     | 22 ; 23                         |
| Présent : sortie des eaux, jour          | 27 ; jamais   | 26 ; 27         | 25 ; 25                     | 24 ; 25                         |
| Présent : place à la fermeture           | 31 ; 5        | 30 ; 4          | 13 ; 5                      | 5 ; 5                           |
| Présent : accélérateurs dépensés         | 34 ; 34       | 35 ; 35         | 150 ; 141                   | 289 ; 329                       |
| Présent : cellules filles au jour 27     | 1 147 ; 1 505 | 1 165 ; 1 571   | 1 290 ; 1 608               | 1 571 ; 1 695                   |
| Pilleur (6 pillages/j) : tout au rang 20 | 24 ; 24       | 23 ; 24         | 22 ; 22                     | 21 ; 21                         |
| Pilleur : sortie des eaux, jour          | 25 ; 25       | 24 ; 25         | 24 ; 23                     | 22 ; 22                         |

La ressource en heures de production avance la saison d'environ un jour. Les accélérateurs pèsent
bien plus : trois à quatre jours selon la rareté. Le joueur présent sort alors des eaux vers le
jour 24 ou 25, le pilleur vers le jour 22. Le propriétaire l'accepte (« tant mieux pour les super
actifs pilleurs ») : la ressource n'est pas réduite. Mais les tests des robots fixent aujourd'hui
« tout au rang 20 » entre les jours 25 et 27 pour le joueur présent, et 24 à 26 pour le pilleur
(ADR 0108). Le chantier devra abaisser ces bornes basses en citant la phrase du propriétaire, et
mesurer ce qu'il reste d'utile à faire après la sortie (la terre ferme, son niveau 21).

**Questions ouvertes pour le propriétaire.** (1) La « rareté du coffre » est-elle celle de ce qui
en sort (une capsule Épique donne plus d'accélérateurs qu'une capsule Commune) ? (2) Les protéines
et l'énergie, qui ne se produisent pas : quantité fixe, ou hors du tirage ?

## Ce que l'écran fait

L'onglet Héros a trois vues, qui sont ses rubriques : **Équipe**, **Coffres**, **Collection**.

- **Équipe** : les deux places en grand (gravure sur son papier, cadre de la couleur de sa rareté
  avec le nom de la rareté écrit, niveau, étoiles, bonus à cette place) ; une place libre dit
  comment la remplir. À partir du palier 4 : l'ambre et ce qu'elle fait. Puis « Devenir plus
  fort » : monter, dévorer (palier 4), trouver des héros plus rares.
- **Coffres** : la capsule d'œufs et combien attendent ; « Ouvrir » et « Ouvrir les N » (N au
  plus `HEROES.openAtOnce`) ; le garanti (dans combien de coffres au plus vient un Peu commun ou
  mieux, et dix crans) ou, pendant l'arrivée, « du Commun seulement » ; la règle en une
  phrase ; ce qu'un coffre peut donner, rareté par rareté, avec les vraies chances lues dans le
  moteur (`chestChances`) ; puis les cinq tâches du jour (palier 4), chacune avec son coffre, le
  coffre de plus quand toutes sont faites, et le défi.
- **Collection** : les quatorze héros du Mythique au Commun ; un héros pas encore trouvé montre
  sa silhouette, son nom, « à découvrir » et ses cellules réunies sur le nombre qu'il faut.
- **La fiche d'un héros** monte du bas : planche, niveau sur le maximum, étoiles, ce qu'il donne à
  chaque place, son bonus propre, ses cellules ; le placer ou le retirer ; monter d'un niveau (le
  prix en ambre sur le bouton, ou ce qui manque) ; dévorer en deux temps (règle F-13) : choisir le
  dévoré, puis l'aperçu avant et après, les bonus barrés puis nouveaux, « Rien ne le rend », et
  confirmer. Un héros pas trouvé dit ses chances et ses cellules, et mène aux coffres.
- **L'ouverture** : un seul ordre ouvre les coffres choisis (le contenu est fixé par le moteur
  dès cet ordre) ; l'écran montre ensuite les capsules **une à une** : la capsule fermée, le
  toucher qui l'ouvre, la carte qui se retourne avec le cadre et le lavis de sa rareté, puis
  « Suivante ». « Les N autres à la suite » enchaîne les capsules, chacune passant quand
  même fermée puis ouverte. Un bilan à la fin. « Réduire les animations » coupe tout mouvement
  (bloc universel de `theme/app.css`) ; le contenu ne change pas.

L'interface ne calcule rien : le bonus d'une place (`heroSlotBonus`), le prix d'un niveau
(`levelUpCost`), le gain d'un dévoré (`devourGain`), les chances (`chestChances`), le garanti
(`chestsToGuaranteed`) et les cellules d'un héros (`heroCellsNeeded`) viennent du moteur, qui les
utilise lui-même pour jouer l'ordre : une seule formule par règle.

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
  (à ouvrir en capsule) et les ressources de la tâche, écrites juste dessous. L'ancienne scène du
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
  capsule, médaillons), à la place de celle des quêtes : la rangée (cadre, lot de la charte) les
  demande tant qu'elle existe.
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
