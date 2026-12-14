# ADR 0100 — Les décisions du propriétaire : une charte stricte, vérifiée par la machine

Date : 2026-12-14 · État : demande du propriétaire du 13/12/2026 ; sept questions des planches
attendent sa réponse

## Contexte

Le 13/12/2026, le propriétaire a écrit, mot pour mot :

> « J'aimerais que tu lances une session dans claude design pour qu'il check notre jeu. Il y a
> encore beaucoup d'endroits où le design des icones n'est pas respecté. Il faut une charte
> graphique qui, malgré les compactages, reste et soit utilisés. Boutons, fonctionnement, clics,
> son, ambiance, écritures, polices, tailles. Bref Tout ce qui traite des graphismes, il me faut
> des règles strictes et bonnes pour notre jeu. »

Le 14/12, à la question de savoir si une session vérifie le jeu, écrit la charte dans le dépôt
avec des contrôles automatiques et montre les planches en pages de design dans Claude (question
de notre part, pas de lui), il a répondu : « oui ». Ce qui n'est pas entre guillemets n'est pas
de lui.

La vérification (`docs/audits/2026-12-14-audit-charte.md`) a trouvé une charte ni complète, ni
appliquée, ni contrôlée : six ou sept façons de dessiner une icône, la moitié des tailles de
texte hors de l'échelle, aucun bouton commun, vingt événements muets sans que ce soit choisi,
et presque aucun écart refusé par `pnpm check`.

## Décision

1. **Des règles numérotées.** `docs/identite/charte.md` reçoit une partie 13, les règles G-01 à
   G-59. Chacune dit « toujours » ou « jamais », et dit qui la vérifie : la machine
   (`pnpm check` échoue) ou le gardien (il refuse en citant le numéro). En cas de doute, la règle
   numérotée tranche ; les parties 1 à 12 l'expliquent.
2. **Le cahier F les rend obligatoires.** La règle F-14 de `docs/regles/interface.md` renvoie aux
   règles numérotées et dit quels contrôles les tiennent. Le `CLAUDE.md` du dépôt dit que toute
   session qui touche à l'interface lit la charte avant d'écrire, pour que la charte tienne
   « malgré les compactages ».
3. **Un contrôle arrive avec sa correction, sans dette nouvelle.** Le registre de la dette ne
   peut que baisser (C-02). Chaque lot de corrections (textes, icônes, boutons, typographie,
   couleurs, mouvement, son, fenêtres) ajoute le contrôle de ses règles et corrige dans la même
   branche tous les écarts qu'il trouve.
4. **Premier lot : la voix des textes.** Un test de `data` (`packages/data/src/charte.test.ts`)
   refuse, dans tous les textes français et anglais (mots simples, science, retour d'un lien) :
   le point d'exclamation (G-32), le pluriel entre parenthèses (G-35), le tutoiement (G-31), les
   capitales écrites pour crier hors des sigles (G-33) et le texte abîmé par un double encodage.
   Un test du client (`packages/client/src/theme/charte.test.ts`) refuse ce texte abîmé dans le
   code. Les quatre « ! » du jeu, « Il manque 2 gène(s) » et le panneau des statistiques abîmé
   sont corrigés : la phrase des gènes manquants est écrite pour le nombre (`geneMissingText`,
   `game/centrosome.ts`), et les signes du panneau (« – », la note, les séparateurs) viennent de
   `@o27/data` (`game/stats-text.ts`). Les deux tests prouvent aussi qu'ils attrapent des exemples
   connus.
5. **Les questions ouvertes.** Sept questions, marquées ⏳ sur six règles (G-01 porte les questions 1
   et 2 ; G-03 la 4 ; G-04 la 3 ; G-22 la 5 ; G-49 la 6 ; G-34 la 7), attendent la réponse du
   propriétaire aux planches (https://claude.ai/artifact/SdFpi16pdg7pCHPnzEcAgT). D'ici là,
   l'option conseillée s'applique au code neuf ; sa réponse sera écrite ici, avec ses mots.

## Conséquences

- Un écart à une règle « Machine » fait échouer `pnpm check` dès que son lot est passé ; un écart à
  une règle « Gardien » est refusé en revue, avec son numéro.
- La barrière change : `docs/regles` (règle F-14) ; aucun fichier de `scripts/regles` n'est
  touché par ce premier lot.
- L'artefact « Design System » « Origins 27 — Atlas » est en retard sur la charte : il sera
  corrigé, le fichier du dépôt fait foi.
