# ADR 0199 — La page des amis, côté serveur

Date : 2026-12-25 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-serveur`, partie de `prochaine-version`. Suite de l'ADR 0194. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 7.1, 7.2, 7.4, 7.7 et la ligne 6 a de la partie 12.

Changée en partie par l'ADR 0211 (26/12/2026) : `/amis` a un cinquième corps, `{ compris }`, qui ferme la fenêtre de l'ami pillé (point 1).

Changée en partie par l'ADR 0216 (26/12/2026) : la page rend aussi les payés de la saison et la teinte de chaque ami, et une nouvelle dit qui a compté (point 1).

Changée en partie par l'ADR 0225 (27/12/2026) : `/amis` a deux corps de plus, `{ demander }` et `{ repondre, accepte }`, la page rend les demandes reçues et envoyées, et une nouvelle dit
qu'une demande est acceptée (point 1).

Changée en partie par l'ADR 0227 (27/12/2026) : à qui joue déjà, `{ regarder }` rend aussi la place de qui invite dans le même océan, ou dit qu'il joue dans un autre océan (points 2 et 6).

Une migration, rien de neuf à l'écran d'un joueur, aucun format de partie changé, aucune règle du livre changée.

## Contexte

Depuis l'ADR 0194, un joueur peut naître par le lien d'un ami, mais personne n'avait de code avant cette branche. Il faut donner ce code, lire ses amis,
finir une amitié, et prévenir de ce qui arrive. Le propriétaire a dit (ADR 0186) :

- « 21 oui ils restent amis » (25/12/2026), à « À la saison suivante, deux amis restent-ils amis, et le jeu les remet-il dans le même
  océan ? » ;
- « 1 oui c'était bien ça. On laisse 30 amis maintenant » (24/12/2026), à « jusqu'à 30 donnent un coffre, mais 4 au plus, choisis par vous,
  ont les avantages ? ».

## Décision

1. **Un chemin, `/amis`**, 30 demandes par minute, quatre corps stricts : `{}` lit la page, `{ regarder }` dit qui invite, `{ finir }`
   finit une amitié, `{ vues }` éteint les nouvelles jusqu'au numéro donné. Tout autre corps est refusé (400) avant de toucher aux amis.
2. **La page s'ouvre au palier 4**, par l'élément `friends` de la table de déblocage (conception, 5.5). Avant, elle est vide et sans code, et
   `{ finir }` et `{ vues }` ne font rien. Le palier est celui de la partie avancée à l'heure du serveur, sans rien enregistrer : une
   expédition rentrée, ou le jour de la carte arrivé, comptent sans attendre une visite ni un ordre. La base, elle, ne juge aucun palier.
   `{ regarder }` reste ouvert à tous, puisqu'il sert à qui arrive. L'élément n'a pas encore de tuto : il montrerait un onglet qui n'existe pas. L'essai des tutos
   le nomme à part jusqu'à la branche 8, qui livre l'onglet.
3. **Le code est donné à la première lecture de la page ouverte.** Le serveur tire cinq codes de six signes avec
   `newSeed`, qui vient de `crypto` en ligne ; la base garde le premier que personne n'a, et rend toujours le même ensuite. Un compte sans
   partie reçoit une page vide, sans code, et rien n'est créé. Si les cinq sont pris, c'est une erreur au journal ; la lecture
   suivante en tire d'autres. **Choix de Claude, à confirmer.**
4. **Ce qu'un joueur voit d'un ami est une liste fermée** (B-18) : le numéro de l'amitié, le nom, le portrait ; sa place s'il est dans le
   même océan ; sa zone s'il est dans le même océan et si la carte du monde est ouverte à qui regarde (l'élément `worldMap` de la table de
   déblocage). D'un ami d'un autre océan : nom et portrait seulement. La base ne rend la place et la zone que pour le même océan, et le
   serveur ne recopie que les champs nommés. Le numéro de l'amitié n'est pas un identifiant de compte.
5. **Un ami qui n'a pas de vitrine cette saison** (pas revenu) : le nom est `null` et le portrait est la cellule. L'écran, plus tard, dira
   quoi écrire. **Choix de Claude, à confirmer.**
6. **`{ regarder }` rend le nom et le portrait de qui invite, sans sa place**, ou `null` si le code n'existe pas. Son propre code est
   accepté : il se voit lui-même. **Choix de Claude, à confirmer.**
7. **`{ finir }` répond toujours la même chose**, que l'amitié soit finie à l'instant, déjà finie, inconnue ou celle des autres : la
   réponse n'apprend rien sur l'amitié des autres. Seul l'un des deux amis peut la finir, une seule fois.
8. **Deux nouvelles** dans `nouvelles_ami` : `arrive` (un invité est arrivé, pour qui l'invite) et `fini` (l'amitié est finie, pour
   l'autre). Celui qui finit n'en reçoit pas. Chacune s'écrit dans la même transaction que son fait. `arrive` vient d'un déclencheur sur
   `invitations` : toute invitation, même quand la liste d'amis est pleine, donne sa nouvelle, sans recopier `prendre_place_ami`.
   **Choix de Claude, à confirmer.**
9. **Trente jours, cinquante montrées.** Une nouvelle s'efface après 30 jours (conception, 7.1), par lots de 500, après la purge des
   sanctions. La page en montre 50 au plus, les plus récentes d'abord, les vues comprises, marquées `seen`. Les 50 sont un
   **choix de Claude, à confirmer.** Chacune porte son numéro. L'écran renvoie celui de la plus récente montrée, et seules celle-là et les
   précédentes s'éteignent : une nouvelle arrivée pendant la lecture reste neuve. Limite : un numéro est pris avant la fin de sa
   transaction ; une nouvelle de numéro plus petit, validée juste après la lecture, s'éteint sans avoir été montrée. Une
   sorte de nouvelle que le serveur ne connaît pas est passée : une base d'après ne casse pas un serveur d'avant. Elle reste neuve : le
   serveur dit à la base les sortes qu'il sait montrer, et elle n'éteint que celles-là.
10. **Les six totaux d'arrivée de l'ADR 0194 ont leur nom** à l'écran du gardien, dans « Autres gestes », en français et en anglais.
    Seul un gardien les lit : ils sont dans `guard-gestures.ts` et arrivent avec son écran (ADR 0202).
11. **Remise à zéro** : `nouvelles_ami` est gardée, comme les trois autres tables d'amis.

### Les verrous (B-29)

Aucun appel ne compte des amis : aucun ne prend le verrou d'amis de la partie 7.4. `finir_ami` verrouille les deux comptes, par
identifiant croissant (`for key share`), puis la ligne de l'amitié, puis écrit la nouvelle. Supprimer un compte verrouille d'abord le compte,
puis ses amitiés : c'est le même ordre, donc aucun blocage croisé. Si l'ami supprime son compte au même moment, la fin attend, ne trouve
plus l'amitié, et ne fait rien. Deux fins en même temps : la seconde attend, relit que c'est fini, et ne fait rien. Deux onglets qui demandent un code :
le second attend, et rend le code du premier.

`for key share` demande le droit UPDATE sur `auth.users`
([PostgreSQL, SELECT](https://www.postgresql.org/docs/17/sql-select.html)) au propriétaire de la fonction. `acces.sql` le dit en clair s'il
manque. **Avant la mise en ligne**, jouer sur la base en ligne cette requête, qui ne fait que lire. `prendre_place` a le même
propriétaire : les migrations créent toutes les fonctions sous le même rôle.

```sql
select r.rolname as proprietaire,
  has_any_column_privilege(p.proowner, 'auth.users', 'UPDATE') as droit,
  r.rolsuper or r.rolbypassrls as voit_tous_les_comptes
