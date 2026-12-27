# ADR 0184 — Le film de l'arrivée

Date : 2026-12-25 · État : acceptée pour le film et sa place (propriétaire, 25/12/2026) ; les points
marqués « Choix de Claude » restent à confirmer (branche `film-accueil`).
Remplace, dans l'ADR 0147, le premier écran de l'arrivée (décision 1 : l'objectif devant un APEX), et,
dans l'ADR 0159, les deux derniers paragraphes de l'accroche. La descente et la naissance ne changent
pas.
Changé en partie par l'ADR 0221 (27/12/2026) : quand le navigateur refuse de lancer le film, un bouton
« lecture » le propose (point 4), la musique du jeu et le retour sur la page suivent cette attente
(points 5 et 6), et deux mesures de plus la comptent (point 9).
Changé en partie par l'ADR 0231 (27/12/2026) : « C'est parti » est sombre tant que le film n'a pas été vu
jusqu'au bout une fois (point 1).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 24/12/2026, sans qu'une question lui ait été posée, le propriétaire a demandé, mot pour mot (chaque
barre est un passage à la ligne) :

> « J'aimerais une vidéo de présentation du gameplay sur la page d'introduction a la place de l'image de l'apex. Quand les gens ouvrent le lien ils plongent dans le jeu comme s'ils y étaient. Ça montre des étapes. / 1 créez votre base / 2 récoltez / 3 créez une armée / 4 renforcez votre héros / 5 dominez votre zone / 6 dominez le monde / Gratuit / Sans pay to Win / Protections de vos nuits / Collectionnez et évoluez pour devenir l'APEX en 27 jours parmis les 499 autres joueurs du server. / Petites musiques entrainantes et intriguantes. Mystérieuses et dangereuses. »

Les textes du film sont ses mots, les fautes corrigées, sans « joueurs du server » : une partie des 499
autres sont des rivaux simulés. Ses réponses, mot pour mot ; les questions sont résumées par Claude,
leurs mots exacts n'ont pas été gardés :

- « les 499 autres », sans le mot « joueurs », lui convient-il (24/12) : « Oui, « 499 autres » me va » ;
- le premier montage, et le retrait des trois phrases de l'accroche (24/12) : « La musique oui / C'est
  trop rapide. / Pas assez insisté sur le tournois et le but final de l'apex. / Oui on garde la phrase
  quand même ». Claude a compris « la phrase » comme la première : « 500 joueurs qui ne veulent qu'une
  chose : être **LE** plus fort. » ;
- « devenir un APEX » au lieu de « devenir l'APEX » (25/12) : « 19 non » ;
- le troisième montage, en version A ou B (25/12) : « Film B. Mais le début du film est mal fait. Ce
  sont des images plutôt que des gifs. À la fin, montre une phrase par moment qui le présente avec un
  petit effet de noircissement et des gros titres en blanc bien lisibles sur les phrases que je t'ai
  donné. » ;
- le montage suivant (25/12) : « Sauté toute la partie du tournois c'est pas assez dynamique. Et les
  héros du début sont pas dynamiques voir même coupés » ;
- le montage refait (25/12) : « Le film est top maintenant on peut le mettre en ligne » ;
- les écrans du jeu filmés en français, montrés aussi aux joueurs anglais (25/12) : « On met en ligne
  et on verra pour une version anglaise » ;
- un petit bouton pour arrêter le film, à côté de celui du son (25/12) : « Non on laisse défiler et
  basta ».

Le mot « armée » (G-34) et les promesses « Gratuit » et « Sans pay to win » (G-32) viennent de sa
demande ; les gros titres blancs, de sa réponse sur le film B. Leurs tailles et leur graisse (G-40,
G-41) sont celles de la maquette acceptée, choisies par Claude.

Le film accepté dure 63,6 s, en 720 × 1560, pour 6,4 Mo. Il ne porte ni les étapes, ni les gros titres,
ni l'accroche : la page les pose, en français ou en anglais. Les écrans du jeu qu'il montre sont filmés
en français, et ce même film sert aux joueurs anglais.

## Décision

1. **Le film remplace l'APEX au premier écran** (`ui/ArrivalFilm.tsx`) : plein écran au téléphone, une
   colonne à gauche sur un écran large ; les six étapes en bas, l'une après l'autre ; sept gros titres
   blancs au milieu ; la phrase « 500 joueurs qui ne veulent qu'une chose : être **LE** plus fort. » ;
   « C'est parti », touchable dès la première seconde, sombre jusqu'à la fin du film, puis blanc
   (ADR 0231).
2. **Un texte et un instant, un seul endroit.** Les textes : `@o27/data/arrival-film`, français et
   anglais, chargés avec cet écran. La fin du film dit une phrase en quatre morceaux : elle s'écrit
   d'un bloc, une barre entre les morceaux, et l'écran sans film la montre entière (F-07). Les 27 jours
   et les 499 autres viennent des données. Les instants et les tailles : `game/arrivalFilm.ts`.
3. **Le film ne retarde rien.** L'écran reste chargé à la demande. L'image d'attente (30 Ko) paraît
   d'abord ; le film n'est demandé qu'une fois la page chargée et le navigateur au repos. Un joueur déjà
   né ne passe pas ici, donc ne télécharge rien.
4. **Tout échec mène à la page sans film** : une image, les six étapes, la phrase de fin entière, la même
   phrase et le même bouton. Le film n'est pas même demandé avec les données économisées, un réseau 2g
   ou 3g, ou « réduire les animations ». Il laisse la place si le fichier ne vient pas, ou s'il n'avance
   plus pendant huit secondes, au départ comme en route. Si le navigateur refuse de le lancer sans un
   toucher (un iPhone en économie d'énergie), la page sans film porte en plus un bouton « lecture », sans
   limite de temps ; lancé par ce bouton, le film qui n'avance plus pendant huit secondes le rend
   (ADR 0221). Les huit secondes repartent quand le film est demandé ; une page qui n'a pas fini de
   charger en huit secondes passe aussi à la page sans film, sans demander le film. Réseau faible,
   données économisées ou film abandonné en route : c'est l'image d'attente (30 Ko), déjà là quand le film a été tenté.
   Aucun bouton n'arrête le film : le propriétaire l'a refusé. Sur la page sans film, « C'est parti » est
   blanc tout de suite, sauf quand elle porte le bouton « lecture » : il reste alors sombre tant que le
   film n'a pas été vu (ADR 0231).
   « Réduire les animations » donne la page sans film.
5. **Le son.** Le film part muet. Un seul bouton, en haut à droite, le met et le coupe. La musique du
   jeu se tait tant que le film est à l'écran (`game/musicHold.ts`), puis revient au réglage du joueur ;
   ce réglage n'est jamais écrit. Son coupé, il le reste. Si le téléphone ou le joueur met le film en
   pause pendant que le son est mis, il reprend muet, et le bouton le dit ; si cette reprise est refusée,
   le bouton « lecture » revient. La musique du jeu se tait aussi pendant l'attente du toucher (ADR 0221).
6. **L'onglet caché** arrête le film ; revenu, il reprend. Pendant l'attente du toucher, revenir n'essaie
   rien (ADR 0221). Quitter l'écran rend la vidéo et son téléchargement (F-16). Sous
   l'arrivée, la cellule est cachée : sa boucle de dessin s'arrête (F-16).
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
- Quand le joueur met le son, le film joue au volume de sa bande son, comme dans la maquette, et non au
  réglage de la musique du jeu (15 % au départ, ADR 0072). La musique du jeu, qui revient ensuite, est
  nettement plus douce.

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
- La charte gagne sept exceptions : G-32, G-34, G-40 et G-41 pour les seuls textes du film, G-21 et G-23
  pour sa bande son, G-37 pour les écrans du jeu qu'il montre.
- Un seul fichier de la barrière (règle C-02) est touché : `docs/regles/dette.json`, à la baisse, par
  `pnpm dette` : des commentaires partis avec le code retiré, aucun ajouté.

## Reste ouvert

- Une version anglaise du film, plus tard.
- Rien n'a été essayé sur un vrai iPhone.
