---
name: revue
description: Revue d'une branche d'Origins 27 avant qu'elle rejoigne main ou une branche d'intégration (refonte-v3…). Remplace le gardien chef-de-projet (ADR 0148). Relecteurs en parallèle, un angle chacun, choisis selon le diff, plus le skill natif code-review ; tri, contre-vérification de chaque point par un relecteur neuf, récap ; ensuite, on ne revérifie que ce qui a planté, et tout si ça bloque (ADR 0154). À lancer quand une branche est prête à sortir, ou quand ses corrections sont poussées.
argument-hint: <branche> [base] [contexte libre]
---

# /revue : relecture par angles, tout vérifié, puis seulement ce qui plante

Arguments : `$ARGUMENTS`

## Mode atelier : une seule relecture, ou aucune

Lire d'abord `docs/regles/mode.json` sur la branche. S'il dit `atelier` (ADR 0276), **cette section
remplace toute la suite du fichier**, qui ne vaut qu'en mode `lance` (valeur absente ou illisible :
`lance`).

1. Depuis le dossier de la branche ou du lot : `pnpm gardien sensible`. « Non » : le dire, s'arrêter là.
2. « Oui » : lancer **un seul** `relecteur`, une fois, sur les fichiers listés et avec la commande
   `git diff` affichée. Il lit `docs/regles/essentiel.md` et ne rend que le **bloquant** et
   l'**important** : partie perdue, triche, fuite, panne, écran cassé. Ni style, ni rangement, ni mineur.
3. Pas de contre-vérification, pas de second tour, pas de fichier d'état. L'auteur corrige ce qui est
   juste, avec un test. Un point contesté va au propriétaire, en une phrase.
4. `pnpm gardien bon "Relu une fois : <quoi>, <points corrigés>."`, puis pousser. La CI joue les tests.

Une relecture suffit pour tout un lot : la faire sur `prochaine-version`, pas branche par branche.

## Mode lance : la suite du fichier

- 1er : la branche à relire (poussée sur `origin`). Obligatoire, sinon demander.
- 2e, facultatif : sa base. Par défaut `origin/main` ; `origin/refonte-v3` pour une branche
  `refonte-v3-*` ; `origin/prochaine-version` pour une branche qui en est partie (tout changement du
  jeu, C-13). En cas de doute, la base est celle dont la branche est partie
  (`git merge-base`).
- Reste : contexte libre (décision du propriétaire, point à creuser), transmis tel quel à tous les
  relecteurs.

**Le livre de règles reste inflexible** (`docs/regles/`, charte partie 13). Cette revue change la
façon de le faire respecter, pas les règles. La gravité sert à ordonner, jamais à écarter ; c'est la
**portée** d'un point qui dit quand il se corrige.

**La portée d'un point (ADR 0206, 0213).** Chaque point avéré en a une :

- `avant` : se corrige avant la sortie. Tout point `bloquant` ou `important`, et tout ce qui suit,
  même `mineur` :
  - ce qu'un joueur voit, lit, entend, touche ou subit, lecteur d'écran et clavier compris ;
  - le résultat d'une règle de jeu, une sauvegarde, le serveur, la base, la sécurité, les données
    personnelles, un coût mesurable ;
  - un comportement ajouté ou modifié qu'aucun essai ne tient (C-10) ;
  - une consigne ou une décision fausse qu'un agent suivrait (`CLAUDE.md`, `.claude/`,
    `docs/regles/`, la charte, la décision ou l'état d'un ADR, `docs/CONCEPT.md`, `docs/specs/`,
    `docs/plans/`).
- `rangement` : le reste, qui ne change rien pour personne hors du code : code en double, nom, place
  d'un fichier, forme d'un essai, commentaire en dette, détail d'un document qui ne trompe personne. Il est noté
  `reporté`, ne bloque pas la clôture et se corrige plus tard, par lots.

En cas de doute : `avant`. Ce que la machine contrôle (`pnpm check`, CI) n'est jamais reporté.

