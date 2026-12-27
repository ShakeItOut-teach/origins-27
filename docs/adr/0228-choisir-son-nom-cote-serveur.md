# ADR 0228 — Choisir son nom, côté serveur

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à confirmer ».
Branche `nom-serveur`, partie de `prochaine-version` (903c57c3). Suite des ADR 0186, 0193, 0209, 0214, 0225 et 0227.

Changée en partie par l'ADR 0229 (27/12/2026) : l'écran qu'elle laissait à faire est là.
Changée en partie par l'ADR 0230 (27/12/2026) : un nom signalé peut être retiré partout, et ne se reprend plus.
Changée en partie par l'ADR 0232 (27/12/2026) : les noms de trois syllabes des robots n'existent plus ; un nom qui ressemble à « Spécimen » est refusé à leur place.

Remplace en partie l'ADR 0028 (« un nom et un code » : plus de code, un nom que deux joueurs ne peuvent pas porter). Change en partie l'ADR 0225
(`porter_sans_demandes` prend un verrou de plus et fait suivre le nom) et l'ADR 0214 (`purger_visiteurs` ne prend plus les comptes qui ont joué), et complète l'ADR 0111 (le tournoi, le podium et le Hall of Fame montrent le nom choisi).

Fichiers de la barrière touchés (C-02) : `.github/workflows/ci.yml` (une étape de plus : `supabase/tests/deux-sessions-nom.cjs`, un fichier par sujet,
pour lire une panne des noms à part de celles des amis et des visiteurs) et `docs/regles/dette.json`, à la baisse seulement (cinq lignes de commentaire en moins). Aucun contrôle retiré ni assoupli.

Une migration et le serveur. Aucun écran, aucun format de partie changé, aucune règle du livre changée, aucune dépendance.

## Ce que le propriétaire a décidé

Sa demande, le 27/12/2026 : « Besoin de pouvoir se renommer sur le jeu dans le profile. On va ajouter des badges aussi ».

Cinq questions lui ont été posées : les badges en A ? ; un premier nom tout de suite, puis un changement par semaine ? ; le nom reste d'une saison à l'autre ? ;
les badges repartent à zéro à chaque saison, et le Muséum en garde la trace ? ; si un joueur signale un nom, c'est toi qui décides de le retirer ?

Sa réponse : « Oui à tout pour le nom et les badges ».

On lui avait aussi dit : « Deux joueurs ne peuvent pas porter le même nom. Les insultes de la liste et les faux « gardien » sont refusés. » et « Ton nom d'espèce
reste dessous, en petit. »

Tout le reste est un **choix de Claude, à confirmer**.

## Décision

### Le nom

1. **De 3 à 16 signes** : lettres latines avec accents, chiffres, espace, tiret, apostrophe ; au moins deux lettres. Les espaces en trop partent, les apostrophes et
   les tirets s'écrivent d'une seule façon. Toute autre écriture est refusée : une lettre grecque ou cyrillique qui ressemble à une latine, un signe invisible.
2. **La forme de comparaison** ignore majuscules, accents, espaces, tirets, apostrophes, et rend les chiffres déguisés à leur lettre (0 o, 1 et l i, 3 e, 4 a, 5 s, 7 t) :
   « M1rtal » vaut « Mirtal ». Elle est unique dans tout le jeu, par un index de la base.
3. **Réservés** : « origins », « gardien », « guardian », « admin », « support » et la famille de « modérateur », cherchés à l'intérieur de
   chaque mot, lettres doublées comprises (« Suppport », « Superadmin ») ; d'un mot à l'autre, seulement s'ils touchent le début ou la fin d'un mot (« Ad Min », « Le Gar-dien »,
   « Superad-min », mais pas « Vlad Minuit »). « modo » et « staff » seulement comme mot, sans compter les chiffres et les x du bord ; une majuscule après une minuscule
   commence un mot (« Modo27 », « LeModo »), sans cacher le mot entier (« MoDo », « StaFF Nova »). « Badminton » et « Supporter » passent.
