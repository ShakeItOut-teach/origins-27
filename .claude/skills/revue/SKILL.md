---
name: revue
description: Revue d'une branche d'Origins 27 avant qu'elle rejoigne main ou une branche d'intégration (refonte-v3…). Remplace le gardien chef-de-projet (ADR 0148). Relecteurs en parallèle, un angle chacun, choisis selon le diff, plus le skill natif code-review ; tri, contre-vérification de chaque point par un relecteur neuf, récap, puis vérification des correctifs sur une liste gelée (seul du code que personne n'a relu ouvre un tour à part). À lancer quand une branche est prête à sortir, ou quand ses corrections sont poussées.
argument-hint: <branche> [base] [contexte libre]
---

# /revue : relecture par angles, tout vérifié, liste gelée

Arguments : `$ARGUMENTS`

- 1er : la branche à relire (poussée sur `origin`). Obligatoire, sinon demander.
- 2e, facultatif : sa base. Par défaut `origin/main` ; `origin/refonte-v3` pour une branche
  `refonte-v3-*`. En cas de doute, la base est celle dont la branche est partie
  (`git merge-base`).
- Reste : contexte libre (décision du propriétaire, point à creuser), transmis tel quel à tous les
  relecteurs.

**Le livre de règles reste inflexible** (`docs/regles/`, charte partie 13). Cette revue change la
façon de le faire respecter, pas les règles : un point avéré se corrige, quelle que soit sa
gravité. La gravité sert à ordonner, jamais à écarter.

**Exhaustif au premier passage, liste gelée ensuite.** La recherche large se fait une fois, sur
toute la branche (passes 1 à 3). Ensuite, on vérifie les points de cette liste et rien d'autre
(passe 4), sauf du code ajouté que personne n'a relu : il repasse par les passes 1 à 3. Un
correctif raté rouvre son point, il n'en crée pas un nouveau. Un point tu au premier passage
ressortirait plus tard : c'est la cause des boucles sans fin. Donc aucun plafond.

**Tu orchestres, tu ne relis pas le code toi-même.** L'orchestrateur n'est jamais l'agent ni la
session qui a écrit le changement ; un auteur rend la main, il ne lance pas `/revue`. Tu ne
tranches aucun point seul : chaque décision sur un point vient d'un relecteur neuf ou du
propriétaire. Relecteurs : `subagent_type: "relecteur"` (`.claude/agents/relecteur.md` : lecture
seule, outils réduits). Modèle `opus` partout. Un relecteur par question : n'en fusionne pas deux
qui n'ont pas de code commun, chaque tour relit tout le contexte.

**Si `relecteur` manque** dans la liste des agents de la session : lancer `general-purpose`, avec
en tête du prompt le corps de `git show <base>:.claude/agents/relecteur.md` (ou
`git show <sha>:.claude/agents/relecteur.md` tant que ce fichier n'est pas sur la base). Le dire
dans l'annonce. Cela vaut pour toutes les passes.

**Ne cadre pas les relecteurs.** Leur contexte se limite aux messages de commit de la branche, aux
ADR qu'elle ajoute ou cite, aux chemins des captures et au contexte libre. N'y ajoute jamais ta
propre explication, même si tu as lancé l'auteur : un relecteur qu'on oriente relit
l'explication, pas le code.

**Personne ne lance `pnpm check` ni les tests pendant la revue**, ni toi ni les relecteurs : la
machine est partagée et `pnpm gardien bon` relance tout à la clôture. Jamais de checkout : les
dossiers de branches sont partagés avec d'autres sessions. On lit au commit voulu :
`git diff <base>...<sha>`, `git show <sha>:<fichier>`, `git grep <motif> <sha>`.

## Préparation

Depuis n'importe quel dossier du dépôt :

```bash
git fetch -q origin <branche> <base sans origin/>
git rev-parse origin/<branche>                         # <sha>, le commit relu
git log --format='%h %s%n%b' <base>..<sha>             # ce que l'auteur dit avoir fait
git diff --stat <base>...<sha> -- <EXCLUSIONS>
```

- **État.** Le dossier d'état est
  `$(git rev-parse --path-format=absolute --git-common-dir)/revues/`, commun à tous les dossiers
  de branches et hors de GitHub. Lire `<dossier d'état>/<branche>.json` s'il existe (format en
  fin de fichier), puis, dans cet ordre :
  - pas d'état : revue complète ;
  - le dernier `<sha>` de l'état est déjà ancêtre de `<base>`
    (`git merge-base --is-ancestor <dernier sha> <base>`) : c'est une branche close qui reprend
    le même nom. Renommer l'état en `<branche>-<sha court>.json` et le récap en
    `<branche>-<sha court>.md`, puis revue complète ;
  - même `<sha>` que le dernier tour : appliquer d'abord les arbitrages reçus du propriétaire
    (passe 4, « Arbitrage »). Puis, si le statut n'est pas `clos` et qu'aucun point n'est
    `ouvert` ni `à arbitrer`, aller à la clôture. Sinon, réafficher le récap et s'arrêter ;
  - autre `<sha>`, statut `clos` et même arbre que le `<sha>` clos (le commit de verdict) :
    réafficher le récap, s'arrêter ;
  - autre `<sha>` : passe 4.
- **Fusions.** Un commit « Merge … 'origin/<base>' » amène du code déjà relu : le diff à trois
  points (`<base>...<sha>`) l'écarte déjà. Ne relire que ce qui est propre à la branche.
- **Mémoire du propriétaire** (axe 3) : `~/.claude/projects/C--Users-thier-Desktop-origins-27/memory/`.
  Vide ou absente : le dire dans l'annonce, ne pas continuer en silence.
- **Captures** (si l'axe 7 est déclenché). Demander à la session qui a lancé la revue les chemins
  absolus des captures : téléphone (375 px) et ordinateur, une par état (attente, réussite,
  panne : F-05), prises après le dernier changement visible. Les écrire dans le fichier de
  contexte. Sans captures, l'y écrire aussi : l'axe 7 en fera un point F-10.
- **Fichier de contexte.** Écrire `<scratchpad>/revue-<branche>-contexte.md` (le bloc commun
  ci-dessous, rempli) et donner son chemin absolu aux relecteurs au lieu de le recopier.

`<EXCLUSIONS>` = `. ':!pnpm-lock.yaml' ':!eslint-suppressions.json' ':!docs/regles/dette.json' ':!**/*.webp' ':!**/*.png' ':!**/*.jpg' ':!**/*.woff2' ':!**/*.mp3' ':!**/*.ogg'`.
Les registres de dette sont écrits par `pnpm dette`, et `pnpm regles` refuse toute hausse
(Machine). Un point se rattache au code qui crée l'écart, jamais au registre.

### Choix des axes

| Axe                           | Modèle | Lancé si le diff contient                                                           |
| ----------------------------- | ------ | ----------------------------------------------------------------------------------- |
| 1. Triche, serveur et données | opus   | `packages/server/`, `supabase/`, un ordre, ce qu'un joueur voit d'un autre, `sw.js` |
| 2. Performance et poids       | opus   | du code exécuté autre que tests, styles purs, documents                             |
| 3. Règles écrites             | opus   | toujours                                                                            |
| 4. Fonctionnement             | opus   | toujours                                                                            |
| 5. Fond                       | opus   | du code exécuté, une migration ou une dépendance                                    |
| 6. Migrations SQL             | opus   | un fichier sous `supabase/migrations/` ou `supabase/tests/`                         |
| 7. Interface et charte        | opus   | un `.tsx` ou `.css` de `packages/client/`, un texte de `packages/data/src/text*`    |
| 8. Équilibre et saison        | opus   | `packages/data/src/` (hors textes), `packages/bots/`, un seuil de test d'équilibre  |
| 9. `code-review`              | natif  | toujours                                                                            |

Diff utile de moins de 80 lignes dans un seul paquet : garder 3, 4, 5, 9 et, s'ils sont
déclenchés, 1, 6, 7 ou 8. Au-delà d'environ 1 500 lignes utiles, découper en lots cohérents
(`core` + `data` ; `server` + `supabase` ; `client` ; `bots` + `scripts`) et lancer chaque axe
une fois par lot où il est déclenché ; les axes 3, 5 et 9 ne se découpent pas (un doublon interne
ne se voit qu'en lisant tout).

Annoncer en une ligne les axes et les lots retenus, et pourquoi les autres sont écartés, puis
lancer.

## Passe 1 : relectures en parallèle

Lancer tous les relecteurs et le skill de l'axe 9 **dans un seul message**, puis attendre toutes
les fins. Chaque prompt commence par « Lis d'abord `<chemin du fichier de contexte>` et
applique-le », puis la consigne de lot éventuelle, puis la définition de l'axe.

Bloc commun (fichier de contexte) :

> Revue de la branche `<branche>` d'Origins 27 (jeu de stratégie persistant, navigateur, en
> ligne), commit `<sha>`, base `<base>`. Lis le diff avec `git diff <base>...<sha> -- <EXCLUSIONS>`
> et le code avec `git show <sha>:<fichier>` ou `git grep <motif> <sha>`, sans checkout. Lis tout le
> diff de ton périmètre, puis demande en une fois les fonctions englobantes de tous ses morceaux :
> un défaut dans une ligne non modifiée d'une fonction touchée est dans ta revue. Règles : le
> `CLAUDE.md` racine et celui de chaque paquet touché, lus au commit (`git show <sha>:<chemin>`),
> le livre `docs/regles/` et, pour ce qui se voit, la charte `docs/identite/charte.md` partie 13
> (toutes les règles G de la charte lue au commit). Les décisions du propriétaire sont citées mot
> pour mot dans les ADR : une règle qu'un ADR tranche avec sa citation ne fonde aucun point. Ce
> que dit l'auteur (commits) :
> <messages>. Contexte : <contexte libre>. Ce que dit l'auteur est une affirmation, pas un fait.
> **Exclusions** : `<EXCLUSIONS>`, aucun point ne s'y rattache.
> Ton axe est dans ton prompt ; ignore le reste. Chaque point a un scénario de défaillance
> concret (entrée ou état → résultat faux, triche, coût mesuré, règle enfreinte citée). Garde un
> point dont le mécanisme est réel même si le déclencheur est incertain, marqué `incertain`. Ni
> build, ni tests, ni édition. Fichiers temporaires : seulement dans
> `<scratchpad>/revue-<branche>/axe-<n>-<lot>/`.
> Rends un tableau JSON, sans limite, plus graves d'abord : `file`, `line`, `summary` (une
> phrase), `failure_scenario`, `severity`, `incertain`. Rien : `[]`, réponse attendue. Rends aussi
> les mineurs : chaque point avéré sera corrigé. N'en invente pas : une préférence sans règle
> citable ni existant à montrer n'est pas un point.
> Gravités : `bloquant` = triche possible, donnée de joueur perdue, dupliquée ou qui fuit, partie
> bloquée ou écran blanc, sauvegarde ou site resté ouvert cassé, hasard dans un combat, mécanique
> visible avant son déblocage, poids dépassé. `important` = régression probable, coût mesurable
> (rendu, poids, requête), règle du livre dont la violation a un effet. `mineur` = forme (nom,
> commentaire, libellé de test, mise en page), même interdite par une règle écrite.

Les axes :

1. **Triche, serveur et données.** Le serveur fait foi (B-01) : chaque ordre est vérifié par
   schéma et borné (B-02), l'heure du client ignorée, rejoué sans effet (B-05), atomique et
   verrouillé dans l'ordre fixe (B-06, B-29), avec sa limite de débit (B-08). Aucune règle de jeu
   hors de `core` (B-03, B-04). Accès refusé par défaut, fonctions de base fermées (B-09, B-10).
   Ce qu'un joueur voit d'un autre est une liste fermée (B-18) : rien de ce que l'espionnage doit
   révéler ne part avant lui. Données personnelles au minimum, jamais dans un journal (C-09,
   B-16). Aucun secret, clé au bon endroit (C-08, B-17). Le service worker et l'application
   installée (F-21). Un nouvel ordre se teste par le serveur, pas seulement en local.
2. **Performance et poids.** Plafond du premier chargement (F-15, `scripts/regles/budgets.json`) :
   estimer les Ko ajoutés et ce qui pourrait se charger à la demande. Calcul refait à chaque rendu,
   effet sans dépendances stables, fuite (F-16). Dessin PixiJS refait sans besoin. Requête dans
   une boucle, liste sans borne, table qui grossit sans fin, coût lié au nombre total de joueurs
   (B-12, B-13, B-14). Temps qui avance d'un bond à coût borné (B-22). Donner un ordre de grandeur,
   jamais « peut être lent ».
3. **Règles écrites.** Lire au commit le `CLAUDE.md` racine, ceux des paquets touchés,
   `docs/regles/README.md`, le cahier `communes.md`, le cahier du paquet (`backend.md` pour `core`,
   `data`, `server`, `bots`, `supabase` ; `interface.md` pour `client`), `docs/regles/pieges.md`, et
   la mémoire du propriétaire (fiches `feedback`). Une règle dont le contrôle est seulement
   « Machine » est vue par `pnpm check` : ne pas la remonter, sauf si le diff contourne son contrôle
   (C-02). Restent à l'axe 3, vérifiées à la main : une règle « Machine, à construire », et la part
   « Gardien » d'une règle mixte (les `as` de C-01, « l'ADR dit-il vrai ? » de C-02). Ne signaler
   une violation qu'en **citant le texte exact** de la règle et la ligne fautive, jamais
   « l'esprit ». Ajouter `rule` (le texte cité) et `rule_source` (`repo` avec le chemin, ou
   `memory`). Points fréquents : une idée par changement (C-13) ; un comportement sans test (C-10) ;
   un document qui décrit autre chose que le code, ADR compris (C-15) ; une nouveauté sans mesure
   d'usage (C-17) ; ce qui casse une partie sauvegardée ou un site resté ouvert (C-16, B-20) ; une
   dette qui monte ou un contrôle affaibli (C-02).
