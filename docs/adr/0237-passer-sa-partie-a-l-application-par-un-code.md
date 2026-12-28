# ADR 0237 — Passer sa partie à l'application par un code

Date : 2026-12-28 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, tout le reste est « choix de Claude, à confirmer ». Branche
`partie-dans-l-appli`, partie de `prochaine-version`, avec l'ADR 0238 dedans.

Suite des ADR 0132 (déménagement), 0209, 0218, 0222 et 0238. Une migration (`20261227000005_passer_sa_partie.sql`), deux chemins du serveur (`/passage`,
`/passage-code`), aucune dépendance, aucune règle du livre changée, aucun format de partie changé.

Fichiers de la barrière touchés (C-02) : `.github/workflows/ci.yml`, une étape de plus (l'essai à deux sessions du passage), rien de retiré ;
`docs/regles/dette.json`, à la baisse seulement.

## Contexte

Sur iPhone, le jeu ajouté à l'écran d'accueil a son propre stockage : il ne voit pas la partie commencée dans Safari ou dans Chrome, et en ouvre une neuve.
Seul un courriel la faisait suivre, par un lien qui s'ouvre dans le navigateur, pas dans l'application. Un joueur sans courriel l'a vécu.

## Ce que le propriétaire a décidé

Question du 27/12/2026 : « Passage dans l'appli : j'efface après confirmation la partie que le joueur n'a pas choisie ? » Réponse : « Oui on doit effacer
celle non choisie ». Elle vaut pour ce passage, pas pour le retour d'un lien par courriel (ADR 0238).

## Décision

1. **Un code de huit chiffres, affiché par celui qui reçoit, tapé par celui qui donne.** L'application affiche, le navigateur tape. Un code reçu d'un
   inconnu enverrait la partie chez lui : l'écran le dit avant, et la confirmation le redit. Le dernier chiffre est une clé : une faute de frappe se voit
   sans appeler le serveur.
2. **La partie part, elle ne se copie pas.** Le navigateur donne sa session et ne la garde plus que dans l'étape « donner ». Il ne rejoue qu'en la
   ramenant, par le même chemin en sens inverse. Pas de bouton « Commencer une nouvelle partie » après un départ : une seule partie par personne.
3. **Le serveur ne peut pas lire la session gardée.** L'application envoie une clé publique ; le serveur chiffre la session pour elle (le chiffrement des
   notifications, déjà là) et n'écrit que le résultat, l'empreinte des secrets et le code. Les secrets restent sur les appareils.
4. **Un code sert quinze minutes, une fois, pour une seule partie.** En demander un autre annule le précédent. Vingt demandes par dix minutes et par
   joueur sur `/passage-code` : deviner un code parmi dix millions n'est pas à portée. Une partie donnée que personne ne prend revient au navigateur.
5. **Deux parties : le joueur choisit, et l'autre est effacée pour de bon.** L'application montre le nom, le niveau du Noyau et la date de chacune. Une
   confirmation nomme ensuite celle qui disparaît ; « Revenir au choix » est le premier bouton, « Effacer cette partie » le second. « Décider plus tard »
   ne touche à rien. La partie d'ici est celle qui a posé la question au serveur, jamais une autre ouverte pendant la réponse.
6. **L'effacement est le dernier geste.** L'ordre est : noter les deux sessions, ouvrir la partie choisie, la voir répondre, puis effacer l'autre par
   `/supprimer`, le chemin qui existe. Coupé n'importe où, il reprend ; au pire, les deux parties restent. La base n'efface jamais une partie elle-même.
7. **Un compte vide de l'application s'efface sans question** : sans courriel, sans récolte, sans planche et sans nom. Tout autre compte est une partie.
8. **La partie choisie ne s'ouvre pas** (compte supprimé entre-temps) : l'application rend celle qui était là, et le dit. Rien n'est effacé. Si c'est la partie d'ici
   qui ne s'ouvre plus, celle qui arrive reste gardée dans l'appareil (ADR 0238) : sa clé n'est plus nulle part ailleurs.
   L'écran le dit, et comment la rouvrir là où elle peut l'être.
