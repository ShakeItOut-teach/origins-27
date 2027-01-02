# Palier 4 — Troupes et chasse : conception

Date : 2026-11-23 · État : **validé par le propriétaire**

> **Mise à jour du 29/11/2026 (ADR 0018), appliquée le 07/12/2026 (tâche R-27).** La décision 3
> ci-dessous est remplacée : une chasse ne se décide plus par un tirage, mais par la force et les
> choix du joueur, comme un combat. Les parties « Ce que le joueur vit » et « L'issue » décrivent
> la règle d'aujourd'hui ; « Trois points discutés » garde l'histoire de l'ancienne.
>
> **Mise à jour du 15/12/2026 (ADR 0112).** Les protéines ne paient plus de mutation : les gènes
> se prennent dans une grille, en sucre, deux par ligne, aux paliers 2, 8 et 11
> (`docs/specs/2026-12-15-genes-en-grille-design.md`). Le point 6 de « Ce que le joueur vit »,
> la « nouvelle mutation » payée en protéines, la ligne « Mutation suivante » des chiffres et la
> cible « deuxième mutation le premier jour » ne valent plus.

> **Changé en partie par les ADR 0279 et 0284 (01/01/2027).** Les premiers gènes s'ouvrent au palier
> 4, et non plus au palier 2 ; les troupes, au palier 2 ; la première chasse gagnée ouvre les rivaux tout de suite, sans
> attendre le jour 2 ; le palier 4 demande une récolte revenue.

Au palier 3, le joueur choisit où envoyer un filament. Au palier 4, il prend son premier
**risque** : lever des cellules filles et les envoyer chasser. C'est aussi le premier pas vers
les combats entre joueurs du palier 5.

## Décisions du propriétaire

| #   | Question           | Décision                                                                                                                         |
| --- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Périmètre          | Troupes et chasse seulement. Coffres et quêtes du jour : étape suivante, à part                                                  |
| 2   | Troupes            | Trois types dès le départ                                                                                                        |
| 3   | Issue d'une chasse | Un petit combat à jouer si on le souhaite ; sinon, une chance de victoire avec du hasard. Si on touche, la victoire est certaine |
| 4   | Butin              | Une ressource nouvelle, qu'on n'obtient qu'en chassant                                                                           |

## Ce que le joueur vit

1. Sa cinquième expédition rentre. Une note : **« Votre cellule apprend à se diviser. »**
   Un nouvel emplacement apparaît sur la cellule : la **Pouponnière**.
2. Dans la Pouponnière, il fait naître des **cellules filles**, de trois sortes.
3. Sur la goutte, des **proies** sont apparues parmi les lieux. Il en touche une : la fiche
   montre la proie, son point faible, et l'issue du combat avec les cellules choisies : victoire
   ou défaite, s'il est là et s'il n'est pas là, avec les deux forces.
4. Il envoie. Le groupe part comme un filament. Quand il atteint la proie, deux possibilités :
   - le joueur est là : la proie se débat quelques secondes, **il la touche, et la force de son
     groupe double** ;
   - il n'est pas là (ou ne touche pas) : son groupe se bat avec sa force seule.
     Dans les deux cas, la plus forte des deux forces l'emporte : rien n'est tiré au sort.
5. Le groupe revient avec des **protéines**, moins les cellules perdues.
6. Les protéines servent à provoquer une **nouvelle mutation** : la chasse est le chemin de
   l'évolution de la créature.

## Règles

### Les trois cellules filles

| Cellule   | Idée        | Forte contre          |
| --------- | ----------- | --------------------- |
| Chasseuse | Frappe fort | les proies molles     |
| Cuirassée | Encaisse    | les proies agressives |
| Rapide    | Rattrape    | les proies fuyantes   |

- Chaque cellule fille coûte du sucre (et un peu de briques) et met une vingtaine de secondes
  à naître. On peut en commander plusieurs : elles naissent à la suite.
- La Pouponnière fixe le nombre maximal de cellules filles (10 au départ, plus à chaque niveau).
- Une cellule du bon type contre la bonne proie **compte double**.

### Les proies

- Trois sortes, une par point faible : **molle**, **agressive**, **fuyante**.
- Elles apparaissent sur la goutte comme les lieux : proches, moyennes, lointaines. Plus c'est
  loin, plus la proie est grosse et plus elle rapporte.
- Comme les lieux, une proie chassée met un moment à revenir _pour vous_.
- Une chasse coûte un demi-point d'énergie, proche ou lointaine (ADR 0272).
- **Trois sorties en même temps**, récoltes, chasses et attaques mélangées librement, jamais deux
  vers la même proie (ADR 0161).

### L'issue

- La **force** du groupe = somme des cellules, celles du bon type comptant double.
- **Qui gagne** : le groupe, s'il est plus fort que la proie ; à égalité, la proie s'échappe.
  Aucun tirage (ADR 0018, règle B-25) : la même chasse finit toujours de la même façon. La fiche
  annonce l'issue avant l'envoi, avec les deux forces.
