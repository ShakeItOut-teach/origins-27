# ADR 0269 — Le retour du téléphone recule d'un pas dans le jeu

Date : 2026-12-29 · État : acceptée pour les quatre points du comportement (propriétaire, 29/12/2026) ; ce qui est marqué « choix de Claude, à confirmer » reste à confirmer.
Branche `retour-du-telephone`, partie de `prochaine-version` (`d13dd335`).

Change en partie l'ADR 0229 (point 10) : la touche retour n'est plus réservée à l'écriture du nom, et une page rechargée garde ses entrées pour les réemployer. Complète la règle F-12.

## Contexte

Le propriétaire, le 29/12/2026, sur Android, mot pour mot :

> « J'ai aussi une règle à faire appliquer. J'aimerais que le retour en arrière sur le téléphone (glisser de la droite du téléphone vers le centre avec notre doigt) fasse un retour en arrière dans notre jeu et non pas nous fasse sortir du jeu comme actuellement. »

Le jeu tient dans une seule page : pour le navigateur, reculer, c'était en sortir. Seule l'écriture du nom retenait ce geste (ADR 0229).

## Décision du propriétaire

Ce qui lui a été présenté le 29/12/2026 :

> « 1. Une fenêtre, une fiche ou un « ? » est ouvert : il se ferme. Dans une confirmation, le geste vaut « Annuler », jamais « Oui ». 2. Une page à l'intérieur d'un onglet : on revient à la page d'avant. 3. Un autre onglet (Carte, Évoluer, Récits, Saison) : on revient à la Cellule. 4. Sur la Cellule, rien d'ouvert : le jeu ne se ferme pas. Une petite phrase dit qu'un second geste quitte le jeu. »

Sa réponse :

> « 1 il ferme et jamais oui je suis d'accord / 2 oui / 3 oui / 4 oui »

## Comment c'est fait

1. **Un seul endroit, `game/backKey.ts`.** Ce qui s'ouvre s'y inscrit avec sa façon de se fermer ; le retour appelle la dernière inscrite. Toute fenêtre faite avec `Dialog` y est inscrite par `holdDialog`, à côté d'Échap et avec la
   même fermeture : une fiche nouvelle est couverte sans que son auteur y pense. Le reste passe par `useBackKey` (une étape, une question), `useBackTrail` (des onglets dans une fiche) ou `usePlace` (les onglets du jeu).
2. **Des entrées d'historique interchangeables.** On n'attache pas une entrée à une fenêtre : on en garde assez d'avance, et le sens d'un retour se décide quand il arrive. Fermer par la croix ne retire donc rien à l'historique, et
   aucun retour de trop ne reste : à la Cellule, le premier retour mène d'un coup à l'entrée de départ, le second sort.
3. **Chaque page une seule fois.** Revenir sur une page déjà vue raccourcit la trace, sinon passer dix fois d'une rubrique à l'autre demanderait dix retours. Changer d'onglet vide la trace.
4. **Ce qui est devant d'abord, puis les fenêtres, puis les pages**, quel que soit l'ordre d'inscription. Cinq fiches se posent devant tout (sanction, session perdue, lien reçu, partie gardée, déménagement) : `isFront` sur leur
   `Dialog`. Sinon le film d'accueil, monté dessous après elles, prenait le geste à leur place.
5. **Ce qui ne se voit pas ne prend pas de retour.** Un onglet caché mais gardé en vie se range dans le contexte `OnScreen` ; une question qui n'a plus lieu d'être (guerre déclarée par un autre, session retrouvée) s'oublie au rendu.
6. **Le focus va à ce qui reste à l'écran** : l'onglet ou la rubrique ouverte, le Symbiosome sur la Cellule, le bouton qui avait déplié, sans faire défiler (F-11).

## Ce que fait le navigateur, et comment on s'y tient

- **Chrome saute les entrées ajoutées sans geste du joueur**, et toutes celles d'une même page avec elles : le retour sortirait. Après un retour, il faut un nouveau toucher avant d'en ajouter. Le jeu n'ajoute donc d'entrée qu'après un
  vrai toucher ou une vraie touche, jamais pendant un retour, et deux d'avance à chaque toucher. Source : `docs/history_manipulation_intervention.md` de Chromium. Vérifié dans Edge avec le vrai retour du navigateur, qui applique ce saut.
