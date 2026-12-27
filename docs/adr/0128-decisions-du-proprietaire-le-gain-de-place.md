# ADR 0128 — Les décisions du propriétaire : le gain de place

Date : 2026-12-16 · État : acceptée (demandes du propriétaire du 15/12/2026) · changée en partie
par l'ADR 0130 (point 2 : une bulle de repère se pose devant la page d'onglet et la rangée des
rubriques, qui ne descendent plus ; `--rail-pop-room` n'existe plus).
Remplacé en partie par l'ADR 0172 (23/12/2026) : au point 3, une page dont les icônes sont sur le
bord droit écrit le nom de la page ouverte.
Remplacé en partie par l'ADR 0195 (25/12/2026) : au point 3 et dans la mesure, il n'y a plus de bandeau
d'arrivée ; la tête du bâtiment, avec son « ? » et son bouton de niveau, prend sa place.
Remplace le point 4 de l'ADR 0085 pour la place des repères (« dans une colonne à gauche, sous
les compteurs » ; « ouvre son contenu à sa droite ») et sa lecture « Sur ordinateur, la colonne
d'icônes se pose à droite de la colonne des onglets » ; la fin du point 5 de l'ADR 0089
(« six tiennent sur une ligne à côté de la colonne des repères ») et, au point 4, les « repères de
gauche » ; le point 2 de l'ADR 0097 (« La goutte passe sous la colonne des repères ») et, à son
point 1, « le bandeau du tuto, posé dans la colonne des repères » ; au point 2 de l'ADR 0125,
« Il prend la place du titre de la page » et « Il revient dès que le bandeau disparaît ».
Change aussi, dans la charte, la règle G-46 (« le filet double de 3 px en tête de page ») : ce filet
est sous la barre du haut et sous le titre d'un écran qui en a un (fin de saison, panne), plus sous
le titre d'une page d'onglet, qui n'est plus écrit.

Changé en partie par l'ADR 0177 (24/12/2026) : la place des repères.
Changé en partie par l'ADR 0233 (27/12/2026) : au point 3, dans l'onglet Évoluer, le « ? » des
évolutions est sur la fiche.

## Contexte

Le propriétaire a écrit, le 15/12/2026, mot pour mot, en commentaire sur des photos des pages du
jeu :

> « Quelle terrible optimisation des espaces. »

Claude lui a répondu qu'il y avait du gaspillage réel au téléphone : les deux boutons de gauche
(le doigt du tutoriel et le calendrier) mangeaient une colonne sur toutes les pages, et chaque
onglet empilait « Planche V », un grand titre, un double filet et une phrase en italique avant de
montrer quoi que ce soit. Claude a proposé un lot « gain de place » : enlever les titres et les
phrases d'en-tête, glisser les boutons dans le haut de l'écran, serrer les lignes. Il a répondu,
le même jour :

> « Aller on va voir ce que tu arrives à optimiser pour le gain de place »

Puis, après avoir vu les photos d'un premier essai :

> « mets le calendrier à coté de la bouée, on va gagner de l'espace ! »

Ce premier essai mêlait cinq sujets ; le gardien l'a refusé pour cela. Ce lot reprend le seul gain
de place, à partir de `main`, qui a changé depuis : titres en Spectral (ADR 0117), barre de
défilement cachée (ADR 0122), arbre des évolutions sur un écran (ADR 0120), bandeau d'arrivée
(ADR 0125).

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Les repères montent dans la barre du haut**, en ligne, juste à gauche de la bouée : le doigt
   du tutoriel, le calendrier, les alertes. Au téléphone comme à l'ordinateur. La colonne de
   gauche disparaît : les pages d'onglet reprennent toute leur largeur (`ui/InfoRail.css`).
   - Ils sont à la hauteur de la bouée et ne touchent pas à la barre des compteurs : la barre du
     haut ne bouge pas d'un onglet à l'autre (ADR 0122).
   - Deux repères : 8 px entre eux et avant la bouée. Trois à la fois (une alerte, le tuto, le
     calendrier) : 4 px, pour que le jour reste lisible à 375 px ; sur un écran plus étroit que
     375 px, ils prennent alors la petite taille permise, 44 px (G-48), l'icône à 32 px (G-05).
   - Avant la bouée (les premiers paliers), ils prennent le coin droit.
   - Leur marque (le nombre) se pose au coin de la case, comme celle de la bouée. L'étape du tuto se
     lit depuis à côté de son drapeau, et ce drapeau passe avant les autres (ADR 0177).
