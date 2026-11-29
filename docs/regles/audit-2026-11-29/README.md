# Relecture complète du code — 29/11/2026

Le jour où le livre de règles a été adopté, cinq relecteurs ont lu tout le code, chacun une zone,
fichier par fichier, contre les règles. Ces cinq rapports sont gardés ici tels quels : ils
servent de détail aux tâches du plan
[`docs/plans/2026-11-29-mise-aux-regles.md`](../../plans/2026-11-29-mise-aux-regles.md).
Ils ne changent plus : ce qui a été corrigé se lit dans le plan et dans `pnpm regles`.

## Les cinq zones

| Rapport                                        | Zone                                                 |  Écarts | Bloquants | Majeurs | Mineurs |
| ---------------------------------------------- | ---------------------------------------------------- | ------: | --------: | ------: | ------: |
| [audit-serveur.md](audit-serveur.md)           | serveur, base, fonction Supabase, CI                 |      25 |         3 |      15 |       7 |
| [audit-moteur.md](audit-moteur.md)             | moteur (`packages/core`)                             |      23 |         2 |      11 |      10 |
| [audit-donnees.md](audit-donnees.md)           | données, robots, outillage                           |      33 |         1 |      11 |      21 |
| [audit-ecrans.md](audit-ecrans.md)             | écrans (`App.tsx`, `main.tsx`, `ui/`)                |      48 |         5 |      24 |      19 |
| [audit-socle-client.md](audit-socle-client.md) | socle du client (`game/`, `cell/`, thème, `public/`) |      47 |         4 |      25 |      18 |
| **Total**                                      |                                                      | **176** |    **15** |  **86** |  **75** |

Chaque écart a un numéro dans le tableau de son rapport (« serveur n° 3 »). Le plan cite ces
numéros, et sa section « Traçabilité » dit dans quelle tâche chacun est corrigé.

## Les numéros de règles

Les rapports ont été écrits avec un premier jet du livre de règles. Les cahiers `B` et `C`
gardent leurs numéros. Le cahier `F` a été renuméroté, et des règles ont été ajoutées.

| Premier jet (dans les rapports) | Livre final             |
| ------------------------------- | ----------------------- |
| F-01 à F-05                     | F-01 à F-05 (inchangés) |
| F-06 — les textes               | F-07                    |
| F-07 — les jetons de design     | F-08                    |
| F-08 — les feuilles de style    | F-09                    |
| F-09 — téléphone d'abord        | F-10                    |
| F-10 — accessible à tous        | F-11                    |
| F-11 — la charte Atlas          | F-14                    |
| F-12 — le poids                 | F-15                    |
| F-13 — les fuites, les saccades | F-16                    |
| F-14 — les hooks                | F-17                    |
| F-15 — l'heure et le hasard     | F-18                    |
| F-16 — le stockage local        | F-19                    |
| F-17 — rien de dangereux        | F-20                    |
| F-18 — l'application installée  | F-21                    |
| F-19 — les tests de l'interface | F-22                    |

Règles nouvelles du livre final, nées de ces rapports :

- `F-06` — la session du joueur ne se perd pas (proposée « F-20 » par le socle du client) ;
- `F-12` — des fiches qui se ferment et se lisent (proposée « F-21 » par les écrans) ;
- `F-13` — aucune perte sans confirmation (proposée « F-20 » par les écrans) ;
- `C-18` — des outils figés (proposée par les données) ;
- `B-28` — une file de travaux ne se bloque jamais (proposée « B-28 » par le serveur) ;
- `B-29` — des verrous dans un ordre fixe (proposée « B-29 » par le serveur) ;
- `B-30` — des mémoires de calcul sûres (proposée « B-28 » par le moteur) ;
- `B-31` — le moteur ne tombe pas sur une donnée (proposée « B-29 » par le moteur).

Attention : « B-28 » et « B-29 » n'ont pas le même sens dans le rapport du serveur et dans
celui du moteur. Seul le livre final fait foi.

## Ce qui a déjà été réglé

Plusieurs écarts disaient qu'un contrôle « Machine » annoncé n'existait pas (`pnpm regles`,
`pnpm gardien`, les registres de dette, les règles des hooks, les plafonds de taille, la
couverture, le budget de poids). La branche qui a posé le livre de règles les a construits ; la
liste exacte est dans l'introduction du plan. Les sections « Règles à corriger ou à ajouter »
des rapports ont servi à écrire le livre final : elles ne sont pas des tâches.
