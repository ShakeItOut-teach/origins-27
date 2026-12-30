# ADR 0197 — Le Spliceosome transforme les cellules filles

Date : 2026-12-25 · État : les règles sont **décidées par le propriétaire** ; ce qui est sous « Choix de Claude, à confirmer » est
une proposition de notre part. Branche `spliceosome`, partie de `jonctions-retirees`. Sauvegarde : version 42. Pas de migration
de la base.
Change en partie l'ADR 0201 (le niveau 4 des cellules filles et la sortie des eaux demandent un organite de plus). Suit
l'ADR 0082 (la minute d'« Annuler »), l'ADR 0096 (la file de cinq lots), l'ADR 0196 (la page du Centrosome) et l'ADR 0200 (aucun
jour attendu).

Changé en partie par l'ADR 0236 (29/12/2026) : le contrôle « rarement la tête du classement » quitte le monde du test pour le milieu des huit mondes, 9 jours sur 19 au plus.

**Les quatre contrôles restés rouges sont verts** depuis quatre réglages : voir « Équilibre ». Aucun seuil n'a bougé.

## Contexte

Les anciennes cellules filles perdent leur intérêt quand un niveau plus fort s'ouvre. Le propriétaire veut les faire monter, dans
un bâtiment qui prend la place des Jonctions. Ses réponses du 25/12/2026, mot pour mot :

> « 31 non c'est trop long si on est actif on est sans possibilité de monter nos troupes / 32 oui / 33 oui on a pas un bâtiment
> inutile qui mène à l'océan ou qui existe déjà dans notre barre du bas ? / 34 non il faudra au joueur annuler le lvl up et
> sortir les troupes. / 35 oui ! »

> « 37. Remplacer les Jonctions par le Spliceosome ? Oui mais qui arrive au bon moment. / 38. Moitié du prix rendue après la
> première minute ? Oui »

> « Pas besoin d'expliquer cela avec une phrase. Les joueurs le découvriront s'ils annulent dans ce bâtiment et c'est comme ça »

> « ne bloquons pas le jour 5 mais bien seulement par les ressources nécessaires et le temps. Donc dès que les T2 sont
> recherchées le bâtiment s'ouvre possiblement à construire »

> « vers le supérieur. Seulement +1. On peut y proposer un bouton "lvl max" et lui compte toutes les évolutions […] Ex T1 à T3 =
> prix T2 + prix T3 et temps additionnés aussi (3x leur temps) »

La question 34 demandait si les troupes en attente pouvaient partir et défendre pendant leur transformation : c'est non.

## Décision

1. **Le Spliceosome se bâtit dès que la première recherche de cellules filles est finie.** Ni jour, ni palier de plus. Avant, il
   n'existe nulle part et ses ordres sont refusés. Ses prix et ses durées sont ceux du Réticulum.
2. **Il remplace les Jonctions** : la recherche du niveau 4 le demande au niveau 12, et la sortie des eaux au niveau 20. Le Noyau le
   demande à ses rangs impairs, comme elles, dès qu'il est ouvert.
3. **Une transformation monte d'un niveau, ou jusqu'au plus haut niveau recherché.** Le prix et le temps de chaque étape
   s'additionnent. Chaque étape coûte 10 % de moins que la naissance de la cellule visée, et dure trois fois plus longtemps à niveau
   de bâtiment égal. L'ancienne cellule est perdue. Chaque niveau du bâtiment accélère, comme le Centrosome.
4. **Sa file est à lui** : un lot en cours et cinq en attente, en même temps que les naissances.
5. **Les cellules envoyées sont enfermées.** Elles ne partent pas et ne défendent pas.
6. **« Annuler » est possible tout du long.** La première minute, tout revient. Ensuite les cellules pas encore transformées
   ressortent, avec la moitié de leur prix. Aucune phrase ne l'explique.

**Choix de Claude, à confirmer :**

