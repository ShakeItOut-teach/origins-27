# ADR 0174 — Envoyer son armée d'un toucher : Tout, 1/3, Juste assez, ou un curseur

Date : 2026-12-23 · État : acceptée (demande et accord du propriétaire du 23/12/2026) ; ce qui est
marqué « Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie l'ADR 0143 (points 5 et 13 : la prévision d'une fiche) et le point QV-07 du plan
`docs/plans/2026-12-08-qualite-de-vie.md` (la phrase « Comme la dernière fois. »). Suit l'ADR 0163,
point 4, qui réservait le curseur commun à ce chantier.

## Contexte

Pour chasser ou attaquer, on partait avec toute son armée, puis on retirait ou ajoutait une cellule
fille à la fois. Ses mots, le 23/12/2026 :

> « Il manque aussi de facilité pour envoyer nos troupes au combat, on doit sélectionner +1 par +1
> chacune de nos troupes, on devrait pouvoir toucher une touche pour envoyer tout, 1/3 de notre armée
> ou bien a chaque troupe sélectionné un curseur pour donner le nombre que l'on veut que l'on fait
> glisser horizontalement. »

Des dessins lui ont été montrés le même jour (`capture\maquettes-armee\`, hors du dépôt). Sa réponse :

> « Oui les dessins me conviennent, lance le chantier »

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
   jauge (un repère blanc pour une garde exacte, une plage hachurée pour une garde estimée), et le
   bouton qui dit combien partent. S'il manque peu, un bouton ajoute ce qui manque ; contre un rival mal
   connu, « Espionner » prend cette place. Clavier ouvert, ce bas se pose dessus.
7. **À l'ouverture, le dernier groupe envoyé contre cette sorte de cible est reproposé**, réduit à ce
   qu'on a encore (`game/partyMemory.ts`, inchangé).
8. **Partout pareil** : proie, prédateur, événement (`ui/PreySheet.tsx`), rival (`ui/RivalSheet.tsx`),
   renfort à un allié (`ui/DefendSheet.tsx`), dans le même cadre (`ui/SendSheet.tsx`). Un renfort n'est
   pas un combat dont on connaît l'issue : ni « Juste assez », ni prévision, ni héros. Une récolte
   n'emmène aucune cellule fille : sa fiche ne change pas.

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
  qu'aucune sonde n'est prête, le bouton d'ajout prend sa place, et une ligne dit quand la prochaine
  arrive.
- **Une victoire sûre contre une garde estimée montre sa marge**, comptée sur le haut de la plage,
  comme le dessin. Avant, elle n'en montrait pas. Incertaine ou perdue, aucune marge.
- **Contre un autre joueur, « Juste assez » n'existe pas** : un rapport ne suffit pas à le promettre
  (ADR 0143, point 5).
- **Entrée, dans un nombre, le garde et ferme le clavier** ; elle n'envoie pas. On règle souvent
  plusieurs lignes, et un envoi coûte de l'énergie. Au Centrosome, un seul nombre se tape, et Entrée
  fait naître (ADR 0163).
- **Faire défiler la liste en posant le doigt sur un curseur ne change pas le nombre.** Le navigateur le
  change dès que le doigt se pose ; quand il prend le geste pour défiler, le nombre d'avant revient, et
  le bouton marqué avec lui (`undone`).
- **« Comme la dernière fois. » disparaît**, le dessin ne l'écrit pas : les curseurs le montrent.
- **Les mots « Juste assez » reviennent à l'écran**, contre l'ADR 0143, point 13, parce que le dessin
  validé les écrit : un bouton d'action porte un mot (G-14).
- **La proie que craint la cible** se lit sur les lignes ; la phrase ne revient que si l'on n'a aucune
  cellule fille forte contre elle.
- **La forme du camp** (un rond, un losange) n'est plus sous l'image d'une fiche d'envoi, comme dans le
  dessin ; le lecteur d'écran la dit toujours, et la carte la montre.
- **La zone, les règles entre joueurs et la note d'un prédateur** viennent après les lignes. Le rapport
  d'espionnage et les alertes restent avant.
- **Les grands nombres s'abrègent** dans le verdict, la jauge et le bouton (« 12,3k ») dès 10 000 ; le
  lecteur d'écran dit la marge et la garde en entier, et le nombre à taper reste entier.
- **Sur une fiche étroite** (un téléphone de 320 px, ou la fiche de côté d'un ordinateur, 300 px),
  l'image est plus petite et deux boutons perdent leur icône, pour que rien ne
  passe à la ligne. Sous 480 px de haut, la fiche entière défile.

## Mesure (C-17)

Un geste par façon de choisir, compté à l'envoi accepté, sur la dernière façon utilisée : `partyAll`,
`partyThird`, `partyJust`, `partySlid`, `partyTyped` ; `forecastAdd` et `forecastSpy` continuent.
`troopKept` compte un groupe reproposé et envoyé tel quel. Un premier envoi laissé sur « Tout » sans
rien toucher ne compte rien. `forecastJust` n'est plus envoyé ; il reste dans la liste pour ses totaux
passés (C-16).

## Conséquences

- La fiche du renfort était un voile écrit à la main ; elle passe par `ui/Dialog.tsx` (F-12, G-17), et
  se charge à son ouverture (F-15).
- La fiche d'un rival sort de `ui/RivalsView.tsx` : `ui/RivalSheet.tsx`, `ui/RivalReport.tsx` et
  `game/rivalView.ts`.
- `scripts/essais/envoi-armee.cjs` ouvre chaque état dans un navigateur, à 320, 375, 412 et 1280 px :
  rien ne dépasse, rien n'est coupé, le bouton d'envoi se touche, clavier ouvert compris ; et il joue un
  envoi entier, au doigt et au clavier, puis la réouverture.
- Le clavier du téléphone y est simulé. Il reste à vérifier sur un iPhone et un Android réels.
