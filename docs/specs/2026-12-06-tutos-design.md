# Les tutos — conception

Date : 2026-12-06 · Décision : ADR 0068 · Plan : `docs/plans/2026-12-06-tutos.md`

Le jeu apprend en faisant jouer, pas en faisant lire. Un tuto par mécanique : une ligne
d'objectif, le jeu montre le geste, deux phrases « À savoir » à la fin. Rien ne bloque, tout se
passe. Le « ? » rassemble les questions fréquentes et tous les tutos, à rejouer.

## 1. Ce qu'on remplace (mesuré le 06/12/2026 sur `main` 553c0d5)

| Ce qui s'ouvre                                  | Quand                              | Texte                    |
| ----------------------------------------------- | ---------------------------------- | ------------------------ |
| L'annonce du palier (`unlock.N`), fenêtre       | à chaque palier, 12 fois           | 9 à 58 mots              |
| Une fiche « Nouveau » par nouveauté (`guide.*`) | à la suite de l'annonce, 39 fiches | 14 à 85 mots             |
| « Les mots du jeu », ouverte d'office           | au palier 1                        | 228 mots                 |
| « Le guide » derrière le « ? »                  | à la demande                       | les 39 fiches à la suite |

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

- **Le bandeau d'objectif.** Il se pose sous l'en-tête, au-dessus des compteurs, dans le flux
  de la page : il ne cache rien. Il porte, en légende, « Chap. II · Objectif » et les gestes
  qui restent (● ○, ou « 3 / 10 »), puis l'objectif en une ligne et « Passer ».
- **L'anneau.** C'est un double filet bleu de Prusse autour de l'élément à toucher. Sur la
  planche noire, il prend le bleu éclairci. Une flèche gravée le vise, sauf pour un bouton qui
  fait toute la largeur. L'anneau ne capte aucun toucher : tout l'écran reste jouable. Rien ne
  clignote ni ne grossit (charte, § 8).
- **La carte « À savoir ».** En bas de l'écran, au-dessus de la barre des onglets, une ou deux
  phrases, légendées « ✓ Fait · À savoir », et un bouton discret « Compris ». Elle s'efface sur
  « Compris » ou au premier toucher ailleurs. Elle ne bloque rien.
- **Le « ? ».** La page « Aide » remplace « Le guide ». En haut, les questions fréquentes : une
  ligne par question, la réponse s'ouvre dessous. Plus bas, les tutos chapitre par chapitre,
  dans l'ordre :
  - ✓ pour un tuto fait, avec « Rejouer » ;
  - un carré garance pour un tuto pas encore fait, avec « Commencer » ;
  - un chapitre pas encore ouvert ne montre que son numéro et sa date (« VI · · · s'ouvre au
    jour 2 »), ou « en jouant » quand il s'ouvre par un geste et non par une date. Rien n'est
    dévoilé avant l'heure (règle F-03).

  Un carré garance sur le « ? » compte les tutos pas encore faits.

- **Disparaissent :** l'annonce de palier, les fiches « Nouveau », « Le guide » et l'ouverture
  d'office de « Les mots du jeu », qui reste sous « Aa » (ADR 0068).
- **Le vocabulaire ne change pas.** Sans l'ouverture d'office, le joueur n'est plus invité à
  choisir : il garde les vrais termes, comme le jeu le fait déjà quand rien n'est choisi
  (`docs/CONCEPT.md`, « Le ton », décision du propriétaire du 24/11/2026). Les mots simples se
  choisissent sous « Aa ». Mais la section « Ce qui a bien marché dans le brouillon (à garder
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
     si l'on s'en va, elle redevient l'étape en cours et l'anneau vise l'onglet, puis la
     rubrique ;
   - **toucher un repère** : un élément de l'écran, une ou plusieurs fois (« 3 / 10 »).
     `data` nomme le repère ; l'interface seule sait où le trouver
     (`packages/client/src/game/tutorialMarks.ts`), le plus souvent par la marque de test déjà
     posée sur l'élément. Un bouton éteint ne se touche pas : le tuto attend, et le
     bouton dit à côté ce qui manque (règle F-03).

   Quand le repère visé n'est pas à l'écran, l'anneau vise le chemin qui y mène : une étape
   peut nommer, dans l'ordre, les repères à chercher à sa place (`via`), par exemple
   l'organite dont la fiche porte le bouton.

3. **Un seul tuto à la fois.** Le premier tuto d'un chapitre qui s'ouvre démarre aussitôt que
   l'écran est libre (pas de page de titre, de résumé du retour ni de fenêtre). Les autres
   attendent `TUTORIAL_GAP_MS`, environ une minute de jeu, après la fin du précédent. Il n'y a
   plus de suite de fenêtres.
4. **« Passer »** arrête le tuto ; il reste « à faire » dans le « ? ». Rejouer un tuto fait ne
   change pas son état.
5. **Ce que l'appareil retient** : les tutos faits et passés, sous la clé `o27.tutos.v1` (règle
   F-19). La première fois, un joueur déjà avancé ne reçoit pas tous les tutos d'un coup : ceux
   des chapitres passés comptent comme faits, comme le faisait le guide.
