# ADR 0126 — Décisions du propriétaire : après un refus, le gardien ne relit que les corrections

Date : 2026-12-16 · État : accepté. Il change un contrôle : la relecture de la règle C-14
(`scripts/regles/gardien.cjs`, `.claude/agents/chef-de-projet.md`).

Remplacé en partie par l'ADR 0154 (22/12/2026) : la revue ne relit plus les trois listes
(décision 2) ; elle revérifie les points encore ouverts, et rien d'autre de validé (décision 3).

## Contexte

Le 16/12/2026, après une nuit où le gardien a relu six fois les mêmes branches, le propriétaire a
demandé, mot pour mot : « pourquoi il y a encore un gardien ? n'a t-on pas fait tout un système
plus méchanique et moins tokenivore ? »

Claude a répondu que les réglages de l'ADR 0118 réduisent le travail du gardien sans le
supprimer, qu'une relecture coûte de 150 000 à 230 000 tokens, et que ce jour-là le gardien avait
arrêté trois défauts qu'aucun test n'aurait vus. Il a proposé trois voies (texte de Claude, pas du
propriétaire), dont :

1. « Relire seulement ce qui a changé. Après un refus, le gardien relirait uniquement les
   corrections, pas tout le changement. »
2. « Pas de gardien pour ce qui ne touche pas le jeu. Documents, notes et tests seuls passeraient
   avec les seuls contrôles de la machine. »

Le propriétaire a répondu, mot pour mot : « ok pour ces deux ». Cet ADR porte la voie 1 ; la voie 2
a son propre ADR (règle C-13 : une idée par changement).

## Décision

1. Dans un refus, le gardien nomme le commit qu'il a relu en entier.
2. À la relecture suivante, `pnpm gardien depuis <ce commit>` donne trois listes :
   - les fichiers du changement nouveaux, ou dont le contenu diffère de celui relu : il les relit
     en entier ;
   - les fichiers du changement inchangés, mais que `main` a changés entre-temps : il relit leurs
     effets croisés ;
   - les fichiers relus qui sont sortis du changement (un test retiré, un fichier rendu à `main`) :
     il vérifie que ce qu'ils couvraient l'est encore.
3. Il vérifie que chacun de ses points bloquants est levé. Le reste, déjà jugé et inchangé, il ne
   le relit pas. `pnpm gardien bon` relance toujours tous les contrôles.

## Ce que l'on accepte de perdre

Un défaut dans une partie déjà jugée et inchangée n'est plus cherché une seconde fois. Un
défaut qui ne naît que de l'ensemble (une partie inchangée qui appelle une partie corrigée) n'est vu
que si le gardien remonte les appels depuis les fichiers à relire, ce que ses consignes lui
demandent déjà (« ouvre le fichier entier et ce qu'il appelle »).

## Vérification

Essais dans `scripts/regles/regles.test.cjs` : les trois listes sur des listes données, puis
dans un vrai dépôt où `main` avance entre deux relectures, un fichier est corrigé, un autre
ajouté et un test retiré.

## Ce qui change dans le dépôt

- `scripts/regles/gardien.cjs` : la commande `depuis`.
- `scripts/regles/regles.test.cjs` : ses essais.
- `docs/regles/communes.md` (C-14), `docs/regles/README.md`, `CLAUDE.md` et
  `.claude/agents/chef-de-projet.md` le disent.
