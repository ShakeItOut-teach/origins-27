# ADR 0203 — Donner à l'alliance : voir ce qu'on donne et ce qu'on gagne

Date : 2026-12-25 · État : le panneau et le curseur sont **décidés par le propriétaire** (points 1 et 2) ; le détail est
**choix de Claude, à confirmer** partout où c'est écrit. Complète l'ADR 0038 (dons et recherche conseillée).
Branche `dons-lisibles`, partie de `prochaine-version`. Sauvegarde : version 40.

## Contexte

Le propriétaire, le 25/12/2026 :

> On ne voit pas les ressources données ni celles gagnées avec notre alliance quand on fait des dons

Chaque recherche avait son bouton « Donner ». Le prix était dit une fois, en haut de la page ; les crédits gagnés, nulle
part ; après un toucher, seule la barre avançait un peu. Donner les dix-sept dons du jour demandait dix-sept touchers.

Il a choisi sur une planche :

> 40. « Page des dons A (liste) ou B (les onze recherches ensemble, panneau fixe en bas, un seul bouton) ? » : « 40 B »
> 41. « Un curseur pour donner plusieurs fois d'un coup ? » : « 41 oui »

Le même jour, il a demandé que les recherches d'alliance se débloquent en chaînes, sur trois branches. La grille de la
planche B va donc changer. **Cette branche garde la liste des recherches et n'écrit que le panneau** : la grille et son
titre viendront avec la nouvelle planche. Le panneau ne suppose rien du nombre de recherches ni de leurs colonnes.

## Décision

1. **Toucher une recherche la choisit ; un panneau fixe en bas donne.** Il dit ce que la recherche apporte à ma
   cellule, sa jauge avec ce que ce don y ajoute, ce que je donne, ce que je gagne et ce qu'elle gagne. Un seul bouton
   donne (G-10). Il a la même hauteur pour toutes les recherches et dans tous les états.
2. **Un curseur choisit combien de dons partent ensemble**, de un à ce qui est possible maintenant ; « Max » y va d'un
   toucher.
3. **Trois chiffres en haut de la page** : les dons restants, ce que j'ai donné aujourd'hui, les crédits que mes dons
   ont rapportés aujourd'hui. Juste après un don, ils disent ce qui vient de bouger, et des crédits volent du bouton
   jusqu'au compte. Avec « réduire les animations », rien ne vole, les chiffres suffisent.

**Choix de Claude, à confirmer :**

4. **Le curseur s'ouvre sur un.** Un toucher de trop ne vide pas les réserves, et « Max » est juste à côté. Il revient à un
   après chaque don.
5. **Le compte des crédits du jour ne prend que les dons**, pas l'entraide : c'est la question posée. Changer de
   bannière dans la journée ne le remet pas à zéro.
6. **Le gain est celui de ma cellule** : « +1 188/h » de sucre plutôt que « production +6 % ». Il se calcule en
   retirant la recherche et en comparant. S'il vaut zéro (aucune cellule fille, par exemple), le pour cent le remplace.
   Au niveau 0, c'est le gain du niveau 1, en grisé. Le gain du niveau suivant est dans le « ? ».
7. **Un chantier ou un trajet plus court se dit en minutes gagnées par heure**, parce que la durée dépend de ce qu'on
   lance.
8. **« Conseillée » remplace « Recommandée »**, le mot de l'ADR 0038. Un officier conseille par une icône à côté du nom,
   pas par un second bouton.
9. **Le refus prend la place du curseur.** S'il manque une ressource, son prix passe en corail et le panneau dit
   combien il manque, dans combien de temps, et par où passer. Dons finis : le bouton dit dans combien de temps ils
   reviennent. Au maximum, il n'y a plus ni prix ni bouton.
10. **La recherche choisie ne change pas toute seule**, même quand la conseillée change : le doigt est peut-être déjà
    sur le bouton. La page s'ouvre sur la conseillée.

11. **Sur un écran bas (moins de 700 px), le panneau se serre** de 36 px, et les icônes de droite défilent au-dessus de lui :
    aucune rubrique de l'alliance ne reste cachée dessous.

## L'ordre et la sauvegarde

- **`donate` porte un `count` facultatif, de 1 à 100** (`DONATION_COUNT_MAX`). Une page ouverte avant la mise en ligne
  envoie l'ordre sans nombre : il vaut un don (C-16). Un test tient la borne au-dessus du plus grand nombre de dons
  qu'une journée permet.
- **Un lot est tout ou rien.** S'il ne passe pas en entier, rien n'est débité et l'ordre est refusé avec la raison d'un
  don seul. Un seul évènement part, avec les points du lot. Rejoué, il ne donne rien de plus.
- **`donationPlan` calcule chaque lot possible** en jouant les dons un à un dans le moteur : si la recherche conseillée
  change en route, les crédits annoncés sont encore les bons. L'écran ne calcule rien (F-01).
- **La version 40 garde `donationCredits`**, les crédits que les dons du jour ont rapportés. Une partie plus ancienne reçoit
  au moins ce que ses dons du jour ont rapporté : 40 par don. Le bonus des recherches conseillées n'était pas gardé.

Aucun prix, aucun plafond et aucun gain ne change.

## Mesure (C-17)

Au serveur, à chaque ordre accepté : `donationOne` (un don seul), `donationMany` (un lot) et `donationsGiven` (les dons
donnés). À l'écran : `legendDonate`, l'aide du panneau. On saura si le curseur sert, et combien de dons partent par toucher.

## Poids

Premier chargement : code de **362,9 à 365,0 Ko** (plafond 375, inchangé), styles de **19,0 à 18,9 Ko** (plafond 20). Le
panneau arrive avec la page de l'alliance ; seuls ses textes et le calcul du moteur sont au premier chargement.

## Contrôles

- `donations.test.ts` et `save-donations.test.ts` (moteur), `donations.test.ts` (serveur, par la porte des ordres : lot,
  ancien ordre, rejeu, nombres absurdes, tout ou rien, mesure).
- `alliance-gains.test.ts` : le gain est la différence réelle avec et sans la recherche.
- `AllianceTechs.test.ts` et `donation.test.ts` (client) : chaque état du panneau, un seul bouton principal.
- `scripts/essais/dons-alliance.cjs` : quinze états dans le vrai jeu, à quatre tailles. Il échoue si le panneau change de
  hauteur, si une ligne est coupée ou se touche, si un bouton fait moins de 44 px, ou si la dernière recherche reste dessous.

## Écarté

- **Un champ où taper le nombre** : le clavier cacherait le panneau, pour vingt-deux dons au plus.
- **Donner ce qui passe quand le lot est trop grand** : le joueur aurait donné autre chose que ce qu'il a lu.
- **Compter aussi l'entraide dans les crédits du jour** : la page des dons dirait un chiffre qui ne vient pas des dons.
