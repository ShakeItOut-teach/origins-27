# ADR 0182 — Un organite reste où on le lâche : plus de cases sur la lame

Date : 2026-12-24 · État : acceptée pour la pose libre et ses trois limites (propriétaire) ; les
choix marqués « Claude » plus bas restent à confirmer par lui, sauf le rond pointillé (point 4) et la
pose d'un simple toucher (point 5), confirmés le 28/12/2026 (ADR 0254).
Remplace, dans l'ADR 0134, « Libre, aimanté à la grille » (point 3, Arranger) et les vingt cases du
tour ; dans l'ADR 0150, l'aimant, l'échange de deux organites et le pas d'une case au clavier ;
dans l'ADR 0152, les places et les listes de séparation des pastilles (décisions 12, 13 et 15) ;
dans l'ADR 0178, les cases à toucher (décision 2). Change les règles G-05, G-06, G-07, G-19 et G-46
de la charte (`docs/identite/charte.md`).
Modifiée par l'ADR 0179 (24/12/2026) : l'eau va d'un bord à l'autre, la plaque n'est plus carrée,
l'organite s'arrête à 96 px ; il ne reste sur l'eau que le minuteur (§ 7 : ni file, ni pastille réunie,
ni nom visé). Les passages sur la file, la pastille réunie et le nom visé (§ 7, § 8, « Ce qu'on vérifie »,
« Conséquences ») disent l'état d'avant l'ADR 0179. Depuis, le minuteur évite aussi le niveau des autres
organites (ADR 0179, § 5).
Changée en partie par l'ADR 0290 (02/01/2027) : le même calcul place le bouton « Finir », qui évite aussi
l'organite en chantier ; les places d'origine sont rangées par section.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 24/12/2026, après avoir essayé la branche `deplacer-au-doigt` sur son téléphone, le propriétaire a
écrit, mot pour mot :

> « Le déplacement est trop modulaire. J'aimerais bien qu'il puisse être un peu plus étatique »

Puis, à la question de la session qui coordonne :

> « Bonne nouvelle si je comprends bien : le bâtiment se déplace maintenant sur votre téléphone. C'est
> bien ça ? […] A. Il va de place en place […] B. Les bâtiments ne flottent plus […] C. Il est plus dur
> à décrocher […] Laquelle vous voulez : A, B, C, ou plusieurs ? »

sa réponse, mot pour mot :

> « Oui quand je sélectionne un il suit mon doigt. »

> « Ce sont les emplacements que je trouve dommage. J'aimerais que ce soit un peu plus libre sur tout
> l'espace de la plaque. Sans emplacement prédéfinis »

Trois limites lui ont ensuite été écrites, mot pour mot :

> « La cellule du milieu reste dégagée […] Un bâtiment lâché dessus glisse juste à côté.
> Deux bâtiments ne se superposent pas. Le second se pose au plus près, et ils n'échangent plus leurs
> places.
> Rien ne sort de la plaque. »

Sa réponse, mot pour mot : « Bien pour les lilites » (les limites).

## Décision

### 1. La pose libre (propriétaire)

- Un organite reste là où le doigt le lâche, n'importe où sur la plaque. Plus de case, plus d'aimant,
  plus d'échange.
- Lâché sur la cellule, sur un voisin ou hors de la plaque, il glisse au point libre **le plus proche**
  du doigt. Le voisin ne bouge pas.
- Qui n'a rien déplacé garde la disposition d'avant, au même endroit.

### 2. Ce qui est réservé à la cellule

