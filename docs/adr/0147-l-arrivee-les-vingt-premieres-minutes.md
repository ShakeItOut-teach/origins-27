# ADR 0147 — L'arrivée : les vingt premières minutes

Date : 2026-12-20 · État : proposée (branche `refonte-v3-arrivee`, lot 5 de la refonte v3, qui
sort d'un seul tenant ; jamais seule sur `main`).
Remplace la page de titre de l'ADR 0075 (le nuancier reste). S'appuie sur l'ADR 0068 (les tutos),
l'ADR 0135 (les héros et leurs dix coffres d'arrivée), la règle C-17 (mesurer) et G-60 (des
icônes et des chiffres plutôt que des mots).

Remplacé en partie par l'ADR 0159 (23/12/2026) : sur l'écran de l'objectif (décision 1), la ligne
d'astuce laisse la place à l'accroche du propriétaire, et le bouton dit « C'est parti » au lieu de
« Descendre jusqu'à vous ».

Remplacé en partie par l'ADR 0172 (23/12/2026) : à la naissance la Cellule seule, ouverte sur les
coffres ; les onglets paraissent ensuite dans l'ordre de la barre.

Remplacé en partie par l'ADR 0184 (25/12/2026) : le premier écran (décision 1) est un film du jeu, à la
place de l'APEX, du titre et des icônes de l'objectif.

Remplacé en partie par l'ADR 0161 (23/12/2026) : au point 4, la file n'attend plus le palier 4.

Remplacé en partie par l'ADR 0279 (01/01/2027) : l'arrivée
ne commence plus par les coffres, mais par deux bâtiments, et un guide mène jusqu'au premier coffre de quête.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le plan de la refonte v3 dit, pour ce lot : « Les 20 premières minutes : arrivée devant l'APEX,
descente, 10 coffres, onglets un à un. Les fonctionnements expliqués simplement, là où on en a
besoin. Plus. » Le propriétaire a fixé le cap : « les évolutions viennent au joueur », et
« l'objectif final se voit dans les 20 premières minutes ». Pour les explications : « on doit
mettre des icônes à la place des mots. Un petit point d'interrogation pour que les gens
comprennent ce que sont tous ces icônes (au cas où) et les chiffres et basta ».

Jusqu'ici, une partie neuve s'ouvrait sur une page de titre (le nom du jeu, une promesse, le
nuancier, « Naître »), puis sur la cellule et le tuto de la récolte. Le but de la saison, l'APEX
sur la terre ferme, ne se voyait nulle part. Les dix coffres d'arrivée attendaient dans Héros sans
que rien n'y mène, et tous les onglets ouverts par la table paraissaient d'un coup.

## Décision

1. **L'arrivée remplace la page de titre** (`ui/Arrival.tsx`, chargée à la demande : elle ne sert
   qu'une fois). Trois écrans, un seul geste chacun :
   - **L'objectif** : sur la terre ferme, un APEX gravé, « Sortir de l'eau, devenir l'APEX », le
     but en icônes et en chiffres (tous les organites au niveau de l'APEX, `BALANCE.apex`, et les
     jours de la saison, `SEASON_DAYS`) avec leur « ? », une ligne d'astuce (la profondeur où l'on
     naît) et « Descendre jusqu'à vous ».
   - **La descente** : de la terre ferme aux Abysses, une zone par palier (G-29), sa profondeur
     tirée de `BALANCE.ocean.zones`. Un toucher la passe ; « réduire les animations » la saute.
   - **La naissance** : la bactérie gravée, le nuancier de l'ADR 0075 et « Naître ».
2. **Les coffres d'abord.** La cellule née, le joueur arrive dans Héros. Le premier tuto du
   chapitre 0 est « Ouvrez vos coffres d'arrivée » (`Heroes`, qui montre « Ouvrir les 10 ») ; la
   récolte vient aussitôt après, sans l'attente d'une minute entre deux tutos : le chapitre 0 de
   l'arrivée s'enchaîne (`ARRIVAL_CHAPTER`).
3. **Les onglets paraissent un à un.** La table de déblocage ne change pas : elle dit quels
   onglets sont ouverts. L'appareil retient ceux que le joueur a vus (`o27.onglets.v1`) ; un seul
   onglet nouveau se montre à la fois, dans l'ordre Héros, Cellule, Carte, Récits, Plus (Plus en
   dernier : c'est le « Plus » du plan), sauf si un onglet déjà annoncé n'a pas encore été ouvert : il
   retient les autres (voir « L'annonce s'en va »). Il est annoncé par « Nouveau : … » au-dessus de la barre, sans
   filet sur l'onglet (G-46) ; l'annonce ne reste pas (voir « L'annonce s'en va »). Tant que les dix coffres sont fermés, les Héros restent toujours
   là et les autres onglets attendent ; si l'arrivée n'a pas pu se montrer et que la cellule a
   été vue d'abord, les Héros ne disparaissent pas. Un tuto en cours montre toujours l'onglet où
   il mène, même jamais visité. Un joueur
   d'avant ce changement, sans rien de retenu, voit tous ses onglets.
