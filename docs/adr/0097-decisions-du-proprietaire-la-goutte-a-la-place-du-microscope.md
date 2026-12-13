# ADR 0097 — Les décisions du propriétaire : la goutte à la place du microscope

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après avoir joué)

## Contexte

Le 13/12/2026, le propriétaire a joué une partie avancée et a donné ses retours. Sur la goutte
(onglet Carte, rubrique « La goutte ») et la cellule au microscope (onglet Cellule), mot pour
mot :

> « Garder toujours la cellule au même endroit entre les écrans dans la goutte ou dans le
> microscope. On peut ajouter une phrase avec "fig.2 vue dans une goutte de notre environnement
> proche". »

Au téléphone (390 × 844), la planche de la goutte était plus petite (310 px au lieu de 347) et
plus haute (44 px) que celle du microscope : en passant d'un onglet à l'autre, la cellule
sautait. Deux causes : chaque page centrait sa planche selon ce qu'il y avait dessous (la
légende et la file des chantiers d'un côté, le texte de la récolte auto de l'autre), et la
goutte laissait à gauche la place de la colonne des repères (ADR 0090, point 4), ce qui la
rétrécissait.

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **La goutte et le microscope ont la même taille et la même place**, au téléphone comme sur
   un écran large. La planche ne se centre plus selon ce qu'il y a dessous : elle part du haut,
   à une distance qui ne dépend que de l'écran (`--lens-top`, `theme/plate.css`) : le bandeau du
   tuto, posé dans la colonne des repères, ne la déplace pas. Elle garde
   dessous la place de sa légende et de la rangée des rubriques de la carte, sur les deux
   onglets. La cellule du joueur, au centre de la goutte, est donc exactement là où est la
   cellule au centre du microscope.
2. **La goutte passe sous la colonne des repères, comme le microscope.** Le point 4 de l'ADR
   0090 (« la goutte ne dépasse plus jamais la largeur de sa page ») change : la page de la
   goutte ne laisse plus à gauche la place de la colonne (`ui/InfoRail.css`). La planche garde
   la même règle de largeur que toutes les planches (`min(89vw, 58vh, 520px, 100%)`) ; seul le
   bord de la page change. Son disque reste à côté des repères : ce qui touche la colonne est le
   coin vide autour du disque, comme pour la cellule. Ses boutons restent à droite.
3. **La goutte a sa légende**, dans le même style que celle de la cellule (charte, § 6,
   « Planche noire ») : « Fig. 2. — Vue dans une goutte de notre environnement proche. »
   (en anglais : « Fig. 2. — Seen in a drop of our nearby waters. »).

## Ce que cela coûte

- Ce qui suit la planche (la file des chantiers, une nouvelle sous la cellule au téléphone,
  la récolte auto sous la goutte) descend au lieu de la faire remonter, et on défile un peu
  pour le lire. Au téléphone (375 × 812, 390 × 844) comme sur un ordinateur (1280 × 800), le bas
  de ce qui est sous la goutte passe sous la rangée des rubriques tant qu'on ne défile pas.
- Si la colonne des repères porte quatre icônes à la fois, la dernière peut passer devant le
  bord du disque, sur la goutte comme sur la cellule (c'était déjà le cas sur la cellule).

## La mesure (C-17)

Aucune mécanique nouvelle : la goutte garde ses mesures (ordres envoyés depuis elle, noms lus
par un appui long, `glyphName`).