4. **Noms du jeu** : un organisme simulé (nom exact) et tout nom qui commence par un genre latin. Le mot de refus est `latin`, à part de `reserved` : dire
   « réservé à l'équipe » serait faux.
5. **Insultes** : la liste de la discussion, élargie à quelques mots, comparée par la forme du point 2 : « Sa1ope » et « Cønnard » sont refusés. Les mots se cherchent
   dans chaque mot du nom, puis dans des mots entiers recollés (« Sal Ope »), jamais à cheval sur deux mots : « Faucon Ardent » passe,
   et « Mer de Glace » aussi, car « merde » ne se recolle pas. Dans un mot sans espace, une majuscule
   ne cache pas une insulte qui touche le début ou la fin d'un morceau : « enCuleur » et « LesalOpe » sont refusés, « FauconArdent » passe. Quelques composés
   courants sont refusés aussi (« filsdepute », « neonazi ») ; **la liste n'est pas complète**. Les mots courts ne sont refusés que seuls : « Cassandre », « Mongolie » et
   « KK Slider » passent, « KKK » non. Elle reste au serveur (`nameInsults.ts`).
6. **Dès le palier des amis** (4), par la table de déblocage. Aucun élément neuf à cette table : l'écran le décidera avec sa présentation.
7. **Un nom, puis un changement par sept jours.** Changer une majuscule est un changement. Redemander le nom porté rend `done` et ne change rien.
8. **Une sanction en cours cette saison bloque tout choix**, le premier compris.
9. **L'ancien nom reste quatorze jours à qui le quitte**, puis redevient libre, sauf s'il est signalé et attend une décision (ADR 0230, point 16) (choix de Claude, à confirmer). Son porteur peut changer de nouveau au bout de sept jours : il a donc
   sept jours pour le reprendre avant tous les autres. Deux noms précédents sont gardés, trente jours.
10. **Un visiteur absent soixante jours perd son nom.** Un compte ne perd jamais le sien.

La longueur, les lettres, les mots réservés et les noms du jeu vivent dans `packages/data/src/player-name.ts` et `packages/core/src/player-name.ts` : l'écran appellera les
mêmes fonctions (`tidyName`, `nameProblem`) pendant la frappe. Le serveur les rejoue toujours.

### Le chemin `/nom`

11. `{}` rend `{ name, nextAt }`. `{ choisir }` rend en plus `chosen`, un mot d'une liste fermée : `done`, `characters`, `short`, `long`, `letters`, `reserved`, `latin`,
    `insult`, `taken`, `tooSoon`, `sanctioned`, `locked`. `nextAt` est une date en millisecondes, ou `null` si un changement est possible. Vingt demandes par minute.
12. **Rejouer ne change rien**, sans identifiant d'ordre : le nom déjà porté donne la réponse. Un refus rejoué se compte deux fois dans les mesures.

### Où le nom se montre

13. **La base pose le nom, pas le serveur.** Un déclencheur sur `vitrines` réécrit la carte à chaque écriture : `name` porte le nom choisi, `species` (champ neuf) le nom
    d'espèce. Sans nom choisi, la carte ne change pas. Un serveur d'avant écrit l'espèce dans `name` et la base la range ; un site d'avant lit `name` et montre le nom
    choisi, sans l'espèce (C-16).
14. **Une copie qui survit au compte ne porte jamais le nom choisi** (C-09). Le podium, le classement du tournoi et le Hall of Fame gardent l'espèce ; le nom s'ajoute à la
    lecture. Un compte supprimé, un nom retiré un jour par le gardien : l'espèce revient seule. Le nom montré est donc celui d'aujourd'hui, pas celui de la fin de saison.
    La table `palmares_apex` dit quel compte tient quelle ligne du Hall of Fame ; un déclencheur la remplit. Les Hall of Fame déjà écrits n'ont pas ce lien et gardent l'espèce.

