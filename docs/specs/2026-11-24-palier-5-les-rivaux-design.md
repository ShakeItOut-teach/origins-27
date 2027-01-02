# Palier 5 — Les rivaux : conception

Date : 2026-11-24 · État : **décidé par l'agent en l'absence du propriétaire — à relire et corriger**

> **Changé en partie par les ADR 0279 et 0284 (01/01/2027).** Le point 1 et le choix 6
> sont réécrits : les rivaux s'ouvrent à la première chasse gagnée, sans attendre le jour 2 de la saison.

Le propriétaire a demandé d'avancer seul pendant la nuit. Chaque choix ci-dessous est donc
une proposition déjà construite, pas une décision validée. Tout est réglable.

## L'idée

Au palier 5, le joueur découvre qu'il n'est pas seul dans la goutte. Il a des **voisins**. Il
peut les espionner, les attaquer pour leur prendre des ressources, et il peut être attaqué.

## Le choix le plus important : des rivaux simulés

Les voisins du palier 5 sont des **organismes simulés**, pas d'autres joueurs.

- Pourquoi : le serveur compte aujourd'hui un ou deux vrais joueurs. La conception d'origine
  prévoit que des organismes simulés complètent le serveur jusqu'à 500.
- Ce que ça permet : tout se calcule dans la partie du joueur. Aucun risque qu'un joueur en
  abîme un autre, aucune triche entre joueurs possible.
- Ce que ça ne fait pas : **un vrai joueur ne peut pas encore attaquer un autre vrai joueur.**
  C'est un chantier à part côté serveur (deux parties modifiées d'un seul coup, protections
  contre l'acharnement), à cadrer avec le propriétaire.

Chaque rival a un nom, une couleur, un point faible et une force qui **grandit avec les jours
de la saison** : un voisin facile le jour 2 ne l'est plus le jour 10.

## Ce que le joueur vit

1. Sa première chasse est gagnée, quel que soit le jour de la saison (ADR 0279). Une note :
   **« Vous n'êtes pas seul dans la goutte. »** Un troisième onglet apparaît : **Les rivaux**.
