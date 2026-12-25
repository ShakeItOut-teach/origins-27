# ADR 0022 — Un monde a 500 places : la répartition des joueurs entre les mondes d'une saison

Date : 2026-11-30 · État : appliquée par la tâche R-11 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Le propriétaire a décidé le 29/11/2026 (D2, ADR 0018) : « le joueur n° 501 d'une saison : un autre monde ; un monde a 500 places ; plein, il en
ouvre un deuxième ». Il n'a rien décidé d'autre et n'a pas lu cet ADR : tout ce qui suit, au-delà
de cette phrase, est une proposition technique qu'il peut changer. La liste de ce qui reste à
décider par lui est à la fin.

Mise à jour du 30/11/2026 : le propriétaire a répondu sur les mondes (ADR 0023) : « Pour
l'instant deux mondes ne peuvent et ne pourront jamais communiquer. » Les points 3 (alliances
communes) et 4 (guerres entre mondes) de « Ce qui reste à décider » sont tranchés : il n'y en
a pas. Les six autres restent ouverts.

Mise à jour du 24/12/2026 (construit dans le moteur et le serveur, ADR 0192 ; personne ne reçoit ces
places avant la branche `amis-donnees`) : un océan plein accueillera dix joueurs de
plus, 501 à 510, seulement des amis invités par un lien (ADR 0186). Le 501ᵉ joueur venu sans lien va toujours dans un autre monde.

Mise à jour du 25/12/2026 : le point 8 de « Ce qui reste à décider » est tranché pour un ami invité. À « Quand un joueur supprime son compte, sa
place peut-elle servir à un ami invité ? », il a répondu « 24 oui » (ADR 0186). Pour un joueur venu sans lien, rien
n'est décidé. Le compteur de `prendre_place` ne revient jamais en arrière : une place qu'il a déjà passée n'est pas redonnée. Mais une
place prise d'avance par un ami invité, puis libérée, est donnée quand il y arrive (**choix de Claude, à confirmer** ; ADR 0194,
point 8). **Choix de Claude** : la place est rendue propre avant de servir.

## Contexte

La règle B-14 du livre de règles (`docs/regles/backend.md`) veut qu'un monde ait une taille
fixe, lue dans `data`, et que la base refuse d'y placer un joueur de plus. Son contrôle était
« Machine, à construire ». L'audit du 29/11/2026 (`docs/regles/audit-2026-11-29/audit-serveur.md`,
écart n° 2) a constaté :

- `prendre_place` donnait les places 0, 1, 2… sans fin : tous les joueurs d'une saison dans le
  même océan ;
- `lire_foule` renvoyait toutes les vitrines de la saison, sans borne, dans chaque réponse ;
- `readCrowd` (`packages/core/src/crowd.ts`) n'en gardait que 1 000 : au-delà, des humains
  devenaient invisibles, et une vitrine placée après la 500e n'avait aucun organisme à remplacer.

## Décision

1. **La taille d'un monde** est `BALANCE.world.organisms` (500) dans `packages/data` : un humain
   prend la place d'un organisme simulé, un monde a donc autant de places que d'organismes. Aucun
   chiffre nouveau, ni dans `data` ni ailleurs. Le serveur passe ce chiffre à la base
   (`p_taille`) ; aucun chiffre d'équilibrage n'est écrit dans le SQL (règle B-03).
2. **La base tient la limite** (migration `20261130000005_un_monde_de_500_places.sql`) :
   - une table `places` : la saison, le monde et la place de chaque joueur, une ligne par compte
     (réécrite quand le joueur prend une place dans une saison suivante, effacée avec le compte) ;
   - `prendre_place (p_saison, p_joueur, p_taille)` verrouille la ligne de la saison
     (`select … for update`), puis donne la place suivante du monde ouvert ; quand ce monde a reçu
     `p_taille` places, il ouvre le monde suivant (`saisons.monde_ouvert`) et y donne la place 0.
     Un joueur qui a déjà sa place dans la saison la retrouve, sans en prendre une autre. Une
     place déjà tenue (une partie recopiée, une place écrite à la main) est sautée : la boucle
     avance d'une place par tour, deux mondes entiers au plus, et ouvre le monde suivant quand le
     monde ouvert est plein. Sans ce saut, une place déjà tenue ferait échouer chaque appel sur
     la contrainte unique, compteur compris : plus aucun nouveau joueur n'entrerait ;
   - **pourquoi un verrou** : compter les places d'un monde puis en donner une est un « lire puis
     écrire ». Une contrainte seule ne peut pas dire « pas plus de 500 lignes par monde » sans un
     chiffre écrit dans la base. Le verrou de la ligne de la saison fait passer deux appels l'un
     après l'autre : le second relit le compteur et les places écrits par le premier. En plus,
     **la contrainte unique** `(saison, monde, place)` refuse, quoi qu'il arrive, deux joueurs à
     la même place d'un monde ;
   - le verrou ne sert qu'aux nouveaux joueurs (un joueur qui a sa place ne le prend pas) : il
     ne ralentit pas les visites.
