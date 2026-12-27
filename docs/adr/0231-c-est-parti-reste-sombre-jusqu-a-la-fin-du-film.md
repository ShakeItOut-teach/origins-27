# ADR 0231 — « C'est parti » reste sombre jusqu'à la fin du film, et le bouton « lecture » est grand et blanc

Date : 2026-12-27 · État : acceptée pour les couleurs et la taille des deux boutons (propriétaire, 27/12/2026) ; les points marqués
« Choix de Claude » restent à confirmer. Branche `film-lecture-visible`, partie de `prochaine-version`.
Change en partie l'ADR 0184 (point 1 : « C'est parti » est sombre tant que le film n'a pas été vu) et l'ADR 0221 (la forme et la place du
bouton « lecture », et qui a le focus pendant l'attente). Change la charte : `docs/identite/charte.md` (G-10, G-12, et le focus au § 6),
`docs/identite/charte-ecrans.md` (les tailles) et `docs/identite/charte-mouvement-son.md` (l'arrivée). Rien sur le serveur, deux
textes nouveaux, aucune dépendance.

## Contexte

Le propriétaire a écrit, sans qu'une question lui ait été posée (la barre est un passage à la ligne) :

> « Okay dans la vidéo explicative il faudrait que le c'est parti reste sombre tant que nous n'avons pas vu la vidéo. Et lorsqu'elle se termine on peut le faire devenir blanc. / Le play, mets le en plus grand et blanc plus visible, si les gens sautent cette partie ils pourraient ne pas trop comprendre ce qu'ils vont faire de ce jeu »

Jusqu'ici, « C'est parti » était la seule chose blanche de l'écran dès la première seconde, et le bouton « lecture », sombre et de 48 px, se
perdait sur l'image : tout invitait à passer le film.

## Décision

1. **« C'est parti » est sombre tant que le film n'a pas été vu jusqu'au bout une fois** : pendant qu'il charge, pendant la lecture, et
   pendant l'attente d'un toucher. C'est le bouton discret de la charte (`button-quiet` : transparent, texte clair, son filet).
2. **Il devient blanc au premier passage à la fin**, là où `arriveFilmEnd` est compté : à 59,7 s, quand paraît le dernier titre du film,
   qui dure 63,6 s. Le film recommence ensuite, et le bouton reste blanc jusqu'au départ, même si le téléphone arrête le film plus tard
   (`FilmShown.seen`, `game/filmPlayer.ts`).
3. **Sans film à voir, il est blanc tout de suite** : « réduire les animations », données économisées, réseau 2g ou 3g, fichier absent, film
   parti seul qui n'avance plus. Il le devient aussi dès que le film laisse la place à la page sans film.
4. **Le bouton « lecture » est un grand rond blanc plein, au triangle sombre** : 96 px, le double d'une zone de toucher, et 80 px dans
   une fenêtre de moins de 540 px de large et de 540 px de haut au plus. Pendant l'attente, c'est la seule chose blanche avec les textes. L'icône `play`, son nom
   dit à voix haute et `play()` lancé dans le geste même ne changent pas (ADR 0221). Rien n'est écrit à côté.

### Choix de Claude, à confirmer

- **Sombre ne veut pas dire bloqué.** Le propriétaire a dit « sombre », pas « bloqué » : « C'est parti » se touche à tout moment, comme
  depuis l'ADR 0184, et n'est ni `disabled` ni `aria-disabled`. Un joueur dont le film ne vient pas, ou qui l'a déjà vu ailleurs, ne doit
  jamais rester coincé. Il ne ressemble pas à un bouton éteint, qui a un fond levé, un filet en pointillé et un texte gris (G-12).
- **Le passage au blanc** dure 0,3 s (`--dur-appear`). Le bouton blanc paraît à moitié, puis en entier : seule l'opacité bouge (G-54), et
  elle ne part pas de zéro, donc le texte reste lisible à chaque instant. Avec « réduire les animations », il change d'un coup.
- **Le triangle est plein**, et non au trait : c'est le signe que tout le monde connaît, et il se lit de loin. `LineIcon` sait déjà remplir une
  icône (les étoiles des héros).
- **Dans une fenêtre basse et étroite** (moins de 540 px de large, 540 px de haut au plus), invité ou non, les étapes se rangent à gauche et
  le bouton se pose à leur droite : au milieu, il pousserait « C'est parti » hors de l'écran. Il part du haut des étapes et les suit.
- **Un bouton blanc ne change pas au survol** (G-12) : rien n'est plus levé que le blanc. C'était déjà le cas du bouton principal.
- **Quand un ami invite** (ADR 0216), le bouton est aussi grand que sans invitation, au milieu entre le bandeau qui dit qui invite et les six
  étapes. La place du bandeau est gardée dès le premier instant (`--banner-room`) : quand il arrive, rien ne bouge, et aucun texte ne passe
  dessous, téléphone couché compris. S'il faut de la place, la phrase du but coule sur deux ou trois lignes au lieu de quatre.
- **Le bouton du son ne change jamais de place, et le bandeau lui laisse toujours la sienne**, même quand il n'est pas encore là : la phrase
  du bandeau ne se recoupe plus au toucher de « lecture ». Sous 360 px de large, elle prend donc une ligne de plus. Le bouton
  « lecture » est toujours plus bas que celui du son.
- **Sur un écran de 600 px de haut ou moins**, un voile sombre suit le haut des étapes (`--film-rise`) : elles se lisaient mal sur la tortue
  ou la cellule. Le bas de l'image disparaît ; invité, à 320 × 455, il n'en reste presque rien.
- **Le focus va au bouton blanc.** Pendant l'attente, c'est le bouton « lecture » qui le reçoit, et non plus « C'est parti » : c'est le geste
  proposé. Au clavier, Entrée lance le film et Tab mène à
  « C'est parti ». Un lecteur d'écran dit « Lancer le film ». Touché, il rend le focus à « C'est parti », comme avant ; refusé une fois de
  plus, il le reprend.
- **Au doigt, le contour du focus attend le clavier**, sur tout l'écran du film et là seulement. La page donne le focus elle-même, et le
  navigateur l'entoure alors même au téléphone : autour d'un bouton sombre, ce trait à l'accent attirait l'œil. La première touche du
  clavier, quelle qu'elle soit, le montre tout de suite sur le bouton qui a le focus, sans le déplacer (F-11) ; un toucher ou un clic
  l'efface (`game/keyboardInUse.ts`). À l'ordinateur (aucun pointeur grossier), il est là dès l'arrivée : Entrée ne lance jamais un bouton
  que rien ne montrait choisi. Il reste un cas : au téléphone ou sur une tablette avec un clavier, le contour ne paraît qu'après une
  première touche. Le focus lui-même ne change pas.
- **« Lecture » touché, l'écran dit ce qui se passe** (F-05, G-12). Tant que le film n'a pas avancé : « Le film arrive… » (« The film is
  coming… »), à la place où paraîtra la première étape. S'il ne vient pas en huit secondes, ou si le toucher est refusé, le bouton revient et
  l'accroche laisse sa place à : « Le film n'est pas venu. Vous pouvez réessayer, ou continuer. » (« The film didn't come. You can try again,
  or carry on. »). Cette phrase est juste au-dessus de « C'est parti », à toutes les tailles, et rien d'autre ne bouge. Elle s'efface au toucher
  suivant. Les deux se disent aussi à voix haute. Le film qui part seul n'annonce rien, et rien n'arrête le film.
- **Le film déjà vu, puis refusé au retour sur la page** : « C'est parti » est blanc et garde le focus ; le bouton « lecture » reste aussi grand,
  mais sur son panneau sombre. Il n'y a jamais deux boutons blancs.

## La mesure

Les gestes déjà comptés suffisent (C-17), rien n'est ajouté. La part de ceux qui voient le film en entier est `arriveFilmEnd` sur
`arriveFilmStart` ; la part de ceux qui le lancent quand le téléphone attend un toucher, `arriveFilmTouch` sur `arriveFilmAsk`. On compare
les jours d'avant et d'après la mise en ligne dans `usage_gestes`, qui garde les totaux par jour ; l'écran du gardien n'en montre que la
somme sur 30 jours, qui mêle les deux pendant un mois. Les gestes `arriveApex…` disent combien de temps le premier écran reste affiché.

## Écarté

- **Bloquer « C'est parti » jusqu'à la fin** : une minute sans pouvoir entrer ferait partir des joueurs, et un film qui ne vient pas les
  enfermerait.
- **Attendre la dernière image (63,6 s)** : à 59,7 s le dernier titre est là, et c'est l'instant déjà compté comme « vu jusqu'au bout ».
- **Écrire « Regardez d'abord le film »** : le grand bouton le dit sans un mot.

## Contrôles

- `game/filmPlayer.test.ts` : l'attente jusqu'à la première image, l'échec, et l'arrêt par le téléphone, qui n'en est pas un ; le film vu au moment où c'est compté, puis pour de bon, boucle et refus au retour compris.
- `game/keyboardInUse.test.ts` : une touche dit le clavier, le doigt ou la souris dit le contraire ; avant tout geste, l'ordinateur le
  suppose, le téléphone non.
- `theme/charte.test.ts` : les deux tailles du bouton « lecture ».
- `ui/Arrival.test.ts` : la place du bouton, celle du bandeau, le voile des étapes, les couches et le passage au blanc.
- `ui/ArrivalFilm.test.ts` : sombre pendant l'attente et la lecture, blanc à la fin et après la boucle, blanc sans film, toujours touchable,
  l'attente et l'échec dits et montrés, en français et en anglais ; le focus dans chaque cas, et son contour après une touche, pour les deux boutons.
- `node scripts/essais/film-accueil.cjs` : dans un vrai navigateur, la couleur des deux boutons, leur place et leur taille, de 320 × 455 à
  1280 × 800 et dans trois fenêtres basses (412 × 400, 360 × 410, 375 × 553), invité ou non ; le contraste des étapes, mesuré sur l'image ; le
  bandeau qui ne touche rien et ne bouge pas ; aucun contour avant la première touche du clavier au téléphone, un contour dès l'arrivée à
  l'ordinateur.

## Reste ouvert

- Rien n'a été essayé sur un vrai iPhone.
