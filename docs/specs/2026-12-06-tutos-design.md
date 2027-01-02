# Les tutos — conception

Date : 2026-12-06 · Décision : ADR 0068 · Plan : `docs/plans/2026-12-06-tutos.md`

> **Changé en partie par les ADR 0279 et 0284 (01/01/2027).** Le tuto « Récolter » est retiré :
> toucher la cellule ne donne plus rien. Un départ guidé remplace la suite des premiers tutos, et l'annonce des gènes vient
> au palier 4, après lui. Les chapitres du catalogue suivent la table de déblocage de `data`.

Le jeu apprend en faisant jouer, pas en faisant lire. Un tuto par mécanique : une ligne
d'objectif, le jeu montre le geste, deux phrases « À savoir » à la fin. Rien ne bloque, tout se
passe. L’aide (la bouée en haut de l’écran, « ? » avant l’ADR 0089) rassemble les questions fréquentes et tous les tutos, à rejouer.

Le tuto « Le compagnon » n'existe plus depuis l'ADR 0170 (23/12/2026).

## 1. Ce qu'on remplace (mesuré le 06/12/2026 sur `main` 553c0d5)

| Ce qui s'ouvre                                    | Quand                              | Texte                    |
| ------------------------------------------------- | ---------------------------------- | ------------------------ |
| L'annonce du palier (`unlock.N`), fenêtre         | à chaque palier, 12 fois           | 9 à 58 mots              |
| Une fiche « Nouveau » par nouveauté (`guide.*`)   | à la suite de l'annonce, 39 fiches | 14 à 85 mots             |
| « Les mots du jeu », ouverte d'office             | au palier 1                        | 228 mots                 |
| « Le guide » derrière la bouée (l’aide, ADR 0089) | à la demande                       | les 39 fiches à la suite |

- Toute la saison : 51 fenêtres, 1 550 mots.
- La première session a été jouée par un parcours automatique, sur la partie d'essai locale
  (×600, sans serveur), en téléphone 375 × 812, jusqu'au palier 4. Ses fenêtres d'explication,
  recomptées depuis les textes de `data` (titre et texte de `unlock.1` à `unlock.4`, des fiches
  `guide.<id>` de ces paliers, et « Les mots du jeu ») : 18 fenêtres et 685 mots, une touche
  chacune pour la fermer. Au palier 4, l'annonce est suivie de 6 fiches : 188 mots d'affilée.
  À 200 mots par minute, cela fait environ 3 minutes et demie de lecture.
- La page montrée au propriétaire disait 20 fenêtres et 845 mots : c'était un premier compte
  fait à l'écran, que les textes ne redonnent pas. Le recompte ci-dessus fait foi.
