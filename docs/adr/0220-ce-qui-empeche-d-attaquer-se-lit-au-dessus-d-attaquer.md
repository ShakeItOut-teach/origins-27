# ADR 0220 — Ce qui empêche d'attaquer se lit au-dessus d'« Attaquer », et de lui seul

Date : 2026-12-26 · État : acceptée pour le problème relevé par le propriétaire (cité plus bas) ; la
forme choisie est un choix de Claude, à confirmer. Branche `espionner-sans-troupes`, partie de
`prochaine-version`.
Change en partie l'ADR 0174 : dans le bas d'une fiche d'envoi, la raison qui éteint le bouton d'envoi n'est
plus sur toute la largeur, elle est dans la colonne de ce bouton (point 6) ; en tête de la fiche d'un
rival, le temps et l'énergie ne sont à côté des sondes que si l'on peut attaquer.

## Contexte

Le propriétaire, le 26/12/2026, mot pour mot :

> « Espionner n'est pas impossible lorsque toutes nos troupes sont de sorties. C'est autre chose à part »

Puis, quand on lui a demandé ce qui l'avait trompé :

> « C'est la phrase qui m'a trompé. »

Il a raison sur la règle, et elle est déjà dans le moteur : l'espionnage ne demande ni cellule fille, ni
marche, ni énergie, ni la fin d'un trajet. Le bouton était allumé et l'ordre accepté. Mais dans la fiche
d'un rival, la raison qui bloque l'attaque (« Toutes vos cellules filles sont en route : … », « Vos 3
marches sont déjà en cours : … ») s'écrivait sur toute la largeur, juste au-dessus de la rangée
« Espionner » et « Attaquer ». Elle semblait valoir pour les deux.

## Décision

1. **La raison est dans la colonne du bouton qu'elle éteint** (`ui/SendDock.tsx`, `send-side`) : elle
   commence au bord gauche d'« Attaquer » et n'est jamais plus large que lui. Au-dessus d'« Espionner »,
   il n'y a rien.
2. **Pour toutes les raisons qui empêchent d'attaquer**, pas seulement celle des troupes : trajet, rival sur
   ses gardes, vrai joueur protégé, trop faible ou déjà attaqué, trois marches, plus de cellule, plus
   d'énergie. Les phrases ne changent pas, en français comme en anglais. Le verdict du groupe choisi n'en
   est pas une : il garde sa place sur toute la largeur (ADR 0174, point 6), « Aucune cellule » compris,
   quand on a remis tous les curseurs à zéro et qu'« Attaquer » s'éteint.
3. **Les boutons ne bougent pas** (ADR 0174, point 6) : ils restent en bas de la fiche, à la même place et
   de la même taille. Plus étroite, la raison prend une ou deux lignes de plus vers le haut.
4. **La ligne des sondes** (« Plus de sonde : la prochaine arrive dans … ») reste sur toute la largeur, et
   passe au-dessus de la raison quand il y a les deux.
5. **À voix haute** : « Espionner », puis la raison, puis « Attaquer », dont elle est aussi la description
   (`aria-describedby`).
6. **Une marche déjà en route vers ce rival** : rien ne change. La fiche dit où elle en est,
   « Attaquer » n'y est pas, « Espionner » reste allumé.
7. La fiche d'une chasse et celle d'un renfort n'ont qu'un bouton : sa colonne est toute la largeur, leur
   raison ne bouge pas.
8. **L'en-tête d'un rival qu'on ne peut pas attaquer tient sur une ligne** (choix de Claude, à confirmer) :
   il ne garde que la garde et les sondes ; chez un vrai joueur, dont la garde n'y est jamais, les sondes
   seules. Le temps du trajet et l'énergie n'y sont que si l'on peut attaquer, et la légende du « ? » suit.
   Tous ensemble, ils passaient à la ligne, alors que la charte veut une ligne de chiffres. Ce qu'on perd :
   tant que l'attaque est empêchée, la fiche ne dit plus ni combien de temps durerait le trajet ni combien
   d'énergie il coûterait, contre un rival simulé comme contre un vrai joueur. Sans énergie, la raison dit
   encore quand il y en aura assez.

Aucune règle du jeu ne change, aucun texte non plus.

### Écarté

- **Ajouter des mots** (« Attaque impossible : … ») : une phrase plus longue sur chaque raison, pour dire ce
  que la place dit seule.
- **La raison sous le bouton** (G-13) : elle ferait monter les deux boutons, que l'ADR 0174 veut fixes. G-13
  dit maintenant cette exception, qui existait déjà sans y être écrite.
- **Un cadre ou un trait autour de la raison et du bouton** : un trait superflu (G-46).

## Contrôles

- `packages/core/src/spy-free.test.ts` : sans cellule fille, toutes dehors, trois marches, sans énergie,
  pendant un trajet, avec une marche déjà en route vers ce rival : l'attaque est refusée, `spyRival` est
  accepté et ne touche ni aux cellules, ni aux marches, ni à l'énergie. Contre un rival simulé et contre un
  vrai joueur sous bouclier.
- `packages/client/src/ui/RivalSheetBlocked.test.ts` : pour neuf situations, en français et en anglais, la
  raison est du côté d'« Attaquer », lui est reliée, et « Espionner » est allumé. « attaque empêchée :
  l'en-tête ne garde que la garde et les sondes » tient le point 8 dans les mêmes situations ; deux autres
  essais vérifient la légende du « ? » et l'en-tête quand on peut attaquer.
- `packages/client/src/ui/RivalSheetSpy.test.ts` : toucher « Espionner » avec trois marches et plus une
  cellule fille envoie un ordre que le moteur accepte.
- `scripts/essais/envoi-armee.cjs`, à la main : sept scènes de plus, qui mesurent dans un vrai navigateur
  que la raison ne passe pas au-dessus d'« Espionner », que les deux boutons sont sur la même ligne et que
  les chiffres de l'en-tête tiennent sur une seule.

**Mesure** (C-17) : aucune nouvelle ; `forecastSpy` compte déjà chaque « Espionner » touché dans cette
fiche.

## Ce qui reste, vu à côté

- **Le rapport d'un combat** : quand « Refaire » est refusé, sa raison se lit juste au-dessus de « Renforcer
  à la Pouponnière », qui, lui, marche (`ui/StoryNext.tsx`).
- **La ligne des sondes**, sur toute la largeur, est aussi au-dessus d'« Attaquer » ; elle nomme la sonde,
  et le compte des sondes est en corail en tête de la fiche.
