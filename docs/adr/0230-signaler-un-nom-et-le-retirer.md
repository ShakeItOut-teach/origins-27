# ADR 0230 — Signaler un nom, et le retirer partout

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à confirmer ».
Branche `nom-signale`, partie de `nom-profil` (f7c6980a, puis 353e32f1). Suite des ADR 0193, 0226, 0228 et 0229.

Change en partie l'ADR 0228 (`lire_nom`, `choisir_nom` et `porter_le_nom` apprennent le retrait ; les copies du nom, qu'elle laissait à faire, sont nettoyées) et l'ADR 0229 (un lien de plus en
bas de la fiche d'un joueur, une phrase de plus au Profil). Change la charte : `docs/identite/charte-ecrans.md` (le lien et l'écran du gardien) et `docs/identite/charte-controles.md` (où ils vivent).

Fichiers de la barrière touchés (C-02) : `packages/data/package.json`, une entrée de plus, `./name-reports`, pour que le contrat et les textes du signalement ne pèsent pas au départ ; et
`docs/regles/dette.json`, à la baisse seulement (deux lignes de moins dans `createStore`). Aucun contrôle
retiré ni assoupli, aucune dépendance. Aucun format de sauvegarde changé.

## Ce que le propriétaire a décidé

Le 27/12/2026 : « Besoin de pouvoir se renommer sur le jeu dans le profile. On va ajouter des badges aussi », puis « Oui à tout pour le nom et les badges », en réponse à
cinq questions (ADR 0228). Celle d'ici : « si un joueur signale un nom, c'est toi qui décides de le retirer ? ». Donc **un nom signalé attend sa décision**.

Choisir, voir et signaler un nom sortent ensemble : cela vient du découpage du dessin qu'on lui a montré, pas d'une de ces questions.

## Décisions

Toutes sont des **choix de Claude, à confirmer**, sauf l'attente de la décision.

### Signaler

1. **Un lien, « Signaler ce nom », tout en bas de la fiche** d'un joueur ou d'un ami. Il n'existe que si ce joueur a choisi un nom, jamais sur soi, et au palier des amis (4), comme les noms.
2. **Un toucher suffit, sans question.** Signaler ne fait rien perdre à personne : c'est le gardien qui décide.
3. **Celui qui signale voit l'espèce à la place, tout de suite et partout chez lui**, après un rechargement aussi. Le voile est au client, à l'entrée de chaque réponse
   (`packages/client/src/game/nameVeil.ts`) ; `/etat` rend `reportedNames`, absent s'il n'y en a pas, `null` si la base n'a pas répondu (on garde alors ce qu'on savait). Un site d'avant ignore ce champ :
   le nom revient chez lui, rien ne casse (C-16). Son propre nom et les écrans du gardien ne sont jamais voilés.
4. **Pour les autres, rien ne change tant que personne n'a décidé**, quel que soit le nombre de signalements : une alliance pourrait s'unir contre un rival.
5. **Le serveur prend la place et le nom vus**, pas l'identité. Si le joueur a changé de nom entre-temps : « Ce joueur ne porte plus ce nom. »
6. **Un signalement par joueur et par nom.** Le refaire rend la même réponse et ne compte pas. Dix noms par vingt-quatre heures, comptés sous le verrou du joueur ; au-delà, on le dit.

### Décider

7. **« Noms signalés », dans les Réglages d'un gardien**, à côté de « Triche », avec le même compte, sauf son propre nom, qu'il ne peut pas juger (point 11). L'accès est la table `gardiens`, relue par la base à chaque demande. La liste se demande quand l'écran
   de la triche a répondu : un joueur ordinaire n'envoie rien de plus.
8. **On y lit** le nom, l'espèce, les deux noms précédents, combien de joueurs l'ont signalé, depuis quand, et le nom porté aujourd'hui s'il a changé. Pas qui a signalé : le gardien n'en a pas besoin.
9. **« Garder » et « Retirer » demandent d'abord** : aucune des deux décisions ne se défait depuis le jeu. Un nom gardé ne revient plus dans la file, même signalé encore (point 10).
10. **Un nom gardé ne revient pas dans la file.** Un signalement de plus se compte et cache le nom chez celui qui le fait, sans redéranger. Si le porteur quitte ce nom, puis le reprend, il reste jugé tant que le
    dossier est gardé.
11. **Un gardien ne juge pas son propre nom** : il le voit sans bouton, et la base refuse. Deux gardiens à la fois : le premier passe, le second lit ce qui a été décidé.
12. **La décision vise un nom, pas un joueur.** Un nom signalé puis changé peut encore être retiré : ses copies et l'historique sont nettoyés, sa forme est interdite, et le nouveau nom reste.

### Retirer

13. **Tout dans une transaction** : la ligne de `noms` et des `noms_precedents`, les copies, la vitrine. Le tableau vient des migrations, table par table.