| Où                                                                                 | D'où vient le nom                | Ce qui change                                             |
| ---------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| Classements, carte, fiche, membres, chef, votes, amis, demandes, écrans du gardien | la vitrine                       | le nom choisi, seul endroit changé                        |
| Gazette                                                                            | la vitrine ; pour soi, sa partie | le nom choisi (`shownName`)                               |
| Récits et rapports                                                                 | la place, relue sur la vitrine   | le nom choisi, même dans les anciens                      |
| Discussion, joueurs masqués                                                        | copie de la vitrine à l'envoi    | le nom du moment ; part avec le compte                    |
| Journal de l'alliance : attaques, renforts, espionnages                            | copie à l'envoi                  | le nom du moment (`shownName`) ; part avec le compte      |
| Tournoi, podium, Hall of Fame                                                      | copie de l'espèce                | le nom choisi, ajouté à la lecture                        |
| Muséum                                                                             | copie de l'espèce                | rien, c'est l'espèce qu'on y garde                        |
| Ligne « renforts » du rapport d'un autre joueur                                    | copie dans sa partie             | rien : elle garde l'espèce. Un nom y survivrait au compte |

### Le compte

15. **Le visiteur qui crée un compte** garde son nom, sa date et ses noms précédents, sauf si le compte en a déjà un : celui du visiteur est alors libre aussitôt.
    Si sa partie ne suit pas, son nom non plus. Sa ligne du Hall of Fame et sa vitrine suivent la partie, avec le nom que porte le compte.
16. **Compte supprimé** : `noms`, `noms_precedents` et `palmares_apex` partent avec lui, le nom est libre aussitôt.
17. **Remise à zéro** : `noms` et `noms_precedents` restent, `palmares_apex` part avec `palmares`.

### La base

18. **Trois tables**, fermées à tous : `noms`, `noms_precedents`, `palmares_apex`. Trois fonctions ouvertes au serveur : `lire_nom`, `choisir_nom`, `purger_noms`.
19. **Ordre des verrous** (B-29 ; conception des amis, 7.4). Après les comptes (`auth.users`, `for key share`, par identifiant croissant) et avant les parties, un
    verrou par joueur, `pg_advisory_xact_lock(27004, …)`, par identifiant croissant. Puis les parties, le verrou des amis (27003) et ses tables, les lignes de `noms`, et les
    `vitrines` en dernier. `choisir_nom` ne prend ni partie, ni verrou des amis. Le déclencheur du Hall of Fame prend les comptes en les sautant s'ils sont tenus : il
    n'attend jamais, sans quoi une clôture et une suppression de compte pourraient s'attendre l'une l'autre. Un compte sauté n'a pas de lien, pour toujours : c'est
    sans effet s'il se supprime, et la purge des visiteurs ne prend plus ceux qui ont joué (`comptes_ayant_joue`).
20. **Même nom au même instant** : l'index unique fait attendre le second, qui lit `taken`.
21. **La purge est bornée** (B-13) : 200 noms et 200 noms précédents par passage, au plus une fois par heure, après une visite. `revoir_le` dit quand regarder un nom :
    celui d'un compte est revu soixante jours plus tard ; celui d'un visiteur, soixante jours après sa dernière visite ou son choix, le plus récent des deux.
    `palmares_apex` n'a pas de purge (B-13) : elle se garde aussi longtemps que la ligne de `palmares` qu'elle nomme, donc pour toujours (ADR 0111, 26B). Elle ne grandit que d'une
    ligne par APEX humain de la bannière gagnante, plus le champion, par monde et par saison ; elle part avec le compte ou avec `palmares`.

**Mesure** (C-17) : `nameFirst`, `nameChanged`, et un nom par famille de refus (`nameShape`, `nameReserved`, `nameLatin`, `nameInsult`, `nameTaken`, `nameTooSoon`,
`nameSanctioned`), par jour et par palier, sans le joueur ni le nom. Un gardien les lit dans les statistiques. Le nom tapé ne va jamais au journal.

**Écarté** : le nom dans la partie (la version de la sauvegarde aurait bougé) ; le nom figé au podium (il aurait survécu au compte) ; un identifiant d'ordre (le nom
porté suffit).