- **Alt+Gauche et le bouton « page précédente » de la souris passent d'abord par la page.** Comptés comme un toucher, ils effaçaient la phrase et ajoutaient des entrées : sur ordinateur, on ne sortait jamais. Trouvé à l'essai ; ils ne comptent plus.
- **`CloseWatcher` n'est pas employé.** Il ferme une fenêtre au retour d'Android et à Échap, mais ne connaît ni les pages intérieures, ni la sortie en deux fois, ni le retour d'un ordinateur, et regroupe les fenêtres ouvertes sans geste. Il
  aurait fallu garder les deux mécanismes. Source : MDN.
- **Safari sur iPhone** suit la même idée depuis peu (une entrée ajoutée sans geste récent est sautée) : la règle ci-dessus convient aussi. Source : les changements publiés de WebKit. **Dans l'application installée sur iPhone**, rien ne se trouve
  derrière le jeu : le geste ne peut pas le quitter, donc la phrase ne se dit pas.
- **`popstate` arrive après coup.** Un événement vaut un seul pas, quel que soit l'écart ; deux gestes très rapides font deux pas.
- **Un menu qu'un toucher dehors ferme** peut être fermé par le début du glissé lui-même : ce pas compte, la fenêtre dessous reste. Le menu
  fermé ne compte plus une seconde après que le doigt s'est levé : un défilement plus ancien ne mange pas un retour. `pointercancel` n'efface rien, car Android l'envoie justement quand il prend le glissé.
- **Page rechargée** : ses entrées sont encore là, leur profondeur est écrite dessus, elles resservent. La première page de l'onglet est marquée elle aussi : après un
  rechargement, le jeu sait encore que rien ne se trouve derrière lui. **« Page suivante »** ne rouvre rien et ne ferme rien.
