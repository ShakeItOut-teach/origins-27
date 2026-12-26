# ADR 0206 — Les décisions du propriétaire : lui dire non, mettre en ligne, trier les relectures

Date : 2026-12-25 · État : décidé par le propriétaire (25/12/2026) ; ce qui n'est pas entre guillemets
est de Claude. Remplace en partie l'ADR 0148 et l'ADR 0154 (un point avéré se corrigeait toujours avant
la sortie), et l'ADR 0008 (mettre en ligne sans accord, maintenant sous 100 joueurs actifs seulement).
Change les règles C-13 (d'où part une branche) et C-14.

Changé en partie par l'ADR 0213 (26/12/2026) : l'essai du tri est fini, le tri est gardé (décision 3).

Changé en partie par l'ADR 0217 (26/12/2026) : une mise en ligne qui relève la version de sauvegarde et qui
casse se répare, au lieu de se défaire d'abord (décision 2).

Fichiers de la barrière touchés :

- `.claude/skills/revue/SKILL.md` : la portée d'un point, la liste du rangement, l'essai ;
- `docs/regles/README.md` et `docs/regles/communes.md` (C-14) : la même règle ; C-13 et « Le chemin
  d'un changement » : un changement du jeu part de `prochaine-version` ;
- `.claude/agents/backend-senior.md`, `.claude/agents/interface-senior.md`,
  `.claude/agents/tests-qualite.md` et `.claude/agents/equilibrage.md` : quand mettre en ligne.

## Contexte

Un ami du propriétaire, développeur, a lu le dépôt et fait trois remarques. Mesures du 25/12/2026 qui
servent ici :

- aucune consigne ne demandait de contester les idées du propriétaire ;
- les 62 états de revue gardés sur le poste comptent 2 101 points avérés : 11 bloquants, 390 importants,
  1 700 mineurs. Sur 60 mineurs tirés au hasard et lus, un tiers environ touchait le joueur ;
- depuis le 20/12/2026, 740 des 1 446 commits de `prochaine-version` (hors fusions) citent un point de
  revue dans leur titre.

Claude a proposé le texte du droit de dire non, et un tri des relectures : corriger avant la sortie ce que
le joueur voit ou subit, noter le rangement interne dans une liste, à l'essai sur cinq branches. Il a aussi
signalé que les consignes laissaient mettre en ligne sans accord, contre sa demande du 23/12/2026.

Sa réponse, le 25/12/2026, mot pour mot :

> « oui, prépare les consignes et le droit de me dire non
> Pour le point 2… on peut élargir à l'ux et tout ce qui concerne origins27 pas simplement le jeu
> Pour le 4 c'est trop strict
> On a pas encore de reel joueurs alors c'est pas bien grave. Quand tu vois que le server se rempli de
> joueur (plus de 100) alors on revoit la règle ok ?
> Et le 3 faisons ça et ensuite on verra pour mieux »

« Le point 2 » est le droit de lui dire non, « le 3 » le tri des relectures, « le 4 » la mise en ligne
sans son accord. Claude lui a ensuite demandé de confirmer, mot pour mot :

> « 1. **Sous 100 joueurs actifs, votre accord n'est plus nécessaire pour mettre en ligne : ai-je bien
> compris ?** Mon conseil : oui, en gardant les gros lots avec leur note de nouveautés.
>
> 2. **Ces consignes peuvent-elles rejoindre `main` seules, une fois relues ?** Mon conseil : oui, elles
>    ne changent rien dans le jeu. »

Sa réponse, le même jour, mot pour mot : « oui pour les deux, garde les gros lots avec leur note ».

## Décision

1. **Le droit de lui dire non** vaut pour tout ce qui touche à Origins 27. Le texte est dans le
   `CLAUDE.md` racine, que lisent toutes les sessions et tous les agents du dépôt.
2. **Mettre en ligne ne demande pas son accord** tant que le jeu a peu de joueurs. Au-delà de 100, plus
   rien ne part sans lui et la règle est revue avec lui. « Joueur » est compté par « Actifs sur 7 jours »,
   à l'écran du gardien : le nombre de comptes compte aussi ceux qui ne reviennent pas (choix de Claude).
   Seul un gardien peut lire ce chiffre : chaque compte rendu de mise en ligne le lui rappelle.
   La revue close, `pnpm check` et la CI au vert restent exigés, comme son accord pour une ressource
   payante, l'effacement de données de joueurs ou l'ancien site. Même au-delà de 100, une mise en ligne
   qui casse se défait d'abord, sans attendre son accord, et il en est prévenu aussitôt (B-27 ; choix de
   Claude).
   Cela lève l'accord qu'il demandait depuis le 23/12/2026. Les changements continuent de se regrouper
   dans `prochaine-version` et sortent par gros lots, avec leur note de nouveautés. Un changement du jeu
   part donc de `prochaine-version` et y revient ; le reste (consignes, documents) part de `main` et y
   revient (C-13).
3. **La relecture trie par portée**, à l'essai sur cinq revues. La définition est dans
   `.claude/skills/revue/SKILL.md`, « La portée d'un point ». La gravité seule ne suffisait pas : elle
   range dans `mineur` des défauts que le joueur voit. À 100 points, le prochain chantier proposé au
   propriétaire est un lot de rangement (choix de Claude) ; rien n'empêche la liste de grossir s'il
   préfère autre chose.

## Ce qu'on risque

- Un défaut mal classé sort. En cas de doute, le point se corrige avant ; le relecteur neuf qui le
  contre-vérifie donne sa portée, jamais l'auteur.
- Le code se salit si la liste n'est jamais vidée : d'où ce seuil et le bilan de l'essai.
- La liste vit dans les états de revue, sur ce poste seulement : perdue avec lui, elle ne coûte que du
  rangement.
- Le seuil de 100 dépend d'un rappel et non d'un contrôle automatique.
- Des agents qui discutent tout : la règle demande de se taire quand l'idée convient, et de ne pas
  revenir sur ce qui est tranché.
