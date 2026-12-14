# ADR 0101 — Les décisions du propriétaire : la récolte automatique redevient une icône, et une fenêtre la dit quand on l'active

Date : 2026-12-14 · État : acceptée (réponse du propriétaire du 14/12/2026) ; change en partie
l'ADR 0097 (points 4 et 5) et l'ADR 0099 (point 4)

## Contexte

L'ADR 0097 avait remplacé le bouton gravé de la récolte automatique, avec sa coche au coin
(ADR 0090), par un interrupteur écrit sous la goutte, avec une phrase qui disait ce que font les
cellules. Le 14/12/2026, on a demandé au propriétaire de confirmer ce choix. Sa réponse, mot
pour mot :

> « Non, ça peut rester l'icone, mais quand on l'active, une fenetre pop up avec une case à
> cocher pour l'enlever à tout jamais qui dit "j'ai compris" et la pop up dit : Récolte
> automatiquement pour vous, attention, consomme l'energie. »

Le même jour, sur la lecture du besoin de l'ADR 0099 (la ressource la moins remplie par rapport
à sa réserve, et le besoin avant la distance) : « oui c'est bien ça ».

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le bouton gravé revient**, comme à l'ADR 0090 (point 1, la dernière ligne du tableau ;
   point 2, la coche) : sur la goutte, à droite, sous le bouton de l'océan
   (`ui/AutoHarvestButton.tsx`, rangé par `ui/DropButtons.tsx`). Avant le palier de l'océan, il
   prend la place du haut. En marche, il passe à l'encre, avec une coche au coin. Son nom,
   « Récolte automatique », est montré par un appui long ; les lecteurs d'écran entendent son
   état (« Récolte automatique : activée » ou « désactivée »).
2. **L'activer ouvre une fenêtre** (`ui/AutoHarvestNotice.tsx`), une fiche qui monte du bas
   comme les autres. Son titre, « Récolte automatique » ; son texte, les mots du propriétaire,
   ponctués : « Récolte automatiquement pour vous. Attention, consomme l'énergie. » ; dessous,
   une case « J'ai compris », non cochée, et le bouton « Fermer ». La récolte est déjà en marche
   quand la fenêtre s'ouvre : la fenêtre informe, elle ne demande rien.
3. **« J'ai compris » coché, puis la fenêtre fermée** (le bouton, la croix, Échap ou un toucher
   à côté) : elle ne s'ouvre plus jamais sur cet appareil (`game/autoHarvestNotice.ts`, la clé
   `o27.recolte-auto.comprise` du stockage de l'appareil). Fermée sans cocher, elle revient à la
   prochaine activation. L'arrêter n'ouvre jamais de fenêtre, un ordre refusé non plus. Un
   appareil qui refuse d'écrire la montre de nouveau : rien ne casse.
4. **Sous la goutte, il ne reste que sa légende** (« Fig. 2. — »). L'interrupteur écrit et sa
   phrase (ADR 0097, points 4 et 5 ; ADR 0099, point 4) disparaissent.

## Ce que cela coûte

- La règle de la récolte (ADR 0099 : le besoin le plus fort, puis le plus proche) n'est plus
  écrite à l'écran. La fenêtre dit qu'elle récolte et ce qu'elle coûte, pas vers quoi elle part.
- Retenu par appareil, pas par compte : sur un autre téléphone, la fenêtre s'ouvre de nouveau
  une fois.

## La mesure (C-17)

L'ordre `setAutoHarvest` reste compté dans `usage_ordres`. Deux gestes s'ajoutent, comptés par
jour et par palier dans `usage_gestes` et montrés sur l'écran du gardien :
`autoHarvestNotice` (la fenêtre ouverte en activant la récolte) et `autoHarvestUnderstood`
(« J'ai compris » coché, puis la fenêtre fermée). Leur écart dit combien de joueurs relisent la
fenêtre avant de la faire taire.
