# Audit statique de l'interface contre la charte « Atlas »

- Copie lue : `C:\Users\thier\Desktop\origins-27\charte-stricte` (branche `charte-stricte`, dernier commit `be3b294`), en lecture seule. Aucun fichier du dépôt n'a été modifié.
- Références : `docs/identite/charte.md` (la charte), `docs/regles/interface.md` (règles F-01 à F-22), `docs/regles/dette.json` (dette déjà inscrite), `scripts/regles/controles/styles.cjs` et `eslint.config.js` (contrôles existants).
- Champ : `packages/client/src` (ui/, theme/, game/, cell/, sound/, App.tsx, main.tsx), fichiers de test exclus ; `packages/data/src/i18n` (fr, en, science, link).
- Méthode : un analyseur de déclarations CSS (3 743 déclarations relevées, sélecteur et media query compris), des recherches par expressions régulières sur le TSX et le TS, et le chargement réel des dictionnaires FR/EN (1 676 clés chacun) et des glyphes gravés pour en lire les valeurs.
- Les numéros de ligne renvoient à l'état du 14/12/2026. Pour une déclaration CSS sur plusieurs lignes, c'est la première ligne.
- « Déjà en dette » : l'écart figure dans `docs/regles/dette.json`.

## Résumé chiffré

| Catégorie              | Chiffre clé                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Icônes              | 7 familles de dessin qui coexistent, plus des caractères Unicode. Traits de 0,6 à 3,6. Pictogrammes au trait affichés à 14, 18, 20 ou 26 px, icônes gravées à 30, 36, 38, 40 ou 42 px. 1 SVG fait main hors de toute famille (SeasonGate). 14 croix « × » écrites en texte. 18 flèches « → » collées à des liens dans le JSX. 7 clés i18n qui ne contiennent qu'un symbole (✓ ✓ ● ○ + − ?), en double FR/EN. Aucun émoji. Texte abîmé (mojibake) dans StatsPanel.tsx. |
| 2. Boutons             | 171 `<button>` écrits à la main dans 86 fichiers. Aucun composant bouton commun. 16 styles de bouton distincts dans les CSS. 1 cible de 40 px (`.organism`). Le bouton discret garde le double filet. `.button-strike` est vert. 16 `box-shadow` hors jetons.                                                                                                                                                                                                         |
| 3. Typographie         | 239 `font-size` : 92 jetons, 147 valeurs brutes, dont 86 hors de l'échelle. 31 tailles sous 12 px (18 viennent du jeton `--font-size-1`). 4 graisses, 14 interlignes et 11 interlettrages distincts, aucun en jeton. 24 règles en Bodoni : 1 sous 17 px, 6 en graisse 400, 14 pas en capitales. Aucun texte PixiJS.                                                                                                                                                   |
| 4. Couleurs            | 8 hexadécimaux en CSS, déjà en dette. 30 couleurs écrites ou calculées dans le TS hors `plate.ts`, aucune en dette. 121 emplois des anciens noms de jetons. 24 `color-mix()`. 2 dégradés.                                                                                                                                                                                                                                                                             |
| 5. Espacements, formes | 51 marges, retraits ou gaps en valeurs brutes. 11 valeurs de rayon distinctes ; 7 rayons bruts hors du jeton (4, 3 et 1 px, une forme organique), plus 2 « 2px » écrits en brut. 111 bordures en valeurs brutes, sur 6 épaisseurs différentes. 15 `z-index` bruts.                                                                                                                                                                                                    |
| 6. Mouvement           | 49 déclarations d'animation : 22 avec une durée ou une courbe en dur. 22 `@keyframes`, dont 8 qui grossissent (scale) et 5 boucles sans fin. Tout le CSS est coupé par « réduire les animations ». Les 3 vues PixiJS ralentissent au lieu de s'arrêter.                                                                                                                                                                                                               |
| 7. Son                 | Un registre unique (`game/soundCues.ts`, 15 sons), aucun son joué ailleurs. 20 événements du jeu sans son, en silence implicite. Le refus fait entendre le même clic qu'une réussite. Le bouton principal n'a pas de son à lui. `data/src/sound.ts` existe mais ne contient que les réglages et les mesures.                                                                                                                                                          |
| 8. Textes              | 4 clés avec un « ! » en FR, et les 4 mêmes en EN. Aucune majuscule pour crier. Aucun tutoiement. Anglicismes : « e-mail » (13 clés), « tuto(s) » (13), « zoom » (5), « badge » (1). Vocabulaire flottant pour les unités, les niveaux, les groupes et les sorties.                                                                                                                                                                                                    |
| 9. Fenêtres            | Un seul composant, `Dialog.tsx`. 6 fenêtres modales faites à la main ne passent pas par lui : aucune n'a Échap, ni le focus gardé, ni de titre relié. 5 ouvrent un voile `<div onClick>`, que le contrôle F-11 ne signale pas dans les faits. Plusieurs empilements sont possibles.                                                                                                                                                                                   |

---

## 1. Icônes

### 1.1 Les familles qui coexistent

| #   | Famille                                        | Où                                                                                                                                                          | Grille / taille affichée                                                                                                                                                                                                 | Trait                                                                                                                                                             | Contenu                                                                      |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| A1  | Pictogrammes d'organites au trait              | `ui/icons.tsx` `OrganelleIcon` (l. 10)                                                                                                                      | viewBox 24, 26 × 26 px ; 18 px dans `BuildQueue.css:22`                                                                                                                                                                  | **1,6** (conforme, § 7)                                                                                                                                           | 10 organites                                                                 |
| A2  | Pictogrammes des cellules filles et des proies | `ui/icons.tsx` `SMALL` (l. 149), `TroopIcon`, `PreyIcon`                                                                                                    | viewBox 24, 20 × 20 px ; 14 px dans `TroopPanel.css:76`                                                                                                                                                                  | **2** (écart : la charte dit 1,6)                                                                                                                                 | 28 troupes, 3 proies                                                         |
| A3  | Signes des ressources, pleins                  | `ui/icons.tsx` `ResourceIcon` (l. 118), `EnergyIcon` (l. 141)                                                                                               | viewBox 24, 20 px (sucre, briques, protéines), 18 px (énergie) ; recadrés à 14, 18 ou 20 px par les CSS                                                                                                                  | plein, sans trait                                                                                                                                                 | 4                                                                            |
| B   | Pictogrammes des médaillons de recherche       | `ui/TreeGlyph.tsx` (6 dessins + cadenas)                                                                                                                    | grille 24, mise à l'échelle 0,8 dans un médaillon de 48                                                                                                                                                                  | 2 × 0,8 = 1,6 en principe ; le CSS `ResearchTree.css` 147-264 impose 0,9 / 1 / 1,5 / 1,6 / 2,2 / 2,4                                                              | 7                                                                            |
| C   | Icônes gravées                                 | `game/glyphs*.ts` + `game/engrave.ts` + `ui/Glyph.tsx`, posées par `ScreenGlyph`, `TabBar`, `RubricBar`, `LensGlyphButton`, `GlyphButton`, `ScreenNotes`    | grille 48 ; affichées à 42 (`TabBar.css:64`), 36 (`TabBar.css:107`, écran large), 38 (`RubricBar.css:68`, `InfoRail.css:43`), 40 (`ScreenGlyph.css:7`, `LensGlyphButton.css:28`), **30** (`ScreenGlyph.css:20`, le jour) | contour 2,3 par défaut ; mesuré de 0 à **3,6** (voir 1.4) ; hachures 0,75 et pointillé 0,95 (`Glyph.css:60,65`)                                                   | 7 onglets, 12 + 11 rubriques, 8 boutons du haut, 4 boutons de carte, 1 océan |
| D   | Illustrations SVG en ligne                     | `ui/SporeChest.tsx` (coffre, viewBox 160 × 170), `ui/RivalVignette.tsx` (viewBox 44), `ui/ResearchTree.tsx` (médaillon, liens)                              | —                                                                                                                                                                                                                        | SporeChest : 0,8 / 0,9 / 1 / 1,2 / 1,4 / 1,6 / 1,8 / 2,2 / 2,5 / 3,5 (`app.css:2338-2434`) ; vignette : 1,4 / 0,6 / 1,1 en attributs, 0,6 en CSS (`app.css:3306`) | —                                                                            |
| E   | SVG fait main, hors de toute famille           | `ui/SeasonGate.tsx:89-92`                                                                                                                                   | viewBox 24, 20 px                                                                                                                                                                                                        | 1,8 (`app.css:704`, `.account-open svg`)                                                                                                                          | 1 silhouette « compte »                                                      |
| F   | Masque CSS                                     | `theme/tokens.css:114` `--tuto-hand` (main pleine, viewBox 24), utilisé par `TutorialLayer.css:123,137`                                                     | —                                                                                                                                                                                                                        | plein                                                                                                                                                             | 1 main                                                                       |
| G   | Images                                         | `/planches/cellule.svg` (`StillPlate.tsx:57`), `/planches/cellule-nue.svg` (`TitlePage.tsx:39`), `/planches/cellule-lavis.svg` (masque, `TitlePage.css:66`) | —                                                                                                                                                                                                                        | —                                                                                                                                                                 | 3                                                                            |
| H   | Caractères Unicode utilisés comme icônes       | voir 1.3                                                                                                                                                    | —                                                                                                                                                                                                                        | —                                                                                                                                                                 | × → ← ↻ ▴ ▾ ★ ✓ ● ○ + − ?                                                    |

Bilan : 7 familles de dessin (A à G) et une « famille » de caractères (H). Les épaisseurs de trait vont de 0,6 à 3,6. Le pictogramme au trait compte deux épaisseurs (1,6 et 2) pour un même rôle visuel, celui d'un petit signe dans le texte.

### 1.2 SVG écrits hors des fichiers d'icônes

Sont comptés ici les éléments `<svg>`, `<path>`, `<circle>`, `<rect>`, `<line>`, `<ellipse>`, `<g>`, `<clipPath>`, `<filter>` et `<feGaussianBlur>` des `.tsx`, tests exclus. Ils se trouvent dans `icons.tsx` (149), `Glyph.tsx` (10), `TreeGlyph.tsx` (4), puis :

- **`ui/SporeChest.tsx`**, 31 éléments (l. 45-118). C'est le coffre-champignon, que la charte nomme (§ 7). C'est une illustration, pas une icône : à autoriser nommément.
- **`ui/RivalVignette.tsx`**, 7 éléments (l. 54-77). C'est la vignette de rival, nommée par la charte (§ 6). Couleur calculée `hsl(...)` à la l. 50 (voir § 4).
- **`ui/ResearchTree.tsx`**, 4 éléments : l. 53 (`<path>` des liens), l. 123 (`<svg>` du médaillon), l. 125 et 127 (`<circle>`). C'est un dessin de structure, à autoriser.
- **`ui/SeasonGate.tsx:89-92`**, 3 éléments : `<svg width="20" height="20" viewBox="0 0 24 24">`, un cercle et un chemin pour la silhouette du bouton « Ma partie ». **Écart net** : le même bouton, dans `App.tsx:483-491`, passe par `GlyphButton glyph="account"`, qui donne le camée gravé de `glyphsScreen.ts:51`. Un même rôle a donc deux pictogrammes.
- Dans les tests (`Glyph.test.ts`, `EvolutionPanel.test.ts`, `DropButtons.test.ts`) : un élément chacun, à ignorer.

Aucun `createElementNS` ni `data:image/svg` dans le TS. Deux SVG sont dans `tokens.css` (le grain du papier et la main du tuto), où ils sont permis.

### 1.3 Caractères décoratifs utilisés comme icônes

Aucun émoji, nulle part : pas de caractère au-delà de U+1F000, pas de sélecteur de variante U+FE0F.

**Croix « × » écrite en texte comme bouton de fermeture (14)**. Le texte du bouton est le caractère lui-même, en `font-size: 30px` (`.close`, `app.css:550`) :

- `App.tsx:745`, `App.tsx:764`, `App.tsx:783`, `App.tsx:831`, `App.tsx:848`, `App.tsx:881`, `App.tsx:897`, `App.tsx:966`, `App.tsx:1090`
- `ui/AccountSheet.tsx:130`, `ui/FeedsPanel.tsx:374`, `ui/LossNote.tsx:23`, `ui/RivalsView.tsx:220`, `ui/SheetFrame.tsx:49`

**Flèche « → » collée en fin de lien ou de bouton dans le JSX (18)** :

- `ui/AccountSheet.tsx:110` (dans `<span aria-hidden>`)
- `ui/AdvancedSheet.tsx:66`, `ui/AdvancedSheet.tsx:79`
- `ui/JournalRow.tsx:92`, `ui/JournalRow.tsx:174`
- `ui/LegalPanel.tsx:21`
- `ui/NotifyPanel.tsx:48` (aria-hidden)
- `ui/NucleusPart.tsx:44`
- `ui/ResearchView.tsx:64`
- `ui/SheetOffer.tsx:56`, `ui/SheetOffer.tsx:77`
- `ui/SoundPanel.tsx:64`, `ui/SoundPanel.tsx:72` (aria-hidden)
- `ui/StorageHint.tsx:41`
- `ui/TroopBar.tsx:61`
- `ui/TroopPanel.tsx:75`
- `ui/ZoomPanel.tsx:32` (aria-hidden)

Ces flèches sont aussi du texte en dur (F-07) : elles ne viennent pas de `@o27/data`.

**Autres symboles dans le JSX** :

