# ADR 0172 — Six onglets aux noms clairs, sans Héros ni « Plus »

Date : 2026-12-23 · État : proposée (branche `onglets-clairs`, partie de `prochaine-version`).
Remplace en partie : l'ADR 0062 (les rubriques de chaque onglet) ; l'ADR 0134 (point 1, « cinq
onglets ») ; l'ADR 0138 (les portes de Plus) ; l'ADR 0139 (l'onglet Héros) ; l'ADR 0147 (l'arrivée
dans Héros, l'ordre où les onglets paraissent) ; l'ADR 0125 (les Cils, les Récepteurs, l'appareil de
Golgi et le Lysosome n'ouvrent plus la carte) ; l'ADR 0128 (point 3, le titre des pages dont les
icônes sont sur le bord droit). Complète l'ADR 0170 (le Symbiosome, maison des héros)
et suit l'ADR 0130 (la rangée des pages est fixe).
Changé en partie par l'ADR 0201 (25/12/2026) : les Jonctions n'existent plus et ne mènent plus aux Nouvelles.

Remplacé en partie par l'ADR 0177 (24/12/2026) : à la décision 7, le point du Symbiosome s'éteint
au toucher ; et la pastille de la Vacuole.

Complété par l'ADR 0263 (29/12/2026) : le nom du classement ou du concours ouvert, et son « ? » qui dit les points.

Changé en partie par l'ADR 0287 (02/01/2027) : la page Défense quitte Récits, elle s'ouvre par la Paroi.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 23/12/2026, le propriétaire a choisi la règle « un onglet nouveau attend que le précédent soit
ouvert », et refusé « Plus », mot pour mot :

> « B : il attend que vous ayez ouvert « Plus », comme aujourd'hui. Alors cet onglet plus est une
> fausse solution. Donc je valide B mais je ne valide pas la solution du "plus" avec les petits
> points. On peut envisager des onglets plus petits ? »

Le même jour, sur les six classements, dont les boutons passaient à la ligne :

> « C'est non... Faut garder sur une ligne en rapetissant ou en mettant sur les autres bords de
> l'écran »

Une maquette à sept onglets lui a été montrée. Sa réponse :

> « Supprime le héros des onglets. Sors la map de notre cellule, on la laisse dans les onglets du
> bas. »

Puis, au conseil de loger les héros dans le Symbiosome dès le début :

> « Oui symbiose des le début la maison des heros »

Il lui a été dit que les héros et les coffres s'ouvrent là, avec une pastille quand un coffre attend.

## Décision

1. **Six onglets, sur une seule ligne dès 320 px de large, en français et en anglais** : Cellule,
   Évoluer, Carte, Récits, Saison, Alliance. Un onglet n'existe qu'à partir du palier de sa première
   page ; Alliance, seulement avec une alliance.
2. **Plus d'onglet Héros, plus de « Plus », plus de trois points, plus de page de portes.**
3. **Chaque page a un seul onglet et un seul chemin** (l'inventaire est plus bas). Les pages d'un
   onglet sont dans **une seule rangée**, en haut. Un onglet qui n'a qu'une page n'a pas de rangée.
   Cette rangée est **fixe** : la page défile dessous, comme le propriétaire l'a demandé le
   16/12/2026 (ADR 0130 : « Ca doit rester fixe et aligné »).
4. **Ce qui ne tient pas dans la rangée va sur le bord droit**, en icônes de 48 px, avec le nom de la
   page ouverte en titre : les six classements et les six pages de l'alliance. Un appui long dit le
   nom d'une icône, une voix le lit. Les trois tris des rapports tiennent sur une ligne : ils restent
   écrits en toutes lettres (G-60).
5. **Un onglet nouveau attend que le précédent soit ouvert**, dans l'ordre de la barre. À la naissance,
   seule la Cellule existe ; le joueur arrive sur ses coffres.
6. **La carte ne s'ouvre plus depuis la cellule.** Les Cils et les Récepteurs ouvrent leur propre
   fiche. L'appareil de Golgi et le Lysosome, retirés du jeu (ADR 0135), feraient de même.
7. **Le Symbiosome est sur la lame dès la naissance**, et porte une pastille tant qu'un coffre
   attend : le point or des récompenses, dit à voix haute (« 3 à prendre »). Il s'éteint au
   toucher du dernier coffre, qui porte le même point (ADR 0177).
8. **Un joueur qui revient ne perd rien.** Ses onglets déjà vus (`o27.onglets.v1`) sont relus une fois
   et rangés sous `o27.onglets.v2`. S'il avait ouvert « Plus », Évoluer, Saison et Alliance sont déjà
   vus : rien ne s'annonce. La relecture ne change ni n'efface l'ancienne clé (C-16) ; elle s'efface
   avec la nouvelle quand la partie change (`forgetArrival`).
9. **Les mesures d'usage gardent leurs clés** (C-17). `tabQuests` (Héros), `tabRanking` (« Plus »),
   `rubQuests` et `rubTeam` ne sont plus envoyés, et se lisent encore par leur nom. Saison a sa
   propre clé, `tabSeason`. `tabEvolve` et `tabAlliance`, qui ne servaient plus, comptent de
   nouveau.

### L'inventaire des pages

| Page                 | Chemin d'avant             | Chemin d'aujourd'hui                                  |
| -------------------- | -------------------------- | ----------------------------------------------------- |
| La cellule (la lame) | Cellule                    | Cellule                                               |
| Coffres et équipe    | Héros                      | Cellule, le Symbiosome                                |
| Collection des héros | Héros, sous l'équipe       | Cellule, le Symbiosome, sous l'équipe                 |
| Stock                | Plus, ou la Vacuole        | Cellule, la Vacuole                                   |
| Évolutions           | Plus, ou le Plasmide       | Évoluer (le Plasmide y mène)                          |
| Cellules filles      | Plus, ou le Réticulum      | Évoluer (le Réticulum y mène)                         |
| Gènes                | Plus                       | Évoluer                                               |
| L'océan              | Carte                      | Carte                                                 |
| Événements           | Plus                       | Le repère du calendrier, en haut, puis « Événements » |
| Calendrier           | Plus, ou le repère du haut | Le repère du calendrier, en haut                      |
| Rapports             | Récits                     | Récits                                                |
| Défense              | Plus, ou la Paroi          | Récits (la Paroi y mène)                              |
| Rivaux               | Plus, ou les Récepteurs    | Récits                                                |
| Classement (les six) | Plus                       | Saison                                                |
| APEX                 | Plus                       | Saison                                                |
| Gazette              | Plus                       | Saison                                                |
| Espèce               | Plus                       | Saison                                                |
| Concours             | Plus                       | Saison                                                |
| Muséum               | Plus                       | Saison                                                |
| Nouvelles            | Plus, ou les Jonctions     | Alliance (les Jonctions y mènent)                     |
| Entraide             | Plus                       | Alliance                                              |
| Technologies         | Plus                       | Alliance                                              |
| Boutique             | Plus                       | Alliance                                              |
| Politique, bannières | Plus                       | Alliance                                              |
| Discussion           | Plus                       | Alliance                                              |

Personne ne rejoint une première alliance à la main : le moteur y inscrit chaque joueur quand elles
s'ouvrent (`ensureAlliance`, `packages/core/src/alliance.ts`). Changer de bannière se fait dans
Alliance, page Politique. Aucun chemin n'est perdu pour un joueur sans alliance.

## Choix de Claude, à confirmer par le propriétaire

Il a vu la maquette, et sa réponse l'a changée. Il n'a pas validé mot pour mot ce qui suit.

- **La répartition des pages** : c'est le tableau plus haut.
- **Rivaux dans Récits**, à côté de la défense : l'onglet Carte ne montre plus que l'océan.
- **Événements et Calendrier derrière le repère du calendrier**, en haut. Ce repère est maintenant
  toujours là une fois le calendrier ouvert, même quand rien n'approche.
- **Les icônes sur le bord droit** pour les classements et l'alliance.
- **La Vacuole porte aussi une pastille** quand le stock a du nouveau : c'est son seul chemin. Les
  accélérateurs qu'une ouverture de coffre vient de montrer n'en sont pas (ADR 0177).
- **Au tout début, la barre ne paraît pas sur la cellule** : elle n'aurait qu'un onglet. Elle paraît sur
  une page, pour revenir à la cellule, puis pour de bon au deuxième onglet.

## Conséquences

- **Le stock s'ouvre par la Vacuole, toujours bâtie avant lui** : le palier 2 demande trois organites,
  et le palier 1 n'en ouvre que trois, dont elle.
- **Une partie neuve charge la lame dès son premier écran**, pour le Symbiosome : environ 15,8 Ko, à la
  demande, hors du premier chargement compté (F-15). Cela remplace sur ce point « Le poids » de
  l'ADR 0134.
- Le filtre du Muséum a deux lignes de tri quand le joueur a au moins deux planches : ce sont des tris
  dans la page, pas des pages, et il ne change pas ici.
- Les classements se changent sans remonter, leurs icônes restant à l'écran : en choisir un remonte
  en haut de sa liste. Les pages de l'alliance, elles, rouvrent où on les avait laissées (ADR 0067).
- Les ADR cités en tête gardent leur texte et le disent en une ligne : c'est l'histoire du jeu.
- Aucun chiffre de jeu ne change, ni la table de déblocage, ni le serveur.
