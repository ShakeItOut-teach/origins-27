# Charte v3 : les écrans

Annexe de `docs/identite/charte.md` (ADR 0212) : ce que montre chaque écran. Lis la section du tien. Un « § » et un « G-xx » renvoient à `charte.md`, à lire d'abord ; en cas de doute, la règle numérotée
tranche.

## Les barres et les pages

### En-tête

En haut de chaque écran, sur `--bar`, un filet dessous. Ligne 1 : « ABYSSES » et le soleil suivi de « 21 » (la zone en capitales serrées, puis l’icône du jour et le jour de la saison en chiffre, G-60), puis à droite les repères, l'aide et « Ma partie », en icônes au trait de 44 px (« Ma partie » porte le portrait du joueur, 40 px dans la même case ; son icône au trait tant qu'il n'est pas chargé, ADR 0191) ; le compte du tuto se lit à côté de son drapeau, jamais dessus (« 1/2 », ADR 0177). Ligne 2 : les pastilles de ressources, sur une seule ligne à 375 px ; la puissance s'y ajoute quand il y a la place. La barre ne se touche pas, sauf ses boutons, ses pastilles (qui ouvrent la fiche de la ressource, ADR 0098), la languette des héros et la bande de l'attaque.

Pendant le guide du départ, sa bande prend la place et la hauteur exactes de la ligne 1, cachée jusqu'à la fin : rien ne se décale (ADR 0283). Une phrase, deux lignes au plus à 360 px de large, et la petite cellule en figure de 32 px, effacée sous 360 px de large sauf le temps d'un toucher refusé (ADR 0283) ; les boutons du guide restent en bas, à 72 px du bord, sauf le choix des mots, tout en bas tant qu'il n'y a pas de barre d'onglets (à 4 px du bord sous 660 px de haut), et ceux d'une astuce, juste sous la bande, sur la rangée des ressources (ADR 0283, points 5 et 6).

Au bas de la bande, un fil de neuf traits sur la largeur de son texte, un par grande étape : 3 px en `--text-soft` quand elle est atteinte, rien que le filet sinon (ADR 0289). Un toucher refusé remplace la phrase 1,6 seconde par quelques mots en gras, à la même place. L'aide reproposée après « Non merci » tient dans la même bande, sans fil : la question à gauche, les deux réponses à droite, 44 px de haut. La fenêtre de fin dit le but, puis la place du joueur sur une seconde phrase quand le classement est ouvert.

### Pastille de ressource

Une pilule sur `--panel`, bordée du filet : l'icône au trait de 20 px, le nombre en Plex Mono. L'énergie s'écrit « 7/10 », et « 6,5/10 » à la demie (« 6.5/10 » en anglais, ADR 0272) : la pastille garde la même largeur de l'entier à la demie. Une réserve pleine le dit d'un mot, « Plein », en corail. Le plafond et le gain par minute sont dans la fiche de la ressource, pas dans l'en-tête.

### Barre des onglets

Au téléphone, en bas, fixe : Cellule · Évoluer · Carte · Récits · Saison · Alliance (ADR 0172), sur une seule ligne dès 320 px, chacun avec son icône au trait de 24 px et son nom écrit dessous. L'onglet ouvert : fond levé (`--raised`), icône en accent. Ce qui attend : une pastille corail ronde de 18 px avec son nombre ; une récompense : le point or de 9 px. Sur un écran large (1100 px et plus), la même barre devient un rail à gauche. Toucher un onglet ouvre toujours sa page d'arrivée.

### Pages d'un onglet

Une seule rangée en haut, fixe sous l'en-tête (ADR 0130), jamais deux : des noms sans cadre, celui de la page ouverte sur le fond levé (`--raised`). Ce qui n'y tient pas va sur le bord droit, en icônes au trait dans des boutons de 48 px, le nom de la page ouverte en titre : les classements et l'alliance (ADR 0172). L'organite qui abrite une page y mène aussi (ADR 0125). Les héros, le stock et la défense ne s'ouvrent que par leur bâtiment ; la Paroi y mène même avant d'être bâtie (ADR 0287).

