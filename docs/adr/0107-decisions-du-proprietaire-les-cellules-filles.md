# ADR 0107 — Les décisions du propriétaire : l'allure des cellules filles

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026 · changée en partie par
l'ADR 0131 (point 4 : les silhouettes immobiles sont celles des niveaux fermés, grises, sous
cadenas ; le geste `troopSheet` compte une cellule fille choisie) et par l'ADR 0163 (point 4 : les
silhouettes des niveaux fermés se montrent d'un toucher)

Remplacé en partie par l'ADR 0196 : au point 2, au Centrosome, le niveau se lit dans la rangée des
niveaux, pas au coin de la grande troupe ni des rôles (choix de Claude, à confirmer).

Remplacé en partie par l'ADR 0181 : au point 5, sur la carte, 3, 5 ou 12 cellules sans leur rang, qui
se tournent vers leur route, et une bulle pour une récolte.

Remplacé en partie par les ADR 0143, 0168 et 0169 : au point 5, ni cerne ni choc dessiné ; le
groupe en route vit dans `game/cutTrips.ts` et `ui/MapTrips.tsx` ; `game/troopMarch.ts`,
`ui/TroopMarch.tsx`, `cell/oceanTrails.ts`, `--dur-clash` et `--dur-loss` n'existent plus.

## Contexte

Le 13/12, le propriétaire a demandé, mot pour mot :

> « Pareil pour l'allure de nos cellules filles et les mouvements qu'elles feront dans le monde
> quand lancée contre des adversaires (marchent ou se déplacent) et icones dans le centrosome qui
> les montrent "vivantes" »

Ce qui n'est pas entre guillemets n'est pas de lui.

Les cellules filles étaient de petits signes plats, au trait, différents des icônes gravées du
reste du jeu (charte G-01). Leur rang ne se voyait nulle part.

Claude lui a montré des planches (<https://claude.ai/artifact/KTr1aaQjSux9c7wy8p6czM>, planches
XI à XV), avec des questions à options lettrées. Les questions sont de Claude, pas de lui :

- Question 8 : « Le dessin des cellules filles ». A : la gravure complète, comme les onglets.
- Question 9 : « Le rang sur la silhouette ». A : une étiquette de papier au coin, le chiffre en
  Plex Mono.
- Question 10 : « Le trajet sur la carte ». A : chacune avance comme son modèle (cils, fouet,
  ondulation, reptation, bonds, marche ou dérive).
- Question 11 : « L'image du combat ». A : le choc ; les deux groupes s'avancent l'un vers l'autre,
  puis les pertes s'effacent.
- Question 12 : « Les icônes vivantes au Centrosome ». A : chacune bat doucement de ses cils, de son
  fouet ou de ses pattes, sans se suivre ; celle qu'on a choisie nage pour de bon.
- Question 13 : « Les teintes des rôles ». A : une teinte par rôle (garance pour qui frappe, bleu
  de Prusse pour qui défend, vert-de-gris pour qui file, gomme-gutte pour qui porte) ; sur la
  carte, le camp se lit au cerne, simple pour le joueur, double pour l'ennemi.
- Question 17 : « Les cinq couleurs ». A : vert tendre, bleu clair, violet clair, ocre clair, puis
  l'encre pour le rang 5.
- Question 18 : « La taille de l'étiquette ». A : le chiffre à 10 px, l'étiquette serrée.

Il a répondu, mot pour mot, en trois messages :