3. **Deux mondes d'une même saison ne se voient pas et ne se touchent pas.** C'est le choix le
   plus simple et le plus sûr ; le code d'aujourd'hui n'impose rien d'autre. Chaque monde a sa
   foule, ses gisements, ses classements, sa politique et sa discussion. Les deux mondes
   partagent la même graine : le même océan, les mêmes organismes simulés, aux mêmes places.
   `monde_de (p_saison, p_joueur)` dit le monde d'un joueur ; toute fonction entre joueurs s'en
   sert. Ce qui se passe entre joueurs, et ce que devient chaque chose :

   | Entre joueurs                          | Où                                                                         | Ce que fait la migration                                   |
   | -------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
   | Vitrines (ce que les autres voient)    | `vitrines`, `montrer_vitrine`, `vitrine_de`                                | colonne `monde`, clé `(saison, monde, place)`              |
   | La foule lue à chaque visite           | `lire_foule_du_monde`                                                      | un monde, au plus `p_taille` vitrines et `p_prises` prises |
   | Toutes les vitrines d'une saison       | `lire_vitrines`                                                            | retirée : le serveur ne s'en servait pas                   |
   | Prises dans les gisements              | `prises`, `prendre_gisement`                                               | colonne `monde`, clé `(saison, monde, gisement)`           |
   | Le joueur d'une place                  | `place_de`                                                                 | cherché dans le monde de celui qui demande                 |
   | Attaques                               | `attaques`, `noter_attaque`, `attaques_dues`                               | colonne `monde` ; la cible est cherchée dans le monde      |
   | Renforts                               | `renforts`, `noter_renfort`, `trouver_attaque`                             | seulement pour une attaque du monde de l'aidant            |
   | Combat réglé                           | `regler_attaque`, `renforts_de`                                            | inchangés : ils suivent une attaque déjà dans son monde    |
   | Espionnages                            | `espionnages`, `noter_espionnage`                                          | colonne `monde` ; refusé si la cible est d'un autre monde  |
   | Fils d'alliance                        | `lire_fils`                                                                | le monde du joueur seulement                               |
   | Votes et chef d'une bannière           | `votes_chef`, `voter_chef`, `voix_du_monde`, `chef_de`                     | colonne `monde` ; un chef par bannière et par monde        |
   | Guerres                                | `guerres`, `declarer_guerre`                                               | colonne `monde`, clé `(saison, monde, banniere, ennemie)`  |
   | Discussion d'alliance et signalements  | `messages_alliance`, `ecrire_message`, `lire_messages`, `signaler_message` | colonne `monde` ; le banc d'un monde                       |
   | Classements, ligues, concours, Gazette | `packages/core`, calculés sur la foule                                     | dans le monde, puisque la foule est celle du monde         |
   | Transfert d'une partie anonyme         | `transferer`                                                               | la place (et donc le monde) suit la partie                 |
   | Muséum, avis, statistiques du joueur   | `planches`, `avis`, `presences`…                                           | rien : ce n'est pas entre joueurs                          |
   | Statistiques du gardien                | `statistiques_*`                                                           | totaux de toute la saison ; `mondes` : les mondes ouverts  |

