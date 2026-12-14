# Vérification de tout le jeu contre la charte — 14/12/2026

Demande du propriétaire du 13/12/2026 : « Il y a encore beaucoup d'endroits où le design des
icones n'est pas respecté. » Cahier des charges : `reports/2026-12-14-cahier-charte-et-cellules-filles.md`
(hors du dépôt), partie 1.

## Ce qui a été vérifié

- **Les écrans**, dans le vrai jeu (`main` du 14/12, be3b294), par un navigateur piloté : au
  téléphone (375 × 812) et à l'ordinateur (1280 × 800), une partie neuve (page de titre, naissance,
  premier tuto) et une partie du jour 20 (tout débloqué ou presque). Chaque onglet, chaque rubrique,
  les dix fiches d'organite, « Ma partie », « Les mots du jeu », le retour, la fin de saison :
  **88 écrans**. Sur chacun, un contrôle mesure chaque texte et chaque bouton (taille, police,
  graisse, couleur, zone de toucher, coins, ombres, durées des animations, caractères-dessins).
  Captures et mesures : `capture\audit-charte\ecrans\` (hors du dépôt), outil dans
  `capture\audit-charte\outil\`.
- **Le code** du client, ligne à ligne : icônes, boutons, typographie, couleurs, espacements,
  mouvement, son, textes, fenêtres.

Le travail du 13/12 (ADR 0096 à 0099 : texte plus épais, rien sous 12 px, Centrosome) arrive sur
`main` par morceaux ; ce qu'il corrige déjà est signalé « (0098) ».

## Le constat en une phrase

La charte existe, mais elle n'est **ni complète, ni appliquée, ni contrôlée** : six façons de
dessiner une icône vivent côte à côte, la moitié des tailles de texte sont hors de l'échelle, les
boutons ont onze habillages, et aucune machine ne refuse un écart d'icône, de taille, d'espacement
ou de mouvement.

## 1. Les icônes : six familles au lieu d'une

C'est ce que le propriétaire voit : sur un même écran, des icônes gravées en couleur à côté de
pictogrammes plats au trait.

| Famille                                            | Où                                                                                                                                                                  | Dessin                                              | Écart                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Gravure Atlas (`game/glyphs*.ts`, `engrave.ts`) | onglets, rubriques, boutons du haut, repères, boutons de la goutte et de l'océan                                                                                    | grille 48, ombre, lavis, hachures, contour 2,3      | la référence                                                                                                                                       |
| B. Pictogramme au trait (`ui/icons.tsx`)           | les **médaillons des organites sur la cellule**, l'icône des fiches, le tronc de l'arbre                                                                            | grille 24, trait plat, sans ombre ni lavis          | autre famille, sur l'écran principal                                                                                                               |
| C. Médaillon de l'arbre (`ResearchTree`)           | onglet Évoluer, recherche militaire                                                                                                                                 | grille 48, trait 2, rond plein bleu une fois choisi | autre famille ; **le même dessin pour quatre évolutions** d'une colonne (une flèche pour Nage rapide, Poches à butin, Division de guerre, Toxines) |
| D. Petits signes pleins (`ui/icons.tsx`)           | ressources, troupes, proies, énergie, dans les compteurs, coûts, la goutte, le Centrosome                                                                           | 14 à 20 px, aplats                                  | tailles 14 et 20 mêlées ; troupes illisibles à 20 px                                                                                               |
| E. Vignette de rival (`RivalVignette`)             | rivaux                                                                                                                                                              | grille 44                                           | grille à part (acceptable : c'est une planche, pas une icône)                                                                                      |
| F. Caractères d'imprimerie employés comme icônes   | `→` (« Voir le Noyau → », « Ouvrir → », « Son → »), `×` (fermer, en police Arial 30 px), `✓` (récolte auto, « ✓ FAIT »), `○` `●` (marques du tuto, classement), `»` | glyphes de police                                   | aucun n'est gravé ; la croix de fermeture tombe dans la police du navigateur                                                                       |

Et sur la page de **fin de saison**, les boutons du haut sont une silhouette au trait fin et le mot
« EN » : une septième façon, hors de la charte.

Captures : `capture\audit-charte\choix\1-familles-icones-cellule.jpg`, `2-arbre-meme-picto.jpg`,
`4-centrosome-petits-signes.jpg`, `6-fin-de-saison-autres-icones.jpg`, `7-goutte-signes-plats.jpg`.

## 2. Ce que les écrans mesurent

| Mesure                         | Résultat                                                                                                                                                                                                | Règle       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Tailles de texte               | **23 tailles** différentes à l'écran ; hors échelle : 9,5 · 11,5 · 12 · 14 · 16 · 18 · 20 · 22 · 22,5 · 26 · 30 · 44 · 64 px                                                                            | G-40        |
| Sous 12 px                     | 24 sortes de textes à 11 px (étiquettes des compteurs, gain par minute, pastilles des onglets, « / 27 », « 10 µm », marques du tuto), et « /10 » de l'énergie à **9,5 px** (0098 en corrige une partie) | G-40        |
| Polices                        | Arial pour la croix de fermeture (28 fois)                                                                                                                                                              | G-39        |
| Graisses                       | Spectral 400 pour le texte (0098 : 500), Bodoni 400 et 600, Plex 400, 600, 700 et 900                                                                                                                   | G-41        |
| Couleurs hors jetons           | les pastilles des événements (vert `#6FB34A`, orange `#F08A3C`), le fond de « Vous » dans les classements (gomme-gutte à 30 et 22 %), l'os à 65, 80 et 85 %, le voile à 20 %                            | G-59 (F-08) |
| Durées d'animation hors jetons | 0,5 s (apparition des médaillons et des lieux), 2,4 s (« Touchez la cellule »), 1,4 s (naissance), 0,2 s (voile), 0,64 s (grains qui volent), 0,46 s (compteur qui sursaute)                            | G-50        |
| Zone de toucher                | « Votre cellule : y retourner » sur la goutte : 40 × 40 px                                                                                                                                              | G-48        |
| Point d'exclamation            | « Pas encore de chef : votez ! » (Alliance › Politique)                                                                                                                                                 | G-32        |
| Ombres                         | seulement les jetons (double filet, relief, planche) : conforme                                                                                                                                         | G-47        |
| Coins                          | tous à 2 px ou ronds : conforme                                                                                                                                                                         | G-45        |

