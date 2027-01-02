# ADR 0279 — Décision du propriétaire : un départ guidé pas à pas, une seule chose à toucher à la fois

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Change l'ADR 0139 (héros dès l'arrivée) et l'ADR 0147 (l'arrivée commence par les
coffres), l'ordre des premiers paliers de l'ADR 0112 (gènes), et la date du palier 5. Change en partie
l'ADR 0236 (point 3 et « À l'écran » : l'heure offerte est donnée à la naissance et sert aussi aux
premières troupes) et l'ADR 0235 (le message d'accueil, et ce que le guide montre ensuite). La place et les
phrases du guide sont changées par l'ADR 0283. L'ADR 0284 change le point 9 : à la première chasse et à la
première attaque, plus de « Marche 1 » ni de « Tout » à toucher. L'ADR 0288 change l'ordre des trois rôles
devant les troupes. L'ADR 0289 change l'ouverture des coffres du départ et la fenêtre de fin.

## Contexte

Sur 101 comptes ouverts, 82 n'ont fait aucune action. Le propriétaire, le 01/01/2027, mot pour mot :

> « Les gens ne comprennent pas ce qu'ils font. On doit guider le joueur. On va placer le héros après
> le centrosome déjà et après avoir guidé les joueurs à créer leurs première troupes. »
>
> « le joueur ne peut que cliquer sur ce que l'on veut qu'il clic, la cellule rouge se met à bouger
> plus fort quand le joueur ne clic pas là où on veut qu'il clic. »
>
> « le message de la petite cellule qui nous indique qu'elle va nous aider à construire notre ville et les
> prémisses d'une armée afin de survivre dans ce monde des profondeurs terriblement hostile »

Puis, après l'essai sur son téléphone, le même jour :

> « Le tuto montre la case mais il faut appuyer sur continuer... »
>
> « On ne doit plus lire essence : ... Non le héros est déjà débloqué, on devrait lire, grâce à ces
> essences vous allez pouvoir renforcer votre héros avec des étoiles supplémentaires »
>
> « Le tuto dis toujours la même phrase qu'après l'opening des 10 premiers coffres. Or là c'est faux »
>
> « Je n'aime pas avoir ça en plein milieu de l'écran sans rien pouvoir faire. Propose une lecture à passer
> qui donne une astuce pendant la marche »

Et le 30/12/2026 : « le choix des gènes est un poil trop tôt et "force" le choix de deux gènes ».

## Décision

1. **Un seul chemin**, du premier bâtiment au premier coffre de quête, étape par étape
   (`packages/client/src/game/guideSteps.ts`). Une étape montre une chose et dit une phrase.
2. **L'étape se lit dans la partie**, pas dans un compteur : recharger reprend au bon endroit. L'appareil
   ne retient que « guide en cours » et les phrases déjà vues (`o27.guide.v1`).
3. **Le verrou** (`guideLock.ts`) : seul l'élément montré répond, au doigt comme au clavier. Ailleurs, la
   petite cellule et l'élément montré remuent plus fort ; sans animation, ils restent
   penchés, sans bouger. Rien ne grossit (G-52). L'élément montré revient toujours à l'écran,
   au-dessus de la barre des onglets.
4. **Jamais enfermé** : élément absent ou éteint pendant dix secondes, ou huit touchers à côté : le
   verrou s'ouvre et un bouton « Continuer sans guide » paraît. Qui touche ce qui est montré ne voit pas ce
   bouton : après trois touchers sans effet et dix secondes, tout répond, sans proposer de partir ; le bouton
   ne vient qu'après six touchers et trente secondes, quand l'élément est vraiment mort. Ces durées sont
   de vraies secondes, même quand le jeu est accéléré. Le son se coupe dans la bande du guide, et le
   geste de retour répond toujours ; « Ma partie » est cachée pendant la bande (ADR 0283).
   « Non merci », à l'arrivée, libère tout.
   Une fenêtre à refermer montre sa croix, pas le fond caché derrière elle. Une fenêtre qui passe devant tout
   (session perdue, sanction, partie gardée, lien, adresse) met le guide en pause. Au clavier, Tab va de la fiche
   ouverte aux boutons du guide, puis y revient : seconde exception à F-12 (`docs/regles/interface.md`).
