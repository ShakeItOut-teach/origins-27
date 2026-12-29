# ADR 0170 — Le Symbiosome, maison des héros dès le début, et plus de compagnon

Date : 2026-12-23 · État : proposée (branche `sans-compagnon`, partie de `prochaine-version`).
Retire le compagnon et l'apprivoisement : la conception du 24/11/2026
(`docs/specs/2026-11-24-compagnon-design.md`) ne vaut plus. Termine la partie 7 de l'ADR 0135, qui
reportait ce retrait. Remplace en partie : l'ADR 0104 (la ligne du Symbiosome) ; l'ADR 0108 (décision 3) et l'ADR 0073 (décision 8), « le compagnon devient le héros » ; l'ADR 0111, dont le héros au
tournoi est maintenant celui des coffres ; l'ADR 0125 (la page du Symbiosome) ; l'ADR 0161 (sa règle
« un seul apprivoisement », et la force du héros au tournoi). Garde l'ADR 0145 : les héros en place ne
dépassent jamais 25 % de l'armée.

Change deux règles du livre, sans en changer la portée : B-25 dans `docs/regles/backend.md` et F-13
dans `docs/regles/interface.md` ne citent plus l'apprivoisement ni le compagnon, qui n'existent plus.

Remplacé en partie par l'ADR 0173 (23/12/2026) : le Symbiosome ajoute 1 % d'attaque par niveau, et
l'unité du héros au tournoi est une part de l'armée, au plus 40 % de l'unité APEX.
Remplacé en partie par l'ADR 0197 (25/12/2026) : ce plafond passe à
50 % de l'unité APEX.
Précisé par l'ADR 0266 (29/12/2026) : ce plafond dépend de la lignée, et des robots l'atteignent ; l'outil des lignées en tient compte.
Remplacé en partie par l'ADR 0195 (25/12/2026) : au point 2, le bandeau de la page des coffres n'ouvre plus
une fiche ; la page porte la tête du Symbiosome, avec son bouton de niveau.
Complété par l'ADR 0172 (23/12/2026) : le Symbiosome est le seul chemin vers les héros et les coffres.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 23/12/2026, le propriétaire a décidé, mot pour mot :

> « Supprime le héros des onglets. Sors la map de notre cellule, on la laisse dans les onglets du
> bas. On supprime le fait d'apprivoiser la bête et tout ce qui tourne autour, ça n'a plus de sens
> avec nos héros. Ce ne seront que des bêtes à chasser. »