6. **Les textes** sont dans `data`, en français et en anglais :
   - `tuto.<id>.title` (le nom dans le « ? ») ;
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

## 4. Le catalogue

Les 37 tutos, avec leurs textes du 06/12/2026. Ils sont dans `data` depuis TU-02
(`packages/data/src/tutorials.ts` et `i18n/*/tutorials.ts`) : c'est `data` qui fait foi. Le chapitre est le palier, le numéro romain est le
palier plus un. Les trous restent tels quels : `{harvests}` vient de la table de déblocage (le
nombre de touchers qui ouvre le palier 1) ; `{energyMinutes}`, `{energyMax}`,
`{nightHours}`, `{lineageGenes}` et `{adaptedGenes}` viennent de `BALANCE` ; `{o:…}` et
`{r:…}` sont des noms d'organites et de ressources. Aucun réglage n'est écrit en lettres
(« deux », « double »…) : un test (`tutorials.test.ts`) le vérifie. « Rang 2 » et « rang 3 »
sont des noms, et le « 1 » de « 1 toutes les » est l'unité, pas un réglage.

Quelques objectifs ont été resserrés depuis la page montrée, pour ne demander que ce que le
joueur peut faire tout de suite :

- « Récolter » compte des touchers, car un toucher rapporte une fraction d'ATP ;
- « Migrer », « Un prédateur » et « Le compagnon » montrent où aller au lieu d'exiger le geste
  entier ;
- « Une deuxième ressource » suit le jeu actuel, où le Ribosome fabrique les briques.

Une étape vers un bouton de fiche passe d'abord par l'organite qui la porte (`via`, section 3).