from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid = p.proowner
where p.pronamespace = 'public'::regnamespace and p.proname = 'prendre_place';
```

`droit` doit être vrai, sinon finir une amitié répondrait toujours 500. `voit_tous_les_comptes` doit l'être aussi, sinon le verrou pourrait
ne rien prendre et le blocage croisé resterait possible.

### Avant et après

Aucun écran n'appelle `/amis` : un client d'avant ne change pas. Un client d'après, sur un serveur d'avant, reçoit l'erreur d'un chemin
inconnu. La migration passe avant le serveur ; un serveur d'avant ne voit pas la table nouvelle.

### Écarté

- **Recopier `prendre_place_ami`** pour y écrire la nouvelle : cent lignes copiées pour une seule ajoutée.
- **Donner un code à la naissance de la partie** : les parties d'avant n'en auraient pas, et la plupart ne s'en serviront jamais.
- **Dire à `{ finir }` si quelque chose a changé** : la réponse dirait quels numéros existent.
- **Écrire la nouvelle avant de finir l'amitié**, pour que ses clés étrangères verrouillent les comptes sans aucun droit sur `auth.users` : il
  faudrait rattraper l'erreur d'un compte disparu et effacer la nouvelle en trop quand deux fins se croisent ; plus long, et les
  deux comptes ne seraient pas pris par identifiant croissant.
- **Envoyer l'heure d'une nouvelle** : la partie 7.7 interdit de montrer les heures d'un joueur.

## Contrôles

- `packages/server/src/friendsPage.test.ts` : ce que montre un ami du même océan, d'un autre, absent ; la zone fermée avant la carte ; le
  palier ouvert par le temps, sans visite ni ordre ;
  aucun champ de plus ; le code ; les corps refusés ; chaque fonction en panne ou illisible ; la purge.
- `packages/data/src/tutorials.test.ts` : `friends` n'a pas de tuto tant qu'il n'a pas d'écran.
- `packages/data/src/friends.test.ts` : les signes tirés sont exactement ceux qu'un code accepte.
- `packages/client/src/ui/GestureStats.test.ts` : les six noms, chacun le sien.
- `supabase/tests/acces.sql` : la page exacte ; finir l'amitié des autres, finir deux fois, finir l'ancien numéro d'une amitié reprise ; les
  nouvelles de chacun ; le code donné, repris, déjà pris ; le compte supprimé ; la purge par lots ; les droits ; les index.
- `supabase/tests/deux-sessions.cjs` : deux onglets demandent un code ; deux amis finissent ensemble ; un ami supprime son compte pendant
  que l'autre finit l'amitié.
- `supabase/tests/remise-a-zero.sql` : la table gardée.
- `scripts/try-function.cjs` : la vraie fonction répond à `/amis`.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, seulement pour y noter les lignes de commentaire retirées de
`packages/server/src/router.ts` et de `packages/data/src/requests.ts`, fausses ou incomplètes depuis ce changement.

**Mesure** (C-17) : les codes donnés et les amitiés finies se comptent dans la branche 8 (`amis-page`), la première qui les offre à
l'écran (conception, 9.4).

**Coût** (B-12 à B-14) : la partie du joueur, lue par sa clé, sauf pour `{ regarder }` ; puis un appel pour lire la page, un second la
première fois. 30 amis et 50 nouvelles au plus, chacun lu par sa clé. Une
purge de plus par période, avec les autres.

## Ce qui reste

- **6 b, `amis-coffres`** (fait, ADR 0205) : les amis comptés, les coffres à prendre, et « compte déjà ».
- **6 c, `amis-comptes`** (fait, ADR 0209) : la page suit le compte quand un visiteur se connecte.
- **8 et 9** : l'onglet, et la fiche de qui invite quand il est dans le même océan.