- **Adresse nettoyée** (lien d'ami, courriel de connexion, passage, notification) : `tidyAddress` garde la marque de l'entrée, et l'adresse propre est remise sur une entrée plus ancienne. Un lien déjà lu ne se rouvre pas.
- **La hauteur de lecture** : le navigateur remettait la page à la hauteur notée quand l'entrée avait été ajoutée ; fermer une fiche faisait sauter la page dessous en haut. `history.scrollRestoration` vaut `"manual"`, et revenir à une page
  la rouvre où on lisait, comme par son onglet (ADR 0067). La Cellule s'ouvre toujours en haut.
- **La quête menée au coffre** (ADR 0239) compte le retour comme un geste : elle attend de nouveau que la main soit au repos.
- **L'essai accéléré** (`?vitesse=`) recharge sur place au lieu d'ouvrir un nouveau document : la phrase dit vrai là aussi.
- **Les liens qui sortent** (Discord, la musique) s'ouvrent dans un autre onglet : rien ne change.

## Cas particuliers (choix de Claude, à confirmer)

| Ce qui est à l'écran                                                                     | Le retour                                                                                                                                 |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Écriture du nom                                                                          | annule l'écriture, comme avant ; un envoi parti continue                                                                                  |
| Film d'accueil, descente, naissance                                                      | ne les ferme pas : la phrase, puis la sortie. Avant tout toucher, le navigateur laisse sortir tout de suite                               |
| Fenêtre d'accueil du guide                                                               | comme Échap                                                                                                                               |
| Tuto en cours                                                                            | suit la règle commune, sans toucher au tuto ; la carte « Fait · À savoir » se ferme comme avec « Compris », sa récompense est déjà donnée |
| Coffre ou capsule qui s'ouvre                                                            | comme la croix ; le gain est déjà pris                                                                                                    |
| Organite soulevé, réglage des couleurs                                                   | le repose où il était, ferme le réglage                                                                                                   |
| Séparation d'un ami, gène définitif, descente, partie à effacer, politique, héros dévoré | « Annuler »                                                                                                                               |
| Effacement du compte                                                                     | revient aux réglages ; pendant l'envoi, comme la croix, l'effacement demandé se poursuit                                                  |
| Avertissement ou sanction, session perdue                                                | ne les ferme pas : la phrase, puis la sortie ; sa question d'effacement revient à « Non »                                                 |
| Rapports : Tous, Combats, Récoltes                                                       | le tri d'avant, comme les catégories du Classement                                                                                        |
| Aide, mots du jeu, rapport de combat encore en route                                     | une fenêtre d'attente se voit ; le retour la ferme et la fiche ne s'ouvre plus                                                            |
| Décision sur un nom signalé, pendant l'envoi                                             | la phrase, puis la sortie ; la question reste                                                                                             |
| Passage dans l'application : choix, question                                             | « Plus tard », ou la page d'avant ; pendant un envoi, la phrase, puis la sortie                                                           |
| Déménagement : attente, puis « injoignable »                                             | l'attente : rien n'est encore retenu ; « injoignable » : comme Échap, il réessaie                                                         |
| Repli dans une page (`<details>`, groupe du journal, aide) et bandeaux                   | ne comptent pas : rien n'est par-dessus                                                                                                   |

- **Pas de délai entre les deux gestes** : la phrase reste jusqu'au prochain toucher, qui rend tous les retours. Une phrase qui s'efface seule mentirait : le geste suivant sortirait quand même, puisque rien ne peut être ajouté sans toucher.
- **Les mots** : « Encore un retour pour quitter le jeu. » / « Go back once more to leave the game. », en 12 px gras, sur une ligne de 16 px. Sur une page du jeu, sous les pastilles : l'en-tête
  grandit d'une ligne et la page descend d'autant, comme pour la bande de l'attaque (ADR 0102) : rien n'est caché. `useRoom` mesure l'en-tête bords compris, sinon cette ligne ne comptait pas. Un quart de ligne en plus tient la phrase entre les pastilles et la languette des héros, qui entre de 10 px dans l'en-tête. Devant le film, l'invitation d'un ami commence sous la phrase, de 2 à 4 px plus bas qu'avant. Devant une fenêtre, elle se dit dans la fenêtre, au bord haut de l'écran, pour qu'un lecteur d'écran l'annonce.
- **Rien ne se réveille sous une fenêtre** : un repère de l'en-tête attend qu'elle se ferme (G-18). Il s'ouvrait dessous et prenait le retour.
- **Sur ordinateur**, le bouton du navigateur suit la même règle, sauf si le jeu est la première page de l'onglet : le bouton ne mène alors nulle part et la phrase ne se dit pas.
- **Quitter la carte ferme sa légende et son champ « Aller à »** : cachés, ils auraient mangé un retour.

**Mesure d'usage (C-17).** Un geste, `phoneBack`, compte chaque pas en arrière. Pas de changement de sauvegarde ni de serveur.

## Choix de Claude, à confirmer par le propriétaire

1. La phrase est en haut de l'écran, petite, et y reste jusqu'au prochain toucher.
2. Film d'accueil, sanction et session perdue ne se ferment pas par le retour : la phrase, puis la sortie.
3. « Plus tard » devant le choix du passage dans l'application ; pendant un envoi, la phrase, puis la sortie.
4. Les tris des Rapports et les catégories du Classement se remontent un à un avant de quitter la page.
5. Revenir à une page la rouvre où on lisait, comme par son onglet.
6. L'aide, les mots du jeu et le rapport de combat montrent leur attente au lieu d'arriver sans prévenir.
7. Un repli dans une page et un bandeau ne comptent pas pour un pas.

## Ce qu'on vérifie

- `packages/client/src/game/backKey.test.ts` : l'ordre, ce qui est devant, la sortie en deux fois, aucune entrée sans toucher, retour double, menu fermé par le glissé, page rechargée, première page de l'onglet, page suivante, adresse
  nettoyée, hauteur de lecture, attente.
- `packages/client/src/game/backKeyCover.test.ts` lit le texte des fichiers : il tombe si un fichier ouvre une fenêtre, un menu ou un dépliant sans jamais citer l'endroit commun, si une question au bouton rouge n'a pas sa propre fermeture,
  et si un autre fichier touche à l'historique. **Il ne voit pas** une question sans bouton rouge, une étape ou des onglets ajoutés dans une fiche déjà couverte, ni ce que fait la fermeture : chacun demande son essai de comportement.
- `packages/client/src/ui/backSteps.test.ts`, et les essais de `MigrateSheet`, `GeneRowTake`, `KeptGame`, `SessionLostSheet`, `HeroSheet`, `Passage` et `useLegend` : devant chaque question, le retour vaut « Annuler » et rien ne part.
- `packages/client/src/game/dialogFocus.test.ts` : une fenêtre du seul `Dialog` se ferme par le retour, sauf si le joueur doit choisir.
- `node scripts/essais/retour-du-telephone.cjs <adresse> [dossier] [langue]` : le vrai retour du navigateur, écran par écran, à 320, 375, 412 et 1280 px. Il refuse une phrase qui couvre un bouton ou un texte, et une page
  qui change de hauteur.

## Pas vérifié

Le glissé du doigt lui-même, sur un vrai Android et un vrai iPhone, dans le navigateur et dans l'application installée. Firefox, Safari et un lecteur d'écran non plus.
