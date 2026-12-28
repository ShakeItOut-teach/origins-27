# ADR 0124 — Les décisions du propriétaire : le pillage rapporte ce que la réserve peut garder

Date : 2026-12-16 · État : accepté (choix du propriétaire du 16/12/2026). Il modifie la règle du
butin de la révision du 24 novembre 2026 (`docs/specs/2026-11-24-palier-5-les-rivaux-design.md`,
« Butin ») pour l'attaquant : le sucre et les briques d'abord, les protéines en dernier, mais
seulement ce que sa réserve peut garder.

## Contexte

Sa règle (ADR 0108), mot pour mot :

> « le fermier ne gagnera jamais le combattant grace à ses troupes plus boostées par le héros,
> plus fort aussi que celui des autres. »

Depuis les gènes en grille (ADR 0112), elle ne tenait plus. Mesuré par Claude avec les robots
(onze saisons par profil, toutes les paires de saisons au tournoi des APEX, journal d'équilibrage
du 16/12/2026) : le grand pilleur battait le joueur présent dans 85 % des paires avant la grille,
et dans 31 % sur `main` (le récolteur, 36 %).

La cause, trouvée par l'agent `equilibrage` puis revérifiée : un pillage gagné chargeait le sucre
et les briques d'abord et les protéines en dernier, quelle que soit la réserve du pilleur. Dès le
jour 13, le sucre et les briques d'un rival remplissent toute la charge de son armée : il rentre
plein de sucre que sa réserve, pleine, jette, et sans protéines. Il ne paie plus sa recherche de
troupes, son armée finit cinq fois plus petite, il manque l'APEX trois saisons sur onze. Avant la
grille, ses douze gènes le gardaient au-dessus de ce seuil ; avec six, il passe dessous. Le plan de
gènes du robot n'y est pour rien : les autres façons de jouer essayées restent à 51 % au plus.

En lançant ce chantier, il avait écrit, mot pour mot :

> « Je ne comprends pas comment un joueur qui peut gagner des millions de ressources en plus et
> piller les farmers ne serait pas devant eux... Donc oui »

Claude lui a proposé deux corrections ; leur texte est de Claude :

- A : les Harpons portent +100 % de butin au lieu de +30 % (un gène de la ligne 2 qui
  dépasserait ceux de la dernière ligne) ;
- B : un pillage ne rapporte que ce que la réserve peut garder, et les protéines prennent la
  place libre (aucun chiffre ne change, une règle du moteur change).

Il a répondu, mot pour mot :

> « Aller va pour le B et le pillage de la proteine »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Un pillage gagné ne charge que ce que la réserve de l'attaquant peut garder** (B). Le sucre
   et les briques gardent leur ordre et leur partage ; la charge qu'ils ne prennent pas, faute de
   place, part aux protéines. Ce que le groupe ne charge pas reste chez la cible : rien n'est jeté.
2. **Les Harpons restent à +30 %** (A n'est pas retenue).

### Lecture de Claude, pas du propriétaire

- **« B seul. »** Sa réponse nomme B ; « le pillage de la proteine » se lit comme ce que B
  change : un pilleur à la réserve pleine rapporte des protéines.
- **Les duels entre joueurs suivent la même règle** : le butin s'y fixe au combat, avec la place
  de la réserve de l'attaquant à cet instant. Le défenseur garde ce que l'attaquant ne pouvait pas
  ranger ; le plafond de la semaine du défenseur ne change pas.
- **Un joueur attaqué par un organisme simulé** perd comme avant : l'organisme n'a pas de réserve.
- **La place se compte au retour** pour un pillage d'organisme (là où le butin entre dans la
  réserve) : rien n'y est perdu, son `lost` vaut 0. **Pour un duel, elle se compte au combat**,
  où le butin est pris au défenseur ; au retour, ce butin n'est pas rechargé. Si la réserve s'est
  remplie pendant le trajet, ce qu'elle ne garde pas est perdu, et compté dans `lost` : le
  rapport dit « perdu, réserve pleine », comme avant.
- **Aucune sauvegarde ne change** : ni ordre, ni champ, ni version (C-16). Les ordres d'avant se
  relisent tels quels.

