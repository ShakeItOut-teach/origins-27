# ADR 0214 — Les comptes de visiteurs, limités à la création et nettoyés après trente jours

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à
confirmer ». Branche `visiteurs-limites`, partie de `main` (a3d369a5). Tâche R-22 du plan `docs/plans/2026-11-29-mise-aux-regles.md`,
préalable de la page Amis (ADR 0186, 0205).

Change en partie l'ADR 0021 (points 2, 3 et 5 : le jeton est pris avant de vérifier la session ; quels débits la purge
efface) et ce qu'il dit du coût d'un refus.

Changée en partie par l'ADR 0218 (26/12/2026) : un joueur refusé à la création de compte lit ce qui se passe, et son appareil redemande toutes les quinze secondes.

Changée en partie par l'ADR 0228 (27/12/2026) : la purge ne prend plus les comptes qui ont joué ; leurs vieux débits ne partent donc plus par elle.

Fichiers de la barrière touchés (C-02) : `.github/workflows/ci.yml` (une étape qui pose la limite), `docs/regles/backend.md` (le contrôle de
B-08), `docs/regles/dette.json` (des lignes de commentaire en moins), `scripts/regles/mise-en-ligne.test.cjs` (nouveau : les essais de cette
étape et de `verify_jwt`), `package.json` (cet essai ajouté à `pnpm regles:essais`).

## Contexte

