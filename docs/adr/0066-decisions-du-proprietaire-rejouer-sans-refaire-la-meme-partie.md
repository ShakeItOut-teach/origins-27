# ADR 0066 — Les décisions du propriétaire : rejouer sans refaire la même partie

Date : 2026-12-06 · État : acceptée (choix du propriétaire du 06/12/2026)

## Contexte

Le 06/12/2026, le propriétaire a écrit, mot pour mot :

> « Il a été fait une recherche "pour cette saison" qui rend le jeu plus intéressant à répéter.
> Mais je trouve cela nul. Il nous faut un vrai concept qui fera qu'un joueur même s'il
> recommence une partie de 0, il est content, il va devoir re découvrir des choses, des
> chemins, des troupes, des combos. »

Lecture, à confirmer : ce qu'il juge « nul » est le tirage de saison des évolutions (le jeu
écrit « Favorisée cette saison »). Il ne l'a pas nommé ainsi. Ce tirage est décrit dans
`docs/specs/2026-11-24-calendrier-organites-evolutions-design.md` (section 3). Dans chaque
branche de la recherche (combat, défense, récolte), une évolution dort et une autre est
« favorisée cette saison » : elle agit 1,5 fois plus fort. C'est le point jaune de l'arbre de
la recherche (R-146, ADR 0062). Dans le code : `seasonDraw` et `evolutionBonus`
(`packages/core/src/evolutions.ts`), `BALANCE.research.dormantPerBranch` et
`BALANCE.research.favouredPercent` (`packages/data/src/balance.ts`).

L'agent `memoire-ancien-jeu` a lu l'ancien jeu (branche `archive/brouillon-v1`). Sa
rejouabilité tenait à trois choses, dont aucune n'est encore dans le nouveau jeu :

- des **émergences cachées** : quatre paires secrètes de gènes, tirées à chaque partie
  (`js/06-etat.js:47-48`, `js/11-moteur.js:19-22`, `js/03-regles.js:101-106`) ;
- des **fourches exclusives** : Photosynthèse ou Chimiosynthèse, Flagelle ou Ocelle
  (`js/03-regles.js:67-68` et `79-80`) ;
- un **cycle de voies** où chacune en bat une et en craint une (`js/03-regles.js:53-62`).

Trois concepts lui ont été montrés dans l'artefact « Origins 27, rejouer »
(https://claude.ai/artifact/8YDavU1q81szP7osLY78Dj, sources dans
`capture\rejouabilite\index.html`, hors du dépôt) :

1. **Un océan neuf à chaque saison.** La graine du monde choisit une mer parmi six. Chaque mer
   a sa carte, sa faune et deux troupes propres à la saison, connues de tous dès le premier
   jour. Environ 5 semaines de travail.
2. **Les émergences cachées.** Quatre paires secrètes de gènes, rebattues à chaque saison,
   font naître des formes inconnues ; le premier qui en trouve une est nommé dans la Gazette.
   Environ 2 semaines.
3. **Les 27 chemins** (recommandé). Trois fourches dans la saison (jours 4, 10 et 16), une
   branche sur trois à chaque fois, pour toute la saison. Chaque branche ouvre une troupe et
   un caractère et ferme les deux autres. Les branches se contrent entre joueurs, sans
   hasard. Le Muséum garde l'herbier des espèces menées au bout. Environ 4 semaines ; pour
   janvier, la première fourche et le contre entre branches.

La page disait aussi : « Les trois concepts le remplacent : le point jaune disparaît. »

Cet ADR garde les mots du propriétaire tels qu'il les a écrits. Ce qui n'est pas entre
guillemets n'est pas de lui.

## Les réponses

Il a répondu en citant deux passages de notre message.

Sous « 3. Les 27 chemins (recommandé) », il a écrit :

> « Oui »

Sous la ligne « 1. Un océan neuf à chaque saison — La mer change à chaque saison : la carte,
les proies, deux troupes qui n'existent que cette saison-là. — environ 5 semaines — en partie
seulement », il a écrit (le passage cité était une ligne de tableau ; les tirets séparent ses
colonnes, ce sont nos mots) :

> « Faisons ça aussi alors »

## Décision

1. **Les 27 chemins sont retenus** (concept 3).
2. **Un océan neuf à chaque saison est retenu aussi** (concept 1).
3. Lecture, à confirmer : le tirage « dormante / favorisée » des évolutions et son point
   jaune disparaissent, comme la page l'annonçait. Le propriétaire le verra sur les
   maquettes avant toute mise en ligne.
4. Le détail montré sur la page est **notre proposition, pas sa décision**. Il pourra changer
   à la conception détaillée : le nom des fourches et des branches, les neuf troupes, le cycle
   Coque, Grand prédateur, Colonie, les six mers et leurs troupes.

## Ce qui reste à trancher

- **Les émergences cachées (concept 2).** Il ne les a ni retenues ni écartées. La page
  proposait de les greffer plus tard sur les 27 chemins.
- **L'ordre et la date.** Il n'a pas dit ce qui doit être prêt pour la première saison, début
  janvier 2027. Le plan (`docs/plans/2026-12-06-rejouabilite.md`) propose un ordre, qu'il
  devra valider.
- **Le contre entre branches pour janvier.** La page promettait « la première fourche et le
  contre entre branches » pour janvier. Or le contre décrit porte sur la fourche du jour 16.
  La conception détaillée devra proposer l'une de deux solutions : livrer aussi la fourche du
  jour 16 pour janvier, ou donner un contre à la fourche du jour 4.

## Pourquoi

- Le tirage actuel change des chiffres, pas ce que l'on découvre. Les fourches font choisir un
  chemin et changer de troupes. La mer de la saison change le monde lui-même. Deux parties de
  suite ne se ressemblent donc plus, même pour qui recommence de zéro.
- Les deux concepts reprennent l'ancien jeu : ses fourches, son cycle de voies et sa carte
  tirée par graine. C'est la référence de contenu, à ne pas appauvrir.

## Conséquences

- **Règle B-25** (ADR 0018). La graine du monde peut choisir la mer, la forme de la carte et
  la faune. Elle ne décide jamais de l'issue d'un combat ni des pertes. Le contre entre
  branches est un multiplicateur fixe, connu de tous, sans tirage.
- **Règle C-17.** Chaque nouveauté arrive avec sa mesure. Le plan dit laquelle pour chaque
  tâche.
- **Règle B-23.** Les jours d'ouverture des fourches s'écrivent dans la table de déblocage.
- **Les dessins.** Les nouvelles troupes demandent des gravures : dans la proposition
  actuelle, neuf pour les chemins et douze pour les mers. Elles se font comme celles des APEX (ADR 0065) : nous écrivons les
  messages, et le propriétaire fait les images avec son propre compte.
- **Les maquettes d'abord.** Le propriétaire voit les maquettes de chaque écran avant que
  quoi que ce soit de visible arrive sur `main`.
- La spécification du 24/11/2026 (section 3, le tirage de saison) sera remplacée par celle
  des 27 chemins. Elle portera alors une note qui renvoie ici.
