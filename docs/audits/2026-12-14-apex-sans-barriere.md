# Mesure du 14 décembre 2026 : l'APEX sans la barrière des jours

Demande du propriétaire, mot pour mot : « Si on fait une course à l'apex, pure et simple, en
choisissant de bien piller et de jouer très souvent, sans la limitation des dates pour sortir hors
de l'eau, quand est ce que les gens auraient la capacité d'avoir des APEX ? Faut tester ça dans
l'audit du jeu en 200 boucles (enlever la barrière des jours et regarder en combien de temps ils
ont l'APEX) Ensuite il faudra raccourcir ou allonger en fonction du temps qu'ils mettront. Déjà
voyons ce que tout ce que j'ai imposé aujourd'hui change dans tout cela. »

Cahier des charges : `reports/2026-12-14-cahier-batiments-et-progression.md` (atelier, hors
dépôt), partie 1. Base mesurée : `main` be3b294, plus les deux changements des robots décrits
plus bas.

## En bref

- **Avec les règles d'aujourd'hui, c'est le calendrier seul qui fait attendre le jour 22.** Sans
  les dates d'ouverture, le joueur présent sort des eaux vers le **jour 11 ou 12** (médiane 11,5), celui qui
  pille beaucoup vers le jour 10 ou 11, celui qui vient trois fois par jour vers le jour 13.
- **Avec la règle voulue par le propriétaire (tous les bâtiments au rang 20), personne n'aurait
  l'APEX en 27 jours.** Aucune des 100 saisons n'a tous ses organites au rang 20, même sans
  calendrier : les meilleurs finissent avec tout au rang 17 (environ 175 niveaux sur 200).
- **L'arrivé en retard ne rattrape pas tout.** Venu au jour 18, dix fois par jour, il lui faut 8 à
  9 jours pour sortir des eaux : 4 saisons sur 10 y arrivent avant la fermeture (7 sur 10 sans les
  dates), avec une puissance huit à neuf fois plus faible que le joueur présent.

## Comment on a mesuré

| Quoi                       | Combien                                    | Outil                                                 |
| -------------------------- | ------------------------------------------ | ----------------------------------------------------- |
| Saison entière, 27 jours   | 100 (5 profils × 10 graines × 2 scénarios) | `simulateHuman` (`packages/bots/src/human.ts`)        |
| Avec la barrière des jours | les règles en ligne                        | —                                                     |
| Sans la barrière des jours | toutes les dates d'ouverture retirées      | paliers (`minDay`) et zones (`openDay`) mis au jour 1 |

Les profils :

| Profil                       | Connexions par jour | Durée  | Pillages par jour | Particularité                                  |
| ---------------------------- | ------------------- | ------ | ----------------- | ---------------------------------------------- |
| très présent, pille beaucoup | 10                  | 5 min  | 6                 |                                                |
| présent                      | 10                  | 5 min  | 2                 |                                                |
| de passage                   | 3                   | 5 min  | 1                 |                                                |
| paisible                     | 2                   | 10 min | 0                 |                                                |
| arrivé en retard             | 10                  | 5 min  | 2                 | ne vient qu'à partir du jour 18 (`HUMAN_LATE`) |

