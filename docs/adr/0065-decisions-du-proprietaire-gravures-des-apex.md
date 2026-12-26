# ADR 0065 — Les décisions du propriétaire : les APEX redeviennent des gravures

Date : 2026-12-05 · État : acceptée (choix du propriétaire du 05/12/2026). Remplace la partie 3
de l'ADR 0059 (des images peintes dans le jeu) ; le reste de l'ADR 0059 reste vrai pour
l'histoire.

Complété par l'ADR 0113 (15/12/2026) : une planche d'APEX n'a plus besoin de barre d'échelle, et
la page de présentation montre aussi ces gravures.

## Contexte

Depuis l'ADR 0059 (03-04/12/2026), les figures des neuf lignées d'APEX sont des images
peintes faites avec Gemini. La charte (ADR 0014, section 7) dit pourtant : « Tout dessin est
une gravure. » Pendant le travail sur une charte plus belle (ADR 0064), Gemini a produit des
gravures (une bactérie, des nautiles) ; nous avons proposé au propriétaire d'essayer aussi des
gravures pour les APEX, et de choisir en les voyant à côté des peintures.

Cet ADR garde les mots du propriétaire tels qu'il les a écrits, fautes comprises. Ce qui n'est
pas entre guillemets n'est pas de lui.

## 1. Comment les gravures ont été faites

Le propriétaire a écrit : « J'ai gemini en payant mais à 3€ par mois », et demandé s'il valait
mieux recentrer l'ancienne conversation ou en ouvrir une nouvelle. Nous avons conseillé une
nouvelle conversation, avec un texte de départ qui donne toutes les règles, puis un message
par animal. Il a répondu « Oui, écris-le ».

- Fait : le texte de départ et les neuf messages sont recopiés mot pour mot en annexe. Ce sont
  nos mots, pas les siens.
