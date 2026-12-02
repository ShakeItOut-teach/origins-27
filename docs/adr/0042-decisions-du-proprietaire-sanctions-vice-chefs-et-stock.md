# ADR 0042 — Les décisions du propriétaire : les sanctions, les vice-chefs et le point rouge du stock

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

Mise à jour du 02/12/2026 : le propriétaire a répondu ensuite aux points 1 à 4 et 6 (ADR 0043). La
liste « Ce qui reste à préciser pour R-139 » de l'ADR 0043 remplace celle-ci.

## Contexte

L'ADR 0037 laissait 11 points ouverts. Le propriétaire a répondu à chacun, en citant nos
questions une par une. Cet ADR reprend ses réponses dans l'ordre où il les a données.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. L'inscription d'office

Question : « Si oui, comment cela va-t-il avec les 24 h sans alliance ? » Réponse : « Ce n'est
valide que pour la première alliance du joueur. ensuite ils choisissent »

- Décision : l'inscription d'office reste, mais seulement pour la première alliance du joueur.
  Ensuite, les joueurs choisissent. La lecture de l'ADR 0037 (section 1) est confirmée.
- Lecture, à confirmer : un joueur qui quitte son alliance n'est plus jamais inscrit d'office.
  Après les 24 h sans alliance (ADR 0036), il en choisit une, et il peut rester sans alliance
  tant qu'il n'en choisit pas.
- Fait : aujourd'hui, `ensureAlliance` (`packages/core/src/alliance.ts`) inscrit d'office tout joueur sans alliance qui a atteint le palier 9 (`alliance.tier`), chaque fois que le moteur avance. Il faudra le limiter à la première.

## 2. Le chef inactif

Question : « Le chef inactif : est-il retiré où qu'il vive, ou seulement s'il vit dans une zone
plus profonde ? » Réponse : « Il est rétrogradé puis le nouveau chef choisira son sort. Il reste
en bas de l'échelle de l'alliance. »

- Décision : le chef inactif est rétrogradé. Il reste dans l'alliance, au rang le plus bas.
- Décision : le nouveau chef « choisira son sort ».
- Lecture, à confirmer : cela vaut où qu'il vive ; sa réponse ne parle pas de zone.
- Lecture, à confirmer : « son sort », c'est le garder dans l'alliance ou l'en exclure.

## 3. Les vice-chefs

Question : « « au bout de 2 h » : 2 h après quoi ? » Réponse : « que les alliances soient
crées »

- Décision : les vice-chefs sont nommés automatiquement 2 h après la création de l'alliance.
- Fait : aujourd'hui, les six bannières existent dès l'ouverture de la saison, et un joueur les
  rejoint quand les alliances s'ouvrent pour lui (palier 9, `alliance.tier` dans
  `packages/data/src/balance.ts`).

Question : « le « niveau de connexion », est-ce le fait de se connecter souvent ? » Réponse :
« oui, régularité fait puissance dans ce jeu... »

- Décision : le « niveau de connexion », c'est la régularité : les membres qui se connectent le
  plus souvent deviennent vice-chefs.

Question : « que fait-on s'il y en a moins de 4 ? » Réponse : « On laisse plus de temps à
l'alliance et quand il y en a plus de 10 membres ça donne automatiquement les vices chefs. »

- Décision : si l'alliance n'a pas assez de membres, on lui laisse plus de temps. Quand elle a
  plus de 10 membres, les vice-chefs sont nommés automatiquement.
- Lecture, à confirmer : une alliance de 10 membres ou moins n'a pas de vice-chef ; les
  vice-chefs sont nommés à 2 h si elle a déjà plus de 10 membres, sinon dès qu'elle les a.
- Ouvert : sans vice-chef, le vote qui remplace un chef inactif (« parmis les 4 vis chefs »,
  ADR 0036) ne peut pas avoir lieu. Que fait-on alors ?

## 4. Le compte banni

Question : « les léviathans attaquent-ils tout de suite, avant que vous puissiez annuler ? »
Réponse : « Oui »

- Décision : les léviathans attaquent tout de suite, sans attendre que le propriétaire ait pu
  annuler.

