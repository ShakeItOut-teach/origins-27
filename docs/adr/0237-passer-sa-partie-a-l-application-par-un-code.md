# ADR 0237 — Passer sa partie à l'application par un code

Date : 2026-12-28 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, tout le reste est « choix de Claude, à confirmer ». Branche
`partie-dans-l-appli`, partie de `prochaine-version`, avec l'ADR 0238 dedans.

Change en partie l'ADR 0238 (point 11 : une cinquième condition, aucun passage engagé).

Suite des ADR 0132 (déménagement), 0209, 0218, 0222 et 0238. Une migration (`20261227000005_passer_sa_partie.sql`), deux chemins du serveur (`/passage`,
`/passage-code`), aucune dépendance, aucune règle du livre changée, aucun format de partie changé.

Fichiers de la barrière touchés (C-02) : `.github/workflows/ci.yml`, une étape de plus (l'essai à deux sessions du passage), rien de retiré ;
`docs/regles/dette.json`, à la baisse seulement.

## Contexte

Sur iPhone, le jeu ajouté à l'écran d'accueil a son propre stockage : il ne voit pas la partie commencée dans Safari ou dans Chrome, et en ouvre une neuve.
Seul un courriel la faisait suivre, par un lien qui s'ouvre dans le navigateur, pas dans l'application. Un joueur sans courriel l'a vécu.

## Ce que le propriétaire a demandé et décidé

Demande du 27/12/2026 : « Alors en fermant sans s'être connecté le navigateur Chrome et en ouvrant l'appli le lien de compte ne s'est pas fait. La personne
n'avait pas mis son email. Serait il possible d'avoir le lien sans s'être connecté ? » La façon de le faire (un code, son sens, ses durées) est un choix de
Claude, à confirmer.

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
4. **Un code sert une fois, pour une seule partie, pendant quinze minutes** ; tapé, il laisse encore quinze minutes à la partie pour arriver. En demander
   un autre annule le précédent. Vingt demandes par dix minutes et par joueur sur `/passage-code` : deviner un code parmi dix millions n'est pas à portée.
   Passé cette limite au moment d'envoyer, la partie revient au navigateur et l'écran dit « Trop d'essais ». Une partie donnée que personne ne prend
   revient aussi. Fermer l'écran du code l'annule au serveur : un code affiché puis abandonné ne reçoit plus rien, et si la partie était déjà prise à cet
   instant, elle s'ouvre au lieu de se perdre. Sans réseau, l'étape reste notée et reprend à l'ouverture suivante. Fermer l'écran du code ouvre alors le jeu,
   ou revient à « Avez-vous déjà une partie ? » si le code vient d'être demandé depuis cette question. Un retour vers le navigateur, ou une partie déjà en
   train de s'ouvrir, ne se ferme pas : il ne reste que « Réessayer ».
5. **Deux parties : le joueur choisit, et l'autre est effacée pour de bon.** L'application montre le nom, le niveau du Noyau et la date de chacune. Une
   confirmation nomme ensuite celle qui disparaît ; « Revenir au choix » est le premier bouton, « Effacer cette partie » le second. « Décider plus tard »
   ne touche à rien. La partie d'ici est celle qui a posé la question au serveur, jamais une autre ouverte pendant la réponse.
6. **L'effacement est le dernier geste.** L'ordre est : noter les deux sessions, ouvrir la partie choisie, la voir répondre, puis effacer l'autre par
   `/supprimer`, le chemin qui existe. Coupé n'importe où, il reprend ; au pire, les deux parties restent. La base n'efface jamais une partie elle-même.
7. **Un compte vide de l'application s'efface sans question** : un compte sans courriel, sans récolte, sans planche, sans nom choisi et sans ami, sauf si la
   base a noté qu'il a eu une partie (`comptes_ayant_joue`, ADR 0214) et qu'il n'en a plus aucune, par exemple après une remise à zéro. S'il en a rouvert une
   depuis, c'est la neuve qui compte. Tout autre compte est une partie. Un compte lié à un courriel n'est jamais tenu pour vide.
8. **La partie choisie ne s'ouvre pas** (compte supprimé entre-temps) : l'application rend celle qui était là, et le dit. Rien n'est effacé. Si c'est la partie d'ici
   qui ne s'ouvre plus, celle qui arrive reste gardée dans l'appareil (ADR 0238) : sa clé n'est plus nulle part ailleurs.
   L'écran le dit, et comment la rouvrir là où elle peut l'être.
9. **Un seul onglet à la fois.** Le passage a son verrou, pris avant celui de la session. Un onglet du navigateur dont la partie est partie se recharge.
10. **Rien ne se charge avant.** Les écrans viennent à la demande ; le premier chargement n'a que la porte des Réglages et la lecture de l'étape.
    Sa langue, elle, est là avant lui : le jeu l'attend, puis règle le passage, puis ouvre la partie (ADR 0245). Si elle arrive en retard, la page du
    passage déjà ouverte la prend, sans perdre le code tapé ni changer d'étape.
11. **Chaque étape se redemande sans effet de plus** : même secret, même code ; même reçu, même départ ; `/finir` deux fois ne change rien. Celui qui attend
    retrouve sa ligne par la seule preuve de son secret, même si le compte qui l'avait posée a disparu : un don déjà pris reste récupérable. Un reçu
    annulé avant d'arriver laisse une trace, qui refuse l'envoi en retard. Deux verrous de base, par joueur puis par reçu, règlent deux demandes en même
    temps.
12. **Le ménage** se fait quand un code s'ouvre, cent lignes au plus par sorte. Une ligne sans départ est retirée à 30 jours et son secret vidé au bout d'un
    jour. Le secret d'une partie partie n'est vidé qu'à l'accusé de réception, ou au bout d'un jour si le compte qui l'a donnée n'existe plus : jusque-là, il
    est peut-être sa seule clé. La ligne d'un départ reste au moins 366 jours : elle dit au navigateur où est sa partie.
13. **Le passage n'écrase jamais une partie qu'il ne connaît pas.** Un lien ouvert dans un autre onglet peut changer la partie du moment. Avant d'écrire
    la sienne, le passage range l'inconnue parmi les parties gardées ; si l'appareil refuse, il n'écrit rien et reste à son étape. Seule la partie que le
    joueur a confirmée est donnée : si elle a changé entre-temps, rien ne part et l'écran le dit. La partie choisie n'est tenue pour ouverte que si c'est
    elle qui a répondu. Un choix fait face à un autre compte que celui du moment ne vaut plus : rien n'est effacé. Pendant un passage engagé (`wait`,
    `give`, `swap`), une partie gardée ne se rouvre pas. Le compte ouvert pour suivre une partie donnée, ou pour la ramener, ne sert qu'à cela : il reste
    dans l'étape, jamais à la place de la session.
    Une exception : si la partie ramenée ne s'ouvre plus, il devient la partie d'ici, pour que le joueur ne reste pas sans jeu ; une partie ouverte
    entre-temps reste parmi les parties gardées.