- Outils et captures, hors du dépôt : `capture\tutos\` (`outil\parcours.cjs`, `avant\`).

## 2. Ce que voit le joueur

- **L'accueil** (ADR 0235). À la naissance de la cellule, une petite fenêtre montre la petite cellule du
  guide et deux phrases courtes. « Je te suis » la ferme et lance le guide. « Non merci » coupe tout le
  guide, pour cette saison et les suivantes ; dans l'aide, chaque tuto se lance encore à la main.
- **L'objectif.** Il se lit dans l'icône « Tuto en cours », dans la barre du haut, à gauche de la
  bouée (ADR 0085, ADR 0128). Elle s'ouvre d'elle-même à chaque nouvel objectif, sauf si elle
  cacherait l'élément montré, et sans jamais fermer un autre repère que le joueur lit ; ouverte
  d'un toucher, elle reste, et « Passer » avec elle ;
  son icône porte l'étape (« 2 / 3 »). L'objectif porte, en légende, « Chap. II · Objectif »
  et les gestes qui restent (● ○, ou « 3 / 10 »), puis l'objectif en une ligne et « Passer ».
- **Le cadre et le guide** (ADR 0092, ADR 0137, ADR 0235). L'élément à toucher porte lui-même son cadre : un
  double filet épais de bleu de Prusse, qui respire doucement (son encre pâlit puis revient) ;
  sur la planche noire, le bleu de la planche. Une petite cellule pleine, de la couleur
  de la signature, sur un détour de nuit, avance et recule vers l'élément ; sa place dépend de lui
  (`charte-ecrans.md`) ; touchée, elle file en laissant trois
  bulles, puis reparaît si l'élément est encore à toucher. Cadre et guide défilent avec l'élément : rien n'est mesuré pour
  les dessiner, ils ne peuvent ni traîner ni passer sur l'en-tête. Ils ne captent aucun
  toucher : tout l'écran reste jouable, sans voile. Rien ne clignote ni ne grossit, et
  « Réduire les animations » laisse fixes le cadre et le guide (charte, § 8). Quand l'élément visé n'est
  pas entièrement visible (sous le bord d'une fiche d'organite, qui ne monte qu'à mi-écran, ou
  plus bas dans la page, sous la barre des onglets), l'écran défile une fois pour le ramener au
  milieu ; déjà visible, rien ne bouge. Puis le joueur garde la main pour faire défiler.
- **La carte « À savoir ».** En bas de l'écran, au-dessus de la barre des onglets, une ou deux
  phrases, légendées « ✓ Fait · À savoir », et un bouton discret « Compris ». Elle s'efface sur
  « Compris » ou au premier toucher ailleurs. Elle ne bloque rien. Un tuto fini pour la première
  fois y ajoute une ligne « Récompense » : l'icône et le nombre de chaque ressource reçue
  (ADR 0070).
- **Sans carte** (ADR 0176). Les tutos de `CARDLESS_TUTORIALS` (`packages/data/src/tutorials.ts` :
  « Ouvrir un coffre », « Lire un rapport », « Espionner ») finissent sans elle. Leur récompense
  s'envole vers les compteurs et se dit à voix haute, quand l'écran est libre depuis une seconde
  (`game/tutorialQuiet.ts`) ; page rechargée ou jeu fermé, elle attend.
- **L’aide (la bouée).** La page « Aide » remplace « Le guide ». En haut, les questions fréquentes : une
  ligne par question, la réponse s'ouvre dessous. Plus bas, les tutos chapitre par chapitre,
  dans l'ordre :
  - une coche au trait pour un tuto fait, avec « Rejouer » ; le nom d'un tuto sans carte se déplie sur son
    explication (ADR 0176) ;
  - un carré garance pour un tuto pas encore fait, avec « Commencer » ;
  - un chapitre pas encore ouvert ne montre que son numéro et sa date (« VI · · · s'ouvre au
    jour 2 »), ou « en jouant » quand il s'ouvre par un geste et non par une date. Rien n'est
    dévoilé avant l'heure (règle F-03).

  Un carré garance sur la bouée compte les tutos pas encore faits que l’aide n’a pas encore
  montrés : ouvrir l’aide l’efface, il revient seulement pour un tuto nouveau (ADR 0137).

- **Disparaissent :** l'annonce de palier, les fiches « Nouveau », « Le guide » et l'ouverture
  d'office de « Les mots du jeu », qui reste dans « Ma partie », entrée « Les mots du jeu » (ADR 0068 ; ADR 0098, point 7).
- **Le vocabulaire ne change pas.** Sans l'ouverture d'office, le joueur n'est plus invité à
  choisir : il garde les vrais termes, comme le jeu le fait déjà quand rien n'est choisi
  (`docs/CONCEPT.md`, « Le ton », décision du propriétaire du 24/11/2026). Les mots simples se
  choisissent dans « Ma partie », entrée « Les mots du jeu » (ADR 0098, point 7). Mais la section « Ce qui a bien marché dans le brouillon (à garder
  comme intention) » du même document dit : « Le vocabulaire « mots simples » par défaut,
  termes scientifiques en option. » Cette contradiction est au propriétaire de la trancher ; ce
  chantier ne la tranche pas.

## 3. Les règles du système

1. **Un tuto par mécanique.** La table des tutos (`packages/data/src/tutorials.ts`) dit, pour
   chacun, ce qu'il apprend : des éléments de la table de déblocage. Son chapitre est le palier
   de son premier élément. Un tuto qui n'apprend aucun élément de la table dit son chapitre
   lui-même : c'est le cas de « Lire un rapport » (chapitre VI, palier 5, comme le guide actuel
   le plaçait à la main) et d'« Aider un allié » (chapitre X, palier 9). Un test
   (`packages/data/src/tutorials.test.ts`) vérifie que chaque élément de la table de déblocage a un tuto, et un seul
   (`cell` et `sugarCounter`, là dès la naissance, sont ceux du tuto « Récolter »), et qu'un
   tuto sans élément a son chapitre. C'est ainsi que les fourches des 27 chemins (ADR 0066)
   auront le leur.
2. **Un tuto, ce sont des étapes.** Il y en a deux sortes :
   - **être à un endroit** : un onglet et sa rubrique. L'étape est faite tant qu'on y est :
     si l'on s'en va, elle redevient l'étape en cours et le cadre se pose sur l'onglet, puis la
     rubrique ;
   - **toucher un repère** : un élément de l'écran, une ou plusieurs fois (« 3 / 10 »).
     `data` nomme le repère ; l'interface seule sait où le trouver
     (`packages/client/src/game/tutorialMarks.ts`), le plus souvent par la marque de test déjà
     posée sur l'élément. Un bouton éteint ne se touche pas : le tuto attend, et le
     bouton dit à côté ce qui manque (règle F-03).

   Quand le repère visé n'est pas à l'écran, le cadre se pose sur le chemin qui y mène : une étape
   peut nommer, dans l'ordre, les repères à chercher à sa place (`via`), par exemple
   l'organite dont la fiche porte le bouton. Depuis le lot 3 (ADR 0104, décision 6B ; ADR 0107),
   un niveau de cellules filles se recherche au Réticulum : « Cellules filles, niveau 2 » mène à
   Évoluer · Cellules filles, sur le bouton « Rechercher le niveau 2 » (repère `rankResearch`) ; tant
   qu'un organite manque, le refus du bloc des niveaux le nomme, et le cadre passe par son lien
   (`rankMissing` : ce refus-là seulement, pas celui de la fiche du pouvoir militaire juste
   au-dessus), puis par le bouton de sa fiche
   ouverte (`openSheetAction`, jamais celui de la tête de la page). « Des cellules filles
   plus puissantes » mène au même endroit, où les niveaux suivants se recherchent un à la fois.
   « Attaquer un rival » et « Espionner » n'entourent jamais un rival qu'on ne
   peut pas attaquer : un allié, un organisme encore sur ses gardes, ou une espèce humaine
   qu'un garde-fou protège, trop jeune par exemple (`outOfReach`, dans
   `packages/client/src/game/blocked.ts` ; demandes du propriétaire du 10/12/2026). Si aucun
   des six voisins ne s'attaque, le cadre attend, et le tuto se passe. Tous les autres sont
   encadrés ensemble : le guide sur le premier, un cadre fixe sur chacun des suivants
   (`SHOWN_TOGETHER`, ADR 0241).

   **Certains tutos finissent aussi par ce que fait le jeu**, où que le joueur l'ait fait
   (demande du propriétaire du 10/12/2026). La table `DONE_BY` de
   `packages/client/src/game/tutorialRun.ts` dit, pour ces tutos, quels événements du jeu les
   finissent. L'écran les reçoit par `store.onEvents`. « Ouvrir un coffre » finit par trois
   ouvertures :
   - un coffre de quête (`chestOpened`) ;
   - un coffre gardé ouvert par le joueur (`rewardOpened` sans `auto`) ;
   - le cadeau d'alliance (`allianceGift`).

   Un coffre ouvert tout seul, parce que trop attendaient, ne compte pas : ce n'est pas un
   geste du joueur. Seul le tuto en cours est concerné : un coffre ouvert avant que le tuto ne
   commence ne le fait pas d'avance. Un tuto fini ainsi se retient et se compte comme les
   autres (`tutoOk<Id>`, le temps du premier geste), et la récompense de l'ADR 0070 tombe ;
   ce tuto-là n'a plus de carte (ADR 0176).

   **D'autres tutos ont un but qui se lit dans la partie** (`packages/client/src/game/tutorialGoals.ts`,
   observations de jeu du 19/12/2026 : le tuto demandait de bâtir le Ribosome déjà en
   chantier). Ouvrir un coffre d'arrivée, bâtir, muter, bâtir le Ribosome, monter le Noyau,
   envoyer une récolte, faire naître, chasser, la récolte automatique, la file des chantiers,
   attaquer (sa première attaque de la saison partie, même rentrée ou annulée, jamais une
   attaque subie : `firstRaidDone`, ADR 0241), la nuit, rechercher le
   niveau 2 : dès que l'état du joueur montre le but atteint
   (en chantier, en file, bâti, parti…), le tuto est fini, qu'il soit en cours ou qu'il
   commence. Deux tutos finissent aussi par un événement de `DONE_BY`, comme le coffre :
   « Espionner » à l'envoi d'une sonde (`rivalSpied`, ou `rivalSpyFailed` quand elle est
   perdue : l'état ne garde que les espionnages réussis, et les oublie à l'expiration) ;
   « Attaquer » au départ d'un pillage (`raidSent`). Un tuto qui commence déjà fait est compté fini
   sans temps du premier geste ; « À savoir » et la récompense viennent comme pour les autres.
   À l'inverse, ses gestes faits sans que le but le soit (le bouton d'une autre fiche, un ordre
   refusé) ne le finissent pas : il revient à son dernier geste. Un tuto rejoué depuis l'aide se
   refait geste par geste.

3. **Un seul tuto à la fois, dans l'ordre des chapitres.** La table est rangée par chapitre, et
   le prochain tuto est toujours le premier qui reste, même quand le palier suivant s'ouvre
   avant que les tutos du chapitre d'avant soient faits. Le
   premier tuto d'un chapitre qui s'ouvre démarre aussitôt que l'écran est libre (pas de page
   de titre, de résumé du retour ni de fenêtre). Les autres attendent `TUTORIAL_GAP_MS`,
   environ une minute de jeu, après la fin du précédent. Un tuto qui ne peut pas encore se faire
   laisse passer les suivants et vient plus tard : celui du niveau 2 des cellules filles attend que
   sa recherche puisse partir (ADR 0200). Après un tuto sans carte, le suivant
   vient toujours après la récompense (ADR 0176). Il n'y a
   plus de suite de fenêtres. Aucune fenêtre ne laisse démarrer un tuto : celui des
   gènes attend que l'annonce du palier 2 soit fermée (ADR 0162). Le cadre ne se pose jamais sur un élément qu'une fenêtre ouverte recouvre.
4. **« Passer »** arrête le tuto ; il reste « à faire » dans l’aide (la bouée). Rejouer un tuto fait ne
   change pas son état.
5. **Ce que l'appareil retient** : les tutos faits et passés, la saison, ceux finis une saison
   d'avant (« J'ai déjà joué »), et les récompenses encore dues (`owed`, ADR 0082 et 0176), sous la
   clé `o27.tutos.v1` (règle F-19). Le refus du guide y est aussi (`refused`, « Non merci »). L’accueil a sa
   clé, `o27.accueil.v1` : la réponse est attendue ou donnée (ADR 0235). La première fois, un joueur déjà avancé ne reçoit pas tous les tutos d'un coup : ceux
   des chapitres passés comptent comme faits, comme le faisait le guide.
6. **Les textes** sont dans `data`, en français et en anglais :
   - `tuto.<id>.title` (le nom dans l’aide (la bouée)) ;
   - `tuto.<id>.goal` (une ligne, 8 mots au plus) ;
   - `tuto.<id>.know` (25 mots au plus) ;
   - `chapter.<palier>.name`, `faq.<id>.q` et `faq.<id>.a`.

   Un test (`tutorials.test.ts`) borne ces longueurs. Un chiffre d'équilibrage n'est jamais
   écrit dans un texte : il y entre par un trou nommé (`{harvests}`, `{energyMax}`…), rempli
   depuis `BALANCE` ou la table de déblocage, avec les mêmes trous en français et en anglais
   (règle B-24). `{o:…}` et `{r:…}` prennent le nom d'un organite ou d'une ressource, dans les
   mots choisis par le joueur.

7. **Aucune règle de jeu dans l'interface** (F-01) : le tuto ne décide de rien, il montre. Un
   ordre passe par le magasin comme d'habitude.
8. **La récompense** (ADR 0070). Un tuto fini pour la première fois envoie l'ordre
   `claimTutorial`. Le moteur la donne une fois par tuto et par saison, et retient les tutos
   récompensés dans l'état du joueur. Il ne donne une ressource qu'à partir du chapitre où son
   compteur s'ouvre. Il la divise par deux (`TUTORIAL_REWARD_STEP`) pour chaque chapitre avant
   celui des quêtes du jour, où elle vaut un demi-coffre de quête (`TUTORIAL_REWARD`).
   L'appareil ne la demande pas pour un tuto passé ou rejoué ; le serveur ne sait pas si le
   tuto a été fait (risque accepté et borné, ADR 0070).

## 4. Le catalogue

Les 37 tutos, avec leurs textes du 06/12/2026 ; ceux des niveaux de cellules filles (chapitres V et XI) sont ceux du lot 3, du 14/12/2026. Ils sont dans `data` depuis TU-02
(`packages/data/src/tutorials.ts` et `i18n/*/tutorials.ts`) : c'est `data` qui fait foi. Le chapitre est le palier, le numéro romain est le
palier plus un. Les trous restent tels quels : `{harvests}` vient de la table de déblocage (le
nombre de touchers qui ouvre le palier 1) ; `{energyMinutes}`, `{energyMax}`,
`{h:nightHours}`, `{lineageGenes}` et `{adaptedGenes}` viennent de `BALANCE` ; `{o:…}` et
`{r:…}` sont des noms d'organites et de ressources ; `{h:nightHours}` écrit un nombre d'heures
de `BALANCE` en durée (« 8 h 30 », depuis l'ADR 0240). Aucun réglage n'est écrit en lettres
(« deux », « double »…) : un test (`tutorials.test.ts`) le vérifie. Le chiffre de « de niveau 2 »
et de « niveau 2 des cellules filles » est un nom, et le « 1 » de « 1 toutes les » est l'unité,
pas un réglage. Les textes disent « niveau » des cellules filles, jamais « rang » (ADR 0107).

Quelques objectifs ont été resserrés depuis la page montrée, pour ne demander que ce que le
joueur peut faire tout de suite :

- « Récolter » compte des touchers, car un toucher rapporte une fraction d'ATP ;
- « Migrer », « Un prédateur » et « Le compagnon » montrent où aller au lieu d'exiger le geste
  entier ;
- « Une deuxième ressource » suit le jeu actuel, où le Ribosome fabrique les briques. Elle vient
  avant « Monter le Noyau » : l'amélioration du Noyau demande des briques, et rien d'autre n'en
  fabrique encore.

Une étape vers un bouton de fiche passe d'abord par l'organite qui la porte (`via`, section 3).

| Ch.  | Tuto                                | Objectif                                       | À savoir                                                                                                                                                  | Étapes                                                                                                     |
| ---- | ----------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| I    | Récolter                            | Touchez la cellule : récoltez {harvests} fois. | {r:sugar} : le carburant de votre cellule. Chaque toucher en récolte.                                                                                     | Cellule → la cellule ×{harvests}                                                                           |
| II   | Construire un organite              | Construisez votre premier organite.            | Chaque organite a un rôle. Le chiffre vert dit ce que vous gagnez par minute, même absent.                                                                | Cellule → un emplacement libre → le bouton de la fiche                                                     |
| II   | Enchaîner les chantiers             | Lancez un chantier, puis un autre.             | Ils démarrent seuls l’un après l’autre, même en votre absence.                                                                                            | Cellule → un emplacement libre ou le Noyau → le bouton de la fiche ×2                                      |
| III  | Choisir vos gènes                   | Prenez vos premiers gènes.                     | Ils valent pour toute la saison et changent l’allure de votre créature.                                                                                   | Évoluer → deux gènes → Prendre ces 2 gènes → Prendre pour toujours                                         |
| III  | Une deuxième ressource              | Construisez l’organite {o:ribosome}.           | Il fabrique les {r:bricks}, que demandent les grands organites.                                                                                           | Cellule → Ribosome → le bouton de la fiche                                                                 |
| III  | Monter le Noyau                     | Montez le {o:nucleus} d’un niveau.             | Aucun organite ne dépasse le niveau du {o:nucleus}. Montez-le d’abord.                                                                                    | Cellule → Noyau → le bouton de la fiche                                                                    |
| IV   | Envoyer une récolte                 | Envoyez une récolte depuis la carte.           | Une récolte coûte de l’énergie, qui revient toute seule.                                                                                                  | Carte → un lieu → Envoyer                                                                                  |
| V    | Faire naître une cellule fille      | Faites naître une cellule fille.               | Elles chassent, attaquent et défendent. Chacune mange sur vos réserves.                                                                                   | Cellule → Faire naître                                                                                     |
| V    | Chasser une proie                   | Chassez une proie de la goutte.                | La chasse rapporte des {r:proteins} : elles paient les mutations. Touchez la bulle pour aider.                                                            | Carte → une proie → Chasser                                                                                |
| V    | Ouvrir un coffre                    | Réussissez une quête, ouvrez son coffre.       | Chaque jour, de nouvelles quêtes. Leurs coffres de héros attendent dans le {o:symbiosome} ; un coffre oublié la veille, dans la {o:vacuole}.              | Quêtes → un coffre prêt                                                                                    |
| V    | Récolter sans y penser              | Activez la récolte automatique.                | Vos expéditions repartent seules tant qu’il reste énergie et place.                                                                                       | Carte → récolte automatique                                                                                |
| V    | Cellules filles, niveau 2           | Recherchez le niveau 2 des cellules filles.    | Chaque niveau de cellules filles demande des organites assez hauts, puis sa recherche. Ses cellules filles, plus puissantes, s’ouvrent alors.             | Évoluer · Cellules filles → Rechercher le niveau 2 (sinon : l’organite qui manque → le bouton de sa fiche) |
| VI   | Attaquer un rival                   | Attaquez le rival de votre choix.              | Votre attaque doit dépasser sa garde. Le bon type de cellule compte plus.                                                                                 | Récits · Rivaux → un rival → Attaquer                                                                      |
| VI   | Espionner                           | Espionnez un rival.                            | Plus vos {o:receptor} sont hauts, plus le rapport est précis.                                                                                             | Récits · Rivaux → un rival → Espionner                                                                     |
| VI   | Se défendre                         | Construisez l’organite {o:wall}.               | Une défense au moins égale à l’attaque la repousse. Après une attaque subie, vous êtes protégé un moment.                                                 | Cellule → Membrane → le bouton de la fiche                                                                 |
| VI   | Régler sa nuit                      | Réglez votre nuit.                             | Chaque jour, {h:nightHours} sans attaque. Attaquer met fin à la protection.                                                                               | Récits · Défense → la nuit                                                                                 |
| VI   | Lire un rapport                     | Ouvrez les rapports de combat.                 | Chacun dit les forces, les pertes et ce qui a fait la différence.                                                                                         | Récits · Rapports                                                                                          |
| VII  | Voir l’océan                        | Ouvrez l’océan.                                | Plus haut, tout est plus riche et mieux gardé. Les Spécimens numérotés sont des cellules du jeu.                                                          | Carte → Voir l'océan                                                                                       |
| VII  | Puiser dans un gisement             | Envoyez une récolte vers un gisement.          | Les gisements sont à tous : ils se vident, puis se remplissent. Arrivez tôt.                                                                              | Carte → un gisement → Envoyer                                                                              |
| VII  | Migrer                              | Voyez où votre cellule peut monter.            | Plus haut : plus de richesses, mais des voisins plus forts.                                                                                               | Carte → Migrer                                                                                             |
| VII  | Le calendrier                       | Ouvrez le calendrier.                          | Désormais, chaque ouverture a sa date : le calendrier la donne.                                                                                           | Carte · Calendrier                                                                                         |
| VIII | Votre rang                          | Trouvez votre rang.                            | Chaque jour sauf le dernier, votre ligue vous récompense.                                                                                                 | Saison · Classement                                                                                        |
| VIII | Le concours                         | Ouvrez le concours.                            | Un thème tous les {contestDays} jours. Avec au moins un point : un coffre aux {contestTop} premiers, des coffres de héros aux {contestChestTop} premiers. | Saison · Concours                                                                                          |
| VIII | Un prédateur                        | Trouvez un prédateur dans l’océan.             | Durs à battre, ils rapportent gros.                                                                                                                       | Carte → un prédateur                                                                                       |
| VIII | Les évolutions                      | Exprimez une évolution.                        | Le {o:nucleus} exprime des bonus durables pour votre cellule.                                                                                             | Évoluer · Évolutions → Exprimer                                                                            |
| IX   | Vos gènes                           | Ouvrez vos gènes.                              | Des gènes d’une même famille ouvrent une cellule fille de niveau 2, ce niveau une fois recherché. À {lineageGenes} : une lignée, et son avantage.         | Évoluer · Gènes                                                                                            |
| IX   | Le compagnon                        | Ouvrez la page du compagnon.                   | Apprivoisez un prédateur, partagez-lui vos gènes : il grandit, et sa forme en dépend.                                                                     | Évoluer · Compagnon                                                                                        |
| IX   | La recherche militaire              | Lancez une recherche militaire.                | Plus de force, moins de pertes. Chaque niveau coûte plus cher que le précédent.                                                                           | Évoluer · Cellules filles → Lancer                                                                         |
| X    | Les événements                      | Regardez les événements en cours.              | Ils secouent l’océan quelques heures : certains enrichissent, d’autres menacent.                                                                          | Carte · Événements                                                                                         |
| X    | Votre bannière                      | Donnez à une recherche d’alliance.             | Partout, les alliés sont en bleu, les neutres en blanc, les ennemis en rouge.                                                                             | Alliance · Technologies → Donner                                                                           |
| X    | Aider un allié                      | Aidez le chantier d’un allié.                  | Vos alliés aident aussi les vôtres. Le banc élit un chef.                                                                                                 | Alliance · Entraide → Aider                                                                                |
| X    | La Gazette                          | Ouvrez la Gazette du jour.                     | Chaque jour, ce qui s’est passé dans l’océan. Copiez-la pour la partager.                                                                                 | Saison · Gazette                                                                                           |
| XI   | Des cellules filles plus puissantes | Ouvrez la recherche militaire.                 | Chaque niveau de cellules filles demande des organites plus hauts que le précédent, puis sa recherche au {o:reticulum}, une à la fois.                    | Évoluer · Cellules filles                                                                                  |
| XII  | Votre espèce                        | Ouvrez la fiche de votre espèce.               | Son nom vient de ce que vous avez fait : gènes, zone, bannière.                                                                                           | Saison · Espèce                                                                                            |
| XII  | La crise                            | Ouvrez la crise.                               | Les mieux classés y perdent le plus. {adaptedGenes} gènes de la bonne famille réduisent l’effet.                                                          | la bande de la crise                                                                                       |
| XIII | La course à l’APEX                  | Ouvrez la course à l’APEX.                     | Depuis la zone éclairée, avec tous vos organites au niveau {apexLevel}.                                                                                   | Saison · APEX                                                                                              |
| XIII | Le Muséum                           | Ouvrez le Muséum.                              | En fin de saison, votre espèce y entre telle qu’elle est. Vos planches restent.                                                                           | Saison · Muséum                                                                                            |

## 5. Les questions fréquentes

Une question s'ouvre avec l'élément d'interface dont elle parle : son palier est lu dans la
table de déblocage, jamais recopié. Première liste, et l'élément de chacune :

- « Un mot m'échappe. » (dès le début), avec un lien vers « Les mots du jeu » ;
- « Combien dure une saison ? » (dès le début) ;
- « Que fait ma cellule quand je ne joue pas ? » (`productionRate`) ;
- « Un bouton est éteint. Pourquoi ? » (`buildSlots`) ;
- « Je ne gagne plus rien. Pourquoi ? » (`upgradeButton` : la réponse conseille d'améliorer) ;
- « Comment aller plus vite ? » (`upgradeButton`) ;
- « Je n'ai plus d'énergie. » (`energy`) ;
- « Mes cellules filles meurent. Pourquoi ? » (`troops`) ;
- « Peut-on m'attaquer ? » (`defense`) ;
- « Et si je pille un rival ? » (`defense`, ADR 0249) ;
- « Quand s'ouvre la suite ? » (`calendar`) ;
- « Que gagne-t-on au classement ? » (`leagues`) ;
- « Que gagne-t-on au concours ? » (`contest`).

Elles sont dans `packages/data/src/faq.ts`, leurs textes `faq.<id>.q` et `faq.<id>.a` dans
`i18n/fr/faq.ts` et `i18n/en/faq.ts`. Une réponse prend ses chiffres par les mêmes trous que
les tutos (`{seasonDays}`, `{energyMinutes}`…), jamais écrits en dur. La page « Aide » est
`client/src/ui/HelpSheet.tsx` ; ce qu'elle montre se décide dans `client/src/game/help.ts`.
« Rejouer » et « Commencer » lancent le tuto tout de suite, à la place de celui en cours
(`startFromHelp`). Le calendrier de la saison nomme désormais chaque ouverture par le nom de
son chapitre, puisque les titres de l'annonce de palier ont quitté le jeu.

## 6. Les mesures (règle C-17)

Ce sont des gestes comptés dans `usage_gestes`, par jour et par palier, sans joueur. Leur nom
n'a que des lettres (la base le vérifie). La base n'a rien à changer (ADR 0062). Ils se
lisent sur l'écran du gardien, dans sa partie « Tutos » (TU-02) : chaque tuto commencé, fini,
passé, puis le déroulé (étape passée, premier geste, « À savoir »). Ils ne seront comptés qu'une
fois les tutos à l'écran (TU-03).

| Geste                                                                 | Ce qu'il compte                                                                  |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `tutoGo<Id>`, `tutoOk<Id>`, `tutoNo<Id>`                              | un tuto commencé, fini, passé                                                    |
| `tutoNoStepOne`, `tutoNoStepTwo`, `tutoNoStepThree`, `tutoNoStepMore` | l'étape où l'on a passé                                                          |
| `tutoFirstFast`, `tutoFirstSoon`, `tutoFirstSlow`, `tutoFirstLate`    | du début du tuto au premier geste fait : moins de 5 s, 5 à 15 s, 15 à 60 s, plus |
| `knowQuick`, `knowCalm`, `knowLong`                                   | le temps passé sur « À savoir » : moins de 3 s, 3 à 10 s, plus de 10 s           |
| `tutoReplay`                                                          | un tuto rejoué depuis l’aide                                                     |
| `tutoReread`                                                          | l'explication d'un tuto sans carte, dépliée dans l’aide (ADR 0176)               |
| `tutoReward`                                                          | une récompense de tuto reçue (ADR 0070)                                          |
| `helpOpen`, `helpInTuto`                                              | l’aide ouverte ; ouvert pendant un tuto                                          |
| `helpOnBadge`                                                         | l’aide ouverte quand la bouée portait sa pastille (ADR 0137)                     |
| `faq<Id>`                                                             | une question fréquente ouverte                                                   |

Un tuto rejoué depuis l’aide n'est compté que par `tutoReplay` : ni commencé, ni fini, ni
passé, ni ses temps. Les autres chiffres ne parlent ainsi que des premières fois.

Les durées sont des secondes réelles, lues sur l'horloge passée à l'application (règle F-18).
Le temps de lecture de l'objectif n'est pas compté à part : il est compris dans le temps
jusqu'au premier geste, qui commence quand l'objectif s'affiche.
Le retour des nouveaux joueurs jour après jour se lit déjà sur l'écran du gardien : on le
compare avant et après la mise en ligne.

## 7. Les tests

Ceux de `data` et de la logique existent depuis TU-02, ceux de l'écran depuis TU-03, ceux de
l’aide depuis TU-04.

- `data` : chaque élément de la table de déblocage a son tuto ; chaque tuto et chaque chapitre
  a ses textes en français et en anglais, dans les longueurs et avec les mêmes trous ; chaque
  tuto sans élément a son chapitre ; aucun chiffre ni réglage écrit en lettres ; les noms de
  gestes tiennent dans `^[a-zA-Z]{1,24}$`. Chaque question fréquente a sa question et sa
  réponse dans les deux langues, courtes, avec les mêmes trous, sans chiffre écrit ; elles
  s'ouvrent à un palier livré, dans l'ordre.
- `client/src/game/help.ts` : les questions du palier ; les chapitres ouverts avec leurs tutos
  faits ou non ; les chapitres à venir réduits à leur numéro et leur date. `helpSeen.ts` : la pastille de la bouée.
  `tutorialRun.ts` : « Commencer », « Rejouer » et les gestes de l’aide ; la fin par
  événement (`happened`) : chacune des trois ouvertures finit « Ouvrir un coffre », et rien
  ne change pour un coffre ouvert tout seul, un autre événement, un autre tuto ou aucun tuto. `ui/HelpSheet.test.ts` :
  rien n'est dévoilé avant l'heure.
- `client/src/game/tutorial.ts` : la file (un seul à la fois, le délai, le premier tuto d'un
  chapitre neuf, les chapitres passés comptés faits), les étapes (être à un endroit, toucher,
  ×N, saut d'étape), passer, rejouer, la clé d'appareil absente, abîmée ou que l'appareil refuse d'écrire (F-19),
  les tranches de temps.
- `client/src/game/tutorialMarks.ts` : chaque repère vise une marque de test qui existe dans
  l'interface ; chaque endroit est un onglet et une rubrique qui existent.
- La récompense (ADR 0070) : `core/src/tutorials.test.ts` (une fois par tuto, refusée avant son
  chapitre, rien d'une ressource cachée, elle grandit avec le chapitre, la sauvegarde se relit
  à l'identique), `server/src/service.test.ts` (l'ordre passe par le serveur),
  `client/src/game/tutorialReward.test.ts` (demandée à la première fin seulement, montrée sous
  « À savoir » du même tuto) ; sans carte : `tutorialQuiet.test.ts`, `useTutorial.test.ts` (ADR 0176).
- Le parcours de la première session : il est rejoué au navigateur sans fenêtre, avant / après,
  pour compter fenêtres et mots.