Chaque graine change le joueur, son monde et sa place (`worldSeed = 1000 + 7 × graine`,
`slot = 13 × graine mod 500`), comme dans l'audit du 7 décembre. Le scénario sans barrière
change les chiffres le temps de la mesure, hors du dépôt : l'outil, les relevés bruts et le
résumé sont dans l'atelier, `research_notes\apex-sans-barriere\` (`saison.test.ts`,
`lancer.sh`, `resume.mjs`, `mesures\`). Il se relance tel quel sur une autre branche, pour
mesurer chaque nouvelle règle : `sh lancer.sh <étape> <dossier de la branche>`.

Limite : les robots jouent seuls contre les organismes simulés.

Mention du 28/12/2026 : le robot `simulateHuman` réglait sa nuit à 15 h de son heure au lieu de 23 h, et dormait sans elle. Les
saisons entières de cette page portent ce défaut : elles ne se comparent pas à celles du robot corrigé (journal d'équilibrage,
« La nuit du robot couvre son sommeil »).

### Deux changements des robots

1. **Le profil « arrivé en retard »** (`HUMAN_LATE`, `firstDay: 18`) : sa partie attend sans lui
   jusqu'au jour 18, puis il joue comme le joueur présent. Le propriétaire a joué environ cinq
   jours sur vingt-deux sur la partie en ligne.
2. **La course au Noyau commence près de la surface.** Le robot gardait ses ressources pour le
   Noyau dès le palier 10. Sans dates, ce palier s'ouvre le premier jour : il économisait pour
   un Noyau trop cher, sans bâtir de quoi produire, et restait bloqué plusieurs jours. Il attend
   désormais aussi la zone crépusculaire, comme un joueur avisé (`racing`, dans
   `packages/bots/src/habits.ts`). Avec les dates, rien ne change :
   la zone crépusculaire s'ouvre au jour 12 et le palier 10 au jour 13. Avec les dates, les 40
   saisons des quatre profils présents dès le jour 1 sortent toutes des eaux au jour 22, comme
   dans l'audit du 7 décembre.

## Les chiffres

Jour où la sortie des eaux est achevée : médiane, et écart sur les 10 graines.

| Profil                       | Avec les dates     | Sans les dates     | Saisons qui l'ont (sans) |
| ---------------------------- | ------------------ | ------------------ | ------------------------ |
| très présent, pille beaucoup | 22 (22 à 22)       | 10,5 (8 à 27)      | 10/10                    |
| présent                      | 22 (22 à 22)       | 11,5 (8 à 20)      | 10/10                    |
| de passage                   | 22 (22 à 22)       | 13 (12 à 20)       | 9/10                     |
| paisible                     | 22 (22 à 22)       | 17 (15 à 27)       | 10/10                    |
| arrivé en retard (jour 18)   | 26 (26 à 27), 4/10 | 26 (25 à 27), 7/10 | 7/10                     |

Les étapes du chemin, sans les dates (médianes) :

| Profil                       | Noyau au rang 15 | Tous les organites au rang 15 | Tous au rang 20 | Plus bas organite au jour 27 |
| ---------------------------- | ---------------- | ----------------------------- | --------------- | ---------------------------- |
| très présent, pille beaucoup | jour 7,5         | jour 13,5                     | jamais          | 17                           |
| présent                      | jour 7,5         | jour 14                       | jamais          | 17                           |
| de passage                   | jour 11          | jour 18,5                     | jamais          | 16 ou 17                     |
| paisible                     | jour 13,5        | jour 22                       | jamais          | 15 ou 16                     |
| arrivé en retard             | jour 25          | jamais                        | jamais          | 11 à 13                      |

Avec les dates, les meilleurs ont aussi tout au rang 17 le jour 27, et le joueur paisible tout
au rang 16.

## Lecture

- **Le jeu n'est pas trop court parce qu'on va trop vite : il est court parce que la dernière
  marche est basse.** Il suffit aujourd'hui d'un Noyau au rang 15, que les joueurs présents ont
  dès le jour 7 ou 8 sans calendrier. Le calendrier les fait ensuite attendre deux semaines.
- **La règle du propriétaire renverse la situation.** Tous les bâtiments au rang 20 demandent
  environ 25 niveaux de plus que ce que les meilleurs atteignent en 27 jours, sur les dix
  organites d'aujourd'hui. Avec quatre bâtiments de plus (proposition de la table des
  bâtiments), l'écart grandit encore. Les prix et les durées des rangs 16 à 20 devront être
  réglés pour que les meilleurs arrivent au jour que le propriétaire choisira.
- **Le rattrapage :** l'arrivé en retard monte vite les premiers rangs (tout s'ouvre d'un coup),
  mais les rangs élevés le freinent. Il finit avec son organite le plus bas au rang 11 à 13 (11 à 14 avec les dates).

## Ce que le propriétaire décide

Questions posées sur la page « Bâtiments de la cellule » (artefact privé) : le jour où les
meilleurs doivent avoir l'APEX, et le sort de la date d'ouverture de la terre ferme. Ses réponses
iront dans l'ADR de la refonte des bâtiments, avec ses mots exacts.

## Suite

Ces mesures seront refaites, avec le même outil, après chaque nouvelle règle : rotation des
prérequis et rangs de troupes, puis le nouvel APEX.
