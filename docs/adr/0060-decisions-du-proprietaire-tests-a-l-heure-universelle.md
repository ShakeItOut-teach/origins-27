# ADR 0060 — Les décisions du propriétaire : les tests tournent à l'heure universelle

Date : 2026-12-04 · État : acceptée (accord du propriétaire du 04/12/2026)

## Contexte

Le 04/12/2026, la mise en ligne de l'écran des petits déplacements (`main` 2a9c058) a échoué
sur GitHub. Un test attendait une heure écrite à l'heure de Paris (14:00), alors que GitHub
fait tourner les tests à l'heure universelle. Sur l'ordinateur du propriétaire, réglé à
l'heure de Paris, `pnpm check` était vert : l'erreur n'a été vue qu'après le push. Le test a
été corrigé (`main` 59ba3ee).

Le gardien a alors proposé de faire tourner les vérifications locales à l'heure universelle,
pour attraper ce genre d'erreur avant GitHub. Cet ADR garde les mots du propriétaire tels
qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

Nous avons écrit au propriétaire : « Une proposition du gardien, pas de vous : faire tourner
les vérifications sur l'ordinateur à l'heure universelle, comme sur GitHub, pour attraper ce
genre d'erreur avant la mise en ligne. » Il a répondu : « oui ».

- Décision : les tests tournent à l'heure universelle, partout. `vitest.config.ts` le règle
  avec l'option `env: { TZ: "UTC" }`.
- Fait : un test jetable, lancé sur l'ordinateur du propriétaire avec ce réglage, a vu un
  décalage horaire de 0 et `TZ` égal à `UTC`. Avec `Europe/Paris` à la place, le même test
  échoue. Il n'est pas gardé dans le dépôt.

## Conséquences

- Un test qui suppose l'heure de Paris échoue maintenant aussi sur l'ordinateur, avant le push.
- Ce qui se voit dans le jeu ne change pas : seul le réglage des tests change.
- `vitest.config.ts` fait partie de la barrière (règle C-11) ; cet ADR est celui que son
  commentaire demande pour le modifier. Les planchers de couverture ne bougent pas.
