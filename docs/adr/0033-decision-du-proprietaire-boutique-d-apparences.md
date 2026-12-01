# ADR 0033 — La décision du propriétaire : une boutique d'apparences, modèle économique du jeu

Date : 2026-12-01 · État : acceptée (réponse du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite sur la téléportation de l'étage,
les rappels, un « stock » à ouvrir et les coordonnées (ADR 0034). La liste « Ce qui reste à
préciser pour R-139 » de l'ADR 0034 remplace celle-ci.

## Contexte

L'ADR 0032 laissait ouvert, au point 1 de sa liste, la zone « skins » dont le propriétaire
avait parlé : « Il est possible d'avoir une zone "skins" qui sera par la suite notre lieu de
commerce ? ». On lui a posé quatre questions :

- « qu'entendez-vous par « commerce » : des échanges entre joueurs, des achats avec les
  ressources du jeu, autre chose ? »
- « est-ce un lieu sur la carte, ou un écran du jeu ? »
- « que mettriez-vous dedans ? »
- « vient-elle avec la fin de saison, ou plus tard ? »

Il a répondu à la première en la citant. Il n'a pas encore répondu aux trois autres, ni aux
points 2 à 6 de la liste de l'ADR 0032.

Cet ADR garde sa réponse mot pour mot, avec ce qu'elle décide et ce qu'elle laisse ouvert. Ce
qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de comprendre
ses mots : elle reste à lui faire confirmer.

## La réponse

« Non, le marché, on doit créer une boutique pour la vente de skins spécifiques qui sera notre
business modele. Donc un onglet aussi avec "on montre" les apaprences »

- Décision : c'est une boutique qui vend des apparences (« skins spécifiques »).
- Lecture, à confirmer : son « Non » écarte les échanges entre joueurs et les achats avec les
  ressources du jeu.
- Décision : cette boutique sera le modèle économique du jeu (« notre business modele »).
- Décision : il y a aussi un onglet où l'on montre les apparences.
- Lecture, à confirmer : les apparences se paient en argent réel, puisque c'est le modèle
  économique.
- Lecture, à confirmer : la zone « skins » est un écran du jeu (un onglet), pas un lieu de la
  carte.
- Lecture, à confirmer : « "on montre" les apparences » veut dire que l'onglet présente les
  apparences qu'on peut avoir. Il pourrait aussi vouloir dire que les joueurs y montrent les
  leurs.
- Lecture, à confirmer : une apparence change seulement l'aspect de la cellule. Elle ne donne
  aucun avantage dans le jeu.
- Lecture, à confirmer : les cellules or, argent et bronze du podium ne sont pas à vendre ;
  elles se gagnent seulement par le classement (ADR 0031 et 0032).

## Faits

- Aucun paiement n'existe dans le jeu. La conception de départ les mettait « hors périmètre
  pour l'instant » (`docs/specs/2026-11-23-origins-27-nouveau-depart-design.md`, partie 9).
  Si les apparences se paient en argent réel (lecture à confirmer), les paiements entrent dans
  le projet, à une date encore à fixer.
- La seule boutique du jeu est la boutique d'alliance, payée en crédits (ADR 0032).
- Le bilan des jeux comparables conseillait de dire « tout ce que les autres font payer est
  gratuit ici » (`docs/veille/2026-11-25-bilan-jeux-comparables.md`, ligne 123). Il comptait
  aussi parmi nos atouts « Gratuit, sans avantage payant » (ligne 120).
- Avis du projet, pas un fait : si une apparence ne donne aucun avantage (lecture à
  confirmer), cet atout reste vrai ; la phrase « tout ce que les autres font payer est gratuit
  ici » serait à revoir.
- Les contrôles du dépôt refusent déjà une clé de paiement écrite dans le code
  (`scripts/regles/controles/depot.cjs`).
- Une apparence ne cache ni la cellule ni ses niveaux (F-14, charte).

## Ce que demandera un paiement en argent réel

Rien n'est construit, ni choisi. Pour mémoire :

- un prestataire de paiement, dont le compte est ouvert par le propriétaire lui-même ; ses
  clés secrètes restent chez lui et ne passent jamais par un agent, comme pour Discord
  (ADR 0028) ;
- un accord du propriétaire, puisque c'est un service payant ;
- un ADR propre, puisque ce sera une dépendance nouvelle ;
- les règles de la vente en ligne (conditions de vente, taxes, remboursement), à voir par le
  propriétaire.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0032.

1. La boutique d'apparences :
   - « Non » : la boutique exclut-elle les échanges entre joueurs et les achats avec les
     ressources du jeu ?
   - les apparences se paient-elles en argent réel ?
   - est-ce un onglet du jeu, et non un lieu de la carte ?
   - « "on montre" les apparences » : l'onglet présente ce qu'on peut avoir, ou les joueurs y
     montrent les leurs ?
   - une apparence change-t-elle seulement l'aspect, sans aucun avantage ?
   - les cellules du podium restent-elles hors de la boutique ?
   - que mettriez-vous dedans ?
   - vient-elle avec la fin de saison, ou plus tard ?
2. Les 24 h sans alliance : viennent-elles après avoir quitté son alliance, avant d'en
   rejoindre une autre ? Remplacent-elles le changement d'alliance d'un coup qui existe
   aujourd'hui ?
3. La téléportation de l'étage : où mène-t-elle ?
4. Les rappels : valent-ils pour les deux téléportations ? Disent-ils où trouver la
   téléportation (« et ou le trouver ») ? Par où arrivent-ils, et quand ?
5. Le chef dans une autre zone :
   - « il » est-il bien le joueur, qui peut se téléporter dès qu'il a remonté jusqu'à la zone
     du chef ?
   - si le joueur ne peut pas encore y remonter, les 3 jours continuent-ils de courir ?
   - que fait-on si le chef vit dans une zone plus profonde ?
6. Les coordonnées : « Dès le jour ou elle ouvre », est-ce bien dès l'ouverture de la saison ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Le jeu aura une boutique d'apparences, qui sera son modèle économique, et un onglet qui
  montre les apparences.
- Le paiement, le prestataire et la date restent à choisir avec le propriétaire. Rien n'est
  construit avant.