14. **L'écran du passage se fait attendre à vue** (F-05). Au bout de 400 ms, « Un instant… » ; au bout de dix secondes, ou si le fichier manque,
    « Le jeu ne répond pas » et « Réessayer ». Aucune clé ne bouge pendant ce temps, et le passage s'ouvre s'il finit par arriver.
    Une erreur d'affichage propose de recharger, sans toucher à l'étape.
15. **Sans `navigator.locks`, pas de passage** : ni question à l'ouverture, ni porte dans les Réglages. Deux fenêtres sans verrou pourraient croiser leurs
    réponses et effacer la partie que l'autre ouvre. Une étape déjà notée se finit quand même. Le lien par courriel reste. Quels iPhone sont écartés n'a pas
    été vérifié : de mémoire, les verrous arrivent avec iOS 15.4.
16. **L'écran qui attend redemande tout seul**, 4 secondes après chaque réponse. Sans réponse, il le dit et continue de moins en moins souvent, jusqu'à 60
    secondes ; il repart dès que le réseau revient. Une seule demande à la fois, et aucune quand la page est cachée.
17. **Un passage en cours passe avant le reste.** À l'ancienne adresse, il retient la page, qui partirait sinon pour la nouvelle sans sa clé (ADR 0132). Un
    lien par courriel ne fait oublier où est la partie que s'il en ouvre une. Un lien mort nettoie l'adresse et ramène à l'écran du départ ; une panne garde
    le lien pour réessayer. Aucun compte n'est créé tant que cet écran est dû.
    Une partie arrivée de l'ancienne adresse fait aussi quitter cet écran, comme un lien qui en ouvre une : tout de suite si l'autre partie est déjà dans
    l'application, sinon dès qu'elle y est, ou quand le code du retour est refermé. L'étape du don reste jusque-là : elle porte la seule clé de la partie
    donnée. Tant qu'un code d'arrivée attend sa réponse, rien n'est donné : le compte d'ici est peut-être le seul à qui le serveur redonnera la partie qui
    arrive. L'écran propose de réessayer, et la croix rend le jeu.
18. **Un appareil plein se dit** : « Cet appareil n'a plus de place », jamais « vérifiez la connexion ». Avant de le dire, le passage retire l'état affiché du
    jeu, que le serveur garde, et réessaie une fois. Aucune partie n'est donnée ni prise sans que son étape soit écrite.
