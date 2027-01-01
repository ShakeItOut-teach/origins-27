# ADR 0104 — Les décisions du propriétaire : quatorze bâtiments, et un APEX sans calendrier

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026. Ce changement écrit la décision.
La dernière phrase de la décision 3A (« Toucher un bâtiment dans la cellule devient un autre chemin
vers ce qu'il abrite ») est remplacée par l'ADR 0125 : le toucher mène tout droit à la page du
bâtiment, les liens « On y trouve » de sa fiche et le bandeau permanent du Plasmide sur les
évolutions n'existent plus.
Le code arrive par lots (cahier du 14/12/2026, parties 2 à 5).
Remplacé en partie par l'ADR 0278 (01/01/2027) : un organite a partout la même image, sa gravure, plus de pictogramme.

Remplacé en partie par l'ADR 0170 (23/12/2026) : le Symbiosome est la maison des héros, présent
dès le début ; il n'y a plus de compagnon.

Remplacé en partie par l'ADR 0201 (25/12/2026) : les Jonctions sont retirées ; les dons et l'aide suivent deux
recherches d'alliance, et changer de bannière ne demande plus de bâtiment.

Remplacé en partie par l'ADR 0108 (14/12/2026) : la décision 1A, l'APEX vers le jour 22 à 24 ; les
dates qui valent sont celles de l'ADR 0141 (19/12/2026).

## Contexte

Le 14/12/2026, le propriétaire a fixé de nouvelles règles de progression
(cahier `reports/2026-12-14-cahier-batiments-et-progression.md`, hors dépôt). Il a dit, mot pour mot :

> « On peut garder les onglets actuellement, ça ne sera qu'un autre moyen pour nous d'arriver a
> ce que l'on cherche, mais il se peut que nous ayons à rajouter des onglets pour avoir tout plus
> accessible. »

> « Fais une combinaison subtile qui permet au joueur de progresser dans sa base mais aussi pour
> son armée. L'hotel des héros donnerait plus de stats à ses troupes dirigées, mais ce n'est pas
> une priorité pour les joueurs car ils n'en voient pas l'intéret. Par exemple, pour monter ce
> coeur de la cellule, il faut au moins 6 (+ ou - 1) bâtiments au bon niveau, et cela fait une
> rotation. Ca se comprend ? »

> « Oui cela suffit, sauf pour les recherches des troupes à débloquer par exemple. »

> « On garde cette règle. Ce que j'entendais par le rattrapage c'est qu'il me semblait être un
> jeu trop court pour tenir 27 jours en réalité. […] Faut tester ça dans l'audit du jeu en 200
> boucles (enlever la barrière des jours et regarder en combien de temps ils ont l'APEX) Ensuite
> il faudra raccourcir ou allonger en fonction du temps qu'ils mettront. »

Ce qui n'est pas entre guillemets n'est pas de lui.

Les mesures sans calendrier sont dans `docs/audits/2026-12-14-apex-sans-barriere.md` : sans les
dates, le joueur présent a l'APEX d'aujourd'hui (Noyau 15) vers le jour 11 ou 12 ; aucun robot
n'a tous ses organites au rang 20 avant la fin de la saison.

Une page lui a ensuite proposé six questions (« Bâtiments de la cellule »). Les questions et les
options sont écrites par Claude, pas par lui :

1. Au bout de combien de jours les meilleurs doivent-ils avoir l'APEX (tout au rang 20, puis la
   sortie des eaux) ? A : vers le jour 22 à 24 ; B : vers le jour 25 ; C : on allonge la saison.
2. La date d'ouverture de la terre ferme (aujourd'hui le jour 22), on la garde ? A : non, seuls
   les bâtiments comptent ; B : oui.
3. La table des quatorze bâtiments te convient ? A : oui, telle quelle ; B : oui, mais je change
   des noms ou des rôles ; C : seulement deux nouveaux.
4. Les quêtes, le concours, le classement, la Gazette, le Muséum et la course à l'APEX ? A : ils
   restent dans leurs onglets, sans bâtiment ; B : ils reçoivent eux aussi un bâtiment.
5. Les évolutions, où vivent-elles ? A : au Plasmide, avec les mutations ; B : au Noyau.
6. Les dates d'ouverture des cellules filles de rang 3, 4 et 5 (jours 13, 17 et 21), on les
   garde ? A : oui ; B : non, seuls les bâtiments et la recherche au Réticulum comptent.

Il a répondu, mot pour mot :

> « 1A 1A 3A 4A 5A 6B »

La deuxième réponse est écrite « 1A » à la place de la question 2. Claude la lit comme **2A**,
la réponse attendue à cette place. Le propriétaire l'a confirmée le 14/12/2026 (« Oui, 2A »,
ADR 0106).

## Décision

