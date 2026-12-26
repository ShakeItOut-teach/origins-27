# ADR 0089 — Les décisions du propriétaire : des icônes gravées, sans texte

Date : 2026-12-10 · État : acceptée (demande du propriétaire du 10/12/2026) · changée en partie par
l'ADR 0128 (points 4 et 5 : les repères ne sont plus « de gauche » mais dans la barre du haut ; les
rubriques n'ont plus de colonne à laisser à côté d'elles)

Changé en partie par l'ADR 0137 (19/12/2026) : la pastille du bouton d'aide (la bouée) ne compte
plus que les tutos pas encore faits que l'aide n'a pas encore montrés.

Remplacé en partie par l'ADR 0138 (19/12/2026) : les icônes des onglets, de l'en-tête et des
repères sont au trait, plus gravées (points 1 et 2), et le nom des onglets est écrit sous leur
icône (point 3).

Changé en partie par l'ADR 0098 (13/12/2026) : au point 1, la langue et les mots du jeu ne sont
plus des boutons du haut mais des entrées de « Ma partie ».

## Contexte

Le propriétaire, le 10/12/2026, en montrant un autre jeu pour téléphone : « On a un gros travail
d'harmonisation des icônes. On va essayer de supprimer les textes dans nos icônes. Mais pour cela
il faut que ce que l'on voit soit beaucoup plus explicites. Ce qui va généraliser la taille de nos
boutons à cliquer ». Puis : « J'aimerais que tu rajoutes un peu de travail aux icônes. Qu'ils ne
se retrouvent pas être de simples icônes mais qu'ils respectent la charte atlas ». Après avoir vu
la maquette et la planche des icônes gravées : « Oui, fais les 38 ».

Ce qui n'est pas entre guillemets n'est pas de lui. L'autre jeu n'a servi que d'exemple de
taille et de lisibilité : rien de son dessin n'est repris.

## Décision

1. **Les 38 boutons à icône sont gravés** selon la charte (§ 7) : les 7 onglets, les 24 rubriques,
   les 4 boutons du haut (ma partie, l'aide, les mots du jeu, la langue) et les 3 repères de
   gauche (alertes, tuto, événements). S'y ajoutent deux icônes qui ne sont pas des boutons à
   part : le soleil du jour, à côté de son nombre, et l'océan, qui remplace la goutte dans sa
   rubrique quand la carte du monde s'ouvre. 40 dessins en tout. Chaque icône dit **le rôle** du
   bouton.
2. **La gravure est calculée par le code, jamais retouchée à la main** (charte, § 7 et § 11).
   Une icône est décrite par des formes simples sur une grille de 48 points
   (`game/glyphsTabs.ts`, `game/glyphsScreen.ts`, `game/glyphsRubricsA.ts`, `game/glyphsRubricsB.ts`) ;
   `game/engrave.ts` en tire l'ombre, le lavis, les hachures (plus serrées vers le bas, croisées
   au plus sombre) et le pointillé (plus serré vers le bord), sans hasard ; `ui/Glyph.tsx` les
   dessine. Les lavis prennent les quatre couleurs de la charte (§ 3) ou le brun de l'encre
   pâle ; sur la planche noire d'un bouton ouvert, on inverse : trait couleur d'os, lavis des
   couleurs de la planche et du brun de l’encre pâle. Une icône est petite : la charte (§ 7) donne son échelle à elle.
3. **Plus de texte dans ces boutons au téléphone.** « EN », « Aa », « ? », « Jour » et les noms
   des onglets et des rubriques disparaissent. Sur un écran large, la colonne des onglets garde
   le nom écrit à côté de l'icône : elle en a la place.
4. **Le nom n'est jamais perdu** (règle F-11) :
   - les lecteurs d'écran le disent toujours, par l'étiquette du bouton (et le nombre de ce qui
     attend) ;
   - un **appui long** (0,45 s) le montre dans une bulle au-dessus du bouton (dessous pour les
     boutons du haut), sans l'ouvrir : onglets, rubriques, boutons du haut et repères de gauche ;
   - les nombres restent écrits : le jour (« 7 / 27 »), les pastilles.
5. **Des boutons plus grands** : icônes de 42 points dans les onglets, 38 dans les rubriques et
   les repères, 40 en haut, sur une case de papier au filet double, comme tout ce qui se touche.
   Une rubrique ne descend jamais sous 44 px (règle F-10) : six tiennent sur une ligne à côté de
   la colonne des repères.
6. **On mesure** (règle C-17 ; sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») :
   `glyphName` compte chaque nom lu par un appui long. S'il monte, une icône se comprend mal.

## Ce que cela coûte

- Un joueur qui ne devine pas une icône doit garder le doigt dessus. La mesure `glyphName` dira
  lesquelles redessiner.
- Les icônes sont dessinées par le navigateur à chaque affichage, une fois calculées : le
  premier chargement reste sous son plafond (294 Ko de code sur 375, 18,8 Ko de styles sur 20).
- Le mot « Jour » et les noms restent dans les textes du jeu (FR et EN) : ils servent aux
  lecteurs d'écran et à la bulle. Seuls « ? » (`help.sign`) et « Rang » (`tab.ranking.short`),
  qui ne servaient qu'à l'écran, sont retirés.