2. **Ce qu'ouvre un repère se pose sous la barre**, à droite, sans voile. Sur une page d'onglet,
   la page descend de sa hauteur au lieu d'être cachée dessous : sa hauteur est mesurée dans
   `--rail-pop-room` (`ui/InfoRail.tsx`, `game/useRoom.ts`), et la rangée des rubriques épinglée
   descend d'autant quand la page a défilé. La cellule et la carte ne bougent pas (ADR 0097) : la
   bulle se pose devant elles, comme avant. Sur un écran large, la bulle se pose au bord droit de
   la page, jamais sur la cellule en petit.
3. **L'en-tête des pages d'onglet disparaît de l'écran** : « Planche … », le grand titre, le
   double filet et la phrase en italique (« Vos voisins, du plus proche au plus lointain. » aux
   Rivaux).
   - Le titre reste pour le lecteur d'écran : un `h2` caché, que la page garde pour nom
     (`aria-labelledby`) (`ui/PageHead.tsx`).
   - Les pages d'onglet commencent en haut, sous la rangée des rubriques, même courtes (l'Alliance
     hors alliance n'est plus centrée au milieu de l'écran).
   - Le bandeau d'arrivée de l'ADR 0125 se pose à cette place, en haut de la page.
   - Le « ? » de l'aide des pages d'Évoluer reste en haut à droite : sur la ligne du bandeau quand
     il est là (ADR 0125, inchangé), sinon seul, sur une ligne courte de 24 px ; sa zone à toucher
     garde 48 px et déborde au-dessus et au-dessous. Ouverte, sa phrase passe dessous, sur toute
     la largeur.
   - Les fiches (`ui/SheetFrame.tsx` hors d'un onglet) gardent leur titre : seules les pages
     d'onglet sont concernées.
4. **Une ligne serrée** : sur une page d'onglet, le contenu suit la rangée des rubriques à 16 px
   au lieu de 24. Rien d'autre n'est serré : chaque autre écart est celui d'un composant que ce lot
   ne touche pas.
5. **La règle G-46 de la charte** suit : le filet double de 3 px reste sous la barre du haut et
   sous le titre d'un écran qui en a un (la fin de saison, `.closing-title` ; la panne,
   `.crash-title`) ; il n'y a plus de titre de page d'onglet à souligner.
6. **Le code mort part** (règle C-04) : le numéro de planche (`page.plate`), la phrase des Rivaux
   (`rivals.list`), leurs textes en français et en anglais, le paramètre `plate` et la phrase
   `note` de `PageHead`, les styles de l'en-tête. Le contexte `PageFrame` ne porte plus qu'un oui
   ou un non : la fiche est-elle une page d'onglet.

## Lecture de Claude

- « mets le calendrier à coté de la bouée » : Claude a déplacé toute la colonne des repères, pas
  seulement le calendrier. Le doigt du tutoriel et les alertes sont de la même famille (ADR 0085) :
  laissés seuls à gauche, ils mangeaient la même colonne.
- « ce que tu arrives à optimiser pour le gain de place » : Claude lit la permission de retirer de
  l'écran tout l'en-tête des pages d'onglet, titre compris, et pas seulement « Planche » et la
  phrase : l'icône de l'onglet et la rubrique ouverte, à l'encre, disent déjà où l'on est. Le
  titre reste dit à voix haute (F-11).
