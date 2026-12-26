# ADR 0093 — Les décisions du propriétaire : l'entretien déjà réduit

Date : 2026-12-11 · État : acceptée (réponses du propriétaire du 10/12 et du 11/12/2026)

Remplacé en partie par l'ADR 0141 (19/12/2026) : dans la version B, le chiffre de Sobriété (−2 %
par niveau).

## Contexte

Chaque cellule fille mange du sucre : c'est l'entretien, qui limite la taille d'une armée.
Plusieurs choses le réduisent : le Noyau (−2 % par niveau au-delà du premier), la Dormance
(−15 %), Sobriété (`frugal`, −3 % par niveau), l'entretien partagé de l'alliance (−3 % par
niveau) et la Colonie (−2 %). Jusqu'ici, ces pourcentages s'additionnaient
(`modifierPercent`, `packages/core/src/stats.ts`), jusqu'au plancher de −75 %.

Deux mesures des robots (journal d'équilibrage, entrées du 10/12 et du 11/12/2026) ont montré ce
que fait l'addition : chaque point se retire du prix de départ, pas de l'entretien déjà réduit.
Plus la pile approche du plancher, plus un même point pèse lourd ; une fois le plancher passé
(vers le jour 15 chez les robots), un point de plus ne fait plus rien. Le chiffre d'une réduction
ne disait donc pas ce qu'elle faisait : Sobriété pesait de +60 à +74 % de puissance aux jours 13
à 17, loin devant les onze autres évolutions, et les −2 % de la Colonie n'ajoutaient plus rien.

Trois corrections ont été proposées au propriétaire le 10/12 : Sobriété à −2 % par niveau, à
−1 % par niveau, ou une règle où chaque réduction d'entretien se retire de l'entretien déjà
réduit. Il a répondu, mot pour mot :

> « Règle, mesurée d'abord »

La règle a été mesurée (journal, entrée du 11/12). Trois choix lui ont alors été présentés : la
règle seule ; la version A (la règle, et l'entretien de base de 15 à 10) ; la version B (la
règle, l'entretien de base de 15 à 9, et Sobriété de −3 à −2 % par niveau). Il a répondu, mot pour
mot :

> « La B »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui : les choix et leur description ont été écrits pour lui.

## Décision

1. **La règle.** Pour l'entretien seulement, les réductions se multiplient au lieu de
   s'additionner : entretien payé = entretien de base × Π(1 − rᵢ). Chaque source compte pour
   une seule réduction, en un bloc : le Noyau, la Dormance, Sobriété (tous ses niveaux), l'alliance,
   la Colonie, et toute autre source d'entretien (lignée, compagnon, pouvoir militaire, organite,
   mutation) qui viendrait à exister. Le pourcentage combiné est arrondi au point le plus proche,
   calculé en entiers, facteurs rangés : l'ordre des sources ne change rien, et une réduction seule
   donne le même chiffre qu'avec l'addition (`compoundPercent`, `packages/core/src/stats.ts`).
2. **Le plancher de −75 % reste**, appliqué après, comme un filet : aucun robot ne l'atteint plus.
3. **L'entretien de base passe de 15 à 9** millièmes de sucre par seconde et par part
   (`BALANCE.troopUpkeep.milliPerSecond`).
4. **Sobriété passe de −3 % à −2 %** par niveau (`BALANCE.evolutions.frugal.percentPerLevel`).
5. **Les autres statistiques gardent l'addition**, plancher compris : les durées de chantier,
   de naissance et de trajet, les coûts, les pertes. Elles passent aussi le plancher chez les
   robots (journal, 11/12) : c'est un autre sujet, signalé, pas tranché ici.
6. **Les sauvegardes ne changent pas.** La règle ne touche que le calcul : ni champ ni version
   de sauvegarde. Une partie en cours se relit sans rien perdre, et la règle s'applique au
   calcul suivant.
7. **Le schéma de `BALANCE` refuse une évolution qui, à son plus haut niveau, retirerait 100 %
   ou plus** d'une statistique : avec des réductions qui se multiplient, une seule qui retirerait
   tout rendrait les autres sans effet.

## Ce qui se voit

- Le joueur ne voit pas de nouvel écran. L'entretien affiché dans le Centrosome (sucre mangé
  par seconde) vient du moteur (`upkeepRate`) : il montre l'entretien multiplié. Le pourcentage
  d'une source (sur la fiche de Sobriété, sur celle de la Colonie, le bonus du Noyau) est celui
  de la source seule, et il dit maintenant ce qu'elle fait. Aucun écran
  n'additionnait les réductions d'entretien de son côté.
- La fiche de Sobriété montre −2 % par niveau au lieu de −3 % : le chiffre vient de `BALANCE`.
- Ce que mange une cellule fille change dès la visite suivante, sans rien retirer : nettement
  moins en début de saison (−40 % au jour 1), un peu plus (+3 à +13 %) aux jours 13 à 17 pour un
  joueur déjà très réduit, à peu près autant ensuite. Appliquée en pleine saison, la version B ne
  fait mourir de faim aucune cellule chez les robots (journal, entrée de livraison du 11/12).

## La mesure (C-17)

Aucun ordre nouveau, aucun champ nouveau : la règle change un calcul. Ce qui la suit en ligne :

- déjà là : les ordres comptés par type dans `usage_ordres` (dont `research`) ;
- proposé, pas construit : compter l'évolution exprimée (`research:<évolution>`, comme
  `choosePath:<branche>`), pour voir si Sobriété reste un choix parmi d'autres chez les vrais
  joueurs. C'est déjà une suite du plan (RJ-03, « Suites », à `backend-senior`), qui demande son
  test serveur.

## Conséquences

- Le chiffre d'une réduction d'entretien dit ce qu'elle fait, à tout moment de la saison.
- Mesuré par les robots dans le code livré (journal, entrée de livraison du 11/12, graines 0 à 8, 0
  à 26 pour les branches) : Sobriété pèse de +16 à +26 % de puissance (au lieu de +60 à +74 % aux
  jours 13 à 17), au niveau d'Enzymes au jour 21 (de −3 à +7 points) ; la Colonie et la Coque
  restent à 3,9 points au plus, les branches de la perception à 4,2 ; la puissance reste proche
  d'aujourd'hui à partir du jour 13 (−4 à −13 % aux jours 13 à 17, +1 à +13 % à la fermeture) ;
  aucune cellule ne meurt de faim au passage.
- **La cible de moins de 6 points entre branches sans risque n'est pas tenue pour le souffle**,
  comme déjà avec l'addition (14,5 points au jour 27 du « dix », 10,4 au jour 21 du récolteur ;
  journal, 10/12), et un peu plus souvent : 6,5 à 6,6 points au jour 4, le jour du choix (5,1 avec
  l'addition), où la Chimiosynthèse profite des armées plus grandes du début ; 8,3 et 8,8 aux jours
  24 et 27 du « dix » ; 6,2 au jour 27 de l'agressif ; 16,1 au jour 21 du récolteur, la
  Fermentation seule, un pic encore inexpliqué (suite à comprendre, plan, RJ-09).
- Le début de la saison change : l'entretien de base baisse dès le jour 1, quand rien d'autre ne
  le réduit. Les armées des jours 1 à 4 grossissent de deux tiers (+67 %), la puissance d'un tiers
  (+31 à +38 %), et les premières chasses sont plus faciles.
- Une règle de moins à expliquer : une réduction de 8 %, c'est 8 % de moins que sans elle.
