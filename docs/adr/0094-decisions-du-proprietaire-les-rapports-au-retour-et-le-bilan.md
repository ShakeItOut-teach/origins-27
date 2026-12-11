# ADR 0094 — Les décisions du propriétaire : les rapports de combat qui s'ouvrent, et le bilan du retour

Date : 2026-12-11 · État : acceptée (demande du propriétaire du 11/12/2026)

## Contexte

Jusqu'ici, un rapport de combat ne s'ouvrait jamais de lui-même : on le lisait dans Rivaux ·
Rapports, signalé par une pastille. Au retour, une fenêtre « Pendant votre absence » racontait les
gains, jamais les pertes ni les cellules, et seulement après 5 minutes d'absence. Une attaque d'un
autre joueur humain, jouée par le serveur pendant l'absence, y manquait : le serveur avançait la
partie du défenseur jusqu'à l'heure du combat, et le résumé partait de là. Connecté, le joueur ne
voyait cette attaque qu'en rechargeant la page.

Le propriétaire a écrit, mot pour mot :

> « En cas d'attaque lors de l'absence, même en cas de présence. Le rapport s'affiche dès lors
> qu'on se connecte ou qu'il est arrivé (attaque reçu ou émise)
> A la fin une petite pop up annonce l'état de ses troupes et les ressources gagnées perdues
> durant la période d'absence. »

Huit questions lui ont été posées, chacune avec ses choix ; il a répondu :
« 1B 2A 3A 4B 5A 6A 7B 8A ». Les choix retenus, tels qu'ils lui ont été écrits :

1. B : une carte courte (issue, pertes, butin) avec un bouton « Voir le détail » ;
2. A : plusieurs combats s'ouvrent un par un, du plus ancien au plus récent, avec « Suivant » ;
3. A : seuls les combats s'ouvrent ainsi (attaque reçue, raid envoyé, contre un rival simulé ou
   un joueur) ;
4. B : pendant qu'on joue, la carte s'ouvre dès que rien d'autre n'est ouvert (fiche, tuto) ;
   sinon elle attend ;
5. A : le bilan donne les troupes par sorte (à la maison, en route, perdues au combat, mortes de
   faim) ; pour les ressources, par ressource, le gagné, le perdu et le net ;
6. A : ce bilan remplace « Pendant votre absence », une seule fenêtre, à la fin, après les
   cartes ;