4. **Fonctionnement.** Lecture ligne à ligne : condition inversée, borne décalée, `undefined`
   atteignable, `await` manquant, zéro pris pour faux, erreur avalée (C-05), copier-coller sur la
   mauvaise variable, arrondi sur une ressource, jour de saison et fuseau. Comportement retiré :
   pour chaque ligne supprimée, nommer ce qu'elle garantissait et où c'est rétabli. Appelants :
   pour chaque signature, retour ou forme de sauvegarde changés, `git grep` les appelants (core,
   server, client, bots). Moteur pur et déterministe, aucun hasard dans l'issue d'un combat
   (B-19, B-25, ADR 0018). Une seule table de déblocage : une mécanique non débloquée n'existe
   pas à l'écran et ses ordres sont refusés (B-23, F-03). Sauvegarde : version relevée, migration
   testée depuis la précédente (B-20). Panne propre, jamais d'écran blanc ni de partie coincée
   (B-15, F-05). Ce que les commits prétendent : le diff le fait-il, les tests couvrent-ils le cas
   annoncé ?
5. **Fond : duplication, placement, rustine.** La question : ce code devrait-il exister, et ici ?
   Un point de fond n'a pas besoin de panne, mais d'une **preuve** et d'une **destination**, sinon
   il tombe. Inventaire d'abord : ce que la branche crée (fichiers, fonctions, types, constantes,
   tables, colonnes, textes, dépendances) et les gardes qu'elle ajoute :
   ```bash
   git diff -U0 <base>...<sha> -- '*.ts' '*.tsx' | grep -nE '^\+.*(\?\.|\?\?|\|\| \[\]|catch|=== [0-9]+\b)'
   ```
   Chaque élément reçoit une réponse, dans l'ordre du diff. **Duplication** : chercher l'existant
   au commit (`git grep`) par nom, synonyme, mêmes valeurs ; ordre de recherche : `packages/data`
   (une seule source pour chaque valeur), `packages/core`, puis les fichiers communs de
   `packages/client/src/game/` et `ui/`. **Placement** : une règle de jeu dans l'interface ou le
   serveur va dans `core` avec son test (F-01, B-03) ; une valeur de jeu va dans `data` ; un
   texte va dans les textes FR/EN (F-07) ; frontières entre paquets (C-06). **Rustine** : le
   correctif agit-il là où la mauvaise valeur naît, ou là où elle se voit ? Garde qui fait taire
   sans preuve que l'absence est légitime ; délai allongé face à une course ; test tordu pour
   passer (attendu changé sans raison, seuil baissé, test retiré : C-02). Ajouter `famille`,
   `preuve` (`fichier:ligne` au commit) et `destination`. Rendre à côté l'`inventaire`.
