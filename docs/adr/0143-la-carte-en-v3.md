# ADR 0143 — La Carte en v3 : la coupe de l'océan

Date : 2026-12-19 · État : proposée (lot Carte de la refonte totale, branche `refonte-v3-carte`,
partie de `refonte-v3-cellule`). Les choix marqués « choix de Claude » attendent la validation du
propriétaire. Remplace, pour l'onglet Carte, la goutte (ADR 0090) et la grande carte de l'océan
(ADR 0091, 0130) ; change, dans la charte v3 (`docs/identite/charte.md`, ADR 0138), les règles
G-01 (l'écart des boutons gravés de la goutte et de l'océan est soldé), G-27 et G-29.

> **Remplacé en partie par l'ADR 0169** (23/12/2026) : la coupe laisse la place à la goutte, puis
> à l'océan vu d'en haut. Restent les fiches, la prévision, les trois couleurs, les icônes et leur « ? ».
> L'**ADR 0181** (24/12/2026) change le point 6 : 3, 5 ou 12 cellules nagent sur une route qui
> contourne les lieux, une bulle pour une récolte.

Changé en partie par l'ADR 0174 (23/12/2026) : aux points 5, 13 et 15, la prévision d'une fiche,
les mots de ses boutons et ce qu'on y compte.

## Contexte

Le prototype v3 (`refonte-ux\v3\carte.js`, `attaque.js`, hors du dépôt), validé par le
propriétaire, montre la carte comme une coupe verticale de l'océan : « deux fois plus d'espace,
moitié moins d'êtres », chaque être cerné de sa couleur (le monde, les autres joueurs, les alliés),
une fiche qui prévoit le combat, une marche avec son minuteur. Le propriétaire a rappelé, mot pour
mot : « la goutte devient l'océan quand celui ci s'ouvre au joueur ». Il a aussi demandé de ne pas
mélanger les styles : rien de l'ancien Atlas sur la carte.

## Décision

1. **Une seule vue, la coupe** (`ui/OceanCut.tsx`, chargée à la demande, règle F-15). Elle est
   faite d'éléments de page et de gravures (`public/monde/*.webp`, 256 points au plus), plus de
   PixiJS. Les zones s'empilent, la terre ferme en haut, les Abysses en bas, chacune à sa vraie largeur
   en cases (point 11). Avant le palier de l'océan, la coupe n'a que la zone du
   joueur, ses lieux et ses proies : c'est la goutte. Quand l'océan s'ouvre, les autres zones
   apparaissent au-dessus et au-dessous, et une carte le met en scène une fois
   (« La goutte devient l'océan »).
2. **Moitié moins d'êtres, de près.** De près et un peu plus loin, la coupe montre, de chaque
   sorte, les plus proches : 4 rivaux, 2 gisements, 1 prédateur, plus les lieux et les proies
   (`game/cutTargets.ts`, `CUT_LIMITS`). Une cible où une sortie est en route reste toujours
   visible. Le reste est dans le tableau, et dézoomée la coupe montre tout l'océan (point 17).
3. **Trois couleurs, toujours doublées d'un mot** (G-57) : `--pve` (le monde : lieux, proies,
   prédateurs, rivaux simulés), `--pvp` (un autre joueur), `--ally` (un allié). L'anneau de la
   gravure, la pastille de l'étiquette, la légende repliable, le haut de la fiche.
4. **La fiche d'une cible garde son contenu** (lieu, proie, prédateur, rival, gisement), coiffée de
   sa gravure et de qui elle est (`ui/TargetHead.tsx`, par le contexte `game/sheetLead.ts`).
