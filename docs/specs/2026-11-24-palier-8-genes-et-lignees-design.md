# Palier 8 — Gènes, lignées, cellules filles de rang 2 : conception

Date : 2026-11-24 · État : **demandé par le propriétaire** (« le côté mixité des gènes dans
l'évolution pour avoir une attaque plus diversifiée » ; « Oui, palier 8 »), chiffres proposés
par l'agent et à régler en jouant. Repris de l'ancien jeu : les quatre familles de mutations
et la règle « trois gènes d'une même famille ouvrent une lignée ».

> **Remplacée en partie par l'ADR 0112** (`docs/specs/2026-12-15-genes-en-grille-design.md`,
> 15/12/2026) : plus de mutations tirées au sort, une grille de gènes où l'on en prend deux par
> ligne ; les cellules filles de rang 2 ne demandent plus de gènes, seulement leur palier et
> leur rang. Les lignées (trois gènes d'une famille) restent. Les points 3 et 4 de « Ce que le
> joueur vit » et la règle « Mêler ou se spécialiser » ci-dessous ne valent plus. Depuis
> l'ADR 0200 (25/12/2026), les cellules filles de rang 2 sont du palier 4 : « Avant le palier 8 […]
> ni cellule de rang 2 », dans les règles ci-dessous, ne vaut plus pour elles.

## Ce que le joueur vit

1. Après sa première récompense de ligue (jour 5 au plus tôt) : **« Vos gènes dessinent une
   lignée. »**
2. Un bouton **Génome** : les quatre familles, les gènes qu'il possède dans chacune, ce que
   deux gènes ouvrent, ce que trois gènes ouvrent.
3. Quand il mute, chaque mutation proposée affiche sa famille. Six nouvelles mutations entrent
   dans le tirage.
4. Dans le Centrosome, quatre nouvelles cellules filles apparaissent, verrouillées tant que
   les gènes manquent : « Il manque 1 gène : Mobilité ».

## Règles

- **Quatre familles, trois gènes chacune.**

  | Famille     | Gènes                                        |
  | ----------- | -------------------------------------------- |
  | Métabolisme | Métabolisme rapide, Poche digestive, Économe |
  | Prédation   | Voracité, Harpons, Essaimage                 |
  | Mobilité    | Cils vifs, Division rapide, Flagelle         |
  | Résilience  | Paroi épaisse, Plaques de cuirasse, Dormance |

- **Les six nouveaux gènes** (proposés à partir du palier 8) : Voracité (+25 % de protéines à
  la chasse), Harpons (+30 % de butin porté), Essaimage (naissances 25 % plus rapides),
  Flagelle (trajets dans l'océan 20 % plus courts ; depuis l'ADR 0165, pertes au combat −15 %), Plaques de cuirasse (+25 % de défense),
  Dormance (entretien des troupes −15 %). Chacun se voit sur la cellule.
- **Deux gènes d'une famille ouvrent sa cellule fille de rang 2.**

  | Cellule fille (mot simple)        | Famille     | Attaque | Défense | Charge | Forte contre |
  | --------------------------------- | ----------- | ------- | ------- | ------ | ------------ |
  | Dinoflagellé venimeux (Venimeuse) | Prédation   | 4       | 1       | 1      | amibes       |
  | Macrophage (Gardienne)            | Résilience  | 2       | 5       | 1      | Didinium     |
  | Trypanosome (Éclaireuse)          | Mobilité    | 3       | 1       | 2      | euglènes     |
  | Noctiluque (Porteuse)             | Métabolisme | 1       | 2       | 6      | personne     |

  Une cellule de rang 1 vaut 1 partout. Une cellule de rang 2 mange le double, coûte des
  protéines en plus et met trois fois plus de temps à naître. À entretien égal, elle fait
  mieux qu'une cellule de rang 1 dans son rôle : c'est ce qui rend les armées plus puissantes
  sans les rendre plus nombreuses.

- **Trois gènes d'une famille ouvrent sa lignée** : Métabolisme, +20 % de sucre produit
  (donc un cinquième de troupes nourries en plus) ; Prédation, +20 % à l'attaque ; Mobilité,
  trajets dans l'océan encore 25 % plus courts (depuis l'ADR 0165, pertes au combat −10 %) ; Résilience, +30 % de défense.
- **Mêler ou se spécialiser.** Avec douze gènes pour quatre familles, deux gènes partout
  donnent les quatre cellules de rang 2 ; trois gènes dans une famille donnent sa lignée plus
  tôt. Le joueur choisit parmi trois mutations tirées au sort : il oriente, il ne décide pas
  de tout.
- Avant le palier 8, les familles n'existent pas : ni lignée, ni cellule de rang 2, ni
  nouvelles mutations, même pour qui a déjà trois gènes de Métabolisme.

## Limites connues

- Les adversaires sont toujours simulés : leur « sorte » (amibe, Didinium, euglène) tient
  lieu de composition. Les cellules de rang 2 ne se contrent vraiment entre elles que
  lorsque de vrais joueurs s'affronteront.
- Le bonus d'attaque d'une lignée s'applique en affaiblissant l'adversaire au départ du
  groupe : le résultat est le même, mais la fiche montre des chances, pas une force grossie.
- Les rangs 3 à 5 viendront aux paliers 10 à 12.
- Chiffres non joués sur une saison.
