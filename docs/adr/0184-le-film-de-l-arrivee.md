# ADR 0184 — Le film de l'arrivée

Date : 2026-12-25 · État : acceptée pour le film et sa place (propriétaire, 25/12/2026) ; les points
marqués « Choix de Claude » restent à confirmer (branche `film-accueil`).
Remplace, dans l'ADR 0147, le premier écran de l'arrivée (décision 1 : l'objectif devant un APEX), et,
dans l'ADR 0159, les deux derniers paragraphes de l'accroche. La descente et la naissance ne changent
pas.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le propriétaire a demandé qu'une vidéo du vrai jeu remplace l'image de l'APEX au premier écran. Il a
vu et corrigé plusieurs montages. Le 25/12/2026 : « Sauté toute la partie du tournois c'est pas assez
dynamique. Et les héros du début sont pas dynamiques voir même coupés » ; puis, sur le montage
refait : « Le film est top maintenant on peut le mettre en ligne ».

Le film accepté dure 63,6 s, en 720 × 1560, pour 6,1 Mo. Il ne porte aucun texte : la page les pose.

## Décision

1. **Le film remplace l'APEX au premier écran** (`ui/ArrivalFilm.tsx`) : plein écran au téléphone, une
   colonne à gauche sur un écran large ; les six étapes en bas, l'une après l'autre ; sept gros titres
   blancs au milieu ; la phrase « 500 joueurs qui ne veulent qu'une chose : être **LE** plus fort. » ;
   « C'est parti », touchable dès la première seconde.
2. **Un texte et un instant, un seul endroit.** Les textes : `@o27/data/arrival-film`, français et
   anglais, chargés avec cet écran. La fin du film dit une phrase en quatre morceaux : elle s'écrit
   d'un bloc, une barre entre les morceaux, et l'écran sans film la montre entière (F-07). Les 27 jours
   et les 499 autres viennent des données. Les instants et les tailles : `game/arrivalFilm.ts`.
3. **Le film ne retarde rien.** L'écran reste chargé à la demande. L'image d'attente (30 Ko) paraît
   d'abord ; le film n'est demandé qu'une fois la page chargée et le navigateur au repos. Un joueur déjà
   né ne passe pas ici, donc ne télécharge rien.
4. **Tout échec mène à la page sans film** : une image, les six étapes, la phrase de fin entière, la même
   phrase et le même bouton. Le film n'est pas même demandé avec les données économisées, un réseau 2g
   ou 3g, ou « réduire les animations ». Il laisse la place si le navigateur le refuse, si le fichier ne
   vient pas, ou s'il n'avance plus pendant huit secondes, au départ comme en route. Les huit secondes
   repartent quand le film est demandé ; une page qui n'a pas fini de charger en huit secondes passe
   aussi à la page sans film, sans demander le film. Réseau faible, données économisées ou film
   abandonné en route : c'est l'image d'attente (30 Ko), déjà là quand le film a été tenté.
5. **Le son.** Le film part muet. Un seul bouton, en haut à droite, le met et le coupe. La musique du
   jeu se tait tant que le film est à l'écran (`game/musicHold.ts`), puis revient au réglage du joueur ;
   ce réglage n'est jamais écrit. Son coupé, il le reste. Si le téléphone ou le joueur met le film en
   pause pendant que le son est mis, il reprend muet, et le bouton le dit.
6. **L'onglet caché** arrête le film ; revenu, il reprend. Quitter l'écran rend la vidéo et son
   téléchargement (F-16). Sous l'arrivée, la cellule est cachée : sa boucle de dessin s'arrête (F-16).
7. **Les fichiers sont dans `public/film/`, leur empreinte dans leur nom**, vérifiée par un essai : un
   film refait change de nom, et personne ne garde l'ancien. Le programme de mise en réserve (`sw.js`)
   ne touche pas à ce dossier, y compris dans sa version déjà installée : il ne garde que `/assets/` et
   `/icons/`. Une lecture par morceaux, que Safari exige, y casserait. L'hébergeur répond bien `206` à
   une demande de morceau (vérifié le 25/12/2026 sur la musique et une image du site).
8. **Lecteurs d'écran.** Les textes qui passent sont muets. Les étapes, les promesses et la phrase de fin
   se lisent d'un coup, dans l'ordre, sans annonce pendant la lecture.
9. **La mesure** (C-17), en totaux seulement : film commencé, vu jusqu'au bout, son mis, page sans film
   (`arriveFilmStart`, `arriveFilmEnd`, `arriveFilmSound`, `arriveFilmStill`). Les gestes `arriveApex…`
   gardent leur nom : ils mesurent toujours le temps passé au premier écran. `legendArrival`, la légende
   du « ? » de l'ancien premier écran, n'est plus envoyé : il reste pour les sites encore ouverts dans
   leur version d'avant et pour relire les totaux déjà comptés (C-16).
10. **La musique** est « Underwater Exploration », de tcarisland, sous licence CC BY 4.0, déjà celle du jeu
    (ADR 0076), coupée sur les images, avec des tambours, des perles et des cloches calculés. La
    licence demande de citer l'auteur et les changements : le crédit, dans « Son » et dans
    « Règles et confidentialité », le dit.

### Choix de Claude, à confirmer

- La page sans film et ses six étapes, comme dans la maquette : elle ne montre pas « Gratuit », « Sans pay
  to win » et « Protection de vos nuits », qui ne s'y lisent qu'à voix haute.
- Quittent l'écran, comme dans la maquette : le titre « Sortir de l'eau, devenir l'APEX », les icônes 20
  et 27 et leur « ? », et les deux paragraphes du 23/12/2026 (« Les abysses vous attendent… », « Un jeu
  où seul le talent compte… »).
- Le son du film ne se retient pas d'une visite à l'autre.
- Huit secondes de patience avant la page sans film.
- Les tailles des textes du bas prennent l'échelle du jeu (34 au lieu de 32 au téléphone, 40 au lieu de
  48 sur un écran large). Les gros titres gardent les leurs, à l'échelle du film.
- Sur une tablette debout, le film tient en entier dans sa moitié d'écran ; la maquette le coupait.
- Un téléphone couché a aussi ses deux colonnes.

## Refaire le film

Le film montre de vrais écrans : **quand l'un d'eux change, on refait le film**. Ses sources sont hors du
dépôt, dans l'atelier : `capture/film-accueil/source/`, et la commande est
`node capture/film-accueil/source/tout.cjs`. Ensuite : copier les trois fichiers dans
`packages/client/public/film/` avec leur nouvelle empreinte, changer `FILM_FILES`, puis reporter les
instants et les tailles de `sortie/textes.json` dans `game/arrivalFilm.ts`, avec `FILM_WIDTH` et
`FILM_HEIGHT` si le format change. `node scripts/essais/film-accueil.cjs`
reprend toutes les tailles et tous les échecs dans un vrai navigateur.

## Conséquences

- L'image de l'APEX réduite à 640 points, son code et ses textes sont retirés. `tyrannosaur.webp` reste :
  la fiche de l'APEX et le Muséum s'en servent.
- Le dépôt grossit de 6,5 Mo, et de presque autant à chaque film refait.
- La charte gagne quatre exceptions, pour les seuls textes du film : G-32, G-34, G-40 et G-41.

## Reste ouvert

- Aucun bouton n'arrête l'image. « Réduire les animations » donne la page sans film ; les règles
  d'accessibilité (WCAG 2.2.2) demandent aussi une pause pour ce qui bouge plus de cinq secondes.
- Rien n'a été essayé sur un vrai iPhone.