5. **La prévision** (changée en partie par l'ADR 0174 : ses boutons, sa jauge et sa place)
   (`ui/TargetForecast.tsx`, `game/targetForecast.ts`) remplace les lignes
   « Chance » des fiches de chasse et d'attaque : le verdict, deux barres (votre attaque, sa garde),
   « Juste assez » (le plus petit groupe qui gagne, choisi d'un toucher), « Il vous manque N
   d'attaque, soit +k … » avec « Ajouter ». Toutes les forces viennent de `core` (`huntForce`,
   `forceAgainst`, `foePower`, `guardEstimate`), et qui l'emporte de `huntWins` et `raidWins`,
   les mêmes que le moteur : contre un rival simulé, ses branches du jour comptent ; contre un
   autre joueur, ses branches ne sont connues que du serveur. Il faut être strictement plus fort. Contre le monde, la garde est exacte. Contre un rival simulé non espionné, on garde
   la règle d'avant : sa fourchette, et « Assez au pire ». Contre un autre joueur, rien sans
   espionnage : « Espionner d'abord ». Espionné, la barre montre la défense de son rapport et la
   marge à elle, jamais un verdict sûr (« Juste assez » y marche depuis, sur la défense du rapport :
   ADR 0174, point 10) : le duel compte aussi ses branches,
   celles de l'attaquant et ses renforts, que le rapport ne voit pas (décision du propriétaire du
   18/12/2026, la garde exacte « pour les troupes ennemies type PNJ, genre PVE » ; T1-18). La prévision est donnée sans la bulle attrapée au combat,
   qui ne fait qu'ajouter.
