# ADR 0163 — Les décisions du propriétaire : le Centrosome, l'armée d'abord

Date : 2026-12-23 · État : acceptée (demandes du propriétaire des 21 et 22/12/2026) ; ce qui est
marqué « Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie l'ADR 0087 (points 2 et 3), l'ADR 0096 (la place de la file), l'ADR 0103 (point 1),
l'ADR 0107 (point 4) et l'ADR 0131 (points 1 à 5). Le reste de ces décisions tient : l'écran entier,
des signes plutôt que des mots, l'entretien annoncé avant de faire naître, la file.

## Contexte

Le Centrosome s'ouvrait sur les cellules filles du niveau 1, puis toutes les autres, une ligne
chacune : des zéros, puis des cadenas. À 375 × 667, trois lignes et demie tenaient sur l'écran. Pour
en faire naître trente, il fallait toucher « +10 » trois fois.

Ses mots gardés, les 22 et 23/12/2026 :

> « Le premier chantier sera le centrosome qu'on avait travaillé »

> « Pense a lancer le centrosome aussi »

Le détail de sa demande du 21/12/2026 n'a pas été gardé mot pour mot. Il a été noté le jour même par
la session qui l'a reçu, et le voici tel que noté : ce sont ses choix, pas ses phrases.

1. À l'ouverture, d'abord son armée : les troupes déjà créées, en résumé efficace, pas les cadenas
   d'abord ; les dernières débloquées ou les plus puissantes en tête.
2. Saisir le nombre voulu, avec le clavier à chiffres du téléphone qui s'ouvre directement.
3. Le jeu retient la dernière troupe créée et y revient à la prochaine ouverture.
4. Garder « +1 » ; supprimer « +10 » et « +100 », remplacés par le nombre saisi.
5. Les anciennes troupes qu'on ne produit plus sont cachées ; un toucher pour les retrouver et en
   refaire.

Sa demande parle aussi d'un nouveau bâtiment qui améliore les troupes : c'est un autre chantier, et
rien à l'écran ne l'annonce.

## Décision

1. **L'armée en cases** (`ui/TroopTiles.tsx`, `ui/TroopTile.tsx`, à la place de `ui/TroopLine.tsx`) :
   la silhouette, combien on en a en grand, l'attaque et la défense. Celles qu'on a passent devant,
   du plus haut niveau au plus bas, la plus forte attaque d'abord à niveau égal (`armyView`,
   `game/army.ts`). Aucun zéro n'est écrit.
2. **Un nombre à taper** (`ui/TroopCount.tsx`) : un champ à chiffres, « +1 », et « Max » qui dit
   combien et remplit le champ. Toucher une case choisit la cellule fille, place le curseur dans le
   champ et sélectionne le nombre : le clavier s'ouvre et le premier chiffre tapé remplace le « 1 ».
3. **La dernière cellule fille qu'on a fait naître est retenue** sur l'appareil
   (`game/birthMemory.ts`, clé `o27.derniere-naissance.v1`) et choisie à l'ouverture. Une valeur
   absente, abîmée ou inconnue ne retient rien. Elle s'oublie avec l'arrivée et les onglets vus quand
   la partie change (`forgetArrival`).
4. **Les anciennes sont rangées sous un bouton** (`ui/ArmyFolds.tsx`) qui dit combien on en a et de
   quels niveaux. Un toucher les montre, un autre les range ; elles se choisissent comme les autres.
5. **Les niveaux fermés aussi** : leur cadenas et leurs niveaux tiennent en un bouton. Touché, il
   montre ce que l'ADR 0131 montrait : les silhouettes grises et ce qui manque.

## Lecture de Claude (proposition, pas de lui)

- **Ce qui est « ancien »** : une cellule fille d'un niveau plus bas que le plus haut niveau qu'on
  possède, ou pas possédée et d'un niveau plus bas que le dernier ouvert. Jamais celle qu'on vient de
  faire naître, ni celles qui naissent : tant qu'on en produit, elle reste devant.
