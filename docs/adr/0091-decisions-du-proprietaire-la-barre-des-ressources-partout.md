# ADR 0091 — Les décisions du propriétaire : la barre des ressources, partout et sans gêner

Date : 2026-12-10 · État : acceptée (demande du propriétaire du 08/12/2026) ; changée en partie
par l'ADR 0098 (point 1 : les compteurs de ressource se touchent et ouvrent leur fiche)

Remplacé pour l'onglet Carte par l'ADR 0143 (19/12/2026), qui y montrait une coupe de l'océan ;
l'ADR 0169 (23/12/2026) a remis l'océan vu d'en haut.

## Contexte

Les compteurs sont épinglés en haut de l'écran depuis l'ADR 0085 : une barre de papier, devant
la page qui défile dessous. Mais l'océan prend tout l'écran, devant elle : là, il ne restait
qu'une fine bande sombre (`world-hud`), sans le gain par minute, qui montrait aussi des
ressources pas encore débloquées. Et la barre arrêtait le doigt : ce qui passait dessous ne se
touchait plus.

Le propriétaire a écrit, mot pour mot :

> « il faut accrocher la barre de nos ressources et qu'elle soit non obstruante, comme si on ne
> pouvait pas la toucher et faire des actions comme sélectionner une case etc. dans le monde,
> elles disparaissent et ne sont vues que sur la vue rapprochée et la cellule »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui. Les captures, avant et après, sont dans `capture\ressources-accrochees\` (hors du dépôt).

## Décision

1. **La barre ne se touche pas** (`ui/Counters.css`) : le doigt passe au travers, jusqu'à ce qui
   est dessous (une case de l'océan, un lieu de la goutte, la cellule). Les repères du haut
   (compte, jour, aide, langue) restent des boutons : ils sont posés devant la barre.
2. **Dans l'océan, c'est la même barre**, devant la carte (jeton `--layer-counters-ocean`), sans
   le gain par minute. D'ordinaire, elle y tient sur une seule ligne, dans la bande du haut, au
   dessus des boutons de l'océan. Aux grands nombres, ses compteurs passent à la ligne comme
   ailleurs, et l'océan descend d'autant : rien n'est coupé, rien n'est caché. Le nom de chaque
   ressource reste dit à voix haute ; une réserve pleine y garde le mot « Plein », écrit à côté du
   nombre. Seules les ressources débloquées y paraissent, comme partout.
3. **La fine bande sombre de l'océan est retirée** : elle faisait double emploi.
4. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : chaque
   toucher qui traverse la barre pour atteindre la cellule, la goutte ou l'océan est compté
   comme un geste (règle C-17) : `barThrough` (`game/barThrough.ts`).

## Ce que cela change dans les décisions d'avant

- **ADR 0085, point 3.** La barre épinglée vaut maintenant aussi dans l'océan, et elle laisse
  passer le doigt.

## Lectures de notre part (proposition, pas de lui)

- « elles disparaissent et ne sont vues que sur la vue rapprochée et la cellule » : nous le
  lisons comme ce qui n'allait pas (dans l'océan, la barre disparaissait), pas comme ce qu'il
  voulait. Si c'était l'inverse (la cacher dans l'océan), il suffit de retirer le point 2.
- Le gain par minute n'est pas montré dans l'océan, pour que la barre y tienne d'ordinaire sur une
  ligne au téléphone et cache le moins possible de la carte. Il se lit en revenant à la goutte ou à la cellule.
