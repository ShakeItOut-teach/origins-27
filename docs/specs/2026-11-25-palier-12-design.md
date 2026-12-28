# Palier 12 (jour 21) : la course à l'APEX — conception

Date : 2026-11-25 · État : **demandé par le propriétaire** (« Oui, palier 12 »). Reprend la
fin de l'ancien jeu (`js/03-regles.js` : « Sortie des eaux » ; `js/16-apex.js` : les lignées ;
`js/27-saison.js` : le Muséum).

## Ce qui s'ouvre au jour 21

Depuis le lot du nouvel APEX (plan BP-04 ; ADR 0104, décision 2A ; ADR 0106), le palier 12 n'a
plus de date à lui : il s'ouvre avec le palier 11, au jour 17. Ce sont les organites qui ouvrent
la sortie des eaux, pas le jour.

- **La sortie des eaux.** Depuis la zone éclairée, avec ses quatorze organites bâtis au niveau 20
  (« l'APEX c'est le 20 sur 20 », ADR 0104 ; jusqu'à BP-04 : un Noyau de niveau 15), la lignée
  du joueur peut quitter l'océan : 200 000 ATP (20 000 jusqu'au 15/12/2026), 15 000 lipides,
  1 200 protéines, et un jour entier. Le refus nomme les organites qui manquent. Aucune forme aquatique ne gagne : c'est le
  but de la saison.
- **Le journal du serveur.** Chaque APEX est inscrit à la Gazette : la une du jour où il prend
  pied sur la terre ferme, puis la liste des APEX de la saison (BP-04). Un joueur le montre aux
  autres par sa vitrine, à sa visite suivante.
