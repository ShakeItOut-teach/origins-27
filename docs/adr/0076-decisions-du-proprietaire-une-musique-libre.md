# ADR 0076 — Les décisions du propriétaire : une musique libre, retravaillée

Date : 2026-12-07 · État : acceptée (choix du propriétaire du 07/12/2026, après écoute d'une
démo). Remplace le point 2 de l'ADR 0071 (la musique fabriquée dans le navigateur) et, pour la
musique seulement, son point 1 (« aucun fichier son, aucune licence »). Le reste de l'ADR 0071
et l'ADR 0072 (la musique de départ à 15 %) valent toujours.

## Contexte

La musique fabriquée dans le navigateur (ADR 0071) n'a pas plu. Le propriétaire a écrit :
« Pour la musique, peux tu m'envoyer une selection de musques gratuite en libre d'accès que l'on
pourrait customiser pour aller avec notre thème ? Car je n'aime pas la musique actuelle ».

Une sélection de dix morceaux libres lui a été envoyée (`reports/sons/`, hors du dépôt). Sur
« Underwater Exploration », il a répondu : « super ça ! Tu peux y faire quelques modifs qui vont
dans notre thème ? ». Une démo du morceau retravaillé lui a été envoyée. À « Cette version
adaptée vous convient-elle pour le jeu ? », il a répondu : « Oui, on intègre ».

## Décision

1. **Le morceau** : « Underwater Exploration », de tcarisland
   (https://opengameart.org/content/underwater-exploration), sous licence Creative Commons
   BY 4.0. Le jeu peut l'utiliser et le modifier, **à condition de citer l'auteur, la licence et
   ce qui a été modifié**. La fiche « Son » le dit, avec un lien vers le morceau d'origine et un
   vers la licence (`sound.credit`, `MUSIC_SOURCE_URL`, `MUSIC_LICENCE_URL`).
2. **Le fichier** : `packages/client/public/musique/underwater-exploration.mp3` (rangé avec les
   autres médias : le code de `src` ne contient que du code, règle C-01), réencodé en mono à
   64 kbit/s et coupé après 3 min 17 (la fin n'est pas jouée) : 1,6 Mo au lieu de 5,3 Mo. Il
   n'est **jamais demandé à l'ouverture** : seulement quand la musique part (son activé, musique
   au-dessus de 0), par le moteur de son chargé à la demande (`packages/client/src/sound/track.ts`).
   La demande a une durée maximale d'une minute ; au-delà, c'est une panne. Le navigateur garde
   le fichier dans son cache ordinaire ; la réserve hors ligne (`sw.js`) ne le garde pas : sans
   réseau, le jeu joue sans musique. Il est lu en 22 050 Hz pour tenir deux fois moins de
   mémoire, ou à la fréquence du jeu si le navigateur refuse celle-ci.
3. **Ce qui est modifié**, comme dans la démo écoutée (`packages/client/src/sound/music.ts`) :
   - trois passages tournent en boucle, deux tours se fondant l'un dans l'autre en 3 secondes :
     la montée (0:00–1:26) pour le calme et la carte, le passage paisible (1:29–2:02) pour la
     nuit, la partie tendue (2:05–3:17) pour la menace. Chaque passage est ramené au même niveau ;
   - tout ce qui est sous 130 Hz est coupé : ni grondement ni vrombissement, le battement de
     cœur du morceau devient un pouls léger ;
   - selon les jours : aux abysses le morceau est plus sombre et un peu plus lent, donc plus
     grave ; il s'éclaircit d'âge en âge et retrouve son ton à l'APEX, un peu plus haut ;
   - selon les moments : la carte ajoute de l'écho et le sonar ; la menace ajoute les deux notes
     voisines du danger, au pas du morceau ; la nuit étouffe le son et le ralentit ;
   - par-dessus, de rares gouttes d'eau très faibles (ADR 0071 : pas de vent).
4. **Le volume** : après les filtres, la montée sonne au niveau de l'ancienne musique (mesuré le
   07/12/2026). Le réglage de départ de 15 % (ADR 0072) reste donc juste.
5. **Une panne ne casse rien** : si le morceau ne se télécharge pas, pas à temps, ou ne se lit pas, le jeu
   garde ses effets et ses gouttes d'eau, note la panne (`musique_absente`, règle C-05) et
   réessaie au prochain départ de la musique.

## Conséquences

- Un fichier sous licence entre dans le dépôt : changer de morceau demande de revoir le crédit
  de la fiche « Son » et cet ADR.
- Le premier chargement ne change pas (règle F-15) ; un joueur qui écoute la musique télécharge
  1,6 Mo une fois.
- Les mesures de l'ADR 0071 (qui coupe le son, qui baisse la musique) diront si ce morceau
  plaît mieux que l'ancien.