Question : « si vous annulez, le joueur récupère-t-il ses troupes ? » Réponse : « On peut avoir
le choix de le faire oui »

- Décision : quand le propriétaire annule le bannissement, il peut choisir de rendre ses troupes
  au joueur, ou non.

## 5. Le groupement de l'alliance

Question : « Le groupement de l'alliance : est-ce un endroit réservé dans chaque zone, où les
membres arrivent à mesure qu'ils montent ? » Réponse : « Les membres arrivent à mesure qu'ils
montent »

- Décision : les membres arrivent dans le groupement de l'alliance à mesure qu'ils montent.
- Lecture, à confirmer : il y a un groupement de l'alliance dans chaque zone où ses membres
  montent ; sa réponse ne reprend pas « dans chaque zone ».

## 6. Qui est prévenu

Question : « qui est prévenu, la personne choisie ou le joueur qui arrive ? » Réponse : « la
personne choisie »

- Décision : c'est la personne choisie, l'ami ou le chef, qui est prévenue de l'arrivée du
  joueur. La lecture de l'ADR 0036 est confirmée.

## 7. L'ordre des sanctions

Question : « est-ce bien un avertissement à la première tricherie, le bannissement à la
deuxième, puis l'effacement de la cellule en cas de récidive ? » Réponse : « Avertissement, puis
rétrogradation de zone avec attaques de léviathans surpuissants avec une fenetre de pop up qui
apparait à sa connection pour lui expliquer ce qui s'est passé et pourquoi et la qui explique la
prochaine récidive : Suppression cellule pure et simple. »

- Décision : la première sanction est un avertissement.
- Décision : la deuxième est une « rétrogradation de zone avec attaques de léviathans
  surpuissants ».
- Décision : à sa connexion, le joueur voit une fenêtre qui lui explique ce qui s'est passé et
  pourquoi, et qui lui dit ce que coûtera la prochaine récidive.
- Décision : à la récidive suivante, c'est la « Suppression cellule pure et simple ».
- Lecture, à confirmer : la deuxième sanction est le bannissement de l'ADR 0036, et la
  « rétrogradation de zone » est le retour à la première zone qu'il décrivait (« téléporté à la
  première zone »). Ou bien le joueur descend-il seulement d'une zone ?
- Rappel : les combats restent sans hasard (ADR 0018) ; « surpuissants » se règle par la
  puissance des léviathans.

## 8. Les comptes qui servent à nourrir les autres

Question : « sont-ils supprimés sans avertissement et sans léviathans ? » Réponse : « oui »

- Décision : les comptes qui servent à nourrir les autres sont sanctionnés sans avertissement
  et sans léviathans.

Question : « « supprimer », est-ce effacer leur cellule, et non leur compte ? » Réponse : « oui
cellules. Si récidive, compte pour les "nourrissière" »

- Décision : pour ces comptes, « supprimer » veut dire effacer leur cellule.
- Décision : en cas de récidive, ce sont les comptes « nourrissière » eux-mêmes qui sont
  supprimés.
- Ouvert : supprimer un compte est un autre effacement que celui de l'ADR 0027, qui garde le
  compte et dit : « Un autre effacement demandera un autre accord ». Sa phrase vaut-elle son
  accord écrit pour effacer ces comptes ? Rien ne sera construit pour cet effacement avant son
  « oui » clair.

## 9. L'accord pour effacer la cellule d'un tricheur

Question : « L'effacement de la cellule d'un tricheur : votre réponse vaut-elle votre accord
écrit ? Rien ne sera construit pour cet effacement avant votre « oui » clair. » Réponse :
« oui. »

- Décision : c'est son accord écrit pour effacer la cellule d'un joueur qui récidive (section 7).
- Lecture, à confirmer : ce « oui » vaut aussi pour effacer la cellule des comptes qui servent à
  nourrir les autres (section 8), qui sont ceux de la personne qui triche (ADR 0037).

## 10. Les rappels et le point rouge du stock