| Ch.  | Tuto                           | Objectif                                       | À savoir                                                                                                       | Étapes                                                 |
| ---- | ------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| I    | Récolter                       | Touchez la cellule : récoltez {harvests} fois. | Chaque toucher récolte du {r:sugar}, le carburant de votre cellule.                                            | la cellule ×{harvests}                                 |
| II   | Construire un organite         | Construisez votre premier organite.            | Chaque organite a un rôle. Le chiffre vert dit ce que vous gagnez par minute, même absent.                     | Cellule → un emplacement libre → le bouton de la fiche |
| III  | Choisir une mutation           | Choisissez votre première mutation.            | Elle vaut pour toute la saison et change l’allure de votre créature.                                           | une mutation → Choisir                                 |
| III  | Monter le Noyau                | Montez le {o:nucleus} d’un niveau.             | Aucun organite ne dépasse le niveau du {o:nucleus}. Montez-le d’abord.                                         | Cellule → Noyau → le bouton de la fiche                |
| III  | Une deuxième ressource         | Construisez l’organite {o:ribosome}.           | Il fabrique les {r:bricks}, que demandent les grands organites.                                                | Cellule → Ribosome → le bouton de la fiche             |
| IV   | Envoyer une expédition         | Envoyez une expédition dans la goutte.         | Une expédition coûte de l’énergie. Elle revient seule : 1 toutes les {energyMinutes} min, jusqu’à {energyMax}. | Carte → un lieu → Envoyer                              |
| V    | Faire naître une cellule fille | Faites naître une cellule fille.               | Elles chassent, attaquent et défendent. Chacune mange sur vos réserves.                                        | Cellule → Faire naître                                 |
| V    | Chasser une proie              | Chassez une proie de la goutte.                | La chasse rapporte des {r:proteins} : elles paient les mutations. Touchez la bulle pour aider.                 | Carte → une proie → Chasser                            |
| V    | Ouvrir un coffre               | Réussissez une quête, ouvrez son coffre.       | Chaque jour, de nouvelles quêtes. Les coffres attendent dans le Stock.                                         | Quêtes → un coffre prêt                                |
| V    | Récolter sans y penser         | Activez la récolte automatique.                | Vos expéditions repartent seules tant qu’il reste énergie et place.                                            | Carte → récolte automatique                            |
| V    | Enchaîner les chantiers        | Lancez un chantier, puis un autre.             | Ils démarrent seuls l’un après l’autre : pratique quand vous jouez peu.                                        | Cellule → le bouton de la fiche ×2                     |
| VI   | Attaquer un rival              | Attaquez un rival.                             | Aucun hasard : votre attaque doit dépasser sa garde. Le bon type de cellule compte plus.                       | Rivaux → un rival → Attaquer                           |
| VI   | Espionner                      | Espionnez un rival.                            | Plus votre {o:receptor} est haut, plus le rapport est précis.                                                  | Rivaux → un rival → Espionner                          |
| VI   | Se défendre                    | Construisez l’organite {o:wall}.               | Une défense au moins égale à l’attaque la repousse. Après une attaque subie, vous êtes protégé un moment.      | Cellule → Membrane → le bouton de la fiche             |
| VI   | Régler sa nuit                 | Réglez votre nuit.                             | Chaque jour, {nightHours} heures sans attaque. Attaquer met fin à la protection.                               | Rivaux · Défense → la nuit                             |
| VI   | Lire un rapport                | Ouvrez les rapports de combat.                 | Chacun dit les forces, les pertes et ce qui a fait la différence.                                              | Rivaux · Rapports                                      |
| VII  | Voir l’océan                   | Ouvrez l’océan.                                | Plus haut, tout est plus riche et mieux gardé. Les vrais joueurs portent un badge.                             | Carte → Voir l'océan                                   |
| VII  | Puiser dans un gisement        | Envoyez une récolte vers un gisement.          | Les gisements sont à tous : ils se vident, puis se remplissent. Arrivez tôt.                                   | Carte → un gisement → Envoyer                          |
| VII  | Migrer                         | Voyez où votre cellule peut monter.            | Plus haut : plus de richesses, mais des voisins plus forts.                                                    | Carte → Migrer                                         |
| VII  | Le calendrier                  | Ouvrez le calendrier.                          | Désormais tout s’ouvre à date fixe, pour tous en même temps.                                                   | Carte · Calendrier                                     |
| VIII | Votre rang                     | Trouvez votre rang.                            | Votre puissance vous classe. Votre ligue vous récompense chaque minuit.                                        | Classement · Puissance                                 |
| VIII | Le concours                    | Ouvrez le concours de la semaine.              | Chaque semaine, un thème. Les meilleurs de la semaine gagnent un coffre.                                       | Quêtes · Concours                                      |
| VIII | Un prédateur                   | Trouvez un prédateur dans l’océan.             | Durs à battre, ils rapportent gros. Plus tard, on les apprivoise.                                              | Carte → un prédateur                                   |
| VIII | Les évolutions                 | Exprimez une évolution.                        | Le {o:nucleus} exprime des bonus durables pour votre cellule.                                                  | Évoluer · Cellule → Exprimer                           |
| IX   | Vos gènes                      | Ouvrez vos gènes.                              | Des gènes d’une même famille ouvrent une cellule de rang 2. À {lineageGenes} : une lignée, et son avantage.    | Évoluer · Gènes                                        |
| IX   | Le rang 2                      | Faites naître une cellule de rang 2.           | Plus forte que les premières, elle s’ouvre avec vos gènes.                                                     | Cellule → Faire naître                                 |
| IX   | Le compagnon                   | Ouvrez la page du compagnon.                   | Apprivoisez un prédateur, partagez-lui vos gènes : il grandit, et sa forme en dépend.                          | Évoluer · Compagnon                                    |
| IX   | La recherche militaire         | Lancez une recherche militaire.                | Plus de force, moins de pertes. Chaque niveau coûte plus cher que le précédent.                                | Évoluer · Troupes → Lancer                             |
| X    | Les événements                 | Regardez les événements en cours.              | Ils secouent l’océan quelques heures : certains enrichissent, d’autres menacent.                               | Carte · Événements                                     |
| X    | Votre bannière                 | Versez dans une technologie d’alliance.        | Partout, les alliés sont en bleu, les neutres en blanc, les ennemis en rouge.                                  | Alliance · Technologies → Verser                       |
| X    | Aider un allié                 | Aidez le chantier d’un allié.                  | Vos alliés aident aussi les vôtres. Le banc élit un chef.                                                      | Alliance · Entraide → Aider                            |
| X    | La Gazette                     | Ouvrez la Gazette du jour.                     | Chaque jour, ce qui s’est passé dans l’océan. Copiez-la pour la partager.                                      | Classement · Gazette                                   |
| XI   | Le rang 3                      | Faites naître une cellule de rang 3.           | Encore plus de gènes d’une famille l’ouvrent : bien plus forte qu’au rang 1.                                   | Cellule → Faire naître                                 |
| XII  | Votre espèce                   | Ouvrez la fiche de votre espèce.               | Son nom vient de ce que vous avez fait : gènes, zone, bannière.                                                | Classement · Espèce                                    |
| XII  | La crise                       | Ouvrez la crise.                               | Les mieux classés y perdent le plus. {adaptedGenes} gènes de la bonne famille réduisent l’effet.               | la bande de la crise                                   |
| XIII | La course à l’APEX             | Ouvrez la course à l’APEX.                     | Depuis la zone éclairée, avec un {o:nucleus} assez haut. Les premiers sortis des eaux gagnent le plus.         | Classement · APEX                                      |
| XIII | Le Muséum                      | Ouvrez le Muséum.                              | En fin de saison, votre espèce y entre telle qu’elle est. Vos planches restent.                                | Classement · Muséum                                    |

