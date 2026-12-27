# ADR 0198 — Un rapport garde le nom de qui tenait la place ce jour-là

Date : 2026-12-25 · État : acceptée. Branche `occupant-date`, partie de `prochaine-version`. Répare un défaut déjà en ligne,
trouvé par la revue de `amis-donnees` (ADR 0194, dans sa branche). Une migration, aucun écran nouveau, aucun chiffre
d'équilibre, aucun format de partie : `SAVE_VERSION` ne monte pas.
Changée en partie par l'ADR 0232 (27/12/2026) : quand le joueur est parti, le rapport d'un combat entre joueurs ou d'un
espionnage réussi dit « Un rival », et celui de renforts « Un allié », au lieu du nom de l'organisme de la place.

## Contexte

Un nouveau joueur prend la place d'un organisme simulé (ADR 0022). Un rapport, lui, ne garde que le numéro de la place
(`o:12`) et sa date, et l'écran y met le nom de qui la tient aujourd'hui. Dès qu'un joueur arrive, les anciens rapports
prennent donc son nom, sa teinte et le camp des joueurs : « Nova recens vous a pillé » accuse quelqu'un qui n'était pas né. Le
même numéro servait aussi à l'espionnage (la fiche du nouveau montrait ce qu'on avait vu chez l'ancien) et à la liste des
ennemis déjà battus (le premier pillage contre lui ne donnait pas son accélération, ADR 0080).

## Décision

La réparation est un **choix de Claude, à confirmer**. Aucune décision du propriétaire ne parle des anciens rapports.

1. **La base dit depuis quand une place est tenue.** `lire_foule_du_monde` ajoute `since` à chaque vitrine : `places.pris_le`,
   en millisecondes. Même nom, même signature, mêmes droits. La date est celle de la place (saison, monde, numéro),
   pas celle du compte : une partie transférée garde la sienne. Une vitrine dont la place n'est tenue par personne n'en a pas.
2. **Le moteur ignore un joueur arrivé après l'instant demandé.** `rivalName`, `rivalFace` et `isPlayerId` reçoivent un instant,
   facultatif. Une vitrine plus récente ne compte pas : une place ordinaire retrouve le nom, la teinte et le camp de son
   organisme ; une place d'invité (ADR 0192), qui n'en a pas, dit « Un rival » et reste au camp des joueurs. Sans `since` ou
   sans instant, rien ne change. La comparaison n'est écrite qu'une fois, dans `heldAt`.
3. **Un rapport se lit à sa date** (`foeTime`), dans la liste, dans le rapport ouvert et sur le bouton « Ne voir que les
   rapports avec… ». Ce filtre ne mélange plus l'ancien et le nouvel occupant. « Refaire », sous une attaque d'avant l'arrivée,
   n'attaque pas le nouveau : « La cible n'est plus là. »
4. **Un demi-tour nomme toujours un organisme.** Seuls des organismes simulés annoncent une attaque, et le joueur qui a pris la
   place est arrivé avant l'heure du rapport. Il se lit donc comme si aucun joueur daté n'était là. De même pour un combat
   simulé, daté du retour du groupe : le moteur ne connaît pas les pertes de l'organisme, et c'est ce qui le distingue d'un
   duel. L'attaque annoncée et le groupe encore en route suivent la même règle.
5. **L'espionnage d'avant l'arrivée est oublié** (`spyHolds`) : le rapport de deux heures, son niveau et ce qu'il montrait. La
   place s'espionne de nouveau. Un espionnage déjoué par l'ancien ne se lit plus sur la fiche du nouveau.
6. **Un joueur qui prend une place est un nouvel ennemi.** La liste des ennemis battus note un joueur par sa place et sa date
   d'arrivée (`o:12@1798189200000`), et un organisme par sa place seule, comme avant. Le premier pillage réussi contre ce joueur
   donne donc son accélération, une seule fois, même si l'organisme avait été battu avant lui.

### Ce que les autres voient de plus (B-18)

