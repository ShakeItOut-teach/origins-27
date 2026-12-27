# ADR 0225 — Demander en ami et répondre, côté serveur

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude,
à confirmer ». Branche `amis-demandes`, partie de `prochaine-version` (19b6444f). Suite des ADR 0186, 0199, 0205, 0209, 0211, 0215 et 0216. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.6, 7.1, 7.2, 7.4, 7.5, 7.7, 9.1, 9.4 et la ligne 9 de la partie 12.

Change en partie l'ADR 0199 (point 1 : deux corps de plus à `/amis`, deux listes de plus dans la page, une sorte de nouvelle de plus), l'ADR 0209 (`transferer`
et `reprendre_partie` effacent les demandes des deux comptes et deux sortes de nouvelles en trop, et prennent d'abord les comptes liés par une demande)
et l'ADR 0215 (la boucle de verrous est partagée et prend d'abord les comptes ; « Ce qui reste », deuxième et troisième points).

Changée en partie par l'ADR 0228 (27/12/2026) : `porter_sans_demandes` prend aussi le verrou des noms et fait suivre le nom.

Une migration et le serveur. Aucun écran, aucun format de partie changé, aucune règle du livre changée, aucune dépendance. Les boutons viennent dans la
branche `amis-deja-la`.

## Contexte

Jusqu'ici, on ne devient ami que par un lien ouvert avant de jouer. Le propriétaire veut aussi l'accord : « 16 oui et cela fera qu'ils peuvent se
suivre ensemble dans la suite de l'aventure. » Tout le reste de la partie 5.6 est un choix de Claude.

La ligne 9 de la conception réunissait le serveur et les boutons. Elle est coupée en deux (C-13) : `amis-demandes`, ici, puis `amis-deja-la`.

## Décision

### Ce qui se demande

1. **Deux corps de plus à `/amis`** : `{ demander: place }` et `{ repondre: place, accepte }`. La place va de 0 à 509, tirée de `BALANCE.world`. Le site n'envoie
   ni ne reçoit d'identifiant de compte. Limite de débit : celle de `/amis`, 30 par minute.
2. **Une réponse est un mot d'une liste fermée**, jamais un nombre ni une date :
   - `asked` : `sent`, `friend`, `full` (vous en avez trente), `theyAreFull`, `tooYoung`, `limit`, `nobody`, `locked` ;
   - `answered` : `friend`, `refused`, `full`, `theyAreFull`, `none`, `locked`.

   `locked` est la réponse avant le palier des amis de qui demande : la base n'est pas appelée.

3. **`nobody` réunit** la place vide, l'organisme simulé, sa propre place, un joueur sans partie et l'autre océan. La place est cherchée dans l'océan de qui demande :
   celle d'un autre océan n'existe pas pour lui.
4. **Rejouer ne change rien**, sans identifiant de demande : l'état en base donne la réponse. Une demande encore vivante rend `sent`, une amitié en cours rend `friend`,
   un refus déjà donné rend `refused`.

### Ce que la base décide

5. **La table `demandes_ami`** : `de`, `vers`, `saison`, `cree_le`, `close_le`. Accès refusé à tous ; seules cinq fonctions sont ouvertes au serveur. Une demande **vit** sept
   jours, close ou non. Acceptée, elle s'efface ; refusée, `close_le` est écrit et elle reste.
6. **L'ordre des réponses de `demander_ami`** : personne ; déjà amis ; ma demande vit encore ; l'autre m'a demandé, donc amis ; j'ai trente amis ; l'autre est trop jeune ; j'ai
   déjà dix demandes ; sinon la demande s'écrit. **Une amitié toute neuve déjà finie garde sa place parmi les dix, sept jours durant**, des deux côtés. Sans cela, deux comptes
   complices répéteraient « demander, accepter, finir » jusqu'à 21 600 fois par jour, plus que la purge n'efface, et chaque naissance attendrait la relecture de ces lignes. Une amitié
   en cours ne compte pas, et finir une vieille amitié ne coûte rien. Deux conséquences voulues par la conception : la onzième demande passe si l'autre a déjà demandé, et demander à
   quelqu'un qui a trente amis rend `sent`.
7. **Le refus ne se lit nulle part.** Qui a demandé reçoit exactement la même réponse avant et après un refus : `sent` s'il redemande, la même place dans sa liste. Une
   refusée compte dans ses dix.
8. **Accepter et croiser passent par la même fonction**, `accepter_demande` : elle compte les amis des deux sous leurs verrous, écrit l'amitié et la nouvelle, efface les
   demandes dans les deux sens. L'un des deux à trente : rien ne s'écrit. **Redevenir amis efface d'abord les nouvelles « fini » et « ami » entre les deux** : on ne lit pas
   « … n'est plus votre ami. » au-dessus de quelqu'un qui est dans la liste, ni deux fois « … est votre ami. »
