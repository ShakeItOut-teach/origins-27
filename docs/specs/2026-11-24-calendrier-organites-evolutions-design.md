# Calendrier, nouveaux organites, évolutions : conception

Date : 2026-11-24 · État : **demandé par le propriétaire**, chiffres proposés par l'agent et à
régler en jouant. Trois demandes du même message :

1. « À partir du palier 6, on peut parler en jours : au bout de X jours ceci s'ouvre, avec des
   comptes à rebours toujours affichés. »
2. « Il manque des bâtiments. »
3. « Toute une ligne d'évolutions qui donnent des caractéristiques plus fortes à nos
   combattantes, à nos défenses, à nos récoltes », différente à chaque saison, comme dans
   l'ancien jeu.

Le compagnon à apprivoiser, demandé dans le même message, fera l'objet de sa propre conception.

## 1. Le calendrier

- Les paliers restent notre façon de ranger le travail. Le joueur, lui, voit des **jours**.
- Jusqu'au palier 5, on avance par ce que l'on accomplit. Ensuite, tout s'ouvre **à date
  fixe**, pour tout le monde en même temps : jour 2, le classement (ADR 0290) ; jour 3, l'océan ; jour 4, le concours, les
  prédateurs et les évolutions ; jour 5, les gènes et les lignées ; jours 6, 12 et 18, les
  zones de l'océan ; jour 28, la fin de la saison.
- **Prochaine ouverture** se lit dans l'icône « Événements », dans la barre du haut, à gauche de la bouée (ADR 0085, ADR 0128) :
  ce qui s'ouvre, et dans combien de temps. Il ouvre le calendrier complet de la saison.
- Un joueur arrivé tard passe d'abord les paliers 0 à 5 à son rythme ; les dates déjà passées
  ne le retiennent pas.
- Conséquence : la protection du nouveau joueur s'arrête pour tous au jour 3.

## 2. Trois nouveaux organites

| Organite (mot simple)         | Ouvre  | Effet par niveau                                  |
| ----------------------------- | ------ | ------------------------------------------------- |
| Appareil de Golgi (Emballeur) | jour 3 | +10 % sur ce que l'on récolte dans l'océan        |
| Noyau                         | jour 4 | exprime les évolutions ; recherche 20 % plus vite |
| Lysosome (Estomac)            | jour 4 | +10 % de protéines à chaque chasse                |

La cellule porte maintenant neuf emplacements, à intervalles égaux autour d'elle. Chaque
organite est dessiné d'après le réel : saccules empilés et vésicules pour le Golgi, petits sacs
à grains pour les lysosomes ; le nucléole bat quand le Noyau travaille.

## 3. Les évolutions

> **Note du 2026-12-06.** Le propriétaire a retenu « les 27 chemins » (ADR 0066) et confirmé
> que le tirage « dormante / favorisée » décrit ci-dessous disparaît (ADR 0069, décision 9),
> remplacé par les fourches de `docs/specs/2026-12-06-les-27-chemins-design.md` (validée).
> Il le verra sur les maquettes (RJ-02). Tant que RJ-03 n'est pas en ligne, cette section
> décrit toujours le jeu en ligne. Dès que RJ-03 est en ligne, le tirage ne décrit plus le jeu ;
> la section est remplacée par la spécification des 27 chemins quand RJ-09 ouvre les fourches
> (ADR 0069, décision 10).
>
> **Note du 2026-12-08.** RJ-03 retire le tirage du moteur, des données et des robots : les
> douze évolutions s'expriment dans toutes les saisons, avec le même effet. Dès que ce
> changement est en ligne, le paragraphe barré plus bas ne décrit plus le jeu ; il reste écrit
> pour l'histoire.

- Le Noyau **exprime** une évolution à la fois, contre des ressources et du temps. Chaque
  évolution a 20 niveaux ; le niveau N demande un Plasmide de niveau N. Depuis l'ADR 0234, une
  évolution demande aussi le niveau 3 de celle d'en dessous dans sa branche ; la première est libre,
  une évolution déjà commencée reste ouverte.
- Douze évolutions, en trois branches :

  | Branche | Évolutions (effet par niveau)                                                                                                                                                 |
  | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Combat  | Toxines (attaque +4 %), Division de guerre (naissances −5 %), Poches à butin (charge +8 %), Nage rapide (trajets −4 %)                                                        |
  | Défense | Carapace (défense +6 %), Sobriété (entretien −3 % depuis l'ADR 0141 ; −2 % de l'ADR 0093 à l'ADR 0141), Grandes réserves (réserves +10 %), Réparation rapide (chantiers −5 %) |
  | Récolte | Enzymes (sucre +6 % depuis l'ADR 0141 ; +5 % avant), Synthèse (briques +5 %), Fourrage (récolte dans l'océan +8 %), Digestion (protéines de chasse +6 %)                      |

- **Plus de tirage de saison (RJ-03).** Les douze évolutions s'expriment dans toutes les
  saisons, avec le même effet dans tous les mondes.
- ~~**Chaque saison a son tirage**, fixé par le monde et identique pour tous ses joueurs : dans
  chaque branche, une évolution est **dormante** (on ne peut pas l'exprimer) et une autre est
  **favorisée** (elle agit moitié plus fort). Il y a 4 × 3 = 12 combinaisons par branche, donc
  1 728 saisons différentes. Le joueur voit les dormantes : il sait ce qu'il n'aura pas.~~
- Coût du premier niveau : 120 à 150 sucres, 320 à 480 briques (80 à 120 avant l'ADR 0080,
  tâche RA-03 du 08/12/2026), 15 à 25 protéines, pour 10 minutes. Chaque niveau coûte 50 % de
  plus (30 % avant l'ADR 0073) et dure 80 % de plus.
- Chaque niveau exprimé compte 15 points de puissance.
- Les évolutions s'ajoutent aux gènes et aux lignées : une lignée Résilience et une Carapace
  au maximum se cumulent.

## Limites connues

- Les rivaux simulés n'expriment pas d'évolutions : leur force suit toujours le seul jour de
  saison.
- « Grandes réserves » est la seule façon d'agrandir les réserves au-delà de la Vacuole.
- Chiffres non joués sur une saison.
