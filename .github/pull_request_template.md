## Tâche du plan

<!-- Numéro et titre, ex. « 3.2 — Avancer le temps » -->

## Ce qui change et pourquoi

## Vérifications

<!-- Colle la sortie de `pnpm check`. Pour un changement visible : captures téléphone et ordinateur. -->

## Verdict du gardien

<!-- Colle le récap de la revue `/revue` : ses axes, ses points, leur état (ADR 0148).
     Sans verdict BON À SORTIR inscrit par `pnpm gardien bon`, le contrôle « Verdict du gardien »
     reste rouge et rien ne part en ligne. -->

## Pour le propriétaire (français simple, 3 lignes)

## Liste de contrôle

- [ ] Le test a été écrit avant le code
- [ ] `pnpm check` passe (format, lint, types, frontières, règles, essai de la fonction du serveur, tests)
- [ ] Aucune règle de `docs/regles` enfreinte ; la dette n'a pas augmenté
- [ ] Si une mécanique est touchée : le test de son palier existe
- [ ] Textes en français et en anglais
- [ ] Aucune règle, aucun test désactivé
- [ ] Si une règle ou un contrôle change : l'ADR est dans cette PR
- [ ] Revue `/revue` close : relecteurs neufs, chaque point corrigé ou tranché, sauf le rangement interne, noté (ADR 0206)