Question : « Les rappels : « quand on obtient la chose » : seulement une téléportation, ou tout
ce qui arrive dans le « stock » ? » Réponse : « Plus particulièrement les téléportations. Il est
possible d'ajouter un effet qui montre où vont les objets avec l'apparition d'un petit point sur
le stock (type notif point rouge) et qui montre aussi avec un point rouge dans le stock ce qui
est nouveau. Il faut le voir pour que le point rouge disparaisse »

- Décision : les rappels portent « Plus particulièrement » sur les téléportations.
- Lecture, à confirmer : un petit point rouge apparaît sur le stock quand un objet y arrive.
- Lecture, à confirmer : dans le stock, un point rouge marque ce qui est nouveau. Il disparaît seulement
  quand le joueur a vu l'objet.
- Lecture, à confirmer : « Il est possible d'ajouter » vaut une demande : on ajoute cet effet.
- Lecture, à confirmer : « un effet qui montre où vont les objets », c'est un petit mouvement qui
  montre l'objet partir vers le stock, en plus du point rouge.
- Lecture, à confirmer : les autres objets du stock n'ont pas de rappel ; le point rouge suffit.

## 11. Les rangs d'alliance

Question : « Les rangs d'alliance : quand nous vous aurons proposé des rangs, lesquels
garderez-vous ? » Réponse : « 4 au total, ensuite ça sera les noms qui seront intéressants à
voir et à choisir »

- Décision : il y a 4 rangs d'alliance au total.
- Décision : ce qui compte ensuite, ce sont leurs noms, « à voir et à choisir ».
- Ouvert : ces 4 rangs comptent-ils le chef et les simples membres ?
- Ouvert : qui choisit les noms : lui, parmi les noms que nous proposerons, ou chaque alliance ?

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0037.

1. Après sa première alliance, un joueur sans alliance peut-il le rester tant qu'il n'en choisit
   pas une ?
2. Le chef inactif rétrogradé : cela vaut-il où qu'il vive ? « Choisira son sort » : le garder
   ou l'exclure ?
3. Une alliance de 10 membres ou moins n'a-t-elle aucun vice-chef ? Et sans vice-chef, comment
   remplace-t-on un chef inactif ?
4. La deuxième sanction : le joueur retourne-t-il à la première zone, ou descend-il d'une seule
   zone ?
5. Les comptes « nourrissière » qui récidivent : votre phrase vaut-elle votre accord écrit pour
   effacer ces comptes ? Et votre « oui » pour effacer une cellule vaut-il aussi pour leurs
   cellules ?
6. Le groupement de l'alliance : y en a-t-il un dans chaque zone où ses membres montent ?
7. Le point rouge du stock : voulez-vous qu'on l'ajoute ? L'effet que vous décrivez, c'est l'objet qu'on voit partir vers le stock ? Les
   objets autres que les téléportations ont-ils seulement le point rouge, sans rappel ?
8. Les 4 rangs : comptent-ils le chef et les simples membres ? Qui choisit leurs noms ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139. L'arbre d'alliance et le monde de la terre ferme sont des chantiers à part, hors R-139.

## Conséquences

- L'inscription d'office ne vaut que pour la première alliance d'un joueur : `ensureAlliance`
  devra changer.
- Le chef inactif est rétrogradé au rang le plus bas, et le nouveau chef décide de son sort.
- Les vice-chefs sont nommés selon la régularité de connexion, 2 h après la création de
  l'alliance, et quand elle a plus de 10 membres (à confirmer, point 3).
- Les sanctions d'un tricheur : un avertissement, puis la rétrogradation de zone avec des
  léviathans surpuissants et une fenêtre d'explication, puis l'effacement de la cellule. Son
  accord écrit pour cet effacement est donné. Le propriétaire peut annuler le bannissement et
  choisir de rendre les troupes.
- Les comptes qui nourrissent les autres perdent leur cellule sans avertissement, une fois son accord confirmé (point 5) ; leur suppression en cas de récidive attend aussi son accord clair (point 5).
- Le stock a un point rouge pour ce qui est nouveau (à confirmer, point 7) ; les rappels visent surtout les
  téléportations.
- 4 rangs d'alliance ; leurs noms restent à proposer et à choisir.
