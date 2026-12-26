# ADR 0209 — Les amis suivent le compte

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-comptes`, partie de `prochaine-version`. Suite des ADR 0194, 0199 et 0205. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 7.4, 9.1 et la ligne 6 c de la partie 12.

Une migration, un appel du serveur, rien à l'écran, aucun format de partie changé, aucune règle du livre changée.

## Contexte

Un visiteur qui se connecte à un compte par courriel y amène sa partie (`transferer`). Ses amis, son code, ses invitations et ses coffres
d'ami restaient sous l'ancien compte, que plus personne n'ouvre. Et une remise à zéro efface les parties : les amis arrivés au palier 4 mais pas
encore comptés auraient été perdus. Le propriétaire a dit (ADR 0186) :

- « 21 oui ils restent amis » ;
- « Chaque nouvel utilisateur donne un coffre et au dizieme ya un bonus de +10 coffres offert » ;
- « On laisse 30 amis maintenant ».

Une revue avait aussi trouvé un blocage croisé : `transferer` verrouillait les parties, puis sa clé étrangère demandait le compte d'arrivée ; une
suppression de ce compte fait l'inverse.

## Décision

P est le visiteur, Q le compte par courriel.

1. **`transferer`, même signature et mêmes droits, porte la part d'amis**, à la fin de la même transaction que la partie. Si la partie ne bouge
   pas (Q a déjà récolté, P n'est pas un visiteur, Q a disparu), rien d'autre ne bouge.
2. **Les compteurs s'additionnent** : amis comptés, coffres gagnés, coffres pris. Les amis payés ne s'additionnent que pour la même saison ; sinon la
   plus récente l'emporte. Le bonus du dixième est tenu pour gagné si l'un des deux l'a eu. Si les deux l'avaient, les deux restent
   gagnés. **Choix de Claude, à confirmer.**
3. **Le bonus atteint en réunissant deux comptes** (six amis d'un côté, cinq de l'autre) est donné à la visite suivante : `compter_amis` ne
   s'arrête plus quand aucun ami n'est nouveau, si dix sont comptés sans bonus. Sans cela, il aurait attendu un ami de plus. C'est la seule ligne
   changée de cette fonction. **Choix de Claude, à confirmer.**
4. **Le code** : celui de Q reste et celui de P cesse de marcher ; si Q n'en a pas, celui de P suit.
5. **L'invitation reçue par P** ne suit que si Q est un compte neuf (ni partie, ni place, ni première visite, ni invitation) et si ce n'est pas Q qui
   l'a invité. Sinon elle s'efface, même si P est au palier 4 et pas encore compté : la personne n'était pas nouvelle. La partie garde
   son coffre d'invité et sa place, même d'invité. **Choix de Claude, à confirmer.**
6. **Les invitations faites par P** passent à Q ; celle de Q lui-même s'efface. Q peut alors en avoir plus de 300 en attente : la prochaine
   naissance par son lien ramène à 300 (ADR 0205, point 6).
7. **Les amitiés de P passent à Q**, `petit` et `grand` remis dans l'ordre, les finies comprises : la détection de triche les lira. Celle entre P et Q
   s'efface. Un ami commun garde le lien de Q. **Les colonnes `petit_vu_le` et `grand_vu_le` n'existent pas encore** : la branche 7
   (`amis-triche`), qui les ajoute, les échangera ici avec `petit` et `grand`.
8. **Les nouvelles d'ami suivent** : celles de P, et celles qui parlent de P. Entre P et Q, elles s'effacent : la table refuse une nouvelle de soi à
   soi. **Choix de Claude, à confirmer.**
9. **Trente amis au plus, par `reprendre_partie`.** Le chiffre vient de `data` et doit arriver en paramètre (B-03) ; or `transferer` garde sa
   signature. Le serveur appelle donc `reprendre_partie(p_de, p_vers, p_amis)`, qui appelle `transferer` puis, dans la même transaction, finit les
   amitiés en trop : Q garde tous les siens, puis les plus anciens de P. L'ami en trop lit la même nouvelle que pour une amitié finie
   (`fini`). **Choix de Claude, à confirmer.**
10. **Compter avant une remise à zéro : `compter_tous_les_amis`.** Elle appelle `compter_amis` pour chaque joueur qui a une invitation en attente, avec
    les chiffres reçus en paramètre : la formule n'existe qu'une fois. La saison donnée est celle qui finit. Personne d'autre que le
    propriétaire de la base ne peut l'appeler, pas même le serveur : elle lit tout le jeu (B-12).

### Ce qui efface les parties aujourd'hui : rien

- **Le passage de saison n'existe pas** : aucune fonction ne remet une partie à zéro quand une saison commence (conception, fait 14). Il n'y a donc
  rien à y brancher.
- **La seule remise à zéro écrite, `supabase/operations/remise-a-zero-saison-1.sql`, a servi** le 22/12/2026. Elle refuse toute base dont la
  dernière saison n'est pas la 1 : elle ne tournera plus jamais en ligne, et son test ne tourne que dans son propre flux. Ni l'une ni l'autre ne
  change : ce serait un essai que personne ne lance.
- **La prochaine remise à zéro** est un autre bloc, avec un autre ADR (ADR 0153). Elle devra appeler `compter_tous_les_amis` après ses verrous et
  avant d'effacer `etats_joueur`, dans sa transaction. C'est écrit dans l'ADR 0153 et la conception, et son test devra le prouver. Aucune
  machine ne l'impose. **Choix de Claude, à confirmer** : écrire la fonction maintenant, essayée à chaque CI, plutôt qu'avec ce bloc.

### Les verrous (B-29)

L'ordre de la partie 7.4 : les comptes, les parties, le verrou d'amis de P et de Q, `codes_ami`, puis les invitations, les amitiés et les nouvelles.

- **Les comptes d'abord** (`for key share`, par identifiant croissant) : P, Q **et chaque ami de P**. Remettre `petit` et `grand` dans l'ordre change
  parfois les deux colonnes ; la clé étrangère demande alors le compte de l'ami. Pris à la fin, ce verrou croiserait la suppression de ce
  compte.
- `transferer` relit ensuite que P et Q existent. Un compte d'arrivée supprimé pendant l'attente : la partie reste au visiteur, réponse `false`.
- **La part d'amis vient en dernier**, après les places : `prendre_place_ami` prend une place, puis le verrou d'amis.
- Un ami arrivé par le lien de P entre la lecture de ses amis et le verrou d'amis suit aussi. Son compte n'est pas verrouillé d'avance : s'il le
  supprimait à cet instant, PostgreSQL arrêterait l'un des deux, sans rien laisser à moitié.

### Écarté

- **Écrire 30 dans `transferer`** : un chiffre du jeu dans la base (B-03).
- **Donner un troisième paramètre à `transferer`** : le serveur d'avant appelle encore l'ancienne pendant la mise en ligne, et la conception (9.2)
  demande la même signature ou un nom nouveau.
- **Effacer sans rien dire les amis en trop** : l'ami verrait sa liste changer sans savoir pourquoi.

## Contrôles

- `supabase/tests/acces.sql` : vers un compte neuf, tout suit, et l'invité compte encore pour qui l'a invité ; vers un compte ancien, coffre et place gardés,
  invitation effacée, compteurs additionnés, bonus pas donné deux fois ; amis payés de deux saisons ; bonus atteint à deux ; amitié entre les deux comptes ; ami
  commun ; l'un invité par l'autre, dans les deux sens ; deux invitations reçues ; compte déjà arrivé, ou déjà placé ; trente amis ; reprises refusées ;
  `compter_tous_les_amis`, puis les parties effacées ; droits ; index.
- `supabase/tests/deux-sessions.cjs` : le compte d'arrivée supprimé pendant le transfert ; un ami du visiteur supprimé pendant le transfert. Sans les
  verrous sur les comptes, PostgreSQL y verrait un blocage croisé. Les transferts simultanés d'avant restent essayés.
- `packages/server/src/router.test.ts` : `/reprendre` appelle `reprendre_partie` avec le chiffre de `data`.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

**Avant et après** (C-16) : la migration passe avant le serveur. Un serveur d'avant appelle `transferer` : les amis suivent, sans la borne des trente,
le temps de la mise en ligne. L'appareil ne voit aucune différence.

**Mesure** (C-17) : aucune nouvelle. Rien n'est offert de plus au joueur ; le bonus donné à la réunion compte dans `friendTenth`.

**Coût** (B-12) : une fois par connexion. Chaque lecture passe par une clé ou un index des tables d'amis.

## Ce qui reste

- **Un compte qui a déjà récolté** garde sa partie : celle du visiteur reste derrière, et ses amis avec elle, comme avant.
- **Un ami qui ouvre le lien de P pendant les derniers instants du transfert** peut être inscrit sous l'ancien compte : `prendre_place_ami` lit le code
  avant d'attendre le verrou d'amis, et ne le relit pas. Son coffre serait perdu pour Q. À corriger dans cette fonction, à part.
- **La vitrine** laissée sous l'ancien joueur par `transferer` : sa propre migration, à part.
- **7, `amis-triche`** : échanger les deux heures `vu_le` dans `transferer`, et dire laquelle reste pour un ami commun.
