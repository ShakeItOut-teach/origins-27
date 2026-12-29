# ADR 0229 — Son nom se choisit au Profil, et se voit partout

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à confirmer ».
Branche `nom-profil`, partie de `nom-serveur` (a86b8a32). Suite des ADR 0191, 0193, 0216, 0226 et 0228.

Changée en partie par l'ADR 0230 (27/12/2026) : « Signaler ce nom » en bas d'une fiche, et un nom retiré se dit au Profil.

Changée en partie par l'ADR 0269 (29/12/2026) : la touche retour du téléphone vaut dans tout le jeu, et une page rechargée réemploie ses entrées.

Change en partie l'ADR 0191 (le Profil commence par le nom), l'ADR 0193 (la fiche d'un joueur dit aussi son espèce) et l'ADR 0228 (l'écran, qu'il
laissait à faire, est là). Change la charte : `docs/identite/charte-dessin.md` (le crayon), `docs/identite/charte-ecrans.md` (le nom au Profil et sur une fiche) et
`docs/identite/charte-controles.md` (où il vit).

Fichiers de la barrière touchés (C-02) : `packages/data/package.json`, une entrée de plus, `./profile-name`, et `packages/core/package.json`, une entrée de plus, `./player-name`, pour que les
textes et la règle du nom se chargent avec le Profil et non au départ. Aucun contrôle retiré ni assoupli, aucune dépendance.

Aucun ordre, aucune migration, aucun format de partie changé. Les réponses du serveur sont celles de l'ADR 0228.

## Ce que le propriétaire a décidé

Le 27/12/2026 : « Besoin de pouvoir se renommer sur le jeu dans le profile. On va ajouter des badges aussi », puis, devant le dessin : « Oui à tout pour le nom et les badges ».
Le dessin : le nom en haut du Profil, un crayon, un champ avec son compteur, « Tout le monde le verra. Un changement par semaine. », « Annuler » et « Choisir ce nom ». Les badges
viennent dans une autre branche.

## Décisions

Toutes sont des **choix de Claude, à confirmer**, sauf ce que le dessin montrait.

1. **Le nom est en haut du Profil.** Sans nom choisi : l'espèce, en italique. Avec : le nom, droit, et l'espèce dessous, en petit italique. L'italique dit donc « nom latin », partout.
2. **Un crayon, et seulement quand un changement est possible.** Il n'existe pas tant que le serveur n'a pas répondu une première fois, pendant la semaine, ni pendant
   un envoi. Sa place reste vide : rien ne bouge quand il revient. Une fois là, il reste même si le réseau se coupe : c'est l'envoi qui dit alors que le nom n'est pas confirmé. **Toucher le
   nom vaut toucher le crayon**, comme le dit le dessin (« Toucher son nom ») : un seul bouton couvre les deux. C'est une icône neuve (`edit`) avec un seul sens, modifier un texte à soi ; bâtir reste le marteau (G-04).
3. **Avant le palier 4, rien** (F-03, B-23) : le même élément de la table, `friends`, que le serveur vérifie déjà. Avant lui, le Profil est celui d'avant.
4. **La semaine se dit en bas**, dans la ligne qui dit déjà ce qu'on touche : « Votre nom · Prochain changement dans 3 j. ». Elle laisse sa place dès qu'on touche une figure. Jamais plus que
   « 7 j », même si l'horloge du jeu a une seconde de retard. Une première lecture en panne s'y dit aussi, avec « Réessayer », et se
   relance seule au retour du réseau ; elle ne laisse pas sa place, sinon « Réessayer » se perdrait. L'attente s'y dit : « Votre nom · Un instant… ». Rouvrir le Profil de la même partie dans les 30
   secondes ne redemande rien, comme pour les amis.
5. **Écrire remplace le contenu de l'onglet.** Le champ prend la frappe tout de suite. Les deux boutons restent au-dessus du clavier ; sous 600 px de haut, les onglets s'effacent tant que le
   clavier est là. Le nom actuel est déjà dans le champ, sélectionné ; le renvoyer tel quel revient au Profil sans rien demander.
6. **Une limite se dit pendant la frappe**, avec les fonctions du serveur (`tidyName`, `nameShape`). « Trop court » et « deux lettres » restent gris tant qu'on tape : on n'a pas fini, on n'a pas
   tort. Ils passent au corail si l'on appuie. Le champ n'est dit faux que si le nom l'est : pas pour une panne, un délai, un avertissement ou trop de demandes. La phrase a une hauteur réservée de deux lignes : les boutons ne bougent pas. Le bouton blanc n'est jamais éteint pour une faute : il la dit.
7. **Un nom d'équipe ou d'organisme n'est pas deviné par l'appareil** : c'est le serveur qui répond, donc qui compte ces refus. Les limites de forme, elles, sont
   arrêtées avant de partir : le serveur ne les compte plus que pour un appareil trafiqué ou vieux.
8. **Une réponse perdue se relit.** Après une coupure ou une panne, l'écran demande `{}` : si le nom demandé est le sien, c'est réussi. Sinon « Ce nom n'est pas confirmé » : l'appareil ne sait pas s'il est parti. Il ne dit
   jamais « déjà pris » d'un nom qu'il vient de recevoir ; de même, « trop tôt » pour un nom déjà à soi est une réussite dont la réponse s'était perdue. `locked` et un mot inconnu passent pour une panne.
9. **Changé, le nom se voit aussitôt partout**, sans recharger : il est posé sur la vitrine du joueur dans l'état du jeu. Une autre instance du serveur peut rendre l'ancien pendant une
   minute (ADR 0228) : l'écran garde le sien **90 secondes après le choix**, dans cette partie seulement, puis le serveur reprend la main. Un nom
   choisi avant et relu n'est donc jamais gardé contre un nom plus juste.
   **Ce que l'écran sait du nom appartient à une partie** : quand la partie change sans recharger (un lien d'e-mail ouvert dans un autre onglet), le délai, l'envoi, son refus et le champ ouvert
   de l'ancienne s'effacent, une réponse qui lui revient en retard est ignorée, et le nom de la nouvelle se relit.
