# ADR 0177 — Le point jaune se pose sur ce qu'il faut toucher, et s'éteint au toucher

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a demandé ou accepté (ses trois
messages et ses réponses du 24/12/2026, cités plus bas) ; ce qui est marqué « Choix à confirmer » est une lecture de Claude, pas
sa décision. Branche `point-au-bon-endroit`, partie de `prochaine-version`.
Remplace en partie : l'ADR 0062 (décision 4 : la pastille d'un onglet ne suffit plus, l'élément à
toucher porte le point) ; l'ADR 0144 (décision 1 : la marque « nouveau » d'une ligne des Récits) ;
l'ADR 0152 (point 2 : le camp d'en face dans les Récits) ; l'ADR 0168 (décision 4 : le portrait
d'une bête inconnue) ; l'ADR 0172 (décision 7 : le point du Symbiosome s'éteint au toucher ; et la
pastille de la Vacuole). Change comment on prend le coffre d'une quête (ADR 0135 et 0139) et la place
des repères (ADR 0128). Garde le composant `WaitBadge` et ses jetons.
Changée en partie par l'ADR 0239 (27/12/2026) : une quête finie mène d'elle-même à la page des coffres, et son coffre y prend le focus.
Remplacé en partie par l'ADR 0185 : « Voir mes héros » (décision 4) n'existe plus, « Continuer » ferme.

## Contexte

Trois messages du propriétaire, avec une capture de son téléphone chacun.

Sur la page des coffres :

> « Je viens d'ouvrir le coffre mais la notif ne disparaît que lorsque je quitte le menu ou l'onglet.
> Il devrait disparaître au moment même où je clique sur le coffre pour me faire comprendre que
> c'était ça. D'ailleurs le point jaune de la notif n'apparaît pas à l'endroit où l'on doit cliquer.
> Certes le coffre est jaune, mais il mérite le point jaune de la notif. »

Sur un rapport de combat :

> « Même remarque ici. J'ai déjà ouvert le rapport mais il n'est pas parti.
> Il devrait d'ailleurs pour les rapports, partir des que j'ouvre la page sur lui. »

Sur l'en-tête, où « 1 / 2 » couvrait le drapeau du tuto :

> « Ici c'est les quêtes 1/2qui cachent le drapeau. Ça devrait être lisible. Alors décaler ou rendre
> l'affiche 1/2 transparente »

### Ses réponses

Le 24/12/2026, des questions lui ont été posées ensemble. Sa réponse, mot pour mot : « Vraies moyennes,
toute la page devient l'eau, oui au reste ». Les deux premiers morceaux répondent à d'autres sujets ;
« oui au reste » répond aux quatre questions de cette branche, citées mot pour mot à leur place :
décisions 1, 7 et 8, et « Écart à C-13 ».

### Ce qui se passait vraiment

- **Les coffres.** Prendre le coffre d'une quête donnait ses ressources et rangeait un coffre de
  héros en haut de la page, hors de vue. Le point comptait ce second coffre et restait allumé, sans
  que rien d'allumé ne se voie à l'écran. Reproduit en local. L'extinction « en quittant l'onglet »
  n'a pas été reproduite : le point restait aussi en quittant puis en revenant, tant que le second
  coffre n'était pas ouvert.
- **Les Récits.** Le point pris pour une notification était la marque du camp d'en face, un rond plein
  au coin du portrait, qui ne part jamais. La vraie marque « nouveau », elle, restait allumée pendant
  toute la visite, même sur un rapport ouvert puis refermé.
- **L'en-tête.** L'étiquette du compte, posée au coin de l'icône, est plus large que le drapeau.

## Décision

1. **Toucher le coffre d'une quête l'ouvre pour de bon** (`takeQuest`, `game/questChest.ts`). Deux
   ordres existants partent de suite : `claimQuest`, puis `openHeroChest` pour le nombre exact de
   coffres que la quête vient de donner (un, ou deux avec celui des cinq quêtes). La même scène
   d'ouverture se joue ; les ressources de la quête s'y lisent en haut, son « ? » les nomme, et leurs
   grains partent vers les compteurs quand la scène se ferme (ADR 0098, décision 6). Aucun ordre
   nouveau, aucune règle changée. Question posée au propriétaire : « Coffre d'une quête. Il s'ouvre dès
   qu'on touche « Prendre », on ne peut plus le garder fermé. D'accord ? Je conseille oui. » Sa réponse :
   « oui au reste ».
   - Les coffres déjà en attente ne s'ouvrent pas avec : ils gardent leur bouton et leur point.
   - Tant qu'il reste des coffres d'arrivée, rien ne s'ouvre : ils passent les premiers, la quête
     ouvrirait donc l'un d'eux. Ses ressources sont prises, son coffre se range avec son point.
   - Le défi ne donne que des ressources : pas de scène.
   - Un double toucher : le second `claimQuest` est refusé, rien d'autre ne part. Si le serveur refuse
     la prise, l'ouverture qui la suit dans la file de l'appareil ne part pas non plus.
   - L'ouverture refusée : les ressources sont prises, le coffre reste rangé, avec son point.
   - La scène fermée avant la fin, ou le réseau coupé : l'ordre est déjà dans la file, rien ne se perd.
