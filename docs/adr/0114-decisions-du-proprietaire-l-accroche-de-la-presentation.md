# ADR 0114 — Les décisions du propriétaire : l'accroche de la page de présentation

Date : 2026-12-15 · État : décision du propriétaire du 15/12/2026. Elle change le texte d'ouverture
de la page de présentation (`/decouvrir/` et `/discover/`).

## Contexte

Le propriétaire a écrit, mot pour mot :

> « Retravaillons entièrement la présentation du jeu.
> Déjà, le speech, propose moi 3 comme celle ci mais adapté à aujourd'hui : Vous naissez bactérie
> dans un océan primitif. Vous grandissez, vous évoluez, vous tenez tête à cinq cents
> organismes. Au bout du chemin : sortir de l'eau. »

Claude a proposé trois accroches. La deuxième, de Claude et non du propriétaire, était :

> Vous naissez bactérie dans un océan primitif. Chaque gène que vous choisissez décide de ce que
> vous deviendrez : tyrannosaure, tricératops ou ptérosaure. Avec votre alliance, vous tenez tête
> à cinq cents organismes. Le vingt-septième jour, les APEX s'affrontent : une seule alliance
> gagne le monde.

Le propriétaire en a cité les deux premières phrases, puis il a écrit, mot pour mot :

> « A la fin ... pour laisser le doute »

> « 27 jours pour dominer le server »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **L'accroche devient :** « Vous naissez bactérie dans un océan primitif. Chaque gène que vous
   choisissez décide de ce que vous deviendrez : tyrannosaure, tricératops, ptérosaure… 27 jours
   pour dominer le serveur. »
2. **Lecture de Claude, pas une parole du propriétaire :**
   - les deux phrases qu'il n'a pas citées (l'alliance, le vingt-septième jour) sont retirées ;
   - « … » remplace « ou » à la fin de la liste des lignées, pour « laisser le doute » ;
   - « server » est écrit « serveur » ;
   - la version anglaise est de Claude : « You are born a bacterium in a primeval ocean. Every
     gene you choose decides what you will become: tyrannosaurus, triceratops, pterosaur… 27 days
     to rule the server. »
3. Le texte est dans `scripts/make-presentation.cjs` (`lead`), et les deux pages sont refaites par
   ce script.

## Conséquences

- Le reste de la page (titre, sections, film) sera revu dans la refonte que le propriétaire a
  demandée : « Retravaillons entièrement la présentation du jeu. »