## 5. Les questions fréquentes

Une question s'ouvre à son palier, comme le reste. Première liste :

- « Que fait ma cellule quand je ne joue pas ? » (palier 0) ;
- « Un mot m'échappe. » (palier 0), avec un lien vers « Les mots du jeu » ;
- « Combien dure une saison ? » (palier 0) ;
- « Je ne gagne plus rien. Pourquoi ? » (palier 1) ;
- « Un bouton est éteint. Pourquoi ? » (palier 1) ;
- « Comment aller plus vite ? » (palier 2) ;
- « Je n'ai plus d'énergie. » (palier 3) ;
- « Mes cellules filles meurent. Pourquoi ? » (palier 4) ;
- « Peut-on me voler ? » (palier 5) ;
- « Quand s'ouvre la suite ? » (palier 6).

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
| `tutoReplay`                                                          | un tuto rejoué depuis le « ? »                                                   |
| `helpOpen`, `helpInTuto`                                              | le « ? » ouvert ; ouvert pendant un tuto                                         |
| `faq<Id>`                                                             | une question fréquente ouverte                                                   |

Les durées sont des secondes réelles, lues sur l'horloge passée à l'application (règle F-18).
Le temps de lecture de l'objectif n'est pas compté à part : il est compris dans le temps
jusqu'au premier geste, qui commence quand l'objectif s'affiche.
Le retour des nouveaux joueurs jour après jour se lit déjà sur l'écran du gardien : on le
compare avant et après la mise en ligne.

## 7. Les tests

Ceux de `data` et de la logique existent depuis TU-02. Ceux de l'écran viendront en TU-03,
ceux du « ? » en TU-04 (plan).

