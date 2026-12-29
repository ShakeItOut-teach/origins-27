# ADR 0260 — Une page vide se relance une fois, puis le dit

Date : 2026-12-29 · État : proposée. Aucune parole du propriétaire n'est citée ici : tous les choix sont ceux de Claude, à confirmer par lui.
Branche `page-vide`, partie de `prochaine-version` (00baf24d). Complète l'ADR 0245, dont elle garde les écrans de langue. Applique F-05.
Ni serveur, ni sauvegarde, ni dépendance, ni plafond changé. `sw.js` change pour la réparation seulement (point 8).

## Contexte

Le jeu s'ouvre avec 123 scripts, tous indispensables. Qu'un seul manque, et le joueur voyait un fond sombre, sans texte ni bouton : l'écran de panne
et l'attente de langue sont dans le code qui n'est pas arrivé. Rouvrir répare presque toujours, sauf si le fichier abîmé est gardé, par la réserve du
service worker ou par le navigateur (4 heures). Le cas est rare et touche surtout une première visite sur un mauvais réseau. Sa fréquence réelle est inconnue.

## Décision

1. **Un secours est écrit dans la page elle-même**, avant tout autre script : `packages/client/src/emptyPage.ts`, posé à la construction par
   `emptyPagePlugin.ts`, comme la langue (ADR 0245). Il est écrit et vérifié comme le reste du code, puis réduit par Vite.
2. **Une panne sur une page vide recharge le jeu, une seule fois.** Une panne, c'est un script du jeu qui n'arrive pas, ou une erreur venue de
   `/assets/` sur l'adresse du jeu ; celle d'une extension du navigateur est laissée de côté, même rangée dans un dossier `assets`. « Vide » veut dire que
   rien n'est affiché dans `#root`. Une feuille de style muette, quand elle est seule à manquer, donne droit à la même relance unique : tous les scripts sont là.
3. **Jamais de boucle.** La marque `o27.ouverture-relancee.v1` est gardée dans l'onglet, puis relue, avant de recharger. Mémoire refusée, qui oublie, ou
   qui contient autre chose : pas de relance, le message. Elle s'efface quand le jeu s'affiche ; de ce moment, le secours est éteint pour de bon.
4. **Pas de relance vers une page morte.** Si ni le site ni la réserve ne peuvent rendre la page, recharger montrerait l'erreur du navigateur : le message
   s'affiche. Un site qui répond par une erreur compte comme une page morte, même avec la page en réserve : `sw.js` rendrait cette erreur. La question au
   site dure 10 secondes au plus (`CALL_MS`). Après une panne, si cela dure plus d'une seconde, « Un instant… » se voit. Quand il ne manque qu'une
   feuille de style, cette attente reste muette : l'afficher libérerait la feuille, et le jeu s'ouvrirait sans elle avant la relance.
5. **Le délai est un silence, pas une durée : 15 secondes sans qu'aucun fichier n'arrive.** Une durée fixe ment sur un petit réseau : à 60 Ko/s, le jeu
   met 23,6 secondes à s'ouvrir, sans être en panne. Le plus long silence entre deux fichiers y est de 1,7 seconde (0,7 à 200 Ko/s). Mesuré sur un serveur
   d'essai en gzip et HTTP/1.1, avec 0,8 et 0,3 seconde de latence ; le site répond en brotli et HTTP/3. Pendant que le jeu attend sa langue, le secours se
   tait : cet écran-là est celui du jeu (ADR 0245, point 6), au plus tard après 20 secondes, et il n'y en a qu'un.
6. **Le message** reprend les mots et l'aspect des écrans de panne du jeu (`CrashScreen`), barre du navigateur comprise. Un fichier n'arrive pas :
   « Le jeu ne répond pas. Aucune partie n'est perdue. Vérifiez la connexion, puis réessayez. », bouton « Réessayer ». Le code plante :
   « L'affichage s'est interrompu. Votre partie est gardée. Rechargez la page pour la retrouver. », bouton « Recharger », comme dans le jeu. Il est dit par le
   lecteur d'écran, et le bouton a le focus. La langue est le choix gardé, sinon celle de l'appareil. Si le jeu arrive derrière, il prend la place du message.
7. **Le message se voit même sans les feuilles de style.** Quand le réseau se tait, elles manquent aussi, et le navigateur ne dessine rien en les
   attendant. La construction recopie donc dans la page ce qui sert au message, et rien d'autre, avec les valeurs des jetons (F-08 : aucune couleur n'est écrite
   à la main ; un style ou un jeton disparu arrête la construction), et le secours cesse d'attendre les feuilles en retard. Elles s'appliquent quand elles
   arrivent. Si la feuille muette du point 2 l'est encore après la relance, le jeu s'ouvre donc sans elle : cela vaut mieux qu'une page vide.