### Page

Une page d'onglet commence par son contenu, sous l'en-tête ou sous la rangée de ses pages : ni titre écrit, ni phrase d'en-tête (ADR 0128), sauf le nom de la page ouverte quand ses pages sont en icônes sur le bord droit (ADR 0172). Dessous, des lignes séparées d'un filet fin, ou des panneaux côte à côte ; jamais un cadre dans un cadre.

### Classement

La fiche de la ligue (ADR 0250) : son nom, le temps qui reste (« Dans 3 h 20 »), puis les gains en icônes et en chiffres, sur deux colonnes au téléphone ; son « ? » dit d'où ils viennent. Le dernier jour, le nom seul. Dessous, le nom du classement ouvert et son « ? » : ce qui donne des points, un nombre par ligne ; puis la liste (ADR 0263). Tant que personne n'a de point, « – » à la place du rang.

### Concours

D'abord le nom du concours, son icône et son « ? » : ce qui donne des points, la différence avec le Classement, le concours suivant ; dessous, ce qu'il compte, son numéro et le temps qui reste (ADR 0263). Au dernier, le « ? » dit d'ouvrir son coffre avant la fermeture. Les jours sans concours, une seule phrase dit d'ouvrir ses coffres (ADR 0271). Le nom prend la taille de celui de la ligue. Tant que personne n'a de point, « – » à la place du rang ; aucun gain n'est annoncé à qui n'a aucun point.

Une seule liste de gains (ADR 0259) : d'abord les coffres de héros, leur icône et un nombre par rang en `--gold` ; puis chaque tranche de rangs, ses gains en icônes et en chiffres, sur deux colonnes au téléphone, quatre à partir de 600 px. En tête, « Votre gain au rang N » : tout ce que gagne le joueur, coffres compris, sur le fond or de la ligne à soi (`--own-row`). Dans la liste, son nombre de coffres est souligné. Le « ? » près de « Récompenses » dit d'où viennent les ressources. La liste des 50 premiers garde un nom et un score par ligne. Le dernier concours paie comme les autres (ADR 0271).

### Bande de l'attaque

Une attaque annoncée (ADR 0102) : une rangée sous les pastilles, sur chaque écran. Panneau bordé d'un filet corail, l'icône d'alerte au trait en corail, « Une attaque approche », le temps qui reste en Plex Mono. Un toucher ouvre l'océan centré sur la cellule et sa fiche.

### Phrase de sortie

« Encore un retour pour quitter le jeu. » (ADR 0269) : une ligne de 16 px, texte de 12 px gras, centrée. Sur une page, elle s'ajoute au bas de l'en-tête, qui grandit d'autant ; devant une fenêtre, elle se pose au bord haut de l'écran, sur `--bar`. Elle ne couvre ni bouton ni texte, et reste jusqu'au prochain toucher.

## Les héros

### Languette des héros

Au palier des étoiles (ADR 0207) : sur `--bar`, bordée du filet, elle pend sous l'en-tête à droite, 22 px de haut, 48 px pour le doigt. L'ambre au trait et son nombre ; puis l'étoile pleine en or et le nombre d'étoiles payables ensemble, ou le médaillon de 20 px du héros le plus proche et ses essences (« 7/10 »). À partir de 1100 px, une pastille au bout de la rangée. Jamais vide, et rien ne se décale autour d'elle.

### Héros suivi

Au palier 8 (ADR 0256). Sur la fiche, sous la jauge des essences : le bouton secondaire « Suivre », ou la coche et le mot « Suivi », fond levé, à la même place et à la même taille. Dans la collection, une ligne au-dessus des raretés, le fond levé et « Suivi » sous le héros. Les gains et leur compte du jour ouvrent le « ? ». Sur un rapport, le médaillon du héros, l'icône des essences et leur total, comme au bilan des coffres. La carte courte et la fiche d'un rival les écrivent en mots.

