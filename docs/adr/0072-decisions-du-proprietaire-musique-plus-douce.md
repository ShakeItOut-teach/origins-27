# ADR 0072 — Les décisions du propriétaire : une musique de départ plus douce

Date : 2026-12-07 · État : acceptée (choix du propriétaire du 07/12/2026). Change un réglage de
l'ADR 0071 (les sons) ; le reste de l'ADR 0071 vaut toujours.

## Contexte

L'ADR 0071 donnait au départ la musique à 35 % et les effets à 60 %, comme l'ancien jeu. En
essayant le jeu avec le son, le propriétaire a baissé la musique à 5 %, puis coupé le son. À
« Faut-il baisser la musique de départ pour tous les joueurs ? », il a répondu : « Oui, à 15 % ».

## Décision

- **La musique de départ est à 15 %.** Les effets restent à 60 %, le son reste activé.
- Un joueur qui a déjà réglé son volume garde le sien : seul le réglage de départ change
  (`SOUND_DEFAULTS` dans `packages/data/src/sound.ts`).

## Conséquences

- À l'ouverture, la mesure du volume de la musique (règle C-17) tombe dans la tranche
  « de 1 à 25 % » (`musQuarter`) pour qui n'a rien touché, au lieu de « de 26 à 50 % ».
- Les mesures diront si les joueurs remontent la musique ou la coupent encore.
