# ADR 0101 — Les décisions du propriétaire : la récolte automatique redevient une icône, et une fenêtre la dit quand on l'active

Date : 2026-12-14 · État : acceptée (réponse du propriétaire du 14/12/2026) ; change en partie
l'ADR 0097 (points 4 et 5), l'ADR 0099 (point 4) et l'ADR 0090 (point 2, la coche)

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

1. **Le bouton gravé revient**, comme à l'ADR 0090 (point 1, la dernière ligne du tableau) :
   sur la goutte, à droite, sous le bouton de l'océan (`ui/AutoHarvestButton.tsx`, rangé par
   `ui/DropButtons.tsx`). Avant le palier de l'océan, il prend la place du haut. En marche, il
   passe à l'encre (charte, G-07). **Sans coche au coin** : la coche de l'ADR 0090 (point 2)
   était le caractère « ✓ », que la charte interdit désormais (G-03, choix 4A) ; le fond à
   l'encre dit l'état. Son nom, « Récolte automatique », est montré par un appui long et dit aux
   lecteurs d'écran ; l'état leur est dit par `aria-pressed`, une seule fois.
2. **L'activer ouvre une fenêtre** (`ui/AutoHarvestNotice.tsx`), au centre de l'écran sur un
   voile, comme le bilan du retour (charte, G-16 : c'est une chose qui arrive au joueur). Son
   titre, « Récolte automatique », la croix gravée à droite ; son texte, les mots du
   propriétaire, ponctués : « Récolte automatiquement pour vous. Attention, consomme
   l'énergie. », que les lecteurs d'écran lisent à l'ouverture ; dessous, une case « J'ai
   compris », non cochée. Pas de bouton « Fermer » écrit (G-17) : la fenêtre se ferme par sa
   croix gravée (`ui/GlyphClose.tsx`, dessin `close` de `game/glyphsScreen.ts`, gravure de
   24 px dans une case de 48), la touche Échap ou un toucher sur le voile. La récolte est déjà
   en marche quand la fenêtre s'ouvre : la fenêtre informe, elle ne demande rien.
3. **« J'ai compris » coché, puis la fenêtre fermée** (de n'importe laquelle des trois façons) :
   elle ne s'ouvre plus jamais sur cet appareil (`game/autoHarvestNotice.ts`, la clé
   `o27.recolte-auto.comprise.v1` du stockage de l'appareil). Fermée sans cocher, elle revient à
   la prochaine activation. L'arrêter n'ouvre jamais de fenêtre, un ordre refusé non plus. Un
   appareil qui refuse d'écrire la montre de nouveau : rien ne casse.
4. **Sous la goutte, il ne reste que sa légende** (« Fig. 2. — »). L'interrupteur écrit et sa
   phrase (ADR 0097, points 4 et 5 ; ADR 0099, point 4) disparaissent.
5. **Jamais la fenêtre et « À savoir » l'une sur l'autre** (G-18). Le tuto « Récolter sans y
   penser » se finit en touchant ce bouton : sa bande « À savoir » et la fenêtre arriveraient
   ensemble. Pour tous les tutos, tant qu'une fenêtre ou une fiche est ouverte, « À savoir »
   attend, caché (`ui/TutorialLayer.css`), et un toucher dans la fenêtre ne le ferme pas ;
   il paraît quand elle se ferme (`tapped`, `game/tutorialRun.ts`). Le temps de lecture de
   « À savoir » (`tutoKnow…`) repart du dernier toucher fait sous la fenêtre.

## Ce que cela coûte

- La règle de la récolte (ADR 0099 : le besoin le plus fort, puis le plus proche) n'est plus
  écrite à l'écran. La fenêtre dit qu'elle récolte et ce qu'elle coûte, pas vers quoi elle part.
- Retenu par appareil, pas par compte : sur un autre téléphone, la fenêtre s'ouvre de nouveau
  une fois.
- Avant, un toucher dans une fiche ouverte fermait « À savoir » ; maintenant il attend que la
  fiche se ferme, puis reste jusqu'au toucher suivant.
- La croix gravée ne sert pour l'instant qu'à cette fenêtre ; les autres fenêtres gardent leur
  croix écrite jusqu'à ce que la charte les reprenne (G-03).

## La mesure (C-17)

L'ordre `setAutoHarvest` reste compté dans `usage_ordres`. Deux gestes s'ajoutent, comptés par
jour et par palier dans `usage_gestes` et montrés sur l'écran du gardien :
`autoHarvestNotice` (une ouverture de la fenêtre, en activant la récolte) et
`autoHarvestUnderstood` (« J'ai compris » coché, la fenêtre fermée, l'appareil l'a retenu). Ce
sont des gestes, pas des joueurs : leur écart dit combien de fois la fenêtre est relue avant
d'être tue.