La fête d'un héros formé par les combats reprend celle des coffres, sans l'œuf : le titre dans la pilule `--night` et la croix, la carte, un bouton.

### Rangée des héros

Pour choisir qui mène ou qui garde (ADR 0208, ADR 0280), dans l'envoi, dans le réglage d'une marche et à la Paroi : des médaillons de 40 px côte à côte, 56 px au moins pour le doigt, le plus fort d'abord, sa force dessous en Plex Mono. Celui qui tient la place : un anneau à l'accent, sa force à l'accent. Parti : éteint, le temps avant son retour. Une marque de 14 px dans un rond de 20 px au coin dit où il est. Elle glisse au doigt, un médaillon coupé au bord dit la suite, passe à la ligne à la souris.

### Coffre d'une quête finie

Au moment calme, la page des coffres s'ouvre d'elle-même, le bouton « Prendre » de la quête à l'écran, avec son point or et le focus ; rien d'autre ne bouge, le joueur touche (ADR 0239). Au troisième coffre pris ainsi, une fenêtre au centre l'explique, une fois : deux lignes, « Continuer » en principal, « Ne plus m'y mener » en discret. Dans les Réglages, une ligne se coupe et se rallume d'un toucher, son état écrit à droite : « Activé » en `--text`, « Coupé » en `--ink-soft`.

## Les bâtiments

### Bouton de niveau

Dans la tête de chaque bâtiment, juste sous le nom et le niveau (ADR 0195), le même en fiche, au Centrosome et en haut d’une page : une pilule discrète de 48 px, le double chevron or, le geste en gras ; à droite, le prix en Plex Mono et, dessous, la durée en retrait. Trop cher : éteint, le prix qui manque en corail, et sous le geste « payable dans 12 min » (ADR 0285) ; aucun compte de ce qui manque. En chantier : une jauge or à 22 %, « Vers le niveau 17 », le temps qui reste et l’heure de fin. Un chemin d’abord (le Noyau, la terre ferme) : pointillé, le cadenas, où aller, le chevron de côté. Plus rien au-dessus : une ligne calme, la coche or.

**Le Centrosome, la grande troupe** (ADR 0196) : sous la tête et son bouton de niveau (ADR 0195), une
seule troupe en grand, dans l'eau (`--stage-water`), avec son nom, combien on en a (celles qui vont
naître en vert, « +21 »), son attaque (une pointe qui perce une membrane), sa défense (l'écu de la
page Défense) et la proie qu'elle frappe plus fort. Dessous, une case par rôle (Attaque, Défense,
Vitesse, Transport, et Branche pour qui en a pris une), puis une rangée de niveaux du rôle choisi, chacun avec le nombre qu'on en a ; un
niveau fermé porte le cadenas au trait à la place du nombre et un filet en pointillé, comme un rôle dont
aucun niveau n'est encore ouvert. Ce qui est choisi est sur le fond levé
(`--raised`), le nom du rôle à l'accent, l'étiquette du niveau cerclée de l'accent. Un niveau fermé
choisi montre sa silhouette grise sous un cadenas, « Niveau 3 » et ce qui manque pour l'ouvrir ; dans
le panneau, le chemin vers le Réticulum prend la place du curseur, la phrase de l'organite encore fermé
celle du prix, et « Naître » est éteint. La file
des naissances tient sur une ligne ; un toucher la déplie à la place de la troupe. En bas, un panneau
fixe sur le fond levé : un curseur blanc et le nombre à taper, le prix, ce que la naissance fait
manger en plus (au corail quand la production ne suit plus), « +1 », et « Naître × n » avec sa durée
dedans. Rien ne se déplace d'une troupe à l'autre ni d'un état à l'autre (ADR 0163), sauf la grande troupe, qui
descend quand la tête dit une raison ou qu'un chantier avance (accepté par le propriétaire, ADR 0196) ; clavier du
téléphone ouvert, le panneau se pose dessus. Pendant les trois étapes du guide qui présentent les rôles, ce
panneau est caché, sa place reste (ADR 0288). Les totaux de l'armée sont derrière le « ? », qui dit
aussi la vitesse des naissances (ADR 0188) et ce que veut dire chaque signe.