7. **Les enfermées mangent, comptent dans la puissance et au tournoi**, comme avant leur envoi. Sinon, s'enfermer ferait baisser
   sa puissance, donc la taille de ses adversaires, et supprimerait l'entretien.
8. **Un espion ne les voit pas** : il compte ce qui défend.
9. **Un lot sort par petits groupes**, vingt au plus : une par une jusqu'à vingt cellules, cinq par cinq pour cent. Le temps total
   ne change pas. Sans cela, un lot de milliers de cellules ferait un calcul par cellule au retour d'une longue absence (B-22).
10. **La famine prend d'abord les cellules libres**, puis les enfermées du dernier lot, avec la moitié de leur prix rendue.
11. **« Annuler » retire le dernier lot** ; plusieurs appuis vident la file. La minute est propre à chaque lot. Elle se ferme si une
    attaque ou une frappe du Léviathan est tombée depuis l'envoi : sinon on s'abriterait gratuitement.
12. **Un niveau de bâtiment gagné en route** sert dès le groupe suivant.
13. **Deux lots pareils ne se regroupent pas** : chacun garde son prix et sa minute.

## L'abri avant une attaque

Enfermer ses troupes les met à l'abri. C'est permis, et ça se paie :

- passé la première minute, les ressortir coûte entre 1,03 et 1,86 fois ce que coûterait de faire renaître les mêmes cellules. S'abriter
  puis annuler revient donc toujours plus cher que de les perdre ; un essai le tient pour les quinze passages ;
- la base reste sans elles : l'attaquant gagne plus facilement et pille ;
- qui voulait de toute façon transformer ses troupes les abrite, lui, sans rien payer de plus. Une fermeture de cet abri-là
  demanderait de les laisser mourir enfermées, ce que le propriétaire n'a pas demandé.

## Ce qui a été fait

- `core` : `advance` faisait avancer les naissances d'un bond. Il fait maintenant avancer les deux files d'un seul bond
  (`growth.ts`) : une transformation au milieu d'un lot de naissances ne coupe plus ce bond. L'essai `budget.test.ts` compte les
  tours : moins de 500 pour 27 jours d'absence, quelle que soit la taille des lots.
- Une transformation n'est pas une naissance : elle ne compte ni pour les quêtes ni pour les évolutions qui comptent les naissances.
- `transformTroop {troop, into, count}` : schéma strict, rejoué sans effet, essayé par le serveur, deux ordres en même temps compris.
- « Annuler » réemploie l'ordre `undoStart`, avec la cible `splicing`.
- `SAVE_VERSION` 42 : `splicing` vide et un Spliceosome au niveau 0. Les parties en version 36, 40 et 41 s'ouvrent et gardent tout.
- Un site resté ouvert pendant la mise en ligne (C-16) ne sait pas lire la version 42 : il s'arrête et propose de recharger (R-06),
  comme pour la version 41.
- L'organite est sur la cellule, à gauche du Centrosome, et s'améliore comme les autres. Son écran est décrit plus bas.
- Sa gravure (`organites/organite-spliceosome.webp`, 192 px, 14 Ko) remplace la provisoire : des lobes de protéines autour d'une
  ouverture, traversée par un brin qui ressort en boucle. Encre, hachures, pointillé et lavis rosé sont ceux des onze autres.
- Le cercle de la cellule d'une saison fermée a une place de plus : il part plus près du bas et grandit d'un centième, pour qu'aucune
  étiquette de niveau ne touche un autre médaillon sur une planche de 320 px, soit un écran de 360 px. Sur un écran de 320 px, la planche
  n'en fait que 284 : les médaillons de cet écran y passent de 48 à 40 px (`ClosedSeason.css`), sauf le Noyau. Ce sont des images.

## L'écran

**Dessin et écran validés par le propriétaire le 26/12/2026.** La question : « le dessin du Spliceosome (la boule à pétales traversée
par un brin) et son écran te plaisent-ils ? » Sa réponse, mot pour mot : « Oui ça me va ». Elle vaut pour le dessin et l'écran,
pas pour les autres choix « à confirmer » de cet ADR.

