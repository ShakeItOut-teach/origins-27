# ADR 0279 — Décision du propriétaire : un départ guidé pas à pas, une seule chose à toucher à la fois

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Change l'ADR 0139 (héros dès l'arrivée) et l'ADR 0147 (l'arrivée commence par les
coffres), l'ordre des premiers paliers de l'ADR 0112 (gènes), et la date du palier 5.

## Contexte

Sur 101 comptes ouverts, 82 n'ont fait aucune action. Le propriétaire, le 01/01/2027, mot pour mot :

> « Les gens ne comprennent pas ce qu'ils font. On doit guider le joueur. On va placer le héros après
> le centrosome déjà et après avoir guidé les joueurs à créer leurs première troupes. »
>
> « le joueur ne peut que cliquer sur ce que l'on veut qu'il clic, la cellule rouge se met à bouger
> plus fort quand le joueur ne clic pas là où on veut qu'il clic. »

Et le 30/12/2026 : « le choix des gènes est un poil trop tôt et "force" le choix de deux gènes ».

## Décision

1. **Un seul chemin**, du premier bâtiment au premier coffre de quête, en 26 étapes
   (`packages/client/src/game/guideSteps.ts`). Une étape montre une chose et dit une phrase.
2. **L'étape se lit dans la partie**, pas dans un compteur : recharger reprend au bon endroit. L'appareil
   ne retient que « guide en cours » et les phrases déjà vues (`o27.guide.v1`).
3. **Le verrou** (`guideLock.ts`) : seul l'élément montré répond, au doigt comme au clavier. Ailleurs, la
   petite cellule et l'élément montré remuent plus fort ; sans animation, ils grossissent
   sans bouger. L'élément montré revient toujours à l'écran, au-dessus de la barre des onglets.
4. **Jamais enfermé** : élément absent, éteint, ou touché trois fois sans effet pendant dix secondes, le
   verrou s'ouvre et un bouton « Continuer sans guide » paraît. « Ma partie » (son, Réglages) et le geste de
   retour répondent toujours. « Non merci », à l'arrivée, libère tout.
   Une fenêtre à refermer montre sa croix, pas le fond caché derrière elle.
5. **La table de déblocage reste la seule source** : production (0), améliorer (1), troupes (2), carte (3),
   héros, chasse, quêtes, gènes (4), rivaux (5). Le palier 5 s'ouvre à la première chasse gagnée, sans
   attendre le jour 2. Les paliers 6 et suivants ne changent pas.
6. **Les gènes attendent la fin du guide**, et se prennent un par un : un seul coûte la moitié.
7. **Ce qu'une étape demande est toujours payable.** Les récompenses des premiers tutos deviennent le prix de
   l'étape suivante, et la réserve de base passe de 80 à 160 ATP : arrivé après le jour 10, sans guide, un
   joueur ne pouvait pas mettre de côté les 120 ATP des lipides et restait coincé.
8. **Les trajets du guide durent 20 à 24 secondes**, une seule fois, et seulement au palier du débutant. La
   première attaque contre un Spécimen ne retire pas son bouclier au débutant.
9. **Après les coffres, la marche 1** (ajouté le 01/01/2027, ADR 0280) : l'étape « march » remplace l'annonce du héros.
   On ouvre la marche 1, on y voit son héros et ses 10 tueuses, on enregistre, puis on chasse avec elle :
   trois touchers avant la carte. Sans héros d'attaque, la phrase dit qui garde la cellule. Sans cellule fille à la
   maison, l'étape est sautée.

## Parties existantes

La version de sauvegarde ne change pas ici ; elle passe à 57 avec l'ADR 0280. Une partie qui a déjà ses héros, ses gènes ou ses bâtiments garde
son palier (`heldTier`) et n'est jamais guidée. Qui a encore ses coffres d'arrivée fermés aux paliers 0 à 3 les
garde et les ouvre au palier 4. Une partie d'avant la version 57 dont aucun coffre n'est ouvert reçoit
l'heure d'accélérateur à la relecture : sans elle, le guide n'aurait pas de bouton « Finir ».

## Mesures

Joué dans Edge en temps réel, par un robot qui touche dès qu'il peut : 3 min 32 s au téléphone (375 × 812) comme
à l'ordinateur (1280 × 800), 107 étapes à l'écran, 24 secondes d'attente au plus. Un joueur qui lit met
sans doute 6 à 9 minutes ; ce chiffre-là est une estimation, pas une mesure.

## Conséquences

- L'heure d'accélérateur du premier lot de coffres est donnée dès la naissance, puis déduite de ce lot.
- Le Noyau au niveau 2 demande 2 organites au lieu de 3, ceux que le guide vient de faire bâtir : en demander un
  troisième ajoutait une construction que la phrase du guide n'explique pas.
- Les empreintes figées de `births.test.ts` changent, événements compris, pour trois raisons voulues : la réserve de
  base à 160 ATP (les pillages emportent un peu plus), la première tâche « ouvrir des coffres » de qui n'a pas ouvert
  les siens (un autre tirage, donc un autre coffre de tâche), et le palier 5 sans attente du jour 2. Ces
  trois réglages remis comme avant, les 108 empreintes redonnent exactement celles de `main`.
- Les robots suivent le même chemin (`packages/bots/src/first-steps.ts`).
- Trois cibles des robots changent de sens, leurs chiffres restent : « palier 1 en 15 secondes » devient
  « premier chantier en 15 secondes » ; « 1 à 3 minutes » pour les gènes devient « après la première
  récolte, en moins de 3 minutes » ; les dix coffres se comptent en 5 minutes, comme la carte.
- La mesure (C-17) reprend les compteurs des tutos : chaque chapitre fini ou quitté dit où l'on s'arrête.
