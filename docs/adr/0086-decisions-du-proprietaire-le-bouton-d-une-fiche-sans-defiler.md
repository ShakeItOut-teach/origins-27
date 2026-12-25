# ADR 0086 — Les décisions du propriétaire : le bouton d'une fiche sans défiler

Date : 2026-12-09 · État : acceptée (accord du propriétaire du 09/12/2026) ; point 2
précisé par l'ADR 0188 (la liste des organites demandés se lit au-dessus de la barre) ; points 1 et 2
remplacés par l'ADR 0195 (25/12/2026 : le bouton de niveau, son prix et ce qui manque sont dans la tête,
sous le nom)

## Contexte

L'ADR 0085 garde ses mots du 09/12/2026 : « Je dois pouvoir d'un coup d'œil voir mes
évolutions et au second sans défiler voir le bouton améliorer ainsi que son coût. Généralisé
cela à un maximum de point dans le jeu. » Ce changement l'a fait pour les trois arbres de
recherche. Les autres écrans longs devaient être repris un par un, chacun montré avant sa mise
en ligne. Quand on lui a demandé s'il fallait continuer, il a répondu : « Oui, continue ».

Ce qui n'est pas entre guillemets n'est pas de lui.

Nous avons parcouru chaque onglet et chaque rubrique au téléphone (375 px), à un palier où tout
est ouvert, en cherchant les boutons qui ne se voient qu'après avoir défilé :

- **La fiche d'un organite** prend la moitié de l'écran (décision du 08/12/2026). Pour le Noyau,
  le bouton « Améliorer » et son prix étaient à 900 px sous le haut de la fiche, après le texte
  et les évolutions : il fallait défiler dans la fiche pour les voir.
- Les arbres sont déjà réglés (ADR 0085). La fiche d'un rival tient sans défiler.
- Ailleurs, les boutons en bas de page sont des gestes rares, posés après ce qu'ils concernent :
  « Sortir des eaux » de l'APEX, « Copier » de la gazette et de l'espèce. Les techniques de
  l'alliance sont une liste dont chaque ligne porte son propre bouton.

## Décision

1. **Dans la fiche d'un organite, le prix et le bouton restent collés en bas de la fiche**
   (`ui/SheetAction.tsx`), sous un double filet, comme la fiche d'une recherche sous un arbre.
   Le texte de la fiche défile au-dessus. Le prix ne montre que les ressources à payer ; celle
   qui manque est en garance.
2. **Un bouton éteint dit, dans ce bloc, ce qui manque** : « Il manque : » suivi des quantités,
   sur une ligne, entre le prix et le bouton (F-03 : jamais un bouton éteint sans raison visible).
   L'explication longue (chasser, l'entretien des cellules filles, l'attente) reste juste
   au-dessus, dans la fiche : collée au bouton, elle prenait plus de la moitié d'une fiche déjà
   réduite à la moitié de l'écran.

## Lectures de notre part (proposition, pas de lui)

- La pouponnière (le Centrosome) liste seize sortes de cellules filles, chacune avec ses
  boutons : c'est une liste, et elle demande de défiler. La rendre lisible d'un coup d'œil
  demande une nouvelle forme d'écran ; elle lui sera proposée à part, en image, avant d'être
  faite.
