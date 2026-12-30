# ADR 0021 — Les limites de débit : une fenêtre par joueur et par chemin, tenue par la base

Date : 2026-11-30 · État : appliquée par la tâche R-10 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Elle ne change pas ce que la règle B-08 demande :
elle construit le contrôle que la règle promettait. Le propriétaire a demandé le 29/11/2026 de
corriger les failles graves du lot 1, dont celle-ci ; il n'a pas lu cet ADR et n'a rien décidé
sur les chiffres, qui sont une proposition technique qu'il peut changer.

Changé en partie par l'ADR 0268 (29/12/2026) : `/avis` a une fenêtre d'un jour, plus d'une minute.

Changé en partie par l'ADR 0214 (26/12/2026) : le jeton de débit est pris avant de vérifier la session (points 2 et 3) ; la purge des
visiteurs garde un compte sans partie tant que son dernier appel connu dans `debits` a moins de trente jours, et après un arrêt brutal de la
base, qui vide `debits`, seul l'âge du compte compte (point 5) ; la limite par adresse et le compte des refus existent. « Le coût d'un refus »
n'est plus celui écrit plus bas : aucun appel au service des comptes ; le premier refus d'une fenêtre écrit dans `debits` et dans `usage_refus`,
les suivants ne coûtent qu'un appel à la base, sans rien écrire.

## Contexte

La règle B-08 du livre de règles (`docs/regles/backend.md`) veut une limite de débit chiffrée
sur chaque chemin du serveur. Son contrôle était « Machine, à construire » : aucun chemin
n'avait de limite, et un script en boucle sur `/etat` ou `/ordre` chargeait la base de tous.
`donner_avis` et `ecrire_message` comptaient puis écrivaient sans verrou : deux envois en même
temps passaient tous les deux la limite.

## Décision

1. **Les chiffres** sont dans `packages/data/src/limits.ts` (`SERVER_ROUTES`, `RATE_LIMITS`),
   vérifiés par un schéma. Le serveur les passe en paramètres à la base ; aucun chiffre n'est
   écrit dans `packages/server` ni dans le SQL.
2. **La base tient le compte** : table `debits` (une ligne par joueur et par chemin) et fonction
   `prendre_jeton`, une fenêtre fixe tenue par une seule instruction (`insert … on conflict do
update`) qui verrouille la ligne. On compte par compte de joueur (anonyme ou non) : c'est le
   seul identifiant sûr après la vérification du jeton.
3. **Avant tout autre travail** : le routeur reconnaît le joueur, trouve le chemin (un chemin
   inconnu répond 404 sans rien lire), prend le jeton, et seulement ensuite lit le corps et la
   saison. Au-delà de la limite : 429 `{ status: "tooMany" }`. Une panne de la base au moment du
   jeton répond 500.
4. **Le contrôle de B-08** existe désormais : `packages/server/src/limits.test.ts` parcourt
   `SERVER_ROUTES` et vérifie, chemin par chemin, que le jeton est pris en premier avec la
   limite de `data` et que la demande au-delà est refusée sans rien lire d'autre. La table des
   chemins du routeur a pour clés `SERVER_ROUTES` : un chemin ajouté sans limite ne se compile
   pas. `supabase/tests/acces.sql` vérifie `prendre_jeton` dans la vraie base, ses droits, et
   les verrous de `donner_avis` et `ecrire_message`. La ligne B-08 sort de
   `controles_a_construire` dans `docs/regles/dette.json`, et la phrase « Contrôle » de B-08
   dans `docs/regles/backend.md` dit ce qui est contrôlé et ce qui reste : la limite par
   adresse à la création de comptes (tâche R-22).
5. **La table ne grossit pas avec le temps** (règle B-13) : sa ligne est réécrite sur place à
   chaque demande. Elle a au plus « comptes × chemins » lignes, effacées avec le compte (et
   donc par la purge des comptes de visiteurs de R-22). Elle est `unlogged` : écrite à chaque
   demande, elle ne charge pas le journal de la base ; après une panne de la base elle repart
   vide, ce qui ne fait que rouvrir les fenêtres en cours.
6. **Un verrou par joueur** (`pg_advisory_xact_lock`) avant de compter, dans `donner_avis` et
   `ecrire_message`, par une nouvelle migration : les anciennes ne changent pas (B-11).

## Les chiffres proposés

Fenêtre d'une minute pour chaque chemin, sauf `/avis`, un jour depuis l'ADR 0268. « Rythme normal » : le plus soutenu trouvé dans le
client (`packages/client/src/game/store.ts`, `api.ts`, `community.ts`, `ChatPanel.tsx`,
`FeedsPanel.tsx`), deux onglets ouverts compris.

| Chemin        | Rythme normal le plus haut, par minute                                             | Limite | Marge |
| ------------- | ---------------------------------------------------------------------------------- | ------ | ----- |
| `/ordre`      | ~195 : touchers groupés toutes les 0,8 s (75) + un clic par seconde (2 ordres)     | 600    | × 3   |
| `/etat`       | ~40 : réessai toutes les 3 s dans deux onglets ; sinon ~15 (combats, rechargés)    | 120    | × 3   |
| `/reprendre`  | 20 par onglet (réessai toutes les 3 s si le transfert échoue), 40 à deux ; sinon 1 | 60     | × 1,5 |
| `/discussion` | ~21 : relue toutes les 15 s dans deux onglets, panneau rouvert, 3 messages         | 90     | × 4   |
| `/fils`       | ~10 : relus toutes les 30 s dans deux onglets, plus les rafraîchissements          | 60     | × 6   |
| `/musee`      | ~5 : une lecture à chaque ouverture du Muséum                                      | 30     | × 6   |
| `/stats`      | ~5 : une lecture à chaque ouverture, pour un gardien                               | 30     | × 6   |
| `/avis`       | par jour : 5, ce que la base garde au plus                                         | 10     | × 2   |
| `/supprimer`  | 1                                                                                  | 10     | × 10  |

Un ordre refusé pour trop de demandes reste dans la file de l'appareil et repart avec le même
identifiant 3 s plus tard (tests du client) : rien n'est perdu ni compté deux fois.

## Ce qu'on risque

- **Un long trajet hors réseau.** Les touchers continuent d'entrer dans la file ; au retour du
  réseau, la file repart d'un trait. Il faut plus de huit minutes de touchers sans réseau pour
  dépasser 600 ordres : la file attend alors la minute suivante, sans rien perdre.
- **Le coût d'un refus.** Une demande refusée coûte encore la vérification du jeton (un appel au
  service des comptes) et une écriture dans `debits`. C'est borné, mais pas gratuit.
- **Beaucoup de comptes.** Une limite par compte n'arrête pas un script qui crée des comptes
  anonymes en masse : c'est la limite par adresse de la tâche R-22.
- **La fenêtre fixe** laisse passer jusqu'à deux fois la limite à cheval sur deux fenêtres.
  C'est voulu : plus simple à lire et à tester qu'un seau qui se remplit.
- L'écran d'attente et l'attente croissante côté client relèvent de la tâche R-05.
