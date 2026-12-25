# ADR 0163 — Les décisions du propriétaire : le Centrosome, l'armée d'abord

Date : 2026-12-23 · État : acceptée (demandes du propriétaire des 21 et 22/12/2026, et son choix de
la proposition B du 23/12/2026) ; ce qui est marqué « Lecture de Claude » est une proposition de notre
part, pas de lui.
Change en partie l'ADR 0087 (points 2 et 3), l'ADR 0096 (la place de la file), l'ADR 0103 (point 1),
l'ADR 0107 (point 4) et l'ADR 0131 (points 1 à 5). Changée en partie par l'ADR 0195 (« Améliorer » n'est
plus une ligne calme : le bouton de niveau est dans la tête, sous le nom) et par l'ADR 0196 (points 1,
2, 4, 6 et 7 : une grande troupe, les niveaux en rangée, le nombre déjà au plus grand, « +1 » de
retour ; les totaux de l'armée derrière le « ? »). « Rien ne bouge » (point 3) tient. Le reste de ces décisions tient : l'écran entier,
des signes plutôt que des mots, l'entretien annoncé avant de faire naître, la file.

## Contexte

Le Centrosome s'ouvrait sur les cellules filles du niveau 1, puis toutes les autres, une ligne
chacune : des zéros, puis des cadenas. À 375 × 667, trois lignes et demie tenaient sur l'écran. Pour
en faire naître trente, il fallait toucher « +10 » trois fois.

Ses mots gardés, les 22 et 23/12/2026 :

> « Le premier chantier sera le centrosome qu'on avait travaillé »

> « Pense a lancer le centrosome aussi »

Le détail de sa demande du 21/12/2026 n'a pas été gardé mot pour mot. Il a été noté le jour même par
la session qui l'a reçu, et le voici tel que noté : ce sont ses choix, pas ses phrases.

1. À l'ouverture, d'abord son armée : les troupes déjà créées, en résumé efficace, pas les cadenas
   d'abord ; les dernières débloquées ou les plus puissantes en tête.
2. Saisir le nombre voulu, avec le clavier à chiffres du téléphone qui s'ouvre directement.
3. Le jeu retient la dernière troupe créée et y revient à la prochaine ouverture.
4. Garder « +1 » ; supprimer « +10 » et « +100 », remplacés par le nombre saisi.
5. Les anciennes troupes qu'on ne produit plus sont cachées ; un toucher pour les retrouver et en
   refaire.

Sa demande parle aussi d'un nouveau bâtiment qui améliore les troupes : c'est un autre chantier, et
rien à l'écran ne l'annonce.

Une première version, essayée le 23/12/2026 (des cases sans nom, un champ, « +1 » et « Max »), ne lui
a pas convenu. Ses mots, le même jour :

> « Je trouve que le centrosome est encore difficile à lire, à utiliser. Il manque aussi de facilité
> pour envoyer nos troupes au combat, on doit sélectionner +1 par +1 chacune de nos troupes, on
> devrait pouvoir toucher une touche pour envoyer tout, 1/3 de notre armée ou bien a chaque troupe
> sélectionné un curseur pour donner le nombre que l'on veut que l'on fait glisser horizontalement. »

Deux maquettes lui ont été montrées, présentées ainsi : « **A** : une liste. La troupe touchée s'ouvre
sur place, avec son curseur, son prix et son bouton. » et « **B** : toute l'armée en haut, et la
troupe choisie en grand en bas, sous le pouce. » B dessinait une planche de cases nommées et un
panneau fixe en bas, avec l'attaque, la défense, le prix et le temps de la troupe choisie. La question
posée devant les deux dessins, mot pour mot : « **Centrosome : A ou B ?** Je conseille B. Dites-moi
aussi si l'envoi au combat vous convient tel que dessiné. » Ses réponses, dans l'ordre :

> « Proposition a pour le centrosome »

> « Okay pardon, B pour qu'il ne bouge »

## Décision

1. **La planche** (`ui/TroopTiles.tsx`, `ui/TroopTile.tsx`) : toute l'armée en cases, trois par
   ligne : la silhouette, combien on en a, son nom, et « +12 » pour celles qui vont naître. Celles
   qu'on a passent devant, du plus haut niveau au plus bas, la plus forte attaque d'abord à niveau
   égal (`armyView`, `game/army.ts`). Aucun zéro n'est écrit.
2. **Le bassin** (`ui/TroopTray.tsx`) : un panneau fixe sous le pouce montre la cellule fille choisie
   en grand, son attaque et sa défense, le nombre à taper, un curseur horizontal, « Max n », le prix,
   le temps et « Naître × n ».
3. **Rien ne bouge.** Toucher une autre case ne déplace ni les cases, ni le panneau, ni son bouton.
   Le panneau a la même hauteur pour toutes les cellules filles et dans tous les états : au repos,
   une naissance en cours, un refus. Il devient compact seulement quand le clavier du téléphone
   s'ouvre, et se pose alors sur lui.
