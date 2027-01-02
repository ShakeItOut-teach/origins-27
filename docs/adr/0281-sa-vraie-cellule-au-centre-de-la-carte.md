# ADR 0281 — Sa vraie cellule au centre de la carte

Date : 2027-01-01 · État : demandé par le propriétaire (01/01/2027) ; ce qui est marqué « Choix de Claude » est à
confirmer par lui. Remplace un choix de Claude de l'ADR 0193, resté à confirmer : « sa propre cellule porte son portrait
sur la carte ».

Changé en partie par l'ADR 0283 (01/01/2027) : au point 5, la place de la petite cellule suit la règle 9 de cet ADR ; le
cadre rond reste.

## Contexte

« C'est moche faut remplacer la cellule », sur une capture de la goutte au premier jour. Au centre, le joueur voyait son
portrait (ADR 0191) : un dessin simplifié, qui ne ressemblait ni à la cellule de l'onglet Cellule, ni aux gravures
autour. Sur la même capture, la petite cellule du guide était coupée sous la barre du haut, et son cadre carré entourait
un lieu rond.

## Décision

1. Au centre de la goutte, à sa case dans l'océan et dans la fenêtre d'une remontée, le joueur voit sa cellule telle que
   l'onglet Cellule la montre : même code (`cell/draw.ts`), mêmes organites, mêmes évolutions, même teinte.
2. Elle est peinte une fois sur une petite toile (`cell/still.ts`, `ui/MapCell.tsx`), et repeinte seulement si un
   organite, un gène ou la teinte change. Rien ne tourne pendant que la carte défile. `cell/pen.ts` rend sur une toile
   simple ce que PixiJS rend dans l'onglet : pas de PixiJS sur la carte, pas de deuxième dessin à tenir. Si
   l'appareil refuse la toile, l'ancien dessin prend la place, comme dans le profil.
3. L'anneau signature reste le repère « c'est vous », en 2,5 px comme les autres anneaux de la carte.
4. Le portrait choisi reste partout où l'on voit un joueur comme les autres le voient : l'en-tête, « Ma partie » (voir
   le point 6), les classements, les amis, les fiches, et les autres joueurs dans l'océan. Choix de Claude : un joueur
   qui a choisi une tête de héros ne la voit plus sur sa propre carte.
5. Près du bord de la carte, la petite cellule du guide se pose à côté du lieu, du côté où il y a de la place
   (`game/guideRoom.ts`). Le cadre d'un lieu est rond comme lui.
6. « Oui, mets ma vraie cellule en haut à droite » (propriétaire, 01/01/2027). Le bouton « Ma partie » et le grand aperçu
   du profil montrent la vraie cellule (`ui/TrueCell.tsx`, `cell/stillFace.ts`) à la place du dessin simplifié par
   défaut. Qui a choisi un héros, un contour ou une eau garde sa photo : c'est son choix. Le fond est transparent. En
   40 px, les bulles, les cils, la paroi et ce qui dépasse du corps ne se dessinent pas ; l'aperçu les montre tous.
   L'ancien dessin tient la place pendant le chargement, puis s'efface en fondu ; il reste si le nouveau ne vient pas.
   Dans la page de profil, la case « Votre cellule » la montre toujours, et l'image de « Figure » tant qu'aucune tête
   n'est choisie ; les images de l'eau et du contour ne changent pas.

## Conséquences

Le dessin se charge à part, pas au premier chargement. Une évolution nouvelle dessinée dans `cell/draw.ts` paraît
d'elle-même sur la carte et sur le profil. Les longs cils et l'essaim peuvent être coupés par l'anneau de la carte : la
cellule garde ainsi sa taille.

Les autres joueurs, les classements et les rapports gardent le dessin simplifié : y mettre la vraie cellule demanderait
que le serveur donne les organites et les évolutions de chacun, que seul l'espionnage montre aujourd'hui (B-18).