2. **Le point s'éteint à l'instant du toucher**, sur le bouton, la page, l'onglet et le Symbiosome,
   s'il ne reste rien à prendre : tous lisent le même compte. S'il reste autre chose, il reste, et cette
   autre chose porte son point.
3. **Le point or se pose sur le bouton à toucher** (`WaitBadge`, `on="button"`), en haut à droite, à
   cheval sur le bord, découpé d'un trait `--night` pour se lire sur un bouton blanc. Rien de plus
   pour le lecteur d'écran : l'onglet et l'organite disent déjà le nombre.
4. **Ce qui attend se voit en arrivant** (`useWaitingView`, `game/waitingView.ts`). Les quêtes finies
   passent en tête, dans un ordre figé pour la visite : une quête prise garde sa place, rien ne bouge
   sous le doigt. À l'arrivée et à la fermeture de la scène, si rien de ce qui porte un point n'est à
   l'écran, la page y descend une fois. Quand la scène se ferme, le
   focus revient sur ce qui attend encore, d'abord sur ce qui est à l'écran, sans rien faire défiler ;
   sinon sur la page. « Voir mes héros » remonte à l'équipe, et le focus va à la page, même si un
   coffre attend. De même quand une quête se prend sans scène : le focus va à la page, sans rien faire
   défiler.
5. **Un coffre de héros ouvert n'allume plus la Vacuole.** La scène vient de montrer ses accélérateurs :
   ils comptent comme vus. Sans cela, ouvrir un coffre éteignait le point or et allumait aussitôt une
   pastille corail sur le même onglet. De même pour un coffre ouvert depuis le stock, et pour ce qui
   arrive pendant que la page est ouverte : c'est marqué dans la page. Avant le palier 7, les
   accélérateurs ne sont pas encore dans le stock ; le jour où ils servent, la Vacuole s'allume une
   fois avec leur nombre.
6. **La même règle ailleurs** : le tableau plus bas.
7. **Dans les Récits, plus aucune marque de camp** : ni rond sur le portrait, ni forme, ni mire, ni
   bannière. Un renfort garde ses deux anneaux, le dessin de l'allié partout dans les Récits : dans le
   titre, devant le nom de l'allié dans le face à face, et une fois dans le « ? » (G-60). Une bête dont
   la sorte n'a pas été gardée, et le Léviathan, n'ont que l'anneau. La carte ne change pas : ses
   formes restent, et la mire et la bannière gardent leur place dans la liste des rivaux, la fiche,
   le classement, l'alliance et la politique (ADR 0121).
   Question posée au propriétaire : « Récits. Retirer aussi l'icône devant le nom des joueurs ? Je
   conseille oui. Seule la couleur autour du portrait les distinguera. » Sa réponse : « oui au reste ».
   Un autre joueur n'a donc ni losange ni autre icône, ni sur son portrait ni devant son nom. **C'est
   un écart à G-57, accepté pour les Récits et le rapport de combat seulement** ; la charte l'écrit
   comme sa seule exception.
8. **La marque « nouveau » part à l'ouverture du rapport** (`useUnreadReports`,
   `game/unreadReports.ts`), et n'est pas là au retour ; pour des récoltes regroupées, quand on les
   déplie : elle est dans le bouton qui les déplie. Un combat déjà lu sur sa carte n'est plus nouveau,
   ni sur sa ligne ni dans le compte de l'onglet (ADR 0094) ; l'appareil le retient dès que la
   carte est montrée, sauf si un rapport nouveau plus ancien n'a pas encore été vu : la carte n'est
   alors retenue qu'en mémoire, et un rechargement avant la visite suivante des Récits rallume la
   marque. La pastille de l'onglet
   s'éteint toujours à l'ouverture de la page. Aucune clé nouvelle sur l'appareil (F-19, C-16) :
   `o27.rapports.vus` est écrit quand une carte est montrée, dans cette limite, et à l'ouverture de la
   page ; après cette ouverture, un rechargement garde tout lu.
   Un rapport qui ne s'ouvre pas (espionnage, demi-tour, famine, récolte seule) n'a plus de marque : tout
   se lit sur sa ligne, il n'y a rien à toucher. Question posée au propriétaire : « Rapports sans détail à
   ouvrir. Ils ne portent plus la marque « nouveau ». D'accord ? Je conseille oui. » Sa réponse : « oui
   au reste ».