**On ne revérifie que ce qui a planté** (le propriétaire, 22/12/2026, ADR 0154). La recherche
large se fait une fois, sur toute la branche (passes 1 à 3), sans plafond : un point tu
ressortirait plus tard. Ce qu'elle a validé n'est plus relu : le code relu, chaque point
`corrigé`, `tranché` ou `reporté`. Ensuite (passe 4), seuls les points encore ouverts sont revérifiés,
chacun contre son critère ; du code que personne n'a relu passe une fois par les passes 1 à 3.
Si ça bloque (section « Blocage »), on refait toute la revue.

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
machine est partagée et `pnpm gardien bon` relance `pnpm check` à la clôture ; la construction, le
poids, la base, les mondes et le format des commits ne tournent que dans la CI. Jamais de checkout : les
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
  - un blocage constaté ou signalé par la session qui lance la revue, sauf s'il est déjà le
    `blocage` du dernier tour au même `<sha>` : section « Blocage » ;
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
> (toutes les règles G de la charte lue au commit) et l'annexe de ce qui change, nommée en tête de la
> charte (ADR 0212). Les décisions du propriétaire sont citées mot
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
> les mineurs : la contre-vérification dira lesquels se corrigent avant la sortie. N'en invente pas : une préférence sans règle
> citable ni existant à montrer n'est pas un point.
> Gravités : `bloquant` = triche possible, donnée de joueur perdue, dupliquée ou qui fuit, partie
> bloquée ou écran blanc, sauvegarde ou site resté ouvert cassé, hasard dans un combat, mécanique
> visible avant son déblocage, poids dépassé. `important` = régression probable, coût mesurable
> (rendu, poids, requête), règle du livre dont la violation a un effet. `mineur` = forme (nom,
> libellé de test, mise en page, commentaire en dette devenu faux, à retirer), même interdite
> par une règle écrite. Ne demande jamais d'ajouter un commentaire : le code n'en porte aucun
> (C-04, ADR 0158), un pourquoi qui manque va dans l'ADR ou la spécification.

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
   au commit), l'annexe de l'écran ou du dessin touché (`charte-ecrans.md`, `charte-dessin.md`,
   `charte-mouvement-son.md`, ADR 0212) et `interface.md`. Procéder élément par élément : chaque élément ajouté ou réécrit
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
5. Comparer aux points `reporté` de tous les états (« La liste du rangement »), par défaut et par
   fonction, pas par numéro de ligne. Un défaut déjà `reporté` garde son point d'origine : ni
   contre-vérifié, ni gelé à nouveau. Sauf si le nouveau scénario peut le faire passer en `avant` :
   il est contre-vérifié ; retenu `avant`, il entre dans le tour, et le point d'origine passe à
   `corrigé` en même temps que lui.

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
> (3 à 6 lignes, une pour un mineur), gravité réévaluée, `portee` : `avant` ou `rangement`, selon
> la définition « La portée d'un point » de `.claude/skills/revue/SKILL.md` lue sur
> `main` (`git show origin/main:.claude/skills/revue/SKILL.md`), avec sa raison en quelques mots ; en
> cas de doute, `avant`. Sauf `À RETIRER` : `formulation` (une
> phrase), `correctif` (le plus petit qui règle la cause, après lecture des appelants ; s'il faut
> une refonte, le dire), `critere` (à constater par oui ou non ; pour un comportement corrigé
> ou modifié, hors documents et forme, il inclut : le test qui échoue sans ce correctif existe,
> nommé, C-10), `ne_doit_pas_casser` (`fichier:ligne`, ou `rien`).

Un défaut voisin est contre-vérifié de la même façon, par un relecteur neuf, avant d'entrer dans la
liste. Un rejet dont le motif n'est pas admis ne compte pas.

## Passe 3 : récap

Rédiger en français, dans `<dossier d'état>/<branche>.md`, à partir des points `À REMONTER` et
`À REFORMULER` :

- une ligne de compte : « 2 bloquants, 5 importants, 3 de fond, 9 mineurs » ;
- sections **Bloquant**, **Important**, **Fond**, **Mineur** pour les points de portée `avant`, puis
  **Rangement, plus tard** pour les autres (sans section vide) ; rien de
  retenu : « Rien à corriger sur les axes <axes lancés> » ;
- un point par ligne, avec son identifiant (`T1-3`, qui ne change plus), le problème en une
  phrase, `fichier:ligne`, la règle, le correctif attendu (le plus petit) ; un point incertain
  s'écrit comme une question ;
- une règle venue de la mémoire s'énonce avec ses mots, sans chemin ;
- un point `bloquant` dont la règle n'est pas dans `docs/regles/pieges.md` est marqué « piège
  nouveau » (ADR 0133, décision 4) : celui qui coordonne l'ajoute à cette page.

