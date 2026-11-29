# Le livre de règles d'Origins 27

Origins 27 doit pouvoir accueillir des millions de joueurs et durer des années. Tout le code est
écrit par des agents : ce qui tient le jeu debout, ce sont des règles écrites, contrôlées à chaque
changement, et que personne ne contourne.

**Ces règles sont inflexibles.** Un changement qui en enfreint une ne sort pas, quelle que soit
l'urgence, quel que soit son auteur.

## Les trois cahiers

| Cahier                       | Préfixe | Ce qu'il couvre                                   | Qui le tient       |
| ---------------------------- | ------- | ------------------------------------------------- | ------------------ |
| [communes.md](communes.md)   | `C`     | tout le dépôt : code, tests, sécurité, méthode    | `chef-de-projet`   |
| [backend.md](backend.md)     | `B`     | serveur, base de données, moteur, données, robots | `backend-senior`   |
| [interface.md](interface.md) | `F`     | tout ce que le joueur voit et touche              | `interface-senior` |

Chaque règle a un numéro qui ne change jamais (`B-06`), un énoncé, sa raison, et la façon dont
elle est contrôlée :

- **Machine** : un contrôle automatique la vérifie (`pnpm check`, puis la CI). Si elle est
  enfreinte, la mise en ligne est impossible.
- **Machine, à construire** : le contrôle automatique est décidé mais n'existe pas encore. En
  attendant, c'est le gardien qui contrôle la règle à la main. Ces contrôles sont listés dans
  `docs/regles/dette.json` ; les construire fait partie de la dette.
- **Gardien** : une machine ne sait pas la juger. Le gardien (`chef-de-projet`) la contrôle en
  relisant chaque ligne du changement.

## Les trois rôles

Ils sont définis dans `.claude/agents/`.

- **`backend-senior`** écrit et relit le serveur, la base et le moteur. Il tient le cahier `B`.
- **`interface-senior`** écrit et relit l'interface. Il tient le cahier `F`.
- **`chef-de-projet`** — le gardien — n'écrit pas de code. Il relit en entier tout changement
  proposé, règle par règle, et rend un verdict : **BON À SORTIR** ou **REFUSÉ**. Un changement
  refusé ne sort pas. Personne ne passe outre, pas même l'auteur d'une règle.

Celui qui écrit un changement n'est jamais celui qui le déclare bon à sortir.

## Le chemin d'un changement

1. Une tâche, une branche courte qui part de `main`.
2. Le test d'abord, puis le code.
3. `pnpm check` au vert : format, lint, types, frontières, **règles** (`pnpm regles`), tests.
4. Le gardien relit tout le changement. S'il n'a rien à refuser, il lance
   `pnpm gardien bon "…"` : la commande rejoue tous les contrôles, puis inscrit un commit de
   verdict qui nomme l'empreinte exacte de ce qui a été relu. Un commit ajouté ensuite annule
   le verdict. Sans verdict, le push vers `main` est refusé.
5. La CI rejoue tous les contrôles et vérifie le verdict. Verte : le changement part en ligne.
   Rouge : rien ne part.

## Changer une règle

Une règle ne se contourne pas, elle se change — par une décision écrite :

1. Un ADR dans `docs/adr/` dit quelle règle change, pourquoi, et ce qu'on risque.
2. Le propriétaire l'accepte.
3. La règle et son contrôle automatique changent dans la même PR que l'ADR.

Désactiver un contrôle, ignorer un test, relever un plafond ou ajouter une exception pour faire
passer un changement est une infraction à la règle `C-02`.

## La dette : les écarts d'avant les règles

Le jour où ces règles ont été adoptées (29/11/2026), une partie du code ne les respectait pas
encore. Ces écarts sont **comptés, fichier par fichier**, dans deux registres :

- `eslint-suppressions.json` — les écarts aux règles de lint (taille, complexité, accessibilité…) ;
- `docs/regles/dette.json` — les écarts aux autres contrôles (`pnpm regles`).

Trois choses sont garanties par la machine :

1. **Aucun écart nouveau.** Un fichier neuf, ou un fichier déjà propre, n'a droit à rien.
2. **La dette ne peut que baisser.** Ajouter une ligne à un registre, ou y augmenter un nombre,
   fait échouer `pnpm regles`.
3. **Un écart corrigé disparaît pour toujours.** Dès qu'un fichier n'a plus besoin de son
   exception, le contrôle exige qu'on la retire.

L'objectif est zéro : les deux registres vides, puis supprimés. `pnpm regles` affiche à chaque
passage ce qu'il reste.
