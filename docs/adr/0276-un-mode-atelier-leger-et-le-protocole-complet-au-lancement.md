# ADR 0276 — Décision du propriétaire : un mode « atelier » léger, le protocole complet au lancement

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Change l'ADR 0148 et l'ADR 0154 tant que le mode est `atelier` : une seule relecture,
et seulement pour les fichiers sensibles. En mode `lance`, les deux valent en entier.

Fichiers de la barrière touchés :

- `docs/regles` : `mode.json` et `essentiel.md` (nouveaux), `README.md`, `communes.md` (C-14),
  `pieges.md` (quand le lire), `backend.md` (B-27), `interface.md` (F-22), `dette.json` (F-22 est construit) ;
- `scripts/regles` : `mode.cjs`, `sensibles.cjs`, `atelier.cjs`, `avant-envoi.cjs`, `rapide.cjs`,
  `derniere-en-ligne.cjs`, `atelier.test.cjs` et `site-en-ligne.test.cjs` (nouveaux), `gardien.cjs` (il lit le mode ; commande `sensible`) ;
- `lefthook.yml` : avant une poussée, `avant-envoi.cjs` à la place de `pnpm check` ;
- `package.json` : commandes `rapide` et `parties`, et les deux fichiers de tests dans `regles:essais` ;
- `.github/workflows/ci.yml` : sur `main`, `pnpm regles` se joue aussi depuis la dernière mise en
  ligne ; travail `parties`, exigé avant le serveur et le site ; retour du site à la version d'avant ;
- `.claude/skills/revue/SKILL.md` : une section « Mode atelier » en tête.

Hors barrière : `CLAUDE.md` racine, section « Le mode du moment » ; `scripts/parties` et
`scripts/mise-en-ligne` (nouveaux), ajoutés à la liste sensible.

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
8. **Cinq parties jouées par la CI** (`pnpm parties`) avant toute mise en ligne, dans les deux modes :
   naître, suivre le guide jusqu'au premier chantier et recharger ; améliorer un organite ; ouvrir
   chaque onglet et chaque rubrique ; rouvrir une partie de la version de sauvegarde précédente ;
   voir le jeu dire que son serveur ne répond pas. Elles jouent le site exact qui partira, en taille
   téléphone, dans le Chrome de la machine de GitHub, sans dépendance nouvelle. Une erreur de la
   console ou une demande hors de la machine fait échouer. Elles attendent un état de l'écran ou de
   la partie, jamais une durée : au bout de deux minutes sans lui, c'est une panne.
9. **Un site qui ne répond plus revient seul à la version d'avant.** Après l'envoi, la CI lit la page,
   ses scripts et ses styles. S'ils manquent encore après trois minutes, elle demande à Cloudflare de
   resservir la version notée juste avant, puis échoue en le disant. Elle ne revient pas si
   `SAVE_VERSION` ou `supabase/migrations` a changé depuis le dernier commit en ligne : l'ancien jeu
   refuserait les parties récentes. Elle échoue alors avec « SITE CASSÉ, pas de retour automatique ».
   Un site qui montre encore l'ancienne version n'est pas cassé : la CI échoue, sans rien changer.

## Ce qu'on risque

- Plus de défauts mineurs en ligne, et parfois un important : hors des fichiers sensibles, seuls les
  tests et l'essai du propriétaire les arrêtent.
- Une règle de jeu de `core` ou un chiffre de `data` n'est pas « sensible », alors que le serveur s'en
  sert : une triche ou un déséquilibre possible n'est arrêté que par les tests.
- La liste est faite de chemins : un fichier de connexion créé sous un autre nom lui échappe tant
  qu'on ne l'y ajoute pas. Un essai vérifie que chaque ligne désigne encore un fichier.
- Un défaut peut n'apparaître que dans la CI, au moment du lot, au lieu d'arriver sur le poste.

- Les parties se jouent sans serveur, en mode d'essai : la vraie connexion et un ordre envoyé au vrai
  serveur n'y passent pas.
- Le retour ne voit qu'un site qui ne répond plus. Un jeu qui s'affiche avec un défaut reste en ligne
  jusqu'à ce que quelqu'un le voie. La fonction du serveur, elle, ne revient pas en arrière.

## Revenir au mode `lance`

Écrire `"lance"` dans `docs/regles/mode.json`, sur la parole du propriétaire. Ce changement demande
lui-même un verdict. Tout ce qui est passé sans relecture depuis le commit `8d431dc0a` reste à relire :
une revue complète à ce moment-là est conseillée avant d'ouvrir le jeu en grand.