- Fait : le propriétaire a fait les images avec son propre compte et les a enregistrées hors
  du dépôt, dans `C:\Users\thier\Desktop\origins-27\media\charte-gemini\` (« Oui, je les
  enregistre », puis « Fait »). Les neuf font 2048 × 2048 points, en JPEG.
- Fait : pendant que nous préparions ce changement, il en a refait quatre et les a rangés au
  même endroit : `Dromaéosaure v2.jpg`, `Pteranodon v2.jpg`, `Stegausore v2.jpg` et
  `Archaeopteryx.jpg`. Nous prenons ces dernières versions, les plus récentes. Lecture, à
  confirmer : il les a refaites pour remplacer les premières.
- Lecture, à confirmer : aucune ressource payante n'a été engagée par nous ; l'abonnement
  Gemini est celui du propriétaire.
- Fait : les neuf animaux sont entiers, tête à gauche, sur un fond blanc uni, sans damier ni
  liseré de couleur. Huit sont de profil ; le ptéranodon, en vol, est vu de dessous.

## 2. Le choix

Les neuf premières gravures, nettoyées, lui ont été montrées à côté des neuf peintures du jeu, dans le
même cadre (`identite-directions\gravures-apex.html`, hors du dépôt). Question : « Pour les
APEX, tu gardes les peintures ou tu passes aux gravures ? » Réponse : « Les gravures », l'un des
deux boutons que nous lui proposions (l'autre était « Garder les peintures »).

- Décision : les neuf gravures remplacent les peintures partout où une lignée d'APEX se montre :
  la fiche de l'APEX, la planche du Muséum, l'écran de fermeture de la saison. Le chemin ne
  change pas (`packages/client/public/apex/<lignée>.webp`, donné par
  `packages/client/src/game/apexFigure.ts`).
- La charte (section 7) dit de nouveau que tout dessin est une gravure, figures des APEX
  comprises, et renvoie à cet ADR.

## 3. Le nettoyage

Fait par `identite-directions\gravures-apex.html` (atelier, hors du dépôt), dans le navigateur :

- le fond : le blanc relié aux bords de l'image est retiré ; un blanc enfermé dans l'animal
  (une dent, un reflet) reste ;
- le bord : un point de l'animal qui touche le fond s'éclaircit en transparence, pas en blanc ;
- **proposition, pas de lui** : les couleurs « passées ». Gemini a donné des lavis de forces
  très inégales (dans la première série, un ptéranodon rouge vif, un oiseau bleu franc, un
  brachiosaure presque gris). Chaque gravure est ramenée à la même force de couleur : l'écart
  moyen entre la plus forte et la plus faible des trois couleurs d'un point vaut 28 (sur 255).
  Les vives pâlissent (le parasaurolophus garde 79 % de sa couleur), les pâles reprennent un
  peu (au plus × 1,5, le brachiosaure et le tricératops). Le propriétaire a choisi en voyant la
  première série, avant ce passage ; la série passée lui est montrée avec la mise en ligne. Le
  passage s'annule en mettant `CHROMA` assez haut pour que rien ne pâlisse ;
- le cadre : l'animal est centré sur 1200 × 760 points (le cadre de `.fossil-figure`), avec
  5 % de marge, et enregistré en WebP (qualité 0,8), de 49 à 123 Ko.

## 4. Le stégosaure

Dans la première série, le stégosaure avait une queue en bois de cerf : six pointes
ramifiées. La version refaite par le propriétaire (`Stegausore v2.jpg`) a quatre pointes
simples, comme un vrai stégosaure : c'est elle qui entre dans le jeu.

## Conséquences

- Une nouvelle lignée d'APEX demande une gravure du même style, faite et nettoyée de la même
  façon, avant d'apparaître dans le jeu ; le test de `apexFigure.ts` l'exige toujours.
- Les neuf images pèsent 0,85 Mo en tout, contre 0,55 Mo pour les peintures. Elles se chargent
  quand le jeu les montre et viennent de `public/` : elles n'entrent pas dans le budget de la
  règle F-15 (code et styles), comme dans l'ADR 0059.
- Les peintures de l'ADR 0059 restent hors du dépôt, dans `media\apex\` ; l'historique Git les
  garde aussi.

## Annexe — le texte de départ et les neuf messages

Recopiés mot pour mot. Ce sont nos mots, pas ceux du propriétaire.

Le texte de départ, collé en premier dans une conversation neuve :

> Tu vas dessiner pour moi neuf animaux préhistoriques, un par message, pour un jeu vidéo.
> Chaque image suit TOUTES ces règles, sans exception, à chaque message :
>
> STYLE
>
> - Une gravure d'histoire naturelle du XIXe siècle, comme dans un vieil atlas de paléontologie :
>   trait à l'encre noire, hachures fines et parallèles pour les ombres, hachures croisées dans
>   les ombres les plus fortes, petits points pour la texture de la peau.
> - Couleur : un lavis d'aquarelle très léger et un peu passé, une seule teinte principale par
>   animal, posé à l'intérieur des traits. Pas de couleurs vives, pas de dégradé lisse, pas
>   d'aspect peinture numérique ni 3D.
> - La lumière vient d'en haut à gauche : les ombres et les hachures sont en bas et à droite.
>
> CADRAGE
>
> - Une seule image fixe, au format paysage.
> - Un seul animal, en entier, du bout du museau au bout de la queue, rien de coupé.
> - Vu exactement de profil, la tête tournée vers la GAUCHE de l'image.
> - L'animal occupe presque toute la largeur de l'image.
>
> FOND (très important)
>
> - Fond BLANC PUR, parfaitement uni, comme une feuille blanche.
> - PAS de damier gris et blanc, PAS de fond "transparent" dessiné, PAS de papier texturé,
>   PAS de cadre, PAS de sol, PAS de décor, PAS d'ombre portée sur le fond.
> - Aucune couleur autour du contour de l'animal : pas de liseré rose, bleu ou coloré, pas de halo.
>   Le bord de l'animal est un trait d'encre noire, net, directement sur le blanc.
>
> INTERDIT
>
> - Aucun texte, aucune lettre, aucun chiffre, aucune signature, aucune légende.
> - Aucun autre animal, aucune plante.
>
> Je t'enverrai ensuite le nom de l'animal et sa posture. Pour l'instant, réponds seulement
> « Compris ».

Les neuf messages, un par animal :

1. `tyrannosaur` : « Animal : un Tyrannosaurus rex. Posture : en attaque, gueule grande ouverte, une patte en avant. Teinte du lavis : brun-vert passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
2. `dromaeosaur` : « Animal : un Deinonychus antirrhopus couvert de plumes (bras emplumés, queue raide). Posture : en plein bond d'attaque, griffes en faucille des pattes arrière levées. Teinte du lavis : ocre roux passé. Toutes les règles du début s'appliquent : exactement de profil (pas de face, pas de trois quarts), tête à GAUCHE, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
3. `brachiosaur` : « Animal : un Brachiosaurus altithorax. Posture : debout, calme et imposant, long cou dressé très haut, pattes avant plus longues que les pattes arrière. Il doit tenir entièrement dans l'image, cou et queue compris. Teinte du lavis : gris-vert passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
4. `triceratops` : « Animal : un Triceratops horridus. Posture : il fait front, tête baissée, les trois cornes pointées en avant, collerette bien visible, pattes ancrées. Teinte du lavis : vert-de-gris passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
5. `ankylosaur` : « Animal : un Ankylosaurus magniventris. Posture : il fait front, corps bas et large, dos couvert de plaques osseuses et de pointes, massue osseuse au bout de la queue levée. Teinte du lavis : brun-gris passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
6. `stegosaur` : « Animal : un Stegosaurus stenops. Posture : deux rangées de grandes plaques dressées sur le dos, queue à quatre longues pointes levée pour se défendre. Teinte du lavis : jaune ocre passé. ATTENTION : la tête est tournée vers la GAUCHE de l'image, la queue vers la droite. Toutes les règles du début s'appliquent : de profil, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
7. `parasaurolophus` : « Animal : un Parasaurolophus walkeri. Posture : debout sur ses pattes arrière, tête haute, longue crête tubulaire courbée vers l'arrière bien visible. Teinte du lavis : vert olive passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, en entier, fond blanc pur uni, aucun liseré de couleur, aucun texte. »
8. `pterosaur` : « Animal : un Pteranodon longiceps. Posture : en vol, ailes membraneuses grandes ouvertes, vu de profil légèrement de dessous, long bec sans dents, crête pointue vers l'arrière. Les deux ailes tiennent entièrement dans l'image. Teinte du lavis : rouge garance passé. Toutes les règles du début s'appliquent : tête à GAUCHE, fond blanc pur uni (pas de ciel), aucun liseré de couleur, aucun texte. »
9. `earlyBird` : « Animal : un Archaeopteryx lithographica. Posture : posé sur ses pattes, ailes à demi ouvertes, trois doigts griffus au bord des ailes, mâchoires avec de petites dents, longue queue osseuse garnie de plumes de chaque côté. Teinte du lavis : bleu de Prusse passé. Toutes les règles du début s'appliquent : de profil, tête à GAUCHE, en entier, fond blanc pur uni (pas de branche, pas de sol), aucun liseré de couleur, aucun texte. »

Lecture, à confirmer : nous ne savons pas si le propriétaire a envoyé ces messages exactement
ainsi ; les images obtenues les suivent.