- **Le petit combat.** Quand le groupe arrive sur la proie, une fenêtre de quelques secondes
  s'ouvre. Si le joueur touche la proie pendant cette fenêtre, la force de son groupe double
  (`BALANCE.hunt.strikeAttackPercent`, 100 %). Sinon, le groupe se bat avec sa force seule.
- **Des instants entiers** (B-20). La fenêtre est au milieu du trajet : une durée impaire en
  millisecondes (avec un héros de mouvement, par exemple) donnait une arrivée en ,5, que la relecture
  refusait, et la partie ne s'ouvrait plus. L'arrivée s'arrondit à la milliseconde d'avant, la
  fin du combat la suit, le retour ne bouge pas ; une attaque suit la même règle. À la
  relecture, seule une demi-milliseconde exacte est réparée, de la même façon, sur l'arrivée et
  la fin du combat d'une chasse ou d'une attaque ; toute autre valeur reste refusée. La version
  de sauvegarde ne monte pas : la forme ne change pas, et un site resté ouvert relit la partie
  réparée.
- La **part du combat** que pèse le groupe (sa force sur la somme des deux) ne décide pas de
  l'issue : elle règle seulement les pertes.
- **Victoire** : protéines selon la taille de la proie, et quelques cellules perdues (d'autant
  moins que le groupe était fort).
- **Défaite** : pas de protéines, et davantage de cellules perdues. Jamais toutes : les
  survivantes rentrent.
- Une chasse peut être rappelée avant d'atteindre la proie, comme une expédition.

### Les protéines

- Troisième ressource, avec son compteur. Elle se garde dans la Réserve comme les autres.
- Elle paie une **nouvelle mutation** : contre un prix en protéines qui monte à chaque fois,
  le joueur reçoit un nouveau choix parmi trois.
- La première chasse gagnée compte pour l'ouverture du palier 5 (rivaux), au jour 2 de la saison.

## Trois points discutés

Point 1 tranché par le propriétaire le 23/11 : **le toucher garantit la victoire à partir d'une
chance sur quatre** ; en dessous, il double les chances. Remplacé le 29/11 par l'ADR 0018 : le
toucher double la force du groupe, et la plus forte l'emporte.

1. **« Si on touche, on est certain » — sans condition ?** Tel quel, une seule cellule fille
   envoyée contre la plus grosse proie gagne à coup sûr, pourvu qu'on soit là pour toucher. Je
   propose une borne : le toucher garantit la victoire **si les chances annoncées sont d'au
   moins 1 sur 4**. En dessous, toucher double les chances mais ne les rend pas certaines.
2. **Triche possible.** Le toucher est envoyé par l'appareil du joueur. Le serveur vérifie qu'il
   arrive bien pendant la fenêtre, une seule fois par chasse, mais un joueur outillé pourrait
   l'automatiser. Contre des proies neutres, le tort est limité. Pour les combats entre joueurs
   (palier 5), je recommande de **ne pas** reprendre la victoire certaine.
3. **Être présent au bon moment.** Une chasse lointaine dure 10 minutes : la fenêtre s'ouvre à
   la cinquième. Le jeu affichera un compte à rebours ; une alerte sur le téléphone viendra
   avec l'installation de l'application (pas dans ce palier).

## Chiffres de départ (à régler par les robots)

| Élément            | Valeur de départ                                               |
| ------------------ | -------------------------------------------------------------- |
| Pouponnière        | 200 sucres, 60 briques, 2 minutes ; 10 cellules, +5 par niveau |
| Chasseuse          | 30 sucres, 20 s                                                |
| Cuirassée          | 20 sucres + 10 briques, 20 s                                   |
| Rapide             | 25 sucres + 5 briques, 20 s                                    |
| Proie proche       | force 6, 5 protéines, 1 minute, 1 énergie                      |
| Proie moyenne      | force 15, 15 protéines, 3 minutes, 2 énergies                  |
| Proie lointaine    | force 35, 40 protéines, 10 minutes, 3 énergies                 |
| Fenêtre du toucher | 8 secondes                                                     |
| Mutation suivante  | 20 protéines, puis 50, puis 100                                |

## Cibles d'équilibrage (deviendront des tests)

- Première chasse envoyée **moins de 5 minutes** après l'ouverture du palier 4.
- Première chasse gagnée dans la **première session** pour un joueur appliqué.
- Deuxième mutation atteignable **le premier jour** pour un joueur qui revient deux ou trois fois.
- Un joueur qui ne touche jamais progresse quand même, environ deux fois moins vite : il doit
  envoyer un groupe deux fois plus fort pour gagner la même chasse.
- Aucune défaite ne ramène un joueur à zéro cellule fille.

## Hors de ce palier

Coffres, quêtes du jour, autres joueurs, alerte sur téléphone, troupes spécialisées
supplémentaires, proies qui se déplacent.
