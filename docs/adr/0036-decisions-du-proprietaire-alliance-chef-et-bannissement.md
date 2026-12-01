# ADR 0036 — Les décisions du propriétaire : l'alliance, le chef, les liens et le bannissement

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite sur les rangs d'alliance, les
rappels, les liens et l'avertissement (ADR 0037). En cas de récidive, c'est la cellule qui est
effacée, pas le compte. La liste « Ce qui reste à préciser pour R-139 » de l'ADR 0037 remplace
celle-ci.

## Contexte

L'ADR 0035 laissait 11 points ouverts. Le propriétaire a répondu à presque tous, en citant
chaque question. Cet ADR les reprend dans l'ordre de ses réponses.

Il n'a pas répondu à deux questions : « Les rappels : quand arrivent-ils ? » et, pour le chef
inactif, « est-il retiré s'il est inactif où qu'il vive, ou seulement s'il vit plus profond ? ».
Elles restent ouvertes.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Les 24 h sans alliance

Question : « Les 24 h sans alliance : faut-il les passer avant de pouvoir rejoindre une autre
alliance ? » Réponse : « oui »

- Décision : après avoir quitté une alliance, un joueur passe 24 h sans alliance avant de
  pouvoir en rejoindre une autre. La question n'avait qu'un choix, oui ou non : ce « oui »
  tranche (l'ADR 0034 avait noté qu'un « oui » à une question à deux choix ne tranchait pas).
- Fait : aujourd'hui, on change de bannière librement (`join` dans
  `packages/core/src/alliance.ts`), et il n'existe pas d'ordre pour quitter une alliance. Le
  test « on change gratuitement pendant un jour ; ensuite on repart de zéro »
  (`alliance.test.ts`) décrit la règle d'aujourd'hui, que celle-ci remplacera.
- Fait : aujourd'hui, un joueur sans alliance est inscrit d'office dans une bannière
  (`ensureAlliance`, appelé dans `packages/core/src/advance.ts`). Les 24 h sans alliance
  demanderont de changer cela.

## 2. La téléportation de l'étage

Question : « le jeu vous laisse-t-il choisir quand vous avez les deux liens, un ami et le
chef ? » Réponse : « oui »

- Décision : quand le joueur a les deux liens, un ami et le chef, le jeu lui laisse choisir.
  La lecture de l'ADR 0035 est confirmée.

Question : « l'endroit choisi par le jeu est-il près de la personne que vous avez choisie ? »
Réponse : « Oui, et prévenu biensur. Et que les deux soient dans la meme zone. Une fois liés,
ils monteront de zone ensemble. »

- Décision : l'endroit choisi par le jeu est près de la personne choisie. La lecture de
  l'ADR 0035 est confirmée.
- Décision : quelqu'un est « prévenu ».
- Lecture, à confirmer : c'est la personne choisie, l'ami ou le chef, qui est prévenue de
  l'arrivée du joueur. Ses mots ne disent pas qui est prévenu.
- Décision : les deux doivent être dans la même zone.
- Décision : une fois liés, les deux montent de zone ensemble.
- Ouvert : « ils monteront de zone ensemble ». Quand l'un monte, l'autre monte-t-il aussi,
  même s'il n'a pas encore ce qu'il faut pour monter ? Ou bien l'un attend-il l'autre ? Le
  lien peut-il se défaire ?

## 3. Le regroupement de l'alliance

Question : « « Tous les autres devront être liés à la même zone » : que voulez-vous dire ? »
Réponse : « Comme les amis, si on est lié à une alliance, quand on remonte dans l'océan ou que
l'on va sur la terre ferme, on a un groupement attitré dans le jeu réservé à l'alliance pour
que tous les membres à terme puissent monter »

Question : « b : tous les membres d'une alliance vivent dans la même zon » Réponse : « C'est
un peu ça l'idée oui, ça aidera pour les évènements d'alliance et les attaques et défenses
entre membres »

- Décision : comme pour les amis, quand on remonte dans l'océan ou qu'on va sur la terre
  ferme, on a « un groupement attitré dans le jeu réservé à l'alliance ».
- Décision : c'est « pour que tous les membres à terme puissent monter ». Ce regroupement
  aidera pour les événements d'alliance, et pour les attaques et les défenses entre membres.