4. **Le curseur remplace « +1 ».** Il va d'un en un jusqu'à « Max ». C'est un composant commun, en
   deux tailles, qui ne sait rien du Centrosome (`ui/TroopSlider.tsx`) : l'envoi au combat le
   reprendra dans son propre chantier.
5. **La dernière cellule fille qu'on a fait naître est retenue** sur l'appareil
   (`game/birthMemory.ts`, clé `o27.derniere-naissance.v1`) et choisie à l'ouverture. À la première
   visite, c'est la première qu'on peut faire naître parmi les cases montrées ; si aucune n'est
   payable, la première, avec ce qui manque ; jamais une ancienne, elles sont repliées. Une valeur
   absente, abîmée ou inconnue ne retient rien. Elle s'oublie avec l'arrivée et les onglets vus
   quand la partie change (`forgetArrival`).
6. **Les anciennes sont repliées** sous la ligne « Anciennes » (`ui/ArmyFolds.tsx`), qui dit combien
   on en a et de quels niveaux ; elles se choisissent comme les autres. Les niveaux fermés aussi, sous
   « Fermées » : dépliés, ils montrent ce que l'ADR 0131 montrait.
7. **Le prix et le temps sont dans le panneau du bas**, plus sur chaque case, comme B les dessinait.
   Il avait demandé de les garder sur chaque ligne (ADR 0131 : « garde attaque défense et temps, cout
   et quantité déjà possédée. Tout ceci doit tenir dans 2 lignes max »). La question restait ouverte
   (point T1-38 de la revue) ; son choix de B la tranche et remplace cette demande.

## Lecture de Claude (proposition, pas de lui)

- **Ce qui est « ancien »** : une cellule fille d'un niveau plus bas que le plus haut niveau qu'on
  possède, ou pas possédée et d'un niveau plus bas que le dernier ouvert. Jamais celle qu'on vient de
  faire naître, ni celles qui naissent : tant qu'on en produit, elle reste devant.
- **Le rangement se fait à l'ouverture**, et la cellule choisie aussi. Écran ouvert, une naissance ou
  une mort change les chiffres, jamais la place des cases ni la cellule du panneau.
- **La liste du haut défile, le panneau non.** Sur un petit téléphone, « Améliorer » commence sous le
  panneau ; en défilant, la fin de la liste vient entièrement au-dessus. Sur un écran de moins de
  480 px de haut (un téléphone couché, un écran partagé), le panneau prendrait toute la place : la
  fiche entière défile, le panneau après la liste, et toucher une case ne déplace toujours rien.
- **Un refus prend la place du curseur**, à hauteur égale, juste au-dessus du prix et du bouton
  éteint : la maquette l'écrivait sous le bouton, ce qui agrandissait le panneau et déplaçait le
  bouton. C'est un écart à G-13 (« juste dessous »), écrit dans la charte.
- **Chaque refus a son chemin** (`game/birthPath.ts`, G-38) : des protéines manquent, « Chasser une
  proie » mène à la carte ; rien ne produit la ressource, le lien ouvre l'organite à bâtir ; le prix
  dépasse la réserve, il ouvre la Vacuole ; les cellules filles mangent toute la production, ou rien
  n'en produit encore, « Récolter sur la carte » y mène ; la production l'apporte, il dit dans
  combien de temps. Une file pleine dit quoi faire.
- **Le champ accepte tout ce qui est payable** ; tapé trop grand, il est ramené à ce qui l'est.
  « Max » et le curseur gardent un dixième de chaque réserve, et valent au moins une dès qu'une est
  payable : avec de quoi en payer dix, « Max » dit 9 et taper 10 en fait naître 10. Vide, le champ
  vaut une. La tête, le prix et le bouton lisent ce même nombre borné (`birthCount`).
- **Toucher une case n'ouvre plus le clavier.** Le curseur suffit le plus souvent, et le clavier
  cacherait l'armée. Toucher le nombre l'ouvre et sélectionne tout : le premier chiffre tapé remplace
  l'ancien. Clavier ouvert, changer de case le laisse ouvert ; sous 360 px de large, à partir de
  480 px de haut, la planche se cache le temps du clavier ; il faut le fermer pour changer de case.
- **La taille des silhouettes.** 40 px sur une case, 56 px si l'écran a au moins 800 px de haut. Dans
  le panneau, le rond fait 88 px ; 112 px sur ces écrans dès 400 px de large ; 56 px sous 360 px de
  large et au-dessus du clavier, et la silhouette en prend un peu moins des trois quarts. Le rond
  rapetisse là où le nom le plus long ne tiendrait plus en entier à côté de lui.
