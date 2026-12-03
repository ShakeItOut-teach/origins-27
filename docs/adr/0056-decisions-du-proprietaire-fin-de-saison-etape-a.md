# ADR 0056 — Les décisions du propriétaire : la fin de saison, étape A

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

## Contexte

En construisant l'étape A de la fin de saison (R-139, spécification
`docs/specs/2026-11-30-fin-de-saison-design.md`, partie 12 bis), nous avons posé au
propriétaire quatre questions, avec des choix à cliquer. Les questions citées ici sont celles
qu'il a lues.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer. Quand il a choisi un choix proposé, sa
réponse est le texte de ce choix, entre guillemets ; si ce choix était marqué « Proposition, pas
de vous », l'idée était de nous, et c'est son choix qui la décide.

## 1. La partie de test en ligne

Question : « Vérification en ligne : la partie de visiteur que vous m'aviez autorisée (une
seule) n'est plus ouverte dans mon navigateur de vérification. Puis-je en ouvrir une nouvelle,
toujours une seule, pour remplacer l'ancienne ? » Réponse : « Oui, une seule », le choix qui
disait : « J'ouvre une nouvelle partie de visiteur, la seule, pour vérifier chaque mise en
ligne (dont l'heure exacte de fermeture). »

- Décision : une seule partie de visiteur de test, qui remplace l'ancienne. Elle a été ouverte
  le 03/12/2026. Ne jamais en ouvrir une autre sans redemander.
- Fait, lu dans cette partie le 03/12/2026 : la saison en ligne a commencé le 23/11/2026 à
  20 h 10 min 23 s UTC (`seasonStart` = 1795464623278). Elle ferme donc le **20/12/2026 à
  21 h 10 min 23 s, heure de Paris**.

## 2. La saison de test ferme le 20/12/2026

Question : « La saison de test en ligne fermera le 20/12/2026 entre 20 h 59 et 21 h 10 (heure
de Paris). Ensuite, plus aucun ordre n'est accepté, ni pour vous ni pour les autres
vérifications. Que fait-on ? » Réponse : « La laisser fermer », le choix qui disait : « Elle
ferme le 20/12 comme prévu ; on voit la fermeture en vrai. »

- Décision : la saison de test n'est pas repoussée. Elle ferme le 20/12/2026, et la fermeture
  se vérifie en ligne ce jour-là, sur la partie de test.
- Conséquence : après cette heure, la partie de test ne peut plus envoyer d'ordre. Les
  vérifications en ligne suivantes ne voient que la saison fermée, jusqu'à l'étape B (la
  saison suivante).

## 3. Le changement d'heure

Question : « Le changement d'heure. Vous avez décidé « 8h » (ADR 0027), heure de Paris
(ADR 0028 : « oui »). Le jeu compte des jours de 24 h, donc une saison qui traverse le passage
à l'heure d'été (la première : mars 2027) fermerait le 28 à 9 h. Que préférez-vous ? » Les deux
choix étaient « Toujours 8 h » (proposition, pas de lui) et « Jours de 24 h ». Réponse, écrite
par lui : « On peut se fier à l'horaire des gens et de leur localisation. S'ils sont aux states
ils auront quand même un 8h de dodo, plus sain comme jeu »

Sa réponse ne choisit aucun des deux choix. Deux lectures, **à lui faire confirmer** :

- _Lecture 1_ : l'heure exacte ne compte pas tant que les joueurs dorment leurs huit heures ;
  un jour de 24 h qui ferme à 9 h, heure de Paris, ces mois-là, lui convient. C'est ce que
  l'étape A construit déjà (`F = début + 27 × 24 h`).
- _Lecture 2_ : chaque joueur verrait la fermeture à l'heure de chez lui, d'après sa
  localisation. Mais la fermeture est le même instant pour tous les mondes (spécification,
  partie 4.1) : seul l'affichage de l'heure pourrait suivre le fuseau du joueur.

- Décision : aucune pour l'instant. Rien ne change pour la saison de test, ni pour celles de
  janvier et février 2027 : aucun changement d'heure n'y tombe. La première saison touchée est
  celle de mars 2027 : la question lui sera reposée avant, avec ces deux lectures.

## 4. Le podium APEX

Question : « Le podium APEX. À la question « Le podium APEX se classe-t-il par la puissance,
avec les troupes tuées affichées à côté ? », vous avez répondu « oui » (ADR 0028). Comme les
sortis des eaux passent devant, ce sont alors les trois mêmes joueurs que le podium des
joueurs. Est-ce bien ce que vous voulez ? » Réponse : « Un par lignée », le choix qui disait :
« Proposition, pas de vous : le plus puissant de chaque lignée (Tyrannosaure,
Dromaéosaure…). »

- Décision : le podium APEX montre **un APEX par lignée** : pour chaque lignée sortie des eaux
  pendant la saison, le joueur le plus puissant à la fermeture. Il remplace le classement de
  tous les APEX ensemble par la puissance (ADR 0028, « Le podium APEX »), dont les trois places
  proposées par la spécification (proposition, pas de lui) auraient été les trois mêmes joueurs
  que le podium des joueurs.
- Ce qui reste de l'ADR 0028 : la puissance classe, et les troupes tuées sont montrées à côté.
- _Lecture, à confirmer_ : les lignées sont montrées dans l'ordre de la puissance de leur APEX ;
  une lignée que personne n'a fait sortir des eaux n'a pas de place sur le podium ; à égalité,
  la même règle que le classement de la saison départage (spécification, partie 6.2), sans
  hasard (ADR 0018).
- Conséquence : la tâche A4 compte le premier de chaque lignée dans chaque monde, puis celui de
  la saison (au plus neuf lignées, table `LINEAGES`) ; la spécification (parties 4.3, 7, 11, 12 bis et 14) est mise à jour.
