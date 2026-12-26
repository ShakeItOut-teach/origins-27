# ADR 0130 — Les décisions du propriétaire : la rangée d'onglets fixe

Date : 2026-12-16 · État : acceptée (demande et choix du propriétaire du 16/12/2026).
Remplace, au point 5 de l'ADR 0098, « épinglée en haut de la page quand elle défile » (elle est
fixe, elle ne défile plus du tout) et « Sur la carte, elle reste posée en bas » ; au point 1 de
l'ADR 0097, la raison des 56 px gardés sous la planche, « la rangée des rubriques de la carte »
(ils restent dans le calcul, pour que la planche ne bouge pas là où rien ne la couvre) ; au point 2 de l'ADR 0128, « Sur une page d'onglet, la page descend de sa
hauteur au lieu d'être cachée dessous », la mesure `--rail-pop-room` et « la rangée des rubriques
épinglée descend d'autant quand la page a défilé ». L'ADR 0062, qui a fait les rubriques, ne disait
pas où poser leur rangée : sa place est dite ici.

Changé en partie par l'ADR 0138 (19/12/2026) : la rangée fixe des rubriques disparaît ; l'ADR 0172
(23/12/2026) l'a rétablie : les pages d'un onglet sont dans une seule rangée, fixe en haut.

Remplacé pour la grande carte de l'océan par l'ADR 0143 (19/12/2026) ; l'ADR 0169 (23/12/2026) est
revenu à l'océan vu d'en haut.

## Contexte

Le 16/12/2026, juste après avoir vu le gain de place (ADR 0128), le propriétaire a écrit, mot pour
mot :

> « il y a aussi la barre du haut d'onglets qui n'est pas fixée quel qu'en soit l'écran... Ca doit
> rester fixe et aligné »

C'est la rangée des rubriques, sous la barre des compteurs (`ui/RubricBar.tsx`). Claude lui a
demandé : « Rangée d'onglets du haut : sur la carte, elle est aujourd'hui posée en bas de l'écran,
au-dessus de la barre des onglets. On la remonte en haut, au même endroit que sur toutes les autres
pages ? ». Il a choisi la réponse proposée :

> « En haut partout (Recommandé) »

C'est-à-dire : même place, même largeur sur toutes les pages, carte comprise ; l'océan garde tout
l'écran et passe dessous.

Une fois la rangée fixée, Claude lui a demandé : « quand vous ouvrez le calendrier ou le tutoriel,
leur bulle se pose maintenant PAR-DESSUS la rangée et la cache presque entière au téléphone, le
temps qu'elle est ouverte. Ça vous va ? ». Il a répondu, le 16/12/2026 :

> « Oui, par-dessus (Recommandé) »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Les mesures avant

