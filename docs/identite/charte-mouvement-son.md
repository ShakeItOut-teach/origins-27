# Charte v3 : le mouvement et le son

Annexe de `docs/identite/charte.md` (ADR 0212) : la durée de chaque effet, l'arrivée, le son de chaque événement. Un « § » et un « G-xx » renvoient à `charte.md`, à lire d'abord ; en cas de doute, la règle numérotée
tranche.

## La durée de chaque effet

- **Chaque effet a sa durée et sa courbe** (ADR 0064), en jetons dans `tokens.css` :

  | Effet                            | Durée     | Jeton                | Ce qu'on voit                                                                                                                                |
  | -------------------------------- | --------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
  | Toucher un bouton                | 0,1 s     | `--dur-press`        | il descend d'un point                                                                                                                        |
  | Une fiche, une note qui apparaît | 0,3 s     | `--dur-appear`       | elle monte de 8 points en paraissant                                                                                                         |
  | La carte qui file vers un point  | 0,26 s    | `--dur-glide`        | l'océan glisse jusqu'à la case demandée, ou d'un cran de zoom, vite puis doucement ; l'organite lâché ailleurs glisse à sa place (ADR 0182)  |
  | Un niveau qui monte              | 0,9 s     | `--dur-level`        | l'étiquette part d'un cran plus haut et se repose, sans anneau ni couleur qui passe                                                          |
  | Une attaque reçue                | 0,42 s    | `--dur-hit`          | la planche bouge de 3 points, une fois, cerclée de corail                                                                                    |
  | Un coffre qui s'ouvre            | 0,85 s    | `--dur-chest`        | la capsule ou le chapeau s'ouvre, puis la carte, les essences ou les gains en sortent (ADR 0166)                                             |
  | Un coffre touché qui vibre       | 0,45 s    | `--dur-chest-shake`  | il penche de 3 à 4° d'un côté puis de l'autre, sur place ; l'écran ne bouge pas (ADR 0166)                                                   |
  | Un coffre fermé qui respire      | 2,4 s     | `--dur-chest-breath` | le champignon attend le doigt                                                                                                                |
  | Les spores du champignon         | 2,2 s     | `--dur-spores`       | elles s'échappent des lamelles et pâlissent                                                                                                  |
  | La carte d'un héros très rare    | 1,5 s     | `--dur-hatch-grand`  | à partir de l'Épique, elle montre son dos avant sa face (ADR 0166)                                                                           |
  | Le plancton qui se rassemble     | 1,1 s     | `--dur-gather`       | avant la carte d'un Mythique (ADR 0166)                                                                                                      |
  | Lire ce qui est sorti            | 1,1 s     | `--dur-read`         | la pause avant le coffre d'après, quand on les ouvre à la suite ; après un don, le temps de lire ce qui vient de bouger (ADR 0203)           |
  | La fête d'un héros               | 0,9 à 6 s | `--dur-party-…`      | étoile 0,9 ; Commun 1,2 ; Peu commun 1,8 ; Rare 2,4 ; Épique 3,2 ; Légendaire 4,2 ; Mythique 6 (ADR 0166)                                    |
  | Une victoire                     | 1,2 s     | `--dur-victory`      | la note paraît, bordée de son seul filet vert, puis le texte paraît                                                                          |
  | Le cadre d'un tuto qui respire   | 1,6 s     | `--dur-tuto-breath`  | le cadre du tuto pâlit puis revient, sans fin, sans grossir (ADR 0092)                                                                       |
  | Le guide d’un tuto touché        | 0,7 s     | `--dur-tuto-swim`    | la petite cellule penche de 12° d’un côté puis de l’autre et file en pâlissant ; trois bulles montent derrière elle (ADR 0137, 0235)         |
  | La cellule touchée qui frissonne | 0,7 s     | `--dur-shiver`       | elle penche de 2° d'un côté, puis de l'autre, et se repose, une fois (ADR 0151)                                                              |
  | Un organite qui flotte           | 6,5 s     | `--dur-float`        | sa gravure glisse de 2 points et tourne d'un degré, chacun à son rythme, sans fin (ADR 0151)                                                 |
  | L'anneau du prochain pas         | 1,8 s     | `--dur-aim`          | l'anneau signature de l'organite visé pâlit puis revient, sans fin (ADR 0151)                                                                |
  | Un palier de la descente         | 0,9 s     | `--dur-descent`      | à l'arrivée, l'eau glisse d'une zone à la suivante, puis la profondeur paraît (ADR 0147)                                                     |
  | Des cils qui battent             | 0,42 s    | `--dur-beat`         | une couronne de cils d'une cellule fille bascule de 9°, et revient (ADR 0107)                                                                |
  | Un coup de fouet ou de patte     | 0,9 s     | `--dur-stroke`       | un flagelle, une queue, une patte bat de 12° d'un côté puis de l'autre                                                                       |
  | Un balancement lent              | 1,6 s     | `--dur-sway`         | un bras, une proie tenue, une rame se balance de 7°                                                                                          |
  | Une dérive                       | 3,2 s     | `--dur-drift`        | la cellule fille qui flotte monte d'un point et demi, puis redescend                                                                         |
  | Un tour complet                  | 16 s      | `--dur-spin`         | les cellules de la Sphère tournent sur elles-mêmes, sans à-coup                                                                              |
  | Un onglet nouveau s'annonce      | 6 s       | `--dur-story`        | l'annonce reste le temps d'être lue, puis s'en va d'elle-même (ADR 0147) ; le nom du jeton date des récits en images, retirés par l'ADR 0168 |
  | Un héros rare annoncé            | 7 s       | `--dur-crossing`     | la bande entre, s'arrête le temps d'être lue, sort ; « réduire les animations » : immobile, 6 s (ADR 0291)                                   |

  La ligne des héros rares (ADR 0291) est la seule exception à deux règles : un texte qui traverse l'écran (G-51), et plus
  d'une seconde (G-55). Une seule chose bouge, une seule fois, et la phrase se lit à l'arrêt.

  Un organite construit de la lame bouge aussi dans son dessin (propriétaire, « Léger pour les bâtiments »,
  ADR 0292) : chacun a son geste, lent et de deux points au plus, en décalage avec ses voisins. Ses vitesses ne sont pas
  des jetons : elles sont dans les formules qu'il a vues (`cell/livingShader.ts`). Le mouvement monte en
  `--dur-appear` quand la toile prend la place de l'image. Un emplacement vide, un chantier, une fiche ou une
  liste gardent l'image fixe. Sous une fiche, un menu ou un coffre, tout s'arrête et reprend où c'en était.

  Un coffre seul se ferme d'un toucher, et le bilan des héros par « Continuer », après `--dur-read`
  seulement : le temps de lire (G-17) (choix de Claude, ADR 0185). Les dix essences d'un coffre (G-54) : le
  propriétaire les a vues au repos, pas en mouvement (ADR 0166). Le sillage de trois bulles des troupes en
  route (G-54) est une précision de Claude : la question posée ne parlait que des cellules (ADR 0181).

  Le guide d'un tuto (ADR 0235) avance et recule de 9 points vers ce qu'il montre, au rythme du cadre
  (`--dur-tuto-breath`), sans grossir ; celui de la fenêtre d'accueil se balance de 7. « Réduire les
  animations » les arrête. Avec deux nages, dix choses bougent, sous les douze permises (`tutoMoving`).

  Sur la carte, les mêmes durées mais plus d'ampleur, pour se lire sur une cellule de 29 px qui se tourne
  (lecture de Claude, ADR 0181, décision 2) : 12,6° de chaque côté pour des cils, 20,6° pour une patte,
  9,2° de chaque côté pour un balancement, une onde de 3,2 points pour un flagelle ou une queue.

  Quatre courbes : `--ease-enter` (ce qui arrive), `--ease-natural` (ce qui vit),
  `--ease-precise` (ce qui frappe), `--ease-steady` (ce qui tourne sans fin, à vitesse égale). Les effets sont rangés dans
  `packages/client/src/theme/motion.css`.

