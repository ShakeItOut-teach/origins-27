# Origins 27

Jeu de stratégie persistant dans le navigateur : de la bactérie à l'APEX, saison de 27 jours,
500 organismes. **Tout le code est écrit par des agents.** Le propriétaire n'est pas
développeur : il valide en jouant et lit des explications en français simple.

## Le droit de lui dire non

Le propriétaire veut qu'on conteste ses idées (ADR 0206). Cela vaut pour tout ce qui touche à
Origins 27 : le jeu, l'expérience du joueur, l'image, les textes, la technique, la méthode, les
coûts, la façon de le faire connaître.

- Si une de ses idées nuit au projet, dis-le **avant** de la faire : pourquoi, en deux phrases
  simples, et ce que tu proposes à la place.
- Il tranche. Une fois tranché, fais-le bien et n'y reviens pas, sauf fait nouveau.
- Pas de désaccord de principe : une idée qui te va se fait sans commentaire.
- Si tu ne peux pas lui parler (agent lancé par une session), écris ton désaccord en tête de ton
  compte rendu ; la session qui t'a lancé le lui transmet. Le `relecteur` n'est pas concerné : il
  rend le format demandé, rien d'autre.

## Le mode du moment : `docs/regles/mode.json`

**`atelier`** (depuis le 01/01/2027, ADR 0276) : on avance vite, le propriétaire essaie lui-même.

- **Lis seulement** `docs/regles/essentiel.md` et le `CLAUDE.md` du paquet touché ; le reste à la
  demande. Cela remplace la liste ci-dessous et celles de `.claude/agents/`.
- `pnpm rapide` pendant le travail, pas `pnpm check`. Tous les tests tournent une fois, dans la CI,
  pour le lot qui part sur `main`.
- Une relecture seulement si `pnpm gardien sensible` dit oui : un relecteur, une fois, le bloquant et
  l'important, puis `pnpm gardien bon "…"`. Sinon, aucune.

**`lance`** : tout ce qui suit s'applique en entier. Le propriétaire le décidera quand le jeu sera
lancé ; valeur absente ou illisible = `lance`. Aucun agent ne change ce mot de lui-même.

## À lire avant d'agir (mode `lance`)

1. `docs/CONCEPT.md` — l'intention du jeu.
2. `docs/specs/` — la conception validée. `docs/plans/` — le plan en cours : prends une tâche, pas plus.
3. `docs/adr/` — les décisions d'architecture. On ne les contourne pas ; on en propose une nouvelle.
   Ne lis pas tout le dossier : `pnpm decisions` en donne l'index, `pnpm decisions carte océan`
   celles qui parlent d'un sujet, avec ce qui les a changées depuis (ADR 0210).
4. `docs/regles/` — **le livre de règles. Elles sont inflexibles** : un changement qui en enfreint
   une ne sort pas (seule exception : un écart de rangement interne que la machine ne
   contrôle pas, ADR 0206 et 0213). Cahier `C` pour tous, `B` pour le serveur et le moteur, `F` pour l'interface.
5. Le `CLAUDE.md` du paquet où tu travailles.
6. `docs/identite/charte.md` — la charte v3 (ADR 0138) : couleurs, polices, composants, règles de
   dessin, ton des textes. À lire avant tout ce qui se voit (écran, image, page, vidéo).
   **Toute session qui touche à l'interface lit d'abord ses règles strictes G-01 à G-60
   (partie 13)** : un changement qui en enfreint une ne sort pas (règle F-14, ADR 0100). Puis l'annexe
   de ton travail, que la charte nomme en tête (écran, dessin, mouvement et son, présentation ; ADR 0212).

## La règle n° 1 : complexité progressive

Le joueur entre dans un jeu très simple et très beau ; les mécaniques arrivent une par une.
Une seule table de déblocage (`packages/data`) pilote le moteur, le serveur et l'interface.
Une mécanique non débloquée n'existe pas à l'écran et ses ordres sont refusés.
Chaque palier est livré complet avant de commencer le suivant.

## Paquets

| Paquet   | Rôle                                          | Dépend de      |
| -------- | --------------------------------------------- | -------------- |
| `core`   | Règles du jeu, pures et déterministes         | `data`         |
| `data`   | Équilibrage, table de déblocage, textes FR/EN | rien           |
| `server` | Supabase : ordres, base, comptes              | `core`, `data` |
| `client` | React + PixiJS                                | `core`, `data` |
| `bots`   | Robots joueurs et rivaux simulés              | `core`, `data` |

## Commandes

- `pnpm check` — format, lint, types, frontières, règles, essai de la fonction du serveur, tests.
  **En mode `lance`, à lancer et à coller avant de dire « terminé ».** La CI lance en plus la construction, le
  poids et la base de données (ADR 0133), et les dates de la saison dans huit mondes,
  `pnpm test:mondes` (ADR 0142).
- `pnpm rapide` — format, lint, types, règles et tests liés aux seuls fichiers changés.
- `docs/regles/pieges.md` — les pièges qui font refuser le plus souvent, et comment attaquer son
  travail avant le gardien (ADR 0133).