**Le Spliceosome** (ADR 0197) est la même page, avec deux cellules filles dans l'eau : celle de départ,
petite et immobile, une flèche au trait en vert-de-gris, et celle qu'elle devient, en grand, qui nage. Sous
chaque nom, l'étiquette de son niveau ; puis l'attaque et la défense, avant et après, en vert quand elles
montent. À la place du « +1 », « Lvl max » se choisit et reste choisi : fond levé, texte à l'accent,
et un trait de 2 px à l'accent au lieu de 1 px, qui se voit sans la couleur. La file
garde toujours « Annuler ». Des cellules enfermées se disent partout par le pictogramme du Spliceosome et
leur nombre, en texte secondaire, jamais par le cadenas (G-04).

## Choisir un nombre, envoyer un groupe

**Le curseur d'un nombre** (`ui/SliderTrack.tsx`) : une piste de 4 px, pleine en blanc jusqu'au
pouce, un pouce rond et blanc de 28 px (24 sur une ligne) dans une bande de 44 px au moins. Glisser vers
le haut ou le bas fait défiler la page. À côté, le même nombre se tape (`ui/TroopSlider.tsx`), ou « Max »
va au plus grand (`ui/DonationSlider.tsx`, les dons, ADR 0203).

**L'envoi d'un groupe** (`ui/SendSheet.tsx`, `ui/SendDock.tsx`, ADR 0174) : la même fiche pour une
proie, un rival ou un renfort. En tête, l'image, le nom et une ligne de chiffres (chez un rival,
le temps et l'énergie seulement si l'on peut l'attaquer, ADR 0220) ; puis « Tout »,
« 1/3 » et « Juste assez », celui du groupe montré au filet et au texte à l'accent sur le fond levé ;
puis une ligne par cellule fille, éteinte à zéro, qui défile. En bas, fixe : le verdict, la jauge et
le bouton principal, qui dit combien partent. À la première attaque contre un rival, une seconde ligne dit
« Offerte » en 12 px, puis l'éclair et son chiffre, à la taille des autres coûts de la fiche et à la couleur du texte du bouton (ADR 0241). Empêché, la raison en corail prend la place du verdict,
dans la seule colonne de ce bouton, jamais au-dessus d'« Espionner » (ADR 0220). Sur la jauge, un seul
chiffre est un repère blanc (la garde exacte, ou la défense qu'a lue l'espion chez un autre joueur, qui
laisse le verdict incertain) ; une garde estimée est une plage hachurée entre deux repères.

## La lame

### Lame

Là où vit la cellule (ADR 0151) : une eau sombre (`--slide-water`) qui va d'un bord à l'autre de l'écran, de l'en-tête à la barre des onglets, sans cadre, sans verre ni grille (ADR 0179). Dessus, le nom latin de l'espèce en italique, la zone en capitales serrées (elle s'efface sous 1100 px quand la languette des héros est là, ADR 0207). Au milieu, la cellule dessinée par le jeu ; autour, les organites détourés. Dessous, sa légende : « Fig. 1. — Votre cellule, vue au microscope. · 10 µm », puis une rangée de 48 px (44 px sous 360 px de large), toujours gardée : la file des chantiers à gauche, le prochain pas à droite.

**La cellule du joueur sur la lame** (ADR 0151). Au centre de la lame, large des deux
tiers de son petit côté, 384 px au plus (ADR 0179), la cellule dessinée par le jeu (`cell/draw.ts`), à la teinte du joueur, sans cercle
gradué autour (§ 2). Elle respire, ses cils ondulent ; touchée, elle frissonne, une fois, sans rien
donner (ADR 0284, `ui/CellLive.tsx`).