La place réservée suit le dessin (`cell/reach.ts`, qui partage ses mesures avec `cell/draw.ts`) : un
rond au bord de ce qui se dessine vraiment (la membrane, les cils, la paroi, l'essaim), et de
petits ronds pour ce qui dépasse d'un seul côté (la bouche, les bourgeons, le fouet). Une jeune
cellule laisse donc plus de plaque qu'une grande. `cell/reach.test.ts` rejoue le dessin et vérifie que
rien ne dépasse, et qu'il reste moins d'un huitième d'organite inutile autour.

Quand la cellule grandit, un organite posé tout contre elle s'écarte à l'écran. Sa place choisie n'est
pas réécrite, jusqu'à la prochaine pose (§ 3).

### 3. La place gardée

- Une place est **une part de la plaque**, de 0 (contre le bord gauche, ou haut) à 1 (contre le bord
  droit, ou bas), sur chaque côté : jamais des pixels. Rien ne suppose une plaque carrée. L'organite
  mesure un sixième du petit côté.
- La clé est neuve : `o27.lame.v2`. Sans elle, le jeu lit l'ancienne, `o27.lame.v1`, et ne la réécrit
  jamais : une version d'avant du jeu, rouverte sur le même appareil, retrouve ses cases, et ce qu'elle
  enregistre n'efface pas les places libres (C-16). Un ancien numéro de case se relit au même endroit
  exact (la case `colonne, rangée` devient `colonne / 5, rangée / 5`). Une valeur abîmée est oubliée,
  les autres restent (F-19). Des places libres écrites sous l'ancienne clé par un essai de cette
  branche se relisent aussi.
- Une disposition posée sur une plaque large peut se toucher sur une plaque étroite. Le jeu écarte
  alors les organites **à l'écran seulement** : le dernier posé garde sa place, les autres vont au plus
  près. Tant que le joueur ne pose rien, ce qu'il a choisi n'est pas réécrit, et revient sur la plaque
  large.
- **Poser un organite ne déplace pas les autres.** La pose garde la disposition que le joueur voit : un
  organite écarté par la cellule ou par une plaque étroite prend pour place celle où il est à l'écran.
  Garder l'ancienne place le ferait sauter au premier geste fait ailleurs.
- Un organite neuf dont la place d'origine est prise se pose à côté. Si le joueur a tout serré au
  point de ne laisser aucun trou, quelques organites s'écartent pour lui en faire un.

### 4. Pendant le glisser, l'arrivée se voit (choix de Claude, à confirmer, sauf le rond pointillé, confirmé, ADR 0254)

Si l'organite ne peut pas rester sous le doigt, un rond pointillé à l'accent montre où il se posera.
Dans l'eau libre, rien : il se pose là où il est. Lâché ailleurs, il y glisse en 0,26 s
(`--dur-glide`) ; « réduire les animations » coupe ce mouvement.

### 5. Le second chemin, sans cases (choix de Claude, à confirmer, sauf la pose d'un simple toucher, confirmée, ADR 0254)

Le doigt levé sans avoir glissé garde l'organite pris (ADR 0178). La bulle dit « Touchez l'endroit où
le poser. » : toute la plaque se touche. Repris au doigt ou à la souris, il suit sans nouvel appui
long, et se pose où on le lâche. Touché lui-même sans glisser, Échap, un toucher hors de la plaque ou un
autre onglet le repose. Les cercles des cases disparaissent. « Lâché sur place » se mesure
maintenant au doigt : moins de 10 px, le seuil des appuis longs du jeu (`game/glyphName.ts`).

### 6. Au clavier et à la voix (choix de Claude, à confirmer)

- Chaque flèche le déplace d'un quart d'organite, dans son vrai sens. Un voisin ou la cellule sur le
  chemin : il passe derrière, sur la même ligne. Au bord, il s'arrête.
- Un lecteur d'écran lit sa place avec son nom (« 12 % depuis la gauche, 2 % depuis le haut »), et la
  nouvelle place est annoncée après chaque déplacement. Au doigt, un lecteur d'écran ne peut pas viser
  un point de la plaque : quatre boutons, cachés à l'œil, le poussent dans les quatre sens tant qu'il
  est pris (F-11, G-19). À la prise, il entend « Organite pris. Les boutons « Déplacer », à la fin de la
  lame, le poussent. » ; la bulle à toucher ne se lit qu'à l'œil. La zone vocale naît vide : l'astuce de
  l'appui long est à côté, pas dedans (ADR 0164).
- Une flèche avec Alt, Ctrl ou Cmd reste au navigateur.

### 7. Les pastilles se posent selon la place réelle

`crowding`, `edgeSpot`, `CORE_CROWDING`, `isBeside` et les formules de la feuille par case
disparaissent en entier. À leur place, `game/slideMarks.ts` cherche pour chaque pastille (minuteur,
file, pastille réunie, nom de l'organite visé) l'eau libre autour de son organite, en pixels : elle
évite les autres organites, leurs points dorés, les autres pastilles, le niveau de son organite et le
médaillon du Noyau, et reste dans la plaque.

Ce qui reste des décisions de l'ADR 0152 : le minuteur prend la place du niveau ; il se pose dessous
s'il y a de l'eau, la file dessus, centrés tant que rien ne gêne ; la pastille réunie est en long, ou
en hauteur sans le point là où l'eau est étroite. Le niveau et le point doré restent posés sur
l'organite, comme avant.

Ce qui change :

- le minuteur et la file ne se séparent plus jamais ; l'ADR 0152 les séparait quand la file d'un
  voisin prenait la place ;
- la pastille du Noyau est posée par la même règle que les autres (`ui/SlideLayer.tsx`), sous la
  cellule tant qu'il y a de l'eau.

### 8. Le coût (F-16)

Le point libre est exact, sans balayage : un organite gêné finit toujours contre un ou deux bords, et
seuls ces points sont essayés (environ 430 pour treize organites). Les places se refont quand la
disposition, la cellule ou la plaque change ; les pastilles, quand une pastille paraît, disparaît ou
bouge. Le minuteur qui descend ne refait rien : sa place est comptée pour six signes. Mesuré sur le
poste : 0,1 ms pour les places, 1,1 ms pour les pastilles.

### 9. Ce qu'on mesure (C-17)

Aucun geste nouveau. `slideMove` compte un organite vraiment déplacé, `slideTap` celui posé d'un
toucher (compté dans les deux, ADR 0178). Une suite de flèches sur le même organite compte pour un
déplacement, puisqu'un pas est maintenant petit. Reposé à la même place, rien n'est compté.

## Ce qu'on vérifie

- `game/slidePlace.test.ts`, `game/slideLook.test.ts` : la place gardée, les vingt cases d'avant, les
  valeurs abîmées.
- `game/slideLayout.test.ts` : la disposition d'origine ; le point libre comparé à un balayage serré ;
  des poses au hasard sur une plaque carrée, haute et large, sans chevauchement ; une pose qui laisse
  les autres en place ; la plaque bloquée ; les flèches.
- `game/slideMarks.test.ts` : tout chantier avec toute file, à la disposition d'origine, sans rien
  toucher de 40 à 82 px ; des poses au hasard.
- `game/useSlideMoves.test.ts` : lâcher, viser, toucher, pousser, et ce que chaque geste compte.
- `scripts/essais/deplacer-organite.cjs`, dans un vrai navigateur, au doigt simulé, à 320 × 568,
  375 × 667, 375 × 812, 412 × 900 et 1280 × 800, palier 9, un chantier et une file. Il se lance à la
  main ; la CI ne le lance pas (F-22).

## Conséquences

- **LP-01** (`docs/plans/2026-12-22-lame-petits-telephones.md`) n'est pas fermé. À 375 × 667
  (organite de 31 px), à la disposition d'origine, minuteurs et files ne se touchent plus, sauf dans
  un cas sur 182 ; un nom visé peut encore toucher un voisin. À 320 × 568 (20 px), une pastille est
  plus large que deux organites : elles se touchent toujours. Il faut une lame plus grande, pas une
  autre règle de place.
- Des organites serrés exprès les uns contre les autres peuvent ne laisser d'eau à aucune pastille :
  elle passe alors là où elle gêne le moins. Sur 200 dispositions au hasard de treize organites, au
  plus 3 % à 47 px, 2 % à 55 px, 1 % à 82 px.
- Fichiers : `game/slidePlace.ts`, `game/slideMarks.ts`, `game/slideSpoken.ts`,
  `game/useSlidePlaces.ts`, `game/useSlideMoves.ts`, `cell/reach.ts`, `ui/SlideMarks.tsx`,
  `ui/SlideMarks.css` et `ui/SlideSea.tsx` (nouveaux) ; `game/slideLayout.ts`, `game/useSlideDrag.ts`,
  `ui/Slide.tsx`, `ui/SlideLayer.tsx`, `ui/SlideOrganelle.tsx`, `ui/CellSlots.tsx`, `ui/SlotLevel.tsx`
  et leurs feuilles ; `game/coreRoom.ts` et `ui/SlideSpots.tsx` retirés. Le registre
  `docs/regles/dette.json` baisse.
- Le poids du premier chargement baisse : 374,3 Ko de code avant, 372,7 après (plafond 375,
  inchangé) ; le calcul des places se charge avec les organites, à la demande. 18,9 Ko de styles,
  avant comme après.
- La plaque gardait ici sa forme carrée : l'ADR 0179 l'a changée. L'essai la déforme exprès (3 / 4
  et 4 / 3) pour vérifier que les organites suivent.
