# ADR 0256 — Les combats donnent des essences au héros que le joueur suit

Date : 2026-12-28 · État : acceptée pour les quatre gains (accord du propriétaire du 28/12/2026) ; les points marqués « choix de Claude, à
confirmer » le restent. Branche `essences-au-combat`, partie de `prochaine-version` (sauvegarde 49). La règle, le serveur, la mesure et
l'écran.
**Change en partie** l'ADR 0135 et l'ADR 0173 (les essences ne viennent plus des coffres seulement), et l'ADR 0250 (la borne des
étoiles de héros du monde 27, de 38 à 39). **S'appuie** sur les ADR 0018 (combats sans
hasard), 0080 (l'ennemi nouveau), 0139 (l'écran des héros), 0145 (25 % de l'armée au plus) et 0249 (la rancune des Spécimens, une autre règle).

## Contexte

Les essences d'un héros ne venaient que des coffres. Le propriétaire, mot pour mot, le 28/12/2026 :

> « On doit donc augmenter le drop des essences. Par exemple attaquer un nouvel ennemi devrait en donner. / Se venger d'un attaquant pourrait en
> donner plus des idées ? »

Question posée ensuite : « Es-tu d'accord pour ces quatre gains, versés au héros que le joueur choisit de suivre ? » Sa réponse :

> « Oui aux essences et oui à « Finir » pour les troupes »

La seconde moitié de la phrase répond à une autre question, sur les troupes.

## Décision

| Combat                                      | Essences | Par jour |
| ------------------------------------------- | -------- | -------- |
| se venger d'un attaquant dans les 24 heures | 4        | 1 fois   |
| vaincre le Léviathan                        | 3        | 1 fois   |
| battre un ennemi nouveau                    | 2        | 2 fois   |
| repousser une attaque                       | 1        | 2 fois   |

1. **Tout va au héros que le joueur suit.** Aucun tirage au sort, rien par troupe tuée, rien entre amis.
2. **Jamais deux fois pour le même rival**, sauf la vengeance.
3. Les nombres vivent dans `packages/data/src/fight-essences.ts`. Le schéma refuse un gain plus fort que la vengeance.

## Les choix de Claude, tous à confirmer

**Le héros suivi**

- **Il se choisit et se change à tout moment**, sans attente ni perte : les essences déjà versées restent au héros d'avant. L'ordre est `followHero`.
- **Sans héros choisi, les essences attendent**, sans limite de temps. Au premier choix, tout est versé.
- **Un héros déjà trouvé peut être suivi** : ses essences paient ses étoiles (ADR 0173).
- **Rien de trop** : un héros reçoit au plus de quoi atteindre cinq étoiles. Le surplus attend. Un héros plein ne peut plus être choisi.
- **Un Mythique ne se suit pas.** Ses 500 essences et « jamais un Mythique par les essences » restent vrais. C'est une donnée, `highestRarity`.

**Ce qui compte**

- **Une vengeance** : attaquer et battre celui qui vous a attaqué, qu'il ait gagné ou perdu. L'attaque doit **partir** dans les 24 heures ; le retour peut
  être plus tard. Perdue, elle peut se retenter. Gagnée et payée, elle est soldée. Gagnée un jour où la vengeance du jour est déjà
  payée, elle ne paie pas et **reste due** : la reprendre le lendemain paie, si le départ tient encore dans les 24 heures. S'il attaque à nouveau pendant
  le trajet, cette attaque-là reste à venger. Ne compter que les attaques subies aurait vidé la règle : un joueur présent en
  subit moins d'une par saison, et en repousse 43.
- **Une seule règle dit si une vengeance paiera** : `revengeDue`, dans `core`, lue par l'écran et par le robot. Elle compte au jour du **retour**, comme le
  moteur, et tient la place du jour pour prise dès qu'une autre vengeance est en route. Ainsi, rien n'est promis qui ne sera payé, sauf au bord du jour : attraper la bulle
  ou un combat humain réglé en retard décale un retour.
- **Le rival se reconnaît à la marque prise au départ** : si sa place change de joueur ou si la foule est illisible au retour, c'est bien lui qui est soldé.
- **Un héros suivi puis dévoré retrouve de la place** : les essences qui attendaient lui sont versées aussitôt.
- **Une attaque repoussée** : une fois par rival et par saison. Celle d'un humain doit valoir au moins la moitié de la défense, le seuil des
  combats « égaux » qui existe déjà (`evenForcePercent`). Celle d'un Spécimen compte toujours : il ne triche pas.
- **Un ennemi nouveau** : la définition du jeu (ADR 0080), celle de l'accélérateur gagné. Le troisième du jour ne paie pas, et ne paiera plus.
- **Le Léviathan** : la chasse gagnée, à son retour. Repousser sa frappe ne compte pas.
- **Un même combat peut payer deux gains** : se venger d'un ennemi nouveau donne 6.
- **Le jour** est le jour de saison du combat ou du retour, à l'instant exact. Une absence rattrapée d'un coup donne la même chose que le temps vécu.

**L'ouverture : palier 8, jour 5** (table des déblocages, ordre `followHero`). L'ennemi nouveau n'est reconnu qu'au palier 7, déjà chargé ; le
palier 8 est le plus léger. Avant, rien n'est gagné, noté ni montré (B-23).

**La triche**

- **Amis** : aucun gain, d'aucun côté, et l'attaque n'ouvre pas de vengeance. La base répond si les deux joueurs ont été amis **à un moment de la
  saison** : rompre avant d'attaquer ne sert à rien. La réponse vient avec chaque attaque due (`attaques_dues`, champ `friends`), sans appel de plus (B-12). Le serveur la pose
  sur l'attaque avant le combat, et cette vengeance-là est soldée sans être payée.
- **Attaque vide pour se faire repousser** : sous la moitié de la défense, ni « repoussée », ni vengeance ouverte.
- **Complices qui ne sont pas amis** : accepté et borné. Deux complices qui s'attaquent chaque jour gagnent chacun la vengeance du jour, 4 essences,
  comme un joueur honnête qui se venge d'un Spécimen. Le reste ne paie qu'une fois par rival.

**Le rapport** garde les gains par source, le héros qui les a reçus et la part qui attend. **La mesure d'usage** (C-17) compte les essences par source
(`essences:revenge`…), celles qui attendent un choix (`essences:waiting`), les choix (`hero:followed`) et les héros formés par les combats
(`hero:byFights`), en totaux par saison, sans le joueur.

## L'écran (choix de Claude, à confirmer)

**Suivre un héros**

- **Un bouton « Suivre » sur la fiche du héros**, sous ses essences : c'est là qu'elles se lisent. Une fois touché, la coche et « Suivi »
  prennent sa place, même taille, et rien ne bouge, que le héros soit trouvé ou à trouver.
- **Pas de bouton pour arrêter de suivre** : en suivre un autre suffit. Aucune confirmation, puisque rien ne se perd.
- **L'écran répond tout de suite**, sans attendre le serveur. S'il refuse, « Suivre » revient avec « Choix refusé. Réessayez. », sous
  les boutons. Si le héros s'est rempli sur un autre appareil, la fiche dit qu'il a de quoi gagner toutes ses étoiles.
- **Un point jaune quand des essences attendent** : sur la Cellule, la porte de la collection, puis « Suivre ». Celui du chemin s'éteint au toucher (`game/followWait.ts`) et ne
  revient que si d'autres essences arrivent. La phrase de la collection dit combien attendent ; après le choix elle nomme le héros, à la même place.
- **Les quatre gains et leur compte du jour ouvrent le « ? » de la fiche**, avant les icônes, jamais dessus. Le Léviathan n'y paraît qu'au palier qui ouvre sa chasse (9).
- **Un Mythique** n'a ni bouton ni gains : son « ? » dit qu'il se trouve dans les coffres. Un héros plein dit d'en suivre un autre.

**Les combats**

- **La fiche d'un rival à punir** dit « Vengeance : encore 5 h 00, +4 essences ». « D'ici 5 h 00 » se lisait comme une heure de la journée.
- **Le rapport d'une attaque reçue** propose « Se venger : +4 essences » et le temps qui reste. Il ouvre la fiche du rival sur la carte ; rien ne part sans choisir ses troupes.
  Rien n'est proposé quand `revengeDue` ne doit rien, ni contre un rival qu'on ne peut pas attaquer maintenant : hors de portée, allié, au repos,
  à l'abri, trop faible ou trop attaqué. Dès qu'il se rouvre, la vengeance se propose à nouveau, si les 24 heures ne sont pas passées.
- **Ami, pas ami, on ne sait pas** : l'écran le demande à la page des amis. Un ami : rien n'est promis. Page pas encore arrivée ou en panne : le temps
  seul, jamais le gain. **Limite acceptée** : être attaqué, devenir amis puis rompre dans les 24 heures laisse la promesse à l'écran, alors que le
  combat ne paie rien. L'appareil ne connaît pas les amitiés finies, et la perte est de 4 essences au plus.
- **Le rapport** les montre sous le butin en une ligne, comme le bilan des coffres (G-60) : le médaillon du héros, l'icône des essences, le total. Le « ? » nomme l'icône, qui
  ressemble à celle des cellules filles. **La carte courte**, écrite en mots, garde une ligne par gain : la raison s'y lit.
- **Sans héros suivi**, les deux disent « Essences en attente au Symbiosome », puis les gains : c'est une absence dite.
- **« Rival », jamais « ennemi »** (G-34), aussi pour l'accélérateur gagné contre un nouveau rival.
- **Le « ? » d'un héros dit aussi ce qui ne paie pas** : un rival déjà repoussé, et l'attaque d'une espèce humaine sous la moitié de la défense.
- **Un ami** : une phrase sur sa fiche, dans la page Amis et sur sa fiche de rival. Cette dernière demande la page des amis, au plus une fois toutes les 30 secondes.

**La fête sans coffre.** Un héros formé par les combats a la fête des coffres (ADR 0139), sans l'œuf, avec « Formé par vos combats », la croix et un seul bouton. Un toucher la calme ;
une fois posée et lue, un toucher la ferme (G-17). Elle attend que les autres fenêtres soient fermées, et vient au retour du joueur s'il était absent. À fêter : les héros de `formed`, dans la
sauvegarde, moins ceux déjà fêtés sur cet appareil. Un héros sorti d'un coffre n'y est jamais. Au premier passage de la saison sur un appareil, les héros déjà formés sont tenus pour fêtés.
**Limites** : la fête se revoit une fois sur un autre appareil qui connaissait déjà la partie ; si l'appareil ne peut plus écrire, elle revient une fois à chaque chargement de la page.

Sur l'appareil, deux clés (F-19) : `o27.suivre-vu.v1` et `o27.fetes-vues.v1`, chacune liée à la partie et à la saison. Deux gestes comptés de plus : `revengeGo` et `heroFormed`.

**L'essai** : `node scripts/essais/essences-au-combat.cjs <adresse> [dossier] [langue] [scène] [largeur]`, trente-quatre scènes dans un vrai navigateur, à 320, 375, 412 et 1280 px. Le jeu se lance avec
`VITE_SERVER=on` ; le serveur est imité, et le site en ligne est bloqué.

## Sauvegarde 51

`heroes.essences`, `avenges`, `friend` et `foe` (la marque du rival humain) sur une attaque en route, `essences` sur un rapport : tous facultatifs, écrits seulement s'ils
existent. Dans `heroes.essences`, `formed` liste les héros formés par les combats cette saison, un nom par héros au plus : la fête s'y lit, sans la deviner. Une partie
plus ancienne ne change que de numéro ; ces champs y sont ignorés.

**La 50 est réservée à `debut-sans-attente`**, qui sort avant. Rien ici ne dépend de la version 50. Fusion essayée à blanc avec sa tête `83811543`, deux
endroits se contredisent :

- `save-version.ts` : garder 51 ;
- `loot.ts`, `isNewFoe` : garder les deux, `allBoostsOpen(state.tier) && !state.beatenRivals.includes(raidMark(state, raid))`.

Le test qui relit l'exemple figé de la 50 à l'identique devra le comparer à `renumbered(SAVE_V50, 50)`, comme ici pour la 49.

La migration `20261228000001` ajoute un champ à la réponse de `attaques_dues` et ne touche aucune table. Elle passe avant le serveur, qui refuse une réponse sans ce champ ;
l'ancien serveur l'ignore.

## Mesures

**À remesurer, le tableau et tout ce qui en découle.** Ces chiffres viennent d'un robot qui allait chercher des essences même quand aucune étoile ne les attendait, et qui ne chassait que le Léviathan
qui le menace : 3 essences par saison, quand un joueur peut en vaincre un par jour où qu'il soit dans ses eaux. Le robot est corrigé depuis ; les endroits à remplir portent « [à mesurer] ».

Essences par saison. « Sans chercher » : le robot attaque comme avant. « En cherchant » : il va d'abord se venger, puis voir un ennemi nouveau, tant que
le pillage paie.

| Rythme                     | sans chercher | en cherchant | 100 essences, en cherchant |
| -------------------------- | ------------- | ------------ | -------------------------- |
| grand pilleur (6 attaques) | 114           | 179          | jour 17                    |
| dix visites (2 attaques)   | 74            | 165          | jour 18                    |
| quatre visites (1 attaque) | 49            | 125          | jour 22                    |
| deux visites (2 attaques)  | 70            | 168          | jour 18                    |
| dix visites, jamais        | 21            | 21           | jamais                     |
| une visite, jamais         | 19            | 19           | jamais                     |

Huit mondes ; quarante pour « en cherchant » du grand pilleur, de dix et de deux visites. Le détail est dans `docs/equilibrage/journal.md`.

**L'objectif est tenu à moitié**, à redire avec le Léviathan du jour, que tous les joueurs peuvent chasser : dix visites sans se venger, [à mesurer]. Le gros attaquant réunit bien 100 essences. Le joueur normal en a la moitié **seulement s'il ne cherche pas** : dès qu'il pense à se
venger, il fait presque comme le gros attaquant (92 %). Chacun reçoit une ou deux attaques par jour, et une seule vengeance par jour suffit : 75 essences
sur la saison.

**Former un Légendaire n'arrive presque jamais par les combats : les coffres sont passés avant.** Tous les robots ont leur premier Légendaire
au jour 11 au plus tard, le plus souvent dès les premiers jours (le garanti du 50ᵉ coffre). Les essences paient donc des étoiles, où l'ambre manque avant elles, ou bien un Mythique tient
la place : 0,3 à 0,4 étoile de plus avec deux attaques par jour ou plus, 0,1 avec une seule.

**Ce qui tient.** Le grand pilleur bat le joueur à dix visites dans toutes les rencontres et reste plus puissant dans les 40 mondes ; de même contre
qui n'attaque jamais (8 mondes). Un héros pèse 19 % de l'armée au plus. `pnpm test:mondes` : 36 contrôles sur 36.

**Les fins tardives.** Les huit mondes du contrôle respectent les bornes « un monde sur huit au plus » (ADR 0145, 0240 et 0247), sans marge. Sur 40 mondes, le grand pilleur finit au jour 25
dans [à mesurer], sort des eaux au jour 26 dans [à mesurer], et dix visites finissent au jour 25 dans [à mesurer] ; avant les essences : 3, 3 et 1.

**Un contrôle a cassé, et le propriétaire a tranché.** Dans la partie témoin (monde 27, dix visites), une saison permet de payer 39 étoiles de héros ;
`packages/bots/src/human.test.ts`
en permettait 38, une limite acceptée le même jour (ADR 0250) et déjà touchée sans les essences. 82 essences suffisent à la passer, comme 146 ou 164 : baisser une valeur ne la rend pas.
Ce compte est celui du robot, qui suit surtout des Légendaires ; un joueur qui suit des héros moins rares, dont l'étoile coûte moins d'essences, peut en payer quelques-unes de plus.
Dans les huit autres parties, 37 à 44 étoiles avant, 39 à 46 après. Question posée au propriétaire le
28/12/2026 : « Es-tu d'accord pour que cette limite passe de 38 à 39 étoiles de héros par saison ? » Sa réponse :

> « Oui pour les 39 étoiles et oui à la détection des robots »

La seconde moitié de la phrase répond à une autre question. **La borne passe à 39 dans le monde 27, et elle seule.**

**Une seule autre valeur proposée, pas codée : 3 essences pour une vengeance au lieu de 4.** Elle donnerait 160, 146, 108 et 150. Elle retire là où il y a trop,
mais la vengeance ne ferait alors qu'égaler le Léviathan, ce que le schéma refuse aujourd'hui. Elle n'atteint pas « la moitié » non plus, et aucune valeur seule ne le peut : les
plafonds par jour se remplissent avec deux attaques. Conseil de Claude : garder 4, puisque la puissance ne bouge pas.

## Ce qui reste ouvert

- **L'essai de la base** ne tourne qu'en CI : la nouvelle `attaques_dues` n'a pas été jouée sur ce poste.
