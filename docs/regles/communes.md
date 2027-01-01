# Cahier C — règles communes à tout le dépôt

Tenu par la revue `/revue` (ADR 0148). Voir [README.md](README.md) pour le mode d'emploi.

## Le code

### C-01 — TypeScript strict, sans échappatoire

Aucun `any`, aucune assertion non nulle (`!`), aucun `@ts-ignore`, `@ts-expect-error` ni
`@ts-nocheck`. Un `as` qui force un type sur une valeur venue de l'extérieur (réseau, stockage,
base) est interdit : on la vérifie d'abord (schéma ou garde de type). Une clé de texte ne se
fabrique pas par collage suivi d'un `as` : `data` fournit des constructeurs de clés typés. Le
code du jeu (`packages/*/src`, `supabase/functions`) ne contient que des `.ts`, des `.tsx` et
des feuilles `.css` : tout autre fichier (script `.js`, table `.json`…) échapperait au lint, aux
types et aux mesures.

- **Pourquoi :** une erreur que le compilateur aurait vue ne doit jamais arriver chez un joueur.
- **Contrôle :** Machine (`pnpm lint`, `pnpm typecheck`, `pnpm regles`) ; Gardien pour les `as`.
  À construire : lint et types de `supabase/functions`.

### C-02 — Aucun contrôle affaibli

Jamais de règle désactivée (`eslint-disable`), de mise en forme désactivée (`prettier-ignore`), de
test ignoré ou conditionnel (`.skip`, `.only`, `.todo`, `.skipIf`…), de code retiré de la
couverture, de plafond relevé, de fichier ajouté à une liste d'exceptions, de ligne ajoutée à un
registre de dette, pour faire passer un changement. Une seule porte, au registre
`docs/regles/dette.json` seulement (ADR 0158) : une règle absente du registre
`docs/regles/dette.json` de `main`, dont la clé entre guillemets (`"C-04/commentaire"`) n'est écrite
dans aucun fichier de `scripts/regles/controles` de `main`, y entre si un ADR ajouté par le
changement la nomme en entier ; chaque fichier n'y a droit qu'au compte que son contrôle mesure sur
sa version de `main`, rien pour un fichier ajouté. Une règle déjà contrôlée sur `main`, avec ou sans
dette, ne s'ouvre jamais.

Toucher à un fichier de la barrière demande un ADR nouveau, qui le nomme, dans le même
changement : `docs/regles`, `scripts/regles`, `.claude/agents`, `.claude/skills`,
`.github/workflows`, la configuration du lint, des types (tous les `tsconfig`), des tests, des
frontières, de la mise en forme, des commits et des crochets, `.nvmrc`, `.npmrc`,
`pnpm-workspace.yaml`, et les commandes et réglages de tout `package.json`. Un fichier de
réglage compte où qu'il soit : posé dans un sous-dossier, il remplacerait celui de la racine.

