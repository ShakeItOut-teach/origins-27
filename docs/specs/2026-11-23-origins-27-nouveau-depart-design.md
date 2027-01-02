# Origins 27, nouveau départ — document de conception

Date : 2026-11-23 · État : **à valider par le propriétaire**
À lire avec `CONCEPT.md` (intention du jeu) et `BRIEF-DEMARRAGE.md` (consignes aux agents).

## 1. Décisions prises pendant le cadrage

| #   | Sujet                    | Décision                                                                                                                           |
| --- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Première version jouable | Paliers 0 à 2, **déjà sur serveur** (compte, sauvegarde, serveur qui fait foi)                                                     |
| 2   | Socle                    | TypeScript strict, React, PixiJS, Supabase, Cloudflare Pages                                                                       |
| 3   | Dépôt                    | **Même dépôt** `ShakeItOut-teach/origins-27`, nouvelle branche principale ; l'ancien code est rangé dans une branche d'archive     |
| 4   | Déblocage                | Par ce que le joueur a accompli, **avec une date minimale** de saison pour les mécaniques collectives                              |
| 5   | Repris du brouillon      | Espèce unique et planche à partager ; Gazette ; énergie, coffres et quêtes du jour. **Les souches de départ ne sont pas reprises** |
| 5,5 | — (date seule)           | Jour 2                                                                                                                             | Puissance, classements, ligues (ADR 0290) |
| 6   | Rivaux simulés           | Ils complètent le serveur jusqu'à 500 et cèdent leur place aux vrais joueurs                                                       |
| 7   | — (date seule)           | Jour 4                                                                                                                             | Concours, prédateurs ; évolutions         |
| 8   | Déploiement              | Sans accord préalable tant que le jeu a peu de joueurs (ADR 0206), une fois la revue close et toutes les vérifications passées     |
| 9   | Développement            | Entièrement par agents ; quatre agents spécialisés (backend, interface, équilibrage, tests)                                        |

## 2. Le pilier : la complexité progressive

Le dévoilement est la structure du jeu. Une seule table de déblocage, en données, lue par
le moteur, le serveur et l'interface. Une mécanique non débloquée n'existe pas à l'écran
et ses ordres sont refusés par le serveur.

Chaque ligne de la table porte : une **condition d'accomplissement** (ce que le joueur a fait),
une **date minimale** facultative (jour de saison), ce qu'elle rend visible, les ordres qu'elle
autorise, et la mise en scène du déblocage.

