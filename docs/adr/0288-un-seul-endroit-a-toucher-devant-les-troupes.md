# ADR 0288 — Devant les troupes, un seul endroit à toucher

Date : 2027-01-02 · État : acceptée (le propriétaire a demandé l'essai qui a trouvé le blocage) ; ce
qui n'est pas entre guillemets est de Claude, et reste à lui confirmer.
Change en partie l'ADR 0279 (l'ordre des trois rôles) et l'ADR 0283 (leurs phrases). L'ADR 0289 étend son point 2 à toutes les phrases du guide.

## Contexte

Le propriétaire, le 02/01/2027 : « Fais tester à 100 agents différents dans une boucle notre
tutoriel, j'aimerais qu'ils fassent sans avoir rien lu du jeu et qu'ils doivent trouver quoi faire ».
Sur les 13 premières parties propres, 8 se sont arrêtées au même écran : la fiche des troupes, toute
neuve. La phrase disait « La tueuse attaque. », ce qui n'est pas une action ; le cadre entourait
« Attaque », déjà choisi, donc rien ne montrait qu'il fallait y toucher ; et le bouton blanc
« Naître », le plus visible, ne répondait pas.

L'ordre d'avant était le sien. Le propriétaire, le 01/01/2027, mot pour mot :

> « Le centrosome aparaît, il fait cliquer sur la cellule fille attaquante : message : Tueuse,
> Puis fait cliquer sur la cellule fille défense : message : protectrice et enfin fait cliquer sur la cellule porteuse : message : transporte vos ressources pillées.
> Refait cliquer sur attaquante, pré règle à 10 troupes, elles se font très rapidement avec un coup forcé sur "finir" […] »

Son premier toucher, sur l'attaquante, est retiré : la fiche s'ouvre sur cet onglet, déjà choisi, et y toucher ne
change rien à l'écran. La suite garde son ordre. La troisième cellule montrée est la Rapide, pas une porteuse :
aucune cellule de l'onglet « Transport » n'est encore ouverte à ce moment.

## Décision

1. L'ordre des trois rôles devient défense, vitesse, attaque. Chaque toucher change ce qu'on voit, et
   le dernier laisse la cellule qui attaque choisie, prête à naître. Fiche rouverte sur « Attaque » déjà
   choisi : le guide passe tout de suite à la naissance.
2. Chaque phrase commence par l'action et reprend le mot écrit sur l'onglet à toucher : « Touchez
   « Blindage » : la Cuirassée défend. » Avec « Touchez la protectrice », 31 parties sur 130 se
   sont encore arrêtées ici : ce mot n'est écrit nulle part à l'écran, et le joueur refermait la fiche.
3. Le plateau « Naître » est caché pendant ces trois étapes, sans rien décaler. Il revient quand c'est lui
   qu'il faut toucher, et aussi quand le verrou du guide s'ouvre : alors tout répond (ADR 0279, point 4).
   Des trois rôles à la naissance, la file garde 40 px sous elle : les onglets et les niveaux ne bougent pas
   quand le verrou s'ouvre. Aux trois rôles, « Continuer sans guide » s'y pose sans cacher de nombre ; à
   320 px de large, il mord de 9 px sur le bas de la case du niveau. À la naissance, quand le guide montre
   « Finir », il monte au-dessus de ce bouton (ADR 0283, point 5) et passe sur la rangée des niveaux.

## Conséquences

- Le nombre d'étapes ne change pas, et une partie en cours reprend à la première étape pas encore vue.
- Un essai vérifie l'ordre, un autre que chaque phrase dit le geste.