La vitrine dit maintenant à quel instant un joueur est arrivé dans la saison. Ce n'est ni un compte, ni un nom, ni une
heure de présence : `seenAt`, déjà public, dit sa dernière visite. Aucun écran ne l'affiche. La partie d'un joueur ne la
contient pas : seule la base l'ajoute, et une valeur écrite dans la vitrine est remplacée par la sienne.

### Compatibilité (C-16, B-20)

- Une ancienne fonction du serveur ou un site resté ouvert lisent une vitrine champ par champ : ils ignorent `since`.
- La nouvelle fonction avec l'ancienne base ne reçoit pas de date : tout se passe comme avant.
- **`SAVE_VERSION` reste à 39** (B-20) : la liste des ennemis battus garde sa forme, des textes non vides, triés, sans doublon. La
  version d'avant relit donc une partie écrite par celle-ci sans la refuser, et celle-ci relit une ancienne liste telle quelle.
- Les rapports déjà enregistrés sont réparés à la lecture, sans les réécrire.

### Limites acceptées

- **Un vieux rapport sans détail du combat**, d'une attaque jouée avant l'arrivée et rentrée après, porte le nom du nouveau : il
  est daté du retour, et rien n'y dit que le combat était simulé.
- **Deux joueurs de suite sur la même place** (compte supprimé, place redonnée, ADR 0194) : les rapports contre le premier
  prennent le nom de l'organisme de la place, ou « Un rival » sur une place d'invité. Le nom du premier n'est écrit nulle part,
  et son compte est supprimé.
- **Un joueur déjà pillé avant la mise en ligne** est noté par sa place seule : il peut redonner une fois son accélération.
- **La foule est gardée une minute** : un organisme espionné pendant la minute qui suit l'arrivée du joueur laisse un espionnage
  daté d'après elle. Ce qu'on a vu de l'organisme se lit alors sur la fiche du joueur, pendant deux heures au plus.
- **La date d'un espionnage se déduit de son échéance** : changer sa durée en cours de saison daterait mal ceux qui valent
  encore, pendant une durée d'espionnage au plus.

### Écarté

- **Écrire le nom dans chaque rapport** : une version de partie de plus, et les rapports déjà enregistrés resteraient faux.
- **Rendre un nom vide pour toute place reprise** : on perdrait le vrai nom de l'organisme, que le moteur sait encore.

### Écart réparé (C-13)

Cette branche mêlait deux rangements à la correction : la lecture d'un numéro de place (`slotOf`, dans `places.ts`) et la barre
du filtre dans son propre composant. Ils sont sortis dans `rangement-occupant`, sans changement de comportement, relue et entrée
la première, puis fusionnée ici sans réécrire l'historique.

## Contrôles

- `core/src/occupant.test.ts` : avant, à et après l'arrivée ; sans date ; place d'invité ; date abîmée ; espionnage oublié,
  ou gardé quand l'occupant n'a pas changé ; accélération du premier pillage. `incoming-raid.test.ts` : l'attaque annoncée.
- `client/src/game/occupantReport.test.ts` : titre, nom, teinte et camp d'une défense ; demi-tour ; combat simulé et duel ;
  « Refaire » ; filtre par rival ; bouton ; espionnage déjoué. `marches.test.ts` et `Strikes.test.ts` : le groupe en route.
- `server/src/occupant.test.ts` : la date va de la base à l'écran, et la partie enregistrée a oublié l'espionnage de l'ancien.
- `supabase/tests/acces.sql` : « la vitrine ne dit pas depuis quand sa place est tenue », « la place reprise ne porte pas la date
  de son nouvel occupant », « une vitrine sans place connue porte une date d'arrivée », « une vitrine dont la place n'est plus
  tenue porte la date d'une autre place », « la vitrine d'une partie transférée a perdu sa date d'arrivée », et la lecture par
  `places_saison_monde_place_key` (B-12).

**Mesure (C-17)** : aucune nouvelle. Rien ne s'ajoute au jeu ; `reportsFoe` compte déjà le bouton du filtre.

**Coût** : une lecture par clé et par vitrine, une fois par minute et par monde ; une vingtaine d'octets par vitrine.
