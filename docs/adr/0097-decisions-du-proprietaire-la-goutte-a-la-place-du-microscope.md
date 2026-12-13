# ADR 0097 — Les décisions du propriétaire : la goutte à la place du microscope, et moins de texte à défiler

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après avoir joué) · changée en partie par l'ADR 0099 (la récolte auto suit le besoin le plus fort)

## Contexte

Le 13/12/2026, le propriétaire a joué une partie avancée et a donné ses retours. Sur la goutte
(onglet Carte, rubrique « La goutte ») et la cellule au microscope (onglet Cellule), mot pour
mot :

> « Garder toujours la cellule au même endroit entre les écrans dans la goutte ou dans le
> microscope. On peut ajouter une phrase avec "fig.2 vue dans une goutte de notre environnement
> proche". »

Au téléphone (390 × 844), la planche de la goutte était plus petite (310 px au lieu de 347) et
plus haute (44 px) que celle du microscope : en passant d'un onglet à l'autre, la cellule
sautait. Deux causes : chaque page centrait sa planche selon ce qu'il y avait dessous (la
légende et la file des chantiers d'un côté, le texte de la récolte auto de l'autre), et la
goutte laissait à gauche la place de la colonne des repères (ADR 0090, point 4), ce qui la
rétrécissait.

Sur la récolte automatique (le bouton gravé en haut à droite de la goutte, avec sa coche,
ADR 0090), mot pour mot :

> « Pour la récolte automatique il faut préciser ce que le bouton fait, trop difficile à
> comprendre autrement, quand on l'active ou la désactive. »

Ce que fait vraiment la récolte auto, dans le moteur (`autoHarvest`, `core/src/expeditions.ts`) :
quand des cellules rentrent d'une récolte qui n'a pas été rappelée, elles repartent aussitôt,
dans la goutte vers le lieu disponible le plus proche, dans l'océan vers le même gisement s'il
en reste, sinon vers le plus proche ; elles ne partent pas si la réserve de cette ressource est
pleine, ni sans énergie. L'activer n'envoie personne tout de suite : cela joue au prochain retour.

Sur l'onglet Évoluer, mot pour mot :

> « L'arbre des recherches est floodé par des phrases en bas qui prennent trop de place. On a
> trop à défiler. Faut trouver un moyen de le rendre un peu plus clair aussi. »

Sous l'arbre des évolutions, sous celui des gènes, et en tête du compagnon, un paragraphe
d'explication s'écrivait à chaque visite, en grand.

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **La goutte et le microscope ont la même taille et la même place**, au téléphone comme sur
   un écran large. La planche ne se centre plus selon ce qu'il y a dessous : elle part du haut,
   à une distance qui ne dépend que de l'écran (`--lens-top`, `theme/plate.css`). Elle garde
   dessous la place de sa légende et de la rangée des rubriques de la carte, sur les deux
   onglets. La cellule du joueur, au centre de la goutte, est donc exactement là où est la
   cellule au centre du microscope.
2. **La goutte passe sous la colonne des repères, comme le microscope.** Le point 4 de l'ADR
   0090 (« la goutte ne dépasse plus jamais la largeur de sa page ») change : la page de la
   goutte ne laisse plus à gauche la place de la colonne (`ui/InfoRail.css`). La planche garde
   la même règle de largeur que toutes les planches (`min(89vw, 58vh, 520px, 100%)`) ; seul le
   bord de la page change. Son disque reste à côté des repères : ce qui touche la colonne est le
   coin vide autour du disque, comme pour la cellule. Ses boutons restent à droite.
3. **La goutte a sa légende**, dans le même style que celle de la cellule (charte, § 6,
   « Planche noire ») : « Fig. 2. — Vue dans une goutte de notre environnement proche. »
   (en anglais : « Fig. 2. — Seen in a drop of our nearby waters. »).
4. **La récolte automatique s'écrit en mots, sous la légende de la goutte.** Elle quitte les
   boutons gravés sans texte de l'ADR 0090 (point 1, la dernière ligne du tableau ; la coche du
   point 2) et devient un interrupteur de papier (`ui/AutoHarvestSwitch.tsx`) : son icône
   gravée, son nom « Récolte automatique », et son état sur une étiquette, « Activée » (à
   l'encre) ou « Désactivée » (en pointillé) : l'état se lit au mot et à la forme. Dessous, une
   ligne dit ce que font les cellules dans cet état :
   - activée : « Après chaque récolte, vos cellules repartent seules vers le lieu le plus
     proche, tant qu'il reste énergie et place. » ;
   - désactivée : « Après une récolte, vos cellules restent à la maison. »
5. **Le retour du toucher** : après un toucher, l'étiquette change de mot et la ligne du dessous
   se pose de nouveau (8 px, `--dur-appear`, rien si le joueur a demandé moins d'animations) ;
   elle est annoncée aux lecteurs d'écran. L'interrupteur est un vrai interrupteur pour eux
   (`role="switch"`, `aria-checked`). La ligne remplace le long paragraphe qui était toujours
   écrit sous la goutte, quel que soit l'état.
6. **Les explications de l'onglet Évoluer se replient derrière un « ? »**, en haut à droite de
   la page (`ui/HelpFold.tsx`, choisies par `researchHelp`, `game/research.ts`) : la règle du
   Noyau (évolutions), les familles de gènes (ou la mutation, avant leur palier), la croissance
   du compagnon. Fermée, l'aide ne prend aucune place ; ouverte, sa phrase se lit sous le titre.
   Le bouton dit ce qu'il ouvre aux lecteurs d'écran (« Comment ça marche ? »). Ce qui manque
   pour agir n'est pas une aide et reste écrit en clair (« Construisez d'abord le Noyau… »,
   « Vous n'avez pas de compagnon… »). La recherche militaire n'avait pas de paragraphe.
7. **L'arbre est plus serré au téléphone** sans rien perdre : les rangs de médaillons sont plus
   proches (4 px au lieu de 8), la page aussi (12 px au lieu de 16), et le nom d'une famille ne
   se coupe plus au milieu d'une lettre (« MÉTABOLISM / E ») : plus petit dans une colonne
   étroite, il se coupe à une syllabe s'il le faut.

## Ce que cela coûte

- Ce qui suit la planche (la file des chantiers, une nouvelle sous la cellule au téléphone,
  la récolte auto sous la goutte) descend au lieu de la faire remonter : sur un petit
  téléphone (375 × 667), on défile un peu pour le lire.
- Si la colonne des repères porte quatre icônes à la fois, la dernière peut passer devant le
  bord du disque, sur la goutte comme sur la cellule (c'était déjà le cas sur la cellule).
- Sous la goutte, l'interrupteur et sa ligne prennent la place du paragraphe d'avant ; au
  téléphone de référence (390 × 844), tout tient au-dessus de la rangée des rubriques. La
  légende de la planche se tient à 12 px d'elle au lieu de 24, sur les deux onglets.

## La mesure (C-17)

Aucune mécanique nouvelle : la goutte garde ses mesures (ordres envoyés depuis elle, noms lus
par un appui long, `glyphName`), et la récolte auto la sienne, l'ordre `setAutoHarvest` compté
dans `usage_ordres`. L'aide repliée de l'onglet Évoluer n'est pas une mécanique et n'a pas de mesure
à elle ; proposé, pas construit : compter les ouvertures du « ? », pour savoir quelles règles
restent obscures.