Au conseil de Claude (le Symbiosome accueille les héros dès le début de la partie, et l'améliorer
renforce l'armée à travers le héros), il a répondu :

> « Oui symbiose des le début la maison des heros »

L'onglet Héros et la carte ouverte depuis la cellule viendront dans une autre branche de la même
version : celle-ci n'y touche pas.

## Décision

1. **Une bête ne peut plus qu'être chassée.** Le compagnon, ses formes, ses gènes, ses bonus, sa page,
   son tuto, ses textes et ses icônes disparaissent, avec les ordres `tamePredator`, `shareGene` et
   `releaseCompanion`. Un site resté ouvert qui les envoie encore reçoit un refus ordinaire (400,
   `invalid`) et rien n'est écrit ; il relit la partie et propose de se mettre à jour (C-16).
2. **Le Symbiosome est la maison des héros.** Il naît avec la cellule, au niveau 1, comme le Noyau : il
   n'est ni bâti ni payé, et n'attend aucun palier, comme les héros. On le voit dès que la lame montre les
   organites (palier 1, dix récoltes) : avant, seule la cellule y est dessinée. Le toucher mène aux coffres,
   où son bandeau ouvre sa fiche.
3. **L'améliorer renforce l'armée à travers le héros d'attaque.** Le bonus garde sa valeur : 2 %
   d'attaque par niveau au-delà du premier. Il ne vaut que si un héros est placé à l'attaque, et il
   entre dans la part des héros (`heroPercent`), donc **sous leur plafond de 25 %** (ADR 0145).
4. **Au tournoi, le héros du joueur remplace le compagnon.** C'est le héros d'attaque, sinon celui qui
   garde la cellule. Son unité vient de sa force et du niveau du Symbiosome
   (`TOURNAMENT.hero.perPowerTenth` et `perSymbiosomeLevel`), partagée selon son rôle. Elle vaut au plus
   75 % de l'unité APEX (`maxApexPercent`, nouveau) : le héros reste derrière son maître, comme l'ADR 0161
   le voulait. Ce plafond joue pour les héros très forts ; aucun robot mesuré ne l'atteint.
5. **Au tournoi, le plafond de 25 % compte aussi son unité.** Les deux héros en place, bonus et unité
   ensemble, ne pèsent jamais plus de 25 % de la force de l'armée, sans l'APEX, comme le propriétaire l'a
   dit (ADR 0145 ; `tournament-units.ts`). L'unité entre d'abord ; s'il reste trop, c'est le bonus du
   héros qui mène qui baisse, au tournoi seulement. Sans cela, les bonus étant déjà proches du plafond,
   l'unité faisait dépasser les héros chez tous les robots mesurés.
6. **La sauvegarde passe en version 35.** Un compagnon est retiré. Un apprivoisement en cours devient une
   chasse ordinaire : le groupe rentre, la bête vaincue rapporte ses protéines. Un Symbiosome déjà bâti
   garde son niveau ; une partie qui n'en avait pas reçoit le niveau 1 ; un chantier du premier niveau,
   devenu inutile, est rendu. Une saison déjà close n'est pas touchée.
7. **Les anciennes mesures restent lisibles** (C-17) : la rubrique du compagnon, son « ? » et son tuto
   gardent leur nom dans les relevés, mais ne sont plus envoyés.
8. **La réponse du tournoi garde un champ `companion`, toujours vide** (C-16). Un site resté ouvert depuis
   avant ce changement le lit, et sans lui ne montrerait plus aucune armée. Seul le serveur l'ajoute
   (`packages/server/src/tournament.ts`) ; il part à la version qui suit celle-ci, quand plus aucun site
   ouvert ne le demande.

## Choix de Claude, à confirmer par le propriétaire

- **Le Symbiosome est offert, au lieu d'être bâti au premier jour.** Son prix de construction (160 sucre
  et 480 briques) était pensé pour le palier 8 ; au départ, il aurait demandé plus que la réserve. Le
  prix de ses niveaux suivants ne change pas. Tout le monde y gagne la même puissance.
- **Deux pertes en dehors du compagnon** : les protéines dépensées à lui partager des gènes ne sont pas
  rendues, et la récompense du tuto « Le compagnon », si elle n'était pas encore prise, disparaît.
- **Au tournoi**, la part de l'unité dans son attaque et sa défense : 60/40 pour un héros d'attaque,
  40/60 en défense, 50/50 pour les autres.
- **Au tournoi**, l'unité du héros vaut au plus 75 % de l'unité APEX.
- **Au tournoi, une fois les héros à 25 % de l'armée, monter le héros d'attaque ou le Symbiosome n'ajoute
  plus de force : cela en déplace de l'attaque vers la garde.** Mesuré sans l'APEX, du Symbiosome 1 au 20 :
  l'attaque baisse de 1,3 % et la garde monte de 5,7 % chez le joueur présent (0,9 et 4,4 % chez le grand
  pilleur, 3,1 et 11,7 % chez le joueur calme), la somme ne bouge pas. C'est la suite de la décision 5 :
  l'unité entre d'abord, et elle porte 40 % de défense.

## Conséquences

- **En fin de saison, le Symbiosome peut ne plus rien ajouter en attaque.** Chez les robots, les bonus
  des héros valent déjà 95 à 152 % au jour 27, pour un plafond de 64 à 86 % : monter la maison y sert
  surtout au début et au milieu de la saison, puis au rang 20 que demande l'APEX. Sa fiche ne dit plus cette
  limite depuis le 24/12/2026 (ADR 0176, point 6).
- **Le joueur assidu qui ne pille jamais n'a pas tout au rang 20 avant la fermeture dans quatre mondes sur
  huit** (un après le réglage des recherches T1-23, trois avant). Il ne peut alors pas devenir APEX. La part de
  ce changement et celle du bruit ne sont pas séparées, et aucune borne n'exige qu'il finisse (ADR 0145,
  décision 2).
- Les ADR et les spécifications qui décrivaient le compagnon le disent en tête, et gardent leur texte :
  c'est l'histoire du jeu. Le journal d'équilibrage a les mesures.
- Une entrée du tournoi gardée avant ce changement se lit toujours ; son héros y est sans nom.
- Aucune borne des robots ne bouge.