**La lame elle-même** (ADR 0151) : une eau sombre (`--slide-water`), la nuit de la charte teintée
de mer, un peu plus claire au milieu ; le propriétaire l'a préférée à la lame claire, et a écarté
le quadrillage. Ni verre, ni
biseau, ni grille, ni cadre : l'eau est toute la page de la Cellule, d'un bord à l'autre (propriétaire,
24/12/2026, ADR 0179). Le fond choisi par le joueur est une coloration de
laboratoire posée sur l'eau (`--slide-gram`, `--slide-methylene`, `--slide-eosin`). Ce qui s'y
lit est un minuteur, une pilule sur `--panel`, au filet, et les niveaux, des chiffres détourés (G-06).

**« Finir » sur la lame** (propriétaire, ADR 0290) : quand les accélérateurs suffisent, le minuteur devient une
pilule blanche, le double chevron, « Finir » et le temps qui reste, 44 px au doigt, 32 px à l'œil. Sans assez
d'accélérateurs, le minuteur reste ; jamais de bouton éteint.

**Les places d'origine** (propriétaire, ADR 0290) font trois groupes séparés par un vide : la production à gauche, les
héros à droite, les troupes en bas. Ni trait, ni titre.

## La carte

### Carte

La cellule du joueur, au centre de la goutte et à sa case dans l'océan, est celle de l'onglet Cellule (`cell/draw.ts`) : sa teinte, ses organites, ses évolutions, peinte une fois, immobile (`ui/MapCell.tsx`, ADR 0281), dans un anneau signature de 2,5 px, sur l'eau sombre de la lame (`--slide-water`).

La carte (ADR 0169) : la goutte, puis l'océan vu d'en haut, chaque zone une eau sombre de son palier (`--cut-water-*`). Les êtres sont des gravures dans l'anneau de leur couleur (§ 3) ; ce qui s'y lit est une étiquette (`--cut-pill`). Ni disque, ni couronne graduée, ni double filet.

**La carte** n'a qu'une vue à la fois (ADR 0169) : la goutte, la cellule au centre ; puis, l'océan
ouvert, l'océan seul, vu d'en haut, chaque être à sa vraie case. Les lieux et les proies de la goutte
y vivent autour de la cellule, à la place libre la plus proche de leur côté ; dézoomés, ils se
fondent en elle.

- Rien ne brille : pas de halo autour d'un lieu ou d'un être vivant. Un être est sa gravure, dans
  l'anneau de sa couleur (le monde, les autres joueurs, vos alliés, § 3), son nom et son niveau
  sur une étiquette dessous.
- L'eau est sombre partout et s'éclaircit à peine **par paliers** des Abysses vers la surface,
  comme les teintes de profondeur d'une carte marine (`--cut-water-0` à `--cut-water-3`).
  Jamais un dégradé lisse.
- **La terre ferme** est le dernier palier, une terre sombre (`--cut-water-4`) : sortir de l'eau,
  c'est l'atteindre.
- Le danger est en garance (prédateurs, Léviathan), la chaleur en gomme-gutte (sources,
  éruptions), la vie qui pousse en vert-de-gris (plancton).
- **Se repérer** : une grille fine, les coordonnées au bord haut et au bord gauche sur une étiquette,
  un cercle par zone avec son nom et sa profondeur, en tirets tant qu'elle est fermée, avec le jour où elle
  s'ouvre. La grille est le seul trait de décor permis, parce qu'elle sert à se repérer. Un repère ne
  cache personne : devant un être, un nom ou un bouton, c'est lui qui s'efface, comme la ligne du bas. Une case
  marquée est un cercle pointillé, une arrivée un cercle plein, avec ses coordonnées sur une étiquette.
