# ADR 0199 — La page des amis, côté serveur

Date : 2026-12-25 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-serveur`, partie de `prochaine-version`. Suite de l'ADR 0194. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 7.1, 7.2, 7.4, 7.7 et la ligne 6 a de la partie 12.

Une migration, rien de neuf à l'écran d'un joueur, aucun format de partie changé, aucune règle du livre changée.

## Contexte

Depuis l'ADR 0194, un joueur peut naître par le lien d'un ami, mais personne n'a de code. Il faut donner ce code, lire ses amis,
finir une amitié, et prévenir de ce qui arrive (« 21 oui ils restent amis », « On laisse 30 amis maintenant », 24/12/2026).

## Décision

1. **Un chemin, `/amis`**, 30 demandes par minute, quatre corps stricts : `{}` lit la page, `{ regarder }` dit qui invite, `{ finir }`
   finit une amitié, `{ vues: true }` éteint les nouvelles. Tout autre corps est refusé (400) avant de toucher aux amis.
2. **Le code est donné à la première lecture de la page**, à un joueur qui a une partie. Le serveur tire cinq codes de six signes avec
   `newSeed`, qui vient de `crypto` en ligne ; la base garde le premier que personne n'a, et rend toujours le même ensuite. Un compte sans
   partie reçoit une page vide, sans code, et rien n'est créé. Si les cinq sont pris, c'est une erreur au journal ; la lecture
   suivante en tire d'autres. **Choix de Claude, à confirmer.**
3. **Ce qu'un joueur voit d'un ami est une liste fermée** (B-18) : le numéro de l'amitié, le nom, le portrait ; sa place s'il est dans le
   même océan ; sa zone s'il est dans le même océan et si la carte du monde est ouverte à qui regarde (l'élément `worldMap` de la table de
   déblocage). D'un ami d'un autre océan : nom et portrait seulement. La base ne rend la place et la zone que pour le même océan, et le
   serveur ne recopie que les champs nommés. Le numéro de l'amitié n'est pas un identifiant de compte.
4. **Un ami qui n'a pas de vitrine cette saison** (pas revenu) : le nom est `null` et le portrait est la cellule. L'écran, plus tard, dira
   quoi écrire. **Choix de Claude, à confirmer.**
5. **`{ regarder }` rend le nom et le portrait de qui invite, sans sa place**, ou `null` si le code n'existe pas. Son propre code est
   accepté : il se voit lui-même. **Choix de Claude, à confirmer.**
6. **`{ finir }` répond toujours la même chose**, que l'amitié soit finie à l'instant, déjà finie, inconnue ou celle des autres : la
   réponse n'apprend rien sur l'amitié des autres. Seul l'un des deux amis peut la finir, une seule fois.
7. **Deux nouvelles** dans `nouvelles_ami` : `arrive` (un invité est arrivé, pour qui l'invite) et `fini` (l'amitié est finie, pour
   l'autre). Celui qui finit n'en reçoit pas. Chacune s'écrit dans la même transaction que son fait. `arrive` vient d'un déclencheur sur
   `invitations` : toute invitation, même quand la liste d'amis est pleine, donne sa nouvelle, sans recopier `prendre_place_ami`.
   **Choix de Claude, à confirmer.**
8. **Trente jours, cinquante montrées.** Une nouvelle s'efface après 30 jours (conception, 7.1), par lots de 500, après la purge des
   sanctions. La page en montre 50 au plus, les plus récentes d'abord, les vues comprises, marquées `seen`. Les 50 sont un
   **choix de Claude, à confirmer.** Une sorte de nouvelle que le serveur ne connaît pas est passée : une base d'après ne casse pas un
   serveur d'avant.
9. **Les six totaux d'arrivée de l'ADR 0194 ont leur nom** à l'écran du gardien, dans « Autres gestes », en français et en anglais.
10. **Remise à zéro** : `nouvelles_ami` est gardée, comme les trois autres tables d'amis.

### Les verrous (B-29)

Aucun appel ne compte des amis : aucun ne prend le verrou d'amis de la partie 7.4. `finir_ami` verrouille la ligne de l'amitié, puis
écrit la nouvelle. Deux fins en même temps : la seconde attend, relit que c'est fini, et ne fait rien. Deux onglets qui demandent un code :
le second attend, et rend le code du premier.

### Avant et après

Aucun écran n'appelle `/amis` : un client d'avant ne change pas. Un client d'après, sur un serveur d'avant, reçoit l'erreur d'un chemin
inconnu. La migration passe avant le serveur ; un serveur d'avant ne voit pas la table nouvelle.

### Écarté

- **Recopier `prendre_place_ami`** pour y écrire la nouvelle : cent lignes copiées pour une seule ajoutée.
- **Donner un code à la naissance de la partie** : les parties d'avant n'en auraient pas, et la plupart ne s'en serviront jamais.
- **Dire à `{ finir }` si quelque chose a changé** : la réponse dirait quels numéros existent.
- **Envoyer l'heure d'une nouvelle** : la partie 7.7 interdit de montrer les heures d'un joueur.

## Contrôles

- `packages/server/src/friendsPage.test.ts` : ce que montre un ami du même océan, d'un autre, absent ; la zone fermée avant la carte ;
  aucun champ de plus ; le code ; les corps refusés ; chaque fonction en panne ou illisible ; la purge.
- `packages/data/src/friends.test.ts` : les signes tirés sont exactement ceux qu'un code accepte.
- `packages/client/src/ui/GestureStats.test.ts` : les six noms, chacun le sien.
- `supabase/tests/acces.sql` : la page exacte ; finir l'amitié des autres, finir deux fois, finir l'ancien numéro d'une amitié reprise ; les
  nouvelles de chacun ; le code donné, repris, déjà pris ; le compte supprimé ; la purge par lots ; les droits ; les index.
- `supabase/tests/deux-sessions.cjs` : deux onglets demandent un code ; deux amis finissent ensemble.
- `supabase/tests/remise-a-zero.sql` : la table gardée.
- `scripts/try-function.cjs` : la vraie fonction répond à `/amis`.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, seulement pour y noter les lignes de commentaire retirées de
`packages/server/src/router.ts`, que ce changement rendait fausses.

**Mesure** (C-17) : les demandes de code et les amitiés finies se comptent quand un écran les offre (conception, 9.4, branches 6 b et 8).

**Coût** (B-12 à B-14) : un appel pour lire la page, un second la première fois. 30 amis et 50 nouvelles au plus, chacun lu par sa clé. Une
purge de plus par période, avec les autres.

## Ce qui reste

- **6 b, `amis-coffres`** : la page n'a encore ni places, ni coffres à prendre, ni « compte déjà », ni l'élément `friends` qui la ferme
  avant le palier 4. Le serveur répond donc à tout joueur qui a une partie ; aucun écran ne le demande.
- **6 c, `amis-comptes`** : la page suit le compte quand un visiteur se connecte.
- **8 et 9** : l'onglet, et la fiche de qui invite quand il est dans le même océan.