Partie du jour 20, chaque onglet à rubriques et chaque rubrique, en haut de page et après un
défilement de 400 px, puis avec une bulle de repère ouverte. En pixels : gauche, haut, largeur ;
la rangée fait 54 px de haut partout. Outil hors du dépôt, chiffres bruts et photos dans
`capture\rangee-onglets-fixe\` (`outil\mesure.cjs`, `mesures-avant.txt`, `mesures-apres.txt`).

| Cas                                               | Téléphone 375 × 812 | Ordinateur 1280 × 800 |
| ------------------------------------------------- | ------------------- | --------------------- |
| Page d'onglet, en haut                            | 16, 135, 343        | 320, 138, 640         |
| La même, défilée                                  | 16, **127**, 343    | 320, **130**, 640     |
| Évoluer (4 rubriques), Rivaux et Défense, en haut | 16, 135, 343        | **410**, 138, **460** |
| Les mêmes, défilées                               | 16, 127, 343        | 410, 130, 460         |
| Carte (goutte, océan, Événements, Calendrier)     | **12, 686, 351**    | 320, **730**, 640     |
| Bulle ouverte (calendrier), en haut               | 16, **212**, 343    | 320, **215**, 640     |
| Bulle ouverte, défilée                            | 16, 204, 343        | 320, 207, 640         |
| Bulle du tuto, en haut                            | 16, **225**, 343    | 320, **228**, 640     |

Cinq écarts :

1. **Défiler la faisait monter de 8 px** : en haut de page, elle était à sa place dans la page ;
   épinglée (`position: sticky`), elle se collait 8 px plus haut.
2. **À l'ordinateur, elle rétrécissait au-dessus de la recherche et des rivaux** : 460 px au lieu
   de 640, décalée de 90 px (une règle à part, `.rubrics:has(+ .research, + .rivals)`).
3. **Sur la carte, elle était en bas**, à 686 px au téléphone et 730 à l'ordinateur, et plus large
   au téléphone (351 px au lieu de 343).
4. **Une bulle ouverte la faisait descendre** de 77 px (calendrier) ou 90 px (tuto), la page avec.
5. Sur les pages Événements et Calendrier de la carte, le contenu était centré au milieu de
   l'écran, et non en haut comme sur les autres pages d'onglet.

## Décision

1. **La rangée des rubriques est fixe**, au même pixel et à la même largeur sur toutes les pages
   (`position: fixed`, `ui/RubricBar.css`), au téléphone comme à l'ordinateur, quel que soit
   l'onglet ou la rubrique ouverte, qu'on ait défilé ou non : juste sous la barre des compteurs,
   8 px plus bas. La page défile dessous ; elle s'écarte de la hauteur mesurée de la rangée
   (`--rubrics-room`, `game/useRoom.ts`).
2. **Une seule largeur**, la même pour toutes les pages : la page sans ses bandeaux sur un écran
   large, 640 px au plus (`min(100% - 2 * var(--page-side, var(--space-4)), 640px)`). La règle de
   460 px au-dessus de la recherche et des rivaux disparaît.
3. **Sur la carte aussi, en haut.** La variante posée en bas (`docked`, `.is-docked`) disparaît.
   - L'océan garde tout l'écran, jusqu'à la barre des onglets, et passe dessous ; la rangée est
     devant lui, au rang de la barre des onglets (`--layer-tabs`).
   - Devant l'océan, la barre des compteurs est plus basse (une ligne, ADR 0091). La rangée ne
     monte pas pour autant : elle garde la hauteur qu'a cette barre sur le papier, mesurée là
     seulement (`--counters-paper-room`, `onPaper`, `game/useRoom.ts`).
   - Les boutons de l'océan (la goutte, les événements, les calques à gauche ; Remonter, Aller à…
     à droite) commencent 8 px sous la rangée, au lieu d'être cachés dessous
     (`--world-controls`, `ui/WorldView.css`, `ui/CoordsGo.css`, `ui/Filters.css`).
   - La goutte ne bouge pas avec la rangée : elle reste à la même place que la cellule au
     microscope (ADR 0097), avec le même calcul qu'avant, 56 px compris. Elle ne descend que là
     où la rangée la couvrirait (`--lens-clear`, `theme/plate.css`) : à l'ordinateur et sur un
     téléphone court, pas sur un téléphone de 812 px de haut.
   - Le bandeau d'arrivée (ADR 0125) reste en bas sur la carte, juste au-dessus de la barre des
     onglets, à la largeur de la rangée. Il était déjà posé sur les boutons du zoom (− et +) et
     sur la ligne du lieu de l'océan, qui étaient cachés dessous : ils montent maintenant de sa
     hauteur et de ses écarts (`--dock-room`, qui ne sert plus qu'à lui : `--touch` et deux
     fois 8 px).
   - Les pages Événements et Calendrier de la carte commencent en haut, comme les autres pages
     d'onglet.
4. **Une bulle de repère ouverte se pose par-dessus** la rangée et la page, comme elle le faisait
   déjà sur la cellule et la carte : plus rien ne descend (choix du propriétaire du 16/12/2026,
   voir le contexte). La mesure de sa
   hauteur (`--rail-pop-room`, `POP_ROOM`) et la règle qui faisait descendre la page et la rangée
   partent (règle C-04).
5. **Un tuto ne fait plus défiler pour montrer une rubrique** : la rangée est une barre qui ne
   défile pas, comme les compteurs et les onglets (`FIXED_BARS`, `game/tutorialReveal.ts`).
6. **Les tests** : `ui/RubricBar.test.ts` (une seule règle dit la place et la largeur de la
   rangée, elle est fixe, sans variante en bas ; la rangée rendue est la même sur la carte, les
   quêtes et les rivaux, trouvée par son `data-testid`), `ui/InfoRail.test.ts` (la bulle ne fait
   rien descendre, elle est devant la rangée), `game/useRoom.test.ts` (la barre des compteurs ne
   se mesure que sur le papier, et l'océan se reconnaît sans `:has`, qu'un vieux navigateur ne
   connaît pas), `ui/WorldControls.test.ts` (les boutons de l'océan partent de
   `--world-controls`, qui compte la barre des compteurs sur le papier, la rangée et le haut de
   l'océan ; le zoom et le lieu montent de `--dock-room`, donné par le bandeau sur la carte),
   `theme/plate.test.ts` (la planche ne commence jamais au-dessus du bas de la rangée),
   `game/tutorialReveal.test.ts`.

## Lecture de Claude

- Claude a choisi la place que la rangée avait quand la page était défilée (8 px sous la barre
  des compteurs) plutôt que celle d'une page en haut (16 px) : c'est celle que le joueur voyait le
  plus, et la bulle d'un repère se pose déjà à cette hauteur. Le contenu des pages d'onglet monte
  donc de 8 px.
- Devant l'océan, entre la barre des compteurs (plus basse) et la rangée, l'océan se voit sur une
  bande d'environ 60 px au téléphone. C'est le prix de « même place ».
- La planche de la goutte et du microscope : Claude garde le calcul d'avant, 56 px compris, pour
  qu'elle ne bouge pas là où rien ne la couvre ; elle commence au moins 64 px sous le haut de la
  page pour ne jamais passer sous la rangée. À l'ordinateur, elle descend donc un peu, sur
  l'onglet Cellule aussi, pour rester à la même place que la goutte.
- Le bandeau d'arrivée sur la carte : en haut, sous la rangée, il aurait caché le haut de la
  goutte et les boutons de l'océan. Claude l'a laissé en bas.

## Les mesures après

Mêmes cas, même partie. La rangée est **partout** à :

| Écran                 | Gauche | Haut | Largeur | Hauteur |
| --------------------- | ------ | ---- | ------- | ------- |
| Téléphone 375 × 812   | 16     | 127  | 343     | 54      |
| Ordinateur 1280 × 800 | 320    | 130  | 640     | 54      |

Sur les 6 onglets à rubriques et leurs 24 rubriques, en haut et défilées ; dans l'océan ; avec le
calendrier ouvert (en haut et défilé) ; avec la bulle du tuto ; en arrivant des Cils.

- **La goutte et le microscope** restent à la même place l'une que l'autre : téléphone 210,6
  (inchangé), ordinateur 202 (avant 173). La rangée finit à 181 au téléphone, 184 à l'ordinateur :
  la planche commence 29 px sous elle au téléphone, 18 px à l'ordinateur.
- **L'océan** va jusqu'à la barre des onglets (722 px de haut au téléphone, avant 666 ; 774 à
  l'ordinateur, avant 718). Ses boutons de gauche commencent à 189 au téléphone, sous la rangée ;
  avant, ils étaient de 76 à 247, là où passe maintenant la rangée.
- **Le bandeau d'arrivée** sur la carte : 692 → 740 au téléphone (avant 628 → 676), 744 → 792 à
  l'ordinateur ; le zoom et la ligne du lieu sont au-dessus de lui.
- **Les bulles** : calendrier 127 → 196, tuto 127 → 209 au téléphone, devant la rangée.
- Le contenu d'une page d'onglet commence à 197 au téléphone (avant 205), 200 à l'ordinateur
  (avant 208).

## La mesure (C-17)

Aucun geste neuf : la rangée garde ses gestes (`rub…`, ADR 0062), les repères les leurs
(ADR 0085), les boutons de l'océan les leurs. Ce lot déplace ce qui existe ; il n'y a rien de
nouveau à compter.

## Ce que cela coûte

- **Une bulle ouverte cache la rangée** dessous, au téléphone presque entière (la bulle fait
  340 px de large), le temps qu'elle est ouverte : le propriétaire l'a choisi. On la referme d'un
  toucher ailleurs ou d'Échap, comme avant ; un tuto qui s'ouvre de lui-même se referme s'il
  cache la rubrique qu'il montre (ADR 0092).
- **À l'ordinateur, la rangée au-dessus de la recherche et des rivaux est plus large que la page**
  (640 px pour une page de 460) : c'est le prix d'une seule largeur.
- **À l'ordinateur, la cellule au microscope descend** de 29 px, sur l'onglet Cellule aussi, pour
  rester à la place de la goutte sous la rangée ; de même sur un téléphone plus court que
  812 px. Au téléphone de 812 px, rien ne bouge.
- **La place du bandeau d'arrivée est écrite, pas mesurée** (`--dock-room` : `--touch` et deux
  fois 8 px). Le bandeau fait 48 px (`--touch`) et ses deux lignes au plus y tiennent (ADR 0125) ;
  s'il grandissait un jour, le zoom de l'océan passerait en partie dessous. Le mesurer demandait
  de faire du bandeau un composant à état, pour peu de chose.
- **Devant l'océan**, une bande d'océan reste visible entre les compteurs et la rangée, et les
  boutons de l'océan descendent d'environ 110 px au téléphone.
- **Une mesure de plus** : la hauteur de la barre des compteurs sur le papier
  (`--counters-paper-room`). Si le jeu s'ouvrait directement sur l'océan, sans être passé par le
  papier, la rangée se poserait sous la barre de l'océan, et les boutons de l'océan avec elle :
  rien ne serait caché. Le jeu s'ouvre toujours sur la cellule.
- Le premier chargement ne grossit pas : styles 18,4 Ko avant, 18,3 Ko après, sur 20 ; code 324,3 Ko
  sur 375.

## Ce qui change ailleurs

- **La charte** (`docs/identite/charte.md`, § 6) : le composant « Onglets » (la rangée est fixe, au
  même pixel et à la même largeur partout, carte comprise), « Repère » (la bulle se pose devant,
  rien ne descend), « Bandeau d'arrivée » (en bas sur la carte, au-dessus de la barre des
  onglets). Aucune règle G n'est touchée : la rangée garde ses cases de 52 px et plus de 44 de
  large (G-48), son filet (G-46) et ses icônes (G-05).
- **Les ADR 0097, 0098 et 0128** disent dans leur en-tête ce que celui-ci remplace ; l'ADR 0062
  renvoie ici pour la place de la rangée.
- Le constat M8 de l'audit du 07/12/2026 (« La barre des rubriques est en haut dans « Évoluer »,
  en bas dans « Carte » ») est réglé.