19. **Les tutos vus restent sur leur appareil**, avec le « Non merci » du guide (ADR 0235) : au départ, le navigateur les garde, même si un lien par courriel
    s'ouvre ensuite ; à l'arrivée, l'application garde les siens, ceux du navigateur ne suivent pas ; une partie neuve les oublie, même quand elle remplace
    une partie ramenée qui ne s'ouvre plus, sauf si le réseau tombe pendant ce remplacement : les anciens tutos restent alors.

## Écarté

- **Garder les deux parties**, comme pour un lien : le propriétaire veut effacer celle qui n'est pas choisie.
- **Un code affiché par le navigateur et tapé dans l'application** : il suffirait de lire ce code par-dessus une épaule pour prendre la partie.
- **Un témoin (cookie) partagé pour tout faire seul** : iOS ne le copie qu'à l'installation, et rien ne le garantit.
- **Un code à six chiffres dans le courriel** : utile, plus tard ; il demande un réglage du service des comptes.

## Coûts acceptés

- **Dans un départ, le navigateur garde la session dans son stockage** jusqu'à ce que la partie arrive : sinon, une coupure la perdrait.
- **Android et ordinateur ne voient rien** : l'application installée y partage le stockage du navigateur.
- **Une partie vide de l'application reste parfois au serveur** si son effacement échoue et que l'appareil ne revient jamais.
- **Les notifications** se taisent sur l'appareil que la partie quitte et se rallument à la main sur l'autre. L'écran d'arrivée le dit quand cet appareil sait en
  recevoir et que la partie a déjà l'entrée « Notifications ».
- **Un compte anonyme de plus** à chaque retour refait après que le compte de l'étape a été refusé. Vide, il est retiré par le ménage des visiteurs.
- **Un navigateur resté plus de 366 jours sur « Votre partie est prête à partir »** reprendrait son ancienne session. Si le service des comptes voit ce vieux
  jeton rejoué, il peut fermer la session de l'application aussi (non vérifié). Une partie sans courriel ne s'ouvrirait alors plus.
- **L'application supprimée entre la prise et l'écriture de sa clé** perd la partie : quelques millisecondes, sans parade.

## Mesure (C-17)

`passageAsked` (l'application a demandé), `passageCodeShown`, `passageArrived`, `passageErased` (seulement un effacement choisi par le joueur, jamais celui
d'un compte vide). Beaucoup de codes et peu d'arrivées diraient que les étapes ne se comprennent pas.

## Contrôles

- `packages/client/src/game/passage.test.ts` : le passage entier entre deux appareils, coupé à chaque appel, réponse perdue comprise ; toujours une partie au
  moins ; deux onglets ; retour au navigateur ; compte supprimé ; une autre partie ouverte à chaque moment du passage.
- `packages/client/src/game/passageClose.test.ts` : fermer, abandonner, ramener ; un joueur pressé sur un réseau coupé garde toujours une clé qui ouvre sa partie.
- `packages/client/src/game/passageGive.test.ts`, `packages/client/src/passageRoom.test.ts` : donner, reprendre, la limite atteinte, l'appareil quitté qui se tait.
- `packages/client/src/game/passageChoose.test.ts`, `passagePoll.test.ts` : le choix et ce que l'écran en dit ; une seule demande à la fois.
- `packages/client/src/game/passageStorage.test.ts`, `passageLink.test.ts`, `packages/client/src/addressBoot.test.ts` : l'appareil plein, le lien par courriel
  après un départ, l'ancienne adresse.
- `packages/client/src/game/sessionWrites.test.ts` : chaque écriture de la session par le passage, avec une partie rouverte au milieu.
- `packages/client/src/game/passageDoor.test.ts`, `packages/client/src/passageBoot.test.ts` : qui voit la porte, l'arrivée, le morceau absent ou en retard,
  la langue arrivée en retard, les navigateurs sans verrous, F-19. `packages/client/src/firstLoad.test.ts` : l'ordre du démarrage.
- `packages/client/src/ui/Passage.test.ts` : chaque écran dans les deux langues, la confirmation qui nomme la partie effacée, l'ordre des boutons.
- `packages/server/src/passage.test.ts`, `scripts/try-function.cjs` : les formes refusées, le chiffrement, les réponses.
- `supabase/tests/acces.sql`, `supabase/tests/deux-sessions-passage.cjs` (en CI) : les accès, les états, le ménage, deux demandes en même temps.
- `node scripts/essais/passage.cjs <adresse> [dossier] [état] [langue]` : chaque écran dans un vrai navigateur, à 320, 375, 412 et 1280 px, et la langue qui change avant ou pendant le passage ; les
  états sont dans `scripts/essais/passage-etats.cjs`.
