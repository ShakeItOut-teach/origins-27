# Le livre de règles d'Origins 27

Origins 27 doit pouvoir accueillir des millions de joueurs et durer des années. Tout le code est
écrit par des agents : ce qui tient le jeu debout, ce sont des règles écrites, contrôlées à chaque
changement, et que personne ne contourne.

**Ces règles sont inflexibles.** Un changement qui en enfreint une ne sort pas, quelle que soit
l'urgence, quel que soit son auteur. Une seule exception : un écart de rangement interne
que la machine ne contrôle pas est noté et corrigé plus tard, par lots (ADR 0206, 0213).

## Deux modes, un seul mot

`docs/regles/mode.json` dit `atelier` ou `lance` (ADR 0276). **Cette page décrit le mode `lance`**,
le protocole complet, qui dort en mode `atelier` et revient en changeant ce mot. Absent ou illisible
vaut `lance`.

En mode `atelier`, décidé par le propriétaire le 01/01/2027, la page à lire est
[essentiel.md](essentiel.md) : quinze règles et le chemin court. La relecture n'a lieu que si un
fichier sensible a changé (`scripts/regles/sensibles.cjs`, `pnpm gardien sensible`), par un seul
relecteur, une fois. La machine contrôle les mêmes règles dans les deux modes ; aucune ne change.

## Les trois cahiers

| Cahier                       | Préfixe | Ce qu'il couvre                                   | Qui le tient       |
| ---------------------------- | ------- | ------------------------------------------------- | ------------------ |
| [communes.md](communes.md)   | `C`     | tout le dépôt : code, tests, sécurité, méthode    | la revue `/revue`  |
| [backend.md](backend.md)     | `B`     | serveur, base de données, moteur, données, robots | `backend-senior`   |
| [interface.md](interface.md) | `F`     | tout ce que le joueur voit et touche              | `interface-senior` |

Chaque règle a un numéro qui ne change jamais (`B-06`), un énoncé, sa raison, et la façon dont
elle est contrôlée :

- **Machine** : un contrôle automatique la vérifie (`pnpm check`, puis la CI). Si elle est
  enfreinte, la mise en ligne est impossible.
- **Machine, à construire** : le contrôle automatique est décidé mais n'existe pas encore. En
  attendant, c'est le gardien qui contrôle la règle à la main. Ces contrôles sont listés dans
  `docs/regles/dette.json` ; les construire fait partie de la dette.
- **Gardien** : une machine ne sait pas la juger. Le gardien (la revue `/revue`) la contrôle en
  relisant chaque ligne du changement.

## Les trois rôles

Les deux premiers sont définis dans `.claude/agents/`, le gardien dans `.claude/skills/revue/`.

- **`backend-senior`** écrit et relit le serveur, la base et le moteur. Il tient le cahier `B`.
- **`interface-senior`** écrit et relit l'interface. Il tient le cahier `F`.
- **Le gardien** est la revue `/revue` (`.claude/skills/revue/`, ADR 0148). Elle n'écrit pas
  de code. Des relecteurs neufs (`relecteur`), un angle chacun, relisent tout le changement ;
  chaque point est contre-vérifié avant d'arriver à l'auteur ; la liste des points est ensuite
  gelée. Puis on ne revérifie que ce qui a planté : les points encore ouverts, chacun contre
  son critère, et l'axe 1 sur les lignes des correctifs qui le déclenchent (serveur, base,
  ordre, ce qu'un joueur voit d'un autre, `sw.js`) (ADR 0154) ; le code qui ne corrige aucun point est relu une fois ; si ça bloque (contrôles rouges, panne
  en ligne), toute la revue est refaite (ADR 0154). Un point avéré se corrige avant la sortie, sauf le rangement interne, noté dans une liste (ADR 0206, 0213). Personne ne passe outre, pas même l'auteur d'une règle :
  un désaccord revient au propriétaire. Le mot « gardien » reste dans les commandes
  (`pnpm gardien`) et dans les règles.

Celui qui écrit un changement n'est jamais celui qui le déclare bon à sortir.

## Le chemin d'un changement

1. Une tâche, une branche courte. Un changement du jeu part de `prochaine-version` ; le reste
   (consignes, documents) part de `main` (C-13).
2. Le test d'abord, puis le code. L'auteur lit [pieges.md](pieges.md) avant d'écrire, et attaque
   son travail avant de le remettre (ADR 0133).
3. `pnpm check` au vert : format, lint, types, frontières, **règles** (`pnpm regles`), essai de
   la fonction du serveur (`pnpm server:try`), tests.