La planche acceptée est la proposition 1, « la grande troupe », comme au Centrosome. La page réemploie ses morceaux : la rangée des
rôles et des niveaux (`ArmyPicker`), le curseur, le prix et le bouton du bas (`useTray`, `TrayParts`), la file (`LotQueue`), l'aide
(`HelpPage`). Elle est chargée à la demande, à part de celle du Centrosome.

- **La scène** : la cellule fille de départ, petite, une flèche au trait, celle qu'elle devient, en grand. Leur niveau sous leur
  nom, puis l'attaque et la défense avant et après, en vert quand elles montent.
- **Les rangées** ne montrent que ce qui peut monter, et ne comptent que les cellules libres. Une rangée d'un seul niveau ne
  s'affiche pas.
- **« Lvl max »** est à la place du « +1 » du Centrosome. Éteint, on monte d'un niveau ; choisi, on vise le plus haut niveau
  recherché. Il n'existe pas tant qu'un seul pas est possible. Aucun bouton n'ajoute une cellule à la fois.
- **Le nombre proposé** est tout ce qui est libre, sans dépasser 90 % des réserves. Au clavier, on peut aller jusqu'à tout le payable.
- **Le prix, l'entretien en plus et la durée** sont ceux du lot entier. Un prix à virgule s'affiche arrondi au-dessus.
- **Un refus prend la place du curseur et montre le chemin** : ce qui manque et où le trouver ; « Toutes se transforment déjà », vers
  la file, qui s'ouvre et prend le focus (le chemin disparaît quand on la voit déjà) ; « Aucune à la maison », vers le Centrosome ; « Toutes sont en route » ou « Toutes sont en route ou se transforment », vers la carte ; la file pleine,
  sous « Annuler ».
- **« Annuler » marque juste son mot**, toujours là tant qu'un lot existe. Ni la page ni son « ? » ne parlent de la moitié rendue. Deux
  touchers en moins de 0,4 s n'annulent qu'un lot.
- **Les enfermées se voient** avec le pictogramme du Spliceosome et leur nombre. Le nombre d'avant ne compte alors jamais
  les enfermées, au Centrosome non plus. On les voit : au Spliceosome (la scène et le niveau), au Centrosome (la troupe, son
  niveau, le total derrière le « ? ») et dans la fiche d'envoi. Si toutes le sont, l'envoi dit quand la première est prête ; si les
  autres sont en route, il dit le plus tôt des deux. « Refaire » dit de même les deux attentes quand il faut les deux. Une seule
  fonction du moteur répond pour ces trois écrans (`cellsMissing`). Le cadenas n'est pas repris : il veut déjà dire « niveau
  fermé » (G-04).

**Choix de Claude, à confirmer :**

14. **« Transformer » dans la page du Centrosome**, sous la troupe choisie quand elle peut monter, ouvre le Spliceosome sur elle. Il ne
    se montre que si l'écran a la place : pas sur un téléphone de 320 px, où rien ne doit bouger.
15. **La page s'ouvre toujours sur « un niveau »**, jamais sur « Lvl max », qui coûte plus cher.
16. **La dernière cellule fille transformée** se retrouve choisie à la prochaine ouverture, s'il en reste de libres.
17. **La ligne de la file commence par le lot qu'« Annuler » retire**, comme au Centrosome.
18. **Dans cette ligne, un nombre ne se coupe jamais**, aux deux bâtiments. Le premier lot est toujours entier, en format court au-delà
    de dix mille (« 98,7k »). Les suivants se montrent entiers ou pas du tout, et « … » dit à part qu'il en reste. Si la place manque
    encore, c'est la durée qui disparaît : la file dépliée la donne.

## Équilibre