| Table                                                     | Ce qu'elle garde                                        | Au retrait                           |
| --------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------ |
| `noms`, `noms_precedents`                                 | le nom                                                  | la ligne part                        |
| `vitrines`                                                | la carte                                                | réécrite, l'espèce revient           |
| `attaques`                                                | `nom_attaquant`, `nom_defenseur`                        | l'espèce                             |
| `renforts`                                                | `nom_aidant`                                            | l'espèce                             |
| `espionnages`                                             | `nom_espion`, `nom_cible`                               | l'espèce                             |
| `messages_alliance`                                       | `nom`, et le nom cité en tête d'une citation de `texte` | l'espèce                             |
| `masques_discussion`                                      | `nom`                                                   | l'espèce                             |
| `podiums`, `clotures_monde`, `palmares`, `fins_de_saison` | l'espèce ; le nom s'ajoute à la lecture depuis `noms`   | rien à faire, l'espèce revient seule |
| `planches` (Muséum), parties, rapports de combat          | l'espèce                                                | rien à faire                         |

14. **Les anciens noms choisis du même joueur, dans ces copies, redeviennent l'espèce aussi.** La base ne sait pas de quel nom date chaque copie sans les comparer une à une ; seul son nom du moment reste. Une copie écrite sous
    un autre compte, avant que sa partie passe à celui-ci, garde l'identifiant d'avant : on la reconnaît au nom retiré lui-même, dans la même saison et le même océan.
15. **Une copie écrite pendant le retrait ne garde pas le nom** : un déclencheur sur les cinq tables regarde le nom au moment d'écrire. Il n'attend jamais : si un
    retrait est en cours (verrou 27005), il écrit l'espèce. Sinon il relit après le verrou, et suit la règle du point 14 : pendant les trente jours du dossier retiré, seul le nom du moment passe, sous n'importe quelle écriture du nom
    retiré. Signaler, garder et changer de nom ne prennent pas ce verrou : les copies écrites pendant ce temps gardent le nom.
16. **Le nom retiré ne se reprend jamais**, ni par lui ni par un autre, sous aucune forme voisine (« V1lain » vaut « Vilain »). `noms_retires` garde une empreinte de la forme et la date, sans le joueur ni le texte. Le retrait
    ne vise que son porteur, et cela suffit : un nom signalé puis quitté ne se prend pas tant que sa décision est attendue et qu'au moins un signalement reste : qui le demande lit qu'il est déjà pris. Sans signalement (compte supprimé, ou partie passée au compte signalé), le gardien ne voit plus le dossier, et le nom redevient libre comme un autre.
17. **Le joueur l'apprend au Profil**, là où il lit déjà la date de son prochain changement : « Votre nom a été retiré. Choisissez-en un autre. » Son crayon est revenu, sans attendre la semaine. La phrase
    part avec le nouveau nom, ou après trente jours. L'ancien nom quitte son écran aussitôt : la foule d'une autre instance du serveur ne le ramène pas pendant 90 secondes. Pas de fenêtre ni d'avis : une seule phrase, au seul endroit où il peut agir.
18. **Reprendre un nom retiré se refuse comme une insulte**, « Ce nom n'est pas permis » : un site d'avant connaît ce mot (C-16).

### La base

19. **Trois tables**, fermées à tous : `signalements_nom` (un dossier par porteur et par nom), `signalements_nom_joueurs` (qui, quand), `noms_retires`. Six fonctions ouvertes au serveur seul :
    `signaler_nom`, `noms_caches`, `lire_noms_signales`, `garder_nom`, `retirer_nom`, `purger_signalements_nom`.
20. **Ordre des verrous** (B-29) : celui de l'ADR 0228. Les comptes, puis le verrou 27004 de chaque joueur, par identifiant croissant, les parties, le verrou des amis et ses tables. Ensuite : `signalements_nom`, par
    identifiant croissant ; `signalements_nom_joueurs` ; le verrou 27005 du porteur ; `noms_retires` ; `noms` ; `noms_precedents` ; les copies ; `vitrines` en dernier. Le retrait seul tient le verrou 27005 ; les
    déclencheurs l'essaient en partage, sans jamais attendre. La partie qui passe à un compte ne le prend pas : elle ne déplace ni ne relit aucune copie. La purge ne prend aucun verrou de joueur : elle tient des dossiers, puis leurs
    signaleurs, dans le même ordre. `choisir_nom` lit les dossiers et `noms_retires` sans les verrouiller. Un dossier dont le porteur a changé pendant l'attente (une partie qui passe à un compte) rend `40001` et se rejoue. Les copies attendent 800 ms au plus.
