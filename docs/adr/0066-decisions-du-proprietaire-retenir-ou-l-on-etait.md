# ADR 0066 — Les décisions du propriétaire : retenir où l'on en était dans chaque onglet

Date : 2026-12-06 · État : acceptée (demande du propriétaire du 06/12/2026). Remplace, dans
l'ADR 0062, la conséquence « Changer de vue ramène en haut de la page » ; le reste de
l'ADR 0062 reste vrai.

## Contexte

Le jeu est rangé en onglets depuis l'ADR 0062, et la recherche y est dessinée en arbre depuis
le 06/12/2026 (plan, R-146). Chaque changement d'onglet ou de rubrique ramenait en haut de la
page. Une fois l'arbre en ligne, le propriétaire a écrit, mot pour mot :

> « là où ça défile, on peut, si arbre complété, demander à retenir l'endroit ou l'on était
> pour y retourner à chaque retour dans l'onglet »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## Décision

1. **Chaque page retient l'endroit où on l'a laissée.** Une page, c'est un onglet et sa
   rubrique : Évoluer · Gènes et Évoluer · Troupes sont deux pages. En revenant dans une page
   par ses onglets ou ses rubriques, elle s'ouvre à la hauteur où on lisait.
2. **Dans les arbres de la recherche, le médaillon touché est retenu** : sa fiche est de
   nouveau ouverte au retour, pour que la page retrouvée soit bien celle qu'on lisait.
3. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : chaque page
   rouverte plus bas que le haut est comptée, geste `spotBack` (règle C-17), et se lit sur
   l'écran des statistiques du gardien avec les autres gestes.

## Lectures de notre part (proposition, pas de lui)

- « si arbre complété » est lu comme « maintenant que l'arbre est fait » : la mémoire vaut
  pour toutes les pages qui défilent, pas seulement pour l'arbre.
- La cellule s'ouvre toujours en haut : son goût, la cellule n'est jamais cachée.
- Le souvenir dure le temps de la visite. Recharger le jeu, ou le rouvrir le lendemain, repart
  du haut : rien n'est écrit dans le stockage du navigateur.
- Ce qui emmène vers une page sans passer par ses onglets (« Me montrer » du guide, un
  bandeau d'alerte, « Voir sur la carte », l'apparition d'un onglet) l'ouvre en haut : la chose
  montrée doit être sous les yeux.
- Retoucher l'onglet ou la rubrique déjà ouverts remonte en haut de la page.
- Les filtres à l'intérieur d'une page (Rivaux · Rapports, Classement · Puissance) ne sont ni
  des onglets ni des rubriques : les toucher ne change rien à la mémoire.
- Une page qui se remplit après coup (le muséum, une vue chargée à la demande) est redescendue
  à sa hauteur quand elle grandit, tant que le joueur n'a pas repris la main : toucher la page,
  appuyer sur une touche, ou la faire défiler à la molette ou au pavé. Le retour n'est compté
  que quand la hauteur est atteinte.

## Conséquences

- `window.scrollTo(0, 0)` quitte `App.tsx` ; la mémoire vit dans `game/placeScroll.ts`, appelée
  par `TabPages`, qui est toujours affiché. Elle lit la hauteur au fil du défilement et au
  moment où l'on touche l'écran ou une touche : au changement de page, la nouvelle page est
  déjà posée et le navigateur ne dit plus où l'on était dans l'ancienne. Un onglet et une
  rubrique se reconnaissent à la marque `data-page-tab` que posent la barre des onglets et la
  barre des rubriques, celui ouvert à son `aria-selected`. Le clic est écouté avant le jeu
  (retoucher l'onglet ouvert remonte en haut) et après lui : un onglet touché qui n'a pas
  changé la page est oublié, pour qu'un changement de page venu d'ailleurs ouvre en haut.
- Le médaillon retenu vit dans `game/treeChoice.ts`, un par arbre (évolutions, troupes, gènes).
- Le compte des gestes grandit d'un nom ; la base n'a rien à changer (ADR 0062).