- `ui/AccountSheet.tsx:143` : `← {t("menu.back")}`
- `ui/JournalRow.tsx:161` : `↻` (aria-hidden)
- `ui/JournalSheet.tsx:143` : `{open ? "▴" : "▾"}` (aria-hidden)
- `ui/FeedbackPanel.tsx:70` : `★`, bouton de note en étoiles
- `ui/PartyPicker.tsx:87` `−` et `ui/PartyPicker.tsx:101` `+` (boutons de quantité) ; `ui/WorldView.tsx:453` `−` et `ui/WorldView.tsx:465` `+` (boutons de zoom) ; `App.tsx:676` `<span className="plus">+</span>` (emplacement d'organite vide, en Bodoni 30 px)
- `ui/PoliticsPanel.tsx:42` : `"?"` en dur pour un nom inconnu

**Clés i18n qui ne contiennent qu'un symbole ou qui en portent un (FR et EN)** :

- `map.onMark` = `✓` (`fr/comfort.ts:64`, `en/comfort.ts:61`), utilisé par `DropButtons.tsx:31` (récolte automatique allumée)
- `help.signDone` = `✓` (`fr/faq.ts:17`, `en/faq.ts:19`), `HelpSheet.tsx:96`
- `tuto.done` = `✓ Fait · À savoir` (`fr/tutorials.ts:9`, `en/tutorials.ts:7`)
- `tuto.markDone` = `●` et `tuto.markLeft` = `○` (`fr/tutorials.ts:13-14`, `en/tutorials.ts:11-12`), `TutorialLayer.tsx:31`
- `help.signOpen` = `−` et `help.signClosed` = `+` (`fr/faq.ts:15-16`, `en/faq.ts:17-18`), `HelpSheet.tsx:40`
- `label.guardUnknown` = `?` (`fr/rivals.ts:16`, `en/rivals.ts:18`)
- `help.lexicon` = `Les mots du jeu →` (`fr/faq.ts:14`, `en/faq.ts:16`)
- Flèche de notation (« devient ») : `alliance.techNext` (`fr/alliance.ts:127`), `closing.choices` (`fr/closing.ts:37`), `tree.effect.next` (`fr/tree.ts:14`), et les mêmes en EN. C'est une notation plus qu'une icône, à trancher.
- Signe de multiplication, permis comme signe mathématique : `speed.title` « Essai ×{n} », `speed.switch`, `troops.doubleHit` « ×2 », `action.trainSome` « {n} × {name} », `left.born`. Côté JSX : `BattleSheet.tsx:150` (` ×${…}`), `BattleSheet.tsx:157`, `SpeedBadge.tsx:27`.

**Texte abîmé (mojibake) : un fichier enregistré deux fois en UTF-8**. `ui/StatsPanel.tsx` :

- l. 13 `"â€“"` (pour « – »)
- l. 17-18 (commentaire) `oÃ¹`, `jouÃ©`, `d'oÃ¹`
- l. 111 `"â€“"`
- l. 202 `"â€“"`
- l. 210 `${"â˜…".repeat(entry.rating)} Â· ` (pour « ★ » et « · »)
- l. 214 `` ` Â· ${entry.lang}` ``

Trois de ces textes sont en dette au titre de F-07 (« Â· », « â€“ »), mais pas comme un défaut d'encodage. C'est un **bug visible** dans le panneau des statistiques du gardien.

**Permis (ponctuation et typographie du texte)** : « » (437 paires), ’ (467), — (27), – (2), … (64), « · » (200 dans le code et les données, dont 152 hors commentaires), − signe moins (32), ° µ ᵉ, espace insécable. Remarque F-07 : une cinquantaine de lignes JSX recollent deux traductions avec `" · "` (par exemple `App.tsx:735`, `ApexSheets.tsx:105`, `EventsSheet.tsx:76`, `GazetteSheet.tsx:158-159`, `WorldView.tsx:272`, `WorldView.tsx:441`, `TitlePage.tsx:30` déjà en dette). C'est hors charte visuelle, mais c'est un écart au cahier F.

### 1.4 Épaisseurs des icônes gravées (valeurs lues dans les glyphes)

Répartition des épaisseurs de trait de toutes les couches des glyphes gravés (contour d'un corps ou trait) : 0 (remplissage seul) ×34, 0,8 ×5, 0,9 ×24, 1 ×18, 1,1 ×9, 1,2 ×20, 1,3 ×16, 1,4 ×15, 1,5 ×19, 1,6 ×21, 1,7 ×14, 1,8 ×19, 1,9 ×3, 2 ×15, 2,2 ×6, **2,3 ×63** (la valeur par défaut), 2,4 ×6, 2,5 ×1, 2,6 ×8, **3 ×1, 3,4 ×1, 3,6 ×1**.

La charte veut, pour une icône, 2,3 au premier plan et 0,8 à 2,2 pour une forme secondaire. Écarts :

- au-dessus de 2,3 : 2,4 à 2,6 (15 traits) et plus de 2,6 (3 traits) : `glyphsScreen.ts` `words`, manche de la loupe, 3,4 (l. 113) ; `glyphsScreen.ts` `alert`, barre du point d'exclamation, 3,6 (l. 137) ; `glyphsRubricsA.ts` `troops`, 3.

Tailles d'affichage hors de la plage 38 à 42 px de la charte : `ScreenGlyph.css:20` `.screen-glyph.is-day` à 30 px ; `TabBar.css:107` `.tabbar-glyph` à 36 px (écran large).

### 1.5 Un rôle, plusieurs dessins / un dessin, plusieurs rôles

**Un même rôle, deux dessins ou plus** :

- **« Ma partie » (compte)** : la silhouette faite main de `SeasonGate.tsx:89` et le camée gravé `SCREEN_GLYPHS.account` (`App.tsx:484`).
- **« Langue »** : le glyphe gravé `lang` (bulle et globe) dans le jeu, mais le texte `closing.otherLang` sur un bouton de `SeasonGate.tsx:71-78`.
- **Le tuto** : la main ☞ gravée (`glyphsScreen.ts:142`, repère de gauche) et la main pleine `--tuto-hand` (`tokens.css:114`), qui montre le geste.
- **Défendre** : trois boucliers. `OrganelleIcon wall` (`icons.tsx:100`), `TreeGlyph shield` (`TreeGlyph.tsx:8`), rubrique gravée `defense` (`glyphsRubricsA.ts:193`). Chacun est cohérent dans sa famille, mais trois tracés différents.
- **Les quêtes** : l'onglet montre le champignon-coffre (`glyphsTabs.ts:99`), la rubrique la liste cochée (`glyphsRubricsA.ts:135`).
- **Les rivaux** : l'onglet montre le rond qui frappe le losange (`glyphsTabs.ts:125`), la rubrique la mire (`glyphsRubricsA.ts:176`).

**Un même dessin, deux rôles** :

- **La double hélice** : le Noyau, qui exprime les évolutions (`icons.tsx`, case `nucleus`), un gène dans l'arbre (`TreeGlyph.tsx:18`), la rubrique « gènes » (`glyphsRubricsA.ts:103`).
- **Le champignon-coffre** : il dit « récompense, coffre » (`SporeChest`) et sert d'icône à l'onglet des quêtes (`glyphsTabs.ts:99`).
- **Le disque plein ●** : la charte le réserve au signe de marge « gagné » (§ 6) ; il sert aussi de « geste fait » dans la bande du tuto (`tuto.markDone`).
- **La coche ✓** : « tuto fait » (`help.signDone`, `tuto.done`) et « récolte automatique allumée » (`map.onMark`).
- **L'étoile** : « le prochain événement » (`glyphsScreen.ts` `events`), « le premier » (`glyphsTabs.ts` `ranking`), et la note de l'avis (★, `FeedbackPanel.tsx:70`).
- Les identifiants `help` et `events` désignent deux dessins différents selon la famille : la rubrique `help` est l'entraide, l'écran `help` est la bouée ; la rubrique `events` est une source chaude, l'écran `events` est le calendrier. Ce n'est pas une collision visuelle, mais le nommage prête à confusion.

### 1.6 Contrôles automatiques proposés

1. **« Aucun SVG hors des familles »** (test vitest qui lit les fichiers, ou `pnpm regles`). Sur `packages/client/src/**/*.tsx`, commentaires retirés, chercher `/<(svg|path|circle|rect|line|polyline|polygon|ellipse|g|use|clipPath|filter|fe[A-Z]\w*)\b/`. Liste blanche : `ui/icons.tsx`, `ui/Glyph.tsx`, `ui/TreeGlyph.tsx`, `ui/SporeChest.tsx`, `ui/RivalVignette.tsx`, `ui/ResearchTree.tsx`, `*.test.*`. Aujourd'hui : 1 fichier en écart (`SeasonGate.tsx`).
   - Faux positifs : un SVG cité en commentaire (`TreeGlyph.tsx:23` écrit `` `<svg>` ``), d'où le retrait des commentaires ; des génériques TypeScript (`<T>`), écartés par le `\b` et la casse.
2. **« Aucun pictogramme Unicode »** sur les textes JSX et sur les valeurs FR/EN (dictionnaires chargés). Expression : `/[\u2190-\u21FF\u2300-\u23FF\u25A0-\u25FF\u2600-\u27BF\u2B00-\u2BFF\u{1F000}-\u{1FAFF}\uFE0F]/u`, plus `✓✔✗✕★☆` explicitement. Aujourd'hui : 22 lignes JSX (18 « → », plus ←, ↻, ▴▾ et ★), 9 clés par langue. À part, une règle : « une clé i18n n'est jamais faite d'un seul signe sans lettre » (`/^[^\p{L}\p{N}{]*$/u`, appliquée à la valeur), ce qui touche 7 clés par langue.
   - Faux positifs : la flèche de notation « {now} → {next} » (à mettre en liste blanche par clé, ou à remplacer par un mot) ; `×` entre chiffres ou devant `{n}`, qui doit passer avec `/(\d|\})\s?×|×\s?(\d|\{)/` ; `☞` dans un commentaire.
3. **« Pas de caractère seul dans un bouton »** : sur le JSX, `/>\s*[×✕✓←→↻▴▾★+−?]\s*</`, ou une règle AST : un `JSXText` d'un seul signe dans un `<button>`. Aujourd'hui : 14 croix, 1 étoile, 4 ± et 1 « + ». Cela forcera une icône de fermeture gravée commune.
4. **« Pas de mojibake »** dans tout le dépôt : `/Ã[\x80-\xBF]|Â[\x80-\xBF·]|â€|â˜/`. Aucun faux positif attendu. Aujourd'hui : `StatsPanel.tsx`, 7 lignes.
5. **Épaisseurs** :
   - dans `icons.tsx`, toute valeur `strokeWidth` vaut 1,6. Expression `strokeWidth:\s*(?!1\.6\b)[\d.]+` ; aujourd'hui `SMALL`, à la l. 155 ;
   - test sur les glyphes gravés, en important les modules comme ce rapport l'a fait : toute couche a une épaisseur dans [0,75 ; 2,3], plus une liste blanche nommée. Aujourd'hui : 18 couches au-dessus de 2,3 ;
   - `stroke-width` en CSS interdit hors de `Glyph.css`, `ResearchTree.css` et des sélecteurs `.spore*` et `.rival-vignette*`.
6. **Tailles d'icône gravée** : dans les CSS, `width` et `height` des sélecteurs `*-glyph*` dans [38 ; 42] px ou `var(--touch)`. Faux positifs : `.screen-glyph.is-day` (30 px) et le `.tabbar-glyph` d'écran large (36 px), à trancher. Mieux encore : un jeton `--glyph-size`.
7. Un rôle, un dessin : non automatisable de façon fiable. Approche utile : une table `rôle → glyphe` dans `game/glyphs.ts`, et un test qui vérifie que chaque `aria-label` de bouton d'icône (`account.open`, `menu.lang`…) ne mène qu'à un seul glyphe.

---

## 2. Boutons

### 2.1 Composant commun ?

**Non.** Il n'existe pas de `Button.tsx`. Des enveloppes existent pour des cas précis :

- `ui/GlyphButton.tsx` (boutons du haut, icône gravée et bulle de nom) ;
- `ui/LensGlyphButton.tsx` (boutons de la goutte et de l'océan) ;
- `ui/SheetAction.tsx` (le bouton d'action d'une fiche d'organite, **1 seul emploi** : `App.tsx`) ;
- `ui/UndoButton.tsx`, `ui/HelpButton.tsx`.

Le reste est écrit à la main : **171 `<button>` dans 86 fichiers**. App.tsx en compte 12, WorldView 9, RivalsView 6, ChatLineItem 5.

### 2.2 Classes utilisées sur les `<button>` (nombre d'emplois)

24 `button` · 24 `link-button` · 14 `close` · 14 `button button-small` · 14 `button button-quiet` · 8 `button button-small button-quiet` · 5 `step` · 3 `menu-entry` · 3 `filter-chip` · 2 `link-button journal-battle` · 2 `organism organism-home` · 2 `button button-strike` · 2 `season-next is-danger` · 1 chacun : `lens-back`, `slot…`, `strike`, `link-button menu-back`, `shop-item`, `button battle-foe-show`, `button button-quiet button-small` (même chose que la variante small quiet, dans un autre ordre), `cheat-judge-verdict`, `chest-box`, `button coords-go-show`, `dialog-backdrop`, `event-row…`, `star…`, `mutate`, `help-question`, `help-go`, `info-rail-button…`, `rank-tab…` (×3), `lens-pill lens-glyph…`, `place…`, `move-pick`, `mutation…`, `filter-chip notify-panel-toggle`, `pigments-dot`, `button quest-claim`, `bubble`, `research-tree-node…`, `research-lab`, `rubric…`, `season-next`, `lang`, `account-open`, `button button-small sound-panel-toggle`, `speed-pill`, `still-plate-touch`, `tabbar-tab…`, `troop-pick`, `tuto-skip`, `tuto-skip tuto-skip-all`, `tuto-got-it`, `organism organism-event…`, `organism organism-deposit…`, `organism organism-predator…`, `rival…`, `lens-corner lens-corner-left`, `lens-corner lens-corner-right`, `button button-small zoom-panel-toggle`. Il y a aussi 5 boutons dont la classe est écrite sur plusieurs lignes : `WorldView.tsx:316`, `WorldView.tsx:343`, `WorldView.tsx:376` (organismes), `RivalsView.tsx:73` (rival), `ChestOverlay.tsx:146` (bouton).

Liste complète (fichier:ligne, classe) :

- `App.tsx:1089` "close"
- `App.tsx:639` "lens-back"
- `App.tsx:662` {`slot${id === "nucleus" ? " is-core" : ""}
- `App.tsx:737` "close"
- `App.tsx:756` "close"
- `App.tsx:775` "close"
- `App.tsx:823` "close"
- `App.tsx:840` "close"
- `App.tsx:873` "close"
- `App.tsx:889` "close"
- `App.tsx:902` "strike"
- `App.tsx:958` "close"
- `ui/AccountLink.tsx:113` "button"
- `ui/AccountSheet.tsx:100` "menu-entry"
- `ui/AccountSheet.tsx:129` "close"
- `ui/AccountSheet.tsx:135` "link-button menu-back"
- `ui/AccountSheet.tsx:166` "button button-small"
- `ui/AdvancedSheet.tsx:58` "link-button"
- `ui/AdvancedSheet.tsx:71` "link-button"
- `ui/AllianceParts.tsx:152` "button button-small button-quiet"
- `ui/AllianceParts.tsx:163` "button button-small"
- `ui/AllianceParts.tsx:199` "shop-item"
- `ui/AllianceParts.tsx:257` "button button-small button-quiet"
- `ui/AllianceSheet.tsx:147` "button button-small"
- `ui/AllianceSheet.tsx:158` "button button-small"
- `ui/ApexSheets.tsx:259` "link-button"
- `ui/ApexSheets.tsx:91` "button"
- `ui/BattleFoeAt.tsx:39` "button battle-foe-show"
- `ui/BuildQueue.tsx:25` "link-button"
- `ui/BuildingNote.tsx:30` "button button-small button-quiet"
- `ui/ChatLineItem.tsx:117` "link-button"
- `ui/ChatLineItem.tsx:37` "link-button"
- `ui/ChatLineItem.tsx:49` "link-button"
- `ui/ChatLineItem.tsx:61` "link-button"
- `ui/ChatLineItem.tsx:82` "link-button"
- `ui/ChatPanel.tsx:145` "button button-small"
- `ui/CheatJudge.tsx:50` "button button-small"
- `ui/CheatJudgeChoose.tsx:37` "button button-small"
- `ui/CheatJudgeChoose.tsx:46` "link-button"
- `ui/CheatJudgeConfirm.tsx:41` "button button-small"
- `ui/CheatJudgeConfirm.tsx:50` "link-button"
- `ui/CheatPanel.tsx:84` "button button-quiet button-small"
- `ui/CheatVerdicts.tsx:32` "cheat-judge-verdict"
- `ui/ChestOverlay.tsx:101` "chest-box"
- `ui/ChestOverlay.tsx:119` "button button-quiet"
- `ui/ChestOverlay.tsx:142` "button"
- `ui/ChestOverlay.tsx:146` (aucune)
- `ui/CombatCard.tsx:87` "button button-quiet"
- `ui/CombatCard.tsx:96` "button"
- `ui/CompanionPanel.tsx:106` "button button-quiet"
- `ui/CompanionPanel.tsx:90` "button button-small"
- `ui/CoordsGo.tsx:68` "button coords-go-show"
- `ui/CrashScreen.tsx:41` "button"
- `ui/DefensePanel.tsx:100` "button button-quiet"
- `ui/DefensePanel.tsx:63` "button button-quiet"
- `ui/DeletePanel.tsx:50` "button"
- `ui/DeletePanel.tsx:53` "button button-quiet"
- `ui/Dialog.tsx:74` "dialog-backdrop"
- `ui/DrillDetail.tsx:45` "button button-small"
- `ui/EventsSheet.tsx:62` {`event-row is-${event.kind}`}
- `ui/EvolutionDetail.tsx:53` "button button-small"
- `ui/EvolutionPanel.tsx:45` "button button-small button-quiet"
- `ui/FeedbackPanel.tsx:59` {`star${rating !== null && value <= rating ? " is-on" : ""}`}
- `ui/FeedbackPanel.tsx:91` "button"
- `ui/FeedsPanel.tsx:262` "link-button journal-battle"
- `ui/FeedsPanel.tsx:277` "button button-quiet"
- `ui/FeedsPanel.tsx:373` "close"
- `ui/FeedsPanel.tsx:393` "button"
- `ui/GazetteSheet.tsx:193` "button button-small"
- `ui/GenesPanel.tsx:57` "mutate"
- `ui/GlyphButton.tsx:22` {props.className}
- `ui/HelpSheet.tsx:27` "help-question"
- `ui/HelpSheet.tsx:47` "link-button"
- `ui/HelpSheet.tsx:99` "help-go"
- `ui/InfoRail.tsx:109` {`info-rail-button${item.danger === true ? " is-danger" : ""}${isOpen ? " is-open" : ""}`}
- `ui/JournalRow.tsx:153` "link-button"
- `ui/JournalRow.tsx:165` "link-button"
- `ui/JournalRow.tsx:178` "link-button"
- `ui/JournalRow.tsx:84` "link-button journal-battle"
- `ui/JournalSheet.tsx:133` "link-button"
- `ui/JournalSheet.tsx:45` {`rank-tab${tab === id ? " is-on" : ""}`}
- `ui/JournalSheet.tsx:63` "link-button"
- `ui/LensGlyphButton.tsx:31` {`lens-pill lens-glyph${on} ${props.className ?? ""}`}
- `ui/LexiconSheet.tsx:28` {`rank-tab${science === value ? " is-on" : ""}`}
- `ui/LinkArrivalSheet.tsx:82` "button"
- `ui/LinkArrivalSheet.tsx:86` {arrival === "failed" ? "link-button" : "button"}
- `ui/LossNote.tsx:22` "close"
- `ui/MapFilterBar.tsx:50` "filter-chip"
- `ui/MapView.tsx:167` "organism organism-home"
- `ui/MapView.tsx:185` {`place place-${kind}
- `ui/MapView.tsx:295` "button button-quiet"
- `ui/MapView.tsx:319` "button"
- `ui/MigrateSheet.tsx:68` "button"
- `ui/MoveMarks.tsx:38` "move-pick"
- `ui/MoveSheet.tsx:66` "button"
- `ui/MuseumFilterBar.tsx:39` "filter-chip"
- `ui/MuseumFilterBar.tsx:55` "filter-chip"
- `ui/MutationChoice.tsx:101` "button"
- `ui/MutationChoice.tsx:57` {`mutation${picked === id ? " is-picked" : ""}`}
- `ui/NotifyPanel.tsx:40` "menu-entry"
- `ui/NotifyPanel.tsx:78` "filter-chip notify-panel-toggle"
- `ui/NucleusPart.tsx:36` "button button-quiet"
- `ui/OnDemand.tsx:90` "button"
- `ui/PartyPicker.tsx:78` "step"
- `ui/PartyPicker.tsx:92` "step"
- `ui/PigmentPicker.tsx:33` "pigments-dot"
- `ui/PoliticsPanel.tsx:123` "button button-small button-quiet"
- `ui/PoliticsPanel.tsx:134` {`button button-small${asking ? "" : " button-quiet"}`}
- `ui/PoliticsPanel.tsx:83` "button button-small button-quiet"
- `ui/PreySheet.tsx:102` "button button-quiet"
- `ui/PreySheet.tsx:139` "button"
- `ui/PreySheet.tsx:152` "button button-quiet"
- `ui/PreySheet.tsx:90` "button button-strike"
- `ui/QuestSheet.tsx:54` "button quest-claim"
- `ui/RaidBubble.tsx:87` "bubble"
- `ui/RankingSheet.tsx:60` {`rank-tab${id === category ? " is-on" : ""}`}
- `ui/ResearchTree.tsx:109` {`research-tree-node is-${node.look}${chosen ? " is-chosen" : ""}`}
- `ui/ResearchView.tsx:49` "research-lab"
- `ui/ReturnSummary.tsx:100` "button"
- `ui/RivalsView.tsx:219` "close"
- `ui/RivalsView.tsx:332` "button button-quiet"
- `ui/RivalsView.tsx:357` "button button-strike"
- `ui/RivalsView.tsx:369` "button button-quiet"
- `ui/RivalsView.tsx:432` "button"
- `ui/RivalsView.tsx:73` (aucune)
- `ui/RubricBar.tsx:60` {`rubric${rubric === current ? " is-on" : ""}`}
- `ui/SanctionSheet.tsx:63` "button"
- `ui/ScreenNotes.tsx:153` "season-next"
- `ui/ScreenNotes.tsx:56` "season-next is-danger"
- `ui/ScreenNotes.tsx:66` "season-next is-danger"
- `ui/SeasonGate.tsx:71` "lang"
- `ui/SeasonGate.tsx:80` "account-open"
- `ui/SeasonSheets.tsx:103` "button"
- `ui/SessionLostSheet.tsx:143` "button"
- `ui/SessionLostSheet.tsx:158` "link-button"
- `ui/SessionLostSheet.tsx:35` "button"
- `ui/SessionLostSheet.tsx:38` "link-button"
- `ui/SheetAction.tsx:39` "button"
- `ui/SheetFrame.tsx:43` "close"
- `ui/SheetOffer.tsx:50` "link-button"
- `ui/SheetOffer.tsx:69` "link-button"
- `ui/SoundPanel.tsx:91` "button button-small sound-panel-toggle"
- `ui/SpeedBadge.tsx:18` "speed-pill"
- `ui/StillPlate.tsx:70` "still-plate-touch"
- `ui/StillPlate.tsx:87` "button button-small"
- `ui/Stock.tsx:227` "button button-small"
- `ui/Stock.tsx:282` "button button-small button-quiet"
- `ui/StorageHint.tsx:35` "link-button"
- `ui/TabBar.tsx:44` {`tabbar-tab${tab === current ? " is-on" : ""}`}
- `ui/TitlePage.tsx:48` "button"
- `ui/TroopBar.tsx:105` "step"
- `ui/TroopBar.tsx:55` "link-button"
- `ui/TroopBar.tsx:84` "step"
- `ui/TroopLine.tsx:36` "troop-pick"
- `ui/TroopLine.tsx:68` "step"
- `ui/TroopPanel.tsx:69` "link-button"
- `ui/TutorialLayer.tsx:102` "tuto-got-it"
- `ui/TutorialLayer.tsx:53` "tuto-skip tuto-skip-all"
- `ui/TutorialLayer.tsx:64` "tuto-skip"
- `ui/UndoButton.tsx:24` "button button-small button-quiet"
- `ui/WorldView.tsx:289` {`organism organism-event is-${event.kind}${closed ? " is-closed" : ""}${target !== null ? " is-target" : ""}`}
- `ui/WorldView.tsx:316` (aucune)
- `ui/WorldView.tsx:343` (aucune)
- `ui/WorldView.tsx:376` (aucune)
- `ui/WorldView.tsx:404` "organism organism-home"
- `ui/WorldView.tsx:443` "lens-corner lens-corner-left"
- `ui/WorldView.tsx:455` "lens-corner lens-corner-right"
- `ui/WorldView.tsx:653` "button button-quiet"
- `ui/WorldView.tsx:677` "button"
- `ui/ZoomPanel.tsx:24` "menu-entry"
- `ui/ZoomPanel.tsx:54` "button button-small zoom-panel-toggle"

### 2.3 Variantes de bouton dans les CSS et leurs styles

| Classe                    | Fichier:ligne                            | Fond                                           | Filet                                          | Rayon           | Hauteur                                        | Taille de texte                                           | Conforme ?                                                                             |
| ------------------------- | ---------------------------------------- | ---------------------------------------------- | ---------------------------------------------- | --------------- | ---------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `.button` (principal)     | `app.css:583`                            | `var(--action)` (ancien nom du bleu de Prusse) | `var(--line)` + `var(--shadow)` (double filet) | `var(--radius)` | `min-height: var(--touch)`, `min-width: 160px` | **18px** (la charte dit 17 ; 18 n'est pas dans l'échelle) | presque : taille hors échelle, ancien nom de jeton                                     |
| `.button:active`          | `app.css:601`                            | —                                              | `box-shadow: 0 0 0 1px var(--ink)` brut        | —               | —                                              | —                                                         | conforme sur le fond (le double filet se resserre), valeur brute                       |
| `.button:disabled`        | `app.css:609`                            | `--paper-deep`                                 | pointillé `--ink-soft`, sans double filet      | —               | —                                              | —                                                         | conforme                                                                               |
| `.button.button-small`    | `app.css:186`                            | idem                                           | idem                                           | idem            | **44px** brut                                  | **15px** brut                                             | à jetonner                                                                             |
| `.button-quiet` (discret) | `app.css:789`                            | papier patiné                                  | **garde le double filet** hérité de `.button`  | —               | —                                              | 18px                                                      | **écart** : la charte veut un filet simple                                             |
| `.button-strike`          | `app.css:943`                            | `var(--algae)`, **vert-de-gris**               | double filet                                   | —               | —                                              | —                                                         | **écart** « une teinte, un rôle » : un bouton d'action en vert                         |
| `.close`                  | `app.css:550`                            | transparent                                    | aucun                                          | —               | `var(--touch)`                                 | **30px**, le caractère ×                                  | **écart** : icône en caractère, taille hors échelle                                    |
| `.link-button`            | `app.css:2693`                           | aucun                                          | aucun, souligné                                | —               | `var(--touch)`                                 | hérité                                                    | pas dans la charte (variante « lien »)                                                 |
| `.menu-entry`             | `app.css:2871`                           | papier                                         | `var(--line)`                                  | `var(--radius)` | `var(--touch)`                                 | **16px**                                                  | taille hors échelle                                                                    |
| `.step`                   | `app.css:878`                            | papier                                         | `var(--line)`                                  | `var(--radius)` | `var(--touch)`                                 | **22px** Plex Mono                                        | **écart** à l'état éteint : `opacity: 0.35` au lieu du pointillé et du papier foncé    |
| `.mutate`                 | `app.css:947`                            | papier                                         | `var(--line)`                                  | `var(--radius)` | `var(--touch)`                                 | 15px                                                      | à jetonner                                                                             |
| `.filter-chip`            | `Filters.css:11`                         | papier                                         | **`1px solid var(--rule)`**                    | `var(--radius)` | `var(--touch)`                                 | `--font-size-3`                                           | filet hors jeton                                                                       |
| `.lens-pill`              | `app.css:1421`, `LensGlyphButton.css:10` | —                                              | —                                              | —               | 44px, puis `var(--touch)`                      | —                                                         | un nom de « pilule », mais pas de forme pilule                                         |
| `.lens-corner`            | `app.css:1611-1614`                      | —                                              | —                                              | **50 %**        | 44px                                           | —                                                         | **à vérifier** : la charte (ADR 0090) veut une case carrée de 48 px sur l'océan        |
| `.organism`               | `app.css:1372-1379`                      | —                                              | `2px solid color-mix(...)`                     | 50 %            | **40 × 40 px**                                 | —                                                         | **écart** : zone tactile < 44 px                                                       |
| `.bubble`                 | `app.css:1223-1230`                      | —                                              | —                                              | 50 %            | 64px                                           | —                                                         | rond, à classer                                                                        |
| `.star`                   | `app.css:2914`                           | —                                              | —                                              | —               | `var(--touch)`                                 | —                                                         | le caractère ★                                                                         |
| `.lang`                   | `app.css:669`                            | aucun                                          | aucun                                          | —               | `var(--touch)`                                 | 13px Plex Mono, 0,08em                                    | un bouton texte « EN » au lieu du glyphe gravé (seulement sur la page de saison close) |

Pas de forme pilule nulle part : aucun `border-radius` à 999px ou 100px. Rayons de plus de 2 px hors médaillons ronds : seulement sur des barres et des étiquettes, pas sur des boutons (voir § 5).

**Ombres hors jetons** (`box-shadow` différent de `none`, `--shadow`, `--shadow-big`, `--relief` ou `--plate-shade`), 16. Ce sont toutes des anneaux sans flou, des variantes du filet. Trois sont des halos adoucis par `color-mix`, que la charte proscrit (« pas de halo ») : `.lens-pill.is-on` (`app.css:2593`), `.slot.is-core.is-built` (`app.css:2783`), `.foe-mark` (`FoeMark.css:9`).

- `theme/app.css:603` .button:active:not(:disabled) — `box-shadow: 0 0 0 1px var(--ink)`
- `theme/app.css:780` .place.is-target — `box-shadow: 0 0 0 2px var(--plate), 0 0 0 3.5px var(--plate-gamboge)`
- `theme/app.css:2593` .lens-pill.is-on — `box-shadow: 0 0 0 3px color-mix(in srgb, var(--algae) 35%, transparent)`
- `theme/app.css:2783` .slot.is-core.is-built:not(.is-building) — `box-shadow: 0 0 0 3px transparent, 0 0 0 4px color-mix(in srgb, var(--bone) 45%, transparent)`
- `theme/motion.css:17` .alarm — `box-shadow: inset 0 0 0 3px var(--madder), inset 0 0 0 5px var(--paper), inset 0 0 0 6.5px var(--madder)`
- `theme/motion.css:35` 0% — `box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--madder), var(--plate-shade)` [@keyframes hit]
- `theme/motion.css:47` 45% — `box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--madder), var(--plate-shade)` [@keyframes hit]
- `theme/motion.css:79` 0% — `box-shadow: 0 0 0 2px var(--plate), 0 0 0 3.5px var(--bone)` [@keyframes level-pop]
- `theme/motion.css:91` 100% — `box-shadow: 0 0 0 6px transparent, 0 0 0 7.5px transparent` [@keyframes level-pop]
- `theme/motion.css:102` .loss.is-good — `box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--verdigris)`
- `theme/motion.css:116` 0% — `box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px transparent` [@keyframes victory-line]
- `theme/motion.css:122` 60% — `box-shadow: 0 0 0 4px var(--paper), 0 0 0 5.5px var(--verdigris)` [@keyframes victory-line]
- `ui/FoeMark.css:9` .foe-mark — `box-shadow: 0 0 0 4px color-mix(in srgb, var(--plate-enemy) 30%, transparent)`
- `ui/PigmentPicker.css:34` .pigments-dot — `box-shadow: inset 0 0 0 1px var(--ink)`
- `ui/PigmentPicker.css:40` .pigments-dot[aria-pressed="true"] — `box-shadow: inset 0 0 0 1px var(--ink), 0 0 0 3px var(--paper), 0 0 0 4.5px var(--ink)`
- `ui/TutorialLayer.css:154` .tuto-know — `box-shadow: 0 -4px 0 -3px var(--ink), inset 0 0 0 1px var(--rule)`

**Hauteurs sous 44 px** sur un élément cliquable : `.organism` en 40 × 40 (`app.css:1372-1373`), qui sert pour les organismes de la goutte et de l'océan (`MapView.tsx:167`, `WorldView.tsx:289`, `WorldView.tsx:316`, `WorldView.tsx:343`, `WorldView.tsx:376`, `WorldView.tsx:404`). Les autres boutons sans hauteur explicite (`.lens-back`, `.move-pick`, `.chest-box`, `.still-plate-touch`) couvrent toute une surface (`inset: 0` ou `width: 220px`) : ce n'est pas un écart.

**Un seul bouton principal par écran** : fichiers à deux `.button` non discrets, à vérifier (ils sont peut-être dans des branches exclusives) : `SessionLostSheet.tsx`, `RivalsView.tsx`, `PreySheet.tsx`, `LinkArrivalSheet.tsx`, `AllianceSheet.tsx`.

### 2.4 Contrôles automatiques proposés

1. **Rayons** (`pnpm regles`, `styles.cjs`) : `/border(-[a-z]+)*-radius\s*:\s*(?!var\(--radius\)|0\b|50%)/`. Aujourd'hui : 13 lignes. Les composites faits de `var(--radius)` et de `0` passent, ce qui demande une petite analyse de la valeur. `50%` n'est permis que pour une liste blanche de sélecteurs de médaillons, pastilles et planches (24 aujourd'hui). Faux positifs : la forme organique `.place-prey` (`38% 62% 55% 45%`) et les barres de progression à 4 px, à trancher (un jeton `--radius-bar` ou 2 px).
2. **Ombres** : `box-shadow` vaut `none` ou une combinaison de `var(--shadow|--shadow-big|--relief|--plate-shade)`. Faux positifs : les anneaux animés de `motion.css` (hit, level-pop, victory-line), à autoriser dans ce seul fichier, ou mieux, à passer en jetons `--ring-*` ; `.alarm` est le double filet garance de la charte. Aujourd'hui : 16.
3. **Zone tactile** : un test qui croise les classes des `<button>` relevées dans le TSX avec les déclarations `height`, `min-height` et `width` en px de ces classes, et refuse toute valeur sous 44 (comme le script utilisé ici). Faux positifs : les boutons qui couvrent une surface (`inset: 0`), un `svg` dans un bouton. Mieux encore : un parcours Playwright qui mesure `getBoundingClientRect()` de chaque `button:visible` à 375 px, et refuse sous 44 × 44.
4. **Composant unique** : créer `ui/Button.tsx` (principal, discret, éteint, lien), puis une règle ESLint `JSXOpeningElement[name.name='button']` hors d'une liste de fichiers permis, inscrite en dette (171) et décomptée.
5. **Un principal par écran** : dans le parcours Playwright, à chaque écran, `document.querySelectorAll('.button:not(.button-quiet)')` visibles ≤ 1.
6. **Variantes** : un test qui liste les sélecteurs `.button*` des CSS et les compare à une liste fermée (`button`, `button-small`, `button-quiet`), pour qu'aucune variante n'apparaisse sans décision.

---

## 3. Typographie

### 3.1 Tailles de texte

239 déclarations `font-size` (aucune taille dans les styles en ligne : ESLint l'interdit déjà) :

- **92** jetons `var(--font-size-N)` ;
- **147** valeurs brutes :
  - 61 sur l'échelle de la charte mais écrites en px : 13px ×24, 15px ×16, 11px ×10, 17px ×7, 23px, 34px, 40px, 19px ;
  - **86 hors de l'échelle** : **14px ×28**, **12px ×17**, 18px ×8, 22px ×7, 16px ×6, 20px ×5, 26px ×5, 30px ×3, 10px, 24px, 0.7em, 0.5em, `clamp(22px, 6vw, 34px)`, `clamp(var(--font-size-7), 11vw, 64px)`, `clamp(var(--font-size-6), 8vw, 44px)`.
- Par fichier, valeurs brutes : `app.css` 134, `TitlePage.css` 7, `Journal.css` 4, `Counters.css` 2, `TabBar.css` 1, `BuildQueue.css` 1. Les feuilles de composant récentes emploient les jetons.

Liste complète des 147 tailles brutes :

- `theme/app.css:18` body — `font-size: 17px`
- `theme/app.css:33` h2 — `font-size: 23px`
- `theme/app.css:103` .season-day — `font-size: 13px`
- `theme/app.css:124` .season-next — `font-size: 14px`
- `theme/app.css:131` .season-next-label — `font-size: 11px`
- `theme/app.css:153` .calendar-row — `font-size: 14px`
- `theme/app.css:159` .calendar-day, .calendar-left — `font-size: 13px`
- `theme/app.css:183` .branch h3 — `font-size: 22px`
- `theme/app.css:190` .button.button-small — `font-size: 15px`
- `theme/app.css:199` .companion-effects — `font-size: 15px`
- `theme/app.css:211` .companion-effects li span — `font-size: 11px`
- `theme/app.css:239` .share-family small — `font-size: 12px`
- `theme/app.css:244` .mutation-family — `font-size: 12px`
- `theme/app.css:255` .family-line — `font-size: 14px`
- `theme/app.css:269` .upkeep — `font-size: 14px`
- `theme/app.css:347` .hint — `font-size: 22px`
- `theme/app.css:380` .slot .plus — `font-size: 30px`
- `theme/app.css:420` .slot-timer — `font-size: 12px`
- `theme/app.css:487` .note p — `font-size: 17px`
- `theme/app.css:538` .sheet-level, .sheet-building — `font-size: 13px`
- `theme/app.css:547` .sheet-role — `font-size: 17px`
- `theme/app.css:556` .close — `font-size: 30px`
- `theme/app.css:572` .cost — `font-size: 18px`
- `theme/app.css:594` .button — `font-size: 18px`
- `theme/app.css:641` .mutation strong — `font-size: 22px`
- `theme/app.css:645` .mutation span — `font-size: 15px`
- `theme/app.css:680` .lang — `font-size: 13px`
- `theme/app.css:721` .field — `font-size: 17px`
- `theme/app.css:727` .account-error — `font-size: 15px`
- `theme/app.css:732` .account-note — `font-size: 14px`
- `theme/app.css:806` .loss — `font-size: 15px`
- `theme/app.css:860` .troops-head — `font-size: 18px`
- `theme/app.css:875` .troop-count, .party-count — `font-size: 18px`
- `theme/app.css:886` .step — `font-size: 22px`
- `theme/app.css:905` .chance — `font-size: 17px`
- `theme/app.css:914` .chance strong — `font-size: 20px`
- `theme/app.css:919` .chance-sure — `font-size: 14px`
- `theme/app.css:929` .missing-hint — `font-size: 14px`
- `theme/app.css:940` .missing-hint small — `font-size: 13px`
- `theme/app.css:959` .mutate — `font-size: 15px`
- `theme/app.css:991` .strike strong — `font-size: 20px`
- `theme/app.css:995` .strike span — `font-size: 14px`
- `theme/app.css:1007` .badge — `font-size: 12px`
- `theme/app.css:1043` .quest-text — `font-size: 16px`
- `theme/app.css:1061` .quest-count — `font-size: 14px`
- `theme/app.css:1086` .challenge-head — `font-size: 14px`
- `theme/app.css:1099` .chest-loot — `font-size: 18px`
- `theme/app.css:1131` .defense — `font-size: 15px`
- `theme/app.css:1136` .defense strong — `font-size: 22px`
- `theme/app.css:1192` .rival-name — `font-size: 22px`
- `theme/app.css:1196` .rival-guard — `font-size: 14px`
- `theme/app.css:1208` .rival-state — `font-size: 13px`
- `theme/app.css:1259` .away-hint — `font-size: 13px`
- `theme/app.css:1293` .night select — `font-size: 16px`
- `theme/app.css:1412` .world-hint — `font-size: 18px`
- `theme/app.css:1430` .lens-pill — `font-size: 14px`
- `theme/app.css:1450` .league-name strong — `font-size: 22px`
- `theme/app.css:1468` .rank-tab — `font-size: 13px`
- `theme/app.css:1483` .rank-list — `font-size: 14px`
- `theme/app.css:1514` .human-tag — `font-size: 10px`
- `theme/app.css:1532` .lexicon-row dd — `font-size: 14px`
- `theme/app.css:1571` .organism-name — `font-size: 11px`
- `theme/app.css:1594` .isobath — `font-size: 11px`
- `theme/app.css:1619` .lens-corner — `font-size: 24px`
- `theme/app.css:1706` .event-row — `font-size: 15px`
- `theme/app.css:1746` .event-name small, .banner-name small — `font-size: 12px`
- `theme/app.css:1751` .event-left — `font-size: 13px`
- `theme/app.css:1759` .sheet-title — `font-size: 20px`
- `theme/app.css:1772` .alliance-stats dt — `font-size: 11px`
- `theme/app.css:1780` .alliance-stats dd — `font-size: 18px`
- `theme/app.css:1785` .alliance-stats dd small — `font-size: 12px`
- `theme/app.css:1828` .tech-level, .tech-points — `font-size: 12px`
- `theme/app.css:1838` .tech-effect — `font-size: 14px`
- `theme/app.css:1878` .shop-item — `font-size: 14px`
- `theme/app.css:1908` .banner-tag — `font-size: 0.7em`
- `theme/app.css:1916` .gazette-kicker — `font-size: 11px`
- `theme/app.css:1924` .gazette-headline — `font-size: 26px`
- `theme/app.css:1938` .gazette-columns h3 — `font-size: 11px`
- `theme/app.css:1946` .gazette-columns p — `font-size: 15px`
- `theme/app.css:1953` .gazette-columns small, .gazette-top small — `font-size: 12px`
- `theme/app.css:1958` .gazette-top — `font-size: 15px`
- `theme/app.css:1979` .gazette-briefs — `font-size: 14px`
- `theme/app.css:1998` .fossil p — `font-size: 14px`
- `theme/app.css:2013` .fossil small — `font-size: 12px`
- `theme/app.css:2050` .journal-head — `font-size: 15px`
- `theme/app.css:2057` .journal-time — `font-size: 12px`
- `theme/app.css:2067` .journal-detail — `font-size: 13px`
- `theme/app.css:2080` .link-button.journal-battle — `font-size: 14px`
- `theme/app.css:2098` .battle-verdict strong — `font-size: 26px`
- `theme/app.css:2123` .battle-key h3, .battle-side h3, .battle-rules h3 — `font-size: 18px`
- `theme/app.css:2134` .battle-key p:first-of-type — `font-size: 16px`
- `theme/app.css:2162` .battle-scale-legend — `font-size: 13px`
- `theme/app.css:2192` .battle-total — `font-size: 20px`
- `theme/app.css:2198` .battle-table — `font-size: 13px`
- `theme/app.css:2205` .battle-table th — `font-size: 12px`
- `theme/app.css:2230` .battle-table small — `font-size: 11px`
- `theme/app.css:2249` .battle-lines — `font-size: 14px`
- `theme/app.css:2266` .battle-note, .battle-losses — `font-size: 14px`
- `theme/app.css:2276` .battle-rules — `font-size: 14px`
- `theme/app.css:2309` .chest-title — `font-size: 26px`
- `theme/app.css:2451` .chest-hint — `font-size: 15px`
- `theme/app.css:2474` .chest-items li — `font-size: 17px`
- `theme/app.css:2540` .contest-bands — `font-size: 14px`
- `theme/app.css:2559` .contest-loot — `font-size: 13px`
- `theme/app.css:2587` .auto-hint — `font-size: 13px`
- `theme/app.css:2606` .species-name — `font-size: 30px`
- `theme/app.css:2678` .sheet-note — `font-size: 14px`
- `theme/app.css:2689` .storage-hint — `font-size: 14px`
- `theme/app.css:2733` .slot-queue — `font-size: 11px`
- `theme/app.css:2770` .slot-level — `font-size: 12px`
- `theme/app.css:2822` .research-title — `font-size: 26px`
- `theme/app.css:2836` .research-lab — `font-size: 15px`
- `theme/app.css:2883` .menu-entry — `font-size: 16px`
- `theme/app.css:2895` .menu-install — `font-size: 15px`
- `theme/app.css:2919` .star — `font-size: 34px`
- `theme/app.css:2937` .legal — `font-size: 15px`
- `theme/app.css:2964` .stat-totals dt — `font-size: 12px`
- `theme/app.css:2971` .stat-totals dd — `font-size: 26px`
- `theme/app.css:2981` .stat-list, .stat-feedback — `font-size: 14px`
- `theme/app.css:3028` .stat-table — `font-size: 12px`
- `theme/app.css:3059` .stat-feedback small — `font-size: 11px`
- `theme/app.css:3098` .train-count-field — `font-size: 16px`
- `theme/app.css:3105` .train-count-field::placeholder — `font-size: 14px`
- `theme/app.css:3211` .page-plate — `font-size: 12px`
- `theme/app.css:3220` .page-title — `font-size: clamp(22px, 6vw, 34px)`
- `theme/app.css:3234` .page-note — `font-size: 15px`
- `theme/app.css:3253` .defense-figure — `font-size: 13px`
- `theme/app.css:3260` .defense .defense-figure strong — `font-size: 40px`
- `theme/app.css:3333` .rival-number — `font-size: 12px`
- `theme/app.css:3392` .journal-head strong — `font-size: 16px`
- `theme/app.css:3516` .relation-legend — `font-size: 13px`
- `theme/app.css:3544` .politics-row .politics-votes — `font-size: 13px`
- `theme/app.css:3580` .chat-head — `font-size: 13px`
- `theme/app.css:3604` .chat-count — `font-size: 12px`
- `ui/BuildQueue.css:10` .build-queue — `font-size: 13px`
- `ui/Counters.css:54` .counter-value small — `font-size: 0.5em`
- `ui/Journal.css:12` .journal-actions .link-button — `font-size: 13px`
- `ui/Journal.css:18` .journal-missing — `font-size: 13px`
- `ui/Journal.css:24` .journal-refusal — `font-size: 13px`
- `ui/Journal.css:48` .journal-group > .link-button — `font-size: 13px`
- `ui/TitlePage.css:31` .opening-head — `font-size: 13px`
- `ui/TitlePage.css:39` .opening-head span + span — `font-size: 17px`
- `ui/TitlePage.css:89` .opening-title span:first-child — `font-size: clamp(var(--font-size-7), 11vw, 64px)`
- `ui/TitlePage.css:94` .opening-title span + span — `font-size: clamp(var(--font-size-6), 8vw, 44px)`
- `ui/TitlePage.css:101` .opening-text — `font-size: 19px`
- `ui/TitlePage.css:109` .opening .button — `font-size: 20px`
- `ui/TitlePage.css:114` .opening-note — `font-size: 14px`

**Sous 12 px (ADR 0098, « rien sous 12 px »)**, 31 déclarations : `var(--font-size-1)` (11 px) ×18, 11px ×10, 10px ×1 (`.human-tag`, `app.css:1514`), et 2 tailles relatives probablement sous 12 px : `0.5em` (`.counter-value small`, `Counters.css:54`) et `0.7em` (`.banner-tag`, `app.css:1908`). Changer le jeton `--font-size-1` en corrige 18 d'un coup ; les 13 autres sont à reprendre une par une.

- `theme/app.css:131` .season-next-label — `font-size: 11px`
- `theme/app.css:211` .companion-effects li span — `font-size: 11px`
- `theme/app.css:314` .scale-bar — `font-size: var(--font-size-1)`
- `theme/app.css:1514` .human-tag — `font-size: 10px`
- `theme/app.css:1571` .organism-name — `font-size: 11px`
- `theme/app.css:1594` .isobath — `font-size: 11px`
- `theme/app.css:1772` .alliance-stats dt — `font-size: 11px`
- `theme/app.css:1908` .banner-tag — `font-size: 0.7em`
- `theme/app.css:1916` .gazette-kicker — `font-size: 11px`
- `theme/app.css:1938` .gazette-columns h3 — `font-size: 11px`
- `theme/app.css:2230` .battle-table small — `font-size: 11px`
- `theme/app.css:2733` .slot-queue — `font-size: 11px`
- `theme/app.css:3059` .stat-feedback small — `font-size: 11px`
- `ui/CheatPanel.css:63` .cheat-role — `font-size: var(--font-size-1)`
- `ui/CountDot.css:18` .count-dot — `font-size: var(--font-size-1)`
- `ui/Counters.css:54` .counter-value small — `font-size: 0.5em`
- `ui/Counters.css:77` .counter:only-child .counter-label, .counter.is-full .counter-label — `font-size: var(--font-size-1)`
- `ui/Counters.css:92` .counter-rate — `font-size: var(--font-size-1)`
- `ui/HelpSheet.css:10` .help-heading — `font-size: var(--font-size-1)`
- `ui/HelpSheet.css:99` .help-left — `font-size: var(--font-size-1)`
- `ui/InfoRail.css:68` .info-rail-badge — `font-size: var(--font-size-1)`
- `ui/LensGlyphButton.css:43` .lens-glyph-mark — `font-size: var(--font-size-1)`
- `ui/ResearchTree.css:179` .research-tree-tag — `font-size: var(--font-size-1)`
- `ui/ResearchTree.css:185` .research-tree-caption — `font-size: var(--font-size-1)`
- `ui/ResearchTree.css:336` .is-crowded .research-tree-name — `font-size: var(--font-size-1)`
- `ui/ReturnTable.css:21` .return-table thead th — `font-size: var(--font-size-1)`
- `ui/SeasonDay.css:17` .season-day small — `font-size: var(--font-size-1)`
- `ui/TabBar.css:42` .tabbar-tab — `font-size: var(--font-size-1)`
- `ui/TutorialLayer.css:29` .tuto-kicker — `font-size: var(--font-size-1)`
- `ui/WaitBadge.css:14` .wait-badge — `font-size: var(--font-size-1)`
- `ui/WorldRuler.css:33` .world-ruler-label — `font-size: var(--font-size-1)`

### 3.2 Graisses, interlignes, interlettrages

- **font-weight**, 4 valeurs : 600 ×33, 500 ×12, 400 ×11, 700 ×9. Aucun jeton.
- **line-height**, 14 valeurs pour 34 déclarations : 1 ×7, 1.35 ×4, 1.3 ×4, 1.45 ×3, 18px ×3, 1.15 ×2, 16px ×2, 1.1 ×2, 15px ×2, 1.5, 1.4, 1.05, `var(--touch)`, 1.2. La charte ne donne que 1,35 pour le texte.
- **letter-spacing**, 11 valeurs pour 40 déclarations : 0.08em ×13, 0.06em ×9, 0.04em ×4, 0.12em ×4, 0.2em ×3, 0 ×2, 0.22em ×2, 0.16em, 0.02em, 0.1em. La charte ne connaît que 0,06 em (titres) et 0,12 em (étiquettes) : **25 déclarations s'en écartent**.
- `text-transform: uppercase` ×29, `font-style: italic` ×23.

- `theme/app.css:32` h2 — `font-weight: 700`
- `theme/app.css:182` .branch h3 — `font-weight: 400`
- `theme/app.css:593` .button — `font-weight: 600`
- `theme/app.css:640` .mutation strong — `font-weight: 400`
- `theme/app.css:815` .loss strong — `font-weight: 500`
- `theme/app.css:958` .mutate — `font-weight: 600`
- `theme/app.css:1429` .lens-pill — `font-weight: 600`
- `theme/app.css:1469` .rank-tab — `font-weight: 600`
- `theme/app.css:1500` .rank-row.is-me — `font-weight: 600`
- `theme/app.css:1515` .human-tag — `font-weight: 600`
- `theme/app.css:1579` .organism-name.is-predator — `font-weight: 600`
- `theme/app.css:1679` .event-tag — `font-weight: 600`
- `theme/app.css:1758` .sheet-title — `font-weight: 400`
- `theme/app.css:1939` .gazette-columns h3 — `font-weight: 400`
- `theme/app.css:1975` .gazette-top li.is-me — `font-weight: 600`
- `theme/app.css:2099` .battle-verdict strong — `font-weight: 600`
- `theme/app.css:2124` .battle-key h3, .battle-side h3, .battle-rules h3 — `font-weight: 600`
- `theme/app.css:2141` .battle-tip — `font-weight: 600`
- `theme/app.css:2206` .battle-table th — `font-weight: 600`
- `theme/app.css:2240` .battle-strong — `font-weight: 600`
- `theme/app.css:2271` .battle-losses — `font-weight: 600`
- `theme/app.css:2308` .chest-title — `font-weight: 400`
- `theme/app.css:2700` .link-button — `font-weight: 600`
- `theme/app.css:2769` .slot-level — `font-weight: 500`
- `theme/app.css:2821` .research-title — `font-weight: 400`
- `theme/app.css:2843` .research-lab-go — `font-weight: 600`
- `theme/app.css:2882` .menu-entry — `font-weight: 600`
- `theme/app.css:3042` .stat-table th — `font-weight: 500`
- `theme/app.css:3219` .page-title — `font-weight: 700`
- `theme/app.css:3254` .defense-figure — `font-weight: 600`
- `theme/app.css:3315` .rival-name — `font-weight: 600`
- `theme/app.css:3334` .rival-number — `font-weight: 400`
- `theme/app.css:3533` .politics-row.is-mine — `font-weight: 600`
- `ui/CheatJudge.css:48` .cheat-judge-verdict[aria-pressed="true"] — `font-weight: 600`
- `ui/CheatPanel.css:69` .cheat-role-profite — `font-weight: 600`
- `ui/ClosedSeason.css:23` .closing-title — `font-weight: 400`
- `ui/CombatCard.css:60` .combat-card-head — `font-weight: 400`
- `ui/CombatCard.css:103` .combat-card-line dd — `font-weight: 500`
- `ui/Counters.css:47` .counter-value — `font-weight: 500`
- `ui/Counters.css:107` .counter-rate.is-tapping — `font-weight: 700`
- `ui/Counters.css:113` .counter-tap — `font-weight: 700`
- `ui/CrashScreen.css:34` .crash-title — `font-weight: 700`
- `ui/Filters.css:25` .filter-chip[aria-pressed="true"] — `font-weight: 600`
- `ui/HelpSheet.css:11` .help-heading — `font-weight: 500`
- `ui/HelpSheet.css:88` .help-numeral — `font-weight: 600`
- `ui/HelpSheet.css:157` .help-tuto[data-done="false"] .help-go — `font-weight: 600`
- `ui/LensGlyphButton.css:44` .lens-glyph-mark — `font-weight: 600`
- `ui/NameBubble.css:17` .name-bubble — `font-weight: 600`
- `ui/OnDemand.css:29` .on-demand-title — `font-weight: 700`
- `ui/ResearchTree.css:51` .research-tree-branch-name — `font-weight: 600`
- `ui/ResearchTree.css:62` .research-tree-count — `font-weight: 500`
- `ui/ResearchTree.css:180` .research-tree-tag — `font-weight: 500`
- `ui/ResearchTree.css:250` .is-chosen .research-tree-name span — `font-weight: 600`
- `ui/ResearchTree.css:281` .research-tree-trunk — `font-weight: 700`
- `ui/ReturnSummary.css:55` .return-summary-number — `font-weight: 500`
- `ui/ReturnTable.css:22` .return-table thead th — `font-weight: 400`
- `ui/ReturnTable.css:34` .return-table tbody th — `font-weight: 400`
- `ui/ReturnTable.css:47` .return-table td — `font-weight: 500`
- `ui/RubricBar.css:53` .rubric — `font-weight: 600`
- `ui/TabBar.css:43` .tabbar-tab — `font-weight: 600`
- `ui/TitlePage.css:38` .opening-head span + span — `font-weight: 600`
- `ui/TitlePage.css:83` .opening-title — `font-weight: 700`
- `ui/TreeDetail.css:35` .tree-detail-title — `font-weight: 700`
- `ui/TreeDetail.css:47` .tree-detail-tag — `font-weight: 500`
- `ui/WaitBadge.css:15` .wait-badge — `font-weight: 500`

Interlignes :

- `theme/app.css:19` body — `line-height: 1.35`
- `theme/app.css:34` h2 — `line-height: 1.15`
- `theme/app.css:381` .slot .plus — `line-height: 1`
- `theme/app.css:557` .close — `line-height: 1`
- `theme/app.css:1517` .human-tag — `line-height: 1.5`
- `theme/app.css:1572` .organism-name — `line-height: 16px`
- `theme/app.css:1620` .lens-corner — `line-height: 1`
- `theme/app.css:1925` .gazette-headline — `line-height: 1.15`
- `theme/app.css:2130` .battle-key p, .battle-rules p — `line-height: 1.45`
- `theme/app.css:2607` .species-name — `line-height: 1.1`
- `theme/app.css:2734` .slot-queue — `line-height: 18px`
- `theme/app.css:2771` .slot-level — `line-height: 16px`
- `theme/app.css:2920` .star — `line-height: 1`
- `theme/app.css:2931` .field-area — `line-height: 1.4`
- `theme/app.css:3221` .page-title — `line-height: 1.05`
- `theme/app.css:3261` .defense .defense-figure strong — `line-height: 1`
- `ui/BattleFoeAt.css:16` .battle-foe-at p — `line-height: 1.45`
- `ui/ChatLine.css:13` .chat-hidden summary — `line-height: var(--touch)`
- `ui/Counters.css:49` .counter-value — `line-height: 1`
- `ui/CrashScreen.css:50` .crash-text — `line-height: 1.35`
- `ui/HelpSheet.css:64` .help-answer p — `line-height: 1.45`
- `ui/InfoRail.css:69` .info-rail-badge — `line-height: 18px`
- `ui/LensGlyphButton.css:45` .lens-glyph-mark — `line-height: 18px`
- `ui/ResearchTree.css:53` .research-tree-branch-name — `line-height: 1.3`
- `ui/ResearchTree.css:125` .research-tree-name — `line-height: 1.2`
- `ui/ResearchTree.css:181` .research-tree-tag — `line-height: 15px`
- `ui/ResearchTree.css:187` .research-tree-caption — `line-height: 15px`
- `ui/StillPlate.css:72` .still-plate-caption — `line-height: 1.3`
- `ui/TabBar.css:44` .tabbar-tab — `line-height: 1.1`
- `ui/TitlePage.css:84` .opening-title — `line-height: 1`
- `ui/TitlePage.css:102` .opening-text — `line-height: 1.35`
- `ui/TroopPanel.css:166` .troop-how — `line-height: 1.3`
- `ui/TutorialLayer.css:43` .tuto-goal — `line-height: 1.3`
- `ui/TutorialLayer.css:171` .tuto-know-text — `line-height: 1.35`

Interlettrages :

- `theme/app.css:35` h2 — `letter-spacing: 0.06em`
- `theme/app.css:104` .season-day — `letter-spacing: 0.08em`
- `theme/app.css:132` .season-next-label — `letter-spacing: 0.08em`
- `theme/app.css:212` .companion-effects li span — `letter-spacing: 0.08em`
- `theme/app.css:245` .mutation-family — `letter-spacing: 0.06em`
- `theme/app.css:315` .scale-bar — `letter-spacing: 0.06em`
- `theme/app.css:681` .lang — `letter-spacing: 0.08em`
- `theme/app.css:1516` .human-tag — `letter-spacing: 0.08em`
- `theme/app.css:1595` .isobath — `letter-spacing: 0.04em`
- `theme/app.css:1773` .alliance-stats dt — `letter-spacing: 0.08em`
- `theme/app.css:1917` .gazette-kicker — `letter-spacing: 0.08em`
- `theme/app.css:1940` .gazette-columns h3 — `letter-spacing: 0.08em`
- `theme/app.css:3212` .page-plate — `letter-spacing: 0.22em`
- `theme/app.css:3222` .page-title — `letter-spacing: 0.06em`
- `theme/app.css:3255` .defense-figure — `letter-spacing: 0.16em`
- `theme/app.css:3262` .defense .defense-figure strong — `letter-spacing: 0`
- `theme/app.css:3316` .rival-name — `letter-spacing: 0.02em`
- `ui/ClosedSeason.css:24` .closing-title — `letter-spacing: 0.08em`
- `ui/ClosedSeason.css:50` .closing-line .closing-place — `letter-spacing: 0.06em`
- `ui/CombatCard.css:13` .combat-card .combat-card-label — `letter-spacing: 0.12em`
- `ui/CombatCard.css:61` .combat-card-head — `letter-spacing: 0.12em`
- `ui/Counters.css:78` .counter:only-child .counter-label, .counter.is-full .counter-label — `letter-spacing: 0.08em`
- `ui/CrashScreen.css:36` .crash-title — `letter-spacing: 0.06em`
- `ui/HelpSheet.css:12` .help-heading — `letter-spacing: 0.08em`
- `ui/OnDemand.css:31` .on-demand-title — `letter-spacing: 0.06em`
- `ui/PigmentPicker.css:13` .pigments-label — `letter-spacing: 0.2em`
- `ui/ResearchTree.css:54` .research-tree-branch-name — `letter-spacing: 0.12em`
- `ui/ResearchTree.css:63` .research-tree-count — `letter-spacing: 0`
- `ui/ResearchTree.css:282` .research-tree-trunk — `letter-spacing: 0.06em`
- `ui/ResearchTree.css:340` .is-crowded .research-tree-branch-name — `letter-spacing: 0.04em`
- `ui/ReturnTable.css:23` .return-table thead th — `letter-spacing: 0.12em`
- `ui/TitlePage.css:32` .opening-head — `letter-spacing: 0.2em`
- `ui/TitlePage.css:40` .opening-head span + span — `letter-spacing: 0.04em`
- `ui/TitlePage.css:90` .opening-title span:first-child — `letter-spacing: 0.1em`
- `ui/TitlePage.css:95` .opening-title span + span — `letter-spacing: 0.22em`
- `ui/TreeDetail.css:36` .tree-detail-title — `letter-spacing: 0.06em`
- `ui/TutorialLayer.css:30` .tuto-kicker — `letter-spacing: 0.08em`
- `ui/TutorialLayer.css:36` .tuto-marks — `letter-spacing: 0.2em`
- `ui/TutorialLayer.css:198` .tuto-reward-label — `letter-spacing: 0.08em`
- `ui/WorldRuler.css:34` .world-ruler-label — `letter-spacing: 0.04em`

### 3.3 Le Bodoni

24 règles posent `font-family: var(--font-title)`. Écarts à la charte (« capitales, graisse 700, 0,06 em, jamais sous 17 px ») :

| Règle                                                              | Taille                 | Graisse | Interlettrage | Capitales            | Écarts         |
| ------------------------------------------------------------------ | ---------------------- | ------- | ------------- | -------------------- | -------------- |
| `app.css:31` `h2`                                                  | 23px                   | 700     | 0.06em        | oui                  | taille brute   |
| `app.css:181` `.branch h3`                                         | 22px                   | **400** | —             | **non**              | 3              |
| `app.css:379` `.slot .plus`                                        | 30px                   | —       | —             | non                  | le « + »       |
| `app.css:639` `.mutation strong`                                   | 22px                   | **400** | —             | **non**              | 3              |
| `app.css:1191` `.rival-name`                                       | 22px                   | **600** | 0.02em        | **non**              | 4              |
| `app.css:1449` `.league-name strong`                               | 22px                   | —       | —             | **non**              | 2              |
| `app.css:1757` `.sheet-title`                                      | 20px                   | **400** | —             | **non**              | 3              |
| `app.css:1923` `.gazette-headline`                                 | 26px                   | —       | —             | **non**              | 2              |
| `app.css:2097` `.battle-verdict strong`                            | 26px                   | **600** | —             | **non**              | 3              |
| `app.css:2122` `.battle-key h3, .battle-side h3, .battle-rules h3` | 18px                   | **600** | —             | **non**              | 3              |
| `app.css:2307` `.chest-title`                                      | 26px                   | **400** | —             | **non**              | 3              |
| `app.css:2820` `.research-title`                                   | 26px                   | **400** | —             | **non**              | 3              |
| `app.css:3218` `.page-title`                                       | clamp(22px, 6vw, 34px) | 700     | 0.06em        | oui                  | taille brute   |
| `app.css:3252` `.defense-figure`                                   | **13px**               | 600     | 0.16em        | oui                  | **sous 17 px** |
| `ClosedSeason.css:21` `.closing-title`                             | `--font-size-6`        | **400** | 0.08em        | oui                  | 2              |
| `ClosedSeason.css:48` `.closing-line .closing-place`               | `--font-size-4`        | —       | 0.06em        | oui                  | —              |
| `CrashScreen.css:33` `.crash-title`                                | `--font-size-6`        | 700     | 0.06em        | oui                  | conforme       |
| `HelpSheet.css:86` `.help-numeral`                                 | `--font-size-5`        | 600     | —             | non (chiffre romain) | graisse        |
| `HelpSheet.css:93` `.help-chapter-name`                            | `--font-size-5`        | —       | —             | **non**              | —              |
| `OnDemand.css:28` `.on-demand-title`                               | `--font-size-5`        | 700     | 0.06em        | oui                  | conforme       |
| `ResearchTree.css:279` `.research-tree-trunk`                      | `--font-size-4`        | 700     | 0.06em        | oui                  | conforme       |
| `TitlePage.css:37` `.opening-head span + span`                     | 17px                   | 600     | 0.04em        | non                  | 3              |
| `TitlePage.css:82` `.opening-title`                                | hérité (clamp ensuite) | 700     | —             | oui                  | —              |
| `TreeDetail.css:33` `.tree-detail-title`                           | `--font-size-5`        | 700     | 0.06em        | oui                  | conforme       |

Bilan : 1 Bodoni sous 17 px, 6 en graisse 400, 6 en 600, 14 sans capitales (dont le « + » et un chiffre romain), 12 tailles brutes hors de l'échelle. Une partie de ces titres en minuscules relève peut-être d'un choix (noms propres de rivaux, manchettes de gazette) ; à trancher, puis à écrire dans la charte.

### 3.4 PixiJS

Aucun texte dans les vues PixiJS : ni `fontFamily`, ni `fontSize`, ni `new Text`, ni `BitmapText`, ni `TextStyle` dans `cell/`. Les légendes sont en HTML. Rien à corriger ; à garder par un contrôle.

### 3.5 Contrôles automatiques proposés

1. **`F-08/taille`** dans `styles.cjs` : `font-size\s*:\s*(?!var\(--font-size-[1-8]\)\s*;?$|inherit|clamp\(var\(--font-size-\d\),\s*[\d.]+vw,\s*var\(--font-size-\d\)\))`. Aujourd'hui : 147, à inscrire en dette puis à décompter. Faux positifs : les `em` relatifs (0.5em), à interdire aussi ; les deux `clamp` de la page de titre qui montent à 64 et 44 px, à passer en jetons (`--font-size-display`).
2. **Plancher de 12 px** (après l'ADR 0098) : un test sur `tokens.css` qui vérifie que `--font-size-1` vaut au moins 12px, et la règle 1 qui empêche toute valeur brute.
3. **Graisses, interlignes, interlettrages** : jetons `--weight-text|button|number|title`, `--leading-*`, `--tracking-title` (0.06em) et `--tracking-label` (0.12em), puis la même règle que pour les tailles. Aujourd'hui : 65, 34 et 40 déclarations.
4. **Règle du Bodoni** : un test qui regroupe les déclarations par bloc (sélecteur et media query) et exige, pour tout bloc qui pose `var(--font-title)`, une taille d'au moins `--font-size-4`, `font-weight: 700` et `text-transform: uppercase`. Faux positifs : les tailles héritées (`.opening-title`), les chiffres romains (`.help-numeral`) ; une liste blanche nommée.
5. **PixiJS sans texte** : `/fontFamily|fontSize|new (Bitmap)?Text\(|TextStyle/` interdit dans `cell/`. Aujourd'hui : 0.

---

## 4. Couleurs

### 4.1 Dans les feuilles de style

8 couleurs écrites en dur, **toutes déjà en dette** (`F-08/couleur`) : `app.css:1662` `#f08a3c`, `app.css:1666` `#8fd36b`, `app.css:1670` `#ff5d73`, `app.css:1674` `#b79bff`, `app.css:1723` `#f08a3c`, `app.css:1727` `#6fb34a`, `app.css:1735` `#8a6fd1`, `app.css:2334` `#000`.

**Couleurs fabriquées par `color-mix()`**, 24. Pas de couleur écrite, mais des teintes intermédiaires hors de la palette, que le contrôle existant ne voit pas (le cahier F les laisse au gardien : « couleur fabriquée par le code »). Pas en dette.

- `theme/app.css:311` `border-bottom: 1.5px solid color-mix(in srgb, var(--on-dark) 80%, transparent);`
- `theme/app.css:312` `color: color-mix(in srgb, var(--on-dark) 80%, transparent);`
- `theme/app.css:368` `border: 1.5px dashed color-mix(in srgb, var(--on-dark) 70%, transparent);`
- `theme/app.css:452` `background: color-mix(in srgb, var(--ink) 45%, transparent);`
- `theme/app.css:459` `background: color-mix(in srgb, var(--ink) 20%, transparent);`
- `theme/app.css:769` `border-color: color-mix(in srgb, var(--on-dark) 65%, transparent);`
- `theme/app.css:1378` `border: 2px solid color-mix(in srgb, var(--on-dark) 55%, transparent);`
- `theme/app.css:1387` `border-color: color-mix(in srgb, var(--on-dark) 30%, transparent);`
- `theme/app.css:1499` `background: color-mix(in srgb, var(--iodine) 30%, transparent);`
- `theme/app.css:1548` `border-color: color-mix(in srgb, var(--iodine) 70%, transparent);`
- `theme/app.css:1568` `background: color-mix(in srgb, var(--lens-edge) 70%, transparent);`
- `theme/app.css:1591` `background: color-mix(in srgb, var(--lens-edge) 70%, transparent);`
- `theme/app.css:1903` `background: color-mix(in srgb, var(--iodine) 22%, transparent);`
- `theme/app.css:2282` `background: color-mix(in srgb, var(--ink) 90%, transparent);`
- `theme/app.css:2551` `background: color-mix(in srgb, var(--iodine) 26%, transparent);`
- `theme/app.css:2593` `box-shadow: 0 0 0 3px color-mix(in srgb, var(--algae) 35%, transparent);`
- `theme/app.css:2782` `border-color: color-mix(in srgb, var(--bone) 85%, transparent);`
- `theme/app.css:2785` `0 0 0 4px color-mix(in srgb, var(--bone) 45%, transparent);`
- `theme/motion.css:164` `outline-color: color-mix(in srgb, var(--tuto-ink) 35%, transparent);`
- `ui/FoeMark.css:9` `box-shadow: 0 0 0 4px color-mix(in srgb, var(--plate-enemy) 30%, transparent);`
- `ui/MoveMarks.css:36` `background: color-mix(in srgb, var(--prussian) 70%, transparent);`
- `ui/WorldRuler.css:18` `border-left: 1px dotted color-mix(in srgb, var(--bone) 28%, transparent);`
- `ui/WorldRuler.css:24` `border-top: 1px dotted color-mix(in srgb, var(--bone) 28%, transparent);`
- `ui/WorldRuler.css:30` `background: color-mix(in srgb, var(--plate) 75%, transparent);`

**Dégradés** (« ni dégradé », charte § 2) :

- `app.css:301` `.lens` : `radial-gradient(circle at 50% 45%, var(--lens-center), var(--lens-edge) 78%)`, un dégradé lisse sur la planche ;
- `PigmentPicker.css:33` `.pigments-dot` : `radial-gradient(circle, var(--swatch) 58%, var(--edge) 100%)`.

Les deux `radial-gradient` de `plate.css:25,30` sont des masques (la couronne), et les `repeating-conic-gradient` de `tokens.css` sont des graduations : ce n'est pas un écart.

### 4.2 Dans le TS et le TSX (hors `cell/plate.ts`)

30 lignes, **aucune en dette** (le contrôle F-08 ne lit que les CSS) :

- **8 noirs `0x000000`** pour les ombres portées, alors que la charte a un jeton `--plate-shadow` qui manque à `PLATE` ;
- **21 couleurs calculées** par la fonction `hsl()` de `cell/draw.ts:87`, à partir de la teinte de la cellule ou de constantes (38, 41, 339, 30, 0…) ;
- **1 chaîne CSS** `hsl(${hue} 55% 68%)` dans `RivalVignette.tsx:50`.

Les teintes fixes (`hsl(38, …)`, `hsl(41, …)` pour la gomme-gutte, `hsl(339, …)` pour la garance, `hsl(30, 0.2, 0.16)`) sont des couleurs de la palette refaites à la main. Les teintes tirées de `hue` (le pigment du joueur) sont légitimes, mais leurs luminosités devraient vivre dans `plate.ts`.

- `cell/draw.ts:172` `color: 0x000000,`
- `cell/draw.ts:220` `const glowColor = hsl(hue, 0.22, 0.88);`
- `cell/draw.ts:221` `const pale = hsl(hue, 0.1, 0.9);`
- `cell/draw.ts:317` `.fill({ color: hsl(hue, 0.5, 0.3), alpha: 0.3 })`
- `cell/draw.ts:356` `.fill({ color: hsl(hue, 0.5, 0.3), alpha: 0.35 })`
- `cell/draw.ts:366` `g.poly(lifted, true).fill({ color: 0x000000, alpha: 0.55 });`
- `cell/draw.ts:373` `g.poly(ring(1), true).fill({ color: hsl(hue, 0.4, 0.42), alpha: 0.26 });`
- `cell/draw.ts:434` `g.stroke({ width: 1.6, color: hsl(38, 0.7, 0.72), alpha: 0.8, cap: "round" });`
- `cell/draw.ts:483` `const tint = mutated ? hsl(38, 0.7, 0.6) : hsl(hue + 40, 0.45, 0.62);`
- `cell/draw.ts:494` `.fill({ color: hsl(hue - 40, 0.4, 0.5), alpha: 0.16 })`
- `cell/draw.ts:495` `.stroke({ width: 1.2, color: hsl(hue - 40, 0.45, 0.8), alpha: 0.75 });`
- `cell/draw.ts:498` `color: hsl(hue - 40, 0.45, 0.85),`
- `cell/draw.ts:717` `color: hsl(41, 0.7, 0.75),`
- `cell/draw.ts:722` `color: hsl(41, 0.7, 0.8),`
- `cell/draw.ts:732` `).fill({ color: hsl(41, 0.8, 0.75), alpha: 1 - age });`
- `cell/engrave.ts:20` `color: 0x000000,`
- `cell/MapCanvas.tsx:92` `.fill({ color: 0x000000, alpha: 0.5 * strength });`
- `cell/OceanCanvas.tsx:187` `.fill({ color: 0x000000, alpha: 0.6 });`
- `cell/oceanLife.ts:58` `const glow = hsl(hue, 0.26, 0.86);`
- `cell/oceanLife.ts:59` `const body = hsl(hue, 0.42, 0.44);`
- `cell/oceanLife.ts:62` `const spark = hsl(hue, 0.22, 0.86);`
- `cell/oceanLife.ts:75` `color: 0x000000,`
- `cell/oceanLife.ts:294` `const blood = hsl(hue, 0.52, 0.72);`
- `cell/oceanLife.ts:295` `const flesh = hsl(hue, 0.4, 0.3);`
- `cell/oceanLife.ts:315` `).fill({ color: 0x000000, alpha: alpha * 0.5 });`
- `cell/oceanLife.ts:415` `const shell = hsl(30, 0.2, 0.16);`
- `cell/oceanLife.ts:438` `).fill({ color: 0x000000, alpha: alpha * 0.5 });`
- `cell/oceanLife.ts:458` `.fill({ color: hsl(339, 0.4, 0.3), alpha: alpha * 0.9 })`
- `cell/oceanLife.ts:462` `g.circle(eye.x, eye.y, Math.max(0.8, size * 0.05)).fill({ color: hsl(0, 0, 0.05), alpha });`
- `ui/RivalVignette.tsx:50` `const tint = `hsl(${String(hue)} 55% 68%)`;`

Les noms `"ink"` et `"paper"` dans `game/glyphs*.ts` (`{ fill: "paper" }`) sont des noms de jetons, ce n'est pas un écart.

### 4.3 Anciens noms de jetons

**121 emplois dans 120 lignes**, tous dans des CSS : `app.css` 110 lignes, `Counters.css` 3, `InfoRail.css` 3, `TroopPanel.css` 2, `CheatJudge.css` 1, `CheatPanel.css` 1. Par nom : `--iodine` 31, `--eosin` 30, `--algae` 20, `--grid` 16, `--on-dark` 15, `--lens-edge` 4, `--slide` 3, `--lens-center` 1, `--action` 1. Aucun dans le TS. Pas en dette (la charte les tolère « pour le code déjà écrit »), mais le code récent en emploie encore, par exemple `Counters.css` et `InfoRail.css`.

- `theme/app.css:138` `color: var(--eosin);`
- `theme/app.css:152` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:163` `color: var(--eosin);`
- `theme/app.css:171` `color: var(--algae);`
- `theme/app.css:217` `color: var(--algae);`
- `theme/app.css:221` `color: var(--eosin);`
- `theme/app.css:230` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:247` `color: var(--slide);`
- `theme/app.css:279` `color: var(--eosin);`
- `theme/app.css:283` `color: var(--iodine);`
- `theme/app.css:287` `color: var(--eosin);`
- `theme/app.css:301` `background: radial-gradient(circle at 50% 45%, var(--lens-center), var(--lens-edge) 78%);`
- `theme/app.css:311` `border-bottom: 1.5px solid color-mix(in srgb, var(--on-dark) 80%, transparent);`
- `theme/app.css:312` `color: color-mix(in srgb, var(--on-dark) 80%, transparent);`
- `theme/app.css:330` `outline: 3px solid var(--iodine);`
- `theme/app.css:348` `color: var(--on-dark);`
- `theme/app.css:368` `border: 1.5px dashed color-mix(in srgb, var(--on-dark) 70%, transparent);`
- `theme/app.css:371` `color: var(--on-dark);`
- `theme/app.css:386` `border-color: var(--iodine);`
- `theme/app.css:387` `color: var(--iodine);`
- `theme/app.css:406` `border-color: var(--iodine);`
- `theme/app.css:407` `color: var(--iodine);`
- `theme/app.css:427` `outline: 3px solid var(--iodine);`
- `theme/app.css:543` `color: var(--eosin);`
- `theme/app.css:576` `color: var(--eosin);`
- `theme/app.css:590` `background: var(--action);`
- `theme/app.css:650` `background: var(--slide);`
- `theme/app.css:726` `color: var(--eosin);`
- `theme/app.css:745` `color: var(--algae);`
- `theme/app.css:768` `color: var(--on-dark);`
- `theme/app.css:769` `border-color: color-mix(in srgb, var(--on-dark) 65%, transparent);`
- `theme/app.css:786` `color: var(--algae);`
- `theme/app.css:802` `border-color: var(--eosin);`
- `theme/app.css:805` `color: var(--eosin);`
- `theme/app.css:826` `color: var(--eosin);`
- `theme/app.css:831` `color: var(--algae);`
- `theme/app.css:847` `border-color: var(--on-dark);`
- `theme/app.css:944` `background: var(--algae);`
- `theme/app.css:983` `background: var(--algae);`
- `theme/app.css:999` `color: var(--algae);`
- `theme/app.css:1005` `background: var(--iodine);`
- `theme/app.css:1034` `border-color: var(--algae);`
- `theme/app.css:1056` `background: var(--algae);`
- `theme/app.css:1067` `background: var(--iodine);`
- `theme/app.css:1075` `color: var(--algae);`
- `theme/app.css:1091` `color: var(--eosin);`
- `theme/app.css:1109` `border-color: var(--iodine);`
- `theme/app.css:1140` `color: var(--algae);`
- `theme/app.css:1144` `color: var(--eosin);`
- `theme/app.css:1179` `border-color: var(--iodine);`
- `theme/app.css:1233` `color: var(--eosin);`
- `theme/app.css:1264` `color: var(--eosin);`
- `theme/app.css:1311` `background: var(--lens-edge);`
- `theme/app.css:1378` `border: 2px solid color-mix(in srgb, var(--on-dark) 55%, transparent);`
- `theme/app.css:1387` `border-color: color-mix(in srgb, var(--on-dark) 30%, transparent);`
- `theme/app.css:1391` `border-color: var(--iodine);`
- `theme/app.css:1399` `outline: 3px solid var(--iodine);`
- `theme/app.css:1413` `color: var(--on-dark);`
- `theme/app.css:1491` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:1499` `background: color-mix(in srgb, var(--iodine) 30%, transparent);`
- `theme/app.css:1543` `background: var(--iodine);`
- `theme/app.css:1548` `border-color: color-mix(in srgb, var(--iodine) 70%, transparent);`
- `theme/app.css:1556` `border-color: var(--iodine);`
- `theme/app.css:1568` `background: color-mix(in srgb, var(--lens-edge) 70%, transparent);`
- `theme/app.css:1569` `color: var(--on-dark);`
- `theme/app.css:1578` `color: var(--iodine);`
- `theme/app.css:1591` `background: color-mix(in srgb, var(--lens-edge) 70%, transparent);`
- `theme/app.css:1592` `color: var(--on-dark);`
- `theme/app.css:1639` `outline: 3px solid var(--iodine);`
- `theme/app.css:1646` `border-color: var(--eosin);`
- `theme/app.css:1650` `color: var(--eosin);`
- `theme/app.css:1702` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:1731` `background: var(--eosin);`
- `theme/app.css:1752` `color: var(--eosin);`
- `theme/app.css:1810` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:1815` `border-left: 3px solid var(--iodine);`
- `theme/app.css:1852` `background: var(--grid);`
- `theme/app.css:1859` `background: var(--algae);`
- `theme/app.css:1899` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:1903` `background: color-mix(in srgb, var(--iodine) 22%, transparent);`
- `theme/app.css:1984` `border-left: 2px solid var(--grid);`
- `theme/app.css:2033` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:2034` `border-left: 3px solid var(--algae);`
- `theme/app.css:2038` `border-left-color: var(--eosin);`
- `theme/app.css:2042` `border-left-color: var(--iodine);`
- `theme/app.css:2088` `border-left: 4px solid var(--algae);`
- `theme/app.css:2093` `border-left-color: var(--eosin);`
- `theme/app.css:2547` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:2551` `background: color-mix(in srgb, var(--iodine) 26%, transparent);`
- `theme/app.css:2570` `--chest-tone: var(--iodine);`
- `theme/app.css:2592` `border-color: var(--algae);`
- `theme/app.css:2593` `box-shadow: 0 0 0 3px color-mix(in srgb, var(--algae) 35%, transparent);`
- `theme/app.css:2611` `--chest-tone: var(--eosin);`
- `theme/app.css:2638` `background: var(--iodine);`
- `theme/app.css:2639` `color: var(--on-dark);`
- `theme/app.css:2690` `color: var(--eosin);`
- `theme/app.css:2730` `background: var(--iodine);`
- `theme/app.css:2731` `color: var(--on-dark);`
- `theme/app.css:2925` `color: var(--iodine);`
- `theme/app.css:2990` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:3007` `background: var(--grid);`
- `theme/app.css:3014` `background: var(--slide);`
- `theme/app.css:3020` `border: 1px solid var(--grid);`
- `theme/app.css:3054` `border-bottom: 1px solid var(--grid);`
- `theme/app.css:3342` `color: var(--iodine);`
- `theme/app.css:3373` `border: 2px solid var(--algae);`
- `theme/app.css:3375` `background: var(--algae);`
- `theme/app.css:3380` `border-color: var(--eosin);`
- `theme/app.css:3387` `border-color: var(--iodine);`
- `theme/app.css:3396` `color: var(--eosin);`
- `ui/CheatJudge.css:52` `outline: 3px solid var(--iodine);`
- `ui/CheatPanel.css:13` `outline: 3px solid var(--iodine);`
- `ui/Counters.css:85` `--counter-label-tone: var(--eosin);`
- `ui/Counters.css:93` `color: var(--algae);`
- `ui/Counters.css:102` `color: var(--eosin);`
- `ui/InfoRail.css:48` `border-color: var(--eosin);`
- `ui/InfoRail.css:49` `color: var(--eosin);`
- `ui/InfoRail.css:74` `background: var(--eosin);`
- `ui/TroopPanel.css:17` `border-top: 1px solid var(--grid);`
- `ui/TroopPanel.css:22` `border-top: 3px double var(--grid);`

### 4.4 Contrôles automatiques proposés

1. **Étendre `F-08/couleur` au TS et au TSX** (`code.cjs`) : `/['"\`]#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(|0x[0-9a-f]{6}\b/i`, hors `cell/plate.ts`et hors tests. Aujourd'hui : 30. Faux positifs : la fonction maison`hsl(`de`draw.ts`est bien visée ; des constantes numériques à 6 chiffres hexadécimaux qui ne sont pas des couleurs (graines`0x51ed`, à 4 chiffres, épargnées) ; les identifiants. Ajouter `shadow: 0x000000`à`PLATE` règle d'un coup les 8 noirs.
2. **Anciens noms** : `/var\(--(eosin|algae|iodine|slide|lens-(center|edge)|on-dark|grid|action)\)/`, sans faux positif. 121 en dette, à décompter ; un nouvel emploi est refusé.
3. **`color-mix`** interdit hors de `tokens.css`, avec des jetons pour les transparences employées : `--on-dark-80`, `--ink-45`, `--iodine-30`… Aujourd'hui : 24.
4. **Dégradés** : `/(linear|radial|conic|repeating-[a-z]+)-gradient\(/` hors `tokens.css`, et hors `mask:` dans `plate.css`. Aujourd'hui : 2.
5. **Une teinte, un rôle**, partiellement automatisable : `background: var(--verdigris|--algae)` sur un sélecteur de bouton refusé (`.button-strike`), `color: var(--gamboge|--iodine)` sur du texte posé sur le papier refusé.

---

## 5. Espacements et formes

### 5.1 Marges, retraits, gaps

551 déclarations `margin*`, `padding*` et `gap`, dont **51 en valeurs brutes** (en px ou en em hors `var()`). Valeurs : 2px ×24, 6px ×9, 4px ×6, 5px ×3, 3px ×3, 1px ×2, 300px ×2, 8px, 12px, 28px, 1.5px, 2.6em, 2.5em. Par fichier : `app.css` 40, `ResearchTree.css` 4, `TabBar.css` 2, `BuildQueue.css`, `HelpSheet.css`, `RubricBar.css`, `ScreenGlyph.css` et `TreeDetail.css` 1 chacun. Les valeurs 4, 8 et 12 sont sur l'échelle mais écrites en px ; les autres sont hors échelle.

- `theme/app.css:115` .season-next — `gap: 2px var(--space-2)`
- `theme/app.css:310` .scale-bar — `padding-bottom: 2px`
- `theme/app.css:413` .slot-timer — `margin-top: 4px`
- `theme/app.css:414` .slot-timer — `padding: 1px 6px`
- `theme/app.css:570` .cost — `gap: 6px`
- `theme/app.css:626` .mutation — `gap: 2px`
- `theme/app.css:813` .loss strong — `gap: 6px`
- `theme/app.css:903` .chance — `gap: 2px`
- `theme/app.css:950` .mutate — `gap: 6px`
- `theme/app.css:976` .strike — `gap: 2px`
- `theme/app.css:1003` .badge — `padding: 2px 8px`
- `theme/app.css:1105` .chest-loot span — `gap: 4px`
- `theme/app.css:1126` .defense — `gap: 2px`
- `theme/app.css:1158` .rival — `gap: 2px var(--space-3)`
- `theme/app.css:1490` .rank-row — `padding: 6px var(--space-2)`
- `theme/app.css:1511` .human-tag — `padding: 0 4px`
- `theme/app.css:1565` .organism-name — `margin-bottom: 2px`
- `theme/app.css:1566` .organism-name — `padding: 0 5px`
- `theme/app.css:1589` .isobath — `padding: 1px 6px`
- `theme/app.css:1870` .shop-item — `gap: 2px`
- `theme/app.css:2031` .journal-row — `gap: 2px`
- `theme/app.css:2073` .journal-detail span — `gap: 4px`
- `theme/app.css:2086` .battle-verdict — `gap: 2px`
- `theme/app.css:2245` .battle-lines — `gap: 2px`
- `theme/app.css:2468` .chest-items li — `gap: 6px`
- `theme/app.css:2469` .chest-items li — `padding: 6px 12px`
- `theme/app.css:2545` .contest-bands li — `gap: 2px`
- `theme/app.css:2566` .contest-loot span — `gap: 4px`
- `theme/app.css:2728` .slot-queue — `padding: 0 5px`
- `theme/app.css:2761` .slot-level — `padding: 0 5px`
- `theme/app.css:2793` .slot.is-core .slot-level — `margin-top: 6px`
- `theme/app.css:2977` .stat-list, .stat-feedback — `gap: 2px`
- `theme/app.css:3052` .stat-feedback li — `gap: 2px`
- `theme/app.css:3202` .page-head — `gap: 2px`
- `theme/app.css:3338` .rival-state — `padding-left: calc(2.6em * 12 / 13 + var(--space-2))`
- `theme/app.css:3362` .journal-row, .journal-row.is-lost, .journal-row.is-harvest — `padding: var(--space-2) 0 var(--space-2) 28px`
- `theme/app.css:3431` .page — `padding-right: 300px`
- `theme/app.css:3432` .page — `padding-left: 300px`
- `theme/app.css:3469` .hub — `padding: 4px`
- `theme/app.css:3583` .chat-text — `margin: 2px 0 0`
- `ui/BuildQueue.css:17` .build-queue-item — `gap: 2px`
- `ui/HelpSheet.css:117` .help-tuto — `padding-left: 2.5em`
- `ui/ResearchTree.css:104` .research-tree-node — `padding: 0 2px`
- `ui/ResearchTree.css:132` .research-tree-name span — `padding: 0 3px`
- `ui/ResearchTree.css:140` .research-tree-medallion — `margin-top: 2px`
- `ui/ResearchTree.css:191` .research-tree-caption:not(:empty) — `padding: 0 3px`
- `ui/RubricBar.css:11` .rubrics — `gap: 1.5px`
- `ui/ScreenGlyph.css:10` .screen-glyph — `padding: 3px`
- `ui/TabBar.css:35` .tabbar-tab — `gap: 2px`
- `ui/TabBar.css:36` .tabbar-tab — `padding: var(--space-1) 2px`
- `ui/TreeDetail.css:78` .tree-detail-troop — `gap: 2px`

### 5.2 Rayons

11 valeurs distinctes : `var(--radius)` ×57, `50%` ×24, `0` ×8, `4px` ×4, `2px` ×3, `3px`, `1px`, `38% 62% 55% 45%`, et trois composites faits de `var(--radius)` et de `0` (conformes). Écarts :

- 4px : `.quest-bar` (`app.css:1048`), `.organism-name` (`app.css:1567`), `.isobath` (`app.css:1590`), `.stat-bar` (`app.css:3006`) ;
- 3px : `.tech-bar` (`app.css:1851`) ;
- 1px : `.flight-bricks` (`app.css:3146`) ;
- 2px écrit en brut au lieu du jeton : `.chat-form textarea` (`app.css:3595`), `.flight.stock-flight` (`Stock.css:36`) ;
- forme organique : `.place-prey` (`app.css:843`).

Les 50 % sont des médaillons, pastilles, planches ou points, à l'exception à vérifier de `.lens-corner` (boutons de coin) et de `.bubble`.

- `theme/app.css:80` .lens-back — `border-radius: 50%`
- `theme/app.css:298` .lens — `border-radius: 50%`
- `theme/app.css:323` .lens-canvas — `border-radius: 50%`
- `theme/app.css:369` .slot — `border-radius: 50%`
- `theme/app.css:508` .sheet — `border-radius: var(--radius) var(--radius) 0 0`
- `theme/app.css:532` .sheet-icon — `border-radius: 50%`
- `theme/app.css:758` .place — `border-radius: 50%`
- `theme/app.css:843` .place-prey — `border-radius: 38% 62% 55% 45%`
- `theme/app.css:1048` .quest-bar — `border-radius: 4px`
- `theme/app.css:1187` .rival-dot — `border-radius: 50%`
- `theme/app.css:1230` .bubble — `border-radius: 50%`
- `theme/app.css:1379` .organism — `border-radius: 50%`
- `theme/app.css:1567` .organism-name — `border-radius: 4px`
- `theme/app.css:1590` .isobath — `border-radius: 4px`
- `theme/app.css:1614` .lens-corner — `border-radius: 50%`
- `theme/app.css:1718` .event-dot — `border-radius: 50%`
- `theme/app.css:1851` .tech-bar — `border-radius: 3px`
- `theme/app.css:3006` .stat-bar — `border-radius: 4px`
- `theme/app.css:3094` .train-count-field — `border-radius: var(--radius) 0 0 var(--radius)`
- `theme/app.css:3113` .train-count .step — `border-radius: 0 var(--radius) var(--radius) 0`
- `theme/app.css:3146` .flight-bricks — `border-radius: 1px`
- `theme/app.css:3151` .flight-proteins — `border-radius: 50%`
- `theme/app.css:3374` .journal-row::before — `border-radius: 50%`
- `theme/app.css:3496` .relation — `border-radius: 50%`
- `theme/app.css:3595` .chat-form textarea — `border-radius: 2px`
- `theme/plate.css:18` .lens:not(.lens-world)::before, .lens:not(.lens-world)::after — `border-radius: 50%`
- `theme/tokens.css:107` :root — `--radius: 2px`
- `ui/CombatCard.css:35` .combat-card-outcome.is-won::before — `border-radius: 50%`
- `ui/FoeMark.css:8` .foe-mark — `border-radius: 50%`
- `ui/MoveMarks.css:26` .move-mark — `border-radius: 50%`
- `ui/PigmentPicker.css:32` .pigments-dot — `border-radius: 50%`
- `ui/SpeciesFigures.css:23` .species-figure-plate — `border-radius: 50%`
- `ui/StillPlate.css:19` .still-plate-touch — `border-radius: 50%`
- `ui/Stock.css:15` .stock-dot — `border-radius: 50%`
- `ui/Stock.css:36` .flight.stock-flight — `border-radius: 2px`
- `ui/TitlePage.css:46` .opening-cell — `border-radius: 50%`
- `ui/TitlePage.css:55` .opening-cell img — `border-radius: 50%`

### 5.3 Épaisseurs de bordure

Bordures et contours (`border`, `border-*`, `outline`) : 54 en `var(--line)`, 34 à `0`, **111 en valeurs brutes** :

- 1px solid ×40, le plus souvent `var(--rule)`, le « filet fin » de la charte, sans jeton ;
- 3px double ×16, le filet double de tête, sans jeton ;
- outline 3px solid ×14, l'anneau de focus ;
- 2px solid ×8 ;
- **1.5px solid ×7**, c'est-à-dire `--line` réécrit à la main ;
- 1px dotted ×5, 2px dotted ×4, outline 2px ×4, 2px dashed ×3, 3px solid ×3, 1px dashed ×2, 1.5px dashed, 4px double, 4px solid, outline 5px double, et un « 2px » seul.

**6 épaisseurs** coexistent : 1, 1,5, 2, 3, 4 et 5 px. La charte connaît 1,5 px (le filet), le filet double de 3 px (4 px en haut d'une fiche) et le filet fin.

- `theme/app.css:86` .lens-back:focus-visible — `outline: 3px solid var(--gamboge)`
- `theme/app.css:119` .season-next — `border: 1px dashed var(--ink-soft)`
- `theme/app.css:152` .calendar-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:230` .share-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:297` .lens — `border-width: 2px`
- `theme/app.css:311` .scale-bar — `border-bottom: 1.5px solid color-mix(in srgb, var(--on-dark) 80%, transparent)`
- `theme/app.css:330` .lens-canvas:focus-visible — `outline: 3px solid var(--iodine)`
- `theme/app.css:368` .slot — `border: 1.5px dashed color-mix(in srgb, var(--on-dark) 70%, transparent)`
- `theme/app.css:427` .slot:focus-visible, .button:focus-visible, .mutation:focus-visible, .close:focus-visible — `outline: 3px solid var(--iodine)`
- `theme/app.css:506` .sheet — `border-top: 4px double var(--ink)`
- `theme/app.css:757` .place — `border: 1.5px solid var(--plate-gamboge)`
- `theme/app.css:1029` .quest — `border: 1px solid var(--ink-soft)`
- `theme/app.css:1082` .challenge — `border-top: 2px dashed var(--ink-soft)`
- `theme/app.css:1186` .rival-dot — `border: 2px solid var(--ink)`
- `theme/app.css:1282` .night — `border-top: 1px dashed var(--ink-soft)`
- `theme/app.css:1378` .organism — `border: 2px solid color-mix(in srgb, var(--on-dark) 55%, transparent)`
- `theme/app.css:1399` .organism:focus-visible — `outline: 3px solid var(--iodine)`
- `theme/app.css:1491` .rank-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:1495` .rank-row.has-gap — `border-top: 2px dotted var(--ink-soft)`
- `theme/app.css:1512` .human-tag — `border: 1px solid var(--ink)`
- `theme/app.css:1639` .lens-pill:focus-visible, .lens-corner:focus-visible — `outline: 3px solid var(--iodine)`
- `theme/app.css:1702` .event-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:1810` .tech-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:1815` .tech-row.is-recommended — `border-left: 3px solid var(--iodine)`
- `theme/app.css:1899` .banner-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:1984` .gazette-briefs li — `border-left: 2px solid var(--grid)`
- `theme/app.css:2006` .fossil-figure — `border: 1px solid var(--ink)`
- `theme/app.css:2033` .journal-row — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:2034` .journal-row — `border-left: 3px solid var(--algae)`
- `theme/app.css:2088` .battle-verdict — `border-left: 4px solid var(--algae)`
- `theme/app.css:2139` .battle-tip — `border-left: 2px solid var(--prussian)`
- `theme/app.css:2176` .battle-side — `border: 1px solid var(--rule)`
- `theme/app.css:2212` .battle-table td — `border-bottom: 1px solid var(--rule)`
- `theme/app.css:2547` .contest-bands li — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:2764` .slot-level — `border: 1px solid var(--ink)`
- `theme/app.css:2893` .menu-install — `border: 2px dashed var(--ink-soft)`
- `theme/app.css:2990` .stat-list li — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:3020` .stat-scroll — `border: 1px solid var(--grid)`
- `theme/app.css:3054` .stat-feedback li — `border-bottom: 1px solid var(--grid)`
- `theme/app.css:3204` .page-head — `border-bottom: 3px double var(--ink)`
- `theme/app.css:3242` .defense — `border-bottom: 1px solid var(--ink)`
- `theme/app.css:3274` .rival-list — `border-top: 1px solid var(--ink)`
- `theme/app.css:3283` .rival — `border-bottom: 1px solid var(--ink)`
- `theme/app.css:3323` .rival-name::after — `border-bottom: 2px dotted var(--ink-soft)`
- `theme/app.css:3355` .journal — `border-top: 3px double var(--ink)`
- `theme/app.css:3373` .journal-row::before — `border: 2px solid var(--algae)`
- `theme/app.css:3411` .page::before — `border-bottom: 3px double var(--ink)`
- `theme/app.css:3495` .relation — `border: 1.5px solid var(--ink)`
- `theme/app.css:3530` .politics-row — `border-bottom: 1px solid var(--rule)`
- `theme/app.css:3568` .chat-line — `border-bottom: 1px solid var(--rule)`
- `theme/app.css:3572` .chat-line.is-mine — `border-left: 2px solid var(--ally)`
- `theme/app.css:3594` .chat-form textarea — `border: 1px solid var(--ink)`
- `theme/plate.css:23` .lens:not(.lens-world)::before — `border: 1px solid var(--ink)`
- `ui/ChatLine.css:26` .chat-hidden li — `border-bottom: 1px solid var(--rule)`
- `ui/CheatJudge.css:22` .cheat-judge-account — `border-bottom: 1px solid var(--rule)`
- `ui/CheatJudge.css:45` .cheat-judge-verdict[aria-pressed="true"] — `outline: 2px solid var(--ink)`
- `ui/CheatJudge.css:52` .cheat-judge-verdict:focus-visible — `outline: 3px solid var(--iodine)`
- `ui/CheatPanel.css:13` .cheat:focus-visible — `outline: 3px solid var(--iodine)`
- `ui/CheatPanel.css:49` .cheat-accounts li — `border-bottom: 1px solid var(--rule)`
- `ui/ClosedSeason.css:20` .closing-title — `border-bottom: 3px double var(--ink)`
- `ui/ClosedSeason.css:39` .closing-line — `border-bottom: 1px solid var(--rule)`
- `ui/CombatCard.css:26` .combat-card-outcome::before — `border: 2px solid currentColor`
- `ui/CombatCard.css:95` .combat-card-line::after — `border-bottom: 2px dotted var(--ink-soft)`
- `ui/CoordsGo.css:40` .coords-go-input:focus-visible, .coords-go-form .coords-go-show:focus-visible — `outline: 3px solid var(--ink)`
- `ui/CountDot.css:13` .count-dot — `border: 1.5px solid var(--ink)`
- `ui/Counters.css:24` .counters — `border-bottom: 3px double var(--ink)`
- `ui/CrashScreen.css:25` .crash.crash-inline — `border-top: 3px double var(--ink)`
- `ui/CrashScreen.css:26` .crash.crash-inline — `border-bottom: 3px double var(--ink)`
- `ui/CrashScreen.css:32` .crash-title — `border-bottom: 3px double var(--ink)`
- `ui/Filters.css:14` .filter-chip — `border: 1px solid var(--rule)`
- `ui/FoeMark.css:7` .foe-mark — `border: 2px solid var(--plate-enemy)`
- `ui/HelpSheet.css:26` .help-faq-row — `border-bottom: 1px solid var(--rule)`
- `ui/HelpSheet.css:75` .help-chapter — `border-bottom: 1px solid var(--rule)`
- `ui/MoveMarks.css:13` .move-pick:focus-visible — `outline: 2px solid var(--plate-prussian)`
- `ui/MoveMarks.css:25` .move-mark — `border: 2px dashed var(--plate-prussian)`
- `ui/NotifyPanel.css:13` .notify-panel-row — `border-bottom: 1px dotted var(--ink-soft)`
- `ui/NotifyPanel.css:26` .notify-panel-toggle:focus-visible — `outline: 3px solid var(--ink)`
- `ui/NucleusPart.css:5` .nucleus-pigment — `border-top: 1px dotted var(--ink-soft)`
- `ui/OnDemand.css:22` section.on-demand-failed — `border-top: 3px double var(--ink)`
- `ui/OnDemand.css:23` section.on-demand-failed — `border-bottom: 3px double var(--ink)`
- `ui/PigmentPicker.css:47` .pigments-dot:focus-visible — `outline: 2px solid var(--ink)`
- `ui/ResearchTree.css:114` .research-tree-node:focus-visible — `outline: 2px solid var(--prussian)`
- `ui/ResearchTree.css:174` .research-tree-tag — `border: 1px solid var(--ink)`
- `ui/ReturnSummary.css:48` .return-summary-line::after — `border-bottom: 2px dotted var(--ink-soft)`
- `ui/ReturnTable.css:15` .return-table th, .return-table td — `border-bottom: 1px solid var(--ink-soft)`
- `ui/RubricBar.css:63` .rubric:focus-visible — `outline: 3px solid var(--prussian)`
- `ui/SheetAction.css:11` .sheet-action — `border-top: 3px double var(--ink)`
- `ui/SoundPanel.css:13` .sound-panel-row — `border-bottom: 1px dotted var(--ink-soft)`
- `ui/SoundPanel.css:32` .sound-panel-range:focus-visible, .sound-panel-toggle:focus-visible — `outline: 3px solid var(--ink)`
- `ui/StillPlate.css:26` .still-plate-touch:focus-visible — `outline: 3px solid var(--gamboge)`
- `ui/StillPlate.css:59` .still-plate-legend.is-map — `border: 1px solid var(--bone)`
- `ui/Stock.css:14` .stock-dot — `border: 1.5px solid var(--ink)`
- `ui/Stock.css:35` .flight.stock-flight — `border: 1.5px solid var(--ink)`
- `ui/Stock.css:46` .stock-row — `border-top: 1px solid var(--rule)`
- `ui/TabBar.css:13` .tabbar — `border-top: 3px double var(--ink)`
- `ui/TabBar.css:38` .tabbar-tab — `border-left: 1px solid var(--rule)`
- `ui/TabBar.css:58` .tabbar-tab:focus-visible — `outline: 3px solid var(--prussian)`
- `ui/TitlePage.css:30` .opening-head — `border-bottom: 3px double var(--ink)`
- `ui/TreeDetail.css:16` .tree-detail — `border-top: 3px double var(--ink)`
- `ui/TreeDetail.css:43` .tree-detail-tag — `border: 1px solid var(--ink)`
- `ui/TroopPanel.css:17` .troop-line — `border-top: 1px solid var(--grid)`
- `ui/TroopPanel.css:22` .troop-line:not(.is-rank2) + .troop-line.is-rank2 — `border-top: 3px double var(--grid)`
- `ui/TroopPanel.css:34` .troop-pick — `border-left: 3px solid transparent`
- `ui/TroopPanel.css:119` .troop-bar — `border-top: 3px double var(--ink)`
- `ui/TutorialLayer.css:84` [data-tuto-ring][data-tuto-ring][data-tuto-ring] — `outline: 5px double var(--tuto-ink)`
- `ui/TutorialLayer.css:153` .tuto-know — `border-top: 1px solid var(--ink)`
- `ui/TutorialLayer.css:176` .tuto-got-it — `border: 1px solid var(--ink)`
- `ui/WaitBadge.css:11` .wait-badge — `border: 1.5px solid var(--paper)`
- `ui/WorldRuler.css:18` .world-ruler-column — `border-left: 1px dotted color-mix(in srgb, var(--bone) 28%, transparent)`
- `ui/WorldRuler.css:24` .world-ruler-row — `border-top: 1px dotted color-mix(in srgb, var(--bone) 28%, transparent)`
- `ui/ZoomPanel.css:17` .zoom-panel-toggle:focus-visible — `outline: 3px solid var(--ink)`

### 5.4 Couches (`z-index`), au passage

15 `z-index` bruts au lieu d'un jeton `--layer-*`. F-08 l'annonce « à construire ».

- `theme/app.css:96` .season-day — `z-index: 5`
- `theme/app.css:448` .veil — `z-index: 10`
- `theme/app.css:673` .lang — `z-index: 5`
- `theme/app.css:690` .account-open — `z-index: 5`
- `theme/app.css:974` .strike — `z-index: 9`
- `theme/app.css:1223` .bubble — `z-index: 12`
- `theme/app.css:1305` .lens.lens-world — `z-index: 6`
- `theme/app.css:1350` .page:has(.lens-world) .loss — `z-index: 8`
- `theme/app.css:2281` .chest-veil — `z-index: 40`
- `theme/app.css:2619` .speed-badge — `z-index: 4`
- `theme/app.css:3124` .flights — `z-index: 40`
- `theme/app.css:3408` .page::before — `z-index: 4`
- `theme/app.css:3463` .hub — `z-index: 4` [@media (min-width: 1100px)]
- `theme/app.css:3475` .hub:has(.veil) — `z-index: 50` [@media (min-width: 1100px)]
- `theme/plate.css:16` .lens:not(.lens-world)::before, .lens:not(.lens-world)::after — `z-index: -1`
- `ui/CrashScreen.css:21` .crash.crash-inline — `z-index: auto`
- `ui/TitlePage.css:8` .opening — `z-index: 60`

### 5.5 Contrôles automatiques proposés

1. **Espacements** : sur `margin*`, `padding*`, `gap`, `row-gap`, `column-gap` et `inset`, refuser toute longueur hors de `var()` et de `calc()` sur jetons : `/(?<![\w-])\d*\.?\d+(px|rem|em)\b/`, appliqué à la valeur dont on a retiré les `var(...)`. Aujourd'hui : 51. Faux positifs : `0` sans unité (épargné) ; les ajustements optiques de 1 et 2 px (24 occurrences), à passer en jetons `--hairline: 1px` et `--nudge: 2px` ; `env(safe-area-inset-*)`.
2. **Rayons** : voir 2.4-1.
3. **Bordures** : n'accepter que `var(--line)`, `var(--line-fine)` (à créer, `1px solid var(--rule)`), `var(--line-double)` (à créer, `3px double var(--ink)`), `var(--focus-ring)` (à créer) et `0`/`none`. Expression : `/^(border(-[a-z]+)*|outline)\s*:\s*(?!var\(|0\b|none\b)/`. Aujourd'hui : 111. Faux positifs : `border-color` et `border-style` seuls (hors du champ), le pointillé du bouton éteint (`border-style: dashed`, épargné).
4. **Couches** : `z-index\s*:\s*(?!var\(--layer-|-1\b|auto\b)`. Aujourd'hui : 15.

---

## 6. Mouvement

### 6.1 Animations et transitions CSS

49 déclarations `transition*` et `animation*` ; 22 `@keyframes` (12 dans `app.css`, 6 dans `motion.css`, 2 dans `Counters.css`, 1 dans `StillPlate.css`, 1 dans `Stock.css`).

**22 déclarations avec une durée ou une courbe en dur** (sans `--dur-*` ni `--ease-*`) :

- `theme/app.css:350` .hint — `animation: breathe 2.4s ease-in-out infinite`
- `theme/app.css:375` .slot — `animation: appear 0.5s ease-out`
- `theme/app.css:388` .slot.is-ready — `animation: appear 0.5s ease-out, beckon 1.6s ease-in-out 0.5s infinite`
- `theme/app.css:453` .veil — `animation: fade 0.2s ease-out`
- `theme/app.css:764` .place — `animation: appear 0.5s ease-out`
- `theme/app.css:848` .place.is-fighting — `animation: breathe 0.6s ease-in-out infinite`
- `theme/app.css:987` .strike — `animation: breathe 0.8s ease-in-out infinite`
- `theme/app.css:1236` .bubble — `animation: bubble-fly linear both`
- `theme/app.css:2318` .chest-box — `animation: spore-breathe 2.4s ease-in-out infinite`
- `theme/app.css:2409` .spore-veil — `transition: opacity 0.35s ease-out, transform 0.5s ease-in`
- `theme/app.css:2446` .chest-stage.is-open .spore — `animation: spore-fly 2.2s ease-out var(--spore-delay) both`
- `theme/app.css:2476` .chest-items li — `animation-delay: calc(var(--dur-chest) * 0.6 + var(--chest-order) * 0.14s)`
- `theme/app.css:3135` .flight — `animation: flight 640ms cubic-bezier(0.5, 0, 0.3, 1) forwards`
- `theme/app.css:3181` .lens.is-newborn — `animation: birth 1.6s cubic-bezier(0.2, 0.8, 0.2, 1)`
- `ui/Counters.css:114` .counter-tap — `animation: tap-pop 320ms ease-out`
- `ui/Counters.css:131` .counter.is-gaining .counter-value, .counter.is-gaining svg — `animation: gain 460ms 420ms ease-out`
- `ui/StillPlate.css:79` .still-plate-legend.is-waiting — `animation: still-plate-wait 0.3s ease-out 1s both`
- `ui/Stock.css:21` .stock-arriving — `animation: stock-arrive 460ms 760ms ease-out`
- `ui/Stock.css:38` .flight.stock-flight — `animation-duration: 820ms`
- `ui/TitlePage.css:18` .opening — `animation: fade 0.5s ease-out`
- `ui/TitlePage.css:48` .opening-cell — `animation: birth 1.4s cubic-bezier(0.2, 0.8, 0.2, 1)`
- `ui/TitlePage.css:68` .opening-wash — `transition: background-color var(--dur-appear) ease-out`

Durées en dur : 2.4s (×2), 0.5s (×6, dont un délai), 1.6s (×2), 1.4s, 2.2s, 0.8s, 0.6s, 0.35s, 0.3s, 0.2s, 640ms, 820ms, 460ms (×2), 320ms, et des délais de 1s, 760ms, 420ms et 0.14s. Courbes en dur : `ease-in-out` (×5), `ease-out` (×12), `ease-in`, `linear`, `cubic-bezier(0.5, 0, 0.3, 1)`, `cubic-bezier(0.2, 0.8, 0.2, 1)` (×2).

**Contre « rien ne rebondit, rien ne clignote, rien ne grossit »** :

- `@keyframes` qui grossissent (scale), 8 : `appear` (`app.css:431`, sur `.slot` et `.place`), `beckon` (`app.css:438`, sans fin), `bubble-fly` (`app.css:1244`), `spore-breathe` (`app.css:2485`, sans fin, mais la charte veut que le champignon « respire »), `spore-fly` (`app.css:2496`), `flight` (`app.css:3155`), `birth` (`app.css:3184`, la naissance « d'un point » voulue par la charte), `stock-arrive` (`Stock.css:24`).
- Boucles sans fin, 5 : `.hint` breathe 2.4s (`app.css:350`), `.slot.is-ready` beckon 1.6s (`app.css:388`), `.place.is-fighting` breathe **0.6s** (`app.css:848`), `.strike` breathe **0.8s** (`app.css:987`), `.chest-box` spore-breathe 2.4s (`app.css:2318`), en plus de `tuto-breath`, qui est en jeton. Une opacité qui oscille en 0,6 à 0,8 s se lit comme un **clignotement**.
- Au-delà d'une seconde hors victoire et tuto : `spore-fly` 2.2s, `birth` 1.6s et 1.4s (voulus).

Liste de toutes les déclarations de mouvement :

- `theme/app.css:350` .hint — `animation: breathe 2.4s ease-in-out infinite`
- `theme/app.css:375` .slot — `animation: appear 0.5s ease-out`
- `theme/app.css:388` .slot.is-ready — `animation: appear 0.5s ease-out, beckon 1.6s ease-in-out 0.5s infinite`
- `theme/app.css:453` .veil — `animation: fade 0.2s ease-out`
- `theme/app.css:483` .note — `animation: drop var(--dur-appear) var(--ease-enter)`
- `theme/app.css:510` .sheet — `animation: rise var(--dur-appear) var(--ease-enter)`
- `theme/app.css:596` .button — `transition: transform var(--dur-press) var(--ease-precise), box-shadow var(--dur-press) var(--ease-precise)`
- `theme/app.css:663` *, *::before, *::after — `animation: none !important` [@media (prefers-reduced-motion: reduce)]
- `theme/app.css:664` *, *::before, *::after — `transition: none !important` [@media (prefers-reduced-motion: reduce)]
- `theme/app.css:764` .place — `animation: appear 0.5s ease-out`
- `theme/app.css:807` .loss — `animation: drop var(--dur-appear) var(--ease-enter)`
- `theme/app.css:848` .place.is-fighting — `animation: breathe 0.6s ease-in-out infinite`
- `theme/app.css:987` .strike — `animation: breathe 0.8s ease-in-out infinite`
- `theme/app.css:1215` .strike.is-hint — `animation: none`
- `theme/app.css:1236` .bubble — `animation: bubble-fly linear both`
- `theme/app.css:1269` .bubble — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `theme/app.css:2318` .chest-box — `animation: spore-breathe 2.4s ease-in-out infinite`
- `theme/app.css:2323` .chest-box:disabled — `animation: none`
- `theme/app.css:2409` .spore-veil — `transition: opacity 0.35s ease-out, transform 0.5s ease-in`
- `theme/app.css:2418` .spore-cap — `transition: transform var(--dur-chest) var(--ease-natural)`
- `theme/app.css:2446` .chest-stage.is-open .spore — `animation: spore-fly 2.2s ease-out var(--spore-delay) both`
- `theme/app.css:2475` .chest-items li — `animation: chest-pop var(--dur-appear) var(--ease-enter) both`
- `theme/app.css:2476` .chest-items li — `animation-delay: calc(var(--dur-chest) * 0.6 + var(--chest-order) * 0.14s)`
- `theme/app.css:2524` .chest-box, .chest-items li, .chest-stage.is-open .spore — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `theme/app.css:2529` .spore-cap, .spore-veil — `transition: none` [@media (prefers-reduced-motion: reduce)]
- `theme/app.css:2773` .slot-level — `animation: level-pop var(--dur-level) var(--ease-natural)`
- `theme/app.css:3135` .flight — `animation: flight 640ms cubic-bezier(0.5, 0, 0.3, 1) forwards`
- `theme/app.css:3181` .lens.is-newborn — `animation: birth 1.6s cubic-bezier(0.2, 0.8, 0.2, 1)`
- `theme/motion.css:21` .alarm — `animation: fade var(--dur-appear) var(--ease-enter)`
- `theme/motion.css:29` .lens.is-hit — `animation: hit var(--dur-hit) var(--ease-precise)`
- `theme/motion.css:65` .alarm, .lens.is-hit — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `theme/motion.css:105` .loss.is-good — `animation: drop var(--dur-appear) var(--ease-enter), victory-line var(--dur-victory) var(--ease-natural)`
- `theme/motion.css:111` .loss.is-good > * — `animation: victory-text var(--dur-victory) var(--ease-natural) both`
- `theme/motion.css:139` .loss.is-good, .loss.is-good > * — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `theme/motion.css:144` .shake — `animation: shake var(--dur-hit) var(--ease-precise)`
- `ui/ClosedSeason.css:58` .page-closed .lens-canvas, .slot.is-still — `animation: none`
- `ui/ClosedSeason.css:62` .slot.is-still .slot-level — `animation: none`
- `ui/Counters.css:114` .counter-tap — `animation: tap-pop 320ms ease-out`
- `ui/Counters.css:131` .counter.is-gaining .counter-value, .counter.is-gaining svg — `animation: gain 460ms 420ms ease-out`
- `ui/Counters.css:143` .counter-tap — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `ui/StillPlate.css:79` .still-plate-legend.is-waiting — `animation: still-plate-wait 0.3s ease-out 1s both`
- `ui/Stock.css:21` .stock-arriving — `animation: stock-arrive 460ms 760ms ease-out`
- `ui/Stock.css:38` .flight.stock-flight — `animation-duration: 820ms`
- `ui/Stock.css:73` .stock-arriving — `animation: none` [@media (prefers-reduced-motion: reduce)]
- `ui/TitlePage.css:18` .opening — `animation: fade 0.5s ease-out`
- `ui/TitlePage.css:48` .opening-cell — `animation: birth 1.4s cubic-bezier(0.2, 0.8, 0.2, 1)`
- `ui/TitlePage.css:68` .opening-wash — `transition: background-color var(--dur-appear) ease-out`
- `ui/TitlePage.css:73` .opening-wash — `transition: none` [@media (prefers-reduced-motion: reduce)]
- `ui/TutorialLayer.css:86` [data-tuto-ring][data-tuto-ring][data-tuto-ring] — `animation: tuto-breath var(--dur-tuto-breath) var(--ease-natural) infinite alternate`

### 6.2 « Réduire les animations » en CSS

- **Tout le CSS est coupé** par le bloc universel de `app.css:659-666` (`*, *::before, *::after { animation: none !important; transition: none !important; }`). Aucune animation CSS ne lui échappe.
- Ce bloc vit dans `app.css` et non dans `motion.css`, contre F-09 (déjà en dette : `F-09/important`, `app.css`, 2).
- 8 autres blocs `prefers-reduced-motion` sont redondants mais sans danger : `app.css:1267`, `app.css:2520`, `app.css:3172`, `motion.css:62`, `motion.css:136`, `Counters.css:141`, `Stock.css:71`, `TitlePage.css:71`. Celui de `app.css:1267` (`.bubble`) pose aussi une position fixe ; celui de `app.css:3172` masque `.flights`.

### 6.3 Animations en JavaScript

| Où                                                      | Ce qui anime                      | Réduire les animations                                                                                           |
| ------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `cell/pixiHost.ts:30` (`app.ticker`, commun aux 3 vues) | redessine à chaque image          | **jamais arrêté** quand le mouvement est réduit                                                                  |
| `cell/CellCanvas.tsx:31,59,69`                          | la cellule                        | `seconds = now / 8000` : **la cellule bouge 8 fois moins vite**, mais elle bouge ; seule la pulsation est coupée |
| `cell/MapCanvas.tsx:49,59,121`                          | la goutte                         | `t × 0.12` : **ralentie, pas figée**                                                                             |
| `cell/OceanCanvas.tsx:119,130`                          | l'océan                           | `t × 0.12` : **ralentie, pas figée**                                                                             |
| `ui/GainFlights.tsx:60,77`                              | grains qui volent                 | respecté (aucun grain)                                                                                           |
| `ui/Stock.tsx:82`                                       | envol vers le stock               | respecté (la classe est posée avant le test, mais le CSS la coupe)                                               |
| `ui/RaidBubble.tsx:46` (`setInterval` 50 ms)            | bulle à attraper                  | la position suit le temps ; le CSS fige le mouvement et pose la bulle à 35 %                                     |
| `game/useTutorial.ts:176` (`setInterval` 250 ms)        | suit la position du bouton montré | ce n'est pas une animation                                                                                       |

F-11 et la charte § 8 demandent que la planche soit « dessinée une fois, immobile ». **3 écarts**, les trois vues PixiJS. Autre défaut : les 6 lectures de `matchMedia("(prefers-reduced-motion: reduce)")` sont faites une seule fois, au montage, sans écouteur de changement (`CellCanvas.tsx:31`, `MapCanvas.tsx:49`, `OceanCanvas.tsx:119`, `GainFlights.tsx:60`, `Stock.tsx:82`). Changer le réglage du système en cours de partie n'a donc pas d'effet avant un rechargement.

### 6.4 Contrôles automatiques proposés

1. **Durées et courbes en jetons** (`styles.cjs`) : sur `transition*` et `animation*`, refuser `/\b\d*\.?\d+m?s\b|\bease(-in|-out|-in-out)?\b|\blinear\b|cubic-bezier\(|steps\(/` dans la valeur dont on a retiré les `var(...)`. Aujourd'hui : 22. Faux positifs : `none` (épargné) ; un délai calculé à partir d'un jeton (`calc(var(--dur-chest) * 0.6 + var(--chest-order) * 0.14s)`), d'où un jeton `--dur-stagger` ; `linear` pour `bubble-fly`, dont la durée vient du JS, d'où un jeton `--ease-linear`.
2. **`@keyframes` dans `motion.css` seulement** (la charte : « les effets sont rangés dans motion.css ») : `/@keyframes/` hors de ce fichier. Aujourd'hui : 16 hors de `motion.css`.
3. **Ni grossir, ni clignoter** : `scale(` interdit dans un `@keyframes`, sauf liste blanche (`birth`, `spore-breathe`) ; `infinite` interdit, sauf `tuto-breath` et `spore-breathe`. Aujourd'hui : 6 et 4 en trop.
4. **Le bloc « réduire » à sa place** : un test qui vérifie que `motion.css` contient le bloc universel et que `app.css` ne contient aucun `!important` (cela fait sortir 2 de la dette).
5. **JS** : un seul module `game/motion.ts` (`reducedMotion()` et `onReducedMotionChange()`) ; une règle ESLint `no-restricted-syntax` sur `Literal[value=/prefers-reduced-motion/]` hors de ce module ; un test de `pixiHost`, mouvement réduit, qui exige `ticker.stop()` après le premier dessin, ou un dessin seulement quand l'état change.

---

## 7. Son

### 7.1 Comment un son est joué

- **Registre unique** : `game/soundCues.ts`, avec la liste `CUES` (15 sons : incoming, season, lose, win, tuto, reward, alliance, buildDone, ready, report, attack, build, recruit, harvest, click), la table `BY_EVENT` (événement du jeu → son), `eventCue`, `cuesOf` (2 sons au plus par salve) et `watchCues` (danger, fin de saison, production lancée).
- **Moteur** : `sound/engine.ts` (`play(cue)`), `sound/effects.ts` et `sound/voices.ts` (synthèse), `sound/bank.ts` (10 sons calculés d'avance), `sound/music.ts` et `sound/track.ts` (musique).
- **Branchement** : `ui/SoundDirector.tsx` → `sound/useSound.ts` `conduct()`, qui écoute trois choses. Les événements du magasin (`store.onEvents`, l. 150-151). Les changements d'état (`watchCues`, l. 118). Le clic sur n'importe quel `<button>` de la page, qui joue `click` (l. 139, `onButton` : `target.closest("button")`).
- **Hors registre** : aucun. Pas d'`AudioContext`, de `new Audio`, de `.play(` ni de `navigator.vibrate` ailleurs que dans `src/sound/`.
- **`data/src/sound.ts`** existe (48 lignes), mais ne contient que les réglages de départ (`SOUND_DEFAULTS`), les mesures (`SOUND_GESTURES`) et `SOUND_EARLY_CUT_MS`. **La correspondance « geste → son » n'est pas dans `data`**, elle est dans `client/src/game/soundCues.ts`. Si le cahier demande que la table des sons vive dans `data`, c'est un écart.

### 7.2 Gestes importants sans son, ou sans son propre

- **Le bouton principal** n'a pas de son à lui : tout `<button>`, principal, discret, onglet ou croix, joue le même `click`.
- **Le refus** :
  - un ordre refusé sur l'appareil (`store.send` rend `ok: false`, `store.ts:261-268`) ne produit aucun événement, donc aucun son, mais le clic du bouton a déjà sonné : **un refus s'entend comme une réussite** ;
  - un bouton éteint (`disabled`) ne reçoit pas de clic : silence total ;
  - le sursaut « Plein » du compteur de sucre (`Counters.tsx:72`, classe `shake`) est muet ;
  - un ordre refusé par le serveur : aucun son dédié.
- **20 événements du jeu passent en silence**, sans que ce soit écrit : `allianceBought`, `allianceDonated`, `boostGained`, `boostUsed`, `cellMoved`, `companionTamed`, `constructionUnqueued`, `contestEnded`, `expeditionCancelled`, `expeditionSent`, `geneShared`, `huntCancelled`, `leaderVoted`, `migrated`, `moveStarted`, `mutationOffered`, `pathChosen`, `peaceMade`, `raidCancelled`, `warDeclared` (comparaison de `core/src/types/events.ts`, 57 types, avec `BY_EVENT`). Parmi eux, des gestes forts : **apprivoiser un compagnon**, **déclarer la guerre**, **faire la paix**, **migrer**, **lancer une expédition de récolte** (`expeditionSent` est muet, alors que `huntSent` et `raidSent` jouent `attack`), **choisir sa voie**, **la fin d'un concours**.
- **Récolte** : `harvest` ne joue que si le gain dépasse `MICRO`, sinon c'est le silence (voulu).
- **Coffre** : `chestOpened` → `reward` (couvert ; l'ouverture automatique, `rewardOpened` avec `auto`, est muette, ce qui est voulu).
- **Attaque** : envoi → `attack`, issue → `win` ou `lose`, attaque qui arrive → `incoming` (couvert).
- **Niveau** : un chantier fini → `buildDone`, un palier → `reward` (couvert). Un niveau de troupe (`drillLearned`) partage `buildDone`.
- **Fermer une fiche** par Échap ou par le voile : pas de son (le voile de `Dialog` est un `<button>` : il clique ; les 5 voiles `<div>` faits main, eux, ne cliquent pas). C'est une incohérence.

### 7.3 Contrôles automatiques proposés

1. **Exhaustivité** : typer `BY_EVENT` en `Record<GameEvent["type"], Cue | null>` (non `Partial`). TypeScript refuse alors tout événement oublié ; les 20 silences deviennent des `null` écrits et relus. Sans faux positif.
2. **Pas de son hors registre** : une règle ESLint `no-restricted-globals` et `no-restricted-syntax` sur `AudioContext`, `OfflineAudioContext`, `Audio`, `HTMLAudioElement` et `navigator.vibrate`, hors de `src/sound/**`. Aujourd'hui : 0.
3. **Son du refus** : un son `refuse` et un test de magasin qui vérifie qu'un `send` refusé émet un événement `orderRefused`, et que `eventCue` lui donne un son. Le test de `useSound` vérifie alors que le clic d'un bouton suivi d'un refus ne laisse pas sonner le clic seul.
4. **Son du bouton principal** : dans `onButton`, distinguer `.button:not(.button-quiet)`, et un test unitaire.
5. **Liste des gestes « importants »** : à écrire dans `data` (la table du cahier), avec un test qui vérifie que chacun a un son.

---

## 8. Textes

### 8.1 Points d'exclamation (interdits par la charte, § 9)

4 clés en FR, les 4 mêmes en EN :

- `action.strike` : « Touchez la proie ! » (`fr/troops.ts:36`) ; EN « Tap the prey! » (`en/troops.ts:38`)
- `action.strikeRaid` : « Attrapez la bulle ! » (`fr/rivals.ts:38`) ; EN « Catch the bubble! » (`en/rivals.ts:38`)
- `leader.none` : « Pas encore de chef : votez ! » (`fr/alliance.ts:85`) ; EN « No leader yet: vote! » (`en/alliance.ts:85`)
- `feedback.done` : « Merci ! Votre avis est bien arrivé. » (`fr/account.ts:40`) ; EN « Thank you! Your opinion has arrived. » (`en/account.ts:41`)

Le glyphe gravé `alert` dessine un point d'exclamation (`glyphsScreen.ts:134`) : c'est un signe, pas un texte, donc permis.

### 8.2 Majuscules pour crier

Aucune. Les mots tout en capitales sont des sigles ou des termes : ATP (11 clés en mode science), APEX (7), « CC BY » (crédit de la musique), XVIIIᵉ. Les capitales visuelles passent par `text-transform: uppercase` (29 règles), sur des titres et des étiquettes, comme le veut la charte.

### 8.3 Tutoiement

**Aucun.** La recherche de « tu, toi, ton, ta, tes, te, t’ » dans les 1 676 clés FR, les termes de science et les textes du lien ne trouve que 32 faux positifs, tous le trou `{t}` (une durée). Le vouvoiement est tenu partout.

### 8.4 Mots anglais dans le français

- **« e-mail »**, 13 clés : `account.keep`, `account.email`, `account.note`, `session.lost.text`, `session.lost.failed`, `session.lost.confirm`, `legal.data.text`, `delete.text`, `stats.linked`, `cheat.email`, `link:link.linked.title`… Recommandé en français : « courriel » ou « adresse électronique ».
- **« tuto » / « tutos »**, 13 clés : `rail.tuto`, `rail.tutoVoice`, `help.tutorials`, `gesture.helpInTuto`, `gesture.tutoReplay`, `gesture.railTuto`, `gesture.tutoReward`, `gesture.tutoSkipAll`, `tuto.skipAllHint`, `stats.help.title`, `stats.tutorials.title`, `stats.tutorials.timing`, `stats.tutorials.text`. C'est familier ; la charte et les ADR l'emploient eux-mêmes. À trancher : « tuto » est-il un mot du jeu ?
- **« zoom »**, 5 clés (`menu.zoom`, `zoom.toggle`, `zoom.note`, `gesture.zoomOn`, `gesture.zoomOff`), admis en français.
- **« badge »**, 1 clé (`tuto.Ocean.know`), admis.
- Noms propres ou termes du jeu, non fautifs : Discord (5), APEX (7). Mots français malgré l'apparence : podium, bonus, notification.

### 8.5 Vocabulaire : un même objet, plusieurs noms

Décompte des emplois dans les textes FR en mots simples (et, à part, dans les termes de science) :

| Objet                               | Variantes (emplois)                                                                                                                                                                    | Remarque                                                                                                                                                                                                                                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Les unités du joueur                | **cellules filles** 24 (+2 science) · **troupes** 8 · **armée** 2 · **groupe** 4 · combattants 1                                                                                       | le libellé de l'écran dit « Cellules filles » (`label.troops`), le classement dit « Troupes » (`ranking.troops`), le concours dit « Armée : puissance des troupes » (`contest.theme.troops`) ; `spy.troops` dit « Ses troupes »                                                               |
| Les bâtiments                       | **organites** 16 · **chantiers** 19 · constructions 4                                                                                                                                  | « chantier » désigne le travail, « organite » la chose : à fixer dans un lexique                                                                                                                                                                                                              |
| Niveau                              | **niveaux** 36 · **rangs** 45 · **paliers** 6 · chapitres 2                                                                                                                            | « rang » sert au niveau d'un organite au-delà du plafond (`sheet.higher`, `advanced.levels.title`) **et** au niveau d'une troupe (`troop.toxic.role` « cellule de rang 1 ») ; « palier » désigne la progression du joueur (`label.newcomer`, `stats.tier`) : trois mots pour des sens voisins |
| Ressource 1                         | **sucre** 14 · ATP 1 (+10 science) · **énergie** 9                                                                                                                                     | « énergie » est une autre ressource (`label.energy`), alors que l'ATP est expliqué comme « le carburant » de la cellule (science) : risque de confusion                                                                                                                                       |
| Ressource 2                         | **briques** 6 · lipides 1 (+6 science)                                                                                                                                                 | `lexicon.ribosome` cite « lipides » en mode mots simples                                                                                                                                                                                                                                      |
| Ressource 3                         | **protéines** 12                                                                                                                                                                       | stable                                                                                                                                                                                                                                                                                        |
| Les autres                          | **rivales / rivaux** 20 · **ennemi(e)s** 5 · **voisins / voisines** 3 · proies 15 · prédateurs 13                                                                                      | `rivals.list` dit « Vos voisins », l'onglet dit « rivaux », `relation.enemy` dit « ennemi », `raid.newFoe` « Nouvel ennemi » ; « voisines » (`organelle.receptor.role`) et « voisins » (`rivals.list`) changent de genre                                                                      |
| Les groupes                         | **alliance(s)** 12 · **bannière(s)** 13 · **banc(s)** 10                                                                                                                               | trois niveaux ou trois noms ? (`label.banners` « Les six bannières », `bench.title` « Votre banc », `alliance.text` « Une alliance… ») ; à fixer                                                                                                                                              |
| Progression                         | **évolutions** 16 · **mutations** 11 · **gènes** 33 · **recherches** 7 · techniques 1                                                                                                  | à décrire dans le lexique (ce que chacun désigne)                                                                                                                                                                                                                                             |
| Récompenses                         | **coffres** 25 · **butin(s)** 16 · récompenses 7                                                                                                                                       | —                                                                                                                                                                                                                                                                                             |
| Sorties                             | **attaque(s)** 67 · **combat(s)** 35 · **chasse(s)** 21 · **expédition(s)** 8 · **trajet(s)** 8 · **sortie(s)** 4                                                                      | `state.oneSortie` « Vos cellules sont déjà sorties », `quest.expeditions` « Ramenez {n} expéditions » ; une récolte s'appelle « expédition », « récolte » ou « sortie »                                                                                                                       |
| Le joueur                           | **espèce(s)** 24 · **lignée(s)** 12 · **joueur(s)** 9                                                                                                                                  | —                                                                                                                                                                                                                                                                                             |
| L'absence                           | mode absent 2 · absence 2 · **bouclier** 5 · bouclier de nuit 1                                                                                                                        | —                                                                                                                                                                                                                                                                                             |
| Classement                          | classement 7 · ligues 6 · concours 7 · podium 6                                                                                                                                        | —                                                                                                                                                                                                                                                                                             |
| Aide                                | **tutos** 13 · aide 7 · « À savoir » 4                                                                                                                                                 | —                                                                                                                                                                                                                                                                                             |
| Noms d'organites (simple / science) | Centrale / Mitochondrie · Réserve / Vacuole · Fabrique / Réticulum · Pouponnière / Centrosome · Emballeur / Appareil de Golgi · Estomac / Lysosome · Paroi · Cils · Noyau · Récepteurs | bien tenu : les noms passent par `{o:…}`                                                                                                                                                                                                                                                      |

**Première liste des mots du jeu, avec leurs variantes**, à valider par le propriétaire :

1. **cellule** (la vôtre) ; **cellules filles** (vos unités), variantes à bannir ou à définir : troupes, armée, groupe (pour une sortie), combattants.
2. **organite** (la chose) ; **chantier** (sa construction en cours) ; **niveau** (organite et troupe) ; **rang** (au-delà du plafond ?) ; **palier** (progression du compte).
3. **sucre / ATP**, **briques / lipides**, **protéines**, **énergie** (à distinguer clairement de l'ATP).
4. **goutte** (la carte proche), **océan** (la carte large), **carte** (le mot générique).
5. **rival** (une autre espèce), **ennemi** (en guerre), **voisin** (proche) ; **proie**, **prédateur**, **Léviathan**.
6. **banc**, **alliance**, **bannière** : à définir.
7. **évolution**, **mutation**, **gène**, **recherche**, **dressage** (exercices des troupes).
8. **coffre**, **butin**, **récompense**.
9. **chasse** (vers une proie), **raid** ou **attaque** (vers un rival), **expédition** ou **récolte** (vers un lieu), **sortie** (le terme général ?), **trajet**, **combat**.
10. **espèce**, **lignée**, **APEX**.
11. **mode absent**, **bouclier de nuit**.
12. **tuto**, **À savoir**, **aide**.

### 8.6 Contrôles automatiques proposés

1. **Pas de « ! »** : un test de `data` sur toutes les valeurs FR et EN (dictionnaires, science, lien), `/!/`. Aujourd'hui : 4 et 4. Aucun faux positif.
2. **Vouvoiement** : sur les valeurs FR dont on a retiré les trous `\{[^}]+\}`, `/(?<!\p{L})(tu|toi|ton|ta|tes|te|t’)(?!\p{L})/iu`. Aujourd'hui : 0. Faux positifs : sans le retrait des trous, 32 (`{t}`) ; un nom latin éventuel en « ta » ; la note de musique « te ».
3. **Pas de cri** : `/(?<!\p{L})[A-ZÀ-ÖØ-Þ]{3,}(?!\p{L})/u`, avec une liste blanche (ATP, APEX, CC, BY, chiffres romains `^[IVXLCDM]+$`). Aujourd'hui : 0 hors liste blanche.
4. **Anglicismes** : une liste noire dans `data` (e-mail → courriel si le propriétaire le veut ; email, mail, level, loot, skin, boost, raid ?), vérifiée sur les valeurs FR. Faux positifs : noms propres (Discord), termes choisis (APEX, tuto si gardé).
5. **Lexique** : un fichier `docs/identite/vocabulaire.json` (ou `data/src/lexicon`) qui donne, pour chaque mot du jeu, la forme permise et les variantes interdites par mode (mots simples / science). Un test parcourt les valeurs FR et refuse une variante interdite (par exemple « troupes » si le mot retenu est « cellules filles »). Il faut d'abord les décisions du propriétaire.
6. **Symboles dans les textes** : voir 1.6-2.

---

## 9. Fenêtres

### 9.1 Le composant unique

`ui/Dialog.tsx` se dit « le seul dialogue du jeu (règle F-12) ». Il pose le focus, le garde (Tab tourne), le rend à la fermeture, ferme par Échap et par le voile (un `<button class="dialog-backdrop">`), et relie le titre (`aria-labelledby`). `ui/SheetFrame.tsx` l'emploie pour les fiches qui montent du bas, et devient une page dans un onglet.

Emplois directs de `Dialog` : `CombatCard.tsx`, `LinkArrivalSheet.tsx`, `OnDemand.tsx`, `ReturnSummary.tsx`, `SanctionSheet.tsx`, `SessionLostSheet.tsx`, `SheetFrame.tsx`. Emplois de `SheetFrame` (20) : AdvancedSheet, AllianceSheet, ApexSheets, BattleSheet, CalendarSheet, ContestSheet, EventsSheet, GazetteSheet, HelpSheet, JournalSheet, LexiconSheet, MapView, MigrateSheet, MoveSheet, PreySheet, QuestSheet, RankingSheet, SeasonSheets, Stock, WorldView.

### 9.2 Fenêtres qui ne passent pas par lui

**6 fenêtres modales faites à la main.** Chacune pose `role="dialog"` et `aria-modal="true"` elle-même, **sans Échap, sans focus posé ni gardé, sans titre relié** (aucun `keydown`, `.focus()` ni `aria-labelledby` dans ces fichiers) :

1. `App.tsx:1066-1076` : la **fiche d'organite** (`OrganelleSheet`), la fenêtre la plus ouverte du jeu. Voile `<div className="veil veil-bottom" onClick={onClose}>`.
2. `ui/AccountSheet.tsx:115-120` : la fiche **Ma partie**. Voile `<div onClick>`.
3. `ui/ChestOverlay.tsx:86-90` : l'**ouverture du coffre**. Voile `<div className="veil chest-veil" onClick>`.
4. `ui/FeedsPanel.tsx:359-363` : les **attaques et espionnages** de l'alliance. Voile `<div onClick>`.
5. `ui/MutationChoice.tsx:90` : le **choix d'une mutation**. Voile `<div className="veil" role="dialog" aria-modal="true">`, sans fermeture (voulu), mais sans focus.
6. `ui/RivalsView.tsx:199-203` : la **fiche d'un rival** (`RivalSheet`), ouverte aussi depuis `WorldView.tsx:470`. Voile `<div onClick>`.

Les 5 voiles `<div onClick={onClose}>` (1, 2, 3, 4 et 6) et les 5 panneaux intérieurs `<div onClick={stopPropagation}>` devraient être refusés par la règle ESLint F-11 (« ce qui se clique est un `<button>` »). **Constat** : lancé sur les fichiers (`eslint packages/client/src/ui/AccountSheet.tsx`), ESLint ne signale rien ; le même contenu passé par l'entrée standard (`--stdin --stdin-filename` au même chemin) produit bien les 2 erreurs F-11. La configuration calculée (`--print-config`) contient pourtant la règle. Le contrôle F-11 ne mord donc pas en pratique sur ces fichiers. **À éclaircir**, probablement un problème de résolution de fichiers ou de cache de l'analyse TypeScript, et à vérifier en CI.

> Éclairci après coup (14/12) : ces écarts sont la dette comptée de `eslint-suppressions.json` (`no-restricted-syntax`, 2 par fichier). ESLint les tait sur disque parce que la dette les couvre ; par l'entrée standard, la dette ne s'applique pas. Ce n'est pas un angle mort.

**Fenêtres non modales, ou surfaces flottantes** (hors champ de F-12, à classer) :

- les notes avec une croix « × » dans `App.tsx` (`role="status"`, l. 855 et 943 ; croix l. 745, 764, 783, 831, 848, 881, 897, 966), et `LossNote.tsx` ;
- « À savoir » du tuto (`TutorialLayer.tsx`, couche `--layer-tuto` 70, devant les fiches) ;
- les panneaux des repères de gauche (`InfoRail.tsx`, « sans voile », avec un `keydown`) ;
- la bulle de nom (`NameBubble.tsx`, couche 70) ;
- `ScreenNotes.tsx`.

### 9.3 Empilements possibles

Rien ne garantit une seule fenêtre à la fois : chaque fenêtre dépend de son propre état.

- **Fiche d'organite + choix d'une mutation** : `selected !== null` (`App.tsx:981`) et `choosing` (`App.tsx:311`, qui exclut seulement `news.shown`) sont indépendants. Les deux voiles sont à la couche 10 (`.veil`, `app.css:448`) ; l'ordre du DOM décide.
- **Fiche d'organite ou fiche Ma partie + coffre** : le voile du coffre est à la couche 40 (`.chest-veil`, `app.css:2281`), au-dessus de tout voile de fiche ; `chestOverlay` (`App.tsx:769`) ne dépend pas de `selected` ni d'`accountOpen`.
- **Fiche Ma partie + fiche d'organite** : `accountOpen` (`App.tsx:492`) et `selected` sont indépendants.
- **Fiche + fenêtres du retour** : `ReturnWindows` (`App.tsx:1005`, CombatCard et ReturnSummary passent par `Dialog`) peuvent s'ouvrir sur une fiche d'organite ou un rival.
- **Trois alertes de `main.tsx`** : `LinkArrivalSheet` (l. 228), `SanctionSheet` (l. 238) et `SessionLostSheet` (l. 241) sont à la même couche (`--layer-top`, 100) ; le commentaire de la l. 237 l'admet (« même couche, l'ordre décide »). `OnDemand` (`.on-demand-veil`) est aussi à 100.
- **Tuto devant une fiche** : voulu (ADR 0068).
- `Dialog.tsx:62` prévoit lui-même « un dialogue ouvert dans un autre » : l'empilement est connu, mais pas réglé.

### 9.4 Contrôles automatiques proposés

1. **Un seul dialogue** : une règle ESLint `JSXAttribute[name.name='aria-modal']` et `JSXAttribute[name.name='role'][value.value=/^(alert)?dialog$/]` hors de `ui/Dialog.tsx`. Aujourd'hui : 6 (et 2 `role="alertdialog"` passés en propriété à `Dialog`, qui doivent rester permis : viser l'attribut posé sur un élément HTML, pas la propriété d'un composant). Aucun faux positif.
2. **Voile** : `className` contenant `\bveil\b` hors de `Dialog.tsx` et de `SheetFrame.tsx` (le voile y est passé par `veilClassName`). Aujourd'hui : 5 `<div className="veil…">` faits main.
3. **Réparer F-11** : comprendre pourquoi `<div onClick>` n'est pas signalé sur disque, puis ajouter un test de non-régression des règles (un fichier piège dans `scripts/regles/contournements.test.cjs`).
4. **Test du composant** (déjà « à construire » pour F-12) : focus posé, gardé, rendu, Échap.
5. **Une fenêtre à la fois** : une fonction testée `game/windows.ts` qui choisit la fenêtre visible par priorité (alerte de session > sanction > lien > retour > coffre > mutation > fiche), et dans le parcours Playwright, `document.querySelectorAll('[aria-modal="true"]').length <= 1` à chaque étape.

---

## Annexe : les contrôles existants et leurs angles morts

- `styles.cjs` (F-08, F-09) : couleurs et polices écrites en CSS, `!important`, taille des feuilles. Il ne voit ni `color-mix()`, ni les dégradés, ni les tailles de texte, espacements, rayons, bordures, ombres, durées ou couches.
- `code.cjs` (F-07) : textes entre balises. Il ne voit pas les couleurs du TS (30), ni les flèches et symboles seuls dans le JSX.
- `eslint.config.js` : interdit `color`, `background`, `font`, `margin`, `padding`, `gap`, `shadow`, `fill`, `stroke`, `lineHeight` et `border` dans un `style={…}` (efficace : aucune taille en ligne trouvée) ; F-11 (`<div onClick>`) ne mord pas sur disque (voir 9.2).
- `dette.json` ne contient, pour la charte visuelle, que 8 couleurs CSS, 2 `!important` et la taille d'`app.css` (2 595 lignes au-dessus du plafond).
