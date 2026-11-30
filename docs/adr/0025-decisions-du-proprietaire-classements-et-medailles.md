# ADR 0025 — Les décisions du propriétaire : classements, médailles, après la saison

Date : 2026-11-30 · État : acceptée (messages du propriétaire du 30/11/2026)

## Contexte

L'ADR 0024 a gardé les réponses du propriétaire sur la fermeture et le podium de fin de saison
(tâche R-139). Le même jour, on lui a résumé comment ses réponses avaient été lues, avec la
liste de ce qu'elles ne disaient pas encore. Il a alors envoyé trois messages :

- un message de lui-même, sans question posée (décisions 1 à 3) ;
- deux réponses, chacune à une ligne de cette liste qu'il a citée (décisions 4 et 5).

Cet ADR garde ces messages mot pour mot, puis ce qu'ils décident et ce qu'ils laissent ouvert.
Ce qui n'est pas entre guillemets n'est pas de lui. Une lecture est une façon de comprendre
ses mots : elle reste à lui faire confirmer.

## Le premier message

« donc classement du server + un classement saison. Le joueur se voit attribuer une médaille
d'honneur avec en récompense un skin de cellule gold qui se voit sur la map et sur sa cellule.
argent pour le second, bronze pour le troisième. »

## Décisions

1. **Deux classements.** « classement du server + un classement saison » : il y a deux
   classements, et non un seul.
   - Ce que le message ne dit pas : ce qui sépare les deux, ni quand ils se montrent (pendant
     la saison, à la fin, ou les deux).
   - Plus tôt, il a écrit « le podium est celui de la saison, de tout le server » (ADR 0024,
     décision 4) et « on peut dire tous les mois un nouveau server lance une saison » (ADR
     0024, décision 6). Lecture possible : dans ces deux phrases, « server » et « saison »
     désignent la même chose. Deux lectures du nouveau message sont alors possibles, aucune
     n'est retenue : le classement du monde où joue le joueur (500 places, ADR 0022) et celui
     de toute la saison ; ou le classement de la saison et un classement qui dure d'une saison
     à l'autre. La première rejoint un point que l'ADR 0022 laisse ouvert (un classement de
     toute la saison en plus de celui du monde : voir « Encore ouvert — les mondes » dans le
     plan).
2. **Une médaille d'honneur.** « Le joueur se voit attribuer une médaille d'honneur ».
   - Lecture, à confirmer : « Le joueur » est le premier du classement. Le deuxième et le
     troisième reçoivent quelque chose en « argent » et en « bronze » (« argent pour le
     second, bronze pour le troisième »).
   - Ce que le message ne dit pas : ce que reçoivent le deuxième et le troisième (une
     médaille, une apparence, ou les deux) ; la couleur de la médaille du premier.
3. **Une apparence dorée de la cellule.** La récompense de la médaille est « un skin de
   cellule gold qui se voit sur la map et sur sa cellule ».
   - Ce que le message ne dit pas : qui la voit ; combien de temps elle reste (la saison
     suivante, ou toujours) ; si elle se voit dans les autres mondes et les saisons suivantes.

## Le deuxième message

Ligne citée : « ce qui se passe quand la semaine d'ouverture est finie ; »

Réponse : « Il peut y avoir un récap des temps forts de la saison, des plus gros tops et
destructions ou anéantissements et ça passe en boucle sur la map. rien de plus »

4. **Quand la semaine d'ouverture est finie** (point laissé ouvert par l'ADR 0024, décision 3).
   - Première réponse, à confirmer (« Il peut y avoir ») : une fois la semaine finie, un
     récapitulatif des temps forts de la saison (les plus gros « tops », les destructions, les
     anéantissements) passe en boucle sur une carte.
   - Lecture, à confirmer : « rien de plus » veut dire que le joueur n'y peut plus rien faire
     d'autre, et la discussion d'alliance, ouverte pendant la semaine, se ferme.
   - Ce que la réponse ne dit pas : sur quelle carte passe le récapitulatif (celle de la saison
     finie, ou celle que le joueur voit ensuite, dans la nouvelle saison) ; ce que sont les
     « tops » ; combien de temps le récapitulatif reste visible.

## Le troisième message

Ligne citée : « si le joueur d'une saison finie est amené de lui-même sur la nouvelle »