R-22 demande trois choses : une limite par adresse à la création de comptes, la purge des visiteurs qui n'ont jamais joué, et les deux suites
de R-10 (une demande sans session valide n'a pas de limite ; les refus pour trop de demandes ne sont pas comptés).

Ce que le propriétaire a déjà décidé, mot pour mot :

- ADR 0020. Question : « Les comptes de visiteurs qui n'ont jamais joué (aucune partie enregistrée) : les effacer après 30 jours ? »
  Réponse : « Oui, après 30 jours ».
- ADR 0024. Question : « Après liaison à un e-mail, j'efface l'ancien compte vide, une fois ses trophées déplacés ? » Réponse : « Oui,
  efface-le ».

Lecture retenue par l'ADR 0024, pas ses mots : ce second accord ne vise pas les anciens comptes déjà laissés par des liaisons, qui ont joué, et
un ancien compte ne part que si plus rien ne lui est rattaché. Cet effacement reste la tâche R-106 ; il n'est pas fait ici.

Le constat du plan, « comptes anonymes illimités », était en partie faux. La documentation de Supabase dit qu'une limite existe d'office :
**30 comptes anonymes par heure et par adresse**. Elle est décrite pour `/auth/v1/signup` sans e-mail ni téléphone, et se règle.

- <https://supabase.com/docs/guides/auth/rate-limits>
- <https://supabase.com/docs/guides/auth/auth-anonymous>
- <https://supabase.com/docs/guides/local-development/cli/config> (`auth.rate_limit.anonymous_users`)
- <https://api.supabase.com/api/v1-json> (`PATCH /v1/projects/{ref}/config/auth`, `rate_limit_anonymous_users`, entier d'au moins 1)

La valeur en ligne n'a pas été lue : elle demande un jeton que ce poste n'a pas à employer. L'étape de la CI l'écrira dans son journal.

## Décision

### 1. Soixante comptes par heure et par adresse (choix de Claude, à confirmer)

- La réserve d'une adresse contient 60 comptes et se remplit d'un compte par minute. Une classe de 35 élèves sur le même Wi-Fi entre d'un
  coup, essais ratés compris. Avec 30, le 31e élève attendait.
- Seule la **création** est comptée. Un joueur qui revient garde sa session : jouer à cinquante sur un Wi-Fi ne consomme rien.
- Plus haut servirait surtout aux scripts. Avec 60, une adresse peut encore créer 1 440 comptes par jour : la limite ralentit, elle
  n'arrête pas quelqu'un de décidé. Les 30 amis payés par saison (ADR 0186) restent la seconde barrière.
- Le chiffre est écrit une fois, dans `supabase/config.toml`. Ce fichier ne règle que la base de développement ; en ligne, l'étape « Limiter
  la création de comptes de visiteurs par adresse » le lit, compare, n'envoie que si la valeur diffère, puis exige que la réponse porte la
  valeur voulue. Elle passe avant la fonction du jeu et avant le site : si le réglage échoue, rien d'autre ne sort.

### 2. La purge des visiteurs qui n'ont jamais joué

`purger_visiteurs(p_cree_avant, p_limite)`, appelée avec les autres purges après une visite. Chiffres dans `data` (`VISITORS`) : 30 jours, 500
comptes examinés par passage. La base refuse elle-même moins de 30 jours.

Un compte part seulement si **tout** est vrai :

- il est anonyme, sans e-mail ni téléphone, même en attente de confirmation, et sans identité liée ;
- il a plus de 30 jours, et il a été créé **après** la mise en ligne de cette purge (choix de Claude, à confirmer) ;
- son dernier appel connu a plus de 30 jours ;
- aucune autre ligne, dans aucune table, ne pointe vers lui. La liste des tables n'est pas écrite : elle est lue dans le catalogue de la base, par
  les clés étrangères vers `auth.users`. Une table ajoutée demain protège ses comptes sans rien changer ici.

**Pourquoi une trace nouvelle.** Une liaison et la remise à zéro retirent d'un compte sa partie, mais lui laissent ses lignes d'`arrivees` et de
`presences`. Elles ne suffisent pas : elles s'écrivent après la réponse, leur échec va seulement au journal, et une règle ne doit pas dépendre
d'un travail qui peut se perdre (B-07). Sans elles, l'ancien compte d'une liaison serait pris pour un compte vide. `comptes_ayant_joue` garde
donc une ligne par compte dont la partie est créée ou reçue **après** cette mise en ligne, écrite avec la partie par un déclencheur sur
`etats_joueur`, effacée avec le compte.

Les comptes d'avant n'y sont pas, même s'ils ont une partie : `passage_visiteurs.depuis` seul les protège, et les écarte tous, pour toujours. Le
premier effacement aura donc lieu au plus tôt trente jours après la mise en ligne.

**Un visiteur sans partie reste tant que son dernier appel connu a moins de trente jours** (choix de Claude, à confirmer). Sa ligne de
`debits` compte les demandes, elle n'est pas à lui : la purge efface d'abord les lignes de plus de trente jours de ses candidats, puis cherche
s'il leur reste un lien. Un visiteur venu quand la saison est fermée part donc trente jours après son dernier passage. Après un arrêt brutal de
la base, `debits` repart vide (table `unlogged`, ADR 0021) et seul l'âge du compte compte ; un compte qui a joué, lui, tient par
`comptes_ayant_joue`, une table ordinaire.

**Coût** (B-12 à B-14). Un passage lit au plus 500 comptes par la clé primaire, à partir du dernier vu, et repart du début une fois au bout.
Deux passages en même temps : le second rend 0. Deux colonnes vers `auth.users` n'avaient pas d'index qui commence par elles
(`votes_chef.votant`, `masques_discussion.joueur`) ; effacer un compte parcourait ces tables. Elles en ont un, et un essai refuse la prochaine
qui l'oublierait. Trois essais de plan acceptent désormais ces deux index à côté de la clé : l'un ou l'autre répond à la même condition.

**Une partie qui naît pendant la purge.** Les candidats sont verrouillés en sautant ceux qu'une autre session tient ; l'effacement est une
seconde instruction, qui relit les liens avec une vue neuve. Le compte en train de naître reste.

### 3. Une demande sans session valide est limitée, avant de vérifier la session (choix de Claude, à confirmer)

L'ordre du routeur devient : lire qui le jeton dit être, sans le croire et sans aucun appel ; le chemin ; le jeton de débit ; puis seulement la
vérification auprès du service des comptes, qui doit rendre le même joueur. Une demande sans jeton lisible reçoit 401 et ne coûte aucun appel.
Une session fermée est limitée comme une session ouverte. Un compte disparu ou un identifiant illisible reçoit 401.
Une panne du service des comptes répond 500 et va au journal, elle ne passe plus pour un refus ; pendant `/reprendre`, le client garde ainsi
la clé de l'ancienne partie et réessaie.

- Aucune adresse n'entre dans ce compte : un voisin de Wi-Fi n'est jamais refusé (conception des amis, partie 8).
- **Ce sur quoi cela repose** : la passerelle de Supabase refuse un jeton mal signé avant notre code (`verify_jwt = true`,
  <https://supabase.com/docs/guides/functions/auth-headers>). Si ce réglage tombait, quelqu'un qui connaît l'identifiant d'un joueur
  pourrait user son débit à sa place, sans jamais jouer pour lui : `scripts/regles/mise-en-ligne.test.cjs` refuse ce changement. Les demandes
  que la passerelle refuse ne nous coûtent rien et ne sont pas comptées ici.

**Essayé en ligne le 26/12/2026**, par la session qui coordonne ce travail : trois jetons mal signés, sans titulaire, envoyés avec la clé
publique dans `apikey`. La passerelle les a refusés tous les trois en 401, avant notre code :

| Jeton                                          | Réponse de la passerelle                   | Sans `apikey` |
| ---------------------------------------------- | ------------------------------------------ | ------------- |
| HS256                                          | `UNAUTHORIZED_LEGACY_JWT`                  | refusé aussi  |
| ES256, avec le vrai identifiant de clé (`kid`) | `UNAUTHORIZED_ASYMMETRIC_JWT`              | non essayé    |
| `alg: none`                                    | `UNAUTHORIZED_UNSUPPORTED_TOKEN_ALGORITHM` | refusé aussi  |

### 4. Les refus pour trop de demandes sont comptés

Un joueur arrêté compte **une fois par fenêtre et par chemin**, dans `usage_refus`, sous `tooMany:` suivi du chemin (`noter_refus`). Aucun
joueur, aucune adresse. La table existait et `/stats` la lisait déjà (C-17) : aucune table ni lecture nouvelle ; son titre dit maintenant
« Refus », et son aide explique `tooMany`. Sa durée, 400 jours (ADR 0023), reste l'affaire de R-12.

Seul le premier refus d'une fenêtre écrit. Les suivants répondent sans rien écrire : `usage_refus` a une ligne commune à tous les joueurs d'un
chemin, et une rafale de refus ne doit ni les mettre en file, ni charger le journal de la base (B-08).

## Avant et après

Du client, seuls deux textes de la page du gardien changent. La migration passe avant le serveur : un serveur d'avant ne voit que `prendre_jeton`, dont la forme est la même.

Avant de mettre en ligne, vérifier que le propriétaire des fonctions peut effacer un compte. Les quatre réponses doivent être vraies ; si la
première est fausse, la purge échoue, l'erreur va au journal et personne n'est effacé.

```sql
select has_table_privilege(p.proowner, 'auth.users', 'DELETE') as efface,
  has_any_column_privilege(p.proowner, 'auth.users', 'UPDATE') as verrouille,
  has_table_privilege(p.proowner, 'auth.identities', 'SELECT') as lit_les_identites,
  r.rolsuper or r.rolbypassrls as voit_tous_les_comptes
from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid = p.proowner
where p.pronamespace = 'public'::regnamespace and p.proname = 'prendre_place';
```

Les deux tables nouvelles sont **gardées** par une remise à zéro : effacer `comptes_ayant_joue` ferait partir des joueurs. Elles sont ajoutées
aux listes gardées de `supabase/operations/remise-a-zero-saison-1.sql` et de `supabase/tests/remise-a-zero.sql` (ADR 0153).

## Ce qu'un joueur refusé voit

Avant l'ADR 0218, rien d'écrit : la page de chargement reste vide, et le client redemande toutes les trois secondes (`packages/client/src/game/session.ts`,
`store.ts`, `App.tsx`). Depuis, un écran le dit. Il entre seul dès qu'une place se libère, une par minute.

**Un visiteur effacé qui revient** avec l'ancienne session de son appareil lit « Votre partie ne s'ouvre plus ici », et qu'une partie sans e-mail
sera perdue, alors qu'il n'en a jamais eu. Il n'est pas bloqué : « Commencer une nouvelle partie », puis « Oui, commencer ». Le code exact que
rend le service des comptes pour un compte effacé n'a pas été essayé ; la fiche ne sort que sur 400 ou 401. Suite côté client : retenir sur
l'appareil si une partie y a déjà été reçue ; si aucune ne l'a été, ouvrir un compte neuf sans cette fiche (`packages/client/src/game/session.ts`).

## Écarté

- **Une limite par adresse dans notre propre base** : la création de compte ne passe pas par notre serveur, et il faudrait garder des adresses.
- **Écrire la liste des tables dans la purge** : la prochaine table oubliée ferait perdre des données.
- **Deviner qu'un compte d'avant n'a jamais joué** : `arrivees` et `presences` ont survécu à la remise à zéro du
  22/12/2026, mais elles peuvent manquer. Aucun compte d'avant n'est donc purgé.
- **Compter les demandes sans jeton par adresse** : un café partagerait un compteur ; et ces demandes ne coûtent plus rien.
- **Un captcha** : une gêne pour chaque nouveau joueur, et un service de plus.

## Contrôles

- `packages/server/src/limits.test.ts` : aucun appel sans jeton lisible ; une session fermée est limitée ; un voisin ne l'est pas ; un compte
  disparu ; un jeton qui ne rend pas le joueur annoncé ; le service des comptes en panne. `router.test.ts` : la même panne pendant
  `/reprendre`.
- `packages/server/src/visitors.test.ts`, `packages/data/src/visitors.test.ts` : l'appel, ses chiffres, sa panne.
- `scripts/regles/mise-en-ligne.test.cjs` : la valeur du fichier, l'étape qui la pose et la vérifie, et `verify_jwt = true` pour la
  fonction du jeu.
- `supabase/tests/acces.sql`, bloc à part : seul le compte vide part ; un appel de plus de trente jours ne retient pas, un appel récent
  retient ; chaque lien retiré un par un, téléphone et identité compris ; l'ancien compte d'une liaison ; les lots ;
  les bornes ; les colonnes sans clé ; les index ; un joueur arrêté compté une fois par fenêtre et par chemin ; les droits.
- `supabase/tests/deux-sessions.cjs` : une partie naît pendant la purge.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer. L'étape qui pose la limite en ligne n'a
jamais tourné non plus.
