# ADR 0061 — Les décisions du propriétaire : la même IP seule, et les amis qui jouent ensemble

Date : 2026-12-04 · État : acceptée (réponses du propriétaire du 04/12/2026)

Mise à jour du 04/12/2026 : la proposition de la section 2 (le jeu ne juge tout seul que si
le pillé n'a rien pris à celui qui profite de toute la saison) lui a été montrée. Question :
« Triche : le jeu avertit tout seul un compte de la même IP qui en pille un autre 3 fois en
7 jours sans être pillé en retour. Mais l'autre a pu le piller plus tôt dans la saison : ce
seraient alors peut-être des amis (vos 20 %). Proposition, pas de vous : le jeu n'avertit tout
seul que si l'autre ne lui a rien pris de toute la saison ; sinon, c'est vous qui jugez dans
l'onglet Triche. D'accord ? » L'autre choix proposé était « Non, toujours tout seul ».
Réponse : « Oui (Recommandé) », le choix qui disait : « Pillage dans un seul sens toute la
saison : avertissement tout seul. Pillages dans les deux sens : vous décidez, en voyant ce que
chacun a pris. » C'est désormais une décision.

Cet ADR répond à la question que l'ADR 0058 (section 5) laissait ouverte. Il ne remplace rien.

## Contexte

Un signalement « même IP seule » réunit des comptes d'un même monde venus de la même adresse,
sans pillage arrangé vu par le jeu (spécification de la lutte contre la triche,
`docs/specs/2026-12-03-lutte-contre-la-triche-design.md`, partie 5.3). Le propriétaire peut le
juger « Triche » et choisir, compte par compte, « Tricheur », « Nourrissière » ou « Pas
concerné » (partie 6.2). Pour un « Tricheur », il fallait savoir ce que reprennent les
léviathans : sa question restait sans réponse depuis le 03/12/2026 (ADR 0058, section 5). Nous
la lui avons reposée le 04/12/2026, avant de construire le bouton « Triche » (tâche R-142d).

Cet ADR garde ses réponses mot pour mot, fautes comprises. Ce qui n'est pas entre guillemets
n'est pas de lui. Quand il a choisi un choix proposé, sa réponse est le texte de ce choix, entre
guillemets, suivi de ce que disait ce choix. Quand il a écrit sa propre réponse, elle est citée
telle quelle.

## 1. Le préjudice d'une même IP seule

Question : « Triche : vous jugez « Tricheur » un compte signalé seulement parce qu'il joue
depuis la même adresse IP qu'un autre, sans pillage arrangé vu par le jeu. Que reprennent les
léviathans ? (Cette question était restée sans réponse ; il me la faut pour construire le
bouton « Triche ».) » Les autres choix proposés étaient « Pas de Tricheur sans pillage » et
« Une amende fixe ». Réponse : « Butin entre eux (Recommandé) », le choix qui disait : « Tout le
butin pris entre les comptes du signalement cette saison, même en moins de 3 pillages. S'ils ne
se sont rien pris, il n'a pas triché : « Tricheur » n'est pas proposé. »

- Décision : le préjudice d'un « Tricheur » d'une même IP seule est « Tout le butin pris entre
  les comptes du signalement cette saison, même en moins de 3 pillages ».
- Lecture, pas de lui : pour un « Tricheur », ce butin est celui qu'il a pris, lui, aux autres
  comptes du signalement ; ni ce qu'on lui a pris, ni ce que les autres se sont pris entre eux.
- Décision : s'ils ne se sont rien pris, il n'a pas triché, et « Tricheur » n'est pas proposé.

## 2. Les amis qui jouent ensemble

Juste après, en réponse à cette même question, il a écrit : « S'il ne se volent pas des
ressources ou que c'est à l'équilibre de 20% d'écart ce n'est pas grave. ce ne sont pas des
tricheurs ce sont juste des amis qui jouent ensemble ».

- Décision : des comptes de la même IP qui ne se prennent rien, ou dont les pillages entre eux
  s'équilibrent à 20 % d'écart près, ne sont pas des tricheurs. « Tricheur » ne leur est pas
  proposé.

Nous lui avons alors posé deux questions pour lire ces 20 %. Il n'y a pas répondu : il est passé
à autre chose. Nous ne les reposons pas. Voici donc notre lecture, qu'il peut corriger :

- Lecture, pas de lui : pour un compte du signalement, on compare ce qu'il a pris aux autres
  comptes du signalement, cette saison, avec ce qu'eux lui ont pris. Le butin se compte en
  additionnant toutes les ressources.
- Lecture, pas de lui : l'écart se mesure sur ce qu'il a pris. S'il a pris 1 000 et qu'on lui a
  pris 850, l'écart est de 15 % : ce sont des amis. S'il a pris 1 000 et qu'on lui a pris 300,
  l'écart est de 70 % : « Tricheur » lui est proposé. Seul un compte qui a pris plus qu'on ne
  lui a pris peut l'être ; dans un signalement de plus de deux comptes, il peut y en avoir
  plusieurs.
- Lecture, pas de lui : au-delà de 20 %, le préjudice est le butin qu'il a pris aux autres
  comptes du signalement (notre lecture de son choix, section 1). Nous lui avions
  demandé s'il fallait reprendre seulement l'écart ; il n'a pas répondu. Le préjudice ne sert
  qu'au bannissement (tâche R-142e) : cette lecture lui sera montrée avant de le construire.
- Fait : une triche vue par le jeu (« un seul profite », spécification, partie 5.2) regarde
  une fenêtre de 7 jours (`CHEAT.windowDays`) : le pillé n'a pas pillé en retour sur ces
  7 jours, mais il peut l'avoir fait plus tôt dans la saison. Sur la saison, l'écart peut donc
  être de 20 % ou moins : des amis, selon la décision ci-dessus.
- Proposition, pas de lui : le jeu ne juge tout seul que si le pillé n'a rien pris à celui qui
  profite de toute la saison ; l'écart est alors de 100 %, et ce ne sont pas des amis. Sinon,
  le signalement reste à regarder, et le propriétaire juge, avec les 20 %.

## Conséquences

- La partie 11 de la spécification n'a plus de question ouverte.
- La tâche R-142d fera des 20 % une donnée (`CHEAT`, `packages/data/src/cheat.ts`, règle
  `B-03`), passée à la base en paramètre, jamais écrite en SQL.
- Le bouton « Triche » (tâche R-142d) proposera « Tricheur » seulement à un compte dont l'écart
  dépasse 20 %. L'onglet montrera, pour chaque compte, ce qu'il a pris aux autres et ce qu'ils
  lui ont pris, pour que le propriétaire voie pourquoi.
- La triche vue par le jeu (tâche R-142d) ne jugera seule que si le pillé n'a rien pris à celui
  qui profite de toute la saison (section 2, proposition acceptée le 04/12/2026, mise à jour
  en tête).
- L'ADR 0058 reçoit en tête une note datée qui renvoie ici : sa section 5 disait cette question
  ouverte.