9. **Le compte du tuto se lit à côté du drapeau** : « 1/2 », dans la même zone à toucher de 44 px de haut,
   en chiffres comme les compteurs de ressources, sans or ni halo. Le drapeau passe avant les autres
   repères : quand le tuto change ou s'en va, ni l'alerte, ni le calendrier, ni le « ? » ne bougent. Le
   nom de la zone laisse la place du compte. À 320 px, avec trois repères, le nom de la zone n'est plus
   que dit à voix haute.

### Chaque point, ce qui l'allume, ce qui l'éteint

| Où                          | Ce qui l'allume                                 | Ce qui l'éteint, et quand                                                   | L'élément à toucher porte le point                                                      |
| --------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Coffres, Symbiosome (or)    | une quête finie, un coffre de héros             | au toucher, s'il ne reste rien                                              | oui, depuis cet ADR : « Prendre » ; « Ouvrir les n », ou « Ouvrir » pour un seul coffre |
| Gènes (or)                  | une ligne à prendre, prix compris               | à la prise                                                                  | oui, depuis cet ADR : les gènes à toucher, puis « Prendre »                             |
| APEX (or)                   | le départ est possible                          | au départ                                                                   | oui, depuis cet ADR : le bouton du départ                                               |
| Stock, Vacuole (corail)     | un coffre ou un accélérateur pas encore vu      | à l'ouverture de la page                                                    | oui : une marque par objet ; « Ouvrir » porte le point or                               |
| Alliance (corail, nombre)   | le cadeau du jour, une aide demandée            | le cadeau : quand son coffre est touché dans la scène ; l'aide : au toucher | le cadeau, oui, depuis cet ADR ; l'aide a son nombre                                    |
| Récits (corail, nombre)     | un rapport arrivé depuis la dernière visite     | l'onglet : à l'ouverture ; la ligne : une fois ouverte                      | oui, depuis cet ADR pour l'extinction                                                   |
| Défense (corail)            | une attaque annoncée                            | quand elle est passée                                                       | la bande de l'attaque ; inchangé                                                        |
| Cellule, Évoluer (corail)   | un chantier à l'arrêt ; une évolution à l'arrêt | quand la file repart                                                        | non ; inchangé, à trancher                                                              |
| « ? » de l'en-tête (corail) | une aide nouvelle (ADR 0137)                    | à l'ouverture de l'aide                                                     | oui, c'est le bouton ; inchangé                                                         |

## Choix à confirmer

- **Les quêtes finies passent en tête**, et la page descend d'elle-même vers ce qui attend.
- **Les accélérateurs qu'une ouverture vient de montrer comptent comme vus** : la Vacuole ne s'allume
  pas pour eux.
- **La même règle ailleurs** (décision 6) : le point sur les gènes à toucher, sur le départ de l'APEX et
  sur le cadeau d'alliance. Le propriétaire n'a parlé que des coffres et des rapports.
- **Le drapeau du tuto passe avant l'alerte**, et à 320 px, avec trois repères, le nom de la zone n'est
  plus écrit.
- **Un rapport nouveau jamais ouvert** perd sa marque à la visite suivante, comme avant.
- **La confirmation des gènes** ne porte pas de point : un choix définitif ne se presse pas.

## Écart à C-13

Cette branche porte deux idées : le point jaune, et l'en-tête (décision 9, commit `f3083a4d`). Le
propriétaire a demandé les deux le même jour, mais l'en-tête aurait dû avoir sa branche. Question posée
au propriétaire : « Drapeau caché par le « 1/2 ». C'est corrigé en même temps que le point jaune.
D'accord pour garder les deux ensemble ? Je conseille oui. » Sa réponse : « oui au reste ». **C'est un
écart à C-13, accepté pour cette branche seulement** ; la règle ne change pas pour les suivantes.

## Ce qui reste, sans rien changer ici

- Une alerte corail cache le point or sur le même onglet (`addWaiting`) : un chantier à l'arrêt
  masque un coffre à prendre sur Cellule, une évolution à l'arrêt masque des gènes à prendre sur
  Évoluer. Le Symbiosome, lui, montre bien son point.
- Le cadeau d'alliance est annoncé en corail sur l'onglet et en or sur son bouton.
- Sur la lame, la pastille de file mord sur l'organite du bas, et l'étiquette « Paroi » touche la Vacuole.
  Le propriétaire a validé cet écran (ADR 0152) : rien n'y change sans lui.

## Conséquences

- Mesures (C-17) : rien de nouveau. Les coffres pris et ouverts se comptent déjà au serveur.
- Un joueur ne peut plus prendre une quête en gardant son coffre fermé pour plus tard. Le tirage
  suit le numéro du coffre, pas l'heure où on l'ouvre.
- Essais : `game/questChest.test.ts`, `game/questOrder.test.ts`, `game/waitingView.test.ts`,
  `ui/questChestScene.test.ts`, `ui/stockWaiting.test.ts`, `ui/journalUnread.test.ts`, les essais de
  chaque bouton, et les deux ordres de suite au serveur (`packages/server/src/heroes.test.ts`).