4. **« À savoir » en icônes et en chiffres** (G-60). Les tutos de l'arrivée disent ce qu'il faut
   savoir par des faits : le toucher et le sucre qu'il rapporte, les héros (combien, une place en
   attaque, une en défense), un chantier à la fois. Le « ? » ouvre la légende sur place ; la phrase
   reste, courte, en ligne d'astuce. Le chiffre de l'objectif d'un tuto devient « 1 / 2 » au lieu
   de ronds pleins et vides, et « ✓ » laisse place à l'icône (G-03). La file des chantiers n'est
   pas dite : elle n'ouvre qu'au palier 4, un chiffre en avance serait de trop.
5. **Chaque pas est mesuré** (C-17). Les écrans de l'arrivée comptent le temps passé
   (`arriveApexFast`, `arriveApexSlow`, `arriveApexLate` : moins de 5 s, jusqu'à 30 s, plus ; de
   même pour `arriveBorn`) et la descente passée (`arriveSkip`). Après la naissance, les cinq pas du jeu (les coffres, le premier
   toucher, le premier chantier, la première récolte sur la carte, la première chasse) se comptent
   une fois, avec le temps depuis la naissance (moins de 5 minutes, jusqu'à 20, plus), retenu par
   l'appareil (`o27.arrivee.v1`). L'écran du gardien les nomme tous. On voit ainsi où les joueurs
   s'arrêtent (la somme des trois allures d'un pas, comparée à celle du pas d'avant) et combien
   de temps prend chaque pas.
6. **Le robot de la première session** (`bots/src/first-session.ts`) ouvre ses coffres d'arrivée
   d'abord et note la seconde de chaque pas. Son test vérifie, dans huit mondes, que les coffres
   et le premier chantier tiennent dans la première minute, la carte avant 5 minutes, et la chasse
   (le premier combat) ouverte avant la fin des 20 minutes. Mesuré : coffres à 0 s, premier
   chantier à 4 s, carte à 2 min 29, chasse ouverte entre 7 et 10 minutes.

## L'annonce s'en va (23/12/2026)

L'annonce restait jusqu'à ce que le joueur ouvre l'onglet. Le propriétaire, devant « Nouveau :
Plus » sur la Carte, a écrit, mot pour mot :

> « Qu'est ce que ce : nouveau plus ? »

puis :

> « Si j'avais déjà ouvert l'océan et il reste »

Le reste est la lecture de Claude, la durée comprise :

- **Chaque onglet s'annonce une seule fois**, 6 secondes (la durée d'une image d'un récit, lue dans
  le jeton `--dur-story`), puis l'annonce s'en va d'elle-même ; tout de suite si l'on ouvre
  l'onglet. L'onglet reste dans la barre, même jamais ouvert, et retient les autres tant qu'il ne
  l'est pas (voir plus bas).
- **Elle ne revient pas** en changeant d'onglet ni en rechargeant. Montrée une seconde, elle est
  retenue par l'appareil sous une clé à part (`o27.onglets-annonces.v1`) : `o27.onglets.v1` garde
  son sens et sa forme, et se relit comme avant. Un joueur dont l'annonce restait la voit donc une
  dernière fois.
- **Son temps ne s'écoule que si on la voit.** Il attend quand la page est cachée (un autre onglet
  du navigateur, le téléphone en veille), et quand une fiche ou une fenêtre (`.veil`), même
  demandée et pas encore arrivée, un petit menu ouvert (celui du noyau, celui de la carte), la
  carte « À savoir » d'un tuto ou le bouton du combat (`.strike`) la couvre. Un bandeau (`.loss`)
  ne la couvre pas. L'écran est regardé quatre fois par seconde : seuls les moments où on la voit
  comptent. Sous l'arrivée, aucun onglet n'est annoncé.
- **À voix haute, une fois, au même moment.** Un lecteur d'écran dit un texte qui arrive dans sa
  zone (`role="status"`), pas un texte né avec elle, ni sous une fenêtre. La zone naît vide, à côté
  de l'annonce écrite, et se remplit dès qu'on voit l'annonce.
- **Rien ne bouge quand elle part** : sur un écran large, elle passe sous les onglets du rail.
  Avant eux, son départ les aurait fait remonter sous la souris.