Quarante saisons de robots, huit mondes par rythme, médiane (de la plus tôt à la plus tard).

| Rythme               | Tout au rang 20, avec Jonctions | Sans Jonctions | Avec le Spliceosome | Sortie des eaux |
| -------------------- | ------------------------------- | -------------- | ------------------- | --------------- |
| Dix visites par jour | 23 (22 à 24)                    | 21,5 (20 à 22) | 22 (21 à 24)        | 23 (22 à 25)    |
| Grand pilleur        | 23 (21 à 24)                    | 20,5 (19 à 22) | 22 (21 à 23)        | 23 (23 à 24)    |
| Quatre visites       | 22 (22 à 23)                    | 20,5 (20 à 21) | 23 (21 à 23)        | 24 (23 à 24)    |
| Deux visites         | 22,5 (22 à 23)                  | 21,5 (21 à 22) | 23,5 (23 à 24)      | 25 (24 à 25)    |
| Ne pille jamais      | après la fin (25 au mieux)      | 24 (21 à 27)   | 27 (23 au mieux)    | après la fin    |

Seize contrôles étaient rouges au départ. **Il en restait quatre avant les quatre réglages plus bas, et aucun seuil n'a été touché** :

| Contrôle                                                 | Voulu     | Mesuré                 |
| -------------------------------------------------------- | --------- | ---------------------- |
| Monde 77 : le présent a tout au rang 20                  | jour 22   | jour 21                |
| Qui ne pille jamais a tout au rang 20, au plus tôt       | jour 25   | jour 23, dans 2 mondes |
| Part du héros dans la force d'une unité, chez le présent | 5 %       | 4,79 %                 |
| Tournoi : le présent bat les organismes simulés          | 60 à 90 % | 100 %                  |

Les deux premiers viennent de ce que transformer rend un joueur plus fort. Bâti et jamais utilisé, le bâtiment donne 23,5, 23, 22,
23,5 et 27, mais laisse sept contrôles rouges. Vingt-quatre mondes au lieu de huit disent la même chose : le présent finit au jour 21
dans trois mondes sur vingt-quatre, qui ne pille jamais avant le jour 25 dans quatre. Les deux derniers se comparent à une force
que les joueurs dépassent maintenant.

Quatre réglages ont été essayés : le prix entier au lieu de 90 %, quatre fois plus long au lieu de trois, un bâtiment moins
rapide, un bâtiment 25 % plus cher. Aucun ne rend tout vert ; les dates bougent d'un jour, dans le bruit des mondes.

### Les quatre réglages qui les ont rendus verts

**La cause des deux dates : les protéines, pas un organite.** Transformer en prend une part que les recherches prenaient. Chez le présent,
183 niveaux de recherche au jour 20 au lieu de 196 ; chez qui ne pille jamais, 178 au lieu de 187. Le sucre et les briques que ces
recherches auraient coûtés vont aux bâtiments, qui finissent plus tôt. Les trois mondes rouges sont ceux qui ont le moins de recherches au
jour 21 : 177 chez le présent du monde 77, 175 et 170 chez qui ne pille jamais dans les mondes 22 et 55.

**La cause des deux autres :** l'armée des joueurs a grandi, et ce à quoi on la compare n'a pas suivi. L'unité du héros est arrêtée par
son plafond, 40 % de l'unité APEX, qui ne dépend que des bâtiments. L'armée des organismes simulés était faite de Chasseuses, les
cellules filles du premier jour. Le contrôle du tournoi n'était vert que dans son monde à lui : bâti et jamais utilisé, le Spliceosome
laissait déjà le présent en battre plus de 90 % dans sept des huit autres.

**Décidés par le propriétaire.** Il a répondu le 25/12/2026, mot pour mot, aux deux questions que ces réglages posaient :

> « Oui c'est bon pour les deux 67 et 68 »

La question 67 demandait si ces quatre réglages lui convenaient. La 68, si un joueur très actif peut rester premier du classement plus
de trois jours en fin de saison, à ajuster après les premières vraies parties : c'est oui.