## La mesure (journal d'équilibrage, 16/12/2026)

Onze saisons par profil (graines 1 à 10 et celle des tests), toutes les paires au tournoi.
« Avec B » : la règle seule ; « B + Porteuses » : avec le robot pilleur corrigé (ci-dessous).

| Mesure                                  | Avant la grille | `main` (d9a3e581) | Avec B         | B + Porteuses       |
| --------------------------------------- | --------------- | ----------------- | -------------- | ------------------- |
| Pilleur bat le présent                  | 85 % (103/121)  | 31 % (38/121)     | 86 % (104/121) | **100 % (121/121)** |
| Pilleur bat le récolteur                | 100 %           | 36 %              | 91 %           | **100 %**           |
| Même monde, pilleur contre présent      | 10/11           | 4/11              | 10/11          | **11/11**           |
| APEX réel du pilleur                    | 11/11           | 8/11              | 11/11          | **11/11**           |
| Cellules du pilleur, att/déf (médiane)  | 41 371 / 8 155  | 8 795 / 1 883     | 37 997 / 7 265 | 33 139 / 7 643      |
| Part du héros chez le pilleur (médiane) | 16,5 %          | 24,3 %            | 16,8 %         | 17,2 %              |
| Tout au rang 20 : pilleur · présent     | J24 · J26       | J25 · J26         | J24 · J26      | **J24 · J26**       |

Le récolteur et le paisible, qui n'attaquent pas, ne changent pas.

**La règle seule ne suffisait pas dans le monde des tests** : le pilleur y perdait encore contre
le présent et finissait derrière le récolteur au classement (ADR 0080). Cause trouvée par l'agent
`equilibrage`, vérifiée par Claude : le robot faisait porter le butin par ses cellules les plus
chargeuses, les Euryptérides (70 protéines), sans jamais faire naître de Porteuses ; avec B, il
ouvre le rang 5 plus tôt, les Euryptérides deviennent sa sorte la plus nombreuse, et les pertes,
qui frappent la sorte la plus nombreuse, les lui prennent à chaque attaque. Un vrai pilleur
emmène des Porteuses (rang 2), faites pour ça, qui portent bien plus pour le même prix. Le robot
le fait maintenant (règle B-26) : il choisit ses porteurs au meilleur rapport charge sur prix, et
le grand pilleur fait naître les Porteuses qui lui manquent. Aucun chiffre du jeu ne change.

## Mesure d'usage (règle C-17)

Pas de mécanique nouvelle. Ce que la règle change se lit dans ce qui existe : le compteur
`lootTaken` et l'événement `raidReturned` (`gained`, ressource par ressource) disent ce que
chaque pillage rapporte, donc la part des protéines dans le butin ; `lost` dit ce qu'un duel perd
au retour faute de place (pour un pillage d'organisme, il vaut désormais 0).

Ce qu'un pillage d'organisme laisse chez la cible faute de place n'est pas mesuré : un organisme
simulé n'a pas de réserve qui garde ce reste, rien ne disparaît du jeu, et le reste dépend de
l'ordre de chargement plus que d'un choix du joueur. Dans un duel, ce que le défenseur garde se
lit déjà dans son `attackSuffered`.

## Conséquences

- `core` : `reserveRoom` (la place libre d'une réserve) ; `loadLoot` reçoit cette place ; le
  retour d'un pillage et le duel la lui donnent.
- `bots` : les porteurs choisis au meilleur rapport charge sur prix ; le grand pilleur fait naître
  ses Porteuses (`portersMissing`). `tournoi-mondes.test.ts` garde la règle sur quatre mondes et
  toutes leurs paires : le pilleur bat le présent et le récolteur dans au moins 80 % des paires
  (après : 16 et 16 sur 16 ; sur `main` avant : 8 et 8 sur 16). Le test d'un seul monde ne
  l'avait pas vu.
  Depuis l'ADR 0246 (28/12/2026, accord du propriétaire), le duel contre le présent ne se juge plus que là.
- La conception du palier 5 renvoie à cet ADR.
