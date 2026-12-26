# ADR 0174 — Envoyer son armée d'un toucher : Tout, 1/3, Juste assez, ou un curseur

Date : 2026-12-23 · État : acceptée (demande et accord du propriétaire du 23/12/2026, complétée par sa
décision du 24/12/2026 sur « Juste assez » contre un vrai joueur, point 10) ; ce qui est marqué « Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie l'ADR 0143 (points 5, 13 et 15 : la prévision d'une fiche, les mots de ses boutons,
et ce qu'on y compte) et le point QV-07 du plan `docs/plans/2026-12-08-qualite-de-vie.md` (la phrase
« Comme la dernière fois. »). Suit l'ADR 0163, point 4, qui réservait le curseur commun à ce
chantier.

Remplacé en partie par l'ADR 0208 (26/12/2026) : la ligne du héros (point 5) devient une rangée de
médaillons à toucher, de 40 px au lieu de 36 (point 9).
Changé en partie par l'ADR 0220 (26/12/2026) : ce qui empêche d'envoyer se lit au-dessus du bouton
d'envoi, dans sa seule colonne, plus au-dessus d'« Espionner » (point 6) ; en tête d'un rival, le temps et
l'énergie ne se lisent que si l'on peut attaquer.

## Contexte

Pour chasser ou attaquer, on partait avec toute son armée, ou avec le dernier groupe envoyé contre
cette sorte de cible (QV-07), puis on retirait ou ajoutait une cellule fille à la fois. Ses mots, le
23/12/2026 :

> « Il manque aussi de facilité pour envoyer nos troupes au combat, on doit sélectionner +1 par +1
> chacune de nos troupes, on devrait pouvoir toucher une touche pour envoyer tout, 1/3 de notre armée
> ou bien a chaque troupe sélectionné un curseur pour donner le nombre que l'on veut que l'on fait
> glisser horizontalement. »

