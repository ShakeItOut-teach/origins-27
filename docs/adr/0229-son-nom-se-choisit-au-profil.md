# ADR 0229 — Son nom se choisit au Profil, et se voit partout

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à confirmer ».
Branche `nom-profil`, partie de `nom-serveur` (a86b8a32). Suite des ADR 0191, 0193, 0216, 0226 et 0228.

Changée en partie par l'ADR 0230 (27/12/2026) : « Signaler ce nom » en bas d'une fiche, et un nom retiré se dit au Profil.

Change en partie l'ADR 0191 (le Profil commence par le nom), l'ADR 0193 (la fiche d'un joueur dit aussi son espèce) et l'ADR 0228 (l'écran, qu'il
laissait à faire, est là). Change la charte : `docs/identite/charte-dessin.md` (le crayon), `docs/identite/charte-ecrans.md` (le nom au Profil et sur une fiche) et
`docs/identite/charte-controles.md` (où il vit).

Fichier de la barrière touché (C-02) : `packages/data/package.json`, une entrée de plus, `./profile-name`, pour que les textes du nom se chargent avec le Profil et non au départ. Aucun contrôle
retiré ni assoupli, aucune dépendance.

Aucun ordre, aucune migration, aucun format de partie changé. Les réponses du serveur sont celles de l'ADR 0228.

## Ce que le propriétaire a décidé

Le 27/12/2026 : « Besoin de pouvoir se renommer sur le jeu dans le profile. On va ajouter des badges aussi », puis, devant le dessin : « Oui à tout pour le nom et les badges ».
Le dessin : le nom en haut du Profil, un crayon, un champ avec son compteur, « Tout le monde le verra. Un changement par semaine. », « Annuler » et « Choisir ce nom ». Les badges
viennent dans une autre branche.

## Décisions

Toutes sont des **choix de Claude, à confirmer**, sauf ce que le dessin montrait.

1. **Le nom est en haut du Profil.** Sans nom choisi : l'espèce, en italique. Avec : le nom, droit, et l'espèce dessous, en petit italique. L'italique dit donc « nom latin », partout.
2. **Un crayon, et seulement quand un changement est possible.** Tant qu'on ne le sait pas, pendant la semaine et sans réseau, il n'existe pas. Sa place reste vide : rien ne bouge quand il revient.
   C'est une icône neuve (`edit`) avec un seul sens, modifier un texte à soi ; bâtir reste le marteau (G-04).
3. **Avant le palier 4, rien** (F-03, B-23) : le même élément de la table, `friends`, que le serveur vérifie déjà. Avant lui, le Profil est celui d'avant.
4. **La semaine se dit en bas**, dans la ligne qui dit déjà ce qu'on touche : « Votre nom · Prochain changement dans 3 j. ». Elle laisse sa place dès qu'on touche une figure. Jamais plus que
   « 7 j », même si l'horloge du jeu a une seconde de retard. Une lecture en panne s'y dit aussi, avec « Réessayer », et se relance seule au retour du réseau.
5. **Écrire remplace le contenu de l'onglet.** Le champ prend la frappe tout de suite. Les deux boutons restent au-dessus du clavier ; sous 600 px de haut, les onglets s'effacent tant que le
   clavier est là. Le nom actuel est déjà dans le champ, sélectionné ; le renvoyer tel quel revient au Profil sans rien demander.
6. **Une limite se dit pendant la frappe**, avec les fonctions du serveur (`tidyName`, `nameProblem`). « Trop court » et « deux lettres » restent gris tant qu'on tape : on n'a pas fini, on n'a pas
   tort. Ils passent au corail si l'on appuie. La phrase a une hauteur réservée de deux lignes : les boutons ne bougent pas. Le bouton blanc n'est jamais éteint pour une faute : il la dit.
7. **Un nom d'équipe ou d'organisme n'est pas deviné par l'appareil** : c'est le serveur qui répond, donc qui compte ces refus. Les limites de forme, elles, sont
   arrêtées avant de partir : le serveur ne les compte plus que pour un appareil trafiqué ou vieux.
8. **Une réponse perdue se relit.** Après une coupure ou une panne, l'écran demande `{}` : si le nom demandé est le sien, c'est réussi. Sinon « Le nom n'est pas parti ». Il ne dit
   jamais « déjà pris » d'un nom qu'il vient de recevoir ; de même, « trop tôt » pour un nom déjà à soi est une réussite dont la réponse s'était perdue. `locked` et un mot inconnu passent pour une panne.
9. **Changé, le nom se voit aussitôt partout**, sans recharger : il est posé sur la vitrine du joueur dans l'état du jeu. Une autre instance du serveur peut rendre l'ancien pendant une
   minute (ADR 0228) : l'écran garde le sien **90 secondes**, puis le serveur reprend la main.
10. **Échap et la touche retour du téléphone annulent l'écriture, sans fermer « Ma partie ».** Le focus revient au crayon, ou au nom s'il n'y est plus. Pendant l'envoi, Échap et « Annuler »
    attendent ; la touche retour, elle, sort toujours.
11. **Sur la fiche d'un joueur ou d'un ami, l'espèce est en petit sous le nom choisi.** Elle vient de la vitrine (`species`). Un ami qui joue dans un autre océan n'a pas la sienne : le
    serveur ne l'envoie pas, et la fiche ne dit que son nom.
12. **Plus d'italique pour un nom de joueur** : il y en avait au podium de fin de saison et face à face au tournoi. Le serveur n'y dit pas si le nom est choisi ; droit, il est juste dans les
    deux cas. « Votre espèce », la lame et le Muséum parlent de l'espèce : ils la gardent, en italique.
13. **Seize lettres larges tiennent à 320 px.** Le nom passe à la ligne au lieu de pousser la fenêtre. Ce défaut existait au vote de l'alliance, au concours, à la Gazette, au journal des APEX, au
    Hall of Fame, au tournoi, au titre d'une fiche et d'un combat, et chez les joueurs masqués. Au vote, le bouton passe sous le nom quand la place manque. Sur la carte, l'étiquette reste
    celle d'avant : 150 px au plus, coupée au-delà.
14. **« Règles et confidentialité »** dit que le nom choisi est vu de tous, ce qui en reste après un changement et quand il part, avec les durées de `PLAYER_NAME`. Une phrase de plus que prévu : les
    messages et les attaques gardent le nom porté ce jour-là, puisque `messages_alliance` et `attaques` en ont une copie.

**Écarté** : un aperçu du nom dans les listes pendant la frappe (une seconde idée sur l'écran) ; un bouton éteint tant que le nom est faux (il ne dit rien) ; vérifier « déjà pris » pendant la
frappe (vingt demandes par minute au plus, et une porte pour deviner les noms).

## Mesures (C-17)

Le serveur compte déjà les noms choisis et chaque refus (ADR 0228). Un seul geste s'ajoute, `nameEdit` : le crayon touché. Sans lui, on ne verrait pas ceux qui ouvrent le champ et repartent.

## Poids

Premier chargement : 361,1 puis 362,2 Ko de code (plafond 375), 19,5 Ko de styles avant et après (plafond 20) : ceux du chef et des guerres, corrigés ici, ont quitté
`packages/client/src/theme/app.css` pour `packages/client/src/ui/PoliticsPanel.css`, chargé avec leur écran. L'écran d'écriture, ses textes et ses styles arrivent avec le Profil, tenus par
`packages/client/src/firstLoad.test.ts`.

## Vérification

- `packages/client/src/game/naming.test.ts`, `ownName.test.ts`, `renamed.test.ts`, `backKey.test.ts` : lire, choisir, chaque refus, 429, réponse perdue, lecture en retard, délai, nom gardé.
- `packages/client/src/ui/ProfileName.test.ts`, `NameForm.test.ts` : chaque état du Profil, la frappe, l'envoi, le focus, Échap, la touche retour.
- `packages/client/src/theme/wideNames.test.ts` : les styles qui laissent un nom passer à la ligne.
- `node scripts/essais/nom-profil.cjs <adresse> [dossier] [état] [langue]` : chaque état dans un vrai navigateur, à 320, 375 et 1280 px, avec un faux serveur (`VITE_SERVER=on`).
- `node scripts/essais/noms-larges.cjs <adresse> [dossier]` : seize « W » dans dix-neuf endroits ; il mesure chaque ligne de texte.

## Ce qui reste

- **Signaler un nom** : `nom-signale`.
- **Revenir à son nom d'espèce** n'est toujours pas possible.
- **Un vrai clavier de téléphone** n'a pas été essayé : le clavier de l'essai est simulé.
