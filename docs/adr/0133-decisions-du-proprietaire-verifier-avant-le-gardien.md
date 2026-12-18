# ADR 0133 — Les décisions du propriétaire : vérifier avant le gardien

Date : 2026-12-18 · État : accepté, décision du propriétaire du 18/12/2026. Elle complète
l'ADR 0118 (laisser la machine vérifier) et la règle C-14 (rien ne sort sans le gardien).

## Contexte

Le propriétaire a demandé, mot pour mot :

> « Y a t'il encore des moyens de réduire notre consommation de tokens ? »

Claude a répondu par quatre leviers (ses mots, pas ceux du propriétaire). Le deuxième était :

> Moins d'allers-retours avec le gardien. Le passage à origins27.com a demandé quatre relectures
> complètes, et chacune a coûté environ 300 000 tokens. Le gardien a trouvé de vrais risques de
> perte de partie, donc je ne propose pas de l'alléger. Ce qui coûte, c'est que l'auteur découvre
> les problèmes un par un. Deux parades :
>
> - avant d'écrire, l'auteur reçoit la liste des règles qui piègent le plus souvent ;
> - il essaie lui-même de casser son travail avant d'appeler le gardien.

Il a répondu, mot pour mot :

> « Oui »

Le troisième était :

> Faire vérifier par la machine ce qu'elle oublie encore. La mise en ligne a échoué parce que
> notre vérification sur le PC ne lance pas l'essai de la fonction serveur. Il a fallu un cycle de
> plus : correction, gardien, envoi. Ajouter cet essai à la vérification du PC éviterait que ça se
> reproduise. C'est un petit chantier, qui coûte une relecture une seule fois.

Il a répondu, mot pour mot :

> « faisons le »

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 18/12/2026, `main` a reçu le passage à origins27.com (6b39423b). La CI a échoué à « Essai de
la fonction du serveur » : la fausse base de `scripts/try-function.cjs` ne connaissait pas une
fonction nouvelle. `pnpm check`, lancé par l'auteur, par le gardien et par le crochet avant le
push, ne lance pas cet essai. Rien n'est parti en ligne, et il a fallu une correction, une
relecture et un envoi de plus (39a3d03f).

## Décision

1. **`pnpm check` lance l'essai de la fonction du serveur** : `pnpm server:bundle` puis
   `pnpm server:try`, avant les tests (l'essai prend quelques secondes ; une erreur s'y voit
   avant les minutes des tests). Le crochet avant le push et `pnpm gardien bon` lancent
   `pnpm check` : ils le lancent donc aussi. La CI garde son étape à part, inchangée.
2. **Une page des pièges** : `docs/regles/pieges.md` liste les règles qui font refuser le plus
   souvent, relevées dans les refus réels du gardien, avec la question à se poser pour chacune.
   Elle n'ajoute aucune règle : elle renvoie aux trois cahiers, qui seuls font foi.
3. **L'auteur attaque son travail** avant de le remettre : pour chaque piège qui touche son
   changement, un scénario et un test qui le joue, et une section « Ce que j'ai essayé de
   casser » dans son compte rendu. Les consignes de `backend-senior`, `interface-senior`,
   `tests-qualite` et `equilibrage` le disent.
4. **La liste vit** : le gardien marque « piège nouveau » un point bloquant que la page ne liste
   pas ; celui qui coordonne l'y ajoute.
5. **Le gardien ne change pas** : il relit toujours tout, contre toutes les règles. Rien de ce qui
   précède ne lui retire une vérification.

## Ce que ça ne fait pas

- La construction (`pnpm build`), le poids (`pnpm poids`) et les essais de la base de données
  restent à la CI seule. `interface-senior` lance déjà la construction et le poids avant de rendre
  la main ; la base demande Docker, absent de ce poste.
- Aucun contrôle n'est affaibli (C-02) : `pnpm check` gagne une étape et n'en perd aucune.

## Conséquences

- Une fonction de base oubliée dans la fausse base de l'essai fait échouer `pnpm check` sur le
  poste, avant tout verdict, au lieu de la CI, après l'envoi.
- `pnpm check` prend quelques secondes de plus.
- La tâche R-122 du plan (`docs/plans/2026-11-29-mise-aux-regles.md`) est mise à jour : l'essai
  de la fonction du serveur est fait ; restent la construction, le poids et le modèle de PR.
- L'auteur passe un peu plus de temps avant de rendre la main ; le gardien en passe moins à
  refuser.

## Fichiers de la barrière touchés

- `package.json` : la commande `check` gagne `pnpm server:bundle && pnpm server:try`.
- `.claude/agents/backend-senior.md`, `.claude/agents/interface-senior.md`,
  `.claude/agents/tests-qualite.md`, `.claude/agents/equilibrage.md` : lire la page des pièges,
  attaquer son travail, la section « Ce que j'ai essayé de casser ».
- `.claude/agents/chef-de-projet.md` : marquer « piège nouveau ».
- `docs/regles/pieges.md` (nouveau) : la page des pièges.
- `docs/regles/README.md` : le chemin d'un changement cite la page des pièges et l'essai de la
  fonction du serveur.
- `.github/pull_request_template.md` : la liste de contrôle décrit `pnpm check` tel qu'il est.
- `CLAUDE.md` : la description de `pnpm check` et la page des pièges.
