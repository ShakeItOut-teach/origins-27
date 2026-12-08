# ADR 0085 — Les décisions du propriétaire : un écran qui ne fait pas chercher

Date : 2026-12-09 · État : acceptée (demandes du propriétaire du 09/12/2026)

## Contexte

Le 09/12/2026, en jouant sur son téléphone, le propriétaire a envoyé une capture de la
rubrique Gènes, puis une capture de la rubrique Évolutions. Sur la seconde, avant la première
évolution, on voyait d'abord : le bandeau d'un tuto, les quatre compteurs sur deux lignes, le
bandeau « Prochaine ouverture », le bandeau rouge du Léviathan, la rangée des rubriques et le
grand titre « Planche III, Évolutions de la cellule ». Le bouton d'une évolution et son coût
étaient sous l'arbre, plus bas que l'écran.

Avec la capture des Gènes, il a écrit, mot pour mot :

> « Je n'aime pas le fait de devoir défiler pour améliorer une branche ou une autre. Je dois
> pouvoir d'un coup d'œil voir mes évolutions et au second sans défiler voir le bouton
> améliorer ainsi que son coût. Généralisé cela à un maximum de point dans le jeu. Rapidité et
> fluidité dans les mouvements et les actions. Plus on perd du temps à chercher un bouton moins
> on reste sur le jeu »

Puis, avec la capture des Évolutions :

> « Les ressources doivent être en haut épinglées. Les informations rangées dans des logos sur
> le côté gauche par exemple. L'un des alertes. Un pour le tuto, un pour les events. Avec
> chacun un petit logo. Ça peut être des petits icônes »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui. Les captures de ce qui est proposé lui ont été envoyées avant la mise en ligne
(`capture\ecran-compact\`, hors du dépôt).

## Décision

1. **Dans l'arbre des évolutions, des recherches militaires et des gènes, la fiche de la
   recherche choisie reste collée en bas de l'écran**, au-dessus des onglets
   (`ui/TreeDetail.css`). Son bouton et son coût se voient sans défiler, et l'arbre défile
   dessous. Elle prend au plus 40 % de la hauteur de l'écran.
2. **Le titre d’une page est plus petit sur un téléphone** : 22,5 px au lieu de 30 à 375 px de
   large. Il reste en capitales de Bodoni (charte).