- **Le rangement se fait à l'ouverture**, et la cellule choisie aussi. Écran ouvert, une naissance ou
  une mort change les chiffres, jamais la place des cases ni la cellule de la barre. Une ancienne
  qu'on refait naître passe devant à l'ouverture suivante.
- **Le temps de naître et le prix quittent la case** pour la barre, où ils sont ceux du nombre écrit
  (un, s'il n'y en a pas).
  Il avait demandé de les garder sur chaque ligne (ADR 0131). Nous les avons déplacés pour que l'armée
  tienne en un coup d'œil ; s'il les veut sur chaque case, elle prend une ligne de plus.
- **« +1 » ajoute une cellule au nombre écrit** ; il ne lance rien seul.
- **« Max » reste** : il n'en a pas demandé le retrait. Il donne d'un toucher le plus grand nombre qui
  laisse une réserve, et au moins une dès qu'une est payable. On peut écrire davantage, jusqu'à ce que
  les réserves permettent. Il n'est montré que s'il donne au moins une cellule ; sinon, c'est le nombre
  écrit qui dit ce qui manque. Cela change « et au moins une » de l'ADR 0131.
- **Le clavier s'ouvre au toucher d'une case, pas à l'ouverture de l'écran.** Un téléphone n'ouvre
  son clavier que dans un geste du joueur, et ouvert d'office il cacherait l'armée, qu'il veut voir
  d'abord. Après une naissance, il se ferme.
- **La barre monte au-dessus du clavier** (`game/useKeyboardRoom.ts`, `game/keyboardRoom.ts`), qui
  sinon la couvrirait : le nombre, le prix et le bouton restent visibles. Si la naissance est
  impossible, ce qui manque prend la place du prix et de l'entretien ; le chemin pour le trouver attend
  la fermeture du clavier. Si elle affamerait, l'avertissement se lit avant le bouton et prend la place
  de l'entretien, que l'ADR 0103 (point 1) montrait toujours. Clavier fermé, tout se lit.
- **Entrée lance la naissance, et rien d'autre.** Elle n'améliore plus le Centrosome déjà bâti, sauf
  si le focus est sur ce bouton.
- **Un nombre collé se lit** (`game/birthCount.ts`) : « 1 200 » vaut 1200, « 12,5 » vaut 12. Vide ou
  zéro, « Naître » s'éteint et la barre dit d'écrire un nombre. Au-delà de ce qu'on peut payer, elle
  dit ce qui manque et où le trouver ; au-delà de ce que la réserve peut contenir, elle mène à la
  Vacuole (G-13, G-38).
- **La famine n'est annoncée que si la naissance est possible** : un ordre refusé n'affame personne.
- **La file se lit sous les cases**, une ligne par lot, et la case dit aussitôt « +21 ».
- **Le rôle d'une cellule fille** (la porteuse, par exemple) se lit dans le « ? », plus dans la barre.
  La proie qu'elle frappe plus fort y reste écrite en mots, comme il l'a demandé (ADR 0096, point 5).

## Mesure (C-17)

- `birthTyped` : une naissance lancée avec un nombre écrit ; `birthLotMax` compte toujours « Max ».
- `oldTroops` : les anciennes montrées ; `closedTroops` : les niveaux fermés montrés.
- `birthLast` : une naissance lancée sur la cellule fille retenue, sans avoir touché de case.
- `birthLotTen` et `birthLotHundred` ne sont plus envoyés. Ils restent dans la liste : un site resté
  ouvert peut encore les envoyer, et leurs totaux passés se lisent toujours (C-16).

La liste des gestes vit dans `packages/data/src/gestures.ts`, lue par le serveur : aucune migration.

## Conséquences

- L'essentiel tient sans défiler à 375 × 667 : l'armée, le nombre, le prix et le bouton. Avec une
  file, une famine annoncée ou plus de six cases, les deux boutons du bas demandent de défiler.
- Le moteur, les ordres, les prix et la sauvegarde ne changent pas.
- L'ouverture du clavier est essayée dans un navigateur d'ordinateur qui imite un téléphone, avec un
  clavier simulé. Elle reste à vérifier sur un iPhone et un Android réels.