8. **La règle de la réparation, en une phrase** : avant de recharger, et seulement si le site répond, le secours redemande ce qui peut être en cause, sans la
   réserve ni le cache du navigateur — le fichier illisible pour la relance automatique ; pour le bouton, tout le premier chargement après une panne, ou
   seulement ce qui manque si rien n'a échoué — et un fichier neuf ne prend la place de l'ancien qu'une fois arrivé.
   - Rien n'est retiré de la réserve avant : fermer la page en pleine réparation ne coûte rien. Pour cela, `sw.js` va au réseau quand la demande porte
     `reload`. Tant que l'ancien `sw.js` est actif, à la première ouverture après la mise en ligne, il rend encore son fichier gardé : rien n'est perdu, mais
     un fichier abîmé dans la réserve n'est réparé qu'à l'appui suivant (essayé dans Edge).
   - Réserve pleine : le fichier neuf ne peut pas être gardé. L'ancien n'est retiré que s'il est différent, donc abîmé (un nom = un contenu), et une fois le
     neuf arrivé entier. Le jeu s'ouvre alors par le réseau, et le fichier revient en réserve quand il y a de la place (essayé dans Edge, quota réduit).
   - Un fichier coupé en route, refusé, vide ou remplacé par la page du jeu laisse l'ancien en place. Une moitié de fichier rendue en 200 comme une réponse
     complète ne se reconnaît pas : elle est gardée, et un nouvel appui la redemande.
   - La réparation du bouton s'arrête après 30 secondes sans qu'aucun fichier n'arrive ; celle de la relance, qui n'a qu'un fichier, après 10 secondes. Le
     libellé du bouton reste, suivi de « … » (G-12).
   - Le fragment d'un déménagement, que le jeu efface en s'ouvrant, est remis dans l'adresse avant tout rechargement. Sans lui, une partie neuve s'ouvrirait à
     la place de celle qui arrive.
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

- script : `sha256-L/2DZBwJ4Ay47Y6TAEuNzS1yxRLE/mWm5W79Cy4sr8A=`
- style : `sha256-e+hjGquFsw8miP/dMgf1+ceSjtyeDrMP1SeHZd9LL/U=`

## Le poids

`pnpm poids` compte maintenant le style et les scripts écrits dans la page. Plafonds inchangés :

- styles : 20 458 octets sur 20 480, dont 379 pour le secours. La marge est de 22 octets : le prochain style du premier chargement devra en retirer un autre ;
- code : 365 773 octets sur 384 000, langue comprise.

La page elle-même passe de 3 033 à 5 974 octets (`gzip -9`). « Réessayer » redemande au plus tout le premier chargement, environ 375 Ko, et seulement après une panne.

## Fichiers de la barrière

- `scripts/regles/poids.cjs` : il ne lisait que les fichiers cités par une balise. Le style recopié dans la page faisait passer les styles à 20 620 octets sans
  qu'il le voie. Il compte ce qui est écrit dans la page et affiche les octets exacts.
- `scripts/regles/mise-en-ligne.test.cjs` : l'essai qui tient ce compte.

## Écarté

- **Retirer les fichiers de la réserve avant de les redemander**, pour laisser `sw.js` intact : fermer la page à ce moment empêchait le jeu de s'ouvrir hors ligne.
- **Attendre plus de 20 secondes**, pour laisser passer l'écran de langue : toutes les autres pannes attendraient plus devant une page vide.
- **Vider toute la réserve** : un réseau qui coupe au milieu laisserait un joueur sans jeu hors ligne.
- **Réessayer seul au retour du réseau** : ce serait une relance de plus, que la règle « une seule » interdit.
- **Une note de nouveautés** : aucune version n'en a eu pour un chargement plus sûr ou plus léger (ADR 0245), et le joueur ne voit rien changer.

## Vérifier

`packages/client/src/emptyPage.test.ts` joue le secours dans une page simulée. `node scripts/essais/page-vide.cjs <dist> <dossier d'images>` le joue dans un vrai
navigateur : trois fichiers et neuf pannes, la réserve abîmée, le cache abîmé, hors ligne, une feuille muette, le petit réseau, la mémoire refusée, la politique stricte.
`scripts/essais/site.cjs` sait maintenant abîmer un fichier de chaque façon. Non vérifié : Safari, Firefox, un vrai téléphone.

## À confirmer par le propriétaire

Les 15 secondes de silence ; les mots des deux messages, et « Recharger » sur le second ; les deux comptes de la mesure ; l'absence de note de nouveautés.
