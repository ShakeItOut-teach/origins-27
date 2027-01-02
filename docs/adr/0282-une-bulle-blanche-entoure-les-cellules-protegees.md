# ADR 0282 — Une bulle blanche entoure les cellules protégées

Date : 2027-01-01 · État : demandé par le propriétaire ; ce qui n'est pas entre guillemets est de
Claude. Complète l'ADR 0169 (la carte) ; aucune règle de protection ne change.

## Contexte

Le propriétaire, le 01/01/2027, mot pour mot :

> « J'aimerais bien que les joueurs qui sont encore sous protection bénéficient d'une bulle visible
> par les joueurs de la map. Pareil pour les joueurs sous protection de nuit. Faisons un film
> protecteur plus blanc qui montre cela »

Jusqu'ici, il fallait ouvrir la fiche d'un rival pour apprendre qu'on ne peut pas l'attaquer.

## Décision

1. **Une seule bulle pour tous les cas** : bouclier, absence, nuit, débutant d'avant le palier 6. Elle
   ne dit jamais la raison : les autres joueurs n'ont pas à savoir que quelqu'un dort.
2. **La bulle et le refus d'attaque lisent la même chose** : `isSheltered`, dans `core`, à côté de
   `versusBlock`. Les autres refus (trop faible, déjà attaqué trois fois, « sur ses gardes »)
   ne sont pas une protection : pas de bulle.
3. **Où** : sur la carte de près et de loin, dans le tableau de la carte, en tête de la fiche du rival,
   et autour de sa propre cellule. La fiche d'un joueur, au classement, n'en a pas : elle ne montre pas
   le bouclier, c'est voulu (B-18).
4. **Un Spécimen n'en a jamais** : aucune règle ne le protège.
5. **Le dessin** : un filet blanc (`--white`) hors de l'anneau du camp, un film translucide au bord,
   deux reflets fixes, la lumière en haut à gauche. Rien ne bouge et rien ne brille (G-30). L'anneau,
   la forme du camp, le niveau et le nom restent au-dessus.
   La bulle du joueur, sur la carte, est plus fine que celle des autres (`--reach` à 5 % au lieu de 13 %) :
   au téléphone, au plus près, elle mordait sur l'anneau de ses voisins. Deux filets voisins peuvent encore
   se croiser de 2 à 3 px. Le propriétaire avait accepté le premier dessin (« Oui, garde la bulle comme
   ça », 01/01/2027). Le 02/01/2027, à la question de l'amincir un peu ou de la garder, où Claude conseillait de
   l'amincir, il a répondu, mot pour mot : « Change toutes les recommandations proposées elles sont
   cohérentes ». Cette réponse vaut pour l'ensemble des recommandations, pas pour ce seul point.
6. **Elle disparaît seule** à l'instant où la protection finit.
7. « Protégée » est dit au lecteur d'écran, et le « ? » de la carte l'explique.

## La protection qui commence sans le joueur

La vitrine d'un joueur est calculée à sa dernière visite. Deux protections commencent pourtant sans
lui : **une nuit qui débute après son départ**, et **le bouclier d'une heure après une attaque perdue en
son absence**. Le serveur refusait bien l'attaque, mais personne ne voyait la bulle. Or on dort
presque toujours après être parti. Le serveur calcule donc la fin de protection quand il montre la foule.

8. **La base rend le strict nécessaire, au serveur seul.** `lire_foule_du_monde`, déjà appelée une fois par
   minute et par monde, rend en plus `gardes` : pour chaque place, `shieldUntil`, `nightStart` et
   `nightOffUntil` de la partie gardée. C'est la partie que lit le refus d'attaque.
9. **Le moteur calcule, à l'instant de la réponse** : `withShields` appelle `protectedUntil`, la fonction du
   refus, et met la fin dans `shield`. La foule gardée une minute en mémoire ne retarde donc pas une nuit
   réglée avant. Un changement dans la partie (un bouclier reçu, une nuit réglée ou rompue) peut, lui,
   avoir **une minute de retard**, comme tout le reste de la foule : c'est accepté. L'écran déjà ouvert
   d'un autre joueur l'apprend à son prochain échange avec le serveur.
10. **Rien d'autre ne sort.** `gardes` est à part des vitrines et n'est jamais recopié, ni dans la réponse, ni
    dans un journal. Une nuit à venir ne se devine pas : rien n'est envoyé avant son début, même si un
    bouclier doit finir pendant elle. Une protection finie envoie 0, pas son ancienne fin, qui
    dirait l'heure d'un combat.
11. **Ce qu'on peut déduire** : pendant la protection, `shield` dit sa fin, comme la fiche du rival l'affiche
    déjà (« encore 3 h »). Comme la durée d'une nuit est connue, qui note cette fin plusieurs jours de
    suite peut deviner une nuit. C'était déjà vrai d'un joueur passé pendant la sienne ; c'est
    maintenant vrai de tous. Le cacher demanderait de ne plus afficher le temps restant.
12. **Une panne ou une base d'avant** : sans `gardes`, ou pour une place sans partie, la fin de la vitrine
    sert comme avant. Le serveur d'avant ignore `gardes`. Les deux ordres de mise en ligne marchent.

Une migration, `20270101120000` : elle remplace une fonction, sans toucher à une table, sans verrou sur les
données. Écarté : écrire le réglage de la nuit dans la vitrine, sans migration. Le bouclier reçu en
l'absence n'y serait pas, sauf à réécrire la vitrine d'un autre joueur pendant sa visite, et les
joueurs déjà partis n'auraient pas de bulle avant de revenir.

**Le coût**, pour 500 joueurs, calculé et non mesuré en ligne : aucune requête de plus ; par minute et par
monde, 500 parties relues par leur clé (environ 9 Ko chacune, 3 Ko compressées, soit 1,5 Mo), 42 Ko de
plus de la base au serveur, rien de plus vers les joueurs.

## Contrôle

`packages/client/src/game/shelter.test.ts` (chaque cas, la fin, et la bulle liée au refus),
`packages/client/src/ui/Shelter.test.ts`, `packages/client/src/ui/CutLegend.test.ts` ;
`packages/server/src/withShields.test.ts` (chaque cas de nuit et de bouclier),
`packages/server/src/shields.test.ts` (la fin envoyée et le refus à la même seconde, et rien de la nuit
dans la réponse), `supabase/tests/acces.sql` (ce que rend la base) ; dans un vrai
navigateur, `scripts/essais/bulle-de-protection.cjs`.