2. Il y voit six voisins. De chacun il connaît le nom et la distance ; le reste est flou.
3. **Espionner** (1 point d'énergie) révèle pendant deux heures la garde exacte du rival, son
   point faible et ce qu'il y a à prendre.
4. **Attaquer** : il choisit son groupe, comme pour une chasse. Le groupe part, arrive, se bat.
   Le joueur présent peut **toucher** pour aider ses cellules.
5. Victoire : le groupe rentre avec du sucre, des briques et quelques protéines.
6. Lui aussi est attaqué, de temps en temps. Ses cellules restées à la maison et sa **Paroi**
   (nouvel organite) le défendent. Après une attaque subie, il est **protégé** quelques heures.

## Règles

### Les voisins

- Six par joueur : les organismes des places voisines dans la spirale de la goutte.
- Garde, butin et force d'attaque suivent le jour de saison, avec un tempérament propre à
  chacun (certains plus forts, d'autres plus riches).
- Un rival pillé se **referme** six heures : on ne peut pas s'acharner sur le même.

### Espionner

- Coûte 1 point d'énergie, effet immédiat, valable deux heures.
- Sans espionnage, la fiche montre une fourchette (« garde : entre 10 et 20 ») et l'attaque
  reste possible, à l'aveugle.

### Attaquer

- Même mécanique que la chasse : groupe choisi, trajet, combat, retour. 1 point d'énergie (ADR 0272), 0 pour
  la première attaque de la saison (ADR 0241).
- Les chances se calculent comme à la chasse ; la cellule du bon type compte double.
- **Toucher pendant le combat ajoute 15 points de chance. Il ne rend pas la victoire certaine**
  (c'est la différence avec la chasse, annoncée lors du palier 4).
- Le butin dépend du nombre de **survivantes** : chacune porte une charge limitée.
- Une attaque prend une des **trois places** que se partagent récoltes, chasses et attaques, jamais
  deux vers la même cible (ADR 0161). Les cellules parties ne servent à rien d'autre d'ici leur retour.

### Être attaqué

- Un nouveau venu au palier 5 est **protégé 12 heures**.
- Ensuite, une attaque arrive toutes les 5 à 11 heures environ. Le voisin qui vient est tiré
  au sort, pondéré par son caractère (ADR 0073) : le pillard vient souvent, le paisible presque
  jamais, l'opportuniste quand le joueur a sorti ses troupes, le défensif riposte. Le tirage ne
  choisit que l'attaquant : l'issue se joue force contre force.
- Défense = cellules filles à la maison + niveaux de la Paroi.
- Attaque repoussée : rien de perdu. Attaque subie : 20 % du sucre et des briques, et une
  partie des cellules à la maison. Les protéines ne sont jamais volées.
- Après une attaque subie, **protection de 8 heures**.
- Le bilan du retour raconte les attaques, et la carte de chaque combat s'ouvre d'elle-même
  (ADR 0094 ; avant, le résumé « Pendant votre absence »).

### La Paroi

Sixième organite, palier 5. Chaque niveau ajoute de la défense. C'est la réponse du joueur qui
ne veut pas garder toutes ses cellules à la maison.

### Quêtes

Trois quêtes s'ajoutent à la liste : espionner un rival (ordinaire), gagner une attaque, et
gagner plusieurs attaques (défis, donc gros coffre) — ce que le propriétaire avait demandé.

## Choix faits sans le propriétaire, à contester

1. Rivaux simulés plutôt que vrais joueurs (voir plus haut).
2. Toucher = +15 points en attaque, pas la certitude.
3. Les protéines ne se volent pas (ni dans un sens ni dans l'autre pour le joueur attaqué).
4. Attaquer ne fait pas tomber sa propre protection.
5. Les rivaux sont une **liste**, pas des points sur la goutte : celle-ci porte déjà neuf boutons.
6. Le palier 5 s'ouvre à la première chasse gagnée, sans date, comme écrit dans la table de déblocage (ADR 0279).

## Hors de ce palier

Vrais joueurs contre vrais joueurs, classement, ligues, gazette, alliances, vengeance,
messages entre joueurs.

## Révision du 24 novembre 2026 (décisions du propriétaire)

Ces règles remplacent celles du dessus quand elles se contredisent.

- **Butin** : le vainqueur repart avec tout ce que ses survivantes peuvent porter. Le sucre et
  les briques d'abord ; les protéines en dernier, et jamais plus de 20 % de celles de la victime.
  La même règle vaut quand le joueur est attaqué. Depuis l'ADR 0124 (16/12/2026), l'attaquant ne
  charge que ce que sa réserve peut garder : la charge que le sucre et les briques ne prennent pas
  part aux protéines.
- **Protections** : 12 heures à l'arrivée, 1 heure après une attaque subie. **Attaquer fait
  tomber toute protection.**
- **Mode absent** : 3 jours de protection, à la demande. Attaquer y met fin. Il ne peut être
  repris qu'un jour après sa fin prévue.
- **Le toucher** : une bulle de protéines s'échappe du combat. Il faut l'attraper avant qu'elle
  sorte de l'écran (moins de 2 secondes, deux bulles par combat). Elle ajoute 15 points de chance.
- **Force des rivaux** : elle grandit deux fois moins vite, pour qu'un joueur qui fait naître
  des cellules reste capable de piller jusqu'à la fin de la saison.
- **Prévenir l'attaqué** : la carte du combat s'ouvre d'elle-même, à l'écran ou au retour, et le
  bilan du retour le compte (ADR 0094 ; avant, une note à l'écran et une ligne dans le résumé
  d'absence). Les notifications sur le téléphone : ADR 0083.
- **Bouclier de nuit** : 8 h 30 par jour depuis l'ADR 0240, le 27/12/2026 (8 heures à l'origine,
  7 h 30 depuis l'ADR 0080, le 08/12/2026), à l'heure que le joueur choisit. Personne ne
  l'attaque pendant ces heures. S'il attaque pendant sa nuit, il perd la nuit en cours ; les
  suivantes reviennent. L'heure ne peut être changée qu'une fois par 24 heures, et la changer
  ne rend pas la nuit perdue (ADR 0240).
- **Nouveau joueur** : personne ne l'attaque avant son palier 6. S'il attaque lui-même, il
  perd cette protection pour de bon. Les 12 heures de protection à l'arrivée disparaissent :
  cette règle les remplace. Le palier 6 n'existe pas encore : d'ici là, seul un joueur qui a
  attaqué peut être attaqué.
