# ADR 0180 — Le site part après le serveur

Date : 2026-12-24 · État : proposé par l'agent `equilibrage`, à la demande de la revue de `garanti-discret`
(point T1-3). Il fait une partie de la tâche R-16 (`docs/plans/2026-11-29-mise-aux-regles.md`). Il touche à la
barrière : `.github/workflows`, `scripts/regles` et `docs/regles`. Il ajoute un contrôle ; il n'en retire ni n'en
affaiblit aucun.

## Contexte

La règle B-27 demande un ordre : migrations, fonction du serveur, contrôle, puis le site. La CI envoyait le site
et le serveur en même temps. Pendant l'intervalle, un site neuf pouvait parler à un serveur ancien. L'ADR 0175 le
montre : au 25ᵉ coffre, le site neuf aurait montré un héros entier que l'ancien serveur ne donne pas, et qui aurait
manqué ensuite à la collection.

## Décision

1. Dans `.github/workflows/ci.yml`, le travail `deploy` (le site) attend `deploy-server` (le serveur). Si le serveur
   ne part pas, le site ne part pas non plus. Ce qui n'est pas le jeu (les notifications et leur contrôle, les
   adresses des liens par e-mail) part avant lui. Si le contrôle de `jeu` échoue, le site ne part pas, et il faut
   relancer à la main tant que le retour arrière (R-16) n'existe pas.
2. Un essai de la barrière le garde : « B-27 : le site part après le serveur », dans
   `scripts/regles/regles.test.cjs`.
3. `docs/regles/backend.md` le dit sous B-27. Restent à construire le joueur de test et le retour arrière (R-16).

## Conséquences

- **L'intervalle change de sens.** Le serveur est neuf, le site est encore l'ancien. Quand la version de sauvegarde
  monte, un joueur voit « Recharger » (`OutdatedGate.tsx`), et recharger ne suffit pas tant que le nouveau site
  n'est pas en ligne : quelques minutes. Il ne perd rien et n'est jamais trompé sur ce qu'il a reçu.
- **Ne pas pousser deux fois de suite sur `main`.** Un second envoi annule la CI du premier : le serveur peut être
  parti sans son site, et l'intervalle dure alors toute la seconde CI.
- La mise en ligne du site dure plus longtemps, du temps que prend le serveur.
- Sans les secrets de Supabase, `deploy-server` réussit en sautant ses étapes, et le site part comme avant.