- Lecture, à confirmer : c'est la lecture b de l'ADR 0035, avec sa nuance (« un peu ça ») :
  l'alliance n'oblige pas tous ses membres à vivre dans la même zone tout de suite. Elle a,
  dans chaque zone, un endroit réservé, où ses membres arrivent à mesure qu'ils montent.
- Fait : la « terre ferme » n'existe pas encore dans le jeu ; le monde hybride, océan et terre,
  est un cap déjà décidé.

## 4. Le chef inactif

Question : « « au bout de 24h », c'est après 24 h d'inactivité, ou un vote qui dure 24 h ? »
Réponse : « 24 h d'inactivité de sa part sur son compte, ya un vote qui dure 12 h pour que les
membres puissent vote au prochain leader parmis les 4 vis chefs (à organiser) »

- Décision : le chef est retiré après 24 h d'inactivité sur son compte.
- Décision : un vote de 12 h suit, où les membres choisissent le prochain chef parmi 4
  vice-chefs.
- Ouvert : les 4 vice-chefs sont « à organiser ». Qui les nomme, et comment ? Que fait-on s'il
  y en a moins de 4, ou aucun ?
- Fait : aujourd'hui, une bannière a un chef élu et des officiers (un officier choisit la
  technologie recommandée). Il n'y a pas de vice-chef.

Question : « qu'est-ce qu'être « inactif » ? » Réponse : « Ne pas s'être connecté sur son
jeu »

- Décision : être inactif, c'est ne pas s'être connecté au jeu.

## 5. Les comptes multiples

Question : « le bannissement est-il automatique, ou décidé par vous après le signalement ? »
Réponse : « Bannissement automatique puis l'annulation de la décision sera faite par moi le
cas échéant. »

- Décision : le bannissement est automatique. Le propriétaire peut l'annuler, au cas par cas.

Question : « que perd un compte banni ? » Réponse : « Il se retrouve téléporté à la première
zone et des monstre leviathans de la dernière zone l'attaque en boucle jusqu'à ce qu'il n'ai
plus une troupe. » / « Si récidive alors tous les comptes sont delete du server. »

- Décision : un compte banni est envoyé dans la première zone. Des léviathans de la dernière
  zone l'attaquent en boucle, jusqu'à ce qu'il n'ait plus une seule troupe.
- Décision : en cas de récidive, les comptes sont effacés du serveur.
- Fait : ces attaques sont des combats. La règle B-25 (ADR 0018, D1) interdit le tirage au sort
  dans un combat : elles se décideront donc par la puissance, comme les autres.
- Lecture, à confirmer : « tous les comptes », ce sont tous les comptes de la personne qui
  triche.
- Fait : effacer un compte est un effacement de données de joueurs. L'ADR 0027 garde le compte
  pour toujours et dit qu'« Un autre effacement demandera un autre accord ».
- Lecture, à confirmer : sa phrase vaut accord écrit pour cet effacement-là.
- Ouvert : comme le bannissement est automatique, la punition (les léviathans) tombe-t-elle tout
  de suite, avant qu'il ait pu l'annuler ? S'il annule, rend-on au joueur ses troupes ?
- Ouvert : qu'est-ce qu'une récidive : un nouveau compte multiple, après un premier
  bannissement ?

## 6. Les dons à l'alliance

Question : « « Ni dons » : cela vise-t-il seulement les dons entre joueurs ? Les dons aux
technologies de l'alliance, qui existent aujourd'hui, restent-ils ? » Réponse : « Oui c'est un
espace dédié dans les menus de l'alliance pour donner des rss afin qu'elle progresse sur ses
recherches, exemple avoir plus de membres. Il faut un arbre d'alliance quoi comme dans ROC (le
jeu) »

- Décision : « Ni dons » vise les dons entre joueurs. Les dons à l'alliance restent : la
  lecture de l'ADR 0035 est confirmée.
- Décision : ils se font dans un espace dédié, dans les menus de l'alliance. On y donne des
  ressources pour que l'alliance progresse dans ses recherches.
- Décision : il faut un arbre d'alliance. Une recherche peut, par exemple, donner plus de
  membres.
- Proposition, pas de lui : prendre de « comme dans ROC (le jeu) » l'idée d'un arbre, et
  faire notre propre arbre, sans copier celui d'un autre jeu. À lui faire confirmer.