6. **Migrations SQL.** Une migration déjà sur `origin/main` ne se modifie jamais (B-11 :
   `git log origin/main -- <fichier>`) ; une migration nouvelle porte une date postérieure à
   toutes les autres, sans collision (B-11). Blocs `do $$ … $$;` intacts (piège des `$` mangés :
   `git grep -nE '^do \$$|^\$;$' <sha> -- supabase/` ne doit rien donner).
   Rejouable sur une base vide. Accès refusé par défaut, chaque règle d'accès testée dans
   `supabase/tests/` (B-09, B-10). Verrou ou réécriture d'une grosse table, index manquant.
   Cohérence avec `packages/server` (noms, types, nullabilité).
7. **Interface et charte.** Lire au commit la charte partie 13 (toutes les règles G de la charte lue
   au commit) et `interface.md`. Procéder élément par élément : chaque élément ajouté ou réécrit
   (bouton, fiche, légende, onglet, icône, pastille, état vide, attente) et le composant ou le style
   existant qui le couvre déjà. Jetons seulement (F-08), feuilles rangées sans redéfinition (F-09),
   une icône un seul sens (G-04), tailles permises (G-05), aucun halo (G-30), un refus dit le chemin
   (G-38), dans un rapport, une icône et son chiffre avec un « ? » qui ouvre une légende (G-60, si
   la charte au commit l'a), jamais une action derrière un seul geste caché ; l'appui long ne montre
   qu'un nom, hors des exceptions que G-19 nomme au commit (G-19), le camp jamais à la seule couleur
   (G-57). Accessible (F-11), fiches qui se ferment par Échap et gardent le focus (F-12).
   **Captures** : ouvrir avec Read chaque chemin écrit dans le fichier de contexte, et y vérifier
   les règles « Gardien » qui se voient. Captures absentes, incomplètes (téléphone 375 px et
   ordinateur, chaque état F-05) ou prises avant le dernier changement visible : point F-10. Un
   élément réinventé ou contourné est `important` d'office ; `bloquant` s'il casse l'accessibilité
   ou le comportement commun.
8. **Équilibre et saison.** Saison de 27 jours ; objectifs du propriétaire cités dans les ADR
   d'équilibre. Un seuil de test d'équilibre ne bouge pas sans une décision du propriétaire citée
   mot pour mot dans un ADR (ADR 0142 ; C-02 s'il est relâché pour passer). Les tests au bord
   passent par la médiane des mondes (`pnpm test:mondes`, ADR 0142). Ne jamais bloquer qui a les
   ressources. Les robots jouent comme des joueurs (B-26). Toute valeur nouvelle vient de `data`,
   vérifiée (B-24).
9. **code-review.** Pas de relecteur : appeler toi-même l'outil Skill, nom `code-review`,
   arguments `high <base>...<sha> --include-nits`. Jamais `--comment`, `--fix` ni `--post`.
   Reprendre chaque point au format des autres axes (`incertain` vrai s'il est donné plausible ou
   non vérifié). Skill indisponible ou en échec : le dire en une ligne, continuer.

## Passe 2 : tri, puis contre-vérification de chaque point

**Tri, par toi, sans relecteur :**

1. Même défaut, même endroit, même raison : un seul point, le scénario le plus concret, les axes
   notés.
2. Écarter ce qui se rattache aux exclusions.
3. Ne rien écarter pour sa gravité.
4. Regrouper ce qui touche la même fonction ou le même mécanisme : un seul correctif.

**Contre-vérification de tous les points, sans plafond**, par vagues de 10 relecteurs opus au
plus, enchaînées sans demander. `bloquant`, `important` et points de fond : un relecteur par point
(ou par groupe). `mineur` : un relecteur pour 5 points au plus, regroupés par dossier. Un relecteur
qui échoue : en relancer un neuf, deux fois au plus ; ensuite, le point entre dans la liste tel
quel, marqué `incertain`. Le point est transmis tel quel, sans ton avis :

> Branche `<branche>` d'Origins 27, commit `<sha>`, base `<base>`, sans checkout. Ni édition, ni
> build, ni tests. Lis d'abord `<chemin du fichier de contexte>` (ignore son format de sortie).
> Tu es l'avocat du diable d'un point de revue : établis s'il est avéré. Cherche ce qui
> l'invaliderait : garde-fou en amont (schéma, verrou, contrainte SQL, table de déblocage), comportement
> réel du code, décision du propriétaire citée dans un ADR, règle mal citée, état impossible. Lis
> la source réelle, appelants hors diff compris. Ne réfute pas pour « dépend de l'exécution » si
> l'état est réaliste (deux onglets, double toucher, réseau coupé, site resté ouvert pendant une
> mise en ligne). Signale à part un défaut voisin.
> **Motifs de rejet admis, et eux seuls** : `preuve fausse`, `impossible` (montre ce qui
> l'empêche), `déjà tranché` (cite l'ADR ou la règle), `préférence` (ni règle citable, ni existant,
> ni effet). « C'est mineur » ou « ça marche quand même » baissent la gravité, rien de plus.
> Point de fond : rejeté seulement si sa preuve est fausse, sa destination impossible, ou s'il est
> déjà tranché.
> Point : <file:line, summary, failure_scenario, severity, incertain, axes ; `rule` et
> `rule_source` pour l'axe 3 ; `famille`, `preuve`, `destination` pour l'axe 5>.
> Rends : `À REMONTER`, `À REFORMULER` ou `À RETIRER` (avec son motif), preuves `fichier:ligne`
> (3 à 6 lignes, une pour un mineur), gravité réévaluée. Sauf `À RETIRER` : `formulation` (une
> phrase), `correctif` (le plus petit qui règle la cause, après lecture des appelants ; s'il faut
> une refonte, le dire), `critere` (à constater par oui ou non), `ne_doit_pas_casser`
> (`fichier:ligne`, ou `rien`).

Un défaut voisin est contre-vérifié de la même façon, par un relecteur neuf, avant d'entrer dans la
liste. Un rejet dont le motif n'est pas admis ne compte pas.

## Passe 3 : récap

Rédiger en français, dans `<dossier d'état>/<branche>.md`, à partir des points `À REMONTER` et
`À REFORMULER` :

- une ligne de compte : « 2 bloquants, 5 importants, 3 de fond, 9 mineurs » ;
- sections **Bloquant**, **Important**, **Fond**, **Mineur** (sans section vide) ; rien de
  retenu : « Rien à corriger sur les axes <axes lancés> » ;
- un point par ligne, avec son identifiant (`T1-3`, qui ne change plus), le problème en une
  phrase, `fichier:ligne`, la règle, le correctif attendu (le plus petit) ; un point incertain
  s'écrit comme une question ;
- une règle venue de la mémoire s'énonce avec ses mots, sans chemin ;
- un point `bloquant` dont la règle n'est pas dans `docs/regles/pieges.md` est marqué « piège
  nouveau » (ADR 0133, décision 4) : celui qui coordonne l'ajoute à cette page.

**Gel.** La liste est fermée. Écrire l'état. Afficher le récap, puis les points retirés (une ligne
chacun, avec le motif), pour qu'on puisse contester un rejet.

