# ADR 0026 — Les réponses du propriétaire aux 16 questions de la fin de saison

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu le même jour aux points restés ouverts
(ADR 0027). La liste « Ce qui reste à préciser pour R-139 » de l'ADR 0027 remplace celle-ci.

## Contexte

La spécification de la fin de saison (`docs/specs/2026-11-30-fin-de-saison-design.md`, tâche
R-139) se termine par 16 questions au propriétaire (partie 12). On les lui a résumées en
français simple, chacune avec une proposition. Il a répondu le 01/12/2026, question par
question, en citant à chaque fois la question résumée. Il a répondu à 13 questions sur 16 ;
les questions 11, 12 et 15 n'ont pas de réponse.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer. Les numéros sont ceux de la partie 12
de la spécification.

## Les réponses

**1. L'heure de fermeture.** Question citée : la saison 1 ferme le 20/12 à l'heure où elle a
commencé, heure inconnue qui peut tomber la nuit. Réponse : « Il n'y a aucun joueur réel
actuel, on commencera le server quand on sera prêt ok ? »

- Décision : aucune vraie saison n'est en cours. La date du 20/12 n'est plus une échéance. Le
  serveur ouvrira sa première vraie saison quand le jeu sera prêt.
- Lecture, à confirmer : la date d'ouverture sera choisie par le propriétaire ; avec la réponse
  3, ce sera un 1er du mois.
- Ouvert : l'heure d'ouverture et de fermeture (la nuit ou non).

**2. Les choix affichés sous chaque organisme du podium.** Réponse : « Oui, Même si j'aimerais
que l'on rende l'obtention d'un APEX en particulier très aléatoire, avec beaucoup de chemins
possibles qui ne mènent pas au même. Exemple, 6 recherches dans une branche X + 12 dans une Y
et 14 dans une Z forme le T rex. En gros, l'idée c'est que ce soit difficile de trouver la
bonne combinaison, avoir un lien entre la réalité (on donne pas le nom d'une recherche de type
digestion du bois et qu'il finisse en tyrex je ne sais pas si c'est clair ?) » Puis, dans un
second message sur la même question : « Poour le reste c'est ok dans l'idée on verra ce que ça
donne. »

- Décision : la liste proposée est acceptée (lignée, deux familles de gènes les plus fortes,
  mutations dans l'ordre, zone, niveau du Noyau, jour de sortie des eaux).
- Souhait nouveau, hors R-139 : l'APEX obtenu dépend d'une combinaison de recherches dans
  plusieurs branches, avec beaucoup de chemins, difficile à trouver, et cohérente avec le vivant
  (une recherche sur la digestion du bois ne mène pas au T. rex).
- Lecture, à confirmer : « très aléatoire » veut dire « difficile à deviner », et non un tirage
  au sort. La même combinaison donne toujours le même APEX ; elle n'est simplement pas dite au
  joueur. Un vrai tirage irait contre l'esprit de l'ADR 0018 (talent et puissance seulement).
- Fait : aujourd'hui la lignée suit une règle simple (`apexLineage` dans `packages/core` :
  Prédation donne le Tyrannosaure, Prédation et Mobilité le Dromaéosaure). Le souhait la
  remplace : c'est une tâche de conception à part, pour `equilibrage`.

**3. Le rythme.** Réponse : « 1er jour du mois = début saison. Puis 27 jours pleins plus tard
elle se termine. Saison suivante le 1er du mois prochain. »

- Décision : une saison commence le 1er de chaque mois et dure 27 jours pleins ; elle ferme
  donc le 28 du mois, à l'heure où elle a ouvert (simple calcul : 1er + 27 jours). Il y a
  ensuite quelques jours sans saison en cours avant le 1er suivant (1 à 4 jours selon le mois).
- Ouvert : la semaine où l'on peut encore ouvrir la saison finie (ADR 0024) dure 7 jours après
  la fermeture, soit jusqu'au 4 à 7 du mois suivant selon le mois ; elle chevauche donc les
  premiers jours de la saison suivante.

**4. La médaille d'honneur.** Réponse : « oui ».

- Décision : « le joueur » de la médaille d'honneur (ADR 0025) est le premier du classement
  de la saison.