- Fait : aujourd'hui, l'alliance a 9 technologies, en trois branches (croissance, conquête,
  rempart), jusqu'au niveau 5 (`alliance.techs` dans `packages/data/src/balance.ts`). Le
  recrutement d'office ne place un joueur que dans un banc de moins de 20 humains
  (`benchHumans`) ; changer de bannière n'est pas limité ; aucune technologie ne change ce
  nombre.

## 7. Le mois de test

Question : « est-ce la première saison que vous ouvrirez ? » et « la boutique elle-même
vient-elle aussi après le lancement en réel ? » Réponse : « oui et oui »

- Décision : le mois de test (« beta test ») est la première saison qu'il ouvrira.
- Décision : la boutique elle-même vient après le lancement en réel. Elle ne fait pas partie de
  R-139. La lecture de l'ADR 0035 est confirmée.

## 8. Le « stock »

Question : « garde-t-il aussi les accélérateurs ? » et « le lien des rappels y mène-t-il ? »
Réponse : « oui et oui »

- Décision : le « stock » garde aussi les accélérateurs.
- Décision : le lien des rappels mène au « stock ». Les deux lectures de l'ADR 0035 sont
  confirmées.

## 9. Les apparences

Question : « une apparence peut-elle aussi s'obtenir avec les ressources du jeu, ou seulement
en argent réel ? » Réponse : « ça sera seulement en argent réel »

- Décision : une apparence de la boutique s'obtient seulement en argent réel. Les cellules du
  podium restent hors de la boutique (ADR 0035).

Question : « sont-elles proposées à chaque début de saison ? » et « toute apparence achetée
reste-t-elle sur le compte ? » Réponse : « Oui et oui »

- Décision : des apparences de saison sont proposées à chaque début de saison.
- Décision : toute apparence achetée reste sur le compte. Les lectures de l'ADR 0035 sont
  confirmées.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0035.

1. Les rappels : quand arrivent-ils ?
2. Le chef inactif : est-il retiré s'il est inactif où qu'il vive, ou seulement s'il vit plus
   profond ?
3. Les 4 vice-chefs : qui les nomme, et comment ? Que fait-on s'il y en a moins de 4 ?
4. « Une fois liés, ils monteront de zone ensemble » : quand l'un monte, l'autre monte-t-il
   aussi, ou l'un attend-il l'autre ? Le lien peut-il se défaire ?
5. « prévenu biensur » : qui est prévenu, la personne choisie ou le joueur qui arrive ?
6. Le regroupement de l'alliance : un endroit réservé dans chaque zone, où les membres arrivent
   à mesure qu'ils montent ?
7. Le compte banni : la punition tombe-t-elle tout de suite, avant que vous puissiez
   l'annuler ? Si vous annulez, rend-on ses troupes au joueur ?
8. La récidive : qu'est-ce qu'une récidive ? « Tous les comptes », ce sont ceux de la personne
   qui triche ? Votre phrase vaut-elle accord pour effacer ces comptes ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139. L'arbre d'alliance et le monde de la terre ferme sont des chantiers à part, hors R-139 ;
pour l'arbre, la proposition de faire notre propre arbre, sans copier un autre jeu, reste à lui
faire confirmer.

## Conséquences

- Quitter une alliance, puis passer 24 h sans alliance : une mécanique nouvelle. L'inscription
  d'office dans une bannière devra en tenir compte.
- Quelqu'un est prévenu (qui : point 5) ; deux joueurs liés vivent dans la même zone et
  montent ensemble : une mécanique nouvelle, à préciser (point 4).
- L'alliance a un groupement attitré, réservé à elle, quand on monte : une mécanique nouvelle,
  à préciser (point 6).
- Un chef retiré après 24 h sans connexion (tout chef, ou seulement plus profond : à confirmer,
  point 2), puis un vote de 12 h entre 4 vice-chefs : des
  mécaniques nouvelles (vice-chefs, vote limité dans le temps).
- Les comptes multiples sont bannis automatiquement, punis par les léviathans, puis effacés en
  cas de récidive : une mécanique nouvelle du serveur. L'effacement demande l'accord écrit du
  propriétaire (point 8) avant d'être construit.
- Un arbre d'alliance, avec des recherches financées par les dons des membres.
- Le « stock » réunit les téléportations, les accélérateurs et les coffres pas encore ouverts.
