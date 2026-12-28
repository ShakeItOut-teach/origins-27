# ADR 0090 — Les décisions du propriétaire : la goutte et l'océan sans texte

Date : 2026-12-10 · État : acceptée (demande du propriétaire du 10/12/2026) ; changée en partie
par l'ADR 0097 (le point 4, la goutte à la place du microscope). La récolte auto, écrite en mots
sous la goutte par l'ADR 0097, est revenue en bouton gravé, sans coche (ADR 0101)

Remplacé pour l'onglet Carte par l'ADR 0143 (19/12/2026), qui y montrait une coupe de l'océan,
puis par l'ADR 0169 (23/12/2026) : la goutte est revenue, mais seulement avant l'ouverture de
l'océan, sans retour ensuite ; les icônes y sont au trait, plus gravées, et la place des boutons
est celle de son point 6.

Mise à jour du 28/12/2026 : changée par l'ADR 0243 : le bouton à la flèche s'appelle « Changer de zone »
et porte deux flèches.

## Contexte

Après la mise en ligne des icônes gravées (ADR 0089), le propriétaire, le 10/12/2026, avec deux
captures de l'océan et de la goutte : « Il y a encore des textes sur l'océan et dans la goutte
d'eau. Il nous faudrait les enlever. D'ailleurs l'océan et superposé sous un autre cadre. Pas
bien beau ça. »

On lui a proposé une icône pour chacun des sept boutons écrits, puis posé trois questions.
Ses réponses :

- sur les sept icônes proposées : « Ok pour tout » ;
- sur le cadre « superposé » : « L'océan (le cadre ) est caché par l'icone calendrier », puis
  « Le calendrier cache le cadre voir l'ocean » ;
- sur la ligne d'information en bas de l'océan (« Abysses · 5 671 m · … · Jour 17 »), garder,
  la réduire ou l'enlever : « Oui c'est bien ça » sur « on la garde, ce n'est pas un bouton mais
  une information » ;
- sur les noms de lieux et d'espèces de la carte, les garder ou les enlever : « 8.A » (les
  garder, ce sont des noms et pas des boutons).

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Les sept boutons écrits de la goutte et de l'océan deviennent des icônes gravées**
   (charte, § 7 ; `game/glyphsMap.ts`), sur une case carrée de 48 px (`--touch`) au filet double
   (`ui/LensGlyphButton.tsx` ; `ui/DropButtons.tsx` pour la goutte, `ui/WorldButtons.tsx` pour
   l'océan) :

   | Bouton d'avant         | Icône                                                         |
   | ---------------------- | ------------------------------------------------------------- |
   | « Voir l'océan »       | l'océan, le dessin de sa rubrique                             |
   | « Vue proche »         | la goutte, le dessin de sa rubrique : on retourne à la goutte |
   | « Remonter »           | une cellule qui quitte l'eau sombre, une flèche vers le haut  |
   | « Événements · 17 »    | la source chaude de la rubrique « Événements »                |
   | « Aller à… »           | une boussole et une épingle                                   |
   | « Calques · 4/4 »      | trois feuilles empilées                                       |
   | « Récolte auto : oui » | une cellule qui repart, une flèche qui tourne, le sucre       |

2. **Le nombre ou l'état reste écrit, dans une marque au coin** du bouton, comme ce qui attend
   sur un onglet : le nombre d'événements (« 17 »), les calques montrés (« 4/4 »), une coche
   quand la récolte auto est en marche. Un bouton allumé (récolte auto en marche, un calque
   éteint) passe à l'encre : la gravure se pose sur la planche noire.
3. **Le nom n'est jamais perdu** (règle F-11, comme à l'ADR 0089) : il est dit aux lecteurs
   d'écran, avec le nombre ou l'état (« Récolte auto : oui », « Calques · 4/4 »), et montré par
   un appui long. Le refus « Cette case est dans une autre zone » dit, après le nom
   « Remonter », où est son bouton : « à la flèche qui monte, en haut à droite de l'océan ».
4. **Plus rien ne se cache dans la goutte.** Les deux boutons (l'océan, la récolte auto) sont
   rangés à droite, l'un sous l'autre, loin de la colonne des repères de gauche. La goutte ne
   dépasse plus jamais la largeur de sa page : elle ne passe plus sous le calendrier.
5. **On garde** la ligne d'information en bas de l'océan et les noms de la carte : ce sont des
   informations, pas des boutons.
6. **On mesure** (règle C-17) : chaque nom lu par un appui long compte dans `glyphName`
   (ADR 0089) ; les boutons eux-mêmes gardent leurs mesures (`goTo`, `mapFilter`, l'ordre
   `setAutoHarvest`).

## Ce que cela coûte

- Le joueur qui ne devine pas une icône garde le doigt dessus ; `glyphName` dira lesquelles
  redessiner.
- Sur l'océan au téléphone, les repères des boutons de gauche et de droite descendent de
  quelques points pour laisser la place aux marques du coin.
