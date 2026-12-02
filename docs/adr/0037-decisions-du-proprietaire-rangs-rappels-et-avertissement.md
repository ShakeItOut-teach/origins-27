# ADR 0037 — Les décisions du propriétaire : les rangs d'alliance, les rappels, les liens et l'avertissement

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 02/12/2026 : le propriétaire a répondu aux 11 points ouverts (ADR 0042). La
liste « Ce qui reste à préciser pour R-139 » de l'ADR 0042 remplace celle-ci.

## Contexte

L'ADR 0036 laissait 8 points ouverts, et notre message au propriétaire résumait ses
décisions. Il a répondu en citant des morceaux de ce message. Cet ADR reprend ses réponses
dans l'ordre où il les a données.

Il n'a pas répondu à quatre points de la liste de l'ADR 0036 : le point 2 (le chef inactif,
où qu'il vive ?), le point 5 (« prévenu biensur » : qui est prévenu ?), le point 6 (le
groupement de l'alliance, un endroit réservé dans chaque zone ?) et le point 7 (la punition
tombe-t-elle avant qu'il puisse l'annuler ? rend-on les troupes ?). Ils restent ouverts.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. L'inscription d'office dans une alliance

Il cite « il faudra changer cela. » et répond : « non »

- Le passage cité disait : « Aujourd'hui, le jeu place d'office dans une alliance un joueur
  qui n'en a pas : il faudra changer cela. »
- Lecture, à confirmer : son « non » veut dire qu'il ne faut pas changer cela : l'inscription
  d'office reste.
- Ouvert : comment l'inscription d'office et les 24 h sans alliance (ADR 0036) vont-elles
  ensemble ? Par exemple : le joueur qui quitte son alliance reste 24 h sans alliance, puis le
  jeu l'inscrit d'office s'il n'en a pas choisi une ; ou l'inscription d'office ne vaut que
  pour un nouveau joueur.
- Fait : l'inscription d'office passe par `ensureAlliance` (`packages/core/src/alliance.ts`),
  appelé dans `packages/core/src/advance.ts`.

## 2. Les rangs d'alliance

Il cite « Les vice-chefs n'existent pas encore » et répond : « Créons des rangs d'alliance et
des pouvoirs liés à cela. Quelque chose de typique »

- Décision : on crée des rangs d'alliance, chacun avec ses pouvoirs.
- Lecture, à confirmer : « Quelque chose de typique », ce sont des rangs et des pouvoirs qu'on
  trouve d'habitude dans ce genre de jeu.
- Proposition, pas de lui : les agents lui proposeront ces rangs et ces pouvoirs, sans copier un
  jeu en particulier ; il choisira.
- Fait : aujourd'hui, une bannière a un chef élu et des officiers, qui choisissent la
  technologie recommandée (`officerPoints` dans `packages/data/src/balance.ts`).

## 3. L'avertissement avant le bannissement

Il cite « le bannissement est automatique, et vous pouvez l'annuler ; » et répond : « Un
premier avertissement avant »

- Décision : avant le bannissement, le joueur reçoit un premier avertissement.
- Lecture, à confirmer : la première tricherie vaut un avertissement, la suivante un
  bannissement, et une récidive (section 8) l'effacement de la cellule.

## 4. L'arbre d'alliance

Il cite « hors de la fin de saison. » et répond : « Oui, on le lance ici ou dans un autre
chat ? »

- Décision : l'arbre d'alliance est hors de la fin de saison (R-139).
- Fait : il a choisi de lancer l'arbre dans une session à part (« Concevoir l'arbre
  d'alliance »). Elle écrit une proposition, sans code.

## 5. Les rappels

Question : « Les rappels : quand arrivent-ils ? » Réponse : « Quand on obtient la chose et
quand on se reconnecte le lendemain et le surlendemain. »

- Décision : un rappel arrive « quand on obtient la chose », puis à la reconnexion le
  lendemain, et à la reconnexion le surlendemain.
- Lecture, à confirmer : « la chose », c'est la téléportation. Ou bien tout ce qui arrive dans
  le « stock », qui garde aussi les accélérateurs et les coffres (ADR 0036) ?

## 6. Les vice-chefs

Question : « Les 4 vice-chefs : qui les nomme, et comment ? Que fait-on s'il y en a moins de
4 ? » Réponse : « automatique au bout de 2 h en fonction du niveau de connexion. Le chef peut
modifier cela et seulement lui »

- Décision : les vice-chefs sont nommés automatiquement, « au bout de 2 h », selon le « niveau
  de connexion ».
- Décision : le chef peut changer ce choix, et lui seul.
- Lecture, à confirmer : le « niveau de connexion », c'est l'assiduité : les membres qui se
  connectent le plus deviennent vice-chefs.
- Ouvert : « au bout de 2 h » de quoi ? Après la création de l'alliance, après l'arrivée d'un
  membre, ou après qu'une place de vice-chef s'est libérée ?
- Ouvert : il n'a pas répondu à « Que fait-on s'il y en a moins de 4 ? ».

## 7. Le lien entre deux joueurs

Question : « « Ils monteront de zone ensemble » : quand l'un monte, l'autre monte-t-il aussi,
ou l'un attend-il l'autre ? Le lien peut-il se défaire ? » Réponse : « Alors ce lien c'est
juste pour se rejoindre dans une meme zone quand l'autre décide de monter aussi il payera
aussi et sera localisé à ses côtés, c'est tout. on peut dire que nous ne sommes plus amis oui
dans un coin "amis" »

