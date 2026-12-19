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
