# ADR 0123 — L'essai du gardien n'écrit plus dans le dépôt qui pousse

Date : 2026-12-16 · État : accepté. Correction d'un incident par Claude, pas une parole du
propriétaire. Il change un contrôle : l'essai du dépôt jetable de `scripts/regles/regles.test.cjs`
(ADR 0119).

## Contexte

Le premier envoi sur `main` du verdict gardé (ADR 0119, commit b4da3d8c) a emporté deux commits
d'essai (`f.js`, `[a].js`, auteur « essai »), en 92e63d2c. Dans le crochet pre-push, Git donne
`GIT_DIR` au contrôle, et cette variable l'emporte sur le dossier courant : l'essai, qui crée un
dépôt jetable pour y faire des commits, les a faits dans le dossier qui poussait, et la poussée les
a envoyés. La CI a refusé ce sommet, qui n'avait pas de verdict : rien n'a été mis en ligne.

L'essai a aussi écrit ses trois réglages (`user.name` « essai », `user.email`
« essai@exemple.invalid », `commit.gpgsign` « false ») dans la configuration du vrai dépôt,
`main/.git/config`, que partagent tous les dossiers de travail du poste. Toute session qui a fait
un commit ensuite l'a signé « essai » : le correctif lui-même dans sa première version, et une
fusion de la branche `apex-recompenses` (2dcfc958). L'essai a enfin laissé le dossier
`gardien-report` en tête détachée, sa branche déplacée sur un de ses commits.

## Décision

1. L'essai retire toutes les variables `GIT_*` de son processus avant de commencer, ce qui vaut
   aussi pour les fonctions de `gardien.cjs` qu'il appelle.
2. Il vérifie que la racine de son dépôt est bien le dossier jetable avant d'y écrire, et échoue
   sinon.
3. L'identité d'origine est remise dans `main/.git/config` (ShakeItOut-teach, l'auteur de
   b4da3d8c et des commits précédents) et `commit.gpgsign` est retiré. Le correctif reprend le bon
   auteur et la branche `gardien-report` est replacée sur lui. La session de `apex-recompenses` est
   prévenue de refaire son commit signé « essai » avant de pousser.
4. Les deux fichiers d'essai sont retirés de `main` par un commit ordinaire ; l'historique n'est pas
   réécrit, d'autres dossiers ayant déjà pu récupérer 92e63d2c.

## Vérification

Reproduit sur un dépôt jetable muni d'un crochet pre-push qui lance l'essai : l'ancien essai ajoute
deux commits au dossier qui pousse, le nouveau aucun.

## Conséquences

- Les deux commits d'essai (d9a63ad2, 92e63d2c), signés « essai », restent dans l'historique de
  `main`, qui n'est pas réécrit.
- Tout essai futur qui crée un dépôt Git doit faire de même : un contrôle lancé par un crochet
  hérite de `GIT_DIR`.