- Sur un ordinateur, la bulle aurait pu se poser sous son icône, à droite ; elle y cacherait la
  cellule en petit (charte : « La cellule n'est jamais cachée »). Elle se pose donc au bord droit
  de la page, sous la barre.
- « Serrer les lignes » : Claude n'a serré que l'écart entre la rangée des rubriques et la page.
  Le reste (la liste des quêtes, la fiche du bas de l'arbre) relève de chaque écran, à reprendre
  un par un.

## Mesures

Partie du jour 20, sans défiler, en pixels depuis le haut de l'écran ; outil hors du dépôt,
photos et chiffres bruts dans `capture\gain-de-place\` (`outil\vues.cjs`, `mesures-avant.txt`,
`mesures-apres.txt`).

**Le haut du contenu de chaque onglet** (le premier élément de la page sous la rangée des
rubriques, hors titre et « ? ») :

| Onglet, page              | Téléphone 375 × 812 | Ordinateur 1280 × 800 |
| ------------------------- | ------------------- | --------------------- |
| Cellule                   | inchangé            | inchangé              |
| Carte (la goutte)         | inchangé (213)      | inchangé (175)        |
| Évoluer, tronc de l'arbre | 496 → 459           | 527 → 462             |
| Quêtes                    | 278 → 205           | 308 → 208             |
| Rivaux                    | 310 → 205           | 325 → 208             |
| Rivaux › défense          | 319 → 205           | 339 → 208             |
| Classement                | 278 → 205           | 293 → 208             |
| Alliance (hors alliance)  | 459 → 205           | 493 → 208             |

**L'arbre des évolutions et sa fiche collée en bas** (téléphone ; écart entre le bas du tronc et
le haut de la fiche, négatif quand la fiche le cache) :

| Cas                                  | Avant | Après |
| ------------------------------------ | ----- | ----- |
| Sans bandeau                         | 12    | 12    |
| Sans bandeau, une évolution en cours | −27   | 10    |
| Sans bandeau, le « ? » ouvert        | −6    | 12    |
| En arrivant du Plasmide              | 12    | 12    |
| Plasmide, une évolution en cours     | −22   | −14   |
| Plasmide, le « ? » ouvert            | −1    | 12    |

À l'ordinateur, l'écart reste de 12 px dans tous ces cas (avant : 12 ; une évolution en cours,
12). Sans défiler, l'arbre et sa fiche montent de 37 px au téléphone, de 65 à l'ordinateur.

**Le tronc de la recherche militaire** : au téléphone, il passe encore sous la fiche collée en bas
(tronc 503 → 539, fiche dès 506 ; avant : tronc 575 → 611, fiche dès 483) ; la page défile de
201 px au lieu de 297. À l'ordinateur, **il se voit** : 12 px au-dessus de la fiche (tronc
506 → 542, fiche dès 554 ; avant, caché : 591 → 627 sous une fiche dès 590).

**La barre du haut** : le compte, le jour et la bouée ne bougent pas (téléphone : 8, 60 → 161,
319 ; ordinateur : 8, 60 → 161, 1224), sur les sept onglets. Les repères : deux, de 207 à 311 au
téléphone ; trois, de 163 à 315 (le jour finit à 161) ; à 360 px, trois de 44 px, de 160 à 300.
Aucune page ne défile en largeur.

**Une bulle ouverte** (le calendrier, le tuto) : au téléphone, la rangée des rubriques descend de
135 à 212 (calendrier) ou 225 (tuto) ; rien n'est caché dessous.

## La mesure (C-17)

Aucun geste neuf : les repères gardent leurs gestes (`railAlerts`, `railTuto`, `railEvents`,
ADR 0085), le « ? » les siens (`foldHelp…`, ADR 0097), le bandeau le sien (`arrivalBand`,
ADR 0125). Ce lot déplace ce qui existe et retire de l'écran ce qui ne se touchait pas : il n'y a
rien de nouveau à compter. Si les repères en haut sont moins vus, `railTuto` et `railEvents` le
diront, comparés aux jours d'avant.

## Ce que cela coûte

- **Le titre de la page ne se lit plus à l'écran.** On lit où l'on est sur l'icône de l'onglet et
  de la rubrique ouverte ; un joueur qui ne devine pas une icône garde le doigt dessus (ADR 0089).
  Le lecteur d'écran dit toujours le titre.
- **Le haut de l'écran est plus chargé** : jusqu'à cinq cases sur la ligne du compte et du jour.
  À 375 px, trois repères laissent 2 px au jour ; plus étroit que 360 px (de rares téléphones),
  deux ou trois repères peuvent couvrir la fin du jour.
- **Une bulle ouverte fait descendre la page d'onglet**, même quand le tuto s'ouvre de lui-même à
  un nouvel objectif : la page bouge sous le doigt à ce moment-là. Sur la cellule et la carte,
  elle se pose devant, comme avant.
- **À l'ordinateur, la bulle n'est plus à côté de son icône** : elle se pose au bord de la page,
  sous la barre, à une centaine de pixels à gauche des repères.
- Dans l'océan, les repères restent sous la barre des compteurs de l'océan, comme la bouée et le
  compte : c'était déjà le cas avant.
- Le premier chargement ne change presque pas : les styles de l'en-tête partent, ceux des repères
  dans la barre arrivent (styles : 18,3 Ko avant, 18,4 Ko après, sur 20 ; code : 324,2 Ko sur 375).
