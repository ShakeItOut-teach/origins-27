# ADR 0040 — Les décisions du propriétaire : l'arbre de l'alliance (fin)

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

## Contexte

L'ADR 0039 laissait 9 points ouverts (« Ce qui reste à préciser pour R-140 »). Notre message du
02/12/2026 les lui a posés, avec des mots un peu différents de ceux de l'ADR ; les questions
citées ici sont celles de ce message. Il a répondu à 8 d'entre eux, en citant chaque question à
laquelle il répondait. Cet ADR reprend ses réponses dans l'ordre où il les a données.

Il n'a pas répondu à la question : « Le nombre d'alliances est-il compté au jour 9, quand elles
s'ouvrent ? Si de nouveaux joueurs arrivent après, une alliance de plus s'ouvre-t-elle ? ». Elle
reste ouverte.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Les places

Question : « 50 places au départ, et les recherches les portent jusqu'à 70 : c'est bien ça ? »
Réponse : « oui »

- Décision : une alliance a 50 places au départ ; Banc élargi les porte jusqu'à 70. La lecture
  de l'ADR 0039 (section 1) est confirmée.

## 2. Les joueurs inactifs

Question : « Un joueur « actif », c'est un joueur qui s'est connecté depuis combien de temps ?
Et un joueur pas actif, où va-t-il ? » Réponse : « Il reste dans l'alliance. C'est au chef de
décider et d'avoir un pannel pour la gestion de son alliance »

- Décision : un joueur qui n'est plus actif reste dans son alliance.
- Décision : c'est au chef de décider, et il a un panneau pour gérer son alliance.
- Lecture, à confirmer : le chef décide s'il garde ou s'il retire un membre inactif. Avec la
  section 5 (« virer un membrer »), retirer un membre devient un pouvoir du chef.
- Ouvert : sa réponse ne dit pas au bout de combien de temps sans connexion un joueur n'est
  plus « actif ». La question compte pour le placement automatique, qui place des joueurs
  actifs (ADR 0039, section 1), et pour compter les alliances d'un monde (ADR 0039,
  section 2).
- Fait : le panneau du chef et ses pouvoirs entrent dans la proposition des rangs d'alliance
  (ADR 0037, section 2), qui n'est pas encore écrite.

## 3. Le nombre minimum d'alliances

Question : « Un petit monde (par exemple 30 joueurs actifs) n'aurait qu'une seule alliance, donc
personne à combattre. D'accord, ou au moins deux alliances ? » Réponse : « On peut faire deux
alliances au minimum oui, et avoir des alliances de bots qui complètent »

- Décision : un monde a au moins deux alliances.
- Décision : des « alliances de bots » complètent celles des joueurs.
- Lecture, à confirmer : une alliance de bots ne compte que des organismes simulés ; elle donne
  des rivaux à combattre quand les joueurs sont peu nombreux.
- Ouvert : combien d'alliances de bots ? Par exemple, autant qu'il en faut pour qu'un monde ait
  toujours le même nombre d'alliances en tout, ou seulement quelques-unes.
- Fait : aujourd'hui, les 500 organismes simulés sont répartis entre les six bannières
  (`bannerOf`, `packages/core/src/banners.ts`), et les humains s'y ajoutent
  (`ensureAlliance`, `packages/core/src/alliance.ts`). Une bannière sans humain n'a donc que
  des organismes simulés, mais aucune n'est réservée aux bots.

## 4. Le jour d'ouverture

Question : « Votre « nickel » veut-il dire que les alliances restent au jour 9 ? » Réponse :
« oui »

- Décision : les alliances restent au jour 9. La lecture de l'ADR 0039 (section 4) est
  confirmée.

## 5. L'alliance pleine

Question : « Une alliance pleine refuse-t-elle les nouveaux ? » Réponse : « Oui, il faut faire
de la place par les recherches ou virer un membrer »

- Décision : une alliance pleine refuse les nouveaux.
- Décision : pour faire de la place, l'alliance monte Banc élargi, ou elle retire un membre.
- Lecture, à confirmer : retirer un membre est un pouvoir du chef (section 2), peut-être aussi
  des vice-chefs ; c'est à fixer avec les rangs d'alliance (ADR 0037, section 2).

## 6. Qui choisit la recherche conseillée

Question : « « Tous les chefs », ce sont le chef et ses vice-chefs ? » Réponse : « Oui »

Dans son message, la citation de cette question était coupée : elle commençait par « ous les
chefs ».

- Décision : le chef et ses vice-chefs choisissent la recherche conseillée. La lecture de
  l'ADR 0038 (section 4) est confirmée.

## 7. Le placement automatique

Question : « L'agent d'équilibrage propose que le jeu remplisse chaque alliance jusqu'à 50 en
commençant par la moins remplie, et que les places 51 à 70 restent pour ceux qui choisissent
d'y entrer. Sinon, les alliances les plus avancées prendraient tous les nouveaux. D'accord ? »
Réponse : « D'accord »

- Décision : le placement automatique remplit chaque alliance jusqu'à 50, en commençant par la
  moins remplie. Les places 51 à 70 sont pour ceux qui choisissent d'entrer.

## 8. Le rythme de l'arbre

Question : « L'arbre fini vers le jour 24 pour une alliance pleine et active : ça vous va, ou
le voulez-vous plus tôt, ou seulement le dernier jour ? » Réponse : « Ca me va »

- Décision : une alliance pleine et active finit l'arbre vers le jour 24. Les réglages du
  rechiffrage du 02/12/2026 (spécification, partie 6) sont gardés ; ils seront vérifiés avec
  les robots joueurs une fois l'arbre construit.

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0039.

1. Le nombre d'alliances est-il compté au jour 9, quand elles s'ouvrent ? Si de nouveaux joueurs
   arrivent après, une alliance de plus s'ouvre-t-elle ?
2. Un joueur « actif », pour le placement et pour compter les alliances : un joueur venu au
   moins une fois depuis combien de jours ? Et un joueur pas encore placé et inactif est-il
   placé plus tard, quand il revient ? (L'ADR 0039, section 1, le laissait ouvert ; la réponse
   « Il reste dans l'alliance » parle d'un joueur déjà membre.)
3. Les alliances de bots : combien ? Autant qu'il faut pour qu'un monde ait toujours le même
   nombre d'alliances en tout, ou seulement quelques-unes ? Et les deux alliances au minimum
   comptent-elles les alliances de bots (30 joueurs : une alliance de joueurs et une de bots,
   ou deux alliances de 15 joueurs) ?

Le panneau du chef, et le pouvoir de retirer un membre, seront proposés avec les rangs
d'alliance (ADR 0037, section 2).

## Conséquences

- Les huit questions de la spécification (partie 11) ont toutes une réponse ; elle reste une
  proposition tant que les trois points ci-dessus ne sont pas tranchés. Ils touchent au nombre
  d'alliances et au placement, pas à l'arbre lui-même.
- Une alliance a 50 places, 70 avec Banc élargi ; pleine, elle refuse les nouveaux.
- Le placement automatique remplit la moins remplie jusqu'à 50.
- Un monde a au moins deux alliances, et des alliances de bots complètent celles des joueurs.
- Le chef a un panneau de gestion. Qui peut retirer un membre (le chef, peut-être les
  vice-chefs : lecture, à confirmer) se décidera avec les rangs d'alliance.
- Les réglages de l'arbre du 02/12/2026 sont gardés : arbre fini vers le jour 24 pour une
  alliance pleine et active.