## Les alertes et les retours

- **Une alerte** (attaque en route, crise) : un filet corail fixe au bord de l'écran.
  Pas de halo, pas de clignotement. Une attaque annoncée l'épaissit (6 px) jusqu'au combat,
  et pose sa bande sous les compteurs : le temps qui reste, sur chaque écran (ADR 0102).

- **Tout geste a une réponse** (propriétaire, ADR 0212).
  Quand une ressource monte d'un coup (un coffre, une récolte, un butin), des grains
  partent de l'endroit touché et volent jusqu'au compteur, qui sursaute. Le grain a le signe de
  la ressource, au trait : hexagone, briques, grains. Un grain pour une miette, neuf au plus. Les
  crédits d'un don volent aussi, trois anneaux d'or, du bouton à leur compte, qui dit en vert ce qu'il
  gagne (ADR 0203). La
  production, elle, monte sans bruit (`packages/client/src/ui/GainFlights.tsx`).
- Un niveau qui change fait sursauter son étiquette, une fois.

## L'arrivée

- **Le premier écran** d'une partie neuve est l'arrivée (ADR 0147), trois écrans d'un seul
  geste chacun. **Le film d'abord** (ADR 0184) : une minute du vrai jeu, muette au départ, son bouton de
  son en haut à droite ; six étapes en bas, puis sept gros titres blancs au milieu, l'accroche et
  « C'est parti », là dès la première seconde, sombre tant que le film n'a pas été vu jusqu'au bout, puis
  blanc en 0,3 s (`--dur-appear`, ADR 0231). Sans film (réseau faible, données économisées,
  « réduire les animations »), une image, les six étapes et la phrase de fin ; si le téléphone refuse de le
  lancer seul, la même page et un grand bouton « lecture » blanc (ADR 0221, 0231). **La descente** : l'eau passe
  d'une zone à l'autre par paliers (G-29), la profondeur à chacun, jusqu'aux abysses ; un toucher
  la passe, et « réduire les animations » n'y entre jamais. **La naissance** : la bactérie gravée,
  le nuancier « Votre teinte » (six pastilles, un pigment proposé d'office, ADR 0075) et
  « Naître ». La cellule naît d'un point, en une seconde et demie, et le joueur arrive
  sur sa cellule, où s'ouvre la fenêtre d'accueil du guide (ADR 0235, 0279) ; ses dix coffres l'attendent au palier 4,
  une fois le Symbiosome bâti. Pendant le guide, l'onglet où il mène paraît sans annonce. Puis **les onglets paraissent un à un**, chacun annoncé
  une seule fois (« Nouveau : Évoluer »), six secondes (`--dur-story`), au-dessus
  de la barre au téléphone, sous les onglets du rail sur un écran large ; l'annonce s'en va
  d'elle-même, ou dès qu'on ouvre l'onglet. Aucun filet sur l'onglet.
  Un onglet annoncé et pas encore ouvert retient les autres, et l'onglet où mène un tuto en cours se
  montre toujours. Un joueur qui a déjà joué ne revoit rien de tout cela (`packages/client/src/ui/Arrival.tsx`).

## Le son de chaque événement (G-22)

| Ce qui arrive                                                             | Son                                                          |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Toucher un bouton                                                         | `click`                                                      |
| Une expédition qui rentre                                                 | `harvest`                                                    |
| Lancer un chantier                                                        | `build`                                                      |
| Un chantier, une évolution, une mutation finis                            | `buildDone`                                                  |
| Une cellule fille née                                                     | `ready`                                                      |
| Faire naître des cellules filles                                          | `recruit`                                                    |
| Une cellule fille transformée (ADR 0197)                                  | `ready`                                                      |
| Lancer une transformation (ADR 0197)                                      | `recruit`                                                    |
| Envoyer une chasse, un pillage, une escorte                               | `attack`                                                     |
| Un rapport qui revient                                                    | `report`                                                     |
| Une défense tenue, l'APEX atteint                                         | `win`                                                        |
| Une attaque subie, des troupes affamées                                   | `lose`                                                       |
| Un coffre, une récompense de ligue, un palier                             | `reward`                                                     |
| Une capsule ouverte : un héros débloqué (ADR 0166)                        | `win`                                                        |
| Une capsule ouverte : un héros déjà à vous (ADR 0166, 0173)               | `reward`                                                     |
| Une capsule ouverte : des essences (ADR 0166)                             | `harvest`                                                    |
| Une étoile acquise sur la fiche d'un héros (ADR 0173)                     | `reward`                                                     |
| Un tuto récompensé                                                        | `tuto`                                                       |
| L'alliance (aide, cadeau, entrée)                                         | `alliance`                                                   |
| Une attaque en route vers vous                                            | `incoming`                                                   |
| Un héros rare annoncé à l'océan (ADR 0291)                                | silence                                                      |
| Une demande d'ami envoyée, acceptée ou refusée (ADR 0226)                 | silence, le `click` suffit (choix de Claude, à confirmer)    |
| Un jour de saison qui change                                              | `season`                                                     |
| ⏳ Question 5 : un ordre refusé, un bouton éteint touché                  | `refuse` (son court et sourd), jamais le clic d'une réussite |
| Une cellule fille sous cadenas touchée (bouton `aria-disabled`, ADR 0131) | `refuse`                                                     |