**Gel.** La liste est fermée. Un point de portée `rangement` reçoit le statut `reporté`, les autres
`ouvert`. Écrire l'état. Afficher le récap, puis les points retirés (une ligne
chacun, avec le motif), pour qu'on puisse contester un rejet ou un report.

**Dire au propriétaire**, en trois lignes de français simple : ce que fait la branche, si elle
peut sortir, ce qui reste à faire.

**Si aucun point n'est `ouvert`**, la revue est close au premier passage : aller à la clôture.

**Correction.** L'auteur (ou un agent qui écrit du code) traite tous les points `ouvert` du tour,
mineurs compris, en un lot, sans toucher aux points `reporté` : lire tous les correctifs avant d'en écrire un ; le plus petit changement qui
règle la cause, sans rien ajouter que le point ne demande ; vérifier chaque `critere` et chaque
`ne_doit_pas_casser` ; puis `pnpm check` vert et un push. Chaque commit cite dans son message les
points qu'il règle (`T1-3`) : un commit qui ne cite aucun point ouvert est du code neuf.

## Passe 4 : revérifier ce qui a planté

Ce n'est pas une nouvelle revue. Un point `corrigé`, `tranché` ou `reporté` n'est plus jamais relu. Pour
chaque point encore ouvert, deux questions : son `critere` est-il rempli ? son
`ne_doit_pas_casser` tient-il ? On ne cherche pas de régression dans un correctif, et aucun tour
ne s'ouvre sur des lignes voisines déjà validées. Seul l'axe 1 relit des correctifs (« Triche »).

**Ce qui est arrivé** depuis l'ancien `<sha>`, après `git fetch` (constat mécanique, pas une
relecture) :

```bash
git log --no-merges --format='%h %s%n%b' <ancien-sha>..<sha> --not <base>   # commits, points cités
git log --merges --format=%h <ancien-sha>..<sha> --not <base>                # fusions
git merge-base --is-ancestor <fusion>^2 <base>                              # vrai : fusion de la base
git show --remerge-diff <fusion>                                            # rien : sans conflit
```

- un commit qui cite un point ouvert : le correctif de ce point ;
- **code neuf**, que personne n'a relu : un commit qui ne cite aucun point ouvert ; un morceau
  d'un correctif qui ne sert aucun des points qu'il cite (relevé par le vérificateur) ; ce que
  `git show --remerge-diff <fusion>` affiche, ligne `remerge CONFLICT` comprise ;
- une fusion de la base qui n'affiche rien : rien à relire, chaque côté est validé. Une fusion
  d'une autre branche amène ses commits dans la première liste ;
- historique réécrit (`git merge-base --is-ancestor <ancien-sha> <sha>` faux) :
  `git range-diff <base> <ancien-sha> <sha>` ; un commit nouveau ou changé suit la même règle.

**Vérificateurs.** Un relecteur opus pour 10 points ouverts au plus, regroupés par zone. Aucun
sans point ouvert.

> Lis d'abord `<chemin du fichier de contexte>`. Tu ne relis pas la branche : tu vérifies des
> correctifs au commit `<sha>`. Points : <id, fichier:ligne, problème, correctif attendu,
> `critere`, `ne_doit_pas_casser`, commits qui le citent (`git show <commit>`)>. Lis seulement ce
> qu'il faut pour répondre. Pour chaque point :
>
> 1. `critere` : `rempli` ou `non rempli`, ligne citée. Un autre correctif qui le remplit compte.
> 2. `ne_doit_pas_casser` : `tient` ou `cassé`, ligne citée et ce qui casse.
>
> Puis, sans juger : `hors_points`, les morceaux de ces commits (`fichier:lignes`) qui ne servent
> aucun des points qu'ils citent. Ne signale rien d'autre : ni défaut voisin, ni régression.
> Rends un JSON : `points` (id, critere, ne_doit_pas_casser, preuve) et `hors_points`.

**Triche** (la seule exception, ADR 0154). Un correctif qui touche ce qui déclenche l'axe 1 dans
la table (`packages/server/`, `supabase/`, un ordre, ce qu'un joueur voit d'un autre, `sw.js`) :
un relecteur de l'axe 1 relit les lignes de ce correctif (`git show <commit>`), et seulement
elles, jamais les lignes voisines déjà validées. Son prompt : le fichier de contexte, la
définition de l'axe 1, ces commits et les points qu'ils citent (id, `fichier:ligne`).

