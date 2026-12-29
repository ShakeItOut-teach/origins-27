# ADR 0268 — Un avis sans compte ne garde que sa note

Date : 2026-12-29 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; les points marqués « choix de Claude » sont à confirmer.
Branche `avis-anonymes`, partie de `prochaine-version` (`d13dd335`). Tâche R-23 du plan `docs/plans/2026-11-29-mise-aux-regles.md`.

Change en partie l'ADR 0012 (« l'avis reste, sans lui » : son texte ne reste plus). Suite des ADR 0020 (D5) et 0023 (point 4), que rien n'appliquait encore.

## Contexte

Quand un compte est supprimé, `avis.joueur` passe à vide (`on delete set null`), mais le texte restait, avec l'heure exacte de l'envoi. Un texte libre peut contenir un nom ou un courriel.

Le propriétaire a répondu trois fois, mot pour mot :

- 30/11/2026, « quand un joueur supprime son compte, que garde-t-on de ses avis ? » : « La note seule, anonyme » (ADR 0020).
- 30/11/2026, « Note d'un avis après suppression du compte : garder aussi le jour, le palier et la langue, ou le chiffre seul ? » : « on peut garder » (ADR 0023).
- 29/12/2026, « Es-tu d'accord pour que j'efface le texte des avis des comptes supprimés, anciens et futurs, et pour que j'ajoute ces lignes à la page de consignes du serveur et au livre de
  règles ? », après lui avoir dit que ce serait sans retour : « Ok pour le reste ».

## Où un compte disparaît, où il change

| Chemin                                                       | Le compte                               | Ses avis                                                   |
| ------------------------------------------------------------ | --------------------------------------- | ---------------------------------------------------------- |
| Supprimer son compte (`/supprimer`)                          | supprimé                                | vidés                                                      |
| Passage dans l'application, arrivée de l'ancienne adresse    | la partie écartée part par `/supprimer` | vidés pour elle, intacts pour celle qui reste              |
| Purge des visiteurs (`purger_visiteurs`)                     | supprimé s'il n'a aucune ligne ailleurs | un avis retient le compte : la purge n'en rencontre jamais |
| Compte retiré à la main dans Supabase                        | supprimé                                | vidés                                                      |
| Se lier à un courriel sur le même compte, déménagement       | le même                                 | intacts                                                    |
| Retrouver sa partie (`reprendre_partie`, `porter_la_partie`) | l'ancien compte de visiteur reste       | **restaient sur l'ancien compte** ; ils suivent maintenant |
| Fin de saison, remise à zéro                                 | gardé                                   | intacts                                                    |

## Décision

1. **La base vide l'avis à l'instant où il perd son compte.** Le déclencheur `avis_sans_compte` d'`avis` agit quand `joueur` passe à vide : texte effacé, `cree_le` ramenée au jour (`jour`, à minuit
   UTC). Tous les chemins qui suppriment un compte, d'aujourd'hui et de demain, passent par cette clé ; le serveur n'a rien à faire, et l'effacement tient dans la même opération que la suppression : les deux ou aucun.
2. **Un avis suit la partie qui change de compte** (choix de Claude). Sinon, qui donne un avis en visiteur, retrouve sa partie sur son compte, puis supprime ce compte, laisse son texte sur l'ancien
   compte de visiteur, que personne ne supprime. Un déclencheur sur `etats_joueur` (`etats_joueur_porter_avis`) le fait, comme pour les rythmes (ADR 0257), sans recopier `porter_la_partie`.
3. **Il reste la note, `jour`, `jour_saison`, le palier et la langue** (ADR 0023). Les visites et l'arrivée du joueur partent avec son compte : aucune table du jeu ne permet de croiser ces champs avec lui.
   L'heure exacte, elle, pourrait se croiser avec les journaux de Supabase, qui ne sont pas à nous et ne partent pas avec le compte. Le numéro de l'avis reste : il ne dit que l'ordre d'arrivée.
4. **Un avis sans note garde sa ligne, vide** (choix de Claude). Elle ne dit plus rien de personne, elle compte encore dans le nombre d'avis reçus, et la moyenne ne lisait déjà que les notes. La
   supprimer serait sans retour ; on pourra toujours le faire plus tard.
5. **Les anciens avis sans compte sont vidés par la migration**, par la même règle. C'est définitif.

**Un avis sans compte est toujours celui d'un compte supprimé.** Un avis ne s'écrit que par `donner_avis` (deux versions, 25/11 et 30/11/2026), appelée depuis toujours avec l'identifiant du compte que
le serveur vient de vérifier ; aucune migration ni aucune opération n'a jamais vidé `joueur`. Seule la clé le vide, quand le compte part. Reste ce qu'on ne peut pas lire d'ici : une ligne changée à la main.

## Options écartées

- **Vider l'avis depuis `/supprimer`** : deux appels, dont l'un peut échouer, et rien pour les autres chemins.
- **Effacer l'avis entier** (`on delete cascade`) : la note partirait aussi.
- **Un déclencheur sur `auth.users`** : une table de Supabase, à toucher le moins possible.

## Ce que ça ne fait pas

- **Les liaisons passées.** Qui a retrouvé sa partie avant cette version a pu laisser un avis sur son ancien compte de visiteur. Ce compte existe encore et rien ne dit à qui il était : son texte reste. Aucun
  accord ne couvre ces comptes (ADR 0024).
- **Un avis donné sans avoir de partie**, puis une connexion : il n'y a pas de partie à suivre, l'avis reste sur le compte de visiteur. Le jeu crée la partie dès l'ouverture : le cas est rare.
- **Les sauvegardes de Supabase** gardent les anciens textes le temps de leur propre durée.
- L'écran du gardien ne change pas : il montrait déjà un avis sans texte par sa seule ligne (note, jour, palier, langue).

## Preuves

`supabase/tests/acces.sql` : les deux avis d'un compte supprimé, l'un sans note, champ par champ ; un avis qui suit la partie portée ; ceux d'une liaison refusée et d'un voisin, intacts ; la ligne de la migration
qui vide les anciens, rejouée sur un ancien avis à côté d'un avis vivant ; les deux fonctions fermées aux joueurs.

Ces essais ne tournent que dans la CI : il n'y a pas de PostgreSQL sur le poste de travail.

## À confirmer par le propriétaire

- Un avis sans note, une fois ses mots effacés, garde une ligne vide qui ne sert qu'à compter les avis reçus.
- Un avis donné en visiteur suit la partie quand on la retrouve sur son compte.
