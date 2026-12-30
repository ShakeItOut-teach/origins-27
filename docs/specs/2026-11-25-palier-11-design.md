# Recherche militaire, récolte automatique, palier 11 — conception

Date : 2026-11-25 · État : **demandé par le propriétaire**. Trois mécaniques reprises de
l'ancien jeu (`js/05-troupes.js`, `js/27-saison.js`), adaptées au nouveau.

## Récolte automatique (palier 4)

Un bouton gravé sur la goutte, qui passe à l'encre quand elle est en marche (ADR 0090, revenu par
l'ADR 0101 après un interrupteur écrit, ADR 0097). L'activer ouvre une fenêtre au centre de
l'écran : « Récolte automatiquement pour vous. Attention, consomme l'énergie. », avec une case
« J'ai compris » ; cochée, la fenêtre ne s'ouvre plus sur l'appareil. Elle se ferme par sa croix
gravée, Échap ou un toucher à côté. Enclenchée, les cellules qui rentrent d'une
récolte repartent aussitôt, vers le besoin le plus fort de la cellule (ADR 0099) :

- dans la goutte, vers la ressource la moins remplie par rapport à sa réserve, et à besoin égal
  vers le lieu disponible le plus proche ;
- dans l'océan, parmi le gisement de la dernière récolte et les six plus proches : les gisements
  garnis d'abord (au moins la moitié d'un chargement, QV-13), puis la ressource la moins
  remplie ; à besoin égal, le gisement de la dernière récolte, puis le plus proche.

Une réserve pleine n'est jamais visée. Elles s'arrêtent à 6 points d'énergie, sauf tant que la première heure remplit l'énergie. Arrêtées, elles repartent seules quand la jauge est pleine, qu'un lieu est reposé et qu'il y a de la place, jusqu'à 24 h après le dernier signe du joueur ; jamais pendant un déplacement de la cellule ni pendant que la première heure remplit l'énergie. Allumée sans sortie dehors, la récolte automatique attend de la même façon (ADR 0236). Le moteur la
fait tourner pendant l'absence du joueur.

## Recherche militaire (jour 5, dans le Centrosome)

Quatre pouvoirs pour toutes les cellules filles, huit niveaux chacun. Le premier niveau coûte
300 ATP, 200 lipides et 40 protéines ; **chaque niveau coûte le double du précédent** (le
huitième : 38 400 ATP). Les derniers demandent donc une réserve que seuls les hauts niveaux de
Vacuole donnent.

| Pouvoir | Par niveau                |
| ------- | ------------------------- |
| Furie   | attaque +2 %              |
| Garde   | défense +3 %              |
| Survie  | pertes au combat −5 %     |
| Hâte    | durée des naissances −4 % |

## Palier 11 (jour 17)

- **Crise de saison.** Une par saison, tirée de la graine du monde : glaciation, anoxie ou
  impact de météorite. Annoncée au jour 17, elle frappe tout le jour 19. Comme dans l'ancien
  jeu, les mieux classés y perdent le plus (le premier : −25 % de production, selon la courbe
  (1 − place) puissance 1,5) et les trois derniers dixièmes du classement gagnent 10 %. Deux
  gènes de la bonne famille (Résilience, Métabolisme ou Mobilité) divisent le malus par deux.
- **Niveaux 11 à 15** pour les organites, sur les mêmes règles que les niveaux 6 à 10.
- **Cellules filles de rang 4**, une par famille, avec la lignée (depuis le lot 3, ADR 0104,
  décision 6B ; ADR 0106, 0108, 0200 : palier 4, et le niveau 4 des cellules filles recherché au
  Réticulum, la Pouponnière (`nursery`), le Réticulum, les Récepteurs et l'Emballeur au niveau 12 ; plus de
  date) : Chétognathe (attaque × 20),
  Ostracode (défense × 26), Krill (attaque × 15, butin × 11), Appendiculaire (butin × 30).
- **Fiche d'espèce.** Un nom latin bâti sur la famille de gènes dominante, la zone atteinte et
  la bannière (par exemple _Lycomonas krakenii_), un cousin fossile réel, le rang. La planche
  se copie pour être partagée.

## Limites connues

- La crise n'a pas de récompense propre ni de badge de survivant (l'ancien jeu en donnait un
  au Muséum, prévu au palier 12).
- La récolte automatique se règle depuis la goutte seulement, même si elle vaut aussi dans
  l'océan.
- L'ancien jeu liait les rangs de troupes à la recherche militaire ; ici les rangs s'ouvraient
  par les gènes et la date. Depuis le lot 3, ils s'ouvrent par les organites et une recherche au
  Réticulum (`researchRank`), puis par les gènes ; la recherche militaire donne des pouvoirs.
- Chiffres jamais joués par de vrais joueurs.
