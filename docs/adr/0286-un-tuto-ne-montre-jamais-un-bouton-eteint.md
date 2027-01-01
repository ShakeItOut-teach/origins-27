# ADR 0286 — Un tuto ne reste jamais sur un bouton éteint

Date : 2027-01-02 · État : acceptée (signalé par le propriétaire le 02/01/2027).
Change en partie l'ADR 0068 (quand un tuto commence et s'arrête).

## Contexte

Le propriétaire, sur la page d'essai, devant la fiche d'un rival : « Je ne passe pas cette étape ça
revient en boucle sur cette case ». Un Récepteur tout neuf n'a aucune sonde, et il en arrive une par
heure. Le tuto « Espionner » commençait quand même : il montrait un bouton éteint, qu'aucun toucher
ne pouvait valider, et y ramenait le joueur à chaque fois.

## Décision

1. « Espionner » ne commence qu'avec une sonde prête.
2. Pour tous les tutos : si le bouton montré reste éteint environ deux secondes, le tuto se retire
   sans compter comme fini ni comme passé. Il peut revenir cinq minutes plus tard, et il reste dans
   l'aide.

## Conséquences

- Le joueur n'est plus jamais ramené en boucle vers un geste impossible.
- Pendant ces cinq minutes, un autre tuto prêt peut commencer avant celui qui attend.
- Le guide du début (ADR 0279, 0283) a ses propres étapes et n'est pas concerné.
- Essais : `tutorialAside.test.ts` et `useTutorial.test.ts`.