- **Aucun être n'est déplacé ni retiré, et deux êtres ne se chevauchent pas** : le plus proche de la
  cellule garde son anneau et son nom, l'autre reste un point à sa case, qui se touche aussi. Une
  exception : la cible d'une sortie garde toujours son anneau, à sa vraie case ; trop près de la
  cellule ou d'une autre cible visée, leurs anneaux peuvent se recouvrir. Un écart accepté : sur un
  petit écran, avec deux ou trois sorties, un être sans place libre est posé quand même, et peut en
  toucher un autre (ADR 0169). Un
  point a la couleur et la forme de son camp (un rond pour le monde, un losange pour un autre
  joueur, un anneau pour un allié). De loin, tous sont des points.

**La bulle de protection** (ADR 0282, `ui/Shelter.tsx`) : une cellule qu'on ne peut pas attaquer parce
qu'elle est protégée porte un filet blanc (`--white`) de 1,5 px hors de son anneau, un film translucide au
bord, en deux paliers, et deux reflets fixes ; un point, un cercle blanc fin. Ce blanc ne veut rien dire d'autre sur la carte. La forme
du camp, le niveau et le nom passent devant. Elle ne bouge jamais, et ne dit pas pourquoi la cellule est protégée.
Celle du joueur est plus fine : au plus près, elle ne mord sur l'anneau d'aucun voisin. Deux filets voisins peuvent se croiser de 2 à 3 px.

**Sur la carte** (ADR 0169, 0181), un groupe en route est une petite escouade qui nage : 3, 5 ou 12
cellules de 29 px pour 3, 45 ou 2 400 envoyées, jamais plus que le vrai nombre, trois au plus de
loin. Elles sortent une à une, la tête vers leur route, contournent les lieux, entourent la proie et
rentrent, le signe de ce qu'elles rapportent contre elles : un hexagone or, une brique corail ou trois
grains verts. Chacune nage comme son modèle, trois petites bulles derrière elle, sauf au combat et avec
« réduire les animations » ; aucune ne porte son niveau (G-06). Une récolte est une seule bulle ciliée, à
la couleur de la cellule du joueur, qui revient avec trois grains. Sans cerne ni rond dessous : seules
les sorties du joueur y sont dessinées, et le pointillé de ce qui reste à faire dit l'étape (corail à
l'aller, or au retour). Une attaque qui vient se dit par la bande de l'attaque (§ 6), pas sur la carte.
Les cellules passent sous la cellule du joueur, sous les lieux et leurs noms : elles ne cachent
jamais la proie qu'il faut toucher pendant le combat.

## Les figures dessinées dans un écran (suite de G-02)

`ui/Shelter.tsx` : la bulle de protection (ADR 0282). `ui/ResearchTree.tsx` : les traits de l'arbre.
`ui/GeneGrid.tsx` : ses médaillons et ses deux traits (ADR 0112).

## Les tailles propres à un écran (suite de G-05)

- Centrosome : 40 px dans la case d'un rôle, 24 sous 360 px de large ou à cinq cases ; la grande
  troupe, la moitié de la largeur, 220 px au plus (ADR 0196), les trois cinquièmes au Spliceosome
  (ADR 0197).
- Lame : un organite, un sixième du petit côté de la plaque (ADR 0182), 96 px au plus ; 40 px dans la
  rangée dessous (ADR 0179).
- Carte (ADR 0143, 0152, 0169) : 42 px dans l'anneau de 52 d'une cible de l'océan, 38 dans celui de 48
  de la goutte, 36 dans celui de 44 d'un lieu ou d'une proie de l'océan ; 52 px dans une ligne du
  tableau, 132 en tête de fiche.
- Arrivée (ADR 0231) : le bouton « lecture » du film, un rond de 96 px et son triangle de 48 ; 80 et 40
  dans une fenêtre de moins de 540 px de large et de 540 px de haut au plus.