**Dire au propriétaire**, en trois lignes de français simple : ce que fait la branche, si elle
peut sortir, ce qui reste à faire.

**Si rien n'est retenu**, la revue est close au premier passage : aller à la clôture.

**Correction.** L'auteur (ou un agent qui écrit du code) traite tous les points du tour, mineurs
compris, en un lot : lire tous les correctifs avant d'en écrire un ; le plus petit changement qui
règle la cause, sans rien ajouter que le point ne demande ; vérifier chaque `critere` et chaque
`ne_doit_pas_casser` ; puis `pnpm check` vert et un push.

## Passe 4 : vérification des correctifs (liste gelée)

Ce n'est pas une nouvelle revue. Une question : chaque point est-il réglé, sans rien casser ? La
liste ne grandit jamais, chaque point a deux essais : la boucle se termine toujours. Seul du code
que personne n'a relu ouvre un tour à part (Traitement, 3).

**Fichiers à relire** depuis l'ancien `<sha>` (ADR 0126, décision 2), après `git fetch` :

- base `origin/main` : `pnpm gardien depuis <ancien-sha>`, lancé dans un dossier dont le HEAD est
  `<sha>` (`git -C <dossier> rev-parse HEAD`). Il donne trois listes : `aRelire`, `croises` et
  `sortis` ;