9. **Des amis par accord n'ont pas d'invitation.** Ils ne touchent ni coffre, ni place parmi les dix, ni bonus, parce que `compter_amis` ne lit qu'`invitations`. Dans la page, leur ligne ne dit ni
   « compté » ni « pas encore compté ».

### Ce qui se lit

10. **La page rend deux listes de plus** : `requests`, les demandes reçues (nom, portrait, teinte, place, et la zone si la carte est ouverte à qui regarde), la plus récente
    d'abord, cinquante au plus ; `sent`, les places à qui j'ai demandé, et rien d'autre. La fiche d'un joueur se règle avec ces deux listes et celle des amis.
    Si la base ne rend pas les demandes, une ligne va au journal et les deux listes valent `null`, qui veut dire « on ne sait pas », jamais « aucune » ; le lien, les amis et les coffres
    s'affichent quand même (même choix que l'ADR 0205).
11. **`/etat` rend `friendRequests`**, le nombre de demandes reçues, absent s'il n'y en a pas, `null` si la base n'a pas répondu, comme `friendChests`. Sans lui, le point jaune de « Ma
    partie » (5.6, point 2) ne pourrait pas s'allumer avant d'ouvrir l'onglet.
12. **La nouvelle « … est votre ami »** (`ami`) va à celui dont la demande est acceptée, même par une demande croisée. L'autre l'a lu sur le bouton. La page Amis d'aujourd'hui la montre déjà :
    une sorte sans texte y serait marquée vue sans jamais avoir été lue.

### Les demandes et la vie d'un compte

13. **Changer de compte efface les demandes des deux comptes**, reçues et envoyées (9.1). `transferer` et `reprendre_partie` gardent leur signature et appellent `porter_sans_demandes`, qui appelle
    `porter_la_partie` telle quelle : ses 240 lignes ne sont pas recopiées.
    - **Avant elle**, une seule instruction prend, par identifiant croissant, les comptes que l'ADR 0209 nomme **et ceux de qui a une demande avec l'un des deux**. Sans cela, un
      joueur lié par une demande dans chaque sens, qui supprime son compte à cet instant, pouvait bloquer la reprise : PostgreSQL annulait l'une ou l'autre.
    - **Après elle**, si la partie est passée, deux sortes de nouvelles s'effacent en plus. Un ami commun par accord ne se lit qu'une fois : la plus ancienne « … est votre ami. » reste,
      pour ne pas rallumer une nouvelle déjà lue. Et une fin d'amitié du compte part si le visiteur lui rend cet ami.
14. **Supprimer son compte** les efface avec lui. **Au début de la saison suivante**, elles ne se montrent plus et ne s'acceptent plus ; elles comptent encore dans les dix jusqu'à leurs
    sept jours, puis la purge les efface. Entre la fermeture d'une saison et ce jour, le serveur les accepte encore, mais aucun écran ne permet plus de demander ni de répondre (ADR 0226, point 12). **La purge** passe après celle des nouvelles, par lots. À une remise à zéro, la table est dans la liste gardée, comme les autres tables d'amis.

### Les verrous (B-29)

15. **Une seule boucle**, `verrouiller_amis`, sert à `prendre_place_ami`, `demander_ami` et `repondre_ami`. Elle trouve l'autre par son code ou par sa place, prend les deux comptes, puis les deux
    verrous d'amis, par identifiant croissant, et relit qui il est. S'il a changé, elle rend tout et recommence (ADR 0215).
16. **`demander_ami` prend d'abord la saison**, `for key share`. Sa ligne cite la saison. Sans cela, une naissance par le lien de l'autre tiendrait la saison et attendrait son verrou
    d'amis, pendant que la demande tiendrait ce verrou et attendrait la saison : PostgreSQL en arrêterait une. `repondre_ami` n'écrit aucune ligne qui cite la saison.
17. **Une naissance prend maintenant les comptes avant les verrous d'amis.** Si l'hôte supprime son compte à cet instant, elle attend, relit, ne trouve plus le code, et
    l'arrivée garde sa place, sans ami ni coffre. Avant, tout était annulé puis redemandé, avec une ligne au journal.
18. **Lire ses nouvelles n'attend jamais personne** : `voir_nouvelles_ami` saute une nouvelle qu'une reprise tient (`skip locked`), sinon les deux pouvaient s'attendre l'une l'autre. Coût
    accepté : cette nouvelle reste neuve et se relit une fois de plus.

## Écarts avec la conception

- **Aucune nouvelle à l'arrivée d'une demande.** La partie 7.5 disait que `demander_ami` « écrit la demande et la nouvelle ensemble ». La demande reçue est déjà dans la page, avec son
  point : une nouvelle dirait la même chose deux fois, et resterait trente jours après une demande qui en vit sept. La conception est corrigée.
- **La clé de la table** est (`de`, `vers`, `saison`), et non (`saison`, `de`, `vers`) : la base refuse une clé vers un compte sans index qui commence par elle, sinon
  supprimer un compte lit toute la table (`acces.sql`).

## Choix de Claude, à confirmer