10. **Échap et la touche retour du téléphone annulent l'écriture, sans fermer « Ma partie »**, où que soit le focus dans la fiche. Le focus revient au crayon, ou au nom s'il n'y est plus. Pendant l'envoi, Échap ne fait rien et
    « Annuler » est éteint ; la touche retour, elle, sort toujours. **Ni elle, ni fermer « Ma partie » n'annulent un envoi** : au Profil, l'attente puis le refus (avec le nom envoyé) se disent en
    bas, sans crayon avant la réponse, donc sans second envoi. Le refus reste dit jusqu'au prochain geste, même après une
    ouverture de coffres. Une page rechargée pendant l'écriture ne garde pas un retour de trop.
11. **Sur la fiche d'un joueur ou d'un ami, l'espèce est en petit sous le nom choisi.** Elle vient de la vitrine (`species`). Un ami qui joue dans un autre océan n'a pas la sienne : le
    serveur ne l'envoie pas, et la fiche ne dit que son nom.
12. **Plus d'italique pour un nom de joueur** : il y en avait au podium de fin de saison et face à face au tournoi. Le serveur n'y dit pas si le nom est choisi ; droit, il est juste dans les
    deux cas. « Votre espèce », la lame et le Muséum parlent de l'espèce : ils la gardent, en italique.
13. **Seize lettres larges tiennent à 320 px.** Le nom passe à la ligne au lieu de pousser la fenêtre. Ce défaut existait au vote de l'alliance, au concours, à la Gazette, au journal des APEX, au
    Hall of Fame, au tournoi, au titre d'une fiche et d'un combat, et chez les joueurs masqués, à la fiche d'un ami, à l'arrivée par un lien et sur la note d'un ami d'un autre océan, à l'annonce d'une
    attaque, dans les marches, le tableau de la carte, les rapports, sous le verdict d'un combat et dans les deux fils de l'alliance. Au vote, le bouton passe sous le nom quand la place
    manque, et « Chef » ne se coupe jamais. **Trois endroits coupent encore par « … »** : l'étiquette de la carte (150 px au plus), la liste des rivaux (ADR 0121), et _Vos amis_ avec les
    demandes. Une ligne de ces listes a une hauteur fixe, et un toucher ouvre la fiche, où le nom est entier.
