# ADR 0068 — Les décisions du propriétaire : des tutos plutôt que des fenêtres

Date : 2026-12-06 · État : acceptée (réponse du propriétaire du 06/12/2026). Remplace le guide
des nouveautés (fiches « Nouveau », annonces de palier, page « Le guide ») et l'ouverture
d'office de « Les mots du jeu » au premier palier.

Changé en partie par l'ADR 0286 (02/01/2027) : un tuto se retire quand le bouton qu'il montre reste
éteint, et « Espionner » attend une sonde.

Changé en partie par l'ADR 0085 (09/12/2026) : le bandeau d'objectif est dans l'icône « Tuto en
cours ».

Changé en partie par l'ADR 0137 (19/12/2026) : la pastille du bouton d'aide (la bouée) ne compte
plus que les tutos pas encore faits que l'aide n'a pas encore montrés.

Changé en partie par l'ADR 0176 (24/12/2026) : trois tutos (« Ouvrir un coffre », « Lire un
rapport », « Espionner ») finissent sans la carte « À savoir » ; tous les autres la gardent.

Changé en partie par l'ADR 0092 (11/12/2026) : un cadre et un guide posés sur l'élément à toucher
remplacent l'anneau et la flèche.

## Contexte

Le 06/12/2026, le propriétaire a demandé, mot pour mot :

> « Faire des tutos quelque chose de simple à comprendre, qui se fait au fur et à mesure du
> temps, sans trop de texte avant, ça dit juste l'objectif du tuto et ça mène à faire ce qui
> doit être fait et à la fin ça explique ce qui doit être connu en plus de l'action faite. En
> gros là c'est un paquet de fenetres qui pop et expliquent et ça lasse beaucoup, on a besoin
> de dynamisme et de temps de jeu, pas de lecture, on doit améliorer les temps à jouer et
> baisser le temps de lecture et d'apprentissage. Toujours la possibilité de passer et d'avoir
> un retour aux explications grace au point d'interrogation qui mène aux questions couremment
> et aux tutos de tous les chapitres. »

Ce qu'on a mesuré avant de proposer (spécification
`docs/specs/2026-12-06-tutos-design.md`, section 1) : sur toute la saison, 51 fenêtres et
1 550 mots ; dans la première session, 18 fenêtres et 685 mots, une touche chacune pour les
fermer. (La page montrée disait 20 fenêtres et 845 mots, un premier compte fait à l'écran ; le
recompte depuis les textes, section 1 de la spécification, fait foi.)

Une page lui a été montrée : l'artefact « Origins 27, les tutos »
(https://claude.ai/artifact/8ACMDhpbVgWud1Yr2JALqf, sources dans `capture\tutos\visuels\`,
hors du dépôt). Elle comparait les fenêtres d'aujourd'hui à des maquettes posées sur le vrai
jeu : un bandeau d'objectif, un anneau et une flèche sur l'élément à toucher, une carte
« À savoir » à la fin, et une page « Aide » derrière le « ? », avec des questions fréquentes et
les tutos de chaque chapitre. Elle donnait aussi le catalogue des 37 tutos et les mesures. Elle
finissait par deux questions :

1. « Le principe vous va ? »
2. « “Les mots du jeu” ne s'ouvre plus tout seul ? » Proposé : il reste sous « Aa » et dans
   les questions fréquentes.

Notre message lui a ensuite posé une seule question, avec deux réponses proposées en boutons :
« Le principe des tutos vous va, et “Les mots du jeu” ne s'ouvre plus tout seul ? ». Les deux
boutons disaient « Oui aux deux » et « Oui, garder les mots ».

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## La réponse

Il a choisi la première des deux réponses proposées :

> « Oui aux deux »

## Décision

1. **Le principe des tutos est retenu**, tel que la page le montrait.
2. **« Les mots du jeu » ne s'ouvre plus tout seul.** La fiche reste sous « Aa », et une
   question fréquente y mène.

## Lectures de notre part (proposition, pas de lui)

Le détail est notre proposition, celle de la page. Il pourra changer en construisant :

- Les textes des 37 tutos et des questions fréquentes, et le nombre de tutos.
- Le délai d'environ une minute de jeu entre deux tutos qui s'ouvrent d'eux-mêmes.
- La carte « À savoir » s'efface au geste suivant ou sur « Compris ». Trois tutos n'en ont plus
  depuis le 24/12/2026 (ADR 0176).
- Les chapitres à venir ne montrent que leur date dans le « ? ». C'est la règle F-03 : ce qui
  n'est pas ouvert n'existe pas à l'écran.
- La page de titre « Naître », le résumé au retour, les résultats de chasse et d'attaque, le
  choix des mutations et la fenêtre « Aller plus loin » restent. Ce sont des moments du jeu,
  pas des leçons, et la page ne proposait pas de les retirer.

Avant toute mise en ligne visible, il voit les vraies captures, téléphone et ordinateur.

## Conséquences

- Le guide des nouveautés quitte le jeu : `GUIDE_STEPS` (`packages/data/src/guide.ts`), ses
  textes `guide.*` et `unlock.*`, `game/guide.ts`, `ui/GuidePanel.tsx`, l'annonce de palier
  et la clé d'appareil `o27.guide.vu`.
- Une table des tutos vient dans `data`, à côté de la table de déblocage. Un test
  (`packages/data/src/tutorials.test.ts`, depuis TU-02) vérifie que chaque élément qui
  s'ouvre à l'écran a son tuto. C'est ainsi que les fourches des 27 chemins
  (ADR 0066) auront le leur.
- Chaque tuto est mesuré (règle C-17) par le compte des gestes : commencé, fini, passé, le
  geste où l'on passe, les tranches de temps de lecture et de premier geste, les ouvertures du
  « ? » et des questions. Comme pour les onglets (ADR 0062), la base n'a rien à changer. Le
  retour des nouveaux joueurs jour après jour est déjà mesuré sur l'écran du gardien : on le
  comparera avant et après.
