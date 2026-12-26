# Cahier B — serveur, base de données, moteur, données, robots

Tenu par `backend-senior`. Voir [README.md](README.md) pour le mode d'emploi.

## Qui décide : le serveur

### B-01 — Le serveur fait foi

Le client envoie des ordres, jamais des résultats. L'heure, les quantités, les coûts et les
issues sont calculés par le serveur. L'heure envoyée par le client n'est jamais lue.

- **Pourquoi :** tout ce qu'on croit du client est une triche possible.
- **Contrôle :** Machine (tests du serveur) ; Gardien.

### B-02 — Toute entrée est vérifiée et bornée

Tout ce qui vient de l'extérieur (corps d'une requête, paramètre, en-tête utile) passe par un
schéma strict avant tout traitement : champs inconnus refusés, textes de longueur bornée,
nombres finis, entiers bornés, listes de taille bornée. Un corps trop gros est refusé avant
d'être lu en entier. Chaque chemin a son schéma, sans exception.

- **Pourquoi :** une entrée non bornée est une panne ou une attaque qui attend.
- **Contrôle :** Machine, à construire (un test « entrée invalide » et « corps trop gros » par
  chemin) ; Gardien.

### B-03 — Aucune règle de jeu hors du moteur

`server` appelle `core` ; il ne réécrit, ne complète et ne corrige jamais une règle — ni en
TypeScript, ni en SQL. Aucun chiffre d'équilibrage dans `server`, dans `core` ni dans la base :
ils viennent de `data`.

- **Pourquoi :** une règle écrite deux fois finit par donner deux résultats.
- **Contrôle :** Machine (`pnpm boundaries`) ; Gardien.

### B-04 — La fonction Supabase ne contient aucune logique

`supabase/functions/` ne fait que trois choses : reconnaître le joueur, brancher la base,
traduire la réponse en HTTP. Tout le reste — choix du chemin, validation, décisions, appels à la
base — vit dans `packages/server`, derrière des interfaces, et se teste sans Supabase.

- **Pourquoi :** ce fichier tourne sous Deno, hors de nos tests : moins il fait, moins il casse.
- **Contrôle :** Machine (`pnpm regles` : 120 lignes au plus) ; Gardien.

## Écrire sans rien casser

### B-05 — Un ordre rejoué ne change rien

Chaque ordre porte un identifiant unique. Le rejouer renvoie la première réponse, sans rien
refaire ni recompter. Un ordre refusé est enregistré comme un ordre accepté.

- **Pourquoi :** les réseaux coupent et les clients réessaient ; un ordre ne doit jamais compter
  deux fois.
- **Contrôle :** Machine (tests « ordre rejoué »).

### B-06 — Toute écriture est atomique et protégée

L'état d'un joueur ne s'écrit que par une fonction de la base qui vérifie son numéro de version
et écrit tout d'un seul coup : l'état, l'ordre, et tout ce dont une règle dépend ensuite (file
des attaques, renforts, espionnages, votes et guerres, prises dans un gisement). Jamais de
« lire, calculer, écrire » en deux appels sans cette protection. Une écriture qui touche
plusieurs joueurs (un combat) les écrit tous ou aucun.

- **Pourquoi :** deux ordres en même temps ne doivent ni se perdre ni se dupliquer, et la partie
  ne doit jamais dire autre chose que la base.
- **Contrôle :** Machine (tests « ordres simultanés », `supabase/tests`) ; Gardien.

### B-07 — Ce qui suit la réponse ne la met jamais en danger

Les travaux annexes partent après l'écriture, ne retardent pas la réponse et ne la font pas
échouer. Seuls y ont droit les travaux dont la perte ne fausse rien : la mesure d'audience. Tout
ce dont une règle dépend relève de `B-06`.

- **Pourquoi :** une statistique en panne ne doit pas arrêter une partie ; une règle ne doit
  pas dépendre d'un travail qui peut se perdre.
- **Contrôle :** Gardien.

### B-08 — Chaque chemin a sa limite de débit

