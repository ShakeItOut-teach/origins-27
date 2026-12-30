# ADR 0243 — Redescendre d'une zone de l'océan

Date : 2026-12-28 · État : acceptée pour la demande du propriétaire ; les choix de Claude listés à la fin
sont à confirmer. Change l'ADR 0030 et l'ADR 0031 (« Remonter » n'est plus définitif), l'ADR 0032
(le joueur dont le chef vit plus profond) et l'ADR 0090 (le nom et le dessin du bouton à la flèche).
Déroge à l'ADR 0069, décision 7 (« Aucun malus par branche. »), pour « Redescendre » et « Remonter »
seulement : l'Œil les ferme 30 minutes avant une attaque au lieu de 10, sinon il fuirait gratuitement une
attaque déjà annoncée.

Changé en partie par l'ADR 0259 (29/12/2026) : ce que rapporte le détour du concours.

Complétée par l'ADR 0271 (30/12/2026) : le détour sert à chaque concours de puissance, trois fois dans une saison neuve au lieu d'une ; il reste ouvert.

## Contexte

Le propriétaire, le 28/12/2026, mot pour mot :

> « On doit pouvoir redescendre si on le souhaite. C'est trop bloquant si non »

Il ne nomme pas les zones de l'océan : c'est la lecture de Claude. La fiche « Remonter » disait
jusque-là « On ne redescend pas ».

Sa règle d'avant, le 01/12/2026 (ADR 0031) : « Attention qu'une fois par étage, redescendre et remonter
ne ferait rien de plus ».

## Décision

1. **« Redescendre » est sur la fiche de « Remonter »**, à côté de lui, une zone à la fois. Dans les
   abysses, il n'existe pas. Tout en haut des eaux, la fiche ne propose plus que lui. La fiche ne dépasse
   pas le demi-écran d'un petit téléphone, et se pose à droite sur un écran large (G-16).
2. **C'est gratuit.** Remonter ensuite se paie au prix habituel. Comme c'est un acquis qu'on rend, la
   fiche demande confirmation (F-13). La confirmation dit ce qu'on trouve en bas, que c'est gratuit, le
   prix pour remonter et, si le joueur a quitté sa case d'origine, que sa case d'aujourd'hui est perdue. Un
   double toucher ne la traverse pas : son bouton attend 0,3 s, comme pour dévorer un héros (ADR 0173).
3. **On arrive comme en remontant** : à sa case habituelle de la zone, ou à la case libre la plus proche
   (ADR 0189).
4. **C'est refusé**, et le refus dit pourquoi sous son bouton (G-13, G-38), dans sa colonne. Il prend la
   place de ce qu'on trouve plus haut, pour que la fiche tienne dans le demi-écran :
   - pendant un petit déplacement, comme « Remonter » ;
   - tant que des cellules sont dehors, renforts compris : une cible ou un allié resté plus haut serait
     hors de portée au retour. Des renforts ne se rappellent pas : le refus ne propose donc pas de le
     faire. La récolte automatique renvoie les cellules dès leur retour : le refus dit alors de l'éteindre ;
   - dès qu'une attaque simulée est annoncée à l'écran. L'attaquant est connu à l'annonce et fait
     demi-tour si sa cible n'est plus à sa portée : redescendre servirait à fuir. L'Œil annonce 30 minutes
     avant au lieu de 10 ; le refus suit l'annonce, pas les 10 minutes de `attackImminent`. « Remonter »
     est refusé dans la même fenêtre : il ferait faire le même demi-tour à l'attaquant. Le petit déplacement garde ses 10 minutes ;
   - tant que l'attaque d'un vrai joueur attend son combat : seul le serveur le sait, il le lit dans la
     file comme pour un petit déplacement (R-141) ;
   - pendant que la lignée sort des eaux, puisqu'elle en sort depuis la zone éclairée. Un APEX déjà sur
     la terre ferme peut redescendre et garde tout ce que la terre ferme lui donne.
5. **Aucune récompense**, sauf le détour du concours décrit plus bas. L'ordre change la zone et la case,
   rien d'autre.
6. **Un ordre nouveau, `descend`**, plutôt qu'un paramètre de `migrate` : ses refus lui sont propres, et la
   mesure des ordres le compte seul, accepté ou refusé, par jour et par palier (C-17). Il émet
   l'événement `migrated`, déjà connu d'un site resté ouvert. Il porte la zone visée : confirmé depuis un
   appareil en retard, il est refusé (`otherZone`) au lieu de faire descendre d'une zone de plus. La
   sauvegarde ne change pas de forme : version 45. Aucune migration.
7. **Le bouton à la flèche s'appelle « Changer de zone »**, pour l'écran et pour les lecteurs d'écran, et
   porte deux flèches, vers le haut et vers le bas : il mène dans les deux sens. La flèche qui monte reste
   à la fête de la remontée (G-04).
8. **La carte retient la zone la plus haute vue dans la partie en cours**, pas la dernière : la fête de la
   première arrivée ne se rejoue pas quand on remonte. Elle attend la réponse du serveur. Une autre partie
   ouverte sur l'appareil repart de zéro ; une mémoire d'avant cette version, qui ne dit pas sa partie, se
   compare comme avant.
9. **Un refus du serveur se dit.** Quand il arrive après coup (un vrai joueur attaquait), la fiche se
   rouvre avec la raison donnée par le serveur, dès que la carte est à l'écran et qu'aucune fenêtre ne la
   couvre. Une raison déjà passée laisse une phrase neutre et le bouton allumé. Deux changements de zone
   envoyés l'un après l'autre sont liés : le premier refusé, le second ne part pas. Un autre ordre glissé
   entre les deux défait ce lien. Chaque écran n'entend plus que les refus de son propre ordre : la carte,
   toujours là, n'emporte pas un refus destiné au profil fermé (ADR 0191).

## Ce qui a été étudié

- **Se mettre hors de portée** : à la marge, oui. Plus bas, on est à la portée de plus de monde. Mais la
  puissance compte 100 points par zone, et un vrai joueur n'attaque pas en dessous de la moitié de la
  sienne : celui qui était juste sous le double de la vôtre ne peut plus vous attaquer.
- **Attaquer plus faible** : à la marge, oui, par la même limite des 50 %. Chaque zone rendue permet
  d'attaquer un vrai joueur jusqu'à 50 points plus faible qu'avant. Accepté dans les deux sens : 300 points
  au plus, contre 5 000 pour un organisme simulé médian au jour 9, et on s'expose à plus de monde.
- **Changer de case** : le retour à la case habituelle, et lui seul, devient immédiat. Il coûte la
  remontée, soit 300 à 600 sucres, 150 à 450 briques et 40 à 160 protéines, au lieu d'un prix par case
  (165 à 550 sucres, 420 à 1 405 briques) et d'un trajet. Aucune autre case ne s'atteint ainsi.
- **Dormir plus bas** : les organismes simulés y sont moins forts. Les trois remontées coûtent 1 350
  sucres, 900 briques et 290 protéines, environ 4 300 en équivalent sucre. C'est presque nul pour qui
  repousse déjà ses attaques, mais gagnant pour un joueur faible ou arrivé tard, qui perd 60 000 à 172 000
  par attaque en zone 3, et 0 à 19 000 dans les abysses. Mesuré sur trois graines d'un seul monde. La nuit
  réglée protège déjà, et plus de vrais joueurs l'atteignent en bas. À suivre par les mesures.
- **Fuir un Léviathan** : oui, comme avec un petit déplacement ou « Remonter ». Sa frappe ne vise que les
  cellules de son rayon. Le prix est la remontée, et la chasse de ce Léviathan perdue. Le refuser pendant
  les 36 heures de l'événement serait « trop bloquant » ; le refuser dans les 10 dernières minutes ne
  servirait à rien, puisque la frappe est connue jusqu'à 6 heures avant.
- **La Chimiosynthèse** donne plus de sucre dans les abysses : redescendre lui sert. C'est un vrai choix,
  gardé.
- **Le concours de la semaine** : la puissance compte 100 points par zone. Dans la même semaine,
  l'aller-retour vaut zéro. À cheval sur le minuit qui ouvre une semaine de puissance, redescendre avant
  et remonter après ajoute 100 points par zone, 300 au plus. Mesuré sur trois mondes : quelques rangs
  autour du cinquantième, qui en demande environ 7 000, pour un prix de remontée plus grand que presque
  tous les lots. Le détour ne sert qu'une fois par saison. Deux parades, pas faites : garder la zone la plus
  haute dans la partie, donc une version de sauvegarde de plus ; ou déplacer la base du concours de 100
  points à chaque changement de zone, sans toucher à la sauvegarde, comme `keptContest`. Mais une vraie
  première remontée n'y compterait plus, alors qu'elle compte pour les organismes simulés.
- **La téléportation offerte par étage** (ADR 0031) et **la sanction qui ramène à la première zone**
  (ADR 0043) sont décidées mais pas codées. Le jour où la première le sera, la partie devra garder la zone
  la plus haute déjà récompensée : c'est alors qu'il faudra aussi fermer le détour du concours.
- **Les robots** ne redescendent pas : ils jouent par les mêmes ordres, et aucune règle ne les y oblige.
  Rien ne leur est caché (B-26). Les organismes simulés suivent leur courbe.

## À confirmer par le propriétaire

- Le bouton, une zone à la fois, gratuit, avec confirmation.
- Le refus dès l'annonce d'une attaque, pour « Redescendre » et maintenant pour « Remonter ». Avec l'Œil,
  il tombe 30 minutes avant au lieu de 10, alors que vous aviez décidé « Aucun malus par branche. »
  (ADR 0069, décision 7). Accepter cette exception ?
- Le refus pendant la sortie des eaux, et la descente permise à un APEX.
- Le nom « Changer de zone » et ses deux flèches.
- Fuir un Léviathan en redescendant : permis.
- La limite des 50 % entre vrais joueurs, qui bouge de 100 points par zone : acceptée.
- Le détour du concours de puissance : 300 points au plus, une fois par saison, pour 1 350 sucres, 900
  briques et 290 protéines. Le laisser, ou le fermer ?
- Dormir plus bas : gagnant pour un joueur faible, presque nul pour un joueur établi. Le laisser ?
- Le retour immédiat à la case habituelle, alors que le petit déplacement est voulu lent et payant
  (ADR 0030, ADR 0031). Le laisser ?

## Conséquences

- La règle est dans `packages/core/src/descent.ts`, la fiche dans `ui/MigrateSheet.tsx` et
  `ui/DescentPart.tsx`, le refus par la file dans `packages/server/src/war.ts`.
- Le même refus tardif pour un petit déplacement reste muet, comme avant : à reprendre à part.
- Quand la fiche cache la cellule du joueur, ou grandit jusqu'à la cacher, la carte l'amène dans la partie
  libre, par son glissement habituel (`game/cellClear.ts`, G-16). Déjà visible, rien ne bouge ; la fiche
  fermée, la carte reste là. Au bord du monde, elle dépasse un peu sa limite pour cela, et un doigt qui la
  glisse ensuite repart de là, sans saut.
- `scripts/essais/redescendre.cjs` joue l'aller-retour dans un vrai navigateur, en français ou en
  anglais, à quatre tailles, et un refus tardif avec un faux serveur (`VITE_SERVER=on`). La mesure juge :
  il échoue si la fiche dépasse le demi-écran à 375x667, ou si la cellule du joueur, anneau compris, n'est
  pas visible en entier. Une quête finie au même instant attend que cette fiche soit fermée.