**Traitement :**

1. Défaut de l'axe 1 : contre-vérifié par un relecteur neuf, comme en passe 2. Avéré, il rouvre
   le point dont il touche les lignes, ou, en cas de doute, chaque point que le commit cite
   (`essais` + 1, `critere` complété) ; il ne crée pas de point.
2. `non rempli` ou `cassé` : le point a planté. Il est rouvert (`essais` + 1, `critere` complété
   de ce qui a échoué) ; il ne crée pas de point.
3. `rempli` et `tient`, sans défaut avéré de l'axe 1 (1) : `corrigé`, pour toujours.
4. Code neuf : il bloque la clôture et passe par les passes 1 à 3, limitées à ses lignes, avec
   les axes que la table choisit pour ses fichiers. Ses points forment un nouveau tour gelé
   (`T<n>-1`, `T<n>-2`…), suivi comme les autres.
5. Un point neuf qui reproche ce qu'un point précédent a demandé : le point précédent passe
   `à arbitrer`, avec le neuf en regard.
6. Désaccord de l'auteur sur un point avéré : le livre est inflexible, il n'y a pas de refus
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

Un point `reporté` que le propriétaire veut voir corrigé avant la sortie passe à `ouvert`, `portee`
`avant`, `essais` inchangé, sa réponse citée dans `arbitrage`. Lui seul en décide, jamais l'auteur.

**Fin du tour.** Le récap commence par le compte (« 12 corrigés, 1 rouvert, 1 à arbitrer ») et
ne reliste que les points ouverts ou à arbitrer. Des points ouverts : nouveau lot, puis nouvelle
vérification limitée à eux. Tous les points `corrigé`, `tranché` ou `reporté`, et aucun code neuf en
attente : clôture.

## Blocage : on refait toute la revue

« Sauf si ça bloque alors on re check tout » (ADR 0154). Ça bloque quand un contrôle échoue sur
un commit déjà soumis à la revue, ou sur ce qu'elle a laissé sortir :

- `pnpm check` rouge ;
- un push refusé par le crochet sur un contrôle ;
- un travail de la CI rouge, sur la PR ou sur `main` ;
- `pnpm gardien bon` qui échoue sur un contrôle, ou parce que les contrôles ont modifié des
  fichiers ;
- une panne en ligne après la mise en ligne.

Un refus qui ne vient pas d'un contrôle ne bloque pas : le verrou qui refuse un push sans
verdict ; le travail de CI « Verdict du gardien », rouge sur une PR tant qu'elle n'a pas de
verdict ; `pnpm gardien bon` qui refuse parce que HEAD a bougé, que la base a avancé ou que le
dépôt est injoignable. Ne bloquent pas non plus : le `pnpm check` rouge de l'auteur avant de
pousser ses correctifs, et le push que le crochet lui refuse pour cela ; un échec qui passe à la
relance sans rien changer (machine saturée), noté dans l'état (`relances`).

**Ce qu'on relit**, passes 1 à 3, comme un premier passage :

- branche pas encore fusionnée : toute la branche, au `<sha>` courant ;
- branche close : sur `<Base-relue>...<sha clos>`, lus dans son commit de verdict
  (`git show -s <verdict>` donne `Base-relue` ; le `<sha clos>` est `<verdict>^`) ;
- CI rouge sur `main` : chaque branche dont le verdict est arrivé depuis le dernier passage vert.
  Les runs « CI » de main (API publique, `actions/runs?branch=main&event=push`) donnent les deux
  bornes : `<après>`, le `head_sha` du run rouge ; `<avant>`, celui du dernier run vert avant
  lui. Puis `git log --format='%h %s' --grep='^chore(gardien): bon à sortir' <avant>..<après>` ;
  s'il ne donne rien (documents seuls), le dernier verdict avant le push :
  `git log -1 --format='%h %s' --grep='^chore(gardien): bon à sortir' <après>` ;
- panne en ligne : la branche qui l'a causée (ADR 0154, question 6) ; si on ne sait pas
  laquelle, chaque branche close mise en ligne depuis le dernier état sain. Ses points vont à la branche qui corrige,
  relue à son tour.

