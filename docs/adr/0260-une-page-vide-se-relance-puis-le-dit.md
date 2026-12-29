# ADR 0260 — Une page vide se relance une fois, puis le dit

Date : 2026-12-29 · État : proposée. Aucune parole du propriétaire n'est citée ici : tous les choix sont ceux de Claude, à confirmer par lui.
Branche `page-vide`, partie de `prochaine-version` (00baf24d). Complète l'ADR 0245, dont elle garde les écrans de langue. Applique F-05.
Ni serveur, ni sauvegarde, ni dépendance, ni plafond changé, et `sw.js` n'est pas touché.

## Contexte

Le jeu s'ouvre avec 123 scripts, tous indispensables. Qu'un seul manque, et le joueur voyait un fond sombre, sans texte ni bouton : l'écran de panne
et l'attente de langue sont dans le code qui n'est pas arrivé. Rouvrir répare presque toujours, sauf si le fichier abîmé est gardé, par la réserve du
service worker ou par le navigateur (4 heures). Le cas est rare et touche surtout une première visite sur un mauvais réseau. Sa fréquence réelle est inconnue.

## Décision

1. **Un secours est écrit dans la page elle-même**, avant tout autre script : `packages/client/src/emptyPage.ts`, posé à la construction par
   `emptyPagePlugin.ts`, comme la langue (ADR 0245). Il est écrit et vérifié comme le reste du code, puis réduit par Vite.
2. **Une panne sur une page vide recharge le jeu, une seule fois.** Une panne, c'est un script du jeu qui n'arrive pas, ou une erreur venue de `/assets/` ;
   celle d'une extension du navigateur est laissée de côté. « Vide » veut dire que rien n'est affiché dans `#root`.
3. **Jamais de boucle.** La marque `o27.ouverture-relancee.v1` est gardée dans l'onglet, puis relue, avant de recharger. Mémoire refusée, qui oublie, ou
   qui contient autre chose : pas de relance, le message. Elle s'efface quand le jeu s'affiche ; de ce moment, le secours est éteint pour de bon.
4. **Pas de relance vers une page morte.** Si ni le site ni la réserve ne peuvent rendre la page, recharger montrerait l'erreur du navigateur : le message
   s'affiche tout de suite. La question au site dure 10 secondes au plus (`CALL_MS`).
5. **Le délai est un silence, pas une durée : 15 secondes sans qu'aucun fichier n'arrive.** Une durée fixe ment sur un petit réseau : à 60 Ko/s, le jeu
   met 30 secondes à s'ouvrir, sans être en panne. Le plus long silence mesuré entre deux fichiers y est de 1,7 seconde (0,7 à 200 Ko/s).
6. **Le message** reprend les mots de l'attente qui dure (`late.title`, `late.text`, `action.retry`, `late.wait`) et l'aspect de `CrashScreen` :
   « Le jeu ne répond pas. Aucune partie n'est perdue. Vérifiez la connexion, puis réessayez. » Il est dit par le lecteur d'écran, et le bouton a le focus.
   La langue est le choix gardé, sinon celle de l'appareil. Si le jeu arrive derrière, il prend la place du message.
7. **Le message se voit même sans les feuilles de style.** Quand le réseau se tait, elles manquent aussi, et le navigateur ne dessine rien en les
   attendant. La construction recopie donc dans la page les cinq règles utiles, avec les valeurs des jetons (F-08 : aucune couleur n'est écrite à la main ; un style ou
   un jeton disparu arrête la construction), et le secours cesse d'attendre les feuilles en retard. Elles s'appliquent quand elles arrivent.
8. **« Réessayer » répare.** Il demande si le site répond, puis redemande chaque fichier du premier chargement en contournant la réserve et le cache du
   navigateur, et recharge. Un fichier qui ne revient pas entier laisse l'ancien en place. Le reste de la réserve, la partie et la session ne sont jamais touchés.
   La réparation dure 30 secondes au plus. Le bouton dit « Un instant… » pendant ce temps.
9. **Hors ligne, « Réessayer » ne touche à rien.** Page en réserve : elle se recharge. Sinon, le message reste.

## La mesure (C-17)

Le jeu n'a pas démarré : rien ne peut partir. Le secours ajoute donc une lettre à `o27.ouverture-vide.v1`, sur l'appareil : `r` pour une relance, `m` pour un
message, cent au plus. Au démarrage suivant, le jeu les compte comme deux gestes, `emptyReload` et `emptyShown`, qui partent avec la visite et se lisent sur
l'écran du gardien. Ni adresse, ni fichier, ni heure. **Ce que la mesure ne voit pas** : un joueur qui ne revient jamais, un appareil qui refuse le
stockage, et la panne d'une partie d'essai (`?vitesse=`), comptée à la vraie partie suivante.

## L'empreinte (F-20)

La politique de contenu reste à construire (tâche R-42). La page a deux scripts et un style écrits en elle : chacun devra y être par son empreinte. Celles du
secours ne changent qu'avec son code, ses textes, ses jetons ou l'outil qui le réduit ; celle de la langue change à chaque construction qui renomme un
fichier. Il faut donc les calculer à la construction, pas les recopier. `node scripts/essais/page-vide.cjs <dist> - politique` les affiche et prouve que
le secours marche sous une politique stricte. Le jour de cet ADR :

- script : `sha256-Clt1OCa31OliCAKtvoOGQmJxmaZdjLMCt/Dh8X2FQ1U=`
- style : `sha256-kmG34/8wUjWJokIPV+r7zeRZpyUL3MfkLHtT0Jns808=`

## Le poids

La page passe de 3 033 à 5 445 octets compressés (`gzip -9`). `pnpm poids` ne compte que les scripts et les styles cités, pas la page : ces 2,4 Ko n'y
paraissent pas. Le code cité passe de 354,1 à 354,2 Ko, pour le compte des marques ; les styles restent à 19,6 Ko. Le contrôle n'est pas changé ici, car il est dans la barrière.
« Réessayer » redemande tout le premier chargement, soit environ 375 Ko : c'est un geste du joueur, sur une page qui ne s'ouvre pas.

## Écarté

- **Toucher à `sw.js`** : aucune nécessité. Le secours couvre la réserve abîmée et les réponses que le navigateur annule en nettoyant la mémoire.
- **Vider toute la réserve** : un réseau qui coupe au milieu laisserait un joueur sans jeu hors ligne.
- **Réessayer seul au retour du réseau** : ce serait une relance de plus, que la règle « une seule » interdit.
- **Une note de nouveautés** : aucune version n'en a eu pour un chargement plus sûr ou plus léger (ADR 0245), et le joueur ne voit rien changer.

## Vérifier

`packages/client/src/emptyPage.test.ts` joue le secours dans une page simulée. `node scripts/essais/page-vide.cjs <dist> <dossier d'images>` le joue dans un vrai
navigateur : trois fichiers et neuf pannes, la réserve abîmée, le cache abîmé, hors ligne, le petit réseau, la mémoire refusée, la politique stricte.
`scripts/essais/site.cjs` sait maintenant abîmer un fichier de chaque façon. Non vérifié : Safari, Firefox, un vrai téléphone.

## À confirmer par le propriétaire

Les 15 secondes de silence ; les mots du message ; les deux comptes de la mesure ; l'absence de note de nouveautés.
