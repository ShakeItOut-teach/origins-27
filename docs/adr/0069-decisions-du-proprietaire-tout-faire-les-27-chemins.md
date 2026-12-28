# ADR 0069 — Les décisions du propriétaire : tout faire, les 27 chemins validés

Date : 2026-12-06 · État : acceptée (réponses du propriétaire du 06/12/2026). Complète
l'ADR 0066 et répond à « Ce qui reste à trancher » ; valide la spécification
`docs/specs/2026-12-06-les-27-chemins-design.md`.

Mise à jour du 28/12/2026 : l'ADR 0243 déroge à la décision 7 pour changer de zone. Avec l'Œil, « Remonter » et
« Redescendre » sont refusés 30 minutes avant une attaque au lieu de 10 (à confirmer par le propriétaire).

## Contexte

L'ADR 0066 a retenu deux concepts : les 27 chemins (concept 3) et un océan neuf à chaque
saison (concept 1). Les émergences cachées (concept 2) n'étaient ni retenues ni écartées.

La tâche RJ-01 a produit la conception détaillée des 27 chemins
(`docs/specs/2026-12-06-les-27-chemins-design.md`). Une page lui a été montrée, l'artefact
« Origins 27, les 27 chemins » (https://claude.ai/artifact/QQ9gHfFqxrwZjcMUisenGY, sources dans
`capture\rejouabilite\27-chemins\`, hors du dépôt). Elle se terminait par sept points à
trancher, ceux de la partie 17 de la spécification :

1. pour janvier, la solution A (livrer aussi la fourche du corps) ou B (un contre à la fourche
   du jour 4) ;
2. le contre à chaque fourche, ou au corps seulement ;
3. les jours 4, 9 et 17 au lieu de 4, 10 et 16 ;
4. « Magnétosomes » (Boussole) au lieu de « Flagelle » ;
5. pas de malus par branche ;
6. les noms des neuf troupes et des 27 espèces ;
7. le tirage « dormante / favorisée » remplacé par les fourches.

Notre message lui a demandé « Pour janvier, A ou B, et le reste comme proposé ? », avec deux
boutons : « A, le reste d'accord » et « B, le reste d'accord ».

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## Les réponses

### Son message

Il n'a pris aucun des deux boutons. Il a cité deux passages d'un de nos messages précédents :
« 3. Les 27 chemins (recommandé) », sous lequel il avait répondu « Oui », et la ligne du
concept 1 (« 1. Un océan neuf à chaque saison La mer change à chaque saison : la carte, les
proies, deux troupes qui n'existent que cette saison-là. environ 5 semaines en partie
seulement »), sous laquelle il avait répondu « Faisons ça aussi alors ». Puis il a écrit :

> « EN fait je veux que tu faisses tout cela, pose les questions que tu as besoin de préciser,
> mais si ça va après janvier tant pis, ne te préoccupe plus du temps de travail, juste faisons
> le »

### Ses choix aux questions posées ensuite

Quatre questions lui ont été posées, chacune avec deux réponses proposées. La réponse que nous
recommandions portait la marque « (Recommended) », ajoutée par nous. Il a choisi :

1. Question : « Les 27 chemins : dans un combat, une troupe de branche compte double contre la
   branche qu'elle bat, et moitié contre celle qui la bat. Ce contre vaut-il aux trois
   fourches (respirer, percevoir, le corps), ou seulement à la fourche du corps comme sur la
   première page ? » Choix :

   > « Aux trois (Recommended) »

2. Question : « Les trois fourches des 27 chemins : aux jours 4, 9 et 17 (des jours où le jeu
   ouvre déjà un nouveau palier, rien à renuméroter), ou aux jours 4, 10 et 16 montrés sur la
   première page ? » Choix :

   > « Jours 4, 9, 17 (Recommended) »

3. Question : « Les émergences cachées (le concept 2 : quatre paires secrètes de gènes,
   rebattues chaque saison, qui font naître une forme inconnue annoncée dans la Gazette)
   font-elles aussi partie de « tout cela » ? » Choix :

   > « Oui, aussi »

4. Question : « Pour les 27 chemins, le reste comme proposé ? « Magnétosomes » (la Boussole) au
   lieu de « Flagelle », déjà pris par un gène ; aucun malus par branche ; les noms des neuf
   troupes et des 27 espèces (ex. Zymotheca oculata) ; et le tirage « favorisée cette saison »
   (le point jaune) qui disparaît. » Choix :

   > « Oui, comme proposé (Recommended) »

## Décision

1. **Les trois concepts sont faits, en entier** : les 27 chemins, un océan neuf à chaque
   saison et les émergences cachées.
2. **Pas de date.** Ce qui n'est pas prêt pour la saison de janvier viendra après. Le temps de
   travail ne réduit plus le contenu.
3. **Ni A ni B.** Les trois fourches sont livrées, chacune complète.
4. **Le contre vaut aux trois fourches**, chacune avec son cercle de trois branches.
5. **Les fourches ouvrent aux jours 4, 9 et 17** (paliers 7, 9 et 11).
6. **La deuxième fourche garde « Magnétosomes » (la Boussole)** ; « Flagelle » reste le nom du
   gène.
7. **Aucun malus par branche.**
8. **Les noms des neuf troupes et des 27 espèces sont ceux de la spécification.**
9. **Le tirage « dormante / favorisée » et son point jaune disparaissent** (tâche RJ-03). La
   lecture de l'ADR 0066 (décision 3) est confirmée.
10. La spécification des 27 chemins passe de « proposition » à « validée ». Pour la section 3
    de `docs/specs/2026-11-24-calendrier-organites-evolutions-design.md` (notre règle, pas de
    lui) : le tirage ne décrit plus le jeu dès que RJ-03 est en ligne ; la section est remplacée
    par la spécification des 27 chemins quand RJ-09 ouvre les fourches.

## Lectures de notre part (proposition, pas de lui)

- **« Tout cela »** : nous lisons les deux concepts qu'il citait, et le troisième par son
  choix « Oui, aussi ».
- **« Si ça va après janvier tant pis »** : nous lisons que la première saison garde sa date,
  début janvier 2027, et que les nouveautés arrivent quand elles sont prêtes. Il n'a pas dit de
  décaler la saison.
- **Les trois fourches sortent ensemble.** Le contre à chaque fourche et les 27 espèces
  demandent les trois. Le code peut arriver sur `main` avant, à condition que la table de
  déblocage n'ouvre rien : une mécanique non débloquée n'existe pas à l'écran et ses ordres
  sont refusés. Les fourches entrent dans la table quand les trois sont prêtes.
- **Une nouveauté qui arrive en pleine saison** suit la spécification : partie 8 (le joueur
  arrivé tard passe les fourches à son rythme) et partie 14 (compatibilité, `C-16`, `B-20`).
- **L'ordre de travail** : les 27 chemins, puis l'océan neuf, puis les émergences cachées,
  greffées sur les 27 chemins comme la page de l'ADR 0066 le proposait. Le plan
  (`docs/plans/2026-12-06-rejouabilite.md`) range les tâches.

## Ce qui ne change pas

- **Les maquettes d'abord.** Il voit les maquettes de chaque écran avant que quoi que ce soit
  de visible arrive sur `main`, et sa réponse va dans un ADR.
- **Règle B-25.** Le contre est un multiplicateur fixe, connu de tous, sans tirage. Les
  émergences cachées peuvent être tirées par la graine de la saison ; elles ne décident jamais
  de l'issue d'un combat.
- **Règle C-17.** Chaque nouveauté arrive avec sa mesure.
- **L'écart des souffles en fin de saison** (journal d'équilibrage, entrée du 2026-12-06 :
  8,5 points des jours 17 à 21, 6,5 points ensuite, pour une cible de 6) reste à régler dans
  RJ-04, dans le vrai moteur, avant toute mise en ligne.

## Pourquoi

- Le propriétaire a demandé un jeu qu'on rejoue avec plaisir, même en repartant de zéro. Il a
  préféré le contenu entier à une date.
- Les trois concepts se répondent : le chemin que l'on choisit, la mer qui change, les formes
  cachées que l'on découvre.