- Guide des tutos (ADR 0235) : 52 px, 40 sous 360 px de large (ADR 0289), la couleur de la signature sur un détour de nuit ; 112 px dans la
  fenêtre d'accueil. Il touche ce qu'il montre sans cacher ni son nom, ni son prix, ni son point : debout
  sur le bord droit d'un bouton, à mi-hauteur, à droite d'un médaillon ou d'un repère du haut, au coin opposé au point d'un lieu de la
  carte (le cadre d'un lieu est rond comme lui, ADR 0281), au-dessus de la barre des onglets. Si cette place gêne, il prend la moins gênante, dans sa cible ou à cheval sur son bord (ADR 0283, point 9). Il ne sort ni de l'écran ni de la page, et ne fait bouger aucun libellé.
  Le cadre se dessine dans l'élément, au lieu de 2 px autour, là où un bord ou un voisin le couperait : bord de la
  carte, rôles du Centrosome, pages d'un onglet, barre des onglets, et le choix des mots sous 660 px de haut (ADR 0283, point 9).
  Quand plusieurs choix se valent (les rivaux à attaquer), il reste sur le premier. Tous portent un cadre
  double de 4 px, posé sur leur filet : il respire sur le premier, il est fixe sur les autres (ADR 0241). Au clavier, le
  cadre de l'élément montré passe à l'accent et ne respire plus tant qu'il a le focus.
- Fenêtre d'accueil du guide (ADR 0235) : la petite cellule, deux phrases de deux lignes au plus chacune
  de 320 à 1280 px de large, « Non merci » discret et « Je te suis » blanc.
- Envoi (ADR 0174) : 88 px en tête, 40 en tête d'une fiche étroite. Rangée des héros (ADR 0208) :
  40 px, sa marque de 14 dans un rond de 20.
- Héros en place (ADR 0280) : 160 px à la Paroi, 112 dans le réglage d'une marche, 80 dans une fiche de
  360 px de large au plus ; caché quand la fiche est levée sur un écran de 640 px de haut au plus.
- Photo de profil (ADR 0191, 0193, 0216) : 140 px en aperçu et dans la fiche d'un joueur (104 sous 600 px de haut, ADR 0226), 60 dans une case
  et à l'arrivée par un lien, 52 dans une place de l'onglet Amis (48 sous 360 px de large), 40 dans
  l'en-tête, une ligne du classement, de _Vos amis_ et des demandes, 36 dans un bouton de partie. Sur la carte et dans ses
  fiches, un portrait prend la place et la taille d'une gravure. Sa propre cellule n'y porte pas son
  portrait, mais son vrai dessin (ADR 0281). Tant qu'il n'a rien choisi, son bouton du haut et son aperçu
  montrent aussi ce vrai dessin, sur fond transparent ; en 40 px, sans bulles, cils ni paroi.
- Nom d'un joueur (ADR 0229) : choisi, il est droit ; seul un nom d'espèce est en italique. Au Profil, 19 px,
  l'espèce en 12 dessous, le crayon à côté dans une case de 48 (`--touch`) dont la place reste quand il s'efface ; toucher le nom vaut
  toucher le crayon. Sur
  la fiche d'un joueur, l'espèce en 13 sous le nom. Un nom large passe à la ligne, jamais hors de l'écran ; il se coupe
  par « … » seulement sur la carte (150 px), dans la liste des rivaux, et dans _Vos amis_ et les demandes, où un
  toucher ouvre la fiche qui le dit en entier.
- Nom d'un robot (ADR 0232) : « Spécimen 214 », numéroté par sa place, partout où il se lit. Aucune étiquette ne dit qu'une
  espèce est humaine. La fiche d'un robot dit, avant tout le reste, « Cellule du jeu, pas un joueur » :
  elle dit ce qu'il n'est pas, elle ne nomme pas un rival (G-34).
- Signaler un nom (ADR 0230) : un lien, tout en bas de la fiche, après toute autre action ; la réponse a deux lignes
  réservées dessous. L'écran du gardien montre un nom par bloc, sans cadre ni trait, ses deux boutons discrets au bout.
- Onglet Amis (ADR 0216) : le coffre d'une place, 56 px, 48 sous 360 px de large. Une demande reçue (ADR 0226) : une
  ligne de _Vos amis_, portrait de 40, et son point or au bout ; trois au plus, au-dessus des places.
