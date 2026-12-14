# Plan — l'énergie au-delà du plein

Date : 2026-12-14 · Livre de règles : `docs/regles/`

Le propriétaire, le 14/12/2026 : « j'ai perdu de l'énergie quand j'ai ouvert un coffre alors que
j'étais à 10/10 et que j'ai reçu 2 d'énergie ». Un coffre porte l'énergie au-delà du plein. Le
commit `fix(core): l'énergie au-delà du plein ne disparaît plus d'elle-même` empêche un nouveau
palier et une sortie annulée de la faire baisser. Il reste un cas.

## EN-01 — Une sortie annulée rend l'énergie d'avant son départ

- **Rôle :** `backend-senior`
- **Quoi :** à 12/10, envoyer une sortie qui coûte 3 (12 → 9), puis l'annuler, donne 10 : l'énergie
  rendue s'arrête au plein. Il faudrait 12. Pour cela, l'expédition, la chasse et le raid gardent
  l'énergie qu'avait le joueur à leur départ, et l'annulation la rend en entier sans dépasser
  cette valeur (le garde-fou « envoyer, attendre la recharge, annuler » tient toujours). C'est un
  champ de plus dans l'état sauvegardé : migration de la sauvegarde et test serveur (C-16, B-20).
- **Mesure :** aucune nouvelle : l'énergie dépensée est déjà comptée.
