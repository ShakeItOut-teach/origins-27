# ADR 0239 — Une quête finie mène le joueur à son coffre

Date : 2026-12-27 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce qui est marqué « choix de Claude, à confirmer ».
Branche `quete-au-coffre`, partie de `prochaine-version` (62aee8d3). Suite des ADR 0062, 0135, 0166 et 0176.

Change en partie l'ADR 0177 (décision 4 : on arrive aussi sur la page des coffres sans l'avoir demandé, et le coffre de la quête y prend le focus).
Change la charte : `docs/identite/charte-ecrans.md` (la page des coffres, les Réglages).

Complété par l'ADR 0291 (02/01/2027) : le moment calme sert aussi à la ligne qui annonce les héros rares, et son code vit dans
`game/screenBusy.ts` (`game/calmMoment.ts` n'existe plus).

## Contexte

Le propriétaire, le 27/12/2026, mot pour mot :

> « Quand une quête est terminée le joueur est mené au coffre directement et peut avec une option enlever cela dans les paramètres. Ceci expliqué aux 3 ème coffre que le joueur ouvre avec la fenêtre qui l'a menée toute seule à la page et au coffre à ouvrir »

Claude lui a proposé : la bonne page s'ouvre toute seule, coffre prêt, à toucher ; au troisième coffre ouvert ainsi, une fenêtre l'explique en deux lignes ; un réglage dans « Ma partie ». Et deux précautions : attendre un moment calme, et mettre le choix dans cette fenêtre, « Continuer » et « Ne plus m'y mener ». Sa réponse, mot pour mot :

> « Oui attendre le moment calme. Très bien pour le 3 ème coffre ce que tu proposes »

Jusqu'ici, une quête finie allumait le point jaune (onglet, Symbiosome, bouton « Prendre ») et le joueur y allait lui-même. Une quête oubliée devient un coffre rangé à minuit (ADR 0135) : cela ne change pas.

## Décision

1. **Une quête finie ouvre la page des coffres, au moment calme.** Les tâches du jour et le défi se comportent pareil. La page montre le bouton « Prendre » de la quête et lui donne le focus ; un lecteur d'écran entend « Quête finie : son coffre est à prendre. » Rien ne s'ouvre seul : le joueur touche, et l'ouverture garde sa fête (ADR 0166).
2. **Le moment calme est une seule fonction**, `calmMoment` (`game/calmMoment.ts`). Elle dit non si la page est cachée, si un doigt ou un bouton de souris est posé, s'il y a une fenêtre, une fiche, un menu, un bandeau, une frappe en direct, une aide dépliée sous les yeux du joueur, un champ sous le focus, un guide en cours, l'arrivée, une annonce, un combat ou un bilan à montrer. Les choix de troupes, d'attaque et de défense sont dans des fiches : ils sont donc protégés.
   - Un choix pas encore envoyé, hors d'une fiche, porte `data-draft` : un message commencé, des gènes choisis, plusieurs dons préparés, une guerre à confirmer, une heure de nuit changée, un organite soulevé. Un écran nouveau qui garde un choix hors d'une fiche doit le porter aussi.
   - La main doit être au repos le temps d'une lecture (`--dur-read`, 1,1 s) ; chaque toucher, touche, souris ou défilement relance cette attente. _Durée : choix de Claude, à confirmer._
3. **Un seul voyage pour plusieurs quêtes finies ensemble.** Les coffres se prennent l'un après l'autre sur la page.
4. **On ne ramène jamais deux fois pour le même coffre.** Le joueur qui repart sans l'ouvrir garde le point jaune. Une quête finie alors qu'il est déjà sur la page est tenue pour vue. _Choix de Claude, à confirmer._
5. **Au retour dans le jeu**, le voyage attend la réponse du serveur (`awaitsNews`), puis les cartes de combat, le bilan et les annonces. Seule la fin de cette demande-là compte : ni le départ raté, ni une demande plus ancienne ne la remplacent. Une panne de réseau ne le retient pas.
6. **Tant qu'il reste des coffres d'arrivée, aucun voyage** (ADR 0177) : ils passent les premiers, et la quête n'ouvrirait pas le sien. Ces coffres s'ouvrent sur cette même page : au dernier, la quête est déjà sous les yeux du joueur. _Choix de Claude, à confirmer._
7. **Au troisième coffre pris pendant une visite où le jeu a mené le joueur**, une fenêtre s'ouvre une fois la scène refermée, une seule fois par appareil : « Une quête finie vous mène au coffre. Cela se coupe dans les Réglages. » (plus court que la phrase proposée, pour tenir en deux lignes à 375 px). Une carte de combat, un bilan ou une annonce qui attend passe avant elle (G-18). Elle propose « Continuer » et « Ne plus m'y mener ». La croix, Échap et le toucher à côté valent « Continuer ». Un défi compte comme un coffre. _Titre « Tout droit au coffre », phrase raccourcie et compte du défi : choix de Claude, à confirmer._
8. **Le réglage est activé au départ.** « Ma partie », Réglages, « Me mener au coffre d'une quête finie » : une ligne qui se coupe et se rallume d'un toucher. Elle n'existe pas avant les quêtes du jour (F-03). Rallumé, un coffre déjà fini vaut un voyage. _Nom : choix de Claude, à confirmer._

## Où c'est gardé

Sur l'appareil, sous `o27.quete-coffre.v1` (F-19), comme le son et le zoom : le réglage, le nombre de coffres, si la fenêtre a été montrée, et les quêtes du jour déjà menées, partie par partie (la graine de la partie et le rang de la quête). Deux onglets ouverts partagent cette mémoire : chacun la relit avant d'y écrire. La sauvegarde de la partie et sa version ne changent pas.

Sur un second appareil, le réglage est donc activé, l'explication se montrera là aussi à son troisième coffre, et le joueur peut y être mené une fois pour un coffre qu'il a laissé fermé sur le premier. Un coffre déjà pris ne mène nulle part. _Choix de Claude, à confirmer._

## Mesure (C-17)

`questTrip` : mené. `questTripOpen` : un coffre pris pendant cette visite. `questTripTold` : la fenêtre montrée. `questTripOff` et `questTripOn` : coupé, rallumé. Des totaux par jour et par palier, sans nom. À regarder après une semaine : `questTripOff` (la fenêtre et les Réglages ensemble) rapporté à `questTripTold` ; au-dessus d'un sur cinq, le voyage gêne peut-être.

## Conséquences

- Le joueur qui lit une page sans rien y choisir (un rapport, un classement, la discussion) peut être emmené. L'onglet retrouve sa page à la même hauteur (ADR 0067).
- Un joueur qui laisse un bandeau ouvert n'est pas emmené tant qu'il ne l'a pas fermé.
- `App.tsx` ne grossit pas : le retour à la cellule n'y est plus écrit deux fois.
- L'arrivée est « occupée » jusqu'à la réponse à la fenêtre d'accueil du guide (ADR 0235) : `QuestTrip` lit `busy`, et aucun voyage ne part avant.

## Contrôles

`calmMoment.test.ts`, `questTrip.test.ts`, `QuestTrip.test.ts`, `questVisit.test.ts`, `QuestTripNote.test.ts`, `QuestTripEntry.test.ts`, `drafts.test.ts`, `store-return.test.ts` (`awaitsNews`), `community.test.ts` (les gestes, par le serveur). Dans un vrai navigateur : `node scripts/essais/quete-au-coffre.cjs <adresse> <dossier> <langue>`.