## Vérification

- `packages/core/src/player-name.test.ts`, `packages/server/src/nameInsults.test.ts` : noms permis, noms refusés, mots innocents, alphabets voisins, signes invisibles.
- `packages/server/src/playerName.test.ts` : chaque réponse, le palier, les mesures, les réponses abîmées de la base, la foule relue, la purge, le journal de l'alliance.
- `packages/server/src/tournament.test.ts` et `packages/core/src/shown-name.test.ts` : l'espèce lue à côté du nom, au tournoi, au Hall of Fame et dans la foule.
- `supabase/tests/acces.sql` : règles, délais, vitrine, serveur d'avant, reprise de compte, purge, podium, Hall of Fame, suppression, bornes, droits, et seize
  plans d'exécution tenus par `plan_par_index` (B-12).
- `supabase/tests/deux-sessions-nom.cjs` : neuf essais à deux sessions.
- Sur le poste qui l'a écrit, le SQL a tourné dans PGlite 0.6.3, une seule session à la fois. **Les attentes entre deux sessions et PostgreSQL 17 ne sont vérifiés que
  par la CI.**

## Ce qui reste

- **L'écran** : écrire le nom, le nom d'espèce dessous, « Règles et confidentialité ».
- **`nom-signale`** : signaler et retirer. Effacer la ligne de `noms` et réécrire la vitrine suffit pour tout ce qui se lit en direct ; il faudra aussi nettoyer les
  copies : `attaques`, `renforts`, `espionnages`, `messages_alliance`, `masques_discussion`.
- **Revenir à son nom d'espèce** n'est pas possible une fois un nom choisi : la conception n'en parle pas.
- **La règle des noms latins** refuse quelques vrais prénoms ou mots qui sont aussi des noms d'organismes simulés (« Line », « Ornella », « Kane »).
- **Le filtre de l'équipe a des limites.** Acceptés : « lemodo », « modonova », « M o d o », « M0d027 », « supporteric », « Suport », « LeMoDo », « MoDoNova »,
  « LeStaFF ». Refusés à tort : « VladMinuit », « Brad Min », « Ad Minuit », « Sup Porto », et « KoModo » ou « FalStaff » avec cette majuscule.
- **Celui des insultes aussi.** Acceptés : « laconne », « Connerie », « En-culeur », « Pedo Phile », et tout composé absent de la liste ; avec une majuscule au milieu, une insulte
  prise des deux côtés dans un mot (« bigfuCkyou », « LencUleur », « LefuCkyou »), un mot court ou un composé après un préfixe collé (« LaPuTe », « LeCoNne », « LesuceMabite »), « filsDepute », et « merde »
  dans un mot qui contient une vraie coupe « mer » puis « des » (« LeMerDes », « MerDesMer », « MeRdesMerDes ») ; une lettre déguisée en chiffre et collée à d'autres chiffres
  (« Put327 », « LesaLop327 », « 273nCuleur ») ou au milieu d'un nom collé (« Nova3nCuleur »), et un composé entre deux chiffres (« 5aLeCoNne27 »). Refusés à tort : « Gogoi »,
  « ConArdent », même avec une espace ; et, écrits collés seulement, « 5AlAudi », « 5AlOpera », « SalOpera », « GoGolden », « MonGolem », « EnCulotte », « EnCuir », « DeBillet », « MerDeGlace ». Le signalement (`nom-signale`) prendra le relais.
- **`rn` pour `m`, `vv` pour `w`** ne sont pas vus comme des imitations.
- **Une minute au plus, un ancien nom ou celui d'un compte supprimé peut encore se lire** : dans la foule gardée par une autre instance du serveur, et dans le Hall of Fame gardé par
  chaque instance, celle qui a reçu la demande comprise. L'instance qui change le nom ou supprime le compte relit sa foule aussitôt.
- **La vitrine d'un visiteur dont le nom se libère** n'est pas réécrite : elle est d'une saison finie, donc plus montrée. À revoir si une saison dépasse soixante jours.
