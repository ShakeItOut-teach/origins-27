# ADR 0192 — Dix places d'invités à côté des cinq cents

Date : 2026-12-25 · État : acceptée. Branche `places-invitees`, partie de `prochaine-version`. Suite de l'ADR 0186 (les
amis), ligne 5 de la partie 12 de `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`. **Change la règle B-14 dans
`docs/regles/backend.md`** (C-02). Ni migration, ni écran, ni format de partie, ni chiffre d'équilibre.

## Contexte

Un ami invité doit naître dans l'océan de qui l'invite. Quand cet océan est plein, le propriétaire a tranché : « 11 : 510 »
(24/12/2026), après « on peut déroger et passer à 501 jusqu'a 510 » (03/12/2026). Ces dix places sont pour tout l'océan, pas
dix par joueur : « C'est bien ça » (25/12/2026).

Le moteur ne connaissait que les numéros 0 à 499. Un joueur au numéro 500 ou plus aurait été invisible : sa vitrine était
écartée, le classement ne le comptait pas, et sa case était celle d'un autre.

## Décision

La façon de poser ces places est un **choix de Claude, à confirmer**, au service de « 11 : 510 ».

1. **On ajoute dix, on n'augmente pas 500.** `BALANCE.world.organisms` reste à 500 ; `BALANCE.world.guests` vaut 10. Les
   places d'invités portent les numéros 500 à 509. `WORLD_PLACES`, `isGuestPlace` et `hasOrganism`
   (`core/src/places.ts`) sont le seul endroit qui le dit.
2. **Une place d'invité n'a pas d'organisme simulé dessous.** Libre, elle n'existe pour personne : ni nom, ni visage, ni
   bannière, ni ligne au classement, ni cible. Prise, elle vient de sa seule vitrine (`guestsSeen`, `core/src/seen-organisms.ts`),
   à la zone et à la case que dit cette vitrine. Une vitrine d'une zone inconnue reste hors de l'océan, sans erreur (B-31).
   L'océan vu (`seenOrganisms`, `humanAt`) quitte `ocean.ts`, trop long (C-03), pour ce fichier, sans autre changement.
3. **Personne d'autre ne bouge.** Le rang des 500 (`rankOf`) se tire comme avant. L'invité prend la case de la grille qui
   porte son propre numéro (`cellIn`) : elle était vide dans les trois premières zones. Dans la quatrième, qui a 476 cases,
   `homeCells` va jusqu'à 510 : les 500 premières sont déjà posées quand il cherche les dix autres. Une partie abîmée au
   numéro 510 ou plus garde la case qu'elle avait, sans erreur (B-31).
4. **L'invité naît près de son ami** (`guestCell`, `core/src/moves.ts`) : parmi les cases de la première zone qui ne sont qu'à
   son numéro (500, 510, 520… pour le premier), la première libre de 25 à 60 cases de l'ami, sinon la plus proche au-delà.
   Jamais à moins de 25. Deux invités ne visent jamais la même case, sans verrou. L'ami est déjà monté : la case
   habituelle. 25 et 60 viennent de décembre et sont dans `data` (`BALANCE.ocean.friend`).
5. **La naissance choisit et s'installe d'un seul geste** : `settleNewborn` reçoit la case de l'ami et prend celle que rend
   `guestCell`, libre dans l'océan qu'il voit. Sans ami, ou sans case à choisir, la règle de l'ADR 0189 : la case habituelle,
   sinon la plus proche.
6. **Le classement et le concours comptent les invités présents** : 501 lignes, puis jusqu'à 510. Les ligues sont des parts :
   à 510, les deux plus hautes ne bougent pas, les quatre suivantes gagnent une à quatre places.
7. **L'aide passive et le recrutement d'office sautent les invités** (`reinforcements`, `nearMembers`) : ils lisent l'organisme
   simulé d'une place, et il n'y en a pas.
8. **Le serveur demande 510** à la base pour lire une foule, figer un lot, compter un monde et lire son tournoi, sinon l'invité,
   rangé dernier, serait coupé. **Il demande toujours 500 à `prendre_place`** : qui vient sans lien ne reçoit jamais une place
   d'invité, et le 501e ouvre toujours un autre océan.