4. Le gardien (`/revue <branche>`) relit tout le changement. Quand sa revue est close, il lance
   `pnpm gardien bon "…"` : la commande rejoue tous les contrôles, puis inscrit le verdict — un
   commit vide, au titre fixé, qui nomme l'empreinte exacte de ce qui a été relu. Un commit
   ajouté ensuite annule le verdict. Sans verdict, le push vers `main` est refusé. Une branche
   seulement remise à jour sur `main`, dont chaque fichier est celui qui a été relu, garde son
   verdict par `pnpm gardien reporte <verdict>` ; n'importe qui peut la lancer, puisque la
   machine prouve que rien n'a bougé (ADR 0119). Après un refus, la revue ne revérifie que les
   points encore ouverts, et l'axe 1 sur les lignes des correctifs qui le déclenchent (serveur,
   base, ordre, ce qu'un joueur voit d'un autre, `sw.js`) (ADR 0154), et relit une fois le code qui ne corrige aucun point ; si ça bloque, elle refait
   tout (ADR 0154). Ce qui ne change que
   des documents depuis le dernier commit relu (hors règles, décisions, identité et consignes
   d'agents) part sans verdict (ADR 0127).
5. La branche rejoint sa base par avance rapide ou par un commit de fusion, jamais en écrasant
   ses commits. `prochaine-version` rejoint `main` par gros lots, avec son verdict et sa note de
   nouveautés (ADR 0206). Vers `main`, le verdict doit rester le dernier commit de la branche.
6. La CI rejoue tous les contrôles et vérifie le verdict. Verte : le changement part en ligne.
   Rouge : rien ne part.

## Changer une règle

Une règle ne se contourne pas, elle se change — par une décision écrite :

1. Un ADR nouveau dans `docs/adr/` dit quelle règle change, pourquoi, et ce qu'on risque. Il
   nomme ce qu'il touche : le fichier de la barrière, ou la dépendance. Un ADR qui parle
   d'autre chose n'ouvre rien.
2. Le propriétaire l'accepte.
3. La règle et son contrôle automatique changent dans la même PR que l'ADR.

Désactiver un contrôle, ignorer un test, relever un plafond ou ajouter une exception pour faire
passer un changement est une infraction à la règle `C-02`.

## La dette : les écarts d'avant les règles

Le jour où ces règles ont été adoptées (29/11/2026), une partie du code ne les respectait pas
encore. Ces écarts sont **comptés un par un** dans deux registres :

- `docs/regles/dette.json` — ce que mesure `pnpm regles` : taille et complexité du code, textes
  et couleurs en dur, droits de la base, lignes de commentaire (ADR 0158). Chaque écart y a sa
  ligne : cette fonction, ce texte, cette couleur, ce fichier commenté ;
- `eslint-suppressions.json` — les écarts aux règles de lint ajoutées avec le livre (clic sur
  un élément sans rôle, heure de l'appareil lue dans un écran, dépendances des hooks). Le
  compte s'y fait par fichier et par règle de lint.

Ce que la machine garantit :

1. **Aucun écart nouveau.** Un fichier neuf ou une fonction neuve n'a droit à rien, même dans
   un fichier déjà en dette. Un écart qui grossit est refusé.
2. **La dette ne peut que baisser.** Ajouter une ligne à un registre, ou y augmenter un nombre, fait
   échouer `pnpm regles`. Une seule porte, au registre `docs/regles/dette.json` seulement
   (ADR 0158) : une règle absente du registre `docs/regles/dette.json` de `main`, dont la clé entre
   guillemets (`"C-04/commentaire"`) n'est écrite dans aucun fichier de `scripts/regles/controles`
   de `main`, y entre si un ADR ajouté par le changement la nomme en entier ; chaque fichier n'y a
   droit qu'au compte que son contrôle mesure sur sa version de `main`, rien pour un fichier ajouté.
   Une règle déjà contrôlée sur `main`, avec ou sans dette, ne s'ouvre jamais. Une règle tombée à
   zéro ne se rouvre pas : sa clé est déjà écrite dans les contrôles de `main`.
3. **Un écart corrigé disparaît pour toujours.** Dès qu'une ligne du registre n'a plus lieu
   d'être, le contrôle exige qu'on la retire (`pnpm dette`).

Conséquence voulue : renommer ou déplacer une fonction en dette, c'est d'abord la remettre aux
règles.

L'objectif est zéro : les deux registres vides, puis supprimés. `pnpm regles` affiche à chaque
passage ce qu'il reste.

## Ce que la machine ne garantit pas

La barrière attrape l'erreur honnête, pas la ruse. Contourner un contrôle par une écriture
détournée est une infraction à `C-02`, que le gardien refuse. Il faut connaître ses limites
pour ne pas se croire protégé à tort :

- Dans `eslint-suppressions.json`, un écart corrigé peut laisser sa place à un autre de la même
  règle de lint, dans le même fichier. Le gardien le voit en relisant ; la machine, non.
- Les contrôles lisent des formes d'écriture. Un texte passé par une variable, une table
  nommée dans le corps d'une fonction, du SQL fabriqué à l'exécution leur échappent : chaque
  règle dit ce qui reste au gardien.
- Deux fonctions du même nom dans un même fichier partagent la même ligne de dette : la place
  libérée par l'une pourrait servir à l'autre.
- Les commentaires sont comptés par fichier (`C-04/commentaire`) : un commentaire retiré peut
  laisser sa place à un autre, dans le même fichier.
- Le contrôle d'une règle neuve est reconnu à sa clé écrite entre guillemets : un contrôle qui
  fabriquerait sa clé par collage passerait pour neuf. Le gardien le voit en relisant.
- Un corps de fonction entre apostrophes est lu comme un texte : ses commentaires ne sont pas
  comptés, le gardien les voit.
- Tout texte entre dollars (`$$ … $$`, `$nom$ … $nom$`) est lu comme du SQL, corps de fonction
  ou non : un `--` dans un tel texte compte comme un commentaire. Un tel texte s'écrit donc entre
  apostrophes.
- Retirer une ligne de la liste des contrôles « à construire » ne prouve pas que le contrôle
  existe : c'est le gardien qui le vérifie.
- Le verdict est une discipline : un commit de verdict écrit à la main, sans relecture, aurait
  la même forme. Protéger la branche `main` sur GitHub et faire relire par un service lancé par
  la CI fermeraient ce trou ; les deux demandent une décision du propriétaire (ADR 0017).
