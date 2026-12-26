# ADR 0055 — Les décisions du propriétaire : les amis, les pillages, la « nourrissière » d'une saison à l'autre

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

Mise à jour du 24/12/2026 : le lien d'ami de la section 1 est conçu par l'ADR 0186. Le propriétaire a
dit depuis qu'on peut attaquer un ami ; la règle reste, et le jeu préviendra avant le troisième pillage de la
semaine sans retour.

Mise à jour du 25/12/2026 : à « Quand un joueur pille son ami toujours dans le même sens, l'ami pillé est-il puni aussi ? », il a
répondu « 22 celui qui est pillé est puni aussi, ». Ce qui protège un ami innocent est dans l'ADR 0186 (point 6).

Mise à jour du 26/12/2026 : la liste d'amis existe, et le signal de la section 1 est écrit (ADR 0211). Pour la première fois, il a répondu
« Avertissement » : les deux amis sont avertis.

## Contexte

L'ADR 0054 laissait trois points à préciser pour la lutte contre la triche (tâche R-142,
« Ce qui reste à préciser pour R-142 »). Nous les lui avons posés le 03/12/2026, avec des choix
à cliquer, et une quatrième question pour vérifier en ligne l'écran qu'il sera seul à voir. Les
questions citées ici sont celles qu'il a lues.

Cet ADR garde ses réponses mot pour mot. Ce qui n'est pas entre guillemets n'est pas de lui.
Quand il a choisi un choix proposé, sa réponse est le texte de ce choix, entre guillemets, suivi
de ce que disait ce choix. Une **lecture** est une façon de comprendre ses mots : elle reste à
lui faire confirmer.

## 1. Deux amis, et un seul profite

Question : « Triche : deux comptes amis, et tout ce qui passe entre eux va toujours dans le
même sens (un seul profite). La sanction part-elle toute seule, comme pour « même IP +
pillages » ? » Réponse : « Oui, toute seule (Recommandé) », le choix qui disait :
« Proposition, pas de lui : même traitement que « même IP + pillages » : avertissement, puis
bannissement, puis effacement, sans que vous ayez à cliquer. »

- Décision : deux comptes liés en amis, quand un seul profite, c'est de la triche, et les
  sanctions partent toutes seules, comme pour la même IP avec des pillages.
- Fait : la liste d'amis n'existe pas encore (ADR 0037, section 7). Ce signal attend qu'elle
  existe.

## 2. Des pillages en sens unique, sans même IP ni lien d'amis

Question : « Triche : un compte se fait piller encore et encore par le même autre compte, sans
même IP et sans lien d'amis. Que fait le jeu ? » Réponse, écrite par lui : « Aucun signalement.
C'est le jeu. ni sanction »

- Décision : des pillages en sens unique, sans la même IP et sans lien d'amis, ne font ni
  signalement ni sanction. C'est le jeu.
- Conséquence : la lecture de l'ADR 0054 (section 1, « des pillages en sens unique, sans même
  IP ni lien d'amis, ne font qu'un signalement ») est écartée.

## 3. La « nourrissière » à la saison suivante

Question : « Triche : un compte « nourrissière » (créé pour en nourrir un autre) a vu sa
cellule effacée. À la saison suivante, les sanctions repartent à zéro. S'il triche de nouveau à
la saison suivante, que fait le jeu ? » Réponse : « Effacer la cellule (Recommandé) », le choix
qui disait : « Proposition, pas de lui : la saison repart à zéro, donc c'est sa première fois
de la saison : cellule effacée, compte gardé. Le compte n'est supprimé que s'il récidive dans
la même saison. »

- Décision : à la saison suivante, une « nourrissière » qui triche de nouveau perd sa cellule,
  et garde son compte. Le compte n'est supprimé que s'il récidive dans la même saison.
- Conséquence : la lecture de l'ADR 0054 (section 6) est confirmée.

## 4. La partie de test, gardien le temps des vérifications

Question : « Pour vérifier en ligne l'onglet « Triche » (que vous seul verrez), puis-je donner à
la partie de visiteur de test le droit de gardien, le temps des vérifications, puis le lui
retirer ? » Réponse : « Oui, le temps de vérifier », le choix qui disait : « Je vérifie moi-même
en ligne avec la partie de test, puis je retire le droit. Elle verrait aussi les statistiques
du jeu pendant ce temps. »

- Décision : la partie de visiteur de test autorisée (une seule, celle du 30/11/2026,
  ADR 0020) peut recevoir le droit de gardien le temps des vérifications de la lutte contre la
  triche ; le droit lui est retiré ensuite.
- Fait : ce n'est pas une nouvelle partie ; aucune autre partie n'est créée.

## Conséquences

- La détection de la triche a deux signaux qui font partir les sanctions tout seuls : la même
  IP avec des pillages où un seul profite (ADR 0054) et deux amis où un seul profite. La même
  IP seule ne fait qu'un signalement (ADR 0054). Des pillages seuls ne font rien.
- Une « nourrissière » ne perd son compte que si elle récidive dans la même saison.
- Les vérifications en ligne de l'onglet « Triche » se font avec la partie de test, devenue
  gardien pour ce temps-là, puis rendue à son état d'avant.