Le fait constaté devient un point `bloquant` du nouveau tour : la sortie du contrôle, écrite
aussi dans le contexte des relecteurs ; `critere` « le contrôle passe au `<sha>` corrigé » ;
`ne_doit_pas_casser` « rien ». Les points `tranché` le restent : leurs arbitrages, cités mot pour
mot, vont dans le contexte libre. Les points `reporté` le restent aussi, sauf si le tri (passe 2, 5)
en fait passer un en `avant`. Le fait va aussi dans l'état (`blocage`).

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
  branche à jour par une fusion de la base (`git merge-base --is-ancestor <fusion>^2 <base>`).
  Si `git show --remerge-diff <fusion>` n'affiche rien, clore au nouveau `<sha>` sans relecteur ;
  sinon, ce qu'il affiche est du code neuf (passe 4). Un verdict déjà inscrit avant que la base
  avance se garde par `pnpm gardien reporte <verdict>` si les fichiers sont identiques
  (ADR 0119).
- **Vers `main`** : depuis le dossier de la branche, `pnpm gardien bon "Revue close (/revue, tour <n>) : <ce que fait le changement, en une phrase>."`.
  La commande relance `pnpm check` (pas ce que seule la CI lance) et inscrit le verdict exigé par
  le verrou (C-14). Elle refuse si HEAD bouge pendant les contrôles. Si elle échoue, la revue n'est pas close : le dire,
  avec la sortie, sans écrire `clos` ; un contrôle qui échoue est un blocage. Après son succès,
  `git -C <dossier> rev-parse HEAD~1` doit donner `<sha>` ; sinon, ne rien pousser et le dire.
  Avant de pousser, suivre la règle « Mettre en ligne » du `CLAUDE.md` racine (l'accord du
  propriétaire au-delà de 200 joueurs actifs).
  Puis pousser la branche ou la fusionner sur `main` par avance rapide ou commit de fusion,
  jamais en écrasant les commits. Push refusé : le dire, avec la sortie, sans écrire `clos` ;
  refusé sur un contrôle, c'est un blocage. Push réussi : attendre la CI « CI » du commit en tête de `main`
  (API publique, `repos/ShakeItOut-teach/origins-27/actions/runs?head_sha=<commit>` : `status`,
  `conclusion`). `success` : écrire `clos` dans l'état, avec le `<sha>` final, et rappeler au
  propriétaire, dans le compte rendu, de regarder « Actifs sur 7 jours » à l'écran du gardien. Rouge :
  « Blocage ».
- **Vers une branche d'intégration** (`refonte-v3`…) : rien à inscrire ; l'entrée se fait par
  avance rapide, après `git merge-base --is-ancestor <base> <sha>`. Écrire `clos` une fois
  l'entrée faite.
- **Un commit ajouté après la clôture.** Le commit de verdict (même arbre que le `<sha>` clos) ne
  rouvre rien : réafficher le récap. Tout autre commit rouvre la revue : c'est du code neuf
  (passe 4, Traitement, 4).

## La liste du rangement

La liste est l'ensemble des points `reporté` de tous les états. Depuis le dossier d'état :

```bash
node -e 'const fs=require("fs");let n=0;for(const f of fs.readdirSync(".").filter(f=>f.endsWith(".json"))){const e=JSON.parse(fs.readFileSync(f,"utf8"));for(const t of e.tours||[])for(const p of t.points||[])if(p.statut==="reporté"){n++;console.log(f.slice(0,-5),p.id,p.file+(p.line?":"+p.line:""),p.summary)}}console.log(n+" à ranger")'
```

- À chaque clôture, une fois `clos` écrit, lancer la commande et dire combien de points la liste
  compte.
- **Seuil : 100.** Atteint, le prochain chantier proposé au propriétaire est un lot de rangement :
  une branche courte, relue comme les autres. Un point réglé ainsi, ou disparu avec son code, passe
  à `corrigé` dans son état d'origine.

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
      "blocage": "le fait constaté (section « Blocage »), ou null",
      "relances": ["le contrôle qui a échoué puis passé à la relance, sans rien changer"],
      "points": [
        {
          "id": "T1-1",
          "file": "…",
          "line": 42,
          "severity": "bloquant | important | mineur",
          "portee": "avant | rangement",
          "famille": "duplication | placement | rustine | null",
          "rule": "C-13",
          "summary": "…",
          "correctif": "…",
          "critere": "…",
          "ne_doit_pas_casser": "…",
          "essais": 0,
          "statut": "ouvert | corrigé | à arbitrer | tranché | reporté",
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
qui n'est ni `corrigé`, ni `tranché`, ni `reporté` empêche la clôture, mineurs compris.
