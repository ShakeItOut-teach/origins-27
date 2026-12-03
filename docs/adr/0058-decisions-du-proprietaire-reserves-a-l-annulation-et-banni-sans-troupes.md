# ADR 0058 — Les décisions du propriétaire : les réserves à l'annulation, le banni sans troupes

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

## Contexte

L'ADR 0057 (section 3) décide qu'au bannissement les léviathans prennent aussi une part des
réserves à chaque frappe. Cette décision ouvrait deux questions, que la spécification de la
lutte contre la triche (`docs/specs/2026-12-03-lutte-contre-la-triche-design.md`, partie 11)
gardait pour le propriétaire. Nous les lui avons posées le 03/12/2026, avec des choix à
cliquer. Les questions citées ici sont celles qu'il a lues.

Cet ADR garde ses réponses mot pour mot, fautes comprises. Ce qui n'est pas entre guillemets
n'est pas de lui. Quand il a choisi un choix proposé, sa réponse est le texte de ce choix, entre
guillemets, suivi de ce que disait ce choix. Quand il a écrit sa propre réponse, elle est citée
telle quelle.

## 1. Les réserves à l'annulation

Question : « Triche : vous avez décidé que les léviathans du bannissement prennent aussi les
réserves. Quand vous annulez un bannissement, les réserves prises sont-elles rendues ? »
Réponse : « Même choix (Recommandé) », le choix qui disait : « Proposition, pas de vous : les
réserves suivent votre choix pour les troupes. « Rendre ses troupes » rend aussi les réserves ;
« Ne pas les rendre » ne rend ni l'un ni l'autre. »

- Décision : à l'annulation d'un bannissement, les réserves prises par les léviathans suivent
  le choix fait pour les troupes (ADR 0042, section 4) : rendues avec elles, ou pas du tout.

## 2. Le banni qui n'a plus de troupes

Question : « Triche : un tricheur averti peut se vider de ses troupes pour que les léviathans
repartent tout de suite sans rien prendre. Que font les léviathans s'il n'a plus aucune troupe
au bannissement ? » Les deux choix proposés étaient « Au moins une frappe (Recommandé) » et
« Ils partent aussitôt ». Il n'a pris ni l'un ni l'autre. Il a écrit : « attaques en boucle
jusqu'a ce qu'il soit attaqué même s'il se déplace. C'est cheaté il doit perdre ».

- Décision : un banni sans troupes ne fait pas partir les léviathans. Ils attaquent en boucle,
  même s'il se déplace.
- Lecture, pas de lui : « jusqu'a ce qu'il soit attaqué » veut dire jusqu'à ce qu'une frappe
  l'ait atteint, c'est-à-dire ait pris une part de ses réserves. Ensuite, la règle de l'ADR 0054
  (section 3) reprend : ils partent avec la dernière troupe, et il n'en a pas.
- Lecture, pas de lui : « même s'il se déplace » veut dire que les léviathans suivent sa
  cellule, où qu'elle aille (une montée de zone, par exemple). Aucun déplacement ne les écarte.

## Conséquences

- La partie 11 de la spécification n'a plus de question ouverte. Les deux lectures ci-dessus y
  sont notées, pour que le propriétaire les voie.
- Le bannissement (tâche R-142e) garde, pour une annulation, les troupes et les réserves d'avant
  le bannissement. Il n'autorise le départ des léviathans qu'après au moins une frappe qui a
  atteint le banni.
- Un test du moteur montre qu'un banni sans troupes perd une part de ses réserves, et qu'un
  déplacement de sa cellule n'y change rien.