- **Un prédateur donne 20 % de protéines de plus** : 72, 210 et 528, au lieu de 60, 175 et 440. Un nouveau besoin de protéines demande des
  protéines en plus. Rien ne coûte plus cher, rien n'attend. L'ADR 0161 avait fait pareil pour les trois sorties.
- **L'unité du héros au tournoi vaut au plus la moitié de l'unité APEX**, au lieu de 40 % (ADR 0173). Le plafond de 25 % de l'armée ne
  bouge pas, et le plus haut mesuré est 17,9 %. Le combat pendant la saison ne change pas.
- **Les organismes simulés du tournoi ont des Euryptérides**, les cellules filles de niveau 5 que les joueurs ont à la fin, au lieu de
  Chasseuses. Leur garde compte autant qu'avant (400 %).
- **Les armées simulées du classement grandissent de 20 % de plus en fin de saison** : la hausse commence après le jour 17, monte peu à
  peu dès le jour 18 et atteint 20 % au jour 21 (`ranking.median.troops` : 16 800, 18 000 et 19 200 aux jours 21, 25 et 27, au lieu
  de 14 000, 15 000 et 16 000). Avec les protéines en plus, un cinquième contrôle devenait rouge :
  dans le monde du test, le présent était premier du classement quatre jours au lieu de trois au plus. L'ADR 0145 avait relevé la même
  courbe pour la même raison. Elle ne sert qu'au classement et à ce qui en vient (ligues, concours, bannières, et la crise du jour 19 : un joueur
  dépassé y perd un peu moins de production), jamais à un combat.

Huit mondes, médiane (de la plus tôt à la plus tard), avec les quatre réglages. « 28 » : pas avant la fin.

| Rythme               | Tout au rang 20, avant | après          | Sortie des eaux, avant | après          | Puissance finale, avant | après   |
| -------------------- | ---------------------- | -------------- | ---------------------- | -------------- | ----------------------- | ------- |
| Dix visites par jour | 22 (21 à 24)           | 23 (22 à 24)   | 23 (22 à 25)           | 24,5 (23 à 25) | 205 269                 | 208 876 |
| Grand pilleur        | 22 (21 à 23)           | 23 (21 à 24)   | 23 (23 à 24)           | 24 (22 à 25)   | 255 456                 | 254 262 |
| Quatre visites       | 23 (21 à 23)           | 23 (22 à 23)   | 24 (23 à 24)           | 24 (23 à 25)   | 162 687                 | 160 224 |
| Ne pille jamais      | 27 (23 à 28)           | 27,5 (25 à 28) | 28 (24 à 28)           | 28 (27 à 28)   | 150 591                 | 152 971 |

« Deux visites » n'a pas été rejoué après les quatre réglages. Sa dernière mesure, juste avant : 23,5, et sortie des eaux au jour 25.

| Contrôle                                       | Voulu            | Avant                  | Après                 |
| ---------------------------------------------- | ---------------- | ---------------------- | --------------------- |
| Monde 77 : le présent a tout au rang 20        | jour 22 au moins | jour 21                | jour 23               |
| Qui ne pille jamais, au plus tôt               | jour 25          | jour 23, dans 2 mondes | jour 25, dans 1 monde |
| Unité du héros, chez le présent                | 5 % au moins     | 4,79 % (4,33 à 5,04)   | 5,82 % (5,30 à 6,27)  |
| Présent premier du classement, monde du test   | 3 jours au plus  | 2 jours                | aucun jour            |
| Simulés battus par le présent, monde du test   | 60 à 90 %        | 100 %                  | 71 %                  |
| Simulés battus par le présent, les huit mondes | 60 à 90 %        | 100 % (96 à 100)       | 79 % (63 à 88)        |

**Quarante autres mondes, jamais regardés pour choisir ces nombres** (mondes hors de la borne ; les deux colonnes du milieu sont sans
le quatrième réglage) :