- **Une course.** Les organismes simulés sortent des eaux à partir du jour 25, douze par jour,
  les plus ambitieux d'abord (`BALANCE.apex.simulated` : leur rythme, pas une date pour le
  joueur). Ils imitent des joueurs : aucun ne sort avant le premier jour où le meilleur joueur le
  peut (jusqu'au 15/12/2026 : à partir du jour 22, quarante par jour). À l'arrivée, la place du
  joueur est fixée. Elle ne donne plus de coffre (ADR 0115, décision 1 : « donner des ressources
  c'est pas utile ») ; jusqu'au 15/12/2026, un coffre l'attendait, de 20 accélérateurs et 20 000
  ATP pour la 1ʳᵉ place à 1 accélérateur et 1 000 ATP au-delà de la 150ᵉ. Un coffre déjà gagné
  reste au joueur.
- **Sur la terre ferme, un rang de plus** (ADR 0115, décision 6 : « tous les bâtiments peuvent
  être améliorés oui de +1. Toujours sous les même régles d'augmentation, sauf pour le stockage
  qui double »). Sous la mer, le plus haut rang de chaque organite est le 20
  (`BALANCE.higherRanks.maxLevel`). Une fois la lignée sur la terre ferme (`onLand`), chacun peut
  monter au rang 21 (`BALANCE.apex.landRanks.levels` = 1). Ce rang coûte et dure ce que donne la
  suite des rangs (+28 % de prix, +29 % de durée, comme du 13 au 20, ADR 0250), et son effet est celui d'un
  rang de plus (production, bonus, défense… tous linéaires). Les règles d'augmentation restent :
  le Noyau commande, la Vacuole peut le devancer d'un rang. Seule la réserve change : au rang 21,
  la Vacuole la double (`landRanks.storageGrowthPercent` = 200) au lieu de la faire grandir de
  28 %. Sous la mer, demander le rang 21 est refusé avec `needsLand` (« sortir des eaux »),
  pendant la sortie des eaux comprise ; au rang 21, le refus redevient `maxLevel`. Les robots le
  prennent d'eux-mêmes (ils lisent `maxLevelOf`). Mesure : journal d'équilibrage, 15/12/2026.
  À l'écran (`game/landRank.ts`) : un APEX au rang 20 voit le rang 21 comme un niveau de plus,
  avec son prix et sa durée (« Sur la terre ferme, chaque organite gagne un niveau de plus : le
  niveau 21. ») ; à la Vacuole, la fiche dit avant l'achat que la réserve double et ce qu'elle
  deviendra, ressource par ressource. Sous la mer, au rang 20, le refus dit le chemin : « Le
  niveau 21 s'ouvre sur la terre ferme : sortez des eaux pour y monter », avec un lien vers la
  course à l'APEX ; avant le palier de la course, la fiche dit seulement « Niveau le plus haut
  atteint », car la terre ferme n'existe pas encore à l'écran.

- **Neuf lignées de la terre ferme**, celles de l'ancien jeu. La famille de gènes la plus
  travaillée donne la branche, la seconde la nuance : Prédation donne le Tyrannosaure (ou le
  Dromaéosaure avec de la Mobilité), Résilience l'Ankylosaure (Tricératops, Stégosaure),
  Mobilité le Ptérosaure (Oiseau primitif), Métabolisme le Brachiosaure (Parasaurolophe).
- **Niveaux 16 à 20** pour les organites, et **cellules filles de rang 5** avec la lignée
  (depuis le lot 3, ADR 0104, décision 6B ; ADR 0106, 0108, 0200 : palier 4, et le niveau 5 des
  cellules filles recherché au Réticulum, la Pouponnière (`nursery`), le Réticulum, le Symbiosome et la
  Centrale au niveau 16 ; plus de date) :
  Euryptéride (attaque × 45), Trilobite (défense × 55), Conodonte (attaque × 32, butin × 25),
  Nautiloïde (butin × 70).
- **Le Muséum.** La planche de l'espèce : nom latin, rang, ligue, cousin fossile, lignée
  sortie des eaux et sa place, crise traversée (« Survivant »). À la fin de la saison, elle
  entre au Muséum, gardé sur l'appareil comme dans l'ancien jeu.

## Réglage fait en même temps

Les organismes simulés grandissent plus vite à partir du jour 13 (700 de puissance de plus par
jour) : sans cela, un bon joueur redevenait premier du serveur dès le jour 15.

## Mesure (trois saisons au rythme humain, dix connexions par jour)

| Jour | Puissance | Rang (sur 500) | Niveaux d'organites | Cellules filles | Connexions sans rien à lancer |
| ---- | --------- | -------------- | ------------------- | --------------- | ----------------------------- |
| 9    | 2 752     | 52             | 44                  | 78              | 0 (10 faute de ressources)    |
| 13   | 2 815     | 298            | 54                  | 36              | 0                             |
| 17   | 8 835     | 122            | 89                  | 122             | 0                             |
| 19   | 14 715    | 1              | 102                 | 214             | 0                             |
| 21   | 17 112    | 29             | 108                 | 200             | 0                             |
| 25   | 19 437    | 165            | 113                 | 167             | 0                             |
| 27   | 19 477    | 228            | 115                 | 167             | 0                             |

- **Plus aucun jour vide** du jour 12 au jour 27 : il y a toujours un chantier à lancer.
- **Le classement bouge** : le même joueur passe de la 298e à la 1re place, puis redescend.
- **Les trois joueurs sortent des eaux au jour 22**, parmi les premiers.
- **Il reste le creux du jour 9** (dix connexions sans pouvoir rien payer) et un joueur encore
  premier au jour 5.

## Mesure chez les vrais joueurs (règle C-17, ADR 0115)

Le serveur note, après chaque ordre accepté d'un APEX (jamais pour un ordre rejoué), des totaux
par saison, sans le joueur (`packages/server/src/landMeasure.ts`, `noter_terre`, table
`mesures_terre`, migration `20261216000001`). Un gardien les lit dans les statistiques
(`statistiques_terre`, champ `terre` : un nombre et une quantité par mesure). La table ne garde
que la saison en cours : chaque mesure notée efface au passage, 100 lignes au plus, celles des
saisons plus anciennes (règle B-13).

| Mesure                    | Ce qu'elle compte                                                        | Quantité               |
| ------------------------- | ------------------------------------------------------------------------ | ---------------------- |
| `landRank`                | les APEX qui lancent un premier rang 21                                  | —                      |
| `landRank:<organite>`     | les rangs 21 lancés sur cet organite                                     | —                      |
| `gather:<événement>`      | les récoltes d'APEX dans un gisement né de l'événement (éruption, fleur) | butin, en millionièmes |
| `gather:<événement>:zone` | les récoltes d'APEX dans un gisement ordinaire qu'il couvre (fleur)      | butin, en millionièmes |

Le butin est celui chargé au départ (`landEventGather` dit d'où vient le supplément). Un chantier
de rang 21 annulé puis relancé compte deux fois dans `landRank`. Les chasses au grand prédateur
ne sont pas encore mesurées.

## Limites connues

- Les lignées n'ont pas de dessin : seulement un nom et une phrase.
- Sortir des eaux change peu de chose : les événements rapportent deux fois plus (ADR 0115,
  décision 5) et chaque organite gagne un rang (décision 6) ; pas d'autre jeu sur la terre
  ferme, pas de lignée d'alliance qui « règne » comme l'annonçait l'ancien jeu.
- Ce que gagne un APEX pour la suite (ADR 0115, décisions 2 à 4) n'est pas encore là : le
  contour, l'icône de profil et le coin des 10 premiers sortis des eaux viendront dans un lot à
  part, après le tournoi des APEX (BP-05) dont il reprend le Hall of Fame.
- Le Muséum est gardé sur l'appareil, pas sur le serveur.
- Chiffres jamais joués par de vrais joueurs.