**5. Le 2e et le 3e.** Question citée : le 2e reçoit une médaille et une apparence argent, le
3e une médaille et une apparence bronze, ou la médaille seule. Réponse : « On peut donner du
top 50 avec le nombre sur la médaille (on pourrait lui donner une forme de médaille génétique
et qu'elle change à chaque saison aussi) »

- Lecture, à confirmer : les 50 premiers du classement de la saison reçoivent une médaille, avec
  leur rang écrit dessus. La médaille a une forme « génétique », qui change à chaque saison.
- Ouvert : si le 2e et le 3e ont aussi une apparence de cellule (argent, bronze), ou seulement
  la médaille ; ce qu'est une forme « génétique » (le dessin sera proposé avec la charte Atlas).

**6. Après la semaine.** Réponse : « Oui ».

- Décision : après la semaine, la saison finie ne montre plus que le récapitulatif en boucle,
  et la discussion d'alliance se ferme.

**7. Le lien vers la saison suivante.** Question citée : on n'y entre qu'en cliquant sur un
bouton dans le jeu, pas d'e-mail pour l'instant. Réponse : « A priori il s'est déjà connecté
avec l'email. »

- Fait : un joueur commence en visiteur, sans e-mail. Lier un e-mail est un choix
  (`packages/client/src/game/accountLinks.ts`). Tous les joueurs n'ont donc pas d'e-mail.
- Lecture, à confirmer : le joueur qui a lié un e-mail est déjà reconnu ; le lien ne lui
  redemande pas de s'inscrire. Il reste à savoir si on lui envoie aussi ce lien par e-mail.

**8. Les deux classements.** Réponse : « Oui ».

- Décision : celui du monde (500 joueurs) se voit pendant toute la saison ; celui de toute la
  saison, tous mondes ensemble, se voit à la fermeture.

**9. D'où viennent les médailles.** Réponse : « Oui, Pour les récompenses de quêtes ou de top
de la semaine, alors c'est de l'accélérateur que peut fournir, des 10mins, 20 mins, 1h.
D'ailleurs je ne sais pas si cette mécanique existe bel et bien sur le jeu. »

- Décision : les médailles viennent du classement de toute la saison.
- Fait, à sa question : l'accélérateur existe. Il n'y en a qu'une sorte, d'une heure
  (`boost.minutes: 60` dans `packages/data/src/balance.ts`). On en gagne au concours de la
  semaine (du 1er au 50e), en arrivant APEX et en battant le léviathan. Les quêtes n'en
  donnent pas.
- Lecture, à confirmer : ajouter des accélérateurs de 10 et 20 minutes, et en mettre dans les
  récompenses des quêtes. C'est un changement d'équilibrage, hors R-139.

**10. Alliances et APEX.** Question citée : pas de médaille pour eux, une mention sur la
planche de chaque membre. Réponse : « Pas mal ».

- Lecture, à confirmer : la proposition est acceptée.

**13. Ce qui classe les joueurs.** Réponse : « Oui ».

- Décision : d'abord ceux qui sont sortis des eaux avant la fermeture, puis la puissance.

**14. Le récapitulatif.** Réponse : « oui ».

- Décision : le récapitulatif proposé passe sur la carte de la saison finie et reste visible
  pour toujours au Muséum.

**16. Effacer la partie figée.** Réponse : « pio ».

- Pas de décision. Le mot ne se lit ni comme un oui ni comme un non. Effacer des données de
  joueurs demande un accord écrit clair : on ne construit aucun effacement avant qu'il l'ait
  donné.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0025.

1. L'heure d'ouverture et de fermeture d'une saison (réponses 1 et 3).
2. La semaine après la fermeture : la garder entière, même si elle chevauche la saison suivante,
   ou la raccourcir (réponse 3).
3. Les médailles du top 50 avec leur rang, et l'apparence du 2e et du 3e (réponse 5).
4. L'envoi du lien de la saison suivante par e-mail à ceux qui en ont un (réponse 7).
5. La réponse 10 est-elle un accord ?
6. Les questions 11 (où et combien de temps se voit l'apparence), 12 (le podium APEX) et 15
   (jouer entre amis) : sans réponse.
7. La question 16 (effacer la partie figée 30 jours après la saison) : un oui ou un non clair.

Deux souhaits nouveaux sortent de R-139 et attendent qu'il les confirme : l'APEX trouvé par
une combinaison cachée (réponse 2), et des accélérateurs de 10 et 20 minutes dans les quêtes
(réponse 9).

## Conséquences

- La tâche R-139 n'a plus d'échéance au 20/12/2026. Elle doit être en ligne avant que le
  propriétaire ouvre la première vraie saison.
- La partie 3 de la spécification (calendrier) est remplacée par la réponse 3 : une saison du
  1er au 28 du mois, et non une saison qui suit l'autre sans pause.
- Rien n'est construit sur les points ouverts. Aucun effacement de données de joueurs n'est
  construit sans son accord clair.