9. **Le nom d'un invité absent.** Une attaque peut être en route quand la foule ne le montre plus. Une seule fonction
   (`rivalOrUnknown`, `client/src/game/reportText.ts`) dit alors « un rival » au milieu d'une phrase, « Un rival » seul ou en tête.
   Il garde le camp des joueurs : seul un joueur tient une place d'invité (`isPlayerId`, `core/src/rivals.ts`).

Le jeu s'annonce toujours à 500 joueurs.

### Ce qui change dans la règle B-14

Son énoncé gagne les dix places d'invités ; son contrôle gagne l'océan de 510. « 501 appels à `prendre_place`, les 500
premiers au monde 1, le 501e dans un deuxième monde » reste vrai, avec ou sans invité. Aucun seuil ne baisse.

### Écarté

- **Passer 500 à 510** : `rankOf` mélange la liste entière, donc chaque cellule changerait de case en pleine saison, et les
  ambitions, les jours de montée et les ligues avec.
- **Un organisme simulé sous chaque place d'invité** : dix habitants de plus pour tous, même sans aucun ami invité, donc un
  autre équilibre.
- **Choisir la case sous un verrou de la base** : les numéros séparés suffisent.

## Contrôles

- `core/src/guest-places.test.ts` : dans quatre zones et six mondes, 510 cases distinctes et assez écartées ; dans huit mondes,
  les 500 là où les pose un océan rempli pour eux seuls ; un invité absent n'existe pas ; présent, il est sur la carte,
  aux classements et au concours ; il n'ajoute ni renfort ni recruteur ; mémoire vidée, même case (B-30).
- `core/src/guest-birth.test.ts` : la naissance près de l'ami, case libre, prise, rien à 60 cases, ami déplacé, ami déjà monté,
  numéro hors de l'océan.
- `core/src/tournament-fame.test.ts` : un tournoi de 510 joueurs et son Hall of Fame relu.
- `server/src/guest-place.test.ts` : par le serveur, une naissance au numéro 503, une attaque dans chaque sens, une place vide
  refusée sans rien dépenser, la dernière des dix vitrines d'invités qui arrive au joueur, classé parmi 510, une partie
  d'invité figée après la fermeture.
- `scripts/try-function.cjs` : le serveur assemblé prend une place parmi 500 et lit une foule de dix de plus.
- `supabase/tests/acces.sql`, les deux essais qui appellent `prendre_place` 501 fois (« ECHEC : le joueur n° 501 » et
  « ECHEC : dix invités changent où va le 501e joueur ») : dix invités ne changent rien aux 501 appels, un
  onzième ne prend pas la place du dixième, une foule de 510 garde les dix et écarte le numéro 510.
- **Les 500 autres n'ont pas bougé** : même programme avant et après, comparé à l'octet. Les cases et les rangs de 300 mondes
  dans les quatre zones ; 432 océans vus à six jours, de 0 à 499 vrais joueurs (carte, bannières, classements, concours,
  renforts, montée, naissance) ; 32 saisons entières, huit mondes et quatre rythmes de jeu. Aucune différence.
- `pnpm test:mondes` : vert, aucun seuil touché.

Mesuré : autour de 4 000 joueurs de 40 mondes, 96 % des invités naissent de 25 à 60 cases de leur ami, aucun plus près, le
plus loin à 124 cases, tous avec une case.

**Coût** (B-12 à B-14) : aucune requête de plus ; dix lectures de plus par océan vu et par classement, quel que soit le nombre de
joueurs. **Mesure d'usage** (C-17) : aucune ici, rien n'arrive aux joueurs. Les invitations se comptent avec les amis
(conception, partie 9.4).

## Ce qui reste

- **Personne ne reçoit encore ces places.** `prendre_place_ami` et la case de l'ami donnée à `settleNewborn` viennent avec
  la branche `amis-donnees`. C'est elle qui refusera le onzième invité : aujourd'hui la base n'empêche que deux joueurs à la même place.
- **Les places ordinaires près d'un ami** (conception, partie 5.3) viennent avec elle aussi.
- **Un invité sans aucun voisin** recevrait la bannière d'office d'un numéro ordinaire (`nearestBanner`) : un repli qui
  demande un océan vide autour de lui.