Chaque chemin du serveur a une limite chiffrée par joueur et par fenêtre de temps, écrite dans
`data`, tenue par la base et non par la mémoire d'une instance, et vérifiée avant tout autre
travail. La création de comptes est limitée par adresse. Au-delà : réponse « trop de demandes ».

- **Pourquoi :** un seul script ne doit pas pouvoir ralentir le jeu de tous.
- **Contrôle :** Machine (`packages/server/src/limits.test.ts` : chaque chemin de
  `SERVER_ROUTES` prend son jeton en premier, avec la limite de `data`, et refuse au-delà ;
  `supabase/tests/acces.sql` : `prendre_jeton`, ses droits et ses refus comptés ;
  `scripts/regles/mise-en-ligne.test.cjs` : la limite de comptes par adresse, écrite dans
  `supabase/config.toml`, est posée et vérifiée à chaque mise en ligne, et la passerelle vérifie
  le jeton (`verify_jwt`) ; ADR 0021, 0214) ; Gardien.

## La base de données

### B-09 — Accès refusé par défaut

Chaque table a ses règles d'accès activées (RLS) dès sa création ; tous les droits sont retirés
puis rendus un par un. Un joueur ne lit que ce qui est à lui ; il n'écrit jamais directement.
Une vue lit avec les droits de celui qui la consulte (`security_invoker`), jamais avec ceux de
son auteur ; pas de vue matérialisée, qui garderait une copie des données hors des règles
d'accès. Chaque règle d'accès a son test.