| Palier | Condition (hypothèse à régler par l'agent équilibrage) | Date minimale | Ce qui s'ouvre                                                                                                                                                          |
| ------ | ------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0      | Arrivée                                                | —             | La cellule, ATP et lipides, bâtir un organite, production passive (ADR 0279, 0284)                                                                                      |
| 1      | 2 organites                                            | —             | Améliorer, file de chantiers (ADR 0279)                                                                                                                                 |
| 2      | Noyau au niveau 2                                      | —             | Premières troupes (ADR 0279)                                                                                                                                            |
| 3      | 10 cellules filles                                     | —             | La carte proche, envoyer récolter ; énergie (ADR 0279)                                                                                                                  |
| 4      | 1 récolte sur la carte                                 | —             | Héros, chasse de proies neutres, quêtes du jour et coffres, premiers gènes, récolte automatique, amis, rapports (ADR 0279) ; cellules filles de niveau 2 à 5 (ADR 0200) |
| 5      | Première chasse gagnée                                 | —             | Rivaux, espionnage, pillage, défense, protections (ADR 0279)                                                                                                            |
| 6      | — (date seule)                                         | Jour 3        | L'océan : zones de profondeur, gisements communs, remonter vers le centre                                                                                               |
| 7      | — (date seule)                                         | Jour 4        | Puissance, classements, ligues, prédateurs ; Noyau et évolutions                                                                                                        |
| 8      | — (date seule)                                         | Jour 5        | Familles de gènes, lignées ; la recherche militaire                                                                                                                     |
| 9      | — (date seule)                                         | Jour 9        | Événements de zone, alliances, Gazette                                                                                                                                  |
| 10     | — (date seule)                                         | Jour 13       | Rangs supérieurs des organites                                                                                                                                          |
| 11     | — (date seule)                                         | Jour 17       | Crise de saison, fiche d'espèce                                                                                                                                         |
| 12     | — (date seule)                                         | Jour 21       | Course à l'APEX, lignées de la terre ferme, Muséum                                                                                                                      |

Règles :

- On ne bloque jamais un joueur qui a de quoi payer (décision du propriétaire, 2026-11-25) :
  aucun plafond de niveau n'est daté. Organites jusqu'au niveau 20, évolutions du Noyau
  jusqu'au niveau 10, recherche militaire jusqu'au niveau 8, dès que leur mécanique est
  ouverte, sauf l'ordre des évolutions dans une branche (ADR 0234). Ce sont les prix et les durées
  qui ralentissent. Au bout du chemin ordinaire
  (organites au niveau 5), la fenêtre « Aller plus loin » montre ces voies aux plus assidus.

- Les cellules filles de niveau 2 à 5 ne s'ouvrent pas à date (lot 3, ADR 0104, décision 6B ;
  ADR 0106, 0108, 0200) : toutes sont du palier 4 ; chaque niveau demande des organites au bon niveau
  (la Pouponnière (`nursery`), le Réticulum et deux autres, aux niveaux 4, 8, 12 et 16), puis une recherche
  au Réticulum, une à la fois, dans l'ordre (`TROOP_RANKS`, `packages/data/src/progression.ts`).
  Une partie d'avant garde les niveaux que ses paliers 8, 10, 11 ou 12 lui avaient ouverts.
- Jusqu'au palier 5, on avance par ce que l'on accomplit. À partir du palier 6, tout s'ouvre à
  date fixe, et le joueur voit le compte à rebours (décision du propriétaire, 2026-11-24).
- Un joueur arrivé en retard passe les paliers 0 à 5 à son rythme ; les dates déjà passées ne
  le retiennent pas.
- Personne ne peut être attaqué avant d'avoir atteint le palier 5.
- Chaque palier est livré complet et agréable avant de commencer le suivant.
- L'espèce unique se construit dès le palier 4 (ADR 0279) ; la planche à partager s'ouvre au palier 7,
  le Muséum à la fin de la saison.

## 3. Première version jouable (paliers 0 à 2)

Ce texte raconte la première version, de novembre 2026. Le début d'aujourd'hui est dans les ADR 0279 et 0284.

Ce que le joueur vit : il arrive, voit une cellule qui respire, la touche, récolte. Il construit
un premier organite, la production démarre seule. Au troisième organite, une deuxième
ressource apparaît et il choisit sa première mutation : sa créature change sous ses yeux.

Inclus :

- Jeu sans inscription pour commencer (compte anonyme), puis connexion par e-mail pour
  retrouver sa partie sur un autre appareil.
- État du joueur stocké et calculé côté serveur ; reprise « pendant votre absence ».
- Français et anglais, mots simples.
- Mobile d'abord, installable.
- Direction artistique définitive sur ces écrans (pas de visuel provisoire).

Exclus de cette version : carte, troupes, autres joueurs, énergie, récompenses, classement.

## 4. Architecture

Un seul dépôt, espaces de travail pnpm :

| Paquet   | Rôle                                                                                                | Peut dépendre de         |
| -------- | --------------------------------------------------------------------------------------------------- | ------------------------ |
| `core`   | Moteur de règles pur et déterministe : état + ordre + temps + graine → nouvel état                  | `data` (types seulement) |
| `data`   | Équilibrage et table de déblocage, en fichiers validés par schéma                                   | rien                     |
| `server` | Fonctions Supabase : reçoit les ordres, appelle `core`, écrit en base ; migrations ; règles d'accès | `core`, `data`           |
| `client` | React (interface) + PixiJS (cellule, carte) ; affiche l'état, envoie des ordres                     | `core`, `data`           |
| `bots`   | Robots joueurs et rivaux simulés ; jouent via les mêmes ordres qu'un joueur                         | `core`, `data`           |