6. **La marche** (changée en partie par l'ADR 0181) : la sortie en route trace un pointillé de la cellule à sa cible, le groupe avance
   dessus (au plus trois silhouettes, ADR 0107 ; le signe de la ressource pour une récolte), et un
   minuteur dit « arrivée 4 min », « au combat », « retour 3 min » (`game/cutTrips.ts`,
   `ui/CutTrips.tsx`). Seules les sorties du joueur y sont dessinées, sans cerne : le pointillé qui
   part de sa cellule dit le camp (corail à l'aller, or au retour), et une attaque qui vient se dit
   par la bande de l'attaque. Le cerne double de l'ennemi, écart compté à G-46 « jusqu'au lot
   Carte », disparaît avec l'ancienne carte : l'écart est soldé.
7. **La remontée** : en haut de la zone du joueur, la carte du seuil dit ce qu'il y a au-dessus et
   ouvre la fiche de la remontée (le seul endroit d'où l'on remonte) ; son refus dit ce qui manque.
   Après une remontée, la coupe part de l'ancienne zone, monte jusqu'à la nouvelle, et une carte
   la fête : nom de la zone, richesse, garde (`ui/CutMomentCard.tsx`).
8. **Le tableau** : un appui long sur sa cellule (ou le clic droit, la touche Menu, Maj+F10)
   ouvre le menu de la carte : « Voir en tableau », et « Déménager vers les eaux riches » quand il
   y en a dans sa zone. Le tableau liste toutes les cibles (`TABLE_LIMITS`), triées par trajet ou
   par garde, avec ce que donnerait toute l'armée. Une ligne d'astuce dit le geste tant qu'il n'a
   pas servi (G-19). La vue choisie est retenue sur l'appareil (`o27.coupe.v1`, F-19).
9. **Les zones sont une eau sombre, comme la lame** (ADR 0151, réponse du propriétaire du
   19/12/2026 : « le fond type aquatique sombre ») : une marche par zone (`--cut-water-0..4`), des
   Abysses presque noires à la Zone éclairée, puis la terre ferme, sombre et chaude, jamais un
   dégradé lisse (G-29) ; tout ce qui se lit est sur une étiquette (`--cut-pill`). Votre cellule y
   est la cellule en petit, une membrane et un noyau de votre teinte dans l'anneau signature
   (`game/cutCell.ts`), puisque sa gravure a été refusée (ADR 0151). Le propriétaire l'a validée
   le 20/12/2026 : « oui ». Les boutons de la carte sont
   au trait (`ui/LineIcon.tsx` : `cell`, `rise`, `route`, `defense`, `zoomIn`, `zoomOut`,
   `cycle`, `goto`, `help`) : l'écart G-01 des boutons gravés de la goutte et de l'océan est soldé.
10. **« Voir sur la carte » depuis un rapport** (ADR 0063) : l'onglet Carte s'ouvre ; si un être
    visible sur la coupe est sur cette case, sa fiche s'ouvre (`targetAt`). Sinon, l'océan ouvert,
    la coupe se pose sur la case et la marque, comme « Aller à » (point 11.3) ; dans la goutte, elle
    reste sur votre cellule (`OceanCut.tsx`, `useFocusSpot`).

11. **Les outils de la grande carte reviennent, dans la coupe** (réponse du propriétaire du
    20/12/2026 : « On garde le 12345 et le 6 ok »). La coupe devient une vraie carte : elle
    déroule l'océan autour du centre, comme on ouvre une orange. En largeur, le chemin le long de
    votre cercle ; en hauteur, la distance au centre, la terre en haut, les Abysses en bas
    (`game/cutLayout.ts` : `planeFrame`, `toPlane`, `toCell`). Les bandes restent droites et
    empilées ; leur hauteur est leur vraie largeur en cases. Rivaux, gisements et prédateurs sont
    posés à leur case ; deux cibles voisines s'écartent juste assez pour ne pas se cacher
    (`spreadOut`), leur fiche dit la vraie case. Lieux et proies, qui n'ont pas de case, prennent
    la place libre la plus proche de vous, dans votre zone. Ces outils n'existent qu'une fois
    l'océan ouvert ; dans la goutte, la coupe ne bouge pas.
    1. **Zoom et pincement** (`game/cutZoom.ts`, `game/useCutView.ts`) : deux doigts, Ctrl et la
       molette, les touches + et −, et deux boutons ronds aux bouts de la jauge. Un doigt fait
       défiler dans les deux sens. Le point sous les doigts reste sous les doigts. De près,
       gravures et noms ; plus loin, les gravures seules ; de loin, tout l'océan en points (point 17), et la ligne
       d'astuce dit « Agrandissez pour toucher un organisme ou un gisement. ».
    2. **La règle** (`ui/CutRuler.tsx`) : au bord haut et au bord droit, des crans et des nombres
       qui disent la distance à votre cellule, en cases, recalculés à chaque zoom (pas de 2, 5, 10,
       20 ou 50, au moins 64 points entre deux). Des graduations, pas des traits sur l'eau (G-46).
    3. **Aller à des coordonnées** (`ui/CutGoTo.tsx`) : un bouton rond du coin ouvre un champ
       (« 12 E 40 N », la lecture de l'ancienne carte, `readCoords`) ; « Montrer » pose la coupe
       sur la case et la marque d'un cercle pointillé avec ses coordonnées (`ui/CutMarks.tsx`).
       Une case marquée où l'on peut déménager se touche : « Se déplacer ici ». C'est aussi le
       chemin au clavier du choix d'une case (G-19).
    4. **Les calques** (`game/mapFilter.ts`, repris de l'ancienne carte) : dans la légende
       ouverte, au même endroit que ce qui dit les couleurs, quatre interrupteurs — mes marches,
       alliés (avec une alliance), rivaux, gisements. Un calque éteint se lit sur la légende
       fermée : « 3/4 ». Les lieux, les proies et votre cellule restent toujours.
    5. **Choisir une case libre** : un appui long sur l'eau (ou le clic droit) ouvre la fiche du
       déménagement sur cette case, la même qu'avant (`ui/MoveSheet.tsx`), avec son coût, son
       trajet et son refus. Le menu garde « Déménager vers les eaux riches », et les eaux riches de
       la semaine sont écrites sur l'eau. La ligne d'astuce dit le geste tant qu'il n'a pas servi
       (`picked` dans `o27.coupe.v1`).
12. **Les événements de zone restent hors de la carte** (même réponse, « le 6 ok ») : rubrique
    Événements et alertes.

13. **Des icônes à la place des mots** (changé en partie par l'ADR 0174 : dans une fiche d'envoi, « Juste assez » et « Espionner » s'écrivent sur leur bouton, « Aucune cellule » et « Garde inconnue » à côté de leur icône, et la bulle ne se montre que si elle change l'issue) (règle du propriétaire du 20/12/2026 : « Pour les rapports
    et en règle générale, on doit mettre des icônes à la place des mots. Un petit point
    d'interrogation pour que les gens comprennent ce que sont tous ces icônes (au cas où) et les
    chiffres et basta. Ça laisse de la place et c'est plus simple. Notre design est bien plus
    épuré »). Sur la carte, une icône au trait et un chiffre remplacent la phrase ; le nom est dit à
    voix haute (`aria-label`, ou une phrase cachée à l'écran), jamais écrit :
    - la fiche d'une cible : le verdict en icône (`won`, `beaten`, `maybe`, `spy`) et sa marge
      signée (« +12 », « −3 ») ; les deux barres sous `attack` et `defense` ; ce qui manque en
      chiffres (« −6 », « +2 » et la cellule fille à ajouter) ; trois boutons ronds : le plus
      petit groupe qui gagne (`fit`), ajouter (`add`), espionner (`spy`). Plus de « Prévision »,
      de « Juste assez » ni de « Il vous manque… » à l'écran ;
    - le minuteur d'une marche : l'aller, le combat ou le retour en icône (`approach`, `clash`,
      `homeward`) et le temps ; le repos d'une cible (`rest`) ;
    - le tableau : la forme de son camp (un rond, un losange, un anneau, qui doublent la couleur,
      G-57), le verdict en icône, les tris en boutons ronds ;
    - le menu de la carte : trois boutons ronds (`table`, `map`, `relocate`) ;
    - les outils : la règle sans unité, « Aller à » en icône (le champ montre l'exemple
      « 12 E 40 N », une erreur est une alerte et ce qu'il faut écrire), les calques en icônes ;
      votre cellule n'a plus d'étiquette « Vous ».
      Un petit « ? » rond, en haut à gauche, remplace la légende repliée : il dit qui est qui, nomme
      chaque icône (`game/cutIcons.ts`) et porte les
      calques ; un calque éteint s'y lit en chiffres (« 3/4 »). Il ne nomme que ce qui existe déjà à
      l'écran à ce palier (F-03, `namesAt`) : ni l'espionnage, ni les gisements, ni « Aller à »
      dans la goutte. Les icônes ajoutées sont au trait, dans `ui/LineIcon.tsx`, une par rôle (G-04,
      vérifié par un test) : le zoom a sa loupe (`zoomIn`, `zoomOut`), distincte d'« Ajouter »
      (`add`) ; la récolte d'un lieu a la sienne (`harvest`), distinct des gisements
      (`deposit`) ; le calque « mes marches » a sa trace (`march`), distincte de l'aller
      (`approach`) ;
    - les cartes : le seuil dit la zone au-dessus, sa richesse (`rich`, « ×1,4 ») et sa garde
      (`defense`, « ×1,3 »), et ouvre la remontée d'un bouton rond (`rise`) ; la zone fermée dit
      le jour où elle s'ouvre (`day`, le jour de la saison comme dans l'en-tête) et sa richesse ;
      la carte de la remontée, le nom de la zone et ses deux chiffres, et deux boutons ronds
      (`map` : explorer, `cell` : votre cellule) ; le haut de la fiche d'une cible, la forme
      de son camp (« Le monde · proie » n'est dit qu'à voix haute) ;
    - la bulle (ancien jeu, « si vous attrapez la bulle ») revient dans la prévision : l'icône
      `strike`, son gain (« +25 % » contre un rival, « +100 % » à la chasse, lus dans les
      chiffres du jeu) et le verdict qu'elle donnerait. Elle s'attrape d'un geste d'adresse pendant
      le combat : du talent, pas du hasard (ADR 0018). La force avec la bulle vient de `core`
      (`huntForce`, `raidForce` avec `struck`).
      La couleur d'un camp n'est jamais seule (G-57) : la forme du point ou de l'anneau le dit (un
      rond pour le monde, un losange pour un autre joueur, un anneau pour un allié). L'icône au
      trait du camp, d'abord posée sous le nom et au coin de l'anneau, est retirée de la carte,
      de son tableau, du haut de la fiche et du « ? », qui ne montre plus que la forme
      (G-01 ; propriétaire, 21/12/2026 : « 7.Non, mettons un effet de transparence sur ce qui est
      devant et on voit donc ce qui est derrière. », ADR 0152) : une étiquette posée devant une
      autre devient transparente. Restent écrits : le nom des
      zones et des cibles, les lignes d'astuce, qu'exige G-19 tant que le geste caché n'a pas servi,
      l'objectif de la saison, et les refus, qui disent ce qui manque (G-38). Les textes qui ne
      servent plus sont retirés de `@o27/data`.
14. **Une icône, un sens, sur la carte comme dans les rapports** (fusion avec l'ADR 0146, G-60,
    G-04) : la carte prend les icônes des rapports quand le sens est le même : `won` et `beaten`
    pour le verdict, `defense` (la tour, puisque le bouclier est la Paroi) pour la garde,
    `strike` pour la bulle, `approach`, `clash` et `homeward` pour l'aller, le combat et le
    retour d'une marche, `cell` pour votre cellule (l'épingle, `place`, dit où était l'autre
    camp), et les mêmes `attack`, `spy`, `ally`, `harvest`. Le « ? » de la carte se referme à
    Échap et rend le focus au « ? », comme celui des rapports (`game/useLegend.ts`).
15. **Mesurer** (C-17) : le menu de la carte ouvert et chacune de ses entrées, le tableau trié ou
    une cible ouverte depuis lui, les trois boutons de la prévision (depuis l'ADR 0174, « Juste
    assez » se compte à l'envoi, par `partyJust` ; `forecastJust` n'est plus envoyé), une case choisie sur l'eau
    (`cutMenu`, `cutMenuTable`, `cutMenuCut`, `cutMenuMove`, `cutTableSort`,
    `cutTableTarget`, `forecastJust`, `forecastAdd`, `forecastSpy`, `cutPickCell`), à côté
    de « Aller à » (`goTo`) et des calques (`mapFilter`).
16. **L'appui long sur la carte** (le propriétaire, le 20/12/2026 : « j'aime l'idée de l'appuie
    long ! ») : sur votre cellule, il ouvre le menu de la carte ; sur l'eau, il propose de
    déménager sur cette case. La règle G-19 de la charte s'élargit à la carte : une ligne d'astuce
    le dit tant qu'il n'a pas servi, et un autre chemin y mène (le clic droit et la touche Menu
    pour le menu ; « Aller à » et la case marquée pour déménager).
17. **Tout l'océan, dézoomé** (le propriétaire, le 20/12/2026 : « tout l'océan dezoomé ») : de
    près et un peu plus loin, la coupe garde sa vue allégée (point 2). Dézoomée, elle montre tous
    les êtres de l'océan, chacun à sa vraie case (`game/cutCrowd.ts`, `ui/CutCrowd.tsx`) : un
    point dont la forme dit le camp. Trop serrés pour se lire, ils se regroupent en une pastille
    qui dit combien ils sont, avec la forme du camp quand tous en sont ; aucun n'est retiré, et
    deux points restent à 36 points d'écran au moins l'un de l'autre (vérifié par un test sur
    l'océan entier). Votre cellule n'est jamais cachée ni touchée : un point trop près d'elle est
    posé au bord d'un cercle de 50 points autour de son anneau, sans être retiré (testé aussi).
    La liste des êtres n'est calculée qu'à ce zoom, et refaite seulement quand sa clé change
    (`beingsKey` : la minute, qui porte le jour, la zone et la case, les calques), pas aux quatre
    tics par seconde de la partie ; le regroupement n'est refait qu'au changement de zoom ou de
    cette liste (F-16, testé). Un millier d'êtres donne quelques centaines de points.

## Ce qui disparaît

L'ancienne grande carte en PixiJS ; ses outils reviennent dans la coupe (point 11), sauf les
événements de zone posés sur la carte (point 12). Fichiers retirés : `ui/MapView.tsx`,
`ui/WorldView.tsx`, `cell/MapCanvas.tsx`, `cell/OceanCanvas.tsx`, `cell/land.ts`,
`cell/oceanHome.ts`, `cell/oceanMove.ts`, `cell/oceanTrails.ts`, `game/oceanScene.ts`,
`game/worldView.ts`, `game/glyphsMap.ts`, `game/huntVerdict.ts`, `ui/DropButtons.tsx`,
`ui/DropLegend.tsx`, `ui/CoordsGo.tsx` (sa lecture des coordonnées reste), `ui/MapFilterBar.tsx`,
`ui/MoveMarks.tsx`, `ui/EventMarker.tsx`, `ui/WorldButtons.tsx`, `ui/WorldRuler.tsx`,
`ui/LensGlyphButton.tsx`, `ui/TroopMarch.tsx`, `ui/FoeMark.tsx`, leurs feuilles de style et leurs
tests ; les règles mortes de `theme/app.css`.

## Aucune règle de jeu ne change

Ni le moteur, ni le serveur, ni la table de déblocage, ni un chiffre d'équilibrage. La coupe ne
fait que montrer moins d'êtres à la fois ; leur nombre et leur place dans le monde restent ceux du
moteur. La prévision lit les fonctions du moteur.

## Fichiers

- Logique, testée : `game/cutIcons.ts`, `game/cutTargets.ts`, `game/cutLayout.ts`, `game/cutScene.ts`,
  `game/cutTrips.ts`, `game/cutMemory.ts`, `game/cutZoom.ts`, `game/mapFilter.ts`, `game/cutMenu.ts`, `game/cutText.ts`,
  `game/targetForecast.ts`, `game/cutCell.ts`, `game/mapFocus.ts`
  (`useFocusSpot`), `game/tutorialMarks.ts` (les repères des tutos de la carte).
- Crochets d'écran : `game/useWaterHold.ts` (ses fonctions simples, `onWater`, `waterHandlers` et
  `localPoint`, le point touché, sont essayées dans `useWaterHold.test.ts`, règle F-22),
  `game/useCutView.ts` (son atterrissage, essayé dans `useCutView.test.ts` ; le zoom est dans
  `cutZoom.ts`), `game/useCut.ts`, `game/useCutCamera.ts` (qui ne font que poser des états et
  des écouteurs) ; `game/sheetLead.ts` (un contexte, il va avec les écrans).
