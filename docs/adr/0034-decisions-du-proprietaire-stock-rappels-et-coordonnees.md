# ADR 0034 — Les décisions du propriétaire : la téléportation de l'étage, les rappels, le « stock » et les coordonnées

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite sur la boutique, le chef, le
« stock » et la téléportation de l'étage (ADR 0035). La liste « Ce qui reste à préciser pour
R-139 » de l'ADR 0035 remplace celle-ci.

## Contexte

Les ADR 0032 et 0033 laissaient des points ouverts. Le propriétaire a répondu à quatre d'entre
eux. Il a cité, pour trois d'entre eux, une ligne courte de notre dernier message, qui renvoyait aux
questions complètes du message d'avant. Voici les deux formes, telles qu'on les lui a écrites.

Lignes courtes qu'il a citées :

- « les 24 h sans alliance ; »
- « où mène la téléportation de l'étage ; »
- « les coordonnées dès l'ouverture de la saison. »

Questions complètes du message d'avant :

- « Les 24 h sans alliance : faut-il les passer pour pouvoir changer d'alliance, ou seulement
  pour recevoir la nouvelle téléportation ? Aujourd'hui, on passe d'une alliance à l'autre d'un
  coup. »
- « La téléportation de l'étage : où mène-t-elle, puisqu'elle ne mène pas près du chef ? »
- « Les rappels : » avec trois sous-questions : « valent-ils pour les deux téléportations ? » ;
  « disent-ils où trouver la téléportation ? » ; « arrivent-ils par la messagerie du jeu, par
  le téléphone, ou par les deux, et à quel moment ? »
- « Les coordonnées : « Dès le jour où elle ouvre », c'est bien dès l'ouverture de la
  saison ? »

Sur les rappels, il a écrit une phrase sans citer de question.

Il n'a pas encore répondu aux questions sur la boutique d'apparences (ADR 0033), ni sur le chef
dans une autre zone (ADR 0032).

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## Les 24 h sans alliance

Réponse : « oui »

- La question offrait deux choix : passer 24 h sans alliance pour pouvoir changer d'alliance,
  ou seulement pour recevoir la nouvelle téléportation. Un « oui » ne dit pas lequel.
- Rien n'est décidé de plus que dans l'ADR 0032. La question lui est reposée, en une seule
  question qui se répond par oui ou non (point 2 de la liste).

## La téléportation de l'étage

Réponse : « Aléatoirement si pas de lien avec un allié ou un chef »

- Décision : si le joueur n'a de lien ni avec un allié ni avec un chef, la téléportation de
  l'étage le mène à un endroit pris au hasard.
- Lecture, à confirmer : cet endroit est dans la zone où il vient de monter.
- Lecture, à confirmer : s'il a un lien avec un allié ou un chef, elle le mène près de lui. Il
  avait dit qu'elle n'a « Aucune liaison » avec l'alliance (ADR 0032) : on lit que l'alliance
  n'est pas nécessaire pour l'avoir, mais qu'elle compte pour savoir où elle mène.
- Fait : ce hasard ne touche pas à la règle B-25. Celle-ci interdit le tirage au sort dans un
  affrontement (ADR 0018, D1), pas dans le choix d'un endroit.
- Le moteur est déterministe (B-19) : ce hasard sera donc semé, avec `createRng`, comme celui
  qui place déjà les cellules.

## Les rappels et le « stock »

Phrase : « rappels par messages, il faut un espace genre "stock" à ouvrir »

- Décision : les rappels arrivent par des messages.
- Décision : il faut un espace, une sorte de « stock », que le joueur ouvre.
- Lecture, à confirmer : les messages sont ceux de la messagerie du jeu (ADR 0029). Il n'a pas
  dit si une notification sur le téléphone s'y ajoute.
- Lecture, à confirmer : ce « stock » garde les téléportations reçues, et le lien direct des
  rappels (ADR 0032) y mène.
- Fait : aujourd'hui, les récompenses arrivent dans des coffres, qu'on ouvre en touchant
  « Coffres à ouvrir » (`guide.chests` dans `packages/data/src/i18n/fr/guide.ts`). Les
  accélérateurs sont gardés en nombre, sans écran à eux (`boosts` dans
  `packages/core/src/types/state.ts`). Aucun écran ne regroupe ce que le joueur possède.

## Les coordonnées

Réponse : « oui »

- Décision : les coordonnées sont sur la carte dès l'ouverture de la saison. Elles sont donc à
  construire avant que le propriétaire ouvre la première vraie saison.
- La lecture de l'ADR 0032 est donc confirmée.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0033.

1. La boutique d'apparences :
   - « Non » : la boutique exclut-elle les échanges entre joueurs et les achats avec les
     ressources du jeu ?
   - les apparences se paient-elles en argent réel ?
   - est-ce un onglet du jeu, et non un lieu de la carte ?
   - « "on montre" les apparences » : l'onglet présente ce qu'on peut avoir, ou les joueurs y
     montrent les leurs ?
   - une apparence change-t-elle seulement l'aspect, sans aucun avantage ?
   - les cellules du podium restent-elles hors de la boutique ?
   - que mettriez-vous dedans ?
   - vient-elle avec la fin de saison, ou plus tard ?
2. Les 24 h sans alliance : faut-il passer 24 h sans alliance avant de pouvoir en rejoindre une
   autre ? (Si non, les 24 h servent seulement à recevoir la nouvelle téléportation.)
3. La téléportation de l'étage :
   - l'endroit pris au hasard est-il dans la zone où l'on vient de monter ?
   - avec un lien avec un allié ou un chef, mène-t-elle près de lui ? Près duquel, s'il y a
     les deux ?
   - un « lien avec un allié ou un chef », est-ce être dans la même alliance, ou autre chose
     (par exemple un ami venu avec lui, ADR 0029) ?
4. Les rappels et le « stock » :
   - les rappels valent-ils pour les deux téléportations ? Quand arrivent-ils ?
   - les rappels disent-ils où trouver la téléportation (« et ou le trouver », ADR 0032) ?
   - par la messagerie du jeu seulement, ou aussi par une notification sur le téléphone ?
   - que garde le « stock » : les téléportations seulement, ou aussi les accélérateurs et les
     coffres ? Le lien direct des rappels y mène-t-il ?
5. Le chef dans une autre zone :
   - « il » est-il bien le joueur, qui peut se téléporter dès qu'il a remonté jusqu'à la zone
     du chef ?
   - si le joueur ne peut pas encore y remonter, les 3 jours continuent-ils de courir ?
   - que fait-on si le chef vit dans une zone plus profonde ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- La téléportation de l'étage mène au hasard quand le joueur n'a ni allié ni chef. Le hasard
  vient du moteur, semé, comme pour le placement des cellules.
- Un nouvel espace du jeu, le « stock », que le joueur ouvre. Les rappels arrivent par
  messages.
- Les coordonnées sur la carte sont à livrer avant la première vraie saison.