| Borne                                          | Avant | Protéines +10 % | +20 % | Les quatre réglages |
| ---------------------------------------------- | ----: | --------------: | ----: | ------------------: |
| Présent fini avant le jour 22                  |     6 |               0 |     0 |                   0 |
| Présent fini après le jour 24                  |     0 |               0 |     1 |                   0 |
| Grand pilleur sorti des eaux avant le 23       |     6 |               2 |     0 |                   0 |
| Quatre visites, fini après le jour 23          |     6 |               5 |     8 |                   8 |
| Qui ne pille jamais, fini avant le jour 25     |     6 |               3 |     2 |                   1 |
| Total                                          |    24 |              10 |    11 |                   9 |
| Date moyenne du présent (« Garde le jour 23 ») |  22,1 |            22,6 |  23,1 |                23,1 |

À +10 % de protéines, trois contrôles des neuf mondes restent rouges. À +20 %, un seul, celui du classement, que le quatrième réglage
rend vert.

**Ce qui reste fragile :**

- le joueur aux quatre visites finit au jour 23, sa borne, dans sept mondes sur huit. Dans d'autres mondes, un sur cinq passe au jour 24 ;
- qui ne pille jamais n'a pas tout au rang 20 avant la fin dans 16 mondes sur 40, contre 12 avant. Avec les Jonctions, c'était un
  monde sur deux ;
- le contrôle « rarement la tête du classement » ne regarde que le monde du test. Ailleurs, le présent est encore premier plus de trois
  jours dans 21 mondes sur 40, contre 30 avant ces réglages. Le propriétaire l'accepte (question 68) ; à revoir après les premières
  vraies parties.

Le contrôle des simulés se fait maintenant aussi sur les huit mondes (`packages/bots/mondes/equilibre.test.ts`), aux mêmes seuils : un
seul monde avait trompé.

## Mesure (C-17)

À chaque envoi réussi : `spliceNext` ou `spliceFar` (un niveau, ou plusieurs d'un coup), et `spliceCells` ou `spliceFarCells`, le nombre
de cellules. Le compteur s'arrête à 1 000 cellules par envoi ; la limite habituelle de 100 aurait caché les gros lots. Cela dira si le
bâtiment sert, et si « Lvl max » vaut sa place.

À l'écran, six gestes de plus : `spliceTroop` (une cellule fille choisie), `spliceTopOn` (« Lvl max » choisi), `splicesOpen` (la file
dépliée, par sa ligne ou par « Voir la file »), `spliceUndo` (un lot annulé, à part des autres « Annuler »), `spliceFromNursery` (le chemin depuis le Centrosome) et
`foldHelpSpliceosome` (le « ? »).

## Comment jouent les robots

Le robot bâtit le Spliceosome dès qu'il s'ouvre, comme les autres organites. Il transforme quand ses réserves paieraient plus de
naissances que sa nourriture n'en permet : la plus vieille troupe d'abord, vers le plus haut niveau, sans dépasser ce qui sera prêt à
sa prochaine visite. Il garde ses Porteuses, qui portent le butin. Un joueur ferait pareil : une troupe plus forte pour presque la même
nourriture. Cette règle était écrite avant la première mesure.

## Écarté

- **Laisser les cellules en attente défendre** : refusé par le propriétaire (question 34).
- **Dire à l'écran que la moitié du prix revient** : il ne le veut pas.
- **Changer un seuil ou une date pour finir au vert** : c'est une décision du propriétaire.
- **Faire transformer moins les robots** : ils mesureraient un jeu que personne ne joue.

## Trouvé en route, pas corrigé ici

Une file d'un million de naissances, réserves vides, coûte 78 107 tours au retour de 27 jours d'absence : la famine se calcule
naissance par naissance. C'était déjà vrai sans le Spliceosome (B-22). À reprendre à part.
