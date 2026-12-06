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
  (×600, sans serveur), en téléphone 375 × 812, jusqu'au palier 4. On y compte 20 fenêtres et
  845 mots, et environ 19 touches seulement pour les fermer. Au palier 3, l'annonce est suivie
  de 5 fiches d'affilée ; au palier 4, de 6 fiches, soit 241 mots d'affilée. À 200 mots par
  minute, cela fait environ 4 minutes de lecture.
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

## 3. Les règles du système

1. **Un tuto par mécanique.** La table des tutos (`packages/data/src/tutorials.ts`) dit, pour
   chacun, ce qu'il apprend : des éléments de la table de déblocage. Son chapitre est le palier
   de son premier élément. Un test vérifie que chaque élément de la table de déblocage a un tuto,
   et un seul (`cell` et `sugarCounter`, là dès la naissance, sont ceux du tuto « Récolter »). C'est ainsi que les fourches des 27 chemins (ADR 0066) auront le leur.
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

   Un test borne ces longueurs. Un chiffre d'équilibrage n'est jamais écrit dans un texte : il
   y entre par un trou nommé (`{n}`), rempli depuis `BALANCE` (règle F-01).

7. **Aucune règle de jeu dans l'interface** (F-01) : le tuto ne décide de rien, il montre. Un
   ordre passe par le magasin comme d'habitude.

## 4. Le catalogue

Les 37 tutos montrés au propriétaire (ADR 0068). Le chapitre est le palier, le numéro romain
est le palier plus un. Le texte fait foi dans `data` ; ce tableau en est la source de départ.

| Ch.  | Tuto                           | Objectif                                 | Étapes                                       |
| ---- | ------------------------------ | ---------------------------------------- | -------------------------------------------- |
| I    | Récolter                       | Touchez la cellule : récoltez 10 ATP.    | cellule ×10                                  |
| II   | Construire un organite         | Construisez votre premier organite.      | emplacement libre → Construire               |
| III  | Choisir une mutation           | Choisissez votre première mutation.      | une mutation → Choisir                       |
| III  | Monter le Noyau                | Montez le Noyau au niveau 2.             | Noyau → Améliorer                            |
| III  | Fabriquer des lipides          | Construisez le Réticulum.                | Réticulum → Construire                       |
| IV   | Envoyer une expédition         | Envoyez une expédition dans la goutte.   | Carte → un lieu → Envoyer                    |
| V    | Faire naître une cellule fille | Faites naître une cellule fille.         | Pouponnière → Faire naître                   |
| V    | Chasser une proie              | Chassez une proie de la goutte.          | Carte → une proie → Chasser                  |
| V    | Ouvrir un coffre               | Réussissez une quête, ouvrez son coffre. | Quêtes → un coffre prêt                      |
| V    | Récolter sans y penser         | Activez la récolte automatique.          | Carte → récolte automatique                  |
| V    | Enchaîner les chantiers        | Lancez deux chantiers d'affilée.         | un organite → Améliorer ×2                   |
| VI   | Attaquer un rival              | Attaquez un rival.                       | Rivaux → un rival → Attaquer                 |
| VI   | Espionner                      | Espionnez un rival.                      | Rivaux → un rival → Espionner                |
| VI   | Se défendre                    | Construisez la Membrane.                 | Cellule → Membrane → Construire              |
| VI   | Régler sa nuit                 | Réglez votre nuit.                       | Rivaux · Défense → la nuit                   |
| VI   | Lire un rapport                | Ouvrez un rapport de combat.             | Rivaux · Rapports                            |
| VII  | Voir l'océan                   | Ouvrez l'océan.                          | Carte → Voir l'océan                         |
| VII  | Puiser dans un gisement        | Envoyez une récolte vers un gisement.    | l'océan → un gisement → Envoyer              |
| VII  | Migrer                         | Montez dans une zone plus haute.         | l'océan → Migrer                             |
| VII  | Le calendrier                  | Ouvrez le calendrier.                    | Carte · Calendrier                           |
| VIII | Votre rang                     | Trouvez votre rang.                      | Classement · Puissance                       |
| VIII | Le concours                    | Ouvrez le concours de la semaine.        | Quêtes · Concours                            |
| VIII | Un prédateur                   | Attaquez un prédateur.                   | l'océan → un prédateur → Attaquer            |
| VIII | Les évolutions                 | Exprimez une évolution.                  | Évoluer · Cellule → une évolution → Exprimer |
| IX   | Vos gènes                      | Ouvrez vos gènes.                        | Évoluer · Gènes                              |
| IX   | Le rang 2                      | Faites naître une cellule de rang 2.     | Pouponnière → rang 2                         |
| IX   | Le compagnon                   | Apprivoisez un prédateur.                | Évoluer · Compagnon                          |
| IX   | La recherche militaire         | Lancez une recherche militaire.          | Évoluer · Troupes → une recherche → Lancer   |
| X    | Les événements                 | Regardez les événements en cours.        | Carte · Événements                           |
| X    | Votre bannière                 | Versez dans une technologie d'alliance.  | Alliance · Technologies → Verser             |
| X    | Aider un allié                 | Aidez le chantier d'un allié.            | Alliance · Entraide → Aider                  |
| X    | La Gazette                     | Ouvrez la Gazette du jour.               | Classement · Gazette                         |
| XI   | Le rang 3                      | Faites naître une cellule de rang 3.     | Pouponnière → rang 3                         |
| XII  | Votre espèce                   | Ouvrez la fiche de votre espèce.         | Classement · Espèce                          |
| XII  | La crise                       | Ouvrez la crise.                         | la fiche de la crise                         |
| XIII | La course à l'APEX             | Ouvrez la course à l'APEX.               | Classement · APEX                            |
| XIII | Le Muséum                      | Ouvrez le Muséum.                        | Classement · Muséum                          |

Les « À savoir » sont ceux de la page montrée (artefact « Origins 27, les tutos »).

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
n'a que des lettres (la base le vérifie). La base
n'a rien à changer (ADR 0062). Ils se lisent sur l'écran du gardien, dans une partie
« Tutos ».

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
Le retour des nouveaux joueurs jour après jour se lit déjà sur l'écran du gardien : on le
compare avant et après la mise en ligne.

## 7. Les tests

- `data` : chaque élément de la table de déblocage a son tuto ; chaque tuto, chapitre et
  question a ses textes en français et en anglais, dans les longueurs ; les noms de gestes
  tiennent dans `^[a-zA-Z]{1,24}$`.
- `client/src/game/tutorial.ts` : la file (un seul à la fois, le délai, le premier tuto d'un
  chapitre neuf, les chapitres passés comptés faits), les étapes (être à un endroit, toucher,
  ×N, saut d'étape), passer, rejouer, la clé d'appareil absente, ancienne ou abîmée (F-19), les
  tranches de temps.
- Le parcours de la première session : il est rejoué au navigateur sans fenêtre, avant / après,
  pour compter fenêtres et mots.
