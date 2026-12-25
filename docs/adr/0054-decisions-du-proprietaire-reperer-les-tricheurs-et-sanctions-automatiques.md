# ADR 0054 — Les décisions du propriétaire : repérer les tricheurs, des sanctions automatiques

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

Mise à jour du 03/12/2026 : la décision de la section 3 (« dès sa dernière troupe détruite, les
léviathans s'en vont ») est remplacée par l'ADR 0058, section 3 : ils partent quand la dernière
troupe est détruite et que tout le préjudice est repris.

Mise à jour du 25/12/2026 : dans « tout ce qui passe entre eux (pillages, aide) » (section 1), l'aide
ne compte plus. À « S'envoyer des renforts toujours dans le même sens, sans se piller, est-ce de la
triche ? », le propriétaire a répondu « 23 non » (ADR 0186).

## Contexte

La première version de la spécification de la lutte contre la triche (tâche R-142) laissait six
questions ouvertes. Nous lui en avons posé 4, avec des choix à cliquer, puis 4 autres pour
préciser ses réponses. Les questions citées ici sont celles qu'il a lues. La spécification
(`docs/specs/2026-12-03-lutte-contre-la-triche-design.md`) est écrite d'après ses réponses.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer. Quand il a choisi un choix proposé, sa
réponse est le texte de ce choix, entre guillemets.

## 1. Ce qui fait un tricheur

Question : « Triche, question 1 : le jeu repère un compte qui en nourrit un autre. Le premier
avertissement part-il après votre jugement « c'est de la triche », ou tout seul dès que le jeu
soupçonne ? » Réponse, écrite par lui : « Il faut check si c'est la
même IP qui a deux villages. Les liens amis aussi, s'ils sont à sens unique c'est de la
triche. »

Question : « Vous avez écrit : « Il faut check si c'est la même IP qui a deux villages. »
Attention : une même IP est souvent partagée par une famille sur la même box, un lycée, ou un
réseau mobile (des milliers de personnes). Avec l'effacement automatique, que décide la même
IP ? » Réponse : « IP + pillages (Recommandé) », le choix qui disait : « Même IP ET un compte
qui se fait piller par l'autre : c'est de la triche, la sanction part toute seule. La même IP
seule ne fait qu'un signalement que vous regardez. »

Question : « Vous avez écrit : « Les liens amis aussi, s'ils sont à sens unique c'est de la
triche. » Que veut dire « à sens unique » ? » Réponse : « Un seul profite », le choix qui
disait : « Deux comptes liés en amis, et tout ce qui passe entre eux (pillages, aide) va
toujours dans le même sens. »

- Décision : le jeu regarde si deux cellules viennent de la même adresse IP.
- Décision : la même IP **et** un compte qui se fait piller par l'autre, c'est de la triche ;
  la sanction part toute seule.
- Décision : la même IP seule ne fait qu'un signalement, que le propriétaire regarde.
- Décision : deux comptes liés en amis, quand tout ce qui passe entre eux va toujours dans le
  même sens, c'est de la triche.
- Lecture, à confirmer : son « Les liens amis aussi » vaut comme la même IP : deux amis liés
  où un seul profite, c'est de la triche, et la sanction part toute seule.
- Lecture, à confirmer : sa réponse remplace notre proposition d'un jugement avant le premier
  avertissement : quand les faits sont réunis, l'avertissement part tout seul.
- Lecture, à confirmer : des pillages en sens unique, sans même IP ni lien d'amis, ne font
  qu'un signalement, comme la même IP seule.
- Fait : le lien d'amis n'existe pas encore dans le jeu (ADR 0037, section 7).
  Ce signal attendra qu'il existe.
- Fait : rien n'existe aujourd'hui pour qu'un ami aide un autre ami ; « tout ce qui passe
  entre eux », ce sont les pillages, tant que le jeu n'a pas d'autre passage (ADR 0035 : ni
  échange, ni don).

## 2. Les effacements partent tout seuls

Question : « Triche, question 2 : effacer la cellule d'un tricheur qui récidive, effacer la
cellule d'un compte « nourrissière », supprimer un « nourrissière » qui récidive. Faut-il votre
clic à chaque fois ? » Réponse : « Non, tout seul », le choix qui disait : « Le jeu efface dès
que les conditions sont réunies, sans vous attendre. »

- Décision : ces trois effacements partent tout seuls, sans attendre son clic.
- Fait : son accord écrit pour ces trois effacements est déjà donné (ADR 0042, section 9 ;
  ADR 0044, section 3). Il ne vaut pas pour le compte principal d'un tricheur, que rien ne
  supprime.
- Proposition, pas de lui : un effacement automatique ne part que sur des faits qui font un
  tricheur (section 1), jamais sur un simple signalement.

## 3. Les léviathans partent avec la dernière troupe

Question : « Triche, question 3 : au bannissement, les léviathans détruisent ses troupes. Une
fois qu'il n'en a plus, que font-ils ? » Réponse : « Partent aussitôt », le choix qui disait :
« Dès sa dernière troupe détruite, ils s'en vont. »

- Décision : dès sa dernière troupe détruite, les léviathans s'en vont.

## 4. Une cellule neuve après l'effacement

Question : « Triche, question 4 : après l'effacement de sa cellule, le tricheur peut-il
recommencer une cellule neuve dans la même saison ? » Réponse : « Oui, à zéro (Recommandé) », le choix qui disait :
« Il repart de zéro, comme un nouveau joueur. S'il triche encore, ce sera une nouvelle
récidive. »

- Décision : il repart de zéro, comme un nouveau joueur, dans la même saison.

## 5. Garder une marque de l'IP

Question : « Pour comparer les IP, le jeu doit les garder. Notre proposition : garder
seulement une marque brouillée de l'IP (on ne peut pas retrouver l'IP avec), effacée au bout
de 30 jours, et l'écrire dans la page de confidentialité. D'accord ? » Réponse : « Oui
(Recommandé) »