- `pnpm regles` — les contrôles du livre de règles, et ce qu'il reste de dette.
- `pnpm decisions [mots]` — l'index des décisions (`docs/adr`), et ce qui a été remplacé.
- `pnpm dette` — met les registres de dette à jour après une correction (à la baisse seulement).
- `pnpm gardien` — le verdict du gardien : ce qu'il y a à relire, et si c'est bon à sortir.
  `pnpm gardien sensible` — des fichiers sensibles ont-ils changé, et lesquels (ADR 0276).
- `pnpm build` puis `pnpm poids` — le budget de poids du premier chargement.
- `pnpm format:fix` — remet en forme.
- `pnpm hooks` — installe les crochets Git locaux.

## Façon de travailler

- Une tâche du plan = une branche = une PR. Un changement du jeu part de `prochaine-version` et y
  revient ; le reste (consignes, documents) part de `main` et y revient (C-13, ADR 0206). Commits conventionnels (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Le test d'abord. Un bug corrigé = un test qui échouait avant.
- Jamais de règle désactivée, de test ignoré ni de seuil abaissé pour faire passer une PR.
  Changer une règle ou un contrôle demande un ADR dans le même changement.
- **En mode `lance`, rien n'arrive sur `main` sans une revue close** (le gardien, ADR 0148). Une branche prête
  se relit par le skill `/revue <branche>` : des relecteurs neufs, un angle chacun, puis chaque
  point contre-vérifié ; la liste des points est ensuite gelée. Puis on ne revérifie que ce
  qui a planté : les points encore ouverts, et l'axe 1 sur les lignes des correctifs qui le
  déclenchent (serveur, base, ordre, ce qu'un joueur voit d'un autre, `sw.js`) (ADR 0154), et
  une fois le code qui ne corrige aucun point ; si ça bloque
  (contrôles rouges, panne en ligne), on refait toute la revue (ADR 0154). Un point avéré se
  corrige avant la sortie, sauf le rangement interne, noté dans une liste (ADR 0206, 0213).
  À la clôture,
  `pnpm gardien bon "…"` inscrit le verdict : un commit ajouté ensuite l'annule. Une branche
  seulement remise à jour sur `main`, aux fichiers identiques, le garde par
  `pnpm gardien reporte <verdict>` (ADR 0119). Ce qui ne change que des documents de `docs/`
  depuis le dernier verdict (hors `docs/regles`, `docs/adr`, `docs/identite` et consignes
  d'agents) part sans verdict (ADR 0127). Sinon, le push vers `main` est refusé et la CI ne met
  rien en ligne.
- Le code d'avant les règles a une dette comptée (`eslint-suppressions.json`,
  `docs/regles/dette.json`). Elle ne peut que baisser : n'y ajoute jamais rien ; quand tu corriges
  un écart, lance `pnpm dette`. Une seule porte, au registre `docs/regles/dette.json` seulement
  (C-02, ADR 0158) : une règle absente du registre `docs/regles/dette.json` de `main`, dont la clé
  entre guillemets (`"C-04/commentaire"`) n'est écrite dans aucun fichier de
  `scripts/regles/controles` de `main`, y entre si un ADR ajouté par le changement la nomme en
  entier ; chaque fichier n'y a droit qu'au compte que son contrôle mesure sur sa version de `main`,
  rien pour un fichier ajouté. Une règle déjà contrôlée sur `main`, avec ou sans dette, ne s'ouvre
  jamais.
- Pas de dépendance nouvelle sans ADR. TypeScript reste en version 6 tant que typescript-eslint ne gère pas la 7.
- Code en anglais ; documents et messages au propriétaire en français simple.
- **Aucun commentaire dans le code**, tests compris, ni renvoi « voir ADR … » (C-04, ADR 0158) :
  le pourquoi va dans les ADR et les spécifications. Seules les consignes aux outils restent
  (`/// <reference … />`, `#!`). Les commentaires d'avant sont en dette et ne font que baisser.
- **Mettre en ligne** ne demande pas l'accord du propriétaire tant que le jeu a peu de joueurs
  (ADR 0206, seuil porté à 200 par l'ADR 0273), une fois la revue close, `pnpm check` et la CI au
  vert (en mode `atelier` : la CI au vert, et la relecture des fichiers sensibles s'il y en a). Au-delà de 200 joueurs actifs
  sur 7 jours (écran du gardien, « Actifs sur 7 jours »), ne mets plus rien en ligne sans son
  accord et demande-lui de revoir la règle. Seule exception : si une mise en ligne casse, reviens
  d'abord à la version précédente, sans attendre son accord (B-27), et préviens-le aussitôt. Tu ne peux pas lire ce chiffre : rappelle-le-lui dans
  le compte rendu de chaque mise en ligne. Les changements du jeu se regroupent dans
  `prochaine-version` et sortent par gros lots, avec leur note de nouveautés (`UPDATES`).
  Demander toujours un accord pour : ressource payante, effacement de données de joueurs, ancien site.
- Agents spécialisés : `.claude/agents/` — `backend-senior` (tient le cahier `B`),
  `interface-senior` (tient le cahier `F`), `equilibrage`, `tests-qualite`,
  `memoire-ancien-jeu`, et `relecteur` (lecture seule, lancé par `/revue`).
