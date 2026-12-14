# ADR 0102 — Les décisions du propriétaire : l'alerte d'attaque

Date : 2026-12-14 · État : choix du propriétaire du 14/12/2026 ; le nom de l'attaquant et le
trajet de son groupe attendent un changement du moteur

## Contexte

Le 14/12/2026, le propriétaire a demandé, mot pour mot (ADR 0100, point 7) :

> « Il manque le contour de notre écran qui devient rouge lorsqu'on est attaqué.
> La vision sur le temps avant l'attaque où que l'on soit dans les écrans, avec une charte
> graphique pour cela (toujours au meme endroit, si on clic dessus on voit qui attaque et ou en
> est la troupe sur la map) »

Ce qui n'est pas entre guillemets n'est pas de lui.

Avant ce changement :

- le double filet de garance (ADR 0064) était fin ;
- le temps avant l'attaque était rangé dans le repère « Alertes » de la colonne de gauche
  (ADR 0085), qu'il fallait ouvrir pour le lire ;
- rien ne menait à la carte.

Une planche lui a proposé trois questions (« L'alerte d'attaque, planche », questions 14 à 16).
Il a répondu, mot pour mot :

> « 15A 14A 16 A »

## Décision

1. **14A — une bande en haut, sous les ressources, sur chaque écran.**
   - Elle est posée dans la barre des compteurs, sur sa propre rangée. Elle grandit donc la
     barre, et la page comme l'océan descendent d'autant : rien n'est caché.
   - Elle porte le pictogramme d'alerte, la phrase « Une attaque approche » et le temps qui
     reste, en Plex Mono.
   - Sur un écran large, elle se pose à droite de la colonne des onglets.
   - Le lecteur d'écran l'entend une fois, quand elle paraît.
   - L'attaque n'est plus dans le repère « Alertes ». La crise, la zone anoxique et le Léviathan
     y restent.
2. **15A — le contour épais, de l'annonce jusqu'au combat.**
   - Le même double filet de garance, épais (6, 3 et 2 px), tant que l'attaque est annoncée.
   - Le Léviathan et le coup reçu gardent le filet fin.
   - L'annonce reste celle du moteur (`attackWarning`) : quelques minutes avant, plus tôt avec
     l'Œil des 27 chemins.
3. **16A — un toucher sur la bande ouvre la carte de l'océan et une fiche.**
   - L'océan s'ouvre centré sur la cellule du joueur, là où l'attaque arrive. Il n'y pose
     aucune marque : le double cercle de l'autre camp (ADR 0063) dirait « ennemi » à la place
     du joueur.
   - Avant l'océan (palier 5, les attaques commencent avant lui), le toucher ouvre la fiche
     seule, là où l'on est.
   - La fiche « Une attaque approche » dit qui attaque et le temps avant l'arrivée, une ligne par
     chose, séparées d'un filet fin (charte G-49).
   - Le toucher est compté (geste `attackBand`, règle C-17).

## La bande, un composant à part

La bande a l'aspect que le propriétaire a choisi sur la maquette (question 14) : papier, texte
et filet garance, filet double de 3 px. Ce n'est aucune des cinq sortes de bouton. La charte
l'écrit donc comme une exception, la seule : au § 6 (« Bande de l'attaque »), à G-10, à G-46 et
au § 3 (« la garance ne sert pas à un bouton »). Ses états suivent G-12 : au survol le papier
foncé, et le texte passe à l'encre (la garance n'y est plus lisible) ; appuyée, elle descend
d'un point et son filet se resserre.

## Ce qui attend

Le moteur ne choisit le rival qui attaque qu'à l'instant du combat (`chooseAttacker`,
`core/src/incoming.ts`). Son choix dépend de l'état à cet instant : un groupe dehors, la rancune.
Son groupe ne fait aucun trajet sur la carte.

Afficher plus tôt le nom de l'attaquant ou un trajet serait donc dire une chose fausse. D'ici
là, la fiche écrit « Qui : connu au combat ». C'est vrai, et cela sera remplacé.

Nommer l'attaquant dès l'annonce et dessiner ses cellules filles en route demande que le moteur
fixe l'attaquant et son départ au moment de l'annonce. C'est un changement du moteur et de la
sauvegarde (cahier B), à faire dans sa propre branche. La fiche et la carte le brancheront
ensuite, sans rien changer à la bande ni au contour.

## Conséquences

- **Code :**
  - `client/src/game/attack.ts` (le temps, les lignes de la fiche, l'ouverture comptée, le filet
    de l'écran `screenAlarm`) ;
  - `client/src/game/mapFocus.ts` : `requestMapCenter`, un cadrage de l'océan sans marque ;
  - `client/src/ui/AttackBand.tsx` et `AttackBand.css` ;
  - la bande dans `Counters.tsx`, le contour épais dans `theme/motion.css` (`.alarm.is-attack`) ;
  - `screenAlerts` n'a plus l'attaque.
- **Textes :** `attack.who`, `attack.whoAtFight`, `attack.arrival` et `gesture.attackBand`, en
  français et en anglais.
- **Mesure :** le geste `attackBand` compte les touchers sur la bande.