## 3. Ce qui se voit à l'œil

1. **Rivaux, au téléphone** : le nom du rival (Bodoni 22 px) chevauche « Garde » et sa fourchette
   (`3-rivaux-noms-chevauches.jpg`). À l'ordinateur, la ligne de sommaire est juste.
2. **Des boîtes empilées** là où la charte veut des lignes de sommaire : les quêtes du jour, les
   entrées de « Ma partie », la ligue du classement, la planche de fin de saison
   (`5-menu-fleches-croix-boites.jpg`).
3. **La fiche d'organite au téléphone** dépasse l'écran de 4 px à droite (« Mitochondrie »).
4. **La fin de saison** : intertitres en Bodoni bas de casse (« Votre planche », « Le podium de la
   saison ») au lieu des capitales.
5. **Le Centrosome** : « Il manque 2 gène(s) » (pluriel entre parenthèses) ; des signes de troupe
   de 20 px qu'on ne distingue pas.
6. **Le stock** : 17 coffres écrits en lignes de texte sans leur champignon ; le « nouveau » se dit
   par un rond garance, la teinte des menaces.
7. **Le bouton principal** est en 18 px (hors échelle) ; la croix de fermeture en 30 px sans police.

## 4. Le code

Relevé fichier par fichier, ligne par ligne, dans l'annexe
[`2026-12-14-audit-charte-code.md`](2026-12-14-audit-charte-code.md) (commit `be3b294`). L'essentiel :

