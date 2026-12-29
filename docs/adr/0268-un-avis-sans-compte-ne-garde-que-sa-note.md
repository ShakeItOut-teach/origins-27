# ADR 0268 — Un avis sans compte ne garde que sa note

Date : 2026-12-29 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; les points marqués « choix de Claude » sont à confirmer.
Branche `avis-anonymes`, partie de `prochaine-version` (`d13dd335`). Tâche R-23 du plan `docs/plans/2026-11-29-mise-aux-regles.md`.

Change en partie l'ADR 0012 (« l'avis reste, sans lui » : son texte ne reste plus) et l'ADR 0021 (la fenêtre de `/avis`, d'une minute à un jour). Suite des ADR 0020 (D5) et 0023 (point 4), que rien
n'appliquait encore, et 0238 (`kept`).

## Contexte

Quand un compte est supprimé, `avis.joueur` passe à vide (`on delete set null`), mais le texte restait, avec l'heure exacte de l'envoi. Un texte libre peut contenir un nom ou un courriel.

Le propriétaire a répondu trois fois, mot pour mot :

- 30/11/2026, « quand un joueur supprime son compte, que garde-t-on de ses avis ? » : « La note seule, anonyme » (ADR 0020).
- 30/11/2026, « Note d'un avis après suppression du compte : garder aussi le jour, le palier et la langue, ou le chiffre seul ? » : « on peut garder » (ADR 0023).
- 29/12/2026, « Es-tu d'accord pour que j'efface le texte des avis des comptes supprimés, anciens et futurs, et pour que j'ajoute ces lignes à la page de consignes du serveur et au livre de
  règles ? », après lui avoir dit que ce serait sans retour : « Ok pour le reste ».
  « Ces lignes » sont celles d'une autre branche (`purge-ordres`, ADR 0267), sur la trace des actions : cet accord n'en couvre aucune sur les avis.

## Où un compte disparaît, où il change

| Chemin                                                       | Le compte                                 | Ses avis                                                   |
| ------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------- |
| Supprimer son compte (`/supprimer`)                          | supprimé                                  | vidés                                                      |
| Passage dans l'application, arrivée de l'ancienne adresse    | la partie écartée part par `/supprimer`   | vidés pour elle, intacts pour celle qui reste              |
| Purge des visiteurs (`purger_visiteurs`)                     | supprimé s'il n'a aucune ligne ailleurs   | un avis retient le compte : la purge n'en rencontre jamais |
| Compte retiré à la main dans Supabase                        | supprimé                                  | vidés                                                      |
| Se lier à un courriel sur le même compte, déménagement       | le même                                   | intacts                                                    |
| Retrouver sa partie (`reprendre_partie`, `porter_la_partie`) | l'ancien compte de visiteur reste         | **restaient sur l'ancien compte** ; ils suivent maintenant |
| La même, refusée, et rien à garder (`kept` faux, ADR 0238)   | l'ancien compte reste, sa clé est oubliée | **restaient sur l'ancien compte** ; ils suivent maintenant |
| La même, refusée, mais une partie est gardée (`kept` vrai)   | les deux restent ouvrables                | intacts, chacun chez soi                                   |
| Fin de saison, remise à zéro                                 | gardé                                     | intacts                                                    |

## Décision

1. **La base vide l'avis à l'instant où il perd son compte.** Le déclencheur `avis_sans_compte` d'`avis` agit quand `joueur` passe à vide : texte effacé, `cree_le` ramenée au jour (`jour`, à minuit
   UTC). Tous les chemins qui suppriment un compte, d'aujourd'hui et de demain, passent par cette clé ; le serveur n'a rien à faire, et l'effacement tient dans la même opération que la suppression : les deux ou aucun.
2. **Un avis suit la partie qui change de compte** (choix de Claude). Sinon, qui donne un avis en visiteur, retrouve sa partie sur son compte, puis supprime ce compte, laisse son texte sur l'ancien
   compte de visiteur, que personne ne supprime. Un déclencheur sur `etats_joueur` (`etats_joueur_porter_avis`) le fait, comme pour les rythmes (ADR 0257), sans recopier `porter_la_partie`.
   Quand la partie n'est pas amenée et que rien n'est gardé derrière (`kept` faux), l'appareil oublie la clé du visiteur : le serveur fait alors suivre ses avis lui-même, avant de répondre. S'il n'y arrive
   pas, il répond 500 et l'appareil garde la clé, puis redemande. Une partie gardée se rouvre : ses avis ne bougent pas. Les deux passent par une seule fonction, `porter_avis`, qui prend d'abord le
   verrou de `donner_avis` : un avis en cours d'écriture suit aussi.
3. **Il reste la note, `jour`, `jour_saison`, le palier et la langue** (ADR 0023). Les visites et l'arrivée du joueur partent avec son compte : aucune table du jeu ne permet de croiser ces champs avec lui.
   L'heure exacte, elle, pourrait se croiser avec les journaux de Supabase, qui ne sont pas à nous et ne partent pas avec le compte. Le numéro de l'avis reste (choix de Claude) : il donne l'ordre d'arrivée, donc une
   fourchette d'heures entre deux avis de comptes encore là. Il ne se lit que dans la base : `statistiques` ne le rend pas.