- autre base : les mêmes listes par `git diff --name-only`. `aRelire` : les fichiers de
  `<base>...<sha>` absents de `<base>...<ancien-sha>`, ou présents dans `<ancien-sha> <sha>`.
  `croises` : les autres fichiers de `<base>...<sha>` que la base a changés entre
  `git merge-base <base> <ancien-sha>` et `git merge-base <base> <sha>`. `sortis` : les fichiers
  de `<base>...<ancien-sha>` absents de `<base>...<sha>`.

**Delta.** `git merge-base --is-ancestor <ancien-sha> <sha>` :

- vrai : delta = `git diff <ancien-sha> <sha> -- <EXCLUSIONS>`, limité aux fichiers de `aRelire`.
  Ce qu'une fusion de la base apporte tel quel est déjà relu (le comparer au diff à trois
  points) ; une résolution de conflit ne l'est pas, elle reste dans le delta ;
- faux (historique réécrit) : `git range-diff <base> <ancien-sha> <sha>`.

**Relecteurs.** Un relecteur opus « correctifs » pour 10 points au plus, regroupés par zone. Il en
faut au moins un, même sans point ouvert, dès que le delta, `croises` ou `sortis` n'est pas vide :
il reçoit aussi ces deux listes. Plus un relecteur par axe déclenché par les fichiers du delta
parmi 1, 6 et 7 (limité à ce que le delta ajoute ou réécrit). Jamais les axes 2, 3, 5, 8 ni 9 sur
les lignes d'un correctif : ce sont eux qui ramènent des points neufs sur du code déjà relu.