> « 8A 9A (diminuer la taille du cadre et du chiffre et lui donner une couleur qui est rappelée
> dans le centrosomme pour le type de troupe genre t1 vert clair, t2 bleu clair etc jusqu'a t5 ok ? »

> « 10A 11A 12A 13A »

> « 17 A 18 A »

Le 14/12, après la sortie du second lot, à la question « Faut-il que l'organisme attaqué s'avance
lui aussi au choc ? » (question de Claude), et après avoir vu le rond de papier sous les
silhouettes sur la carte :

> « Non il ne doit pas s'avancer. Et ne met pas le cercle blanc autour des filles dans l'océan »

Les questions 17 et 18 sont nées de son premier message : la planche XV lui a montré les cinq
couleurs et les deux tailles avant qu'il choisisse.

## Décision

1. **Le dessin (8A, 13A).** Chaque cellule fille a sa silhouette gravée, fidèle à son modèle
   vivant, comme les onglets : ombre, papier, lavis, hachures, contour (`game/engrave.ts`, G-01,
   G-08). Tête vers la droite, le sens du trajet. Son lavis dit son rôle : garance pour qui frappe,
   bleu de Prusse pour qui défend, vert-de-gris pour qui file, gomme-gutte pour qui porte, encre
   pâle pour qui fait les deux. La silhouette et le nom disent aussi le rôle (G-57).
2. **Le rang (9A, 17A, 18A).** Le rang est dans une étiquette serrée au coin, le chiffre en Plex
   Mono à 10 px, cerclée du filet d'encre de la charte (1,5 px, G-46), son bord d'un pas de
   l'échelle (4 px, G-44). Sa couleur est celle de son rang : vert tendre (1),
   bleu clair (2), violet clair (3), ocre clair (4), l'encre au rang 5, chiffre couleur d'os. La
   même étiquette se retrouve partout, Centrosome compris. Le chiffre double la couleur (G-57).
   - **Lecture de Claude, pas du propriétaire :** dans un texte (20 px, la faiblesse d'une proie
     ou d'un rival), l'étiquette se tait ; le nom est juste à côté.
   - Les textes du jeu disent « niveau », jamais « rang » (G-34).
3. **Une seule taille sous 12 px.** Le chiffre de l'étiquette, à 10 px, est la seule exception à
   G-40 et à l'ADR 0098, par le choix 18A. C'est un jeton à part, `--font-size-tag`. Jamais un
   texte ne le prend. `theme/typography.test.ts` le vérifie : une seule taille sous 12 px, et une
   seule règle qui l'emploie, celle de l'étiquette.
4. **Les icônes vivantes (12A).** Au Centrosome :
   - les cellules filles qu'on peut faire naître battent doucement d'un seul morceau : cils,
     fouet, pattes ou queue ;
   - celle qu'on a choisie nage pour de bon : tous ses morceaux battent, et le corps avance à sa
     façon ;
   - celles qui attendent leurs gènes restent immobiles ;
   - deux voisines ne battent jamais ensemble : chacune part à son heure ;
   - au plus 12 choses bougent à la fois (G-54) ; au-delà, les suivantes restent immobiles ;
   - « réduire les animations » arrête tout (G-53, par le bloc universel de `theme/app.css`) ;
   - jamais une forme floutée qui bouge (G-54) : un morceau qui bouge garde la teinte de son
     lavis, sans son flou, et la cellule fille qui nage aussi, tout le temps qu'elle nage. À 24 px,
     ce flou fait un demi-point. **Lecture de Claude, pas du propriétaire.**
   - Chaque mouvement a son jeton de durée (G-50, charte § 8) : `--dur-beat`, `--dur-stroke`,
     `--dur-sway`, `--dur-drift`, `--dur-spin`, et la courbe `--ease-steady` pour ce qui tourne.
5. **Le mouvement dans l'océan (10A, 11A, 13A)**, second lot, sur sa propre branche. Ce n'est
   qu'une image : l'issue reste calculée par les forces en présence, jamais tirée au sort
   (ADR 0018).
   - Le groupe d'une attaque ou d'une chasse montre au plus trois silhouettes, les sortes les
     plus nombreuses, chacune avec son rang ; chacune nage à la façon de son modèle (10A). Au
     retour, survivantes et pertes se prennent parmi ces trois-là : jamais plus de trois. Une
     récolte n'emmène pas de cellules filles : elle garde ses trois grains dorés.
   - Le camp se lit au cerne (13A) : simple, bleu de Prusse, autour du groupe du joueur ; double,
     garance, autour du groupe d'un rival qui vient attaquer.
   - Le choc (11A) : arrivé, le groupe pousse deux fois vers sa cible, puis reprend son souffle,
     tant que dure le combat ; ensuite les sortes perdues s'effacent, et les survivantes rentrent,
     avec l'hexagone du sucre si le combat est gagné.
   - **Décision du propriétaire, le 14/12 :** en face, l'organisme visé ne s'avance pas ; seul
     le groupe du joueur pousse. Pas de rond de papier (« le cercle blanc ») sous les cellules
     filles dans l'océan : elles sont gravées pour la planche noire, en trait couleur d'os, comme
     les icônes d'un bouton ouvert, dans le seul cerne de leur camp.
   - **Lecture de Claude, pas du propriétaire :**
     - Le groupe ennemi garde son cercle, sans silhouettes : le moteur ne dit pas au défenseur de
       quoi il est fait.
     - Le cerne bleu du camp (13A) reste : seul le rond de papier est retiré. Pas d'ombre
       portée (une ombre est floue, et le groupe bouge au choc : G-54). Les silhouettes gardent la
       tête à droite, quel que soit le sens du trajet : retournées,
       leur lumière passerait à droite (G-28).
     - Le groupe ne cache ni la cellule du joueur (il ne se dessine pas tout près d'elle) ni
       la proie, qu'il faut pouvoir toucher pendant le combat (il se tient toujours un peu avant
       sa cible, à l'aller, au choc et au retour). Sur une carte très dézoomée, un trajet court ne
       montre donc pas son groupe.
     - Sur la carte, tout le groupe bouge : aucun lavis n'y garde son flou (G-54). Au plus
       12 choses qui bougent : au-delà, une silhouette bat seulement, puis se tient.

## Mesure (règle C-17)

Ce lot n'ajoute aucune mécanique : il change l'allure. Le geste `troopSheet`, qui compte déjà
chaque fiche de cellule fille ouverte d'un toucher au Centrosome, se compare avant et après le
14/12. Pour la carte, chaque rapport de chasse et d'attaque garde déjà si le joueur a touché sa
cible pendant le combat (`outcome.struck`) : la part des combats touchés se compare avant et
après la sortie du second lot.

## Conséquences

- **Dessins :** `game/troopKit.ts` (les morceaux, fixes ou qui bougent) et
  `game/glyphsTroopsA.ts`, `B.ts`, `C.ts`, rassemblés par `game/glyphsTroops.ts`. Le compilateur
  refuse une cellule fille sans dessin. Un test vérifie que le rang suit le palier : un rang plus
  haut ne naît jamais plus tôt.
- **Écran :** `ui/TroopGlyph.tsx` (`TroopIcon`) remplace les signes plats de `ui/icons.tsx`.
  `ui/Glyph.tsx` sait ranger ses couches en morceaux qui bougent. `game/livingTroops.ts` dit qui
  vit au Centrosome.
- **Carte :** `game/troopMarch.ts` dit où en est chaque groupe (aller, choc, retour), ce qu'il
  montre et où il se tient ; `ui/TroopMarch.tsx` le dessine, par-dessus la planche ;
  `cell/oceanTrails.ts` ne dessine plus de grains au bout du trajet d'un groupe.
- **Jetons :** `--rank-1` à `--rank-5`, `--font-size-tag`, et pour la vie des cellules filles
  `--dur-beat`, `--dur-stroke`, `--dur-sway`, `--dur-drift`, `--dur-spin`, `--ease-steady` ;
  sur la carte, `--dur-clash` et `--dur-loss`.
- **Charte :** G-05 (tailles des cellules filles), G-06 (l'étiquette du rang), G-40 (la seule
  exception), § 7 (le dessin, le lavis sans flou de ce qui bouge), § 8 (les durées), § 11.
- **Plan :** CS-06 (ce lot) et CS-07 (la carte), dans `docs/plans/2026-12-14-charte-stricte.md`.
- **Notes de mise à jour** (ADR 0100, point 8) : `troopLook`, montrée avec le Centrosome ;
  `troopMarch`, montrée avec la carte (retirée le 24/12/2026, avec les notes de la grande mise à
  jour).
