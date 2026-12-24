# ADR 0176 — Trois tutos finissent sans carte : Ouvrir un coffre, Lire un rapport, Espionner

Date : 2026-12-24 · État : acceptée (demandes du propriétaire du 24/12/2026) ; ce qui est marqué
« Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie, pour ces trois tutos, l'ADR 0068 (la carte « À savoir »), l'ADR 0070 (point 5 :
où se voit la récompense) et l'ADR 0082 (« J'ai déjà joué » : où se voient les récompenses gardées). Pour tous les autres, rien ne change.

## Contexte

À la fin d'un tuto, une carte se pose en bas de l'écran : « Fait · À savoir », une ou deux phrases, la
récompense, un bouton « Compris ». Le 24/12/2026, le propriétaire a envoyé des captures de son
téléphone (dossier `capture\sans-a-savoir\`, hors du dépôt). Ses mots, dans l'ordre :

1. Sur la carte d'« Ouvrir un coffre », qui couvre les quêtes du jour
   (`telephone-du-proprietaire.jpg`) :

   > « Retire "fait à savoir" il n'apporte rien.
   > A la limite une page résumant les gains du coffres »

2. Sur celle de « Lire un rapport » (`telephone-tuto-rapports.jpg`) :

   > « Supprime celle ci »

3. Puis il précise :

   > « Je parle de celle ci en particuliers d'autres peuvent rester »

4. Sur celle d'« Espionner » (`telephone-tuto-espionner.jpg`) :

   > « Retire celle ci et dans la description du bâtiment dit juste : améliore la qualité des
   > espionnages. »

Lecture retenue (de Claude) : la carte disparaît pour les trois tutos qu'il a montrés, et pour eux
seulement. La page qui résume les gains d'un coffre n'est pas dans ce changement : il choisira
d'abord sur des dessins.

## Décision

1. **Une liste dit quels tutos finissent sans carte** : `CARDLESS_TUTORIALS`
   (`packages/data/src/tutorials.ts`), aujourd'hui `Chest`, `Report` et `Spy`. En retirer une autre
   demande d'y ajouter un nom, rien de plus.
2. **Leur récompense reste donnée, et se voit** (Lecture de Claude). Elle s'envole vers les compteurs
   comme tout ce qui se gagne d'un coup (`ui/GainFlights.tsx`). Avec « moins d'animations »,
   les compteurs montent sans envol. Un lecteur d'écran l'entend (F-11), dans une zone vocale née
   vide (ADR 0164) : « Espionner, récompense : +40 ATP et +20 Lipides ».
3. **Rien ne se perd sous une fenêtre** (Lecture de Claude). Le tuto fini inscrit sa récompense parmi
   celles qui sont dues, sur l'appareil (`owed`, la liste de « J'ai déjà joué », ADR 0082). Elle est
   demandée quand l'écran est libre depuis une seconde (`TUTORIAL_BREATH_MS`,
   `game/tutorialQuiet.ts`). Fenêtre ouverte, page rechargée, jeu fermé : elle attend. Le moteur en
   refuse toujours une deuxième (ADR 0070, point 2).
4. **Le tuto suivant garde sa minute** (`TUTORIAL_GAP_MS`), et la récompense la fait repartir. Le premier
   tuto d'un chapitre neuf, qui part sans attendre, laisse d'abord passer la récompense et une
   seconde : la carte ne fait plus cette pause.
5. **Leur explication reste dans l'aide** (Lecture de Claude). Fait, le nom de ces tutos s'y déplie et
   montre leur texte (`tuto.*.know`), comme une question fréquente. Les autres se relisent, comme
   avant, sur la carte d'un tuto rejoué. La page d'aide se charge maintenant à son ouverture (F-15).
6. **La description des Récepteurs** (`organelle.receptor.role`) devient sa phrase, avec une
   majuscule : « Améliore la qualité des espionnages. » En anglais : « Improves the quality of your
   spying. »
   Le même jour, le propriétaire a accepté (« oui au reste ») six autres descriptions, mot pour mot :

   | Organite   | Français                                         | Anglais                                                 |
   | ---------- | ------------------------------------------------ | ------------------------------------------------------- |
   | Noyau      | « Fixe le niveau maximum des autres bâtiments. » | « Sets the highest level of the other organelles. »     |
   | Plasmide   | « Ouvre vos gènes et vos évolutions. »           | « Opens your genes and your evolutions. »               |
   | Réticulum  | « Ouvre la recherche militaire. »                | « Opens military research. »                            |
   | Symbiosome | « Abrite vos héros et renforce vos attaques. »   | « Houses your heroes and makes your attacks stronger. » |
   | Jonctions  | « Renforce l’aide de vos alliés. »               | « Makes your allies’ help stronger. »                   |
   | Centrosome | « Fait naître vos cellules filles. »             | « Grows your daughter cells. »                          |

   Chacune est la même avec les vrais mots et les mots simples. Elles disent l’essentiel, pas tout : la
   réserve monte un niveau plus haut que le Noyau, la première ligne de gènes se choisit sans
   Plasmide, et le Symbiosome comme les Jonctions renforcent à partir de leur niveau 2.

7. **Les mesures** (C-17). `knowQuick`, `knowCalm` et `knowLong` comptent toujours la lecture des cartes
   qui restent ; ces trois tutos n'y entrent plus. `tutoReward` compte leurs récompenses comme
   avant. Un geste neuf, `tutoReread`, compte une explication dépliée dans l'aide.

## Le texte des coffres de quête

« Ouvrir un coffre » disait : « Les coffres attendent dans la Vacuole. » C'était incomplet. Une tâche
du jour prise donne ses ressources tout de suite, et un coffre de héros, qui s'ouvre dans le
Symbiosome (`openChest`, `packages/core/src/quests.ts`). Un défi pris ne donne que ses ressources
(ADR 0135). Un coffre gagné et pas pris à minuit attend au Stock, dans la Vacuole (`renewQuests`).
Le texte dit maintenant :

> « Chaque jour, de nouvelles quêtes. Leurs coffres de héros attendent dans le Symbiosome ; un
> coffre oublié à minuit, dans la Vacuole. »

L'explication d'« Espionner », qui se lit maintenant dans l'aide, avait une faute d'accord. Elle dit :
« Plus vos Récepteurs sont hauts, plus le rapport est précis. »

## Conséquences

- Un joueur ne lit plus d'office que ses Récepteurs plus hauts précisent les rapports : la fiche des
  Récepteurs le dit, en une phrase.
- Pas de note dans « Nouveautés » : le joueur n'a rien à apprendre.
- `docs/regles/dette.json` baisse : douze commentaires devenus faux sont retirés, et quatre autres
  avec des fonctions qui changent de fichier (C-04). Aucune règle ne change.
- Écart à C-13. Le commit `b1b2db12` mêle un remaniement à un changement de
  comportement : il sort de `HelpSheet.tsx`, sans les changer, le bouton d'une question (aujourd'hui
  `HelpFold`) et la ligne d'un tuto (`HelpTutorialRow`), avec la fin sans carte. Il était déjà
  poussé : l'historique n'est pas réécrit. Question posée au propriétaire le 24/12/2026, mot pour
  mot : « Il reste un seul défaut ouvert, qui dépend de vous : acceptez-vous que cette branche
  contienne aussi un petit rangement de code, malgré notre règle « une seule idée par paquet » ? »,
  puis « Votre accord pour que ce petit rangement de code reste dans la même branche. Je conseille
  oui. » Sa réponse, mot pour mot : « Okay ». **L'accord vaut pour cette branche seulement** ; la
  règle ne change pas.

## Ce qu'on vérifie

- `game/tutorialQuiet.test.ts` : chaque tuto de la liste finit sans carte, chaque autre garde la
  sienne ; la récompense attend un souffle et la fermeture d'une fenêtre, ne vient qu'une fois, et
  passe avant le tuto suivant.
- `game/useTutorial.test.ts` : le même enchaînement par le vrai hook et le vrai moteur, après un
  rechargement.
- `ui/Voice.test.ts` : la voix. `ui/HelpSheet.test.ts` : l'explication dans l'aide, ses
  icônes, et sa panne au chargement.
- `packages/data/src/buildings.test.ts` : la phrase des Récepteurs.
