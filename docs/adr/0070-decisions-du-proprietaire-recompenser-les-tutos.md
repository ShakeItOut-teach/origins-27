# ADR 0070 — Les décisions du propriétaire : récompenser les tutos

Date : 2026-12-07 · État : acceptée (demande du propriétaire du 07/12/2026). Complète
l'ADR 0068 (des tutos plutôt que des fenêtres).

Changé en partie par l'ADR 0176 (24/12/2026) : au point 5, où se voit la récompense, pour trois
tutos seulement.

Remplacé en partie par l'ADR 0241 (28/12/2026) : au point 1, le cadeau du tuto « Attaquer » vient avec la
première attaque contre un rival, que le tuto soit suivi ou non.

## Contexte

Les tutos (ADR 0068, `docs/specs/2026-12-06-tutos-design.md`) apprennent une mécanique à la
fois : un objectif, le geste à faire, puis « À savoir ». Ils ne rapportaient rien. Pendant la
construction de la page Aide (TU-04), le propriétaire a écrit : « doonons de faibles
récompenses d'avoir effectué les tutos ». À « Je mets TU-04 en ligne, puis je fais les
récompenses des tutos ? », il a répondu « Oui, les deux ».

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui : ce sont nos choix pour tenir « faibles ».

## Décision

1. **Un tuto fini pour la première fois rapporte un petit cadeau**, une seule fois par tuto et
   par saison. L'appareil ne le demande pas pour un tuto passé, ni pour un tuto rejoué depuis
   le « ? ». Le serveur, lui, ne sait pas si le tuto a été fait (voir « Risque accepté »).
2. **Le cadeau est un ordre du jeu**, `claimTutorial`, vérifié par le moteur et le serveur
   comme les autres (règle B-02). L'état du joueur retient les tutos déjà récompensés
   (`tutorialRewards`). Un deuxième envoi est refusé (`alreadyClaimed`). Un tuto d'un chapitre
   pas encore ouvert est refusé aussi (`locked`). Le moteur fixe le montant ; l'appareil ne
   décide que du moment où il demande.
3. **« Faibles » :**
   - à partir du chapitre des quêtes du jour, un tuto rapporte un demi-coffre de quête normal,
     sans son énergie (`TUTORIAL_REWARD`, calculé depuis `BALANCE.chests.normal`). Aucun
     chiffre nouveau : si l'on règle les coffres, les tutos suivent ;
   - avant ce chapitre, la récompense est divisée par deux (`TUTORIAL_REWARD_STEP`) pour
     chaque chapitre qui manque. Le premier tuto rapporte ainsi quelques ATP, pas de quoi
     sauter une étape ;
   - le chapitre de référence est lu dans la table de déblocage
     (`TUTORIAL_REWARD_FULL_AT`, l'élément « quêtes du jour »), jamais recopié (règle F-03).
4. **Rien d'une ressource encore cachée.** Une ressource n'est donnée qu'à partir du chapitre
   où son compteur s'ouvre (`TUTORIAL_REWARD_COUNTERS`). Finir « Récolter » ne fait pas
   apparaître de lipides.
5. **On le voit sur « À savoir »** : une ligne « Récompense », avec l'icône et le nombre de
   chaque ressource reçue. Pas de fenêtre de plus. Trois tutos finissent sans carte depuis
   l'ADR 0176 : leur récompense s'envole vers les compteurs.
6. **On le mesure** (règle C-17) : le geste `tutoReward` compte chaque récompense reçue.
7. **Pas de rattrapage.** Les tutos finis avant cette mise en ligne ne sont pas récompensés
   après coup : l'appareil ne retient une récompense qu'au moment où un tuto se termine.

## Risque accepté

La mémoire des tutos (fini, passé, rejoué) est sur l'appareil ; le serveur ne la voit pas. Il
vérifie seulement que le chapitre est atteint et que la récompense n'a pas déjà été donnée. Un
appareil modifié peut donc réclamer d'un coup toutes les récompenses des chapitres atteints,
sans faire les tutos. Le gain est borné : au plus ce que gagne un joueur honnête qui fait tous
les tutos de la saison (1 297 ATP, 645 lipides, 93 protéines, voir plus bas), une seule fois.
Faire suivre chaque étape de chaque tuto par le serveur coûterait bien plus que ce cadeau ne
vaut. On l'accepte ; si la triche se voit dans les mesures (`tutoReward` en rafale), on
reviendra sur ce choix par un nouvel ADR.

## Conséquences

- La sauvegarde garde la liste des tutos récompensés : l'état passe en version 14 (règle
  B-20), avec son exemple figé `SAVE_V14`. Les versions 1 à 13 se relisent sans liste. Un
  moteur plus ancien refuse une partie en version 14 et propose de recharger le site (R-06) :
  il ne peut pas la réécrire en oubliant les tutos déjà récompensés. Une partie qui n'en a reçu
  aucun n'écrit pas la liste.
- Sur une saison entière, les 37 tutos rapportent au plus 1 297 ATP, 645 lipides et
  93 protéines. C'est autant qu'environ seize coffres de quête normaux, soit un peu plus de
  cinq jours de quêtes. Le détail est dans `docs/equilibrage/journal.md`.
- Les robots joueurs ne font pas de tutos : leurs mesures ne changent pas.
- Un tuto ajouté plus tard est récompensé sans rien écrire de plus.
