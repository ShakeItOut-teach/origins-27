# ADR 0227 — Le lien d'un ami, ouvert par qui joue déjà

Date : 2026-12-27 · État : proposée ; tout est un choix de Claude, à confirmer. Branche `lien-meme-ocean`, partie de `prochaine-version` (fab236b1).
Suite des ADR 0199, 0215 et 0225. Conception : `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.6, 7.2, 7.7 et 12.

Change en partie l'ADR 0199 (points 2 et 6 : à qui joue déjà, `{ regarder }` rend un champ de plus sur qui invite).

Une migration et le serveur. Aucun écran, aucun format de partie changé, aucune règle du livre changée, aucune dépendance. L'écran vient dans la
branche `amis-deja-la` (ADR 0226).

## Contexte

La conception veut que le lien d'un ami, ouvert par quelqu'un qui joue déjà, ouvre la fiche de cet ami s'il vit dans le même océan, et dise
_… joue dans un autre océan._ sinon. Mais `/amis { regarder }` ne rend que le nom, le portrait et la teinte. L'ADR 0199 avait décidé « sans sa place »
quand seul un joueur neuf ouvrait un lien.

## Décision

1. **Au plus un champ de plus sur qui invite.** `slot`, de 0 à 509 : sa place, s'il a une partie cette saison dans l'océan de qui regarde.
   `slot: null` : on ne sait pas, la lecture a échoué. C'est le `null` de l'ADR 0225 (point 10), jamais « il n'y a rien ».
   `otherOcean: true` : il a une partie cette saison, dans un autre océan. `elsewhere` et `ailleurs` nomment déjà une arrivée dont l'ami est absent de la saison
   (`FRIEND_ARRIVALS`, `naissance`) : ici, l'ami y joue.
2. **Aucun des deux dans tous les autres cas** : qui regarde n'a pas de partie, ou n'a pas atteint le palier de l'élément `friends` ; qui invite n'a pas de
   partie cette saison, même si une place lui reste ; c'est son propre lien. L'écran ne sait pas lequel, et ne dit rien. Une panne, elle, se voit et se réessaie (F-04, F-05) : `slot: null`
   le permet.
3. **Liste fermée** (B-18). Ni le numéro de l'océan, ni la zone, ni un identifiant. La base ne rend pas l'océan ; le serveur ne recopie que ces deux champs.
   L'appareil d'un joueur reçoit déjà, à tout palier, la place de chaque joueur de son océan (les vitrines de `/etat`) ; l'écran ne les montre qu'à
   l'ouverture de la carte (palier 6) et du classement (palier 7). `otherOcean` apprend une chose neuve : cette personne
   joue cette saison. Il faut son lien pour la lire, et c'est elle qui le donne.
4. **`{ regarder }` reste ouvert à tous**, et l'arrivée d'un joueur neuf ne change pas (ADR 0215). L'essai « jamais sa place ni son océan » vaut toujours pour
   qui n'a pas de partie. Pour qui joue, il devient « ni l'océan, ni la zone », puisque la place est ce que l'écran doit ouvrir.
5. **Une fonction de plus, `situer_hote_ami`**, au lieu de changer `regarder_code_ami`. Le serveur en ligne pendant la mise à jour ne voit rien changer, et la
   panne de l'une n'éteint pas l'autre : le visage part avec `slot: null`, et une ligne va au journal. La base ne juge aucun palier (ADR 0199, point 2) : le serveur ne
   l'appelle qu'au palier atteint, celui de la partie avancée à son heure.
6. **Un site d'avant ignore ces champs. Un serveur d'avant ne les rend pas**, et l'écran ne dit rien.

**Écarté** : une demande à part, `{ situer }`. L'écran a besoin du nom et de la place ensemble ; deux demandes usent deux fois la limite de 30 par minute.

**Mesure** (C-17) : aucune ici, le serveur ne change rien. Ce que le joueur en fait, fiche ouverte ou phrase lue, se compte à l'écran, dans `amis-deja-la`.

**Coût** (B-12 à B-14) : pour un code qui existe, une lecture de la partie de qui regarde par sa clé ; au palier atteint, une lecture de plus, par le code puis par
trois clés. Un code inconnu ne lit rien de plus. Un joueur neuf, qui regarde une fois à l'arrivée, paie la première.

## Vérification

- `packages/server/src/friendsPage.test.ts` : la première et la dernière place, un autre océan, rien ; sans partie et au palier d'avant, la base n'est pas interrogée ; la carte ouverte n'ajoute pas la zone ;
  réponse illisible, base en panne, partie illisible : le visage reste, `slot` vaut `null` et le journal le dit.
- `packages/data/src/friends-page.test.ts` : les deux champs lus, `slot: null` gardé et distinct d'un champ absent, et un champ illisible laissé de côté sans perdre le visage.
- `supabase/tests/acces.sql` : même océan, autre océan dans les deux sens, son propre code, code inconnu, place sans partie, sans place, autre saison pour l'un, pour l'autre, et pour la partie seule ;
  les droits. Onze fautes mises exprès dans la fonction font chacune échouer un essai.
- Le plan de la jointure (B-12) : trois appels à `plan_par_index` dans `acces.sql`, pour `codes_ami_code_key`, `places_pkey` et `etats_joueur_pkey`. L'index du code est nommé : sans lui,
  PostgreSQL lirait tous les codes par la clé du joueur, et « n'importe quel index » laisserait passer. Mesuré à part dans PGlite, 20 000 joueurs dans 41 océans, 16 blocs lus :

  ```text
  Nested Loop
    ->  Nested Loop
          ->  Nested Loop
                ->  Index Scan using codes_ami_code_key on codes_ami c   (code = …)
                ->  Index Scan using places_pkey on places h             (joueur = c.joueur)
          ->  Index Scan using etats_joueur_pkey on etats_joueur e       (joueur = h.joueur)
    ->  Index Scan using places_pkey on places m                         (joueur = …)
  ```

- Sur le poste qui l'a écrit, le SQL a tourné dans PGlite 0.6.3, un PostgreSQL 19. La CI le joue sur PostgreSQL 17. Aucun essai à deux sessions : la fonction
  ne prend aucun verrou et n'écrit rien.

## Ce qui reste

- **`amis-deja-la`** (ADR 0226, écrite) ouvre la fiche, dit la phrase, ou dit la panne et réessaie.