Des dessins lui ont été montrés le même jour (`capture\maquettes-armee\`, hors du dépôt). Question
posée, mot pour mot :

> « Les dessins pour envoyer les troupes (« Tout », « 1/3 », « Juste assez », et un curseur par
> troupe) vous conviennent-ils, et puis-je lancer ce chantier ? »

Sa réponse :

> « Oui les dessins me conviennent, lance le chantier »

« Juste assez » n'était pas dans sa demande : ce bouton existait déjà (ADR 0143, point 5), et la
question le nommait.

## Décision

1. **Trois boutons en tête** (`PartyShortcuts`, `ui/PartyPicker.tsx`) : « Tout », « 1/3 », « Juste
   assez ». Celui du groupe montré est marqué ; un nombre réglé à la main n'en marque aucun.
2. **« 1/3 » prend un tiers de l'armée entière**, arrondi au-dessus, réparti entre les cellules filles
   selon leur nombre (`thirdOf`, `game/partyChoice.ts`). Une seule cellule d'une sorte peut donc rester.
3. **« Juste assez » prend le plus petit groupe qui gagne**, par le calcul qui existait
   (`justEnough`). Contre une garde estimée, il compte sur le haut de la plage. Aucun groupe ne gagne :
   il s'éteint, et la phrase dessous dit pourquoi et où faire naître des cellules filles (G-38).
4. **Une ligne par cellule fille** : silhouette et rang, nom, « ×2 » en vert si elle frappe cette
   cible plus fort, curseur, nombre à taper, total. À zéro, la ligne s'éteint. Les boutons « − » et
   « + » disparaissent.
5. **Le héros offensif a sa ligne** : il mène le groupe ; déjà dehors, la ligne le dit.
6. **Le bas ne bouge pas** (`ui/SendDock.tsx`) : le verdict et sa marge, l'attaque et la garde, une
   jauge (un repère blanc pour un seul chiffre : la garde exacte, ou la défense qu'a lue l'espion
   chez un autre joueur, qui laisse le verdict incertain ; une plage hachurée pour une garde
   estimée), et le bouton qui dit combien partent. S'il manque peu, un bouton ajoute ce qui manque ;
   contre un rival mal connu, « Espionner » prend cette place. Les boutons ne bougent jamais ; une
   seule ligne peut s'ajouter au-dessus d'eux, celle qui dit quand la prochaine sonde arrive. Un
   espionnage déjoué se dit en tête de la liste, avec les alertes. Clavier ouvert, ce bas se pose
   dessus, et le nombre qu'on tape reste visible : après « Espionner », c'est lui qui revient à la vue,
   et la phrase d'échec attend en haut de la liste. Il y revient encore si le rapport d'un vrai joueur
   arrive en retard, ou quand la ligne des sondes s'ajoute en bas. La question du 24/12/2026 : « Quand
   le rapport d'un vrai joueur arrive, le nombre que vous tapez peut sortir de l'écran : A, on corrige
   une troisième fois, ou B, on laisse ainsi ? » Sa réponse : « A ».
7. **À l'ouverture, le dernier groupe envoyé contre cette sorte de cible est reproposé**, réduit à ce
   qu'on a encore : `game/partyMemory.ts` le garde sur l'appareil, sous la même clé qu'avant, et
   `openingChoice` (`game/partyChoice.ts`) le réduit.
8. **Partout pareil** : proie, prédateur, événement (`ui/PreySheet.tsx`), rival (`ui/RivalSheet.tsx`),
   renfort à un allié (`ui/DefendSheet.tsx`), dans le même cadre (`ui/SendSheet.tsx`). Un renfort n'est
   pas un combat dont on connaît l'issue : ni « Juste assez », ni prévision, ni héros. Une récolte
   n'emmène aucune cellule fille : sa fiche ne change pas.
9. **Les tailles du dessin** : l'image fait 88 px en tête, 40 px sur une fiche étroite, et le héros
   qui mène 36 px. C'est une exception à G-05, comme la graisse 600 des trois choix (G-41) et les
   coins de 2 px de la jauge (G-45) : les trois sont écrites dans la charte.
10. **Contre un vrai joueur, « Juste assez » marche après un espionnage réussi.** Ses mots, le
    24/12/2026 : « le juste assez fonctionne seulement si espionnage réussi contre un joueur ». Aucune
    question ne portait là-dessus : il l'a écrit de lui-même, après avoir été informé que ce bouton
    n'existait pas contre un vrai joueur. Il prend donc le plus petit groupe qui dépasse la garde que
    l'espionnage a lue ; sans espionnage réussi, il est éteint. Le verdict, lui, reste « incertain »
    (ADR 0143, point 5).

Aucune règle du jeu ne change : forces, pertes, ordres et sauvegarde sont les mêmes.

## Où vivent les calculs

« 1/3 » et le choix du groupe sont dans `packages/client/src/game`, pas dans `core` : le serveur reçoit
un groupe, jamais la façon dont il a été choisi. Ce n'est pas une règle, c'est une commodité de la
main, comme la mémoire du dernier groupe. Toutes les forces viennent toujours de `core`.

Le reste du tiers va aux plus grands restes, puis à l'ordre de l'écran. Le « ×2 » est mesuré avec la
force du combat lui-même (`counterOf`) : contre un rival dont les branches le changent, il n'annonce
jamais un avantage que le moteur n'accorde pas.

## Lecture de Claude (proposition, pas de lui)

- **« Espionner » reste visible même quand la victoire est sûre** : le dessin l'enlevait. Un rapport
  dit aussi ce qu'il y a à prendre, et le tutoriel de l'espionnage vise ce bouton. S'il manque peu et
  que la garde est connue, exacte ou lue dans le rapport d'un joueur, ou qu'aucune sonde n'est prête, le
  bouton d'ajout prend sa place. Plus de sonde : une ligne dit quand la prochaine arrive.
- **Les sondes qui restent se lisent dans l'en-tête** (un œil et « 3 / 8 »), à côté du temps et de
  l'énergie, là où le dessin met le coût de l'attaque. C'est un écart à G-20, qui veut le coût sur le
  bouton ou juste au-dessus : une ligne de plus en bas prendrait de la place à la liste et
  disparaîtrait après chaque réussite. Le compte s'en va quand il n'y a plus rien à espionner.
- **La bulle ne se montre que si elle change l'issue**, à droite de la jauge : à côté du
  verdict, elle poussait la marge hors de sa ligne. L'ADR 0143, point 13, la montrait dès qu'une
  garde se lisait.
- **Le rapport d'espionnage s'écrit en icônes et en chiffres**, comme dans les Récits (G-60) ; chaque
  phrase est dite à voix haute. Aucun dessin validé ne le montrait. La phrase « Des Récepteurs plus
  hauts en apprendront davantage. » disparaît. Contre un autre joueur, il compte des cellules filles,
  jamais une force d'attaque.
- **« Juste assez » contre un vrai joueur : ce que nous avons ajouté à sa phrase** (point 10). Le
  bouton d'ajout vise le même chiffre, la garde du rapport. « Espionnage réussi » veut dire un rapport
  qui dit la garde et n'est pas expiré. Éteint, le bouton dit toujours le chemin (G-38) : construire
  les Récepteurs quand il n'y en a pas, espionner d'abord, ou des Récepteurs plus hauts quand ils sont
  trop bas ou que la sonde vient d'être déjouée. La sonde partie, il dit que sa réponse arrive ; si
  toute l'armée reste sous la garde du rapport, faire naître des cellules filles, comme contre un
  rival simulé. Contre un rival simulé, une proie ou un prédateur, rien ne change.
- **Une victoire sûre contre une garde estimée montre sa marge**, comptée sur le haut de la plage,
  comme le dessin. Avant, elle n'en montrait pas. Incertaine ou perdue, aucune marge.
- **Ce que la garde d'un rapport ne compte pas.** Elle vaut celle du duel, bonus, Paroi, héros et voisins
  alliés compris, si rien n'a changé depuis l'espionnage. Il y manque les cellules filles qu'un allié
  envoie en renfort, et le contre des 27 chemins, qu'aucun joueur ne peut encore choisir
  (`UNOPENED_ORDERS`). La fiche ne dit rien de plus que le rapport (B-18) ; sa note rappelle que le
  combat se joue à l'arrivée, contre la vraie défense.
- **Sur un écran de 790 px de haut ou moins, les raccourcis s'effacent le temps de la frappe**, et
  reviennent quand le clavier se ferme ; à 640 px ou moins, l'image aussi. Avec un clavier de 330 px,
  la prévision et la ligne des sondes, ils ne laisseraient pas sa place au nombre qu'on tape.
- **Entrée, dans un nombre, le garde et ferme le clavier** ; elle n'envoie pas. On règle souvent
  plusieurs lignes, et un envoi coûte de l'énergie. Au Centrosome, un seul nombre se tape, et Entrée
  fait naître (ADR 0163).
- **Faire défiler la liste en posant le doigt sur un curseur ne change pas le nombre.** Le navigateur le
  change dès que le doigt se pose ; quand il prend le geste pour défiler, le nombre d'avant revient, et
  le bouton marqué avec lui (`undone`).
- **« Comme la dernière fois. » disparaît**, le dessin ne l'écrit pas : les curseurs le montrent.
- **Les mots « Juste assez » reviennent à l'écran**, contre l'ADR 0143, point 13, parce que le dessin
  validé les écrit. « Tout », « 1/3 » et « Juste assez » choisissent un groupe et n'envoient rien ;
  ce ne sont pas des verbes : c'est une exception à G-14, écrite dans la charte. Le bouton qui envoie
  garde son verbe.
- **« Aucune cellule » et « Garde inconnue » s'écrivent aussi**, à côté de leur icône, contre l'ADR
  0143, point 13 : dans ces deux cas, il n'y a ni verdict ni marge à montrer en chiffres. Aucune
  image validée ne montre ces deux textes.
- **La cellule fille que craint une proie** se lit sur les lignes (« ×2 ») ; la phrase
  « Point faible » ne revient que si l'on n'en a aucune, ou si les lignes ne se montrent pas (une chasse en route ou
  empêchée). Contre un rival simulé, le rapport d'espionnage qui connaît ses troupes l'écrit
  toujours, et les lignes la marquent aussi.
- **La forme du camp** (un rond, un losange) n'est plus sous l'image d'une fiche d'envoi, comme dans
  le dessin ; le lecteur d'écran la dit toujours, et la carte la montre.
- **La zone, les règles entre joueurs et la note d'un prédateur** viennent après les lignes. Le rapport
  d'espionnage et les alertes restent avant.
- **Les grands nombres s'abrègent** dans le verdict, la jauge et le bouton (« 12,3k ») dès 10 000 ; le
  lecteur d'écran dit la marge et la garde en entier, et le nombre à taper reste entier.
- **Sur une fiche de 360 px de large ou moins** (un téléphone de 320 ou de 360 px, ou la fiche de
  côté d'un ordinateur, 300 px), l'image fait 40 px, le nombre à taper descend à côté du curseur et
  deux boutons perdent leur icône, pour que leurs mots tiennent sur une ligne. Sous 480 px de haut,
  la fiche entière défile.

## Mesure (C-17)

Un geste par façon de choisir, compté à l'envoi accepté, sur la dernière façon utilisée : `partyAll`,
`partyThird`, `partyJust`, `partySlid`, `partyTyped`. `forecastAdd` continue ; `forecastSpy` compte
désormais chaque « Espionner » touché dans la fiche d'un rival, et non plus le seul bouton de la
prévision : ses totaux d'avant et d'après cette version ne se comparent pas. `troopKept` compte un
groupe reproposé et envoyé tel quel. Un premier envoi laissé sur « Tout » sans rien toucher ne compte
rien. Le « ? » d'un renfort se compte à part (`legendDefend`), celui des autres fiches d'envoi reste
`legendForecast`. `forecastJust` n'est plus envoyé ; il reste dans la liste pour ses totaux passés
(C-16).

## Conséquences

- La fiche du renfort était un voile écrit à la main ; elle passe par `ui/Dialog.tsx` (F-12, G-17), et
  se charge à son ouverture (F-15).
- La fiche d'un rival sort de `ui/RivalsView.tsx` : `ui/RivalSheet.tsx`, `ui/RivalReport.tsx` et
  `game/rivalView.ts`.
- `scripts/essais/envoi-armee.cjs`, lancé à la main, ouvre dans un navigateur les états de sa liste
  `SCENES`, à 320, 375, 412 et 1280 px (l'anglais à 320 seulement, le clavier ouvert sur les tailles
  de téléphone, et sur deux écrans plus courts avec un grand clavier) : l'état voulu est bien à
  l'écran, rien ne dépasse de la fiche, aucun texte n'est coupé en largeur ni en hauteur, le bouton
  d'envoi n'est pas caché. La fiche de récolte est seulement photographiée. Il joue aussi un envoi entier, à la souris et au clavier, puis la
  réouverture ; sur téléphone, de vrais gestes tactiles font défiler la liste et glisser un curseur.
- Le clavier du téléphone y est simulé. Il reste à vérifier sur un iPhone et un Android réels.
