# ADR 0249 — Un rival pillé garde sa rancune

Date : 2026-12-28 · État : acceptée (demande du propriétaire du 28/12/2026).
Branche `rancune-gardee`, partie de `prochaine-version`.

## Contexte

Le propriétaire, le 28/12/2026 vers 13 h, mot pour mot :

> « Corrige aussi la rancune des rivaux quand c'est prêt »

Il répondait à ceci, écrit par Claude :

> « Un rival que tu pilles est censé chercher à se venger pendant environ 26 heures. En réalité, il oublie dès que
> tu reviens dans le jeu. (…) La corriger ne donnerait pas plus d'attaques, mais elles viendraient plus souvent de
> ceux que tu as pillés. Je le ferai à part, après les lots promis, avec ses propres mesures pour ne pas pénaliser
> ceux qui jouent peu. »

La règle existe depuis le 07/12/2026 (ADR 0073, décision 2 ; journal d'équilibrage du même jour). Un rival défensif
pillé a six fois plus envie de venir, un opportuniste quatre fois, jusqu'à 24 heures après la réouverture de sa place.

Le moteur la lit dans `placeReadyAt`, l'instant où une place pillée se rouvre. Mais `settle`
(`packages/core/src/advance.ts`) effaçait cette entrée dès l'instant passé : à minuit, à chaque visite et à chaque ordre.
La rancune ne tenait donc que les deux heures de repos de la place, puis jusqu'à la première de ces trois choses.

## Décision

1. **L'entrée d'un rival reste jusqu'à la fin de sa rancune**, puis part. Un lieu, une proie, un gisement, un
   prédateur ou un Léviathan s'oublient dès qu'ils sont prêts, comme avant.
2. **Aucun chiffre du jeu ne change** : ni la durée, ni l'envie de chaque caractère, ni les délais entre deux attaques.
   Le nombre d'attaques reste presque le même, sans être garanti : la suivante dépend de l'issue de la précédente, et
   l'attaquant n'est plus toujours le même.
3. **Une seule définition** : `packages/core/src/grudge.ts` dit quand une rancune finit. Le tirage de l'attaquant et
   le ménage la lisent tous les deux.
4. **Un pillage raté ne laisse pas de rancune**, comme depuis toujours. Le journal du 07/12/2026 et deux commentaires
   disaient le contraire : c'était une erreur de lecture du code par Claude, pas une décision du propriétaire. L'ADR 0073
   dit « vient de le piller ».
5. **L'aide le dit** (choix de Claude). Une question à part, « Et si je pille un rival ? », s'ouvre au palier des attaques. La
   réponse à « Peut-on m'attaquer ? » n'avait plus de place : 25 mots, le maximum. Comme toute question de l'aide, elle a son compteur
   d'ouvertures (`faqRevenge`) ; la base n'a rien à changer. Elle dit la durée depuis le retour du groupe, lue dans les données
   (`{h:revengeHours}`) : le repos de la place, puis la rancune.

## Ce qui ne bouge pas

- **Le repos.** Une entrée passée ne ferme rien : `restingMs` rend 0, la place se pille à nouveau, et l'écran ne montre
  aucun compte à rebours.
- **La sauvegarde.** Sa forme est la même (un identifiant, un instant) : pas de nouvelle version. Une version d'avant
  relit ces entrées sans erreur et les efface à la visite suivante : le retour arrière est simple.
- **Sa taille.** Une entrée pèse une vingtaine de signes. Il y en a une au plus par rival, et chacune part 24 heures
  après la réouverture de la place.
- **Les autres joueurs.** Cette table ne sort pas de la partie de celui qui pille.
- **Un site resté ouvert** peut montrer un autre attaquant que le serveur jusqu'au rechargement, comme avant.

Le serveur calcule une absence d'un bond, l'écran par petits pas. Après un pillage, ils pouvaient désigner deux
attaquants différents ; ils désignent maintenant le même.

Une rancune déjà effacée en ligne ne revient pas. Toutes les autres comptent, même celle d'un pillage rentré avant la mise en
ligne, si la partie n'a pas avancé depuis : au retour d'un joueur absent, toute son absence est rejouée avec la nouvelle règle.

## Ce qui a été mesuré

Le 28/12/2026, saisons entières de robots, ancien puis nouveau moteur, dans les mêmes mondes. Le détail est au journal d'équilibrage.

- **La rancune compte enfin.** Deux visites et deux pillages par jour, 160 mondes : elle était lue 736 fois sur 2 338 où elle était
  due, elle l'est 2 377 fois sur 2 377. Les attaques annoncées viennent d'un rival pillé 1 496 puis 1 898 fois.
- **Pas plus d'attaques subies** : 8,69 puis 8,56 par saison dans ce rythme (écart −0,14, erreur type 0,18). De même dans les autres.
- **Pas de perte de puissance visible.** Dans ce rythme, où la mesure est la moins précise : +1,0 % (erreur type 1,9 %). Une perte de moins de 3 % n'y est
  pas exclue ; de moins de 1,2 % quand on pille le soir ; de moins de 1 % dans les autres rythmes qui pillent.
- **À un instant donné**, garder la rancune baisse la force attendue de l'attaquant, de 0,5 % à 5 % selon le rythme : le pillard, qui
  frappe le plus fort, est un peu moins souvent tiré. Sans pillard voisin, elle monte de 0,3 % à 2,3 %.

## Limite acceptée

La rancune suit la place, pas son occupant. Un joueur pillé ne se venge jamais par ce tirage, qui ne prend que des
organismes simulés. S'il supprime son compte avant la fin de la rancune, l'organisme qui reprend sa place en hérite jusqu'à
cette fin : il a plus de chances d'être l'attaquant, sans une attaque de plus. L'éviter tout à fait demanderait d'écrire
dans la partie qui a été pillé.

## Ce qu'on vérifie

`packages/core/src/grudge.test.ts`. Dans la goutte et dans l'océan : la rancune tient après une visite, un ordre et
minuit ; elle finit à l'heure et ne laisse rien dans la sauvegarde ; la place reste ouverte ; d'un bond ou par petits
pas, le même attaquant vient. Dans la goutte seulement, car le code est le même dans l'océan : un pillage raté n'en
laisse pas ; les autres lieux s'oublient comme avant.

`packages/server/src/chatQuest.test.ts` : une quête de discussion (ADR 0247) finie à la lecture des messages écrit la partie sans
effacer une rancune en cours, et efface celle qui est finie.