7. B : il s'affiche à chaque retour où il s'est passé quelque chose, quelle que soit la durée ;
8. A : un rapport vu sur un appareil ne se rouvre pas sur un autre : le « vu » est retenu sur le
   compte.

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui : les questions et leurs choix ont été écrits pour lui. Les captures sont dans
`capture\rapports-retour\` (hors du dépôt).

## Décision

1. **Le cliché de présence** (`core/src/types/state.ts`, `Presence` ; `stampPresence`). La partie
   retient l'instant où le joueur lui-même a été vu pour la dernière fois, avec ses ressources,
   ses organites et son palier. Le serveur le pose à chaque ordre et à chaque visite (`/etat`),
   jamais quand il joue un combat de la file pour un autre joueur (`war.ts`). Le client fait une
   visite quand la page devient cachée (le joueur part) et quand elle revient (le joueur rentre),
   même sans rechargement. Sauvegarde en version 21 (règle B-20).
2. **Le bilan du retour** (`core/src/absence.ts`, `summarizeAbsence`) part de ce cliché. Il
   compte, depuis lui, les rapports du journal et la différence des deux états :
   - pour chaque ressource, le gagné et le perdu. Le butin (raids, chasses, récoltes, Léviathan,
     renforts) est gagné ; le pillage (attaques subies, frappe du Léviathan) est perdu ; le reste
     de la différence (la production, moins l'entretien et les chantiers) va du côté gagné s'il
     est positif, perdu sinon. Gagné moins perdu égale la différence exacte ;
   - les cellules par sorte : à la maison, en route (parties chasser, attaquer, défendre un
     allié), tombées au combat (lues dans le détail des combats) ; à part, les mortes de faim et
     les pertes sans détail par sorte (chasses, renforts, Léviathan) ;
   - les chantiers finis, les paliers atteints, les récoltes rentrées, les combats.

   Il se raconte s'il s'est passé quelque chose (`worthTelling`) : un combat (attaque reçue,
   raid, renforts engagés), une cellule perdue ou morte de faim, un chantier fini, un palier,
   une récolte rentrée. La production seule ne suffit pas. Plus aucune durée minimale.
   Les appels que le jeu fait seul, toutes les 15 secondes, pour suivre un combat en attente
   (renforts chez un allié, duel) ne racontent pas de bilan : le joueur est là. Ils reprennent
   l'état, et la carte d'un combat arrivé s'ouvre.

3. **Un rapport vu ne revient pas sur un autre appareil.** Le bilan rendu par le serveur part du
   cliché, puis le cliché est reposé. La carte d'un combat ne s'ouvre que pour un rapport daté
   d'après le cliché que le serveur a rendu ; ce qui est plus ancien, le joueur l'a vu ailleurs.
   La pastille de Rapports reste retenue par appareil, mais une carte montrée marque aussi son
   rapport comme lu pour la pastille.
4. **La carte de combat** (`ui/CombatCard.tsx`, file dans `game/combatQueue.ts`). Pour chaque
   rapport de raid ou de défense neuf, du plus ancien au plus récent : l'issue et qui était en
   face, les cellules perdues, le butin pris ou ce qui a été pillé, et « Voir le détail », qui
   ouvre la fiche du combat. « Suivant » mène à la carte suivante, ou au bilan s'il vient
   ensuite ; sinon « Fermer ». Elle ne s'ouvre que lorsqu'aucune fiche, fenêtre ou voile n'est
   ouvert et qu'aucun tuto n'est en cours ; sinon elle attend. La file se lit dans le journal de
   la partie, si bien qu'un combat contre un humain, arrivé par le serveur sans événement,
   s'ouvre aussi.
5. **Le bilan** (`ui/ReturnSummary.tsx`) remplace « Pendant votre absence ». Il vient après la
   dernière carte, avec un seul bouton, « Continuer ». Il ne montre que ce qui est débloqué
   (règle F-03). Chaque ressource débloquée a sa ligne, même à zéro ; les cellules, les pertes,
   les chantiers, les paliers, les récoltes et les combats (renforts engagés compris) ne
   paraissent que s'ils ne sont pas nuls. Tant qu'une carte ou le bilan est ouvert, les tutos,
   le choix d'une mutation et « Aller plus loin » attendent, comme avant.
6. **Les notes d'avant sont retirées** : la note d'attaque reçue et la note d'un raid rentré
   faisaient double emploi avec la carte. Les accélérateurs gagnés sur un ennemi nouveau se
   lisent sur la carte. La planche rouge, le son et l'alerte « attaque en route » restent.
7. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : une carte
   de combat montrée (`combatCard`), « Voir le détail » touché (`combatDetail`), le bilan montré
   (`returnSummary`), règle C-17.

## Ce que cela change dans les décisions d'avant

- **Palier 5** (`docs/specs/2026-11-24-palier-5-les-rivaux-design.md`) : l'attaqué n'est plus
  prévenu par une note, mais par la carte du combat, et le bilan du retour remplace le résumé
  « Pendant votre absence ».
- **ADR 0062** : la pastille de Rapports reste ; une carte montrée la fait baisser.

## Conséquences

- Un site resté sur l'ancienne version qui reçoit une partie en version 21 propose de recharger
  (R-06), comme aux versions d'avant ; un retour en arrière du serveur ne relirait pas ces
  parties.
- Le journal garde 40 rapports, dont 15 récoltes : après une très longue absence chargée, ce qui
  en est sorti retombe dans le reste de la différence, du côté gagné ou perdu.
- Une famine fusionnée avec un rapport daté d'avant le cliché peut manquer au bilan.
- Les pertes d'un raid joué mais pas encore rentré ne paraissent qu'à son retour, avec son
  rapport ; ses survivantes sont comptées en route.
- Une chasse gagnée sans perte ne suffit pas à ouvrir le bilan.
- Si la page est fermée sans passer par « cachée » (téléphone éteint d'un coup), le cliché reste
  celui du dernier ordre : le bilan suivant couvre aussi la fin de la partie jouée.
- Chaque fois que la page se cache puis revient, le jeu fait deux visites au serveur (une au
  départ, une au retour), sans durée minimale. La limite de 120 requêtes par minute borne un
  joueur seul ; à grande échelle, ce trafic de visites grandit avec le nombre de joueurs.
- Si le serveur ne répond pas à la première visite (hors ligne, panne), aucune carte ne
  s'ouvre et le reste du jeu n'attend pas.
