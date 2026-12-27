# ADR 0215 — Relire le code d'ami après le verrou

Date : 2026-12-26 · État : proposée ; ce qui n'est pas du propriétaire est marqué « choix de Claude, à confirmer ». Branche `place-ami-relue`,
partie de `prochaine-version` (a3d369a5). Suite des ADR 0194, 0199, 0205 et 0211. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 7.3, 7.4 et 12.

Change en partie l'ADR 0209 (« Ce qui reste », deuxième point) : l'ami né pendant le transfert n'est plus inscrit sous l'ancien compte.

Changée en partie par l'ADR 0225 (27/12/2026) : la boucle de verrous est dans `verrouiller_amis`, partagée avec les demandes d'ami, et prend les deux comptes avant les verrous d'amis. « Ce qui
reste » : le deuxième point est fermé (l'arrivée garde sa place, sans erreur), le troisième est fait. Deux fonctions de plus prennent ces verrous, dans le même ordre.

Une migration, rien à l'écran, aucun format de partie changé, aucune règle du livre changée.

## Contexte

P est un visiteur, Q le compte par courriel où il passe, N un ami qui naît par le lien de P.

`prendre_place_ami` lisait à qui est le code, prenait une place, puis attendait le verrou d'amis de N et de P. Si le transfert de P vers Q finissait pendant
cette attente, elle écrivait quand même l'invitation et l'amitié sous P. Plus personne n'ouvre P : l'ami n'était l'ami de personne, et le coffre
était perdu pour Q. La conception demandait de corriger cela avant la page Amis.

## Décision

1. **La fonction relit à qui est le code une fois les verrous obtenus**, dans une instruction à part. En PL/pgSQL, chaque instruction voit ce qui est écrit
   quand elle commence : la même instruction, commencée avant l'attente, reverrait P.
2. **Le code est resté à P** : rien ne change. Un transfert qui commence ensuite attend N, puis emporte cet ami avec les autres (ADR 0209).
3. **Le code est passé à Q** : l'invitation, l'amitié et la nouvelle vont à Q, donc le coffre aussi, quand N atteint le palier 4. La borne de trente amis se
   compte sur Q. La place ne bouge pas : la partie de P, et sa place, sont passées à Q dans la même transaction que le code.
4. **Le code ne marche plus** (Q avait déjà le sien, ou P a fini de supprimer son compte avant la relecture) : N garde la place prise et finit comme avec un code inconnu, sans
   ami, ni invitation, ni coffre, pour lui comme pour qui l'invitait. Cette place peut être une des dix d'invités. B-14 reste respectée : elle se
   juge quand la place est donnée (conception, 7.3), et N arrivait alors par un code valide. La place compte toujours parmi les dix, et `prendre_place` n'en
   donne toujours aucune. **Choix de Claude, à confirmer.**
5. **À qui est le code, et la place de cette personne, se lisent en une seule instruction.** En deux, un transfert fini entre les deux faisait
   chercher la place de P, déjà partie : l'ami naissait dans un autre océan.

Même signature, mêmes droits, même forme de réponse.

### Les verrous (B-29)

La conception prévoyait d'ajouter le verrou de Q **après** ceux de N et de P. **Ce n'est pas ce qui est fait** : quand Q vient avant l'un des deux, les verrous ne
seraient plus pris par identifiant croissant, ce que B-29 interdit. La branche 9 (`repondre_ami`) prendra le verrou de Q, puis celui de P : elle tiendrait Q et attendrait
P pendant que la naissance tient P et attend Q.

À la place, la fonction **rend les verrous de N et de P, puis prend ceux de N et de Q, dans l'ordre**. Les verrous sont pris dans un bloc `begin … exception` : si le
code a changé de joueur, le bloc échoue exprès (code `OA001`, à lui seul), et PostgreSQL rend les verrous pris depuis son début
([explicit-locking, 13.3](https://www.postgresql.org/docs/17/explicit-locking.html), lu aussi dans son code, version 17). La place, prise avant le bloc, reste. L'ordre
de la partie 7.4 ne change donc pas.

**Pourquoi deux fonctions ne peuvent pas s'attendre l'une l'autre sur ces verrous :**

- Deux fonctions seulement les prennent (clé 27003, cherchée dans toutes les migrations) : `prendre_place_ami`, appelée seule ou par `accueillir_joueur`, et
  `porter_la_partie`, appelée par `transferer` et `reprendre_partie`. Chacune les prend par identifiant croissant : qui attend un verrou n'en tient que de
  plus petits. Un cercle demanderait que l'un d'eux en tienne un plus grand.
- Pendant qu'elle attend, une naissance tient la saison, sa place neuve, et les voix données à l'ancien occupant de cette place. Un transfert qui tient un verrou
  d'amis n'en demande aucune : il a fini avec les places avant, et ne prend jamais la saison.
- Pendant qu'il attend, un transfert tient des comptes (`for key share`), des parties, des places. Une naissance ne demande plus de place
  ni de partie après ses verrous, et un compte `for key share` se partage.
- Les lignes prises après les verrous (`codes_ami`, invitations, amitiés, nouvelles) ne se prennent qu'avec tous ses verrous en main. `compter_amis`,
  `enregistrer_coffres_ami`, `donner_code_ami`, `finir_ami`, `voir_nouvelles_ami` et la suppression d'un compte ne prennent aucun verrou d'amis.
- La deuxième attente est de la même sorte que la première, avec la même chose en main : ce changement n'ajoute aucun croisement avec elles.
- **Le bloc ne tourne pas sans fin.** Le serveur ne passe une partie que d'un visiteur vers un compte par courriel, et `porter_la_partie` refuse de partir d'un
  compte qui n'est pas un visiteur : un code change de joueur une fois. Au plus deux tours.

**Limite connue, d'avant ce changement** : la clé d'un verrou est une empreinte de 32 bits. Deux joueurs de même empreinte partagent un verrou, et l'ordre des
identifiants n'est plus celui des clés. PostgreSQL arrêterait alors l'une des deux demandes, sans rien laisser à moitié.

### Écarté

- **Ajouter le verrou de Q après les deux autres** : voir plus haut.
- **Attendre le transfert avant de choisir la place** : il faudrait verrouiller la ligne du code avant les places, contre l'ordre de la partie 7.4.
- **Échouer et laisser le serveur redemander** : sa seconde demande ne compte pas les 300 invitations, et l'erreur irait au journal pour une chose normale.
- **Rendre la place quand le code ne marche plus, et en prendre une autre** : la conception dit de la garder.

## Contrôles

- `supabase/tests/deux-sessions.cjs`, trois essais :
  - le transfert encore ouvert pendant la naissance : l'invitation, l'amitié, la nouvelle et le coffre sont au compte, aucune ligne sous l'ancien ; l'arrivée
    rejouée rend la même place ;
  - le code qui a cessé de marcher : la place reste, sans invitation, ni amitié, ni nouvelle ; rejouée, elle rend la même chose ;
  - la naissance qui attend le verrou du compte ne tient plus celui du visiteur. Avec le verrou ajouté après les deux autres, cet essai doit échouer ;
    personne ne l'a encore vu.
- `packages/server/src/friends.test.ts` : une place d'invité rendue sans naissance : la partie y naît, sans coffre, et rien n'est compté.
- **La décision 5 n'est tenue par aucun essai** : avec deux lectures au lieu d'une, les trois essais passeraient encore. Deux sessions ne peuvent pas s'arrêter
  entre deux lectures qui n'attendent rien. Elle tient par la lecture unique du code et de la place, à vérifier en relecture.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer. Les droits sont déjà essayés par `supabase/tests/acces.sql`.

**Avant et après** (C-16) : la migration peut passer avant ou après le serveur ; ni l'un ni l'autre ne voit de différence.

**Mesure** (C-17) : aucune nouvelle. Une arrivée dont le code cesse de marcher compte comme une naissance sans lien.

**Coût** (B-12) : une lecture de plus par l'index unique du code, pour une naissance par un lien seulement.

## Ce qui reste

- **Un croisement possible avec la suppression d'un compte, d'avant ce changement.** Si l'ami prend la place d'un joueur disparu pour qui son hôte avait voté, et si
  l'hôte supprime son compte au même instant, la naissance tient cette voix et demande le compte, et la suppression fait l'inverse. PostgreSQL arrête l'une des
  deux : le serveur redemande la naissance ; la suppression répond par une erreur, à recommencer. Prendre les comptes avant les places le fermerait.
- **L'hôte supprime son compte, et la suppression est encore ouverte à la relecture.** Le code se lit encore ; l'invitation attend la fin de la suppression, puis la clé
  étrangère la refuse. Tout est annulé, la place de N comprise, et une ligne va au journal. Le serveur redemande aussitôt : le code n'existe plus, et N reçoit une
  place ordinaire, sans ami ni coffre. C'était déjà ainsi avant ce changement.
- **`repondre_ami` et `demander_ami` (branche 9)** prennent les verrous d'amis par identifiant croissant, sans exception.