- Accepter une demande qu'on a refusée dans un autre onglet fait l'amitié, tant que la demande vit : c'est la règle des demandes croisées (5.6, point 7).
- Refuser après avoir accepté ne défait rien : « Ne plus être amis » est là pour cela.
- La page montre cinquante demandes reçues au plus. Au-delà, les plus anciennes attendent qu'on réponde aux autres.
- Changer de compte rend ses dix demandes à qui en avait envoyé. C'est rare, une seule fois par partie, et l'inverse garderait des demandes d'un compte que plus personne n'ouvre.
- La borne de dix compte sur sept jours glissants, même à cheval sur deux saisons.
- Une amitié toute neuve déjà finie garde sa place parmi les dix, sept jours durant, même si c'est l'autre qui a demandé ou qui a fini. La question à lui poser : « Un joueur qui se fait
  dix nouveaux amis et les retire tous dans la même semaine devra attendre quelques jours avant de demander quelqu'un d'autre en ami : ça vous va ? »

## Mesures (C-17)

Trois totaux par jour et par palier, comptés par le serveur, jamais au rejeu : `friendAskSent`, `friendAskAccepted` (les croisées comprises), `friendAskRefused`. « Sans réponse » se lit
par différence. C'est une approximation : une demande refusée puis croisée compte dans les deux derniers.

## Contrôles

- `supabase/tests/acces.sql` : toute la partie 5.6, les droits de la table et des fonctions, les index, la purge, le changement et la suppression de compte. Une vérification de plus : toute
  table de `public` a la protection ligne à ligne.
- `supabase/tests/deux-sessions.cjs`, quatorze essais : la même demande dans deux onglets ; deux demandes croisées ; deux acceptations pour la dernière place ; accepter et
  refuser ensemble ; une naissance et une acceptation pour la dernière place, dans les deux ordres ; un changement de compte et une suppression, de chaque côté ; un joueur
  lié par une demande qui supprime son compte pendant un changement de compte ; qui invite supprime le sien pendant une naissance par son lien (point 17) ; un ami commun qui lit ses nouvelles pendant une reprise (point 18) ; la saison prise avant le
  verrou d'amis.
- `packages/server/src/friendRequests.test.ts`, `packages/data/src/friends.test.ts`, `friends-page.test.ts`, `scripts/try-function.cjs`.

**Où le SQL a tourné.** Sur le poste qui l'a écrit, toutes les migrations, `acces.sql` et `remise-a-zero.sql` ont été joués dans PGlite 0.6.3, un PostgreSQL 19 en WebAssembly : verts. Il n'a qu'une
session, et la base en ligne est en version 17. **Les essais à deux sessions n'ont donc jamais attendu un vrai verrou** : la CI sera la première à les jouer.

**Avant et après** (C-16) : la migration passe d'abord. Un serveur d'avant ne connaît pas les demandes, et garde ses fonctions, de même signature. Un site d'avant ignore `requests`, `sent` et
`friendRequests`, et passe la nouvelle `befriended` ; ouvrir _Vos amis_ la marquerait vue sans l'avoir montrée. Cela ne dure que le temps d'une mise en ligne, et
aucun bouton n'existe encore.

**Coût** (B-12) : un appel de plus par visite dès le palier 4, en même temps que les autres ; un de plus à l'ouverture de la page. Les deux lisent par un index.

**Écart réparé (C-13).** Le commit `fb99365a` mêlait aux demandes un rangement sans effet : ce qu'on lit d'un ami, sorti de `friendsPage.ts` vers `friendFace.ts`. Ce rangement entre d'abord, seul,
par sa propre branche `fiche-d-ami-rangee` (commit `93a7ce55`), fusionnée ensuite dans celle-ci. L'historique n'est pas réécrit : le commit `fb99365a` y reste, mais le rangement n'arrive
plus avec les demandes.

**Poids** : 358,6 Ko de code au premier chargement, pour 375 (358,5 avant).

## Écarté

- **Un déclencheur sur `places`** pour effacer les demandes au changement de compte : il prendrait leurs lignes avant les verrous d'amis.
- **Recopier `porter_la_partie`** avec une ligne de plus : 240 lignes à relire pour une seule neuve.
- **Dire combien de demandes il reste** : un compteur qui ne remonte pas après une réponse trahirait un refus.

## Ce qui reste

- **`amis-deja-la`** (ADR 0226, écrite) : les boutons sur la fiche, les demandes dans l'onglet, le point jaune, le lien ouvert par qui joue déjà, et dans « Règles et confidentialité », les
  demandes gardées sept jours.
- **Une demande écrite pendant un changement de compte**, entre la lecture de la liste des comptes et le verrou d'amis : son compte n'est pas pris d'avance. S'il était supprimé à cet
  instant, PostgreSQL arrêterait l'un des deux, sans rien laisser à moitié. Même limite que l'ADR 0209 pour un ami arrivé par le lien.
- **Deux joueurs dont les verrous ont la même empreinte** : limite connue de l'ADR 0215, inchangée.