> Lis d'abord `<chemin du fichier de contexte>`. Tu ne relis pas la branche : tu vérifies un lot
> de corrections. Delta : `<commande>`. Hors du delta, lis seulement ce qu'il faut pour suivre un
> appelant. Points : <id, fichier:ligne, problème, correctif attendu, `critere`,
> `ne_doit_pas_casser`>. Fichiers croisés : <croises>. Fichiers sortis : <sortis>.
>
> 1. Pour chaque point, réponds à son `critere` : `corrigé` (cite la ligne) ou `non corrigé`. Un
>    autre correctif qui remplit le critère est `corrigé`.
> 2. Régressions : un défaut que les lignes **ajoutées, modifiées ou supprimées par le delta**
>    introduisent, avec `parent` (l'id du point dont le correctif l'a causé, ou `null`) et
>    `ligne_delta`. Pour chaque ligne supprimée, nomme ce qu'elle garantissait et où c'est
>    rétabli ; nulle part : c'est une régression. Hors périmètre : un défaut que le delta
>    n'introduit pas.
> 3. Fichiers croisés : la base les a changés pendant que la branche les touchait ; leurs effets
>    croisés cassent-ils quelque chose ? Fichiers sortis : ce qu'ils couvraient (un test, une
>    garde) l'est-il encore, et où ? Un défaut trouvé est une régression, marquée
>    `croise_ou_sorti` (le nom du fichier) ; sa `ligne_delta` peut être hors du delta.
> 4. Code sans parent : les lignes du delta qu'aucun point ne demande (`fichier:lignes`),
>    résolution de conflit comprise.
>
> Rends un JSON : `points` (id, statut, preuve), `regressions` et `sans_parent`. Aucune : `[]`.