- Décision : le jeu garde une marque brouillée de l'IP, d'où l'on ne peut pas retrouver l'IP,
  effacée au bout de 30 jours. La page de confidentialité le dit.
- Fait : c'est une donnée personnelle nouvelle. La règle `C-09` dit : « On ne collecte que ce
  qui sert au jeu ou à sa mesure. » ; elle interdit aussi toute donnée personnelle dans un
  journal, une statistique ou ce qu'un autre joueur peut lire.
- Proposition, pas de lui : la marque sert au jeu (repérer les tricheurs), et ne va jamais
  dans un journal, une statistique ni ce qu'un autre joueur peut lire.
- Proposition, pas de lui : la marque est faite avec une clé secrète du serveur (règle
  `C-08`), pour qu'on ne puisse pas la défaire en essayant toutes les adresses.

## 6. Une saison, des sanctions neuves

Question : « Un avertissement ou un bannissement compte-t-il encore à la saison suivante
(une triche à la saison 2 serait alors une récidive) ? » Réponse : « Non, repart à zéro »

- Décision : à chaque saison, tout le monde repart sans sanction.
- Lecture, à confirmer : cela vaut aussi pour les comptes « nourrissière » : une triche à la
  saison suivante efface de nouveau leur cellule, sans supprimer le compte.

## Ce qui reste à préciser pour R-142

1. Deux amis liés où un seul profite : la sanction part-elle toute seule, comme pour la même
   IP avec des pillages ?
2. Des pillages en sens unique, sans même IP ni lien d'amis : seulement un signalement que vous
   regardez ?
3. Un compte « nourrissière » qui triche à la saison suivante : sa cellule est-elle seulement
   effacée de nouveau, sans supprimer le compte ?

## Conséquences

- La détection lit une marque brouillée de l'IP de chaque visite, gardée 30 jours ; la page de
  confidentialité le dit.
- Les sanctions partent toutes seules quand les faits sont réunis : avertissement,
  bannissement, effacement de la cellule ; pour les « nourrissière », effacement de la
  cellule, puis suppression du compte. Le propriétaire garde l'annulation d'un bannissement.
- Les léviathans du bannissement partent avec la dernière troupe.
- Une cellule effacée laisse le joueur recommencer à zéro.
- Les sanctions ne passent pas d'une saison à l'autre.
- Le signal des amis attend que la liste d'amis existe.