14. **« Règles et confidentialité »** dit que le nom choisi est vu de tous, ce qui en reste après un changement et quand il part, avec les durées de `PLAYER_NAME`. Deux phrases de plus que
    prévu, puisque cinq tables ont une copie du nom porté ce jour-là : `messages_alliance`, `attaques`, `renforts`, `espionnages` et `masques_discussion`.

**Écarté** : un aperçu du nom dans les listes pendant la frappe (une seconde idée sur l'écran) ; un bouton éteint tant que le nom est faux (il ne dit rien) ; vérifier « déjà pris » pendant la
frappe (vingt demandes par minute au plus, et une porte pour deviner les noms).

**Écart réparé (C-13).** Deux commits mêlaient au nom un rangement sans effet : `e86a8764` sortait `queueOf` de `packages/client/src/game/store.ts` vers `orderQueue.ts`, et `b51cee77` sortait les
styles du chef et des guerres de `packages/client/src/theme/app.css` vers `packages/client/src/ui/PoliticsPanel.css`. Ces rangements sont entrés d'abord, seuls, par leur propre branche
`rangement-avant-nom` (commits `2ba137ab` et `4b2556a8`), fusionnée ensuite dans celle-ci. L'historique n'est pas réécrit : les deux commits y restent, mais les rangements n'arrivent plus
avec le nom.

## Mesures (C-17)

Le serveur compte déjà les noms choisis et chaque refus (ADR 0228). Un seul geste s'ajoute, `nameEdit` : le crayon touché. Sans lui, on ne verrait pas ceux qui ouvrent le champ et repartent.

## Poids

Premier chargement : 361,1 puis 361,5 Ko de code (plafond 375), 19,5 Ko de styles avant et après (plafond 20) ; 362,6 et 19,6 Ko une fois « Finir » (ADR 0219)
fusionné. Les styles du chef et des guerres, corrigés ici, se chargent avec leur écran. La règle du nom (`packages/core/src/player-name.ts`), l'écran d'écriture, ses textes et ses styles arrivent
avec le Profil, tenus par `packages/client/src/firstLoad.test.ts`.

## Vérification

- `packages/client/src/game/naming.test.ts`, `ownName.test.ts`, `renamed.test.ts`, `backKey.test.ts` : lire, choisir, chaque refus, 429, réponse perdue, lecture en retard, envoi suivi, 30 secondes,
  délai, nom gardé, page rechargée, partie changée.
- `packages/client/src/ui/ProfileName.test.ts`, `NameForm.test.ts` : chaque état du Profil, la frappe, l'envoi, le retour et la fermeture pendant l'envoi, le focus, Échap, la touche retour.
- `packages/client/src/theme/wideNames.test.ts` : les styles qui laissent un nom passer à la ligne.
- `node scripts/essais/nom-profil.cjs <adresse> [dossier] [état] [langue]` : chaque état dans un vrai navigateur, à 320, 375 et 1280 px, avec un faux serveur (`VITE_SERVER=on`).
- `node scripts/essais/noms-larges.cjs <adresse> [dossier]` : seize « W » dans vingt-huit endroits, avec les vrais composants ; il mesure chaque ligne de texte.

## Ce qui reste

- **Un envoi peut encore partir pour l'autre compte.** Entre le moment où la session de l'appareil change et celui où la partie du nouveau compte s'affiche, l'écran montre l'ancienne partie
  mais parle déjà pour le nouveau compte : un nom choisi à ce moment-là renomme le nouveau, pour sept jours. Une simple lecture à ce moment-là montre de même le nom et le délai du nouveau compte
  sur l'ancienne partie, sans rien écrire au serveur ; tout se relit quand la nouvelle s'affiche. Cela dure le temps d'une réponse du serveur ; avec deux fenêtres côte à côte, ou
  en panne, jusqu'à la prochaine réponse. L'écran ne le voit pas ; seul le serveur le pourrait, et il n'est pas touché ici.
- **La partie d'un visiteur qui suit vers un compte sans partie** garde sa graine : l'écran ne voit pas de changement, et ce qu'il disait du nom reste jusqu'à la prochaine lecture.
- **Signaler un nom** : `nom-signale`.
- **Revenir à son nom d'espèce** n'est toujours pas possible.
- **Un vrai clavier de téléphone** n'a pas été essayé : le clavier de l'essai est simulé.