- **Pourquoi :** un contrôle qu'on peut éteindre ne contrôle rien.
- **Contrôle :** Machine (`pnpm lint`, `pnpm regles`) ; Gardien (l'ADR dit-il vrai ?).

### C-03 — Des fichiers et des fonctions courts

| Mesure (hors lignes vides et commentaires)                               | Plafond |
| ------------------------------------------------------------------------ | ------- |
| Lignes d'un fichier de code, de données, de textes ou de style           | 400     |
| Lignes d'un fichier de test                                              | 800     |
| Lignes d'une fonction                                                    | 80      |
| Lignes d'un composant d'écran (fonction d'un `.tsx`, nom en `Majuscule`) | 150     |
| Chemins d'une fonction (1, plus 1 par choix : `if`, boucle, `&&`…)       | 15      |
| Profondeur d'imbrication                                                 | 4       |
| Paramètres d'une fonction (au-delà : un objet nommé)                     | 5       |

Cela vaut pour `packages/*/src` et `supabase/functions`. Une table de données ou de textes
compte comme un fichier de code : elle se découpe par thème.

- **Pourquoi :** un agent, comme un humain, se trompe dans un fichier de 2 000 lignes. Un fichier
  court se lit en entier, se teste seul et se modifie sans casser le voisin.
- **Contrôle :** Machine (`pnpm regles`).

### C-04 — Un code qui se lit

Code en anglais ; documents et messages au propriétaire en français simple. Un nom dit ce que la
chose est ou fait. **Aucun commentaire dans le code**, tests compris (ADR 0158) : ni
explication, ni renvoi d'une ligne (« voir ADR 0155 », « F-21 »), ni code mis en commentaire.
Le « pourquoi » va dans un ADR (`docs/adr`) ou une spécification (`docs/specs`). Seules restent
permises les consignes adressées aux outils, une liste fermée : `/// <reference … />` de
TypeScript, et la ligne `#!` en tête d'un script. Pas de code mort, pas de « à faire plus tard » :
ce qui reste à faire va dans le plan.

Le code, c'est tout `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.cjs`, `.mjs`, `.css` et
`.sql` de `packages/`, `scripts/` et `supabase/`. Les commentaires d'avant cette règle sont
comptés en dette (`C-04/commentaire`), en lignes, fichier par fichier : un fichier neuf n'a
droit à aucun commentaire, et le compte d'un fichier ne fait que baisser.

- **Pourquoi :** le prochain agent lit le code et les décisions, rien d'autre. Un commentaire
  double la lecture, vieillit sans que rien ne le vérifie, et un commentaire devenu faux fait un
  point de revue.
- **Contrôle :** Machine (variables inutilisées ; `pnpm regles` : marques `TODO` et `FIXME`
  refusées, commentaires comptés par l'analyseur de TypeScript et un lecteur de CSS et de SQL) ;
  Gardien (du code mort, un commentaire déplacé dans le même fichier pour garder son compte).

### C-05 — Aucune erreur avalée

Un `catch` répare, journalise ou fait remonter — jamais rien du tout. Une erreur a un code
stable et typé ; aucun message technique, aucune trace interne n'est montré au joueur ni envoyé
au client. Dans le client, journaliser veut dire envoyer un code stable au serveur, sans donnée
personnelle.

- **Pourquoi :** une panne silencieuse devient un bug introuvable à un million de joueurs.
- **Contrôle :** Machine (bloc `catch` vide refusé par le lint) ; Gardien.

### C-06 — Les frontières entre paquets

`core` ne dépend que de `data`. `data` ne dépend de rien. `client`, `server` et `bots` ne se
connaissent pas : ils partagent `core` et `data`. Aucun cycle.

- **Pourquoi :** c'est ce qui permet de tester le moteur seul et de garder une seule vérité.
- **Contrôle :** Machine (`pnpm boundaries`).

### C-07 — Aucune dépendance sans décision

Toute bibliothèque ajoutée, retirée, changée de version ou forcée (`overrides`) a son ADR
nouveau, qui la nomme, dans le même changement. Les versions sont verrouillées
(`pnpm-lock.yaml`, installation `--frozen-lockfile`) ; un verrou qui change seul demande aussi
son ADR.

- **Pourquoi :** chaque bibliothèque est un risque de sécurité, de poids et d'abandon.
- **Contrôle :** Machine (`pnpm regles`) ; Gardien (la bibliothèque est-elle justifiée ?).

### C-08 — Aucun secret dans le dépôt

Ni clé de service, ni mot de passe, ni jeton, ni dans le code, ni dans un test, ni dans un
journal, ni dans l'historique. La seule clé permise dans le client est la clé publique du
projet, dans `packages/client/src/game/config.ts`.

- **Pourquoi :** un secret publié une fois est perdu pour toujours.
- **Contrôle :** Machine (`pnpm regles`) ; Gardien.

### C-09 — Le moins de données personnelles possible

On ne collecte que ce qui sert au jeu ou à sa mesure. Aucune donnée personnelle (e-mail, adresse
IP, jeton) dans un journal, une statistique ou ce qu'un autre joueur peut lire. Supprimer son
compte efface tout ce qui est au joueur ; seules restent des données sans lien avec lui et sans
texte libre (une note, des totaux).

- **Pourquoi :** la loi (RGPD) et la confiance des joueurs.
- **Contrôle :** Machine (test de suppression du compte, `supabase/tests`) ; Gardien.

## Les tests

### C-10 — Le test d'abord

Un comportement nouveau ou modifié arrive avec son test, écrit avant le code. Un bug corrigé
arrive avec le test qui échouait avant la correction.

- **Pourquoi :** sans test, le prochain changement recasse sans que personne le voie.
- **Contrôle :** Gardien (un changement de comportement sans test est refusé).

### C-11 — Une couverture qui ne recule pas

Les tests exécutent au moins, en lignes : `core` 95 %, `server` 90 %, `data` 90 %, `bots` 90 %,
la logique du client (`packages/client/src/game`) 85 %. Ces planchers ne baissent jamais.

- **Pourquoi :** une règle de jeu ou un chemin du serveur jamais exécuté par un test est une
  panne en attente.
- **Contrôle :** Machine (`pnpm test` : planchers de couverture).

### C-12 — Des tests sûrs

Graine fixe, horloge passée en paramètre, ni réseau ni attente réelle. Un test teste un
comportement, pas la façon dont il est écrit ; pas de doublure quand le vrai moteur peut tourner.
Un test instable est un bug : on le répare ou on le supprime, on ne le relance pas.

- **Pourquoi :** un test qui ment — dans un sens ou dans l'autre — est pire que pas de test.
- **Contrôle :** Gardien.

## La méthode

### C-13 — Une tâche, une branche, une PR, une idée

Une branche courte : un changement du jeu part de `prochaine-version` et y revient, le reste
(consignes, documents) part de `main` et y revient (ADR 0206) ; une PR qui fait une seule chose et se relit en dix
minutes ; des commits conventionnels. Un remaniement et un changement de comportement ne
voyagent pas dans le même commit, et en règle générale pas dans la même PR. Une seule
exception : quand une correction touche un fichier en dette, qui n'a pas le droit de grossir,
le remaniement qui y fait de la place — déplacer du code sans le changer — peut la précéder
dans la même PR, dans son propre commit.

- **Pourquoi :** on ne relit bien que ce qui est petit ; on n'annule bien que ce qui est seul.
- **Contrôle :** Machine (format des commits, crochet et CI) ; Gardien.

### C-14 — Rien ne sort sans le gardien

**En mode `atelier`** (`docs/regles/mode.json`, ADR 0276) : un changement dont aucun fichier sensible
n'a bougé depuis la dernière relecture part sans verdict, la CI au vert. Sinon, un seul relecteur lit
ces fichiers une fois, pour le bloquant et l'important, et `pnpm gardien bon` inscrit le verdict sans
rejouer `pnpm check`. La liste fermée est dans `scripts/regles/sensibles.cjs`. La comparaison porte
sur les fichiers, pas sur le dernier commit : un changement sensible ne se cache pas derrière un autre.

**En mode `lance`**, tout ce qui suit :

Tout changement est relu en entier par la revue `/revue` (ADR 0148), dont les relecteurs ne
l'ont pas écrit. Sans verdict
**BON À SORTIR** portant sur ce changement précis, il ne part pas. Le verdict est le dernier
commit de la branche : un commit vide, au titre fixé, qui nomme l'empreinte de ce qui a été
relu. La branche rejoint `main` sans que ses commits soient écrasés. `pnpm check` et la CI sont
au vert avant toute mise en ligne.

Une branche seulement remise à jour sur `main` garde son verdict (`pnpm gardien reporte`,
ADR 0119) si elle change les mêmes fichiers, chacun avec le contenu relu octet pour octet, et si
`main` n'a touché à aucun d'eux depuis la base nommée dans le verdict ; la machine le prouve et
relance `pnpm check`. Sinon, le gardien relit.

Après un refus, la revue ne revérifie que ce qui a planté : les points encore ouverts, chacun
contre son critère, et l'axe 1 sur les lignes des correctifs qui le déclenchent (serveur, base,
ordre, ce qu'un joueur voit d'un autre, `sw.js`) (ADR 0154) ; le code qui ne corrige aucun point est relu une fois. Si ça bloque (`pnpm check`,
crochet, CI ou `pnpm gardien bon` rouges, panne en ligne), toute la revue est refaite
(ADR 0154).

Un point avéré de rangement interne n'empêche pas la sortie : il est noté dans une liste et corrigé
plus tard, par lots (ADR 0206, 0213). Tout autre point avéré se corrige avant.

Ce qui ne change que des documents depuis le dernier commit relu part sans verdict (ADR 0127) :
des fichiers sous `docs/`, hors de `docs/regles`, `docs/adr` et `docs/identite`, et qui ne
sont pas des consignes pour les agents (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, un
dossier `.claude`). La machine le prouve au push et dans la CI.

- **Pourquoi :** tout le code est écrit par des agents ; il faut un regard qui n'est pas celui
  de l'auteur.
- **Contrôle :** Machine (`pnpm gardien` : crochet avant le push vers `main`, et CI avant la
  mise en ligne ; `pnpm gardien reporte` pour garder un verdict ; le passage des documents seuls sans verdict ; `pnpm gardien sensible` en mode atelier ; essais dans
  `scripts/regles/regles.test.cjs` et `scripts/regles/atelier.test.cjs`).

### C-15 — Une décision d'architecture a son ADR

On ne contourne pas un ADR : on en propose un nouveau. Le code, les `CLAUDE.md`, les
spécifications et le journal d'équilibrage sont mis à jour dans le même changement que ce
qu'ils décrivent. Un document qui annonce un contrôle dit s'il existe déjà ou s'il reste à
construire. Un ADR qui en remplace ou en change un autre le dit dans son en-tête (« Remplace »,
« Change », « Modifie »), et l'en-tête de l'ancien le dit aussi, dans le même changement (ADR 0210).

- **Pourquoi :** un document faux est pire qu'un document absent.
- **Contrôle :** Machine pour les renvois entre ADR, leur date et leur état (`pnpm regles`) ; gardien pour le reste.

### C-16 — Compatible avec ce qui est déjà en ligne

Le site et le serveur sont mis en ligne séparément, et des joueurs gardent une ancienne version
du site ouverte. Tout ce qui s'échange (ordre, état, réponse) et tout ce qui est sauvegardé
(état du joueur, stockage de l'appareil) reste lisible par la version d'avant et par la
suivante : on ajoute, on ne renomme pas et on ne retire pas d'un seul coup. Un client qui reçoit
quelque chose de trop récent pour lui propose de recharger ; il ne boucle jamais.

- **Pourquoi :** à grande échelle, il y a toujours deux versions vivantes en même temps.
- **Contrôle :** Gardien ; tests de relecture des anciens états (`B-20`).

### C-17 — Chaque nouveauté se mesure

Une mécanique nouvelle arrive avec sa mesure d'usage (qui s'en sert, combien, à quel palier),
sans donnée personnelle.

- **Pourquoi :** on ne règle pas un jeu qu'on ne mesure pas.
- **Contrôle :** Gardien.

### C-18 — Des outils figés

Tout outil lancé par la CI (actions GitHub, `supabase`, `wrangler`, imports `npm:` de la
fonction serveur) a une version exacte. Les dépendances sont auditées à chaque CI.

- **Pourquoi :** la CI met en ligne avec les secrets de production ; un outil qui change tout
  seul est une porte ouverte.
- **Contrôle :** Machine, à construire (`pnpm regles` : aucune version flottante ; audit des
  dépendances).
