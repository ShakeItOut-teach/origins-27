# ADR 0137 — Les décisions du propriétaire : la pastille de l'aide, vue, et le guide du tuto

Date : 2026-12-19 · État : acceptée (demande du propriétaire du 19/12/2026) ; ce qui est marqué
« Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie l'ADR 0092 (réponse 2 et point 3 de la décision : la petite main) et le compte de la bouée
(ADR 0068, ADR 0089).

Changé en partie par l'ADR 0235 (27/12/2026) : le guide est plus grand et coloré, il avance vers
l'élément au lieu de rester immobile, et sa place dépend de ce qu'il montre. Sa forme et sa taille vivent dans
`ui/TutorialGuideShape.css`, hors de `tokens.css` (règle F-15). La nage et la pastille de l'aide ne
changent pas.

## Contexte

La bouée, en haut à droite, ouvre l'aide. Elle porte une pastille garance : le nombre de tutos
ouverts pas encore faits. Ouvrir l'aide ne l'effaçait pas : elle restait tant que ces tutos
n'étaient pas faits. Le tuto en cours montre l'élément à toucher par un double filet bleu de
Prusse et, collée sur lui, une petite main (ADR 0092).

Le 19/12/2026, le propriétaire a écrit, mot pour mot :

> « l'aide, quand on voit la notification elle disparait,
> La main du tuto est laide, il faut quelque chose dans le thème et qui bouge quand on clic là ou
> elle est. ca peut être n'importe quoi mais que ce soit dans le thème et qui s'active quand on
> clic dessus »

La première phrase pouvait se lire de deux façons. Nous lui avons posé la question, mot pour
mot : « Pour l'aide : la bouée en haut à droite porte une marque rouge (« 1 » = un tuto à
faire). Aujourd'hui, cette marque reste même après avoir ouvert l'aide. Que voulez-vous ? ».
Les deux réponses proposées étaient « Marque vue = effacée (Recommandé) » (« Dès qu'on a ouvert
l'aide et vu la marque, elle disparaît. Elle revient seulement quand un nouveau tuto s'ouvre. »)
et « C'est la bulle du tuto » (la bulle de l'objectif qui se ferme dès qu'on touche l'écran). Il
a répondu : « Marque vue = effacée (Recommandé) ».

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Ouvrir l'aide efface la pastille de la bouée.** Les tutos qu'elle comptait, et celui qui se
   joue, sont retenus comme vus (`helpShown`, `game/helpSeen.ts` ;
   `game/useHelpBadge.ts`) ; elle ne compte plus que ceux qu'elle n'a pas encore montrés
   (`helpWaiting`, `game/helpSeen.ts`).
2. **Elle revient quand un nouveau tuto s'ouvre**, et ne compte que lui : un chapitre qui
   s'ouvre ajoute ses tutos, pas ceux déjà vus. Le tuto en cours, passé après avoir ouvert
   l'aide, ne la rallume pas.
3. **La petite main est remplacée par un guide dans le thème** : une petite bactérie gravée,
   comme sur les planches de l'atlas, la tête là où il faut toucher (`--tuto-guide`,
   `--tuto-guide-halo`, `theme/tokens.css` ; `ui/TutorialGuideArt.css`).
4. **Elle s'active quand on la touche** : toucher l'élément qu'elle montre la fait partir de sa
   place exacte (`ui/TutorialGuide.tsx`, `ui/TutorialGuideArt.tsx`, `game/tutorialGuide.ts`).

Les points 1 et 2 sont sortis d'abord (branche `aide-pastille`) ; les points 3 et 4 sont sortis
ensuite, dans un second changement (branche `tuto-guide`), qui a complété cet ADR (règle C-13).

## Lecture de Claude (proposition, pas de lui)

- **Le choix du guide.** Le joueur naît bactérie dans un océan primitif : le guide est une
  bactérie en bâtonnet, ses cils de chaque côté, son flagelle qui ondule derrière, gravée de
  bleu de Prusse avec deux traits d'ombre, détourée de papier pour se lire sur un bouton bleu
  comme sur la planche noire. 40 points de côté (la main en faisait 30), car un dessin plus fin
  ne se lit pas plus petit.
