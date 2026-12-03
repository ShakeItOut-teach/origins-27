# ADR 0057 — Les décisions du propriétaire : la récidive, l'annulation, les réserves

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

Mise à jour du 03/12/2026 : le propriétaire a répondu ensuite sur le préjudice (ADR 0058). Les
léviathans ne partent plus avec la dernière troupe seulement : ils partent quand elle est
détruite et que tout le préjudice est repris. Le « Fait » de la section 3 sur leur départ est
remplacé par l'ADR 0058, section 3.

## Contexte

La spécification de la lutte contre la triche (`docs/specs/2026-12-03-lutte-contre-la-triche-design.md`,
partie 11) gardait trois lectures à faire confirmer au propriétaire. Nous les lui avons posées
le 03/12/2026, avec des choix à cliquer. Les questions citées ici sont celles qu'il a lues.

Cet ADR garde ses réponses mot pour mot. Ce qui n'est pas entre guillemets n'est pas de lui.
Quand il a choisi un choix proposé, sa réponse est le texte de ce choix, entre guillemets, suivi
de ce que disait ce choix.

## 1. La récidive

Question : « Triche : une « récidive », c'est une nouvelle triche du même genre (par exemple
encore des pillages arrangés), vue après la sanction précédente. Les pillages déjà punis ne
comptent pas une deuxième fois. Est-ce bien ça ? » Réponse : « Oui (Recommandé) », le choix qui
disait : « Proposition, pas de lui : seule une nouvelle triche, après la sanction, fait passer à
la sanction suivante. »

- Décision : une récidive est une nouvelle triche du même genre, vue après la sanction
  précédente. Les pillages déjà punis ne comptent pas une deuxième fois.

## 2. L'annulation d'un bannissement

Question : « Triche : quand vous annulez un bannissement, la cellule revient-elle aussi dans sa
zone d'avant (elle avait été descendue à la première zone) ? » Réponse : « Oui, elle remonte
(Recommandé) », le choix qui disait : « Proposition, pas de lui : annuler défait tout, la
descente comprise. Vous choisissez à part de rendre ou non les troupes. »

- Décision : annuler un bannissement remet la cellule dans sa zone d'avant. Rendre ou non les
  troupes reste un choix à part (ADR 0042, section 4).

## 3. Les léviathans prennent aussi les réserves

Question : « Triche : au bannissement, les léviathans détruisent les troupes. Prennent-ils
aussi les réserves (sucre, briques, protéines) ? » Réponse : « Aussi les réserves », le choix
qui disait : « Ils pillent aussi les réserves à chaque frappe. »

- Décision : à chaque frappe, les léviathans du bannissement prennent aussi une part des
  réserves (sucre, briques, protéines).
- Fait : la part prise à chaque frappe n'est pas fixée par lui. Elle est une donnée
  d'équilibrage, à proposer par `equilibrage` (spécification, partie 8).
- Fait : les léviathans partent toujours avec la dernière troupe (ADR 0054, section 3). Ce
  qui reste des réserves à ce moment reste au joueur.

## Conséquences

- La partie 11 de la spécification n'a plus de lecture à faire confirmer.
- Le bannissement (tâche R-142e) prend troupes et réserves à chaque frappe, et son annulation
  remet la cellule dans sa zone d'avant.
- Une même série de pillages ne fait jamais passer deux sanctions.