1. **1A — les meilleurs ont l'APEX vers le jour 22 à 24.** Les rangs 13 à 20 des bâtiments sont
   réglés pour cela, mesures des robots à l'appui (agent `equilibrage`, journal d'équilibrage).
   Les joueurs moins présents y arrivent jusqu'au jour 26. La saison garde ses 27 jours.
2. **2A — plus de date pour la terre ferme.** Qui a tous ses bâtiments au rang 20 sort des eaux,
   quel que soit le jour. Sa règle « ne jamais bloquer qui a les ressources » vaut.
3. **3A — quatorze bâtiments, telle quelle la table de la page.** Les dix organites gardent leur
   rôle. Quatre nouveaux accueillent ce qui n'avait pas de maison :

   | Bâtiment                        | Ce que fait son niveau                                                                  | Ce qu'il abrite et débloque                                                                            | Onglet              |
   | ------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------- |
   | Noyau                           | Aucun bâtiment ne le dépasse. Pour le monter : 6 bâtiments au bon niveau, par rotation. | Le rang suivant de tous les autres ; la file des chantiers.                                            | Cellule             |
   | Centrale (mitochondrie)         | Fait le sucre.                                                                          | —                                                                                                      | Cellule             |
   | Fabrique (ribosome)             | Fait les briques.                                                                       | —                                                                                                      | Cellule             |
   | Réserve (vacuole)               | Garde le sucre, les briques, les protéines.                                             | Le stock des coffres gardés.                                                                           | Quêtes › Stock      |
   | Cils                            | Trajets plus courts.                                                                    | Les expéditions, les déplacements, les remontées de zone.                                              | Carte               |
   | Emballeur (appareil de Golgi)   | Rapporte plus des récoltes.                                                             | Les gisements de l'océan, la récolte automatique.                                                      | Carte               |
   | Centrosome                      | Naissances plus rapides.                                                                | La file des naissances des cellules filles : la caserne.                                               | Cellule             |
   | Paroi                           | Défend la cellule.                                                                      | La défense : nuit protégée, bouclier, esquive.                                                         | Rivaux › Défense    |
   | Estomac (lysosome)              | Plus de protéines à la chasse.                                                          | Les chasses, les prédateurs, les Léviathans.                                                           | Carte               |
   | Récepteurs                      | Plus d'espions.                                                                         | Les rivaux, l'espionnage, les rapports.                                                                | Rivaux              |
   | **Réticulum** (le laboratoire)  | Recherches plus rapides.                                                                | La recherche des cellules filles à débloquer (rangs 2 à 5), la recherche militaire, les entraînements. | Évoluer › Troupes   |
   | **Plasmide** (carnet des gènes) | Mutations moins chères.                                                                 | Les mutations, le génome, les évolutions (décision 5).                                                 | Évoluer › Gènes     |
   | **Symbiosome** (hôtel du héros) | Plus de force aux cellules filles qui partent avec le compagnon.                        | Le compagnon : l'apprivoiser, partager ses gènes, le faire grandir.                                    | Évoluer › Compagnon |
   | **Jonctions** (l'ambassade)     | Plus de dons par jour, une aide plus forte.                                             | L'alliance : rejoindre, dons, entraide, techniques, boutique, politique, discussion.                   | Alliance            |

   Les onglets d'aujourd'hui restent (ADR 0062). Toucher un bâtiment dans la cellule devient un
   autre chemin vers ce qu'il abrite.

4. **4A — sans bâtiment :** les quêtes, le concours, le classement, la Gazette, la planche
   d'espèce, le Muséum, la course à l'APEX et le calendrier restent dans leurs onglets. C'est le
   serveur qui les raconte, pas la cellule qui les fabrique.
5. **5A — les évolutions vivent au Plasmide**, avec les mutations et le génome. Le Noyau reste le
   cœur qui commande les autres.
6. **6B — plus de date pour les cellules filles de rang 3, 4 et 5.** Seuls les bâtiments et la
   recherche au Réticulum comptent. Le joueur très présent aura le rang 5 plus tôt : les
   organismes simulés sont renforcés en conséquence, mesures des robots à l'appui.

## Ce qui reste à décider avec lui

- La forme du tournoi des APEX (jours 26 et 27) : poules ou tous contre tous, horaires, score
  d'alliance, armée figée ou non. Questions posées avant le lot du tournoi.

## Conséquences

- La table de déblocage et l'équilibrage changent par lots, chacun mesuré par les robots avant et
  après (règle C-17), chaque chiffre noté au journal d'équilibrage.
- Une nouvelle version de sauvegarde ajoute les quatre bâtiments, avec sa migration et sa fixture
  (règle B-20) : la version 24 de l'état (la 23 est l'attaque annoncée, ADR 0105).
- L'APEX d'aujourd'hui (Noyau 15) est remplacé par la nouvelle règle dans le lot de l'APEX. Les
  récompenses des premiers arrivés restent.
