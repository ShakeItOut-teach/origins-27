# ADR 0276 — Décision du propriétaire : un mode « atelier » léger, le protocole complet au lancement

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Change l'ADR 0148 et l'ADR 0154 tant que le mode est `atelier` : une seule relecture,
et seulement pour les fichiers sensibles. En mode `lance`, les deux valent en entier.

Fichiers de la barrière touchés :

- `docs/regles` : `mode.json` et `essentiel.md` (nouveaux), `README.md`, `communes.md` (C-14),
  `pieges.md` (quand le lire) ;
- `scripts/regles` : `mode.cjs`, `sensibles.cjs`, `atelier.cjs`, `avant-envoi.cjs`, `rapide.cjs`,
  `derniere-en-ligne.cjs` et `atelier.test.cjs` (nouveaux), `gardien.cjs` (il lit le mode ; commande `sensible`) ;
- `lefthook.yml` : avant une poussée, `avant-envoi.cjs` à la place de `pnpm check` ;
- `package.json` : commande `rapide`, et `atelier.test.cjs` dans `regles:essais` ;
- `.github/workflows/ci.yml` : sur `main`, `pnpm regles` se joue aussi depuis la dernière mise en
  ligne ;
- `.claude/skills/revue/SKILL.md` : une section « Mode atelier » en tête.

Hors barrière : `CLAUDE.md` racine, section « Le mode du moment ».

## Contexte

Le propriétaire, le 01/01/2027, mot pour mot :

> « Okay gardons tout ce protocole de vérification quand nous serons lancés
> Mais là j'ai besoin de plus faire de choses sans que ça me prenne l'entièreté de mes tokens. Alors
> on va appliquer ce qui est dit sur ce document pour que je puisse plus coder de choses sans être
> bloqué comme maintenant. Peux tu lancer le chantier pour respecter ça ? »

Le document compte, pour un petit changement, huit IA au minimum et sept fois tous les tests. Il
propose une IA (deux si c'est sensible) et une fois tous les tests, pour tout un lot.

## Décision

1. **Un seul interrupteur**, `docs/regles/mode.json` : `atelier` maintenant, `lance` quand le
   propriétaire dira que le jeu est lancé. Absent, illisible ou autre valeur : `lance`. Le mode est lu
   dans le commit vérifié.
2. **Rien de l'ancien protocole n'est supprimé.** En mode `lance`, le gardien, le crochet et la revue
   font ce qu'ils faisaient.
3. **Pendant le travail, `pnpm rapide`** : format, lint, types, règles, et les tests que les fichiers
   changés peuvent atteindre. Les saisons des robots n'y tournent que si `packages/bots` change : la CI
   les joue toujours.
4. **À la poussée, quelques secondes** : `pnpm regles` contre `main` (secrets, migrations déjà en
   ligne, dette, dépendance ou barrière sans ADR) et le format des commits. Tous les tests tournent
   dans la CI, une fois pour le lot, et rien ne part si elle est rouge. Sur `main`, la CI joue les
   règles deux fois : depuis la poussée d'avant, et depuis le dernier commit mis en ligne. Sans la
   seconde, un écart refusé à une poussée disparaissait à la suivante.
5. **Une relecture seulement pour les fichiers sensibles**, liste fermée de
   `scripts/regles/sensibles.cjs` : serveur, base, sauvegardes, connexion, `sw.js`, barrière. Un
   relecteur, une fois. `pnpm gardien bon` inscrit alors le verdict sans rejouer les contrôles.
6. **Un changement sensible ne se cache pas.** On compare les fichiers sensibles d'aujourd'hui à ceux
   du dernier verdict, quel que soit le nombre de commits entre les deux. Si plusieurs verdicts sont
   réunis, il faut que l'un d'eux ait vu exactement ce qui part, et qu'aucun autre n'ait apporté un
   changement sensible qui serait perdu. Deux branches relues à part demandent donc une relecture de
   leur réunion : on relit le lot, pas chaque branche.
7. **Quinze règles à lire**, `docs/regles/essentiel.md`. Les autres restent vraies, et la machine les
   contrôle comme avant.

## Ce qu'on risque

- Plus de défauts mineurs en ligne, et parfois un important : hors des fichiers sensibles, seuls les
  tests et l'essai du propriétaire les arrêtent.
- Une règle de jeu de `core` ou un chiffre de `data` n'est pas « sensible », alors que le serveur s'en
  sert : une triche ou un déséquilibre possible n'est arrêté que par les tests.
- La liste est faite de chemins : un fichier de connexion créé sous un autre nom lui échappe tant
  qu'on ne l'y ajoute pas. Un essai vérifie que chaque ligne désigne encore un fichier.
- Un défaut peut n'apparaître que dans la CI, au moment du lot, au lieu d'arriver sur le poste.

## Revenir au mode `lance`

Écrire `"lance"` dans `docs/regles/mode.json`, sur la parole du propriétaire. Ce changement demande
lui-même un verdict. Tout ce qui est passé sans relecture depuis le commit `8d431dc0a` reste à relire :
une revue complète à ce moment-là est conseillée avant d'ouvrir le jeu en grand.