Principes :

- **Le serveur fait foi.** Le client peut prévoir l'effet d'un ordre avec `core` pour être
  réactif, mais c'est la réponse du serveur qui s'affiche au final.
- **Calcul paresseux :** l'état est recalculé depuis la dernière visite ; les événements
  datés (fin de chantier, arrivée de troupes) sont résolus une seule fois, à leur heure.
- **Ordres idempotents**, validés par schéma, refusés si la mécanique n'est pas débloquée.
- **Frontières vérifiées par outil :** un import interdit fait échouer la CI.
- **Saison :** une ligne « saison » en base (graine, date de début) ; tout le hasard en découle.

## 5. Cadre pour les agents

- `CLAUDE.md` à la racine et par paquet, courts ; ils pointent vers les règles.
- `.claude/agents/` : `backend-senior`, `interface-senior`, `equilibrage`, `tests-qualite`.
- Skills : Superpowers (brainstorming, plans, TDD, vérification avant « terminé ») et les
  skills retenus du dépôt `addyosmani/agent-skills`, copiés dans le dépôt.
- `docs/adr/` : une décision d'architecture par fichier. Les décisions de la section 1
  en sont les premières.
- `docs/specs/` et `docs/plans/` : conception et plans d'implémentation.
- Crochets locaux et crochets d'agent identiques à la CI.
- Définition de « terminé » : vérifications passées et collées, test du palier concerné,
  textes FR et EN, captures téléphone et ordinateur, compte rendu en français simple.

## 6. Vérifications automatiques (bloquent la fusion)

1. Formatage, lint sans avertissement, TypeScript strict.
2. Frontières d'architecture entre paquets.
3. Schémas des données ; table de déblocage cohérente (aucune mécanique orpheline).
4. Tests du moteur : unitaires et propriétés (pas de ressource négative, temps monotone,
   déterminisme, sauvegarde = rechargement).
5. Un test par palier, client et serveur.
6. Serveur : règles d'accès, ordres rejoués, ordres simultanés, migrations sur base vide.
7. Bout en bout dans un vrai navigateur, téléphone et ordinateur : la première session complète.
8. Comparaison visuelle des écrans clés.
9. Textes : aucun texte manquant en FR ou EN.
10. Budgets : poids de la page, temps de chargement, accessibilité.

Chaque nuit : robots qui jouent des saisons entières et robot qui clique au hasard.

## 7. Dépôt, CI/CD, versions

- Branche `main` protégée, tout passe par PR ; ancien code dans `archive/brouillon-v1`.
- GitHub Actions : les vérifications ci-dessus sur chaque PR.
- Cloudflare Pages : une préversion en ligne par PR ; `main` est déployée automatiquement.
- Migrations Supabase appliquées automatiquement après fusion sur `main`.
- Commits conventionnels ; numéro de version et journal des changements générés automatiquement.
- Après chaque déploiement : la première session est rejouée sur le site en ligne ;
  en cas d'échec, retour automatique à la version précédente. À construire (B-27, R-16) : d'ici là,
  un agent rejoue la session et revient en arrière à la main.

## 8. Conséquences à connaître avant de valider

- **Le site actuel sera remplacé** dès la première mise en ligne du nouveau jeu (décision 3) :
  les joueurs du brouillon perdent l'accès à l'ancien jeu, sauf à le garder à une autre adresse.
- **Les parties en ligne du brouillon seront effacées** quand les anciennes tables Supabase
  seront retirées (décision 7). Les comptes sont conservés.
- L'adresse de jeu change si l'on passe à Cloudflare Pages ; l'ancienne adresse GitHub Pages
  peut rediriger vers la nouvelle.
- Supabase reste gratuit au départ ; un accord sera demandé avant tout passage à l'offre payante.

## 9. Hors périmètre pour l'instant

Chat en jeu (Discord suffit), paiements, plusieurs serveurs en parallèle, serveurs « éclair »,
application native, paliers 3 et suivants (conçus ici, planifiés après la première version).
