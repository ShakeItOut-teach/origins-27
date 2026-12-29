# ADR 0073 — Les décisions du propriétaire : le pillage au cœur du jeu

Date : 2026-12-07 · État : acceptée (réponses du propriétaire du 07/12/2026 à l'audit des
200 saisons). Précise l'ADR 0018 pour les organismes simulés ; ne change rien aux combats.

Remplacé en partie par l'ADR 0170 (23/12/2026) : la décision 8 (« Le compagnon devient le héros »)
ne sera pas construite, le compagnon n'existe plus.

Changé en partie par l'ADR 0236 (29/12/2026) : le joueur paisible dépasse le rang 50 visé par la décision 5 (rang médian 21), écart assumé par le propriétaire.

## Contexte

L'audit du 07/12/2026 (`docs/audits/2026-12-07-audit-200-saisons.md`) a fait jouer 200 saisons
aux robots. Trois constats graves : on ne perd jamais contre l'ordinateur (G1 : 0 pillage
perdu, 0 attaque subie en 5 400 journées), le classement contre les organismes simulés ne
mesure rien (G2 : le robot qui vient deux fois par jour sans jamais piller finit 4ᵉ sur 500),
et les chasses tiraient encore au sort (G3). Piller six fois par jour au lieu de deux ne
change pas la puissance finale (69 222 contre 69 995).

Cet ADR garde les mots du propriétaire tels qu'il les a écrits. Ce qui n'est pas entre
guillemets n'est pas de lui : c'est notre lecture, à confirmer là où c'est dit.

## Ce que le propriétaire a écrit

Sur les chasses tirées au sort (G3) :

> « Enlevons ce hasard. »

Sur l'équilibrage (« un joueur qui attaque beaucoup n'est pas plus fort qu'un autre, et un
joueur qui vient deux fois par jour sans attaquer finit 4e sur 500 ») :

> « C'est assez difficile à croire. Je pense que l'on devrait ré équilibrer cela en augmentant
> la difficulté des progressions, mettre une quantité de ressources necessaires bien plus
> importantes à l'évolution des choses, des bâtiments, que le pillage doivent être une partie
> intégrante de ce jeu.
> Ceux qui ne pillent pas et restent tranquillent ne peuvent pas atteindre plus que le top
> 50/100. Au dessus ce sont les actifs et surtout les pillards avec un gros investissement dans
> leurs armées qui coutes certes, mais qui rapportent plus. On devrait faire des niveaux de
> protection des ressources plus faibles, et un pillage sur la map devrait couter moins
> d'énergie qu'un pillage dans sa goutte.
> Le héros aussi, on l'oublie mais il devrait être centrale, un compagnon qui avec le combat
> évolue et renforce notre style + la menace que l'on représente. »

Sur « On ne perd jamais contre l'ordinateur. En 200 saisons : 0 pillage perdu, 0 attaque
subie, 0 cellule morte de faim. Environ 41 attaques repoussées par saison. Piller 6 fois par
jour au lieu de 2 ne rapporte rien : même puissance finale (69 222 contre 69 995). » :

> « Ceci veut donc dire que l'on doit randomiser un peu les bots, qu'ils y en aient extremement
> aggressifs portés sur l'attaque, avec biensur la faiblesse sur leur défense par exemple,
> d'autres plutot paisibles, d'autres défensifs. Bref avoir des types de bots qui rend aussi
> leurs réactions aléatoires et difficiles à prédire. »

Sur les petits défauts d'affichage de l'audit : « On corrige ».

## Décisions

1. **Plus de hasard dans les chasses.** Fait le 07/12/2026 (tâche R-27) : la plus forte des deux
   forces l'emporte ; toucher la proie double la force du groupe.

2. **Des organismes simulés à caractère.** Chaque organisme reçoit, d'après la graine du monde,
   un caractère qui ne change pas de la saison :
   - **pillard** : attaque très forte, garde faible ; il attaque souvent ;
   - **défensif** : garde très forte, attaque faible ; il attaque rarement, et riposte ;
   - **paisible** : attaque et garde faibles, réserve riche ; il n'attaque presque jamais ;
   - **opportuniste** : moyen partout ; il attaque quand la cible a sorti ses troupes ou vient
     de le piller.

   Le caractère devra se lire sur la fiche une fois l'organisme espionné. Cet affichage reste à
   faire : c'est la tâche R-148 du plan de mise aux règles, livrée à part.