- Écrans : `ui/OceanCut.tsx`, `ui/CutLame.tsx`, `ui/CutRuler.tsx`, `ui/CutGoTo.tsx`,
  `ui/CutMarks.tsx`, `ui/MoveSheet.tsx`, `ui/CutBand.tsx`, `ui/CutMine.tsx`, `ui/CutYou.tsx`,
  `ui/CutSeuil.tsx`, `ui/CutFacts.tsx`, `ui/CutTrips.tsx`, `ui/CutControls.tsx`, `ui/CutLegend.tsx`,
  `ui/CutDepth.tsx`, `ui/CutMenu.tsx`, `ui/CutTable.tsx`, `ui/CutSheets.tsx`,
  `ui/CutTargetSheet.tsx`, `ui/CutMomentCard.tsx`, `ui/TargetHead.tsx`, `ui/TargetForecast.tsx`,
  `ui/PlaceSheet.tsx` (sortie de `MapView.tsx`), `ui/PreySheet.tsx`, `ui/RivalsView.tsx`
  (`RivalSheet`), `ui/SheetFrame.tsx`, `ui/AutoHarvestButton.tsx`, `ui/LineIcon.tsx`.
- Styles : `ui/OceanCut.css`, `ui/CutChrome.css`, `ui/CutTable.css`, `ui/TargetForecast.css`,
  `ui/CutMomentCard.css`.
- Textes : `packages/data/src/i18n/fr/cut.ts`, `en/cut.ts` ; gestes mesurés : `packages/data/src/gestures.ts`.
- Gravures : `packages/client/public/monde/` (lieux, gisements, proies, prédateurs, rivaux).

## Le piège 14 du livre de règles

La revue de cette Carte (point T1-1 : des couches et des légendes visibles avant leur palier) a
fait ajouter un piège à `docs/regles/pieges.md` (ADR 0133, décision 4) : **14. Une mécanique
visible avant son déblocage** (règles F-03 et B-23). Aucune règle nouvelle : le piège renvoie aux
règles existantes et dit comment attaquer son travail avant la revue.

## Questions au propriétaire

- Contre un rival simulé non espionné, la fiche donne sa fourchette et « Assez au pire » (règle
  d'avant). Le prototype disait « Juste assez » contre tout le monde : faut-il rendre la garde des
  rivaux simulés exacte sans espionnage ? Ce serait une règle de jeu.
