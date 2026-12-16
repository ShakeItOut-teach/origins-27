# ADR 0127 — Décisions du propriétaire : les documents partent sans le gardien

Date : 2026-12-16 · État : accepté. Il change un contrôle : la règle C-14
(`scripts/regles/gardien.cjs`, `.github/workflows/ci.yml`).

## Contexte

Le 16/12/2026, le propriétaire a demandé, mot pour mot : « pourquoi il y a encore un gardien ? n'a
t-on pas fait tout un système plus méchanique et moins tokenivore ? » Parmi les voies proposées par
Claude (texte de Claude, pas du propriétaire), il y avait : « Pas de gardien pour ce qui ne touche
pas le jeu. Documents, notes et tests seuls passeraient avec les seuls contrôles de la machine. » Le
propriétaire a répondu, mot pour mot : « ok pour ces deux » (l'autre voie est l'ADR 0126).

Une première version, refusée par le gardien, laissait aussi passer les tests ajoutés et ne
comparait qu'au `main` d'avant le push. Le gardien a montré trois trous :

- un document poussé après du code sans verdict (le crochet se saute, `main` n'est pas protégée)
  aurait mis ce code en ligne ;
- un test s'exécute pendant la tâche de la CI qui fabrique le site : un test, même nouveau, peut
  donc changer le site des joueurs, et un test ajouté peut en neutraliser d'autres sans retirer de
  ligne (une ligne `/*`, un `vi.mock`) ;
- une consigne pour les agents (`CLAUDE.md`) posée sous `docs/` passait aussi.

## Décision

1. **Seuls des documents partent sans le gardien** : des fichiers sous `docs/`, hors de
   `docs/regles/` (les règles), `docs/adr/` (les décisions, qui citent le propriétaire) et
   `docs/identite/` (la charte, qui dit au gardien quoi juger), et qui ne sont pas des consignes
   pour les agents (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, un dossier `.claude`). Les noms
   sont comparés sans la casse.
2. **Les tests restent au gardien.** C'est plus étroit que la proposition acceptée par le
   propriétaire : lecture de Claude, à cause des trous ci-dessus. Un test exécute du code pendant la
   fabrication du site.
3. **La machine compare au dernier commit relu.** Au crochet avant le push et dans la CI, on remonte
   les premiers parents (au plus 500) jusqu'au plus proche commit couvert par un verdict. Tout ce
   qui a changé depuis doit être un document de cette liste ; sinon, ou s'il n'y a pas de verdict,
   le verdict est exigé. Il l'est aussi si un autre verdict est entré par une fusion après celui
   trouvé : une branche posée sur un ancien verdict qui fusionne `main` sans en garder le contenu
   remettrait sinon en ligne une ancienne version du jeu (trou montré par le gardien à sa deuxième
   relecture). Au-delà de 500 commits depuis le verdict, le verdict est exigé. Une branche de
   documents se pose donc sur `main` à jour plutôt que de le fusionner. La CI lit tout l'historique
   (`fetch-depth: 0`).
4. `pnpm check` et toute la CI tournent toujours.

## Ce que l'on accepte de perdre

Un document hors des dossiers protégés peut être faux sans que personne le relise. Certains guident
les agents (`docs/plans`, `docs/specs`) : un plan faux peut donc les égarer, jusqu'à ce que le code
qui en sort passe, lui, par le gardien. Le propriétaire peut demander d'élargir la liste plus tard ;
chaque élargissement demande un ADR.

## Vérification

Essais dans `scripts/regles/regles.test.cjs` : chaque sorte de fichier, dedans et dehors, casse
comprise ; puis dans un vrai dépôt : sans verdict dans l'histoire, refusé ; un document après un
verdict, accepté, et `pnpm gardien` le dit ; une consigne d'agent sous `docs/`, refusée ; du code
sans verdict puis un document, refusé ; une branche posée sur un ancien verdict qui fusionne `main`
avec `-s ours`, refusée.

## Ce qui change dans le dépôt

- `scripts/regles/gardien.cjs` : le passage sans verdict dans `verifie` et `avant-push`.
- `scripts/regles/regles.test.cjs` : ses essais.
- `.github/workflows/ci.yml` : le contrôle du verdict lit tout l'historique.
- `docs/regles/communes.md` (C-14), `docs/regles/README.md`, `CLAUDE.md` et
  `.claude/agents/chef-de-projet.md` le disent.