| Domaine                               | Ce que dit le code                                                                                                                                                                                                                                         | Exemples (fichier:ligne)                                                              | Règle                   |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------- |
| Icônes                                | 7 familles de dessin + des caractères ; traits de 0,6 à 3,6 ; les cellules filles et les proies en trait 2 au lieu de 1,6 ; icônes gravées affichées à 30 et 36 px                                                                                         | `ui/icons.tsx:155`, `ScreenGlyph.css:20`, `TabBar.css:107`, `glyphsScreen.ts:113,137` | G-01, G-05, G-08        |
| SVG fait main                         | la silhouette « Ma partie », doublon du camée gravé du même bouton                                                                                                                                                                                         | `ui/SeasonGate.tsx:89` contre `App.tsx:484`                                           | G-02, G-04              |
| Caractères comme icônes               | 14 croix « × » en texte, 18 flèches « → » collées aux liens, ← ↻ ▴▾ ★ + −, 7 clés de textes faites d'un seul signe                                                                                                                                         | `App.tsx:745`…, `ui/SheetFrame.tsx:49`, `ui/TroopPanel.tsx:75`, `fr/tutorials.ts:13`  | G-03                    |
| Texte abîmé                           | « â€“ », « â˜… », « Â· » à l'écran (fichier enregistré deux fois)                                                                                                                                                                                          | `ui/StatsPanel.tsx:13,111,202,210,214`                                                | G-35                    |
| Un rôle, deux dessins                 | compte, langue, main du tuto, bouclier (3 tracés), quêtes, rivaux ; une double hélice pour trois sens, une étoile pour trois sens                                                                                                                          | voir l'annexe § 1.5                                                                   | G-04                    |
| Boutons                               | aucun composant commun : 171 `<button>` écrits à la main dans 86 fichiers, 16 styles ; le bouton discret garde le double filet ; `.button-strike` est vert ; `.organism` fait 40 px ; 16 ombres hors jetons                                                | `app.css:583,789`                                                                     | G-10 à G-14, G-47, G-48 |
| Tailles de texte                      | 239 `font-size` : 147 valeurs brutes dont 86 hors échelle ; 31 sous 12 px                                                                                                                                                                                  | `app.css:550` (30 px), `app.css:583` (18 px)                                          | G-40                    |
| Bodoni                                | 1 sous 17 px, 6 en graisse 400, 14 sans capitales                                                                                                                                                                                                          | `app.css:3252` `.defense-figure` 13 px, `.sheet-title` 1757                           | G-39, G-40, G-41        |
| Graisses, interlignes, interlettrages | 14 interlignes et 11 interlettrages différents, aucun en jeton                                                                                                                                                                                             | annexe § 3.2                                                                          | G-41 à G-43             |
| Couleurs                              | 30 couleurs écrites ou calculées dans le TS hors `plate.ts` (8 noirs, 21 `hsl()`, la vignette) ; 121 anciens noms de jetons ; 24 `color-mix()` ; 2 dégradés                                                                                                | `ui/RivalVignette.tsx:50`, `cell/`                                                    | G-59                    |
| Espacements, formes                   | 51 marges brutes, 9 rayons bruts, 111 bordures brutes sur 6 épaisseurs, 15 couches brutes                                                                                                                                                                  | annexe § 5                                                                            | G-44 à G-46             |
| Mouvement                             | 22 animations à durée ou courbe écrite en dur ; 8 qui grossissent, 5 boucles sans fin ; 16 `@keyframes` hors de `motion.css` ; **les trois vues PixiJS ralentissent au lieu de s'arrêter** quand on réduit les animations, et ne relisent pas le réglage   | `cell/CellCanvas.tsx:31`, `cell/MapCanvas.tsx:49`, `cell/OceanCanvas.tsx:119`         | G-50 à G-55             |
| Son                                   | registre unique, rien ne joue ailleurs ; mais 20 événements sans son et sans que ce soit écrit (guerre, paix, apprivoiser, migrer, envoyer une récolte…) ; un ordre refusé fait entendre le clic d'une réussite ; le bouton principal n'a pas de son à lui | `game/soundCues.ts` (`BY_EVENT`), `store.ts:261`                                      | G-21 à G-26             |
| Textes                                | 4 « ! » (et 4 en anglais) ; aucun tutoiement, aucun cri ; « e-mail » (13), « tuto » (13) ; un même objet a plusieurs noms : cellules filles / troupes / armée, niveau / rang / palier, rivaux / voisins / ennemis, alliance / bannière / banc              | `fr/troops.ts:36`, `fr/rivals.ts:38`, `fr/alliance.ts:85`, `fr/account.ts:40`         | G-32, G-34              |
| Fenêtres                              | 6 fenêtres faites à la main hors de `Dialog` : ni Échap, ni focus gardé ; plusieurs peuvent s'empiler                                                                                                                                                      | `App.tsx:1066` (fiche d'organite), `ui/ChestOverlay.tsx:86`, `ui/RivalsView.tsx:199`  | G-17, G-18              |

**Ce que les contrôles d'aujourd'hui voient.**

1. Les cinq voiles `<div onClick>` sont bien vus par la règle F-11 : ils sont comptés comme dette
   d'avant les règles dans `eslint-suppressions.json` (deux par fichier : `App.tsx`,
   `AccountSheet.tsx`, `ChestOverlay.tsx`, `FeedsPanel.tsx`, `RivalsView.tsx`). ESLint se tait
   sur ces fichiers parce que la dette les couvre ; elle disparaîtra quand ces fenêtres passeront
   par `Dialog` (G-17).
2. `docs/regles/dette.json` ne compte, pour la charte, que 8 couleurs CSS, 2 `!important` et la
   taille d'`app.css` : presque tout ce relevé échappe aujourd'hui à `pnpm check`.

## 5. Ce qui suit

- La charte reçoit ses règles numérotées G-01 à G-59 (`docs/identite/charte.md`, partie 13) ; sept
  questions sont posées au propriétaire sur les planches de Claude.
- Chaque règle qu'une machine peut vérifier devient un contrôle de `pnpm check` (cahier F) ; les
  écarts sont corrigés par lots courts (icônes, boutons, typographie, couleurs, mouvement, son,
  textes, fenêtres), chaque lot avec son contrôle, pour qu'aucune dette nouvelle n'entre.
