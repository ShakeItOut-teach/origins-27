# ADR 0243 — Redescendre d'une zone de l'océan

Date : 2026-12-28 · État : acceptée pour la demande du propriétaire ; les choix de Claude listés à la fin
sont à confirmer. Change l'ADR 0030 et l'ADR 0031 (« Remonter » n'est plus définitif), l'ADR 0032
(le joueur dont le chef vit plus profond) et l'ADR 0090 (le nom du bouton à la flèche).

## Contexte

Le propriétaire, le 28/12/2026, mot pour mot :

> « On doit pouvoir redescendre si on le souhaite. C'est trop bloquant si non »

Il ne nomme pas les zones de l'océan : c'est la lecture de Claude. La fiche « Remonter » disait
jusque-là « On ne redescend pas ».

Sa règle d'avant, le 01/12/2026 (ADR 0031) : « Attention qu'une fois par étage, redescendre et remonter
ne ferait rien de plus ».

## Décision

1. **« Redescendre » est sur la fiche de « Remonter »**, sous elle, une zone à la fois. Dans les abysses,
   il n'existe pas. Tout en haut des eaux, la fiche ne propose plus que lui.
2. **C'est gratuit.** Remonter ensuite se paie au prix habituel. Comme c'est un acquis qu'on rend, la
   fiche demande confirmation et montre ce prix avant (F-13).
3. **On arrive comme en remontant** : à sa case habituelle de la zone, ou à la case libre la plus proche
   (ADR 0189).
4. **C'est refusé**, et le refus dit pourquoi sous le bouton (G-13, G-38), à la place de ce qu'on trouve en
   bas, pour que la fiche tienne sans défiler sur un petit téléphone :
   - pendant un petit déplacement, comme « Remonter » ;
   - tant que des cellules sont dehors, renforts compris : une cible ou un allié resté plus haut serait
     hors de portée au retour. Des renforts ne se rappellent pas : le refus ne propose donc pas de le faire ;
   - dès qu'une attaque simulée est annoncée à l'écran. L'attaquant est connu à l'annonce et fait
     demi-tour si sa cible n'est plus à sa portée : redescendre servirait à fuir. L'Œil annonce 30 minutes
     avant au lieu de 10 ; le refus suit l'annonce, pas les 10 minutes de `attackImminent` ;
   - tant que l'attaque d'un vrai joueur attend son combat : seul le serveur le sait, il le lit dans la
     file comme pour un petit déplacement (R-141) ;
   - pendant que la lignée sort des eaux, puisqu'elle en sort depuis la zone éclairée. Un APEX déjà sur
     la terre ferme peut redescendre et garde tout ce que la terre ferme lui donne.
5. **Aucune récompense.** L'ordre change la zone et la case, rien d'autre.
6. **Un ordre nouveau, `descend`**, plutôt qu'un paramètre de `migrate` : ses refus lui sont propres, et la
   mesure des ordres le compte seul, accepté ou refusé, par jour et par palier (C-17). Il émet
   l'événement `migrated`, déjà connu d'un site resté ouvert. La sauvegarde ne change pas de forme :
   version 45. Aucune migration.
7. **Le bouton à la flèche s'appelle « Changer de zone »**, pour l'écran et pour les lecteurs d'écran : il
   mène dans les deux sens.
8. **La carte retient la zone la plus haute vue dans la saison**, pas la dernière : la fête de la première
   arrivée ne se rejoue pas quand on remonte. Une saison neuve repart de zéro.
9. **Un refus du serveur se dit.** Quand il arrive après coup (un vrai joueur attaquait), la fiche se
   rouvre avec la raison. Chaque écran n'entend plus que les refus de son propre ordre : la carte, toujours
   là, n'emporte pas un refus destiné au profil fermé (ADR 0191).

## Ce qui a été étudié

- **Se mettre hors de portée** : non. On atteint tout ce qui est à sa zone ou plus profond ; plus bas, on
  est à la portée de plus de monde, et on voit moins de rivaux.
- **Changer de case gratuitement** : non. Chaque zone a une case habituelle par joueur, et la remontée se
  paie.
- **Attaquer plus faible** : non, on atteint déjà tout ce qui est plus bas.
- **Dormir plus bas** : les organismes simulés y sont moins forts. C'est possible, et chaque remontée se
  paie. À suivre par les mesures.
- **La Chimiosynthèse** donne plus de sucre dans les abysses : redescendre lui sert. C'est un vrai choix,
  gardé.
- **Le concours de la semaine** : la puissance compte 100 points par zone. Dans la même semaine,
  l'aller-retour vaut zéro. À cheval sur le minuit qui ouvre une semaine de puissance, redescendre avant
  et remonter après ajoute 100 points par zone, 300 au plus. Mesuré sur trois mondes : quelques rangs
  autour du cinquantième, qui en demande environ 7 000, pour un prix de remontée plus grand que presque
  tous les lots. La parade exacte serait de garder la zone la plus haute dans la partie, donc une version de
  sauvegarde de plus : pas faite.
- **La téléportation offerte par étage** (ADR 0031) et **la sanction qui ramène à la première zone**
  (ADR 0043) sont décidées mais pas codées. Le jour où la première le sera, la partie devra garder la zone
  la plus haute déjà récompensée : c'est alors qu'il faudra aussi fermer le détour du concours.
- **Les robots** ne redescendent pas : ils jouent par les mêmes ordres, et aucune règle ne les y oblige.
  Rien ne leur est caché (B-26). Les organismes simulés suivent leur courbe.

## À confirmer par le propriétaire

- Le bouton, une zone à la fois, gratuit, avec confirmation.
- Le refus dès l'annonce, donc plus tôt pour qui a l'Œil.
- Le refus pendant la sortie des eaux, et la descente permise à un APEX.
- Le nom « Changer de zone ».

## Conséquences

- La règle est dans `packages/core/src/descent.ts`, la fiche dans `ui/MigrateSheet.tsx` et
  `ui/DescentPart.tsx`, le refus par la file dans `packages/server/src/war.ts`.
- Le même refus tardif pour un petit déplacement reste muet, comme avant : à reprendre à part.
- `scripts/essais/redescendre.cjs` joue l'aller-retour dans un vrai navigateur.
