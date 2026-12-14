# ADR 0107 — Les décisions du propriétaire : l'allure des cellules filles

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026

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
5. **Le mouvement dans l'océan (10A, 11A, 13A)** arrive dans un second lot, sur sa propre
   branche : le trajet de chaque cellule fille à la façon de son modèle, le choc, le retour avec le
   butin, le camp lu au cerne. Ce n'est qu'une image : l'issue reste calculée par les forces en
   présence, jamais tirée au sort (ADR 0018).

## Mesure (règle C-17)

Ce lot n'ajoute aucune mécanique : il change l'allure. Le geste `troopSheet`, qui compte déjà
chaque fiche de cellule fille ouverte d'un toucher au Centrosome, se compare avant et après le
14/12.

## Conséquences

- **Dessins :** `game/troopKit.ts` (les morceaux, fixes ou qui bougent) et
  `game/glyphsTroopsA.ts`, `B.ts`, `C.ts`, rassemblés par `game/glyphsTroops.ts`. Le compilateur
  refuse une cellule fille sans dessin. Un test vérifie que le rang suit le palier : un rang plus
  haut ne naît jamais plus tôt.
- **Écran :** `ui/TroopGlyph.tsx` (`TroopIcon`) remplace les signes plats de `ui/icons.tsx`.
  `ui/Glyph.tsx` sait ranger ses couches en morceaux qui bougent. `game/livingTroops.ts` dit qui
  vit au Centrosome.
- **Jetons :** `--rank-1` à `--rank-5`, `--font-size-tag`, et pour la vie des cellules filles
  `--dur-beat`, `--dur-stroke`, `--dur-sway`, `--dur-drift`, `--dur-spin`, `--ease-steady`.
- **Charte :** G-05 (tailles des cellules filles), G-06 (l'étiquette du rang), G-40 (la seule
  exception), § 7 (le dessin, le lavis sans flou de ce qui bouge), § 8 (les durées), § 11.
- **Plan :** CS-06 (ce lot) et CS-07 (la carte), dans `docs/plans/2026-12-14-charte-stricte.md`.
- **Note de mise à jour** (ADR 0100, point 8) : `troopLook`, montrée avec le Centrosome.
