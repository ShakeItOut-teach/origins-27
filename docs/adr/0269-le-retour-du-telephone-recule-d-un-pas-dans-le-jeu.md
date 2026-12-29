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
4. **Fenêtre d'abord, page ensuite**, même si la page s'est inscrite après.

## Ce que fait le navigateur, et comment on s'y tient

- **Chrome saute les entrées ajoutées sans geste du joueur**, et toutes celles d'une même page avec elles : le retour sortirait. Après un retour, il faut un nouveau toucher avant d'en ajouter. Le jeu n'ajoute donc d'entrée qu'après un
  vrai toucher ou une vraie touche, jamais pendant un retour, et deux d'avance à chaque toucher. Source : `docs/history_manipulation_intervention.md` de Chromium. Vérifié dans Edge avec le vrai retour du navigateur, qui applique ce saut.
- **Alt+Gauche et le bouton « page précédente » de la souris passent d'abord par la page.** Comptés comme un toucher, ils effaçaient la phrase et ajoutaient des entrées : sur ordinateur, on ne sortait jamais. Trouvé à l'essai ; ils ne comptent plus.
- **`CloseWatcher` n'est pas employé.** Il ferme une fenêtre au retour d'Android et à Échap, mais ne connaît ni les pages intérieures, ni la sortie en deux fois, ni le retour d'un ordinateur, et regroupe les fenêtres ouvertes sans geste. Il
  aurait fallu garder les deux mécanismes. Source : MDN.
- **Safari sur iPhone** suit la même idée depuis peu (une entrée ajoutée sans geste récent est sautée) : la règle ci-dessus convient aussi. Source : les changements publiés de WebKit. **Dans l'application installée sur iPhone**, rien ne se trouve
  derrière le jeu : le geste ne peut pas le quitter, donc la phrase ne se dit pas.
- **`popstate` arrive après coup.** Un événement vaut un seul pas, quel que soit l'écart ; deux gestes très rapides font deux pas.
- **Un menu qu'un toucher dehors ferme** peut être fermé par le début du glissé lui-même : ce pas compte, la fenêtre dessous reste.
- **Page rechargée** : ses entrées sont encore là, leur profondeur est écrite dessus, elles resservent. **« Page suivante »** ne rouvre rien et ne ferme rien.
- **Adresse nettoyée** (lien d'ami, courriel de connexion, passage, notification) : `tidyAddress` garde la marque de l'entrée, et l'adresse propre est remise sur une entrée plus ancienne. Un lien déjà lu ne se rouvre pas.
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
| Passage dans l'application : choix, question                                             | « Plus tard », ou la page d'avant ; pendant un envoi, la phrase, puis la sortie                                                           |
| Déménagement : attente, puis « injoignable »                                             | l'attente : rien n'est encore retenu ; « injoignable » : comme Échap, il réessaie                                                         |
| Repli dans une page (`<details>`, groupe du journal, aide) et bandeaux                   | ne comptent pas : rien n'est par-dessus                                                                                                   |

- **Pas de délai entre les deux gestes** : la phrase reste jusqu'au prochain toucher, qui rend tous les retours. Une phrase qui s'efface seule mentirait : le geste suivant sortirait quand même, puisque rien ne peut être ajouté sans toucher.
- **Les mots** : « Encore un retour pour quitter le jeu. » / « Go back once more to leave the game. », dans l'étiquette déjà employée pour le nom des icônes, posée au-dessus des onglets et devant tout le reste.
- **Sur ordinateur**, le bouton du navigateur suit la même règle, sauf si le jeu est la première page de l'onglet : le bouton ne mène alors nulle part et la phrase ne se dit pas.
- **Quitter la carte ferme sa légende et son champ « Aller à »** : cachés, ils auraient mangé un retour.

**Mesure d'usage (C-17).** Un geste, `phoneBack`, compte chaque pas en arrière. Pas de changement de sauvegarde ni de serveur.

## Ce qu'on vérifie

- `packages/client/src/game/backKey.test.ts` : l'ordre, la sortie en deux fois, aucune entrée sans toucher, retour double, page rechargée, page suivante, adresse nettoyée, attente.
- `packages/client/src/game/backKeyCover.test.ts` : **tombe si une fenêtre, un menu, une question rouge ou un dépliant nouveau ne passe pas par l'endroit commun**, et si un autre fichier touche à l'historique.
- `packages/client/src/game/dialogFocus.test.ts` : une fenêtre du seul `Dialog` se ferme par le retour, sauf si le joueur doit choisir.
- `node scripts/essais/retour-du-telephone.cjs <adresse> [dossier] [langue]` : le vrai retour du navigateur, écran par écran, à 320, 375, 412 et 1280 px.

## Pas vérifié

Le glissé du doigt lui-même, sur un vrai Android et un vrai iPhone, dans le navigateur et dans l'application installée. Firefox non plus.
