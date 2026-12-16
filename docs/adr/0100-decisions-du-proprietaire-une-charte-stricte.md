# ADR 0100 — Les décisions du propriétaire : une charte stricte, vérifiée par la machine

Date : 2026-12-14 · État : demande du propriétaire du 13/12/2026 ; six questions sur sept
tranchées le 14/12, la question 5 attend sa réponse (l'ADR 0131 fait jouer `refuse` au seul
toucher d'une cellule fille sous cadenas, à la demande du propriétaire ; un ordre refusé reste
sans réponse)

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
6. **Ses réponses, le 14/12.** Le propriétaire a écrit, mot pour mot :

   > « 1A 2A 3A 4A 7A(garde ces mots que quand je t'écris, jamais apparents sur le jeu, que tu
   > comprennes) 6A »

   Soit, d'après les planches (les intitulés sont de nous, pas de lui) :
   - **1A** : les petites icônes (20 et 24 px) ont la même gravure que les grandes (G-01) ;
   - **2A** : les médaillons des organites sont gravés comme les onglets, en couleur d'os (G-01) ;
   - **3A** : chaque évolution de l'arbre a son propre dessin (G-04) ;
   - **4A** : les flèches, croix et coches sont des icônes gravées, plus des signes (G-03) ;
   - **6A** : les listes sont des lignes séparées par un filet, plus des boîtes (G-49) ;
   - **7A** : un seul mot par chose dans le jeu (G-34). Notre lecture de sa parenthèse : les mots
     retirés (troupes, armée, rang, palier, voisin, raid, expédition, sortie, e-mail) ne paraissent
     jamais dans le jeu, mais il peut continuer à les employer en nous écrivant, et nous devons
     les comprendre.

   La question 5 (un son pour un ordre refusé) reste ouverte. Le 15/12, le propriétaire a demandé
   « un son bloqué » pour une cellule fille sous cadenas touchée : l'ADR 0131 lui donne `refuse`,
   pour ce seul cas.

7. **Deux demandes du même message.** Il a ajouté, mot pour mot :

   > « Il manque le contour de notre écran qui devient rouge lorsqu'on est attaqué.
   > La vision sur le temps avant l'attaque où que l'on soit dans les écrans, avec une charte
   > graphique pour cela (toujours au meme endroit, si on clic dessus on voit qui attaque et ou en
   > est la troupe sur la map) »

   Aujourd'hui, le double filet de garance (ADR 0064) ne paraît que dans les dernières minutes
   avant une attaque et juste après un coup reçu ; le compte à rebours est rangé dans le repère
   « Alertes » et ne s'ouvre sur rien. Ces deux demandes passent par une planche, puis par un
   lot qui écrit leurs règles dans la charte.

8. **Les textes des coulisses, et des notes de mise à jour.** Le même jour, il a écrit, mot pour
   mot :

   > « Je n'aime pas que tu ajoutes à la fin des planches graphiques une texte d'explication que
   > j'ai donné moi. Tu verbalises tout ce que tu as fait avec mes mots dans les planches, comme
   > pour celle de fin avec : "Plus rien ne bouge : votre espèce ..." Faisons des patchs notes
   > qui donnent des traces écrites de ce qui arrive, il y a déjà le planning avec les
   > échéanciers, pas besoin de l'expliquer ok ? Et c'est un peu partout, en bas des pages ya
   > quelque chose qui énoncait ma règle, voit pour corriger cela au mieux. Essaie de voir quand
   > c'est des mots essentiels à la compréhension du jeu et quand c'est plutot ce que tu as
   > utilisé pour créer la page et qui ne sert pas à l'utilisateur du jeu »

   Notre lecture (de nous, pas de lui) : une phrase du jeu qui reprend une règle de conception,
   une décision ou une promesse de l'équipe, ou qui annonce ce qui viendra, est retirée ou
   réécrite ; une règle dont le joueur a besoin pour décider reste. Ce qui arrive dans le jeu
   s'écrit dans des notes de mise à jour datées. Un inventaire (hors dépôt,
   `reports/2026-12-14-textes-coulisses.md`) trie les phrases ; un lot les corrige.

## Conséquences

- Un écart à une règle « Machine » fait échouer `pnpm check` dès que son lot est passé ; un écart à
  une règle « Gardien » est refusé en revue, avec son numéro.
- La barrière change : `docs/regles` (règle F-14) ; aucun fichier de `scripts/regles` n'est
  touché par ce premier lot.
- L'artefact « Design System » « Origins 27 — Atlas » est en retard sur la charte : il sera
  corrigé, le fichier du dépôt fait foi.