- **Un minuteur plutôt que la fin d'une animation** : avec « réduire les animations », aucune
  animation ne joue, donc aucune ne finirait ; l'annonce resterait.
- Nouvelle partie, compte effacé ou retour par e-mail : la clé s'oublie avec les deux autres
  (`forgetArrival`).

**Un onglet nouveau attend qu'on ait ouvert le précédent**, même une fois l'annonce de celui-ci
partie. C'est la décision du propriétaire, le 23/12/2026. La question posée :

> « L'annonce « Nouveau : Plus » s'est affichée, mais vous n'avez pas ouvert « Plus », et un autre
> onglet est prêt : A, il s'affiche tout de suite ; B, il attend que vous ayez ouvert « Plus »,
> comme aujourd'hui. »

Sa réponse, mot pour mot :

> « B : il attend que vous ayez ouvert « Plus », comme aujourd'hui. »

> « Donc je valide B mais je ne valide pas la solution du "plus" avec les petits points. On peut
> envisager des onglets plus petits ? »

Il ne valide donc pas l'onglet « Plus » lui-même : son remplacement se décide à part, dans une autre
branche.

La règle, telle que le code la fait (`newTab`, `packages/client/src/game/tabsMet.ts`) :

- **Un onglet annoncé et pas encore ouvert retient tout autre onglet nouveau**, quel que soit son
  rang dans l'ordre du point 3, qui ne sert qu'à choisir le suivant. Aucun onglet n'est nommé.
- Il reste montré sans être annoncé une deuxième fois. L'ouvrir présente aussitôt le suivant.
- Trois exceptions : l'onglet où mène un tuto en cours se montre toujours ; tant que les coffres
  d'arrivée sont fermés, seuls les Héros se présentent ; un onglet déjà visité ne disparaît jamais.
- Personne ne reste coincé : l'onglet qui retient est toujours dans la barre, et le toucher suffit.
- « Ouvert » se retient par appareil. « Plus » annoncé sur un téléphone et ouvert seulement sur un
  ordinateur retient donc encore la Carte sur le téléphone, jusqu'à ce qu'on l'y touche ou qu'un
  tuto mène à la Carte.

Vérifié par `src/ui/TabNew.test.ts` (l'annonce) et `src/game/tabsMet.test.ts` (qui retient qui) à chaque
`pnpm check`, et à la main dans un vrai navigateur,
« réduire les animations » compris : `node scripts/essais/annonce-onglet.cjs [adresse] [dossier des
captures] [port]`, un serveur du jeu ouvert.

Le navigateur de cet essai, comme celui des autres scripts, se ferme par `close()`
(`scripts/video/navigateur.cjs`), même si l'essai échoue en route : `close()` lui demande de se
fermer (`Browser.close`), puis arrête son processus. Edge, lancé par un script, se relançait dans un
second processus que personne n'arrêtait ; `--edge-skip-compat-layer-relaunch` l'en empêche. Et
`open()` refuse un port où un navigateur répond déjà : sinon il fermerait celui d'un autre.

## Conséquences

- La page de titre, ses styles et ses textes morts (`opening.text`, `opening.note`) disparaissent ;
  « Naître » garde son repère (`opening-start`) pour les scripts. Le film de présentation passe
  l'arrivée en trois touchers.
- Trois clés de stockage de plus, versionnées, tolérantes (F-19) : absentes ou abîmées, le jeu
  montre tout.
- Ni la table de déblocage ni l'équilibrage ne changent.
- Le premier chargement : seul l'écran de l'arrivée (`ui/Arrival.tsx`, `ui/Arrival.css`) est
  chargé à la demande. Ses textes (`arrival.*`, en français et en anglais, dans les tables que
  `game/text.ts` importe dès le départ) et `game/useArrival.ts`, `game/arrival.ts`,
  `game/tabsMet.ts` (importés par `App.tsx`) entrent au premier chargement ; la page de titre
  retirée en sort. Mesuré le 21/12/2026 sur la branche de la refonte (`pnpm build` puis
  `pnpm poids`) : 371,0 Ko de code au premier chargement, pour un plafond de 375 Ko, et 19,4 Ko de
  styles (plafond 20 Ko). Les textes de la refonte (carte, héros, récits, arrivée, en français et
  en anglais) pèsent environ 12 Ko compressés de plus que ceux de `main` (sources des tables
  comparées, compressées) : ils servent des vues chargées à la demande, mais les tables entrent
  entières au départ. Le remède, charger la seule langue du joueur avant le premier rendu, est
  une refonte du chargement des textes, laissée à une tâche à part (règle F-15, cible de 250 Ko).
