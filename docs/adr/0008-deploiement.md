# ADR 0008 — Déploiement sans accord préalable

Date : 2026-11-23 · État : acceptée

Remplacé en partie par l'ADR 0206 (25/12/2026), puis par l'ADR 0273 (30/12/2026) : au-delà de 200
joueurs actifs sur 7 jours (100 avant l'ADR 0273), plus rien ne part sans l'accord du propriétaire.

## Décision

Les agents déploient dès que toutes les vérifications passent, puis contrôlent le site en ligne. En cas d’échec, retour à la version précédente d’abord.

## Pourquoi

Le propriétaire veut une boucle rapide, sans question à chaque mise en ligne.

## Conséquences

Restent soumis à accord : ressource payante, effacement de données de joueurs, ancien site.