9. **Un seul onglet à la fois.** Le passage a son verrou, pris avant celui de la session. Un onglet du navigateur dont la partie est partie se recharge.
10. **Rien ne se charge avant.** Les écrans viennent à la demande ; le premier chargement n'a que la porte des Réglages et la lecture de l'étape.
11. **Chaque étape se redemande sans effet de plus** : même secret, même code ; même reçu, même départ ; `/finir` deux fois ne change rien. Un verrou de base
    par joueur règle deux demandes en même temps.
12. **Le ménage** : le secret chiffré est vidé à l'accusé de réception, ou au bout d'un jour si la partie n'est pas partie ; la ligne sans départ est retirée
    à 30 jours. Celle d'un départ reste : elle dit au navigateur où est sa partie.
13. **Le passage n'écrase jamais une partie qu'il ne connaît pas.** Un lien ouvert dans un autre onglet peut changer la partie du moment. Avant d'écrire
    la sienne, le passage range l'inconnue parmi les parties gardées ; si l'appareil refuse, il n'écrit rien et reste à son étape. Seule la partie que le
    joueur a confirmée est donnée, et la partie choisie n'est tenue pour ouverte que si c'est elle qui a répondu. Pendant un passage engagé (`wait`,
    `give`, `swap`), une partie gardée ne se rouvre pas. Le compte ouvert pour demander où est une partie donnée ne sert qu'à cela : il reste dans
    l'étape, jamais à la place de la session.
14. **L'écran du passage se fait attendre à vue** (F-05). Au bout d'une demi-seconde, « Un instant… » ; au bout de dix secondes, ou si le fichier manque,
    « Le jeu ne répond pas » et « Réessayer ». Aucune clé ne bouge pendant ce temps, et le passage s'ouvre s'il finit par arriver.

## Écarté

- **Garder les deux parties**, comme pour un lien : le propriétaire veut effacer celle qui n'est pas choisie.
- **Un code affiché par le navigateur et tapé dans l'application** : il suffirait de lire ce code par-dessus une épaule pour prendre la partie.
- **Un témoin (cookie) partagé pour tout faire seul** : iOS ne le copie qu'à l'installation, et rien ne le garantit.
- **Un code à six chiffres dans le courriel** : utile, plus tard ; il demande un réglage du service des comptes.

## Coûts acceptés

- **Dans un départ, le navigateur garde la session dans son stockage** jusqu'à ce que la partie arrive : sinon, une coupure la perdrait.
- **Android et ordinateur ne voient rien** : l'application installée y partage le stockage du navigateur.
- **Une partie vide de l'application reste parfois au serveur** si son effacement échoue et que l'appareil ne revient jamais.
- **Les notifications** se rallument dans l'application : l'écran d'arrivée le dit.

## Mesure (C-17)

`passageAsked` (l'application a demandé), `passageCodeShown`, `passageArrived`, `passageErased`. Beaucoup de codes et peu d'arrivées diraient que les étapes
ne se comprennent pas.

## Contrôles

- `packages/client/src/game/passage.test.ts` : le passage entier entre deux appareils, coupé à chaque appel, réponse perdue comprise ; toujours une partie au
  moins ; deux onglets ; retour au navigateur ; compte supprimé ; une autre partie ouverte à chaque moment du passage.
- `packages/client/src/game/sessionWrites.test.ts` : chaque écriture de la session par le passage, avec une partie rouverte au milieu.
- `packages/client/src/game/passageDoor.test.ts`, `packages/client/src/passageBoot.test.ts` : qui voit la porte, l'arrivée, le morceau absent ou en retard,
  F-19.
- `packages/client/src/ui/Passage.test.ts` : chaque écran dans les deux langues, la confirmation qui nomme la partie effacée, l'ordre des boutons.
- `packages/server/src/passage.test.ts`, `scripts/try-function.cjs` : les formes refusées, le chiffrement, les réponses.
- `supabase/tests/acces.sql`, `supabase/tests/deux-sessions-passage.cjs` (en CI) : les accès, les états, le ménage, deux demandes en même temps.
- `node scripts/essais/passage.cjs <adresse> [dossier] [état] [langue]` : chaque écran dans un vrai navigateur, à 375, 412 et 1280 px.