**Traitement**, dans cet ordre :

1. Régression marquée `croise_ou_sorti` : jamais rejetée d'office. Elle est contre-vérifiée par
   un relecteur neuf, comme en passe 2. Avérée, elle rouvre son parent s'il en a un (comme au 2),
   sinon elle suit le chemin du code sans parent (comme au 3).
2. Régression avec parent : contre-vérifiée comme en passe 2 ; avérée, elle **rouvre son parent**
   (`essais` + 1, `critere` complété), elle ne crée pas de point.
3. Autre régression sans parent, ou ligne `sans_parent` : `ligne_delta` absente de la sortie de
   la commande du delta, la rejeter (constat mécanique, pas un jugement).
   Présente, c'est du code que personne n'a relu. Il bloque la clôture et repasse par les passes 1
   à 3, limitées à ces lignes, avec les axes que la table choisit pour leurs fichiers. Ses points
   forment un nouveau tour gelé (`T<n>-1`, `T<n>-2`…), suivi comme les autres.
4. Régression qui reproche ce qu'un tour précédent a demandé : le point qui l'a demandé passe
   `à arbitrer`, avec la régression en regard.
5. Désaccord de l'auteur sur un point avéré : le livre est inflexible, il n'y a pas de refus
   automatique. Le point passe `à arbitrer` et revient au propriétaire, avec les deux positions.

**Deux essais par point.** Un essai se compte quand un correctif tenté a échoué. Un point rouvert se
reprend depuis le code d'avant son correctif, autrement. Deuxième échec : `à arbitrer`, expliqué
au propriétaire en deux phrases (pourquoi les deux approches échouent, quelle décision manque).

**Arbitrage.** Pour chaque point `à arbitrer`, le propriétaire répond :

- « corriger » : le point redevient `ouvert` et gagne un essai de plus ;
- « garder » : le point devient `tranché`, avec sa réponse citée mot pour mot dans l'état
  (`arbitrage`). Si cela écarte une règle du livre, il faut aussi un ADR qui la cite (C-02) : le
  point devient `tranché` quand cet ADR est dans la branche. Un point `tranché` permet la
  clôture ; sans ADR à écrire, elle se fait au même `<sha>`, sans commit.