21. **Garde** (B-13, C-09) : tant que le joueur porte ce nom, sous n'importe quelle écriture de la même forme, puis trente jours au plus. Un signalement de plus repousse l'échéance. Un retrait la remet à trente jours, nom porté ou non :
    c'est ce qui permet de le dire au joueur (point 17). Pendant ce temps, le dossier lie encore le nom à son porteur. Purge de deux cents dossiers par heure. `noms_retires` ne se purge
    pas : effacer une ligne rendrait le nom. Elle ne grandit que d'une ligne par forme retirée à la main par un gardien. Elle ne garde ni texte ni joueur : une empreinte (SHA-256), qui reste même si le compte est supprimé. Elle ne se
    lit pas, mais ce n'est pas un secret fort : qui connaît un nom peut recalculer la sienne.
22. **Compte supprimé** : les signalements qu'il a faits et reçus partent. **Partie qui passe à un compte** : ils suivent ; ceux qu'il aurait faits contre lui-même s'effacent. **Remise à zéro** : les trois tables restent, comme
    `noms`.

**Mesures** (C-17) : `nameReported`, `nameKept`, `nameWithdrawn`, et `nameWithdrawnAsked` quand quelqu'un redemande un nom retiré. Sans le joueur ni le nom.

**Écarté** : demander une raison (le nom se lit, la raison n'apprend rien) ; cacher un nom à partir d'un nombre de signalements (point 4) ; voiler au serveur (la foule est gardée en mémoire pour tous, elle aurait été
recalculée pour chacun) ; une fenêtre au retour du joueur (elle dirait la même phrase loin de l'endroit où agir).

**Écart réparé (C-13).** Le commit `121a9917`, annoncé comme un document, sortait aussi `renamed` de `packages/client/src/game/store.ts` vers `nameActions.ts`, un rangement sans effet, et retouchait l'écran : la réponse d'un signalement gardée pendant « Ne plus être amis » sur la fiche d'un joueur, les deux boutons du gardien de même largeur, un mot anglais plus court.
Le rangement de `renamed` entre d'abord, seul, par sa propre branche `rangement-nom-actions` (commit `8f79c4c0`), fusionnée ensuite dans celle-ci. L'historique n'est pas réécrit : le commit y reste, mais le rangement n'arrive plus avec le signalement.

## Vérification

- `packages/server/src/nameReports.test.ts`, `playerName.test.ts` : chaque réponse, le palier, l'accès, les mesures, les réponses abîmées, la purge.
- `packages/client/src/game/nameVeil.test.ts`, `nameHidden.test.ts` : le voile, de l'envoi au rechargement ; `useGuardViews.test.ts`.
- `packages/client/src/ui/ReportName.test.ts`, `NamesPanel.test.ts`, `NameNote.test.ts` : chaque état.
- `supabase/tests/acces.sql` : droits, plafond, changement de nom, décision, sept copies relues avant et après, rejeu, interdiction, reprise de compte, suppression, purge, plans d'exécution.
- `supabase/tests/deux-sessions-nom.cjs` : retirer pendant un changement et l'inverse, deux gardiens, une attaque qui s'écrit pendant un retrait, une partie qui passe à un compte, un compte supprimé, deux fois le même
  signalement.
- `node scripts/essais/nom-signale.cjs <adresse> [dossier] [état] [langue]` : chaque état dans un vrai navigateur, à 320, 375 et 1280 px, avec un faux serveur (`VITE_SERVER=on`).
- Sur le poste, le SQL a tourné dans PGlite, une seule session à la fois. **Les attentes entre deux sessions et PostgreSQL 17 ne sont vérifiés que par la CI.**

## Ce qui reste

- **Un nom écrit à la main** dans un message n'est pas touché : la discussion a son propre signalement. Une citation d'un message d'avant, envoyée après le retrait depuis un écran resté ouvert, garde l'ancien nom : elle part
  avec la discussion, sept jours au plus.
- **Une citation sous une écriture d'avant** : si le joueur est passé de « V1lain » à « Vilain » et que seul « Vilain » a été signalé, « V1lain » cité en tête d'un message de son alliance reste lisible, sept jours au plus (la durée d'un
  message). Le reconnaître demanderait d'écrire une seconde fois, en SQL, la règle des formes voisines du moteur (`nameForm`) : deux règles à tenir d'accord pour toujours, contre un reste rare et court.
- **Une copie écrite sous l'ancien compte à l'instant même du retrait**, après une partie passée à un compte, peut garder le nom : le verrou 27005 suit le nouveau compte. Seul un masque posé pendant ces quelques
  millisecondes est dans ce cas.
- **Une minute au plus**, la foule gardée par une autre instance du serveur peut encore montrer le nom (ADR 0228).
- **Une page du tournoi ou du podium déjà ouverte** chez celui qui signale garde le nom jusqu'à ce qu'il la rouvre.
- **Un ancien membre de l'alliance, sorti de l'océan**, n'a plus de fiche, donc pas de lien : son message, lui, se signale.
- **Annuler une décision**, garder ou retirer, n'est pas possible depuis le jeu.
