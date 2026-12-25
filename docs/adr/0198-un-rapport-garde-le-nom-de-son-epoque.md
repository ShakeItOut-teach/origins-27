# ADR 0198 — Un rapport garde le nom de qui tenait la place ce jour-là

Date : 2026-12-25 · État : acceptée. Branche `occupant-date`, partie de `prochaine-version`. Répare un défaut déjà en ligne,
trouvé par la revue de `amis-donnees` (ADR 0194, dans sa branche). Une migration, aucun écran nouveau, aucun chiffre
d'équilibre, aucun format de partie : `SAVE_VERSION` ne monte pas.

## Contexte

Un nouveau joueur prend la place d'un organisme simulé (ADR 0022). Un rapport, lui, ne garde que le numéro de la place
(`o:12`) et sa date, et l'écran y met le nom de qui la tient aujourd'hui. Dès qu'un joueur arrive, les anciens rapports
prennent donc son nom, sa teinte et le camp des joueurs : « Nova recens vous a pillé » accuse quelqu'un qui n'était pas né. Le
même numéro servait aussi à l'espionnage (la fiche du nouveau montrait ce qu'on avait vu chez l'ancien) et à la liste des
ennemis déjà battus (le premier pillage contre lui ne donnait pas son accélération, ADR 0080).

## Décision

La réparation est un **choix de Claude, à confirmer**. Aucune décision du propriétaire ne parle des anciens rapports.

1. **La base dit depuis quand une place est tenue.** `lire_foule_du_monde` ajoute `since` à chaque vitrine : `places.pris_le`,
   en millisecondes. Même nom, même signature, mêmes droits. Un joueur sans place connue n'a pas de date.
2. **Le moteur ignore un joueur arrivé après l'instant demandé.** `rivalName`, `rivalFace` et `isPlayerId` reçoivent un instant,
   facultatif. Une vitrine plus récente ne compte pas : une place ordinaire retrouve le nom, la teinte et le camp de son
   organisme ; une place d'invité (ADR 0192), qui n'en a pas, dit « Un rival » et reste au camp des joueurs. Sans `since` ou
   sans instant, rien ne change.
3. **Un rapport se lit à sa date** (`foeTime`), dans la liste, dans le rapport ouvert et sur le bouton « Ne voir que les
   rapports avec… ». Ce filtre ne mélange plus l'ancien et le nouvel occupant.
4. **Un demi-tour nomme toujours un organisme.** Seuls des organismes simulés annoncent une attaque, et le joueur qui a pris la
   place est arrivé avant l'heure du rapport. Il se lit donc comme si aucun joueur daté n'était là.
5. **L'espionnage d'avant l'arrivée est oublié** (`spyHolds`) : le rapport de deux heures, son niveau et ce qu'il montrait. La
   place s'espionne de nouveau. Un espionnage déjoué par l'ancien ne se lit plus sur la fiche du nouveau.
6. **Un joueur arrivé depuis la dernière visite est un nouvel ennemi** : `withCrowd` retire sa place de la liste des ennemis
   battus, donc le premier pillage réussi contre lui donne son accélération.

### Ce que les autres voient de plus (B-18)

La vitrine dit maintenant à quel instant un joueur est arrivé dans la saison. Ce n'est ni un compte, ni un nom, ni une
heure de présence : `seenAt`, déjà public, dit sa dernière visite. Aucun écran ne l'affiche. La partie d'un joueur ne la
contient pas : seule la base l'ajoute, et une valeur écrite dans la vitrine est remplacée par la sienne.

### Compatibilité (C-16, B-20)

- Une ancienne fonction du serveur ou un site resté ouvert lisent une vitrine champ par champ : ils ignorent `since`.
- La nouvelle fonction avec l'ancienne base ne reçoit pas de date : tout se passe comme avant.
- Les rapports déjà enregistrés sont réparés à la lecture, sans les réécrire.

### Limites acceptées

- **Une attaque jouée avant l'arrivée et rentrée après** porte le nom du nouveau : le rapport est daté du retour.
- **Deux joueurs de suite sur la même place** (compte supprimé, place redonnée, ADR 0194) : les rapports contre le premier
  prennent le nom de l'organisme de la place, ou « Un rival » sur une place d'invité. Le nom du premier n'est écrit nulle part,
  et son compte est supprimé.
- **La foule est gardée une minute** : un joueur arrivé pendant la minute qui précède une visite peut rester « déjà battu ». De
  même si un pillage contre l'organisme rentre après son arrivée.

### Écarté

- **Écrire le nom dans chaque rapport** : une version de partie de plus, et les rapports déjà enregistrés resteraient faux.
- **Rendre un nom vide pour toute place reprise** : on perdrait le vrai nom de l'organisme, que le moteur sait encore.

## Contrôles

- `core/src/occupant.test.ts` : avant, à et après l'arrivée ; sans date ; place d'invité ; date abîmée ; espionnage et ennemis
  battus oubliés, ou gardés quand l'occupant n'a pas changé.
- `client/src/game/occupantReport.test.ts` : titre, nom, teinte et camp d'une défense ; demi-tour ; filtre par rival ; bouton ;
  espionnage déjoué.
- `server/src/occupant.test.ts` : la date va de la base à l'écran, et la partie enregistrée a oublié l'ancien occupant.
- `supabase/tests/acces.sql` : « la vitrine ne dit pas depuis quand sa place est tenue », « la place reprise ne porte pas la date
  de son nouvel occupant », « une vitrine sans place connue porte une date d'arrivée », et la lecture par `places_pkey` (B-12).

**Mesure (C-17)** : aucune nouvelle. Rien ne s'ajoute au jeu ; `reportsFoe` compte déjà le bouton du filtre.

**Coût** : une lecture par clé et par vitrine, une fois par minute et par monde ; une vingtaine d'octets par vitrine.
