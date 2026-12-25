# ADR 0116 — Les décisions du propriétaire : l'APEX en unité, sa gravure

Date : 2026-12-15 · État : choix du propriétaire du 15/12/2026 ; sort avec l'écran du tournoi (BP-05) ; sur la planche noire, un cerne
couleur d'os (son choix du 15/12/2026)

## Contexte

Au tournoi des APEX (ADR 0111), chaque APEX combat comme une unité, à côté de ses cellules
filles. Il lui fallait un pictogramme pour la fiche de l'armée, la liste, le rapport de combat et
la planche noire.

Claude lui a montré une planche (<https://claude.ai/artifact/E5crjqNGaTmDQw5pXPtNqJ>) et deux
vidéos (C et D), avec quatre façons. Les lettres et leurs textes sont de Claude, pas de lui :

- A : la silhouette gravée, avec une étiquette « APEX » au coin ;
- B : la silhouette gravée dans un double filet ;
- C : sa gravure (`public/apex/<lignée>.webp`, ADR 0065), simplement réduite ;
- D : une silhouette tirée de sa gravure, gravée comme les cellules filles, sans marque.

La planche lui disait que les règles G-01 (une seule famille d'icônes gravées) et G-04 (une même
chose, un même dessin) penchent vers une silhouette, et lui laissait juger si ses gravures se
lisent en petit.

Il a répondu, mot pour mot, le 15/12/2026 :

> « Proposition C. Mais quand un APEX est dans l'armée, les cellules filles deviennent 2x plus
> petites. »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **L'icône de l'APEX en unité est sa gravure (C).** La même image que sa planche, recadrée sur
   l'animal (là où l'image n'est pas transparente), son plus grand côté sur 44 points de 48 comme
   une silhouette de cellule fille, aux tailles des cellules filles : 32 px dans une fiche, 24 px
   dans une liste, 20 px dans un texte (`game/apexUnit.ts`, `ui/ApexUnitIcon.tsx`). Le recadrage,
   la réduction et le retournement sont faits à l'avance, dans une vignette de 64 px par lignée
   (`public/apex/icon/`, environ 2 Ko, `scripts/make-apex-icons.cjs`). La réduction se fait par moitiés
   successives, puis à la taille voulue : une seule grande réduction perdrait le trait fin de la gravure
   (`scripts/reduire-image.cjs`, partagé avec `scripts/make-small-gravures.cjs`). Aucune silhouette
   gravée n'est faite pour lui.
2. **Quand un APEX est dans l'armée, ses cellules filles sont deux fois plus petites** : 16, 12 et
   10 px au lieu de 32, 24 et 20 (`TroopIcon`, `small`). Leur rang garde son étiquette, chiffre à
   10 px ; plus large que la cellule réduite, elle se pose à côté d'elle, jamais dessus (proposé
   par Claude, accepté par le propriétaire le 15/12/2026 : « Oui, à côté »). Dans un texte (10 px),
   elle se tait, comme à 20 px.
3. **Écart consigné à la charte.** C'est voulu par le propriétaire et limité à ces deux choses :
   - G-01 : l'APEX en unité est la seule icône qui n'est pas une forme gravée par `engrave.ts`.
   - G-06 : à côté d'une cellule fille réduite, l'étiquette du rang n'est plus serrée au coin.
   - G-04 : un même APEX a désormais deux dessins, sa planche (grande) et son icône d'unité ; c'est
     la même image, recadrée.
   - G-05 : 10, 12 et 16 px s'ajoutent aux tailles permises, pour les seules cellules filles d'une
     armée où marche un APEX.
     La charte (§ 7 et partie 13) le dit dans le même changement.

## Lecture de Claude

Ce paragraphe est de Claude : il dit comment il comprend les mots du propriétaire, pour qu'un
autre agent applique la même chose.

- **« l'armée »** : tout ensemble de cellules filles montré avec l'APEX qui combat parmi elles.
  Aujourd'hui, l'APEX ne combat qu'au tournoi (ADR 0111) : la règle vaut donc pour l'armée figée de
  l'APEX au tournoi, partout où elle se montre (sa fiche, la liste de ses combats, la page d'un
  combat, sa phrase dans le journal), et pour l'armée de l'adversaire si c'est un APEX. Si un jour
  l'APEX marche sur l'océan avec un groupe, la règle vaudra pour ce groupe aussi.
- **Ce qu'elle ne couvre pas** : les cellules filles montrées sans l'APEX, même chez un joueur qui
  est APEX : le Centrosome, la file des naissances, les gènes, les pillages et les défenses de
  l'océan, où l'APEX ne combat pas. Elles y gardent 20, 24 et 32 px.
- **« 2x plus petites »** : deux fois moins large et deux fois moins haute.
- **Tête à droite.** Ses gravures regardent à gauche (charte § 7, planches d'APEX). L'icône
  d'unité est retournée, tête à droite, comme les cellules filles : c'est le sens de la marche.
- **Elle bouge comme elles** (choix 12A de l'ADR 0107) quand elle nage (`swim`) : le corps entier, selon la posture de sa
  planche (le prédateur et le géant marchent, le cuirassé rampe, le volant plane) ; « Réduire
  les animations » l'arrête.

## Sur la planche noire : un cerne couleur d'os

Sur la planche noire, ses gravures perdent leur trait d'encre et se détachent mal du fond. Claude
lui a montré quatre traitements, numérotés par Claude, sans trancher (`capture\apex-unite\cernes\`,
hors git) : 1, telle quelle ; 2, un cerne couleur d'os ; 3, la gravure inversée (trait d'os) ; 4,
un médaillon de papier dessous. Il a répondu, mot pour mot, le 15/12/2026 :

> « 2, cerne couleur d'os »

Sur la planche noire (la marche sur l'océan, un bouton ouvert, un médaillon : là où les icônes
gravées passent en couleur d'os, `ui/Glyph.css`), la gravure de l'APEX est cernée d'un trait net
couleur d'os, sans flou : quatre ombres décalées d'un demi-point, sans rayon, dans le jeton
`--bone-ring`, posé sur `.apex-unit` dans `ui/ApexUnitIcon.css` plutôt que dans `tokens.css` : seuls
les écrans de l'APEX en unité le lisent, et il reste hors du premier chargement (F-15). Ce n'est
pas un halo (G-30) : le cerne a la netteté d'un trait. Sur le papier, rien ne change.

## Conséquences

- La page du tournoi (BP-05, branche `tournoi-des-apex`) montre l'APEX avec `ApexUnitIcon` et ses
  cellules filles avec `TroopIcon` en `small`.
- La vignette de l'APEX n'est chargée que là où il se montre, jamais au premier chargement (F-15).
  Une liste ne charge pas les grandes gravures (1 200 px, 50 à 126 Ko chacune) : un classement de
  vingt APEX tient sous 80 Ko. Une gravure qui change se refait en vignette :
  `node scripts/make-apex-icons.cjs`.
- Le contrôle de G-01 et G-05, « Machine, à construire », devra laisser passer ces deux
  exceptions et elles seules.
