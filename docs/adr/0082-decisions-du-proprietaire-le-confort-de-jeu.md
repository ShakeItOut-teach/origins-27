# ADR 0082 — Les décisions du propriétaire : le confort de jeu, vingt et une améliorations

Date : 2026-12-08 · État : acceptée (réponse du propriétaire du 08/12/2026) · changée en partie par
l'ADR 0196 (le bouton « Annuler » ne dit plus que « Annuler » ; ce qu'il fait ne change pas)

Changé en partie par l'ADR 0176 (24/12/2026) : dans « J'ai déjà joué », où se voient les
récompenses gardées, pour trois tutos seulement.

Complété par l'ADR 0235 (27/12/2026) : « Non merci » à l'accueil du guide passe tous les tutos d'un coup,
et ils restent passés d'une saison à l'autre, comme un tuto refusé un par un.

Changé en partie par l'ADR 0244 (28/12/2026) : une évolution qui a fini la quête « Lancez une évolution »
ne s'annule plus une fois le coffre pris, ou minuit passé.

## Contexte

Le 08/12/2026, le propriétaire a demandé, mot pour mot :

> « Regarde dans tous les patchnotes de Rise of kingdom, de ants, de travian, regarde les
> quality of life improuvement et compare à ce que nous avons ici, si c'est possible propose,
> si c'est impossible cite le qu'il est existe mais pas adapté. Le but est de fluidifier notre
> jeu par cela et rendre le jeu agréable à son utilisation au quotidien. »

L'étude lui a été remise le même jour dans l'artefact « Confort de jeu comparé » (copie hors du
dépôt : `reports\qualite-de-vie\index.html`). Elle relève 59 améliorations dans les notes de
mise à jour de Travian, Rise of Kingdoms et The Ants, chacune avec sa source, et sa date quand elle est connue : 28 sont
déjà dans le jeu, 21 sont possibles, 10 ne conviennent pas (hasard, achat, pilotage
automatique, outils pour plusieurs villages). Après l'avoir lue, il a répondu, mot pour mot :

> « faisons les 21 améliorations possible »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## Décision

1. **Les vingt et une améliorations « possibles » de l'étude sont faites.** Le plan
   `docs/plans/2026-12-08-qualite-de-vie.md` les range en tâches QV-01 à QV-21, livrées par lots.
2. **Chacune se mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : un
   geste compté (règle C-17) ou un compteur du serveur, nommé dans sa tâche, lisible sur l'écran
   des statistiques du gardien.
3. Les dix améliorations « pas adaptées » ne sont pas faites. Les raisons sont dans l'étude :
   piller toutes ses cibles d'un clic, compétences lancées seules (ADR 0018), roue de hasard,
   achats, changer de compte d'un geste (ADR 0054), outils pour plusieurs villages, rester sur
   place après une victoire, éclaireurs envoyés en groupe, plusieurs spécialités pour un même
   membre d'alliance (une alliance de 50 au plus se mène avec ses rangs ; à revoir vers
   5 000 joueurs, ADR 0046).

## Lectures de notre part (proposition, pas de lui)

- Les durées et les chiffres de l'étude sont des propositions : « annuler pendant une minute »,
  « retirer son message pendant 2 minutes ». Ils sont gardés tels quels et se règlent ensuite.
  S'y ajoute un chiffre de notre part : au plus 50 joueurs masqués (QV-14), pour qu'une liste
  gardée au serveur reste bornée (B-21, B-02).
- « Annuler » rend tout, mais seulement dans la minute qui suit le lancement : au-delà, rien ne
  change.
- « Rien ne se perd » ne donne rien de plus : une quête finie et oubliée donne le coffre
  qu'elle aurait donné ; ce qu'un coffre ne peut pas faire entrer dans la Réserve attend au
  Stock au lieu d'être perdu.
- Les améliorations de la carte et du Muséum sont faites maintenant, même si l'étude les disait
  « plus tard » : sa réponse porte sur les vingt et une.
- La pastille « rien ne tourne » (QV-02) ne vise pas la Pouponnière, que l'étude nommait : une
  naissance coûte un entretien, son arrêt peut être voulu.
- La part des espèces par mutation (QV-18) ne compte que les joueurs : les rivaux simulés
  n'ont pas de mutation (B-26). Elle ne s'affiche qu'à partir de 20 joueurs ayant choisi,
  pour ne trahir le choix de personne.
- Les candidatures (QV-21) ne peuvent pas exister avant « postuler » (ADR 0046), qui vient avec
  l'arbre de l'alliance (R-140). Elles sont ajoutées à ce que R-140 doit livrer.
- Les notifications sur le téléphone suivent l'ADR 0013 : abonnement par appareil gardé sur le
  serveur, demande faite après un geste du joueur, jamais à l'arrivée. Le joueur choisit les
  sortes de notifications qu'il reçoit.
- « J'ai déjà joué » (QV-19) : jusqu'ici, l'appareil gardait les tutos faits d'une saison à
  l'autre ; ils ne revenaient jamais, et ne rapportaient plus rien. À une saison nouvelle, ils
  reviennent, et le joueur qui les a finis une saison d'avant peut les passer d'un coup. Ceux-là
  gardent leur récompense : c'est une exception au point 1 de l'ADR 0070 (« pas pour un tuto
  passé »), puisque le joueur les a vraiment finis. Le gain reste celui d'un joueur qui refait
  tous les tutos, une fois par saison ; chaque récompense est demandée quand son chapitre
  s'ouvre, le moteur refusant les autres, et se voit sur l'« À savoir » de son tuto, qui s'ouvre
  alors (ADR 0070, point 5). Trois tutos n'ont plus cette carte : leur récompense s'envole vers
  les compteurs (ADR 0176). Un tuto refusé (« Passer ») reste passé.

## Conséquences

- Un nouvel ordre (annuler, par exemple) passe par un test du serveur, comme tout ordre.
- Ce qui se voit est montré en captures, téléphone et ordinateur.
- Le compte des gestes grandit des noms donnés dans le plan ; la base n'a rien à changer
  (ADR 0062).