- **Pourquoi :** la clé publique du projet est dans le navigateur de tout le monde.
- **Contrôle :** Machine (`pnpm regles` : toute table créée a sa RLS et la garde, toute vue est
  déclarée `security_invoker` ; `supabase/tests` en CI) ; Gardien (SQL fabriqué à l'exécution).

### B-10 — Des fonctions de base fermées

Toute fonction `security definer` fixe `set search_path = ''` et nomme ses tables en entier
(`public.…`). Toute fonction voit son droit d'appel retiré à tous
(`revoke … from public, anon, authenticated`) puis donné au seul rôle prévu. Un nom de fonction
n'a qu'une version : pas deux fonctions du même nom avec des paramètres différents.

- **Pourquoi :** c'est la porte par laquelle un joueur deviendrait administrateur.
- **Contrôle :** Machine (`pnpm regles` : `search_path` vide, droit d'appel retiré aux joueurs et
  jamais rendu, nom complet à la création, une seule version par nom) ; Gardien (tables nommées
  en entier dans le corps de la fonction, rôle servi, SQL fabriqué à l'exécution).

### B-11 — Des migrations en avant, jamais retouchées

Une migration fusionnée ne change plus d'un octet. Une migration nouvelle porte une date
postérieure à toutes les autres, se rejoue sur une base vide, ne perd aucune donnée de joueur et
reste compatible avec le serveur déjà en ligne : on ajoute d'abord, on retire dans une mise en
ligne suivante.

- **Pourquoi :** la base de production ne se reconstruit pas ; son histoire doit être rejouable.
- **Contrôle :** Machine (`pnpm regles` : migrations intactes et ordonnées ; base vide en CI).

### B-12 — Des requêtes qui tiennent la charge

Toute requête d'un chemin joué par les joueurs s'appuie sur un index. Toute liste lue a une
borne (`limit`). Pas de requête dans une boucle. Le nombre d'appels à la base pour une requête
HTTP est fixe et petit : il ne dépend ni du nombre de joueurs, ni de l'âge de la saison.

- **Pourquoi :** ce qui prend 5 ms à 500 joueurs prend 5 s à 500 000 si rien ne le borne.
- **Contrôle :** Gardien (le plan d'exécution est joint à la PR pour toute requête nouvelle sur
  une table qui grossit).

### B-13 — Aucune table ne grossit sans fin

Toute table qui se remplit avec le temps (ordres traités, messages, combats, mesures) a sa règle
de purge ou d'archivage écrite dans la migration qui la crée, et testée.

- **Pourquoi :** une table sans fin finit par ralentir, puis par coûter, puis par tomber.
- **Contrôle :** Machine, à construire (test de purge, `supabase/tests`) ; Gardien.

### B-14 — Rien ne dépend du nombre total de joueurs

Le serveur ne garde en mémoire rien dont la justesse du jeu dépende : une instance peut
disparaître à tout moment, et il y en a plusieurs en même temps. Une mémoire d'instance n'est
permise que comme accélérateur, bornée en taille et en durée. Un monde a une taille fixe, lue
dans `data` ; la base refuse d'y placer un joueur de plus. Dix places d'invités s'y ajoutent,
numéros 500 à 509, lues dans `data` aussi : elles ne vont qu'à des amis invités, `prendre_place`
n'en donne jamais (ADR 0192). Le coût d'une requête dépend de ce monde, jamais du nombre de mondes.

- **Pourquoi :** c'est ce qui permet d'ajouter des joueurs en ajoutant des mondes.
- **Contrôle :** Machine (`supabase/tests/acces.sql`, les deux essais « ECHEC : le joueur n° 501 » et
  « ECHEC : dix invités changent où va le 501e joueur » : 501 appels à `prendre_place`, les 500
  premiers au monde 1, le 501e dans un deuxième monde ; deux joueurs jamais à la même place d'un
  monde, une place tenue est sautée ; les mêmes 501 appels dans un monde qui a ses dix invités ; `lire_foule_du_monde` bornée, à 510 avec eux, et d'un seul monde ;
  rien ne passe d'un monde à l'autre ; `packages/server/src/router.test.ts` : la foule gardée en mémoire par
  monde ; `packages/core/src/guest-places.test.ts` : dix invités ne déplacent personne ; ADR 0022,
  ADR 0192) ; Gardien (une fonction nouvelle entre joueurs reste dans son monde).

## Tenir la charge et les pannes

### B-15 — Des pannes propres

Tout appel externe a une durée maximale. Une réponse d'erreur a toujours la même forme
(`{ status }`) et un code pris dans une liste fermée : `auth`, `busy`, `closed`, `invalid`,
`tooMany`, `server`. Jamais de trace ni de message interne. « Occupé » veut dire « réessaie ».

- **Pourquoi :** à grande échelle, il y a toujours quelque chose en panne quelque part.
- **Contrôle :** Machine (tests des réponses d'erreur) ; Gardien.

### B-16 — Des journaux utiles et propres

Une panne du serveur laisse une ligne lisible : quel chemin, quelle erreur, quel code. Jamais
d'e-mail, de jeton, d'adresse IP ni d'état complet d'un joueur.

- **Pourquoi :** on ne répare pas ce qu'on ne voit pas ; on ne publie pas ce qui est privé.
- **Contrôle :** Gardien.

### B-17 — Les clés au bon endroit

La clé de service n'existe que dans la fonction du serveur, lue dans l'environnement. Le serveur
ne répond qu'aux adresses du jeu (CORS). Un jeton de joueur est vérifié à chaque requête.

- **Pourquoi :** la clé de service ouvre toute la base.
- **Contrôle :** Machine (`pnpm regles` : aucun secret dans le dépôt) ; Gardien.

### B-18 — Ce que les autres voient est une liste fermée

Ce qu'un joueur apprend d'un autre passe par la vitrine : une liste de champs écrite à la main,
jamais l'état complet, jamais l'e-mail ni l'identifiant de compte.

- **Pourquoi :** un champ ajouté à l'état ne doit pas devenir public par accident.
- **Contrôle :** Machine (test de la vitrine : seuls les champs prévus sortent) ; Gardien.

## Le moteur et les données

### B-19 — Un moteur pur, déterministe, immuable

`core` n'a ni horloge, ni hasard non semé, ni réseau, ni stockage, ni bibliothèque. Le temps et
la graine sont des paramètres. Une fonction ne modifie jamais ce qu'elle reçoit. Même entrée et
même graine donnent le même résultat, partout.

- **Pourquoi :** c'est ce qui permet au serveur de juger, au client de prévoir et aux tests de
  rejouer.
- **Contrôle :** Machine (`pnpm lint`, `pnpm boundaries`, tests de propriétés).

### B-20 — Un état sauvegardé se relit toujours

L'état d'un joueur porte un numéro de version. Tout changement de forme (champ ajouté, retiré ou
changé) fait monter ce numéro. `deserializeState` relit toutes les versions déjà mises en ligne
et refuse une version plus récente que la sienne ; un exemple figé de chaque version est gardé
dans les tests et n'est jamais refait. Sérialiser puis relire redonne exactement le même état.

- **Pourquoi :** les parties des joueurs survivent à toutes les mises à jour, et à un retour à
  la version d'avant.
- **Contrôle :** Machine (tests de relecture). À construire : les exemples figés.

### B-21 — Les propriétés qui ne cassent jamais

Aucune ressource négative. Le temps ne recule pas. Aucune valeur `NaN` ni infinie dans un état.
La taille de l'état d'un joueur est bornée : toute liste qui s'allonge (journal, rapports,
événements) a un plafond.

- **Pourquoi :** un état abîmé est une partie perdue ; un état qui grossit sans fin ralentit
  chaque requête de ce joueur.
- **Contrôle :** Machine (tests de propriétés). À construire : test de taille après une saison.

### B-22 — Le temps avance d'un bond, à coût borné

Rattraper une longue absence ne coûte pas plus cher qu'une courte. Le coût d'`advance` et d'un
combat est borné : il ne dépend ni de la durée de l'absence, ni du nombre de cellules, ni du
temps passé après la fin de la saison. Toute quantité demandée par un ordre a un plafond.

- **Pourquoi :** un joueur qui revient après dix jours ne doit pas bloquer le serveur, et un
  ordre démesuré ne doit pas empêcher sa partie d'être sauvegardée.
- **Contrôle :** Machine en partie (`packages/core/src/budget.test.ts`, ADR 0019) : 27 jours
  d'absence avec la plus grosse file de naissances et une armée nourrie, puis un an après la
  fin de la saison, rattrapés en 500 tours de boucle au plus. À construire : la même absence
  avec une armée affamée (famine en régime permanent, tâche R-137).

### B-23 — Une seule table de déblocage

Le palier d'une mécanique ne s'écrit que dans la table de déblocage. `BALANCE` ne porte un
palier que pour un contenu à l'intérieur d'une mécanique (un organite, une mutation), jamais
plus bas que celui de sa mécanique. Chaque ordre est refusé au palier qui précède le sien, avec
la même table côté serveur et côté client.

- **Pourquoi :** c'est la règle n° 1 du jeu, et un contournement possible par un tricheur.
- **Contrôle :** Machine (test qui parcourt tous les ordres). Un ordre construit mais pas encore
  ouvert n'est dans aucun palier : il est dans `UNOPENED_ORDERS`, et refusé à tous (ADR 0077).

### B-24 — Des données toutes vérifiées

Toute donnée de `data` passe par un schéma qui vérifie aussi la cohérence entre champs (bornes,
ordres croissants). Tout texte existe en français et en anglais, avec les mêmes clés et les
mêmes paramètres. Aucun chiffre d'équilibrage n'est écrit dans un texte : il y entre par un
paramètre rempli depuis `BALANCE`. Tout changement de chiffre est noté dans
`docs/equilibrage/journal.md` avec la mesure avant et après.

- **Pourquoi :** une faute de frappe dans un tableau ne doit pas devenir un bug en ligne ; un
  chiffre recopié dans un texte devient faux au premier rééquilibrage.
- **Contrôle :** Machine (tests de `data`) ; Gardien pour le journal.

### B-25 — Aucun hasard dans l'issue d'un combat

Dans tout affrontement — attaque d'un joueur ou d'un organisme simulé, défense, chasse d'une
proie, d'un prédateur ou du Léviathan —, l'issue et les pertes ne dépendent que
des forces en présence et des choix des joueurs, jamais d'un tirage. Le hasard semé peut
décider où et quand quelque chose apparaît, jamais qui gagne ni combien on perd.

- **Pourquoi :** décisions du propriétaire (26/11/2026 pour les combats, 29/11/2026 pour les
  chasses, ADR 0018) : le talent et la puissance décident.
- **Contrôle :** Machine, à construire (même combat, trois graines, même issue).

### B-26 — Des robots qui jouent comme des joueurs

Un robot de test (`packages/bots`) passe par les mêmes ordres qu'un joueur, via `core`, avec une
graine fixe. Aucun raccourci, aucun accès direct à l'état. Les organismes simulés qui peuplent
un monde ne sont pas des robots : leurs scores et leurs forces sont des courbes de `data`
calculées par `core`, sans état propre.

- **Pourquoi :** un robot qui triche ne mesure plus le jeu que vivent les joueurs.
- **Contrôle :** Machine (`pnpm boundaries`, `pnpm lint`) ; Gardien.

## Mettre en ligne

### B-27 — Une mise en ligne vérifiée et réversible

Dans l'ordre : migrations, fonction du serveur, contrôle que le service répond à un vrai joueur
de test, puis le site. Si le contrôle échoue : retour à la version précédente d'abord, analyse
ensuite. Seule exception (ADR 0217) : une mise en ligne qui relève la version de sauvegarde se
répare aussitôt par une correction ; retour arrière seulement si la panne est pire que le blocage
des parties déjà converties, que le serveur d'avant refuse d'ouvrir (B-20). Dans les deux cas, le
propriétaire est prévenu aussitôt. Aucune opération qui efface des données de joueurs sans accord
écrit du propriétaire.

- **Pourquoi :** une mise en ligne ratée doit coûter des minutes, pas des parties.
- **Contrôle :** Machine (CI ; `pnpm regles:essais` pour le site après le serveur). À construire : le
  joueur de test, le retour arrière.

## Files, verrous, mémoires

### B-28 — Une file de travaux ne se bloque jamais

Toute file traitée par le serveur (combats à résoudre, effets) prend ses lignes sans attendre
celles qu'un autre traite, compte ses essais et met de côté une ligne qui échoue plusieurs fois.

- **Pourquoi :** un seul combat illisible ne doit pas arrêter tous les combats d'une saison.
- **Contrôle :** Machine, à construire (une ligne empoisonnée ne bloque pas les autres).

### B-29 — Des verrous dans un ordre fixe

Une fonction qui verrouille plusieurs parties les verrouille par identifiant croissant.

- **Pourquoi :** deux combats croisés qui se verrouillent dans des ordres opposés se bloquent
  l'un l'autre.
- **Contrôle :** Machine, à construire (test à deux sessions).

### B-30 — Des mémoires de calcul sûres

Une mémoire de calcul, dans `core` comme dans `server`, a une clé faite de toutes ses entrées et
une taille bornée. Le résultat est le même avec la mémoire vidée, et un test le prouve.

- **Pourquoi :** une mémoire qui grossit sans fin fait tomber le serveur ; une mémoire à la
  mauvaise clé donne à un joueur le résultat d'un autre.
- **Contrôle :** Machine, à construire ; Gardien.

### B-31 — Le moteur ne tombe pas sur une donnée

Sur le chemin d'un ordre ou d'une relecture, `core` ne lève pas d'exception à cause d'une
donnée (sauvegarde, foule, ordre) : il rend une erreur typée, que le serveur traduit en réponse
propre. Une exception ne signale qu'une erreur de programmation.

- **Pourquoi :** une sauvegarde abîmée ne doit pas donner une erreur 500 à chaque visite du
  joueur, sans que personne sache pourquoi.
- **Contrôle :** Machine, à construire (relecture d'états abîmés) ; Gardien.