3. **Des réactions difficiles à prévoir, des combats sans hasard.** Le tirage choisit qui
   attaque, quand, et s'il riposte, d'après le caractère de chacun. Il ne décide jamais de
   l'issue : un combat se joue toujours force contre force (ADR 0018, règle B-25 inchangée).
   La tâche R-26 (« le robot qui attaque n'est plus tiré au sort ») devient : le tirage du
   prochain attaquant suit les caractères, et le contrôle B-25 vérifie qu'à attaquant et forces
   donnés, l'issue ne dépend pas de la graine.

4. **On peut perdre contre l'ordinateur.** La force des pillards suit celle des joueurs au même
   jour de saison, et non plus une droite fixe. Un joueur qui ne garde aucune défense se fait
   piller ; celui qui en garde repousse la plupart des attaques. Cibles, mesurées par les
   robots : entre 15 et 40 % d'attaques réussies contre un joueur paisible, moins de 10 % contre
   un joueur actif qui défend.

5. **Le pillage rapporte plus que la paix.** Les évolutions coûtent plus cher (130 → 150 % par
   niveau) ainsi que les rangs supérieurs des organites (niveaux 6 à 20 : 130 → 137 % par
   niveau). Le coût des organites jusqu'au niveau 5 ne change pas. Ces deux taux sont au plus
   haut que permettent deux promesses déjà testées : le dernier niveau d'une évolution tient dans
   la Réserve, et un rang supérieur coûte « moins vite qu'avant » (palier 10). Aller plus loin
   pour les bâtiments demande l'avis du propriétaire. Le butin des organismes, lui, est bien
   plus gros. Une armée coûte, mais ses pillages rapportent davantage que ce qu'elle coûte à
   nourrir.
   Cibles : le joueur paisible (deux visites par jour, aucun pillage) ne dépasse pas le rang 50
   à 100 sur 500 ; au-dessus, les actifs, et en tête ceux qui pillent le plus.

6. **Des protections plus faibles.** La part de la réserve qu'un pillage peut prendre augmente,
   et le plafond hebdomadaire de pillage entre humains baisse moins vite (chiffres dans le
   journal d'équilibrage).

7. **Piller sur la carte coûte moins d'énergie que piller dans sa goutte.** À préciser avec le
   propriétaire : nous lisons « sur la map » comme un organisme de l'océan visé depuis la carte,
   et « dans sa goutte » comme un des voisins immédiats de la liste « Les rivaux ».

8. **Le compagnon devient le héros.** Il gagne de l'expérience à chaque combat (pillage,
   défense, chasse), et cette expérience renforce le style du joueur (sa famille de
   compagnon : attaque, défense, vitesse ou production) et la menace qu'il représente (un
   compagnon aguerri fait peur : les pillards y regardent à deux fois). Ce qui se voit à l'écran
   passera d'abord par des maquettes montrées au propriétaire.

## Ce qui reste à trancher avec le propriétaire

- Le sens exact de « sur la map » et « dans sa goutte » (décision 7).
- L'apparence du héros et de sa progression (décision 8) : maquettes à venir.
- Les chiffres : ils sont réglés par les robots, puis montrés au propriétaire dans le journal
  d'équilibrage avant chaque mise en ligne.
- Deux cibles manquées : aucun pillage n'est perdu, et une grosse armée peut mourir de faim
  pendant une anoxie. Faut-il que des pillages ratent ? Quelle règle contre la famine ?

## L'accord du propriétaire pour la mise en ligne

Le 07/12/2026, on lui a montré les rangs mesurés, les deux cibles manquées et la baisse de
l'aide des alliés aux jours 9 et 10. À la question « Shall I put the rebalance online? », il a
répondu « Yes, put it online ». Les décisions 2 à 6 partent donc en ligne telles quelles ; les
deux cibles manquées restent à trancher avec lui.

## Conséquences

- Les organismes simulés reçoivent un caractère : `core/character.ts` (le tirage),
  `core/incoming.ts` (qui attaque), `core/rivals.ts` (la force), `data/rivals.ts` (les
  chiffres), et leurs tests. Tous les chiffres changés sont dans le journal d'équilibrage.
- La tâche R-26 du plan de mise aux règles change d'énoncé (décision 3).
- L'audit des 200 saisons est rejoué après chaque étape ; les mesures sont ajoutées au journal
  d'équilibrage.
- Une saison réelle est visée début janvier 2027 : chaque étape doit sortir complète et
  mesurée, ou ne pas sortir.