- **Au clavier de l'ordinateur** : les flèches changent d'un, Page haut et Page bas d'un pas plus
  grand, Début et Fin vont aux bouts, Entrée fait naître.
- **La faim : un seul chiffre, en tête.** Au repos, ce que l'armée mange, celles qui vont naître
  comprises ; dès qu'on règle un nombre, ce qu'elle mangerait avec elles aussi. Le chiffre et
  l'alerte comptent les mêmes cellules filles (`birthUpkeep`, dans le moteur) : quand ce chiffre
  dépasse la production, il passe au corail et son signe change. « Naître × 1 », sans rien régler,
  n'alerte donc qu'une fois lancé, si c'est cette cellule-là qui fait déborder ; la phrase est dans
  le « ? », et le lecteur d'écran la dit. L'avertissement écrit dans la barre (ADR 0103, point 1)
  disparaît.
- **Les explications sont dans le « ? »**, posé à côté du niveau (ADR 0188, point 6) : le rôle du Centrosome et celui
  de la cellule choisie y sont. La proie qu'elle frappe plus fort reste écrite en mots, comme il l'a
  demandé (ADR 0096, point 5).
- **« Recherche militaire » et « Améliorer » sont des lignes calmes** (`ui/TroopLine.tsx`). Une ligne
  qui mène ailleurs finit par le chevron de côté, une ligne qui se déplie par celui du bas : la
  maquette mettait le même aux deux (G-04). « Améliorer » se déplie sur place, prix et bouton compris ;
  le Noyau trop bas, elle dit le niveau voulu et mène à sa fiche.
- **La file reste sous les cases**, une ligne par lot, avec « Annuler ».
- **Un grand nombre s'abrège** (« 12,3k ») sur les cases, en tête et dans le prix, dès 10 000 (100 000
  pour la faim) ; le lecteur d'écran le dit en entier.
- **Un nombre collé se lit** (`game/sliderCount.ts`) : « 1 200 » vaut 1200, « 12,5 » vaut 12.

## Mesure (C-17)

- `birthTyped` : une naissance lancée avec un nombre écrit ; `birthSlid`, avec le curseur ;
  `birthLotMax` compte toujours « Max ».
- `oldTroops` : les anciennes montrées ; `closedTroops` : les niveaux fermés montrés ;
  `upgradeShown` : « Améliorer » déplié.
- `birthLast` : une naissance lancée sur la cellule fille retenue, sans avoir touché de case.
- `birthLotTen` et `birthLotHundred` ne sont plus envoyés. Ils restent dans la liste : un site resté
  ouvert peut encore les envoyer, et leurs totaux passés se lisent toujours (C-16).

La liste des gestes vit dans `packages/data/src/gestures.ts`, lue par le serveur : aucune migration.

## Conséquences

- `scripts/essais/centrosome-fixe.cjs` mesure dans un navigateur, à 320, 375, 412 et 1280 px, que les
  cases, le panneau, la piste, « Max » et le bouton gardent leur place pour chaque cellule fille
  montrée et chaque état ; à 667 × 330, que toute case se choisit et que « Naître » s'atteint.
- L'essentiel tient sans défiler à 375 × 667 : l'armée, le nombre, le prix et le bouton.
- Les noms les plus longs (« Dinoflagellé cuirassé ») sont coupés sur leur case, sur un petit
  téléphone ; le panneau les écrit en entier, plus petits, et le lecteur d'écran les dit.
- « Les mots du jeu » (`ui/LexiconSheet.tsx`) se charge à son ouverture, et onze textes qu'aucun écran
  ne montrait plus sont retirés, pour rester sous le plafond du premier chargement (F-15).
- Du moteur, seules des lectures changent : `birthUpkeep` et `maxTrainable` changent, `birthsMs`
  s'ajoute, `troopUpkeepPerHour` s'en va ; les ordres, les prix et la sauvegarde ne changent pas.
- L'ouverture du clavier est essayée dans un navigateur d'ordinateur qui imite un téléphone, avec un
  clavier simulé. Elle reste à vérifier sur un iPhone et un Android réels.
- Le commit `40027491` de cette branche mêle un remaniement et un changement que le joueur lit, contre
  la règle C-13 : l'accès au stockage de l'appareil regroupé dans `game/shelf.ts`, avec deux phrases
  d'aide raccourcies (`centro.help.queue` et `centro.help.old`). Question posée au propriétaire le
  23/12/2026, mot pour mot : « Acceptez-vous de garder tel quel l'historique des étapes enregistrées du
  rapport de combat, du Centrosome, des petits défauts et des trois sorties ? » Sa réponse, mot pour
  mot : « 2. Oui » (la deuxième question du message). Le commit reste tel quel : le découper réécrirait
  un historique déjà relu. **C'est une exception à C-13 pour ce seul commit** ; elle ne vaut pour aucun
  commit nouveau (point T1-43 de la revue).