- Décision : le lien sert seulement à se retrouver dans la même zone. Quand l'autre décide de
  monter lui aussi, il paie aussi la montée, et il est placé à côté du premier.
- Décision : personne ne monte à la place de l'autre. Cela précise « ils monteront de zone
  ensemble » (ADR 0036).
- Décision : le lien peut se défaire. Dans un coin « amis », on peut dire qu'on n'est plus
  amis.
- Fait : il n'y a pas aujourd'hui de liste d'amis dans le jeu. Donner l'identifiant d'un ami
  à l'inscription est décidé (ADR 0027), pas encore construit.

## 8. Les comptes de la personne qui triche

Question : « « tous les comptes », ce sont ceux de la personne qui triche ? » Réponse : « oui,
sans delai il est possible de supprimer les comptes qui sont là pour nourrir les autres. »

- Décision : « tous les comptes », ce sont ceux de la personne qui triche. La lecture de
  l'ADR 0036 est confirmée.
- Décision : les comptes qui servent à nourrir les autres peuvent être supprimés « sans
  delai ».
- Ouvert : ces comptes-là passent-ils sans avertissement ni léviathans ? Et « supprimer » veut-il
  dire, comme pour la récidive (section 9), effacer leur cellule et non leur compte ?

Question : « qu'appelle-t-on une récidive ? » Réponse : « c'est ré ittérer une tricherie du
même genre »

- Décision : une récidive, c'est recommencer une tricherie du même genre.

## 9. Ce qui est effacé

Question : « votre phrase vaut-elle votre accord pour effacer ces comptes ? Effacer des
données de joueurs demande votre accord écrit. » Réponse : « Pas le compte, la cellule du
server »

- Décision : en cas de récidive, on n'efface pas le compte, mais la cellule, sur le serveur.
  Cela corrige l'ADR 0036 (« les comptes sont effacés du serveur ») : le compte reste, comme le
  veut l'ADR 0027.
- Lecture, à confirmer : sa réponse vaut accord écrit pour effacer la cellule d'un joueur qui
  récidive. Rien ne sera construit pour cet effacement avant son « oui » clair.
- Fait : la cellule est la partie du joueur pendant la saison. L'ADR 0027 efface déjà la partie
  figée 30 jours après la saison ; effacer la cellule d'un tricheur pendant la saison est un
  autre effacement.

## 10. L'arbre d'alliance : notre propre arbre

Question : « Une proposition de notre part : pour l'arbre d'alliance, vous avez cité « ROC ».
Nous en prendrions l'idée d'un arbre, mais en créant le nôtre, sans copier un autre jeu.
Êtes-vous d'accord ? » Réponse : « Oui biensur. »

- Décision : on crée notre propre arbre d'alliance, sans copier un autre jeu. La proposition de
  l'ADR 0036 est acceptée.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0036.

1. L'inscription d'office : votre « non » veut-il dire qu'elle reste ? Si oui, comment va-t-elle
   avec les 24 h sans alliance ?
2. Le chef inactif : est-il retiré où qu'il vive, ou seulement s'il vit plus profond ?
3. Les vice-chefs : « au bout de 2 h » de quoi ? Le « niveau de connexion », est-ce
   l'assiduité ? Que fait-on s'il y en a moins de 4 ?
4. « prévenu biensur » : qui est prévenu, la personne choisie ou le joueur qui arrive ?
5. Le groupement de l'alliance : un endroit réservé dans chaque zone, où les membres arrivent
   à mesure qu'ils montent ?
6. Le compte banni : les léviathans attaquent-ils tout de suite, avant que vous puissiez
   annuler ? Si vous annulez, le joueur récupère-t-il ses troupes ?
7. L'avertissement : première tricherie = avertissement, deuxième = bannissement, récidive =
   effacement de la cellule ?
8. Les comptes qui nourrissent les autres : supprimés sans avertissement ni léviathans ?
   « Supprimer », c'est effacer leur cellule, pas leur compte ?
9. L'effacement de la cellule d'un tricheur : votre réponse vaut-elle accord écrit ?
10. Les rappels : « quand on obtient la chose » : seulement une téléportation, ou tout ce qui
    arrive dans le « stock » ?
11. Les rangs d'alliance : nous vous proposerons des rangs et des pouvoirs habituels ;
    lesquels gardez-vous ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139. L'arbre d'alliance et le monde de la terre ferme sont des chantiers à part, hors R-139.

## Conséquences

- L'inscription d'office reste, si la lecture est confirmée ; elle devra aller avec les 24 h
  sans alliance (point 1).
- Des rangs d'alliance, avec leurs pouvoirs, sont à concevoir ; les vice-chefs sont nommés
  automatiquement, et seul le chef peut changer ce choix.
- Un avertissement précède le bannissement d'un tricheur. En cas de récidive, c'est la cellule
  qui est effacée, pas le compte, et seulement après un accord clair (point 9).
- Les rappels arrivent à l'obtention, puis aux reconnexions du lendemain et du surlendemain.
- Le lien entre deux joueurs sert à se retrouver dans la même zone ; chacun paie sa montée.
  Un coin « amis » permet de défaire le lien : une liste d'amis nouvelle.
- L'arbre d'alliance est conçu dans une session à part, en notre propre arbre.