4. **Ce qui existe déjà est le monde 1**, sans rien réécrire : la colonne `monde` vaut 1 par
   défaut, et les places des parties de la saison en cours sont recopiées dans `places`
   (monde 1, place de l'état). La saison d'une partie est la colonne `etats_joueur.saison`,
   écrite à sa création avec la saison où sa place a été prise. Une partie d'une saison
   précédente n'est pas recopiée : son numéro de place est celui d'une autre saison. Une partie
   sans place connue est au monde 1. Le compteur `prochaine_place` de la saison n'est pas
   touché : le monde 1 continue là où il en est, et saute les places déjà tenues.
5. **Le serveur** (`packages/server`) prend la place pour le joueur de la visite
   (`repositories.ts`), lit la foule de son monde (`season.ts` : `monde_de` puis
   `lire_foule_du_monde`), ce qui ajoute un appel à la base par visite (petit, par la clé de
   `places`),
   la garde une minute par monde, huit mondes au plus par instance (règle B-14 : une mémoire
   d'instance bornée), et dit à la base qui demande pour `place_de`, `trouver_attaque` et
   `prendre_gisement`.
6. **Le moteur** (`packages/core/src/crowd.ts`) écarte une vitrine dont la place sort du monde
   et relit au plus une vitrine par place du monde : plus d'humain compté mais invisible. Il reste
   pur et déterministe. `CROWD_MAX_TAKEN` (5 000, déjà dans le moteur) est exporté : le serveur
   ne demande pas plus de prises à la base que le moteur n'en relit.
7. **Le contrôle de B-14** existe : `supabase/tests/acces.sql`, « ECHEC : le joueur n° 501 » — 501 appels à
   `prendre_place` sur une saison à part, les 500 premiers au monde 1 (places 0 à 499), le 501e
   au monde 2 ; une place reprise est rendue telle quelle ; la contrainte unique refuse un
   doublon ; une place tenue d'avance est sautée, et un monde dont toutes les places restantes
   sont tenues ouvre le suivant ; `lire_foule_du_monde` sur 600 vitrines n'en rend que 500,
   d'un seul monde ; chaque échange entre joueurs du tableau reste dans son monde. Section 8 ter :
   les plans d'exécution (règle B-12), vérifiés par la machine à chaque passage de la CI. Côté serveur : `repositories.test.ts`,
   `router.test.ts` (deux mondes, deux foules, jamais mélangées), et `scripts/try-function.cjs`.
   La ligne B-14 sort de `controles_a_construire` dans `docs/regles/dette.json`, et la phrase
   « Contrôle » de B-14 dans `docs/regles/backend.md` dit ce qui est contrôlé.

## Compatibilité avec le serveur déjà en ligne (règles B-11, C-16)

Les migrations passent avant la nouvelle fonction du serveur, et un déploiement de la fonction
peut échouer : rien de ce que le serveur en ligne appelle ne disparaît ni ne casse.

- `prendre_place`, `place_de`, `trouver_attaque` et `prendre_gisement` acceptent encore les
  appels d'avant : leurs nouveaux paramètres ont une valeur par défaut qui veut dire « le monde
  1 », le seul qui existe avant. Sans joueur ni taille, `prendre_place` donne la place suivante
  sans plafond, comme avant ; cet appel est refusé dès qu'un deuxième monde est ouvert (sinon un
  ancien serveur donnerait un numéro du monde 2 à un joueur rangé au monde 1). Une place pour un
  joueur sans taille de monde est refusée.
- `lire_foule (bigint)` et `voix_des_bannieres (bigint)` restent telles quelles. La lecture
  bornée d'un monde porte un nouveau nom, `lire_foule_du_monde`, et les voix d'un monde
  `voix_du_monde` (règle B-10 : un nom, une seule version). L'ancienne `lire_foule` marche avec
  la nouvelle clé des vitrines, mais lit tous les mondes de la saison, sans borne, et ses voix
  peuvent mélanger deux mondes : c'est sans effet tant qu'il n'y a qu'un monde, c'est-à-dire
  pendant la mise en ligne.
- `chef_de` change de paramètres : le serveur ne l'appelle pas.
- Ces chemins d'avant se retirent par une migration suivante, une fois le nouveau serveur en
  ligne : tâche R-138 du plan.

## Ce qu'on risque

- **Des places perdues.** Le compteur avance à chaque place donnée. Une place prise puis jamais
  jouée (compte supprimé, partie jamais écrite) reste vide : le monde 1 « plein » peut compter un
  peu moins de 500 humains. Avant cette migration, une nouvelle partie qui échouait à s'écrire
  reprenait une place à chaque essai ; le compteur de production peut donc être un peu au-dessus
  du nombre de joueurs. Maintenant, un joueur qui a déjà sa place la retrouve.
- **Une nouvelle saison.** Rien ne remet aujourd'hui les parties en cours à zéro quand une saison
  commence : elles gardent leur place et vont au monde 1 de la nouvelle saison, sans être
  comptées par `prendre_place`. C'était déjà le cas avant ; la tâche qui fera passer les joueurs
  d'une saison à la suivante devra leur faire prendre une place.
- **Un monde presque vide.** Le joueur n° 501 arrive seul dans le monde 2 : son océan n'a que des
  organismes simulés jusqu'à l'arrivée des suivants.
- **Les mesures du gardien** additionnent tous les mondes d'une saison ; seul `mondes` (le nombre
  de mondes ouverts) est nouveau, et l'écran des statistiques ne l'affiche pas encore. `chefs`
  compte désormais les couples (monde, bannière) qui ont un chef : deux mondes qui ont chacun un
  chef « tox » comptent deux chefs.
- **Les index** `attaques_par_saison` et `espionnages_par_saison` sont retirés : les index du
  monde commencent par la saison et servent les mêmes requêtes.

## Ce qui reste à décider par le propriétaire

Rien de ce qui suit n'a été décidé par lui ; la proposition technique ci-dessus s'applique tant
qu'il n'a pas répondu :

1. **La répartition.** Proposition appliquée : le monde ouvert se remplit dans l'ordre
   d'arrivée, et le suivant ne s'ouvre que quand il est plein. Autres possibilités : remplir
   plusieurs mondes en même temps, regrouper par langue ou par fuseau, ouvrir un monde neuf
   chaque jour…
2. **Ce que voient entre eux deux mondes.** Proposition appliquée : rien du tout.
3. **Les alliances (bannières, chefs, discussion)** : une bannière par monde (proposition), ou
   des bannières communes à tous les mondes d'une saison.
4. **Les guerres** entre bannières : dans un monde seulement (proposition), ou entre mondes.
5. **Les classements** : par monde (proposition), ou aussi un classement de toute la saison.
6. **Le Muséum** : il reste propre à chaque joueur ; faut-il y dire de quel monde venait l'espèce ?
7. **Changer de monde** : un joueur peut-il rejoindre un ami dans un autre monde ?
8. **Les places perdues** : faut-il redonner la place d'un compte supprimé à un nouveau joueur ?
