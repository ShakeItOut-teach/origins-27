# ADR 0138 — Charte v3 : l'interface sombre remplace l'Atlas

Date : 2026-12-19 · État : acceptée (demandes du propriétaire du 18/12/2026 et du 19/12/2026,
rapportées par la session de coordination ; lot 0 de la refonte totale, branche
`refonte-v3-charte`).
Remplace l'identité « Atlas » (ADR 0014) pour tout ce qui se voit dans le jeu, et la partie charte
de l'ADR 0134 (§ 6 « Onglets », la rangée des rubriques). Change, dans l'ADR 0134, le point 1 (les
rubriques de chaque onglet se rangent autrement, plus bas), et dans l'ADR 0130, la rangée fixe des
rubriques, qui disparaît. Réécrit `docs/identite/charte.md`, `docs/identite/jetons.json`, la règle
F-14 de `docs/regles/interface.md`, et les règles G-01 à G-12, G-19, G-27, G-39, G-41, G-43,
G-45 à G-47, G-49 et G-59 de la charte, chacune dite plus bas.
Modifiée par l'ADR 0146 (G-60) : le jour de l'en-tête est le soleil au trait suivi du chiffre
(« 21 »), « Jour 21 » dit aux lecteurs d'écran (`ui/SeasonDay.tsx`), et non plus « ZONE · jour N »
en texte (points ci-dessous marqués « voir l'en-tête »).

Remplacé en partie par l'ADR 0170 (23/12/2026) : Plus n'a plus de porte vers le compagnon.

Remplacé en partie par l'ADR 0172 (23/12/2026) : « Plus » et ses portes n'existent plus, les pages
d'un onglet sont dans une rangée.

Changé en partie par l'ADR 0143 (19/12/2026) : les règles G-01, G-27 et G-29 de la charte.

Changé en partie par l'ADR 0151 (19/12/2026) : pour la lame, les règles G-07, G-27 et G-51, les §
6 et 7 et les durées de la § 8.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 18/12/2026, devant la première mise en ligne de la refonte (ADR 0134), le propriétaire a écrit :

> « Ne mélange pas les styles »

Puis, pendant le chantier de la lame (ADR 0150) :

> « faut que tout ce que l'on fait soit épuré »

Dans la nuit, il a validé le prototype « v3 » de la refonte (hors du dépôt, `refonte-ux\v3\`) :
une interface sombre, des icônes au trait, la carte au code couleur PVE, PVP et alliés. Ce qui a
été mis en ligne a pourtant gardé l'Atlas : le papier clair, les icônes d'onglets gravées et
colorées, la rangée d'icônes des rubriques sous l'en-tête, les doubles cadres. Le 19/12/2026 au
matin, il a écrit, mot pour mot :

> « et tout le rendu que tu m'as montré dans la nuit n'a pas été push !! D'ailleurs, les icones
> doivent être détourés, comme s'ils étaient dans l'eau de la plaque du microscope. Et on peut
> enlever le 10 micro m à cet endroit il peut aller ailleurs, plus bar par exemple à coté de fig 1.
> REPRENDS l'INTEGRALITE DE CE QUE L ON S EST DIT ET FAIS UNE REFONTE TOTALE COMME DEMANDE. La
> carte, les icones, les fonctionnement plus simples expliqués, les coffres et le héros, là ya un
> mélange entre l'ancien et le nouveau c'est très laid. Les couleurs aussi. »

Les organites détourés et l'échelle « 10 µm » sont traités par l'ADR 0150 ; la carte, les héros,
les coffres et les récits par les lots suivants. Cet ADR pose la charte et le cadre de l'écran,
pour que tout le jeu change d'un coup et que les lots suivants partent d'elle.

## Décision

### 1. Ce que dit le prototype v3, validé par le propriétaire

- **Une interface sombre et nette** : la nuit (`--night`) pour les pages, des panneaux un peu plus
  clairs, le texte clair.
- **Des icônes au trait** pour l'interface ; **le monde est fait des gravures** du propriétaire
  (organites, APEX, héros, coffres, carte).
- **Le code couleur de la carte** : le monde (PVE) en vert-de-gris, les autres joueurs (PVP) en
  corail-rouge, les alliés en bleu.
- **Les couleurs de rareté** : commun, peu commun, rare, épique, légendaire, et le mythique au
  **dégradé signature** (du pêche au magenta).
- **Les pastilles de ressources** dans l'en-tête, « ZONE · jour N » au-dessus (voir l'en-tête :
  le soleil et le chiffre depuis l'ADR 0146).
- **La barre basse** Cellule · Carte · Héros · Récits · Plus, icônes au trait et libellés,
  pastilles et point or ; le rail à gauche sur ordinateur.
- **Épuré** : un seul filet, jamais de double cadre ni de trait décoratif.

Les valeurs sont celles du prototype (`refonte-ux\commun\gravure\gravure.css`), copiées dans
`packages/client/src/theme/tokens.css`. Contrastes des textes sur un panneau : le texte 14,7, le
texte secondaire 7,0, le corail 6,8, le vert 8,7, l'or 10,4 ; tous au-dessus de 4,5 (G-56).

### 2. Ce que nous avons choisi, et pourquoi (pas ses mots)

1. **Les polices du système** pour le texte et les titres (Segoe UI, San Francisco, Roboto),
   Bahnschrift pour les capitales, comme le prototype ; **Plex Mono reste** pour les chiffres. Le
   jeu ne télécharge plus Spectral (environ 750 octets de styles en moins au premier chargement,
   et ses fichiers de police). Une police v3 à télécharger aurait coûté du poids pour un gain
   faible : la police du système est nette sur chaque appareil.
2. **Les anciens noms de jetons renvoient vers la v3** (`--paper` vers `--panel`, `--ink` vers
   `--text`, `--prussian` vers `--white`…) : tout l'écran bascule d'un coup, sans réécrire les
   écrans des lots suivants ; ils disparaîtront lot après lot.
3. **La planche noire, ses teintes et les gravures PixiJS restent** jusqu'aux lots de la cellule
   et de la carte.
4. **Plus de rangée de rubriques.** Chaque onglet s'ouvre toujours sur une seule page : la lame,
   la carte, les quêtes du jour, les rapports, et pour Plus, ses **portes** : une liste en texte,
   rangée par onglet, qui mène à toutes les autres rubriques (Évolutions, Cellules filles, Gènes ;
   Rivaux, Événements, Calendrier ; Compagnon, Stock ; Défense ; Puissance, Gazette, Votre espèce,
   APEX, Muséum, Concours ; les six parties de l'Alliance). C'est le tableau « Une action, un
   endroit » du prototype (`refonte-ux\v3\INTENTION.md`) : ce qui n'a pas de place évidente va
   dans Plus. L'organite qui abrite une page y mène toujours (ADR 0125). Une page ouverte par une
   porte allume l'onglet Plus, où elle se trouve ; ce qui y attend compte sur Plus.
5. **Toucher un onglet ramène à sa page d'arrivée**, même s'il est déjà ouvert : il n'y a plus
   qu'une page par onglet, on ne se perd plus.
6. **Le plafond et le gain par minute quittent l'en-tête** : ils sont déjà dans la fiche de la
   ressource (ADR 0098), qu'un toucher sur la pastille ouvre. Une réserve pleine le dit d'un mot.
7. **Les boutons de l'en-tête** : l'aide et « Ma partie » passent à droite, au trait, à côté des
   repères ; le soleil du jour devient « ABYSSES · jour 21 » (la zone n'est écrite qu'une fois la
   carte ouverte ; voir l'en-tête : le soleil au trait et le chiffre depuis l'ADR 0146). Rien n'est en double : le calendrier reste un repère, ses pages ont leur porte
   dans Plus. Le temps avant la prochaine énergie et la puissance ne s'écrivent dans l'en-tête qu'à
   partir de 600 px de large ; au téléphone, ils sont dans la fiche de l'énergie et dans la page
   Puissance.
8. **Le retour des touchers** (« +N/min » sous une ressource qu'on récolte à la main) est retiré
   avec la ligne du gain par minute : la ressource qui monte le dit déjà.
9. **Au clavier**, tout ce qui a le focus porte le même contour : 2 px, en accent.
10. **L'alerte** (attaque, Léviathan, coup reçu) n'est plus un double filet garance : un filet
    corail, épaissi pour une attaque annoncée.
11. **La couronne graduée autour de la planche est retirée**, le grain du papier aussi
    (`--paper-grain` reste vide, pour les feuilles de la lame qui l'emploient encore).
12. **Les cellules filles** : la rubrique « Troupes » s'appelle « Cellules filles », le mot du jeu
    (G-34).

### 3. Ce qui a bougé dans le cadre

| Avant                                                              | Maintenant                                       |
| ------------------------------------------------------------------ | ------------------------------------------------ |
| la rangée d'icônes des rubriques, sous l'en-tête                   | supprimée ; les portes de Plus                   |
| « Ma partie » en haut à gauche                                     | en haut à droite, après l'aide                   |
| le soleil gravé et « 21 / 27 »                                     | le soleil au trait et « 21 » (ADR 0146)          |
| sous chaque ressource, le gain par minute et « max … »             | dans la fiche de la ressource seulement          |
| les icônes gravées des onglets, des boutons du haut et des repères | des icônes au trait (`ui/LineIcon.tsx`)          |
| l'Alliance, un bouton qui ouvrait une seconde rangée               | six portes dans Plus, sous le titre « Alliance » |
| la croix gravée des fiches                                         | un rond levé, la croix au trait                  |

### 4. Les règles de la charte qui changent

- **G-01, G-02, G-03, G-05, G-07, G-08, G-09** : deux familles au lieu d'une (le trait pour
  l'interface, la gravure pour le monde). Les icônes gravées encore employées par des écrans pas
  encore refaits (boutons de la goutte et de l'océan, signes du Centrosome, grille des gènes,
  arbre, marques d'allié et d'ennemi) sont un écart compté dans G-01, qui disparaît avec chaque
  lot.
- **G-06** : l'étiquette est une pilule ; au rang 5, le texte clair et le chiffre sombre.
- **G-10, G-11, G-12** : le bouton principal est la pilule blanche ; le texte des boutons passe à
  15 px.
- **G-19** : reprise telle que l'ADR 0150 l'a écrite (l'appui long sur la lame et le noyau).
- **G-27** : la nuit pour l'interface, la planche noire pour ce qui vit ; plus de papier.
- **G-39, G-41, G-43** : les polices et graisses ci-dessus.
- **G-45, G-46, G-47, G-49** : les coins des jetons, un seul filet, une seule ombre, jamais un
  cadre dans un cadre.
- **G-59** : les rôles des teintes (corail, vert, or) et le code de la carte.
- **Retirées, parce qu'elles n'ont plus de sens** : la règle « jamais d'ombre sur le papier » (il
  n'y a plus de papier), la règle des coins de 2 px, le filet double horizontal de 3 et 4 px, la
  couronne graduée de la planche, le grain du papier (§ 5 d'avant). La règle F-14 du cahier
  (`docs/regles/interface.md`) dit désormais « la charte v3 ».

## Le poids

Le premier chargement mesure ses styles à 19 337 octets compressés (`pnpm poids` : 18,9 Ko,
plafond 20 Ko), contre 20 449 avant (20,0 Ko) : la police Spectral, le grain, la rangée des
rubriques, les doubles filets et la couronne graduée partent ; les icônes au trait, l'en-tête et
les portes de Plus arrivent. Le code reste à 349,3 Ko (plafond 375). Aucun plafond n'est relevé.

## Conséquences

- Fichiers : `packages/client/src/theme/tokens.css`, `theme/app.css`, `theme/buttons.css`,
  `theme/plate.css`, `main.tsx` (Spectral n'est plus importé), les feuilles des écrans (le double
  filet et le grain retirés), `game/tabs.ts` (les pages d'arrivée, les portes),
  `game/tutorialMarks.ts`, `ui/LineIcon.tsx` et `ui/LineIcon.css` (nouveaux), `ui/MoreDoors.tsx`
  et `ui/MoreDoors.css` (nouveaux), `ui/TabBar.tsx`, `ui/TabPages.tsx`, `ui/Counters.tsx`,
  `ui/SeasonDay.tsx`, `ui/ScreenGlyph.tsx`, `ui/GlyphClose.tsx`, `ui/ScreenNotes.tsx`,
  `ui/AttackBand.tsx`, `ui/icons.tsx`, `ui/InfoRail.css`, `ui/WaitBadge.tsx` et `.css`,
  `ui/HelpButton.css`, `ui/WorldView.css`, `ui/Counters.css`, `theme/motion.css`,
  `game/useRoom.ts`, `game/glyphs.ts`, `game/tutorialReveal.ts`, `App.tsx` ; retirés :
  `ui/RubricBar.tsx`, `ui/RubricBar.css`, `game/taps.ts` (le retour des touchers) ; les textes (`packages/data/src/i18n/fr/tabs.ts`, `en/tabs.ts`, `fr/cell.ts`, `en/cell.ts` ;
  retirés : `rub.chart.ocean`, `tabs.rubrics`, `label.dayTotal`) ; la charte
  (`docs/identite/charte.md`, `docs/identite/jetons.json`) ; le livre de règles
  (`docs/regles/interface.md`, règle F-14) ; `CLAUDE.md` et `packages/client/CLAUDE.md` ; l'agent
  d'interface (`.claude/agents/interface-senior.md`, qui nommait encore l'Atlas).
- Les tests : `theme/typography.test.ts` (une seule police téléchargée, le texte en 400),
  `game/tabs.test.ts` (les pages d'arrivée, les portes, les pastilles), `game/tutorialMarks.test.ts`
  (l'anneau d'un tuto mène à Plus puis à la porte), `ui/TroopGlyph.test.ts` (le rang 5), `theme/plate.test.ts` (ni couronne ni cadre),
  `ui/InfoRail.test.ts`, `ui/WorldControls.test.ts`, `game/tutorialReveal.test.ts` (l'en-tête sans
  la rangée), les tests des glyphes (la porte Plus n'a pas d'icône gravée) ; retirés :
  `ui/RubricBar.test.ts`, `game/taps.test.ts`, `game/useRoom.test.ts`.
- Reste à faire, dans les lots suivants : la cellule et la lame en v3 (avec l'ADR 0150), la carte
  au code PVE, PVP et alliés, l'écran des héros et des coffres aux couleurs de rareté, les récits ;
  retirer les anciens noms de jetons et les icônes gravées d'interface à mesure ; la page de
  présentation et le film.
- Ce qu'on risque : un joueur qui cherchait une rubrique dans la rangée doit passer par Plus.
  Mesuré : le geste de l'onglet Plus, puis celui de la rubrique (`rubricGesture`) à l'ouverture
  d'une porte. Une porte compte aussi le geste de l'onglet où la rubrique est rangée (par exemple
  « Carte » pour Rivaux) : les deux chiffres se lisent ensemble.
- Plus apparaît dès le palier 2, avec la seule porte « Gènes » : la barre a deux onglets à ce
  moment-là (Cellule, Plus). Si l'écran du palier 2 paraît vide, c'est au lot de la cellule de
  ramener les Gènes sous la lame.
