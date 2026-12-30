# ADR 0273 — Décision du propriétaire : la mise en ligne sans accord va jusqu'à 200 joueurs

Date : 2026-12-30 · État : décidé par le propriétaire (30/12/2026) ; ce qui n'est pas entre
guillemets est de Claude. Change l'ADR 0206 (décision 2 : le seuil passe de 100 à 200 joueurs actifs
sur 7 jours).

Fichiers de la barrière touchés :

- `.claude/skills/revue/SKILL.md`, la clôture : « 100 » devient « 200 ».

Hors barrière : `CLAUDE.md` racine, règle « Mettre en ligne » : « 100 » devient « 200 », avec le
renvoi à cet ADR.

## Contexte

L'ADR 0206 dit que mettre en ligne ne demande pas l'accord du propriétaire sous 100 joueurs actifs
sur 7 jours, et qu'au-delà la règle est revue avec lui.

Le 30/12/2026, sa capture de la base montrait 101 actifs sur 7 jours : le seuil était
dépassé. Claude lui a posé la question, mot pour mot :

> « Es-tu d'accord pour que je mette les réparations en ligne sans attendre ton accord, et que je te
> demande un « oui » pour chaque nouveauté ou changement d'équilibre ? »

Sa réponse, le même jour, mot pour mot :

> « Oui tu peux encore mettre en ligne. On repousse aux 200 la règle »

Lecture retenue (choix de Claude) : il repousse la règle entière au lieu de la couper en deux. Il
n'y a donc pas de régime à part pour les nouveautés et l'équilibre : jusqu'à 200, tout part comme
avant, sans son accord.

## Décision

1. **Jusqu'à 200 joueurs actifs sur 7 jours**, tout part en ligne sans son accord, nouveautés et
   changements d'équilibre compris (lecture de Claude, dite au propriétaire le jour même), comme
   avant.
2. **Au-delà de 200**, plus rien ne part sans lui, et la règle est revue avec lui.
3. Tout le reste de l'ADR 0206 est inchangé : gros lots avec leur note de nouveautés, revue close,
   `pnpm check` et CI au vert, accord exigé pour une dépense, un effacement de données de joueurs
   ou l'ancien site, retour arrière d'abord si une mise en ligne casse (B-27), chiffre rappelé dans
   chaque compte rendu. Le seuil de 100 points du rangement des relectures n'a rien à voir et reste.

## Ce qu'on risque

- Le chiffre se lit à la main, par le propriétaire seulement (l'écran du gardien ou la base) ; les
  agents ne peuvent pas le lire : il peut être dépassé sans qu'ils le sachent, comme le 30/12/2026.
  Chaque compte rendu de mise en ligne le lui rappelle.
- Sans accord, une nouveauté ou un équilibre que les joueurs n'aiment pas sort sans qu'il l'ait
  vu : on le défait ou on le corrige ensuite.
- Plus il y a de joueurs, plus une erreur coûte : d'où la limite à 200.
