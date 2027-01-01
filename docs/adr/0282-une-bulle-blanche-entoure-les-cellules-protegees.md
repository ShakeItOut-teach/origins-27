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
6. **Elle disparaît seule** à l'instant où la protection finit.
7. « Protégée » est dit au lecteur d'écran, et le « ? » de la carte l'explique.

## Ce que la bulle ne sait pas encore

La vitrine d'un joueur est calculée à sa dernière visite. Deux protections commencent pourtant sans
lui : **une nuit qui débute après son départ**, et **le bouclier d'une heure après une attaque perdue en
son absence**. Le serveur refuse bien l'attaque, mais aucun autre joueur ne voit la bulle avant que le
protégé revienne. Ce défaut existait déjà dans la fiche du rival.

Le plus petit ajout sûr, côté serveur, à décider à part : en lisant la foule d'un monde (une lecture par
minute, déjà faite), la base rend aussi, pour le serveur seul, `shieldUntil`, `nightStart` et
`nightOffUntil` de chaque partie ; le serveur calcule la fin de protection à cet instant avec
`protectedUntil`, la met dans `shield`, et n'envoie rien d'autre. L'heure de la nuit ne sort jamais du
serveur.

## Contrôle

`packages/client/src/game/shelter.test.ts` (chaque cas, la fin, et la bulle liée au refus),
`packages/client/src/ui/Shelter.test.ts`, `packages/client/src/ui/CutLegend.test.ts` ; dans un vrai
navigateur, `scripts/essais/bulle-de-protection.cjs`.