- `data` : chaque élément de la table de déblocage a son tuto ; chaque tuto et chaque chapitre
  a ses textes en français et en anglais, dans les longueurs et avec les mêmes trous ; chaque
  tuto sans élément a son chapitre ; aucun chiffre ni réglage écrit en lettres ; les noms de
  gestes tiennent dans `^[a-zA-Z]{1,24}# Les tutos — conception

Date : 2026-12-06 · Décision : ADR 0068 · Plan : `docs/plans/2026-12-06-tutos.md`

Le jeu apprend en faisant jouer, pas en faisant lire. Un tuto par mécanique : une ligne
d'objectif, le jeu montre le geste, deux phrases « À savoir » à la fin. Rien ne bloque, tout se
passe. Le « ? » rassemble les questions fréquentes et tous les tutos, à rejouer.

## 1. Ce qu'on remplace (mesuré le 06/12/2026 sur `main` 553c0d5)

| Ce qui s'ouvre                                  | Quand                              | Texte                    |
| ----------------------------------------------- | ---------------------------------- | ------------------------ |
| L'annonce du palier (`unlock.N`), fenêtre       | à chaque palier, 12 fois           | 9 à 58 mots              |
| Une fiche « Nouveau » par nouveauté (`guide.*`) | à la suite de l'annonce, 39 fiches | 14 à 85 mots             |
| « Les mots du jeu », ouverte d'office           | au palier 1                        | 228 mots                 |
| « Le guide » derrière le « ? »                  | à la demande                       | les 39 fiches à la suite |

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

- **Le bandeau d'objectif.** Il se pose sous l'en-tête, au-dessus des compteurs, dans le flux
  de la page : il ne cache rien. Il porte, en légende, « Chap. II · Objectif » et les gestes
  qui restent (● ○, ou « 3 / 10 »), puis l'objectif en une ligne et « Passer ».
- **L'anneau.** C'est un double filet bleu de Prusse autour de l'élément à toucher. Sur la
  planche noire, il prend le bleu éclairci. Une flèche gravée le vise, sauf pour un bouton qui
  fait toute la largeur. L'anneau ne capte aucun toucher : tout l'écran reste jouable. Rien ne
  clignote ni ne grossit (charte, § 8).
- **La carte « À savoir ».** En bas de l'écran, au-dessus de la barre des onglets, une ou deux
  phrases, légendées « ✓ Fait · À savoir », et un bouton discret « Compris ». Elle s'efface sur
  « Compris » ou au premier toucher ailleurs. Elle ne bloque rien.
- **Le « ? ».** La page « Aide » remplace « Le guide ». En haut, les questions fréquentes : une
  ligne par question, la réponse s'ouvre dessous. Plus bas, les tutos chapitre par chapitre,
  dans l'ordre :
  - ✓ pour un tuto fait, avec « Rejouer » ;
  - un carré garance pour un tuto pas encore fait, avec « Commencer » ;
  - un chapitre pas encore ouvert ne montre que son numéro et sa date (« VI · · · s'ouvre au
    jour 2 »), ou « en jouant » quand il s'ouvre par un geste et non par une date. Rien n'est
    dévoilé avant l'heure (règle F-03).

  Un carré garance sur le « ? » compte les tutos pas encore faits.

- **Disparaissent :** l'annonce de palier, les fiches « Nouveau », « Le guide » et l'ouverture
  d'office de « Les mots du jeu », qui reste sous « Aa » (ADR 0068).
- **Le vocabulaire ne change pas.** Sans l'ouverture d'office, le joueur n'est plus invité à
  choisir : il garde les vrais termes, comme le jeu le fait déjà quand rien n'est choisi
  (`docs/CONCEPT.md`, « Le ton », décision du propriétaire du 24/11/2026). Les mots simples se
  choisissent sous « Aa ». Mais la section « Ce qui a bien marché dans le brouillon (à garder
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
     si l'on s'en va, elle redevient l'étape en cours et l'anneau vise l'onglet, puis la
     rubrique ;
   - **toucher un repère** : un élément de l'écran, une ou plusieurs fois (« 3 / 10 »).
     `data` nomme le repère ; l'interface seule sait où le trouver
     (`packages/client/src/game/tutorialMarks.ts`), le plus souvent par la marque de test déjà
     posée sur l'élément. Un bouton éteint ne se touche pas : le tuto attend, et le
     bouton dit à côté ce qui manque (règle F-03).

   Quand le repère visé n'est pas à l'écran, l'anneau vise le chemin qui y mène : une étape
   peut nommer, dans l'ordre, les repères à chercher à sa place (`via`), par exemple
   l'organite dont la fiche porte le bouton.

3. **Un seul tuto à la fois.** Le premier tuto d'un chapitre qui s'ouvre démarre aussitôt que
   l'écran est libre (pas de page de titre, de résumé du retour ni de fenêtre). Les autres
   attendent `TUTORIAL_GAP_MS`, environ une minute de jeu, après la fin du précédent. Il n'y a
   plus de suite de fenêtres.
4. **« Passer »** arrête le tuto ; il reste « à faire » dans le « ? ». Rejouer un tuto fait ne
   change pas son état.
5. **Ce que l'appareil retient** : les tutos faits et passés, sous la clé `o27.tutos.v1` (règle
   F-19). La première fois, un joueur déjà avancé ne reçoit pas tous les tutos d'un coup : ceux
   des chapitres passés comptent comme faits, comme le faisait le guide.
6. **Les textes** sont dans `data`, en français et en anglais :
   - `tuto.<id>.title` (le nom dans le « ? ») ;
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

## 4. Le catalogue

Les 37 tutos, avec leurs textes du 06/12/2026. Ils sont dans `data` depuis TU-02
(`packages/data/src/tutorials.ts` et `i18n/*/tutorials.ts`) : c'est `data` qui fait foi. Le chapitre est le palier, le numéro romain est le
palier plus un. Les trous restent tels quels : `{harvests}` vient de la table de déblocage (le
nombre de touchers qui ouvre le palier 1) ; `{energyMinutes}`, `{energyMax}`,
`{nightHours}`, `{lineageGenes}` et `{adaptedGenes}` viennent de `BALANCE` ; `{o:…}` et
`{r:…}` sont des noms d'organites et de ressources. Aucun réglage n'est écrit en lettres
(« deux », « double »…) : un test (`tutorials.test.ts`) le vérifie. « Rang 2 » et « rang 3 »
sont des noms, et le « 1 » de « 1 toutes les » est l'unité, pas un réglage.

Quelques objectifs ont été resserrés depuis la page montrée, pour ne demander que ce que le
joueur peut faire tout de suite :

- « Récolter » compte des touchers, car un toucher rapporte une fraction d'ATP ;
- « Migrer », « Un prédateur » et « Le compagnon » montrent où aller au lieu d'exiger le geste
  entier ;
- « Une deuxième ressource » suit le jeu actuel, où le Ribosome fabrique les briques.

Une étape vers un bouton de fiche passe d'abord par l'organite qui la porte (`via`, section 3).

| Ch.  | Tuto                           | Objectif                                       | À savoir                                                                                                       | Étapes                                                 |
| ---- | ------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| I    | Récolter                       | Touchez la cellule : récoltez {harvests} fois. | Chaque toucher récolte du {r:sugar}, le carburant de votre cellule.                                            | la cellule ×{harvests}                                 |
| II   | Construire un organite         | Construisez votre premier organite.            | Chaque organite a un rôle. Le chiffre vert dit ce que vous gagnez par minute, même absent.                     | Cellule → un emplacement libre → le bouton de la fiche |
| III  | Choisir une mutation           | Choisissez votre première mutation.            | Elle vaut pour toute la saison et change l’allure de votre créature.                                           | une mutation → Choisir                                 |
| III  | Monter le Noyau                | Montez le {o:nucleus} d’un niveau.             | Aucun organite ne dépasse le niveau du {o:nucleus}. Montez-le d’abord.                                         | Cellule → Noyau → le bouton de la fiche                |
| III  | Une deuxième ressource         | Construisez l’organite {o:ribosome}.           | Il fabrique les {r:bricks}, que demandent les grands organites.                                                | Cellule → Ribosome → le bouton de la fiche             |
| IV   | Envoyer une expédition         | Envoyez une expédition dans la goutte.         | Une expédition coûte de l’énergie. Elle revient seule : 1 toutes les {energyMinutes} min, jusqu’à {energyMax}. | Carte → un lieu → Envoyer                              |
| V    | Faire naître une cellule fille | Faites naître une cellule fille.               | Elles chassent, attaquent et défendent. Chacune mange sur vos réserves.                                        | Cellule → Faire naître                                 |
| V    | Chasser une proie              | Chassez une proie de la goutte.                | La chasse rapporte des {r:proteins} : elles paient les mutations. Touchez la bulle pour aider.                 | Carte → une proie → Chasser                            |
| V    | Ouvrir un coffre               | Réussissez une quête, ouvrez son coffre.       | Chaque jour, de nouvelles quêtes. Les coffres attendent dans le Stock.                                         | Quêtes → un coffre prêt                                |
| V    | Récolter sans y penser         | Activez la récolte automatique.                | Vos expéditions repartent seules tant qu’il reste énergie et place.                                            | Carte → récolte automatique                            |
| V    | Enchaîner les chantiers        | Lancez un chantier, puis un autre.             | Ils démarrent seuls l’un après l’autre : pratique quand vous jouez peu.                                        | Cellule → le bouton de la fiche ×2                     |
| VI   | Attaquer un rival              | Attaquez un rival.                             | Aucun hasard : votre attaque doit dépasser sa garde. Le bon type de cellule compte plus.                       | Rivaux → un rival → Attaquer                           |
| VI   | Espionner                      | Espionnez un rival.                            | Plus votre {o:receptor} est haut, plus le rapport est précis.                                                  | Rivaux → un rival → Espionner                          |
| VI   | Se défendre                    | Construisez l’organite {o:wall}.               | Une défense au moins égale à l’attaque la repousse. Après une attaque subie, vous êtes protégé un moment.      | Cellule → Membrane → le bouton de la fiche             |
| VI   | Régler sa nuit                 | Réglez votre nuit.                             | Chaque jour, {nightHours} heures sans attaque. Attaquer met fin à la protection.                               | Rivaux · Défense → la nuit                             |
| VI   | Lire un rapport                | Ouvrez les rapports de combat.                 | Chacun dit les forces, les pertes et ce qui a fait la différence.                                              | Rivaux · Rapports                                      |
| VII  | Voir l’océan                   | Ouvrez l’océan.                                | Plus haut, tout est plus riche et mieux gardé. Les vrais joueurs portent un badge.                             | Carte → Voir l'océan                                   |
| VII  | Puiser dans un gisement        | Envoyez une récolte vers un gisement.          | Les gisements sont à tous : ils se vident, puis se remplissent. Arrivez tôt.                                   | Carte → un gisement → Envoyer                          |
| VII  | Migrer                         | Voyez où votre cellule peut monter.            | Plus haut : plus de richesses, mais des voisins plus forts.                                                    | Carte → Migrer                                         |
| VII  | Le calendrier                  | Ouvrez le calendrier.                          | Désormais tout s’ouvre à date fixe, pour tous en même temps.                                                   | Carte · Calendrier                                     |
| VIII | Votre rang                     | Trouvez votre rang.                            | Votre puissance vous classe. Votre ligue vous récompense chaque minuit.                                        | Classement · Puissance                                 |
| VIII | Le concours                    | Ouvrez le concours de la semaine.              | Chaque semaine, un thème. Les meilleurs de la semaine gagnent un coffre.                                       | Quêtes · Concours                                      |
| VIII | Un prédateur                   | Trouvez un prédateur dans l’océan.             | Durs à battre, ils rapportent gros. Plus tard, on les apprivoise.                                              | Carte → un prédateur                                   |
| VIII | Les évolutions                 | Exprimez une évolution.                        | Le {o:nucleus} exprime des bonus durables pour votre cellule.                                                  | Évoluer · Cellule → Exprimer                           |
| IX   | Vos gènes                      | Ouvrez vos gènes.                              | Des gènes d’une même famille ouvrent une cellule de rang 2. À {lineageGenes} : une lignée, et son avantage.    | Évoluer · Gènes                                        |
| IX   | Le rang 2                      | Faites naître une cellule de rang 2.           | Plus forte que les premières, elle s’ouvre avec vos gènes.                                                     | Cellule → Faire naître                                 |
| IX   | Le compagnon                   | Ouvrez la page du compagnon.                   | Apprivoisez un prédateur, partagez-lui vos gènes : il grandit, et sa forme en dépend.                          | Évoluer · Compagnon                                    |
| IX   | La recherche militaire         | Lancez une recherche militaire.                | Plus de force, moins de pertes. Chaque niveau coûte plus cher que le précédent.                                | Évoluer · Troupes → Lancer                             |
| X    | Les événements                 | Regardez les événements en cours.              | Ils secouent l’océan quelques heures : certains enrichissent, d’autres menacent.                               | Carte · Événements                                     |
| X    | Votre bannière                 | Versez dans une technologie d’alliance.        | Partout, les alliés sont en bleu, les neutres en blanc, les ennemis en rouge.                                  | Alliance · Technologies → Verser                       |
| X    | Aider un allié                 | Aidez le chantier d’un allié.                  | Vos alliés aident aussi les vôtres. Le banc élit un chef.                                                      | Alliance · Entraide → Aider                            |
| X    | La Gazette                     | Ouvrez la Gazette du jour.                     | Chaque jour, ce qui s’est passé dans l’océan. Copiez-la pour la partager.                                      | Classement · Gazette                                   |
| XI   | Le rang 3                      | Faites naître une cellule de rang 3.           | Encore plus de gènes d’une famille l’ouvrent : bien plus forte qu’au rang 1.                                   | Cellule → Faire naître                                 |
| XII  | Votre espèce                   | Ouvrez la fiche de votre espèce.               | Son nom vient de ce que vous avez fait : gènes, zone, bannière.                                                | Classement · Espèce                                    |
| XII  | La crise                       | Ouvrez la crise.                               | Les mieux classés y perdent le plus. {adaptedGenes} gènes de la bonne famille réduisent l’effet.               | la bande de la crise                                   |
| XIII | La course à l’APEX             | Ouvrez la course à l’APEX.                     | Depuis la zone éclairée, avec un {o:nucleus} assez haut. Les premiers sortis des eaux gagnent le plus.         | Classement · APEX                                      |
| XIII | Le Muséum                      | Ouvrez le Muséum.                              | En fin de saison, votre espèce y entre telle qu’elle est. Vos planches restent.                                | Classement · Muséum                                    |

## 5. Les questions fréquentes

Une question s'ouvre à son palier, comme le reste. Première liste :

- « Que fait ma cellule quand je ne joue pas ? » (palier 0) ;
- « Un mot m'échappe. » (palier 0), avec un lien vers « Les mots du jeu » ;
- « Combien dure une saison ? » (palier 0) ;
- « Je ne gagne plus rien. Pourquoi ? » (palier 1) ;
- « Un bouton est éteint. Pourquoi ? » (palier 1) ;
- « Comment aller plus vite ? » (palier 2) ;
- « Je n'ai plus d'énergie. » (palier 3) ;
- « Mes cellules filles meurent. Pourquoi ? » (palier 4) ;
- « Peut-on me voler ? » (palier 5) ;
- « Quand s'ouvre la suite ? » (palier 6).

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
| `tutoReplay`                                                          | un tuto rejoué depuis le « ? »                                                   |
| `helpOpen`, `helpInTuto`                                              | le « ? » ouvert ; ouvert pendant un tuto                                         |
| `faq<Id>`                                                             | une question fréquente ouverte                                                   |

Les durées sont des secondes réelles, lues sur l'horloge passée à l'application (règle F-18).
Le temps de lecture de l'objectif n'est pas compté à part : il est compris dans le temps
jusqu'au premier geste, qui commence quand l'objectif s'affiche.
Le retour des nouveaux joueurs jour après jour se lit déjà sur l'écran du gardien : on le
compare avant et après la mise en ligne.

## 7. Les tests

Ceux de `data` et de la logique existent depuis TU-02. Ceux de l'écran viendront en TU-03,
ceux du « ? » en TU-04 (plan).

. Les questions fréquentes et leurs tests viendront
en TU-04.

- `client/src/game/tutorial.ts` : la file (un seul à la fois, le délai, le premier tuto d'un
  chapitre neuf, les chapitres passés comptés faits), les étapes (être à un endroit, toucher,
  ×N, saut d'étape), passer, rejouer, la clé d'appareil absente, abîmée ou que l'appareil refuse d'écrire (F-19),
  les tranches de temps.
- `client/src/game/tutorialMarks.ts` : chaque repère vise une marque de test qui existe dans
  l'interface ; chaque endroit est un onglet et une rubrique qui existent.
- Le parcours de la première session : il est rejoué au navigateur sans fenêtre, avant / après,
  pour compter fenêtres et mots.