5. **La table de déblocage reste la seule source** : production (0), améliorer (1), troupes (2), carte (3),
   héros, chasse, quêtes, gènes (4), rivaux (5). Le palier 5 s'ouvre à la première chasse gagnée, sans
   attendre le jour 2. Les paliers 6 et suivants ne changent pas.
6. **Les gènes attendent la fin du guide**, et se prennent un par un : un seul coûte la moitié.
7. **Ce qu'une étape demande est toujours payable.** Les récompenses des premiers tutos deviennent le prix de
   l'étape suivante, et la réserve de base passe de 80 à 160 ATP : arrivé après le jour 10, sans guide, un
   joueur ne pouvait pas mettre de côté les 120 ATP des lipides et restait coincé.
8. **Les trajets du guide durent 20 à 24 secondes**, une seule fois : la récolte et la chasse au palier du débutant,
   la première attaque contre un Spécimen à tout palier, car le guide va jusqu'au bout même né tard dans la
   saison. La première attaque contre un Spécimen ne retire pas son bouclier au débutant.
9. **Après les coffres, la marche 1** (ajouté le 01/01/2027, ADR 0280) : l'étape « march » remplace l'annonce du héros.
   On ouvre la marche 1, on y voit son héros et ses 4 tueuses, on enregistre. À la première chasse
   et à la première attaque, on la choisit puis on touche « Tout » : son héros reste, les dix tueuses partent. Sans héros d'attaque, la phrase dit qui garde la cellule. Sans cellule fille à la
   maison, l'étape est sautée.
10. **Ce qui est montré est ce qui fait avancer.** La petite cellule et le cadre vont sur le bouton à toucher, même
    quand il est dans la bulle du guide. Ce dont on parle (une ligne de rapport, un héros du bilan) est
    éclairé, sans cadre ; le toucher fait avancer aussi.
11. **Une phrase dit l'état réel.** À chaque coffre, elle suit le héros : essences qui manquent, débloqué, déjà à
    vous, étoile possible (essences et ambre), double. Le bilan parle de ce lot : au premier, le héros le plus
    proche ; ensuite, un héros débloqué, sinon un héros renforcé, sinon le plus proche. Il nomme
    toujours un héros de la liste. Avant, la phrase cherchait parmi tous les héros, pas parmi ceux du lot.
12. **Pendant un trajet, une astuce**, en bas, jamais au milieu : deux lignes, le temps de retour, « Lire une autre » et
    « Passer ». Les astuces (`packages/data/src/guide-tips.ts`) ne parlent que de ce qui est ouvert, et
    aucune ne revient ; quand il n'y en a plus, « Lire une autre » disparaît. La carte remonte si la bulle
    cachait la cellule du joueur. Au retour, le guide reprend seul, deux secondes au moins après le
    début d'une lecture.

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
- Tant que la carte n'est pas ouverte, « Finir » vaut aussi pour les naissances de cellules filles, dès le palier 2, et
  seulement si l'heure suffit à toutes les finir (choix de Claude). `boostBirth` compte ces emplois, à part des chantiers (C-17).
- Le Noyau au niveau 2 demande 2 organites au lieu de 3, ceux que le guide vient de faire bâtir : en demander un
  troisième ajoutait une construction que la phrase du guide n'explique pas.
- Les empreintes figées de `births.test.ts` changent, événements compris, pour trois raisons voulues : la réserve de
  base à 160 ATP (les pillages emportent un peu plus), la première tâche « ouvrir des coffres » de qui n'a pas ouvert
  les siens (un autre tirage, donc un autre coffre de tâche), et le palier 5 sans attente du jour 2. Ces
  trois réglages remis comme avant, les 108 empreintes redonnent exactement celles de `main`.
- Les robots suivent le même chemin (`packages/bots/src/first-steps.ts`).
- Trois cibles des robots changent de sens, leurs chiffres restent : « palier 1 en 15 secondes » devient
  « premier chantier en 15 secondes » ; « 1 à 3 minutes » pour les gènes se compte avec un robot qui attend, comme
  le joueur guidé, la fin de sa première attaque (73 secondes mesurées) ; les dix coffres se comptent en 5 minutes,
  comme la carte.
- La mesure (C-17) reprend les compteurs des tutos : chaque chapitre fini ou quitté dit où l'on s'arrête.
