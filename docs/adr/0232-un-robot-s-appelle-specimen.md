# ADR 0232 — Un robot s'appelle « Spécimen 214 »

Date : 2026-12-27 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce qui est marqué « choix de Claude, à confirmer ».
Branche `robots-specimen`, partie de `nom-signale` (cdb2d5ee). Suite des ADR 0015, 0193, 0228, 0229 et 0230.

Change en partie l'ADR 0015 (le nom d'un organisme simulé, l'étiquette « humain »), l'ADR 0193 (la fiche d'un joueur) et l'ADR 0228 (les noms du jeu qu'un joueur ne peut pas prendre).
Change la charte : `docs/identite/charte.md` (G-57), `docs/identite/charte-ecrans.md` (le nom d'un robot et la phrase de sa fiche).

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement. Aucun contrôle retiré ni assoupli, aucune dépendance, aucune migration. Aucun format de sauvegarde changé.

## Ce que le propriétaire a décidé

Le 27/12/2026 : « On peut enlever le rectangle (humain) et mettre simplement des noms qui spécifient que c'est un robot, bot ou autre ». Devant trois choix,
« Spécimen 214 », « Bot 214 » et « Bot Velum », il a répondu : « Spécimen 214 ».

Ce qui lui a été annoncé avec ce choix : le rectangle disparaît partout ; chaque organisme simulé porte ce nom partout où il se lit ; sa fiche dit « Cellule du jeu, pas un joueur » ;
aucun joueur ne peut choisir un nom qui lui ressemble ; un joueur sans nom choisi garde son nom d'espèce.

## Décisions

Toutes sont des **choix de Claude, à confirmer**.

1. **Le numéro est celui de la place, plus un** : de 1 à 500, le même dans tous les océans, toute la saison. Deux robots d'un océan n'ont jamais le même. Un joueur qui prend la place
   d'un robot y met son nom ; s'il la quitte, le même Spécimen revient.
2. **Un voisin de la goutte**, avant l'océan, n'a pas de place : son numéro vient de sa case, à partir de 511, après toutes les places de l'océan. Il n'est donc jamais celui d'un autre.
   Il n'est montré qu'au joueur dont c'est la goutte, et à ceux qui partagent cette case.
3. **Une place d'invité (501 à 510) n'a pas de robot**, donc pas de Spécimen : vide, elle n'a pas de nom, comme avant.
4. **Le moteur ne dit pas un nom, il dit un numéro** : `{ specimen: 214 }` (`packages/core/src/specimen.ts`). Le client l'écrit dans la langue du joueur (`game/organismName.ts`, textes
   `organism.name`). Un nom affiché sans passer par là ne compile pas : aucun écran ne peut l'oublier (F-07, C-06).
5. **Aucun autre tirage ne bouge.** L'ancien nom consommait trois tirages avant la teinte, la sorte et le tempérament. Ces trois tirages restent, sans rien nommer. `paths.test.ts` compare
   l'empreinte de tous les organismes et voisins de trois océans, sans leur nom, à celle relevée sur cdb2d5ee.
6. **La phrase de la fiche** est en tête, sous le portrait ou sous le titre, depuis le classement comme depuis la carte. Elle dit « joueur », mot que G-34 écarte pour nommer un rival : elle ne
   nomme personne, elle dit ce qu'un robot n'est pas, et ce sont les mots annoncés au propriétaire.
7. **Le nom refusé** : tout nom qui contient « spécimen » ou une forme voisine (chiffres à la place des lettres, lettres doublées, espaces, `rn` pour `m`, « spesimen », « specymen »). La
   réponse est celle des noms du jeu, « Ce nom est celui d'un organisme du jeu », que tout site connaît déjà (C-16). Les anciens noms de trois syllabes ne sont plus réservés : « Line », « Kane » et « Ornella »
   redeviennent libres.
8. **Quatre cercles de cellules filles au lieu de trois** autour d'une cible. « Spécimen 214 » est plus large que « Rax » : sur un téléphone, 6,5 % des cellules d'une grande troupe passaient sous une étiquette,
   contre 3,9 % avant, et le contrôle en permet 5. Le quatrième cercle ne sert que si les trois premiers sont pleins ; il en reste 0,7 %.
9. **La liste des rivaux et la Gazette, sur un petit écran.** « Spécimen 214 » y perdait son numéro, coupé par « … ». Jusqu'à 400 px de large, le nom passe de 23 à 19 px ; sous 375, la garde descend sur la
   ligne de la durée. Le numéro se lit en entier, même devant une garde à cinq chiffres. À la Gazette, « Spécimen 40 » et « 8 » passaient sur deux lignes : jusqu'à 480 px, le score descend sous le nom.

## Ce qui est déjà écrit

- **Rapports, fils, attaque annoncée** : ils gardent l'identifiant de l'adversaire, pas son nom. Les anciens disent donc « Spécimen 214 » tout de suite, à la bonne place. Un rapport
  d'avant l'arrivée d'un joueur nomme encore le robot d'alors.
- **Un joueur combattu puis parti** : sa place est rendue au robot. Le rapport d'un combat entre joueurs dit alors « Un rival », jamais le robot, qui n'y était pas.
- **Tournoi** : la seule ligne qui garde un nom de robot en base. Le client l'ignore et le refait d'après la place ; un tournoi déjà compté se lit donc aussi en Spécimens. Le serveur y écrit
  désormais « Specimen 214 », pour un site resté ouvert.
- **Hall of Fame, fils entre joueurs, discussion** : des joueurs seulement, rien à faire. **Notifications du téléphone** : elles ne nomment personne.
- **Un site resté ouvert** garde les anciens noms et le rectangle jusqu'à son rechargement ; rien ne casse, le serveur ne lui envoie rien de nouveau.
- **Un joueur qui porterait déjà un tel nom** : choisir un nom est en ligne depuis le 27/12/2026, et la base n'a pas été lue. S'il y en a un, il le garde jusqu'à son prochain changement ; il peut être signalé
  et retiré (ADR 0230).

## Ce que le rectangle disait encore

- **Un vrai joueur** : tout nom qui n'est pas un Spécimen. Un mot, pas une couleur (G-57).
- **Les règles d'un combat entre joueurs** : la fiche garde sa ligne (« Une espèce humaine : le combat se joue à l'arrivée… »), « Défense » au lieu de « Garde », et chaque refus sa raison.
- **« Espèces humaines »** reste dans les phrases qui comptent ou décrivent les joueurs (classement, banc, clôture, combat, légende de la carte). Seul le tuto de l'océan change :
  il annonçait le badge.

## Conséquences

- **Poids** : le premier chargement passe de 364,1 à 364,5 Ko de code, et de 19,6 à 19,5 Ko de styles.
- **Mesure** (C-17) : l'ouverture d'une fiche et le refus d'un nom du jeu se comptaient déjà.
- **Ce qui n'est pas vu comme une imitation** : « Robot 12 », « Bot 214 », « Spec 12 », un mot étranger qui veut dire la même chose. Le signalement prend le relais.