4. **Un avis sans note garde sa ligne, vide** (choix de Claude). Elle ne dit plus rien de personne, elle compte encore dans le nombre d'avis reçus, et la moyenne ne lisait déjà que les notes. La
   supprimer serait sans retour ; on pourra toujours le faire plus tard.
5. **Les anciens avis sans compte sont vidés par la migration**, par la même règle. C'est définitif.
6. **`/avis` accepte 10 demandes par jour, et non plus par minute** (choix de Claude). La base garde cinq avis par compte et par jour ; un avis qui change de compte ne compte plus pour l'ancien, et un
   programme aurait pu recommencer sans fin. Le débit, lui, reste à l'ancien compte. Au-delà, le joueur lit le même message qu'après cinq avis : « Vous avez déjà donné plusieurs avis aujourd'hui. Revenez
   demain. » Le jour part du premier envoi. Les envois ratés comptent aussi : dix pannes de suite donnent ce message.

**Un avis sans compte est toujours celui d'un compte supprimé.** Un avis ne s'écrit que par `donner_avis` (deux versions, 25/11 et 30/11/2026), appelée depuis toujours avec l'identifiant du compte que
le serveur vient de vérifier ; aucune migration ni aucune opération n'a jamais vidé `joueur`. Seule la clé le vide, quand le compte part. Reste ce qu'on ne peut pas lire d'ici : une ligne changée à la main.

## Pendant la mise en ligne

La base passe d'abord, puis le serveur (B-27).

- **Serveur d'avant, base migrée** : les avis des comptes supprimés se vident et ceux d'une partie amenée suivent déjà, par les déclencheurs. Il n'appelle pas `porter_avis` : une liaison refusée sans rien à
  garder laisse encore l'avis sur l'ancien compte, le temps que le serveur neuf arrive.
- **Serveur neuf, base pas encore migrée** : cela n'arrive que si l'ordre est rompu. `porter_avis` manque, `/reprendre` répond 500 dans ce seul cas, l'appareil garde la clé et redemande. Rien n'est perdu.

La migration prend `etats_joueur` avant `avis`, dans l'ordre d'une suppression de compte : les deux ne se bloquent pas l'une l'autre. Il reste un cas à
trois, bien plus rare : le même compte se supprime et envoie un avis au même instant. PostgreSQL annule alors l'une des opérations en entier : il suffit de la refaire, rien n'est à moitié fait.

## Options écartées

- **Vider l'avis depuis `/supprimer`** : deux appels, dont l'un peut échouer, et rien pour les autres chemins.
- **Effacer l'avis entier** (`on delete cascade`) : la note partirait aussi.
- **Un déclencheur sur `auth.users`** : une table de Supabase, à toucher le moins possible.

## Ce que ça ne fait pas

- **Les liaisons passées.** Qui a retrouvé sa partie avant cette version a pu laisser un avis sur son ancien compte de visiteur. Ce compte existe encore et rien ne dit à qui il était : son texte reste. Aucun
  accord ne couvre ces comptes (ADR 0024).
- **Les comptes de visiteurs dont l'appareil a perdu la clé** (données du site vidées, partie retirée de l'appareil, session refusée, suppression ratée à l'arrivée de l'ancienne adresse) ne sont pas
  supprimés : leurs avis gardent leurs mots.
- **Un avis envoyé avec l'ancienne session juste après la liaison** reste sur l'ancien compte : le verrou ne couvre que celui déjà en cours d'écriture.
- **Les sauvegardes de Supabase** gardent les anciens textes le temps de leur propre durée.
- L'écran du gardien ne change pas : il montrait déjà un avis sans texte par sa seule ligne (note, jour, palier, langue).

## Preuves

`supabase/tests/acces.sql` : les deux avis d'un compte supprimé, l'un sans note, champ par champ ; un avis qui suit la partie portée, sous le verrou de `donner_avis` ; ceux d'une liaison refusée et
d'un voisin, intacts, jusqu'à ce que le serveur appelle `porter_avis` ; la migration elle-même, rejouée sur un ancien avis à côté d'un avis vivant ; les trois fonctions fermées aux joueurs, `porter_avis`
ouverte au serveur. `packages/server/src/keptBehind.test.ts` : quand les avis suivent, quand ils ne bougent pas, et le 500. `packages/data/src/limits.test.ts` : la limite du jour.

Les essais SQL ne tournent que dans la CI : il n'y a pas de PostgreSQL sur le poste de travail.

## À confirmer par le propriétaire

- Un avis sans note, une fois ses mots effacés, garde une ligne vide qui ne sert qu'à compter les avis reçus.
- Un avis donné en visiteur va sur le compte du joueur quand il s'y connecte, que sa partie de visiteur suive ou qu'il n'y ait rien à en garder. Si une partie est gardée à part, l'avis reste avec elle.
- Le numéro d'un avis vidé reste : à côté des avis voisins, il laisse deviner son heure à peu près, pour qui lit la base.
- Dix envois d'avis par jour et par compte au plus, ratés compris. La limite de cinq avis gardés par jour ne change pas.