Réponse : « Un lien d'inscription est directement proposé aux joueurs pour la deuxième saison,
possibilité de jouer entre amis et donc se regrouper après avoir rejoint une alliance dans une
même zone. Il y a déjà dans les fonctions la possibilité de se téléporter quand on rentre dans
une alliance ? auprès du chef par exemple »

5. **Le passage à la saison suivante.**
   - Un lien d'inscription à la saison suivante est proposé directement aux joueurs. Lecture,
     à confirmer : le joueur n'y est pas amené de lui-même, il s'inscrit par ce lien.
   - Il veut qu'on puisse jouer entre amis : se regrouper « dans une même zone » après avoir
     rejoint une alliance.
   - Sa dernière phrase est une question, pas une décision. Réponse faite par la session qui
     tient le plan, après lecture du code : non. Le jeu d'aujourd'hui ne déplace pas un joueur
     qui entre dans une alliance. Le seul déplacement est la remontée d'une zone vers la
     surface (`migrate`, `packages/core/src/apply.ts`), payante et définitive. L'ancien jeu
     (branche `archive/brouillon-v1`) avait « Migrer ici », vers une case choisie à portée du
     flagelle, payante ; rien non plus pour rejoindre une alliance.
   - Ce que la réponse ne dit pas : quand le lien est proposé (pendant la semaine d'ouverture,
     après) ; ce que « zone » veut dire ici (une des zones de profondeur du jeu, ou un coin de
     la carte) ; comment les amis se regroupent (un déplacement auprès du chef, comme il le
     propose, ou autre chose) ; si des amis peuvent choisir d'être dans le même monde (point
     que l'ADR 0022 laisse ouvert : changer de monde pour rejoindre un ami).

## Ce qui reste à préciser pour R-139

C'est la liste à jour, qui remplace celle de l'ADR 0024 ; le plan y renvoie. La spécification de
R-139 la fera trancher par le propriétaire.

À lui faire confirmer :

- la fermeture au minuit qui clôt le jour 27 (lecture de « après le jour 27 », ADR 0024) ;
- les choix que le podium montre (lecture de sa réponse sur « choix réalisés », ADR 0024) ;
- le rythme d'une saison par mois (« on peut dire », ADR 0024) ;
- que « Le joueur » de la médaille est le premier, et ce que reçoivent le deuxième et le
  troisième (décision 2) ;
- le récapitulatif en boucle (« Il peut y avoir ») et la lecture de « rien de plus »
  (décision 4) ;
- que le joueur rejoint la saison suivante par le lien d'inscription (décision 5).

À lui faire préciser :

- le jour où commence une saison (ADR 0024) ;
- ce qui sépare le « classement du server » du « classement saison », et quand ils se montrent
  (décision 1) ;
- quel classement donne les médailles : l'un, l'autre ou les deux ;
- si les alliances et les apex, qu'il voulait sur le podium (ADR 0023), reçoivent aussi des
  médailles ;
- ce que reçoivent le deuxième et le troisième : une médaille, une apparence, ou les deux ;
- qui voit l'apparence dorée, combien de temps elle reste, et si elle se voit dans les autres
  mondes et les saisons suivantes (décision 3) ;
- ce qui classe les joueurs (la spécification le propose, avec `equilibrage`) ;
- sur quelle carte passe le récapitulatif, ce que sont les « tops », et combien de temps il
  reste visible (décision 4) ;
- quand le lien d'inscription est proposé, et comment des amis se regroupent dans la nouvelle
  saison (décision 5).

## Ce qu'on risque

- Si une médaille et une apparence durent au-delà de la saison, elles sont au joueur : elles
  doivent suivre sa partie quand il relie son compte à un e-mail (R-106 : tout ce qui est au
  joueur suit) et survivre à l'effacement des tables de saison 30 jours après la fin (ADR 0020,
  R-12).
- L'apparence dorée ne doit pas cacher la cellule ni ses niveaux (règle F-14), et suit la charte
  d'identité (`docs/identite`, ADR 0014).
- Précaution du projet, à confirmer avec le propriétaire : un « skin » est une apparence ; il ne
  donne aucune force.
- Regrouper des amis déplace des joueurs sur la carte : c'est une mécanique nouvelle, à
  concevoir avec `equilibrage` pour qu'elle ne serve pas à fuir une attaque ou à s'entasser.

## Ce que cela change dans le dépôt

- Le plan : les décisions et la tâche R-139.
- Une mise à jour en tête de l'ADR 0024.
- Aucune règle de `docs/regles` ne change, et aucun code.