**Fin du tour.** Le récap commence par le compte (« 12 corrigés, 1 rouvert, 1 à arbitrer ») et
ne reliste que les points ouverts ou à arbitrer. Des points ouverts : nouveau lot, puis nouvelle
vérification limitée à eux. Tous les points `corrigé` ou `tranché`, et aucun code sans parent en
attente : clôture.

## Clôture

Elle se fait avec l'accord de la session qui tient le dossier de la branche (règle 4 du poste).

- **La tête est celle qui a été relue.** `git -C <dossier> rev-parse HEAD` donne le `<sha>` final,
  et `git -C <dossier> status --porcelain` ne donne rien. Exception : HEAD est un commit de
  verdict (titre `chore(gardien): bon à sortir`) dont le parent est `<sha>` et dont l'arbre est
  celui de `<sha>` (`git -C <dossier> rev-parse HEAD~1` et `HEAD^{tree}`). Le verdict est déjà
  inscrit : ne pas relancer `bon` ; pousser ou fusionner, puis, une fois le push réussi, écrire
  `clos` (« Vers `main` », fin).
  Sinon, ne rien inscrire : passe 4 sur l'écart.
- **La base est à jour.** `git merge-base --is-ancestor <base> <sha>`. Faux : l'auteur met la
  branche à jour par une fusion, puis passe 4 sur cette fusion ; si `aRelire`, `croises` et
  `sortis` sont vides, clore au nouveau `<sha>` sans relecteur. Un verdict déjà inscrit avant que
  la base avance se garde par `pnpm gardien reporte <verdict>` si les fichiers sont identiques
  (ADR 0119).
- **Vers `main`** : depuis le dossier de la branche, `pnpm gardien bon "Revue close (/revue, tour <n>) : <ce que fait le changement, en une phrase>."`.
  La commande relance tous les contrôles et inscrit le verdict exigé par le verrou (C-14). Elle
  refuse si HEAD bouge pendant les contrôles. Si elle échoue, la revue n'est pas close : le dire,
  avec la sortie, sans écrire `clos`. Après son succès, `git -C <dossier> rev-parse HEAD~1` doit
  donner `<sha>` ; sinon, ne rien pousser et le dire. Puis pousser la branche ou la fusionner sur
  `main` par avance rapide ou commit de fusion, jamais en écrasant les commits. Une fois le push
  réussi, écrire le statut `clos` dans l'état, avec le `<sha>` final. Push refusé : le dire, avec
  la sortie, sans écrire `clos`.
- **Vers une branche d'intégration** (`refonte-v3`…) : rien à inscrire ; l'entrée se fait par
  avance rapide, après `git merge-base --is-ancestor <base> <sha>`. Écrire `clos` une fois
  l'entrée faite.
- **Un commit ajouté après la clôture.** Le commit de verdict (même arbre que le `<sha>` clos) ne
  rouvre rien : réafficher le récap. Tout autre commit rouvre la revue : ses lignes sont du code
  sans parent (passe 4, Traitement, 3).

## État

`<dossier d'état>/<branche>.json`, écrit à la fin de chaque passe 3 et de chaque passe 4, et à la
clôture :

```json
{
  "branche": "refonte-v3-icones",
  "base": "origin/refonte-v3",
  "statut": "ouvert | à arbitrer | clos",
  "tours": [
    {
      "tour": 1,
      "sha": "<commit relu>",
      "axes": [1, 3, 4, 5, 7, 9],
      "points": [
        {
          "id": "T1-1",
          "file": "…",
          "line": 42,
          "severity": "bloquant | important | mineur",
          "famille": "duplication | placement | rustine | null",
          "rule": "C-13",
          "summary": "…",
          "correctif": "…",
          "critere": "…",
          "ne_doit_pas_casser": "…",
          "essais": 0,
          "statut": "ouvert | corrigé | à arbitrer | tranché",
          "arbitrage": "la réponse du propriétaire, mot pour mot, ou null"
        }
      ],
      "ecartes": [
        {
          "file": "…",
          "summary": "…",
          "motif": "preuve fausse | impossible | déjà tranché | préférence"
        }
      ]
    }
  ]
}
```

À chaque passe 4 : mettre à jour `statut`, `essais`, `critere` et `arbitrage` des points en place,
et ajouter un tour avec son `sha` et `points` vide (ou les points du nouveau tour gelé). Tout point
qui n'est ni `corrigé` ni `tranché` empêche la clôture, mineurs compris.