- **Ce qu'elle fait quand on la touche** (`--dur-tuto-swim`, 0,7 s, ajouté au § 8 de la charte) :
  un coup de flagelle de 12° d'un côté puis de l'autre, elle file tête en avant en pâlissant, et
  trois bulles montent derrière elle. Rien ne grossit, seuls `transform` et `opacity` bougent
  (G-52, G-54). Sa place reste vide le temps qu'elle file, puis elle reparaît si l'élément est
  encore à toucher (une cellule à récolter dix fois). Au plus deux nages à la fois : avec le
  cadre qui respire, neuf choses qui bougent, sous les douze permises (G-54, `tutoMoving`). Au
  repos, elle ne bouge pas : le seul appel du tuto reste le cadre qui respire (G-51). Elle file
  de l'encre qu'elle avait au repos : le bleu de la planche sur la cellule (`--tuto-swim-ink`).
  « Réduire les animations » : elle ne part pas, et pris pendant une nage, le réglage la rend
  aussitôt à sa place (G-53).
- **« Là où elle est »** : elle part quand on touche l'élément qu'elle montre, où que tombe le
  doigt sur lui, de la place où elle était dessinée. Le toucher n'est ni retenu ni retardé : le
  geste du joueur se fait comme avant.
- **Une nouvelle saison repart de zéro** : les tutos y sont à refaire, la pastille les compte de
  nouveau. L'appareil retient ce qu'il a vu sous la clé `o27.aide.vue.v1` ; une valeur abîmée
  ou un appareil qui refuse d'écrire ne cassent rien (F-19) : au pire la pastille revient à la
  visite suivante.
- **La mesure** (C-17) : le geste `helpOnBadge` compte l'aide ouverte quand la bouée portait sa
  pastille, à côté de `helpOpen` (lu dans `/stats`, « Aide »). Si `helpOnBadge` reste bas devant
  `helpOpen`, la pastille n'attire pas. Le guide n'a pas de mesure à lui : toucher l'élément est
  déjà le geste du tuto, compté avec lui (fini, temps du premier geste).
- **L'icône du repère « Tuto en cours »**, dans la barre du haut, reste la main des vieux livres
  (☞, ADR 0089) : c'est un pictogramme qui dit « tuto », pas le guide posé sur l'élément. S'il la
  trouve laide aussi, elle se change à part.

## Ce que cela change dans les autres ADR

- **ADR 0092**, point 2 (« une petite main collée au bouton ») et point 3 (`--tuto-hand`, la
  main détourée de papier) : le guide est la petite bactérie, `--tuto-guide` et son détour
  `--tuto-guide-halo`, de la même taille ; il est toujours posé sur l'élément lui-même, sans rien
  mesurer, et ne capte aucun toucher.
- **ADR 0068 et ADR 0089** : la pastille de la bouée compte les tutos ouverts pas encore faits
  **que l'aide n'a pas encore montrés**.

## Ce que cela coûte

- Un joueur qui ouvre l'aide sans faire les tutos ne voit plus qu'ils l'attendent, jusqu'au
  prochain tuto qui s'ouvre. La page de l'aide les montre toujours (« 1 à faire »).
- Le guide dépasse un peu de l'élément qu'il montre, en bas à droite, quand l'élément est petit :
  il ne capte aucun toucher, et passe sous l'en-tête et les onglets quand la page défile.
- Son dessin et sa nage dépassaient le budget de poids des styles du premier chargement (20,1 Ko
  pour 20, règle F-15) : ils se chargent à la demande, dès que la couche du tuto paraît
  (`ui/TutorialGuideArt.tsx` et sa feuille). Tant qu'ils ne sont pas arrivés, ou si le réseau les
  refuse, seul le cadre montre l'élément ; un toucher ne fait pas filer un guide encore absent.
